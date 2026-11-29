# 绯月云端 X 下载发布回执

2026-11-29 JST，用户确认「部署，需要登记」。批次 `feiyue-x-cloud-plugin-20261129`。绯月 Windows、`subscriptions-api`、`myapp` 已更新。[部署审核及恢复基线](DEPLOYMENT_PREFLIGHT.md)

| 时间 JST | 目标 | 实际回读 |
| --- | --- | --- |
| 17:08:30 | 正式绯月 | 8 个文件 SHA-256 一致。旧 PID 44824 正常退出，间隔 5 秒后新 PID 17048 从原应用目录启动，原资料目录及 8765 `/infoguide` 核对通过。 |
| 17:09:24 | `feiyue-companion` | 审核的种子执行退出码 0。核对 `pc.x.download` 恰好一条，名称「X视频下载」，电脑执行，`kind` 允许 `video` 或 `article`。 |
| 17:10:34 | `subscriptions-api` | 版本 `9a8e073c-0d4c-4f7f-ab36-f5c76506d011`，部署 `fa262d3f-e59f-4898-b3c7-e1d6772d6c02`，100% 流量，16 个绑定无差异。发布代码提交 `86db8d6b59e98c4b8dff311ac73fa036ba58a111`。 |
| 17:11:00 | `myapp` | 版本 `81a7cf78-39f0-40bd-bb42-cd7cad6433fd`，部署 `faea9f0c-e77c-4320-b1cb-ceecb5fbd83a`，100% 流量，43 个绑定无差异，566 个地图几何文件通过。发布代码提交 `261edd49e80811e2015eea6a83e61964fda63820`。 |

匿名检查主站任务入口 HTTP 302，API HTTP 403。登录后的页面及现有 Token 的实际插件提交由用户验收，真实 X 样本仍待验证。发布只变更一条模板数据。正式绯月前像备份在工作区 `work/x-plugin-release-20261129/install-backup`。

## 花园登记回读

用户确认最终清单后，将清单和两份 SQL 提交到主站 main `03dbaf2b34f3bf18017ac8432fc54c7662816ce9`，通过正式绯月 REST 提交原批次。2026-11-29 17:18:34 JST 两步均已核验，独立回读线上修订 250，改善 #120、部署 #135 与明细 #230 全部与确认单一致。「网页角色组件」#16 →「绯月（桌面精灵）」#61 从 `35.7` 更新为 `35.8`。17:19:35 JST 已签收。主站回执提交 `46bcc51b0c225d6c0f9435f018b06de819305d18` 已推送并回读。[线上回读回执](/G:/cloudflare/myapp/database/changes/feiyue-x-cloud-plugin-20261129/release-receipt.json)
