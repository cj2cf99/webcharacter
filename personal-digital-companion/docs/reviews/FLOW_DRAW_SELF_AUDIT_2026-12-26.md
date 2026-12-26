# 绯月 Flow 自主抽卡 · 需求与设计自审报告（2–9 轮）

- **审核日期**：2026-12-26（JST）
- **审核对象与范围**：
  - [FLOW_DRAW_REQUIREMENTS.md](../FLOW_DRAW_REQUIREMENTS.md)
  - [FLOW_DRAW_DESIGN.md](../FLOW_DRAW_DESIGN.md)
- **基线**：分支 `codex/workspace-checkpoint-20261120`，最新提交 `6584e56`（`feat(feiyue): route busy scene curiosity into background reminder share or nag`）。
- **审核方式**：按全局「用户要求对当前项目自审（2–9 轮）」规则执行，每轮完整核查五项：① Bug、缺漏和边界错误；② 不合理流程；③ 需求偏离；④ 合规性与最简化设计；⑤ 可优化项。对照真实源码 `desktop/shell.mjs`、`desktop/ai-gateway.mjs`、`desktop/scene-curiosity.mjs`、`desktop/knowledge-research.mjs`、`desktop/source-updates.mjs`、`tools/test-desktop-shell.mjs` 及 Electron 45.3.4 隔离实测结果。

## 实际执行的核验与命令摘要

- 源码交叉核对：`desktop/ai-gateway.mjs`（L711–806 核对 `requestGeminiDecisions` 返回 `{answers, usageMetadata}`）、`desktop/scene-curiosity.mjs`（L121–154 核对 `noul` 取值）、`desktop/knowledge-research.mjs`（L280–482 核对 `score` 的 `criteria` 与取值）、`desktop/shell.mjs`（核对 `if (tray) menu()` 刷新机制与 `emotion`/`diary`/`curiosity` 只读上下文）、`tools/test-desktop-shell.mjs`（L182–185 核对菜单标签断言）。
- 隔离实测（沿用前置实测记录）：Electron 45.3.4 `persist:google-flow` 独立分区访问 `https://flow.google.com/about` 并点击「使用 Google Flow 创建」跳转 `accounts.google.com` 出现邮箱输入框（`hasEmailInput: true`，`blocked: false`）。
- 待实机验证项（非设计缺陷，待开发后实机确认）：用户输入真实 Google 邮箱后的第二道登录校验；真实 Flow 界面生图/生视频与下载落盘。

## 逐轮记录

### 第 1 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ① Bug/缺漏/边界：
    - `S1-1`：设计文档第 2 节漏列既有菜单断言测试 `tools/test-desktop-shell.mjs`（L185）、`tools/test-menu-first-show-electron.mjs`、`desktop/README.md` 与 `docs/DESKTOP_UI_GUIDE.md`。
    - `S1-2`：`tryGeminiDecisions` 的 `score` 题型未写明 `criteria` 4 档数组与真实返回路径 `answers.<id>.noul` / `answers.<id>.score`。
    - `S1-3`：动态热态菜单项 `flowAuth` 漏写状态变更时在 `shell.mjs` 主动调用 `if (tray) menu()` 刷新。
    - `S1-4`：未区分“从未开启自动抽卡的静默未授权”与“运行中/手动触发时的授权掉线”，易在关闭状态下误弹系统通知与菜单红点。
  - ② 不合理流程：
    - `S1-5`：第 5 节“抽视频概率/条件”未定义，改为计算可用配额集合 `allowedKinds` 交由绯月起念自然选择类型（单配额时直接限定）。
    - `S1-6`：起念素材读取未明确通过 `shell.mjs` 注入只读 `readContext()` 复用既有模块。
  - ③ 需求偏离：无。
  - ④ 合规性与最简化：
    - `S1-7`：设计文档将备选 Chrome CDP 与主方案并列，易导致第一期写出死代码；明确第一期仅实现已实测通过的 Electron 分区方案，Chrome CDP 仅作应急预案。
  - ⑤ 可优化项：
    - `S1-8`：增加 `projectUrl` 专属 Flow 项目（「绯月抽卡」）复用，避免每次抽卡新建空项目污染用户工作区。
- **修正**：同步修订 `FLOW_DRAW_REQUIREMENTS.md`（R2、R9）与 `FLOW_DRAW_DESIGN.md`（第 2、3、4、5、6 节）。
- **验证**：文档编辑生效并对照 `shell.mjs` / `knowledge-research.mjs` / `test-desktop-shell.mjs` 核对一致。
- **遗留**：无。
- **连续达标轮数**：0（本轮有新问题，计数归零）。

### 第 2 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ① Bug/缺漏/边界：
    - `S2-1`：`FLOW_DRAW_REQUIREMENTS.md` 验收要点第 2 条残留旧文案“头顶气泡均可一键打开登录窗口”，与 R9（`thoughtOverlay` 穿透不可点击）不一致。
    - `S2-2`：`FLOW_DRAW_DESIGN.md` 顶部状态行与第 8、9 节仍按“待前置实测”表述，未与第 3.1 节已完成的实测同步。
    - `S2-3`：第 7 节漏写 `flow-draw.html` 的 CSP（必须显式含 `media-src 'self' file:` 才能播放本机 `.mp4`），且默认参考图改为复制到 `<资料目录>/flow-draw/ref.png` 副本（防原图移动失效且免路径遍历风险），并补充文件名格式校验。
  - ② 不合理流程：无。
  - ③ 需求偏离：无。
  - ④ 合规性与最简化：无。
  - ⑤ 可优化项：无（参考图副本合并在 `S2-3` 修正）。
- **修正**：同步修订 `FLOW_DRAW_REQUIREMENTS.md`（顶部状态、验收要点 2）与 `FLOW_DRAW_DESIGN.md`（顶部状态、第 6、7、8、9 节）。
- **验证**：全量通读两份文档核对修正生效且前后一致。
- **遗留**：无。
- **连续达标轮数**：0（本轮有新问题，计数归零）。

### 第 3 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ① Bug/缺漏/边界：无。
  - ② 不合理流程：无。
  - ③ 需求偏离：逐条对照 5 条用户原话，全部准确落入 R1–R12 与设计各节，无偏离。
  - ④ 合规性与最简化：符合单人自用、最简设计、JST、每页 20、动效常开与绯月 UI 规范，无新增依赖或死代码。
  - ⑤ 可优化项：无新增高收益优化项。
- **修正**：无。
- **验证**：文档与既有源码接口逐项核对通过。
- **遗留**：无。
- **连续达标轮数**：1。

### 第 4 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ① Bug/缺漏/边界：复核文件名碰撞边界（串行+分目录）、状态原子写盘、重启不重发在途任务，无新问题。
  - ② 不合理流程：复核 `authState`/`authAlert`/`resumeOn`/`busy`/`fails` 全部状态迁移路径，无死锁或遗漏。
  - ③ 需求偏离：无。
  - ④ 合规性与最简化：无。
  - ⑤ 可优化项：无。
- **修正**：无。
- **验证**：四轮完整核对收口。
- **遗留**：无。
- **连续达标轮数**：2（满足连续两轮无新问题、无遗留问题条件）。

## 结论与状态

- **结论**：**自审通过**（共运行 4 轮，第 3、4 轮连续两轮无新问题、无遗留问题）。
- **审核中改动与临时文件清理**：修订了 `FLOW_DRAW_REQUIREMENTS.md` 与 `FLOW_DRAW_DESIGN.md`；无新增临时文件。
- **状态**：待用户确认
