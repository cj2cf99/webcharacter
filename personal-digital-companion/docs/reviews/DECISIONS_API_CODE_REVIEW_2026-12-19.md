# 绯月 Decisions API 与「此刻所想」改造代码严格审核报告

- **审核对象**：绯月子项目 `personal-digital-companion` 中「Gemini Decisions API 接入（第一档 + 第二档）」与「此刻所想重构」全部实现改动
- **审核范围**：`desktop/ai-gateway.mjs`、`desktop/public-search.mjs`、`desktop/personality-nags.mjs`、`desktop/personality-diary.mjs`、`desktop/ai-workflow-model.mjs`、`desktop/news-editorial.mjs`、`desktop/diary-audit.mjs`、`desktop/conversation-routing.mjs`、`desktop/screen-question-host.mjs`、`desktop/agy-cli-client.mjs`、`desktop/knowledge-research.mjs`、`desktop/memory-refinement.mjs`、`desktop/topic-memory.mjs`、`desktop/scene-curiosity.mjs`、`desktop/shell.mjs` 及对应测试文件
- **对照依据**：
  - [DECISIONS_API_DESIGN_2026-12-19.md](../DECISIONS_API_DESIGN_2026-12-19.md)
  - [HANDOFF_DECISIONS_API_2026-12-19.md](../HANDOFF_DECISIONS_API_2026-12-19.md)
  - 全局开发原则（单人自用、最简化设计）与架构守卫
- **代码基线**：分支 `codex/workspace-checkpoint-20261120`，HEAD `e5522eb`（含工作区未提交开发改动）
- **审核时间**：2026-12-19（JST）
- **审核方式**：全量 `git diff` 逐行静态审查 + 8 个相关测试套件实测（均带 `--test-timeout`）
- **实际执行命令与原样摘要**：
  1. 带本机默认环境变量运行 8 个测试套件（`--test-timeout=20000`）：`ai-workflow.test.mjs` 出现 8 项失败并超时挂起超过 60 秒（已按超时规则终止）。
  2. 清除 `decisions-api-free` 后运行 7 个非 workflow 测试套件（`decisions-api.test.mjs`、`ai-gateway-guard.test.mjs`、`knowledge-library.test.mjs`、`memory-refinement.test.mjs`、`scene-curiosity.test.mjs`、`agy-cli.test.mjs`、`task-log-reader.test.mjs`）：**77/77 全部通过（1596 ms）**。
  3. 清除 `decisions-api-free`、`bandao_api_key`、`bandao_api_high_key` 后单独运行 `ai-workflow.test.mjs`（`--test-timeout=15000`）：**26/27 通过，1 项失败**——`单模型注入时本地整理、服务器文本、评价、日记和唠叨仍串行`（`ai-workflow.test.mjs:659`，`assert(seen.some(x=>x.startsWith('memory-refinement:review')))` 失败）。
- **审核结论**：**不通过（存在高危回归与数处需修正的边界缺陷，修复后复测通过即可放行）**
- **审核中是否改动业务代码**：否；无临时文件残留
- **状态**：待用户确认

---

## 一、需求与设计一致性核对

| 核对项 | 结果 | 说明 |
| :--- | :--- | :--- |
| 做题相关（`study-host.mjs`）不走 Decisions | 通过 | 未改动 `study-host.mjs` |
| 剔除 `agy-local-model.mjs` 意图预分流 | 通过 | 未新增 Decisions 意图分流（现有 diff 为既有 `agyOnly` 改动） |
| 对话路由：正则优先 + Decisions 兜底 | 通过 | 同步 `conversationRoute` 保持不变，仅兜底 `question` 时经 `refineFallbackRoute` 做 `>= 0.80` 高置信度保底 |
| 知识库落库前 Decisions 合理性判定 + AGY 中档中高思考矫正 | 部分通过 | 主流程已实现，但矫正后复检存在漏检和空值放行缺陷（见 F-02） |
| 「此刻所想」改为先文字后窥屏判忙闲、不接 Decisions | 部分通过 | 流程方向正确且未接 Decisions，但 `localVision` 忽略 `schema` 存在运行时解析退化风险（见 F-04） |
| `score` 题型以期望分为主、不硬卡 `confidence` | 通过 | `personality-diary.mjs` 和 `knowledge-research.mjs` 均正确按 `score` 期望值判定 |

---

## 二、发现清单

