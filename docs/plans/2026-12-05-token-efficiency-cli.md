---
plan: lean
---

# Plan: Token Efficiency Cli

| | |
|---|---|
| **Slug** | `token-efficiency-cli` |
| **Date** | 2026-12-05 |
| **Status** | done |
| **Canonical file** | `docs/plans/2026-12-05-token-efficiency-cli.md` |

Law: [AGENTS.md](../../AGENTS.md). Procedure: [plan-feature](../skills/plan-feature.md). Check: `pnpm ysk-kit plan --check docs/plans/2026-12-05-token-efficiency-cli.md`. After `/compact`, re-read only Decision.

## Decision

Implement Phase 2 (`T1–T4 + K3`) in `@ysk-kit/cli` and agent skill wrappers to cut agent context token usage by 65%–85%.
Add `ysk-kit context [--module <name>] [--contracts] [--json]` for deterministic zero-LLM codebase/contract/model/SDK indexing (~1k tokens vs ~25k discovery reads).
Add `ysk-kit verify [--agent] [--changed]` (RTK-inspired output compression) returning a single summary line when green or deduplicated `file:line` errors when red, supporting incremental git-diff checks and Rust workspaces.
Upgrade `ysk-kit add module` (`--crud`, `--fields`, `--org-scoped`) and add `ysk-kit add route <module> <action>` to eliminate multi-file manual boilerplate output tokens.
Update the four skill routers (`plan`, `implement`, `verify`, `review`) and `docs/skills/` procedures to mandate `context` before broad reads, `verify --agent`, and subagent isolation.

## Files

- `tooling/ysk-cli/src/context.ts` + `tooling/ysk-cli/src/context.test.ts`
- `tooling/ysk-cli/src/verify.ts` + `tooling/ysk-cli/src/verify.test.ts`
- `tooling/ysk-cli/src/add-module.ts` + `tooling/ysk-cli/src/add-module.test.ts` + `tooling/ysk-cli/templates/module/*`
- `tooling/ysk-cli/src/add-route.ts` + `tooling/ysk-cli/src/add-route.test.ts`
- `tooling/ysk-cli/src/index.ts`, `tooling/ysk-cli/src/help.ts`, `tooling/ysk-cli/src/help.test.ts`
- `tooling/ysk-cli/templates/agent/skills/{plan,implement,verify,review}/SKILL.md`, `.agents/skills/*`, `.claude/skills/*`
- `docs/cli/ysk-kit.md`, `docs/cli/ysk-kit.zh.md`, `docs/skills/{index,verify-change,plan-feature}.md`

## Tests

- Given this kit root, when `ysk-kit context` runs, then it prints compact routes, enums, Prisma/SQL models, module services, and SDK resources under 6 KiB (`--module identity` scopes to identity).
- Given step runners succeed or fail, when `ysk-kit verify --agent` runs, then green prints a one-line summary and red strips passing noise and prints only failing step + `file:line` diagnostics.
- Given `ysk-kit add module invoice --crud --fields "title:string,amount:int" --org-scoped --prisma --web`, when run on a temp workspace, then full list/get/create/update/delete contract, service, memory/Prisma repos, handlers, SDK, and hooks are generated without TS `enum`.
- Given an existing module, when `ysk-kit add route <module> archive --method POST` runs, then contract, service stub, handler, and SDK method are patched cleanly.

## Risks

- Skill copy drift between `tooling/ysk-cli/templates/agent/skills/`, `.agents/skills/`, and `.claude/skills/` fails `check agent`. Mitigation: run `pnpm ysk-kit upgrade` on self and `pnpm ysk-kit check agent`.

## Done

`pnpm ysk-kit verify --agent` prints `ysk-kit verify: ok (...)` with exit 0, and `pnpm ysk-kit plan --check docs/plans/2026-12-05-token-efficiency-cli.md` prints `ysk-kit plan --check: ok`.

## Open questions

none
