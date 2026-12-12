---
plan: full
---

# Plan: API security follow-up (remaining F3–F25)

Language: English `2026-12-13-api-security-followup.md`

| | |
|---|---|
| **Slug** | `api-security-followup` |
| **Date** | 2026-12-13 |
| **Status** | approved |
| **Canonical file** | `docs/plans/2026-12-13-api-security-followup.md` |
| **Session pointer** | `/plan.md` (gitignored) |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-13-api-security-followup.md`.

## Goal and user problem

Close remaining review items after #141 without breaking legitimate starter/generator flows. JWT users keep owner-scoped org/notification/device/api-key self-service. Production may bind loopback by default. Phone OTP registration stays on by default.

## Scope

- In: contracts permissions for org/notification/device/api-key; listen host; register CONFLICT message; optional `OTP_AUTO_CREATE`; docs; local gates.
- Out: merging #140; cookie sessions; Compose password/requirepass changes; removing RPC path mode / http localhost; authenticating `/docs` and `/openapi.json`; hashing device tokens; DNS pinning.

## Non-goals

- Out: new envelope exceptions; forcing httpOnly cookies; production npm publish; deploy.

## Assumptions

- `origin/main` is `0d429f3` (#141 security + #142 README).
- Kit is not a deployed product.
- #140 stays open.

## Affected flavors / presets / capabilities

| Axis | Value | Notes |
|---|---|---|
| Flavor | kit + saas/desktop/gateway/trading/rust | |
| Preset | full / thin | thin still has auth |
| Capabilities | team, push, identity | |

## Current state and reuse

| Path | Symbol | Reuse as |
|---|---|---|
| `packages/contracts/src/enums/permission.ts` | `ROLE_PERMISSIONS` | add self-service perms |
| `packages/api-express` mount | `handler.permission` | gate routers |
| `packages/config` | `assertProductionSecrets` | `API_HOST`, `OTP_AUTO_CREATE` |
| org/device/notification/api-key routers | `auth: 'required'` | add permission; JWT USER keeps access |
| `--org-scoped` create | `assertMember` | leave client `organizationId` |

## Options considered

| Option | Complexity | Layers | Migration | Clients | Notes |
|---|---|---|---|---|---|
| A Permission-gate self-service; JWT USER has perms | low | contracts+API | API keys with `llm.use` 403 | intended | chosen for F4 |
| B Reject all API keys on those routes | low | API | keys cannot opt in | stricter than needed | rejected |
| C Cookie sessions for F15 | high | web+API | logs users out | breaking | rejected |
| D Bind 127.0.0.1 always | low | main | breaks Docker/LAN | breaking | rejected; prod default only |

**Chosen:** A plus `API_HOST` (dev `0.0.0.0`, prod `127.0.0.1`), generic CONFLICT message, `OTP_AUTO_CREATE` default on. Leave F3/F15/F16/F17/F18/F21/F23 where closing them would break compatible usage.

**Why:** Owner asked compatible controls, not removal of starter flows.

## Contracts first

| Item | Name / path | Notes |
|---|---|---|
| Permission | `org.manage` | USER/OPS/ADMIN; org routes except public accept-invite |
| Permission | `notification.read` | USER/OPS/ADMIN |
| Permission | `device.manage` | USER/OPS/ADMIN |
| Permission | `apikey.manage` | USER/OPS/ADMIN; API keys still cannot mint keys (`platform === 'api'`) |
| Error codes | reuse `FORBIDDEN` `CONFLICT` `UNAUTHENTICATED` | |
| Paths | unchanged | |

## Data model / Prisma and migrations

No Prisma migration. API key permissions stay JSON. Device `token` column stays plaintext (FCM/Expo).

## Module slices and layers

HTTP adapters: permission on org/notification/device/api-key handlers. Auth application: generic CONFLICT; skip OTP auto-create when `OTP_AUTO_CREATE` is off. Config: `apiListenHost`, `otpAutoCreateEnabled`. Rust `main` uses the same listen-host rule.

## SDK / web-sdk / client surfaces

none — JWT USER already has the new permissions, so web/admin/mobile keep working without UI changes.

## Jobs / mail / realtime / notifications

none.

## Security and privacy

Scoped API keys no longer reach org/notification/device/api-key self-service unless those permissions are granted. Production listen defaults to loopback. Register still 409 (enumeration via status remains; message no longer says the account exists). OTP auto-create stays the default legitimate HK phone flow.

## Test plan

- [ ] USER JWT can `GET /v1/notifications` and `GET /v1/organizations`
- [ ] API key with only `llm.use` cannot list orgs, notifications, or devices (403)
- [ ] JWT USER can still mint an API key (`apikey.manage`)
- [ ] Duplicate email register → 409 `CONFLICT` without “Account already exists”
- [ ] `OTP_AUTO_CREATE=0` verify of unknown phone → 401, no user row
- [ ] Default OTP verify still creates USER
- [ ] `apiListenHost` development `0.0.0.0`; production `127.0.0.1`; `API_HOST` override
- [ ] Rust `listen_addr` matches that rule

## Verification commands

| Command | Expected result |
|---|---|
| `pnpm ysk-kit plan --check docs/plans/2026-12-13-api-security-followup.md` | ok |
| `pnpm layers` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0 |
| `pnpm gen:openapi` | `docs/openapi.yaml` updated if needed |
| `pnpm ysk-kit check agent` | ok |
| `pnpm ysk-kit check errors` | ok |
| `pnpm ysk-kit check docs-budget` | ok |
| `pnpm lint` | exit 0 |
| `cargo test` in rust-api template | exit 0 |

### Manual checks

- [ ] Envelope `{ ok, data }` / `{ ok, error }`
- [ ] Auth: USER JWT self-service; scoped API key 403 on org/notifications/devices

## Docs / changelog / changeset

- [ ] `SECURITY.md` / `.zh.md`, `docs/cli/env.md` / `.zh.md`, `.env.example`
- [ ] `CHANGELOG.md` / `.zh.md` v1.8.0 security
- [ ] Changeset lockstep minor

## Risks and rollback

API keys that relied on implicit access to org/inbox/devices get 403 — intended; mint those permissions explicitly. Production bind 127.0.0.1 needs `API_HOST=0.0.0.0` in Docker. Revert the PR if a product required loopback-off production without setting `API_HOST`.

## Task checklist

1. [ ] Contracts permissions
   - **Files:** `packages/contracts/src/enums/permission.ts`, contract/ui-logic tests
   - **Interface / contract / data:** four new `as const` permissions on USER/OPS/ADMIN
   - **Risk:** API keys minted with only `llm.use` / `file.upload` lose implicit org access
   - **Rollback:** revert permission gates
   - **Acceptance:** USER has the four; USER still lacks `user.list`
2. [ ] HTTP routers + auth + listen
   - **Files:** org/notification/device/api-key routers + capability templates; `auth-service`; `config`; `apps/api/src/main.ts`; rust `main.rs`/`lib.rs`
   - **Interface / contract / data:** `API_HOST`, `OTP_AUTO_CREATE`
   - **Risk:** Docker production silent bind
   - **Rollback:** revert env helpers
   - **Acceptance:** tests below green
3. [ ] Tests
   - **Files:** `apps/api/src/app.test.ts`, `packages/config/src/index.test.ts`, rust unit tests
   - **Interface / contract / data:** none
   - **Risk:** none
   - **Rollback:** delete tests
   - **Acceptance:** given/when/then cases pass on memory ports
4. [ ] Clients
   - **Files:** none
   - **Interface / contract / data:** none
   - **Risk:** none
   - **Rollback:** n/a
   - **Acceptance:** JWT USER still uses SDK as today
5. [ ] Verify
   - **Files:** none extra
   - **Interface / contract / data:** none
   - **Risk:** Node floor on this machine
   - **Rollback:** n/a
   - **Acceptance:** `pnpm ysk-kit verify --agent` green; rust template tests green
6. [ ] Docs
   - **Files:** SECURITY, env, CHANGELOG, changeset
   - **Interface / contract / data:** none
   - **Risk:** docs-budget
   - **Rollback:** revert docs
   - **Acceptance:** EN + zh pairs match; `plan --check` ok

## Open questions

none
