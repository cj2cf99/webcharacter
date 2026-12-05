# 绯月知识库整体流程开发复核

2026-11-29 JST。状态：待用户确认。基线为 Git `1e3f571` 及工作区中已有的知识库改动。

## 范围及方法

对照 [用户原话及 C1–C11](../../REQUIREMENTS.md#绯月主动质问与好奇通论与私论2026-11-25-jst)、[整体流程](../../REQUIREMENTS.md#4-主流程与分支规则)、[入口和收尾设计](../DESIGN.md#入口确认与收尾)逐项走查。统一需求文档中旧的查询字数、请求边界、确认条件和入库顺序，并更新桌面操作说明。

## 发现及处理

| 编号 | 级别 | 发现及影响 | 修正与验证 |
| --- | --- | --- | --- |
| KWF-01 | 中 | 指定查询对只有负向知识的概念可能直接发公开检索，跳过本机规则。 | 在已有相关正向或负向候选时先核对，命中直接打开原卡。专项测试断言不发公开查询。 |
| KWF-02 | 中 | 同一别称在另一个情境可能有不同词义，原自动追加会把新含义写到旧卡。 | 本机判断是否同义。检测到同名冲突时提示改用完整概念名或另外建卡。验证旧卡、版本和补充原样保留，未发补充请求。 |
| KWF-03 | 中 | 用户连发两句时，第一句的在途结果可能先写草稿并结掉原对话。 | 写入前复核当前批次。真实对话存储回归验证等到第二句后合并生成一张私论草稿，用户确认前库内无正式卡。 |
| KWF-04 | 中 | 由知识库直接确认或重新整理后收录时，原问题和对话可能还在待答。 | 用已有草稿编号关联待答项，入库后同步结束并留下可跳转回执。模拟重复触发只写一条回执，旧用户消息仍保持本机处理。 |
| KWF-05 | 低 | 索引、AI 和私论的多轮变更分散在不同版本的说明中。 | 将最终选材、查库、公开精查、AI 单次补充、确认、索引和命中合到同一主流程，并明确正式库未写入测试记录。 |

## 执行及结果

- `node --test --test-force-exit --test-reporter=spec agent/tests/knowledge-library.test.mjs agent/tests/nag-reply-release.test.mjs agent/tests/diary-audit.test.mjs agent/tests/autonomous-idle.test.mjs`，55 项通过。
- `node --test --test-force-exit --test-name-pattern '知识卡在知识库先确认|查询网络先搜|可信主frame' agent/tests/screen-question-host.test.mjs`，3 项通过。更广的云端任务用例此前在原基线上已有 `NOT_CONFIGURED`，本次未扩大到该用例。
- `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` 和 `git diff --check` 通过。
- 隔离 Electron 运行 `tools/run-electron-check.mjs tools/test-knowledge-electron.mjs` 通过。验证从右键菜单打开知识库、浅深色标题栏、用「肉肉」指定查询和打开同条别称、双向索引、命中、批量提取及备份恢复预览。巡检资料由既有脚本留在 Git 忽略的 `output/knowledge-qa`。
- 公开 AI 回包已有[真实接口复测](KNOWLEDGE_QUERY_SIMPLIFICATION_REVIEW_2026-11-29.md)。本次开发回归用隔离资料和模型替身控制各分支，未重复消耗公开 AI 配额。未执行 AGY CLI 或正式资料自动轮询。

## 结论

开发复核通过。第一轮对照发现待答收尾、迟到回复及同名合并问题，已修正。后续复查覆盖现有知识、公开资料不足、用户确认、别称、索引及恢复，未发现新的范围内缺陷。开发检查未修改正式知识库或 Windows 安装版。
