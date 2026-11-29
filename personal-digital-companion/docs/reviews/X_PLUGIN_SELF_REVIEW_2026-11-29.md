# X 下载插件及云端接取自审

2026-11-29 JST。结论为自审不通过，连续达标 0 轮，要求 2 轮。状态为待用户确认。开发回归全部通过，真实受限视频分类和正式端到端验收仍有遗留。

## 对象与基线

- 用户选择 B 版后授权「开发」，后续要求「自审」。逐项对照[插件原始需求和 P1–P5](../X_PLUGIN_CLOUD_REQUIREMENTS.md)、[已确认设计](../X_PLUGIN_CLOUD_DESIGN.md)、原[云端 R25/R26](../X_VIDEO_DOWNLOAD_REQUIREMENTS.md)及历史交接。范围包括 Chrome 插件、REST 身份与提交、桌面登记、视频及文章分流、名称和旧网页行为。
- 仓库 HEAD `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加已有工作区。外部插件版本 1.1.0，自审前 `download-ui.mjs` SHA-256 为 `30E9B56A0A6FFD74719803B805F21B3F4807033BFD7EFF4F22ED46CA6F42A7F0`，写入复测版时核对旧值。最终 `download-ui.mjs` SHA-256 为 `D9CDA779445DEF59A17F47319340419A2D2039109671882322EAD3FC329812B4`，`desktop/x-video.mjs` 为 `E9D5FDA5DB5E3EC9ED4EB5DC46D8167C871614E0849EF7860455BA05CDF116A1`。
- 使用隔离 Chrome、回环 HTTP、临时 SQLite、模拟下载进程与写盘故障调查。实际插件在原目录加载验证。回环模式只改隔离副本的 URL 和主机权限，现有扩展和 Worker 生产地址未用于测试。

## 发现、修正与证据

| 编号 | 级别 | 发现与影响 | 修正和验证 |
| --- | --- | --- | --- |
| XS-1 | 重要 | 云端入队先修改内存，再写 `state.json`。写盘失败后执行器重试，内存任务可能被视为重复并回报成功，重启后却没有任务。历史交接已列出此风险。 | 本机保存完成后才确认登记。写盘失败恢复旧队列。用目录占用 `state.json.tmp`，验证连续两次失败不造假回执，并覆盖重提旧失败任务。盘恢复后正常入队。 |
| XS-2 | 低 | Token 持久化尚未完成时可关闭设置并开启下一次编辑，异步完成后仍会关闭对话框。 | 保存或清除期间禁用控件，阻止取消事件，完成时恢复。实际 Chrome 暂停存储，验证取消和清除按钮锁定、取消事件被拦、完成后可继续提交。 |
| XS-3 | 重要 | 接入文档少了一项前置顺序。旧终端会按 URL 推断类型，若先开放专用 Token，任一终端可能领到显式文章任务并按视频执行。 | 接入说明要求先核对所有可领取终端的版本，再开放专用 Token。现有旧任务仍按 URL 分流。正式终端版本待发布阶段核对。 |

## 逐轮记录

| 轮次 | ① Bug、缺漏、边界 | ② 流程 | ③ 需求偏离 | ④ 合规与最简 | ⑤ 有收益优化 | 验证与遗留 | 连续达标 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | XS-1、XS-2 | XS-3 | XS-1 影响可靠接取，XS-3 影响手选类型 | 复用原队列和存储，没有添加新的队列、自动写库或 Token 刷新 | 故障注入覆盖新任务和旧失败任务 | 两处代码及接入说明已修，定向 Node 与隔离 Chrome 通过。保留 U1、U2 | 0 |
| 2 | 复查写盘回滚、Token 保存与清除、重试提交号，无新增应用问题 | 回环网络先受隔离浏览器域名规则影响，测试修正后观察到浏览器遇断线自动重发。相同提交号只保留一条 | B 版及原三字段网页兼容，显式类型和多段保存通过 | 专用身份拒绝其它路径和任务，请求无 X Cookie | 只增加实网栈的本机证据 | 专项 73 项、Cookie 3 项、Worker 候选及实际 Chrome 通过。保留 U1、U2 | 0 |
| 3 | 回查两处修正与原错误分类，无新增 | 原网页四组合交互、隔离扩展及回环链路通过 | P1–P5 和确认的无视频转文章规则逐项核对 | 未接入生产、未安装正式版，保留现有 Cookie 路径和待发布边界 | 无新增 | 构建和桌面壳通过，尚无真实受限 X 输入或已授权正式链路可继续验证。保留 U1、U2 | 0 |

两轮未发现新应用问题，因仍有遗留，两轮均不计达标。当前授权范围内的修正和验证已完成，提前终止正式链路上的重复核对。

## 实际命令及摘要

- `node --test --test-name-pattern='写盘失败|插件选择类型' personal-digital-companion/agent/tests/x-video.test.mjs` 输出 `tests 2`、`pass 2`、`fail 0`。
- 在 `personal-digital-companion` 清空 AI 密钥变量，执行 `node --test --test-timeout=60000 --test-force-exit --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs agent/tests/task-workspace.test.mjs agent/tests/server-image-task.test.mjs agent/tests/task-lifecycle.test.mjs agent/tests/pending-poller.test.mjs agent/tests/desktop-chain.test.mjs`，输出 `tests 73`、`pass 73`、`fail 0`。同目录运行 `node tools/build-desktop.mjs` 和 `node tools/test-desktop-shell.mjs` 成功，后者七条 `PASS`。
- `node work/x-plugin-dev/chrome-check.mjs G:/selftool/extratools/x-cookie-helper` 及 `X_PLUGIN_LOOPBACK=1` 的同一命令均通过。原路径实际加载插件，隔离请求模式需手动重试，回环 HTTP 模式发生自动重发。两次创建请求体相同，SQLite 各仅一条记录。
- `node work/x-plugin-dev/api-check.mjs` 输出 `PASS 新旧种子、专用身份及现有身份隔离、范围限制、链接与 JST、回执重试单条任务`。`node --test G:/selftool/extratools/x-cookie-helper/netscape.test.mjs` 输出 `pass 3`。`git apply --check --directory=work/x-plugin-dev/api-worker-before personal-digital-companion/docs/releases/x-download-plugin-20261129/api-worker-entry.patch` 通过。
- `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-receipt-check.mjs` 通过。1100 / 360 像素双主题下原网页三字段、必填校验和「已接取」回执通过。`git diff --check` 通过，存在原有行尾转换提示。

## 遗留与改动范围

- U1（已有已知边界）。若未导入 X Cookie，受限视频有时和无视频帖都返回 `No video formats found` 一类通用错误。现有流程可能转成文章任务，导入 Cookie 后会继续归档文章。明确登录或网络错误仍保留视频失败。考虑到用户要求沿用既有下载规则、历史精简已移除登录前保留视频任务的分支，当前保留语义。真实错误样本及是否改成导入后先重试视频待确认。
- U2（待验证）。真实 Access 专用身份、另一台终端与正式桌面轮询以及真实多视频帖未验收。需正式接入及安装授权，受 Access 页面效果由用户验收。

此次修改桌面入队、专项测试、插件源码 `download-ui.mjs` 和接入说明。隔离临时浏览器资料测试后清理，回归脚本留在 `work/`，未接触生产账号、Cookie 或数据。未提交、推送或部署。

后续用户确认「视频必须分析出视频，否则就应该卡住或者提醒我」。U1 已在开发源码按新规则修正。取不到视频保留视频类型并提醒，Cookie 导入后重试原视频。U2 仍待正式验收。本报告保留其出具时的结论。[规则修订复核](X_VIDEO_ONLY_REVIEW_2026-11-29.md)
