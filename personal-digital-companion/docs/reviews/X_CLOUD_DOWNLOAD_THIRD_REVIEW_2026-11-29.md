# 绯月云端 X 视频下载第三轮复审

日期为 2026-11-29 JST。结论为**不通过**。无视频长帖含外链时可跳过原帖文章归档，影响已确认的 R26。状态为**待用户确认**。

## 对象、范围和基线

审查对象为第二轮修复后的网页登记、任务种子、电脑领取、视频转文章、回执与更新提醒。仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。复审时 `desktop/x-video.mjs` SHA-256 为 `28935268f399ea6df5f97c152517d9d7f7e3c0035af415626d0c7561ac98beef`，与第二轮报告指纹一致。

按用户原话核对入口叫「X视频下载」、名称可空、URL 必填、默认任一电脑，以及自动领取与下载。按后续决定核对「遇到新版照常下载并提醒」和「无视频时转文章」。采用代码对照、官方上游源码核对、隔离 Node 探针及 Electron 点击回归。 [原始需求及 R6、R25、R26](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) · [第二轮报告](X_CLOUD_DOWNLOAD_SECOND_REVIEW_2026-11-29.md)

## 发现

| 编号与级别 | 问题、证据与影响 | 修正方向 |
| --- | --- | --- |
| TR-01 高 | `desktop/x-video.mjs:632–641` 仅在 yt-dlp 输出「No video could be found」时转文章。yt-dlp 的 X 提取器在没有视频条目、但有展开后的外链时，会把该外链交给其他提取器。隔离探针模拟其外链不受支持，结果为原帖文章抓取 0 次、任务失败。有些外链会转入其他提取器，流程可能处理外站内容而没有保存原帖。用户提交带外链的正文时，R26 无法可靠兑现。 | 明确区分原帖的 X 视频与帖子转出的普通链接。确认原帖无视频后归档原帖，继续保留登录失败、风控和网络错误的原状态。将含普通外链的无视频帖加入回归。 |
| TR-02 中 | `desktop/x-video.mjs:646–653` 用时间格式正则识别自动命名。显式填写 `2026-11-29_110000` 后模拟转文章，成品被改名为「原帖标题」。用户填写的合法名称没有保留。 | 在登记时保存名称是否由用户填写，从该信息决定是否取文章标题。 |
| TR-03 低 | `desktop/x-video.mjs:474–475` 提醒正文含本机旧版本。真实提醒库 `desktop/reminder-checks.mjs:139–150` 根据标题和正文判重。模拟发现新版、读过提醒、本机版本升至一个中间版本、重查仍发现同一新版后，得到 2 条同目标记录，其中 1 条重新未读，违反 R6 的「同一新版本写一次」。同一机上从未改变当前版本的常用路径可以去重。 | 让该提醒按新版目标稳定去重，使用不随本机版本变化的通知正文即可复用现有库行为。 |
| TR-04 低 | `desktop/x-video.mjs:135–136` 没有归并旧 `confirm` 状态，而队列的继续只接受暂停和失败（第 907 行）。隔离注入旧状态后，继续无效，再次从云端提交回 `duplicate / confirm`。此风险只适用于存有旧待确认状态的资料或测试实例，未核实正式资料存在该状态。 | 若需兼容旧资料，启动时将旧待确认项迁为可手动继续的暂停项。 |

TR-01 的上游证据来自 X 提取器处理空媒体列表及展开链接的分支。本轮复现的是绯月对模拟 yt-dlp 退出结果的反应，真实 X 帖子和正式安装版的具体引擎版本仍需验收。 [yt-dlp X 提取器源码](https://github.com/yt-dlp/yt-dlp/blob/master/yt_dlp/extractor/twitter.py#L1322-L1328)

## 实测命令与结果

在 `personal-digital-companion/` 运行 Node 测试和桌面壳测试前，对测试进程清空 `bandao_api_key`、`gemini_aoxing_API_KEY`、`DEEPSEEK_API_KEY`、`FEIYUE_AGY_PATH`。

| 命令 | 输出与验收 |
| --- | --- |
| `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs` | `tests 42 / pass 42 / fail 0`。包括第二轮说明的 3 项生图环境复验。 |
| `node tools/build-desktop.mjs` 与 `node tools/test-desktop-shell.mjs` | 「已从Git正式资源构建」，桌面壳输出 7 条 PASS。 |
| 仓库根运行 `node work/x-download-third-review-check.mjs` | 四项探针复现。「原帖文章抓取 0 次，任务状态 failed」「成品名称 原帖标题」「提醒记录 2，重新未读 1」「手动继续无效，云端同链接仍回 duplicate / confirm」。 |
| 仓库根用 `tools/run-electron-check.mjs` 运行 `work/x-download-receipt-check.mjs` | 雅致、赛博各 1100 和 360 像素通过。仅三项字段、默认任一电脑、URL 必填。数据库回读覆盖默认及指定设备，四类回执均显示「已接取」，无横向溢出。 |
| 仓库根用 `tools/run-electron-check.mjs` 运行 `personal-digital-companion/tools/test-x-video-electron.mjs` | 退出码 0。登记小窗、3 路队列、缩略图、归档、提醒、Cookie、更新门禁和 360 宽通过。日志包含预期的无效 Cookie 校验错误及 Electron 加密 API 弃用提示。 |
| `git diff --check` | 退出码 0。 |

Electron 命令通过 `personal-digital-companion/desktop/node_modules/electron/cli.js` 运行，入口完整路径为 `personal-digital-companion/tools/run-electron-check.mjs`，启动前移除进程变量 `ELECTRON_RUN_AS_NODE`。本轮未跑完整测试集或 AGY CLI，也未操作生产 Worker、受 Access 保护的站点或正式桌面实例。

## 改动与剩余验证

本轮只写入复审报告与忽略目录中的隔离探针。探针生成的临时资料已清理，保留脚本供复跑。未改功能代码、未提交或部署。第二轮遗留的重启后手动继续及轮询间隔符合现行规则。真实 X 视频、真实登录态长文、生产 Worker 与正式版跨端链路待后续授权验收。
