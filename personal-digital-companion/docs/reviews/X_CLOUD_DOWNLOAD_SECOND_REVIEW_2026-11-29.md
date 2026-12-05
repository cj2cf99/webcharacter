# 绯月云端 X 视频下载 · 复审与修复报告

日期 2026-11-29 JST。结论：**有条件通过**（来源项目隔离验证；真实 X 链接、主站接入与正式版未验证）。状态：**待用户确认**。

## 对象、范围与基线

- 对象：[复审交接](../HANDOFF_X_CLOUD_DOWNLOAD_REVIEW_2026-11-29.md)列出的网页入口、种子、领取执行与测试改动。
- 基线：`G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c9` 加工作区改动，未提交。
- 方式：对照用户原话、[需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md)、[设计](../X_VIDEO_DOWNLOAD_DESIGN.md)读代码与差异；自动测试；隔离 Electron；与主站文件、本机安装目录只读比对。主会话完成，未用子代理。
- 查阅：`AGENTS.md`、`CLAUDE.md`、`DEVELOPMENT.md`、`TASK_SUBMISSION.md`、`FORMAL_WORK_QUEUE.md` 相关条目。独立开发设计备忘录沿用此前结论（未找到）。

## 原始需求对照

| 用户要求 | 结果 |
| --- | --- |
| 云端任务页面新增「X视频下载」入口 | 符合。「单条任务」区专用表单 |
| 名称可空、URL 必填、默认任一电脑 | 符合。浏览器实测四次提交并回读 |
| 视频链接或文章链接 | 修正后符合。`/article/` 归档；`/status/` 先下视频，确认无视频时转文章（SR-02） |
| 指派本地 PC、自动接取并下载 | 隔离链路符合。限制见遗留 L1、L2 |

## 发现与处理

| ID | 级别 | 问题与证据 | 处理 |
| --- | --- | --- | --- |
| SR-01 | 高 | R6 已确认「云端任务遇新版本暂停为待确认并提醒」，实现用 `!cloud` 绕过，不暂停也不提醒；开发复核未列为偏离。旧测试用不带 `cloudTaskId` 的假路径继续通过 | 用户确认「照常下载并提醒」。同一版本写一次提醒；删除已无入口的 `confirm` 状态及界面按钮；修订 R6 |
| SR-02 | 高 | X 长文分享链接常为 `/status/`，云端按路径分流后以「没有取到视频」失败 | 用户确认「无视频时转文章」。云端来源且已导入 Cookie 时，原任务改为文章任务；无 Cookie 保留失败并提示导入后重试；已有同帖归档时不重复抓取；界面提交行为不变（R26） |
| SR-03 | 中 | 同链接原任务暂停时，回执只有 `duplicate`，网页看不出不会自动开始；`blocked` 回执不带原因 | 回执增加 `state`、`reason`，网页分别说明。暂停任务仍不自动重启（R2、R8） |
| SR-04 | 中 | 电脑只完成登记时，网页徽标显示「已完成」，易当成文件已下完 | X 下载任务徽标改「已接取」 |
| SR-05 | 低 | 有未确认提交时从另一入口打开，出现原表单且无解释 | 增加提示，沿用原提交号 |
| SR-06 | 低 | 失败的界面任务被云端重试时来源不变，云端规则不生效 | 云端重试时来源改为 `cloud` |
| SR-07 | 低（合规） | 需求文档未记录本次用户原话，仍把云端页面列为不包含 | 追加原话、两项决定、R25、R26，同步设计与开发记录 |

开发复核的 XCD-04（生图测试 3 项失败）：清空 AI 密钥环境变量后 3/3 通过，判断为运行环境所致。

## 实测命令与结果（`personal-digital-companion/`，最终版本）

