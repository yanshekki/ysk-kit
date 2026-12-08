# Blockchain RPC Gateway (`@ysk-kit/rpc`)

Language: [中文](blockchain-rpc.zh.md) · English

Connect any YSK Kit product (`saas`, `trading`, `gateway`, `desktop`, or `static-web3`) to a self-hosted **`ysk-server` Multi-Chain RPC Gateway** (or any JSON-RPC 2.0 / REST upstream) through the hexagonal `IRpcClientPort` in `@ysk-kit/rpc`.

Law: [AGENTS.md](../../AGENTS.md) — tests run against `createMemoryRpcClient()` so CI never depends on external blockchain networks.

## 1. Provision an HTTPS + WSS RPC Gateway on `ysk-server`

On your `ysk-server` host, create a validator node with `--profile rpc` and publish an authenticated Nginx HTTPS/WSS gateway:

```bash
ysk-server validators create --chain eth --network mainnet --profile rpc --slug eth-rpc --execute
ysk-server validators rpc-publish --id eth-mainnet-eth-rpc --domain rpc-eth.yourdomain.com --rate-limit 150 --execute
```

`ysk-server` mints a `yskrpc_<32hex>` API key and proxies:
- **HTTP JSON-RPC / REST**: `https://rpc-eth.yourdomain.com` (accepts `X-YSK-RPC-Key: <key>`, `Authorization: Bearer <key>`, or URL path `/k/<key>`)
- **WebSocket (`wss://`)**: `wss://rpc-eth.yourdomain.com/k/<key>/ws` (works in browsers and wallet libraries that cannot send custom WebSocket handshake headers)

Supported across all 10 `ysk-server` chains: `eth`, `avax`, `near`, `ada` (Cardano + Ogmios v7 JSON-RPC/WS), `btc` (Bitcoin Core 31 + `txindex` + `/rest`), `cosmos` (Tendermint RPC + LCD `/rest`), `sui` (JSON-RPC + indexer), `aptos` (`/v1` REST), `dot` (Substrate JSON-RPC/WS), and `sol` (Agave HTTP + PubSub WS).

## 2. Add the `rpc` capability to your YSK Kit product

```bash
pnpm ysk-kit add rpc
```

This merges `@ysk-kit/rpc` into `apps/api/package.json` and appends optional `RPC_HTTP_URL`, `RPC_WS_URL`, and `RPC_API_KEY` keys to `.env.example`.

For multi-chain products, configure chain-scoped environment variables alongside (or instead of) the default global URL:

```dotenv
# Global default
RPC_HTTP_URL=https://rpc-eth.yourdomain.com
RPC_WS_URL=wss://rpc-eth.yourdomain.com/ws
RPC_API_KEY=yskrpc_0123456789abcdef0123456789abcdef
RPC_FALLBACK_URLS=https://backup-eth.yourdomain.com

# Optional chain-scoped overrides (ETH, AVAX, NEAR, ADA, BTC, COSMOS, SUI, APTOS, DOT, SOL)
RPC_SOL_HTTP_URL=https://rpc-sol.yourdomain.com
RPC_SOL_API_KEY=yskrpc_fedcba9876543210fedcba9876543210
RPC_APTOS_HTTP_URL=https://rpc-aptos.yourdomain.com
RPC_APTOS_API_KEY=yskrpc_aptos0123456789abcdef01234567
```

## 3. Inject `IRpcClientPort` in `application/` and `infra/`

`@ysk-kit/rpc` has zero `node:*` imports and zero external runtime dependencies, so it runs in Node 26 APIs, workers, Electron, Expo, and `static-web3` Vite browsers.

```ts
import { createRpcClientFromEnv, type IRpcClientPort } from '@ysk-kit/rpc';

// In composition / infra:
const ethRpc = createRpcClientFromEnv(process.env, { chain: 'eth' });
const aptosRpc = createRpcClientFromEnv(process.env, { chain: 'aptos' });

// JSON-RPC 2.0 single & batch calls (ETH, AVAX, NEAR, ADA Ogmios, BTC, SUI, DOT, SOL)
const [chainIdHex, blockHex] = await ethRpc.batch<readonly [string, string]>([
  { method: 'eth_chainId' },
  { method: 'eth_blockNumber' },
]);

// REST calls (Aptos /v1, Cosmos LCD /rest, ETH Beacon /beacon, Bitcoin /rest)
const ledger = await aptosRpc.getJson<{ chain_id: number; block_height: string }>('/v1');

// Authenticated WSS URL (automatically injects /k/<apiKey>/ws when RPC_API_KEY is set)
const wsEndpoint = ethRpc.wsUrl();
```

### Plugging into `viem` (`static-web3` or `trading`)

Use `asEip1193Provider()` with `viem`'s `custom(...)` transport to inherit `X-YSK-RPC-Key` authentication, multi-endpoint failover, and exponential backoff without duplicating transport logic:

```ts
import { createRpcClient } from '@ysk-kit/rpc';
// import { createPublicClient, custom } from 'viem';
// import { mainnet } from 'viem/chains';

const rpc = createRpcClient({
  chain: 'eth',
  endpoints: ['https://rpc-eth.yourdomain.com', 'https://rpc-eth-backup.yourdomain.com'],
  apiKey: import.meta.env.VITE_RPC_API_KEY,
});

// const publicClient = createPublicClient({
//   chain: mainnet,
//   transport: custom(rpc.asEip1193Provider()),
// });
```

## 4. Unit test with `createMemoryRpcClient()` (zero network in CI)

Never hit a live RPC node in Vitest. Pass `createMemoryRpcClient()` into your application service:

```ts
import { createMemoryRpcClient } from '@ysk-kit/rpc';
import { describe, expect, it } from 'vitest';

describe('on-chain settlement verifier', () => {
  it('verifies block confirmation height offline', async () => {
    const rpc = createMemoryRpcClient({
      chain: 'eth',
      methods: {
        eth_blockNumber: '0x1406f40',
        eth_getTransactionReceipt: (params) => ({
          transactionHash: Array.isArray(params) ? params[0] : null,
          status: '0x1',
          blockNumber: '0x1406f30',
        }),
      },
    });

    const tipHex = await rpc.call<string>('eth_blockNumber');
    expect(Number.parseInt(tipHex, 16)).toBe(21_000_000);
    expect(rpc.calls).toHaveLength(1);
  });
});
```

## Related

- [Capabilities](../guides/capabilities.md)
- [Deploy](../guides/deploy.md)
- [Environment variables](../cli/env.md)
