## 日志巡检、转录补拟与手记重试（2026-11-29 JST · 已安装）

- 半岛在密钥已配置且兜底可用时，连续三次瞬态错误进入三分钟冷却。冷却中兜底全部失败会回探半岛，缺密钥或请求已取消时直接退出。结构化响应兼容 JSON 代码块，无法提取对象时转兜底。
- 转录补拟的外层预算为 150 秒，半岛单步仍为 60 秒。失败任务日志附错误码。测试通过虚拟时钟验证主请求用尽单步预算后仍能兜底，并能识别外层回退到 60 秒的情况。
- 手记重试使用 `memory_refinement_deferred` 存储延后状态，按原文修订、规则版本及技能版本匹配。失败篇目先让位给其他篇目，同一版本放弃两轮后冷却 24 小时。旧表可补齐规则版本列。
- 巡检按 `ai_step_id` 和错误码匹配恢复日志。旧版无编号的恢复只在三分钟内有唯一候选时匹配。冷却跳过和调用方校验触发的恢复会留下空编号，保留其他请求的主通道错误。

回归时清空 `bandao_api_key`、`gemini_aoxing_API_KEY`、`DEEPSEEK_API_KEY` 和 `FEIYUE_AGY_PATH`，使用测试桩覆盖推理路径。

## X 插件一键提交（2026-11-29 JST · 开发完成）

同日发布绯月云端任务管理的「X视频下载」表单预填。打开时尝试从剪贴板带入 X 帖子或文章链接，名称预填精确到秒的 14 位东京时间。[网页表单复核](reviews/X_WEB_DOWNLOAD_CLIPBOARD_REVIEW_2026-11-29.md) · [发布记录](releases/x-download-plugin-20261129/WEB_CLIPBOARD_DEPLOYMENT.md)

插件 1.1.3 收到云端任务 ID 后自动关闭弹窗，提交失败时保留提示和重试入口。[自动关闭复核](reviews/X_PLUGIN_CLOSE_AFTER_SUBMIT_REVIEW_2026-11-29.md)

插件 1.1.2 已更新原解压目录。打开弹窗时优先带入当前 X 帖子或文章，其它页面打开时自动从剪贴板带入 X 帖子分享链接，仍由用户点击提交。隔离 Chrome 用模拟剪贴板验证后，从原目录复测通过。[自动填入复核](reviews/X_PLUGIN_CLIPBOARD_AUTOFILL_REVIEW_2026-11-29.md)

插件 1.1.1 支持在任意网页打开弹窗并粘贴 X 帖子或文章分享链接。在 X 页仍自动带入当前链接。隔离 Chrome 已验证，使用现有生产接口，无需更新 Worker 或桌面程序。[粘贴链接复核](reviews/X_PLUGIN_PASTE_LINK_REVIEW_2026-11-29.md)

B 版已写入 `G:/selftool/extratools/x-cookie-helper`，源码版本 1.1.0。扩展读取当前 X 链接、预填东京时间名称、允许显式选视频或文章，并用本机保存的 subscriptions-api 现有 Access Service Token 提交云端任务，固定派给任一终端。相同提交号可重试，绯月侧兼容旧网页任务并按显式类型分流。[Token 复用复核](reviews/X_PLUGIN_TOKEN_REUSE_REVIEW_2026-11-29.md)

实际隔离 Chrome、API Worker 候选、桌面专项 72 项和桌面壳均已通过。云端接入及 Token 配置、正式桌面安装和真实帖子验收待发布阶段。[设计与接线](X_PLUGIN_CLOUD_DESIGN.md) · [开发复核](reviews/X_PLUGIN_IMPLEMENTATION_REVIEW_2026-11-29.md)

随后自审修正云端队列写盘失败时的内存回滚、Token 保存期间的设置操作，并明确正式验收前核对可领取终端版本。桌面专项 73 项和回环 HTTP 验证通过，真实 Access 和受限帖分类待验收。[自审报告](reviews/X_PLUGIN_SELF_REVIEW_2026-11-29.md)

按用户最新决定，视频模式只接受含视频流的格式。取不到视频时保留任务及失败提醒，导入或更新 Cookie 后可重试原视频。[规则修订复核](reviews/X_VIDEO_ONLY_REVIEW_2026-11-29.md)

## 云端 X 视频下载（2026-11-29 JST · 来源项目验证通过）

网页「单条任务 → X视频下载」只填名称（选填）、URL（必填）和目标设备（默认任一电脑），用现有提交号创建 `pc.x.download`。电脑按任务轮询（默认 15 分钟）领取：`/status/` 进视频队列，`/article/` 进文章归档。要点见[需求](X_VIDEO_DOWNLOAD_REQUIREMENTS.md) R25、R26 与[设计](X_VIDEO_DOWNLOAD_DESIGN.md)「云端下发」。
- X 任务领取后直接执行，不排逐个执行队列、不等登记批次；云端回执只表示本机已接取，网页显示「已接取」，下载进度、失败与成品在本机「X视频管理」查看。
- 填写的名称在本机保存时后接东京时间（`stampedName()`，总长 100 字内）；单条任务列表显示原填名称。
- 云端任务遇到 yt-dlp 新版本时用当前版本开始并提醒一次；缺引擎或磁盘时留在本机队列；因绯月退出而暂停的云端任务启动后自动续下。
- 原帖未识别到可下载视频时保留视频失败任务，发提醒并可重试。云端视频限制 `--use-extractors "twitter.*"`，不跟随帖内站外链接。四种无视频或格式不可用输出用离线替身复验，通过本机 yt-dlp 模拟验证纯音频拒绝。
- **本次接入只逐文件应用，不运行整套 `tools/sync-release-sources.mjs`。** 2026-11-29 在隔离副本实跑，它还会改动 API Worker 4 个、主站 3 个无关文件，其中 `agent/tasks/actions.mjs` 会丢掉线上生图完成处理（来源仓这部分落后）。主站 dry-run 另需本机被 Git 忽略的 `public/worldandcity/geo/`。
- 接入需要主站三个网页文件、API Worker `G:/selftool/informationManage/api-worker` 内置的 `agent/tasks/workspace.mjs`、任务种子和本机安装版；清单、遗留与本次精简见[自审报告（三）](reviews/X_CLOUD_DOWNLOAD_SELF_REVIEW_2026-11-29_3.md)。历次复审记录在 `reviews/X_CLOUD_DOWNLOAD_*`。主站接入、云端种子和 Windows 正式安装待确认。

本地文章归档新增 `article.html` 阅读版。正文内图片按原顺序显示，视频引用本地文件，`article.md` 保留文字和索引。管理与提醒优先打开阅读版。65 项专项测试与隔离 Electron 图文阅读检查通过。 [HTML 归档复核](reviews/X_ARTICLE_HTML_REVIEW_2026-11-29.md)

成品卡可「复制地址」，文章复制 `article.md` 的绝对路径，视频按段顺序复制现存文件路径，每行一条。40 项专项和隔离 Electron 点击巡检通过。 [地址复制复核](reviews/X_ARTICLE_HTML_REVIEW_2026-11-29.md#成品地址复制)

2026-11-29 15:49 JST，HTML 阅读版与复制地址已安装到 Windows 正式版。正式基线候选通过隔离验证，安装后新实例及 8 个文件摘要已回读。花园登记待确认，真实 X 样本和旧文章重抓待实机验收。 [正式版回执](../RELEASE_REVIEW.md#2026-11-29-绯月文章-html-阅读版与复制地址)

## X 视频与长文归档（2026-11-28 JST · 开发时记录）

按[需求](X_VIDEO_DOWNLOAD_REQUIREMENTS.md)与[设计](X_VIDEO_DOWNLOAD_DESIGN.md)开发。核心 `desktop/x-video.mjs`（纯 Node，桌面界面与云端任务共用 `enqueue()`）与 `desktop/x-article.mjs`（Electron 隐藏窗 + 独立临时会话，复用加密 Cookie），宿主与双窗 `desktop/x-video*`，提醒卡片在本地复盘，Chrome 插件在 `G:/selftool/extratools/x-cookie-helper/`。注意点：

- yt-dlp 单文件版强制结束后会遗留解包目录，子进程的 `TEMP`/`TMP` 指到任务目录内一并清理。
- 同一任务的旧进程未退出前不重启；引擎更新要等全部在途下载/抓取任务结束；视频最多 3 路并行，文章最多 1 路（共用 3 槽）。
- 续传时 yt-dlp 会为已完成的段重新打印完成行，收尾以这些行为准。
- 文章支持纯图文不依赖 `yt-dlp`，长文归档默认需已导入 X 登录 Cookie；内嵌视频复用底层 `yt-dlp` 直落文章目录（不触发当日引擎检查），不生成重复视频条目，整体受 3 分钟超时覆盖；更新重抓旧目录完整移入 `archive/` 不删除。
- 根目录维护便携 `catalog.json`（损坏保留原文件并提示，仅安全读取后写入），搬迁目录改 `.local-tools.json` `xDownloadRoot` 后需重启绯月生效（换根过滤旧根条目、缺视频缩略图懒生成）；文章目录支持手工改名及移入/移出 `archive/` 自动同步（视频移出 `archive/` 不自动恢复）。
- 部署时正式安装目录的 `.local-tools.json` 需要补 `ytDlp`。

验证与自审见 `docs/reviews/` 下 `X_VIDEO_*` 报告。

## 陪我学习：列表版面、翻页与续练归属（2026-11-27 JST · 已部署并登记，待用户确认）

按正式版反馈：语言页按场景一行一个，所有列表每页 10 条并常驻页码，续练只在题库页。规则见[学习设计](STUDY_DESIGN.md#列表版面翻页与续练归属2026-11-27-jst)，验证见[复核报告](reviews/STUDY_LIST_LAYOUT_REVIEW_2026-11-27.md)。仅桌面改动，不涉及网关。

## 陪我学习合并发布回执（2026-11-27 JST）

网关 `6c3be04f`、绯月提交 `030c070` 已部署并登记花园（批次 `feiyue-study-parity-20261127`），回执见项目根目录 `RELEASE_REVIEW.md`。以下三节的开发时注意事项中，「需另做发布审核」「未部署」为当时状态。

发布经验：`subscriptions-api` 必须以线上版本对应的提交为基线。11-24 从冻结目录部署后只补提交了单个文件，导致 11-25 发布丢失学习改动；同日已整理 `G:/selftool/informationManage`：本机与远端 `main` 为 `dbc3f00`，`src/` 与线上一致；此后从与 `origin/main` 一致的干净提交部署，改动全部提交回 `main`。语言资料只读源码留在分支 `codex/study-completion-20261123`。

## 陪我学习：笔记、考后复盘、评论与知识库链接（2026-11-27 JST · 已部署，待用户确认）

按「和网页端对齐」补上考试解题笔记、考后复盘和题目评论，并挂网页知识库主链接。规则见[学习设计](STUDY_DESIGN.md#笔记考后复盘评论与知识库链接2026-11-27-jst)，验证见[复核报告](reviews/STUDY_WEB_PARITY_REVIEW_2026-11-27.md)。

注意：依赖 `subscriptions-api` 的放行改动（`G:/selftool/informationManage/api-worker`，未部署），发布时先网关后桌面。

## 陪我学习：返回导航、默认铺满与界面美化（2026-11-27 JST · 已部署，待用户确认）

补齐返回按钮与功能归属，页签常驻，学习窗口默认最大化并重做版式。规则见[学习设计](STUDY_DESIGN.md#返回导航默认铺满与界面2026-11-27-jst)，验证见[复核报告](reviews/STUDY_NAV_UI_REVIEW_2026-11-27.md)。

注意：同日「语言对练精简」的发布审核固定在 `docs/releases/study-trim-20261127/files/` 快照，不含本次改动。本次改动与它改的是同一批文件，需在该快照之上另做候选与发布审核；含主进程改动，安装后要重启绯月。

## 语言对练精简：去掉线上取材与中途续练（2026-11-27 JST · 已部署，待用户确认）

按用户「按建议精简」：语言页去掉线上取材（含中继与连接白名单代码），语言场次离开即结束，题库不变。规则见[学习设计](STUDY_DESIGN.md#语言对练精简2026-11-27-jst)。

注意：安装后第一次打开学习面板，原有未完成的语言场次会被结束，没有作答的会删除，不可恢复。

## 语言对练音色、自动朗读与对话生成（2026-11-27 JST · 已部署并登记，界面与听感待用户确认）

核查发现陪我学习原先没有任何朗读，音色写死为 `G:/voicesample/新建文件夹`。现改为音色库加 `voices.json`；对练里 A 台词自动朗读、可重放和选音色，发音服务打开学习窗口即加载并保留到关窗；新增「生成对话」，按 AGY CLI → 半岛 → Gemini → DeepSeek 兜底。设计见[学习设计](STUDY_DESIGN.md#音色朗读与对话生成2026-11-27-jst)，验证见[复核报告](reviews/STUDY_VOICE_GENERATE_REVIEW_2026-11-27.md)。

注意：

- 11:38 JST 安装 15 个文件并受控重启（PID 20092），11:44 JST 花园登记完成，见[发布审核](../RELEASE_REVIEW.md)。用户确认安装版效果后可删除 `新建文件夹`。
- 安装用脚本含中文时须存为带 BOM 的 UTF-8，否则 Windows PowerShell 5.1 会吞掉注释后的换行。
- 学习面板开着时发音服务常驻，实测约占 2.3 GB 显存；这期间本机模型可能降档，专聊可能提示显存不足。
- 打开窗口约 18 秒后发音服务就绪：此后进对练首句约 2 秒；打开后立即进对练仍要约 18 秒。之后每句约 1 秒。
- 只做题库时也会加载并占用显存。
- `voices.json` 与音色目录在仓库和安装目录之外。

## 专聊改走 AGY 后启动失败的修复与菜单「本地生图」（2026-11-26 JST · 已部署）

约 22:56 JST 随 6 文件安装生效，同时菜单「动画生成器」增加「本地生图」（打开 `#local`）。安装版 22:57 自动专聊已发出邀请；朗读、回应和菜单点击待用户确认，见[发布审核](../RELEASE_REVIEW.md)。

11-25 专聊模型改走 AGY CLI 后，`private-chat.mjs` 启动检查仍要求本机 CPU 后端，专聊必定失败。现在只检查模型 `state==='ready'`（本机 4B 仍在 `createPrivateModel` 里指定 CPU）。同时给 `createAgyCliModel` 加 `ownsStandby`：备用进程全应用共用一个，专聊的临时模型关闭时不再停掉它。注意：换模型后端时，要按新后端的 `snapshot()` 形态测一遍调用方。回归见 `agent/tests/private-chat-agy.test.mjs`；自审见[审核报告](reviews/PRIVATE_CHAT_AGY_FIX_SELF_REVIEW_2026-11-26.md)。

## 云端登记提醒（2026-11-26 JST · 界面已选定，未开发）

云端专用页面登记，可选生成事项提醒、鱼与熊掌、随手记（以 `link_id` 关联）；绯月领取即完成任务，本地保留 48 小时反馈窗口。详见[需求](CLOUD_REMINDER_REQUIREMENTS.md)、[需求审核](reviews/CLOUD_REMINDER_REQUIREMENTS_REVIEW_2026-11-26.md)与[自审报告](reviews/CLOUD_REMINDER_SELF_REVIEW_2026-11-26.md)。注意：事项提醒可能被用户提前手动结束，收尾只处理未完成项；失败即结束、不自动重试，保持最简。

接手先读[交接文档](CLOUD_REMINDER_HANDOFF.md)。见[详细设计](CLOUD_REMINDER_DESIGN.md)与[设计审核](reviews/CLOUD_REMINDER_DESIGN_REVIEW_2026-11-26.md)。开发前置：`web/chains.js`、`web/chains.css`、`agent/host/subscriptions.mjs` 落后于线上副本，对齐前不要运行 `tools/sync-release-sources.mjs`。

## 本机借用接口 /v1/borrow（2026-11-25 JST · 开发完成，未部署）

本机 REST 升到 v8，新增 `POST /v1/borrow` 与 `GET /v1/borrow/:id`，让动画生成器等本机程序借用绯月的 AI、ComfyUI 与已登记 CLI，密钥和模型留在绯月。`desktop/borrow.mjs` 校验输入、同编号只执行一次、借用任务之间逐个执行，结果只留内存（最近 30 个）。三个通道：`ai` 调 `requestGeminiImage`（新增可选 `aspectRatio`，写入 `generationConfig.imageConfig`）；`comfy` 调 `image-tasks.mjs` 新增的 `localUpscale`（沿用图像 skill 的 upscale 工作流，ComfyUI 未运行时由 `comfy_job.py` 自动拉起）；`cli` 只允许登记的只读 `python-version`。借用与生图同属并行工作，不占正式名额。该路由请求体上限 30MB，其余路由仍为 8KB。说明与手册见 [LOCAL_GARDEN_API.md](LOCAL_GARDEN_API.md#v8本机借用接口2026-11-25-jst开发版)。

## 菜单「动画生成器」入口（2026-11-25 JST · 开发完成，未部署）

右键与托盘菜单新增「动画生成器 ▸ 切图校准 / Gemini 生图 / GIF」，位于「任务」之后。点击时 `desktop/animation-maker.mjs` 先查 `http://127.0.0.1:8766/api/status`；服务未运行则以独立非沙盒进程 `node G:/selftool/webmcreator/server.mjs` 拉起（detached、清除 `ELECTRON_RUN_AS_NODE`，不随绯月退出），最多等 5 秒，再用系统浏览器打开对应页签。连点只启动一次；目录缺失或超时用消息框说明。目录与地址可用 `FEIYUE_WEBMCREATOR_DIR`、`FEIYUE_WEBMCREATOR_URL` 覆盖。长时间处理全在该服务进程中，不占绯月进程。项目本体与需求见 `G:/selftool/webmcreator`。

验证：`node --test agent/tests/animation-maker.test.mjs`（3 项）；`node tools/build-desktop.mjs` 后 `node tools/test-desktop-shell.mjs` 通过（含新菜单标签断言）；隔离 Electron `tools/test-menu-popup-electron.mjs` 通过（自绘菜单浅深色、展开与点击）；真实拉起：在空闲端口用实际 `spawn` 启动服务、两次打开只启动一次、启动器退出后服务仍在运行。借用接口见下一节。正式安装版未更新。

## 安装版与 main 对齐（2026-11-25 JST · 已安装并登记）

整树比对后以 `main` 为准补齐安装版；`main` 之前去掉的语音模型备用路径已恢复，安装版独有的文档归档到 `docs/archive/installed-docs-20261125/`。积压补记经用户确认随本次启用。18:22 重启生效，花园版本 34.7。以后发布从已推送的 `main` 取文件，装完做一次整树比对。见[发布前审核](reviews/ALIGN_MAIN_RELEASE_REVIEW_2026-11-25.md)。

## 全屏截图遮罩不触发闪现避让（2026-11-25 JST · 已部署，线上效果待用户确认）

- **问题与改动**：Windows 系统截图（`Win+Shift+S`）弹出的全屏遮罩原会被 `fullscreenDisplays()` 误判为全屏应用，导致绯月瞬间避让闪现。现于 `desktop/watch-windows.ps1` 增加 `overlay` 字段，通过 `OpenProcess(QueryLimitedInfo)` + `QueryFullProcessImageName`（单次枚举内缓存 PID）识别 `ScreenClippingHost` 及带 `TopMost`/`ToolWindow` 样式的 `SnippingTool` 遮罩，置 `overlay=true`、`eligible=false`；`desktop/movement.mjs` 的 `fullscreenDisplays()` 跳过 `window.overlay` 窗口，使纯截屏遮罩不触发避让，而遮罩后方确有真实全屏应用时继续避让。
- **验证与部署**：`movement.mjs` 语法校验、4 组全屏遮罩边界断言、`tools/test-walk.mjs`、`watch-windows.ps1` 实机编译运行及 C# `IsScreenshotOverlay` 6 项反射断言全部通过。已于 2026-11-25 14:23 JST 完成正式版 2 文件原子替换（备份至 `output/install-backup-screenshot-overlay-20261125/`），14:25 JST 受控重启（PID `28832`，后续运行实例 PID `38852`）；花园批次 `feiyue-screenshot-overlay-20261125` 于 15:39 JST 完成（版本 `34.2 → 34.3`，修订 `184 → 186`，部署 #113 / 明细 #197 / Bug #33 `open`）。真机 `Win+Shift+S` 效果待用户确认；发布回执见 [RELEASE_REVIEW.md](../RELEASE_REVIEW.md)。

## 清单生成即结束对话（2026-11-25 JST · 已随综合发布安装并登记）

2026-11-25 补记：本项于 17:42 JST 随 WSL2 AGY 综合发布安装，登记在批次 `feiyue-wsl-agy-combined-20261125`（版本 34.4 → 34.5），不再单独安装。线上效果待用户确认，见[发布审核](../RELEASE_REVIEW.md)。

问题：12:20 版只结束「待确认」线，普通聊天里生成后只留言，用户看到对话仍停着。改动：`conversation-threads.notice` 带收尾语即结束任何打开的线；`conversation-transcription` 生成完成或整张放弃一律视为了结，去掉“同线另有卡”的查询和提醒卡的 `origin` 摘要字段，缺项留言改为另开对话补登记。失败、停止、未完成和登记前缺项仍保持打开。无 SQLite 结构迁移。

验证（清掉云端密钥并让 AGY 视为未安装）：基线 `ff4ff2a` 全量 585 项，574 通过、3 跳过、8 失败；改动版全量 584 项，572 通过、3 跳过、9 失败，多出的 1 项是仍按旧返回值写的断言，修正后对话线、整理提示、直连与收尾测试 38 项通过。界面代码未改，未跑 Electron 巡检；未用真实模型和真实资料实测。

## 直连只走本机与旧思索分支清理（2026-11-25 JST · 已安装并登记）

问题：AGY CLI 成为本机后端后，直连内容会离开本机。现行界面的直连发言走对话线，按代码被当作普通任务发给半岛；非对话线路径、知识核对和旧批次整理发给 AGY；同一条线之后的普通发言还会带上直连原话作历史。上一次核查只指出了 AGY 一路。

改动：直连的回复、预热、知识核对、情绪评价和含直连发言的转录批次改用本机 4B；直连记录在其他模型请求的取材处跳过；质问与追问线拒绝直连。同时删除正式运行走不到的 `think` 分支和重启前的模型调用，总控正文不再拼进模型指令，总控与技能说明改成现行分流（总控版本 3.4）。规则见[设计](DESIGN.md#直连只走本机2026-11-25-jst)。

验证（清掉云端密钥并让 AGY 视为未安装）：全量 584 项，573 通过、3 跳过、8 失败；改动前的提交同条件下 579 项，失败的是同样 8 项。Python 技能测试两边同为 1 失败、2 错误。新增 `agent/tests/direct-local.test.mjs` 5 项，其中对话线用例在去掉历史过滤后会失败。收紧直连历史长度后复跑相关 47 项全部通过。桌面构建与桌面壳检查通过。隔离 Electron 用真实 Qwen3.5 4B（Vulkan）完成直连预热、直答和带长历史的对话线回复，云端后端替身未被调用。

注意：

- 提交 `016bfd1` 起云端请求经独立线程发出，测试里替换 `globalThis.fetch` 的桩不再生效。带真实密钥跑全量测试会发出真实请求；本次第一轮基线就在带密钥的环境里跑过。离线对比里的部分失败与此有关，尚未修。
- 之前生成并保存的对话线摘要可能含直连内容；由直连情绪评价得出的档位和欲求短句仍参与之后的提示。
- 截图、附件、私密知识、专聊和判断复核仍交给 AGY。
- 发布验证时，真实 4B 在 12 轮直连里有 7 轮自行结束对话线，已改为直连只由用户结束。
- 本分支基于 `60954e0`，开发目录里其他未提交改动（多图识图等）与 `screen-question-host.mjs`、`ai-gateway.mjs` 和三份文档有重叠文件，合入时需要逐段核对。2026-11-25 12:41 已安装正式版，14:25 起生效；未做真实界面操作。

## 截图、附件与此刻所想识图改走本机 AGY CLI（2026-11-25 JST · 开发完成，未部署）

- **现状**：新增公用识图模块 `desktop/vision-client.mjs`（整合 `captureCursorDisplay`、`captureAllDisplays`、`encodeImage`、`createAgyVision` 与共享提示词/JSON 解析校验）。桌面端截图问答、多张附件图片问答（最多 16 张）与「此刻所想」看屏观察经 `ai-gateway.mjs` 的 `createVision()` 优先走本机 AGY CLI（临时写图至 `%TEMP%/feiyue-agy` 并在 `finally` 清理，未安装 AGY 时按需回退 Gemini 云端视觉）。多显示器截图将鼠标所在屏排在首位；「此刻所想」看屏改为单次结构化提问（`observeExpression`），一次性提取 `seen`、`action`、`record`、`text`、`focus`、`box` 与 `drawing`，不再使用本地 `colourBounds` 启发式或多次串联调用。
- **验证**：`scene-curiosity.test.mjs`、`ai-gateway-guard.test.mjs`、`agy-cli.test.mjs`、`agy-standby.test.mjs`、`desktop-screen-question.test.mjs` 全部通过（34/34），`cloud-lane.test.mjs` 视觉用例（2/2）通过，`test-desktop-shell.mjs` 与 `build-desktop.mjs` 通过。受当前代理终端的 Windows 桌面会话隔离限制，实机抓屏（`desktopCapturer` 报 `DISPLAY_NOT_FOUND`）与「此刻所想」实景 `box` 框选效果待正常 Windows 桌面实测，未更新 Windows 正式安装。

## 清单确认后绯月留言并收尾（2026-11-25 JST · 已部署，线上效果待用户确认）

问题：确认登记清单后结果不写回对话，用户补一句“我已经确认生成了”又被整理成一张新卡。改动：`conversation-transcription` 在确认、放弃、提交结束或受阻时通过 `onThreadSettled` 给出留言，`conversation-threads.notice` 写进原对话线（已结束的线也留言）。全部了结时结束「待确认」线并由 `personality-nags.threadResolved` 以“回合结束”结掉原质问、清掉续问；普通聊天线只留言。同线另有待确认或整理中的卡、有未回复或未整理的发言、有缺信息而没生成的项目、停止或未完成时保持打开。引用原话生成的提醒卡现在记录来源线。任务管理清单里有缺项时，「全部生成」「生成已选」先在原位提示会作废几项，可返回补充或仍然生成。无 SQLite 结构迁移。

验证：新增 `agent/tests/thread-confirm-settle.test.mjs` 8 项通过，转录与质问相关用例通过；在“已提交版本 + 本次改动”的隔离副本中，转录清单 Electron 模拟巡检、标题栏巡检及缺项提示的浅深色检查通过。`conversation-threads` 的“已经排队的当前对话提权”和 `screen-question-host` 的“云端任务和服务器任务”两项在已提交版本上同样失败，本次未处理。未用真实模型和真实资料实测。已于 2026-11-25 12:20 JST 更新 Windows 正式安装（新进程 PID 25720），花园批次 `feiyue-confirm-settle-20261125` 完成，版本 34.1 → 34.2、修订 182 → 184；发布回执见 [RELEASE_REVIEW](../RELEASE_REVIEW.md)。

## 新闻周 / 日热点版面与归并修正（2026-11-25 JST）

- **现状**：设计与视觉已确认，整合说明和可以双击打开的原型都在 [news-hot/README.md](news-hot/README.md)。已实现的只有归并修正：按标题相似度合并同题报道，汇总稿不当标题，并加了一次性重并（迁移 5），代码在 `desktop/news-history.mjs`，已补测试。左周右日版面、话题表和 AGY 话题文案尚未开发。所有改动未提交、未部署。
- **注意**：
  - 正式安装版目前只执行过迁移 1–3，装新版时会依次执行迁移 4 和 5；
  - news-briefing 测试跑完后进程不会自己退出，需要用 `timeout` 结束，这是原有问题；
  - 原型的 `styles/` 是 11-25 的样式副本，开发时以 `desktop/` 为准。

## 手记收尾细化进度与悬念初筛加速（2026-11-25 JST）

问题：闲时写日记在进入「整理手记收尾」阶段时，头顶气泡缺少 `done/total` 进度字段，前端进度条退化为无确定终点来回滑动的流动条；同时在核对往期悬念（`followThreads`）时，对未解悬念与后续事实无差别按时间倒序调用大模型，若首项不相关直接退出且白耗一次推理，多条累加导致收尾缓慢。

优化实现：
1. **细化收尾进度**：在 `flush`（草稿同步）、`followThreads`（悬念核对）和归档入册阶段补充确定的 `done/total` 计数，气泡明确显示 `同步手记草稿 · X/Y`、`核对悬念 · X/Y`、`手记归档入册 · 1/1`，恢复确定性百分比进度条。
2. **悬念初筛与优先排序**：为未解悬念提取 2-gram 及实质字符关键词，对后续事实内容与标签计算匹配分并降序排列，优先送审最相关事实；当悬念含具体实体且所有事实得分为 0 时，自动跳过无效的大模型推理（通用简短问句保留 1 次兜底）。
3. **验证与回归**：新增测试 `手记收尾阶段汇报细化进度数字，悬念初筛优先核对相关事实并跳过无关项`，验证了事实粗筛不调用无关项、最高相关项优先成文闭环、以及收尾各阶段进度数字完整；全量 30 项 `personality-memory.test.mjs` 测试通过。

## 后台整理完成后对话里可见，补行动评价走批处理会话（2026-11-25 JST）

问题：对话里说“登记下晚饭”，后台转录其实 9 秒内已生成 2 项草稿（状态 ready），但对话页仍显示“等你回”、待确认为 0，用户看不到任何完成迹象。改动：转录作业完成时通过 `onThreadReady` 在对话里追加一条绯月提示“已整理出 N 项待确认”，不要求回复，带作业编号（`conversation-threads.notice`），对话页已有的“查看待确认卡”按钮据此直达任务管理里的卡片，卡片标签在有结果时显示“待核对”而不是“等你回”；提示先于系统通知写入，通知没弹出也看得到。

补行动评价、来源补评（`diary-writing` 的 `reviewAction`、`reviewSource`）连着来：全部留在本机后端，不在云端和本机之间切换，也不每条新开 AGY 进程，而是进同一个批处理会话（40 轮、空闲 5 分钟回收，不占用面对面对话会话），每条前面加提示“忽略上方所有内容，只处理下面这一条”，单次完成并校验字段，失败时退回冷启动。旧的 4B/2B 双 worker 补评用例 6 个已删除。全量 561 项测试通过。已于 2026-11-25 00:22 JST 完成 Windows 正式版原子替换部署（PID 14624），并于 00:52 JST 完成花园登记（批次 `feiyue-thread-ready-20261125`，版本 33.7 → 33.8，修订 173 → 176）。

## 提示词与投入数据系统对齐（2026-11-24 JST）

对话：问答气泡的输入新增 `最近对话`（同窗口内至多 4 轮、按时间顺序，每轮用户 180 字、绯月 220 字内；其他文种只带上一轮），替换原来的单个 `上一轮`；指令里逐项说明输入字段（用户请求、东京日期、最近对话、本地记忆、情绪、资料、上轮反馈）。对话线回复的指令同样说明起因、来源、欲求、目的、较早历史、之前发言、最新发言。交互处理重试时若带 `上轮反馈`，自动在指令里说明其含义。去掉小模型时代的失效参数（`needsReview`、`onReviewRejection`、`redraft`、`allowCloudReview`、`cloudReviewContext`）和 480 字的 Schema 长度限制。

转写：organize、classify 两步不再带 `history`，提示词里“history 只作参考”一并删除。判断、复核类：`reviewThread` 去掉“我和丈夫”的人称，记忆修订复核阶段改用不带人设的 `reviewRules`，图片挑选两处内联提示去掉“你是绯月”。新闻标题提示补上 `previousTitle` 说明。技能版本：diary-writing 2.2、memory-refinement 1.8，news-editorial 随之递增。新增守卫测试 prompt-rules：判断类不含人格词、转写提示不引用历史、标题提示列出输入字段。

真实接口试跑：带两轮历史后问“那哪个更适合带妈妈去？”“它们离得远吗？”，模型都能解开“它们”指代并接上话题。其余云端阶段（情绪、念叨、记忆修订起草、登记等）的输入字段已核对为与提示词一致，未再改写。

## AGY 对话会话保留进程（2026-11-24 JST）

绯月的面对面对话（`analyze` 的 auto、direct 和 speech）改走 [createAgyConversation](../desktop/agy-cli-client.mjs)：同一个 stream-json 进程跨多轮保留，第一轮带人设，之后只发新的一句，AGY 自己记着前文；会话刚建立时才补上一轮对话。空闲 20 分钟或满 30 轮回收，进程中途退出则下一轮换新进程，会话不可用或输出不合格时退回一次性调用。任务类调用（`memory`、`work`）和专聊仍用预热后用完即弃的备用进程，互不相关的任务不共享上下文。真实实测：首轮约 8.3 秒（含进程初始化），之后每轮约 2.7 至 3.2 秒，第三轮能说出第一轮才提到的名字。新增会话测试覆盖同进程多轮、direct 与 auto 共用会话、任务不进会话、进程被杀和轮数上限后换新进程。

## 本机后端切换为 AGY CLI 并加待命进程（2026-11-24 JST）

[createLocalAi](../desktop/ai-gateway.mjs) 在已安装 AGY CLI 时用它作为本机后端（判断、复核、私密任务和专聊），未安装才装配本地 4B；`createPrivateModel` 同理。实测 `agy -p` 每次冷启动，整次约 12 秒，其中模型本身 3 到 5 秒，不是随时待命。[agy-cli-client.mjs](../desktop/agy-cli-client.mjs) 现在预热一个 stream-json 备用进程，每次调用用掉一个并立刻预热下一个（同一进程的多轮会共享上下文，所以只用一轮、用完即弃）；备用进程不可用或结果不符合 Schema 时回到冷启动的 `--json-schema`。真实实测预热后单次约 4.1 至 4.5 秒，首次约 9 秒（等待备用进程完成约 4.5 秒的初始化）。AGY 在空目录 `%TEMP%/feiyue-agy` 运行，避免代理工具触到项目文件；适配器的 `memory` 失败时改为抛错，与 4B 一致。

AGY 是 Google 云端的 Gemini 代理，不是本机推理：原先“私密任务留本机”的内容现在也会离开本机。每次调用首轮约 1.2 万输入 token（代理工具清单）。守卫测试把 agy 两个文件纳入模型层。全量 557 项，554 通过、3 跳过；桌面构建与桌面壳检查通过。尚未上线。

## 云端提示词改写第一轮（2026-11-24 JST）

原则：云端任务只调用一次，原来由后续复审承担的核对要求并入生成提示词，业务硬约束（事实、归属、字段名、状态）不变；判断、复核类提示词留本机，不动。本轮：`personal-conversation`（2.6）删除已无人使用的 `review`、`rewrite`，把复审要点并入 `draft`、`response`、`reply`；`diary-writing`（2.1）`narrate` 并入 `qualityReview` 的核对要求；`news-editorial` 的 `title` 并入标题复核标准。`conversation-transcription` 在技能策略 `localOnly` 下改为一律本机，避免整段对话被云端调用带走。

实测发现半岛的 `json_object` 并不总是强制 JSON，普通对话偶尔直接返回正文。`askBandaoJson` 现在在用户消息末尾再提醒一次，仍不合格就带原因重试一次，仍失败抛 `DEEPSEEK_RESULT_INVALID`。真实接口试跑对话 12/12 成功、手记叙述字段完整。其余云端提示词（情绪、念叨、记忆修订、专题、登记等）尚未逐条改写。

## 本机 AI 装配收进 ai-gateway（2026-11-24 JST）

[ai-gateway.mjs](../desktop/ai-gateway.mjs) 新增 `createLocalAi`（装配本机 4B 与任务队列，返回业务模块使用的 `localModel`：`memory`、`work`、`analyze`）和 `createPrivateModel`（专聊独占的 4B CPU），并导出 `desktopModelPath`、`readGpuLoad`。[shell.mjs](../desktop/shell.mjs) 不再直接构造任何本机模型。新增守卫测试 [ai-gateway-guard.test.mjs](../agent/tests/ai-gateway-guard.test.mjs)：除模型层自身外，业务模块不得 import 模型层；AI 端点与密钥变量名只允许出现在 ai-gateway。`ai-gateway` 与 `ai-workflow-model` 互相引用，只在函数体内使用对方导出，两种导入顺序的测试均通过。

业务模块对本机模型的调用点（约 40 处）仍通过注入的 `localModel` 完成，没有再包一层；外部注入的备用模型（AGY）经 `createLocalAi({base})` 进入同一套队列。全量 552 项，549 通过、3 跳过、0 失败；桌面构建与桌面壳检查通过。尚未安装上线，提示词待统一改写。

## 出站 AI 调用合并为 ai-gateway（2026-11-24 JST）

[ai-gateway.mjs](../desktop/ai-gateway.mjs) 现在是绯月所有出站 AI 调用的唯一模块：通用云端客户端（鉴权、超时、取消、脱敏、任务日志审计）、半岛文字与 `askBandaoJson`、Gemini 文字、`cloudVision` 视觉、`requestGeminiImage` 生图，以及路由策略 `routesToCloud`（判断、复核、私密、短评留本机 4B，其余云端）。原 bandao-client、gemini-client、cloud-client、cloud-text、gemini-image、local-vision 已删除，所有调用方改从这里导入。`ai-workflow-model` 与交互处理共用同一条路由判断；本机 `analyze` 里已无人调用的 `serverTask`、`image-plan` 分支和回复纠正标记一并删除。

本机 4B 的 `memory`、`work`、`analyze` 调用点仍在各业务文件里，尚未收进该模块。全量 548 项，545 通过、3 跳过、0 失败，桌面构建和桌面壳检查通过。提示词尚未改写，等用户的稿子。

## 桌宠置顶与首次打开对话框（2026-11-24 JST）

置顶：原来只在 `show()` 时设置一次 `setAlwaysOnTop`。Windows 的置顶窗口按最近一次抬升排序，桌宠不可聚焦、从不被激活，别的置顶程序一抬升就盖住它，之后没有任何重新抬升。现在显示期间每秒 `moveTop()`（不抢焦点，隐藏时停止，菜单打开时不抬），并顺带抬起可见的问答气泡。

首次打开：重启后第一次点开时，透明无边框面板在首帧绘制前就被 `show()`，Windows 上可能没有画出内容，要第二次 show 才出现。`showPanel` 现在抬顶；首帧未完成的面板在 `ready-to-show` 后和 400ms 后各补一次显示、抬顶并 `invalidate()` 强制重绘；期间被主动隐藏则不补。此原因为根据代码和现象推断，未在真机重启场景复现，需要你重启后实测。

全量 548 项，545 通过、3 跳过；桌面构建与桌面壳检查通过。

## 交互处理、服务器任务与生图改走云端（2026-11-24 JST）

[交互处理](../desktop/interaction-work.mjs) 不再起草后复审、升级修订和双候补：文字单次交给半岛（`askBandaoJson`，[cloud-text.mjs](../desktop/cloud-text.mjs)），图片识读单次交给 Gemini 视觉；私密资料（`localOnly`）或未配置半岛时本机 4B 单次；半岛失败才退回服务器候补。结果校验不过时带原因重来一次。本地 `analyze` 的 auto/direct 删除了回复自审和重写循环，只出一稿。服务器任务参数生成不再走本机分档，改经交互处理（半岛）。

生图（[image-tasks.mjs](../desktop/image-tasks.mjs)、[gemini-image.mjs](../desktop/gemini-image.mjs)）默认走 Gemini `gemini-3.1-flash-image`（原生 generateContent，兼容层不支持）。每个任务最多试 2 次，每次失败写入回执 `geminiFailures`、任务日志和任务列表文字；2 次都失败再交给本地 ComfyUI（沿用原 `image_chain.py`），最终回执注明原因。高清放大和环球之旅、Gemini 未配置时直接走本地。图像编排（选操作）改为半岛，本机 `image-plan`、`serverTask` 提示分支已不再被调用。

实测：半岛 interactionWork 3.8 秒，Gemini 生图 12.6 秒（1408×768 JPEG）。全量 545 项，542 通过、3 跳过、0 失败，桌面构建通过。旧的双候补、复审、升级修订测试按新设计删除或改写。未做 Gemini 失败回退的真实联调（用桩验证）。

## 本机接入 AGY CLI 替代本地推理与菜单测试模块（2026-11-24 JST）

因本地 GPU 显存受限并处于云化改造阶段，已打通本地 Google Antigravity CLI（`agy`）作为本机推理后端替代方案：
- 新增 `desktop/agy-cli-client.mjs`：自动检测本机 `agy.exe`（优先检测 `%LOCALAPPDATA%\agy\bin\agy.exe`），通过 `--output-format json` 及 `--json-schema` 实现极速无损的结构化推理与结果解析。
- 新增 `desktop/agy-local-model.mjs`：实现符合 `createBalancedLocalModel` 的 `start`、`analyze`、`work`、`memory`、`snapshot` 接口，自动注入绯月妻子角色人设、意图判断（`chat` / `task` / `external` / `uncertain`）及结构化任务抽取。
- 在 `desktop/shell.mjs` 中接入：桌宠启动时若检测到本机已安装 `agy`，自动将其作为默认推理引擎，显存占用归零（`gpuLayers: 0, vramMiB: 0`），无需本地繁重 GGUF 装载；若未安装则自动平滑回退至原有本地模型。
- 右键菜单测试模块：在「设置与维护」中增加「测试 AGY CLI 推理（⚡）」，点击后执行完整的对话人设问答与结构化任务抽取管道测试，并通过月印标题栏弹窗展示 CLI 版本、执行路径、耗时（毫秒）、回复内容与解析出的 JSON 数据，同时记录到任务通信日志。
- 自动化测试与验证：新增 `agent/tests/agy-cli.test.mjs`，通过 `tools/test-desktop-shell.mjs` 验证菜单结构与桌面壳行为，构建 `tools/build-desktop.mjs` 通过。

## 本地仅 4B 与统一云端接口（2026-11-24 JST）

本地 Qwen 只用 Qwen3.5 4B，上下文 4K，显存够用走 GPU，否则 CPU；0.8B、2B、9B 及 Aggressive 档位不再装载，`models/` 里的旧文件未删除。公用云端客户端为 [cloud-client.mjs](../desktop/cloud-client.mjs)，半岛 `deepseek-v4.1-flash`（低档思考）在 [bandao-client.mjs](../desktop/bandao-client.mjs)，读用户变量 `bandao_api_key`；Gemini 官方兼容端点 `gemini-3.1-flash-lite`（思考强度 medium） 在 [gemini-client.mjs](../desktop/gemini-client.mjs)，读 `gemini_aoxing_API_KEY`。旧 `deepseek-client.mjs` 已删除，错误码仍用 `DEEPSEEK_` 前缀。截图问答改走 Gemini，不再启动本机视觉进程。

`createAiWorkflowModel.memory` 现按类型分流：判断、复核、短评和私密任务（`aiPrivate`）留本机 4B；其余单次走半岛，借用 assist 道与本机并行。`work`、`analyze`（对话、互动、服务器任务、图像规划）仍走本机，尚未改云端，提示词也尚未改写。服务器端和非 LLM 部分未动。全量 546 项，543 通过、3 跳过；桌面构建通过。未做真实半岛与 Gemini 请求，未测 `thinking` 之外的参数兼容，未安装正式版。[入口盘点](AI_INTERFACES_2026-11-24.md)

## DeepSeek 手记悬念上限（2026-11-23 JST）

DeepSeek 依原材料筛选未处理事项，按重要性降序输出至多 4 件，客户端复核数量，手记接口和念叨筛选支持第四件。常规本地逐条复审仍取原先的前三。以模拟回包和隔离数据库验证重复项、超量、顺序、保存及追加。开发版改动，尚未发布写入接口或安装桌面正式版。

## 本机短任务与无推理时限（2026-11-23 JST）

> **2026-11-25 更正**：本节关于「取消固定推理时限」的记录是 11-23 当时的状态。提交 `016bfd1` 起排队任务累计推理上限为 5 分钟，用户决定保留。现行规则见[设计](DESIGN.md#本机短任务与无推理时限2026-11-23-jst)；发布单原文用 `git show 016bfd1:RELEASE_REVIEW.md` 查看。本次只改文档，按代码静态阅读核对，未运行测试。

### 单轮自审

按用户指定执行一轮。对照本机短任务、直接使用已获准的 DeepSeek 路径、取消本机推理时限及保留取消续办的原始要求。

| 检查项 | 发现、修正和验证 |
| --- | --- |
| Bug、缺漏和边界 | 模型忽略取消信号时，迟到结果可能进入队列回执。队列交付前重新检查取消，关闭及重启用例验证从原检查点重新执行。 |
| 执行流程 | 核对单次本机推理、云端等待期间释放本机时隙、失败待续和重复入册保护。手记及询问池专项通过。 |
| 需求偏离 | 开发版取材漏识别直连归档标记，补齐独立问答和对话线的识别。新截图及附件问答保存仅限本机标记。 |
| 合规与最简设计 | 历史对话候选回查来源，当日归档按日复用。识别为限本机或找不到对话来源的候选留在本机。未增依赖或数据库列。 |
| 可优化项 | 同一处取消检查同时覆盖直接前台结果和持久化队列结果，沿用现有回执及续办状态。 |

相关专项 121 项通过，桌面构建及桌面壳检查通过。旧截图和附件归档若缺少来源标记，尚未用实机历史样本验证识别范围。真实 DeepSeek 成稿和原 24 条补评样本未回放。按单轮指令结束，发现已修正，连续达标 0 轮，未达到连续两轮的自审通过标准。未安装正式版。

### 第二次单轮自审

按用户指示再审一轮。只读核对 2026-11-19 至 23 JST 的 93 条独立归档元数据，其中 56 条旧记录经回执确认为普通文字问答，23 条旧记录无法按普通文字问答确认并留在本机，另识别出 13 条明确直连记录。未改写归档或发送真实材料。

| 检查项 | 发现、修正和验证 |
| --- | --- |
| Bug、缺漏和边界 | 旧独立归档没有本机标记时会被当作普通文字。改为以同日明确的文字问答回执确认来源，附件标题、冲突回执和无回执都留在本机。对话线缺任一来源时跳过该组归档候选。 |
| 执行流程 | 独立截图、附件和直连跳过自动转录。对话线新直连不加入自动整理，旧批次含直连时仅走本机拟稿。核对上轮发现在取消后迟到回包与重启续办，回归通过。 |
| 需求偏离 | 对照本机短任务、复杂手记外发边界和无固定推理时限。复用现有模型分流与时间行为，修正遗漏的自动外发入口。 |
| 合规与最简设计 | 新归档记录明确的本机标记，旧归档仅在手记读取时核对，不回写原数据。未增加依赖、配置或数据库字段。 |
| 可优化项 | 整日都已有明确标记时跳过旧日志读取。本次无新增调度机制。 |

相关专项 138 项通过，另复跑 4 项针对性用例，覆盖旧批次直连、截图、独立直连与旧来源识别。桌面构建及桌面壳检查通过。真实 DeepSeek 成稿及原 24 条补评样本仍待回放。本轮有新增问题并已修正，连续达标 0 轮，距通过还需两轮无新增、无遗留问题的完整自审。未安装正式版。

开发版首轮改造覆盖行动补评、手记成稿和本机推理时限。行动补评优先走 CPU 2B，一次生成短评，按原资料键保存脱敏原文。手记取材与补评分开，单条正文不超过 240 字时保留原文并只生成感受，复杂批次直接调用现有 DeepSeek 手记接口。等待云端时不占本机模型时隙，前台问答可以继续。旧的本机手记双 4B 成稿和二选一入口已移除。

普通本机推理及相关的前台、转录、修订、手记质问、新闻和陪练入口取消固定执行截止。仍可主动取消，退出时在途转录草稿回到待办，已发出的登记继续按原回执规则处理。模型启动防故障和网络超时保留。旧记录不作批量重置。

复核对照原始要求、短任务分流、回执和私有范围。发现本机重写短手记可擅自添加相对日期，因此正文直接保留原材料。发现 2B 偶尔复述原文或提示，增加确定性识别和中性短评回退。原有分片补评从原材料派发，已入库结果继续复用。没有数据库结构迁移。

真实 Qwen3.5 2B CPU 对三条合成补评和一条短手记完成四次单步推理，观测约 2.3–2.7 秒每步，短手记原文一致。复述回退、DeepSeek 等待时继续本机判断、限流待续、脱敏及重复入册保护经隔离替身复验。最终相关专项 82 项通过，桌面构建和桌面壳检查通过。全量回归 556 项中 545 项通过、3 项跳过，8 项 REST 用例因环回连接 `EACCES` 未通过。未发送真实 DeepSeek 请求，未回放原 24 条用户样本，未安装正式版。

## 大批量手记直连 DeepSeek（2026-11-23 JST）

开发版先用本机 4B 分词器判断待写整批是否超过三片。第四片出现时只提交完整的脱敏材料一次，跳过本机分片成文。桌面直连 `deepseek-flash` 并开启低档思考，在同一请求里要求清洗、第一人称转述、绯月成稿加短评以及交付前自审。校验最终正文与短评的 JSON，沿用手记草稿保存。应用未限制供应商上下文、输出 token 或成稿总字数。未配置密钥、限流或结果无效时保留待办。

专项 54 项、桌面构建和桌面壳检查均通过。阈值测试覆盖三片留本机、四片整批只调用一次、429 待续、无效或截断 JSON、凭据脱敏和防止重复保存。用 11 月 22 日的 114 条已留存材料，在真实 4B 分词进程中验证仅向本机模拟端提交整批一次，没有生成任何本地切片。真实接口和真实模型的成稿、自审质量尚未测；未发送材料到 DeepSeek，未安装正式版。用户环境已存在 `DEEPSEEK_API_KEY`，当前测试进程未继承；检测仅记录是否存在。

## 双 4B 固定 8K 手记整理（2026-11-23 JST）

普通手记和积压补记使用新的本机整理链。到期可处理一条，空批跳过成文。双路按 GPU 清洗、CPU 日记转述、GPU 绯月成稿与短评运行，每路固定 8,192 token。GPU 紧张时用单 CPU 4B，直接从清洗进成稿。按真实分词拆片，按原序汇总，超过篇长的正文用现有方式存为多篇。普通停止等当前任务收尾，退出可取消；失败未合并的原材料留待处理。详见 [需求](../REQUIREMENTS.md#手记整理的双-4b-与到点启动2026-11-23-jst) 和 [设计](DESIGN.md#手记整理的固定-8k-路线2026-11-23-jst)。

专项运行 `node --test agent/tests/diary-narration.test.mjs agent/tests/ai-workflow.test.mjs agent/tests/balanced-local-model.test.mjs agent/tests/diary.test.mjs` 通过 50 项，覆盖空批、单条、贪心分片、停止与退出、长成稿保存和回读。桌面构建及 `node tools/test-desktop-shell.mjs` 通过。隔离 Node 工作进程执行同一生产模型入口，真实 4B GPU/CPU 返回 5 次 8,192 token 上下文调用，确认双路 3 步和模拟显卡紧张后的单 CPU 2 步。长材料真实分词后为 2 片，拼回与原文相同。全量 Agent 测试有 8 项本机环回 HTTP 测试报 `EACCES`。隔离 Electron 本体启动异常，真实 GUI 未核验。本次未安装正式版、未操作正式资料库。

## 随机移动开关（2026-11-23 JST）

按[用户原始需求](../REQUIREMENTS.md#随机移动开关2026-11-23-jst)，在角色和托盘共用的「桌宠动作」菜单复用勾选控件，设置写入本机已有的 `pc-behavior-settings.json`。旧资料默认开启；取消勾选只中止自动走动，手动移动和特殊待机沿用各自的路径。再次开启从当前时点重新等待空闲。无数据库和依赖变更。

对照[桌宠界面指南](DESKTOP_UI_GUIDE.md)、[备忘录索引](TASK_TEMPLATE_PREVIEW.md)和全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`，复用现有菜单、设置写入和空闲计时，无新增窗口及定时器。索引中未找到独立的全局或桌宠设计备忘录。

桌面构建、`node tools/test-walk.mjs` 和 `node tools/test-desktop-shell.mjs` 已通过。隔离 Electron 通过角色与托盘开关状态一致性、原设置面板、标题栏与浅深色菜单截图检查。菜单复测等到界面渲染、设置落盘及展开完成后取证。开发复核覆盖旧资料、即时停步、重读设置、重新启用、手动移动及特殊待机，无待修正项。

2026-11-23 10:02 JST，Windows 正式版已安装并重启。按用户决定跳过花园登记和重复功能测试。[安装回执](releases/random-movement-6f73e8b80764/installed-entry.md)

## 按实际推理时间调度与原 24 条补评回放（2026-11-23 JST）

后续按用户指示只做一轮静态自审。本轮修正了单步与单项同时超时的裁决、整轮预算正常中断的快照分类，以及 2B 装载超时后的回退顺序。沿单项终止回执、快照写入和模型派发分支核对了修改；下列运行结果均早于这三项修正。本轮未追加测试或样本回放，连续无新问题轮数为 0。

随后用户要求继续自审，并沿用停止测试的指示。以下四轮均按 Bug 与边界、执行流程、原始需求、个人自用与最简实现、有效优化五项检查。依据为项目需求中的“本机 AI 集中处理的执行预算”和设计中的“本机 AI 单项与整轮执行时钟”。

| 轮次 | 发现、修正与静态核验 | 轮末仍待修正 | 连续达标 |
| --- | --- | --- | --- |
| 1 | 回查前次三处修正。发现暂停中新设的续查等待可能多加暂停前半段，空队列也可能把旧重查余量带入下一批。按倒计时实际创建时间顺延，清空时恢复默认重查间隔。核对启动预热、暂停中改设置及恢复路径。 | 无 | 0 |
| 2 | 核对首轮修正，发现提醒检查详情仍按旧截止时间倒数。沿用调度器暂停状态，经原读取接口传给详情页；暂停时停掉显示计时，恢复时按新截止时间显示。 | 无 | 0 |
| 3 | 核对计时起止、取消与丢弃、模型回退、排队优先级、页面重新加载时清除旧计时器及过期响应的处理。无新问题。 | 无 | 1 |
| 4 | 由原始需求反查分片累计、双路硬中断、暂停与恢复的通知及数据传递，复核变更范围和差异格式。无新问题。 | 无 | 2 |

本次静态自审通过，无遗留代码问题。此次修正仅经代码与差异核对，未新增运行测试、样本回放或界面验收。后文的实测数字均为此前记录。

后台单项累计 120 秒，整轮只计主力 4B Q4。30 分钟停止接新项目，60 分钟同时取消两个执行者。每次结束或受控中断时，将本次推理耗时和回执一并写入本机询问池。旧库自动增加计时列和索引，历史未计量步骤从升级后的首次执行开始累计。后台与正式任务执行期间冻结轮询，界面显示计时暂停。此前按十分钟墙钟取消整理的规则已撤销。分工、超时处理和轮询行为见[执行时钟设计](DESIGN.md#本机-ai-单项与整轮执行时钟2026-11-23-jst)。

隔离回放入口为 `tools/benchmark-pending-reviews.mjs` 的 `FEIYUE_BENCH_MODE=daily-original`，按 4 条一组领取，使用日常业务预算，正式资料只读。原 24 项中 4 个检查点已离开活动队列，按已有尝试快照补足，再验证全批密文 SHA-256 与前次一致。首次 24/24 结项，23 条有效评价、1 条空正文，第 13 项返工一次。实际经过 392.108 秒，GPU 4B 累计 368.262 秒，CPU 2B 累计 140.725 秒。0 条超时丢弃。见 `output/pending-24-execution-budget-first.json`。

第二次使用最终调度代码和逐项累计日志，仍为 24/24，23 条有效评价、1 条空正文，第 13 项返工一次。整批经过 203.130 秒。4B 的 49 步共 188.957 秒，2B 的 24 步共 136.472 秒。最长单步 8.973 秒，最长整项 19.791 秒。首次回放的最长单步为 38.649 秒，当时只记录了单步耗时；按各个四件小批分别取起草、审核、定稿及额外返工的耗时上界相加，首次最长整项的保守上界为 52.409 秒。两次均使用 Vulkan 4B（33 层）及 CPU 2B，未记录硬件退让或丢弃。两轮间外部占用未受控。详见 `output/pending-24-execution-budget.json`。

实际双模型冒烟验证了两路同时推理及旧检查点恢复。边界测试使用可控时钟和缩短的中断定时器，覆盖已领工作过软线后收尾、双路同时中断、超时晚回包、原材料跨分片及重启计时、手动扫描跳过已丢弃材料，以及轮询在执行者交接期间保持暂停。隔离的旧格式 SQLite 库可原位升级并继续原检查点。桌面构建、桌面壳和七面板 Electron 标题栏通过。正式版尚未安装本次调整。

最终运行 `node --test --test-concurrency=3 --test-reporter=spec 'agent/tests/*.test.mjs' tools/test-conversation-transcription.mjs`，535 项中 532 项通过、3 项跳过、0 项失败。

## 右键菜单默认收起（2026-11-23 JST）

用户希望常用功能留一级，其余默认折叠。开发版沿用桌宠界面指南的日常入口和现有单组展开行为，常态从 13 项减为 8 项。专聊、未读和待确认按状态另显。新位置见[菜单结构](DESKTOP_UI_GUIDE.md#2-菜单)。桌面构建、桌面壳、菜单路径问答、角色和托盘右键、浅深色菜单与面板截图、知识库和陪我学习首次打开、公共标题栏巡检通过。Windows 正式版待安装。

## 主动决策时限与八条补评续跑（2026-11-23 JST）

05:15 的正式复盘显示，手记开场核对成功后，主动提案在询问池默认 15 秒处超时。开发版在 `emotion-initiative.mjs` 给 `propose`、`decide` 分别传入已有的 60 秒装载加 120 秒推理预算及阶段名，沿用外层取消信号。隔离询问池用每步 16 秒的对照回包走完两步。合成素材经真实 Aggressive 9B CPU 推理，在每步注入 16 秒准备延迟后，提案 46.1 秒、决定 34.6 秒，本轮结束为 done。正式版尚未安装此修正。

对此前跟踪的 11 条补评只读回查，3 条已入库。其余 8 条中，7 条的 2B 草稿未通过审核，等待 9B 补写；1 条的 2B 审核输出截断，等待 9B 核对原草稿。当前规则为新装载该档时 GPU 利用率低于 65%，可用显存加本实例可释放的模型显存至少 6656 MiB。独立实例以原检查点逐条重试，8 次实际可用显存 6506～6513 MiB，利用率 11%～42%，均保留原步骤。历史失败快照未存当时的 GPU 读数。

再用同批正式检查点的隔离副本、模拟就绪 GPU 和模型回包，8/8 均以原步骤 ID、原阶段、原尝试号加一开始，7 条从补写进入核对，1 条直接核对；全部取得队列结果，2B 重做次数为零。05:27 正式库仍为 3 条已落库、8 条等待。运行目录为本子项目，检查命令为 `node --test agent/tests/emotion-initiative.test.mjs agent/tests/ai-workflow.test.mjs agent/tests/balanced-local-model.test.mjs agent/tests/personality-memory.test.mjs agent/tests/diary-audit.test.mjs agent/tests/autonomous-idle.test.mjs`，100/100 通过。

## 日志巡检的重启间隔

2026-11-23 JST。正式版设置为 60 分钟，04:22 至 04:46 仍产生五条巡检提醒。启动调度此前没有读取上次成功巡检时间，每次重启预热一分钟就再次扫描。开发版从既有 `log_inspection.through` 恢复，按已设间隔计算下次时间。首次启动或间隔已过时，预热后检查一次。提醒与扫描进度仍在同一事务中保存。

隔离回归重现了旧版第一次重启就多出提醒的情况。修复后按截图间隔连续重启五次，提醒数保持为一，满一小时才再次巡检；另验证了自定 30 分钟周期和停机后的补查。正式安装时间为 05:00:25 JST，版本 19da7edac181。

## 新闻更新提醒

2026-11-23 JST。正式安装版曾在新闻更新后出现由 Windows 启动的独立 Electron 欢迎页。开发版改用绯月进程内的新闻提醒，在光标所在屏幕右下角显示。正文点击与右键菜单共用简报窗口，点击提醒时读取最新报道。×、Esc 或显示满 15 秒均收起提醒；连续更新只保留最新一张。只有编辑状态变化时，已开的简报标记可刷新。

隔离测试 `tools/test-news-notice-electron.mjs` 通过真实采集逻辑将模拟新闻写入内存 SQLite，在 Windows Electron 中验证提醒出现时不抢焦点、替换、关闭、首次点击打开、恢复最小化的原窗口并显示新增报道，以及超时收起。桌面壳、新闻面板、标题栏、菜单及消息框回归通过。Node 全套检查 500 项通过、0 项失败。单独复跑截图问答巡检仍在等待模拟回答时超时（`tools/test-screen-question-electron.mjs` 第 375 行）。正式安装版待更新。

### 新闻简报正式数据核对与排版修正

2026-11-23 JST，1.9 版候选已加入同源重复、旧稿回顾、主线标题和双站引用复核。开发工具 tools/preview-news-editorial.mjs 以只读正式新闻库、实际查询回执及本机 4B 模型重跑。SQLite 新闻表只写入隔离内存库，四页通过原有渲染文件导出。静态交互验收运行在 127.0.0.1:8797，详情按需读出。开发版构建、22 项新闻 Node 测试、Python 的共享额度和时间窗口测试及两个 Electron 回归通过。暂未开展正式安装。

实发 Tavily 免费检索共 5 点：Anthropic 上市与美股科技板块各站 1 点，X 有 14 篇核时原帖，Reddit 有 14 篇同主题但发帖时刻待核的原帖。TikTok 试查 X 1 点，Reddit 初查与一次收紧检索共 2 点，Reddit 无同主题可用样本。验收复跑读取之前保存的回执，不再次扣额度。查阅帖文时，按对应站的原帖分开写看点，短期回放不填趋势变化。前一轮同日的既有回执保留。

四个分页最后回放为全部 403、社会 39、科技 202、市场 162。德令哈四篇报道汇为两项进展，工信部三篇报道汇为一项发布。Anthropic 话题保留 74 篇来源，最后真正进展超过 48 小时后在「暂未更新」可展开。本机模型能生成双站候选，但复核发现曾将接近发行价写成跌破。已加拒绝该类行情复述的回归检查。独立重试正确退回误稿，随后模型阶段超时。预览的最新一条市场风向采用 Codex 对同一真实回包的复核稿，保留两站引用与时间待核标签。交互页已实测可打开四页、时间线及双站引用。本机自动归纳的稳定性尚未通过验收。

2026-11-23 JST 05:13，从正式安装版数据目录只读提取新闻表，在隔离 Electron 中分别载入正式版和开发版。410 个事件中，社会 42、科技 204、市场 164。四页热点／重点的席位数依次为全部 5／5、社会 0／5、科技 5／5、市场 1／5。全部页 4 条断更话题可以展开。截图下方空框来自尚未展开的「更多新闻」，该区域实际没有卡片却占 416 CSS 像素。用同批数据重播，开发版在展开前占 0，正常打开后显示 20 条；全部页最大块从 89% 降到 50%，市场页从 96% 降到 50%。标题栏收到更新时的内容高度从 62 降到 27 CSS 像素。

内容回读显示：俄亥俄州同一事件的两篇报道已经归并；德令哈同次地震的报道分为 4 条，工信部 5 项人形机器人标准分为 3 条，市场页的同源英伟达报道仍占两个入口。市场头条 74 篇报道集中在 4 个时间节点（2、67、4、1 篇）。1.6 版 Skill 用最后一条综合早报作为标题当期证据，草稿转向了金银。复核记录指出「计划」无依据但给出通过，程序刊出草稿。410 个事件中暂无已完成的编辑摘要和社论期次，唯一待办刚推进至 X 查询阶段，暂无可核对的双边结果或额度回执。版面没有可用的入库图片地址。当前无待归档话题，双时间线归档和来源滚动通过隔离用例验证。上述内容问题待单独修正，正式安装版未变更。

开发版构建通过。`node --test agent/tests/news-briefing.test.mjs agent/tests/news-editorial.test.mjs` 共 21 项通过，另通过 `test-news-editorial-electron.mjs`、`test-news-panel-electron.mjs` 和 `test-panel-titlebar-electron.mjs` 隔离回归。热力图面积、边界及重叠额外校验 1900 组排列。

## 角色固定展示尺寸

2026-11-23 JST。工作气泡使用按需创建的透明穿透窗口，跟随角色移动。桌面上方不足时贴近头侧，两侧也不足时优先放在下方。角色和提示各自布局，普通动画保持指定尺寸，工作区只限制位置。已有依附动作保留其素材规格，解除后恢复普通尺寸。依据见[联想云需求与固定尺寸补充](REQUIREMENT_CHANGES.md#绯月重新显示自主工作联想云与本机补评2026-11-20-jst)。

开发版构建、桌面壳、行走和混合 DPI 回归通过。隔离 Electron 实测任务进度、等待、开工目的、结束耗时、桌面边缘避让、隐藏恢复和快速取消；本机角色画布全程 246 × 360 CSS 像素，绘图缓冲区 369 × 547 像素。七面板标题栏及菜单浅深色截图回归已执行。正式安装版待更新。

## 绯月组织结构与 Skill

2026-11-23 JST，开发版新增[七日新闻编辑技能](../skills/news-editorial/source/SKILL.md)。沿用新闻取材、任务日志和共享 AI 队列，每轮推进一个可恢复的编辑阶段。标题生成、独立复核和状态校验分开，X 与 Reddit 共享社论额度、分开查询后合并归纳。市场样本用本机只读新闻资料离线重播，后台、时间线与归档在隔离资料中检查。[规则和调度](NEWS_BRIEFING_ARCHIVE_DESIGN.md#新闻编辑技能与社论2026-11-23-jst-开发版)。

Windows 正式版 `9f30f8978053` 已上线本机外置 Skill，随安装启用 REST v6。开发者从这里查目录分工、任务过程、能力查询及更新方法。发布证据见本页[外置总纲和 Skill 热更新](#2026-11-23-jst--外置总纲和-skill-热更新)。

### 情绪复盘的工作记录回放

按 2026-11-23 JST 的用户截图，交流事件分别列双方原话，工作和其他事实事件只传事实标题。欲求只传内容和满足条件。历史保留每组十条上限、组内顺序及权重，同一日期连续出现时合写日期。任务日志打开一次调用后先显示结论，再显示材料和指令，原始快照折叠，可按需读取。旧版情绪调用中字符串化的材料也可分段查看。

在子项目目录执行 `node tools/build-desktop.mjs`，再以开发环境 Electron 运行 `tools/run-electron-check.mjs tools/test-emotion-work-replay-electron.mjs`。脚本使用临时资料库，按截图重建担忧 −4、亲密陪伴倾向、手记与念叨及中日英听写欲求，走实际询问队列、9B 模型、持久化结算和任务日志入口。另用一条明确记载听写验收通过及实际效果的工作记录作正向对照。在迭代中曾出现无关标题被当作满足证据、保留时引文非空，以及 CPU 超过单次 45 秒预算。当前生成结构按欲求状态约束引文，压缩历史中的重复日期，沿用原超时和补评规则。

实际验证使用 emotion-appraisal 2.3 和本机 Qwen3.5 Aggressive 9B（CPU）。截图样例耗时 25.418 秒，模型返回 `keep`、空引文及空的新欲求字段。回读 SQLite，同一欲求及三语满足条件保留，情绪为担忧 −4，奖励维持次数为 0。明确验收记录返回 `satisfied` 并逐字引用验收标题，维持次数为 3，原欲求未被重新创建。正向对照的内心话仍用了期待语气。两条样例仅在开发版隔离资料库运行。

构建及情绪、主动轮次、询问队列三组 Node 测试共 42 项通过。隔离 Electron 核对了分段快照、折叠与展开后的完整 JSON、旧快照回读、浅深色、360 像素窄窗和日志翻页。截图保存在 `output/emotion-replay/`。

正式安装 c2da3c2ccbf0 于 2026-11-23 04:21:53 JST 生效。用安装目录程序隔离回放，工作记录返回 keep、引文为空，同一欲求与条件保留；验收对照返回 satisfied，日志展开和原始快照回读通过。用户选择跳过花园登记。

### 目录与职责

| 目录 | 职责 |
| --- | --- |
| `desktop/` | Electron 宿主。接收菜单、对话、轮询和本机 REST 请求，管理模型调度、任务状态、校验、确认和回执。 |
| `skills/` | 随安装提供默认总纲和各功能模板。`catalog.py` 供宿主读取技能，也是导出、检查和发布外置版本的工具。 |
| `agent/` | 任务及业务接口、设备领取和回传、链式任务、业务处理与相关测试。桌面按已接入的接口调用。 |
| `workflows/comfyui/` | 本机图像编排与执行。图像任务使用 `image-task-chain` 及相应工作流，由宿主管理节点、参数和执行权限。 |
| `src/`、`assets/`、`web/` | 角色播放、状态和素材，以及配套的网页资源。 |
| `tools/`、`docs/` | 本机构建、验收工具、项目说明、设计和历史复核。 |
| `output/desktop-profile/` | 默认本机运行资料目录，保存本地状态和外置 Skill。开发版与正式安装版各用自己的资料目录。 |

### 总纲、功能与任务过程

1. **进入任务。** 宿主从现有菜单、对话、轮询或接口接到请求，通过默认总纲 `feiyue-interaction` 定位功能。已接入场景与功能 ID 的映射来自随附的 `routes.json`，对外能力说明来自 `capabilities.json`，外置版本指向由发布工具写入 `active.json`。已发布的外置版本优先，初装和缺少可用外置版本时使用随附版本。
2. **执行任务。** 功能 Skill 描述收到什么、怎样处理、该输出什么及何时交回。正文写在 `SKILL.md`，各模型阶段的短提示放在 `local-ai.json`。现行普通对话线的转录还读取 `workflow.json`，按顺序执行整理 `organize`、按业务模板拟稿 `classify`，以及可选的条件复核 `review`。转录开工时固定快照，暂停、让出调度时隙或重启恢复时沿用原版，下一项开工读取届时发布的版本。
3. **交回结果。** 转录把草稿和复核疑点交给任务管理，用户勾选并确认后，由原登记链提交并返回业务回执。文件与业务权限、允许执行的命令、输出结构、必填字段、确认和恢复由宿主控制。其他已登记且可外置的功能可更新正文和已有阶段提示。旧式会话作业恢复时沿用原整理流程，可以读取外置阶段提示。

### 查询与调用

在「问绯月」输入「查看技能目录」，可查看已登记技能、当前转录流程和已启用的外置版本。程序先读正式实例的 `GET /infoguide`，再按现有回环鉴权调用 `GET /v1/skills`。接口常见字段为 `id`、`name`、`does`、`call`、`examples`、`source` 和 `version`，转录另外返回进入、步骤和交回方式。目录查询是只读操作，按条目的 `call` 到对应入口发起任务。[本机 REST 调用说明](LOCAL_GARDEN_API.md)

| 功能 | 调用范例 | 交回结果 |
| --- | --- | --- |
| 对话转录 `conversation-transcription` | 普通对话说「今天我跑了五公里。」结束对话后交给本机整理。 | 在「绯月任务管理」查看结果和待确认项。 |
| 登记草稿 `record-submission` | 在「问绯月」输入「帮我登记日记：今天散步了三公里。」 | 核对预览，确认后查看登记回执。 |
| 查询提醒 `reminder-review` | 在「问绯月」输入「帮我看看有哪些待办」，或在托盘打开「今日任务」。 | 查看已登记的待办。 |

也可在绯月项目根目录执行以下命令。下面统一用 `output/skill-lab` 作为隔离资料目录。正式操作前通过 `/infoguide` 核对目标实例的 `instance.profile`，在对应项目根目录使用该资料目录。

```powershell
python -B skills/catalog.py external --profile output/skill-lab status
```

### 外置目录与更新方式

```text
<资料目录>/skills/
  feiyue-interaction/
    active.json                           各功能当前版本，发布工具维护
    feiyue-interaction/
      source/SKILL.md                     总纲正文草稿
      source/capabilities.json            能力条目的用途、入口和范例
      versions/1.0.json                   总纲发布快照
  conversation-transcription/
    careful-transcription/
      source/SKILL.md                     功能说明草稿
      source/local-ai.json                阶段提示草稿
      source/workflow.json                转录命令链草稿
      versions/1.0.json                   功能发布快照
```

**更新总纲。** 执行 `export`，编辑返回的 `draft` 目录，然后执行 `check` 与 `publish`。保留 Markdown 的 `---` 头部和非空正文。`capabilities.json` 按已登记功能的稳定 ID 填 `name`、`does`、`call` 和一至三个 `examples`。以后可直接从编辑同一草稿开始。 总纲正文写给宿主和开发者，发布后记录版本号，不拼进给模型的指令（2026-11-25 起）；要改变模型行为请更新对应功能模板。

```powershell
python -B skills/catalog.py external --profile output/skill-lab export feiyue-interaction
python -B skills/catalog.py external --profile output/skill-lab check feiyue-interaction
python -B skills/catalog.py external --profile output/skill-lab publish feiyue-interaction
```

**新增功能模板或更新已有模板。** 下面给已登记的对话转录新增一个叫 `careful-transcription` 的模板。更新时使用原模板名，省略名称时使用功能 ID。导出后编辑正文及需要覆盖的现有阶段提示。删掉某个阶段的外置提示可恢复该阶段的随附提示。增加全新功能或动作时，先由宿主注册入口、命令与参数契约，再由总纲登记能力并由模板引用。

```powershell
python -B skills/catalog.py external --profile output/skill-lab export conversation-transcription careful-transcription
```

例如，下列转录草稿把复核放在最后。`review` 默认在有候选时运行，也可将 `when` 设为 `has-missing-fields`，只复核有缺项的批次。每步可以追加最多 1000 字的短指令。

```json
{
  "steps": [
    {"run": "organize", "instruction": "按发言原话区分事实、请求和设想。"},
    {"run": "classify", "instruction": "同一件事的重复描述合并到一条草稿。"},
    {"run": "review", "when": "has-candidates", "instruction": "核对日期、主体和是否已发生。"}
  ]
}
```

```powershell
python -B skills/catalog.py external --profile output/skill-lab check conversation-transcription careful-transcription
python -B skills/catalog.py external --profile output/skill-lab publish conversation-transcription careful-transcription
python -B skills/catalog.py conversationTranscription --profile output/skill-lab
```

**生效与回退。** `publish` 校验草稿，保存版本快照，并原子切换 `active.json`。首次发布为 `1.0`，内容变化时递增，重复发布相同内容沿用同一快照。已经支持此机制的绯月在下次读取时加载新版本，无需为模板发布重启。草稿校验失败时继续使用当前版本。外置快照损坏或不兼容时使用随附版本并记录告警。若整个 `active.json` 损坏，先备份并移走它，再按需激活可用的旧快照。

```powershell
python -B skills/catalog.py external --profile output/skill-lab use conversation-transcription careful-transcription 1.0
python -B skills/catalog.py external --profile output/skill-lab reset conversation-transcription
```

`use` 切换到指定快照，`reset` 恢复随附版本，两者均保留草稿和历史。仓库里的 `skills/<ID>/source/` 与 `latest.json` 属于随安装维护的默认版本，图像工作流的节点和执行配置走宿主发布流程。[随附技能索引及维护说明](../skills/README.md)

## 2026-11-23 JST · Windows 正式版手记首问与待确认

03:03:50 JST 正式安装 `1a04985f6789`，重启后 PID 2356。十个发布文件、五个 SQLite 库、原轮询、提醒及待确认队列核对一致。隔离真实模型 17/17、专项 70/70 和气泡回归通过。正式版日常交互待用户复验。[安装和登记审核](../RELEASE_REVIEW.md#2026-11-23-jst--windows-绯月手记首问与待确认)

03:09:43 JST 花园批次 `feiyue-diary-opening-20261123` 已完成，独立回读确认部署 #81、明细 #159、绯月版本 30.0 → 31.0、修订 156。03:12:50 JST 已签收。

## 2026-11-23 JST · 唠叨与日记固定复审

用户要求的自审完成六轮，第 5、6 轮连续达标。修正同原答重申时的误拦、多轮后记遗漏，以及私密唠叨的离线补记、同号覆盖和待提交保护。75 项专项回归及原四条坏稿、五条正常对照的真实回放通过。[逐轮记录](reviews/FEIYUE_RECORD_QUALITY_REVIEW_2026-11-23.md#用户要求的自审)

续修后，唠叨保留生成时的固定复审要点，普通回复去掉固定的第二次模型推理。可证的人物归属即时纠正，必要改写和首稿共用 25 秒。未能当场纠正的唠叨走原逐条修订并保留原始发言。原四条真实错答、五条正常对照及强制改写失败的历史补记均已完成隔离复验。旧独立复审在本机 4B CPU 额外用 7.3–8.3 秒及 335–402 个输入与输出 token。日记成稿复审沿用既有流程。[续修实测](reviews/FEIYUE_RECORD_QUALITY_REVIEW_2026-11-23.md#续修--即时纠错逐条后记与耗时)

2026-11-23 04:26:38 JST，按用户确认安装了 Windows 正式版 `9c9a1c162aed`。同一组已确认改动移植到最新实装 `c2da3c2ccbf0`，保留情绪复盘。正式后检通过 34 项文件、七个 SQLite 库及原始记录摘要，随附对话、成文及记录修订技能已生效。旧服务返回修订入口 404 时只读跳过，后续可接着核对。76 项来源回归及 74 项候选专项通过。4 条真实对话、5 条正常对照、强制失败后的补记和 4 篇历史手记均在隔离候选通过。已同步的正式历史还需要配套服务端入口，Windows 本次发布完成，Worker 待另行发布。

逐条只读检查本机 17 条唠叨与 16 篇日记。开发版把发言对象、人称、答偏、重复、占位与日记栏目的纠错写入版本化 Skill，并接入续答、写手记和历史修订。续答最多有一次改写，仍未通过则保留待重试。历史唠叨按原问答补充更正后记，历史日记分段修订。4 篇带空日记占位的实际资料在隔离库修订和读回，来源摘要、原话和悬念仍可定位。正式桌面、Worker 和历史资料均未更新。[现场样本与复核](reviews/FEIYUE_RECORD_QUALITY_REVIEW_2026-11-23.md)

## 2026-11-23 JST · 对话卡片与旧念叨重复提问

用户指出「重复问题？」和「内容和提问也一样」。只读对照 02:40 和 03:05 JST 的记录，确认后者来自另一条已结束的旧念叨。其待续项已出现在原线的用户发言和绯月追问中，旧入口仍把它交给模型重新拟题。开发版跳过这种原话复述形成的待续项，未发出的待续事项沿用已有问句。复盘卡片收起时显示最新一句，展开时直接读完整发言，独立来源仍可展开。

沿用 [T3–T5 对话设计](FEIYUE_CONVERSATION_THREADS_DESIGN.md#4-来源与界面)、[备忘录索引](TASK_TEMPLATE_PREVIEW.md)和全局框架偏好的紧凑与按需加载原则。按索引未找到独立设计备忘录。复用原轮询、问句编号、发言详情和来源，无数据迁移。正式记录只读隔离回放以已记录的拟题结果作对照，旧版可复现入队，开发版未拟题、未入队。63 项专项回归、桌面构建、浅深色复盘和标题栏 Electron 检查通过。正式安装待后续授权。

## 2026-11-23 JST · 语言对练与题库陪练开发

05:06 JST 完成订阅网关与正式桌面七文件更新。真实安装路径的隔离学习专项通过。[正式回执](releases/study-completion-20261123/release-entry.md)

已按详细设计补齐基础剧本与只读来源取材、已做题筛选、信心标记、正式草稿核对、历史题换版重练及回到原答。开发版已用真实本机模型、隔离 Workerd 和 Electron 验证。[补项与五轮实现自审](reviews/STUDY_COMPLETION_REVIEW_2026-11-23.md)

设计复核补充了正式语言只读取材、来源作答记录、信心标记及正式错题的本地重练路径。开发树已有能力与待补项见[详细设计](STUDY_DESIGN.md)和[四轮设计自审](reviews/STUDY_DESIGN_REVIEW_2026-11-23.md)。

再次自审四轮。开发版修正日语听写路由、录音按钮恢复、离线题图缓存和缺图提示。Electron 模拟麦克风实测本机日语转写；生产 Access、其他外部图源和实体设备验证仍有遗留。[再次自审记录](reviews/LEARNING_IMPLEMENTATION_REVIEW_2026-11-23.md#再次自审)

用户指定自审共五轮。修正正式作答回执、关窗草稿、原句验证以及多份正式回执复盘。陪练专项、真实本机模型和知序隔离联调通过，生产授权与实机验证项仍有遗留，自审不通过。[逐轮记录](reviews/LEARNING_IMPLEMENTATION_REVIEW_2026-11-23.md#用户要求的独立自审)

绯月开发版从右键菜单「陪我学习」或同名对话请求打开。语言材料和知序题库可从来源 JSON 导入，作答、草稿、复盘与强化记录受 Windows 本机保护并可重开。知序来源子项目已修正合法配对作答被拒和考中回执携带正确配对的问题。正式考试中继通过隔离接口验证，生产主站的桌面授权、集成和效果验收待后续阶段。[功能与实际验证](reviews/LEARNING_IMPLEMENTATION_REVIEW_2026-11-23.md)

## 2026-11-23 JST · 正向与负向激励库一期开发

按用户后续要求简化备份和目录。正向、负向、待我确认每页六条，底栏显示总数及页码；调整搜索词、切换页签或筛选后回第一页。周、月各留最新一份，字节相同的同一时点并列归入一张卡。全库仅使用一把可迁移密钥，旧库可继续采用原密钥。每个周期的旧快照在保留副本校验通过后才轮换。本次仅对隔离资料执行轮换。知识库 Node 专项 11 项通过，浅深色实际截图分别验证三个列表到第二页、备份两张卡和恢复预览。

按用户“太没知识感，也没有库形象的UI”的反馈，知识库面板改为藏书室。双层书架和书脊目录卡贯穿四个页签，条目编辑使用案卷布局，保存和确认在固定底栏。备份文件与配套密钥分组展示，恢复预览并列比较两份记录数量。对照 `docs/DESKTOP_UI_GUIDE.md`、`docs/TASK_TEMPLATE_PREVIEW.md` 的备忘录索引与全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`，沿用月印、共享色板、按需加载及 JST 时间。无数据迁移。

隔离 Electron 用 `tools/capture-menu-panels-electron.mjs --knowledge` 及 `--dark` 截取两种主题的目录和案卷，核对 590 像素宽目录以及 360 像素窄窗的负向规则、待确认、编辑、备份和恢复预览。真实自绘菜单冷启动首击、条目保存、备份和密钥导入导出回归见 `tools/test-knowledge-electron.mjs`，共用标题栏回归见 `tools/test-panel-titlebar-electron.mjs`。

开发版从右键菜单「知识库」浏览、搜索、编辑和停用双库条目，按独立原事件结算，第三次生成待确认卡。气泡可当场保存明确的长期纠正并打开条目。问答、主动提问、登记拟稿、转录、专聊及服务器任务已接入同一个本机查询入口。用户追加的换机要求采用独立 AES-256-GCM 密钥，周月快照和配套密钥分别导出。新环境先导入原密钥，再预览及恢复备份。实际操作见[桌面手册](../desktop/README.md#正向与负向激励库)。

首次复核修正 Windows 长路径下的暂存文件名及窄窗横向溢出。随后复核规则匹配，避免学习规则里的例外文字被误作发生事实，避免因共词采用无关条目。隔离测试核对两个资料目录之间的密钥迁移，缺密钥、错密钥、备份篡改、损坏现库和中断恢复均有用例。正式版安装待后续授权，每日同步和服务器修正页面留在二期，Skill 自动修订按 K9 保持在设计范围。

在子项目目录运行 `node --test agent/tests/knowledge-library.test.mjs`，9 项通过。桌面构建、桌面壳及 Electron 原生标题栏回归通过。从自绘菜单冷启动打开知识库，在浅深色窄窗检查编辑及备份。实际气泡和本机 Qwen3.5-4B CPU 通过合成样例的长期纠正、例外和自然改述。测试通过导入导出对话框替身选择隔离文件，实际使用两个资料目录恢复备份。全量 Agent 回归 480 项中通过 476 项、跳过 3 项，既有新闻摘要用例在 `news-editor.mjs:79` 失败。知识库各业务入口的真实模型长期表现及另一台实体机器上的恢复尚待实机验证。

## 2026-11-23 JST · 正向与负向激励库设计

按新全局规则独立自审 5 轮，第 4、5 轮连续达标。此次修订涉及转录拆段去重、主动问答归档边界、迟到反馈的版本依据及 Skill 候选实际生效验证。6 项既有隔离测试通过。[本次自审明细](reviews/KNOWLEDGE_LIBRARY_DESIGN_REVIEW_2026-11-23.md#新全局规则下的独立自审)

用户已确认两库的学习规则与分期。[需求与验收](../REQUIREMENTS.md#正向与负向激励库)和[一期应用流程接线](DESIGN.md#一期应用流程接线)给出各入口查询、纠正及去重位置。[知识驱动的外置 Skill 修正方案](DESIGN.md#知识怎样触发外置-skill-修正)建议从转录阶段做隔离对照。设计阶段追加两轮核对了受保护资料、现库损坏恢复和已有知识的再次纠正，详见[五轮自审与合规对照](reviews/KNOWLEDGE_LIBRARY_DESIGN_REVIEW_2026-11-23.md)。

## 2026-11-23 JST · 补行动评价截断与巡检重复计数

补行动评价每批最多四条。草稿字段限定在短评和已有事实，按现有设备上限预留生成额度。2B 截断后接已有的 9B 补正，最终用尽仍保留失败及待查材料。显卡忙时只试一小批，原步骤可续做。模型和询问池回执有共享推理编号。实装旧版的三条真实截断材料在隔离 2B CPU 对照中均复现，修正后三条均通过草稿和复核。[现场复核](reviews/FEIYUE_LOCAL_AI_INCIDENT_REVIEW_2026-11-23.md#01-37-jst-补行动评价密集截断)

2026-11-23 02:10:20 JST 正式安装 2165f39c88c7，PID 14388。五项文件与四库核对通过，实装只读回放保留 66 次真实截断。长期报错频率待实际运行观察。

花园批次 feiyue-action-review-budget-20261123 于 2026-11-23 02:21:27 JST 完成。独立回读确认部署 #80、明细 #158、版本 29.0 → 30.0、修订 155。2026-11-23 02:21:32 JST 已签收。

## 对话、摘要与待确认的开发注意事项

适用于从手记、对话、摘要或业务记录生成问题、确认或反馈的开发。按用户原话保留交流目的，验收时检查模型输出、实际队列和最终显示。

- **核对同一项信息。** 先判定原题要补的具体信息，再确认后来是否已有答复。明确的否定也算答复。旁支缺项、关心、陪伴或无可核对来源的内容不产出待确认。不要用问号、词语重合或同主题替代语义判断。只有确认仍缺才生成自然问句或请托。
- **原文、来由和回复分开显示。** 通过稳定来源编号回读原话及可定位的后文。复述引用重复时，仍检查后续补答。过长原句先拆分为可完整引用的短段，再选确实说明来由的原段。界面展示原始出处和问句，完整上下文按需展开。历史原话保持原样，避免把模型想象的动作、情绪和事实写入记录。
- **用实模加入口回归。** 除了正例，要验证来源缺失、已答和明确否定、重复摘录前后已答、同主题不同问题、长句缺项靠后、自然请托无问号、写入前取消及历史重开。核对是否实际入队、引用是否能看懂、最后问的是哪件事。 [本次四轮自审与用例](reviews/FEIYUE_DIARY_SELF_AUDIT_2026-11-23.md)
- **验证正式入口加载的文件。** 桌面发布要核对渲染实际读取的位置。若界面从 `output/desktop-bundle` 加载，安装清单须包含对应运行资源及摘要。在正式版基线的隔离候选中，从正常入口验证界面和行为。其他项目可同样检查实际提供给用户的构建资源。

## 2026-11-23 JST · 手记首问自审通过

自审修正了两类出处遗漏。已绑定原话重复出现时读取补记，过长的原句先拆为可完整引用的短段。撰写模型只生成问句，开口理由来自已经核对的缺项。第三轮真实模型回放 17/17，第四轮重新用隔离资料复查 6/6，连续两轮无新问题、无本次范围内遗留。专项 70/70，构建、桌面壳和隔离 Electron 通过。全量 458/459，已知失败为本次范围外的新闻摘要。正式安装版未更新。[四轮自审](reviews/FEIYUE_DIARY_SELF_AUDIT_2026-11-23.md)

## 2026-11-23 JST · 手记首问按原题核对答复

按[续修原话](FEIYUE_PERSONALITY_MEMORY.md#续修--按原题核对答复)，先对照原题所求信息、已绑定原话和可定位的同篇后文判定是否已有答复，只有确实缺项才生成自然问话。引文按行号从原话取回。三轮完成，原 11 个实模场景 11/11，另三个补测 3/3。专项 70 项、桌面构建与隔离 Electron 验证通过。全量 457/458，失败项仍为本次范围外的新闻摘要。正式安装待后续授权。[实测与三轮记录](reviews/FEIYUE_DIARY_SEMANTIC_REVIEW_2026-11-23.md)

## 2026-11-23 JST · 手记首问来源与未决信息复核

开发版将手记引文提前到首问生成前读取，入队前检查引文和待补信息，气泡将出处与问句分开显示。完成三轮自检与合理性核对。最终真实模型样例 7/11，截图关心和已知答案都未入队，3 个真问题被误拦，1 个已约定同行的问题改问开门时间后误入队。界面和 70 项专项通过，全量 457/458，独立失败为工作区新闻摘要用例。本轮验收未通过，未正式安装。[三轮复核与边界](reviews/FEIYUE_DIARY_OPENING_REVIEW_2026-11-23.md)

## 2026-11-23 JST · 主动交流保留原话句尾

按[用户原话](FEIYUE_PERSONALITY_MEMORY.md#2026-11-23-jst--主动交流的语气与待确认)移除句末强制补问号。自主表达按意图决定是否进入待确认，只有关心或已核实的念叨候选可跳过登记，确有请求时保留原句。追问去重兼容旧记录。手记、念叨、自主交流及闲置调度专项 70 项通过。`node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` 和隔离 Electron `tools/run-electron-check.mjs tools/test-conversation-threads-electron.mjs` 通过。正式安装待授权。

真实模型复验使用截图能读到的标题及四个重建的手记场景，经隔离 Electron、开发版轮询和本机 SQLite 检查实际入队与气泡文字。Qwen3.5-2B Vulkan 把明确已核验的关心改问「最近是不是太累了？」并入队。标题只有「原记录如何检索？」时问起与材料无关的「这次外出」。正文有来由、甚至已绑定引文时仍重现，因为首问只收到候选标题、类别、统计和心情，引文只在打开气泡时读取。标题明确写出术语表更新及待找页面时，模型问准了对象及待答信息，来由仅写「上次提到」。Aggressive 9B CPU 自主交流样例一选择安静，样例二把明确的关心意图交给专聊，两例均无待确认。实际模型复验未通过手记首问的验收，本轮只复验。运行命令为 Electron `tools/run-electron-check.mjs output/initiative-real-model-recheck.mjs`，补测参数 `bound initiativeCare`，隔离输出在 `output/initiative-real-model-{recheck,followup}.stdout.log`。

## 2026-11-23 JST · 三地天气首次简报与后续行动提醒

开发版按东京时间每日首封汇总三地，后续仅写入新增雨雪、低温跌破原有门槛、官方预警新发或升级，以及近 14 天预报高低温破纪录。后台轮询在本机直连和风小时预报。简报、历史温度和去重状态沿用已有本机 SQLite 事务，先回填可用的旧检查记录。本次发布范围为 Windows 桌面。[需求与验收](../REQUIREMENTS.md#2026-11-23-jst--每日天气首报与行动提醒) · [开发复核](reviews/WEATHER_ACTION_REMINDERS_REVIEW_2026-11-23.md)

2026-11-23 01:46:28 JST，Windows 正式绯月 b8cc72a294b1 已安装并受控重启，PID 3096 → 8908。五项运行文件、天气资料与原轮询已核对，实装源码隔离回放通过。正式下一轮自然天气检查预计 04:06 JST。花园批次 feiyue-weather-reminders-20261123 于 2026-11-23 01:57:15 JST 完成，部署 #79、明细 #157，版本 28.0 → 29.0，独立回读修订 154。2026-11-23 01:59:28 JST 已签收回执。

## 2026-11-23 JST · 自主动作打断时机和手记投入量

正式版两条原待评已保存评价。排查发现手记的整轮暂停策略让补评等待，并导致只读巡检顺延。按 13 篇正式材料的长度和实测时长模拟，旧逻辑 10 分钟保存 22 步，气泡无进度。开发区改为每批提交至多两次推理并显示保存步数，后台使用已有队列交替推进，巡检独立到期。点击、拖拽、切焦、读缓存新闻和草稿录入不取消自主动作。调度修正已安装。[调度复核](reviews/FEIYUE_IDLE_SCHEDULING_REVIEW_2026-11-23.md)

候选 `f011f0687aec` 已按当前正式 REST v5 基线组装，六个文件，隔离候选测试 53 项全过。2026-11-23 01:12:09 JST 完成受控重启，PID 3096。文件、轮询、队列及三库正常，既有手记核对保留 60 步。正式交互由用户复验。花园批次 feiyue-idle-scheduling-20261123 已完成，部署 #78、明细 #156，版本 27.1 → 28.0，生产回读修订 153，01:16:24 JST 已签收。

### 2026-11-23 JST · 手记续跑、回执和气泡

按[截图场景与用户追加要求](REQUIREMENT_CHANGES.md#绯月手记核对的续跑与显示2026-11-23-jst)分开小批成功和遇忙重试。成功由手记专用计时器续跑，窗口内保留原每批至多两次推理与批间 15 秒等待。每个轮询周期从首次开工计五分钟，允许已开始的一批做完。到限后保存结果并在已设周期续做；特殊情况下共享 AI 预算先用完，也会保存并延后。沿用已有 SQLite 调度时间表和手记断点，无结构迁移。重启仍遵守已保存的续跑时间。

「任务日志」首页显示手记核对与修订的当前状态，等待续跑时显示 JST 时间。历史回执归「绯月自主行动」，旧的正常分批暂停记录显示「本批完成」。这两类手记记录从「提醒检查」的队列、历史和分页计数移除。气泡保留开工、阶段变化和结束反馈，连续同一阶段只提示一次。进度步数留在日志。沿用已有复盘和头顶窗口、按所选日期分页加载。依据为 [桌宠界面说明](DESKTOP_UI_GUIDE.md)、[备忘录索引](TASK_TEMPLATE_PREVIEW.md)和全局 [框架偏好](<G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md>)，索引中未找到独立的全局及项目设计备忘录。

复核时补齐共享 AI 预算先用完的边界，等待续跑的手记同步顺延并记录时间。全量 Agent 测试 525 项通过、3 项按原条件跳过。最终手记、提醒和轮询专项 46 项通过，桌面构建、Electron 标题栏、自主行动日志、头顶气泡与两套主题截图通过。按用户原话复查续跑、重试、展示位置和气泡四项。截图使用模拟资料。开发区验证完成，正式版尚未安装。

## 2026-11-23 JST · 正式巡检重报与情绪评价超时复测

正式版 `49023239b9ad` 首轮巡检的 1,272 条日志回放中，同一手记失败的推理和外层任务回执由 30 条归并为 15 次，保留另 1 次回复重复失败。情绪评价继续用本机 Aggressive 9B，单次 45 秒且输出上限 384 token。首次超时等 30 秒再试一次，后续材料先做，前台可中断；记清实际时限、取消和终态。用真实 CPU 复现旧 15 秒超时，新预算同样本 27.8 秒完成。[事故复核](reviews/FEIYUE_LOCAL_AI_INCIDENT_REVIEW_2026-11-23.md)

2026-11-23 00:23:54 JST 完成 Windows 正式版 46c2e0ac0916 的安装和受控重启。四项文件及三库检查通过，#26、#27 原待评在 00:35:57 JST 回读为已保存评价。实装旧日志回放、两轮隔离巡检及 00:45:53 JST 的正式巡检均无重报。花园批次 feiyue-local-ai-incident-20261123 于 01:01:28 JST 完成，独立回读部署 #77 和明细 #155，版本 26.1 → 27.1，修订 152，01:02:21 JST 已签收。

## 2026-11-22 JST · 动态整理预算

对话线和有界整理的开发检查点 `86cc16d` 已核对推送到 `origin/codex/workspace-checkpoint-20261120`。之后在开发工作区为对话整理与转录加入动态预算。根据实际分词计数预估输出，预计超限可提前拆片，动态额度实际截断后让其他任务先行，再以同一步骤的完整额度重试。真实 4B Vulkan 对照保留了相同的运动和提醒候选，5 个有效调用的上下文请求由 3,072–4,096 降至 2,048 token。2B CPU 验证了预检零生成与完整额度恢复。[优化复核](reviews/FEIYUE_ADAPTIVE_TRANSCRIPTION_BUDGET_REVIEW_2026-11-22.md)

Windows 正式绯月已于 2026-11-22 23:45:20 JST 受控重启并通过实装回归，版本 49023239b9ad。备份和核验见 [发布审核](../RELEASE_REVIEW.md#2026-11-22-jst--windows-绯月多线会话与动态整理预算)。花园批次 feiyue-threads-budget-20261122 于 2026-11-22 23:53:45 JST 完成。独立回读确认部署 #75、明细 #153 和版本 24.0 → 25.0，修订 146，2026-11-22 23:54:38 JST 已签收回执。

## 2026-11-22 JST · 绯月对话线与本机整理开发

开发版的普通气泡、主动提问和复盘便签共用稳定线号与本机历史。本地复盘默认打开「对话 → 待确认」，仍可进入任务、提醒、业务待确认和日志。发言提交后开始后台分析与转录，气泡收起或切线不影响已提交回复。明确结束和 50／100 轮边界沿用需求。主动专聊仍走既有入口。

读取正式日志定位补行动评价、写日记和手记质问的通用推理错误。用 2B CPU 和 4B Vulkan 定向复现旧 420 token 截断，验证设备上限及超限分类。隔离真实整理中，单批注入截断后，另一批仍生成提醒。看[开发复核、实际结果和剩余项](reviews/FEIYUE_CONVERSATION_THREADS_IMPLEMENTATION_REVIEW_2026-11-22.md)。

### 2026-11-23 JST · 明确登记意图的转录

用户要求已确认的登记意图必须生成任务。使用正式版当时的归纳提示和输出结构，在本机 4B Vulkan 用六条合成发言对照。原提示及两种提示调整都出现文字摘要正确、事项列表为空。单独调整字段顺序或提高输出额度仍可复现。硬性要求请求列表至少一项的单步试验让晚餐和支出都输出了有原话证据的请求，但接入完整调度时出现动态预算截断或超时。

开发版把入口已确认的意图传给归纳提示。若归纳成功但遗漏了该来源，宿主用同一条原话补齐明确请求。原话以登记指令明确点名「吃喝」或「运动」并提供正文时，可用现有对应模板拟稿。其他请求沿用模型选模板和草稿校验，未生成对应草稿时标为失败。撤回、闲聊与已处理的引用不强制生成事项。待确认草稿仍由用户决定是否登记。桌面构建和转录、对话线、外置 Skill 共 34 项专项回归通过。正式安装和历史作业重跑未执行。

隔离 4B Vulkan 复测的归纳结果仍可为空。宿主在此情况下送回带完整食物份量和原话的吃喝草稿，以及 11 月 24 日 09:00 JST 的带伞提醒草稿。闲聊及同批撤回得到空清单。此轮真实模型未覆盖仍需模型选模板的普通支出场景。

### 2026-11-23 JST · 桌面共用 DeepSeek 接口

桌面端公开问答、大批量手记和普通对话转录补拟通过 [DeepSeek 共用客户端](../desktop/deepseek-client.mjs) 发起请求。共用客户端读取 `DEEPSEEK_API_KEY`，处理官方端点、超时、鉴权和最终文本，各入口沿用自己的提示和校验。主站 Worker 的供应商网关仍由服务器维护。

普通对话的事项归纳及复核在本机完成。拟稿第一次调用本地模型，有可用草稿即进入确认，空结果、无效结果或超时用 Flash 低强度思考补拟。模型仅处于排队、让位或忙碌时仍等本机。补拟只发送本批候选关联的原话、归纳事项及模板。此前无关对话和私有知识规则不进入请求。失败在同一作业提示，保留人工重试。已存的旧式转录沿用原本机流程。待确认草稿不会自动写入。

桌面构建及 79 项专项回归通过。隔离联调使用真实 Qwen 4B Vulkan 和真实 DeepSeek。合成文具支出本地归纳在宿主保留明确请求，本地拟稿一次返回空，DeepSeek 一次补出保留 780 日元的待确认个人日记。未发出真实对话，未安装正式版。

### 2026-11-23 JST · DeepSeek 调用写入任务日志

桌面共用客户端在发送前写入调用记录，结束后按同一编号写回回执。覆盖普通对话、公开问答、手记和转录补拟。任务日志首屏只读开始与回执元数据，展开后才从本机资料目录读取加密的输入和最终响应。响应总时长从准备发送到读完响应正文或失败为止，单位毫秒。密钥从日志剔除，无法加密落盘时不发送。未补写历史调用。

桌面构建、103 项相关回归及桌面壳检查通过。隔离 Electron 使用模拟成功和限流响应，经过真实本机加密，重开后在任务日志展开明细，深浅色与 360 像素窄窗通过。记录专项另验证超时和格式异常回执。本次未访问真实 DeepSeek，未安装正式版。

## 2026-11-22 JST · 待生成记录可编辑

「绯月任务管理 → 本机执行中 → 对话内容转录 → 查看结果」的待确认卡片可修改本类型的登记字段。保存只更新原加密草稿，已修正的字段标为用户修改，并重新检查前置项。关闭再开仍显示已保存版本。确认后才按原链路登记。没有 SQLite 结构迁移。

对照用户的修改需求与原有确认、保留和重试约定复核了字段白名单、保存与提交边界。窄窗发现输入区域横向溢出，修正网格宽度，并在编辑时收起重复的只读预览。桌面构建、22 项 Node 专项、隔离 Electron 的浅深色修改保存、关窗重开、按修改内容实际提交至隔离 Worker，以及七面板标题栏回归通过。

按用户补充，文字和提醒日期、可选时分全部在同一张记录卡片内编辑。提醒预览及提交使用同一个 JST 值，其他类型正文中的发生时间随文字修改。桌面构建、11 项转录专项及隔离 Electron 的浅色、深色和显式登记场景通过。测试确认本机修改后无请求，最终隔离登记同时收到修改后的正文和日期时分。

按用户安装前的追加要求，只有待确认时显示编辑入口并接受读取及保存。隔离队列复测覆盖已确认等待提交和已登记，确认状态改变后，旧编辑请求也会被拒绝。

Windows 正式版于 2026-11-22 21:32:41 JST 安装并受控重启，版本 `51578f12bb0d`。8 项文件摘要和转录库完整性已核对，原 3 个转录作业保留，检查时无执行中的转录。正式安装文件通过隔离的同页修改、日期时分、关窗恢复及已确认状态锁定。按用户要求不登记花园。[发布纪要](../RELEASE_REVIEW.md)

## 2026-11-22 JST · 悬念引用与质问收笔

依据[用户原话与验收口径](FEIYUE_PERSONALITY_MEMORY.md#2026-11-22-jst--悬念引用与质问收笔)。旧版把续问字段里的「无」补成「无？」并继续等回答。修正后继续使用当前轮次和已存答案，正常追问保留。悬念的引用依据在日记批次回读成功后按实收篇号、悬念编号绑定到本机。同一批次复用既有服务端数据格式。正式安装时本机 SQLite 自动创建引用表，旧记录使用对应手记。实际收笔的气泡在阅读或朗读后自动关闭。

专项和复核覆盖新悬念来源、旧手记唯一引文匹配、来源缺失、无追问占位词、原话续答、正常追问、任务抢占与朗读后关闭。桌面构建、64 项 Node 专项、桌面宿主回归、隔离 Electron 冷启动复盘、七面板标题栏、浅深色引用展开及合成音频收尾用例均通过。

按用户要求自审两轮，修复重复追问误标已解释和旧引文部分命中误展示两处问题。复跑 64 项 Node 专项及隔离 Electron 引用与气泡检查通过。[两轮自审记录](reviews/PENDING_CITATION_CLOSING_REVIEW_2026-11-22.md)

Windows 正式版于 2026-11-22 20:22:31 JST 安装并受控重启，版本 `df33eb993539`。15 项文件摘要、本机记忆库完整性、新引用表和原轮询设置已核对。隔离窗口从正式安装树复验引用展开、暂存续答、朗读结束后自动关闭及重新打开普通对话。实际历史悬念效果待用户验收。按用户「确认安装，不登记」执行。[发布纪要](../RELEASE_REVIEW.md)

## 2026-11-22 JST · 绯月分组 AI 工作流

桌面主进程用一个 `ai-requests.sqlite` 接管后台模型询问和前台模型时隙。40 条容量，20 条延后就绪唤醒，问答走 6 级即时入口。指定段落走 2B 初稿及校对、9B 补正及校对、4B 最终判定。模型装载等待或中断可按已保存的业务阶段恢复，服务端文本仍经原模板和确认。独立日记资料读取并行，行动评价分组准备，叙述、摘要和业务提交保持依赖顺序。记录仍使用现有服务端版本与回执。

本地整理、服务器文本准备、本地执行评价、日记和已结束唠叨用现有业务入口组合验证。隔离 Electron 真 2B Vulkan 也跑通五类合成处理段，保留了唠叨里的两项事实。正式实例的本机 REST 有响应，测时本地任务链待确认操作为 0。云端节点运行状态待核对。见[开发与复核](reviews/FEIYUE_AI_WORKFLOW_IMPLEMENTATION_REVIEW_2026-11-22.md)。

## 2026-11-22 JST · 绯月对话线需求与设计

已确认三页签、同线未答留言合并续答、便签和气泡共用同一份按时间排列的发言历史，以及依赖本机资料时由用户补充并确认外发文字。T5 原型在隔离 Electron 窗口验证了分类计数、三句一次回复、迟到回复归线、跨线静默和窄窗布局。后续确认的交互包括两类气泡阅读后自动关闭、关闭或切线时清空未发送输入、优先处理用户主动发起的 AI 请求，以及用确认文字新建纯文本回退请求。正式多线接线和端到端验收待开发。见[详细设计与验收清单](FEIYUE_CONVERSATION_THREADS_DESIGN.md)。

## 2026-11-22 JST · 拖拽保持动作截取单圈

用户指出持续拖拽素材包含一圈以外的重复动作，要求抽出最小完整循环。对照正式安装包的 `dragLoop` 槽位和原 72 帧素材，按整个人物的侧摆、回摆及双腿收回定位重复姿势。两档内置素材均保留原播放速度，取调速后从 0 计的第 39～62 帧，24 fps，每圈 1 秒。重建切点见 `tools/prepare-animation-speed.mjs`。

标准构建后从动作目录分别解码普通、紧凑两档，两档的 24 帧逐帧匹配原片同一段，透明通道和清单摘要通过核对。按 116×172 预乘 RGBA 平均绝对差计算，两档末帧接首帧均约 7.77，段内相邻帧差中位数分别为 16.76 和 16.73（量程 0～255）。`test-desktop-priority.mjs`、`test-pc-settings.mjs`、`test-player-resources.mjs`、`test-desktop-shell.mjs` 通过。更换范围为工作区内置拖拽保持素材，正式安装版的长按观感待用户确认。

## 2026-11-22 JST · 绯月日记与唠叨逐条修订

开发版新增「修订手记与唠叨」轮询和 `memory-refinement` Skill。轮询沿用十分钟闲时预算，默认每小时检查。日记和已结束的唠叨共用一个本机任务名额，核对、分段拟稿及复核可跨中断继续。七天按单条记录上次 `refineDatetime` 起算，空日记及没有可整理内容的唠叨跳过。原话、既有引用、状态和编号沿用原记录。

本机 `personality-memory.sqlite` 保存修订前后全文、备注、回执和在途进度。云端原记录 JSON 保存最初可用版及最近回执，正文和评价字段显示最新内容。修订流程无 TXT 上传，既有附件继续可读。无云端 DDL 或业务回填，桌面在既有本机库自动建立进度、检查和归档结构。详见[设计](DESIGN.md#2026-11-22-jst--绯月逐条修订日记和唠叨)。

完整 Node 回归 412 项通过，模型缺少备注时按实际文字差异补记的最终修改通过六项专项复测。桌面构建、桌面壳、隔离 workerd 与 Electron 七面板测试通过。真实 9B 测到超时及原话校验拦截，最终 2B 复测跑完三阶段但误判样例无改动。模型修订质量待确认。三轮细节见[实现复核](reviews/FEIYUE_MEMORY_REFINEMENT_IMPLEMENTATION_REVIEW_2026-11-22.md)。正式 Windows 安装和生产 Worker 待后续发布。

延迟复测查到 9B CPU 核对一次耗时 94.9 秒，首 token 约 21.0 秒，之后生成 401 个 token 又用 73.9 秒。修订改走适配显存的 4B GPU、2B GPU 或 2B CPU。15 秒内未完成当前调用时从 SQLite 检查点续办，能够正常取消的模型保持就绪，空闲超过一分钟仍可复用。4B GPU 和 2B CPU 的真实单次测试均低于 15 秒，最终严格校验拦下了模型误写的多行摘要。详见[延迟和模型驻留复核](reviews/FEIYUE_REFINEMENT_LATENCY_REVIEW_2026-11-22.md)。

在 RTX 4060 Laptop 上用合成核对请求试了两种并行。同一个 9B Vulkan 的两条序列并行耗时 10.03 秒和 11.57 秒。9B Vulkan 与 2B CPU 同时驻留时，两路推理分别耗时 5.36 秒和 3.93 秒。并行调度只在隔离实验中启用，尚需验证整条修订、前台抢占和长期资源占用。

按用户要求将计算线程和并发各测到 4 为止。相同 4 种合成任务在 2B CPU 的 1 至 4 线程下均通过单次 15 秒时限，4 线程最慢 5.85 秒。9B Vulkan 开 4 路时有 3 条超时。另用 4B Vulkan 对 6 条合成记录做整条修订，20 次推理全部在 15 秒内，5 条有效记录中 1 条完成提交。其余问题有多行摘要、后记截断和重复句漏改。当前仍沿用每个模型进程最多 4 计算线程、一次接收 1 条请求。

## 2026-11-22 JST · 闲时整理开工与结束反馈

按[用户原话和截图场景](REQUIREMENT_CHANGES.md#2026-11-22-jst--闲时整理开工与结束反馈)，自动整理开工先在头顶气泡显示具体目的。核对手记会显示「我想核对近七天的手记，找出待确认的疑点」。结束时用同一气泡显示本轮实际结果和耗时，保留约 8 秒。正式工作优先显示。已开工后暂停也有回执，只有排队、未开工时沿用现有日志状态。结束时间和耗时与「任务 → 任务日志」的「绯月自主行动」取自同次执行。长结果和失败原因可在日志回读，开始和结束仍用东京时间。

查阅根及子项目开发指南、`docs/TASK_TEMPLATE_PREVIEW.md` 的备忘录索引、`docs/FORMAL_WORK_QUEUE.md`、`docs/DESKTOP_UI_GUIDE.md` 和 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`。独立的全局和桌宠设计备忘录仍未在现有索引中找到。复用头顶气泡、轮询目的、实际回执和本机任务日志。无新增窗口、配置、依赖或存储结构。

复核对照原始要求、原有自主行动日志设计及正式工作优先规则。发现手记质问拟定后，待确认写入被拒时缺少文字回执，已补齐并验证。`node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs` 和闲时轮询、手记质问、待领轮询专项 33 项通过。完整 Node 回归在本机隔离回环允许后通过 405 项，随后新增的拒绝写入用例在专项中通过。隔离 Electron 使用 `tools/run-electron-check.mjs` 运行 `test-context-actions-electron.mjs`、`test-autonomous-log-electron.mjs`、`test-panel-titlebar-electron.mjs`，验证气泡内容、布局、日志回读和面板回归。Windows 正式安装待确认。

## 开发注意点

### 提醒检查菜单修正

2026-11-23 JST。对照[用户原话和验收标准](../REQUIREMENTS.md#右键菜单收短2026-11-23-jst)，隔离 Electron 复现「提醒检查 · 待执行」打开轮询设定。现进入本地复盘的「提醒检查」，复用现有队列及复盘窗口，展示名称、执行状态及 JST 入队时间。队列状态变动刷新页面，查看历史日期时仍可看到当前队列。该入口有排队才显示，未读「提醒」仍进「提醒 → 未读」，配置仍从「轮询设定」打开。

使用临时资料逐项核对 16 个自绘菜单入口的打开结果，发现「动画与声音」页内标题曾写作「行为设置」，已统一。其余受检入口未发现误跳。离线样本覆盖今日任务、天气、新闻、知识库、陪练、日志及问答等面板的实际入口，云端业务数据未参与此轮验证。「云端连接」打开包含本地 AI 测试选项的连接诊断框。

`node tools/build-desktop.mjs`、`node --test tools/test-reminder-checks.mjs tools/test-poll-settings.mjs`（17 项）、桌面 shell 回归通过。隔离 Electron 的菜单、复盘首击和标题栏巡检核对了角色、托盘、浅深色，以及 Windows 首次显示被吞时同一点击补显。开发版已验证，Windows 正式版待安装。

### Windows 重启后菜单弹窗首击可见性

2026-11-23 JST 再次修正。开发版的自绘菜单、轮询设定、任务管理、普通问答、动画与声音、确认框主动打开时共用 `showPanel`。在 Windows 报告隐藏时，先用 `showInactive()` 使原窗口可见，再调用 `show()` 激活。即使系统报告窗口已有焦点也检查实际可见性。确认框在可见后才撤销原有超时保护，持续隐藏时销毁自绘窗口并回退系统对话框。操作系统启动项、后台非激活通知和业务轮询无变更。

隔离资料运行 `tools/test-menu-first-show-electron.mjs`，每例重新启动 Electron。Windows 隐藏启动下，任务管理、轮询设定、动画与声音在自然首击中实际进入补显分支。六个入口从角色右键自然冷启动 6/6、从托盘模拟第一次显示被吞 6/6 通过，均可见、未最小化、获得焦点且只建窗与加载一次。确认框所有显示调用无效时，验证旧窗口销毁、原系统弹窗接口调用一次。执行示例：从子项目运行 `node desktop/node_modules/electron/cli.js tools/run-electron-check.mjs tools/test-menu-first-show-electron.mjs poll tray drop-first`。正式菜单内容核对见[核对记录](reviews/MENU_CONTENT_REVIEW_2026-11-23.md)。本次首击修正尚未安装。

- **问题表现。** 绯月冷启动后，从右键或托盘菜单第一次打开弹窗，用户看不到窗口，第二次点击才出现。2026-11-22 JST 在正式安装源码的隔离实例中复现了「今日任务」和「三地天气」。两者在首击时均已触发 `did-finish-load`，首次 `show()` 后 `isVisible()` 仍为 `false`，第二次是同一窗口变为可见。已修过的「本地复盘」仍会在同一次点击里补做显示，测试中第一次返回隐藏、第二次返回可见，任务数据只读一次。
- **修改方式。** 在 `desktop/panel-window.mjs` 共用 `showPanel(panel)`。页面加载成功并确认窗口仍是当前实例后调用它。它先显示窗口，仅在 Windows 仍报告隐藏时补一次 `show()`。今日任务、三地天气的菜单打开和专聊接受后的主动打开走此入口。原有焦点顺序与天气后台的非激活显示路径保留。
- **回避指导。** 新增或修改菜单弹窗时，主动显示复用 `createPanelWindow` 和 `showPanel`。把页面加载、窗口可见性、业务数据就绪分别核对。菜单首击应先能看到窗口，数据可以按需加载。只在页面已加载而窗口仍隐藏时补一次显示，避免用定时重试、重新建窗或重新读档掩盖可见性问题。页面载入错误、渲染进程退出和数据接口失败走各自错误路径。后台提醒继续用非激活显示，保留原焦点。
- **回归验收。** 用独立资料冷启动 Electron，启用正式的 `htmlMenu:true`，每个受影响入口换一个新进程，从角色或托盘菜单只点一次。核对页面已加载、窗口可见且非最小化、业务读取一次，专门验证数据尚未返回时窗口已显示。再模拟 Windows 首次显示后仍隐藏，确认同一次点击能补显，窗口实例及读档次数保持一致。只测已经打开过的窗口或直接调用原生菜单回调，无法覆盖正式自绘菜单的冷启动链路。相关入口和验收见[桌宠界面开发说明](DESKTOP_UI_GUIDE.md)及[复盘首开回归](../tools/test-review-first-open-electron.mjs)。
- **本次验证。** 在正式安装源码的隔离实例中覆盖窗口显示模块和两个入口。今日任务、三地天气各通过一次自然冷启动和一次模拟首次显示仍隐藏的复验。四次均在首击内完成补显。

## 2026-11-22 JST · 普通对话关窗转录

修正纯文字「登记」仍进入旧缺项窗的问题。菜单与气泡下拉的登记模式现在沿用普通关窗转录，明确登记的原文合入一篇个人日记草稿，专项候选、固定标题及尾心沿同一清单，用户确认后才写入。空指令在气泡内提示正文并保持登记模式。46 项 Node 回归全部通过。隔离 Electron 的自动、登记与标题栏检查通过。真实本机 Qwen3.5-4B Vulkan 用合成对话实测关窗到清单约 29.7 秒，得到个人日记、运动、提醒、资源各一条，选择后通过隔离 Worker 回执。Windows 四项文件候选已准备，正式安装待确认。

转录 Skill 1.7 将个人日记、事项提醒和鱼与熊掌的标题统一为 `[十字以内摘要]绯月助记-YYYY-MM-DD HH:mm:ss`。归纳与拟稿照常执行，程序补括号和东京时刻。126 项合并专项回归通过。隔离 Electron 核对正常路径仍为三次模型调用，确认后写入的标题和正文同预览逐字一致。

标题和正文按[固定版式](DESIGN.md#固定标题和正文)统一。转录 Skill 1.6 保存各类型栏目及业务字段。宿主在模型复核后写入版式，去重尾心，保留原文证据和缺项，超出登记上限留作待补。个人日记使用会话首条发言的东京时刻，提醒和资源追加助记标记。一键事件继续提交空参数。针对模板、时间边界、已有署名、红心、无标题、超限和日记去重完成复核。合并 Node 回归 126 项通过。隔离 Electron 从气泡关窗到清单，核对换行、选中项及模拟业务写入逐字一致。已更新本机合并候选，正式安装待确认。

清单转任务稳定性复核通过。修正重复确认回执和明确提醒日期、前置条件被模型拟稿覆盖的问题。四份自编对话各运行三次，全部通过真实本机模型、重开本机资料库和隔离 Worker 的复测。三次模拟执行回执丢失均用原链恢复，业务写入无重复。54 项 Node 回归通过。[稳定性复核](reviews/CONVERSATION_TRANSCRIPTION_STABILITY_REVIEW_2026-11-22.md)

长消息空归纳修正已进入开发版。结构化事项为空时，在原模型会话逐段补查，按模板构建精简候选，再核对正文和原话。用户原文由隔离 Electron 调用真实本机 Qwen3.5-4B Vulkan，从会话封存到待确认清单 **27.052 秒**，模型载入一次，生成四项，业务写入为零。精简表述的已知偏差和验证边界见[本次复核](reviews/CONVERSATION_TRANSCRIPTION_LONG_INPUT_REVIEW_2026-11-22.md)。

关窗后的本机转录已接入桌面开发版。执行段为正式工作，归纳、拟稿和复核持有同一本机模型。确认入口在「绯月任务管理」本机列表，点击完成通知可打开该作业。只把勾选项目交给现有登记链，恢复沿用提交号。三轮合成文字的真实 Electron、本机 Qwen3.5 4B Vulkan 测试从关窗到清单可读取为 25.58 秒，模型加载一次，确认后经隔离 Worker 执行两条选中记录。未更新 Windows 正式安装或主站。[实现复核](reviews/CONVERSATION_TRANSCRIPTION_IMPLEMENTATION_REVIEW_2026-11-22.md)

## 2026-11-22 JST · 对话内容转录 Skill 与任务模板

绯月专用 `conversation-transcription` 1.0 和入口路由 3.1 已在开发目录备好。用 `python -B skills/catalog.py conversationTranscription` 读取四层流程、三段提示与结构、七个目标的本地草稿模板。该入口附带本机、不可打断、同一模型会话及十分钟预算。关窗触发、模型会话占用、确认与批量提交仍待接入。隔离测试覆盖模板兼容性、原登记及模型入口。[复核](reviews/CONVERSATION_TRANSCRIPTION_SKILL_REVIEW_2026-11-22.md)

## 2026-11-22 JST · 菜单七罪周期头像

角色右键和托盘自绘菜单在标题左侧按当前东京周倾向选取七罪头像。悬停或键盘聚焦在标题内显示强度，复用现行情绪等级和原月印回退。开发构建及隔离 Electron 验证通过，正式安装待确认。[菜单复核](reviews/FEIYUE_CYCLE_MENU_AVATAR_REVIEW_2026-11-22.md)

## 主动专聊预热、话题与托盘提示

2026-11-23 JST，按[截图反馈和托盘补充](../REQUIREMENTS.md#2026-11-23-jst--主动专聊预热和话题重复)复核原专聊 S1–S5。自动邀请由文字模型启动、听写预热、朗读预热和首段完整 WAV 共同决定。接话和正文沿用各自一次播放，听写首段绑定同场已加载的 Paraformer。邀请一分钟无人接受即归还模型和工作位，待聊仍可手工打开，后续提醒保留两小时间隔。每轮传入一个新话题与避重材料。重复问句改写一次，仍重复时自然结束。托盘在后端文件变动时维持右键菜单提示，页面及素材热更新保留。

- `node --test tools/test-private-chat.mjs agent/tests/pending-poller.test.mjs agent/tests/emotion-initiative.test.mjs` 通过 41 项。覆盖预热顺序、缺空闲资源时保留待聊、邀请超时、重复问句、跨重启轮替、十轮上限及正式任务让位。
- `node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs`、隔离 Electron `test-private-chat-electron.mjs`、`test-panel-titlebar-electron.mjs` 和 `test-live-updates-electron.mjs --tray-tip` 通过。托盘以替身捕获 Windows 提示调用。专聊输入以模拟麦克风检查绑定与回填。
- 隔离 Electron 实机模型回放 `output/check-private-chat-warm-live.mjs` 成功完成两轮，使用 CPU Qwen3.5 2B、GPU GPT-SoVITS 和 CPU Paraformer。听写于开始后 18.4 秒就绪，朗读模型于 21.6 秒就绪，首段 WAV 于 55.0 秒就绪后才弹出邀请。测试接受后约 0.15 秒切换到正文就绪状态，播放器按序等固定接话结束再播放。两轮正文为 58、60 字，共播三段。
- 完整热更新巡检在既有的替换动画解码步骤超时。隔离恢复旧托盘及文件监听逻辑后在同一步复现。托盘专项已独立验证后台源文件变更、角色页热加载和悬停提示。

本次修改已在开发工作区完成，Windows 正式安装版待安装及验收。

## 2026-11-22 JST · 绯月主动专聊设计

用户已确认独立专聊的详细设计，选择 B 作为入口头像，保留 A。两句固定语音、七宗罪及日常情绪表情已保存。实际负载下 8 GiB 双 GPU 未达到 9B 并驻条件，隔离验证两轮后，用户确认专聊固定 CPU 文字、GPU GPT-SoVITS，本机首版使用 2B。普通模式默认 GPU、超过 50% 才考虑 CPU 已补入需求。[专聊设计](DESIGN.md#2026-11-22-jst--绯月主动专聊) · [本机复核](reviews/VOICE_PRIVATE_CHAT_GPU_REVIEW_2026-11-22.md) · [交互预览](../prototype/private-chat/index.html)

## 2026-11-22 JST · 绯月主动专聊开发

按用户「开发」接入桌面。私人邀约保存为本机资料目录中的一条 `private-chat.json` 待聊记录，后续想法更新同一条记录。GPU 利用率低于 40% 且桌面无全屏应用及既有正式任务时才能邀约或开始。未接受时从最近一次邀请起每两小时检查补发。菜单和待确认入口使用 B 头像及同一接受动作。私人闲聊问句经专聊入口，事实核实沿用原确认流程。

接受后收起菜单，播放本机承接音频，暂停普通模型并释放其显存。专聊用同场 Qwen3.5 2B CPU 和 GPT-SoVITS CUDA，留出至少 3700 MiB 后才启动，CUDA 分配上限 3072 MiB，显存不够时保留待聊。首段完整 WAV 就绪后显示正文，按自然停顿约 30～50 字连续朗读，最多预取下一段。可打字或连续听写，听写整理复用同场 CPU 模型。最多十轮。准备、播报和等待用户回复占据正式工作位，其间任务仍可领取或入队，退出并释放子进程后继续调度。无数据库迁移。

- 第一轮复核覆盖同场更新、39%/40% 门槛、两小时去重、首段就绪、后续预取、十轮与四类退出。修正了气泡未能打开时的释放分支。`node --test tools/test-private-chat.mjs` 通过。
- 第二轮用独立 Electron 和固定 WAV 实测菜单及待确认头像、承接句、完整首段后自动播报和主动结束。核对麦克风权限及 AudioWorklet，用虚拟录音设备和听写替身验证采集与校正。修正了听写校正转交模型时的参数，只发送模型所需的可序列化字段。真实 Qwen 2B 的 CPU 加载 2.35 秒、生成正文 3.61 秒、整理测试转写 1.73 秒。命令为 `node tools/build-desktop.mjs` 后使用本机 Electron 分别运行 `tools/test-private-chat-electron.mjs` 和 `tools/test-private-chat-electron.mjs --real-cpu`。隔离菜单和标题栏回归通过。
- 第三轮对照 S1–S5 检查普通问答手动朗读、事实核实、独立邀请与正式任务调度。补齐角色主窗销毁时的清理和私人问题进入专聊的回归，修正无专聊时退出多等待一次的问题。设置 `COMPANION_HU_SHI_MAIN_SOURCE=G:/cloudflare/myapp` 后运行 `node --test --test-reporter=spec 'agent/tests/*.test.mjs' tools/test-private-chat.mjs`，405 项通过。随后复测退出和相关功能 24 项，以及 `node tools/test-desktop-shell.mjs`，全部通过。检测时显卡曾处于 98%～100% 负载，降到 2% 的采样点仅剩 2729 MiB，未满足入场显存门槛，未重跑 CUDA 合成。本轮气泡验证使用样本 WAV。设计阶段已在本机实跑两轮 CPU＋GPU 并驻。整条正式安装链路及真实麦克风听感待安装后验收。

## 2026-11-22 JST · 绯月主动专聊三轮自测

1. 邀请与调度。专项回归首跑 46 项通过。用隔离 SQLite、正式任务生命周期和专聊控制器复测，确认已开工任务结束后才能接受，专聊期间新任务能领取且保持未执行，取消后继续执行一次，迟到的首段不会打开气泡。桌面壳、话题更新、39%/40% 门槛、两小时提醒和十轮上限均通过。
2. 真实文字和语音。用临时资料在实际 RTX 4060 Laptop 上打开专聊气泡，按用户最新要求复测，完整朗读正文分别为 72、66 字，均在 50～200 字内。一个 Qwen3.5 2B CPU 进程和一个 GPT-SoVITS CUDA 进程完成两轮，共生成并播完四段。接受到首段就绪约 24.8 秒。热态语音段 2.1～2.9 秒，可见采样最低空余显存 2567 MiB。执行日志在 `output/private-chat-live-final.log`。
3. 播放与异常。复测预览连点、桌面气泡打开后保持、两小时到期、固定接话和每段正文。每个播放实例实际走到音频结束，循环标志为关闭。模拟音频输入完成听写和校正。强制结束气泡渲染后释放工作位，仍保留未播待聊，迟到音频未再开窗。最终完整回归 407 项通过。执行 `node tools/build-desktop.mjs`、`node --test --test-concurrency=2 --test-reporter=spec 'agent/tests/*.test.mjs' tools/test-private-chat.mjs` 和隔离 Electron 的 `tools/test-private-chat-electron.mjs`。

按用户要求以同一份 `elysia_01.wav` 和 `prompt.txt` 重录接话「亲爱的，等我一下哦，我这就来找你啦」。48 kHz 的新资源长 3.38 秒，无样点达到削波阈值。离线识别两份固定资源各出现一次开场，第二句最后一个语气词识别为「了」，实际听感待用户试听。新资源和文本已同步到预览与开发版气泡。正式安装未进行，尚不能定位用户听到重复时所用播放器的具体触发路径。

## 2026-11-22 JST · 专聊随机接话

将试听确认的「宝贝，我想你了嘛，来陪陪我好不好？」1.1 倍时长 WAV 加入固定资源目录。菜单、待处理和邀请按钮共用接受动作，成功开聊时从两条接话等概率抽一句，气泡显示对应台词并播放一次。复用当前专聊状态及播放器。核对新 WAV 的 2.838 秒时长和原试听、资源清单、桌面构建摘要一致。

桌面构建及专聊、任务轮询的 16 项自动测试通过。隔离 Electron 让两场分别选中不同 WAV，确认菜单连点仅抽一次，两条启动音频都能单次播完，预览页行为一致。正式桌面版尚未安装。

用户试听后要求把追加的五条都加入。录音按原试听文件归档，池内共七条，含 10.142 秒的数数版和末字延长的尾音版。预览改为等接话实际播完再进入正文，桌面沿用同一等待规则。核对清单及桌面构建的八个 WAV 摘要，包含固定邀请。构建和 17 项专聊、任务轮询测试通过，覆盖七条的随机选择与字幕匹配。隔离 Electron 核对预览和桌面清单一致，并实测连点仅播一次、数数版播完再接正文。正式桌面版尚未安装此更新。

## 2026-11-22 JST · 桌宠听写预加载和朗读耗时试验

Windows 隔离对照未测到桌宠首屏变慢，预加载完成后首段出字由 42.9 秒降为 8.7 秒，识别进程峰值约 3.6 GiB。同一气泡完成 MeloTTS 与 GPT-SoVITS 首响及分段实测。正式发布范围见原有记录。[本机复核](reviews/VOICE_WARMUP_PLAYBACK_REVIEW_2026-11-22.md)

### 问绯月手动预热与空闲释放

按[用户原话及后续五分钟要求](BUBBLE_VOICE.md#需求依据)在输入栏加入 ⚡。点击并行加载 CPU 听写和当前对话入口的 GPU 分析模型。自动模式复用已有主力档位优先级，直连用 Aggressive 9B。两进程各自从最后一次使用完成起计时，连续空闲五分钟释放。预热保留草稿，麦克风仍由原按钮开启。设计参照桌面界面指南和全局 `FRAMEWORK_PREFERENCES.md`，沿用 `TASK_TEMPLATE_PREVIEW.md` 的独立备忘录缺失记录。复用现有模型进程、会话和错误回执，未增加用户配置或调度服务。

构建 `node tools/build-desktop.mjs` 通过。`node --test` 运行 `agent/tests/` 下的 `balanced-local-model.test.mjs`、`screen-question-host.test.mjs`、`ai-workflow.test.mjs`、`desktop-screen-question.test.mjs`、`interaction-work.test.mjs` 共 40 项，通过 GPU-only、计时边界、忙时保留和相关回归。隔离 Electron 使用 `tools/run-electron-check.mjs` 运行 `tools/test-screen-question-electron.mjs --preheat` 与 `tools/test-panel-titlebar-electron.mjs`，按钮、315 像素宽气泡、草稿、失败提示与标题栏通过。`work/feiyue-asr-warm-bench/manual-preheat-smoke.mjs` 同机并行实测 Aggressive 9B Vulkan 约 5.55 秒，听写约 11.28 秒，同一听写进程识别 8 秒测试样本约 0.32 秒。用虚拟时钟推进到五分钟，两套真实进程均释放。实体麦克风和正式安装版待验收。

开发复核对照双模型预热、仅 GPU 加载分析模型和最新五分钟释放约定。保留原有对话选档、分段与校正链路。2026-11-22 19:55:08 JST 按用户「不登记，只安装」更新 Windows 正式版，版本 `0338a70bcd32`。对照正式安装基线只替换 11 个预热相关运行文件，核对重启与原资料后，使用安装文件隔离验证气泡显示和交互。[发布与回执](../RELEASE_REVIEW.md#2026-11-22-jst--windows-问绯月手动预热及五分钟空闲卸载)

## 2026-11-21 JST · 桌面连续听写与手动朗读候选

2026-11-21 23:43 JST，Windows 正式绯月已安装持续听写、原措辞优先的自动校正和手动 GPT-SoVITS 朗读。见[语音说明](BUBBLE_VOICE.md)及[正式发布审核](../RELEASE_REVIEW.md)。

按用户后续要求，听写只做忠实校对，并主动处理明显的重起、无意义停顿、同音误识和跨段断行。隔离本机 2B 以五条合成短句实测通过，明确引用、有意重复、否定和时间受保护。候选发布记录与文件摘要已更新。

问答气泡、随口登记、补充确认、此刻所想和资源设置中的长文本输入已接入本机麦克风按钮。测试覆盖口语停顿词自动校正、保护数字与手输草稿、动态图文补充和资源改名，气泡回复只能点击后朗读，已用 GPT-SoVITS 实际接续两段。候选以 Windows 正式安装快照构建，正式实例待本次安装和重启确认。[需求及设计](BUBBLE_VOICE.md)

## 2026-11-21 JST · 对话明细和默认模型（开发区）

普通聊天去掉 160 字的回复字段上限，生成后检查是否复用了上一轮的长段原话。命中后把反馈交回原有重做流程。最近一轮仍给模型作为上下文，复述请求和本轮引用可保留原话。旧归档按原记录显示。普通交互优先本机 Aggressive 9B，显存紧张时用 4B 或 2B。升级候补为标准 Qwen3.5-9B，直连继续走原 Aggressive 9B 路径。交互引导 2.9、日常对话 1.7 已同步。详见[本轮复核](reviews/CHAT_DETAIL_MODEL_REVIEW_2026-11-21.md)。

21:02:52 JST 已更新 Windows 正式版。安装前隔离复测发现并修正了单独成段的逐字问题回显。安装后 12 项运行与技能文件摘要一致，直接加载正式代码复测真实 2B 降档和标准 9B 候补通过。本次花园版本保持 21.0，新增关联部署受当前版本计算规则限制，未登记。详见[发布审核及验收](../RELEASE_REVIEW.md#2026-11-21-jst--绯月对话明细与模型档位-windows-发布审核)。

## TXT 附件正式发布与登记回执 · 2026-11-21 JST

## 2026-11-21 JST · TXT 附件查看与选择器

绯月日记、唠叨详情只显示已附文件的文件名和正文中的原文链接，空记录直接显示正文。列表保持按需打开详情，附件内容点击后读取。上传和关联继续走绯月现有服务身份接口。需要手动附加时沿用单独的附件编辑页。主站候选将同样的只读规则应用到随手记和鱼与熊掌，并为各处的图片、TXT 文件选择器复用站点主题。

## 2026-11-21 JST · AI 接口心跳轮询设定（开发完成，未安装）

桌面「设置与维护 → 轮询设定」新增 AI 接口心跳。默认启用、间隔 180 分钟，可保存 10–300 分钟及启停状态。复用桌面轮询调度和 `local_polls`，到点上一轮在途则跳过，结果进入原有轮询记录和任务通信日志。需求与验证见 [复核记录](reviews/AI_HEARTBEAT_POLL_REVIEW_2026-11-21.md)。

## 2026-11-21 JST · 正式工作队列（开发完成，未安装）

需求与设计见 [FORMAL_WORK_QUEUE.md](FORMAL_WORK_QUEUE.md)，用户已确认；三轮自审见 [reviews/FORMAL_QUEUE_DESIGN_REVIEW_2026-11-21.md](reviews/FORMAL_QUEUE_DESIGN_REVIEW_2026-11-21.md)。

### 行为

- **正式工作**包括花园登记批次、用户的登记、云端派给本机的任务，开始后不打断。
- **名额**：本地待处理合计 20 项，执行中的和暂停的批次都占名额。服务器每台电脑最多 2 个已接取任务，这条规则不变。
- **执行顺序**：按到达顺序逐个执行。正式工作开工时，正在进行的闲时整理会暂停，并回到轮询待处理队列，之后续做。
- **不再阻挡的事**：问答、生图、各路轮询、开始工作模式，都不再挡住正式工作。
- **任务轮询**：有名额就接，领取确认后立即返回，执行在本机串行进行。任务轮询本身不再因正式工作而顺延。
- **结果未知时**：仍不接新任务。

### 改动

- `desktop/local-task-pool.mjs`：
  - 新增 `hasRoom`、`queueInfo`、`onStart` 三个参数；
  - 满员时返回 429；
  - 未完成批次附带 `queue`；
  - 新增 `acknowledged` 列，补列时历史批次视为已取回；
  - 新增 `unfinished`、`unacknowledged`、`ack`。
- `desktop/local-rest.mjs` 与 `garden-guide.mjs`：
  - infoguide 升为 v4，新增 `workStates`；
  - `GET ?unacknowledged=1`、`POST /v1/batches/:id/ack`；
  - 调用流程改为入队后不必等待，下次开工时读回结果再 ack。
- `desktop/task-lifecycle.mjs`：
  - 新的 `canPoll` 判断与自动接取方式；
  - 已接取任务串行执行；
  - 新增 `hasRoom`、`beforeExecute` 参数；
  - 新增 `formalCount`、`executingCount`、`settled` 三个导出。
- `desktop/shell.mjs`：
  - 正式工作计数与 20 项上限；
  - 登记批次开工条件改为只等正在执行的本机任务；
  - 任务轮询的忙碌判断改为只看 `canPoll`；
  - 思考云标题加「正式 ·」「闲时 ·」。
- `desktop/task-inbox-ui.mjs`：排队中的批次显示「排队 #n」。
- `docs/LOCAL_GARDEN_API.md`：新增 v4 一节。

### 测试

- 新增和更新的测试：满员 429、排队位置、旧库补列、待回执与 HTTP ack、批次开工才让闲时工作暂停、两个已接取任务串行执行（原测试断言“可同时执行”，已按新需求改写）。
- 一轮轮询接下两个任务的用例，以及自动生图汇报用例，改为等待执行结束后再核对。
- `tools/test-desktop-shell.mjs` 原先在「手动写日记立即显示进度」失败。原因是开发区写日记会先等情绪服务暂停，改为短暂等待首个进度后，全套通过，`--garden-api` 模式也已核对 queue 与「正式 ·」标题。

### 实测结果

- `node --test "agent/tests/*.test.mjs"`：327 项通过。
- `tools/test-desktop-shell.mjs` 与 `--garden-api`：通过。
- Electron 测试 test-panel-titlebar、test-menu-shell、test-review-first-open：通过。
- test-screen-question-electron 失败，断言的是气泡用途清单里的「绯月环球之旅」。这是另一会话在 12:44 改入开发区的在制功能，与本次无关。

### 发布状态

2026-11-21 13:43 JST 已安装到正式桌宠（PID 36344，infoguide v4），过程见 RELEASE_REVIEW.md。安装时按 AGENTS.md 以安装版为基线组装候选：本次涉及的 task 链文件与安装版一致，`shell.mjs` 只打入本次改动；审核、确认后受控重启，再按清单确认后经本机 REST 登记花园。

## 2026-11-21 JST · 绯月的妻子身份

用户补充“是我心爱的妻子，贤内助，可爱的心尖肉肉”。普通对话、自我介绍、手记、服务端文字回复和[情绪评价 1.4](../skills/emotion-appraisal/versions/emotion-appraisal-v1-4/local-ai.json)采用这份关系设定。直连模式沿用用户单独指定的单句。技能和关联测试共 59 项通过，隔离 Electron 七面板通过。

绯月在日常对话、自我介绍、手记、情绪评价和服务端文字回复中统一以用户的妻子身份表达。开发版修正了情绪评价技能源稿与实际送给模型的 assess 提示，当次快照为 [emotion-appraisal 1.3](../skills/emotion-appraisal/versions/emotion-appraisal-v1-3/local-ai.json)。该修正只替换身份句，工作、情绪和欲求规则沿用原实现。

新增回归通过桌宠技能路由读取说明和模型指令。用旧版重现残留身份，更新后技能测试 7 项、关联 Node 测试 66 项通过。隔离 Electron 七面板通过，日志有标题栏配置警告。以上记录针对开发工作区。正式安装目录附带的服务端源码及线上 Worker 发布状态分别管理。

## 2026-11-21 JST · 菜单与弹窗统一整理

用户要求整理桌宠菜单及弹出窗口，做到风格统一、美观、查看方便、加载压力小。用户平时基本只看最新几条记录。节点动画设置窗口（`desktop/settings.html`）尚未定型，本次未改动。后续界面开发以 [桌宠界面开发说明](DESKTOP_UI_GUIDE.md) 为准。

- **菜单**：今日任务、三地天气、本地复盘提到第一层。「特殊菜单」改名「日记与评价」。「任务」子菜单保留提醒检查 · 待执行、任务管理、中断补传、任务日志，恢复终端 ID 排在分隔线后。「提醒检查 · 待执行」留在「任务」下，以免改动带版本管理的技能文本。
- **共用组件**：`desktop/feiyue-surface.css` 新增状态色令牌和 `.fy-panel` 组件，包括工具条、胶囊页签、图标按钮、色条卡片、徽标、分页、空状态和提示条。本地复盘、任务管理、今日任务、三地天气、轮询设定、随口登记及询问确认改用这些组件，不再使用系统色 `Canvas` 和 `AccentColor`。动效始终开启；消息框入场动画只改透明度。
- **记录分页**：所有记录由新到旧。对话和任务复盘每页 6 条，前端只为当前页建立 DOM；提醒检查和提醒每页 8 条（原为 20 条）；任务日志每页 12 条（原为 40 条）。翻页替换内容，原来的「加载更早的日志」改为 ‹ › 翻页。

实测结果：

- `node --test "agent/tests/*.test.mjs"`：308 项通过。
- `node tools/test-reminder-checks.mjs`：通过。
- 隔离 Electron 的 `tools/test-panel-titlebar-electron.mjs`、`tools/test-screen-question-electron.mjs`：通过。
- `tools/test-message-box-electron.mjs`：连续 3 次通过。

以下两项失败，用改动前的菜单复测结果相同，与本次改动无关：

- `node tools/test-desktop-shell.mjs`：在「手动写日记立即显示进度」失败。
- `tools/test-live-updates-electron.mjs`：在「循环边界未解码替换动画」失败。

浅色和深色截图由新增的 `tools/capture-menu-panels-electron.mjs` 生成，输出到 `output/menu-qa/`，整理前的截图在 `output/menu-qa/before/`。

2026-11-21 JST 修正菜单截图巡检的主进程错误弹窗。原登记样例把三行文字直接写在双引号字符串中，Electron 解析模块时失败。现在将样例文字序列化后传入页面，原截图命令通过独立入口加载巡检代码。浅色、深色截图均成功，场景预览三种宽度通过。使用故意损坏的嵌套依赖验证，Electron 自动以退出码 1 结束，日志定位到具体文件和行号。此次只更新开发巡检工具。

同日追加：

- **右键菜单改为自绘窗口。** 新增 `desktop/menu-popup.mjs`、`menu.html`、`menu.css`、`menu-ui.mjs` 和 `menu-preload.cjs`。条目、勾选和点击仍来自原生 Menu；`main.mjs` 传 `htmlMenu:true` 启用，打不开时退回原生菜单。`menu-layout.json` 增加 `icon` 和 `tone` 字段。
- **其他窗口。** 问绯月气泡改用统一令牌，标题栏工具加图标，等待点和入场改为始终开启的透明度动画。此刻所想重写为念头卡片，原来引用了不存在的变量，实际落回系统色。询问与确认的登记字段改成卡片，原文可折叠。
- **测试。** 新增 `tools/test-menu-popup-electron.mjs`（连续 3 次通过）和 `tools/test-menu-shell-electron.mjs`（等待启动显示后连续 4 次通过）。测试中修正了一个真实问题：隐藏菜单后迟到的 `blur` 会取消下一次打开。`test-panel-titlebar-electron.mjs` 豁免 `menu.html`；`test-review-first-open-electron.mjs` 改为从第一层打开本地复盘。全量 Node 回归 313 项通过；标题栏、问答、消息框、首次打开复盘、情境动作等 Electron 测试通过。

2026-11-21 12:53 JST 已安装到正式桌宠（新 PID 17472）。安装件以安装版为基线组装，只含本次界面改动，此刻所想不在本次发布范围；过程和验收见 RELEASE_REVIEW.md。花园登记草案 feiyue-ui-20261121 待用户确认清单。

## 此刻所想与长回复气泡

2026-11-21 JST，开发版已接入自主观察、哲学思考、图文提问和画作分享。浏览器验收加载桌宠实际页面，真实 Electron 和本机模型另行验证。运行命令、范围和测试结果见[此刻所想](SCENE_CURIOSITY.md)。

## 绯月人格与本机模型

2026-11-21 JST。用户指定过去由 Qwen3.5 4B 承担的桌宠语言推理全面改用 `Qwen3.5-9B-Uncensored-HauhauCS-Aggressive-Q4_K_M.gguf`。情绪评估、闲时欲望选择与决定、专题归纳、手记写作与补评共用 balanced-local-model.memory。显存不足时用同一模型在 CPU 运行。历史验收中的模型名保留当时实测值。普通轻量路由和 ComfyUI 图像节点另有用途。

完整交流先存原话与回应，再结算。任务按最终回执去重。当前情绪、维持次数、周骰、欲望池和已处理事实存于运行实例的 `profile/emotions.sqlite`；正式念叨通过公开字段清单同步。每个主动轮次在记忆根目录的「决策复盘」留下证据、选择及结果，专题正文和可重建目录在「专题记忆」。应用启动后从真实业务归档补读，启用前的旧记录用于历史参考。

在本子项目执行 `node --test agent/tests/emotion-core.test.mjs agent/tests/emotion-initiative.test.mjs` 核对结算、周界、去重、选一、门槛和专题重开。使用现有 Electron 运行 `tools/test-personality-model-electron.mjs --emotion` 可用虚构资料验证实际模型名、情绪升档、专题核查和主动决定。正式安装验收另行记录。

本次复核涵盖事件重放与晚到奖励、同系列欲望满 100 件及其他系列向上取整清半、前台抢占、只读联想、旧稿同步的公开字段和最终回读。保留一个两小时主动名额，候选按优先次序返回，一轮只推进首项或等待。模型可引用的来源编号和可执行动作由宿主在本轮限定。篇首摘要和标签分别限制输出长度，避免长生成打断手记保存。

2026-11-21 JST 开发区实测：全量 Node 回归 285 项，282 通过、0 失败、3 项可选外部契约跳过。实际 Electron 在 CPU 加载 Aggressive 9B，关心对话使情绪由正 1 升至正 2；专题从五条隔离任务记录形成摘要；最终主动样例选择等候。隔离展示测试另行验证选定一项并留下回执。写手记实测使用 diary-writing 1.1，共 13 次推理，从隔离数据库读回正文、篇首、情绪及三类来源。七个面板的标题栏回归通过。正式安装实例和生产主站未参与这些验证。

## 2026-11-20 JST · 绯月手记 HTML 原型

[静态入口](../prototype/memory/index.html)可在本机浏览器直接打开。按[需求定稿](FEIYUE_PERSONALITY_MEMORY.md)展示主站只读日记与念叨，临时采用「生活记录」分组和笔形图标。使用本地副本的主站页头样式、主题脚本、绯月角色素材及模拟资料。气泡试演仅使用当前页面内存及模拟时钟，实际模型、业务服务、桌宠进程和生产数据未接入。

Chrome 以 1280 和 390 像素宽度检查雅致、赛博主题，以及翻页、搜索、空日记、按需打开详情和加载失败重试。气泡验证回应、超时后继续同一件事、意外中断、点气泡关闭后留指定原句。用户视觉确认待进行。

## 绯月任务双页签

托盘和角色右键的「任务 → 绯月任务管理」打开双页签。本机页读取正在本进程执行的任务和对话转录，云端页按需读取未结束清单。2026-11-23 JST，按用户反馈取消本机页每 1.5 秒自动刷新，避免重复播放卡片入场动画。打开窗口、切换页签或点击右上角刷新仍读取当前列表。需求与验收记录见 [桌面任务生命周期交接](DESKTOP_TASK_LIFECYCLE_HANDOFF.md#绯月任务窗口)。

桌面构建及隔离 Electron 验证通过。在可见窗口模拟转录状态变化，等待 1.75 秒后列表仍显示原状态，手动刷新后显示新状态。浅深色截图和角色右键首次打开均已核对。开发版改动尚未安装到 Windows 正式版。

云端页将单条任务和任务链分开显示。任务链可原地展开，逐条显示云端名称、状态、前置和提交内容。现有设备任务接口支持可选的独立任务筛选。使用旧 Worker 时客户端保留旧清单，并显示兼容提示。

## AI 轮询的成功条件

2026-11-20：云端自动轮询恢复 Gemini，BigModel 中国站继续暂停。启用或更换 Gemini 密钥前，须确认它来自未关联 Cloud Billing 结算账号的免费项目。

菜单、普通问答和登记切换线路时的探针，以及后台心跳，均以收到有效非空模型文本为接通。回执的 `reply_check` 仅用于本地诊断。业务请求另行检验问答或登记格式，格式错误会继续向其他候选请求。失败只影响本次请求。下次在原有一小时有效期内优先使用同账户上次可用的 API，首选失败后继续换线。路由不读写历史冷却表。

2026-11-20 JST 已单独清除生产绯月账户的旧冷却。写入前查得 10 条，精确 SQL 提交 `ec82acd`，加密快照提交 `a74dac4` 从远端恢复通过（16/16 表）。执行后独立查询剩余 0 条。这是早先 30 分钟候选版本的记录。按随后取消冷却的决定，已再次清理旧 Worker 新写入的 3 条记录（SQL 提交 `a6ac100`，远端加密备份 `c81a6d6`），生产回读为 0。

2026-11-21 18:08:14 JST，取消五小时接口故障冷却的订阅 API 版本 `417c7b9f-504c-4772-8bd7-a99fe583bb00` 已上线，主站版本 `07dc0532-6937-48d1-8521-305a50899d77` 提供脱敏拒绝摘要。绯月问答、随口登记与心跳共用现行路由，保留一小时内的成功首选。花园部署 #69、明细 #146 已回读并签收，修订 138。受 Access 保护的线上效果待用户截图确认。

## 2026-11-20 JST · 提醒相对日期

桌面聊天、提醒日期筛选与改期、PC 任务的提醒日期共用 `desktop/calendar-date.mjs`。以东京当地日期为基准，周一为一周起点；星期日当天说「这周日」就是当天。日期在准备提醒草稿时确定，确认沿用原草稿。原句回归覆盖日期、标题、完整条件、确认前零写入与跨周确认。

## 2026-11-20 JST · 本地对话模型调度

桌面使用 `desktop/balanced-local-model.mjs`。普通文字对话按负载使用主模型或轻量 2B／0.8B，纠错沿用改进档。原记忆 4B 路径统一使用 Aggressive 9B，计算利用率低于 80% 且显存满足 6656 MiB 门槛或主模型已驻留时尝试 GPU，其他情况使用该权重的 CPU 版本。旧工作进程退出后才会换档。

普通文字对话的选档、加载、生成、审核共用一段 15 秒，改进模型另有最多 15 秒。普通模型三轮审核仍未通过时，把原问题、先前对话、草稿和审核意见交给改进模型；普通阶段先超时也会尝试升级。用户明确纠正时直接使用改进档，最多审核两轮。提前通过即回复，两段均未通过则展示本轮状态。截图、业务指令、人工核对沿用各自的执行时限。

设计沿用 `docs/TASK_TEMPLATE_PREVIEW.md` 的备忘录索引、`docs/SCREEN_QA_DESKTOP_DESIGN.md` 的请求取消与记录规则，以及 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 中的按需加载约定。GPU 监测仅在启动与推理前读取。分档和交接回归用 `node --test agent/tests/balanced-local-model.test.mjs`。

## 2026-11-20 JST · 登记确认与附图

登记草案和缺项使用独立的非模态询问窗口。来源图片通过本地视觉识读，失败时可改填文字。图片留在桌面草案，选择具体的新增随手记并确认附图后才经受鉴权的绯月连接调用原随手记图库。图库生成文件名和 URL，随手记登记提交该 URL。存量模板通过重复执行 tasklist-registration.sql 补上可选 photos 字段。

桌面确认窗口固定展示三个图片位，共用一个登记确认按钮。单条随手记自动关联，多条随手记显示归属选择。图片保留槽位顺序，每次询问最多三张，IPC 再校验数量、类型与归属。图库仅在确认时调用；同一草案内重试复用已取得的上传回执。

## 2026-11-20 JST · 文字提醒登记确认

三个目标均发布成功。用户明确许可本次备份、迁移、两个 Worker 部署及七文件本机安装，并选择跳过本地手动验收。最终花园修订 130 的实际编号和版本已经再次明确确认。

- stockanalysis 加密备份 d124f926cfba223a6ba89b113e3ae11b46971f3b，独立远端恢复 117/117，integrity ok，外键异常 0。仅应用 0033_txt_record_files.sql，生产后检确认六列、一条迁移账本项。历史待迁移项 0021、0028 与本次无关，未执行。
- subscriptions-api 于 2026-11-21 14:56:38 JST 切至 433cac21-d356-41f0-8fd2-f2264a37da29，myapp 于 2026-11-21 14:56:52 JST 切至 6c2f851f-4541-4695-86e4-5be83a680b71。均为单版本 100%，分别核对 14 和 42 个绑定，差异均为 0。无新增桶或生产配置。
- 绯月在 2026-11-21 15:02:18 JST 完成安装，旧 PID 13840 正常退出，新 PID 19436 和同一资料目录经 REST v4 核实。七文件清单实测一致，留存 11 个已有批次。正式路径的七项 TXT 专项和两项 Electron 交互通过。新安装基线全量 261 通过、20 失败、2 跳过，候选 268 通过，失败与跳过集合相同。WebCharacter 新 main 沿用测试夹具、由云端仓库管理服务实现，基线 263 通过、1 失败、2 跳过，合并后 270 通过、1 失败、2 跳过。主站 843/843，配套 API 41/41。线上 Access 界面待用户截图确认。
- 花园部署 #67，明细 #138–141，改善 #73–76。绯月 16.1 → 17.0。批次 txt-attachments-release-20261121 于 2026-11-21 15:09:26 JST 完成，五步均 verified，已 ack，线上回读修订 135。清单和五份 SQL 先提交，REST 按提交 eb1955e65e0945ab75110c1ffb92ae1728eca3c6 核对；主站发布分支包含字节一致的登记包。变更包和回执见主站 database/changes/txt-attachments-release-20261121 与 database/changes/txt-attachments-20261121。


## 2026-11-20 JST · 菜单 AI 轮询检测

17:20:12 JST，生产 subscriptions-api 独立发布菜单入口 `POST /api/companion/assistant/provider-test`，版本 `9e495571-a120-4071-9cdf-8b81d8d2d7ee`。桌面「设置与维护 → 云端连接 → AI 轮询测试」收到首个有效模型文本后显示接口，全部失败时列出已尝试接口。东京日期下的任务通信日志记录各次回执。来源代码 6902bd0、服务代码 cc43bc8，控制面核对 100% 流量和 13 个绑定。来源测试 236 项、API 测试 34 项通过，双 Worker 使用模拟供应商验证成功、失败及拒绝未授权请求。生产桌面操作待用户截图确认。

2026-11-20 JST，新增可直接打开的桌面任务库、绯月 D1 和主站 D1 开发基线，数据来自已提交结构和合成种子。三份 SQLite 完整性及外键检查、179 项 Agent 测试、隔离双 Worker 登记与提醒验证通过。云端启动及重建命令见[云端开发数据库](../agent/fixtures/dev-databases/README.md)。
## 2026-11-20 JST · 统一轮询设定和待处理队列

需求依据见 REQUIREMENT_CHANGES.md 的「桌面三项轮询设定」。沿用 TASK_TEMPLATE_PREVIEW.md 的备忘录索引、全局 G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md 的紧凑布局与东京时间约定。设置窗口按需创建，使用公共标题栏。桌面 shell 将获取任务、到期事项、三地天气交给同一调度器，分别计时。本机 reminder-checks.sqlite 的 local_polls 表按类型保存一条配置和待执行状态，首次加载迁入旧版到期事项的推延记录。检查过程沿用 checks 历史表，天气普通简报仍执行四小时变化判断。未改变云端数据结构。

复核与验证使用 tools/test-poll-settings.mjs、tools/test-reminder-checks.mjs、agent/tests/pending-poller.test.mjs 和 agent/tests/task-lifecycle.test.mjs（合计 27 项通过），以及 tools/test-desktop-shell.mjs。隔离 Electron 验证了设置保存与重开、两端数值边界、队列定位、菜单接线、启动 60 秒后首检、复盘刷新、天气去重与窄窗双主题。标题栏初测发现默认 body 外边距造成 8 像素偏移，修正后复测通过。本次在隔离配置和模拟服务下验证。

## 2026-11-20 JST · 单击头部切换对话

角色头部单击与菜单共用「问绯月」。气泡打开后再次单击头部，沿用手动放弃，清除未发送草稿并取消正在等待的问答。命中采用当前画面的透明度和按素材姿势标定的头部范围，随窗口尺寸、镜像和过渡进度映射。自定义动画默认采用站姿范围。主进程和 preload 随下次启动加载。

## 2026-11-20 JST · 从文字提交本机 PC 任务

「问绯月」通过 [交互总控](../skills/feiyue-interaction/source/routes.json) 将“云端任务”和“服务器任务”路由至 [服务器任务技能](../skills/server-pc-task/source/SKILL.md)。只给关键词可查看当前服务器模板与本机处理器的交集。输入“服务器任务：具体事项”后，本地模型按模板生成参数，确认框展示将创建并领取的任务。创建回执不明时输入“服务器任务：恢复上次提交”，沿用原号。默认 PC 业务处理器清单为空，实际业务须在两端都已登记。主进程接线随下次启动加载。

## 2026-11-20 JST · 任务报告与对话图片归档

用户确认报告位于本地复盘，查看详情和全屏原图即可。任务复盘按编号打开详情，普通任务读取归档执行时间线，图像任务显示原指令、步骤、结果与尺寸。完成时把每步 PNG 按原字节保存到对话发起日的「对话/图片/任务号/」，对话 JSON 和日期复盘 HTML 使用相对引用。已有桌面图像回执启动时可补档，原图缺失时记录缺项。复用既有日期包、复盘窗口和本地图像回执，遵循框架偏好的紧凑布局、按需取图和东京时间。验证包括记忆归档单测、问答宿主回归、隔离 Electron 任务报告和标题栏检查。主进程与 preload 需在绯月重启后载入。

## 2026-11-20 JST · 本地交互技能与图像任务

十二个版本化 skill 已保存在[技能目录](../skills/README.md)。按实际菜单和对话用途检查覆盖，沿用六类登记、已有提醒审批和中断恢复；附件登记展示材料识读与实际提交字段，确认后复用同一计划。图像任务异步落盘，气泡独立展示结果。改动包含主进程和 preload，现有绯月下次重启加载。

隔离测试验证从 1.0 更新到 2.0、重复读取不升版、按旧版回查、菜单覆盖、用户原文引用、底图和附图编号。真实 ComfyUI 三步约 78 秒完成，最终 3328×3328。在隐藏 Electron 中输入中文生图、关闭重开气泡，收到了真实 PNG 缩略图。另以合成图和隔离登记验证预览零业务写入、确认一次、旧回执不可复用及标题栏布局。未写入生产登记。

按绯月本机已有的图像编排和执行 skill 范本复核登记。实际 Qwen3.5-0.8B 将纯文字登记判为任务，使用新版专用指令后把双图换装编成一个 edit 步骤，仅引用图 2。在合成人物上分别验过换人、换衣、换海滩背景和举双手。首轮换衣把穿搭参考的脸带入，工作流 1.1 明确绑定底图身份后，复测保留了原女性人物并换上红夹克；手臂姿势仍有变化。新出现的“登录 Windows 后延迟 1 分钟启动”菜单已按实际入口补登至桌宠操作技能。

## 2026-11-20 JST · 桌面弹窗统一标题栏

本地复盘、任务、登记、天气与两种设置面板共用原生按钮覆盖层。头顶气泡、消息确认框用同一套月印标题的紧凑形式。新增弹窗遵循子项目 `AGENTS.md`。共用样式支持原位更新，已有旧实例需在方便时重启一次载入新版建窗逻辑。

实测运行 `tools/test-panel-titlebar-electron.mjs`、`tools/test-message-box-electron.mjs`、`tools/test-screen-question-electron.mjs`、`tools/test-live-updates-electron.mjs` 及 `node tools/test-desktop-shell.mjs` 均通过。核对了八张弹窗页面、复盘窗口的原生边框与内容区坐标、浅深色及窄窗、按钮避让、热更新后草稿和勾选保留。使用隔离实例及模拟数据；深浅色复盘预览在 `output/titlebar-qa/conversation-{dark,light}.png`。

## 2026-11-20 JST · 桌面本地复盘

按用户要求从现有本机 SQLite 读取历史。每次气泡提交先保存加密原文，再用最终结果更新本次提交；手动重试开启一条新记录。复用详情窗口和统一标题栏，按东京日期只读取所选类别。本机执行从原有 executions 生成时间线，领取、控制任务链、登记、提醒操作及经核实的回执写入 tasks.sqlite 新增的 task_review_events。轮询和普通网络请求仍由原诊断日志处理。

验证入口为 `node --test "agent/tests/*.test.mjs"`、`node tools/test-desktop-shell.mjs`、`node tools/build-desktop.mjs` 和隔离 Electron 的 `tools/test-screen-question-electron.mjs`。后者使用临时 profile、合成图及模拟回复。

2026-11-20 JST，按用户追加要求，默认菜单将「问绯月」和「随口登记」合成「问绯月」一个入口。托盘及角色右键使用同一份菜单，气泡仍支持自动分流与手动登记。桌面壳回归已核对两处菜单及现有操作。

## 2026-11-20 JST · 统一气泡与当天对话

「问绯月」和「随口登记」复用同一个 `screen-question-host.mjs` 窗口及输入框。正常问答、固定天气接口、六类随口登记分别沿用原流程。显式联网请求直接读取 Yahoo! JAPAN 的公开搜索摘要，普通问答仅在 Worker 提供有效的公开关键词时发起一次搜索。服务错误走原路径重试，登记恢复仍使用原链。调用约定见 [文字问答](ASSISTANT_API_HANDOFF.md) 与 [截图问答](SCREEN_QA_API.md)。

依据为 [原始需求及追加变更](REQUIREMENT_CHANGES.md)、[截图设计](SCREEN_QA_DESKTOP_DESIGN.md)、[登记设计](RECORDING_CHAIN_RELEASE_DESIGN.md) 与全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`。项目索引的备忘录查阅情况见 [任务模板设计](TASK_TEMPLATE_PREVIEW.md)。复用现有 Electron、SQLite、系统加密及云端业务接口；详情窗口只在点击时创建，以东京日期读取。

复核时校验了气泡可见性、截图排除、50 字素截断、只在点击后展示全文、失败重试仅更新原对话及登记回执的恢复入口。修正了不应重试登记、跨日读取及搜索词混入截图内容的边界。完整本地验证使用 `COMPANION_HU_SHI_MAIN_SOURCE=G:/cloudflare/myapp` 后运行 `node --test agent/tests/*.test.mjs tools/test-weather.mjs`（183/183），另通过桌面构建、`node tools/test-desktop-shell.mjs` 及隐藏 Electron `tools/test-screen-question-electron.mjs`。真实公开搜索样例 Mozilla Firefox 返回三条可访问形式的来源；未打开结果页面。窗口测试使用临时 profile、合成图片和模拟问答、登记数据。实际桌面观感、生产模型与登记链路待用户验收。云端尚未发布。

2026-11-20 JST，标题栏可变外观已从主进程模块移至 desktop/panel-titlebar.json。复用父目录文件监听和 Electron 的 setTitleBarOverlay；创建面板时读取，已打开的面板原位更新。当前运行旧代码的绯月需重启一次以载入监听。已执行 node tools/build-desktop.mjs、node tools/test-desktop-shell.mjs、隔离 Electron 的 tools/test-panel-titlebar-electron.mjs 与 tools/test-live-updates-electron.mjs；验证了三个面板同时更新、输入与勾选保留、坏配置保留和修正恢复。

2026-11-20 JST，今日任务、随口登记和三地天气使用一体化标题栏。desktop/panel-window.mjs 创建 Windows 原生按钮覆盖层，desktop/feiyue-surface.css 通过系统提供的可用宽度避让按钮。页面标题区可拖动、双击，刷新独立接收点击，内容单独滚动。node tools/build-desktop.mjs 与隔离 Electron 标题栏测试 tools/test-panel-titlebar-electron.mjs 通过；另在 Windows 实测了浅深色下标题、最小化、最大化、关闭四个原生命中区，以及双击最大化、还原和最小化。预览在 output/titlebar-qa/native-dark.png 和 native-light.png。主进程改动在桌宠重启后生效。

2026-11-20 JST，本地消息框使用梅紫月印、暖白纸面、宋体标题及细金色线条，深色方案随系统切换。设计参考项目的问答气泡、桌面说明及 G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md 的紧凑、少文字和减少动态效果约定；仓库与资源索引未列独立设计备忘录。主题在 desktop/feiyue-surface.css，消息窗口在 desktop/message-box.*，各调用方继续使用原按钮编号、默认及取消动作。登记、今日任务和三地天气共用主题。构建使用 node tools/build-desktop.mjs；隐藏 Electron 测试 tools/test-message-box-electron.mjs 校验浅深色渲染、Esc、长列表及关闭语义，预览在 output/message-box-qa/。主进程改动须重启绯月加载。

2026-11-20 JST，本地桌宠热加载已接入正常启动入口。改菜单布局会在保留任务和角色窗口的情况下更新两个菜单入口；外部行为配置校验通过后生效。页面、样式、动画与语音素材的适用路径和保留草稿规则见 [桌面开发说明](../desktop/README.md)。主进程代码在下一次启动加载。

本轮用 `tools/test-live-updates-electron.mjs` 在隐藏 Electron 窗口和临时 profile 验证了菜单改组后调用天气、原子保存与坏文件恢复、原位更新样式、保存草稿后刷新、角色同窗更新，以及循环边界实际解码替换后的 WebM。使用原生 Menu 和测试托盘适配器，验证期间未重启用户实例。桌面壳、PC 设置、动作优先级、行走、声音和播放器资源六项回归均通过。

2026-11-20 JST，主动天气提问统一并行读取小仓北区实况（问预报时读取预报）和当前日本气象厅警报。桌面后台沿用原有检查频率及触发条件，等本轮刷新完成后，将触发原因及三地天气、警报合成一条桌面通知。对照两种发起方式检查通过。Agent 与天气回归 180 项通过，隔离 Electron 验证了气泡合并回答、同轮多项触发只发一条三地通知及重复刷新去重。使用模拟天气和通知接收器，Windows 系统通知的实际截行与线上效果待用户确认。

2026-11-20 JST，角色右键和托盘菜单共用八个一级入口。布局在 `desktop/menu-layout.json`，按显示器动态生成的目的地在 `desktop/shell.mjs`。移动路径为「桌宠动作 → 移动到 → 位置」，任务日志在「任务」，动画与声音、云端连接和重启在「设置与维护」。

2026-11-20 JST，普通助手和桌面气泡复用 `agent/weather/question.mjs` 识别天气查询。气泡在采集截图前分流，直接通过已有连接 GET 对应地点的天气；文字和截图 API 也在调用模型前处理天气。实况、今明日预报及当前预警复用既有数据源和鉴权。复核修正了口语表达及设备温度误判。验证使用隔离天气响应，运行 `node --test agent/tests/*.test.mjs tools/test-weather.mjs` 及隐藏 Electron 气泡测试。桌面包已本地构建，线上效果待用户截图确认。

2026-11-20 JST，本地桌宠由桌面壳统一安排基础待机、窗口坐卧的特殊动作（默认 60 秒）与自主漫游（90 秒）。精灵交互重置计时，特殊动作到期优先，操作电脑时停止行走。问答气泡默认纯文字，勾选「附上截图」后可沿用原截图流程。已验证计时与输入中断、旧配置迁移、实际 Electron 气泡的两种提交和原图重试；问答测试用模拟模型和合成图片。见[本轮需求](REQUIREMENT_CHANGES.md)及[桌面说明](../desktop/README.md)。

2026-11-19 JST，已完成绯月、subscriptions-api 和主站源码接线，包括随手记分类、六类登记与回执、主站任务链、桌面 Access 发布配置和服务端三地天气。三轮自审通过隔离联调、回归及 dry-run。按用户决定，麦克风转录后续加入。生产环境和用户验收阶段待授权。见[上线设计](RECORDING_CHAIN_RELEASE_DESIGN.md)。

2026-11-19 JST，桌面「随口登记」复用文字和 Windows 听写转写。精灵在创建一条临时链后主动请求云端逐项执行，恢复沿用原提交号，失败继续/跳过/停止沿用原操作号。隔离 AI、任务库及模拟业务登记覆盖六类流程。正式云端绑定、业务回执查证及主站页面待集成。见[上线设计](RECORDING_CHAIN_RELEASE_DESIGN.md)。

已补齐当前本机桌面包的登记页面、样式和脚本。打开失败时显示登记窗口专用提示。用实际桌面包、真实桌面请求层、回环 HTTP Worker 和隔离 D1 复验，预填样例创建一条临时链并显示六条模拟业务回执。测试使用临时桌面配置。

2026-11-19 JST，临时登记链三轮自审恢复显式同链前置。节点默认独立，有前置时记录依赖，循环拒绝。隔离 workerd 验证 60 项仍为一条链、迁移 010 模拟失败整批回滚后可重试。正式云端执行及发布仍待接线和验收。

2026-11-19 JST，自然语言临时登记按每段输入建一条链，五节点上限只用于任务模板。隔离 SQLite 与本地 workerd/D1 验证十一项仍在同一条链、同号重放和 010 迁移保留旧关联，十项写入失败时整条回滚。正式云端登记和主站页面仍待接线。见[上线设计](RECORDING_CHAIN_RELEASE_DESIGN.md)。

2026-11-19 JST，临时任务链复用随机提交号。以同号同内容重试返回原链，同号异内容返回 409，普通任务与任务链互斥占号。模拟登记 7 项、Agent 回归 152 项及隔离 SQLite 旧库迁移检查通过。009 迁移待正式接入时应用，链内云端业务执行仍待接线。见[链式任务接口](AGENT_CHAIN_API_HANDOFF.md)。

2026-11-19 JST，「我也是胡适」三类任务模板和共用执行入口已实现。使用主站随手记路由及隔离数据库验证登记、分类、冷却和回执。主站挂载与任务类型种子待集成；主站和生产数据无变更。见[任务接口与验证](HU_SHI_TASK_API.md)。

2026-11-19 JST，每日日志的 Cloudflare Worker 接口已在子项目实现。POST 仅收正文并生成当日日志，生成结果正文最多 4,000 个 Unicode 字符。GET 仅按东京日期范围读取，关键词查询已预留。HTTPS 与鉴权门槛、SQLite 回归及隔离 workerd/D1 验证通过。主站接入和部署待安排。见[接口、调用示例与本地准备](DAILY_LOG_API.md)。

2026-11-19 JST，三地天气增加气象厅台风路径、福冈／九州北部台风和低温通报，以及台风、暴风、大雨、寒潮和降雪关注提醒。按当地当天的最低温预报，小仓北区低于 10°C、未央区与永寿县各自低于 5°C 时每地每天提醒一次。见[台风与低温提醒复核](reviews/WEATHER_ALERTS_REVIEW_2026-11-19.md)。

2026-11-19 JST，绯月新增托盘「三地天气」。三地实况走和风天气，中国两地预警走和风天气，日本按北九州市读取日本气象厅。日记按东京日期汇总和查询的接口已通过内部测试，模型和实际聊天来源由后续接入方提供。见[实现与复核](reviews/WEATHER_DIARY_REVIEW_2026-11-19.md)。

2026-11-19 JST，跨屏漫游和「锁定在当前屏幕」已在本地桌面实现。空闲约 45 秒后走到目标屏幕工作区的一个角落，同屏时排除当前停留的角落。屏幕间按工作区接缝通行，设置开关即时保存，逐屏适配 Windows DPI。见[实现与复核](reviews/MULTI_DISPLAY_ROAM_REVIEW_2026-11-19.md)。

2026-11-19 JST，动画视频加工已加入轮廓检查和基准对齐。沿用本地 FFmpeg，新入口 `outline` 检查可见范围及触边帧，`video-webm` 可对整段共用一个缩放和平移并复查成品。实际点击素材及专项回归通过。完整批量整理最后加入。联网搜索待安排，MCP 客户端暂缓。见[加工说明](MEDIA_TOOLS.md)和[当前待办](KNOWN_ISSUES.md)。

普通任务一次性提交号已在子项目实现。按用户最新决定取消有效期及到期换号。007 增加签发表与 `tasks.submission_id`，普通任务创建及助手确认接入，同号并发只创建一条。隔离测试 136 项通过。尚未应用实际 D1。详见 [提交协议与验证](TASK_SUBMISSION.md)。

2026-11-18 任务模板模拟：新增隔离种子「新增随手记」「登记提醒」，沿用现有任务创建与查询入口，静态适配主站请求和回执。验证同账户两个浏览器读取同一任务、模拟回执丢失不重复登记、两次失败保存记录。133 项测试通过。正式业务接线及目标去重待处理，未写主站数据。详见 [模板方案与验证](TASK_TEMPLATE_PREVIEW.md)。
2026-11-18 菜单问答入口修订：右键精灵或托盘，选择“看屏幕提问（头顶气泡）”，在同一气泡输入和阅读回答；不增加点击启动。打开失败显示提示，隐藏角色从菜单打开后同步菜单显隐状态。桌面壳回归及构建通过；首轮对照最新要求复核无残留问题，停止。未重启用户精灵、未部署；需重启现有精灵加载修改。
## 最新：桌面截图问答已实现（2026-11-18）

用户解除精灵端暂缓；完成鼠标整屏采集、同图重试、托盘问答和跟随漫画气泡。构建、130项测试、桌面壳/优先级/设置回归与隐藏Electron模拟问答通过。真实屏幕/Cloudflare联调、用户外观确认尚未执行；未部署。使用见../desktop/README.md，证据见reviews/DESKTOP_SCREEN_QA_MAIN_REVIEW_2026-11-18.md。下面历史阶段状态不覆盖本条最新结论。
# 开发状态

2026-11-18 截图问答接口与云端完成：`POST /api/assistant/screen-question`，主站挂载候选前缀`/api/companion`。固定question+PNG/JPEG Base64输入、Cloudflare视觉模型与客观的宠物小女友身份、服务端生成ok/answer或ok/error回执；不依赖/写D1，不生成任务。图片4 MiB、正文6 MiB、30秒等待，云端不重试。主会话首轮发现非标准上游错误误标不可重试，修正后第2轮无残留停止；11项截图专项/全套119项通过。[接口与接入示例](SCREEN_QA_API.md) / [主复核](reviews/SCREEN_QA_MAIN_REVIEW_2026-11-18.md)。用户明确精灵部分暂缓，本轮未改desktop、采集屏幕或实现气泡。主站/真实模型/远程binding未启用，未启动常驻服务、部署或Git同步。下方“截图问答尚未开发”为前批历史。

2026-11-18 链式增量已开发并完成两轮技术复核：最多5节点、默认独立/显式前置、每终端2个已领取任务、主动领取、失败人工选择、强制换轮和旧结果归档；撤回原自动执行，托盘提供完整链及显式操作入口。用户补充确认当前中断节点“放弃”即跳过，已保留未知快照并放行后继；旧轮放弃不影响新轮。主会话独立108项Agent测试与3项桌面回归通过，第2轮无残留代码问题停止。[设计](AGENT_CHAIN_DESIGN.md) / [接口](AGENT_CHAIN_API_HANDOFF.md) / [主复核](reviews/AGENT_CHAIN_MAIN_REVIEW_2026-11-18.md)。006未应用真实D1，未启动/部署/主站合并/Git同步；用户实机效果未验收。新增[截图问答需求](SCREEN_QA_REQUIREMENTS.md)已整理，尚未开发；用户确定鼠标所在整屏、宠物小女友身份但内容客观、固定成功/错误/答案字段。以下同日各组为历史记录。

2026-11-18 非界面第八九组完成扩展准备：主站Cloudflare纯JS能力的HTTP薄边界、有限聊天/任务建议及显式确认、主站authorizer/独立COMPANION_DB注入候选，PC可领取清单和15秒获取接现有执行回传。默认正式handlers空，花园/随手记登记模板验证按用户决定留第十组，磁盘不恢复。首轮修正确认回执丢失重复提交，第2轮通过，第3轮补主站API前缀映射后通过停止；最终89项测试和三桌面回归通过。[设计](AGENT_BATCH_08_09_DESIGN.md) / [主审核](reviews/AGENT_BATCH_08_09_MAIN_REVIEW_2026-11-18.md)。未改/部署主站、未用生产凭据或真实AI、未写业务记录；实际Access与主站接线仍待集成验收。

2026-11-18 非界面第七组完成：启动身份/SQLite、实际退出前二次确认、中断由用户放弃/重做/稍后、完成结果只补传。子代理需求审计后实现；主会话首轮发现线程意外退出误重试、停止后的异步回调、重做丢回执后继续入口、旧库补传标记4项，修正后第2轮通过并停止。72/72 Agent与三个桌面回归脚本通过。[设计](AGENT_BATCH_07_DESIGN.md) / [主审核](reviews/AGENT_BATCH_07_MAIN_REVIEW_2026-11-18.md)。新增005 task_recoveries及本地metadata/recoveries，默认静态handler为空；真实D1/桌宠系统弹框未验收。无后台常驻/轮询/任务上限、无新依赖、未启动服务/部署/Git同步。

2026-11-18 非界面线第六组完成：取消未领取任务、可选截止后7天禁止新领取，JST输入/展示契约与UTC存储。子代理先审计后实现，主会话独立运行60/60通过，第1轮复核无残留停止。[设计](AGENT_BATCH_06_DESIGN.md) / [主审核](reviews/AGENT_BATCH_06_MAIN_REVIEW_2026-11-18.md)。004是新增nullable deadline_at列的单次升级，仅隔离SQLite验证；真实D1/HTTP/UI未验收。没有自动过期作业、运行中强停或链式内容，未启动服务、部署或Git同步。下文“第六组尚未完成”为当时进度历史。

2026-11-18 非界面线：第五组修订完成任务活动、进度与设备多任务摘要接口，52/52隔离测试通过，主会话第1轮独立复核通过即停止。已删除接收开关，无心跳/在线判断/单任务数量限制；003迁移未应用真实D1。[第五组主审核](reviews/AGENT_BATCH_05_REVISED_MAIN_REVIEW_2026-11-18.md)。第六组已授权并派发：未领取任务取消、截止后7天禁止领取，参见[设计与验收](AGENT_BATCH_06_DESIGN.md)，尚未完成。不启动常驻、不部署、不Git同步；界面效果未验收。

2026-11-18 非界面线最新修订：用户暂停磁盘查询具体任务并要求继续第四组，已记入[暂缓与待办](AGENT_BACKLOG.md)。第三组runner解除disk硬编码，默认空handlers、只用临时mock验收；disk.mjs及历史不删除、不接入。第四组完成通用领取、最终结果原子保存、显式单任务同步及断线后核对补传。45/45自动测试通过，主会话第一轮发现旧disk定义仍可选并交回修正，第二轮复核无残留停止（[设计](AGENT_BATCH_04_DESIGN.md)、[主审核](reviews/AGENT_BATCH_04_REVIEW_2026-11-18.md)）。002-executions迁移仅在隔离SQLite验证，尚未应用实际Wrangler本地D1；启动前命令见agent/README。开发Bearer仍非正式设备认证，未接真实登录/UI/桌面生命周期，未启动常驻、部署或Git同步。下方“磁盘已实现”等为暂停前历史。

2026-11-18 非界面线最新：第二组网页终端登记/认领已由子代理先需求审计后开发，主会话独立首轮审核通过（[报告](reviews/TERMINAL_MAIN_REVIEW_2026-11-18.md)）；尚未接真实登录/页面。用户随后要求开始第三组，现已完成本地SQLite执行副本、固定L1磁盘查询、首次失败立即重试一次/第二次失败结束；29/29自动测试与本机C盘系统读数对照通过，主会话首轮复核后停止（[设计](AGENT_BATCH_03_DESIGN.md)、[报告](reviews/AGENT_BATCH_03_REVIEW_2026-11-18.md)）。云端领取/回传和桌面生命周期接线未开发，D1创建任务仍为PENDING；链式任务继续待开发。未启动常驻Worker、未部署或Git同步。下方同日早期“执行尚未开发”等文字仅为历史。

同日非界面线验收准备补记：已有Wrangler 4.153.0成功初始化真实本地D1，建表/种子/回读通过；不是生产库。两组11/11自动测试通过。实际Worker HTTP与桌面接线仍未验收，常驻服务未启动，开发令牌尚未生成。准确工作目录、初始化与启动命令见[Agent运行说明](../agent/README.md)，第一组证据见[复核报告](reviews/AGENT_BATCH_01_REVIEW_2026-11-18.md)。等待用户明确启动指令，不自动部署。

2026-11-18 非界面线：用户授权定详细设计/验收标准并交一个子任务实现，主会话处理下一组。第一组完成任务类型与任务单元D1 SQL、Worker创建/查询接口；第二组完成固定设备身份与设备命名模块，均未接入桌面界面。两组本地Node+真实SQLite集成测试11/11通过，不代表真实Cloudflare D1/桌面验收。任务目前只保存PENDING，实际执行/首次失败立即重试一次尚未开发；链式任务明确待开发且第一轮不处理。详见[最小范围](AGENT_MINIMAL_DESIGN.md)、[第一组设计与验收](AGENT_BATCH_01_DESIGN.md)、[第二组设计与验收](AGENT_BATCH_02_DESIGN.md)、[第二组复核](reviews/AGENT_BATCH_02_REVIEW_2026-11-18.md)。未部署或Git同步。

2026-11-18（JST）：已准备 `tools/media.mjs`，复用已有 Node.js 与本机 FFmpeg，无新增安装。

- 图片可做静态保持或整图轻微位移 GIF；已有连续帧可合成 GIF。
- 绿幕/透明 GIF 可转换为 VP9 Alpha WebM，保留变帧时长。
- 使用合成色块验证通过；角色动作制作仍待新标准图，不宣称角色效果通过。
- 既有图像生成抠图试验失败，不能复用为正式标准图；本次转换使用确定性的 FFmpeg 滤镜。
- 未开发桌面壳、云端、聊天或 Agent；未部署、未 Git 同步。

命令、适用边界与复核证据见 [工具说明](MEDIA_TOOLS.md) 和 [复核报告](reviews/MEDIA_TOOLS_REVIEW_2026-11-18.md)。

2026-11-18 后续：收到 `G:/picsample` 人设图后，以四头身绯月正面与人设表制作开心挥手 GIF 小样，400×600、2.3 秒，透明背景。生成 16 关键姿态，合成 46 播放帧；脚底、画面边界、透明度和首尾一致检查通过。生成帧有服饰/人物细节差异及逐帧感，观感待用户确认；没有真实点击入口或桌面宿主。[素材说明](../assets/feiyue-click-wave-v1/README.md) / [本次复核](reviews/FEIYUE_WAVE_REVIEW_2026-11-18.md)。此前“角色待提供”仅代表工具准备阶段的历史状态。

2026-11-18 V2：用户否决V1正面基准及僵硬身体，指定 `q版4头身等待基准400X600.png`，要求全身情绪优先、允许单脚/跳跃。已制作从真实源图起止的全身关键帧小样：屈膝、小跳、单脚挥手、侧倾及发袖跟随；400×600、3.12秒。光流版本有严重重影已撤销；最终清晰逐帧版位于 `output/feiyue-click-wave-v2-final/`。三轮后停止，基准重绘差异、逐帧感和“活人感”仍待用户确认，V1不能作为当前有效设计或验收结论。[V2原始变更与说明](../assets/feiyue-click-wave-v2/README.md) / [三轮复核](reviews/FEIYUE_WAVE_V2_REVIEW_2026-11-18.md)。

2026-11-18 外部视频检查：`G:/picsample/q版挥手打招呼.mp4` 实际464×688、24fps、145帧、约6.04秒。全程抽帧与Alpha边界检查通过，去绿试转透明WebM成功；有全身/单脚挥手和发袖跟随，首尾等待姿态基本一致但非像素无缝。适合作为点击素材来源，动态效果、与独立基准的衔接仍待用户确认；未替换正式动画或实现点击入口。[检查记录](reviews/VIDEO_WAVE_REVIEW_2026-11-18.md)。

2026-11-18 播放测试：用户反馈WebM似乎不动。已解码确认145个不同帧，并生成自包含 `playback-test-v2.html`，嵌入透明WebM与原始MP4，支持时间/实际呈现帧计数、播放/暂停、重播及底色切换；无服务器依赖，原8792服务已停止。媒体字节一致性与脚本语法通过，真实浏览器播放待用户确认；不能直接断言原问题出在预览器。[本轮复核](reviews/SINGLE_PAGE_PLAYBACK_REVIEW_2026-11-18.md)。

2026-11-18 播放入口修正：用户截图打开的是tools中的源模板，未替换媒体占位符导致JSON解析失败。已给模板加入成品入口提示，并将默认成品命名为 `绯月播放测试_直接打开.html`。新增真实页面脚本初始化回归检查，两种素材Blob与源文件一致、切换与控制逻辑通过；浏览器播放仍待用户确认。上述旧版路径保留为历史，当前请使用中文名成品。

2026-11-18 用户回复“ok，通过了”，确认中文名成品的单网页播放测试通过。保留成品和验证记录；不自动推进桌面开发、动作扩展或部署。

2026-11-18 四状态：用户提供待机、点击、悬停及工作素材并允许开始；明确工作进入/中段循环/退出，后续指定换用 `工作三段2.mp4`。已完成六片段透明WebM转换、共享TypeScript状态及Canvas渲染核心、自包含 `绯月四状态测试_直接打开.html`。100连点合并、悬停、工作循环/退出及错误重试、生命周期执行检查通过；工作循环接缝、真实浏览器交互与性能待用户确认。尚无Windows透明壳或M0整体验收，三轮后停止。[需求与实现](FOUR_STATES.md) / [本轮复核](reviews/FOUR_STATES_REVIEW_2026-11-18.md)。

2026-11-18 循环偏移修正：用户指出工作循环大小偏移，改用更接近的源帧186/231作为循环首尾，v3媒体按186/232切分进入/循环/退出。原比例和全部361工作帧保留，解码接缝平均差23.08→3.26，状态回归通过。当前入口 `绯月四状态测试_循环修正版.html`，实际动态偏移待用户确认；首轮复核后停止。[修正复核](reviews/WORK_LOOP_FIX_REVIEW_2026-11-18.md)。

2026-11-18 用户回复“还行，动画资源后面再说，可以开始后续工作了”，据此保留当前v3素材继续M0桌面宿主。Electron透明窗/穿透/托盘骨架和本地资源已准备，模拟壳逻辑及共享状态回归通过；Electron未安装，真实桌面效果和占用未测，不能宣称M0通过。安装建议固定electron45.3.4，按CLAUDE.md新增依赖须先经用户同意；目前没有依赖声明/下载或自动启动。[宿主方案与待许可项](../desktop/README.md) / [准备复核](reviews/DESKTOP_PREP_REVIEW_2026-11-18.md)。

2026-11-18 后续：用户允许后已安装Electron45.3.4与运行包，启动器改为只定位已安装exe，避免包入口隐式下载；已用CUA看到透明角色并拖动换位。按用户性能要求实测并优化：待机整机CPU1.61→1.34%、工作1.64→1.40%，私有内存约279/276→210/212MiB（16逻辑处理器、本机短测）。隐藏实际停绘制/鼠标消息；正常模式已重新启动。全量Base64改为本地URL按需播放，画布按物理显示像素，增加小窗口用372×552副本并保留高DPI原版。三轮后停止，未完成M0全部验收。[性能完整证据](reviews/DESKTOP_PERFORMANCE_REVIEW_2026-11-18.md)。

用户反馈拖动时偶发闪烁，随后决定“先不管这个，记下来，现在不明显”；已记录为待办，本轮不宣称修复。[当前待办](KNOWN_ISSUES.md)。

2026-11-18 状态优先级：按用户明确修改，待机可立即被悬停/点击/开始工作打断，拖拽最高优先级抢占全部状态。增加加载/结束回调取消和桌面控制接线回归，全部逻辑测试通过，桌面已重启。专用拖拽视频尚未明确，当前拖拽定格、松开回待机/重新进入工作；这是临时回退，不宣称拖拽动画已验收。网页入口 `绯月状态优先级测试_直接打开.html`，本轮两轮复核后停止。[详细记录](reviews/STATE_PRIORITY_REVIEW_2026-11-18.md)。

2026-11-18：已接入拖拽进入/循环/退出，末尾使用等待基准 PNG。拖动位置更新固定窗口尺寸并去除重复调用；自动测试通过，真实尺寸稳定性待用户确认。详见 reviews/DRAG_ANIMATION_REVIEW_2026-11-18.md。

2026-11-18 用户变更：待机基础循环.mp4 作为一般待机，原待机归为特殊动画。连续可见待机10秒触发特殊动作，完成回基础并重新计时；交互及隐藏清零。特殊动作允许立即打断，资源列表预留扩展。当前桌面实现，旧独立HTML未同步。

2026-11-18 最新纠正：交换悬停与特殊待机资源；原 idle.webm 改为悬停进入[0,48)、保持循环[48,64)、退出[64,145)，原 hover.webm 改为10秒特殊待机。停留时循环，离开后当前小段结束进入退出；点击/工作请求先退出，拖拽立即抢占。基础待机不变。

2026-11-18 悬停手部调整：循环双手及前臂使用第48帧耳旁姿态，局部羽化替换，区域外保持原循环帧。重建顺序 prepare-hover.mjs → fix-hover-hands.mjs → build-desktop.mjs。进入退出保留；实际衔接待用户确认。

2026-11-18 最新悬停循环：prepare-hover-loop.mjs 从用户新素材选取72帧生成3秒循环，重建时在 prepare-hover.mjs 后执行，停止使用 fix-hover-hands.mjs；随后 build-desktop.mjs。两档解码72帧通过，状态测试通过。

2026-11-18 新素材更新：prepare-drag-v2.mjs 使用拖拽进入和退出.mp4按72帧拆分，进入3秒、退出73帧；拖拽循环.mp4使用前144帧6秒。当前构建改用output/drag-v2。悬停循环仍使用新素材72帧3秒。新版退出采用用户新原片，旧版基准PNG尾部替换不套用。两档帧数与状态回归通过；跨素材姿态衔接待用户确认。

2026-11-18 用户速度调整：拖拽进入/退出各1秒，拖拽循环3秒，悬停循环2秒。prepare-animation-speed.mjs从未加速的资源生成独立副本，保持24fps，桌面优先使用animation-speed目录；需在原素材准备完成后、build-desktop前执行。两档实际解码帧数24/24/72/48通过。

2026-11-18 即时退出修正：移开悬停/松开拖拽立即切退出，进入阶段也可结束。悬停点击/工作请求立即进入退出，防原生loop阻塞队列。两循环使用video.loop消除逐轮重载；跨段及循环回卷100ms画面混合缓和跳变。资源、状态测试通过，视觉重影与衔接待用户确认。

2026-11-18 悬停进入提速：按用户要求裁掉开头近静止32帧，进入保留源[32,48)，16帧约0.667秒，动作原速。prepare-hover.mjs --enter-only可仅重建进入段，不覆盖新版循环。两档解码帧数检查及构建通过。

2026-11-18 悬停衔接修正：循环选择同时比较进入末帧与循环首尾，透明像素按预乘Alpha比较，当前采用新素材[0,72)替代[54,126)，再压缩2秒。进入仍16帧。两档解码检查与构建通过，跨素材差异仍需视觉验收。

2026-11-18 悬停循环接缝：prepare-hover-seamless.mjs 对加速后48帧循环做6帧首尾重叠、预乘Alpha混合，再采样为48帧/2秒。桌面使用hover-seamless副本，关闭该循环的运行时回卷混合，避免重复过渡。重建顺序：prepare-animation-speed → prepare-hover-seamless → build-desktop。

2026-11-18 声音后续：右键声音设置已接入12动画节点独立开关/音量/试听，保留总控制和旧配置兼容。按最新指令关闭基础及特殊待机，已保存并重启。统一中文台词使用指定elysia参考生成；见 SOUND_SETTINGS.md 与节点声音复核。实际设置窗口/听感待用户确认。

2026-11-18 节点语音：8段专用中文语音已生成保留并接入；悬停笑声持续循环，工作/拖拽循环静音，待机仍关闭。原始及加工文件见assets/voice/nodes-20261118；检测与限制见reviews/NODE_VOICES_REVIEW_2026-11-18.md。

2026-11-18 最新明确变更：用户“声音播放不要循环。”已取消所有音频循环（包括悬停笑声），仅进入节点时播放一次，同节点动画循环不重复触发。离开悬停笑声节点仍停止剩余笑声。保留全部音频、节点设置、动画循环和两种待机静音。此条覆盖此前持续笑声循环描述。

2026-11-18 最新：声音随动画轮次触发，无下一声音续播，有下一声音替换；动画不等待声音结束。见SOUND_SETTINGS.md末节。

2026-11-18 统一设置已真实接入本地PC：右键“动画与声音设置 · 本地 PC”，旧“声音设置”同入口。配置存output/desktop-profile/pc-behavior-settings.json，导入存media；构建不覆盖。动画保存立即应用，声音即时保存，重开/重启回读，明确云端未接入。原型URL不写桌宠。实测与限制见docs/reviews/PC_SETTINGS_REVIEW_2026-11-18.md（相对独立项目根）。

2026-11-18：节点配置新增最终效果联合预览，当前草稿可连播动画/语音，提供结束动作及停止预览。详见ANIMATION_SETTINGS_DESIGN.md末节。

2026-11-18：整体设置重排为节点配置/资源管理，动画与声音均左列表右共用预览，用户配置保持不变。

2026-11-18：屏幕左1/3镜像、右1/3原向，中间保持；默认右下角出生。窗口中心按当前屏幕DIP判断，镜像命中同步；见SCREEN_POSTURE_REVIEW_2026-11-18.md。

2026-11-18 行走：assets/walk-20261118保留源视频、三段两档透明动画与两句中文语音；新增行走节点及右键“指令 → 移动指令 → 去 → 五个目标”。当前屏幕工作区直线移动，沿用左右三分区姿态。验证与边界见reviews/WALK_REVIEW_2026-11-18.md。

2026-11-18 移动修复：实测旧尺寸回灌120次导致窗口增长；改固定尺寸及DPI物理像素网格对齐，原生尺寸稳定。行走方向覆盖三分区直到退出开始恢复，详见WALK_REVIEW末节。

2026-11-18 移动延迟感继续修正：移动期间16ms更新、结束恢复50ms；去除walk-loop回卷时100ms旧帧叠加。测试通过，最终连续移动观感待用户确认。

2026-11-18 继续稳定移动并提前收步：余程<=90 DIP时强制进入退出，继续位移直到目标；覆盖自动到达需等待循环播完的旧行为。移动命中采样降回50ms，Canvas整帧copy覆盖。单元与真实Electron专项通过，观感待用户确认。
2026-11-18 用户调整：收步提前量由0.5秒改为0.2秒（余程36 DIP）；其它移动与镜像规则不变。test-desktop-shell通过。
2026-11-18 用户最新调整：行走退出动画完整结束、切换下一状态后才恢复三分区镜像；退出期间保持行走朝向。提前0.2秒收步不变。test-desktop-shell及test-walk通过。
2026-11-18 用户调整起步：进入动画结束前0.1秒开始位移（按视频实际时长/当前时间计算），隐藏、切换及卸载取消旧计时。收步0.2秒、退出完整结束再恢复镜像不变。构建、壳/行走测试、真实Electron专项通过。

2026-11-18 最新起停校准：按源视频实际迈腿/站稳帧驱动，进入0.125秒迈腿起步、退出0.333秒站稳到达，收步二次减速；替代之前固定提前0.1/0.2秒。真实可见Electron与移动测试通过，完整退出后恢复镜像不变。
2026-11-18 用户确认“行走没问题了”，当前按动画帧同步起停的行走版本已验收，保留当前参数。
2026-11-18 窗口依附需求已确认并记录于docs/WINDOW_ATTACHMENT_DESIGN.md：外侧优先/内侧回退、素材接触锚点、立即失效转移、独立爬升与上沿坐躺；竖边靠姿暂缓。当前仅记录需求，运行功能尚未开发。

2026-11-18 窗口依附基础功能已实现：右键指令入口、左右爬升/上沿坐躺占位、只读Win32观察、跟随/遮挡失效/激活历史转移/回家及解除。源素材和接触锚点待补与校准，实际基础功能测试通过，见WINDOW_ATTACHMENT_DESIGN.md与reviews/WINDOW_ATTACHMENT_REVIEW_2026-11-18.md。

2026-11-18 上沿真人比例素材：侧卧10秒、坐姿6.0417秒完整单段，卧→坐5秒、坐→卧4.25秒；透明资源与原件已保留、目录可预览、同窗口坐卧切换接过渡。实际双向播放与失效回退通过，贴合/接缝观感待用户确认。

2026-11-18 最新坐卧规则：6段资源统一公共端点，12处解码接缝差异0；新增坐/卧待机循环，旧动作作10秒待机后的一次性特殊。等待边界切姿态，连续循环不跳过特殊。隐藏Electron计时/恢复通过；临时QA窗口已退出，可见测试需显式参数。

2026-11-18 大小跳跃修正：卧→坐过渡中段额外放大约23%，按支撑点平滑等比补偿后头部跟踪偏离降至约3%；首尾轮廓不变，其它动作及10秒规则不改。详见最新媒体复核。

2026-11-18 左右窗口边缘已接入三段电梯上行。原片保留在 assets/elevator-20261118/source，运行 38 帧，进入和离开各 145 帧。三处接缝像素一致，透明及无音轨验证通过。构建和 test-attachment、test-desktop-shell、test-pc-settings、test-walk 通过。隐藏 Electron test-elevator-electron 用合成窗口位置验证真实三段播放、上行与离开后待机。常规桌面视觉未实测，未提交、推送或部署。
2026-11-19 JST 电梯及顶部修正：优先前台窗口，手动允许已最大化，修正 150% DPI 贴屏边缘，顶部坐卧共用内侧锚点，电梯离开后同窗横卧。隐藏 Electron 菜单链路及相关回归通过。

2026-11-19 JST 排除鼠标穿透分层工具窗口和全透明分层窗口的误遮挡，区分空间不足与实体遮挡提示。真实 Win32 复测资源管理器右侧外摆通过。
2026-11-19 JST 上沿拖动保持当前播放，近处松手更新锚点，远处恢复普通状态。窗口互动新增 7 个可配置动画和声音的节点。隐藏 Electron 与回归通过。
2026-11-19 JST，用户反馈随口登记回执「鬼都看不懂」，并问「这是登记了还是没登记」。桌面回执直接显示业务内容、每条状态、已有的登记时间或提醒到期日。只返回待补充项时明确显示「本次未登记」，保留输入；混合结果分别计数。沿用线上任务字段与现有操作，编号仍可在任务日志中核对。已在隔离 Electron 复核六类回执、仅待补充、部分成功、跳过、停止、长文展开、文本转义和双主题窄窗；9 项登记及日记回归通过。

## 2026-11-20 JST · 普通文字问答失败排查

2026-11-19 JST，用户确认随口登记的日记正文为完整输入，标题使用「绯月助记-」加东京日期与时分秒。其他需要标题的登记缺少可确认标题时复用同一格式。来源和 API 候选已验证，详见[日记原文与自动标题](RECORDING_CHAIN_RELEASE_DESIGN.md#日记原文与自动标题2026-11-19-jst)。

用户报告连续两次从桌面提问“你试着回复我一段100字的内容，介绍下罗马”失败。默认 profile 有 09:46:42 和 09:49:45 两次提交，旧版本未保存 HTTP 错误码；云端历史遥测查询返回 403。隔离 SQLite、桌面文字客户端、实际 Worker 处理函数及临时 Workers AI 绑定用原句复现：原参数下 Gemma 用时 7321 ms、结束原因为 length、正文 0 字，接口返回 502 INVALID_AI_RESPONSE。只关闭本次普通文字请求的模型深度推理后，对照调用 800 ms；最终源码独立调用 2009 ms、正常结束、HTTP 200。模型与 512 token 预算不变。气泡错误提示新增 HTTP 状态和安全错误码，沿用现有对话记录。仅本地修复，生产接口未发布。

2026-11-20 JST，按用户「给绯月本地端加一个在启动功能」及上一轮重启场景，在本地托盘增加「重启绯月」。空闲时完成任务清理后原生重启。有任务时沿用中断确认，取消保留当前进程，确认后等清理完成再以相同配置启动。18 项专项回归及桌面壳回归通过。Windows 隔离 Electron 验证空闲和忙碌两种路径最终只拉起一个新进程，并验证取消、重复点击和单实例锁。

验证：`node --test "agent/tests/*.test.mjs"` 175 项通过、2 项跳过；`node tools/test-desktop-shell.mjs` 通过。
## 2026-11-20 JST · 提醒修改确认

2026-11-20 JST，用户要求缩短「随口登记」回执，正文超过 20 个字时只显示首尾各 10 个字，中间用省略号，移除全文展开。标题、状态和时间保留。隔离 Electron 已核对 20/21 字边界、组合表情、短正文和双主题窄窗。

气泡中的「待确认」复用本地复盘窗口。候选列表、原值和目标值保存在当前配置的系统加密 SQLite 草案中，重开继续，从各草案创建起独立计时，同意、放弃和一小时到期均解除。同一提醒的日期和时间可分开提出并合成一次更新。收到整组同意后按事项发送版本校验请求，真实回执或需要核对的事项写到当天对话记录。跨请求部分成功时逐项显示结果。

2026-11-20 JST，「任务 → 查看今天的任务」本地候选完成。按逾期、今天和不可改动显示提醒，逐条延期或完成并回读核对，包括循环下一期。新助记提醒使用正文前十字作为默认标题并添加标记，新助记正文末尾添加红心。测试已在来源、主站、API Worker 和实际隔离 Electron 执行。发布待用户单独授权。详见[今日任务和绯月助记标记](RECORDING_CHAIN_RELEASE_DESIGN.md#今日任务和绯月助记标记2026-11-20-jst)。

设计依据见本项目 REQUIREMENT_CHANGES.md、TASK_TEMPLATE_PREVIEW.md 及全局 G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md。相关索引未列独立设计备忘录。沿用单人账户、东京时间、现有窗口和主站提醒 PATCH。桌面提交经 subscriptions-api 的私有服务绑定进入 myapp 的提醒可见视图，主站在最终更新语句中校验原值及管理归属。云端无需数据库迁移或新增绑定。

隔离验证覆盖真实 Electron、重启恢复、到期、拒绝、重复同意、合组后的旧清单、候选多选及实际主站 PATCH 的读回和冲突。子项目 188 项、API Worker 33 项、主站提醒专项 23 项通过。桌面构建、隐藏 Electron 对话及标题栏测试、两个 Worker 的 Wrangler 本地 dry-run 打包通过。主站全量测试中沙箱限制了 Git 快照测试及语言测试报告写入，完整重跑未获自动审批。未部署。

## 2026-11-20 JST · 工时任务模板

## 2026-11-20 JST · 问答失败复盘与模型路由核对

今日任务通过 planner.hours.record 云端模板将实际工时写入主站长期计划。验证命令、三仓范围和本地 Worker 启动方式见本项目根目录 RELEASE_REVIEW.md 的 feiyue-hours-20261120 节。

用户截图确认一次普通文字问答返回 HTTP 504 TIMEOUT。桌面现在会把每次失败的诊断保存到该轮加密对话，自动重试成功也保留首错。旧记录沿用当时已保存的提示。隔离用例覆盖含 504 的截图问答、文字问答超时后取得回答及重开 SQLite 读取。普通文字问答使用 Cloudflare Gemma，随口登记使用独立供应商池，并在一小时内优先尝试上次成功的供应商。检查主站实际付费请求体和模拟出站调用确认模型名为 deepseek-flash；DeepSeek 10 月 17 日起通过此名提供 V4.1-Flash-1017。[官方变更记录](https://api-docs.deepseek.com/zh-cn/updates/)
## 2026-11-20 JST · 头顶问答气泡外观

用户反馈截图中的气泡样式不美观。截图显示深色标题栏和浅色正文拼接、输入框双描边、底部控件贴边。本次调整采用项目月印标题栏，沿用全局框架偏好的紧凑布局、明确焦点及减少动态效果约定。气泡全体跟随系统主题，输入和发送工具共用一个边框，可重试的错误在答复旁提供操作。

运行桌面构建、桌面壳回归、隐藏 Electron 的 `tools/test-panel-titlebar-electron.mjs` 和 `tools/test-screen-question-electron.mjs --appearance` 通过。隔离失败示例使用用户截图中的提问和提示，检查 300/360 像素宽与浅深色，预览在 `output/screen-question-qa/bubble-{light,dark}.png`。独立运行完整问答交互回归时，两条模拟提醒已写入，详情页未显示预期的“已更新”回执，断言超时。本次仅修改气泡样式与对应布局测试。

## 2026-11-20 JST · 对话用途和空状态

气泡下拉新增「查询网络」与「查询记忆」。显式联网走已有公开搜索，只把限长的公开页面摘要交给现有文字 AI 整理。回答保留原始来源链接，未能确认最新情况时说明，模型未返回答案时保留搜索摘要。查询记忆只留入口，阻止提交。

「待确认」初始隐藏，由实际提醒草案队列决定可见性。生成、确认、放弃或过期后更新。只有确有问题原文和未完成反馈时显示「未完成」。普通回复继续保留输入的原始首尾空格。开发时对照全局框架偏好、当前气泡设计和主站 workerd 备忘录，复用现有搜索、文字问答与队列，无新依赖或数据迁移。

本机隔离验证通过 180 项 Agent 测试、实际 Electron 的气泡交互、浅深色 300/360 像素布局及共享标题栏。公开样例搜索取得三个来源。AI 整理及提醒流程使用隔离替身。
## 2026-11-20 JST · 普通文字问答及随口登记共用模型池

以下为取消冷却之前的历史实现。桌面使用的 API Worker 在两个入口调用 `agent/assistant/provider-chain.mjs`，由主站既有模型网关执行请求。切换时按下游顺序以三条为一批并发探测，只向通过问候校验的候选顺序发送业务提示。探测与业务调用分别留痕。既有一小时首选和五小时断路冷却按账户跨入口共享。主动探针超时、被限流或未完整回复「你好，我在」，都会写入线路暂不可用标记。五小时从最后一次确认故障起算；到期后再次使用前必须复探，复探失败再冷却五小时。用户取消提问会停止后续调用；已发出的独立探针若返回明确故障，仍记录该故障。截图视觉入口维持独立处理。

需先对绯月任务 D1 应用 `agent/migrations/013-ai-route-cooldown.sql`，不需回填。主站与 subscriptions-api 的本地源码已接线。单测覆盖候选并发、应答校验、跨入口冷却、五小时边界和账户隔离。双 Worker 与临时 D1 的 `node tools/release-preview.mjs` 使用模拟供应商检查登记和普通问答，无真实付费调用。

本轮实际验证通过：绯月 184 项、subscriptions-api 33 项、myapp 837 项；两端 Wrangler dry-run、桌面构建、桌面壳和五面板标题栏回归通过。生产迁移与部署尚未执行。

### 2026-11-20 JST · 运行中的模型心跳

桌面主进程随任务轮询启动半小时定时器，首次在运行满 30 分钟时调用受认证的 `POST /api/assistant/heartbeat`。请求没有正文，退出时停止。服务端按账户读取上次选中的模型供应商，首次取链首。当前为 Sakura、OpenAI 或 DeepSeek 时跳过，即使一小时业务首选已过期，也等真实提问重新选线。当前为免费线路时仅发送固定问候；失效后按原顺序分组，先免费后收费，每批最多三条。全部失败时结束本轮，下一次心跳重新探测。成功选中的线路供普通问答和随口登记复用，同时发起的真实提问若已选中另一条线路，在途心跳不会覆盖该选择。

设计沿用本节的既有路由、全局 FRAMEWORK_PREFERENCES.md 的单人低负载约定和 TASK_TEMPLATE_PREVIEW.md 的备忘录索引。复用已有首选和冷却表，无新增迁移、依赖或云端定时任务。任务通信日志记录心跳结果、候选、错误和耗时；心跳不产生对话或业务任务。隔离时钟、SQLite 与模拟供应商覆盖半小时边界、进程退出、收费跳过、故障切换、冷却及并发选线。Agent 回归 198 项通过，桌面构建、桌面壳及隐藏 Electron 标题栏回归通过。仅在子项目开发和验证。

2026-11-20 JST 心跳三轮自审。第一轮修复并发选线：进入收费批次前复读账户首选，写入心跳选线时以同一条 SQL 核对首选与冷却状态，复测迟到成功和前台已切线两种时序。第二轮修复桌面重启等待：心跳保留请求超时、退出取消和通信日志，重启仅等待业务回执；模拟在途心跳验证重启继续、退出取消。第三轮通过本地挂载入口检查鉴权、来源、方法和日志字段，确认模型仅收到固定问候，通信日志带 JST 时间，不含测试正文或请求凭据。使用主站本地模型客户端代码和模拟供应商运行 `node --test agent/tests/*.test.mjs`，201 项通过，零跳过。桌面构建、桌面壳和隔离 Electron 标题栏检查通过。无新增数据库迁移，生产未部署，真实供应商及线上 Access 未验收。
## 2026-11-20 JST · 绯月口语重启指令

角色右键及托盘菜单的“重启绯月”点击后立即暂停待办，等待查询保存及已发任务回执，再退出并续办。对话入口保留确认框。两个真实 Electron 进程的隔离回归覆盖了菜单单击、对话取消、未知回执阻止重启和剩余任务只执行一次。8 项相关 Node 检查及统一标题栏回归通过。

自动对话入口按动词两侧的对象识别“去重启下”“绯月，你自己去重启下吧”“把桌面精灵重启一下”。其他程序名即使伴随绯月的称呼也排除。识别逻辑位于桌面主进程，正在运行的实例须重新启动一次才能载入修改。

路由、问答入口和统一对话专项共 8 项通过。隔离 Electron 在实际气泡输入“去重启下”，验证取消、确认、回执待核对、等待查询结果保存和跨进程续办。统一标题栏回归通过。

## 2026-11-20 JST · 今日任务工时与只读日志

桌面今日任务识别主站返回的 plannerWork。使用现有 record-hours 操作、版本及派发编号提交当天实际小时，成功后再次读取 plannerRecord 并比对派发和数值。后端普通提醒更新与计划里程碑继续沿用各自规则。子项目复用 myapp 与 subscriptions-api 已有的同版提醒协议；无需新表或生产数据初始化。设计依据为本项目需求变更、TASK_TEMPLATE_PREVIEW.md 的备忘录索引和全局 FRAMEWORK_PREFERENCES.md 中的东京时间与按需加载约定。

右键或托盘的「任务日志」在本地复盘的日志页直接展示内容，经受限 IPC 读取固定的当前与上一份轮转文件。按字节从末尾读取，每次最多显示 40 条完整日志。空文件、读取失败及轮转后旧页失效时可在窗口内刷新。

验证覆盖完整 agent 与天气回归、桌面构建、桌面壳、隐藏 Electron 的深浅色和窄窗操作，以及使用实际主站计划命令和隔离 SQLite 的端到端核对。实测写入 1.5 小时后读回一致，计划继续进行。仅本地开发和隔离验证。

## 2026-11-20 JST · 气泡空闲关闭

对话气泡打开后，30 秒没有输入、按键、点击或修改控件就自动关闭。移动鼠标和滚轮都不会重新计时，查询及登记处理中暂停，收到回复后重新计时。气泡不滚动，短回复预览最多两行，截短后可点击「看全部」。未发送文字和当前输入用途仅在同一个绯月进程内保留，重新打开会恢复。手动关闭沿用清空草稿的行为。仍运行旧主进程时，空气泡可以自动关闭，已有草稿保留在气泡内直到重启后启用草稿恢复。

沿用当前气泡开发说明和全局框架偏好，无新依赖。187 项 Agent 测试、实际隐藏 Electron 的 10 秒计时/草稿/查询保护，以及共同标题栏和 300/360 像素浅深色检查通过；使用隔离资料和模拟服务。此次调整另通过 17 项气泡客户端与宿主测试，以及隐藏 Electron 的鼠标移动、滚轮不续时、多行回复和全文入口检查。
### 旧格式计划提醒的工时登记

旧列表带有来源、编号和版本，却缺少 plannerWork。截图问题发生在这一分支。桌面先显示输入框，提交前单独查询主站派发，核对本人可见的提醒、东京业务日和版本，再调用计划已有的 record-dispatch 命令。里程碑与过期、已处理的派发沿用主站限制。主站列表另返回当天已登记工时，刷新页面或重开进程可以直接回看；旧客户端仍可读取原本的待处理 items。

从仓库根运行 `node personal-digital-companion/tools/test-planner-hours.mjs`，会用实际计划处理器、subscriptions-api 路由与内存 SQLite 完成一次全程登记并从两端回读。另有隐藏 Electron 窗口使用缺失派发信息的列表实测输入、按钮及刷新。已同步本机 myapp、subscriptions-api 的 reminder-review.mjs，两个 Worker 的 Wrangler dry-run 打包通过。云端表结构、绑定与凭据无变更。当前为本地开发验证，生产效果待对应服务发布并由用户确认。

2026-11-20 JST，今日任务提交工时使用正式云端模板 `planner.hours.record`。模板定义在 `agent/seeds/tasklist-registration.sql`。部署时需要将该种子应用到 COMPANION_DB，以便任务清单返回模板。现有表结构可直接使用。桌面从选中项目填入提醒、派发、日期与版本，用户只填实际小时数。任务回执保留主站派发编号、实际小时和登记时间。执行后第一次读回失败时按原任务号查询回执。

复核依据包括上述开发约定、`docs/TASK_TEMPLATE_PREVIEW.md`、`docs/TASK_SUBMISSION.md` 和全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`。沿用既有云端任务与计划派发，回读使用同一主站数据。专项测试以 `--source` 测源项目，省略该参数测本机集成副本。两次均登记 1.5 小时并模拟回执中断，最终只有一个主站登记事件。另通过 200 项 Agent 测试、33 项 API Worker 测试、桌面壳和隔离 Electron 今日任务测试及 API Worker dry-run 打包。本次未应用生产种子或发布。
## 2026-11-20 JST · 逐屏检测全屏和桌宠避让

沿用 `desktop/watch-windows.ps1` 的本地可见窗口快照，由 `desktop/movement.mjs` 按窗口前后顺序检查每块显示器。先找能盖住该屏工作区的上层窗口，再比较它与整块屏幕的物理像素边界，允许 1 像素舍入。忽略最小化窗口，较小的浮窗不影响判断。任务栏自动隐藏时，实际铺满显示器的最大化窗口也触发避让。

`desktop/shell.mjs` 在收到改变占用状况的快照时直接重新定位。普通行走的路线、拖动和窗口依附都避开已占用的屏幕。当前屏被占满时解除依附和移动，去空闲屏右下角。全部占满则使用主屏完整边界停靠，释放后恢复工作区定位。显示或隐藏状态及锁屏设置保留。复用了既有窗口观察、逐屏缩放和角落定位，设计依据为 `docs/reviews/MULTI_DISPLAY_ROAM_REVIEW_2026-11-19.md`、项目备忘录索引 `docs/TASK_TEMPLATE_PREVIEW.md` 以及全局 `FRAMEWORK_PREFERENCES.md`。

桌面壳、行走、依附、朝向、动作优先级和 Electron 标题栏回归通过。桌面壳用可控快照覆盖失焦全屏、普通最大化遮挡、跨两屏的窗口、混合 DPI、屏幕热插拔和固定解除。专用 Electron 测试 `tools/test-fullscreen-electron.mjs` 在本机两块真实显示器上用隐藏原生窗口验证了逐屏释放及主屏实际停靠坐标，全屏应用的窗口快照为模拟输入。另跑既有 `tools/test-pc-settings-electron.mjs --screen-only` 时在隐藏角色画布等待像素的步骤超时。未对用户正在运行的桌宠或前台应用切换全屏。

## 2026-11-20 JST · 本地 AI 思索

**本地 AI 调度约束：并发上限为 1。** 绯月当前使用的 Qwen3.5 0.8B 文本推理入口只接受一个活动请求。所有调用方必须串行安排本地推理任务，包括同一任务链拆出的子任务。等待当前请求结束后再提交下一项。收到 `LOCAL_AI_BUSY` 表示该请求未被接收，需要执行时由调用方稍后重新提交。

2026-11-20 JST 使用真实 Electron 入口同时提交 5 个请求，1 个完成，另外 4 个立即返回 `LOCAL_AI_BUSY`。桌面入口和推理子进程均检查忙碌状态。

原始需求为绯月启动后异步加载 Qwen3.5 0.8B，先用本地模型解析聊天和用户指令，按时间预算复核并提示进度，日志保留总执行、本地和云端用时。参考项目规则、桌面开发说明、TASK_TEMPLATE_PREVIEW.md 的备忘录索引和全局 FRAMEWORK_PREFERENCES.md。复用现有气泡、提醒确认、随口登记和任务日志。

首帧显示后用 Electron 自带的子进程加载 Qwen3.5 0.8B Q4_K_M 和 2048 token 上下文，CPU 上限四线程，正常启动只加载一次，退出时停止。应用使用 `desktop/models/Qwen3.5-0.8B-Q4_K_M.gguf`，本机权重与 G:/t2t 下已校验版本共享磁盘文件。Electron 加载固定版本 node-llama-cpp 3.22.3 的预编译库。应用启动、推理和回退均无需下载权重或编译。模型加载失败由原路由接手。

气泡显示「理解输入」及实际发生的复核，最多复核两轮，单次本地思索共允许 6.5 秒。根据上一轮实测耗时决定是否继续。可直接回答的闲聊留在本地。明确的登记、提醒、重启、联网、天气和截图继续使用原有路由和确认，交给原流程的用户输入保留原文。自动识别的用户指令也算任务处理记录。任务日志显示总计、本地思索和云端流程三项毫秒值，云端流程从交给原有流程算到返回该流程结果。本地模型探测失败码、任务操作和关联编号可追踪。分段日志保留时长和状态，原文沿用加密对话记录。

复核时修正了小模型将天气归为闲聊的情况，明确入口具有优先级。验证包括 19 项问答及重启相关 Node 测试、桌面壳首帧后单次加载、真实 Electron 气泡回归、共用标题栏浅深色窄窗口检查，以及隔离桌面壳使用真实 Qwen 模型和模拟云端的端到端检查。最终一次测得首帧后约 1.78 秒模型就绪，普通问候的本地思索 2.39 秒，一次含复核的模拟登记约 4.30 秒。使用 G:/t2t 中的独立测试资料。当前运行中的桌面端需重启一次加载新主进程。本次无数据库迁移。

### 本地 AI 连接测试（2026-11-20 JST）

「设置与维护 → 云端连接」增加「测试本地 AI」。使用同一个 Qwen3.5 0.8B 实例发送固定问候，弹窗显示回复、用时或失败码。云端未配置时仍可测试本地模型。任务日志记录连接测试结果及耗时。沿用本地模型思索的设计依据和共用月印弹窗。隔离 Electron 实测冷加载并回复约 4.12 秒，模拟缺少权重时显示专门提示，模拟云端验证两个按钮各自只触发所选流程。桌面壳、共用标题栏以及深浅色消息框回归通过。运行中的绯月需重启后加载此更新。

### 绯月本地系统提示词（2026-11-20 JST）

Qwen 会话通过 local-model-process.mjs 中的 systemPrompt 加载绯月人设。按用户设定扮演年轻成年的妻子与私人助理，结合用户最新输入判断闲聊、需核实的内容和明确指令。提示词区分提醒、随手记、日记和活动登记，具体信息值得留存时先问用户。给出空闲问候和待办检查的行为约定，自动问候和定期读取待办仍待桌面宿主接入。沿用现有的路由、执行回执、复核轮数及时间预算。本次只修改本地系统提示词，无新增依赖、配置界面或数据库改动。参考项目开发指南和全局 FRAMEWORK_PREFERENCES.md。

隔离真实 Electron 和 Qwen 在 G:/t2t 验证 11 个合成场景，问题涵盖身份、问候、陪聊、记录、提醒、动作意图、外部查询和询问是否留存。复核修正了初始化提示词把身份提问归为任务、把动作指令答成已完成以及漏问是否留存的情况。最终各场景约 1.9–4.5 秒，原有固定问候连接测试可正常回复。疲惫陪聊样例仍有重复询问已给出信息的措辞。共同标题栏浅深色和窄窗口回归通过。重启现有绯月后加载新版提示词。

2026-11-20 JST 身份提示修订。自我介绍以绯月、妻子和助理的身份为主，桌面精灵保留为运行背景。日常话题直接用第一人称回应。明确问名字、身份或关系时使用短提示，避免小模型串用普通问候和动作示例。登记与提醒流程沿用原设计。真实 Electron 和 Qwen 验证了三个身份提问、常规聊天、留存询问、登记及动作分类。运行方式样例仍被归为任务，普通闲聊样例出现虚构的练琴经历。共用标题栏浅深色和窄窗口回归通过。重启绯月加载新提示。

2026-11-20 JST 本地对话重复旧答案修复。11:17–11:18 的任务日志显示异常会话由本地模型完成，云端用时为零。该实例的模型在 11:05 已加载，晚些时候写入的身份提示词尚未生效。G:/t2t 用旧提示词及同样的上轮语境复现了四次相同的问候。新代码按用户与模型角色分开传入上轮，单独提交当前问题。明确的名字、身份、关系和称呼问题只使用本轮与已设定的身份资料，本地模型的结构化输出受该资料约束。身份问句后的明确任务保留任务初判。复用原会话、确认和登记流程，无依赖或数据库改动。参考本节原有设计依据及全局 FRAMEWORK_PREFERENCES.md。真实 Electron 和 Qwen 通过 12 个场景，包含截图中的四句、基于上轮内容的追问、普通聊天、随手记建议、任务和天气。普通闲聊仍偶尔重复询问用户刚说过的细节。共用标题栏、浅深色和窄窗口回归通过。桌面端重启后加载此修改。

### 日期归档与本地图像问答（2026-11-20 JST）

桌面正式入口的归档根目录为 `F:/feiyuememory`。以东京时间生成 `年/年-月/年-月-日`，对话与图片按提问日期放置。当天的 `复盘.html` 可直接用浏览器打开，图像、通信日志使用相对路径。整月打包时选择年月目录即可。日期包按实际内容生成对话、任务、日志、图片、缩略图和图片问答目录。程序、模型和凭据留在原位，任务执行器继续使用本机 SQLite 处理重试与未完成的回执。

`desktop/memory-archive.mjs` 生成普通 UTF-8 JSON、JSONL、HTML 和图片文件。Windows 文件锁短暂阻止原子替换时稍后重试。归档管理目录记录旧版导入进度，仅在正常启动补录完成后写入完成标记。预导入用原 Windows 用户的 Electron 解密旧对话并按天合并旧日志。旧文件保留。开发依据见本项目开发说明、`docs/TASK_TEMPLATE_PREVIEW.md` 的备忘录查阅记录及全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`。沿用现有复盘窗口和任务日志分页，缩略图按需加载。

`desktop/local-vision.mjs` 通过本机回环接口使用原 Qwen 权重和 `G:/t2t` 中的视觉投影。原图、缩略图和问题写好后才处理图片。模型明确无法判断、没有完整输出、推理失败、超时或要求像素蒙版时，沿用截图问答的云端接口。该接口返回文字。本地识别的答案仍可能有误。归档写入失败时返回可重试错误。取消请求不触发上传。

验证执行 `node --test agent/tests/*.test.mjs`（206 项，204 通过，2 跳过），并用真实 Electron 运行 `tools/test-memory-electron.mjs --real`。真实 Qwen 正确识别合成图片编号，本地成功时零上传。受控云端替身收到一次不支持的抠图请求，核实了回退分支。复盘窗口能实际加载缩略图，搬走日期文件夹后离线 HTML 也能显示图片。另验证 F 盘写入失败、取消、跨东京午夜重试与旧档重复导入的行为。

### 本地对话角色与重点复核（2026-11-20 JST）

按用户实测纠正夫妻角色扮演的称呼方向，并复核情绪反馈与重点提炼。11:39:48 JST 模型已重新加载。11:40 及 11:43 的日期归档显示情绪反馈、称呼答复由本地模型完成，天气另走数据接口。隔离真实 Qwen 用上一轮已有答复重现了通用问候和称呼反转。原因是本轮口语问法没有进入明确称呼规则，回到通用模型，且返回非空文字就被当成有效答复。沿用本项目本地问答说明及全局 FRAMEWORK_PREFERENCES.md。

三轮测试后同步独立通过的称呼改动。常见口语问法使用绯月自己的名字，双方称呼方向使用既有角色资料。同步内容为已验证的路由片段，沿用原身份输出约束。角色与情绪回复分段、从原文筛选要点的试验记录位于 G:/t2t。短消息实测保留了原文时间及未完成项，开放对话仍会说反是谁先表达心意，较长消息会选到无关背景。此次只接入称呼修复，情绪回应与长消息筛选仍未达到验收要求。6 项问答宿主回归及真实 Electron 问答、浅深色和共用标题栏检查通过。现有进程重启后加载称呼改动。
### 绯月问答气泡的图片和文本附件

在气泡中拖入一个图片或 UTF-8 纯文本文件，也可用 Ctrl+V 粘贴图片。单独发送附件时，绯月默认描述图片或概括文件。图片使用既有的本地识图和云端回退流程；纯文本通过文字问答接口发送，文件内容不会作为提醒、登记或搜索指令执行。单张图片输入上限 20 MB，读取后最长边缩至 2048 像素；单个文本附件上限 3500 字，超过时在输入区提示。无操作关闭后可在本次运行中恢复附件草稿。

附件使用浏览器 File API 和已有 Electron 桥接。重新启动绯月后载入本次主进程与预加载变更。开发依据为本项目需求变更、`docs/TASK_TEMPLATE_PREVIEW.md` 中的备忘录索引和全局 `FRAMEWORK_PREFERENCES.md` 的低负载约定。窗口回归入口为 `tools/test-screen-question-electron.mjs --attachments`。

### 本地回复自审（2026-11-20 JST）

按用户要求，绯月发出本地草稿前审核人设、称呼方向、当前需求、重点和基础逻辑。审核意见必须能定位到原话或草稿，基础角色与空泛回复另做确定性检查。需修改时把原稿、具体反馈、当前问题和上一轮语境传给重写，再进入下一轮。最多三轮，通过即停。第三轮仍有问题或超时，弃用草稿并沿用已有回退。固定身份资料和简短问候以明确规则检查。本地通用问答总时限设为 12 秒，原意图判断仍限 6.5 秒。气泡用现有等待状态逐轮显示自审和重写。

参考当前本地问答设计及全局 FRAMEWORK_PREFERENCES.md。隔离真实 Electron 与 Qwen 测试在 G:/t2t 完成。回应爱意样例经一次反馈重写、第二轮通过，约 5.98 秒。询问称呼、上文颜色、随手记建议、普通问候、提醒和天气分流通过。冷淡反馈样例三轮仍拒绝，进入原回退路径。两条明确总结样例仍被原意图阶段判作任务，未进入回复自审。可控模型实际通过逻辑矛盾反馈传递、角色错误拦截、已答内容的漏答误报、第三轮终于通过及三轮拒绝，验证回路上限。6 项问答宿主测试、真实 Electron 气泡及共用标题栏浅深色窄窗口回归通过。本次无依赖或数据库改动。重启绯月加载。

### 称呼反问与继续聊天（2026-11-20 JST）

12:11 JST 语句由本地 Qwen 完成，云端耗时为零。截图时进程在 11:39 已载入模型，尚未载入之后的回复自审。同一权重用旧版本复现了两条相同的称呼反转，也用已加自审的基线复现，发现口语反问未进入明确称呼路径，而且自审漏拦了“你叫我老公”。此次让起草、审核及重写使用相同的称呼事实，覆盖询问如何称呼用户、两种纠正反问及草稿中直述的错误方向，同时保留引语、否定句和复合指令。参考项目本地问答设计及全局 FRAMEWORK_PREFERENCES.md。

按用户追加要求，主动聊天、表达想念及分享进展时先回应当轮意思，再接一个话题或轻松问题。邀请聊天和结束话题增加简短的生成与重写指引，自审核对说话主体和是否把分享误作交办。三轮使用 G:/t2t 中的真实 Electron 与 Qwen 验证。截图原句及相邻反问答复均为正确称呼方向，想念邀约经一次重写通过，主动结束正确说明用户先忙。单纯邀约样例仍有重复确认对方愿不愿聊天的措辞，包含报告完成及想聊天的样例三轮仍未通过，进入原有回退。规则测试、6 项气泡宿主测试及共用标题栏浅深色窄窗口检查通过。无数据库或依赖改动。重启绯月载入。

### 热加载警告与关闭的日志管道（2026-11-20 JST）

用户报告 Electron 主进程在热加载定时器调用 console.warn 时弹出 EPIPE。桌面现在把菜单、标题栏、样式和文件监听的警告写入既有任务日志，监听到的更新失败会记录文件名和原始异常。独立工具未连接任务日志时使用同步标准错误输出，终端已关闭时继续工作。修改主进程后随下次启动生效。

隔离 Electron 测试 tools/test-live-updates-electron.mjs 的 --closed-stderr 模式要求父进程关闭子进程标准错误管道。实测确认管道写入失败后提交坏菜单，任务日志含 menu-layout.json 和原始错误，原菜单仍可用；提交有效文件后同一进程更新成功。桌面壳回归通过，206 项 Agent 测试中 204 项通过、2 项跳过。


### 绯月闲聊与任务五轮实测（2026-11-20 JST）

依据本地问答设计、需求变更、TASK_TEMPLATE_PREVIEW.md 中的备忘录索引和全局 FRAMEWORK_PREFERENCES.md。补充口语称呼、陪伴和接话的引导，先核对角色方向及虚假回执，再由模型自审。重写用上一轮语境和本轮具体反馈。保留 12 秒与三轮自审上限。口语请托、明早或明晚的提醒和闲聊后的明确操作进入原登记流程，明确只聊时跳过隐式登记。针对给定的短材料，按原文摘取重点，保留时刻、数值和状态。数据库、服务配置和依赖无变更。

真实 Electron 与 Qwen3.5 0.8B 的五轮自动断言依次为 4/5、3/5、8/8、5/5、11/17。首轮有一句玩笑主体反向未被自动断言检出。五轮共 40 次，结果在 G:/t2t/feiyue-qwen35-08b-test/five-rounds。第五轮仍有进展分享未接话、两条陪聊经自审后回退、一条打趣超时、夸奖请求被复述及时间追问未答。登记、天气和搜索用模拟回执，隔离 SQLite 覆盖任务链执行和恢复。

合并现有图像和交互技能接线后，node --test agent/tests/screen-question-host.test.mjs agent/tests/desktop-screen-question.test.mjs agent/tests/registration-flow.test.mjs agent/tests/registration-ai-log.test.mjs 共 41 项通过，真实供应商联调 1 项跳过。隔离 Electron 的 tools/test-panel-titlebar-electron.mjs 通过。当前运行的绯月重启后读取更新。


### 日常对话联动登记技能（2026-11-20 JST）

用户要求结合绯月的技能登记，改善本地 AI 的表现。对照五轮对话样例、本项目本地问答与登记设计、TASK_TEMPLATE_PREVIEW.md 的备忘录索引及全局 FRAMEWORK_PREFERENCES.md，继续使用现有技能目录、版本快照、镜像测试和登记回执。选用已有技能后，向 Qwen 提供独立的短提示。日常对话技能按起草、自审与重写提供提示，明确的陪伴和打趣有审核后的本地备用回复；颜色和时间追问可引用上一轮原话。口语用法问句提供实际菜单与登记示例。登记技能仅参与本地理解，提交仍由既有入口按用户原文执行，任务日志带技能名和版本。无需数据库、依赖或服务配置变更。

在 G:/t2t/feiyue-qwen35-08b-test/skill-dialogue 使用真实 Electron 与 Qwen 对照同一组 18 个样例。基线和三轮自动检查依次为 11/18、13/18、16/18、18/18。最终人工复核仍有一条求安慰说反谁哄谁，一条回应批评时较冗长。登记、天气、联网使用模拟服务回执；隔离 SQLite 验证任务链与恢复。node --test agent/tests/screen-question-host.test.mjs agent/tests/desktop-screen-question.test.mjs agent/tests/registration-flow.test.mjs agent/tests/registration-ai-log.test.mjs 为 44 项通过、真实供应商联调 1 项跳过。隔离 Electron 的 tools/test-panel-titlebar-electron.mjs 通过。现有绯月进程重启后读取新接线。

## 2026-11-20 JST · 登录自启动与提醒延迟

右键绯月与托盘共用「设置与维护」中的原生勾选项。主进程通过 Electron 读写当前账户的绯月启动项，打开菜单时刷新勾选状态；设置失败会回读并提示。登录时由 Windows 脚本宿主等待 60 秒后启动现有 Electron 桌宠，手动入口立即启动。桌宠运行后，启动恢复提示和天气检查共用可取消的 60 秒等待，主动查天气及手动处理待办即时可用。首分钟手动查询天气只更新面板，预警去重状态留到自动检查时再写入。

隔离核对覆盖勾选与取消、Windows 外部禁用、写入失败、菜单双入口、登录启动器实际延迟及真实 Electron 天气首轮延迟。天气、任务恢复及退出专项共 24 项通过。复核处理了中断提示从独立入口提前出现的问题。Windows 注销再登录及用户自主启用待实机确认。[使用说明](../desktop/README.md) · [需求记录](REQUIREMENT_CHANGES.md)

### 空闲时查云端待领任务（2026-11-20 JST）

待领清单启动空闲时首次查询，之后间隔 15 分钟。桌面工作、查询和对话、后台图像作业、本地执行与待补传或恢复的记录都会暂缓自动查询。每页前后复查本地状态，中途变忙时保留上一份完整清单。取消退出或重启沿用原定时点。手动接取继续走原菜单和领取接口。

复用了 task-poller 的单一定时器、执行器 SQLite 状态和桌面各任务的现有生命周期。针对 900000 毫秒间隔、忙时跳过、分页中途变忙、手动执行期间及上次结果待补传做了回归。Agent 测试 212 项，210 通过、2 跳过，桌面壳和隔离 Electron 标题栏回归通过。主进程在下次启动读取此修改。
## 2026-11-20 JST · 本地复盘的提醒检查

「提醒检查」按东京日期分页，直接读取本机定时器的下次计划时间；事项检查只读已有 reminder-review 接口，区分到期清单、失败、繁忙跳过、等待及中断。待执行检查跨重启保留，空闲时执行。独立的每小时三地天气查询同时检查实况、预警、当地当天高低温及日本气象通报。普通天气变化最多每四小时汇报一次，没有变化继续静默。新预警只写地点与警报名，天气详情仍可主动打开。天气比较基线与简报同一 SQLite 事务保存，沿用旧天气去重文件中的有效记录。手动查天气不改变自动检查的计时和已读状态。

使用现有 Electron 复盘面板、原生定时器和 Node SQLite，遵循全局框架偏好的单用户、按需读取、东京时间及无新增依赖约定。依据为本项目 REQUIREMENT_CHANGES.md、开发指南及此前的备忘录索引。隔离测试覆盖真实首分钟查询、下一轮时点、第三次跳过后排队、历史恢复、查询失败、简报比较、预警短文、未读过滤和已读回看。20 分钟、1 小时和 4 小时间隔边界用可控时钟或时点验证；未访问生产数据。月度消费等尚未接入的检查不会显示为已执行。

## 2026-11-20 · 空闲 PC 领取与隔离运动登记

用户要求「任务轮询就是奔着自动接取任务去的」「任意电脑可抢 all，指定电脑的任务仅该电脑可领」。按当前要求，本地空闲时每 15 分钟扫描，先成功领取的一台执行。服务器任务技能可提交 all。新增只读回显模板及运动登记模板。运动实验以隔离业务库内一条当前时间的「躺平」及匹配的最终回执验收。[接口与行为](TASK_DISPATCH_HANDOFF.md)。

## 2026-11-20 · 电脑登记范围、严格串行与领取上限

用户要求「将对象扩大为 日记，随手记，吃喝，撸管，提醒，长期任务登记投入时间，指定名称的提醒移动到指定日期（今天，明天，指定日期）」，并要求「测试任务链的执行（严格串行）」及多任务时限制本机接取数量。沿用每台电脑最多 2 项执行中、每次空闲轮询最多自动领取 1 项。核对全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 与项目 `AGENT_CHAIN_DESIGN.md`、`TASK_TEMPLATE_PREVIEW.md` 所列备忘录查阅情况，复用既有主站业务接口、抢领条件和任务链表。[行为与验收](TASK_DISPATCH_HANDOFF.md)。

## 2026-11-20 JST · 从绯月创建服务器文字生图任务

用户要求从绯月提交服务器生图任务，接入原有队列。PNG 存执行电脑的对话归档和任务复盘，服务器仅保存任务号、状态与结果回执。

在「问绯月」输入 `服务器任务：生图：一只橘猫坐在雨后的窗台上，水彩画风。`，核对「文字生图」、目标 PC 和原文，点「提交并领取」。创建成功先显示服务器任务号，后台继续生成。可用 `服务器任务：列表` 核对模板。明确需要由任意支持的电脑领取时用 `服务器任务：派给 all，生图：一座雪夜灯塔。`。确认框取消时不会创建提交号。部署时需同步 agent/seeds/tasklist-pc.sql 的 pc.image.generate 条目，执行电脑需载入新桌面代码并已配置 ComfyUI 和本地归档。

服务器仅接收 prompt 与标准 PC 任务字段。成功回执含 job_id、format、width、height、archived。图片报告保存服务器任务号；默认归档根目录为 F:/feiyuememory。失败沿用标准 FAILED 回执，具体步骤和错误在本机查看。同一服务器任务绑定同一本地图像作业。设计沿用 TASK_TEMPLATE_PREVIEW.md 的备忘录索引和全局 FRAMEWORK_PREFERENCES.md 的最简原则。

联调命令为 `node personal-digital-companion/tools/test-server-image-live.mjs --live`（从工作区根目录运行）。使用隔离的 Worker 数据库、模拟桌面 IPC 和真实本机 ComfyUI，输出及测试归档在 work/server-image-qa。两次独立建单均实际生成并归档 512×512 PNG，最终测试任务 734bd5bc-d212-4bd7-8d90-cccce2fff7c8 收到 COMPLETED。单测 server-image-task.test.mjs 另验证派给 all、无模板、空提示词、注入失败和同一任务不会重复生图。线上发布与当前桌宠进程加载另行进行。

资源登记采用 resources.create 和 pc.resources.create，使用 resource-registration 技能。业务接口 POST /api/resources 接收 body（标题）、note（完整正文）、url 和 category_id。模板来源是 agent/seeds/tasklist-registration.sql 与 tasklist-pc.sql。

## 2026-11-21 JST · 正式 Windows 安装源码合入主线

本次以 GitHub 主线 `cbc6dea` 为基线，合入 `59b3e43` 记录的 14:10 JST 正式安装版。沿用安装版的桌面模块、菜单与气泡、动作资源、版本化技能及本机花园 REST 和工作队列。终端绑定与本机运行任务查询等共享模块随桌面依赖同步。保留主线的工时接口、日记原文、生图结果恢复，以及云端配置和迁移。没有引入开发区的情绪、此刻所想、环球之旅或 Tavily 功能。

按用户确认补齐三处接口兼容。随手记只提交用户确认的图库回执，模型提供的图片地址留在草稿之外。任务模板种子对旧定义只补缺少的可选 `photos` 字段，可重复加载。鱼与熊掌复用原文、标题、分类和网址的登记规则与固定业务回执。设备任务清单可选 `scope=standalone`，过滤逻辑发生在分页之前，省略参数时沿用原清单。Electron 巡检使用任务日志的前后翻页控件。四个技能的源文件与已发布快照一致，修正摘要后保留原版本号。

本次为 Git 源码整合。Windows 安装版和 Cloudflare 服务不随这次 Git 同步更新。

2026-11-20 JST，鱼骨图 A10「陪伴记忆」中的绯月日记、悬念和念叨进入子项目验收。已跑通本机 4B 写作、追加与断线恢复、按回合续问，以及只读网页和原记录回链。主站接入和部署待后续确认。[代码范围、检测和本地 Worker 启动命令](reviews/FEIYUE_MEMORY_IMPLEMENTATION_2026-11-20.md)。
## 2026-11-20 JST · 绯月手记四轮自审

手记专项 13/13，本机 4B 及隔离 Worker 回链回归通过。对话清洗、段末评价、缺失归档、旧念叨补传和服务身份检查已修正。全量启用主站契约时，DeepSeek 截断回复测试仍有一项失败。主站尚待接入。[四轮审查与复测记录](reviews/FEIYUE_MEMORY_FOUR_ROUND_AUDIT_2026-11-20.md)

## 2026-11-20 JST · 情境动画

七段透明视频已进入正式资源目录和本地桌宠构建。复用已有播放器、角色输入优先级、未读计数、日记及评价作业和气泡登记路由。退出或重启等待本次退场视频的结束回执，播放故障会取消退出。依据为[原始需求及追加决定](REQUIREMENT_CHANGES.md)、[动作与素材约定](MEDIA_TOOLS.md)、[动画设置设计](ANIMATION_SETTINGS_DESIGN.md)及全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 的最简与按需加载原则。项目备忘录检索情况见 `MEDIA_TOOLS.md`。

晚间学习判断复用到期事项轮询。子项目的 `GET /api/reminder-review` 增加布尔字段 `dailyStudyComplete`，按当天标题含“多邻国”“多鄰國”或“Duolingo”的提醒及当天长期计划的实际登记记录核对。两类均须有完成证据。桌面沿用检查日志按东京日期去重，旧服务缺字段时跳过。未变更生产数据库，本次未合并或部署主站。

复核发现原有依附动作会遮住本地任务，已在任务开始时解除依附并验证工作切换。七段各 145 帧，源片边界情况见[资源说明](../assets/desktop-media/README.md)。`node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs`、`node tools/test-pc-settings.mjs` 及提醒、计划工时和手记隔离测试通过。真实 Electron 隔离窗口验证入场首播、两种随机结果、夸奖遇工作让位、登记路由、隐藏后退出及重复退出，最后一轮退场用时 6075 毫秒。标题栏和受控重启回归通过。完整气泡回归曾在两条提醒已经写入后等待状态文字超时，原样重跑通过。桌面动作验收用隔离任务和写作状态，用户实际资料及晚间线上结果未验证。播放规则见[桌宠使用说明](../desktop/README.md)。
## 2026-11-20 JST · 手动看绯月写日记

桌宠右键或托盘的「特殊菜单 → 看绯月写日记」会显示桌宠并启动她自己的手记流程。手动触发跳过本周期的时间判断，沿用原有取材、写作动作、草稿和提交逻辑。正在写时重复点击可继续观看；忙碌时通过通知提醒稍后再试。已有桌宠进程重启后加载菜单动作。

本地验证运行 `node tools/test-desktop-shell.mjs`、`node --test agent/tests/personality-memory.test.mjs`，以及隔离 Electron 的 `tools/test-context-actions-electron.mjs` 和 `tools/test-panel-titlebar-electron.mjs`。菜单用例使用模拟模型和隔离资料，核实本周期已写、隐藏后通过菜单显示、重复点击、忙碌和离线草稿；写作动作由 Electron 播放器验证。


## 本机安装更新与验收

每次更新本机桌宠功能，先核对桌面快捷方式的应用参数、登录启动项及运行进程所加载的应用目录，记录当前安装基线。在该基线上准备候选，按实际需求合并和验证，保留本机资料与项目既有功能。先在实际安装项目根目录追加发布审核记录，按用户授权更新此目录，使用受控重启等待回执。更新后核实快捷方式、登录目标、新进程与正常功能入口，把结果、待核对项和恢复基线写入开发及部署纪要。

本次开发目录和正式安装目录不同。已确认的菜单、情境动作、本地模型负载分档与纠正时限、登记确认及三图位、东京相对日期、提醒意图和连接诊断均在正式安装基线上合并。业务原型、云端供应商策略和 Worker 发布另行管理。安装结果以项目根目录 RELEASE_REVIEW.md 的本次回执为准。

**2026-11-21 JST 流程修订。** 本机功能更新按正式安装版受控重启、实际入口验证、交付已确认的登记清单执行。调用方可提前保存草案；提交前必须按现行花园登记口径将完整清单给用户过目，取得明确确认，再按重启后实例的 `GET /infoguide` 将该清单作为一批交付。登记内容和字段沿用现行规则，实际结果或拟写内容变化时展示差异并重新确认。发布纪要分别记录安装结果、批次编号及最终登记结果。接口未就绪时保留待交付状态。本条记录项目规范；接口的正式地址和可用版本以其上线验收为准。操作步骤见[项目约定](../AGENTS.md#本机桌宠功能更新)。

## 2026-11-20 JST · 重新置顶、奶油联想云与本机补评

显示桌宠后立即用 Electron 的 pop-up-menu 层级恢复原生置顶，继续使用非激活显示。Windows 隔离实例的原生标记在首次显示和两次外部取消置顶后重新显示时均为真，焦点保持在原窗口。

奶油色联想云由现有任务、记忆和轮询流程推送状态，跟随人物窗口，支持阶段、真实计数、等待与收起。特殊菜单「补写本机任务执行评价」逐日读取归档中的任务记录与生图报告，沿用原评价的稳定编号和逐条事务，处理完的条目在重复运行或中断恢复时跳过。测试资料包含七天以前的任务和同日非任务对话。

设计参考项目规则、开发纪要及 G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md 的紧凑反馈与最简实现约定。在项目索引和全局规则中未定位到另列的专用开发设计备忘录。本机快捷方式、登录启动项和运行进程都指向 .release-feiyue-handbook-desktop-20261120 安装树；实际部署结果见其根目录 RELEASE_REVIEW.md。


## 特殊菜单手动写日记的进度和回执

用户反馈「看绯月写日记无效」。旧菜单手动调用绕过时间门槛，正常结束时丢弃返回值。现在点选立即显示绯月的写作进度，同一任务重复点击重显进度。同步回执按已确认并从本地草稿队列移除的段数统计，包含本轮补传；无需补写、中途暂停、失败有各自回执。已覆盖的材料仍使用原编号避免重复入册。安装候选的菜单测试、日记数据测试和全量 251 项通过。


## 2026-11-21 JST 本机任务评价已有、日记未入册

本机执行记录可包含多次操作及传输回执。模型清洗返回空文本时，保留每次已知业务结果和当天有意义的任务进展，避免只有回执却没有实际结果。保留双方有内容的对话。对既有空缓存沿用相同素材编号及评价，已提交的旧段落保持原样。补评窗口反馈扫描、已有和新增的数量；日记反馈本轮上传段数。纯网络回执仍可过滤。核验为隔离资料，见 agent/tests/personality-memory.test.mjs 的旧缓存、再次运行及模拟服务端回读用例。


## 2026-11-21 JST · 自动领取任务完成汇报

用户反馈自动领取的任务完成后缺少明确汇报，例子是只做生图。原流程在完成时清除进度，生图只在提问面板关闭且系统支持时尝试发送系统通知。现在自动领取流程收到最终完成回执后，绯月用本机消息框汇报任务名称、编号和回传状态；本机已完成且回传抛错时说明云端回执待确认。已归档的生图显示尺寸，点击「查看成图」可打开本机 PNG。查看或关闭汇报独立于回传流程。成功、回传断线、下一次轮询不重复报告及非生图任务已用隔离资料验证。


## 2026-11-21 JST · 读者脚本与上传结果

页面必须用与正式打包相同的脚本在浏览器验收列表和实际打开的正文。桌宠独立读回已提交段落后再删除对应草稿。验证及本次部署状态见项目根目录 RELEASE_REVIEW.md。


2026-11-21 00:14:06 JST 本机发布完成。按用户明确指令安装自动任务汇报，六项文件摘要全部匹配。备份目录为开发树 personal-digital-companion/output/automatic-report-twnv0i81/preinstall-6dmi0lur。核对三条任务均完成且无待处理图像作业后，通过 Windows 正常关闭主窗口，等待应用完成退出处理，再按原参数启动。原 PID 14728 退出，00:13:46 JST 新主进程 PID 8908 加载正式安装目录，主窗口响应正常，桌面快捷方式与登录入口均匹配。安装后从正式目录运行 node --test agent/tests/server-image-task.test.mjs agent/tests/pending-poller.test.mjs，14/14 通过；真实新任务的弹窗待自然触发。本次仅本机更新，花园未登记，未提交或推送 Git。

## 2026-11-21 JST · 绯月手记按日取材和写前定情绪

本次开发依据 [用户原话、东京日期口径及空来源行为](FEIYUE_PERSONALITY_MEMORY.md)。沿用已有独立主站日记、花园部署明细、Paylog 查询和桌宠服务身份，按日期分页只读。个人日记以登记日归属，部署以实际部署时刻归属，账单以消费日归属。当天缺哪一类就省去哪一个小节。部分读取失败可以继续写已取得的事实，后续恢复按素材标识补入。无数据库迁移。已接入工作区内现有手记发布工作树的主站和 API；运行中的桌宠、线上服务及历史手记没有更新。

在写新段前，先汇总已有评价与待写素材形成基础情绪，再分开生成各段和篇首。写段落时只给本条事实、归属及基础情绪；篇首另行汇总。新来源段落有来源摘记，便于和绯月的主观感受对照。沿用《FRAMEWORK_PREFERENCES.md》的最简设计和东京时间约定，使用已有服务和数据库；未找到另设的项目设计备忘录。

本机验收在 personal-digital-companion 目录运行 `node tools/personality-memory-preview.mjs --serve`。预览使用隔离测试数据并自动初始化，无需配置真实账号。自动验证命令为 `node --test agent/tests/personality-memory.test.mjs`、`node tools/test-desktop-shell.mjs` 和 `node tools/personality-memory-preview.mjs --visual`。手记测试 19 项、八种来源组合、失败恢复、桌宠壳、七个面板和桌面/手机阅读页通过。集成工作树主站 843/843、API 34/34。子项目全量 260 项有 1 项供应商兼容性测试失败：当前主站 DeepSeek 客户端拒绝截断响应，另一个开发中用例预期保留部分文本。该用例独立复现，未改动其实现。
真实本机 4B 隔离回归中，三类样本共同形成基础情绪「欣慰」。部署段经过断言未混入散步、银杏、书名或账单金额；篇首先独立概括本机互动，再按来源逐项留下书店 380 日元、看银杏、绘图支持导出 PNG 三个样本事实。正式用户资料与已登记两篇手记未用于写入测试。

## 2026-11-21 JST · 手记范本技能化

用户指出新版手记范本也需同步到绯月自己的技能。新增 diary-writing 1.0，版本化保存成篇范例与六个模型阶段的短指令；每轮写手记或补评只解析一次。宿主继续负责三类来源、空块隐藏、东京日期、脱敏、保存与幂等。模型收到本轮指定阶段的提示和结构化字段，既有推理日志带技能名及版本。

总控 feiyue-interaction 2.0 指向该技能。菜单检查另补齐“接着解释上次的事”和“恢复本机任务终端 ID”到现有技能的映射。验证包括 python -B tools/test-skills.py（5 项）、node --test agent/tests/personality-memory.test.mjs（19 项）、node tools/test-desktop-shell.mjs、桌面构建及 Electron 七面板。此项为开发树更新。

## 2026-11-21 JST · 绯月本机 REST、花园登记和批次恢复

原始要求和确认顺序见 [需求变更](REQUIREMENT_CHANGES.md)。设计参考根目录 CLAUDE.md、开发指南、`G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`、花园子项目 `docs/DETAILED_DESIGN.md` 及集成项目的实际花园模型、迁移和已提交登记包。独立全局及项目设计备忘录的检索情况延续既有设计记录。采用原生 HTTP、SQLite、现行花园模型、既有 Wrangler 和桌宠工作节点。确认摘要及每步 SQL 随本机批次入库，精确 SQL 的 Git 提交先于执行。

已实现调用方只读制单、用户确认后入队、串行执行、逐步落盘、原编号重试和重新确认后的续办、全批独立读回、归档后清理。一次批次产生一份复盘和手记素材。正式地址、AI 调用、暂存文件及发布后切换条款见 [本机花园登记接口](LOCAL_GARDEN_API.md)。

隔离验证包括真实回环 HTTP、临时 Git 包、独立 SQLite、写后强制退出、回执丢失、基线改变、最终校验失败、按原编号续办及归档失败。`agent/tests/local-rest-garden.test.mjs` 七项通过。`node tools/test-desktop-shell.mjs --garden-api` 从桌宠壳启动测试实例，验证工作节点、奶油云、完成通知和记忆目录中的一条任务。桌面构建、常规桌宠壳及隐藏 Electron 七面板通过。启用 `COMPANION_HU_SHI_MAIN_SOURCE=G:/cloudflare/myapp` 的全量 Node 回归 262 项，261 通过。既有 DeepSeek 截断响应契约用例在 `registration-ai-log.test.mjs` 第 477 行单独运行亦失败。

对照需求复核时，补齐了已确认余项沿用原批次、最终回读时间持久化、日记归档失败后的恢复和 AI 可查的花园字段。正式安装版、正式端口和生产 D1 的写入验收留待实际发布。全局条款暂存于调用手册，正式安装和受控重启验收是自动审批要求的切换前提。

## 七天手记质问（2026-11-21 JST）

依据 [原始需求及单一主对象口径](FEIYUE_PERSONALITY_MEMORY.md)，沿用 `docs/TASK_TEMPLATE_PREVIEW.md` 中的备忘录查阅记录和 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 对最简实现、按需加载、东京时间的约定。手记质问技能走现有版本目录与 4B 调用。桌面复用念叨缓存、问答气泡、复盘及轮询器。首次提问先核实云端逐字引文并登记主篇，断网时新题等待后续轮询；已经开始的问答可在本地续办，上传复用同一 ID。服务端沿用现有表和单个待处理事项的唯一索引，无迁移或历史回填。

用两篇虚构的花园部署手记验证本机 4B 能指出周四与周五的正式发布时间冲突，得到测试环境的解释后直接收笔。专项用例见 `agent/tests/diary-audit.test.mjs`，覆盖单一主篇、跨篇去重、原文留机、重启续答、忙时暂停、长回答中段、拒答、两轮上限及气泡入口。隔离 Worker 和隐藏 Electron 覆盖桌面与窄屏阅读页的多篇引文、唯一主篇入口。实际入口为「轮询设定 → 手记质问」及「本地复盘 → 待确认」。开发工作区和主站/API 集成工作树已更新，正式环境待发布。

2026-11-21 JST，四轮自测补齐篇号别名去重、重复追问的结束状态和收笔情绪归属。真实 4B 与离屏气泡均已复测。[四轮结果、命令和验证边界](reviews/FEIYUE_DIARY_AUDIT_2026-11-21.md)

## 2026-11-21 JST · 绯月本机花园 API 四轮自测与合规检查

按用户本次指定的四轮执行。核对依据为本项目需求变更、AGENTS.md 的提交前确认与本机升级规范，以及 docs/LOCAL_GARDEN_API.md 的六个端点与恢复约定。测试使用临时 Git 仓库、回环随机端口、SQLite 和隔离桌宠资料。

| 轮次 | 实际检查 | 结果和修正 |
| --- | --- | --- |
| 1 | 确认声明、摘要、Git 精确 SQL、并发重复 POST、花园模型字段 | 加入 Windows 多行字段后复现有效请求返回 409。含 CR 的字段改为按 UTF-8 字节生成 SQLite 文本表达式，避免 Git 换行转换影响登记原文。原样回读和篡改拒收均通过。 |
| 2 | FIFO、逐步状态、整批校验、受控暂停 | 在读取基线时暂停，原实现仍写入一次。现先持久化 running/checking，读完在写入前复查可执行状态。暂停期间零写入，恢复后按原顺序完成。 |
| 3 | 子进程强制退出、远端已写但丢回执、基线变化后续办 | 复现无关修订使已到位的步骤无法续办。自动重试保留原检查，经重新确认的续办用新确认基线核对目标终值及归属，记录实际核对修订。过期确认被拒绝，续办后原任务只有一条复盘。 |
| 4 | 桌宠壳端到端、隐藏 Electron 任务管理及其他六个面板 | 经桌宠壳的真实 REST 接单，单独断言本批次进入工作、结束工作、完成后收云、桌面汇报及一份日记素材。Electron 验证 0/1 核对基线及 1/2 核对写入结果。桌面构建与七面板通过。 |

合规检查的全类型用例通过主项目实际花园模型在隔离数据库制单，涵盖接口列出的 12 类登记。14 步串行执行，核实两个项目的部署明细及对应版本、种子落地、数据源关联增减、外键完整性和单份归档。HTTP 用例覆盖说明、分页、详情、提交、重试及重新确认后的续办。用户的明确确认由调用方取得并留存，接口校验其声明、清单摘要及已提交 SQL。最终复核或归档失败保留临时资料，成功后清理。步骤状态和恢复行为已同步到 infoguide v2 及调用手册。

实际执行：前三轮以 node --test --test-name-pattern 按场景运行 agent/tests/local-rest-garden.test.mjs。第四轮使用 node tools/build-desktop.mjs、node tools/test-desktop-shell.mjs --garden-api，以及隔离 Electron 运行 tools/test-panel-titlebar-electron.mjs。最终以 COMPANION_HU_SHI_MAIN_SOURCE=G:/cloudflare/myapp 运行 node --test --test-reporter=spec 'agent/tests/*.test.mjs'。本功能专项 11/11，全量 273/274，跳过 0。剩余为既有 registration-ai-log.test.mjs:477 的 DeepSeek 截断响应断言，独立运行同样失败。日志在 output/feiyue-garden-four-round-full.log。

本轮停在开发验证。正式安装、受控重启、真实生产花园登记及全局说明切换待相应发布与验收。本次没有生产写入。

### 本机花园 REST API v2 实际安装与验收

2026-11-21 02:12:37 JST，按用户本次“安装并重启，验收后给我看登记清单”完成 Windows 本机花园 REST API v2 更新。实际安装基线 Git 39fd098e40eb（独立工作树并含此前本机改动）；16 个审核文件全部核对 SHA-256，9 个原文件已备份至 G:/selftool/WebCharacter/personal-digital-companion/output/garden-local-install-1r6alefu/before 。旧进程 22068 正常退出；新进程 19548 使用原安装目录和资料目录，响应正常。127.0.0.1:8765/infoguide 返回 v2、6 条路由；未带令牌查询返回 401，认证只读列表成功且为空。测试候选的 11 项专项、桌宠壳及 Electron 七面板通过。正式环境只读验收，真实写入及用户界面目视反馈待后续。已同步 Codex/Claude 全局花园入口。

调用方完成 db:sync-schema（新增对象 0），核对花园修订 101，归属项目 #16 / 功能 #61。待确认清单 G:/selftool/WebCharacter/personal-digital-companion/output/garden-local-install-1r6alefu/reviewed-plan/registration.json ，摘要 74657155f82c5c6fdb9b8e03cae0af236f0c3fa16b6974637bb11592fe6cfe30，拟新增改善 #63、部署 #53 和明细 #123。预留批次 feiyue-local-garden-api-20261121。登记前值均为空；先建已完成改善，部署明细由现行模型算出 3.1 → 4.1。暂无入队或最终回执，待用户确认完整清单后再提交准确 SQL 至 Git、经本机 API 入队及核验。当前本次本机安装未提交或推送 Git；没有发布云端代码。

### 2026-11-21 JST · 花园 REST v3 首次调用

用户要求首次接触也能取得完整有效的登记信息。按项目既有备忘记录和 FRAMEWORK_PREFERENCES.md 的最简原则，复用官方花园模型、只读目录和既有队列。根地址及 /infoguide 给出本实例的工具、仓库、字段、筛选方法、确认和恢复顺序。调用方保存目录修订与结构摘要，基线改变须重新核对。开发测试使用两个项目下的同名功能、随机回环端口、临时 Git 和 SQLite，验收范围为隔离调用；正式环境仍按安装、受控重启、验收、展示清单并取得确认后交付的顺序更新。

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

### 2026-11-21 JST · 任务复盘倒排与详情评价

用户要求“按发生时间倒排”，“如果绯月有评价的话，详情页最上方加载绯月的评价，没有就自动隐藏对应展示区域”。同一东京日期按事件时间从新到旧排列，同一毫秒倒转原时间线；每个任务最新一行保留详情入口。普通报告的事件也按新到旧排列，图片报告按工作流步骤展示。详情按需只读打开本机评价库，按任务编号取回已有评价，早期资料可用同一素材摘要精确匹配；打开详情不生成评价。多条评价在顶部按时间排列，无有效文本时不创建该区域。设计沿用项目开发指南、TASK_TEMPLATE_PREVIEW.md 的备忘录记录和 G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md 关于按需加载、紧凑布局及东京时间的约定。安装候选用真实隔离 Electron 面板验证排序、同毫秒、详情入口、旧新评价和无评价的图片报告；发布范围见实际安装目录 RELEASE_REVIEW.md。

### 2026-11-21 JST · 任务复盘倒排与详情评价正式安装验收

用户明确“安装并重启，本次不登记花园”。六个审核文件均以旧值核对并备份至 G:\selftool\WebCharacter\personal-digital-companion\output\review-order-69x6zdpc\backup-316db6e4，正常退出进程 25316，以原目录和资料启动新进程 33608。2026-11-21 03:59:08 JST 核实监听进程、桌面快捷方式、登录启动项及所有安装文件摘要。随后直接在正式安装目录用临时资料运行 Electron tools/test-memory-electron.mjs --task-reports，通过倒排、同一毫秒事件顺序、详情入口、顶部多条评价、早期素材摘要匹配、空评价隐藏、图像报告及返回。日志 G:/selftool/WebCharacter/personal-digital-companion/output/review-order-69x6zdpc/installed-ui.log。用户实际业务资料未用作测试。此次仅本机安装，按决定不生成花园批次，无云端部署；本次应用改动未提交或推送 Git。

### 2026-11-21 JST · 七项更新发布前自审

候选、逐文件摘要、数据库单行更新及回滚、复测日志见 G:/selftool/WebCharacter/work/feiyue-seven-20261121/RELEASE_REVIEW.md。主站 843 项、API 34 项、子项目专项 69 项、技能 6 项通过。已对齐正式图库配置与线上 KV 绑定，并以 03:59 安装后的复盘为桌宠基线完成 Electron 回归。当前为候选准备阶段，生产切换及本次花园意愿待确认。
## 绯月任务管理页面

隔离验证通过桌面资源构建、Node 全量回归 264 通过和 2 项可选外部契约跳过、六项技能测试、普通及模拟花园 API 桌宠壳测试、Electron 七面板及本轮生图卡和自主行动日志巡检，并通过网页角色的骨骼、动作和资源检查。验证使用临时数据和本机回环服务。

### 2026-11-21 JST · 手记质问按对象计时

按[用户纠正](../RELEASE_REVIEW.md#2026-11-21-jst--手记质问按对象计时本机发布前审核)，撤掉整个轮询的五小时限制，恢复原轮询间隔设置。核查按稳定篇号记开始时刻，五小时内同篇不得启动新一轮。查询和质询共用从首次启动起的连续三分钟。中断跨重启时可复用已完成的本机比对，到期取消生成与追问，关闭此轮质询，保留已保存的回答。依据 [TASK_TEMPLATE_PREVIEW.md](TASK_TEMPLATE_PREVIEW.md) 的备忘录索引和 [全局框架偏好](G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md) 的最简约定，使用现有桌面轮询及资料库，并在本机自动建立一张单行状态表。未找到独立的全局或本项目设计备忘录。

两轮快速自检通过。开发树 Node 54/54，隔离正式安装候选专项 7/7，Electron 质询气泡截止检查通过。用户授权后，Windows 正式版于 2026-11-21 14:52:21 JST 从原入口启动，14:52:22 JST 核对新进程、五个文件摘要、本机状态表及原有 10 个花园批次。隔离 Electron 直接加载已安装文件复测超时气泡通过。[安装验收](../RELEASE_REVIEW.md#2026-11-21-jst--手记质问按对象计时安装验收)

用户确认后，花园批次 `feiyue-diary-audit-object-20261121` 于 15:02:01 JST 登记完成，独立回读缺陷 #27、部署 #66、明细 #137 及版本 16.1 均相符，15:07:07 JST 核实回执已取回。随后 TXT 附件更新沿用本次代码和原资料目录。用当前安装文件重跑四项对象计时专项和两项 Electron 复测均通过，首次真实自然质问待观察。[登记回执](../RELEASE_REVIEW.md#2026-11-21-jst--手记质问按对象计时花园登记完成)

### 2026-11-21 JST · 同步晚间学习完成状态

按用户要求，以 15:02 JST 启动的 Windows 正式版为准。核对安装版的 `agent/host/reminder-review.mjs` 和 `agent/tests/reminder-review-history.test.mjs` 与 `4922336` 一致，将这两处同步到主线基线 `2a80c9b`。提醒列表返回 `dailyStudyComplete`，同一东京日的多邻国提醒和长期任务均有完成证据时，现有桌面轮询会按原规则触发晚间夸奖。

隔离验证的提醒及工时接口专项 14/14，全量 Agent 回归 284 通过、0 失败、2 项可选外部契约跳过。单独扩展执行的轮询脚本在基线和候选上均有同一条间隔断言失败。本次仅同步 Git 源码。

用户明确批准本次生产发布、正式安装和花园登记，并在查看具体清单后确认了发布 #55、明细 #125 和版本 5.2 → 6.0。业务库 feiyue-companion 已按 SQL 提交 889cba4 更新 records.create 一行并独立回读。执行前整库密文已单独推送至 db-snapshots/production（d4008cd），远端重新克隆解密后通过 18/18 张表、完整性与外键检查。

主站 myapp 于 04:15:35 JST 切换 f610be27-3317-4638-9402-2e2d3263ddd6，100% 流量，42 个绑定一致。API subscriptions-api 于 04:16:22 切换 40242d1d-8094-4bee-a12f-135f0c29e8f6，100% 流量，14 个绑定一致。已发布 API 以 09c1caf 加生产 KV 为基线，单独保留精确发布分支 codex/feiyue-seven-production-20261121，API 的开发主分支继续保留原有小时骰源码。

Windows 旧 PID 33608 经原生窗口正常退出，安装前备份清单到准备目录 desktop-previous，安装后 04:18:04 JST 核验新 PID 23400、35 个文件、原资料目录、快捷方式、登录启动项和 /infoguide。使用临时资料从正式目录复验冷启动复盘和任务详情，候选气泡复测通过。保留桌宠本机动画文件。Access 线上页面效果待用户截图确认。

确认后的精确清单及 SQL 已提交 e27038c。重启后的绯月在 04:20:37 JST 接收唯一批次 feiyue-seven-20261121，04:23:58 核对步骤，04:24:03 回读结束，state=done、revision=106。花园将网页角色组件 #16 的绯月（桌面精灵）#61 从 5.2 升至 6.0，新增发布 #55 与明细 #125，收录七项桌宠及配套云端更新。机器回执位于主站 database/changes/feiyue-seven-20261121/release-receipt.json。


## 2026-11-21 JST · 问绯月的单回合图片卡

旧气泡在打开及图像回执变化时取最近八条任务。本次将图片卡关联到当前提问的作业编号，切换回合即清空卡片并使在途缩略图失效。冷启动恢复当天最近一次用户对话时跳过独立服务器生图。沿用现有本机归档、对话状态与缩略图读取接口。依据为 SCREEN_QA_REQUIREMENTS.md 的用户反馈、TASK_TEMPLATE_PREVIEW.md 的备忘录索引及全局 FRAMEWORK_PREFERENCES.md 的紧凑和按需加载约定。正式安装基线上的候选通过问答与服务器生图 25 项测试、真实 Electron 单回合气泡专项及七面板回归。使用合成 PNG 和临时资料。候选清单和日志在 output/bubble-turn-l9an2toc。当前等待本次安装许可。


2026-11-21 04:37:10 JST 已按用户确认安装并重启，本次不登记花园。首次关闭请求未退出宿主，核对桌宠主窗口后重试并正常退出 PID 23400。备份见 output/bubble-turn-l9an2toc/before-6cd8266c，六项安装摘要与 manifest.json 相符。新 PID 16092 使用原安装及资料目录，监听 8765，/infoguide 可读。已核实桌面快捷方式及登录项指向正式安装树。从安装目录用临时资料运行 tools/test-bubble-image-turn-electron.mjs，通过双生图、重开、文字清卡、旧缩略图与作业晚到、冷启动及归档原图回读。详细日志在 output/bubble-turn-l9an2toc/installed-ui.log，实例回执在 installed.json。无生产 SQL 或云端部署，无花园批次。

本次功能、专项测试及发布和验收记录已保存在本机 Git 分支 codex/feiyue-bubble-single-turn-20261121，提交 c574843faa82。本次仅在 Windows 本机发布，未推送远端。

2026-11-21 JST 本机发布及验收。05:46:52 受控关闭旧进程 3240 并从现有入口启动 27924，资料目录及 v3 服务一致，九项 SHA-256 通过。正式模块隔离测试记录 Vulkan 上的 HauhauCS Aggressive 9B 回答「你叫什么名字」，关闭直连后进入自动路由并完成普通回复。全 CPU 手记完整生成及纠正回合时限仍为已知限制。05:51:47 纯 CSS 布局修复经运行中正式实例热加载；正式打包页在深浅色、不同宽度及 100%／125%／150% 页面缩放的 42 组测量均通过，七面板回归通过。备份、模型安装及样式回执见 G:/chat/2026-11-20/wo-z/work/direct-install-receipt.json 和 footer-installed.json。已准备花园全量漏项批次 feiyue-desktop-catchup-direct-20261121，基线 106，拟新增改善 #65、发布 #56、明细 #126，清单摘要 39b783c7b5f6273ea84a68a011d3758e5a2098272bf2dd1b5950f2f9c91775b1。用户同意登记，具体清单待核准，尚无入队或生产回执。云端发布、Git 提交及远端推送无。

2026-11-21 06:02:59 JST · 绯月桌宠 12 组更新花园登记完成。用户查看全清单后明确回复「登记」。清单摘要 39b783c7b5f6273ea84a68a011d3758e5a2098272bf2dd1b5950f2f9c91775b1。登记前结构同步新增 0 个对象，线上基线 106。先提交准确 SQL 和清单 7eb187286b52f4bbd0f02df5683abe89d4e251a6，再向已核实的正式实例 PID 27924 提交一次。批次 feiyue-desktop-catchup-direct-20261121 在 06:02:07 JST 入队，改善 #65 于 06:02:34 JST 读回为已完成（修订 107），发布 #56 和明细 #126 于 06:02:52 JST 读回（修订 108），06:02:59 JST 整批 done。独立线上 inspect 核实项目 #16、功能 #61，实际版本 7.1，12 组明细与批准清单逐字段相同，仅存在一个带该标记的发布。精确回执位于主项目 database/changes/feiyue-desktop-catchup-direct-20261121/receipt.json，提交 7f7cd87e7b69aa8352bc63c98c5bfed1a37e73f8 已推送到 origin/codex/feiyue-desktop-catchup-direct-20261121，远端 SHA 已回读核对。

2026-11-21 JST · 4B 技能与关键词已归档，Aggressive 9B 调试了普通登记和直连分流、误报完成和符号循环。实际截图回合来自本地文字问答。开发及候选测试通过；正式结果、恢复和已知限制见本机正式安装树 RELEASE_REVIEW.md 的「Aggressive 9B 登记关键词、直连和异常尾串修复候选」。本次控制面仍待安装授权。

2026-11-21 JST · 绯月情绪续审第 4 至第 6 轮。开发区修正了手记评价误归因、历史心情的东京日期、专题按实际展示版本登记，以及空闲核查三次后挂起。主站本地同步了 LanguageStudy 已验证的 DeepSeek 截断回执支持。桌宠全量 296/296、主站全量 840/840，均零跳过；本次尚未安装或发布。[续审记录](reviews/FEIYUE_EMOTION_IMPLEMENTATION_REVIEW_2026-11-21.md)


## 2026-11-21 JST · 9B 关键词和回复修复正式安装结果

用户指示「安装，本次不登记花园」。06:23:25 JST 完成本机安装，旧进程 27924 正常退出，新进程 16344 从原目录和原资料启动，v3 服务已就绪。候选 22 项 SHA-256 全部读回相符。原文件和新增文件清单备份在 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/skills-9b-before-aa4be2d7331245cbb44d4acc2fbb09f0。

正式目录运行 node --test agent/tests/chat-registration-boundary.test.mjs，3/3 通过。隔离 Electron 使用正式页面核实直连开关和关闭后恢复普通模式。正式 Vulkan Aggressive 9B 的三次真实推理分别得到普通早餐登记 task、早餐分享 chat、直连同一登记原句 chat。三次均无截图中的重复尾串。直连可能用角色扮演文字描述“写在纸上”，实际不会调用登记。面板登记路径用隔离接口验收，未写入真实早餐。花园登记按本次指示跳过。无业务迁移、云端部署或远端推送。

在独立本地 Git 分支 codex/feiyue-9b-skill-routing-20261121 保存本批次的实际旧值、发布文件及审核结果。模型权重、用户内容、资料目录、令牌和备份包未加入 Git。
本地发布提交 4ee4a1ea8f9e8fbd4bd1a678469c18f1167ea91e。

2026-11-21 JST · 正式绯月 06:27 手记故障经只读回放定位为篇首字段没有生成长度约束，导致 JSON 未闭合。复用开发版已有 summary/tags 限制组成一文件 Windows 安装候选；同样本真实 9B 复测、隔离 D1 完整写入后重跑及开发回归 20/20 通过。正式安装尚待授权，见正式安装树 RELEASE_REVIEW.md 本次手记篇首修复条目。


## 2026-11-21 JST · 手记篇首修复本机安装与回读

用户批准本机安装并选择本次不登记花园。东京时间 2026-11-21T06:43:00.6370153+09:00 完成，原进程 16344 正常退出，新进程 23352 从原安装和资料目录运行。仅替换 desktop/personality-diary.mjs，原文件备份在 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/diary-summary-before-cde5ac2e4d0a4cc89c57294b9312400a，前后 SHA-256 与审核清单相符。本机服务已就绪。
验收直接加载正式安装版代码及 Aggressive 9B Vulkan 权重。用只读数据库副本离线回放，原故障篇首 summary/tags 生成成功。使用隔离资料生成完整测试手记，独立读回正文、摘要、修订并比对；相同输入重跑后一篇、内容和修订均相同。真实手记未提交或改写。本次未登记花园，无数据库迁移、云端部署或远端推送。本地发布分支 codex/feiyue-diary-summary-fix-20261121。
本地发布提交 709c849eefe18d1bfc439864f3608c16a3482107。


## 2026-11-21 JST · 手记私语修复安装回执

本机安装已获确认，本次不登记花园。2026-11-21T11:19:13.9868721+09:00 完成单文件备份和安装。旧进程 23352 正常退出，新进程 28952 从原安装目录启动，桌面快捷方式、登录启动项、实际资料目录及本机接口 /infoguide 核对通过。安装备份为 G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion/output/diary-narration-before-239b08df7c604a9e9149cc6a23cec80b。

正式安装文件 SHA256 为 DB1AC778BCD53E5E9761364264FD9A459EE0F1CEADBB993B92D2EA51641AE95E。直接从安装路径加载 Aggressive 9B Vulkan，以两条真实故障相关素材执行 node work/replay-next-diary-material.mjs --installed。两段都有带文字的私语，隔离库独立读回两条来源摘记及一篇正文，重复运行正文和修订号一致。正式安装版的 tools/test-desktop-shell.mjs 通过。正式用户资料的七天全轮与文笔验收仍待实用确认。无数据库迁移、云端部署或花园登记。Git 仅本地留存。
本地发布提交 b7b8097d7f8c929e23a4461eb9ca5666e681e83b。

2026-11-21 JST · 绯月情绪第 7 至第 11 轮续审修正了公开查询失败后无法续办、专题误报已入队、并发重复展示、强制欲望选择不可执行对象，以及结束念叨后欲望未释放的问题。最终连续两轮复核无新增修正点，启用本地主站契约的桌宠测试 301/301 通过。本次为开发区修正。[审核及验证记录](reviews/FEIYUE_EMOTION_IMPLEMENTATION_REVIEW_2026-11-21.md)

2026-11-21 JST · 开发版按“具体欲望优先于闲时整理倾向”派发行动。专题 Markdown 支持三份本地备份、损坏恢复、全损重建与绯月询问线索。用户答复经实际 Electron 询问窗口验证，重启后可从原专题读回。全量桌宠测试 307/307，未安装或部署。[实现与两轮复核](reviews/FEIYUE_EMOTION_IMPLEMENTATION_REVIEW_2026-11-21.md#具体行动优先与专题文件恢复)
## 绯月环球之旅（2026-11-21 JST，开发版）

用户希望绯月自己找衣服和拍照姿势，以固定的绯月形象和目的地场景，在本机合成一张动作合理的真人抓拍风格旅行照。在「问绯月」的输入用途里选「绯月环球之旅」，填写地名或留空，点「出发」。普通对话也能输入“绯月环球之旅：京都”。留空从九站中选择，指定目的地可自由输入。

人物来自本机 `G:/selftool/feiyue/refer/绯月_角色视觉设定基准_V2.2.md` 和同目录的 `chatpgt3.png`。用 FIBO 2 Edit Turbo 从设定图的面部裁片生成并选定[旅行定妆照](../workflows/comfyui/world-tour-feiyue.jpg)，各站复用同一张。Sketchfab 公开模型搜索分别提供服装和姿势预览，主机只发送通用英文取材词。可选服装方向是牛仔夹克、风衣、皮夹克，可选姿态方向是走路和站立，各自的具体参考来自搜索结果。无法取得两类参考时会报告失败。

SDXL Turbo 先生成竖幅目的地街景，FIBO 再按街景、定妆照、服装和姿势四张图进行合成。任务报告显示地点、服装与姿势作者，归档记录保留模型页链接和分步 PNG。街景、动作与光影属于生成式创作。程序没有地标真实性、面部相似度或人体骨骼的自动验收。

沿用现有图像任务队列、GPU 锁、气泡和按日复盘。隔离验收时，京都成片与重开后补归档的 PNG 逐字节一致；里斯本通过真实 Electron 下拉入口提交、关闭重开气泡后读回了缩略图。验收工具可用 `tools/test-screen-question-electron.mjs --tour-live` 从留空选站走完整流程。取材和合成见[工作流](../workflows/comfyui/world_tour.py)，出处接口见 [Sketchfab Data API](https://docs.sketchfab.com/data-api/v3/index.html)。

留空实测选中伊斯坦布尔，黑色风衣、行走姿态、渡轮码头背景合成 704 × 976 PNG，气泡重新打开后取得该轮结果缩略图。三张样片人工查看，人物动作和脸部细节仍由生成模型决定。8 项 Python 技能测试和 22 项 Node 关联测试通过。七面板及浅深色截图检查已执行，标题栏热加载检查有既有配置警告。本次仅更新开发版。


## 2026-11-21 JST · 闲置轮询与「绯月自主行动」任务日志
每个悬念按篇号与序号在调用推理前领取当日名额，未匹配、被打断和重启均保留记录。日记优先比对最近一条尚未比较的新事实。闲置日记、念叨、手记核对、行动评价及其中的专题整理共用十分钟，超时撤下待执行项并持久保存下一次允许启动的轮询时间。任务日志按行动编号记录开始、目标、结束、耗时与实际结果，悬念与专题子动作引用所属轮询。异常退出后缺少回执的行动在恢复时标记中断。沿用项目手记设计、TASK_TEMPLATE_PREVIEW.md 的备忘录索引及全局 FRAMEWORK_PREFERENCES.md 的本地存储、东京时间和按需展示约定。
开发专项 56/56，安装基线候选四项新专项、日志实际面板和当前七面板检查通过。候选清单在 output/idle-memory-7adc0mxo/manifest.json。正式基线没有开发版独立专题模块；本次候选覆盖已有日记、念叨和本地补评，专题的同类接线已在开发工作区验证。安装前证据及既有测试情况见正式根目录发布审核记录。

2026-11-21 JST 两轮复验发现并修正了完成后立即退出时的重复回执。恢复仅补写缺少的行动结束记录；跨东京日期和分页均已验证。开发 57/57，安装候选专项 5/5，真实任务日志与七面板通过。最终回归、历史夹具限制及候选备份见正式目录 RELEASE_REVIEW.md 的两轮检测记录和 output/idle-memory-7adc0mxo。本次为部署准备。


2026-11-21 13:25:58 JST 本次 Windows 本机安装完成。用户批准安装，并要求验收后先查看花园登记清单。正常关闭 PID 17472，按已审核的十二项摘要安装，从原目录启动 PID 35452。新进程使用原资料目录，8765 的 /infoguide 返回 v3。从正式目录用临时资料重跑 agent/tests/autonomous-idle.test.mjs，5/5 通过；实际 Electron tools/test-autonomous-log-electron.mjs 从任务日志回读自主行动的目标、时间、耗时及父子结果。安装回执及日志在 G:/selftool/WebCharacter/personal-digital-companion/output/idle-memory-7adc0mxo 的 installed.json、installed-acceptance.log、installed-panel.log。恢复用 pre-install-backup 和 manifest.json。花园登记待具体清单确认。

本次正式版文件与验收记录已在本机 Git 留存，分支 codex/feiyue-autonomous-idle-installed-20261121，安装基线 e940d065aab2，安装提交 ed6e8473b15c。本次未推送远端，未提交花园批次。
## 2026-11-21 JST · 旅行摄影、公开网页取材与近期新闻（开发区）

用户指出旧旅行照存在头身比例、转身和承重不协调的问题。用户要求头部身份取自定妆照，身材按设定描述，镜头、服装和姿势各用参考，目的地按次上网找实景。取材站可以更换，候选可以来自陌生杂志、时装周的单人照片。新闻需要近期报道，其余素材容许较早内容。公开网页的文字和图像交由本机加工，复杂公开问题可单独询问 DeepSeek。

**旅行工作流。** 对话入口沿用“绯月环球之旅”。一个任务保存目的地、服装、姿势和镜头四类原始素材、用过的查询、作者、来源页和可得授权说明。默认先查 Google；没有密钥或来源没有可用图片时，旅行任务按本机配置的公开目录回退，并登记实际来源。普通对话的 Google 全网搜索在缺少凭据时返回手动入口。来源顺序、取材词和目录字段映射见 [world-tour-sources.json](../workflows/comfyui/world-tour-sources.json)。复制到 `%LOCALAPPDATA%/Feiyue/world-tour-sources.json` 后可覆盖。每类用途独立选 google、editorials（搜索并打开文章）、commons、openverse 或 sketchfab；兼容 JSON API 的其他站点可配置 endpoint、apiHosts、queryParameter、results、fields、pageHosts、imageHosts。图片站和原文页可以属于不同域名。对未知授权的原图保留来源，标为“授权见原页”。

本机用 MediaPipe Pose Landmarker Lite 提取关节，用承重腿、脚、肩胯等关节构成分镜，抓取的姿势照片留作取材证据。模型看到的是关节图和实景上的位置参考，服装单独输入。可配置的网站人像照片会做单人及可见腿脚检查。第二遍只编辑头部：用已有的 face_yolov8m 定位原脸与新脸，缩放对齐后按原人物分割轮廓写回。检测失败留存先前阶段并报错。姿态模型取自 [Google 官方模型说明](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)，本地文件 pose_landmarker_lite.task 的 SHA-256 为 59929E1D1EE95287735DDD833B19CF4AC46D29BC7AFDDBBF6753C459690D574A。仍需目视确认画面的地标还原、手脚细节与头发边缘。

**公开材料。** “打开网页 https://… 提炼要点”读取正文；“打开网页 https://… 找图”读取可访问的文章照片；“找图：关键词”搜索图片。常规浏览使用只读 HTTPS，无 Cookie，按目标与跳转逐次检查 DNS 地址并固定连接地址，遵循原站抓取许可，限制请求、时间、字节和跳转次数。页面仅作为资料，不执行网页代码。可复用的图片、解码后的小预览、出处或摘录存入 `%LOCALAPPDATA%/Feiyue/PublicResearch/<编号>/`，按日聊天复盘保留回复与来源。RSS 标题、摘录和图像均来自公开服务。网站如限制抓取，相关材料可能缺失。Google 网页/图片官方旧接口需要有效的 GOOGLE_CSE_ID 和 GOOGLE_CSE_API_KEY；新账号的 Vertex/Agent Search 或全网企业方案尚未接入。Google 新闻 RSS 无需密钥；配置 BRAVE_SEARCH_API_KEY 后，新闻入口用 Brave 的专用 JSON 接口筛选最近一天发现的报道。两者的覆盖及收录时间取决于提供方。

**核验。** 伊斯坦布尔同素材对照中，原来参照图的蓝衬衣串入画面；改用骨架后，黑色风衣、长裤和两只鞋可见。局部编辑一度产生重影；对齐新脸与原脸后再按轮廓写回。对照成片 928×736，与换脸前的像素差异完全落在 (442,20)–(554,155) 的头部区域；该数值仅针对这张样片。公开秀场页面实际返回正文，其图片 CDN 限制抓取；NASA 公开图实测解码、生成缩略图并存档。Google 新闻 RSS 实测返回 3 条带来源和日期的结果，Brave 只做了模拟响应核验。付费 DeepSeek 和 Google 搜索接口没有作真实付费调用。

Python 技能检查 10/10，对话路由、问答宿主、归档 Node 检查 19/19，七面板 Electron 深浅色及热加载检查通过，仍出现标题栏配置警告。另跑的服务器自动生图回执 3 项未通过：当前工作区的 pollOnce 在任务被领取后即可返回，测试紧接着断言任务已完成或已失败。该处属于并行开发中的任务轮询。尚未安装或部署本次取材与摄影改动。

最终从工作流入口无替身执行了一次伊斯坦布尔旅行。姿势候选在本机检查单人和腿脚可见性后入选，目的地来自 Openverse，衣服及姿势来自 Sketchfab，镜头来自 Wikimedia Commons。产物为 928×736 PNG。两张样片回放了脸部对齐、轮廓限制及暗发亮边处理；最终皮夹克照片的差异像素落在 (455,12)–(561,152)。正式安装版没有更新。

2026-11-21 13:37:01 JST，本机闲置处理与自主行动日志的花园登记已完成。用户指定本次跳过结构同步；只读制单核对修订 117，逐字段清单获确认后向重启后的正式绯月提交单一批次 feiyue-idle-audit-20261121。改善 #70 和部署 #60（明细 #131）串行完成并回读，修订分别为 118 和 119，部署明细版本 9.2 → 10.1。终态 done，2/2 verified。回执见 G:/selftool/WebCharacter/personal-digital-companion/output/idle-memory-7adc0mxo/garden-idle-final-receipt.json。登记包提交 2ed3d7c914557e4d576b362cd8e6fede2b6d04b7 已同步并核对私有仓库 cj2cf99/cloudflaremyapp 的 codex/feiyue-idle-audit-20261121 分支。
### 2026-11-21 JST · 主动提问的回答被打断

正式安装版中，手记质问在回答落盘后随即上传该条念叨，再检查任务是否空闲。在途上传本身会触发暂停。开发版把回答时的判断改为检查业务任务、恢复和退出状态，允许普通网络请求继续。同时，念叨气泡收到闲置关闭事件时，若还有回答文字，则保留当前回合。普通念叨与手记质问的轮询周期沿用原设置。以隔离资料和延迟的念叨上传复现，验证在上传完成前同一条回答能够收笔；另验证普通念叨和手记质问在输入中停顿仍可提交。此次修正尚待安装。

### 2026-11-21 JST · 自动手记质问五小时上限

根据[用户追加要求](FEIYUE_PERSONALITY_MEMORY.md#七天手记质问2026-11-21-jst)，自动手记质问从开始时计五小时。正式版只读记录显示，同一待办在 14:18:49、14:20:04、14:20:34 JST 三次启动。旧处理耗时结束后返回推延会重新入队；现在复用本机 `idle_poll_resume` 保存下一次允许启动的时间，旧轮询设定以只读 300 分钟显示，待确认仍支持手动续答。查阅 [TASK_TEMPLATE_PREVIEW.md](TASK_TEMPLATE_PREVIEW.md) 的备忘录索引及 [全局框架偏好](G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md) 的最简、紧凑和 JST 约定，沿用现有调度、资料库和面板。

快速通道两轮自检通过。开发树 53 项 Node 回归、桌面构建及七面板 Electron 巡检通过。正式安装基线 5/8，新增的三项限制测试按预期失败；保持正式版其余代码的候选 8/8，并通过实际 Electron 轮询设定检查。该全局限制候选随后被用户纠正，已撤回且从未安装。历史发布审核保留原证据。

### 2026-11-21 JST · 手记质问按对象计时

按[用户纠正](FEIYUE_PERSONALITY_MEMORY.md#七天手记质问2026-11-21-jst)，撤掉整个轮询的五小时限制，恢复原轮询间隔设置。核查按稳定篇号记开始时刻，五小时内同篇不得启动新一轮。查询和质询共用从首次启动起的连续三分钟。中断跨重启时可复用已完成的本机比对，到期取消生成与追问，关闭此轮质询，保留已保存的回答。依据 [TASK_TEMPLATE_PREVIEW.md](TASK_TEMPLATE_PREVIEW.md) 的备忘录索引和 [全局框架偏好](G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md) 的最简约定，使用现有桌面轮询及资料库，并在本机自动建立一张单行状态表。未找到独立的全局或本项目设计备忘录。

两轮快速自检通过。开发树 Node 54/54，隔离正式安装候选专项 7/7，Electron 质询气泡截止检查通过。用户授权后，Windows 正式版于 2026-11-21 14:52:21 JST 从原入口启动，14:52:22 JST 核对新进程、五个文件摘要、本机状态表及原有 10 个花园批次。隔离 Electron 直接加载已安装文件复测超时气泡通过。[安装验收](../RELEASE_REVIEW.md#2026-11-21-jst--手记质问按对象计时安装验收)

用户确认后，花园批次 `feiyue-diary-audit-object-20261121` 于 15:02:01 JST 登记完成，独立回读缺陷 #27、部署 #66、明细 #137 及版本 16.1 均相符，15:07:07 JST 核实回执已取回。随后 TXT 附件更新沿用本次代码和原资料目录。用当前安装文件重跑四项对象计时专项和两项 Electron 复测均通过，首次真实自然质问待观察。[登记回执](../RELEASE_REVIEW.md#2026-11-21-jst--手记质问按对象计时花园登记完成)

## 2026-11-21 JST · 情绪联动联合候选

候选完成两轮隔离自测。Windows、API 和主站的发布边界、实际回读、隐私和额度检查见 [联合发布审核](releases/emotion-news-20261121/REVIEW.md) 与同目录逐文件清单。正式安装、Worker 发布及花园写入待后续确认。

## 2026-11-21 JST · 气泡时限与按场景回复

问绯月气泡无操作 90 秒隐藏。自动和直连的本地文字思索使用同一个 60 秒截止时间，准备、生成、复核、改写共享预算。交谈、写作、判断、工具分别加载 personal-conversation 1.5、diary-writing 1.2、emotion-appraisal 1.5、tool-response 1.0，既有登记、回执及资料边界沿用。

隔离构建、74 项测试、Electron 气泡与标题栏回归、90 秒隐藏和草稿恢复实测通过。真实 9B CPU 合成样例复核了四个语体；判断样例由首次超时改善到 34.05 秒。完整依据、复核和验证边界见 [本轮复核](reviews/LOCAL_DIALOGUE_STYLE_REVIEW_2026-11-21.md)。当前变更在开发工作区。

## 2026-11-21 JST · 自主查阅四类公开资料（开发区）

闲时的傲慢周公开查证可以选择 X 帖子、新闻社论、图片和一般资料。沿用本机任务日志与专题摘记，摘要和搜图候选只交本机模型。本机提供 `WEIR_API_KEY` 时，X 路径先核实可用余额全为免费积分且至少有一页所需的 9 分，再按时间取 X 原帖。未配置 Weir 时沿用 Tavily 的 X 限域查询。一般资料使用 `TAVILY_API_KEY`，与 Tavily 的 X 路径共用经核实的免费额度。新闻社论用 Google 新闻 RSS，搜图使用免费的 `SERPAPI_API_KEY` 或 Wikimedia Commons。摘记中的图片保留原页和图片链接，查询阶段不下载图片文件。

四类决策、任务日志、重启回读和额度边界已做隔离回归，新闻 RSS 与 Commons 用免密钥公开样例实测。Weir 在确认全为免费积分后查询一次，返回三条 X 原帖。Arctic Shift、Weir 与 Bright Data 的在线核验及热榜能力另见 [本轮复核](reviews/AUTONOMOUS_PUBLIC_LOOKUP_REVIEW_2026-11-21.md)。


## 2026-11-21 16:37 JST · 三端实际发布与花园最终回执

三端已发布，桌宠覆盖 112 个文件并重启；花园回读确认绯月 18.1。详见 [发布回执](releases/emotion-news-20261121/release-receipt.json) 和项目根目录 RELEASE_REVIEW.md。

## 2026-11-21 JST · 自主查阅额度分配（开发区）

X 和一般搜索优先使用进程中的 `LANGSEARCH_API_KEY`。按 LangSearch 发布的 UTC 00:00 口径刷新日额度，即东京 09:00。X 只保留最近七天能从帖号核对日期的 X 原帖。该日源不足时，X 按 Weir、Tavily 的顺序核验免费月额度，一般搜索用 Tavily。搜图先查 Commons，再用 SerpApi 免费月额度。新闻社论继续查 Google 新闻 RSS。

Weir、Tavily 和 SerpApi 使用本机原额度库作原子预占，保留月额度的至少 20%，同时约束当天和剩余天数的用量。一轮最多使用一次月额内容查询，已发出的请求即使无结果或者超时也不追加另一家月额。没有配置 LangSearch 的本机流程沿用各免费候选，本次配置和额度行为以模拟回包及隔离 SQLite 验收。见 [额度分配复核](reviews/AUTONOMOUS_SEARCH_BUDGET_REVIEW_2026-11-21.md)。

## 2026-11-21 JST · 手记首问准备时限与失败回执

按[用户最新要求](FEIYUE_PERSONALITY_MEMORY.md#七天手记质问2026-11-21-jst)，三分钟只约束分析并验证第一问。完成后沿用现有登记，保留等待回答的窗口及待确认记录。准备失败按现有自主行动日志和轮询历史记录对象篇号、拟问、阶段及原因。尚无拟问时记「尚未生成」。连续十分钟闲置整理、同对象五小时去重和正常后续作答沿用现有规则。旧版已结束的质询未自动重开。

对照原需求、七天手记设计及最新澄清复核。沿用 [任务模板设计](TASK_TEMPLATE_PREVIEW.md) 的项目与全局设计备忘录索引，未找到独立备忘录。按 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 的最简原则复用现有本机状态及任务日志，未增加依赖或数据库结构迁移。本次为开发区修正，尚未安装到正式版。

隔离回归验证了恰满三分钟停止准备、生成前和验证中的失败日志、重启后的失败回执、等待超过十一分钟仍能提交、后续作答独立于首问倒计时，以及连续十分钟的闲置整理回归。执行 `node --test --test-reporter=spec 'agent/tests/*.test.mjs'`，345 通过、3 个未启用的主站契约用例跳过。`node tools/build-desktop.mjs`、`node tools/test-desktop-shell.mjs`、隔离 Electron 的 `tools/test-screen-question-electron.mjs --diary-audit` 与 `tools/test-panel-titlebar-electron.mjs` 均通过。正式实例的真实对话尚待安装后确认。
## 2026-11-21 JST · 交互本地优先（开发工作区）

普通交互由主力本机模型产出实际草案或答复并复审，按用途允许重做。耗尽后才比较升级 9B 和有权限的云端候补，最后一次复审后交付。日记登记保留原文，确认前只读模板与分类。只说“帮我登记日记”时在询问窗口补正文，再核对实际草案。气泡登记的最终复审暂不可用时，可在当前请求中重试已有候选。现行写入、原编号恢复、直连、后台手记和图片资料边界沿用。交互引导 Skill 为 2.8，登记 Skill 为 1.7。交互日志分别记录生成和复审所用的本地或云端处理时间。

正式桌面升级需要配套提供登记模板 GET 和候补接口的 API 版本。开发复核覆盖隔离工作流、真实本机文字模型和本地 Worker，尚未安装或部署。见 [需求](../REQUIREMENTS.md)、[详细设计](DESIGN.md)和[实现复核](reviews/LOCAL_FIRST_INTERACTION_IMPLEMENTATION_REVIEW_2026-11-21.md)。

## 2026-11-21 JST · 非报纸功能联合发布

Windows 正式安装已更新问答语气、气泡、手记质问与公开查阅额度，配套两个 Worker 已发布。具体回执、版本、范围和恢复方式见根目录 RELEASE_REVIEW.md。

配套订阅 API 版本 `417c7b9f-504c-4772-8bd7-a99fe583bb00` 于 2026-11-21 18:08:14 JST 生效。问答、随口登记和心跳取消五小时接口故障冷却，优先同账户在一小时内上次成功的接口。旧冷却表保留并停止读写。脱敏拒绝摘要随配套主站上线。花园 #69 的明细 #146 和 #147 已独立回读并签收，修订 138。

### 绯月 Windows 七日新闻实际发布 · 2026-11-21 JST

用户回复「确认」，授权按审核记录安装并重启本机绯月。花园登记未获单独授权，本次无登记、花园 SQL 或外部部署。

正式绯月于 18:46:55 JST 启动 PID 38364，18:46:59 JST 核验完成。旧 PID 17084 正常退出。20 项运行文件与 19 项伴随文件的内容摘要逐项一致，使用原安装入口和数据目录。安装前已保留替换项原文件和一致性的本机提醒库副本。

本机 REST 指南 v4 可用，保留 14 个历史批次。正式 `reminder-checks.sqlite` 完整性检查通过，旧简报保留 1 行，迁入标记 1 行。回读 311 个事件和 316 个来源索引，正式新闻轮询继续每 720 分钟且启用。新闻库最近一次刷新为 16:38:41 JST。当前累计事件中 RSS 未提供配图。真实后续配图和本机模型生成待验证。

从已安装目录用隔离资料运行 `tools/run-electron-check.mjs tools/test-news-panel-electron.mjs` 通过，覆盖 IPC、累积、详情、来源、缩略图与放大、归档入口、刷新及重开。用户停止了 Windows 桌面控制，正式新闻窗口手动操作未完成。

发布标识 `92be3d7d8d0f`。Git 在上次已发布 Windows 分支的 `afc0bfe1a71c713ad636a8eb75030f23bddd64f1` 上建立独立发布分支，提交仅包含本次新闻源码、测试和审核记录。已推送至 `codex/feiyue-weekly-news-release-20261121`，远端回读核实源码提交 `91f14e8601988090603b9221e71546d16a2fac3a`。从独立 Git 工作树构建，20 个运行文件与本次安装清单的 SHA-256 一致，新闻及轮询专项 21 项通过。

### 绯月 Windows 七日新闻花园登记回执 · 2026-11-21 JST

用户查看完整清单后回复「确认」。本地 SQL 留痕提交为 `c3705112c931f3f1464241a903b3e556f6944152`。先提交再通过正式绯月本机 REST 入队一次，批次 `feiyue-weekly-news-release-20261121` 于 18:59:41 JST 完成。独立只读回查确认网页角色组件 #16 下绯月（桌面精灵）#61，发布 #70、明细 #148，版本 19.0 → 20.0，数据修订 140 → 141。归属、实际发布时间、说明和版本字段逐项一致，唯一发布标记核对通过。

确认摘要 `b65705afd19aca3a01802f5b34114cccc172f07ec5b23ba3d60939e0ce3cf1c8`。同一登记清单与 SQL 的 Git 对象散列已复核，确认记录及独立回执随它们推送到主项目远端 `codex/feiyue-weekly-news-garden-20261121`（`a515a845841be34b3afaf45e7d32315d35e357e9`），并回读一致。正式绯月最终回执已签收。

## 2026-11-21 JST · 交互本地优先

普通交互由主力本机模型产出实际草案或答复并复审，按用途允许重做。耗尽后才比较升级 9B 和有权限的云端候补，最后一次复审后交付。日记登记保留原文，确认前只读模板与分类。只说“帮我登记日记”时在询问窗口补正文，再核对实际草案。气泡登记的最终复审暂不可用时，可在当前请求中重试已有候选。现行写入、原编号恢复、直连、后台手记和图片资料边界沿用。交互引导 Skill 为 2.8，登记 Skill 为 1.7。交互日志分别记录生成和复审所用的本地或云端处理时间。

正式桌面升级需要配套提供登记模板 GET 和候补接口的 API 版本。开发复核覆盖隔离工作流、真实本机文字模型和本地 Worker，尚未安装或部署。见 [需求](../REQUIREMENTS.md)、[详细设计](DESIGN.md)和[实现复核](reviews/LOCAL_FIRST_INTERACTION_IMPLEMENTATION_REVIEW_2026-11-21.md)。


2026-11-21 19:26 JST：本地优先交互已发布。正式版补齐 probe-reply.mjs，74 项程序与技能文件核验一致，真实模型隔离验收 4 项通过。API 已全量发布，发布基线、回归例外、回退和分项验证见项目根目录 RELEASE_REVIEW.md 的本地优先交互回执。

## 2026-11-21 JST · 主线源码同步

合并开发工作区和正式发布源码，保留七日新闻与本机旧闻归档、每 720 分钟取材、本地优先交互、取消 AI 故障冷却，以及远端已有提醒兼容。绯月全量 Node 回归 394/394、技能 19/19、桌面构建及根项目 Rigby 验证通过。本次是 Git 源码同步。

同步期间新增的对话全文与模型档位改动一并合入。已有七日新闻菜单与新提示共同生成交互引导技能 3.0，历史快照保留。合入后绯月全量 Node 回归 396/396、技能 19/19，桌面构建通过。

## 2026-11-21 JST · 绯月主动确认

自主质问、悬念、念叨、消费、场景问题和专题求助共用本机「待确认」。每轮至多登记一题，20 题满后提醒先回答，优先提示已有最高优先级问题。原十分钟闲置整理上限继续生效。用户作答与追问跨重启沿用原编号，收笔后同步相关解答。新日记先复审每个候选问题并按重要性选最多三个，使用日记写作技能 1.4。

桌面构建、隔离 Node 回归、实际 Electron 回答气泡和深浅主题面板验证见[本轮复核](reviews/PENDING_QUESTIONS_REVIEW_2026-11-21.md)。工作区实现与配套 API 尚待正式发布。

同日追加三轮测试时，真实模型的正分会放行已有答案或无关的候选。日记写作技能 1.6 分别判定答案是否已知及问题是否有探明价值，并按所问时间与状态核对已知答案，通过两项条件后才按分数选前三。见[三轮追加测试](reviews/PENDING_QUESTIONS_TEST_RERUN_2026-11-21.md)。

2026-11-22 JST，日记写作技能 1.9 先判断实际价值，再用直接答复和原文限定核对是否已答。手记质问技能 1.6 由程序把原答复与本轮情绪写入同一收笔。真实 Aggressive 9B 三轮筛题合计 19/19，三种情绪的实际收笔与隔离服务端回读一致。全量 Node 398 项通过、3 项可选跳过。见[三轮验证](reviews/PENDING_QUESTIONS_QUALITY_REVIEW_2026-11-22.md)。

同日按用户要求准备 Windows 绯月、订阅 API 与主站手记阅读器联合发布。手记阅读器已补齐「唠叨追问」筛选和原唠叨回链，先在子项目验证，再合入主站隔离候选。实际候选 workerd、D1 与 Electron 在三种视口、两套主题检查了四类回链。Windows 候选专项 76/76，真实 9B 第三组复测 8/8，气泡与安装只读预检通过。订阅 API 41/41、主站 844/844，两套 Worker dry-run 通过。工作区 `work/feiyue-pending-release-20261122` 保存三份候选根目录发布审核、比对清单和花园草稿。用户已要求登记花园，清单及本次正式安装、部署待确认。

### 绯月合并发布与花园最终回执

2026-11-22 JST，用户明确批准合并发布及花园部署 #74、明细 #152 的实际清单。

- Windows b767af5df027 于 2026-11-22 04:44:10 JST 从原入口受控重启，PID 34600 → 27708。129 项安装件、2 个审核文件及 18 条历史批次已核对。正式安装目录的独立临时资料冷启动验证「今日任务」「三地天气」首击均可见。
- 主站 f46a9f75-745d-4625-882d-5dbc97407bbe 于 2026-11-22 04:43:30 JST 发布。订阅 API 8526fb2e-7f62-4938-a2bb-54114c75bc24 于 2026-11-22 04:43:39 JST 发布。两端 100% 生产流量、原有绑定逐字段一致。Access 受控页面效果待用户截图确认。
- 提醒模板更新一条并可接受 JST 时分，随手记及鱼与熊掌各新增一个「AI登记内容」分类，生产已回读。两库的加密备份 stockanalysis cc189caa51bf（远端恢复 118/118）、feiyue-companion 2c5c77703bb9（远端恢复 18/18）。业务 SQL 提交 27086a60bdc879e5dde94a7b6d9449f4c614303c。
- 部署 #74、明细 #152，网页角色组件 #16 → 绯月（桌面精灵）#61，23.0 → 24.0。登记先提交精确 SQL 22dbb3aad4df3bce028edba26b2e82b16b71169a，期间仅通过正式绯月 REST 提交一批 feiyue-combined-release-20261122。绯月于 2026-11-22 04:49:49 JST 返回 done，唯一步骤 verified。生产独立复核修订 144 → 145，两个目标行与清单相符，发布标记一次。签收于 2026-11-22 04:50:08 JST。
- 三个已发布代码提交均已推送并回读：myapp 19f3cb76f29598439c03ebe91ee88069d884139a、api-worker df21190d209dbf6f772d1b31e722d7c993e2ee16、windows 311efb6e3b51b24e5879d2675338b9e90cf2b44b。

2026-11-22 06:48:34 JST 已在 Windows 正式安装版启用经用户确认的拖拽单圈。用户批准本次安装及受控重启，并选择不登记花园。原进程 25184 正常退出，新进程 26308 从原安装入口启动，六项 SHA-256 与候选一致。由原资料的 dragLoop 映射回读运行包，普通和紧凑两档均实际解码为 24 帧约 1 秒；原快捷方式、登录项及轮询已核验。未代用户进行实际长按拖动。

### 今日任务仅列待登记的长期计划（2026-11-22 JST）

对照[用户原话](REQUIREMENT_CHANGES.md#今日任务隐藏当天已登记的长期计划2026-11-22-jst)、既有「单纯登记投入时间」要求及原操作回执设计。主站按东京业务日返回待办和登记记录，桌面只渲染待办。已登记事项从列表及计数移除，操作回执继续显示登记小时数。改动限于显示层，无数据库或接口变更。

沿用 [任务模板设计](TASK_TEMPLATE_PREVIEW.md) 的全局与项目备忘录索引及 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 的最简和紧凑原则。按索引未找到独立备忘录。桌面构建、提醒专项 11 项、隔离 Electron 七面板回归及「今日任务」浅深色截图巡检通过。复核覆盖提交、刷新、重开、空状态、其他待办及成功回执，未发现需求偏离。改动在开发工作区，尚未安装。

完整 Node 回归允许隔离服务的本机回环后为 419 项通过、3 项跳过。Electron 消息框回归通过。问答气泡的浅色 300 像素布局断言失败，完整问答测试两次在等待回复时超时。问答气泡未纳入本次修正。

用户批准安装并选择不登记花园。2026-11-22 19:05:32 JST 已从原入口受控重启正式绯月，PID 21228 → 25416，安装标识 `3e7832ea5c01`。两项文件摘要及正式资料目录、原快捷方式、登录启动和回环 REST 均已核对。轮询设置一致，历史批次前后均为 19 条。使用临时资料从正式安装文件验证 0.1 小时登记、回执、其他待办、刷新和重开空状态。用户实际业务数据上的界面效果待用户确认。

### 本机 REST 一次性提醒（2026-11-23 JST）

用户要求「在rest把这个功能也放开」。调用端可提交明确的东京截止时分、标题和正文，在桌面窗口不可用时由绯月按现有提醒业务登记并返回记录编号。采用[正式工作队列](FORMAL_WORK_QUEUE.md)、[登记链路](RECORDING_CHAIN_RELEASE_DESIGN.md)、[原提交号机制](TASK_SUBMISSION.md)及 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 的最简、单人和 JST 约定。按项目和全局索引未另找到独立设计备忘录。

`/infoguide` 升为 v5，新增 `POST /v1/reminders`、`GET /v1/reminders/:id`、`POST /v1/reminders/:id/retry`。复用原回环鉴权、待处理上限、串行执行和云端领取/回执机制。独立本地 SQLite 表保存等待中的提醒，原表兼容旧版本。提示词以正文原文提交，不经模型重写。只支持一次性提醒，不触发云端部署、表变更或额外调度。[调用手册](LOCAL_GARDEN_API.md#v5本机-rest-创建一次性提醒)

来源开发以 `4d9363f` 隔离复核。Agent 回归 439 项中 436 项通过、3 项跳过，桌面资源构建以及隔离桌面壳的 REST 启动回归通过。旧相对日期测试在原基线用实际时钟失败，现固定测试时钟。正式安装版仍为 v4，候选按正式运行代码叠加四个主进程文件，个人资料未复制。

2026-11-23 00:44:54 JST 已完成正式绯月安装和受控重启，版本 `d5408e6f17d8`，REST v5。四项摘要、队列库及原 21 个花园批次后检通过。随后通过新接口登记并回读用户授权的正式提醒。绯月发布的独立花园批次 `feiyue-rest-reminders-20261123` 已只读制单，待确认具体清单。


2026-11-23 00:56:10 JST，花园批次 `feiyue-rest-reminders-20261123` 已完成部署 #76、明细 #154 和改善 #81 的登记并独立回读，绯月功能版本为 26.1。00:57:40 JST 签收。[执行回执](https://github.com/cj2cf99/cloudflaremyapp/blob/7b8aebc9b8c75d503abb47e424fcb1739836be3e/myapp/database/changes/feiyue-rest-reminders-20261123/execution-receipt.json)

## 2026-11-23 JST · 外置总纲和 Skill 热更新

开发版支持从本机资料目录读取外置总纲和已登记子 Skill。对话转录可用模板调整整理、拟稿和条件复核，开工后固定版本。总纲同时供本机 `GET /v1/skills` 和「问绯月 → 查看技能目录」读取。47 项专项与相关回归通过，正式安装待授权。[当前组织结构与 Skill 操作](#绯月组织结构与-skill) · [复核结果](reviews/SKILL_HOT_UPDATE_REVIEW_2026-11-23.md)

按正式安装 v5 前像组装候选 `b1a5364422e2`，补齐总纲对未安装 Skill 的兼容，候选回归 32 项全过。同一真实 4B Vulkan 模型对照虚构提醒，1.0 执行两步，发布 1.1 后下一项执行三步，两项均交回待确认。实测也保留默认模型提取失败和复核误报，正式安装仍待确认。见[发布审核](../RELEASE_REVIEW.md#2026-11-23-jst--windows-绯月外置总纲skill-热更新及能力目录)。

按用户要求完成三轮自审及合规检查。天气更新后正式基线为 `b8cc72a294b1`，与 Skill 13 项无文件重叠。澄清手册后新候选 `089792ecb6ec`，运行文件与真实模型实测版本一致。隔离 32 项回归与额外合规探针通过，正式安装待确认。[三轮自审](reviews/SKILL_RELEASE_SELF_REVIEW_2026-11-23.md)

按最新规则重新自审，五轮后连续两轮达标。修正转录时分漏提、确定事项的拟稿格式错误恢复及复核误报，并保留对原文内容遗漏的提示。最终候选 `837023461fac` 基于正式补评版 `2165f39c88c7`。33 项回归通过，真实 4B Vulkan 两版均交回 2026-11-24 09:00 JST 待确认提醒，尚未正式安装。[五轮自审](reviews/SKILL_RELEASE_SELF_AUDIT_2026-11-23.md)

准备安装时按新正式手记首问版 `1a04985f6789` 合并唯一重叠的问答宿主，保留首问来源。新候选 `9f30f8978053` 的 34 项回归、隔离首问界面、14 项文件只读预检、五库完整性及隔离回退通过。正式安装仍待确认。[发布审核](../RELEASE_REVIEW.md#2026-11-23-jst--绯月-skill-正式部署准备)

2026-11-23 03:17:00 JST，`9f30f8978053` 已按用户确认安装并受控重启。正式 REST v6 回读 22 项技能，14 项实装摘要、原入口及五库完整性通过。既有 8 条转录、27 条花园批次和 1 条 REST 提醒保留。正式界面待用户复验，花园待具体清单确认。


2026-11-23 JST，正式绯月 `9f30f8978053` 的花园批次 `feiyue-skill-hot-update-20261123` 已完成、独立回读并签收。新增发布 #82 与明细 #160，花园版本 31.0 → 32.0、修订 156 → 157。实际回执和 Git 同步见[发布审核](../RELEASE_REVIEW.md)。

2026-11-23 JST，按整理后的开发说明完成一轮真实本机验证。正式 REST 回读 22 项，隔离副本逐一加载 22 份快照和 60 个用途及菜单路由。真实 4B 模型完成四次转录，发布后下一项增加复核，回退后恢复两步。10 条文档命令和 7 项匹配契约的专项全部通过，扩展登记回归另有 2 项差异见[本轮实测与回执](reviews/SKILL_GUIDE_LIVE_VERIFICATION_2026-11-23.md)。

## 2026-11-23 JST · 念叨首问、手记质问超时及补评续跑核对

用户要求先修复念叨和手记质问的 45 秒超时，再查正式队列的 26 个暂停补评步骤。开发版为念叨的手记核对、拟问及质问准备阶段预留 60 秒装载和 120 秒推理，整个步骤最多 180 秒。用户打断及后台闲置轮次继续使用原取消信号。质问准备遇到模型超时仍记录本轮失败，并保留已完成的提取、比对步骤，下轮从未完成处继续。

在子项目根目录运行 Node 专项（ai-workflow、personality-memory、diary-audit、balanced-local-model、autonomous-idle），77 项通过。隔离 Electron 七面板回归通过。用虚构手记、正式同款本机 9B CPU 模型和真实询问池回放，在两次冷启动前分别注入 46 秒延迟，念叨核对耗时 71.1 秒，成功拟问；质问提取耗时 67.1 秒，随后完成比对和验证。质问超时后跨重启保留进度另以故障注入验证。本次修复仅在开发版验证。

正式补评队列采用技能版本、材料编号、阶段与内容摘要组成的检查点。04:21 的既有队列、隔离副本和 04:32:55 的正式库只读对照，26 个 1.9 步骤的编号和尝试次数一致，正式轮询已采用 2.0。隔离副本替换模型返回值以核对常规取材和条件拆分，旧编号领取数为零。按同批 26 个旧步骤计，截至 04:32:55，9 个对应材料已有结果（其中 3 个是此前已有结果的父材料），11 个已有相同材料和阶段的 2.0 检查点、处于暂停状态，其余 6 个尚未查到材料结果或同键新版步骤。04:31:07 开始的自然补评于 04:32:19 记录退出中断。以上数量按步骤计算，父材料和分片可能对应同一份评价。本次只读核对正式资料，未清队列、强制重试或安装。

### 知识库一期正式安装

2026-11-23 04:32:26 JST，用户确认后安装 Windows 知识库版本 0279cbf32be3。33 项摘要、受控重启、新进程 PID 30888、正式资料目录及 REST v6 后检通过。八个既有 SQLite 只读检查通过，新知识库已建立一把密钥、周档和月档各一份。正式资料为空知识库。正式菜单点击验证在用户停止电脑操作后结束，隔离候选的真实菜单首开、三个列表分页和本机 4B 路径已通过。详见 [本机安装回执](../RELEASE_REVIEW.md#知识库-0279cbf32be3-正式安装回执)。



### 七日新闻候选 cafa85c28ea2 源码同步

安装对应的源码从 215247fa10a272aa1ce5fac5bd7ff2f29ce6aa50 按 41 项核对清单叠加，仅携带七日新闻相关改动。正式页面资源由源文件构建。源码提交 0655e38fb6d5d3f5cf0bc2dd5078744634b393e2 已推送至 origin/codex/workspace-checkpoint-20261120 并回读一致。共享入口按新闻增量移植，保留同分支已有的独立改动。花园仍待版本规则支持。

收尾纪要提交 632396ccc423cf1f428cdfdb40a888cfba01685c 已回读一致。

### 2026-11-23 JST 花园并行发布登记

用户要求多个发布同时准备，登记时统一取号，同一成功发布每个功能只加 0.1，重试只查原回执。调用方保留草案，v7 取号接口持久化批次编号与摘要，独立调用方复用 firstUse 命令。队首按当前数据定稿；取消未提交草案释放位置。精确清单经确认、提交 Git 后仍由现有工作队列执行。已注册批次使用原编号查询、retry 或 revise。旧任务与历史 SQL 保留。

花园来源 gardenManage 与主站集成包含切换迁移 0034。迁移记录现有功能版本的整数偏移，部署数每增加一次即增加一个十分位；部署头的唯一发布编号用于识别重交。迁移、切换 Worker 和更新本机绯月须按发布授权执行，切换期间避免旧版和新版同时写花园。运行方式、失败恢复见 [本机登记接口](LOCAL_GARDEN_API.md)。


2026-11-23 04:57 JST，Windows 正式版 948648e620bb 已安装新闻更新提醒。点击可打开最新简报或恢复最小化的原窗口。安装树隔离点击回归通过，日常提醒待用户实点。发布及花园状态见本项目根目录 RELEASE_REVIEW.md。

## 2026-11-23 JST · 补行动评价跨版本续跑与去重

用户要求修复补评续跑，查明 04:32:55 未被新版领取的 6 个步骤，验证资源恢复后原 11 条能继续，已有评价不重复执行。开发版按材料编号、整条或分片、评价阶段和输入摘要匹配已有检查点。优先取当前版本已有步骤，只有旧版检查点时使用队列原存的模型输入和阶段。已经开始的拆分可以从原分片继续。业务评价落库后确认该材料的旧版本及分片；上一轮落库后退出，下一轮也能收掉残留检查点。模型尝试日志保留。业务库结构、轮询间隔和模型资源门槛均无变更。本次未安装。

**六条的实况。** 只读比对 04:26 的既有安装副本、正式任务通信日志、询问池快照、材料表与检查点，分组按 04:32:55 时刻固定。以下时间均为 11 月 23 日东京时间。模型快照仅取阶段、尝试时间和用于匹配的摘要。

| 材料编号前缀 | 04:32 时的原因 | 此后的正式回执 |
|---|---|---|
| 9fb58e7fc2（整条） | 04:32:19 应用退出时本轮尚未处理到该材料 | 04:34:59 新版开始，推进到 9B 核对后等待资源 |
| 8ced0e1733 | 同一轮退出时尚未处理到 | 04:35:06 新版开始，推进到 9B 补写后等待资源 |
| 1579a7c22f | 同一轮退出时尚未处理到 | 04:35:13 新版开始，推进到 9B 补写后等待资源 |
| 19d833389e | 同一轮退出时尚未处理到 | 04:35:08 新版开始，评价已落库 |
| db00a1261e | 同一轮退出时尚未处理到 | 04:35:15 新版开始，评价已落库 |
| 9fb58e7fc2-part-0 | 旧版分片。新版从同一材料的整条入口开始，尚未触发拆分 | 与表中第一条共用一份最终评价 |

**原 11 条。** 其中两个 2B 起草步骤和一个 2B 核对步骤在 04:34 轮询中接续，3 条均已有正式评价。其余 7 个 9B 补写和 1 个 9B 核对也重试了原阶段。05:00:48 只读回查时，这 8 条仍在等待资源。另一批新领取的 3 条也停在 9B 阶段，所以此时正式队列中这两批合计有 11 条 2.0 等待步骤。

**隔离验证。** 按两轮实际快照重建原 11 个暂停阶段，连同 26 个旧检查点、原入库评价、归档来源进入开发版正常补评入口。资源读数和模型输出使用受控替身，询问池、技能选择、分片、材料存储和确认均用实际模块。模拟占用时推理次数为零，模拟资源可用后 11/11 从相同编号和阶段继续；26 个旧步骤涉及 25 份材料，最终每份有评价，原 9 个已完成步骤对应的评价逐字不变，旧检查点剩余零，再扫一轮新增推理零。此结果验证调度与落库；正式 9B 成功回执以实际轮询为准。专项命令为子项目根目录下的 `node --test agent/tests/ai-workflow.test.mjs agent/tests/personality-memory.test.mjs agent/tests/autonomous-idle.test.mjs agent/tests/balanced-local-model.test.mjs`，61 项通过。隔离 Electron 七面板检查通过。正式库未清队列或补写数据。

### 实际安装回执 · dda429cff282

2026-11-23 05:01:05 JST 安装成功。旧 PID 28580 正常退出；新 PID 25224 于 05:01:04 JST 启动，复用正式资料、快捷方式和登录项。16 个目标 SHA-256 回读一致，REST v6 可用，受控技能目录返回 24 项，未认证访问返回 401。既有业务库只读检查通过。由实际安装文件使用隔离资料重测进度、等待、结果、屏幕边缘、快速收起和重新显示，画布为 246 × 360、绘图像素为 369 × 547，正常退场 6072 ms。日常桌面观感待用户确认。花园清单暂受版本迁移阻塞；未写入。


## 2026-11-23 JST · 后台提问超时与补行动评价续跑安装回执 afd0964a664e

用户确认本次安装。05:12:02 JST，七个文件安装完成并逐件核对 SHA-256，正式实例由 PID 9756 正常重启为 17420，八个 SQLite 库安装前后快检均为 ok。无业务库迁移或人工回填。恢复文件存于此次工作目录的 install-backup-20261123-051151。随后并行的花园 API 更新启动 PID 21508；回读为 v7，同一正式资料目录，七项实装哈希再次核对一致。

安装后以相同文件和匹配的隔离服务复跑五组专项，79/79 通过。05:14:22 JST 只读复查原 11 条，3 条已落库，8 条仍暂停于 9B 阶段。历史阶段的隔离回放验证空闲后 11/11 接续且复扫新增推理零。尚无这 8 条全部自然完成的回执。桌面实际观感待用户确认。

Git 以远端 6562e7d 为比较基线，只纳入七项实现差异、三处测试文件和本次纪要。五组在独立 Git 工作树为 74/76，两项念叨收笔测试期望“回合结束”而得到“已解释”，在未加本次改动的 6562e7d 上分别复现；本次新增或改动覆盖均通过。花园按用户指令暂不登记，批次 feiyue-task-recovery-20261123 已释放草案取号，未提交登记。

绯月 afd0964a664e 的修复与测试已提交并普通推送至 origin/codex/workspace-checkpoint-20261120。远端回读与发布提交 c3d1c97d3de9dd4a7c63a46ecd536f64f79d4171 一致。

## 2026-11-23 JST · 4B GPU 首稿和 2B CPU 审核

开发版从桌面壳为任务询问池接入两个模型管理器。流程与业务拆分见[双模型设计](DESIGN.md#2026-11-23-jst--本机任务生成审核与连续修订)。模型权重沿用本机现有 GGUF，沿用原 SQLite 结构。开发验证仅使用合成材料和隔离资料。

真实 Electron 在 RTX 4060 Laptop 上测得 4B 用 Vulkan 装载 33 层，模型报告显存 2603 MiB。2B 用 CPU，GPU 层数和模型显存均为零。最后一次热调用首稿 1080 ms，独立辅助请求 2010 ms，两路请求交叠 1077 ms。2B 用 4306 ms 审核通过改期结果。另将带错误日期的旧 `9-write` 断点交给同一询问池，2B 直接将周一修成周五并复审通过，4B 未重跑。早期实测中 2B 曾把未要求的旧日期误判为遗漏，已将原任务、必填字段和允许值纳入复审并用相同材料复测。时长属于短样例，长期占用和长材料质量尚待验证。

复现命令（子项目根目录）：
- `node --test --test-concurrency=3 agent/tests/*.test.mjs`，507 项中 504 项通过，3 项可选主站或供应商契约跳过。
- `node --test tools/test-conversation-transcription.mjs`，11 项通过。另已通过桌面构建和 `node tools/test-desktop-shell.mjs`。
- 用项目 Electron 运行 `tools/run-electron-check.mjs tools/test-dual-task-model-electron.mjs`。脚本检查真实设备、请求交叠、审核结果和旧断点修订。
- 队列回归另外覆盖两个设备同时完成时遇 SQLite 写锁，各自只交付一次。正式安装与正式队列待后续发布。


2026-11-23 05:42:45 JST，Windows 正式绯月安装菜单候选 9c9f31935a3a，常态一级从 13 项减为 8 项。安装目录的角色与托盘右键、分组展开、Esc 及隐藏动作已用临时资料复验通过。用户确认安装并跳过花园登记。

2026-11-23 JST，绯月开发版将「看绯月写日记」和「补写本机任务执行评价」排在右键菜单「任务」的前两行。桌面壳已执行两个动作，浅深色 Electron 菜单已核对顺序、默认折叠及角色与托盘入口。本次调整尚未安装到 Windows 正式版。


### 39e557910df5 正式安装回执

用户确认本次更新。2026-11-23 05:53:18 JST 已完成 Windows 正式更新。此前 05:42:45 发布的菜单 9c9f31935a3a 已含联合候选中的两件菜单文件，按其后像逐件确认。本次更新其余六件，PID 7140 正常退出，新 PID 24524 于 05:53:16 启动。8 个源文件和 5 个实际构建文件哈希全部一致；8 个本机 SQLite 库前后快检均为 ok，原资料目录、REST v7 和 24 项技能回读正常。备份位于 work/feiyue-joint-0532/install-backup-20261123-055307。无生产业务库修改或备份。

从实际安装目录加载主动行动模块，以独立资料验证提案和决定分别收到 180 秒预算及原取消信号。自绘菜单和新闻面板均从实装入口和构建产物隔离复测通过，覆盖浅深色、折叠、动作派发、窗口重排、50% 面积上限及来源滚动。首次相对路径启动菜单检查超时；使用绝对路径的测试入口及实装模块复跑通过。05:49 开发版的日记移组属于用户后续追加。桌面实际观感待用户确认。


### a413300b5062 正式安装回执

用户确认安装最新版菜单并重启。2026-11-23 05:58:27 JST 安装两件成功，旧 PID 24524 正常退出，新 PID 4072 使用原资料、快捷方式及 REST v7 启动。8 个既有数据库前后只读快检正常，技能目录 24 项。按先前联合版的六件和本次菜单两件核对最终文件，8/8 摘要一致。程序前像备份在 work/feiyue-menu-task-0549/install-backup-20261123-055815，无业务库变更。

从实际安装路径使用独立资料测试，浅深色菜单「任务」开头为「看绯月写日记」「补写本机任务执行评价」，实际点击日记触发 writeDiary。新闻面板的热力图、窄窗及折叠复测通过。主动决策专项确认提案和决定的 180 秒预算以及原取消信号。用户明确要求 05:53 联合发布和 05:58 菜单发布均跳过花园登记；只读核对过修订 162，未取得编号、未提交批次、未写生产花园。正式桌面实际观感待用户体验。


联合版 39e557910df5 与菜单补装 a413300b5062 的代码、测试及两次安装回执已提交并普通推送至 origin/codex/workspace-checkpoint-20261120，发布提交 c786f0490bcf6b07ea895224c5173059609e292a 与首次远端回读一致。两次均按用户指令跳过花园登记。

2026-11-23 JST，开发版将「提醒检查 · 待执行」移到角色、托盘右键菜单第一层，保留有排队才出现的条件。「任务」前两项仍是写日记和补记录。提醒技能 1.3 与菜单问路同步。验证了空队列隐藏、模拟排队时一级点击和浅深色显示。首次巡检在勾选登录项后重开菜单时超时，独立复跑全部菜单断言通过。本次尚未安装到正式版。

## 双模型三步处理的日志与验证

2026-11-23 JST。按用户最新决定，通用文本任务由 4B 起草、2B 简审、4B 定稿。初稿审核在 CPU 队列里优先，已开始的推理完成后再领下一项。短评级、称呼语气的小改法和是非判断的范围见[三步处理设计](DESIGN.md#2026-11-23-jst-三步处理与空闲领取取代上段的阶段与路由)。开发版使用现有模型权重与请求库结构，正式版待安装。

- 读取 11 月 20–23 日四个东京归档日的任务通信日志，仅汇总 AI 询问池阶段。876 条执行记录中，214 条为旧 2B 核对、26 条为旧 9B 核对、14 条为日记线索开场核对、1 条为新闻标题审核，共 255 条，约占 29.1%。这里计的是阶段执行次数，包括重试。并非每一次旧 9B 核对都适合用 2B 独立完成。
- 既有真实发布资料错值对照，4 组分别输入正确版本和故意写错的版本。2B 对 4 个正确值全部接受，对 4 个错值全部提出修改，但替换值正确 0 次。4B 对其中 2 个错值给出精确修正，另 2 个误接受。保留原始资料和程序能检查的必保事实，交主力独立定稿。
- 隔离 Electron 调用两个真实模型。4B 使用 Vulkan、33 个 GPU 层，报告显存 2603 MiB。2B 在 CPU 上运行，GPU 层为 0。合成改期样本依次执行 777 ms 首稿、1674 ms 简审和 2846 ms 定稿。独立辅助任务与 GPU 首稿交叠 774 ms。模拟旧 9B 补写检查点由 4B 直接定稿并修正日期。
- 回归命令为 `node --test --test-concurrency=3 agent/tests/*.test.mjs tools/test-conversation-transcription.mjs`。521 项中 518 项通过，3 项可选测试跳过，0 项失败。覆盖初稿审核插队、短评级代写、日记和唠叨保留主力、外部 GPU 繁忙、输出长度不足、SQLite 写锁、跨重启和仅驻内存的私有文本。桌面构建、桌面壳和 Electron 标题栏检查通过。

2026-11-23 06:39:56 JST，Windows 绯月安装首击弹窗修复 54fe5c562796。角色、托盘和系统回退共 13 项实装模块测试通过，菜单内容与名称沿用原安装版。发布差异及安装回执见 personal-digital-companion/docs/releases/first-popup-20261123。

## 24 个行动评价检查点的三组对照

2026-11-23 06:36:45 JST 固定正式版 AI 询问池的 24 个暂停的行动评价检查点。随后正式版新增一条，通过首次尝试时间排除。由同一 Windows 用户在隔离 Electron 进程中只读解密输入，使用相同材料、原业务指令、结构、顺序、每批四条及同一硬件。三组依次运行，每组从原材料起草，隔离请求库从当前步骤继续重试。只记录样本编号、设备、阶段、耗时和结果计数。正式队列的回执仍由正式业务处理。

| 方案 | 模型就绪至 24 条全部返回 | 含本组加载和预热 | 首次通过 | 非空正文 | 空正文 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 4B 首稿、4B 定稿 | 188.336 秒 | 205.374 秒 | 20 | 22 | 2 |
| 4B 首稿、2B 简审、4B 定稿 | 186.543 秒 | 192.552 秒 | 23 | 23 | 1 |
| 空闲 2B 可代写短评级，其余同上 | 195.531 秒 | 201.378 秒 | 21 | 21 | 3 |

第三组实际有 4 条由 CPU 起草；三组的额外定稿次数分别为 4、1、3。各组都在第二轮补齐。空正文属于原业务允许的处置，未逐条人工评定语义正确性。严格双模型比单模型快 1.793 秒，此单次差距不足以证明稳定提高吞吐。首次通过与非空产出均以固定双模型最多。在手记业务入口，同批四条都待起草时为简审保留 CPU；零星短评仍允许代写，资料长度、归属和必保事实限制继续生效。判断任务可在 2B 完成后直接交付。纯判断、审核、起草与返工在请求日志中可区别追踪。

初次试跑将 GPU 临时让位计入三次重试，单模型只完成 20 条，双模型只完成 19 条。正式对照修正了硬件等待的统计口径，并对紧接本机 GPU 推理的高负载复采一次，内容退回时将修改意见带回原断点，4B 按原业务字段重写。整批不设二十分钟时限。每个阶段仍有取消、资源检查和故障处理。

复现入口为 `tools/benchmark-pending-reviews.mjs`，通过 `FEIYUE_BENCH_PROFILE` 指向只读来源资料，并以 `FEIYUE_BENCH_AS_OF=2026-11-22T21:36:45.661Z` 固定审计时刻。使用项目 Electron 的 `tools/run-electron-check.mjs` 启动。对应原检查点仍在时可以重跑。完整计数见 `output/pending-24-scheduling.json`，同一文件中的三组共用样本摘要。正式版未安装本次 AI 调度更新。
最终开发回归共 525 项，522 项通过、3 项可选跳过、0 项失败。桌面构建、桌面壳和标题栏检查通过。真实双设备验证得到 797 ms 执行交叠，旧 9B 断点由 4B 正确恢复。

### 面板让位、超限续办和历史失败回放（2026-11-23 JST）

用户要求放宽被动开窗和单步失败的限制，并把以往报错材料加入同一批实测。开发版按实际执行状态让位，问答停在询问窗等待输入时可继续后台整理，用户提交后再中断。行动补评复用原 SQLite 阶段和分片回执。失败节点先重做或按材料拆分，保留来源和对话归属。单个节点连续失败进入冷却，其他材料和已完成的子片保留。旧版退回一次就记满三次的条目可以在普通轮询中恢复。

复现使用项目 Electron 的 `tools/run-electron-check.mjs` 启动 `tools/benchmark-pending-reviews.mjs`。设置 `FEIYUE_BENCH_MODE=daily`、指向正式资料目录的 `FEIYUE_BENCH_PROFILE` 及 `FEIYUE_BENCH_FAILURES_AS_OF=2026-11-22T22:09:56.594Z`。从只读正式库按原顺序取出 24 个步骤，其中两项已推进到后续阶段。整批密文 SHA-256 与上次的 `b0d114fd16b7e30060f0185a0c2852d4afa440a2907eb7c127b88b431c7436b9` 一致。截至东京 07:09:56，正式询问池共有 387 次失败，全部输入可读取。另查七份含尝试快照的本机备份，未增加失败编号。按原材料、指令、技能阶段、字段和必保事实合并后有 121 项，其中与原批次重合 13 项，总共 132 项。额外的 108 项含 96 条行动评价、6 条情绪复盘、4 条手记线索提取、1 条手记悬念核对、1 条主动行动分析。

硬件为 Ryzen 9 7940H 和 RTX 4060 Laptop 8 GB。首轮 132 项均返回结果，耗时 21 分 50 秒，其中原批次 10 分 34 秒。启动时其他进程占用显存，约五分钟后开始推理。首轮保留了部分旧快照的输出配置，详见 `output/pending-daily-recovery-preliminary.json`。单项原错误码和次数见 `output/pending-recovery-inventory.json`。计时包含装载、硬件让位与重做，未设置二十分钟整批截止。

完整复测按现行入口恢复旧快照缺失的参数，包括情绪复盘的 384 token 上限。用独立的加密 SQLite 请求库、正式补评的检查点键与分片恢复函数，从原材料重新起草。126 项的单步预算为 45 秒，另外 6 项沿用所属业务的 180 秒预算。每个回包核对其原业务结构。4B 实际使用 33 层 GPU，2B 使用 CPU。详见 `output/pending-daily-recovery.json`。

| 批次 | 完成 | 耗时 | 非空行动评价 | 空正文 | 其他任务 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 原 24 条 | 24/24 | 3 分 04.366 秒 | 23 | 1 | 0 |
| 新增历史材料 | 108/108 | 10 分 56.224 秒 | 78 | 18 | 12 |
| 合计 | 132/132 | 14 分 00.590 秒 | 101 | 19 | 12 |

373 个实际推理步骤中，第 13 条终稿校验退回后成功续办一次。该轮硬件让位、单步超时和输出超限均为零。单测另外注入超时、输出超限、嵌套分片和前台打断，验证旧检查点、已完成子片及同批成果的保留。空正文按业务规则结项，完成计数衡量结构化结果交付。正式业务库全程只读，本次为开发版回放。

最终执行 `node --test --test-concurrency=3 --test-reporter=spec 'agent/tests/*.test.mjs' tools/test-conversation-transcription.mjs`，528 项中 525 项通过、3 项跳过、0 项失败。确认窗用例先等待独立图片任务完成启动恢复，再检查等用户输入时是否释放后台。桌面构建、真实壳逻辑、七面板标题栏及学习面板 Electron 回归通过。

### 2026-11-23 JST · 解除后台整理显卡门槛

用户看到「显卡正在使用，本机整理稍后继续」，要求解除显卡检测和限制。写日记及共用后台推理入口的任务按原模型分工直接启动，跳过 GPU 利用率、显存预检和 70% 暂停判断。模型实际加载失败仍沿用现有失败和回退机制。前台对话选档、日记取材、落盘、同步及自动整理时限沿用既有流程。

复核对照用户原话及截图，移除造成拦截的预检，并核对未增加补写范围。后台日记回归模拟 100% 利用率和零剩余显存，验证固定 GPU、固定 CPU 两路均完成且采样调用为零，另验证非固定路由 GPU 加载失败后回退 CPU。模型调度、AI 询问池、人格记忆、手记核对、闲置整理及记忆修订共 107 项通过。仅开发版，正式版安装和真实积压处理未执行。


### Windows 实装回执 · 406c598b7dbd

2026-11-23 JST，按用户明确指令安装并正常重启。实装时间 2026-11-23T08:35:20.9062680+09:00，原进程 4128，新进程 10652。6 个文件摘要匹配，REST v7、实际启动路径及资料目录核对通过，八个本机数据库只读快检正常。实际安装模块复验通过：专聊控制器 8 项、托盘提示、完整首段和模拟听写、菜单连点、渲染崩溃释放。单项动画解码巡检按用户指令跳过。花园具体清单待确认。


### Windows 实装回执 · 52b187f85636

2026-11-23 JST，按用户明确指令安装并正常重启。实装时间 2026-11-23T08:46:50.3847575+09:00，原进程 13548，新进程 3240。7 个文件摘要匹配，REST v7、实际启动路径及资料目录核对通过，八个本机数据库只读快检正常。实际安装模块复验通过：角色待执行首击、托盘待执行首击补显、独立的轮询设定，三项实际安装树测试。用户实际体验待确认。花园具体清单待确认。

### 2026-11-23 JST · 手动写日记与补执行评价优先启动

用户要求手动菜单能立即启动本地模型处理，并明确保留空闲检查。两项菜单沿用已有忙碌提示和重复点击行为。通过空闲检查后立即唤醒询问池，手动写作、长原文摘录及补评价以优先级 6 提交。后台询问池满时仍可接件，复用原有检查点、分步复审和执行预算。无须模型处理时直接返回。自动轮询保留原优先级。

收到「不用测试」前已跑完桌面壳及 78 项 Node 检查，覆盖忙碌时不唤醒、空闲时两个入口均以高优先级推理，以及后台询问池满时的接件和执行顺序。随即停止进一步测试。改动仅在开发工作区，正式版安装待用户指令。

### 2026-11-23 JST · 绯月积压手记归类

用户要求超过 20 条积压时去重、简化后直接按内容分类，不按日期或来源编号分组。开发版先收尾已有草稿，再汇集本机已知的有效、未入册素材。21 条起跨日按主题写「积压补记」，最多 20 条沿用原写法。事实核对退回的段落及其来源留待续写，其他合格段落仍可提交。回读前保持未入册状态。批量补记由绯月模型自己写，本轮没有人工投递底稿。

隔离回归验证 20、21、22 条边界、回执失败与续写、退回段落不妨碍其他段落，并验证伪摘录不出现在来源栏。两个模块共 60 项通过。候选 `895a9f8c4750` 尚未安装。真实积压、实际模型文笔待体验。


### 花园登记回执 · feiyue-proactive-menu-52b187f85636

2026-11-23 08:54:59 JST，正式绯月执行完毕。独立生产回读确认「网页角色组件」#16 →「绯月（桌面精灵）」#61 为 33.3，原版本为 33.2。发布 #103、明细 #187 各一条，所有字段与确认清单相符。批次摘要 `4d164e9c319274c9ad38e618828b8ca35601b065011e59143e9377a35d688747`，写入前精确 SQL 提交 `caaab3a3b630776deda2b5e85494145c0d27bb76`。本批仅登记发布元数据，未做数据库备份。

### Windows 实装回执 · bba9a244c54c

2026-11-23 09:02:26 JST，用户明确要求只更新功能，暂不代绯月生成底稿。安装完成并正常重启，旧 PID 3240，新 PID 12796。26 个实装文件摘要、正式资料目录、进程启动时间和 REST v7 均已回读。正式 `ai_requests` 新增 `execution_ms`、`task_key` 与 `ai_task_execution` 索引，旧表定义已留存。部署前测试按用户要求跳过，安装后只核对实装及数据库结构。手记和补评的实际运行由用户自行观察。本次未新增、投递或修改手记草稿，也未触发两项手动任务。



### Windows 实装回执 · 44b422e8c3e2

2026-11-23 09:49:19 JST，用户明确同意安装。正式实例从 PID 9928 正常退出，新 PID 15628 从原应用和资料目录启动。复核 REST v7、八件文件摘要和六库快速检查通过。保留同一轮手记断点 116 → 116 步。无数据库迁移、业务库写入或备份。隔离候选 UI 已验证，正式页面效果待用户实际操作确认。

Git 归档沿用发布分支 `codex/workspace-checkpoint-20261120`，留存精确变更、安装程序文件和确认回执。用户明确说「不用花园」。已停止登记，未提交批次或执行 SQL。

发布归档提交 16c5e761d5d839130a23c4f97020b48ff30b2146，收尾提交 14d604ae64113159bea67a70aa8c2fc334d1ed53。远端 codex/workspace-checkpoint-20261120 已回读到收尾提交。


### Windows 实装回执 · 124b38f8de65

2026-11-23 09:59:32 JST，用户回复「更新」，确认安装。Windows 正式版从原入口受控重启，旧 PID 15628，新 PID 27852。两个安装文件的 SHA-256、正式资料目录和 REST v7 就绪状态均已核对。按用户要求未重复跑功能测试，正式页面效果待用户观察。无业务数据库或配置改动。

花园登记拟按默认流程准备，具体清单待确认。未提交批次、未执行 SQL。

Git 发布归档提交 be15614d133d7735444a704209ddeba9b1504993 已推送并回读到 codex/workspace-checkpoint-20261120。
