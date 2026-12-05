# 主动看屏停用与本机识图复核

用户要求「那先停掉自动看屏，有需要识图时走本地模型，截图每次先压缩成jpg。」复核范围为正式桌宠的主动看屏、按需视觉和 JPEG 编码。源码 Git 基线为 `ab96ac0`，正式四项前后 SHA-256 见实际安装目录的 `RELEASE_REVIEW.md`。查阅项目开发指南、全局框架约定、备忘录索引及旧本机视觉实现，沿用现有 runtime 和模型。

| 发现 | 修正与验证 |
| --- | --- |
| V-01 · 高。原主动思考接入默认视觉，用户授予旧开关后可自动截屏。 | 正式壳停止向主动思考传入视觉。测试即使收到旧观察动作也无截图、无图像帧。 |
| V-02 · 中。手动识图的默认实现使用 AGY 视觉。 | 切到按需 CPU 离线视觉进程，沿用 JPEG 编码和取消。正式安装文件以合成画面重放整个手动识图入口，返回「蓝色」。 |

`node --test --test-reporter=spec agent/tests/scene-curiosity.test.mjs agent/tests/desktop-screen-question.test.mjs agent/tests/ai-gateway-guard.test.mjs` 结果为 `pass 26`、`fail 0`。四个安装文件执行 `node --check`，相关已有文件 `git diff --check` 通过。开发版的真实本机模型在约 9 秒内识别合成 JPEG 颜色。运行安装脚本后，旧进程正常退出并等待 5 秒，新实例于 00:46:31 JST 确认 REST v9 及实装摘要。正式文件的额外复测得到 `PASS formal capture -> JPEG -> offline model: 蓝色`。合成图片留在测试进程内存，离线子进程在请求结束后退出。

审核结论为通过，状态为「待用户确认」。未采集真实桌面或测试 AGY CLI，未变更资料数据库。工作区保留更新前像和发布回执，花园清单待确认。
