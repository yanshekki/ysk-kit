import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USER_ROLE_VALUES, USER_STATUS_VALUES } from '@ysk-kit/contracts';
import { describe, expect, it } from 'vitest';
import { assertPrismaEnumsMatchContracts, parsePrismaEnum } from './enum-drift.js';

const packageDir = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(packageDir, '../../../apps/api/prisma/schema.prisma');
const rustContractsPath = join(packageDir, '../../../crates/contracts/src/lib.rs');
const markerPath = join(packageDir, '../../../.ysk-kit.json');

const productMarker = (): { flavor?: string; runtime?: string } => {
  if (!existsSync(markerPath)) return {};
  return JSON.parse(readFileSync(markerPath, 'utf8')) as { flavor?: string; runtime?: string };
};

describe('prisma / rust enum drift', () => {
  it('parses enum blocks', () => {
    expect(parsePrismaEnum('enum Foo {\n  A\n  B\n}\n', 'Foo')).toEqual(['A', 'B']);
  });

  // static-web3 has no API; runtime=rust uses crates/contracts instead of Prisma.
  it.skipIf(productMarker().flavor === 'static-web3' || productMarker().runtime === 'rust')(
    'matches contracts against apps/api schema',
    () => {
      const schema = readFileSync(schemaPath, 'utf8');
      expect(() => assertPrismaEnumsMatchContracts(schema)).not.toThrow();
    },
  );

  it.skipIf(productMarker().runtime !== 'rust')(
    'matches contracts against crates/contracts enums',
    () => {
      const rustSrc = readFileSync(rustContractsPath, 'utf8');
      for (const v of USER_ROLE_VALUES) {
        expect(rustSrc).toContain(v);
      }
      for (const v of USER_STATUS_VALUES) {
        expect(rustSrc).toContain(v);
      }
    },
  );
});
