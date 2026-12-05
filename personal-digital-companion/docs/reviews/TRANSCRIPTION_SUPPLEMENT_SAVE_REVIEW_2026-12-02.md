# 对话转录「待补充」保存复核

2026-12-02 JST · 开发版 · 待用户确认

## 范围与基线

用户反馈「检查下这个待补充改完了也不让保存是什么情况」。检查入口为「绯月任务管理 → 本机执行中 → 对话内容转录 → 查看结果 → 修改」。原需求允许用户在待确认时补齐缺项、重开原草稿，最终勾选生成时才登记。[原始需求](../../REQUIREMENTS.md#2026-11-22-jst--普通对话登记提案) · [卡片编辑设计](../DESIGN.md#确认与恢复)

开发基线是分支 `codex/workspace-checkpoint-20261120` 的 `ab96ac02e90b`。只读比对指定 Windows 安装目录中转录主进程、任务管理页面脚本及已构建页面脚本，三者与修复前 Git 内容相同（比较时统一换行）。复现和写入测试使用合成资料。

## 发现与处理

| 编号与级别 | 证据及影响 | 已完成的修正 |
| --- | --- | --- |
| 01 · 中 | 在旧格式的日记草稿补写物品后，重新读取能看到新正文及手动修改来源，但「使用的具体物品」还在缺项中。勾选框保持禁用，后台也拒绝生成。保存逻辑只能按字段名和固定错误文案清理缺项。 | 卡片把待补内容放在编辑框上方。「保存并确认已补充」同时保存本卡修改并结清看到的文字提示。已保存正文的旧卡也可直接确认。「仅保存修改」保留提示，允许继续补写。主进程核对当前卡片可确认的提示，并按原规则处理字段、前置关系及最终登记。 |
| 02 · 低 | 首次窄窗截图中，「仅保存修改」和确认补充按钮都使用了主按钮样式，容易混淆两种结果。 | 确认补充使用主按钮，暂存使用普通按钮。两者使用同一个表单校验和保存入口。 |

第一轮复现问题 01，修正后验证了已存旧草稿、只保存修改、补完恢复勾选、前置登记和真正缺字段的情形。第二轮对照窄窗截图处理问题 02。最终复测了浅色旧草稿直接确认和深色编辑后一次保存，未发现本次范围内遗留。

## 实际验证

命令从 `personal-digital-companion` 运行。表中的 `electron` 为开发目录的 `desktop/node_modules/electron/dist/electron.exe`。巡检进程清除了 `ELECTRON_RUN_AS_NODE`。

| 命令 | 输出摘录及核对结果 |
| --- | --- |
| `node --input-type=module`，从标准输入运行合成旧草稿复现 | 修改后回读 `{"content":"购物时使用了两张书券。","missing":["使用的具体物品"],"source":"manual"}`。生成返回「选择含缺项，或尚未勾选对应前置登记」。 |
| `node --test tools/test-conversation-transcription.mjs agent/tests/thread-confirm-settle.test.mjs` | `tests 20`、`pass 20`、`fail 0`、`skipped 0`。覆盖原卡确认、其他卡保留同名缺项、必填和长度、无效及过期提醒、前置依赖及失败回读。 |
| `node tools/build-desktop.mjs` | 「已从Git正式资源构建」，生成工作区桌面页面。 |
| `electron tools/run-electron-check.mjs tools/test-conversation-transcription-electron.mjs --mock` | 浅色窗口先修改正文并暂存，关窗重开仍待补充，直接确认后可勾选。保存阶段登记请求为零。最终输出「确认后只通过一条登记链提交勾选项，写入由隔离 Worker 回执。」 |
| `electron tools/run-electron-check.mjs tools/test-conversation-transcription-electron.mjs --mock --dark --registration` | 深色登记入口编辑后一次保存并确认，重开仍可勾选，隔离 Worker 收到修改后的正文和提醒时分。两种主题的 360 像素窄窗均检查了按钮及横向边界。 |
| `electron tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs` | 「PASS：八个面板通过深浅色、原生标题栏和热加载检查」。输出中的无效颜色提示来自脚本对无效标题栏配置的用例。 |
| `electron tools/run-electron-check.mjs tools/capture-menu-panels-electron.mjs`，并加 `--dark` 再执行一次 | 两次输出「截图已写入」，截图在 `output/menu-qa`。实际编辑卡的对照图为 `output/transcription-edit-light.png` 和 `output/transcription-edit-dark.png`。 |
| `electron tools/run-electron-check.mjs tools/test-menu-first-show-electron.mjs inbox pet normal`，再用 `tray` 替换 `pet` | 两个入口分别输出 `PASS inbox pet normal`、`PASS inbox tray normal`，均为 `{ created: 1, loads: 1, shows: 1 }`。 |
| `node --check` 检查两个实现脚本和 Electron 专项脚本，`git diff --check` 检查本次改动 | 均正常退出。 |

有一次组合命令漏传模拟参数，已中止该次隔离测试。表中两次保存回归均以明确的 `--mock` 参数独立运行。

## 结论及留痕

开发版复核通过。修改涉及转录编辑、任务管理页面、两份回归脚本和开发纪要，无需迁移现存草稿。一次性复现库及 Node 测试目录已清理，Electron 巡检按原脚本保留临时测试资料及工作区截图。正式安装及用户原卡验收待后续发布。状态为待用户确认。

2026-12-02 03:55 JST 应用户要求更新 Windows 正式版。三个文件安装成功，重启后回读到原有草稿并验证加密内容一致。正式模块、preload 及页面在两种主题的独立测试资料中都完成保存和勾选生成。用户原卡保留待确认。[发布回执](../../RELEASE_REVIEW.md#2026-12-02--windows-绯月任务管理待补充保存修复)
