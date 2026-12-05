import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateRustContracts } from './generate-rust-contracts.js';

describe('generateRustContracts', () => {
  it('compiles product Zod DTOs and as-const enums into serde Rust structs', () => {
    const root = mkdtempSync(join(tmpdir(), 'ysk-rust-contracts-'));
    mkdirSync(join(root, 'packages/contracts/src/dto'), { recursive: true });
    writeFileSync(
      join(root, 'packages/contracts/src/dto/invoice.ts'),
      `import { z } from 'zod';

export const InvoiceStatus = {
  DRAFT: 'DRAFT',
  PAID: 'PAID',
} as const;
export const InvoiceStatusSchema = z.enum(['DRAFT', 'PAID']);

export const InvoiceDtoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  amount: z.number().int(),
  status: InvoiceStatusSchema,
  organizationId: z.string().uuid().optional(),
});
`,
    );

    const out = generateRustContracts(root);
    const rust = readFileSync(out, 'utf8');
    expect(rust).toContain('pub enum InvoiceStatus');
    expect(rust).toContain('DRAFT,');
    expect(rust).toContain('pub struct InvoiceDto');
    expect(rust).toContain('pub amount: i64,');
    expect(rust).toContain('pub status: InvoiceStatus,');
    expect(rust).toContain('pub organization_id: Option<String>,');
  });
});
