# `ysk-kit`

Language: [English](ysk-kit.md) · 中文

產生器位於 `tooling/ysk-cli`。命令：`ysk-kit`，短名 `yskk`。在產品根目錄執行 `pnpm ysk-kit …`（或 `pnpm --filter @ysk-kit/cli start …`）。

```text
pnpm ysk-kit add module <kebab-name> [--prisma] [--sqlx] [--web] [--no-web] [--crud] [--org-scoped] [--fields <spec>]
pnpm ysk-kit add route <module> <action> [--method GET|POST|PATCH|DELETE] [--path /v1/...]
pnpm ysk-kit add <capability>
pnpm ysk-kit context [--module <name>] [--contracts] [--json]
pnpm ysk-kit verify [--agent] [--changed] [--json]
pnpm ysk-kit generate openapi
pnpm ysk-kit generate rust-contracts
pnpm ysk-kit upgrade [--dry-run]
  pnpm ysk-kit check agent
  pnpm ysk-kit check errors
  pnpm ysk-kit check docs-budget
  pnpm ysk-kit check logs [--file <jsonl>]
  pnpm ysk-kit check supply [--json] [--repo-only] [--online]
  pnpm ysk-kit doctor [--json]
  pnpm ysk-kit plan <kebab-slug> [--date YYYY-MM-DD] [--force] [--lean] [--full] [--zh]
  pnpm ysk-kit plan --check <file>
```

環境變數：`YSK_ROOT` — 要修補的產品根目錄。未設定時預設為本 kit。

## `ysk-kit add module`

寫出一條 hexagonal HTTP 切片。名稱必須符合 `^[a-z][a-z0-9-]*$`（例如 `booking`、`inventory-item`）。URL 是 `/v1/<name>`。Prisma model 是該名稱的 PascalCase。

| 旗標 | 預設 | 作用 |
|---|---|---|
| `--prisma` | 關閉 | 把 model 合併進 `apps/api/prisma/schema.prisma`，並寫出 `modules/<name>/prisma/<name>.prisma` |
| `--sqlx` | 關閉 | 當存在 `crates/`（`--runtime rust`）時，產生 Rust `crates/{domain,application,infra,api}` 切片與 SQLx 遷移檔 |
| `--crud` | 關閉 | 產生完整五端點 CRUD（`list`、`get`、`create`、`update`、`remove`），而非只產生 `list` + `create` |
| `--fields <spec>` | `title:string,body:string` | 以逗號分隔的欄位規格（例如 `title:string,amount:int,active:boolean,dueAt:datetime?,status:enum(DRAFT\|PAID)`），同步輸出至 Zod DTO、Prisma／SQLx、service、記憶體 repo 與 UI |
| `--org-scoped` | 關閉 | 在 `application/` 自動加入 `organizationId` 租戶隔離與成員權限檢查 |
| `--web` | 開啟 | 寫出 `apps/web/src/features/<name>/<name>-page.tsx` |
| `--no-web` | — | 略過 Vite 頁面 |

會建立的檔案（已存在則略過）：

| 路徑 | 職責 |
|---|---|
| `packages/contracts/src/dto/<name>.ts` | DTO + commands + `as const` enum |
| `packages/contracts/src/api/<name>.ts` | `defineContract` 路由，`OkSchema` / `ErrSchema` |
| `apps/api/src/modules/<name>/domain/` | Repository port |
| `apps/api/src/modules/<name>/application/` | Service |
| `apps/api/src/modules/<name>/infra/` | 記憶體 + Prisma repo、`HttpHandler` map、Express 註冊、service 測試 |
| `packages/sdk/src/resources/<name>.ts` | `client.<name>.list/create` |
| `packages/web-sdk/src/<name>-hooks.ts` | `useList` / `useCreate` |

檔案存在時，命令亦會修補 `appContract`、`apps/api/src/app.ts`、`app-fastify.ts`、`composition.ts`、`main.ts` 與 `create-memory-input.ts`。Express 路由掛在 `errorHandler` 之前。同一名稱再跑一次，對已有檔案是空操作。

產生之後：若需要更多欄位就改 Prisma／SQLx model，規則放在 `application/`，然後：

