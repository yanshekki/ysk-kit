# Changelog

Language: [中文](history.zh.md) · English

Phase diary of how this kit was built. The versioned product changelog is [CHANGELOG.md](../CHANGELOG.md). The root README shows only the latest three versions. Current behaviour is defined by [architecture.md](architecture.md) and the guides. Agents do not need this file to write a feature.

Releases are labelled Phase 1 … Phase 52, then semver from v1.0.0.

**Phase 1:** pnpm + Turborepo + Biome, `@ysk-kit/contracts` (Zod 4 + ts-rest), envelope `{ok,data}/{ok,error}`, domain-kernel, Express 5 adapter and composition root, Prisma MySQL, Vite web/admin, Expo mobile skeleton, `@ysk-kit/sdk` + `@ysk-kit/web-sdk`, `@ysk-kit/ui-logic`, `ysk-kit add module`, `create-ysk-app --flavor saas`, CI, Docker Compose, dependency-cruiser, enum-drift tests.

**Phase 2:** JWT + refresh sessions, email register/login, `+852` OTP (dev log sender), RBAC `ROLE_PERMISSIONS`, audit log, `/ready` + `/metrics`, local file presign, `@ysk-kit/i18n`, web/admin login. Users API requires a session.

**Phase 3:** BullMQ jobs (`@ysk-kit/jobs`, memory in tests), mail port (log + SMTP), welcome + password-reset mail, in-app notifications, S3-compatible storage when `S3_*` is set, `pnpm worker`.

**Phase 4:** `@ysk-kit/llm` OpenAI-compatible client (SpaceXAI / `https://api.x.ai/v1`, model `grok-4.7`) + `LlmUsage` table; `POST /v1/llm/complete` envelope; `POST /v1/llm/stream` SSE; Socket.IO realtime + `notification.created`.

**Phase 5:** `@ysk-kit/push` (log + Expo Push API), `Device` + `/v1/me/devices`, `push.send` after `notification.create`, SDK `DevicePort`/`FilePickerPort`, mobile login/home/inbox + EAS.

**Phase 6:** Organization + Membership + email invite (`OrgRole` OWNER/ADMIN/MEMBER; platform `User.role` stays global). `POST /v1/users/:id/suspend`. Invite tokens hashed.

**Phase 7:** `ysk-kit add` is an idempotent merge (Prisma fragment, User fields, `.env.example`, API workspace deps). `ysk-kit add module` wires `appContract` + route registration. PM2 `ecosystem.config.cjs` runs API (`RUN_WORKERS=0`) and worker.

**Phase 8:** Socket.IO Redis adapter (key `ysk-socket.io`) on the API when `REDIS_URL` is set; standalone worker emits via `@socket.io/redis-emitter`.

**Phase 9:** `apps/desktop` Electron + Vite (`platform: desktop`, `safeStorage` TokenStore). `create-ysk-app --flavor desktop` keeps api+desktop. Prisma stays in the API.

**Phase 10:** Framework-free `HttpHandler` maps in `@ysk-kit/api-http`. `@ysk-kit/api-fastify` serves the same contracts (`HTTP_ADAPTER=fastify`). Express 5 remains default.

**Phase 11:** `@ysk-kit/crypto` AES-256-GCM; `@ysk-kit/apikey` hashed `ysk_live_` tokens. `POST/GET/DELETE /v1/me/api-keys`. Machine Bearer cannot mint keys.

**Phase 12:** Public `@ysk-kit/*` libraries emit `dist/` and set `publishConfig` for GitHub Packages. Changesets ignore apps.

**Phase 13:** `create-ysk-app --flavor gateway` copies api + admin, skips web/mobile/desktop.

**Phase 14:** `create-ysk-app --flavor php-bridge` writes OpenAPI + envelope-aware TypeScript/PHP clients (no Node apps).

