# @ysk-kit/api-express

## 1.8.0

### Minor Changes

- 28140e0: Empty `API_HOST` binds `0.0.0.0` in production (including PM2) so existing reverse proxies, containers, and other hosts keep reaching port 3001. Set `API_HOST=127.0.0.1` for loopback-only.
- b9f21fd: Harden API authz/authn and related packages: `user.list` directory gate, role-assignment cap, org-scoped membership, HMAC OTP with legacy SHA-256 dual-verify, session-bound access JWT, production rate-limit/metrics/JWT/seed guards, TRUST_PROXY-off XFF, Stripe return-URL allowlist and subscription webhooks, RPC scheme/redirect/key redaction, HS256 algorithm pin, and compatible localStorage/Compose defaults.
- 3c02a5d: Compatible security follow-up: self-service permissions so scoped API keys cannot reach org/notification/device/api-key routes; `API_HOST` listen defaults; generic register `CONFLICT`; optional `OTP_AUTO_CREATE=0`.
- 3914f4f: Add `@ysk-kit/rpc` multi-chain JSON-RPC 2.0, REST, and WSS gateway client port (`IRpcClientPort`, `createRpcClient`, `createRpcClientFromEnv`, `asEip1193Provider`, and `createMemoryRpcClient`), `ysk-kit add rpc` capability, enhanced `static-web3` and `trading` scaffolds, and bilingual `ysk-server` 10-chain RPC Gateway recipes alongside the 2026-12-06 / 2026-12-08 stable upgrades: pnpm 12.26.0, turbo 2.11.14, Vite 8.4.1, `@vitejs/plugin-react` 6.3.1, Expo 58.1.1, Electron 45.6.1, Biome 2.6.10, Playwright 1.65.2, TanStack Query 5.108.6, TanStack Router 1.171.0, `@testing-library/user-event` 14.6.14, BullMQ 6.7.13, AWS SDK S3 3.1185.0, tailwind-merge 3.7.3, ioredis ^6.1.1, jose 6.3.0, nodemailer 10.6.4, OpenTelemetry SDK 3.1.2 / instrumentation 0.302.0, Compose Redis 8.12.1-alpine, `actions/setup-node` v7.2.0, supply catalog `2026-12-08`, and overrides (`source-map-js` 1.3.0, `mysql2` 3.26.1, `effect` 3.22.6, `undici` 7.30.5). Held: TypeScript 7, Prisma 8 RC, pnpm 12.27.0 (`next-12`).

### Patch Changes

- Updated dependencies [28140e0]
- Updated dependencies [b9f21fd]
- Updated dependencies [3c02a5d]
- Updated dependencies [3914f4f]
  - @ysk-kit/api-http@1.8.0
  - @ysk-kit/apikey@1.8.0
  - @ysk-kit/auth@1.8.0
  - @ysk-kit/contracts@1.8.0
  - @ysk-kit/domain-kernel@1.8.0

## 1.7.1

### Patch Changes

- Align bilingual public manuals, CLI help, agent templates, and package READMEs with v1.7 dual-runtime Rust (`--runtime node|rust`), in-tree `defineContract`, and token-lean CLI commands; bump `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` (`^3.1180.0`), and add `rust-smoke` CI coverage.
- Updated dependencies
  - @ysk-kit/api-http@1.7.1
  - @ysk-kit/apikey@1.7.1
  - @ysk-kit/auth@1.7.1
  - @ysk-kit/contracts@1.7.1
  - @ysk-kit/domain-kernel@1.7.1

## 1.7.0

### Minor Changes

- Selectable Node.js and Rust 2024 backend runtimes (`create-ysk-app --runtime node|rust` with hexagonal `Axum 0.8` + `SQLx 0.8` + in-memory ports), token-lean agent CLI (`ysk-kit context`, `ysk-kit verify --agent --changed`, `ysk-kit add module --crud --fields --org-scoped --sqlx`, `ysk-kit add route`, `ysk-kit generate rust-contracts`), in-tree `defineContract` replacing `@ts-rest/core` (ADR 0001 v2 exit), full-fidelity OpenAPI 3.1 response/parameter schemas, contract-driven `createContractClient`, and transitive security overrides.

