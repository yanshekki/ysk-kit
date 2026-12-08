# 變更紀錄

Language: [English](history.md) · 中文

本檔是本 kit 如何建成的階段日記。版本化的產品變更紀錄在 [CHANGELOG.zh.md](../CHANGELOG.zh.md)。根 README 只顯示最近三個版本。現行行為由 [architecture.zh.md](architecture.zh.md) 與指南定義。Agent 寫功能時不需要本檔。

版本以 Phase 1 … Phase 52 標示，其後由 v1.0.0 起用 semver。

**Phase 1:** pnpm + Turborepo + Biome、`@ysk-kit/contracts`（Zod 4 + ts-rest）、envelope `{ok,data}/{ok,error}`、domain-kernel、Express 5 adapter 與 composition root、Prisma MySQL、Vite web/admin、Expo mobile 骨架、`@ysk-kit/sdk` + `@ysk-kit/web-sdk`、`@ysk-kit/ui-logic`、`ysk-kit add module`、`create-ysk-app --flavor saas`、CI、Docker Compose、dependency-cruiser、enum-drift 測試。

**Phase 2:** JWT + refresh session、電郵註冊／登入、`+852` OTP（開發用日誌 sender）、RBAC `ROLE_PERMISSIONS`、審計日誌、`/ready` + `/metrics`、本地檔案預簽署、`@ysk-kit/i18n`、web/admin 登入。Users API 需要 session。

**Phase 3:** BullMQ 工作（`@ysk-kit/jobs`，測試用記憶體）、郵件 port（日誌 + SMTP）、歡迎與重設密碼郵件、站內通知、設齊 `S3_*` 時的 S3 相容儲存、`pnpm worker`。

**Phase 4:** `@ysk-kit/llm` OpenAI 相容客戶端（SpaceXAI / `https://api.x.ai/v1`，模型 `grok-4.7`）+ `LlmUsage` 表；`POST /v1/llm/complete` envelope；`POST /v1/llm/stream` SSE；Socket.IO 即時通訊 + `notification.created`。

**Phase 5:** `@ysk-kit/push`（日誌 + Expo Push API）、`Device` + `/v1/me/devices`、`notification.create` 之後入列 `push.send`、SDK `DevicePort`/`FilePickerPort`、流動應用登入／主頁／收件箱 + EAS。

**Phase 6:** Organization + Membership + 電郵邀請（`OrgRole` OWNER/ADMIN/MEMBER；平台 `User.role` 維持全域）。`POST /v1/users/:id/suspend`。邀請權杖經雜湊。

**Phase 7:** `ysk-kit add` 成為冪等合併（Prisma fragment、User 欄位、`.env.example`、API workspace 依賴）。`ysk-kit add module` 接上 `appContract` 與路由註冊。PM2 `ecosystem.config.cjs` 運行 API（`RUN_WORKERS=0`）與 worker。

**Phase 8:** 設了 `REDIS_URL` 時，API 使用 Socket.IO Redis adapter（鍵 `ysk-socket.io`）；獨立 worker 經 `@socket.io/redis-emitter` 發送。

**Phase 9:** `apps/desktop` Electron + Vite（`platform: desktop`、`safeStorage` TokenStore）。`create-ysk-app --flavor desktop` 保留 api+desktop。Prisma 留在 API。

**Phase 10:** `@ysk-kit/api-http` 提供與框架無關的 `HttpHandler` map。`@ysk-kit/api-fastify` 服務同一套合約（`HTTP_ADAPTER=fastify`）。預設仍是 Express 5。

**Phase 11:** `@ysk-kit/crypto` AES-256-GCM；`@ysk-kit/apikey` 雜湊 `ysk_live_` 權杖。`POST/GET/DELETE /v1/me/api-keys`。機器 Bearer 不能再產生金鑰。

**Phase 12:** 公開 `@ysk-kit/*` 程式庫輸出 `dist/`，並為 GitHub Packages 設定 `publishConfig`。Changesets 忽略 apps。

**Phase 13:** `create-ysk-app --flavor gateway` 複製 api + admin，略過 web/mobile/desktop。

**Phase 14:** `create-ysk-app --flavor php-bridge` 寫出 OpenAPI 與明白 envelope 的 TypeScript／PHP 客戶端（沒有 Node 應用）。

