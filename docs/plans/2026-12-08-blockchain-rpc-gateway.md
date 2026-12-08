---
plan: lean
---

# Plan: Blockchain Rpc Gateway

| | |
|---|---|
| **Slug** | `blockchain-rpc-gateway` |
| **Date** | 2026-12-08 |
| **Status** | active |
| **Canonical file** | `docs/plans/2026-12-08-blockchain-rpc-gateway.md` |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-08-blockchain-rpc-gateway.md`. After `/compact`, re-read only Decision.

## Decision

Add a zero-bloat, domain-neutral `@ysk-kit/rpc` hexagonal client library (`packages/rpc`) and `rpc` platform capability (`ysk-kit add rpc`) pairing directly with `ysk-server`'s 10-chain HTTPS/WSS + API-Key RPC Gateway (`eth`, `avax`, `near`, `ada`, `btc`, `cosmos`, `sui`, `aptos`, `dot`, `sol`).
`@ysk-kit/rpc` uses only standard WinterCG `fetch` and `AbortController` (no `node:*` imports, no TypeScript `enum`, no heavy wallet SDK dependencies), so both server/worker runtimes (`apps/api`, `trading`) and web apps (`static-web3`, `viem` custom EIP-1193 transport) can consume `IRpcClientPort`.
It supports JSON-RPC 2.0 single/batch calls, REST `getJson`/`postJson` (Aptos `/v1`, Cosmos LCD `/rest`, ETH `/beacon`), dual-mode `X-YSK-RPC-Key` + `Authorization: Bearer` header or `/k/<key>` URL auth, multi-endpoint failover with exponential backoff on transient 429/5xx/network errors, `wsUrl()` WSS resolution, `asEip1193Provider()`, and deterministic `createMemoryRpcClient()` for zero-network unit tests.
Bundle alongside Dec 2026 weekly + Dec 8 stable dependency bumps (`turbo 2.11.14`, `@tanstack/react-query 5.108.6`, `bullmq 6.7.13`, `nodemailer 10.6.4`) and supply catalog refresh (`2026-12-08`) as a lockstep `minor` changeset (`v1.8.0`).

## Files

- `packages/rpc/{package.json,tsconfig.json,tsconfig.build.json,README.md,src/index.ts,src/index.test.ts}`
- `packages/config/src/index.ts` & `.env.example` (optional `RPC_HTTP_URL`, `RPC_WS_URL`, `RPC_API_KEY`)
- `tooling/ysk-cli/src/{add-capability.ts,capability-catalog.ts,add-capability.test.ts,published-esm.test.ts,supply/catalog.json}`
- `tooling/create-ysk-app/src/scaffold.ts` (`static-web3` & `trading` `.env.example` and `WEB3.{md,zh.md}`)
- `.github/pack-and-run.mjs`, `.changeset/weekly-2026-12-06.md`
- Bilingual docs: `docs/recipes/blockchain-rpc.{md,zh.md}`, `docs/recipes/README.{md,zh.md}`, `docs/guides/{capabilities,deploy,testing}.{md,zh.md}`, `docs/cli/{env,ysk-kit,workspace-scripts}.{md,zh.md}`, `docs/architecture.{md,zh.md}`, `docs/product-plan.{md,zh.md}`, `README.{md,zh.md}`, `CHANGELOG.{md,zh.md}`

## Tests

- `packages/rpc/src/index.test.ts`: Given an `IRpcClientPort` backed by fake `fetch` or `createMemoryRpcClient`, when calling JSON-RPC single/batch, REST `getJson`/`postJson`, `X-YSK-RPC-Key` / `/k/<key>` auth, primary-to-fallback failover on 503/429/timeout, non-retry on JSON-RPC `-32601`/`-32602`, `wsUrl()`, and `asEip1193Provider()`, then results and `RpcError` codes resolve deterministically offline.
- `tooling/ysk-cli/src/add-capability.test.ts`: Given a fixture product, when running `ysk-kit add rpc`, then `RPC_HTTP_URL`, `RPC_WS_URL`, `RPC_API_KEY` and `@ysk-kit/rpc` are merged idempotently.
- Out of scope: live external blockchain network calls in CI; replacing `prom-client` major or upgrading held majors (`TypeScript 7`, `Prisma 8 RC`).

## Risks

- New 27th public package `@ysk-kit/rpc` requires a one-time npmjs.com bootstrap publish + Trusted Publisher (`yanshekki/ysk-kit` / `release.yml`) setup before merging `changeset-release/main`; documented in release notes. Revert: `git revert` the PR commit.

## Done

- `pnpm ysk-kit plan --check docs/plans/2026-12-08-blockchain-rpc-gateway.md` → `ok`
- `pnpm build:packages && node .github/pack-and-run.mjs` → `pack-and-run ok for 27 packages`
- `pnpm ysk-kit verify --agent` → `verify: ok`

## Open questions

none
