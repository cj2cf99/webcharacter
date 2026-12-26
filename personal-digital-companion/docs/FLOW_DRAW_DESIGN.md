# 绯月 Flow 自主抽卡 · 详细设计

状态：2026-12-26 JST 已完成 Electron 独立会话登录前置实测与多轮自审，待用户确认后进入原型或开发。依据[需求](FLOW_DRAW_REQUIREMENTS.md)（下称 R 编号）。

## 1. 参考依据

| 来源 | 本次遵循或回避 |
| --- | --- |
| `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` | 单人自用、最简设计、紧凑、JST、每页 20、懒加载与失败重试、动效常开 |
| `docs/DESKTOP_UI_GUIDE.md` | `createPanelWindow` + `showPanel`、`fy-panel` / `fy-*` 令牌、有事才出现的热态菜单项、`source-updates.mjs` 登记、冷启动首击验收 |
| `docs/CARD_DRAW_DESIGN.md` | 沿用主进程常驻调度器 + 窗口只做 UI + 无 Electron 依赖核心模块便于单测的拆分方式；与现有 OpenAI `card-draw` 完全解耦 |
| `docs/DECISIONS_API_DESIGN_2026-12-19.md` | 复用 `desktop/ai-gateway.mjs` 的 `tryGeminiDecisions` / `isDecisionsConfigured` 与统一阈值口径（高风险 `noul >= 0.80`、`score >= 2.0`） |
| `docs/AGY_MODEL_SELECTION.md` | 复用现有 AGY 轻量中度模型调用通道，不写死模型版本号 |
| `docs/DEVELOPMENT.md`「Windows 重启后菜单弹窗首击可见性」 | 菜单与气泡拉起窗口统一走 `showPanel`，不靠定时器掩盖 |
| 备忘录索引 `docs/TASK_TEMPLATE_PREVIEW.md` | 未发现独立全局或桌宠开发设计备忘录，记为缺失 |

## 2. 架构与目录

采用「核心逻辑与 Electron/浏览器驱动解耦」的最简结构，无新增数据库或外部服务依赖：

| 文件（`desktop/`） | 职责 |
| --- | --- |
| `flow-draw.mjs` | 核心状态机与调度器：开关、配额校验（图片 60m 滑动窗 / 视频 JST 自然日）、串行锁、授权状态与自动恢复意图（`resumeOn`）、连续失败暂停、成品元数据与清理。不引用 Electron，便于纯 Node 单测 |
| `flow-draw-prompt.mjs` | 起念与提示词流水线：收集绯月情绪/日记/此刻所想/记忆摘要 → 加载基础模板 → 调用 AI 接口按模板扩展 → 本地底线校验补缺 → 调用 `tryGeminiDecisions` 完备性门控（最多返修 1 次） |
| `flow-draw-templates.json` | 图片与视频两套基础模板、必填底线槽位与兜底默认句、质量避坑约束，改文件即生效 |
| `flow-draw-driver.mjs` | Google Flow 浏览器会话与页面自动化：管理持久化登录会话、授权/掉线检测、登录窗口拉起与自动收起、切图片/视频模式、可选上传参考图、填提示词、在设置弹层内读取参数、触发生成并在已授权会话内抓取成品字节按真实格式落盘 |
| `flow-draw-host.mjs` | Electron 宿主装配：托管「Flow 抽卡控制窗」与「Flow 抽卡作品展示窗」两个独立窗口、IPC 注册、回收站、气泡与系统通知回调、热态菜单项联动、闲时钩子接入 |
| `flow-draw-preload.cjs` | 两窗口共用的预加载脚本，暴露 `run(action, args)` 与 `onChanged` |
| `flow-draw.html` / `.css` / `flow-draw-ui.mjs` | 「Flow 抽卡」控制面板（授权、开关、配额、手动触发、参考图、最近日志、直达作品页） |
| `flow-gallery.html` / `.css` / `flow-gallery-ui.mjs` | 「Flow 抽卡作品」独立展示与归纳分析页面（筛选、搜索、统计归纳、分页、详情复现与一键复制、保留与清理） |

