# 绯月云端 X 视频下载 · 自审报告（二）

日期 2026-11-29 JST。结论：**自审不通过**（第 3 轮无新问题，但遗留项在当前阶段无法消除，提前终止；连续达标轮数 0，要求 2）。状态：**待用户确认**。

## 对象、范围与基线

- 对象：云端「X视频下载」当前需求、设计和实现，含[最简化重审](X_CLOUD_DOWNLOAD_NAMING_REVIEW_2026-11-29.md)及其「删掉等待」后续。
- 基线：`G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。
- 比对：主站 `G:/cloudflare/myapp`（`9727ac8`）、API Worker `G:/selftool/informationManage/api-worker`（`dbc3f00`）、本机安装目录。三处只读复制到会话临时目录后验证，原目录的绯月相关文件无改动。主站副本的 `node_modules` 以目录联接指向原目录。
- 依据：用户原话（需求第 1 节 12～14 条及各次决定）、R2、R3、R5、R6、R8、R9、R25、R26，`FORMAL_WORK_QUEUE.md`，`CLAUDE.md`、`AGENTS.md`。独立开发设计备忘录沿用此前结论（未找到）。主会话完成。

## 逐轮记录

类别：①Bug/缺漏 ②流程 ③需求偏离 ④合规与最简化 ⑤优化。

### 第 1 轮（上轮遗留：真实环境未验证、完整回归 2 项失败）

| 项 | 检查与结果 |
| --- | --- |
| ① | 读提交、转文章、续下、直接执行、命名路径。本机队列随机压测 250 轮（含重启 718 次、转文章撤销 43 次）核对重复任务、状态、成品编号、排空与暂存目录；领取链路随机压测 80 轮、736 个任务全部完成且无重复登记（网络失败、别处领走、等待登记批次、重启）。未发现问题 |
| ② | 无新增 |
| ③ | R1-04 |
| ④ | R1-01、R1-02、R1-03 |
| ⑤ | 无 |

| ID | 级别 | 问题 | 修正与验证 |
| --- | --- | --- | --- |
| R1-01 | 低 | `FORMAL_WORK_QUEUE.md` 例外未写明 X 登记不打断自发整理、执行瞬间仍计入执行数 | 补齐；对照代码 |
| R1-02 | 低 | 设计「调度」缺「版本检查进行中不启动视频」 | 补齐 |
| R1-03 | 低 | 开发记录混有已被取代的行为描述，发布清单指向旧文件列表 | 云端段落改写为当前状态 |
| R1-04 | 低 | 需求验收要点和设计验证安排缺云端下载 | 增加验收 11、12 与验证安排一行；更新状态行 |

`git diff --check` 通过。有新问题，达标 0。

### 第 2 轮（上轮遗留：四项文档已改，复核无偏差；真实环境与回归失败仍在）

本轮把接入验证放到隔离副本实跑。

| 项 | 检查与结果 |
| --- | --- |
| ① | 候选副本测试和端到端无新缺陷 |
| ② | R2-01 |
| ③ | 无新增 |
| ④ | R2-01 的文档缺口 |
| ⑤ | 无 |

| ID | 级别 | 问题与证据 | 影响 | 修正与验证 |
| --- | --- | --- | --- | --- |
| R2-01 | 中 | 对副本运行 `tools/sync-release-sources.mjs`：除本功能外还改动 API Worker 的 `reminder-review.mjs`、`subscriptions.mjs`、`txt-files.mjs`、`actions.mjs` 和主站的 `memory-reader.mjs`、`memory-route.mjs`、`reminder-review.mjs`；`actions.mjs` 丢掉线上已有的生图完成处理 | 按整套脚本接入会让线上功能回退或带入未审内容；此前报告只列了文件，未提示 | 开发记录写明只逐文件应用；按逐文件方式重建候选并验证。脚本和其它功能的来源差异未改 |

接入验证（逐文件候选）：

| 目标 | 结果 |
| --- | --- |
| API Worker（`workspace.mjs`、种子） | 基线与候选均 41 通过；`wrangler deploy --dry-run` 通过 |
| 主站（三个网页文件） | 基线与候选均 845 通过；dry-run 通过。首次 dry-run 因副本缺少被 Git 忽略的 `public/worldandcity/geo/` 中止，补入后通过 |
| 端到端 `work/x-download-candidate-e2e.mjs` | 候选主站页面经 `fetchOwner` 到候选 API Worker，开发版电脑端领取；视频带时间戳落盘、无视频转长文、网页回读「已接取」和名称，360 像素无横向溢出 |
| 安装版候选（安装目录加 7 个文件） | 下载、长文、生命周期、链、生图、执行、同步、退出测试通过（退出测试需先带入 `output/desktop-bundle`）；X 视频窗口 Electron 检查通过 |
| 升级与回退 | 安装版写出的资料可由新版读取，界面任务保持暂停；新版写出的资料交回安装版可继续下载 |

安装版候选的 `tools/test-desktop-shell.mjs` 在第 182 行断言失败，未改动的安装版副本在同一行失败。有新问题，达标 0。

### 第 3 轮（上轮遗留：R2-01 已记录；真实环境与回归失败仍在）

| 项 | 检查与结果 |
| --- | --- |
| ① | 复跑专项、完整回归、构建、桌面壳、三项界面检查，无新增 |
| ② | 复核发布先后：网页、服务端、种子、电脑端任一先到都不会误执行（旧电脑端跳过未知类型，缺种子时网页提示模板未启用），无新增 |
| ③ | 对照原话与历次决定逐条核对，无偏离 |
| ④ | 本轮无代码改动；约定要求的标题栏检查通过（一次因超时设置过短未出结果，放宽后连续两次通过） |
| ⑤ | 无 |

**无新问题**。遗留未消除，按规则不计达标，继续加轮无法改变，终止。

## 命令与结果（本仓最终版本，清空 AI 密钥环境变量）

| 命令 | 结果 |
| --- | --- |
| 七个专项测试文件 | 74 通过，0 失败 |
| `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs` | 693 项：688 通过、3 跳过、2 失败 |
| `tools/build-desktop.mjs`、`tools/test-desktop-shell.mjs` | 构建成功，7 条 PASS |
| `test-x-video-electron.mjs`、`test-panel-titlebar-electron.mjs`、`work/x-download-receipt-check.mjs` | 通过 |
| `node --check web/chains.js`、`git diff --check` | 通过（仅 `FORMAL_WORK_QUEUE.md` 换行提示） |

## 遗留问题

| ID | 内容与原因 | 影响 |
| --- | --- | --- |
| Y1 | **待验证**：真实 X 帖子下引擎的实际输出（外链、长文、引用、直播/Spaces）、登录态长文抓取、生产任务库种子与线上页面、本机正式安装后的重启与跨端链路。需要授权、你的链接和登录态；线上效果需你截图 | 「无视频转文章」目前只靠离线替身；线上与正式版行为未确认 |
| Y2 | 改动前就有的失败：完整回归 `agy-standby` 预热用例（单独运行通过过）、`ai-workflow` 串行用例；安装版副本的桌面壳检查第 182 行。属其它功能 | 完整回归和安装版壳检查不是全绿 |

行为说明（非缺陷）：任务轮询默认 15 分钟；下载盘启动时未接入，续下任务保持排队；升级 yt-dlp 后需复核输出。

## 接入范围（均未执行）

逐文件应用：主站 `chain-page.mjs`、`chains.js`、`chains.css`；API Worker `agent/tasks/workspace.mjs` 与种子文件，任务库应用 `tasklist-x-download.sql`（执行前核对同类型旧值）；本机安装版 `agent/tasks/pc-types.mjs` 及 `desktop/` 下 `shell.mjs`、`task-lifecycle.mjs`、`x-video.mjs`、`x-video-ui.mjs`、`x-video-quick-ui.mjs`、`x-video-quick.html`，装完重启。发布前另备 `RELEASE_REVIEW.md` 与花园登记清单。

## 改动与临时文件

本次自审只改文档（`DEVELOPMENT.md`、`FORMAL_WORK_QUEUE.md`、需求、设计、本报告），**功能代码未改**；忽略目录新增 `work/x-download-candidate-e2e.mjs`。副本、压测脚本和日志在会话临时目录。未提交、未部署，生产数据与正式实例未改。

SHA-256 前 16 位：`chain-page.mjs` `64f8a7e793983d58`、`chains.js` `5478bdf6809f621c`、`chains.css` `c0f71a347cfc6a02`、`workspace.mjs` `7e7da7504e382568`、种子 `46f108d2fcc0b477`、`pc-types.mjs` `636e8c283ea4e3fb`、`shell.mjs` `58a7f3a7171b6202`、`task-lifecycle.mjs` `d742e6e3e73b297e`、`x-video.mjs` `73bd0acb65554212`、`x-video-ui.mjs` `149739850cb9dc4b`、`x-video-quick-ui.mjs` `6fafc2b4b4911dce`、`x-video-quick.html` `d1940306c2012726`、端到端脚本 `32f72b8ee28617f5`。
