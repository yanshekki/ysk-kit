# Architecture

Language: [中文](architecture.zh.md) · English

YSK Kit is a contract-first platform so a new product writes business rules instead of rebuilding frontend, backend, database, and mobile skeletons. This repository is the living `saas` flavor: a runnable reference with identity, files, notifications, jobs, mail, API keys, crypto, and realtime already wired. Product domains stay out of the kit.

Agent law: [AGENTS.md](../AGENTS.md). Guides expand the topics summarised here. Version changelog: [CHANGELOG.md](../CHANGELOG.md). Phase diary: [history.md](history.md).

## Principles

1. **Contracts are the only source of truth** for enums, DTOs, error codes, and API paths (`@ysk-kit/contracts`).
2. **The business core does not know Express, Prisma, or React.** Domain and application depend on ports.
3. **No downward imports.** Domain does not import infra. Contracts do not import apps.
4. **REST + OpenAPI by default**, so browsers, phones, partners, and agents share one HTTP surface.
5. **Capabilities are optional.** Auth, jobs, and billing are not required in every product.
6. **Copy business code is forbidden; copy skeleton with generators.** Use `ysk-kit add module` and `create-ysk-app`.

## Current stack

| Layer | Default | Alternative |
|---|---|---|
| Monorepo | pnpm 12.29.0 workspaces + Turborepo 2.11.14 | — |
| Language | TypeScript 6.0.3 `strict` + `exactOptionalPropertyTypes` | Rust 2024 edition (`1.99.1`, `unsafe_code = "forbid"`) on `--runtime rust`; TypeScript 7 when dependency-cruiser supports that compiler API |
| Web / admin | Vite 8.4 + React 19.3 + TanStack Router + TanStack Query + Tailwind CSS 4 | Next.js only if a product needs SSR |
| Desktop | Electron 45 + electron-vite 6.0.0 + Vite 8 | electron-vite 6 is npm `latest`; rollback is Vite 7 + electron-vite 5 |
| Mobile | Expo 58.1.3 / React Native 0.88.2 / React 19.3 | Expo 58.1.3 and React Native 0.88.2 are npm `latest` (SDK 59 / RN 0.89 held) |
| HTTP API | Express 5 adapter (default) | Fastify 5 via `HTTP_ADAPTER=fastify`, or Axum 0.8 via `create-ysk-app --runtime rust` ([ADR 0003](adr/0003-dual-runtime-rust.md)) |
| Contract | In-tree `defineContract` (`@ysk-kit/contracts`, zero external deps) + Zod 4 | `initContract` alias preserved; `generate rust-contracts` emits Rust `serde` DTOs ([ADR 0001](adr/0001-ts-rest.md)) |
| Database | Prisma 7.10 (`prisma-client` generator, MariaDB adapter, client at `apps/api/src/generated/prisma`) | PostgreSQL or SQLite via `--db`; SQLx 0.8 (`mysql` / `postgresql` / `sqlite`) on `--runtime rust` |
| Queue / cache | Redis 8.12 + BullMQ; in-memory queue when `REDIS_URL` is unset | — |
| Auth | JWT + refresh behind `IAuthPort`; email/password and `+852` OTP | Twilio Messages REST when `TWILIO_*` are set |
| UI | `@ysk-kit/ui` (AppShell, PageHeader, EmptyState, ErrorBanner, FormField, Spinner, Can) | — |
| Logger | Pino (JSON in production) | — |
| Lint | Biome 2.6 | — |
| Test | Vitest 5.1, Testing Library, one Playwright Chromium smoke | — |
| Docs | `defineContract` + Zod 4 `z.toJSONSchema` → OpenAPI 3.1 → Scalar at `GET /docs` | — |
| Runtime | Node 26.15 LTS (Lithium), `engines.node` `>=26.15.0` | Rust 1.85+ (`rust-toolchain` 1.99.1) when `--runtime rust` or `--with-rust-sidecar` is chosen |
| Observability | Prometheus `GET /metrics`; optional OTLP traces/metrics; optional Jaeger / Grafana in Compose | — |

