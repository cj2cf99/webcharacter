# 绯月云端 X 下载及 Chrome 插件发布准备

2026-11-29 JST。批次 `feiyue-x-cloud-plugin-20261129`，待用户确认本次部署。第三方独立审核未执行。用户指示「开始部署」后完成候选和预检。

## 需求及发布边界

主站提供原三项 X 下载表单，Chrome B 版提取当前链接、可编辑东京时间名称，用户选择视频或文章。插件复用 `subscriptions-api` 现有 Access Service Token，固定派给任一终端。绯月轮询后按显式类型或网页 URL 领取。取不到视频留作视频失败并提醒，同帖多个视频按识别结果分别编号。X 登录 Cookie 在下载电脑本机导入。线上 Access 页面由用户验收。插件源码 1.1.0 已就绪，用户可手动加载或重载。

## 基线、候选和数据

| 目标 | 来源及在用基线 | 候选变更 |
| --- | --- | --- |
| Cloudflare `myapp` | 远端 main `9727ac87e4cb66757a95b3e425cb3c570e6203b8`，线上 `c5c419de-f3f6-498b-bfa3-d104ec556c32`，100% | 三文件，入口、字段、名称和已接取状态。基线外的本机未提交修改不进入候选。 |
| Cloudflare `subscriptions-api` | 远端 main `dbc3f008338b1b46db130af7543c623d1c5955d1`，线上 `6c3be04f-8323-4863-a5dd-5d97b2298155`，100% | 六文件，插件两个 POST、原服务凭证复用、任务参数与列表、种子。保留现行 Access 策略、绑定和其它 API。 |
| 正式绯月 Windows | 实装路径 `G:/selftool/.release-feiyue-handbook-desktop-20261120/personal-digital-companion`，Git 记录 HEAD `39fd098` 与实际安装文件逐项指纹分开核对，预检 PID 44824 | 六个源文件加两个快速入口构建文件。保留已发布文章 HTML 和复制地址，恢复旧资料「待确认更新」行为。 |

从 WebCharacter `2dd35c917813be01b1de55dbfb1cb66f5c77edde` 的开发工作区逐文件接入。候选及完整 SHA-256 前后值在 `G:/selftool/WebCharacter/work/x-plugin-release-20261129/manifest.json`。两个云端仓库的远端 main 已 `git ls-remote` 核对。本机正式目录和主站日常工作树含其他改动，实际发布使用隔离基线。无需改配置或数据库结构。

生产 `feiyue-companion` 只读核对显示 `pc.x.download` 模板 0 条、该类型任务 0 条、登记 PC 1 台且与正式实例匹配。发布时重新核对旧值，随后只执行候选 `src/companion/agent/seeds/tasklist-x-download.sql`，预期新增一个任务模板，含可选 `kind`。管理员模板以外的业务数据不变，目标前像为空，可作为最小恢复依据。无需整库备份。

## 已验证

- `npm.cmd run check -- --keep-vars --outdir <候选输出>`。主站 dry-run 通过，World & City 566 个几何文件通过哈希检查。前两次隔离导出遗漏集成清单，按同一 Git 基线补齐后通过。
- `npm.cmd run deploy:dry-run -- --keep-vars --outdir <候选输出>`。API dry-run 通过，现有 Access audience 被识别，未输出凭据。
- 隔离 Electron 联测主站、API 与正式桌面候选。提交三条，视频成品、无视频保留失败、文章归档和网页「已接取」通过。另从正式候选运行下载面板，Cookie、三路队列、浅深色和 360 像素宽通过。故意送入无效 Cookie 会出预期验证错误。
- 开发专项 74 项通过，新增旧 `confirm` 队列继续用例。本机 yt-dlp 离线格式检查、隔离 Chrome 插件及回环 API 已验证。
- 未运行真实 Access 登录、实际 X 帖子下载、正式重启或生产任务提交。

## 本地 Worker 验收

工作目录为 `G:/selftool/WebCharacter/work/x-plugin-release-20261129`。使用独立 `acceptance-state`，初始化包括对 `api/wrangler.jsonc` 的 `feiyue-companion` 本地迁移和 X 模板、对 `myapp/wrangler.jsonc` 的 `stockanalysis` 本地结构。均显式使用 `--local --persist-to acceptance-state`。实际主站和 API 的业务验收已用本机模拟身份夹具完成。真实 Access 验收留给用户。

用户给出启动指令后，从上述目录运行以下命令。本次准备未启动常驻 Worker。[Wrangler 多 Worker 本地运行](https://developers.cloudflare.com/workers/local-development/multi-workers/)

```powershell
node G:/DevTools/npm-global/node_modules/wrangler/bin/wrangler.js dev --config myapp/wrangler.jsonc --config api/wrangler.jsonc --local --persist-to acceptance-state --ip 127.0.0.1 --port 8797
```

## 部署与恢复

1. 用户明确确认后，复核远端提交、Worker 流量、任务模板旧值、可领取终端和八个实装文件。隔离提交两项目受审改动，按各仓库约定从干净提交发布。保留其它工作区内容。
2. 先备份正式绯月目标文件，再更新六个源文件和两个构建文件。令绯月正常退出，等 5 秒并确认旧进程、锁和端口释放，清除 `ELECTRON_RUN_AS_NODE` 后独立启动。核对新进程、实际路径、8765、实装指纹和终端身份。允许桌面提前就绪，避免旧终端抢领显式任务。
3. 复核种子前像，应用精确 SQL 并只读核对单条模板。按已有部署命令保留变量更新 `subscriptions-api`，随后更新 `myapp`。逐个核对版本、100% 流量、绑定、D1 模板及旧接口基本状态。Chrome 重新加载插件后由用户验收自己的 Token 和 X 样本，受 Access 页面由用户截图确认。
4. 若出现运行回归，先恢复两个 Worker 各自的上表版本以暂停新入口。桌面停机恢复八文件前像并受控重启。若模板仍为本次精确值且从未建立该类型任务，可移除本次新增模板。已有任务时保留模板与任务，回读状态并保留兼容客户端至处理完毕。用户资料及已有归档保留。
5. 部署核对完成后按规则同步相关仓库并回读远端。花园用实际结果重制清单，取得明细确认后按绯月 REST 流程登记一次。

## 花园待确认草案

已从正式绯月 `/infoguide` 核对实例，并对线上花园作只读制单。当前修订 248，归属「网页角色组件」#16 →「绯月（桌面精灵）」#61。草案在 `work/x-plugin-release-20261129/garden-draft/`，包含 `registration.json` 与两份 SQL。以下编号是准备时计算值，发布后按实际基线和时间重制。

| 顺序 | 记录及变动 | 发布结果 |
| --- | --- | --- |
| 1 | 新增改善 #120，标题「X 下载云端任务与 Chrome 插件提交」，从无到已完成。说明为网页与 Chrome 插件可提交 X 视频或文章，复用现有 Token，由绯月领取，未取到视频保留原任务并提醒。 | 待发布 |
| 2 | 新增部署 #135 和明细 #230，记录本次整体发布，既有功能版本 `35.7 → 35.8`。仅在发布成功时增 `0.1`。 | 待发布，真实时间和结果待回填 |

无需修改项目与功能定义、Bug、种子及落地、关系、平台及平台功能、链接、数据源。草案仅供审阅，尚未入队或写入生产。
