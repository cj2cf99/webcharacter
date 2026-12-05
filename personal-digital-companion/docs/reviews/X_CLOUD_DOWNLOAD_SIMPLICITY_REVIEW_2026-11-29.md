# 绯月云端 X 视频下载最简化设计复核

日期为 2026-11-29 JST。结论为**有条件通过**。主链路符合单人自用的最简化设计，下载恢复和文章登记存在可合并的分支，已复现两处由重复规则引起的行为问题。状态为**待用户确认**。

## 对象、基线和依据

仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加当前工作区。范围为本次云端下载新增的网页表单、任务模板、列表、电脑领取、本机登记与自动续下。以用户原话「名称可空，url必填，目标默认任一电脑」、已确认的 R6、R8、R25、R26 和 `FRAMEWORK_PREFERENCES.md` 的单人设计原则为基线。复核方式为工作区 diff、调用路径检查、专项回归和隔离探针。 [需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) · [设计](../X_VIDEO_DOWNLOAD_DESIGN.md) · [最新自审报告](X_CLOUD_DOWNLOAD_SELF_REVIEW_2026-11-29.md)

网页沿用提交号和设备列表，云端复用已有任务表，桌面复用一套本机下载队列。已有自审删掉的 `cloudReceipts` 与 `cloudTaskId` 在当前实现已不存在，回执仍由现有执行器保存。落盘失败撤销、同链接防重复排队、手动暂停与自动续下的区分，分别保护云端回执、本机成品和用户已做的操作。多条 X 任务在同一轮领取的等待分支已有实际回归覆盖，解决的是同一用户连续提交时被推迟到后续轮询的问题。

## 发现与删减方向

| 编号与级别 | 证据与影响 | 最简改法 |
| --- | --- | --- |
| SIM-01 中 | `desktop/x-video.mjs:140–141,401–407` 在启动时先把恢复项改成可调度，再用独立异步流程查版本。面板读取快照会直接调用 `kick()`（`desktop/x-video-host.mjs:52`），探针复现版本检查还没结束，续下已经启动。页面读取与启动恢复都能推动同一任务，实际顺序依赖竞态。 | 启动检查期间保留退出暂停状态，检查结束后由恢复流程统一入现有队列。沿用现有状态和调度器。 |
| SIM-02 中 | `desktop/x-video.mjs:457–468,659–677,774` 已存 `autoName`，文章落盘仍依靠「帖子 + ID」占位字符串判断。探针明确提交名称「帖子 123」，成品仍改成文章标题，违反 R26。 | 新记录统一以 `autoName` 决定是否采用文章标题，只有缺该字段的旧记录沿用占位字符串规则。 |
| SIM-03 低 | 直接登记文章在 `desktop/x-video.mjs:435–447` 查已有任务和归档，视频转文章在第 659–677 行再次实现查归档、查队列和失败重试，连重试更新时间也单独维护。两处都服务同一份本地队列。当前已有归档和失败任务同时存在时，直接登记返回已有，转文章还会重启失败任务，规则已有分叉。该交叉情况由代码路径确认，未单独实测。 | 共用同帖归档与在途任务的判断和优先顺序。直接登记继续返回网页回执，转文章继续撤掉原视频项和发本机提醒。 |
| SIM-04 低 | `desktop/x-video.mjs:413–419` 在通用登记函数内部为云端回执裁字段，导致云端分支、同链接分支和已有文章分支都经过这一包装。实际只有 `desktop/task-lifecycle.mjs:82–84` 将结果送进云端任务执行器。 | 通用队列统一返回登记结果，在现有云端处理器的出口选择 `status`、`id`、`state`、`reason` 四个允许回传的字段。 |

## 验证与变更

- 在 `personal-digital-companion/` 清空测试进程的四个 AI 配置变量后执行 `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`。输出 `tests 74 / pass 74 / fail 0`。
- 从仓库根执行 `node work/x-download-simplicity-check.mjs`，输出「版本检查已开始但尚未结束，下载已启动」及「显式文章名称『帖子 123』被改为『抓取的原帖标题』」。探针使用模拟下载器、临时本地资料和固定时间，运行后清除了临时资料。脚本保留在忽略目录供复跑。
- `git diff --check` 通过。未操作正式版或线上任务库，真实 X 和生产跨端链路仍待实际验收。本轮写入复核报告和探针，功能代码未作调整。

## 简化处理与复验

按用户随后要求「简化」，在同一基线的工作区处理 SIM-01 至 SIM-04。原始复核记录保留在上文。

- SIM-01：退出暂停的云端任务在版本检查结束后统一入队。扩充恢复用例，在检查被刻意延迟时调用面板使用的调度入口，确认下载进程只在检查结束后启动。
- SIM-02：新任务以 `autoName` 决定成品名称，旧任务沿用占位名称规则。直接归档和视频转文章均测到手填「帖子 + ID」的名称保留。
- SIM-03：共用同帖查询与失败重试的状态复位。已有成品和失败的重抓记录并存时，两条路径都沿用已有成品，旧失败记录可在本地手动处理。
- SIM-04：云端处理器选取原有回执字段，队列返回通用登记结果。以实际任务接口检查重复归档只回传 `status`、`id`。

改动涉及 `desktop/x-video.mjs`、`desktop/task-lifecycle.mjs`、现有 `agent/tests/x-video.test.mjs`、开发与设计记录。复跑上文七个专项测试文件，输出 `tests 74 / pass 74 / fail 0`。运行 `node tools/build-desktop.mjs` 构建成功，`node tools/test-desktop-shell.mjs` 输出 7 条 PASS。在子项目通过 `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs` 分别运行 `tools/test-x-video-electron.mjs` 和 `tools/test-panel-titlebar-electron.mjs`，下载面板和标题栏均退出码 0。日志含无效输入夹具提示和既有 Electron 加密 API 弃用提示。新增回归已并入现有测试文件，之前的隔离脚本用于复现修正前行为。

简化后对照原始需求和 R6、R8、R25、R26 复核一轮，来源项目验证通过。真实 X 与正式版跨端仍待发布阶段验收，未部署。状态为待用户确认。
