# X 插件复用 subscriptions-api Token 复核

2026-11-29 JST。结论为开发复核通过，状态为待用户确认发布。范围为插件 URL、服务身份、路由约束以及原 API 的兼容性。

## 基线与决定

用户要求「我要复用那边token」。Worker 名称和地址分别从发布项目 `wrangler.jsonc` 和正式连接配置 `desktop/release-connection.json` 核对。直接用 `subscriptions-api.cj2cf99.workers.dev` 的 `POST /api/companion/task-submissions` 领提交号，再用 `POST /api/companion/tasks` 创建任务。插件设置继续填 Access Service Token 的 Client ID 和 Client Secret。HEAD 为 `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 加工作区，之前候选要求另配专用身份。

## 发现与修正

| 编号 | 级别 | 发现、影响与处理 |
| --- | --- | --- |
| XT-1 | 重要 | 原候选要求专用身份 ID，会拒绝用户希望复用的现有 Token。按最新决定复用 Worker 已授权的服务身份，移除新增身份配置。两条插件 POST、任务类型和任一终端校验继续生效。改动限于插件入口，原有 Token 在其它客户端的权限沿用 Access 现行策略。 |
| XT-2 | 低 | 旧错误文案和接入步骤会引导另发 Token。同步更新插件文案、需求和接入说明，保留所有领取终端版本核对。 |

核对用户决定、原 B 版流程和既有 API 后无剩余开发缺陷。Worker 候选改动包含入口、宿主和共用校验；原插件源码更新 `download.mjs`、`README.md` 两处，写入比对 SHA-256。未修改旧客户端的鉴权或轮询。

## 实际验证

- `node work/x-plugin-dev/api-check.mjs` 输出 `PASS 新旧种子、复用现有服务身份、插件请求范围、链接与 JST、回执重试单条任务`。同一模拟服务身份能走原设备接口以及新插件提交，普通网页身份、未授权、带插件标记的其它路径和不符任务均被拒绝。
- `node work/x-plugin-dev/chrome-check.mjs G:/selftool/extratools/x-cookie-helper` 在 `X_PLUGIN_LOOPBACK=1` 下通过。Chrome 用真实扩展和隔离资料保存模拟 Token，走本机 HTTP 夹具，重试只创建一条任务。未读取真实 Token。
- 在 `personal-digital-companion` 清空 AI 密钥变量后运行 `node --test agent/tests/task-workspace.test.mjs agent/tests/inquiry-photo.test.mjs agent/tests/registration-ai-log.test.mjs`，25 通过，1 个真实供应商集成用例跳过，0 失败。
- `git apply --check --directory=work/x-plugin-dev/api-worker-before personal-digital-companion/docs/releases/x-download-plugin-20261129/api-worker-entry.patch` 与 `git diff --check` 通过，只有既有文件行尾转换提示。

隔离浏览器卸载测试资料并退出，Worker 副本与夹具留在 `work/`。尚未部署 Worker、调整生产 Access、安装正式绯月或提交 Git。真实 Token 及正式轮询留待发布验收。
