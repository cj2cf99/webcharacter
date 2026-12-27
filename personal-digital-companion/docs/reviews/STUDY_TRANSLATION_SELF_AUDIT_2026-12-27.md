# 绯月题库题干中文翻译自审报告（2026-12-27 JST）

- **审核对象与范围**：`personal-digital-companion` 刚刚开发的题库「题干中文翻译（AWS 考题背景）」功能，涉及 4 个文件：
  - `desktop/study-host.mjs`
  - `desktop/study-ui.mjs`
  - `desktop/study.css`
  - `agent/tests/study.test.mjs`
- **基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `4c4cff0`（工作区其余历史未提交改动未触碰）。
- **审核方式**：按全局「项目自审」规则执行多轮（2～9 轮）五项检查，逐轮核对上轮遗留、记录新发现与修正并实测验证，直至连续两轮无新问题、无遗留问题。
- **审核结论**：**自审通过**（共 4 轮，第 3、4 轮连续两轮无新问题、无遗留问题）。
- **审核中是否改动及临时文件清理**：已按自审发现直接更新上述 4 个已开发文件；未产生临时文件。
- **状态**：待用户确认

---

## 一、全部轮次实际修正汇总

### 1. Bug 修正
1. **占位标题/题号误拼入待译文本（`desktop/study-ui.mjs`）**
   - 修改点：`questionSourceText(q)`。
   - 改动：过滤 `study-materials.mjs` 在题库缺少独立标题时自动填充的占位标题 `'知序原题'` 以及与 `q.externalId` 相同的题号，避免将占位词或题号拼入待译文本并带入译文。
   - 验证：代码复核 + 单元测试通过。
2. **长题干输出 `maxTokens` 固定 900 可能截断（`desktop/study-host.mjs`）**
   - 修改点：`translateStudyQuestion`。
   - 改动：`maxTokens` 由固定 `900` 改为按原文长度动态计算 `Math.min(2400, Math.max(900, Math.ceil(source.length * 0.6)))`，并在提示词补充保留原文已有编号/标记。
   - 验证：`study.test.mjs` 新增 2800 字符长题干用例，断言 `maxTokens === 1680`，实测通过。
3. **已有译文展开/收起误走 `work()` 异步通道与异步回写会话校验（`desktop/study-ui.mjs`）**
   - 修改点：`questionCard(item)` 中 `translateButton.onclick`。
   - 改动：命中当前场次内存译文缓存时直接同步切换显隐，避免触发 `flushNote()`、等待 `writes`、清空底部状态栏 `notice` 或在语音录入时被阻塞；首次翻译异步返回后校验当前 `session?.id === sid` 再写入缓存并更新 DOM。
   - 验证：代码复核 + 语法检查通过。
4. **IPC 空参解构与前置中止信号检查（`desktop/study-host.mjs`）**
   - 修改点：`handlers.translateQuestion` 与 `translateStudyQuestion`。
   - 改动：`translateQuestion` 改为 `async (args) => ... args?.text` 防止空参解构报错；`translateStudyQuestion` 在调用 `model.memory` 前增加 `signal?.throwIfAborted()`，避免已中止请求仍触发模型调用。
   - 验证：`study.test.mjs` 新增已中止 `AbortSignal` 用例并断言未产生额外模型调用，实测通过。

### 2. 合规检查发现并修正的问题
1. **离线本机翻译路由误设为辅助 2B 通道（`desktop/study-host.mjs`）**
   - 修改点：`translateStudyQuestion` 传给 `model.memory` 的元信息。
   - 改动：移除不合理的 `aiRole: 'assist'`（对照 `news-panel-host.mjs` 的 `news-translation` 约定），确保离线降级至本机时使用主力 4B 而非 2B 辅助模型，云端/AGY 主通道路由保持不变。
   - 验证：`study.test.mjs` 断言 `meta.aiRole === undefined`，实测通过。

### 3. 已完成的优化
1. **翻译按钮加载态文案与柔和呼吸动画（`desktop/study-ui.mjs`、`desktop/study.css`）**
   - 修改点：`translateButton` 点击期间文案切换为 `🌐 翻译中…` 并在 `finally` 恢复；`.study-translate[aria-busy=true]` 复用 `study.css` 既有的 `study-speaking` 柔和光圈呼吸动画（替代第 1 轮曾误用的带缩放 `fy-pulse`），消除文字按钮缩放抖动。
   - 验证：代码与样式复核通过。

### 4. 当前遗留问题
- **无遗留问题**。

---

## 二、发现清单明细

