# 绯月接入 Gemini Decisions API 改造方案评审报告

- **审核对象**：`c:\Users\asura\.gemini\antigravity\brain\4e0e8d6f-91d2-4d2a-9ad9-cb9e6864acbc\decisions_api_plan.md`
- **审核范围**：方案合理性、过度设计检查、外部 API 与本机环境现实可行性、与绯月现有代码架构及隐私边界的契合度
- **代码基线**：分支 `codex/workspace-checkpoint-20261120`，提交 `e5522eb`
- **审核时间**：2026-12-19（JST）
- **审核方式**：联网核实 Gemini Decisions API 官方规格/额度/隐私条款；逐项对照绯月 `desktop/*.mjs` 实际代码与架构守卫测试（未修改业务代码）
- **实际执行命令与摘要**：
  - `git rev-parse --short HEAD; git branch --show-current` → `e5522eb` / `codex/workspace-checkpoint-20261120`
  - 未运行单元测试或真实 Decisions API 网络探测（本次仅做方案评审，未改动代码、未配置 Key）
- **审核结论**：**有条件通过（需大幅收口后实施）**
- **审核中是否改动业务代码**：否；无临时文件残留
- **状态**：待用户确认

---

## 一、外部 API 与环境可行性核实

1. **API 规格属实**：Google 官方确实提供 `POST https://generativelanguage.googleapis.com/v1beta/decisions`，模型 `gemini-decision-2`，支持 `noul` / `choice` / `score` 三种题型、单次最多 1000 题并行评估、零输出 token（`total_output_tokens: 0`）；免费档限额确为 `200 RPM / 50,000 TPM / 10,000 RPD`，付费 Tier 1 为输入 `$0.10 / 1M tokens`、输出 `$0.00`。
2. **两个被方案忽略的现实前提**：
   - **免费档数据隐私条款**：Google AI Studio 免费档允许 Google 使用输入内容改进产品和训练模型（且可能经人工审核）；仅付费档（Tier 1–3）承诺不用于训练。
   - **网络代理与直连可达性**：`desktop/ai-network-worker.mjs`（L19）直接使用 Node 原生 `fetch`，未配置 HTTP/SOCKS 代理转发。若本机未开启全局 TUN 代理或无法直连 `generativelanguage.googleapis.com`，每次 Decisions 调用都会先触发超时/网络错误再回退，造成反向拖慢。

---

## 二、发现清单