| 编号 | 级别 | 类别 | 具体定位与问题描述 | 影响 | 可落地修改建议 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-01** | **高** | Bug / 回归 | **`desktop/ai-workflow-model.mjs`（L67–76、L250–255、L289–292）未检查 `aiLocalOnly`，且 `agent/tests/ai-workflow.test.mjs` 存在回归失败与测试未隔离云端环境变量。**<br>1. `singleClosedJudgment` 与 `execute` 的 `phase === 'check'` 拦截均只判断 `!skill?.onDevice && !skill?.agyOnly`，遗漏了 `aiLocalOnly`；<br>2. 本机默认带 `decisions-api-free` 跑 `ai-workflow.test.mjs` 时会误打真实公网导致 8+ 项失败并超时挂起；<br>3. 即使清除云端 Key，`ai-workflow.test.mjs:659` 仍失败（`memory-refinement:review` 未出现在 `seen`）。 | 明确要求本机执行的任务被外发云端；`ai-workflow.test.mjs` 无法通过回归。 | 1. 在 `memory()` 构造 `input` 时记录 `localOnly: Boolean(aiLocalOnly)`，并在 L68、L250 增加 `!input.localOnly` 守卫；<br>2. 排查修复 `ai-workflow.test.mjs:659` 回归（核对 `memory-refinement` 复核路径）；<br>3. 在 `ai-workflow.test.mjs` 测试入口清除 `decisions-api-free`，防止开发机单测误触发公网请求。 |
| **F-02** | **中** | Bug | **`desktop/knowledge-research.mjs`（L309–318）深度思考矫正后的复检漏检 `same_concept`/`contradicts`，且复检调用失败返回 `null` 时会误放行。**<br>首次判定（L285–287）检查 4 项（`explains_score`、`fits_score`、`same_concept`、`contradicts`），但矫正后复检（L310–316）只判断 `reE < 1.5 \|\| reF < 1.5`。当初版因同名异义或矛盾触发矫正时，复检完全忽略冲突项；若 `reJudged` 返回 `null`（网络失败/429），`stillBad` 为 `false` 会直接把未复检结果标为 `correctedOk = true` 放行。 | 同名异义或矛盾内容矫正后可能绕过复检直接污染知识库；Decisions 临时不可用时误放行脏数据。 | 抽一个共用辅助判断 `isBadJudgement(judged, hasCurrent)` 同时校验 4 项；若 `reJudged` 为 `null`（复检失败），保守处理不自动放行（或仅在 `data.explains && data.fits && !data.contradicts && (hasCurrent ? data.sameConcept !== false : true)` 时放行并在 `trace` 记录复检缺失）。 |
| **F-03** | **中** | 边界缺漏 | **`desktop/personality-diary.mjs`（L43–61）`reviewDiaryThread` 调用 `tryGeminiDecisions` 未传 `signal`。**<br>函数签名缺少 `signal` 透传，前台抢占、锁屏或退出中断日记任务时，Decisions HTTP 请求不会立即取消。 | 后台任务中止时仍可能残留最多 10 秒无效网络请求。 | 为 `reviewDiaryThread` 增加可选 `signal` 参数（并从调用处传入），透传到 `tryGeminiDecisions(..., { signal, purpose: '手记悬念价值评分' })`。 |
| **F-04** | **中** | 运行时隐患 | **`desktop/scene-curiosity.mjs`（L24–42）与 `desktop/shell.mjs`（L465、L569）接入的 `localVision` 不支持 `schema` 参数，存在忙闲判定静默退化风险。**<br>`desktop/local-vision.mjs`（L20、L51–58）只接收 `(question, images, signal)`，忽略第 4 参数 `{ schema: busyCheck }` 且固定注入自然语言 `VISION_SYSTEM_PROMPT`。真实运行时若 4B 视觉模型未输出标准 JSON，`parseVisionJson` 返回 `null`，`checkUserBusy` 会静默返回 `{ busy: false }`（永远判不忙）。 | 单测 mock 能过，但真实桌面运行时“窥屏判忙闲”可能频繁失效、照常打扰用户。 | 在 `local-vision.mjs` 支持可选第 4 参数 `options?.schema`（传入 `schema` 时用极简 JSON system prompt 或 `response_format` 约束输出），并在 `checkUserBusy` 保留 `parseVisionJson` 兜底。 |
| **F-05** | **中** | 机制不一致 | **`desktop/personality-nags.mjs`（L151–174）`explained` 批量判断直接在 `candidates()` 循环里在线调 Decisions，未沿用 `initiative` 模式的 `assessPending` 节流上限。**<br>虽然命中后写入了 `store.verdict(batchKey, label)` 缓存，但首次遇到多笔未缓存消费时会在 `candidates()` 中连续同步发起多次网络请求。 | 首次扫描多笔消费时延迟放大，与同文件 `classifyExpense` 的节流设计不一致。 | 在 `candidates()` 中限制单轮在线调 Decisions 的次数（如每轮最多 3 次，超限落回原 `verdict` 队列），与 `assessPending` 节流保持一致。 |
| **F-06** | **低** | 冗余 / 可简化 | **`desktop/agy-cli-client.mjs`（L197–216）`resolveAgyDeepModel` 独立跑 `agy models` 且吞掉所有异常，未复用 `resolveAgyModel` 的清单缓存与 `RESOURCE_EXHAUSTED` / `AUTH_REQUIRED` 冷却处理。** | 遇到额度耗尽时不会触发全局 20 分钟冷却；且比共享清单多起一次 `agy models` 子进程。 | 让 `resolveAgyModel` 和 `resolveAgyDeepModel` 共享同一份 `agy models` 原始清单缓存与错误分类逻辑，减少重复代码与子进程开销。 |
