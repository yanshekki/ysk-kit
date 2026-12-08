# 區塊鏈 RPC Gateway 對接（`@ysk-kit/rpc`）

Language: [English](blockchain-rpc.md) · 中文

透過 `@ysk-kit/rpc` 的六角架構 `IRpcClientPort`，讓任何 YSK Kit 產品（`saas`、`trading`、`gateway`、`desktop` 或 `static-web3`）直接連接自建 **`ysk-server` 多鏈 RPC Gateway**（或任何 JSON-RPC 2.0／REST 節點）。

法律：[AGENTS.zh.md](../../AGENTS.zh.md)——單元測試一律使用 `createMemoryRpcClient()`，確保 CI 零外部區塊鏈網路依賴。

## 1. 在 `ysk-server` 開通 HTTPS + WSS RPC Gateway

在 `ysk-server` 主機上以 `--profile rpc` 建立節點，並一鍵發佈受保護的 Nginx HTTPS/WSS Gateway：

```bash
ysk-server validators create --chain eth --network mainnet --profile rpc --slug eth-rpc --execute
ysk-server validators rpc-publish --id eth-mainnet-eth-rpc --domain rpc-eth.yourdomain.com --rate-limit 150 --execute
```

`ysk-server` 會自動簽發 `yskrpc_<32hex>` API 金鑰並代理：
- **HTTP JSON-RPC／REST**：`https://rpc-eth.yourdomain.com`（同時支援 `X-YSK-RPC-Key: <key>`、`Authorization: Bearer <key>` 或網址路徑 `/k/<key>`）
- **WebSocket（`wss://`）**：`wss://rpc-eth.yourdomain.com/k/<key>/ws`（方便無法在 WebSocket 握手附加自訂 Header 的瀏覽器與錢包 SDK 直接連線）

完整支援 `ysk-server` 全部 10 條公鏈：`eth`、`avax`、`near`、`ada`（Cardano + Ogmios v7 JSON-RPC/WS）、`btc`（Bitcoin Core 31 + `txindex` + `/rest`）、`cosmos`（Tendermint RPC + LCD `/rest`）、`sui`（JSON-RPC + Indexer）、`aptos`（`/v1` REST）、`dot`（Substrate JSON-RPC/WS）及 `sol`（Agave HTTP + PubSub WS）。

## 2. 在 YSK Kit 產品加入 `rpc` 能力

```bash
pnpm ysk-kit add rpc
```

命令會把 `@ysk-kit/rpc` 加入 `apps/api/package.json`，並在 `.env.example` 補上可選的 `RPC_HTTP_URL`、`RPC_WS_URL` 與 `RPC_API_KEY`。

多鏈產品可同時設定全域預設或按鏈分開的環境變數：

```dotenv
# 全域預設
RPC_HTTP_URL=https://rpc-eth.yourdomain.com
RPC_WS_URL=wss://rpc-eth.yourdomain.com/ws
RPC_API_KEY=yskrpc_0123456789abcdef0123456789abcdef
RPC_FALLBACK_URLS=https://backup-eth.yourdomain.com

# 可選按鏈覆寫（ETH、AVAX、NEAR、ADA、BTC、COSMOS、SUI、APTOS、DOT、SOL）
RPC_SOL_HTTP_URL=https://rpc-sol.yourdomain.com
RPC_SOL_API_KEY=yskrpc_fedcba9876543210fedcba9876543210
RPC_APTOS_HTTP_URL=https://rpc-aptos.yourdomain.com
RPC_APTOS_API_KEY=yskrpc_aptos0123456789abcdef01234567
```

## 3. 在 `application/` 與 `infra/` 注入 `IRpcClientPort`

`@ysk-kit/rpc` 不含任何 `node:*` 匯入與外部執行期依賴，可同時運行於 Node 26 API、worker、Electron、Expo 及 `static-web3` Vite 瀏覽器。

```ts
import { createRpcClientFromEnv, type IRpcClientPort } from '@ysk-kit/rpc';

// 在 composition / infra 建立 adapter：
const ethRpc = createRpcClientFromEnv(process.env, { chain: 'eth' });
const aptosRpc = createRpcClientFromEnv(process.env, { chain: 'aptos' });

// JSON-RPC 2.0 單次與 Batch 呼叫（ETH、AVAX、NEAR、ADA Ogmios、BTC、SUI、DOT、SOL）
const [chainIdHex, blockHex] = await ethRpc.batch<readonly [string, string]>([
  { method: 'eth_chainId' },
  { method: 'eth_blockNumber' },
]);

// REST 呼叫（Aptos /v1、Cosmos LCD /rest、ETH Beacon /beacon、Bitcoin /rest）
const ledger = await aptosRpc.getJson<{ chain_id: number; block_height: string }>('/v1');

// 自動帶入金鑰路徑的 WSS 網址（已設 RPC_API_KEY 時自動轉為 /k/<apiKey>/ws）
const wsEndpoint = ethRpc.wsUrl();
```

### 嵌入 `viem`（適用於 `static-web3` 或 `trading`）

使用 `asEip1193Provider()` 配合 `viem` 的 `custom(...)` transport，即可直接沿用 `X-YSK-RPC-Key` 認證、多節點自動 Failover 與指數退避重試：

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

## 4. 使用 `createMemoryRpcClient()` 進行離線單元測試

Vitest 測試絕不連往真實鏈上節點，直接將 `createMemoryRpcClient()` 注入 application service：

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

## 相關文件

- [能力](../guides/capabilities.zh.md)
- [部署](../guides/deploy.zh.md)
- [環境變數](../cli/env.zh.md)
