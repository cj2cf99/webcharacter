# 绯月云端 X 视频下载复审交接

2026-11-29 JST。来源工作区已实现网页登记、电脑自动领取、本地下载与回执回传，现交独立复审。主站接入、生产任务种子、Windows 正式版更新及花园登记均待确认。

## 用户要求与当前行为

> 绯月现在有下载视频的能力了，给绯月云端任务页面一个新的入口，入口叫做X视频下载，我会提交视频链接或者文章链接，经由绯月云端任务指派给本地pc，绯月需要去接取任务后自动下载，
>
> 打通这个任务流
>
> 登记内容极简化，一个名称可空，url必填，然后目标默认选任一点电脑。

入口位于「绯月任务管理 → 单条任务 → X视频下载」。表单仅显示名称、URL、目标设备。名称选填，URL 必填，目标默认「任一电脑」，可改选已登记电脑。

网页沿用提交号创建 `pc.x.download`。绯月按现有轮询和设备规则领取，使用 `/status/` 下载视频、`/article/` 归档文章。云端回执表示本机已处理登记，进度、失败和成品走现有「X视频管理」与提醒。链接分流是为保留三项表单采用的实现口径。同一个 `/status/` 链接用来归档长帖时仍需走桌面文章模式，请复审者核对这是否符合用户所指的「文章链接」。

## Git 基线与改动

仓库为 `G:\selftool\WebCharacter`，分支为 `codex/workspace-checkpoint-20261120`，HEAD 为 `2dd35c917813be01b1de55dbfb1cb66f5c77edde`。本次功能改动在工作区，尚未提交。根目录的未跟踪文件 `=` 属于既有现场。

下表路径相对于 `personal-digital-companion/`。

| 复审面 | 文件 |
| --- | --- |
| 网页入口与表单 | [agent/host/chain-page.mjs](../agent/host/chain-page.mjs)、[web/chains.js](../web/chains.js)、[web/chains.css](../web/chains.css) |
| 任务模板与同步 | [agent/seeds/tasklist-x-download.sql](../agent/seeds/tasklist-x-download.sql)（未跟踪）、[agent/tasks/pc-types.mjs](../agent/tasks/pc-types.mjs)、[tools/sync-release-sources.mjs](../tools/sync-release-sources.mjs) |
| 本地领取和执行 | [desktop/task-lifecycle.mjs](../desktop/task-lifecycle.mjs)、[desktop/shell.mjs](../desktop/shell.mjs)、[desktop/x-video.mjs](../desktop/x-video.mjs) |
| 验证与开发记录 | [agent/tests/x-video.test.mjs](../agent/tests/x-video.test.mjs)、[docs/DEVELOPMENT.md](DEVELOPMENT.md)、[上一轮复核报告](reviews/X_CLOUD_DOWNLOAD_REVIEW_2026-11-29.md)（未跟踪） |

来源仓的网页脚本和样式曾落后于主站。主站对应文件与 `118c90e` 的 Git blob 一致，工作区从该基线补入口。对照真实网页差异时，用下列第二条命令把基线恢复和本次功能变化区分开。

```powershell
git status --short
git diff 118c90e -- personal-digital-companion/web/chains.js personal-digital-companion/web/chains.css
git diff 2dd35c9 -- personal-digital-companion/agent personal-digital-companion/desktop
```

关键文件的 SHA-256 前 16 位为 `chain-page.mjs` `64f8a7e793983d58`、`tasklist-x-download.sql` `46f108d2fcc0b477`、`task-lifecycle.mjs` `db8f709da6d9726a`、`x-video.mjs` `9a65df6b22b17fca`、`chains.js` `c2a820fe0dba6570`、`chains.css` `c0f71a347cfc6a02`。本机网页巡检脚本 `work/x-download-ui-check.mjs` 的对应值为 `7357d59e21a27f9b`，由 `work/` 忽略规则排除。

## 复跑命令和已有证据

在 `G:\selftool\WebCharacter\personal-digital-companion` 执行下列命令。交接时再次运行专项测试，37 项通过。上一轮构建成功，桌面壳回归输出 7 条 PASS。端到端测试走实际任务 API、内存 SQLite、电脑轮询和回执，下载环节使用模拟 yt-dlp 和文章抓取，检查成品、提醒、缺引擎或登录态的故障，以及同一任务编号重放。

```powershell
node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs
node tools/build-desktop.mjs
node tools/test-desktop-shell.mjs
```

网页巡检从仓库根目录运行，需要本机 Electron 和 `G:\cloudflare\myapp` 的外壳资源。上一轮雅致、赛博各测 1100 和 360 像素，四组均通过。前三次提交留空名称并使用「任一电脑」，第四次填写名称并指定电脑，均核对了数据库回读。

```powershell
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-ui-check.mjs
```

`server-image-task.test.mjs` 的三项失败已在原 HEAD 隔离副本复现，断言均为 `0 !== 1`。真实 X 视频、X 登录态文章和正式版跨端链路尚待实测。受 Access 保护的线上页面由用户操作并提供截图。

## 独立复审重点

1. **三项表单和设备派发。** 核对默认任一电脑、指定电脑、空名称、无效 URL、窄屏，以及领号后回执丢失用原号重试。检查从专用入口与通用表单切换时的待恢复提交。
2. **自动下载和本地状态。** 核对视频与文章 URL 的实际格式。检查现有队列已经有同链接的情况，尤其是原任务处于暂停或待确认时，网页是否给出足以理解的回执。核对缺少引擎、磁盘或文章登录态时能看到原因并从本地继续。
3. **回执和重启。** 复核本地登记与回执是否一并落盘，特别是写盘失败、领取与退出交叠、已入队却未成功回传后的恢复。验证已有成品和旧资料目录的兼容性。区分本机领取完成、文件下载完成和本机下载未启动。
4. **最简化和接入。** 核对按钮、种子、领取处理器与现有鉴权及同源写入规则；对照主站只接入对应三份网页文件，任务库只应用独立种子。基于实际安装版核对桌面改动范围。接入和发布依项目流程单独授权。

复审报告按项目约定写入 `docs/reviews/`，保留原始需求对照、问题证据、实测命令、未验证项和结论。发布前需按实际目标准备 `RELEASE_REVIEW.md`。 [原下载设计](X_VIDEO_DOWNLOAD_DESIGN.md) · [普通任务提交号](TASK_SUBMISSION.md) · [开发复核证据](reviews/X_CLOUD_DOWNLOAD_REVIEW_2026-11-29.md)
