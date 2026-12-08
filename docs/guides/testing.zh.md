# 測試

Language: [English](testing.md) · 中文

給 agent 的程序：先 [test-plan](../skills/test-plan.zh.md)（排序案例），再 [write-tests](../skills/write-tests.zh.md)（在本倉怎麼寫）。UI 畫面還要 [ui-review](../skills/ui-review.zh.md)。

## 垂直 TDD

[test-plan](../skills/test-plan.zh.md) 層對映表的列就是**接縫**。行為改動時，一次只走**一條垂直切片**：

1. 選最高風險案例。在該層寫**一條** `it(...)`。確認它是**紅燈**。
2. 寫讓該 `it` 轉綠的**最少**程式（合約 → `application/` → HTTP）。先不要重構。
3. 切片保持綠色，再處理下一項風險。

不要先寫計劃裏每一條 `it` 再寫模組（橫切）。修 bug 維持回歸先行。可複製的逐步說明：[垂直 TDD 切片](../recipes/vertical-tdd-slice.zh.md)。

## Vitest（預設）

API 測試注入記憶體 port。它們不啟動 MySQL、Redis、Stripe、Twilio、FCM、Jaeger 或 Grafana。`create-memory-input.ts` 組出與生產 composition 相同的 service。

```bash
pnpm test
pnpm test:coverage
```

Coverage 用 Vitest v8，範圍是 `apps/*/src`、`packages/*/src` 與兩套 CLI 的 `src`。略過 generated Prisma、templates、e2e、`infra/prisma-*.ts` 與行程入口（`main.ts`、`worker.ts`、Vite `main.tsx`）。設定門檻是行、函式、陳述式、分支均 95%。`pnpm test:coverage` 出報告；CI `check` 仍跑 `pnpm test`，直至其餘 client 頁面與 live adapter 補上缺口。單元測試維持記憶體 port。

Enum 字面值：`pnpm --filter @ysk-kit/db-prisma test` 比較 Prisma schema 與 `@ysk-kit/contracts`。

## Testing Library

Web 登入有一個無效電郵的元件測試。隨 web 套件的 Vitest 任務運行（`pnpm test` 已包含）。表單欄位優先使用 create-command 的 Zod schema。

## Playwright

`apps/web/e2e` 有一條 Chromium smoke。它用 `tsx` 啟動 API（工作區套件匯出 TypeScript），以及 5173 的 Vite preview。

```bash
pnpm --filter @ysk-kit/web exec playwright install chromium
pnpm --filter @ysk-kit/web build
pnpm e2e
```

需要空閒的 3001 與 5173、已遷移的資料庫，以及種子（CI 會做這些）。本機在未設 `CI` 時會 `reuseExistingServer`。

## 分層

```bash
pnpm layers
```

必須保持綠色。見 [hexagonal](hexagonal.zh.md)。

## Agent 掃描

```bash
pnpm ysk-kit check agent
pnpm ysk-kit check errors
```

對產品根目錄做文字掃描。有發現時退出 1。

| 規則 | 意思 |
|---|---|
| `no-ts-enum` | `apps`、`packages` 或 `modules` 出現 TypeScript `enum` / `const enum` |
| `clients-no-prisma` | web／admin／mobile／desktop import 了 Prisma 或 generated client |
| `clients-no-raw-fetch` | 那些 app 呼叫了 `fetch(` |
| `pointer-agents-md`／`skill-drift`／`agents-md-budget`／`docs-budget` | 指引檔漏掉 `AGENTS.md`、skill 副本漂移、`AGENTS.md` 總和超過 24 KiB，或超出文件預算 |
| `rust-layer-boundary`／`rust-sidecar-boundary` | `crates/domain` 或 `crates/application` 引入 `axum`／`sqlx`／`unsafe`，或 `ysk-sidecar` 違反 `ICryptoPort` 邊界 |
| `application-throw-plain-error` | `application/` 寫了 `throw new Error(` — 改拋 `AppError` |
| `console-in-api` | `apps/api` 呼叫了 `console.*`（`seed.ts` 允許） |
| `log-process-env` | `JSON.stringify(process.env)` 或 `logger` + `process.env` |
| `rust-handler-unwrap` | `crates/api/src` 呼叫了 `.unwrap()` 而非回傳 `ApiError` |

略過 `*.test.ts`、註解行與 generated 目錄。Admin Bull Board 探測頁 `apps/admin/src/features/queues/queues-page.tsx` 可以使用 `fetch`。CLI 參考：[`ysk-kit check agent`](../cli/ysk-kit.zh.md#ysk-kit-check-agent)、[`ysk-kit check errors`](../cli/ysk-kit.zh.md#ysk-kit-check-errors)。有 JSONL 時用 [`ysk-kit check logs`](../cli/ysk-kit.zh.md#ysk-kit-check-logs)。Runtime／lockfile：[`ysk-kit check supply`](../cli/ysk-kit.zh.md#ysk-kit-check-supply)。

`@ysk-kit/biome` 把 Biome `style.noEnum` 設為 `error`，因此 `pnpm lint` 也會拒絕 TypeScript enum。

## CI

| Job | 運行甚麼 |
|---|---|
| `check` | `pnpm lint && pnpm check:links && pnpm ysk-kit check supply --repo-only --online && pnpm layers && pnpm ysk-kit check agent && pnpm ysk-kit check errors && pnpm typecheck && pnpm test` |
| `pack-and-run` | `pnpm build:packages` 然後 `.github/pack-and-run.mjs`：把 27 個公開套件 pack、在乾淨目錄安裝 tarball、`import('@ysk-kit/<pkg>')`、CLI `--help`、倉內 php-bridge create |
| `thin-smoke` | `create-ysk-app --preset thin --flavor saas --no-admin --no-mobile --db sqlite`，然後 generate／layers／`ysk-kit check agent`／`ysk-kit check errors`／typecheck／test／OpenAPI |
| `flavor-smoke` | 每個 flavor × `thin` 與 `full` 的 matrix。sqlite。install、typecheck、test、build。快取 pnpm store 與 Electron 下載 |
| `rust-smoke` | `create-ysk-app --flavor saas --runtime rust --preset thin --db sqlite`，然後 `ysk-kit check agent`、typecheck、test 與 `cargo test --workspace` |
| `example-smoke` | 把每個已完成實例套用到 sqlite dest |
| `e2e` | MySQL 8.4.13 服務、migrate deploy、種子、Chromium Playwright。API 用 `tsx`。沒有 Redis、Stripe、Twilio、FCM、Jaeger、Grafana |
| `Release` | 以 `pnpm publish --provenance`、`NPM_CONFIG_PROVENANCE=true` 與 `id-token: write` 產生 provenance。npm Trusted Publishing（OIDC）是唯一憑證。OIDC token 不存在時 job 失敗。成功發佈後建立 annotated `vX.Y.Z` 與 GitHub Release，再驗證已發佈的 tarball 與 CLI bin |

功能完成後，本機門檻是：

```bash
pnpm ysk-kit verify --agent
```
