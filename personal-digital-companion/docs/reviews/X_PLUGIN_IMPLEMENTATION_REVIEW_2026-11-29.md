# X 下载插件开发复核

2026-11-29 JST。结论为本地开发复核通过。状态为待用户确认发布安排。

## 范围与基线

- 用户确认 B 版后要求「开发」。逐项对照 [P1–P5](../X_PLUGIN_CLOUD_REQUIREMENTS.md) 和[详细设计](../X_PLUGIN_CLOUD_DESIGN.md)检查自动取链接、手选类型、可编辑的东京时间名、Token 本机保存、云端 REST、任一终端、既有本机下载和 Cookie 行为。
- 来源仓库为 HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加已有工作区。插件在现有 `G:/selftool/extratools/x-cookie-helper` 从 1.0.0 开发到 1.1.0，写入前核对旧文件 SHA-256，写入后六个文件逐一回读校验。API Worker 入口以实际来源 `src/index.js` 的 SHA-256 `3EECDE08830D788BD9B10AF94B9130891B195A14CE3E9AFFFDA6538603BE0A2D` 准备候选，保持现有存储绑定。

## 逐轮复核

| 轮次 | 发现、修正与验证 |
| --- | --- |
| 1 | XI-1（权限，重要）原通用 Access 服务凭证覆盖其它 API。Worker 候选按已认证的专用服务身份限制路由、任务和目标。扩展加明确调用标识，避免误填广权限 Token。XI-2（兼容）原任务模板不能传显式类型，且网页可能自动渲染该字段。加可选 `kind`、旧模板幂等更新、网页继续显示原三项，桌面旧任务按原路径分流。XI-3（命名）插件预填时间会被再次加时间。直接保留显式纯时间名，自定义名称和旧任务沿用既有规则。通过 Worker、桌面及旧网页验证。 |
| 2 | XI-4（凭证界面，低）实际 Chrome 测试发现保存后密码框等到 `close` 事件才清空。改为保存完成后立即清空，取消仍由关闭处理清空。真 Chrome 复跑通过。离线夹具调整了作者必填和 SQLite 行对象断言，与生产代码无关。 |
| 3 | 复查实际插件文件、权限边界、重复发送、Cookie 路径、多视频、旧页面以及改动范围。下列命令通过，无待修代码问题。 |

## 实测

- `node work/x-plugin-dev/chrome-check.mjs G:/selftool/extratools/x-cookie-helper`。真实隔离 Chrome `158.0.8127.88` 加载现有目录，点击插件按钮读取隔离 X 帖子标签页，确认 B 版同排、时间名、保存和重开复用。请求由本地夹具接管，任务请求无 Cookie，故意丢失首次创建回执后原参数和提交号重试，SQLite 只有一行。
- `node work/x-plugin-dev/api-check.mjs`。输出 `PASS 新旧种子、专用身份及现有身份隔离、范围限制、链接与 JST、回执重试单条任务`。覆盖越权查询和不同任务类型、指定电脑、视频选专用文章、Cookie 额外参数的拒绝。入口与宿主补丁在目标文件副本执行 `git apply --check` 通过。
- 在 `personal-digital-companion` 清空 AI 密钥变量后，运行 `node --test --test-timeout=60000 --test-force-exit --test-reporter=dot agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`，72 项通过。新增用例同帖分别归档正文和保存三段视频，预填时间名只出现一次。
- 同目录运行 `node tools/build-desktop.mjs` 和 `node tools/test-desktop-shell.mjs`。构建成功，桌面壳输出七条 `PASS`。`node --test G:/selftool/extratools/x-cookie-helper/netscape.test.mjs` 输出 `pass 3`。
- 仓库根运行 `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-receipt-check.mjs`。窗口 1100 / 360 像素及雅致 / 赛博四组继续显示原三项。实际提交四条模拟任务并回读状态和名称，全部通过。

## 改动与遗留

插件六文件写入源码目录。来源项目修改 Worker 宿主、专用 Token 模块、种子、桌面任务入口、命名、网页字段及专项测试。隔离 Worker 候选和测试夹具位于忽略目录 `work/x-plugin-dev/`，浏览器使用独立临时资料并退出。根目录未跟踪 `=` 和其它并行工作保持原样。

云端 Worker、任务模板、实际 Token 和正式绯月尚未更新。实际 Access、真实多视频帖、另一台终端和正式版领取待验收。未执行生产探针、部署或 Git 同步。
