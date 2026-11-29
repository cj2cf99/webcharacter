# X 视频模式失败保留复核

2026-11-29 JST。结论为开发复核通过，状态为待用户确认。真实 X 帖子和正式桌面验收留在发布阶段。

## 对象与基线

用户要求「视频必须分析出视频，否则就应该卡住或者提醒我」。依据[更新后的 R26](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md)及[插件 P5](../X_PLUGIN_CLOUD_REQUIREMENTS.md)，复核视频格式选择、失败提醒、重试、旧网页任务与显式文章任务。来源仓库 HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加未提交工作区。

## 逐轮复核

| 轮次 | 发现与处理 | 验证 |
| --- | --- | --- |
| 1 | XV-1（需求偏离，重要）。云端识别失败后曾自动改成文章。移除转换，复用现有失败提醒和重试。XV-2（边界，重要）。本机 yt-dlp 离线实测初版无 FFmpeg 格式表达式 `b/bv*` 会接受纯音频。改用各分支都要求有视频流的格式选择。 | 测试四种下载引擎报错，新旧视频任务保留原类型。源库和界面文章任务沿用原入口。真实引擎六个格式场景通过。[yt-dlp 格式选择](https://github.com/yt-dlp/yt-dlp#format-selection) |
| 2 | 复查视频模式、显式文章、网页 URL 路由、Cookie 及引用限制，无新增代码缺漏或偏离。去掉原转换专用的队列命名状态，保留插件预填时间名称去重。 | 73 项专项、桌面构建、桌面壳七项通过。旧任务记录按已保存的类型处理。未执行正式安装。 |

## 实际验证

- `node work/x-download-video-only-check.mjs` 使用真实本机 yt-dlp `2026.11.23` 和离线合成媒体描述。两个选择器各验证纯音频拒绝、纯视频接受、有音有画时按 FFmpeg 能力选择。返回六行成功结果，临时媒体描述已清理。没有下载或访问真实 X 媒体。
- 在 `personal-digital-companion` 清空 AI 密钥变量后执行 `node --test --test-timeout=60000 --test-force-exit --test-reporter=dot agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`。73 项通过。新增回归断言四种失败都提示并保留视频；导入模拟 Cookie 后重试同一任务，离线保存两段视频，文章处理器未调用。
- 同目录执行 `node tools/build-desktop.mjs` 和 `node tools/test-desktop-shell.mjs`，构建成功、七条 `PASS`。`git diff --check` 通过，既有文件有行尾转换提示。

本次修改开发源码、回归用例及相关文档。真实 Access、真实 X 样本与正式安装验收尚待执行。未提交或推送。
