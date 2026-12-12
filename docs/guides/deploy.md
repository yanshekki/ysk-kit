# Deploy

Language: [中文](deploy.zh.md) · English

## Docker Compose (local and single host)

`docker-compose.yml` in this repository:

| Service | Image | Ports |
|---|---|---|
| mysql | `mysql:8.4.13` | 3306 |
| redis | `redis:8.12.1-alpine` | 6379 |
| jaeger | `jaegertracing/jaeger:2.23.0` | 16686 UI, 4318 OTLP HTTP |
| prometheus | `prom/prometheus:v3.16.0` | 9090 |
| grafana | `grafana/grafana:13.3.2` | 3000 (`admin` / `admin`) |

Start only what you need. `docker compose up -d mysql` is enough for the API. Redis is required for multi-process Socket.IO, durable BullMQ, and a shared IP rate-limit window. Without `REDIS_URL` the rate limit is in-memory per API process. Jaeger / Prometheus / Grafana are opt-in UIs. Grafana dashboard `ysk-api` (`deploy/grafana/dashboards/ysk-api.json`) includes 5xx rate and errors by envelope `code` once Prometheus scrapes `GET /metrics`.

Generated products with `--db postgresql` get `postgres:18-alpine`. `--db sqlite` does not start a database container. `static-web3` writes a comment Compose file.

## Process model

Two Node processes in production:

| Process | Entry | Env |
|---|---|---|
| API | `apps/api/dist/main.js` | `RUN_WORKERS=0` |
| Worker | `apps/api/dist/worker.js` | consumes BullMQ / memory queue |

```bash
pnpm --filter @ysk-kit/api build
pm2 start ecosystem.config.cjs
```

`ecosystem.config.cjs` loads `.env` with `node --env-file=.env`. API `instances` stays `1` unless `REDIS_URL` is set (Socket.IO Redis adapter). Raise forks only with Redis. The file sets `NODE_ENV=production` and does **not** set `API_HOST`.

### Listen address (`API_HOST`)

Empty `API_HOST` binds `0.0.0.0` in every `NODE_ENV`, including PM2 production. Existing nginx-on-another-host, container, and LAN connections to port 3001 keep working after upgrade. Compose does not run the API process.

| Deploy | Set |
|---|---|
| PM2, Docker published port, reverse proxy on another machine | leave `API_HOST` empty, or `API_HOST=0.0.0.0` in `.env` |
| Same-machine reverse proxy only | `API_HOST=127.0.0.1` in `.env` |

Do not put `API_HOST` in `ecosystem.config.cjs` `env`; Node `--env-file=.env` would lose to a PM2-set value.

Development may set `RUN_WORKERS=1` so the API process also runs workers.

On `--runtime rust` products ([ADR 0003](../adr/0003-dual-runtime-rust.md)), build the native release binary with `cargo build --release -p ysk-api` and run `./target/release/ysk-api` with the same `.env` variables (`API_PORT`, `DATABASE_URL`, `JWT_SECRET`).

## Adapter switches

| Variable | Effect |
|---|---|
| `HTTP_ADAPTER=fastify` | Same contracts on Fastify 5 |
| `REDIS_URL` | BullMQ + Socket.IO Redis adapter + worker emitter |
| `SMTP_URL` | Real mail instead of log adapter |
| `S3_*` | S3-compatible storage instead of local files |
| `STRIPE_SECRET_KEY` + `STRIPE_PRICE_PRO` | Stripe Checkout instead of log billing |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces |
| `RPC_HTTP_URL` + `RPC_API_KEY` | Multi-chain JSON-RPC / REST / WSS gateway via `@ysk-kit/rpc` |

## Deploying on `ysk-server`

`ysk-server` hosts YSK Kit products natively (isolated `ysks_*` Unix user, systemd unit or PM2, Nginx vhost + Let's Encrypt TLS, MariaDB/PostgreSQL, Redis, and proactive Telegram/Webhook alerting). When your product also interacts with L1 blockchains (`trading`, `static-web3`, or `ysk-kit add rpc`), provision a co-located or dedicated `ysk-server` node with `--profile rpc` and `validators rpc-publish`, then point `RPC_HTTP_URL`, `RPC_WS_URL`, and `RPC_API_KEY` at that gateway — see [Blockchain RPC Gateway](../recipes/blockchain-rpc.md).

Environment catalogue: [env](../cli/env.md).
