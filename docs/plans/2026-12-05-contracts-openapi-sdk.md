---
plan: full
---

# Plan: Contracts Openapi Sdk

Language: Chinese pair `2026-12-05-contracts-openapi-sdk.zh.md` · English `2026-12-05-contracts-openapi-sdk.md`

| | |
|---|---|
| **Slug** | `contracts-openapi-sdk` |
| **Date** | 2026-12-05 |
| **Status** | done |
| **Canonical file** | `docs/plans/2026-12-05-contracts-openapi-sdk.md` |
| **Session pointer** | `/plan.md` (gitignored) |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-05-contracts-openapi-sdk.md`.

## Goal and user problem

Execute Phase 1 (`K1 + K2 + K4`): replace the unmaintained `@ts-rest/core@3.53.0-rc.1` pin with an in-tree `defineContract` (keeping `initContract` alias for compatibility), upgrade `buildOpenApiDocument` to emit full-fidelity OpenAPI 3.1 (`responses` schemas, `pathParams`, exploded `query` params, `BearerAuth` security, dynamic version), close `.dependency-cruiser.cjs` layer gaps (`application-no-infra` and complete `contracts-leaf`), and ship contract-driven typed SDK helpers (`createContractClient` / `createContractHooks`) without breaking existing `client.<resource>.<method>` ergonomics.

## Scope

- In:
  - In-tree `defineContract` + `initContract` in `@ysk-kit/contracts` (`packages/contracts/src/contract.ts`); remove `@ts-rest/core` dependency; update contract files, generator templates, and example overlays.
  - Full-fidelity OpenAPI 3.1 emission in `packages/api-http/src/openapi.ts` and `packages/api-http/src/flatten.ts`.
  - `.dependency-cruiser.cjs` rules for `modules/.*/application` and complete `contracts-leaf` package exclusions.
  - Contract-driven `createContractClient` in `@ysk-kit/sdk` and `createContractHooks` in `@ysk-kit/web-sdk`.
  - Update ADR 0001 (`docs/adr/0001-ts-rest.md` + `.zh.md`).

## Non-goals

- Out:
  - Changing existing public HTTP route paths or envelope shapes.
  - Breaking existing `createYskClient` resource methods.

## Assumptions

- Removing `@ts-rest/core` keeps the exact plain router object `{ method, path, query?, body?, pathParams?, responses, summary? }` already walked by `@ysk-kit/api-http`.
- Zod 4 `z.toJSONSchema` converts all kit `OkSchema` / `ErrSchema`, query, body, and path schemas cleanly.

## Affected flavors / presets / capabilities

| Axis | Value | Notes |
|---|---|---|
| Flavor | kit itself + all flavors | OpenAPI, contracts, layers, and SDK apply across flavors |
| Preset | thin / full | Capabilities templates updated to `defineContract` |
| Capabilities | all | `billing`, `llm`, `push`, `team` templates updated |

## Current state and reuse

| Path | Symbol | Reuse as |
|---|---|---|
| `packages/api-http/src/flatten.ts` | `flattenContract`, `ContractRoute` | Extend `ContractRoute` with `responses` and `summary` |
| `packages/api-http/src/openapi.ts` | `buildOpenApiDocument` | Upgrade in place using Zod 4 `z.toJSONSchema` |
| `packages/sdk/src/http.ts` | `HttpClient` | Reuse transport, envelope unwrapping, and token refresh inside `createContractClient` |
| `.dependency-cruiser.cjs` | `forbidden` rules | Extend with `application-no-infra` and full `contracts-leaf` |

## Options considered

| Option | Complexity | Layers | Migration | Clients | Notes |
|---|---|---|---|---|---|
| A: Keep `@ts-rest/core` and hand-written OpenAPI stubs | Low | None | Stuck on RC | Incomplete OpenAPI | Fails Rust/polyglot codegen needs |
| B: In-tree `defineContract` + full OpenAPI 3.1 + typed contract SDK | Low-Med | contracts, api-http, sdk, web-sdk | Zero runtime break (`initContract` alias preserved) | Backward-compatible + zero-boilerplate new routes | Matches ADR 0001 v2 exit |

**Chosen:** B  
**Why:** Eliminates the unmaintained `@ts-rest/core` dependency, emits complete OpenAPI 3.1 schemas needed for Rust/polyglot codegen and AI discovery, and removes manual SDK boilerplate.

## Contracts first

| Item | Name / path | Notes |
|---|---|---|
| Builder | `defineContract` / `initContract` | Plain typed router helper in `@ysk-kit/contracts` |
| Command | existing | Unchanged wire payloads |
| Error codes | existing | Unchanged |
| Paths | `/health`, `/ready`, `/v1/*` | Unchanged paths; OpenAPI now emits full response/param schemas |

## Data model / Prisma and migrations

None. No Prisma schema or SQL migration changes in Phase 1.

## Module slices and layers

No business rule changes in `apps/api/src/modules/*`. `.dependency-cruiser.cjs` adds `application-no-infra` so `modules/.*/application` cannot import Express, Fastify, Prisma, React, BullMQ, or `/infra/`.

## SDK / web-sdk / client surfaces

- `packages/sdk/src/contract-client.ts`: `createContractClient(http, router)` infers path params, query, body, and 200/201 unwrapped `data` return types directly from a `ContractRouter`. Exposed alongside existing resources on `createYskClient` (`client.rpc` / `createContractClient`).
- `packages/web-sdk/src/contract-hooks.ts`: `createContractHooks` builds typed `useQuery` / `useMutation` wrappers for contract routes.

## Jobs / mail / realtime / notifications

none

## Security and privacy

OpenAPI 3.1 document declares `BearerAuth` (`http` bearer JWT / API key) under `components.securitySchemes` without exposing secrets.

## Test plan

- [x] Contract builder unit tests (`defineContract` + `initContract` compatibility + no `@ts-rest/core` dependency check)
- [x] OpenAPI 3.1 tests verifying response schemas (`OkSchema` / `ErrSchema`), `{id}` path parameters, exploded query parameters, and security schemes
- [x] Layer check verification (`pnpm layers`)
- [x] Typed contract client & hook unit tests with mocked `fetchImpl` (envelope unwrap + error propagation)

## Verification commands

| Command | Expected result |
|---|---|
| `pnpm layers` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0 |
| `pnpm gen:openapi` | writes full-fidelity `docs/openapi.yaml` |
| `pnpm ysk-kit check agent` | prints `ysk-kit check agent: ok` |
| `pnpm ysk-kit plan --check docs/plans/2026-12-05-contracts-openapi-sdk.md` | prints `ysk-kit plan --check: ok` |

### Manual checks

- [ ] Envelope shape `{ ok: true, data }` / `{ ok: false, error }` preserved in `docs/openapi.yaml` responses

## Docs / changelog / changeset

- [ ] Update `docs/adr/0001-ts-rest.md` and `docs/adr/0001-ts-rest.zh.md`

## Risks and rollback

- Risk: Example overlays or templates still importing `@ts-rest/core`. Mitigation: update all overlays/templates and verify with `git grep "@ts-rest/core"`. Rollback: `git checkout` Phase 1 files.

## Task checklist

1. [ ] Contracts
   - **Files:** `packages/contracts/src/contract.ts`, `packages/contracts/package.json`, `packages/contracts/src/api/*.ts`, templates, overlays
   - **Interface / contract / data:** `defineContract` + `initContract`
   - **Risk:** Missed template import
   - **Rollback:** Revert `packages/contracts`
   - **Acceptance:** Zero `@ts-rest/core` runtime dependency; typecheck green
2. [ ] OpenAPI 3.1 & Layers
   - **Files:** `packages/api-http/src/flatten.ts`, `packages/api-http/src/openapi.ts`, `.dependency-cruiser.cjs`
   - **Interface / contract / data:** Full `OpenApiDocument` with `components`, `parameters`, `responses`
   - **Risk:** Non-object query schemas
   - **Rollback:** Revert `openapi.ts`
   - **Acceptance:** `pnpm gen:openapi` and `pnpm layers` pass
3. [ ] Typed Contract SDK
   - **Files:** `packages/sdk/src/contract-client.ts`, `packages/sdk/src/index.ts`, `packages/web-sdk/src/contract-hooks.ts`, `packages/web-sdk/src/index.ts`
   - **Interface / contract / data:** `createContractClient`, `createContractHooks`
   - **Risk:** Optional parameter inference under `exactOptionalPropertyTypes`
   - **Rollback:** Revert new SDK files
   - **Acceptance:** SDK & web-sdk tests pass
4. [ ] Docs & Verify
   - **Files:** `docs/adr/0001-ts-rest.md`, `docs/adr/0001-ts-rest.zh.md`, `docs/openapi.yaml`
   - **Interface / contract / data:** ADR status updated
   - **Risk:** EN/zh mismatch
   - **Rollback:** Revert ADR edit
   - **Acceptance:** All verification commands green

## Open questions

none