Prisma is the default ORM because of migrations, Studio, nested writes, and hiring. Domain still talks to an `IRepository` port — never `import { prisma }` from application code. Drizzle is not shipped. tRPC is not the default; public HTTP, webhooks, and non-TypeScript clients need REST.

## Repository layout

```
ysk-kit/
├── AGENTS.md
├── .agents/skills/   shared agent skill wrappers
├── docs/plans/       durable feature plans
├── apps/
│   ├── api/          Express 5 default; HTTP_ADAPTER=fastify
│   ├── web/          Vite 8
│   ├── admin/        Vite 8
│   ├── mobile/       Expo 58
│   └── desktop/      Electron 45 + Vite 8
├── packages/         @ysk-kit/* libraries (contracts, sdk, ui, jobs, …)
├── modules/          Prisma fragments and the notes-shaped generator example
├── tooling/
│   ├── create-ysk-app/
│   └── ysk-cli/
└── docs/
```

A generated product adds its own bounded context under `apps/api/src/modules/<name>/` and `apps/web/src/features/<name>/`. Kit Prisma tables are unprefixed.

### Packages

| Package | Role |
|---|---|
| `@ysk-kit/contracts` | Enums, DTOs, error codes, `defineContract` routers, mail templates |
| `@ysk-kit/domain-kernel` | Shared domain primitives |
| `@ysk-kit/application` | Pagination helpers (`parsePageQuery`, `slicePage`) |
| `@ysk-kit/api-http` | Framework-free `HttpHandler`, envelope helpers, full OpenAPI 3.1 generator, rate limit, security headers |
| `@ysk-kit/api-express` / `@ysk-kit/api-fastify` | HTTP adapters |
| `@ysk-kit/sdk` / `@ysk-kit/web-sdk` | Typed client (`client.contract` + resource helpers) and React Query hooks (`createContractHooks`) |
| `@ysk-kit/ui` / `@ysk-kit/ui-logic` | DOM components; DOM-free view rules |
| `@ysk-kit/auth` / `@ysk-kit/apikey` / `@ysk-kit/crypto` | Passwords, JWT, hashed API keys, AES-256-GCM |
| `@ysk-kit/jobs` / `@ysk-kit/mail` / `@ysk-kit/storage` / `@ysk-kit/i18n` | Queue, mail port, presign, dictionaries |
| `@ysk-kit/llm` / `@ysk-kit/push` / `@ysk-kit/realtime` | Chat Completions, device push, Socket.IO |
| `@ysk-kit/rpc` | Multi-chain JSON-RPC 2.0, REST, and WSS gateway client port (`IRpcClientPort` + `createMemoryRpcClient`) |
| `@ysk-kit/logger` / `@ysk-kit/observability` / `@ysk-kit/config` | Pino, OTel, env |
| `@ysk-kit/db-prisma` | Enum-drift tests against Prisma schema |

Publishable libraries emit `dist/` and set `publishConfig` for npmjs (`@ysk-kit` scope). The workspace resolves TypeScript source.

## Layers

```
apps/web  ──►  @ysk-kit/web-sdk  ──►  @ysk-kit/contracts
                                      ▲
apps/api (HTTP adapter) ──────────────┤
      │                               │
      ▼                               │
 application / use-cases ─────────────┤
      │                               │
      ▼                               │
 domain (entities, ports) ────────────┘
      ▲
      │ implements
 infra (prisma, redis, s3, mail)
```

- `domain` may import `@ysk-kit/domain-kernel` and `@ysk-kit/contracts` only.
- `application` may import domain and contracts only (`application-no-infra` forbids importing `infra/`).
- `infra` implements ports. HTTP handlers map transport to use-cases; they do not hold Prisma.
- `apps/web` must not import Prisma, Express, Fastify, `@ysk-kit/auth`, jobs, mail, push, or AWS SDK.
- `apps/api` must not import React or `@ysk-kit/ui`.
- On `--runtime rust` products (`crates/{contracts,domain,application,infra,api}`), Cargo's crate graph and `ysk-kit check agent` (`rust-layer-boundary`) enforce that `ysk-domain` and `ysk-application` never depend on `axum`, `sqlx`, `ysk-infra`, or `ysk-api`.
- `pnpm layers` (dependency-cruiser) enforces the TypeScript graph. Walkthrough: [hexagonal guide](guides/hexagonal.md).

