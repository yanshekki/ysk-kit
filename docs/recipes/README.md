# Recipes

Language: [中文](README.zh.md) · English

Copy-paste how-to for humans and agents. Law: [AGENTS.md](../../AGENTS.md). Procedures: [skills](../skills/index.md). Industry product overlays stay in [examples/](../../examples/README.md) — do not treat these pages as scaffolds.

| If you want to… | Recipe | Skill |
|---|---|---|
| Add a hexagonal HTTP resource | [Add a module](add-module.md) | [add-module](../skills/add-module.md) |
| Restore llm / team / billing / push | [Add a capability](add-capability.md) | [add-capability](../skills/add-capability.md) |
| Lay out an admin list+detail dashboard | [Admin dual-pane layout](admin-dual-pane-layout.md) | [layout-system](../skills/layout-system.md) |
| Call the Kit API from PHP (or another HTTP client) | [PHP OpenAPI client](php-openapi-client.md) | [ADR 0002](../adr/0002-polyglot-clients.md) |
| Opt-in dest Rust crate behind `ICryptoPort` (Node API) | [Rust sidecar](rust-sidecar.md) | [ADR 0002](../adr/0002-polyglot-clients.md), [ADR 0003](../adr/0003-dual-runtime-rust.md), [flavors](../guides/flavors.md) |
| Connect to a 10-chain `ysk-server` HTTPS/WSS RPC Gateway | [Blockchain RPC Gateway](blockchain-rpc.md) | [add-capability](../skills/add-capability.md), [flavors](../guides/flavors.md) |
| Implement one feature seam with vertical TDD | [Vertical TDD slice](vertical-tdd-slice.md) | [write-tests](../skills/write-tests.md), [test-plan](../skills/test-plan.md) |
| Debug a cross-tenant leak | [Debug tenancy isolation](debug-tenancy-isolation.md) | [debug-issue](../skills/debug-issue.md), [security-review](../skills/security-review.md) |
| Turn an INTERNAL log into a red test | [Review error logs](review-error-logs.md) | [error-log-review](../skills/error-log-review.md) |
| Scan Node / PHP / Rust / lockfile / Actions pins | [Scan supply](scan-supply.md) | [supply-scan](../skills/supply-scan.md) |