修改既有文件（最小侵入）：
- `shell.mjs`：挂载 `attachFlowDraw`（注入 `readContext()` 只读读取 `emotion.expression().word`、`diary.pages(day)` 经 `stripNewsDiaryBlocks` 过滤后的摘要、`diary.nags()` 与 `curiosity-last.json`，复用既有模块不重复解析）；菜单动作 `flowDraw`、`flowGallery` 与动态热态动作 `flowAuth`（仅 `authAlert === true` 时显示，并在 `onAuthChange` 回调中主动调用 `if (tray) menu()` 刷新菜单）；气泡链增加 Flow 提醒；热加载清单加 `flow-draw.html` 与 `flow-gallery.html`；`cleanup` 时关闭。
- `menu-layout.json`：顶层热态区增加 `{"action":"flowAuth","label":"Flow 需重新授权","icon":"🔑","tone":"hot"}`（动态隐藏）；「动画生成器」末尾增加 `{"action":"flowDraw","label":"Flow 抽卡","icon":"🎨"}` 与 `{"action":"flowGallery","label":"Flow 抽卡作品","icon":"🖼"}`。
- `source-updates.mjs`：`pages` 登记 `'flow-draw.html':['feiyue-surface.css','flow-draw.css','flow-draw-ui.mjs']` 与 `'flow-gallery.html':['feiyue-surface.css','flow-gallery.css','flow-gallery-ui.mjs']`。
- 同步文档与既有测试：`desktop/README.md`（入口说明）、`docs/DESKTOP_UI_GUIDE.md`（菜单结构）、`tools/test-desktop-shell.mjs`（更新 L185「动画生成器」子菜单标签断言并校验 `flowAuth` 默认隐藏）、`tools/test-menu-first-show-electron.mjs`（加入 `flowDraw` 与 `flowGallery` 首击验收）。

## 3. 授权与授权掉线便捷重授权设计（R9）

### 3.1 浏览器会话选型（已做前置实测）
- **主方案（首选）**：Electron 独立持久化分区 `session.fromPartition('persist:google-flow')`。
  - 与 `session.defaultSession`（全拦截离线）完全隔离；仅在该分区内放行 `flow.google.com`、`labs.google`、`accounts.google.com`、`*.googleusercontent.com`、`*.gstatic.com`、`*.googleapis.com`、`*.google.com` 等必需域名。
  - 将该分区的 `User-Agent` 去除 `Electron/x.x` 标识（实测为标准 `Chrome/156.0.8078.100` UA）。
  - **2026-12-26 隔离实测结果**：在 Electron 45.3.4 下，独立分区访问 `https://flow.google.com/about` 并点击「使用 Google Flow 创建」成功跳转至 `https://accounts.google.com/v3/signin/identifier`，页面正常呈现邮箱输入框（`hasEmailInput: true`，`blocked: false`）。注：输入邮箱点击“下一步”后的第二道安全校验仅能在用户本人首次登录时实测。
- **应急切换预案（第一期不编写代码，避免死代码与过度设计）**：仅当用户首次实机输入邮箱后被 Google 二次校验拒绝时，再将 `flow-draw-driver.mjs` 内部实现切换为“独立用户数据目录拉起本机 Chrome/Edge + Node 24 原生 WebSocket CDP”，保持上层接口与授权体验不变。
- **专属项目复用**：首次新建项目后将其 `/project/<uuid>` URL 写入 `state.json` 的 `projectUrl` 复用，避免每次抽卡新建空项目污染用户的 Flow 项目列表（若项目失效/被删则自动回退首页新建并更新 `projectUrl`）。

### 3.2 掉线判定条件
在每次打开面板、执行前置探活或自动化操作期间，命中以下任一情况即判定 `authState = 'required'`：
1. 页面跳转至 `accounts.google.com` 或登录认证页；
2. 停留在 `https://flow.google.com/about` 落地页且出现「使用 Google Flow 创建」/未登录入口，或后台 `batchexecute` 返回 HTTP `401`；
3. 页面出现 Google 会话过期、重新验证或人机校验提示。

