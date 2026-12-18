# 绯月 Decisions API 与「此刻所想」改造全面复审报告

- **审核对象**：绯月子项目 `personal-digital-companion` 全域代码与全部 87 个自动化测试文件
- **审核范围**：
  - 本次全部改造模块（共 16 个 `desktop/*.mjs`）的 10 处 `tryGeminiDecisions` 调用点、AGY 深度思考动态选型、「此刻所想」忙闲窥屏与 `localVision` schema 兼容
  - 密钥与日志安全、异常与取消信号、缓存与节流、原始需求与后续确认变更一致性
  - 全量 `agent/tests/*.test.mjs`（87 个文件、735 个测试用例）实跑回归
- **代码基线**：分支 `codex/workspace-checkpoint-20261120`，HEAD `e5522eb`（含工作区未提交改动）
- **审核时间**：2026-12-19（JST）
- **实际执行命令与原样摘要**：
  1. 全量 87 个测试文件（保留 `decisions-api-free`，屏蔽原有 `bandao_api_key`/`bandao_api_high_key`，`--test-timeout=15000`）：
     - 首次从父仓库目录运行：731 通过、3 跳过、1 项因工作目录相对路径 `watch 'desktop'` 报 `ENOENT`（`diary-audit.test.mjs:363`）。
  2. 切换至 `personal-digital-companion` 根目录复跑 `agent/tests/diary-audit.test.mjs`（`--test-timeout=15000`）：**19/19 全部通过（4101 ms）**。
  - **合计**：87 个测试文件，**732/732 可运行用例全部通过（3 项原样 skip，0 失败）**。
- **审核结论**：**全面复审通过**
- **审核中是否改动业务代码**：否；无临时文件残留
- **状态**：待用户确认

---

## 一、全域静态检查汇总

1. **架构与密钥安全**：
   - `decisions-api-free` 与 `generativelanguage.googleapis.com/v1beta/decisions` 仅存在于 `desktop/ai-gateway.mjs`，`ai-gateway-guard.test.mjs` 守卫通过。
   - `requestGeminiDecisions` 已对审计输入/输出做密钥字符串脱敏，不记录明文密钥。
2. **全部 10 处 `tryGeminiDecisions` 调用点核查**：
   - 均已透传 `signal` 支持即时取消；
   - 均在无 Key / 冷却 / 429 / 网络失败 / 低置信度灰区时无缝回退既有逻辑；
   - `score` 题型（`personality-diary.mjs`、`knowledge-research.mjs`）均以期望分本身为主判定，未误卡高 `confidence`；
   - `ai-workflow-model.mjs` 均已守卫 `!localOnly && !onDevice && !agyOnly`。
3. **需求边界与非 Decisions 路线核查**：
   - 做题相关（`desktop/study-host.mjs`）未改动；
   - `desktop/agy-local-model.mjs` 未新增 Decisions 意图预分流；
   - 对话路由（`conversation-routing.mjs` + `screen-question-host.mjs`）严格做到“正则命中直接跳过 Decisions，仅兜底 `question` 时走高置信度保底”；
   - 知识库（`knowledge-research.mjs` + `agy-cli-client.mjs`）落库前 4 项合理性判定 + 不合理触发 AGY 中档中/高思考矫正 + 复检保守兜底，逻辑闭环；
   - 「此刻所想」（`scene-curiosity.mjs` + `local-vision.mjs` + `shell.mjs`）未接 Decisions，先准备独立文字档、弹出前窥屏仅判忙闲、忙则暂缓留文字、不存截图不画红圈，`localVision` 已支持 `schema`。

---

## 二、非阻断提醒（后续提交/发布时顺手留意）

1. **未跟踪临时文件**：仓库根目录存在 `g:\selftool\WebCharacter\=`（非本次审核产生），后续 Git 提交时勿误加入暂存区。
2. **真实桌面手工体验项**：本次全量测试以自动化单测（含 mock）为主；正式安装版部署后，建议在真实桌面上实际触发一次「此刻所想」忙闲窥屏（验证本机 4B 视觉 JSON 输出稳定度）及一次知识库深度思考矫正（验证真实 `agy models` 选中中档高/中思考型号）。
