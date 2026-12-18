# 绯月 Decisions API 与「此刻所想」改造代码复审报告（R2）

- **审核对象**：对 R1 严格审核报告 [DECISIONS_API_CODE_REVIEW_2026-12-19.md](DECISIONS_API_CODE_REVIEW_2026-12-19.md) 中全部 6 项发现（`F-01`–`F-06`）的修复结果及整体回归状态
- **审核范围**：`desktop/ai-workflow-model.mjs`、`desktop/knowledge-research.mjs`、`desktop/personality-diary.mjs`、`desktop/local-vision.mjs`、`desktop/personality-nags.mjs`、`desktop/agy-cli-client.mjs`、`agent/tests/ai-workflow.test.mjs`、`agent/tests/decisions-api.test.mjs` 及 8 个关联测试套件
- **代码基线**：分支 `codex/workspace-checkpoint-20261120`，HEAD `e5522eb`（含工作区未提交改动）
- **审核时间**：2026-12-19（JST）
- **审核方式**：逐项核查修复代码行 + 带超时实跑全部 8 个关联测试套件（未修改业务代码）
- **实际执行命令与原样摘要**：
  - `Remove-Item 'Env:bandao_api_key','Env:bandao_api_high_key' -ErrorAction SilentlyContinue; node --test --test-timeout=15000 personal-digital-companion/agent/tests/decisions-api.test.mjs personal-digital-companion/agent/tests/ai-gateway-guard.test.mjs personal-digital-companion/agent/tests/ai-workflow.test.mjs personal-digital-companion/agent/tests/knowledge-library.test.mjs personal-digital-companion/agent/tests/memory-refinement.test.mjs personal-digital-companion/agent/tests/scene-curiosity.test.mjs personal-digital-companion/agent/tests/agy-cli.test.mjs personal-digital-companion/agent/tests/task-log-reader.test.mjs`
  - 结果：**105/105 全部通过，0 失败，耗时 4875 ms**（测试时保留本机 `decisions-api-free` 环境变量，验证了测试隔离生效；`bandao_api_key` 为原有测试套件依赖的本地环境前置，非本次新增问题）。
- **审核结论**：**通过**
- **审核中是否改动业务代码**：否；无临时文件残留
- **状态**：待用户确认

---

## 一、R1 遗留项逐项核销

| 编号 | 级别 | R1 问题摘要 | R2 核查位置与实况 | 状态 |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | 高 | `ai-workflow-model.mjs` 漏检 `aiLocalOnly`；`ai-workflow.test.mjs` 回归失败且未隔离 `decisions-api-free` | `desktop/ai-workflow-model.mjs` L68、L250、L284 已保存并校验 `localOnly`；`agent/tests/ai-workflow.test.mjs` L20 已屏蔽 `decisions-api-free`，27/27 全通过 | **已闭环** |
| **F-02** | 中 | 知识库深度思考矫正后复检漏检 `same_concept`/`contradicts`，且 `reJudged === null` 时误放行 | `desktop/knowledge-research.mjs` L278–326 已抽出共用 `evalJudgement` 校验全部 4 项，`reEval` 为空时记录 `recheckMissing: true` 并保守置 `explains: false, fits: false`；`decisions-api.test.mjs` 已补专项回归用例并通过 | **已闭环** |
| **F-03** | 中 | `reviewDiaryThread` 未传 `signal` | `desktop/personality-diary.mjs` L42、L61、L1258 已补齐 `signal` 参数并透传至 `tryGeminiDecisions` | **已闭环** |
| **F-04** | 中 | `localVision` 忽略第 4 参数 `schema`，真实运行时忙闲判定可能退化 | `desktop/local-vision.mjs` L21–64 已支持 `options = {}` 与 `schema`（JSON Schema 约束 + `parseVisionJson` + `valid` 校验返回 `{ data, text }`） | **已闭环** |
| **F-05** | 中 | `personality-nags.mjs` 的 `explained` 批量判断在 `candidates()` 未限流 | `desktop/personality-nags.mjs` L142、L158–180 已限制单轮最多 3 次在线 Decisions 调用，超限回退原 `verdict` 队列 | **已闭环** |
| **F-06** | 低 | `resolveAgyDeepModel` 未复用 `agy models` 清单缓存与额度耗尽冷却 | `desktop/agy-cli-client.mjs` L197–249 已抽出共享 `loadModelCatalog`，复用原始清单与 `RESOURCE_EXHAUSTED`/`AUTH_REQUIRED` 冷却处理 | **已闭环** |

---

## 二、本轮新发现

无新发现问题，无残留遗留问题。