**Phase 15:** `create-ysk-app --flavor trading` 複製 api + web，略過 admin/mobile/desktop。Worker 是既有 BullMQ 行程。

**Phase 16:** `create-ysk-app --flavor static-web3` 只複製 web（沒有 API）。可選遠端 `API_PUBLIC_URL`。

**Phase 17:** Web/admin 使用 Vite 8。流動應用使用 Expo 57 / RN 0.86 / React 19.2。桌面 Vite 7。

**Phase 18:** Admin 電郵 OTP（`POST /v1/auth/admin/otp/request|verify`），只限現有 ACTIVE ADMIN。密碼登入保留。

**Phase 19:** Twilio `IOtpSender` 經 Messages REST。生產環境必須設 `TWILIO_*`；開發環境沿用日誌 sender。Adapter 不把 OTP 代碼寫進日誌。

**Phase 20:** 設齊 `FCM_*` 時，非 Expo 裝置權杖走 FCM HTTP v1。Expo Push API 不變。`UNREGISTERED` / `NOT_FOUND` → `invalid-token`。

**Phase 21:** Billing 雛型 — `BILLING_PLANS` free/pro、`Subscription` 表、日誌 `IBillingPort`、`GET/POST /v1/billing/*`。`ysk-kit add billing`。

**Phase 22:** BullMQ 開啟時，Bull Board 位於 `/admin/queues`（ADMIN JWT）。Express。

**Phase 23:** 可選 OpenTelemetry traces（`OTEL_EXPORTER_OTLP_ENDPOINT`）。啟用時自動儀器 HTTP。pino 與 Prometheus `/metrics` 不變。

**Phase 24:** 設齊 `STRIPE_SECRET_KEY` + `STRIPE_PRICE_PRO` 時使用 Stripe Checkout adapter（待 `POST /v1/billing/webhook` 才生效）。日誌 adapter 仍然立即啟用。

**Phase 25:** `POST /v1/billing/portal`。從 Checkout webhook 寫入 `Subscription.stripeCustomerId`。

**Phase 26:** 有 customer id 時 `GET /v1/billing/invoices` 向 Stripe 取列表；否則 `[]`。

**Phase 27:** `GET /v1/billing/invoices/:id/pdf` 在核對顧客擁有權後 HTTP 302 到 Stripe `invoice_pdf`。

**Phase 28:** `ysk-kit add llm|push|websocket` 與 team 對齊：Prisma fragments、已接線則略過、字串修補 `app.ts` / `composition.ts`。

**Phase 29:** BullMQ 開啟時，Fastify Bull Board 位於 `/admin/queues`（ADMIN JWT）。路徑與 401/403 envelope 與 Express 相同。

**Phase 30:** pino mixin 複製作用中 span 的 `trace_id` / `span_id`。Logger 本身不含 OTel。

**Phase 31:** 獨立 worker 呼叫 `startOtelFromEnv`（`instrumentHttp: false`，預設服務名 `ysk-worker`）。

**Phase 32:** Compose 可選 Jaeger（`jaegertracing/jaeger:2.21.0`）。選擇性執行 `docker compose up -d jaeger`。

**Phase 33:** 可選 OTLP metrics（`OTEL_EXPORTER_OTLP_METRICS_ENDPOINT`，與 traces 分開）。

**Phase 34:** Job handler 在 `withJobSpan` 內運行（屬性 `job.name`）。`@ysk-kit/jobs` 不含 OTel。

**Phase 35:** Fastify `onResponse` 經 composition 的 pino logger 寫 access log。內建 Fastify logger 維持關閉。

**Phase 36:** 組織帳單、座位與 Stripe Tax。`Subscription` 以組織為單位；`stripeCustomerId` 在 `Organization`。

**Phase 37:** HTTP 安全標頭 + 記憶體 IP 速率限制。公開 Scalar 介面 `GET /docs` 與 `GET /openapi.json`。Compose 可選 Prometheus + Grafana。Web 組織帳單頁。Admin 審計、API 金鑰、佇列探測。

**Phase 38:** 版本對齊當時穩定版：Node 24、pnpm 12.8.1、TypeScript 6.0.3、Vitest 5、Prisma 7.10.0 配 `@prisma/adapter-mariadb`。Electron 44 + electron-vite 5 + 桌面 Vite 7。Web/admin Vite 8。Compose Redis 8.10、Postgres 18、Jaeger 2.21.0、Prometheus v3.15.0、Grafana 13.2.3。MySQL 8.4 LTS、Expo 57、`@ts-rest/core` 3.53.0-rc.1。

