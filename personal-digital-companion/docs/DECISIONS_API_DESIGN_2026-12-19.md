# 绯月接入 Gemini Decisions API 与「此刻所想」改造方案（修订版）

> **修订日期**：2026-12-19（JST）  
> **参考评审**：[DECISIONS_API_PLAN_REVIEW_2026-12-19.md](reviews/DECISIONS_API_PLAN_REVIEW_2026-12-19.md)  
> **交接文档**：[HANDOFF_DECISIONS_API_2026-12-19.md](HANDOFF_DECISIONS_API_2026-12-19.md)

---

## 一、原始需求与后续明确变更

### 1. 原始需求
- 使用免费档 **Gemini Decisions API** 改造绯月现有的判断类逻辑，将部分模糊判断交给云端，并为知识库自生成检索内容增加合理性评分判定。

### 2. 后续明确变更（2026-12-19 用户确认）
1. **隐私口径**：本轮暂不因隐私限制拦截其他模块的 Decisions 接入；但直接涉及屏幕画面的「此刻所想」路线**不接入 Decisions**。
2. **明确剔除**：
   - **做题相关（`study-host.mjs`）不走 Decisions**（结构与逻辑特殊，判对会丢失点评与考点筛选，判错会二次调用）。
   - **剔除 `agy-local-model.mjs` 意图预分流**（原本一次请求同出意图与回复，拆两步对闲聊纯属负收益）。
3. **对话路由策略**：**正则优先 + Decisions 保底**——凡正则已抓到记录/任务/提醒等明确指令，直接跳过 Decisions 走现有任务确认流程；仅正则认为没有任务登记（兜底落到 `question`）时，再交给 Decisions 做意图确认保底。
4. **知识库合理性判定 + 深度思考矫正**：在知识库自生成内容落库前引入 Decisions 合理性判定；判定不合理时，触发 **AGY CLI 深度思考矫正**（允许动态选用**中档模型 + 中/高思考强度**）。
5. **「此刻所想」同步改造（不走 Decisions）**：原逻辑（看屏找画面话题）不对，改为**先准备与当前屏幕画面无关的文字档内容 → 准备打扰用户前通过窥屏仅确认用户是否忙 → 不忙再弹出/入队，忙则暂缓保留文字**。
6. **两档拆分**：
   - **第一档（判定和选择）**：低改动，直接接入现有判定逻辑。
   - **第二档（加强优化）**：需一定流程改造、拆两步或新增保底/矫正回路（含知识库矫正与「此刻所想」改造）。

### 3. 设计原则与最小链路实测基线
- **设计原则**：单人自用、最简设计。独立通道不碰已排除的付费 `gemini_aoxing_API_KEY`，所有 Decisions 调用失败/超额/冷却/低置信度一律无缝回退现有逻辑。
- **最小实测结果（2026-12-19 JST 已验证通过）**：
  - 环境变量：`decisions-api-free`（Windows User 环境变量，已实测可读）
  - 端点与模型：`POST https://generativelanguage.googleapis.com/v1beta/decisions` / `gemini-decision-2`
  - 实测耗时：**370 ms**（单次并行评估 `noul` + `choice` + `score` 三题）
  - 实测校正发现：**`score` 题型返回多档分布的期望分，`confidence` 天然偏低（实测 `score=1.53` 时 `confidence=0.48`）**，因此 `score` 类判定以**期望分本身为主**，不生搬硬套高 `confidence` 阈值。

---

## 二、前置共用通道（已实现并过守卫测试）

- **文件**：`desktop/ai-gateway.mjs`（L598–L683）、`agent/tests/ai-gateway-guard.test.mjs`
- **接口**：
  - `isDecisionsConfigured()`：检查 `process.env['decisions-api-free']`
  - `requestGeminiDecisions({ input, questions, model }, options)`：复用 `networkPool` 与 `taskAudit`（密钥脱敏），默认超时 `10000ms`
  - 冷却保护：遇 HTTP `429` 或连续 2 次网络超时/不可达，自动冷却 `60s` 直接抛 `DECISIONS_COOLDOWN` 由调用方回退
