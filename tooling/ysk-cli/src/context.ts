import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export type ContextOptions = {
  module?: string;
  contractsOnly?: boolean;
  json?: boolean;
};

export type RouteSummary = {
  group: string;
  action: string;
  method: string;
  path: string;
  input: string[];
  statuses: string[];
};

export type EnumSummary = {
  name: string;
  values: string[];
};

export type DtoSummary = {
  file: string;
  schemas: { name: string; fields: string[] }[];
};

export type ModelSummary = {
  source: 'prisma' | 'sql';
  name: string;
  fields: string[];
};

export type ModuleSummary = {
  name: string;
  runtime: 'node' | 'rust';
  ports: string[];
  services: string[];
};

export type ContextMap = {
  runtime: string;
  flavor: string;
  preset: string;
  db: string;
  enums: EnumSummary[];
  dtos: DtoSummary[];
  routes: RouteSummary[];
  models: ModelSummary[];
  modules: ModuleSummary[];
  sdkResources: string[];
};

const safeList = (dir: string, ext: string): string[] => {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(ext) && !f.endsWith(`.test${ext}`) && f !== `index${ext}`)
    .sort();
};

const readMarkerMeta = (
  root: string,
): { runtime: string; flavor: string; preset: string; db: string } => {
  const markerPath = join(root, '.ysk-kit.json');
  if (existsSync(markerPath)) {
    try {
      const raw = JSON.parse(readFileSync(markerPath, 'utf8')) as Record<string, string>;
      return {
        runtime: raw.runtime ?? (existsSync(join(root, 'Cargo.toml')) ? 'rust' : 'node'),
        flavor: raw.flavor ?? 'saas',
        preset: raw.preset ?? 'full',
        db: raw.db ?? 'mysql',
      };
    } catch {
      /* ignore malformed marker */
    }
  }
  const hasRustRoot =
    existsSync(join(root, 'Cargo.toml')) && !existsSync(join(root, 'apps/api/package.json'));
  return {
    runtime: hasRustRoot ? 'rust' : 'node',
    flavor: 'saas',
    preset: 'full',
    db: 'mysql',
  };
};

const extractEnums = (root: string): EnumSummary[] => {
  const dir = join(root, 'packages/contracts/src/enums');
  const out: EnumSummary[] = [];
  for (const file of safeList(dir, '.ts')) {
    const src = readFileSync(join(dir, file), 'utf8');
    const regex = /export const (\w+)\s*=\s*\{([^}]+)\}\s*as const/g;
    for (const match of src.matchAll(regex)) {
      const name = match[1];
      const body = match[2] ?? '';
      if (!name) continue;
      const values = [...body.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1] ?? '').filter(Boolean);
      const deduped = [...new Set(values)];
      out.push({ name, values: deduped });
    }
  }
  return out;
};

const extractDtos = (root: string): DtoSummary[] => {
  const dir = join(root, 'packages/contracts/src/dto');
  const out: DtoSummary[] = [];
  for (const file of safeList(dir, '.ts')) {
    const src = readFileSync(join(dir, file), 'utf8');
    const schemas: { name: string; fields: string[] }[] = [];
    const regex = /export const (\w+Schema)\s*=\s*z\.object\(\{([\s\S]*?)\}\)/g;
    for (const match of src.matchAll(regex)) {
      const name = match[1];
      const body = match[2] ?? '';
      if (!name) continue;
      const fields = [...body.matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)]
        .map((m) => m[1] ?? '')
        .filter(Boolean);
      schemas.push({ name, fields });
    }
    if (schemas.length > 0) {
      out.push({ file: file.replace(/\.ts$/, ''), schemas });
    }
  }
  return out;
};

