# CLI

Language: [中文](index.zh.md) · English

YSK Kit ships two generators and a set of workspace scripts.

| Tool | Purpose | Manual |
|---|---|---|
| `ysk-kit` (`yskk`) | Print a compact repo/module context map, run compressed `verify`, add a module or route, add a capability, generate OpenAPI 3.1 or Rust contract types, refresh guardrails, scan agent/error/log/supply/docs-budget rules, write or check a feature plan, diagnose a product | [ysk-kit.md](ysk-kit.md) |
| `create-ysk-app` | Scaffold a Node.js or Rust product (`--runtime node\|rust`) from this kit | [create-ysk-app.md](create-ysk-app.md) |
| `@ysk-kit/examples` | Apply a worked product overlay onto a new destination | [examples.md](examples.md) |
| Root `package.json` scripts | Dev, test, migrate, seed, lint | [workspace-scripts.md](workspace-scripts.md) |
| `.env` / `.env.example` | Runtime configuration | [env.md](env.md) |

From npm: `npm create @ysk-kit/app` or `pnpm create @ysk-kit/app` (there is no unscoped `create-ysk-app` package). From this checkout: `pnpm --filter @ysk-kit/create-app start`. Run `pnpm ysk-kit` or `create-ysk-app` without arguments to print English `--help`. The Chinese manuals are the full reference.

`YSK_ROOT` selects which tree `ysk` patches. The binary defaults to this repository; tests and generated products set `YSK_ROOT` to the product root.
