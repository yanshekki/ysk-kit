# Hexagonal layers

Language: [中文](hexagonal.zh.md) · English

Each HTTP feature is a bounded context with three folders. Identity is the reference: `apps/api/src/modules/identity/`.

```
apps/api/src/modules/identity/
  domain/         entities + repository / sender ports
  application/    auth-service, user-service
  infra/          prisma + memory repos, HTTP routers, Twilio adapter
```

`apps/api/src/composition.ts` is the only place that constructs adapters and injects them into services. `apps/api/src/app.ts` (Express) and `app-fastify.ts` register routes. Tests build the same services with memory ports via `create-memory-input.ts`.

## Dependency direction

```
HTTP adapter → application → domain ports
                    ▲
                    │ implements
                  infra
```

| Layer | May import | Must not import |
|---|---|---|
| domain | `@ysk-kit/domain-kernel`, `@ysk-kit/contracts` | Express, Fastify, Prisma, React, BullMQ, `infra/` |
| application | domain, contracts | `infra/`, Prisma, HTTP frameworks, React, BullMQ |
| infra | everything needed to implement a port | React, `@ysk-kit/ui` |
| web / admin / mobile / desktop | `@ysk-kit/sdk`, `@ysk-kit/web-sdk`, `@ysk-kit/ui`, `@ysk-kit/contracts` | Prisma, Express, Fastify, `@ysk-kit/auth`, jobs, mail, push, AWS SDK, `@ysk-kit/observability` |

`pnpm layers` runs dependency-cruiser (`.dependency-cruiser.cjs`, including `domain-no-infra` and `application-no-infra`). Typical failures:

- A Vite page imports `@prisma/client` or `apps/api/src/generated`.
- A domain or application file imports `infra/`.
- Contracts import `@ysk-kit/sdk`.

On `--runtime rust` products ([ADR 0003](../adr/0003-dual-runtime-rust.md)), Cargo enforces the same hexagonal boundary across five crates (`crates/contracts`, `crates/domain`, `crates/application`, `crates/infra`, `crates/api`), and `pnpm ysk-kit check agent` (`rust-layer-boundary`) rejects any `axum`, `sqlx`, `ysk_infra`, `ysk_api`, or `unsafe` reference in `crates/domain` and `crates/application`.

Fix by moving the import to the correct layer, not by weakening the rule. Procedure: [fix-layers skill](../skills/fix-layers.md).

## Adding a feature

Do not invent a fourth folder. Run `pnpm ysk-kit add module <kebab> --prisma --web`, then:

1. Extend the DTO and command in `@ysk-kit/contracts`.
2. Put invariants in `application/<name>-service.ts`.
3. Implement persistence only in `infra/prisma-*-repository.ts`.
4. Keep the memory repository in sync so Vitest stays off MySQL.

Walkthrough: [add-module recipe](../recipes/add-module.md).
