# ADR 0003: Selectable Node.js and Rust backend runtimes

Language: [中文](0003-dual-runtime-rust.zh.md) · English

- Status: accepted
- Date: 2026-12-05

## Context

[ADR 0002](0002-polyglot-clients.md) established OpenAPI 3.1 plus the `{ ok, data }` / `{ ok, error }` envelope as the sole HTTP boundary and initially scoped Rust to `--with-rust-sidecar` (`ICryptoPort` over stdio) to prevent a duplicate sibling API in the same repository.

Teams starting high-throughput, low-memory, or systems-heavy products also want to build their primary backend in **Rust** without losing YSK Kit's contract-first schemas, `@ysk-kit/sdk` clients, hexagonal layer enforcement, or single-command slice generators.

## Decision

Allow **either Node.js (`--runtime node`, default) or Rust (`--runtime rust`)** at product scaffold time (`create-ysk-app` CLI flag and guided TTY wizard) on API-bearing flavors (`saas`, `desktop`, `gateway`, `trading`):

1. **Mutually exclusive per product**: `--runtime node` keeps `apps/api` (Express 5 / Fastify 5 + Prisma 7). `--runtime rust` omits `apps/api` and scaffolds a Rust 2024 Edition hexagonal Cargo workspace (`crates/{contracts,domain,application,infra,api}` with `unsafe_code = "forbid"`). A single product never maintains two public API servers.
2. **Contract-first parity**: `@ysk-kit/contracts` remains the source of wire schemas and OpenAPI 3.1. `pnpm ysk-kit generate rust-contracts` (and `pnpm ysk-kit add module`) compiles product DTOs and `as const` enums into `crates/contracts/src/generated.rs`.
3. **Compile-time hexagonal enforcement**: `ysk-domain` depends only on `ysk-contracts`; `ysk-application` depends only on `ysk-domain` and `ysk-contracts`; `ysk-infra` implements ports (`Memory*` for zero-external-service unit tests + `SQLx 0.8` for MySQL, PostgreSQL, and SQLite); `ysk-api` wires `Axum 0.8` + `Tower` to `ysk-application`. `ysk-kit verify` and `check agent` verify Cargo layer boundaries alongside `pnpm layers`.
4. **Identical client surface**: Rust `Axum` serves `/health`, `/ready`, `/openapi.json`, `/docs` (Scalar), `/metrics`, and `/v1/*` with `{ ok: true, data }` / `{ ok: false, error }`, so `apps/web`, `apps/admin`, `apps/mobile`, `apps/desktop`, and `@ysk-kit/sdk` require zero changes.

## Consequences

- `.ysk-kit.json` records `"runtime": "rust"` when selected; `ysk-kit upgrade`, `ysk-kit add module`, `ysk-kit context`, `ysk-kit verify`, `ysk-kit check agent/errors/supply`, and `ysk-kit doctor` automatically adapt to the chosen runtime.
- Node-only products and default CI remain fast and do not require `rustc` unless `--runtime rust` is chosen.
