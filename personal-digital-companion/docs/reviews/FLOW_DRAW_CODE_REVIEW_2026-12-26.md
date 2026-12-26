# 绯月 Flow 自主抽卡 · 代码审查报告

- **审核类型**：代码审查（第三方复审，依据 `docs/HANDOFF_FLOW_DRAW_REVIEW_2026-12-26.md`）
- **审核日期**：2026-12-26（JST）
- **基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `6584e56`；本次改动未提交，以文件 SHA-256（前 16 位）为准：
  - `flow-draw.mjs` 5B392E06A3A1D7B8 · `flow-draw-prompt.mjs` 3F3C8E4C8D181C4C · `flow-draw-driver.mjs` 9BB22E535BE61749
  - `flow-draw-host.mjs` F7706C989097DF85 · `flow-draw-ui.mjs` A9166C4A113F86C0 · `flow-gallery-ui.mjs` 1080F820A513A2B2
- **对照依据**：Handoff 第 1 节用户原话 6 条、`docs/FLOW_DRAW_REQUIREMENTS.md`、`docs/FLOW_DRAW_DESIGN.md`
- **审核方式**：逐文件静态阅读（核心状态机、提示词流水线、驱动、宿主、两个 UI、模板、preload、CSP、`shell.mjs`/`menu-layout.json`/`source-updates.mjs` 差异）+ 复跑单测
- **审核中是否改动代码**：否；仅新增本报告。无临时文件。
- **状态**：待用户确认

## 1. 实际执行命令

```powershell
node --test --test-timeout=30000 "agent/tests/flow-draw.test.mjs"
# ✔ 6 项全部通过 · pass 6 · fail 0 · duration_ms 166.5
git diff -- desktop/shell.mjs desktop/menu-layout.json desktop/source-updates.mjs   # 人工审阅
```

未复跑：`build-desktop.mjs`、`test-desktop-shell.mjs`、Electron 冷启动首击（Handoff 已记录通过；本次以静态审查为主，避免改写 bundle）。真实 Google 登录与 Flow 出图未执行（需用户本人账号）。

## 2. 总评分：**72 / 100（有条件通过）**

| 维度 | 分数 | 说明 |
| --- | --- | --- |
| 需求覆盖 | 17/20 | 6 条原话全部有落点；首次开启后静默不运行（F-02）影响“方便授权”体验 |
| 核心逻辑正确性 | 13/20 | 门控拒批后 30 秒循环烧 AI 额度（F-01）、授权探活期间可重入（F-03） |
| 驱动健壮性 | 10/20 | 新成品识别、错误/参数读取均基于整页文本或任意 `img`，真机误判风险高（F-04～F-06） |
| 安全与合规 | 17/20 | 分区隔离、白名单、IPC 校验、CSP、无 `innerHTML`、不绕过人机验证均到位；`importRef` 透传可小幅收紧 |
| 最简设计 | 8/10 | 有一段死代码与少量重复调用 |
| 复现分析能力与 UI | 7/10 | 字段齐全、复制 JSON 完整；参数可信度受驱动读取方式拖累 |

**亮点**：核心模块无 Electron 依赖可单测；配额“正式提交才扣”实现清晰（`chargeQuota` + 幂等）；Decisions 返回 `null` 或缺指标一律保守放弃，满足“基本完备才正式生成”；防打扰 `authAlert` 只在开启/手动时报警；前端全部 `textContent` 渲染；`persist:google-flow` 独立分区不影响 `defaultSession` 离线拦截；检测到人机验证只提示用户处理，不做绕过。

## 3. 发现清单

