import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkAgent, formatAgentFindings } from './check-agent.js';
import { checkDocsBudget, formatDocsBudgetFindings } from './check-docs-budget.js';
import { checkErrors, formatErrorFindings } from './check-errors.js';
import { generateOpenApi } from './generate-openapi.js';

export type VerifyStepResult = {
  name: string;
  ok: boolean;
  durationMs: number;
  summary?: string;
  diagnostics: string[];
};

export type VerifyReport = {
  ok: boolean;
  runtime: 'node' | 'rust';
  changedOnly: boolean;
  totalMs: number;
  steps: VerifyStepResult[];
};

export type CommandExecutor = (
  cmd: string,
  args: string[],
  cwd: string,
) => { status: number; stdout: string; stderr: string };

const defaultExec: CommandExecutor = (cmd, args, cwd) => {
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
};

// biome-ignore lint/suspicious/noControlCharactersInRegex: strip ANSI escape codes for compact agent output
const ANSI_RE = /\x1b\[[0-9;]*[A-Za-z]/g;

export const compressDiagnosticOutput = (raw: string, maxLines = 30): string[] => {
  const clean = raw.replace(ANSI_RE, '').replace(/\r/g, '\n');
  const lines = clean.split('\n');
  const highSignal: string[] = [];
  const seen = new Set<string>();

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Strip routine Turborepo / pnpm / Vitest / Cargo progress noise
    if (
      /^• (turbo|Packages in scope|Running|Remote caching)/.test(trimmed) ||
      /:cache (hit|miss)/.test(trimmed) ||
      /^\[WARN\] (Unsupported engine|deprecated)/.test(trimmed) ||
      /^\$ (tsc|vitest|biome|depcruise)/.test(trimmed) ||
      /^[✓✔] /.test(trimmed) ||
      /^\s*✓ /.test(line) ||
      /^\s*❯ /.test(line) ||
      /^Compiling |^Finished |^Running unittests|^Doc-tests /.test(trimmed) ||
      /^Test Files\s+\d+ passed/.test(trimmed) ||
      /^Tests\s+\d+ passed/.test(trimmed) ||
      /^Start at\s+|^Duration\s+|^Import\s+\d+ modules/.test(trimmed) ||
      /^Tasks:\s+|^Cached:\s+|^Time:\s+/.test(trimmed) ||
      /Finishing writing to cache/.test(trimmed)
    ) {
      continue;
    }

    if (
      /error TS\d+|error\[E\d+\]|FAIL |AssertionError|Error:|× |x \d+ dependency|rule\s+|warning:|panicked at/i.test(
        trimmed,
      ) ||
      /\.(?:ts|tsx|js|mjs|cjs|rs|json|md|prisma|toml|yml|yaml):\d+/.test(trimmed) ||
      trimmed.startsWith('- Expected') ||
      trimmed.startsWith('+ Received')
    ) {
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        highSignal.push(trimmed);
      }
    }
  }

  if (highSignal.length > 0) {
    return highSignal.slice(0, maxLines);
  }

  // Fallback: last non-empty deduplicated lines
  const tail: string[] = [];
  for (const line of lines.slice(-40)) {
    const t = line.trim();
    if (t && !seen.has(t)) {
      seen.add(t);
      tail.push(t);
    }
  }
  return tail.slice(-maxLines);
};

const detectRuntime = (root: string): 'node' | 'rust' => {
  const marker = join(root, '.ysk-kit.json');
  if (existsSync(marker)) {
    try {
      const parsed = JSON.parse(readFileSync(marker, 'utf8')) as { runtime?: string };
      if (parsed.runtime === 'rust') return 'rust';
    } catch {
      /* ignore */
    }
  }
  if (existsSync(join(root, 'Cargo.toml')) && !existsSync(join(root, 'apps/api/package.json'))) {
    return 'rust';
  }
  return 'node';
};

export const checkCargoLayers = (root: string, exec: CommandExecutor = defaultExec): string[] => {
  if (!existsSync(join(root, 'Cargo.toml'))) return [];
  const res = exec('cargo', ['metadata', '--no-deps', '--format-version', '1'], root);
  if (res.status !== 0) {
    return compressDiagnosticOutput(`${res.stdout}\n${res.stderr}`, 15);
  }
  try {
    const meta = JSON.parse(res.stdout) as {
      packages: { name: string; dependencies: { name: string }[] }[];
    };
    const violations: string[] = [];
    for (const pkg of meta.packages) {
      if (pkg.name.endsWith('-domain') || pkg.name === 'domain') {
        for (const dep of pkg.dependencies) {
          if (/(infra|api|axum|sqlx|actix|tokio|apalis|redis)/.test(dep.name)) {
            violations.push(`cargo-layer  ${pkg.name} -> ${dep.name} (forbidden in domain)`);
          }
        }
      }
      if (pkg.name.endsWith('-application') || pkg.name === 'application') {
        for (const dep of pkg.dependencies) {
          if (/(infra|api|axum|sqlx|actix|apalis|redis)/.test(dep.name)) {
            violations.push(`cargo-layer  ${pkg.name} -> ${dep.name} (forbidden in application)`);
          }
        }
      }
    }
    return violations;
  } catch {
    return ['cargo-layer  failed to parse cargo metadata'];
  }
};

const hasGitChanges = (root: string, exec: CommandExecutor): boolean => {
  const res = exec('git', ['status', '--porcelain'], root);
  return res.status === 0 && res.stdout.trim().length > 0;
};

