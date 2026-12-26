# 绯月 Flow 自主抽卡 · 需求与设计三轮审核报告

- **审核日期**：2026-12-26（JST）
- **审核对象与范围**：
  - [FLOW_DRAW_REQUIREMENTS.md](../FLOW_DRAW_REQUIREMENTS.md)
  - [FLOW_DRAW_DESIGN.md](../FLOW_DRAW_DESIGN.md)
- **基线**：分支 `codex/workspace-checkpoint-20261120`，最新提交 `6584e56`（`feat(feiyue): route busy scene curiosity into background reminder share or nag`）。
- **审核方式**：对照用户 5 条原话、`G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`、`docs/DESKTOP_UI_GUIDE.md`、`desktop/shell.mjs` 现状源码与 Electron 45.3.4 隔离实测结果，执行三轮审核（每轮检查：Bug/缺陷、需求偏移、最简化设计）。

## 实际执行的命令与原样摘要

1. 隔离探针脚本运行 Electron 45.3.4（`persist:google-flow` 独立分区，去除 `Electron/x.x` UA 标识，访问 `https://flow.google.com/about` 并点击「使用 Google Flow 创建」）：
   - 退出码：`EXIT:0`
   - 摘要：`ok: true`、`ua: Chrome/156.0.8078.100`、`aboutUrl: https://flow.google.com/about`、`afterUrl: https://accounts.google.com/v3/signin/identifier?...`、`hasEmailInput: true`、`blocked: false`。
   - 未执行项：输入真实 Google 账号邮箱后的第二道登录安全检查（遵循规则不触碰用户凭据，待用户首次真实授权时实测）。

## 逐轮发现与修正

### 第 1 轮审核
| 编号 | 级别 | 类别 | 描述与证据 | 影响 | 处理与修正 |
| --- | --- | --- | --- | --- | --- |
| F1 | 高 | 缺陷/实现冲突 | 设计初稿 3.3 节写“点击绯月头顶气泡直接拉起授权窗口”，核对 `desktop/shell.mjs`（L169、L459–463）发现现有 `thoughtOverlay` 是点击穿透的 8 秒纯展示条，不支持点击事件 | 若按初稿开发会迫使改造 `thoughtOverlay` 穿透逻辑，增加不必要的复杂度与回归风险 | 已修正 `FLOW_DRAW_DESIGN.md` 3.3 节与 `FLOW_DRAW_REQUIREMENTS.md` R9：不改动 `thoughtOverlay`（仅做文字提醒），改用“可点击 Windows 系统通知（状态变更时仅发 1 次）+ 右键菜单顶层动态热态项 `Flow 需重新授权` + 面板顶部一键按钮” |
| F2 | 中 | 缺陷 | 设计初稿第 4 节未写明 AI 扩展返回非合法 JSON 时的兜底处理 | 若模型偶发输出格式异常，可能把残缺文本带入后续步骤 | 已补充至 `FLOW_DRAW_DESIGN.md` 第 4 节：解析失败直接计入返修（最多 1 次）或放弃，绝不把残缺原文送入 Flow |
| F3 | 中 | 证据补全 | 设计初稿 3.1 节仍标注“先实测再锁定”，未回填本次 Electron 45.3.4 隔离实测结果 | 后续开发缺少已验证的基线结论 | 已回填实测结论至 3.1 节，并诚实注明输入邮箱后的第二道校验待用户首次实机登录确认 |

### 第 2 轮审核
- 核对第 1 轮 F1–F3 修正均已落实，`FLOW_DRAW_REQUIREMENTS.md` 与 `FLOW_DRAW_DESIGN.md` 口径完全一致。
- 需求偏移检查：逐条核对用户 5 条原话（Flow 图+视频迁移与自主抽卡、视频每日 1 次 / 图片每小时最多 1 次、AI 扩展 prompt + Decisions 完备性判断、基础模板底线、便捷授权与掉线重授权），全部 1:1 覆盖，未引入手写多槽位表单、多账号、剪辑或云同步等范围外功能。
- 最简化检查：不建数据库、不引入 Playwright、不改动现有 OpenAI `card-draw` 与 `thoughtOverlay`、直接复用 `ai-gateway.mjs` 的 AGY 轻量模型与 `tryGeminiDecisions`。
- 本轮发现：无新问题。

### 第 3 轮审核（确认收敛）
- 复核全部规则、配额边界（图片滑动 60m / 视频 JST 自然日）、掉线不扣配额与 `resumeOn` 恢复、退出不重发在途任务及验证计划。
- 本轮发现：无新问题。

## 结论与状态

- **结论**：通过
- **审核中改动与临时文件清理**：已按 F1–F3 修订需求与设计文档；临时隔离探针脚本与输出 JSON（位于会话 `scratch/` 目录）已清理。
- **状态**：待用户确认
