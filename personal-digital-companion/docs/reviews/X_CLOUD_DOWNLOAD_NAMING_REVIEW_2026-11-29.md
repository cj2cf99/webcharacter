# 绯月云端 X 视频下载 · 名称时间戳与最简化重审

日期 2026-11-29 JST。结论：**有条件通过**（来源项目隔离验证通过；真实环境未验证）。状态：**待用户确认**。

## 需求、对象与基线

- 用户原话：“提交的名字后面默认带上时间戳，然后重审功能，这是个单人功能，注意符合最简化需求。”
- 仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。改动前 `desktop/x-video.mjs` SHA-256 前 16 位 `5ba02587576f8c7f`。
- 依据：[需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) R3、R6、R8、R21、R25、R26，[上一轮独立重审](X_CLOUD_DOWNLOAD_INDEPENDENT_REREVIEW_2026-11-29.md)，单人自用最简设计规则。
- 方式：读差异、自动测试、隔离探针、隔离 Electron 与截图。主会话完成。

## 命名实现与代理解释

| 项 | 做法 |
| --- | --- |
| 填写了名称 | 本机保存为 `名称_YYYY-MM-DD_HHmmss`（东京时间），总长 100 字内，超长截名称不截时间 |
| 名称留空 | 维持原规则：视频用时间，文章取标题 |
| 取时点（解释） | 本机登记时刻，与留空时的默认名一致；云端任务比网页提交时刻最多晚约一个轮询周期 |
| 范围（解释） | 桌面登记与云端提交同一规则，只在 `enqueue()` 一处实现；网页任务列表仍显示原填名称 |

## 简化

| 项 | 改动 |
| --- | --- |
| `autoName` 标记 | 删除。填写过的名称现在必带时间前缀，纯时间名只可能是自动生成，恢复原先的占位名判断 |
| 视频转文章遇失败归档任务 | 不再重试旧任务并转移名称和来源，直接由本次任务替代 |
| 启动续下 | 云端退出暂停项启动时直接排队；调度器在版本检查进行中不启动视频，去掉动态筛选和延后入队 |
| `confirm` 兼容分支及用例 | 删除。正式安装版只传界面来源，走不到该状态（此前为第三轮 TR-04 所加） |

## 发现与处理

| ID | 来源与级别 | 处理 | 验证 |
| --- | --- | --- | --- |
| FR-01 | 上轮，中 | 本次留空时沿用被替代归档任务的名称 | 回归通过。**规则变化**：旧视频任务和旧归档任务都带过填写名称且本次留空时，以本次接手的视频任务名称为准 |
| RR-01 | 上轮，中 | 接手任务就是云端任务，重启后续下 | 回归读到 `article/cloud`；探针 A 重启后继续运行 |
| RR-02 | 上轮，低 | 续下项启动即为排队，回执 `queued` | 回归与探针 B 通过 |
| RR-03 | 上轮，低 | R26 写明「已有归档优先」及失败任务替代规则；属代理解释，随本报告请用户确认 | 文档对照 |
| NR-01 | 本轮，低 | 登记小窗名称提示仍写「留空按东京时间命名」，补为「名称后自动加时间」 | Electron 通过 |
| NR-02 | 本轮，低 | 超长名称加时间后会在建目录时被截掉时间，限制总长 | 回归核对 100 字且再次清理不变 |

## 可再删但未改

| 项 | 说明 |
| --- | --- |
| 轮询里的 60 秒等待（`downloadWaitMs`） | 让 X 任务不等登记批次即可整段删除；这会改动 `FORMAL_WORK_QUEUE.md` 已确认的逐个执行规则，需用户决定 |
| 云端写盘失败撤销 | 保留。删掉后重试会把未落盘的任务回报为成功 |

## 命令与结果

均清空 `bandao_api_key`、`gemini_aoxing_API_KEY`、`DEEPSEEK_API_KEY`、`FEIYUE_AGY_PATH`。

