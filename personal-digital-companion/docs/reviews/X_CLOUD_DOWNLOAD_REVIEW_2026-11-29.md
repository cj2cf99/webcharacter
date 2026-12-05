# 绯月云端 X 视频下载开发复核

日期为 2026-11-29 JST。状态为待用户确认。来源项目隔离复核通过，实际主站接入和正式版发布待确认。

## 用户原话

> 绯月现在有下载视频的能力了，给绯月云端任务页面一个新的入口，入口叫做X视频下载，我会提交视频链接或者文章链接，经由绯月云端任务指派给本地pc，绯月需要去接取任务后自动下载，

> 打通这个任务流

> 登记内容极简化，一个名称可空，url必填，然后目标默认选任一点电脑。

## 对象和基线

- `WebCharacter` 基线 `2dd35c9` 加本次工作区改动。沿用《X 视频下载需求》的 R15 和已发布的桌面视频、文章队列。
- 来源工作区的网页脚本和样式落后于实际主站。核对主站两份文件的 Git blob 与 `118c90e` 一致，基于这两份文件补入口。桌面端沿用电脑轮询和任务回执。服务端只需插入 `pc.x.download` 的模板记录，沿用原任务 API 和原表结构。
- 设计依据包括本项目 `X_VIDEO_DOWNLOAD_DESIGN.md`、`TASK_SUBMISSION.md`、`FORMAL_WORK_QUEUE.md`、主站 `G:/cloudflare/myapp/docs/design/development.md` 以及 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`。沿用主站外壳，先在来源项目验证，改过的入口须点击回归。全局及来源项目未找到单独的开发设计备忘录。

## 实现和验收

| 原始要求 | 实现和检查 |
| --- | --- |
| 绯月云端任务页面新增「X视频下载」 | 「单条任务」区打开专用表单，沿用模板、设备与提交号 API |
| 名称可空、URL 必填、默认任一电脑 | 页面只展示三项，名称留空和手动指定电脑均在浏览器中提交并回读 |
| 视频链接或文章链接自动下载 | `/status/` 交给视频下载，`/article/` 交给文章归档，相同帖子 URL 的内容类型由链接路径决定。文章沿用本机登录态、命名和默认回复数量 |
| 自动领取并在本地执行 | 共用轮询周期和设备门禁。任务回传本地登记结果，进度、成品和故障进入现有 X 下载管理。新版本引擎可用时，云端下发的下载用当前版本开始 |
| 提交或回执重试 | 浏览器沿用原提交号，本地按云端任务号原子保存登记回执。已完成后重放可返回原回执 |

## 验证命令和结果

以下 Node 命令在 `personal-digital-companion` 下执行。

- `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs`。输出 `tests 37 / pass 37 / fail 0`。内存任务库实际创建任务、轮询领取并回传。下载阶段用模拟 yt-dlp、文章抓取和临时目录，两份成品及提醒均落地。引擎或文章登录态缺失时产生本地失败记录。重启核心并重放同一编号时复用已落盘回执。
- `node tools/build-desktop.mjs`。输出「已从Git正式资源构建」。`node tools/test-desktop-shell.mjs` 输出 7 条 PASS。 `node --check web/chains.js` 和 `git diff --check` 退出码 0。
- 仓库根目录执行 `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-ui-check.mjs`。使用主站外壳、实际网页资源及本地隔离任务 API，1100 与 360 像素下各测雅致、赛博。四组均只有三项、URL 必填、默认任一电脑、无横向溢出。提交后前三条保留默认派发，第四条保存指定电脑与名称。
- `node --test agent/tests/server-image-task.test.mjs` 出现 3 项失败。取 `2dd35c9` 的隔离副本重跑同样为 3 项，失败断言均为 `0 !== 1`。此前回归不涉及本次功能。
- 未使用正式账号、正式机器任务库、真实 X 链接或实际生产 Worker。生产网页需要用户截图确认。浏览器巡检脚本保留于忽略的 `work/` 中供本机复跑。

## 发现和修正

| ID | 级别 | 证据与影响 | 修正及验证 |
| --- | --- | --- | --- |
| XCD-01 | 中 | 首次赛博主题 360 像素巡检测到横向溢出 | 操作按钮窄屏换行，输入框可缩至容器宽度，四组浏览器实测通过 |
| XCD-02 | 中 | 通用任务的「已完成」容易被理解成文件已下载 | X 任务详情用「本地登记回执」，说明已入队、重复、已有文章或本机暂未启动，指向桌面 X 视频管理 |
| XCD-03 | 中 | 老来源脚本缺少已经上线的单条任务表单处理，直接套用会使新按钮失去提交路径 | 核对两份主站 Git blob，补回该基线并验证实际点击和请求 |
| XCD-04 | 低 | 生图测试三项在本次版本及原基线均失败 | 保留现有生图实现。两版隔离结果相同，待该功能单独复核 |

修正后复核入口、参数、领取、重放、浏览器窄屏及现有下载回归，来源项目范围内无未处理的本功能问题。本次改动限来源项目，生产配置、数据库和正式桌面实例均未变更。

## 接入准备

主站只需逐文件接入 `agent/host/chain-page.mjs` → `src/features/companion/vendor/chain-page.mjs`，以及 `web/chains.{js,css}` → `src/client/companion/`。数据库仅需将独立种子 `agent/seeds/tasklist-x-download.sql` 应用到现有任务库，执行前核对同类型旧值。正式桌面更新 `agent/tasks/pc-types.mjs`、`desktop/{shell,task-lifecycle,x-video}.mjs`，按既有流程用实际基线制作候选和受控重启。生产发布前确认花园清单及部署范围。
