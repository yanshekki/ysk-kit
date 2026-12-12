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

Empty `API_HOST` binds `0.0.0.0` in production (including PM2) so existing reverse proxies, containers, and other hosts keep reaching port 3001. Set `API_HOST=127.0.0.1` for loopback-only.
