# 绯月云端 X 视频下载 · 第三轮复审处理记录

日期 2026-11-29 JST。对应[第三轮复审报告](X_CLOUD_DOWNLOAD_THIRD_REVIEW_2026-11-29.md)。四项均已处理并在来源项目隔离验证。状态：**待用户确认**（本记录是修复方自查，不替代复审结论）。

基线：`G:\selftool\WebCharacter`，`codex/workspace-checkpoint-20261120`，HEAD `2dd35c9` 加未提交工作区。处理前 `desktop/x-video.mjs` SHA-256 前 16 位 `28935268f399ea6d`，与复审一致。

## 处理结果

| 编号 | 核实 | 修正 | 回归 |
| --- | --- | --- | --- |
| TR-01 高 | 属实。上游提取器在没有视频条目时转去处理 `entities.urls[0]`。另有两条同类路径：链接预览等卡片生成空格式条目（报 `No video formats found`）；X 长文链接 `x.com/i/article/…` 也会被当外链，原判断收不到「无视频」 | 云端视频任务限制为 `twitter.*` 提取器，过滤条件 `display_id=本帖` 或非 `Twitter` 提取器（保留直播、Spaces）。未取到文件且为三类报错或过滤跳过时转原帖文章归档；登录、网络错误保持失败。界面任务参数不变 | 外链/长文链接、空格式、链到其它帖子三例归档原帖且带限制参数；界面任务不带参数；登录与网络错误保持视频任务失败 |
| TR-02 中 | 属实 | 登记时记 `autoName`，删掉按时间格式猜测 | 填写 `2026-11-29_110000` 后转文章仍保留该名称 |
| TR-03 低 | 属实 | 提醒正文去掉本机版本号 | 用真实提醒库：已读后本机版本变化、再次下发，仍 1 条且无未读 |
| TR-04 低 | 属实（当前代码无法处理旧状态） | 启动时把 `confirm` 与排队、运行项一起转为暂停 | 注入旧状态后启动为暂停，点继续开始下载 |

## 实测

yt-dlp 为本机 `2026.11.23`（开发与安装目录配置同一路径）。全部离线，代理指向不可用的本机端口，未访问 X。

- 上游代码经 [yt-dlp twitter.py](https://github.com/yt-dlp/yt-dlp/blob/master/yt_dlp/extractor/twitter.py)（master）核对，与安装版源码未逐行比对。
- 替身插件 `work/x-ytdlp-offline-fixture.py`（只替换 `TwitterIE._real_extract`；运行时放到 `<目录>/<包名>/yt_dlp_plugins/extractor/`，用 `--plugin-dirs <目录>`）加上述限制参数，用真实 yt-dlp 核对：

| 场景 | 结果 |
| --- | --- |
| 单视频、两段视频播放列表 | 保留 |
| 站外链接、X 文章链接 | `No suitable extractor found`，退出码 1 |
| 链到另一帖子 | stdout 输出 `does not pass filter`，退出码 0，无文件 |
| 空格式条目 | `No video formats found!` |
| 无任何媒体与链接 | `No video could be found in this tweet` |

- 限制参数下，`/status/` 与 `/i/broadcasts/` 链接分别匹配 `twitter` 与 `twitter:broadcast`（连到不可用代理即停）。

| 命令（清空 AI 密钥环境变量） | 结果 |
| --- | --- |
| `node --test agent/tests/{x-video,x-article,task-workspace,server-image-task}.test.mjs` | 46 通过 |
| `node --test --test-timeout=60000 --test-force-exit agent/tests/*.test.mjs` | 688 项：683 通过、3 跳过、2 失败 |
| `agy-standby.test.mjs` 单独复跑 | 7 通过（完整并跑时偶发失败） |
| `ai-workflow`「单模型注入…仍串行」 | 仍失败；第二轮已在 `2dd35c9` 隔离副本复现，与本功能无关 |
| `tools/build-desktop.mjs`、`tools/test-desktop-shell.mjs` | 构建成功，7 条 PASS |
| Electron `test-x-video-electron.mjs`、`work/x-download-receipt-check.mjs` | 通过 |
| `git diff --check` | 通过 |

`work/x-download-third-review-check.mjs` 断言的是修复前行为，保留原样未改；其外链探针模拟的是不限制提取器时的 `Unsupported URL`，修复后真实引擎改为输出 `No suitable extractor found`，对应场景由上述测试覆盖。

## 遗留与限制

- 真实 X 帖子、登录态长文、生产 Worker 与正式版跨端链路未测。上述判断依赖引擎输出文字和提取器名称，升级 yt-dlp 后需复核。
- 引用了视频帖的帖子仍下载被引用的视频（引擎把它列为本帖媒体），行为未改。
- 直播、Spaces 类帖子放行靠提取器名称判断，未用真实样本验证。
- 文章归档内嵌视频的下载参数未改。
- 第二轮遗留（重启后手动继续、轮询间隔、`cloudReceipts` 可删减）不变。

## 改动与清理

改动 `desktop/x-video.mjs`、`agent/tests/x-video.test.mjs`、需求 R26、设计、开发记录及本记录。需发布的文件清单与第二轮一致。未提交、未部署，正式实例与生产数据未改。引擎核对用的临时文件在会话临时目录，替身插件副本留在忽略目录 `work/`。

修复后 SHA-256 前 16 位：`x-video.mjs` `86dfdb03089af3f5`、`x-video.test.mjs` `b69e0567247193e6`。
