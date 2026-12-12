---
plan: full
---

# Plan: API security fixes (F1–F26)

Language: English `2026-12-12-api-security-fixes.md`

| | |
|---|---|
| **Slug** | `api-security-fixes` |
| **Date** | 2026-12-12 |
| **Status** | approved |
| **Canonical file** | `docs/plans/2026-12-12-api-security-fixes.md` |
| **Session pointer** | `/plan.md` (gitignored) |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-12-api-security-fixes.md`.

## Goal and user problem

Close every finding from the 2026-12-12 origin/main API security review (F1–F26 plus JWT `algorithms: ['HS256']`) without breaking legitimate starter/generator usage. Development defaults stay. Production rejects public JWT secrets, seeded admin (Rust), `RATE_LIMIT_MAX=0`, and unauthenticated metrics. Do not merge Version Packages PR #140 as the fix.

## Scope

- In: living Node API authz/authn, contracts permission `user.list`, rate-limit/proxy, OTP HMAC, session bind, Stripe return-URL allowlist and subscription webhooks, RPC URL/redirect hardening, generators (`--org-scoped`, Rust CORS/JWT/seed/suspend), docs, local gates.
- Out: merging #140; cookie session migration; changing Compose local passwords; removing SMS OTP signup; deploying hosts.

## Non-goals

- Out: new envelope exceptions; forcing httpOnly cookies; blocking operator RFC1918 RPC URLs; production-only npm publish if Actions quota is exhausted.

## Assumptions

- Kit is not a deployed product (`docs/agent/NOW.md` hosts unset).
- npm consumers get the fix on the next lockstep publish (1.8.0 once security lands on main), not via #140 alone.
- `TRUST_PROXY` defaults off; operators behind a reverse proxy set it.

## Affected flavors / presets / capabilities

| Axis | Value | Notes |
|---|---|---|
| Flavor | kit itself + saas/desktop/gateway/trading/rust templates | |
| Preset | full / thin | thin still has auth |
| Capabilities | identity, team, billing, llm, files, rpc, push | |

## Current state and reuse

| Path | Symbol | Reuse as |
|---|---|---|
| `packages/contracts/src/enums/permission.ts` | `ROLE_PERMISSIONS` | add `user.list` |
| `apps/api/.../user-router.ts` | `userHandlers.list` | add `permission` |
| `packages/auth` | JWT/OTP/refresh | HMAC OTP + alg pin |
| `packages/config` | `assertProductionSecrets` | RATE_LIMIT_MAX, TRUST_PROXY |
| `organization-service.requireMember` | membership | generator pattern |
| `verifyStripeSignature` | HMAC + skew | keep; extend event types |

## Options considered

| Option | Complexity | Layers | Migration | Clients | Notes |
|---|---|---|---|---|---|
| A Cookie sessions for F15 | high | API+web | logs users out | breaking | rejected |
| B Gate `GET /v1/users` with `user.list` | low | contracts+API+UI | USER 403 | intended | chosen |
| C Remove SMS register | low | auth | breaks HK OTP signup | breaking | rejected; add IP path limits |

**Chosen:** B plus compatible tightenings (OTP dual-verify, session lookup optional on adapters, RPC scheme/redirect without blocking operator http localhost).  
**Why:** Owner asked every finding closed without breaking legitimate flows.

## Contracts first

| Item | Name / path | Notes |
|---|---|---|
| Permission | `user.list` | OPS + ADMIN; USER omitted |
| Helper | `canAssignUserRole` | rank USER < OPS < ADMIN |
| DTO | Checkout/Portal URLs | stay `z.string().url()`; origin check in application |
| Error codes | reuse `FORBIDDEN` `UNAUTHENTICATED` `RATE_LIMITED` `VALIDATION_FAILED` | |
| Paths | unchanged | list still `GET /v1/users` |

## Data model / Prisma and migrations

No Prisma migration. Session `findById` uses existing `Session.id`. OTP hash column stays string (HMAC hex; legacy SHA-256 still accepted). Device `token` column unchanged (push needs it); logs redact `token`/`code`.

## Module slices and layers

Identity application: role cap, OTP pepper = `JWT_SECRET`, register timing, OTP still creates USER. HTTP adapters: session lookup callback, trust-proxy IP, OTP path limit, local PUT prefix `sub/`, metrics bearer in production. Billing: allowlisted return URLs; `payment_status`; `customer.subscription.deleted`/`updated`; optional Stripe cancel. Organizations: `findByStripeCustomerId`. Generators: org membership port; Rust production JWT/seed/CORS/list/suspend.

## SDK / web-sdk / client surfaces

`useUsers({ enabled })` when role has `user.list`. No cookie store change. Token-store comment + SECURITY.md.

## Jobs / mail / realtime / notifications

Admin OTP still in email job `vars.code` (mailer needs plaintext). Logger redacts `code`/`vars.code`/`RPC_API_KEY`. Socket.IO handshake IP bucket.

## Security and privacy

Authz on directory and role assignment. Tenancy on `--org-scoped`. Secrets: OTP HMAC, JWT alg, Rust prod reject. Rate limits: ignore XFF unless `TRUST_PROXY`. Webhooks: signature stays; fulfilment events expanded. Desktop unchanged (`safeStorage`).

## Test plan

- [x] USER `GET /v1/users` → 403; OPS/ADMIN 200
- [x] OPS cannot create ADMIN; ADMIN can
- [x] API key with only `llm.use` cannot list users
- [x] OTP HMAC matches; legacy SHA-256 still verifies
- [x] Logout then access JWT → 401 when session lookup wired
- [x] XFF ignored unless trustProxy
- [x] Production `RATE_LIMIT_MAX=0` throws
- [x] Stripe origin reject; subscription.deleted cancels
- [x] RPC `file:` / metadata blocked; `https://rpc-eth.example.com` still works; redirect not followed
- [x] `--org-scoped` create without membership → FORBIDDEN
- [x] Rust: production weak JWT refused; USER cannot list; OPS cannot suspend

## Verification commands

| Command | Expected result |
|---|---|
| `pnpm ysk-kit plan --check docs/plans/2026-12-12-api-security-fixes.md` | ok |
| `pnpm layers` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0 |
| `pnpm gen:openapi` | `docs/openapi.yaml` updated |
| `pnpm ysk-kit check agent` | ok |
| `pnpm ysk-kit check errors` | ok |
| `pnpm ysk-kit check docs-budget` | ok |
| `pnpm lint` | exit 0 |

### Manual checks

- [ ] Envelope `{ ok, data }` / `{ ok, error }`
- [ ] Auth roles: USER no directory; OPS list+create USER; ADMIN list+create+suspend
- [ ] UI Users page does not query list without `user.list`

## Docs / changelog / changeset

- [ ] `SECURITY.md` / `.zh.md`, `docs/cli/env.md` / `.zh.md`
- [ ] `CHANGELOG.md` / `.zh.md` Unreleased or v1.8.0 security section
- [ ] Changeset lockstep minor
- [ ] Compose comment: local-only credentials

## Risks and rollback

USER clients that called `GET /v1/users` get 403 — intended. Revert the PR if a product required a global directory for USER. OTP dual-hash means one release of mixed hashes; rollback still verifies both.

## Task checklist

1. [x] Contracts `user.list` + `canAssignUserRole`
2. [x] Auth JWT alg, OTP HMAC, session findById, production config
3. [x] HTTP/API/UI/generators/RPC/Stripe/docs
4. [x] Tests + `pnpm ysk-kit verify --agent`
5. [ ] PR; merge only after local gates green; do not merge #140

## Open questions

- none — owner instructed to implement all findings with compatible defaults.
