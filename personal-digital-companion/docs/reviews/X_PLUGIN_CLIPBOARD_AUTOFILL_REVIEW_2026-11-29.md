# 绯月 X 插件剪贴板自动填入复核

2026-11-29 JST，状态为待用户确认。

## 范围与基线

用户要求复制 X 视频分享地址后由插件自动加载。复核原解压目录 `G:/selftool/extratools/x-cookie-helper` 从 1.1.1 到 1.1.2 的改动，对照 [原始需求](../X_PLUGIN_CLOUD_REQUIREMENTS.md) 和 [B 版设计](../X_PLUGIN_CLOUD_DESIGN.md)。基线 `download-ui.mjs` 的 SHA-256 为 `2A577EBA43F48D2C40A170780891AB73B8CBE12D710D5FB4B78671D482272221`，更新后为 `DA4F1EA4ACE67AF756D1D26922A93188A2F282E086200A6B632DE7595FEB2F3C`。文档仓库基线为 `9173ff3bd5758eff8424e5c256da99f6eadd477e`。

## 验证与发现

| 命令 | 实际结果 |
| --- | --- |
| `node --check work/x-plugin-clipboard-20261129/download-ui.mjs` | 退出码 0 |
| `node --test G:/selftool/extratools/x-cookie-helper/netscape.test.mjs` | `tests 3`、`pass 3`、`fail 0` |
| `node work/x-plugin-dev/chrome-check.mjs work/x-plugin-clipboard-20261129`，启用回环，分别使用 `valid`、`invalid`、`denied`、`current` 夹具 | Chrome/158.0.8127.88 全部 `PASS`。带 `/video/1` 的分享链接自动填入并默认选视频，自动填入不发送请求。文章专用链接和权限拒绝时可手动粘贴。当前 X 帖子优先。各组均通过回环创建和重试去重 |
| `node work/x-plugin-dev/chrome-check.mjs G:/selftool/extratools/x-cookie-helper`，启用回环与 `valid` 夹具 | `Chrome/158.0.8127.88 PASS valid`，原目录的三个更新文件与候选哈希分别一致，版本读回为 `1.1.2` |

第一轮复核无代码缺漏或需求偏离。沿用同一个 URL 解析器、地址输入框、确认按钮和提交流程。剪贴板只在当前页没有可识别 X 地址时读取一次，用户已编辑时保留手动输入。复核阶段更新了需求与设计记录，隔离 Chrome 在退出时清理临时资料，开发夹具保留在工作目录。

## 结论

本地改动通过。自动填入使用隔离 Chrome 的模拟剪贴板验证，实际用户浏览器需要重新加载扩展，本轮未读取用户系统剪贴板或调用生产 Access。无需修改 Worker、正式桌面或数据库。
