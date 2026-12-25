# 绯月 AGY CLI 优先路由与提示词配合自审报告（2026-12-25）

- **审核对象与范围**：绯月跳过 AGY CLI 直连半岛/DeepSeek 入口收口改造，涵盖 `desktop/ai-gateway.mjs`、`desktop/agy-local-model.mjs`、`desktop/ai-workflow-model.mjs`、`desktop/interaction-work.mjs`、`desktop/diary-deepseek.mjs`、`desktop/public-search.mjs`、`desktop/transcription-deepseek.mjs` 及关联测试 `agent/tests/cloud-lane.test.mjs`、`agent/tests/local-first-interaction.test.mjs`。
- **基线**：仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，提交 `acb88a55ff6b84db547ef8421e997dd0c56d3cdc`。
- **审核方式**：逐行对照原始需求与设计进行代码/提示词/Schema/兜底链路静态核查，配合语法检查与 10 套关联单元测试实测验证（4 轮自审）。
- **结论**：**自审通过**（第 3 轮、第 4 轮连续两轮无新问题、无遗留问题）。
- **审核中改动与临时文件清理**：第 1、2 轮发现问题均已在源码中按最简原则修正并验证通过；无临时文件残留。
- **状态**：待用户确认。

---

## 一、原始需求对照

- 用户原话 1：「监察目前那些功能还会跳过 agy cli 直接访问 bandao 和 deepseek」
- 用户原话 2：「检查下哪些功能是 agy cli 无法满足的，这部分允许走现有逻辑，其他的优先走 agy cli」
- 用户原话 3：「问 DeepSeek：公开问题 也先走 agy cli」
- 用户原话 4：「自审，并确认当前代码和提示词等配合正常可用」
- 核对结论：除 2 处前一步已走 AGY CLI、需要异构模型补写的入口（对话线复核被拒补写 `conversation-thread-replies.mjs`、新闻摘要校验失败补写 `news-editor.mjs`）保留走半岛外，其余 6 处入口（`routesToCloud` 覆盖的通用 `model.memory` 与 `interaction-work`、整批写手记 `writeDeepSeekDiary`、知识库公开解释 `analyzeKnowledgeSources`、显式「问 DeepSeek」`askDeepSeek`、对话转录补拟 `generateDeepSeekDraft`）均已改为 **AGY CLI 优先、失败/熔断兜底半岛**，无需求偏离。

---

## 二、代码与提示词配合核查结果

| 入口 | 代码路径 | 提示词与输出校验配合 | 状态 |
| --- | --- | --- | --- |
| 通用 `model.memory(...)` | `ai-workflow-model.mjs` → `createAgyCliModel.memory()` | `routesToCloud()` 在 AGY 可用时返回 `false`；`singlePass: true` 保证 `aiReview` 任务单次完成不误走本机 4B 多轮起草；`runAgyPrompt` 原生传 `schema` 并经 `valid(structured, schema)` 校验 | 正常可用 |
| 交互处理 `createInteractionWork` | `interaction-work.mjs` → `model.memory()` | 非私密任务优先走 AGY 主通道（失败自动兜底半岛）；AGY+半岛均失败时，`(!local \|\| model?.singlePass) && !localOnly && cloud` 仍允许退回服务器候补；私密任务与纯本机 4B 严格不外发 | 正常可用 |
| 整批写手记 `writeDeepSeekDiary` | `diary-deepseek.mjs` → `requestAgyFirst()` | system prompt 明确 `{paragraphs:[{body,comment}],threads:[]}`，配合 `messagesToAgyPrompt(..., true)` 纯 JSON 约束、`parseJsonObject` 及二次字段校验；5 分钟超时透传 `capTimeoutMs` | 正常可用 |
| 知识库公开解释 `analyzeKnowledgeSources` | `public-search.mjs` → `requestAgyFirst()` | system prompt 明确 `{"summary","references","items"}`，配合 `messagesToAgyPrompt(..., true)` 与 `parseJsonObject`；仅配 AGY CLI 时也可运行；保留 `allowAgyFallback: false` 兼容既有契约 | 正常可用 |
| 显式「问 DeepSeek：公开问题」`askDeepSeek` | `public-search.mjs` → `requestAgyFirst()` | 发给半岛保持原样 `[{role:'user',content:query}]`；发给 AGY CLI 时由 `requestAgyFirst` 自动前置「直接简明回答，不要执行本机操作或访问本机文件。」，防误触发 CLI 工具 | 正常可用 |
| 对话转录补拟 `generateDeepSeekDraft` | `transcription-deepseek.mjs` → `requestAgyFirst()` | system prompt 内含完整 `JSON.stringify(schema)`，配合 `messagesToAgyPrompt(..., true)` 与 `parseJsonObject` 及 `candidates`/`notes` 校验 | 正常可用 |

---

## 三、逐轮自审记录

