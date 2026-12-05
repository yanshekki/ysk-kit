import { appContract } from '@ysk-kit/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createContractClient } from './contract-client.js';
import { HttpClient } from './http.js';
import { memoryTokenStore } from './token-store.js';

describe('createContractClient', () => {
  it('calls GET, query, and path+POST routes and unwraps envelope data', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/health')) {
        return new Response(JSON.stringify({ ok: true, data: { status: 'ok' } }), { status: 200 });
      }
      if (url.includes('/v1/users?limit=10')) {
        return new Response(JSON.stringify({ ok: true, data: { items: [], nextCursor: null } }), {
          status: 200,
        });
      }
      if (url.endsWith('/v1/users/u-123/suspend') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              id: '00000000-0000-0000-0000-000000000001',
              email: 'a@ysk.hk',
              name: 'A',
              role: 'USER',
              status: 'SUSPENDED',
              createdAt: '2026-12-05T00:00:00.000Z',
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({ ok: false, error: { code: 'NOT_FOUND', message: 'missing' } }),
        { status: 404 },
      );
    });

    const http = new HttpClient({
      baseUrl: 'http://localhost:3001',
      platform: 'web',
      tokenStore: memoryTokenStore(),
      fetchImpl: fetchMock,
    });

    const rpc = createContractClient(http, appContract);
    const health = await rpc.health.get();
    expect(health.status).toBe('ok');

    const page = await rpc.users.list({ query: { limit: 10 } });
    expect(page.items).toEqual([]);

    const suspended = await rpc.users.suspend({ params: { id: 'u-123' } });
    expect(suspended.status).toBe('SUSPENDED');
  });
});