const extractRoutes = (root: string): RouteSummary[] => {
  const dir = join(root, 'packages/contracts/src/api');
  const out: RouteSummary[] = [];
  for (const file of safeList(dir, '.ts')) {
    const group = file.replace(/\.ts$/, '');
    const src = readFileSync(join(dir, file), 'utf8');
    const routeRegex =
      /(\w+)\s*:\s*\{\s*method:\s*'(GET|POST|PUT|PATCH|DELETE)'\s*,\s*path:\s*'([^']+)'([\s\S]*?)(?=\n {2}\w+\s*:\s*\{\s*method:|\n\}\);)/g;
    for (const match of src.matchAll(routeRegex)) {
      const action = match[1] ?? '';
      const method = match[2] ?? '';
      const path = match[3] ?? '';
      const rest = match[4] ?? '';
      const input: string[] = [];
      const q = /query:\s*([A-Za-z0-9_]+)/.exec(rest);
      if (q?.[1]) input.push(`query:${q[1]}`);
      const b = /body:\s*([A-Za-z0-9_]+)/.exec(rest);
      if (b?.[1] && b[1] !== 'z') input.push(`body:${b[1]}`);
      const p = /pathParams:\s*([A-Za-z0-9_.]+)/.exec(rest);
      if (p?.[1]) input.push(p[1].startsWith('z.') ? 'params:inline' : `params:${p[1]}`);
      const respBlock = /responses:\s*\{([\s\S]*?)\}/.exec(rest)?.[1] ?? '';
      const statuses = [...respBlock.matchAll(/\b(\d{3})\s*:/g)].map((m) => m[1] ?? '');
      out.push({ group, action, method, path, input, statuses });
    }
  }
  return out;
};