**Phase 15:** `create-ysk-app --flavor trading` copies api + web, skips admin/mobile/desktop. Worker is the existing BullMQ process.

**Phase 16:** `create-ysk-app --flavor static-web3` copies web only (no API). Optional remote `API_PUBLIC_URL`.

**Phase 17:** Web/admin on Vite 8. Mobile on Expo 57 / RN 0.86 / React 19.2. Desktop Vite 7.

**Phase 18:** Admin email OTP (`POST /v1/auth/admin/otp/request|verify`) for existing ACTIVE ADMIN. Password login remains.

**Phase 19:** Twilio `IOtpSender` via Messages REST. `TWILIO_*` required in production; development keeps the log sender. Adapter does not log the OTP code.

**Phase 20:** FCM HTTP v1 for non-Expo device tokens when `FCM_*` is set. Expo Push API unchanged. `UNREGISTERED` / `NOT_FOUND` → `invalid-token`.

**Phase 21:** Billing stub — `BILLING_PLANS` free/pro, `Subscription` table, log `IBillingPort`, `GET/POST /v1/billing/*`. `ysk-kit add billing`.

**Phase 22:** Bull Board at `/admin/queues` when BullMQ is on (ADMIN JWT). Express.

**Phase 23:** Optional OpenTelemetry traces via `OTEL_EXPORTER_OTLP_ENDPOINT`. HTTP auto-instrumentation when enabled. pino + Prometheus `/metrics` unchanged.

**Phase 24:** Stripe Checkout adapter when `STRIPE_SECRET_KEY` + `STRIPE_PRICE_PRO` are set (pending until `POST /v1/billing/webhook`). Log adapter still activates immediately.

**Phase 25:** `POST /v1/billing/portal`. Stores `Subscription.stripeCustomerId` from Checkout webhook.

**Phase 26:** `GET /v1/billing/invoices` from Stripe when a customer id exists; otherwise `[]`.

**Phase 27:** `GET /v1/billing/invoices/:id/pdf` HTTP 302 to Stripe `invoice_pdf` after customer ownership check.

**Phase 28:** `ysk-kit add llm|push|websocket` match team: Prisma fragments, skip when already wired, string-patch `app.ts` / `composition.ts`.

**Phase 29:** Fastify Bull Board at `/admin/queues` when BullMQ is on (ADMIN JWT). Same path and 401/403 envelope as Express.

**Phase 30:** pino mixin copies active span `trace_id` / `span_id`. Logger stays OTel-free.

**Phase 31:** Standalone worker calls `startOtelFromEnv` (`instrumentHttp: false`, default service name `ysk-worker`).

**Phase 32:** Optional Jaeger in Compose (`jaegertracing/jaeger:2.21.0`). Opt-in `docker compose up -d jaeger`.

**Phase 33:** Optional OTLP metrics via `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` (separate from traces).

**Phase 34:** Job handlers run inside `withJobSpan` (`job.name` attribute). `@ysk-kit/jobs` stays OTel-free.

**Phase 35:** Fastify `onResponse` writes access logs through the composition pino logger. Built-in Fastify logger stays off.

**Phase 36:** Organisation billing + seats + Stripe Tax. `Subscription` is per organisation; `stripeCustomerId` lives on `Organization`.

**Phase 37:** HTTP security headers + in-memory IP rate limit. Public Scalar UI at `GET /docs` and `GET /openapi.json`. Optional Prometheus + Grafana in Compose. Web organisation billing page. Admin audit, API keys, queues probe.

**Phase 38:** Version wave to current stable: Node 24, pnpm 12.8.1, TypeScript 6.0.3, Vitest 5, Prisma 7.10.0 with `@prisma/adapter-mariadb`. Electron 44 + electron-vite 5 + desktop Vite 7. Web/admin Vite 8. Compose Redis 8.10, Postgres 18, Jaeger 2.21.0, Prometheus v3.15.0, Grafana 13.2.3. MySQL 8.4 LTS, Expo 57, `@ts-rest/core` 3.53.0-rc.1.

