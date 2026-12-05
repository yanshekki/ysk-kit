---
name: review
description: >
  Review a YSK Kit diff against AGENTS.md hard rules and the dated plan.
  Use when asked to review a PR, a branch vs main, or uncommitted work.
  Do not use to implement the change. Open security-review only when the
  diff touches auth, secrets, or webhooks. Open audit-slice only when
  the user asks.
---

Read `docs/skills/review-change.md`. Law: `AGENTS.md`. Read `docs/agent/NOW.md` first.

Token discipline: inspect `git diff` plus `pnpm ysk-kit context --contracts` rather than reading untouched modules; offload large slice checks or bilingual `.zh.md` audits to isolated subagents.
Judge Law (the twelve hard rules and the Do-not list in `AGENTS.md`) and Spec (the dated plan). Do not treat a missing “definition of done” heading as a blocker.
