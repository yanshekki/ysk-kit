# ADR 0003：可自由選擇 Node.js 或 Rust 作為後端開發執行環境

語言：中文 · [English](0003-dual-runtime-rust.md)

- 狀態：已接受
- 日期：2026-12-05

## 背景

[ADR 0002](0002-polyglot-clients.zh.md) 確立了「OpenAPI 3.1 加上 `{ ok, data }` / `{ ok, error }` Envelope」作為唯一 HTTP 邊界，並於初期將 Rust 限制在 `--with-rust-sidecar`（透過 stdio 實作 `ICryptoPort`），以避免同一倉庫同時維護兩套業務規則。

然而需要高吞吐、極低記憶體佔用或偏好系統級型別安全的團隊，亦希望能直接選用 **Rust** 進行主後端開發，同時完整保留 YSK Kit 的 Contract-First 契約、`@ysk-kit/sdk` 前端呼叫層、六角架構守門與一鍵切片產生器。

## 決策

在具備 API 的 flavor（`saas`、`desktop`、`gateway`、`trading`）建立新產品時，開放透過 `create-ysk-app`（`--runtime node | rust` 旗標與 TTY 互動式選單）**二選一**：

1. **單一產品互斥後端**：`--runtime node`（預設）保留 `apps/api`（Express 5 / Fastify 5 + Prisma 7）；`--runtime rust` 不複製 `apps/api`，改為產生 **Rust 2024 Edition** 六角架構 Cargo Workspace（`crates/{contracts,domain,application,infra,api}`，設定 `unsafe_code = "forbid"`）。同一產品絕不同時維護兩套公開 API。
2. **單一契約同步**：`@ysk-kit/contracts` 維持為傳輸契約與 OpenAPI 3.1 的唯一來源。`pnpm ysk-kit generate rust-contracts`（以及 `pnpm ysk-kit add module`）會將產品 DTO 與 `as const` 常數同步編譯至 `crates/contracts/src/generated.rs`。
3. **編譯期六角分層守門**：`ysk-domain` 僅依賴 `ysk-contracts`；`ysk-application` 僅依賴 `ysk-domain` 與 `ysk-contracts`；`ysk-infra` 實作各 Port（單元測試使用零外部服務的 `Memory*` 轉接器，持久化使用支援 MySQL / PostgreSQL / SQLite 的 `SQLx 0.8`）；`ysk-api` 以 `Axum 0.8` + `Tower` 掛載路由。`ysk-kit verify` 與 `check agent` 同步檢查 Cargo 分層邊界。
4. **前端完全無感切換**：Rust `Axum` 提供完全一致的 `/health`、`/ready`、`/openapi.json`、`/docs`（Scalar）、`/metrics` 與 `/v1/*` Envelope，因此 `apps/web`、`apps/admin`、`apps/mobile`、`apps/desktop` 與 `@ysk-kit/sdk` 無須修改任何程式碼。

## 後果

- 選用 Rust 時 `.ysk-kit.json` 會記錄 `"runtime": "rust"`；`ysk-kit upgrade`、`add module`、`context`、`verify`、`check agent/errors/supply` 與 `doctor` 皆自動識別並對應處理。
- 選用預設 Node 的產品與預設 CI 維持輕快，無須安裝 `rustc`。