**Phase 39:** Agent law (`AGENTS.md`) + architecture/history split. `ysk-kit add module` clones a complete hexagonal slice. This repository does not mount a demo `notes` HTTP route; `modules/notes` documents the generator shape.

**Phase 40:** `create-ysk-app --preset thin|full` (default thin) copies the living tree then strips llm / billing / organizations / devices. `ysk-kit add llm|team|billing|push` copies source trees and patches Express, Fastify, composition, main, SDK, web-sdk, and the web router. CI job `thin-smoke` uses sqlite + `--no-admin --no-mobile`.

**Phase 41:** `@ysk-kit/ui` AppShell / PageHeader / EmptyState / ErrorBanner / FormField / Spinner. `pnpm db:seed` at `apps/api/src/infra/seed.ts`. Web login Testing Library. CI job `e2e` runs one Chromium Playwright smoke against MySQL 8.4.

**Phase 42:** Public bilingual documentation (English `.md` + Hong Kong written Chinese `.zh.md`), agent skills, and full CLI manuals. `ysk` and `create-ysk-app` print command help. Generated products receive `README.md` and `README.zh.md`.

**Phase 43:** `.ysk-kit.json` origin marker on every `create-ysk-app` flavor. `ysk upgrade [--dry-run]` copies allowlisted guardrails (agent law, skills, TypeScript and Biome config, dependency-cruiser) from the kit checkout into the product. Daily path is copy-tree plus upgrade.

**Phase 44:** `ysk-kit check agent` flags TypeScript `enum`, Prisma imports in web/admin/mobile/desktop, and raw `fetch` in those apps. Fixtures prove the scanner fails on those patches. Biome `style.noEnum` is error. CI `check` and `thin-smoke` run the scan.

**Phase 45:** `create-ysk-app` prompts on a TTY for omitted name, flavor, preset, database, admin, and mobile. `--yes` / `-y` and non-TTY (CI) never prompt. Flags already passed are not asked again.

**Phase 46:** Expo organisation list, detail (members / invite / leave), and accept-invite screens on `apps/mobile`, wired through `@ysk-kit/sdk` `organizations` and `orgRoleCan`. `--preset thin` strips them; `ysk-kit add team` restores them when `apps/mobile` exists.

**Phase 47:** Worked-example applicator `@ysk-kit/examples` plus gold tutorial `clinic-booking` (overlay, bilingual steps, expected envelopes, Playwright screenshots). Living kit still does not mount industry routes. `ysk-kit add module` and capability Express patches mount routers before `errorHandler`.

**Phase 48:** Worked examples `crm-contacts` (contact + follow-up) and `inventory-stock` (sku + stock-move). Dual-module memory harness shares the parent repository through `patches.json`.

**Phase 49:** Worked examples `helpdesk-tickets` (`ysk-kit add team`, tickets scoped to an organisation) and `membership-club` (team then billing; log checkout URL, capture does not click Checkout). Team Organization fragment includes `stripeCustomerId` so a dest without billing still typechecks.

**Phase 50:** Worked examples `course-enrollment` (quota + unique email) and `invoice-quotes` (amounts in HKD cents, DRAFT → SENT → ACCEPTED).

**Phase 51:** Worked examples `event-rsvp`, `job-board` (unpublished apply is CONFLICT), and `field-work-orders` (`ysk-kit add push`, assign enqueues `work.assigned` into Inbox). Catalogue of ten systems is available. CI `example-smoke` is a 10-slug matrix (`fail-fast: false`). Capture walks `capture.json` on ports 13001 / 15173. `ysk-kit add` on a sqlite dest strips `@db` native types (Device.token). Thin + mobile Expo app typechecks without organisation screens. `ysk-kit add push` returns `push` from the memory harness.