| 命令 | 结果 |
| --- | --- |
| 七个专项测试文件（`x-video`、`x-article`、`task-workspace`、`server-image-task`、`task-lifecycle`、`pending-poller`、`desktop-chain`） | 74 通过，0 失败 |
| `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs` | 693 项：688 通过、3 跳过、2 失败（`agy-standby`、`ai-workflow`，改动前代码同样失败） |
| `tools/build-desktop.mjs`、`tools/test-desktop-shell.mjs` | 构建成功，7 条 PASS |
| Electron `test-x-video-electron.mjs` | PASS。脚本里依赖原名称的三处断言按新命名更新 |
| Electron `test-panel-titlebar-electron.mjs` | 3 条 PASS |
| Electron `work/x-download-receipt-check.mjs` | 通过 |
| `node work/x-download-independent-rereview.mjs` | A `source=cloud`、重启后运行；B `queued`；C 沿用视频名并带时间；D `cloud` |
| `git diff --check` | 通过 |

`work/x-download-retry-name-review.mjs` 断言沿用旧归档任务编号，新设计改为本次任务替代，该旧探针不再适用。

复核三轮内结束：第一轮改命名并更新旧断言；第二轮发现并删除走不到的分支、补文档；第三轮复跑上表，无新问题。

## 接入范围（均未执行）

主站 `chain-page.mjs`、`chains.js`、`chains.css`；API Worker 内置 `agent/tasks/workspace.mjs`；任务种子；本机安装版 `agent/tasks/pc-types.mjs` 与 `desktop/` 下 `shell.mjs`、`task-lifecycle.mjs`、`x-video.mjs`、`x-video-ui.mjs`、`x-video-quick-ui.mjs`、`x-video-quick.html`（本次新增后两个，安装版与 `2dd35c9` 一致，装完重启）。

## 未验证与改动清理

真实 X 帖子、登录态长文、生产 Worker、主站页面和正式版跨端链路未验证。本次改动 `desktop/x-video.mjs`、登记小窗两文件、两个测试文件、`tools/test-x-video-electron.mjs`、需求、设计、开发记录和本报告。未提交、未部署。测试日志与临时脚本在会话临时目录。

最终 SHA-256 前 16 位：`x-video.mjs` `73bd0acb65554212`、`x-video-quick-ui.mjs` `6fafc2b4b4911dce`、`x-video-quick.html` `d1940306c2012726`、`x-video.test.mjs` `9385706ec700ce7d`、`x-article.test.mjs` `e09395b1ca296ca1`、`test-x-video-electron.mjs` `e77b2ce82f18a324`。

## 后续处理：删掉等待

用户随后确认「删掉等待」。上表「可再删但未改」第一项已实施，上文保留当时记录。

- `desktop/task-lifecycle.mjs`：X 下载登记领取后直接执行，不排逐个执行队列、不等登记批次，也不打断闲时整理；删除 `downloadWaitMs` 和 60 秒竞速。其它任务的逐个执行与等待不变。
- 只免去登记批次的等待还不够：若前面有任务正停在登记批次后面，排队的 X 任务仍会被挡住，因此一并移出排队。
- 已同步 `FORMAL_WORK_QUEUE.md`、需求原话与 R25、设计和开发记录。
- 用例换为「生图任务停在登记批次后面时，三条 X 任务仍一轮登记完」。
- 复核：直接执行分支与逐个执行分支共用回执、进度和重启排空逻辑，未发现新问题。

| 命令（清空 AI 密钥环境变量） | 结果 |
| --- | --- |
| 七个专项测试文件 | 74 通过，0 失败 |
| 完整回归 `agent/tests/*.test.mjs` | 693 项：688 通过、3 跳过、2 失败（仍为 `agy-standby`、`ai-workflow`） |
| `tools/build-desktop.mjs`、`tools/test-desktop-shell.mjs` | 构建成功，7 条 PASS |
| Electron `test-panel-titlebar-electron.mjs`（含任务执行面板） | 3 条 PASS |
| `git diff --check` | 通过 |

修改后 SHA-256 前 16 位：`task-lifecycle.mjs` `d742e6e3e73b297e`、`x-video.test.mjs` `87e64f8e4ff3191a`。状态仍为待用户确认，未提交、未部署。
