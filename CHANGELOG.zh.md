# 變更紀錄

Language: [English](CHANGELOG.md) · 中文

YSK Kit 的版本說明，由新到舊。[README.zh.md](README.zh.md) 只顯示最近三個版本。條目來自 GitHub 產品 release、tag、Changesets 產生的各套件變更紀錄，以及 git 歷史。

Changesets 仍然撰寫每個套件的變更紀錄。這些檔案保留：

| 套件 | 變更紀錄 |
|---|---|
| `@ysk-kit/api-express` | [packages/api-express/CHANGELOG.md](packages/api-express/CHANGELOG.md) |
| `@ysk-kit/api-fastify` | [packages/api-fastify/CHANGELOG.md](packages/api-fastify/CHANGELOG.md) |
| `@ysk-kit/api-http` | [packages/api-http/CHANGELOG.md](packages/api-http/CHANGELOG.md) |
| `@ysk-kit/apikey` | [packages/apikey/CHANGELOG.md](packages/apikey/CHANGELOG.md) |
| `@ysk-kit/application` | [packages/application/CHANGELOG.md](packages/application/CHANGELOG.md) |
| `@ysk-kit/auth` | [packages/auth/CHANGELOG.md](packages/auth/CHANGELOG.md) |
| `@ysk-kit/cli` | [tooling/ysk-cli/CHANGELOG.md](tooling/ysk-cli/CHANGELOG.md) |
| `@ysk-kit/config` | [packages/config/CHANGELOG.md](packages/config/CHANGELOG.md) |
| `@ysk-kit/contracts` | [packages/contracts/CHANGELOG.md](packages/contracts/CHANGELOG.md) |
| `@ysk-kit/create-app` | [tooling/create-ysk-app/CHANGELOG.md](tooling/create-ysk-app/CHANGELOG.md) |
| `@ysk-kit/crypto` | [packages/crypto/CHANGELOG.md](packages/crypto/CHANGELOG.md) |
| `@ysk-kit/db-prisma` | [packages/db-prisma/CHANGELOG.md](packages/db-prisma/CHANGELOG.md) |
| `@ysk-kit/domain-kernel` | [packages/domain-kernel/CHANGELOG.md](packages/domain-kernel/CHANGELOG.md) |
| `@ysk-kit/i18n` | [packages/i18n/CHANGELOG.md](packages/i18n/CHANGELOG.md) |
| `@ysk-kit/jobs` | [packages/jobs/CHANGELOG.md](packages/jobs/CHANGELOG.md) |
| `@ysk-kit/llm` | [packages/llm/CHANGELOG.md](packages/llm/CHANGELOG.md) |
| `@ysk-kit/logger` | [packages/logger/CHANGELOG.md](packages/logger/CHANGELOG.md) |
| `@ysk-kit/mail` | [packages/mail/CHANGELOG.md](packages/mail/CHANGELOG.md) |
| `@ysk-kit/observability` | [packages/observability/CHANGELOG.md](packages/observability/CHANGELOG.md) |
| `@ysk-kit/push` | [packages/push/CHANGELOG.md](packages/push/CHANGELOG.md) |
| `@ysk-kit/realtime` | [packages/realtime/CHANGELOG.md](packages/realtime/CHANGELOG.md) |
| `@ysk-kit/rpc` | [packages/rpc/CHANGELOG.md](packages/rpc/CHANGELOG.md) |
| `@ysk-kit/sdk` | [packages/sdk/CHANGELOG.md](packages/sdk/CHANGELOG.md) |
| `@ysk-kit/storage` | [packages/storage/CHANGELOG.md](packages/storage/CHANGELOG.md) |
| `@ysk-kit/ui` | [packages/ui/CHANGELOG.md](packages/ui/CHANGELOG.md) |
| `@ysk-kit/ui-logic` | [packages/ui-logic/CHANGELOG.md](packages/ui-logic/CHANGELOG.md) |
| `@ysk-kit/web-sdk` | [packages/web-sdk/CHANGELOG.md](packages/web-sdk/CHANGELOG.md) |

階段日記（Phase 1 至 Phase 53）仍在 [docs/history.zh.md](docs/history.zh.md)。

<!-- docs-budget-new -->

## v1.8.0

### 新功能

- **多鏈區塊鏈 RPC Gateway 客戶端（`@ysk-kit/rpc` 與 `ysk-kit add rpc`）**：零執行期依賴的 WinterCG `IRpcClientPort`，原生支援 JSON-RPC 2.0 單次與按 ID 對應的 Batch 呼叫、REST `getJson`／`postJson`（Aptos `/v1`、Cosmos LCD `/rest`、Ethereum Beacon `/beacon`、Bitcoin `/rest`）、雙模式 `X-YSK-RPC-Key`／`Authorization: Bearer` Header 與 `/k/<apiKey>` 網址路徑認證、自動轉換 `/k/<apiKey>/ws` WSS 網址、針對 HTTP 429/5xx 與暫時性網路錯誤的多節點自動 Failover 與指數退避重試、`viem` custom transport 專用的 `asEip1193Provider()`、`createRpcClientFromEnv()`（支援 `RPC_HTTP_URL`、`RPC_WS_URL`、`RPC_API_KEY` 及全部 10 條 `ysk-server` 公鏈按鏈覆寫的 `RPC_<CHAIN>_*`）與離線單元測試樁 `createMemoryRpcClient()`。同步強化 `static-web3` 與 `trading` 模板，並新增雙語操作手冊 [docs/recipes/blockchain-rpc.zh.md](docs/recipes/blockchain-rpc.zh.md) 及 `ysk-server` 部署指引。

### 依賴升級

- 只升穩定版（2026-12-06 至 2026-12-08）。pnpm **12.26.0**（`latest` = `latest-12`；跳過 `next-12` **12.27.0**；重解 lockfile）。turbo **2.11.14**。Vite **8.4.1**（不安 `server.fs.strict: 'extended'`）。`@vitejs/plugin-react` **6.3.1**。Expo **58.1.1**（`expo-secure-store` **58.0.3**、`expo-status-bar` **58.0.5**）。Electron **45.6.1**。Biome **2.6.10**。Playwright／`@playwright/test` **1.65.2**。TanStack Query **5.108.6**。TanStack Router **1.171.0**。`@testing-library/user-event` **14.6.14**。BullMQ **6.7.13**。AWS SDK S3 **3.1185.0**。tailwind-merge **3.7.3**。ioredis **^6.1.1**。jose **6.3.0**。nodemailer **10.6.4**。供應鏈目錄 `updated` 更新至 **2026-12-08**。

### 安全

- 空白 `API_HOST` 在任何 `NODE_ENV`（包括 PM2 生產）均綁 `0.0.0.0`，既有反向代理、容器與其他主機仍可連埠 3001。只聽本機則設 `API_HOST=127.0.0.1`。
- 剩餘審查項的相容跟進：JWT 自助權限 `org.manage`／`notification.read`／`device.manage`／`apikey.manage`，範圍受限的 API 金鑰不能再打這些路徑；空白 `API_HOST` 綁 `0.0.0.0`；重複註冊仍為 `CONFLICT` 但不再寫「帳號已存在」；可選 `OTP_AUTO_CREATE=0`。以下維持不變（關閉會破壞 starter）：客戶端 `organizationId` 加成員檢查、localStorage、裝置 token 明文、Compose Redis 無 `requirepass`、RPC 路徑模式與 `http`／`localhost`、公開 `/docs` 與 `/openapi.json`。
- API 加固（F1–F26）：`GET /v1/users` 需要 `user.list`（USER 403；OPS／ADMIN 仍可列）；角色指派不可高過操作者；`--org-scoped` 產生器要成員資格；OTP 用 JWT pepper 做 HMAC-SHA256（未過期嘅舊 SHA-256 仍可驗證）；access JWT 綁未撤銷 session；生產拒絕 `RATE_LIMIT_MAX=0` 同未認證 `/metrics`（`METRICS_TOKEN`）；`TRUST_PROXY` 預設關閉，偽造 `X-Forwarded-For` 無效；Stripe checkout／portal URL 必須屬 `WEB_PUBLIC_URL`／`ADMIN_PUBLIC_URL`；處理 `customer.subscription.deleted` 同未付款 `payment_status`；RPC 客戶端只准 `http(s)`／`ws(s)`、封鎖 metadata 主機、唔跟 redirect、錯誤裡 redact `/k/<apiKey>`；JWT 驗證釘 `algorithms: ['HS256']`；Rust 生產拒絕公開 JWT 預設同種子 admin、CORS 按來源、OPS 不能停權、USER 不能列用戶；Scalar 文件釘 `@scalar/api-reference@1.32.10`。Web／admin 繼續用 `localStorage`（唔做會登出用戶嘅 cookie 遷移）。Compose MySQL／Grafana 密碼維持本機開發預設。
- Compose Redis **8.12.1-alpine**。override：`source-map-js` **1.3.0**、`mysql2` **3.26.1**（跳過 canary）、`effect` **3.22.6**（3.x／prev；不是 effect 4）、`undici` **7.30.5**（`seven`；不是 undici 8）。pnpm 12.26.0 生命週期 `/bin/sh` 與尾段 tarball 解壓修正。

