---
name: add-module
description: >
  用 ysk-kit add module 加入 hexagonal HTTP 模組（合約、DTO、Express+Fastify、SDK、網頁）。
  使用者要新資源、新 API 路由、ysk-kit add module 或 /add-module 時使用。
  中文：加模組、HTTP 切片、org 範圍、Express 與 Fastify 測試。
  不要用於人手 mkdir apps/api/src/modules，或還原 llm／team／billing／push（add-capability）。
---

# Skill：加模組

Language: [English](add-module.md) · 中文

加入業務 HTTP 資源。跟隨 [docs/recipes/add-module.zh.md](../recipes/add-module.zh.md)。法律：[AGENTS.zh.md](../../AGENTS.zh.md)。CLI：[ysk-kit](../cli/ysk-kit.zh.md)。若協議要求計劃，先完成 [plan-feature](plan-feature.zh.md)。

## 觸發

- 新的業務資源或 `/v1/<name>` 路由。
- 使用者說 `ysk-kit add module`、「新實體」或「新 HTTP 切片」。

不要人手 mkdir `apps/api/src/modules/<name>`。

## 輸入

| 輸入 | 必要 | 備註 |
|---|---|---|
| Kebab 名稱 | 是 | `booking`、`inventory-item`。必須符合 `^[a-z][a-z0-9-]*$` |
| `--prisma`／`--sqlx` | 通常 | `--prisma` 合併 Prisma model fragment；`--sqlx` 於 `--runtime rust` 產生 Rust `crates/*` 切片與 SQLx 遷移檔 |
| `--crud`／`--fields <spec>`／`--org-scoped` | 否 | `--crud` 輸出五端點 CRUD；`--fields` 定義 DTO／DB／UI 欄位；`--org-scoped` 加入 `organizationId` 租戶隔離 |
| `--web`／`--no-web` | 否 | 預設 `--web`。沒有 Vite 應用時用 `--no-web` |

## 步驟

1. 選 kebab-case 名稱。不要人手建立資料夾。（若只需為既有模組加單一端點，改用 `pnpm ysk-kit add route <module> <action>`。）
2. `pnpm ysk-kit add module <name> --prisma --web [--crud --fields "<spec>" --org-scoped]`（`--runtime rust` 用 `--sqlx`；沒有 Vite 用 `--no-web`）。
3. 在 `@ysk-kit/contracts` 與 Prisma model 擴充 DTO、command 與欄位。保留 `OkSchema`／`ErrSchema`。
4. 規則放在 `application/<name>-service.ts`。
5. Prisma 留在 `infra/`。客戶端只用 `@ysk-kit/sdk`／`@ysk-kit/web-sdk`。
6. schema 有變就跟隨 [db-migration](db-migration.zh.md)（審查 SQL；未經同意不要 `migrate reset`）。然後 `pnpm gen:openapi`。
7. 若資源以 org 為範圍，在 `application/` 查 membership（範本：`requireBiller`），並加跨租戶 memory-port 案例。見 [security-review](security-review.zh.md)。
8. [驗證改動](verify-change.zh.md)。

## 驗證

```bash
pnpm --filter @ysk-kit/api exec vitest run src/modules/<name>
pnpm ysk-kit verify --agent
```

- [ ] 切片檔來自產生器（沒有平行目錄樹）
- [ ] 沒有 TypeScript `enum`
- [ ] 客戶端沒有 Prisma，也沒有 raw `fetch`
- [ ] schema 變更跟隨 [db-migration](db-migration.zh.md)
- [ ] org 範圍：`application/` 查 membership + 其他 org 負面測試
- [ ] **Express 與 Fastify** 都有 HTTP 測試（兩個 adapter 的 `*.app.test.ts`）

## 輸出格式

```md
## Add module — <kebab>
Generator: ysk-kit add module --prisma --web
Org-scoped: yes (requireBiller/requireMember + negative test) | no
Prisma: additive | expand/contract | none
HTTP tests: Express + Fastify
OpenAPI: path listed
```

## 完成條件

list + create（或所要求的動詞）走 envelope，memory-repo 測試覆蓋新規則，**兩個** HTTP adapter 都有 app 測試，OpenAPI 看得到路徑，上述五條命令全綠。

## 反模式

| 症狀 | 改為 |
|---|---|
| 人手做 `modules/<name>` | 刪掉；跑產生器 |
| 在 register 函式做授權 | `application/` 的 `requireBiller` |
| 只有 Express SuperTest | Fastify `createFastifyApp` 案例 |
| 更新了 Prisma repo 卻沒更新記憶體 repo | 兩邊都更新 |

## 升級／詢問

org 範圍資源無法用 `requireMember`／`requireBiller` 之前，或略過 Fastify 測試之前，先問。
