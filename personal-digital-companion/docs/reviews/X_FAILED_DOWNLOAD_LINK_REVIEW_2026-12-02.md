# X 下载失败任务的链接复制复核

2026-12-02 JST。开发版复核通过，状态为「待用户确认」。

## 对象、基线与依据

用户原话为“下载失败的内容我需要能获取下载连接”。截图指向管理窗「队列与进度」中的三条失败记录。首次只读核对正式版队列时，三条记录均有完整的 X 原帖 URL。该字段也是下载器的输入。本次按此含义实现，这些记录没有保存 MP4 直链。[原始需求与 R29](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md) · [交互设计](../X_VIDEO_DOWNLOAD_DESIGN.md)

基线为 `codex/workspace-checkpoint-20261120` 的 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。审核对象为 `desktop/x-video-host.mjs`、`desktop/x-video-ui.mjs`、`desktop/x-video.css` 及对应测试。遵循项目 `AGENTS.md`、`docs/DESKTOP_UI_GUIDE.md` 和全局 `FRAMEWORK_PREFERENCES.md` 的单人使用与紧凑布局约定。

## 发现与处理

| 编号与级别 | 证据与影响 | 建议及落实 | 验证 |
| --- | --- | --- | --- |
| 1 · 中 | 失败任务已保存完整地址，原界面将帖子缩为作者和末六位，只有重试和取消可用，用户无法取回原地址。 | 在失败行提供「复制链接」。宿主通过已有任务通道按编号读取保存的 `url` 并写入剪贴板。 | 在同一队列逐条点击新失败的视频和从磁盘恢复的旧失败文章，剪贴板分别与各自完整 URL 一致。下载启动次数和两条任务的失败状态均保持原值。 |
| 2 · 低 | 360 宽的巡检截图起初只拍到队列顶部。滚到失败项后，公共提示也可能在视口上方。 | 窄窗巡检滚到失败行后截图，复制成功时在所点按钮上短暂显示「复制成功」。 | 浅色、深色截图均可看到失败行的完整操作组，页面无横向溢出。Electron 点击断言核对了行内反馈和公共提示。 |

第一轮核对了取值、任务状态、需求范围和窄窗体验，修正了第 2 项。第二轮复查两项，另核对已移除任务报错且保留剪贴板，以及窗口主框架以外的调用被拒绝。本次开发范围内无遗留问题。

## 实测命令与结果

工作目录为 `personal-digital-companion`。Electron 命令均先在测试进程中执行 `$env:ELECTRON_RUN_AS_NODE=$null`。

| 命令 | 输出摘要 |
| --- | --- |
| `node tools/build-desktop.mjs` | `已从Git正式资源构建`，退出码 0。另以 `Get-FileHash -Algorithm SHA256` 核对构建目录的 `x-video-ui.mjs` 和 `x-video.css`，分别与源文件一致。 |
| `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs` | `tests 43`、`pass 43`、`fail 0`、`skipped 0`。 |
| `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-x-video-electron.mjs` | `PASS：登记小窗、3 路队列、分页缩略图、归档、提醒播放卡片、Cookie、更新门禁、浅深色与 360 宽。` 使用真实页面及 IPC，测试剪贴板保存写入值，下载进程使用替身。无效 Cookie 用例产生预期错误，Electron 另输出既有 `safeStorage` 弃用提示。 |
| `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-menu-first-show-electron.mjs xmanage tray normal` | `PASS xmanage tray normal { created: 1, loads: 1, shows: 1 }`。隔离版从托盘自绘菜单首击进入管理窗。 |
| `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs` | `PASS：八个面板通过深浅色、原生标题栏和热加载检查`。 |
| `node desktop/node_modules/electron/cli.js tools/capture-menu-panels-electron.mjs` 和同一命令加 `--dark` | 两次均输出 `截图已写入`，退出码均为 0。X 失败行另查看了专用巡检的宽窗和窄窗截图。 |

## 改动、清理与验收边界

实现沿用队列现有字段，测试使用合成任务。构建和截图保留在已忽略的 `output/`，Electron 临时资料由巡检脚本写入系统临时目录。正式版通过目录联接读取桌宠资料，巡检显式传入独立资料目录。正式队列仅作只读核对，开发复核收尾时待处理任务为 0。报告省略实际任务链接。

2026-12-02 17:23 JST 按用户“部署，不需要登记”完成正式安装。重启后从实装目录加载管理窗，以独立队列和测试剪贴板再次逐条复制通过，正式托盘入口的隔离首击也通过。真实用户剪贴板的粘贴体验留待日常使用。[安装回执](../RELEASE_REVIEW.md#2026-12-02-jst--x-下载失败任务复制原始链接)
