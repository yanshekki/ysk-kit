# `create-ysk-app`

Language: [English](create-ysk-app.md) · 中文

從本 kit 產生一個產品。套件：`@ysk-kit/create-app`。

```text
pnpm --filter @ysk-kit/create-app start <name> [options]
pnpm create @ysk-kit/app <name> [options]
npm create @ysk-kit/app <name> [options]
```

npm 上沒有無 scope 的 `create-ysk-app` 套件。發佈的套件是 `@ysk-kit/create-app`；bin 名稱是 `create-ysk-app`。

在 kit checkout 內，CLI 複製這棵樹。從 npm 安裝時，會把 tag `v{version}` 解成 commit SHA，下載該 commit 的壓縮檔，再核對解壓後的 `package.json` 名稱與版本。

在非 TTY 缺少 `<name>` 會列印 `--help` 並以狀態 1 結束。未知 `--flavor` 丟出 `not in this phase`。

## 互動

在 TTY 下，未傳的選項會以編號引導式精靈提問（TTY 文案只用英文）：

1. 產品名稱。
2. 產品形態 — flavor `1`–`6` **或** slug（`saas`、`desktop`、`gateway`、`php-bridge`、`trading`、`static-web3`），每項附適用於／避免何時／權衡。
3. 後端與客戶端語言說明，並在帶 API 的 flavor（`saas`、`desktop`、`gateway`、`trading`）提問 **Backend runtime**（`1`–`2` 或 `node` \| `rust`，預設 `node`）：`node` 產生 Express 5／Fastify 5 + Prisma 7；`rust` 產生 Rust 2024 `crates/*`（`Axum 0.8` + `SQLx 0.8` + Tokio；[ADR 0003](../adr/0003-dual-runtime-rust.zh.md)）。`php-bridge` 用於 OpenAPI + PHP／TS 客戶端；Tauri／Flutter／KMP 維持延後（[ADR 0002](../adr/0002-polyglot-clients.zh.md)）。
4. 可選 Rust sidecar — 只在 Node API flavor（`--runtime node` 配 `saas`、`desktop`、`gateway`、`trading`）問 yes／no。預設 **no**。空白 Enter 是 no。`--runtime rust`、`php-bridge` 與 `static-web3` 跳過。
5. 能力深度 — `thin` \| `full`（編號或 slug）。`php-bridge` 與 `static-web3` 跳過。
6. 資料庫 — `mysql` \| `postgresql` \| `sqlite`（編號或 slug）。同樣 flavor 跳過。
7. 表面（只限 saas）— admin 與 mobile yes／no，並說明後果（`--no-admin`／`--no-mobile`）。
8. 確認摘要（含 `Runtime: node|rust|n/a` 與 `Rust sidecar: yes|no|n/a`）。Proceed `no` **不寫檔**就退出。Proceed 空白 Enter 是 yes。

空輸入保留已記錄的預設。命令列已有的旗標不會再問；語言說明仍會出現。TTY 字串只用英文。

`--yes` / `-y` 略過提問（包括確認），使用預設值加上已傳的旗標。CI 與 pipe 是非 TTY，永不提問。

`php-bridge` 與 `static-web3` 不問 preset、資料庫或 Rust sidecar。只有 `saas` 會問 admin 與 mobile。帶 API 的 flavor 會問 sidecar，除非命令列已傳 `--with-rust-sidecar`。

## 選項

| 旗標 | 值 | 預設 | 說明 |
|---|---|---|---|
| `--preset` | `thin` \| `full` | `thin` | thin 複製後剝走 llm、billing、organizations、devices。full 保留完整示範。`php-bridge` 與 `static-web3` 忽略此旗標。 |
| `--db` | `mysql` \| `postgresql` \| `sqlite` | `mysql` | 改寫 Prisma `provider`、`create-prisma.ts` 的 driver adapter、`DATABASE_URL` 與 Compose。SQLite 會去掉 `@db.*` 原生型別。 |
| `--flavor` | `saas` \| `desktop` \| `gateway` \| `php-bridge` \| `trading` \| `static-web3` | `saas` | 決定複製哪些 app。 |
| `--runtime` | `node` \| `rust` | `node` | 在帶 API 的 flavor（`saas`、`desktop`、`gateway`、`trading`）選擇 Node.js（`apps/api`）或 Rust 2024（`crates/*`：`Axum 0.8` + `SQLx 0.8` + 記憶體 Port；[ADR 0003](../adr/0003-dual-runtime-rust.zh.md)）。 |
| `--no-admin` | 旗標 | 包含 admin | 略過 `apps/admin`。flavor 本身已不含 admin 時忽略。gateway 一律包含 admin。 |
| `--no-mobile` | 旗標 | 包含 mobile | 略過 `apps/mobile`。flavor 本身已不含 mobile 時忽略。 |
| `--with-rust-sidecar` | 旗標 | 關閉 | 在帶 API 的 flavor 複製 dest 專用 `crates/ysk-sidecar` + `rust-crypto-adapter.ts`。`php-bridge` 與 `static-web3` 忽略。不是 flavor。不是 `pnpm worker`。食譜：[Rust sidecar](../recipes/rust-sidecar.zh.md)。 |
| `--yes` / `-y` | 旗標 | 關閉 | 不提問。使用預設值與其他已傳旗標。除非同時傳 sidecar 旗標，否則 sidecar 維持關閉。 |

