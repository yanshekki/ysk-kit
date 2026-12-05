---
name: implement
description: >
  Implement a YSK Kit change. Open only the matching procedure in
  docs/skills/index.md for the task at hand.
  Use when coding a module, capability, contract, UI, or fix.
  Do not use to write a plan, verify, or review a PR. Do not invent a
  fund-protocol file in this kit.
---

Read `docs/skills/index.md` and open only the procedure that matches this task. Law: `AGENTS.md`. Read `docs/agent/NOW.md` first.

Token discipline: run `pnpm ysk-kit context --module <name>` instead of blind file traversal; prefer `pnpm ysk-kit add module --crud` or `pnpm ysk-kit add route` over hand-writing multi-file boilerplate; use `pnpm ysk-kit verify --agent --changed` in inner loops.
If the product has a fund-protocol doc, follow it. This kit does not ship one; do not invent it here.
