import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { addModule } from './add-module.js';
import { addRoute } from './add-route.js';

describe('addRoute', () => {
  it('patches contract, service, handler, and sdk resource for an existing module', () => {
    const root = mkdtempSync(join(tmpdir(), 'ysk-route-'));
    mkdirSync(join(root, 'packages/contracts/src/api'), { recursive: true });
    mkdirSync(join(root, 'packages/contracts/src/dto'), { recursive: true });
    writeFileSync(
      join(root, 'packages/contracts/src/api/index.ts'),
      `import { defineContract } from '../contract.js';\nconst c = defineContract();\nexport const appContract = c.router({});\n`,
    );
    writeFileSync(join(root, 'packages/contracts/src/dto/index.ts'), '');

    addModule(root, 'booking', { prisma: false, web: false });
    const logs = addRoute(root, 'booking', 'archive', { method: 'POST' });
    expect(logs.length).toBeGreaterThanOrEqual(4);

    expect(readFileSync(join(root, 'packages/contracts/src/api/booking.ts'), 'utf8')).toContain(
      "path: '/v1/booking/:id/archive'",
    );
    expect(
      readFileSync(
        join(root, 'apps/api/src/modules/booking/application/booking-service.ts'),
        'utf8',
      ),
    ).toContain('archive:');
    expect(
      readFileSync(join(root, 'apps/api/src/modules/booking/infra/booking-router.ts'), 'utf8'),
    ).toContain('archive:');
    expect(readFileSync(join(root, 'packages/sdk/src/resources/booking.ts'), 'utf8')).toContain(
      'archive: (id: string)',
    );
  });
});
