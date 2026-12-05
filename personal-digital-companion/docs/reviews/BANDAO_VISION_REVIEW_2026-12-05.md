# 半岛图像识别替换复核

## 范围与基线

用户要求「现用这个替换原有gemini的路子」，随后指定「这一组使用bandao_api_high_key 这个key」「专门给图像识别」。范围是绯月原 Gemini 云端视觉进入的位置。本机仍是手动图片问答的首选，附件登记及受限入口仍留在本机，主动看屏继续关闭。

开发来源为 WebCharacter 的绯月子项目，Git 基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。四件代码逐项与 00:46 JST 后的正式安装基线比对。候选和前像的 SHA-256 见工作区 [manifest.json](../../../work/feiyue-bandao-vision-20261205/manifest.json)。设计依据和备忘录查阅记录见[设计](../DESIGN.md#半岛识图兜底2026-12-05-jst)。

## 执行记录

| 检查 | 实际结果 |
| --- | --- |
| `node --check` 四个候选模块及 `git diff --check` | 均退出 0。Git 给出宿主文件既有 CRLF 转换提示。 |
| `node --test --test-reporter=spec agent/tests/ai-gateway-guard.test.mjs agent/tests/cloud-lane.test.mjs agent/tests/desktop-screen-question.test.mjs agent/tests/screen-question-host.test.mjs agent/tests/scene-curiosity.test.mjs agent/tests/image-gemini.test.mjs agent/tests/bandao-cooldown.test.mjs agent/tests/local-first-interaction.test.mjs agent/tests/direct-local.test.mjs` | 清空测试进程中的真实模型配置后得到 `pass 76`、`fail 0`，包括正常截图及附件入口、JPEG、登记隔离、取消、归档失败、暂停主动视觉以及 Gemini 停用。模拟窗口给出既有标题栏替身提示。 |
| 候选问答客户端、真实网关与专用凭据 | 首次探针用 `node --input-type=module -` 启动，Worker 继承参数后在发请求前返回 `ERR_INPUT_TYPE_NOT_ALLOWED`。改用 `node -`，以合成 `NativeImage` 和本机失败替身走实际 JPEG 编码和网络队列，普通半岛文字凭据未注入。01:06:05 JST 得到 `HTTP 200`、`durationMs: 2669`、`reportedModel: deepseek-v4.1-flash`，四个色块顺序全部匹配，回执为「半岛回答」。审计使用内存替身核对图片省略标记。 |
| 实装差异与候选 | 实装比较仅包含清单里的四个模块。正式和开发区的主动思考模块 SHA-256 一致。正式目录仅作只读基线检查。 |

## 发现与处理

| 编号和级别 | 证据与影响 | 修正和验证 |
| --- | --- | --- |
| BV-01 · 中 | 原 `cloudVision` 指向停用的 Gemini。普通半岛与图片识别若共用客户端会共用凭据。 | 复用半岛端点和模型配置，按用途选择普通文字或专用识图客户端。测试检查缺专用凭据、HTTP 502、实际鉴权头和 JPEG 审计。 |
| BV-02 · 高 | 普通图片问答、附件登记核对及询问补图共用桌面客户端。若在共享客户端全局开启候补，登记和补图也会发送到云端。 | 从普通截图及附图问答入口明确启用候补，并沿用原请求属性重试。验证同一图片在普通问答时可兜底，用于附件登记时由本机处理。 |
| BV-03 · 低 | 当前 Windows 用户环境存在专用凭据，终端启动时继承的环境不含该项。首次实测的 Node 标志还阻止 Worker 启动。 | 实测从用户环境为单次进程加载凭据，按正常 Node 模块方式重跑成功。部署由宿主启动前核对专用凭据，以原启动方式进行后检。 |

第一轮对照用户最新范围完成接线、边界检查及探针修正。第二轮覆盖 76 项回归及候选摘要检查，未发现剩余代码问题。审核结论为通过，状态为「待用户确认」。合成图片只在内存生成，工作区保留四件前像和候选作为发布材料。正式启动和窗口验收在获准安装后执行，第三方独立审核未执行。AGY CLI 只使用现有替身测试。本次无资料数据库改动。
