# Refreshing a generated product

Language: [中文](upgrade.zh.md) · English

A product created with `create-ysk-app` starts as a copy of this repository (or, for `php-bridge`, as generated clients). Business code then lives in that product. Kit guardrails — agent law, skills, TypeScript config, Biome config, and `pnpm layers` rules — can be refreshed later without copying the whole tree again.

Daily path: **copy-tree, then `ysk-kit upgrade`**.

This guide refreshes a **generated product**. Kit-repo dependency bumps, Dependabot, and weekly stables: [upgrade-kit](../skills/upgrade-kit.md).

## Two consumption paths

| Path | When to use |
|---|---|
| Copy-tree + `ysk-kit upgrade` | Default. Every flavor of `create-ysk-app`. |
| npmjs (`@ysk-kit/*`) | Public libraries and `@ysk-kit/create-app` publish to `https://registry.npmjs.org`. Dest products still resolve `@ysk-kit/*` as `workspace:*` TypeScript source. |

## Origin marker

`create-ysk-app` writes `.ysk-kit.json` at the product root for every flavor:

```json
{
  "kit": "ysk-kit",
  "version": "1.7.1",
  "flavor": "saas",
  "preset": "thin",
  "db": "mysql"
}
```

`version` is the kit `package.json` version at scaffold time (`"runtime": "rust"` is also recorded when scaffolded with `--runtime rust`). Generated `README.md` / `README.zh.md` record the same origin and point at `pnpm ysk-kit upgrade`.

## How to run

The command copies from the **kit checkout that contains the CLI** into the **product root**.

From a checkout of YSK Kit at the version you want to apply:

```bash
YSK_ROOT=/path/to/your-product pnpm ysk-kit upgrade
YSK_ROOT=/path/to/your-product pnpm ysk-kit upgrade --dry-run
```

`YSK_ROOT` defaults to the repository that owns the CLI. Running `pnpm ysk-kit upgrade` inside this kit is idempotent (source and destination are the same tree). `--dry-run` prints `will copy` / `skip` / `will write agent stubs` and does not write files.

If `.ysk-kit.json` is missing, the command still runs when `pnpm-workspace.yaml` or `AGENTS.md` is present, then writes a marker with `flavor` / `preset` / `db` set to `unknown` unless those fields already exist. Otherwise it exits with: run from a product root, or set `YSK_ROOT`.

## What is overwritten

| Path | Role |
|---|---|
| `AGENTS.md` · `AGENTS.zh.md` | Agent law |
| `CLAUDE.md` · `GEMINI.md` | Thin tool pointers |
| `.agents/` · `.gemini/` · `.github/copilot-instructions.md` · `.github/instructions/` | Shared skills and tool pointers |
| `docs/plans/` | Plan template and README |
| `.dependency-cruiser.cjs` | `pnpm layers` |
| `packages/typescript-config/` | Compiler config (no business types) |
| `packages/biome-config/` | Lint config |
| `docs/skills/` | Agent procedures |

Workspace products also receive skill wrappers generated from `tooling/ysk-cli/templates/agent/` into `.agents/skills/`, `.claude/skills/`, `.cursor/skills/`, and `.grok/skills/`, plus scoped `.cursor/rules/*.mdc`. `php-bridge` does not receive those stubs.

Directory copies skip `node_modules` and `dist`. A path that does not exist in the kit is skipped (typical for `php-bridge`, which has no TypeScript workspace packages). Missing parent directories on the product side are created.

After a successful run, `.ysk-kit.json` `version` becomes the current kit version. `flavor`, `preset`, and `db` are kept.

## What is left alone

- `apps/**` and `modules/**`
- Product DTOs under `packages/contracts`
- Product `README.md` / `README.zh.md`
- `.env` and Prisma migrations
- `docs/openapi.yaml` (a product may describe a different API)

Envelope rules stay in `AGENTS.md`. Envelope helpers stay in the product’s copied `@ysk-kit/contracts`. Contract implementation fixes are not auto-merged.

## `php-bridge`

Most allowlisted paths are absent. The command still succeeds, prints `skip` for paths the product does not already have, and updates `.ysk-kit.json`. It does not add a TypeScript workspace, and it does not overwrite `docs/openapi.yaml`.

## After upgrade

```bash
pnpm layers && pnpm typecheck && pnpm test
```

`php-bridge` and `static-web3` follow the generated README instead of the API verify chain.

CLI reference: [`ysk-kit upgrade`](../cli/ysk-kit.md#ysk-kit-upgrade).
