# Security

Language: [中文](SECURITY.zh.md) · English

Report a vulnerability in YSK Kit to [email@ysk.hk](mailto:email@ysk.hk). Please include the package, version, and a reproduction. Do not open a public GitHub issue for an unfixed vulnerability.

## Supported versions

| Version | Status |
|---|---|
| 1.7.x | Supported |
| < 1.7.0 | Unsupported |

## What we expect in production

- `NODE_ENV=production`
- `JWT_SECRET` at least 32 characters, and not `change-me-in-dev-only`
- `TWILIO_*` when phone OTP is enabled, and `CRYPTO_MASTER_KEY` when field encryption is enabled
- `ALLOW_SEED=1` only for a deliberate seed

The IP rate limit is in-memory on a single process. Set `REDIS_URL` to share one Redis fixed window across API processes. `/health`, `/ready`, and `/metrics` are not counted. Production rejects `RATE_LIMIT_MAX=0`. Honour `X-Forwarded-For` only when `TRUST_PROXY=1`. Production `GET /metrics` requires `Authorization: Bearer $METRICS_TOKEN`.

Web and admin keep access tokens in `localStorage` (`createWebStorageTokenStore`). XSS can read them. A cookie httpOnly migration is not applied because it would log existing web/admin users out; keep CSP tight and treat XSS as session theft.

Compose MySQL (`ysk`/`ysk`) and Grafana (`admin`/`admin`) credentials are local-only developer defaults. Do not reuse them in production. The kit is not a deployed product.

`GET /v1/users` requires the `user.list` permission (OPS and ADMIN). Newly registered USER accounts cannot list the directory. Phone OTP registration stays; request/verify paths have a tighter per-IP cap in addition to the per-phone cooldown. Set `OTP_AUTO_CREATE=0` to verify existing phones only.

JWT users keep owner-scoped org, notification, device, and API-key self-service (`org.manage`, `notification.read`, `device.manage`, `apikey.manage`). A scoped API key that only has `llm.use` or `file.upload` cannot call those routes. Duplicate registration still returns HTTP 409 `CONFLICT` with a generic message.

Empty `API_HOST` binds `0.0.0.0` in every `NODE_ENV` (including PM2 `NODE_ENV=production`) so existing reverse proxies, containers, and other hosts keep reaching port 3001. Set `API_HOST=127.0.0.1` for loopback-only. Device push tokens stay plaintext so FCM/Expo can send. Compose Redis has no `requirepass` (local-only). `/docs` and `/openapi.json` stay public envelope exceptions. RPC still allows documented `http`/`localhost` and `/k/<apiKey>` path mode. Org-scoped creates still take a client `organizationId` and check membership. `GET /v1/me` stays `auth: required` so JWT and existing API-key clients can identify the token.

`create-ysk-app`, when installed from npm, resolves the Git tag to a commit SHA and downloads that commit's archive, then checks the extracted `package.json` name and version.

## Supply chain

GitHub Actions are pinned to commit SHAs. npm publish from `.github/workflows/release.yml` uses npm Trusted Publishing (OIDC) only and requests provenance. The workflow does not pass a static npm credential. `pnpm ysk-kit check supply` inventories Node, PHP, Rust toolchains, lockfiles, and Actions SHA pins against a vendored security catalog, and generated Rust workspaces enforce `unsafe_code = "forbid"`. Dependabot opens weekly update PRs for npm, Actions, and Docker.
