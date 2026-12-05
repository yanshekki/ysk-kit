# ADR 0001：由 ts-rest 退場至倉內 `defineContract`

語言：中文 · [English](0001-ts-rest.md)

- 狀態：已接受（2026-12-05 完成倉內退場）
- 日期：2026-10-01

## 背景

`@ysk-kit/contracts` 先前依賴精確版本 `@ts-rest/core@3.53.0-rc.1`（2025 年 6 月 2 日發布後上游長期未再更新，見 [ts-rest/ts-rest#859](https://github.com/ts-rest/ts-rest/issues/859)）。

本倉實際執行時僅使用其路由純物件結構：

- 每個合約檔只建立 `{ method, path, body?, query?, pathParams?, responses, summary? }` 純物件。
- `@ysk-kit/api-http` 展平該結構並掛載至 Express 與 Fastify，不依賴 `@ts-rest/express` 或 `@ts-rest/fastify`。
- OpenAPI 於 `packages/api-http/src/openapi.ts` 直接使用 Zod 4 `z.toJSONSchema` 產生。

## 決策

執行原先規劃之退場路徑：

- 以零外部依賴的倉內 `defineContract`（`packages/contracts/src/contract.ts`）取代 `@ts-rest/core`，並保留 `initContract` 相容別名匯出。
- 自 `packages/contracts/package.json` 移除 `@ts-rest/core`（由 `packages/contracts/src/ts-rest-pin.test.ts` 防止再次引入）。
- 升級 `packages/api-http/src/openapi.ts` 直接由 Zod 4 輸出完整 OpenAPI 3.1（含 `responses` Envelope Schema、`path` 與展開之 `query` 參數，以及 `BearerAuth` 安全宣告）。
- 於 `@ysk-kit/sdk` 額外提供 `createContractClient` 自動推導呼叫端，並完全保留既有 `client.<resource>.<method>` 介面與 Express 5 / Fastify 5 轉接器。

## 後果

- `@ysk-kit/contracts` 不再帶有任何停止維護的 RC 套件供應鏈風險。
- 既有路由樹、Express/Fastify 轉接器與 SDK 完全向下相容，同時新路由可直接透過 `client.contract` 取得自動型別推導，並為 Rust 與多語言客戶端提供完整 OpenAPI 3.1 規格。