| 编号 | 级别 | 位置 | 描述与证据 | 影响 | 修改建议 |
| --- | --- | --- | --- | --- | --- |
| F-01 | **高** | `desktop/flow-draw.mjs` L337 `if (!gated.ok)` / L461 `tick()` | 门控拒批（含“Decisions 不可用或冷却中”、扩展格式无效）只 `recordRun` 后返回，不扣配额、不计 `fails`、不退避。`tick` 每 30 秒再次满足条件，重新起念 + 扩展（最多 2 次）+ Decisions | Decisions 冷却/未配置或模型持续给低分时，每小时约 120 轮、数百次 AI 调用，持续消耗额度，且 Decisions 冷却永远等不到恢复 | 增加最简退避：拒批时记 `state.lastAttemptAt = now()`，`tick` 中要求 `now - lastAttemptAt >= 60 分钟`（与图片冷却同口径）；手动触发不受限。补一条单测 |
| F-02 | 中 | `flow-draw.mjs` L462；`flow-draw-ui.mjs` | 初始 `authState = 'unknown'`，`tick` 要求 `=== 'ready'`；开启开关时只在 `required` 时处理。首次使用若未手动点授权徽标，开关开着却永不运行，界面只显示“闲时自主抽卡已开启”。设计 3.2 写“每次打开面板执行探活”，UI 未实现 | 偏离“方便完成授权”；用户以为在跑实际没跑 | 二选一（推荐前者）：① `tick` 放行 `unknown`（`execute` 本身会先 `checkAuth`）；② `power(true)` 且 `unknown` 时调用一次 `checkAuth` |
| F-03 | 中 | `flow-draw.mjs` L264 / L305 | `busy` 在 `await driver.checkAuth()`（含 `loadURL` + 2.5s 等待）之后才置位。此期间手动触发与 `tick` 或两次手动点击都能通过 L264 检查，两条流水线共用同一隐藏 Flow 窗口 | 并发操作同一页面，可能重复提交、双扣配额；单测“串行互斥”覆盖不到该窗口 | 进入 `execute` 后立即 `busy = 'checking'`（UI 的 `STAGE_LABEL` 加一项），把 L264 之后的全部逻辑包进现有 `try/finally` |
| F-04 | 中 | `flow-draw-driver.mjs` L340 `snapshotMediaUrls` | 新成品 = 提交后出现的**任意** `img`（含头像、图标、懒加载历史缩略图）`src` | 真机很可能抓到错误图片落盘为作品 | 只认 `googleusercontent`/`blob:` 且 `naturalWidth >= 512`（视频看 `videoWidth`）的元素；或记录提交前结果卡片数量，等卡片数量增加后取最新一张 |
| F-05 | 中 | `flow-draw-driver.mjs` L429 / L312 | 生成失败/点数不足检测与参数读取都基于整页 `innerText`。项目里只要有一张历史失败卡片（“生成失败”），之后每次提交都会立刻判 `FLOW_GEN_FAILED`，连续 2 次后暂停；历史 Prompt 中的 `16:9`、`4K` 也会被当作本次参数 | 专属项目一旦出现失败记录就会持续失败；复现参数不可信 | 提交前记录这些关键词的出现次数，提交后只把“新增出现”算作本次错误；参数从设置浮层元素内读取（限定在 `trigger` 打开的弹层节点内），读不到就留空，不要用全文正则兜底 |
| F-06 | 中 | `flow-draw-driver.mjs` L97-L121 | 生成全程在 `show: false` 的窗口中进行，未设置 `backgroundThrottling: false`。隐藏页面计时器被节流、`IntersectionObserver` 懒加载可能不触发 | 成品元素可能迟迟没有 `src`，导致 `FLOW_TIMEOUT` | `webPreferences` 加 `backgroundThrottling: false`；真机联调时重点验证隐藏状态下能否拿到成品 |
| F-07 | 低 | `flow-draw-driver.mjs` L54、L72-L90、L476 | `pendingDownload` 从未赋值，`will-download` 接管与 `close()` 中的 reject 均为死代码（实际改用页面内 `fetch` 落盘） | 违背最简设计；误导后续维护 | 删除 `pendingDownload` 与 `will-download` 分支，`will-download` 仅保留一行 `item.cancel()` 或直接不监听；同步设计文档第 2 节“下载接管”描述 |
| F-08 | 低 | `flow-draw.mjs` L212 `pause()` | 连续失败暂停也写入 `resumeOn = true`，之后任一次授权轮询/“刷新状态”成功会经 `markAuthReady` 自动重新开启 | 非授权类暂停被授权恢复“误解除”，失败原因未处理就又跑 | `pause()` 不碰 `resumeOn`（失败暂停只由“恢复运行”按钮解除） |
| F-09 | 低 | `flow-draw-driver.mjs` L222-L248 | 设计承诺“专属项目被删时自动回退新建”未实现；已保存 `projectUrl` 失效时页面无输入框 → 判为“登录态已失效” → 报警；授权窗因 URL 已在 flow 域不重新导航，轮询永远不就绪 | 小概率卡死在“需重授权” | 授权窗口 `openAuthWindow` 始终 `loadURL(FLOW_HOME)`；`ensureProjectPage` 在保存的项目页不可用但首页可用时清空 `projectUrl` 后回首页重进 |
| F-10 | 低 | `flow-draw-driver.mjs` L237 | 新建项目按钮匹配 `/Create/i` 过宽；新建的项目也不会命名为“绯月抽卡”，按名称复用的分支实际只在用户手动改名后才生效 | 误点其他按钮；`projectUrl` 丢失时每次新建项目 | 去掉 `Create`，保留明确文案；名称复用若不打算实现改名就删掉，只依赖 `projectUrl` |
| F-11 | 低 | `flow-draw-host.mjs` L167 | 通用透传 `core.action(type, args)` 让渲染页可直接调 `importRef(任意路径)`，把任意本机文件复制成 `ref.png`，开启参考图时会上传到 Google | 渲染页可信，风险低；但与“仅系统选择器选图”设计不一致 | IPC 层拒绝 `importRef`（只允许 `pickRef` 内部调用） |
| F-12 | 低 | `flow-draw-host.mjs` L87 `checkAuthNow` | `driver.checkAuth` 失败时已回调 `onAuthRequired → markAuthRequired`，宿主又调用一次；`execute` 内同理 | 重复写盘与重复推送 | `checkAuthNow` 去掉失败分支，只保留就绪分支或全交给驱动回调 |
| F-13 | 低 | `flow-draw-driver.mjs` L454；`flow-draw.mjs` `mediaFileName` | 图片固定存为 `.png`，Flow 实际可能返回 JPEG/WebP | 扩展名与内容不符，部分查看器异常 | 按前几字节判断格式；若要保持文件名正则不变，可在页面内用 canvas 转 PNG，或放宽正则到 `png|jpg|webp` |
| F-14 | 低 | `flow-draw.mjs` L438 | 驱动在**图片**生成时检测到点数不足也会抛 `INSUFFICIENT_CREDITS`，结果暂停的是视频，图片继续重试 | 与“点数不足仅停视频”的语义略有偏差，图片会反复失败 | 仅当 `conceived.kind === 'video'` 时暂停视频；图片按普通失败处理 |
| F-15 | 提示 | `shell.mjs` 差异；`flow-draw.mjs` L86/L118；L621 | ① `onNotice` 复用 `cardResult`/`cardResultTimer`，会覆盖 OpenAI 抽卡的气泡结果（可接受，建议注明）；② `notice` 字段 UI 从不显示；③ `void currentJob` 无作用；④ `shell.mjs` 差异混有知识库草稿等其他未提交工作，Handoff 写的“最小侵入 6 文件”与实际工作区不符，提交时需拆分 | 可维护性 | 删除 ③；② 要么在控制窗显示要么删除；提交时只暂存 Flow 相关代码块 |
| F-16 | 提示 | `flow-gallery-ui.mjs` `api.onChanged` | 任何阶段变化（构思/门控/生成）都会整页重拉列表并重建 20 个 `<video>` | 生成过程中作品页闪烁、重复读元数据 | 作品页只在 `busy` 由非空变为空或条目数变化时刷新列表，其余只刷新统计 |

