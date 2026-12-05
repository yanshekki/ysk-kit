# ADR 0001: ts-rest exit to in-tree `defineContract`

Language: [中文](0001-ts-rest.zh.md) · English

- Status: accepted (v2 exit completed 2026-12-05)
- Date: 2026-10-01

## Context

`@ysk-kit/contracts` previously depended on `@ts-rest/core` at the exact version `3.53.0-rc.1` (`packages/contracts/package.json`), published on 2 June 2025 with no newer upstream maintenance releases ([ts-rest/ts-rest#859](https://github.com/ts-rest/ts-rest/issues/859)).

This repository's runtime use of the package was narrow:

- Every contract file built plain objects: `{ method, path, body?, query?, pathParams?, responses, summary? }`.
- `@ysk-kit/api-http` flattened that shape and mounted it on Express and Fastify without `@ts-rest/express` or `@ts-rest/fastify`.
- OpenAPI used Zod 4 `z.toJSONSchema` in `packages/api-http/src/openapi.ts` without `@ts-rest/open-api`.

## Decision

Execute the recorded v2 exit path:

- Replace `@ts-rest/core` with the zero-dependency in-tree `defineContract` builder (`packages/contracts/src/contract.ts`), keeping `initContract` exported from `@ysk-kit/contracts` as a backward-compatible alias.
- Remove `@ts-rest/core` from `packages/contracts/package.json` (`packages/contracts/src/ts-rest-pin.test.ts` guards against re-introducing it).
- Update `packages/api-http/src/openapi.ts` to emit full-fidelity OpenAPI 3.1 (`responses` schemas, `path` and exploded `query` parameters, and `BearerAuth` security schemes) directly from Zod 4 schemas.
- Expose optional `createContractClient` in `@ysk-kit/sdk` alongside existing resource helpers while keeping Express 5 and Fastify 5 as the HTTP adapters.

## Consequences

- Zero unmaintained release-candidate dependencies in `@ysk-kit/contracts`.
- Existing route trees, Express/Fastify adapters, and `client.<resource>.<method>` SDK surfaces remain 100% compatible, while new routes also get automatic typing via `client.contract.<resource>.<method>` and complete OpenAPI 3.1 schemas for Rust and polyglot clients.
