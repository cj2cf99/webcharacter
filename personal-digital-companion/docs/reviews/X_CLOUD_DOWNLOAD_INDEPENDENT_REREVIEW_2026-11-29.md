# 绯月云端 X 视频下载 · 独立重审

日期 2026-11-29 JST。结论：**不通过**。[修复后重审](X_CLOUD_DOWNLOAD_FIX_RECHECK_2026-11-29.md)的 FR-01 属实；另发现一处违反已确认 R8、一处回执与实际状态相反。状态：**待用户确认**。

## 对象、基线与方式

- 仓库 `G:\selftool\WebCharacter`，分支 `codex/workspace-checkpoint-20261120`，HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。受审 `desktop/x-video.mjs` SHA-256 前 16 位 `5ba02587576f8c7f`，与修复后重审一致。
- 范围：自审之后的简化（SIM-01～04）和修复（PR-01、PR-02）引起的行为，及其与 R6、R8、R25、R26 的对照。网页文件自上次自审后未变。
- 方式：读代码与测试、原探针复跑、独立隔离探针（模拟下载器和临时资料）、专项与完整回归、隔离 Electron。未改功能代码。
- 依据：[需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md)、[设计](../X_VIDEO_DOWNLOAD_DESIGN.md)。

## 发现

| 编号与级别 | 问题与证据 | 影响 | 建议 | 来源 |
| --- | --- | --- | --- | --- |
| FR-01 中 | `x-video.mjs:668` 用视频任务的 `autoName===false` 判断「本次填了名称」。失败视频曾填名、本次留空重试时，旧视频名覆盖失败文章名。原探针输出：成品名「旧视频名」 | 违反「填写则更新，留空则保留旧名」 | 每次云端登记视频时单独记录本次名称（可为空），转文章重试只传它。视频任务自身的 `autoName` 保持现义：无旧文章时仍沿用视频任务名（探针 C，符合预期） | PR-02 修复 |
| RR-01 中 | 同帖有失败的**界面**文章任务时，云端视频转文章撤掉云端任务并重试它，`other.source` 仍为 `ui`（第 668 行只调 `requeue`）。探针 A：重启后停在 `paused/exit` | 云端请求重启后不续下，违反 R8；网页仍是「已接取」。直接登记重试会改记为 `cloud`（第 467 行、探针 D），两条路径不一致 | `retryAsArticle` 重试时同样把来源记为 `cloud` | 自审第 1 轮引入的归档重试，加入续下后自审漏查 |
| RR-02 低 | 启动版本检查期间，待续下任务仍是 `paused`。此时同链接再下发，回执 `duplicate / paused`（第 442 行）。探针 B：随后任务实际 `running` | 网页提示「暂停中，请点继续」，与事实相反；回执不会再更新 | 对 `resumesOnStartup` 的任务回执 `queued` 状态 | SIM-01 修复 |
| RR-03 低 | SIM-03 起「已有成品且有失败重抓项」时沿用成品、不重试。设计已写明，需求 R26 仍只写「失败过的归档任务改为重试」 | 需求与实现、设计不一致；该优先顺序属代理解释，尚无用户确认 | 在 R26 补「已有成品时优先沿用」，或按用户意见调整 | SIM-03 |

## 复验结果

| 项 | 结果 |
| --- | --- |
| PR-01（过滤跳过加网络错误保持失败） | 代码按「非零退出只认明确无视频报错」分流，对应用例通过 |
| PR-02（填写名称时更新） | 对应用例通过；组合场景见 FR-01 |
| SIM-01、02、04 | 对应用例通过；SIM-01 附带 RR-02 |

## 命令与结果

均清空 `bandao_api_key`、`gemini_aoxing_API_KEY`、`DEEPSEEK_API_KEY`、`FEIYUE_AGY_PATH`。

| 命令 | 结果 |
| --- | --- |
| `node work/x-download-retry-name-review.mjs` | 「旧文章名『旧文章名』；失败视频名『旧视频名』；本次留空；文章成品名『旧视频名』」 |
| `node work/x-download-independent-rereview.mjs` | 「A … source=ui；重启后 paused/exit」「B 回执 status=duplicate state=paused；随后任务实际 running」「C 无旧文章时成品名 旧视频名」「D 直接重试后 source=cloud」 |
| 七个专项测试文件（`x-video`、`x-article`、`task-workspace`、`server-image-task`、`task-lifecycle`、`pending-poller`、`desktop-chain`） | 75 通过，0 失败 |
| `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs` | 694 项：688 通过、3 跳过、3 失败 |
| 3 项失败 | `agy-standby`、`ai-workflow` 与此前相同（改动前代码同样失败）。`balanced-local-model`「后台日记跳过 GPU 采样」本次新见，报错「辅助模型等待可用内存」，单独复跑 3 次均 6/6 通过，判断受本机当时可用内存影响，相关文件未改 |
| `tools/build-desktop.mjs`、`tools/test-desktop-shell.mjs` | 构建成功，7 条 PASS |
| Electron `test-x-video-electron.mjs`、`work/x-download-receipt-check.mjs` | 通过 |
| `node --check web/chains.js`、`git diff --check` | 通过 |

## 未验证项

真实 X 帖子、登录态长文、生产 Worker、主站页面、正式版跨端链路。多段视频帖全部条目失败且最后一条恰为「无视频格式」时可能仍转文章，仅为代码路径推断，未实测。

## 改动与清理

新增本报告和忽略目录探针 `work/x-download-independent-rereview.mjs`；功能代码、需求和设计未改。探针合成资料随运行清理；测试日志与探针原件在会话临时目录。未提交、未部署。