- **统一阈值口径（收口为 3 条规则，避免散落魔数）**：
  - `noul`：明确是 `>= 0.75`、明确否 `<= 0.25`；高风险放行（如复核 `accept`）从严 `>= 0.80`；灰区回退原模型
  - `choice`：普通选择 `confidence >= 0.65`；高风险路由改写（对话意图保底）从严 `>= 0.80`
  - `score`：直接按量表期望分分段，不强卡高 `confidence`

---

## 三、第一档：判定和选择（低改动，直接接入现有判定）

本档共 6 项，返回值与调用链基本不变，失败或灰区立即回退原逻辑。

### 1.1 公开图片挑选 `public-image-choice`
- **文件**：`desktop/public-search.mjs`（L62–L68、L132–L143）
- **方案**：`choice` 题型从编号候选标题 `1..N` 中选最贴切用途/主题的一张；`confidence >= 0.65` 返回 `Number(choice) - 1`，否则回退 `model.memory`。

### 1.2 账目分类判断 `classifyExpense`
- **文件**：`desktop/personality-nags.mjs`（L76–L88、L126–L129）
- **方案**：**接在 `verdict` / `assessPending` 底层**（保留现有 `store.verdict(key)` 持久化缓存与后台每轮 3 条节流，不在 `candidates()` 热路径绕过缓存）。
- **题型**：`noul` 判断消费是否属于游戏、抽卡、娱乐或虚拟商品；`>= 0.75` 为 `'是'`，`<= 0.25` 为 `'否'`，灰区回退原 `think('classifyExpense', ...)`。

### 1.3 手记悬念价值评分 `reviewThread`
- **文件**：`desktop/personality-diary.mjs`（L41–L57）
- **方案**：保留第 43 行本地正则守卫；单次请求并问两题：
  - `benefit`（`choice`）：`无` / `照顾` / `安排` / `理解感受` / `共同关心`
  - `score`（`score`，0~4 档映射为 1~5 分）
- **判定**：`benefit === '无'` 且 `confidence >= 0.65` → 直接返回 `0`（省掉后续 `answerThread`）；`benefit !== '无'` 且 `confidence >= 0.65` → 采用 `Math.min(5, Math.max(1, Math.round(score) + 1))` 进入 `answerThread`；否则回退原 `write`。

### 1.4 自动单字段封闭判定
- **文件**：`desktop/ai-workflow-model.mjs`（L78–L85、L190–L215）
- **方案**：当 `phase === 'simple'`、非 `onDevice`、非 `agyOnly`，且 schema 仅为单个封闭判定字段（`answer`/`approved`/`match`/`keep`/`verdict`/`判断`，布尔或 `是/否/未知`/`yes/no/unknown`）时，优先用 Decisions `noul`/`choice` 拦截返回 `{ [field]: result }`；灰区或失败照常进入队列执行器。

### 1.5 新闻标题核验 `reviewTitle`
- **文件**：`desktop/news-editorial.mjs`（L287–L301）
- **方案**：`noul` 判断 `draft` 是否准确概括 `main` 与 `latest` 且无编造、格式合规；`noul >= 0.80` 直接构造 `{ accept: 'yes', reason: '' }` 跳过生成，否则走原 `infer(input)` 生成结论与理由。

### 1.6 事项复核去疑 `diary-audit.verify`
- **文件**：`desktop/diary-audit.mjs`（L133–L137）
- **方案**：`noul` 判断结合本机线索后是否仍存在无法解释的实质疑点；`noul <= 0.25` 直接 `continue` 跳过追问，否则照常走原 `write('verify', ...)`。

---

## 四、第二档：加强优化（流程改造 / 拆两步 / 矫正回路 / 此刻所想重构）