Cursor/Grok skill wrappers live in `tooling/ysk-cli/templates/agent/` and are written to gitignored `.cursor/` and `.grok/` by `create-ysk-app` and `ysk-kit upgrade`. `.gitignore` also covers `.env.*` (keeps `.env.example`), editor trees, and `*.pem` / `*.key`.

**Phase 52:** CI green on sqlite dests (all three Prisma adapters in the lockfile), create-app Vitest 30s timeout, Release gated to GitHub owner `ysk`, e2e API via `tsx`. `pnpm test:coverage` reports Vitest v8 coverage (95% configured). Shared web-storage token store and Prisma id-cursor helper. Thin dest SDK tests cover remaining resources; optional llm/billing/orgs/devices tests stay on the living kit.

**v1.0.0:** Workspace scope `@ysk-kit/*`. Public packages publish to npmjs org `ysk-kit`. GitHub Releases stay on `yanshekki/ysk-kit`. `create-ysk-app` from the registry downloads the matching GitHub tag tarball. GitHub Packages is unused.

**v1.0.1:** CLI binary is `ysk-kit` with alias `yskk`. The `ysk` command is no longer the generator. Release skips npm publish when those versions are already on the registry. README Author matches ysk-omni.

**v1.0.2:** Safe dependency refresh (Biome 2.5.15, Turborepo 2.11.6, Vitest 5.0.3, Vite 8.3.2 on web/admin, React 19.2.8, Expo 57.0.26, Electron 44.5.1, Redis 8.10.2). pnpm overrides move `deepmerge-ts` to 8.0.2, `mariadb` to 3.4.7, and `mysql2` to 3.24.5. Held: TypeScript 7, Prisma 8 release candidate, desktop Vite 7 (electron-vite 5), `@ts-rest/core` 3.53.0-rc.1, React 19.3 (React Native 0.86). Production `JWT_SECRET` must be at least 32 characters. `create-ysk-app` downloads the commit archive for the tag. Rate limit uses Redis when `REDIS_URL` is set. Actions are pinned to commit SHAs and npm publish requests provenance. Turborepo `agentGuidance` is off so this repo's `AGENTS.md` stays the agent law.

**Phase 53:** `ysk-kit doctor` (`--json`) checks engines, required env, insecure defaults, database reachability and migrations, guardrail drift against `upgrade`, and `check agent`. Exit 1 on errors. CI `flavor-smoke` generates every flavor at `thin` and `full` (sqlite) and runs install, typecheck, test, and build, with pnpm and Electron caches. `pnpm release:publish` also sets `NPM_CONFIG_PROVENANCE=true` (the release workflow already requests provenance and `id-token: write` since v1.0.2; a static registry credential still authenticates). [ADR 0001](adr/0001-ts-rest.md) keeps `@ts-rest/core` at `3.53.0-rc.1` and records the v2 exit; a contracts test fails if that pin moves. Owner steps for npm Trusted Publishing are in [workspace scripts](cli/workspace-scripts.md). The pending changeset is a minor on every public package, so the next publish is 1.1.0, and `changeset version` copies that version into the root `package.json`. The release action sets `create-github-releases: false`, so publish does not open a GitHub Release per package. `pnpm release:publish` now runs `pnpm publish --provenance` itself and fails the job unless `npm view` sees each version: `changeset publish` had treated pnpm's exit 0 as success while the install packument still hid 1.1.0.

