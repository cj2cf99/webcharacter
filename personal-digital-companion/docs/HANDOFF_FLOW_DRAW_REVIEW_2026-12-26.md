# 绯月 Flow 自主抽卡与独立作品展示页 · 第三方审查交接（Handoff）

- **交接日期**：2026-12-26（JST）
- **仓库与子项目**：`G:\selftool\WebCharacter` / `personal-digital-companion`
- **Git 基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `6584e56`（`feat(feiyue): route busy scene curiosity into background reminder share or nag`）
- **当前状态**：开发区实现、单测、桌面构建、壳测试与隔离 Electron 双入口冷启动首击测试均已通过；**尚未提交 Git，尚未安装至 Windows 正式版，尚未做真实 Google 账号登录后的 Flow 端到端出图/出视频实测**。

---

## 1. 用户原始需求（原样保留，请逐条核对需求偏离）

1. “我现在在agy 中有借助flow作图和视频的能力，现在我要把这个能力迁移给绯月，允许她根据自己的想法进行抽卡”
2. “视频每日一次，图片一小时最多一次。”
3. “对于内容，需要过ai接口扩展prompt并走decision 判断是个基本完备的prompt才能正式用flow走生成”
4. “此部分的prompt需要基础模板保证底线。”
5. “可行，并且授权和授权掉线需要重新授权的情况需要考虑如何让我能方便完成”
6. “同时需要一个独立菜单和展示页面来展示和归纳这些绯月的抽卡作品，需要带上提示词，生成时间，各路参数等方便日后复现和分析”

---

## 2. 本次交付文档与代码清单

### 需求、设计与历史审核文档
- `personal-digital-companion/docs/FLOW_DRAW_REQUIREMENTS.md`（需求定稿）
- `personal-digital-companion/docs/FLOW_DRAW_DESIGN.md`（详细设计）
- `personal-digital-companion/docs/reviews/FLOW_DRAW_DESIGN_REVIEW_2026-12-26.md`（三轮设计审核）
- `personal-digital-companion/docs/reviews/FLOW_DRAW_SELF_AUDIT_2026-12-26.md`（四轮设计自审）

### 新增运行与测试文件（13 个）
| 文件（均位于 `personal-digital-companion/`） | 职责 |
| --- | --- |
| `desktop/flow-draw-templates.json` | 图片与视频两套 5 槽位基础模板、兜底默认句、参考图锚点与避坑底线 |
| `desktop/flow-draw-prompt.mjs` | 绯月起念、按基础模板调用 AI 扩展、本地底线校验、复用 `tryGeminiDecisions` 完备性门控（最多返修 1 次，Decisions 不可用时保守放弃） |
| `desktop/flow-draw.mjs` | 无 Electron 依赖的核心状态机：开关、图片 60m / 视频 JST 自然日配额、串行互斥、授权状态与 `authAlert`/`resumeOn`、连续失败暂停、点数不足仅停视频、作品完整复现元数据 `items[]` 管理、筛选/搜索/分页/保留/清理 |
| `desktop/flow-draw-driver.mjs` | Electron 独立持久化分区 `persist:google-flow` 驱动：域名白名单、去 `Electron` UA、掉线检测、登录窗自动每 2 秒轮询恢复与收起、专属项目复用、模式/参数读取、可选参考图上传、生成等待与成品落盘 |
| `desktop/flow-draw-host.mjs` | Electron 双窗口宿主：托管「Flow 抽卡控制窗」与「Flow 抽卡作品展示页」、IPC 鉴权、Windows 可点击系统通知、回收站与参考图选择器 |
| `desktop/flow-draw-preload.cjs` | 两窗口共用预加载脚本（暴露 `feiyueFlowDraw.run` / `onChanged`） |
| `desktop/flow-draw.html` / `.css` / `-ui.mjs` | 「🎨 Flow 抽卡」控制窗 UI（授权状态、总开关、配额、手动触发、参考图、最近回执、跳转作品页） |
| `desktop/flow-gallery.html` / `.css` / `-ui.mjs` | 「🖼 Flow 抽卡作品」独立展示与复现分析页 UI（顶部归纳统计、多维筛选、关键词搜索、每页 20 条分页、详情复现抽屉、一键复制 Prompt 与复现 JSON、清理未保留） |
| `agent/tests/flow-draw.test.mjs` | 6 项核心单元测试（纯 Node，无真实网络/凭据） |

### 修改既有文件（6 个，最小侵入）
- `desktop/shell.mjs`：挂载 `attachFlowDraw`、`readContext` 只读上下文注入、菜单动作 `flowDraw` / `flowGallery` / 动态热态 `flowAuth`、`onAuthChange` 刷新托盘菜单、气泡提示、热加载清单、`cleanup` 关闭。
- `desktop/menu-layout.json`：顶层热态区增 `flowAuth`（「🔑 Flow 需重新授权」，默认隐藏）；「动画生成器」子菜单末尾增 `flowDraw`（「🎨 Flow 抽卡」）与 `flowGallery`（「🖼 Flow 抽卡作品」）。
- `desktop/source-updates.mjs`：`pages` 登记 `flow-draw.html` 与 `flow-gallery.html`。
- `tools/test-desktop-shell.mjs`：同步「动画生成器」子菜单标签断言。
- `tools/test-menu-first-show-electron.mjs`：新增 `flow` 与 `flowgallery` 冷启动首击用例。
- `docs/DESKTOP_UI_GUIDE.md`：同步菜单结构说明。

