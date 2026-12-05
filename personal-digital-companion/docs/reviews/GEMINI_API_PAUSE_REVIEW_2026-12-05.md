# 绯月 Gemini API 停用复核

## 范围和基线

用户原话为「按只解除 Gemini API，从底层直接返回gemini暂时被排除，理由：扣费明显快于预期。立即开发并更新正式版」，随后要求「先停用」。审核涵盖正式 Windows 版的出站网关、直接借用、新任务默认路由和重启。开发 Git 基线为 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。正式 `desktop/ai-gateway.mjs` 前像 SHA-256 为 `DD447B63D3C685F6708459BF917A0C9F789248FBAC7B363762E1497FF72D0818`，实装为 `264B07A92A8CC7A5E36AC780C0D240DBFE1BDC26D6B72D439C5B21CA43E3D322`。

查阅根与桌宠 `AGENTS.md`、`CLAUDE.md`、两级开发指南、`G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`、设计及 `docs/TASK_TEMPLATE_PREVIEW.md` 的备忘录索引。索引没有单列适用的开发备忘录。沿用单人本机部署、一个网关拦截、现有模型链和东京时间。正式版安装保留回退前像。

## 验证实录

| 检查 | 实际命令及结果 |
| --- | --- |
| 语法与差异 | `node --check desktop/ai-gateway.mjs` 和针对本次文件的 `git diff --check` 均退出 0。 |
| 网关、冷却、转录、图像任务 | `node --test --test-reporter=spec agent/tests/ai-gateway-guard.test.mjs agent/tests/bandao-cooldown.test.mjs agent/tests/image-gemini.test.mjs`。最终 `pass 13`、`fail 0`。 |
| 云端路由和借用 | `node --test --test-reporter=spec --test-name-pattern '半岛\|本机 4B\|私密任务\|Gemini 文字\|借用 Gemini' agent/tests/cloud-lane.test.mjs agent/tests/borrow.test.mjs`。 `pass 7`、`fail 0`。 |
| 半岛跳过及取消 | `node --test --test-reporter=spec --test-name-pattern 'requestBandao 排除\|用户主动取消' agent/tests/bandao-fallback.test.mjs`。 `pass 2`、`fail 0`。 |
| 正式替换、重启和接口 | 执行 `work/feiyue-gemini-api-pause-20261205/install.ps1`。安装前下载、正式任务、登记执行和转录均为 0。旧 PID 4476 正常退出，等待 5 秒后从原目录独立启动 PID 38832。2026-12-05 00:34:24 JST 核实原资料目录、REST v9 和实装指纹。合成生图借用返回 `failed` 及完整原因。 |
| 实装网关回放 | 将只含合成输入和网络替身的程序传入 `node --input-type=module -`，直接导入正式网关。得到 `PASS installed: text, vision, image blocked before fetch; Bandao routing preserved; fallback continues to DeepSeek fixture.` |
| 本机 HTTP 契约和复查 | 普通沙盒测试返回 `EACCES`，在可访问回环地址的宿主重跑 `node --test --test-reporter=spec --test-name-pattern 'REST：/v1/borrow' agent/tests/borrow.test.mjs` 得到 `pass 1`、`fail 0`。退出安装脚本后再次收到 `PASS official REST v9, PID 38832`。 |

出站验证使用合成输入和替身，未发送真实 Gemini 请求。受 Windows 账户环境限制，本次未测 AGY CLI。未做实际模型生图和第三方独立审核。

## 发现、修正和结论

| 编号和级别 | 证据和影响 | 修正与结果 |
| --- | --- | --- |
| G-01 · 高 | 现有 Key 会让兼容文字和原生生图接口分别向 Gemini 请求。只清主路由无法挡住动画生成器的直接调用。 | 两个 API 共用发送前的停用检查，配置检查同步反映停用。正式借用和实装回放确认返回约定原因。 |
| G-02 · 中 | 文字兜底、显式视觉包装和陪练对同一个错误有不同处理。 | 保留各自原有路由，显式视觉和陪练失败回执能说明停用原因。半岛和后续候选用替身验证。 |
| G-03 · 低 | 历史转录测试依靠正式 Key 检查激活 Gemini 的模拟支路，停用后首轮有 1 项超时回归断言失败。 | 将验证冷却与转录预算的测试改为显式供应商替身。补齐最后一条注入后全组 13 项通过。 |

复核通过。改动为网关、相关测试及留痕。临时测试资料由各测试清理，安装前像和正式回执作为发布记录保留。花园清单等待后续确认。状态为「待用户确认」。
