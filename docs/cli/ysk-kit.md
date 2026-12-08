# `ysk-kit`

Language: [中文](ysk-kit.zh.md) · English

Generator binary at `tooling/ysk-cli`. Commands: `ysk-kit` and alias `yskk`. Invoke with `pnpm ysk-kit …` from the product root (or `pnpm --filter @ysk-kit/cli start …`).

```text
pnpm ysk-kit add module <kebab-name> [--prisma] [--sqlx] [--web] [--no-web] [--crud] [--org-scoped] [--fields <spec>]
pnpm ysk-kit add route <module> <action> [--method GET|POST|PATCH|DELETE] [--path /v1/...]
pnpm ysk-kit add <capability>
pnpm ysk-kit context [--module <name>] [--contracts] [--json]
pnpm ysk-kit verify [--agent] [--changed] [--json]
pnpm ysk-kit generate openapi
pnpm ysk-kit generate rust-contracts
pnpm ysk-kit upgrade [--dry-run]
  pnpm ysk-kit check agent
  pnpm ysk-kit check errors
  pnpm ysk-kit check docs-budget
  pnpm ysk-kit check logs [--file <jsonl>]
  pnpm ysk-kit check supply [--json] [--repo-only] [--online]
  pnpm ysk-kit doctor [--json]
  pnpm ysk-kit plan <kebab-slug> [--date YYYY-MM-DD] [--force] [--lean] [--full] [--zh]
  pnpm ysk-kit plan --check <file>
```

Environment: `YSK_ROOT` — product root to patch. Defaults to this kit when unset.

## `ysk-kit add module`

Writes one hexagonal HTTP slice. Name must match `^[a-z][a-z0-9-]*$` (example: `booking`, `inventory-item`). The URL is `/v1/<name>`. The Prisma model is PascalCase of that name.

| Flag | Default | Effect |
|---|---|---|
| `--prisma` | off | Merge a model into `apps/api/prisma/schema.prisma` and write `modules/<name>/prisma/<name>.prisma` |
| `--sqlx` | off | Scaffold Rust `crates/{domain,application,infra,api}` slice files and an SQLx migration when `crates/` is present (`--runtime rust`) |
| `--crud` | off | Generate full 5-endpoint CRUD (`list`, `get`, `create`, `update`, `remove`) instead of `list` + `create` only |
| `--fields <spec>` | `title:string,body:string` | Comma-separated field spec (`title:string,amount:int,active:boolean,dueAt:datetime?,status:enum(DRAFT\|PAID)`) emitted across Zod DTOs, Prisma/SQLx, service, memory repo, and UI |
| `--org-scoped` | off | Include `organizationId` tenancy isolation and membership checks in `application/` |
| `--web` | on | Write `apps/web/src/features/<name>/<name>-page.tsx` |
| `--no-web` | — | Skip the Vite page |

Files created (skipped if they already exist):

| Path | Role |
|---|---|
| `packages/contracts/src/dto/<name>.ts` | DTO + commands + `as const` enums |
| `packages/contracts/src/api/<name>.ts` | `defineContract` routes, `OkSchema` / `ErrSchema` |
| `apps/api/src/modules/<name>/domain/` | Repository port |
| `apps/api/src/modules/<name>/application/` | Service |
| `apps/api/src/modules/<name>/infra/` | Memory + Prisma repos, `HttpHandler` map, Express register, service test |
| `packages/sdk/src/resources/<name>.ts` | `client.<name>.list/create` |
| `packages/web-sdk/src/<name>-hooks.ts` | `useList` / `useCreate` |

When the files exist, the command also patches `appContract`, `apps/api/src/app.ts`, `app-fastify.ts`, `composition.ts`, `main.ts`, and `create-memory-input.ts`. Express routers are mounted before `errorHandler`. A second run on the same name is a no-op for existing files.

After generate: edit the Prisma/SQLx model if you need more fields, put rules in `application/`, then:

```bash
pnpm db:migrate
pnpm ysk-kit verify --agent
```

Recipe: [add-module](../recipes/add-module.md).

## `ysk-kit add route`

Wires a single endpoint (`<action>`) onto an existing module across `packages/contracts/src/api/<module>.ts`, `apps/api/src/modules/<module>/application/`, `infra/`, and `packages/sdk/src/resources/<module>.ts`.

```text
pnpm ysk-kit add route <module> <action> [--method GET|POST|PATCH|DELETE] [--path /v1/...]
```

## `ysk-kit context`