## 4. 需求偏离核对

| 用户原话 | 结论 |
| --- | --- |
| 迁移 Flow 作图/视频能力，绯月按自己想法抽卡 | 已实现（起念 + 驱动）；真机未验证 |
| 视频每日一次，图片一小时最多一次 | 已实现，正式提交才扣，JST 跨日正确；F-03 并发窗口可能双扣 |
| AI 扩展 + Decisions 判断基本完备才生成 | 已实现且保守；F-01 导致拒批后高频重试，属实现缺陷而非需求偏离 |
| 基础模板保证底线 | 已实现（5 槽位兜底 + 底线后缀 + 参考图锚点） |
| 授权与掉线便捷重授权 | 通知可点、热态菜单、横幅、2 秒轮询自动恢复均有；F-02、F-09 削弱了“方便” |
| 独立菜单与展示页，带提示词、时间、各路参数 | 已实现；参数准确性依赖 F-05 修正 |

未发现绕过 Google 登录或人机验证的代码；未发现对 `card-draw.*` 的改动。

## 5. 结论与建议修复顺序

**有条件通过**：真机联调前至少修复 F-01、F-02、F-03；F-04～F-06 在首次真实出图时一并验证和修正；F-07、F-08、F-11、F-12 改动很小，建议顺手处理；其余为可选。

补充单测建议（各 1 条即可）：门控拒批后 60 分钟内 `tick` 不再执行；`checkAuth` 挂起期间第二次 `trigger` 被拒；`authState = 'unknown'` 开启后能进入执行。
