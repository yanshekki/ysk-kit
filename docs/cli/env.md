# Environment variables

Language: [中文](env.zh.md) · English

Aligned with `.env.example`. Copy to `.env` for local runs. Never commit secrets. Empty values mean “adapter off / log adapter / skip”.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` / `production`. Production seed requires `ALLOW_SEED=1`. Production OTP requires `TWILIO_*`. Production crypto requires `CRYPTO_MASTER_KEY`. Production `JWT_SECRET` must be at least 32 characters and must not be `change-me-in-dev-only`. |
| `API_PORT` | HTTP listen port (default 3001). |
| `API_HOST` | Listen address. Empty → `0.0.0.0` in development (Docker/LAN) and `127.0.0.1` in production. Set `0.0.0.0` when a production container must accept non-loopback traffic. |
| `OTP_AUTO_CREATE` | Phone OTP verify auto-creates a USER when the phone is new. Default on. Set `0` or `false` to require an existing account. |
| `API_PUBLIC_URL` | Absolute API URL for clients and OpenAPI. |
| `WEB_PUBLIC_URL` | Web origin; password-reset and invite links. |
| `ADMIN_PUBLIC_URL` | Admin origin. |
| `DATABASE_URL` | Prisma connection string (or SQLx connection string on `--runtime rust` products). |
| `JWT_SECRET` | Access-token HMAC secret. At least 8 characters in development. Production requires 32 or more and rejects `change-me-in-dev-only`. |
| `JWT_ACCESS_TTL` | Access-token lifetime (default `15m`). |
| `OTP_TTL_SECONDS` | Phone/admin OTP lifetime (default 300). |
| `REDIS_URL` | BullMQ, Socket.IO Redis adapter, and a shared IP rate-limit window. Empty → in-memory queue, in-process realtime, and a per-process rate limit. |
| `SMTP_URL` | Nodemailer transport. Empty → log mail adapter. |
| `MAIL_FROM` | From address (default `ysk-kit@localhost`). |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION` | S3-compatible storage. Incomplete set → local files. |
| `RUN_WORKERS` | `1` starts workers inside the API process. PM2 API sets `0`. |
| `LLM_BASE_URL` | OpenAI-compatible base (default `https://api.x.ai/v1`). |
| `LLM_API_KEY` / `XAI_API_KEY` | LLM secret. Missing outside production → fake `pong` model. Missing in production → 503. |
| `LLM_MODEL` | Default `grok-4.7`. |
| `LLM_SYSTEM_PROMPT` | Server-owned system prompt prepended to `/v1/llm/complete` and `/v1/llm/stream`. Empty → kit default. Clients cannot send `role=system`. |
| `LLM_QUOTA_MAX` | Completed LLM requests per user per window. `0` disables in development/test only. Production boot rejects `0`. Default 60. |
| `LLM_QUOTA_WINDOW_MS` | LLM quota window (default 3600000). |
| `HTTP_ADAPTER` | `express` (default) or `fastify`. |
| `CRYPTO_MASTER_KEY` | 64 hex chars for AES-256-GCM. |
| `CRYPTO_ADAPTER` | Optional `rust` on Node API flavors scaffolded with `--with-rust-sidecar` (after `cargo build --release` in `crates/ysk-sidecar`); omit for default Node `@ysk-kit/crypto`. |
| `RPC_HTTP_URL`, `RPC_WS_URL`, `RPC_API_KEY` | Optional multi-chain JSON-RPC 2.0 / REST / WSS gateway endpoint and `yskrpc_…` API key for `@ysk-kit/rpc` (`createRpcClientFromEnv`, plus optional `RPC_FALLBACK_URLS` and chain-scoped `RPC_<CHAIN>_HTTP_URL` / `RPC_<CHAIN>_API_KEY`). Empty → unconfigured guard. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | SMS OTP. All three required in production. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces. Empty → OTel traces off. Jaeger OTLP HTTP is `http://localhost:4318`. |
| `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` | Metrics. Do not reuse the traces URL for Jaeger (traces only). |
| `OTEL_SERVICE_NAME` | Override; API defaults `ysk-api`, worker `ysk-worker`. |
| `LOG_LEVEL` | Optional Pino level (`fatal` / `error` / `warn` / `info` / `debug` / `trace`). Empty → production `info`, otherwise `debug`. |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO` | Enable Stripe Checkout. Log billing adapter is the default without them. |
| `STRIPE_WEBHOOK_SECRET` | `POST /v1/billing/webhook`. Missing → 404. |
| `RATE_LIMIT_MAX` | Requests per window per IP. `0` disables in development/test only. Production boot rejects `0`. Default 300. Skips `/health` `/ready` `/metrics`. In-memory per process unless `REDIS_URL` is set, in which case the window is a Redis fixed window shared by every API process. OTP paths (`/v1/auth/otp/*`, admin OTP) also have a tighter per-IP cap of 10. |
| `RATE_LIMIT_WINDOW_MS` | Window (default 60000). |
| `TRUST_PROXY` | `1` or `true` to take the first `X-Forwarded-For` hop as the client IP. Default off (spoofed XFF is ignored). Set only behind a trusted reverse proxy. |
| `METRICS_TOKEN` | Bearer token for `GET /metrics` when `NODE_ENV=production`. Development leaves `/metrics` open for local Prometheus. |
| `EXPO_ACCESS_TOKEN` | Expo Push API. |
| `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | FCM HTTP v1 for non-Expo tokens. Incomplete set → log adapter. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Seed admin (defaults `admin@ysk.hk` / `ysk-admin-dev`). |
| `SEED_USER_EMAIL`, `SEED_USER_PASSWORD` | Seed user (defaults `user@ysk.hk` / `ysk-user-dev`). |
| `ALLOW_SEED` | Production seed gate. Set `1` to allow. |

`YSK_ROOT` is a process env for the `ysk-kit` CLI, not an application secret.

`pnpm ysk-kit doctor` reads `.env` (process env overrides the file). It errors when an API product is missing `DATABASE_URL` or `JWT_SECRET`, and when production still uses an example secret. A development `JWT_SECRET` that matches the example, or is shorter than 32 characters, is a warning. See [ysk-kit doctor](ysk-kit.md#ysk-kit-doctor).
