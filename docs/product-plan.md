# Product direction

Language: [中文](product-plan.zh.md) · English

YSK Kit exists so a new product spends its first day on business rules, not on reinventing enums, HTTP envelopes, auth, or four client apps. Humans and AI agents follow the same path: scaffold thin (`--runtime node` or `--runtime rust`), add a module, fill `application/` and persistence, then verify with `pnpm ysk-kit verify --agent`.

## What you can do today

| Area | Available now |
|---|---|
| Scaffold | `pnpm create @ysk-kit/app` or `create-ysk-app --preset thin\|full --runtime node\|rust` (default thin, Node) and six flavors. `--runtime rust` replaces `apps/api` with `crates/*` (`Axum 0.8` + `SQLx 0.8`). Optional `--with-rust-sidecar` on Node API flavors (dest `ICryptoPort` crate). TTY numbered guided wizard + confirm-before-write; `--yes` skips prompts |
| npmjs | Public `@ysk-kit/*` libraries and `@ysk-kit/create-app` 1.7.x on [npmjs.com/org/ysk-kit](https://www.npmjs.com/org/ysk-kit). Dest products still use copy-tree + `ysk-kit upgrade` |
| Slice & context | `ysk-kit context` (~1 KB repo/module map); `ysk-kit add module` (`--crud`, `--fields`, `--org-scoped`, `--prisma`, `--sqlx`, `--web`); `ysk-kit add route`; `ysk-kit generate rust-contracts` |
| Capabilities | Seventeen catalogued adds; `llm`, `team`, `billing`, `push` copy source when missing |
| Clients | Vite 8.4 web/admin with AppShell; Expo 58.1 mobile with organisation list and invite; Electron 45 desktop (Vite 8 + electron-vite 6); `client.contract` + `createContractHooks` |
| Data | `pnpm db:seed` upserts `admin@ysk.hk` and `user@ysk.hk` |
| Verify | `pnpm ysk-kit verify --agent [--changed]` (`pnpm layers`, typecheck, Vitest memory ports, OpenAPI 3.1, guardrails, plus `cargo test --workspace` on Rust workspaces); one Playwright smoke |
| Docs | Bilingual public manuals, CLI reference, agent skills, `AGENTS.md`. Ten worked examples in `examples/`. Developer how-tos in `docs/recipes/` |
| Guardrails | `.ysk-kit.json` records kit version, flavor, preset, database, and optional `runtime: "rust"`. `ysk-kit upgrade` copies allowlisted law, skills, and compiler/lint config from a kit checkout |
| Agent scan | `ysk-kit check agent` flags TypeScript `enum`, Prisma in clients, raw `fetch` in web/admin/mobile/desktop, pointer/skill drift, `docs-budget`, `rust-layer-boundary`, and `rust-sidecar-boundary`. Biome `noEnum` is error. CI runs the scan |
| Error logs | INTERNAL / 5xx write structured Pino ERROR (`requestId` + `error.code`) and `ysk_http_errors_total`. `ysk-kit check errors` / `check logs`. Procedure: [error-log-review](skills/error-log-review.md) |
| Localize UI | Procedure: [i18n-localize](skills/i18n-localize.md). Package `@ysk-kit/i18n` (`zh-HK` \| `en`). Envelope codes stay English-stable |
| Supply scan | `ysk-kit check supply` inventories Node / PHP / Rust / kernel / lockfile / Actions pins against a vendored catalog. Procedure: [supply-scan](skills/supply-scan.md) |
| Kit upgrades | Procedure: [upgrade-kit](skills/upgrade-kit.md). Dest-product refresh stays [upgrade](guides/upgrade.md) |
| Slice audit | Procedure: [audit-slice](skills/audit-slice.md). Scoped Staff / QA review of a git diff or named module. Not a whole-tree kit saas audit. |
| Clarify and path | Procedure: [clarify-feature](skills/clarify-feature.md) (at most five questions before plan approval). Lean and full sequences: [sdd-path](plans/sdd-path.md). |

Fifteen-minute path:

```text
create-ysk-app my-clinic --flavor saas --preset thin --db mysql
ysk-kit add module appointment --prisma --web
pnpm db:migrate && pnpm db:seed && pnpm test && pnpm layers && pnpm dev
```

Result: `GET/POST /v1/appointments` in the envelope, SDK `client.appointments`, a web list+create page on the same Zod schema, a memory-repo test, and an OpenAPI path.

## Planned

First-wave public items are shipped in [v1.0.0](https://github.com/yanshekki/ysk-kit/releases/tag/v1.0.0). GitHub Packages is unused (GitHub owner is `yanshekki`). Leftovers stay in the table below.

## Outside the default stack

These stay out of the default so the kit remains one opinionated path:

| Choice | Reason |
|---|---|
| Hono, Nest, Next.js as default HTTP/SSR | Express + Fastify already cover adapter swapping; Next is a product decision for SEO/SSR apps |
| Drizzle as default ORM | Prisma is the hiring and migration default; domain ports allow a later adapter |
| tRPC or GraphQL as default | Public REST, webhooks, and non-TypeScript clients need OpenAPI |
| Kubernetes manifests | Compose + PM2 match local and single-host production; cluster charts belong in the product |
| Tax ID UI, metered billing | Stripe Checkout + org seats cover the common SaaS case |
| Electron installer / auto-update | Desktop is an API client template, not an app store pipeline |
| APNs or web push | Expo Push + FCM HTTP v1 cover the mobile template |

Industry domains (marketplace listings, exchange connectors, salon booking) belong in the product repository, not in this kit.