| 编号 | 级别 | 类别 | 描述与代码证据 | 影响 | 修改建议 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| F-01 | **高** | 隐私边界冲突 | **免费档隐私条款与绯月私密数据边界直接冲突。** 方案将个人账目与原话（`personality-nags.mjs`）、日记与手记（`personality-diary.mjs`、`diary-audit.mjs`）、专题与个人记忆（`topic-memory.mjs`、`memory-refinement.mjs`）、聊天输入（`conversation-routing.mjs`、`agy-local-model.mjs`）以及本机私密场景 `context`（`knowledge-research.mjs` L22 明确硬编码 `aiPrivate: true, onDevice: true`）全部送往免费档 Decisions API。 | 击穿绯月既有的本地隐私隔离边界；个人账单、日记、对话等敏感数据存在被 Google 免费档采集/训练的风险。 | 免费档**只接纯公开数据**（公开图片标题、公开网页摘录、公开新闻标题）。若需处理个人私密数据，必须先征得用户明确接受条款或切换付费 Tier 1（不用于训练），且 `knowledge-research.mjs` 绝不外传 `本机场景: context` 与 `current?.body`。 |
| F-02 | **高** | 过度设计 | **一次性铺开 14 个改造点、侵入 12 个业务文件、硬编码 10+ 个经验阈值。** 方案在 12 个文件里分散了 `0.55 / 0.65 / 0.70 / 0.75 / 0.80 / 0.82 / 0.25 / 0.30 / 0.8 / 1.2 / 2.0` 等十余个未经实测校准的魔数，同时既在 `ai-workflow-model.mjs` 做统一拦截，又在业务层逐一改写。 | 违背“单人自用、最简化设计”原则；维护、调参、回滚与回归测试成本远大于实际收益。 | 砍掉大部分低收益/重复点，首期只收口到 **3 个高收益、纯公开场景**验证实际效果与延迟；后续如确需扩展，优先集中在 `ai-workflow-model.mjs` 统一拦截而非侵入十余个业务模块。 |
| F-03 | **中** | 代码机制冲突 | **`personality-nags.mjs` 改造破坏现有缓存与异步节流机制。** 原代码 L75–88 在 `initiative` 模式下通过 `store.verdict(key)` 缓存判定结果，未命中时入 `assessments` 队列并由 `assessPending` 每次最多异步评 3 条。方案直接在 `candidates()` 内联调 Decisions 并将 `explained` 合并为整批单次请求。 | 绕过持久化缓存和后台节流，导致重复请求云端；改变缓存粒度；若 `explanations` 较长还可能触发 TPM 或截断问题。 | 若未来接入，应保留 `verdict` 缓存层，仅在 `assessPending` 内部替换底层判断器，不在 `candidates()` 热路径绕过缓存。当前阶段因涉及账目隐私建议暂缓。 |
| F-04 | **中** | 前台负收益 | **对话热路径与口语判题拆两步会增加延迟并降低反馈质量。** ① `conversation-routing.mjs`（L73–113）对所有落入默认 `question` 的普通闲聊先加一次海外 HTTPS 请求，绝大多数仍是闲聊，白加延迟；② `agy-local-model.mjs`（L19–29）原本一次请求同时出 `{kind, summary, reply, review}`，硬拆两步反增复杂度；③ `study-host.mjs`（L108–116）判 `correct` 时写死固定模板并全量塞入 `q.concepts`，丧失个性化中文反馈与真实考点筛选，判错时则变成“两次调用、延迟翻倍”。 | 前台交互变慢、学习对练体验下降、代码变复杂。 | **直接取消第 6、10、13 项改造**，保持现有同步正则路由与单次模型调用。 |
| F-05 | **中** | 低收益冗余 | **`scene-curiosity.mjs`、`reviewTitle` 之外的多项后台两步门控收益极低。** ① `scene-curiosity.mjs`（L83–87）若选 `observe`/`think` 仍需再调一次 `analyze` 生成 `idea`，且本身是低频后台任务；② 当前 `createLocalAi` 已优先走 AGY CLI（半岛兜底），单人使用时 `memory-refinement.review`、`diary-audit.verify`、`ai-workflow-model` 的 `check` 等低频后台任务并不存在明显吞吐瓶颈。 | 增加网络往返、双套分支和排障面，收益与复杂度不成正比。 | 取消 `scene-curiosity`；其余后台门控（`memory-refinement.review`、`diary-audit.verify`、`check`）暂不接入。 |
| F-06 | **中** | 方案重复设计 | **`knowledge-research.mjs` 两层评分（A+B）偏重且 B 层与 `evaluate` 职责重叠。** 原方案在 `evaluate()` 前加 1 次（含 `src_i_relevance` + `best_source` + `need_refine`），在 `evaluate()` 后又加 1 次（4 题），且均包含私密 `context`。 | 既泄露 `context`，又对单次词条研究叠加两次云端请求与多套阈值（0.8 / 1.2 / 2.0 / 0.30 / 0.70），过于复杂。 | **收口为 1 层核心过滤 + 可选 1 个轻量公开忠实度分**：① 检索后仅传公开 `term` + `sources`（**不传 `context`**），用 1 次 `score` 过滤明显无关/广告摘录并记入 `trace.searchScore`；② 若需有效性评分，仅用 1 题 `explains_score`（核对 `definition` 是否忠实于公开 `reference`，不传 `context`/`current?.body`），其余 `fits`/`sameConcept`/`contradicts` 继续由本机 `evaluate` 负责。 |
| F-07 | **低** | 计费与网络守卫缺失 | **未明确核验免费档 Key 未绑定 Billing，也未说明网络连通性前置探测。** 此前 `ai-gateway.mjs`（L223）因“扣费明显快于预期”设置了 `geminiApiExcluded = true`。 | 若新 Key 所在项目误绑结算账号，可能再次产生非预期费用；若网络不通，则静默反复超时。 | 落地前先做一次最小实测（单次 `curl`/脚本验证直连可达、延迟、响应结构及 AI Studio 账号确实为 Free Tier 未绑卡）；网关加连续网络失败冷却（不仅限 429）。 |

---

## 三、建议收口后的最简可行方案

保留方案中最有价值的部分，按“**纯公开数据优先、最小改动验证**”原则，将 14 项精简为 **1 个网关函数 + 3 个公开场景**：

1. **网关层（`desktop/ai-gateway.mjs`）**：
   - 新增 `isDecisionsConfigured()` 和 `requestGeminiDecisions()`（独立环境变量 `GEMINI_DECISIONS_API_KEY`，复用 `taskAudit` 脱敏、`networkPool`，对 HTTP 429 和连续网络超时/不可达均设 60s 轻量冷却，失败即无缝回退）。
   - 同步更新 `agent/tests/ai-gateway-guard.test.mjs` 的密钥变量守卫正则（补充 `GEMINI_DECISIONS_API_KEY`）。
2. **场景 1：`public-search.mjs`（`public-image-choice`）**：
   - 纯公开标题多选，零隐私风险，`choice` 题型天生匹配，改动最小。
3. **场景 2：`knowledge-research.mjs`（公开资料相关性初筛 + 公开忠实度评分）**：
   - **严格脱敏：只传公开 `term`、`sources`、`reference`、`definition`，不传 `context` 与 `current?.body`**。
   - 检索后用 1 次批量 `score` 给候选资料打相关性分并过滤明显噪声（写入 `trace.searchScore`）；可选在 `evaluate` 后仅对“定义是否忠实于公开摘录”补 1 个 `explains_score` 写入 `trace.assessment.scores`。
4. **场景 3：`news-editorial.mjs`（`reviewTitle`）**：
   - 纯公开新闻标题核验，`noul` 题型匹配，高置信度直接放行省掉一次大模型生成，无隐私风险。

> **暂缓项处理**：待上述 3 个纯公开场景实际跑通、实测延迟与准确率达标后，如你确实希望覆盖个人账目/日记/记忆类判断，再决定是否接受免费档条款或切到 Paid Tier 1（`$0.10/1M` 输入 tokens），并优先在 `ai-workflow-model.mjs` 一处统一拦截封闭判定，不再分散修改十余个业务文件。
