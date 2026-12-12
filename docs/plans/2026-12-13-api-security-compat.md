---
plan: full
---

# Plan: API security compatibility (listen host)

Language: English `2026-12-13-api-security-compat.md`

| | |
|---|---|
| **Slug** | `api-security-compat` |
| **Date** | 2026-12-13 |
| **Status** | approved |
| **Canonical file** | `docs/plans/2026-12-13-api-security-compat.md` |
| **Session pointer** | `/plan.md` (gitignored) |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-13-api-security-compat.md`.

## Goal and user problem

#143 bound production to `127.0.0.1` when `API_HOST` is empty. `ecosystem.config.cjs` sets `NODE_ENV=production` and does not set `API_HOST`. After upgrade, nginx on another host, containers, and other machines cannot reach port 3001. Restore the pre-#143 bind-all default and document the deploy-time `API_HOST` setting. Leave F9, F25, `/v1/me`, F3, F15–F18, F21, F23 where a close would break legitimate clients.

## Scope

- In: `apiListenHost` / Rust `listen_addr` empty default `0.0.0.0` in every `NODE_ENV`; ecosystem comment; deploy/env/SECURITY docs; changelog line.
- Out: merging #140; changing README header/table/section order/footer; npm publish; tags; deploy.

## Non-goals

- Out: cookie sessions; hashing device tokens; Compose `requirepass`; authenticating `/docs`; removing RPC path mode or `http`/`localhost`; changing 409 on duplicate register; turning OTP auto-create off by default; gating `GET /v1/me` for API keys.

## Assumptions

- `origin/main` is `3c02a5d` (#143).
- Kit is not a deployed product. `ecosystem.config.cjs` is the shipped production process file.
- Compose does not run the API process; it only runs mysql/redis/observability.

## Affected flavors / presets / capabilities

| Axis | Value | Notes |
|---|---|---|
| Flavor | kit + saas/desktop/gateway/trading/rust | listen helper + rust template |
| Preset | thin / full | both copy ecosystem |
| Capabilities | none | process bind, not a capability |

## Current state and reuse

| Path | Symbol | Reuse as |
|---|---|---|
| `packages/config/src/index.ts` | `apiListenHost` | empty → `0.0.0.0` always |
| `apps/api/src/main.ts` | `app.listen(..., host)` | log the actual host |
| `ecosystem.config.cjs` | `env.NODE_ENV` | comment only; do not set `API_HOST` (`.env` must win) |
| rust `listen_addr` | production localhost | empty → unspecified |
| `docs/guides/deploy.md` | PM2 | document `API_HOST` |

## Options considered

| Option | Complexity | Layers | Migration | Clients | Notes |
|---|---|---|---|---|---|
| A Empty `API_HOST` → `0.0.0.0` in every env | low | config+rust+docs | existing PM2/nginx keep working | compatible | chosen |
| B Keep prod `127.0.0.1`, set `API_HOST=0.0.0.0` in ecosystem | low | ecosystem | systemd/`node dist/main.js` still breaks | incomplete | rejected |
| C Require every operator to set `API_HOST` | low | docs | upgrade outage | breaking | rejected |

**Chosen:** A. Loopback-only is opt-in `API_HOST=127.0.0.1`.

**Why:** Existing production connections must keep working without a new required env var.

## Contracts first

| Item | Name / path | Notes |
|---|---|---|
| DTO | none | |
| Error codes | reuse | F9 stays 409 `CONFLICT` |
| Paths | `/v1/me` stays `auth: required` | API keys already call it |

## Data model / Prisma and migrations

none.

## Module slices and layers

Config helper only. No domain/application change. Auth router `/v1/me` stays `auth: required` (SDK `client.auth.me()`).

## SDK / web-sdk / client surfaces

none. `useMe` / `client.auth.me()` keep working for JWT and API keys.

## Jobs / mail / realtime / notifications

none.

## Security and privacy

Empty `API_HOST` binds all interfaces so remote proxies keep working. Operators who want loopback-only set `API_HOST=127.0.0.1`. Duplicate register stays 409 (clients already treat that as exists). OTP auto-create stays default on. `GET /v1/me` stays reachable with any valid Bearer (JWT or API key). F3/F15/F16/F17/F18/F21/F23 stay as documented in #143.

## Test plan

- [ ] Empty `API_HOST` in development → `0.0.0.0`
- [ ] Empty `API_HOST` in production → `0.0.0.0`
- [ ] `API_HOST=127.0.0.1` in production → loopback
- [ ] `API_HOST=0.0.0.0` in production → unspecified
- [ ] Rust `listen_addr` matches
- [ ] Existing `GET /v1/me` with API key still 200 (already in `app.test.ts`)

## Verification commands

| Command | Expected result |
|---|---|
| `pnpm ysk-kit plan --check docs/plans/2026-12-13-api-security-compat.md` | ok |
| `pnpm ysk-kit verify --agent` | exit 0 |
| `pnpm lint` | exit 0 |
| rust-api `cargo test` | exit 0 |

### Manual checks

- [ ] Envelope unchanged
- [ ] Auth: API key `GET /v1/me` 200; JWT register still 409 on duplicate

## Docs / changelog / changeset

- [ ] `docs/cli/env.md` / `.zh.md`, `docs/guides/deploy.md` / `.zh.md`, `SECURITY.md` / `.zh.md`, `.env.example`, `ecosystem.config.cjs` comment
- [ ] `CHANGELOG.md` / `.zh.md` v1.8.0 security line; README changelog bullet only (do not touch header/table/footer)
- [ ] Changeset lockstep minor

## Risks and rollback

Operators who relied on #143’s silent production loopback now bind `0.0.0.0` again unless they set `API_HOST=127.0.0.1`. That is the compatible restore. Revert the PR to restore loopback-by-default.

## Task checklist

1. [ ] Listen helper
   - **Files:** `packages/config/src/index.ts`, `index.test.ts`; rust `lib.rs` / `envelope_and_auth.rs`; `apps/api/src/main.ts`
   - **Interface / contract / data:** empty `API_HOST` → `0.0.0.0`
   - **Risk:** hosts that wanted silent loopback after #143
   - **Rollback:** revert helper
   - **Acceptance:** production empty binds `0.0.0.0`; explicit `127.0.0.1` still works
2. [ ] Process file + docs
   - **Files:** `ecosystem.config.cjs`; deploy/env/SECURITY pairs; `.env.example`; CHANGELOG/README changelog; changeset
   - **Interface / contract / data:** none
   - **Risk:** docs-budget
   - **Rollback:** revert docs
   - **Acceptance:** EN + zh pairs match; README header/table/footer unchanged
3. [ ] Verify
   - **Files:** none extra
   - **Interface / contract / data:** none
   - **Risk:** Node floor 26.13.1 on this machine
   - **Rollback:** n/a
   - **Acceptance:** `pnpm ysk-kit verify --agent` green

## Open questions

none
