# 绯月网页 X 下载表单发布记录

2026-11-29 18:46:44 JST，主站 `myapp` 更新已发布。网页专用「X视频下载」表单打开时尝试读取剪贴板，识别有效 X 帖子或文章链接，名称使用东京时间 `YYYYMMDDHHmmss`，例如 `20261129183045`。按用户指示跳过花园登记。

主站代码提交为 `e3215cd1ac18a4059e6ac8831488ffd9027cc5e0`，以 `46bcc51b0c225d6c0f9435f018b06de819305d18` 为基线。主站 `main` 已推送并回读到含发布回执的 `72b98e485179c2d79f78fd48a6fce8ea17a81020`。开发目录同名脚本在 Git 中使用较早的任务页面基线，因此在这里保存[实际发布的独立代码差异](web-download-clipboard.patch)，可在核对主站基线后用 `git apply --unidiff-zero` 重放本次 23 行变更。

Cloudflare 回读部署 `6ebb95db-5873-4d78-bfdf-f8482ef26101`，版本 `bc364c9d-64b2-4849-b5aa-36166dba835e` 占 100% 流量，43 项绑定比对一致。匿名访问 `/companion/tasks/` 返回 HTTP 302。受控页手机交互待用户截图确认。回退版本为 `81a7cf78-39f0-40bd-bb42-cd7cad6433fd`。

上线前主站测试 844 项全通过，Wrangler dry-run 和 566 个地图几何文件校验通过。隔离双 Worker 与 360 px Chrome 复测通过。无生产数据变更。[网页表单复核](../../reviews/X_WEB_DOWNLOAD_CLIPBOARD_REVIEW_2026-11-29.md)
