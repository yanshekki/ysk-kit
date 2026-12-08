# 操作手冊

Language: [English](README.md) · 中文

給人與 agent 的逐步操作。法律：[AGENTS.zh.md](../../AGENTS.zh.md)。程序：[skills](../skills/index.zh.md)。行業產品 overlay 仍在 [examples/](../../examples/README.zh.md)——不要把這些頁面當成開倉脚手架。

| 若要… | 操作手冊 | Skill |
|---|---|---|
| 加入 hexagonal HTTP 資源 | [加模組](add-module.zh.md) | [add-module](../skills/add-module.zh.md) |
| 還原 llm／team／billing／push | [加能力](add-capability.zh.md) | [add-capability](../skills/add-capability.zh.md) |
| 排一個 admin 清單+詳情儀表板 | [Admin 雙欄版面](admin-dual-pane-layout.zh.md) | [layout-system](../skills/layout-system.zh.md) |
| 用 PHP（或其他 HTTP 客戶端）呼叫 Kit API | [PHP OpenAPI 客戶端](php-openapi-client.zh.md) | [ADR 0002](../adr/0002-polyglot-clients.zh.md) |
| 可選 dest Rust crate 放在 `ICryptoPort` 背後（Node API） | [Rust sidecar](rust-sidecar.zh.md) | [ADR 0002](../adr/0002-polyglot-clients.zh.md)、[ADR 0003](../adr/0003-dual-runtime-rust.zh.md)、[flavors](../guides/flavors.zh.md) |
| 連接 `ysk-server` 10 條鏈 HTTPS/WSS RPC Gateway | [區塊鏈 RPC Gateway 對接](blockchain-rpc.zh.md) | [add-capability](../skills/add-capability.zh.md)、[flavors](../guides/flavors.zh.md) |
| 用垂直 TDD 實作一個功能接縫 | [垂直 TDD 切片](vertical-tdd-slice.zh.md) | [write-tests](../skills/write-tests.zh.md)、[test-plan](../skills/test-plan.zh.md) |
| 除錯跨租戶洩漏 | [除錯租戶隔離](debug-tenancy-isolation.zh.md) | [debug-issue](../skills/debug-issue.zh.md)、[security-review](../skills/security-review.zh.md) |
| 把 INTERNAL 日誌變成紅燈測試 | [檢查錯誤日誌](review-error-logs.zh.md) | [error-log-review](../skills/error-log-review.zh.md) |
| 掃描 Node／PHP／Rust／lockfile／Actions pin | [掃描供應鏈](scan-supply.zh.md) | [supply-scan](../skills/supply-scan.zh.md) |
