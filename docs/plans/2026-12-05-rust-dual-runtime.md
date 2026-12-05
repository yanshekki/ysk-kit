---
plan: full
---

# Plan: Rust Dual Runtime

Language: Chinese pair `2026-12-05-rust-dual-runtime.zh.md` · English `2026-12-05-rust-dual-runtime.md`

| | |
|---|---|
| **Slug** | `rust-dual-runtime` |
| **Date** | 2026-12-05 |
| **Status** | done |
| **Canonical file** | `docs/plans/2026-12-05-rust-dual-runtime.md` |
| **Session pointer** | `/plan.md` (gitignored) |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-05-rust-dual-runtime.md`.

## Goal and user problem

Execute Phase 3 (`R2` with `SQLx 0.8 + In-Memory Port`): enable developers scaffolding a product with `create-ysk-app` to choose **Node.js (`--runtime node`, default)** or **Rust (`--runtime rust`)** via CLI flag and TTY guided wizard, while keeping 100% compatibility with `@ysk-kit/contracts`, `{ ok, data }` / `{ ok, error }` envelopes, OpenAPI 3.1 (`/openapi.json`, `/docs`), `@ysk-kit/sdk` clients, hexagonal architecture enforcement, and in-memory unit/integration tests.

## Scope

- In:
  - `create-ysk-app` `--runtime node | rust` flag + interactive TTY wizard selection + `.ysk-kit.json` `runtime` metadata.
  - Rust 2024 Edition (`rust-toolchain.toml` `1.99.1`, `edition = "2024"`, `unsafe_code = "forbid"`) hexagonal Cargo workspace template under `tooling/create-ysk-app/templates/rust-api/`:
    - `crates/contracts` (envelope `ApiEnvelope<T>`, `AppErrorCode`, core DTOs + `ysk-kit generate rust-contracts` sync from `@ysk-kit/contracts`),
    - `crates/domain` (entities + native async repository/port traits, zero infra deps),
    - `crates/application` (auth, users, health, module use-cases),
    - `crates/infra` (`SQLx 0.8` MySQL/Postgres/SQLite migrations & adapters + in-memory repositories + Argon2/JWT auth + in-memory/Redis job queue port),
    - `crates/api` (`Axum 0.8` + `Tower` CORS/security-headers/request-id + `/health`, `/ready`, `/openapi.json`, `/docs`, `/metrics`, `/v1/auth/*`, `/v1/users*` + integration tests using memory ports),
    - `deny.toml` (`cargo-deny` supply & layer policy).
  - Upgrade existing `rust-sidecar` template to `edition = "2024"`.
  - Extend `ysk-kit add module`, `ysk-kit generate rust-contracts`, `ysk-kit doctor`, `ysk-kit check agent`, `ysk-kit check errors`, `ysk-kit check supply` (`rustc` floor + `Cargo.lock`), and `ysk-kit verify` for `runtime: "rust"`.
  - Add `docs/adr/0003-dual-runtime-rust.md` (+ `.zh.md`) and update `docs/guides/flavors.md`, `docs/architecture.md`, `docs/cli/*` (+ `.zh.md` pairs).

## Non-goals

- Out:
  - Running both Node `apps/api` and Rust `crates/api` simultaneously as duplicate public APIs in the same scaffolded product (`--runtime` picks one).
  - Requiring external Postgres/MySQL/Redis servers during unit tests (in-memory ports remain mandatory).
  - Tauri v2 desktop flavor (`R3`, deferred per user selection of Plan B).

## Assumptions

- `rustc 1.99.1` and `cargo 1.99.1` are installed locally for end-to-end compilation and `cargo test` verification; default Node `pnpm test` stays fast and does not invoke `cargo build` unless running the dedicated Rust template smoke or `verify` inside a `runtime: "rust"` product.

## Affected flavors / presets / capabilities

| Axis | Value | Notes |
|---|---|---|
| Flavor | `saas`, `desktop`, `gateway`, `trading` | API-bearing flavors accept `--runtime node\|rust`; `php-bridge` and `static-web3` ignore `--runtime` |
| Preset | `thin` / `full` | Honoured on client apps; Rust workspace starts clean hexagonal core |
| Capabilities | `auth`, `jobs`, `crypto`, `apikey` | Built into Rust ports & infra |

## Current state and reuse

| Path | Symbol | Reuse as |
|---|---|---|
| `tooling/create-ysk-app/src/scaffold.ts` | `createApp`, `CreateAppOptions` | Add `runtime?: 'node' \| 'rust'` branch |
| `tooling/create-ysk-app/src/prompt.ts` | `runGuidedWizard` | Add Runtime prompt on API-bearing flavors |
| `tooling/create-ysk-app/templates/rust-sidecar` | `rust-toolchain.toml` | Align toolchain `1.99.1` and bump edition to `2024` |
| `packages/sdk` & `apps/web` | `createYskClient` | Unchanged — talks to Rust `Axum` over the exact same `/v1/*` envelope |

## Options considered

| Option | Complexity | Layers | Migration | Clients | Notes |
|---|---|---|---|---|---|
| A: Sidecar-only (`R1`) | Low | Node infra only | None | Unchanged | Users cannot develop main backend in Rust |
| B: Selectable `--runtime node \| rust` (`R2` + SQLx + Memory Ports) | Med-High | Cargo workspace (`contracts`, `domain`, `application`, `infra`, `api`) | Additive flag (default `node`) | Zero client changes | Compiler-enforced hexagonal layers + shared contract sync |

**Chosen:** B  
**Why:** Directly fulfills user requirement to choose Node.js or Rust for development while preserving Contract-First, Hexagonal Architecture, Envelope, and SDK compatibility.

## Contracts first

| Item | Name / path | Notes |
|---|---|---|
| DTO | `crates/contracts/src/generated.rs` + core DTOs | Generated from `@ysk-kit/contracts` schemas via `ysk-kit generate rust-contracts` |
| Envelope | `ApiOk<T>`, `ApiErr`, `ErrorBody` | Exact `{ ok: true, data }` / `{ ok: false, error: { code, message, requestId? } }` |
| Error codes | `ErrorCode` | Mirrors `@ysk-kit/contracts` string literals |
| Paths | `/health`, `/ready`, `/openapi.json`, `/docs`, `/v1/auth/*`, `/v1/users*` | Matches `appContract` |

## Data model / Prisma and migrations

When `--runtime rust` is chosen, `apps/api` (Prisma) is replaced by `crates/infra/migrations/<db>/0001_init.sql` (`SQLx` migrations tailored to `--db mysql | postgresql | sqlite`) plus `SqlxUserRepository` and `MemoryUserRepository`.

## Module slices and layers

Cargo workspace enforces hexagonal boundaries at compile time:
- `crates/domain` depends only on `crates/contracts` + `serde`.
- `crates/application` depends only on `crates/domain` + `crates/contracts`.
- `crates/infra` implements `domain` traits (`Sqlx*`, `Memory*`, `JwtAuthAdapter`, `MemoryJobQueue`).
- `crates/api` wires `Axum` handlers to `application` services and maps `AppError` to envelope HTTP statuses.

## SDK / web-sdk / client surfaces

Unchanged! `apps/web`, `apps/admin`, `apps/mobile`, and `apps/desktop` call the Rust `Axum` server via `@ysk-kit/sdk` without a single line of raw `fetch`.

## Jobs / mail / realtime / notifications

`crates/domain` defines `JobQueuePort`; `crates/infra` provides `MemoryJobQueue` when `REDIS_URL` is empty and Redis-backed queue support for production workers (`crates/worker`).

## Security and privacy

- Workspace `Cargo.toml` sets `unsafe_code = "forbid"`.
- Passwords hashed with `argon2`; JWT signed/verified with `jsonwebtoken` (`HS256` matching `JWT_SECRET`); `x-request-id` propagated and attached on 5xx structured JSON logs; secrets never logged.
- `ysk-kit check errors` flags `.unwrap()` in `crates/api/src/handlers` and env dumping; `ysk-kit check supply` checks `rustc >= 1.99.1` and `Cargo.lock`.

## Test plan

- [x] `create-ysk-app` unit & scaffold tests for `--runtime rust` across `saas`, `gateway`, `desktop`, `trading` + wizard tests
- [x] `ysk-kit generate rust-contracts` & `ysk-kit add module <name> --web` on a `runtime: "rust"` product
- [x] `ysk-kit doctor`, `check agent`, `check errors`, `check supply` unit tests for Rust workspace rules
- [x] Real `cargo check --workspace`, `cargo clippy --workspace --all-targets -- -D warnings`, and `cargo test --workspace` on a scaffolded `--runtime rust` app (testing health, auth login/me, envelope error shapes, and added module slice on in-memory ports!)

## Verification commands

| Command | Expected result |
|---|---|
| `pnpm ysk-kit verify --agent` | exit 0 across kit workspaces |
| `cargo test --workspace` (in scaffolded `--runtime rust` smoke dir) | exit 0; all domain, application, and Axum HTTP envelope tests pass |
| `cargo clippy --workspace --all-targets -- -D warnings` (in scaffolded dir) | exit 0; zero warnings |
| `pnpm ysk-kit plan --check docs/plans/2026-12-05-rust-dual-runtime.md` | prints `ysk-kit plan --check: ok` |

### Manual checks

- [ ] Scaffolded `--runtime rust` app responds with `{ ok: true, data: { status: "ok" } }` on `GET /health` and `{ ok: false, error }` on invalid auth
- [ ] `GET /openapi.json` and `GET /docs` work on Rust `Axum` server

## Docs / changelog / changeset

- [ ] `docs/adr/0003-dual-runtime-rust.md` + `.zh.md`
- [ ] Update `docs/guides/flavors.md` (+ `.zh.md`), `docs/cli/create-ysk-app.md` (+ `.zh.md`), `docs/cli/ysk-kit.md` (+ `.zh.md`), `docs/architecture.md` (+ `.zh.md`), `docs/recipes/rust-sidecar.md` (+ `.zh.md`)

## Risks and rollback

- Risk: Missing `.zh.md` pair breaks `docs-pair.test.ts`. Mitigation: update every public `.md` and `.zh.md` together and run `@ysk-kit/cli` test suite.
- Rollback: `--runtime` defaults to `node`, so existing Node workflows are untouched; revert template/flag commits if needed.

## Task checklist

1. [ ] Contracts -> Rust generator
   - **Files:** `tooling/ysk-cli/src/generate-rust-contracts.ts`
   - **Interface / contract / data:** Zod/OpenAPI schemas -> Rust `serde` structs & string-literal enums
   - **Risk:** Nested optional fields
   - **Rollback:** Revert generator module
   - **Acceptance:** Generated Rust module compiles cleanly with `serde`
2. [ ] Scaffold & Hexagonal Rust Workspace Template
   - **Files:** `tooling/create-ysk-app/templates/rust-api/**`, `tooling/create-ysk-app/src/{scaffold,prompt,help,index,wizard-copy}.ts`
   - **Interface / contract / data:** `--runtime node | rust`, `.ysk-kit.json` `runtime`
   - **Risk:** Unused workspace scripts referencing `@ysk-kit/api`
   - **Rollback:** Revert `create-ysk-app` changes
   - **Acceptance:** `create-ysk-app --runtime rust` creates clean workspace + Cargo crates
3. [ ] Rust Module Generator & Guardrails
   - **Files:** `tooling/ysk-cli/src/{add-module,doctor,check-agent,check-errors,check-supply,verify}.ts`, `tooling/ysk-cli/templates/rust-module/*`
   - **Interface / contract / data:** `ysk-kit add module` for Rust, `rustc` supply floor
   - **Risk:** Route registration patching in `crates/api`
   - **Rollback:** Revert CLI Rust branch
   - **Acceptance:** Added module compiles and passes `cargo test`
4. [ ] Clients
   - **Files:** `apps/web` / `packages/sdk` (preserved in `saas` `--runtime rust` scaffold)
   - **Interface / contract / data:** `@ysk-kit/sdk` calls Rust API envelope
   - **Risk:** Port / env mismatch
   - **Rollback:** Revert `.env.example` patch
   - **Acceptance:** Client typecheck & tests pass in scaffolded Rust SaaS app
5. [ ] Verify
   - **Files:** Temp smoke directory `/tmp/ysk-rust-smoke` (removed after test) + Vitest suites
   - **Interface / contract / data:** End-to-end `cargo check`, `clippy`, `cargo test` + `pnpm ysk-kit verify --agent`
   - **Risk:** Crate dependency resolution offline/online
   - **Rollback:** Fix `Cargo.toml` versions
   - **Acceptance:** Zero errors across both Node kit and Rust scaffold
6. [ ] Docs
   - **Files:** `docs/adr/0003-dual-runtime-rust.{md,zh.md}`, `docs/guides/flavors.{md,zh.md}`, `docs/cli/*.{md,zh.md}`, `docs/architecture.{md,zh.md}`
   - **Interface / contract / data:** Bilingual documentation parity
   - **Risk:** Broken markdown links (`pnpm check:links`)
   - **Rollback:** Fix links / pairs
   - **Acceptance:** `docs-pair.test.ts` and `pnpm check:links` pass

## Open questions

none