Prints a compact (~1–2 KiB), deterministic, zero-LLM index of the workspace (enums, DTOs, `defineContract` routes, Prisma/SQLx models, module ports/services, SDK resources, and active skills) so AI agents orient without reading dozens of files.

```text
pnpm ysk-kit context
pnpm ysk-kit context --module identity
pnpm ysk-kit context --contracts
pnpm ysk-kit context --json
```

| Flag | Effect |
|---|---|
| `--module <name>` | Scope output to one module's DTOs, routes, ports, and files |
| `--contracts` | Print only contract enums, DTOs, error codes, and routes |
| `--json` | Emit machine-readable JSON |

## `ysk-kit verify`

Runs the full verification chain (`pnpm layers`, `pnpm typecheck`, `pnpm test`, `pnpm gen:openapi`, `check agent`, `check errors`, `check docs-budget`, plus `cargo test --workspace` when `Cargo.toml` exists) with RTK-style output compression: a single summary line when green, or deduplicated `file:line` diagnostics when red.

```text
pnpm ysk-kit verify --agent
pnpm ysk-kit verify --agent --changed
pnpm ysk-kit verify --json
```

| Flag | Effect |
|---|---|
| `--agent` | Compress runner logs to one pass line or deduplicated `file:line` errors |
| `--changed` | Scope `turbo typecheck` and `turbo test` to packages modified since `HEAD` / `origin/main` during inner-loop edits |
| `--json` | Emit `{ ok, durationMs, steps, errors }` |

## `ysk-kit add <capability>`

Merges a catalogued platform capability. Unknown names throw `unknown capability`. Alias: `org` → `team`.

| Capability | What it adds |
|---|---|
| `auth` | Session / OTP Prisma, `JWT_*`, `OTP_TTL_SECONDS`, `TWILIO_*`, `@ysk-kit/auth` |
| `rbac` | Permissions already live in `ROLE_PERMISSIONS`; no files copied |
| `audit-log` | Audit Prisma fragment |
| `storage` | FileObject fragment, `S3_*`, `@ysk-kit/storage` |
| `i18n` | `@ysk-kit/i18n` (default locale zh-HK) |
| `jobs` | `REDIS_URL`, `@ysk-kit/jobs` |
| `mail` | `SMTP_URL`, `MAIL_FROM`, `@ysk-kit/mail` |
| `notifications` | In-app notification routes |
| `llm` | `LlmUsage`, source tree + Express/Fastify/composition/SDK/web patches, `LLM_*` / `XAI_API_KEY` |
| `websocket` | `@ysk-kit/realtime`, patches `composition.ts` with `createRealtimeFromEnv` |
| `push` | Device fragment, source tree + worker patch, `EXPO_ACCESS_TOKEN`, `FCM_*` |
| `mobile` | Points at `apps/mobile` Expo template |
| `team` | Organization + Membership fragment, source tree + web and Expo org screens |
| `apikey` | ApiKey fragment |
| `crypto` | `CRYPTO_MASTER_KEY`, `@ysk-kit/crypto` |
| `rpc` | `RPC_HTTP_URL`, `RPC_WS_URL`, `RPC_API_KEY`, `@ysk-kit/rpc` (pairs with `ysk-server` 10-chain RPC Gateway) |
| `billing` | Subscription + `ProcessedWebhookEvent` on Organization; **requires `team` first** |

For `llm`, `team`, `billing`, and `push`, the command copies `tooling/ysk-cli/templates/capabilities/<name>/` when the product does not already contain the skip token (`createLlmService`, `createOrganizationService`, `createBillingService`, `createDeviceService`) in `app.ts` or `composition.ts`. This repository already wires those services, so a second add is a no-op.

`ysk-kit add billing` throws if `schema.prisma` has no `model Organization`. Run `pnpm ysk-kit add team` first.

Every add merges missing Prisma fragments, `.env.example` keys, and `apps/api` workspace dependencies. It does not run `prisma migrate`.

Recipe: [add-capability](../recipes/add-capability.md).

## `ysk-kit generate openapi`

Reads `appContract` (`defineContract`) and writes full-fidelity OpenAPI 3.1 `docs/openapi.yaml` (including `OkSchema` / `ErrSchema` response JSON Schemas, `path` and exploded `query` parameters, and `BearerAuth` security). Equivalent: `pnpm gen:openapi`.

## `ysk-kit generate rust-contracts`

Generates `crates/contracts/src/generated.rs` (`serde` structs, enums, and route constants) directly from `@ysk-kit/contracts` so `--runtime rust` backends stay lockstep with TypeScript contracts.

