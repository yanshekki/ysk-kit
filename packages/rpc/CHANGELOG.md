# @ysk-kit/rpc

## 1.8.0

### Minor Changes

- 28140e0: Empty `API_HOST` binds `0.0.0.0` in production (including PM2) so existing reverse proxies, containers, and other hosts keep reaching port 3001. Set `API_HOST=127.0.0.1` for loopback-only.
- b9f21fd: Harden API authz/authn and related packages: `user.list` directory gate, role-assignment cap, org-scoped membership, HMAC OTP with legacy SHA-256 dual-verify, session-bound access JWT, production rate-limit/metrics/JWT/seed guards, TRUST_PROXY-off XFF, Stripe return-URL allowlist and subscription webhooks, RPC scheme/redirect/key redaction, HS256 algorithm pin, and compatible localStorage/Compose defaults.
- 3c02a5d: Compatible security follow-up: self-service permissions so scoped API keys cannot reach org/notification/device/api-key routes; `API_HOST` listen defaults; generic register `CONFLICT`; optional `OTP_AUTO_CREATE=0`.
- 3914f4f: Add `@ysk-kit/rpc` multi-chain JSON-RPC 2.0, REST, and WSS gateway client port (`IRpcClientPort`, `createRpcClient`, `createRpcClientFromEnv`, `asEip1193Provider`, and `createMemoryRpcClient`), `ysk-kit add rpc` capability, enhanced `static-web3` and `trading` scaffolds, and bilingual `ysk-server` 10-chain RPC Gateway recipes alongside the 2026-12-06 / 2026-12-08 stable upgrades: pnpm 12.26.0, turbo 2.11.14, Vite 8.4.1, `@vitejs/plugin-react` 6.3.1, Expo 58.1.1, Electron 45.6.1, Biome 2.6.10, Playwright 1.65.2, TanStack Query 5.108.6, TanStack Router 1.171.0, `@testing-library/user-event` 14.6.14, BullMQ 6.7.13, AWS SDK S3 3.1185.0, tailwind-merge 3.7.3, ioredis ^6.1.1, jose 6.3.0, nodemailer 10.6.4, OpenTelemetry SDK 3.1.2 / instrumentation 0.302.0, Compose Redis 8.12.1-alpine, `actions/setup-node` v7.2.0, supply catalog `2026-12-08`, and overrides (`source-map-js` 1.3.0, `mysql2` 3.26.1, `effect` 3.22.6, `undici` 7.30.5). Held: TypeScript 7, Prisma 8 RC, pnpm 12.27.0 (`next-12`).
