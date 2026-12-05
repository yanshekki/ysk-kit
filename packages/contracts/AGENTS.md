# Contracts package

Local notes for `@ysk-kit/contracts`. Root law: [AGENTS.md](../../AGENTS.md).

- This package is the only source of enums, DTOs, error codes, and `defineContract` routes (`initContract` alias preserved).
- Add DTO + `OkSchema` / `ErrSchema` before routers or handlers.
- No TypeScript `enum`. Use `as const` + Zod.
- Do not import apps, Prisma, Express, Fastify, React, or BullMQ.
- After path changes run `pnpm gen:openapi` (and `pnpm ysk-kit generate rust-contracts` when `crates/contracts` exists). Still call paths through `@ysk-kit/sdk`.
- Contract tests live in this package. Follow `docs/skills/write-tests.md`.
- DTO / path / error-code diffs: `docs/skills/contract-change.md`.
