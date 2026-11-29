# X 下载插件弹窗预览复核

2026-11-29 JST。结论为通过本地预览复核，用户已选 B 版。

## 对象与基线

- 用户原话「确认，按这个方案做插件弹窗的可交互预览。」依据插件需求 P1–P5 和已确认设计，检查固定任一终端、东京时间名称可编辑、视频与文章选择、Token 设置及本机 Cookie 入口。
- 基线为 WebCharacter 工作区的 X 插件需求与设计，以及现有 `x-cookie-helper` 的 320 像素弹窗和浅深色样式。实际交付 [index.html](../../prototype/x-plugin/index.html)。
- 两版使用相同交互。A 将类型放在独立分段按钮，B 将名称和类型下拉放在同一行。打开时用预设演示 Token 直接试提交。设置可演练配置和清除演示 Token，凭证输入只存在于当前页面，刷新后回到演示初始值。

## 逐轮复核

| 轮次 | 发现、修正与验证 |
| --- | --- |
| 1 | XPP-1（布局）A 版外层误用了分段控件的样式类，900 像素窗口下卡片仅 171 像素宽。更名后两版卡片均为 319 像素内宽。XPP-2（校验）窄窗口把窗口宽度当作可用内容宽度，滚动条导致误报。改用根元素内容宽度并逐一检查两个弹窗。两版场景真实执行，符合已确认交互。 |
| 2 | XPP-3（截图验证）切深色后首张截图抓到按钮过渡前配色。等待过渡结束再检查面板与按钮计算色值并截图。复查需求和最简化范围，两个布局共享同一套模拟逻辑。 |
| 3 | 四种视口与主题组合复跑通过。检查选文章、改名、提交中限制重复点击、连接失败与重试、专用文章页、非 X 页、Token 失效及更换、Cookie 模拟。无新问题。 |

## 实际验证与交付范围

- 从仓库根运行 `node personal-digital-companion/desktop/node_modules/electron/cli.js personal-digital-companion/tools/run-electron-check.mjs work/x-plugin-preview-check.mjs`。退出码 0。900 / 360 像素与浅 / 深色四组均通过，弹窗内宽 319 / 311 像素，无横向溢出。核对浅深色的背景、主按钮和设置按钮实测颜色。
- `node tools/dev-server.mjs 8798` 在回环地址提供预览。`Invoke-WebRequest` 回读 `/personal-digital-companion/prototype/x-plugin/` 为 `HTTP 200`，内容包含弹窗模板。沙盒内回环访问受限，改在沙盒外启动和回读。
- `git diff --check` 和新文件的尾随空白检查通过。验证脚本及截图留在忽略目录 `work/`，Electron 使用独立临时资料。真实 REST API、Access Token、X Cookie、插件安装及绯月轮询均未用于本次预览。

## B 版定稿复核

用户确认「那就选b方案」。预览收敛到一个弹窗，共用模拟行为保留。需求与设计记录名称和类型下拉并排，以及同一帖子一条任务、按下载引擎识别结果分别编号保存的验收要点。

同一 Electron 巡检命令退出码 0。900 / 360 像素及浅 / 深色四组均返回 `count:1`、`sameRow:true`，无横向溢出。改名、选文章、失败重试、Token 设置与清除和 Cookie 演示复跑通过，本机预览返回 `HTTP 200`。`node --test --test-name-pattern='多段编号' personal-digital-companion/agent/tests/x-video.test.mjs` 返回 `pass 1`、`fail 0`，以离线替身核对多段 `-1`、`-2`、`-3` 文件。真实 X 帖子提取仍待验收。复核未发现待修问题，插件功能开发尚未执行。