### 內部／CI

- `actions/setup-node` **v7.2.0**。OpenTelemetry SDK **3.1.2**（`api` **1.10.0**、`semantic-conventions` **1.45.0** 維持）與 instrumentation／exporter **0.302.0**。`pack-and-run` 打包、安裝並匯入驗證全部 27 個公開 `@ysk-kit/*` 套件。create-app compose 的 Redis／Grafana／MySQL 命令對齊本倉。暫緩：TypeScript 7、Prisma 8 RC、undici 8、seroval 1.8、effect 4、RN 0.89 RC、Fastify 6 alpha、Electron 46 alpha、Playwright 1.66 alpha、pnpm 12.27.0（`next-12`）、`prom-client` 遷移至 `@prometheus-io/client`。審計忽略維持 GHSA-3g3m、GHSA-g3hv、GHSA-c859（Expo CLI 的 glob 13／minimatch 10）。

## v1.7.1

### 改進

- **全面同步中英文文件與 CLI 說明**：對齊根目錄 `README`、`AGENTS`、`SECURITY`、架構、指南、CLI 手冊、操作手冊、skill 程序、agent 模板與公開套件 `README` 至 `--runtime node|rust`、倉內 `defineContract`、`ysk-kit context`、`ysk-kit verify --agent --changed`、`add module --crud --fields --org-scoped --sqlx`、`add route` 與 `generate rust-contracts`。

### 依賴升級

- `@ysk-kit/storage` 的 `@aws-sdk/client-s3` 與 `@aws-sdk/s3-request-presigner` 升至 **`^3.1180.0`**。

### 內部／CI

- 更新 `.github/scripts/flavor-smoke.sh` 對齊四個 skill 路由器（`plan`、`implement`、`verify`、`review`），於 `.github/workflows/ci.yml` 新增 `rust-smoke` 工作（`CARGO_TARGET_DIR` 快取獨立於產生目錄之外），並於 `@ysk-kit/cli` 補上 CI 工作流程防回歸測試。

## v1.7.0

### 新功能

- **可自由選擇 Node.js 或 Rust 後端執行環境**（[ADR 0003](docs/adr/0003-dual-runtime-rust.zh.md)）：在帶 API 的 flavor（`saas`、`desktop`、`gateway`、`trading`）支援 `create-ysk-app --runtime node|rust` 及互動式選單。`--runtime rust` 產生 Rust 2024 Edition（`1.99.1`、`unsafe_code = "forbid"`）六角架構 Cargo Workspace（`crates/{contracts,domain,application,infra,api}`），內建 **Axum 0.8**、**SQLx 0.8**（支援 `mysql`／`postgresql`／`sqlite` 遷移）與記憶體 Port，向 `@ysk-kit/sdk` 客戶端提供完全一致的 OpenAPI 3.1 與 `{ ok, data }`／`{ ok, error }` envelope。
- **節省 Token 的 Agent CLI**：新增 `pnpm ysk-kit context [--module <name>] [--contracts] [--json]` 輸出精簡契約、模型與模組索引；新增 `pnpm ysk-kit verify [--agent] [--changed]` 將驗證輸出壓縮為單行通過摘要或去重後的 `file:line` 錯誤；擴充 `pnpm ysk-kit add module` 支援 `--crud`、`--fields`、`--org-scoped`、`--sqlx`，並新增 `pnpm ysk-kit add route` 與 `pnpm ysk-kit generate rust-contracts`。
- **合約驅動型別 SDK**：於 `@ysk-kit/sdk` 新增 `createContractClient`（`client.contract`）及於 `@ysk-kit/web-sdk` 新增 `createContractHooks`，並保留既有呼叫介面。

### 改進

- **完成 ADR 0001 退場**：以零外部依賴的倉內 `defineContract`（保留 `initContract` 別名）全面取代 `@ts-rest/core`。
- **完整 OpenAPI 3.1**：`buildOpenApiDocument` 完整輸出 `OkSchema`／`ErrSchema` 回傳結構、`path` 與展開的 `query` 參數，以及 `BearerAuth` 安全宣告。
- **六角分層與 Rust 護欄**：`.dependency-cruiser.cjs` 補上 `application-no-infra` 與嚴格 `contracts-leaf`；`check agent`、`check errors`、`check supply` 與 `verify` 加入 Rust 分層檢查、禁止 handler `.unwrap()` 及 `rust-toolchain`（`>=1.99.1`）下限檢查。

### 安全

- 傳遞依賴覆寫：`cross-spawn@7` **7.1.2**（GHSA-ghv9-86vm-4v8m、GHSA-m6qr-m48x-3xhh、GHSA-w3gc-668g-rf8f）、`engine.io` **6.6.13**（GHSA-v775-f652-7rv6、GHSA-c8pq-854x-25q2）、`ws@8` **8.23.1**／`ws@7` **7.5.14**（GHSA-37g9-w4hg-h9qr）、`terser` **5.51.4**（GHSA-6jpm-p5cq-9q44）、`glob@14` **14.0.7**／`minimatch@11` **11.0.10**（GHSA-qxr8-q827-836c、GHSA-c6wh-w8c3-cv3g、GHSA-cf2h-pxjq-68xw、GHSA-hqmv-qgp3-jx75）。Expo CLI 的 `minimatch 10` 於 `ignoreGhsas` 加入 `GHSA-c859-jr93-m5j4`。

<!-- docs-budget-legacy -->

## v1.6.15

### 依賴升級

- 只升穩定版（2026-11-29）。pnpm **12.23.0**（`latest` = `latest-12`；跳過 `next-12` **12.24.0**；platform variants 已移除，須重解 lockfile）。Vite **8.4.0**。Expo **58.1.0**（`expo-secure-store` **58.0.3**、`expo-status-bar` **58.0.5**）。Electron **45.5.0**。Biome **2.6.9**。Vitest／`@vitest/coverage-v8` **5.1.2**。dependency-cruiser **18.9.0**。TanStack Query **5.108.4**。BullMQ **6.7.10**。AWS SDK S3 **3.1179.0**。tailwind-merge **3.7.1**。`@changesets/cli` **3.1.0**。`@types/node` **26.6.11**。`@types/react` **19.3.3**。ioredis **^6.1.0**。

### 安全

- Compose Grafana **13.3.2**（CVE-2026-107561、CVE-2026-88960）。Redis **8.12.0-alpine**。override `node-forge` **1.4.4**（GHSA-w73w-hhm4-q25p）。`fast-uri@4` **4.2.4**（`fast-uri@3` 維持 3.1.9）。

### 內部／CI

- `docs/skills/index` 編碼工具表：Copilot 官方專案 skills 亦列 `.github/skills`（本倉不加鏡像）。Cursor 亦相容載入 `.claude/skills/` 與 `.codex/skills/`。Grok Build Discovery 名單仍沒有 `GEMINI.md`。吸收 Dependabot #127–#129（Query 取 **5.108.4**，不只 5.108.3）。Compose MySQL 去掉已移除的 `default-authentication-plugin`（8.4.13.1 會拒絕）。暫緩：TypeScript 7、Prisma 8 RC、undici 8、seroval 1.8、effect 4、RN 0.89 RC、Fastify 6 alpha、Electron 46 alpha、Playwright 1.66 alpha、pnpm 12.24.0（`next-12`）。審計忽略維持 GHSA-3g3m 與 GHSA-g3hv（Expo CLI 的 glob 13／minimatch 10）。

<!-- docs-budget-legacy -->

## v1.6.14

### 依賴升級

- 只升穩定版（2026-11-22）。turbo **2.11.13**。dependency-cruiser **18.8.0**。Vitest／`@vitest/coverage-v8` **5.1.1**。Expo **58.0.26**（`expo-secure-store` **58.0.3**、`expo-status-bar` **58.0.5**）。`@bull-board/*` **9.14.0**。BullMQ **6.7.8**。TanStack Query **5.108.2**。jose **6.2.18**。nodemailer **10.6.1**。AWS SDK S3 **3.1175.0**。`source-map-js` override **1.2.4**。web／admin `@testing-library/user-event` 對齊 **14.6.13**。pnpm 維持 **12.21.0**（`12.22.0` 只在 `next-12`）。

