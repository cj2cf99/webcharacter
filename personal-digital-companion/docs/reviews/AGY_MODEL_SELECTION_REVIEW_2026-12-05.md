# 绯月 AGY 自动选型开发复核

日期为 2026-12-05 JST，状态为待用户确认。对象为 [AGY 自动选型](../AGY_MODEL_SELECTION.md)的开发版和 Windows 正式安装候选。工作区基线为 `codex/workspace-checkpoint-20261120` 的 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。三个目标文件修改前与正式安装版逐字节一致，候选清单 `output/agy-model-auto-20261205/manifest.json` 的 SHA-256 为 `be5dfc718e45c3d759358600e891b2e16cd671f4bd9dd0a86d2b65ee3c0e45fa`。

## 发现及修正

| 编号 | 级别 | 发现与影响 | 修正及证据 |
| --- | --- | --- | --- |
| AGY-01 | 高 | 旧版各入口固定 `gemini-3.8-flash-low`。11 月 30 日 22:49:30 尚有 AGY 直接完成，12 月 1 日 19:55:27 起出现 `invalid model`。原 WSL 路径读取版本正常 | 将冷启动、待命、会话、结构化任务、识图和借用统一到动态选择。真实 `agy models` 命中 `gemini-4-hydrogen-medium`，模拟退役后用新型号重跑成功 |
| AGY-02 | 中 | CLI 普通默认由账户决定，核对到没有用户偏好时新会话采用 Neon High，无法满足用户的轻量中度要求 | 从清单选择带 Medium 的可识别轻量项，缓存到期主动重选。独立 WSL2 交互式 CLI 的用户偏好已写入并回读，新会话状态栏显示 `Gemini 4 Hydrogen · medium` |
| AGY-03 | 低 | 新增清单查询后，预热测试以固定毫秒判断子进程启动，实际在 Windows 上曾早于日志写入 | 等预热启动完成后发起请求，按事件顺序核实先就绪再预热下一条。42 个专项用例全通过 |

需求复核对照用户原话和后续说明，确认“当前”来自同一 CLI 的实时可用目录，自动更新覆盖型号退役与新增，仍可显式覆盖。合规性复核确认工作区只修改目标运行模块和回归用例。正式运行模块、进程和用户资料尚待安装确认。

## 命令和结果

```powershell
node --test personal-digital-companion/agent/tests/agy-cli.test.mjs personal-digital-companion/agent/tests/agy-standby.test.mjs personal-digital-companion/agent/tests/agy-bandao-fallback.test.mjs personal-digital-companion/agent/tests/private-chat-agy.test.mjs personal-digital-companion/agent/tests/borrow-agy.test.mjs personal-digital-companion/agent/tests/desktop-screen-question.test.mjs personal-digital-companion/agent/tests/ai-gateway-guard.test.mjs
wsl.exe -d agy-wsl -- /home/agy/.local/bin/agy models
git diff --check -- personal-digital-companion/desktop/agy-cli-client.mjs personal-digital-companion/desktop/agy-local-model.mjs personal-digital-companion/desktop/vision-client.mjs personal-digital-companion/agent/tests/agy-standby.test.mjs personal-digital-companion/agent/tests/fixtures/fake-agy.mjs
```

- 专项回归第一次为 22 通过、2 失败。按事件顺序修正预热测试，新测试也通过。回环接口在限制网络的沙盒中报 `EACCES`，在正常本机环境复跑 42 通过、0 失败。
- WSL2 报 AGY 1.5.25，测试提示词只要求返回固定 JSON。冷启动、预热和绯月 `work()` 三次正确返回，`work()` 写入 `agy_model=gemini-4-hydrogen-medium`。
- 三个候选文件逐一执行 `node --check` 通过。差异检查通过，仅报告工作区换行提示。实装的 `ai-schema.mjs` 和 `ai-execution-round.mjs` 与测试版本逐字节一致。
- 独立 Terminal 测试只读取显示，未确认空工作目录的信任提示。临时 CLI 日志已删除。候选目录和清单保留作安装输入。正式 GUI 菜单及重启后的新日志未执行，须在安装后验收。

开发与安装候选通过复核。CLI 当前公开清单没有结构化轻量档位字段，完全改名且没有轻量提示的后继型号可能回到 CLI 选择的中度路径。该情况已纳入设计和回退验证。