### 2.1 对话意图确认保底（正则优先 + Decisions 兜底）
- **文件**：`desktop/conversation-routing.mjs`（L73–L113）、`desktop/screen-question-host.mjs`（L431）
- **核心流程**：
  1. **同步 `conversationRoute(text, mode, withScreen)` 保持不变**：凡正则已抓到 `registration`、`reminders`、`search`、`study`、`newsBriefing`、`serverTask`、`restart`、`direct` 等明确路由，**直接跳过 Decisions**，走现有任务确认/执行流程。
  2. **仅当正则未抓到任务登记、最终兜底为 `{ kind: 'question' }`**（且 `mode === 'auto'`、未带屏、非明确纯问答/拒绝登记句）时，在 `screen-question-host.mjs` 调用异步保底函数 `refineFallbackRoute(text, baseRoute, signal)`。
  3. Decisions `choice` 评估：`question`（普通问答/闲聊）/ `registration`（漏网的登记、记录、设提醒意图）/ `reminders`（查看已有提醒）/ `search`（需要联网查询）。
  4. **严格防误触发**：仅当 `choice !== 'question'` 且 `confidence >= 0.80` 时覆盖为对应路由进入现有确认流程；其余（含失败/超时）一律保持 `question`。

### 2.2 知识库自生成内容合理性判定 + AGY CLI 深度思考矫正
- **文件**：
  - `desktop/agy-cli-client.mjs`（L156–L230，新增中档模型中/高思考动态选型）
  - `desktop/knowledge-research.mjs`（L225–L285，落库前合理性判定 + 不合理矫正回路）
- **AGY CLI 深度思考选型（动态跟随，不写死版本号）**：
  - 复用 `agy models` 清单缓存，新增 `selectAgyDeepThink(stdout, excluded)` / `resolveAgyDeepModel()`：
    - 允许**中档模型**（如 `neon`、`pro`、`sonnet` 等非 `ultra`/`orchestrator` 型号）+ **高思考（`-high`）优先、中思考（`-medium`）次之**；
    - 清单未匹配到中档时，自动回退现有轻量 `Medium` 默认档，保证不阻塞。
- **知识库合理性判定（落库前最终把关）**：
  - 时机：`evaluate(...)` 生成初版 `v` 且 `reference` 有效之后、落库之前。
  - Decisions 单次并问 4 题：
    1. `explains_score`（`score`，0~3 档）：生成定义是否准确、忠实于参考摘录，无编造或跑偏？
    2. `fits_score`（`score`，0~3 档）：解释与适用做法是否真正契合当前疑问与场景？
    3. `same_concept`（`noul`）：存在现有词条时，两者是否为同一概念？
    4. `contradicts`（`noul`）：是否与现有知识直接冲突？
  - 判定与矫正回路（结果量化写入 `trace.assessment.scores`）：
    - **合理通过**：`explains_score >= 2.0` 且 `fits_score >= 2.0` 且无同名冲突/矛盾 → 照常 `enrich` 并落库。
    - **不合理 → 触发「AGY CLI 深度思考矫正」**：当 `explains_score < 1.5` 或 `fits_score < 1.5`（或明显跑偏/冲突）时，不直接落库，将 `{ 概念, 疑问, 场景, 公开摘录, 初版结果, 判定问题 }` 交给 **AGY CLI 中档中/高思考模型** 重新核对并重写 `v`（单次矫正，不死循环），记录 `trace.deepThinkCorrected = true`；矫正后仍不达标或 AGY 不可用时，保留待人工确认，避免脏数据落库。
    - **灰区（`1.5 ~ 2.0`）**：保持原布尔判定并在 `trace` 记录评分预警。
  - *(可选轻量附带)*：检索拿到最多 8 条公开摘录后、进 `evaluate` 前，顺手用 1 次批量 `score` 过滤明显无关/广告摘录（`score >= 1.0` 优先保留，写入 `trace.searchScore`），减少初版生成噪音。