### 安全

- 供應鏈目錄 PHP 下限 **8.2.36／8.3.37／8.4.28／8.5.13**（`updated` 2026-11-22），來自 php.net 2026-11-19 安全版。保留 CVE-2026-109618／CVE-2026-109619；加入官方 8.5.13 ID（CVE-2026-129289、126714、115560、129496、129291、129538、128090 及同波次）。目錄加 PHP **8.6.0** 線（同日 GA）。php-bridge `require.php` 為 `>=8.2.36`（8.2 安全下限；不是改去 8.6）。Node 下限不變（**26.13.1／24.22.3／22.23.5**）。override `effect` **3.22.5** 修 GHSA-7589-6fvf-x4pw（Prisma 7.10 釘 3.20.0；維持 3.x，不升 4）。

### 內部／CI

- `docs/skills/index` 編碼工具表：Grok Build 讀 `AGENTS.md`／`AGENT.md`／`CLAUDE.md`（Discovery 名單沒有 `GEMINI.md`）；Copilot 與 Gemini CLI 也可從 `.agents/skills/` 載入專案 skills（Copilot 亦 `.claude/skills/`）。不加新 skill 鏡像。暫緩：TypeScript 7、Prisma 8 RC、pnpm 12.22.0（`next-12`）、undici 8、seroval 1.8、Vite 8.4 beta、RN 0.89 RC、Fastify 6 alpha、Electron 46 alpha、Playwright 1.66 alpha。審計忽略維持 GHSA-3g3m 與 GHSA-g3hv（Expo CLI 的 glob 13／minimatch 10）。

<!-- docs-budget-legacy -->

## v1.6.13

### 改進

- CI `thin-smoke` 檢查四個 agent skill 路由器（`plan`、`implement`、`verify`、`review`）。v1.6.12 之後 `docs/agent/NOW.md` 進行中清單為空。

### 依賴升級

- Electron **45.4.1**（擁有者已批准 major；Dependabot #118 要求 45.3.2）。Biome **2.6.8**（#116；`linter.rules.preset`；關閉 Markdown／YAML formatter；排除 `*.yml`／`*.yaml`，因為 OpenAPI 傾印不是 Biome-YAML）。`@testing-library/user-event` **14.6.13**（#117 要求 14.6.10）。OpenTelemetry 整組：`api` **1.10.0**、`resources`／`sdk-metrics`／`sdk-trace`／`context-async-hooks` **3.1.1**、實驗 OTLP／instrumentation **0.301.2**（取代 #119、#111、#115、#114、#113、#112、#81）。Trace SDK 改用 `@opentelemetry/sdk-trace`（沒有 `sdk-trace-node` 3.x）。暫緩：TypeScript 7、Prisma 8 RC。

<!-- docs-budget-legacy -->

## v1.6.12

### 改進

- 縮短 agent 上下文：預設精簡計劃（`pnpm ysk-kit plan <slug>`）、四個 skill 路由器（`plan`、`implement`、`verify`、`review`）、`ysk-kit check docs-budget`，以及 `docs/agent/NOW.md`。根 `AGENTS.md` 約 5 KB。

<!-- docs-budget-legacy -->

## v1.6.11

### 依賴升級

- 只升穩定版（2026-11-15）。`engines.node` 為 `>=26.13.1`（Node 26.13.1 LTS Lithium 安全版：CVE-2026-123863、123864、123865、123866、123872、123874、126051 及同波次）。供應鏈目錄下限 **26.13.1／24.22.3／22.23.5**（`updated` 2026-11-15）；保留 CVE-2026-111497。pnpm **12.21.0**（`latest` = `latest-12` = `next-12`）。Electron **44.11.3**（45 暫緩）。Expo **58.0.25**。Vite **8.3.8**。`@vitejs/plugin-react` **6.3.0**。jose **6.2.17**。`@bull-board/*` **9.13.1**（整組一齊升；取代 Dependabot #104）。nodemailer **10.5.0**。AWS SDK S3 **3.1169.0**。BullMQ **6.7.6**。Playwright **1.65.1**。`@fastify/cors` **11.4.3**。turbo **2.11.11**。OpenTelemetry `sdk-trace-base`／`sdk-trace-node` **2.12.1**（`latest-2` 非棄用 patch；其餘 OTEL 暫緩）。
- Compose Grafana **13.3.1**（CVE-2026-102589、107509、110992、111024、13721、14242）。MySQL **8.4.13**、Redis **8.10.3-alpine**、Jaeger **2.23.0**、Prometheus **v3.16.0** 維持現況。

### 內部／CI

- GitHub Actions `pnpm/action-setup` 維持 **v6.1.1**。`pnpm audit` 目前只報告一項已忽略的 moderate：minimatch 10（GHSA-g3hv）。lockfile 的 glob 已是 **14.0.4**，GHSA-3g3m 目前對不上；忽略條目仍保留。暫緩：Electron 45、Biome 2.6、TypeScript 7、Prisma 8 RC、OpenTelemetry major（#100–#107／#81）、undici 8、seroval 1.8。AGENTS／skill 本週不改（合併大小 24515／24576）。

## v1.6.10

### 新功能

- `create-ysk-app --with-rust-sidecar`（TTY yes／no，預設 **no**；`--yes` 維持關閉）在帶 API 的 flavor（`saas`、`desktop`、`gateway`、`trading`）複製 dest 專用 `crates/ysk-sidecar` crate，放在既有 `ICryptoPort` 背後。`php-bridge` 與 `static-web3` 忽略。不是第七種 flavor、不是 `ysk-kit add rust-sidecar`、不是 `pnpm worker`、不是公開 HTTP API。v1 IPC 是私有換行 JSON stdio。`@ysk-kit/crypto` 匯出 `createStdioCryptoPort` 與第 1 版密文常數。食譜：[Rust sidecar](docs/recipes/rust-sidecar.zh.md)。ADR 0002 補篇已接受。`ysk-kit check agent` 規則 `rust-sidecar-boundary`；若 `CRYPTO_ADAPTER=rust` 但沒有 crate，doctor 會警告。本倉沒有 `pnpm test` 必須編譯的 living `crates/`。可選本機 `.github/scripts/rust-sidecar-smoke.sh`（沒有 rustc 則 skip 0；不是必跑 Actions）。

## v1.6.9

### 依賴升級

- 只升穩定版（2026-11-08）。pnpm **12.18.0**（`latest` = `latest-12` = `next-12`）。Electron **44.10.2**（45 暫緩）。Expo **58.0.23**。Vite **8.3.6**。jose **6.2.15**。`@bull-board/*` **9.11.0**（整組一齊升；取代 Dependabot #93）。nodemailer **10.4.0**。AWS SDK S3 **3.1164.0**。TanStack Query **5.107.1**。BullMQ **6.7.2**。Vitest **5.1.0**。Playwright **1.65.0**。Fastify **5.12.8**。`@fastify/cors` **11.4.1**。OpenTelemetry semantic-conventions **1.45.0**。
- 審計 override：node-forge **1.4.3**、undici **7.30.2**、mariadb **3.5.5**。`pnpm audit` 不再報告 GHSA-86w9（node-forge）、GHSA-w5hq（uuid 7）、GHSA-vfj7（braces）、GHSA-mrhx（zod 3）、GHSA-gcqx（deepmerge）。維持忽略：glob 13（GHSA-3g3m）與 minimatch 10（GHSA-g3hv）。
- Compose Jaeger **2.23.0**、Prometheus **v3.16.0**、Grafana **13.3.0**。MySQL **8.4.13** 與 Redis **8.10.3-alpine** 維持現況。

### 內部／CI

- GitHub Actions `pnpm/action-setup` **v6.1.1**。`create-ysk-app` 複製時略過短暫 `_tmp_*` 檔（以及 `readdir` 之後的 ENOENT），避免平行 `pnpm test` 在 scaffold 時失敗。Playwright smoke 跟 `API_PUBLIC_URL`／`WEB_PUBLIC_URL`，3001／5173 已被佔用時仍可跑。暫緩：Electron 45、Biome 2.6、TypeScript 7、Prisma 8 RC，以及 OpenTelemetry major（#80–#86）。glob 13、minimatch 10 沒有相容修補。AGENTS／skill 本週不改（合併大小 24515／24576）。

## v1.6.8

### 新功能