### Patch Changes

- Updated dependencies
  - @ysk-kit/api-http@1.7.0
  - @ysk-kit/apikey@1.7.0
  - @ysk-kit/auth@1.7.0
  - @ysk-kit/contracts@1.7.0
  - @ysk-kit/domain-kernel@1.7.0

## 1.6.15

### Patch Changes

- 00b6989: Lockstep patch for the 2026-11-29 stable weekly. pnpm 12.23.0 (`latest` = `latest-12`; skip `next-12` 12.24.0; re-resolve lockfile after platform variants were removed). Vite 8.4.0. Expo 58.1.0 (`expo-secure-store` 58.0.3, `expo-status-bar` 58.0.5). Electron 45.5.0. Biome 2.6.9. Vitest / `@vitest/coverage-v8` 5.1.2. dependency-cruiser 18.9.0. TanStack Query 5.108.4. BullMQ 6.7.10. AWS SDK S3 3.1179.0. tailwind-merge 3.7.1. `@changesets/cli` 3.1.0. `@types/node` 26.6.11. `@types/react` 19.3.3. ioredis ^6.1.0. Compose Grafana 13.3.2 (CVE-2026-107561, CVE-2026-88960) and Redis 8.12.0-alpine. Override `node-forge` 1.4.4 (GHSA-w73w-hhm4-q25p) and `fast-uri@4` 4.2.4. Compose MySQL drops removed `default-authentication-plugin` (8.4.13.1 rejects it). Coding-tools table: Copilot official `.github/skills` (no kit mirror); Cursor also loads Claude/Codex skill dirs; Grok Build Discovery still does not list GEMINI.md. Absorbs Dependabot #127–#129 (Query at 5.108.4). Held: TypeScript 7, Prisma 8 RC, undici 8, seroval 1.8, effect 4, RN 0.89 RC, Fastify 6 alpha, Electron 46 alpha, Playwright 1.66 alpha, pnpm 12.24.0 (`next-12`). Audit ignores stay GHSA-3g3m and GHSA-g3hv (glob 13 / minimatch 10 via Expo CLI).
- Updated dependencies [00b6989]
  - @ysk-kit/api-http@1.6.15
  - @ysk-kit/apikey@1.6.15
  - @ysk-kit/auth@1.6.15
  - @ysk-kit/contracts@1.6.15
  - @ysk-kit/domain-kernel@1.6.15

## 1.6.14

### Patch Changes

- d2e1d2c: Lockstep patch for the 2026-11-22 stable weekly. turbo 2.11.13, dependency-cruiser 18.8.0, Vitest / `@vitest/coverage-v8` 5.1.1, Expo 58.0.26 (`expo-secure-store` 58.0.3, `expo-status-bar` 58.0.5), `@bull-board/*` 9.14.0, BullMQ 6.7.8, TanStack Query 5.108.2, jose 6.2.18, nodemailer 10.6.1, AWS SDK S3 3.1175.0, `source-map-js` override 1.2.4, web/admin `@testing-library/user-event` 14.6.13. Supply catalog PHP floors 8.2.36 / 8.3.37 / 8.4.28 / 8.5.13 (`updated` 2026-11-22) from the php.net 2026-11-19 security releases; keep CVE-2026-109618 / CVE-2026-109619 and add the official 8.5.13 IDs; catalog-only PHP 8.6.0 line. php-bridge `require.php` is `>=8.2.36` (8.2 security floor, not an 8.6 retarget). Node floors stay 26.13.1 / 24.22.3 / 22.23.5. Override `effect` 3.22.5 for GHSA-7589-6fvf-x4pw (Prisma 7.10 pins 3.20.0; stay on 3.x). pnpm stays 12.21.0 (`12.22.0` is `next-12` only). Coding-tools table: Grok Build no longer claims GEMINI.md; Copilot and Gemini CLI load `.agents/skills/`. Held: TypeScript 7, Prisma 8 RC, undici 8, seroval 1.8, Vite 8.4 beta, RN 0.89 RC, Fastify 6 alpha, Electron 46 alpha, Playwright 1.66 alpha. Audit ignores stay GHSA-3g3m and GHSA-g3hv (glob 13 / minimatch 10 via Expo CLI).
- Updated dependencies [d2e1d2c]
  - @ysk-kit/api-http@1.6.14
  - @ysk-kit/apikey@1.6.14
  - @ysk-kit/auth@1.6.14
  - @ysk-kit/contracts@1.6.14
  - @ysk-kit/domain-kernel@1.6.14