**Phase 39:** Agent 法律（`AGENTS.md`）+ 架構／歷史分檔。`ysk-kit add module` 複製完整 hexagonal 切片。本倉不掛載示範 `notes` HTTP 路由；`modules/notes` 說明產生器形狀。

**Phase 40:** `create-ysk-app --preset thin|full`（預設 thin）複製可運行樹後剝走 llm / billing / organizations / devices。`ysk-kit add llm|team|billing|push` 複製源碼樹並修補 Express、Fastify、composition、main、SDK、web-sdk 與 web router。CI job `thin-smoke` 使用 sqlite + `--no-admin --no-mobile`。

**Phase 41:** `@ysk-kit/ui` AppShell / PageHeader / EmptyState / ErrorBanner / FormField / Spinner。`pnpm db:seed` 位於 `apps/api/src/infra/seed.ts`。Web 登入 Testing Library。CI job `e2e` 對 MySQL 8.4 跑一條 Chromium Playwright smoke。

**Phase 42:** 公開雙語文件（英文 `.md` + 香港書面語 `.zh.md`）、agent skills，以及完整 CLI 手冊。`ysk` 與 `create-ysk-app` 列印命令說明。產生出來的產品獲得 `README.md` 與 `README.zh.md`。

**Phase 43:** 每個 `create-ysk-app` flavor 寫入 `.ysk-kit.json` 來源標記。`ysk upgrade [--dry-run]` 把允許清單上的護欄（agent 法律、skills、TypeScript 與 Biome 設定、dependency-cruiser）從 kit 工作副本複製到產品。日常路徑是複製加 upgrade。

**Phase 44:** `ysk-kit check agent` 標記 TypeScript `enum`、web/admin/mobile/desktop 的 Prisma import，以及那些 app 的 raw `fetch`。夾具證明掃描器會對那些補丁失敗。Biome `style.noEnum` 為 error。CI `check` 與 `thin-smoke` 會跑此掃描。

**Phase 45:** `create-ysk-app` 在 TTY 下對未傳的名稱、flavor、preset、資料庫、admin、mobile 提問。`--yes` / `-y` 與非 TTY（CI）永不提問。已傳的旗標不會再問。

**Phase 46:** Expo 組織列表、詳情（成員／邀請／離開）與接受邀請畫面接上 `@ysk-kit/sdk` 的 `organizations` 與 `orgRoleCan`。`--preset thin` 會剝走它們；產品有 `apps/mobile` 時，`ysk-kit add team` 會還原。

**Phase 47:** 已完成實例套用器 `@ysk-kit/examples` 與金牌教程 `clinic-booking`（overlay、雙語步驟、預期 envelope、Playwright 截圖）。living kit 仍然不掛行業路由。`ysk-kit add module` 與 capability 的 Express 修補把路由掛在 `errorHandler` 之前。

**Phase 48:** 已完成實例 `crm-contacts`（客戶與跟進）與 `inventory-stock`（SKU 與庫存異動）。雙模組記憶體 harness 透過 `patches.json` 共用父 repository。

**Phase 49:** 已完成實例 `helpdesk-tickets`（`ysk-kit add team`，工單屬於組織）與 `membership-club`（先 team 再 billing；記錄 checkout URL，擷取時不按 Checkout）。Team 的 Organization fragment 含 `stripeCustomerId`，沒有 billing 的 dest 仍然能通過型別檢查。

**Phase 50:** 已完成實例 `course-enrollment`（名額與電郵唯一）與 `invoice-quotes`（金額以港元仙計，DRAFT → SENT → ACCEPTED）。

**Phase 51:** 已完成實例 `event-rsvp`、`job-board`（未發布職位報名回 CONFLICT）與 `field-work-orders`（`ysk-kit add push`，指派會把 `work.assigned` 寫入 Inbox）。十個系統的目錄現已提供。CI `example-smoke` 為 10 slug 矩陣（`fail-fast: false`）。擷取按 `capture.json` 在埠 13001／15173 逐步操作。sqlite dest 上的 `ysk-kit add` 會去掉 `@db` native types（Device.token）。thin + mobile 的 Expo 應用在沒有組織畫面時仍能通過型別檢查。`ysk-kit add push` 會把 `push` 放回 memory harness 的回傳值。

