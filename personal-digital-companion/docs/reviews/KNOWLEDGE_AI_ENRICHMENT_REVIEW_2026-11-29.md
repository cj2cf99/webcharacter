# 绯月知识库 AI 概述与补充复核

2026-11-29 JST。状态：待用户确认。基线为 Git `9173ff3` 加同日已有的知识库开发改动。

## 范围及依据

对照[用户追加的两条原话](../../REQUIREMENTS.md#绯月主动质问与好奇通论与私论2026-11-25-jst)和[设计](../DESIGN.md#ai-概述场景消歧与解释确认后的补充)，核对约 200 字 AI 概述、本机场景消歧、公开关键词精查、确认后的独立 AI 调用、来源回核和补充知识显示。继续使用既有搜索、AI 网关及加密知识卡。

## 发现及处理

| 编号 | 级别 | 发现与影响 | 处理 |
| --- | --- | --- | --- |
| KAI-01 | 中 | 测试补充生成返回越界来源编号时，初版校验会读取空来源，导致整笔入库被中断。 | 缺失或越界来源直接丢弃，与原摘录不符的内容同样跳过。用「肉肉」同时返回有效、越界和伪造摘录复测，只有有效来源写入。 |
| KAI-02 | 中 | 公开资料不能解释用户确认的私人含义时，直接补充会混入别的解释。 | 用户确认的研究草稿先在本机重核有无同义公开来源。只有核对通过才发补充请求。验证私人场景词未进入外部搜索，缺公开依据的私论未调用补充接口。 |
| KAI-03 | 低 | 首次用默认网络池直测线上 AI，返回 `DEEPSEEK_TIMEOUT`。 | 用同一应用网关及显式 HTTPS 传输复测，公开查询「肉肉 园艺」取得 5 条候选，AI 概述 207 字符、5 个有效编号，补充返回 3 条能逐字回查的公开摘录。正式桌面网络池在真实资料上的稳定性仍待验收。 |

## 实际验证

- `node --test --test-force-exit --test-reporter=spec agent/tests/knowledge-library.test.mjs agent/tests/nag-reply-release.test.mjs agent/tests/diary-audit.test.mjs agent/tests/autonomous-idle.test.mjs`，51 项通过。核对真实调用顺序、请求字段、引用范围、普通入库、改旧确认及纯私论。公开摘要与补充部分用 JSON 回包替身验证工作区的完整写入流程。
- `node tools/build-desktop.mjs` 通过。隔离 Electron 中用 `tools/run-electron-check.mjs` 运行 `tools/test-knowledge-electron.mjs` 和 `tools/test-panel-titlebar-electron.mjs`。知识库菜单、补充知识输入、浅深色窄窗、查询、命中及索引回归通过。
- `git diff --check` 无空白错误。保留隔离巡检资料于 Git 忽略的 `output/knowledge-qa`。测试未写正式知识库，未运行 AGY CLI，也未安装 Windows 正式版。

## 结论

开发复核通过。复查已涵盖两个确认入口、公开请求的数据边界及缺证据、拒绝或接口超时后的本机流程。本次真实回包验证使用公开测试词，正式运行验证待安装后进行。
