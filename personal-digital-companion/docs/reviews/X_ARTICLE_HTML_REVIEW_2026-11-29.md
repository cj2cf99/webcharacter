# 绯月 X 文章 HTML 阅读版开发复核

日期为 2026-11-29 JST。结论为**来源项目隔离验证通过**。真实 X 样本和正式版更新待验收。状态为**待用户确认**。

基线为 WebCharacter HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加已有工作区改动。此次范围涵盖文章抓取、Markdown 与 HTML 落盘、打开入口和旧归档兼容。对照用户原话、R21、R23、R27、全局 `FRAMEWORK_PREFERENCES.md` 及既有设计中的最简化、离线和归档约定。复核方式为代码对照、Node 测试、隔离 Chromium 实际打开本地文件和截图。 [用户原话及需求](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) · [设计](../X_VIDEO_DOWNLOAD_DESIGN.md)

| 编号与级别 | 证据、影响和修正 |
| --- | --- |
| XA-01 中 | 旧抓取器把长文正文转换为 `innerText`，封面及正文内图走单独遍历；旧 Markdown 输出把配图集中放在正文之后。改抓取正文节点和本地媒体关联，HTML 还原夹具中的图片顺序、标题、粗体和列表。 |
| XA-02 中 | 旧正文图片选择器覆盖整页长文包装器及普通贴的图片节点，独立正文容器中的普通图片与延迟加载地址可漏掉。新增正文容器图片遍历，隔离夹具用 `data-src` 分别验证封面和内联图片。 |
| XA-03 低 | 新增阅读版可能使旧目录打开失败或被计为多一个媒体。优先打开 HTML、缺 HTML 时回退 Markdown；目录同步把 HTML 排除在媒体计数之外。 |

## 实测

- 子项目执行 `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs`，输出 `tests 65 / pass 65 / fail 0`。验证 Markdown 文字、原图、媒体失败提示、视频控件、旧文件打开及归档兼容。
- `node tools/build-desktop.mjs` 输出「已从Git正式资源构建」，`git diff --check` 通过。
- 子项目使用 `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs` 分别运行 `tools/test-x-video-electron.mjs` 与 `tools/test-panel-titlebar-electron.mjs`。退出码均为 0。阅读版从本地成功加载 JPEG，核对正文节点顺序、浅色宽窗与 360 像素深色窄窗，归档目录中同时存在 HTML、Markdown 和原图。截图位于 `output/x-video-qa/article-reading-light.png` 和 `article-reading-narrow-dark.png`。实际播放器解码与 X 在线抓取未验收。

改动涉及文章抓取与输出、本地打开及目录同步、现有测试和相关文档。在忽略的 `output/` 留存合成样例截图，未写生产目录或改动用户已有文章。旧文章生成新版需走既有「更新重抓」。本轮开发复核未发现其他需调整的项目。

## 成品地址复制

同日按用户追加的 R28 增加成品卡按钮。使用相同 Git 基线加工作区改动，对照「给其他 AI 指明参考位置」复核。文章复制现有的 `article.md` 路径，视频按段号复制存在的文件，所有地址为绝对路径。沿用记录 ID 和现有主框架 IPC 检查，复制后用现有提示条反馈。

- 子项目执行 `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs`，输出 `tests 40 / pass 40 / fail 0`。覆盖视频部分缺失、全部缺失、已归档、文章目录手动改名及拒绝非面板主框架。
- 子项目 `node tools/build-desktop.mjs` 成功。以 `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs` 分别运行 `tools/test-x-video-electron.mjs` 和 `tools/test-panel-titlebar-electron.mjs`，退出码均为 0。实际点击三段视频和文章的「复制地址」，在隔离剪贴板替身中核对内容、文件存在与顺序。360 像素窄窗截图中的按钮可见。
- `git diff --check` 退出码 0。按原需求、当前界面设计及最简化规则复核一轮，未发现遗留问题。只调整开发工作区和隔离测试，正式版待更新。状态为待用户确认。