```text
pnpm ysk-kit generate rust-contracts
```

## `ysk-kit upgrade`

Copies **allowlisted guardrail files** from the kit checkout that contains this CLI into the product root (`YSK_ROOT`, default this repository).

```text
pnpm ysk-kit upgrade
pnpm ysk-kit upgrade --dry-run
```

| Flag | Effect |
|---|---|
| `--dry-run` | Print `will copy` / `skip` / `will write agent stubs` / `will write .ysk-kit.json` without writing files |

Overwritten paths: `AGENTS.md`, `AGENTS.zh.md`, `CLAUDE.md`, `GEMINI.md`, `.dependency-cruiser.cjs`, `packages/typescript-config/`, `packages/biome-config/`, `docs/skills/`, `docs/plans/` (template + README), `.agents/`, `.gemini/`, `.github/copilot-instructions.md`, `.github/instructions/`. Directory copies skip `node_modules` and `dist`. Missing kit paths are skipped. Workspace products also receive skill wrappers generated from `tooling/ysk-cli/templates/agent/` into `.agents/skills/`, `.claude/skills/`, `.cursor/skills/`, `.grok/skills/`, plus scoped `.cursor/rules/*.mdc` files.

Left alone: `apps/**`, `modules/**`, product DTOs, product `README.md`, `.env`, Prisma migrations, `docs/openapi.yaml`.

After a successful run, `.ysk-kit.json` `version` is set to the current kit version; `flavor`, `preset`, and `db` are kept. If the marker is missing, the command still runs when `pnpm-workspace.yaml` or `AGENTS.md` exists, then writes a marker (`unknown` for unset flavor/preset/db). Otherwise it throws and asks for a product root or `YSK_ROOT`.

Apply a newer kit by running **that kit’s** CLI:

```bash
YSK_ROOT=/path/to/your-product pnpm ysk-kit upgrade
```

Guide: [Refreshing a generated product](../guides/upgrade.md).

## `ysk-kit check agent`

Scans the product root (`YSK_ROOT`, default this repository) for typical broken patches. Text scan only: no database, no typecheck.

```text
pnpm ysk-kit check agent
```

Exit 0 prints `ysk-kit check agent: ok`. Exit 1 prints one line per finding: `rule  file:line`.

| Rule | Where | What it flags |
|---|---|---|
| `no-ts-enum` | `apps/**`, `packages/**`, `modules/**` (`.ts` / `.tsx`) | TypeScript `enum` / `const enum` |
| `clients-no-prisma` | `apps/web`, `apps/admin`, `apps/mobile`, `apps/desktop` | Import of `@prisma/client`, `@ysk-kit/db-prisma`, `apps/api/src/generated`, or `generated/prisma` |
| `clients-no-raw-fetch` | Same four client apps | `fetch(` |
| `pointer-agents-md` | `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.gemini/settings.json`, `.cursor/rules/*.mdc`, `.github/instructions/*.instructions.md`, skill `SKILL.md` copies | File exists and does not contain `AGENTS.md` |
| `skill-drift` | `.agents/skills`, `.claude/skills`, `.cursor/skills`, `.grok/skills`, and kit templates when present | A copy is missing or differs |
| `agents-md-budget` | Every `AGENTS.md` under the product root | Combined UTF-8 size exceeds 24 KiB |
| `docs-budget` | README Unreleased, CHANGELOG new zone, `plan: lean` files, git index | Unreleased cell over 800 characters; forbidden phrases between `<!-- docs-budget-new -->` and `<!-- docs-budget-legacy -->`; lean plan over 8 KiB; git-added `docs/qa/**/*.png` |
| `rust-sidecar-boundary` | `crates/ysk-sidecar/Cargo.toml` and the create-app crate template when present | Depends on axum / actix-web / warp; README omits `ICryptoPort`; `unsafe` in `src/main.rs` |
| `rust-layer-boundary` | `crates/domain/src/**`, `crates/application/src/**` when present | Imports `axum::`, `sqlx::`, `ysk_infra::`, `ysk_api::`, or uses `unsafe` |

Skipped: `*.test.ts` / `*.test.tsx`, comment lines, `node_modules`, `dist`, `generated`, `coverage`. Prisma schema `enum UserStatus` in `.prisma` files is not TypeScript and is not scanned.

Allowlisted raw `fetch`: `apps/admin/src/features/queues/queues-page.tsx` (Bull Board HTML probe). `@ysk-kit/sdk` HTTP lives under `packages/sdk` and is not a client app.

