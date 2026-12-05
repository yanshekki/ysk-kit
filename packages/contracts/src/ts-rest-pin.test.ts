import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineContract, initContract } from './contract.js';

/** Keep in lockstep with docs/adr/0001-ts-rest.md (v2 exit to in-tree defineContract). */
describe('in-tree defineContract (ADR 0001 exit)', () => {
  it('removes @ts-rest/core from runtime dependencies', () => {
    const pkgPath = join(dirname(fileURLToPath(import.meta.url)), '../package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
      dependencies: Record<string, string>;
    };
    expect(pkg.dependencies['@ts-rest/core']).toBeUndefined();
    expect(pkg.dependencies.zod).toBeDefined();
  });

  it('preserves plain router objects and initContract compatibility', () => {
    const c = defineContract();
    const compat = initContract();
    const schema = z.object({ ok: z.literal(true) });
    const router = c.router({
      ping: {
        method: 'GET',
        path: '/ping',
        responses: { 200: schema },
        summary: 'Ping',
      },
    });
    const compatRouter = compat.router({
      ping: {
        method: 'GET',
        path: '/ping',
        responses: { 200: schema },
      },
    });
    expect(router.ping.method).toBe('GET');
    expect(router.ping.path).toBe('/ping');
    expect(compatRouter.ping.path).toBe('/ping');
  });
});