- Agent skill [clarify-feature](docs/skills/clarify-feature.zh.md)：計劃批准前，未決問題非空或使用者要求澄清時，最多問五題 kit 原生問題（授權、租戶、envelope、flavor／preset、UI 表面）。把答案折進日期計劃配對的假設、範圍與未決問題（中英都改）。含薄包裝、create-app／upgrade 模板與 skill 漂移副本。路徑卡 [sdd-path](docs/plans/sdd-path.zh.md)：精簡是 plan-feature → 計劃點名的實作 skill → verify-change → review-change；完整先插入 clarify-feature。converge-feature 尚未送出。沒有 Spec Kit CLI，也沒有 `.specify/`。`AGENTS.md` 兩列漸進披露，加計劃協議一句。

## v1.6.7

### 依賴升級

- 只升穩定版（2026-11-01）。`engines.node` 為 `>=26.13.0`（Node 26.13.0 LTS Lithium）。供應鏈目錄下限維持 26.12.1（CVE-2026-111497）。
- pnpm **12.16.1**（`latest`；12.17.0 是 `next-12`）。Electron **44.10.1**（45 暫緩）。Expo **58.0.22**。React Native **0.88.1**。BullMQ **6.5.3**。nodemailer **10.3.1**。AWS SDK S3 **3.1161.0**。jose **6.2.14**。TanStack Query **5.105.0**。`@types/node` **26.6.6**。OpenTelemetry semantic-conventions **1.44.0**。
- 審計 override：node-forge **1.4.2**、seroval **1.6.12**、qs **6.17.1**。
- Compose Redis **8.10.3-alpine** 與 Grafana **13.2.5**。

### 內部／CI

- 暫緩：Electron 45、Biome 2.6、TypeScript 7、Prisma 8 RC，以及 OpenTelemetry major（#80–#86）。glob 13、minimatch 10、deepmerge 4.3.1 沒有相容修補。

## v1.6.6

### 新功能

- Agent skill [audit-slice](docs/skills/audit-slice.zh.md)：對 git diff 或具名模組做有範圍的 Staff／安全／QA 編排。九段報告；環境走 `ysk-kit doctor` + engines（不是 USB／Cypress／Jest）；死碼是帶風險的候選（審查期間不刪）；安全委派 [security-review](docs/skills/security-review.zh.md) 與 [supply-scan](docs/skills/supply-scan.zh.md)；對抗性案例用 given／when／then 對應 kit error code（沒有攻擊 PoC）；測試只出 [test-plan](docs/skills/test-plan.zh.md) 標題，只有被要求才寫 Vitest。含 wrappers、create-app／upgrade 模板與 skill 漂移副本。`AGENTS.md` 一列漸進披露。

## v1.6.5

### 新功能

- Agent skill [upgrade-kit](docs/skills/upgrade-kit.zh.md)：kit 倉依賴 bump、Dependabot、只升穩定版的每週維護、major 暫緩清單，以及 GitHub Actions 配額用盡時在 ki-mac-mini 跑本機 smoke。含 wrappers、create-app／upgrade 模板與 skill 漂移副本。Dest 產品更新仍用 [upgrade](docs/guides/upgrade.zh.md)（`pnpm ysk-kit upgrade`）。

### 改進

- `AGENTS.md`／`AGENTS.zh.md`：Claude Code skills **只**載入 `.claude/skills/`（不載入 `.agents/skills/`；kit 鏡像與漂移檢查仍強制；`CLAUDE.md` 維持 `@AGENTS.md`）。Cursor Cloud Agents：把專案 skills 提交到 `.agents/skills/` 或 `.cursor/skills/`（`~/.agents/skills/` 不會同步）。現況腳註：Cascade 已於 2026-09-05 從 Devin Desktop 移除（改為 Devin Local）；MCP 依宿主。24 KiB AGENTS 上限不變。新增 `upgrade-kit` 漸進披露列。

### 依賴升級

- 只升穩定版（2026-10-25）：pnpm **12.14.0 → 12.15.0**（`packageManager` + CI `pnpm/action-setup`）、Turborepo **2.11.10**、BullMQ **6.4.2**（工作區 override）、nodemailer **10.2.1**、happy-dom **21.0.4**、Electron **44.9.3**（留在 44.x）、Expo **58.0.19**、Vite **8.3.5**、jose **6.2.13**、AWS SDK S3 **3.1156.0**、TanStack Query **5.104.5**／Router **1.170.46**、`@bull-board/*` **9.10.5**、dependency-cruiser **18.7.0**。
- Compose／CI／create-app MySQL 釘 **8.4.13**。Prometheus **v3.15.1**。
- 工作區 override：`body-parser` **2.4.0**（GHSA-27r3-jxmh-p828）、`undici` **7.30.1**（GHSA-xjj6-f33q-929c／GHSA-4qv8-2p9j-2685／GHSA-f72v-6w45-q472；不是 undici 8）、`fast-uri@3` **3.1.9** 與 `fast-uri@4` **4.2.3**（GHSA-w74x-v6f9-j3xg／GHSA-wjr9-j795-jxcr／GHSA-xhq7-xmqj-769h／GHSA-333x-w4r6-6crp）。
- `auditConfig.ignoreGhsas` 新增 **GHSA-mrhx-c7xc-m3w5**（zod 低於 4.6.6）。Kit HTTP 面是 zod **4.6.7**。Expo CLI 仍要 zod 3；3.x 沒有修補。不要把 zod 3 override 成 4。

### 內部／CI

- 暫緩：Electron **45.0.0**（2026-10-20 起已是穩定版；major ——未批准前留在 44.x）、TypeScript **6.0.3**（不是 7.0.2）、Prisma **7.10.1**（CLI `latest` 仍是 `8.0.0-rc.*`）、Biome **2.5.15**（不是 2.6.3；lint 噪音）、OTEL 0.300／3.0、ioredis 6.1 beta、Playwright alpha、Fastify 6 alpha、既有 `@ts-rest/core` `3.53.0-rc.1`。

## v1.6.4

### 安全

- `ysk-kit check supply` 盤點 Node、PHP、kernel、lockfile IOC、GitHub Actions SHA 與 compose 標籤，對照日期為 2026-10-21 的內建目錄（CVE-2026-111497 Node Brotli RCE 下限 22.23.4／24.22.1／26.12.1；php2shell CVE-2026-109618／CVE-2026-109619 下限 8.2.35／8.3.36／8.4.27／8.5.12；Shai-Hulud IOC 種子；Linux Dirty Frag／ptrace 提醒只 warn）。旗標 `--json`、`--repo-only`、`--online`（包裝 `pnpm audit --json`，尊重 `ignoreGhsas`）。Skill [supply-scan](docs/skills/supply-scan.zh.md)、操作手冊 [掃描供應鏈](docs/recipes/scan-supply.zh.md)。不要把 Trivy 或 OSV-Scanner 設為預設。
- Kit `engines.node` 為 `>=26.12.1`。php-bridge `composer.json` 的 `require.php` 為 `>=8.2.35`。
- 工作區 override `launch-editor` **2.14.2**（GHSA-587h-7wmj-h5pm／GHSA-698v-4r3x-3vcv／GHSA-r825-w8mm-5pxw）。

### 內部／CI

- CI `check` 跑 `pnpm ysk-kit check supply --repo-only --online`，取代 `pnpm audit --audit-level=low`。Doctor 檢查 id `supply` 在執行中的 Node 低於目錄下限時報 error。

## v1.6.3

### 新功能

- Agent skill [i18n-localize](docs/skills/i18n-localize.zh.md)：接上 `@ysk-kit/i18n`（`zh-HK` | `en`）、產品文案只留鍵、把 envelope 代碼 map 成本地化 `ERROR_MESSAGE`、用 `Intl` 格式化、兩個 locale 都驗證。含 wrappers、create-app／upgrade 模板與 skill-drift 副本。功能規模的 app 接線不在本版。

### 改進

- `AGENTS.md`／`AGENTS.zh.md` 程式工具表：Codex **合計** 32 KiB 上限；OpenCode 在沒有 `AGENTS.md` 時回退 `CLAUDE.md`；Grok／Cursor／Copilot／Gemini 的 skill 發現（包括 Gemini Agent Skills 經 `.agents/skills/`）。漸進披露加一列 `i18n-localize`。

### 依賴升級

- 只升穩定版（2026-10-18）：pnpm **12.11.2 → 12.14.0**（`packageManager` + CI `pnpm/action-setup`）、Turborepo **2.11.9**、React／react-dom **19.3.1**、Prisma 棧 **7.10.1**（`prev`；不是 npm `latest` 的 8.0.0-rc）、BullMQ **6.3.16**、happy-dom **21.0.3**、Electron **44.9.0**（留在 44.x）、Expo **58.0.14**、nodemailer **10.1.2**、TanStack Query **5.104.4**／Router **1.170.45**、`shell-quote` override **1.12.0**。
- Compose／CI／create-app MySQL 釘 **8.4.11**。`.nvmrc` **22 → 26**，對齊 `engines.node`／CI。

