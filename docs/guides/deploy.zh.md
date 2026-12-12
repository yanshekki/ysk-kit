# 部署

Language: [English](deploy.md) · 中文

## Docker Compose（本機與單機）

本倉的 `docker-compose.yml`：

| 服務 | 映像 | 埠 |
|---|---|---|
| mysql | `mysql:8.4.13` | 3306 |
| redis | `redis:8.12.1-alpine` | 6379 |
| jaeger | `jaegertracing/jaeger:2.23.0` | 16686 UI、4318 OTLP HTTP |
| prometheus | `prom/prometheus:v3.16.0` | 9090 |
| grafana | `grafana/grafana:13.3.2` | 3000（`admin` / `admin`） |

只啟動你需要的服務。API 只需 `docker compose up -d mysql`。多行程 Socket.IO、持久 BullMQ，以及共用的 IP 速率視窗需要 Redis。未設 `REDIS_URL` 時，速率限制是每個 API 行程自己的記憶體。Jaeger／Prometheus／Grafana 是可選介面。Grafana dashboard `ysk-api`（`deploy/grafana/dashboards/ysk-api.json`）在 Prometheus 刮取 `GET /metrics` 後顯示 5xx 速率與按 envelope `code` 的錯誤。

`--db postgresql` 產生的產品會用 `postgres:18-alpine`。`--db sqlite` 不啟動資料庫容器。`static-web3` 寫出註解式 Compose 檔。

## 行程模型

生產環境兩個 Node 行程：

| 行程 | 入口 | 環境 |
|---|---|---|
| API | `apps/api/dist/main.js` | `RUN_WORKERS=0` |
| Worker | `apps/api/dist/worker.js` | 消費 BullMQ／記憶體佇列 |

```bash
pnpm --filter @ysk-kit/api build
pm2 start ecosystem.config.cjs
```

`ecosystem.config.cjs` 以 `node --env-file=.env` 載入 `.env`。未設 `REDIS_URL` 時，API `instances` 維持 `1`（Socket.IO Redis adapter）。只在有 Redis 時增加 fork。該檔會設 `NODE_ENV=production`，**不會**設 `API_HOST`。

### 監聽位址（`API_HOST`）

空白 `API_HOST` 在任何 `NODE_ENV`（包括 PM2 生產）均綁 `0.0.0.0`。升級後，另一部主機上的 nginx、容器與區網仍可連埠 3001。Compose 不負責跑 API 行程。

| 部署 | 設定 |
|---|---|
| PM2、Docker 對外埠、另一部機器上的反向代理 | `API_HOST` 留空，或在 `.env` 設 `API_HOST=0.0.0.0` |
| 只准本機反向代理 | 在 `.env` 設 `API_HOST=127.0.0.1` |

不要在 `ecosystem.config.cjs` 的 `env` 寫 `API_HOST`；PM2 已設的值會蓋過 `node --env-file=.env`。

開發環境可設 `RUN_WORKERS=1`，讓 API 行程同時跑 worker。

在 `--runtime rust` 產品（[ADR 0003](../adr/0003-dual-runtime-rust.zh.md)）中，以 `cargo build --release -p ysk-api` 編譯原生執行檔，並以同一組 `.env` 環境變數（`API_PORT`、`DATABASE_URL`、`JWT_SECRET`）執行 `./target/release/ysk-api`。

## Adapter 開關

| 變數 | 作用 |
|---|---|
| `HTTP_ADAPTER=fastify` | 同一套合約跑在 Fastify 5 |
| `REDIS_URL` | BullMQ + Socket.IO Redis adapter + worker emitter |
| `SMTP_URL` | 真實郵件，取代日誌 adapter |
| `S3_*` | S3 相容儲存，取代本地檔案 |
| `STRIPE_SECRET_KEY` + `STRIPE_PRICE_PRO` | Stripe Checkout，取代日誌 billing |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Traces |
| `RPC_HTTP_URL` + `RPC_API_KEY` | 經 `@ysk-kit/rpc` 連接多鏈 JSON-RPC／REST／WSS Gateway |

## 部署至 `ysk-server`

`ysk-server` 原生支援託管 YSK Kit 產品（獨立 `ysks_*` Linux 帳戶、systemd 或 PM2、Nginx 反向代理 + Let's Encrypt TLS、MariaDB／PostgreSQL、Redis 及主動式 Telegram／Webhook 告警）。若產品需要讀寫 L1 區塊鏈（`trading`、`static-web3` 或 `ysk-kit add rpc`），可在同機或專屬 `ysk-server` 節點以 `--profile rpc` 與 `validators rpc-publish` 開通多鏈 RPC Gateway，再將 `RPC_HTTP_URL`、`RPC_WS_URL` 與 `RPC_API_KEY` 指向該網關——詳見 [區塊鏈 RPC Gateway 對接](../recipes/blockchain-rpc.zh.md)。

環境變數目錄：[env](../cli/env.zh.md).
