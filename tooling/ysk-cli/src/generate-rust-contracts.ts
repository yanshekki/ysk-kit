import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CORE_DTO_FILES = new Set([
  'api-key.ts',
  'audit.ts',
  'auth.ts',
  'billing.ts',
  'device.ts',
  'file.ts',
  'index.ts',
  'llm.ts',
  'notification.ts',
  'organization.ts',
  'user.ts',
]);

const toSnakeCase = (s: string): string =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase();

const mapZodFieldToRust = (expr: string): string => {
  const clean = expr.trim().replace(/,$/, '');
  const isOptional = clean.includes('.optional()') || clean.includes('.nullish()');
  const isNullable = clean.includes('.nullable()');
  let base = 'String';
  if (/z\.number\(\)\.int\(\)/.test(clean)) base = 'i64';
  else if (/z\.number\(\)/.test(clean)) base = 'f64';
  else if (/z\.boolean\(\)/.test(clean)) base = 'bool';
  else {
    const schemaRef = /^([A-Z][A-Za-z0-9_]*)Schema/.exec(clean);
    if (schemaRef?.[1]) {
      base = schemaRef[1];
    }
  }
  return isOptional || isNullable ? `Option<${base}>` : base;
};

export const renderRustContractsFromDtoSource = (src: string): string => {
  const blocks: string[] = [];

  // 1. Exported as-const enums in DTO files (e.g. InvoiceStatus)
  const enumRe = /export const (\w+)\s*=\s*\{([^}]+)\}\s*as const;/g;
  for (const match of src.matchAll(enumRe)) {
    const name = match[1];
    const body = match[2] ?? '';
    if (!name) continue;
    const variants = [...body.matchAll(/^\s*(\w+)\s*:/gm)].map((m) => m[1] ?? '').filter(Boolean);
    if (variants.length > 0) {
      blocks.push(
        `#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]\npub enum ${name} {\n${variants.map((v) => `    ${v},`).join('\n')}\n}`,
      );
    }
  }

  // 2. z.object DTO / Command schemas
  const objRe = /export const (\w+)Schema\s*=\s*z\.object\(\{([\s\S]*?)\}\);/g;
  for (const match of src.matchAll(objRe)) {
    const typeName = match[1];
    const body = match[2] ?? '';
    if (!typeName) continue;
    const fields: string[] = [];
    for (const line of body.split(/\r?\n/)) {
      const m = /^\s*([A-Za-z0-9_]+)\s*:\s*(.+?)\s*,?\s*$/.exec(line);
      if (!m?.[1] || !m[2]) continue;
      const rawName = m[1];
      const snake = toSnakeCase(rawName);
      const rustType = mapZodFieldToRust(m[2]);
      const optAttr = rustType.startsWith('Option<')
        ? '    #[serde(skip_serializing_if = "Option::is_none")]\n'
        : '';
      fields.push(`${optAttr}    pub ${snake}: ${rustType},`);
    }
    blocks.push(
      `#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]\n#[serde(rename_all = "camelCase")]\npub struct ${typeName} {\n${fields.join('\n')}\n}`,
    );
  }

  return blocks.join('\n\n');
};

export const generateRustContracts = (root: string): string => {
  const dtoDir = join(root, 'packages/contracts/src/dto');
  const outPath = join(root, 'crates/contracts/src/generated.rs');
  const sections: string[] = [
    '// Auto-generated from @ysk-kit/contracts DTOs via `pnpm ysk-kit generate rust-contracts`.',
    '// Do not hand-edit; update packages/contracts/src/dto/*.ts instead.',
  ];

  if (existsSync(dtoDir)) {
    const files = readdirSync(dtoDir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !CORE_DTO_FILES.has(f))
      .sort();

    if (files.length > 0) {
      sections.push('use serde::{Deserialize, Serialize};');
      for (const file of files) {
        const rendered = renderRustContractsFromDtoSource(readFileSync(join(dtoDir, file), 'utf8'));
        if (rendered.trim().length > 0) {
          sections.push(`// --- ${file} ---\n${rendered}`);
        }
      }
    }
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${sections.join('\n\n')}\n`);
  return outPath;
};