```bash
pnpm db:migrate
pnpm ysk-kit verify --agent
```

操作手冊：[add-module](../recipes/add-module.zh.md)。

## `ysk-kit add route`

在既有模組上單點串接一條新端點（`<action>`），同步更新 `packages/contracts/src/api/<module>.ts`、`apps/api/src/modules/<module>/application/`、`infra/` 與 `packages/sdk/src/resources/<module>.ts`。

```text
pnpm ysk-kit add route <module> <action> [--method GET|POST|PATCH|DELETE] [--path /v1/...]
```

## `ysk-kit context`

輸出精簡（約 1–2 KiB）、確定性、零 LLM 呼叫的工作區索引（enum、DTO、`defineContract` 路由、Prisma／SQLx model、模組 port／service、SDK 資源與啟用的 skills），讓 AI agent 不必逐檔閱讀即可定位。

```text
pnpm ysk-kit context
pnpm ysk-kit context --module identity
pnpm ysk-kit context --contracts
pnpm ysk-kit context --json
```

| 旗標 | 作用 |
|---|---|
| `--module <name>` | 僅輸出單一模組的 DTO、路由、port 與檔案 |
| `--contracts` | 僅輸出合約 enum、DTO、錯誤碼與路由 |
| `--json` | 輸出機器可讀 JSON |

## `ysk-kit verify`

執行完整驗證鏈（`pnpm layers`、`pnpm typecheck`、`pnpm test`、`pnpm gen:openapi`、`check agent`、`check errors`、`check docs-budget`，存在 `Cargo.toml` 時一併執行 `cargo test --workspace`），並提供 RTK 風格日誌壓縮：全綠時只印一行摘要，失敗時印出已去重的 `file:line` 診斷。

```text
pnpm ysk-kit verify --agent
pnpm ysk-kit verify --agent --changed
pnpm ysk-kit verify --json
```

| 旗標 | 作用 |
|---|---|
| `--agent` | 把多個執行器日誌壓縮為單行通過摘要或去重的 `file:line` 錯誤 |
| `--changed` | 開發迴圈期間，將 `turbo typecheck` 與 `turbo test` 限定於相對 `HEAD`／`origin/main` 有修改的套件 |
| `--json` | 輸出 `{ ok, durationMs, steps, errors }` |

## `ysk-kit add <capability>`

合併一項已編目的平台能力。未知名稱會丟出 `unknown capability`。別名：`org` → `team`。

| 能力 | 加入甚麼 |
|---|---|
| `auth` | Session／OTP Prisma、`JWT_*`、`OTP_TTL_SECONDS`、`TWILIO_*`、`@ysk-kit/auth` |
| `rbac` | 權限已在 `ROLE_PERMISSIONS`；不複製檔案 |
| `audit-log` | 審計 Prisma fragment |
| `storage` | FileObject fragment、`S3_*`、`@ysk-kit/storage` |
| `i18n` | `@ysk-kit/i18n`（預設 locale zh-HK） |
| `jobs` | `REDIS_URL`、`@ysk-kit/jobs` |
| `mail` | `SMTP_URL`、`MAIL_FROM`、`@ysk-kit/mail` |
| `notifications` | 站內通知路由 |
| `llm` | `LlmUsage`、源碼樹 + Express/Fastify/composition/SDK/web 修補、`LLM_*` / `XAI_API_KEY` |
| `websocket` | `@ysk-kit/realtime`，以 `createRealtimeFromEnv` 修補 `composition.ts` |
| `push` | Device fragment、源碼樹 + worker 修補、`EXPO_ACCESS_TOKEN`、`FCM_*` |
| `mobile` | 指向 `apps/mobile` Expo 模板 |
| `team` | Organization + Membership fragment、源碼樹 + web 與 Expo 組織畫面 |
| `apikey` | ApiKey fragment |
| `crypto` | `CRYPTO_MASTER_KEY`、`@ysk-kit/crypto` |
| `rpc` | `RPC_HTTP_URL`、`RPC_WS_URL`、`RPC_API_KEY`、`@ysk-kit/rpc`（對接 `ysk-server` 10 條鏈 RPC Gateway） |
| `billing` | Organization 上的 Subscription 與 `ProcessedWebhookEvent` fragment；**須先有 `team`** |

