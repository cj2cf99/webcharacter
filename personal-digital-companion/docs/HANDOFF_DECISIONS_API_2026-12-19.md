# Handoff：绯月接入 Gemini Decisions API 与「此刻所想」改造（2026-12-19）

- **时间**：2026-12-19（JST）
- **仓库**：`g:\selftool\WebCharacter`（子项目 `personal-digital-companion`）
- **Git 基线**：分支 `codex/workspace-checkpoint-20261120`，提交 `e5522eb`
- **完整设计方案**：[DECISIONS_API_DESIGN_2026-12-19.md](DECISIONS_API_DESIGN_2026-12-19.md)
- **方案评审记录**：[DECISIONS_API_PLAN_REVIEW_2026-12-19.md](reviews/DECISIONS_API_PLAN_REVIEW_2026-12-19.md)

---

## 一、本会话已完成事项

1. **方案评审与收口**：完成对原 `decisions_api_plan.md` 的代码级评审与修订，形成最终设计方案 [DECISIONS_API_DESIGN_2026-12-19.md](DECISIONS_API_DESIGN_2026-12-19.md)。
2. **前置共用通道已落地并过测试**：
   - `desktop/ai-gateway.mjs`（L598–L683）：新增 `isDecisionsConfigured()`、`requestGeminiDecisions()`、`resetDecisionsCooldown()`；独立读取环境变量 `decisions-api-free`（绝不复用被排除的 `gemini_aoxing_API_KEY`），复用 `networkPool` 与 `taskAudit` 脱敏，含 HTTP 429 与连续 2 次网络故障 60s 冷却。
   - `agent/tests/ai-gateway-guard.test.mjs`：已将 `decisions-api-free` 与新增导出纳入守卫，实测 `node --test --test-timeout=15000 agent/tests/ai-gateway-guard.test.mjs` **3/3 通过**。
3. **真实链路最小端到端验证通过**：
   - 本机 Windows 账号 `asura` 的 `User` 环境变量已配置 `decisions-api-free`（len=53）。
   - 实测直连 `https://generativelanguage.googleapis.com/v1beta/decisions` / `gemini-decision-2`，单次并行评估 `noul` + `choice` + `score` 三题总耗时 **370 ms**，全部返回正常。
   - **关键实测经验**：`score` 题型返回多档概率分布期望分，`confidence` 天然低于 `noul`/`choice`（如 `score=1.53` 时 `confidence=0.48`）；**实现时 `score` 判定必须以期望分本身为主，不要卡高 `confidence`**。

---

## 二、已确认的用户硬约束（下一会话务必严格遵守）

1. **做题相关（`study-host.mjs`）不走 Decisions**；`agy-local-model.mjs` 意图预分流已剔除。
2. **对话路由**：`conversation-routing.mjs` 保持同步函数不变；**正则抓到任务/记录/提醒等明确指令直接跳过 Decisions 走现有任务确认流程**；仅正则兜底落到 `question`（认为没有任务登记）时，才在 `screen-question-host.mjs` 调 Decisions 做意图确认保底（高置信度 `>= 0.80` 才覆盖）。
3. **知识库（`knowledge-research.mjs`）**：落库前做 Decisions 合理性判定；判定不合理时，触发 **AGY CLI 深度思考矫正**（允许动态选用**中档模型 + 中/高思考强度**，高思考优先、中思考次之，不写死具体版本号，匹配不到回退现有默认档）。
4. **「此刻所想」（`scene-curiosity.mjs` + `shell.mjs`）**：**不接入 Decisions**。重构为「先生成与当前屏幕画面无关的文字档内容 → 准备弹窗/提问打扰用户前通过现有 `vision` 窥屏仅确认用户是否忙（`busy: boolean`）→ 忙则暂缓保留文字，不忙再发」；不保存屏幕截图、不画红圈；补齐 `shell.mjs` 中 `createSceneCuriosity` 缺失的 `vision` 接线。
5. **保留现有缓存**：`personality-nags.mjs` 的 `classifyExpense` 和 `explained` 必须保留 `store.verdict(key)` 缓存与节流，不在 `candidates()` 热路径绕过缓存。
6. **隐私口径**：本轮按用户指示，除「此刻所想」不接 Decisions 外，其他模块暂不因隐私条款拦截。
7. **测试环境提醒**：所有 `node --test` 必须带 `--test-timeout` 且工具调用带 `NotificationTimeoutSeconds`；若切到 Windows `奥星` 账号，遵循全局规则不做真实 `agy` CLI 测试（在 `asura` 账号或用 mock `agy models` 清单单测覆盖选型）。

---

## 三、待执行工作清单（可直接从这里开工）

### 阶段 A：第一档（判定和选择，6 项）
1. `desktop/public-search.mjs`：`public-image-choice`（L62–68、L132–143）
2. `desktop/personality-nags.mjs`：`classifyExpense`（接在 `verdict`/`assessPending` 底层）
3. `desktop/personality-diary.mjs`：`reviewThread`（L41–57，单次并问 `benefit` + `score`）
4. `desktop/ai-workflow-model.mjs`：单字段封闭判定拦截（L78–85、L190–215）
5. `desktop/news-editorial.mjs`：`reviewTitle`（L287–301）
6. `desktop/diary-audit.mjs`：`verify`（L133–137）

### 阶段 B：第二档（加强优化 + 知识库矫正 + 此刻所想重构，6 项）
1. `desktop/conversation-routing.mjs` + `desktop/screen-question-host.mjs`：正则优先 + Decisions 兜底意图确认
2. `desktop/agy-cli-client.mjs` + `desktop/knowledge-research.mjs`：AGY 中档中/高思考动态选型 + 知识库落库前合理性判定与深度思考矫正
3. `desktop/personality-nags.mjs`：`explained` 合并批量判断（复用缓存）
4. `desktop/topic-memory.mjs`：`synthesize` 证据充分性筛选（`sufficient` + `rel_i`）
5. `desktop/ai-workflow-model.mjs`（`check`）+ `desktop/memory-refinement.mjs`（`review`）：复核门控
6. `desktop/scene-curiosity.mjs` + `desktop/shell.mjs`：「此刻所想」改为先文字后窥屏判忙闲（不接 Decisions，补传 `vision`）

### 阶段 C：测试与开发后自动复核
- 新增 Decisions 单元测试（mock `fetch`，覆盖 `noul`/`choice`/`score`、429 与网络连续失败冷却、回退、对话保底、知识库判定与矫正、此刻所想先文字后忙闲窥屏）。
- 回归 `ai-gateway-guard.test.mjs`、`ai-workflow.test.mjs`、`knowledge-library.test.mjs`、`agy-cli.test.mjs` 及 `scene-curiosity` 相关测试。
- 完成后按全局规则做开发后自动复核，未获用户授权前不执行正式安装版部署或 Git 推送。

---

## 四、当前工作区状态说明
- 工作区原有未提交改动（会话开始前已存在，勿覆盖/勿误删）：`RELEASE_REVIEW.md`、`REQUIREMENTS.md`、`agent/assistant/personality-memory.mjs`、`agent/tests/knowledge-library.test.mjs` 等 19 项。
- 本会话新增/修改的文件：
  - 修改：`desktop/ai-gateway.mjs`、`agent/tests/ai-gateway-guard.test.mjs`
  - 新增：`docs/reviews/DECISIONS_API_PLAN_REVIEW_2026-12-19.md`、`docs/DECISIONS_API_DESIGN_2026-12-19.md`、`docs/HANDOFF_DECISIONS_API_2026-12-19.md`
