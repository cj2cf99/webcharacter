# 绯月知识库查证界面复核

2026-11-29 JST。状态：待用户确认。验证时 Git HEAD 为 `ab96ac0`，范围为工作区中知识库「查证」页、研究回执和对应说明及测试。

## 对照依据与复核

依据 [用户原话](../../REQUIREMENTS.md#绯月主动质问与好奇通论与私论2026-11-25-jst)、[查证记录页设计](../DESIGN.md#查证记录页)、项目和桌宠界面指南。核对实时进度、历史与确认结果、原条目跳转、窄窗口及旧回执兼容性。复用原加密 SQLite 日志和知识库窗口，查证页未改变联网请求、配额或确认分支。

| 编号 | 级别 | 发现与影响 | 修正与验证 |
| --- | --- | --- | --- |
| KAV-01 | 中 | 成功检索后会先写入额度回执。在本机核对窗口持续显示时，同一次任务可能又在历史中以「已查过」出现。 | 活动页暂时排除同编号的完成前回执，结束后以同一记录显示。两段阻塞的回归确认搜索中、本机核对中和结束时没有重复。 |
| KAV-02 | 低 | 旧回执缺少查询词和判断细节，若直接按新版渲染会暗示这些细节有记录。 | 旧项只显示实际保留的主题和结果。验证旧回执能分页读取，新回执可展开出处和状态。 |
| KAV-03 | 低 | 窄窗口的来源徽标在深色主题对比不足。 | 来源和 JST 时间共用普通元信息样式，实际浅深色 360px 无横向溢出。 |
| KAV-04 | 中 | Electron 窗口临时被遮挡时可能报告 `document.hidden`，一次复测中打开的查证页因此没有更新。 | 只按页签和分页启停刷新。离开查证首页即停止，不依赖窗口遮挡状态。复跑桌面测试通过。 |

## 实际命令与结果

- `node --test --test-force-exit --test-reporter=spec agent/tests/knowledge-library.test.mjs agent/tests/nag-reply-release.test.mjs agent/tests/diary-audit.test.mjs agent/tests/autonomous-idle.test.mjs`，62 项通过。覆盖「肉肉」精查与确认详情、进行中的实时状态、用户确认后打开原词条、失败及旧记录、额度保持和隐私字段不重复留存。
- `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs`、`git diff --check` 通过。
- 用项目 Electron 的 `tools/run-electron-check.mjs` 运行 `tools/test-knowledge-electron.mjs` 与 `tools/test-panel-titlebar-electron.mjs`。真实窗口验证菜单、查询中的实时刷新、结束状态、出处、原词条跳转、浅深色布局、标题栏及备份预览。数据及模型为隔离测试样本。

## 结论

开发复核通过。二轮回查确认无重复显示和已知遗漏。审核期间仅修改新增界面相关的代码、测试和文档。隔离截图存于 Git 忽略的 `output/knowledge-qa/activity-light.png` 与 `activity-dark.png`，临时资料由各测试按既定方式保留或清理。未安装 Windows 正式版，未改动其知识库，也未消耗外部搜索或 AI 配额。
