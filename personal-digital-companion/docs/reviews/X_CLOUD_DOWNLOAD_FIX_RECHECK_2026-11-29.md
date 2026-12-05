# 绯月云端 X 视频下载修复后重审

日期为 2026-11-29 JST。结论为**有条件通过**。上一轮的原始复现均已覆盖，另发现同帖的旧视频任务与旧文章任务都失败时，留空重试会误用旧视频名称。状态为**待用户确认**。

## 对象、基线和方式

仓库为 `G:\selftool\WebCharacter`，分支为 `codex/workspace-checkpoint-20261120`，HEAD 为 `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。`desktop/x-video.mjs` 的 SHA-256 为 `5ba02587576f8c7fab14df46cb9783b07505f560076b852a87edec45b3b103ea`。本轮聚焦用户要求处理的 PR-01、PR-02 及其组合场景。依据为原始三字段表单要求、R26 的手填名称与错误分流，以及上轮处理时明确的「填写则更新，留空则保留旧名」。采用代码对照、专项回归和隔离探针。 [需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) · [上一轮处理记录](X_CLOUD_DOWNLOAD_POST_SIMPLIFICATION_REVIEW_2026-11-29.md#处理与复验)

## 复验与发现

| 编号与级别 | 结果、证据及影响 | 处理方向 |
| --- | --- | --- |
| PR-01 | 已验证。过滤跳过与 HTTP 503、非零退出同时出现时，保留原视频失败和 503，文章抓取次数为 0。正常过滤退出与明确无视频报错仍可走文章归档。 | 现有失败优先逻辑满足原发现。 |
| PR-02 | 已验证。已有失败文章而视频是新登记时，填写新名称则保留新名称，留空则沿用旧文章名。 | 继续沿用单一重试入口。 |
| FR-01 中 | `desktop/x-video.mjs:466,668`。同帖同时有失败文章和失败视频时，云端再次提交并留空，复用旧视频任务会保留早先的 `autoName:false` 及旧视频名。之后转文章时，旧视频名被当作本次输入覆盖旧文章名。隔离探针实际将「旧文章名」保存成「旧视频名」。现有回归中视频部分为新登记，未覆盖此前视频也失败过的组合。 | 让云端重新登记失败视频时，依据本次名称判断转文章时是否覆盖旧文章名。优先复用已有命名标记和重试入口。 |

## 命令、结果和改动

- 在 `personal-digital-companion/` 清空测试进程 AI 配置变量，运行 `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`。输出 `tests 75 / pass 75 / fail 0`。
- 从仓库根运行 `node work/x-download-retry-name-review.mjs`。原样输出「旧文章名『旧文章名』；失败视频名『旧视频名』；本次留空；文章成品名『旧视频名』」（探针输出使用直角引号 `「」`）。
- `git diff --check` 通过。页面层本轮无变更，引用上一轮 Electron 巡检结果。本轮未测试真实 X 或正式版跨端。

本轮新增报告及忽略目录的隔离探针，未修改功能代码。探针合成资料已清理，脚本保留供复跑。真实 X 链接及正式版部署后验收仍待办理。