export const runVerify = (
  root: string,
  opts?: { changed?: boolean; exec?: CommandExecutor },
): VerifyReport => {
  const exec = opts?.exec ?? defaultExec;
  const started = Date.now();
  const runtime = detectRuntime(root);
  const changedOnly = Boolean(opts?.changed && hasGitChanges(root, exec));
  const steps: VerifyStepResult[] = [];
  const hasWorkspace = existsSync(join(root, 'package.json'));

  // 1. Layers
  {
    const t0 = Date.now();
    const diags: string[] = [];
    let ok = true;
    if (existsSync(join(root, '.dependency-cruiser.cjs'))) {
      const r = exec('pnpm', ['layers'], root);
      if (r.status !== 0) {
        ok = false;
        diags.push(...compressDiagnosticOutput(`${r.stdout}\n${r.stderr}`));
      }
    }
    if (existsSync(join(root, 'Cargo.toml'))) {
      const cargoViolations = checkCargoLayers(root, exec);
      if (cargoViolations.length > 0) {
        ok = false;
        diags.push(...cargoViolations);
      }
    }
    steps.push({ name: 'layers', ok, durationMs: Date.now() - t0, diagnostics: diags });
    if (!ok) {
      return { ok: false, runtime, changedOnly, totalMs: Date.now() - started, steps };
    }
  }

  // 2. Typecheck / Cargo Check + Clippy
  {
    const t0 = Date.now();
    const diags: string[] = [];
    let ok = true;
    if (hasWorkspace) {
      const args = changedOnly
        ? ['exec', 'turbo', 'typecheck', '--filter=...[HEAD]']
        : ['typecheck'];
      const r = exec('pnpm', args, root);
      if (r.status !== 0) {
        ok = false;
        diags.push(...compressDiagnosticOutput(`${r.stdout}\n${r.stderr}`));
      }
    }
    if (runtime === 'rust' && existsSync(join(root, 'Cargo.toml'))) {
      const r = exec(
        'cargo',
        ['clippy', '--workspace', '--all-targets', '--', '-D', 'warnings'],
        root,
      );
      if (r.status !== 0) {
        ok = false;
        diags.push(...compressDiagnosticOutput(`${r.stdout}\n${r.stderr}`));
      }
    }
    steps.push({ name: 'typecheck', ok, durationMs: Date.now() - t0, diagnostics: diags });
    if (!ok) {
      return { ok: false, runtime, changedOnly, totalMs: Date.now() - started, steps };
    }
  }

  // 3. Test
  {
    const t0 = Date.now();
    const diags: string[] = [];
    let ok = true;
    if (hasWorkspace) {
      const args = changedOnly ? ['exec', 'turbo', 'test', '--filter=...[HEAD]'] : ['test'];
      const r = exec('pnpm', args, root);
      if (r.status !== 0) {
        ok = false;
        diags.push(...compressDiagnosticOutput(`${r.stdout}\n${r.stderr}`));
      }
    }
    if (runtime === 'rust' && existsSync(join(root, 'Cargo.toml'))) {
      const r = exec('cargo', ['test', '--workspace', '--quiet'], root);
      if (r.status !== 0) {
        ok = false;
        diags.push(...compressDiagnosticOutput(`${r.stdout}\n${r.stderr}`));
      }
    }
    steps.push({ name: 'test', ok, durationMs: Date.now() - t0, diagnostics: diags });
    if (!ok) {
      return { ok: false, runtime, changedOnly, totalMs: Date.now() - started, steps };
    }
  }

  // 4. OpenAPI generation (in-process when running on this kit, or CLI fallback)
  if (existsSync(join(root, 'packages/contracts/src/api/index.ts'))) {
    const t0 = Date.now();
    let ok = true;
    const diags: string[] = [];
    try {
      generateOpenApi(root);
    } catch (err) {
      ok = false;
      diags.push(err instanceof Error ? err.message : String(err));
    }
    steps.push({ name: 'openapi', ok, durationMs: Date.now() - t0, diagnostics: diags });
    if (!ok) {
      return { ok: false, runtime, changedOnly, totalMs: Date.now() - started, steps };
    }
  }

  // 5. In-process Guardrails (agent + errors + docs-budget — zero subprocess overhead!)
  {
    const t0 = Date.now();
    const diags: string[] = [];
    const agentF = checkAgent(root);
    if (agentF.length > 0) diags.push(...formatAgentFindings(agentF).split('\n'));
    const errF = checkErrors(root);
    if (errF.length > 0) diags.push(...formatErrorFindings(errF).split('\n'));
    const budgetF = checkDocsBudget(root);
    if (budgetF.length > 0) diags.push(...formatDocsBudgetFindings(budgetF).split('\n'));
    const ok = diags.length === 0;
    steps.push({ name: 'guardrails', ok, durationMs: Date.now() - t0, diagnostics: diags });
  }

  return {
    ok: steps.every((s) => s.ok),
    runtime,
    changedOnly,
    totalMs: Date.now() - started,
    steps,
  };
};

export const formatVerifyReport = (report: VerifyReport, agentCompact = true): string => {
  const secs = (report.totalMs / 1000).toFixed(1);
  const names = report.steps.map((s) => s.name).join(', ');
  const scope = report.changedOnly ? ' [changed]' : '';
  if (report.ok) {
    if (agentCompact) {
      return `ysk-kit verify: ok (${names}${scope} — ${secs}s)`;
    }
    return [
      `ysk-kit verify: ok (${secs}s)`,
      ...report.steps.map((s) => `  ok  ${s.name.padEnd(12)} ${s.durationMs}ms`),
    ].join('\n');
  }
  const failed = report.steps.find((s) => !s.ok);
  const header = `ysk-kit verify: fail [${failed?.name ?? 'unknown'}] (${secs}s)`;
  const body = (failed?.diagnostics ?? []).map((l) => `  ${l}`).join('\n');
  return body ? `${header}\n${body}` : header;
};
