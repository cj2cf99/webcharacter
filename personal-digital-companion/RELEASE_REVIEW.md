## 2027-01-01 绯月 X 视频管理：卡片紧凑化（1/4 面积）与每页 30 条（5×6）

状态为**已安装、独立常驻重启复测通过，Git 已推送，花园登记已入队**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：「视频管理这里的展示内容紧凑化，单个内容的展示面积缩小为当前的1/4,每一页展示内容提高到30（5X6）个」。
- **核心变更**：
  - `desktop/x-video.mjs`：`PAGE_SIZE` 由 `8` 提升至 `30`。
  - `desktop/x-video.css`：`.lib-grid` 改为固定 5 列紧凑网格（`repeat(5, minmax(0, 1fr))`，间距 `5px`，`<=560px` 回退 2 列）；缩小卡片内边距、缩略图角标、播放浮钮、标题/时间/徽标字号与入场步进延迟（`10ms`），操作栏收紧为单行 `20px` 高度。
  - `desktop/x-video-ui.mjs`：底部操作栏改为单行图标按钮（`▶`/`📖`、`📂`、`📋`、`📦`，保留完整 `title` 与可访问性文本），精简角标与文章统计徽标。
  - `agent/tests/x-video.test.mjs`：分页用例更新为每页 30 条（31 条分 2 页 `[30, 1]`）。
- **数据库与配置兼容性**：纯代码发布，不改表结构与配置（按规则跳过数据库备份）。

### 基线、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `3d929b9`，本次提交并推送 `aff7209`。
- **回退方案**：退出绯月等待 5 秒后，从 `3d929b9` 还原 `desktop/x-video.mjs`、`desktop/x-video-ui.mjs`、`desktop/x-video.css` 及 `output/desktop-bundle/x-video-ui.mjs`、`output/desktop-bundle/x-video.css` 并通过 `explorer.exe` 拉起快捷方式重启。
- **实测验证**：
  - `node --test --test-timeout=30000 agent/tests/x-video.test.mjs` **39/39 通过**。
  - `node --test --test-timeout=30000 agent/tests/x-article.test.mjs` **7/7 通过**。
  - **正式版同步与常驻启动验收（2027-01-01 21:00 JST）**：已同步 3 个 `desktop/` 文件与 2 个 `output/desktop-bundle/` 文件并校验 SHA-256 全部一致；停止旧进程等待 5 秒确认进程归零且 `8765` 端口释放，清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起正式安装版快捷方式；独立命令复测主进程 **PID `23132`**（`electron.exe` 共 5 进程）存活，`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队）**：核对线上基线修订 `302`（`绯月（桌面精灵）` `#61` 当前版本 `37.9`），变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `cd0b23e74c6a2ae8540c8876c140823ce5e1f834`，未 push 主站），经用户明确确认后通过 `POST /v1/batches` 入队（`2027-01-01T12:04:52.536Z`，队列第 1 位）：
  - 批次编号：`feiyue-xvideo-compact-grid-20270101`
  - 确认摘要：`754624785acf26385242da26ab4aefff15897b38c1576043048d1490f0bfe10d`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#173` / 明细 `#283`，版本 `37.9 → 38.0`。
- **未完成验证**：真实 Electron 窗口内 5×6 卡片视觉效果与操作交互待用户实机确认。

---

## 2027-01-01 绯月本地视频管理：默认原名、记忆上次文件夹与多文件批量移入

状态为**已安装、独立常驻重启复测通过，花园登记已完成并签收，Git 已同步**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：
  1. 「默认先选择视频，视频原名称即默认名称」
  2. 「需要自动记录上一次的加载文件夹，并且支持多文件一起选择加载，多文件时不支持名称编辑。」
- **核心变更**：
  - `desktop/x-video.mjs`：`state.json` 新增 `lastLocalDir` 字段，兼容旧记录；新增 `getLastLocalDir()`（目录不存在时回退为空）与 `setLastLocalDir(dir)`（校验有效目录后持久化）。
  - `desktop/x-video-host.mjs`：`pick-local-video` 开启 `multiSelections`、传入 `defaultPath` 并记录首文件目录、返回 `{ files }`；`add-local` 接收 `{ paths, name }` 并逐项校验均来自本次选择，多文件时强制忽略 `name` 按原名批量移入并汇总结果。
  - `desktop/x-video.html` / `desktop/x-video-ui.mjs` / `desktop/x-video.css`：单文件默认填入原名、光标置于末尾且留空回退原名；多文件展示紧凑滚动文件列表并隐藏禁用名称输入框，按钮显示 `✓ 批量移入 (N)`。
  - `agent/tests/x-video.test.mjs`：更新宿主测试覆盖多文件、目录记忆与重启持久化。
- **数据库与配置兼容性**：纯代码发布，不改表结构（按规则跳过数据库备份）。

### 基线、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `39d7c37`。
- **回退方案**：退出绯月等待 5 秒后，从本次备份目录或 `39d7c37` 还原 `desktop/x-video{,-host,-ui}.{mjs}`、`desktop/x-video.{html,css}` 及 `output/desktop-bundle/x-video.{html,css}`、`output/desktop-bundle/x-video-ui.mjs` 并经桌面快捷方式重新拉起。
- **实测验证**：
  - `node --check`：`x-video.mjs`、`x-video-host.mjs`、`x-video-ui.mjs` 均通过。
  - `node --test --test-timeout=20000 personal-digital-companion/agent/tests/x-video.test.mjs` **39/39 通过**。
  - `node --test --test-timeout=20000 personal-digital-companion/agent/tests/x-article.test.mjs` **7/7 通过**。
  - **正式版同步与常驻启动验收（2027-01-01 19:43 JST）**：旧主进程（PID `33864`）已退出并等待 5 秒确认进程归零、`8765` 端口释放；已同步 5 个 `desktop/` 文件与 3 个 `output/desktop-bundle/` 文件并校验 SHA-256 全部一致（`x-video.mjs`: `F4D183C7E153`、`x-video-host.mjs`: `D16A532FBDBD`、`x-video.html`: `AF73141E7B95`、`x-video-ui.mjs`: `6AC91983F84E`、`x-video.css`: `C47D4CC795A9`）；清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起桌面快捷方式 `绯月桌宠.lnk`；独立命令复测新主进程 **PID `29456`** 存活（启动 `2027-01-01 19:43:51 JST`，端口 `8765` 归属 PID `29456`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已完成并签收）**：核对线上基线修订 `298`（`绯月（桌面精灵）` `#61` 当前版本 `37.6`），变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `6912070232854f31b31c61c393450e43b9640b3f`，未 push 主站），经 `POST /v1/batches` 入队后已核对完成（修订 `299`、`2027-01-01T10:47:45.487Z`）并完成 `ack` 签收（`2027-01-01T10:47:47.656Z`）：
  - 批次编号：`feiyue-local-video-batch-20270101`
  - 确认摘要：`73b17e883f5fcfff494c94b14ea94a51a51e55ece2feb5d2606fb32613741e08`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#169` / 明细 `#279`，版本 `37.6 → 37.7`。
- **未完成验证**：真实 Electron 窗口点击、多文件批量移入与记忆目录实机效果待用户确认。

---

## 2027-01-01 绯月 X 视频管理新增个人本地视频管理

状态为**已安装、独立常驻启动并复测通过，花园登记已完成并签收**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：「我需要建立一个自己的视频管理放到本地的X视频管理中，仅有名称，没有地址，不需要归档，但是需要移动到X视频统一管理地址中」。
- **核心变更**：
  - `desktop/x-video.mjs`：新增 `addLocal({ sourcePath, name })`，将本地视频移动到 `downloadRoot`（同盘 `renameSync`，跨盘 `EXDEV` 异步复制并校验大小后重命名再删源文件）；记录为 `kind: 'local'`、`url: ''`、`archivedAt: null`，复用 `ffmpeg` 抽首帧并写入 `catalog.json`；`syncCatalog()` 允许无 `url` 的 `local` 条目恢复；`archive(id)` 拒绝归档 `local` 条目。
  - `desktop/x-video-host.mjs` / `desktop/x-video-preload.cjs`：新增 IPC `pick-local-video` 与 `add-local`（仅允许提交刚才经文件选择框选中的路径）。
  - `desktop/x-video.html` / `desktop/x-video-ui.mjs` / `desktop/x-video.css`：「已下载」视图工具条新增 `➕ 本地视频` 按钮与命名弹窗；本地视频卡显示 `📁 本地` 徽标，不渲染 `📦 归档` 按钮，保留播放、打开所在文件夹、复制地址、搜索与分页。
  - `agent/tests/x-video.test.mjs`：新增本地视频核心与宿主 `add-local` 路径校验 2 条测试。
- **数据库与配置兼容性**：纯代码发布，不改表结构与配置，无业务库变更（按规则跳过数据库备份）。

### 基线、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `c5e31a4`；正式版安装目录 6 个目标文件经核对与 `HEAD` 内容一致。
- **回退方案**：退出绯月等待 5 秒后，从备份或 `c5e31a4` 还原 `desktop/x-video{,-host,-ui}.{mjs}`, `x-video-preload.cjs`, `x-video.{html,css}` 及 `output/desktop-bundle/x-video.{html,css}`, `x-video-ui.mjs` 并通过桌面快捷方式重新拉起。
- **实测验证**：
  - `node --check` 4 个 JS/CJS 文件均通过。
  - `node --test --test-timeout=20000 personal-digital-companion/agent/tests/x-video.test.mjs` **39/39 通过**。
  - `node --test --test-timeout=20000 personal-digital-companion/agent/tests/x-article.test.mjs` **7/7 通过**。
  - **正式版同步与常驻启动验收（2027-01-01 19:30 JST）**：旧进程（PID `22800`）已退出并等待 5 秒确认进程归零且 8765 端口释放；已同步 6 个 `desktop/` 文件与 3 个 `output/desktop-bundle/` 文件并校验 SHA-256 全部一致（`x-video.mjs`: `D830D4E952BE`、`x-video-host.mjs`: `6510D151BECF`、`x-video-preload.cjs`: `B4C8448D19ED`、`x-video.html`: `DDA8F728290C`、`x-video-ui.mjs`: `AD12FF0C515B`、`x-video.css`: `E1C5889FD2CA`）；清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起桌面快捷方式 `绯月桌宠.lnk`；独立命令复测新主进程 **PID `33864`** 存活（启动 `2027-01-01 19:30:31 JST`，端口 `8765` 归属 PID `33864`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已完成并签收）**：核对线上基线修订 `297`（`绯月（桌面精灵）` `#61` 当前版本 `37.5`），变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `1af86811a3f608d0fbdffc0eb41140a3598a01c6`，未 push 主站），经 `POST /v1/batches` 入队后已核对完成（修订 `298`、`2027-01-01T10:31:54.211Z`）并完成 `ack` 签收（`2027-01-01T10:31:54.729Z`）：
  - 批次编号：`feiyue-local-video-20270101`
  - 确认摘要：`3f4ed20731079ae3ee614681e43520764820ac6683e758801a7537bbc643f2e5`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#168` / 明细 `#278`，版本 `37.5 → 37.6`。
- **未完成验证**：真实 Electron 窗口点击、浅/深色与 360px 实机视觉检查、真实跨盘视频移动待用户实机确认。

---

## 2026-12-28 绯月陪我学习：题库 AI 解析与整体进度展示

状态为**已安装、独立常驻启动并复测通过，花园登记已入队待回执**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：
  1. 在题库练习与复盘页「添加评论」下方增加走 AI 接口的「AI 解析」按钮，输入题干与解析（附带选项与正确答案），输出中文要点、正确答案解析，并逐项解析错误答案及其本身原有功能。
  2. 在题库详情页展示整体进度：训练过 / 没训练过 / 总数。
- **核心变更**：
  - `desktop/study-host.mjs`：新增 `explainStudyQuestion` 与 `explainQuestion` IPC 处理器，复用 `model.memory`（`aiPriority: 6`）以结构化 JSON Schema 输出 `keyPoints`、`correctAnalysis` 及 `wrongOptions`（含 `option`、`ownFunction`、`whyWrong`），含空值、长度、中止信号及中文输出校验。
  - `desktop/study-store.mjs`：`material(id)` 针对题库启用题合并线上已作答记录（`m.attempted`）与本机已知记录（`seenQuestions()`），按题目去重返回 `trained` 与 `untrained`。
  - `desktop/study-ui.mjs`：刷题出结果后及复盘页在「题目评论 / + 添加评论」正下方新增「✨ AI 解析」按钮与可折叠分层结果面板（当前场次内存缓存，离开清空）；题库详情页顶部横幅右侧新增整体进度统计（训练过 / 没训练过 / 总数、完成百分比与动效进度条）。
  - `desktop/study.css`：新增 `.study-ai-*` 解析按钮/面板样式（两列 Grid 对齐错误选项标签与说明）及 `.study-progress*` 整体进度块与进度条入场动效。
  - `agent/tests/study.test.mjs`：新增 AI 解析与题库整体进度（含线上与本机去重、归档题排除）单测。
- **数据库与配置兼容性**：纯代码发布，不改 `study.sqlite` 表结构，无业务库变更（按规则跳过数据库备份）。

### 基线、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `69e6f18`。
- **回退方案**：退出绯月等待 5 秒后将 `desktop/study-{host,store,ui}.mjs`、`desktop/study.css` 及 `output/desktop-bundle/study-{ui.mjs,css}` 回退至 `69e6f18` 并经桌面快捷方式重新拉起。
- **实测验证**：
  - `node --check desktop/study-host.mjs; node --check desktop/study-store.mjs; node --check desktop/study-ui.mjs` 全部通过。
  - `node --test --test-timeout=30000 agent/tests/study.test.mjs` **19/19 全部通过**。
  - **正式版同步与常驻启动验收（2026-12-28 22:41 JST）**：已同步 6 个目标文件（`desktop/` 4 个 + `output/desktop-bundle/` 2 个）并校验 SHA-256 全部一致；停止旧进程等待 5 秒确认进程归零且 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起桌面快捷方式；独立命令复测新主进程 **PID `17896`** 存活（启动 `2026-12-28 22:41:07 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `295`（`绯月（桌面精灵）` `#61` 当前版本 `37.4`），变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `a3c27f3218de957bfe000ae63c3d5dccad3676a3`，未 push 主站），并于 `2026-12-28 22:42:56 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-study-ai-progress-20261228`
  - 确认摘要：`62c44b89c0629ba11f88af0cc9a0e52480a5d457f90d10a3c2ddb9b9a6017359`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，版本 `37.4 → 37.5`。

---

## 2026-12-27 绯月陪我学习：本地题库练习单向上报知序

状态为**已安装、独立常驻启动并复测通过，花园登记已入队待回执**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：本地练习进度需单向上报知序网页端（至少反映哪些题目做过、哪些题目做错过），不做网页端向本地同步记录；覆盖抽题练习 / 强化测验 / 本地模考三类来自知序题库的练习，统一按 `practice` 写入，上线后补传本机已有 4 场抽题练习。
- **核心变更**：
  - `desktop/study-store.mjs`：复用 `relay` 表（键 `local-sync`）记录已同步本地场次；新增 `localSyncPayloads`（按 `finished ASC, rowid ASC` 仅筛选含知序线上题号且已作答的题目）、`markLocalSynced`、`localSyncPendingIds`；`history` 返回 `pendingSync` 标记。
  - `desktop/study-relay.mjs`：新增防重入幂等上报 `syncLocal()`，以 `Idempotency-Key: local-sync:<sessionId>` 调用 `POST /api/study/v1/sessions/local`；云端 404 时跳过标记，网络/5xx 失败保留待同步队列顺序。
  - `desktop/study-host.mjs`：新增 `syncLocal` IPC 动作；本地题库场次结算完成（含到期结算）及打开学习面板时静默触发后台上报。
  - `desktop/study-ui.mjs`：复盘记录页在存在待同步场次时显示「待同步 N 场」徽标与「同步到知序」手动补传按钮，待同步条目副标题附带 `· 待同步`。
  - `agent/tests/study.test.mjs`：新增单向上报、过滤未答题与语言对练、断网保留待同步及恢复后幂等补传单测。
- **数据库与配置兼容性**：纯代码发布，不改 `study.sqlite` 表结构，不改线上 D1 表结构（按规则跳过数据库备份）。

### 基线、发布顺序、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `3e30bc9`；联调后端见 `G:\selftool\informationManage\RELEASE_REVIEW.md` 与 `G:\selftool\selfexamsystem`。
- **发布顺序**：① 先部署 `subscriptions-api`（放行并实现 `POST /api/companion/study/v1/sessions/local`）；② 再同步 4 个桌面文件至正式安装版并按受控流程重启绯月；③ 打开学习面板或触发 `syncLocal` 将本机已有 4 场抽题练习补传至知序；④ 完成花园登记与 Git 提交推送。
- **回退方案**：退出绯月等待 5 秒后将 `study-store.mjs`、`study-relay.mjs`、`study-host.mjs`、`study-ui.mjs` 回退至 `3e30bc9` 并重新拉起。
- **实测验证**：
  - `node --check desktop/study-store.mjs; node --check desktop/study-relay.mjs; node --check desktop/study-host.mjs; node --check desktop/study-ui.mjs` 全部通过。
  - `node --test --test-timeout=30000 agent/tests/study.test.mjs` **17/17 全部通过**。
  - **正式版同步与常驻启动验收（2026-12-27 20:28 JST）**：已同步 4 个文件并校验 SHA-256 一致；旧主进程退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起正式安装版；独立命令复测新主进程 **PID `4856`** 存活（启动 `2026-12-27 20:28:43 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `294`，变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `1f515b048dda0979c4412d3d9f94e9fb4eaf401d`，未 push 主站），并于 `2026-12-27 20:32:47 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-study-local-sync-20261227`
  - 确认摘要：`25165965ee9bc1698ef6c343c6c81fbdcdf65c8f5426202672e323e6cdbaa114`
  - 登记内容：`subscriptions-api`（`#41`）`3.1 → 3.2`、`绯月（桌面精灵）`（`#61`）`37.3 → 37.4`。
- **待用户实机触发**：因 `study.sqlite` 由 Electron `safeStorage` 加密，请在绯月里打开一次「陪我学习」（或「复盘记录 → 同步到知序」），程序会自动将本机已有 4 场抽题练习补传到知序网页端。

---

## 2026-12-27 绯月题库练习与复盘页新增 AWS 考题题干临时中文翻译

状态为**已安装、独立常驻启动并复测通过，花园登记已入队待回执**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **更新内容**：在绯月「陪我学习」题库练习与复盘页新增按 AWS 认证考题背景的题干临时中文翻译能力（译文仅驻留当前场次内存、不落盘，离开场次清空），并完成 4 轮自审修正（[STUDY_TRANSLATION_SELF_AUDIT_2026-12-27.md](docs/reviews/STUDY_TRANSLATION_SELF_AUDIT_2026-12-27.md)）。
- **核心变更**：
  - `desktop/study-host.mjs`：新增 `translateStudyQuestion` 与 `translateQuestion` IPC 处理器；按原文长度动态计算 `maxTokens`（`900～2400`），保留段落换行、条件与编号/标记；移除 `aiRole: 'assist'` 使离线本机降级走主力模型；增加空参安全处理与调用前/后 `signal?.throwIfAborted()` 校验。
  - `desktop/study-ui.mjs`：`questionCard` 为题库客观题（排除语言对练 `sentence`）提供「🌐 翻译题目 / 隐藏译文 / 显示译文」按钮；`questionSourceText` 过滤占位标题 `'知序原题'` 与重复 `externalId`；命中本场次缓存时同步切换显隐不走 `work()`，首次翻译显示 `🌐 翻译中…` 并在返回后核对场次 ID。
  - `desktop/study.css`：新增 `.study-translation` 译文卡片与 `.study-translate` 按钮样式，加载态复用 `study-speaking` 柔和光圈呼吸动画。
  - `agent/tests/study.test.mjs`：新增题干翻译、长题干动态 `maxTokens`、路由元信息、已中止信号及非法输入单测。
- **数据库与配置兼容性**：纯代码发布，无业务库结构或数据变更（按规则跳过数据库备份）。

### 基线、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `4c4cff0`。
- **回退方案**：如遇异常，退出绯月等待 5 秒后将 `study-host.mjs`、`study-ui.mjs`、`study.css` 回退至 `4c4cff0` 版本并重新拉起即可。
- **实测验证**：
  - `node --check desktop/study-host.mjs && node --check desktop/study-ui.mjs && node --check agent/tests/study.test.mjs` 全部通过。
  - `node --test --test-timeout=30000 agent/tests/study.test.mjs` **16/16 全部通过**。
  - **正式版同步与常驻启动验收（2026-12-27 20:02 JST）**：已同步 3 个文件并校验 SHA-256 一致；旧主进程退出并等待 5 秒确认 8765 端口与进程数归零后，清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起桌面快捷方式；独立命令复测新主进程 **PID `21704`** 存活（启动 `2026-12-27 20:02:08 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `293`（当前版本 `37.2`），变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `149550a1cf2dbb5dc4ec8e2f40888c0765d61123`，未 push 主站），并于 `2026-12-27 20:05:27 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-study-translate-20261227`
  - 确认摘要：`91e9f2ae77023feb6ef42fecc85e3c1bc537073c70a5cfc90c463463143a4137`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#165` / 明细 `#274`，版本 `37.2 → 37.3`。

---

## 2026-12-26 绯月 Flow 抽卡切换本机 gflow CLI 驱动并完成真机生图验收

状态为**已安装、独立常驻启动并完成真机生图验收，自动抽卡已开启（1 小时生图冷却），花园登记已入队待回执**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：使用本机已安装的第三方 `gflow` CLI 替代 Electron DOM 自动化驱动；完成真机生图端到端测试后，恢复 1 小时生图冷却、打开自动抽卡、登记花园并提交推送 Git。
- **核心变更**：
  - `desktop/flow-draw-driver.mjs`：重写为调用本机 `gflow` CLI（已升级至 `0.123.0` + Chromium `v1260`），支持 `gflow auth status` / `auth renew` 无头自动续期 / `auth login` 交互重登、自动复用已有 Flow `project_id`、`GFLOW_CLI_UPDATE_CHECK=0` 静音、`image gen`（`nano3`）/ `video gen`（`veo-lite`）生成，以及自动探测 `gflow` 改写后的 `.jpg`/`.webp`/`.png` 真实扩展名。
  - `desktop/flow-draw.mjs`：恢复图片 60 分钟滑动窗口冷却（`IMAGE_COOLDOWN_MS`）。
  - `docs/FLOW_DRAW_DESIGN.md`：同步底层驱动选型为本机 `gflow` CLI。
- **数据库与配置兼容性**：纯代码发布，跳过数据库备份；正式版 `state.json` 已开启 `"on": true`（自动抽卡已启用）。

### 基线、回退与实测回执

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `7594491`。
- **回退方案**：原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-flow-draw-gflow-20261226\install-backup\desktop\`，退出新实例等待 5 秒后覆盖还原并重启即可。
- **实测验证**：
  - 真机端到端生图实测通过（经绯月起念 → 基础模板 + AI 扩展 → Decisions 门控 → `gflow` 出图落盘并完整记入作品页 `items`）。
  - 恢复 1 小时冷却后：`node --check` 通过、`agent/tests/flow-draw.test.mjs` **7/7 全部通过**、`build-desktop.mjs` 与 `test-desktop-shell.mjs` **PASS**。
  - **常驻启动验收（2026-12-26 15:37 JST）**：旧主进程（PID `8084`）退出并等待 5 秒释放 8765 端口后，置 `state.json` 的 `on = true`，清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起正式安装实例；独立复测新主进程 **PID `24644`** 存活（启动 `2026-12-26 15:37:38 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `292`（上批次 `feiyue-flow-draw-20261226` 已落库 `37.1`），变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `c75626608e0e6be7e0962754cdc9d28ab13208fa`，未 push 主站），并于 `2026-12-26 15:39:06 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-flow-draw-gflow-20261226`
  - 确认摘要：`8c81ac025d06222295486797c5a07977d9175185f6ae6514697fd1c777b809d1`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，版本 `37.1 → 37.2`。

---

## 2026-12-26 绯月 Google Flow 自主抽卡与独立作品展示分析页

状态为**已安装、独立常驻启动并验收通过，花园登记已入队待回执**。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：将 Antigravity（agy）借助 Google Flow 作图与生视频的能力迁移到绯月，允许绯月结合自身想法自主抽卡；视频每日最多 1 次（东京自然日）、图片每小时最多 1 次；内容须经基础模板保证底线、过 AI 接口扩展 Prompt 并经 Gemini Decisions 完备性门控通过后才正式生成；授权与授权掉线时提供便捷重授权体验；新增独立菜单与作品展示分析页，完整记录提示词、生成时间与各路参数便于复现与分析。
- **核心变更**：
  - **模板与提示词门控**：新增 `desktop/flow-draw-templates.json`（图片/视频 5 槽位底线模板）与 `desktop/flow-draw-prompt.mjs`（绯月自主起念 + AI 扩展 + 本地底线补齐 + 复用 `tryGeminiDecisions` 三项指标门控，最多返修 1 次，Decisions 不可用保守放弃且不扣配额）。
  - **核心调度与复现元数据**：新增 `desktop/flow-draw.mjs`（图片滑动 60 分钟 / 视频 JST 自然日限额、自动模式拒批 60 分钟退避、串行互斥与 `checking` 防重入、`authAlert` 防打扰、`resumeOn` 授权恢复、点数不足仅停视频、连续 2 次非登录失败暂停、完整 `items[]` 复现元数据筛选/搜索/分页/保留/回收站清理）。
  - **独立会话驱动与便捷授权**：新增 `desktop/flow-draw-driver.mjs`（Electron `persist:google-flow` 独立持久化分区，不影响 `defaultSession` 离线拦截；去 `Electron` UA、域名白名单、无条件刷新探活与 10 秒轮询等待、授权窗自动每 2 秒检测恢复并收起、隐藏窗 `backgroundThrottling: false`、弹层内参数读取、提交前后错误计数增量、按字节魔数落盘真实图片扩展名）。
  - **双窗口宿主与 UI**：新增 `desktop/flow-draw-host.mjs`、`desktop/flow-draw-preload.cjs`、控制窗 `desktop/flow-draw.{html,css}`/`flow-draw-ui.mjs`、独立作品展示分析页 `desktop/flow-gallery.{html,css}`/`flow-gallery-ui.mjs`（顶部统计归纳、类型/保留/模型/来源筛选、关键词搜索、每页 20 条、详情复现抽屉、一键复制 Prompt 与复现 JSON、确认后移入回收站）。
  - **桌宠外壳与菜单接线**：修改 `desktop/shell.mjs`、`desktop/menu-layout.json`、`desktop/source-updates.mjs`（顶层热态区增动态 `flowAuth`「🔑 Flow 需重新授权」；「动画生成器」末尾增「🎨 Flow 抽卡」与「🖼 Flow 抽卡作品」；不影响既有 OpenAI `card-draw`）。
- **数据库与配置兼容性**：纯代码发布，无业务库结构或数据变更（按规则跳过数据库备份）；本机新增 `<资料目录>/flow-draw/state.json` 与独立分区 `persist:google-flow`，自动抽卡开关默认关闭，不影响既有功能。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `6584e56`；第三方代码复审两轮通过（[R1 72 分](docs/reviews/FLOW_DRAW_CODE_REVIEW_2026-12-26.md) → [R2 86 分·有条件可上线](docs/reviews/FLOW_DRAW_CODE_REVIEW_2026-12-26_R2.md)，R2 发现的 N-01/N-02/N-04 已全部修清）及开发方三轮实现自审通过（[FLOW_DRAW_IMPL_SELF_AUDIT_2026-12-26.md](docs/reviews/FLOW_DRAW_IMPL_SELF_AUDIT_2026-12-26.md)）。
- **涉及文件（15 个 `desktop/` 文件，其中修改 3 个、新增 12 个）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 待安装 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/shell.mjs` | `CF4A9DA9F5D4522E` | `857EDB87261814B1` |
| `desktop/menu-layout.json` | `C725EF4B862BB913` | `F95383ABA6993734` |
| `desktop/source-updates.mjs` | `1215133579AA72AA` | `F03168763E252ECD` |
| `desktop/flow-draw-templates.json` | `(新增)` | `14FBD4AD76EFD1C8` |
| `desktop/flow-draw-prompt.mjs` | `(新增)` | `3F3C8E4C8D181C4C` |
| `desktop/flow-draw.mjs` | `(新增)` | `865F20F5CCA61E8E` |
| `desktop/flow-draw-driver.mjs` | `(新增)` | `1B3B3347A7B41857` |
| `desktop/flow-draw-host.mjs` | `(新增)` | `B1343929AA8BE99D` |
| `desktop/flow-draw-preload.cjs` | `(新增)` | `A8B661E22C534D63` |
| `desktop/flow-draw.html` | `(新增)` | `9A0FE976B9C29B3B` |
| `desktop/flow-draw.css` | `(新增)` | `B53F56FD9E7C2A5B` |
| `desktop/flow-draw-ui.mjs` | `(新增)` | `1B25E886211BB7DE` |
| `desktop/flow-gallery.html` | `(新增)` | `8389B74B29BB518B` |
| `desktop/flow-gallery.css` | `(新增)` | `2E78861398594DE3` |
| `desktop/flow-gallery-ui.mjs` | `(新增)` | `8DBB8D6A70D8F0C3` |

- **安装与重启步骤**：备份上述 3 个既有文件至 `G:\selftool\WebCharacter\work\feiyue-flow-draw-20261226\install-backup\desktop\` → 复制 15 个文件到正式安装目录并在正式目录同步 `output/desktop-bundle` 对应前端文件 → 退出旧绯月进程 → 等待 5 秒确认旧进程与 8765 端口释放 → 清除 `ELECTRON_RUN_AS_NODE` 并经 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk` → 独立命令复测新进程存活且 `GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **回退方案**：退出新实例、等待 5 秒后按 `install-backup` 覆盖回 3 个既有文件并移除 12 个新增文件，重启即可恢复；已生成的本机图片/视频与 `flow-draw` 目录不受影响。

### 实测验证、未完成验证与风险

- **已完成验证**：
  - `node --check` 全部 6 个新 `.mjs` 模块：**PASS**
  - 驱动 9 段 `executeJavaScript` 注入脚本 `new Function` 语法校验：**PASS（9/9）**
  - `node --test --test-timeout=30000 "agent/tests/flow-draw.test.mjs"`：**7/7 通过**
  - `node tools/build-desktop.mjs` & `node tools/test-desktop-shell.mjs`：**PASS**
  - 隔离 Electron 自绘托盘菜单冷启动首击测试（`test-menu-first-show-electron.mjs`）：**`PASS flow` / `PASS flowgallery`**
  - Electron 45.3.4 `persist:google-flow` 隔离访问 `https://flow.google.com/about` 并点击创建跳转 `accounts.google.com` 呈现邮箱输入框（`hasEmailInput: true`，`blocked: false`）。
- **未完成验证（待安装后由用户真机确认）**：用户本人输入 Google 邮箱点击“下一步”后的二次校验；真实登录 Flow 工作区后的首次生图/生视频抓取落盘与参数核对（含 N-03 历史懒加载观察）；浅深色与 360 宽肉眼视觉验收。
- **常驻启动验收（2026-12-26 15:08 JST）**：已备份既有 3 个文件至 `G:\selftool\WebCharacter\work\feiyue-flow-draw-20261226\install-backup\desktop\`，覆盖安装 15 个 `desktop/` 文件与 6 个 `output/desktop-bundle/` 前端文件；退出旧主进程（PID `31580`）并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 经 `explorer.exe` 拉起正式安装实例；独立命令复测新主进程 **PID `19384`** 存活（启动时间 `2026-12-26 15:08:29 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `291`，将变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `46ba957495775baa203d7380f8a05a365ec76c4e`，未 push 主站），并于 `2026-12-26 15:09:21 JST` 向重启后的绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-flow-draw-20261226`
  - 确认摘要：`94ae5e242135de03e96a5be5b2d63fc9586d4f456858f0547948769c4bb9194d`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，版本 `37.0 → 37.1`。

---

## 2026-12-26 绯月此刻所想忙时改为后台提醒分享或念叨

状态为已安装、独立常驻启动并验收通过，花园登记已入队待回执。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：「闲时 · 此刻所想」判断用户当前正在忙时，不再停留在待分析/暂缓打扰状态反复触发，改为提醒性内容分享或念叨挂在后台。
- **核心变更**：
  - `desktop/scene-curiosity.mjs`：`deliver()` 在 `checkUserBusy` 判为正忙时，不再弹窗或停留于 `curiosity-pending.json`，改为直接通过 `queueQuestion(s, signal)` 挂入后台「待确认 / 念叨」队列并清理待展示状态。
  - `desktop/shell.mjs`：`queueQuestion` 为 `share` 类型标记 `此刻所想 · 分享`（心情 `分享`），为 `ask` 类型标记 `此刻所想`（心情 `好奇`）。
  - `agent/tests/scene-curiosity.test.mjs`：新增忙时转后台提醒分享或念叨并清理待展示状态的回归测试。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `d990a20`；纯代码发布，无数据库结构或业务数据变更，跳过数据库备份。
- **涉及文件（2 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 安装后 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/scene-curiosity.mjs` | `3C09FBA0589B517D` | `A8899CEB1CA1466A` |
| `desktop/shell.mjs` | `C45CE3292B26B8E3` | `695227DD8F418D26` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-curiosity-busy-bg-20261226\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖并重新启动即可。

### 实测验证与花园登记回执

- **语法与测试**：2 个 `.mjs` 目标文件 `node --check` 全部通过；屏蔽 `decisions-api-free` 运行 `agent/tests/scene-curiosity.test.mjs` 共 **11/11 全部通过**（`659ms`）。
- **常驻启动验收（2026-12-26 14:00 JST）**：旧进程退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并经 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；下一条独立命令复测新主进程 **PID `14572`** 存活（启动时间 `2026-12-26 14:00:51 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `290`（上批次 `feiyue-research-queue-20261226` 已确认 `done` 并完成 `ack`），将变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `612d42fed433eebf346305987cd2febe0ffcbf85`，未 push 主站），并于 `2026-12-26 14:02:11 JST` 向绯月 `POST /v1/batches` 入队成功：
  - 批次编号：`feiyue-curiosity-busy-bg-20261226`
  - 确认摘要：`bb13b4c1ee1704ddce42be5759a2e79e63af2787aefc3d5b4767d88af70a2bee`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#162` 与明细 `#271`，版本 `36.9 → 37.0`。

---

## 2026-12-26 绯月知识库查证与重新整理 FIFO 队列化

状态为已安装、独立常驻启动并验收通过，花园登记已完成落库并 ack（修订 `289 → 290`，2026-12-26 13:55:26 JST 完成）。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：知识库「正在查证」应支持队列化，而不是当前只能执行一个、点击下一个时报错「绯月正在查证，请稍后再试」。
- **核心变更**：
  - `desktop/knowledge-research.mjs`：手动指定查询与重新整理支持 FIFO 队列（`pendingQueue`）按顺序依次执行，支持同草稿/同词条/同概念词防重复入队；自主查证在队列非空时不抢占；暴露 `queue()` 接口。
  - `desktop/knowledge-host.mjs`：`activity` 接口与 `knowledge:activity` 事件同步返回 `{ current, queue }`；`pending`（待我确认）列表同时过滤正在查证与排队等待中的所有草稿。
  - `desktop/knowledge-ui.mjs`：「正在查证」页签同时渲染「进行中」卡片与全部「排队中」卡片，每项完成后自动推进并刷新状态。
  - `agent/tests/knowledge-library.test.mjs`：新增队列化串行执行与防重复入队回归测试。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `ae6f36a`；纯代码发布，无数据库结构或业务数据变更，跳过数据库备份。
- **涉及文件（3 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 安装后 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/knowledge-research.mjs` | `D51C8145B2658CAA` | `0D633220ADD497F9` |
| `desktop/knowledge-host.mjs` | `55AE85C9272D3784` | `8500269167540B17` |
| `desktop/knowledge-ui.mjs` | `A8C6A70FD1EC8F4A` | `CE258CCB6DE78D7A` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-research-queue-20261226\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖并重新启动即可。

### 实测验证与花园登记回执

- **语法与测试**：3 个 `.mjs` 目标文件 `node --check` 全部通过；屏蔽 `decisions-api-free` 运行 `agent/tests/knowledge-library.test.mjs` 共 **36/36 全部通过**（`2.48s`）。
- **常驻启动验收（2026-12-26 13:53 JST）**：旧进程退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并经 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；下一条独立命令复测新主进程 **PID `33768`** 存活（启动时间 `2026-12-26 13:53:27 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `289`（上批次 `feiyue-decisions-researching-20261226` 已确认 `done` 并于 `2026-12-26 13:54 JST` 完成 `ack`），将变更包提交至 `G:\cloudflare\myapp` 本地 `main`（提交 `b42eb3c3460169c26098cecadf364178e68c824c`，未 push 主站），并于 `2026-12-26 13:54:58 JST` 向绯月 `POST /v1/batches` 入队成功：
  - 批次编号：`feiyue-research-queue-20261226`
  - 确认摘要：`16213b97a76b4625d0288054c57338ec72e8bf781aee23cdf1c71d60937145b6`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#161` 与明细 `#270`，版本 `36.8 → 36.9`。

---

## 2026-12-26 绯月 Decisions API 扩展、知识库选材完整度增强与正在查证页签

状态为已安装、独立常驻启动并验收通过，花园登记已完成落库并 ack（修订 `288 → 289`，2026-12-26 13:44:14 JST 完成）。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：排查并补齐适合接入 Google Gemini Decisions API 的位置，重点提升知识库选材质量与最终结果完整度；知识库新增「正在查证」页签，重新整理和新查询内容统一在「正在查证」体现，仅查询完成且需用户确认的内容出现在「待我确认」中。
- **核心变更**：
  - `desktop/knowledge-research.mjs`：`discover()` 支持多候选（1–3 个）并通过 Decisions API 做「知识库选材价值评估」（沉淀价值 `score` + 真实缺口 `noul`），过滤泛词与噪音；`investigate()` 复用多条高分摘录并在「知识库合理性判定」新增 `completeness_score`（不达标触发深度思考矫正），二次精查时重置首轮高分摘录缓存；`run()` 记录 `activeDraftId` / `activeCardId`。
  - `desktop/personality-nags.mjs`：`diaryOpening()` 前置 Decisions `choice` 预判，高置信 `answered` / `unrelated` 直接跳过。
  - `desktop/diary-audit.mjs`：`discover()` 在 `compare` 前新增 Decisions `noul` 矛盾初筛，无实质矛盾组直接跳过。
  - `desktop/scene-curiosity.mjs`：`run()` 弹出/入待确认前新增 Decisions 质量门控（`novel` + `specific`），重复或空泛时降级为 `quiet`。
  - `desktop/knowledge.html`、`desktop/knowledge.css`、`desktop/knowledge-ui.mjs`、`desktop/knowledge-host.mjs`：新增「正在查证」页签与呼吸状态点，重新整理和新查询提交后立即转入「正在查证」实时追踪；「待我确认」列表自动过滤正在重新整理/查证中的草稿。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `d4a8706`；纯代码发布，无数据库结构或业务数据变更，跳过数据库备份。
- **涉及文件（8 个 `desktop/*` 文件）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 安装后 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/knowledge-research.mjs` | `74E493FD3772FE5B` | `D51C8145B2658CAA` |
| `desktop/knowledge-host.mjs` | `242053FCDEDBC1A1` | `55AE85C9272D3784` |
| `desktop/knowledge.html` | `137D667C9F2E63A6` | `107EEF50D17DE1BC` |
| `desktop/knowledge.css` | `7C3D8BD927658902` | `BDA07A06E4334ABD` |
| `desktop/knowledge-ui.mjs` | `E7FC2BB40CC2282C` | `A8C6A70FD1EC8F4A` |
| `desktop/personality-nags.mjs` | `7746509A1A35C952` | `B3E368A7C682C7EF` |
| `desktop/diary-audit.mjs` | `8786241160641AEF` | `C8738D78FBB5B166` |
| `desktop/scene-curiosity.mjs` | `A402609A46E8C8F1` | `3C09FBA0589B517D` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-decisions-researching-20261226\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖并重新启动即可。

### 实测验证、自审与花园登记回执

- **语法与测试**：6 个 `.mjs` 目标文件 `node --check` 全部通过；屏蔽 `decisions-api-free` 运行 `knowledge-library.test.mjs`、`diary-audit.test.mjs`、`scene-curiosity.test.mjs`、`personality-memory.test.mjs` 共 **96/96 全部通过**（`9.8s`）。
- **自审**：完成 3 轮自审（第 2、3 轮连续零新问题、零遗留），结论「自审通过」，明细报告见 `docs/reviews/SELF_AUDIT_REVIEW_2026-12-26.md`。
- **常驻启动验收（2026-12-26 13:41 JST）**：旧进程（PID `29048` 等）退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并经 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；下一条独立命令复测新主进程 **PID `30056`** 存活（启动时间 `2026-12-26 13:41:25 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记回执（已入队待回执）**：核对线上基线修订 `288`，将 `registration.json` 与 `step-001.sql` 提交至 `G:\cloudflare\myapp`（本地提交 `0dc49e16a3ce3920faabb40933ba5879ded691e5`，未 push 主站），并于 `2026-12-26 13:43:47 JST` 向绯月 `POST /v1/batches` 入队成功：
  - 批次编号：`feiyue-decisions-researching-20261226`
  - 确认摘要：`d56c654ac7e58115d1a02723d7f27b1d475fecdfd04f6a1e05e4926531ab835f`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#160` 与明细 `#269`，版本 `36.7 → 36.8`。

---

## 2026-12-26 绯月念叨轮询优先级调整与润色后手记新闻段过滤

状态为已安装、独立常驻启动并验收通过（本次用户明确跳过花园登记）。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：排查近期几乎没有生成正常念叨的原因并完成调整与正式版更新（跳过花园登记）。
- **根因**：`poll()` 将日常知识自主查证 `learnInIdle(signal, false)` 置于日常念叨候选 `candidates(signal)` 之前，且 `stripNewsDiaryBlocks(body)` 仅过滤 `【热点新闻】` 前缀，未覆盖润色后以「昨天看到几条热点新闻 / 早上看资讯 / 昨儿看新闻 / 今天翻新闻」等开头的新闻叙述段，导致新闻词条漏入 `news=false` 通道并持续截胡正常念叨。
- **核心变更**：
  - `desktop/personality-nags.mjs`：`poll()` 优先级调整为「日常主动询问候选 → 日常知识自主查证 → 少量新闻自主查证 → 情绪主动决策」，避免知识研究饿死日常念叨。
  - `desktop/personality-diary.mjs`：`stripNewsDiaryBlocks(body)` 增加 `narratedNewsBlock` 规则，同步剔除润色后的新闻叙述段。
  - `agent/tests/knowledge-library.test.mjs`：新增「有日常念叨候选时，日常知识自主查证不截胡，无候选时才执行」回归测试。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `49d9b3b`；纯代码发布，无数据库结构或业务数据变更，跳过数据库备份。
- **涉及文件（2 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 安装后 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/personality-nags.mjs` | `665DD89063366423` | `7746509A1A35C952` |
| `desktop/personality-diary.mjs` | `E701E135CD26EEC9` | `FC918311DB90E0C6` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-nag-priority-20261226\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖并重新启动即可。

### 实测验证与验收结果

- `node --check` 语法检查 2 个安装目标文件均通过（退出码 0）。
- 屏蔽 `decisions-api-free` 运行定向回归测试（`agent/tests/knowledge-library.test.mjs` 与 `agent/tests/diary-audit.test.mjs` 共 4 项）：**4/4 全部通过**（`395ms`）。
- 使用正式版 `2026-12-19` 至 `2026-12-26` 共 8 篇真实手记验证 `stripNewsDiaryBlocks`，7 段润色后的新闻段落全部精准剔除，日常与工作段落零误伤。
- **常驻启动验收（2026-12-26 13:21 JST）**：旧进程（PID `24368` 等）退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并经 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；下一条独立命令复测新主进程 **PID `29048`** 存活（启动时间 `2026-12-26 13:20:59 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
- **花园登记**：按用户本次明确要求跳过。

---

## 2026-12-25 绯月新闻自主查证收紧、去追问与防连续选题

状态为已安装、独立常驻启动并验收通过，花园登记已提交。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：排查主动询问与知识库自主查询盯着新闻查的原因；要求新闻主题改为自主查询并向用户寻求确认（而非质疑和提问），保留少量新闻、不挤压日常素材并做收紧处理，且强行限制上一条为新闻来源时下一条不能连续使用新闻素材。
- **核心变更**：
  - `desktop/knowledge-research.mjs`：每日新闻自主查证上限由 2 条收紧至 1 条，并新增连续新闻拦截（`store.journal('research', { limit: 1 })[0]?.news` 为真时跨日亦不可连续查新闻，须间隔至少一条非新闻查证）；将 `quotaReached()` 前置到 `discover()` 调模型之前；`news && !manual` 查证通过后改为写入带完整定义/做法/出处的知识库待确认草稿（`state: 'pending', clueOnly: true`），不再静默入库或触发私论追问。
  - `desktop/personality-nags.mjs`：`learnInIdle(signal, news)` 拆分为日常与新闻两路；`poll()` 优先级调整为「日常自主查证 → 日常主动询问候选 → 少量新闻自主查证 → 情绪主动决策」，且 `news = true` 不调用 `enqueueResearch()`。
  - `desktop/personality-diary.mjs`：导出 `stripNewsDiaryBlocks(body)` 过滤 `【热点新闻】` 区块；日记逐条与纯新闻整批成稿均不再为 `热点新闻` 提取 `threads`（未解悬念），并同步收紧提示词。
  - `desktop/diary-audit.mjs`：手记质问提取线索前通过 `stripNewsDiaryBlocks()` 剔除 `【热点新闻】` 区块，避免因新闻进展口径变化发起质疑。
  - `desktop/shell.mjs`：`researchRecords(false)` 读取手记正文时通过 `stripNewsDiaryBlocks()` 剔除 `【热点新闻】` 区块，防止新闻混入日常素材并绕过新闻配额。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `d5fb446`；纯代码发布，无数据库结构或业务数据变更，按规则跳过数据库备份。
- **涉及文件（5 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/knowledge-research.mjs` | `12F3E48F6798536D` | `74E493FD3772FE5B` |
| `desktop/personality-nags.mjs` | `4D4AEF8BC095F399` | `665DD89063366423` |
| `desktop/personality-diary.mjs` | `20613A3D39341BFB` | `E701E135CD26EEC9` |
| `desktop/diary-audit.mjs` | `3A5AECF69D831313` | `8786241160641AEF` |
| `desktop/shell.mjs` | `451C3A32AF5D2034` | `C45CE3292B26B8E3` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-news-topic-tighten-20261225\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖并重新启动即可。

### 实测验证与未完成验证

- `node --check desktop/shell.mjs` 及 5 个安装目标文件语法检查通过（退出码 0）。
- `node --test --test-timeout=30000 agent/tests/knowledge-library.test.mjs agent/tests/personality-memory.test.mjs agent/tests/diary-audit.test.mjs`（屏蔽本机 `decisions-api-free` 环境变量运行）：**84/84 全部通过**（含新增新闻草稿确认流、不挤占日常候选、跨日连续新闻拦截、热点新闻不生成悬念与手记质问忽略新闻区块用例）。
- 实机重启后的长期轮询选题分布留待重启后观察。

### 实装与花园登记回执

- **实装完成（2026-12-25 23:42 JST）**：上述 5 个 `desktop/*.mjs` 已备份至 `G:\selftool\WebCharacter\work\feiyue-news-topic-tighten-20261225\install-backup\desktop\`，覆盖安装并核对 SHA-256 与 `node --check` 全部通过。
- **常驻启动验收**：旧进程（PID `29420` 等）正常退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并通过桌面 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；独立命令复测主进程 **PID `27808`** 持续存活（启动时间 `2026-12-25 23:46:26 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`（REST v9）。
- **花园登记回执**：核对线上基线修订 `280`，将 `registration.json` 与 `step-001.sql` 提交至 `G:\cloudflare\myapp`（本地提交 `219a0d9d9d8768a9137f787439e6c046e8558914`，未 push 主站），并于 `2026-12-25 23:47:28 JST` 向绯月 `POST /v1/batches` 入队成功；步骤已核验落库（修订 `280 → 281`）：
  - 批次编号：`feiyue-news-topic-tighten-20261225`
  - 确认摘要：`3a72fe8a62b59ea8d610ad0a1d1a0e7ab617e675b1b55d45b9c23751fce607a2`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#156` 与明细 `#262`，版本 `36.6 → 36.7`。

---

## 2026-12-25 绯月文字与公开问答入口统一改为 AGY CLI 优先、半岛兜底

状态为已安装、独立常驻启动并验收通过，花园登记已入队待回执。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：排查仍跳过 AGY CLI 直接访问半岛/DeepSeek 的功能，除 AGY 无法满足（或需异构复核补写）的部分保留现有逻辑外，其余（含显式「问 DeepSeek：公开问题」）均改为优先走 AGY CLI，失败或额度熔断时再兜底半岛。
- **核心变更（4 轮自审通过，报告见 [AGY_FIRST_ROUTING_SELF_REVIEW_2026-12-25.md](docs/reviews/AGY_FIRST_ROUTING_SELF_REVIEW_2026-12-25.md)）**：
  - `desktop/ai-gateway.mjs`：新增 `isAgyTextReady()` 与 `requestAgyFirst()`（优先走 AGY CLI，支持文本/JSON 校验、无 system 纯文本安全防工具提示、失败/无效自动兜底半岛并记录回退日志）；更新 `routesToCloud()` 在 AGY 可用时返回 `false`，使通用 `model.memory` 与 `interaction-work` 优先走 AGY 主通道。
  - `desktop/agy-local-model.mjs` + `desktop/ai-workflow-model.mjs`：为 AGY 主模型标记 `singlePass: true`，避免 `aiReview` 任务误走本机 4B 多轮 `draft → check → finalize` 流程。
  - `desktop/interaction-work.mjs`：AGY 通道非私密任务在 AGY + 半岛兜底全失败时仍允许退回服务器候补，同时保持纯本机 4B 与私密任务不外发。
  - `desktop/diary-deepseek.mjs`、`desktop/public-search.mjs`（`analyzeKnowledgeSources` + `askDeepSeek`）、`desktop/transcription-deepseek.mjs`：统一改为 `requestAgyFirst`。
  - **保留走半岛（2 处异构补写）**：对话线复核被拒补写（`conversation-thread-replies.mjs`）与新闻摘要校验失败补写（`news-editor.mjs`）。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，提交 `acb88a5`；纯代码发布，无数据库结构或业务数据变更，按规则跳过数据库备份；候选严格基于正式版当前文件仅打入本次补丁。
- **涉及文件（7 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/ai-gateway.mjs` | `529439CBE6DD4061` | `76CB333CF208FEE1` |
| `desktop/agy-local-model.mjs` | `96A7A66FE0AB9C1E` | `2F47889509260783` |
| `desktop/ai-workflow-model.mjs` | `A8BBEBCF1EB2C5DA` | `723DD54AC548F8FE` |
| `desktop/interaction-work.mjs` | `426FC038E6E56639` | `6C7EB0C29D6DF2B8` |
| `desktop/diary-deepseek.mjs` | `8C0DF99204E982C8` | `62F4A46A88B54387` |
| `desktop/public-search.mjs` | `00F20536B01C67E0` | `651837652695BAE8` |
| `desktop/transcription-deepseek.mjs` | `4F279DA513F70393` | `1E512DA631A25A5E` |

- **回退方案**：安装前 7 个原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-agy-first-routing-20261225\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖恢复并重启即可。

### 实测验证与未完成验证

- 7 个候选文件 `node --check` 全部通过（退出码 0）。
- 4 轮自审通过，9 套核心单测（`ai-gateway-guard`、`cloud-lane`、`diary-narration`、`direct-local`、`unified-conversation`、`conversation-threads`、`knowledge-library`、`local-first-interaction`、`registration-flow`）**110/110 通过**，`bandao-cooldown` 业务逻辑全通。
- 实机重启后通过真实 AGY CLI 执行各通道任务留待重启后观察。

### 实装与花园登记回执

- **实装完成（2026-12-25 23:56:07 JST）**：7 个 `desktop/*.mjs` 已备份至 `G:\selftool\WebCharacter\work\feiyue-agy-first-routing-20261225\install-backup\desktop\`，替换并核对 SHA-256 与 `node --check` 通过。
- **常驻启动验收**：旧进程（PID `27808`）退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并通过桌面 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；独立命令复测新主进程 **PID `25548`**（启动时间 `2026-12-25 23:56:07 JST`）持续存活，`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`（REST v9）。
- **花园登记已入队待回执**：核对线上基线修订 `282`，将 `registration.json` 与 `step-001.sql` 提交至 `G:\cloudflare\myapp`（本地提交 `7f2c1430fc44f3aa1f5cced38241355b1c7a5840`，未 push 主站），并于 `2026-12-26 00:04:09 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-agy-first-routing-20261225`
  - 确认摘要：`7f1dfbf5d8983008bbbb8c86b97ad40f7690c19eaf78050359f261945033e299`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#158` 与明细 `#264`，版本 `36.7 → 36.8`；队列状态 `state = queued`、`position = 1`、`used = 1/20`。

---

## 2026-12-25 绯月手记润色避让未同步草稿与遗留草稿防阻塞修复

状态为已安装、独立常驻启动并验收通过，花园登记已入队待回执。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **问题根因**：正式版 `personality-memory.sqlite` 中 `2026-12-02` 的旧补答草稿已写入云端但本地未清队，随后 `2026-12-02.1` 被「手记润色」改写（`rev 6 → 7`），导致此后每次「补行动评价 / 写日记」调用 `flush()` 回读云端正文都触发 `云端正文未找到本段手记，草稿保留。`（记为「查询失败」），并阻塞后续 28 条草稿同步。
- **数据修复**：已备份卡死的 `2026-12-02` 旧草稿记录并从正式版 `drafts` 表移除，队列恢复从 `2026-12-03` 起继续同步。
- **代码防复发变更**：
  - `desktop/memory-refinement.mjs`：新增 `hasPendingDiaryDraft(day)`，润色选篇时跳过本地 `drafts` 仍有未同步草稿的日期。
  - `desktop/personality-diary.mjs`：`flush()` 回读云端正文未命中原段时，新增 `refinedAway(pageId, body)` 核对本地 `memory_refinements`（`active=0`）历史 `previous.body`，确证该草稿曾写入该篇且被润色改写时放行清理，并在 `resolve` 前核对目标悬念仍存在且未解决，避免已被润色删除的悬念触发 404 卡死队列。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，提交 `d5fb446`；候选严格基于正式版当前文件仅打入本次防复发补丁，未混入工作区其他未发布改动。
- **涉及文件（2 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/memory-refinement.mjs` | `1913BB0D5502DF94` | `448D0B5824C398C3` |
| `desktop/personality-diary.mjs` | `57A3D4865A19D94A` | `20613A3D39341BFB` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-draft-refine-guard-20261225\install-backup\desktop\`。若异常，退出新实例、等待 5 秒后按备份反向覆盖并重新启动即可。

### 实测验证与未完成验证

- `node --check` 校验两个候选文件均通过（退出码 0）。
- `node --test --test-force-exit --test-timeout=10000 --test-name-pattern="已入册的旧手记草稿重传后按悬念编号收尾|当天尚有未同步手记草稿时跳过润色" agent/tests/memory-refinement.test.mjs`：**2/2 通过**。
- 实机重启后后续 28 条积压草稿的同步结果留待重启后观察。

### 实装与花园登记回执

- **实装完成（2026-12-25 23:30:37 JST）**：`desktop/memory-refinement.mjs`（`1913BB0D5502DF94` → `448D0B5824C398C3`）与 `desktop/personality-diary.mjs`（`57A3D4865A19D94A` → `20613A3D39341BFB`）已备份至 `G:\selftool\WebCharacter\work\feiyue-draft-refine-guard-20261225\install-backup\desktop\`，替换并核对 SHA-256 与 `node --check` 通过。
- **常驻启动验收**：旧进程（PID `12964`）退出并等待 5 秒确认 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 并通过桌面 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；独立命令复测新主进程 **PID `29420`**（启动时间 `2026-12-25 23:30:37 JST`）持续存活，`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`（REST v9）。
- **花园登记已入队待回执**：核对线上基线修订 `279`，将 `registration.json` 与 `step-001.sql` 提交至 `G:\cloudflare\myapp`（本地提交 `0ba445dabdeec7974fa1c23298fb0f99d33e66c5`，未 push 主站），并于 `2026-12-25 23:40:49 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-draft-refine-guard-20261225`
  - 确认摘要：`01ac70ae6ae452bc39fbbfaa716dd8eaa0fd4ffdf6566a3db1bd1a038bff7bb6`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#155` 与明细 `#261`，版本 `36.5 → 36.6`；队列状态 `state = queued`、`position = 1`、`used = 1/20`。

---

## 2026-12-19 绯月暂时用 AGY CLI 代替本机 4B AI 访问

状态为已安装、独立常驻启动并验收通过，花园登记已入队待回执。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **用户需求**：本机 4B（`Qwen3.5-4B`）在知识查证（`knowledge-research` · `规范化与核对通论`）等任务中触发 `LOCAL_AI_CONTEXT_BUDGET`，用户要求「暂时用 agy cli 代替本地 ai 访问」。
- **核心变更**：
  - `desktop/ai-gateway.mjs` 新增临时开关 `TEMP_AGY_REPLACES_LOCAL_AI = true`（`createLocalAi` 支持可选参数 `replaceLocalWithAgy`）。
  - 变更前：AGY CLI 已安装时，普通任务走 AGY CLI，带 `onDevice: true` 的任务与 `hint: 'direct'` 直连对话/预热通过 `withOnDevice` 交由本机 4B（`Qwen3.5-4B`）执行。
  - 变更后：临时开关开启且 AGY CLI 已安装时，`createLocalAi` 直接使用 `createAgyCliModel`，不再装配本机 4B 进程，原本走本机 4B 的 `onDevice: true` 任务及 `direct` 直连全部改走 AGY CLI。`withOnDevice` 逻辑完整保留，后续恢复本机 4B 只需将 `TEMP_AGY_REPLACES_LOCAL_AI` 改回 `false`。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，提交 `428e9ba`；纯代码发布，无数据库结构或业务数据变更，按规则跳过数据库备份。
- **涉及文件（1 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/ai-gateway.mjs` | `B66D8C69873C4163` | `529439CBE6DD4061` |

- **回退方案**：安装前原文件已备份至 `G:\selftool\WebCharacter\work\feiyue-agy-replace-local-20261219\install-backup\desktop\ai-gateway.mjs`。若运行异常，退出新实例、等待 5 秒后按备份反向覆盖恢复并重新启动即可。

### 实测验证与未完成验证

- `node --check desktop/ai-gateway.mjs`（源码及安装目录均通过，退出码 0）。
- `node --test --test-timeout=30000 agent/tests/direct-local.test.mjs`：**7/7 通过**（含新增 `createLocalAi` 临时用 AGY CLI 代替本机 4B 的验证，确认 `onDevice: true` 与 `hint: 'direct'` 走 AGY CLI 且不拉起 `utilityProcess.fork`）。
- `node --test --test-timeout=30000 agent/tests/ai-gateway-guard.test.mjs`：**3/3 通过**。
- `node --test --test-timeout=30000 agent/tests/agy-bandao-fallback.test.mjs`：涉及本次改动的直连断言（临时模式走 AGY / `replaceLocalWithAgy: false` 恢复 `LOCAL_AI_NOT_READY`）通过；第 125 行因环境已配 Gemini Decisions API 密钥命中 `v1beta/decisions` 失败，属既有测试环境差异。
- 未直接调用真实 `agy` CLI（仅使用本地测试桩 `fake-agy.mjs`）；实机知识查证与直连走 AGY CLI 留待重启后实机观察。

### 实装与花园登记回执

- **实装完成（2026-12-19 22:54 JST）**：`desktop/ai-gateway.mjs` 已备份至 `G:\selftool\WebCharacter\work\feiyue-agy-replace-local-20261219\install-backup\desktop\ai-gateway.mjs`，替换并核对 SHA-256（`B66D8C69873C4163` → `529439CBE6DD4061`）与 `node --check` 语法检查通过。
- **常驻启动验收**：旧进程正常退出并等待 5 秒确认进程与 8765 端口清空后，清除 `ELECTRON_RUN_AS_NODE` 并通过桌面 `explorer.exe` 拉起 `C:\Users\asura\Desktop\绯月桌宠.lnk`；独立命令复测主进程 **PID `29704`** 持续存活（启动时间 `2026-12-19 22:55:00 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`（REST v9）。
- **花园登记已入队待回执**：核对线上基线修订 `269`，将 `registration.json` 与 `step-001.sql` 提交至 `G:\cloudflare\myapp`（本地提交 `5dc10a1b4629becb0d9930488301caf6df66c64f`，未 push 主站），并于 `2026-12-19 22:58:05 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-agy-replace-local-20261219`
  - 确认摘要：`b4f25ea49bab21e96b634c870db5e66613cca229d29d9645419c1681fc1be408`
  - 登记内容：归属「网页角色组件」`#16` → 「绯月（桌面精灵）」`#61`，新增部署 `#148` 与明细 `#250`，版本 `36.4 → 36.5`；队列状态 `state = queued`、`position = 1`、`used = 1/20`。
- 源码 `WebCharacter` Git 提交与远端推送待用户指令。

---

## 2026-12-19 绯月接入 Gemini Decisions API 与「此刻所想」忙闲窥屏重构

状态为已安装、独立常驻启动并验收通过，花园登记已入队待回执。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

- **需求与设计**：见 [DECISIONS_API_DESIGN_2026-12-19.md](docs/DECISIONS_API_DESIGN_2026-12-19.md)、[HANDOFF_DECISIONS_API_2026-12-19.md](docs/HANDOFF_DECISIONS_API_2026-12-19.md) 及三轮评审报告（[方案评审](docs/reviews/DECISIONS_API_PLAN_REVIEW_2026-12-19.md)、[代码严审 R1](docs/reviews/DECISIONS_API_CODE_REVIEW_2026-12-19.md)、[复审 R2](docs/reviews/DECISIONS_API_CODE_REVIEW_R2_2026-12-19.md)、[全面复审](docs/reviews/DECISIONS_API_FULL_REVIEW_2026-12-19.md)）。
- **核心变更**：
  1. **独立 Decisions 通道**：`desktop/ai-gateway.mjs` 新增 `isDecisionsConfigured()`、`requestGeminiDecisions()`、`tryGeminiDecisions()`、`resetDecisionsCooldown()`（读取独立环境变量 `decisions-api-free`，不碰已排除的付费 `gemini_aoxing_API_KEY`，含密钥脱敏与 429/连续网络超时 60s 冷却，失败/低置信度一律无缝回退）。
  2. **第一档（判定与选择，6 项）**：公开图片挑选（`public-search.mjs`）、账目分类（`personality-nags.mjs` 保缓存节流）、手记悬念价值评分（`personality-diary.mjs` 并问 `benefit`+`score` 并透传 `signal`）、自动单字段封闭判定（`ai-workflow-model.mjs` 守卫 `!localOnly && !onDevice && !agyOnly`）、新闻标题核验（`news-editorial.mjs`）、事项复核去疑（`diary-audit.mjs`）。
  3. **第二档（加强优化，5 项）**：对话路由正则优先 + Decisions 兜底意图确认（`conversation-routing.mjs` + `screen-question-host.mjs`）；知识库落库前 4 项合理性判定 + 不合理触发 AGY CLI 中档中/高思考矫正与复检保守兜底（`knowledge-research.mjs` + `agy-cli-client.mjs`）；账目是否已解释合并批量判断（`personality-nags.mjs` 限每轮 3 次并复用缓存）；专题记忆证据充分性筛选（`topic-memory.mjs`）；通用草稿与记忆重写复核门控（`ai-workflow-model.mjs` + `memory-refinement.mjs`）。
  4. **「此刻所想」流程重构（不接 Decisions）**：`scene-curiosity.mjs` + `local-vision.mjs` + `shell.mjs` 改为先生成与当前屏幕画面无关的纯文字内容，仅在弹出/提问打扰前通过本机 `vision`（已支持 `schema`）窥屏确认用户是否忙；忙则暂缓保留文字，不存截图、不画红圈。
  5. **明确排除**：做题相关（`study-host.mjs`）不走 Decisions；剔除 `agy-local-model.mjs` 意图预分流。

### 基线、差异清单与回退方案

- **源码基线**：分支 `codex/workspace-checkpoint-20261120`，提交 `e5522eb`；纯代码发布，无数据库结构或业务数据变更，按规则跳过数据库备份。
- **涉及文件（共 16 个 `desktop/*.mjs`）**：

| 安装路径 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/ai-gateway.mjs` | `31CAEAF9913ED472` | `B66D8C69873C4163` |
| `desktop/ai-workflow-model.mjs` | `7907281E14CB8333` | `A8BBEBCF1EB2C5DA` |
| `desktop/agy-cli-client.mjs` | `8020860C57F25F7F` | `E1DAF53C3391D522` |
| `desktop/conversation-routing.mjs` | `7EC92617D559E874` | `42EA04D93747554C` |
| `desktop/diary-audit.mjs` | `9B771178767512CD` | `3A5AECF69D831313` |
| `desktop/knowledge-research.mjs` | `72E19101B3E9F450` | `12F3E48F6798536D` |
| `desktop/local-vision.mjs` | `6DC3F47DBE115851` | `0135DA3C7A17ED98` |
| `desktop/memory-refinement.mjs` | `FC45E2FFA7A1FDAC` | `1913BB0D5502DF94` |
| `desktop/news-editorial.mjs` | `F4E092FAE7948D8E` | `1C82C617ECAC25D0` |
| `desktop/personality-diary.mjs` | `6C65FF8DB172E8AE` | `57A3D4865A19D94A` |
| `desktop/personality-nags.mjs` | `17D8921A4B15D65F` | `4D4AEF8BC095F399` |
| `desktop/public-search.mjs` | `518862F80C48E069` | `00F20536B01C67E0` |
| `desktop/scene-curiosity.mjs` | `4F2A911446BCD657` | `A402609A46E8C8F1` |
| `desktop/screen-question-host.mjs` | `3FE2A7C629AFB9BB` | `CEBD7302F7AA2B86` |
| `desktop/shell.mjs` | `918AA88F8377B223` | `451C3A32AF5D2034` |
| `desktop/topic-memory.mjs` | `2EC493FE657E610A` | `1669932C44DF590F` |

- **回退方案**：安装前将上述 16 个原文件完整备份至 `G:\selftool\WebCharacter\work\feiyue-decisions-release-20261219\install-backup`，若启动或运行异常，退出新实例并等待 5 秒后按备份反向覆盖恢复、重新独立启动即可。

### 实测验证与未完成验证

- **最小真实链路验证**：实测读取 Windows User 环境变量 `decisions-api-free` 直连 `generativelanguage.googleapis.com/v1beta/decisions`（`gemini-decision-2`），3 题并行耗时 `370 ms`，`noul`/`choice`/`score` 全通。
- **全面复审自动化测试**：运行 `agent/tests/*.test.mjs` 全部 87 个测试文件（保留 `decisions-api-free`，屏蔽原有 `bandao_api_key`，`--test-timeout=15000`），**732/732 可运行用例全部通过（3 项原样 skip，0 失败）**；`diary-audit.test.mjs` 在子项目根目录 19/19 通过。
- **未完成验证**：真实桌面环境下「此刻所想」本机 4B 视觉忙闲 JSON 输出表现、真实 `agy models` 深度思考矫正实机体验，留待部署启动后实机验收。

### 部署步骤、发布后验证与花园登记

1. 备份正式目录上述 16 个旧文件，原子替换并逐一核对实装 SHA-256。
2. 确认无旧 `electron.exe` 与 8765 端口占用，清除 `ELECTRON_RUN_AS_NODE`，以独立非沙盒进程启动 `G:\selftool\WebCharacter\personal-digital-companion\desktop\node_modules\electron\dist\electron.exe` 加载正式目录 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\desktop`。
3. 验收新 PID、加载目录及 `GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`。
4. 核对线上花园当前修订与版本，向用户展示完整待登记清单（涉及「绯月（桌面精灵）」及「绯月知识库」各自版本 `+0.1`），获明确确认后再提交 `POST /v1/batches` 并回读签收。

### 实装与花园登记回执

- **实装完成（2026-12-19 02:46:33 JST）**：16 个 `desktop/*.mjs` 已完成备份（`G:\selftool\WebCharacter\work\feiyue-decisions-release-20261219\install-backup`）、替换、SHA-256 核对及 `node --check` 语法检查。
- **常驻启动验收**：通过桌面 `explorer.exe` 拉起正式安装目录快捷方式彻底脱离终端 Job Object，跨命令复测主进程 **PID `12476`** 持续存活（启动时间 `2026-12-19 02:46:33 JST`），`GET http://127.0.0.1:8765/infoguide` 返回 `HTTP 200`（REST v9）。
- **花园登记已入队待回执**：用户确认后，已将 `registration.json` 与 `step-001.sql`–`step-004.sql` 提交至 `G:\cloudflare\myapp`（本地提交 `e6b32f066a24f52be6eb706cd5438b6467b47677`，未擅自 push 主站），并于 `2026-12-19 02:46:56 JST` 向绯月 `POST /v1/batches` 入队成功（`HTTP 202`）：
  - 批次编号：`feiyue-decisions-api-curiosity-20261219`
  - 确认摘要：`5a8d8bd0d456aa2b905a3a47f159d7f5847baffa7470a750e99e5f00d5266953`
  - 队列状态：`state = queued`、`position = 1`、`used = 1/20`（含改善 `#123`/`#124`/`#125`、部署 `#145` 及明细 `#241`–`#243`：`#61 36.3→36.4`、`#65 0.2→0.3`、`#66 0.2→0.3`）。
- 源码 `WebCharacter` Git 提交与远端推送待用户指令。

---

## 2026-11-29 绯月知识库查证、双向索引和查证记录

状态为已安装并重启，花园已登记。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 需求与前后行为

用户要求绯月自动查知识、整理并收录，疑问先用本机知识库做第一轮纠正。同时支持指定词语、输入公开领域或上下文、用别称防重复、由双向索引批量抽取并确认命中，以及查看绯月查过和确认过什么。验收词为「肉肉」。用户要求确认解释后用 AI 补充，并将可合并的问题一次问完。需求、设计与实现对照见 [需求](REQUIREMENTS.md)、[设计](docs/DESIGN.md) 和 [查证记录自审](docs/reviews/KNOWLEDGE_ACTIVITY_VIEW_SELF_REVIEW_2026-11-29.md)。

| 范围 | 正式版基线 | 本次候选 |
| --- | --- | --- |
| 绯月的疑问 | 可从既有知识和待确认实例中纠正 | 先核对本机已有知识，缺少合适词条才使用公开资料。公开通论可自动收录，私论或需要修改旧条目时走本机确认 |
| 用户指定查证 | 可编辑知识卡 | 在知识库指定词语，也可给公开领域和本机上下文。公开检索后完成消歧，再由一次 AI 调用返回约 200 字概述与有来源的实用补充 |
| 查重、索引、抽取 | 知识有分库、目录和备份入口 | 标准名与别称共同参与查重、命中和双向链接，索引可展示引用和被引用，按筛选条件批量导出 |
| 过程和结果 | 使用原有知识库和待确认页 | 「查证」页展示查了什么、命中什么、哪些待确认、哪些已收录。日收录提醒可打开词条，同一草稿从知识库先确认可同步结清相关对话 |

### 候选、数据兼容与回退

- 源码分支 `codex/workspace-checkpoint-20261120`，基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`，合入该工作区的知识库改动。正式 v9 REST 公开指南核对到 PID 17048、资料目录 `output/desktop-profile`，实际启动时间为 2026-11-29 17:08:30 JST。实际命令行指向正式安装目录，使用源码树中已安装的 Electron。
- 16 个桌面文件和 4 个构建副本的现有文件逐一对照安装基线。15 个现有桌面文件与源码 HEAD 的内容在统一换行后相同，构建副本与对应正式源文件相同。新增 `desktop/knowledge-research.mjs`。完整清单 SHA-256 为 `8be81cd0394c4aed066220454a63e1fdb496edf7425b85332769ecbe05138c96`。

| 安装路径 | 原 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- |
| `desktop/conversation-details.mjs` | fc5617197099b1b1 | 05e69e4f1b179d1b |
| `desktop/conversation-preload.cjs` | 21c6042a13818184 | 0cd168c4392342a3 |
| `desktop/conversation-thread-replies.mjs` | 9b703c17387021c5 | 269cc07ad1bfe5fb |
| `desktop/conversation-ui.mjs` | bcbc42dd8450c83f | 412d3fa00b1e7912 |
| `desktop/knowledge-host.mjs` | f7ad85d956824c5d | 242053fcdedbc1a1 |
| `desktop/knowledge-preload.cjs` | 74e5856c1684c65a | 9c966a0ccc744f6a |
| `desktop/knowledge-research.mjs` | 新增 | d928e9ead3d9fa85 |
| `desktop/knowledge-runtime.mjs` | 3fd7188ced132e1f | 0a86034202246a4b |
| `desktop/knowledge-store.mjs` | b83ce0d60d474491 | d67b8fea08a6d79d |
| `desktop/knowledge-ui.mjs` | 00bb8397788692de | e7fc2bb40cc2282c |
| `desktop/knowledge.css` | d04bca2e4c8d67d3 | 7c3d8bd927658902 |
| `desktop/knowledge.html` | 8e69314d841922b5 | 137d667c9f2e63a6 |
| `desktop/personality-nags.mjs` | d58448394decac54 | 17d8921a4b15d65f |
| `desktop/public-search.mjs` | a70ecd8e3cdd7175 | 518862f80c48e069 |
| `desktop/screen-question-host.mjs` | fef8d5cdd56ca969 | 9bfc79fc9c1e2e65 |
| `desktop/shell.mjs` | 58a7f3a7171b6202 | e24c9e1fbfa7e896 |
| `output/desktop-bundle/conversation-ui.mjs` | bcbc42dd8450c83f | 412d3fa00b1e7912 |
| `output/desktop-bundle/knowledge-ui.mjs` | 00bb8397788692de | e7fc2bb40cc2282c |
| `output/desktop-bundle/knowledge.css` | d04bca2e4c8d67d3 | 7c3d8bd927658902 |
| `output/desktop-bundle/knowledge.html` | 8e69314d841922b5 | 137d667c9f2e63a6 |

- `knowledge.sqlite` 沿用 `user_version=2` 与原密钥。打开库时按需新建独立 `journal` 表，正文维持本机加密，已有业务记录无需迁移。回退旧版时该表可留存。发布前只读确认现有库及表状态，启动前保留现有知识库的恢复点，放在用户本机受保护资料范围内。花园业务库无结构或业务数据迁移，发布登记只改发布元数据。
- 文件级回退按清单反向恢复旧文件，移出本次新增模块，再受控重启。回退后的旧版从原资料目录读取词条。回退期间保留已有词条及新增表，避免把安装后已发生的用户操作一并撤回。

### 实际验证与限制

- `node work/feiyue-knowledge-release-20261129/prepare.mjs` 以正式目录只读文件生成候选，20 个文件前后摘要齐备，全部候选 JS 模块通过语法检查。`git diff --check -- personal-digital-companion/desktop` 退出码 0，仅有换行提示。
- 对候选运行 `node --test --test-reporter=spec agent/tests/knowledge-library.test.mjs`，29 项全部通过。候选问答宿主过滤「知识卡在知识库、仅有效提交、确认窗、查询网络」，4 项全部通过。覆盖先查本机、只发公开信息、一次 AI 返回、候选去重、别称反链、索引批量导出、旧事件和查证回执、并行确认、恢复及提醒失败时的入库状态。
- 用已安装 Electron 运行 `tools/run-electron-check.mjs …/qa/tools/test-knowledge-electron.mjs`，退出码 0。隔离资料用模拟模型和查询验证「肉肉」、菜单首次打开、浅深色标题栏、索引链接、气泡纠错、查证进行中与收录详情、导出和恢复预览。正式资料目录未参与测试。Electron 的既有加密 API 发出弃用提示。
- 扩大运行问答宿主套件时，非本次范围的「云端任务和服务器任务从问绯月按本机模板确认、创建、领取并回传」得到 `未取得可交付结果 · NOT_CONFIGURED`，而断言期望 `已取消`。用同一夹具在实际安装前像和开发树单独复跑，三处同样失败。当前候选验收采用与知识库发布范围直接相关的回归。奥星账户按约定未执行 AGY CLI。候选真实搜索与 AI 网络表现、正式资料上的长期自主轮询均待验证。

### 安装、发布后验证与花园登记

1. 待用户确认本节发布，临安装前检查活动任务和运行实例。逐一校验清单及候选 SHA-256，对已有文件备份后按清单替换。若替换失败，恢复已替换文件。若基线变化，重新比较候选。
2. 让绯月正常退出并完成在途收尾。旧主进程退出后等 5 秒，确认 8765 及单实例占用已释放，清除 `ELECTRON_RUN_AS_NODE`，用已核实的 Electron 独立非沙盒启动同一正式目录。
3. 核对新 PID、应用目录、原资料目录、8765 和 `/infoguide`，逐一复算实装摘要。由正式版「阅读与学习 → 知识库」验收指定查证、索引和查证视图可打开。测试数据留在隔离资料。正式数据发现异常时保留现场并按前像恢复。
4. 刷新线上花园版本与编号。2026-11-29 预查修订为 250，归属「网页角色组件」#16 → 「绯月知识库」#65，当前 `0.1`，成功发布拟记 `0.2`。拟新增一条知识库改善、一条 Windows 正式部署及其功能明细。项目与功能定义、Bug、种子及落地、关系、平台及平台功能、链接、数据源无需更新。以实装结果制备精确清单及 SQL，由用户确认实际编号、日期、前后值和结果，确认后提交清单与 SQL 并通过重启后的绯月登记，最后核对生产回读及批次签收。

### 实装回执

用户明确回复「部署」。2026-11-29 19:22:54 JST 验收完成。旧 PID 33836 正常退出，等待 5 秒后从同一正式目录独立启动新 PID 33392。20 个文件与候选摘要一致，`/infoguide` 返回 HTTP 200（REST v9）。登录启动项指向正式目录的 `desktop/login-start.js`，桌面快捷方式内记录同一正式目录。

首次文件替换遇到 Windows 拒绝访问，复核时正式代码仍为原基线。第二次因资料目录是到工作区的 Windows 联接，在建立恢复点前触发回滚并重新启动旧版。核实联接的实际目标后完成正式安装。安装前知识库完整性检查通过，原有版本为 2。新实例通过同一检查，新建独立加密回执表，词条数核对一致。

代码前像目录为 `G:\selftool\WebCharacter\work\feiyue-knowledge-release-20261129\install-backup-20261129-192239`。知识库恢复点位于正式资料的 `release-recovery/knowledge-before-20261129-192239.sqlite`，已检查其完整性。正式桌宠窗口已确认显示，用户按 Esc 停止桌面操作。正式菜单内查询、真实公开检索和长期自主轮询留待验收。源码 Git 与远端同步待办。

### 花园登记回执

用户明确回复「登记」。调用方核对线上修订 250、原版本 0.1 和三个未占用编号后，提交精确 JSON 与两步 SQL。SQL 提交 `3e33692e51c91f7daaf93a29772344d2a7754e0e`，确认摘要 `3a5bc3c001278fbe526114c3d887dc83bfce040c001d670012da738fdad4aedc`。正式绯月按原批次 `feiyue-knowledge-research-index-20261129` 入队。

绯月在 2026-11-29 19:36:21 JST 完成，两步均已核对。独立线上回读修订 252，确认新增改善 #121、部署 #136、功能明细 #231 的终值与归属一致，「绯月知识库」#65 当前版本为 0.2。调用方在 2026-11-29 19:37:58 JST 签收回执。

花园主项目的登记包与签收回执已同步到远端 `main`，回读指向 `e4301ab511b98b07f9bf3520ebb89bef96da6915`。远端同步仅增加本批的清单、两份 SQL 和回执。

---

## 2026-11-29 绯月文章 HTML 阅读版与复制地址

本次更新依据用户在确认开发版行为后发出的「更新」。范围为 Windows 正式版的文章离线 HTML 阅读版、文字 Markdown 和成品卡复制地址。目标为 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

### 基线与差异

六个源文件的安装前 Git blob 与 WebCharacter `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 一致。候选取实际安装目录为基线，仅带入本功能差异。正式实例核对时由 PID 30072 监听 8765，登录项与进程命令行指向上述正式目录，`GET /infoguide` 返回 200。

| 文件 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 | 更新 |
| --- | --- | --- | --- |
| `desktop/x-article.mjs` | `9C6BF1B76D75EB48` | `0FFE459F06230389` | 捕获正文结构、封面和内联媒体，输出离线 HTML 与文字 Markdown |
| `desktop/x-video.mjs` | `82DD6B69EEBBFE80` | `9B0E6FEEBBEA3F32` | 保存并优先打开 HTML，沿用同目录媒体、旧档 Markdown 和现有索引；提供本机参考路径 |
| `desktop/x-video-host.mjs` | `78B58DBB0A39B5AB` | `E06BF6BA9DB27521` | 成品路径写入系统剪贴板 |
| `desktop/x-video-preload.cjs` | `A0B5BB349B04C7E1` | `5E10F43A7FBD4317` | 暴露成品复制入口 |
| `desktop/x-video-ui.mjs` | `25797981D399EC59` | `E2D344C62692099B` | 成品卡「复制地址」 |
| `desktop/x-video.css` | `4A313CCE37730D18` | `0F70492DAAB15999` | 动作行在窄窗可换行 |

构建目录仅同步 `x-video-ui.mjs` 和 `x-video.css`。云端任务接线、命名改动与插件属于开发中的其他范围。数据库结构、业务数据及本机配置无变更，跳过数据库备份。新归档增加一个同目录 HTML 文件；旧档仍可打开 Markdown，可在正式版更新后按需用既有「更新重抓」生成阅读版。主动作从默认 Markdown 阅读器改为浏览器打开离线 HTML。

### 验证、发布与恢复

- 开发版 `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs` 40 项通过；源代码构建、下载面板和标题栏隔离检查通过。
- 使用 `node work/prepare-feiyue-article-html-release.mjs` 制作隔离候选。五个 JavaScript 模块及候选巡检脚本通过 `node --check`。用开发 Electron 的 `tools/run-electron-check.mjs` 运行候选 `tools/test-x-video-electron.mjs`，退出码 0，验证原有并行队列、Cookie、归档、新 HTML 真实加载本地 JPEG、Markdown 路径及 3 段视频路径复制、浅深色及 360 像素窄窗。候选测试提供模拟数据。 [开发复核](docs/reviews/X_ARTICLE_HTML_REVIEW_2026-11-29.md)
- 按散列核对并备份 6 个源文件和 2 个构建文件，再原子替换。由绯月正常退出，等 5 秒确认原 PID 和 8765 释放，清除 `ELECTRON_RUN_AS_NODE` 后从相同 Electron 和正式目录启动。核对新 PID、监听和实装文件散列。
- 若写入失败，恢复已替换的旧文件；启动异常可用同一前像恢复 8 个文件后受控重启。用户资料和现有归档随旧版继续使用。真实 X 原帖抓取、用户既有样本的更新重抓和系统浏览器实机效果待验证。

花园登记使用单独确认的实际清单，Git 与远端状态随实际执行补记。

### 实装回执

2026-11-29 15:49:00 JST，旧实例 PID 30072 正常退出，等待 5 秒确认进程与端口释放后，独立启动同一正式目录的新实例 PID 44824。8765 `infoguide` 返回 HTTP 200，六个源文件和两个构建文件的 SHA-256 与隔离候选一致。安装前 X 下载为 0 个在途、0 个排队。备份位于 `G:\selftool\WebCharacter\work\feiyue-article-html-release-20261129\install-backup`。本次尚未提交或推送，花园登记待用户确认。真实 X 样本及用户旧文章的更新重抓待实机验收。

花园草案 `feiyue-x-article-html-copy-20261129` 已按线上修订 248 只读制单。预定新增改善 #120、部署 #135 及明细 #230，归属网页角色组件 #16 → 绯月（桌面精灵）#61，版本拟从 35.7 更新到 35.8。确认摘要为 `72129991ecaa460f5e7a23372401d8d6e96458b11a61a6fe972c39bec90c6a2e`。草案在调用方，已向用户列出待确认条目。

---

## 2026-11-29 绯月日志巡检、转录补拟与手记重试

已安装至绯月 Windows 正式版。发布范围为五个桌面模块，涉及半岛故障冷却与兜底、转录补拟预算和错误码、手记重试让位，以及日志巡检按同次调用匹配恢复回执。

正式版重启、安装文件校验、本机接口和新增延后表结构均已核验。旧版仍可读取原有资料，回滚时恢复五个桌面模块并重启，独立延后表可保留。

111 项离线回归、桌面构建、外壳和隔离菜单热加载检查通过。完整热加载脚本停在视频循环解码断言，真实云端转录尚待验收。

---

## 2026-11-29 绯月 X 视频下载管理与长文归档 · 绯月 Windows 正式安装版 · 已部署并登记，待用户实机验收

状态：**已于 2026-11-29 00:31:52 JST 部署并受控重启在线（PID 23036，REST v9）**（用户回复“发布”）。**01:12:51 JST 花园登记与签收完成**（用户回复“登记”，批次 `feiyue-x-video-article-20261129`）；菜单实机点击、带 Cookie 长文抓取与真实 `yt-dlp` 下载待用户实机验收。

### 更新需求
- 用户原话：需求整理与实现见 [X_VIDEO_DOWNLOAD_REQUIREMENTS.md](docs/X_VIDEO_DOWNLOAD_REQUIREMENTS.md)（用户原话 1–11、规则 R1–R24），并按用户对复审意见确认的口径收口（F1 长文默认登录态、F6 搬迁改 `.local-tools.json` `xDownloadRoot` 并重启、F16 不做视频移出 `archive` 自动恢复、F18 文章内嵌视频不触发当日 `yt-dlp` 更新询问）。
- 本次指令：“目前自身一轮，确认没有严重bug就准备先部署一次，部署前commit&push一轮”。

### 变更与前后行为
| 项 | 安装前 | 安装后 |
| --- | --- | --- |
| 右键/托盘菜单「本地复盘」下方 | 紧接「常用链接」 | 新增「X视频下载与管理」分组（`登记下载`、`X视频管理` 两独立窗口） |
| X 视频下载与队列 | 无 | 复用本机 `yt-dlp.exe`（`.local-tools.json` 补 `ytDlp`）与 `ffmpeg`，最大 3 路固定槽位并行；超 1 小时自动暂停降级最低优先级；每日首次自动检查 + 强同意更新门禁；完成写入既有 `notices` 提醒带首帧缩略图与播放键；仅归档（移入 `archive\`）不删除；加密保存 `x.com` Cookie |
| X 长文与媒体归档 | 无 | 复用绯月内置 Electron 隐藏窗 + 独立临时会话（登录态 Cookie）抓长文/帖子、引用与前 N 条回复（0–10，默认 2）；平铺 `article.md` 与 `01.jpg`/`02.mp4` 至 `<名称>_<status_id>`；单并发 3 分钟全流程超时；重复 `status_id` 提示已存在且可原位更新重抓（旧版整目录移入 `archive\` 保留，不删除） |
| 便携目录索引 `catalog.json` | 无 | 根目录维护 `catalog.json`（只存安全相对路径），支持整体搬迁（改 `xDownloadRoot` 重启）、文章手工改名与移入/移出 `archive\` 自动同步、换根过滤与搬迁视频缩略图懒生成 |
| 既有功能（常用链接、语音/视频生成、抽卡、REST v9） | 现状 | 不变（`local-rest.mjs` 8765 接口未改动） |

### 来源与基线
- 来源仓库：`G:\selftool\WebCharacter\personal-digital-companion`，分支 `codex/workspace-checkpoint-20261120`（提交前基线 `4df2e89`，本次精准提交仅包含 X 视频与长文改动及本记录，工作区另 7 个无关文件与仓库外 `../=` 保留未入库）。
- 目标安装目录：`G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`（核对运行实例 PID `31380`，启动时间 `2026-11-28T10:58:21.115Z`，REST `version 9`，资料目录 `output/desktop-profile`）。
- 既有文件前像与候选比对（SHA-256 前 12 位；8 个既有代码/配置在安装版中与 `4df2e89` LF 归一化后完全一致；`desktop/README.md` 安装时将以安装版 `EB96781E19C4` 为基线精准插入本节说明）：

| 文件 | 安装前像 | 开发版候选 | 备注 |
| --- | --- | --- | --- |
| `desktop/shell.mjs` | `6A8681ABDFC9` | `D15193B75C35` | 挂载 `attachXVideo`、菜单入口与退出清理 |
| `desktop/menu-layout.json` | `706799C27200` | `C725EF4B862B` | 「本地复盘」下新增「X视频下载与管理」 |
| `desktop/source-updates.mjs` | `AE2BAE98A5EE` | `1215133579AA` | 登记 `x-video-quick.html` 与 `x-video.html` 热加载依赖 |
| `desktop/conversation-details.mjs` | `5A74EFFC0D35` | `FC5617197099` | 提醒列表支持 `x-download` / `x-download-alert` |
| `desktop/conversation-preload.cjs` | `96F880CFDF28` | `21C6042A1381` | 暴露 `xVideo` / `xVideoPlay` IPC |
| `desktop/conversation-ui.mjs` | `DC7B30C6F7EF` | `BCBC42DD8450` | 渲染下载完成缩略图播放/打开文章卡片 |
| `desktop/conversation.css` | `09CEB2A3D198` | `004389E85838` | `.xv-notice` 样式 |
| `desktop/screen-question-host.mjs` | `8F8C0255EDB4` | `FEF8D5CDD56C` | 透传 `xVideo` 到 `attachConversationDetails` |
| `desktop/README.md` | `EB96781E19C4` | `C3B34EF070FE` | 安装时按安装版插入 X 视频说明段 |
| `.local-tools.json` | `B475D04ED083` | `7082FE206476` | 安装版新增 `"ytDlp": "G:/DevTools/yt-dlp/yt-dlp.exe"` |
| 新增 `desktop/x-*`（10 个文件） | 无 | 见 `X_VIDEO_AND_ARTICLE_FIX_R2_SELF_AUDIT_2026-11-28.md` | `x-video.mjs`、`x-article.mjs`、`x-video-host.mjs`、`x-video-preload.cjs`、`x-video-shared.mjs`、`x-video-quick.*`、`x-video.*` |

### 数据、配置与兼容性影响
- 纯代码与 `.local-tools.json` 增加 `"ytDlp"` 配置，无数据库结构或业务数据变更，跳过数据库备份。
- 新增资料目录子目录 `x-video/`（`state.json`、`thumbs/`、`cookies.bin`）与下载根目录 `F:\Xdownload\`（含 `catalog.json`、`.downloading\`、`archive\`），互不影响原有业务表与 REST v9 接口。

### 实测命令与结果（提交前最新代码状态）
| 检查项 | 结果 |
| --- | --- |
| `node --test --test-timeout=30000 agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs G:\selftool\extratools\x-cookie-helper\netscape.test.mjs` | 33 / 33 通过（2.59s） |
| `node tools/build-desktop.mjs` & `node tools/test-desktop-shell.mjs` | 构建成功；桌面壳 7 / 7 PASS |
| 两轮复审复现脚本（`repro-core`、`repro-more`、`repro-electron`、`run-repro-ui-cookie`、`recheck-scraper`、`recheck-timing`、`run-recheck-e2e-safe`） | G1–G7 与 F2–F19 全部对应通过（详见 [R2 自审报告](docs/reviews/X_VIDEO_AND_ARTICLE_FIX_R2_SELF_AUDIT_2026-11-28.md)） |
| Electron 回归（`test-x-video-electron`、`test-panel-titlebar-electron`、`test-menu-popup-electron`、`test-menu-first-show-electron` 4 组） | 全部 EXIT:0，0 控制台错误 |

**未完成验证**：登录态下真实 X 线上长文/带引用回复帖子的首次实机抓取（待安装后由用户导入本人 Cookie 实测）；真实 `yt-dlp.exe` 视频下载与 `F:\Xdownload` 默认程序打开；正式安装版菜单冷启动首击。

### 风险与恢复方案
- 风险：`.local-tools.json` 若未配置 `ytDlp` 则视频下载会报缺少引擎；正式安装版 `desktop/README.md` 含已上线章节需按前像插入而非整文件覆盖。
- 恢复：安装前将全部 10 个既有前像备份至 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\output\install-backup-x-video-20261129\`；若启动或验收异常，删去新增 10 个 `desktop/x-*` 文件、全量还原备份并按相同步骤受控重启。

### 部署步骤与发布后验证方式
1. 取得用户对本次部署的明确确认。
2. 复核 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion` 内 10 个前像 SHA-256 与上表一致；备份至 `output/install-backup-x-video-20261129/`。
3. 写入 10 个新增 `desktop/x-*` 文件与 8 个既有改动文件，按安装版 `README.md` 插入说明段，`.local-tools.json` 补充 `"ytDlp": "G:/DevTools/yt-dlp/yt-dlp.exe"`。
4. 向运行中的绯月主窗口发送关闭请求正常退出，等待 5 秒确认旧进程（PID `31380`）、单实例锁与 8765 端口完全释放。
5. 清除 `ELECTRON_RUN_AS_NODE`，以独立非沙盒进程启动正式安装版，核对 `GET http://127.0.0.1:8765/infoguide` 新 PID 与 `version 9` 正常。
6. 请用户实机点击菜单「X视频下载与管理 → 登记下载 / X视频管理」，导入本人 X Cookie 验证长文与视频下载效果；收尾后按默认规则准备并确认花园登记清单再提交 `POST /v1/batches`。

### 部署回执（2026-11-29 JST）
- 安装前核对：10 个前像 SHA-256 与上表完全一致，`GET /v1/batches?unacknowledged=1` 无未签收批次；已完整备份至 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\output\install-backup-x-video-20261129\`。
- 写入与构建：10 个新增 `desktop/x-*` 文件与 8 个既有改动文件原子写入并核对哈希一致，`desktop/README.md` 按安装版保留既有段落并插入「X视频下载与管理」说明，`.local-tools.json` 保留原 `ffmpeg` 并补充 `"ytDlp": "G:/DevTools/yt-dlp/yt-dlp.exe"`；全部 `.mjs` `node --check` 通过并在正式目录重新构建 `output/desktop-bundle`。
- 受控重启与验收：向旧 PID `31380` 发送关闭请求并等待 5 秒确认旧进程、单实例锁与 8765 端口释放后，清除 `ELECTRON_RUN_AS_NODE` 独立启动正式安装版；核实新实例 PID `23036`（启动时间 `2026-11-29T00:31:52+09:00`）、命令行、资料目录 `output/desktop-profile` 及 `GET http://127.0.0.1:8765/infoguide` `version: 9` 一致。
- 花园登记回执（2026-11-29 JST）：
  - 主项目登记包单独提交 `7d2d6f3b63217219cd29f7dd0bbde0bb349d8444`（`G:\cloudflare\myapp` `main`，只含 `database/changes/feiyue-x-video-article-20261129/` 4 个文件），已普通推送到 `origin/main` 并回读一致。
  - 批次 `feiyue-x-video-article-20261129`（摘要 `efb4e22bbff5a86ecf60c9b67caf51efaf40e5e0ca637e837ff76b4a8f074e21`）于 `01:11:42 JST` 入队，`01:12:50 JST` 状态 `done`，3 步全部 `verified`（修订 `236～238`：改善 #112、#113，部署 #132、明细 #219，`绯月（桌面精灵）#61` 版本 `35.6 → 35.7`）。
  - `01:12:51 JST` 完成 `/ack` 签收；纯登记元数据，未做数据库备份。
- **待用户实机确认**：从菜单点开「X视频下载与管理 → 登记下载 / X视频管理」，导入本人 X Cookie 验证长文与 `yt-dlp` 下载。

---

## 2026-11-28 绯月动画生成器：语音制作、视频生成入口与借用接口 v9 · 绯月 Windows 正式安装版 · 已部署并登记，待用户实机验收

状态：**已于 2026-11-28 14:18 JST 部署并受控重启**（用户回复“确认部署”）。**14:24 JST 花园登记完成**（批次 `feiyue-studio-menu-20261128`），菜单实机点击待用户验收。

### 更新需求
- 用户原话：“开始部署和登记”；“花园登记部分重新检查序号”。
- 范围依据：`toolswithmodel/videostudio/docs/HANDOFF_2026-11-28.md` 第 1、8 节列出的未安装内容，加本次开发的“视频生成”入口。

### 变更与前后行为
| 项 | 安装前 | 安装后 |
| --- | --- | --- |
| 菜单「动画生成器」 | 切图校准 / Gemini 生图 / 本地生图 / GIF / 抽卡 | 增加「语音制作」「视频生成」，点击时按需启动 `voicestudio`（8767）、`videostudio`（8769）并打开页面 |
| 本机借用接口 | REST v8：ai / comfy / cli | REST v9：增加 agy 文本通道（单独排队、让位、可取消，提示词只经标准输入传入，`--sandbox --disable-slash-commands`） |
| 常用链接、抽卡及其他功能 | 现状 | 不变 |

### 来源与基线
- 来源：本仓库分支 `feat/video-studio-menu`，提交 `71ebef8`（合并 `eb707cf` 常用链接与 `c1ed93f` 视频生成入口；其中含 `8794f62`、`412f1bf`、`cf198e5`）。
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，准备时运行 PID `38056`（2026-11-28 14:08:46 JST 起监听），REST v8，资料目录 `output/desktop-profile`。
- 固定快照：[docs/releases/studio-menu-20261128/](docs/releases/studio-menu-20261128/)（9 个文件、`manifest.txt`、`SHA256SUMS`、`changed.diff`）。**安装只从该快照取文件**。以安装版为基线：换行随安装版；`desktop/README.md` 只插入两段；仓库中另有的 `configured-renderer.mjs`、`effect-preview.mjs` 差异不带入。

| 文件 | 安装前像 | 候选 |
| --- | --- | --- |
| `desktop/animation-maker.mjs` | `2C8D9587090E` | `5791D98DB6F3` |
| `desktop/agy-cli-client.mjs` | `2010A7DEC9EF` | `AAB982AC739E` |
| `desktop/ai-gateway.mjs` | `2BC462D61781` | `617527F4C446` |
| `desktop/borrow.mjs` | `3A153F8EB1EE` | `E2582F893492` |
| `desktop/local-rest.mjs` | `A6E8580D1282` | `0111E008C469` |
| `desktop/shell.mjs` | `C1018926FCA1` | `6A8681ABDFC9` |
| `desktop/menu-layout.json` | `AB725C0A9275` | `706799C27200` |
| `desktop/README.md` | `2C4D3AF715AE` | `EB96781E19C4` |
| `docs/LOCAL_GARDEN_API.md` | `5F3C08E01EF3` | `07DA07102A6F` |

### 菜单打开后实际运行的代码
三个本机服务直接从源码目录启动，不随本次安装复制文件：
- `G:/selftool/toolswithmodel`（`341d07d`）。另有视频进度条修正与实测记录 7 个文件尚未提交，从目录启动时同样生效；见该仓库 `RELEASE_REVIEW.md`。
- `G:/selftool/webmcreator`（`e3fe090`）。工作区另有他处未提交的提示词改动，启动服务时一并生效；见该仓库 `RELEASE_REVIEW.md`。

### 数据、配置与外部影响
- 无数据库结构与业务数据变更，纯代码发布，跳过数据库备份。
- 借用接口版本号 8 → 9；v8 调用方（动画生成器生图与放大）沿用原通道。
- agy 通道仅在其他程序请求时调用 agy，消耗用户额度；绯月自身在用或额度冷却时让借用方等待。

### 实际验证（2026-11-28 JST，候选代码）
| 检查 | 结果 |
| --- | --- |
| `node --test`：`borrow-agy`、`borrow`、`local-rest-garden`、`skill-hot-update`、`animation-maker`、`quick-links-host`、`card-draw` | 49 / 49 |
| `node tools/build-desktop.mjs` 后 `node tools/test-desktop-shell.mjs` | 通过（菜单含常用链接、语音制作、视频生成、抽卡） |
| `test-menu-popup-electron`、`test-menu-shell-electron` | 通过 |
| 候选 `agy-cli-client.mjs` 的 `runAgyIsolated` 真实改写一次（账户 `asura`，提示词与解析用语音制作实现） | 8 秒成功，返回可解析的改写台词 |
| 快照 6 个 `.mjs` `node --check`、菜单 JSON 解析、相对安装版差异核对（文档无删除行） | 通过 |

**未完成**：`test-panel-titlebar-electron` 本次未跑（未改面板）；菜单弹窗未截图对照；安装版冷启动首击、从菜单实际拉起两个服务、绯月正式实例的借用让位行为，安装后验证。语音真实引擎与生图真实脚本未跑；视频真实模型只跑过简单小人的循环与插 1 帧。

### 风险与恢复
- 另一会话当天 14:06 安装过常用链接，其花园登记与本仓库 `RELEASE_REVIEW.md` 改动尚未提交。安装前重新核对 9 个前像，任一不符即停止。
- 恢复：9 个文件先备份到安装目录 `output/install-backup-studio-menu-20261128/`；异常时全部还原并按相同步骤重启。

### 部署步骤与发布后验证
1. 取得用户明确部署确认。
2. 核对 9 个前像 SHA-256；`GET /v1/batches?unacknowledged=1` 确认无进行中批次。
3. 备份 9 个前像，从快照写临时文件、校验后改名写入，复核 SHA-256。
4. 向绯月主窗口发送关闭请求正常退出，等待 5 秒确认旧进程、单实例锁与 8765 端口已释放。
5. 清除 `ELECTRON_RUN_AS_NODE`，以独立非沙盒进程启动正式安装版。
6. 核对 `/infoguide`：`version 9`、新 PID 与监听进程一致、资料目录不变、`borrow.channels` 含 `agy`。
7. 提交一次 agy 借用测试任务并读回结果；启动两个服务核对 `/api/status`，不装载模型。
8. 菜单点击效果由用户实机确认。
9. 重读花园，把最终清单交用户确认后提交 `POST /v1/batches`，读回并签收。

### 花园登记清单（用户回复“确认登记”；2026-11-28 14:21 JST 按最新线上值制单）
现值：目录修订 `226`（常用链接批次已于 14:15 JST 登记并签收，占用改善 #106、部署 #128，版本 35.4 → 35.5）；归属 #16 网页角色组件 → #61 绯月（桌面精灵），现版本 `35.5`。清单摘要 `dea1ca90b71b3d216030f5701a80db34476c328813fab2769fe74ab042c517bd`；草案副本在本目录 `output/garden-draft-studio-menu-20261128/`（不入 Git），登记包在主项目 `database/changes/feiyue-studio-menu-20261128/`。

| # | 归属项目 | 归属功能 | 记录类型 | 标题 | 内容与行为变化（含版本） | 验收依据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 网页角色组件 | 绯月（桌面精灵）#61 | 改善 #107（新增，done） | 菜单「动画生成器」增加「语音制作」入口 | 按需启动本机分段配音页面（voicestudio）：逐段生成与调整、一次一份或三份、连续试听、拼接导出；与视频生成、本地生图互斥。假引擎测试通过，真实语音引擎冒烟与菜单实机点击待补。（不增版） | 单测与页面实测 | 已登记 |
| 2 | 网页角色组件 | 绯月（桌面精灵）#61 | 改善 #108（新增，done） | 本机借用接口增加 agy 文本通道（REST v9） | 本机程序可借用 agy 做文本改写：单独排队、绯月忙时让位、可取消，提示词只经标准输入传入，不放开工具权限。安装后经正式实例改写一次成功。（不增版） | 专项单测、真实改写一次、安装后读回 | 已登记 |
| 3 | 网页角色组件 | 绯月（桌面精灵）#61 | 改善 #109（新增，done） | 菜单「动画生成器」增加「视频生成」入口 | 按需启动本机视频页面（videostudio）：参考图加提示词生成短视频，0～3 张中间帧、一次一条或三条、历史与选中保留、3～6 段拼接；启动前检查其他功能占用与显存。真实模型已跑通 384×576、3 秒的循环与插 1 帧、取消和拼接，其他组合与菜单实机点击待补。（不增版） | 测试、页面实测、真实模型冒烟 | 已登记 |
| 4 | 网页角色组件 | 绯月（桌面精灵）#61 | 改善 #110（新增，done） | 本地生图支持一次一份或三份 | 本地生图页改三栏；一次三张可整组取消、失败原种子重试，按相同输入成组对比；与语音制作、视频生成互斥；取消“再生成”按钮。假脚本测试通过，真实模型出图待确认。（不增版） | 单测与页面实测 | 已登记 |
| 5 | 网页角色组件 | 绯月（桌面精灵）#61 | 部署（新增） | 绯月（桌面精灵）部署记录 | [发布成功:feiyue-studio-menu-20261128] 动画生成器语音制作与视频生成入口、借用接口 v9 上线：Windows 正式版绯月 9 文件安装并受控重启在线（PID 28424，REST v9）。提交 71ebef8；本机页面服务提交 toolswithmodel f917103、webmCreator e3fe090。菜单实机点击与语音、生图真实引擎待确认。（部署 #129、明细 #216，版本 35.5 → 35.6，时间 2026-11-28 14:18:48 JST） | 安装回执与最终读回 | 已登记 |

版本与编号以上表为准。

无需更新：项目、功能定义、种子、种子落地、Bug、关系、平台、平台功能、链接、数据源；语言学习对练、题库代行、绯月知识库、报纸模块、角色播放器、任务链本次不涉及。

### 部署回执（2026-11-28 JST）
- 安装前核对：9 个前像与清单一致；卡片抽取开关关闭，无进行中的花园批次，本机任务均已完成。
- 过程偏差：首次执行安装脚本时变量名冲突（PowerShell 不分大小写），9 个前像备份被写到 `G:/selftool/toolswithmodel` 下的临时目录，随后在第一个暂存步骤停止；核对安装文件未改动、无残留临时文件后，把该备份移到安装目录 `output/install-backup-studio-menu-20261128/` 并逐个复核摘要，再重新安装。
- 写入：14:18:03，9 个文件经临时文件校验后改名写入，复核 0 项不符，无残留。
- 重启：14:18:26 向桌宠主窗口发送关闭请求，旧 PID `38056` 于 14:18:33 退出；等待 5 秒确认安装版进程与 8765 监听已释放。14:18:48 经资源管理器启动，新 PID `28424`，命令行指向原安装目录。
- 验收（14:19）：`/infoguide` `version 9`、PID 一致、资料目录不变、`borrow.channels` 为 ai/comfy/cli/agy；语音制作侧探测通过；提交一次 agy 借用任务，queued → running → done，返回可解析的改写台词；安装版 `animation-maker.mjs` 拉起视频服务，`/api/status`、`/api/occupancy` 正常（未占用模型）并经 `/api/quit` 退出；语音服务以临时数据目录、不自动装载模型启动，两个接口正常后关闭。
- **待用户确认**：从菜单实际点开“语音制作”“视频生成”。

### 花园登记回执（2026-11-28 JST）
- 提交前复核：14:22 运行 `db:sync-schema`（新增对象 0），目录修订仍为 226，实例 PID `28424` 与 8765 监听一致。
- 登记包在主项目单独提交 `268c7f46d183e43164fc4704ef0d6b92d613207d`（6 个文件与确认草案逐字节一致，主项目其他未提交改动未动），已普通推送到 `origin/main`，回读一致。
- 14:23:27 入队（202），14:24:57 状态 `done`，5 步均 `verified`（修订 227～231）。
- 独立读回（修订 231）46 项核对全部一致：改善 #107～#110（done）；部署 #129、明细 #216，版本 35.5 → 35.6；#61 部署次数 68。
- 14:25:27 完成 `ack`，无待回执批次。纯登记元数据，未做数据库备份。

---

## 2026-11-28 绯月常用链接（Quick Links）· 绯月 Windows 正式安装版 · 已部署并登记，待用户实机验收

状态：**已于 2026-11-28 14:07 JST 部署并受控重启，14:15 JST 花园登记与签收完成，待用户实机验收**。两轮代码与规范复审已闭环（`G:/selftool/extratools/docs/reviews/IMPLEMENTATION_REVIEW_2026-11-28.md`、`IMPLEMENTATION_RE_REVIEW_2026-11-28.md`），核心/宿主单测及完整 Electron 回归均已通过。

### 需求与验收
需求与设计基线见 `G:/selftool/extratools/quick-links/REQUIREMENTS.md` 与 `DESIGN.md`（方案 B）。要点：
- 右键 / 托盘一级菜单「本地复盘」正下方新增「🔗 常用链接」分组，首项固定「⚙ 应用链接设置」，分隔线后展示最多 10 条已登记链接（不显示序号，悬停原生 `title` 显示备注，未填备注时显示 URL，点击调用 `shell.openExternal` 打开默认浏览器）。
- 「应用链接设置」面板支持登记（中文名称 `1..24` 字、仅 `http://`/`https://` URL、备注 `0..80` 字）、`Ctrl+Enter` 提交、编辑、二次确认删除（`确认删除？`）、重复 URL 提醒但不阻止保存、拖拽手柄与 `↑/↓` 调序（保持与菜单顺序一致）。
- 配置文件损坏时不覆盖原文件，展示错误并支持重试加载；`360px` 窄窗及浅/深色双主题无横向滚动。

### 目标、基线与差异
- **目标**：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（当前运行 PID `18360`，`instance.started` 2026-11-28T04:21:39.306Z，即 13:21 JST，REST v8，资料目录 `output/desktop-profile`）。
- **来源**：`G:/selftool/extratools` `main @ 1822c39` 与 `G:/selftool/WebCharacter` `codex/workspace-checkpoint-20261120 @ eb707cf`。
- **固定快照**：[docs/releases/quick-links-20261128/](docs/releases/quick-links-20261128/)（`files/desktop/` 15 个文件、`manifest.txt`、`SHA256SUMS`）。**安装只从该固定快照取文件**。
- **合入方式**：以安装版为基线精准合入「常用链接」改动（保留安装版原文与换行符）；开发工作区尚未安装的「语音制作（`voiceStudio`）」菜单与 `agyBorrow` 通道**不带入**。

| 文件 | 安装前像 SHA-256 前 12 位 | 候选前 12 位 | 前后行为 |
| --- | --- | --- | --- |
| `desktop/menu-layout.json` | `D34A73D4619E` | `AB725C0A9275` | 「本地复盘」下新增 `quickLinks`（「常用链接」）入口 |
| `desktop/shell.mjs` | `3B6B98D4D186` | `C1018926FCA1` | 挂载 `attachQuickLinks`、动态菜单、`updated` 热重载与 `cleanup` 清理 |
| `desktop/README.md` | `1CD133B78C0B` | `2C4D3AF715AE` | 补充「常用链接」入口与操作说明 |
| `desktop/menu-popup.mjs` | `B510B0D0A9C3` | `810062F777EA` | 透传 `fyTitle` 为 `title`，并向自绘菜单发送工作区最大高度 `maxHeight` |
| `desktop/menu-preload.cjs` | `127A8C5103C7` | `1C3785D41AA2` | `onShow` 透传 `maxHeight` |
| `desktop/menu-ui.mjs` | `0F621CC894EB` | `4802395183B4` | 渲染 `button.title = item.title \|\| item.label`，应用 `menu.style.maxHeight` |
| `desktop/menu.css` | `3B11D852449F` | `C92A54F8C98E` | `#menu` 改为纵向 Flex，`#items` 支持超长展开内部滚动 |
| `desktop/source-updates.mjs` | `7B877DC7C160` | `AE2BAE98A5EE` | `pages` 登记 `quick-links.html` 及其样式/脚本依赖 |
| `desktop/interaction-skills.mjs` | `7F8D0BB73CC1` | `E2C2BB4FE517` | 支持「常用链接 / 应用链接设置」问句指引，按标签长度降序匹配 |
| `desktop/quick-links-core.mjs` | 新增 | `3B913A160DC6` | 核心存储、校验、上限 10 条、原子写盘与菜单项数据生成 |
| `desktop/quick-links-host.mjs` | 新增 | `45B75D308653` | Electron 窗口宿主、可信帧与 `http/https` 校验、菜单项与外链错误兜底 |
| `desktop/quick-links-preload.cjs` | 新增 | `FBE457DFEEB1` | 暴露受控 `window.quickLinks` 接口 |
| `desktop/quick-links-ui.mjs` | 新增 | `FB8F39414016` | 面板交互、调序焦点保留、二次确认删除、重复 URL 跳卡与错误重试 |
| `desktop/quick-links.css` | 新增 | `2F327E149FBB` | 复用 `feiyue-surface.css` 令牌，支持 360px 窄窗与浅/深色双主题 |
| `desktop/quick-links.html` | 新增 | `73F2C018288D` | 月印标题栏面板页面与严格 CSP |

### 数据、配置与外部影响
- 无数据库结构与业务数据变更，纯代码发布，跳过数据库备份。
- 首次登记链接时在当前 `profile` 下生成 `quick-links/quick-links.json`；配置文件损坏时不覆盖原文件，返回错误状态并允许重试。
- 不新增后台轮询或外部 API 调用；点击链接仅在主进程二次校验 `http:`/`https:` 后交由系统默认浏览器打开。

### 实际验证（2026-11-28 JST）

| 检查 | 结果 |
| --- | --- |
| 快照 15 文件 `node --check`、`JSON.parse` 与 `SHA256SUMS` 生成 | 通过 |
| `node --test --test-timeout=15000 g:\selftool\extratools\quick-links\quick-links-core.test.mjs` | 6/6 通过 |
| `node --test --test-timeout=15000 agent/tests/quick-links-host.test.mjs` | 1/1 通过 |
| `node tools/test-desktop-shell.mjs` | 通过（含「常用链接」一级/二级菜单与全量壳层断言） |
| `electron tools/run-electron-check.mjs tools/test-menu-popup-electron.mjs` | 通过（浅/深色渲染、展开边界与子项点击） |
| `electron tools/run-electron-check.mjs tools/test-menu-shell-electron.mjs` | 通过（角色与托盘右键自绘菜单一致） |
| `electron tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs` | 通过（8 面板浅/深色、360px 无溢出、`Ctrl+Enter`、调序焦点保留、二次确认删除） |

**未完成项**：真实桌面安装版冷启动首击可见性、鼠标悬停原生 tooltip、真实点击拉起系统浏览器及鼠标拖拽排序将在安装重启后由实机验证。

### 风险与恢复方案
- **风险**：文件替换期间旧进程若触发热加载，可能短暂找不到新动作；须将 15 个文件全部核对写入后再统一退出并重启绯月。
- **恢复方案**：9 个已有安装文件备份至安装目录 `output/install-backup-quick-links-20261128/`；异常时还原这 9 个文件、删除 6 个新增文件，并按相同重启步骤恢复。

### 部署步骤与发布后验证
1. 取得用户明确部署确认。
2. 核对安装版 9 个前像 SHA-256 与 6 个新增目标不存在，确认无进行中任务。
3. 备份 9 个前像至 `output/install-backup-quick-links-20261128/`，从固定快照原子写入 15 个文件并核对 SHA-256。
4. 让 PID `18360` 正常退出，等待 5 秒确认旧进程、单实例锁与 8765 端口已释放。
5. 以独立非沙盒进程并清除 `ELECTRON_RUN_AS_NODE` 拉起正式安装版，核对 `GET http://127.0.0.1:8765/infoguide` 新 PID 与资料目录不变。
6. 用户实机打开「常用链接 → 应用链接设置」，登记/排序/编辑/悬停查看备注并点击跳转验证。
7. 读取线上花园生成精确清单经用户确认后，经本机 REST `POST /v1/batches` 完成登记并回读签收。

### 花园登记清单（草案，待安装后核对线上再确认）

| 归属项目 | 归属功能 | 记录类型 | 标题 | 内容与行为变化（含版本） | 验收依据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 网页角色组件 | 绯月（桌面精灵）（既有，#61） | 改善 | 新增「常用链接」右键菜单与「应用链接设置」面板 | 一级菜单新增「常用链接」，支持最多 10 条 `http/https` 链接登记、编辑、二次确认删除、拖拽与 `↑/↓` 调序及悬停备注（不单独增版） | 需求与两轮复审报告、单测与 Electron 回归结果 | 草案 |
| 网页角色组件 | 绯月（桌面精灵）（既有，#61） | 部署 | 绯月常用链接（Quick Links）安装 | 按实际安装结果登记「发布成功」及实际时间，版本由现值（预计 `35.4`）递增至 `+0.1`（预计 `35.5`） | 安装回执、`/infoguide` 核对与实机验证 | 草案 |

无需更新（草案）：项目、功能定义、种子、种子落地、Bug、关系、平台、平台功能、链接、数据源；语言学习对练、题库代行、知识库、报纸模块本次不涉及。

### 部署回执（2026-11-28 JST）
- 写入前核对：9 个前像 SHA-256 与清单一致，6 个新增目标不存在；9 个前像已备份至安装目录 `output/install-backup-quick-links-20261128/desktop/`。
- 原子写入与校验：15 个文件经 `.install-tmp` 校验 SHA-256 后改名写入安装目录 `desktop/`，复核 0 项不符，无残留 `.install-tmp`。
- 受控退出与重启：旧主进程 PID `18360` 于 `14:07:05 JST` 正常退出；等待 5 秒后确认 `LEFT_PROC=0` 与 `127.0.0.1:8765` 监听已释放；清除 `ELECTRON_RUN_AS_NODE` 后独立拉起新进程 PID `31448`（`instance.started` `2026-11-28T05:07:16.708Z`，即 `14:07:16 JST`）。
- 实例与产物核验：`GET http://127.0.0.1:8765/infoguide` 返回 `version: 8`、`pid: 31448`（与 8765 监听 `OwningProcess` 一致）、资料目录为原安装目录 `output/desktop-profile`；`output/desktop-bundle/` 中 5 个更新前端文件与 `desktop/` SHA-256 全部一致。
- **待用户确认**：实机右键打开「常用链接 → 应用链接设置」与悬停/外链跳转验证，以及下方精确花园登记清单确认。（花园登记已完成，见下）

### 花园登记回执（2026-11-28 JST）
- 只读核对花园目录修订 `224`：归属 `#16` 网页角色组件 → `#61` 绯月（桌面精灵），原版本 `35.4`（部署次数 `66`）。向用户展示完整清单后，用户回复「确认登记」。`reviewHash` 为 `8e0a8c6ee0b9dfb362c5dc6fd3d8e3fe0fe295d3b4f5ca01fb75b5cf446ae8b4`。
- 登记包 `database/changes/feiyue-quick-links-20261128/`（`registration.json`、`step-001.sql`、`step-002.sql`）已单独提交至主项目 `G:\cloudflare\myapp` `main`（提交 `d2c402f0bc4ed30952968b9a65b1245886887dfd`）并推送至 `origin/main`。
- 批次 `feiyue-quick-links-20261128` 于 `14:15:00 JST`（`05:15:00Z`）入队 `http://127.0.0.1:8765/v1/batches`，两步均 `verified`：
  - Step 1（改善 `#106`）：`14:15:14 JST` `verified`，修订 `225`
  - Step 2（部署 `#128` / 明细 `#215`，版本 `35.4 → 35.5`）：`14:15:31 JST` `verified`，修订 `226`
- 批次于 `14:15:38 JST` 完成（`state: done`），并于 `14:15:40 JST` 完成 `POST /v1/batches/feiyue-quick-links-20261128/ack` 签收。

---

## 2026-11-28 绯月抽卡（OpenAI 生图）· 绯月 Windows 正式安装版 · 已部署并登记，待用户实机验收

状态：**已于 2026-11-28 13:21 JST 部署并受控重启**（用户回复“确认安装”），**13:31 JST 花园登记完成**。实机效果与真实密钥出图尚未验收，回执见本节末尾。第三方复审两轮（`docs/reviews/CARD_DRAW_COMPLIANCE_REVIEW{,_R2}_2026-11-28.md`），意见处理见同目录 `CARD_DRAW_COMPLIANCE_RESPONSE{,_R2}_2026-11-28.md`；第 2 轮修改后未再送第三方复审。

### 需求与验收
用户原话与 R1–R21 见 `docs/CARD_DRAW_REQUIREMENTS.md`。要点：绯月菜单「动画生成器 → 抽卡」；人物、服装、动作参考图加提示词；开关打开后每分钟低画质出一张；勾选的下一轮优先 2048 高清；图片只存本机，未勾选可一键移回收站；首次成功后密钥用系统加密保存；不设上限。验收见需求第 7 节。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。当前运行 PID `24008`（`instance.started` 2026-11-28T02:09:07Z，即 11:09 JST；REST v8；资料目录 `output/desktop-profile`）。Electron 可执行文件在开发工作区 `desktop/node_modules`，启动参数指向安装目录。
- 来源：`codex/workspace-checkpoint-20261120` @ `3bf0629`（功能提交 `b546400`）加未提交的第 1 轮复审修复。开发工作区另有他处正在进行的“常用链接”改动（2026-11-28 13:07 起），**不在本次范围**；候选在其写入前组装，固定快照与安装前像逐项核对一致。
- 固定快照：[docs/releases/card-draw-20261128/](docs/releases/card-draw-20261128/)（`files/` 17 个文件、`changed.diff`、`manifest.txt`、`SHA256SUMS`）。**只从快照取文件**。
- 合入方式：以安装版为基线逐处合入，保留安装版换行与内容；开发区尚未安装的“语音制作”菜单和 agy 借用通道**不带入**。

| 文件 | 安装前像 SHA-256 前 12 位 | 候选前 12 位 |
| --- | --- | --- |
| `desktop/shell.mjs` | `99EBC82E1C62` | `3B6B98D4D186` |
| `desktop/menu-layout.json` | `013E34894F0D` | `D34A73D4619E` |
| `desktop/source-updates.mjs` | `CDFE3D82133A` | `7B877DC7C160` |
| `desktop/README.md` | `EEC0075FC64E` | `1CD133B78C0B` |
| `desktop/card-draw.mjs` | 新增 | `6A59477E288B` |
| `desktop/card-draw-host.mjs` | 新增 | `0FB896D89972` |
| `desktop/card-draw-preload.cjs` | 新增 | `4F874561DA12` |
| `desktop/card-draw.html` | 新增 | `1245CC2C707C` |
| `desktop/card-draw.css` | 新增 | `982BD5F3E49C` |
| `desktop/card-draw-ui.mjs` | 新增 | `522E1471CC63` |
| `desktop/card-draw-words.json` | 新增 | `9BBCDE4C7E21` |
| `docs/CARD_DRAW_REQUIREMENTS.md` | 新增 | `2BC32E94B713` |
| `docs/CARD_DRAW_DESIGN.md` | 新增 | `80A68F8312E2` |
| `agent/tests/card-draw.test.mjs` | 新增 | `E4D67982AD00` |
| `tools/test-card-draw-electron.mjs` | 新增 | `EAABD555D496` |
| `tools/menu-panel-capture.mjs` | `B30ED5A48BC7` | `9A380445CB81` |
| `tools/test-menu-first-show-electron.mjs` | `5516C738C202` | `4228837B6AE9` |

前后行为：
- `shell.mjs`：挂载抽卡宿主与调度器；菜单动作 `cardDraw`；暂停和高清完成时头顶提示 8 秒；热加载窗口清单与退出清理各加一项。其余行为不变。
- `menu-layout.json`：「动画生成器」子菜单末尾加分隔线和「抽卡」。
- `source-updates.mjs`：登记抽卡页面依赖，启动时自动复制到 `output/desktop-bundle`（复查：现有 77 个构建文件与源码一致，重启只新增抽卡文件）。

### 数据、配置与外部影响
- 无数据库结构与业务数据变更，纯代码发布，跳过数据库备份。
- 新增数据只在第一次使用时产生：资料目录 `card-draw/`（状态、参考图、加密密钥）与系统“图片”文件夹 `绯月抽卡\`。
- 安装后开关默认关闭且无密钥，**不会发任何请求**。用户打开开关并填密钥后，按 OpenAI 账号计费；调度器常驻主进程，关窗仍继续，开关状态重启后保持。
- 新的外部访问：`api.openai.com` 生图与改图接口（Node `fetch`，不走系统代理；开发时本机不带密钥访问返回 401，可直连）。

### 实际验证（2026-11-28 JST）
候选树为安装版复制件（不含 `output`、`desktop/node_modules`、模型）加快照文件，位于 `G:/selftool/WebCharacter/work/card-draw-release-20261128/candidate`；对照树 `baseline-run` 为同一安装版复制件。Electron 使用开发工作区的可执行文件。

| 检查 | 结果 |
| --- | --- |
| `node tools/build-desktop.mjs` | 通过 |
| `node --test agent/tests/card-draw.test.mjs` | 12/12 |
| `test-card-draw-electron`（假接口、临时目录） | 通过 |
| `test-panel-titlebar-electron`、`test-menu-shell-electron` | 通过 |
| `test-menu-first-show-electron card`（角色/托盘 × 自然/首次被吞） | 4/4 |
| `capture-menu-panels-electron` 浅色、深色 | 通过，含抽卡默认宽与 360 宽 |
| `tools/test-desktop-shell.mjs` 原样 | 基线与候选同在第 182 行失败：安装版自带断言缺现有的「动画生成器」菜单 |
| 同上，临时副本只补该菜单名 | 基线与候选 7 项全过；副本已删除 |
| `test-menu-popup-electron` 原样 | 基线与候选同因上述过时断言失败 |
| 同上，临时副本只补该菜单名 | 基线 3/3；候选 7 次中 6 次通过、**第 1 次超过 200 秒未结束，原因未查明**，其后连续 6 次通过（最后 4 次各约 5 秒）；副本已删除 |
| 全量 `node --test --test-force-exit --test-timeout=45000 agent/tests/*.test.mjs` | 候选 607：557 过 / 44 失败 / 3 取消 / 3 跳过；基线 595：545 / 45 / 2 / 3。两边失败清单 47 项逐项一致，候选独有 0 项 |

全量测试这次**未按前例**清云端密钥或屏蔽 agy CLI；两边在同一环境运行，只用于对照。真实密钥出图、花费、2048 输出、回收站、头顶气泡、真实拖放与剪贴板**未验证**。

### 复审第 2 轮修改与复验（2026-11-28 JST，上表为修改后的摘要）
用户原话“先修再装”。修改 3 个文件（修改前摘要：页面脚本 `F66207945FDA`、抽卡检查 `F89A86439B04`、截图脚本 `1898C8DB7A85`）：
- R2-1：提示词框中带文字的粘贴按文字处理；多文件时先取图片类型。修前在 Electron 检查复现（事件被拦、槽位报“读不了”），修后通过。理论空值保护未采纳。
- R2-2：绘制后 `bitmap.close()`。“超 8MB 提示冲突”未采纳（现流程达不到该上限）。
- R2-3：公共截图巡检补高清页签。

| 复验（更新后的候选） | 结果 |
| --- | --- |
| 构建，产物与源码页面脚本摘要一致 | 通过 |
| 抽卡单元测试 | 12/12 |
| `test-card-draw-electron`、`test-panel-titlebar-electron` | 通过 |
| `test-menu-first-show-electron card tray drop-first` | 通过 |
| `capture-menu-panels-electron` 浅色、深色（含高清页签） | 通过，各约 32 秒；抽卡三页签两种宽度共 12 张。补高清页签前的那次深色运行明显偏慢但正常结束，原因未查 |

本次只改页面脚本与检查脚本，未重跑全量 Agent 测试、桌面壳与菜单弹窗检查，下表中它们的结果来自修改前的候选。

### 未完成与风险
- 实际单价与能否在预期时间内用完额度未知；OpenAI 可能要求组织验证。
- 复制文件期间旧进程会尝试热加载新菜单并因缺少动作而保留旧菜单；若只复制菜单就重启，菜单会退回只剩「重启绯月」「退出」。17 个文件须全部复制并核对后再重启。
- “常用链接”若先于本次装入安装版，`shell.mjs` 等前像会变化，须重新合入、验证并再次确认。
- `safeStorage` 同步接口有弃用提示（现有学习模块同样使用）。

### 恢复方案
6 个有前像的文件备份至安装目录 `output/install-backup-card-draw-20261128/`，异常时还原这 6 个、删除 11 个新增文件，按同样方式重启。资料目录 `card-draw/` 与图片可保留，旧版不读取。

### 部署步骤与发布后验证
1. 取得本次部署确认。只把抽卡相关改动提交进 Git（开发区文件现混有他处改动，按快照与逐处差异挑选），推送当前分支。
2. 复查 6 个前像摘要与 11 个新增目标不存在；确认没有进行中的绯月任务、面板可关闭。
3. 备份前像，从快照复制 17 个文件并逐个核对 SHA-256。
4. 让绯月退出，等待 5 秒，确认旧进程与 8765 端口已释放。
5. 以原启动命令独立拉起（非沙盒进程，清除 `ELECTRON_RUN_AS_NODE`）。
6. 核对 `GET /infoguide`（新 PID、资料目录不变）与进程命令行指向安装目录；整树比对。
7. 用户实机：菜单进入抽卡；填密钥后抽无参考图一张、带参考图一张、高清一张（计费）；看花费、清理进回收站、气泡。
8. 结果明确后核对线上花园数据，按用户确认的清单制单并经本机接口登记。

### 花园登记清单（草案，待确认）
本次**未读取**线上花园（生产读取须另行授权），编号、现值与版本在部署后核对；有出入则改清单并重新确认。

| 归属项目 | 归属功能 | 记录类型 | 标题 | 内容与行为变化（含版本） | 验收依据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 网页角色组件 | 绯月（桌面精灵）（既有） | 改善 | 新增抽卡：参考图自动出图与高清重绘 | 菜单「动画生成器 → 抽卡」；定时低画质出图、勾选高清、本机保存与清理；不单独增版 | 需求第 7 节、本表验证与用户实机结果 | 草案 |
| 网页角色组件 | 绯月（桌面精灵）（既有） | 部署 | 绯月抽卡安装 | 按实际结果记「发布成功」及实际时间，版本现值 +0.1；失败按实记录且不增版 | 安装回执与实机结果 | 草案 |

无需更新（草案）：项目、功能定义、种子、种子落地、Bug、关系、平台、平台功能、链接、数据源；语言学习对练、题库代行、知识库、报纸模块本次不涉及。

### 部署回执（2026-11-28 JST）
- 安装前提交 `aa6ca71` 已推送到 `origin/codex/workspace-checkpoint-20261120` 并回读一致；只含抽卡相关改动，开发区他处的“常用链接”改动未提交、未带入。
- 写入前核对：6 个前像摘要与清单一致，11 个新增目标不存在，快照摘要全部符合。6 个前像备份至安装目录 `output/install-backup-card-draw-20261128/`。17 个文件经临时文件校验后改名写入，复核 0 项不符，无残留临时文件。
- 13:21:18 对 PID `24008` 发送 `CloseMainWindow`，13:21:24 正常退出（未强杀）；等待 5 秒，旧进程与 8765 监听均已释放。
- 经资源管理器打开桌面快捷方式启动，新 PID `18360`（13:21:37，父进程 explorer），命令行指向安装目录；`GET /infoguide` 版本 8、资料目录不变，端口归属新进程。启动命令未带 `--feiyue-login`。
- 整树比对（排除 `output`、`node_modules`、模型）：差异为清单内 17 个文件；另有 `skills/evidence-reading`、`skills/tool-response` 下的 `.publish.lock` 只在早先复制的基线副本中存在，不属本次写入。
- 构建目录中抽卡页面 3 个文件与源码一致。启动后日志无菜单、热加载或抽卡告警；唯一一条“菜单动作不存在：cardDraw”记录于 13:21:06，来自复制期间的旧进程，与发布前预计一致。
- 核对时资料目录无 `card-draw`、系统图片目录无 `绯月抽卡`：尚未填密钥、未发出任何请求。
- **待用户确认**：菜单「动画生成器 → 抽卡」能打开；填密钥后抽无参考图、带参考图各一张与高清一张（计费）；花费显示、清理进回收站、头顶气泡。
- **待办**：核对线上花园数据后按上表出具体清单，经用户确认再提交本机接口。（已完成，见下）

### 花园登记回执（2026-11-28 JST）
- 只读目录修订 222；归属 #16 网页角色组件 → #61 绯月（桌面精灵），当时版本 35.3，无既有抽卡记录。向用户展示两步清单后，用户回复“确认登记”。清单摘要 `51ae791fff5f527ae340364689fc98099c950b522eb5e8de6ca04af625903550`。
- 登记包 `database/changes/feiyue-card-draw-20261128/` 在主项目单独提交 `c58810d7a0d09d41a91821a4a0f2e8f4254889d0`，三个文件与展示草稿逐字节一致。**未推送**：主项目本地 `main` 与 `origin/main` 分叉（提交时本地多出此前未推送的提交、远端另有 21 个提交），推送需合并他处改动，超出本次范围。
- 批次 `feiyue-card-draw-20261128` 13:31 入队，两步均 `verified`（修订 223、224），13:31:56 完成。
- 独立读回（修订 224）20 项核对全部一致：改善 #105（done）；部署 #127、明细 #214，版本 35.3 → 35.4；#61 部署次数 66。
- 13:32:33 已签收（ack），无其他待回执批次。
- 补充（用户回复“推送”）：只把本次登记包叠在远端 `main`（基点 `d4a4269`）上生成提交 `52075a3af73e35123c7ad88f993273965efc7451` 并普通推送，回读一致；改动仅 3 个文件，与登记所用提交 `c58810d` 中内容逐一相同。批次回执引用的 `c58810d` 仍只在本地。本地 `main`、工作区未提交改动及其余未推送提交（46 个）均未动，分叉仍待整理。（已整理，见下条）
- 主项目分支合并（用户回复“解决冲突，进行合并”）：合并提交 `4f75bb2ee1a5846f5f15cc2730a4669953f97fb0` 已普通推送到远端 `main`，本地与远端一致；`c58810d` 现已在远端历史中。唯一提交冲突 `docs/design/database/CHANGELOG.md` 按时间顺序保留两侧；合并结果相对原远端只多本地 101 个登记包文件和该日志，代码一致。4 个未提交文件与合并结果重叠：`integrations/garden/source.json` 为已提交旧版，采用新版；`selfexam/api.mjs` 保留本地扩展版；`RELEASE_REVIEW.md`、数据库 `CHANGELOG.md` 保留从未提交的几行，均仍未提交。其余未提交改动原样保留。花园、陪练路由、备份与热力图测试 70/70。合并前备份在主项目 `myapp/.cloudflare-backup/merge-main-20261128/` 与引用 `refs/backup/merge-20261128/*`。

## 2026-11-27 陪我学习列表版面、翻页与续练归属 · 绯月 Windows 正式安装版 · 已部署并登记（界面效果待用户确认）

状态：**已于 2026-11-27 14:49 JST 部署，花园 14:58 JST 登记完成。**第三方审核：未进行。仅桌面改动，网关与数据库不变。

### 需求与验收
用户看过正式版截图后的原话（按提出顺序）：

> 布局不够合理／这一页是不是没有翻页机制／题库练习页面也是／不管那一页，列表最多10行／页面逻辑似乎有问题，检查／准备发布审核

验收项 L1～L4 见 `REQUIREMENTS.md`「陪我学习：列表版面、翻页与续练归属」。「最多 10 行」按每页最多 10 条实现，语言页为 10 个场景行，为代理解释，用户可改。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，当前运行 PID `34384`（`instance.started` 2026-11-27T04:01:32.852Z，REST v8，资料目录 `output/desktop-profile`）。
- 来源：`codex/workspace-checkpoint-20261120` @ `9c78dc4`（远端同名分支与 `main` 一致）加未提交改动。5 个文件的安装前像与上次发布快照一致。
- 固定快照：[docs/releases/study-list-20261127/](docs/releases/study-list-20261127/)（`files/desktop` 5 个文件、`desktop.diff`、`SHA256SUMS`、卡内翻页检查脚本）。只从快照取文件。

| 文件 | 安装前像 SHA-256 前 12 位 | 候选前 12 位 | 前后行为 |
| --- | --- | --- | --- |
| `desktop/study-host.mjs` | `D2646D4B21C9` | `C0C3F26DF5EC` | 总览只把未交卷的正式考试列为可续；复盘记录接口返回当页与总数 |
| `desktop/study-relay.mjs` | `F143C743C878` | `8A1D746EB872` | 来源题库目录每页取 10 条 |
| `desktop/study-store.mjs` | `39683F473791` | `0F802CAFBC1E` | 总览带语言材料的场景与话题；记录与续练每页 10 条；新场次标题带话题 |
| `desktop/study-ui.mjs` | `482F028CD618` | `F14B89E543E2` | 语言页一行一个场景；各列表常驻页码、每页 10 条；续练只在题库页 |
| `desktop/study.css` | `16E20F179312` | `82044FCFEFC6` | 场景行、翻页样式；正文限宽 960px → 1200px |

不带入：安装版与仓库原有差异（`desktop/README.md`、`configured-renderer.mjs`、`effect-preview.mjs` 及部分 `skills/` 版本文件）；测试与文档不复制。

### 数据和配置影响
- 无结构变更、无配置与密钥变更，纯代码发布，跳过数据库备份。
- 只影响之后新开的语言场次：标题带话题。既有记录不改写。2026-11-27 只读核对：题库材料 2 份、语言材料 30 份、场次 4 场（含 1 场进行中的抽题练习，保留可续），中继记录 0 条。

### 实际验证（2026-11-27 JST）
候选树为安装版复制件加上表 5 个文件，另放入当前仓库的 2 个单元测试和测试脚本；公共模型与依赖用目录联接，验证后已解除。
- 全量 `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs`（清云端密钥，`FEIYUE_AGY_PATH` 指向不存在文件）：候选 603 项 584 过 / 16 失败 / 3 跳过；安装版基线 595 项 574 过 / 18 失败 / 3 跳过。候选的 16 项失败全部在基线名单内；基线多出的 2 项是安装目录自带的旧版学习测试（仍断言已移除的语言取材）。
- `tools/test-desktop-shell.mjs`、`test-menu-popup-electron`、`test-study-electron`（日语样本 `G:/voicesample/日语源/reference2.wav`）、`test-panel-titlebar-electron`、`test-private-chat-electron`：通过。本机模型与系统浏览器为替身。
- `check-paged.mjs`（渲染层接口替身）：场景内 12 个话题、继续上次 10 条含正式考试、复盘记录翻页与返回保持页码、12 条评论翻页并在新增后跳到末页，通过。
- `tools/test-study-shared-worker.mjs`（本机 Workerd，候选桌面 + 当前网关 `main`）：通过。
- 开发复核：`docs/reviews/STUDY_LIST_LAYOUT_REVIEW_2026-11-27.md`（有条件通过）。

### 未完成与风险
- 安装版内实际观感待用户确认。
- 窄窗口和较矮窗口里，10 个场景行需要滚动查看。
- 刷题场次底栏只有「下一题」；开始后放下的抽题练习只能进入后结束。两处本次未改。
- 复制文件后、重启前，旧主进程配新页面会让复盘记录报错；复制到重启之间保持学习面板关闭。
- 候选与基线共有的 16 项测试失败未处理。

### 恢复方案
5 个前像备份至安装目录 `output/install-backup-study-list-20261127/`，异常时还原并按同样方式重启。旧版可正常读取本版写入的数据。

### 部署步骤与发布后验证
1. 取得本次部署确认。只把本次改动提交进 Git，推送当前分支并合入 `main`；核对上表文件与 `main` 一致。
2. 确认学习面板已关闭、无进行中的任务；复查 5 个前像摘要。
3. 备份前像，从快照复制 5 个文件并逐个核对 SHA-256。
4. 让绯月退出，等待 5 秒，确认旧进程与 8765 端口已释放。
5. 经资源管理器以原启动命令独立拉起，清除 `ELECTRON_RUN_AS_NODE`。
6. 核对 `GET /infoguide`（新 PID、资料目录不变、v8），做整树比对。
7. 用户确认：语言页一行一个场景并能分辨话题；各列表底部有页码；语言页没有「继续上次」，题库练习页有。
8. 结果明确后按用户确认的清单制单并登记花园。

### 花园登记清单（草案，待确认）
依据 2026-11-27 只读目录（修订 214）。编号由正式制单分配；本次未运行 `db:sync-schema` 与 `prepare`，部署后按当时基线制单，有变化则重新确认。

| 序 | 归属（项目 #16 网页角色组件） | 动作 | 内容 | 版本 |
| --- | --- | --- | --- | --- |
| 1 | #63 语言学习对练 | 新增改善（done） | 语言页按场景归组一行一个场景，列表每页 10 条并常驻页码 | 不增版 |
| 2 | #64 题库代行 | 新增改善（done） | 题库、来源目录、复盘记录与逐题复盘每页 10 条并常驻页码 | 不增版 |
| 3 | #64 题库代行 | 新增 Bug（已修复，严重度 0） | 题库续练出现在语言对练页，已交卷的正式考试仍列为可续 | 不增版 |
| 4 | #63、#64 | 新增一条发布、两项明细 | 按实际结果记「发布成功」及实际时间；失败则按实记录且不增版 | #63 `0.4 → 0.5`；#64 `0.4 → 0.5` |

无需更新：项目、功能定义、种子、种子落地、关系、平台、平台功能、链接、数据源；#61 绯月（桌面精灵）本次不涉及。

### 部署回执（2026-11-27 JST）
- 用户确认：回复「部署」。花园清单另行确认。
- Git：提交 `87de41b` 推送 `codex/workspace-checkpoint-20261120` 并快进 `main`，远端两个分支回读一致；`main` 上 5 个文件与快照一致（忽略行尾）。
- 安装前核对：学习面板未打开，任务库无执行中记录，学习库 4 场（1 场进行中的抽题练习），中继记录 0 条，5 个前像未变。
- 安装：前像备份至 `output/install-backup-study-list-20261127/`，复制后 5 个文件逐个核对 SHA-256 一致。
- 重启：旧 PID `34384` 收到结束请求后于 14:49:26 正常退出，等待 5 秒确认无残留且 8765 已释放；经资源管理器以原启动命令拉起，新 PID `9612`，`instance.started` 2026-11-27T05:49:38.361Z，资料目录不变，`GET /infoguide` 为 v8。
- 装后核对：整树比对（忽略行尾）学习文件无差异，仅剩部署前已有的 3 个 `desktop` 文件、14 个 `skills` 版本文件和开发区独有的 `workflows/comfyui/versions`；学习页产物与安装文件一致；`study.sqlite` quick_check 正常、场次数不变。
- 花园：用户对清单回复「确认并登记」。写前运行 `db:sync-schema`（新增对象 0），修订 218 与确认清单一致（部署前草案依据的 214 之后有其他登记，两项版本未变）。审核包提交主站本地 Git `9d15a183ae5236af882ae1dbb0defa5b78fcfedf`（沿用历次做法仅本地提交）。批次 `feiyue-study-list-20261127`（reviewHash `eb83d9d17828487388f6907012a1368b54a4baebc1ac7903fd6021bca5cc5d6c`）14:56:50 入队，14:58:05 四步全部 verified（修订 219～222：改善 #103、#104，Bug #37，部署 #126／明细 #212、#213），14:58:37 ack。独立回读 6 行与清单一致，#63、#64 均为 0.5，#61 保持 35.3。
- 未在安装版内实点学习面板（功能验证来自内容相同的候选树），实际观感待用户确认。

---

## 2026-11-27 陪我学习合并发布：对练精简、返回导航与界面、与网页端对齐 · 绯月 Windows 正式安装版 · 已部署并登记（界面与线上效果待用户确认）

状态：**已于 2026-11-27 13:01 JST 部署，花园 13:07 JST 登记完成。**第三方审核：未进行。下文至「花园登记清单」为部署前记录，实际结果见本节末「部署回执」。

> **本记录取代下一节「语言对练精简」的待确认发布。** 候选包含该节全部内容及其后的两批改动，只需确认本记录。若旧记录先被部署，须重做本候选的前像核对。
>
> **顺序：先发 `subscriptions-api`，后装绯月。** 网关记录见 `G:/selftool/informationManage/api-worker/RELEASE_REVIEW.md` 同日节。

### 需求与验收
用户原话（按提出顺序）：

> 从来源取材原来是干嘛的／现在是不是没用了，语言联系又不需要本地保存中途开始／按建议精简
>
> 优化陪我学习页面的页面功能和逻辑，基本没有返回上一级的功能，至少要能返回到自己所属功能的主页面才对。／另外美化下界面，这个界面允许默认全屏
>
> 你核对下网页端的功能，答题和复核时是不是少了评论和知识库联动功能／和网页端对齐／链接网页库／知识库不需要拉到本地／这部分联动现在能挂一个知识库主链接就行／准备发布审核

验收项见 `REQUIREMENTS.md`：T1～T4（语言对练精简）、N1～N5（返回导航、界面与默认铺满）、W1～W4（笔记、考后复盘、评论、知识库链接）。「默认全屏」按窗口最大化实现，为代理解释，用户可改。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，当前运行 PID `20092`（`instance.started` 2026-11-27T02:38:24Z，REST v8，资料目录 `output/desktop-profile`）。
- 来源：`codex/workspace-checkpoint-20261120` @ `bb887c9`（远端同名分支与 `main` 一致）加未提交改动。7 个文件的安装前像与上一节记录一致。
- 固定快照：[docs/releases/study-parity-20261127/](docs/releases/study-parity-20261127/)（`files/desktop` 7 个文件、`desktop.diff`、`SHA256SUMS`）。只从快照取文件。

| 文件 | 安装前像 SHA-256 前 12 位 | 候选前 12 位 | 前后行为 |
| --- | --- | --- | --- |
| `desktop/cloud-connection.mjs` | `AF284A64317F` | `9CF9AF7D90AC` | 学习连接只放行 `/api/study/v1/` |
| `desktop/study-host.mjs` | `BCC055D28660` | `D2646D4B21C9` | 离开即结束语言场次；首次打开最大化；返回结束接口；笔记关窗落盘；评论、复盘、知识库链接接口 |
| `desktop/study-materials.mjs` | `389B00FE584A` | `3B807B9C49D4` | 从题目来源键取知序线上题号 |
| `desktop/study-relay.mjs` | `2A3E42001CBB` | `F143C743C878` | 删语言取材；笔记随进度与交卷同步；评论和复盘读写 |
| `desktop/study-store.mjs` | `2756EEA39098` | `39683F473791` | 结束语言场次；本机考试笔记与考后复盘 |
| `desktop/study-ui.mjs` | `A0432BD184AD` | `482F028CD618` | 返回按钮与功能归属、页签常驻、页面重排；笔记、复盘、评论、知识库按钮 |
| `desktop/study.css` | `906CC1618CEB` | `16E20F179312` | 宽屏限宽、横幅、卡片、对话气泡、成绩环与动效 |

不带入：安装版与仓库原有差异（`desktop/README.md`、`configured-renderer.mjs`、`effect-preview.mjs` 及部分 `skills/` 版本文件）；测试、工具与文档不复制。

### 数据和配置影响
- 无本机数据库结构变更、无配置与密钥变更。场次正文新增可选字段 `note`、`reflections`。纯代码发布，跳过数据库备份。
- 打开学习面板时，未完成的语言场次会结束或删除（删除不可恢复）。2026-11-27 只读核对：库内 2 场且均已完成，中继记录 0 条，部署时不改动旧记录。部署前复查。
- 新增写入线上：用户保存评论、正式考试的笔记和复盘时写知序库，与网页版同一份。「知识库」按钮只用系统浏览器打开固定地址。

### 实际验证（2026-11-27 JST）
候选树为安装版复制件加上表 7 个文件，另放入当前仓库的 2 个单元测试和测试脚本；公共模型与依赖用目录联接，验证后已解除。
- 全量 `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs`（清云端密钥，`FEIYUE_AGY_PATH` 指向不存在文件）：候选 603 项 584 过 / 16 失败 / 3 跳过；安装版基线 595 项 576 过 / 16 失败 / 3 跳过。失败用例名完全相同。
- `tools/test-desktop-shell.mjs`、`test-menu-popup-electron`、`test-study-electron`（日语样本用 `G:/voicesample/日语源/reference2.wav`）、`test-panel-titlebar-electron`、`test-private-chat-electron`：通过。本机模型与系统浏览器为替身。
- `tools/test-study-shared-worker.mjs`（本机 Workerd，候选桌面 + 候选网关 + 主站知序处理器）：通过。
- 开发复核：`docs/reviews/STUDY_NAV_UI_REVIEW_2026-11-27.md`、`STUDY_WEB_PARITY_REVIEW_2026-11-27.md`（均为有条件通过）。

### 未完成与风险
- 安装版内实际观感、实体麦克风、线上评论与复盘效果待用户确认。本轮未实测 GPT-SoVITS 朗读（朗读代码本次未改）。
- 发音服务首次加载时间不稳定（多数约 18 秒，曾见约 47～49 秒），原因未查。
- 生成对话进行中仍不能返回，只能关窗。
- 评论或复盘的网络回执丢失后再次保存，可能出现重复条目，可手动删除。正式复盘版本冲突时提示后需重新打开该记录。
- 候选与基线共有的 16 项测试失败未处理。

### 恢复方案
7 个前像备份至安装目录 `output/install-backup-study-parity-20261127/`，异常时还原并按同样方式重启。旧版忽略新增字段。回退前先把正式考试未同步的笔记提交完：旧版不认识笔记草稿，会一直显示「尚待提交」。被删除的无回答语言场次不恢复。

### 部署步骤与发布后验证
1. 取得本次部署确认。网关先发布并通过后检。
2. 只把快照内容提交进 Git，推送当前分支并合入 `main`；核对上表文件与 `main` 一致。
3. 复查未完成语言场次和未同步的正式场次；确认学习面板已关闭、无进行中的任务；复查 7 个前像摘要。
4. 备份前像，从快照复制 7 个文件并逐个核对 SHA-256。
5. 让绯月退出，等待 5 秒，确认旧进程与 8765 端口已释放。
6. 经资源管理器以原启动命令独立拉起，清除 `ELECTRON_RUN_AS_NODE`。
7. 核对 `GET /infoguide`（新 PID、资料目录不变、v8），做整树比对。
8. 用户确认：学习窗口默认铺满；子页面有返回；语言页无「从来源取材」；模考可写笔记，复盘页可写复盘、读评论；「知识库」打开网页知识库。
9. 结果明确后按用户确认的清单制单并登记花园。

### 花园登记清单（草案，待确认）
依据 2026-11-27 只读目录（修订 209）。编号由正式制单分配；本次未运行 `db:sync-schema` 与 `prepare`，部署后按当时基线制单，有变化则重新确认。取代下一节的草案。

| 序 | 归属（项目 #16 网页角色组件） | 动作 | 内容 | 版本 |
| --- | --- | --- | --- | --- |
| 1 | #63 语言学习对练 | 新增改善（done） | 对练精简：语言页去掉线上取材，场次离开即结束、已答内容记入复盘 | 不增版 |
| 2 | #63 语言学习对练 | 新增改善（done） | 陪我学习：逐级返回与功能归属、默认铺满、界面美化 | 不增版 |
| 3 | #64 题库代行 | 新增改善（done） | 与网页端对齐：考试解题笔记、考后复盘、题目评论、知识库主链接；返回导航与界面 | 不增版 |
| 4 | #64 题库代行 | 新增 Bug（已修复） | 11-25 网关发布丢失题库「已做题」标记，未见题只能按本机记录筛选 | 不增版 |
| 5 | #63、#64 | 新增一条发布、两项明细 | 按实际结果记「发布成功」及实际时间；失败则按实记录且不增版 | #63 `0.3 → 0.4`；#64 `0.3 → 0.4` |

无需更新：项目、功能定义、种子、种子落地、关系、平台、平台功能、链接、数据源；#61 绯月（桌面精灵）本次不涉及。

### 部署回执（2026-11-27 JST）
- 用户确认：对本记录回复「部署」。花园清单另行确认。
- 网关先行：`subscriptions-api` 版本 `6c3be04f-8323-4863-a5dd-5d97b2298155`，12:59:45 切至 100% 流量，绑定、变量与 Secret 名与前版一致。
- Git：提交 `030c070` 推送 `codex/workspace-checkpoint-20261120` 并快进 `main`，远端两个分支回读一致；`main` 上 7 个文件与快照一致（忽略行尾）。
- 网关源码：informationManage 提交 `6796ee779a8edc1d3b601533a794199c6a135765` 推送新分支 `codex/study-parity-20261127`（基于 `4c7c652`）并回读一致，提交内容与已部署候选一致、接口测试 41 项通过。
- 安装前核对：学习面板未打开，学习库 2 场均已完成、中继记录 0 条，任务库无执行中记录，7 个前像未变。
- 安装：前像备份至 `output/install-backup-study-parity-20261127/`，复制后 7 个文件逐个核对 SHA-256 一致。
- 重启：旧 PID `20092` 收到结束请求后于 13:01:11 正常退出，等待 5 秒确认无残留且 8765 已释放；经资源管理器以原启动命令拉起，新 PID `34384`，`instance.started` 2026-11-27T04:01:32.852Z，资料目录不变，`GET /infoguide` 为 v8。
- 装后核对：`desktop`、`src`、`skills`、`workflows` 整树比对（忽略行尾）中学习相关文件无差异，仅剩部署前已有的 3 个 `desktop` 文件、14 个 `skills` 版本文件，以及开发区独有的发布锁和 `workflows/comfyui/versions`；学习页产物与安装文件一致；`study.sqlite` quick_check 正常、场次数不变。
- 花园：用户对清单回复「确认并登记」。写前运行 `db:sync-schema`（新增对象 0），修订仍为 209、版本与确认清单一致。审核包提交主站本地 Git `2af3d9adac1cf4410f43625c50c21b48d5c50a73`（主站 `main` 与远端分叉，沿用历次做法仅本地提交）。批次 `feiyue-study-parity-20261127`（reviewHash `326ee8c4be5ce73718e89c01f7cd5ec3657452d757bdd909f10d5e99d0bd0254`）13:06:09 入队，13:07:36 五步全部 verified（修订 210～214：改善 #100、#101、#102，Bug #36，部署 #124／明细 #209、#210），已 ack。独立回读 7 行与清单一致，#63、#64 均为 0.4，#61 保持 35.3。
- 未在安装版内实点学习面板（功能验证来自内容相同的候选树）。线上评论、复盘与实际观感待用户确认。

---



## 2026-11-27 语言对练精简：去掉线上取材与中途续练 · 绯月 Windows 正式安装版 · 待用户确认部署

（2026-11-27 补注：已并入上一节「陪我学习合并发布」，不单独部署。以下为原记录。）

状态：**发布审核已准备，尚未部署。** 安装目录未写入任何文件；改动未提交 Git；花园未写入。第三方审核：未进行。

> **注意：开发区有并行改动，本审核只覆盖固定快照。** 候选于 11:57 JST 组装并验证；12:06 起另一会话「陪我学习页面导航功能」在同一目录改动 `study-ui.mjs`、`study-host.mjs`、`study.css`（页面导航、界面样式、首次打开最大化），仍在进行，未经本审核。本次发布对象固定为 `docs/releases/study-trim-20261127/files/` 内 5 个文件（哈希见下表），不得从开发区当前文件复制或整份提交。若改为合并发布，须在对方完成后重做候选、验证与本审核。

### 需求与验收
用户原话：「从来源取材原来是干嘛的」「现在是不是没用了，语言联系又不需要本地保存中途开始」「按建议精简」「准备发布审核」。确认的建议内容与验收项 T1～T4 见 `REQUIREMENTS.md`「语言对练精简：去掉线上取材与中途续练」。本次覆盖早期「退出重开可续练」对语言场次的要求。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，当前运行 PID `20092`（`instance.started` 2026-11-27T02:38:24Z，REST v8，资料目录 `output/desktop-profile`）。
- 来源：`codex/workspace-checkpoint-20261120` @ `bb887c9`（本地、远端分支与 `origin/main` 一致）加未提交改动。忽略行尾比对，下表 5 个文件的安装前像与 `bb887c9` 一致。

| 文件 | 安装前像 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 前后行为 |
| --- | --- | --- | --- |
| `desktop/study-ui.mjs` | `A0432BD184AD` | `A26C4AD70E46` | 线上取材按钮只在题库页；目录页只列题库；语言页空状态提示改写 |
| `desktop/study-host.mjs` | `BCC055D28660` | `33D26836C686` | 回主页、打开复盘、关窗时结束语言场次；取材接口只收题库参数 |
| `desktop/study-store.mjs` | `2756EEA39098` | `09BA700F5219` | 新增 `closeLanguage`：已提交轮次结算入复盘，无非空回答的场次删除；切换文字剧本时同样执行 |
| `desktop/study-relay.mjs` | `2A3E42001CBB` | `6E53BC3B9F02` | 删去语言目录与下载分支，题库目录和下载不变 |
| `desktop/cloud-connection.mjs` | `AF284A64317F` | `9CF9AF7D90AC` | 学习连接只放行 `/api/study/v1/`，不再放行语言读取路径 |

不带入：安装版与仓库原有差异（`desktop/README.md`、`configured-renderer.mjs`、`effect-preview.mjs` 及部分 `skills/` 版本文件）；测试、工具与文档不复制。

### 数据和配置影响
- 无结构变更、无配置与密钥变更。
- 行为带来的数据写入：打开学习面板时，本机学习库中未完成的语言场次会结束或删除（删除不可恢复）。2026-11-27 只读核对：库内 2 场，未完成 0 场，部署时不会改动旧记录。部署前复查；若出现未完成语言场次，先备份对应行再安装。
- 除上述外为纯代码发布，跳过数据库备份。
- `subscriptions-api` 的语言只读接口保持在线，本次不改云端。

### 实际验证
候选树为安装版复制件加上表 5 个文件（公共模型与依赖用目录联接，验证后已解除；资料目录为独立临时目录）；验证时另放入当前仓库的两个单元测试和三个 Electron 脚本。
- 全量 `node --test --test-timeout=60000 agent/tests/*.test.mjs`（清掉三个云端密钥、AGY 视为未安装）：候选 602 项 583 过 / 16 失败 / 3 跳过；安装版基线 595 项 576 过 / 16 失败 / 3 跳过。失败用例名完全相同。
- 候选 Electron 通过：`test-desktop-shell`、`test-menu-popup-electron`、`test-study-electron`（含日语样本）、`test-panel-titlebar-electron`、`test-private-chat-electron`。
- 候选临时脚本通过：T1～T4 界面实点；本机 GPT-SoVITS 朗读（停留约 21 秒进对练首句 3.0 秒，重放 0.9 秒，关窗后发音进程释放）。
- 开发树另跑过 `test-study-shared-worker`（本机 Workerd，知序联调）通过。
- 复核：`docs/reviews/STUDY_VOICE_GENERATE_REVIEW_2026-11-27.md`「追加记录：语言对练精简」。

### 未完成与风险
- 发音服务首次加载时间不稳定：多数约 18 秒；本轮候选关窗重开后立即进对练一次为 46.8 秒，上次安装版检查一次为 49.1 秒。原因未查，本次未改语音代码。
- 安装版内实际界面效果待用户确认。
- 离开语言场次后无法从原位置继续，这是本次确认的行为。
- 候选与基线共有的 16 项测试失败未处理。

### 恢复方案
5 个前像备份至安装目录 `output/install-backup-study-trim-20261127/`，异常时还原并按同样方式重启。数据侧：已结算的场次旧版可正常回看；被删除的无回答场次不恢复。

### 部署步骤与发布后验证
1. 取得本次部署确认。只把快照内容提交进 Git（按快照写入索引，不改动开发区工作文件，并行改动保持未提交），推送当前分支并合入 `main`；核对上表文件与 `main` 一致。
2. 复查学习库未完成语言场次；确认学习面板已关闭、无进行中的任务。
3. 备份前像，从快照目录复制 5 个文件并逐个核对 SHA-256。
4. 让绯月退出，等待 5 秒，确认旧进程与 8765 端口已释放。
5. 经资源管理器以原启动命令独立拉起，清除 `ELECTRON_RUN_AS_NODE`。
6. 核对 `GET /infoguide`（新 PID、资料目录不变、v8），装完做整树比对。
7. 用户确认：语言页无「从来源取材」，题库页仍有；语言场次离开后不出现在「继续上次」，已答内容在复盘记录。
8. 结果明确后按用户确认的清单正式制单并登记花园。

### 花园登记清单（草案，待确认）
依据 2026-11-27 只读目录（修订 209）。编号由正式制单分配；本次未运行 `db:sync-schema` 与 `prepare`，部署后按当时基线制单，有变化则重新确认。

| 序 | 归属（项目 #16 网页角色组件） | 动作 | 内容 | 版本 |
| --- | --- | --- | --- | --- |
| 1 | #63 语言学习对练 | 新增改善（done） | 对练精简：语言页去掉线上取材，场次离开即结束、已答内容记入复盘 | 不增版 |
| 2 | #63 语言学习对练 | 新增一条发布、一项明细 | 按实际结果记「发布成功」及实际安装时间；失败则按实记录且不增版 | `0.3 → 0.4` |

无需更新：项目、功能定义、种子、种子落地、Bug、关系、平台、平台功能、链接、数据源；#61 绯月（桌面精灵）本次不涉及。

---

## 2026-11-27 语言对练音色、自动朗读与对话生成 · 绯月 Windows 正式安装版 · 已部署并登记（界面与听感待用户确认）

状态：**已于 2026-11-27 11:38 JST 部署，花园 11:44 JST 登记完成。** 安装版界面与听感待用户确认。第三方审核：未进行。下文「需求与验收」至「花园登记清单」为部署前记录，实际结果见本节末「部署回执」。

用户确认（2026-11-27 JST）：对本记录与下列花园清单回复「部署并登记」。执行前发现分支新增已推送提交 `c120001`（11:23 JST，仅 5 份 ComfyUI 工作流 JSON，不在安装清单内），随本次合入 `main`。仓库无 CI 工作流与 Pages，推送 `main` 不触发部署。

### 需求与验收
用户原话（按提出顺序）：

> 核查绯月的语言对练功能，这个功能需要特殊指定参考音色和对应prompt，其他时候使用默认，现用内容记录为 爱丽， 然后加入一个  日语源  G:\voicesample\日语源，我以后可能添加更多，每次一个wav语音音色参考和一个prompt对应wav语音内容文本。现阶段，日常使用 爱丽 ，日语联系 采用日语源

> 语言陪练现在启动功能时，默认启动发音服务，且启动未关闭界面就不会释放（不管用没用），并且支持自动朗读a角色内容和重放。未加载完成时对话仍旧可以执行

> 关窗指的时退出整个对练模块。／另外对练因该是要有选择能力／然后把生成能力也搬过来，但是api走本地这一套。／按照 agy cli ,bandao ,gemini,deepseek的顺序 依次兜底／改成打开即加载／准备发布审核

追问确认：切到题库练习或复盘记录不释放，只有关窗才释放；对练里要能选音色。验收项 V1～V5 见 `REQUIREMENTS.md`「语言对练的音色、朗读与对话生成」。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，当前运行 PID `17916`（`instance.started` 2026-11-26T23:59:49Z，REST v8，资料目录 `output/desktop-profile`；启动方式为开发区 `desktop/node_modules/electron/dist/electron.exe` 加安装目录 `desktop`，登录启动项经 `desktop/login-start.js`）。
- 来源：`codex/workspace-checkpoint-20261120` @ `a66e908`（与 `origin/main` 同一提交）加未提交改动。忽略行尾逐文件比对，下表 13 个既有文件的安装前像与 `a66e908` 一致。

| 文件 | 安装前像 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 前后行为 |
| --- | --- | --- | --- |
| `desktop/ai-gateway.mjs` | `38CF58D09316` | `2BC462D61781` | 新增 `askOrderedJson`：AGY CLI → 半岛 → Gemini → DeepSeek 官方逐家兜底；原有调用链不变 |
| `desktop/bubble-voice-worker.py` | `30EC36060819` | `61B89B67C0A9` | 参考音频由固定文件名改为按请求指定的音色目录；提示语种按文本判断；启动参数少一项 |
| `desktop/bubble-voice.mjs` | `9647B94996D9` | `EE3D8203E128` | 读 `voices.json` 选音色；可列出、切换音色；朗读按用途定语种；环境变量改为 `FEIYUE_VOICE_ROOT` |
| `desktop/dictation-host.mjs` | `8BFBE3435605` | `247D6A6AACF1` | 单个输入框可指定中文听写，其余语种行为不变 |
| `desktop/dictation-preload.cjs` | `AE93261A59E0` | `853713A2ED5E` | 开始录音时传语种 |
| `desktop/dictation-ui.mjs` | `915382E9EE41` | `D924230BF097` | `bindDictation` 增加可选 `language` |
| `desktop/source-updates.mjs` | `2617EEB9405C` | `CDFE3D82133A` | 学习页依赖登记朗读两个模块 |
| `desktop/study-generate.mjs` | 新增 | `DCAE00A0F92B` | 情景对话生成（先脉络后对话） |
| `desktop/study-host.mjs` | `E00B55EE30E4` | `BCC055D28660` | 面板持有独立发音服务，打开即加载暖机、关窗释放；新增生成与音色接口 |
| `desktop/study-materials.mjs` | `44DD56837D1D` | `389B00FE584A` | 场景材料保留关系、氛围、边界 |
| `desktop/study-preload.cjs` | `D9D16AEC4820` | `F54688AC0586` | 暴露朗读接口 |
| `desktop/study-store.mjs` | `EE1F9D95878D` | `2756EEA39098` | 列出本机场景 |
| `desktop/study-ui.mjs` | `F8C4345E62A1` | `A0432BD184AD` | 自动朗读、重放、音色下拉、生成对话页 |
| `desktop/study-voice.mjs` | 新增 | `F34C6FDC7831` | A 台词播放控制 |
| `desktop/study.css` | `F9141D8A0772` | `906CC1618CEB` | 朗读与生成动效；删除按系统设置关闭动效的规则 |

不带入：安装版与 `a66e908` 原有差异（`desktop/README.md`、`configured-renderer.mjs`、`effect-preview.mjs` 及部分 `skills/` 版本文件）保持安装版现状；测试与文档不复制。

### 数据和配置影响
- 无数据库结构变更，纯代码发布，跳过数据库备份。本机学习库沿用原表；生成的剧本和新场景作为学习材料写入本机缓存。
- 外部配置（已于开发时创建，旧版本不读取）：`G:/voicesample/voices.json`（default=爱丽，study=日语源）、`G:/voicesample/爱丽/`（从 `新建文件夹` 复制，SHA-256 一致）、`G:/voicesample/日语源/`。**新版朗读依赖这三项**；`新建文件夹` 在发布验收前保留。
- 日常气泡与专聊的参考音频内容不变，仅读取路径改为 `爱丽`。
- 新增出站：点击「生成对话」时，场景与话题依次发往 AGY CLI、半岛、Gemini、DeepSeek 官方中首个成功者；沿用现有密钥环境变量，`DEEPSEEK_API_KEY` 在本功能中使用 DeepSeek 官方接口 `deepseek-flash`。

### 实际验证
候选树为安装版复制件加上表 15 个文件（公共模型与依赖用目录联接，验证后已解除；资料目录为独立临时目录）。
- 全量 `node --test --test-timeout=60000 agent/tests/*.test.mjs`（清掉三个云端密钥、AGY 视为未安装）：候选 601 项 582 过 / 16 失败 / 3 跳过（含新增 6 项）；安装版基线 595 项 576 过 / 16 失败 / 3 跳过。失败用例名完全相同，无新增失败。
- `tools/test-desktop-shell.mjs`、`tools/test-menu-popup-electron.mjs`：安装目录自带旧脚本在基线与候选上同样失败（脚本菜单清单缺「动画生成器」）；换用当前仓库脚本在候选上通过。
- 候选 Electron：`test-study-electron.mjs`（含预录日语样本经 SenseVoice 回填）、`test-panel-titlebar-electron.mjs`、`test-private-chat-electron.mjs` 通过。
- 候选实机朗读（本机 GPT-SoVITS）：打开面板即启动；停留约 21 秒进对练首句 2.7 秒、重放 0.8 秒；打开后立即进入 17.7 秒且期间可作答；关窗后进程退出，显存 410 → 2709 → 410 MiB。此前一次同样用例通过但明显变慢（首句 37.3 秒、重放 9.9 秒、显存未上升，推断落到 CPU），原因未抓取。
- 候选实机生成：中文听写回填、步数校验、新场景生成 3 步（AGY CLI，32.2 秒）、缓存复用、音色切换写回均通过。开发树另实调过半岛、Gemini、DeepSeek 各一次 4 步生成。
- 开发复核：`docs/reviews/STUDY_VOICE_GENERATE_REVIEW_2026-11-27.md`（有条件通过）。

### 未完成与风险
- 日语合成听感、实体麦克风与扬声器、正式安装版内效果待用户确认。
- 学习面板开着时发音服务约占 2.3 GB 显存（只做题库也占）；本机模型可能降档，专聊可能提示显存不足，两种情形未实测。
- 加载时显存不足（脚本阈值 5800 MiB 空闲）会改用 CPU，每句约 10 秒级，直到关窗重开。
- 20 步生成曾出现前三家内容不合格、第四家完成（共 146.6 秒）；加 AGY 结构约束后两次均由 AGY 完成。四家全部失败时页面显示各家原因，不自动重试。
- 候选与基线共有的 16 项测试失败未处理。
- 复制文件后、重启前，旧主进程若新开朗读进程会读到新版脚本而失败；复制到重启之间不使用朗读，并保持学习面板关闭（页面文件会热加载）。

### 恢复方案
13 个前像备份至安装目录 `output/install-backup-study-voice-20261127/`。异常时还原 13 个文件、删除 2 个新增文件，按同样方式重启。旧版仍读 `新建文件夹`，`voices.json` 与 `爱丽` 目录无需回退。本机学习库中新增的生成剧本为旧版可识别的语言材料。

### 部署步骤与发布后验证
1. 取得本次部署确认。提交本次改动、推送当前分支并合入 `main`；从 `main` 取上表文件，核对与候选一致（忽略行尾）。
2. 核对三项外部音色配置存在；关闭学习面板，确认无进行中的专聊与生成任务。
3. 备份前像，复制 15 个文件并逐个核对 SHA-256。
4. 让绯月退出，等待 5 秒，确认旧进程与 8765 端口已释放。
5. 以独立非沙盒进程、清除 `ELECTRON_RUN_AS_NODE`，用原启动命令拉起。
6. 核对 `GET /infoguide`（新 PID、资料目录不变、v8）与任务通信日志；装完做一次整树比对。
7. 用户确认：打开「陪我学习」进对练能听到日语源朗读、可重放和换音色，生成一段对话，气泡朗读仍为爱丽。
8. 结果明确后按用户确认的清单正式制单并登记花园。

### 花园登记清单（草案，待确认）
依据 2026-11-27 只读目录（修订 205）。编号由正式制单分配；本次未运行 `db:sync-schema` 与 `prepare`，部署后按当时基线制单，有变化则重新确认。

| 序 | 归属（项目 #16 网页角色组件） | 动作 | 内容 | 版本 |
| --- | --- | --- | --- | --- |
| 1 | #63 语言学习对练 | 新增改善（done） | 对练朗读：打开即加载发音服务，A 台词自动朗读与重放，可选对练音色 | 不增版 |
| 2 | #63 语言学习对练 | 新增改善（done） | 绯月内生成情景对话（AGY CLI → 半岛 → Gemini → DeepSeek），结果缓存本机 | 不增版 |
| 3 | #61 绯月（桌面精灵） | 新增改善（done） | 参考音色改为音色库配置，日常使用「爱丽」，可继续添加音色目录 | 不增版 |
| 4 | #63、#61 | 新增一条发布，两项明细 | 按实际结果记「发布成功」及实际安装时间；失败则按实记录且不增版 | #63 `0.2 → 0.3`；#61 `35.2 → 35.3` |

无需更新：项目、功能定义、种子、种子落地、Bug、关系、平台、平台功能、链接、数据源。

### 部署回执（2026-11-27 JST）
- Git：提交 `7ef7959` 推送 `codex/workspace-checkpoint-20261120` 并快进 `main`，远端两个分支回读均为 `7ef7959`。
- 安装前核对：学习与专聊窗口未打开；三项外部音色配置有效；15 个文件与本记录哈希及 `origin/main` 一致，13 个安装前像未变。
- 安装：前像备份至 `output/install-backup-study-voice-20261127/`，复制后 15 个文件逐个核对 SHA-256 一致。
- 重启：旧 PID `17916` 收到结束请求后正常退出，等待 5 秒确认无残留且 8765 已释放；经资源管理器以快捷方式拉起，新 PID `20092`，`instance.started` 2026-11-27T02:38:24.216Z，资料目录不变，`GET /infoguide` 为 v8。独立运行的动画生成器服务未受影响。
- 整树比对（`desktop`、`src`、`skills`、`workflows`，忽略行尾）：仅剩部署前已有的 3 个 `desktop` 文件和 14 个 `skills` 版本文件差异。学习页产物与安装文件一致。
- 安装目录代码实际合成（独立进程、临时资料）：`爱丽` 首句含模型加载 49.1 秒，`日语源` 次句 2.2 秒，均返回音频。首句比此前实测（约 18 秒）慢，原因未查。
- 花园：写前运行 `db:sync-schema`（新增对象 0），修订仍为 205、版本与确认清单一致。跨两个功能，登记类型用通用 `garden`（`desktop-update` 只允许绯月单功能），清单内容未变。审核包提交主站本地 Git `0e6cb710a389e866851695282879f8e037c9534e`（主站 `main` 与远端分叉，沿用历次做法仅本地提交）。批次 `feiyue-study-voice-20261127`（reviewHash `e8547f96f15b54cf5805cda417086d4fc2cb90449ab69b8283b42a37937bd1c3`）11:43:37 JST 入队，11:44:47 JST 四步全部 verified（改善 #97、#98、#99，部署 #123 / 明细 #207、#208；语言学习对练 #63 `0.2 → 0.3`，绯月（桌面精灵）#61 `35.2 → 35.3`，修订 `205 → 209`）；独立回读 6 行一致，11:45:16 JST 完成 `ack` 签收。
- 待用户确认：安装版「陪我学习」打开即加载、对练自动朗读与重放、切换音色、生成对话，气泡与专聊朗读听感。

---

## 2026-11-26 专聊启动修复与菜单「本地生图」· 绯月 Windows 正式安装版 · 已部署并登记（朗读与菜单效果待用户确认）

状态：**用户 2026-11-26 JST 指示“确认没问题就部署”“部署时带上本地生图的那个页面”。约 22:56 JST 完成 6 文件精准安装（前像备份至 `output/install-backup-private-chat-agy-20261126/`，复制后逐个核对 SHA-256 一致）。旧进程 PID `37832` 收到结束信号后正常退出，等待 5 秒确认无残留且 8765 未监听，经资源管理器以原启动命令拉起：新 PID `33644`，`instance.started` 2026-11-26T13:56:53.368Z，资料目录不变，`GET /infoguide` 为 v8。**

### 部署后验证
- 安装版自动专聊：22:57:08 AGY CLI 就绪，22:57:11「任务处理完成」（3.4 秒）；22:57:59 专聊邀请写入 `lastInvitedAt`（代码仅在语音预热完成且邀请气泡打开后写入）。此后日志未见专聊错误。
- 待用户确认：接受邀请后的朗读与回应；菜单「动画生成器 → 本地生图」点击效果。
- 花园登记：用户回复“确认登记”后，审核包提交主站本地 Git `d223a70488becb553cf73194bc832fe755370598`（主站分支与远端分叉，沿用历次做法仅本地提交），批次 `feiyue-private-chat-local-gen-20261126`（reviewHash `3aa7c740d06032773616e9feaeb77d07046a32013eb724c63687f9c911e58721`）于 23:01:54 JST 入队，23:02:56 JST 三步全部 verified（Bug #35、改善 #96、部署 #122 / 明细 #206，绯月（桌面精灵）#61 版本 `35.1 → 35.2`，修订 `202 → 205`）；独立回读一致，23:03:30 JST 完成 `ack` 签收。
- Git：见包含本记录的提交。

### 需求与验收
- 用户原话：「绯月专聊的文字模型部分似乎有问题，看看是没接通还是怎么了，我预期中应该是走agy cli接口的」「修复」「确认没问题就部署，然后本地项目代码全量提交一次，防止功能遗漏，push完成后合并main」「部署时带上本地生图的那个页面」。
- 验收：专聊能经 AGY CLI 开聊，不再报“未能在 CPU 上启动”；右键/托盘菜单「动画生成器」下有「本地生图」，打开 `http://127.0.0.1:8766/#local`。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，部署前运行 PID `37832`，资料目录 `output/desktop-profile`。
- 来源：`codex/workspace-checkpoint-20261120` @ `c8ae398` 加本次改动。逐文件比对（忽略行尾），安装前像与目标候选只差下表内容。
- 页面本体在 `G:/selftool/webmcreator`（`main` @ `872aa6f`），由菜单按需拉起，不复制到安装目录。

| 文件 | 正式版前像 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 前后行为 |
| --- | --- | --- | --- |
| `desktop/private-chat.mjs` | `7B7A09FF598F` | `9928377E978C` | 启动检查由“CPU 后端且 0 GPU 层”改为只看 `state==='ready'`；报错改为“绯月的文字模型未能启动。” |
| `desktop/agy-local-model.mjs` | `82E3D74B264B` | `7741FFD9CA11` | 新增 `ownsStandby`，借用方关闭时不停共用备用进程 |
| `desktop/ai-gateway.mjs` | `C5647C2935E5` | `38CF58D09316` | 专聊模型传 `ownsStandby:false` |
| `desktop/shell.mjs` | `E7F64799A20B` | `99EBC82E1C62` | 新增菜单动作 `animationLocal` |
| `desktop/menu-layout.json` | `7D1632B9ED9F` | `013E34894F0D` | 「动画生成器」增加「本地生图」 |
| `desktop/animation-maker.mjs` | `402CD3094440` | `2C8D9587090E` | 页签白名单增加 `local` |

不带入：提交 `6c69c67` 的 `configured-renderer.mjs`、`effect-preview.mjs`；测试与文档文件。

### 数据和配置影响
无数据库、配置或密钥变更。纯代码发布，跳过数据库备份。花园登记只写元数据。

### 实际验证（开发树）
- 专聊、AGY、网关守卫、轮询相关测试 32/32；`tools/test-private-chat.mjs` 8/8；`animation-maker` 与新专聊测试 4/4；新专聊测试在修改前代码上按原错误失败。
- 真实 AGY CLI 两轮专聊通过（语音与气泡用替身），首段 7.5–7.9 秒，第二轮 3.8–4.1 秒。
- `tools/build-desktop.mjs` 与 `tools/test-desktop-shell.mjs` 通过。
- `#local` 页面实际生成：47.3 秒、672×1008，控制台无报错；`webmcreator` 的 `tools/test-core.mjs` 4/4。
- 全量对照（清云端密钥、AGY 视为未安装）：改动版 611 项 575 过 / 32 失败 / 1 取消；基线 610 项 573 过 / 33 失败 / 1 取消；无新增失败。
- 审核：`docs/reviews/PRIVATE_CHAT_AGY_FIX_SELF_REVIEW_2026-11-26.md`（有条件通过）。第三方审核：未进行。

### 未完成与风险
- 全量测试两边共有的 32 项失败与 `news-briefing.test.mjs` 超时未处理。
- 安装版内语音、气泡、菜单点击待用户确认。
- 专聊仍受 GPU 门槛限制（占用低于 40%、空闲显存至少 3700 MiB）。
- 恢复：前像备份至 `output/install-backup-private-chat-agy-20261126/`，异常时还原 6 个文件并按同样方式重启。

### 部署步骤与发布后验证
1. 备份 6 个前像；复制 6 个候选文件并核对 SHA-256。
2. 让绯月退出，等待 5 秒，确认旧进程与 8765 端口已释放。
3. 以独立非沙盒进程、清除 `ELECTRON_RUN_AS_NODE`，用原启动命令拉起。
4. 核对 `GET /infoguide`（新 PID、资料目录不变、v8）与任务通信日志。
5. 专聊与菜单「本地生图」实际效果由用户确认。
6. 发布结果明确后按确认清单登记花园。

---

## 2026-11-25 菜单「动画生成器」入口与本机借用接口 v8 · 绯月 Windows 正式安装版 · 已部署并登记（菜单效果待用户确认）

状态：**用户确认“部署并登记”后，于 2026-11-25 23:38 JST 完成 7 文件精准安装（替换 5、新增 2，前像备份至 `output/install-backup-animation-borrow-20261125/`，复制后逐个核对 SHA-256 一致）。旧进程 PID `31828` 正常结束请求 10 秒未退出后强制结束进程树，等待 5 秒确认无残留 Electron 且 8765 未监听，再以原启动命令（清除 `ELECTRON_RUN_AS_NODE`）独立拉起：新 PID `31352`，`instance.started` 2026-11-25T14:39:06.940Z，资料目录不变，`GET /infoguide` 为 v8 且含 `/v1/borrow`。发布后用正式令牌借用 `cli` 通道 `python-version` 返回 `Python 3.15.2`；动画生成器 `/api/status` 显示绯月在线、借用可用。菜单实际点击效果待用户确认。花园登记：用户确认最终清单后，审核包提交主站本地 Git `05c31fd94b405a625c2bb7ca3d832d2b81a99bdc`（主站分支与远端分叉，沿用历次做法仅本地提交），批次 `feiyue-animation-borrow-20261125` 于 23:41:20 JST 入队，23:42:24 JST 三步全部 verified（改善 #94、#95，部署 #121 / 明细 #205，绯月（桌面精灵）#61 版本 `35.0 → 35.1`，修订 `199 → 202`，reviewHash `dd1a4610…11ee`），23:42:36 JST 完成 `ack` 签收。**

### 需求与验收
- 用户原话：「开发，同时带上绯月的菜单」「开发借用接口」「部署」。需求与设计见 `G:/selftool/webmcreator/REQUIREMENTS.md` 第 3.1 节、`docs/DESIGN.md` 第 6 节。
- 验收：右键/托盘菜单出现「动画生成器 ▸ 切图校准 / Gemini 生图 / GIF」，点击后按需拉起 `G:/selftool/webmcreator` 服务并用浏览器打开对应页签；`GET /infoguide` 为 v8 且含 `/v1/borrow`；借用 ai（Gemini）、comfy（4× 放大）、cli（`python-version`）可用。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，运行 PID `31828`（启动命令：开发区 `desktop/node_modules/electron/dist/electron.exe` + 安装目录 `desktop`），REST v7，资料目录 `output/desktop-profile`。
- 来源：`codex/workspace-checkpoint-20261120` @ `585d8a9`（已推送）。逐文件比对（忽略行尾）确认安装前像与父提交 `e4b5dff` 一致，差异仅为本次改动。

| 文件 | 正式版前像 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 变化 |
| --- | --- | --- | --- |
| `desktop/shell.mjs` | `E6E9B4184500` | `E7F64799A20B` | 菜单动作 `animationCrop/Gemini/Gif`；启动 REST 时装配借用服务 |
| `desktop/local-rest.mjs` | `4094A7D05739` | `A6E8580D1282` | 说明 v8；新增 `POST /v1/borrow`、`GET /v1/borrow/:id`；仅该路由请求体上限 30MB |
| `desktop/image-tasks.mjs` | `18DFA0D1DCB6` | `4A1D20D78234` | 新增 `localUpscale`（沿用图像 skill 的 upscale 工作流） |
| `desktop/ai-gateway.mjs` | `CD8A0826A356` | `C5647C2935E5` | `requestGeminiImage` 新增可选 `aspectRatio` |
| `desktop/menu-layout.json` | `53FE6220E357` | `7D1632B9ED9F` | 新增「动画生成器」子菜单 |
| `desktop/borrow.mjs` | 新增 | `3A153F8EB1EE` | 借用任务校验、逐个执行、内存结果 |
| `desktop/animation-maker.mjs` | 新增 | `402CD3094440` | 菜单入口：查状态、独立进程拉起服务、打开页签 |

### 数据和配置影响
无数据库或配置变更，无新增密钥。纯代码发布，跳过数据库备份。花园登记只写元数据。

### 实际验证（开发树）
- `node --test agent/tests/borrow.test.mjs agent/tests/local-rest-garden.test.mjs agent/tests/skill-hot-update.test.mjs agent/tests/garden-first-use.test.mjs agent/tests/image-gemini.test.mjs`：32/32；`agent/tests/animation-maker.test.mjs`：3/3。
- `node tools/build-desktop.mjs` + `node tools/test-desktop-shell.mjs`：通过；隔离 Electron `tools/test-menu-popup-electron.mjs`：通过。
- 真实联调（隔离资料目录、端口 8795）：Gemini 10.1 秒 848×1264；ComfyUI 冷启动后 25 秒放大到 3392×5056；CLI 返回 `Python 3.15.2`。
- 审核：`docs/reviews/BORROW_API_REVIEW_2026-11-25.md`（通过，开发版）。

### 未完成与风险
- `agent/tests/screen-question-host.test.mjs` 本轮未跑完（与改动无直接关系）。
- 借用任务逐个执行，ComfyUI 冷启动期间后到的请求需排队。
- 恢复：前像备份至 `output/install-backup-animation-borrow-20261125/`，异常时还原 5 个文件、删除 2 个新增文件并按同样方式重启。

### 部署步骤与发布后验证
1. 备份 5 个前像；复制 7 个候选文件并核对 SHA-256。
2. 让绯月退出（先正常结束，10 秒未退出再强制），等待 5 秒，确认旧进程、单实例锁与 8765 端口已释放。
3. 以独立非沙盒进程、清除 `ELECTRON_RUN_AS_NODE`，用原启动命令拉起。
4. 核对 `GET /infoguide`：新 PID、资料目录不变、`version 8`、含 `/v1/borrow`；用令牌调用 `cli` 通道 `python-version` 验证借用；动画生成器顶栏显示“绯月在线”。
5. 菜单实际点击效果由用户确认。
6. 发布结果明确后按确认清单登记花园，回读并 ack。

---

## 2026-11-25 半岛文字触发兜底流程日志说明 · 绯月 Windows 正式安装版 · 已部署（免花园登记）

状态：**已于 2026-11-25 23:01 JST 完成 Windows 正式安装版 2 文件精准替换（`desktop/ai-gateway.mjs`、`desktop/shell.mjs`，前像备份至 `output/install-backup-fallback-log-20261125/`），等待 5 秒确认旧进程与 8765 端口释放后独立拉起受控重启生效（新 PID `31536`，`GET http://127.0.0.1:8765/infoguide` 返回 200）；已完成 3 轮自审通过（[自审明细报告](docs/reviews/BANDAO_FALLBACK_LOG_SELF_REVIEW_2026-11-25.md)）；按用户要求本次免登记花园。**

### 需求与验收
- 用户原话：「这种触发了兜底流程的失败，需要在日志上予以说明」
- 验收：`requestBandao` 与 `askBandaoJson` 在半岛（DeepSeek）主请求失败（含 `DEEPSEEK_RESULT_INVALID`、`DEEPSEEK_HTTP_502/503/429`、`DEEPSEEK_TIMEOUT` 等）并实际触发兜底流程时，向 `任务通信.jsonl` 写入 `route: "DeepSeek 兜底"` 说明记录，标明 `primary_error`、实际接管通道（`Gemini` / `AGY CLI`）及兜底结果（`已兜底恢复` 或 `兜底失败`）。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（部署前运行 PID `12268`）。
- 来源：`codex/workspace-checkpoint-20261120` @ `39048e0` 上变更 2 个运行文件：`desktop/ai-gateway.mjs`、`desktop/shell.mjs`。

### 行为变化
| 文件 | 正式版基线 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 变化 |
| --- | --- | --- | --- |
| `desktop/ai-gateway.mjs` | `AD79EBE8FD60` | `CD8A0826A356` | 新增 `setCloudFallbackLog` 与共用 `logCloudFallback`，在 `requestBandao` / `askBandaoJson` 触发兜底成功或全失败时写入说明日志 |
| `desktop/shell.mjs` | `D092B2445A92` | `E6E9B4184500` | 启动装配时调用 `setCloudFallbackLog(tasks.traffic?.write)` |

### 数据和配置影响
无数据库结构或数据变更，无新增配置项或密钥。纯代码发布，跳过数据库备份。

### 实际验证
- `node --check desktop/ai-gateway.mjs` 与 `desktop/shell.mjs`：通过。
- `requestBandao` 3 场景内联断言测试（Gemini 兜底成功、AGY CLI 兜底成功、兜底全失败）：通过（`ALL_PASSED 3`）。
- `node --test --test-timeout=15000 agent/tests/bandao-fallback.test.mjs agent/tests/agy-bandao-fallback.test.mjs agent/tests/ai-gateway-guard.test.mjs agent/tests/cloud-lane.test.mjs agent/tests/task-log-reader.test.mjs`：**26/26 全部通过**（`883.32ms`）。

### 未完成与风险
- 正式安装版运行中进程重启前尚未实际触发一次线上兜底日志写入，重启后可通过 `GET http://127.0.0.1:8765/infoguide` 核实服务恢复。
- 恢复方案：备份正式版原 `desktop/ai-gateway.mjs` 与 `desktop/shell.mjs` 至 `output/install-backup-fallback-log-20261125/`，异常时还原并重启。

---

## 2026-11-25 日记与唠叨缓慢重写机制 · 生产 subscriptions-api 与 Windows 正式安装版 · 已部署并登记（线上效果待用户确认）

状态：**已于 2026-11-25 19:38:49 JST 完成生产 `subscriptions-api` 部署（版本 `a0d81f03-545d-4b66-9c44-2a704b480139`，100% 流量，绑定与变量不变）；19:39 JST 完成 Windows 正式安装版 9 文件精准替换与 `memory-refinement` v2.0 快照安装（前像备份至 `output/install-backup-memory-rewrite-20261125/`），等待 5 秒后独立拉起受控重启生效（新 PID `12268`，`GET http://127.0.0.1:8765/infoguide` 返回 200，`/v1/skills` 确认 `memory-refinement` `2.0`）；Git 推送并回读一致（`WebCharacter` `05f04fd`、`informationManage` `4c7c652`）；花园登记批次 `feiyue-memory-rewrite-20261125` 已于 19:44:59 JST 完成最终回读并于 19:45:01 JST 完成 `ack` 签收（版本 `34.8 → 34.9`，修订 `195 → 197`，审核包提交 `2210881c3663a342c0d5c333eefea82d43a03b44`，`reviewHash: b37486de...5fe1`）。** 自审明细见 [记忆重写自审报告](docs/reviews/MEMORY_REWRITE_SELF_AUDIT_2026-11-25.md)（4 轮自审通过）。第三方审核：无。线上重写效果待用户确认。

### 需求与验收
- 需求与设计：[REQUIREMENTS.md](REQUIREMENTS.md#2026-11-25-jst--日记与唠叨缓慢重写机制)、[DESIGN.md](docs/DESIGN.md#2026-11-25-jst--日记与唠叨缓慢重写机制)。
- 验收：取消旧版 144 字硬切分片与逐片复核，升级为 4 步整篇重写（`体检 1/4 → 整篇重写 2/4 → 一次性整篇复核 3/4 → 提交同步 4/4`）；选篇按东京日期近 7 天从旧到新优先、再 8～30 天从旧到新、超 30 天跳过；头顶气泡展示篇号、具体问题与步骤进度；日记云端 `/refine` 放开 `body / summary / tags(<=10) / threads`（锁死 `weather` 与 `mood`，保护附件锚点与 `asked` 悬念编号，注入本机高频 Tag 池优先复用）；唠叨放开 `beforeEvaluation / afterEvaluation / talk`（锁死 `mood`，校验原合法时间戳与结束记录保留）；除直连不发外部 AI API 外不做其他私密拦截，所有记录统一正常上传 Cloudflare。

### 目标、基线与差异
- 目标 1（云端 Worker）：生产 `subscriptions-api`（由 `a5de8e4d-7478-423c-8b3c-ad920425bbce` 升至 `a0d81f03-545d-4b66-9c44-2a704b480139`，源码基线 `informationManage` @ `6aa4adf8` → 分支 `codex/memory-rewrite-20261125`）。
- 目标 2（Windows 正式安装版）：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（精准替换 9 个运行文件 + 新增 `skills/memory-refinement/versions/memory-refinement-v2-0/`，不混入工作区其他未提交改动）。

### 行为变化
| 目标 | 文件 | 正式版基线 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 变化 |
| --- | --- | --- | --- | --- |
| Worker + 桌面 | `agent/assistant/memory-refinement.mjs` | `6F94934EB976`（Worker 新增） | `8F05F460816D` | 放开日记 `tags/threads` 与唠叨 `talk` 校验，锁死 `weather/mood`，保护附件锚点、`asked` 悬念编号与 `talk` 原时间戳/结束记录 |
| Worker + 桌面 | `agent/assistant/personality-memory.mjs` | `DA647285B75A` | `324B25C7B589` | `/refine` 写入同步更新 `body, summary, tags, threads` 与唠叨 `talk`，保留 `@refineOriginal` 与 7 天冷却 |
| 桌面 | `desktop/memory-refinement.mjs` | `63102312415D` | `148466546107` | 重塑为 4 步整篇重写引擎、7 天优先 + 30 天旧→新选篇、气泡进度、Tag 池注入、旧分片断点兼容与失败不误标已检 |
| 桌面 | `desktop/personality-diary.mjs` | `389F021C6C39` | `6C65FF8DB172` | 注入 `readTagPool()` 并在修订链路移除非直连私密拦截 |
| 桌面 | `desktop/ai-workflow-model.mjs` | `5E61FD2C7197` | `1EE9A1CD3EB2` | `laneFor` 补齐 `memory-refinement` 的 `diagnose` 阶段归入辅助通道 |
| 桌面 | `skills/memory-refinement/{latest.json,source/*,versions/memory-refinement-v2-0/*}` | `v1.8` | `v2.0` | 发布 `memory-refinement` v2.0（`diagnose / rewriteDiary / rewriteNag / review`） |

### 数据和配置影响
无 D1/SQLite 结构迁移，无新增环境变量、密钥或绑定。纯代码与技能更新，按规则跳过数据库备份。

### 实际验证
- `node --test --test-timeout=15000 agent/tests/memory-refinement.test.mjs agent/tests/personality-memory.test.mjs agent/tests/prompt-rules.test.mjs`：**45/45 通过**。
- `node --test --test-timeout=15000 --test-name-pattern="混合" agent/tests/ai-workflow.test.mjs`：**1/1 通过**。
- `node tools/build-desktop.mjs` 与 `node tools/test-desktop-shell.mjs`：构建与 **7/7 项**桌面壳检查通过。
- `npx.cmd wrangler deploy --dry-run` 与 `npx.cmd wrangler deploy --keep-vars`：上传 `371.96 KiB`，版本 `a0d81f03-545d-4b66-9c44-2a704b480139` 承接 100% 流量。
- 正式版重启核实：PID `32248`，`GET http://127.0.0.1:8765/infoguide` 返回 200（REST v7）。

### 未完成与风险
- 未在生产环境用真实模型端到端重写线上日记；线上效果待重启后由用户确认。
- 恢复方案：Worker 用 `wrangler rollback` 回退至 `a5de8e4d-7478-423c-8b3c-ad920425bbce`；桌面端从 `output/install-backup-memory-rewrite-20261125/` 还原并按统一重启流程重启。

---

## 2026-11-25 半岛文字通道新增 Gemini + AGY CLI 两级兜底 · 绯月 Windows 正式安装版 · 已部署，花园登记已入队待回执（线上效果待用户确认）

状态：**已于 2026-11-25 19:34 JST 完成正式版单文件精准替换（`desktop/ai-gateway.mjs`，SHA-256 前 12 位 `AD79EBE8FD60`，原文件备份至 `output/install-backup-bandao-fallback-20261125/`），19:34:36 JST 独立拉起受控重启生效（新 PID `22224`，`GET http://127.0.0.1:8765/infoguide` 返回 200）；花园登记批次 `feiyue-bandao-fallback-20261125` 经续办（基线 `197`，审核包提交 `83e83a3d06fc2b35223f1b62bff028539887a345`，确认摘要 `88a2483c3c15f4645032c4ead44000ea1762b58ab682839e35778afa1372e3ec`，预期版本 `34.9 → 35.0`）已入队执行中（步骤 1 已 `verified` 修订 `198`，步骤 2 `applying`，待最终回读与 `ack`）。** 线上实际效果待用户确认。自审明细见 [半岛兜底自审报告](docs/reviews/BANDAO_FALLBACK_SELF_REVIEW_2026-11-25.md)（3 轮自审通过）。第三方审核：无。

### 需求与验收
- 用户原话：「给bandao加兜底，兜底对象分别是gemini和agy cli两条线，先问gemini」「没有监控到超时自动停止并跳过的要求吗」「修正这两处」
- 验收：`requestBandao` 与 `askBandaoJson` 在半岛（`sub.bandaoapi.com`）失败（含 HTTP 502、超时、不可用、连续无效 JSON，排除用户取消/无密钥/审计失败）时，优先兜底 Gemini（`gemini-3.1-flash-lite`），失败或未配置再兜底 AGY CLI（自动跳过 20 分钟熔断期）；单条兜底封顶 30 秒且 AGY CLI 绑定 `AbortSignal.timeout` 超时即刻中止跳过；`createBandaoFallback` 传 `allowAgyFallback: false` 防止 `AGY → 半岛 → AGY` 循环；`json_object` 模式下校验纯 JSON 对象并剥离外层代码块，全部失败保留半岛原始 `DEEPSEEK_*` 错误码。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（部署前运行 PID `27464`，启动时间 `2026-11-25 19:29:10 JST`，资料目录 `output/desktop-profile`）。
- 来源：`codex/workspace-checkpoint-20261120` @ `f23a026` 上精准变更 1 个运行文件：`desktop/ai-gateway.mjs`（不混入工作区其他未提交改动）。

### 行为变化
| 文件 | 正式版基线 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 变化 |
| --- | --- | --- | --- |
| `desktop/ai-gateway.mjs` | `45600096C61D` | `AD79EBE8FD60` | `requestBandao` 与 `askBandaoJson` 增加 Gemini → AGY CLI 两级兜底、单步 30 秒超时自动中止跳过、`json_object` 纯对象校验与代码块剥离、`createBandaoFallback` 防环及单测环境隔离 |

### 数据和配置影响
无数据库结构或数据变更，无新增配置项或密钥；复用意有的 `gemini_aoxing_API_KEY` 与本机 WSL2/本地 AGY CLI。纯代码发布，跳过数据库备份。

### 实际验证
- `node --test --test-timeout=15000 agent/tests/bandao-fallback.test.mjs agent/tests/agy-bandao-fallback.test.mjs agent/tests/ai-gateway-guard.test.mjs agent/tests/cloud-lane.test.mjs agent/tests/task-log-reader.test.mjs`：**26/26 全部通过**（799ms）。

### 未完成与风险
- 未在生产环境触发真实半岛 502 → Gemini / AGY CLI 端到端联调；线上效果待重启后由用户确认。

### 部署步骤与恢复
1. 备份正式安装版 `desktop/ai-gateway.mjs` 至 `output/install-backup-bandao-fallback-20261125/desktop/ai-gateway.mjs`。
2. 复制源码 `desktop/ai-gateway.mjs` 覆盖正式安装版，核对 `node --check` 与 SHA-256。
3. 退出当前正式版绯月（PID `27464`），等待 5 秒确认旧进程与 `127.0.0.1:8765` 释放，清除 `ELECTRON_RUN_AS_NODE` 后独立启动正式版绯月。
4. 核实新进程 PID、加载目录、启动时间及 `GET http://127.0.0.1:8765/infoguide` 返回 200。
5. 恢复：用备份目录还原 `desktop/ai-gateway.mjs` 并按相同步骤重启。

### 花园登记回执（续办已入队执行中，待终读签收）
- 批次编号：`feiyue-bandao-fallback-20261125`（`desktop-update`，`release: succeeded`）
- 续办审核包提交（`G:/cloudflare/myapp`）：`83e83a3d06fc2b35223f1b62bff028539887a345`（原初稿提交 `93afeb9741914d429e8e89379940eca4c15b6538` 因前序并行批次推进基线 `195 → 197` 自动暂停后续办）
- 续办确认摘要（`reviewHash`）：`88a2483c3c15f4645032c4ead44000ea1762b58ab682839e35778afa1372e3ec`
- 当前状态：`running`（`2026-11-25 19:48:33 JST` 查询：步骤 1 改善 `id 93` 已 `verified` 修订 `198`，步骤 2 部署 `deploy 120 / deploy_item 204` 正在 `applying`；预期版本 `34.9 → 35.0`）
- 登记内容：网页角色组件（16）→ 绯月（桌面精灵）（61），新增功能改善（id `93`）+ 新增部署版本 `34.9 → 35.0`；无需更新项：种子、Bug、项目关联、平台、平台功能、链接、数据源。

---

## 2026-11-25 日记新增新闻 36 小时 Top 5 一句话新闻来源 · 绯月 Windows 正式安装版 · 已部署并登记（线上效果待用户确认）

状态：**已于 2026-11-25 19:27 JST 完成正式版 6 文件精准替换，19:29:10 JST 独立拉起受控重启生效（新 PID `27464`，`GET http://127.0.0.1:8765/infoguide` 返回 200）；花园登记批次 `feiyue-diary-news-source-20261125` 已于 19:29:50 JST 完成最终回读并于 19:30:04 JST 完成 `ack` 签收（版本 `34.7 → 34.8`，修订 `193 → 195`，审核包提交 `678e34d2b136897ff4134a825aef9685a57962e2`）。** 线上写日记实际效果待用户确认。第三方审核：无。自审明细见 [日记新闻来源自审报告](docs/reviews/DIARY_NEWS_SOURCE_SELF_REVIEW_2026-11-25.md)。

### 需求与验收
用户原话：“日记的内容来源加一个 新闻的36小时top前5话题的一句话新闻。” 验收：写日记只读读取新闻 36 小时日榜 Top 5 话题的一句话新闻（优先 `dayText`、未生成时回退 `title`），按东京日归属，标记来源为 `热点新闻` 且带归属提示不当作夫君经历；同一新闻进展节点 `(news:<id>, at)` 不因后续补齐 `dayText` 重复写入，有新进展节点时正常收录。

### 目标、基线与差异
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（当前在跑进程 PID `3984`，启动时间 `2026-11-25 19:17:56 JST`，资料目录 `output/desktop-profile`）。
- 来源：`f23a026` 上本次 6 个受控文件精准变更。经逐文件 diff 核对，`desktop/personality-diary.mjs` 与 `desktop/memory-refinement.mjs` 在开发工作区中含其他并行会话未发布的记忆修订改动，本次安装将**基于正式安装版当前基线精准打入本次改动**，绝不混入无关改动。

### 行为变化
| 文件 | 正式版基线 SHA-256 前 12 位 | 变化 |
| --- | --- | --- |
| `desktop/news-briefing.mjs` | `48F9E73846C9` | 新增只读 `diary(targetDay)`（7 天外直接快返，取 36h 日榜 Top 5，按东京日过滤，优先 `dayText` 回退 `title` 拼为 `栏目 · 一句话新闻`） |
| `desktop/reminder-checks.mjs` | `C97D15B797B2` | 暴露 `newsDiary: day => news?.diary(day) ?? []` |
| `desktop/shell.mjs` | `11DB9D024E92` | `createPersonalityDiary` 传入 `news: checks.newsDiary` |
| `desktop/personality-diary.mjs` | `964A38AE5B2A` | 基于正式版基线精准合入：`sourceLabels` 加 `news:'热点新闻'`、参数加 `news=()=>[]`、`think()` 加新闻归属提示、`events()` 纳入新闻并按 `hasNewsSource(source,at)` 防同节点重复、`summarize()` 识别 `热点新闻：` |
| `desktop/memory-refinement.mjs` | `982C529A9226` | 基于正式版基线仅改第 100 行：`bare` 正则增加 `热点新闻` |
| `agent/host/memory-reader.mjs` | `EE7CC565F399` | 第 50 行分组正则增加 `热点新闻` |

### 数据和配置影响
无新增 SQLite 表、列或迁移脚本；`diary(targetDay)` 纯只读（`history.list(false)`），不写 `news_boards`；无密钥、资料目录或模型变更。纯代码发布，不做数据库备份。

### 实际验证
- `node --check` 检查全部改动文件：`SYNTAX_OK`
- `node --test --test-force-exit agent/tests/news-briefing.test.mjs`：21/21 通过（含 36h Top 5 筛选、回退、只读与按东京日归属）
- `node --test --test-force-exit agent/tests/news-editorial.test.mjs`：5/5 通过
- `node --test --test-force-exit agent/tests/personality-memory.test.mjs`：31/31 通过（含逐条与整批成稿、归属提示、同节点文案更新不重复、新进展正常收录）
- `node tools/test-reminder-checks.mjs`：12/12 通过
- `node tools/test-desktop-shell.mjs`：7/7 PASS

### 未完成与风险
- 未用真实新闻库 + 真实 DeepSeek/AGY 模型跑端到端写日记；线上实际成稿效果待重启后由用户确认。

### 部署步骤与恢复
1. 备份正式安装版将替换的 6 个文件到 `output/install-backup-diary-news-source-20261125/`。
2. 逐件写入精准候选文件（其中 `personality-diary.mjs` 与 `memory-refinement.mjs` 基于正式版基线精准打补丁），校验 `node --check` 与 SHA-256。
3. 退出当前正式版绯月（PID `3984`），等待 5 秒确认旧进程与 `127.0.0.1:8765` 释放，以独立非沙盒进程（清除 `ELECTRON_RUN_AS_NODE`）启动正式版绯月。
4. 核实新进程 PID、启动时间与 `GET http://127.0.0.1:8765/infoguide` 返回 200。
5. 恢复：用 `output/install-backup-diary-news-source-20261125/` 原样还原 6 个文件并按相同步骤重启。

### 花园登记回执（已完成并签收）
- 批次编号：`feiyue-diary-news-source-20261125`（`desktop-update`，`release: succeeded`）
- 审核包提交（`G:/cloudflare/myapp`）：`678e34d2b136897ff4134a825aef9685a57962e2`
- 确认摘要（`reviewHash`）：`d3cb690276ab2640cfcddef9aa44338c9d1a3484e495631113e19fa3b7ad319e`
- 安装后文件 SHA-256（前 12 位）：`news-briefing.mjs` `017B880572E7`、`reminder-checks.mjs` `F501C3CCD075`、`shell.mjs` `D092B2445A92`、`personality-diary.mjs` `389F021C6C39`、`memory-refinement.mjs` `63102312415D`、`memory-reader.mjs` `0954E32242F0`；原文件已备份至 `output/install-backup-diary-news-source-20261125/`。
- 无需更新项：种子、Bug、项目关联、平台、平台功能、链接、数据源。

| 步骤 | 归属项目 | 归属功能（既有） | 记录类型 | 标题 | 内容与行为变化（含版本变化与前后值） | 验收依据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 网页角色组件（16） | 绯月（桌面精灵）（61） | 改善（新增） | 日记新增 36 小时 Top 5 热点新闻一句话来源 | 无 → 状态 `done`；写日记新增本机只读新闻来源，取 36 小时日榜 Top 5 话题一句话新闻（优先 `dayText`、回退 `title`），按东京日归属，按 `(news:<id>, at)` 防同节点文案更新重复入册，补齐归属提示与【热点新闻】分段渲染。 | 自审 3 轮通过；69 项单测 + 7 项桌面壳检查通过 | `verified`（修订 `194`，19:29:27 JST） |
| 2 | 网页角色组件（16） | 绯月（桌面精灵）（61） | 部署（新增） | 登记绯月正式版安装版本 | 版本 `34.7 → 34.8`；备注 `[发布成功:feiyue-diary-news-source-20261125] 日记新增新闻 36 小时 Top 5 话题一句话新闻来源（6 文件精准替换，受控重启 PID 3696 验收在线）。` | 正式版安装、独立重启 PID `27464`（19:29:10 JST）`/infoguide` 200 | `verified`（修订 `195`，19:29:43 JST；终读 `19:29:50 JST`；`ack` `19:30:04 JST`） |

---

## 2026-11-25 待确认内容挂入提醒 · 绯月 Windows 正式安装版 · 已部署（线上效果待用户确认）

状态：**已于 2026-11-25 19:13 JST 安装、19:13 JST 受控重启生效（新 PID 17232，`GET http://127.0.0.1:8765/infoguide` 返回 200）；用户已明确确认本次跳过花园登记；本次改动随当前分支提交并推送。** 自审明细见 [待确认内容挂入提醒自审报告](docs/reviews/PENDING_NOTICES_SELF_REVIEW_2026-11-25.md)。

### 需求与验收
用户原话：“把待确认内容挂进提醒，要不然我得看好几个地方。” 确认范围（方案 A）：将对话内容转录的「待确认」（`ready`）与「待核查」（`failed && needsReview`）、以及「提醒修改草案」统一挂入「提醒」（右键菜单未读计数与「本地复盘 → 提醒」），点击提供「查看并处理」一键直达，处理/放弃/重试/过期后自动消未读；绯月主动提问保持现有菜单入口不变。

### 目标、基线与差异
目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。
来源：`codex/workspace-checkpoint-20261120` @ `40efa94` + 本次 8 个受控桌面文件与 3 个 `output/desktop-bundle` 前端文件（不混入工作区其他未提交改动）。部署前已核对 8 个目标文件在正式安装版中均与 Git `HEAD` 一致。

### 行为变化
| 文件 | 变化 |
| --- | --- |
| `desktop/reminder-checks.mjs` | `notices` 表兼容补齐 `kind`、`target_id` 列；新增 `upsertNotice`/`resolveNotice`/`resolveNoticesExcept`；`weatherDiary()` 限定 `kind IN ('','weather')` 防串入日记天气 |
| `desktop/shell.mjs` | 启动及转录变更时同步 `ready`/`needsReview` 至提醒并自动消未读；向复盘面板透传 `openTranscript` |
| `desktop/screen-question-host.mjs` | 启动及提醒修改草案变更时同步至提醒并自动消未读；透传 `openTranscript` |
| `desktop/conversation-details.mjs`、`conversation-preload.cjs`、`conversation-ui.mjs`、`conversation.html`、`conversation.css`（含 `output/desktop-bundle/` 对应 3 份前端文件） | 「本地复盘 → 提醒」详情条为待确认提醒展示「查看并处理」按钮，经白名单 IPC 跳转对应转录详情或切至「待确认业务」页签 |

### 数据和配置影响
`reminder-checks.sqlite` 的 `notices` 表在启动时自动按 `PRAGMA table_info` 缺列补齐 `kind` 与 `target_id`（默认值 `''`），完全兼容旧记录；无业务库结构破坏，无密钥或资料目录变更，纯代码与兼容字段发布，不做数据库备份。

### 实际验证
- `node --test tools/test-reminder-checks.mjs`：12/12 通过
- `node --test tools/test-conversation-transcription.mjs`：11/11 通过
- `node tools/test-desktop-shell.mjs`：7 组全通过
- `node tools/build-desktop.mjs`：构建成功

### 未完成与风险
- Electron 完整端到端模型脚本未长跑；线上界面视觉与交互效果待重启后由用户实测确认。

### 部署步骤与恢复
1. 备份正式安装版将替换的 8 个 `desktop/` 文件与 3 个 `output/desktop-bundle/` 文件到 `output/install-backup-pending-notices-20261125/`。
2. 逐件覆盖并核对 SHA-256。
3. 退出当前绯月进程，等待 5 秒确认旧进程与 `127.0.0.1:8765` 已释放，以独立非沙盒进程（清除 `ELECTRON_RUN_AS_NODE`）启动正式版绯月，核实新进程 PID 与 `GET http://127.0.0.1:8765/infoguide` 恢复。
4. 恢复：用备份目录还原 11 个文件并重启绯月。

---

## 2026-11-25 安装版与 main 对齐 · 绯月 Windows 正式安装版 · 已部署（线上效果待用户确认）

状态：**已于 2026-11-25 18:21 JST 安装、18:22 重启生效，花园登记已于 18:23 JST 完成。** 线上功能效果由用户手动确认。第三方审核：无。明细见 [发布前审核](docs/reviews/ALIGN_MAIN_RELEASE_REVIEW_2026-11-25.md)。

### 需求与验收
用户原话：“push，保持本项目的安装版和main保持一致”“合并取新再发布”。验收：安装目录中的受控文件内容与 `main` 一致（忽略换行；技能旧快照保留历史），安装版独有的必要内容先并入 `main`。

### 目标、基线与差异
目标 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（当前 PID 27632）。来源 `main` @ `d5e3b55` 加本次提交。580 个文件（替换 97、新增 483），清单与 SHA-256 见 [desktop-manifest.json](docs/releases/align-main-20261125/desktop-manifest.json)。

### 行为变化
| 内容 | 变化 |
| --- | --- |
| `desktop/personality-diary.mjs` | 启用积压补记（超过 20 条按主题合写）、收尾进度数字、悬念相关性初筛 |
| `workflows/comfyui/news_social.py` | 社媒取材按话题匹配 |
| `agent/assistant/registration-plan.mjs` | 登记目录附带资源分类 |
| `desktop/settings.html`、提醒技能 | 标题与文案以 `main` 为准 |
| `desktop/bubble-voice.mjs` | 保留语音模型备用路径，行为不变 |
| 其余 | 文档、测试、原型、历史快照、服务端源码副本补齐；4 个文件仅空白变化 |

### 数据和配置影响
无新增 SQLite 结构迁移指令随安装执行；无密钥、资料目录或模型变更。纯代码发布，不做数据库备份。

### 实际验证
候选全量 595 项：591 通过、3 跳过、1 项时序偶发失败（单独复跑 3 次通过）。语法检查、桌面构建、桌面壳检查通过，技能版本指针稳定。

### 未完成与风险
积压补记原为待单独确认的候选，未用真实模型回放。社媒取材与语音识别未实测。安装后手记行为可能与现在不同。

### 部署步骤与恢复
1. 复核全部现有目标仍等于清单基线、新增目标不存在；有变化则停止并重新合并验证。
2. 备份现有目标到 `output/install-backup-align-main-20261125/`，逐件原子替换并复核；重新生成 `output/desktop-bundle` 页面前先备份该目录。
3. 通过绯月「设置与维护 → 重启绯月」重启，核对新进程目录、`/infoguide` 与摘要。
4. 恢复：用备份覆盖已替换文件，移除清单中新增的运行文件，重启。

### 花园登记草案（待确认）
批次 `feiyue-align-main-20261125`，桌宠更新。2026-11-25 只读核对：花园修订 191，绯月（桌面精灵）（61）版本 34.6。
| 步骤 | 归属项目 / 功能 | 类型 | 修改前 → 修改后 |
| --- | --- | --- | --- |
| 1 | 网页角色组件（16）/ 绯月（桌面精灵）（61） | 功能改善，新增，“已完成” | 无 → 标题「正式版与主线对齐」；内容：补齐手记积压补记、收尾进度与悬念初筛（此前 33.9 登记未实装），社媒话题匹配与登记资源分类实装，安装目录受控文件与 main 一致。 |
| 2 | 同上 | 部署明细，新增 | 版本 34.6 → 34.7；备注 `[发布成功:feiyue-align-main-20261125] 安装版与 main 对齐。` |

无需更新：项目、功能新增、种子、Bug、项目关系、平台、平台功能、功能映射、数据来源。

### 发布回执
- 用户确认：“含补记安装登记”，积压补记随本次启用。
- 安装：18:21:13 复核 580 个目标基线未变，备份 97 个现有文件和页面资源目录到 `output/install-backup-align-main-20261125/`；18:21:17 逐件原子替换，回读 580/580 一致；页面资源另写入有差异的 2 个文件。桌面脚本语法检查通过，从 `main.mjs` 可达的 155 个模块无缺失。
- 重启：用户从绯月菜单重启，新进程 PID 31384 于 18:22:17 从正式安装目录启动并监听 8765，`/infoguide` 的 pid 与资料目录一致，580 个文件摘要仍一致。
- 花园登记：批次 `feiyue-align-main-20261125`，登记包提交 `9c7d0b4b1f39e06133348f0fe2d81422b588a327`（G:/cloudflare/myapp，本地提交，未推送），摘要 `2c11cea541ecb1b3963f51403b5a9e22b09d21283a3973664c7f7116c2d3e98d`。18:23:56 状态 `done`，两步 `verified`，修订 192 / 193；18:24:08 已 `ack`。回读：改善 90、部署 117 / 明细 201，版本 34.6 → 34.7。
- 回执提交后，把本次记录类文档同步进安装目录并整树复核。

## 2026-11-25 远端同步后自审修复与新闻编辑技能 v2.4 热更新 · 绯月 Windows 正式安装版 · 已部署

状态：**已于 2026-11-25 17:47 JST 完成 `skills/news-editorial/` 4 文件原子同步并经运行实例 PID `27632` 的 `GET /v1/skills` 验收生效（`news-editorial@2.4`），12 个核心 `desktop/` 文件含本次自审修复均核对 100% 一致；花园登记已于 17:50 JST 完成回读并取回确认（`34.5 → 34.6`，修订 `190 → 191`）**。自审报告见 [SYNC_INTEGRATION_SELF_REVIEW_2026-11-25.md](docs/reviews/SYNC_INTEGRATION_SELF_REVIEW_2026-11-25.md)。第三方审核：无。

### 安装、验收与花园登记回执
- 备份路径：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/install-backup-sync-self-review-20261125/`（原 `latest.json` 与 `source/local-ai.json`）。
- 原子替换与校验：4/4 文件（`skills/news-editorial/source/local-ai.json`、`latest.json`、`versions/news-editorial-v2-4/local-ai.json`、`SKILL.md`）原子写入并核对 SHA-256 100% 一致；12 个核心 `desktop/` 文件（含本次自审修复的 `vision-client.mjs`、`screen-question-client.mjs`、`screen-question-host.mjs`）已核对与开发工作区 SHA-256 100% 一致。
- 实例与热更新验收：`http://127.0.0.1:8765/infoguide` 核对 `pid=27632`、`started=2026-11-25T08:45:09.130Z`（17:45:09 JST）、资料目录不变；`GET /v1/skills` 返回 `id=news-editorial version=2.4 source=bundled`。
- 自动化验证：全量 606 项单测（603 通过、3 跳过、0 失败）、`tools/test-desktop-shell.mjs`（7/7 `PASS`）、`tools/build-desktop.mjs` 与 29 项专项复测全部通过。
- 花园登记：用户确认“确认登记”。批次 `feiyue-sync-self-review-20261125`，登记包提交 `9f28c5d069206a2934bfed041765ee165d166484`（`G:/cloudflare/myapp`，本地提交，未推送），确认摘要 `bc7f4424a7f59152bdaebff7003468b95c90ca444c7b9dadf77c4be3b17cda8f`。于 `17:49:52 JST` 入队、`17:50:10 JST` 步骤核验 `verified`、`17:50:16 JST` 状态 `done`、`17:50:18 JST` 完成 `ack`：修订 `190 → 191`、部署 `#116` / 明细 `#200`、「网页角色组件 → 绯月（桌面精灵）」版本 `34.5 → 34.6`。纯登记元数据，未做数据库备份。
- 恢复方案：将备份目录中 `skills/news-editorial/` 2 个原文件覆回并删除 `versions/news-editorial-v2-4/` 即可回退至 `news-editorial@2.3`。

---

## 2026-11-25 WSL2 独立 AGY CLI、20 分钟熔断、即用即预热、AGY 识图与清单生成收尾 · 绯月 Windows 正式安装版 · 已部署（线上效果待用户确认）

状态：**已于 2026-11-25 17:42 JST 完成 12 文件原子安装并受控重启（PID `11232`，WSL2 `agy-wsl` 启动即自动预热就绪），花园登记已于 17:46 JST 完成回读并取回确认（`34.4 → 34.5`，修订 `189 → 190`）**。发布前 2 轮自审通过，见 [COMBINED_DEPLOY_SELF_REVIEW_2026-11-25.md](docs/reviews/COMBINED_DEPLOY_SELF_REVIEW_2026-11-25.md)。真实桌面 UI 与多屏截图效果由用户手动确认。第三方审核：无。

### 安装、重启与花园登记回执
- 基线复核：11 个已有目标文件 SHA-256 100% 匹配基线，`vision-client.mjs` 原不存在（`BASELINE_VERIFIED: 12/12`）。
- 备份路径：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/install-backup-wsl-agy-combined-20261125/`（11 个原文件）。
- 原子替换与校验：12/12 文件原子替换并复核 SHA-256 与语法校验全部通过（`INSTALL_AND_SYNTAX_VERIFIED: 12/12`）。
- 受控重启与实例核验：结束旧进程 PID `15156` 后启动正式安装目录新进程 PID `11232`；`Get-NetTCPConnection -LocalPort 8765`、`Win32_Process` 与 `http://127.0.0.1:8765/infoguide` 核对一致（`pid=11232`，`started=2026-11-25T08:42:48.561Z` / `17:42:48 JST`，资料目录不变）；受理登记时运行实例 PID `27632` 在线。
- WSL2 预热验收：重启后立即确认 `agy-wsl` 内已自动拉起待命进程 `/home/agy/.local/bin/agy -p --input-format stream-json --output-format stream-json --model gemini-3.8-flash-low`。
- 花园登记：用户确认“确认登记”。批次 `feiyue-wsl-agy-combined-20261125`，登记包提交 `419aad622d8759528cf3cc2b86556ebf01b79c23`（`G:/cloudflare/myapp`，本地提交，未推送），确认摘要 `ffa57df101459a6bde1b4fc954e9c75a5c42d7796029cca28cc709d2e5934307`。于 `17:45:57 JST` 入队、`17:46:13 JST` 步骤核验 `verified`、`17:46:19 JST` 状态 `done`、`17:46:21 JST` 完成 `ack`：修订 `189 → 190`、部署 `#115` / 明细 `#199`、「网页角色组件 → 绯月（桌面精灵）」版本 `34.4 → 34.5`。纯登记元数据，未做数据库备份。
- 真机桌面 UI/多屏截图效果：待用户在桌面实际操作确认。

### 需求与验收
1. **WSL2 独立 AGY CLI 与 E 盘集中存放**：将本地 `agy` CLI 迁入独立 WSL2 容器 `agy-wsl`（虚拟盘 `E:\wsl-agy\distro\ext4.vhdx`，工作与识图临时目录集中于 `E:\wsl-agy\temp`），进程回收先 `stdin.end()` 后 6 秒兜底强杀，零残留孤儿进程。
2. **`RESOURCE_EXHAUSTED` 20 分钟全局熔断**：任意 AGY 路径报 `RESOURCE_EXHAUSTED` 后 20 分钟内内部直接跳过 `agy` CLI（对话/任务/批处理/识图均零访问、识图不写临时图、按访问失败走半岛或云端视觉兜底、跳过态不写 AGY 错误日志），期满自动恢复。
3. **启动即预热与即用即预热**：启动后立刻预热首个进程（不用等对话到来），新对话会话与任务共用预热槽，一次预热结束后一旦开始使用立刻预热下一条。
4. **截图/多图附件/此刻所想识图改走 AGY CLI 与菜单更新**：新增 `desktop/vision-client.mjs`，多屏截图（鼠标屏优先）、附件图片及此刻所想看屏经 `createVision()` 优先走本机 AGY CLI，失败按需回退 Gemini 云端视觉；右键维护菜单更新为多屏截图内容确认测试。
5. **清单生成即结束对话**：清单生成完成或整张放弃后，绯月留言加收尾语并结束原对话线（普通聊天与「待确认」线一致）。
6. **保留直连只走本机分流**：完整保留 `withOnDevice` 直连本机分流，并修复 `ai-gateway.mjs` 的 `nativeFetch` 拦截判断。

### 目标与基线
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`
- 源码 Git 基线：`origin/main` / `codex/workspace-checkpoint-20261120` @ `1b759fe76957a26de6f1d3f4818c4151bcfffe49`
- 安装基线：运行实例 PID `15156`（`2026-11-25 16:42:30 JST` 启动，应用目录与资料目录已独立核实）；11 个待替换文件经逐字节 UTF-8 比对全部等于 `2d5ba51`，新增 1 个文件 `desktop/vision-client.mjs`。
- 完整基线与候选 SHA-256 清单见 [desktop-manifest.json](docs/releases/wsl-agy-combined-20261125/desktop-manifest.json)。

### 文件与前后行为（共 12 个 `desktop/` 文件）
| 文件（`desktop/`） | 变更类型 | 主要前后行为变化 |
| --- | --- | --- |
| `agy-cli-client.mjs` | 替换 | 由 Windows `agy.exe` + `%TEMP%/feiyue-agy` 改为优先走 WSL2 `agy-wsl` + `E:\wsl-agy\temp`；`stopChild` 6 秒优雅退出；新增 20 分钟 `RESOURCE_EXHAUSTED` 全局熔断；新增 `claimStandby` 一次预热结束后即用即预热并供对话会话复用。 |
| `agy-local-model.mjs` | 替换 | 新增半岛兜底与 20 分钟熔断联动（熔断跳过不记 AGY 错误日志，首次触发保留 1 条触发日志）；`start()` 入口立即预热首个进程。 |
| `ai-gateway.mjs` | 替换 | 接入 `createVision()` / `agyVision()`（含 20 分钟熔断零落盘跳过与前置校验）、半岛兜底、`nativeFetch` 修复；完整保留 `withOnDevice` 直连本机分流。 |
| `vision-client.mjs` | 新增 | 公用图像编码、多屏抓取与 AGY CLI 识图客户端。 |
| `conversation-threads.mjs` | 替换 | 带收尾语 `closing` 即结束任何打开的对话线（普通聊天与待确认一致）。 |
| `conversation-transcription.mjs` | 替换 | 清单生成完成或整张放弃即了结对话线，统一缺项留言。 |
| `interaction-work.mjs` | 替换 | 配合公用视觉链路调整。 |
| `menu-layout.json` | 替换 | 维护菜单测试项更新为 `multiScreenTest`。 |
| `scene-curiosity.mjs` | 替换 | 「此刻所想」看屏改走公用 AGY 视觉单次结构化识读。 |
| `screen-question-client.mjs` | 替换 | 截图与多附件识图客户端适配。 |
| `screen-question-host.mjs` | 替换 | 截图与多附件识图宿主接线及 `testScreenQuestion` 菜单诊断。 |
| `shell.mjs` | 替换 | 视觉入口切为 `createVision()`，维护菜单接入 `runMultiScreenVisionTest()`。 |

### 数据库与配置兼容性影响
无 SQLite 结构迁移，无密钥、令牌或既有 profile 资料目录变更。纯代码更新，按个人发布备份规则无需业务库备份。依赖本机已就绪的 WSL2 发行版 `agy-wsl` 与 `E:\wsl-agy\temp`（缺失时自动回退本地路径或既有兜底）。

### 实测命令与结果
- 语法与正式安装目录上下文 109 条相对 `import` + 11 处旧文件反向引用校验：全部通过（12/12 `CHECK_OK`）。
- 9 组自动化单测（`agy-bandao-fallback`、`agy-cli`、`agy-standby`、`ai-gateway-guard`、`cloud-lane`、`desktop-screen-question`、`scene-curiosity`、`thread-confirm-settle`、`thread-ready-notice`）：58/58 通过（`1.92s`）。
- `node tools/test-desktop-shell.mjs`（7/7 `PASS`）与 `node tools/build-desktop.mjs`：全部通过。
- 真机 WSL2 端到端验证：启动即预热 → 首轮对话复用预热进程（`3815ms`）→ 立刻后台预热下一条 → 识图读取临时 PNG → 关闭后零残留进程、临时目录清空。
- 未完成验证：正式安装版重启后的真实桌面多屏截图与 UI 目视确认（安装重启后由用户在桌面实测）。

### 风险、部署步骤与恢复方案
- 风险：重启期间中断当前运行中的桌宠空闲整理；WSL2 休眠后首次冷启待命约需 4–5 秒（启动即预热可覆盖）。
- 部署步骤：
  1. 复核正式安装目录 11 个已有文件 SHA-256 与基线一致、`vision-client.mjs` 尚不存在；
  2. 备份 11 个原文件至 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/install-backup-wsl-agy-combined-20261125/`；
  3. 逐个原子写入并复核 12/12 候选 SHA-256 与安装目录语法校验；
  4. 受控结束旧进程 PID `15156` 并从正式安装目录启动新进程，独立核实新进程 PID、启动时间与 `http://127.0.0.1:8765/infoguide`；
  5. 基于真实安装验收结果制备花园登记清单（`feiyue-wsl-agy-combined-20261125`，预计 `34.4 → 34.5`，修订 189 起），展示给用户确认后再提交 `/v1/batches`。
- 恢复方案：将备份目录的 11 个原文件覆盖回正式安装 `desktop/`，删除新增的 `desktop/vision-client.mjs`，重启绯月即可回滚。

---

## 2026-11-25 清单生成即结束对话 · 绯月 Windows 正式安装版 · 已随综合发布安装并登记

状态：**已随「WSL2 独立 AGY CLI……与清单生成收尾」综合发布于 2026-11-25 17:42 JST 安装并登记，本条不再单独安装或登记。** 线上功能效果由用户手动确认。第三方审核：无。

### 发布回执（2026-11-25 补记）
- 用户确认“确认部署并登记”后曾回复“先不装”；改动随后并入 `main` 与 `codex/workspace-checkpoint-20261120`，由上述综合发布一并安装。安装、重启与验收见本页该发布条目。
- 补记时只读核对：安装版 `conversation-threads.mjs`、`conversation-transcription.mjs` 的 SHA-256 与本条清单的候选一致。
- 花园登记：包含在批次 `feiyue-wsl-agy-combined-20261125` 的部署明细（版本 34.4 → 34.5）中。
- 本条下面的「部署步骤与恢复」「花园登记」是安装前的计划，实际备份目录以综合发布条目为准。

### 需求与验收
用户原话：“还是卡在生成后了，看看什么问题”“任务生成即视为对话结束”。规则见 [REQUIREMENTS.md](REQUIREMENTS.md) 的“清单生成即结束对话”。

验收：清单生成完成或整张放弃后，绯月留言、加“这条我先收起来啦。”并结束原对话线，普通聊天与「待确认」一样；失败、停止、未完成和登记前缺项时保持打开。

原因（本机记录只读核对）：12:20 版只结束「待确认」类型的线。用户的这条是普通聊天，清单已完成、没有未回复或未整理发言、没有其他卡，唯一阻碍是类型。

### 目标与基线
目标 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。基线为实际安装文件（等于分支 `feiyue-direct-local-20261125`）。本次分支 `feiyue-generate-ends-20261125`，分支提交基于 `9341ee5`（`ff4ff2a` 之后的提交未改本次两个文件；测试在 `ff4ff2a` 上完成）。清单与 SHA-256 见 [desktop-manifest.json](docs/releases/generate-ends-20261125/desktop-manifest.json)。

### 文件与行为
| 文件（desktop/） | 前 | 后 |
| --- | --- | --- |
| conversation-threads.mjs | 仅「待确认」线、且无未回复和未整理发言时结束 | 带收尾语即结束任何打开的线 |
| conversation-transcription.mjs | 缺项或同线另有卡时不结束 | 生成完成或整张放弃即了结；缺项留言改为“另开一条对话完整说一遍”；删去同线另有卡的查询和提醒卡 `origin` 摘要字段 |

开发工作区未提交的改动不在本次发布内。

### 结束带来的影响（按新规则接受）
- 结束时还没回复的发言不再回复；还没整理的发言照常整理出卡，但对话里不再追加“整理完成”提示，经系统通知和任务管理查看。
- 同一条线的其他待确认卡仍可生成，结果写进已结束的线。
- 气泡正打开该对话时会进入收尾状态，输入框收起。
- 部署前已经停住的对话不会自动结束。

### 数据和配置影响
无 SQLite 结构迁移，无配置、模型、令牌或资料目录变化。纯代码发布，不做数据库备份。

### 实际验证
- 清掉云端密钥、AGY 视为未安装：安装基线 `ff4ff2a` 全量 585 项，574 通过、3 跳过、8 失败；改动版全量 584 项，572 通过、3 跳过、9 失败。多出的 1 项是仍按旧返回值写的断言，修正后对话线、整理提示、直连与收尾测试 38 项通过；修正后未重跑全量。8 项既有失败名单与基线相同，本次未处理。
- 候选两个文件语法检查通过。
- 界面代码未改，未跑 Electron 巡检；未用真实模型和真实资料实测。

### 部署步骤与恢复
1. 复核两个目标仍等于基线哈希；有变化则停止并重新合并、验证。
2. 备份到 `output/install-backup-generate-ends-20261125/`，原子替换并复核哈希。
3. 通过绯月菜单「重启绯月」重启，核对新进程目录和 `/infoguide`。
4. 恢复：用备份的 2 个文件覆盖后重启。

### 花园登记
清单待确认；当前花园修订 189，绯月版本 34.4，预计 34.4 → 34.5。

## 2026-11-25 全屏截图遮罩不触发闪现避让 · 绯月 Windows 正式安装版 · 已部署（线上效果待用户确认）

状态：**已于 2026-11-25 14:23 JST 安装、14:25 新进程启动，花园登记已于 15:39 JST 完成**。真实桌面 `Win+Shift+S` 效果由用户手动确认。第三方审核：无。

### 发布回执
- 用户确认：“执行部署，登记，然后提交git，中间不需要再确认”。
- 安装：14:23 JST 复核 2/2 基线哈希未变，备份到 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/install-backup-screenshot-overlay-20261125/`，原子替换后 2/2 SHA-256 与候选一致，`movement.mjs` 语法检查通过。
- 重启：结束旧进程 PID `25720`，于 `2026-11-25 14:25:41 JST` 启动新进程 PID `28832`（`electron.exe` 加载正式安装目录 `desktop`），`http://127.0.0.1:8765/infoguide` 核对 `pid=28832`、`started=2026-11-25T05:25:45.368Z`（14:25:45 JST）、资料目录不变；后续运行实例 PID `38852`（14:28:18 JST）在线。
- 花园登记：批次 `feiyue-screenshot-overlay-20261125`，登记包提交 `0ba6de0d7c8cb6d7b4ef6b789c80bb950dd4f9b4`（G:/cloudflare/myapp，本地提交，未推送），摘要 `e9086e634413b144a6dfead071c0517727ba9f68fa2a93456c2ccd8ffeaef2be`。15:39:56 JST 状态 `done`，两步 `verified`（修订 185、186）：绯月（桌面精灵）`34.2 → 34.3`、部署 #113、明细 #197、新增 Bug #33（`open`，待真机 `Win+Shift+S` 确认后关闭）。纯登记元数据，未做数据库备份。
- 源码：已提交并推送至 `codex/workspace-checkpoint-20261120`（首笔安装提交 `e9934fa`，回执补记见最新提交）。

### 需求与验收
问题：在 Windows 上使用系统截图（`Win+Shift+S` / `ScreenClippingHost` / `SnippingTool`）时，全屏截屏遮罩被 `fullscreenDisplays()` 误判为全屏应用，导致绯月瞬间避让闪现到其他屏幕或归位，截图结束后又闪现回来。

1. 识别系统截屏遮罩（`ScreenClippingHost` 全部窗口，以及带 `WS_EX_TOPMOST` 或 `WS_EX_TOOLWINDOW` 样式的 `SnippingTool` 窗口），标记 `overlay: true` 且 `eligible: false`（不附着、不计入全屏避让）。
2. 普通 `SnippingTool` 编辑窗口（非置顶/非工具窗）不误判为遮罩。
3. 截屏遮罩下方若原本存在真实全屏应用，仍继续保持全屏避让；下方为桌面或普通最大化窗口时不触发避让。
4. 不混入工作区中其他进行中的未提交改动（如多屏识图、新闻样式等）。

### 目标与基线
- 目标：`G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`
- Git 基线：`codex/workspace-checkpoint-20261120` @ `077162a`
- 基线核验：正式安装目录当前 `desktop/movement.mjs`、`desktop/watch-windows.ps1` 与提交 `077162a` 内容一致。
- 候选清单与 SHA-256 见 [desktop-manifest.json](docs/releases/screenshot-overlay-20261125/desktop-manifest.json)，候选文件位于同目录 `files/`：
  - `desktop/movement.mjs`：基线 `4FDB17B67A74B686DF45C1E29938EA9738DBD331F407F9B548E378A632747387` → 候选 `4DFEC2D308B609286DEE1107270A7352660EEB8F4253DEF88C60E2D7D0ED31E7`
  - `desktop/watch-windows.ps1`：基线 `A7B32D1B4F2B98A56530BA29D2EEB239FB4C75B12AB8FC178F9F79A3D253C0EF` → 候选 `93000776A71FE078909FC4D63CD6F81AE5ECF7C6C976F2A042FC43559ED27294`

### 文件与行为
| 文件（desktop/） | 变化 |
| --- | --- |
| `watch-windows.ps1` | `PetWindowInfo` 新增 `overlay` 字段；通过 `OpenProcess(QueryLimitedInfo)` + `QueryFullProcessImageName`（单次枚举内按 PID 缓存并 `finally CloseHandle`）识别 `ScreenClippingHost` 与置顶/工具窗形态的 `SnippingTool`，标记 `overlay=true` 且 `eligible=false`。 |
| `movement.mjs` | `fullscreenDisplays()` 查找覆盖工作区的最上层窗口时跳过 `window.overlay === true`，仅截屏遮罩时不触发全屏避让，遮罩后方有真实全屏窗口时继续避让。 |

工作区另含进行中的多屏识图等未提交改动，**不在本次发布范围内**。

### 数据和配置影响
无 SQLite 结构迁移，无配置文件、模型、令牌或资料目录变更。纯代码发布，按个人发布备份规则无需数据库备份。

### 实际验证
- `node --check personal-digital-companion/desktop/movement.mjs`：通过。
- 安装版 `shell.mjs` 兼容导入校验：`startDesktop` 与 `fullscreenDisplays` 导入正常。
- `movement.mjs` `fullscreenDisplays` 4 组边界断言（仅遮罩、遮罩+真实全屏、遮罩+普通最大化+真实全屏、无遮罩+真实全屏）：4/4 通过。
- `node tools/test-walk.mjs`（在 `personal-digital-companion` 目录运行）：全部通过（PASS WALK、收步减速、混合 DPI 接缝路由）。
- `watch-windows.ps1` PowerShell 实际编译与运行（输出 JSON 正常无报错）+ C# `PetWindowInfo.overlay` 及 `IsScreenshotOverlay` 6 项反射断言（`ScreenClippingHost`、`SnippingTool` TopMost/ToolWindow/普通窗、普通进程 TopMost）：6/6 通过。
- 既有说明：`tools/test-desktop-shell.mjs` 在当前开发工作区因第 134 行写日记草稿断言失败（受工作区其他进行中改动影响，且历史发布单已记该脚本在安装基线存在既有环境差异）；本次新增的全屏遮罩避让断言逻辑已通过上述独立用例覆盖。
- 未完成验证：真实 Windows 桌面按下 `Win+Shift+S` 的真机目视确认（需安装重启后由用户在桌面实测）。

### 绯月实例与花园登记准备
- 正式安装实例已核实：`http://127.0.0.1:8765/infoguide`（版本 7）、监听进程 PID `25720`（启动时间 `2026-11-25 12:21:16 JST`）、应用目录 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\desktop`、资料目录一致。
- 花园线上数据核对受阻：当前 Windows 账号下 `wrangler whoami` 返回未登录（`You are not authenticated`），因此 `prepare-garden-registration.mjs inspect` 无法拉取远端 D1 快照并预生成登记草案。
- 默认仍按规则在部署完成后登记花园（归属「网页角色组件 → 绯月（桌面精灵）」，成功发布版本 `+0.1`），需用户先在当前环境完成 `wrangler login`（或在已登录 Wrangler 的账号/终端执行制单与提交），或明确指示本次跳过花园登记。

### 部署步骤与恢复
1. 复核正式安装目录 `desktop/movement.mjs` 与 `desktop/watch-windows.ps1` 仍等于上述基线哈希；若有变化则中止并重新合并。
2. 备份上述 2 个文件到 `output/install-backup-screenshot-overlay-20261125/`，逐个原子替换并复核候选 SHA-256。
3. 通过绯月菜单「重启绯月」受控重启，核对新进程目录、启动时间与 `http://127.0.0.1:8765/infoguide`。
4. 恢复方案：用备份目录的 2 个文件覆盖回正式安装目录后重启绯月。
5. 获准并完成安装后，仅提交与本次修复相关的改动（`desktop/watch-windows.ps1`、`desktop/movement.mjs`、`tools/test-desktop-shell.mjs`、`docs/releases/screenshot-overlay-20261125/`、`docs/DEVELOPMENT.md`、`RELEASE_REVIEW.md`）并推送远端，不混入其他未提交改动。

### 未完成与风险
- 若使用第三方截图软件（非 Windows 自带 `ScreenClippingHost` / `SnippingTool`），其全屏遮罩仍可能触发避让；后续按需补充进程白名单即可。
- 当前账号尚未完成 Wrangler 认证，花园登记需登录 Wrangler 后制单或由用户明确跳过。

---

## 2026-11-25 直连只走本机与旧思索分支清理 · 绯月 Windows 正式安装版 · 已部署（线上效果待用户确认）

状态：**已于 2026-11-25 12:41 JST 安装，14:25 起的实例加载新文件；花园登记已于 17:15 JST 完成。** 线上功能效果由用户手动确认。第三方审核：无。审核明细见 [发布前审核](docs/reviews/DIRECT_LOCAL_RELEASE_REVIEW_2026-11-25.md)。

### 需求与验收
用户原话：“abc一起处理，另外修正你发现的agy这一路的问题”。验收：直连内容只进本机模型，且不进入其他模型请求；总控正文不拼进模型指令；删除走不到的旧思索分支；总控说明改成现行分流。

### 目标与基线
目标 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`（当前进程 PID 25720）。清单与 SHA-256 见 [desktop-manifest.json](docs/releases/direct-local-20261125/desktop-manifest.json)，15 个现有文件、2 个新增文件。分支 `feiyue-direct-local-20261125`。

### 文件与行为
| 文件 | 变化 |
| --- | --- |
| desktop/ai-gateway.mjs、ai-workflow-model.mjs | AGY 后端另配按需装载的本机 4B，直连任务不走云端 |
| desktop/conversation-thread-replies.mjs | 直连走本机、不做摘要、只由用户结束；其他回复的上下文排除直连 |
| desktop/screen-question-host.mjs | 删旧思索分支和重启前模型调用；质问线拒绝直连；知识核对与引用上一句按直连处理 |
| desktop/conversation-threads.mjs、conversation-thread-reference.mjs | 归档标记直连；引用提醒跳过直连原话 |
| desktop/conversation-transcription.mjs、knowledge-runtime.mjs | 含直连发言的批次和直连知识核对用本机模型 |
| desktop/emotion-core.mjs、emotion-service.mjs | 直连情绪评价用本机模型，原话不作后续主动行动素材 |
| desktop/topic-memory.mjs、personality-diary.mjs | 检索与关联查找跳过直连记录（手记模块只在安装版上插两行） |
| skills/catalog.py、feiyue-interaction（3.4） | 指令只含子技能；总控说明更正 |

开发目录里未提交的多图问答与识图改动**不在本次发布内**。

### 数据和配置影响
无 SQLite 结构迁移，无新配置、密钥或依赖。直连会装载现有的 Qwen3.5 4B 模型文件。纯代码发布，不做数据库备份。

### 实际验证
安装基线副本 544 项：503 通过、38 失败、3 跳过；候选 550 项：510 通过、37 失败、3 跳过，无新增失败。语法检查和构建通过。桌面壳检查在两边同样失败（`win.moveTop is not a function`）。真实 4B 连续 12 轮直连无失败、无提前结束，云端替身未被调用。

### 未完成与风险
未安装、未做真实界面操作。直连首次装载模型需数秒到十几秒，回复质量取决于 4B。截图、附件等其他私密内容仍交 AGY。旧对话摘要可能含直连内容。开发目录的下一次发布须先合入本分支，否则会覆盖本次修复。

### 部署步骤与恢复
1. 复核 15 个现有目标仍等于基线哈希、2 个新增路径不存在；有变化则停止并重新合并验证。
2. 备份现有目标到 `output/install-backup-direct-local-20261125/`，从发布包逐件原子替换并复核哈希。
3. 通过绯月菜单「重启绯月」重启，核对新进程目录和 `/infoguide`。
4. 恢复：用备份覆盖 15 个文件，删除 `skills/feiyue-interaction/versions/feiyue-interaction-v3-4/` 下新增的两个文件，重启。

### 花园登记草案（待确认）
批次 `feiyue-direct-local-20261125`，类型为桌宠更新。2026-11-25 只读核对：花园修订 184，绯月（桌面精灵）（61）当前版本 34.2。

| 步骤 | 归属项目 / 功能 | 类型 | 修改前 → 修改后 |
| --- | --- | --- | --- |
| 1 | 网页角色组件（16）/ 绯月（桌面精灵）（61） | Bug 修正，新增，状态“已修复” | 无 → 标题「直连内容会发给云端模型」；内容：直连回复、知识核对、情绪评价和整理改用本机 4B，直连原话不进入其他模型请求。 |
| 2 | 同上 | 功能改善，新增，状态“已完成” | 无 → 标题「直连对话只由用户结束，清理旧思索分支」；内容：直连对话线不再由模型自行结束；删除走不到的本地思索分支和重启前的模型调用；总控说明不再拼进模型指令。 |
| 3 | 同上 | 部署明细，新增 | 版本 **34.2 → 34.3**；备注 `[发布成功:feiyue-direct-local-20261125] 直连只用本机模型，清理旧思索分支与总控拼接。`；部署时间按实际安装重启时间 |

无需更新：项目、功能新增、种子、项目关系、平台、平台功能、功能映射、数据来源。只有安装和验收成功才按“发布成功”提交；记录编号制单时分配，线上数据有变化会重新确认。

### 用户确认与第三方审核
部署确认：2026-11-25 用户回复「确认部署并登记」。当时的花园清单版本为 34.2 → 34.3。第三方审核：无。

### 发布回执
- 安装：12:41:01 复核 15 个现有目标仍为基线、2 个新增路径不存在，备份 15 个文件到 `output/install-backup-direct-local-20261125/`；12:41:02 逐件原子替换，回读 17/17 一致。
- 重启：本会话两次请求控制 Electron 窗口均未获允许，没有操作桌面。14:25:41 另一项发布（全屏截图遮罩）重启绯月，新进程 PID 28832，自此加载本次文件；该进程信息取自那次发布回执。16:42:30 绯月随登录启动，PID 15156。
- 复核：17:11 JST PID 15156 从正式安装目录启动并监听 8765，`/infoguide` 的 pid 与资料目录一致，17/17 文件摘要仍等于候选。
- 未做：真实界面里的直连对话实测。
- 花园登记：安装后另一批次已使绯月版本到 34.3。2026-11-25 17:12 按线上修订 186 重新制单（草案，未提交）：Bug 34、改善 89、部署 114 / 明细 198，版本 34.3 → 34.4，部署时间 14:25:41，摘要 `87482e0b8f500d6017ccdaa7d8a3ec1600f7a576bb5bae918e65b647fceefadd`。请求原文见 [garden-request.json](docs/releases/direct-local-20261125/garden-request.json)。
- 花园登记完成：用户对更新后的清单回复「确认登记」。批次 `feiyue-direct-local-20261125`，登记包提交 `b86b9a6b76365f56abb091a2a30dc6a811f51d10`（G:/cloudflare/myapp，本地提交，未推送），摘要同上。17:15:30 JST 状态 `done`，三步 `verified`，修订 187 / 188 / 189；17:15:52 已调用 `/ack` 签收。回读：Bug 34、改善 89、部署 114 / 明细 198，版本 34.3 → 34.4。纯花园元数据写入，不做数据库备份。
- Git：分支 `feiyue-direct-local-20261125` 已推送，尚未并入 `codex/workspace-checkpoint-20261120`。并入前从该分支发布同名文件会覆盖本次修复。

## 2026-11-25 清单确认后绯月留言并收尾 · 绯月 Windows 正式安装版 · 已部署（线上效果待用户确认）

状态：**已于 2026-11-25 12:20 JST 安装、12:21 新进程启动，花园登记已于 12:25 JST 完成**。线上功能效果由用户手动确认。第三方审核：无。

### 发布回执
- 用户确认：“确认部署并登记”。随后要求“不用实际检查绯月，线上情况我手动确认”。
- 安装：12:20:51 复核基线未变，备份到 `output/install-backup-confirm-settle-20261125/`，8/8 替换后哈希与候选一致，7 个脚本语法检查通过。
- 重启：旧进程 PID 15344，新进程 PID 25720 于 12:21:16 启动，加载正式安装目录，本机接口 8765 由该进程监听，资料目录不变。这次重启不是本次发布会话点击菜单触发的；会话此前仅启动过一次第二实例让绯月显示。
- 未做：线上功能实测与界面检查（用户手动确认）。
- 花园登记：批次 `feiyue-confirm-settle-20261125`，登记包提交 `3f2dce425271265f676075ae82ebca352a387c4a`（G:/cloudflare/myapp，本地提交，未推送），摘要 `b6bec7ba24047d805e938bc578c852ef0c538d4548b343a29068ec7dad0ee7fa`。12:25:23 JST 状态 done，两步 verified（修订 183、184）。独立回读修订 184：绯月（桌面精灵）34.1 → 34.2、部署次数 54、部署 #112、明细 #196、功能改善 #88，字段与清单一致；Bug #31 保持未修复。纯登记元数据，未做数据库备份。
- 源码：`60954e0` 已推送到 `codex/workspace-checkpoint-20261120`。

### 需求与验收
用户原话：“我确认后，绯月是不是应该留下个评论就自己结束确认？”“我只生成部分呢”“作废，按此改”。规则见 [REQUIREMENTS.md](REQUIREMENTS.md) 的“清单确认后的对话收尾”。

1. 确认后绯月在原对话线留固定文字；登记完成或整张放弃时结束「待确认」线，并结掉背后的质问；普通聊天只留言。
2. 部分生成时列出没生成的项目。没生成的里面有缺信息的，写明缺什么，对话保持打开。
3. 失败、停止、未完成、登记前缺项，以及同线还有待确认或整理中的卡、有未回复或未整理发言时，不结束。
4. 清单有缺项时，「全部生成」「生成已选」先提示会作废几项，可返回补充。该提示用于两个按钮（原建议只写了前者）。

### 目标与基线
目标 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。基线为 2026-11-25 12:00 JST 后实际安装文件，8 个目标与提交 c5587e4 内容一致（换行除外）。清单与 SHA-256 见 [desktop-manifest.json](docs/releases/confirm-settle-20261125/desktop-manifest.json)，候选文件在同目录 `files/`。

### 文件与行为
| 文件（desktop/） | 变化 |
| --- | --- |
| conversation-transcription.mjs | 确认、放弃、提交结束或受阻时给出留言；引用提醒卡记录来源线 |
| conversation-thread-reference.mjs | 传入来源线 |
| conversation-threads.mjs | 结果写进对话线（含已结束的线），满足条件时结束待确认线 |
| screen-question-host.mjs | 接线并刷新对话界面（仅插入 8 行） |
| shell.mjs | 接上质问收尾（仅插入 1 行） |
| personality-nags.mjs | `threadResolved`：以“回合结束”结掉原质问并清掉续问 |
| task-inbox-ui.mjs、task-inbox.css | 缺项作废提示 |

开发工作区另有进行中的多图问答与识图改动，**不在本次发布内**；两个混有他人改动的文件只向安装版插入本次代码。

### 数据和配置影响
无 SQLite 结构迁移，无配置、模型、令牌或资料目录变化。部署前已存的引用提醒卡没有来源线，确认后不会回写对话。纯代码发布，按个人发布备份规则不做数据库备份。

### 实际验证
- 同一套 `agent/tests`（提交 c5587e4 的版本）分别跑安装基线与候选副本：基线 536 项中 465 通过、64 失败、4 取消、3 跳过；候选 544 项中 473 通过、64 失败、4 取消、3 跳过。**失败与取消的用例名单完全相同**，新增 8 项全部通过。这些既有失败本次未排查。
- 候选副本 Electron：标题栏巡检通过；缺项提示浅深色检查通过。
- 转录清单 Electron 模拟巡检在安装基线和候选上**同样失败**（“批量提交未完成”）；在“已提交版本 + 本次改动”的开发副本上通过。
- `tools/test-desktop-shell.mjs` 在基线和候选上同样失败（`win.moveTop is not a function`）。
- 未用真实模型和真实资料实测。

### 部署步骤与恢复
1. 复核 8 个目标仍等于基线哈希；有变化则停止并重新合并、验证。
2. 备份到 `output/install-backup-confirm-settle-20261125/`，逐个原子替换并复核哈希。页面文件会被运行中的实例热加载。
3. 通过绯月菜单「重启绯月」重启，核对新进程目录和 `/infoguide`。
4. 恢复：用备份目录的 8 个文件覆盖后重启。

### 未完成与风险
- 真实对话里的确认收尾效果需在使用中核对。
- 自动结束只在清单确认的那一刻判断；当时因条件不满足而保持打开的线，之后不会自动补结束。

## 2026-11-25 对话整理完成提示与补行动评价批处理会话 · 绯月 Windows 正式安装版 · 已部署（从简）

用户要求从简、快速部署，跳过中间环节，已于 2026-11-25 00:22 JST 部署。清单 docs/releases/batch2-20261125/desktop-manifest.json，6 个运行文件：`conversation-threads.mjs`、`conversation-transcription.mjs`、`screen-question-host.mjs`、`conversation-ui.mjs`、`agy-local-model.mjs`、`ai-workflow-model.mjs`。内容：转录完成后在对话里追加“已整理出 N 项待确认”并直达待确认卡、标签显示“待核对”；补行动评价与来源补评留本机后端、进同一个 AGY 批处理会话（每条提示忽略上方内容）。

- 验证：工作区全量 561 项，558 通过、3 跳过、0 失败，桌面构建通过；新增 3 项测试通过。**未做**候选副本对基线的逐项测试对比（用户要求跳过）；已完成的只有部署前 6 个目标文件哈希等于基线的复核。
- 部署：旧进程 PID 34420 正常退出，备份 6 个旧文件到 `output/install-backup-batch2-20261125/`，原子替换后 6/6 哈希一致，读用户变量后启动新进程 PID 14624，本机接口正常。
- 未做：真实对话里触发一次后台整理并查看提示、补评批处理的实际表现，需用户实测。主仓库代码已推送到分支 `codex/feiyue-gateway-20261125`（commit 9f7117a）。
- 恢复：用备份目录里的 6 个文件覆盖后重启。
- 花园登记：用户确认清单后提交，批次 `feiyue-thread-ready-20261125`，Git 提交 `b13af71cc20dfe565431a74f3d5ada6c60a47a5e`（G:/cloudflare/myapp），2026-11-25 00:52 JST 完成，3 步均 verified：部署记录（绯月（桌面精灵）33.7→33.8）、Bug「后台整理完成后对话里没有提示」保持未关闭待用户实测、功能改善「补行动评价批处理会话」已完成。确认的是同一清单内容，提交时按最新库重新制单，摘要因时间戳字段变化与确认时展示的不同，步骤、版本和文字未变。

## 2026-11-25 提交队列解绑严格等待与提交前一刻占号改造 · 绯月 Windows 正式安装版 · 已部署

状态：**已完成三轮自审；已于 2026-11-25 00:11 JST 成功部署并完成哈希核验；花园登记已于 2026-11-25 00:20 JST 完成（批次 feiyue-queue-simplify-20261125，Git 提交 74c95b49，D1 版本 33.6 → 33.7，revision 171 → 173）**。第三方审核：无。

### 需求与验收
- **需求背景**：用户指出正式工作与花园登记提交队列设计过于复杂、限制太多（“至少把这个罗里吧嗦的严格等待去掉，对号码的占据应该是再提交前一刻决定的，不是提前做好了恶心人”）。
- **验收标准**：
  1. 彻底移除 `prepare` 脚本在起草阶段的长轮询死等（`while (turn.state === 'waiting')`）与控制台阻塞输出；
  2. 制单（`prepare`）恢复为本地纯净、瞬时快照运算，支持多方并行准备，起草阶段零阻塞、零占位；
  3. `waitingTurn` 排队占位严格限定在已定稿（`review IS NOT NULL AND review <> ''`）批次，未定稿草案不进入排队计数、不阻断其他草案；
  4. 排位与号码的占据收缩至提交前一刻（提供 `reviewHash` 定稿 / `submit` 入队瞬间）；
  5. 本地 REST API 契约测试（17 项）与全流程集成测试 100% 通过；
  6. 接口文档同步更新说明。

### 目标与基线
- **目标目录**：正式安装版 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`
- **基线与候选版本**（共 3 项）：
  1. `desktop/local-task-pool.mjs`
     - 基线 SHA-256：`A3F66FD891351D9052F671A7038F5CAD8B6C6C05FC5827E7BFFA6995863C7D2B`
     - 候选 SHA-256：`E6546F738922FB5007D86AFC3A404C8D4F5648D4D153D3390108E39337721604`
  2. `tools/prepare-garden-registration.mjs`
     - 基线 SHA-256：`4C739565D34F2E4198E96D438A34E2BC5A443613EBA936A63D53540623219E67`
     - 候选 SHA-256：`565520D78B7C35D42F7B013283942F6409A0F9E7EC1171EEB8DDAE8ECAAACA48`
  3. `docs/LOCAL_GARDEN_API.md`
     - 基线 SHA-256：`06038C9DAF1EAA7F1494E4F3F82A2FFE047397A91EE29C784CB20B74DC265CC1`
     - 候选 SHA-256：`5F3C08E01EF38B8CD665B92BDADAED5001A431DBA6FAB9B1D05BBF4B0F2CD802`

### 文件与行为变更
1. `desktop/local-task-pool.mjs`：
   - 过滤条件 `waitingTurn` 增加 `review IS NOT NULL AND review<>''`，未定稿草案不进入等待计数；
   - 修正 `claimTurn` 断言为 `invariant(prior||!poll)`，允许在提交前一刻直接单步定稿取号；
   - `allowSubmit` 解绑强制预取号逻辑：没有正在定稿提交中的外部冲突时直接允许合法批次入队。
2. `tools/prepare-garden-registration.mjs`：
   - 拔除 `while(turn.state === 'waiting')` 死循环轮询与 `等待统一取号，位置 n` 阻塞输出；
   - 移除起草阶段多余的强制封包与异常 `/cancel` 握手。
3. `docs/LOCAL_GARDEN_API.md`：
   - 更新“并行准备与统一取号（v7）”章节条款。
- **配置与数据**：无配置文件或数据库修改，现有数据零侵入。

### 实际验证与状态
- 单元契约测试：`node --test personal-digital-companion/agent/tests/local-rest-garden.test.mjs`（17 项通过）；
- 端到端工作流：`personal-digital-companion/agent/tests/garden-first-use.test.mjs` 通过；
- Codex 三轮自审：已完成 3 轮完整五项检查，形成自审报告 `docs/reviews/SUBMISSION_QUEUE_SELF_REVIEW_2026-11-25.md`，结论为自审通过；
- 用户确认与部署：用户已明确许可部署与花园登记；正式安装版已于 2026-11-25 00:11 JST 完成原子文件替换与哈希核验（备份位于 `output/install-backup-queue-20261125/`）。
- **花园登记回执**：
  - 批次编号：`feiyue-queue-simplify-20261125`
  - Git 提交：`74c95b49c0a28102c4ced0a5a642f71ce024ad7d`（`database/changes/feiyue-queue-simplify-20261125`）
  - 审核摘要（reviewHash）：`cbe0bc507c83ffa419d38d31081606c0005f381d224d04a9fb60d3300cd897c7`
  - 完成时刻：2026-11-25 00:20 JST，2 步全部 verified，D1 revision 171 → 173：
    - 改善 #84：《提交队列解绑严格等待与提交前一刻占号》（done）
    - 部署明细 #107 / #191：绯月（桌面精灵）版本由 33.6 升级至 33.7。

---

## 2026-11-24 对话转录云端终审中档思考与合法空结果修复 · 绯月 Windows 正式安装版 · 已部署

状态：**用户已许可，已于 2026-11-24 23:28 JST 成功部署并重启**。**花园登记已完成（批次 feiyue-transcription-deepseek-20261124，Git 提交 a2ed1d6b，D1 版本 33.5 -> 33.6，revision 171）**。第三方审核：无。

### 需求与验收
- **需求背景**：用户核查自主行动“对话内容转录”失败原因，定性为“本地判断只能解释为可能有任务，具体最终判断交给云端判断，这里单独调用中档深度思考”，要求按此逻辑方向修复并上线。
- **验收标准**：
  1. 云端 DeepSeek 对话转录补拟显式调用 `reasoning_effort: 'medium'`（中档深度思考）；
  2. 本地初筛提取仅作线索，当云端中档思考终审裁定无须入库（`candidates: []`）时，转录正常结案为 `empty`，不再报错中断为 `failed`；
  3. 若存在明确委托（`confirmedIds`）但云端仍未能生成具有原文依据的草稿，才报错提示；
  4. 自主行动的阶段动态更新（修复界面永远残留“准备整理”的日志展示问题）；
  5. 既有单元测试与新增空结果终审测试全部通过，无新增失败。

### 目标与基线
- **目标目录**：正式安装版 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`
- **基线版本**：正式安装目录（当前运行版本），涉及 2 个文件：
  - `desktop/transcription-deepseek.mjs` (SHA-256: `a6cb7bff8b1c44da8530aec8542787288af05a0566ccb14b3e070cd8040a875b`)
  - `desktop/conversation-transcription.mjs` (SHA-256: `163227e9cbd2e0fd4bd48d264bc3ff70d912ca7350f5935ef13d3eae065497ea`)
- **候选版本**：
  - `desktop/transcription-deepseek.mjs` (SHA-256: `2df7b5fb4538212a7e2ddd83064c1c938277d02d6204f28e541a33e0b5d6f8dc`)
  - `desktop/conversation-transcription.mjs` (SHA-256: `2f4aee46d620ec3c235186f088fd1ad360472605a5c5891802c6efa0fc49fe01`)
- **清单存档**：`docs/releases/transcription-deepseek-20261124/desktop-manifest.json`

### 文件与行为变更
1. `desktop/transcription-deepseek.mjs`：调用 `requestBandao` 时注入 `reasoning_effort: 'medium'`。
2. `desktop/conversation-transcription.mjs`：
   - 移除 `remoteDraft` 校验回调中 `!drafted.rows.length` 的强行报错限制，保留 `!hasConfirmedDrafts(drafted)`，允许云端合法的“无任务”空候选；
   - 联动 `worker.claim` 与 `progress(phase)`，动态同步 `claim.stage`，使界面与审计日志准确呈现真实执行阶段。
- **配置与数据**：无配置文件或数据库修改，现有数据零侵入。

### 实际验证
- `agent/tests/conversation-threads.test.mjs` 中“转录只在首轮本地拟稿无结果时经 DeepSeek 共用接口补拟一次”通过（1.74s），覆盖思考强度与云端终审空结果正常流转至 `empty`。
- `ai-gateway-guard.test.mjs` 与 `chat-registration-boundary.test.mjs` 6 项测试全部通过（100% pass）。

### 风险与恢复
- **风险**：中档思考耗时略增（通常 2~4 秒），后台异步转录不影响前台交互。
- **恢复**：部署前将正式安装目录原文件备份至 `output/install-backup-transcription-20261124/`，遇异常可秒级覆盖还原。

### 部署和发布后验证结果
- **安装前复核**：两个目标文件哈希完全等于清单基线值。
- **备份**：旧文件备份在 `output/install-backup-transcription-20261124/desktop/`。
- **进程替换**：旧主进程 PID 13852 退出，两个文件经临时文件哈希校验后原子替换，目标文件哈希核对与候选值一致。
- **启动验证**：注入用户环境变量后受控启动，新主进程 PID 35312，renderer 进程 PID 35056 正常运行。

### 用户确认
- 部署许可：用户已明确许可部署（回复「ok」）。
- 花园登记指令：用户明确指示登记（回复「提交」/「轮你提交了」）。

### 花园管理记录与回执
- **批次编号**：`feiyue-transcription-deepseek-20261124`
- **批次标题**：绯月对话转录云端终审与中档思考修复发布
- **Git 提交**：`a2ed1d6b127d3a61979101565202c05d5e2602f5`
- **审核摘要 (reviewHash)**：`6235662f43527771d9c5e054f18967302ae71d675335390d1e42a983b8df5494`
- **D1 修订号**：`170` -> `171`
- **功能变更**：项目 #16（网页角色组件）下功能 #61「绯月（桌面精灵）」部署版本 `33.5` -> `33.6`（部署记录 #106，部署明细 #190）
- **入队与完成时间**：创建于 `2026-11-24T15:12:20.783Z`，执行完成于 `2026-11-24T15:12:47.220Z`，签收于 `2026-11-24T15:12:55.547Z`
- **执行状态**：`state: 'done'`，步骤 `[{"label":"登记绯月对话转录云端终审发布","state":"verified","at":"2026-11-24T15:12:39.763Z","revision":171}]`，回读一致无差错。

## 2026-11-24 统一 AI 网关、提示词对齐、AGY 待命与对话会话 · 绯月 Windows 正式安装版 · 已部署

状态：用户许可部署（含隐私变化），**已于 2026-11-24 23:14 JST 安装并重启**。花园登记已完成（批次 feiyue-gateway-20261124，Git 提交 eb83860a）。第三方审核：无。

### 需求与验收
用户依次要求：本地 Qwen 只用 4B 且上下文 4K；对话、互动、服务器任务按文字走半岛、图片走 Gemini；生图默认 Gemini，失败 2 次回本地 ComfyUI；所有 AI 调用汇聚到统一模块；本机后端切换为 AGY CLI 并保持待命，对话类保留进程；提示词与投入数据对齐，对话带少量历史，转写不带历史，判断类不做人格模拟。验收：测试无新增失败、真实接口试跑通过、桌面壳与 Electron 冒烟通过。

### 基线与差异
- 基线：正式安装目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，Git 39fd098e。**该目录在上一次部署（21:20）之后被另一方改动过**（用户已确认是其放行）：`agy-cli-client.mjs`、`agy-local-model.mjs`（21:27）、`shell.mjs`（21:54，加入 AGY 接入和菜单测试项，保留了置顶抬升）、`main.mjs`（22:04），并于 22:04:38 重启绯月（PID 8672，当前运行该版本）。本次候选以这个当前状态为基线。安装版里的 AGY 文件是未加待命进程的原版，本批版本是其超集。
- 清单：docs/releases/batch-20261124/desktop-manifest.json（含逐文件基线与候选 SHA-256，候选文件在 files/ 下）。共 24 个替换或新增、2 个删除：
  - 新增：`ai-gateway.mjs`、`ai-schema.mjs`。
  - 替换：`ai-workflow-model`、`balanced-local-model`、`local-model`、`local-model-process`、`interaction-work`、`shell`、`screen-question-host`、`chat-deepseek`、`diary-deepseek`、`transcription-deepseek`、`public-search`、`image-tasks`、`server-task-command`、`conversation-transcription`、`conversation-thread-replies`、`memory-refinement`、`agy-cli-client`、`agy-local-model`；技能提示词 `personal-conversation`、`diary-writing`、`memory-refinement`、`news-editorial` 的 `local-ai.json`（技能版本由目录机制在首次读取时自动递增）。
  - 删除：`deepseek-client.mjs`、`local-vision.mjs`（已并入网关）。
- 工作区里别人未发布的改动（personality-diary、news-editorial.mjs、news-editor、emotion-service、image-planning 等）**不在本次发布内**。

### 行为变化
1. 云端：`ai-gateway.mjs` 统一出站调用。文字走半岛 `deepseek-v4.1-flash`（低档思考，用户变量 `bandao_api_key`），视觉与生图走 Gemini（`gemini_aoxing_API_KEY`，视觉 `gemini-3.1-flash-lite` medium，生图 `gemini-3.1-flash-image`）。判断、复核、短评、私密任务留本机后端，其余单次云端；半岛偶发不返回 JSON 时自动重试一次。
2. 本机后端：已安装 AGY CLI 时用它（预热备用进程，用完即弃，冷启动约 12 秒降到约 4 秒；对话保留同一会话进程，空闲 20 分钟或 30 轮回收），否则装配本地 4B（4K 上下文）。AGY 在 `%TEMP%/feiyue-agy` 空目录运行。
3. 对话：问答带最近至多 4 轮；转写不带历史；判断类提示词去掉人设；交互处理改为单次，不再起草后复审。
4. 生图：默认 Gemini，每任务最多 2 次，失败原因写入回执与任务日志，2 次失败转本地 ComfyUI；高清放大、环球之旅、未配置密钥时直接本地。
5. 转录强制只在本机后端处理（技能 `localOnly` 策略）。
- **隐私**：AGY 是 Google 云端的 Gemini 代理，原先“留本机”的判断、私密任务和专聊现在也会外发；对话内容经半岛和 AGY 离开本机；截图经 Gemini。用户尚未对“私密任务经 AGY 外发”作单独答复，请在本次许可中一并确认。
- 配置：不改任何配置文件、数据库或服务器。需要用户变量 `bandao_api_key`、`gemini_aoxing_API_KEY`（已核实存在，仅检测是否存在）。受控启动时须由用户变量读入后再启动，否则云端不可用。

### 实际验证
- 隔离副本（安装当前状态复制，叠加本批文件及对应测试）：基线 `node --test agent/tests/*.test.mjs` 为 287 项，228 通过、53 失败、2 跳过；候选 354 项，313 通过、35 失败、2 跳过。**相对基线新增失败 0**，18 项基线失败在候选里转为通过；其余 35 项为安装副本既有失败，未处理。本批新增的 agy-standby、ai-gateway-guard、cloud-lane、image-gemini、prompt-rules、panel-window 等测试全部通过。
- 安装版里没有、且测的是别人未发布功能的测试（diary-narration、ai-workflow）不进候选；registration-flow 沿用安装版原文。
- 真实 Electron：置顶抬升与首帧面板测试通过（不透明像素 54360）；question 吞首显、question 正常、menu 正常三项首次显示用例通过。工作区另有全量 564 项 561 通过、3 跳过、0 失败，桌面构建与桌面壳检查通过。
- 真实接口：半岛对话与手记叙述、历史连续性试跑通过；Gemini 文字、视觉、生图通过；AGY 待命后单次约 4 秒、会话三轮可记住首轮信息。
- 未做：Gemini 失败回退本地 ComfyUI 的真实联调（用桩验证）；候选里没有重新构建桌面资源包（沿用安装版 output/desktop-bundle，本批不改页面资源）；`test-desktop-shell.mjs` 在基线和候选上都因菜单项与脚本不符失败，非本次引入。

### 风险与恢复
- 云端不可用或密钥缺失：判断类走本机后端，其余任务返回失败；本机后端 AGY 不可用时装配 4B（需 models 目录有 `Qwen3.5-4B-Q4_K_M.gguf`，未核对安装目录是否存在，已知开发目录有）。
- AGY 额度或登录失效会使本机后端整体失败；每次调用首轮约 1.2 万输入 token。
- 恢复：安装前备份全部被替换和删除的文件到 `output/install-backup-batch-20261124/`，还原后受控重启。

### 部署与发布后验证（获准后）
1. 复核 26 个目标文件当前哈希等于清单基线值；若已变化（对方可能再次改动），按新基线重整候选并重新请求确认。
2. 等待正式任务收尾，正常退出（CloseMainWindow），备份，临时文件校验后原子替换，删除两个文件；读取用户变量设置密钥后受控启动。
3. 核对新 PID、启动时间、实际加载文件哈希、本机接口与资料目录，查任务日志无新增报错；跑一次真实对话、一次判断、一次截图问答。
4. 请用户实测：连续对话是否接得上话题、判断类功能速度、生图成功与失败回退提示。
5. 花园登记：默认登记，部署成功后按实际数据出完整清单，由用户确认后提交（用户可明确跳过）。Git 同步：待确认分支与范围，不夹带工作区其他改动。

### 实际部署结果（2026-11-24 JST）
- 安装前复核：26 个目标文件当前哈希全部等于清单基线值，候选文件自身哈希无误；本机接口批次 20 个均为 done，无进行中工作；用户变量 `bandao_api_key`、`gemini_aoxing_API_KEY` 均存在。
- 备份：24 个被替换或删除的文件在 `output/install-backup-batch-20261124/`（两个新增文件无旧版）。
- 旧进程 PID 8672 经 CloseMainWindow 正常退出；两个文件删除，24 个文件经临时文件校验哈希后原子替换，替换后逐项核对 26/26 一致。
- 读取用户变量后启动，新 PID 13852（23:14:11 起），本机接口 `/infoguide` 版本 7、资料目录不变；主窗口响应正常；启动后 3 秒内出现 AGY 待命进程（agy.exe，stream-json），说明统一网关装配、AGY 接入和模块依赖在真实运行环境加载成功。
- 未能验证：我无法在本会话里点击桌宠做真实对话；连续对话、判断速度、截图问答、生图成功与失败回退需用户实测。启动环境里的密钥在启动前由用户变量写入进程环境，未做进程内读回。
- 恢复方式：关闭绯月，用备份目录里的文件覆盖回去并删除两个新增文件（`ai-gateway.mjs`、`ai-schema.mjs`），再启动；注意旧版 `shell.mjs` 引用 `deepseek-client.mjs`、`local-vision.mjs`，需一并从备份还原。

### 用户确认
- 本次部署许可（含隐私变化）：已取得（用户回复「许可部署」）。
- 花园登记：用户确认清单内容后提交，批次 `feiyue-gateway-20261124`，Git 提交 `eb83860ab6e252c15182910ac88cf42ccf60cf90`（G:/cloudflare/myapp，database/changes/feiyue-gateway-20261124），reviewHash `fce34817…554e`。2026-11-24 23:54 JST 完成，4 步均 verified：部署记录（绯月（桌面精灵）33.3→33.4）、Bug「桌宠被其他置顶窗口盖住」已修复、Bug「重启后第一次打开对话框不显示」保持未关闭待用户实测、功能改善「AI 调用统一网关与云端分流」已完成。
- 登记过程说明：提交时队列被另一方 4 个无人运行的排队和 1 个已制单未提交的排队占住，经用户同意全部取消（只让出队位，草案内容未删）：`feiyue-task-inbox-refresh-124b38f8de65`、`feiyue-ai-compose-20261124`、`expense-mail-ai-fallback-20261124`、`feiyue-transcription-deepseek-20261124`、`feiyue-diary-audit-continuation-44b422e8c3e2`，需其各自调用方重新制单并提交。另有 23:25 另一方发布的转录改动替换了 `transcription-deepseek.mjs`、`conversation-transcription.mjs`，本条登记只描述本批 24 个文件的发布，未包含该转录发布。

## 2026-11-24 桌宠置顶与首次打开对话框修复 · 绯月 Windows 正式安装版 · 已安装，本次跳过花园登记

状态：用户已许可部署，**已于 2026-11-24 21:20 JST 安装并重启**。花园登记经用户决定本次跳过。第三方审核：无，仅本人自测。

### 需求与验收
- 用户原话：桌面精灵无法保持最顶端、经常被其他内容盖住；重启后第一次打开对话框经常不显示，第二次点菜单才启动。要求一次性改掉，先测试再上线。
- 验收：桌宠显示期间持续回到最上层且隐藏后停止；首帧前显示的透明面板能画出内容；既有首击显示用例不退化。

### 目标与基线
- 目标：正式安装版 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，Git 39fd098e，运行进程 PID 20440，2026-11-24 20:42:36 JST 启动，REST http://127.0.0.1:8765 版本 7。安装文件最后写入 00:13，早于进程启动，进程加载的就是当前文件。
- 工作区另有他人未发布改动（含本地 AGY 模型、统一云端接口改造等），**均不在本次发布内**。候选只取安装基线，叠加本次两处修改。

### 文件与行为（清单 docs/releases/top-raise-20261124/desktop-manifest.json，候选文件在其 files/ 下）
1. `desktop/shell.mjs`（基线 ab8587102 → 候选 5365d387）：新增每秒抬升定时器。显示后 `moveTop()`，隐藏停止，菜单打开时不抬，问答气泡可见时顺带抬起；与基线仅差 14 行。
2. `desktop/panel-window.mjs`（基线 8ebed45a → 候选 2b488476）：`showPanel` 显示后抬顶；对尚未完成首帧的面板，在 ready-to-show 后和 400ms 后补显示并强制重绘，期间被主动隐藏则不补。所有面板和菜单共用。
- 不涉及数据库、配置、密钥、Worker、花园数据结构。无需数据库备份。

### 实际验证
- 隔离副本（安装基线复制，仅替换上述两个文件及测试辅助）：`node --test agent/tests/*.test.mjs` 基线 228 通过、53 失败、2 跳过；候选 231 通过、53 失败、2 跳过。两边失败名称逐项相同，无新增失败；多出的 3 项通过为新增的面板用例。53 项为安装副本既有失败，未处理。
- 真实 Electron：`tools/test-top-raise-electron.mjs`（新增）通过：显示期间 2.6 秒内抬顶不少于 2 次，隐藏后 1.6 秒内为 0，首帧前显示的透明面板实际画出 54360 个不透明像素。`test-menu-first-show-electron.mjs` 的 question 吞首显、question 正常、menu 正常通过。
- settings 吞首显用例与 `test-desktop-shell.mjs` 在基线和候选上结果相同（菜单名与脚本不符，基线即失败），非本次引入。
- 未做：真机重启后的首次点开实测、真机被其他置顶程序覆盖的实测。首次不显示的原因为根据代码和现象推断（首帧前 show 导致空白），未在 Windows 真机复现。

### 风险与恢复
- 每秒抬升有轻微开销；若与其他置顶工具争抢可能出现闪动，可恢复原文件。
- 抬升可能压在刚打开的非置顶系统对话框上方一秒内被再次抬回的情形，影响仅限视觉层级。
- 恢复：安装前备份两个文件（旧哈希见清单），还原后受控重启。

### 部署与发布后验证（获准后）
1. 复核两个目标文件当前哈希等于清单基线值；若已变化，按新基线重整候选，重新请求确认。
2. 等待正式任务收尾，正常退出，备份被替换文件，原子替换，受控启动。
3. 核对实际加载文件哈希、新 PID 与启动时间、REST 资料目录与 /infoguide，查看任务日志无新增报错。
4. 请用户实测两项：重启后第一次点菜单；全屏视频或其他置顶窗口后桌宠是否回到最上层。
5. 花园登记（默认登记）：发布成功后按实际结果拉取线上数据，向用户展示完整清单（归属「网页角色组件 → 绯月（桌面精灵）」、编号、前后值、版本 +0.1），取得确认后再 POST /v1/batches。本次尚未准备，也未提交。
6. Git：待部署后将本次清单与候选文件提交到安装同步分支并核对远端；分支与范围待确认，不夹带工作区其他改动。

### 实际部署结果（2026-11-24 JST）
- 安装前复核：两个目标文件哈希等于清单基线值（shell ab8587102、panel-window 8ebed45a）；REST 批次均 done，无进行中工作（另有旧批次 feiyue-formal-queue-20261121 已 done 但未 ack，与本次无关，未动）。
- 备份：旧文件在 `output/install-backup-20261124-topraise/desktop/`，哈希与基线一致。
- 旧进程 PID 20440 经 CloseMainWindow 正常退出（未强杀）；两个文件经临时文件校验哈希后原子替换，安装后哈希为候选值（5365d387、2b488476）；按原命令行重新启动，新 PID 32240，启动 21:20:18，REST /infoguide 版本 7、资料目录不变。
- 真机实测：用 Win32 把任务栏抬到桌宠之上，桌宠 z 序由 5 变 6，约 0.7 秒内恢复到任务栏之上。运行中另见一个临时窗口短暂盖住桌宠，下一个周期抬回。
- 未能实测：重启后第一次点菜单（我无法在本会话点击桌宠界面），需用户实测；此项根因仍为推断。
- 恢复方式：关闭绯月，用备份目录两文件覆盖后重新启动。

### 用户确认
- 本次部署许可：已取得（用户回复「许可部署」）。
- 花园登记：用户于 2026-11-24 明确「本次跳过登记」，未运行结构同步，未提交任何花园批次。花园中本次功能版本因此保持原值，日后补登需按当时实际数据重新核对并重新确认清单。

### TXT 发布源码 Git 核验（2026-11-21 JST）

已从远端逐项回读：cloudflaremyapp/main 876dccba、informationmanager/main f5bebc0b、webcharacter/main b3269f90，桌宠正式安装同步分支 19d1a8d3；日记来源 b92f7ff、随手记 main 155b17e、鱼与熊掌 main cbd9f83。主站 main 含与本机 REST 所验提交 eb1955e 逐文件相同的 SQL 和清单。主站原日常工作目录另有未提交修改及非本次分支冲突，生产源码从独立发布工作树整合。Git 核验涉及上述实际推送的版本，无强制推送。

## TXT 附件正式发布与登记回执 · 2026-11-21 JST

三个目标均发布成功。用户明确许可本次备份、迁移、两个 Worker 部署及七文件本机安装，并选择跳过本地手动验收。最终花园修订 130 的实际编号和版本已经再次明确确认。

- stockanalysis 加密备份 d124f926cfba223a6ba89b113e3ae11b46971f3b，独立远端恢复 117/117，integrity ok，外键异常 0。仅应用 0033_txt_record_files.sql，生产后检确认六列、一条迁移账本项。历史待迁移项 0021、0028 与本次无关，未执行。
- subscriptions-api 于 2026-11-21 14:56:38 JST 切至 433cac21-d356-41f0-8fd2-f2264a37da29，myapp 于 2026-11-21 14:56:52 JST 切至 6c2f851f-4541-4695-86e4-5be83a680b71。均为单版本 100%，分别核对 14 和 42 个绑定，差异均为 0。无新增桶或生产配置。
- 绯月在 2026-11-21 15:02:18 JST 完成安装，旧 PID 13840 正常退出，新 PID 19436 和同一资料目录经 REST v4 核实。七文件清单实测一致，留存 11 个已有批次。正式路径的七项 TXT 专项和两项 Electron 交互通过。新安装基线全量 261 通过、20 失败、2 跳过，候选 268 通过，失败与跳过集合相同。WebCharacter 新 main 沿用测试夹具、由云端仓库管理服务实现，基线 263 通过、1 失败、2 跳过，合并后 270 通过、1 失败、2 跳过。主站 843/843，配套 API 41/41。线上 Access 界面待用户截图确认。
- 花园部署 #67，明细 #138–141，改善 #73–76。绯月 16.1 → 17.0。批次 txt-attachments-release-20261121 于 2026-11-21 15:09:26 JST 完成，五步均 verified，已 ack，线上回读修订 135。清单和五份 SQL 先提交，REST 按提交 eb1955e65e0945ab75110c1ffb92ae1728eca3c6 核对；主站发布分支包含字节一致的登记包。变更包和回执见主站 database/changes/txt-attachments-release-20261121 与 database/changes/txt-attachments-20261121。


### 安装前重新对齐 14:52 JST 正式基线

正式安装于 14:52:21 因另一项已发布的手记质问计时更新重启，PID 13840；五个同名文件发生变化。按新安装基线重整原七文件清单，保留按对象计时、中止信号、状态恢复和 UI。更新的七份摘要见 docs/releases/txt-attachments-20261121/desktop-manifest.json。相同条件全量检查：新基线 261 通过、20 失败、2 跳过；候选 268 通过、20 失败、2 跳过。失败集合相同，新增七项全过。候选装载正式版渲染资源，两条真实 Electron 到期和轮询设置专项通过。已取得本次生产部署、七文件安装及修订 128 登记清单的明确确认。

## 2026-11-21 五类记录 TXT 附件 · 绯月 Windows 正式安装版

用户要求五个既有入口支持明确选择的真实 TXT，编码限 UTF-8 或带 BOM 的 UTF-16。绯月日记、唠叨内超过 500 个 Unicode 码点的连续片段按同一记录汇总全段，仅遮蔽凭据命中处。引用采用前 200 字、约 200 字事实摘要、具名文件链接。自动合并后的实际文件大于 1,048,576 字节应完整留本机，按原工作收笔后报告。手选同一文件允许超限。无历史回填。

原始需求及修订见 cloudflaremyapp 的 diary-attachments-source 来源项目 REQUIREMENTS.md、docs/DESIGN.md 与 docs/reviews/TXT_DEVELOPMENT_REVIEW_2026-11-21.md。日记来源提交 b92f7ff，随手记 155b17e，鱼与熊掌 cbd9f83（含已有回执接线），绯月附件来源固定比对 WebCharacter 0518e28。开发复核最后连续两轮无新问题。五类页面和数据分别按既有记录归属处理。

基线为远端正式安装同步分支 codex/feiyue-installed-sync-20261121，59b3e438。用 git diff 59b3e438 -- personal-digital-companion 对照。本机目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，当前安装回执 2026-11-21 14:10:49 JST，准备时本机 REST /infoguide 的 PID 为 16092，资料目录位于该安装的 output/desktop-profile。发布时再次核实运行进程与资料目录。

桌宠安装清单见 docs/releases/txt-attachments-20261121/desktop-manifest.json。七个 desktop 文件含 long-originals.mjs、personality-diary.mjs、diary-sources.mjs、personality-nags.mjs、diary-audit.mjs、screen-question-host.mjs、shell.mjs。逐文件列出旧版和候选的 SHA-256。超长文字先摘录、按记录汇总和校验全文哈希；超过自动上限的原件保存在本机记录目录“异常附件”，工作完成后提示。安装沿用正式版本的提示词、互动流程和任务队列。配套 Worker 来源及测试随 Git 保存；其部署单独执行。本机现有正式版不包含开发版“此刻所想”功能，本次不安装该项独立功能。SQLite 本机业务缓存新增原文索引与报告记录；无需手动迁移。已存日记、模型、技能、令牌和本机资料继续使用原路径。

隔离安装基线与候选分别运行 node --disable-warning=ExperimentalWarning --test agent/tests/*.test.mjs：基线 264 通过、17 失败、2 跳过；候选 271 通过、17 失败、2 跳过。失败用例名称完全相同，涵盖 GPU 选档及超时、退出、图像与日志等，详情见同目录 baseline-failures.txt。7 项新增附件测试通过。另在五处原生文件选择框实际上传及重开通过。发布源码中曾误接入其它分支的质问取消信号，已按安装版签名修复并重新运行。接近 1 MiB 非重复素材的真实推理耗时未测。重点复核凭据局部遮盖、整份大小、本机唯一副本与报告时机。

生产许可后先复核清单旧哈希；等待正式任务收尾，正常退出，备份被替换文件，原子替换、受控启动，再次核实实际加载文件、PID、启动时间和 REST 资料目录。用隔离材料复核安装路径加载结果，不向真实私人日记写测试内容。失败时恢复旧文件及启动方式，保留本机资料和异常附件。实际安装结果与回执补记后同步 Git。

本地隔离验收工作目录为 `C:\Users\asura\AppData\Local\Temp\feiyue-txt-site-24c26fb\myapp`。已复用该项目 node_modules。在 PowerShell 设置 `$env:TXT_API_ROOT='G:\chat\2026-11-20\wo-z\work\txt-api-candidate\api-worker'` 后运行 `node scripts/verify-txt-worker.mjs --serve`。脚本以真实 workerd、隔离 D1、R2 和合成记录启动，打印各入口的本机地址。授权身份在测试夹具注入。去掉 --serve 执行自动验证并退出。线上 Access 交互仍由用户自行确认。

截至准备时，已按用户选择跳过本地手动验收；正式发布、生产业务库变更和本机安装待本次明确许可。花园登记意愿及修订 122 的清单已确认。三次历史安装补登后，于 14:51 JST 核对修订 128，新清单的编号和绯月版本待重新确认。三目标均成功时拟一次登记部署 #66、明细 #137–140、改善 #73–76，日记 #3 从 2.0 到 3.0、随手记 #36 从 5.0 到 6.0、鱼与熊掌 #56 从 1.0 到 2.0、绯月 #61 从 15.3 到 16.0。无种子、项目、归属关系修改。提交前重新核对版本及编号，变化时重新确认。实际结果出来后先提交准确 SQL 与清单，再由正式安装的绯月 REST 提交一个批次，查询原编号验证回执。失败不登记成功。Access 受控界面线上效果待用户截图确认。独立第三方审核未执行。



## 绯月长期计划每日实际工时 · feiyue-hours-20261120 · 生产候选

用户要求「单纯登记投入时间」「写入主站长期计划，绯月和主站都能看到」，并要求正式 task 模板。本次在「今日任务」给当日计划任务输入 0 至 24 小时，可含小数。验收以两端读回同一数值、一次派发只登记一次、计划继续停在当前节点为准。用户要求开始部署，花园只登记部署信息、保持原版号。最终范围许可和花园具体清单确认待取得。第三方独立审核未执行。

本项目发布目标为绯月桌面及功能来源，今日任务工时入口。

### 来源、范围与复核

来源 WebCharacter 的隔离 main 基线 415a125892c1f4a643f2827fbbe3897eaad8f367，API 基线 601629250a0f630a7f63f16f0537c48faaa0a879，主站基线 b8cc7a375e53d1aaa3a06efea27c024d4fde0e2e。三个候选根在 G:/selftool/WebCharacter/work/fyh 的 src/personal-digital-companion、api/api-worker 和 main/myapp。逐仓运行 git diff <对应基线> -- <下列文件>，同时用 git ls-files --others --exclude-standard 核对新增项。保留已发布的供应商心跳与回退。候选沿用远端主线的桌面窗口和私有 RPC，只包含工时所需差异。实际生产控制面核验 myapp 版本 63f59cf7-9ee2-4e8f-ba36-275f3b588ed8、subscriptions-api 版本 12934226-3a1a-470d-ad2b-f61bc1ff258d 各承载 100%。

### 代码、数据和兼容性

- 来源 agent/seeds/tasklist-registration.sql、agent/tasks/parameters.mjs、agent/tasks/hu-shi-execution.mjs 和新增 agent/tasks/planner-hours.mjs 定义 planner.hours.record，复用提交号、领取和回执。agent/host/reminder-review.mjs 提供派发版本、可登记状态及已登记值。API 接入位于 src/companion 下相同的五个模块/种子文件。
- 来源 desktop/reminder-review-flow.mjs、desktop/reminder-review-ui.mjs、desktop/reminder-review.css 新增输入、模板执行及只读回执核对。旧列表可按提醒号读取当天派发。测试为 agent/tests/planner-hours.test.mjs、agent/tests/reminder-review.test.mjs、tools/test-planner-hours.mjs、tools/preview-planner-hours.mjs。来源单独保留验收脚本与原始需求。
- 主站 src/features/companion/reminder-review-gateway.js 和 vendor/reminder-review.mjs（同目录下）将本人可见提醒关联到当日派发，调用现有 record-dispatch。原本只能查看锁定项，现在可登记小时并刷新读回。核对账户、日期、派发、版本和实际小时数；审核重点为失败与未获回执的差别，回执丢失后只读，不再次执行。
- 生产 feiyue-companion 的 tasklist 现有 6 条、目标类型 0 条。仅以 API 的 database/changes/feiyue-hours-20261120/template.sql 新增 1 条，写后应为 7 条、目标恰好 1 条。全量初始化 seed 只供初始化，生产使用单行 SQL。业务表结构迁移、旧数据回填、绑定、Secret 和配置变更均无。发布验收不写真实示例工时。旧客户端原提醒接口可用。

### 已执行的验证与本地验收

- 生产只读核对采用主站 npm.cmd run db:sync-schema，217 个结构对象同步验证；任务库仅导出结构，在内存 SQLite 重建后再核对模板。花园数据库当前修订 92，项目 #16「网页角色组件」、功能 #58「绯月任务链与自动登记」已有两次发布，最近为部署 #43、明细 #111、版本 2.0。本次标记计数 0。
- 来源 node tools/build-desktop.mjs 成功。COMPANION_HU_SHI_MAIN_SOURCE 指向候选主站的 node --test agent/tests/*.test.mjs 为 196/196。原回归中旧列表的当日计划现可登记，因此未选可操作项的预期数从 1 更新为 2。API node --test 为 33/33，主站 node --disable-warning=ExperimentalWarning --test tests/*.test.mjs 为 836/836。主站 npm.cmd run check 与 API npm.cmd run deploy:dry-run -- --keep-vars 都通过，API 打包使用合成 Audience。
- 来源 node tools/test-planner-hours.mjs --source 及不带参数的同一命令通过，运行真实主站计划和任务处理器。1.5 小时两端一致、重复执行一次计入、回执中断后只读恢复、过期派发与无效小时拒绝、计划节点未推进。node tools/test-planner-hours.mjs --preview 在实际本地 workerd、隔离 D1 验证页面和工时任务读写。
- 手动本地 Worker 已准备，用户要求启动时执行。工作目录 G:/selftool/WebCharacter/work/fyh/src/personal-digital-companion。PowerShell 设置 $env:FEIYUE_MAIN_DIR='G:/selftool/WebCharacter/work/fyh/main/myapp' 和 $env:FEIYUE_API_DIR='G:/selftool/WebCharacter/work/fyh/api/api-worker'，再运行 node tools/test-planner-hours.mjs --serve。进程自动用独立内存数据建立当天计划，监听 127.0.0.1 的 8796 端口，退出丢弃。当前未为用户启动常驻验收，未取得人工验收。受 Access 保护的线上效果待用户截图确认。
- 在生产结构的隔离副本演练单行模板成功、重复插入拒绝。花园参数化 SQL 使用合成旧说明演练成功、并发旧值冲突与重放拒绝，显示版本和发布数均保持原值。

### 生产步骤、恢复与发布后登记

1. 取得本次生产许可和花园清单确认，复核两个 Worker 与远端 main 未偏移。为 feiyue-companion 创建当前生产加密快照，单独提交并推送至备份分支，从远端干净检出解密还原，逐表核对、外键与完整性通过，再次核对写前基线。先提交精确模板 SQL，再应用和后检。前置守卫失败停止，期间新增业务写入须重新核对。
2. 先从候选 main/myapp 执行 npm.cmd run deploy -- --keep-vars，再从 api/api-worker 执行 npm.cmd run deploy -- --keep-vars。分别核实 100% 版本、旧绑定与 Access 匿名门禁。现桌面源码已有适配，旧进程需重启加载；不强停正在执行的任务。用户在实际桌面填真实工时并提供截图后补记线上效果。
3. 花园清单拟在 #43 的 #111 末尾追加一段本次部署信息，含实际 JST 时间、两份 Worker 实际版本及结果。沿用功能 #58 的 2.0。新增功能、种子、改善和新的部署主记录均为 0。若部分发布或失败，按实写「发布中」及失败情况。发布结果明确后准备精确 SQL，数据库 stockanalysis 写前独立加密备份、推送、远端还原验证，复核原说明与修订，先提交 SQL，再一次写入及查重后检。预期修订 92 → 93。准备模板在主站 database/changes/feiyue-hours-20261120/garden.template.sql。
4. 接口异常时保留已登记数据，停止继续发布。需要恢复时按 API、主站相反次序恢复上述已核实版本，任何模板补偿先查现存任务引用，禁止删除已应用的工时或覆盖计划。花园补偿另核对旧文、标记及后续记录。生产备份、两库写入、生产部署、本次 Git 提交与推送和线上效果均未执行。结束后逐仓普通 push 与远端 SHA 核实，补记真实发布、数据库与备份回执。

用户已明确确认本次双 Worker 生产部署、单行模板、备份及花园 #111 同版追加清单。执行结果以下方实际回执为准。

### 实际生产回执 · 2026-11-20 JST

- 2026-11-20 11:16:55 JST，myapp 部署 f630ee6e-6fd5-43c7-b204-a3f73416dfe3，版本 facfbd09-9bcf-4619-ac6e-7c8b0b6c3d46。2026-11-20 11:18:09 JST，subscriptions-api 部署 e6cb13be-1cbf-4865-bb86-8a76d0c114b7，版本 8add9912-a4fc-4a30-98e2-ddc2f97facdd。两次均从控制面确认 100% 流量，原有绑定集（主站 42 个、API 13 个）与发布前一致。匿名访问主站任务链返回 302，API 今日任务返回 403。Access 受控的真实工时登记效果待用户截图确认。
- 独立任务库事前备份 32681e5e70c252b47621a80502433c4c64d4ce91，从远端恢复 15/15 表。精确 SQL 已以 ff2f567 提交推送，写前核对备份有效，新增正式模板一条。整库 15 张表与预演完全一致，完整性和外键检查通过。
- 花园库事前备份 865b6c60ead9222ebffc6cdc14fc0e088389ddfb，远端恢复 117/117 表。精确 SQL 以 1aae8dd 提交推送。写前重新核对备份有效，发布后仅一次追加到项目 #16、功能 #58、部署 #43、明细 #111，唯一标记计数 1，修订 92 → 93，版本仍为 2.0。关联发布数仍为 2。全部 117 张表与预演一致，完整性和外键通过。
- 三仓发布代码已推送并读回核对。来源 c1c313c483a637055dad37b61b2c1d0935373ab9，API 87261e151626f6aebd835378d81e977f15cf5acf，主站 e15dcae1ce817b70459bc55e7ef5035b4d6378d3。本回执随独立记录提交保存。无用户业务工时被用作生产测试。


### 2026-11-20 JST　绯月 PC 队列、服务器生图与提醒调整

**状态**　候选已在隔离环境集成。用户已确认花园清单。生产发布许可待确认，生产 SQL、Worker 发布、发布结果登记及远端同步均待执行。未委派第三方审核。

**桌面和来源变更**　`desktop/server-task-command.mjs`、`server-registration-plan.mjs` 和 `agent/{chains,devices,tasks,execution}` 接通服务器建单、领取、串行执行和结果回执。`desktop/{interaction-skills,image-planning,image-tasks,memory-archive,conversation-details}.mjs`、`skills/` 及 `workflows/comfyui/image_chain.py` 接通稳定技能 ID、按需步骤、图片本地归档及任务复盘。对话、模型、附件核对与登记、头部点击、开机启动、轮询设置、提醒及天气对应改动位于 `desktop/` 和 `agent/`；`tools/` 包含同步、集成、Electron 及规划回归入口。交付包含本地来源和可重建桌面包；本次 Cloudflare 目标仅为表中两个 Worker。运行中的桌宠需另行重启加载主进程改动。

`node tools/build-desktop.mjs` 已从 Git 资源构建。真实隔离 Electron 的 `tools/test-panel-titlebar-electron.mjs` 通过六个面板、深浅色、热加载和轮询设置检查。13 份 skill 最新索引已逐项比对历史快照，按 Git 检出换行重新核对内容摘要，保留 `feiyue-interaction` 1.6、`image-task-chain` 1.7 等现有版本，未修改线上或正在运行的用户配置。

**需求和验收**　用户要求通过绯月创建服务器端图像任务，沿用领取队列，本机生成 PNG 并放进对话归档和任务复盘，服务器接收任务号与结果回执。服务器入口本次接收文字提示，参考图、改图及放大使用桌面本地工作流。PC 任务保留指定设备或任意一台可用电脑的选择，串行链逐项放行。业务写入支持同号重试和回执核对。提醒查找和更改在原业务权限内执行。以上线前生产版本为恢复点。

| 核对目标 | 当前基线 |
| --- | --- |
| 来源 WebCharacter，子目录 personal-digital-companion | 远端 main `7b64f23ad043fee3e550f4365c5bc4c0492b37a5`，叠加工作区 `84688b875476b9e58d6da83b9534a6a8b092bf26` 之后的绯月改动，保留远端登记修复 |
| cloudflare 主站 myapp | Git `aaecaecfc25514a2d2df99b613233b92244d4150`，生产版本 `facfbd09-9bcf-4619-ac6e-7c8b0b6c3d46` |
| informationManage 的 subscriptions-api | Git `39dbfb32f96b7643bb56c01ebc331cae50dd1bd8`，生产版本 `8add9912-a4fc-4a30-98e2-ddc2f97facdd` |

三个独立工作树同属本地分支名 `codex/feiyue-pc-release-20261120`。在对应仓库运行 `git diff --name-status <表中该仓基线> HEAD` 枚举已提交的准确文件，去掉 `--name-status` 查看逐行差异。从来源根的 `tools/sync-release-sources.mjs` 核对服务端模块映射。两个 Worker 的上一发布源码至表中基线的 src 差异为空。

**数据、配置与兼容性**　已运行主站 `npm.cmd run db:sync-schema` 并只读核对生产。任务库 `feiyue-companion` 缺少迁移 014、015 和十个 `pc.*` 模板。业务包 `myapp/database/changes/feiyue-pc-tasks-20261120/01-companion.sql` 新增 tasks.dispatch_all 和 chains.serial_pc，两列默认 0；新增空表 pc_registration_receipts，插入一项文字生图、一项回显、八项业务模板。历史任务沿用原默认行为，无业务数据回填。无新密钥、绑定、环境变量或包依赖。未接入处理器的旧客户端须升级后才能执行新任务；仅部署 Worker 无法更新已运行的桌宠。

**花园清单**　线上 stockanalysis，修订 93，项目 #16「网页角色组件」，功能 #58「绯月任务链与自动登记」处于 test，现有部署 #41、#43。用户已确认发布成功后新建一条部署和对应明细，累计 2 次变 3 次，2.0 → 3.0，保留 #43 和明细 #111 原文。说明包括 PC 派发与串行领取、服务器生图本地归档、提醒调整、实际结果、两个 Worker 版本。功能、种子、改善均无需更新。成功 SQL 模板 `02-garden-success.template.sql` 只供预演；以真实 UTC 时间和版本生成精确 SQL，展示时间使用 JST。基线不匹配时停止并重读。不论结果只登记一次；若失败按真实情况登记「发布中」，成功模板不得执行，若版本计算会增加部署次数则先确认失败记录的处理，再写花园。

**隔离测试和证据**　来源 `node --test agent/tests/*.test.mjs` 在两个候选项目环境下 229/229，技能目录 `python -B tools/test-skills.py` 4/4。主站 `npm.cmd test` 837/837，API `npm.cmd test` 33/33。主站 `npm.cmd run check`、API `npm.cmd run deploy:dry-run -- --keep-vars` 均通过。
从来源运行 `node tools/release-preview.mjs`，真实双 Worker 处理器和隔离 D1 完成六笔合成业务、幂等恢复和私有 RPC 读回；模型供应商使用替身。`node tools/test-serial-pc.mjs --integrated` 通过九节点串行、八次提前领取拦截、五个竞争请求中两次成功三次冲突。`node tools/test-server-image-live.mjs --live` 接隔离任务库与本机 ComfyUI，作业达到 COMPLETED，归档 446777 字节的 512×512 PNG；服务器回执仅含作业号、格式、尺寸和归档状态。本次未在生产创建测试业务或上传图片。SQLite 预演覆盖业务迁移、十模板、旧数据、外键与完整性、重复执行拒绝、花园版本与并发修订冲突，#111 历史说明逐字保留。受控页面线上效果待用户截图确认。真实云端供应商和不同电脑之间的通信未在生产验收。

**供用户启动的本地双 Worker**　以下为 PowerShell，从隔离工作树运行。需要本机已有主站依赖，脚本自行初始化隔离数据库和合成数据；按 Ctrl+C 结束。短时集成运行已通过，持久在线验收等待用户下达启动指令。

```powershell
$releaseRoot = 'G:/selftool/WebCharacter/work/feiyue-pc-release-20261120'
$env:FEIYUE_MAIN_DIR = Join-Path $releaseRoot 'site/myapp'
$env:FEIYUE_API_DIR = Join-Path $releaseRoot 'service/api-worker'
Set-Location (Join-Path $releaseRoot 'source/personal-digital-companion')
node tools/release-preview.mjs --serve
```

**执行与恢复顺序**

1. 获得本次生产许可，复读 Worker 版本与绑定、数据库结构及花园旧值。复核候选差异。运行本地检查的测试数据只用于隔离环境。
2. 任务库写入前另做全库一致性加密备份，独立提交推送到备份远端，并从全新远端副本恢复校验。对照鲜活基线预演、校验 SQL 哈希，精确 SQL 先提交推送，再执行 D1 变更包。写后逐表与预演比对，检查外键与完整性。如有差异中止。
3. 依次在主站、API 候选根执行 `npm.cmd run deploy -- --keep-vars`，记录真实版本、流量和绑定。核对匿名端点的访问控制；授权页面由用户访问并提供截图。两个 Worker 均成功后才使用成功登记方案。
4. 花园写入前对 stockanalysis 独立加密备份、推送、全新远端恢复验真与写前复核。以最终精确 SQL 提交后登记一次，后检部署/明细、修订及 #43/#111 原文，保存脱敏回执。发布结束补记实际时间、Worker 和 Git SHA，三仓常规提交、推送并读回校验。
5. 部分失败时停止后续放量，按已变动目标恢复上表版本（双端均已放量时先 API、再主站）。追加字段和空表兼容旧代码，优先保留已有工作数据。业务数据补偿前核对增量和使用情况，不能用旧快照覆盖后续业务；任何破坏性回退单独确认。生产备份、线上写后验证和回滚演习尚未执行。

**补充复测**　隔离 Electron 加载本机 Qwen，以 `tools/test-skill-responses.mjs 4 <输出文件>` 回放 8 组启用/移除 skill 对照。首次 15/16，一条普通对话回忆出现 LOCAL_AI_TIMEOUT；同候选独立重跑 16/16，8/8 桌面对话入口和 5/5 图片分流检查通过。`tools/test-image-planner-mock.mjs regression <输出文件>` 通过 19/19 个去重图像样例，使用模拟队列终态。以上保留首次超时，不能保证本机推理每次在时限内完成。

- AGENTS.md
- agent/assistant/registration-plan.mjs
- agent/assistant/resource-registration.mjs
- agent/host/main-site-task-adapter.mjs
- agent/host/registration-data.mjs
- agent/seeds/tasklist-pc.sql
- agent/seeds/tasklist-registration.sql
- agent/tasks/pc-types.mjs
- agent/tests/registration-flow.test.mjs
- desktop/conversation-routing.mjs
- desktop/inquiry-input.mjs
- desktop/interaction-skills.mjs
- desktop/registration-ui.mjs
- desktop/screen-question-host.mjs
- desktop/server-task-command.mjs
- docs/DEVELOPMENT.md
- docs/REQUIREMENT_CHANGES.md
- skills/feiyue-interaction/latest.json
- skills/feiyue-interaction/source/routes.json
- skills/feiyue-interaction/versions/feiyue-interaction-v1-8/SKILL.md
- skills/feiyue-interaction/versions/feiyue-interaction-v1-8/routes.json
- skills/resource-registration/latest.json
- skills/resource-registration/source/SKILL.md
- skills/resource-registration/source/local-ai.json
- skills/resource-registration/versions/resource-registration-v1-0/SKILL.md
- skills/resource-registration/versions/resource-registration-v1-0/local-ai.json
- skills/server-pc-task/latest.json
- skills/server-pc-task/source/SKILL.md
- skills/server-pc-task/versions/server-pc-task-v1-5/SKILL.md
- tools/release-preview.mjs

用户已在审核资料完成后明确确认生产部署及七组历史能力补登。2026-11-20 JST。

### 实际发布与登记回执（2026-11-20 JST）

主站 myapp 于 17:51:55 发布 f092fdde-d279-4d00-b406-011c47ca79cc，subscriptions-api 于 17:52:21 发布 35604e0d-1ac5-4742-b8a2-692ddfd80652。两者均读回 100% 流量，分别 42 和 13 项绑定与上一版本逐项一致。桌宠本机目录重新构建，实际安装路径的专项确认到提交用例通过。用户按 Esc 停止了电脑操作，运行中桌宠是否已重新加载待确认。受控应用的线上观感待用户截图确认。
任务库备份 26638f0 独立远端恢复 16/16，业务 SQL 提交 425f071。生产仅增加 resources.create 和 pc.resources.create 两个模板。花园备份 78fceaa 独立远端恢复 117/117，精确 SQL 提交 c502840。两个库写入前重新导出比对、分别执行一次、写后全部表与预演逐表相符，完整性正常、外键违规 0。网页角色组件 #16 下新功能 #61「绯月（桌面精灵）」首次升级 0.0 → 1.0，发布 #50、明细 #120、修订 98 → 99。明细包含本次升级与七组既有桌宠能力。旧 #58 保留原历史。
部署代码与精确 SQL 已推送并通过 git ls-remote 回读：主站 c502840、API 11546e8、桌宠 a1bd956、资源来源 7ec0e72。桌宠位于原 codex/workspace-checkpoint-20261120 分支，其余位于 main。加密备份在独立 db-snapshots/production。完整机器回执在主站 database/changes/feiyue-resource-task-20261120/execution-receipt.json。

## 本机桌宠合并发布 · 特殊菜单、动作节点与已确认桌面功能（2026-11-20 JST）

**原始要求及验收。** 用户在实际菜单中未见「特殊菜单」，要求将开发后已确认的本机功能及节点一起安装，此后每次本地更新均应执行实际安装、受控重启与入口核实。验收包括实体菜单能展开「看绯月写日记」、空闲时忽略周期触发她的手记、七个情境动作资源可加载、既有资料及登录入口仍指向同一安装版，确认登记和任务回执保留。

**目标与基线。** Windows 本机，项目目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。桌面快捷方式、登录启动项与 Electron 主进程命令行均已比对。实际文件基线为 39fd098e40ebf7c2c82dd5a6f9944ae98055566e；开发来源 G:/selftool/WebCharacter/personal-digital-companion，开发 HEAD 263ede0 加工作区改动，按文件内容逐项比较。发布前比对基线、候选和安装后的 SHA-256。与基线比较时保留以往手记上线的发布历史。REQUIREMENT_CHANGES.md 和 FEIYUE_PERSONALITY_MEMORY.md 位于 docs 下。

**行为与范围。**

- 菜单原无手动写作，新增托盘和角色右键「特殊菜单 → 看绯月写日记」。复用她的日记、草稿和回执；忙碌提示、重复点击合并、隐藏时显示。角色播放器纳入启动挥手、退出鞠躬、提醒举铃、写作沉思、晚间学习夸奖、聊天登记、第二个特殊待机。新增节点与强制退场回执，在角色资源库可预览。素材共七个，见 assets/desktop-media/actions 与 RESOURCE_MANIFEST.json。
- 本地对话依 GPU 负载和纠正语境选择模型、总时限 30 秒；写手记仍使用既有 4B 路径。聊天与服务器任务支持东京相对日期；提醒优先确认，独立登记窗支持统一填写、单条覆盖和最多三图。按现有技能发布记录更新 evidence-reading 1.2 和 record-submission 1.3。未确认的批量登记独立 HTML 原型未列入安装。
- 连接菜单增加 AI 轮询测试、当前模型标识与脱敏拒绝摘要。旧云端接口保留错误提示。配套登记计划、图片映射、任务模板及晚间检查的本地源码用于隔离 Worker 回归。服务端供应商策略、网页、生产 SQL、Cloudflare 部署均不在本机更新范围。实际线上多图写入、AI 探针及晚间双完成回执未实测。自动晚间夸奖要求服务器返回 dailyStudyComplete。
- 新增实际安装目录核对规则至 AGENTS.md、开发纪要。历史运行入口、现有资源登记和已发布的任务链权限沿用安装基线。资料、模型、凭据和快捷方式均无需复制。

**代码、测试和文档清单。** `desktop/menu-layout.json`、`desktop/shell.mjs`、`desktop/configured-renderer.mjs`、`desktop/preload.cjs`、`desktop/settings-store.mjs`、`desktop/reminder-checks.mjs`、`tools/test-desktop-shell.mjs`、`tools/test-context-actions-electron.mjs`、`tools/build-desktop.mjs`、`AGENTS.md`、`desktop/screen-question-host.mjs`、`desktop/README.md`、`docs/DEVELOPMENT.md`、`docs/FEIYUE_PERSONALITY_MEMORY.md`、`agent/host/refusal-response.mjs`、`agent/tests/balanced-local-model.test.mjs`、`agent/tests/calendar-date.test.mjs`、`desktop/balanced-local-model.mjs`、`desktop/calendar-date.mjs`、`desktop/chat-budget.mjs`、`agent/tests/registration-flow.test.mjs`、`desktop/inquiry-input.mjs`、`desktop/local-model-process.mjs`、`desktop/question-attachment.mjs`、`desktop/registration-flow.mjs`、`desktop/registration-review-host.mjs`、`desktop/registration-review-ui.mjs`、`desktop/registration-review.html`、`desktop/registration.css`、`desktop/reminder-command.mjs`、`desktop/screen-question-client.mjs`、`desktop/server-registration-plan.mjs`、`desktop/server-task-command.mjs`、`desktop/task-lifecycle.mjs`、`desktop/task-traffic-log.mjs`、`tools/test-memory-electron.mjs`、`tools/test-panel-titlebar-electron.mjs`、`tools/test-reminder-checks.mjs`、`tools/test-screen-question-electron.mjs`、`docs/REQUIREMENT_CHANGES.md`、`agent/assistant/registration-plan.mjs`、`agent/host/main-site-task-adapter.mjs`、`agent/host/reminder-review.mjs`、`agent/seeds/tasklist-registration.sql`、`agent/tests/reminder-review-history.test.mjs`、`desktop/conversation-ui.mjs`、`agent/tests/desktop-quit.test.mjs`。另包含上述技能 source、latest 和新版本快照，assets/desktop-media/RESOURCE_MANIFEST.json 与七个 WebM。output/desktop-bundle 中的对应页面、模块和 WebM 为可重建安装文件。目录级差异可复核本次提交与基线的 git diff --stat 和 git diff --name-status。

**数据与配置。** 生产数据库迁移、回填、线上配置变动均无；本机复用原 profile 和 SQLite。晚间动作沿用本机检查状态按东京日期去重。现有设置和历史技能版本保留。独立测试均使用临时 profile、合成资料和隔离数据库。安装不会实际发起写日记或业务登记。

**实际验证。** node tools/build-desktop.mjs、node tools/test-desktop-shell.mjs、node tools/test-pc-settings.mjs 通过；COMPANION_HU_SHI_MAIN_SOURCE 指向主站源后运行 node --test agent/tests/*.test.mjs tools/test-reminder-checks.mjs，251/251。隔离 Electron 运行 tools/test-panel-titlebar-electron.mjs、tools/test-context-actions-electron.mjs，通过标题栏、登记动作、两种随机待机、写作循环及完整退出。全量回归时给退出模拟器补齐显示器和退场回执；气泡端到端检查发现已处理状态被空列表刷新覆盖，已针对反馈保留处理回执，最终复跑结果另记。未用用户实际资料触发模型或测试线上写入。

**风险和恢复。** 旧主进程不认识新增菜单动作，需受控重启。安装按清单核对旧摘要、先备份再原子替换单文件；中断或不匹配停止，异常回退到更新前文件，按同一入口重启。安装基线可重建源和构建包；保留后续业务产生的资料和用户配置。回退前核对无在途任务。

**安装与后验。** 将本次本机文件装入上述目录，复读摘要，使用右键「设置与维护 → 重启绯月」等待任务落盘并重启。核实新进程 PID、启动时间和目标，检查实际菜单与节点。完成后补记版本、时间、结果与 Git 状态。

**授权及审核。** 用户要求仅本机更新并明确不作花园登记，随后扩大到已确认的本机功能及节点。发布范围与检测已整理；最终安装及进程核对待执行。第三方独立审核未执行。



## Windows 桌宠重新置顶、奶油联想云与本机任务补评（2026-11-20 JST）

用户要求再次显示时持续置顶，闲置转入自主工作时头顶出现卡通奶油云，展示工作与进度；特殊菜单立即遍历本机归档，只补缺失执行评价。用户确认暖白底深色字、计数或实际阶段、结束或中断收起，以及本次不登记花园。验收包括托盘反复显隐、云朵不挡角色操作、已评条目重复执行时不改写。

目标是本机 Windows Electron。桌面快捷方式、登录启动命令和实际主进程均定位至 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。安装 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e 加现有本机文件，来源为 G:/selftool/WebCharacter/personal-digital-companion，开发 HEAD 263ede0 加工作区变动。逐文件 git diff --no-index 核对改动，在安装来源之上叠加以下清单生成隔离候选。准备时记录文件前后 SHA-256，安装前重读。如任一摘要改变则重新核对。

变更和审核重点：
- desktop/shell.mjs、desktop/task-lifecycle.mjs、desktop/personality-nags.mjs。旧版再次显示仅调用 showInactive；新版在其后设置 pop-up-menu 层级并保留非激活状态。轮询、自动领取、执行、写作与念叨向已有桌宠窗口发送阶段，结束时清理；检查手动操作与自动任务的区分。
- desktop/index.html、desktop/style.css、desktop/configured-renderer.mjs、desktop/preload.cjs。透明窗口内新增已选奶油云，仅在工作时显示。核对计数与未定进度、减少动态效果、显示回放、点击穿透、头部避让。
- desktop/menu-layout.json、desktop/personality-diary.mjs、desktop/memory-archive.mjs。在特殊菜单增加「补写本机任务执行评价」，按日期枚举全量本机归档，沿用原记录散列和逐条事务。普通对话不进入手动扫描，日常自动检查保留原日期范围。
- 隔离回归更新 tools/test-context-actions-electron.mjs、tools/test-desktop-shell.mjs、agent/tests/desktop-quit.test.mjs、agent/tests/pending-poller.test.mjs。docs/REQUIREMENT_CHANGES.md、docs/DEVELOPMENT.md 追加需求及开发记录。交互候选在开发树 prototype/thought-cloud.html。运行包 output/desktop-bundle 的 index.html、style.css、configured-renderer.mjs 同步构建。
- 数据迁移、生产 SQL、回填脚本、配置和凭据变更均无。手动补评由用户点击时按条写入已有本机评价库；安装及验证使用合成数据，不触发用户真实任务。Windows 本机更新，无云端部署。
- 实际检测：安装基线候选运行 node tools/build-desktop.mjs、node tools/test-desktop-shell.mjs，通过。设置 COMPANION_HU_SHI_MAIN_SOURCE=G:/cloudflare/myapp 后运行 node --test agent/tests/*.test.mjs tools/test-reminder-checks.mjs，251/251。开发树 Electron tools/test-context-actions-electron.mjs 与 tools/test-panel-titlebar-electron.mjs 通过。独立 Win32 检查首次显示及两次外部取消置顶后重新显示，三次均有 WS_EX_TOPMOST，未取得焦点。开发树另有未纳入候选的供应商契约测试差异，全量 251/252；相同契约在安装基线与最终候选均通过。
- 风险与恢复：主进程和 preload 需要重启。写入前备份清单中的原文件并核对摘要，若失败按清单恢复，保留用户资料与安装后的业务数据。控制重启走「设置与维护 → 重启绯月」，等待在途任务；后验核对应用路径、新进程、快捷方式及登录项、实际窗口置顶标记与特殊菜单。真实任务的联想云观感待用户在使用中确认。
- 用户已确认范围、视觉及免花园登记；本节为安装前审核材料。第三方审核未执行。安装、实际重启、发布后核验与 Git 同步状态待补记。


### 本次本机候选增补 · 手动「看绯月写日记」反馈修复

需求是菜单立即启动她自己的日记流程，用户反馈点击无效。本机只读核对得到 23:52:02 JST 的日记完成标记、8 篇本地缓存与 0 条待传草稿。这些数值不能确定某次点击新增了几段。旧安装版未展示成功回执，上一候选还过滤了手动写作进度。
- 在上一节相同的本机安装基线及范围上重新比较 desktop/shell.mjs、desktop/personality-diary.mjs、tools/test-desktop-shell.mjs、agent/tests/personality-memory.test.mjs、docs/DEVELOPMENT.md。修复点击即时显示阶段、同步完成段数、无需新增及暂停反馈。仍按原有互斥和去重约束；手动调用绕过定时周期。
- 验收用隔离资料点击真实菜单回调，核对写作启动、重复点击不重入、七日进度、离线草稿保留。模拟云端确认已同步段数，再次运行确认没有新内容。安装基线加本次候选运行 node tools/test-desktop-shell.mjs、设置 COMPANION_HU_SHI_MAIN_SOURCE 后运行 node --test agent/tests/*.test.mjs tools/test-reminder-checks.mjs（251/251），Electron tools/test-panel-titlebar-electron.mjs 通过。
- 数据库结构、业务回填、云端配置、迁移及生产部署变动均无。正式安装及真实菜单写作体验待核对。沿用上节逐文件 SHA-256、备份、受控重启和回退步骤。本节为安装前记录，待确认更新范围。第三方独立审核未执行；Git 提交及推送未执行。


## 2026-11-21 JST · 任务素材清洗为空导致漏写手记（本机修复候选）

需求与验收：有实际任务及对话时可补写事实，已存在的行动评价继续使用；界面说明已有数量和本轮上传结果。成功回执后标记覆盖，同批重试保持幂等。独立评价依需求只存本机，相关评价随日记段落提交。

目标为 Windows 正式桌宠。来源为 WebCharacter 开发树，逐文件与已安装版本比较，安装基线为 39fd098 加已安装补丁。下方 SHA-256 为实际核对时的安装文件和本次候选。其余功能沿用现有版本。

- desktop/personality-diary.mjs，安装基线 f4de04fa56b6b0b04265be9aac98853a0c6650bc40fbd2db8d127a3d7d049b7f，候选 c255f0b58471a365b766b8556099c0b0ce0c45567555eabc4cb6424762ed76eb。
- agent/tests/personality-memory.test.mjs，安装基线 941364320380899f197148233c5c4fc81ba644c9dbc2909d13ce97a7dfa92e0a，候选 139812480df80abb83d7fda877e3ce2350a49b56ad1759325ede94e215f58056。

桌面模块修正新、旧清洗空值的处理与菜单回执，测试覆盖已有评价、同一任务多次有效结果、重复回执、双方对话、服务端确认与连续运行去重。开发树 docs/DEVELOPMENT.md 补记问题。生产数据库迁移、配置、Cloudflare 发布均无。下一次写日记按既有 7 天范围从本机归档追加，保留旧段落及评价。潜在影响为补写首次需额外推理时间及篇幅。

已运行 node --test agent/tests/personality-memory.test.mjs（14/14）及 node tools/test-desktop-shell.mjs（通过）。真实新段落补传未执行，第三方独立审核未执行。本次安装及花园登记意愿待确认。获准后核对最新安装文件摘要、备份旧文件、按清单替换、受控重启桌宠。检查下一次写作的待传数、覆盖记录与服务端批次，只用聚合信息；用户线上效果待截图。异常时仅恢复本次安装文件，不覆盖用户资料或删除已入册历史。


## 本机自动领取任务完成汇报（2026-11-21 JST）

原始反馈为自动领取任务（例如仅生图）完成后无人明确汇报。验收为自动领取完成时用户看到明确结果，已归档生图能从回执查看，回传未取得确认时显示真实状态。复用桌宠消息框，用户关闭或查看图片不会阻塞任务轮询。既有任务不会被再次执行或补发历史通知。

目标为本机 Windows 安装树 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。已核对主进程、登录启动和桌面快捷方式。以安装 Git 39fd098 加本机现状为基线，来源为 G:/selftool/WebCharacter 开发树 263ede0 加清单内工作区变化，按 git diff --no-index 逐文件复核和 SHA-256 对比；在安装基线中仅叠加此次清单构建候选。
- desktop/task-lifecycle.mjs 在自动领取执行路径报告完成；原流程仅收起进度和处理最终失败。汇报区分上传确认与本机已有完成记录但回传异常，已跳过或归档的旧轮不报成功。
- desktop/shell.mjs、desktop/screen-question-host.mjs 复用图像记录中的本机成图打开方式。第三方重点核对按钮使用本地作业编号、图像归档完成、失败与未确认状态边界。
- agent/tests/server-image-task.test.mjs、agent/tests/pending-poller.test.mjs 验证自动任务、隔离图片归档与查看、成功/断线、重复轮询；docs/DEVELOPMENT.md 追加开发与部署准备纪要。
- 数据库迁移、生产回填、配置、权限、云端部署均无。生产生图及真实业务写入未执行。线上第三方独立审核未执行。
- 安装候选实测 node tools/build-desktop.mjs、node tools/test-desktop-shell.mjs 通过；设置 COMPANION_HU_SHI_MAIN_SOURCE=G:/cloudflare/myapp 后运行 node --test agent/tests/*.test.mjs tools/test-reminder-checks.mjs，253/253 通过。隔离 Electron 运行 tools/test-panel-titlebar-electron.mjs 通过。现有真实归档 PNG 仅核对文件存在、签名与尺寸；新版弹窗在用户实际自动任务中的体验待确认。
- 安装前核对清单逐文件旧摘要，保留更新前副本，安装后重读并核对候选摘要，由应用自己的重启流程等待在途工作。随后核实新进程与安装入口。恢复时按清单还原文件并受控重启，保留运行资料。发布范围、花园登记及安装待本次确认，Git 提交和推送未执行。


## 2026-11-21 JST · 绯月手记列表空白、上传结果读回核验（发布候选）

用户看到主站日记列表、页码和日历均空白。验收要求为浏览器实际显示列表、点开正确篇次后正文及私语可见；桌宠仅在独立读回同日同篇的已写段落后清理草稿。线上截图已确认旧版问题。用户尚未确认本次发布及花园登记；第三方审核未执行。

主站目标为 myapp，候选位于 work/feiyue-handbook-release/main/myapp。基线为 Git 5fbefdaa2c6d28d181d455eac70bd9f57511205c，线上 Worker 为 56eb91b6-cd19-4442-a593-f79eafe18644。对比 src/features/companion/vendor/memory-reader.mjs 和 memory-page.mjs 与该提交，并核对它们分别等于来源 WebCharacter/personal-digital-companion/agent/host 下的同名文件。旧版序列化打包后的函数，浏览器未定义 __name，列表请求数为零。新版直接交付独立模块文本。来源工具 tools/personality-memory-preview.mjs 按生产保留函数名设置打包，tools/test-personality-reader-electron.mjs 在两种窗口大小真实点开日记，断言正文和私语。

Windows 目标为 .release-feiyue-handbook-desktop-20261120/personal-digital-companion，包含上次尚待安装的空清洗缓存修复，并加强桌宠桌面模块 desktop/personality-diary.mjs 的成功判定。提交后重新 GET 当天回执所指篇号，核对日、篇和完整段落；读回失败或缺段保留草稿及未覆盖状态，仍用原批次重试。清洗/补评保留本机状态，上传仍走已部署 API。覆盖 agent/tests/personality-memory.test.mjs 中旧空缓存、多次执行、相同提交回执但正文缺失等用例。

验证：旧主站执行 wrangler deploy --dry-run --outdir 后在独立脚本环境复现 ReferenceError: __name is not defined，首次列表请求未发出。新版同命令生成的读者脚本与浏览器验收脚本逐字一致。子项目 node tools/personality-memory-preview.mjs --visual 通过桌面、手机端列表和正文/私语及回链；发布工作树的 node tools/test-handbook-release.mjs 通过双 Worker 鉴权读路由；主站 npm.cmd test 843/843。桌宠 node --test agent/tests/personality-memory.test.mjs 15/15、node tools/test-desktop-shell.mjs 通过。线上页面新版及真实漏项补传尚未验证。

无业务数据库迁移、配置变更、历史正文改写或 API Worker 发布。正常使用时通过旧批次幂等追加漏项。风险为新旧浏览器缓存、网络读回短时不可用及本机历史首次补写耗时。恢复方式为恢复上述主站已发布版本及本机更新前文件，保留真实资料与重传草稿。获准后按已核对主站基线带 --keep-vars 发布并检查流量、绑定；桌宠先备份、核对摘要、更新文件并受控重启。生产页面由用户登录验收，并比对实际新增正文和来源，不将回包或行数代替页面验收。根据本次花园意愿处理登记并补记实际版本及 Git 同步。

本地隔离 Worker 可在来源桌宠目录设置 FEIYUE_MAIN_DIR 指向上述主站候选后运行 node tools/personality-memory-preview.mjs --serve，仅使用本机示例数据和隔离 D1，端口 8796。收到启动指令后可启动本地交互验收。

desktop/personality-diary.mjs 本机基线 f4de04fa56b6b0b04265be9aac98853a0c6650bc40fbd2db8d127a3d7d049b7f，本次候选 ead67ba129475358e31b8fcf578c132748c00c6d5acf1f5b80a6ba2648c673b6。

agent/tests/personality-memory.test.mjs 本机基线 941364320380899f197148233c5c4fc81ba644c9dbc2909d13ce97a7dfa92e0a，本次候选 351c037aa14177818d2ada5d29b9e58bcb50128245b279ed834926466b6d82bf。


2026-11-21 00:14:06 JST 本机发布完成。按用户明确指令安装自动任务汇报，六项文件摘要全部匹配。备份目录为开发树 personal-digital-companion/output/automatic-report-twnv0i81/preinstall-6dmi0lur。核对三条任务均完成且无待处理图像作业后，通过 Windows 正常关闭主窗口，等待应用完成退出处理，再按原参数启动。原 PID 14728 退出，00:13:46 JST 新主进程 PID 8908 加载正式安装目录，主窗口响应正常，桌面快捷方式与登录入口均匹配。安装后从正式目录运行 node --test agent/tests/server-image-task.test.mjs agent/tests/pending-poller.test.mjs，14/14 通过；真实新任务的弹窗待自然触发。本次仅本机更新，花园未登记，未提交或推送 Git。

用户确认更新线上旧版，并确认登记到项目 #16、功能 #61。成功时从 3.0 升至 4.0，新增已完成改善「绯月手记展示与任务补写核验」及一条发布明细，附记已安装的手动写日记和补评、联想云及自动任务汇报。失败时仅追加 #122 的实际失败情况。原改善 #62、种子均无变更。手记修复涉及主站 myapp 与本机桌宠。按 2026-11-21 修订的长期规则，花园登记免除整库快照、快照推送和远端恢复验证。仅核对目标数据，提交精确 SQL 后一次登记，并读回核验。

## 2026-11-21 JST · 本机花园 API 开发交付，待组装正式安装候选

本条记录开发结果。本次授权范围为开发，实际安装版的发布审核、部署确认及登记意愿尚待当次发布。开发仓库 HEAD 为 263ede038e4d，工作区另有既有修改。组装候选时须以快捷方式、启动项和进程共同指向的实际安装目录逐文件比较。

- 新增 desktop/garden-registration.mjs、garden-backend.mjs、local-task-pool.mjs、local-rest.mjs 与 tools/prepare-garden-registration.mjs。变更桌宠壳、任务生命周期、任务面板显示及其测试。准确清单由调用方先展示，确认后通过本机 REST 交付，先落盘再逐步执行，最终复核后保留一条任务及手记素材。旧任务库和云端接口继续使用现有格式。
- 本机资料目录将新增 local-batches.sqlite 和 local-api.token。生产数据库结构迁移、业务数据回填均无。本次开发仅操作隔离资料，未进行实际花园登记。七项专测、桌宠壳及七面板通过；启用主站源码的全量回归 261/262，既有 DeepSeek 兼容性失败见开发纪要。
- 实际安装时保留资料及队列，备份候选覆盖文件，准备实际待发布根目录的当次审核，取得本次授权后安装并受控重启。验证真实实例的说明、身份、端口和菜单，再按用户明确确认的清单给重启后的绯月提交一次。发布后补记实际版本、安装路径、重启结果、用户确认、批次编号、最终回读、全局条款切换及 Git 状态。若端口冲突或授权不可用，保留批次和用户资料；回退应用时保留数据库、令牌及 Git 登记包。
- 实际安装及第三方审核均待办；全局说明写入被自动审批暂缓至正式安装验收后。完整全局条款和恢复方式在 docs/LOCAL_GARDEN_API.md 。

2026-11-21 JST 开发候选四轮自测补记：修正已确认文本的 Windows 换行、基线读取中受控暂停、丢回执后新修订的确认续办。11 项专项、隔离桌宠壳和隐藏 Electron 七面板通过；全量 273/274，已有 DeepSeek 截断响应断言失败。详细场景与发布边界见 docs/DEVELOPMENT.md 的「绯月本机花园 API 四轮自测与合规检查」。实际安装版尚待发布验收。

### 本机花园 REST API v2 实际安装与验收

2026-11-21 02:12:37 JST，按用户本次“安装并重启，验收后给我看登记清单”完成 Windows 本机花园 REST API v2 更新。实际安装基线 Git 39fd098e40eb（独立工作树并含此前本机改动）；16 个审核文件全部核对 SHA-256，9 个原文件已备份至 G:/selftool/WebCharacter/personal-digital-companion/output/garden-local-install-1r6alefu/before 。旧进程 22068 正常退出；新进程 19548 使用原安装目录和资料目录，响应正常。127.0.0.1:8765/infoguide 返回 v2、6 条路由；未带令牌查询返回 401，认证只读列表成功且为空。测试候选的 11 项专项、桌宠壳及 Electron 七面板通过。正式环境只读验收，真实写入及用户界面目视反馈待后续。已同步 Codex/Claude 全局花园入口。

调用方完成 db:sync-schema（新增对象 0），核对花园修订 101，归属项目 #16 / 功能 #61。待确认清单 G:/selftool/WebCharacter/personal-digital-companion/output/garden-local-install-1r6alefu/reviewed-plan/registration.json ，摘要 74657155f82c5c6fdb9b8e03cae0af236f0c3fa16b6974637bb11592fe6cfe30，拟新增改善 #63、部署 #53 和明细 #123。预留批次 feiyue-local-garden-api-20261121。登记前值均为空；先建已完成改善，部署明细由现行模型算出 3.1 → 4.1。暂无入队或最终回执，待用户确认完整清单后再提交准确 SQL 至 Git、经本机 API 入队及核验。当前本次本机安装未提交或推送 Git；没有发布云端代码。

### 2026-11-21 JST · 花园 REST v3 正式安装、两轮复测与登记草案

按用户“安装并重启 v3，验收后给我看登记清单”执行。已复核候选清单全部 9 项 SHA-256。第一轮在候选目录运行 node --test agent/tests/garden-first-use.test.mjs，1/1 通过；第二轮 node --test agent/tests/local-rest-garden.test.mjs，11/11 通过，并执行 node tools/test-desktop-shell.mjs --garden-api，桌宠工作进度、完成汇报及单次归档通过。实际日志见 G:/selftool/WebCharacter/personal-digital-companion/output/garden-first-use-v3-6fe00aba 的 recheck-first-call.log、recheck-api.log、recheck-shell.log。

版本 v2 的本机队列为空。备份既有清单文件至同目录 pre-v3-backup，经正常关闭请求等待 PID 19548 退场退出后按清单安装。正式 v3 新 PID 27900，监听于 02:43:13 JST 启动，02:43:38 JST 验收完成。九项安装文件摘要匹配，正式应用目录与原资料目录、桌面快捷方式和登录项均已核对。根路径与 /infoguide 返回相同的 v3 说明及七条路由，实际制单工具和主项目路径正确；无令牌列表查询 401，有令牌只读查询 200。验收文件为同目录 v3-acceptance.json。两份纪要的本次安装后追加另行留痕。部署范围为本机 Windows，云端代码、生产数据迁移及配置变更均无。

按正式指引在主项目执行 npm.cmd run db:sync-schema，新增结构对象 0。用正式安装版只读 inspect 和 prepare 按花园修订 101 核对项目 #16、功能 #61，并准备 v3 草案 feiyue-garden-first-use-v3-20261121，完整文件在同目录 v3-reviewed-plan/registration.json。拟新增改善 #63、成功部署 #53 和明细 #123；当前功能 3.0，先确认改善再登记部署，明细版本为 3.1 → 4.1。确认摘要 a6525b674b77f1c2d4a523f2ff06d42d670da8de5e392de9fa619af1beaf0266。原 v2 草案尚未执行，两份草案用到相同预计编号，先登记任一份后须重生成并重新确认另一份。正式实例 GET 本批编号返回 404，尚未入队、无最终回读回执，待用户确认这份具体清单。安装文件及草案本轮未提交或推送 Git；准确登记包仅在具体清单确认并复核基线后提交。

### Git 子目录读取修正实际安装、首批入队与暂停

用户明确开始安装，只执行原四步，路径修正不另登记。2026-11-21 JST 从原 PID 7016 正常退出并启动 PID 4548，两个清单文件 SHA-256 符合审核，旧文件备份在 G:\selftool\WebCharacter\personal-digital-companion\output\garden-git-read-bb6cb91e\backup-cb767f2a。桌面快捷方式、登录项、8765 监听、原资料目录、v3 七路由、未鉴权 401 及正式安装代码读取 Git 的五个文件均已核对。原批次 feiyue-local-garden-v2-v3-20261121 的准确清单及四份 SQL 已在主仓库提交 9717e13f774f7266c13aec1f8e0dbe15c150c5e7，独立远端分支 codex/feiyue-local-garden-v2-v3-20261121 已核实同 SHA。本机补丁代码本轮未提交或推送。

提交前结构同步新增 0 对象，修订 101、六个前值及归属匹配。API 接受一次，HTTP 202；批次持久化后在第一步 checking 暂停，0/4，尚未发出花园写入。初次回执在 G:/selftool/WebCharacter/personal-digital-companion/output/garden-git-read-bb6cb91e/enqueue.json，暂停回执在 G:/selftool/WebCharacter/personal-digital-companion/output/garden-git-read-bb6cb91e/batch-receipt.json。使用正式 Electron 对比系统 Node 定位到 Wrangler 命令解析，须按原编号续办，保留这一条任务记录。

### 2026-11-21 JST · Wrangler 运行时修正与原批次最终回执

用户许可安装并续办，本修正不另登记。单文件备份 G:\selftool\WebCharacter\personal-digital-companion\output\garden-wrangler-node-b173a2a3\garden-backend-before-daa2f83a.mjs，原进程 4548 正常退出，新进程 2448 沿用原目录启动，安装摘要匹配，原暂停批次仍可读取。按原编号和摘要续办成功进入 applying。随后发现 Wrangler 文件导入返回成功但同时在 stdout 输出进度，旧解析器在每步把成功误判为暂停。每次只读确认对应数据库终值、归属及预期修订后，按原编号恢复，保留前步回执。四步分别在花园修订 102、103、104、105 核对成功。

2026-11-21 03:09:59 JST，feiyue-local-garden-v2-v3-20261121 整批完成。已单独核实六个线上终值、本机一条复盘、一条手记素材、临时 payload 已清理。最终回执 G:/selftool/WebCharacter/personal-digital-companion/output/garden-wrangler-node-b173a2a3/batch-receipt.json；独立核对 G:/selftool/WebCharacter/personal-digital-companion/output/garden-wrangler-node-b173a2a3/verification.json。改善 #63、#64；部署 #53、#54；明细 #123、#124。登记包 Git 提交 9717e13f774f7266c13aec1f8e0dbe15c150c5e7，对应独立远端分支已核对同 SHA。Windows 实际收到几次可见通知由系统通知设置决定；应用层多次发出暂停提示的原因已复现。两个本机修正均按用户决定不另外登记，运行时修正源码尚未提交或推送。

### 2026-11-21 JST · 成功回执解析修正实际安装验收

依照用户“安装并重启，本修正不另登记”，已核对并备份两个审核文件至 G:\selftool\WebCharacter\personal-digital-companion\output\garden-import-receipt-2e4493ea\backup-6ee3456b，PID 2448 经正常退出后由新 PID 7612 沿用正式应用和资料目录运行。2026-11-21 03:14:03 JST，安装摘要、8765 端口、v3 七条路由、鉴权、桌面快捷方式和登录项通过。真实 Electron 与 Wrangler 使用回环模拟服务，实际加载正式安装目录模块并成功解析夹带上传进度的导入回执。隔离回归 13/13，其中四步正常执行只产生一次完成通知，异常回执仍暂停。日志在 G:/selftool/WebCharacter/personal-digital-companion/output/garden-import-receipt-2e4493ea/regression.log 和 installed-probe.log。验收未重放生产登记，原四步批次在新进程仍为 done，修订回执依次为 102、103、104、105。其六项终值、一条复盘及一条手记素材已独立核验。原登记包 Git 提交 9717e13f774f7266c13aec1f8e0dbe15c150c5e7；本机成功回执修正源码本次未提交或推送，未另作花园登记，无云端应用部署。

### 2026-11-21 JST · 任务复盘倒排与详情评价正式安装验收

用户明确“安装并重启，本次不登记花园”。六个审核文件均以旧值核对并备份至 G:\selftool\WebCharacter\personal-digital-companion\output\review-order-69x6zdpc\backup-316db6e4，正常退出进程 25316，以原目录和资料启动新进程 33608。2026-11-21 03:59:08 JST 核实监听进程、桌面快捷方式、登录启动项及所有安装文件摘要。随后直接在正式安装目录用临时资料运行 Electron tools/test-memory-electron.mjs --task-reports，通过倒排、同一毫秒事件顺序、详情入口、顶部多条评价、早期素材摘要匹配、空评价隐藏、图像报告及返回。日志 G:/selftool/WebCharacter/personal-digital-companion/output/review-order-69x6zdpc/installed-ui.log。用户实际业务资料未用作测试。此次仅本机安装，按决定不生成花园批次，无云端部署；本次应用改动未提交或推送 Git。
## 2026-11-20 JST · 绯月任务管理桌宠候选

目标为 WebCharacter 桌宠本机源码及正式来源分支 `codex/workspace-checkpoint-20261120`。基线 `b27cf586b0c0f22532f3f242f02aee7504ade2c6`。在独立发布副本查看 `git diff b27cf58 -- personal-digital-companion` 与未跟踪路径。使用任务工作区开发提交 `e7ce9f6` 至 `c28b2b5`，加双页签、去重和原地展开补丁。主站和 API 候选审核记录在各发布根目录。

`desktop/task-inbox*`、`task-lifecycle.mjs`、`shell.mjs`、`menu-layout.json`、`source-updates.mjs` 及 `agent/execution/runner.mjs` 增加双页签、云端名称及单链按需展开，保留原接取、确认及重试。终端绑定使用 `agent/devices/identity.mjs`，读取本地绑定文件，沿用受控重启并留存旧绑定。网页及服务端来源为 `web/chains.*`、`web/icons/anim/feiyue.svg` 及 `agent` 内任务管理代码。现有任务库和本地资料无迁移，配置与凭据无调整。桌宠素材与本机资料不进入上传范围。

`node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs`、56 项任务专项测试、`tools/test-panel-titlebar-electron.mjs` 和隔离 `tools/test-terminal-restore-electron.mjs` 通过。双 Worker 与真实 Chrome 通过。现有运行中的桌宠需通过自己的受控重启才加载本机已同步的任务界面。线上页面由用户截图验证。用户要求发布，具体 Cloudflare 部署与花园清单待确认，第三方审核未执行。发布后只同步本次源码与验证文档并核对远端，不改其他工作区。

2026-11-20 JST，用户已确认本次具体花园清单，并明确批准按以上范围先发布 subscriptions-api、再发布 myapp。审批完成后继续按记录复核实际生产配置、流量及发布候选。
已核实配套 API 52764a67-521e-4a7a-850d-f915ef295da7 和主站 36ba580f-3427-488d-a628-dc58d3cb58e9 承载 100% 流量。桌宠源码与构建验收已完成，运行实例待本机从「设置与维护」重启加载。Git 同步回执另补。
本次发布源码提交 118c90e9dd1555a6ecc121da39d206fe134d07b1 已普通推送并由 git ls-remote 验证 origin/codex/workspace-checkpoint-20261120。本条为发布后 Git 回执。


## 2026-11-20 JST · 绯月手记生产发布候选

本节为本次待发布记录。下列验证结果来自三个最新发布基线的独立工作树。旧发布的批准与成功回执保留其原适用范围。

### 原始需求与验收

绯月以妻子兼助理的身份，在空闲时用本机 Qwen3.5 4B 记录双方对话、任务、天气和评价。每天两次，七天内补漏，优先昨日，单篇最多 5000 字，按事实追加，旧正文保留。当天成功查阅且没有素材时生成“无所事事的一天”。检索只查索引字段，打开才读正文。悬念的已问与已解分别保存。近两个东京自然日的消费与悬念共用两小时的一个名额，已问对象排除，超时继续，主动结束保留原句。网页只读并可从念叨返回具体消费或悬念。验收含重传去重、来源读取失败、改期账目回链、两个主题与移动端。

### 目标、来源与对照

生产主站 myapp 基线 b8ca7ab，API Worker subscriptions-api 基线 17e6f6e，Windows 桌宠来源分支 codex/workspace-checkpoint-20261120 基线 9b1ddae。需求和业务实现来自 WebCharacter/personal-digital-companion，桌宠候选的 docs/FEIYUE_PERSONALITY_MEMORY.md 与 docs/reviews/FEIYUE_MEMORY_FOUR_ROUND_AUDIT_2026-11-20.md 可复查。用 git diff <本项目基线> -- <本项目目录> 比对已跟踪改动，提交前另查 git ls-files --others --exclude-standard。详细范围列在下方。现有任务管理及现有 PC 功能继续使用各自已发布基线。

### 数据、配置与影响

feiyue-companion（COMPANION_DB）新增 companion_diary、companion_nags，两个显式索引 companion_nag_time、companion_single_pending；无种子、无回填。首次启用后由桌宠正常轮询逐步写入。桌宠本机 profile 新建人格记忆 SQLite，保存工作状态、草稿和备份。主站用户自己的 diaries 表无迁移。stockanalysis 的本次写入范围仅为发布结果明确后的花园登记。沿用既有绑定、Access 和本机模型，无新增凭据、变量或外部供应商。单主人身份值在生产为 secret_text，控制面仅核对到配置存在及 COMPANION_ENABLED=true。若配置了多个主人，页面拒绝展示，线上效果待用户自行确认。

### 2026-11-20 JST　两轮自审与合规检查

本次复核起点为来源 `b008175`、主站 `50671ab`、API `d98f6bf`。沿用已确认的发布范围和数据库时序。以下结果对应本轮修正后的候选。第三方独立审核尚未进行。

**第一轮 · 任务与回执**　对照“服务器提交文字生图、PNG 存本地复盘、服务器收任务号与回执”，从桌面确认、领取、原文传递、ComfyUI、归档到 Worker 终态逐项核对。桌面原先已返回正确的五个字段，但服务端的通用结果校验允许多余内容。来源 `agent/tasks/actions.mjs` 对生图成功回执增加专用检查，仅允许与任务匹配的作业号、PNG 格式、正整数宽高和已归档标记；由既有执行记录校验保证各次尝试与最终回执一致。失败任务沿用原约定。来源 `agent/tests/task-lifecycle.test.mjs` 新增六类无效回执、数据库无变更、合法回执与重放的回归。来源通过后同步至 API 同名模块，两份内容哈希一致。通过实际桌面对话测试宿主、隔离 Worker/SQLite 与本机 ComfyUI，再次成功归档 512×512 PNG（451031 字节），终态 COMPLETED。作业号、格式、尺寸、归档标记以外的内容均未进入成功回执。服务端校验回执字段；本机文件存在性在桌面实际归档处验证。

**第二轮 · 恢复、登记与发布合规**　复查指定设备和任意电脑领取、前序成功门槛、同号重放、业务回执核对与旧记录。核对花园 `store.mjs` 的部署计数和版本算法。发现旧成功模板接受缺少 Worker 版本的说明和无效的时间。更新主站 `database/changes/feiyue-pc-tasks-20261120/02-garden-success.template.sql`，核对毫秒精度 UTC 时间、两个 Worker 版本的 UUID 形状以及说明中对应的名称与版本。真实版本须在发布后从控制面读取。可在候选集合目录运行 `python -B site/myapp/database/changes/feiyue-pc-tasks-20261120/test_release_sql.py source/personal-digital-companion`。两组隔离 SQL 用例通过，覆盖旧任务与旧链默认值、十个模板、修订冲突、回执不全、重复提交和旧明细 #111 原文保留。拒绝的花园写入前后全库转储相同。花园当次线上只读基线为修订 93，本次复核使用隔离数据；真正写入前须按前述流程重新比对。

**验证结果**　`COMPANION_HU_SHI_MAIN_SOURCE` 指向候选 myapp 后执行 `node --test agent/tests/*.test.mjs`，230/230。主站和 API 各自执行 `npm.cmd test`，分别为 837/837 和 33/33。双 Worker 私有 RPC、六笔业务回执及恢复、九节点串行链、八次提前领取拦截通过。两个 Worker 构建预演通过。13 份技能索引与来源内容摘要一致，先前记录的一次普通对话模型超时继续保留。发布差异已检查生产凭据常见格式、模型、本机配置、日志与生成图片；本轮新增测试仅用合成占位值。

**结论**　两处缺口均在本地修正并复验。现有花园清单仍为 #16/#58 成功后从 2.0 到 3.0，#43 原文保留。生产发布许可、写前备份及远端恢复验真、生产写入、最终 Git 推送和受控页面用户截图仍待后续阶段。自审期间未执行生产登记或部署。


### 2026-11-20 JST　追加两轮故障自测

本次以来源 `af6c50d`、主站 `ba18141`、API `c05c12a` 为起点，只增加回归用例和审核记录。Worker 运行代码和待执行生产 SQL 与这三个基线一致。

1. 生图任务回执断线。通过桌面服务器任务入口创建 all 生图任务，在隔离 Worker 前后分别模拟结果未送达和已提交成功但响应丢失。使用同一 profile 重建桌面任务及图片模块，调用启动恢复两次。两种场景均只调用一次模拟生图，补传报文与原报文逐字节相同；服务器最终为 COMPLETED，执行记录一条，复盘能读回同一作业，归档 PNG 内容一致。本轮图像后端使用固定测试图片，上次真实 ComfyUI 的证据见上节。运行 `node --test agent/tests/server-image-task.test.mjs`，3/3。含主站契约的来源全量 232/232，零跳过。
2. 事务中途失败。使用隔离 SQLite 和 Miniflare D1 实际执行发布 SQL。在第十个 PC 模板插入时触发中止，确认同批新增字段、回执表、模板全部回滚。另在花园完成部署与明细插入并更新修订时触发中止，核对原部署、明细及修订均恢复。移除测试故障后两包重试均成功，PC 模板共十个，花园仅新增一条部署，修订 93 → 94，版本 2.0 → 3.0，#43/#111 历史完整。可复跑的 SQLite 用例位于 `myapp/database/changes/feiyue-pc-tasks-20261120/test_release_sql.py`，两组均通过；D1 使用本地内存绑定与单批事务，生产执行前仍须按实际执行方式及有效备份重新预演。

两轮未发现新的发布阻断项。此次没有操作生产数据库或发布 Worker。


### 2026-11-20 JST　生产发布与花园登记回执

用户批准部署并登记花园。以下为生产控制面、两库全量后检和 Git 远端读回的实际结果。

- 2026-11-20 14:44:22 JST，myapp 版本 `4a258f53-a6af-4cd0-bafc-3852b255fdb9`，部署 `4a75877e-753b-42e6-b4c8-f62df02fc46d`，流量 100%，42 个绑定逐项匹配发布前配置。
- 2026-11-20 14:44:59 JST，subscriptions-api 版本 `20b295f1-5d27-4985-a663-9ee5cd4a3a3b`，部署 `41e56562-3b7c-4bf1-85ac-6b9fa404b67c`，流量 100%，13 个绑定逐项匹配发布前配置。
- feiyue-companion 事前加密备份 `c64a0c68dc3ecf0f9e1420071321dbcfdb78b62a`，从指定远端恢复 15/15 张表。业务 SQL 提交 `cd3deb9`；以提交中的精确字节预演并比对写前新鲜度，单次迁移及十模板写入成功，全部 16 张表与预演匹配，完整性、外键通过。
- stockanalysis 事前加密备份 `6fdbb69bb574ed7516f70296a025510eb4c91e42`，远端恢复 117/117 张表。成功登记精确 SQL 提交 `a7b753016e119ac5784a1efe34d4acfb3645cb74`。写前复核通过后单次导入。花园 #16/#58 新增部署 #45、明细 #113，2.0 → 3.0，修订 93 → 94。旧 #43/#111 原文保留。后检 117 张表及完整性、外键与预演一致。
- 匿名主站任务链返回 HTTP 302、API 任务链返回 HTTP 403，验证了访问控制。受控页面实际交互待用户截图确认。本次未在生产创建生图样例，未重启用户桌宠。
- 发布代码及精确 SQL 已推送并读回核对三仓 main。来源 f9527e9，主站 a7b7530（Worker 源码 cf61773），API a4f3e0d。生产回执随本次后续记录提交保留。主站数据库变更包 `database/changes/feiyue-pc-tasks-20261120/` 含 SQL、执行清单及脱敏回执。

## 2026-11-21 JST · 手记质问按对象计时（本机发布前审核）

### 需求与验收

用户纠正「对同一个对象（不管具体是什么记录）5小时只能最多质问和检查一次，启动了就算检查过了。允许中断后继续查询，但是时长不能超过3分钟。3分钟到了就算是强制查询和质询阶段结束。」继续按用户指定的快速通道准备及提交对应代码。验收以单对象为单位，同一篇修改、无结果、出错或超时均沿用开始时的占用，其他未检查对象继续按正常轮询进入。查询和质询共用从首次启动起的连续三分钟，中断和重启不延长截止时间。到期取消进行中的查询与追问，保存已落盘回答并收起质询操作。已实际引用过的篇目继续沿用原有去重约定。

### 目标、基线与逐项范围

- 目标为 Windows 正式安装树 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，基线 Git `39fd098` 并含此前正式安装更新，以实际五个文件 SHA-256 为准。开发基线 `5b675b5`，来源为 WebCharacter 本子项目。对开发改动与安装原文件三方合并，核对候选与原文件差异。候选见 `output/diary-audit-object-20261121/`，比较 `baseline/desktop` 与 `candidate/desktop`，正式安装只取 `manifest.json` 中五个文件。
- `desktop/diary-audit.mjs` 在首次分析实际篇目时落盘开始时刻，按篇号判断五小时资格，保存已完成的推理阶段结果供同轮续查。截止时终止迟到查询与追问，关闭待续状态。保留正式安装基线现有的文字回答长度限制。
- `desktop/personality-diary.mjs` 复用本机资料库，自动建单行状态表，下发取消信号后阻止读取链继续或写入迟到结果。同步沿用正式版原接口。
- `desktop/personality-nags.mjs` 与 `desktop/shell.mjs` 将手记质问的中断重试接回既有轮询队列，重启时只续有剩余时间的轮次。正式版候选保留原有普通念叨接口。
- `desktop/screen-question-host.mjs` 收到截止信号后撤下质询操作并显示结束提示。开发树的 `desktop/poll-scheduler.mjs`、`desktop/poll-settings-ui.mjs` 及两份对应测试撤回前一候选的全局限制。正式版仍是原可配置轮询，安装清单不包含这两份运行文件。
- `agent/tests/diary-audit.test.mjs` 和需求、开发及审核文档随源码提交，仅用于验证及留痕。无其他来源项目。

### 数据、配置及兼容

本机 `personality-memory.sqlite` 自动创建 `diary_audit_state`，保存实际篇号开始时刻及当前轮次检查进度。无生产数据库迁移、历史回填、Worker 部署、配置或云端字段变更。现有手记、念叨、原有设置和资料目录沿用。旧待续质问首次恢复时按其已有创建时刻判定三分钟是否已满，超时写现有结束状态。首次上线之前的无结果检查历史无可靠对象时间，五小时记录从新版本开始。回退时退出旧进程并恢复五个原文件，保留已写手记、历史及新状态表。旧程序可忽略该表。如验证发现跨期恢复或迟到回写，保留日志和本机资料备份，核对轮次与按篇开始记录后决定补偿。

### 两轮自检

1. 开发树执行 `node --test agent/tests/diary-audit.test.mjs tools/test-poll-settings.mjs agent/tests/autonomous-idle.test.mjs agent/tests/personality-memory.test.mjs agent/tests/screen-question-host.test.mjs`，54/54 通过。对照用户最终决定核对同篇修改、其他篇可查、精确五小时边界、重启续查、三分钟硬结束、回答留存和原轮询设置。
2. 将基线、候选分别用 `node --test --test-name-pattern` 运行更新包内各自的 `agent/tests/diary-audit.test.mjs`。基线新增篇号回归 0/1，复现旧篇和新篇一起被重复送入比较。候选专项 7/7，覆盖断点续查、异篇、硬截止、已落盘回答和既有短文续答。依赖开发区当前支持质问的 Worker 作为隔离测试服务，正式安装目录携带的历史 Worker 文件不支持该接口，仅更换了测试夹具。使用 Electron 执行候选的 `test-expiry-electron.mjs`，实际隐藏气泡在截止信号后撤下质询按钮并显示结束提示。测试资料均为临时数据，未执行正式安装及真实模型计时验收。

### 发布与确认

用户已授权两轮自检、准备和本地提交对应代码。正式安装及花园登记意愿和具体清单待确认，第三方独立审核未执行。获准后核对当前实例、资料根、空闲状态和清单摘要，保留五个文件及本机资料的回退备份，在应用正常退出后安装，原入口启动。启动后核对新进程和五份摘要、本机 REST 就绪、轮询设定仍可编辑。用首次真实质问的本机日志和气泡确认五小时按对象与三分钟终止，追加正式版本、时间、验证和 Git 状态。用户同意的花园登记按真实结果另行执行。

### 2026-11-21 JST · 手记质问按对象计时安装验收

用户明确授权安装，并选择登记花园、先看具体清单。按源码本地提交 `39b54f9` 及五文件清单安装。旧进程 16092 正常退出，14:52:21 JST 从原桌面快捷方式启动新进程 13840，14:52:22 JST 核对完成。新进程使用同一应用目录、资料目录及登录入口，127.0.0.1:8765 的 `/infoguide` 返回 v4。五个文件的实际摘要与候选一致，本机 `diary_audit_state` 已创建，原有 10 个花园批次均保留。

安装后对五个正式文件执行 `node --check`，并以同一 Electron、实际安装版宿主与渲染资源、隔离资料执行 `test-installed-expiry.mjs` 和 `test-installed-poll-settings.mjs`。质询按钮到期撤下并显示结束提示，轮询间隔可编辑和保存。首次自然触发的实机质询待观察。原文件、原审核记录及一致性 SQLite 备份在 `output/diary-audit-object-20261121/install-backup-20261121-145211/`，结构化验收和两份 Electron 日志在同一更新包。无 Worker 部署和生产数据库迁移。

花园线上结构同步通过，读取基线修订 128，核实「网页角色组件」#16 及「绯月（桌面精灵）」#61。候选批次 `feiyue-diary-audit-object-20261121` 拟新增已修复缺陷 #27，版本 `15.3 → 15.4`。拟新增成功部署 #66 和明细 #137，版本 `15.4 → 16.1`，部署时间为 14:52:21 JST。清单在 `output/diary-audit-object-20261121/garden-draft/registration.json`，摘要 `9d4dc42c2f2134854fdc2608436859b4daf8308c979b9ca70d68d1f8b523fdf2`。待用户确认具体清单，SQL 草案留在调用方，尚未提交到主站 Git 或绯月 API，未写入生产花园。

### 2026-11-21 JST · 手记质问按对象计时花园登记完成

用户确认原清单并要求本地收尾。写前重新核对生产花园修订 128、功能版本 15.3、项目和功能归属及三个新增编号，均与确认时一致。主站先提交确认清单和两步精确 SQL `303be5c57d7dd18ddce83a94f7f121de695d6380`，再经正式绯月 v4 一次提交原批次。15:01:25 JST 返回 202，15:02:01 JST 批次完成，两步分别核对修订 129 和 130。15:04:54 JST 独立回读，逐字段核实 Bug #27 为已修复、部署 #66 和明细 #137 各一条，归属项目 #16 / 功能 #61，版本 `15.3 → 15.4 → 16.1`，同一发布标记只出现一次。结构指纹与写前一致。工作区 `output/diary-audit-object-20261121/garden-verified.json` 保存独立核对摘要。

另一次 TXT 附件更新随后沿用此次安装为基线。15:02:17 JST，新的正式进程 19436 从同一目录和资料目录启动。当前实际安装文件的隔离专项复测 4/4 通过，实际 Electron 的到期气泡和可编辑轮询设置均通过。该复测不向真实手记写入测试资料，首次真实自然质问待观察。

15:07:07 JST 已通过正式绯月标记回执已取回，并核实本批退出待回执清单。主站执行回执和数据库总账本地提交 `690405fd147253aca2a3bb301a5f4c05ae4b2e0c`。本次收尾提交留在本机 Git。

### 本次 Git 同步范围

GitHub 主线 `b3269f9` 已含 `ca0e94b` 的计时修复。归一化换行后，主线五个运行文件均与当前正式安装版一致。此合并补齐本次审核、验收回执和回归测试，测试使用仓库既有的隔离手记服务夹具。相关 Node 回归 33/33，桌面资源构建通过。

在 G:/selftool/WebCharacter/personal-digital-companion 中先将 PowerShell 的 FEIYUE_MAIN_DIR 环境变量设为 G:/selftool/WebCharacter/work/feiyue-seven-20261121/myapp，再运行 node tools/personality-memory-preview.mjs --serve。工具创建独立数据库和样例，端口 8796，入口 /companion/memory/。用户指定启动后再常驻，附图整链可在此次准备目录运行 node verify-cross.mjs。

正式切换需本次明确确认。先核对生产基线、变更包、备份与 SQL 的 Git 记录，再执行模板更新和回读。发布主站候选，保留既有变量，核验 100% 流量和绑定；再用 API 原发布脚本及原 WEBSITE_ORIGIN、ACCESS_AUD 发布并复核。最后核对 desktop-files.json 的旧摘要、备份清单文件，经桌宠正常退出或受控重启安装，复核新 PID、正式目录、资料目录、绑定和 API /infoguide。确认旧数据可读、无重复任务、首击复盘仍可见。线上 UI 由用户截图验证。收尾追加实际版本、JST 时间、备份与 Git 状态。若登记花园，按真实结果制单、另行核准编号和版本，先提交精确 SQL，再通过重启后的本机 API 一批登记并读回。当前无本次生产版本、无登记批次、无部署提交或推送。

### 七项候选最终 Windows 基线与回归（2026-11-21 JST）

封包期间，独立的复盘倒排与详情评价更新于 03:59:08 JST 安装，正式 PID 从 25316 变成 33608。本次最终基线采用该次安装后的文件。核对复盘更新的六文件清单后，用包含双方改动的子项目源码重做五处重叠文件，覆盖手记生成、质问宿主、详情窗口、界面源码与其打包副本。第六个文件是复盘测试，仅用于验收。两个发布范围的登记决定各自独立。

最终在同一候选树用临时资料运行 Electron 的 test-memory-electron.mjs --task-reports、test-screen-question-electron.mjs --diary-audit、test-panel-titlebar-electron.mjs 及 test-review-first-open-electron.mjs。复盘倒排和顶部评价、稍后续答及追问、七个面板、冷启动首次点击即显示复盘均通过。冷启动测试首次因精简候选缺少原有动画目录无法加载，随后在候选中引用安装版 assets，复测通过，动画未列入云端包。见准备目录下 rebased-*.log。已复核 desktop-files.json 的 35 个安装前与候选摘要、两端共 16 个候选文件及两个 Worker 包摘要，重跑 verify-cross.mjs 通过。以上均为发布前验证。
2026-11-21 JST 用户明确批准七项部署、正式桌宠安装及发布后通过绯月登记花园（含桌宠）。具体花园清单待确认。业务库快照 d4008cd 已从远端恢复通过 18/18，精确 SQL 889cba4 已执行并回读，records.create 一行新增可选 photos，最多三张。


### 2026-11-21 JST · 七项实际发布与绯月花园回执

用户明确批准本次生产发布、正式安装和花园登记，并在查看具体清单后确认了发布 #55、明细 #125 和版本 5.2 → 6.0。业务库 feiyue-companion 已按 SQL 提交 889cba4 更新 records.create 一行并独立回读。执行前整库密文已单独推送至 db-snapshots/production（d4008cd），远端重新克隆解密后通过 18/18 张表、完整性与外键检查。

主站 myapp 于 04:15:35 JST 切换 f610be27-3317-4638-9402-2e2d3263ddd6，100% 流量，42 个绑定一致。API subscriptions-api 于 04:16:22 切换 40242d1d-8094-4bee-a12f-135f0c29e8f6，100% 流量，14 个绑定一致。已发布 API 以 09c1caf 加生产 KV 为基线，单独保留精确发布分支 codex/feiyue-seven-production-20261121，API 的开发主分支继续保留原有小时骰源码。

Windows 旧 PID 33608 经原生窗口正常退出，安装前备份清单到准备目录 desktop-previous，安装后 04:18:04 JST 核验新 PID 23400、35 个文件、原资料目录、快捷方式、登录启动项和 /infoguide。使用临时资料从正式目录复验冷启动复盘和任务详情，候选气泡复测通过。保留桌宠本机动画文件。Access 线上页面效果待用户截图确认。

确认后的精确清单及 SQL 已提交 e27038c。重启后的绯月在 04:20:37 JST 接收唯一批次 feiyue-seven-20261121，04:23:58 核对步骤，04:24:03 回读结束，state=done、revision=106。花园将网页角色组件 #16 的绯月（桌面精灵）#61 从 5.2 升至 6.0，新增发布 #55 与明细 #125，收录七项桌宠及配套云端更新。机器回执位于主站 database/changes/feiyue-seven-20261121/release-receipt.json。
七项发布 Git 已普通推送并逐一回读相符。主站 main b1a2175，API 精确生产分支 codex/feiyue-seven-production-20261121 d8943ae，API main c3c170d，桌宠 codex/workspace-checkpoint-20261120 eff1759。此次同步附记只记录发布提交的远端核验结果。

### 此刻所想与长回复气泡 · 本地界面确认及安装基线核对（2026-11-21 JST）

2026-11-21 JST，用户在收到本地交互验收入口和实测结果后回复「可以」，本地界面方案已获认可。逐项手动操作结果未单独反馈。

开发与验收范围见 [此刻所想](docs/SCENE_CURIOSITY.md)。71 项相关回归、真实 Electron 窗口、本机识图及 ComfyUI 成图的验收结果沿用该记录。

本次只读核对正式安装实例，127.0.0.1:8765 监听 PID 与 infoguide 及安装命令行匹配。Windows 实例于 11:19:09 JST 启动。安装版已有本机模型路由，尚无开发版的 emotion-service、emotion-core、emotion-initiative、topic-memory 和 scene-curiosity 模块。候选依赖 emotion-service 的结构定义，桌宠接入使用当前情绪并修改主动决策的哲学偏好。独立发布须按安装版基线适配并复验；与完整人格更新合发须计入额外范围。

念叨同步涉及 informationManage/api-worker 的记忆接口，来源展示涉及 myapp 的手记阅读器。开发方案沿用既有表结构。最终候选、各目标差异、生产基线、恢复步骤与独立审核状态待正式发布审核时逐项核定。本条仅记录界面确认和范围核对，生产部署与本机安装许可待取得。

## 2026-11-21 JST · 菜单与弹窗统一整理（本机安装发布前审核）

### 原始要求与验收

用户要求整理桌宠菜单及其弹出窗口：风格统一、美观、查看方便、加载压力小；平时只看最新几条记录；节点动画设置窗口功能未定型，暂不改动。之后追加“其他界面呢”“菜单呢”“全部处理了再给我看”，并要求提交界面开发说明。用户已看过开发区预览（output/menu-qa/index.html），本次要求“准备安装审核”。

验收口径：
- 右键菜单（角色右键、托盘右键）以统一样式显示，原有动作、勾选和显示条件不变。
- 本地复盘、任务管理、今日任务、三地天气、轮询设定、随口登记、询问与确认、消息框、问绯月气泡共用一套令牌和组件，浅深色一致。
- 记录由新到旧并分页：对话、任务复盘每页 6 条；提醒检查、提醒每页 8 条；任务日志每页 12 条。
- 节点配置页 settings.html、sound-settings.html 不改动。

### 目标与基线

- **安装版**：G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。
- **入口核对**（2026-11-21 JST）：运行中主进程 PID 28952（11:19 启动）、桌面快捷方式「绯月桌宠.lnk」、登录启动项「绯月桌面精灵」均指向该目录，Electron 程序共用开发区 desktop/node_modules/electron。
- **安装树基线**：Git 39fd098，另有历次安装修订。
- **差异来源**：开发区 G:/selftool/WebCharacter/personal-digital-companion 还有大量尚未发布的改动（情绪服务、此刻所想、专题记忆、气泡「查看来源」「展开全文」等）。所以候选**不直接复制开发区文件**，而是以安装版文件为基线组装。组装脚本为 G:/selftool/WebCharacter/work/feiyue-ui-20261121/make-candidate.py。
  - 24 个整文件替换：逐个核对，安装版与本次改动前的内容一致（仅换行符不同），安装版与开发区之间的差异只有本次改动。
  - 4 个混合文件只打入本次改动块：shell.mjs、source-updates.mjs、screen-question.html、screen-question.css。逐行 diff 已核对没有夹带未发布功能。
  - 5 个新文件：menu-popup.mjs、menu.html、menu.css、menu-ui.mjs、menu-preload.cjs。
  - 统一 LF 换行。
- **候选与清单**：候选在 G:/selftool/WebCharacter/work/feiyue-ui-20261121/candidate/desktop。清单 desktop-files.json 共 33 项，含安装前与候选 SHA-256。
- **不在本次范围**：此刻所想（scene.*）只存在于开发区，安装版没有这个功能，本次不发布。说明文档、开发区测试改动不进入安装目录。

### 逐项文件与行为

- **菜单**：
  - menu-layout.json 调整结构：今日任务、三地天气、本地复盘提到第一层；「特殊菜单」改名「日记与评价」；条目新增 icon、tone 字段。
  - menu-layout.mjs 校验 icon、tone 字段，并把它们传给自绘菜单。
  - shell.mjs 新增 openMenu：在 Windows 上使用自绘菜单，打不开时退回原生菜单；暂停提示文字同步改为「日记与评价」。
  - main.mjs 传 htmlMenu:true。
  - 新增 menu-popup.mjs 及配套 menu.* 页面，source-updates.mjs 登记 menu.html。
- **面板**：
  - feiyue-surface.css 新增状态色令牌和 .fy-panel 组件。
  - conversation.*、task-inbox.*、reminder-review.*、weather.*、poll-settings.*、registration*.html、registration.css 改用这些组件。
- **气泡与消息框**：
  - screen-question.css：色板改为统一令牌的别名，按钮和发送样式统一，动效始终开启且只做透明度动画。
  - screen-question.html：两个工具按钮加图标。
  - message-box.css：入场动画改为只做透明度，始终开启。
- **分页**：
  - reminder-checks.mjs 的检查记录和提醒每页由 20 条改为 8 条。
  - task-traffic-log.mjs 的任务日志每页由 40 行改为 12 行。
  - conversation-ui.mjs 改用 ‹ › 翻页，对话和任务复盘只为当前页建 DOM。

### 数据与配置影响

无数据库结构变更，不迁移或改写用户资料，不新增配置或密钥。分页只改变读取条数，SQL 条件和排序不变。本机 REST、端口 8765、令牌、云端接口均不变。花园登记尚未决定，见最后一节。

### 实际验证（候选树，临时资料）

先把安装树复制到 G:/selftool/WebCharacter/work/feiyue-ui-20261121/tree（不含 output 和 .git），再覆盖候选文件，并执行 node tools/build-desktop.mjs。所有测试都在这个候选树里运行，没有读写用户资料。树内测试按菜单路径和分页条数作了同步调整：标题栏、问答、桌宠壳、提醒检查、日志分页、菜单指引；另加入两个菜单测试和截图工具。

- **Node 单元测试**：候选 255 项通过、9 项失败。未改动的安装树副本（G:/selftool/WebCharacter/work/feiyue-ui-20261121/baseline）跑出相同的 9 项失败，属既有问题，原因是安装树内测试与安装代码不同步。baseline 另有 desktop-quit 一项失败，是因为复制时没带 assets，不计入。
- **其余 Node 测试**：node tools/test-reminder-checks.mjs 通过；node tools/test-desktop-shell.mjs 通过，原生菜单路径、新菜单标签、日记入口和自启动勾选都已覆盖。
- **Electron 测试**：test-panel-titlebar、test-screen-question、test-message-box、test-menu-popup（展开、点击原动作、勾选、Esc，浅深色截图）、test-menu-shell（角色和托盘右键打开自绘菜单并执行原动作）全部通过。日志在 G:/selftool/WebCharacter/work/feiyue-ui-20261121/logs。
- **截图巡检**：浅色和深色都已完成，输出到 tree/output/menu-qa（不含此刻所想）。
- **开发区**：全量回归 313 项通过。开发区的 test-desktop-shell 在「手动写日记立即显示进度」失败，test-live-updates 在动画热替换失败，换回旧菜单后复测结果相同，与本次改动无关。

### 风险与恢复

- **自绘菜单失效**：如果菜单窗口打不开，会自动退回原生菜单；仍有问题可恢复 shell.mjs 和 main.mjs。
- **在途任务**：安装前须正常退出桌宠，并等待在途任务结束。复制文件时桌宠必须已停止，否则文件监听会热加载半套文件。
- **恢复步骤**：
  1. 桌宠正常退出。
  2. 用备份目录覆盖回 28 个原文件。
  3. 删除 5 个新文件。
  4. 从桌面快捷方式启动。
  5. 核对 PID、目录和菜单。

  启动时 bundle 会按源码自动重建，无需另行处理。

### 部署与发布后验证（待授权后执行）

1. 记录当前 PID，在桌宠空闲时用菜单「退出」或受控重启使其正常退出，确认进程结束。
2. 按 desktop-files.json 核对安装版 28 个文件的旧摘要，备份到 G:/selftool/WebCharacter/work/feiyue-ui-20261121/backup-<时间>。
3. 复制 33 个候选文件，逐项核对新摘要。
4. 从桌面快捷方式启动，核对新 PID、应用目录、资料目录、登录项及 127.0.0.1:8765/infoguide。
5. 在正式实例上核对：角色右键和托盘右键打开自绘菜单；今日任务、本地复盘可从第一层打开；复盘翻页正常；面板浅深色正常；节点配置页不变。外观以用户目视为准。
6. 在本文件和开发纪要追加实际时间、PID、摘要核对和备份路径。

### 用户确认与第三方审核

- 本审核由 Claude 在开发会话中准备，第三方独立审核未执行。
- 部署确认：待用户确认安装并重启正式桌宠。
- 花园登记意愿：待用户决定是否登记本次界面整理，登记时归属「网页角色组件 → 绯月（桌面精灵）」。
- Git：开发区和安装树的本次改动均未提交或推送。

### 2026-11-21 JST · 菜单与弹窗统一整理 · 正式安装验收

**授权**：用户明确指示“安装”，并要求花园登记交给绯月本机 REST 代办，规则以 infoguide 为准。

**安装前核对**：
- 8765 端口由 PID 28952 监听（11:19 启动）。命令行、应用目录、资料目录与 infoguide 的 instance 一致。
- 本机批次全部为 done。
- 28 个待替换文件的旧 SHA-256 与审核清单一致，已备份到 G:/selftool/WebCharacter/work/feiyue-ui-20261121/backup-125310。

**安装**：
- 对主窗口发送正常关闭请求，桌宠走自己的退出流程，PID 28952 退出，端口释放，安装目录下没有残留进程。
- 停机状态下复制 33 个候选文件，安装后的 SHA-256 全部与清单一致。

**启动验收**：
- 12:53:38 JST 从桌面快捷方式启动，新 PID 17472，4 秒后开始监听 8765。命令行仍指向原应用目录。
- /infoguide 为 v3，7 条路由，instance.profile 仍是原资料目录。未鉴权的批次查询返回 401。
- 启动时按新页面清单重建了 bundle：menu.html、menu.css、menu-ui.mjs、feiyue-surface.css、conversation-ui.mjs 与源码逐字节一致。
- 当天任务通信日志中，重启后没有菜单或热加载告警，本地模型在 vulkan 上就绪。

**待用户目视确认**：右键菜单和各面板在正式实例上的外观与交互（自动化无法驱动托盘右键）。

**花园登记**：
- 已按 infoguide 执行 db:sync-schema，新增 0 个对象；inspect 基线修订号为 115。
- 唯一匹配到项目 #16 网页角色组件、功能 #61 绯月（桌面精灵），当前版本 8.3，此前无本批记录。
- 草案批次 feiyue-ui-20261121，reviewHash 7d2350bd096c1829e55cf27067f7a7ed08874249b0155d1961faebfca4c7b5fd。
- 草案内容：新增改善 #69（done）；新增部署 #59 及明细 #130，版本 8.4 → 9.1。
- 草案留在调用方临时目录，尚未提交 Git，也未入队，等用户确认具体清单。

**Git**：安装改动未提交或推送。

### 2026-11-21 JST · feiyue-ui-20261121 花园登记已交给绯月

用户确认清单后执行。复核花园基线仍为修订 115。登记包 registration.json、step-001.sql、step-002.sql 原样提交到主站仓库本地 main：11edddd3a507b7055673857b50a458fbec2cc622，只含 database/changes/feiyue-ui-20261121。主站 main 本地比 origin/main 领先 12 个其他提交，本次未推送，留待用户决定。

13:00:09 JST 核对 8765 仍由 PID 17472 监听后 POST /v1/batches，HTTP 202 已持久入队。入队回执在 G:/selftool/WebCharacter/work/feiyue-ui-20261121/enqueue.json。按用户指示不再等待 done：最后一次查询时，第 1 步改善在修订 116 核对通过，第 2 步部署及明细在修订 117 核对通过，整批处于 verifying，finished 为空。最终回执请以 GET /v1/batches/feiyue-ui-20261121 为准。

## 2026-11-21 JST · 正式工作队列（本机安装发布前审核）

### 原始要求与验收

用户要求区分正式任务（不打断，可加入待处理队列，本地上限 20）和闲时自发工作（可打断），调用方不必等绯月完成即可入队，完成后的通信与结果确认由调用方解决，并更新 infoguide 说明。

用户在会话中的确认：
- 写日记、评价、各路轮询不算正式工作；用户的登记算；问答、生图不算。
- 云端派给本机的任务算，有空位就接，进入本地待处理逐个执行，不等空闲。
- 只改本地，服务器每台电脑最多 2 个已接取任务的规则不变。
- 接受设计中的两项建议：开始工作模式下照常执行；暂停的批次占名额。

需求与设计见 docs/FORMAL_WORK_QUEUE.md，三轮自审见 docs/reviews/FORMAL_QUEUE_DESIGN_REVIEW_2026-11-21.md。

验收口径：
- 正式工作合计最多 20 项，满员时接口返回 429；按到达顺序逐个执行，不被打断。
- 正式工作开工时，闲时整理暂停并在之后续做；问答、生图、轮询不阻挡正式工作。
- 任务轮询有空位就接，结果未知时不接。
- infoguide v4 提供排队信息（queue）、待回执清单（unacknowledged）与取回确认（ack）。
- 任务管理窗口显示「排队 #n」，思考云标出「正式」或「闲时」。

### 目标与基线

- 安装版为 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，正在运行的是 12:53 菜单整理那次安装后的实例 PID 17472。
- 候选仍以安装版为基线组装（G:/selftool/WebCharacter/work/feiyue-queue-20261121/make-candidate.py），共 8 个文件：
  - 整文件替换：garden-guide.mjs、local-rest.mjs、task-lifecycle.mjs、task-inbox-ui.mjs、docs/LOCAL_GARDEN_API.md。逐行核对过，与安装版的差异只有本次改动。
  - 只打入本次改动：local-task-pool.mjs，排除了开发区里他人未发布的一行「绯月本机更新已核验」；shell.mjs，只含 5 处本次改动块。
  - 新增：docs/FORMAL_WORK_QUEUE.md。
- 清单为 desktop-files.json，含安装前与候选的 SHA-256。
- 开发区里他人的在制功能（绯月环球之旅、情绪、此刻所想等）不在本次范围。

### 数据与配置影响

- 本机 local-batches.sqlite 的 batches 表补一列 acknowledged（ALTER TABLE ADD COLUMN），历史批次一律填为已取回。
- 旧代码读这个库时会忽略新增列，回退不需要删列。
- 不改任务数据库结构、用户资料、云端接口和配置；令牌和端口不变。

### 实际验证（候选树，临时资料）

- **单元测试**：
  - 候选树 G:/selftool/WebCharacter/work/feiyue-queue-20261121/tree 是安装树副本加候选文件。树内测试按本次行为同步更新：本机接口测试换为开发区版本；生图汇报、失败恢复测试只含本次改动；轮询测试只打入本次的两处修改；桌宠壳测试按已安装菜单和本次标题更新。
  - 候选树 262 项通过、10 项失败。未改动的安装副本 baseline 为 257 项通过、12 项失败；候选树没有任何新增失败。其中 10 项两边相同，属于安装树内既有的测试与代码不同步；另 2 项只在 baseline 失败。
- **桌宠壳**：`tools/test-desktop-shell.mjs` 普通模式与 `--garden-api` 模式都通过。后者核对了入队回执的 queue（position 1、limit 20、used 1）、「正式 · 」思考云标题、完成汇报和归档。
- **Electron**：
  - test-panel-titlebar 通过，包括任务管理双页签、领取回执、七个面板。树内该测试按菜单整理那次发布同步了 menu.html 豁免和日志翻页。
  - test-menu-shell 通过。
  - 日志在 G:/selftool/WebCharacter/work/feiyue-queue-20261121/logs。
- **开发区**：全量回归 327 项通过。test-screen-question-electron 失败，断言的是他人在制的「绯月环球之旅」选项，与本次无关。

### 风险与恢复

- **执行顺序**：自动接取改为领取后即返回，执行在本机串行进行；两个已接取任务不再同时执行。
- **单个任务耗时**：一项正式工作执行很久时，后面的会持续排队。这是需求本意，任务管理里可以看到排队序号。
- **安装前提**：安装前确认本机没有在途批次和已接取未结束的任务。在途批次的状态和 SQL 会保留，新版启动后按原编号续办。
- **恢复步骤**：
  1. 正常退出桌宠。
  2. 用备份覆盖回 7 个原文件，删除新增的 docs/FORMAL_WORK_QUEUE.md。
  3. 从快捷方式启动。

  acknowledged 列可以留着。

### 部署与发布后验证（待授权后执行）

1. 确认实例和在途工作。
2. 核对 7 个文件的旧摘要并备份。
3. 让桌宠正常退出，复制 8 个文件，核对新摘要。
4. 从快捷方式启动，核对 PID、目录、资料目录。
5. 核对 /infoguide：v4、8 条路由、workStates 齐全。
6. 核对认证后 GET ?unacknowledged=1：历史批次不出现。
7. 按编号读回 feiyue-ui-20261121 的最终回执，补记到上一节。
8. 在开发纪要和本文件追加实际结果。

### 用户确认与第三方审核

- 本审核由 Claude 在开发会话中准备，第三方独立审核未执行。
- 部署确认：待用户确认。
- 花园登记：按用户此前的要求经绯月本机 REST 代办，安装验收后先展示清单，再取得确认。
- Git：开发区、安装树、主站仓库的本次改动均未提交。

### 2026-11-21 JST · 正式工作队列 · 正式安装验收

用户明确指示“Install and restart”。

**安装前**：
- 8765 端口已由 PID 35452 监听（13:25:52 启动）：另一会话在 13:25 前后安装了「autonomous idle audit」更新，并登记了 feiyue-idle-audit-20261121。
- 本次 8 个文件的旧 SHA-256 仍与审核清单一致：候选是在那次安装之后组装的，shell.mjs 等文件的基线已含对方的改动。
- 本机批次全部为 done，本机任务全部为 COMPLETED。
- 7 个原文件已备份到 G:/selftool/WebCharacter/work/feiyue-queue-20261121/backup-134247。

**安装**：正常关闭 PID 35452，确认端口释放、安装目录无残留进程后，复制 8 个文件，安装后摘要全部一致。

**启动验收**：
- 13:43:18 JST 从桌面快捷方式启动，新 PID 36344，命令行仍指向原应用目录。
- infoguide 为 v4，8 条路由，workStates 齐全，instance.profile 仍是原资料目录；未鉴权访问返回 401。
- GET ?unacknowledged=1 为空，说明历史批次补列后视为已取回。
- 启动后任务轮询立即执行完毕，本地模型在 vulkan 上就绪，日志无错误。

**上一批回执补记**：feiyue-ui-20261121 为 done。finished 2026-11-21T04:07:06.398Z（13:07:06 JST），两步分别在修订 116、117 核对通过，reviewHash 与提交 11edddd3a507b7055673857b50a458fbec2cc622 一致。最终回执保存在 G:/selftool/WebCharacter/work/feiyue-ui-20261121/batch-receipt-final.json。

**花园登记**：待展示清单并取得用户确认。

### 2026-11-21 JST · feiyue-formal-queue-20261121 已入队待回执

- **确认与基线**：用户确认清单（Confirm and submit）。复核时花园基线仍为修订 119。
- **登记包**：registration.json 与 step-001.sql、step-002.sql 原样提交到主站仓库本地 main：e04060d657fb8d5b43152d688299bd26bbd1af55，只含 database/changes/feiyue-formal-queue-20261121。未推送。
- **入队**：核对 8765 仍由 PID 36344 监听后 POST /v1/batches，返回 HTTP 202，回执 queue 为 {position:1, used:1, limit:20, running:null}。入队回执在 G:/selftool/WebCharacter/work/feiyue-queue-20261121/enqueue.json。
- **待回执**：按 v4 流程不等待 done。下次开工时 GET /v1/batches?unacknowledged=1，核对步骤、finished 和摘要后补记到这里，再 POST /v1/batches/feiyue-formal-queue-20261121/ack。

## 2026-11-21 JST · 自动手记质问五小时上限（本机发布前审核）

### 需求及验收

用户要求「如果有这个可能，那么强制5小时只能质疑一次，开始了就算，不管有没有生成实质性结果」，随后指定两轮自检通过后准备更新并提交对应代码。正式资料库只读记录显示，同一个 14:11:48 JST 到期的质问在 14:18:49、14:20:04、14:20:34 JST 实际启动。旧调度会把执行中返回推延的动作重新入队，每 15 秒检查能否重试，共享闲置时限到达时本轮停止。

五小时从每次自动行动开始滚动计算。未开工的忙碌等待可以排队。开工后的推延、失败、超时及无疑点都消耗本次机会。重启、关闭再启用及自动提前入队不突破上限。用户主动续答仍可从「待确认」进入，原来的引文、主篇和追问规则沿用。

### 目标、基线及文件

- 目标是 Windows 正式安装树 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。准备期间确认 Electron 主进程 16092 使用该树，Git 基线 `39fd098`，核对实际文件摘要。开发来源为 WebCharacter 本子项目，比较基线 `146191a2c799c584282c4f81e53a9661fd9af84a`。无其他来源项目及 Worker 发布。
- `desktop/poll-scheduler.mjs` 在自动行动开始前持久化下次最早启动时间并消耗当前队列项。开始后返回推延仍记录进度，按五小时调度。恢复、启停与队列入口检查同一时间。正式版候选通过三方合并保留已装版的轮询项目和初始化逻辑。正式版原 SHA-256 为 `4632bdac74cb1aa0a13316b723fedcd43c74ffd9f1c6df43cda6301426dfcb16`，候选为 `c3009f752d198e26c97cc738114fa74731b0bd618c5ec8151c0f8afeb545ea78`。
- `desktop/poll-settings-ui.mjs` 将手记质问显示为固定 300 分钟，保留启停。正式版原 SHA-256 为 `0dec6d98a7f95c3de13547d76eb4ae166008b90607aef70a3965645660a24245`，候选为 `e0c8216eccd7dce715c1c450ad3ac2c36583e6da6aa2a0589c4fbd1cd267251a`。
- `tools/test-poll-settings.mjs`、`tools/test-panel-titlebar-electron.mjs` 与需求、开发、审核三份文档留在源码仓库。更新包位于 `output/diary-audit-cooldown-20261121/`，用 `manifest.json` 与 `baseline/desktop`、`candidate/desktop` 比较。所有从正式版复制的支持文件摘要一致。安装只取清单中的两个运行文件。

### 数据、配置与风险

无数据库迁移、历史回填、外部配置变化及云端数据影响。复用本机 `reminder-checks.sqlite` 中的 `idle_poll_resume` 和 `local_polls`。已有手记质问间隔读为 300 分钟，保留启停及现存的最早恢复时刻。旧行动日志保留原样。旧版本在收到推延前已经开始的记录无法统一从检查状态分辨，本次从候选首次实际开工开始持久化上限。

安装前复核目标、登录入口、进程、资料目录、空闲状态、两份原摘要与候选摘要，备份原运行文件并记录手记质问对应的间隔与最早恢复时刻。若发布失败，保留真实回执并在进程退出后恢复两个原文件。若确需取消新规则留下的本机调度数据，核对当前值后只恢复 `diaryAudit` 对应的间隔与最早恢复时刻，保留期间新增的行动、手记及回答。

### 两轮自检

1. 开发树对照原始要求、历史的一小时提醒和本次五小时决定，确认变动覆盖自动入口与自动重试，手动续答沿用现有入口。运行 `node --test tools/test-poll-settings.mjs agent/tests/autonomous-idle.test.mjs agent/tests/diary-audit.test.mjs agent/tests/personality-memory.test.mjs agent/tests/screen-question-host.test.mjs`，53/53。运行 `node tools/build-desktop.mjs` 及 `desktop/node_modules/electron/dist/electron.exe tools/test-panel-titlebar-electron.mjs`，构建及七面板巡检通过。巡检中故意送入错误标题栏配置触发原有警告，随后恢复通过。
2. 正式基线和候选分别运行 `node --test output/diary-audit-cooldown-20261121/{baseline,candidate}/tools/test-poll-settings.mjs`（按两个路径分别执行）。基线 5/8，三个新场景预期未通过；候选 8/8。使用正式版 Electron 运行 `output/diary-audit-cooldown-20261121/candidate/tools/test-installed-panel.mjs`，实际轮询设置窗口验证固定 300 分钟、启停和其他轮询编辑通过。比对实际候选仅包含两个运行文件。重点复核已启动条件、超时后最早时间、重启、队列、手动续答，以及正式版保留的轮询项目。两轮均以临时资料执行，未发现本次范围内残留问题。

### 发布、核验和确认

用户已授权快速通道准备及提交对应代码。本次正式安装、花园登记意愿及具体清单待明确确认，第三方独立审核未执行。获准后先核验清单并备份，调用应用受控重启流程等待在途任务，再安装两份文件及核对摘要，从原入口启动。核实新进程、快捷方式、登录项和资料目录一致，核验本机 REST 就绪及轮询页面显示 300 分钟；首次真实质问后，从本地任务日志及轮询状态检查开始时间及五小时窗口。正式安装、正式版现场验证、实际运行时间与 Git 远端同步均待执行。安装结束后另记真实结果与 Git 状态；花园仅按另行确认的清单执行。

上述候选已按用户后续纠正撤回，从未安装。新范围及安装清单见下一节。

## 2026-11-21 JST · 手记质问按对象计时（本机发布前审核）

### 需求与验收

用户纠正「对同一个对象（不管具体是什么记录）5小时只能最多质问和检查一次，启动了就算检查过了。允许中断后继续查询，但是时长不能超过3分钟。3分钟到了就算是强制查询和质询阶段结束。」继续按用户指定的快速通道准备及提交对应代码。验收以单对象为单位，同一篇修改、无结果、出错或超时均沿用开始时的占用，其他未检查对象继续按正常轮询进入。查询和质询共用从首次启动起的连续三分钟，中断和重启不延长截止时间。到期取消进行中的查询与追问，保存已落盘回答并收起质询操作。已实际引用过的篇目继续沿用原有去重约定。

### 目标、基线与逐项范围

- 目标为 Windows 正式安装树 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，基线 Git `39fd098` 并含此前正式安装更新，以实际五个文件 SHA-256 为准。开发基线 `5b675b5`，来源为 WebCharacter 本子项目。对开发改动与安装原文件三方合并，核对候选与原文件差异。候选见 `output/diary-audit-object-20261121/`，比较 `baseline/desktop` 与 `candidate/desktop`，正式安装只取 `manifest.json` 中五个文件。
- `desktop/diary-audit.mjs` 在首次分析实际篇目时落盘开始时刻，按篇号判断五小时资格，保存已完成的推理阶段结果供同轮续查。截止时终止迟到查询与追问，关闭待续状态。保留正式安装基线现有的文字回答长度限制。
- `desktop/personality-diary.mjs` 复用本机资料库，自动建单行状态表，下发取消信号后阻止读取链继续或写入迟到结果。同步沿用正式版原接口。
- `desktop/personality-nags.mjs` 与 `desktop/shell.mjs` 将手记质问的中断重试接回既有轮询队列，重启时只续有剩余时间的轮次。正式版候选保留原有普通念叨接口。
- `desktop/screen-question-host.mjs` 收到截止信号后撤下质询操作并显示结束提示。开发树的 `desktop/poll-scheduler.mjs`、`desktop/poll-settings-ui.mjs` 及两份对应测试撤回前一候选的全局限制。正式版仍是原可配置轮询，安装清单不包含这两份运行文件。
- `agent/tests/diary-audit.test.mjs` 和需求、开发及审核文档随源码提交，仅用于验证及留痕。无其他来源项目。

### 数据、配置及兼容

本机 `personality-memory.sqlite` 自动创建 `diary_audit_state`，保存实际篇号开始时刻及当前轮次检查进度。无生产数据库迁移、历史回填、Worker 部署、配置或云端字段变更。现有手记、念叨、原有设置和资料目录沿用。旧待续质问首次恢复时按其已有创建时刻判定三分钟是否已满，超时写现有结束状态。首次上线之前的无结果检查历史无可靠对象时间，五小时记录从新版本开始。回退时退出旧进程并恢复五个原文件，保留已写手记、历史及新状态表。旧程序可忽略该表。如验证发现跨期恢复或迟到回写，保留日志和本机资料备份，核对轮次与按篇开始记录后决定补偿。

### 两轮自检

1. 开发树执行 `node --test agent/tests/diary-audit.test.mjs tools/test-poll-settings.mjs agent/tests/autonomous-idle.test.mjs agent/tests/personality-memory.test.mjs agent/tests/screen-question-host.test.mjs`，54/54 通过。对照用户最终决定核对同篇修改、其他篇可查、精确五小时边界、重启续查、三分钟硬结束、回答留存和原轮询设置。
2. 将基线、候选分别用 `node --test --test-name-pattern` 运行更新包内各自的 `agent/tests/diary-audit.test.mjs`。基线新增篇号回归 0/1，复现旧篇和新篇一起被重复送入比较。候选专项 7/7，覆盖断点续查、异篇、硬截止、已落盘回答和既有短文续答。依赖开发区当前支持质问的 Worker 作为隔离测试服务，正式安装目录携带的历史 Worker 文件不支持该接口，仅更换了测试夹具。使用 Electron 执行候选的 `test-expiry-electron.mjs`，实际隐藏气泡在截止信号后撤下质询按钮并显示结束提示。测试资料均为临时数据，未执行正式安装及真实模型计时验收。

### 发布与确认

用户已授权两轮自检、准备和本地提交对应代码。正式安装及花园登记意愿和具体清单待确认，第三方独立审核未执行。获准后核对当前实例、资料根、空闲状态和清单摘要，保留五个文件及本机资料的回退备份，在应用正常退出后安装，原入口启动。启动后核对新进程和五份摘要、本机 REST 就绪、轮询设定仍可编辑。用首次真实质问的本机日志和气泡确认五小时按对象与三分钟终止，追加正式版本、时间、验证和 Git 状态。用户同意的花园登记按真实结果另行执行。

### 2026-11-21 JST · 手记质问按对象计时安装验收

用户明确授权安装，并选择登记花园、先看具体清单。按源码本地提交 `39b54f9` 及五文件清单安装。旧进程 16092 正常退出，14:52:21 JST 从原桌面快捷方式启动新进程 13840，14:52:22 JST 核对完成。新进程使用同一应用目录、资料目录及登录入口，127.0.0.1:8765 的 `/infoguide` 返回 v4。五个文件的实际摘要与候选一致，本机 `diary_audit_state` 已创建，原有 10 个花园批次均保留。

安装后对五个正式文件执行 `node --check`，并以同一 Electron、实际安装版宿主与渲染资源、隔离资料执行 `test-installed-expiry.mjs` 和 `test-installed-poll-settings.mjs`。质询按钮到期撤下并显示结束提示，轮询间隔可编辑和保存。首次自然触发的实机质询待观察。原文件、原审核记录及一致性 SQLite 备份在 `output/diary-audit-object-20261121/install-backup-20261121-145211/`，结构化验收和两份 Electron 日志在同一更新包。无 Worker 部署和生产数据库迁移。

花园线上结构同步通过，读取基线修订 128，核实「网页角色组件」#16 及「绯月（桌面精灵）」#61。候选批次 `feiyue-diary-audit-object-20261121` 拟新增已修复缺陷 #27，版本 `15.3 → 15.4`。拟新增成功部署 #66 和明细 #137，版本 `15.4 → 16.1`，部署时间为 14:52:21 JST。清单在 `output/diary-audit-object-20261121/garden-draft/registration.json`，摘要 `9d4dc42c2f2134854fdc2608436859b4daf8308c979b9ca70d68d1f8b523fdf2`。待用户确认具体清单，SQL 草案留在调用方，尚未提交到主站 Git 或绯月 API，未写入生产花园。

### 2026-11-21 JST · 手记质问按对象计时花园登记完成

用户确认原清单并要求本地收尾。写前重新核对生产花园修订 128、功能版本 15.3、项目和功能归属及三个新增编号，均与确认时一致。主站先提交确认清单和两步精确 SQL `303be5c57d7dd18ddce83a94f7f121de695d6380`，再经正式绯月 v4 一次提交原批次。15:01:25 JST 返回 202，15:02:01 JST 批次完成，两步分别核对修订 129 和 130。15:04:54 JST 独立回读，逐字段核实 Bug #27 为已修复、部署 #66 和明细 #137 各一条，归属项目 #16 / 功能 #61，版本 `15.3 → 15.4 → 16.1`，同一发布标记只出现一次。结构指纹与写前一致。工作区 `output/diary-audit-object-20261121/garden-verified.json` 保存独立核对摘要。

另一次 TXT 附件更新随后沿用此次安装为基线。15:02:17 JST，新的正式进程 19436 从同一目录和资料目录启动。当前实际安装文件的隔离专项复测 4/4 通过，实际 Electron 的到期气泡和可编辑轮询设置均通过。该复测不向真实手记写入测试资料，首次真实自然质问待观察。

15:07:07 JST 已通过正式绯月标记回执已取回，并核实本批退出待回执清单。主站执行回执和数据库总账本地提交 `690405fd147253aca2a3bb301a5f4c05ae4b2e0c`。本次收尾提交留在本机 Git。


## 2026-11-21 JST · AI 接口心跳轮询设定（本机发布前审核）

### 需求与验收

用户要求「把这个加入轮询设置」「频率默认改为3小时」，随后要求更新正式桌宠、自动提交花园记录并推送收尾代码。Windows 绯月的「设置与维护 → 轮询设定」应显示 AI 接口心跳，默认启用且每 180 分钟检查，可独立启停，间隔范围 10–300 分钟。保存新间隔或重新启用后即时重排，下一次时间显示为 JST，上一轮还在执行则跳过。

### 目标、版本与差异

- 目标为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion` 下的 Windows 正式桌宠。已核对在运行的 PID 19436、8765 监听进程、15:02:17 JST REST 启动时间、资料目录和原桌面快捷方式及登录入口。无其他部署环境和 Worker 更新。
- 正式安装树 Git 基线 `39fd098e40ebf7c2c82dd5a6f9944ae98055566e`，并有既有正式补丁。开发来源为 `G:/selftool/WebCharacter/personal-digital-companion`，比较基线 `ab3ac36c01cbcca4a587e523ac2efffc89d4e1ea`。使用开发基线、当前开发文件、实际安装文件三方对照。发布包 `G:/selftool/WebCharacter/personal-digital-companion/output/ai-heartbeat-release-20261121/manifest.json` 列出各文件前后 SHA-256。只按该清单在 `baseline` 和 `candidate` 逐文件执行 `git diff --no-index --ignore-cr-at-eol`。
- `desktop/poll-scheduler.mjs` 新增 180 分钟心跳，复用既有本机轮询配置及诊断记录。到点遇到在途检查或应用正在退出则跳过，不进待处理队列。`desktop/task-lifecycle.mjs` 去掉独立 30 分钟计时器，保留既有心跳请求、取消及任务通信日志入口。
- `desktop/shell.mjs` 将心跳接入桌面调度。三方合并时的两处处理均保留正式版现有闲时项目清单和忙碌判断，只加 AI 心跳；开发版的「此刻所想」及并行工作不包含在候选。
- `desktop/poll-settings.html`、`desktop/poll-settings-ui.mjs` 增加心跳配置显示，沿用公共卡片和 JST 格式。`output/desktop-bundle/poll-settings.html` 和 `output/desktop-bundle/poll-settings-ui.mjs` 为该两份实际加载的资源，共七个运行文件。源码同步另含本次回归测试、需求、指南和审核纪要。

### 数据及兼容性影响

已有本机 `reminder-checks.sqlite` 首次自动插入一条 `local_polls` 配置记录。不需 SQLite 结构迁移、现有数据回填、生产业务数据库变更、Worker 部署或账号经费配置变更。云端已有心跳路由、失败换线及收费线路跳过规则沿用。旧文件回退后忽略该本机设置行。单独的花园元数据登记按实际发布结果、经用户确认的清单执行。

### 实际验证和审核重点

- 开发树两批专项共 87 项通过，2 项既有跳过。桌面构建、桌面 shell 回归、Electron 浅深色与窄窗口、两套截图均通过，命令见 [开发复核](docs/reviews/AI_HEARTBEAT_POLL_REVIEW_2026-11-21.md)（开发树）。
- 正式版候选按七路径比对 SHA-256 和差异，五个 `.mjs` 执行 `node --check` 通过。在候选 `agent/tests/pending-poller.test.mjs` 执行 `node --test --test-name-pattern 'AI 心跳默认三小时'`，1/1。正式 Electron 对候选执行 `verify-panel.mjs <候选根>`，默认 180 分钟、东京时间、90 分钟即时改期、停用重开、原手记轮询及模拟请求回执通过。
- 重点核查心跳只有一个定时入口、改期与启停的持久化、在途请求退出取消、原轮询卡片与正式版闲时项目仍可操作。正式实例重启和首次自然触发尚待验证。第三方独立审核未执行。

### 发布、恢复、登记与 Git

用户已要求更新、登记花园并推送。七文件范围的本次安装及受控重启待明确确认。获准后核对监听、原启动入口、活动任务与全部摘要，备份原文件和本机设置库，通过应用流程正常停旧进程，替换清单文件，从原快捷方式启动。核对新 PID、资料路径、8765 `/infoguide`、七项摘要和 SQLite 心跳设置行，在隔离资料下从实际安装目录复跑 Electron 面板。启动或验收失败时先正常停止，再从备份恢复七文件，以旧入口启动并复核。用户正式版界面验收及正式供应商自然心跳结果待后核验。

花园结构同步实际通过，新增结构对象 0，线上只读核实修订 135、项目「网页角色组件」#16、功能「绯月（桌面精灵）」#61、当前版本 17.0，未发现本批发布标记或同名改善。拟登记该功能的已完成改善与实际部署明细。项目、功能定义、种子及其他类别无需更新。安装结果确定且制单时复核线上基线后，展示完整前后值、确切编号、版本和实际时间，取得清单确认。然后提交 SQL 后经重启后的绯月 API 提交一次，回读并留存回执。批次 `feiyue-ai-heartbeat-poll-20261121` 尚未提交。实际发布、登记和远端 Git 验证均待执行。推送只含本次范围，保留已有历史和并行工作。


## 2026-11-21 JST · 绯月情绪与主动互动联合发布候选

本次用户要求把情绪模块和等待它的已开发功能一起准备上线，整包做两轮自测及合规检查，并准备花园登记清单。阶段完成标准为三端候选可复核、真实桌宠写入路径及主站列表和正文在隔离资料上贯通、同一包复测、旧功能与本机隐私边界可查证。当前阶段为待用户验收及发布确认。第三方独立审核未执行。

### 目标与差异基线

候选根目录为 `G:/selftool/WebCharacter/work/feiyue-emotion-news-rc-20261121`，三个子目录分别为 personal-digital-companion、api-worker 和 myapp。发布压缩包 feiyue-emotion-news-rc.zip 共 114 个变更文件及一份清单，SHA-256 为 `bcba1573a637094f674c9d07611f5e12ec6eff32c091f5cb692725b79b59afe5`。release-manifest.json 按目标和路径列出旧值、新值及长度。没有删除项。源码留痕副本在 WebCharacter 的 personal-digital-companion/docs/releases/emotion-news-20261121/。

* Windows 目标为 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。PID 19436、实际启动命令、登录启动项、REST v4 实例与 profile 指向该安装树。Git 基线 39fd098e 加其后的已安装单文件更新。逐文件比较实际安装字节，流程采用 50c178e 的搜索／新闻和 0518e28 的人格工作区，叠加 ab3ac36 保留已安装的手记限时、续办和中断逻辑。搜索费用修正在隔离搜索开发树及本候选同步。正式桌宠发布范围 112 个文件。
* API subscriptions-api 使用前次实际发布树 G:/chat/2026-11-20/wo-z/work/txt-api-candidate/api-worker。生产控制面只读核对 `433cac21-d356-41f0-8fd2-f2264a37da29` 占 100%。改动仅 src/companion/agent/assistant/personality-memory.mjs。子项目源为 agent/assistant/personality-memory.mjs，前次源码同步 f5bebc0b。
* 主站 myapp 使用前次实际发布树 C:/Users/asura/AppData/Local/Temp/feiyue-txt-site-24c26fb/myapp。生产控制面只读核对 `6c2f851f-4541-4695-86e4-5be83a680b71` 占 100%。变更仅 src/features/companion/vendor/memory-reader.mjs。子项目源为 agent/host/memory-reader.mjs，前次源码同步 876dccba。两端完整 src、public 及 wrangler.jsonc 已与实际基线目录逐项核对。独立的 AI 接口心跳候选也会改 shell 和轮询文件，哪一包先装，后一包就必须以新基线重新合并并验证。

### 需求、行为与主要文件

| 验收主题 | 之前与本次改动 | 实现及验收依据 |
|---|---|---|
| 妻子的情绪与欲望 | 正式版已有手记语气，本次新增跨事件情绪、每周七面骰、当前欲望与同罪累计池。满 100 项触发一次，余系总数随机清除向上取整的一半；欲望满足奖励三次可累积，情绪低落仍履行正式工作。 | desktop/emotion-{core,service,initiative}.mjs、desire-pool.mjs；emotion-appraisal、love-and-reason、initiative-decision 技能。FEIYUE_EMOTIONS、FEIYUE_EMOTION_INTEGRATION 及相关测试。 |
| 本地专题与表达 | 对话可取本机旧记录，空闲查证、合并并接续专题；备份至多三份，全损可重建并求助。发言、念叨、主动决定、专题日记取同一轮状态和来源。 | desktop/topic-{memory,files}.mjs、personality-{diary,nags}.mjs、diary-audit.mjs、shell.mjs、screen-question-host.mjs，专题、对话及手记技能。 |
| 此刻所想 | 新增可选的闲时观察、反思、图文分享与回话。自动看屏初始关闭。确认登记的成品念叨在主站显示来源，可筛选；照片和决策文件只存本地。现有消费及手记的原记录链接沿用原入口。 | desktop/scene-*、poll-scheduler.mjs，主站阅读器及 API 来源准入。SCENE_CURIOSITY.md。 |
| 环球之旅与公开取材 | 新增旅行入口，在本机工作流分别处理目的地、服装、姿势和镜头。公开资料网页上限十条后用本机模型综合，搜图上限五张返回一张。 | desktop/image-{planning,tasks}.mjs、public-search.mjs、conversation-routing.mjs、workflows/comfyui/ 下的 world_tour、tour_*、public_*、tavily_search 和来源配置。 |
| 半日简报 | 新增 720 分钟新闻轮询，从上次成刊点回看，最长三天；有新报道才提醒。报面卡片、报道缩略图、中文和原文切换使用本机缓存。 | desktop/news-*、reminder-checks、source-updates 和新闻配图，workflows/comfyui/news_watch.py。 |
| 免费层与日常兼容 | 查新闻统一 RSS；移除检测到 Brave 密钥即调用及搜索后自动改问 DeepSeek 的路径。用户明确点名可询问 DeepSeek。Tavily 查免费账户状态并在 SQLite 预占；SerpApi 查免费档和剩余额度；Google 计费接口未加入。 | public_reader.py、screen-question-host.mjs、test-skills.py。已安装的 TXT、质问五小时对象检查与三分钟硬截止、正式工作队列、登录启动和角色素材均以实际安装基线核对。 |

### 数据、配置及恢复

云端数据库 DDL、历史回填、新增绑定和生产配置变更均为零。按现有 owner 和业务接口上传已成篇日记及正式念叨。情绪状态、周骰、欲求、查证过程、决策复盘、截图和专题备份保留本机。首次使用会在原 profile 和本机记忆目录增建情绪 SQLite、专题及恢复文件，并在轮询库增加新闻设置、去重及刊物表；沿用旧数据和设置。模型和密钥由各自现有本机配置提供；确认版本的免费路径之外未启用 Exa 或 Currents 新主副路由。此包覆盖的免费边界适用于新闻和自动搜索。用户点名调用 DeepSeek 使用其已有账号的计费设置。

安装前须重新核对 Worker 流量版本、桌宠进程和清单每一项旧哈希。遇基线漂移先重合。保留两端原 Worker 版本及绑定；桌宠正常退出后备份清单旧文件、既有资料库一致性备份并记录新增路径。只按本目标清单安装。若失败，恢复旧应用文件、移走本次新增程序文件，保留用户产生的资料；检查在途任务、待传念叨和真实回执，再按实际情况决定是否恢复 Worker。避免旧读取器遇到新来源的窗口。独立项目的更改须与本次分别核对。

### 两轮实测、合规和限制

两轮均在隔离资料中通过桌宠 Node 344/344、Python 技能 17/17、主站 843/843、API 41/41。命令为桌宠 `node --test 'agent/tests/*.test.mjs'`（主站契约环境变量 COMPANION_HU_SHI_MAIN_SOURCE 指向 G:/cloudflare/myapp）、`python -B tools/test-skills.py`，两 Worker 各 `npm.cmd test` 及 Wrangler `deploy --dry-run`。两轮主站入口 bundle SHA-256 为 059251148c528cc7aff3af78bc197eeb63d722b78260aea2a6c117b73e56b3fb，API 为 3e10da6a19fbda8780cda3d498e7da28b2f1fd548d6cb8a68ed7b441bdb1d454。

两轮均通过桌宠 shell 的 --garden-api、Electron 标题栏、新闻、原生场景、--topic-recovery 和真实 Aggressive 9B --emotion 测试。两次专题查证均取得五条样本，真实情绪均为“欣慰”；主动决定各为 done 与 wait。综合测试 combined-reader.mjs 使用真实桌宠写入、重建实例、模拟服务身份、候选 API 处理器与主站阅读路由，在离屏 Electron 中实际打开念叨列表和正文，验证两次提交仍一条、双方原话、分类和跨账户拒绝。合成截图和复盘标记未出现在云端正文。线上 Access 效果待用户截图确认。

两轮均用 check-bundle.py 检查封包路径、旧／新哈希、两个 Worker 的完整运行树差异、免费路径和主动看屏默认关闭。首轮清理了可付费搜索回退，修订原有 Brave 测试为“即使有密钥仍走 RSS”，并修复跨端测试驱动的启动时序。隔离用例首次受沙箱禁止回环影响，改为授权的临时回环端口后复测通过。第二轮未发现新增阻断。逐项原始结果在候选根目录的 r1-*.log、r2-*.log、electron-results.log 和对应模型日志。未以生产账户写样例、未重新抓取用户画面。环球之旅本轮验证参考选择和工作流，未重新实拍或渲染一张成片；外部搜索覆盖率、新闻时延和旅行成片观感需在真实使用时核验。

### 发布顺序与授权状态

本地联调从候选 personal-digital-companion 目录设置 FEIYUE_MAIN_DIR 为相邻 myapp 的绝对路径，使用 `node tools/personality-memory-preview.mjs --integrated --serve` 启动内存 D1 和本地 Worker，地址 http://127.0.0.1:8796/companion/memory/。另以 --integrated --visual 在实际 workerd、临时 D1 和 Electron 验证浅深主题、桌面及手机尺寸、旧念叨原记录回链及正文，已通过并自动退出。持续运行的本地手动验收服务按用户启动指令提供。准备好的原型、dry-run、离屏用例各有独立记录。

待用户确认部署范围后，先发布兼容旧客户端的 API，再发布主站阅读器并核实两端配置、版本和流量；最后按基线更新 Windows 桌宠并受控重启、核对 PID、启动入口和 /infoguide。使用正常入口打开报面、检查轮询和专题恢复，云端以真实结果及用户截图确认。用户同意准备花园草案；线上实际基线修订 135，草案见 GARDEN_DRAFT.md。具体清单、生产发布授权、安装及发布后的 Git 提交与推送、正式花园写入和最终回执均尚待后续。


## 2026-11-21 JST　情绪、新闻和 AI 心跳联合提交

用户要求两项一起提交，并允许覆盖重叠文件。交付目标为 WebCharacter 的 Windows 绯月、subscriptions-api 与主站 myapp 的同名本地发布分支 `codex/feiyue-emotion-news-heartbeat-20261121`。验收要求、原有功能范围、技术设计、回退与发布顺序见同目录 ORIGINAL_REVIEW.md；程序包资产、双端基线和两轮对照如下。若从根目录阅读，附件在 docs/releases/emotion-news-20261121。第三方独立审核未执行。

**实际基线。** 正式桌宠位于 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。心跳独立安装回执记录 16:23 JST 已经启动 PID 4348，旧设置库保留 12 个批次；现场逐项 SHA-256 匹配全部七个心跳文件，设置为启用、180 分钟。heartbeat-baseline.json 保存这七项的正式及合并后摘要。桌宠 Git 发布工作树合并搜索分支 50c178e 和手记修复 ab3ac36；只接入本次已核对的安装件、测试与纪要。保留两份开发与需求文档的独立历史条目。

**合并差异。** poll-scheduler.mjs 同时管理心跳 180 分钟、简报 720 分钟以及初始关闭的主动看屏。心跳在途时跳过，可在面板即时改期。shell.mjs 连接唯一 checkAiHeartbeat 入口，阻止旧计时器重复启动，心跳亦不占正式工作位。poll-settings-ui.mjs 与其构建副本保留心跳专用表单及新闻的 720 分钟上限。已安装且最终相同的设置 HTML、构建 HTML 和 task-lifecycle.mjs 无需再次复制。打包文件与用户资料、日志、模型、密钥分离。保留妻子身份、情绪、专题、念叨来源、手记与新闻流程。程序有效范围及逐文件发布前后摘要见 release-manifest.json。

**云端。** API 仓库以 f5bebc0b 为 Git 基线，程序变更仅 api-worker/src/companion/agent/assistant/personality-memory.mjs，接受新来源 curiosity。主站以 876dccba 为 Git 基线，程序变更仅 myapp/src/features/companion/vendor/memory-reader.mjs，用中文展示及筛选此来源。已对照上次实际生产源码核验这两处的 Git 前像。此前候选核实的线上 API 版本为 433cac21-d356-41f0-8fd2-f2264a37da29，主站为 6c2f851f-4541-4695-86e4-5be83a680b71。心跳合并没有云端运行代码差异。云端 DDL、业务回填、配置和绑定变更均为零。桌宠启动后复用现存轮询表、心跳行和用户已保存的间隔，新情绪和记忆数据按原审核存本机。

**两轮验证。** 在 G:/selftool/WebCharacter/work/feiyue-combined-heartbeat-20261121 使用临时资料。每轮桌宠 `node --test 'agent/tests/*.test.mjs'` 344/344，`python -B tools/test-skills.py` 17/17，API `npm.cmd test` 41/41，主站 `node --disable-warning=ExperimentalWarning --test --test-concurrency=2 'tests/*.test.mjs'` 843/843。每轮另通过 test-desktop-shell.mjs --garden-api、Electron 的 verify-heartbeat-panel.mjs 与 test-news-panel-electron.mjs，以及 combined-reader.mjs 走真实候选宿主写入、重建实例、跨端读回、打开列表和正文、跨账户拒绝。面板实际验证默认时间、改为 90 分钟、停用重开、模拟心跳回执。check-bundle.py 两轮逐项验证当前正式基线、归档内容、免费路径和两个 Worker 的运行树差异。

首轮主站有一次从目录联接启动导致 CLI 无输出，改用物理路径后另有一次临时 Git 仓库子进程失败。固定物理路径与测试并发数后两轮全量均通过。第二轮离屏 Electron 心跳面板退出时有 GPU 状态日志，其 UI 断言及进程退出码通过。自然三小时心跳、正式环境新版本数据及 Access 页面效果待发布后核实，线上效果由用户截图确认。真实 9B 及旅行照片验证边界见原审核。

**提交物与发布。** 发布包 G:/selftool/WebCharacter/work/feiyue-combined-heartbeat-20261121/feiyue-emotion-news-rc.zip，SHA-256 `edf4de17bb06d747e27124fb26f229d1687d85b1fba091b0bf384dc1c6977b0d`。114 个变动文件，其中桌宠 112、两个 Worker 各 1。另附清单。程序包以已安装心跳版为覆盖起点。将来发布前复核三端实际版本和逐文件前像；先 API、再主站，最后受控重启桌宠。若需回退，Worker 回到核验的旧版本并保留绑定，桌宠恢复本次替换前的心跳版文件和原启动入口，保留用户实际数据和设置。安装授权及上线效果与 Git 提交分开记载。花园意愿为准备草案；先前修订 135 的草案属于上一基线。心跳有独立安装记录，最终清单须重读花园实际版本并去重，依实际发布结果确认后再登记。


## 2026-11-21 16:37 JST · 三端实际发布与花园最终回执

用户已确认发布和覆盖安装。API 16:36:31 JST 上线 e506e723-b78e-41b8-96e8-9dd1ccb8ae2d，主站 16:36:43 JST 上线 1993378e-42a8-43da-9f8c-c7d8d75d28ba，各承载 100% 流量。逐项核对两端 14、42 项绑定相同。无业务库迁移或回填。桌宠安装前已备份程序和资料库，覆盖 112 项并核对 SHA-256，16:37:42 JST 核实正式进程 12220、REST v4 和原有 12 个批次。保留心跳 180 分钟、新闻 720 分钟、主动看屏关闭。

发布前同包两轮全量测试及合规复核通过。发布后在隔离测试资料上载入正式桌宠文件，心跳设置、简报中文/原文切换与重开、手记写入与重启重试、经配套 API 和主站读取列表与正文均通过。Access 线上界面待用户截图确认，自然三小时心跳及半日出刊待观察。第三方独立审核未执行。

花园根据修订 135 单独确认并提交 SQL，批次 feiyue-emotion-news-heartbeat-20261121 的两个步骤分别回读修订 136、137，16:45:58 JST 完成。独立重读线上改善 #77、部署 #68、明细 #142，与确认字段逐项一致。项目 #16、功能 #61，从 17.0 经 17.1 到 18.1。既有心跳未重复登记。

已向三个仓库独立发布分支推送，并用 git ls-remote 核验。桌宠从已同步的正式安装基线 4922336 提取本次安装清单、对应构建源、文档与测试，发布源码提交 99e0219 与本地候选 d700383 的安装清单逐项比对。API ab9e11a，主站程序 7365d0c，含确认 SQL 的主站发布分支提交 9885d19。绯月实际执行其配置工作树中的相同 SQL 包 ab22375。回退基线和原恢复步骤继续适用，当前没有回退。

## 2026-11-21 JST · 非报纸功能合并候选 · Windows 正式安装

### 需求、范围和变更

用户要求汇总已经准备好的未上线内容，排除仍在开发的报纸项目。根据问答、手记质问和自主查询三份已审开发记录拟发往现有 Windows 正式安装。实际安装目录为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，基线 PID 12220 于 16:37:39 JST 启动。发布源码基线 `99e0219`，上次发布归档分支当前可比提交 `0afa95c`，来源开发基线 `ab3ac36` 及相关未提交文件。先三方比对开发共同基线、实际安装与独立候选，再以原始安装 SHA-256 与候选 SHA-256 固定 46 项。七天报纸原型无包内文件，当前半日新闻简报和既有轮询不变。

- 普通问答之前使用较短的闲置时间和因场景而异的预算。本次 `desktop/{chat-budget,balanced-local-model,local-model,local-model-process,screen-question-host,screen-question-ui}.mjs` 及生成的气泡模块统一普通闲置 90 秒、本地文字 60 秒，并区分个人对话、工具反馈、日记、情绪评价。共用 `agent/assistant/response-style.mjs` 与四项技能。保留原有截图与明确指定的 DeepSeek 入口。
- 原手记准备时限可能延伸到用户等待或后续推理。此次 `desktop/{diary-audit,personality-diary,personality-nags,topic-memory}.mjs` 将三分钟限制用在首问准备与核实，用户阅读输入、后续答复另行处理，完整记录对象、题目、阶段和失败原因。保留已有自动质问节奏及 10 分钟工作未恢复处理。
- `desktop/{public-search,emotion-initiative}.mjs` 与 `workflows/comfyui/{public_images,public_reader,public_search_sources,search_budget,tavily_search}.py` 让自主查询选择公开 X、社论、图片、一般资料四类。查证过的免费账户按用量和余量选择，优先日额度，月额度按天分配并预留 20%。同一搜索预算用本机 SQLite，保留历史 Tavily 月消费；外部结果按固定 URL 和字段校验。来源缺失时可用现有资料，保留正式版本移除自动付费回退的边界。
- 技能从正式路由 2.6 生成 2.7，保留所有既有版本文件。完整包路径、源/目标 SHA 及回退前哈希见上级 release-manifest.json。目录内其余测试和 Worker 镜像文件供验证，Windows 安装只采用覆盖包清单。

### 数据、检测和发布

无 Cloudflare 数据迁移、历史回填、新密钥或新依赖。Windows 搜索预算在使用时按需建立 `search_daily`，既有 Tavily 月表和本机资料仍沿用。本机预算写入在候选模拟中验证，正式账户的 LangSearch 自然刷新和任务耗时未走真实供应商。

实际执行 `node --test --test-force-exit --test-timeout=20000 --test-concurrency=4 agent/tests/*.test.mjs` 347/347，独立 `node --test agent/tests/provider-test.test.mjs` 以候选主站适配器模拟 429、切线和脱敏写入。实际执行 `python -B tools/test-skills.py` 19/19、`node tools/build-desktop.mjs` 成功、`node tools/test-desktop-shell.mjs --garden-api` 成功，并由 Electron 运行 `tools/test-screen-question-electron.mjs --diary-audit`，真实气泡和待确认页的稍后、继续、答案、追问、拒绝及清除均通过。全量测试使用现行正式工作队列、v4 REST 和 Worker 对照夹具。早期旧夹具与正式版的冲突已按实际基线复验。

获准后先复核实际进程和安装摘要，核对有无在途任务，再备份覆盖项及本机搜索预算文件，沿用既有运行库、模型、资料目录和登录启动入口。两个 Worker 核对版本后安装覆盖包，按任务安全退出机制重启，核实进程、端口、/infoguide、气泡和资料回读。出现问题时受控退出，按备份仅恢复本包覆盖文件，保留用户资料和发布期间形成的业务数据，恢复原版后复核进程及本机 REST。重点审核文件白名单、报纸排除、三分钟边界及额度逻辑。

本次为部署准备，生产安装、进程重启、线上效果、花园写入、Git 同步未执行。现场验收与第三方独立审核待进行。花园如同意登记，按已核实正式 REST 的规则核对真实线上数据和最终结果。

### 两轮自测复核 · 2026-11-21 JST

第一轮桌面 Node 352/352，含厂商诊断专项，Python 技能和额度 19/19，隔离 Electron 手记气泡验证通过。第二轮隔离桌面壳 REST、七个面板深浅色、标题栏及轮询设定通过。面板首次挂在旧夹具的菜单断言，换已发布夹具复跑通过，生产代码未改。Windows 覆盖 46 项的首轮哈希与实际安装前置哈希吻合，简报、调度和工作队列未进入覆盖包。上级 `feiyue-windows-rollback-baseline.zip` 从实际目录留存 30 个既有原文件并逐项读回；另 16 个新增路径见 `selftest-r2-package.json`。核对正式实例 PID 12220，16:37:39 JST 启动，原路径及 /infoguide v4 均一致。

准备阶段完成。生产部署、安装、Git 推送、人工 Access 效果验证及花园登记均未执行。生产范围和合并批次花园登记等待用户决定。第三方独立审核未执行。

### 生产授权与花园预审 · 2026-11-21 JST

已取得三端生产部署许可。用户在确认取消五小时接口冷却属于候选后明确回复「部署，需要登记」。授权范围为主站、订阅 API 和 Windows 绯月，发布顺序、数据影响和回退方案沿用两轮自测。七天报纸排除。

正式绯月 REST 指南核对为 v4，线上花园结构同步通过，修订 137，结构新增 0 项。合并登记意愿已确认。花园演练预计新增部署 #69、明细 #143 至 #147，分别更新日记 #3（3.0→4.0）、随手记 #36（6.0→7.0）、鱼与熊掌 #56（2.0→3.0）、绯月任务链与自动登记 #58（6.0→7.0）、绯月（桌面精灵）#61（18.1→19.1）。项目与功能定义、种子、改善、Bug、关系、平台、数据源和既有历史无需修改。演练包留在临时目录。真实发布结果明确后以实际版本和时间重新生成精确清单，待用户明确确认整批内容再提交 SQL、调用正式本机 REST 写一次。

### 实际发布及花园回执 · 2026-11-21 JST

主站 `07dc0532-6937-48d1-8521-305a50899d77` 于 18:07:31 JST 上线，订阅 API `417c7b9f-504c-4772-8bd7-a99fe583bb00` 于 18:08:14 JST 上线。两端均为 100% 流量，42 个和 14 个绑定逐项一致。无生产数据迁移或配置变更。Windows 于 18:08:54 JST 重启，18:08:55 JST 核对 46 项文件、安装进程 17084、轮询配置、13 个历史批次和 REST v4。直接载入正式安装模块的隔离 Electron 质问回归通过。Access 线上效果待用户截图。

用户收到带实际版本和时间的具体清单后明确回复「确认这份清单」。已确认批次 `feiyue-non-newspaper-release-20261121`，正式绯月配置仓库先提交精确 SQL `bbb41510fe18507f2a5a38ce07e8245c698fbd19`，再向新版 REST 提交一次。18:12:21 JST 回执为 done，步骤 verified，修订 138。新增部署 #69 和明细 #143–#147，最终版本依次为 4.0、7.0、3.0、7.0、19.0。第三方独立审核未执行。

### Git 远端核对与登记签收

花园已独立逐项回读并完成绯月签收，修订 138，部署 #69 和五条明细均已核实。此次已核对以下源码提交与各远端发布分支一致。主站和日记来源共用一个远端，各自使用独立分支。

- myapp `fb6d4e7` · `codex/feiyue-non-newspaper-release-myapp-20261121`
- subscriptions-api `db0d5bf` · `codex/feiyue-non-newspaper-release-20261121`
- Windows `435c5b0` · `codex/feiyue-non-newspaper-release-20261121`
- recordanyting `3d46157` · `codex/feiyue-non-newspaper-release-20261121`
- resourceforlater `f8b3aa2` · `codex/feiyue-non-newspaper-release-20261121`
- diary-attachments `73f593f` · `codex/feiyue-non-newspaper-release-20261121`

## 2026-11-21 JST · 绯月 Windows 七日新闻发布审核

### 用户需求及验收

原始需求是把重复新闻稍作汇总，并保留多次刷新累积的报道。用户将可直接查看的期限由两天改为七天。同一件事跨来源汇成一块，首页先展示最新情况，事件详情再按从旧到新的顺序说明发展。七天前的事件本地归档，每事件保留 50–200 字的摘要、日期和消息来源，按日期分目录、每事一份文件。

首页保持紧凑，普通桌面宽度多栏。选择事件后列表缩为左侧单列，右侧是可主动关闭的详情，窄窗使用详情抽屉。首页和详情分别可回顶部。详情需要有结合时间的详细现状，底部来源默认折叠并可打开原文。RSS 有合适图片时用固定的 192×128 缩略图，按需加载并可放大。需求原文、确认的原型和两轮复审见 [需求变更](docs/REQUIREMENT_CHANGES.md)、[归档设计](docs/NEWS_BRIEFING_ARCHIVE_DESIGN.md) 和 [新闻实现复审](docs/reviews/NEWS_WEEKLY_IMPLEMENTATION_REVIEW_2026-11-21.md)。

### 发布目标和基线

- 只更新本机 Windows 绯月正式版。安装根目录为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。用户资料目录为相对该根目录的 `output/desktop-profile`。当前正式进程 PID 17084，2026-11-21 18:08:50 JST 启动，本机 REST 指南 v4，快捷方式与登录启动项指向同一安装根。
- 上一批 Windows 交付记录为 `435c5b0`，明确排除七日新闻。只读核对到该发布分支 `codex/feiyue-non-newspaper-release-20261121` 的远端分支头为 `afc0bfe1a71c713ad636a8eb75030f23bddd64f1`。本次比较以正式安装文件实测 SHA-256 为准。新闻变更来自 `work/feiyue-combined-heartbeat-20261121/git-desktop/personal-digital-companion`，提交基线 `d700383` 及开发树中的新闻改动。纳入范围由白名单限定。
- 候选版本 `92be3d7d8d0f` 是 39 个差异文件及其基线、候选 SHA-256 清单的摘要。20 个运行文件、19 个测试和文档等伴随文件。完整路径和散列见 [release-manifest.json](docs/reviews/NEWS_WEEKLY_WINDOWS_RELEASE_MANIFEST_2026-11-21.json)。本审核记录单独按历史版本和新段落内容核对。Git 源码同步应沿正式 Windows 发布基线单独提交新闻差异，构建产物由源码复现，逐项核对远端提交。当前尚未提交或推送本次发布。

### 行为变化和文件

| 变更 | 之前与候选行为 | 文件 |
|---|---|---|
| RSS 与本地累积 | 旧版主要显示最新期次。候选沿用免费的 RSS，正常 720 分钟一次，最多回看 72 小时做增量采集，结合本机已有数据按事件累积七个东京自然日。归并跨源转述，同一转述不推进事件时间。 | `desktop/news-briefing.mjs`、`desktop/news-history.mjs`、`desktop/source-updates.mjs`、`workflows/comfyui/news_watch.py` |
| 新闻总览和事件详情 | 由标题报面改为新闻事件总览。总览按最近进展排序，详情先讲现状，再按东京时间从早到晚显示进展、配图与底部来源。展开详情、收起、移动窄窗及两处回顶部独立生效。 | `desktop/news-layout.mjs`、`desktop/news-panel-{host,ui}.mjs`、`desktop/news-panel-preload.cjs`、`desktop/news-panel.{html,css}`、`desktop/news-weekly.css`，及同名的 5 个前端构建产物 |
| 摘要与配图 | 结合每个节点的事实和时间组织现状。沿用本机模型，数值与时间缺乏足够来源证据时保留有据摘录。RSS 无图的事件正常展示。使用延迟加载和分开的缩略图、放大图请求。 | `desktop/news-editor.mjs`、`desktop/shell.mjs`、`desktop/news-panel-host.mjs`、`workflows/comfyui/research_preview.py` |
| 旧闻归档 | 旧版轮询不保留跨期事件档案。候选在轮询时把已过七天的事件写入 `output/desktop-profile/news-archive/YYYY-MM-DD/<事件ID>.md`。写盘并成功提交后才从活动记录移出。写盘失败或证据不足以形成合格摘要时保留本地记录待重试。 | `desktop/news-history.mjs`、`desktop/news-briefing.mjs`、`desktop/reminder-checks.mjs` |
| 验证和需求留痕 | 增加正式新闻模块测试、Electron 测试图片、已确认原型和复审记录，补齐使用说明。 | `agent/tests/news-briefing.test.mjs`、`tools/test-news-panel-electron.mjs`、`tools/run-electron-check.mjs`、`tools/news-fixtures/spot-nasa-jpl.jpg`、`prototype/news-weekly/`、相关新闻设计、界面及开发文档 |

### 数据、配置和兼容性

本机 `reminder-checks.sqlite` 启动时增建 `news_events`、`news_event_urls`、`news_history_migration` 和 `news_poll_state`。旧刊由 `news_briefing.latest` 迁入一次，保留旧表和已收录去重记录。安装前只读检查 `PRAGMA quick_check` 为 `ok`，存在一条旧简报记录，正式新闻轮询已启用、间隔 720 分钟。本次保持其实际轮询设置。七日内容按本地现有记录和后续增量逐步积累。已被旧版刷新覆盖的刊次无现成副本可恢复。发布时间和存储格式保持现有语义，界面和归档使用 JST。

Cloudflare、主站、生产云数据库迁移、外部鉴权配置、正式快捷方式、开机项、模型文件及用户偏好改动均无。当前阶段仅备妥候选包、构建和验证。安装和验收尚未发生。

### 实际检测及未完成验证

- `node tools/build-desktop.mjs` 成功生成候选桌面资源。候选和安装基线按 SHA-256 对照，只覆盖白名单内差异。
- `node --test agent/tests/news-briefing.test.mjs tools/test-poll-settings.mjs` 通过 21 项候选测试。覆盖七天累积、旧刊迁移、来源、摘要数值和时间边界、归档失败及重启幂等、轮询配置。
- `python -B tools/test-skills.py` 在候选通过 4 项。开发树的完整新闻复审及更广的测试数字见实现复审记录，两处测试树基线不同。
- 使用共享的正式 Electron 二进制执行 `tools/run-electron-check.mjs tools/test-news-panel-electron.mjs`，隔离用户资料目录，通过新闻 IPC、三节点四来源、详细现状、折叠来源、双尺寸真实 JPEG 解码、桌面/窄窗布局、归档入口、刷新和重开操作。截图位于候选旁的 `e2e/`，为隔离数据。
- `node --test tools/test-reminder-checks.mjs` 中旧测试期待每页 20 条，正式安装基线和候选均为每页 8 条。`tools/run-electron-check.mjs tools/test-desktop-shell.mjs --garden-api` 在两份代码均停于第 117 行的旧托盘菜单断言。保持现行复盘和托盘设计。
- 对两份树执行 `node --test --test-timeout=12000 'agent/tests/*.test.mjs'`。候选 260 通过、23 失败、2 取消、2 跳过，安装基线 246 通过、23 失败、2 跳过。两份树失败用例名称一致，`pending-poller.test.mjs` 均未自行退出，已结束相应隔离测试子进程。两个并行超时的花园用例随后用 `--test-concurrency=1 --test-timeout=35000 --test-name-pattern='独立调用方仅凭|导入进度前缀后'` 单独复跑，两份树均 2 项通过。排除 `garden-first-use.test.mjs`、`local-rest-garden.test.mjs`、`balanced-local-model.test.mjs` 的同组对照，候选 249 通过、19 失败、2 跳过，基线 233 通过、19 失败、2 跳过。全量回归仍有基线红项。
- 先前开发验证 Google News RSS 样本得到 159 条报道，无 `imageUrl`。实际 RSS 配图到达和真实模型生成仍缺证据，现有模型回退和图片界面用隔离输入验证。正式库只读核对通过，实际迁入和正式重启验收待部署后核对。第三方独立审核未执行。

### 安装、恢复和发布后核验

1. 获得本次安装重启的明确确认后，按清单重验已安装旧文件和候选文件散列，核实正式 PID、启动目录、资料目录、本机指南、轮询设置和活动任务状态。对将替换的文件和历史审核记录做散列备份，对本机提醒 SQLite 做一致性备份，保留同目录归档。任何基线变更先停下核对。
2. 正常退出正式绯月并等待释放本机 REST 端口。写入根目录审核记录，按白名单逐文件安装，按散列逐项复核，再经现有正式入口启动。媒体资源、模型和资料目录按原样接续。安装失败只恢复本批已替换的旧文件和新路径，验证恢复散列，再启动旧版。旧数据由加法迁移保留，发生 SQLite 故障时先保全现场，再以一致性备份作恢复依据。
3. 核验新进程与启动时间、安装路径、REST v4、既有批次、原轮询设置和新闻库 `quick_check`，核对迁移标记及事件数量。确认打开正式新闻窗口，抽验事件详情、来源及关闭操作。待真实后续 RSS 到达再核对有图新闻和历史跨轮累积。将实际退出、启动、运行检查和 Git 提交与回读记录追加到本文件及开发纪要。
4. 本次部署许可待确认。花园登记意愿待单独确认。若同意，再只读核实线上结构与实际现状，提供具体清单供确认。获得清单确认后，按实际发布结果生成精确 SQL 并先提交 Git，再交给重启后的正式绯月 REST 一次，记录批次和回读回执。


### 绯月 Windows 七日新闻实际发布 · 2026-11-21 JST

用户回复「确认」，授权按审核记录安装并重启本机绯月。花园登记未获单独授权，本次无登记、花园 SQL 或外部部署。

正式绯月于 18:46:55 JST 启动 PID 38364，18:46:59 JST 核验完成。旧 PID 17084 正常退出。20 项运行文件与 19 项伴随文件的内容摘要逐项一致，使用原安装入口和数据目录。安装前已保留替换项原文件和一致性的本机提醒库副本。

本机 REST 指南 v4 可用，保留 14 个历史批次。正式 `reminder-checks.sqlite` 完整性检查通过，旧简报保留 1 行，迁入标记 1 行。回读 311 个事件和 316 个来源索引，正式新闻轮询继续每 720 分钟且启用。新闻库最近一次刷新为 16:38:41 JST。当前累计事件中 RSS 未提供配图。真实后续配图和本机模型生成待验证。

从已安装目录用隔离资料运行 `tools/run-electron-check.mjs tools/test-news-panel-electron.mjs` 通过，覆盖 IPC、累积、详情、来源、缩略图与放大、归档入口、刷新及重开。用户停止了 Windows 桌面控制，正式新闻窗口手动操作未完成。

发布标识 `92be3d7d8d0f`。Git 在上次已发布 Windows 分支的 `afc0bfe1a71c713ad636a8eb75030f23bddd64f1` 上建立独立发布分支，提交仅包含本次新闻源码、测试和审核记录。已推送至 `codex/feiyue-weekly-news-release-20261121`，远端回读核实源码提交 `91f14e8601988090603b9221e71546d16a2fac3a`。从独立 Git 工作树构建，20 个运行文件与本次安装清单的 SHA-256 一致，新闻及轮询专项 21 项通过。

### 绯月 Windows 七日新闻花园登记回执 · 2026-11-21 JST

用户查看完整清单后回复「确认」。本地 SQL 留痕提交为 `c3705112c931f3f1464241a903b3e556f6944152`。先提交再通过正式绯月本机 REST 入队一次，批次 `feiyue-weekly-news-release-20261121` 于 18:59:41 JST 完成。独立只读回查确认网页角色组件 #16 下绯月（桌面精灵）#61，发布 #70、明细 #148，版本 19.0 → 20.0，数据修订 140 → 141。归属、实际发布时间、说明和版本字段逐项一致，唯一发布标记核对通过。

确认摘要 `b65705afd19aca3a01802f5b34114cccc172f07ec5b23ba3d60939e0ce3cf1c8`。同一登记清单与 SQL 的 Git 对象散列已复核，确认记录及独立回执随它们推送到主项目远端 `codex/feiyue-weekly-news-garden-20261121`（`a515a845841be34b3afaf45e7d32315d35e357e9`），并回读一致。正式绯月最终回执已签收。

## 绯月本地优先交互 · 2026-11-21 JST
用户要求先部署、部署记录后补，并明确本次无需再确认。服务端 subscriptions-api 从 417c7b9f-504c-4772-8bd7-a99fe583bb00 发布向后兼容的模板 GET、候补和最终复审。Windows 原路径、原配置启动。主站页面无需发布。验收为本地生成日记、按类型重做、候补择优、确认前零写入、确认后一次写入、保留现行新闻入口与历史技能。基线为 Windows 8912cca0320e3034e78436e4eb59ef36b7370965 和 API c683e93027947298e1d1ce3e746ca7fb063d269e，桌宠逐文件另与实际安装版比较。
部署清单及每项前后 SHA-256 见同目录 local-first-release-manifest.json。桌宠涉及 73 项，API 涉及 3 项。桌宠主进程和技能依次处理主力、9B、云端及复审，拒绝少项、迟到和未确认提交。API 兼容原 POST，新增只读 GET 和受限工作类型。数据库迁移、历史回填、配置及绑定新增均为无。
开发版 368/368、技能 19/19。合并后的候选登记、交互和新闻 60/60、API 41/41、技能 19/19、桌面构建与壳、7 面板、真实 0.8B/9B、Worker dry-run 均通过。旧正式分支的全量回归含历史测试问题，基线对照单列。真实外部供应商及 Access 线上交互待用户截图确认。第三方独立审核未执行。
发布前重读流量旧版本与文件前像，发布 API 后核对 100% 流量和原 14 项绑定。桌宠备份将替换的程序，等待正式实例空闲后正常退出，按清单原子替换并按原参数启动；逐项验算散列，核对 PID、端口、原资料目录和历史批次。失败时按前像恢复本地覆盖文件，云端可回到上述原 Worker 版本。花园数据待后补清单和用户确认。发布结果及 Git 回执按实际操作补记。


### 本地优先交互 · 正式发布回执（2026-11-21，东京时间）

- subscriptions-api 于 19:19:30 发布，版本 `e4d0f6d0-bf33-4058-a904-ea9fbba195c3` 承接 100% 流量。部署前后 14 项绑定一致。本次数据库迁移及回填为无。
- Windows 首次重启出现模块加载错误。核实桌宠入口的 114 个本地模块，正式目录缺少已有源码 `agent/assistant/probe-reply.mjs`。补齐后正式入口可加载，19:26:02 核实 PID 24632 与原快捷方式、原资料目录及本机 REST v4 监听一致。最终安装清单共 74 项，增加的第 74 项为上述依赖，如回退此次桌面发布，应随本次新增文件移除。初次替换前的程序保存在 `install-backup-20261121-191954`。
- 读取到原资料目录的 15 条批次，SQLite quick_check 通过。引导技能 2.8，登记技能 1.7。对正式版代码使用隔离数据库、合成输入和真实模型，日记本地生成及复审通过后云端调用为零，确认后仅一次写入。长 TXT、混合登记、云端不可用时 9B 候补经复审交付，均通过。
- 修复后第一轮核对安装文件、实际入口、实例、技能和上述四个隔离真实模型场景。第二轮再跑 `node --test agent/tests/local-first-interaction.test.mjs agent/tests/registration-flow.test.mjs agent/tests/screen-question-host.test.mjs`（41/41）及隔离 workerd 元数据、候补、失败和复审路由，均通过，两轮均无新增问题。
- 此前专项 60/60，API 41/41，技能 19/19。发布分支全量对照为基线 335/360（21 失败、4 取消），候选 357/380（19 失败、4 取消）。剩余失败与取消用例在旧基线已出现。未验证真实外部云模型供应商或 Access 线上界面，线上效果待用户截图确认。花园发布登记按用户指示后补。

Git 代码回执：发布提交 e10f7b32a86f220b14b50a8dadc1c4856d3b1bb4 已推送到 origin/codex/feiyue-local-first-desktop-20261121，并经 git ls-remote 核对一致。


## 已知回归清单补发（2026-11-21，JST）

用户要求先记录问题，再发布并进行花园登记。本次追加 docs/KNOWN_ISSUES.md 的 23 项逐项证据和本审核条目。来源为正式发布分支 2617439 及基线、候选测试日志，按用例名称与分类比对，19 失败、4 超时在旧基线均有同名同结果。实际安装目录 74 项程序与技能文件摘要全部匹配。配套 API e4d0f6d0-bf33-4058-a904-ea9fbba195c3 已核实承接 100% 生产流量。此次发布范围为问题清单和审核说明，无运行文件、数据、配置变化。发布方式为在正式安装目录追加并回读上述文档，与 Git 发布分支同步。回退可单独撤销本节及问题清单本节。业务行为、已知限制和待用户截图确认项见上一节。用户已授权发布及登记意愿，花园最终清单须单独确认。第三方独立审核未执行。


花园登记回执（2026-11-21 19:41:52 JST）：用户确认批次 feiyue-local-first-release-20261121。部署 #71、明细 #149 已登记为发布成功，归属网页角色组件 #16 → 绯月（桌面精灵）#61，版本 20.0 → 21.0。绯月回读 done，1/1 步骤 verified，花园修订 141 → 142。清单提交 e57cbebfd0d9633fbbb5e98c8023c3c7eeb223d5，确认摘要 f544f3d0afdeeb4226e2206ba1d065318427119854c17048d7ba06517218169e。

## 2026-11-21 JST · 绯月对话明细与模型档位 Windows 发布审核

### 用户需求、范围和基线

用户要求修正明细断句及发言重复，普通交互默认 Aggressive 9B，显存紧张时用 4B 或 2B，升级候补为标准 Qwen3.5-9B，直连不变。随后要求更新 Windows 正式绯月，并登记一条版本号不变的桌面精灵部署。验收核对完整回复能归档、旧长段和独立的问题回显不会重复出现、上一轮上下文及复述请求可继续使用、模型降档和直连行为与要求一致。详见[需求](REQUIREMENTS.md#2026-11-21-jst--对话明细与模型档位)和[开发复核](docs/reviews/CHAT_DETAIL_MODEL_REVIEW_2026-11-21.md)。

目标为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，保留原 `output/desktop-profile`。准备时监听 PID 34580，19:33:09 JST 启动，回环 REST v4 和桌面快捷方式、登录启动项及实际进程命令行均指向同一安装。参考上次发布源 `e10f7b3`，以实际安装文件的 SHA-256 为最终前像。用开发提交 `2e215d2` 与其父提交计算本次差异，三方合入 Windows 安装基线，保留问答宿主原有独立修改和七日新闻路由。候选复测发现独立问题回显，补丁及回归在当前工作区的 `desktop/chat-output.mjs` 和 `agent/tests/local-first-interaction.test.mjs`。候选共 12 项程序和技能文件，完整前后散列见[安装清单](docs/reviews/CHAT_DETAIL_WINDOWS_RELEASE_MANIFEST_2026-11-21.json)。清单 SHA-256 为 `6384a329c293ecbd88ffd01f6657463d52d3156a2e75f52c5dfbf9ac3827762d`。

### 文件与行为

| 变更 | 原行为 | 候选行为 |
| --- | --- | --- |
| `desktop/screen-question-host.mjs`、`desktop/chat-output.mjs`、`desktop/interaction-work.mjs` | 普通口语字段上限 160 字，生成可在句中结束。旧长段或新问题回显可进入复审和归档。 | 使用模型输出预算及完整 JSON 校验。旧长段复用触发重写。单独成段的逐字问题回显可移除，后续回答保留。用户明确要求复述时保留原话。 |
| `desktop/balanced-local-model.mjs` | 普通交互优先 2B，资源不足可选 0.8B。升级候补使用 Aggressive 9B。 | 主力优先 Aggressive 9B、4B、2B，GPU 忙或不可用可选 CPU 2B。升级候补用标准 Qwen3.5-9B。直连沿用 Aggressive 9B 原路径。 |
| `skills/feiyue-interaction` 与 `skills/personal-conversation` 下的两份源说明、两份索引与四份快照文件 | 引导版本 2.8，对话版本 1.6。 | 引导版本 2.9，对话版本 1.7。与现有七日新闻转接和直连模型指令兼容。 |

数据库迁移、历史回填、配置变更、Cloudflare 或主站程序发布均为无。保留既有资料、资源、模型、账户、原档案、快捷方式和开机项。历史归档已缺失的句尾无法由此次更新补写。内置技能用自身版本维护历史，花园的功能版本单独由花园计算。

### 检测、风险及待验证

- 在隔离候选执行 `node tools/build-desktop.mjs` 通过。当地 `node --test --test-reporter=spec agent/tests/local-first-interaction.test.mjs agent/tests/balanced-local-model.test.mjs agent/tests/memory-archive.test.mjs` 通过 25 项。另加正式基线保留的 `screen-question-host.test.mjs` 时，候选有 3 项旧断言失败。隔离旧基线按同名复跑，图像确定性、网络摘要及旧登记时序 3 项均复现，详见候选与基线测试日志。技能用 `PYTHONPATH=G:/selftool/WebCharacter/tools` 执行 `python -B tools/test-skills.py` 通过该基线的 4 项。
- 第一次真实隔离试跑加载 CPU 2B 和标准 9B，发现 2B 偶尔会在回答之前独立重述本轮问题。先报告，再补本轮输出处理和回归。终轮通过 `electron.exe tools/run-electron-check.mjs output/chat-model-smoke.mjs` 重放合成问答。CPU 2B 的最终回复不含开头的问题回显，完整归档并通过复审。标准 CPU 9B 正确读取合成材料中的暗号。开发树终轮 `node --test --test-reporter=spec 'agent/tests/*.test.mjs'` 393 项通过、3 项可选契约跳过。未改界面文件。显存分档和直连行为由专项回归核对，正式实例实际重启待许可。
- 风险重点为当轮生成与复审一致、候补换档、正式版独立问答接线和既有新闻入口。正式进程、自然对话效果和用户界面须在授权安装后另外核对。未执行第三方独立审核。

### 安装、回退及版本登记

1. 收到针对本清单的明确许可后，再核验 PID、正在执行的正式任务和实际文件前像。只备份和替换清单中的文件及审核纪要。通过正常退出流程等待对话和在途任务处理完毕，确认旧 PID 退出及端口释放，从原快捷方式参数启动新进程。逐项验证 SHA-256、PID 和启动时间、原资料目录、REST v4、历史批次及隔离对话。若失败，按清单恢复原文件并移除本次新增项，再从原入口恢复并核验。完成后补记实际时间、结果和 Git 同步状态。
2. 花园登记意愿已经确认。线上结构同步成功，新增结构对象 0。授权只读核对修订 142，网页角色组件 #16 下唯一目标绯月（桌面精灵）#61，当前版本 21.0，最后部署 #71、明细 #149。现有花园 `store.mjs` 以实际关联部署次数计算主版本。正常新增一条会算成 22.0，仅让明细版本前后相等也会改变功能显示版本。已确认目前没有不计版本的新部署字段。保留 21.0，未制备会升版的写入包，也未提交 SQL 或调用写入接口。后续如获得能同时满足新增记录与版本不变的方案，须按实际安装结果重新制单并取得具体内容确认。种子、功能定义、改善、Bug 和既有部署均无需更改。
3. 用户查看候选审核后回复「提交」。按此前更新指令执行本机正式安装及受控重启，花园保持 21.0。已执行线上结构同步和只读核对。生产记录写入尚未执行。第三方审核未执行。

### 本次实际安装与验收

2026-11-21 21:02:52 JST，正式绯月从原应用路径启动。旧 PID 20312 正常退出并释放回环端口，新 PID 11896 使用原资料目录。21:02:52.987 JST 核对 12 项程序和技能、两份审核文件、快捷方式、登录启动入口、回环 REST v4、原轮询配置与 16 条历史批次。任务资料只读完整性检查为 ok。程序前像及原审核纪要在 `G:/selftool/WebCharacter/personal-digital-companion/output/chat-detail-release-20261121/install-backup-20261121-210243`，本机回执和复测日志同在该发布工作目录。

以同一 Electron 及实际安装目录调用隔离模型测试。CPU 2B 接续回答并复审，归档无开头的逐字问题回显。标准 CPU Qwen3.5-9B 从合成材料准确给出暗号。从上一正式源码 `8d78eb2` 单独准备本次发布分支，25 项交互、模型分档及归档回归全部通过。自然对话和用户日常使用效果待观察。此次仅发布 Windows 桌宠，无 Cloudflare 发布和数据库迁移。花园未写入或增加部署记录。完整保持版本和新增关联部署的方案仍待花园支持。

### Git 同步与花园回读

发布源码提交 `5aacfe8f04be6695fe846f2665faf84c7caa2bdd` 已推送并回读 `origin/codex/feiyue-chat-detail-windows-20261121`。提交中的 12 项程序与技能与安装候选逐项核对一致，Git 按仓库配置规范化两份技能索引的换行。发布后独立只读回查花园修订 142，绯月 #61 仍有 21 次部署，最新 #71。本次无花园写入、SQL 提交或登记批次。

## 2026-11-21 JST · Windows 绯月持续听写、自动校正和手动朗读发布审核

状态为隔离候选验收完成。用户回复「安装」，已授权本机正式安装及受控重启。第三方审核未执行。用户同意准备花园登记，实际清单和写入待确认。

### 需求和验收标准

原始要求包含「使用gpt-sovits就行，加载到绯月的气泡上，语音播报不用自动生效。语音录入放按钮就行」及「语音录入要加在所有允许我输入超过20个字以上的输入框上。且输入后需要自动进行ai修正，矫正明显的错字和无意义或者连续的嗯，啊，这个，哪个之类的口语停顿词」。完整原文及范围见 [BUBBLE_VOICE.md](docs/BUBBLE_VOICE.md)。验收包括按按钮持续录音、音频依次处理、停下自动整理、手输文字与有效指代和数字保留、录音与播放仅发生在用户操作后、稿件仍可编辑并由用户提交。覆盖气泡、随口登记、补充与确认的固定和动态字段、此刻所想、设置的搜索和资源改名。朗读使用本机 GPT-SoVITS，回复旁点击才按自然停顿接续朗读。

### 目标与基线

待发布项目为绯月桌宠 Windows 本机正式版。桌面快捷方式内嵌目标、登录脚本和正式进程均指向 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/desktop`。核对时运行进程 PID 为 11896，启动时间为 21:02:49 JST。Electron 二进制为已有 WebCharacter 桌面依赖。候选来源为本仓库 `personal-digital-companion` 在 `067bfd5` 之上的语音改动，算法来源为已验收的 `voice-chat-lab`。复制实际正式安装的源文件和已构建资源，排除正式资料库，链接现有只读使用的 GGUF 和运行依赖。候选修改前 12 个既有源文件逐字比较与正式安装一致。以 [voice-release-files.json](voice-release-files.json) 的逐文件安装前和候选 SHA-256 为精确差异，新增文件的旧摘要为 `null`。完整清单为 21 项源码和 13 项构建资源。

### 实际改动与影响

- `desktop/dictation-host.mjs`、`dictation-preload.cjs` 和 `dictation-ui.mjs` 提供公共听写。原方框可键入，此后长文本框有麦克风按钮，以信任的本机主框架及点击开启的录音会话控制麦克风。停止后用已有本机交互模型校对本次听写，检查数字和可信文本变化，失败时保留收齐的原听写。已有草稿和手动提交语义延续。
- `desktop/bubble-voice-capture.mjs`、`bubble-voice-processor.mjs`、`bubble-voice-segments.mjs`、`bubble-voice.mjs` 和 `bubble-voice-worker.py` 从试验保留停顿和 8 秒以内的音频分段。Paraformer 配套本机标点与 VAD，GPT-SoVITS V5 Turbo 生成 30～50 字一段的朗读，保持短句边界以应对长文本。播放当前段时预取下一段。Python 进程按点击加载，朗读结束后释放。
- `screen-question-host.mjs`、`screen-question-preload.cjs`、`screen-question-ui.mjs`、`screen-question.html`、`screen-question.css` 和 `bubble-voice-ui.mjs` 负责气泡轻量按钮、回复全文、仅手动朗读和停止。`registration-ui.mjs`、`registration-review-ui.mjs`、`scene-ui.mjs`、`settings-ui.mjs`、`feiyue-surface.css` 接入其它文字字段并保持面板样式。`shell.mjs` 和 `source-updates.mjs` 接入生命周期和构建分发，已生成运行页所需的 13 个资源文件。
- 业务数据库迁移、历史回填、云端及 Access 配置、自动启动参数、云端 API、花园 REST 路由变化均无。使用既有本机 `GPT-SoVITS-v5-20261006` Python 和中文参考音色。新建可重建的本机资料子目录 `voice-runtime/` 存放推理设置。用户没有配置麦克风时有状态反馈。Windows 实体麦克风及扬声器由用户正式版试用确认。

### 实际检测与复核

- `node work/prepare-feiyue-voice-candidate.mjs` 构建隔离候选成功，运行模板依赖注册同步。`node --check`、Python 语法检查和 `git diff --check` 通过。开发区 `node --test agent/tests/screen-question-host.test.mjs` 11/11 通过。
- `work/feiyue-voice-candidate/voice-check.mjs` 在隔离真实 Electron 运行。无点击许可时麦克风拒绝，摄像头拒绝。气泡以模拟麦克风调用真实 Paraformer 并边录边回填，停止后真实本机模型自动整理。纠正样例由「嗯嗯，啊，那个，我想参加明天早上9点的会意，这个，嗯嗯，我先记下来。」得到「我想参加明天早上 9 点的会议，我先记下来。」。手输前缀保持。回复出现后保持安静，点击后实际 GPT-SoVITS 播放并接续两段，第二次点击停止。逐窗核对一个气泡输入、一个登记框、四个固定及动态补充框、一个场景回复、两个搜索框及 80 字动态改名框。
- 首轮发现气泡录音依赖初始化顺序错误，已修复并由实际录音复测。后检补充选中文本遇空听写的保护。最终 `voice-check.mjs --selection-qa` 验证空听写完整保留选择前原文。内联断言通过，覆盖数字变化的拒绝、有意义指代文本的保护、空填充词和明显错字。按停止规则无语音功能待修问题。
- 旧安装随包的 `screen-question-host.test.mjs` 三条失败在未改动的安装基线逐条复现：旧菜单路径、网查提示、旧登记路由期望。旧标题栏脚本在候选和未改动基线均因将 `menu.html` 当常规单标题栏窗而失败。旧 `test-desktop-shell.mjs` 在两者均依赖已改名的「特殊菜单」而停止。开发区同名 shell 脚本另有既有「新闻简报」菜单清单期望差异。用开发区当前 `test-panel-titlebar-electron.mjs` 在候选执行，七个面板、深浅色、窄屏原生标题栏、状态与热加载通过。以上基线失败列作已知问题，未计作通过。

### 风险、回退和安装后验证

首次模型加载耗时，录音分段先留在内存，校正遇本机模型不可用或输出校验失败时保留已识别结果并显示状态。长时间录音的实体环境、不同音色与识别质量以用户试用为准。朗读资源不足时按测试采用 CPU，停止或关闭释放工作进程。

授权后复核实际进程、路径、版本及 34 项前值 SHA-256。若任何旧值漂移，重核差异后再请求变化范围的确认。确认正式绯月无在途任务和录音，沿其受控重启机制等待收尾并备份将被替换的文件。只安装清单里的 34 个运行文件，并保留发布审核历史。安装完成后确认新 PID、加载路径、快捷方式、登录目标和文件摘要。核对实际气泡语音输入、停止后校正、回复默认安静和手动朗读，再看其余文本框按钮。问题发生时停新进程，恢复旧文件并移除本批新增运行文件，重启原入口并核对相同摘要，保留现有用户资料。

本次安装已授权。线上结构同步通过，只读确认花园修订 142，归属项目 #16、功能 #61，当前 21.0、最近部署 #71，未匹配到重复记录。发布后按实际结果制单并交由用户确认。实际版本、完成时间、正式验收、Git 提交、推送及花园回执待后续记录。

### 2026-11-21 JST · 忠实听写校对增补

用户补充「我需要你再整理我的发言时，会主动矫正我没提到的口语常见录音问题并尽量保留我的措辞和内容前提下去除发音记录的问题」。本次验收以修正明显口语记录问题、保留说话人原词和内容为准。只修改清单中的 `desktop/dictation-host.mjs` 和候选说明。既有安装目标、流程、权限、业务数据与回滚方式沿用本节前文。增强后的 SHA-256 见同一 `voice-release-files.json`。

- 先针对明确的孤立停顿音、代词头部重字和「会意纪要」的明确搭配做少量修正，再调用现有本机 AI 检查其它明显问题。模型校对的范围包括无意义重复、同音误识、错误断句及跨段断行。数字及时间写法、否定、估计程度和明确引用均参与短段校验。有歧义时保留原话，模型不可用时保留可用听写。
- 第一轮实际本机 2B 太保守，漏修三例。第二轮加入前置清理后保留了指代和有意强调，也清除了重起与停顿，但仍漏改「会意纪要」。第三轮增加明确搭配和引用保护，并在只针对本次修改的范围内复测。
- 使用候选的 Electron 执行 `work/feiyue-voice-candidate/dictation-cleanup-check.mjs`，实际 CPU 2B 的五条样例均通过。例如「我我先看一下会意纪要，嗯嗯，下午三点再发给你。」整理为「我先看一下会议纪要，下午三点再发给你。」。其它样例验证断行合并、保留「特别特别」、「这个文件」「哪个版本」「先别发」「大概」、「会意一笑」和明确引用的「会意纪要」。Node 内联断言检查 16 组合成守卫或回退案例，覆盖数字和时间变更、明确引用、意义上的重复、单独的「嗯？」和「哈哈。」以及模型不可用。`node --check`、`git diff --check` 通过。
- 模型和确定性规则依据有限样例验证，个别同音词或语意不明的情况会留在输入框供人复核。Windows 正式安装和用户录音的语料验证待执行。用户已授权安装。花园具体内容授权待实际结果及完整清单。
- 重建时剥离同行工作区的其它修改，恢复此前语音候选的精确文件；正式基线与候选共 34 项逐一通过清单摘要复核。

安装清单 SHA-256 为 `39238f4d0de2ad913af7bc409c13b6daf65b833bf26c6f8b4c4bc1b840c923e2`。回退备份包含原有运行文件及审核文件，不复制资料或令牌。配套发布证据包含审核记录、同根目录清单和语音说明。

### 实际安装、功能复核与花园回执

2026-11-21 23:43:08.593 JST，Windows 正式绯月从原入口受控重启，PID 11896 → 15148。23:43:11 JST 核对 34 项运行文件 SHA-256、3 项审核资料、快捷方式、登录项、回环 REST v4、原资料目录及 16 条历史批次。任务数据库只读完整性校验通过，轮询配置一致。版本标识 39238f4d0de2，安装前文件备份位于工作区 work/feiyue-voice-candidate/install-backup-20261121-234255。无业务数据库迁移与 Cloudflare 部署。

隔离 Electron 从正式安装目录加载模块。首轮模拟麦克风 35 秒内未回填，复测定位首次 Paraformer 推理约 90.3 秒，热态每段约 0.84～0.98 秒。随后验证录音中分段回填、停止后自动整理、手输前缀保留及无点击时麦克风拒绝。最新例句「我我先看一下会意纪要，嗯嗯，下午三点再发给你。」得到「我先看一下会议纪要，下午三点再发给你。」。另一例中模型漏改「会意」并保留部分停顿词。实体麦克风和扬声器待用户试用。

用户已确认 #72 与 #150 的花园清单。批次 feiyue-windows-voice-20261121，SQL 提交 fe679dfd8881d35ebfeab0ee38289d45575e72b5，审核摘要 43afda26b96cfb587b2315b4870a72b7d435a6629d8022e6bdc2926a1c1950ee。2026-11-21 23:49:44.410 JST 绯月回执 done，步骤 verified，线上修订 143。部署 #72、明细 #150 归属项目 #16 及功能 #61，版本由 21.0 更新为 22.0。发布登记元数据免做整库备份。第三方审核未执行。

从正式安装目录单独复测 GPT-SoVITS，收到回复时未启动播放，点击后实际生成并接续播放两段，再点击停止。气泡、随口登记、补充与确认、此刻所想和设置面板的长输入入口均经隔离检查。未在正式资料中发送测试对话。

独立回读线上 #72 与 #150 的完整字段一致，绯月于 2026-11-21 23:51:23.953 JST 签收批次。花园主仓库 844 项测试及 Wrangler dry-run 均通过，SQL 提交 fe679dfd8881d35ebfeab0ee38289d45575e72b5 已推送并回读远端 main。

绯月语音源码 b0ac380c29a9e54d878d078d571ba562ff45e860 已推送并回读专用分支 codex/feiyue-windows-voice-20261121。21 项运行源码与正式文件在 Git 换行规范化后逐项一致。

发布回执提交 e2a54b01d35be265320e53039d7816df695a2673 已回读同一远端分支。

## 2026-11-22 JST · Windows 主动专聊与菜单弹窗首击修复

### 范围与验收

用户要求绯月提前准备话题，在 GPU 利用率低于 40% 时发邀请，接受后让文字固定走 CPU、GPT-SoVITS 语音固定走 GPU。完整首段就绪后按自然停顿接续播放，正文每次 50～200 字，支持麦克风和打字，最多十轮，退出后恢复任务。用户要求七条已试听接话都加入，每场随机一条只播一次。另要求核对重启后菜单弹窗首击不显示，并明确选择把「今日任务」「三地天气」的修复纳入这一候选。见 [原始需求与验收](REQUIREMENTS.md#2026-11-22-jst--绯月主动专聊)及[开发注意点](docs/DEVELOPMENT.md#windows-重启后菜单弹窗首击可见性)。

### 目标、基线与变更

目标仅为 Windows 正式绯月 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。Git 底座 `39fd098e40ebf7c2c82dd5a6f9944ae98055566e` 加实际安装补丁。已核对正式应用参数和登录项，回环 REST v4 的 PID 为 34600，启动时间 2026-11-22 01:14:50.745 JST，资料目录仍为该安装树的 `output/desktop-profile`。候选以实际安装文件为基线，仅合入 WebCharacter 开发树 `067bfd5` 上本次相关差异。候选位于 `output/private-chat-release-20261122/candidate-OaWg4Q`。

| 范围 | 变更与涉及文件 |
| --- | --- |
| 专聊调度与模型 | `desktop/shell.mjs`、`emotion-initiative.mjs`、`balanced-local-model.mjs`、`private-chat.mjs` 增加待聊、同场随机一次、显卡门槛、两进程复用及任务占用。此前正式版无专聊入口。 |
| 语音与气泡 | `desktop/private-chat-*`、`private-chat.html`、`private-chat.css`、`bubble-voice.mjs`、`bubble-voice-worker.py`、`dictation-host.mjs` 接入专聊气泡、计时、播放和同场听写。普通气泡仍沿用原入口。 |
| 菜单与待处理 | `desktop/menu-layout.json`、`menu-*` 和 `conversation.*` 接入专聊动作及对应入口。构建登记由 `desktop/source-updates.mjs` 更新。 |
| 冷启动首击 | `desktop/panel-window.mjs`、`reminder-review-host.mjs`、`weather-host.mjs` 复用 Windows 可见性补救。之前页面已加载却仍隐藏，候选在同一点击中根据可见性补一次显示。 |
| 资源 | `assets/voice/private-chat` 的固定邀请、七条接话及清单，`assets/desktop-media/feiyue-faces/waiting-b.png` 与构建副本。只合入专聊入口所需头像。 |

逐文件核对采用 [desktop-files.json](docs/releases/private-chat-20261122/desktop-files.json) 中的安装前和候选 SHA-256，共 53 项，其中替换 24 项、新增 29 项。清单摘要为 `96e5b9924c6c0cc1ccc3fd8e826096aed84623845db3959925a4e2662a49dce5`。同期关窗转录及七罪周期菜单头不在本候选。数据库迁移、回填、生产配置、主站或 Worker 部署均无。首次产生待聊时按需写入本机资料目录的 `private-chat.json`，保留既有模型、任务和连接配置。

### 实际检测与待完成项

- 基线隔离复现了今日任务、三地天气首击后 `did-finish-load` 已触发但 `isVisible()` 为假，两处第二击才可见。本地复盘现有补救仍生效。覆盖补丁后，两入口各通过自然冷启动和模拟首次显示仍隐藏的复测。完整候选从两处正式自绘菜单首击可见。
- 隔离候选执行 `node tools/build-desktop.mjs`、`node --check desktop/shell.mjs`、`node --test tools/test-private-chat.mjs`，构建和五项专聊单测通过。开发树的主动行为、轮询和真实任务等待专项 31 项通过。
- 候选运行真实 Electron 的 `tools/test-private-chat-electron.mjs`，覆盖两条接话单次播放、较长接话播完再播正文、菜单连点、听写和崩溃退出。标题栏使用当前测试工具复验通过，覆盖七面板及深浅色。旧版标题栏测试曾把自绘菜单误当带标题栏的普通面板，在加载数据前失败。
- 正式基线与候选各执行 `node --test --test-force-exit agent/tests/balanced-local-model.test.mjs`，各 1 通过、同名 3 失败。原三套旧测试合跑未完成，两个运行日志均已观察到旧任务轮询和模型断言失败，因此本轮没有全量通过结论。候选的专聊和窗体专项通过。开发阶段曾真实验证 CPU 与 CUDA 两轮并驻。本次候选 Electron 使用语音替身，正式重启、真实设备及自然邀请仍待验收。独立第三方审核未执行。

### 发布、恢复与花园预核

用户批准将两处首击修复纳入候选，已表示本次愿意登记花园。实际安装、重启及最终登记清单仍待确认。获准后复核 PID、快捷方式、登录项、53 项前值和候选摘要。确认无正在录音或执行的业务工作，按原桌宠受控重启流程等待收尾。逐项备份旧文件，安装清单后按原入口启动，核实新 PID、应用和资料目录、回环 REST、语音摘要及今日任务和天气单次打开。真实专聊应确认 GPU 门槛、接话只播一次、正文衔接和结束恢复。需要恢复时先正常退出新进程，再恢复本批备份并逐项移除本批新增资产，随后按原方式启动。避免改变原资料目录和凭据。显卡读数无效或余量低时继续待聊。

按正式 REST v4 指引执行 `npm.cmd run db:sync-schema` 和只读 `inspect`，同步新增结构对象 0。核对线上修订 144，归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，版本 23.0，最新部署 #73、明细 #151。本地演算得到成功分支预计新增部署 #74 和明细 #152，版本 23.0 → 24.0，仅登记本次桌宠专聊及两处首击修复。项目、种子、功能改善和独立缺陷条目无需新增。草案在 `output/private-chat-release-20261122`，演算时间不作为正式部署时间。发布后根据真实结果和当时基线生成准确清单与 SQL，给用户确认后先提交 SQL，再向重启后的正式 REST 提交一个批次并回读。未安装、未写生产花园、未执行发布提交或推送。

用户在看到本次发布范围后选择「暂缓安装」。保留可追溯候选、审核和花园预核清单。正式实例、生产花园和 Git 发布状态均未改变。

## 2026-11-22 JST · Windows 绯月与转录登记合并发布审核

### 需求与范围

用户要求汇集合并现有未部署内容并登记花园。按实际正式安装逐项核对后，合并主动专聊及七条随机接话、七罪周期菜单头像、闲时工作反馈、普通对话关窗转录与确认，以及「今日任务」「三地天气」冷启动首击修复。普通语音和原待确认联合更新已发布。两段推理优化、语音模型预热试验及独立原型仍沿开发记录。需求和验收基准见 [REQUIREMENTS.md](REQUIREMENTS.md)、[开发纪要](docs/DEVELOPMENT.md) 和 [转录稳定性复核](docs/reviews/CONVERSATION_TRANSCRIPTION_STABILITY_REVIEW_2026-11-22.md)。

| 改动 | 旧行为与候选验收 | 主要文件 |
| --- | --- | --- |
| 主动专聊 | 独立待聊、低负载邀请。开始后 CPU 文字和 GPU GPT-SoVITS，首段音频完整后开窗。每轮正文 50–200 字，30–50 字自然分段，最多十轮。七条承接句抽一句、只播一次。支持主动结束和异常释放工作位。 | `desktop/private-chat*`、`bubble-voice*`、`dictation-host.mjs`、`emotion-initiative.mjs`、`shell.mjs`、`assets/voice/private-chat/` |
| 七罪头像 | 菜单标题从月印改为本次东京周期头像，悬停或键盘焦点显示真实强度，缺档或缺图时回到月印。保留 A、B 和情绪资产。 | `desktop/menu-*`、`menu.css`、`menu.html`、`shell.mjs`、`assets/desktop-media/feiyue-faces/` |
| 闲时工作反馈 | 显示开工目的和实际完成、暂停、失败结果及耗时。正式工作优先，同一结果可在自主行动日志回查。 | `desktop/{autonomous-audit,configured-renderer,poll-scheduler,reminder-checks,personality-nags,shell}.mjs`、`index.html`、`style.css` |
| 关窗转录 | 普通对话关窗后生成可恢复本机作业。三段同一模型，候选按来源展示并逐条确认。有标题的记录统一为 `[十字以内摘要]绯月助记-YYYY-MM-DD HH:mm:ss`，沿用同一次拟稿。有正文的记录使用固定栏目和尾部红心。确认前不写用户业务记录，确认后以原提交号和已保存的预览参数提交。 | `desktop/conversation-transcription.mjs`、`conversation-history.mjs`、`screen-question-host.mjs`、`task-inbox*`、`task-lifecycle.mjs`、`registration-flow.mjs`、`balanced-local-model.mjs`、`skills/conversation-transcription` 1.7、`skills/feiyue-interaction` 3.1 |
| 首击可见 | 页面已加载但 Windows 第一次 `show()` 仍隐藏时，在同一次点击补显。同一窗实例只加载一次业务数据。 | `desktop/panel-window.mjs`、`reminder-review-host.mjs`、`weather-host.mjs`、`private-chat-panel.mjs`，详见[开发注意点](docs/DEVELOPMENT.md#windows-重启后菜单弹窗首击可见性) |

### 目标、基线及数据库

- Windows 正式树 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，Git 底座 `39fd098e40ebf7c2c82dd5a6f9944ae98055566e`，含已发布安装补丁，上次源码回读 `00c09cd`。实查 PID 34600、回环 REST v4、原快捷方式、登录项及资料目录。开发来源 `067bfd5` 加工作区选定差异。以实际安装文件 SHA-256 为前值，叠入隔离候选后构建。`output/combined-release-20261122/windows-files.json` 共 129 项，75 新增、54 替换，摘要 `b767af5df02701559a1894168de66b279e0d75fcf673fb430c76f417ac15833c`。本机首次使用时创建加密转录 SQLite，原资料库无改表或回填。用户资料、语音模型和凭据不进包。
- 主站 `myapp` 生产版本 `b86d1843-b706-4bdf-b7ec-9742a0180d65`（源码 `b643509`），订阅 API `subscriptions-api` 生产版本 `ba9388dc-a2f1-4766-81a2-824a07d668a0`（源码 `0cd714a`），均已在控制面按时间核对为 100%。候选在 `output/combined-release-20261122/workers/`，以这两个版本的实际发布树为底。子项目先完成分类读取和提醒适配，再同步到主站私有 `CompanionHost.resourceCategories()` 和 API 的登记目录、提醒适配器、种子定义。`worker-files.json` 共五个 Worker 源文件及五份 SQL，摘要 `86e7acc0e136c0240f51da8945913e7c0b864cc25ba97a647341dfc651350727`。配置、已有绑定、依赖、凭据变化均无。
- 生产只读核对 `feiyue-companion.tasklist` 的 `reminders.create` 仅接受日期。`02-feiyue-companion.sql` 仅更新该行且要求确切旧值，增加可选 JST `HH:mm`，保留仅日期用法。`stockanalysis` 的 `ra_categories` 和 `rl_categories` 均缺少用户指定的「AI登记内容」，且 `ai-registration` 未占用。`05-stockanalysis.sql` 各新增一条，已有 ID 或名称时跳过并根据 `04-stockanalysis-check.sql` 核查兼容性。变更含两份业务库的种子数据，结构变化和已有业务记录回填均无。实际提交前核对结构、指纹和受影响行，先将精确业务 SQL 提交 Git 并更新数据库总账。对两库事先做加密快照、推送、远端恢复验证，再按先数据库后代码执行。花园登记元数据单独适用既有备份豁免。

### 已执行检查

- 候选 `node tools/build-desktop.mjs` 与桌面壳验证通过。候选 Electron 复测专聊接话、连点单播、首段后续接、模拟话筒与异常关闭，复测闲时头顶反馈和日志，以及标题栏和深浅色。菜单真实七种主题头像、强度工具提示和回退通过。「今日任务」「三地天气」隔离冷启动从自绘菜单点击一次均可见。普通对话关窗模拟流程完成，确认后只通过一条登记链执行勾选项并收到隔离回执。专聊整体候选复测使用样本音频，既往真实 2B CPU + SoVITS GPU 的开发记录在原纪要内。
- 合并 Node 回归最终 124 项通过。隔离手记测试初跑混用了旧 Worker 布局，且合成 TXT 存储未注入正式 API 使用的 `myR2` 绑定。换用同版 Worker 测试模块、给同一个测试存储提供该绑定后复跑通过，改动限于隔离夹具。两 Worker 的 `wrangler deploy --dry-run` 通过。`node worker-check.mjs` 用两个实际候选 Worker 模块、模拟认证及隔离 D1 验证 RPC 分类目录，新增分类各一行、提醒模板更新一行、重放不新增、提醒模板恢复与原有访问限制。`git diff --check` 通过。Windows 只读预检确认当时 PID 34600、129 项前后摘要、2 个伴随审核文件、18 条历史批次，等待或执行的本机任务为 0。正式执行前再次检查。
- 加入固定版式后，合并专项 Node 回归 126 项通过。检查七类字段、原话条件、缺项与上限、去除重复署名和尾心。Windows 最新候选隔离 Electron 复测从关窗开工到勾选登记。模型只给日记正文时，宿主补标题且只有一条个人日记。清单显示及隔离业务提交的运动正文逐字一致。此次版式变更只涉及桌面候选，无新增 Worker 或数据库差异。既有生产 Worker 与 D1 仍待本批发行确认。
- Skill 1.7 标题专项纳入本次候选。126 项合并回归通过。隔离 Electron 从关窗经原有三次模型调用生成清单，校验个人日记标题的东京年月日时分秒、正文与模拟业务写入逐字一致。单测另覆盖资源摘要十字上限、标题重复标记清理、提醒缺标题回退及一键事件。
- 本地 Worker 验收从目录 `output/combined-release-20261122` 执行 `node worker-check.mjs --serve`，只使用内存数据和模拟身份，拟监听 `127.0.0.1:8798`。常驻验收尚未获启动指令。真实生产手记、实际用户输入和扬声器听感待发布后确认，受 Access 控制的线上页面由用户截图确认。独立第三方审核未执行。

### 发布顺序与恢复

用户已要求合并并表示登记意愿，三个目标的新范围与两个业务 SQL 变更尚待明确部署确认。获准后复核活跃进程、候选摘要、两个生产版本、两库旧值和备份回执；先提交业务 SQL 和总账，再应用 SQL 并回读实际影响行；先主站提供私有 RPC，再切换订阅 API，最后按原入口受控重启绯月。验证资源目录、日期与时分兼容、窗口首击、启动路径、资料、任务库、历史批次与新 REST 实例。失败时逐目标记录真实结果，按前一版本回滚 Worker。Windows 由逐项备份恢复。提醒模板如需恢复按确切新值回滚；分类若有后续业务引用则保留，只有核实无引用才可以处理。已有业务记录和资料不覆盖。实际发布后补记三个版本、回执与 Git 推送实况。

### 花园预核

已执行 `npm.cmd run db:sync-schema`，结构新增为 0。现有网页角色组件 #16 → 绯月（桌面精灵）#61 版本 23.0，最后部署 #73、明细 #151，基线修订 144。成功分支演算为新增部署 #74 与明细 #152，版本 23.0 → 24.0，原记录不改，项目和功能归属、种子、独立改善、独立缺陷及其他关系无更新。三个目标一并登记，批次 `feiyue-combined-release-20261122`。拟清单在 `output/combined-release-20261122/garden-preview/registration.json`。正式实际结果明确后复核基线并生成精确清单，失败按「发布中」记实际情况，保留成功版本。精确清单由用户确认后先提交 Git，再由新正式实例接手一次登记、核验并取回回执。目前无生产写入、安装、部署、Git 发布或花园入队。

### 绯月合并发布与花园最终回执

2026-11-22 JST，用户明确批准合并发布及花园部署 #74、明细 #152 的实际清单。

- Windows b767af5df027 于 2026-11-22 04:44:10 JST 从原入口受控重启，PID 34600 → 27708。129 项安装件、2 个审核文件及 18 条历史批次已核对。正式安装目录的独立临时资料冷启动验证「今日任务」「三地天气」首击均可见。
- 主站 f46a9f75-745d-4625-882d-5dbc97407bbe 于 2026-11-22 04:43:30 JST 发布。订阅 API 8526fb2e-7f62-4938-a2bb-54114c75bc24 于 2026-11-22 04:43:39 JST 发布。两端 100% 生产流量、原有绑定逐字段一致。Access 受控页面效果待用户截图确认。
- 提醒模板更新一条并可接受 JST 时分，随手记及鱼与熊掌各新增一个「AI登记内容」分类，生产已回读。两库的加密备份 stockanalysis cc189caa51bf（远端恢复 118/118）、feiyue-companion 2c5c77703bb9（远端恢复 18/18）。业务 SQL 提交 27086a60bdc879e5dde94a7b6d9449f4c614303c。
- 部署 #74、明细 #152，网页角色组件 #16 → 绯月（桌面精灵）#61，23.0 → 24.0。登记先提交精确 SQL 22dbb3aad4df3bce028edba26b2e82b16b71169a，期间仅通过正式绯月 REST 提交一批 feiyue-combined-release-20261122。绯月于 2026-11-22 04:49:49 JST 返回 done，唯一步骤 verified。生产独立复核修订 144 → 145，两个目标行与清单相符，发布标记一次。签收于 2026-11-22 04:50:08 JST。
- 三个已发布代码提交均已推送并回读：myapp 19f3cb76f29598439c03ebe91ee88069d884139a、api-worker df21190d209dbf6f772d1b31e722d7c993e2ee16、windows 311efb6e3b51b24e5879d2675338b9e90cf2b44b。

## 2026-11-22 JST · Windows 纯文字登记入口修正候选

用户报告相同文字在「自动」模式正确解析，但「登记」模式进入旧缺项窗。最新要求是登记与自动复用解析逻辑，登记意愿明确时必须提供个人日记候选。验收对照 REQUIREMENTS.md C16 与 docs/DESIGN.md「登记模式复用关窗清单」。文字登记关闭后补一篇保留原文的日记，专项检测沿用现有转录，按用户逐项确认写入。空登记命令提示补充文字，保持模式。附件核对和旧草案的补充与恢复入口保留。

Windows 目标为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，已安装基线标识 `b767af5df027`，远端发布回执 `eb770325`。来源工作区 `067bfd5` 加本次特定差异，按实际安装字节前后比对。`output/registration-entry-20261122/windows-files.json` 固定四项 SHA-256，清单摘要 `8f54a4222ec444208054c04310c31f2b1144aaf174a9be93c367ea761e413a9e`。`desktop/screen-question-host.mjs` 建立登记窗口的本机转录会话并标出有明确登记意愿的发言。`desktop/conversation-transcription.mjs` 用这些发言保证一篇日记，并保留共同清单及依赖。`desktop/screen-question-ui.mjs` 和对应构建文件保留输入模式。配置、依赖、数据库迁移、历史回填和 Worker 更新均无。新标记存在既有加密作业负载内，旧记录和旧任务可读。

执行 `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` 和 `node --test --test-force-exit --test-timeout=45000 tools/test-conversation-transcription.mjs agent/tests/local-first-interaction.test.mjs agent/tests/registration-flow.test.mjs agent/tests/task-template-preview.test.mjs`，46 项通过。隔离 Electron 的 `test-conversation-transcription-electron.mjs --mock`、`--mock --registration` 和 `test-panel-titlebar-electron.mjs` 均通过。真实模型 `test-conversation-transcription-electron.mjs --registration` 使用 Qwen3.5-4B Vulkan，合成会话关窗约 29.7 秒后产生四类，确认前无登记读写，选择后隔离 Worker 回执通过。检查日记全文、重复、准备条件、已存草稿及普通模式回归。正式资料验收和独立第三方审核未执行。

待本次 Windows 部署明确许可。安装前再核对进程、登录与快捷方式、原资料目录、四项摘要和在途工作。沿受控重启流程备份四个旧文件、覆盖清单、按原入口启动。失败则正常退出候选，恢复四个原文件后回读原版本。发布后用隔离临时资料从正式菜单按「登记」打开气泡并核对关窗清单，同时核验新 PID 和历史任务。花园登记意愿与精确清单在本次实际发布流程分别确认。未安装、未写生产数据、未推送本轮源码。

## 2026-11-22 JST · Windows 拖拽保持动作单圈替换

用户确认单圈动图并要求替换现有持续拖拽动画。验收为按住时以原速重复完整一次侧摆和回摆，松开仍按原逻辑转入退出。安装目标为 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。预检主进程 PID 25184、桌面快捷方式的应用参数及登录启动脚本均指向该树，实际配置为 dragIn / dragLoop / dragOut。安装仓库底座 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，来源为 WebCharacter/personal-digital-companion 开发仓库 3830b6069d1c442ce51f9f8496ea8dbfa03fb483 加已确认的两档媒体。比较以实际六个文件的 SHA-256 为准。

**安装差异**。分别在 assets/desktop-media 和 output/desktop-bundle 下替换 clips/drag-loop-speed.webm、clips-compact/drag-loop-speed.webm，逐份更新 RESOURCE_MANIFEST.json 的这两个条目。旧为每轮 72 帧约 3 秒，新为旧片零基帧 39～62 共 24 帧约 1 秒。两份清单各自以现场文件为底，分别保留其余 32 和 25 个条目。普通档散列 784a0e23 → fbf47761，紧凑档 d72ec27e → c9876ad5，两张清单 c9ce8fe0 → 26edd1ed、0e78dbd7 → 0a06e8ed。六项完整哈希与候选位于开发项目 output/drag-cycle-release-20261122/windows-files.json 及同级 candidate/，清单 SHA-256 为 cf0970cb8568b8ebaacd8a63959e5e6472915eda7576dbe8a992bcad09e65f7d。开发仓库重做切点可查 tools/prepare-animation-speed.mjs，原型时长可查 prototype/settings.html。安装范围为上述六个媒体相关文件和发布留痕。数据库迁移、回填、配置、依赖和云端发布影响均无。既有素材 ID、路径、画布、透明通道、帧率兼容。

**检测及审核关注点**。已执行 node tools/prepare-animation-speed.mjs、node tools/build-desktop.mjs，普通与紧凑两个构建件均逐帧匹配原片同一段。按安装目录清单在隔离目录组装候选，用 tools/media.mjs 的 inspect 加 libvpx-vp9 解码四个候选视频，均为 24 帧，末帧结束时间约 0.999 秒。核对清单仅两项变化。复跑 node tools/test-pc-settings.mjs、node tools/test-desktop-priority.mjs、node tools/test-player-resources.mjs、node tools/test-desktop-shell.mjs 均通过。审核重点为实际 dragLoop 映射、两档接缝、构建和安装资源一致、两张清单其余条目完整。

**发布与恢复**。安装前复核六个旧值、实际应用目录和在途任务，按原路径备份六项，受控退出并等待应用就绪后切换六项，从原入口启动。启动失败或部分替换时恢复该次备份并回读旧值后按原入口启动。发布后核对新 PID、启动目标、六项新摘要与槽位；从安装媒体解码确认时长，长按与释放的正式观感待用户验证。用户已确认预览效果并明确本次不登记花园。安装、受控重启及安装后验收待本次发布确认。独立第三方审核未执行，本次尚未提交或推送。

2026-11-22 06:48:34 JST 已在 Windows 正式安装版启用经用户确认的拖拽单圈。用户批准本次安装及受控重启，并选择不登记花园。原进程 25184 正常退出，新进程 26308 从原安装入口启动，六项 SHA-256 与候选一致。由原资料的 dragLoop 映射回读运行包，普通和紧凑两档均实际解码为 24 帧约 1 秒；原快捷方式、登录项及轮询已核验。未代用户进行实际长按拖动。

Git 留痕：本机独立发布分支 codex/feiyue-drag-cycle-20261122 的提交为 2eff23471f8273cebcc4183ce9b46ae415db340f。自动审批在运行 git push 前拒绝向 GitHub 的 cj2cf99/webcharacter 发送本次素材、代码与发布记录，要求该具体目的地与内容的明确外传授权。当前仅本机提交，远端未同步。

Git 同步补记：用户已明确授权向 cj2cf99/webcharacter 推送拖拽循环动画、制作脚本及发布记录。codex/feiyue-drag-cycle-20261122 已推送，git ls-remote 回读 2eff23471f8273cebcc4183ce9b46ae415db340f，与本机发布提交一致。

## 2026-11-22 JST · Windows 今日任务隐藏已登记长期计划

**原始需求与验收。** 用户原话「长期计划已经登记当天投入的情况下，应该视为当天已经完成，不需要再显示了」。桌面以主站返回的东京业务日待办为准。成功登记、刷新或重开后该事项从待办及计数移除。仍有待办时正常列出，只剩已登记记录时显示「今天没有到期事项。」操作回执和主站执行详情继续提供工时。

**待发布目标和基线。** Windows 正式绯月，应用目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。预检主进程 PID 21228，启动于 2026-11-22 16:28:50 JST，实际应用参数指向该安装目录的 desktop，共用开发区 Electron。安装树 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，实际安装前像以逐文件散列为准。开发来源 WebCharacter/personal-digital-companion，Git 基线 8dcb4c81bffc3c0a93d94039f399777f26a85aa4 加已校验的 reminder-review-ui.mjs 工作区差异。使用 git diff --no-index 对比安装前像与开发源码，构建副本和候选逐文件核对。桌面快捷方式存在，当前探查未取得有效的快捷方式参数，登录启动入口尚未确认。实际切换前须核对可恢复的启动命令、资料目录和在途任务。

**文件与行为。** 只替换 desktop/reminder-review-ui.mjs 和 output/desktop-bundle/reminder-review-ui.mjs。两项 SHA-256 均从 29ad1bec5e0f9bbb6a01dc6c63c2437a5711d1195953ec108c6b880c71cbf1d7 变为 3e7832ea5c0163c32e53a254f5c30a80ac153af7afdb9159eaaf99712e3aa49d。旧界面将 recordedHours 追加到计划组并参与空状态判断。新界面只渲染待办 items，沿用原操作回执。用户资料、数据库迁移、历史数据回填、配置、协议、依赖和 Worker 部署影响均无。安装候选及隔离验证入口在 G:/selftool/WebCharacter/personal-digital-companion/output/today-planner-release-20261122，候选中的其他文件只作验证支撑。来源仓库对应回归为 tools/test-panel-titlebar-electron.mjs，需求与复核见 docs/REQUIREMENT_CHANGES.md 和 docs/DEVELOPMENT.md。

**实测与风险。** 在来源项目执行 node tools/build-desktop.mjs、node --test agent/tests/reminder-review.test.mjs agent/tests/reminder-review-history.test.mjs（11 项通过）、node --test 'agent/tests/*.test.mjs'（隔离回环可用时 419 通过、3 跳过）、Electron tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs、浅深色 tools/capture-menu-panels-electron.mjs 和消息框回归，均通过。实际基线候选执行 Electron tools/run-electron-check.mjs output/today-planner-release-20261122/check-candidate.mjs，通过 0.1 小时提交、保留成功回执、其他待办、刷新和重开空状态。额外问答气泡回归出现浅色 300 像素布局断言失败及等待回复超时，问答文件无发布差异。审核请重点检查只读 items、组计数、空状态、原回执和两个运行副本同源。第三方独立审核未执行。

**发布与恢复。** 用户已明确本次不用登记花园。正式安装与受控重启待本次确认。获准后复核原入口、资料目录、在途工作及两项散列，备份旧文件，等待旧进程正常退出后替换清单两项，从已核实的原入口启动。核对新 PID、应用和资料目录、两项散列与本机 REST 就绪，使用隔离资料复验实际安装文件。启动或验证失败时正常退出新进程，从备份恢复两项，核对原散列并从原入口启动。正式版实际数据效果待安装后用户确认。继补实际版本、时间、核验结果和 Git 提交及推送状态。本次尚未安装、提交或推送。

用户回复「安装」，明确批准了此次安装及受控重启。
**实装结果。** 2026-11-22 19:05:32 JST 已完成 Windows 正式安装，版本标识 3e7832ea5c01。旧 PID 21228 正常退出，新 PID 25416 从原入口启动。两份安装脚本 SHA-256 均与候选一致，回环 REST 实例、快捷方式、登录项、原资料目录已核对。原轮询设置一致，本机任务库快速完整性检查通过，历史批次前后均为 19 条。正式安装文件用临时资料执行 check-installed.mjs，通过模拟 0.1 小时登记、成功回执、其他待办、刷新和重开空状态。用户真实列表效果待用户查看。本次未登记花园，无云端部署。旧脚本备份保留在候选目录 install-backup-20261122-190521。


## 2026-11-22 JST · Windows 问绯月手动预热及五分钟空闲卸载

**需求和验收。** 用户原话「给绯月对话界面加一个按钮，预热语音录入，预热对话模型（预热当前对话用的分析模型，强制GPU加载）」及追加「不使用5分钟后卸载模型，不要一直占着位置」。问绯月输入栏点击 ⚡ 并行加载本机 CPU 听写与当前对话入口的 GPU 分析模型。按钮保留原草稿，麦克风由用户单独启动，界面显示两项结果。自动模式沿用 GPU 主力优先级，直连使用 Aggressive 9B。显存不足、无 GPU 或 GPU 加载失败时报告失败，手动预热环节无 CPU 兜底。两套进程各自从最后一次使用完成开始计时，连续空闲五分钟释放。加载、推理和独占会话进行期间不释放。

**目标和基线。** Windows 正式版位于 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。预检 REST v4、PID 25416、东京时间 19:05:31 启动，进程应用指向正式 `desktop`，资料为原 `output/desktop-profile`。安装仓库 Git 基线 `39fd098e40ebf7c2c82dd5a6f9944ae98055566e`。来源子项目为 `G:/selftool/WebCharacter/personal-digital-companion`，Git 基线 `bd7bd7d7a3a3caa3dbb97f1da166ab31134fcd41` 加双模型预热专项工作区差异。逐文件以实际安装前像和候选 SHA-256 比较。`G:/selftool/WebCharacter/work/feiyue-manual-preheat-release/windows-files.json` 固定 11 个运行文件，清单 SHA-256 `0338a70bcd3226562b586dccab7054e8e0c186487005b0873e0555029c592c47`，同目录保留 `before`、`candidate`、`prepare.mjs` 和安装脚本。工作区的统一调度、手记修订、登记入口和文件中夹带的在途变更均未纳入候选。

**文件与行为。** `desktop/bubble-voice-worker.py` 提取现有 Paraformer 加载入口，新增无音频的预热消息，继续复用同一进程接收录音。`desktop/bubble-voice.mjs` 接入预热响应并为听写实例设置独立空闲卸载，沿用既有停止与退出。`desktop/balanced-local-model.mjs` 为现有主力选择器增加 GPU-only 预热、就绪校验、首个同路线请求复用和独立空闲释放。`desktop/screen-question-host.mjs` 在原可信主框架 IPC 内并行调用两项预热、返回分项结果。`desktop/screen-question-preload.cjs` 暴露该 IPC。`desktop/screen-question.html`、`.css`、`screen-question-ui.mjs` 及 `output/desktop-bundle` 对应三个运行副本增加按钮、忙碌态、分项提示和窄屏布局。以前第一次有效音频才加载听写，分析模型没有该手动入口，闲置不会按这次约定回收。数据库迁移、历史数据回填、外部配置、依赖、模型文件、线上 Worker 与业务数据影响均无，正式资料目录和既有协议兼容。

**验证与审核。** 来源构建 `node tools/build-desktop.mjs` 通过。来源 `node --test` 运行 `balanced-local-model.test.mjs`、`screen-question-host.test.mjs`、`ai-workflow.test.mjs`、`desktop-screen-question.test.mjs`、`interaction-work.test.mjs` 共 40 项通过。隔离 Electron 运行 `tools/run-electron-check.mjs tools/test-screen-question-electron.mjs --preheat` 和 `tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs`，通过窄气泡、标题栏、草稿、直连及部分失败检查。使用 `node work/feiyue-manual-preheat-release/prepare.mjs` 从安装前像组装候选；同一 Electron 经 `tools/run-electron-check.mjs` 运行该目录 `check-candidate.mjs --preheat` 与 `check-real.mjs` 均通过。实际候选上听写约 36.90 秒，Aggressive 9B Vulkan 约 13.42 秒，8 秒合成样本识别约 0.31 秒，复用同一听写进程。虚拟时钟检验两套真实进程在五分钟边界退出；模拟推理在途不会释放。不同系统负载下冷载耗时有波动。安装脚本 PowerShell 语法检查和逐文件摘要比对通过。审核重点为前后 hash、两套独立计时、在途保护、GPU 设备验证、已处于录音或推理时的交互和主气泡权限。实体麦克风、用户正式气泡主观感受和独立第三方审核尚未执行。

**授权、安装与恢复。** 用户回复「安装」并明确选择「不登记，只安装」。本次只进行本机安装与受控重启，无花园写入或线上部署。先核对正式进程、快捷方式、登录项、监听、原资料和在途状态；复制并校验 11 项旧文件，正常退出，原子替换清单项，从原入口启动。启动后核对新 PID、正式资料、各文件摘要、本机任务库、轮询及历史批次数，并用临时资料执行 `check-installed.mjs --preheat`。替换或验证失败时停止本次新进程、恢复旧文件并按原入口启动核对。旧 PID 有在途正式任务时等待，无强行结束。发布结果、版本、时间、实际核查和 Git 状态待实装后补记。


**实装结果。** 2026-11-22 19:55:08 JST 正式 Windows 版已安装，版本标识 `0338a70bcd32`。旧 PID 25416 正常退出，新 PID 27240 从原入口启动。新进程、REST、原资料、快捷方式和登录项已核对，11 项 SHA-256 与候选一致。本机任务库完整性检查通过，轮询配置相同，历史批次仍为 19 条。从正式安装文件加载隔离 Electron 执行 `check-installed.mjs --preheat`，通过气泡按钮、窄屏、草稿、直连切换和部分失败提示。真实模型并载和五分钟释放以同摘要候选实测为据，实体麦克风实际使用待用户确认。备份位于 `G:/selftool/WebCharacter/work/feiyue-manual-preheat-release/install-backup-20261122-195457`，安装回执在同级 `install-receipt.json`。按用户「不登记，只安装」执行，无花园登记或云端发布。本次 Git 提交和推送均未执行。


## 2026-11-22 JST · Windows 绯月悬念引用与质问收笔

**需求和验收。** 用户要求「绯月的悬念需要给我引用源，要不然我怎么知道她在问什么」「这个无？不是第一次出现了，检查出现原因」「结束时，绯月自己主动关闭界面吧」。待确认显示手记日期、篇号及悬念编号，显示可核实的摘录，正文按需展开。新悬念绑定脱敏取材文本，旧悬念多段引文须同时命中原篇唯一一行。模型把「无」填入续问字段时收笔，重复追问保持未解。正式结束时气泡留出 5 至 24 秒阅读时间，手动朗读期间暂停自动关闭。继续追问或被其他任务抢占时保留原续办流程。原始需求与两轮自审见开发项目 docs/FEIYUE_PERSONALITY_MEMORY.md 和 docs/reviews/PENDING_CITATION_CLOSING_REVIEW_2026-11-22.md。

**目标和基线。** Windows 本机正式绯月，应用根目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。核对本机 REST 实例、PID 27240、启动时刻 19:55 JST、进程实参、桌面快捷方式内容及登录项，均指向该安装树及同一运行入口。保留实际资料目录。正式树 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，来源为 WebCharacter/personal-digital-companion 开发仓库 bd7bd7d7a3a3caa3dbb97f1da166ab31134fcd41 加该功能工作区差异。以实际安装文件为比较前像，候选组装脚本及逐文件 SHA-256 见 G:/selftool/WebCharacter/work/feiyue-citation-release/prepare.mjs 和 windows-files.json。清单 SHA-256 为 df33eb993539c3b6de265d1b3c2bf8df7231b68b78f5d18bcef30e06b6e729ae，候选版本标识 df33eb993539。

**逐项差异。** desktop/personality-diary.mjs 新增本机取材绑定和旧手记引文读取。desktop/personality-nags.mjs 和 desktop/pending-questions.mjs 修正续问占位词和重启续办，给气泡带入可靠引用。desktop/diary-audit.mjs 单独标识收笔。desktop/shell.mjs、desktop/conversation-details.mjs 和 desktop/conversation-preload.cjs 将引用接入待确认。desktop/conversation-ui.mjs、desktop/conversation.css 展示引用并在展开时取原篇。desktop/screen-question-host.mjs、desktop/screen-question-preload.cjs、desktop/screen-question-ui.mjs 接入实际结束回执、阅读计时和自动关闭。三个渲染文件同时更新 output/desktop-bundle 对应副本，共 15 项。旧安装版只显示改写后问题，曾将「无」补成问题，收尾后气泡保持打开。候选以正式树为底，逐项保留既有预热、安装版登记及模型路由。

**资料、配置及兼容性。** 本机 personality-memory.sqlite 启动时按需创建 diary_thread_sources 表，既有数据可继续读取，无全量回填。重启时只清理能确认用户已经回答、绯月已回应并仅留下无追问占位词的待续记录，清除该占位词，按原同步规则将符合条件的历史回答补传。新手记来源摘录留在本机，原有手记批次和同步接口保持兼容。远端库结构和发布、登录项、配置、令牌、模型、依赖及 REST 契约均无变更。

**已执行的验证。** 开发区 node tools/build-desktop.mjs、两轮自审与 64 项 Node 专项通过。正式基线候选执行 node work/feiyue-citation-release/prepare.mjs 生成 15 项前后摘要；隔离 node --test 运行候选 personality-memory.test.mjs 的手记候选、占位词重启和已存回答三项，使用开发侧合成测试夹具，通过 3 项。候选用 Electron 执行 test-screen-question-electron.mjs --diary-audit 和 --preheat，核对续答、占位收笔场景的关闭回执、模拟朗读完成、重新打开普通对话和已装预热功能。执行 menu-panel-capture.mjs 的深浅两主题与 test-panel-titlebar-electron.mjs，引用展开和七面板回归通过。正式用户资料和实际交互验收未执行。第三方独立审核未执行。

**风险、安装与恢复。** 审核重点为引用按收录篇号与序号绑定、旧引文命中判定、占位与未解回合分开、收笔和抢占分支的关闭差异，以及渲染源与运行副本一致。获准后复核旧版和候选摘要、运行实例与在途工作，备份 15 文件和本机记忆数据库。待绯月安全退出后替换白名单文件，从原入口启动。发布后核对新 PID、进程目录、REST、原快捷方式和启动项、用户资料完整性、源文件与运行副本摘要，在隔离资料中复跑安装文件的引用及收尾流程。若启动或验收失败，正常退出、还原 15 项文件、核实摘要再启动前版。保留 SQLite 备份，避免覆盖重启后新增资料。旧记录能否恢复准确摘录取决于本机手记。

**确认及 Git 状态。** 已收到用户初始「安装」指令。按根目录审核先行规则，本记录就绪后的本次安装及重启确认尚待回复。花园登记意愿待回复，尚未读取线上数据或准备登记清单。当前未安装、未重启、未提交或推送。完成后追加实际版本、时间、核验、Git 和登记结果。


用户已明确回复「确认安装，不登记」，授权本次 15 项 Windows 正式安装和受控重启，花园登记不执行。


**实装结果。** 2026-11-22 20:22:31 JST，Windows 正式绯月安装成功，版本 `df33eb993539`。旧 PID 27240 正常退出，新 PID 17588 从原应用入口启动。本机 REST、实际资料目录、桌面快捷方式和登录项均已回读，15 项文件 SHA-256 与候选一致。本机任务库和记忆库完整性核对通过，引用表已创建，轮询设定一致，已有批次仍为 19 条。正式安装文件的隔离 Electron 回归通过，覆盖悬念引用展开、稍后与继续、正常收笔、朗读结束后自动关闭以及重新打开对话。实际用户历史悬念待用户验收。

备份在 G:/selftool/WebCharacter/work/feiyue-citation-release/install-backup-20261122-202210，含 15 项旧文件和经完整性检查的 personality-memory.sqlite 副本。机器回执在 G:/selftool/WebCharacter/work/feiyue-citation-release/install-receipt.json。按本次「确认安装，不登记」执行，花园登记和云端发布均无。本次 Git 提交及远端推送未执行。


## 2026-11-22 JST · Windows 绯月待生成记录原地编辑

**需求和验收。** 用户原话「我需要修改文字内容」「时间也算」「尽量用一个页面搞定」「原地修改也行」「注意仅有待确认时可以修改」。在「绯月任务管理 → 本机执行中 → 对话内容转录 → 查看结果」，原地修改当前登记类型的文字及适用字段。事项提醒可修改东京日期和可选时分，正文中的发生时间随正文修改。保存后仍待确认，关窗重开可看到已保存的草稿。确认提交采用已保存的版本。修改按钮、读取编辑字段和保存操作都只允许待确认状态。已确认等待提交、正在提交、已登记、已放弃及其他状态拒绝修改。系统登记时间沿用业务原协议。

**目标和基线。** Windows 本机正式绯月，安装根 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。核对 REST、运行 PID 17588、启动时间 20:22:19 JST、应用参数、资料目录、快捷方式及登录启动项。正式树 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，当前运行版本 df33eb993539。来源 WebCharacter/personal-digital-companion 开发仓库 bd7bd7d7a3a3caa3dbb97f1da166ab31134fcd41 及经复核的工作区变更。比较基线为正式版实际文件的逐项 SHA-256。组装脚本及精确清单见 G:/selftool/WebCharacter/work/feiyue-transcript-edit-release/prepare.mjs 和 windows-files.json。8 项清单 SHA-256 为 51578f12bb0df4fc7f678233b458a88461f445700dfa9f565037fe62f1f20f2d，候选标识 51578f12bb0d。

**文件和行为。** desktop/conversation-transcription.mjs 从现有模板取得字段，读取和保存时校验待确认状态、字段白名单、必填和合法 JST 提醒时间。草稿按原编号保存，复核可核实的缺项及前置依赖。desktop/shell.mjs、desktop/task-inbox-host.mjs、desktop/task-inbox-preload.cjs 接通任务窗口的本机调用。desktop/task-inbox-ui.mjs、desktop/task-inbox.css 及其 output/desktop-bundle 同名副本实现同页编辑、保存和取消，离开待确认态即隐藏编辑入口。旧版可看并勾选转录拟稿，新版可先修改再确认。正式树既有登记及模型接线和悬念功能以实际基线保留。

**资料、配置及兼容。** 复用本机加密 conversation-transcription.sqlite、原作业与候选编号及现有登记协议。SQLite 与云端数据库结构迁移、历史回填、配置、依赖、模型、登录项、令牌、REST 接口及 Cloudflare 发布影响均无。安装不触发历史重提或生成。只有用户确认登记后，才通过原有业务提交链。

**已执行的验证。** 开发区桌面构建、转录 11 项专项及 git diff --check 通过。执行 node work/feiyue-transcript-edit-release/prepare.mjs 输出 8 项前后摘要。实际基线候选执行 Electron check-candidate.mjs --mock 和 --mock --dark，验证同页修改、关窗重开、隔离 Worker 收到修改后的正文和时分。测试暂停已确认的队列，核对入口隐藏且读取和保存都被拒绝，恢复后完成提交并复核已登记状态拒绝保存。修改保存期间无云端请求。真实用户草稿未操作，正式效果待安装后实测。独立第三方审核未执行。

**安装顺序、风险和恢复。** 审核重点为待确认状态校验、实际基线上仅包含本次改动、JST 日期时分的传值以及本机草稿与确认提交的边界。获准后复核运行实例、摘要及在途工作，正常退出，备份 8 项旧文件及本机加密转录库。原子替换文件后从原入口启动。核对新版本、PID、REST、资料完整性、快捷方式与登录项，再用隔离资料从正式安装文件复跑编辑和状态校验。若替换、启动或验证失败，正常退出新进程，恢复 8 项前像并核对，按原入口启动。保留 SQLite 备份备查，避免覆盖重启后产生的用户资料。

**权限和 Git。** 已收到初始「安装」意向和「仅有待确认时可以修改」的约束。根目录审核就绪后的本次安装及重启确认待回复。花园登记意愿待回复，未读取线上目录或准备登记清单。尚未安装、重启、提交或推送。发布后补记实际版本和验证结果。


用户明确回复「安装，不登记」，授权本次 8 项待生成记录编辑功能安装和受控重启，并选择不登记花园。


**实装结果。** 2026-11-22 21:32:41 JST，Windows 正式绯月完成安装和受控重启，版本 `51578f12bb0d`。旧 PID 17588 正常退出，新 PID 19120 经原安装入口启动。已核对 REST、实际资料目录、快捷方式、登录项以及 8 项文件摘要。任务库和转录库完整性检查通过，原 3 个转录作业保留，检查时运行中的转录为 0。轮询配置一致，已有本机批次仍为 19 条。使用实际安装文件在隔离 Electron 复验原地修改、正文与东京提醒时间保存、关窗重开、确认后冻结以及按修改值登记，结果通过。未编辑真实用户作业，真实使用效果待用户验收。

备份位于 G:/selftool/WebCharacter/work/feiyue-transcript-edit-release/install-backup-20261122-213228，含 8 项旧文件和经完整性核对的加密 conversation-transcription.sqlite 副本。机器回执在 G:/selftool/WebCharacter/work/feiyue-transcript-edit-release/install-receipt.json。按用户明确授权执行安装、不登记花园。云端发布、Git 提交和远端推送均未执行。


## 2026-11-22 JST · Windows 绯月多线会话与动态整理预算

**需求和验收。** 以 `REQUIREMENTS.md` 的 C、T 组及用户关于本地整理 token 不足阻塞任务、按实际错误隔离模拟、接受动态调整的补充为依据。问绯月支持继续原线、新建和切换，迟到回复只进入对应线；记录窗口保留待聊、进行和 JST 历史入口。不把草稿或旧上下文重复入队。用本机 tokenizer 估算整理输入及输出，对可拆长输入先拆批，对首次动态预算截断按原步骤让到队尾并用完整预算复试。硬上限和同一步最多三次的边界继续生效。超限批次能查到原因，后续批次继续。转录、核对与编辑在本机完成，待确认结果仍通过原入口由用户确认后登记。

**环境、来源和比较。** 目标为 Windows 正式绯月 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。版本基线为最近一次实装 `51578f12bb0d`，正式树 Git `39fd098e40ebf7c2c82dd5a6f9944ae98055566e`。用户启动后核对旧 PID 768，2026-11-22 23:21:45 JST 开始服务，REST v4 与同一进程、资料目录及快捷方式、登录入口匹配。来源为 WebCharacter 的 `personal-digital-companion`，三方比较起点 `0aa2a6443daf4553955435960ff91ff99c10d55c`、已推送检查点 `86cc16dd4922d5623a62b23c73d4905b91e217c9` 和随后工作区动态预算。以实际安装文件计算旧、新 SHA-256；候选和前像见 `G:/selftool/WebCharacter/work/feiyue-threads-release-20261122/` 下的 `candidate/`、`before/`，组装脚本 `prepare.mjs`、人工解冲突 `resolved/`、精确比较 `windows-files.json`。该清单包含 40 个路径，SHA-256 `49023239b9adb37c79e539fb00b169feda64c35c2c884341042a3fadcca2448b`，候选标识 `49023239b9ad`。只安装清单所列文件，候选目录内的测试支撑、模型联接与测试资料无安装差异。

**变更与前后行为。** 路径以 `desktop/` 为前缀，同名运行副本位于 `output/desktop-bundle/`。

| 范围 | 涉及文件 | 前后行为 |
| --- | --- | --- |
| 对话与记录 | `conversation-{details,history,thread-reference,thread-replies,threads,ui}.mjs`、`conversation-preload.cjs`、`conversation.css`、`conversation.html`、`screen-question-{client,host,ui}.mjs`、`screen-question-preload.cjs`、`screen-question.css`、`screen-question.html` | 从单气泡和日期回顾扩展到多线继续、引用、切线、静默便签及三页签。按线隔离后到回复，关窗复用已有挂起会话。 |
| 转录和提交边界 | `conversation-transcription.mjs`、`task-inbox-ui.mjs` | 新发言触发待整理批，记录已完成步骤和失败回执。编辑、用户确认和原登记回执沿用。保留明确登记模式的原文处理。 |
| 本机模型和宿主 | `ai-request-queue.mjs`、`ai-workflow-model.mjs`、`balanced-local-model.mjs`、`local-model-process.mjs`、`local-model.mjs`、`local-output-budget.mjs`、`server-task-command.mjs`、`shell.mjs` | 固定额度改为按材料实际 token 预算，模型按已装载层数使用 CPU 1,024／GPU 2,048 的上限，保留前台优先、阶段续办及云端候补边界。 |
| 行动评价和巡检 | `diary-audit.mjs`、`diary-sources.mjs`、`memory-archive.mjs`、`personality-diary.mjs`、`personality-nags.mjs`、`poll-scheduler.mjs`、`reminder-checks.mjs`、`task-traffic-log.mjs` | 预算故障的部分素材与未受影响素材分开推进，沿用现有评价入口；任务日志巡检默认一小时，只计实际异常，预检拆分留诊断记录。独立的手记和唠叨修订功能与新闻编辑不在清单。 |
| 运行副本 | `conversation-ui.mjs`、`conversation.css`、`conversation.html`、`screen-question-ui.mjs`、`screen-question.css`、`screen-question.html`、`task-inbox-ui.mjs` | 七个页面和资源副本与桌面源码对应，安装后由正式窗口加载。 |

**数据、配置及兼容。** 云端迁移、云端服务发布、Access、生产业务数据回填、REST 契约、令牌、快捷方式、登录项、模型和依赖影响均无。首次启动在既有资料目录按需增加 `conversations.sqlite` 的线、发言、整理及超期表，`ai-requests.sqlite` 的队列和阶段快照，手记库故障记录表及提醒库巡检游标和 `inspection` 轮询。原转录库已具有 `summary` 列，复用其加密载荷、原编号和用户确认边界。原会话历史保留，无全量历史回放或云端补写。隔离旧登记用最近开发种子中的时分兼容模板重现前一版本验证环境，候选安装不灌入该种子。

**验证过程。** 开发区执行 `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` 和 `node --test "agent/tests/*.test.mjs"`，报告 433 通过、3 可选项跳过、0 失败。固定和动态的 4B Vulkan 整理均得到 2 项运动候选、1 条后续提醒，同一个注入故障保留待查。五次有效调用的上下文从 3,072–4,096 降至 2,048，累计耗时 16.704→15.394 秒，单次样本未测显存峰值。正式基线候选通过入口模块加载。隔离模拟首次以安装树内旧 SQL 初始化 Worker，18:45 受旧模板拒绝。对比前次正式发布的隔离测试，确认其使用来源项目已支持时分的种子，改回该夹具，恢复三方合并漏掉的显式登记原文处理，并按 C16 修正新多线入口，保持登记模式、合并两条原文且仅生成待确认草稿。候选通过 `test-desktop-shell.mjs`、月印标题栏隔离测试、`check-candidate.mjs --dark` 和 `--light`，并通过 `test-conversation-transcription-electron.mjs --mock` 和 `--mock --registration --dark`，覆盖待确认改时分、重开保留、确认冻结和单链提交，全部使用临时资料。候选真实推理首测未返回模型就绪，核实为合并后的就绪日志引用了丢失的变量。已恢复开发区通过测试的模型生命周期、取消处理和平衡模型调度接线，复核保留原有五项记忆轮询并排除单独的修订任务。

候选真实模型复测执行 Electron `tools/run-electron-check.mjs check-candidate.mjs --real --adaptive-retry` 及 `tools/run-electron-check.mjs check-candidate.mjs --organize`。2B CPU 对 1,763 token 返回预检拆分，用时 3 ms、零生成；另一次实际截断于动态 384 token，完整额度 1,024 内重试生成 510 token。4B Vulkan 两个工作者得到原长批 2 项、注入故障待查、后续批 1 项，五次有效调用均使用 2,048 的上下文。


**审核重点及剩余。** 对照 `docs/reviews/FEIYUE_CONVERSATION_THREADS_IMPLEMENTATION_REVIEW_2026-11-22.md` 和 `docs/reviews/FEIYUE_ADAPTIVE_TRANSCRIPTION_BUDGET_REVIEW_2026-11-22.md`。重点核查长句和换行、同线来源、预算让行和三次上限、持久阶段复用、等待状态与单一登记链，以及已实装的待确认编辑、语音预热和原 REST 队列。开发区动态预算自审修正后连续两轮无新问题。安装候选另复核两遍：一查多线登记原文和确认边界，重跑浅深、普通和显式提交；二查模型预算、失败后续行、正式文件摘要和已有应用入口。独立第三方审核未执行。跨旧自主任务的一小时陈旧领取接管、所有旧云端调用合用一个串行入口仍未完成。旧截图模拟回执超时在开发基线复现。未用真实私人长对话作回放，长期语义质量、模型收尾措辞及显存峰值待观察。线上真实模板字段未另行访问，保留上一正式版相同的协议和写入链。

**发布、后检和恢复。** 安装确认后重新核对实际进程、资料目录、在途任务、旧文件与候选摘要。待模型、对话、转录及登记在途工作收尾，走正常退出，备份全部受影响的旧文件和现存 `conversations.sqlite`、`conversation-transcription.sqlite`、`personality-memory.sqlite`、`reminder-checks.sqlite`、`ai-requests.sqlite`，SQLite 备份做 `quick_check`。逐项原子替换，从原入口受控重启。复核新 PID、REST、资料、快捷方式、登录项、40 项摘要、已有批次和转录作业、原轮询配置及预期巡检项，并用实装文件和临时资料重跑会话及既有编辑。失败时正常退出，核对并恢复旧文件或撤回本次新增文件，重新走原入口；保留数据库备份，避免覆盖重启期间产生的资料。用户实际桌面数据效果待上线后验收。

**Git、确认和花园。** Windows 正式安装及受控重启在本记录就绪后待明确确认。开发检查点已推送，动态预算及发布留痕还未提交和推送。用户已明确本次需要登记。使用正式 v4 `infoguide` 所列方式运行 `npm.cmd run db:sync-schema`，只读同步新增 0 项，随后读取实际线上花园目录。基线修订 145，唯一归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，当前 24.0，最后发布 #74。计划只追加本次部署和该功能明细，保留归属及历史。成功预计按花园模型升为 25.0；失败按实际情况登记「发布中」，保留成功版本。项目归属、种子、独立改善、独立缺陷及关系无需更新。发布结果明确后复查现值，生成精确 SQL 和前后值清单，经用户另行确认后先提交 SQL，再向新实例提交一个批次。正式安装、花园 SQL 提交、生产写入和入队当前均未执行。发布后补记版本、时间、实测、Git、批次状态及最终回执。


用户明确回复「确认安装并重启」，批准候选 49023239b9ad 的 Windows 正式安装和受控重启。

**实装结果。** 2026-11-22 23:45:20 JST 完成正式安装及受控重启，版本 49023239b9ad。旧进程 768 正常退出，新进程 33352 从原入口启动。回读本机 REST v4、资料目录、快捷方式、登录项和全部 40 项文件摘要。已存在的受影响 SQLite 安装前备份并通过完整性检查，重启后五个相关数据库均通过检查。对话线、AI 快照和任务巡检表已初始化，原轮询配置保留，巡检为 60 分钟。花园批次 19 → 19、转录作业 3 → 3。

使用实装文件及隔离资料复验多线切换、迟到回复归属、静默便签、JST 历史和显式登记合并原文，结果通过。用本机模拟 Worker 复验待确认正文和时分编辑、确认后冻结、按修改内容以单一登记链提交，结果通过。正式用户历史和真实业务写入未作为测试输入。控件实际使用效果待用户验收，本次无云端服务部署。

备份在 G:/selftool/WebCharacter/work/feiyue-threads-release-20261122/install-backup-20261122-234459，机器回执在同级的 install-receipt.json。来源仓库的已安装清单为 docs/reviews/FEIYUE_WINDOWS_THREADS_RELEASE_49023239b9ad.json，内容摘要与本次版本一致。


**实装推理后检。** 实装模块在隔离资料中再次使用 2B CPU 模型。1,763 token 预检 3 ms、生成 0 token。另一输入在 384 token 实际截断，完整额度重试生成 510 token，仍在 1,024 上限内。

**花园待确认。** 新正式实例的 REST v4 已核对，按接口指引只读同步结构，新增 0 项。线上归属网页角色组件 #16 → 绯月（桌面精灵）#61，最近部署 #74，现有版本 24.0，修订 145。精确 SQL 和清单演算仅新增部署 #75 及明细 #153，版本 24.0 → 25.0，记录实装结果和时间。批次 `feiyue-threads-budget-20261122`，审核摘要 `7599c46b74174c05cd3bc2e77efee171cd365e3f919bf53dc015b3742386b34a`。该清单待用户确认，SQL 尚未提交，REST 尚未入队，生产未写入。


**花园确认及入队。** 用户回复「确认，按这份清单登记到花园，完成后核对回执。」确认当前清单。正式绯月的 PID 33352、安装文件摘要和 REST v4 已核对。执行 npm.cmd run db:sync-schema，新增 0 项。以修订 145 重新制单，摘要与 SQL 字节和原清单一致。主项目 npm.cmd test 844 项通过，npm.cmd run check 的 Wrangler dry-run 通过。先提交精确 SQL 94dd90b42133d84d1de77a4d0253dba39942929b，再通过本机 REST 于 2026-11-22 23:53:21 JST 提交批次 feiyue-threads-budget-20261122 一次，入队回执显示顺位 1。审批摘要为 7599c46b74174c05cd3bc2e77efee171cd365e3f919bf53dc015b3742386b34a。提交时状态 queued，终态以随后回读为准。


**花园终态回执。** 批次 feiyue-threads-budget-20261122 于 2026-11-22 23:53:45 JST 完成，状态 done，1/1 verified。于 2026-11-22 23:54:08 JST 独立回读生产，网页角色组件 #16 → 绯月（桌面精灵）#61，部署 #75 及明细 #153 所有字段与确认清单一致。花园版本 24.0 → 25.0，修订 145 → 146，本次发布标记仅 1 条。已核对 SQL 提交 94dd90b42133d84d1de77a4d0253dba39942929b 和用户确认摘要 7599c46b74174c05cd3bc2e77efee171cd365e3f919bf53dc015b3742386b34a。


**花园回执已取回。** 2026-11-22 23:54:38 JST 通过原批次的 REST 签收并回读确认。完整执行回执位于主项目 database/changes/feiyue-threads-budget-20261122/execution-receipt.json。


## 2026-11-23 JST · Windows 绯月情绪补评与巡检归并

**需求及验收。** 用户要求「已经又报错了，检查并优化行为」，并追加「准备安装和重启，装好后重点复验那两条待评事件，看看巡检还会不会重复报错」。目标为原两条事件沿既有正式队列完成，保留各自评价回执。巡检同一失败只计一次，正常取消和可恢复的拆批留诊断，独立失败继续提醒。实装后重点回读工作事件 #26、收益事件 #27 和自动巡检结果，另用实装代码只读回放首轮 1,272 条日志验证归并。

**环境、来源及比较。** Windows 正式安装根 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，当前版本 `49023239b9ad`。预检正式 PID 33352、REST v4、进程启动时间 2026-11-22 23:45:08 JST、原资料目录及回环监听。来源为 WebCharacter 的 `personal-digital-companion`，Git 基线 `4d9363ffee01a97551953cfcf523f4b3258f0ec2` 加本轮开发差异。四项安装文件与 Git 基线正文逐项相同，精确比较取正式版原文件与候选文件的 SHA-256。候选 `46c2e0ac0916`，完整清单摘要 `46c2e0ac09167f3289620c4b15806f075daed1bf8a85d91a35bf8f2eafc033f8`。组装脚本、旧文件、候选及逐项摘要位于 `G:/selftool/WebCharacter/work/feiyue-local-error-20261123` 的 `prepare-release.mjs`、`before/`、`candidate/` 和 `windows-files.json`。

| 文件 | 前后行为 |
| --- | --- |
| `desktop/emotion-service.mjs` | 原 15 秒共享时限导致待评。现继续用 Aggressive 9B，单次 45 秒和 384 token，首次超时延后 30 秒重试一次。后续材料和前台可先运行。已保存评价与专题偏好写入使用各自回执。 |
| `desktop/ai-request-queue.mjs` | 原数字 `23`、`20` 分别记录为 `TimeoutError`、`AbortError`。前台抢占保留取消状态，过期取消快照沿用 24 小时清理。 |
| `desktop/local-model-process.mjs` | 固定模型入口保留 420 token 额度和 2,048 上下文。日志增加实测 token 数，区分输出截断、上下文不足和其它错误。已部署的动态会话整理沿用原策略。 |
| `desktop/task-traffic-log.mjs` | 同秒、同手记技能、同代码的旧模型和任务失败回执一对一归并，独立失败继续出现。尾段重试及正常让行不重复提醒。 |

**资料、配置及兼容。** 云端部署、业务迁移、历史回填、模型、依赖、快捷方式、配置、REST 及界面影响均无。复用已有 SQLite 表及原轮询游标，取消快照沿用已有状态字段。回读 `emotions.sqlite`、`ai-requests.sqlite`、`reminder-checks.sqlite` 通过 `quick_check`。基线事件 #26、#27 均为 pending，提醒 #15，巡检游标为 2026-11-22 23:46:08 JST，巡检已启用、间隔 60 分钟。备份原三库和代码，评估和巡检仍在本机运行。

**实际验证。** `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` 和 `node --test "agent/tests/*.test.mjs"` 通过，后者 436 通过、3 跳过。候选四项 `node --check` 通过。安装准备阶段重跑队列、情绪和会话专项 40 项全过。正式同一窗口只读回放 1,272 条，由 31 条报告归并为 16 次失败，`LOCAL_AI_INFERENCE_FAILED` 30 条归并为 15 次。隔离 Aggressive 9B CPU 对照复现旧 15.008 秒超时，新预算 27.813 秒完成，输入 693、生成 78 token。隔离 Electron `test-conversation-threads-electron.mjs --real --gpu` 验证实际 420 截断、完整输出 1,003 token 和超长上下文错误，`--organize` 验证 2 项、故障待查及后续 1 项。新增测试覆盖正常取消、前台下个时隙、待评退避和归并。开发区复核修正后连续两轮无新问题。验证命令和实际记录见来源 `docs/reviews/FEIYUE_LOCAL_AI_INCIDENT_REVIEW_2026-11-23.md`。独立第三方审核未执行。

**安装、后检及恢复。** 审核就绪并获明确确认后，复核运行实例、事件当前状态、正式批次和四项摘要，按应用正常退出流程等待在途工作。备份四个旧文件和三份 SQLite，备份逐一 `quick_check`。原子替换，按原入口启动并核对新 PID、实际资料目录、原用户配置、花园批次、巡检游标及四项摘要。使用实装日志模块只读回放原窗口。再观察正式进程自然处理 #26、#27，逐项查 `status` 和已存评价，并等下次正式巡检游标前进，核对检查时段与通知编号、旧错误是否重发。过程只提取编号、状态、计数和错误码。历史巡检通知 #15 保留。若安装或基础后检失败，正常退出新进程，恢复四项旧代码并复核旧摘要，原入口重启。SQLite 备份保留供核对，既有资料及重启期间自然落盘的数据保持连续。

**待验证及授权。** 正式两条待评的结果及新一轮真实巡检待安装后核对。历史通用 `LOCAL_AI_INFERENCE_FAILED` 的逐次内部原因、单独的到期事项 HTTP 503 和长期负载数据继续保留。来源代码及发布留痕待实装后同步。本次安装和受控重启的明确确认待回复。本次花园登记意愿待回复，未生成或提交登记。安装、重启和发布后验收尚未执行。


用户明确回复「确认安装并重启，这次也登记到花园」，授权候选 46c2e0ac0916 的 Windows 安装和受控重启，并确认本次登记意愿。具体花园清单另行确认。

**实装结果。** 2026-11-23 00:23:54 JST 完成基础安装验收。旧 PID 33352 正常退出，新 PID 19400 从原入口启动。正式 REST v4、资料目录、四项 SHA-256、既有轮询设置及批次数核对通过。三份 SQLite 备份和实装资料均通过快速完整性检查，基线工作 #26、收益 #27 均保留为原记录，巡检游标及历史提醒 #15 保留。备份在 G:/selftool/WebCharacter/work/feiyue-local-error-20261123/install-backup-20261123-002336，机器回执在同级 install-receipt.json。

**已验证的巡检行为。** 用正式实装模块只读回放旧窗口，1,272 条中归并为 16 次独立失败。将原正式巡检游标与实际归档作为只读输入，在隔离 SQLite 中连续执行两次实装巡检，依次扫描 58 条和 0 条，两轮新增通知均为 0。正式进程的首次自动巡检因后台占用顺延。现有轮询设置未改动，自动巡检和正式两条补评仍需分别回读。


## 本机 REST 一次性提醒（2026-11-23 JST，候选）

**需求与验收。** 用户要求「在rest把这个功能也放开」。调用端能用标题、可复制的原文提示词和明确的东京日期及时分创建一次性提醒，按稳定编号查询登记状态，成功返回既有提醒记录编号。原编号重交或在重启后恢复，只创建一条记录。花园原接口和原批次数据兼容。

**环境、来源及比较。** 发布目标为 Windows 正式安装 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，使用该安装自己的原 `output/desktop-profile`。安装基线为 `46c2e0ac0916`，正式 `/infoguide` 为 v4，最近只读核对 PID 19400，启动于 2026-11-23 00:23:53 JST。源码为 `G:/selftool/WebCharacter/personal-digital-companion`，以 Git `4d9363f` 为基线对照本次补丁。候选四个文件以正式安装原文件为输入，逐项核对前后 SHA-256。清单位于 `G:/stockcheck/work/feiyue-rest-install-candidate/personal-digital-companion/rest-reminders-install-manifest.json`，完整清单摘要 `d5408e6f17d881f5d968159afdc2924365fbd00c862c53384125621e76a32299`。候选其余运行代码保留正式安装基线。

| 安装文件 | 变化 |
| --- | --- |
| `desktop/local-rest.mjs` | 原说明 v4 升为 v5，增设 `POST /v1/reminders`、`GET /v1/reminders/:id` 和 `POST /v1/reminders/:id/retry`。沿用回环地址、请求来源限制、令牌和正文上限。校验东京时分及日历。 |
| `desktop/local-task-pool.mjs` | 既有队列按入队顺序处理两类任务，共用名额和执行权。单独保存提醒编号、待处理正文、云端提交号和回执。登记完成后清除队列中的正文副本。 |
| `desktop/registration-flow.mjs` | 使用现有 `reminders.create` 任务，以原文和东京当地时分提交并校验入库回执。恢复时使用同一提交号。 |
| `desktop/shell.mjs` | 接入正式工作队列，完成时通过既有托盘提示展示提醒记录号。 |

调用手册更新于 `docs/LOCAL_GARDEN_API.md`。来源验证文件为 `agent/tests/local-rest-reminders.test.mjs`、`agent/tests/local-rest-garden.test.mjs`、`agent/tests/registration-flow.test.mjs` 和 `tools/test-desktop-shell.mjs`，开发留痕为 `docs/DEVELOPMENT.md`。安装候选中的新版提醒测试种子与启动测试仅供隔离验证。

**数据、配置与兼容。** 绯月在原 `local-batches.sqlite` 内按需建立独立的 `reminder_requests` 表。原花园批次表、列表、回执和确认流程保持兼容。云端部署、云端迁移、本地历史回填、模型和依赖调整、令牌变更、外部监听及定时任务变更均无。复用正式云端已确认支持 JST 时分的提醒模板。

**实际验证。** 来源的 `node --test --test-reporter=spec agent/tests/*.test.mjs` 为 436 通过、3 跳过、0 失败，`node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs --garden-api` 和 `git diff --check` 通过。原相对日期测试随真实日期变化的问题在原基线复现，已固定测试时钟；正式来源工作树已有同一修正。候选用 `node --test --test-reporter=spec agent/tests/local-rest-reminders.test.mjs agent/tests/local-rest-garden.test.mjs` 核对鉴权、时分和原文、重交、丢回执后的重启恢复及花园兼容，共 18 项通过。旧安装树附带的离线种子最初拒绝带时分日期，复核正式发布的模板更新记录后，改用已支持时分的离线种子。候选 `node tools/test-install-rest-reminders.mjs --garden-api` 验证真实桌面主进程模块在模拟窗口下启动 v5、鉴权、花园批次完成及正常退出。旧安装目录附带的全量桌面脚本含过时菜单断言，来源脚本则含与安装基线不同的日记断言，因此候选采用上述聚焦启动脚本。所有测试使用隔离资料和模拟云端，独立第三方审核未执行。

**安装、后检及恢复。** 审核重点为本机鉴权、原文与 JST 时分、云端提交号复用、旧花园批次切换和候选差异范围。获本次明确许可后，复核运行实例和前像摘要，等待在途工作结束并正常退出。备份四个旧文件和本地队列 SQLite，核对完整性，再替换四项文件并从原入口启动。复核新 PID、原资料目录、监听地址、v5 路由、原花园批次及摘要。按用户已授权的实际提醒内容登记，回读原编号和记录号，核对原文及东京时分；受控页面效果由用户自行确认。若安装失败，正常退出、恢复四项前像并核对原入口启动。回退前核实提醒在途状态，已落库提醒保留原记录，防止重复登记。本地 SQLite 备份用于核对，避免覆盖期间新增的任务状态。

**确认与待办。** 本次正式安装及受控重启待明确许可。另待确认本次绯月发布是否登记到花园。Git 提交及推送未执行。正式 v5、真实提醒记录和到期触发待安装及登记后验证。发布结束后追加实际结果、时间、版本、回执和 Git 状态。


**正式补评回读。** 2026-11-23 00:35:57 JST，PID 19400 的原工作事件 #26、收益事件 #27 均为 done，均已保存 Aggressive 9B 评价。启动后的前两次尝试由于手记核对占用而按 AbortError 取消，原事件在后台时隙释放后自然完成。审核时新巡检仍待常规轮询，历史通知仍只有 #15。实装模块的两轮隔离巡检已通过。后续调度和交互时机修正属于新的开发范围。

**待确认的花园清单。** 结构只读同步新增 0 项。生产回读为网页角色组件 #16 → 绯月（桌面精灵）#61，当前版本 25.0，最新部署 #75，修订 149。本次精确演算只新增部署 #76 和明细 #154，版本 25.0 → 26.0，修订 149 → 150。批次 feiyue-local-ai-incident-20261123，审核摘要 427fb3fc169d5183315fd103f855b6d8ae24faf3d8f6e5ba95ace6af7b3fb5ca。已获安装授权及登记意愿，具体清单待用户确认。未提交 SQL 或写入花园。

**正式自然巡检及 Git 同步。** 上次安装的四项摘要在后续本机 REST v5 重启后逐项复核一致。正式实例 PID 35136 于 2026-11-23 00:45:53 JST 自动完成巡检 #853，扫描自原游标起的 117 条日志，未发现失败，历史通知仍为 #15，无新增。正式补评 #26、#27 仍有已存评价，三库完整性检查均通过。只读验收回执为 `G:/selftool/WebCharacter/work/feiyue-local-error-20261123/live-retest.json`。已安装修复的来源提交 `7d7d6d38b3ccd56dddec302fb6b53efc10691899` 已推送并核对 `origin/codex/workspace-checkpoint-20261120`。新增调度及被动操作不打断修正仍在开发工作区。


**花园登记、回读与签收。** 原确认清单的部署 #76 和明细 #154 已由另一次发布占用。2026-11-23 JST 重新同步花园结构，新增 0 项，以生产修订 151 只读演算。用户确认更新后的编号 #77／#155、花园版本 26.1 → 27.1、修订 151 → 152，发布归属、发布说明和实际时间沿用原清单。审核摘要 `d4835b4193076868140ec9781b676c278ef1b09acd0260d10934506f1bc98a29`。主项目先提交 SQL `526f0524378b22e079c71b0f52db81e20d1250ad`，再由正式 REST v5 提交原编号一次。批次 `feiyue-local-ai-incident-20261123` 于 01:01:28 JST 完成，状态 done，1/1 verified。独立回读确认部署、明细、实际时间、归属、版本和唯一发布标记，当前修订 152。于 01:02:21 JST 签收并回读 acknowledged。主项目 844 项通过，Wrangler dry-run 通过。完整回执保存于 `G:/cloudflare/myapp/database/changes/feiyue-local-ai-incident-20261123/execution-receipt.json`，清单、SQL 与回执三文件已同步至主项目远端独立分支 `codex/garden-feiyue-local-ai-incident-20261123`，远端提交 `b2279a44e852e85cbb3adef42228ab70ffc83b86`。未部署线上 Worker。

**用户确认与实装。** 用户明确确认本次安装及受控重启，同意将本次绯月发布登记到花园，并要求先核对具体清单。2026-11-23 00:44:54 JST 完成正式 Windows 安装及后检，版本 `d5408e6f17d8`，旧 PID 19400 正常退出，新 PID 35136 从原入口启动。四项文件摘要、正式资料目录、回环监听、原启动项和快捷方式均通过核对。备份和实装队列 SQLite 完整性均为 `ok`，原花园批次 21 → 21，轮询配置一致。实际 `/infoguide` 为 v5，三条提醒路由在册。只读探针无令牌返回 401，已认证查询不存在的编号返回 404。

**正式提醒回读。** 2026-11-23 00:45:55 JST，通过新接口登记用户授权的一次性提醒，按相同编号读取状态 `done` 及正整数提醒记录号，同一回执的标题和东京日期及时分与请求一致；正文以原文提交，由登记链核对参数。到期通知待到期触发。机器回执保存在 `G:/stockcheck/work/feiyue-rest-install-candidate`。回退备份目录为该路径下的 `install-backup-20261123-004444718`。

**花园登记。** 用 `npm.cmd run db:sync-schema` 和绯月 v5 的 `inspect` 核对线上实际结构及修订 149。由 `prepare` 生成 `feiyue-rest-reminders-20261123` 待确认草案及两步精确 SQL，确认摘要 `02dc5bc17da3c599d241b5e49c1c644323e55d2c7c9f9135c1c7bcf663244511`。归属「网页角色组件 #16 → 绯月（桌面精灵）#61」，拟新增部署 #76、明细 #154 和已完成改善 #81。草案留在调用端，等待用户明确确认具体内容。未提交花园 SQL，未入队，也未写入花园。

来源代码及发布留痕已在本地隔离分支 `codex/feiyue-rest-reminders` 提交为 `38d1851`，远端尚未同步。

**GitHub 推送回执。** 2026-11-23 00:51:22 JST，绯月 REST v5 的来源提交 `38d18513ad45fc9659280d320aeb34ebd78e130f` 已推送至 `cj2cf99/webcharacter` 的 `codex/feiyue-rest-reminders`，并从 GitHub 读回相同提交。花园批次仍待具体清单确认。


**花园登记终态。** 用户明确确认部署和功能改善两项清单。正式绯月批次 `feiyue-rest-reminders-20261123` 于 2026-11-23 00:56:10 JST 完成，两步均已核对。2026-11-23 00:57:01 JST 独立回读线上，项目 #16、功能 #61、部署 #76、明细 #154 及已完成改善 #81 的字段均与确认清单一致，发布标记唯一。修订 149 → 151，部署明细版本 25.0 → 26.0，最终功能版本 26.1。2026-11-23 00:57:40 JST 已签收，回读状态仍为 done。精确 SQL 提交 `c5c5daa7d1ef9472fd47ec12adc94f613aac6d3b`，回执提交 `7b8aebc9b8c75d503abb47e424fcb1739836be3e`，已验证远端审计分支。[花园执行回执](https://github.com/cj2cf99/cloudflaremyapp/blob/7b8aebc9b8c75d503abb47e424fcb1739836be3e/myapp/database/changes/feiyue-rest-reminders-20261123/execution-receipt.json)

## 2026-11-23 JST · Windows 绯月自主动作与手记分批

**需求与验收。** 用户要求普通点击、拖拽、看新闻不打断自主动作，只有实际提交问答或指令时才抢占，并要求按实际资料量模拟十分钟内无进度现象，减少单次投入。用户明确由本人复验正式界面。验收时先看桌宠出现「闲时 · 核对手记」和已保存步数，依次轻点桌宠、拖一下、打开已有新闻简报并停留，观察在途批次继续。之后核对步数累计、最多两次新推理一批、下一批从原进度续做及十分钟共享时限。可以在批次进行时送出一条明确问答，验证保存步骤后让行。原始需求、设计依据及两轮无新增问题的复核见来源 `REQUIREMENTS.md` 和 `docs/reviews/FEIYUE_IDLE_SCHEDULING_REVIEW_2026-11-23.md`。

**发布目标和比较范围。** Windows 正式桌宠应用 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，应用参数为 `desktop`，复用既有 `output/desktop-profile`，正式 REST v5。前像 Git `39fd098e40ebf7c2c82dd5a6f9944ae98055566e` 加实际已安装文件。来源 `G:/selftool/WebCharacter/personal-digital-companion` Git `16c6608bdda84b1235498874289dba488dfd9263` 加本次六文件差异。`G:/selftool/WebCharacter/work/feiyue-idle-release/prepare.mjs` 将来源基线对齐实际前像，逐项断言其余内容相同。正式 shell 中已发布的 v5 提醒登记段原样保留。尚未安装的修订手记与唠叨轮询及其它并行开发未纳入。候选清单 `windows-files.json` SHA-256 `f011f0687aec301ee69876599c898197c965ff75317e9644fc3a6105eebeb4c9`，候选号 `f011f0687aec`，同目录保存六项前后文件与隔离验收记录。

**逐项行为及差异。**

| 文件 | 本次候选行为 |
|---|---|
| `desktop/shell.mjs` | 移除把普通窗口切焦当作用户问答的中断路径，转发手记整理进度。手记核对与情绪评价共享原有询问池，撤去整轮独占。原锁屏、休眠、明确任务接管和退出路径保留。 |
| `desktop/screen-question-host.mjs` | 将前台抢占移到有效提交，打开窗口、空输入、预热和读完备好的新闻期间原任务继续。 |
| `desktop/dictation-host.mjs` | 打字或语音草稿校正走原模型队列，校正入口不再无条件取消后台处理。 |
| `desktop/diary-audit.mjs` | 保留近七日范围、原分段和步骤快照。每批最多两次新推理，保存一项即更新阶段和累计步数。 |
| `desktop/personality-nags.mjs` | 原样传递分批待续回执和保存步数，避免把仍待续的任务误判为整轮完成。 |
| `desktop/poll-scheduler.mjs` | 读日志巡检独立到期。手记下批按原 15 秒复查节奏重新取件，复用已有持久化冷却和原十分钟共享预算。 |

**数据、配置及兼容性。** 数据库结构迁移、历史回填、线上 Worker、令牌、模型、依赖或配置修改均无。复用既有 SQLite 的手记步骤、轮询等待和游标。退出前有步骤时仍按原资料状态恢复。备份正式代码及 `personality-memory.sqlite`、`reminder-checks.sqlite`、`local-batches.sqlite`，备份只供核对及应急，回退默认只还原模块，保留运行中自然保存的数据。

**实际检测及未完成项。** 来源 `node tools/build-desktop.mjs` 和 `node --test "agent/tests/*.test.mjs"` 通过（442 通过、3 跳过）。`node work/feiyue-idle-release/prepare.mjs` 对正式前像和六个候选做摘要与 `node --check`。安装脚本经 PowerShell 语法检查。`node work/feiyue-idle-release/check-candidate.mjs` 在正式基线的隔离副本运行 53 项，全部通过，含分批进度、重启续做、模型让行、日志巡检以及 v5 花园和提醒的兼容用例。早期隔离验证夹具缺生成工具、执行环境又限制本机端口，已补齐夹具并在随机本机端口重跑。`node work/feiyue-local-error-20261123/simulate-audit-workload.mjs` 用现场 13 篇的长度和真实推理耗时模拟，旧版 10 分钟保存 22 步且无进度回调，新逻辑首两批各 2 步、累计 4 步，模拟约 53 秒和 58 秒。模拟时长不作为实际耗时承诺。正式候选未安装，真实点击、拖拽、新闻、实时进度及整轮耗时待用户复验。独立第三方审核未执行。

**安装、恢复及发布后验证。** 获明确许可后对照正式路径、进程、快捷方式、登录项和文件摘要，等待运行中的正式任务、花园或提醒登记和转录完成。备份并正常退出，核对三库并原子替换六项文件，从原入口启动。核对新 PID、回环 REST v5、原轮询、既有批次与提醒、代码摘要及手记步数元数据。发生替换或验收失败时正常退出候选，从已核对的备份还原文件并用原入口运行旧版。后台活动前景冲突、步骤累计、读新闻后是否继续及最终体验由用户验收。安装后的程序回执、实际时间、Git 状态随后补记。

**授权情况。** 用户已要求准备安装和重启，并明确正式交互复验由本人进行。执行新版安装及重启待本次明确许可。新版花园登记意愿待确认。上次实装的批次 `feiyue-local-ai-incident-20261123` 是单独的已完成登记。

**安装授权。** 用户明确确认安装并重启 Windows 候选 `f011f0687aec`，确认新版也登记到花园，具体 SQL 清单待按实际结果准备并确认。用户将自行复验点击、拖拽、看新闻和闲置整理分批续做。

**实装结果。** 2026-11-23 01:12:09 JST，Windows 正式版 f011f0687aec 已受控重启。旧 PID 18548 正常退出，新 PID 3096 使用同一应用和资料目录，六项正式摘要、REST v5、原轮询和本机正式队列核对通过。三份 SQLite 备份及正式资料完整性通过。核对手记续做锚点一致，安装前已保存 60 步，启动回读 60 步。回执位于 G:/selftool/WebCharacter/work/feiyue-idle-release/install-receipt.json，同级目录留存备份。正式交互与分批体验待用户复验。首次启动的只读轮询检查遇到 SQLite 短时占用，已正常回退。只读检测增加等待，保留同一候选，第二次启动后检通过。正式交互未代操作。

**新版花园待确认。** 线上结构同步新增 0 项。正式归属为网页角色组件 #16 → 绯月（桌面精灵）#61。以修订 152 演算本次发布成功记录 #78 和明细 #156，花园版本 27.1 → 28.0，修订 152 → 153，记录实际安装时刻 2026-11-23 01:12:09 JST。工作区草案 `G:/selftool/WebCharacter/work/feiyue-idle-release/garden-draft/registration.json`。批次 `feiyue-idle-scheduling-20261123`，审核摘要 `c84e8751cc3d34d9f9a27540ae34afd20f03c75361afdad47dd7d54a45e35357`。用户确认按此清单登记，拟先提交 SQL 后通过正式绯月 REST v5 执行并独立回读。

**新版花园回执。** 正式绯月 REST 执行单批次 feiyue-idle-scheduling-20261123，先提交 SQL f9a4db2fe2daa9008436521f60b33af65be6946d。01:15:49 JST 完成，唯一一步已核对。独立回读部署 #78、明细 #156、版本 27.1 → 28.0、修订 153，发布标记唯一。01:16:24 JST 签收并回读。完整回执 G:/cloudflare/myapp/database/changes/feiyue-idle-scheduling-20261123/execution-receipt.json。主项目 844 项测试和 Wrangler dry-run 通过。三项留痕已同步至独立远端分支 codex/garden-feiyue-idle-scheduling-20261123，核对提交 8e4c236174360e56cba690934d78322bbd3f4bb4。

**来源 Git 同步。** 调度修改、测试、实际六项清单和验收记录已提交至 6dc09a3c38ba9f14c76527ea28cb8db02a8da33d，已推送并回读 origin/codex/workspace-checkpoint-20261120。当前实装清单为 f011f0687aec。


## 2026-11-23 JST · Windows 绯月天气首报、行动提醒和 14 天纪录

**需求与验收。** 用户要求每天首封正常汇报三地天气，后续仅提醒新增雨雪、低温首次跌破既有门槛、官方预警新发或升级，并纳入近 14 天高低温的新纪录。小时预报直接查询后在本机比较。首封按东京日发送，普通气温、风速和晴阴变化静默。每地独立统计当地当天之前的 14 个完整日期的预报极值，同地同方向当日一次，样本不足显示可用天数。需求原文和检查项见来源 `REQUIREMENTS.md` 及 `docs/reviews/WEATHER_ACTION_REMINDERS_REVIEW_2026-11-23.md`。

**目标、来源及差异。** 仅发布 Windows 绯月正式安装 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。实际基线 `f011f0687aec`，正式安装工作树基线 Git `39fd098e40ebf7c2c82dd5a6f9944ae98055566e` 加已安装补丁，预检 REST v5、PID 3096，快捷方式、登录启动和现存资料目录指向同一正式应用。来源 WebCharacter `90f672b73e02894122955289f7837578edcb8cea` 加本次工作区差异，五件旧文件逐字比较（忽略行尾）与该 Git 相同，按正式文件字节逐项计算前后 SHA-256。候选 `b8cc72a294b1`，完整清单摘要 `b8cc72a294b1f5eadbf35cb1cde755359a19116206cc6ea186e970dc9b17a6e6`。工作区清单 `G:/selftool/WebCharacter/work/feiyue-weather-release/windows-files.json`。

| 安装文件 | 前后行为 |
| --- | --- |
| `desktop/weather-brief.mjs` | 用每日首封和行动条件替代四小时普通变化简报。新增小时雨雪比较、14 天预报统计和同向纪录去重。 |
| `desktop/weather-credentials.mjs` | 复用现有 Windows 用户加密凭据，后台直连和风的三地小时预报。 |
| `desktop/weather-service.mjs` | 后台按需读取小时预报，手动天气继续沿用旧数据入口。官方警报保留原发布及升级规则。 |
| `desktop/weather-host.mjs` | 汇总一轮天气、持续保存基线并记录取数状态。首次按地点读取本机历史。 |
| `desktop/reminder-checks.mjs` | 从已有的天气检查回执恢复可用高低温，复用 SQLite 事务保存简报及滚动状态。 |

**数据、配置及兼容。** 无表结构迁移，无云端数据、Worker、静态资源、登录项、模型、凭据内容、定时器或轮询配置变更。仅从旧本机天气记录回填日期和现有预报高低温，缺样本沿后续正常轮询积累。旧通知和检查记录保留可回看。小时预报使用现有本机和风凭据，每轮每地增加一次只读外部查询。雨雪服务失败保留已知状态。正式轮询预检启用、间隔 180 分钟、最大推延 3 次，基线下一自然时点约 04:06:31 JST。

**实际验证与待验。** 五件候选 `node --check` 通过。安装基线加五件候选执行 `node --disable-warning=ExperimentalWarning --test tools/test-reminder-checks.mjs tools/test-weather.mjs` 24/24。以正式资源和独立资料跑 `tools/test-weather-electron.mjs --isolated` 通过，覆盖启动 60 秒后首轮、三地首报、低温和警报合并、旧记录回填、14 天低温及高温破纪录、雨雪与纪录去重、深浅色及窄窗。开发树桌面构建、桌面壳和标题栏通过，开发树全量 475/476，新闻编辑既有测试夹具缺 `reports`。本机现存凭据解密与签名有效，三地直连各 HTTP 200、7 小时预报可解析。正式实例重启及同一安装路径的隔离回放待实际安装后核对。首个自然轮询待原配置时点。独立第三方审核未执行。重点复核东京跨日、三地当地日期、比较窗口缺样本、不改变旧轮询和同一次天气消息的去重。

**发布与恢复。** 校验正式进程、老摘要和安装清单、原启动项、资料目录及在途正式工作。备份五件原文件和天气 SQLite 并校验。通过窗口正常退出流程等待在途工作收尾，再逐项原子替换，从原入口启动。检查新 PID、回环 REST v5、文件、资料、通知及原轮询配置，并用正式文件和临时资料复验。失败时正常退出新进程、恢复按摘要验证的旧文件，沿原入口启动并回读。保留天气备份，避免覆盖新资料。无需 Cloudflare 发布。

**用户确认、花园和版本管理。** 用户已明确要求将这次天气提醒更新到本机正式版、重启并验证，也明确选择本次登记。按正式 REST 的既有方式完成线上结构同步，新增 0 项。只读核对现有项目「网页角色组件」#16、功能「绯月（桌面精灵）」#61、发布版本 28.0、线上修订 153、末条部署 #78／明细 #156，本次标记尚无。安装验收后按真实结果制备准确清单和 SQL，请用户确认该清单，再先提交 SQL 后通过新实例登记。同批次只提交一次。放行范围是本机安装和受控重启，花园具体清单、正式安装结果和本次 Git 同步尚待后检补记。

**实装结果。** 2026-11-23 01:46:28 JST 完成 Windows 正式安装与受控重启，版本 b8cc72a294b1，旧 PID 3096 正常退出，新 PID 8908 使用原应用入口及原资料目录。五项文件 SHA-256、回环 REST v5、原快捷方式、登录项、天气库完整性和天气记录均核对通过。天气轮询 180 分钟、最大推延 3 次，旧天气检查 108 条、天气通知 15 条均保留。实装文件通过独立 SQLite 和模拟源复验了首封、历史回填、低温、雨雪、警报及同向纪录去重。真实自然轮询待原配置时点（预计 04:06:31 JST）。天气库与旧文件备份于 G:/selftool/WebCharacter/work/feiyue-weather-release/install-backup-20261123-014614，机器回执位于工作区同级发布目录。无需 Worker 部署。


## 2026-11-23 JST · Windows 绯月外置总纲、Skill 热更新及能力目录

### 需求与验收

用户要求总纲作为目录，默认定位功能 Skill，允许用外部模板调整命令链、条件和提示，并经只读接口描述技能、用途、调用方式及例子。本轮明确要求先用真实本地模型跑转录，发布模板后验证下一项实际执行新步骤，再交用户确认是否安装。原话和初版依据见来源项目 REQUIREMENTS.md 的「外置总纲及功能 Skill」。

验收用同一候选、同一真实模型和同一条虚构对话先后完成两项转录。两项之间只发布流程模板。日志对应各自版本，新任务实际多执行复核，两项均停在待确认。目录返回实际版本、步骤和示例。花园和提醒接口须通过隔离复测。正式安装须另获明确许可。

### 目标、基线与差异

- 目标为 Windows 正式应用 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，沿用原启动入口及其 output/desktop-profile。正式版本 f011f0687aec，REST v5，PID 3096 于 2026-11-23 01:12:08.929 JST 启动，回环监听、命令行、桌面快捷方式、登录项及资料路径已比对。正式 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e 加已安装的补丁。正式资料尚无外置总纲 active.json。
- 来源为 G:/selftool/WebCharacter/personal-digital-companion，Git 90f672b73e02894122955289f7837578edcb8cea 加本轮技能差异。先比对前次六个正式补丁摘要，再按当前正式前像逐文件核对 13 项候选的 SHA-256 和内容差异。仅叠加本次技能变更，工作区并行的天气、新闻、记忆修订和主动交流改动未纳入。
- 候选 b1a5364422e2，清单 SHA-256 b1a5364422e2b67a1ebd502a4cba53dde1b1ba6cb98692450ca50a1e9f8430fd。比较材料在 G:/selftool/WebCharacter/work/feiyue-skill-release 的 windows-files.json、before/、candidate/、formal-base.json 和组装脚本。三项新增的前像为 null。QA 副本排除正式资料，模型和 Node 依赖链接到现有运行资产。

| 文件 | 发布前后的行为 |
| --- | --- |
| skills/catalog.py、skills/skill_updates.py、skills/feiyue-interaction/capabilities.json | 原随附 Skill 继续提供初始版本。新增外置总纲、草稿、发布快照、切换和损坏回退。目录只展示当前安装具备的技能。 |
| desktop/interaction-skills.mjs、desktop/shell.mjs、desktop/screen-question-host.mjs | 桌宠向技能目录传递本实例的实际资料目录。普通问答新增「查看技能目录」，与 REST 使用同一来源。原正式工作队列和闲时调度保留。 |
| desktop/conversation-transcription.mjs | 开工固定同一版流程和提示，可追加条件复核。疑点进入待确认备注，业务校验和确认仍由程序处理。 |
| desktop/image-tasks.mjs、workflows/comfyui/image_chain.py | 图像编排可取外置文字提示，执行端继续绑定实际 ComfyUI 工作流版本和节点。 |
| desktop/local-rest.mjs | 指南升级为 v6，新增原本机令牌鉴权的只读 GET /v1/skills。原花园和提醒继续使用既有路由。 |
| docs/LOCAL_GARDEN_API.md、docs/SKILL_HOT_UPDATE.md、skills/README.md | 追加调用和维护说明，提供命名新增、步骤模板、切换及回退示例。 |

### 数据、配置及兼容性

数据库结构、现有数据回填、Worker、云端接口、业务 SQL、新依赖、新密钥和端口变更均为无。转录作业在原加密负载内保留工作中的 Skill 快照，旧负载经原入口继续读取。初装不建立测试模板，默认使用随附版本。运行发布命令时才在原资料目录建立外置技能目录，原令牌和启动配置沿用。测试模板、SQLite、令牌、新模型和夹具均不进安装包。QA 使用与上次正式 v5 验证相同口径、支持东京时分的离线种子。

### 实际检测及未完成项

- 运行 node work/feiyue-skill-release/prepare.mjs、revise-candidate.mjs、check-formal-base.ps1。正式实例、原启动方式、13 项 SHA-256 及候选 JavaScript 语法通过。初版候选遇到尚未安装的记忆修订 Skill 时，目录返回 503。现按安装内容过滤，最终候选列出 22 项。前三项提醒/转录时分断言因隔离种子版本早于线上已支持的时分目录而失败，修正 QA 夹具后通过。
- 候选执行 node --test --test-reporter=spec agent/tests/skill-hot-update.test.mjs agent/tests/local-rest-garden.test.mjs agent/tests/local-rest-reminders.test.mjs tools/test-conversation-transcription.mjs，共 32 项通过，含原花园和提醒接口、鉴权、热更新、回退和重开后续用原版。
- 在候选上以 Electron 巡检入口运行 work/feiyue-skill-release/real-model.mjs。使用同一进程、实装共用权重 Qwen3.5-4B-Q4_K_M、Vulkan 33 层，同一虚构用户发言「明天提醒我给田中回信」，输入时间固定为 2026-11-23 10:00 JST。1.0 完成整理、拟稿，整项 11.48 秒。2026-11-23 01:49:07.515 JST 仅更新 workflow.json 并发布 1.1，随后目录展示三步。下一项完成整理、拟稿和复核，整项 12.59 秒，其中复核 1.13 秒。两项均生成 2026-11-24 的「给田中回信」提醒并停在 ready，实际登记为零。复核返回「缺少东京日期和行动」，对照实际草稿两项都已存在。这是模型误报，仅显示在复核备注，未改变字段或确认资格。作业、阶段时长、版本、实际字段和模型回执在同目录 real-model-receipt.json，SHA-256 为 1c1765efad7395fae7ae914263cceabb8aaa95423eadee714b5a7032fcdf8294。
- 在候选实际运行图像工具 describe --profile，发布提示后采用新的编排内容，执行版本和 ComfyUI 工作流版本未变化。未调用实际图像后端。
- 随附提示下的两次真实筛查出现限制。带时分的「明天上午九点提醒我给田中回信」只进摘要，未生成请求项，结果为空。日期样例的默认拟稿一次返回 LOCAL_AI_RESULT_INVALID。此次对照使用隔离外置模板的简短提示，两项共用同一份提示，只改变复核步骤。正式默认提示的广泛识别质量、长期运行、真实私人材料、正式窗口交互和第三方独立审核尚未验证。

### 风险、安装与恢复

第三方审核重点为目录与安装内容一致、同一作业保持原版、确认/业务校验和工具权限、两个模型提取限制，以及候选范围和恢复路径。

1. 获本次明确许可后复核本记录、正式前像和候选 SHA-256。等待正式队列和转录的在途工作收尾，用应用自身退出流程停止旧进程。
2. 备份及校验 10 个旧文件，记录三个新增目标原本不存在。正常退出后备份相关转录与队列库并检查 SQLite 完整性。按清单原子替换或新增文件，从原入口启动。
3. 核对新 PID、原启动方式、资料目录及 13 项摘要。读取目标实例的 v6 /infoguide，鉴权读取 /v1/skills，并只读核对原队列。用正式安装代码与隔离资料复验，正式资料交用户操作验收。
4. 安装、启动或验收失败时正常停止新进程，恢复原文件，对三个新增目标核对本次摘要后逐项移除，按原入口启动并检查 v5。保留资料和备份，不直接覆盖重启后新增的用户记录。发布后补记实际结果、时间、回执、Git 提交及远端核验，Git 同步只纳入本次范围。

### 确认状态

正式安装及受控重启待用户明确许可。花园登记意愿待另行确认。如同意，核对线上实际归属和已有记录，提供具体清单，按真实发布结果和用户确认内容提交 SQL，再经新实例本机 REST 执行一次登记及回读。目前未安装、未写入正式业务或花园、未提交 SQL、未推送 Git。

**Git 同步与花园后续。** 本次实装的源码、测试和安装清单已由 GitHub 回读确认，分支 codex/feiyue-weather-reminders-20261123，代码发布提交 47278f6e2b64871225d53adaae65aa86ed573197。用户要求登记后面补充，正式绯月已在授权范围内先行安装。花园批次 feiyue-weather-reminders-20261123 的原始草案和 SQL 保留于 G:/selftool/WebCharacter/work/feiyue-weather-release/garden-draft，摘要 d2ce8a04246e4feb5f7a4126e9c6d4e45d3f8dc258bec3170007afad19181429。花园 SQL 未提交或执行，正式 REST 未入队。后续须重新核对线上修订、记录编号和版本后，取得该时点准确清单的明确确认。

**花园登记与独立回读。** 用户回复「开始登记」，确认先前展示的原清单。重新同步线上结构，新增 0 项，核对旧编号、归属及修订 153。先将清单及 SQL 提交为 `90b8927a9bf4cea91758b2a93895820d39cea190`，再由正式绯月 REST v5 提交原编号 feiyue-weather-reminders-20261123 一次。2026-11-23 01:57:15 JST 批次完成，1/1 已核对。2026-11-23 01:58:50 JST 独立回读确认归属「网页角色组件」#16 →「绯月（桌面精灵）」#61、部署 #79、明细 #157、版本 28.0 → 29.0 和发布成功标记唯一，线上修订 154。审核摘要 `d2ce8a04246e4feb5f7a4126e9c6d4e45d3f8dc258bec3170007afad19181429`。

**花园回执与 Git 同步。** 2026-11-23 01:59:28 JST 已签收回执。 正式 API 回读仍为 done。精确 SQL、清单和执行回执已同步到主仓库独立分支 codex/garden-feiyue-weather-reminders-20261123，远端提交 `5a0baf64db136522f8a2c05fbc19e12bda343838` 与本机回执提交 `61d2557521c62a7f979268e06b6d8b2ba86fbf51` 均已核对。主仓库本机测试及 Wrangler dry-run 通过。


## 2026-11-23 JST · Windows 绯月 Skill 三轮自审及合规复核

用户本轮要求三轮自审及合规检查。Windows 绯月外置总纲发布条目的候选、正式运行基线和确认状态以本追加记录为准。原候选 b1a5364422e2 的真实模型结果保留作为运行文件的验证证据。

1. 需求与范围。总纲、版本绑定、外置流程、回退、真实转录及只读能力目录与用户原始需求一致。发现手册过度概括，将可配置命令链明确为现行普通对话线，旧式会话作业仍走原整理流程。并行的天气发布把正式基线变为 b8cc72a294b1。回读确认 REST v5、PID 8908、2026-11-23 01:46:27.008 JST 启动。原启动入口及资料目录一致。天气五项文件与本次 13 项无交集，已将五项正式前像同步到隔离验证副本。
2. 实现与复测。候选 32 项回归通过。另行验证无效步骤拒绝发布、前版继续生效、损坏总纲回退及目录只读约束。对随机回环端口确认 401、403、POST 404、授权 GET 200、正式能力数 22 和响应不含提示正文。候选运行文件摘要均与原真实模型对照一致，沿用证据，本轮未重跑真实推理。保留上文的默认提取漏项、拟稿错误和复核误报。
3. 发布与合规。以新候选 089792ecb6ec 为准，完整清单 SHA-256 089792ecb6ecb2c3fc5dbebc64ed588103ec081ea6a469a9964624bcc8e16208。13 项正式前像、候选及隔离副本摘要、JavaScript/Python 语法检查通过。正式 Git 仍为 39fd098e40ebf7c2c82dd5a6f9944ae98055566e 加此前正式补丁，独立天气更新已计入安装基线。清单及前后像仍在 G:/selftool/WebCharacter/work/feiyue-skill-release。最终只读实例回执为 formal-base-final-review.json，回归记录为 self-review-regression.log，探针为 self-review-check.json。数据库迁移、数据回填、Worker 变更、新端口和新凭据均无。未访问 Access 页面或生产业务资料。第三方独立审核未执行。

安装、受控重启和花园登记仍待用户分别确认。原候选的审核内容继续保留供追溯。此次自审未安装或重启，未提交 SQL、登记花园或推送 Git。

## 2026-11-23 JST · Windows 绯月补行动评价截断与巡检归并

**需求及验收。** 用户要求修正实际 Bug 并尽量降低报错频率，明确错误不得屏蔽，随后要求两轮自审与合规检查，再要求部署。以正式版 01:13:08 至 01:37:40 JST 的输出截断为复现窗口。验收包括在隔离资料复现三条原失败样本并使候选完成生成与审核，设备忙时减少无效请求，单条失败保留待查且剩余材料继续，前台请求仍能优先，历史待续能恢复。巡检保留原始日志及真实错误，准确关联同一次推理发出的两份回执。原始需求和复核见 `REQUIREMENTS.md` 与 `docs/reviews/FEIYUE_LOCAL_AI_INCIDENT_REVIEW_2026-11-23.md`。

**发布目标及差异范围。** Windows 正式本机绯月，实际根目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。应用由原 Electron 启动 `desktop`，使用原 `output/desktop-profile`，回环 REST v5。安装前核对 PID 8908 启动于 2026-11-23 01:46:27 JST，当前正式天气发布 `b8cc72a294b1` 计入基线。正式树 Git 参考 `39fd098e40ebf7c2c82dd5a6f9944ae98055566e`。开发来源为 `G:/selftool/WebCharacter/personal-digital-companion`，基线 `90f672b73e02894122955289f7837578edcb8cea`。`work/feiyue-review-output-release/prepare.mjs` 用实际前像逐文件比较。四文件的实际前像与来源 Git 基线正文一致。`personality-diary.mjs` 只合入 `review` 与 `reviewMaterials` 两个方法，候选保留正式版其它方法的前像。天气、待安装 Skill、记忆修订等并行工作不在此次五文件范围。候选 `2165f39c88c7`，清单 SHA-256 `2165f39c88c73e60ab46286a8eaa07612c34e240e23385b1bc1800cb4b69bae5`，前后像和机器记录在 `G:/selftool/WebCharacter/work/feiyue-review-output-release`。

| 文件 | 前后行为 |
|---|---|
| `desktop/ai-workflow-model.mjs` | 原 2B 截断后在同一阶重复。候选限制草稿输出，校验短评及审核改写，2B 截断切换至现有 9B 补正，审核截断按原模型分级升级；保留旧草稿与最终失败可追踪状态。 |
| `desktop/personality-diary.mjs` | 并发待领由最多 20 条收敛至每批 4 条。整批显卡忙保留余项；最终拒绝或上限耗尽留待查，继续其它材料。持久步骤和主动重试复用现有数据。 |
| `desktop/ai-request-queue.mjs` | 将已有尝试编号传给运行时并写入询问池回执。 |
| `desktop/local-model.mjs` | 本地模型回执记录同一尝试编号，以便与询问池关联。 |
| `desktop/task-traffic-log.mjs` | 新日志按推理编号归并，短时跨游标仍只算一次；对已证实的旧同秒双回执兼容归并，保留单边错误、每次真实截断、原始诊断日志与已有检测规则。 |

**数据、配置和兼容性。** 新依赖、数据库迁移、数据回填、外部服务、Worker、云端配置、接口协议、令牌或模型权重变更均无。复用原队列、原模型设备上限、前台优先和既有资料路径。正常启动仍由 REST v5 提供回环服务。已有待补评及巡检资料留存。诊断新增内部的尝试标识，不包含正文或凭据。

**实际验证。** 两轮自审已查出并修正审核改写校验、单条拒绝影响整批、短草稿限额误拦审核正文的问题。隔离源码基线仅叠加本次修正，`node tools/build-desktop.mjs` 通过。真实模型退出后执行 `node --test "agent/tests/*.test.mjs"`，445 项通过、3 项跳过、0 失败。以三条现场截断快照和同一正式 2B 权重在隔离环境对照，旧版三条均截断，最终修正后三条均完成生成与审核，草稿实际输出 71、82、106 token。`node work/feiyue-idle-release/replay-recent-errors.mjs` 在 462 条窗口中保留 66 次真实截断与 3 次资源等待，132 条原始截断回执仍可回读。`node work/feiyue-review-output-release/prepare.mjs` 核对五文件前后摘要及 `node --check`。`node work/feiyue-review-output-release/check-candidate.mjs` 在实际安装前像叠加五文件后 11 项专项通过。PowerShell 安装脚本语法检查通过。正式运行、长期报错频率及独立第三方审核尚未执行。

**安装、后检及恢复。** 获本次明确许可后执行 `work/feiyue-review-output-release/install.ps1 -Install`。验证审核记录、五项摘要、正式进程、回环入口、登录项与快捷方式。等待正式任务、花园、提醒和转录等在途业务完成后，用原入口正常退出。校验五项代码备份及四个 SQLite 备份（人格记忆、轮询、正式登记、AI 请求）。原子替换后从原入口启动，核对新进程、既有路径、REST v5、五项摘要、三类本机队列和原轮询配置。安装后用正式已装文件作只读日志回放及隔离候选验证，可观察自动补评的保存/待续情况。安装或启动失败时正常退出候选，仅恢复有核验摘要的旧文件，再从原入口启动，保留所有自然新增资料。发布后补记真实进程、时间、复验、备份和 Git 状态。

**确认状态。** 用户已要求部署，当前等待对候选 `2165f39c88c7` 的本机安装和受控重启明确确认。花园登记意愿须按本次发布单独确认。若登记，按装好后的实际结果与生产花园基线另行准备具体清单，获确认后先提交精确 SQL，再由正式本机 REST 发一批并回读。当前安装、重启、SQL 写入及 Git 推送均待执行。

**安装授权。** 用户明确同意安装并重启 Windows 候选 2165f39c88c7。用户确认本次登记意愿，具体清单待实际结果后确认。

**实装结果。** 2026-11-23 02:10:20 JST。2165f39c88c7 已完成本机安装和受控重启，旧 PID 8908 正常退出，新 PID 14388 使用原入口和资料目录。五项摘要和四份本机数据库完整性核对通过，原轮询和正式队列保留。实装模块只读回放旧窗口，462 条扫描中保留 66 次真实截断及 3 次模型装载等待。实际长期开机报错频率待后续观察。机器回执和备份在 G:/selftool/WebCharacter/work/feiyue-review-output-release。

**花园清单。** 线上结构同步新增 0 项，修订 154。本次归属网页角色组件 #16 → 绯月（桌面精灵）#61，新增发布成功记录 #80 和明细 #158，版本 29.0 → 30.0，修订 154 → 155。批次 feiyue-action-review-budget-20261123，摘要 9150c15b6115f714c62e9971984f4b7353782da6fb31e2918f2d030e69a4636c，具体内容已送用户确认。此时尚未提交 SQL 或写入生产花园。

**来源 Git 同步。** 已安装修复和实际清单的来源提交 86e56ec5ba31ae78ccc76cdef1e9b5f709edcf20 已推送，并回读 origin/codex/workspace-checkpoint-20261120 核对一致。

**花园登记与回执。** 用户明确确认原清单。绯月正式 REST v5 校验原批次不存在，复核生产修订 154 及结构无新增，先提交精确 SQL b56753f0653680e7367e0bb7275f8f306018a719 后仅提交一次。批次 feiyue-action-review-budget-20261123 于 2026-11-23 02:21:27 JST 完成，状态 done，1/1 verified。独立线上回读确认「网页角色组件 #16 → 绯月（桌面精灵）#61」、部署 #80 和明细 #158、版本 29.0 → 30.0、修订 155，发布标记唯一。2026-11-23 02:21:32 JST 签收并回读。完整回执 G:/cloudflare/myapp/database/changes/feiyue-action-review-budget-20261123/execution-receipt.json。主项目 844 项测试通过，Wrangler dry-run 通过。清单、SQL 和回执三项已推送至 codex/garden-feiyue-action-review-budget-20261123，远端提交 104bd7123de0a27f17ede5546887678f8b3582c9 已核对。


## 2026-11-23 JST · 绯月 Skill 最终候选自审通过

用户要求继续自审，按最新规则跑完五轮，第四、第五轮连续无新问题和无遗留，已停止。逐轮记录位于来源项目 docs/reviews/SKILL_RELEASE_SELF_AUDIT_2026-11-23.md。正式安装待授权，第三方独立审核未执行。

本追加记录更新前一 Skill 候选和正式基线。目标及资料目录不变。正式已另行安装补评更新 2165f39c88c7，REST v5，进程 14388 启动于 2026-11-23 02:10:19.240 JST。正式 Git 参考仍为 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，加此前安装更新。利用两份冻结清单确认补评五项与 Skill 包无交集，已复制这五个正式模块至隔离副本，正式前像和旧启动入口均回读一致。来源工作区以之前记录的 90f672b 基线及本轮 ac7a2b37c6f5485325b235e9cdb60eb457ae27b3 上的两项变更和验证为准。

最终候选 837023461fac，清单 SHA-256 837023461fac86cce8be524d74ffc164b5085163271184d51d6e15a434786168。相对 089792ecb6ec，desktop/conversation-transcription.mjs 补齐带时分的原话提取、仅在全部事项都能确定时的格式错误恢复，以及复核区分字段缺项和内容遗漏。desktop/reminder-command.mjs 将已有时分解析函数导出，复用原解析规则。原 13 项加这一文件合计 14 项，原 3 项新增不变，旧文件由 10 项变成 11 项。新旧摘要、前像和候选文件见 G:/selftool/WebCharacter/work/feiyue-skill-release/windows-files.json、before/、candidate/。测试文件只用于隔离候选。未引入其他并行功能、数据库迁移、回填、Worker、更改端口、凭据、模型或依赖。

实测 work/feiyue-skill-release/real-model.mjs --timed，最终候选同进程真实 Vulkan Qwen3.5-4B-Q4_K_M。沿用随附阶段提示，同一条虚构原话「明天上午九点提醒我给田中回信」，1.0 整理拟稿 10.49 秒，1.1 整理拟稿与复核 13.43 秒。两项均交回 2026-11-24 09:00 JST 待确认提醒，无登记。最终复核返回空 issues。手工注入拟稿 LOCAL_AI_RESULT_INVALID 验证恢复，注入完整字段的缺项误报及内容遗漏，验证备注过滤和保留。真实回执 real-timed-model-receipt.json 的 SHA-256 为 34e4da2b8fac6c2d6bc3a060475c69e40ee3b9172f9b4dd6fb41d3af39ecf484。

候选 33 项回归、来源提醒解析 3 项、Electron 七面板标题栏检查、独立本机权限探针、JS/Python 语法及全部正式前像摘要通过。命令和指标见五轮报告，另见 final-timed-audit-regression.log、timed-final-review-check.json、formal-base-timed-review.json。旧审核中的这三个验收遗留已针对原样例或故障注入复核修正。正式安装的用户验收留待安装后。

安装与恢复步骤沿用前文，执行范围替换为最终候选的 14 项。备份并核对 11 项已有代码和涉及库，同时确认三个新增目标原先不存在。获明确许可后受控停止、按最终摘要替换、按原入口启动并核对 v6 和队列，失败则按本次前像恢复。只测试了隔离候选，正式应用未安装、未重启，未推送 Git，未提交或登记花园。部署与花园登记意愿仍待单独确认。


## 2026-11-23 JST · Windows 绯月手记首问与待确认

**用户要求及验收。** 用户指出关心不必写成问句，要求先检查原题还缺什么、后文有无回答，确认仍缺才结合出处自然发问，避免词语重合判断。依原 11 个真实模型场景、三个补测及自审新增的重复出处和长句场景，核对实际入队和气泡。验收包含关心、已答及明确否定不入队，未决事项只问原题同一项，重复引用后仍检查补答，长句选出可读来由，界面分开展示原话和问句。已按用户要求写入项目「对话、摘要与待确认的开发注意事项」并在 WebCharacter 总开发指南建立索引。

**目标、基线与差异范围。** 仅发布 Windows 本机绯月。实际待发布项目 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，旧实例 PID 14388，JST 2026-11-23 02:10:19.240 启动，实际运行 `desktop`，资料 `output/desktop-profile`，回环 REST v5。已核对监听进程、桌面快捷方式和 HKCU 登录入口；旧安装版本 `2165f39c88c7` 的五个文件摘要与实际一致。正式目录 Git 参考 `39fd098e40ebf7c2c82dd5a6f9944ae98055566e`。来源项目 `G:/selftool/WebCharacter/personal-digital-companion` 在其 Git `ac7a2b37c6f5485325b235e9cdb60eb457ae27b3` 上的定向改动。以实际旧文件为前像三方比较，`personality-diary.mjs` 保留实装的行动评价修正，`screen-question-host.mjs` 仅合入 `threadView`，未带其他对话路由工作。候选 `1a04985f6789`，清单 SHA-256 `1a04985f6789173fc980290c41b2d8c4c34ae7ad52d93e05886d98cb844d09f0`，8 个源码文件另同步 2 份正式入口读取的资源。源码固定为首次实模候选清单 577c66c3b36d 的实际合成结果，后续工作区续答与知识卡片改动均排除。清单、候选及十项前像在 `G:/selftool/WebCharacter/work/feiyue-diary-opening-release-20261123`。

| 文件 | 改动与前后行为 |
| --- | --- |
| `desktop/pending-questions.mjs`、`desktop/diary-audit.mjs` | 保留原句尾标点。历史问号与无问号变体仍去重，无追问占位不入队。 |
| `desktop/emotion-initiative.mjs` | 按核实意图区分待确认和普通关心，不再用问号决定队列。 |
| `desktop/personality-diary.mjs`、`desktop/personality-nags.mjs` | 已绑定原话和可定位后文参与原题核对，已答或无依据止于核对。原话重复不丢后答，长句分成可选短段。只依据有效缺项生成自然问话，引用按编号从已读原文取得。撰写不附带无依据的开口动作，开口理由用已核对结果。 |
| `desktop/screen-question-host.mjs`、`desktop/screen-question-ui.mjs`、`desktop/screen-question.css` | 首次气泡把原话和问句分别显示，历史发言与原来源入口保持原样。 |
| `output/desktop-bundle/screen-question-ui.mjs`、`output/desktop-bundle/screen-question.css` | 同步与对应源码相同的字节。这是实际运行读取的镜像。最初隔离验证定位了只更新源码会导致正式入口引用空白的问题，最终包锁定镜像前后摘要。 |

**数据库、数据和配置。** 无业务 SQL、迁移或回填。保留现有悬念、手记、待确认、本机资料、技能、模型、队列、端口和凭据。无 Cloudflare Worker 部署。花园为获确认后的一次发布元数据登记，按现行规则免整库加密快照。Windows 安装前留存十文件前像，安全退出后针对现有 `personality-memory.sqlite`、`conversations.sqlite`、`reminder-checks.sqlite`、`local-batches.sqlite`、`ai-requests.sqlite` 作本机 SQLite 级备份与完整性检查。不以备份覆盖自然新增资料。

**验证。** 从实装前像组装隔离副本。实际 Electron 运行 `tools/run-electron-check.mjs output/initiative-real-model-recheck.mjs --verify` 完整回放 17/17，复验实际队列、原文及气泡问句。`test-conversation-threads-electron.mjs` 浅色和 `--dark`、`test-panel-titlebar-electron.mjs` 七个面板通过，测试前后十项摘要一致。隔离测试以候选桌面搭配开发仓目前使用的模拟 Worker 夹具，执行 `node --test agent/tests/personality-memory.test.mjs agent/tests/diary-audit.test.mjs agent/tests/emotion-initiative.test.mjs agent/tests/autonomous-idle.test.mjs`，70/70。配合打包目录里早期的测试副本曾出现缺少夹具和旧接口校验差异，未用其替代模拟服务或安装云端代码。来源自审已通过四轮并最后两轮连续无问题，真实模型独立复查 6/6，桌面构建及界面通过。工作区全量 458/459，已知范围外的新闻摘要夹具缺 `reports`，不影响本次候选。开发注意事项见 `docs/DEVELOPMENT.md`，自审见 `docs/reviews/FEIYUE_DIARY_SELF_AUDIT_2026-11-23.md`，候选日志在上述工作目录。正式装好后的实际入口和长期自然轮询尚未验证。独立第三方 AI 审核未执行。

**部署步骤、风险与恢复。** 用户明确确认上述候选后，重新核对正式 PID、启动时刻、十项前像和当前在途业务。待原正式任务、对话、转录、花园及提醒允许正常退出后，使用 `work/feiyue-diary-opening-release-20261123/install.ps1 -Install` 执行保留正式入口的受控重启。校验实际进程、回环端口、各文件摘要、原轮询和待处理状态，按正式已装文件核对气泡与真实模型行为。若更新/启动失败，正常退出候选并恢复同次已核验的前像，再从旧入口启动。现有待确认和历史发言不批量改写，现场自然发生的资料保留。发布后记录实际版本、时间、后检和 Git 提交/普通推送/远端核对，档案排除无关开发改动。

**花园与授权。** 用户已要求部署并表达登记意愿。本次候选的正式安装与受控重启尚待明确确认。已按说明「结构同步新增 0 项」，线上只读基线修订 155，网页角色组件 #16 → 绯月（桌面精灵）#61 当前 30.0。模型预演成功时新增部署 #81 与明细 #159，预计 30.0 → 31.0、修订 155 → 156，批次预留 `feiyue-diary-opening-20261123`。项目与功能基本资料、种子、独立改善及缺陷、关系、平台、链接、数据源、既有发布无需更新。这里只是预案。安装完成后按真实结果与最新基线给出完整清单，经明确确认，先提交最终 SQL，再从新实例 `/infoguide` 核对身份、走本机 REST 一次登记、独立回读与签收。若失败，另以实情准备「发布中」，不生成成功版本。实际安装、登记及本次 Git 同步均未执行。


**实际安装与后检。** 用户明确确认安装本次候选。2026-11-23 03:03:50.761 JST 正式安装 `1a04985f6789`，PID 从 14388 切换到 2356，新实例于 03:03:49.047 JST 启动。正式进程、REST 监听、桌面快捷方式、登录启动项和十项文件摘要均复核。正常退出后完成十项文件及五个 SQLite 本机备份。重启后五个库的完整性检查、待确认、原轮询、提醒和队列回读一致。正式版日常交互和长期自然轮询待用户复验。来源 Git 基线再移植安装差异时保留开发版已有的记忆细化及刷新路径，隔离重跑四个专项测试文件 70/70；实际安装的十项摘要单独保存在 `docs/reviews/FEIYUE_WINDOWS_DIARY_OPENING_RELEASE_1a04985f6789.json`。

**花园实登。** 用户在看到实际结果和完整清单后明确选择「确认按清单登记」。SQL 与清单先提交到花园仓 Git `9a90af4a852daac17a0d17d9af853b1cf45d243b`，确认摘要 `e329cd09bb58d90ac7378f9d9433de3810a4d78e37239e3f5827d9400ab5b222`。重启后的正式 v5 REST 接收唯一批次 `feiyue-diary-opening-20261123`。2026-11-23 03:09:43.455 JST 完成，独立线上只读复核全部实际值一致。部署 #81，明细 #159，项目 #16，功能 #61，版本 30.0 → 31.0，花园修订 156。项目及功能基本资料、种子、独立改善与缺陷、关系、平台、链接、数据源和旧部署未列入本次写入。无 Cloudflare 主站代码部署。

**签收与 Git 留痕。** 03:12:50.600 JST 已从正式 REST 签收，花园仓独立回读和签收回执提交为 `05ac7acdd197085e4cb03acefd68941c71e9e206`。花园 SQL 与回执按本机登记流程留在 Cloudflare 仓本地 `main`，该分支还有其他待同步提交。WebCharacter 源码同步结果随后补记。

**WebCharacter 源码同步。** 发布提交 `5a60b2cb6a9d5eeaee7d58e3ef4326baafe27bf9` 已普通推送到 `origin/codex/workspace-checkpoint-20261120` 并从远端复核。


## 2026-11-23 JST · 绯月 Skill 正式部署准备

用户指令为「准备部署」。本条更新前述 Skill 自审通过记录的候选、实际基线与执行准备。发布目标仍为 Windows 正式绯月 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，沿用原启动入口、原 output/desktop-profile、回环地址 127.0.0.1:8765 和原令牌。

预检发现另行部署的手记首问更新 1a04985f6789 已生效。正式 PID 2356，REST v5，原快捷方式、登录项、回环监听和资料目录一致。用手记包已装十项摘要和实际安装回执核对。Skill 待发布的 14 项只有 desktop/screen-question-host.mjs 前像变化。对照旧前像、正式文件及冻结 Skill 版本逐段合并，保留正式手记首问的 openingSource 和既有气泡样式。Skill 相关三处改动仅为导入技能目录方法、把目录问句识别为已有入口、以及从同一只读目录返回答案。其余 13 项候选与之前通过五轮自审的版本逐字一致。半自动合并脚本为 work/feiyue-skill-release/rebase-diary-opening.mjs。既有 Git 来源及正式参考仍按前述记录，正式业务资料不进入隔离副本。

当前候选 9f30f8978053。完整清单 SHA-256 9f30f89780536c2754a6d40f2854706dffc0c8c37561134df102f9e8fa8879f6。新前像 a703e608758ef663aedfc9afa1c980c0a1230dcac07df51aa801cfe36d4d3f4b，新宿主 ae6a139ea88156c7f0027b415abd24b29ab09e5bb8adadba2a502621c47782f9。范围仍为 11 项替换、3 项新增。无数据库迁移、回填、新凭据、新端口、模型或依赖变更，无 Worker 发布。旧有真实模型回执直接覆盖未变的转录、Skill 加载和模板热更新链。本轮未另重跑模型。改动的问答宿主用独立入口和界面测试复核。

- 隔离候选执行 node --test --test-reporter=spec agent/tests/skill-hot-update.test.mjs agent/tests/skill-directory-question.test.mjs agent/tests/local-rest-garden.test.mjs agent/tests/local-rest-reminders.test.mjs tools/test-conversation-transcription.mjs，34 项通过。新增的问答入口断言检查能显示默认两步流程且不调用模型或业务登记。日志为 prepare-deployment-regression.log。
- 在隔离 Electron 运行 tools/run-electron-check.mjs tools/test-conversation-threads-electron.mjs。浅色用例通过，包括手记来源、首问、关闭、新旧回复、后台整理及 360px 气泡。采用已按实装摘要核对的手记资源，使用合成会话。
- work/feiyue-skill-release/install.ps1 -Mode Preflight 只读通过。14 项摘要、三项新增路径、原正式进程和启动入口已核对。对话转录、花园和提醒批次、桌面任务、轮询、AI 请求五个 SQLite 完整性通过，检查时无在途桌面任务、花园批次、提醒或转录。结果在 install-preflight.json。最初预检因发现问答宿主新前像而停止，重组后复跑通过。
- 同一脚本的 -Mode Rehearse 在隔离副本通过安装中断回退和全量回退，包含新文件移除及 11 项既有文件恢复核验。执行 node work/feiyue-skill-release/rehearse-db-backup.cjs，五个合成库的备份和 SQLite 完整性、前后状态一致性通过。生产资料备份待授权并正常退出后执行。

正式指令为 work/feiyue-skill-release/install.ps1 -Mode Install。脚本会核对本条审核和最终摘要、等在途工作收齐、保留旧代码和五库备份，通过应用自己的正常退出流程停止旧进程，原子安装后按原入口启动。后检核对新进程、原入口、v6 /infoguide、技能目录无令牌 401 和认证读取、原花园与提醒路由及五库完整性。失败时正常停止候选，恢复已核验的旧文件，逐项移除本次新增并重新启动 v5。备份保留原资料，回退默认不覆盖用户数据库。受控重启与正式后检尚未执行，用户目视体验待确认。

本次明确安装授权与花园登记意愿仍待分别确认。第三方独立审核未执行。未安装、重启或推送 Git，未进行本次花园结构同步、制单或写入。其他发布的授权及登记意愿不沿用。


### 绯月 Skill 正式实装结果

用户明确确认安装 9f30f8978053 并受控重启，且同意本次发布登记到花园。具体花园登记清单另行确认。

2026-11-23 03:17:00 JST，候选 9f30f8978053 安装及后检完成。原 PID 2356 正常退出，新 PID 23656 在 03:16:59.671 JST 从原应用入口、原资料目录启动。14 项文件摘要、原快捷方式、登录项和回环 REST v6 通过。未认证访问技能目录返回 401，认证读取 22 项，随附对话转录为 1.7、默认整理和拟稿两步。原花园和提醒路由在册。对话转录 8 条、花园批次 27 条、REST 提醒 1 条及轮询配置保持，相关五个 SQLite 库和安装备份均通过检查。旧代码和库备份位于 G:/selftool/WebCharacter/work/feiyue-skill-release/install-backup-20261123-031650，机器回执为同目录上级 install-receipt.json。正式安装使用 install.ps1 -Mode Install。正式个人资料未写入试验数据，桌宠目视交互待用户验收。

本次不涉及 Worker、数据库结构迁移、回填、新凭据或端口。Git 同步和花园登记分别留痕。花园生产未写入，SQL 未提交，待当前线上基线制单及用户具体清单确认。

#### Git 同步与花园登记草案

在独立工作树基于远端 0394246 组装发布源码，先纳入已实装 REST v5 的提醒兼容依赖，再合并冻结的 14 文件变更，保留基线已提交的其他开发内容。精确暂存 29 项，`git diff --cached --check` 通过。运行 `node --test --test-reporter=spec agent/tests/skill-hot-update.test.mjs agent/tests/skill-directory-question.test.mjs agent/tests/local-rest-garden.test.mjs agent/tests/local-rest-reminders.test.mjs agent/tests/registration-flow.test.mjs tools/test-conversation-transcription.mjs`，51 项通过、0 项失败。发布源码提交 `e817e393651a2d72cf549d71ea144a98763e0e6f` 已推送至 `origin/codex/workspace-checkpoint-20261120`，回读与本地一致。

花园已完成只读结构同步，新增结构对象 0 个。线上修订 156，确认归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，已核对当前版本 31.0 和上次发布 #81。草案 `feiyue-skill-hot-update-20261123` 新增发布 #82 和明细 #160，状态为发布成功，时间为 2026-11-23 03:17:00 JST，推出版本 32.0。审核摘要 `f102031f64319f041d1482a6a2870b5df84e79a1499ea85565ccb7dce78c8c31`。具体清单待用户确认，SQL 尚未提交，花园生产尚未写入。


#### 花园实际登记与独立回读

用户在完整清单后回复「登记」。精确清单和 SQL 的本地 Git 提交为 `1d5bc034e23eef52e4eb5ad520aa1566d11e4d2f`，确认摘要 `f102031f64319f041d1482a6a2870b5df84e79a1499ea85565ccb7dce78c8c31`。正式绯月 REST v6 于 2026-11-23 03:31:26.516 JST 接收批次 `feiyue-skill-hot-update-20261123`，2026-11-23 03:31:52.572 JST 整批完成。独立线上读取确认项目 #16、功能 #61、发布 #82、明细 #160 的关联和实际字段全部相符，发布成功标记唯一，版本 31.0 → 32.0，发布历史 31 → 32，花园修订 156 → 157。 本批仅写发布元数据，适用本项目整库快照豁免。


#### 花园签收与 Git 同步

2026-11-23 03:33:23.722 JST 正式绯月已签收原批次。花园本地回执及总账提交 `390a3e8c97482f113ad48822e367b7970506c1d2`。从花园远端主分支基线只导出本次 SQL、清单、回执和总账新增条目，推送至 `refs/heads/codex/feiyue-skill-hot-update-20261123` 并回读一致，远端提交 `77ace90ecc285cfd72fbe0edf64ddefb673f2368`。桌宠界面待用户复验。


## 2026-11-23 JST · Windows 正式绯月情绪复盘候选 c2da3c2ccbf0

**用户需求与验收。** 用户确认情绪复盘按事件类型组织询问、任务日志默认分段并折叠原始 JSON，要求用截图里的外置 Skill 与技能目录发布登记工作记录验证可保留原欲求，随后要求更新正式版。验收核对模型原始 keep、空引文、同一欲求编号与三语满足条件、无奖励，以及从任务日志按需展开原始快照。此次用户明确选择「本次不登记」。

**目标与基线。** 只更新本机 Windows 绯月，正式目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。原实例 REST v6，PID 11844 于 2026-11-23 04:03:19.596 JST 启动。正式安装基线 4f12e1d6d84e，对应已同步来源提交 f23b2e56055323b35216a83420eaeff89d20f1b7。此次来源为 G:/selftool/WebCharacter/personal-digital-companion 的工作区，开发 Git 基线 03942463b3de924c380ae45a0c29a30bfbbee1c6。实际安装文件和工作区另有其他变更，安装以现有文件逐项合入。

**精确比较与文件。** 以下命令均在 G:/selftool/WebCharacter/work/feiyue-emotion-release-20261123 下运行。windows-files.json 的 SHA-256 为 c2da3c2ccbf0a8b0f9e008f8fe905cfbd0b413a26eb101703dae5545f6d18246。每项列出完整前后 SHA-256，before 与 candidate 两目录分别保存原件与待装文件，使用 `git diff --no-index before candidate` 查看实际差异。开发仓副本在 personal-digital-companion/docs/reviews/FEIYUE_WINDOWS_EMOTION_REPLAY_c2da3c2ccbf0.json。本次 13 项，9 项替换、4 项新增。

- desktop/emotion-service.mjs 及新增 desktop/emotion-prompt.mjs 将原扁平 JSON 输入改为事件证据、事前欲求、表达参考和历史。交流保留双方原话，工作等事件取事实标题。状态决定引文是否可填；保留旧欲求时新欲求字段为空。沿用原状态库和既有奖励结算。
- desktop/conversation-ui.mjs、desktop/conversation.css、desktop/source-updates.mjs 及 output/desktop-bundle 下的 conversation-ui.mjs、conversation.css、emotion-prompt.mjs，使新旧快照打开后按段阅读，并可展开完整原始 JSON。正式文件移植仅取本次日志段落、样式与页面模块接线。
- skills/emotion-appraisal 下更新 source/SKILL.md、source/local-ai.json、latest.json，新增 versions/emotion-appraisal-v2-3/SKILL.md 及 local-ai.json。正式随附版 1.6 升到已验证的 2.3，旧历史版本保留。

**数据与配置。** 数据库迁移、回填、云端部署、端口、凭据、外部依赖及花园数据库写入均无。已有情绪事件与快照仍可读取。试验使用临时个人资料，受控重启前等待在途工作，原个人资料与入口沿用。

**实际检查。** `python -B prepare.py` 完成候选组装。候选目录运行 `node --test qa/agent/tests/emotion-core.test.mjs qa/agent/tests/emotion-initiative.test.mjs`，28/28 通过；开发工作区三组相关回归此前 42/42 通过。进入 qa，用现有 Electron 执行 `tools/run-electron-check.mjs tools/test-emotion-work-replay-electron.mjs`，本机 Aggressive 9B CPU 在 28.222 秒返回 keep 和空引文，数据库保留同一欲求及条件，档位 −4、奖励维持 0；直接写明三语听写已解决打字慢的标题返回 satisfied、逐字证据，奖励维持 3，未原样重建旧欲求。日志深浅色、360 像素窄窗、原始 JSON 完整回读通过。使用开发版隔离 Electron 核对旧日志和标题栏的回归也已通过。`./install.ps1 -Mode Rehearse` 在隔离目录通过安装中断和全量回退两种检查。

**风险与审核重点。** 请核对新模块在正式页面资源、技能源文件和固定版本中的一致性，以及 keep 的空引文和同一欲求回读。正向对照中模型的内心话仍用了期待语气，状态判断和结算正确；两条固定样例不覆盖所有自然语言。CPU 在开发迭代中出现过单次 45 秒超时，沿用原补评机制。本次未跑候选全仓回归，正式界面及真实新事件尚待安装后验证。

**安装、恢复与确认。** 先以 `./install.ps1 -Mode Preflight` 核对正式进程、回环监听、入口、文件前像和资料状态。用户明确确认本候选后才执行 `./install.ps1 -Mode Install`。等待在途任务，备份被替换文件、正常退出、备份含 emotions.sqlite 的八个本机库，再逐项原子安装并经原入口重启。验证新 PID、原资料目录、REST v6、启用的情绪技能 2.3、13 项文件摘要及 SQLite 完整性与关键业务计数。失败时正常退出新实例、按清单恢复旧件、移除本次新增文件，以原入口重启；保留用户数据及备份。安装成功后补记实装版本时间、后检与相关 Git 提交、普通推送及远端回读。当前为部署准备，本候选安装与重启待用户明确许可，独立第三方审核未执行。

候选 c2da3c2ccbf0 正式安装前预检已完成。install.ps1 -Mode Preflight 核对原 PID 11844、REST v6、快捷方式、登录启动入口及 13 项前像通过，八个资料库 quick_check 均为 ok，检查时无在途桌面任务、提醒、花园或转录。用户选定本次跳过花园，结构同步命令被自动审批拒绝，未执行，花园无写入。


### 情绪复盘 c2da3c2ccbf0 正式安装回执

用户确认安装。本机于 2026-11-23 04:21:53 JST 完成 13 项文件安装，原 PID 11844 正常退出，新 PID 26996 于 04:21:52 JST 从原入口及资料目录启动。已核对 13 项 SHA-256、八个 SQLite 库安装前后完整性及原轮询配置。正式 REST v6 返回随附情绪技能 2.3，匿名读取技能目录为 401。代码及本机资料备份保存在发布工作目录的 install-backup-20261123-042142。

使用实际安装路径的模型、服务及页面，以临时测试资料运行 installed-replay.mjs。截图样例在 CPU 上用时 26.021 秒，回执为 keep、空引文，SQLite 中同一欲求及满足条件保留，档位 −4、奖励维持 0。验收标题对照返回 satisfied、原文引证、维持 3 次，未重建同一欲求。正向对照的内心话仍带期待语气。任务日志分段、原始 JSON 折叠及展开回读、深浅色和窄窗通过；正式个人资料的日常使用体验待用户复验。本次无迁移，按用户决定跳过花园登记。

## 2026-11-23 JST · Windows 绯月知识库一期安装候选

### 需求与验收

- 原始需要是绯月先查询本机知识解决不懂的问题，同类疑问第三次形成待确认草稿，用户能浏览和修正。按 [REQUIREMENTS.md](REQUIREMENTS.md#正向与负向激励库) 的 K1 至 K7 和 [详细设计](docs/DESIGN.md) 检查两库定义、适用条件、替代做法、例外、原事件去重、跨重启计数、正文保护及恢复。一期为本机能力。服务器同步和修正页属二期，知识驱动的 Skill 修订属设计。
- 用户后续要求可迁移的一套密钥、每周和每月各一份、藏书室风格，以及正向、负向、待我确认三列均可分页。同一备份恢复点合并显示。三个目录每页六条，底栏保留条目数和上一页、下一页。切换分类、搜索及筛选回到第一页，正文按需打开，时间用 JST。正式资料以空知识库起步，演示数据只用于验证。

### 目标、基线与核对方法

- 目标为 Windows 绯月本机正式安装版，根目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。原应用目录为该根目录的 `desktop`，资料目录为 `output/desktop-profile`，沿用已核对的桌面快捷方式、登录项以及共用 Electron 运行时。回环接口版本为 v6。预检核对了端口、进程、实际参数及资料归属，未发现既有知识库。
- 来源是 `G:/selftool/WebCharacter/personal-digital-companion`。Git 工作区基线为 `03942463b3de924c380ae45a0c29a30bfbbee1c6`，知识库改动来自该工作区。实际正式基线为最近已安装的 `4f12e1d6d84e`。工作区还有并行开发，候选按正式文件的原始内容和差异逐段合入本次范围，保留前版主动质问续答、技能目录和其它已安装改动。
- 候选 `07540ceb486d`，清单 SHA-256 为 `07540ceb486d4e08da17fbe09849f8b9659722f389315b1c798ac4b6545319d9`，共 33 文件，含 21 个替换和 12 个新增。从仓库根目录的 `work/feiyue-knowledge-release-20261123/` 查看 `before/`、`candidate/` 和 `windows-files.json`。用 `git diff --no-index -- work/feiyue-knowledge-release-20261123/before work/feiyue-knowledge-release-20261123/candidate` 重放完整差异。可查 `prepare.mjs` 的限定差异和 `install.ps1` 的逐项核验。候选清单摘要标识本地安装，Git 同步状态另在实际安装回执补记。

### 前后行为与文件

| 范围 | 变更及文件 |
| --- | --- |
| 目录与入口 | 原菜单没有知识库。角色菜单和托盘添加知识库，月印窗口含正向、负向、待确认、备份，三份目录分页。涉及 `desktop/shell.mjs`、`menu-layout.json`、`source-updates.mjs`、`knowledge-host.mjs`、`knowledge-preload.cjs`、`knowledge.html`、`knowledge.css`、`knowledge-ui.mjs`。 |
| 应用与纠正 | 原问答和拟稿缺少独立的知识查询与规则纠正。新增按入口匹配现行规则、识别例外、尝试回答与统计独立实例，待确认草稿仍由用户定稿，原始提交沿业务入口确认。涉及 `desktop/knowledge-runtime.mjs`、`screen-question-host.mjs`、`screen-question-preload.cjs`、`screen-question-ui.mjs`、`screen-question.html`、`conversation-thread-replies.mjs`、`conversation-threads.mjs`、`conversation-transcription.mjs`、`diary-audit.mjs`、`emotion-initiative.mjs`、`personality-nags.mjs`、`private-chat.mjs`、`registration-draft.mjs`、`registration-flow.mjs`、`scene-curiosity.mjs`、`server-task-command.mjs`。 |
| 本机推理和诊断 | 原 AI 队列会留诊断快照。知识核对和带知识片段的转录推理使用同一模型的内存入口。转录中间状态仅保存条目编号和修订，加载资料时检验条目仍生效且修订一致。知识相关的服务器任务拟稿走本机拟稿与复审。涉及 `desktop/ai-workflow-model.mjs`、`knowledge-runtime.mjs`、`knowledge-host.mjs`、`conversation-transcription.mjs`、`server-task-command.mjs`。 |
| 存储与恢复 | 增加 `desktop/knowledge-store.mjs`、`knowledge-keyring.mjs`、`knowledge-backups.mjs`。两库及备份共享一个可导入导出的 32 字节密钥，正文用 AES-256-GCM。按日本自然周和月轮转，各保留一份。恢复前预览并校验，保留原件，切换中断按已确认的暂存副本继续。 |
| 安装资源 | `output/desktop-bundle/` 由候选桌面源同步 `knowledge.html`、`knowledge.css`、`knowledge-ui.mjs`、`screen-question.html`、`screen-question-ui.mjs`。 |

- 新建独立本机 `knowledge.sqlite`（结构版本 2）、`knowledge.key` 及 `knowledge-backups/`。正式基线现有资料回填、现有表变更、SQL 迁移、配置变更、凭据、REST 接口变更、Worker 或线上业务库影响均为无。独立库沿用正式安装使用的 Node SQLite 能力。首次启动以空库生成周、月备份。退出重启沿用既有启动入口与资料目录。仅补新功能所需的应用文件。

### 已执行验证与待验证

- `node work/feiyue-knowledge-release-20261123/prepare.mjs`，候选文件的前像、清单摘要、组装及 JS 语法检查通过。候选应用快照与正式基线分开。
- 在候选树运行 `node --test agent/tests/knowledge-library.test.mjs`，11 项通过。运行 `node --test --test-name-pattern 知识核对 agent/tests/ai-workflow.test.mjs`，阻止正文进入请求库和诊断快照的用例通过。
- 运行 `node --test agent/tests/ai-workflow.test.mjs`，候选 13 通过、2 失败。正式基线跳过新加的隐私用例后为 12 通过、2 失败。两条原有失败均涉及手记复审。
- 回归运行 `node --test` 选取 `unified-conversation`、`screen-question-host`、`desktop-screen-question`、`registration-flow`、`personality-memory`、`diary` 六套测试。候选与纯正式基线各 37 通过、16 失败，失败用例完全相同。标题栏回归 `tools/test-panel-titlebar-electron.mjs` 两树均走过任务窗口验证，均在旧 AI 诊断快照的「技能目录登记」断言停止。知识库窗口有独立的窄窗、浅深色与标题栏测试。原有失败保留，证据为候选工作目录中的候选/基线日志。
- Electron 使用候选树的 `tools/run-electron-check.mjs tools/test-knowledge-electron.mjs --real-cpu` 执行。核对右键首开、浅深色原生按钮避让、真实 Qwen3.5-4B CPU 对改述的规则应用、规则例外、单密钥导入导出及恢复预览。另在 360/590 宽度和浅深色下实际翻三个目录，核对固定底栏、首尾按钮、筛选、搜索重置和条目修订引用。测试数据仅存在候选隔离资料。
- `node --disable-warning=ExperimentalWarning work/feiyue-knowledge-release-20261123/install-knowledge-state.mjs <候选根> <隔离资料>` 读取当前库和两个档案，完整性、匹配密钥和档案数量均通过。用 `install.ps1 -Mode Rehearse` 演练应用文件写到第 24 项时中断的回退，以及写完 33 项后的完整回退，均通过。本次正式重启、正式资料和实际入口的安装后验收尚待执行。

### 安装、后检与恢复

1. 获得针对本候选的安装确认，复查本文件与清单以及正式基线前像。候选的 `install.ps1 -Mode Preflight` 只读核对监听、实际运行应用及数据完整性。源目录、摘要或资料基线变化先重验。
2. 通过 `install.ps1 -Mode Install` 等待本机在途任务、登记、提醒、转录结束，保留 21 个替换文件，走应用正常退出。退出后对现有七份 SQLite 做一致性副本及快速检查。逐个原子替换或新增候选文件并重启同一安装入口。
3. 核对新 PID、启动时间、应用和资料目录、快捷方式、登录项、v6 权限检查与技能目录、数据库完整性和旧资料计数。只读验证新知识库、密钥、周档和月档。用正式菜单核对实际打开知识库与目录页面，请用户验收。记录实际版本、JST、运行回执和 Git 状态。
4. 未正常退出或基线文件发生变化时停止。写入或启动验证失败时正常退出候选，按反序恢复检查过的旧应用文件，仅移除本次新增应用文件，重启基线。新建知识资料及旧 SQLite 留存副本保留。发现数据异常时用现场和备份核对，存量资料恢复另行确认。重点复核三次计数的幂等、周月轮换和恢复顺序、密钥迁移、窗口首开，以及正文是否进入云端或本机诊断快照。

### 确认、花园与第三方审核

- 用户请求先安装。本候选的发布确认待取得。第三方审核未执行。
- 花园按 2026-11-23 JST 规则默认登记，清单及执行另行确认。实际只读核对得到项目「网页角色组件」编号 16，功能「绯月（桌面精灵）」编号 61，当前 `32.0`。成功后新规则应为 `32.1`。现有花园模型按成功部署次数计算主版本，本次预计计算为 `33.0`。版本算法待支持新步长后再制最终清单和精确 SQL，按实际发布结果另行确认。花园写入、清单确认及第三方审核均未执行。



## 2026-11-23 JST · Windows 绯月七日新闻与社论候选 20bc621f3af4

**用户需求与验收。** 按拟真页续编跨天新闻，全部、社会、科技和市场各保留五条热点及五条其他重点的席位。同一事件只有一个主题，标题随最新实质进展更新。满 48 小时无进展移到「暂未更新」，连续 168 小时才撤榜。新闻发展和社媒两条历史随话题归档，来源区可独立滚动。社论按同一近 72 小时窗口，最多三组关键词查 X 和 Reddit，合并摘要、标注原帖与变化，两站合计占用至多 70% 免费额度。验收还要求真实本机模型的标题质量、逐阶段落盘与恢复。完整口径见 REQUIREMENTS.md 的「七日新闻编辑与社论风向」及 docs/reviews/NEWS_EDITORIAL_SKILL_REVIEW_2026-11-23.md。

**目标及基线。** Windows 本机正式绯月，应用根目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。当前实装版本 4f12e1d6d84e，对应发布源码 f23b2e56055323b35216a83420eaeff89d20f1b7。实测 Electron PID 11844，启动 2026-11-23 04:03:19.596 JST，原应用和 output/desktop-profile，回环 REST v6。安装工作树 Git HEAD 39fd098，已有多次后续实装内容，采用实际文件 SHA-256 作前像。开发来源为 G:/selftool/WebCharacter/personal-digital-companion 工作区、Git HEAD 03942463b3de924c380ae45a0c29a30bfbbee1c6。本次与情绪复盘候选独立，若实际安装前像变化须重新组包核验。

**精确比较与范围。** 候选和安装工具位于 G:/selftool/WebCharacter/work/feiyue-news-release-20261123。windows-files.json 的 SHA-256 为 20bc621f3af4cb2d70e3d46d90ddef9161dfc70f87c9aa63924e13403c8e7764，35 项，20 项替换、15 项新增。从该目录用 git diff --no-index before candidate 查看实际文件差异，逐文件对照 before 和 after 哈希。源仓清单为 docs/reviews/FEIYUE_WINDOWS_NEWS_EDITORIAL_20bc621f3af4.json。

- desktop/news-briefing.mjs、news-history.mjs、news-layout.mjs、news-market.mjs、news-board.mjs 将已有报道按事件续写，持久保存各栏席位和本机归并标记。首轮收拢已收录事件的重复分组，保留各来源原链接；后续持续累计节点。
- desktop/news-editor.mjs、news-editorial.mjs 通过共享 AI 池分离拟标题、复核、汇总、提词和社媒归纳。只有程序校验和审核通过的标题替换当期标题。流转按话题编号和实质进展保存；已保存的平台回包可复用。
- desktop/news-panel-host.mjs、news-panel-preload.cjs、news-panel-ui.mjs、news-panel.html、news-editorial.css、news-heatmap.mjs 以及相应五项 output/desktop-bundle 页面资源，提供按报道数占比的热力图、独立话题图、暂未更新折叠区、两条时间流、引用和来源独立滚动。社论历史按需读取。
- desktop/shell.mjs、reminder-checks.mjs、poll-scheduler.mjs、source-updates.mjs 仅移植本次新闻接线。加入每 10 分钟至多推进一步的编辑轮询，停用新闻关注时暂停。保留其余已装轮询、页面模块和功能。
- workflows/comfyui/news_social.py、tavily_search.py、search_budget.py 接入共享预算和两路限域查询，按帖子时间截取。有预占但无回执时保存待核对状态。
- skills/news-editorial 变更为随附 Skill 1.6。skills/feiyue-interaction 的能力目录与发布快照从正式 3.1 增到 3.2，仅登记本次新闻编辑入口。

**数据库、回填和配置。** 首次启动自动新增本机 reminder-checks.sqlite 的 news_boards、news_editorial 两表、新闻迁移标记 3 和轮询条目。既有新闻事件按证据归并，来源索引保留；现有社媒历史无回填。第一次有效社媒请求在既有本机预算库建立 news-editorial 分配记录。保留原资料目录、凭据、模型、监听端口和启动方式。其余业务库迁移、Cloudflare Worker 发布、远端业务库写入和服务配置改动均无。花园发布元数据另按确认清单办理。

**已执行检查。** 隔离候选从真实安装文件组装，JS 逐文件语法检查通过，随附目录加载总纲 3.2 和新闻技能 1.6。候选里执行 node --test --test-concurrency=1 agent/tests/news-editorial.test.mjs agent/tests/news-briefing.test.mjs，21/21 通过；开发工作区新闻和共用队列回归 35/35 通过，Python 限域日期与共享预算专项通过。候选用独立 Electron 通过主题折叠、热力图、社论历史懒加载、原帖、来源独立滚动。check-migration.mjs 使用正式 SQLite 的只读隔离副本，迁入前 425 个事件、438 个来源索引，迁入后 360 个事件、438 个来源索引，无孤立链接，quick_check 和重入通过。真实本机模型对四类标题及保存的 X、Reddit 回包验证见上述开发复核。本次准备未发起新社媒请求。

**审核重点与未完成项。** 检查同一话题改名时的编号与归档、新闻迁移对旧节点的影响、热力块及图资源按需载入、两站共用账户的额度预占。部分缺少事件线索的笼统标题仍可能留为独立项。Reddit 原帖时间缺证据时显示待核实。正式安装后实机视觉和真实查询计费尚待验证，第三方独立审核未执行。

安装工具的 -Mode Rehearse 已在隔离目录通过 35 项安装、模拟中断回退及完整回退。正式安装前会再核对原实例和前像。

**安装及回退。** 候选目录 install.ps1 先核对完整审核、SHA-256、实例、桌面快捷方式和登录入口，等待在途事务。备份逐个旧文件，通过应用正常退出，备份含新闻库的七个 SQLite，逐项原子替换，从原入口受控启动。后检核对新 PID、同一资料目录、REST v6、未认证 401、正式技能目录 1.6、两张本机表、一次性迁移、编辑间隔、旧轮询和来源索引完整性。安装失败按清单恢复原文件，移除本次新增并重启原入口。数据库备份保留，正常代码回退不删除候选期间产生的新资料，只有核对实时新增记录后才另处理数据恢复。正式实装结果、版本、时间、Git 提交与推送回读待实际执行后追加。

**花园及确认。** 按用户规则默认登记。已执行主项目现行结构同步，远端仅导出结构，本机补项 0。只读当前花园修订 157，归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，现值 32.0，历史 32 次，最近发布 #82／明细 #160，当前批次 feiyue-news-editorial-20261123 没有登记。拟在成功后新增一条发布及一条关联 #61 的明细，用实际版本、JST 时间和结果，功能版本 32.0 → 32.1；不更新项目、种子、改善、Bug、关系和既有发布。若实际失败，登记发布中并记失败原因，保留成功版本。现行花园模型以发布总次数作为主版本，成功发布会写成 33.0，无法执行新步长；禁止手填不一致版本。待模型支持及同批次最终清单确认前不提交生产花园写入，也不将安装与花园回执混为一项。候选实装与重启待用户确认。

本次正式安装的发布源码、技能、测试及审核记录已从独立工作树普通推送到 origin/codex/workspace-checkpoint-20261120，远端回读提交 827d0a476d9c91085fc981790070c8806fab4d2b 与发布源码一致。该发布工作树三组专项测试 41/41 通过。


## 2026-11-23 JST · Windows 绯月七日新闻与社论候选 0585430f5e6d

**用户需求与验收。** 按拟真页续编跨天新闻，全部、社会、科技和市场各保留五条热点及五条其他重点的席位。同一事件只有一个主题，标题随最新实质进展更新。满 48 小时无进展移到「暂未更新」，连续 168 小时才撤榜。新闻发展和社媒两条历史随话题归档，来源区可独立滚动。社论按同一近 72 小时窗口，最多三组关键词查 X 和 Reddit，合并摘要、标注原帖与变化，两站合计占用至多 70% 免费额度。验收还要求真实本机模型的标题质量、逐阶段落盘与恢复。完整口径见 REQUIREMENTS.md 的「七日新闻编辑与社论风向」及 docs/reviews/NEWS_EDITORIAL_SKILL_REVIEW_2026-11-23.md。

**目标及基线。** Windows 本机正式绯月，应用根目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。当前实装版本 c2da3c2ccbf0，情绪复盘安装回执为 2026-11-23 04:21:53.805 JST。实测 Electron PID 26996，启动 2026-11-23 04:21:52.512 JST，沿用原应用和 output/desktop-profile，回环 REST v6。安装工作树 Git HEAD 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，已有多次后续实装内容，采用实际文件 SHA-256 作前像。开发来源为 G:/selftool/WebCharacter/personal-digital-companion 工作区、Git HEAD 03942463b3de924c380ae45a0c29a30bfbbee1c6。候选 0585430f5e6d 取代 20bc621f3af4，重新核对当前安装的 35 项前后像完全一致，只更正安装基线标识。保留已实装情绪复盘内容。

**精确比较与范围。** 候选和安装工具位于 G:/selftool/WebCharacter/work/feiyue-news-release-20261123。windows-files.json 的 SHA-256 为 0585430f5e6daf7af6006ac304f4265912ebae0038b749268350feb1f37d3111，35 项，20 项替换、15 项新增。从该目录用 git diff --no-index before candidate 查看实际文件差异，逐文件对照 before 和 after 哈希。源仓清单为 docs/reviews/FEIYUE_WINDOWS_NEWS_EDITORIAL_0585430f5e6d.json。

- desktop/news-briefing.mjs、news-history.mjs、news-layout.mjs、news-market.mjs、news-board.mjs 将已有报道按事件续写，持久保存各栏席位和本机归并标记。首轮收拢已收录事件的重复分组，保留各来源原链接；后续持续累计节点。
- desktop/news-editor.mjs、news-editorial.mjs 通过共享 AI 池分离拟标题、复核、汇总、提词和社媒归纳。只有程序校验和审核通过的标题替换当期标题。流转按话题编号和实质进展保存；已保存的平台回包可复用。
- desktop/news-panel-host.mjs、news-panel-preload.cjs、news-panel-ui.mjs、news-panel.html、news-editorial.css、news-heatmap.mjs 以及相应五项 output/desktop-bundle 页面资源，提供按报道数占比的热力图、独立话题图、暂未更新折叠区、两条时间流、引用和来源独立滚动。社论历史按需读取。
- desktop/shell.mjs、reminder-checks.mjs、poll-scheduler.mjs、source-updates.mjs 仅移植本次新闻接线。加入每 10 分钟至多推进一步的编辑轮询，停用新闻关注时暂停。保留其余已装轮询、页面模块和功能。
- workflows/comfyui/news_social.py、tavily_search.py、search_budget.py 接入共享预算和两路限域查询，按帖子时间截取。有预占但无回执时保存待核对状态。
- skills/news-editorial 变更为随附 Skill 1.6。skills/feiyue-interaction 的能力目录与发布快照从正式 3.1 增到 3.2，仅登记本次新闻编辑入口。

**数据库、回填和配置。** 首次启动自动新增本机 reminder-checks.sqlite 的 news_boards、news_editorial 两表、新闻迁移标记 3 和轮询条目。既有新闻事件按证据归并，来源索引保留；现有社媒历史无回填。第一次有效社媒请求在既有本机预算库建立 news-editorial 分配记录。保留原资料目录、凭据、模型、监听端口和启动方式。其余业务库迁移、Cloudflare Worker 发布、远端业务库写入和服务配置改动均无。花园发布元数据另按确认清单办理。

**已执行检查。** 隔离候选从真实安装文件组装，JS 逐文件语法检查通过，随附目录加载总纲 3.2 和新闻技能 1.6。候选里执行 node --test --test-concurrency=1 agent/tests/news-editorial.test.mjs agent/tests/news-briefing.test.mjs，21/21 通过；开发工作区新闻和共用队列回归 35/35 通过，Python 限域日期与共享预算专项通过。候选用独立 Electron 通过主题折叠、热力图、社论历史懒加载、原帖、来源独立滚动。check-migration.mjs 使用正式 SQLite 的只读隔离副本，迁入前 425 个事件、438 个来源索引，迁入后 360 个事件、438 个来源索引，无孤立链接，quick_check 和重入通过。真实本机模型对四类标题及保存的 X、Reddit 回包验证见上述开发复核。本次准备未发起新社媒请求。

**审核重点与未完成项。** 检查同一话题改名时的编号与归档、新闻迁移对旧节点的影响、热力块及图资源按需载入、两站共用账户的额度预占。部分缺少事件线索的笼统标题仍可能留为独立项。Reddit 原帖时间缺证据时显示待核实。正式安装后实机视觉和真实查询计费尚待验证，第三方独立审核未执行。

安装工具的 -Mode Rehearse 已在隔离目录通过 35 项安装、模拟中断回退及完整回退。正式安装前会再核对原实例和前像。

**安装及回退。** 候选目录 install.ps1 先核对完整审核、SHA-256、实例、桌面快捷方式和登录入口，等待在途事务。备份逐个旧文件，通过应用正常退出，备份含新闻库的七个 SQLite，逐项原子替换，从原入口受控启动。后检核对新 PID、同一资料目录、REST v6、未认证 401、正式技能目录 1.6、两张本机表、一次性迁移、编辑间隔、旧轮询和来源索引完整性。安装失败按清单恢复原文件，移除本次新增并重启原入口。数据库备份保留，正常代码回退不删除候选期间产生的新资料，只有核对实时新增记录后才另处理数据恢复。正式实装结果、版本、时间、Git 提交与推送回读待实际执行后追加。

**花园及确认。** 按用户规则默认登记。已执行主项目现行结构同步，远端仅导出结构，本机补项 0。只读当前花园修订 157，归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，现值 32.0，历史 32 次，最近发布 #82／明细 #160，当前批次 feiyue-news-editorial-20261123 没有登记。拟在成功后新增一条发布及一条关联 #61 的明细，用实际版本、JST 时间和结果，功能版本 32.0 → 32.1；不更新项目、种子、改善、Bug、关系和既有发布。若实际失败，登记发布中并记失败原因，保留成功版本。现行花园模型以发布总次数作为主版本，成功发布会写成 33.0，无法执行新步长；禁止手填不一致版本。待模型支持及同批次最终清单确认前不提交生产花园写入，也不将安装与花园回执混为一项。候选实装与重启待用户确认。

## 2026-11-23 JST · Windows 绯月知识库一期安装候选 0279cbf32be3

### 需求与验收

- 原始需要是绯月先查询本机知识解决不懂的问题，同类疑问第三次形成待确认草稿，用户能浏览和修正。按 [REQUIREMENTS.md](REQUIREMENTS.md#正向与负向激励库) 的 K1 至 K7 和 [详细设计](docs/DESIGN.md) 检查两库定义、适用条件、替代做法、例外、原事件去重、跨重启计数、正文保护及恢复。一期为本机能力。服务器同步和修正页属二期，知识驱动的 Skill 修订属设计。
- 用户后续要求可迁移的一套密钥、每周和每月各一份、藏书室风格，以及正向、负向、待我确认三列均可分页。同一备份恢复点合并显示。三个目录每页六条，底栏保留条目数和上一页、下一页。切换分类、搜索及筛选回到第一页，正文按需打开，时间用 JST。正式资料以空知识库起步，演示数据只用于验证。

### 目标、基线与核对方法

- 目标为 Windows 绯月本机正式安装版，根目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。原应用目录为该根目录的 `desktop`，资料目录为 `output/desktop-profile`，沿用已核对的桌面快捷方式、登录项以及共用 Electron 运行时。回环接口版本为 v6。预检核对了端口、进程、实际参数及资料归属，未发现既有知识库。
- 来源是 `G:/selftool/WebCharacter/personal-digital-companion`。Git 工作区基线为 `03942463b3de924c380ae45a0c29a30bfbbee1c6`，知识库改动来自该工作区。实际正式基线为最近已安装的 `9c9a1c162aed`，PID 11376 于 2026-11-23 04:26:37 JST 从原应用入口启动。工作区还有并行开发，候选按正式文件的原始内容和差异逐段合入本次范围，保留已装情绪复盘 c2da3c2ccbf0（13 项已核对摘要，包括共用资源清单中的情绪段落接线）、主动质问续答、技能目录和固定复审 9c9a1c162aed。核对在这轮准备期间实际安装的 34 个固定复审文件，将三个共有文件的知识库差异移植到最新基线。旧候选 07540ceb486d 和 9fb92799f156 因实际前像变化被取代，均未安装。
- 候选 `0279cbf32be3`，清单 SHA-256 为 `0279cbf32be3b1ac287eddee83d310681a30f7d3d8b5ae2dc7768c018322d41a`，共 33 文件，含 21 个替换和 12 个新增。从仓库根目录的 `work/feiyue-knowledge-release-20261123/` 查看 `before/`、`candidate/` 和 `windows-files.json`。用 `git diff --no-index -- work/feiyue-knowledge-release-20261123/before work/feiyue-knowledge-release-20261123/candidate` 重放完整差异。可查 `prepare.mjs` 的限定差异、`rebase-installed.mjs` 的实装基线合并和 `install.ps1` 的逐项核验。候选清单摘要标识本地安装，Git 同步状态另在实际安装回执补记。

### 前后行为与文件

| 范围 | 变更及文件 |
| --- | --- |
| 目录与入口 | 原菜单没有知识库。角色菜单和托盘添加知识库，月印窗口含正向、负向、待确认、备份，三份目录分页。涉及 `desktop/shell.mjs`、`menu-layout.json`、`source-updates.mjs`、`knowledge-host.mjs`、`knowledge-preload.cjs`、`knowledge.html`、`knowledge.css`、`knowledge-ui.mjs`。 |
| 应用与纠正 | 原问答和拟稿缺少独立的知识查询与规则纠正。新增按入口匹配现行规则、识别例外、尝试回答与统计独立实例，待确认草稿仍由用户定稿，原始提交沿业务入口确认。涉及 `desktop/knowledge-runtime.mjs`、`screen-question-host.mjs`、`screen-question-preload.cjs`、`screen-question-ui.mjs`、`screen-question.html`、`conversation-thread-replies.mjs`、`conversation-threads.mjs`、`conversation-transcription.mjs`、`diary-audit.mjs`、`emotion-initiative.mjs`、`personality-nags.mjs`、`private-chat.mjs`、`registration-draft.mjs`、`registration-flow.mjs`、`scene-curiosity.mjs`、`server-task-command.mjs`。 |
| 本机推理和诊断 | 原 AI 队列会留诊断快照。知识核对和带知识片段的转录推理使用同一模型的内存入口。转录中间状态仅保存条目编号和修订，加载资料时检验条目仍生效且修订一致。知识相关的服务器任务拟稿走本机拟稿与复审。涉及 `desktop/ai-workflow-model.mjs`、`knowledge-runtime.mjs`、`knowledge-host.mjs`、`conversation-transcription.mjs`、`server-task-command.mjs`。 |
| 存储与恢复 | 增加 `desktop/knowledge-store.mjs`、`knowledge-keyring.mjs`、`knowledge-backups.mjs`。两库及备份共享一个可导入导出的 32 字节密钥，正文用 AES-256-GCM。按日本自然周和月轮转，各保留一份。恢复前预览并校验，保留原件，切换中断按已确认的暂存副本继续。 |
| 安装资源 | `output/desktop-bundle/` 由候选桌面源同步 `knowledge.html`、`knowledge.css`、`knowledge-ui.mjs`、`screen-question.html`、`screen-question-ui.mjs`。 |

- 新建独立本机 `knowledge.sqlite`（结构版本 2）、`knowledge.key` 及 `knowledge-backups/`。正式基线现有资料回填、现有表变更、SQL 迁移、配置变更、凭据、REST 接口变更、Worker 或线上业务库影响均为无。独立库沿用正式安装使用的 Node SQLite 能力。首次启动以空库生成周、月备份。退出重启沿用既有启动入口与资料目录。仅补新功能所需的应用文件。

### 已执行验证与待验证

- `node work/feiyue-knowledge-release-20261123/prepare.mjs`，候选文件的前像、清单摘要、组装及 JS 语法检查通过。候选应用快照与正式基线分开。
- 在候选树运行 `node --test agent/tests/knowledge-library.test.mjs`，11 项通过。运行 `node --test --test-name-pattern 知识核对 agent/tests/ai-workflow.test.mjs`，阻止正文进入请求库和诊断快照的用例通过。
- 回归运行 `node --test --test-skip-pattern 知识核对` 选取 `unified-conversation`、`screen-question-host`、`desktop-screen-question`、`registration-flow`、`personality-memory`、`diary`、`ai-workflow` 七套测试。最终候选与最新正式基线均为 50 项通过、17 项既有失败，失败集合相同。候选的七个现有窗口另经 `tools/test-panel-titlebar-electron.mjs` 验证通过，含深浅色、原生标题栏、热加载及既有轮询设置。
- Electron 使用候选树的 `tools/run-electron-check.mjs tools/test-knowledge-electron.mjs --real-cpu` 执行。核对右键首开、浅深色原生按钮避让、真实 Qwen3.5-4B CPU 对改述的规则应用、规则例外、单密钥导入导出及恢复预览。另在 360/590 宽度和浅深色下实际翻三个目录，核对固定底栏、首尾按钮、筛选、搜索重置和条目修订引用。测试数据仅存在候选隔离资料。
- `node --disable-warning=ExperimentalWarning work/feiyue-knowledge-release-20261123/install-knowledge-state.mjs <候选根> <隔离资料>` 读取当前库和两个档案，完整性、匹配密钥和档案数量均通过。用 `install.ps1 -Mode Rehearse` 演练应用文件写到第 24 项时中断的回退，以及写完 33 项后的完整回退，均通过。本次正式重启、正式资料和实际入口的安装后验收尚待执行。

### 安装、后检与恢复

1. 获得针对本候选的安装确认，复查本文件与清单以及正式基线前像。候选的 `install.ps1 -Mode Preflight` 只读核对监听、实际运行应用及数据完整性。源目录、摘要或资料基线变化先重验。
2. 通过 `install.ps1 -Mode Install` 等待本机在途任务、登记、提醒、转录结束，保留 21 个替换文件，走应用正常退出。退出后对现有八份 SQLite 执行只读快速检查。按 2026-11-23 JST 个人发布规则，存量业务库无结构或数据变更，跳过数据库备份。知识库的三个新增目标在预检确认原先不存在。逐个原子替换或新增候选文件并重启同一安装入口。
3. 核对新 PID、启动时间、应用和资料目录、快捷方式、登录项、v6 权限检查与技能目录、数据库完整性和旧资料计数。只读验证新知识库、密钥、周档和月档。用正式菜单核对实际打开知识库与目录页面，请用户验收。记录实际版本、JST、运行回执和 Git 状态。
4. 未正常退出或基线文件发生变化时停止。写入或启动验证失败时正常退出候选，按反序恢复检查过的旧应用文件，仅移除本次新增应用文件，重启基线。保留新建知识资料。发现资料异常时保留现场核对，存量资料恢复另行确认。重点复核三次计数的幂等、周月轮换和恢复顺序、密钥迁移、窗口首开，以及正文是否进入云端或本机诊断快照。

### 确认、花园与第三方审核

- 用户请求先安装。本候选的发布确认待取得。第三方审核未执行。
- 花园按 2026-11-23 JST 规则默认登记，清单及执行另行确认。实际只读核对得到项目「网页角色组件」编号 16，功能「绯月（桌面精灵）」编号 61，当前 `32.0`。成功后新规则应为 `32.1`。现有花园模型按成功部署次数计算主版本，本次预计计算为 `33.0`。版本算法待支持新步长后再制最终清单和精确 SQL，按实际发布结果另行确认。花园写入、清单确认及第三方审核均未执行。


候选 0279cbf32be3 的 `install.ps1 -Mode Preflight` 已通过。只读核对 33 项前像及新增目标、PID 11376、REST v6、快捷方式、登录启动项和知识资料原先不存在。八个现有 SQLite 的 quick_check 均为 ok，检查时无在途任务。实际安装与重启待本次确认。



## 2026-11-23 JST · Windows 绯月七日新闻与社论候选 ea7695ce5088

**用户需求与验收。** 按拟真页续编跨天新闻，全部、社会、科技和市场各保留五条热点及五条其他重点的席位。同一事件只有一个主题，标题随最新实质进展更新。满 48 小时无进展移到「暂未更新」，连续 168 小时才撤榜。新闻发展和社媒两条历史随话题归档，来源区可独立滚动。社论按同一近 72 小时窗口，最多三组关键词查 X 和 Reddit，合并摘要、标注原帖与变化，两站合计占用至多 70% 免费额度。验收还要求真实本机模型的标题质量、逐阶段落盘与恢复。完整口径见 REQUIREMENTS.md 的「七日新闻编辑与社论风向」及 docs/reviews/NEWS_EDITORIAL_SKILL_REVIEW_2026-11-23.md。

**目标及基线。** Windows 本机正式绯月，应用根目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。当前实装版本 9c9a1c162aed，手记和对话修订安装回执为 2026-11-23 04:26:38.295 JST。实测 Electron PID 11376，启动 2026-11-23 04:26:37.259 JST，沿用原应用和 output/desktop-profile，回环 REST v6。安装工作树 Git HEAD 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，已有多次后续实装内容，采用实际文件 SHA-256 作前像。开发来源为 G:/selftool/WebCharacter/personal-digital-companion 工作区、Git HEAD 03942463b3de924c380ae45a0c29a30bfbbee1c6。ea7695ce5088 取代未安装的 0585430f5e6d 与 20bc621f3af4。原预检检测到并发更新改变了 shell.mjs、poll-scheduler.mjs 和技能总纲。按新安装版逐项重新合入新闻接线，保留正式情绪复盘及手记和对话修订。

**精确比较与范围。** 候选和安装工具位于 G:/selftool/WebCharacter/work/feiyue-news-release-20261123。windows-files.json 的 SHA-256 为 ea7695ce5088b2ae5be091714cc0f1cdce2b13d92f02b9e473ee31b233dc73a6，35 项，20 项替换、15 项新增。用 git diff --no-index before candidate 查看差异，以当前清单路径为准，逐文件核对 before 和 after 哈希。源仓清单为 docs/reviews/FEIYUE_WINDOWS_NEWS_EDITORIAL_ea7695ce5088.json。

- desktop/news-briefing.mjs、news-history.mjs、news-layout.mjs、news-market.mjs、news-board.mjs 将已有报道按事件续写，持久保存各栏席位和本机归并标记。首轮收拢已收录事件的重复分组，保留各来源原链接；后续持续累计节点。
- desktop/news-editor.mjs、news-editorial.mjs 通过共享 AI 池分离拟标题、复核、汇总、提词和社媒归纳。只有程序校验和审核通过的标题替换当期标题。流转按话题编号和实质进展保存；已保存的平台回包可复用。
- desktop/news-panel-host.mjs、news-panel-preload.cjs、news-panel-ui.mjs、news-panel.html、news-editorial.css、news-heatmap.mjs 以及相应五项 output/desktop-bundle 页面资源，提供按报道数占比的热力图、独立话题图、暂未更新折叠区、两条时间流、引用和来源独立滚动。社论历史按需读取。
- desktop/shell.mjs、reminder-checks.mjs、poll-scheduler.mjs、source-updates.mjs 仅移植本次新闻接线。加入每 10 分钟至多推进一步的编辑轮询，停用新闻关注时暂停。保留其余已装轮询、页面模块和功能。
- workflows/comfyui/news_social.py、tavily_search.py、search_budget.py 接入共享预算和两路限域查询，按帖子时间截取。有预占但无回执时保存待核对状态。
- skills/news-editorial 变更为随附 Skill 1.6。skills/feiyue-interaction 的能力目录与发布快照从正式 3.2 增到 3.3，仅登记本次新闻编辑入口。

**数据库、回填和配置。** 首次启动自动新增本机 reminder-checks.sqlite 的 news_boards、news_editorial 两表、缺失的新闻迁移标记 2 和 3，以及编辑轮询条目。既有新闻事件按证据归并，来源索引保留，现有社媒历史无回填。第一次有效社媒请求在既有本机预算库按用量预占能力新增 news-editorial 记账。保留原资料目录、凭据、模型、监听端口和启动方式。其余业务库迁移、Cloudflare Worker 发布、远端业务库写入和服务配置改动均无。花园发布元数据另按确认清单办理，适用备份豁免。

**已执行检查。** 隔离候选从真实安装文件组装，JS 逐文件语法检查通过，随附目录加载总纲 3.3 和新闻技能 1.6。候选里执行 node --test --test-concurrency=1 agent/tests/news-editorial.test.mjs agent/tests/news-briefing.test.mjs，21/21 通过；开发工作区新闻和共用队列回归 35/35 通过，Python 限域日期与共享预算专项通过。未改动的七日新闻页面此前在基于实际安装版的独立 Electron 验证通过主题折叠、热力图、社论历史懒加载、原帖、来源独立滚动。check-migration.mjs 使用正式 SQLite 的只读隔离副本，迁入前 425 个事件、438 个来源索引，迁入后 360 个事件、438 个来源索引，无孤立链接，quick_check 和重入通过。真实本机模型对四类标题及保存的 X、Reddit 回包验证见上述开发复核。本次准备未发起新社媒请求。

**审核重点与未完成项。** 检查同一话题改名时的编号与归档、新闻迁移对旧节点的影响、热力块及图资源按需载入、两站共用账户的额度预占。部分缺少事件线索的笼统标题仍可能留为独立项。Reddit 原帖时间缺证据时显示待核实。正式安装后实机视觉和真实查询计费尚待验证，第三方独立审核未执行。

安装工具的 -Mode Rehearse 已在隔离目录通过 35 项安装、模拟中断回退及完整回退。capture-news-change.mjs 对正式库只读模拟精准范围，当前 67 条会变更的新闻和 75 条直接关联来源索引，两个缺失迁移标记、两个新表和一个新轮询键均已核对。备份脚本语法、逐键复核及合成材料的 Windows DPAPI 加密回读通过。正式安装前会再核对原实例、文件前像和实际影响。

**安装及回退。** 候选目录 install.ps1 先核对完整审核、SHA-256、实例、桌面快捷方式和登录入口，等待在途事务。备份逐个旧文件，通过应用正常退出。新闻库只将模拟计算出的受影响旧行、直接关联索引、必要结构定义和拟新增键的原状态写进 Windows DPAPI 加密局部备份，其他 SQLite 仅做只读完整性检查。本次不启动整库备份。逐项原子替换后，用备份逐键核对写入目标旧值，再从原入口受控启动。后检核对新 PID、同一资料目录、REST v6、未认证 401、正式技能目录 1.6、两张本机表、一次性迁移、编辑间隔、旧轮询和来源索引完整性。安装失败按清单恢复原文件，移除本次新增并重启原入口。正常代码回退保留候选期间产生的新资料，如确需数据回退，先核对现值，再据局部备份恢复实际受影响的目标。正式实装结果、版本、时间、Git 提交与推送回读待实际执行后追加。

**花园及确认。** 按用户规则默认登记。已执行主项目现行结构同步，远端仅导出结构，本机补项 0。只读当前花园修订 157，归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，现值 32.0，历史 32 次，当前批次 feiyue-news-editorial-20261123 没有登记。按当前编号，拟在成功后新增发布 #83 及一条关联 #61 的发布明细 #161，用实际版本、JST 时间和结果，功能版本 32.0 → 32.1。项目、种子、改善、Bug、关系和既有发布无需更新。若实际失败，登记发布中并记失败原因，保留成功版本。现行花园模型以发布总次数作为主版本，成功发布会写成 33.0，无法执行新步长。待模型支持及同批次最终清单确认后再提交。候选实装与重启待用户确认。

### 知识库 0279cbf32be3 正式安装回执

用户确认先安装。2026-11-23 04:32:26 JST 已安装 33 个文件，原 PID 11376 经应用正常退出，新 PID 30888 于 04:32:24 JST 从原入口启动。复核原快捷方式、登录启动路径、正式资料目录、回环 REST v6 及全部安装摘要。技能目录回读 23 项，转录为 1.7，情绪复盘为 2.3，匿名访问为 401。

八个既有 SQLite 安装前后的 quick_check 均通过，提醒、登记、转录和巡检回读检查通过。没有存量数据库迁移或回填，按个人发布规则跳过数据库备份。新知识库完整性和密钥匹配检查通过，正向、负向、待确认初始均为零，实际生成一把密钥、一份周备份和一份月备份。旧应用文件的回退副本及安装回执保存在 work/feiyue-knowledge-release-20261123。

已识别正式桌宠实际窗口。用户中止了电脑操作，正式右键菜单的首击验收待用户复验。此前同候选的隔离 Electron 菜单、三个目录分页及真实 4B 的验证通过。花园默认登记待版本算法按 0.1 支持后再根据实际结果制单，具体登记清单未确认、未写入生产。此次先完成安装，Git 提交与推送尚未执行。



## 2026-11-23 JST · Windows 绯月七日新闻与社论候选 cafa85c28ea2

**用户需求与验收。** 按拟真页续编跨天新闻，全部、社会、科技和市场各保留五条热点及五条其他重点的席位。同一事件只有一个主题，标题随最新实质进展更新。满 48 小时无进展移到「暂未更新」，连续 168 小时才撤榜。新闻发展和社媒两条历史随话题归档，来源区可独立滚动。社论按同一近 72 小时窗口，最多三组关键词查 X 和 Reddit，合并摘要、标注原帖与变化，两站合计占用至多 70% 免费额度。验收还要求真实本机模型的标题质量、逐阶段落盘与恢复。完整口径见 REQUIREMENTS.md 的「七日新闻编辑与社论风向」及 docs/reviews/NEWS_EDITORIAL_SKILL_REVIEW_2026-11-23.md。

**目标及基线。** Windows 本机正式绯月，应用根目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。当前实装版本 0279cbf32be3，知识库安装回执为 2026-11-23 04:32:26.808 JST。实测 Electron PID 30888，启动 2026-11-23 04:32:24.194 JST，沿用原应用和 output/desktop-profile，回环 REST v6。安装工作树 Git HEAD 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，已有多次后续实装内容，采用实际文件 SHA-256 作前像。开发来源为 G:/selftool/WebCharacter/personal-digital-companion 工作区、Git HEAD 03942463b3de924c380ae45a0c29a30bfbbee1c6。cafa85c28ea2 取代未安装的 ea7695ce5088、0585430f5e6d 与 20bc621f3af4。预检拦住了重叠文件变动，以知识库后的实装前像重新合入新闻接线，保留情绪、手记和知识库。

**精确比较与范围。** 候选和安装工具位于 G:/selftool/WebCharacter/work/feiyue-news-release-20261123。windows-files.json 的 SHA-256 为 cafa85c28ea21822de9dedb6ab2dc0dc514f4d0e352e4d0ae3eb2dd19b049e75，35 项，20 项替换、15 项新增。用 git diff --no-index before candidate 查看差异，以当前清单路径为准，逐文件核对 before 和 after 哈希。源仓清单为 docs/reviews/FEIYUE_WINDOWS_NEWS_EDITORIAL_cafa85c28ea2.json。

- desktop/news-briefing.mjs、news-history.mjs、news-layout.mjs、news-market.mjs、news-board.mjs 将已有报道按事件续写，持久保存各栏席位和本机归并标记。首轮收拢已收录事件的重复分组，保留各来源原链接；后续持续累计节点。
- desktop/news-editor.mjs、news-editorial.mjs 通过共享 AI 池分离拟标题、复核、汇总、提词和社媒归纳。只有程序校验和审核通过的标题替换当期标题。流转按话题编号和实质进展保存；已保存的平台回包可复用。
- desktop/news-panel-host.mjs、news-panel-preload.cjs、news-panel-ui.mjs、news-panel.html、news-editorial.css、news-heatmap.mjs 以及相应五项 output/desktop-bundle 页面资源，提供按报道数占比的热力图、独立话题图、暂未更新折叠区、两条时间流、引用和来源独立滚动。社论历史按需读取。
- desktop/shell.mjs、reminder-checks.mjs、poll-scheduler.mjs、source-updates.mjs 仅移植本次新闻接线。加入每 10 分钟至多推进一步的编辑轮询，停用新闻关注时暂停。保留其余已装轮询、页面模块和功能。
- workflows/comfyui/news_social.py、tavily_search.py、search_budget.py 接入共享预算和两路限域查询，按帖子时间截取。有预占但无回执时保存待核对状态。
- skills/news-editorial 变更为随附 Skill 1.6。skills/feiyue-interaction 的能力目录与发布快照从正式 3.2 增到 3.3，仅登记本次新闻编辑入口。

**数据库、回填和配置。** 首次启动自动新增本机 reminder-checks.sqlite 的 news_boards、news_editorial 两表、缺失的新闻迁移标记 2 和 3，以及编辑轮询条目。既有新闻事件按证据归并，来源索引保留，现有社媒历史无回填。第一次有效社媒请求在既有本机预算库按用量预占能力新增 news-editorial 记账。保留原资料目录、凭据、模型、监听端口和启动方式。其余业务库迁移、Cloudflare Worker 发布、远端业务库写入和服务配置改动均无。花园发布元数据另按确认清单办理，适用备份豁免。

**已执行检查。** 隔离候选从真实安装文件组装，JS 逐文件语法检查通过，随附目录加载总纲 3.3 和新闻技能 1.6。候选里执行 node --test --test-concurrency=1 agent/tests/news-editorial.test.mjs agent/tests/news-briefing.test.mjs，21/21 通过；开发工作区新闻和共用队列回归 35/35 通过，Python 限域日期与共享预算专项通过。未改动的七日新闻页面此前在基于实际安装版的独立 Electron 验证通过主题折叠、热力图、社论历史懒加载、原帖、来源独立滚动。check-migration.mjs 使用正式 SQLite 的只读隔离副本，迁入前 425 个事件、438 个来源索引，迁入后 360 个事件、438 个来源索引，无孤立链接，quick_check 和重入通过。真实本机模型对四类标题及保存的 X、Reddit 回包验证见上述开发复核。本次准备未发起新社媒请求。

**审核重点与未完成项。** 检查同一话题改名时的编号与归档、新闻迁移对旧节点的影响、热力块及图资源按需载入、两站共用账户的额度预占。部分缺少事件线索的笼统标题仍可能留为独立项。Reddit 原帖时间缺证据时显示待核实。正式安装后实机视觉和真实查询计费尚待验证，第三方独立审核未执行。

安装工具的 -Mode Rehearse 已在隔离目录通过 35 项安装、模拟中断回退及完整回退。capture-news-change.mjs 对正式库只读模拟精准范围，当前 67 条会变更的新闻和 75 条直接关联来源索引，两个缺失迁移标记、两个新表和一个新轮询键均已核对。备份脚本语法、逐键复核及合成材料的 Windows DPAPI 加密回读通过。正式安装前会再核对原实例、文件前像和实际影响。

**安装及回退。** 候选目录 install.ps1 先核对完整审核、SHA-256、实例、桌面快捷方式和登录入口，等待在途事务。备份逐个旧文件，通过应用正常退出。新闻库只将模拟计算出的受影响旧行、直接关联索引、必要结构定义和拟新增键的原状态写进 Windows DPAPI 加密局部备份，其他 SQLite 仅做只读完整性检查。本次不启动整库备份。逐项原子替换后，用备份逐键核对写入目标旧值，再从原入口受控启动。后检核对新 PID、同一资料目录、REST v6、未认证 401、正式技能目录 1.6、两张本机表、一次性迁移、编辑间隔、旧轮询和来源索引完整性。安装失败按清单恢复原文件，移除本次新增并重启原入口。正常代码回退保留候选期间产生的新资料，如确需数据回退，先核对现值，再据局部备份恢复实际受影响的目标。正式实装结果、版本、时间、Git 提交与推送回读待实际执行后追加。

**花园及确认。** 按用户规则默认登记。已执行主项目现行结构同步，远端仅导出结构，本机补项 0。只读当前花园修订 157，归属「网页角色组件」#16 →「绯月（桌面精灵）」#61，现值 32.0，历史 32 次，当前批次 feiyue-news-editorial-20261123 没有登记。按当前编号，拟在成功后新增发布 #83 及一条关联 #61 的发布明细 #161，用实际版本、JST 时间和结果，功能版本 32.0 → 32.1。项目、种子、改善、Bug、关系和既有发布无需更新。若实际失败，登记发布中并记失败原因，保留成功版本。现行花园模型以发布总次数作为主版本，成功发布会写成 33.0，无法执行新步长。待模型支持及同批次最终清单确认后再提交。候选实装与重启待用户确认。


### 七日新闻候选 cafa85c28ea2 正式安装回执

用户明确回复「安装」。2026-11-23 04:36:26.675 JST 完成 35 项文件安装及后检，正式 PID 由 30888 变更为 14308，新进程于 04:36:25.386 JST 由同一应用目录启动，沿用原快捷方式、登录入口及资料目录。完整候选 SHA-256 为 cafa85c28ea21822de9dedb6ab2dc0dc514f4d0e352e4d0ae3eb2dd19b049e75，逐项安装文件与清单一致。REST v6 回读正式新闻 Skill 1.6、记录修订 1.6、对话转录 1.7、情绪复盘 2.3。未认证技能目录返回 401。

正常退出后，按局部备份规则以 Windows DPAPI 加密保存 67 条受影响新闻记录和 75 条直接关联来源索引，以及迁移标记、选定目标表定义和新增轮询键的原状态。加密备份已回读，启动前逐键核对了目标旧值。备份与旧代码位于 work/feiyue-news-release-20261123/install-backup-20261123-043613，安装回执为其上级 install-receipt.json。七个本机资料库完整性检查通过，未启动整库备份。新闻迁移完成，来源索引 438 条全部保留，两张新表已建立，新闻编辑轮询启用，间隔 10 分钟。原有轮询配置回读一致。正式新闻窗口目视体验和下一次实际社媒计费待日常使用确认。

花园批次 feiyue-news-editorial-20261123 保留待登记。现行版本算法仍与 0.1 新规则不一致，本次花园未提交写入。待算法支持后重新核对实际旧值和记录编号，展示最终清单后单批提交。


### 七日新闻候选 cafa85c28ea2 源码同步

安装对应的源码从 215247fa10a272aa1ce5fac5bd7ff2f29ce6aa50 按 41 项核对清单叠加，仅携带七日新闻相关改动。正式页面资源由源文件构建。源码提交 0655e38fb6d5d3f5cf0bc2dd5078744634b393e2 已推送至 origin/codex/workspace-checkpoint-20261120 并回读一致。共享入口按新闻增量移植，保留同分支已有的独立改动。花园仍待版本规则支持。

收尾纪要提交 632396ccc423cf1f428cdfdb40a888cfba01685c 已回读一致。

## 2026-11-23 JST · Windows 正式版候选 7fcdfda70149 · 头顶气泡与固定动画尺寸

用户反馈头上冒泡会自动缩小，要求直接在头顶弹出内容，并要求除特殊指定外始终保持动画的固定展示大小。验收比较进度、等待、开工目的、完成耗时、收起和重新显示时的角色窗口位置与尺寸、CSS 画布和绘图缓冲区。靠近屏幕上沿时只移动提示，已有特殊动作按各自的尺寸展示。

**发布目标及基线。** 绯月 Windows 正式安装根为 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。桌面快捷方式实际参数、登录启动项、主进程及 REST v6 指向同一正式应用，PID 16124，原正式资料目录 output/desktop-profile。安装基线 247f3713f3f2，已推送的学习安装收尾提交 7eb3f03d0a58a258486d699c60dd92906e59bf0a。来源是 WebCharacter/personal-digital-companion 的开发补丁，普通工作树 Git 基线 03942463b3de924c380ae45a0c29a30bfbbee1c6，需求见 docs/REQUIREMENT_CHANGES.md 的联想云条目。对共享文件 shell.mjs 和 source-updates.mjs 只在实装原件上移植气泡相关行。新闻通知与其他并行开发不在清单中。

**可复现差异。** 仓库根 work/feiyue-fixed-overlay-20261123 下的 before/、candidate/、prepare.py 和 windows-files.json 给出 16 个文件的前后字节及 SHA-256，10 个替换，6 个新增。清单完整摘要 7fcdfda701494b1cbd427b61e0d643115988e8fc84ee5f70251b91a748ff54b4。可用 git diff --no-index before candidate 逐项审核。

- desktop/shell.mjs 和 movement.mjs 固定普通动画逻辑尺寸、保留 DPI 对齐和已指定的依附动作大小，解除依附时回到该屏普通尺寸。原逻辑会按工作区缩小角色。
- desktop/style.css、index.html、configured-renderer.mjs、preload.cjs 移除角色页内的思考云、对应订阅与挤压画布的规则。原进度和结果分别压低 70 和 84 像素，并收窄 48 像素。
- 新增 desktop/thought-overlay.mjs、thought-preload.cjs、thought.html、thought.css。透明窗按需创建，点击穿透，不抢焦点。显示最新任务内容，跟随角色移动，隐藏和退场时释放。上方不足时优先侧放，两侧均不足时优先下放；极小工作区的边界会限制可见区域。
- desktop/source-updates.mjs 登记独立页面。output/desktop-bundle 同步 index.html、configured-renderer.mjs、style.css，并新增 thought.html 和 thought.css。原角色入口保留本地动画目录加载。

**数据和兼容性。** 业务库迁移、回填、数据库备份、配置修改、外部服务部署、新依赖均为无。复用原用户资料、动作素材和启动入口。软件文件留逐项回退副本。跨屏沿用既有物理像素网格对齐。

**已执行验证。** 开发区 build-desktop、test-desktop-shell（含 --garden-api）、test-walk、真实 Electron 动作、七面板及浅深色截图回归通过。正式基线隔离候选执行 node tools/test-walk.mjs 通过；Electron 的 tools/run-electron-check.mjs 分别运行 tools/test-context-actions-electron.mjs 和 tools/test-panel-titlebar-electron.mjs，均退出 0。实测 CSS 画布 246 × 360、绘图缓冲区 369 × 547。进度和结果切换、快速收起、隐藏恢复及左上角避让均通过，退场 6071 ms。初次隔离目录缺电梯素材清单，已从正式版补齐只读夹具后重跑通过。标题栏测试含无效配置回退警告。install.ps1 -Mode Rehearse 已验证模拟中途失败回退、完整替换及完整回退。待实际安装后的运行入口复验和用户桌面观感确认。

**安装及恢复。** 安装前逐项核对目标旧值、新文件缺席、清单摘要、快捷方式、登录项、实际进程、端口和原资料目录。若基线改变先重评差异。等待在途工作收尾后正常退出，依清单逐个替换或新增文件，从原入口受控重启；回读新 PID、启动时间、REST、文件摘要及资料完整性，再以实际安装文件和隔离资料复测气泡。安装异常按已完成项倒序恢复旧文件并移除本次新增，恢复旧入口。重点审核热更新依赖、隐藏销毁、旧进程退出及其他并行工作是否混入。无正式安装结果、发布后 Git 回执或独立第三方审核结论。

**花园及确认。** 默认登记，批次 feiyue-fixed-overlay-20261123。npm.cmd run db:sync-schema 成功，线上只读核对修订 157，归属网页角色组件 #16 → 绯月（桌面精灵）#61，本批标记 0 条。正式版 inspect 返回 VERSION_MIGRATION_REQUIRED。当前无法用实际模型制出每次成功增加 0.1 的精确清单。待版本迁移生效且安装结果确定后重新核对、提交具体清单供确认，之后按规定提交 SQL、入队和回读；本次仅拟新增发布和对应部署明细，既有项目、功能定义、种子、改善及缺陷记录无变更。花园无生产写入。用户已提出安装，此记录供该候选安装及受控重启前的本次发布确认。



## 2026-11-23 JST · Windows 绯月新闻更新提醒 · 948648e620bb

**需求与验收。** 用户要求“修一下新闻更新提醒，别再弹 Electron 欢迎页了，点提醒就打开绯月的新闻简报”，随后要求安装。新闻入库后仅出现绯月的提醒；点击首次打开，已有窗口恢复并读到新增报道。关闭、超时、空更新均不额外打开简报。

**发布目标与基线。** Windows 本机安装版 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。准备时正式版本 247f3713f3f2，PID 16124，同一 desktop 入口与 output/desktop-profile。安装树 Git 39fd098e40ebf7c2c82dd5a6f9944ae98055566e，开发来源 G:/selftool/WebCharacter/personal-digital-companion 的 03942463b3de924c380ae45a0c29a30bfbbee1c6 加本次工作区差异。当前已发布学习版源码回执 7eb3f03d0a58a258486d699c60dd92906e59bf0a。安装树含后续发布的实际字节；以清单逐项 SHA-256 校验。

**比较与范围。** 本机候选目录 G:/selftool/WebCharacter/work/feiyue-news-notice-20261123。windows-files.json 的 SHA-256 为 948648e620bb59407b8388fed5a33e100f19ca0154d72cc317f1bdb832325353，候选 11 项，6 项替换、5 项新增。可复核该目录的 before、candidate 以及 git diff --no-index before candidate。仓库清单见 docs/releases/feiyue-news-notice-20261123/windows-files.json。

- desktop/shell.mjs 只改新闻通知回调及其导入。旧入口在入库后调用 Windows 托盘气球；新入口交给现有绯月主进程。desktop/source-updates.mjs 新增提醒页资源登记。逐块移植以上两项，保留正式学习、桌宠和既有功能。
- desktop/news-panel-host.mjs 新增非抢焦点的单张提醒，在工作区右下角显示，15 秒收起；点击恢复原简报或打开简报。desktop/news-panel-preload.cjs 和 desktop/news-panel-ui.mjs 接入主动读取新增报道。普通后台更新仍保留当前阅读位置并提示可刷新。
- desktop/news-notice.html、desktop/news-notice.css、desktop/news-notice-preload.cjs 提供月印标题栏、标题纯文本显示及打开或关闭操作。output/desktop-bundle 中交付 news-panel-ui.mjs、news-notice.html、news-notice.css 三项对应页面资源。

**数据库、配置及兼容。** 业务数据库迁移、回填、设置变更、新依赖、云端部署均无。恢复所需资料为 6 项旧应用文件与新增路径原先不存在的记录。按纯代码发布规则跳过业务库备份。沿用原快捷方式、登录项、模型及资料目录。新闻提醒在应用内收起后，可从绯月菜单打开简报；不会进入 Windows 通知历史。

**实测与限制。** 开发版本构建、桌面壳、新闻单测 18/18、新闻报面、标题栏和菜单回归通过；全量 Node 检查 500 项通过、0 项失败。开发环境另有截图问答 UI 回归在等待模拟回答时超时，见 tools/test-screen-question-electron.mjs:375。正式基线候选上运行 Electron tools/run-electron-check.mjs 指向候选 qa/tools/test-news-notice-electron.mjs，隔离资料及模拟稿件，验证非抢焦点、无新事件、重复替换、关闭、第一次打开、最小化恢复并读取新报道、15 秒自动收起，通过。pwsh -File install.ps1 -Mode Rehearse 完成 11 项安装、中断回退、完整回退并核对前像。真实日常新闻通知尚待安装后出现时由用户实点。第三方独立审核未执行。

**安装及恢复。** 安装前运行 install.ps1 -Mode Preflight 复核候选、实际进程、8765 监听、入口、资料目录和已列文件前像；等待在途任务结束，正常退出，保存替换文件，逐项原子安装并从原入口受控启动。核对 11 项哈希、新 PID、启动时间、资料目录、REST 及现有数据库完整性，然后从已安装文件用隔离资料复验新闻提醒。写入或启动验收失败时按反序恢复旧文件、移除本次新增文件，重启原版本。重点复核共享 shell 的差异、IPC 限定、关闭及超时路径，以及新闻之外的菜单行为。

**花园、授权与 Git。** 默认批次 feiyue-news-notice-20261123。db:sync-schema 成功且新增对象 0；正式 inspect 返回 VERSION_MIGRATION_REQUIRED。只读复核线上修订 157、项目「网页角色组件」#16 与功能「绯月（桌面精灵）」#61，上次已登记版本 32.0，本批记录 0；线上 garden_flower 尚无 release_offset。拟新增本次发布及关联明细，并记录本次新闻提醒修正。以实际发布结果、届时旧值及 +0.1 步长出最终清单，现值不变时成功将为 32.1。种子、功能归属及历史无需修改。等待模型与线上结构一致后再制单、取得具体清单确认、提交精确 SQL 并通过绯月一次登记。本次不迁移花园，未执行生产写入。用户已要求安装新闻修复；本记录对应的候选安装结果与 Git 收尾待实际执行后补记。


### 新闻提醒正式安装回执 · 948648e620bb

用户明确要求「安装」。安装前预检核对 PID 16124、8 个 SQLite 的只读完整性、快捷方式、登录项与 11 项前像通过，未见在途任务。2026-11-23 04:57:54 JST 完成安装，旧实例正常退出，新 PID 28504 从原入口启动并沿用原资料。正式 REST v6 和 24 项技能回读正常，未认证返回 401。11 项文件 SHA-256 全部匹配。6 项旧应用文件已保留在本机候选目录 install-backup-20261123-045743。本次无数据库或配置变更。

从实际安装版加载模块、页面及预加载脚本，以独立 Electron 资料和模拟新闻运行 installed-check.mjs 通过。覆盖首次点击打开、复用最小化的简报并显示新报道、关闭、超时、重复更新和不抢焦点。Git 交付树新闻单元测试 18/18。日常真实新闻到达时的实点待用户确认。正式 API 对批次 feiyue-news-notice-20261123 回读 404，尚未提交；待花园线上版本迁移及最终清单确认。


### 正式新闻提醒基线重核及安装许可

用户在看到正式审核、16 项范围和重启影响后明确答复「确认安装并重启」，在基线变化通知后再次要求「安装」。首次写前校验拦截旧清单，未写入任何文件。正式新闻提醒版本 948648e620bb 于 04:57 JST 完成安装，PID 28504。旧候选留在 work/feiyue-fixed-overlay-20261123/reviewed-7fcdfda70149/。将相同补丁应用于该正式基线得到最终候选 dda429cff282，完整清单摘要 dda429cff282de7db0ecca6f872147c15962f29bde22dd6f299f5c931f823e2d。16 个相同路径的逐文件增删行与已确认候选完全一致；新闻逻辑原样保留。正式基线隔离 Electron 再次核对画布 246 × 360、绘图像素 369 × 547，气泡状态、收起恢复、边缘避让和七面板测试通过。安装中断及完整回退演练再次通过。目标、部署范围、数据及配置影响与原确认一致。

## 2026-11-23 JST · Windows 绯月巡检重启间隔 · 19da7edac181

用户根据提醒列表指出频率异常，核对缺陷与本地修复结果后明确要求“安装”。验收依据为 docs/DESIGN.md 的可调小时周期。上次成功巡检距今未满所设周期时，重启后等到原到期时间；过期在预热后检查一次。失败提醒与已读状态沿用现有记录。

目标是 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion 的 Windows 安装版，开发来源为 G:/selftool/WebCharacter/personal-digital-companion，开发 Git 基线 03942463b3de924c380ae45a0c29a30bfbbee1c6，安装树 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e。准备时核对正式新闻提醒发布回执 948648e620bb、PID 28504、启动 04:57:53 JST 和原资料目录。按实际文件前像比较，唯一安装路径 desktop/reminder-checks.mjs，旧 SHA-256 为 152359e2e2bc4854bf9e7619ec760374051020a0a5344dce91b000455bf1cfc8，新值 ee6d10d2255db0a2164ca20621708d6f5950059f8ca4b207c27185181db7afc7。候选清单 SHA-256 为 19da7edac1810dbdd4ef557c3d7a2d7add6601c448638f8984dfe2e8abb6b874。可对比仓库根 work/feiyue-inspection-interval-20261123 中 before 和 candidate 的同名文件。

旧版每次重启预热一分钟便再次扫描。新版复用已经和通知一同提交的 log_inspection.through，调度器按实际设置恢复到期时间。重点核对首次无游标、重启跨周期、调整周期及其他轮询独立性。已有表及提醒兼容。数据库迁移、数据回填、配置修改、业务数据备份、新依赖、云部署均无。保留安装文件前像用于恢复。

实测 node --test agent/tests/autonomous-idle.test.mjs tools/test-reminder-checks.mjs 与 node --test tools/test-poll-settings.mjs 共 23 项通过；Electron 的 tools/test-panel-titlebar-electron.mjs 七面板通过。新增用例在旧代码重现多一条通知。在正式模块依赖上执行 node --test work/feiyue-inspection-interval-20261123/candidate-test.mjs，连续五次重启、自定 30 分钟和过期补一次均通过。pwsh -File work/feiyue-inspection-interval-20261123/install.ps1 -Mode Rehearse 通过中断恢复、完整替换及回退检查。

安装时先复核前像、入口、进程与资料目录，等待在途任务，正常关闭应用，备份并替换一个模块，从原入口重启。失败则还原该文件并从原入口恢复。重启后核对运行进程、监听、摘要、轮询设置和资料完整性。用正式模块和隔离资料重跑重启回归，并在真实预热窗口后只读检查巡检时间。日常长期表现待观察。用户已明确授权安装本次修复；第三方独立审核未执行。安装回执、实际时间与 Git 同步在执行后补记。花园批次 feiyue-inspection-interval-20261123，默认登记；本次线上结构同步被自动审批拒绝，尚未生成可确认的精确清单，尚无花园写入。



## 2026-11-23 JST · 绯月陪练补项 · 本次发布准备

**需求与验收。** 在已安装的「陪我学习」中，绯月演 A、用户作 B，语言取材后本地练习和总结。按错误和独立验证次数强化，普通模考保持原规则。按账户识别已做题，正式中继保留原场号、成绩和写入代次，冲突须核对；原题换版后明确选择重练。验收包括基础包验真、云端材料只读、网页首次正确仍属已做、双方交卷成绩一致、21 题复盘能从第二页回到原题。依据为 WebCharacter 的 personal-digital-companion/REQUIREMENTS.md、docs/STUDY_DESIGN.md、docs/reviews/STUDY_COMPLETION_REVIEW_2026-11-23.md。工作区既有其他功能不在本次清单内。

**发布目标与先后。** 第一项为生产 subscriptions-api，第二项为 Windows 正式绯月。Cloudflare 控制面已确认网关 c56920a9-8f20-4a9b-b781-36eb854c31ff 与主站 myapp ed14dae6-a533-4282-9993-6c3c6ef75d46 各承担 100% 流量。现行 myapp 的 routes.js 调用默认网页模式；按页返回 attempted 只在网关启用 desktopExamOnly 时生效。已用原生产主站的知序文件及网页资产与新网关做双向联调。主站、LanguageStudy、selfexamsystem 均无需另部署。

**基线与逐文件差异。** 冻结目录 G:/selftool/WebCharacter/work/study-completion-release-20261123，下文命令从此目录执行。
- 网关由实际已发布源码 57453cbd5c067b99ecc94cb40555b23d35dcb6b8 的 api-worker 导出，再叠加 worker-files.json 中的 5 个文件。study.mjs 增加受既有服务身份保护的剧本、场景目录与单项 GET；study-engine/api.mjs 增加按已登录账户及本页题号的 attempted；language-source/server/dialogue-library.mjs、language-source/app/src/fixed-contract.js 和 fixed-local-practice.js 复用来源 R2 读取、校验及练习契约。此前桌面只有知序路由，题目页缺少完整作答事实。来源分别为 LanguageStudy 工作树 c83b270a、selfexamsystem 工作树 bab3cc73 及 informationManage 工作树 a63983aa 的学习改动。清单含新旧 SHA-256，可用 api-before 对照两个替换文件；三个新增文件可与来源逐字对照。worker-inputs.json 冻结全部 src 及构建入口与配置，指纹 55c455f6965402b93470e2316a0cb5580cf7d9f4646c6f8b72b8c01e6c017147。
- Windows 正式安装在 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。实际应用基线 247f3713f3f2，Git 参考 39fd098e 加已安装补丁；来源 WebCharacter 03942463 加通过自审的学习文件。此次 7 项均为替换，windows-files.json 的 SHA-256 为 d035d8bc77b21c77e5b560cddb2f66ca6ed068ab51c2664d5be4454c2a5473b9。比较 before 与 candidate 的同名文件。desktop/cloud-connection.mjs 放行指定 GET；study-host.mjs 校验固定基础包；study-materials.mjs 校验旧题来源；study-relay.mjs 处理来源报错、来源缺失与草稿冲突；study-store.mjs 解释换版差异并保护旧回执；study-ui.mjs 及 output/desktop-bundle/study-ui.mjs 更新复盘排序、分页定位、版本和入口提示。正式版已具备基础剧本、模型、菜单和考试中继，本次无需替换这些资源。
- R2 使用原 myR2，D1 使用原 APIDB，配置、密钥、绑定、表结构、回填和安装时业务数据写入均无变化。网关 --keep-vars 保留现场变量和两项学习 Secret。既有缓存、语言记录、考试快照和正式场次兼容；缺少稳定来源题号的旧回执保留计分、仅供回看。本次纯代码发布跳过业务数据库备份。桌面按 7 项保存文件前像。

**已执行的检查。** 网关候选 node --test 为 41/41，桌面候选 node --test agent/tests/study.test.mjs 为 13/13。node worker-review.mjs --dry-run 从控制面带入既有公开配置后打包成功，16 个绑定，前后流量版本相同。原包装器单独 dry-run 自动查找 Access audience 时 DNS 失败；改为使用经控制面核对的配置成功，无需访问受控页面。qa 的 tools/test-study-shared-worker.mjs 在隔离 Workerd 上用原主站、候选网关和候选桌面、合成 D1/R2 验证了仅 GET、其他身份拒绝、取材、双向接续、两种草稿冲突选择、正式分数回读、重练及未见筛选。node local-worker.mjs --check 已从本机真实 HTTP 验证知序页、题库及两项语言目录。模型专项从隔离正式基线经自绘菜单首击，Qwen3.5-2B CPU 和 SenseVoice 处理日语预录样本，浅深窄窗、草稿恢复、重练返回、材料及历史分页通过。pwsh -File ./install.ps1 -Mode Rehearse 在隔离目录验证了中途故障及完整替换的回退，7 个前像全部复原。

**本地验收与尚未验证项。** 常驻验收命令为 node local-worker.mjs --serve。自动初始化临时 D1/R2、模拟账户和单题库，输出 127.0.0.1 实际端口及入口；仅收到用户启动指令后启动并保持可用，退出时释放临时状态。实体麦克风现场拾音及用户手动本地验收待测。线上 Access 界面与交卷体验待用户自行访问、截图确认。第三方独立审核未执行。请重点核对 5 个网关文件、7 个安装前像、正式写入权限、回执和线上绑定集合。

**获准后的执行与恢复。** 发布前重查流量版、所有候选输入摘要和 7 个现场前像，范围变化重新确认。先 node worker-review.mjs --publish，运行前需获得本次生产许可。核对新版本独占流量、16 个绑定与旧版逐项一致，保留回执；若异常先查现行版本，必要时用 Wrangler 回滚到上列原版本并核对流量、绑定，停止桌面阶段。随后 pwsh -File ./install.ps1 -Mode Preflight，确认原入口、在途任务和正式实例；安装许可生效后才可执行 -Mode Install。等待空闲、正常退出、备份七项、定向替换、原入口启动；核实新进程、资料目录、文件摘要和 REST v6。用独立资料从安装目录复验学习窗口，已有场次由用户自行确认。失败恢复该次七文件备份并受控启动旧版。收尾补记实际版本、JST、结果和 Git 同步回执。

**花园与确认。** 已按正式 REST /infoguide 核对流程；线上 D1 结构核对新增 0 个对象。使用与在产主站一致的只读模型核得修订 157，项目 #16「网页角色组件」、功能 #61「绯月（桌面精灵）」32.0。本批 study-completion-release-20261123 无重复；如两目标作为同一次成功发布，拟新增部署「绯月语言与题库陪练补项」，明细归 #61，记上实际结果与版本，功能仅加一次 0.1。以当前记录算，候选部署 #83、明细 #161，版本 32.0 → 32.1。项目、种子、功能基础资料、改善、缺陷及关联无需增改；前次独立发布的未办批次另计。生产当前版本模型会给 33.0，新模型读现有库提示 VERSION_MIGRATION_REQUIRED；本次不包含花园迁移。待模型就绪、核对在先批次及最终目标值后，再确认具体清单；结果明确后先提交精确 SQL 与清单，再通过正式本机 REST 登记一次。失败则记录实际失败及「发布中」，保留成功版本。本次尚无部署许可、花园具体清单确认、生产部署或安装结果。

新闻提醒 948648e620bb 的安装源码、测试、11 项字节清单及安装回执已提交至 632da6b188cbab440a9114e80f1faab2ad087686，并推送至 origin/codex/workspace-checkpoint-20261120，远端读取与本地提交一致。


### 安装前像与并行更新复核

安装清单中的 247f3713f3f2 指七个学习文件的来源版本。准备期间其他发布更新了正式桌面，新闻提醒版本 948648e620bb 已安装，原进程 16124 已退出。只读 Preflight 核得新 PID 28504、04:57:53 JST 启动、REST v6，快捷方式、登录项、资料目录及七个文件的原摘要全部符合。已把新的正式 shell、提醒及新闻文件同步到隔离验证树，七个学习文件的候选摘要保持一致；在更新的壳上重跑实际右键菜单到学习窗口、浅深窄窗、续考、分页及原题返回，通过。七个面板的标题栏专项也已通过。现场仍可能有其他发布，正式安装前重做相同核对。本次准备期间对正式安装目录的写入仅为根审核文档。

2026-11-23 05:00:25 JST 安装成功。版本 19da7edac181，单文件摘要与审核一致；原 PID 28504 正常退出，新 PID 28580 于 05:00:24 JST 从原入口启动，资料目录及 60 分钟设置保留。8 个本机库快速检查通过，REST v6 技能目录可用。node --test work/feiyue-inspection-interval-20261123/installed-test.mjs 通过。05:01:30 JST 只读回查，重启后巡检及巡检提醒均为 0，上次成功时间 04:58:53，下次按周期为 05:58:53。长期运行待用户观察。Git 使用独立工作树同步本次代码、回归和纪要；花园结构同步因跨项目自动审批拒绝，登记尚未提交。
Git 普通推送已成功，远端回读 codex/workspace-checkpoint-20261120 指向 f91b902b87b979e327adb4c65988ee0e84b5b636。

### 实际安装回执 · dda429cff282

2026-11-23 05:01:05 JST 安装成功。旧 PID 28580 正常退出；新 PID 25224 于 05:01:04 JST 启动，复用正式资料、快捷方式和登录项。16 个目标 SHA-256 回读一致，REST v6 可用，受控技能目录返回 24 项，未认证访问返回 401。既有业务库只读检查通过。由实际安装文件使用隔离资料重测进度、等待、结果、屏幕边缘、快速收起和重新显示，画布为 246 × 360、绘图像素为 369 × 547，正常退场 6072 ms。日常桌面观感待用户确认。花园清单暂受版本迁移阻塞；未写入。

安装源码、测试、两版清单及正式回执已推送至 origin/codex/workspace-checkpoint-20261120。远端回读与源码提交 b2739ea068afe2374ee53c1ccd8792f7584ca358 一致。收尾再核对正式进程为 25224，REST v6；线上花园修订仍为 157，版本迁移字段尚未就绪。


## 2026-11-23 JST · 绯月本机花园 REST v7 · 发布准备

**目标及基线**　Windows 正式绯月本机 REST v6 → v7，监听 127.0.0.1:8765。用户要求可并行准备多个发布，登记时统一取号，重试同一发布不重复计版。正式安装目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，安装基线 247f3713f3f2。核对了进程 PID 16124、启动时间 04:45 JST、实际资料目录、/infoguide、桌面快捷方式及登录启动入口。开发仓库基线 03942463b3de924c380ae45a0c29a30bfbbee1c6，本次运行文件以正式安装版逐文件比较。发布材料位于 G:/selftool/WebCharacter/work/garden-release-0034-20261123。feiyue-manifest.json 列出安装前后五个 SHA-256 对，windows-payload 只含下列五个文件，feiyue-before 保存旧文件。

**改动及兼容性**　desktop/local-task-pool.mjs 持久化取号顺序和摘要，desktop/local-rest.mjs 提供排队、查询原批次和取消入口，desktop/garden-guide.mjs 同步 v7 的 infoguide，tools/prepare-garden-registration.mjs 在队首读取最新基线并生成精确 SQL。docs/LOCAL_GARDEN_API.md 仅在已安装手册中补入 v7 小节。草案可并行；新记录在队首制单，正式批次等待前一批完成或暂停；丢回执查原编号。业务历史、提醒及旧批次继续可读。端口、令牌、模型、Worker、计划任务及安装入口变更为无。

**本机数据库**　已有 local-batches.sqlite 首次运行新代码时创建空表 garden_turns，主键为 (id,base)。只读核对已记录该对象原先不存在，准备时未完成花园批次为 0。无需导出整个资料目录。正式停机前再核对新表存在性和任务状态，保存目标对象的事前状态。远端 0034 属于主站发布；单独花园登记免数据库备份。

**验证与恢复**　正式 Electron 的 Node 模式对四个运行文件分别执行 --check 通过。两份草案并行、重启取号、丢失首批回执后重试、旧批次、提醒及技能兼容等共 24/24 项通过。隔离命令为 node --disable-warning=ExperimentalWarning --test agent/tests/garden-first-use.test.mjs agent/tests/local-rest-garden.test.mjs agent/tests/local-rest-reminders.test.mjs agent/tests/skill-hot-update.test.mjs。初测两项提醒因安装目录附带的模拟云端种子只接受日期而失败；按既有已发布的时分格式校准 QA 种子后全部通过。该种子仅用于模拟服务，不在五文件安装清单中。重点复核同批恢复、队首持有时序及文件前后哈希。真实窗口及正式 v7 启动后验证待安装。

**执行与花园草案**　获准并确认主站 0034 与新版 Worker 正常后，核实正式实例、安装版文件哈希和队列空闲，从 windows-payload 按清单受控替换五个文件，用原入口重启。核对进程、资料目录、/infoguide v7、取号路由和既有批次回读。安装异常时停用该候选，按 feiyue-before 恢复文件并由原入口启动；存在已排队请求时保留队列表和回执，按原批次续办。默认归属项目 #16 网页角色组件 → 功能 #61 绯月（桌面精灵），当前 32.0，成功登记预计 32.1。稳定批次 feiyue-garden-v7-20261123。实际结果确定后在 v7 登记时取部署和明细编号，失败按“发布中”留痕并保留版本；项目、功能、种子、改善及 Bug 均无需新增。完整清单与版本以队首回读并经用户确认的内容为准。

**当前状态**　已准备；安装、受控重启、正式登记、Git 推送、用户验收及第三方独立审核待执行或确认。发布后补记实际安装版本、时间和回执。


## 2026-11-23 JST · Windows 绯月后台提问超时与补评价续跑 · afd0964a664e

**用户原始需求与验收。** 先修绯月念叨和手记质问的 45 秒超时，再修补行动评价跨版本续跑，查清 6 个待核步骤，验证原 11 个暂停步骤在资源可用时继续，已评价材料避免重复执行。用户随后要求「安装」。本次拟一次安装两项连续修复并受控重启。后台提问允许冷启动，仍响应用户中断与原闲置轮询上限；补评优先复用同一输入的已存阶段，已有评价在再次扫描时零重复推理。

**目标与可复核基线。** 仅本机 Windows 正式安装 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion。来源 G:/selftool/WebCharacter/personal-digital-companion，开发 Git 基线 03942463b3de924c380ae45a0c29a30bfbbee1c6 加本次差异。正式 Git 基线 39fd098e40ebf7c2c82dd5a6f9944ae98055566e 加实装补丁。复核时正式版本 d035d8bc77b2，PID 9756，启动时间 2026-11-23T05:06:18.4700000+09:00，REST v6。初次组装后正式版有一次其他安装，其七个学习文件与下表无交集，已刷新隔离测试环境并重跑。以安装前逐文件字节为基线。工作目录 G:/selftool/WebCharacter/work/feiyue-task-recovery-release-20261123 内 before/ 与 candidate/ 存放逐项原件和候选，release.diff 为完整代码差异。windows-files.json 的 SHA-256 为 afd0964a664e92310860fca6c22e2cfe0dfa66c2c84d1f7cfebe27e5bc9d376e。安装仅取清单七件，校验每个前后像。源码其他开发、测试支架及输出资源不在安装范围。

| 文件 | 变更及行为 | 安装前 SHA-256 | 候选 SHA-256 |
|---|---|---|---|
| desktop/chat-budget.mjs | 复用 60 秒装载和 120 秒推理预算，给后台手记提问总计 180 秒。 | d27872817aad4415a103e3e54fa315a2e0ddc7308612beeaaa611f1e8e4fbfc1 | 428b2f70e477fe025d6039f4d93caa30e4f2cb558587706d6c4bdbdacf6da465 |
| desktop/local-model.mjs | 沿用已有 120 秒推理上限，改读共用常量。 | 55a16166f8a881c627484ddd1a293ae48223e5da4ac610dec81581439a1ea586 | 94b5d3c6f5369fa221eb69ae9624fb9e63c21f5bb5e89f4a9251114a3bae0c66 |
| desktop/diary-audit.mjs | 仅准备质问阶段采用新时限。模型超时保留已完成的提取和比对，下一轮从待完成处继续。 | a8c723f78a5e66900ebbc9aba6ccf0cc40e08733c71043c54e1957affc0e40c7 | 4f1e0b61dd174df9d248f12fda5d08efc7a6c3f0c2773affcea55d2ac9c49ef2 |
| desktop/personality-nags.mjs | 念叨的手记候选核对及拟问改用 180 秒预算。 | ab628b23242fc7e1042e150097ea9e05acd2b90ddf3ebb24dc958cc5f1261bf2 | 348b24211d6bf3c8cd76fab7f3f89bcab62417bfabcc14041a8d7cbabc366217 |
| desktop/ai-request-queue.mjs | 读取补评检查点并在业务成功落库后确认残留步骤，活跃工作组继续受保护。 | 08baf9816774bed01963215099c76d236bb652b1481d4f31cbfa9ea6bc8763e1 | 3793809c9e2f77d07f97a1823d6ce3d76771c9d475eb94b5c67a28d320d3e2d1 |
| desktop/ai-workflow-model.mjs | 向手记业务提供现存评价检查点。 | c23966fda60741ebe1b8c80cb1abb19392aab7fb8dc62f5df9ebe7ba1e0e8474 | c85c81c86ff03ed2c8d785d94dc94bb13fe305dbf9c7bc7117a04b15a9219961 |
| desktop/personality-diary.mjs | 按材料、阶段和输入摘要选择原检查点，区别整条与分片。尊重已落库评价，收掉正式完成材料的重复旧键。 | c6e06e9982539f6e3a1d018d3b75b2e4d523cc05003405bebcf921f02664ac0a | 21311cc68418b6fbaea06e7f03eecc05bda59f618a6e5e7c41bf1ac3fc816977 |

**数据库、配置和兼容性。** 结构迁移、发布时业务数据写入或回填、配置调整、云端 Worker 部署、新增依赖均无。保留原资料目录及既有 1.9/2.0 队列。程序下次自然轮询按既有业务写入评价和确认已完成步骤；本次安装不批量修改资料，不强制重跑。按个人发布备份规则，此纯代码安装仅备份七个原程序文件。安装前后只读检查 SQLite。真实 GPU 推理仍取决于当时资源。

**已执行验证。** 在上述工作目录 qa 运行 node --test --test-reporter=spec fixture-service/agent/tests/ai-workflow.test.mjs fixture-service/agent/tests/personality-memory.test.mjs fixture-service/agent/tests/diary-audit.test.mjs fixture-service/agent/tests/autonomous-idle.test.mjs fixture-service/agent/tests/balanced-local-model.test.mjs，最终候选 79/79 通过，含跨版本、分片、原阶段领取、重复扫描、超时恢复和中断。最初混用正式安装附带的旧模拟云端与开发测试，出现缺少 memory-sources 和收笔回读断言失败；最终测试使用同测试版本的隔离模拟服务，桌面模块来自正式基线及候选。pwsh -NoProfile -File install.ps1 -Mode Rehearse 的中途失败与完整替换回退均通过。install.ps1 -Mode Preflight 已实查进程、启动时间、回环监听、桌面快捷方式、登录项、资料目录一致，七项前像及八个数据库快速检查通过。

此前开发实测以真实 9B CPU 模型注入 46 秒冷启动延迟，念叨核对 71.1 秒、质问提取 67.1 秒并完成后续生成。用历史阶段快照搭配模拟忙闲读数及模型回包，原 11/11 从同一编号和阶段接续，已有 9 个步骤对应评价未改，复扫新增推理零。此前正式回读为原 11 条中 3 条完成，8 条等待 9B。这些资料不代表本次已实装。详见来源 docs/DEVELOPMENT.md 中两项开发记录。

**风险、恢复及发布后验证。** 启动前再核对目标、清单、七项摘要和资料目录，等待在途任务、自主行动和推理空闲。运行 install.ps1 -Mode Install，由既有退出流程正常关闭，备份七项并逐文件替换，用原入口启动。检查新进程、原资料目录、快捷方式与登录项、回环身份、技能目录、数据库只读状态及七项实装字节。若替换或启动后检失败，正常退出新实例并按逆序恢复已替换的原件，用原入口启动并核对。回退代码不倒退期间自然产生的评价。真实自然轮询的耗时、资源释放后进展及用户桌面交互待上线后记录。最终实装版本、时间、Git 提交和普通推送回读待补记。

**花园、授权及审核。** 默认登记，稳定批次 feiyue-task-recovery-20261123，拟归属网页角色组件 → 绯月（桌面精灵），一次成功发布只加 0.1。正式 /infoguide 已核对，指定 npm.cmd run db:sync-schema 已完成，新增 0 个对象。指定 inspect 当时返回 VERSION_MIGRATION_REQUIRED，尚未生成可确认的版本与编号；花园生产无写入。待模型就绪，依实际发布结果与最新归属、版本另行给出具体清单，经确认、精确 SQL 提交后按本机 REST 办理。此前「安装」为发起本次安装的指令，本记录完成后待确认精确候选及受控重启。独立第三方审核未执行。审核请核对七件差异、后台计时范围、旧步骤选择与落库后确认顺序、故障回退及并行更新。


### 正式发布回执 · 绯月陪练补项 d035d8bc77b2

2026-11-23 JST，用户明确授权部署，后续指定暂缓花园、Git 仅提交。本次在已审核的两项目标上执行。05:05:42，subscriptions-api 从 c56920a9-8f20-4a9b-b781-36eb854c31ff 切换至 496a10e4-6b8d-44ce-b65f-3f3af17e5341，控制面回读单版本 100% 流量，16 个绑定与发布前逐项一致。主站沿用原版本。

05:06:19，Windows 正式绯月完成七文件定向安装，发布清单 d035d8bc77b21c77e5b560cddb2f66ca6ed068ab51c2664d5be4454c2a5473b9。原进程 25224 正常退出，新进程 9756 于 05:06:18 从原入口启动。安装器核对程序摘要、原资料目录、资料完整性、在途任务与 REST v6。安装后再从原资料目录的正式实例独立回读并确认 7/7 文件。应用文件备份已保留，无业务数据库迁移、回填、生产试题写入或业务库备份。

使用独立临时资料从实际安装路径跑 Electron 专项。自绘菜单首击、模考暂停与重开、草稿恢复、Qwen3.5-2B CPU 自由对练、SenseVoice 日语样本回填、逐句信心、21 题分页重练后返回原题、30 套基础剧本按需载入均通过。实体麦克风现场拾音未测；受 Access 保护的线上取材和正式交卷效果待用户截图确认。花园登记暂缓。本次代码、测试与发布材料按用户要求保留本地 Git 提交，未推送。


### 绯月花园 REST v7 正式安装回执（2026-11-23 05:12 JST）

已按用户本次部署指令安装五个候选文件，正式安装文件摘要 d13cd4d22bbd。安装前重新核对活动实例与五项旧文件。正式进程 PID 17420 正常退出，经原入口启动 PID 21508。本机 REST v7、取号及取消路由、认证后的批次读取均已确认。资料中原有 28 个批次、1 条提醒仍可读，新建空队列表 garden_turns。24 项技能目录可访问。发布元数据清单单独确认。详见发布项目的 docs/releases/garden-parallel-20261123/install-receipt.json。


## 2026-11-23 JST · 后台提问超时与补行动评价续跑安装回执 afd0964a664e

用户确认本次安装。05:12:02 JST，七个文件安装完成并逐件核对 SHA-256，正式实例由 PID 9756 正常重启为 17420，八个 SQLite 库安装前后快检均为 ok。无业务库迁移或人工回填。恢复文件存于此次工作目录的 install-backup-20261123-051151。随后并行的花园 API 更新启动 PID 21508；回读为 v7，同一正式资料目录，七项实装哈希再次核对一致。

安装后以相同文件和匹配的隔离服务复跑五组专项，79/79 通过。05:14:22 JST 只读复查原 11 条，3 条已落库，8 条仍暂停于 9B 阶段。历史阶段的隔离回放验证空闲后 11/11 接续且复扫新增推理零。尚无这 8 条全部自然完成的回执。桌面实际观感待用户确认。

Git 以远端 6562e7d 为比较基线，只纳入七项实现差异、三处测试文件和本次纪要。五组在独立 Git 工作树为 74/76，两项念叨收笔测试期望“回合结束”而得到“已解释”，在未加本次改动的 6562e7d 上分别复现；本次新增或改动覆盖均通过。花园按用户指令暂不登记，批次 feiyue-task-recovery-20261123 已释放草案取号，未提交登记。

绯月 afd0964a664e 的修复与测试已提交并普通推送至 origin/codex/workspace-checkpoint-20261120。远端回读与发布提交 c3d1c97d3de9dd4a7c63a46ecd536f64f79d4171 一致。

发布收尾：用户明确跳过本次绯月登记，取号已取消，生产回读 feiyue-garden-v7-20261123 无发布行，本次没有登记增版。正式 v7 发布源码 e4e12017c6aa2c46ba0bcfcbab2b028229eb3541 已推送并回读。


## 2026-11-23 JST · 绯月 Windows 联合安装候选 39e557910df5

**需求与验收。** 用户要求盘点开发完成而尚未部署的项目，准备一起部署。本次范围为当前绯月 Windows 正式桌宠。依据是主动行动决策 15 秒超时修复、新闻热力图按栏重排且最大格不超过 50%、更多新闻展开前不占空间，以及常用菜单留一级、其余默认折叠。候选验收覆盖提案与决定的独立时限、沿用取消、四栏目切换和宽窄屏、菜单路径及原有动作。

**基线与比对。** 正式项目 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，安装树 Git 底座 39fd098 加历次实装补丁。核实 REST v7、PID 21508、启动 05:12:23 JST、快捷方式、登录启动项和资料目录。开发来源 G:/selftool/WebCharacter/personal-digital-companion，工作树 HEAD 03942463b3de924c380ae45a0c29a30bfbbee1c6 及其未提交修改。参考远端分支 codex/workspace-checkpoint-20261120 的最近发布记录，最终以正式文件的实际 SHA-256 为准。比较运行文件、当前 Skill 指针、用户需求、检测记录及发布回执。八件的精确差异与前后摘要在本项目 docs/releases/windows-joint-39e557910df5/release.diff、windows-files.json。清单 SHA-256 为 39e557910df592f3c811caeea9fa0e05a6ce66bbf02956f622e16cfe3a3910df。

| 运行文件 | 原有行为及本次改动 |
| --- | --- |
| desktop/emotion-initiative.mjs | 主动提案、决定原来落入询问池默认 15 秒。两步分别传阶段名及 60 秒装载加 120 秒推理预算，外层取消沿用。 |
| desktop/menu-layout.json | 常态一级菜单从 13 项收为 8 项。阅读与学习、任务、桌宠动作、设置与维护默认折叠。原动作标识保留，按状态显示的入口继续可用。 |
| desktop/shell.mjs | 暂停整理后的旧提示统一指向「日记与评价」。本次只更新该提示，分别指向「阅读与学习 → 看绯月写日记」及「任务 → 补写本机任务执行评价」。 |
| desktop/news-heatmap.mjs | 极端报道数曾使单格接近整版；按数量分配并限制单块面积，更新窄格标题排版和布局清理。 |
| desktop/news-panel-ui.mjs | 栏目、详情及窗口变化时重排；移入断更区的卡片清理旧定位，空的更多列表折叠，刷新状态保留紧凑按钮。 |
| desktop/news-panel.html | 为刷新反馈和折叠箭头提供标记，图例标明 50% 上限，初始隐藏更多列表。 |
| desktop/news-editorial.css | 热力图分组、窄格、断更提示与更新标记样式配合新排版。 |
| desktop/news-weekly.css | 仅在正式样式上补入隐藏列表的选择器，防止原 ID 网格规则让隐藏列表仍占空间。 |

**盘点边界。** 学习与题库陪练补项、知识库一期、七日新闻既有编辑、新闻提醒、角色固定尺寸、巡检重启间隔、花园 REST v7、后台手记提问时限及补评检查点续跑均有安装回执。本次另有新闻事件归并、标题证据、社论采样及后台 CPU/GPU 调度代码在同一工作区持续修改，冻结时未见这些最终组合通过验收。原 8 条补评已经用正式检查点副本验证续跑，正式处理仍取决于资源，未改模型门槛。核查发现的安装专用 SenseVoice 路径与旧版技能快照差异均不纳入发布。重点审核共享 shell 是否只含菜单提示，以及新版新闻面板是否保持既有内容数据契约。

**数据库、配置与兼容。** 业务库迁移、数据回填、配置、凭据、Worker 发布、依赖升级均无。正式安装写八个程序源文件；桌宠启动时沿现有机制刷新新闻页面构建文件。原队列、偏好、新闻数据及 Skill 版本沿用。纯代码安装按规则仅备份本次程序前像。

**实际验证。** 工作目录 G:/selftool/WebCharacter/work/feiyue-joint-0532/qa，使用正式目录程序并叠加清单八件。node tools/build-desktop.mjs 通过，逐件校验五个新闻构建文件与候选哈希相同。node --test agent/tests/emotion-initiative.test.mjs agent/tests/screen-question-host.test.mjs agent/tests/news-briefing.test.mjs agent/tests/news-editorial.test.mjs 为 52/52。Electron 通过 tools/run-electron-check.mjs 运行 test-menu-popup-electron、test-news-editorial-electron、test-panel-titlebar-electron、test-knowledge-electron、test-study-electron 五个 .mjs 用例。覆盖菜单浅深色、折叠和原动作、知识库和陪练首击、热点面积和窗口重排、来源滚动、七面板标题栏。首轮正式目录附带的旧标题栏用例要求自绘菜单也有普通面板标题栏而失败；改用开发版本的分窗断言，另以自绘菜单专项覆盖菜单，两者均通过。主动决策此前用同一补丁及真实 9B CPU、每步额外注入 16 秒准备延迟，提案 46.1 秒、决定 34.6 秒完成。新闻版面此前正式数据 410 个事件隔离复测，更多区展开前占高由 416 降至 0 CSS 像素。

**演练与安装前预检。** 工作目录 G:/selftool/WebCharacter/work/feiyue-joint-0532，pwsh -NoProfile -File install.ps1 -Mode Rehearse 验证中途失败及完整替换后的八件回滚。-Mode Preflight 只读核对启动目标、进程、目录与八个文件前像，8 个 SQLite 库 quick_check 均为 ok。未执行正式安装；重启后的真实模型自然调用及用户实际桌面效果待验。

**安装、后检与恢复。** 取得本次明确许可后，复查清单和正式前像，执行同目录 pwsh -NoProfile -File install.ps1 -Mode Install。等待在途任务结束，备份八件，以正常退出流程停机，再替换及从原入口启动。核对新 PID、原资料及端口、技能目录、八件源文件及五件构建产物；从实际安装目录用隔离资料复测菜单和新闻面板。任一前像变化先停止并复核。不接受新版本时按原件逐件恢复并重新启动，业务数据沿用。若安装失败或恢复受阻，留存备份、实际回执和失败原因；成功后补记东京时间、版本及 Git 同步回读。

**花园草案及审核状态。** 已有 05:21 结构同步记录。此次重复运行同步命令被自动审批拦下；改用只读 SELECT，将正式库 224 个结构对象与已同步定义逐项比对一致，并只读核对花园修订 162 的实际归属与版本。计划新增一条 Windows 部署、两条明细，项目 #16 网页角色组件，#61 绯月（桌面精灵）33.2 → 33.3 记主动决策与菜单，#66 报纸模块 0.2 → 0.3 记新闻版面。无新增功能、种子、改善或 Bug 条目，登记不修改历史。稳定批次 feiyue-windows-joint-39e557910df5。实际结果、时间和新记录编号待发布后在正式 API 队首核对，成功时两个功能各加 0.1，失败保留成功版本并记「发布中」。据实际结果提供精确 SQL、编号和清单，取得具体确认、提交 SQL 后仅登记一次。当前未入队、未写花园。独立第三方审核未执行。本次部署、受控重启及登记清单均待用户确认。


## 2026-11-23 JST · Windows 正式绯月右键菜单收短 · 9c9f31935a3a

用户要求将常用功能放一级，其他默认折叠，随后指示「更新，不需要登记」。目标为本机 Windows 正式绯月。常态一级从 13 项减为 8 项，包括问绯月、今日任务、三地天气、本地复盘，以及阅读与学习、任务、桌宠动作、设置与维护四组。每次重开应收起所有分组，角色、托盘和按状态显示的邀请、提醒、待确认入口均须可用。原有 34 个动作逐项比对，动作名、标签、图标及强调属性相同。

**基线与文件。** 正式目录 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，Git 参考 39fd098e 叠加已安装补丁。预检核实 PID 21508、启动时间 05:12:23 JST、本机 REST v7、资料目录、快捷方式及登录项。开发来源 WebCharacter 工作树 03942463 加本次菜单调整。以两个实装文件的前像为准。docs/releases/menu-compact-20261123/windows-files.json 记录逐文件新旧 SHA-256，windows.patch 可在正式基线上审阅文本差异。清单 SHA-256 为 9c9f31935a3a58005ee2e3e335417b79ca95189ba24c7faf5b8cc27e94f02650。
- desktop/menu-layout.json 调整分组和分隔线。新闻、知识库、陪练、看日记进入阅读与学习，补写评价进入任务，显隐进入桌宠动作，退出进入设置与维护。
- desktop/shell.mjs 仅更新暂停提示。从原来的「日记与评价」菜单提示改为引导到两条实际可用的菜单路径。该文件基于正式版定点替换，其他开发中改动不在清单中。

**数据和配置。** 数据库迁移、回填、业务写入、外部服务、绑定、凭据和用户配置变更均为无。纯代码更新，跳过数据库备份。用户明确跳过花园登记。本次无需 SQL、取号、批次或花园版本变化。

**实际检查。** 子项目 node tools/build-desktop.mjs、node tools/test-desktop-shell.mjs、node --test agent/tests/screen-question-host.test.mjs（12/12）通过。Electron 标题栏及浅深色面板截图通过。以实际安装源码和静态资源搭建隔离目录 work/menu-compact-release-20261123/qa，仅覆盖清单两文件。在测试用临时资料下，经 Electron tools/run-electron-check.mjs 运行 test-menu-shell-electron.mjs、test-knowledge-electron.mjs、test-study-electron.mjs 和 test-menu-popup-electron.mjs，均通过。验证了双入口、每次重开折叠、嵌套选择、勾选、Esc、浅深两色及知识库和陪练首击。候选使用默认 GPU 的截图巡检中途挂起，改用独立测试资料加 --disable-gpu 后完整通过；正式渲染配置不变。回退和预检使用 pwsh -NoProfile -File work/menu-compact-release-20261123/install.ps1 -Mode Rehearse / Preflight，中断和完整替换后的回退均逐件核对通过。预检核对八个本机库可读且快检正常，在途计数当时为零。

**风险与安装步骤。** 审核重点为旧菜单动作完整性、正式 shell 是否只修改提示、实际父分组和可见下标选择、重开折叠。执行前复核进程、原入口、清单及两文件旧值。使用同目录 install.ps1 -Mode Install，等任务空闲，备份两个文件，经正式应用正常退出、定向替换、用原入口启动。回读新 PID、REST v7、原资料目录及文件摘要。从安装目录以独立资料复验角色和托盘入口，不向用户资料写测试内容。若安装或启动失败，恢复两份备份并由原入口启动。现场文件或范围变化须先核对。

**状态。** 用户已指示更新并跳过登记；正式候选已准备，发布审核记录已补齐。安装、重启后验收、Git 收尾待执行。第三方独立审核未执行。


### 正式安装回执 · 9c9f31935a3a

2026-11-23 05:42:45 JST，Windows 正式绯月安装菜单候选 9c9f31935a3a，常态一级从 13 项减为 8 项。安装目录的角色与托盘右键、分组展开、Esc 及隐藏动作已用临时资料复验通过。用户确认安装并跳过花园登记。 旧 PID 21508 正常退出，新 PID 7140 经 REST v7、资料目录、快捷方式及登录项核对。两项实装哈希一致，八个本机数据库快检正常。用户本人桌面操作待体验。安装回执与精确实装差异见 docs/releases/menu-compact-20261123。发布分支 717649c 的基线未包含正式版既有知识库模块，该分支保留自身动作清单，正式版完整 34 项布局由逐文件清单和 windows.patch 记录。

菜单发布代码、测试与实装回执已普通推送到 origin/codex/workspace-checkpoint-20261120，远端回读与发布提交 a1a74c223c2bee3b89a94757af2e05cce806cd36 一致。隔离 Git 工作树构建、桌面壳和 12 项问答测试通过。


### 39e557910df5 正式安装回执

用户确认本次更新。2026-11-23 05:53:18 JST 已完成 Windows 正式更新。此前 05:42:45 发布的菜单 9c9f31935a3a 已含联合候选中的两件菜单文件，按其后像逐件确认。本次更新其余六件，PID 7140 正常退出，新 PID 24524 于 05:53:16 启动。8 个源文件和 5 个实际构建文件哈希全部一致；8 个本机 SQLite 库前后快检均为 ok，原资料目录、REST v7 和 24 项技能回读正常。备份位于 work/feiyue-joint-0532/install-backup-20261123-055307。无生产业务库修改或备份。

从实际安装目录加载主动行动模块，以独立资料验证提案和决定分别收到 180 秒预算及原取消信号。自绘菜单和新闻面板均从实装入口和构建产物隔离复测通过，覆盖浅深色、折叠、动作派发、窗口重排、50% 面积上限及来源滚动。首次相对路径启动菜单检查超时；使用绝对路径的测试入口及实装模块复跑通过。05:49 开发版的日记移组属于用户后续追加。桌面实际观感待用户确认。


## 2026-11-23 JST · Windows 绯月右键菜单最新版 a413300b5062

用户追加「带上右键菜单的最新版」。原联合版 39e557910df5 已于 05:53:18 JST 完成受控安装。此次差异来自开发目录 G:/selftool/WebCharacter/personal-digital-companion 中 05:49 的菜单调整。目标是同一 Windows 正式安装项目。基线为实际联合版八件后像，其中菜单前像与 05:42 正式版菜单 9c9f31935a3a 相同。Git 发布分支比较起点 1700b01；实际安装文件按逐件 SHA-256 比较，清单摘要 a413300b5062966fb1f2eb30713a6c07580ed58f803da620cda077e90c545297。工作区 work/feiyue-menu-task-0549 包含前后文件、精确差异和受控安装器。项目 docs/releases/menu-task-a413300b5062 包含清单及完整差异。

1. desktop/menu-layout.json 将「看绯月写日记」从「阅读与学习」移至「任务」首项，原有「补写本机任务执行评价」紧随其后。一级菜单、动作标识和其余功能保持兼容。
2. desktop/shell.mjs 中手动整理暂停时提示「任务 → 看绯月写日记」。只合入相同位置的一句入口文案。检查重点是两个入口的先后顺序、首次点击及此前联合版功能的保留。

业务数据库、迁移、回填、配置、网络服务及依赖变更均无。按纯代码发布备份这两个文件的旧字节。没有云端部署。候选 shell 已通过 node --check；对比前后动作标识全集相同。使用 Electron 加载实际菜单程序、临时资料及候选菜单布局，latest-menu.mjs 验证浅深色下「任务」两项相邻，点击日记实际派发 writeDiary，折叠、Esc 和原有动作回归通过。pwsh -NoProfile -File install.ps1 -Mode Rehearse 通过部分替换与完整替换回退；-Mode Preflight 通过两件前像、实际启动目标和 SQLite 检查。当前 PID 24524、REST v7，资料目录为正式项目 output/desktop-profile。独立第三方审核未执行。

取得本次精确范围确认后，在 work/feiyue-menu-task-0549 执行 pwsh -NoProfile -File install.ps1 -Mode Install。等在途任务空闲，正常退出、备份、复核前像、替换并重启，核对 REST、快捷方式、登录项及新 PID；回读两件哈希并用实装菜单单独复测「任务」路径。若替换或后检失败，正常停止测试失败的正式实例，恢复本次两个文件并通过原入口重启。真实用户桌面体验、安装时间、Git 回读及花园具体清单待补记。本次软件更新归属 #16 网页角色组件下的 #61 绯月（桌面精灵）；待实际结果明确后按最新线上版本制单确认。无需新增业务功能、种子或独立 Bug。既有菜单发布的跳过登记许可仅适用于当时的发布。


### a413300b5062 正式安装回执

用户确认安装最新版菜单并重启。2026-11-23 05:58:27 JST 安装两件成功，旧 PID 24524 正常退出，新 PID 4072 使用原资料、快捷方式及 REST v7 启动。8 个既有数据库前后只读快检正常，技能目录 24 项。按先前联合版的六件和本次菜单两件核对最终文件，8/8 摘要一致。程序前像备份在 work/feiyue-menu-task-0549/install-backup-20261123-055815，无业务库变更。

从实际安装路径使用独立资料测试，浅深色菜单「任务」开头为「看绯月写日记」「补写本机任务执行评价」，实际点击日记触发 writeDiary。新闻面板的热力图、窄窗及折叠复测通过。主动决策专项确认提案和决定的 180 秒预算以及原取消信号。用户明确要求 05:53 联合发布和 05:58 菜单发布均跳过花园登记；只读核对过修订 162，未取得编号、未提交批次、未写生产花园。正式桌面实际观感待用户体验。


联合版 39e557910df5 与菜单补装 a413300b5062 的代码、测试及两次安装回执已提交并普通推送至 origin/codex/workspace-checkpoint-20261120，发布提交 c786f0490bcf6b07ea895224c5173059609e292a 与首次远端回读一致。两次均按用户指令跳过花园登记。


## 2026-11-23 JST · Windows 弹窗首击修复 · 54fe5c562796

用户要求“顺便再次矫正第一遍弹窗不显示的bug”，在开发版六个入口冷启动复测结果说明后明确指示“安装”。本次交付 Windows 正式版的弹窗可见性修复。验收以角色或托盘打开一次后窗口已加载、可见、未最小化、获得焦点，且只建窗及载入一次为准。确认框持续无法显示时须释放自绘窗口并回退原系统对话框。任务提醒入口应显示什么尚待确认，菜单结构与技能均不在这次清单中。

正式目标 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion，预检 PID 21824，06:07:02 JST 启动，REST v7。依据启动参数、回环、资料目录、桌面快捷方式、登录项及七项实装字节确定基线。源自 WebCharacter/personal-digital-companion 的开发修正，Git 发布分支参考 2c353dac0838297ee394c9f6b324eef4b1e23b39。文件级前后 SHA-256 与完整文本差异见 docs/releases/first-popup-20261123/windows-files.json、windows.patch。清单 SHA-256 为 54fe5c5627967cec48b1c178a714a0e34694156a52b2ffdf4978e72f31c10819。第三方可在正式前像上应用该差异逐件复验。

- desktop/panel-window.mjs 首次主动显示后 Windows 仍隐藏时，先显示后激活同一窗口。
- desktop/menu-popup.mjs 自绘右键菜单首开走共用显示入口。
- desktop/task-inbox-host.mjs 任务管理等相同窗口的加载完成后再发送定位、显示及聚焦。
- desktop/poll-settings-host.mjs 轮询设定及队列定位用共用显示入口。
- desktop/settings-host.mjs 动画与声音从加载即建窗显示改为页面加载完成后主动显示，复用同一设置窗口。
- desktop/screen-question-host.mjs 仅把普通问答首开和复用改为统一主动显示；正式版现有新闻、学习等分流的顺序按现场保留。
- desktop/message-box.mjs 确认框检查可见后才解除超时保护，否则保留现有系统对话框回退。

数据库结构、回填、生产业务写入、配置、依赖及 Worker 部署影响均为无。纯代码安装仅备份七个程序文件。准备目录 work/feiyue-first-popup-install-20261123。pwsh -NoProfile -File verify.ps1 -Mode candidate 使用正式树、临时资料及逐项覆盖的候选字节。六个角色自然冷启动、六个托盘吞掉首次显示模拟、一次持续隐藏确认框回退，13/13 通过。pwsh -NoProfile -File install.ps1 -Mode Rehearse 的中断与完整替换回退都通过。相同脚本 -Mode Preflight 通过，七项现场前像一致，八个既有数据库只读快检正常。开发阶段的桌面壳、问答、设置、轮询、消息框及标题栏回归通过。

重点核对异常隐藏是否在同次点击纠正、快速重复打开是否共用加载、确认框失败时是否只回退一次。安装前再次校验范围和前像，等待空闲，正常关闭、备份及替换七件，再经原启动入口重启。命令 pwsh -NoProfile -File install.ps1 -Mode Install。核实新实例与 REST 身份、登录启动项、资料目录和实装哈希；从实际文件运行 verify.ps1 -Mode installed 复验。启动或替换异常依次恢复本次程序备份并启动原版。用户实际桌面体验、安装回执及 Git 远端回读待补记。第三方独立审核未执行。

本次花园默认登记，未获具体清单确认。自动审批拒绝为本次登记运行 db:sync-schema，理由是该操作可能影响生产数据库且缺少本次明确授权。花园元数据尚未写入，未取得编号。安装结果与登记分别记录。

### Windows 正式安装结果 · 2026-11-23 06:39:56 JST

版本 `54fe5c562796` 已正常重启。原 PID 21824，新 PID 33120。七个实装文件的 SHA-256 均与候选清单相符。正式目录、启动入口、资料目录和 REST v7 已核实，八个既有数据库只读快检通过。安装回执摘录见 `docs/releases/first-popup-20261123/install-receipt.json`。

对正式模块执行 `pwsh -NoProfile -File verify.ps1 -Mode installed`，在临时资料中启动独立 Electron 进程，13/13 通过。六个入口为右键菜单、任务管理、轮询设定、动画与声音、问绯月、确认对话框。角色入口自然冷启动及托盘入口模拟丢失首次显示均通过，每例仅创建及加载一个窗口。持续隐藏时确认框释放，系统对话框恰好回退一次。用户日常桌面体验待反馈。花园未提交，无批次。Git 远端回读另记。

Git 收尾：运行文件、回归测试、差异清单和安装回执已随提交 40f1fb5da8fc1e9bc561a17c700db3210b83b72a 推送至 origin/codex/workspace-checkpoint-20261120，git ls-remote 回读一致。发布分支上的问答及自身重启测试另行执行，13/13 通过。


## 2026-11-23 JST · Windows 绯月主动专聊及托盘提示 · 406c598b7dbd

**原始需求与验收**　用户指出主动聊天叫人后才加载模型，朗读与录入分别冷加载，第三轮仍问是否尝试语音输入，另要求修正系统托盘长期提示有更新。用户指示更新，动画解码巡检遗留本次不处理。自动邀请前需并行准备文字、朗读和听写，且首段 WAV 完整。接受后复用会话。逐轮选择话题，重复问题改写一次，仍重复就收尾。托盘悬停固定显示「绯月 · 右键打开菜单」，页面热更新有效。

**发布目标与基线**　目标为 Windows 正式绯月 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，启动参数、资料目录、听取端口、快捷方式及登录入口沿用。只读预检核得正式 PID 4128、08:09:42 JST 启动、REST v7 及六件前像。项目来源 WebCharacter 的 personal-digital-companion，Git 基线 `03942463b3de924c380ae45a0c29a30bfbbee1c6`，工作区含其他改动。候选从实际安装的六个文件逐件比较，只有清单文件进入安装。审核包 `G:/selftool/WebCharacter/work/feiyue-proactive-tray-20261123` 含前像、候选、`windows.patch`、`windows-files.json` 和经摘要约束的安装脚本。清单 SHA-256 为 406c598b7dbd91eb4989f44fe08566a8273e121611d29070ee242726d7510ca2。

**运行差异**

- `desktop/private-chat.mjs` 由先邀请后启动改为先并行预热、准备首段，再自动邀请。邀请保温一分钟，两小时提醒沿用。按轮绑定话题和检查重复，已播话题在现有本机待聊文件中限量留存。
- `desktop/bubble-voice.mjs` 和 `desktop/bubble-voice-worker.py` 增加实际 TTS 预加载，专聊 ASR 随该会话退出释放。安装版原有 SenseVoice 路径回退与普通语音超时保留。
- `desktop/dictation-host.mjs` 将专聊窗的中文听写绑定到同场语音实例。普通录入与学习听写沿用原服务。
- `desktop/shell.mjs` 接入预热和听写状态、邀约避让及接受后关菜单，托盘固定入口提示。只移植相应四处，保留实际安装版其他接线。
- `desktop/source-updates.mjs` 保留页面及素材的监听，停止为后台源码改动发布托盘提示。

**数据、配置和兼容性**　无业务库、数据库结构、回填、云端配置、REST 契约、构建产物、模型资产或安装参数变更。旧待聊 JSON 可直接读取，已播话题历史字段由实际新会话产生。纯代码安装，按规则跳过数据库备份，保存六份原文件；八个本机数据库的只读快检通过。花园按默认登记路径准备，部署结果明确后核对线上实际项目和版本，具体清单另行确认，先留 Git SQL 再提交正式 REST。

**已执行验证**　开发版构建、桌面壳及专聊相关 41 项测试通过。真实 CPU Qwen3.5 2B、GPU GPT-SoVITS、CPU Paraformer 的隔离回放完成两轮，听写及朗读模型就绪且首段完整 WAV 后才邀约。隔离 Electron 验证专聊窗口、模拟麦克风和托盘。候选执行 `node work/feiyue-proactive-tray-20261123/verify.mjs unit`，8 项通过，五个 MJS 与 Python 文件语法通过。候选执行 `install.ps1 -Mode Rehearse`，中途回滚与完整回滚均通过。以正式安装基线加载候选模块，Electron 的 `verify.mjs tray` 和 `verify.mjs electron` 均通过。首次 Electron 专聊候选巡检在第二次打开测试菜单时超时，同一候选完整复跑通过。

**残留**　完整热更新巡检在候选之外的待机动画替换解码步骤超时，恢复旧监听及托盘逻辑同样复现，用户指示本次略过。正式重启及用户体验待验证。复核重点为热会话资源释放、同场听写、实际文件前后值和普通热更新接线。

**安装及恢复**　明确获准后重新核对摘要、正式进程及空闲状态，执行 `pwsh -NoProfile -File work/feiyue-proactive-tray-20261123/install.ps1 -Mode Install`。经应用正常关闭后逐件替换，使用原入口启动。核查新 PID、启动时间、REST v7、原资料、快捷方式及登录项、六件摘要和数据库快检。随后分别从实装模块隔离复测专聊和托盘。失败使用六文件原件反向恢复并核对旧版启动。发布结束后补记实际版本、时间、检查、Git 提交与远端回读。

**确认与审核状态**　用户已要求更新，按发布规则等待对此候选的安装和受控重启明确确认。花园具体清单、第三方独立审核、实际安装及 Git 同步均待办。


### Windows 实装回执 · 406c598b7dbd

2026-11-23 JST，按用户明确指令安装并正常重启。实装时间 2026-11-23T08:35:20.9062680+09:00，原进程 4128，新进程 10652。6 个文件摘要匹配，REST v7、实际启动路径及资料目录核对通过，八个本机数据库只读快检正常。实际安装模块复验通过：专聊控制器 8 项、托盘提示、完整首段和模拟听写、菜单连点、渲染崩溃释放。单项动画解码巡检按用户指令跳过。花园具体清单待确认。


## 2026-11-23 JST · Windows 绯月待执行菜单接线 · 52b187f85636

**需求与验收**　用户指出菜单「待处理」仍进「轮询设定」，要求检查本地是否已含修正并带上发布，最新指令为「快速发布，别管备份了」。现有开发版已实现确认过的设计，有排队时一级出现「提醒检查 · 待执行」，角色和托盘点击进入「本地复盘 → 提醒检查」，看到队列项及 JST 时间。「设置与维护 → 轮询设定」继续进入设置。

**目标与基线**　Windows 正式绯月 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，正式基线是本轮已经安装的专聊与托盘候选 `406c598b7dbd`。比较了六项实装 SHA-256，来源是 WebCharacter 的开发版接线与队列显示，参考 Git `03942463b3de924c380ae45a0c29a30bfbbee1c6`。逐文件哈希和差异见 `G:/selftool/WebCharacter/work/feiyue-pending-menu-20261123/windows-files.json` 与 `windows.patch`。清单 SHA-256 为 52b187f8563665f28af502fd38207749b90cb5b5f3b633dffa3ae1d276714b58。

**精确差异**　`desktop/shell.mjs` 只修改 `pendingCheck` 点击目标，从 `pollSettings.open(true)` 改为 `screenQuestion.openReview('checks')`。`desktop/menu-layout.json` 只将同一入口由「任务」子菜单移到一级。`desktop/poll-scheduler.mjs` 暴露现有等待队列的只读投影，`desktop/reminder-checks.mjs` 将投影随原检查视图返回。`desktop/conversation-ui.mjs` 及同名构建产物仅在检查页显示排队名称、状态及 JST 入队时间。复盘宿主借用已经安装的窗口显示补偿，处理系统丢失首次显示请求。 有待执行才显示、调度逻辑和其他菜单均沿用。无云端部署、数据迁移、回填或设置变化。资料与 REST 契约沿用。跳过数据库及单独的代码备份，异常恢复使用制单时已核对的原件。

**验证**　候选 `node --check`、菜单 JSON 及六项前版实装摘要检查通过。隔离 Electron 用 `verify.mjs pending character natural candidate`、`verify.mjs pending tray drop-first candidate` 和 `verify.mjs poll tray natural candidate` 执行三项，均通过。能从角色与托盘首击打开，并显示任务轮询的待执行状态和 JST 时间。托盘普通设置路径仍打开轮询设定。首个两文件候选缺少队列行，已补入开发版既有投影与显示。模拟丢失首次显示请求发现旧复盘宿主显示不足，已复用现有窗口补偿。

**风险及复原**　审核重点是菜单路由、待执行条件、三个入口的实际页面，以及只读取队列。安装脚本以新旧文件摘要阻止覆盖现场变化，等待正式进程空闲，经应用正常退出定向替换七件，再用原入口启动并核对新进程、REST v7、文件摘要及资料快检。异常恢复至已核验原件并启动旧版。安装后用实装模块和临时资料验证角色及托盘入口。

**确认与审核状态**　用户明确要求带上此修正并快速发布。第三方独立审核未执行。实装结果、Git 同步与花园清单待回填。


### Windows 实装回执 · 52b187f85636

2026-11-23 JST，按用户明确指令安装并正常重启。实装时间 2026-11-23T08:46:50.3847575+09:00，原进程 13548，新进程 3240。7 个文件摘要匹配，REST v7、实际启动路径及资料目录核对通过，八个本机数据库只读快检正常。实际安装模块复验通过：角色待执行首击、托盘待执行首击补显、独立的轮询设定，三项实际安装树测试。用户实际体验待确认。花园具体清单待确认。


### Git 与花园登记状态 · 52b187f85636

源代码、逐文件差异及实装回执已推送至 origin/codex/workspace-checkpoint-20261120，已回读安装记录提交 8b62ccbaa14bf8e2d56d40dde1ca5303bea9c81a。合并花园草案 feiyue-proactive-menu-52b187f85636 已按线上现状生成，功能 #61 拟由 33.2 升至 33.3。登记待用户确认，生产尚未写入。


### 花园登记回执 · feiyue-proactive-menu-52b187f85636

2026-11-23 08:54:59 JST，正式绯月执行完毕。独立生产回读确认「网页角色组件」#16 →「绯月（桌面精灵）」#61 为 33.3，原版本为 33.2。发布 #103、明细 #187 各一条，所有字段与确认清单相符。批次摘要 `4d164e9c319274c9ad38e618828b8ca35601b065011e59143e9377a35d688747`，写入前精确 SQL 提交 `caaab3a3b630776deda2b5e85494145c0d27bb76`。本批仅登记发布元数据，未做数据库备份。


批次 `feiyue-proactive-menu-52b187f85636` 已于 2026-11-23 08:56:10 JST 由调用方签收。

## 2026-11-23 JST · Windows 绯月双模型调度与手动任务优先启动 · bba9a244c54c

**原始需求与验收**　用户要求「给绯月的菜单上的两个手动任务，赋予能强制开始启动模型进行 ai 任务处理的机制」，随后明确「空闲检查可以留下」。验收目标是原空闲检查通过后，手动写日记和补写本机任务执行评价立即唤醒询问池，需要模型时优先执行；已有结果可复用，忙时沿用原提示。用户追加「带上另一边的双库ai线程的修改，准备更新，不要做部署前测试」。按另一条开发记录的实际功能合并 GPU 4B 与 CPU 2B 调度，以及单项 120 秒、主力纯推理累计 30 分钟停接和 60 分钟切断、执行时冻结轮询。保持已开始的正式工作及可续检查点。

**目标与基线**　只更新 Windows 绯月正式安装目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。正式文件基线为 `52b187f85636`，实装记录清单七项均重新比对 SHA-256 一致。来源为 WebCharacter 的 `personal-digital-companion` 开发目录及「拆分绯月任务并规划双模型协作」已完成的改动，以当前开发 Git `03942463b3de924c380ae45a0c29a30bfbbee1c6` 和实际工作区文件为来源参照。工作区含其他未提交改动。只封装白名单文件，并逐项与实际安装字节比较。候选清单 SHA-256 为 `bba9a244c54cade535f5f20f58b6edc2990f45bc9fbce9bc54c78e5b777903b9`，共 26 件，25 件替换、1 件新增。包目录为 `G:/selftool/WebCharacter/work/feiyue-dual-ai-manual-20261123`。

**变更及涉及文件**

- `desktop/ai-execution-round.mjs`、`ai-request-queue.mjs`、`ai-workflow-model.mjs`、`balanced-local-model.mjs`、`local-model.mjs`、`local-model-process.mjs`。从旧的单路处理转为 4B GPU 起草、2B CPU 简审、4B 定稿；纯判断和可代写的短评级可用 2B，实际装载出错按对应分支处理。单项达限丢弃，整轮到限保留可续检查点。后台不再用 GPU 利用率和显存预采样阻断整理。既有码位、模型资产与教研功能不增装模型。
- `desktop/shell.mjs`、`personality-diary.mjs`。桌宠角色与托盘菜单名称和空闲检查保留。点击通过检查后唤醒询问池，手动摘录、写手记、补评价使用优先级 6，后台池满时可接件。原有可复用结果、失败处置和整轮预算仍适用。空闲判定沿用双模型来源修正，面板仅打开时不作为真实执行。主动邀请另检查用户是否已打开面板。
- `desktop/poll-scheduler.mjs`、`reminder-checks.mjs`、`task-lifecycle.mjs`、`conversation-ui.mjs`、`poll-settings-ui.mjs` 及两份 `output/desktop-bundle/` 同名页面资源。执行期间冻住轮询倒计时，恢复后从剩余时间继续；旧 10 分钟墙钟整理上限由新执行预算替代。提醒详情和轮询设定显示暂停。现有「提醒检查 · 待执行」入口和队列行沿用。
- `desktop/study-host.mjs`、`screen-question-host.mjs`、`conversation-thread-replies.mjs`、`conversation-transcription.mjs`、`personality-nags.mjs`、`interaction-work.mjs`、`server-task-command.mjs`、`knowledge-runtime.mjs`、`memory-refinement.mjs`、`diary-audit.mjs`。接入实际执行状态、模型分配、输出复审和暂停恢复；涵盖学习问答、会话摘要、转录、念叨、参数整理、知识核对和手记修订。`desktop/news-editorial.mjs` 仅在正式基线移植双模型分工和预算处理两处，其他报纸内容与提示词改动不打包。

**数据库、配置与兼容性**　实际本机 `ai-requests.sqlite` 尚无 `execution_ms`、`task_key`。首次打开时程序在 `ai_requests` 增加上述两列及 `ai_task_execution` 索引，现有排队记录保留，历史未计量的执行从零起计，没有业务回填。无 Worker、生产云端业务数据库、配置、依赖、模型文件或 REST 契约变更。事前记录涉及对象定义及新列原本不存在，见 `ai-requests-schema-before.json` 和 `ai-requests-upgrade.sql`；正式安装将重新保存具体对象定义。新列为执行元数据，旧版显式列读写可兼容，代码回退时保留增量列及这段期间的记录。无整库备份要求。程序原文件已留在包内 `before/`。

**已执行的准备与历史验证**　运行 `python -B work/feiyue-dual-ai-manual-20261123/prepare.py`，已生成 26 件前后摘要、文件差异及正式 SQLite 结构前像，这些仅为制单和恢复依据。按用户要求，合并候选未运行部署前测试、模型回放、Electron、语法检查或安装演练。此前开发目录的两轮 24/24 回放早于双模型最后的静态修正；手动入口开发时已有桌面壳及 78 项 Node 检查记录。两者均不是本次候选验证。第三方独立审核未执行。

**风险、安装及恢复**　重点核对高优先级是否只赋给两个手动入口、实际忙碌时能否让位、同材料分片和恢复时累计预算是否一致、两份页面资源与对应源码是否相同、新旧 SQLite 的队列可见性。明确获准后按候选 `install.ps1` 核对正式根目录审核、哈希、进程与业务空闲状态，经应用自身流程退出，保存结构前像，逐件换入并按原入口启动。启动后核对新进程、REST v7、资料路径、26 件实装哈希与新增列、索引。若中途失败，用 `before/` 恢复旧文件并移除本次新增程序文件，再启动原版；数据库新增列可保留以保存安装后资料。实际推理与日常体验待安装后确认。

**确认、花园与 Git**　用户已要求准备，明确安装和重启许可尚待取得。花园按默认路径保留。本次拟新增一条发布和一条明细，归属「网页角色组件 → 绯月（桌面精灵）」功能 #61。前次回执版本 33.3，若登记时现场一致且本次成功，预计 33.4；失败保留原成功版本。项目、种子、独立功能目录无更新。精确清单按实际安装结果及线上回读另行确认，未执行生产 SQL、提交批次或 Git 推送。发布结束后加记实际结果和远端回读。


### Windows 实装回执 · bba9a244c54c

2026-11-23 09:02:26 JST，用户明确要求只更新功能，暂不代绯月生成底稿。安装完成并正常重启，旧 PID 3240，新 PID 12796。26 个实装文件摘要、正式资料目录、进程启动时间和 REST v7 均已回读。正式 `ai_requests` 新增 `execution_ms`、`task_key` 与 `ai_task_execution` 索引，旧表定义已留存。部署前测试按用户要求跳过，安装后只核对实装及数据库结构。手记和补评的实际运行由用户自行观察。本次未新增、投递或修改手记草稿，也未触发两项手动任务。



## 2026-11-23 JST · Windows 绯月积压手记归类 · 895a9f8c4750

**原始需求与验收**　用户要求把目前未处理素材抽出，总数超过 20 件时直接按内容分类，分类不使用日期、来源编号。原试稿先去重再简化，用户此前要求不再代写底稿，观察绯月能独立做到什么程度。在双模型更新后用户指示「紧急追加，试一试」，并提供手记因草稿事实复审退回而整轮退出的截图。超过 20 条应由绯月按主题写成积压补记，20 条及以下走原逐段写法。单段退回应保留其素材且不挡其他段落。保存回执前不标记入册。已有草稿先收尾并续传。

**项目、目标与基线**　只更新 Windows 正式绯月 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。来源为 WebCharacter 的 `personal-digital-companion`，开发 Git `03942463b3de924c380ae45a0c29a30bfbbee1c6` 加本次工作区差异，实装前版 `bba9a244c54c` 及其 Git 归档 `ff50d0fb8637e4115079fed3f3f238b8747feeca`。将候选文件与实装前版字节比较，清单 SHA-256 `895a9f8c4750f405e7618296708d10f88513ad4005452cbd86cce10ccffad239`。包目录 `G:/selftool/WebCharacter/work/feiyue-diary-backlog-20261123`。

**逐项变更**　唯一实装文件 `desktop/personality-diary.mjs`。原流程每日期逐条写段后合篇。追加后先收现有扫描中有效、未入册材料，并纳入本机有来源、有有效评价的旧积压。排除草稿已经占用的来源；精确重复按正文归并，保留不同日期的真实发生区别。超过 20 条时把清洗原文按小批交给绯月摘录、分类，同主题跨日期合写。日期只作事实证据与接口挂账日期，来源编号仅用于匹配回执。摘录须能在相应原文找到，否则采用清洗原文摘录，写作复审同时收到原文。分类覆盖不全或草稿单段退回时，相关素材保留待核查。成功段按本轮东京日期标记为「积压补记」，各来源在手记回读后才标为覆盖，继续使用已有 TXT 附件机制。试跑的分类补记不新设悬念，已有悬念仍由原流程核对。20 条及以下沿用原写法，单条复审退回也继续处理其他素材。已有 `rankPending` 草稿在收取已存手记后先收尾上传，再处理新素材。

**数据、配置和兼容性**　本次无数据库结构、回填、配置、依赖、模型文件、打包渲染资源或云端代码变更。正式已有手记和草稿保持原样，没有代写、投递或触发现有队列。程序安装后只有用户手动或既有自动轮询才进入新流程。新补记沿用旧草稿和回执格式。纯代码安装，留一份原件，跳过数据库备份。全局与项目独立设计备忘录在 `docs/TASK_TEMPLATE_PREVIEW.md` 的既有索引中未找到；对照 `docs/FEIYUE_PERSONALITY_MEMORY.md` 原始取材和追问规则，以及 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 的本地、东京时间和避免复杂框架约定，复用现有询问池和草稿流程。

**已执行验证**　开发目录运行 `node --test --test-reporter=spec agent/tests/personality-memory.test.mjs agent/tests/ai-workflow.test.mjs`，60 项通过、0 失败。隔离资料验证 20 条走旧流程，21 条跨日归类及同步失败后回读，22 条中间组被退回时只标已写入的 14 条；模拟不实摘录不会出现在来源栏。初次回归发现历史全角空白被误算，修正后通过。正式资料仅只读确认存在 11 月 22 日、210 字符、非代写试稿的待收尾草稿。未运行正式模型回放、未安装候选或变更该份草稿。第三方独立审核未执行。

**风险、安装与回退**　审核重点是分类不使用日期键、历史空白及草稿占用去重、复审以原文为准、只在回读后标记成功来源。候选 `install.ps1` 获准后按实装前后摘要定向替换一件程序，正常退出并重启。核对新进程、REST v7、原资料路径及实际字节；不帮绯月启动写作，让用户从菜单自行体验。异常直接恢复 `before/desktop/personality-diary.mjs` 并用原入口重启，已新增的手记按其原回执保留。正式模型表现、实际效果、实装回执及 Git 同步待办。

**用户确认和花园**　本追加候选待单独确认安装。花园按默认登记路径准备，归在「网页角色组件 → 绯月（桌面精灵）」，成功时按现场版本 +0.1，实际结果与前后值核对后再确认具体清单，未执行登记或 SQL 写入。


## 2026-11-23 JST · Windows 绯月手记续跑与显示 · 44b422e8c3e2

**需求与验收。** 用户指出同一轮手记核对高频续跑、正常分批被归为重试、「提醒检查」混入手记活动、气泡只报已保存步数，并要求「拆开，并且修正展示位置和气泡的显示内容」「把其他问题一起改了」。验收要求为正常小批回执显示「本批完成」，遇实际占用才入等待队列。手记核对和修订的排队及回执在任务日志查看，气泡显示工作阶段。每个用户已设周期给核对五分钟开工窗口，默认周期 60 分钟。到限收完当前小批，下周期从原检查点继续。界面按 JST 显示下一批时间。

**项目、环境与比较范围。** 只发布 Windows 本机正式绯月，根目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。来源是 WebCharacter 子项目 `personal-digital-companion`。开发 Git 基线 `03942463b3de924c380ae45a0c29a30bfbbee1c6` 加实际工作区定向改动。正式版 `bba9a244c54c` 的原 26 项摘要与实装逐件一致，积压归类候选 `895a9f8c4750` 仍在准备目录。正式快捷方式和登录项指向该目录。本次只替换清单八项，清单 SHA-256 `44b422e8c3e2959c8b6c493208bf93b1952ca6677c0034e1d55a3954a546b498`。可复验材料位于 `G:/selftool/WebCharacter/work/feiyue-diary-audit-continuation-20261123` 的 `windows-files.json`、`windows.patch`、`before/` 和 `candidate/`。以这些文件的字节比较为审核边界。

**逐项变更及前后行为。**

- `desktop/diary-audit.mjs` 和 `desktop/personality-nags.mjs`。原先小批完成回传延后。现在回传正常小批完成及已保存步数，气泡的工作反馈使用提取线索、比对手记、核实疑点。
- `desktop/poll-scheduler.mjs`。原先小批成功留在 15 秒忙碌重试队列。现在正常续跑使用专用计时器，在五分钟窗口内间隔 15 秒。窗口到限或共享 AI 预算耗尽时，安排下个周期继续。复用已有轮询时间记录保存期限；真正忙碌仍走原队列。
- `desktop/reminder-checks.mjs`、`desktop/conversation-details.mjs`、`desktop/conversation-ui.mjs` 及 `output/desktop-bundle/conversation-ui.mjs`。手记质问和手记修订从提醒检查队列、历史、分页总数移除。任务日志首页显示两类工作当前状态和续跑时间，回执归「绯月自主行动」。旧的正常小批回执和提醒历史推迟记录使用准确的展示标签。构建版与源码版渲染文件字节相同。
- `desktop/shell.mjs`。气泡说明开始、阶段变化及结果，重复阶段和小批成功省略弹出。断点计数保留在任务日志。

**数据、配置和兼容性。** 无数据库结构迁移、回填、配置更改、业务数据修改、模型或远端部署。程序运行后使用既有 `idle_poll_resume` 存续跑时间和当前窗口起点，旧版忽略额外键。本次纯代码发布，不创建数据库备份。手记断点及提醒和任务日志都保留。只读预检六库快速检查成功，手记断点有 114 步，本机未发现进行中的任务或监听进程。安装后核对同一断点起点及步数。

**实际验证。** 工作区的全量 `node --test 'agent/tests/*.test.mjs'` 为 525 通过、3 个已设跳过，最后一轮 `node --test agent/tests/autonomous-idle.test.mjs agent/tests/diary-audit.test.mjs tools/test-reminder-checks.mjs tools/test-poll-settings.mjs` 为 46 通过。桌面构建、标题栏、气泡、任务日志及浅深色截图通过。在实装基线合入八件后，以同一命令跑候选得到 41 通过、5 个答复用例失败。扩展手记修订用例为 2 通过、11 个失败。用同一测试资料回放原实装，五个答复和十一个修订失败均复现，候选无新增失败；详细失败在 `candidate-node.log`、`candidate-refinement.log` 和 `baseline-node.log`。隔离候选的 Electron `tools/test-autonomous-log-electron.mjs`、`tools/test-context-actions-electron.mjs` 均通过。安装脚本已解析检查，未实际运行。未做正式模型推理、正式桌宠交互和独立第三方审核。

**安装、风险和恢复。** 审核重点包括五分钟限制与共享预算的顺延、重启当前断点、角色气泡稳定、旧数据和提醒观察入口。确认后执行包内 `install.ps1`。安装器会重验正式文件原摘要、候选摘要、正式根目录审核和启动入口。有正式进程时先等业务空闲并正常退出。当前没有正式进程，按原入口启动。对八件做同目录临时文件替换，随后核实进程、REST v7、命令行、资料路径、八件摘要、六库快速检查和断点。异常从 `before/` 恢复原字节及原运行状态。用户可在正式版任务日志核对「当前自主行动」和「本批完成」，并观察气泡阶段。安装版本、JST 时间、验收回执及 Git 同步结果在实际发生后补记。

**确认、第三方审核和花园。** 用户已要求部署，准备审核后针对本八文件安装另行确认。第三方独立审核未执行。按默认规则准备花园登记，拟归「网页角色组件 → 绯月（桌面精灵）」#61，新增发布和明细各一条。具体编号、旧版本及成功后的 +0.1 以线上实际回读为准。正式本机 REST 目前未运行，实际线上基线、精确清单确认、SQL 和批次均未执行。本机安装授权与花园清单确认分别记录。代码、审核及相关测试的 Git 同步待安装结果明确后执行。


### Windows 实装回执 · 44b422e8c3e2

2026-11-23 09:49:19 JST，用户明确同意安装。正式实例从 PID 9928 正常退出，新 PID 15628 从原应用和资料目录启动。复核 REST v7、八件文件摘要和六库快速检查通过。保留同一轮手记断点 116 → 116 步。无数据库迁移、业务库写入或备份。隔离候选 UI 已验证，正式页面效果待用户实际操作确认。

Git 归档沿用发布分支 `codex/workspace-checkpoint-20261120`，留存精确变更、安装程序文件和确认回执。用户明确说「不用花园」。已停止登记，未提交批次或执行 SQL。

发布归档提交 16c5e761d5d839130a23c4f97020b48ff30b2146，收尾提交 14d604ae64113159bea67a70aa8c2fc334d1ed53。远端 codex/workspace-checkpoint-20261120 已回读到收尾提交。


## 2026-11-23 JST · Windows 绯月任务管理取消定时刷新 · 124b38f8de65

**用户需求及验收。** 用户报告任务管理里的卡片闪烁，确认不需要该自动刷新，并要求「不用检查，快速更新」。取消「本机执行中」每 1.5 秒的页面刷新，保留页面初次读取、切换页签、手动刷新及操作结果更新。任务后台继续运转。

**目标、来源及基线。** 只发布至 Windows 正式安装目录 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。现有安装审核记录的最近实装为 `44b422e8c3e2`。来源是 WebCharacter 子项目 `personal-digital-companion`，Git 基线 `03942463b3de924c380ae45a0c29a30bfbbee1c6` 加上述工作区单行变更。以实际安装目标文件的 SHA-256 和逐字节比较为准。包目录 `G:/selftool/WebCharacter/work/feiyue-task-inbox-refresh-20261123` 下保留 `before/`、`candidate/`、`windows.patch`、`windows-files.json`。清单 SHA-256 为 `124b38f8de652d042aef538d5011326a80168b02e10ef35cffb966480c4edebd`。

**文件与行为。** `desktop/task-inbox-ui.mjs` 及 `output/desktop-bundle/task-inbox-ui.mjs` 均移除末行 1.5 秒定时器。此前本机页反复重建卡片并播放淡入动画，现在等明确的读取操作再更新列表。审核重点是两个候选完全一致且各只删除同一行，以及右上角刷新仍可读取当前状态。

**数据、配置及兼容性。** 业务数据库修改、迁移、回填、配置修改、远端部署影响均无。沿用现有任务记录和 IPC。纯代码发布无需数据库备份。打开窗口期间的后台状态变化需手动刷新查看。

**实际验证和待办。** 上一轮开发构建 `node tools/build-desktop.mjs` 和 `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-panel-titlebar-electron.mjs` 已通过。模拟转录状态变化时，等待 1.75 秒列表状态未变，手动刷新后显示新状态。浅深色截图及 `tools/test-menu-first-show-electron.mjs inbox pet` 已检查。按最新要求不重复运行功能测试。准备阶段仅确认安装文件和候选字节差异。正式版页面效果及独立第三方审核未执行。

**安装、风险及恢复。** 获明确许可后核对启动入口和实际进程状态，使用正常退出及原入口受控重启，只替换清单两件。核对实际进程和安装文件摘要作为安装回读。出现安装错误时用 `before/` 恢复对应原文件，通过原入口恢复运行。正式页面由用户自行观察。

**许可、花园与 Git。** 用户已要求快速更新。按全局规则，本记录落地后针对这两件明确确认安装。花园默认登记，具体清单、旧值及实际结果待核对确认，未写入。实际安装时间、回读、Git 提交与远端状态在发布后补记。

### Windows 实装回执 · 124b38f8de65

2026-11-23 09:59:32 JST，用户回复「更新」，确认安装。Windows 正式版从原入口受控重启，旧 PID 15628，新 PID 27852。两个安装文件的 SHA-256、正式资料目录和 REST v7 就绪状态均已核对。按用户要求未重复跑功能测试，正式页面效果待用户观察。无业务数据库或配置改动。

花园登记拟按默认流程准备，具体清单待确认。未提交批次、未执行 SQL。

Git 发布归档提交 be15614d133d7735444a704209ddeba9b1504993 已推送并回读到 codex/workspace-checkpoint-20261120。

## 2026-11-24 JST · 绯月本机 AI 简化与跨对话合并发布

用户原始要求是本机只处理简短描述和简单判断，由现有 DeepSeek 兜底，解除本机推理时限。随后要求把另外两个开发对话并入。本次验收覆盖本机推理取消和迟到回复隔离、复杂聊天或问答及公开查阅审核后补答、手记保留最多四件未处理事项、已登记措辞补齐和待确认流程。没有新建调度池。本机仍按已有资源队列处理任务，保留显式取消、模型装卸与正常任务状态。

发布目标为 Windows 正式安装 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion` 和配套 Cloudflare `subscriptions-api`。来源为 WebCharacter 开发目录及「确认模型 Token 长度限制」「排查转录未生效原因」的最新交付。准备时开发 Git HEAD 为 `03942463b3de924c380ae45a0c29a30bfbbee1c6`，工作树另有并行开发。按运行进程、登录启动入口和本机 REST 核实正式安装实例。以实际安装文件摘要为比较基线，在 `G:/selftool/WebCharacter/work/feiyue-local-ai-simplify-20261123` 保留 `before/`、`candidate/`、`windows.patch`、`windows-files.json`。32 项替换、5 项新增，清单 SHA-256 `9a049dd5788750c078048c7c84fabc94d0d47cfeaa7d500914f6dc86859994cb`，补丁 SHA-256 `c0c20377d5d8bdc1972192d41f0d39c3a14e83d6275097106e3ffa285b252e5b`。精确文件归属和前后摘要见清单。Worker 的生产基线、冻结输入和验证见 `api-worker/RELEASE_REVIEW.md`。

### 逐项变化和审核重点

- 本机任务原有推理等待上限被移除。请求主动取消后，迟到回复不得写回任务。保留基础资源调度、进程生命周期和任务日志。检查 `desktop/ai-execution-round.mjs`、`ai-request-queue.mjs`、`ai-workflow-model.mjs`、`balanced-local-model.mjs`、`local-model-process.mjs`、`local-model.mjs`、`local-vision.mjs`、`task-lifecycle.mjs` 及各调用点。
- 简单闲聊跳过复杂审核。普通复杂对话、问答和公开资料、新闻摘要在本机审核后按条件交 DeepSeek，补答最多使用五轮对话。检查对话线程、明细、公开查阅和新闻宿主，以及 `chat-deepseek.mjs` 和共享 `deepseek-client.mjs`。新闻现有编辑输出格式保留。
- 手记由 DeepSeek 优先按第一人称整理，最多四件未处理事项。本机、截图和附件历史补档走 DeepSeek 与自动转录。检查 `diary-audit.mjs`、`diary-deepseek.mjs`、`diary-narration.mjs`、`personality-diary.mjs`、`personality-nags.mjs`、`memory-archive.mjs` 及两处 `memory-refinement.mjs`。同时在配套 API 将追加上限从三件调至四件。
- 转录原先依赖本机提取候选，现按原句补齐明确登记请求，保留类别、规则及撤回语义。普通转录先本机分类，空结果、无效结果或符合既有超时条件时调用 DeepSeek 补拟。最终只生成待确认草稿。DeepSeek 调用时间、请求及响应在任务明细按既有加密机制存取。检查 `conversation-transcription.mjs`、`transcription-deepseek.mjs`、`task-traffic-log.mjs`、对话明细和构建产物的对应关系。
- 业务库迁移、现有数据回填、生产配置改动均无。桌宠重启时为 Electron 子进程传递已有 Windows 用户级 DeepSeek 配置。现有本机资料路径、登录入口、密钥和队列沿用。花园拟登记见同目录 `garden-review.md`，待实际发布结果和用户确认。

### 实测与待办

- 在隔离桌面候选运行 `node tools/build-desktop.mjs` 和 `node tools/test-desktop-shell.mjs`，均通过，重建对话 bundle 的摘要与冻结候选一致。合并回归发现裁剪旧批处理时误删共用的追问筛选规则，已恢复。`personality-memory.test.mjs` 29 项中 26 项通过，包括四件及追问规则。干净安装候选仍有三项旧用例未通过，一项要求未纳入的旧本机跨日批处理，两项需要桌面隔离树未挂载的网页和 TXT 接口。独立的 Workerd 已覆盖本次变更的手记写入接口。
- 在隔离桌面候选 `desktop-qa` 运行 `node --test --test-timeout=7000 --test-force-exit agent/tests/conversation-threads.test.mjs agent/tests/balanced-local-model.test.mjs agent/tests/diary-narration.test.mjs agent/tests/local-first-interaction.test.mjs agent/tests/memory-archive.test.mjs agent/tests/news-briefing.test.mjs agent/tests/registration-ai-log.test.mjs agent/tests/registration-flow.test.mjs agent/tests/task-log-reader.test.mjs`，118 项通过、0 项失败、1 项真实供应商联调跳过。模拟云端采用已发布 Worker 同版的 JST 时分种子，修正了旧桌面测试夹带的日期限定。该种子未进入本次桌面清单，无生产模板更新。
- 在发布包运行 `pwsh -NoProfile -File ./install.ps1 -Mode Preflight`，核对正式路径、进程和登录入口，37 项基线、8 个既有 SQLite 库完整性通过，检查时无执行中任务。运行 `pwsh -NoProfile -File ./install.ps1 -Mode Rehearse`，隔离验证中途失败恢复和全量恢复通过。上述命令未安装或重启正式桌宠。
- 延后处理真实 DeepSeek 完整手记的质量验收、24 条历史样本复放，以及遗留项清理后的连续两轮自审。既有八项本机 REST 测试在当前沙盒网络条件下未通过验证。合并后真实模型及人工场景、线上效果、独立第三方审核均待完成。Access 受控线上效果待用户截图。

### 发布、恢复与状态

待用户明确授权后，先按 Worker 根目录审核记录发布并核对版本、流量和绑定。再重新核对正式安装前像与活动状态，执行 `pwsh -NoProfile -File ./install.ps1 -Mode Install`。完成后核对新进程、资料目录、本机 REST、37 项文件摘要和业务状态，再由用户验证实际交互。正式安装失败时恢复受影响文件和原进程。若联合发布须撤回，先恢复桌宠，再恢复 Worker 生产基线并核对可能已存在的第四件事项。

当前仅准备候选，正式部署与安装待确认。花园按实际结果编制精确清单和 SQL ，确认后一次登记。实际发布版本、东京时间、后检、登记回执及相关 Git 提交和远端核对待补记。

### 2026-11-24 JST · 准许与发布回执

用户于本次明确回复「部署」，授权同一审核范围内的 Worker 部署和桌宠安装。

2026-11-24 00:17:00 JST，Cloudflare subscriptions-api 发布 a5de8e4d-7478-423c-8b3c-ad920425bbce，100% 流量，16 项绑定与基线一致。2026-11-24 00:17:34 JST，Windows 安装 9a049dd57887 并受控重启，PID 26860。37 项摘要、既有 8 个 SQLite 库完整性、任务和轮询状态、本机 REST v7 及技能目录通过后检。无业务库迁移。正式交互待用户复验，Access 受控线上效果待用户截图确认。花园批次 feiyue-ai-compose-20261124 待确认精确清单。

### Git 发布回读

桌面发布代码以 37 项原样载荷、精确差异、摘要和回执归档。WebCharacter 的 refs/heads/codex/workspace-checkpoint-20261120 已回读 6e6db631aab1cc2969a22005b1d2b937596d52ef。informationManage 的 refs/heads/codex/feiyue-ai-compose-20261124 已回读 6aa4adf8c45d2b9dcf029a05f71dc4cefb635fe8，包含已部署的 Worker 单文件兼容改动与回执。现有并行工作树改动未纳入。



## Windows 安装回执 · AGY CLI 本地推理改造 (2026-11-24 JST)

2026-11-24 22:05:00 JST，经用户明确指令「部署到正式版看看」，执行正式版部署与受控平稳重启。
- **改动范围**：
  1. `desktop/agy-cli-client.mjs`（新增）：探测系统及 LocalAppData 中的 agy.exe，通过 CLI 非交互模式及 JSON Schema 获取结构化推理输出。
  2. `desktop/agy-local-model.mjs`（新增）：提供绯月本地模型规范接口（analyze, work, memory, withWorkSession, suspend, resume, snapshot），内置意图抽取与妻子人设提示词。
  3. `desktop/menu-layout.json`（更新）：在「设置与维护」菜单项新增「测试 AGY CLI 推理 (⚡)」。
  4. `desktop/shell.mjs`（更新）：基于正式版原有纯净代码合入，启动时自动探测 agy CLI 并挂载为本地主推理模型，同时绑定 agyTest 弹窗测试事件。
- **运行实测与回执**：
  - 正式版实例平稳重启，脱离临时宿主 Job Object 独立运行。
  - 新实例 PID：**8672**，内存占用约 151 MB，GPU 显存占用 0 MB。
  - REST API：`http://127.0.0.1:8765/infoguide` 就绪（version: 7, profile: `output/desktop-profile`）。
  - 技能路由：`feiyue-interaction`，24 项技能正常挂载。
  - 业务数据、历史日记与本地 SQLite 数据库无任何破坏，零配置迁移。


## 2026-12-02 · Windows 绯月任务管理「待补充」保存修复

### 需求、基线与候选

用户反馈「检查下这个待补充改完了也不让保存是什么情况」，开发版验证后要求「更新」。部署目标为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。源码来自 WebCharacter 的 `codex/workspace-checkpoint-20261120` 分支，开发基线 `ab96ac02e90b`，安装工作树 HEAD 为 `39fd098e40eb`。已按现有安装文件逐一比较，两个源文件与开发基线统一换行后相同，安装的页面副本与正式源脚本相同。候选清单 SHA-256 为 `3e8fa72070efbd5a44e79b0cd7a259c7b44f6764a0d9d63ba643803a7e1513e1`。

| 安装文件 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 | 行为变化 |
| --- | --- | --- | --- |
| `desktop/conversation-transcription.mjs` | `f2ffe1cad337462f` | `e7c9c6a779fd00a1` | 旧版保存正文后保留 AI 的文字缺项。新版接受用户在原卡确认这些提示，重新检查前置关系，保留必填、格式、长度与状态校验。 |
| `desktop/task-inbox-ui.mjs` | `58ced4be3e8828e1` | `89dee78e96693803` | 待补提示显示在编辑框上方，可点「保存并确认已补充」或「仅保存修改」。旧草稿可直接确认。 |
| `output/desktop-bundle/task-inbox-ui.mjs` | `58ced4be3e8828e1` | `89dee78e96693803` | 安装窗口加载与源文件相同的候选。 |

本次为纯代码修复。业务库、配置和加密格式沿用原状，现存待确认作业继续使用原编号。三个文件的安装前像和候选都在源码工作区 `work/feiyue-transcript-supplement-20261202/` 的 `before/` 和 `candidate/`。按纯代码规则跳过业务库备份。

### 已执行的验证

- 安装前的 `GET /infoguide` 为 REST v9，进程 29848，API 于 2026-12-01 19:52:57 JST 启动。命令行、桌面快捷方式「绯月桌宠」和登录项均指向该安装目录。资料目录 `output/desktop-profile` 是指向开发工作区原有资料的联接。已只读检查转录库，`PRAGMA quick_check` 返回 `ok`，待确认作业 1 条。
- 在按实际安装基线建立的隔离副本执行 `node --test tools/test-conversation-transcription.mjs agent/tests/thread-confirm-settle.test.mjs`，20 项通过，失败及跳过均为 0。逐项执行 `node --check` 通过。
- 两次从隔离候选启动 Electron，使用 `tools/run-electron-check.mjs tools/test-conversation-transcription-electron.mjs --mock`，深色登记场景另加 `--dark --registration`。分别验证旧草稿暂存、重开后直接确认，以及修改后一次确认。两次均在最终勾选后只提交一条链给隔离 Worker。

### 更新、风险与恢复

1. 临安装前重新核对正式主进程、8765、在途任务及三项前像。保存待确认作业加密内容的比对摘要。编辑提示的无损预览使用合成资料。
2. 依清单替换三个文件，让已核实的桌宠主窗口正常退出。旧进程结束后等待 5 秒，核对进程与端口释放，清除 `ELECTRON_RUN_AS_NODE`，从原正式目录独立启动同一 Electron。主进程修改需重启生效。
3. 核对新主进程命令行、启动时间、原资料目录、8765、三个实装摘要及原待确认作业。用安装文件和独立测试资料复测保存。真实草稿的最终生成由用户决定。
4. 若安装文件变化，重新比对。若替换或启动失败，恢复本次已替换文件的前像，按同一退出、等待及启动流程恢复原版。保留工作区和正式版的其他改动。

### 花园准备

已按正式接口手册运行 `npm.cmd run db:sync-schema` 和 `prepare-garden-registration.mjs … inspect`。线上修订 254，唯一归属「网页角色组件」#16 → 「绯月（桌面精灵）」#61，功能版本 35.8。未找到同标题或同类待补充保存 Bug。成功后拟新增一条已修复 Bug、一条部署和对应的功能明细，版本 35.8 → 35.9。项目与功能定义、种子及落地、独立改善、平台、关系、映射和数据源无需更新。发布结果明确后以实际时间及当前编号制单，清单经用户确认后按原批次走 Git 和正式 REST。

### 2026-12-02 JST · 正式安装回执

用户回复「更新」。03:55:14 JST 安装验收通过。旧进程 PID 29848 正常退出，等待 5 秒并核对释放后，新进程 PID 4892 从原正式目录独立启动。重新读取的 `/infoguide` 为 HTTP 200、REST v9，资料目录与安装前一致。三个实装文件均与清单 SHA-256 匹配，清单摘要为 `3e8fa72070efbd5a44e79b0cd7a259c7b44f6764a0d9d63ba643803a7e1513e1`。

安装前和重启后都有 1 条待确认作业。按编号和原加密负载计算的摘要相同，转录库完整性为 `ok`。随后从正式安装目录直接加载主进程模块、preload 和构建页面，用独立资料完成浅色「仅保存修改 → 重开原卡 → 保存并确认已补充」和深色「补写正文 → 保存并确认已补充」。两次均只在最后勾选生成时向隔离 Worker 提交一条链。用户原卡保留待确认。

安装回执保存在源码工作区 `work/feiyue-transcript-supplement-20261202/install-receipt.json`，代码前像仍在同目录 `before/`。本次安装取已验证文件，源码改动尚未提交或推送。

### 本次花园清单（已确认跳过登记）

正式版更新成功后按实际结果制单。批次为 `feiyue-transcript-supplement-20261202`，修订 254，确认摘要 `3dbacdbcf2269b14135489de8d8e1789b4bc90589e431c5c41a560a28f815c66`。三条记录原值均为空，精确清单及逐步 SQL 保存在源码工作区 `work/feiyue-transcript-supplement-20261202/garden-draft/`。

| 归属项目 | 归属功能 | 记录类型 | 标题 | 内容与版本 | 验收依据 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 网页角色组件 #16 | 绯月（桌面精灵）#61，既有 | 拟新增 Bug #41 | 转录卡片补完正文后仍不能勾选生成 | 普通、已修复。可保存并确认文字提示，旧草稿可直接确认。制单时间为 03:57:31 JST | 正式模块两种保存路径通过 | 已跳过 |
| 同上 | 同上 | 拟新增部署 #138 | Windows 正式发布 | 实际部署时间 03:55:14 JST，同批成功标记 | 三项实装摘要和原待确认草稿核对一致，REST v9 正常 | 已跳过 |
| 同上 | 同上 | 拟新增功能明细 #234 | 待补充保存修正 | 原拟关联部署 #138，版本 35.8 → 35.9 | 花园模型已核算拟议增量 | 已跳过 |

用户看过完整清单后明确选择「本次跳过花园登记」。已确认跳过登记。未提交花园 SQL、未向 REST 入队，本次更新未增加花园版本。表中编号仅为当时制单的拟议值。项目与功能定义、种子及落地、独立改善、项目关系、平台及平台功能、链接及映射、数据源均无需更新。


## 2026-12-02 JST · X 下载失败任务复制原始链接

用户先提出“下载失败的内容我需要能获取下载连接”，本次明确“部署，不需要登记”。发布目标为绯月 Windows 正式版 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。本次已确认跳过花园登记。

来源为 `G:/selftool/WebCharacter/personal-digital-companion`，分支 `codex/workspace-checkpoint-20261120`，开发基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e` 加本次已验证的工作区改动。安装版源文件、两份已构建文件均已和基线核对。清单 SHA-256 为 `89ceff66856a724dc51748051ba4ee8d7de2841ac67a933f63c98e04806eb1f8`。完整文件摘要与原文件副本保存在 `G:/selftool/WebCharacter/work/x-download-link-release-20261202/manifest.json` 和同目录 `before/`。

| 安装文件 | 原 SHA-256 前 12 位 | 候选 SHA-256 前 12 位 | 行为变化 |
| --- | --- | --- | --- |
| `desktop/x-video-host.mjs` | `e06bf6ba9db2` | `85559a93682e` | 新增复制操作。宿主按任务编号读取保存的完整 URL 并写入剪贴板。 |
| `desktop/x-video-ui.mjs` | `e2d344c62692` | `7681d5d415f9` | 失败行原有重试和取消，现增加「复制链接」及行内成功反馈。悬停来源可见完整地址。 |
| `desktop/x-video.css` | `0f70492daab1` | `de89eb434fd3` | 在窄窗口将失败行操作另起一行，长地址可省略显示。 |
| `output/desktop-bundle/x-video-ui.mjs` | `e2d344c62692` | `7681d5d415f9` | 管理窗口实际载入的脚本。 |
| `output/desktop-bundle/x-video.css` | `0f70492daab1` | `de89eb434fd3` | 管理窗口实际载入的样式。 |

**兼容与风险。** 现有视频和文章失败记录都从已有 `url` 取值，复制保留任务状态。本次仅替换代码与界面资源，业务数据库、登录配置、Cookie 和下载目录均不需变更或备份。主进程操作要在重启后才生效。安装前检查正式实例和在途工作，防止误关其他实例或中断下载。

**已执行的检查。** `node --test --test-reporter=spec agent/tests/x-video.test.mjs agent/tests/x-article.test.mjs` 得到 `pass 43`、`fail 0`。以正式依赖生成隔离候选，宿主和构建脚本均通过 `node --check`。清除测试进程的 `ELECTRON_RUN_AS_NODE` 后，从开发仓根目录运行 `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-download-link-release-20261202/verify.mjs candidate`。结果为 `PASS candidate`，实测两条合成失败任务、各自完整 URL、行内反馈和复制后的状态。使用隔离剪贴板，正式队列没有测试记录。开发阶段另测过浅深色、360 宽与托盘冷启动。部署前未做第三方独立复审。

**安装与恢复。** 安装前 `/infoguide` 为 REST v9，PID 5004，端口、主进程、桌面快捷方式参数、登录项均指向同一正式应用。临更新前再只读检查 X 下载、执行任务、登记执行和转录的在途数量。按清单原子替换五项，正常关闭旧主窗口并等待 5 秒，核实旧主进程和 8765 已释放。清除 `ELECTRON_RUN_AS_NODE` 后，从原 Electron 独立启动同一正式目录，保留原启动参数。核对新进程、原资料目录、8765 和五项 SHA-256，再以 `verify.mjs installed` 从实装文件隔离点击验证。若更新或启动失败，用 `before/` 中对应原文件回退，依同一流程启动原版本。正式用户剪贴板与真实 X 帖子的联网下载留给日常使用。

### X 失败任务链接的正式安装回执

2026-12-02 17:23:56 JST 完成更新和首次健康检查。安装前 X 下载、正式任务、登记执行和转录均为 0 个在途。五项文件逐项替换并核对 SHA-256。旧主进程 5004 正常退出，等待 5 秒并核实旧实例与 8765 已释放后，独立启动同一正式应用。新 PID 为 38248，REST v9 于 17:23:55 JST 启动。部署脚本退出后再次访问 `/infoguide` 得到 HTTP 200，端口归属、启动目录和资料目录匹配。

从已安装的宿主、预加载和界面资源运行 `verify.mjs installed`，得到 `PASS installed`。独立测试队列的旧视频与文章各复制一次，完整地址均匹配所选行，按钮显示成功，两条任务仍为失败。另从正式目录运行 `test-menu-first-show-electron.mjs xmanage tray normal`，结果为 `PASS xmanage tray normal { created: 1, loads: 1, shows: 1 }`。两项巡检均退出 0。巡检进程退出时有 GPU 诊断日志及既有加密 API 弃用提示。测试未改用户剪贴板。

回执位于 `G:/selftool/WebCharacter/work/x-download-link-release-20261202/install-receipt.json`。本次为本机安装，源码改动尚未提交或推送。已确认跳过花园登记，本次没有创建登记批次。


## 2026-12-05 JST · Windows 绯月暂时停用 Gemini API

用户要求「按只解除 Gemini API，从底层直接返回gemini暂时被排除，理由：扣费明显快于预期。立即开发并更新正式版」，后补充「先停用」。该次更新只装入 `desktop/ai-gateway.mjs`，发布目标为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。

- 来源为 WebCharacter 的绯月子项目，开发基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。实际安装前 SHA-256 为 `DD447B63D3C685F6708459BF917A0C9F789248FBAC7B363762E1497FF72D0818`，候选为 `264B07A92A8CC7A5E36AC780C0D240DBFE1BDC26D6B72D439C5B21CA43E3D322`。候选和前像保存在 `G:/selftool/WebCharacter/work/feiyue-gemini-api-pause-20261205`。
- Gemini 官方兼容接口和原生生图接口在发送前从同一处返回 `GEMINI_EXCLUDED` 和用户指定原因，已有密钥也视为 Gemini 不可用。文字自动路由跳过 Gemini，陪练可以继续尝试 DeepSeek 官方，截图视觉依靠既有 AGY CLI，绯月普通生图选择本机 ComfyUI。动画生成器通过原借用接口读取明确的停用原因。AGY CLI、半岛和 DeepSeek 的配置及调用方式沿用现行实现。
- 本次为纯主进程代码更新。资料目录、登录参数、密钥、业务数据结构和借用 REST 契约沿用现行值。动画生成器的 Gemini 生图及图像补全暂时不可用，截图和文字任务的备用通道减少一条。
- `node --check desktop/ai-gateway.mjs` 和改动文件的 `git diff --check` 通过。网关边界、半岛冷却与转录预算、图像任务 13 项通过。云端路由、底层文字与视觉阻断和借用回执 7 项通过。半岛排除及取消和缺密钥 2 项通过。验证使用夹具，不发真实 Gemini 请求。普通沙盒的回环接口测试返回 `EACCES`，安装时从已核实的正式回环入口复验。因当前 Windows 账户限制未做 AGY CLI 实测，也未发起付费模型或真实生图测试。开发复核由主会话完成，未执行第三方独立复核。
- 安装时核实 8765、正式进程路径、原资料目录和在途计数。仅替换候选文件，正常退出，等待 5 秒并核对旧实例及端口释放，清除 `ELECTRON_RUN_AS_NODE` 后按原参数独立启动。用正式 REST 核实实例、实装摘要和一条合成的借用回执。启动异常先排查并保留停用文件。未来获准恢复 Gemini 时，可按同样的替换与重启顺序恢复已核实的前像。
- 花园登记以实际验收结果和线上现值为准，取得具体清单确认后提交。该停用动作已获用户明确授权。

### Windows 正式停用回执

2026-12-05 00:34:24 JST 完成安装和复验。安装前 X 下载、正式任务、登记执行和转录均为 0。旧 PID 4476 正常退出，等待 5 秒并核实释放后，PID 38832 以原参数启动。正式 REST v9、原资料目录和网关 SHA-256 均匹配。实际借用的合成任务直接回执「Gemini 暂时被排除，理由：扣费明显快于预期」。安装脚本退出后独立复查端口与实例成功。

实装文件的离线回放确认 Gemini 文字、视觉、生图均在发请求前返回停用原因，半岛失败路径跳过 Gemini，陪练可继续到模拟的 DeepSeek 官方候选。合计 23 项相关 Node 检查通过。受账户环境限制未实测 AGY CLI。Git 与花园批次留待后续，现有登记照常由正式 REST 提供。


## 2026-12-05 JST · 绯月暂停主动看屏，按需本机识图

用户要求「那先停掉自动看屏，有需要识图时走本地模型，截图每次先压缩成jpg。」目标为正式 Windows 安装版。开发 Git 基线 `ab96ac0`，按实际安装摘要比对。查阅项目开发指南、全局框架约定和备忘录索引，复用已安装的 llama.cpp、Qwen3.5 4B 和视觉投影。独立项目备忘录未找到。

主动任务从入口移除视觉，继续纯文字思考。手动截图和附件识读才启动 CPU 离线视觉进程，模型只监听回环，处理完退出。截图复用原 JPEG 编码和单张 4 MiB 上限。没有数据库、配置或外部接口变更。相关 Node 测试 26 项通过，合成 JPEG 经真实本机模型 9082ms 正确识别红色。AGY CLI 未实测，未捕获用户画面，未执行第三方复核。

安装前检查在途任务和摘要。替换网关、桌宠壳、主动思考模块及新增本机视觉文件，正常退出后等 5 秒，确认释放端口并按原参数启动。若需回退，以本发布目录的三份前像和新增清单逐项恢复，新增文件仅在摘要匹配时移除，再受控重启。恢复前像会重新接通旧视觉入口。花园具体清单另待确认。

文件前后摘要如下。

- ai-gateway.mjs 74AF007A1BD44BF76A0B470DEEC2BE049F3C54B46F1268CEA27E5D1611A0BAC8
- shell.mjs 11834F03D8DC385D976E17B36EA11A7C1FDAF527D40B9C0CBD5BC0E84CA45490
- scene-curiosity.mjs 4F2A911446BCD6570D36AF9E8AA98846C77DBAACD35809F1CB6A21DF781965F0
- local-vision.mjs 6DC3F47DBE1158512738205CEF78E5E74EF0B64D421919FCDA6C28EC1D71F792

00:46:31 JST 正式版重启，REST v9 复查通过。正式文件用合成截图从 JPEG 编码到离线回答返回蓝色。

### 2026-12-05 JST · 两条绯月视觉更新的花园回读

用户已确认两条登记及第二条的原句。正式 REST 两批均完成并独立回读。归属「网页角色组件」#16 →「绯月（桌面精灵）」#61。停用 Gemini API 为部署 #138、明细 #234，版本 35.8 → 35.9。关闭主动看屏并按需本机识图为部署 #139、明细 #235，版本 35.9 → 36.0。线上修订 256，第二条末尾逐字核对通过。执行用 Git 提交为 a612cb951801faf89e1ac4d00f469db70375e6a2 和 e39b37c67f76d374afd130c1610d1a53112e05bd。

两批已从正式 REST 签收。主项目测试 844 项通过，Wrangler dry-run 通过。两份精确 SQL 及清单从独立工作树同步到远端 main，回读指向 3d3533ae4b572e9487bfe17377f60002da439738。原工作树未进行合并，已有本地改动保留。

## 2026-12-05 JST · Windows 绯月半岛识图候补

用户要求「现用这个替换原有gemini的路子」「这一组使用bandao_api_high_key 这个key」「专门给图像识别」。本次目标是 Windows 正式安装树 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/desktop`。来源为 WebCharacter 绯月子项目，Git 基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`，四件正式基线和候选的 SHA-256 在 [manifest.json](../work/feiyue-bandao-vision-20261205/manifest.json)。

| 文件 | 安装前 | 候选 |
| --- | --- | --- |
| `desktop/ai-gateway.mjs` | 原云端视觉函数仍指向已暂停的 Gemini | 半岛 `deepseek-v4.1-flash` 视觉客户端通过专用凭据单次读取 JPEG，审计保留请求和回执元数据并省略图像字节 |
| `desktop/screen-question-client.mjs` | 本机识读未取得答复时返回错误 | 允许兜底的请求在完成原有归档和压缩后调用半岛，记录回答或错误，以及本机、云端耗时 |
| `desktop/screen-question-host.mjs` | 截图与图片问答只有本机视觉入口 | 仅用户主动提交的普通图片问答进入候补路径，附件登记及询问补图保留原策略 |
| `desktop/shell.mjs` | 仅装配本机视觉 | 有专用凭据时为手动问答装配半岛视觉候补，主动思考继续纯文字 |

普通半岛文字继续使用普通凭据，Gemini API 维持停用，桌面生图沿用原路线。既有资料库、外部 REST 契约、常驻服务和登录目标沿用当前值，无业务库变更。一次实际候补会把当前问题和 JPEG 发给半岛。专用凭据缺失时可继续在本机识读。半岛 502、超时或未能识别时沿用现有失败与重试入口。

实装差异、四个模块语法检查与 `git diff --check` 已核对。76 项相关 Node 回归通过。01:06:05 JST，独立问答客户端用专用凭据经候选网关识别一张合成 JPEG，收到 HTTP 200 并正确识别四个色块。正式安装后的真实窗口、受控启动、接口与新进程回执待验收。本轮未执行第三方独立审核。[验证与边界](docs/reviews/BANDAO_VISION_REVIEW_2026-12-05.md)

安装获准后先核对 `/infoguide`、正式应用路径、资料目录、在途任务和四件基线。在正式树补入本次发布记录，核对候选摘要并逐件替换。让旧实例正常退出，等待 5 秒，核实旧进程、单实例占用和 8765 已释放。用当前 Windows 用户环境为独立启动进程提供专用凭据并清除 `ELECTRON_RUN_AS_NODE`，沿原参数启动。重新核对进程、资料目录、REST v9 和文件摘要，从实装模块用合成 JPEG 验证本机优先与半岛候补。安装或验收异常时核对前像和现有摘要，恢复这四件正式文件，再按同一退出与启动顺序检验。

花园按既有「网页角色组件 → 绯月（桌面精灵）」的发布规则，实际结果核实后准备清单，用户确认后登记。源码提交和推送另按用户指令执行。

### 正式安装与验收回执

用户明确要求「更新，登记」。2026-12-05 01:19:09 JST 完成正式安装和受控重启。安装时下载、正式任务、登记执行和转录均为 0 个在途。旧 PID 9560 正常退出，等待 5 秒并核实旧进程、单实例锁和端口释放后，从原目录独立启动 PID 31068。实装摘要、原资料目录及 REST v9 均匹配，安装脚本退出后再次核对 8765 的监听归属。

01:22:08 JST 从正式版模块和界面资源打开隔离 Electron 问答窗口。模拟本机回答成功时零出站，模拟本机无法识图时用专用凭据发出 1 次合成 JPEG 请求，收到 HTTP 200，四个色块顺序匹配，网关耗时 3029 毫秒。正式接口结构同步通过。验收使用合成图和隔离窗口，实际用户桌面交互由用户操作。验收回执为工作区 [install-receipt.json](../work/feiyue-bandao-vision-20261205/install-receipt.json) 与 [installed-vision-probe.json](../work/feiyue-bandao-vision-20261205/installed-vision-probe.json)。源码未提交。花园清单按实际线上数据确认后提交。

### 半岛识图花园登记回执

用户对本次具体清单回复「提交」。批次 `feiyue-bandao-vision-20261205` 于 2026-12-05 01:34:20 JST 完成。独立回读线上修订 257，核实「网页角色组件」#16 →「绯月（桌面精灵）」#61 的发布成功部署 #140、明细 #236、部署时间及备注，版本 36.0 → 36.1，同一批次登记一次。[回读回执](../work/feiyue-bandao-vision-20261205/garden-verified.json)

确认清单与精确 SQL 共两件，实际执行提交 `64a31dffb4129d23513577a2d7b9bc48e1cd6f5a`。隔离工作树的相同文件推送至主站 `main`，回读最终提交 `9ed5fe47eb22b269a5124f960249372663b7902b`。主站 844 项测试通过，连接既有地理素材后 Wrangler dry-run 通过并核对 566 个几何文件。[Git 回执](../work/feiyue-bandao-vision-20261205/garden-git-receipt.json)

01:36:24 JST 已通过正式 REST 签收批次，重新读取确认签收已保存。[签收回执](../work/feiyue-bandao-vision-20261205/garden-ack-receipt.json)


## 2026-12-05 JST · 绯月 AGY CLI 自动选择轻量中度模型

状态为 2026-12-05 16:17:51 JST 正式安装生效，模型和任务日志验收通过。Windows 实际安装根目录为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。源码来自 `G:/selftool/WebCharacter/personal-digital-companion` 的 `codex/workspace-checkpoint-20261120`，Git 基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。

用户要求检查 AGY 路径和记录，将 WSL2 CLI 与绯月切到当前可用的轻量中度模型，并让绯月随可用模型清单自动更新。实际 WSL2 路径 `wsl://agy-wsl/home/agy/.local/bin/agy` 可读版本 `1.5.25`。绯月最后一条 AGY 直接完成记录为 11 月 30 日 22:49:30。12 月 1 日 19:55:27 首见 `gemini-3.8-flash-low` 被拒绝。12 月 1 日至 5 日 15:32 的通信日志记录 611 次半岛兜底完成、101 次工作任务最终失败。该批工作任务失败的同时有 `DEEPSEEK_HTTP_502` 兜底错误。时刻均为 JST。

### 候选范围与兼容性

| 文件 | 原行为 | 候选行为 | 安装前 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- | --- | --- |
| `desktop/agy-cli-client.mjs` | 冷启动、预热、会话和借用固定旧模型 | 查询同一 AGY CLI 可用清单，自动匹配轻量 Medium。20 分钟后按需重查，型号被拒绝时刷新并重试一次 | aab982ac739eb2e1 | 7c883bfdca9829aa |
| `desktop/agy-local-model.mjs` | 本机与专聊默认传入旧模型，任务回执只标 AGY 版本 | 默认通过共享选型，工作与批处理回执记录传给 CLI 的 ID | 7741ffd9ca119a8b | e186db95185b97ee |
| `desktop/vision-client.mjs` | AGY 识图固定旧型号 | AGY 识图公共调用使用相同缺省策略 | 073f9514469b8a5f | 1524ebd844a84228 |

三个安装基线文件的完整摘要和候选位于源码项目 `output/agy-model-auto-20261205/manifest.json`，该文件 SHA-256 为 `be5dfc718e45c3d759358600e891b2e16cd671f4bd9dd0a86d2b65ee3c0e45fa`。正式模块依赖与已测试的 `ai-schema.mjs` 和 `ai-execution-round.mjs` 逐字节一致。安装仅需替换三个主进程模块。无业务数据库结构、数据迁移、资产构建或额外依赖。WSL2 用户偏好已经单独设为 `Gemini 4 Hydrogen (Medium)`，普通新终端状态栏已回读。绯月的启动策略读取目录并在调用时传入所选模型。陌生品牌缺少轻量标记时使用 CLI 默认中度策略，额度及其他原兜底规则仍适用。

### 实测与待验收

- `node --test` 跑 AGY 客户端、待命、半岛兜底、专聊、借用、桌面问答和网关约束七个测试文件，42 通过、0 失败。模拟清单已验证上架新版、旧型号拒绝后重新执行、显式指定型号、缺少轻量项。
- `wsl.exe -d agy-wsl -- /home/agy/.local/bin/agy models` 包含 `gemini-4-hydrogen-medium`。候选的真实冷启动、预热、绯月工作任务及日志回调通过，工作回执字段 `agy_model` 为该型号。候选三个模块 `node --check` 通过。
- 正式安装与重启后的菜单、真实日志、新实例待核实。CLI 公开清单以名称表示档位，无统一的轻量元数据。详见[设计](<G:/selftool/WebCharacter/personal-digital-companion/docs/AGY_MODEL_SELECTION.md>)与[复核](<G:/selftool/WebCharacter/personal-digital-companion/docs/reviews/AGY_MODEL_SELECTION_REVIEW_2026-12-05.md>)。

### 安装、验收与恢复

1. 获准后核实正式进程的命令行、运行账户和资料目录。按候选清单逐个复算已安装文件与候选摘要，保留三个文件的恢复副本，再更换文件，核对新摘要。
2. 由绯月原有「退出」动作完成在途任务和退出。等待 5 秒，并确认旧进程、单实例锁和 8765 已释放。在原 Windows 用户上下文清除 `ELECTRON_RUN_AS_NODE`，用记录的快捷方式或原命令启动独立正式进程。
3. 核对进程、应用路径、原资料目录和 `GET /infoguide`。从「测试 AGY CLI 推理」以及一项无私人资料的结构化测试确认成功，再读新产生的任务日志，验证实际型号、耗时和是否兜底。
4. 任一步失败时恢复三个原文件，按同样的退出、等待和启动顺序恢复。可单独从 WSL2 用户设置删除本次新增的 `model` 键，恢复原 CLI 用户偏好。

本次属于「网页角色组件 → 绯月（桌面精灵）」的发布修复。上次确认版本为 36.1，成功发布按实际基线上调 0.1。待核对线上现值及实际安装结果，再展示对应部署明细、无需更新项和版本前后值，确认后登记并保存回执。候选阶段不写生产花园。


### 正式安装回执与实装验收

用户确认本次安装并重启，要求检查实际模型和任务日志。2026-12-05 16:14:52 JST 三个目标文件安装后 SHA-256 全部与审核清单一致，恢复副本位于 `output/install-backup-agy-model-auto-20261205-161332`。旧 PID 7804 于 16:14:58 正常退出，等待 5 秒后确认 8765 已释放。首次启动未回报本机接口，随后以独立 Electron 进程从同一正式目录恢复。新 PID 33204 的 REST v9 于 16:17:51 JST 开始监听，资料目录沿用原路径。初次文件替换因 PowerShell 对空恢复路径的绑定失败，核验原文件和备份后改用带恢复路径的原子替换。

正式实例的待命进程和借用测试进程都实际传入 `gemini-4-hydrogen-medium`。通过正式 `POST /v1/borrow` 提交合成测试 `agy-model-auto-acceptance-20261205`，回读 `done`，固定标记答复正确，推理用时 6657 毫秒。

| JST | 正式任务日志 | 型号 | 耗时 | 结果 |
| --- | --- | --- | --- | --- |
| 16:17:53 | 第 883 行 AGY CLI 已就绪 | CLI 1.5.25 |  | 已就绪 |
| 16:19:35 | 第 897 行工作任务完成 | `gemini-4-hydrogen-medium` | 6746 毫秒 | AGY 直接完成 |
| 16:19:48 | 第 899 行工作任务完成 | `gemini-4-hydrogen-medium` | 12796 毫秒 | AGY 直接完成 |

日志来自 `F:/feiyuememory/2026/2026-12/2026-12-05/日志/任务通信.jsonl`。实装验收以正式 REST 合成测试和正式任务回执为准。代码与验证说明保留在原工作区，尚未提交或推送。花园批次拟用 `feiyue-agy-model-auto-20261205`，具体清单另待确认。


补充回读到 16:20:55 JST。第 917、919、921、923 行四个批处理任务均由 \`gemini-4-hydrogen-medium\` 直接完成，耗时分别为 5840、2965、3576、5592 毫秒。

### 花园登记清单

已核对线上修订 257。「网页角色组件」#16 下的「绯月（桌面精灵）」#61 当前版本为 36.1。本次发布成功，拟新增部署 #141、发布明细 #237，生效时间为 2026-12-05 16:17:51 JST，拟升至 36.2。草案及 SQL 存在源码项目 \`output/agy-model-auto-20261205/garden-draft/\`，审核摘要为 \`c3eb31cca91ccd57425c0cf7c85575da48da7ca37f2c4dfdef9f954cbda1540c\`。用户已确认按该清单登记。


### AGY 自动选型花园登记回执

用户确认按原清单登记。批次 `feiyue-agy-model-auto-20261205` 于 2026-12-05 16:36:05 JST 完成。登记步骤 16:35:59 JST 已核验。独立回读修订 258，项目 #16、功能 #61、部署 #141、明细 #237、生效时间及备注与确认清单一致。功能版本 36.1 → 36.2，结果为发布成功。

本地执行提交 `dff707e2fd3ddd101219f33537010fd797c099f1`。主站本地和远端历史此前分叉，本次两个登记文件基于远端现值单独快进，`origin/main` 回读为 `a0be9064740862be2eec778ed457680ec79121b0`，两份文件逐一比对 Git blob 一致。回执于 2026-12-05 16:41:34 JST 通过本机接口签收并回读。

### AGY 型号失效原因与应对

原 WSL2 执行路径可正常读取 CLI 版本。绯月旧代码为推理固定传入 `gemini-3.8-flash-low`，该型号从本机 AGY 可用清单移除后，推理会返回 `invalid model`。版本检查继续显示「已就绪」，直到有任务提交才暴露型号已失效。首次失败记录为 2026-12-01 19:55:27 JST。

WSL2 的交互式 AGY 偏好已设为 Hydrogen Medium。绯月恢复后在正式待命、借用和工作任务中使用 `gemini-4-hydrogen-medium`。启动和缓存到期后按需读取 `agy models`，优先选择当前可用的轻量中度型号。型号因下线被拒绝时刷新清单并重试一次。清单没有可识别的轻量项时，由 CLI 选择并请求中度思考。已完成的工作和批处理记录实际传给 CLI 的型号。


## 2026-12-05 JST · 移除绯月 AGY 的 Gemini 兜底

状态为 2026-12-05 JST 已安装并通过运行验收。用户已确认本次 Windows 正式安装及重启。用户原话「绯月的agy cli接口里似乎有gemini兜底，把兜底逻辑去掉」。发布目标为 Windows 正式版 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。源码为 `G:/selftool/WebCharacter/personal-digital-companion`，Git 基线 `ab96ac02e90b959f4e5919780e5b8f3435e0c01e`。

实际正式任务日志的 12 月 5 日 00:04:50、00:04:53、00:06:04、00:25:40 JST 记录四次 AGY → 半岛 → Gemini。旧代码的普通文字和结构化请求均可进入该路径。对练还有显式 Gemini 候选。安装版 AGY 在无法确认轻量 Medium 时省略了型号参数，有机会使用 CLI 的其他默认模型。

### 变更与文件摘要

| 安装文件 | 变更前 | 候选行为 | 安装基线 SHA-256 前 16 位 | 候选 SHA-256 前 16 位 |
| --- | --- | --- | --- | --- |
| `desktop/ai-gateway.mjs` | AGY 失败转半岛后，半岛可转 Gemini；对练有 Gemini 候选 | AGY 交给半岛后禁止再转其它提供商，对练顺序为 AGY CLI、半岛、官方 DeepSeek | c15fc8c75038bebe | f29df5dc2c678b20 |
| `desktop/agy-cli-client.mjs` | 找不到轻量 Medium 时使用 CLI 默认 | 冷启动、待命、会话和借用要求明确选择型号，无法确认时返回 `AGY_LIGHT_MODEL_UNAVAILABLE`。失效型号按实时清单重选一次 | 7c883bfdca9829aa | a82b5757dd2ffa21 |
| `desktop/study-ui.mjs` | 等待提示包含 Gemini | 提示显示实际的三家顺序 | f14b89e543e23931 | 4422103705c04002 |
| `output/desktop-bundle/study-ui.mjs` | 正式对练窗口读取旧提示 | 与候选源文件逐字节一致 | f14b89e543e23931 | 4422103705c04002 |

候选与实装基线全量摘要在源码项目 `output/agy-no-gemini-20261205/manifest.json`，清单 SHA-256 为 `445d241e9a4e9b1778719ecb2bb999ab57e2b5dbbf59e892ffb3eddbb884c4e0`。纯代码与界面文案更新，沿用现有资料、权限及数据库结构。AGY 与半岛均失败时，普通任务会收到 AGY 错误，原失败留在任务通信日志。对练继续使用第三段官方 DeepSeek。

### 实测与待验收

1. 模拟启用 Gemini 的隔离对照包含文字和结构化请求。实装前像两次半岛 502 后触及 Gemini 替身两次，候选触及零次。全程为内存模拟，无实际 Gemini API 请求。
2. 61 个专项 Node 用例全部通过。覆盖无轻量档时的冷启动、会话、待命、借用，覆盖型号退役重试、半岛故障、额度、对练顺序及回环接口。真实 WSL2 运行候选通过 AGY 1.5.25，选中 `gemini-4-hydrogen-medium` 并得到结构化结果。
3. 对练窗口和标题栏独立 Electron 回归均为退出码 0。四项候选源码检查通过。命令、发现及限制见 [开发复核](/G:/selftool/WebCharacter/personal-digital-companion/docs/reviews/AGY_GEMINI_FALLBACK_REVIEW_2026-12-05.md)。正式重启后的进程、正常请求和任务日志待安装验收。

### 安装与恢复

1. 获准后核对运行实例的实际应用目录、拥有者、资料目录与端口。逐一复算评审清单中的现有及候选摘要，保留四个原文件的恢复副本，原子替换并复算安装摘要。
2. 让旧绯月正常退出，等待 5 秒并确认旧进程、单实例锁和 8765 释放。清除 `ELECTRON_RUN_AS_NODE`，以独立非沙盒 Electron 从已核验的正式路径直接启动。
3. 核对 `GET /infoguide`、正式进程和资料目录。用正式 AGY 借用入口做一条无个人内容的合成请求，并读取启动后任务日志中的 `agy_model`。对练等待提示核对三家顺序。Gemini 不可达的异常链使用隔离模拟验收。
4. 如安装或启动出现故障，按恢复副本回退相同四项并采用同一退出等待流程重新启动。发布结果明确后再准备既有「网页角色组件 → 绯月（桌面精灵）」的花园登记清单，按实际成功结果及版本另行确认。

### 正式安装与验收

- 18:28:48 JST 完成四项实装替换，SHA-256 均与候选清单一致。18:28:54 旧实例正常退出。等待五秒并确认 8765 端口释放后，从正式目录独立启动。
- 首个新实例于 18:29:01 响应，随后本机 HTTP 接口出现超时。18:34:31 启动的正式实例（PID 5704）恢复响应，资料目录仍为正式目录的 `output/desktop-profile`，REST 为 v9。未确定首个实例超时原因。后续正式借用、计划工作和 18:39 的接口复查均通过。
- 正式 `POST /v1/borrow` 的合成请求返回预期标记，用时 7435 毫秒。实际待命和隔离借用进程均使用 AGY CLI 1.5.25 和 `gemini-4-hydrogen-medium`。
- 截至 18:39:24，正式 `任务通信.jsonl` 自 18:34:31 起共 29 条可读记录。第 1084 行在 18:34:33 记录 AGY CLI 就绪，第 1093、1095 行分别在 18:35:37 和 18:35:50 记录 Hydrogen Medium 完成工作任务。该时段 Gemini API 兜底为 0。
- 另在隔离进程中加载 SHA-256 核对过的实装代码，并让 Gemini 替身可用。模拟 AGY 失败、半岛返回 502 后，普通文字和结构化请求共留下两条失败回执，对练直接转官方 DeepSeek 替身，Gemini 请求为 0。无合适轻量中度型号的借用返回 `AGY_LIGHT_MODEL_UNAVAILABLE`。
- 原文件恢复副本位于正式安装目录内的 `output/install-backup-agy-no-gemini-20261205-182847`。源码项目 `output/agy-no-gemini-20261205` 保存安装回执、正式借用回执、日志核对和隔离回放。本轮源码归档提交为 96ac9e26e9d3b3d3bda667c954058d0e07e1035b，已推送到 codex/workspace-checkpoint-20261120 并回读确认。

### 移除 Gemini 兜底的花园登记回执

用户对完整清单回复「登记」。批次 `feiyue-agy-no-gemini-20261205` 于 2026-12-05 18:44:49 JST 完成。独立回读修订 259，核实「网页角色组件」#16 →「绯月（桌面精灵）」#61 版本由 36.2 升至 36.3。发布成功记录 #142、明细 #238，发布时刻 2026-12-05 18:34:31 JST。归属、备注和版本与确认清单逐项一致，同一批次仅一条发布记录。

实际执行提交 `9c04083a1fe0739cf988fe88d783663a14961ce6`，仅含已确认的 JSON 清单和精确 SQL。确认摘要 `ff7cd4ae54583b4970b873218f6f3800e1cbb964e96357261c76542efd9d903f`。

[正式批次回执](/G:/selftool/WebCharacter/personal-digital-companion/output/agy-no-gemini-20261205/garden-job-receipt.json) [独立回读](/G:/selftool/WebCharacter/personal-digital-companion/output/agy-no-gemini-20261205/garden-production-proof.json)

签收时间为 2026-12-05 18:47:36 JST，已通过同一批次 GET 复核签收。主站两文件提交已同步到 `origin/main`，回读到 `367eee4cbbf356552bf86e0de35fbc9393633a80`。文件内容与实际执行提交完全一致。独立工作树中主站测试 844 项通过，Wrangler dry-run 通过并核对 566 个地理文件。

[签收回执](/G:/selftool/WebCharacter/personal-digital-companion/output/agy-no-gemini-20261205/garden-ack-receipt.json) [Git 同步回执](/G:/selftool/WebCharacter/personal-digital-companion/output/agy-no-gemini-20261205/garden-git-remote.json) [Git 同步检查](/G:/selftool/WebCharacter/personal-digital-companion/output/agy-no-gemini-20261205/garden-git-checks.json)

## 2026-12-07 JST · 绯月自主查证改走 AGY CLI

### 需求、目标及基线

用户指示「改成走agy cli 接口」，授权该步骤发送必要场景和命中卡。用户另明确指示「把这次改动装到绯月正式版」，据此在本机安装及受控重启。目标为 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`。发版基线为 `a8b9dc9fb52e12c0e2413519db9dcf3c2061ce71` 的 Windows 正式目录现存文件及开发区的本次候选差异。安装前公开指南为 v9，主进程 PID 27204、2026-12-07 13:45:37 JST 启动，参数与登录启动项指向正式目录，资料使用原 `output/desktop-profile`。

| 安装文件 | 行为差异 | 原摘要前 12 位 → 候选 |
| --- | --- | --- |
| `desktop/knowledge-research.mjs` | 仅自主查证的查库核对指定 AGY，手动查库保留本机。 | `d928e9ead3d9` → `72e19101b3e9` |
| `desktop/knowledge-runtime.mjs` | 本机先筛除零分词条。AGY 收到本次问题、场景和命中卡必要字段，查验原编号和版本后采用结果。 | `0a8603420224` → `f8d8d8317d65` |
| `desktop/ai-workflow-model.mjs` | 询问池按指定路线处理这一步。 | `1ee9a1cd3eb2` → `7907281e14cb` |
| `desktop/ai-gateway.mjs` | AGY 未装配时该任务保留待续，普通本机工作仍可运行。 | `f29df5dc2c67` → `31caeaf9913e` |
| `desktop/agy-local-model.mjs` | 指定线路共用现行轻量 Medium 自动选型，失败回执只包含状态和错误码。 | `e186db95185b` → `96a7a66fe0ab` |

本次桌面范围为以上五个模块，包含知识核对输入减量。上轮独立的手记 404 与任务日志巡检差异待另行发布。数据库、资料、凭据、启动项和前端构建副本无改动。花园发布元数据另行确认，无业务数据库备份需求。

### 验证与回退

- 以正式目录加载未变更的 desktop 模块，以 `manifest.json` 锁定五个候选覆盖执行 `node --test --test-timeout=22000 agent/tests/knowledge-library.test.mjs agent/tests/direct-local.test.mjs`，37 项通过。五个候选 `node --check` 均通过。清空外部服务密钥，使用模拟返回和合成资料。清单 SHA-256 为 `3fe4c2f99d9944de60404414588b3dc6d2b5e3eba5ed88c68465fcd4b7bf2695`。
- 扩展开发回归 73 通过，1 项手记整理断言在 Git 基线同样失败。标题栏断言受 Electron 安装目录 AppContainer 读取权限限制。当前 Windows 账户不执行真实 AGY CLI 测试。独立第三方审核未执行。[开发复核](docs/reviews/AGY_KNOWLEDGE_JUDGE_REVIEW_2026-12-07.md)
- 用散列核对正式旧文件及候选，把候选替换到原目录。让绯月正常完成在途收尾并退出，等 5 秒并核实旧主进程与 8765 已释放。清除 `ELECTRON_RUN_AS_NODE`，用既有 Electron 从同一目录独立拉起。核对新主进程、公开指南、资料目录和五文件 SHA-256。
- 如需恢复，从 `G:/selftool/WebCharacter/work/feiyue-knowledge-agy-20261207/install-backup` 取原文件并核实旧摘要，恢复五个模块，再按同一受控流程重启。实际重启、验收与花园结果在下方补记。

### 正式安装回执

2026-12-07 14:26:49 JST 确认旧 PID 27204 正常退出。等待 5 秒并确认旧进程和 8765 已释放后，14:27:00 JST 从原正式目录启动新 PID 27472。另行回读 `/infoguide` 为 v9，8765 监听归属新 PID，资料目录、桌面快捷方式及登录启动目标仍为原正式目录，五个实装摘要与候选相符。首次替换命令因 PowerShell 将空备份参数转换为空路径而中止，核实原五文件摘要均未变化后修正重试成功。按当前 Windows 账户约定未执行真实 AGY CLI 测试。Git 尚未提交。

14:28:41 JST 新进程在正常「绯月念叨」轮询中，用 AGY CLI 的 `gemini-4-hydrogen-medium` 完成 `knowledge-library` 的「核对适用知识」。只读回正式任务日志的时间、阶段和型号。[安装验收回执](../work/feiyue-knowledge-agy-20261207/install-receipt.json)

### 花园登记已跳过

2026-12-07 JST，用户明确回复「不用登记花园」，本次已确认跳过登记。准备阶段只读核对修订 259，绯月功能 #61 版本为 36.3。本次草案 `feiyue-knowledge-agy-20261207` 已结案，未提交任务，未写入花园，未增加花园版本。

---

## 2026-12-19 JST · 绯月 X 文章抓取适配新版 X 前端结构

### 需求、目标及基线

用户反馈两条 X 文章在页面可见但下载失败（均报「未加载到帖子内容（可能已删除、受保护或需要登录）」），要求排查原因并「修正适应新结构」，随后明确要求「部署并重启绯月」。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

- 源码基线：`G:\selftool\WebCharacter\personal-digital-companion`（Git HEAD `a8b9dc9fb52e12c0e2413519db9dcf3c2061ce71` 之上仅本次 `desktop/x-article.mjs` 与 `agent/tests/x-article.test.mjs` 改动，其余未提交文件不带入正式目录）。
- 正式安装基线：主进程 PID `13176`（启动时间 `2026-12-18T14:31:20.851Z`，资料目录 `output/desktop-profile`，`GET http://127.0.0.1:8765/infoguide` 返回 `version 9`）。安装前核对同链路模块 `desktop/x-video.mjs`（`DDABFA689B395C8E`）与 `desktop/x-video-host.mjs`（`85559A93682E8D09`）在正式目录与源码仓库完全一致。

| 安装文件 | 原 SHA-256 | 候选 SHA-256 | 前后行为变化 |
| --- | --- | --- | --- |
| `desktop/x-article.mjs` | `0FFE459F0623038931EDB35BE701D0941A93A4CB0FD8C447F11B50BD67AF24C5` | `F9FF6C35C0D3CC57AD88651872D2288A3876595754581C0BCF683E805AEED8FD` | 仅识别 `data-testid` 导致新版 `xds-*` 页面等待超时并报错 → 保留旧版 `data-testid` 与 X Long-form Article 支持，新增新版顶层 `<article>`、`[data-anchor-to-hovered-child]`、`div[dir="auto"][lang]`、`[data-slot="embedded-tweet-frame"]`、`[data-slot="xds-context-menu-trigger"]`（过滤视频封面）、Snowflake 时间戳、截断链接 `title` 还原及 `hostOnly` Cookie 兼容。 |

### 数据库/配置兼容性与恢复方案

- 无业务数据库、SQLite、配置文件、`desktop-bundle` 构建副本或启动项变更；仅写花园元数据（如有），跳过业务库备份。
- 安装前在途/排队 X 下载任务核对为 `0`（3 条已失败文章任务留在原 `state.json`，重启后可手动重试）；待签收花园批次为 `0`。
- 备份路径：`G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\output\install-backup-x-article-20261219\x-article.mjs`。若重启或验收异常，将备份文件还原回 `desktop/x-article.mjs` 并按同一受控重启流程恢复。

### 部署前实测与未完成验证

- 语法校验：`node --check desktop/x-article.mjs` 通过。
- 单元测试：`node --test --test-timeout=25000 agent/tests/x-article.test.mjs agent/tests/x-video.test.mjs` **44/44 通过**（含新增 `hostOnly` Cookie 注入与新版脚本断言）。
- 实机 Electron 回归：本地 XDS 夹具（嵌套引用 `<article>`、视频封面过滤、含 `$1` 截断链接还原、`<li>` 折叠回复分隔）、无关 `<article>` 拦截、旧版 `data-testid` 兼容全部通过；三条失败 X 帖子（`@Ppayy23`、`@dycwjb5992363`、`@dextune`）在线抓取均成功返回完整正文、媒体与回复。
- 未完成验证：X 平台纯 Long-form Article（`.../article/...`）页面新版结构暂未在线遇到，保留既有选择器；正式版重启后由用户从「X视频管理」对原失败任务执行重试验收。

### 部署步骤与发布后验证

1. 备份正式目录 `desktop/x-article.mjs` 至 `output\install-backup-x-article-20261219\`，原子替换候选 `desktop/x-article.mjs` 并校验 SHA-256。
2. 正常关闭旧进程 PID `13176`，等待 5 秒确认旧进程、单实例锁与 `8765` 端口释放。
3. 清除 `ELECTRON_RUN_AS_NODE`，使用既有 Electron 独立非沙盒启动正式目录，核对 `/infoguide` 新 PID、资料目录及已安装文件 SHA-256。

### 正式安装与重启回执

- 2026-12-19 00:15:52 JST 完成备份（`G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\output\install-backup-x-article-20261219\x-article.mjs`，SHA-256 `0FFE459F0623038931EDB35BE701D0941A93A4CB0FD8C447F11B50BD67AF24C5`）并原子替换 `desktop/x-article.mjs`。
- 向旧进程 PID `13176` 发送正常关闭信号后退出，等待 5 秒并核实 `8765` 端口已释放。
- 重启后新实例 PID `5356`（启动时间 `2026-12-18T15:16:37.944Z` / `2026-12-19 00:16:37 JST`）在线，独立回读 `GET http://127.0.0.1:8765/infoguide` 返回 `version: 9`、`profile` 指向 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\output\desktop-profile`，实装 `desktop/x-article.mjs` SHA-256 核对为 `F9FF6C35C0D3CC57AD88651872D2288A3876595754581C0BCF683E805AEED8FD`，与源码一致。
- Git 提交/推送与花园登记待用户验收或确认后执行。

---

## 2026-12-19 JST · 绯月 AGY 认证失效与查询异常错误码区分

### 需求、目标及基线

排查发现 `agy-wsl` 账号触发 Google 服务端 `Eligibility check failed` 后，`resolveAgyModel()` 静默吞掉 `stderr`，导致流量日志连续 8 天统一记为 `AGY_LIGHT_MODEL_UNAVAILABLE` 并切半岛兜底，不易识别风控掉线。用户确认补齐区分错误码，并明确指令「关闭绯月，然后部署，不需要重启，不登记花园，commit & push」。目标为 Windows 正式版 `G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion`。

- 源码基线：`G:\selftool\WebCharacter\personal-digital-companion`（Git HEAD `e87840d` 之上仅本次 `desktop/agy-cli-client.mjs`、`agent/tests/agy-standby.test.mjs` 与本节记录，其余未提交文件保留在工作区不入库、不部署）。
- 正式安装基线：关闭前主进程 PID `5416`。

| 安装文件 | 原 SHA-256 | 候选 SHA-256 | 前后行为变化 |
| --- | --- | --- | --- |
| `desktop/agy-cli-client.mjs` | `A82B5757DD2FFA21818F6EC2E95EAF57EDEEF85511E8F39E648BB91C323F97DE` | `8020860C57F25F7F24D0CAB6784D4B2A423912C57CB22010D49003CF2A661D17` | `agy models` 失败或报错时被静默吞掉并统一归为 `AGY_LIGHT_MODEL_UNAVAILABLE` → 识别账号资格风控/未登录/需验证输出固定短码 `AGY_AUTH_REQUIRED`，`RESOURCE_EXHAUSTED` 触发熔断，其余查询异常输出 `AGY_MODELS_QUERY_FAILED`；仅确实无轻量模型时保留 `AGY_LIGHT_MODEL_UNAVAILABLE`，并在 `startSpare`/`sendTurn`/`singlePrompt` 透传 `AGY_AUTH_REQUIRED`（不把认证链接写入日志）。 |

### 数据库/配置兼容性与恢复方案

- 无业务数据库、SQLite、配置文件、`desktop-bundle` 构建副本或启动项变更；跳过业务库备份。
- 备份路径：`G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\output\install-backup-agy-auth-error-20261219\desktop\agy-cli-client.mjs`。如需恢复，将该备份覆盖回 `desktop/agy-cli-client.mjs` 即可。

### 实测与正式部署回执

- 语法校验：`node --check G:\selftool\.release-feiyue-handbook-desktop-20261120\personal-digital-companion\desktop\agy-cli-client.mjs` 退出码 `0`。
- 单元测试：`node --test --test-timeout=30000 agent/tests/agy-standby.test.mjs agent/tests/agy-cli.test.mjs agent/tests/agy-bandao-fallback.test.mjs agent/tests/borrow-agy.test.mjs agent/tests/private-chat-agy.test.mjs` 全部通过（28/28；附带运行的 `bandao-cooldown.test.mjs` 第 179 行存在 Windows 临时目录 `rmdir ENOTEMPTY` 既有清理失败，与本次无关）。
- 实装回执：2026-12-19 00:38 JST 关闭绯月主进程 PID `5416` 及全部子进程，核实残留绯月进程数 `0`、`8765` 监听数 `0`；完成原文件备份与替换，复算已安装 `desktop/agy-cli-client.mjs` SHA-256 为 `8020860C57F25F7F24D0CAB6784D4B2A423912C57CB22010D49003CF2A661D17`，与源码一致。
- 按用户指令：**未重启绯月**（保持关闭状态）、**已跳过花园登记**。