對 `llm`、`team`、`billing`、`push`，若產品的 `app.ts` 或 `composition.ts` 尚未包含略過標記（`createLlmService`、`createOrganizationService`、`createBillingService`、`createDeviceService`），命令會複製 `tooling/ysk-cli/templates/capabilities/<name>/`。本倉已經接上那些 service，再加一次是空操作。

若 `schema.prisma` 沒有 `model Organization`，`ysk-kit add billing` 會丟出錯誤。請先執行 `pnpm ysk-kit add team`。

每次 add 都會合併缺失的 Prisma fragments、`.env.example` 鍵，以及 `apps/api` workspace 依賴。它不執行 `prisma migrate`。

操作手冊：[add-capability](../recipes/add-capability.zh.md)。

## `ysk-kit generate openapi`

讀取 `appContract`（`defineContract`），寫出完整 OpenAPI 3.1 `docs/openapi.yaml`（包含 `OkSchema`／`ErrSchema` 回應 JSON Schema、`path` 與展開的 `query` 參數，以及 `BearerAuth` 安全定義）。等價命令：`pnpm gen:openapi`。

## `ysk-kit generate rust-contracts`

直接由 `@ysk-kit/contracts` 產生 `crates/contracts/src/generated.rs`（`serde` struct、enum 與路由常數），使 `--runtime rust` 後端與 TypeScript 合約保持鎖步一致。

```text
pnpm ysk-kit generate rust-contracts
```

## `ysk-kit upgrade`

把 **允許清單上的護欄檔** 從含有此 CLI 的 kit 工作副本，複製到產品根目錄（`YSK_ROOT`，未設定時為本倉）。

```text
pnpm ysk-kit upgrade
pnpm ysk-kit upgrade --dry-run
```

| 旗標 | 作用 |
|---|---|
| `--dry-run` | 列印 `will copy` / `skip` / `will write agent stubs` / `will write .ysk-kit.json`，不寫檔 |

會覆寫的路徑：`AGENTS.md`、`AGENTS.zh.md`、`CLAUDE.md`、`GEMINI.md`、`.dependency-cruiser.cjs`、`packages/typescript-config/`、`packages/biome-config/`、`docs/skills/`、`docs/plans/`（模板與 README）、`.agents/`、`.gemini/`、`.github/copilot-instructions.md`、`.github/instructions/`。複製目錄時略過 `node_modules` 與 `dist`。Kit 沒有的路徑會略過。工作區產品也會從 `tooling/ysk-cli/templates/agent/` 產生 skill 包裝到 `.agents/skills/`、`.claude/skills/`、`.cursor/skills/`、`.grok/skills/`，以及範圍限定的 `.cursor/rules/*.mdc`。

不會改動：`apps/**`、`modules/**`、產品 DTO、產品 `README.md`、`.env`、Prisma 遷移、`docs/openapi.yaml`。

成功執行後，`.ysk-kit.json` 的 `version` 會設成當前 kit 版本；`flavor`、`preset` 與 `db` 保留。若沒有標記，只要存在 `pnpm-workspace.yaml` 或 `AGENTS.md`，命令仍會執行，然後寫入標記（未設定的 flavor／preset／db 為 `unknown`）。否則丟出錯誤，要求在產品根目錄執行或設定 `YSK_ROOT`。

要套用較新的 kit，請執行 **該 kit** 的 CLI：

```bash
YSK_ROOT=/path/to/your-product pnpm ysk-kit upgrade
```

指南：[更新已產生產品的護欄](../guides/upgrade.zh.md)。

## `ysk-kit check agent`

掃描產品根目錄（`YSK_ROOT`，未設定時為本倉）裏典型的壞補丁。只做文字掃描：不啟動資料庫、不跑 typecheck。

```text
pnpm ysk-kit check agent
```

退出 0 時列印 `ysk-kit check agent: ok`。退出 1 時每條發現一行：`rule  file:line`。

