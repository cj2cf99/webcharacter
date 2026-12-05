# 绯月云端 X 视频下载简化后重审

日期为 2026-11-29 JST。结论为**不通过**。四处简化已落实，新增隔离探针仍复现两处与 R26 不一致的行为。状态为**待用户确认**。

## 审核对象、基线与方式

对象为当前工作区的「X视频下载」三字段表单、云端领取与回执、本地启动恢复、同帖去重、视频转文章及文章命名。仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD 为 `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。受审的 `desktop/x-video.mjs` SHA-256 为 `afcb21645315bb4f462e5442436af4907ad91cbfc89607a76036e42fa64b83ca`。

对照用户原话「打通这个任务流」「名称可空，url必填，目标默认选任一点电脑」及后续已确认的 R6、R8、R25、R26。复查单人使用的最简原则、简化前四项发现、当前代码，复跑专项、隔离探针和 Electron 页面。 [需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) · [简化记录](X_CLOUD_DOWNLOAD_SIMPLICITY_REVIEW_2026-11-29.md#简化处理与复验)

## 已验证的简化

- 启动时因退出而暂停的云端任务等版本检查后统一入队，管理面板读取快照不会提前启动；手动暂停保持暂停。
- 直接登记文章、视频转文章共用同帖规则；已有成品与失败重抓项同时存在时，两条路径都优先沿用成品。新建任务以填写状态决定名称，形似占位的手填名称也保留。
- 云端回执由现有处理器裁字段，表单仍为三项。默认任一电脑、指定电脑、列表名称和「已接取」回执均经隔离 Electron 验证。

## 发现

| 编号与级别 | 问题、证据与影响 | 修正方向 |
| --- | --- | --- |
| PR-01 中 | `desktop/x-video.mjs:652–660` 的 `run.skipped` 可以先于实际失败触发文章归档。用模拟下载器同时输出过滤跳过、HTTP 503 和非零退出码，原任务最终生成文章成品。一个条目被过滤无法证明其余下载正常。该分支与 R26「网络错误保持失败」不一致。真实 X 上此组合的触发频度未实测。 | 过滤跳过仅在正常退出且无成品时作为分流依据。非零退出按已有的明确无视频报错处理，其他错误保留原失败。 |
| PR-02 中 | `desktop/x-video.mjs:664–669` 复用失败文章时只调用 `requeue(other)`。模拟本机已有同帖失败项「上一回名称」，云端再次提交视频链接并填写「本次云端名称」，转文章重试后成品仍用旧名称。直接登记文章则会应用本次名称。R26 的手填名称规则仍有分叉。 | 自动重试失败归档时复用登记路径的名称更新规则；已有成品和尚未失败的归档任务继续沿用同帖处理。 |

## 命令与结果

- 在 `personal-digital-companion/` 内清空测试进程 AI 配置变量，运行 `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`。输出 `tests 74 / pass 74 / fail 0`。
- 仓库根运行 `node work/x-download-post-simplification-check.mjs`，两项均复现。输出「过滤跳过与网络失败同时出现：原视频失败转成了文章成品」及「成品仍名为『上一回名称』」。
- 仓库根移除 `ELECTRON_RUN_AS_NODE`，运行 `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-receipt-check.mjs`。两主题、两宽度、三项表单、四条提交记录、四种回执、链内回执与长名称均通过，横向溢出为 false。
- `git diff --check` 通过。未运行完整测试集，未操作真实 X、生产 Worker 或正式桌面版。

## 本轮变更与清理

新增本报告及忽略目录中的隔离探针，探针产生的合成资料已清理，脚本保留供复跑。功能代码未改动。真实 X、登录态文章与正式版跨端仍待验收。

## 处理与复验

随后按用户要求「处理」修复 PR-01、PR-02。本节记录修复结果，上文保留重审时的证据。

| 编号 | 修复 | 实测结果 |
| --- | --- | --- |
| PR-01 | 下载器正常退出且无成品时才采用过滤跳过信号。非零退出按明确无视频报错决定是否归档，其他失败保留原错误。 | 模拟过滤跳过加 HTTP 503 和非零退出，任务仍为视频失败并显示 503，文章抓取 0 次。明确无视频、正常过滤退出仍通过分流回归。 |
| PR-02 | 直接重试与视频转文章共用 `requeue` 的可选名称更新。只在本次给了名称时更新成品名。 | 复用同一失败归档编号时，填写新名称就保存新名称，留空则沿用旧名称。 |

- 清空测试进程 AI 配置变量后，复跑上文七个专项文件，输出 `tests 75 / pass 75 / fail 0`。
- 子项目运行 `node tools/build-desktop.mjs` 构建成功，`node tools/test-desktop-shell.mjs` 输出 7 条 PASS。
- 子项目运行 `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-x-video-electron.mjs`，退出码 0。登记小窗、并行队列、归档、提醒、更新门禁及窄屏回归通过，日志含预期的无效 Cookie 夹具提示和已有的 Electron 加密 API 弃用提示。
- `node --check desktop/x-video.mjs` 与 `git diff --check` 通过。旧探针记录的是修复前行为，新回归已并入 `agent/tests/x-video.test.mjs`。

修复后对照已确认 R26 进行一轮复核，来源项目验证通过。改动限 `desktop/x-video.mjs`、`agent/tests/x-video.test.mjs` 和开发记录。真实 X 链接与正式版跨端链路仍待验收，未部署。状态为待用户确认。