Identity is the reference module: `apps/api/src/modules/identity/{domain,application,infra}`.

## Enums, DTOs, commands

Do not use TypeScript `enum`. One set of literals in contracts, mirrored in Prisma:

```ts
export const UserStatus = {
  ACTIVE: 'ACTIVE',
  INVITED: 'INVITED',
  SUSPENDED: 'SUSPENDED',
  DELETED: 'DELETED',
} as const;

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];
```

Keep three shapes separate:

| Shape | Where | Example |
|---|---|---|
| Wire DTO | `@ysk-kit/contracts` | `UserDtoSchema` |
| Command | `@ysk-kit/contracts` | `CreateUserCommandSchema` |
| Domain entity | module `domain/` | `User` with behaviour |

`pnpm --filter @ysk-kit/db-prisma test` fails when Prisma enum literals drift from contracts.

## Envelope

Every JSON route returns `{ ok: true, data }` or `{ ok: false, error }`, including single resources. Pagination lives inside `data`. Helpers: `OkSchema` / `ErrSchema` in `@ysk-kit/contracts`.

Exceptions (and only these):

| Path | Transport | Why |
|---|---|---|
| `POST /v1/llm/stream` | SSE (`event: delta\|done`) | Token stream |
| `GET /v1/billing/invoices/:id/pdf` | HTTP 302 | Stripe hosted PDF |
| `GET /docs` | HTML | Scalar UI |
| `GET /openapi.json` | OpenAPI document | Machine discovery |

Details: [envelope guide](guides/envelope.md).

## HTTP adapters and backend runtimes

Handlers are framework-free maps in `@ysk-kit/api-http`. Express 5 is the default. Fastify 5 serves the same contracts when `HTTP_ADAPTER=fastify`. LLM SSE and local file PUT exist on both. Composition (`apps/api/src/composition.ts`) is the only place that `new`s adapters.

Products scaffolded with `create-ysk-app --runtime rust` replace `apps/api` with a Rust 2024 workspace (`crates/{contracts,domain,application,infra,api}`) running Axum 0.8 + SQLx 0.8 + Tokio ([ADR 0003](adr/0003-dual-runtime-rust.md)). Both runtimes serve the exact same `{ ok, data }` / `{ ok, error }` JSON envelope and OpenAPI 3.1 surface to `@ysk-kit/sdk` clients.

## Clients

Web and admin use TanStack Router and `features/*`. Forms reuse command Zod schemas. Permissions use contracts `Permission` plus `@ysk-kit/ui` `<Can>`. AppShell is `{ brand, nav, trailing?, children }`.

Mobile is Expo (login, home, inbox, organisation list, invite, `DevicePort`, `FilePickerPort`). Desktop talks to the API through `@ysk-kit/sdk` with `platform: desktop`; tokens persist with Electron `safeStorage` when encryption is available, otherwise they stay in memory for the session. The main process sets a Content-Security-Policy, `sandbox: true`, and denies unexpected navigation, new windows, and untrusted IPC. Prisma never runs inside Electron.