const extractModels = (root: string): ModelSummary[] => {
  const out: ModelSummary[] = [];
  const prismaPath = join(root, 'apps/api/prisma/schema.prisma');
  if (existsSync(prismaPath)) {
    const src = readFileSync(prismaPath, 'utf8');
    const modelRe = /model\s+(\w+)\s*\{([\s\S]*?)\}/g;
    for (const match of src.matchAll(modelRe)) {
      const name = match[1] ?? '';
      const body = match[2] ?? '';
      const fields = body
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith('//') && !l.startsWith('@@'))
        .map((l) => l.split(/\s+/)[0] ?? '')
        .filter(Boolean);
      out.push({ source: 'prisma', name, fields });
    }
  }

  const migBase = join(root, 'crates/infra/migrations');
  if (existsSync(migBase) && statSync(migBase).isDirectory()) {
    const walkSql = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of readdirSync(dir)) {
        const p = join(dir, entry);
        if (statSync(p).isDirectory()) files.push(...walkSql(p));
        else if (entry.endsWith('.sql')) files.push(p);
      }
      return files;
    };
    const seen = new Set<string>();
    for (const sqlFile of walkSql(migBase)) {
      const sql = readFileSync(sqlFile, 'utf8');
      for (const m of sql.matchAll(
        /CREATE TABLE(?:\s+IF NOT EXISTS)?\s+[`"]?(\w+)[`"]?\s*\(([\s\S]*?)\);/gi,
      )) {
        const name = m[1] ?? '';
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const cols = (m[2] ?? '')
          .split(',')
          .map((c) => c.trim())
          .filter(
            (c) =>
              c.length > 0 && !/^(PRIMARY|FOREIGN|UNIQUE|INDEX|KEY|CONSTRAINT|CHECK)\b/i.test(c),
          )
          .map((c) => (c.split(/\s+/)[0] ?? '').replace(/[`"]/g, ''))
          .filter(Boolean);
        out.push({ source: 'sql', name, fields: cols });
      }
    }
  }
  return out;
};

const extractModules = (root: string): ModuleSummary[] => {
  const out: ModuleSummary[] = [];
  const nodeModsDir = join(root, 'apps/api/src/modules');
  if (existsSync(nodeModsDir) && statSync(nodeModsDir).isDirectory()) {
    for (const modName of readdirSync(nodeModsDir).sort()) {
      const modDir = join(nodeModsDir, modName);
      if (!statSync(modDir).isDirectory()) continue;
      const ports: string[] = [];
      const services: string[] = [];
      const domDir = join(modDir, 'domain');
      if (existsSync(domDir)) {
        for (const f of safeList(domDir, '.ts')) {
          const s = readFileSync(join(domDir, f), 'utf8');
          for (const m of s.matchAll(/export (?:interface|type) (I[A-Z]\w+)/g)) {
            if (m[1]) ports.push(m[1]);
          }
        }
      }
      const appDir = join(modDir, 'application');
      if (existsSync(appDir)) {
        for (const f of safeList(appDir, '.ts')) {
          const s = readFileSync(join(appDir, f), 'utf8');
          for (const m of s.matchAll(/export const (create\w+Service)/g)) {
            if (m[1]) services.push(m[1]);
          }
        }
      }
      out.push({ name: modName, runtime: 'node', ports, services });
    }
  }

  const rustDomDir = join(root, 'crates/domain/src');
  const rustAppDir = join(root, 'crates/application/src');
  if (existsSync(rustDomDir) || existsSync(rustAppDir)) {
    const ports: string[] = [];
    const services: string[] = [];
    if (existsSync(rustDomDir)) {
      for (const entry of readdirSync(rustDomDir)
        .filter((f) => f.endsWith('.rs'))
        .sort()) {
        const s = readFileSync(join(rustDomDir, entry), 'utf8');
        for (const m of s.matchAll(/pub trait (\w+)/g)) {
          if (m[1]) ports.push(m[1]);
        }
      }
    }
    if (existsSync(rustAppDir)) {
      for (const entry of readdirSync(rustAppDir)
        .filter((f) => f.endsWith('.rs'))
        .sort()) {
        const s = readFileSync(join(rustAppDir, entry), 'utf8');
        for (const m of s.matchAll(/pub struct (\w+Service)/g)) {
          if (m[1]) services.push(m[1]);
        }
      }
    }
    out.push({ name: 'crates', runtime: 'rust', ports, services });
  }

  return out;
};

const extractSdkResources = (root: string): string[] => {
  const dir = join(root, 'packages/sdk/src/resources');
  return safeList(dir, '.ts').map((f) => f.replace(/\.ts$/, ''));
};

const matchesFilter = (needle: string, candidates: string[]): boolean => {
  const q = needle.toLowerCase();
  const singular = q.endsWith('s') ? q.slice(0, -1) : q;
  return candidates.some((c) => {
    const low = c.toLowerCase();
    return low.includes(q) || (singular.length >= 3 && low.includes(singular));
  });
};

export const buildContextMap = (root: string, opts?: ContextOptions): ContextMap => {
  const meta = readMarkerMeta(root);
  let enums = extractEnums(root);
  let dtos = extractDtos(root);
  let routes = extractRoutes(root);
  let models = opts?.contractsOnly ? [] : extractModels(root);
  let modules = opts?.contractsOnly ? [] : extractModules(root);
  let sdkResources = opts?.contractsOnly ? [] : extractSdkResources(root);

  if (opts?.module) {
    const m = opts.module;
    // Map common module aliases like identity -> auth/user
    const aliases = m === 'identity' ? ['identity', 'auth', 'user', 'session', 'otp'] : [m];
    const check = (vals: string[]) => aliases.some((a) => matchesFilter(a, vals));
    enums = enums.filter((e) => check([e.name]));
    dtos = dtos.filter((d) => check([d.file, ...d.schemas.map((s) => s.name)]));
    routes = routes.filter((r) => check([r.group, r.path]));
    models = models.filter((mod) => check([mod.name]));
    modules = modules.filter((mod) => check([mod.name, ...mod.services, ...mod.ports]));
    sdkResources = sdkResources.filter((r) => check([r]));
  }

  return {
    ...meta,
    enums,
    dtos,
    routes,
    models,
    modules,
    sdkResources,
  };
};

const trimSchema = (name: string): string => name.replace(/Schema$/, '');

export const formatContextMap = (map: ContextMap): string => {
  const lines: string[] = [];
  lines.push(
    `# ysk-kit context [runtime=${map.runtime} flavor=${map.flavor} preset=${map.preset} db=${map.db}]`,
  );

  if (map.enums.length > 0) {
    lines.push('## Enums');
    for (const e of map.enums) {
      lines.push(`- ${e.name}: ${e.values.join('|')}`);
    }
  }

  if (map.dtos.length > 0) {
    lines.push('## DTOs');
    for (const d of map.dtos) {
      const summary = d.schemas
        .map((s) => `${trimSchema(s.name)}{${s.fields.join(',')}}`)
        .join(' ');
      lines.push(`- ${d.file}: ${summary}`);
    }
  }

  if (map.routes.length > 0) {
    lines.push('## Routes');
    for (const r of map.routes) {
      const inp = r.input.length > 0 ? ` (${r.input.map((x) => trimSchema(x)).join(',')})` : '';
      lines.push(`- ${r.group}.${r.action}: ${r.method} ${r.path}${inp} [${r.statuses.join(',')}]`);
    }
  }

  if (map.models.length > 0) {
    lines.push('## Models');
    for (const m of map.models) {
      lines.push(`- ${m.name}(${m.source}): ${m.fields.join(',')}`);
    }
  }

  if (map.modules.length > 0) {
    lines.push('## Modules');
    for (const mod of map.modules) {
      lines.push(
        `- ${mod.name}(${mod.runtime}): ports=[${mod.ports.join(',')}] svc=[${mod.services.join(',')}]`,
      );
    }
  }

  if (map.sdkResources.length > 0) {
    lines.push(`## SDK: [${map.sdkResources.join(',')}] + client.contract.<group>.<action>`);
  }

  return lines.join('\n');
};