### 內部／CI

- 暫緩：TypeScript **6.0.3**（不是 7.0.2）、Prisma **7.10.1**（CLI `latest` 仍是 `8.0.0-rc.*`）、Electron 45 beta、turbo canary、ioredis 6.1 beta、Playwright alpha。

## v1.6.2

### 新功能

- HTTP error handler（Express 與 Fastify）對 envelope `INTERNAL` 與 HTTP 5xx 寫 structured Pino `logger.error({ err, requestId, code, status })`。預期 4xx `AppError` 與 Zod 422 不打 ERROR。Job 失敗也 `logger.error` 再 rethrow。
- 有限 cardinality 的 Prometheus 計數 `ysk_http_errors_total{code,status}`（只有既有 `ErrorCode` + status）。Grafana dashboard `ysk-api` 加 5xx 速率與按 code 的錯誤面板。
- 可選 `LOG_LEVEL`（預設不變：生產 `info`，其餘 `debug`）。SDK 從 envelope 複製 `AppError.requestId`；登入 `ErrorBanner` 可顯示它。
- `ysk-kit check errors`（靜態：`application/` 的 `throw new Error`、API `console.log`、`JSON.stringify(process.env)`）。`ysk-kit check logs` 驗證捕捉到的 JSONL（密鑰字面量、ERROR `requestId`）。Doctor 對靜態發現給警告。CI 跑 `check errors`。
- Skill [error-log-review](docs/skills/error-log-review.zh.md)、操作手冊 [檢查錯誤日誌](docs/recipes/review-error-logs.zh.md)、指南 [觀測](docs/guides/observability.zh.md)。secrets-logging 已更正：kit Pino **已經** redact。

### 修正

- Express／Fastify error middleware 不再只回 `{ ok: false }` 而不打 ERROR log。SDK 不再丟掉 envelope `requestId`。

## v1.6.1

### 依賴升級

- 2026-10-15 對照 npm `latest`／Docker 穩定 tag 重新檢查。**electron-vite** `6.0.0-beta.8` → **`6.0.0`**（`latest`）。桌面 Vite `8.3.2` → `8.3.4`。Electron `44.5.1` → `44.7.2`。桌面 `@vitejs/plugin-react` `5.2.0` → `6.1.2`。
- **React Native** `0.88.0-rc.4` → **`0.88.0`**（`latest`，2026-10-15 發佈）。Expo `58.0.7` → `58.0.10`（仍是 npm **`next`**；**`latest` 是 57.0.30**）。工作區 React 維持 **19.3.0**（Expo 58 bundled natives；不要漂到 19.3.1）。pnpm override 把 Expo CLI 殘留的 `@react-native/*` `0.88.0-rc.4` 傳遞依賴釘到 **`0.88.0`**。
- 同主版 `latest`：pnpm `12.9.0` → **`12.11.2`**、Turborepo `2.11.8`、Vitest `5.0.5`、Vite `8.3.4`、Zod `4.6.7`、Express `5.3.0`、Fastify `5.12.7`、BullMQ `6.3.15`、Playwright `1.64.1`、TanStack Query `5.104.3`／Router `1.170.44`、AWS SDK S3 `3.1152.0`、nodemailer `10.1.1`、`@bull-board/*` `9.10.4`、dependency-cruiser `18.6.0`、happy-dom `21.0.1`、mysql2 override `3.24.6`。
- OpenTelemetry 成組升級：`resources`／`sdk-*` **2.12.0**（packument 現已存在）與 exporters／instrumentation **0.223.0**。取代 Dependabot #53–#63。
- Compose：Jaeger `2.22.0`、Grafana `13.2.4`。Redis `8.10.2-alpine`、MySQL `8.4`、Prometheus `v3.15.0` 不變。
- GitHub Actions `actions/setup-node` **v7.1.0**。

### 內部／CI

- 暫緩：TypeScript 6.0.3（不是 7.0.2）、Prisma 7.10.0（CLI `latest` 仍是 `8.0.0-rc.23`）、`@ts-rest/core` `3.53.0-rc.1`（ADR 0001）、Fastify 5（不是 6 alpha）、Node 26 Current（不是 LTS；24 是 Krypton）、Expo 58 留在 `next`（不回退 SDK 57）、pnpm `latest` 12.11.2（不是 `next-12` 12.14.0）。

## v1.6.0

### 新功能

- 互動式 `create-ysk-app` 改用編號引導式精靈：flavor／preset／資料庫選單附適用於／避免何時／權衡、客戶端語言說明（預設 TypeScript；`php-bridge`；Tauri／Flutter／KMP 依 ADR 0002 延後）、saas 的 admin／mobile 提問，以及寫入前確認摘要。Proceed `no` 不建立檔案就退出。Flavor 輸入接受 `1`–`6` 與 slug。TTY 文案只用英文。`--yes`／非 TTY 對旗標與預設保持沉默。

## v1.5.2

### 改進

- 開發者逐步操作（英文 + 香港繁體中文）：[Admin 雙欄版面](docs/recipes/admin-dual-pane-layout.zh.md)、[PHP OpenAPI 客戶端](docs/recipes/php-openapi-client.zh.md)（ADR 0002／`php-bridge`）、[垂直 TDD 切片](docs/recipes/vertical-tdd-slice.zh.md)、[除錯租戶隔離](docs/recipes/debug-tenancy-isolation.zh.md)。目錄：[docs/recipes/](docs/recipes/README.zh.md)。
- 現行 [測試](docs/guides/testing.zh.md) 指南加入垂直 TDD 一節。[架構](docs/architecture.zh.md) 與 [flavors](docs/guides/flavors.zh.md) 指向 PHP 逐步說明。`docs/README`、`examples/README` 與 `AGENTS.md` 為操作手冊建立索引。

## v1.5.1

### 改進

- [ADR 0002](docs/adr/0002-polyglot-clients.zh.md) 記錄 OpenAPI + envelope 為唯一多語言邊界。預設堆疊維持 TypeScript。禁止用 Python／Rust／C++ 做兄弟 domain。可選非 TS 客戶端跟隨 `php-bridge`。Rust 只做 port 背後的 worker／crypto adapter。FastAPI 當主 API，以及 Tauri／Flutter／KMP flavor，仍然暫緩。[Flavors](docs/guides/flavors.zh.md) 加上客戶端語言選擇表。
- Agent skill `layout-system`（英文 + 香港繁體中文）：ASCII 線框、AppShell、欄、375／768／1280、zh-HK 寬度，然後 `ui-design`／`ui-review`。含包裝、create-app／upgrade 模板與 skill-drift 副本。
- `write-tests`／`test-plan` 加入垂直 TDD 切片（每個接縫一條紅燈 `it()`；禁止先寫完所有測試再寫程式）。`debug-issue` 加入 3–5 列假設表。`security-review` 去掉熱點表過時版本字，並加供應鏈一節。`verify-change` 要求本回合新鮮的五條命令成功輸出；行為改動至少一條新增或更新的 Vitest。

## v1.5.0

### 改進

- kit 運行時是 **Node 26（Current）**，截至 2026-10-11 不是 LTS。`engines.node` 是 `>=26.0.0`。GitHub Actions `ci.yml` 與 `release.yml` 使用 `node-version: 26`。`@types/node` 是 `^26.6.5`，DefinitelyTyped major 對齊 Node major。仍停在 Node 24 的 dest 產品會過不了 `ysk-kit doctor` engines。
- `ysk-kit doctor` engines 提示改為安裝 Node 26／`engines.node >=26.0.0`。`create-ysk-app` dest README 註解寫 Node 26 + pnpm 12。

### 內部／CI

- 協調 bump 取代 Dependabot #38（只改 types 26.6.4，CI 仍停在 24）。v1.3.0 已發佈桌面 Vite 8（#41／#44）。v1.4.0 已發佈 Expo SDK 58（#42／#45）。

## v1.4.0

### 依賴升級

