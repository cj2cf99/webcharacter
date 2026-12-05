# 绯月云端 X 视频下载交接（二）

接手更新（2026-11-29 JST）：用户已确认插件提取当前 URL、手选视频或文章、预填可改的时间名称、用手动保存的 Token 调云端 REST API、派给任一终端。[最新需求](X_PLUGIN_CLOUD_REQUIREMENTS.md)与[设计](X_PLUGIN_CLOUD_DESIGN.md)已更新。[可交互预览](../prototype/x-plugin/index.html)已采用用户选定的 B 版布局。下文「待决定」保留交接时的记录。接手复跑见[复核报告](reviews/X_PLUGIN_CLOUD_HANDOFF_REVIEW_2026-11-29.md)。

开发更新（2026-11-29 JST）：B 版插件源码 1.1.0、API Worker 隔离候选与桌面显式类型支持已开发和验证。按用户最新要求复用 `subscriptions-api` 已有服务 Token。正式 Worker、任务库与桌面安装待发布阶段。[开发复核](reviews/X_PLUGIN_IMPLEMENTATION_REVIEW_2026-11-29.md) · [Token 复用复核](reviews/X_PLUGIN_TOKEN_REUSE_REVIEW_2026-11-29.md)

2026-11-29 15:30 JST。云端下载在来源项目开发和隔离验证完成，**未提交、未部署**。插件一键提交只有需求和设计，**方案待用户决定**。接替[第一份交接](HANDOFF_X_CLOUD_DOWNLOAD_REVIEW_2026-11-29.md)；历次审核报告里的部分行为已删除，以需求、设计和[自审报告（三）](reviews/X_CLOUD_DOWNLOAD_SELF_REVIEW_2026-11-29_3.md)为准。

## 先看：用户的取向

单人自用，要最简。用户最近一次要求原话：“你先自审现在的实现和打算怎么实现，我感觉之前的内容错误的很多，去除不必要的部分”。审核中发现的边角情况先判断值不值得加代码；改动用户确认过的行为要先问。

## 用户原话与决定

| 顺序 | 内容 |
| --- | --- |
| 原始需求 | 云端任务页面新增「X视频下载」，提交视频或文章链接，指派给本地 PC，绯月接取后自动下载；名称可空、url 必填、目标默认任一电脑 |
| 决定 | 引擎有新版时照常下载并提醒；`/status/` 无视频时转文章；重启后云端任务自动续下；引用视频帖下引用视频；列表显示名称 |
| 决定 | “提交的名字后面默认带上时间戳”；“删掉等待”（X 登记不等登记批次） |
| 插件 | “这个网页插件不一定在本机运行，需要和绯月独立处理”；“cookie是我本地给绯月，和云端任务有什么关系”；“任务提交和下载只靠绯月云端任务联系，两者是解耦的” |

规则全文见[需求](X_VIDEO_DOWNLOAD_REQUIREMENTS.md) R3、R6、R8、R25、R26，实现见[设计](X_VIDEO_DOWNLOAD_DESIGN.md)「云端下发」。

## 当前行为

网页三项表单创建 `pc.x.download` → 电脑按任务轮询（默认 15 分钟）领取并直接登记到本机下载队列 → 回执只含状态，网页显示「已接取」→ 进度、失败、成品在本机「X视频管理」。

精简后需要知道的取舍（用户已看到前两条）：

- 本机资料写盘失败时，云端可能显示接取成功而没有保存。
- 受限视频在未导入 Cookie 时会按文章归档处理，导入后续办得到文章归档。
- 缺 yt-dlp 或下载盘时任务只在本机排队，网页没有原因。

## 待决定

**插件方案。** [插件需求](X_PLUGIN_CLOUD_REQUIREMENTS.md)和[插件设计](X_PLUGIN_CLOUD_DESIGN.md)仍写的是“插件在主站页面内注入请求”。已向用户建议改为“插件打开主站下载表单并预填当前链接，由用户点提交”：插件只需读当前页地址和开标签页，主站网页加几行读取参数；代价是点两下、要改主站网页。用户尚未回答（选项是“改成预填表单”或“仍要一键提交”）。定下前不要开发，定下后改两份插件文档。Cookie 在任何方案里都只在本机交给绯月。

## 基线与改动

仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde`。根目录未跟踪文件 `=` 是原有现场。`G:/selftool/extratools/x-cookie-helper/` 整个目录在其仓库中未跟踪。

路径相对 `personal-digital-companion/`，右列为 SHA-256 前 16 位。

| 文件 | 指纹 |
| --- | --- |
| `agent/host/chain-page.mjs` | `64f8a7e793983d58` |
| `web/chains.js` | `5b767abb96022e9b` |
| `web/chains.css` | `c0f71a347cfc6a02` |
| `agent/tasks/workspace.mjs` | `7e7da7504e382568` |
| `agent/tasks/pc-types.mjs` | `636e8c283ea4e3fb` |
| `agent/seeds/tasklist-x-download.sql`（未跟踪） | `46f108d2fcc0b477` |
| `desktop/shell.mjs` | `58a7f3a7171b6202` |
| `desktop/task-lifecycle.mjs` | `fe54eca62a2aec24` |
| `desktop/x-video.mjs` | `39557c8be542db6e` |
| `desktop/x-video-ui.mjs` | `149739850cb9dc4b` |
| `desktop/x-video-quick-ui.mjs` | `6fafc2b4b4911dce` |
| `desktop/x-video-quick.html` | `d1940306c2012726` |
| `agent/tests/x-video.test.mjs` | `eb123d67479ddbdd` |
| `agent/tests/x-article.test.mjs` | `e09395b1ca296ca1` |
| `tools/test-x-video-electron.mjs` | `e77b2ce82f18a324` |
| `tools/sync-release-sources.mjs` | `6fa2280394172b1e` |

文档改动：`docs/DEVELOPMENT.md`、`FORMAL_WORK_QUEUE.md`、两份 X 视频文档、两份插件文档和 `docs/reviews/` 下的报告。`web/chains.{js,css}` 对 HEAD 的差异很大，因为来源仓原先落后于主站；看本功能差异用 `git diff 118c90e -- personal-digital-companion/web`。

## 复跑

在 `personal-digital-companion/`。回归前必须清空 AI 密钥变量。

```powershell
Remove-Item Env:ELECTRON_RUN_AS_NODE, Env:bandao_api_key, Env:gemini_aoxing_API_KEY, Env:DEEPSEEK_API_KEY, Env:FEIYUE_AGY_PATH -ErrorAction SilentlyContinue
```

```powershell
node --test --test-timeout=60000 --test-force-exit agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs
```

```powershell
node tools/build-desktop.mjs; node tools/test-desktop-shell.mjs
```

```powershell
node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-x-video-electron.mjs
```

网页检查在仓库根运行（需要 `G:\cloudflare\myapp` 的外壳资源）：

```powershell
node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-receipt-check.mjs
```

最近结果：专项 71 通过；构建成功，桌面壳 7 条 PASS；网页和下载窗口检查通过。完整回归 690 项为 685 通过、3 跳过、2 失败（`agy-standby`、`ai-workflow`，改动前同样失败，前者单独运行能过）。

忽略目录 `work/` 中只有 `x-download-receipt-check.mjs`、`x-download-candidate-e2e.mjs` 和离线引擎替身 `x-ytdlp-offline-fixture.py` 对应当前代码，其余 `x-download-*` 脚本断言的是已删行为。`candidate-e2e` 需要环境变量 `X_CANDIDATE_DIR` 指向含 `myapp/`、`api/` 的候选副本：用两个项目的 Git 跟踪文件复制（API Worker 排除 `private-data/`），再按下节逐文件覆盖。此前的候选副本和随机压测脚本在会话临时目录，可能已清理。

## 接入与发布

均需用户单独授权。

| 目标 | 内容 |
| --- | --- |
| 主站 `G:/cloudflare/myapp` | `chain-page.mjs` → `src/features/companion/vendor/`；`chains.js`、`chains.css` → `src/client/companion/` |
| API Worker `G:/selftool/informationManage/api-worker` | `agent/tasks/workspace.mjs` 与种子 → `src/companion/agent/` 对应位置 |
| 任务库 | 应用种子，执行前核对同类型旧值 |
| 本机安装版 | `agent/tasks/pc-types.mjs` 及 `desktop/` 的 `shell.mjs`、`task-lifecycle.mjs`、`x-video.mjs`、`x-video-ui.mjs`、`x-video-quick-ui.mjs`、`x-video-quick.html`，装完重启 |

- **不要运行整套 `tools/sync-release-sources.mjs`**：它会改动无关文件，并丢掉线上生图完成处理。只逐文件应用。
- 当天较早时比对：上述主站文件与来源改动前一致，API Worker 的 `workspace.mjs`、安装版对应文件与 HEAD 一致。接入前重新比对。
- 主站 dry-run 需要本机被忽略的 `public/worldandcity/geo/`。
- 发布前在实际项目根目录准备 `RELEASE_REVIEW.md`，花园登记清单经用户确认后经绯月本机接口提交。

## 未验证

真实 X 帖子与登录态长文、yt-dlp 在真实帖子上的报错输出（仅离线替身，升级引擎需复核）、生产任务库与线上页面（需用户截图）、正式安装版重启后的跨端链路。自审结论为不通过，原因即这些遗留、2 项旧有失败和插件方案未定。