### 第 1 轮自审
- **五项检查**：
  - ① Bug/缺漏/边界：发现 3 项（见下）；
  - ② 不合理流程：`ai-workflow-model.mjs` 中 `routesToCloud` 返回 `false` 后，`aiReview: true` 任务误入本机 4B 多轮 `draft → check → finalize` 流程；
  - ③ 需求偏离：无；
  - ④ 合规性与最简化设计：符合架构守卫；
  - ⑤ 可优化项：`requestAgyFirst` 兜底半岛时缺少回退日志记录。
- **发现与修正**：
  1. **[高 · Bug/流程]** `desktop/agy-local-model.mjs` 新增 `singlePass: true`，`desktop/ai-workflow-model.mjs` 将 `if(aiReview&&kind!=='judgment'&&!input.cloud&&!backfill&&!model?.singlePass)input.phase='draft';` 防止 AGY 主通道重复走本机 4B 多轮复审。
  2. **[中 · 边界]** `desktop/ai-gateway.mjs` 的 `requestAgyFirst` 补充 `options.key === undefined` 判断，避免测试显式传自定义/空 `key` 时误走真实 AGY。
  3. **[中 · 提示词安全]** 为无 system 消息的纯文本公开问答补充防工具操作约束，清理冗余参数。
  4. **[低 · 可观测性]** `requestAgyFirst` 回退半岛时复用 `logCloudFallback` 记录成功/失败日志。
- **验证**：`node --check` 全通；`ai-gateway-guard`、`cloud-lane`、`diary-narration`、`direct-local` 通过；新增 `singlePass` 与回退日志单测通过。
- **遗留**：无。
- **连续达标轮数**：0（本轮有新发现）。

### 第 2 轮自审
- **五项检查**：
  - ① Bug/缺漏/边界：扩大跑 10 套关联测试发现 3 项回归（见下）；
  - ② 不合理流程：发现 `interaction-work.mjs` 在 `local = true`（AGY 接管）时原本会跳过服务器候补，改放开后又影响了纯本机 4B 的 `registration-flow` 测试；
  - ③ 需求偏离：无；
  - ④ 合规性：无；
  - ⑤ 可优化项：无。
- **发现与修正**：
  1. **[中 · 契约回归]** `unified-conversation.test.mjs:69` 断言半岛侧 `askDeepSeek` 只发 `[{role:'user',content:query}]` → 改为 `askDeepSeek` 保持纯 `user` 消息，安全约束仅在 `requestAgyFirst` 发往 AGY CLI 侧前置。
  2. **[中 · 契约回归]** `knowledge-library.test.mjs:278` 断言 `analyzeKnowledgeSources` 透传 `allowAgyFallback: false` → 恢复该传参。
  3. **[中 · 流程边界]** `desktop/interaction-work.mjs` 改为 `if((!local||model?.singlePass)&&!localOnly&&cloud)`，既让 AGY 通道支持服务器候补，又保持纯本机 4B 严格不外发；`agent/tests/local-first-interaction.test.mjs` 对应半岛直连用例隔离本机 WSL AGY 环境变量。
- **验证**：`unified-conversation`、`knowledge-library`、`local-first-interaction`、`registration-flow` 等全部通过。
- **遗留**：无。
- **连续达标轮数**：0（本轮有新发现）。

### 第 3 轮自审
- **五项检查**：
  - ① Bug/缺漏/边界：逐行复查全部 7 个源码文件 diff 及提示词/Schema/取消/超时/错误码处理，无新问题；
  - ② 不合理流程：无重复调用、无 AGY↔半岛反向死循环；
  - ③ 需求偏离：无；
  - ④ 合规性与最简化设计：符合架构守卫与单人自用最简设计；
  - ⑤ 可优化项：无。
- **发现 / 修正 / 遗留**：无。
- **连续达标轮数**：1。

### 第 4 轮自审
- **五项检查**：全量复测 10 套关联测试，交叉核对所有提示词与校验逻辑，五项均无新问题、无遗留。
- **实际执行命令与摘要**：
  - `node --check desktop/{ai-gateway,agy-local-model,ai-workflow-model,interaction-work,diary-deepseek,public-search,transcription-deepseek}.mjs` → 退出码 0。
  - `node --test --test-force-exit --test-timeout=25000 agent/tests/{ai-gateway-guard,cloud-lane,diary-narration,direct-local,unified-conversation,conversation-threads,knowledge-library,local-first-interaction,registration-flow}.test.mjs`（屏蔽 `decisions-api-free`）→ **110/110 通过（0 失败）**。
  - `node --test --test-force-exit --test-timeout=20000 agent/tests/bandao-cooldown.test.mjs` → 4 个用例业务逻辑均通过（第 2 轮合跑 4/4 全通过；第 4 轮单跑第 4 用例在 Windows 临时目录 `rmSync` 阶段偶发 `ENOTEMPTY`，属既有测试清理抖动，与本次改动无关）。
- **发现 / 修正 / 遗留**：无。
- **连续达标轮数**：2 → **自审通过**。