Non-TypeScript clients are optional. They consume `docs/openapi.yaml` (or `GET /openapi.json`) through generated, envelope-aware clients — `php-bridge` is the existing pattern. They must not copy domain or business rules, import Prisma, or talk to kit paths with ad-hoc HTTP. Decision: [ADR 0002](adr/0002-polyglot-clients.md). Language choice table: [flavors](guides/flavors.md#client-language-choice). Walkthrough: [PHP OpenAPI client](recipes/php-openapi-client.md). Optional dest-only Rust crate behind `ICryptoPort`: `create-ysk-app --with-rust-sidecar` ([recipe](recipes/rust-sidecar.md)).

## Generators

| Command | Effect |
|---|---|
| `create-ysk-app` | Copy this tree (or php-bridge / Rust API templates), apply flavor, `--runtime node\|rust`, and `--preset`, write `.ysk-kit.json`. Optional `--with-rust-sidecar` copies dest `crates/ysk-sidecar` on Node API flavors. TTY runs a numbered guided wizard then confirms before write; `--yes` skips prompts |
| `ysk-kit context` | Print a compact (~1 KB) deterministic index of enums, DTOs, routes, models, module ports/services, and SDK resources |
| `ysk-kit verify` | Run layers, typecheck, test, OpenAPI, and guardrails (plus `cargo test --workspace` when `Cargo.toml` exists) with RTK-style compressed output (`--agent`, `--changed`) |
| `ysk-kit add module` | One hexagonal HTTP slice (`--crud`, `--fields`, `--org-scoped`, `--prisma`, `--sqlx`, `--web`) |
| `ysk-kit add route` | Wire a single endpoint across contract, service, handler, and SDK |
| `ysk-kit add <capability>` | Merge Prisma, env, deps; copy source for llm / team / billing / push when missing |
| `ysk-kit generate openapi` / `generate rust-contracts` | Write full-fidelity OpenAPI 3.1 `docs/openapi.yaml` or Rust `serde` contract types |
| `ysk-kit upgrade` | Copy allowlisted guardrails (law, skills, TypeScript/Biome config, `pnpm layers`) from this kit into a product |
| `ysk-kit check agent` | Flag TypeScript `enum`, Prisma in clients, raw `fetch` in web/admin/mobile/desktop, pointer/skill drift, `docs-budget`, `rust-layer-boundary`, and `rust-sidecar-boundary` |
| `ysk-kit check errors` | Flag `throw new Error` in `application/`, `console.log` in `apps/api`, `JSON.stringify(process.env)`, and `.unwrap()` in Rust handlers |
| `ysk-kit check logs` | Validate captured Pino JSON (secret literals, ERROR `requestId`) |
| `ysk-kit check supply` | Inventory Node/PHP/Rust/kernel and repo pins against a vendored catalog (optional `pnpm audit`) |
| `ysk-kit doctor` | Engines, required env, insecure defaults, database migrations, guardrail drift, `check agent`, a `check errors` warning, and a `supply` runtime-floor check |

`--preset thin` (default) copies then strips llm, billing, organizations, and devices. `--preset full` keeps the living demonstration. `php-bridge` and `static-web3` ignore preset. Products refresh kit guardrails with `ysk-kit upgrade`; they do not install `@ysk-kit/*` from a registry in the daily path. Manuals: [CLI](cli/index.md), [flavors](guides/flavors.md), [capabilities](guides/capabilities.md), [upgrade](guides/upgrade.md).

## Product scope

These are product decisions, not unfinished homework:

- Default Node HTTP is Express; Fastify is the second adapter; `--runtime rust` selects Axum 0.8 + SQLx 0.8 ([ADR 0003](adr/0003-dual-runtime-rust.md)). Hono, Nest, and Next are not defaults.
- Default Node ORM is Prisma (SQLx on `--runtime rust`). Drizzle is not shipped.
- Public API is `defineContract` + OpenAPI 3.1 ([ADR 0001](adr/0001-ts-rest.md)). Polyglot clients use that OpenAPI plus the envelope; they do not get a sibling domain ([ADR 0002](adr/0002-polyglot-clients.md)). tRPC and GraphQL are not defaults. FastAPI is not a second public API. Tauri, Flutter, and Kotlin Multiplatform are not defaults.
- Industry domains live in product repositories.
- CI uses in-memory ports. It does not start Redis, Stripe, Twilio, FCM, Jaeger, Grafana, or an OTLP collector.
- Kit tables have no `ysk_` prefix.
- Transactions, when a product needs them, wrap Prisma `$transaction` in API infra. `@ysk-kit/application` ships pagination helpers, not a unit-of-work port.