## 1.6.13

### Patch Changes

- 828cea0: Electron 45.4.1, Biome 2.6.8, user-event 14.6.13, and a coordinated OpenTelemetry 3.1.1 / 0.301.2 / api 1.10.0 graph. CI thin-smoke checks the four skill routers.
- Updated dependencies [828cea0]
  - @ysk-kit/api-http@1.6.13
  - @ysk-kit/apikey@1.6.13
  - @ysk-kit/auth@1.6.13
  - @ysk-kit/contracts@1.6.13
  - @ysk-kit/domain-kernel@1.6.13

## 1.6.12

### Patch Changes

- 633ddd1: Lean plans by default, `check docs-budget`, four agent skill routers, and a shorter `AGENTS.md`.
- Updated dependencies [633ddd1]
  - @ysk-kit/api-http@1.6.12
  - @ysk-kit/apikey@1.6.12
  - @ysk-kit/auth@1.6.12
  - @ysk-kit/contracts@1.6.12
  - @ysk-kit/domain-kernel@1.6.12

## 1.6.11

### Patch Changes

- 511106a: Lockstep patch for the 2026-11-15 stable weekly. `engines.node` is `>=26.13.1` (Node 26.13.1 LTS Lithium security release). Supply catalog floors are 26.13.1 / 24.22.3 / 22.23.5 (`updated` 2026-11-15); keep CVE-2026-111497 and add the 26.13.1 http2/tls IDs (CVE-2026-123863, 123864, 123865, 123866, 123872, 123874, 126051 and siblings). pnpm is 12.21.0 (`latest` = `latest-12` = `next-12`). Electron 44.11.3 (45 stays held), Expo 58.0.25, Vite 8.3.8, `@vitejs/plugin-react` 6.3.0, jose 6.2.17, `@bull-board/*` 9.13.1 (coordinated; supersedes Dependabot #104), nodemailer 10.5.0, AWS SDK 3.1169.0, BullMQ 6.7.6, Playwright 1.65.1, `@fastify/cors` 11.4.3, turbo 2.11.11. Optional OpenTelemetry `sdk-trace-base` / `sdk-trace-node` 2.12.1 (`latest-2`; non-deprecated patch; `latest` remains 2.12.0). Compose Grafana 13.3.1 (CVE-2026-102589, 107509, 110992, 111024, 13721, 14242). CI `pnpm/action-setup` stays v6.1.1. `pnpm audit` currently reports one ignored moderate (minimatch 10 / GHSA-g3hv); glob is 14.0.4 so GHSA-3g3m is not matching, ignore entry kept. Held: Electron 45, Biome 2.6, TypeScript 7, Prisma 8 RC, OpenTelemetry majors (#100–#107 / #81), undici 8, seroval 1.8. No AGENTS or skill churn.
- Updated dependencies [511106a]
  - @ysk-kit/api-http@1.6.11
  - @ysk-kit/apikey@1.6.11
  - @ysk-kit/auth@1.6.11
  - @ysk-kit/contracts@1.6.11
  - @ysk-kit/domain-kernel@1.6.11

## 1.6.10

### Patch Changes

- 5c08b5a: Opt-in `create-ysk-app --with-rust-sidecar` copies a dest-only `ICryptoPort` crate (private stdio, not a flavor). `@ysk-kit/crypto` exports `createStdioCryptoPort` and v1 blob constants. `doctor` / `check agent` detect `CRYPTO_ADAPTER=rust` and `rust-sidecar-boundary`.
- Updated dependencies [5c08b5a]
  - @ysk-kit/api-http@1.6.10
  - @ysk-kit/apikey@1.6.10
  - @ysk-kit/auth@1.6.10
  - @ysk-kit/contracts@1.6.10
  - @ysk-kit/domain-kernel@1.6.10

## 1.6.9

### Patch Changes

- 60e66a0: Lockstep patch for the 2026-11-08 stable weekly. pnpm is 12.18.0 (`latest` = `latest-12` = `next-12`). Electron 44.10.2 (45 stays held), Expo 58.0.23, Vite 8.3.6, jose 6.2.15, `@bull-board/*` 9.11.0 (coordinated; supersedes Dependabot #93), nodemailer 10.4.0, AWS SDK 3.1164.0, TanStack Query 5.107.1, BullMQ 6.7.2, Vitest 5.1.0, Playwright 1.65.0, Fastify 5.12.8, `@fastify/cors` 11.4.1, OpenTelemetry semantic-conventions 1.45.0. Overrides: node-forge 1.4.3, undici 7.30.2, mariadb 3.5.5. Compose Jaeger 2.23.0, Prometheus v3.16.0, Grafana 13.3.0. CI `pnpm/action-setup` v6.1.1. `pnpm audit` no longer reports GHSA-86w9 / GHSA-w5hq / GHSA-vfj7 / GHSA-mrhx / GHSA-gcqx; remaining ignores are glob 13 and minimatch 10. Held: Electron 45, Biome 2.6, TypeScript 7, Prisma 8 RC, and OpenTelemetry majors (#80–#86).
- Updated dependencies [60e66a0]
  - @ysk-kit/api-http@1.6.9
  - @ysk-kit/apikey@1.6.9
  - @ysk-kit/auth@1.6.9
  - @ysk-kit/contracts@1.6.9
  - @ysk-kit/domain-kernel@1.6.9

## 1.6.8

### Patch Changes

- 5325ab9: Add the clarify-feature skill (at most five questions before plan approval) and the lean/full SDD path card. No Spec Kit CLI and no .specify/.
- Updated dependencies [5325ab9]
  - @ysk-kit/api-http@1.6.8
  - @ysk-kit/apikey@1.6.8
  - @ysk-kit/auth@1.6.8
  - @ysk-kit/contracts@1.6.8
  - @ysk-kit/domain-kernel@1.6.8

## 1.6.7

### Patch Changes

- 098fcd4: Lockstep patch for the 2026-11-01 stable weekly. `engines.node` is `>=26.13.0` (Node 26.13.0 LTS Lithium; the supply catalog floor stays 26.12.1 for CVE-2026-111497). pnpm is 12.16.1 (`latest`; 12.17.0 is `next-12`). Electron 44.10.1 (45 stays held), Expo 58.0.22, React Native 0.88.1, BullMQ 6.5.3, nodemailer 10.3.1, AWS SDK 3.1161.0, jose 6.2.14, TanStack Query 5.105.0, `@types/node` 26.6.6, and OpenTelemetry semantic-conventions 1.44.0. Overrides: node-forge 1.4.2, seroval 1.6.12, qs 6.17.1. Compose Redis 8.10.3 and Grafana 13.2.5. Held: Electron 45, Biome 2.6, TypeScript 7, Prisma 8 RC, and OpenTelemetry majors (#80–#86). No compatible patch for glob 13, minimatch 10, or deepmerge 4.3.1.
- Updated dependencies [098fcd4]
  - @ysk-kit/api-http@1.6.7
  - @ysk-kit/apikey@1.6.7
  - @ysk-kit/auth@1.6.7
  - @ysk-kit/contracts@1.6.7
  - @ysk-kit/domain-kernel@1.6.7

## 1.6.6

### Patch Changes

- ae7bc50: Add the audit-slice staff/QA orchestrator skill (scoped diff or named module; plan tests; do not delete during review).
- Updated dependencies [ae7bc50]
  - @ysk-kit/api-http@1.6.6
  - @ysk-kit/apikey@1.6.6
  - @ysk-kit/auth@1.6.6
  - @ysk-kit/contracts@1.6.6
  - @ysk-kit/domain-kernel@1.6.6

## 1.6.5

### Patch Changes

- ac3c2b4: Lockstep patch for stable-only weekly bumps (pnpm 12.15.0, turbo 2.11.10, BullMQ 6.4.2, nodemailer 10.2.1, Electron 44.9.3 not 45, Expo 58.0.19) plus the upgrade-kit skill, AGENTS Claude/Cursor Cloud polish, and advisory overrides (body-parser 2.4.0, undici 7.30.1, fast-uri 3.1.9/4.2.3). Held: Electron 45 (stable major), TypeScript 7, Prisma 8 RC. Expo CLI zod 3 ignored (no patched 3.x).
- Updated dependencies [ac3c2b4]
  - @ysk-kit/api-http@1.6.5
  - @ysk-kit/apikey@1.6.5
  - @ysk-kit/auth@1.6.5
  - @ysk-kit/contracts@1.6.5
  - @ysk-kit/domain-kernel@1.6.5

## 1.6.4

### Patch Changes

- 66b78bf: Add ysk-kit check supply and the supply-scan skill, and raise Node/PHP floors for the October 2026 runtime advisories.
- Updated dependencies [66b78bf]
  - @ysk-kit/api-http@1.6.4
  - @ysk-kit/apikey@1.6.4
  - @ysk-kit/auth@1.6.4
  - @ysk-kit/contracts@1.6.4
  - @ysk-kit/domain-kernel@1.6.4

## 1.6.3

### Patch Changes

- f1d7bb1: Lockstep patch for stable-only weekly bumps (pnpm 12.14.0, turbo 2.11.9, React 19.3.1, Prisma 7.10.1 not 8 RC, BullMQ 6.3.16, Electron 44.9.0, Expo 58.0.14) plus the i18n-localize skill and AGENTS coding-tools table polish. Held: TypeScript 7, Prisma 8 RC.
- Updated dependencies [f1d7bb1]
  - @ysk-kit/api-http@1.6.3
  - @ysk-kit/apikey@1.6.3
  - @ysk-kit/auth@1.6.3
  - @ysk-kit/contracts@1.6.3
  - @ysk-kit/domain-kernel@1.6.3

## 1.6.2

### Patch Changes

- 1d9ca64: Log INTERNAL/5xx as structured Pino ERROR with requestId, add bounded ysk_http_errors_total, copy envelope requestId onto AppError/SDK/ErrorBanner, and ship ysk-kit check errors / check logs plus the error-log-review skill.
- Updated dependencies [1d9ca64]
  - @ysk-kit/api-http@1.6.2
  - @ysk-kit/apikey@1.6.2
  - @ysk-kit/auth@1.6.2
  - @ysk-kit/contracts@1.6.2
  - @ysk-kit/domain-kernel@1.6.2

## 1.6.1

### Patch Changes

- cc38a7d: Lockstep patch after re-checking stable versions: electron-vite 6.0.0 (npm latest; was 6.0.0-beta.8), React Native 0.88.0 (npm latest; was 0.88.0-rc.4) including Expo CLI @react-native/* overrides, Expo 58.0.10 (still npm next), pnpm 12.11.2, Vite 8.3.4, Vitest 5.0.5, OpenTelemetry 2.12.0 / 0.223.0. Held: TypeScript 6.0.3, Prisma 7.10.0, @ts-rest/core 3.53.0-rc.1. Supersedes Dependabot #53–#63.
- Updated dependencies [cc38a7d]
  - @ysk-kit/api-http@1.6.1
  - @ysk-kit/apikey@1.6.1
  - @ysk-kit/auth@1.6.1
  - @ysk-kit/contracts@1.6.1
  - @ysk-kit/domain-kernel@1.6.1

## 1.6.0

### Minor Changes

- f29245c: Interactive create-ysk-app numbered guided wizard: best-for / avoid-when / tradeoffs, confirm-before-write, numbers and flavor slugs. TTY English only. --yes / non-TTY stay silent. Lockstep minor toward v1.6.0.

### Patch Changes

- Updated dependencies [f29245c]
  - @ysk-kit/api-http@1.6.0
  - @ysk-kit/apikey@1.6.0
  - @ysk-kit/auth@1.6.0
  - @ysk-kit/contracts@1.6.0
  - @ysk-kit/domain-kernel@1.6.0

## 1.5.2

### Patch Changes

- bd40225: Docs only: bilingual worked recipes for admin dual-pane layout, PHP OpenAPI / php-bridge clients, vertical TDD, and tenancy debug. Living testing / architecture / flavors guides and indexes point at them. No runtime, OpenAPI, or extra flavors.
- Updated dependencies [bd40225]
  - @ysk-kit/api-http@1.5.2
  - @ysk-kit/apikey@1.5.2
  - @ysk-kit/auth@1.5.2
  - @ysk-kit/contracts@1.5.2
  - @ysk-kit/domain-kernel@1.5.2

## 1.5.1

### Patch Changes

- d88e385: Docs and skills only: polyglot-clients ADR plus flavors language-choice table; bilingual layout-system skill; vertical TDD, debug hypotheses, and security supply-chain polish. No runtime, codegen, or extra flavors.
- Updated dependencies [d88e385]
  - @ysk-kit/api-http@1.5.1
  - @ysk-kit/apikey@1.5.1
  - @ysk-kit/auth@1.5.1
  - @ysk-kit/contracts@1.5.1
  - @ysk-kit/domain-kernel@1.5.1

## 1.5.0

### Minor Changes

- 02df7fe: Lockstep minor for Node 26 (Current) as the kit runtime: `engines.node` `>=26.0.0`, GitHub Actions `node-version: 26`, and `@types/node` ^26.6.5. Supersedes Dependabot #38 (types-only). v1.3.0 shipped desktop Vite 8 (#41 / #44). v1.4.0 shipped Expo SDK 58 (#42 / #45).

### Patch Changes

- Updated dependencies [02df7fe]
  - @ysk-kit/api-http@1.5.0
  - @ysk-kit/apikey@1.5.0
  - @ysk-kit/auth@1.5.0
  - @ysk-kit/contracts@1.5.0
  - @ysk-kit/domain-kernel@1.5.0

## 1.4.0

### Minor Changes

- 3cd3332: Lockstep minor for Expo SDK 58.0.7 (npm `next`; `latest` is still 57.0.27) with expo-secure-store ~58.0.2, expo-status-bar ~58.0.3, React Native 0.88.0-rc.4, and React 19.3.0 workspace-wide. Supersedes Dependabot #35.

### Patch Changes

- Updated dependencies [3cd3332]
  - @ysk-kit/api-http@1.4.0
  - @ysk-kit/apikey@1.4.0
  - @ysk-kit/auth@1.4.0
  - @ysk-kit/contracts@1.4.0
  - @ysk-kit/domain-kernel@1.4.0

## 1.3.0

### Minor Changes

- d660c9c: Lockstep minor for desktop Vite 8.3.2 and electron-vite 6.0.0-beta.8 (beta; peers Vite 6–8). Web/admin were already on Vite 8.3.2. Supersedes Dependabot #36.

### Patch Changes

- Updated dependencies [d660c9c]
  - @ysk-kit/api-http@1.3.0
  - @ysk-kit/apikey@1.3.0
  - @ysk-kit/auth@1.3.0
  - @ysk-kit/contracts@1.3.0
  - @ysk-kit/domain-kernel@1.3.0

## 1.2.4

### Patch Changes

- ec9e413: Lockstep patch for nodemailer 10.0.14 (`@ysk-kit/mail`), pino-pretty 13.2.0 (`@ysk-kit/logger`), and workspace override mariadb 3.5.4 (GHSA-cx2f-j9fh-8g68).
- Updated dependencies [ec9e413]
  - @ysk-kit/api-http@1.2.4
  - @ysk-kit/apikey@1.2.4
  - @ysk-kit/auth@1.2.4
  - @ysk-kit/contracts@1.2.4
  - @ysk-kit/domain-kernel@1.2.4

## 1.2.3

### Patch Changes

- f5fa75b: Add daily-loop agent skills (contract-change, debug-issue, review-change, llm-feature) and thicken existing skill wrappers with steps, Chinese triggers, and Do-not lines. Pin shell-quote@1.11.0 (GHSA-pqg4-j6r4-53mv).
- bdf0e42: Release waits up to 20 minutes (backoff, NPM_VIEW_WAIT_MS) for npm view after a successful upload and tags even when the packument lags. Recover a missing vX.Y.Z tag from npm provenance. create-ysk-app authenticates GitHub, falls back off the REST rate limit, and deletes leftover kit.tgz.
- Updated dependencies [f5fa75b]
- Updated dependencies [bdf0e42]
  - @ysk-kit/api-http@1.2.3
  - @ysk-kit/apikey@1.2.3
  - @ysk-kit/auth@1.2.3
  - @ysk-kit/contracts@1.2.3
  - @ysk-kit/domain-kernel@1.2.3

## 1.2.2

### Patch Changes

- 459779c: Published packages emit valid Node ESM (`dist/` relative imports use `.js`; CLI bins have `#!/usr/bin/env node`). Scaffold from npm is `npm create @ysk-kit/app` / `pnpm create @ysk-kit/app`.
- ef27283: Add bilingual agent skills for security review, Prisma 7.10 migrations, inbound webhooks, and Electron desktop hardening. Wrappers, Cursor rules, Copilot instructions, create-app, and upgrade templates ship with generated products.
- 01556ff: Security: fail-safe Electron token storage (no plaintext disk fallback), renderer CSP / sandbox / navigation / IPC sender checks, pino redaction of secrets, server-owned LLM system prompts with a per-user quota (`RATE_LIMITED`), and Stripe webhook idempotency on `event.id`.
- Updated dependencies [459779c]
- Updated dependencies [ef27283]
- Updated dependencies [01556ff]
  - @ysk-kit/api-http@1.2.2
  - @ysk-kit/apikey@1.2.2
  - @ysk-kit/auth@1.2.2
  - @ysk-kit/contracts@1.2.2
  - @ysk-kit/domain-kernel@1.2.2

## 1.2.1

### Patch Changes

- 93a1f47: Strengthen the v1.2.0 planning protocol: explore-before-planning, assumptions, options and decision, detailed task steps, verification expected results, approval/anti-shrinking rules, and a mapping from native tool plan modes to `docs/plans/`. `ysk-kit plan --check` rejects missing or placeholder-only headings.
- 9eba381: Add bilingual agent skills for testing (`test-plan`, `write-tests`) and UI (`ui-design`, `ui-review`), wire them into AGENTS.md, nested guides, Cursor rules, Copilot instructions, create-app, upgrade, and smoke tests.
- Updated dependencies [93a1f47]
- Updated dependencies [9eba381]
  - @ysk-kit/api-http@1.2.1
  - @ysk-kit/apikey@1.2.1
  - @ysk-kit/auth@1.2.1
  - @ysk-kit/contracts@1.2.1
  - @ysk-kit/domain-kernel@1.2.1

## 1.2.0

### Minor Changes

- bb32f12: Redesign agent guidance: professional AGENTS.md, planning protocol (`docs/plans/` + `ysk-kit plan`), multi-tool pointers, and check-agent guardrails for pointer drift, skill copies, and AGENTS.md size. Pin `source-map-js@1.2.2` (GHSA-68fv-2mgg-jv7q) via a workspace override.

### Patch Changes

- Updated dependencies [bb32f12]
  - @ysk-kit/api-http@1.2.0
  - @ysk-kit/apikey@1.2.0
  - @ysk-kit/auth@1.2.0
  - @ysk-kit/contracts@1.2.0
  - @ysk-kit/domain-kernel@1.2.0

## 1.1.3

### Patch Changes

- cafbf05: The root README and README.zh.md list only the latest three versions, grouped by category, and link to the full changelog. CHANGELOG.md and CHANGELOG.zh.md keep every version. Each release adds the new version at the top of the README section and moves the oldest of the three into the full changelog.
- Updated dependencies [cafbf05]
  - @ysk-kit/api-http@1.1.3
  - @ysk-kit/apikey@1.1.3
  - @ysk-kit/auth@1.1.3
  - @ysk-kit/contracts@1.1.3
  - @ysk-kit/domain-kernel@1.1.3

## 1.1.2

### Patch Changes

- 1e2a6cd: Publish to npm only with Trusted Publishing (OIDC). The release workflow no longer sends a static npm credential, and the publish script fails if the GitHub OIDC token is unavailable.
- Updated dependencies [1e2a6cd]
  - @ysk-kit/api-http@1.1.2
  - @ysk-kit/apikey@1.1.2
  - @ysk-kit/auth@1.1.2
  - @ysk-kit/contracts@1.1.2
  - @ysk-kit/domain-kernel@1.1.2

## 1.1.1

### Patch Changes

- cc7076b: Weekly maintenance for 2026-10-04. pnpm 12.9.0, Turborepo 2.11.7, pino 10.4.0, AWS SDK S3 clients 3.1146.0, TanStack Query 5.104.1, supertest 7.3.1, and @types/node 24.19.1. Doctor quotes the product packageManager pin. Audit accepts unfixed node-forge (Expo CLI) and braces (Metro). Held: TypeScript 7, Node 26 types, Prisma 8 rc, desktop Vite 7, Expo 57 / React Native 0.86 / React 19.2.8.
- Updated dependencies [cc7076b]
  - @ysk-kit/api-http@1.1.1
  - @ysk-kit/apikey@1.1.1
  - @ysk-kit/auth@1.1.1
  - @ysk-kit/contracts@1.1.1
  - @ysk-kit/domain-kernel@1.1.1

## 1.1.0

### Minor Changes

- 149f4fa: `ysk-kit doctor` checks Node/pnpm engines, required env, insecure defaults, database reachability and migrations, guardrail drift versus `upgrade`, and `check agent`. `--json` prints the report. Exit 1 when any check is an error.
  
  Thin products stub mobile push until `ysk-kit add push`, and that stub's test matches. `static-web3` skips the Prisma enum comparison because that flavor has no API.

### Patch Changes

- Updated dependencies [149f4fa]
  - @ysk-kit/api-http@1.1.0
  - @ysk-kit/apikey@1.1.0
  - @ysk-kit/auth@1.1.0
  - @ysk-kit/contracts@1.1.0
  - @ysk-kit/domain-kernel@1.1.0

## 1.0.2

### Patch Changes

- Refresh safe dependency ranges (Biome 2.5.15, Turborepo 2.11.6, Vitest 5.0.3, Vite 8.3.2 on web/admin, React 19.2.8, Expo 57.0.26, Electron 44.5.1). pnpm overrides patch transitive `deepmerge-ts` 8.0.2, `mariadb` 3.4.7, and `mysql2` 3.24.5. TypeScript stays 6.0.3, Prisma stays 7.10.0, desktop stays on Vite 7, and `@ts-rest/core` stays on 3.53.0-rc.1.
- Updated dependencies
  - @ysk-kit/api-http@1.0.2
  - @ysk-kit/apikey@1.0.2
  - @ysk-kit/auth@1.0.2
  - @ysk-kit/contracts@1.0.2
  - @ysk-kit/domain-kernel@1.0.2

## 1.0.1

### Patch Changes

- CLI command is `ysk-kit` with alias `yskk`. The `ysk` binary is removed.
- Updated dependencies
  - @ysk-kit/api-http@1.0.1
  - @ysk-kit/apikey@1.0.1
  - @ysk-kit/auth@1.0.1
  - @ysk-kit/contracts@1.0.1
  - @ysk-kit/domain-kernel@1.0.1

## 1.0.0

### Major Changes

- First public release. Packages publish to npmjs as `@ysk-kit/*`. `create-ysk-app` from the registry downloads the matching GitHub tag of `yanshekki/ysk-kit`.

### Patch Changes

- Updated dependencies
  - @ysk-kit/api-http@1.0.0
  - @ysk-kit/apikey@1.0.0
  - @ysk-kit/auth@1.0.0
  - @ysk-kit/contracts@1.0.0
  - @ysk-kit/domain-kernel@1.0.0
