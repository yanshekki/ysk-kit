# 產品方向

Language: [English](product-plan.md) · 中文

YSK Kit 的目的，是讓新產品把第一天花在業務規則，而不是重做 enum、HTTP envelope、驗證或四端客戶端。人與 AI agent 走同一條路：以 thin 開倉（`--runtime node` 或 `--runtime rust`）、加模組、填 `application/` 與持久化層，再用 `pnpm ysk-kit verify --agent` 驗證。

## 今天可以做甚麼

| 範圍 | 現已提供 |
|---|---|
| 開倉 | `pnpm create @ysk-kit/app` 或 `create-ysk-app --preset thin\|full --runtime node\|rust`（預設 thin、Node）與六個 flavor。`--runtime rust` 以 `crates/*`（`Axum 0.8` + `SQLx 0.8`）取代 `apps/api`。Node API flavor 可選 `--with-rust-sidecar`（dest `ICryptoPort` crate）。TTY 編號引導式精靈 + 寫入前確認；`--yes` 略過提問 |
| npmjs | 公開 `@ysk-kit/*` 與 `@ysk-kit/create-app` 1.7.x 在 [npmjs.com/org/ysk-kit](https://www.npmjs.com/org/ysk-kit)。產品 dest 仍然用 copy-tree 加 `ysk-kit upgrade` |
| 切片與索引 | `ysk-kit context`（約 1 KB 倉／模組地圖）；`ysk-kit add module`（`--crud`、`--fields`、`--org-scoped`、`--prisma`、`--sqlx`、`--web`）；`ysk-kit add route`；`ysk-kit generate rust-contracts` |
| 能力 | 十七項已編目的 add；`llm`、`team`、`billing`、`push` 在缺失時複製源碼 |
| 客戶端 | Vite 8.4 web/admin（AppShell）；Expo 58.1 流動應用（組織列表／邀請）；Electron 45 桌面（Vite 8 + electron-vite 6）；`client.contract` + `createContractHooks` |
| 資料 | `pnpm db:seed` upsert `admin@ysk.hk` 與 `user@ysk.hk` |
| 驗證 | `pnpm ysk-kit verify --agent [--changed]`（`pnpm layers`、typecheck、Vitest 記憶體 port、OpenAPI 3.1、護欄，Rust 工作區一併跑 `cargo test --workspace`）；一條 Playwright smoke |
| 文件 | 雙語公開手冊、CLI 參考、agent skills、`AGENTS.md`。十個已完成實例在 `examples/`。開發者逐步操作在 `docs/recipes/` |
| 護欄 | `.ysk-kit.json` 記錄 kit 版本、flavor、preset、資料庫與可選 `runtime: "rust"`。`ysk-kit upgrade` 從 kit 工作副本複製允許清單上的法律、skills 與編譯／lint 設定 |
| Agent 掃描 | `ysk-kit check agent` 標記 TypeScript `enum`、客戶端 Prisma、web/admin/mobile/desktop 的 raw `fetch`、指針／skill 漂移、`docs-budget`、`rust-layer-boundary` 與 `rust-sidecar-boundary`。Biome `noEnum` 為 error。CI 會跑此掃描 |
| 錯誤日誌 | INTERNAL／5xx 寫 structured Pino ERROR（`requestId` + `error.code`）與 `ysk_http_errors_total`。`ysk-kit check errors`／`check logs`。程序：[error-log-review](skills/error-log-review.zh.md) |
| 本地化 UI | 程序：[i18n-localize](skills/i18n-localize.zh.md)。套件 `@ysk-kit/i18n`（`zh-HK` \| `en`）。Envelope 代碼維持英文穩定 |
| 供應鏈掃描 | `ysk-kit check supply` 盤點 Node／PHP／Rust／kernel／lockfile／Actions pin，對照內建目錄。程序：[supply-scan](skills/supply-scan.zh.md) |
| Kit 升級 | 程序：[upgrade-kit](skills/upgrade-kit.zh.md)。Dest 產品更新仍用 [upgrade](guides/upgrade.zh.md) |
| 切片審計 | 程序：[audit-slice](skills/audit-slice.zh.md)。對 git diff 或具名模組做有範圍的 Staff／QA 審查。不是整樹 kit saas 審計。 |
| 澄清與路徑 | 程序：[clarify-feature](skills/clarify-feature.zh.md)（計劃批准前最多五題）。精簡與完整序列：[sdd-path](plans/sdd-path.zh.md)。 |

十五分鐘路徑：

```text
create-ysk-app my-clinic --flavor saas --preset thin --db mysql
ysk-kit add module appointment --prisma --web
pnpm db:migrate && pnpm db:seed && pnpm test && pnpm layers && pnpm dev
```

結果：`GET/POST /v1/appointments` 使用 envelope、SDK 有 `client.appointments`、Web 有一頁 list+create（同一套 Zod schema）、memory-repo 測試，以及 OpenAPI 路徑。

## 計劃中

第一波公開項目已隨 [v1.0.0](https://github.com/yanshekki/ysk-kit/releases/tag/v1.0.0) 出。不使用 GitHub Packages（GitHub 擁有者是 `yanshekki`）。其餘見下表。

## 預設棧以外

以下不進入預設，讓 kit 維持一條有主見的路徑：

| 選擇 | 原因 |
|---|---|
| 以 Hono、Nest、Next.js 為預設 HTTP／SSR | Express + Fastify 已覆蓋 adapter 替換；Next 是需要 SEO／SSR 的產品決定 |
| 以 Drizzle 為預設 ORM | Prisma 是招聘與遷移的預設；domain port 允許日後加 adapter |
| 以 tRPC 或 GraphQL 為預設 | 公開 REST、webhook 與非 TypeScript 客戶端需要 OpenAPI |
| Kubernetes manifest | Compose + PM2 對齊本機與單機生產；叢集圖表屬於產品 |
| 稅務識別碼介面、用量計費 | Stripe Checkout + 組織座位覆蓋常見 SaaS |
| Electron 安裝包／自動更新 | 桌面是 API 客戶端模板，不是應用商店流水線 |
| APNs 或 web push | Expo Push + FCM HTTP v1 覆蓋流動應用模板 |

行業 domain（市集 listing、交易所連接器、沙龍預約）寫在產品倉，不寫在本 kit。