一旦判定 `authState = 'required'`：
- 立即中止当前任务，**不扣图片/视频配额**；
- 若自动抽卡原为开启，记录 `resumeOn = true` 并暂停自动调度；
- **提醒边界（防打扰）**：仅当“自动抽卡原为开启”或“本次由用户手动触发抽卡”时，置 `authAlert = true`，触发系统通知、头顶提醒与右键菜单顶层热态入口（通过 `onAuthChange` 触发 `if (tray) menu()`）；若用户从未开启自动抽卡，只在面板内安静提示“未授权，点击登录”，不弹系统通知、不挂菜单红点。

### 3.3 便捷授权入口 + 自动检测恢复闭环
1. **头顶气泡提醒 + 可点击系统通知**：现有 `thoughtOverlay` 为点击穿透展示条，不改动其穿透行为，仅展示“Flow 授权已掉线，请重新登录”；同时发出一条轻量 Windows 系统通知（`Electron.Notification`，仅 `authAlert` 由 `false` 变为 `true` 时发 1 次，避免刷屏），**点击通知直接拉起授权窗口**。
2. **右键菜单顶层热态入口**：托盘/角色右键菜单第一层临时出现带呼吸点的「🔑 Flow 需重新授权」（与既有 `pendingCheck` / `continueNag` 相同机制，仅 `authAlert === true` 时显示，状态变更时由 `shell.mjs` 调用 `if (tray) menu()` 刷新，授权恢复后自动消失），点击直达授权窗口。
3. **Flow 抽卡面板顶部高亮横幅**：醒目状态条 + 「立即登录 / 重新授权」按钮，点击弹出授权窗口。

**授权窗口自动恢复流程**：
1. 点击上述任一入口，立刻将 Flow 窗口切换为**前台可见、置顶聚焦**（1120×760），导航到 `https://flow.google.com/`，窗口标题明确提示「绯月 · Google Flow 授权（登录后自动恢复）」。
2. 用户正常完成 Google 账号登录（或通过安全验证）进入 Flow 工作区。
3. 后台每 2 秒检查一次当前 URL 与页面状态：当 URL 位于 `https://flow.google.com/`（非 `/about`、非 `accounts.google.com`）且工作区主界面元素（如创作输入框或项目列表）出现时：
   - 自动将 `authState` 置为 `'ready'`；
   - 自动隐藏（后台常驻）或关闭授权视图；
   - 若 `resumeOn === true`，自动恢复抽卡总开关并清零暂停原因；
   - 弹出轻量气泡提示“Flow 授权已恢复~”。
4. 同时在面板提供「我已登录，刷新状态」按钮，方便极端情况下手动触发一次即时核验。

## 4. 想法 → 模板扩展 → Decisions 门控流水线（R2–R5）

