# 安全

Language: [English](SECURITY.md) · 中文

YSK Kit 的漏洞請寄到 [email@ysk.hk](mailto:email@ysk.hk)。請附上套件、版本與重現步驟。未修復的漏洞不要開公開 GitHub issue。

## 支援版本

| 版本 | 狀態 |
|---|---|
| 1.7.x | 支援 |
| < 1.7.0 | 不再支援 |

## 生產環境

- `NODE_ENV=production`
- `JWT_SECRET` 至少 32 個字元，而且不可以是 `change-me-in-dev-only`
- 電話 OTP 需要 `TWILIO_*`；欄位加密需要 `CRYPTO_MASTER_KEY`
- 只有刻意播種時才設 `ALLOW_SEED=1`

IP 速率限制在單一行程內是記憶體。設了 `REDIS_URL` 之後，多個 API 行程共用同一個 Redis 固定視窗。`/health`、`/ready`、`/metrics` 不計入。生產環境拒絕 `RATE_LIMIT_MAX=0`。只有 `TRUST_PROXY=1` 先會信任 `X-Forwarded-For`。生產環境 `GET /metrics` 需要 `Authorization: Bearer $METRICS_TOKEN`。

Web 同 admin 繼續把 access token 放喺 `localStorage`（`createWebStorageTokenStore`）。XSS 可以讀到。唔會做 cookie httpOnly 遷移，以免現有 web／admin 用戶被登出；請收緊 CSP，把 XSS 當成工作階段失竊。

Compose 嘅 MySQL（`ysk`／`ysk`）同 Grafana（`admin`／`admin`）係本機開發預設，唔好用喺生產。本套件唔係已部署產品。

`GET /v1/users` 需要 `user.list` 權限（OPS 同 ADMIN）。新註冊 USER 不能列目錄。電話 OTP 註冊保留；request／verify 路徑喺每電話冷卻之外再加較緊嘅每 IP 上限。設 `OTP_AUTO_CREATE=0` 則只驗證已有電話帳號。

JWT 用戶仍可自助管理所屬組織、通知、裝置與 API 金鑰（`org.manage`、`notification.read`、`device.manage`、`apikey.manage`）。只有 `llm.use` 或 `file.upload` 的 API 金鑰不能呼叫這些路徑。重複註冊仍回 HTTP 409 `CONFLICT`，訊息改為通用衝突字句。

空白 `API_HOST` 在任何 `NODE_ENV`（包括 PM2 的 `NODE_ENV=production`）均綁 `0.0.0.0`，既有反向代理、容器與其他主機仍可連埠 3001。只聽本機則設 `API_HOST=127.0.0.1`。裝置推播 token 仍以明文保存，以便 FCM／Expo 發送。Compose Redis 不設 `requirepass`（僅本機）。`/docs` 與 `/openapi.json` 維持公開信封例外。RPC 仍准許文件所列的 `http`／`localhost` 與 `/k/<apiKey>` 路徑模式。帶組織範圍的建立仍由客戶端提供 `organizationId`，並檢查成員資格。`GET /v1/me` 仍只要求已認證，JWT 與既有 API 金鑰客戶端可辨識權杖。

從 npm 安裝的 `create-ysk-app` 會把 Git tag 解成 commit SHA，下載該 commit 的壓縮檔，再核對解壓後的 `package.json` 名稱與版本。

## 供應鏈

GitHub Actions 釘在 commit SHA。`.github/workflows/release.yml` 發佈 npm 時只使用 npm Trusted Publishing（OIDC），並要求 provenance。工作流程不傳入靜態 npm 憑證。`pnpm ysk-kit check supply` 會對照內建安全目錄盤點 Node、PHP、Rust 工具鏈、lockfile 與 Actions SHA 釘選，而產生的 Rust 工作區亦強制設定 `unsafe_code = "forbid"`。Dependabot 每週為 npm、Actions 與 Docker 開更新 PR。
