import { describe, expect, it } from 'vitest';
import {
  createMemoryRpcClient,
  createRpcClient,
  createRpcClientFromEnv,
  RPC_CHAINS,
  RpcError,
} from './index.js';

describe('@ysk-kit/rpc', () => {
  it('lists all 10 ysk-server blockchain gateway chains', () => {
    expect(RPC_CHAINS).toEqual([
      'eth',
      'avax',
      'near',
      'ada',
      'btc',
      'cosmos',
      'sui',
      'aptos',
      'dot',
      'sol',
    ]);
  });

  it('sends JSON-RPC 2.0 single calls with X-YSK-RPC-Key and Bearer headers', async () => {
    const seen: { url: string; headers: Record<string, string>; body: unknown }[] = [];
    const fakeFetch: typeof fetch = async (input, init) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const headers = Object.fromEntries(new Headers(init?.headers).entries());
      const body = JSON.parse(String(init?.body ?? '{}')) as { id: number; method: string };
      seen.push({ url, headers, body });
      return new Response(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: '0x13b4a0' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const client = createRpcClient({
      chain: 'eth',
      url: 'https://rpc-eth.example.com/',
      apiKey: 'yskrpc_0123456789abcdef0123456789abcdef',
      fetchImpl: fakeFetch,
    });

    const blockHex = await client.call<string>('eth_blockNumber');
    expect(blockHex).toBe('0x13b4a0');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe('https://rpc-eth.example.com');
    expect(seen[0]?.headers['x-ysk-rpc-key']).toBe('yskrpc_0123456789abcdef0123456789abcdef');
    expect(seen[0]?.headers.authorization).toBe('Bearer yskrpc_0123456789abcdef0123456789abcdef');
  });

  it('supports /k/<apiKey> URL path auth and derives authenticated WSS endpoint URLs', async () => {
    let calledUrl = '';
    const client = createRpcClient({
      chain: 'sol',
      url: 'https://rpc-sol.example.com',
      apiKey: 'yskrpc_secret123',
      authMode: 'path',
      fetchImpl: async (input) => {
        calledUrl = typeof input === 'string' ? input : input.toString();
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: 318_500_123 }), {
          status: 200,
        });
      },
    });

    const slot = await client.call<number>('getSlot');
    expect(slot).toBe(318_500_123);
    expect(calledUrl).toBe('https://rpc-sol.example.com/k/yskrpc_secret123');
    expect(client.wsUrl()).toBe('wss://rpc-sol.example.com/k/yskrpc_secret123/ws');
  });

  it('correlates out-of-order JSON-RPC 2.0 batch responses by id', async () => {
    const client = createRpcClient({
      chain: 'eth',
      url: 'https://rpc-eth.example.com',
      fetchImpl: async (_input, init) => {
        const reqs = JSON.parse(String(init?.body ?? '[]')) as { id: number; method: string }[];
        const reversed = [...reqs].reverse().map((r) => ({
          jsonrpc: '2.0',
          id: r.id,
          result: r.method === 'eth_chainId' ? '0x1' : '0x20',
        }));
        return new Response(JSON.stringify(reversed), { status: 200 });
      },
    });

    const [chainId, gasPrice] = await client.batch<readonly [string, string]>([
      { method: 'eth_chainId' },
      { method: 'eth_gasPrice' },
    ]);
    expect(chainId).toBe('0x1');
    expect(gasPrice).toBe('0x20');
  });

  it('fails over across multiple endpoints on 503/429 but never retries deterministic JSON-RPC -32601 errors', async () => {
    const attempted: string[] = [];
    const client = createRpcClient({
      chain: 'sui',
      endpoints: ['https://primary-ysk.example.com', 'https://fallback-ysk.example.com'],
      maxRetries: 2,
      retryBaseDelayMs: 0,
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.toString();
        attempted.push(url);
        const body = JSON.parse(String(init?.body ?? '{}')) as { id: number; method: string };
        if (body.method === 'admin_addPeer') {
          return new Response(
            JSON.stringify({
              jsonrpc: '2.0',
              id: body.id,
              error: { code: -32601, message: 'Method forbidden by RPC gateway' },
            }),
            { status: 200 },
          );
        }
        if (url.includes('primary-ysk')) {
          return new Response('Bad Gateway', { status: 503 });
        }
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: '987654' }), {
          status: 200,
        });
      },
    });

    const checkpoint = await client.call<string>('sui_getLatestCheckpointSequenceNumber');
    expect(checkpoint).toBe('987654');
    expect(attempted).toEqual([
      'https://primary-ysk.example.com',
      'https://fallback-ysk.example.com',
    ]);

    attempted.length = 0;
    await expect(client.call('admin_addPeer')).rejects.toMatchObject({
      code: 'RPC_RESPONSE_ERROR',
      rpcCode: -32601,
    });
    expect(attempted).toHaveLength(1);
  });

  it('supports REST getJson/postJson (Aptos / Cosmos LCD / ETH Beacon) and EIP-1193 provider adapter', async () => {
    const client = createRpcClient({
      chain: 'aptos',
      url: 'https://rpc-aptos.example.com',
      apiKey: 'yskrpc_aptos_key',
      fetchImpl: async (input, init) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.endsWith('/v1') && init?.method === 'GET') {
          return new Response(JSON.stringify({ chain_id: 1, block_height: '250000000' }), {
            status: 200,
          });
        }
        const body = JSON.parse(String(init?.body ?? '{}')) as { id?: number; method?: string };
        if (body.method === 'eth_chainId') {
          return new Response(
            JSON.stringify({ jsonrpc: '2.0', id: body.id ?? 1, result: '0xa86a' }),
            {
              status: 200,
            },
          );
        }
        return new Response(JSON.stringify({ submitted: true }), { status: 200 });
      },
    });

    const ledger = await client.getJson<{ chain_id: number; block_height: string }>('/v1');
    expect(ledger.block_height).toBe('250000000');

    const txRes = await client.postJson<{ submitted: boolean }>('/v1/transactions', {
      sender: '0x1',
    });
    expect(txRes.submitted).toBe(true);

    const provider = client.asEip1193Provider();
    expect(await provider.request({ method: 'eth_chainId' })).toBe('0xa86a');
  });

  it('resolves chain-scoped or global env vars and returns an unconfigured guard when unset', async () => {
    const unconfigured = createRpcClientFromEnv({}, { chain: 'btc' });
    await expect(unconfigured.call('getblockchaininfo')).rejects.toBeInstanceOf(RpcError);
    await expect(unconfigured.call('getblockchaininfo')).rejects.toMatchObject({
      code: 'RPC_NOT_CONFIGURED',
    });

    const fromEnv = createRpcClientFromEnv(
      {
        RPC_HTTP_URL: 'https://default-rpc.example.com',
        RPC_ADA_HTTP_URL: 'https://ogmios-ada.example.com',
        RPC_ADA_API_KEY: 'yskrpc_ada',
      },
      {
        chain: 'ada',
        fetchImpl: async () =>
          new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { epoch: 530 } }), {
            status: 200,
          }),
      },
    );
    expect(fromEnv.httpUrl()).toBe('https://ogmios-ada.example.com');
    expect(fromEnv.wsUrl()).toBe('wss://ogmios-ada.example.com/k/yskrpc_ada/ws');
    expect(await fromEnv.call<{ epoch: number }>('queryLedgerState/epoch')).toEqual({ epoch: 530 });
  });

  it('provides deterministic in-memory createMemoryRpcClient for offline unit tests', async () => {
    const mem = createMemoryRpcClient({
      chain: 'cosmos',
      methods: {
        eth_blockNumber: '0x99',
        eth_getBalance: (params) =>
          Array.isArray(params) && params[0] === '0xabc' ? '0x100' : '0x0',
      },
      restRoutes: {
        'GET /cosmos/base/tendermint/v1beta1/blocks/latest': {
          block: { header: { height: '24500000' } },
        },
      },
    });

    expect(await mem.call<string>('eth_blockNumber')).toBe('0x99');
    expect(await mem.call<string>('eth_getBalance', ['0xabc', 'latest'])).toBe('0x100');
    const [b1, b2] = await mem.batch<readonly [string, string]>([
      { method: 'eth_blockNumber' },
      { method: 'eth_getBalance', params: ['0xdef', 'latest'] },
    ]);
    expect([b1, b2]).toEqual(['0x99', '0x0']);

    const cosmosLatest = await mem.getJson<{ block: { header: { height: string } } }>(
      '/cosmos/base/tendermint/v1beta1/blocks/latest',
    );
    expect(cosmosLatest.block.header.height).toBe('24500000');
    expect(mem.calls).toHaveLength(5);

    await expect(mem.call('unknown_method')).rejects.toMatchObject({
      code: 'RPC_RESPONSE_ERROR',
      rpcCode: -32601,
    });
  });

  it('rejects file URLs, metadata hosts, and absolute request paths while allowing operator localhost', async () => {
    expect(() => createRpcClient({ url: 'file:///etc/passwd' })).toThrow(RpcError);
    expect(() => createRpcClient({ url: 'https://169.254.169.254/latest' })).toThrow(RpcError);
    const local = createRpcClient({
      url: 'http://127.0.0.1:8545',
      fetchImpl: async () =>
        new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: '0x1' }), { status: 200 }),
    });
    await expect(local.call('eth_chainId')).resolves.toBe('0x1');
    const client = createRpcClient({
      url: 'https://rpc-eth.example.com',
      apiKey: 'yskrpc_secret123',
      authMode: 'path',
      fetchImpl: async () => {
        throw new Error('no fetch');
      },
    });
    await expect(
      client.call('eth_blockNumber', undefined, { path: 'https://evil.example' }),
    ).rejects.toMatchObject({
      code: 'RPC_INVALID_URL',
    });
    await expect(client.call('eth_blockNumber')).rejects.toMatchObject({
      code: 'RPC_NETWORK_ERROR',
    });
    try {
      await client.call('eth_blockNumber');
    } catch (err) {
      expect((err as RpcError).endpoint).toContain('/k/[redacted]');
      expect((err as RpcError).endpoint).not.toContain('yskrpc_secret123');
    }
  });
});
