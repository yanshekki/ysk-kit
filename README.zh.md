# YSK Kit

合約先行的全端平台：共用合約、hexagonal API（**Node.js** 或 **Rust**），以及可選的 Web、Admin、流動應用與桌面客戶端。

Language: [English](README.md) · 中文

| | |
|---|---|
| **公司** | [YSK Limited](https://ysk.hk/) |
| **網站** | [https://ysk.hk/](https://ysk.hk/) |
| **產品** | [https://ysk.hk/products/ysk-kit](https://ysk.hk/products/ysk-kit) |
| **聯絡** | [email@ysk.hk](mailto:email@ysk.hk) |
| **版本** | 1.7.1 |
| **授權** | MIT |

## 概述

本倉是可運行的 `saas` flavor（Node.js 執行環境）。產品業務 domain 不寫入 kit。

## 功能

身分、檔案、通知、工作、郵件、API 金鑰、加密與即時通訊已經接上。還原可選能力：`pnpm ysk-kit add llm|team|billing|push`。十個已完成的產品系統（欄位、規則、截圖）見 [examples/](examples/README.zh.md)。套用：`pnpm --filter @ysk-kit/examples start apply <slug> --yes`。

## 需求

需要 **Node 26**（Current）與 **pnpm 12**（選用 `--runtime rust` 或 `--with-rust-sidecar` 時另需 **Rust 1.85+**／2024 edition）。Agent 法律：[AGENTS.zh.md](./AGENTS.zh.md)。

## 快速開始

從 npm（`npm create @ysk-kit/app` 或 `pnpm create @ysk-kit/app`；npm 上沒有無 scope 的 `create-ysk-app` 套件）：

```bash
# Node.js 後端（預設：Express 5 / Fastify 5 + Prisma 7）
pnpm create @ysk-kit/app my-product --preset thin --db mysql --flavor saas --runtime node

# 或 Rust 後端（Rust 2024：Axum 0.8 + SQLx 0.8 + Tokio）
pnpm create @ysk-kit/app my-product --preset thin --db mysql --flavor saas --runtime rust
```

從本倉：

```bash
pnpm --filter @ysk-kit/create-app start my-product --preset thin --db mysql --flavor saas --runtime node
```

然後（Node.js 執行環境）：

```bash
cd my-product
pnpm install
cp .env.example .env
docker compose up -d mysql
pnpm db:generate && pnpm db:migrate && pnpm db:seed
pnpm ysk-kit add module appointment --prisma --web --crud --fields "title:string,amount:int"
pnpm gen:openapi
pnpm dev
```

或選用 Rust 執行環境（`--runtime rust`）：

```bash
cd my-product
pnpm install
cp .env.example .env
docker compose up -d mysql
cargo test --workspace
pnpm ysk-kit add module appointment --crud --fields "title:string,amount:int" --sqlx --web
cargo run -p ysk-api
```

預設 preset 是 **thin**：複製本樹後剝走 llm、billing、organizations 與 push 裝置。`--preset full` 保留完整示範。

## 運行本倉

```bash
pnpm install
cp .env.example .env
docker compose up -d mysql
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| 介面 | 網址 |
|---|---|
| API | http://localhost:3001（可選 `HTTP_ADAPTER=fastify`） |
| Web | http://localhost:5173 |
| Admin | http://localhost:5174 |
| OpenAPI UI | http://localhost:3001/docs（`GET /openapi.json`） |

種子之後，請用 `.env.example` 所列的開發帳號登入。若 3001、5173 或 5174 已被佔用，改 `.env` 的 `API_PORT` 與對應的 `*_PUBLIC_URL`。

可選 traces：`docker compose up -d jaeger`，設定 `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`，介面 http://localhost:16686。可選 metrics 介面：`docker compose up -d prometheus grafana` — Prometheus http://localhost:9090，Grafana http://localhost:3000。

PostgreSQL 或 SQLite：新產品用 `create-ysk-app --db postgresql|sqlite` 改寫 Prisma provider。在本倉則自行改 `datasource.provider` 與 `DATABASE_URL`。

## 命令

| 命令 | 用途 |
|---|---|
| `pnpm ysk-kit context [--module <name>] [--json]` | 輸出精簡且確定性的架構、DTO、路由與 port 索引（約 1 KB） |
| `pnpm ysk-kit verify [--agent] [--changed]` | 執行分層、型別檢查、測試、OpenAPI 與護欄，並壓縮輸出 |
| `pnpm ysk-kit add module <name> --prisma --web [--crud --fields <spec> --org-scoped --sqlx]` | hexagonal HTTP 切片（支援 Node Prisma 或 Rust SQLx） |
| `pnpm ysk-kit add route <module> <action> [--method POST] [--path /v1/...]` | 為既有模組單點補上合約、service、handler 與 SDK 路由 |
| `pnpm ysk-kit add <capability>` | 合併一項已編目的能力 |
| `pnpm ysk-kit generate openapi`／`generate rust-contracts` | 寫出完整 OpenAPI 3.1 `docs/openapi.yaml` 或 Rust `serde` 合約型別 |
| `pnpm ysk-kit upgrade` | 更新允許清單上的 kit 護欄 |
| `pnpm ysk-kit plan <slug>` | 寫英文精簡計劃（可選 `--full`／`--zh`） |
| `pnpm ysk-kit plan --check <file>` | 缺必要標題時失敗 |
| `pnpm ysk-kit check agent` | 標記 TypeScript enum、客戶端 Prisma、raw fetch、指針／skill 漂移、docs-budget 與 Rust 分層邊界 |
| `pnpm ysk-kit check docs-budget` | 標記過長 Unreleased、禁止的 CHANGELOG 句子、過大精簡計劃、git-add 的 QA PNG |
| `pnpm ysk-kit check errors` | 標記 `application/` 普通 `Error`、API `console.log`、`process.env` 日誌與 Rust handler `.unwrap()` |
| `pnpm ysk-kit check logs --file <jsonl>` | 驗證捕捉到的 Pino JSON（密鑰、ERROR `requestId`） |
| `pnpm ysk-kit check supply [--json] [--repo-only] [--online]` | 盤點 Node、PHP、Rust、lockfile 與 Actions pin，對照內建目錄 |
| `pnpm create @ysk-kit/app <name> [--runtime node\|rust]`／`npm create @ysk-kit/app <name>` | 從 npm 產生 Node.js 或 Rust 產品 |
| `pnpm --filter @ysk-kit/create-app start <name> [--runtime node\|rust]` | 從本倉產生 Node.js 或 Rust 產品 |

完整表格：[CLI](docs/cli/index.zh.md)、[工作區 script](docs/cli/workspace-scripts.zh.md)、[環境變數](docs/cli/env.zh.md)。

## Flavor

| Flavor | 得到甚麼 |
|---|---|
| `saas` | API（`--runtime node\|rust`）+ web + admin + 可選 mobile |
| `desktop` | API（`--runtime node\|rust`）+ Electron |
| `gateway` | API（`--runtime node\|rust`）+ admin（機器 API 金鑰） |
| `php-bridge` | OpenAPI + TypeScript/PHP 客戶端，沒有 Node 應用 |
| `trading` | API（`--runtime node\|rust`）+ web + worker |
| `static-web3` | 只有 Vite web |

詳情：[flavors](docs/guides/flavors.zh.md) 與 [ADR 0003](docs/adr/0003-dual-runtime-rust.zh.md)。

## 規則（短）

- `@ysk-kit/contracts` 是 enum、DTO、error code 與 `defineContract` 路由的唯一來源（[ADR 0001](docs/adr/0001-ts-rest.zh.md)）。
- 不用 TypeScript `enum`。
- 客戶端只經 `@ysk-kit/sdk`（`client.contract` 或資源輔助器；React Query 經 `@ysk-kit/web-sdk`）呼叫 API。
- Prisma 只留在 API `infra`（`--runtime rust` 的 SQLx 只留在 `crates/infra`）；domain 與 application 保持純粹。
- JSON 回應用 `{ ok, data }` / `{ ok, error }`，四個已文件化的 envelope 例外除外。

見 [架構](docs/architecture.zh.md) 與 [AGENTS.zh.md](./AGENTS.zh.md)。

## 文件

文件地圖：[docs/README.zh.md](docs/README.zh.md)。CLI、工作區 script 與環境手冊見上文「命令」。架構與 agent 法律見上文「規則（短）」。

## 變更紀錄

最近三個版本。較舊的版本在完整變更紀錄。

### v1.8.0

#### 新功能

- **多鏈區塊鏈 RPC Gateway 客戶端（`@ysk-kit/rpc` 與 `ysk-kit add rpc`）**：零執行期依賴的 WinterCG `IRpcClientPort`（`call`、`batch`、`getJson`、`postJson`、`wsUrl`、`viem` 專用 `asEip1193Provider`、`createRpcClientFromEnv` 及離線測試樁 `createMemoryRpcClient`），直接對接 `ysk-server` 10 條鏈 HTTPS/WSS + `yskrpc_…` API 金鑰網關（`eth`、`avax`、`near`、`ada`、`btc`、`cosmos`、`sui`、`aptos`、`dot`、`sol`）。雙語操作手冊：[blockchain-rpc](docs/recipes/blockchain-rpc.zh.md)。

#### 依賴升級

- pnpm **12.26.0**。turbo **2.11.14**。Vite **8.4.1**。Expo **58.1.1**。Electron **45.6.1**。Biome **2.6.10**。Playwright **1.65.2**。TanStack Query **5.108.6**。TanStack Router **1.171.0**。BullMQ **6.7.13**。AWS SDK S3 **3.1185.0**。jose **6.3.0**。nodemailer **10.6.4**。供應鏈目錄更新至 `2026-12-08`。

#### 安全

- Redis **8.12.1-alpine**。override `undici` **7.30.5**（`seven`；不是 8）。override `effect` **3.22.6**（3.x／prev；不是 4）。override `mysql2` **3.26.1**。override `source-map-js` **1.3.0**。pnpm 12.26.0 生命週期 `sh` 與尾段 tarball 解壓修正。
- API 相容跟進：JWT 自助權限令範圍受限的 API 金鑰不能打組織／通知／裝置／金鑰路徑；空白 `API_HOST` 綁 `0.0.0.0`（只聽本機則設 `127.0.0.1`）；重複註冊通用 `CONFLICT`；可選 `OTP_AUTO_CREATE=0`。

#### 內部／CI

- `actions/setup-node` **v7.2.0**。OpenTelemetry SDK **3.1.2**／instrumentation **0.302.0**。`pack-and-run` 覆蓋全部 27 個公開 `@ysk-kit/*` 套件。暫緩：TypeScript 7、Prisma 8 RC、pnpm 12.27.0（`next-12`）。

### v1.7.1

#### 改進

- 全面對齊中英文公開手冊、CLI `--help`、agent 模板與發佈套件 `README` 至 `--runtime node|rust`、倉內 `defineContract`、`ysk-kit context`、`ysk-kit verify --agent --changed`、`add module --crud --fields --org-scoped --sqlx`、`add route` 與 `generate rust-contracts`。

#### 依賴升級

- `@ysk-kit/storage` 的 `@aws-sdk/client-s3` 與 `@aws-sdk/s3-request-presigner` 升至 **`^3.1180.0`**。

#### 內部／CI

- 對齊 `flavor-smoke.sh` 四個 skill 路由器，新增 `rust-smoke`（`CARGO_TARGET_DIR` 快取獨立於產生目錄之外）及工作流程防回歸測試。

### v1.7.0

#### 新功能

- **Node.js 與 Rust 雙後端執行環境**（[ADR 0003](docs/adr/0003-dual-runtime-rust.zh.md)）：`create-ysk-app --runtime node|rust` 支援產生 Rust 2024（`Axum 0.8` + `SQLx 0.8` + 記憶體 Port）六角架構工作區，向 `@ysk-kit/sdk` 提供一致的 OpenAPI 3.1 與 `{ ok, data }` envelope。
- **節省 Token 的 Agent CLI**：新增 `pnpm ysk-kit context`、`pnpm ysk-kit verify --agent --changed`、`add module --crud --fields --org-scoped --sqlx`、`add route`、`generate rust-contracts`，以及自動型別 `client.contract` SDK。

#### 改進

- 倉內 `defineContract` 取代 `@ts-rest/core`（[ADR 0001](docs/adr/0001-ts-rest.zh.md)）；補齊完整 OpenAPI 3.1 Schema、`application-no-infra` 分層防線與 Rust 護欄。

#### 安全

- 安全覆寫：`cross-spawn@7` **7.1.2**、`engine.io` **6.6.13**、`ws` **8.23.1／7.5.14**、`terser` **5.51.4**、`glob@14` **14.0.7**、`minimatch@11` **11.0.10**。

完整變更紀錄：[CHANGELOG.zh.md](CHANGELOG.zh.md)。

## 授權

MIT — 見 [LICENSE](./LICENSE)。

## 作者

**Ki (yanshekki)** — [YSK Limited](https://ysk.hk/)。[linktr.ee/yanshekki](https://linktr.ee/yanshekki)

---

[YSK Limited](https://ysk.hk/) · [https://ysk.hk/](https://ysk.hk/) · [email@ysk.hk](mailto:email@ysk.hk)

Copyright © 2026 YSK Limited.