| 規則 | 掃描範圍 | 標記甚麼 |
|---|---|---|
| `no-ts-enum` | `apps/**`、`packages/**`、`modules/**`（`.ts` / `.tsx`） | TypeScript `enum` / `const enum` |
| `clients-no-prisma` | `apps/web`、`apps/admin`、`apps/mobile`、`apps/desktop` | import `@prisma/client`、`@ysk-kit/db-prisma`、`apps/api/src/generated` 或 `generated/prisma` |
| `clients-no-raw-fetch` | 同上四個 client app | `fetch(` |
| `pointer-agents-md` | `CLAUDE.md`、`GEMINI.md`、`.github/copilot-instructions.md`、`.gemini/settings.json`、`.cursor/rules/*.mdc`、`.github/instructions/*.instructions.md`、skill 的 `SKILL.md` 副本 | 檔案存在但不含 `AGENTS.md` |
| `skill-drift` | `.agents/skills`、`.claude/skills`、`.cursor/skills`、`.grok/skills`，以及（若存在）kit 模板 | 副本缺失或內容不同 |
| `agents-md-budget` | 產品根底下每個 `AGENTS.md` | UTF-8 合計超過 24 KiB |
| `docs-budget` | README Unreleased、CHANGELOG 新區、`plan: lean` 檔、git index | Unreleased 儲存格超過 800 字；`<!-- docs-budget-new -->` 與 `<!-- docs-budget-legacy -->` 之間出現禁止句子；精簡計劃超過 8 KiB；git-add 了 `docs/qa/**/*.png` |
| `rust-sidecar-boundary` | 若存在 `crates/ysk-sidecar/Cargo.toml` 與 create-app crate 模板 | 依賴 axum／actix-web／warp；README 沒提 `ICryptoPort`；`src/main.rs` 有 `unsafe` |
| `rust-layer-boundary` | 若存在 `crates/domain/src/**`、`crates/application/src/**` | 引入 `axum::`、`sqlx::`、`ysk_infra::`、`ysk_api::`，或使用 `unsafe` |

略過：`*.test.ts` / `*.test.tsx`、註解行、`node_modules`、`dist`、`generated`、`coverage`。Prisma schema 的 `enum UserStatus` 在 `.prisma` 檔，不是 TypeScript，不會掃描。

允許的 raw `fetch`：`apps/admin/src/features/queues/queues-page.tsx`（Bull Board HTML 探測）。`@ysk-kit/sdk` 的 HTTP 在 `packages/sdk`，不是 client app。

測試：[測試指南](../guides/testing.zh.md)。

## `ysk-kit check errors`

掃描原始碼裏高訊號的錯誤處理失誤。只做文字掃描。

```text
pnpm ysk-kit check errors
```

退出 0 時列印 `ysk-kit check errors: ok`。退出 1 時每條發現一行：`rule  file:line`。

| 規則 | 掃描範圍 | 標記甚麼 |
|---|---|---|
| `application-throw-plain-error` | `**/application/**`（`.ts`／`.tsx`） | `throw new Error(` — 改拋 `AppError` |
| `console-in-api` | `apps/api/**` | `console.log`／`console.error`／`console.warn`／`console.debug`／`console.info` |
| `log-process-env` | `apps/**`、`packages/**` | `JSON.stringify(process.env)` 或 `logger.*(… process.env` |
| `rust-handler-unwrap` | `crates/api/src/**`（非測試 `.rs`） | Axum handler 內呼叫 `.unwrap()` — 應改回傳 `ApiError` |

略過：`*.test.ts`／`*.test.tsx`、註解行、`node_modules`、`dist`、`generated`、`coverage`。允許的 console：`apps/api/src/infra/seed.ts`。CI 會跑此掃描。Doctor 把發現列為**警告**。程序：[error-log-review](../skills/error-log-review.zh.md)。

## `ysk-kit check logs`

驗證捕捉到的 **Pino JSON 行**（stdin 或 `--file`）。不要餵 pino-pretty／開發環境彩色日誌。

```text
pnpm ysk-kit check logs --file /tmp/api.jsonl
NODE_ENV=production pnpm --filter @ysk-kit/api start | pnpm ysk-kit check logs
```