Cursor／Grok skill 包裝放在 `tooling/ysk-cli/templates/agent/`，由 `create-ysk-app` 與 `ysk-kit upgrade` 寫入已 gitignore 的 `.cursor/` 與 `.grok/`。`.gitignore` 同時覆蓋 `.env.*`（保留 `.env.example`）、編輯器目錄，以及 `*.pem`／`*.key`。

**Phase 52:** sqlite dest 的 CI 變綠（lockfile 含三種 Prisma adapter）、create-app Vitest 30 秒 timeout、Release 只在 GitHub owner 為 `ysk` 時運行、e2e API 用 `tsx`。`pnpm test:coverage` 用 Vitest v8 出覆蓋率報告（已設 95%）。共用 web-storage token store 與 Prisma id-cursor helper。Thin dest 的 SDK 測試只覆蓋常駐 resource；llm/billing/orgs/devices 測試留在 living kit。

**v1.0.0:** 工作區 scope 改為 `@ysk-kit/*`。公開套件發佈到 npm org `ysk-kit`。GitHub Releases 留在 `yanshekki/ysk-kit`。從 registry 跑 `create-ysk-app` 會下載對應 GitHub tag 的 tarball。唔再用 GitHub Packages。

**v1.0.1:** CLI 命令是 `ysk-kit`，短名 `yskk`。唔再用 `ysk` 做產生器。發佈時若該版本已在 npm 就略過。README Author 對齊 ysk-omni。

**v1.0.2:** 安全依賴更新（Biome 2.5.15、Turborepo 2.11.6、Vitest 5.0.3、web/admin Vite 8.3.2、React 19.2.8、Expo 57.0.26、Electron 44.5.1、Redis 8.10.2）。pnpm overrides 把 `deepmerge-ts` 升到 8.0.2、`mariadb` 升到 3.4.7、`mysql2` 升到 3.24.5。暫緩：TypeScript 7、Prisma 8 rc、桌面 Vite 7（electron-vite 5）、`@ts-rest/core` 3.53.0-rc.1、React 19.3（React Native 0.86）。生產環境 `JWT_SECRET` 至少 32 個字元。`create-ysk-app` 下載 tag 對應 commit 的壓縮檔。設了 `REDIS_URL` 時速率限制走 Redis。Actions 釘在 commit SHA，npm 發佈要求 provenance。Turborepo `agentGuidance` 關閉，本倉 `AGENTS.md` 繼續做 agent 規範。

**Phase 53:** `ysk-kit doctor`（`--json`）檢查 engines、必要環境變數、不安全預設、資料庫可達性與遷移、相對 `upgrade` 的護欄差異，以及 `check agent`。有錯誤時退出 1。CI `flavor-smoke` 以 `thin` 與 `full` 產生每個 flavor（sqlite），並執行 install、typecheck、test 與 build，快取 pnpm 與 Electron。`pnpm release:publish` 同時設定 `NPM_CONFIG_PROVENANCE=true`（v1.0.2 的 release 工作流程已經要求 provenance 與 `id-token: write`，靜態 registry 憑證仍然負責認證）。[ADR 0001](adr/0001-ts-rest.zh.md) 把 `@ts-rest/core` 維持在 `3.53.0-rc.1` 並記錄 v2 退出路徑；contracts 測試會在釘選被改動時失敗。擁有者在 npmjs 開啟 Trusted Publishing 的步驟見 [工作區指令](cli/workspace-scripts.zh.md)。待處理的 changeset 對每個公開套件都是 minor，因此下一次發佈是 1.1.0，`changeset version` 會把該版本寫入根 `package.json`。Release action 設定 `create-github-releases: false`，發佈時不會為每個套件各開一個 GitHub Release。`pnpm release:publish` 改為自行執行 `pnpm publish --provenance`，而且在 `npm view` 看不到每個版本時讓 job 失敗：`changeset publish` 曾把 pnpm 的退出碼 0 當成成功，當時 install packument 仍未列出 1.1.0。