- 流動應用 Expo 57.0.26 → **58.0.7**（npm dist-tag **`next`**；**`latest` 仍是 57.0.27**）。`expo-secure-store` ~57.0.4 → ~58.0.2。`expo-status-bar` ~57.0.1 → ~58.0.3。React Native 0.86.3 → **0.88.0-rc.4**（npm `next`；`latest` 是 0.87.1）。React 19.2.8 → **19.3.0**（工作區；Expo 58 bundled natives）。`react-native@0.88.0-rc.4` 列在 `minimumReleaseAgeExclude`（發佈未滿 24 小時）。
- 取代 Dependabot **#35**（只把 `expo` bump 到 `^58.0.3`，同伴留在 SDK 57、React Native 0.86.3）。
- kit 沒有 expo-router，也沒有已提交的 `ios/`／`android/` 樹。會 prebuild 的消費者：iOS UIScene 生命週期；Android release 預設 R8 minify。React Native 0.88 是 release candidate；Expo Go 商店版可能落後 — 請讀 [SDK 58 beta 說明](https://expo.dev/changelog/sdk-58-beta)。
- v1.3.0 已發佈桌面 Vite 8（#41／#44）。

## v1.3.0

### 依賴升級

- 桌面 Vite 7.3.6 → 8.3.2，electron-vite 5.0.0 → 6.0.0-beta.8（beta；peer Vite 6–8）。web／admin 已在 Vite 8.3.2。取代 Dependabot #36（該 PR 只升 vite，留下 electron-vite 5，peer 範圍不含 Vite 8）。

## v1.2.4

### 安全

- 工作區 override `mariadb@3.5.4` 修復 [GHSA-cx2f-j9fh-8g68](https://github.com/advisories/GHSA-cx2f-j9fh-8g68)／CVE-2026-107382（零設定 TLS fingerprint 路徑上 `Ed25519PasswordAuth.hash()` 未捕獲的 `ReferenceError`，可令 Node 客戶端進程拒絕服務）。經 `@prisma/adapter-mariadb` 7.10.0 間接引入。Prisma 維持 7.10.0。3.4.x 沒有修補。

### 依賴升級

- `nodemailer` 10.0.13 → 10.0.14（`@ysk-kit/mail`）。
- `pino-pretty` 13.1.3 → 13.2.0（`@ysk-kit/logger`）。

## v1.2.3

### 新功能

- Agent skills `contract-change`、`debug-issue`、`review-change` 與 `llm-feature`（英文 + 香港繁體中文），連同 `.agents`／`.claude` 包裝、Cursor／Copilot 指針，以及 create-app／upgrade 模板。

### 改進

- 每個 skill 包裝改為短步驟摘要（Use when、中文觸發、「不要用於…」），不再只是一行指針。缺漏的 skill 補上輸出格式、反模式與升級／詢問。
- `verify-change` 寫明每條命令的預期輸出、失敗→修復表、`git diff --exit-code docs/openapi.yaml`，以及固定驗證報告。
- `new-product` 用 `pnpm ysk-kit doctor` 驗證，列出人手必填欄（`eas` `projectId`），並提示 flavor 選擇。
- `add-module` 要求 Express **與** Fastify 的 app 測試；org 範圍資源在 `application/` 查 membership。
- `add-capability` 每個 capability 有一行上線前事項（billing → webhook-handling、llm → llm-feature、push 憑證、apikey 範圍／輪替）再加上 doctor。
- `envelope-api` 有錯誤碼 → HTTP 表、`AppError`／`ERROR_MESSAGE` zh-HK+en，以及 webhook 式、不走 ts-rest 的 JSON。
- `fix-layers` 把每條 cruiser 規則對到典型壞 import，未經批准禁止改 `.dependency-cruiser.cjs`。
- Skill 索引加上「不要用於」與「相關外部 skill」欄。

### 修正

- `create-ysk-app` 在有 `GITHUB_TOKEN`／`GH_TOKEN` 時送 `Authorization: Bearer`，GitHub HTTP 403／429 時改走 `git ls-remote` + codeload，失敗時提示設定 `GITHUB_TOKEN`，並刪掉 dest 裡殘留的 `kit.tgz`。

### 內部／CI

- `skill-triggers.test.ts` 靜態檢查包裝 description。thin-smoke、flavor-smoke、create-app 與 upgrade 測試會斷言新的 skill 檔。
- Release 在成功上傳後最多等 20 分鐘（`NPM_VIEW_WAIT_MS`，backoff）讓 `npm view` 看到套件。registry 429／5xx 會重試。拒絕 `NPM_VIEW_INTERVAL_MS=0`。packument 落後時仍會打 tag，且 `pack-and-run --registry` 等到 tarball 可見。
- 補上缺少的 `vX.Y.Z` tag 時，使用 npm provenance 的 `gitCommit`（SLSA `resolvedDependencies`），且必須是 `origin/main` 的祖先。Release 說明來自該 tag commit 的 `CHANGELOG.md`。若 tag 已指向別的 SHA 則不移動，仍會補 GitHub Release。recovery 只在 `refs/heads/main` 執行。

### 安全

- 工作區 override `shell-quote@1.11.0` 修復 [GHSA-pqg4-j6r4-53mv](https://github.com/advisories/GHSA-pqg4-j6r4-53mv)／CVE-2026-102422（`quote()` 在 `{ comment }` token 之後的命令注入）。該套件經 Expo／React Native `react-devtools-core` 間接引入。

## v1.2.2

### 新功能

- Agent skills `security-review`、`db-migration`、`webhook-handling` 與 `desktop-electron`（英文 + 香港繁體中文），連同 `.agents`／`.claude` 包裝、範圍限定的 Cursor／Copilot 指針，以及 create-app／upgrade 模板。

### 改進

- `add-module`、`add-capability`、`verify-change` 與 `envelope-api` 指向新程序。計劃模板的資料模型與安全段標明 Prisma expand/contract、安全審查、webhook 與 Electron。

### 修正

- 已發佈的 `@ysk-kit/*` 程式庫輸出有效的 Node ESM：`dist/` 的相對路徑帶 `.js` 副檔名，因此 `node` 可以載入 tarball（`import('@ysk-kit/<pkg>')`）。公開套件從 `tsconfig.base.json` 繼承 `module`／`moduleResolution` `NodeNext`。
- `@ysk-kit/create-app` 與 `@ysk-kit/cli` 的 bin 以 `#!/usr/bin/env node` 開頭而且可執行，因此安裝後 `create-ysk-app`／`ysk-kit`／`yskk` 可以運行（先前會以 `import: not found` 與 `ERR_MODULE_NOT_FOUND` 失敗）。
- 從 npm 開倉使用 `npm create @ysk-kit/app` 或 `pnpm create @ysk-kit/app`。npm 上沒有無 scope 的 `create-ysk-app` 套件；發佈的套件是 `@ysk-kit/create-app`。
- `@ysk-kit/observability` 把 OpenTelemetry SDK 與 exporter 釘在 npm 上存在的版本（`resources`／`sdk-*` 2.11.0，exporters／instrumentation 0.222.0）。Caret 範圍會浮到 `sdk-metrics@2.12.0`，而該版本依賴尚未發佈的 `resources@2.12.0`。

### 安全

- Electron 在 `safeStorage` 不可用時不再把 access／refresh 權杖以明文寫入磁碟。權杖只留在該次工作階段的記憶體，主行程會記錄不含密鑰的警告。
- 桌面設定 Content-Security-Policy、`sandbox: true` 與 `webSecurity: true`，拒絕未預期的導航與 `window.open`，並拒絕 sender frame 不是已載入 renderer 的 IPC。
- `@ysk-kit/logger` 會遮蔽 authorization、cookie、token、password、API key 等欄位（pino `redact`）。
- `/v1/llm/complete` 與 `/v1/llm/stream` 只接受 `user` 與 `assistant` 訊息。system prompt 來自 `LLM_SYSTEM_PROMPT`（伺服器持有）。每用戶配額是 `LLM_QUOTA_MAX`／`LLM_QUOTA_WINDOW_MS`，回 envelope `RATE_LIMITED`（429）。
- `POST /v1/billing/webhook` 仍在 raw body 上驗證 `Stripe-Signature`，把 Stripe `event.id` 寫入 `ProcessedWebhookEvent`，重送直接確認，並忽略同一組織較舊的事件。

### 內部／CI

- CI job `pack-and-run` 編譯後把 26 個公開套件 `pnpm pack`，在乾淨目錄安裝 tarball，import 每一個套件，執行 CLI `--help`，並用倉內 CLI 非互動建立 `php-bridge` dest。
- 當 `changesets/action` 回報 `hasChangesets`（打開或更新版本 PR）時，Release 跳過 tag 步驟。`.github/tag-and-release.mjs` 在 `GITHUB_SHA` 讀取版本、待處理 changeset 與 `CHANGELOG.md`。成功發佈後會在該 commit 建立 annotated `vX.Y.Z` tag，用該版本 `CHANGELOG.md` 章節開 GitHub Release，再安裝已發佈的 tarball 並執行 CLI bin 做驗證。發佈仍然只使用 OIDC Trusted Publishing。
- `thin-smoke`、`flavor-smoke`、create-app 與 upgrade 測試會斷言新的 skill 檔與 Cursor 規則。

## v1.2.1

### 新功能

- `pnpm ysk-kit plan --check <file>` 檢查計劃是否具備每個必要模板標題，必填章節若仍是佔位內容則失敗。
- Agent skills `test-plan`、`write-tests`、`ui-design` 與 `ui-review`（英文 + 香港書面語），連同 `.agents`／`.claude` 包裝與範圍限定的 Cursor／Copilot 指針，因此 `create-ysk-app` 與 `ysk-kit upgrade` 會把它們寫進已產生的產品。

### 改進

- 計劃協議保留 v1.2.0 的 kit 專用章節，並新增：先探索再計劃（合約之前的**現況與重用**）、範圍／非目標旁邊的**假設**、**考慮過的方案**（有真正替代時兩個做法）、任務步驟寫明檔案／介面／合約／資料／風險／回滾／驗收、驗證命令附預期結果與人手檢查清單，以及批准／禁止縮水閘。
- [docs/plans/README.zh.md](docs/plans/README.zh.md) 把各工具原生計劃模式（Grok Build、Cursor、Claude Code、Codex、OpenCode、Copilot）對照到本模板，並附可複製的 `/plan` 提示（中英）。獲准計劃仍是 `docs/plans/<date>-<slug>.md`，用 `pnpm ysk-kit plan <slug>` 建立。
- 計劃模板的「測試計劃」一節指向 `test-plan`（按風險排序的 given/when/then、夾具、不涵蓋範圍、分層對應）。
- 巢狀 `AGENTS.md` 把 API／contracts 指向測試 skills，把客戶端 app 指向 UI skills。
- 鎖步測試要求任何待處理 changeset 都以同一種 bump 列出全部 26 個公開 `@ysk-kit` 套件。

### 內部／CI

- `thin-smoke` 與 `flavor-smoke` 會斷言新的模板標題，以及測試／UI skill 檔與 Cursor 規則。產生出來的產品會收到升級後的 `_template.md` 配對。create-app 與 upgrade 測試會斷言同一批 skill 檔。

## v1.2.0

### 新功能

- `pnpm ysk-kit plan <slug>` 按共用模板把雙語功能計劃寫入 `docs/plans/<yyyy-mm-dd>-<slug>.md`（及 `.zh.md` 配對），並寫入已 gitignore 的根目錄 `plan.md` 指針。
- thin 與 full 工作區產品都會收到同一套 agent 指針：`.agents/skills/`、`.claude/skills/`、範圍限定的 `.cursor/rules/*.mdc`、`.github/copilot-instructions.md`、`.gemini/settings.json`、`GEMINI.md`，以及計劃模板。

### 改進

- `AGENTS.md`／`AGENTS.zh.md` 改為專業 agent 指引：定位、倉目錄地圖、十條硬規則連同原因、強制的理解 → 計劃 → 合約 → 骨架 → 實作 → 驗證 → 文件流程、完成定義、何時詢問、陷阱，以及程式工具表。程序仍在 `docs/skills/`。
- `pnpm ysk-kit check agent` 也會在指針不再提及 `AGENTS.md`、skill 副本漂移，或根目錄加巢狀 `AGENTS.md` 超過 24 KiB 時失敗。
- Skills（`docs/skills/` 與 `.agents/skills/`）新增 `plan-feature`，並採用觸發／輸入／步驟／驗證／完成條件。

### 安全

- pnpm override `source-map-js@1.2.2` 修復 [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)／CVE-2026-93749（indexed source map 位移導致 event-loop DoS）。該套件經 PostCSS／Expo Metro 間接引入。

### 依賴升級

| 套件 | 由 | 至 |
|---|---|---|
| source-map-js（工作區 override） | 1.2.1 | 1.2.2 |

### 內部／CI

- `thin-smoke` 與 `flavor-smoke` 會斷言產生出來的指針套件。`php-bridge` 仍然略過工作區 agent 包裝。

## v1.1.3

### 改進

- 根目錄 `README.md` 與 `README.zh.md` 只列出最近三個版本。每個版本按適用的類別分組：新功能、改進、修正、安全、依賴升級、內部／CI。該節結尾連結到本檔。

### 內部／CI

- 本檔與 [CHANGELOG.md](CHANGELOG.md) 保留每一個版本，由新到舊，並使用同樣的類別。上表的各套件變更紀錄仍由 Changesets 撰寫。
- [貢獻指引](docs/contributing.zh.md) 與 [工作區指令](docs/cli/workspace-scripts.zh.md) 的發佈一節規定：每次發佈都把新版本加在 README 該節的頂部，並把三個版本中最舊的一個移入本檔。

## v1.1.2

[GitHub release](https://github.com/yanshekki/ysk-kit/releases/tag/v1.1.2)

### 安全

- npm 發佈只使用 Trusted Publishing。release 工作流程保留 `id-token: write` 與 provenance，不傳入靜態 npm 憑證。
- `actions/setup-node` 不接收 `registry-url` 或 `scope`，因此不會寫入會蓋過 OIDC 的 registry 認證行。
- `.github/publish-packages.mjs` 在 OIDC token 不存在時退出。

### 內部／CI

- 發佈後的 `npm view` 核對仍然保留。
- 產品發佈維持單一 annotated tag `vX.Y.Z`。

## v1.1.1

[GitHub release](https://github.com/yanshekki/ysk-kit/releases/tag/v1.1.1)

### 改進

- `ysk-kit doctor` 的 engines 修復提示改為引用產品自己的 `packageManager` 釘選。
- `pnpm version:packages` 把 `@ysk-kit/create-app` 的版本寫入根 `package.json`，以及 `README.md` 與 `README.zh.md` 的版本格。

### 安全

- overrides 維持 `deepmerge-ts` 8.0.2、`mariadb` 3.4.7（Prisma adapter 宣告 3.4.5）與 `mysql2` 3.24.5。
- 接受、而且沒有已修補的 npm 版本：uuid 7（經 Expo `xcode`，GHSA-w5hq-g745-h8pq）、node-forge 1.4.0（Expo CLI 程式碼簽署，GHSA-86w9-cpqp-85rv）、braces 3.0.3（Metro 檔案對應，GHSA-vfj7-8cjw-p6xm）。

### 依賴升級

- pnpm 12.9.0（12.9.0 的 `pnpm login` 在重新導向時不再轉送憑證；12.9.1 當時仍在 24 小時發佈年齡窗內）、Turborepo 2.11.7、pino 10.4.0、`@aws-sdk/client-s3` 與 `@aws-sdk/s3-request-presigner` 3.1146.0、`@tanstack/react-query` 5.104.1、supertest 7.3.1、`@types/node` 24.19.1。
- 暫緩：TypeScript 7.0.2、`@types/node` 26（engines 是 Node 24）、Prisma 8.0.0-rc.19、桌面 Vite 7.3.6 配 `@vitejs/plugin-react` 5（electron-vite 5 的 peer 是 Vite 5–7）、Expo 57.0.26／React Native 0.86.3／React 19.2.8（Expo SDK 58 對準的 React Native 0.88 仍是 release candidate）、`@ts-rest/core` 3.53.0-rc.1。
- `prom-client` 15.1.3 已標為棄用，改用 `@prometheus-io/client` 之前先維持 `/metrics` 的 registry。Compose 映像維持 MySQL 8.4、Redis 8.10.2、Jaeger 2.21.0、Prometheus v3.15.0、Grafana 13.2.3。Actions 維持當時的 commit SHA。

### 內部／CI

- release job 在 `npm view` 看不到每個已發佈版本時失敗。`pnpm release:publish` 自行執行 `pnpm publish --provenance`（commit `817e0f0`，在 v1.1.0 tag 之後、v1.1.1 之前）。

## v1.1.0

[GitHub release](https://github.com/yanshekki/ysk-kit/releases/tag/v1.1.0)

### 新功能

- `ysk-kit doctor`（`--json`）檢查 Node 與 pnpm 是否符合 `engines`、必要環境變數、不安全預設（`JWT_SECRET` 太短或是已知佔位值）、資料庫可達性與已套用的遷移、相對 `ysk-kit upgrade` 的護欄差異，以及 `ysk-kit check agent`。警告維持退出碼 0。有錯誤時退出 1。JSON 報告不包含密鑰值。

### 改進

- Thin 產品在 `ysk-kit add push` 之前以 stub 處理流動推送，該 stub 的測試與此相符。`static-web3` 略過 Prisma enum 比較，因為該 flavor 沒有 API。
- [ADR 0001](docs/adr/0001-ts-rest.zh.md) 把 `@ts-rest/core` 維持在 `3.53.0-rc.1`。contracts 測試會在釘選被改動時失敗。該 ADR 記錄的 v2 路徑是倉內的 `defineContract`，路由形狀維持相同的純物件。本 kit 不加入 `@ts-rest` 的伺服器或 OpenAPI 套件。
- 根 `package.json` 的版本與 `@ysk-kit/create-app` 相同。`create-ysk-app` 在 `vX.Y.Z` 壓縮檔內核對的就是這個版本。

### 安全

- 1.1.0 由 GitHub Actions OIDC 發佈。每個套件的 npm 元資料記錄 `_npmUser.name` 為 `GitHub Actions`、`_npmUser.trustedPublisher.id` 為 `github`，以及 `dist.attestations.provenance`（SLSA v1）。當時工作流程仍留有一個靜態 registry 憑證作為後備。pnpm 12 在 OIDC 交換成功時會蓋過該靜態憑證。

### 內部／CI

- CI job `flavor-smoke` 以 `thin` 與 `full` 產生每個 flavor（sqlite），並執行 install、typecheck、test 與 build。Flavor：saas、desktop、gateway、php-bridge、trading、static-web3。
- Changesets action 設定 `create-github-releases: false`。v1.1.0 的 GitHub Release 是產品 release，不是每個套件各一個。
- 仍有 changeset 檔時，release 工作流程會打開版本 PR。`pnpm version:packages` 把 `changeset version` 與根版本同步放在同一個 pnpm script。

## v1.0.2

[GitHub release](https://github.com/yanshekki/ysk-kit/releases/tag/v1.0.2)

### 改進

- `create-ysk-app` 把 git tag 解析成 commit，下載該 commit 的壓縮檔，並核對 `package.json` 的名稱與版本。
- 未設定 `REDIS_URL` 時，速率限制留在記憶體。設定之後，API 使用 Redis 固定窗口。
- 每個公開套件發佈 `license: MIT`、描述、`homepage` https://ysk.hk/products/ysk-kit、`repository.directory` 與 README。

### 修正

- README 的 License 與 Author 對齊 ysk-omni（commit `10e4782`）。

### 安全

- 生產環境的 `JWT_SECRET` 必須至少 32 個字元，而且不能是 `change-me-in-dev-only`。開發環境仍然接受範例密鑰。

| 組件 | 公告 | 嚴重程度 | 狀態 |
|---|---|---|---|
| mariadb | GHSA-cqhc-2h57-wpxf／CVE-2026-55215、GHSA-42r5-vhpq-m858、GHSA-g5xc-5w98-jfvm | HIGH 加兩項 moderate | 已修補。pnpm override `mariadb@3.4.7`（修補在 3.4.6）。`@prisma/adapter-mariadb` 原先釘在 3.4.5。 |
| mysql2 | GHSA-3f6p-5ww8-9rcr、GHSA-rgwj-5xj2-c3m3 | HIGH 加 moderate | 已修補。override `mysql2@3.24.5`。Prisma 原先釘在 3.15.3。 |
| deepmerge-ts | GHSA-ggr8-5vv4-36mx／CVE-2026-40345 | HIGH | 已修補。override `deepmerge-ts@8.0.2`。Prisma 原先釘在 7.1.5。 |
| uuid 7.0.3，經 Expo `xcode` | GHSA-w5hq-g745-h8pq／CVE-2026-41907 | moderate | 接受。修補是 uuid 11+，該版本只提供 ESM，會令 xcode 的 CommonJS `require()` 失效。記錄在 `auditConfig.ignoreGhsas`。 |
| Redis 8.10.2-alpine、Prometheus 3.15.0 | Trivy | — | 乾淨。 |
| Grafana 13.2.3、Jaeger 2.21.0、mysql:8.4、postgres:18-alpine | 映像內建插件、Alpine OpenSSL 或 `gosu` 的 CVE | HIGH／CRITICAL | 接受。官方映像。修補依賴上游重建。Postgres 19 當時仍是 beta。 |
| GitHub Actions | — | — | 釘在 commit SHA。CI 是 `contents: read`。release job 加上 contents write、pull-request write 與 `id-token: write`。npm 發佈設定 `NPM_CONFIG_PROVENANCE=true`。 |

### 依賴升級

| 套件 | 由 | 至 |
|---|---|---|
| Biome | 2.5.14 | 2.5.15 |
| Turborepo | 2.11.5 | 2.11.6 |
| dependency-cruiser | 18.4.0 | 18.5.0 |
| Vitest | 5.0.2 | 5.0.3 |
| Vite（web、admin） | 8.3.1 | 8.3.2 |
| React、react-dom | 19.2.3 | 19.2.8 |
| TanStack Router | 1.120.3 | 1.170.41 |
| Electron | 44.4.5 | 44.5.1 |
| Expo | 57.0.25 | 57.0.26 |
| BullMQ／Bull Board | 6.3.9／9.10.1 | 6.3.11／9.10.2 |
| pg | 8.16.3 | 8.23.1 |
| AWS S3 SDK | 3.1142.0 | 3.1144.0 |
| Redis 映像 | 8.10-alpine | 8.10.2-alpine |

該次 release 已經是當前版本的還有：nodemailer 10.0.13、socket.io 4.8.4、jose 6.2.12、Playwright 1.63.0、happy-dom 20.14.5、`@types/node` 24.19.0、`@types/supertest` 7.2.1。

暫緩：

| 項目 | 原因 |
|---|---|
| TypeScript 7.0.2 | dependency-cruiser 18.5 沒有 TypeScript 7 compiler API。維持 6.0.3。 |
| Prisma 8.0.0-rc.19 | Release candidate。`@prisma/client` 的 latest 當時仍是 7.10.0。 |
| 桌面 Vite 8 | electron-vite 5 的 peer 是 Vite 5–7。electron-vite 6（Vite 8）當時仍是 beta。桌面維持 Vite 7.3.6。 |
| React 19.3 | React Native 0.86.3 的 peer 是 `react` ^19.2.3。 |
| Expo 58／React Native 0.87 | 不是 Expo SDK 57 的一對。 |
| `@ts-rest/core` 3.52.1 | 本 kit 已經在 3.53.0-rc.1。`latest` 會是降級。 |
| MySQL `8.4` | LTS 浮動 tag。Innovation 9.x 不是本 kit 的預設。 |
| Postgres 18 | Postgres 19 當時仍是 beta。 |
| Node 24／pnpm 12.8.1 | 該次 release 已經是當前版本。 |

每個公開套件 1.0.2 的變更紀錄使用同一段依賴說明：Biome 2.5.15、Turborepo 2.11.6、Vitest 5.0.3、web／admin 的 Vite 8.3.2、React 19.2.8、Expo 57.0.26、Electron 44.5.1 的安全範圍，以及 `deepmerge-ts` 8.0.2、`mariadb` 3.4.7、`mysql2` 3.24.5 的 override。TypeScript 維持 6.0.3，Prisma 維持 7.10.0，桌面維持 Vite 7，`@ts-rest/core` 維持 3.53.0-rc.1。Turborepo `agentGuidance` 關閉，本倉 `AGENTS.md` 繼續做 agent 規範。

### 內部／CI

- 每個公開 `name@version` 已經在 registry 時，發佈略過 npm publish（commit `10e4782`）。
- `SECURITY.md`（英文與中文），以及 npm、GitHub Actions、Docker 的每週 Dependabot。
- CI 檢查內部 Markdown 連結。CI 執行 `pnpm audit --audit-level=low`。

## v1.0.1

[GitHub release](https://github.com/yanshekki/ysk-kit/releases/tag/v1.0.1)

### 改進

- 產生器 CLI 是 `ysk-kit`，短名 `yskk`。不再用 `ysk` 做產生器。`create-ysk-app` 不變。套件名稱維持 `@ysk-kit/*`。

### 修正

- CLI 改名之後，`example-smoke` 仍呼叫 `pnpm ysk`。改為呼叫 `ysk-kit`（commit `b44f84a`）。

## v1.0.0

[GitHub release](https://github.com/yanshekki/ysk-kit/releases/tag/v1.0.0)

### 新功能

- 首次公開發佈。工作區套件是 `@ysk-kit/*`。
- 合約先行的 SaaS kit（Express 5 + Fastify、Prisma、Vite web／admin、Expo、Electron）。
- 十六項 `ysk add` 能力與 `ysk add module`（`ysk` 命令在 v1.0.1 移除）。
- `examples/` 下十個已完成的範例。
- 公開程式庫在 npmjs org `ysk-kit`。從 registry 執行 `create-ysk-app` 會下載 `yanshekki/ysk-kit` 對應的 GitHub tag。
- GitHub 倉維持 `yanshekki/ysk-kit`。不使用 GitHub Packages。