**v1.1.1:** Weekly maintenance for 2026-10-04. pnpm 12.9.0 (the 12.9.0 `pnpm login` redirect no longer forwards credentials; 12.9.1 is still inside the 24-hour release-age window). Turborepo 2.11.7, pino 10.4.0, `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` 3.1146.0, `@tanstack/react-query` 5.104.1, supertest 7.3.1, `@types/node` 24.19.1. `ysk-kit doctor` quotes the product's `packageManager` pin in the engines fix. Audit ignores stay for uuid 7 via Expo `xcode` (GHSA-w5hq-g745-h8pq). New accepts, both with no patched npm release: node-forge 1.4.0 via Expo CLI code signing (GHSA-86w9-cpqp-85rv) and braces 3.0.3 via Metro's file map (GHSA-vfj7-8cjw-p6xm). Overrides stay on `deepmerge-ts` 8.0.2, `mariadb` 3.4.7 (Prisma adapter declares 3.4.5), and `mysql2` 3.24.5. Held: TypeScript 7.0.2, `@types/node` 26 (engines are Node 24), Prisma 8.0.0-rc.19, desktop Vite 7.3.6 with `@vitejs/plugin-react` 5 (electron-vite 5 peers Vite 5–7), Expo 57.0.26 / React Native 0.86.3 / React 19.2.8 (Expo SDK 58 targets React Native 0.88, which is still a release candidate), `@ts-rest/core` 3.53.0-rc.1. `prom-client` 15.1.3 is deprecated in favour of `@prometheus-io/client` and stays until that client replaces the `/metrics` registry. Compose images are unchanged: MySQL 8.4 (patch 8.4.11 on the floating tag), Redis 8.10.2, Jaeger 2.21.0, Prometheus v3.15.0, Grafana 13.2.3. Actions stay on the current commit SHAs. README and README.zh.md version cells match the published kit version. `pnpm version:packages` copies `@ysk-kit/create-app`'s version into those cells as well as the root `package.json`. The pending changeset is a patch on every public package, so the next publish is 1.1.1.

**v1.1.2:** npm publish uses Trusted Publishing only. The release workflow keeps `id-token: write` and provenance, and does not pass a static npm credential. `actions/setup-node` does not receive `registry-url` or `scope`, so it does not write a registry auth line that would override OIDC. `.github/publish-packages.mjs` exits when the OIDC token is unavailable. Post-publish `npm view` verification stays. The product release remains one annotated tag `vX.Y.Z`.

**v1.3.0:** Desktop Vite 7.3.6 → 8.3.2 with electron-vite 6.0.0-beta.8 (beta; peers Vite 6–8). Web/admin were already on Vite 8.3.2. Supersedes Dependabot #36.

**v1.4.0:** Mobile Expo 57.0.26 → 58.0.7 (npm `next`; `latest` still 57.0.27) with expo-secure-store ~58.0.2, expo-status-bar ~58.0.3, React Native 0.88.0-rc.4, and React 19.3.0 workspace-wide. Supersedes Dependabot #35. v1.3.0 shipped desktop Vite 8 (#41 / #44).

**v1.5.0:** Kit runtime is Node 26 (Current, not LTS as of 2026-10-11). `engines.node` `>=26.0.0`, GitHub Actions `node-version: 26`, `@types/node` ^26.6.5. Coordinated bump supersedes Dependabot #38 (types-only). v1.3.0 shipped desktop Vite 8 (#41 / #44). v1.4.0 shipped Expo SDK 58 (#42 / #45). Dest products on Node 24 fail `ysk-kit doctor` engines.

**v1.6.0:** Interactive `create-ysk-app` numbered guided wizard (best-for / avoid-when / confirm-before-write). Flavor input accepts 1–6 and slugs. TTY English only. `--yes` / non-TTY silent. Tauri/Flutter/KMP remain deferred (ADR 0002).

**v1.6.1:** Re-check of stable versions (2026-10-15). electron-vite 6.0.0 (`latest`; was beta.8). React Native 0.88.0 (`latest`; was rc.4). Expo 58.0.10 still `next`. pnpm 12.11.2, Vite 8.3.4, Vitest 5.0.5, OTEL 2.12.0 / 0.223.0, Jaeger 2.22.0, Grafana 13.2.4. Held: TypeScript 6.0.3, Prisma 7.10.0, `@ts-rest/core` 3.53.0-rc.1, Node 26 Current, Expo `latest` 57.