複製會略過 `node_modules`、`dist`、`.git`、`.turbo`、`coverage`、`.expo`、`.DS_Store`、`generated`、kit 根目錄的 `examples/` 教程、`.runs`、`.cursor`、`.grok`、編輯器目錄、`.env.example` 以外的任何 `.env*` 檔，以及 `tooling/` 底下的 kit 編寫測試（`*.test.ts` / `*.test.tsx`）。`tooling/examples` 與 `tooling/create-ysk-app` 會保留。複製之後，略過的 app（mobile、admin 等）會從 dest `pnpm-lock.yaml` 的 importers 刪走，令 `pnpm install` 在 frozen lockfile 下能跑。工作區 flavor 再從 `tooling/ysk-cli/templates/agent/` 寫入 agent skill 包裝到 `.agents/skills/`、`.claude/skills/`、`.cursor/skills/`、`.grok/skills/`，以及範圍限定的 `.cursor/rules/*.mdc`，並在那些 app 存在時寫入巢狀 `AGENTS.md`。複製後的 `.gitignore` 會忽略 `.env` 與 `.env.*`（保留 `.env.example`）、sqlite `*.db`（包括 `apps/api/dev.db`）、`.cursor/`、`.claude/`、`.grok/` 底下的編輯器快取（已提交的規則／skill 樹會取消忽略）、已產生的 Prisma、`node_modules`、編譯產物、Playwright 報告、`.runs/`、`crates/**/target/`，以及根目錄 `plan.md`。

## Flavor

| Flavor | Apps | 附加檔 | Preset |
|---|---|---|---|
| `saas` | api、web、admin、mobile（旗標可去掉 admin/mobile） | — | 套用 |
| `desktop` | api、desktop | — | 套用 |
| `gateway` | api、admin | `GATEWAY.md` + `.zh.md` | 套用 |
| `php-bridge` | 沒有（OpenAPI + `ts/` + `php/` 客戶端） | 雙語 README | 忽略 |
| `trading` | api、web | `TRADING.md` + `.zh.md` | 套用 |
| `static-web3` | web | `WEB3.md` + `.zh.md` | 忽略 |

詳情：[flavors 指南](../guides/flavors.zh.md)。`php-bridge` 逐步說明：[PHP OpenAPI 客戶端](../recipes/php-openapi-client.zh.md)。可選 dest crate：[Rust sidecar](../recipes/rust-sidecar.zh.md)。

## Thin preset

複製之後，thin 會移除 llm、billing、organizations 與 device（push）模組、Prisma model、路由、web 畫面，以及可選 SDK resource 測試。身分、檔案、通知、工作、郵件、API 金鑰、加密與即時通訊保留。還原：

```bash
pnpm ysk-kit add llm
pnpm ysk-kit add team
pnpm ysk-kit add billing    # 在 team 之後
pnpm ysk-kit add push
```

複製過來的 `docs/openapi.yaml` 仍描述完整 kit，直到你在產品內執行 `pnpm gen:openapi`。

## 產生之後

CLI 會列印下一步。典型 Node flavor（`--runtime node`，預設）：

```bash
cd <name>
pnpm install
cp .env.example .env
docker compose up -d mysql    # sqlite 可略過
pnpm db:generate && pnpm db:migrate && pnpm db:seed
pnpm ysk-kit add module <kebab> --prisma --web
pnpm gen:openapi
pnpm dev
```

典型 Rust 後端 flavor（`--runtime rust`）：

```bash
cd <name>
pnpm install
cp .env.example .env
docker compose up -d mysql    # sqlite 可略過
cargo test --workspace
pnpm ysk-kit add module <kebab> --crud --sqlx --web
cargo run -p ysk-api
```

產生出來的產品獲得 `.ysk-kit.json`、`README.md` 與 `README.zh.md`。種子帳戶：`admin@ysk.hk` / `ysk-admin-dev`。以 `pnpm ysk-kit upgrade` 更新 kit 護欄（[指南](../guides/upgrade.zh.md)）。
