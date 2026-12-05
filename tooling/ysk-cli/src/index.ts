#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ContractHttpMethod } from '@ysk-kit/contracts';
import { addCapability } from './add-capability.js';
import { addModule } from './add-module.js';
import { addRoute } from './add-route.js';
import { checkAgent, formatAgentFindings } from './check-agent.js';
import { checkDocsBudget, formatDocsBudgetFindings } from './check-docs-budget.js';
import { checkErrors, formatErrorFindings } from './check-errors.js';
import { checkLogs, formatLogReport } from './check-logs.js';
import { checkSupply, formatSupplyReport } from './check-supply.js';
import { buildContextMap, formatContextMap } from './context.js';
import { doctor, formatDoctorReport } from './doctor.js';
import { generateOpenApi } from './generate-openapi.js';
import { generateRustContracts } from './generate-rust-contracts.js';
import { HELP } from './help.js';
import { checkPlan, parsePlanWriteArgs, writePlan } from './plan.js';
import { upgrade } from './upgrade.js';
import { formatVerifyReport, runVerify } from './verify.js';

const isCliEntry = (): boolean => {
  const self = fileURLToPath(import.meta.url);
  for (const arg of process.argv.slice(1)) {
    if (arg.startsWith('-')) continue;
    try {
      if (realpathSync(arg) === self) return true;
    } catch {
      if (resolve(arg) === self) return true;
    }
  }
  return false;
};

const flagValue = (args: string[], flag: string): string | undefined => {
  const idx = args.indexOf(flag);
  if (idx < 0) return undefined;
  const val = args[idx + 1];
  return val && !val.startsWith('-') ? val : undefined;
};

const help = (): void => {
  console.log(HELP);
};

const main = (): void => {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    help();
    process.exit(0);
  }
  const kitRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
  const root = resolve(process.env.YSK_ROOT ?? kitRoot);

  try {
    if (args[0] === 'add' && args[1] === 'module' && args[2]) {
      const name = args[2];
      const fieldsVal = flagValue(args, '--fields');
      const logs = addModule(root, name, {
        prisma: args.includes('--prisma'),
        sqlx: args.includes('--sqlx'),
        web: args.includes('--web') || !args.includes('--no-web'),
        crud: args.includes('--crud'),
        orgScoped: args.includes('--org-scoped'),
        ...(fieldsVal ? { fields: fieldsVal } : {}),
      });
      for (const line of logs) console.log(line);
      process.exit(0);
    }

    if (args[0] === 'add' && args[1] === 'route' && args[2] && args[3]) {
      const methodRaw = flagValue(args, '--method')?.toUpperCase() as
        | ContractHttpMethod
        | undefined;
      const pathVal = flagValue(args, '--path');
      const logs = addRoute(root, args[2], args[3], {
        ...(methodRaw ? { method: methodRaw } : {}),
        ...(pathVal ? { path: pathVal } : {}),
      });
      for (const line of logs) console.log(line);
      process.exit(0);
    }

    if (args[0] === 'add' && args[1] && args[1] !== 'module' && args[1] !== 'route') {
      const logs = addCapability(args[1], root);
      for (const line of logs) console.log(line);
      process.exit(0);
    }

    if (args[0] === 'context') {
      const mod = flagValue(args, '--module');
      const map = buildContextMap(root, {
        ...(mod ? { module: mod } : {}),
        contractsOnly: args.includes('--contracts'),
      });
      if (args.includes('--json')) console.log(JSON.stringify(map, null, 2));
      else console.log(formatContextMap(map));
      process.exit(0);
    }

    if (args[0] === 'verify') {
      const report = runVerify(root, {
        changed: args.includes('--changed'),
      });
      if (args.includes('--json')) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        console.log(
          formatVerifyReport(report, args.includes('--agent') || !args.includes('--verbose')),
        );
      }
      process.exit(report.ok ? 0 : 1);
    }

    if (args[0] === 'generate' && args[1] === 'openapi') {
      const out = generateOpenApi(root);
      console.log(`wrote ${out}`);
      process.exit(0);
    }

    if (args[0] === 'generate' && args[1] === 'rust-contracts') {
      const out = generateRustContracts(root);
      console.log(`wrote ${out}`);
      process.exit(0);
    }

    if (args[0] === 'check' && args[1] === 'agent') {
      const findings = checkAgent(root);
      console.log(formatAgentFindings(findings));
      process.exit(findings.length === 0 ? 0 : 1);
    }

    if (args[0] === 'check' && args[1] === 'docs-budget') {
      const findings = checkDocsBudget(root);
      console.log(formatDocsBudgetFindings(findings));
      process.exit(findings.length === 0 ? 0 : 1);
    }

    if (args[0] === 'check' && args[1] === 'errors') {
      const findings = checkErrors(root);
      console.log(formatErrorFindings(findings));
      process.exit(findings.length === 0 ? 0 : 1);
    }

    if (args[0] === 'check' && args[1] === 'supply') {
      const report = checkSupply(root, {
        repoOnly: args.includes('--repo-only'),
        online: args.includes('--online'),
      });
      if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
      else console.log(formatSupplyReport(report));
      process.exit(report.ok ? 0 : 1);
    }

    if (args[0] === 'check' && args[1] === 'logs') {
      const fileFlag = args.indexOf('--file');
      let text: string;
      if (fileFlag >= 0) {
        const fileArg = args[fileFlag + 1];
        if (!fileArg || fileArg.startsWith('-')) {
          throw new Error('check logs --file requires a path');
        }
        const resolved = existsSync(resolve(fileArg)) ? resolve(fileArg) : resolve(root, fileArg);
        text = readFileSync(resolved, 'utf8');
      } else {
        text = readFileSync(0, 'utf8');
      }
      const report = checkLogs(text);
      console.log(formatLogReport(report));
      process.exit(report.findings.length === 0 ? 0 : 1);
    }

    if (args[0] === 'doctor') {
      const report = doctor({ productRoot: root, kitRoot });
      if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
      else console.log(formatDoctorReport(report));
      process.exit(report.ok ? 0 : 1);
    }

    if (args[0] === 'plan' && args[1] === '--check') {
      const fileArg = args[2];
      if (!fileArg || fileArg.startsWith('-')) {
        throw new Error('plan --check requires a markdown file');
      }
      const resolved = existsSync(resolve(fileArg)) ? resolve(fileArg) : resolve(root, fileArg);
      const result = checkPlan({ file: resolved, kitRoot });
      if (result.ok) {
        console.log('ysk-kit plan --check: ok');
        process.exit(0);
      }
      for (const line of result.errors) console.error(line);
      process.exit(1);
    }

    if (args[0] === 'plan' && args.length > 1) {
      const parsed = parsePlanWriteArgs(args.slice(1));
      const logs = writePlan({
        productRoot: root,
        kitRoot,
        slug: parsed.slug,
        date: parsed.date,
        force: parsed.force,
        kind: parsed.kind,
        zh: parsed.zh,
      });
      for (const line of logs) console.log(line);
      process.exit(0);
    }

    if (args[0] === 'upgrade') {
      const logs = upgrade({
        productRoot: root,
        kitRoot,
        dryRun: args.includes('--dry-run'),
      });
      for (const line of logs) console.log(line);
      process.exit(0);
    }

    help();
    process.exit(args.length === 0 ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
};

if (isCliEntry()) main();
