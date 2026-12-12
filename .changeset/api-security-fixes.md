---
"@ysk-kit/api-express": minor
"@ysk-kit/api-fastify": minor
"@ysk-kit/api-http": minor
"@ysk-kit/apikey": minor
"@ysk-kit/application": minor
"@ysk-kit/auth": minor
"@ysk-kit/cli": minor
"@ysk-kit/config": minor
"@ysk-kit/contracts": minor
"@ysk-kit/create-app": minor
"@ysk-kit/crypto": minor
"@ysk-kit/db-prisma": minor
"@ysk-kit/domain-kernel": minor
"@ysk-kit/i18n": minor
"@ysk-kit/jobs": minor
"@ysk-kit/llm": minor
"@ysk-kit/logger": minor
"@ysk-kit/mail": minor
"@ysk-kit/observability": minor
"@ysk-kit/push": minor
"@ysk-kit/realtime": minor
"@ysk-kit/rpc": minor
"@ysk-kit/sdk": minor
"@ysk-kit/storage": minor
"@ysk-kit/ui": minor
"@ysk-kit/ui-logic": minor
"@ysk-kit/web-sdk": minor
---

Harden API authz/authn and related packages: `user.list` directory gate, role-assignment cap, org-scoped membership, HMAC OTP with legacy SHA-256 dual-verify, session-bound access JWT, production rate-limit/metrics/JWT/seed guards, TRUST_PROXY-off XFF, Stripe return-URL allowlist and subscription webhooks, RPC scheme/redirect/key redaction, HS256 algorithm pin, and compatible localStorage/Compose defaults.