### 2.3 账目是否已解释 `explained` 合并批量判断
- **文件**：`desktop/personality-nags.mjs`（L131–L137）
- **方案**：当 `explanations` 非空时，将原本每 3 条原话串行调多次 `verdict('explained', ...)` 合并为 1 次 Decisions `noul` 整体判断（`>= 0.75` 已解释，`<= 0.25` 未解释，灰区回退原分批逻辑），同时以整批摘要作为缓存键复用 `store.verdict(key)` 持久化缓存。

### 2.4 专题记忆证据充分性筛选 `topic-memory.synthesize`
- **文件**：`desktop/topic-memory.mjs`（L170–L178）
- **方案**：拆两步——先用 Decisions 单次并问 `sufficient`（`noul`）+ `rel_0..rel_N`（每条证据的 `noul`）。若 `sufficient <= 0.25` 直接走 `pending`/`unknown` 省掉总结调用；否则仅筛选高相关证据（无高相关则保留全量）交原 `model.memory` 提取 `summary` 和 `refs`。

### 2.5 通用草稿与记忆重写复核门控
- **文件**：`desktop/ai-workflow-model.mjs`（L120–L129 `check`）、`desktop/memory-refinement.mjs`（L468–L485 `review`）
- **方案**：先用 Decisions `noul` 核对草稿与原文证据是否一致、无明显遗漏；`noul >= 0.80` 直接返回 `{ decision: 'accept', reason: '' }` 省掉模型生成，否则交原模型给出 `revise` + 具体一句话理由。

### 2.6 「此刻所想」流程重构（不接入 Decisions，改先文字后窥屏判忙闲）
- **文件**：`desktop/scene-curiosity.mjs`、`desktop/shell.mjs`（L568–L579）
- **改造目标**：彻底纠正“看屏找画面话题”的旧流程，改为**内容与屏幕无关，窥屏仅用于确认用户是否忙**：
  1. **第一步（准备纯文字档内容）**：
     - `run()` 不再提供 `observe` 看屏选题，仅由 `model.memory` 决定 `reflect`（有想法）或 `wait`（安静）；
     - 选 `reflect` 时直接生成独立于当前屏幕画面的文字内容（`action`、`record`、`text`、可选 `drawing`），落盘为 `pending` 想法；若为 `quiet` 直接静默记录，不触发窥屏。
  2. **第二步（弹出/提问前的忙闲窥屏确认）**：
     - 在 `deliver(s, signal)` 真正弹窗或入队打扰用户之前，若已配置 `vision`，调用 `captureAllDisplays(...)` 截屏并仅向现有 `vision` 模型做一次封闭忙闲判断：`{ busy: boolean, reason: string }`（判断用户是否正忙于专注工作/全屏游戏/会议/视频等不宜打扰的状态；**绝不将屏幕内容混入文字档，绝不落盘截图、不画红圈**）。
     - 若 `busy === true`：暂缓弹出，保留 `pending` 文字档不变，等待下一轮 `curiosity` 再次确认。
     - 若 `busy === false`（或 `vision` 未就绪时按现有 `eligible()` 保底）：正常展示文字档/入队。
  3. **补齐接线**：在 `shell.mjs` 装配 `createSceneCuriosity` 时补传现有视觉入口 `vision`（不接入 Decisions）。

---

## 五、实施顺序与验证计划

1. **阶段 A（第一档 6 项 + 单测）**：落地第一档并补齐 Decisions 单测（mock `fetch` 覆盖 `noul`/`choice`/`score`、冷却、回退与第一档各点），回归现有测试。
2. **阶段 B（第二档 6 项 + 单测）**：落地对话保底、AGY 中档中高思考动态选型 + 知识库合理性判定与矫正、`explained` 合并、`topic-memory`、`check`/`review` 门控以及「此刻所想」重构。
3. **验证与复核**：全部测试带 `--test-timeout` 跑通，按全局规则做开发后自动复核。
