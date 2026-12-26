# 绯月 Flow 自主抽卡 · 复审意见处理与实现自审报告

- **审核日期**：2026-12-26（JST）
- **审核对象与范围**：依据第三方代码审查报告 [FLOW_DRAW_CODE_REVIEW_2026-12-26.md](FLOW_DRAW_CODE_REVIEW_2026-12-26.md)（F-01～F-16）逐项评估并完成修正后，对全部 Flow 自主抽卡实现文件与测试运行 2–9 轮完整自审。
- **基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `6584e56`（改动尚未提交 Git，尚未安装正式版）。
- **审核方式**：先按全局规则逐项评估复审意见合理性、最简化原则与修改建议；落实采纳项并补齐回归单测；再执行多轮五项自审（① Bug/缺漏/边界；② 不合理流程；③ 需求偏离；④ 合规性与最简化；⑤ 可优化项）。

## 一、第三方复审意见逐项评估与处理（F-01～F-16）

| 编号 | 结论 | 评估理由与改动落点 |
| --- | --- | --- |
| F-01（高） | 采纳 | 合理。在 `flow-draw.mjs` 增加 `lastAttemptAt`：自动模式门控拒批后退避 60 分钟，手动触发不受限；补单测。 |
| F-02（中） | 采纳 | 合理。`flow-draw.mjs` 的 `tick()` 放行 `authState !== 'required'`（含 `unknown`），由 `execute` 内部探活并在未授权时引导；补单测。 |
| F-03（中） | 采纳 | 合理。进入 `execute` 立即置 `busy = 'checking'` 包裹 `checkAuth` 与后续全流程防并发重入，`flow-draw-ui.mjs` 补 `checking` 文案；补单测。 |
| F-04（中） | 采纳 | 合理。`flow-draw-driver.mjs` 的 `snapshotMediaUrls` 仅识别 `googleusercontent`/`blob:` 且 `naturalWidth >= 512`（视频 `videoWidth >= 256 || duration > 0`）的成品。 |
| F-05（中） | 采纳 | 合理。提交前后计数错误关键词增量避免历史失败卡片误判；参数仅从设置弹层容器内读取，读不到留空。 |
| F-06（中） | 采纳 | 合理。隐藏 Flow 窗口 `webPreferences` 增加 `backgroundThrottling: false`。 |
| F-07（低） | 采纳 | 符合最简原则。删除未使用的 `pendingDownload` 与 `will-download` 死代码，并同步 `FLOW_DRAW_DESIGN.md`。 |
| F-08（低） | 采纳 | 合理。`pause()` 不再改写 `resumeOn`，防止连续失败暂停被授权恢复误解除；补单测。 |
| F-09（低） | 采纳 | 合理。`openAuthWindow` 始终加载 `FLOW_HOME`；`ensureProjectPage`/`checkAuth` 在已存项目地址不可用时回退首页重试一次。 |
| F-10（低） | 采纳 | 合理且更简洁。去掉过宽 `/Create/i` 与未落地的按名称查找，保留明确新建按钮文案与 `projectUrl` 复用。 |
| F-11（低） | 采纳 | 合理。`flow-draw-host.mjs` 的 IPC 拒绝直接调用 `importRef`（仅允许 `pickRef` 内部调用）。 |
| F-12（低） | 采纳 | 合理。`driver.checkAuth` 保持纯查询，去掉内部 `onAuthRequired` 回调，消除重复写盘与推送。 |
| F-13（低） | 采纳 | 合理。放宽 `FILE_NAME_RE` 支持 `png|jpg|webp|mp4`，`flow-draw-driver.mjs` 按真实字节魔数保存图片扩展名。 |
| F-14（低） | 采纳 | 合理。`flow-draw.mjs` 仅在 `currentKind === 'video'` 时将 `INSUFFICIENT_CREDITS` 转为暂停视频，图片按普通失败计数。 |
| F-15（提示） | 部分采纳 | 采纳：删除无用 `void currentJob`，在 `flow-draw-ui.mjs` 显示 `notice` 状态文件损坏提示。不采纳：保持复用 `cardResult` 气泡（单人最简取舍，不增冗余气泡状态）；提交时将按模块拆分暂存。 |
| F-16（提示） | 采纳 | 合理。`flow-gallery-ui.mjs` 收到 `onChanged` 时若统计计数与筛选键未变，仅刷新统计、不重建作品网格与 `<video>`。 |