**v1.1.1：** 2026-10-04 週期維護。pnpm 12.9.0（12.9.0 的 `pnpm login` 在重新導向時不再轉送憑證；12.9.1 仍在 24 小時發佈年齡窗內）。Turborepo 2.11.7、pino 10.4.0、`@aws-sdk/client-s3` 與 `@aws-sdk/s3-request-presigner` 3.1146.0、`@tanstack/react-query` 5.104.1、supertest 7.3.1、`@types/node` 24.19.1。`ysk-kit doctor` 的 engines 修復提示改為引用產品自己的 `packageManager` 釘選。審計忽略維持 uuid 7（經 Expo `xcode`，GHSA-w5hq-g745-h8pq）。新增接受、兩者都沒有已修補的 npm 版本：node-forge 1.4.0（Expo CLI 程式碼簽署，GHSA-86w9-cpqp-85rv）與 braces 3.0.3（Metro 檔案對應，GHSA-vfj7-8cjw-p6xm）。overrides 維持 `deepmerge-ts` 8.0.2、`mariadb` 3.4.7（Prisma adapter 宣告 3.4.5）與 `mysql2` 3.24.5。暫緩：TypeScript 7.0.2、`@types/node` 26（engines 是 Node 24）、Prisma 8.0.0-rc.19、桌面 Vite 7.3.6 配 `@vitejs/plugin-react` 5（electron-vite 5 的 peer 是 Vite 5–7）、Expo 57.0.26 / React Native 0.86.3 / React 19.2.8（Expo SDK 58 對準的 React Native 0.88 仍是 release candidate）、`@ts-rest/core` 3.53.0-rc.1。`prom-client` 15.1.3 已標為棄用，改用 `@prometheus-io/client` 之前先維持 `/metrics` 的 registry。Compose 映像不變：MySQL 8.4（浮動 tag 目前補丁 8.4.11）、Redis 8.10.2、Jaeger 2.21.0、Prometheus v3.15.0、Grafana 13.2.3。Actions 維持目前的 commit SHA。README 與 README.zh.md 的版本格對齊已發佈的 kit 版本。`pnpm version:packages` 會把 `@ysk-kit/create-app` 的版本寫入這兩個格子，同時寫入根 `package.json`。待處理的 changeset 對每個公開套件都是 patch，因此下一次發佈是 1.1.1。

**v1.1.2：** npm 發佈只使用 Trusted Publishing。release 工作流程保留 `id-token: write` 與 provenance，不傳入靜態 npm 憑證。`actions/setup-node` 不接收 `registry-url` 或 `scope`，因此不會寫入會蓋過 OIDC 的 registry 認證行。`.github/publish-packages.mjs` 在 OIDC token 不存在時退出。發佈後的 `npm view` 核對仍然保留。產品發佈維持單一 annotated tag `vX.Y.Z`。

**v1.3.0：** 桌面 Vite 7.3.6 → 8.3.2，配 electron-vite 6.0.0-beta.8（beta；peer Vite 6–8）。web／admin 已在 Vite 8.3.2。取代 Dependabot #36。

**v1.4.0：** 流動應用 Expo 57.0.26 → 58.0.7（npm `next`；`latest` 仍是 57.0.27），連同 expo-secure-store ~58.0.2、expo-status-bar ~58.0.3、React Native 0.88.0-rc.4，以及工作區 React 19.3.0。取代 Dependabot #35。v1.3.0 已發佈桌面 Vite 8（#41／#44）。

**v1.5.0：** kit 運行時是 Node 26（Current，截至 2026-10-11 不是 LTS）。`engines.node` `>=26.0.0`、GitHub Actions `node-version: 26`、`@types/node` ^26.6.5。協調 bump 取代 Dependabot #38（只改 types）。v1.3.0 已發佈桌面 Vite 8（#41／#44）。v1.4.0 已發佈 Expo SDK 58（#42／#45）。停在 Node 24 的 dest 產品會過不了 `ysk-kit doctor` engines.

**v1.6.0：** 互動式 `create-ysk-app` 編號引導式精靈（適用於／避免何時／寫入前確認）。Flavor 輸入接受 1–6 與 slug。TTY 只用英文。`--yes`／非 TTY 沉默。Tauri／Flutter／KMP 仍延後（ADR 0002）。

