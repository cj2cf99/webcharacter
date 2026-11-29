# 绯月 X 插件云端提交 · 详细设计草案

2026-11-29 JST，原 B 版已完成云端接入及正式桌面安装。插件 1.1.3 支持从剪贴板自动填入 X 帖子链接及成功提交后关闭弹窗。[最新需求](X_PLUGIN_CLOUD_REQUIREMENTS.md) · [部署回执](releases/x-download-plugin-20261129/DEPLOYMENT_RECEIPT.md)

## 依据与范围

- `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md` 与来源项目约定。沿用单人自用、最少字段和插件弹窗的紧凑布局。
- [任务提交号](TASK_SUBMISSION.md)、[X 视频下载设计](X_VIDEO_DOWNLOAD_DESIGN.md)、现有桌面 `cloud-connection.mjs` 和 API Worker 的 `src/index.js`、`src/companion/agent/host/subscriptions.mjs`。沿用现有云端任务库、轮询、提交号和 Access 服务身份机制。
- `G:/selftool/extratools/x-cookie-helper/` 的现有 Chrome MV3 弹窗与主站 `AGENTS.md`。插件继续使用自身浅深色外观。参考主站备忘索引 `C:/Users/asura/.claude/projects/G--cloudflare/memory/MEMORY.md`，沿用中文展示和发布边界。未找到独立全局或插件设计备忘录。

## 弹窗与设置

打开弹窗时优先带入当前 X 帖子或文章 URL。否则聚焦链接栏，用 `clipboardRead` 权限读取一次剪贴板，沿用现有解析器识别 `/status/` 分享地址，包含 `/video/1` 后缀。读取结束前若用户已编辑链接栏，保留用户的输入。链接栏仍可手动粘贴。B 版的名称与「视频 / 文章」继续并排，名称初始值为东京时间，例如 `2026-11-29_153000`。帖子链接支持两种类型，文章专用链接只能选文章。无效链接显示原因并禁用提交。结果未知后的重试将链接与其它任务参数一起锁定并复用已有提交号。按钮「提交下载」承担确认动作，收到云端任务 ID 后立即关闭弹窗，失败时在弹窗中显示提示。目标固定为任一终端。

插件设置复用 `subscriptions-api` 已有的 Cloudflare Access Service Token（Client ID 和 Client Secret）。凭证保存在 `chrome.storage.local`，访问限定为扩展自身的受信上下文，浏览器重启后复用。凭证失效时提示更换。下载用 X 登录 Cookie 仍通过插件复制或导出，由用户交给绯月本机导入。[Cloudflare 服务 Token](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) · [Chrome 扩展存储](https://developer.chrome.com/docs/extensions/reference/api/storage)

## 云端 REST API

插件直接调用 `subscriptions-api.cj2cf99.workers.dev` Worker 的 `POST /api/companion/task-submissions` 取得提交号，再调用 `POST /api/companion/tasks` 创建任务。认证头使用现有 Access 的 `CF-Access-Client-Id` 和 `CF-Access-Client-Secret`。任务请求体为 `{type: "pc.x.download", target_device_id: "all", submission_id, params: {url, name, kind}}`。`kind` 取 `video` 或 `article`。创建结果不明确时，同一次弹窗会话按原参数和提交号重试。

插件请求带 `X-Companion-Client: x-download-extension`。Worker 只认现有 Access 验证通过的服务身份，且只准通过插件入口调用两个 `POST`，核对任务和目标均为约定值。插件入口的限制按请求生效，复用的 Token 在其它客户端使用时保有原权限。扩展只请求绯月 API 主机，使用 `credentials: 'omit'`，遇到重定向提示检查 Token。隔离 Chrome 已验证本机夹具链路，实际 Access 验收和发布另行确认。[Chrome 扩展跨源请求](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)

## 本地领取与兼容

在 `pc.x.download` 模板增加可选 `kind`。本机任务处理读取显式选择，缺省时保留网页任务的按 URL 初始分流。网页的 X 下载表单保持原有三项。文章选项从帖子或文章链接直接归档。视频选项要求可下载的含视频流格式，并保留引用视频处理。未识别到视频时保留视频任务并写失败提醒，用户可导入或更新 Cookie 后重试。并发、重启续办、回执和本机管理沿用既有逻辑。

云端任务名称使用确认时可见的值。预填的纯时间名称在本机成品处只保留一份时间，编辑后的自定义名称按现有规则处理本机文件名。

## 验证安排

- 可交互预览展示有效帖子、专用文章链接、非 X 页面、未配置 Token、提交中、失败及成功。核对弹窗宽度和浅深色。
- 开发时用本机夹具验证凭证保存与复用、请求路径与负载、Token 权限边界、重试、无 Cookie 传输，以及任一终端领取。
- 桌面测试用同一帖子分流为视频与文章，并复测旧网页任务、纯时间名称、未识别到视频时的提醒与原视频重试，以及重启续办。多视频用一条任务提交帖子 URL，验证 yt-dlp 识别出的各段分别编号保存。真实 Access 请求、真实多视频帖、异机提交与正式绯月领取由用户验收。

## 接入文件

- 插件源码为 `G:/selftool/extratools/x-cookie-helper`，版本 1.1.3。访问和下载用凭证只由用户设置。已加载的解压扩展在 `chrome://extensions` 重新加载以使用新版。
- API Worker 以目标项目基线应用[入口与宿主补丁](releases/x-download-plugin-20261129/api-worker-entry.patch)，并复制 `agent/host/x-download-access.mjs` 及其 `agent/tasks/pc-types.mjs` 依赖。沿用上轮的 `agent/tasks/workspace.mjs` 接入项。种子 `agent/seeds/tasklist-x-download.sql` 同时处理初次安装及已有模板增加可选 `kind`，保留已有旧值。
- 发布阶段使用既有 Access 策略及服务身份，无新增身份配置项。先确认所有可领取该任务的终端已更新，再验收插件提交。旧桌面会按链接推断类型，可能把普通帖的显式文章任务当成视频。验收覆盖现有服务身份的两条插件 POST 和标记后其它路由的拒绝，并回归旧客户端。[Workers Access 上下文](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
- 主站仍按上轮三文件接入，其中 `chains.js` 在原入口隐藏插件专用 `kind`。桌面按上轮清单追加本次 `task-lifecycle.mjs` 和 `x-video.mjs` 的最终版本。代码与种子实际发布前，继续按各目标的发布审核和授权流程执行。