## 二、实际执行的验证命令与原样摘要

1. 全部新模块语法检查：`node --check desktop/flow-draw*.mjs desktop/flow-gallery-ui.mjs` → **PASS (OK)**
2. 驱动注入脚本解析校验（提取 `flow-draw-driver.mjs` 中全部 `executeJavaScript` 脚本并用 `new Function` 解析）：**`PARSED_INJECTED_SCRIPTS: 9`**
3. 单元测试：`node --test --test-timeout=30000 "agent/tests/flow-draw.test.mjs"` → **`tests 7 | pass 7 | fail 0`**
4. 桌面 bundle 构建：`node tools/build-desktop.mjs` → **PASS**
5. 桌面壳回归测试：`node tools/test-desktop-shell.mjs` → **PASS**
6. 隔离 Electron 自绘托盘菜单冷启动首击测试（清除 `ELECTRON_RUN_AS_NODE` 后串行运行 `test-menu-first-show-electron.mjs`）：**`PASS flow` / `PASS flowgallery`**
7. 未执行项（需用户本人账号与实机）：真实 Google 登录邮箱“下一步”二次校验、真实 Flow 界面生图/生视频端到端落盘与 360 宽肉眼视觉验收。

## 三、逐轮自审记录

### 第 1 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ① Bug/缺漏/边界：**`R1-1`（高危）**：复审修正后逐行核查 `desktop/flow-draw-driver.mjs` 发现 `configureModeAndReadParams`（L306–314）与 `snapshotMediaUrls`（L345）的 `executeJavaScript` 模板字符串内使用了单反斜杠（`\n`、`\b`、`\d`、`\s`、`\/`），会被外层模板字符串提前解析导致注入页面脚本出现 `SyntaxError`。
  - ② 不合理流程：无。
  - ③ 需求偏离：无。
  - ④ 合规性与最简化：无。
  - ⑤ 可优化项：无。
- **修正**：将 `configureModeAndReadParams` 与 `snapshotMediaUrls` 改为 `String.raw` 模板字符串保留全部正则反斜杠与 `\n`。
- **验证**：全部 9 段注入脚本通过 `new Function` 解析（`PARSED_INJECTED_SCRIPTS: 9`）；`flow-draw.test.mjs` 7/7、`build-desktop.mjs`、`test-desktop-shell.mjs`、`test-menu-first-show-electron.mjs`（`flow` & `flowgallery`）全过。
- **遗留**：无。
- **连续达标轮数**：0（本轮发现并修复了 `R1-1`，计数归零）。

### 第 2 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ① Bug/缺漏/边界：核对 F-01～F-16 全部采纳项与 R1-1 修正均已到位且有对应单测或脚本实测覆盖，无新问题。
  - ② 不合理流程：核对授权探活、掉线提醒、自动恢复、退避、点数不足、连续失败与回收站清理全部状态迁移无死锁或遗漏。
  - ③ 需求偏离：逐条核对用户 6 条原话，全部满足，无偏离。
  - ④ 合规性与最简化：无死代码、无新增依赖、不触碰 `card-draw.*` 与 `defaultSession` 离线隔离、全 `textContent` 防 XSS、不绕过登录或人机验证。
  - ⑤ 可优化项：无新增高收益优化项。
- **修正**：无。
- **验证**：全部实测命令均已通过。
- **遗留**：无。
- **连续达标轮数**：1。

### 第 3 轮
- **上轮遗留**：无
- **五项检查与发现**：
  - ①～⑤ 完整复核 `flow-draw.mjs`、`flow-draw-prompt.mjs`、`flow-draw-driver.mjs`、`flow-draw-host.mjs`、`flow-draw-ui.mjs`、`flow-gallery-ui.mjs` 与 `shell.mjs` 接线边界，均无新问题。
- **修正**：无。
- **验证**：与第 2 轮一致，全绿。
- **遗留**：无。
- **连续达标轮数**：2（满足连续两轮无新问题、无遗留问题条件）。

## 四、结论与状态

- **结论**：**自审通过**（共运行 3 轮，第 2、3 轮连续两轮无新问题、无遗留问题）。
- **审核中改动与临时文件清理**：仅修改了上述 Flow 抽卡相关运行文件、测试与设计文档；无临时文件残留。
- **状态**：待用户确认