---

## 3. 建议重点审查方向

1. **安全与隔离边界**：
   - `desktop/flow-draw-driver.mjs` 的 `persist:google-flow` 分区是否完全不削弱 `shell.mjs` 中 `session.defaultSession` 的离线拦截；
   - 域名白名单 `ALLOWED_HOST_RE`、IPC 发送方校验（`flow-draw-host.mjs`）、文件名正则校验（`FILE_NAME_RE`）、两窗口 CSP（`media-src 'self' file:`）及前端无 `innerHTML` XSS 风险；
   - 是否存在任何绕过 Google 登录或人机验证的代码（严禁绕过）。
2. **核心逻辑与边界 Bug**：
   - `flow-draw.mjs`：`onSubmitted` 扣配额时机是否保证“掉线/门控拒批不扣配额、正式提交才扣配额”；`authAlert` 防打扰逻辑（关闭状态不刷系统通知和菜单红点）；`resumeOn` 恢复开关逻辑；视频 JST 跨日计算；并发/重入保护；
   - `flow-draw-prompt.mjs`：AI 扩展返回异常/缺槽/占位词时的兜底与返修上限；Decisions 返回 `null` 或任一指标未达标时是否严格阻止进入 Flow；
   - `flow-draw-driver.mjs`：Google Flow 页面 DOM 选择器容错性、下载/抓取落盘逻辑、窗口关闭仅隐藏不销毁会话、退出时清理定时器与子窗口。
3. **单人自用与最简化设计**：
   - 检查是否存在过度设计、死代码、重复状态或不必要的复杂抽象；
   - 检查是否误改动了现有 OpenAI 抽卡（`card-draw.*`）或其他无关模块。
4. **复现与分析能力完整性**：
   - 核对 `items[]` 落盘字段与 `flow-gallery-ui.mjs` 展示/筛选/复制逻辑是否完整覆盖：提示词、生成时间（UTC 存 / JST 展）、耗时、触发来源、情绪与想法、模板 5 槽位、是否返修、Decisions 三项评分、Flow 各路参数（模型、宽高比、分辨率、思考等级、视频时长、输出数、消耗点数、参考图、Flow 项目地址）。

---

## 4. 已执行验证与复跑命令

工作目录：`G:\selftool\WebCharacter\personal-digital-companion`（PowerShell 5.1，执行 Electron 测试前须清除 `ELECTRON_RUN_AS_NODE`）

```powershell
# 1. 核心单元测试（实测：6/6 pass，~323ms）
node --test --test-timeout=30000 "agent/tests/flow-draw.test.mjs"

# 2. 桌面 bundle 构建（实测：PASS，~319ms）
node tools/build-desktop.mjs

# 3. 桌面壳回归测试（实测：PASS，~2.2s）
node tools/test-desktop-shell.mjs

# 4. 隔离 Electron 自绘托盘菜单冷启动首击验收（实测：PASS flow | PASS flowgallery，~2.7s）
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
node -e "import {spawnSync} from 'node:child_process'; const bin='desktop/node_modules/electron/dist/electron.exe'; for (const t of ['flow','flowgallery']) { const r=spawnSync(bin,['tools/test-menu-first-show-electron.mjs',t,'tray','html'],{timeout:25000,encoding:'utf8'}); if(r.status!==0){console.error(t,r.stdout,r.stderr); process.exit(r.status||1);} console.log('PASS',t); }"
```

另有 2026-12-26 前置隔离实测：Electron 45.3.4 `persist:google-flow`（去 `Electron` UA）访问 `https://flow.google.com/about` 并点击「使用 Google Flow 创建」成功跳转 `accounts.google.com` 并显示邮箱登录框（`hasEmailInput: true`，`blocked: false`）。

---

## 5. 已知未验证项（需用户真机确认）

1. 用户本人在 Electron 独立会话中输入 Google 账号邮箱并点击“下一步”后的第二道安全校验（若遇 Google 拦截，按设计预案将 `flow-draw-driver.mjs` 切换为本机 Chrome 独立 Profile + CDP）。
2. 真实登录 Google Flow 工作区后的实际生图 / 生视频 DOM 交互、参数抓取与成品落盘。
3. 浅色 / 深色与 360 宽真实肉眼界面观感验收。

---

## 6. 给审查者的说明

- 请遵循单人自用与最简设计原则：把“过度设计 / 可删减”与真实 Bug 同等列出；
- 发现问题请定位到具体文件与行号/模块，并给出可落地的修改建议；
- 审查完成后请将明细审核报告写入 `personal-digital-companion/docs/reviews/FLOW_DRAW_CODE_REVIEW_2026-12-26.md`（不覆盖历史报告）。
