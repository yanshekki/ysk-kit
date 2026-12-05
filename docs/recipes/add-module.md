# Add a module

Language: [中文](add-module.zh.md) · English

For humans and agents. Law: [AGENTS.md](../../AGENTS.md). CLI flags: [ysk-kit](../cli/ysk-kit.md).

## Command

```bash
# Minimal list + create slice
pnpm ysk-kit add module appointment --prisma --web

# Full 5-endpoint CRUD + typed fields + org tenancy
pnpm ysk-kit add module appointment --prisma --web --crud --org-scoped --fields "title:string,amount:int,status:enum(DRAFT|PAID)"

# On --runtime rust products (SQLx + Axum + TS contracts/SDK/web)
pnpm ysk-kit add module appointment --crud --fields "title:string,amount:int" --sqlx --web

pnpm db:migrate
pnpm ysk-kit verify --agent
```

Use a kebab-case name (`appointment`, `note`, `inventory-item`). The URL is `/v1/<name>`. The Prisma model is PascalCase of that name. Need one extra endpoint on an existing module? Run `pnpm ysk-kit add route <module> <action> --method POST --path /v1/...`.

`--web` is on by default. `--no-web` skips the Vite page. `--prisma` merges a model fragment (`--crud` / `--fields` / `--org-scoped` customize the generated slice; `--sqlx` emits the Rust slice and SQLx migration).

## What the generator writes

| Path | Role |
|---|---|
| `packages/contracts/src/dto/<name>.ts` | DTO + commands + `as const` enums |
| `packages/contracts/src/api/<name>.ts` | `defineContract` routes, `OkSchema` / `ErrSchema` |
| `apps/api/src/modules/<name>/domain/` | Repository port |
| `apps/api/src/modules/<name>/application/` | Service — **put business rules here** |
| `apps/api/src/modules/<name>/infra/` | Memory + Prisma repos, `HttpHandler` map, Express register, service test |
| `modules/<name>/prisma/<name>.prisma` | Fragment merged into `apps/api/prisma/schema.prisma` |
| `packages/sdk/src/resources/<name>.ts` | `client.<name>.list/create` |
| `packages/web-sdk/src/<name>-hooks.ts` | `useList` / `useCreate` |
| `apps/web/src/features/<name>/<name>-page.tsx` | List + create form using the create command schema |

It also patches `appContract`, `apps/api/src/app.ts`, `app-fastify.ts`, `composition.ts`, `main.ts`, and `create-memory-input.ts` when those files exist. Existing files are left in place (idempotent). Express routers are mounted **before** `errorHandler`, so `{ ok: false }` envelopes reach the client. The web router gains a nav `Link` in `AppShell` (and in the older `ml-auto` shell).

## After generate

1. Edit the Prisma model if you need more fields; keep DTO and command in sync.
2. Put rules in `application/<name>-service.ts` only.
3. Keep Prisma inside `infra/`.
4. Do not add a TypeScript `enum`. Extra literals go in `@ysk-kit/contracts`.
5. Do not `fetch` from the web page; use `@ysk-kit/web-sdk` hooks.

The notes-shaped tree under `modules/notes` documents the template. This repository’s API does not mount a notes route, so platform code stays free of demo business data.

## Prompt for an agent

```text
Follow AGENTS.md.
Run pnpm ysk-kit context first.
Add a <name> module with fields <...>.
Use: pnpm ysk-kit add module <name> --prisma --web --crud --fields "<spec>"
Then fill business rules in application/.
Do not invent folders. Do not add TypeScript enums.
Run pnpm ysk-kit verify --agent.
```