Testing: [testing guide](../guides/testing.md).

## `ysk-kit check errors`

Scans source for high-signal error-handling mistakes. Text scan only.

```text
pnpm ysk-kit check errors
```

Exit 0 prints `ysk-kit check errors: ok`. Exit 1 prints one line per finding: `rule  file:line`.

| Rule | Where | What it flags |
|---|---|---|
| `application-throw-plain-error` | `**/application/**` (`.ts` / `.tsx`) | `throw new Error(` — throw `AppError` instead |
| `console-in-api` | `apps/api/**` | `console.log` / `console.error` / `console.warn` / `console.debug` / `console.info` |
| `log-process-env` | `apps/**`, `packages/**` | `JSON.stringify(process.env)` or `logger.*(… process.env` |
| `rust-handler-unwrap` | `crates/api/src/**` (non-test `.rs`) | `.unwrap()` in Axum handlers — return `ApiError` instead |

Skipped: `*.test.ts` / `*.test.tsx`, comment lines, `node_modules`, `dist`, `generated`, `coverage`. Allowlisted console: `apps/api/src/infra/seed.ts`. CI runs this scan. Doctor reports findings as **warnings**. Procedure: [error-log-review](../skills/error-log-review.md).

## `ysk-kit check logs`

Validates captured **Pino JSON lines** (stdin or `--file`). Not for pino-pretty / development colour logs.

```text
pnpm ysk-kit check logs --file /tmp/api.jsonl
NODE_ENV=production pnpm --filter @ysk-kit/api start | pnpm ysk-kit check logs
```

Exit 1 on a secret literal (`sk_live` / `sk_test` / `rk_` / `whsec_` / `"otp":` not `[Redacted]`) or an ERROR line missing `requestId` / `reqId`. Prints a summary with ERROR and INTERNAL counts. Not part of the default verify chain — run it when you have JSONL. Recipe: [review error logs](../recipes/review-error-logs.md).

## `ysk-kit check supply`

Inventories third-party runtimes and pins, then matches them against the vendored catalog in `@ysk-kit/cli`. Text scan plus optional `pnpm audit --json`. No Trivy.

```text
pnpm ysk-kit check supply
pnpm ysk-kit check supply --repo-only
pnpm ysk-kit check supply --repo-only --online
pnpm ysk-kit check supply --json
```

Exit 0 prints `ysk-kit check supply: ok` (kernel reminders may print first as warnings). Exit 1 prints one line per failing finding. `--json` prints `{ ok, catalogUpdated, inventory, findings }`.

| Flag | Effect |
|---|---|
| `--json` | Machine-readable report for agents |
| `--repo-only` | Skip host PHP and kernel; still check the Node running the CLI plus repo pins. CI uses this |
| `--online` | Spawn `pnpm audit --json` and honor `auditConfig.ignoreGhsas`. Off by default so Vitest stays offline |

| Rule | What it flags |
|---|---|
| `runtime-below-floor` | Host/CLI Node, PHP, or Rust (`rust-toolchain.toml` / `rustc`) below the catalog line min (CVE-2026-123863 / CVE-2026-111497, php2shell, Rust floor) |
| `constraint-below-floor` | `engines.node` or composer `require.php` still allows a vulnerable patch |
| `runtime-eol` | PHP ≤8.1 (no upstream fix) |
| `compromised-package` | Lockfile name@version in the catalog IOC seed |
| `audit-advisory` | `--online` GHSA not ignored |
| `action-unpinned` | GitHub Action `uses:` without a 40-character SHA |
| `image-unpinned` | Compose image tag missing or `latest` (`mysql:8.4` is fine) |
| `kernel-advisory` | Linux host reminder (warn-only; not a fail) |

Doctor reports a Node runtime floor miss as an **error**. CI runs `--repo-only --online` instead of raw `pnpm audit`. Procedure: [supply-scan](../skills/supply-scan.md). Recipe: [scan supply](../recipes/scan-supply.md).

## `ysk-kit check docs-budget`

Fails on README Unreleased cells over 800 characters, forbidden phrases in the CHANGELOG zone between `<!-- docs-budget-new -->` and `<!-- docs-budget-legacy -->`, a `plan: lean` file over 8 KiB, or a git-added `docs/qa/**/*.png`. Also runs as `check agent` rule `docs-budget`.

```text
pnpm ysk-kit check docs-budget
```

Exit 0 prints `ysk-kit check docs-budget: ok`.

## `ysk-kit plan`