**v1.6.1：** 2026-10-15 重新檢查穩定版本。electron-vite 6.0.0（`latest`；先前 beta.8）。React Native 0.88.0（`latest`；先前 rc.4）。Expo 58.0.10 仍是 `next`。pnpm 12.11.2、Vite 8.3.4、Vitest 5.0.5、OTEL 2.12.0／0.223.0、Jaeger 2.22.0、Grafana 13.2.4。暫緩：TypeScript 6.0.3、Prisma 7.10.0、`@ts-rest/core` 3.53.0-rc.1、Node 26 Current、Expo `latest` 57。

**v1.6.2：** INTERNAL／5xx 寫 structured Pino ERROR（`requestId` + `error.code`）、有限 `ysk_http_errors_total`、`ysk-kit check errors`／`check logs`、skill `error-log-review`。

**v1.6.3：** 只升穩定版的週期 bump（2026-10-18）：pnpm 12.14.0、turbo 2.11.9、React 19.3.1、Prisma 7.10.1（不是 8 RC）、BullMQ 6.3.16、Electron 44.9.0、Expo 58.0.14。Skill `i18n-localize`。AGENTS 程式工具表微調。`.nvmrc` 26。MySQL 8.4.11。暫緩：TypeScript 6.0.3、Prisma 8 RC、Electron 45 beta。

**v1.6.4：** `ysk-kit check supply`（內建目錄 2026-10-21）、`engines.node` `>=26.12.1`、php-bridge `>=8.2.35`、override `launch-editor` 2.14.2。Skill `supply-scan`。

**v1.7.2：** 只升穩定版的週期 bump（2026-12-06）。pnpm 12.26.0、Vite 8.4.1、Expo 58.1.1、Electron 45.6.1、Biome 2.6.10、Playwright 1.65.2、TanStack Query 5.108.5、Router 1.171.0、BullMQ 6.7.12、AWS SDK 3.1185.0、jose 6.3.0、nodemailer 10.6.3、Redis 8.12.1-alpine、setup-node v7.2.0、OTEL 3.1.2／0.302.0。override：undici 7.30.5、effect 3.22.6、mysql2 3.26.1、source-map-js 1.3.0。暫緩：TypeScript 7、Prisma 8 RC、pnpm 12.27.0（`next-12`）。

**v1.7.1：** 全面同步中英文手冊、CLI `--help`、agent 模板與公開套件 README 至雙後端 Rust、`defineContract` 與節省 Token 的 CLI 命令。`@aws-sdk/client-s3` 與 `@aws-sdk/s3-request-presigner` 升至 `^3.1180.0`。同步 `flavor-smoke.sh` 四個路由器並隔離 `rust-smoke` CI 快取。

**v1.7.0：** 可選 Node.js 與 Rust 2024 雙後端執行環境（`create-ysk-app --runtime node|rust`，含六角架構 `Axum 0.8` + `SQLx 0.8` + 記憶體 port；[ADR 0003](adr/0003-dual-runtime-rust.zh.md)）。倉內 `defineContract` 取代 `@ts-rest/core`（[ADR 0001](adr/0001-ts-rest.zh.md)）。補齊完整 OpenAPI 3.1 Schema、`createContractClient`／`createContractHooks` 與 `application-no-infra` 分層規則。新增節省 Token 的 CLI（`ysk-kit context`、`ysk-kit verify --agent --changed`、`add module --crud --fields --org-scoped --sqlx`、`add route`、`generate rust-contracts`）。CI 新增 `rust-smoke`。

**v1.6.15：** 只升穩定版的週期 bump（2026-11-29）。pnpm 12.23.0、Vite 8.4.0、Expo 58.1.0、Electron 45.5.0、Biome 2.6.9、Vitest 5.1.2、TanStack Query 5.108.4、BullMQ 6.7.10、AWS SDK 3.1179.0、Grafana 13.3.2、Redis 8.12.0-alpine、node-forge 1.4.4。編碼工具表：Copilot `.github/skills`（不加鏡像）。暫緩：TypeScript 7、Prisma 8 RC、pnpm 12.24.0（`next-12`）、undici 8、seroval 1.8。