**v1.6.2:** Structured Pino ERROR for INTERNAL/5xx (`requestId` + `error.code`), bounded `ysk_http_errors_total`, `ysk-kit check errors` / `check logs`, skill `error-log-review`.

**v1.6.3:** Stable-only weekly bumps (2026-10-18): pnpm 12.14.0, turbo 2.11.9, React 19.3.1, Prisma 7.10.1 (not 8 RC), BullMQ 6.3.16, Electron 44.9.0, Expo 58.0.14. Skill `i18n-localize`. AGENTS coding-tools table polish. `.nvmrc` 26. MySQL 8.4.11. Held: TypeScript 6.0.3, Prisma 8 RC, Electron 45 beta.

**v1.6.4:** `ysk-kit check supply` (vendored catalog 2026-10-21), `engines.node` `>=26.12.1`, php-bridge `>=8.2.35`, override `launch-editor` 2.14.2. Skill `supply-scan`.

**v1.7.2:** Stable-only weekly (2026-12-06). pnpm 12.26.0, Vite 8.4.1, Expo 58.1.1, Electron 45.6.1, Biome 2.6.10, Playwright 1.65.2, TanStack Query 5.108.5, Router 1.171.0, BullMQ 6.7.12, AWS SDK 3.1185.0, jose 6.3.0, nodemailer 10.6.3, Redis 8.12.1-alpine, setup-node v7.2.0, OTEL 3.1.2 / 0.302.0. Overrides: undici 7.30.5, effect 3.22.6, mysql2 3.26.1, source-map-js 1.3.0. Held: TypeScript 7, Prisma 8 RC, pnpm 12.27.0 (`next-12`).

**v1.7.1:** Complete bilingual documentation, CLI `--help`, agent template, and package README sync for dual-runtime Rust, `defineContract`, and token-lean CLI commands. `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` `^3.1180.0`. `flavor-smoke.sh` router sync and `rust-smoke` CI cache isolation.

**v1.7.0:** Selectable Node.js and Rust 2024 backend runtimes (`create-ysk-app --runtime node|rust` with hexagonal `Axum 0.8` + `SQLx 0.8` + in-memory ports; [ADR 0003](adr/0003-dual-runtime-rust.md)). In-tree `defineContract` replaces `@ts-rest/core` ([ADR 0001](adr/0001-ts-rest.md)). Full OpenAPI 3.1 response/parameter schemas, `createContractClient` / `createContractHooks`, and `application-no-infra` layer rule. Token-lean CLI (`ysk-kit context`, `ysk-kit verify --agent --changed`, `add module --crud --fields --org-scoped --sqlx`, `add route`, `generate rust-contracts`). CI adds `rust-smoke`.

**v1.6.15:** Stable-only weekly (2026-11-29). pnpm 12.23.0, Vite 8.4.0, Expo 58.1.0, Electron 45.5.0, Biome 2.6.9, Vitest 5.1.2, TanStack Query 5.108.4, BullMQ 6.7.10, AWS SDK 3.1179.0, Grafana 13.3.2, Redis 8.12.0-alpine, node-forge 1.4.4. Coding-tools: Copilot `.github/skills` (no mirror). Held: TypeScript 7, Prisma 8 RC, pnpm 12.24.0 (`next-12`), undici 8, seroval 1.8.

**v1.6.14:** Stable-only weekly (2026-11-22). turbo 2.11.13, Expo 58.0.26, Vitest 5.1.1, jose 6.2.18, nodemailer 10.6.1, BullMQ 6.7.8, `@bull-board/*` 9.14.0, AWS SDK 3.1175.0, TanStack Query 5.108.2, dependency-cruiser 18.8.0, source-map-js 1.2.4. Supply catalog PHP floors 8.2.36 / 8.3.37 / 8.4.28 / 8.5.13 plus catalog-only 8.6.0 (`updated` 2026-11-22). php-bridge `>=8.2.36`. pnpm stays 12.21.0. Held: TypeScript 7, Prisma 8 RC, pnpm 12.22.0 (`next-12`), undici 8, seroval 1.8.