```
[1. 绯月起念]
  输入：情绪状态 + 近期日记/此刻所想/记忆摘要 + 当前 JST 时段 + 最近 10 次已抽主题（去重）
  输出：{ idea: "一句绯月口吻想法", kind: "image"|"video", useRef: boolean }
        │
        ▼
[2. 按基础模板扩展 Prompt]（复用 AGY 轻量中度模型）
  读取 desktop/flow-draw-templates.json 对应 image/video 模板
  输出结构化槽位 JSON + 合成后的完整英文/双语 Prompt
        │
        ▼
[3. 本地底线校验与兜底补齐]
  若 AI 返回无法解析为合法结构化 JSON，直接判定扩展失败并计入返修（最多 1 次）或放弃，绝不将残缺原文送入 Flow；
  解析成功后检查必填 5 槽位是否非空、长度是否过短、是否含占位词；
  缺槽自动填入模板默认底线句并重新拼接；若开启参考图自动附加角色一致性锚点句
        │
        ▼
[4. Gemini Decisions 完备性门控]（复用 ai-gateway.mjs -> tryGeminiDecisions）
  单次调用 tryGeminiDecisions({ input, questions }, { signal, purpose: 'Flow 抽卡提示词门控' })：
    - complete: { type: 'noul', instructions: '主体、场景、视觉细节（视频含动作与运镜）是否基本完备？' } → 要求 answers.complete.noul >= 0.80
    - coherent: { type: 'noul', instructions: '描述是否连贯无矛盾、无空洞占位或乱码？' } → 要求 answers.coherent.noul >= 0.75
    - quality_score: { type: 'score', instructions: '评估提示词用于生成画面/视频的细节丰富度与可执行性。',
        criteria: ['空洞残缺不可用','要素勉强但细节匮乏','要素完备可直接生成','细节精准且极具画面感'] }
        → 要求 answers.quality_score.score >= 2.0
  ├─ 全部达标（三项均返回有效数值且达阈值）──► [5. 进入 Flow 正式生成]
  ├─ 未达标且返修次数 == 0 ──► 将缺陷反馈给 AI 返修扩展 1 次 ──► 回到 [3][4]
  └─ 返修仍未达标 / Decisions 返回 null（未配置、冷却或网络异常）──► 放弃本次（记录原因，不扣配额）
```

### 基础模板结构（`desktop/flow-draw-templates.json`）
- `image`：
  - 必填槽位：`subject`（主体与神态服饰）、`scene`（场景环境）、`composition`（构图与机位）、`lighting`（光影与色彩氛围）、`style`（画风与质感）
  - 固定底线：质量增强词 + 避坑约束（无水印/无乱码文字/无畸形肢体）；开启参考图时附加主体外貌锁定句。
- `video`：
  - 必填槽位：`opening`（起始画面与主体）、`action`（单一连贯主动作演进）、`camera`（平滑运镜）、`atmosphere`（环境微动态与光影变化）、`consistency`（风格与主体连贯约束）
  - 固定底线：单镜头聚焦、避免多场景硬切与主体漂移。

## 5. 频率配额与调度（R6–R7、R11）

- **配额规则**：
  - 图片：记录最近一次正式发起时间戳 `lastImageAt`，须满足 `now - lastImageAt >= 3600_000`（滑动 60 分钟最多 1 次）。
  - 视频：记录最近一次正式发起的东京日期 `lastVideoDay`（`YYYY-MM-DD`，`Asia/Tokyo`），须满足 `lastVideoDay !== todayJst(now)`（每日最多 1 次）。
- **调度周期**：
  - 主进程常驻 30 秒轻量检查：
    1. 若 `busy`、已暂停、`authState === 'required'`、或总开关未开 → 跳过（`unknown` 态放行由执行前探活判断）；
    2. 若自动模式上次因门控拒批记录了 `lastAttemptAt` 且未满 60 分钟退避期 → 跳过（防连续烧 AI 额度；手动触发不受限）；
    3. 确认绯月处于闲时（复用 `shell.mjs` 闲时判断：不打断专聊、语音听写、全屏、忙碌工作）；
    4. 计算当前可用配额集合 `allowedKinds`（图片满足 60 分钟冷却加入 `'image'`，视频未用今日配额且未因点数不足暂停加入 `'video'`）；为空则跳过；
    5. 将 `allowedKinds` 传入「绯月起念」步骤：由绯月结合当前想法自然决定 `'image'` 或 `'video'`（仅当想法确实适合动态画面且 `'video'` 在 `allowedKinds` 中时才选视频，否则选图片；若 `allowedKinds` 仅剩 1 项则直接限定为该项）；
    6. 进入「模板扩展 → Decisions 门控 → Flow 生成」串行流水线。
- **失败与点数保护**：
  - 登录/授权类问题：立即切 `authState = 'required'` 并暂停（保留 `resumeOn`），不计入连续失败，不扣配额。
  - 点数不足（视频）：立即暂停视频开关并气泡提示，不影响 0 点数图片。
  - 其他失败（DOM 变化、下载超时、网络错误）：计入 `fails`，连续 2 次暂停并提示具体原因。
  - 退出绯月：中止在途任务，若未落盘记为失败，重启后不自动重发。

