import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildContextMap, formatContextMap } from './context.js';

const kitRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('ysk-kit context', () => {
  it('builds a compact deterministic map of contracts, models, modules, and sdk under 12 KiB', () => {
    const map = buildContextMap(kitRoot);
    const rendered = formatContextMap(map);
    expect(Buffer.byteLength(rendered, 'utf8')).toBeLessThan(12 * 1024);
    expect(rendered).toContain('UserStatus: ACTIVE|INVITED|SUSPENDED|DELETED');
    expect(rendered).toContain('users.list: GET /v1/users');
    expect(rendered).toContain('User(prisma):');
    expect(rendered).toContain('identity(node):');
    expect(rendered).toContain('client.contract.<group>.<action>');
  });

  it('scopes output under 2.5 KiB when --module is supplied', () => {
    const map = buildContextMap(kitRoot, { module: 'identity' });
    const rendered = formatContextMap(map);
    expect(Buffer.byteLength(rendered, 'utf8')).toBeLessThan(2560);
    expect(rendered).toContain('auth.login: POST /v1/auth/login');
    expect(rendered).toContain('users.list: GET /v1/users');
    expect(rendered).not.toContain('billing.plans');
  });

  it('omits models and modules when --contracts is supplied', () => {
    const map = buildContextMap(kitRoot, { contractsOnly: true });
    expect(map.models).toEqual([]);
    expect(map.modules).toEqual([]);
    expect(map.routes.length).toBeGreaterThan(5);
  });
});