**v1.6.11:** Stable-only weekly (2026-11-15). `engines.node` `>=26.13.1`. Supply catalog floors 26.13.1 / 24.22.3 / 22.23.5 (`updated` 2026-11-15; keep CVE-2026-111497). pnpm 12.21.0, turbo 2.11.11, Expo 58.0.25, Electron 44.11.3, Vite 8.3.8, plugin-react 6.3.0, jose 6.2.17, `@bull-board/*` 9.13.1, nodemailer 10.5.0, AWS SDK 3.1169.0, BullMQ 6.7.6, Playwright 1.65.1, `@fastify/cors` 11.4.3. Compose Grafana 13.3.1. Optional OTEL `sdk-trace-*` 2.12.1. Held: Electron 45, Biome 2.6, TypeScript 7, Prisma 8 RC, OpenTelemetry majors. No AGENTS or skill churn.

**v1.6.10:** `create-ysk-app --with-rust-sidecar` dest-only `ICryptoPort` crate (private stdio). Not a flavor. ADR 0002 addendum. `@ysk-kit/crypto` `createStdioCryptoPort`. `check agent` `rust-sidecar-boundary`.

**v1.6.9:** Stable-only weekly (2026-11-08). pnpm 12.18.0 (`latest` = `latest-12` = `next-12`). Expo 58.0.23, Electron 44.10.2, Vite 8.3.6, jose 6.2.15, `@bull-board/*` 9.11.0, nodemailer 10.4.0, AWS SDK 3.1164.0, TanStack Query 5.107.1, BullMQ 6.7.2, Vitest 5.1.0, Playwright 1.65.0. Compose Jaeger 2.23.0, Prometheus v3.16.0, Grafana 13.3.0. Overrides: node-forge 1.4.3, undici 7.30.2, mariadb 3.5.5. Audit ignores now only glob 13 and minimatch 10. Held: Electron 45, Biome 2.6, TypeScript 7, Prisma 8 RC, OpenTelemetry majors. No AGENTS or skill churn.

**v1.6.8:** Skill `clarify-feature`: at most five kit-native questions before plan approval; fold answers into the dated plan pair. Path card `docs/plans/sdd-path.md` (lean / full). No Spec Kit CLI and no `.specify/`.

**v1.6.7:** Stable-only weekly (2026-11-01). `engines.node` `>=26.13.0` (supply floor stays 26.12.1). pnpm 12.16.1, Expo 58.0.22, Electron 44.10.1, React Native 0.88.1, BullMQ 6.5.3, nodemailer 10.3.1. Compose Redis 8.10.3, Grafana 13.2.5. Held: Electron 45, Biome 2.6, TypeScript 7, Prisma 8 RC, OpenTelemetry majors.

**v1.6.6:** Skill `audit-slice`: scoped Staff / Security / QA orchestrator for a git diff or named module. Doctor + engines (not USB/Cypress/Jest); dead-code candidates (do not delete during review); security delegates; test-plan headings, Vitest only if asked. Review ≠ merge.

**v1.6.5:** Stable-only weekly bumps (2026-10-25): pnpm 12.15.0, turbo 2.11.10, BullMQ 6.4.2, nodemailer 10.2.1, Electron 44.9.3, Expo 58.0.19, Vite 8.3.5. Skill `upgrade-kit`. AGENTS Claude / Cursor Cloud / landscape polish. MySQL 8.4.13. Prometheus v3.15.1. Overrides: body-parser 2.4.0, undici 7.30.1, fast-uri 3.1.9/4.2.3. Ignore Expo CLI zod 3 (GHSA-mrhx-c7xc-m3w5). Held: Electron 45.0.0 (stable; major), TypeScript 6.0.3, Prisma 8 RC.