## 6. 本机数据与目录（R10）

不涉及 D1、KV。

| 位置 | 内容 |
| --- | --- |
| `<资料目录>/flow-draw/state.json` | 开关、暂停原因、`resumeOn`、授权状态、`authAlert`、`projectUrl`（专属 Flow 项目地址）、`lastImageAt`、`lastVideoDay`、是否启用参考图、近期已抽主题摘要（最多 20 条）、作品完整元数据数组 `items`（结构见下方）。原子写盘 |
| `<资料目录>/flow-draw/ref.png` | 可选单张默认参考图副本（通过系统文件选择器选入后复制保存，避免原路径移动/删除失效且免除路径校验风险） |
| Electron `persist:google-flow` 分区数据 | 持久化 Google 登录会话，严禁写入日志或 Git |
| `<图片文件夹>/绯月Flow抽卡/图片/` | `YYYYMMDD-HHmmss.(png\|jpg\|webp)`（东京时间，按真实字节魔数保存） |
| `<图片文件夹>/绯月Flow抽卡/视频/` | `YYYYMMDD-HHmmss.mp4`（东京时间） |

### 单条作品复现与分析元数据（`items[]`）
```json
{
  "name": "20261226-213000.png",
  "kind": "image",
  "createdAt": "2026-12-26T12:30:00.000Z",
  "durationMs": 18400,
  "source": "auto",
  "keep": false,
  "mood": "惬意",
  "idea": "刚整理完冬夜记录，想画一盏暖黄纸灯落在雪檐下",
  "slots": { "subject": "...", "scene": "...", "composition": "...", "lighting": "...", "style": "..." },
  "prompt": "final prompt sent to Google Flow...",
  "revised": false,
  "decisions": { "complete": 0.91, "coherent": 0.88, "qualityScore": 2.6 },
  "params": {
    "model": "Nano Banana 3",
    "aspectRatio": "16:9",
    "resolution": "2K",
    "thinkingLevel": "中",
    "videoDuration": "",
    "outputCount": 1,
    "creditsCost": 0,
    "usedRef": false,
    "refLabel": "",
    "projectUrl": "https://flow.google.com/project/..."
  }
}
```

## 7. 页面 IPC 与双窗口界面设计（R1、R7–R10、R12）

IPC `flow-draw:action`（仅限 `flow-draw.html` 或 `flow-gallery.html` 主帧调用），状态变化经 `flow-draw:changed` 同步推送给两窗口：
- `state`：开关、授权状态、暂停原因、图片冷却倒计时、今日视频配额（`0/1`）、当前阶段（空闲 / 构思中 / 扩展与门控中 / Flow 生成中）、参考图配置、最近一次门控/失败摘要、图片/视频/已保留统计与可用模型归纳清单。
- `power(on)` / `resume()` / `openAuth()` / `openFlowWindow()` / `checkAuth()` / `openGallery()` / `openControl()`
- `trigger(kind)`：手动触发 `'image'` 或 `'video'`（走完整流水线，受配额限制）。
- `setRef({ enabled })` / `pickRef()`：开关默认参考图，或打开系统文件选择器挑选单张参考图并复制到 `<资料目录>/flow-draw/ref.png`。
- `list({ kind, keep, model, source, q, page })`：按新到旧每页 20 条，支持按类型（`all`/`image`/`video`）、保留状态（`all`/`kept`/`unkept`）、模型名、触发来源（`all`/`auto`/`manual`）筛选与关键词搜索（匹配 `idea`/`prompt`/`mood`/`params.model`），返回文件 `file:` URL、完整复现字段与总条数。
- `keep({ name, keep })` / `unchecked()` / `clean(names)`：保留勾选与确认后移入回收站（文件名严格校验为 `YYYYMMDD-HHmmss.(png|mp4)`，同时清理 `items` 中对应记录）。

