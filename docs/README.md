# Documentation

Language: [中文](README.zh.md) · English

Public manuals for YSK Kit. A reader who has never seen this repository should be able to start here and learn what the platform is, how to run it, and how to add a feature.

| If you want to… | Read |
|---|---|
| Run the kit or scaffold a product in minutes | [Getting started](guides/getting-started.md) |
| Follow a finished system (ten catalogue rows) | [Worked examples](../examples/README.md) |
| Understand the platform | [Architecture](architecture.md), [root README](../README.md) |
| Use the generators | [CLI](cli/index.md), [add a module](recipes/add-module.md), [add a capability](recipes/add-capability.md), [refresh guardrails](guides/upgrade.md) |
| Follow a developer how-to (layout, PHP client, TDD, tenancy) | [Recipes](recipes/README.md) |
| Learn a subsystem | [Hexagonal layers](guides/hexagonal.md), [envelope](guides/envelope.md), [observability](guides/observability.md), [flavors](guides/flavors.md), [capabilities](guides/capabilities.md), [testing](guides/testing.md), [deploy](guides/deploy.md), [upgrade](guides/upgrade.md) |
| Follow an AI procedure | [Skills](skills/index.md) and [AGENTS.md](../AGENTS.md) |
| Plan tests / write tests | [test-plan](skills/test-plan.md), [write-tests](skills/write-tests.md) |
| Design or review UI | [layout-system](skills/layout-system.md), [ui-design](skills/ui-design.md), [ui-review](skills/ui-review.md) |
| Write a feature plan | [Planning](plans/README.md) and [plan-feature](skills/plan-feature.md) |
| See what shipped in a version | [Changelog](../CHANGELOG.md) |
| Read the phase diary | [History](history.md) |
| Report a vulnerability | [Security](../SECURITY.md) |
| See what is planned | [Product direction](product-plan.md) |
| Read an architecture decision | [ADR 0001: defineContract (ts-rest exit)](adr/0001-ts-rest.md), [ADR 0002: polyglot clients](adr/0002-polyglot-clients.md), [ADR 0003: dual-runtime Rust](adr/0003-dual-runtime-rust.md) |
| Contribute documentation | [Contributing](contributing.md) |

Generated OpenAPI lives at [`openapi.yaml`](openapi.yaml) (`GET /openapi.json` on a running API). It is produced by `pnpm gen:openapi` and is not translated.

Chinese editions use the same path with `.zh.md`.
