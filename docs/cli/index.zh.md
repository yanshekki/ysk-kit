# CLI

Language: [English](index.md) · 中文

YSK Kit 附帶兩套產生器與一組工作區 script。

| 工具 | 用途 | 手冊 |
|---|---|---|
| `ysk-kit`（`yskk`） | 輸出精簡倉／模組 context 地圖、執行壓縮 `verify`、加模組或單一路由、加能力、產生 OpenAPI 3.1 或 Rust 合約型別、更新護欄、掃描 agent／錯誤／日誌／供應鏈／docs-budget 規則、寫或檢查功能計劃、診斷產品 | [ysk-kit.zh.md](ysk-kit.zh.md) |
| `create-ysk-app` | 從本 kit 產生 Node.js 或 Rust 產品（`--runtime node\|rust`） | [create-ysk-app.zh.md](create-ysk-app.zh.md) |
| `@ysk-kit/examples` | 把已完成的產品 overlay 套用到新目的地 | [examples.zh.md](examples.zh.md) |
| 根 `package.json` scripts | 開發、測試、遷移、種子、lint | [workspace-scripts.zh.md](workspace-scripts.zh.md) |
| `.env` / `.env.example` | 運行時設定 | [env.zh.md](env.zh.md) |

從 npm：`npm create @ysk-kit/app` 或 `pnpm create @ysk-kit/app`（npm 上沒有無 scope 的 `create-ysk-app` 套件）。從本倉：`pnpm --filter @ysk-kit/create-app start`。無參數執行 `pnpm ysk-kit` 或 `create-ysk-app` 會列印英文 `--help`。中文手冊是完整參考。

`YSK_ROOT` 決定 `ysk` 修補哪一棵樹。二進制預設是本倉；測試與產生出來的產品把 `YSK_ROOT` 設成產品根目錄。