两窗口 CSP 均为：`default-src 'self'; img-src 'self' file: data:; media-src 'self' file:; object-src 'none'; base-uri 'none'`（显式放行 `media-src 'self' file:` 以播放本机 `.mp4` 成品）。

### 窗口 A：`flow-draw.html`（Flow 抽卡控制窗，640×560，最小 360×440）
- **顶部授权提醒条**（未授权/掉线时醒目展示）：「Flow 授权已失效，点击一键重新登录」按钮。
- **核心控制区**：总开关、图片冷却倒计时、今日视频（0/1）、手动「抽一张图」「抽一段视频」图标按钮、默认参考图开关与选图、「查看 Flow 窗口」「打开作品页」按钮。
- **实时状态与最近一次摘要**：当前执行阶段、最近一次起念/门控/失败简要回执。

### 窗口 B：`flow-gallery.html`（Flow 抽卡作品独立展示与分析页，1040×760，最小 360×480）
- **顶部归纳统计条**：总数、图片数、视频数、已保留数，以及「打开抽卡控制」快捷按钮。
- **筛选与搜索栏**：全部/图片/视频分段页签、保留状态筛选、模型下拉筛选、触发来源（全部/自主/手动）筛选、关键词搜索框。
- **作品网格（每页 20 条）**：缩略图或视频静音预览 + 类型/模型/点数微徽标 + 绯月一句话想法（最多 3 行省略）+ JST 生成时间 + 保留星标开关。
- **详情复现抽屉/弹层**（点击卡片展开）：大图预览或完整视频播放器；结构化展示生成时间（JST）、耗时、触发来源与当时情绪、绯月想法、最终 Prompt（附「复制 Prompt」）、模板 5 槽位折叠区、Decisions 三项评分（`complete`/`coherent`/`qualityScore`）、Flow 各路参数表（模型、宽高比、分辨率、思考等级、时长、输出数、点数、参考图、项目链接）及「复制完整复现 JSON」按钮。
- **底栏**：分页切换（上一页 / 下一页）+ 一键清理未保留（确认数量后移入回收站）。

## 8. 验证计划

| 层次 | 内容 |
| --- | --- |
| **前置实测（已完成）** | 已隔离验证 Electron 45.3.4 `persist:google-flow` 打开 `https://flow.google.com/about` 并跳转 `accounts.google.com` 正常呈现邮箱登录框（`hasEmailInput: true`，`blocked: false`）；输入邮箱后的第二道安全校验待用户首次实机登录确认 |
| **单测 `agent/tests/flow-draw.test.mjs`** | 基础模板槽位补齐；AI 扩展 + Decisions 门控（通过 / 返修 1 次通过 / 返修仍不过放弃 / Decisions 不可用保守放弃）；图片 60 分钟窗口与视频 JST 跨日重置；串行互斥；掉线不扣配额 + `resumeOn` 自动恢复；连续 2 次失败暂停；清理仅移走清点的未保留文件 |
| **隔离 Electron 验收** | 菜单冷启动首击、浅深色与 360 宽布局、授权掉线气泡与热态菜单联动 |
| **真实 Flow 联调** | 用户完成一次真实授权登录 → 实测 1 张图与 1 段视频完整生成并下载落盘 → 模拟掉线验证一键重授权自动恢复 |

## 9. 风险与最简检查

- **主要风险**：
  1. Google 登录页二次拦截 Electron 内置浏览器（邮箱输入框已实测通过，但“下一步”校验仅能由用户首次登录实测）→ 若遇拦截则将 `flow-draw-driver.mjs` 切换为本机 Chrome 独立 Profile + CDP 应急预案。
  2. Google Flow 前端 DOM/文案更新 → 所有选择器集中在 `flow-draw-driver.mjs` 一处维护，支持“查看 Flow 窗口”直接观察，连续 2 次失败自动暂停。
- **最简检查**：不引入 Playwright/数据库/多账号/手写表单；直接复用 `ai-gateway.mjs` 的 AGY 轻量模型与 `tryGeminiDecisions`、复用 `feiyue-surface.css` 与 `panel-window.mjs`。
