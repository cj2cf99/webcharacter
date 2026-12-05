# X 插件一键提交接手复核

用户后续确认改为手动保存 Token、调用云端 REST API。下文逐轮记录保留当时设计，最新复核见末节。

2026-11-29 JST。结论为有条件通过。云端下载的本地回归通过，插件设计待用户确认，插件交互与真实 Access 登录验收待执行。状态为待用户确认。

## 对象与基线

- 来源仓库 `G:/selftool/WebCharacter`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加交接工作区。比较交接、用户原话、云端下载需求、插件需求、插件详细设计、实际路由和现有插件弹窗。
- 本次决定原文为「保留插件一键提交，在插件内直接创建云端任务」。P1、P4 继续沿用用户已确定的提交端与下载端解耦，以及 X 登录 Cookie 本机交给绯月。

## 逐轮复核

| 轮次 | 发现、影响与修正 |
| --- | --- |
| 1 | P1（流程，低）原设计遇到登录拦截立即切走当前页，用户在弹窗中可能看不到提示。改为显式「打开主站登录」，后台标签页加载后按主站来源核对。P2（缺漏，低）原设计未写清建任务请求的目标及提交号字段，对照 `web/chains.js` 和 `TASK_SUBMISSION.md` 补齐。P3（最简，低）默认任一电脑不依赖设备列表，改为展开选择时按需读取。把用户选择写入需求第 7 条、P2 和验收。 |
| 2 | 对照最新决定及现有链路复查。提交仍发生在插件内，沿用三个接口及同源校验。采用本机夹具模拟登录跳转，实际 Access 行为交由用户验收。同一弹窗内回执不明时按原提交号及参数重试。未发现新的待修文档问题。 |

## 实际验证

- 在 `personal-digital-companion` 清空 AI 密钥环境变量后执行 `node --test --test-timeout=60000 --test-force-exit agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`。输出 `tests 71`、`pass 71`、`fail 0`。
- 从仓库根执行 `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-receipt-check.mjs`。沙盒内 Electron 无输出退出，经批准在沙盒外复跑成功。1100 / 360 像素及雅致 / 赛博四个组合均显示三字段、默认为 `all`、空 URL 被拒且无横向溢出。四次模拟提交及「已接取」回执通过，包含指定电脑和长名称显示。
- `node --test G:/selftool/extratools/x-cookie-helper/netscape.test.mjs` 输出 `pass 3`、`fail 0`。覆盖现有 Cookie 格式和缺项提示。
- `git diff --check` 通过，提示 `FORMAL_WORK_QUEUE.md` 的既有 CRLF 转换。三份工作区新增文档另做尾随空白检查。

## 改动与剩余事项

本次更新插件需求、设计、交接和本报告。没有修改功能代码，没有另建临时脚本。插件弹窗预览、扩展同源探针、真实 X 与 Access 验收、云端接入和 Windows 正式安装尚未执行。既有两项完整回归失败沿用交接记录，本轮未重跑完整回归。

## 最新需求复核

| 轮次 | 发现、证据与处理 |
| --- | --- |
| 1 | P4（需求偏离）先前主站登录态、后台标签页及目标下拉与用户最新决定冲突，改成扩展内手动保存 Token、直接请求 REST API、目标固定 `all`。P5（缺漏）`task-lifecycle.mjs` 目前按链接决定类型，帖子无法显式选文章。设计补可选 `kind`，无该参数仍走旧逻辑。P6（缺漏）`x-video.mjs` 会给自定义名称加时间，预填时间名可能再次加时间，设计补纯时间名去重。 |
| 2 | 对照三条新原话，复核用户只需开弹窗、选类型、确认，名称可改且设置一次后留存。读取 `cloud-connection.mjs`、API Worker 鉴权和任务创建代码，证实已有 Access 服务身份、REST 任务接口和目标 `all`，拟沿用并增加专用 Token 范围。核对 Cloudflare 服务 Token 和 Chrome 本地存储、跨源请求官方文档。无新文档问题，停止。 |

最新结论为有条件通过。需求及草案已逐项对齐，Token 专用权限、扩展请求头与来源校验、类型和名称兼容留待隔离原型与开发验证。实际 Token、Access 配置、任务模板、插件及桌面源码均未变更。运行 `git diff --check` 通过，工作区新增文档另作尾随空白检查。状态为待用户确认。