出現密鑰字面量（`sk_live`／`sk_test`／`rk_`／`whsec_`／`"otp":` 不是 `[Redacted]`），或 ERROR 行缺少 `requestId`／`reqId` 時退出 1。摘要含 ERROR 與 INTERNAL 計數。不進入預設驗證鏈——有 JSONL 才跑。操作手冊：[檢查錯誤日誌](../recipes/review-error-logs.zh.md)。

## `ysk-kit check supply`

盤點第三方程式與 pin，再對照 `@ysk-kit/cli` 內建目錄。文字掃描加上可選的 `pnpm audit --json`。沒有 Trivy。

```text
pnpm ysk-kit check supply
pnpm ysk-kit check supply --repo-only
pnpm ysk-kit check supply --repo-only --online
pnpm ysk-kit check supply --json
```

退出 0 時印 `ysk-kit check supply: ok`（kernel 提醒可先以警告印出）。退出 1 時每個失敗 finding 一行。`--json` 印 `{ ok, catalogUpdated, inventory, findings }`。

| 旗標 | 作用 |
|---|---|
| `--json` | 給 agent 的機器可讀報告 |
| `--repo-only` | 跳過主機 PHP 與 kernel；仍檢查執行 CLI 的 Node 與倉內 pin。CI 用此旗標 |
| `--online` | spawn `pnpm audit --json` 並尊重 `auditConfig.ignoreGhsas`。預設關閉，讓 Vitest 保持離線 |

| 規則 | 標記什麼 |
|---|---|
| `runtime-below-floor` | 主機／CLI 的 Node、PHP 或 Rust（`rust-toolchain.toml`／`rustc`）低於目錄該線下限（CVE-2026-123863／CVE-2026-111497、php2shell、Rust 下限） |
| `constraint-below-floor` | `engines.node` 或 composer `require.php` 仍允許易受攻擊的 patch |
| `runtime-eol` | PHP ≤8.1（上游沒有修補） |
| `compromised-package` | lockfile 名稱@version 在目錄 IOC 種子內 |
| `audit-advisory` | `--online` GHSA 未被忽略 |
| `action-unpinned` | GitHub Action `uses:` 沒有 40 字元 SHA |
| `image-unpinned` | compose image 標籤缺失或 `latest`（`mysql:8.4` 可以） |
| `kernel-advisory` | Linux 主機提醒（只 warn；不失敗） |

Doctor 把 Node runtime 下限未過列為**錯誤**。CI 跑 `--repo-only --online`，不再直接跑 `pnpm audit`。程序：[supply-scan](../skills/supply-scan.zh.md)。操作手冊：[掃描供應鏈](../recipes/scan-supply.zh.md)。

## `ysk-kit check docs-budget`

README Unreleased 儲存格超過 800 字、CHANGELOG 在 `<!-- docs-budget-new -->` 與 `<!-- docs-budget-legacy -->` 之間出現禁止句子、`plan: lean` 檔超過 8 KiB，或 git-add 了 `docs/qa/**/*.png` 時失敗。也作為 `check agent` 規則 `docs-budget` 執行。

```text
pnpm ysk-kit check docs-budget
```

退出 0 時列印 `ysk-kit check docs-budget: ok`。

## `ysk-kit plan`

寫出功能計劃。預設英文精簡，來自 [docs/plans/_template-lean.md](../plans/_template-lean.md)（`plan: lean`，六章）。

```text
pnpm ysk-kit plan <kebab-slug>
pnpm ysk-kit plan <kebab-slug> --full
pnpm ysk-kit plan <kebab-slug> --zh
pnpm ysk-kit plan <kebab-slug> --date 2026-10-06
pnpm ysk-kit plan <kebab-slug> --force
pnpm ysk-kit plan --check docs/plans/2026-10-06-<slug>.md
```

| 旗標 | 作用 |
|---|---|
| `--date YYYY-MM-DD` | 檔名中的曆日。預設：今天（本地） |
| `--force` | 覆寫已有的日期檔 |
| `--lean` | 明確精簡（預設）。不可與 `--full` 並用 |
| `--full` | 19 章模板（`plan: full`） |
| `--zh` | 同時寫中文配對 |
| `--check <file>` | 缺必要標題時退出 1。`plan: lean` 用精簡標題；未標記與舊檔用完整標題。空章節與 `none`／`n/a` 通過 |

