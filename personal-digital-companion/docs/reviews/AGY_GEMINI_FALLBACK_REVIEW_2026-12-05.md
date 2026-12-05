# 绯月 AGY 移除 Gemini 兜底开发复核

2026-12-05 JST。范围覆盖 Windows 正式安装候选的 AGY CLI 客户端、AGY 失败后交给半岛的网关分支、对练生成顺序及界面文案。状态为待用户确认。用户原话为「绯月的agy cli接口里似乎有gemini兜底，把兜底逻辑去掉」。[需求与选型规则](../AGY_MODEL_SELECTION.md)

开发 Git 基线为 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`，实际安装基线以文件清单中的 SHA-256 为准。修改前源文件与正式版逐字节一致。候选清单 `output/agy-no-gemini-20261205/manifest.json` 的 SHA-256 为 `445d241e9a4e9b1778719ecb2bb999ab57e2b5dbbf59e892ffb3eddbb884c4e0`。

| 编号 | 级别 | 发现和影响 | 修正与验证 |
| --- | --- | --- | --- |
| AGY-GEMINI-01 | 高 | 12 月 5 日 00:04:50 至 00:25:40 的正式任务通信日志第 6、11、28、63 行显示，AGY 失败后进入半岛，半岛失败或冷却后由 Gemini 恢复 | 文字和结构化两种 AGY 接管请求均明确关闭半岛的下游兜底。隔离对照让测试专用 Gemini 可用，旧实现触发两次模拟 Gemini，候选触发零次 |
| AGY-GEMINI-02 | 中 | 对练生成显式把 Gemini 列在半岛和 DeepSeek 之间，等待状态也展示了 Gemini | 移除对练的 Gemini 候选并同步构建文案。Gemini 替身可返回正确结果时也未被调用，对练窗口通过 |
| AGY-GEMINI-03 | 中 | 清单打不开或缺少已识别轻量 Medium 型号时，AGY 客户端省略型号并让 CLI 自选 | AGY 预热、冷启动、持续会话与借用仅用明确选出的型号。无可用轻量项返回 `AGY_LIGHT_MODEL_UNAVAILABLE`。型号失效后的同档刷新重试通过 |

## 实际命令与结果

```powershell
node --test personal-digital-companion/agent/tests/agy-cli.test.mjs personal-digital-companion/agent/tests/agy-standby.test.mjs personal-digital-companion/agent/tests/agy-bandao-fallback.test.mjs personal-digital-companion/agent/tests/private-chat-agy.test.mjs personal-digital-companion/agent/tests/borrow-agy.test.mjs personal-digital-companion/agent/tests/study-voice-generate.test.mjs personal-digital-companion/agent/tests/bandao-fallback.test.mjs personal-digital-companion/agent/tests/bandao-cooldown.test.mjs personal-digital-companion/agent/tests/ai-gateway-guard.test.mjs personal-digital-companion/agent/tests/desktop-screen-question.test.mjs
desktop/node_modules/electron/dist/electron.exe tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs
desktop/node_modules/electron/dist/electron.exe tools/run-electron-check.mjs tools/test-study-electron.mjs
```

- Node 专项首次 59/61。一个旧 AGY 夹具没有 `models` 输出，另一个通用半岛测试需要显式注入 Gemini 替身以核对此前停用后的行为。修正夹具后 61 通过、0 失败。
- 用 Node 模块加载钩子在独立进程模拟重新启用 Gemini，所有 HTTPS 请求由内存替身接管。最初探针继承了 Node 标准输入模式，网络 Worker 未启动。改为在网关加载后注入 `fetch`，两份基线测量均完成。旧实装代码两次半岛 502 后两次触及 Gemini 替身，候选两次半岛 502 后直接返回 AGY 错误。
- 真实 WSL2 `agy` 1.5.25 通过官方路径查清单，候选选择 `gemini-4-hydrogen-medium`，结构化合成回复成功。
- 两个独立 Electron 测试退出码均为 0。标题栏测试主动提交无效标题栏配置，产生预期警告。对练测试的远程学习服务使用离线分支，已验证浅深色窄窗、基础剧本与本机流程。正式菜单和重启后日志待安装验收。

对照全局框架偏好、项目 `AGENTS.md`、`docs/TASK_TEMPLATE_PREVIEW.md` 的备忘录索引、[Gemini 停用复核](GEMINI_API_PAUSE_REVIEW_2026-12-05.md)、[WSL2 AGY 历史自审](COMBINED_DEPLOY_SELF_REVIEW_2026-11-25.md)及对练设计。索引中未找到独立的全局或绯月设计备忘录。复用原有网关开关、现行目录选择和额度熔断，未引入依赖或配置。审核期间修正测试夹具并同步对练构建副本，模拟 AGY 临时脚本已清理。候选文件和 QA 输出保留在忽略目录中。开发候选复核通过。