| 命令 | 结果 |
| --- | --- |
| `node --test agent/tests/{x-video,x-article,task-workspace}.test.mjs` | 39 通过，0 失败 |
| `node --test agent/tests/server-image-task.test.mjs`（清空密钥） | 3 通过 |
| `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs`（清空密钥） | 684 项：679 通过、3 跳过、2 失败。运行于最后一次删除 `chains.js` 一行死代码之前 |
| 上述 2 项失败复跑（当前版本两次、`2dd35c9` 隔离副本一次） | `agy-standby` 预热用例复跑通过（偶发）；`ai-workflow`「单模型注入…仍串行」基线同样失败 |
| `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` | 构建成功，7 条 PASS |
| Electron `tools/run-electron-check.mjs tools/test-x-video-electron.mjs` | PASS |
| Electron 运行 `work/x-download-receipt-check.mjs`（仓库根） | 雅致、赛博各 1100/360 像素通过；四类回执文案与「已接取」徽标通过，360 像素无横向溢出 |
| `node --check web/chains.js`、`git diff --check` | 通过 |

**过程偏差：** 第一次完整回归没有按 `DEVELOPMENT.md` 清空 `bandao_api_key`、`gemini_aoxing_API_KEY`、`DEEPSEEK_API_KEY`，多个测试进程卡住约 10 分钟后停止，停止后无残留测试进程。该次是否发出过真实 AI 请求未核实，可在接口用量记录中核对。

## 遗留与限制

| ID | 内容 |
| --- | --- |
| L1 | 绯月退出或重启后，已接取未下完的任务停为「已暂停」，需本机点继续（R8 既定行为），云端仍显示「已接取」 |
| L2 | 领取时间取决于任务轮询周期，每轮通常最多接 2 项（沿用现有机制） |
| L3 | 「无视频」依赖 yt-dlp 报错文字，仅用替身验证。Cookie 已失效或视频受限却报同一文字时，可能转为文章归档或抓取失败 |
| L4 | 同帖已有文章归档或归档任务时再次下发，会多出一条带原因的失败视频任务 |
| L5 | 可删减项（未改）：`cloudReceipts` 在现有执行器下很少被读取（已执行任务不会重跑），且只增不清。保留以覆盖同进程二次尝试 |
| L6 | 真实 X 视频、真实登录态长文、生产 Worker、主站页面、正式版跨端链路未实测；线上效果待用户截图 |

## 接入范围（均未执行，需单独授权）

- 主站：`chain-page.mjs`、`chains.js`、`chains.css` 与种子 `tasklist-x-download.sql`。比对时主站三份网页文件与来源改动前一致，差异仅为本功能。
- 本机安装版：`agent/tasks/pc-types.mjs`、`desktop/{shell,task-lifecycle,x-video,x-video-ui}.mjs`。比对时安装目录这些文件与 `2dd35c9` 一致（相对交接新增 `x-video-ui.mjs`）。
- 发布前另备 `RELEASE_REVIEW.md` 与花园登记清单。

## 改动与临时文件

本次改动：`desktop/x-video.mjs`、`desktop/x-video-ui.mjs`、`web/chains.js`、`agent/tests/x-video.test.mjs`、需求/设计/开发记录和本报告。未提交、未部署，生产数据与正式实例未改。新增忽略目录脚本 `work/x-download-receipt-check.mjs`；`output/` 下为构建与截图产物；基线隔离副本和测试日志在会话临时目录。

最终 SHA-256 前 16 位：`x-video.mjs` `28935268f399ea6d`、`x-video-ui.mjs` `149739850cb9dc4b`、`task-lifecycle.mjs` `db8f709da6d9726a`、`shell.mjs` `58a7f3a7171b6202`、`pc-types.mjs` `636e8c283ea4e3fb`、`chains.js` `e8009ec4cea4b4e1`、`chains.css` `c0f71a347cfc6a02`、`chain-page.mjs` `64f8a7e793983d58`、种子 `46f108d2fcc0b477`、测试 `0260bccb38a1f500`、巡检脚本 `ff70a89e501ff4b2`。

复核轮次：第一轮发现 SR-01～07；第二轮对修复后差异复核，发现网页残留一条 `confirm` 死分支，已删；第三轮复跑专项、构建、两项 Electron 检查，未发现新的需修问题，停止。
