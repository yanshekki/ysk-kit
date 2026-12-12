# YSK Kit

Contract-first full-stack platform for new products: shared contracts, hexagonal API (**Node.js** or **Rust**), and optional web, admin, mobile, and desktop clients.

Language: [中文](README.zh.md) · English

| | |
|---|---|
| **Company** | [YSK Limited](https://ysk.hk/) |
| **Website** | [https://ysk.hk/](https://ysk.hk/) |
| **Product** | [https://ysk.hk/products/ysk-kit](https://ysk.hk/products/ysk-kit) |
| **Contact** | [email@ysk.hk](mailto:email@ysk.hk) |
| **Version** | 1.8.0 |
| **License** | MIT |

## Overview

This repository is the living `saas` flavor (Node.js runtime). Product domains stay out of the kit.

## Features

Identity, files, notifications, jobs, mail, API keys, crypto, and realtime are already wired. Restore optional capabilities with `pnpm ysk-kit add llm|team|billing|push`. Ten finished product systems (fields, rules, screenshots) live in [examples/](examples/README.md). Apply one with `pnpm --filter @ysk-kit/examples start apply <slug> --yes`.

## Requirements

Requires **Node 26** (Current) and **pnpm 12** (plus **Rust 1.85+** / 2024 edition when scaffolding `--runtime rust` or `--with-rust-sidecar`). Agent law: [AGENTS.md](./AGENTS.md).

## Quick start

From npm (`npm create @ysk-kit/app` or `pnpm create @ysk-kit/app`; there is no unscoped `create-ysk-app` package):

```bash
# Node.js backend (default: Express 5 / Fastify 5 + Prisma 7)
pnpm create @ysk-kit/app my-product --preset thin --db mysql --flavor saas --runtime node

# or Rust backend (Rust 2024: Axum 0.8 + SQLx 0.8 + Tokio)
pnpm create @ysk-kit/app my-product --preset thin --db mysql --flavor saas --runtime rust
```

From this checkout:

```bash
pnpm --filter @ysk-kit/create-app start my-product --preset thin --db mysql --flavor saas --runtime node
```

Then (Node.js runtime):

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

Or on the Rust runtime (`--runtime rust`):

```bash
cd my-product
pnpm install
cp .env.example .env
docker compose up -d mysql
cargo test --workspace
pnpm ysk-kit add module appointment --crud --fields "title:string,amount:int" --sqlx --web
cargo run -p ysk-api
```

Default preset is **thin**: a copy of this tree with llm, billing, organizations, and push devices removed. `--preset full` keeps the living demonstration.

## Run this repository

```bash
pnpm install
cp .env.example .env
docker compose up -d mysql
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| Surface | URL |
|---|---|
| API | http://localhost:3001 (`HTTP_ADAPTER=fastify` optional) |
| Web | http://localhost:5173 |
| Admin | http://localhost:5174 |
| OpenAPI UI | http://localhost:3001/docs (`GET /openapi.json`) |

After seed, sign in with the development accounts listed in `.env.example`. If ports 3001, 5173, or 5174 are already in use, change `API_PORT` and the matching `*_PUBLIC_URL` values in `.env`.

Optional traces: `docker compose up -d jaeger`, set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`, UI http://localhost:16686. Optional metrics UI: `docker compose up -d prometheus grafana` — Prometheus http://localhost:9090, Grafana http://localhost:3000.

PostgreSQL or SQLite: `create-ysk-app --db postgresql|sqlite` rewrites the Prisma provider for a new product. In this repo, change `datasource.provider` and `DATABASE_URL` yourself.

## Commands

| Command | Purpose |
|---|---|
| `pnpm ysk-kit context [--module <name>] [--json]` | Compact deterministic architecture, DTO, route, and port map (~1 KB) |
| `pnpm ysk-kit verify [--agent] [--changed]` | Run layers, typecheck, test, OpenAPI, and guardrails with compressed output |
| `pnpm ysk-kit add module <name> --prisma --web [--crud --fields <spec> --org-scoped --sqlx]` | Hexagonal HTTP slice (Node Prisma or Rust SQLx) |
| `pnpm ysk-kit add route <module> <action> [--method POST] [--path /v1/...]` | Surgical single-endpoint wiring across contract, service, handler, and SDK |
| `pnpm ysk-kit add <capability>` | Merge a catalogued capability |
| `pnpm ysk-kit generate openapi` / `generate rust-contracts` | Write full OpenAPI 3.1 `docs/openapi.yaml` or Rust `serde` contract types |
| `pnpm ysk-kit upgrade` | Refresh allowlisted kit guardrails |
| `pnpm ysk-kit plan <slug>` | Write a lean English plan (`--full` / `--zh` optional) |
| `pnpm ysk-kit plan --check <file>` | Fail if a required heading is missing |
| `pnpm ysk-kit check agent` | Flag TypeScript enum, client Prisma, raw fetch, pointer/skill drift, docs-budget, and Rust layer boundaries |
| `pnpm ysk-kit check docs-budget` | Flag long Unreleased cells, forbidden CHANGELOG phrases, oversized lean plans, git-added QA PNGs |
| `pnpm ysk-kit check errors` | Flag plain `Error` in `application/`, API `console.log`, `process.env` logs, and Rust handler `.unwrap()` |
| `pnpm ysk-kit check logs --file <jsonl>` | Validate captured Pino JSON (secrets, ERROR `requestId`) |
| `pnpm ysk-kit check supply [--json] [--repo-only] [--online]` | Inventory Node, PHP, Rust, lockfile, and Actions pins vs a vendored catalog |
| `pnpm create @ysk-kit/app <name> [--runtime node\|rust]` / `npm create @ysk-kit/app <name>` | Scaffold a Node.js or Rust product from npm |
| `pnpm --filter @ysk-kit/create-app start <name> [--runtime node\|rust]` | Scaffold a Node.js or Rust product from this checkout |

Full tables: [CLI](docs/cli/index.md), [workspace scripts](docs/cli/workspace-scripts.md), [environment](docs/cli/env.md).

## Flavors

| Flavor | What you get |
|---|---|
| `saas` | API (`--runtime node\|rust`) + web + admin + optional mobile |
| `desktop` | API (`--runtime node\|rust`) + Electron |
| `gateway` | API (`--runtime node\|rust`) + admin (machine API keys) |
| `php-bridge` | OpenAPI + TypeScript/PHP clients, no Node apps |
| `trading` | API (`--runtime node\|rust`) + web + worker |
| `static-web3` | Vite web only |

Details: [flavors](docs/guides/flavors.md) and [ADR 0003](docs/adr/0003-dual-runtime-rust.md).

## Rules (short)

- `@ysk-kit/contracts` is the only source of enums, DTOs, error codes, and `defineContract` routes ([ADR 0001](docs/adr/0001-ts-rest.md)).
- Do not use TypeScript `enum`.
- Clients talk to the API only through `@ysk-kit/sdk` (`client.contract` or resource helpers; React Query via `@ysk-kit/web-sdk`).
- Prisma stays in API `infra` (and SQLx stays in `crates/infra` on `--runtime rust`). Domain and application stay pure.
- JSON responses use `{ ok, data }` / `{ ok, error }` except the four documented envelope exceptions.

See [architecture](docs/architecture.md) and [AGENTS.md](./AGENTS.md).

## Documentation

Documentation map: [docs/README.md](docs/README.md). CLI, workspace scripts, and environment manuals are linked from Commands above. Architecture and agent law are linked from Rules (short) above.

## Changelog

The latest three versions. Older versions are in the full changelog.

### v1.8.0

#### New features

- **Multi-chain Blockchain RPC Gateway port (`@ysk-kit/rpc` & `ysk-kit add rpc`)**: zero-dependency WinterCG `IRpcClientPort` (`call`, `batch`, `getJson`, `postJson`, `wsUrl`, `asEip1193Provider` for `viem`, `createRpcClientFromEnv`, and offline `createMemoryRpcClient`) pairing directly with `ysk-server` 10-chain HTTPS/WSS + `yskrpc_…` API-key gateways (`eth`, `avax`, `near`, `ada`, `btc`, `cosmos`, `sui`, `aptos`, `dot`, `sol`). Bilingual recipe: [blockchain-rpc](docs/recipes/blockchain-rpc.md).

#### Dependency upgrades

- pnpm **12.26.0**. turbo **2.11.14**. Vite **8.4.1**. Expo **58.1.1**. Electron **45.6.1**. Biome **2.6.10**. Playwright **1.65.2**. TanStack Query **5.108.6**. TanStack Router **1.171.0**. BullMQ **6.7.13**. AWS SDK S3 **3.1185.0**. jose **6.3.0**. nodemailer **10.6.4**. Supply catalog refreshed (`2026-12-08`).

#### Security

- Redis **8.12.1-alpine**. Override `undici` **7.30.5** (`seven`; not 8). Override `effect` **3.22.6** (3.x / prev; not 4). Override `mysql2` **3.26.1**. Override `source-map-js` **1.3.0**. pnpm 12.26.0 lifecycle-`sh` and trailing-tarball extract fixes.
- Compatible API follow-up: self-service permissions so a scoped API key cannot reach org/notification/device/api-key routes; empty `API_HOST` binds `0.0.0.0` (set `127.0.0.1` for loopback-only); generic register `CONFLICT`; optional `OTP_AUTO_CREATE=0`.

#### Internal/CI

- `actions/setup-node` **v7.2.0**. OpenTelemetry SDK **3.1.2** / instrumentation **0.302.0**. `pack-and-run` covers all 27 public `@ysk-kit/*` packages. Held: TypeScript 7, Prisma 8 RC, pnpm 12.27.0 (`next-12`).

### v1.7.1

#### Improvements

- Align all English and Chinese manuals, CLI `--help`, agent templates, and published package `README`s with `--runtime node|rust`, in-tree `defineContract`, `ysk-kit context`, `ysk-kit verify --agent --changed`, `add module --crud --fields --org-scoped --sqlx`, `add route`, and `generate rust-contracts`.

#### Dependency upgrades

- `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` **`^3.1180.0`** in `@ysk-kit/storage`.

#### Internal/CI

- Align `flavor-smoke.sh` with the four skill routers and add `rust-smoke` (`CARGO_TARGET_DIR` cached outside destination) plus workflow regression tests.

### v1.7.0

#### New features

- **Node.js and Rust dual backend runtime** ([ADR 0003](docs/adr/0003-dual-runtime-rust.md)): `create-ysk-app --runtime node|rust` scaffolds a Rust 2024 (`Axum 0.8` + `SQLx 0.8` + in-memory ports) hexagonal workspace speaking the same OpenAPI 3.1 + `{ ok, data }` envelope to `@ysk-kit/sdk`.
- **Token-lean agent CLI**: `pnpm ysk-kit context`, `pnpm ysk-kit verify --agent --changed`, `add module --crud --fields --org-scoped --sqlx`, `add route`, `generate rust-contracts`, and typed `client.contract` SDK helpers.

#### Improvements

- In-tree `defineContract` replaces `@ts-rest/core` ([ADR 0001](docs/adr/0001-ts-rest.md)). Full OpenAPI 3.1 response/parameter schemas, `application-no-infra` layer rule, and Rust guardrails.

#### Security

- Overrides for `cross-spawn@7` **7.1.2**, `engine.io` **6.6.13**, `ws` **8.23.1 / 7.5.14**, `terser` **5.51.4**, `glob@14` **14.0.7**, and `minimatch@11` **11.0.10**.

Full changelog: [CHANGELOG.md](CHANGELOG.md).

## License

MIT — see [LICENSE](./LICENSE).

## Author

**Ki (yanshekki)** — [YSK Limited](https://ysk.hk/). [linktr.ee/yanshekki](https://linktr.ee/yanshekki)

---

[YSK Limited](https://ysk.hk/) · [https://ysk.hk/](https://ysk.hk/) · [email@ysk.hk](mailto:email@ysk.hk)

Copyright © 2026 YSK Limited.