會建立 `docs/plans/<date>-<slug>.md` 與根目錄 `plan.md` 指針（已 gitignore）。`--zh` 才寫 `.zh.md`。Slug 必須符合 `^[a-z][a-z0-9-]*$`。程序：[plan-feature](../skills/plan-feature.zh.md)。模板章節：[docs/plans/README.zh.md](../plans/README.zh.md)。

## `ysk-kit doctor`

檢查一個已產生的產品，並為每個問題印出修法。`YSK_ROOT` 選擇產品（未設定時為本倉）。護欄與含有此 CLI 的 kit 工作副本比較，來源與 `upgrade` 相同。

```text
pnpm ysk-kit doctor
pnpm ysk-kit doctor --json
```

每個檢查都是 `ok` 或 `warn` 時退出 0。任一檢查為 `error` 時退出 1。`--json` 印出 `{ ok, errors, warnings, checks }`，報告不含密鑰內容。

| 檢查 | 錯誤 | 警告 | 修法 |
|---|---|---|---|
| `engines` | Node 或 pnpm 不符合 `package.json` 的 `engines`，或 `PATH` 沒有 `pnpm` | `packageManager` 釘選與 `pnpm --version` 不同，或沒有 `engines` | 安裝 Node 26，執行 `corepack enable && corepack prepare pnpm@12.26.0 --activate` |
| `env` | API 產品缺少 `DATABASE_URL` 或 `JWT_SECRET` | `static-web3` 缺少 `API_PUBLIC_URL` 或 `WEB_PUBLIC_URL`；`php-bridge` 缺少 `API_PUBLIC_URL` | `cp .env.example .env` 並設定這些鍵。公開 URL 與 PHP bridge 有 localhost 預設，因此只是警告 |
| `secrets` | `NODE_ENV=production` 仍用佔位 `JWT_SECRET`、密鑰短於 8 字元、生產環境仍用範例種子密碼，或 `CRYPTO_MASTER_KEY` 不是 64 個十六進位字元 | 開發環境使用範例 `JWT_SECRET`、密鑰短於 32 字元，或生產環境 `CRYPTO_MASTER_KEY` 為空 | `JWT_SECRET` 用 `openssl rand -base64 32`。`CRYPTO_MASTER_KEY` 用 `openssl rand -hex 32` |
| `database` | 伺服器連不上、SQLite 檔案不存在，或 Prisma 遷移未套用 | — | 開發用 `pnpm db:migrate`，生產用 `pnpm --filter @ysk-kit/api prisma:migrate:deploy`。沒有 `apps/api/prisma/schema.prisma` 時略過（`static-web3`、`php-bridge`） |
| `rules` | 允許清單上的護欄檔與本 kit 不同 | 檔案相符，但 `.ysk-kit.json` 缺失或其 `version` 落後本 kit | `pnpm ysk-kit upgrade` |
| `agent` | `check agent` 有發現 | — | 規則與 [`ysk-kit check agent`](#ysk-kit-check-agent) 相同 |
| `errors` | — | `check errors` 有發現 | 在 `application/` 拋 `AppError`，不要在 `apps/api` `console.log`（seed 除外），不要 log `process.env`。見 [`ysk-kit check errors`](#ysk-kit-check-errors) |
| `supply` | 執行中的 Node 低於目錄下限 | — | 安裝 Node ≥26.13.1。見 [`ysk-kit check supply`](#ysk-kit-check-supply) |

SQLite 用 Node 的 `node:sqlite` 開啟（`_prisma_migrations` 中 `finished_at` 有值且 `rolled_back_at` 為 null）。MySQL 與 PostgreSQL 在 `apps/api` 執行 `prisma migrate status`。報告會遮蓋連線字串。

`rules` 使用與 `upgrade` 相同的路徑。工作區產品亦比較 `.cursor/rules/*.mdc` 與 skill 包裝（一定比較 `.agents/skills`；其他 skill 樹只在存在時比較）。非工作區產品（`php-bridge`）略過此檢查。