| 编号 | 轮次 | 级别 | 文件与位置 | 描述与证据 | 影响 | 建议与处置 |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | 第1轮 | 中 | `desktop/study-host.mjs` `translateStudyQuestion` | `maxTokens` 写死为 `900`，而输入上限为 `6000` 字符 | 长场景题干（如 AWS 案例题）译文可能被截断导致 JSON 失败 | 改为按原文长度动态计算 `900~2400` 并提示保留编号/标记（已修复） |
| F2 | 第1轮 | 中 | `desktop/study-host.mjs` `translateStudyQuestion` | 指定了 `aiRole: 'assist'`，而 `ai-workflow-model.mjs` 将 `assist` 路由到 2B 辅助模型 | 离线降级本机时用 2B 翻 AWS 英文长难句，译文质量下降 | 移除 `aiRole: 'assist'`，对齐 `news-translation` 走主力 4B（已修复） |
| F3 | 第1轮 | 中 | `desktop/study-ui.mjs` `questionSourceText` | 未过滤 `study-materials.mjs:135` 自动填充的 `'知序原题'` 或等于 `q.externalId` 的标题 | 占位词或题号被拼入待译原文并污染译文首行 | 过滤 `'知序原题'` 与等于 `q.externalId` 的标题（已修复） |
| F4 | 第1轮 | 中 | `desktop/study-ui.mjs` `questionCard` / `desktop/study.css` | 已有译文切换显隐也走 `work()`；首次翻译缺局部文案/动效反馈；异步回写未核对 `session.id` | 切显隐误清状态栏且受 `busy`/听写阻断；等待期间缺少清晰反馈 | 已有译文同步切换，首次翻译增加 `🌐 翻译中…` 与加载态并校验 `session.id`（已修复） |
| F5 | 第1轮 | 低 | `desktop/study-host.mjs` `handlers.translateQuestion` / `agent/tests/study.test.mjs` | 直接解构 `({text})` 遇 `null` 会抛类型错；单测缺长题干与中止信号用例 | 边界健壮性与回归保障不足 | 改为 `args?.text` 并补充对应单测（已修复） |
| F6 | 第2轮 | 低 | `desktop/study.css` `.study-translate[aria-busy=true]` | 第 1 轮使用的 `fy-pulse` 定义于 `feiyue-surface.css:204` 含 `transform: scale(.8)` | 文字胶囊按钮在加载时会整体缩小抖动 | 改用 `study.css` 既有 `study-speaking` 光圈呼吸动画（已修复） |
| F7 | 第2轮 | 低 | `desktop/study-host.mjs` `translateStudyQuestion` | `signal?.throwIfAborted()` 仅在 `model.memory` 之后检查 | 已中止的信号仍会白白发起一次模型调用 | 在调用 `model.memory` 前增加 `signal?.throwIfAborted()` 并补单测断言（已修复） |

---

## 三、逐轮自审记录

| 轮次 | ① Bug/边界 | ② 流程 | ③ 需求偏离 | ④ 合规/最简 | ⑤ 可优化 | 本轮修正与验证 | 遗留 | 连续达标轮数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 第 1 轮 | F1、F3、F4、F5 | 无 | 无 | F2 | F4（局部加载反馈） | 修正 F1–F5；`study.test.mjs` 16/16 通过 | 无 | 0 |
| 第 2 轮 | F7 | 无 | 无 | 无 | F6（动画去抖动） | 修正 F6–F7；`study.test.mjs` 16/16 通过 | 无 | 0 |
| 第 3 轮 | 无 | 无 | 无 | 无 | 无 | 复读全部改动段与 CSS/HTML 接线，无新发现 | 无 | 1 |
| 第 4 轮 | 无 | 无 | 无 | 无 | 无 | `node --check` 3/3 通过；`study.test.mjs` 16/16 通过 | 无 | 2（达标结束） |

---

## 四、实际执行的验证命令与原样摘要

1. 语法检查（`cwd: g:\selftool\WebCharacter\personal-digital-companion`）：
   - 命令：`node --check desktop/study-host.mjs && node --check desktop/study-ui.mjs && node --check agent/tests/study.test.mjs`
   - 结果：退出码 `0`（无输出，全部通过）。
2. 单元测试（`cwd: g:\selftool\WebCharacter\personal-digital-companion`）：
   - 命令：`node --test --test-timeout=30000 agent/tests/study.test.mjs`
   - 摘要：`tests 16 | pass 16 | fail 0 | cancelled 0 | skipped 0`（含「题干翻译按 AWS 考题背景调用模型并校验中文结果」用例）。