**v1.6.14：** 只升穩定版的週期 bump（2026-11-22）。turbo 2.11.13、Expo 58.0.26、Vitest 5.1.1、jose 6.2.18、nodemailer 10.6.1、BullMQ 6.7.8、`@bull-board/*` 9.14.0、AWS SDK 3.1175.0、TanStack Query 5.108.2、dependency-cruiser 18.8.0、source-map-js 1.2.4。供應鏈目錄 PHP 下限 8.2.36／8.3.37／8.4.28／8.5.13，另加目錄專用 8.6.0（`updated` 2026-11-22）。php-bridge `>=8.2.36`。pnpm 維持 12.21.0。暫緩：TypeScript 7、Prisma 8 RC、pnpm 12.22.0（`next-12`）、undici 8、seroval 1.8。

**v1.6.11：** 只升穩定版的週期 bump（2026-11-15）。`engines.node` `>=26.13.1`。供應鏈目錄下限 26.13.1／24.22.3／22.23.5（`updated` 2026-11-15；保留 CVE-2026-111497）。pnpm 12.21.0、turbo 2.11.11、Expo 58.0.25、Electron 44.11.3、Vite 8.3.8、plugin-react 6.3.0、jose 6.2.17、`@bull-board/*` 9.13.1、nodemailer 10.5.0、AWS SDK 3.1169.0、BullMQ 6.7.6、Playwright 1.65.1、`@fastify/cors` 11.4.3。Compose Grafana 13.3.1。可選 OTEL `sdk-trace-*` 2.12.1。暫緩：Electron 45、Biome 2.6、TypeScript 7、Prisma 8 RC、OpenTelemetry major。AGENTS／skill 本週不改。

**v1.6.10：** `create-ysk-app --with-rust-sidecar` dest 專用 `ICryptoPort` crate（私有 stdio）。不是 flavor。ADR 0002 補篇。`@ysk-kit/crypto` `createStdioCryptoPort`。`check agent` `rust-sidecar-boundary`。

**v1.6.9：** 只升穩定版的週期 bump（2026-11-08）。pnpm 12.18.0（`latest` = `latest-12` = `next-12`）。Expo 58.0.23、Electron 44.10.2、Vite 8.3.6、jose 6.2.15、`@bull-board/*` 9.11.0、nodemailer 10.4.0、AWS SDK 3.1164.0、TanStack Query 5.107.1、BullMQ 6.7.2、Vitest 5.1.0、Playwright 1.65.0。Compose Jaeger 2.23.0、Prometheus v3.16.0、Grafana 13.3.0。Override：node-forge 1.4.3、undici 7.30.2、mariadb 3.5.5。審計忽略現只剩 glob 13 與 minimatch 10。暫緩：Electron 45、Biome 2.6、TypeScript 7、Prisma 8 RC、OpenTelemetry major。AGENTS／skill 本週不改。

**v1.6.8：** Skill `clarify-feature`：計劃批准前最多五題 kit 原生問題；答案折進日期計劃配對。路徑卡 `docs/plans/sdd-path.md`（精簡／完整）。沒有 Spec Kit CLI，也沒有 `.specify/`。

**v1.6.7：** 只升穩定版的週期 bump（2026-11-01）。`engines.node` `>=26.13.0`（供應鏈下限維持 26.12.1）。pnpm 12.16.1、Expo 58.0.22、Electron 44.10.1、React Native 0.88.1、BullMQ 6.5.3、nodemailer 10.3.1。Compose Redis 8.10.3、Grafana 13.2.5。暫緩：Electron 45、Biome 2.6、TypeScript 7、Prisma 8 RC、OpenTelemetry major。

**v1.6.6：** Skill `audit-slice`：對 git diff 或具名模組做有範圍的 Staff／安全／QA 編排。doctor + engines（不是 USB／Cypress／Jest）；死碼候選（審查期間不刪）；安全委派；只出 test-plan 標題，只有被要求才寫 Vitest。審查 ≠ 合併。

**v1.6.5：** 只升穩定版的週期 bump（2026-10-25）：pnpm 12.15.0、turbo 2.11.10、BullMQ 6.4.2、nodemailer 10.2.1、Electron 44.9.3、Expo 58.0.19、Vite 8.3.5。Skill `upgrade-kit`。AGENTS Claude／Cursor Cloud／現況微調。MySQL 8.4.13。Prometheus v3.15.1。Override：body-parser 2.4.0、undici 7.30.1、fast-uri 3.1.9／4.2.3。忽略 Expo CLI 的 zod 3（GHSA-mrhx-c7xc-m3w5）。暫緩：Electron 45.0.0（已是穩定版；major）、TypeScript 6.0.3、Prisma 8 RC。