Writes a feature plan. Default is English lean from [docs/plans/_template-lean.md](../plans/_template-lean.md) (`plan: lean`, six sections).

```text
pnpm ysk-kit plan <kebab-slug>
pnpm ysk-kit plan <kebab-slug> --full
pnpm ysk-kit plan <kebab-slug> --zh
pnpm ysk-kit plan <kebab-slug> --date 2026-10-06
pnpm ysk-kit plan <kebab-slug> --force
pnpm ysk-kit plan --check docs/plans/2026-10-06-<slug>.md
```

| Flag | Effect |
|---|---|
| `--date YYYY-MM-DD` | Calendar day in the filename. Default: today (local) |
| `--force` | Overwrite an existing dated file |
| `--lean` | Explicit lean (the default). Cannot combine with `--full` |
| `--full` | 19-section template (`plan: full`) |
| `--zh` | Also write the Chinese pair |
| `--check <file>` | Exit 1 if a required heading is missing. `plan: lean` uses lean headings; unmarked and old files use full headings. Empty bodies and `none` / `n/a` pass |

Creates `docs/plans/<date>-<slug>.md` and a root `plan.md` pointer (gitignored). `--zh` also writes `.zh.md`. Slug must match `^[a-z][a-z0-9-]*$`. Procedure: [plan-feature](../skills/plan-feature.md). Template sections: [docs/plans/README.md](../plans/README.md).

## `ysk-kit doctor`

Checks a generated product and prints a fix for each problem. `YSK_ROOT` selects the product (default: this repository). Guardrails are compared with the kit checkout that contains this CLI, the same source `upgrade` copies from.

```text
pnpm ysk-kit doctor
pnpm ysk-kit doctor --json
```

Exit 0 when every check is `ok` or `warn`. Exit 1 when any check is `error`. `--json` prints `{ ok, errors, warnings, checks }` and does not include secret values.

| Check | Error | Warning | What to do |
|---|---|---|---|
| `engines` | Node or pnpm misses `package.json` `engines`, or `pnpm` is not on `PATH` | `packageManager` pin differs from `pnpm --version`, or `engines` is absent | Install Node 26 and run `corepack enable && corepack prepare pnpm@12.26.0 --activate` |
| `env` | An API product is missing `DATABASE_URL` or `JWT_SECRET` | `static-web3` is missing `API_PUBLIC_URL` or `WEB_PUBLIC_URL`; `php-bridge` is missing `API_PUBLIC_URL` | `cp .env.example .env` and set the keys. Public URLs and the PHP bridge have localhost defaults, so those are warnings |
| `secrets` | `NODE_ENV=production` with a placeholder `JWT_SECRET`, a secret shorter than 8 characters, example seed passwords in production, or `CRYPTO_MASTER_KEY` that is not 64 hex characters | Example `JWT_SECRET` in development, a secret shorter than 32 characters, or an empty `CRYPTO_MASTER_KEY` in production | `openssl rand -base64 32` for `JWT_SECRET`. `openssl rand -hex 32` for `CRYPTO_MASTER_KEY` |
| `database` | The server is unreachable, the SQLite file is missing, or Prisma migrations are not applied | — | `pnpm db:migrate` in development, or `pnpm --filter @ysk-kit/api prisma:migrate:deploy` in production. Skipped when `apps/api/prisma/schema.prisma` is absent (`static-web3`, `php-bridge`) |
| `rules` | Allowlisted guardrail files differ from this kit | Files match and `.ysk-kit.json` is missing or its `version` is behind this kit | `pnpm ysk-kit upgrade` |
| `agent` | `check agent` reported a finding | — | Same rules as [`ysk-kit check agent`](#ysk-kit-check-agent) |
| `errors` | — | `check errors` reported a finding | Throw `AppError` from `application/`, do not `console.log` in `apps/api` (except seed), and do not log `process.env`. See [`ysk-kit check errors`](#ysk-kit-check-errors) |
| `supply` | Running Node is below the catalog floor | — | Install Node ≥26.13.1. See [`ysk-kit check supply`](#ysk-kit-check-supply) |

SQLite is opened with Node's `node:sqlite` (`_prisma_migrations` where `finished_at` is set and `rolled_back_at` is null). MySQL and PostgreSQL run `prisma migrate status` in `apps/api`. Connection strings are redacted in the report.

`rules` uses the same paths as `upgrade`. Workspace products also compare `.cursor/rules/*.mdc` and skill wrappers (`.agents/skills` always; other skill trees when they exist). A non-workspace product (`php-bridge`) skips this check.
