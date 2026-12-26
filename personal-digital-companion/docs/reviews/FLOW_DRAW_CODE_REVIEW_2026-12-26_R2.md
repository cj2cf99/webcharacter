# 绯月 Flow 自主抽卡 · 代码复审报告（第 2 次）

- **审核类型**：代码复审 + 上线可行性判断
- **审核日期**：2026-12-26（JST）
- **前序报告**：[FLOW_DRAW_CODE_REVIEW_2026-12-26.md](FLOW_DRAW_CODE_REVIEW_2026-12-26.md)（72 分，F-01～F-16）；开发方处理记录 [FLOW_DRAW_IMPL_SELF_AUDIT_2026-12-26.md](FLOW_DRAW_IMPL_SELF_AUDIT_2026-12-26.md)
- **基线**：分支 `codex/workspace-checkpoint-20261120`，基线提交 `6584e56`；Flow 相关文件均为未跟踪新文件（未提交 Git）
- **对照依据**：Handoff 第 1 节用户原话 6 条、`docs/FLOW_DRAW_DESIGN.md`、前序报告 F-01～F-16
- **审核方式**：重新完整阅读 `flow-draw.mjs`、`flow-draw-driver.mjs`、`flow-draw-host.mjs`，抽查 `flow-draw-ui.mjs`、`flow-gallery-ui.mjs`、单测与设计文档相关段落；复跑全部可本地执行的验证
- **审核中是否改动代码**：否；仅新增本报告，无临时文件
- **状态**：待用户确认

## 1. 实际执行命令与结果

| 命令（工作目录 `personal-digital-companion`） | 结果 |
| --- | --- |
| `node --test --test-timeout=30000 agent/tests/flow-draw.test.mjs` | `tests 7 \| pass 7 \| fail 0` |
| `node --check` 六个 Flow 模块 | OK |
| `node tools/test-desktop-shell.mjs` | PASS（仅既有 Node 警告） |
| 清除 `ELECTRON_RUN_AS_NODE` 后 `electron.exe tools/test-menu-first-show-electron.mjs flow\|flowgallery tray html` | PASS flow / PASS flowgallery（GPU 日志噪声，不影响退出码） |

未执行：真实 Google 登录与 Flow 出图/出视频（需用户本人账号）；`build-desktop.mjs` 未复跑（开发方已记录 PASS，本次不改写 bundle）。

## 2. 前序问题核对

| 编号 | 核对结论 | 证据 |
| --- | --- | --- |
| F-01 高 | ✅ 已修 | `lastAttemptAt` 仅自动拒批时写入，`tick` 60 分钟内跳过；手动不受限；单测覆盖 |
| F-02 | ✅ 已修 | `tick` 改为仅排除 `required`，`unknown` 进入 `execute` 探活 |
| F-03 | ✅ 已修 | `busy = 'checking'` 在首个 `await` 前置位，全流程在 `try/finally` 内 |
| F-04 | ✅ 已修（待真机） | 图片限 `googleusercontent`/`blob:` 且 `naturalWidth >= 512`，视频限已加载元数据 |
| F-05 | ✅ 已修 | 错误关键词改为提交前后计数增量；参数只读弹层，读不到留空 |
| F-06 | ✅ 已修 | `backgroundThrottling: false` |
| F-07 | ✅ 已修 | `pendingDownload` / `will-download` 已删除 |
| F-08 | ✅ 已修 | `pause()` 不再写 `resumeOn` |
| F-09 | ✅ 已修 | 授权窗始终加载首页；保存的项目地址不可用时回首页重试 |
| F-10 | ✅ 代码已修；⚠ 文档未同步 | 见 N-04 |
| F-11 | ✅ 已修 | IPC 直接调用 `importRef` 被拒绝 |
| F-12 | ✅ 已修 | 驱动 `checkAuth` 改为纯查询，状态只由宿主/核心写一次 |
| F-13 | ✅ 已修 | 按字节魔数存 `png/jpg/webp`，文件名正则同步放宽 |
| F-14 | ✅ 已修 | 仅 `currentKind === 'video'` 时暂停视频 |
| F-15 | ✅ 部分采纳，理由合理 | 保留复用卡片气泡属单人最简取舍，认可 |
| F-16 | ✅ 已修 | 作品页按统计 + 筛选键判断是否重建网格 |

另确认开发方自查发现的 R1-1（注入脚本反斜杠被外层模板吞掉）已用 `String.raw` 修正，阅读确认 `\b`、`\d`、`\n` 均原样进入页面脚本。

## 3. 本次新发现

| 编号 | 级别 | 位置 | 描述 | 影响 | 修改建议 |
| --- | --- | --- | --- | --- | --- |
| N-01 | 中 | `flow-draw-driver.mjs` `checkAuth` / `ensureProjectPage` | 隐藏窗口已停在 Flow 页时两处都不重新加载，直接检查旧页面。闲置数小时后 Google 会话可能已过期，但旧页面仍有输入框，被判为“已授权”；问题要到点击生成后才暴露，此时 `onSubmitted` 已扣配额，结果多半是超时或普通失败，而不是“需重授权” | 掉线后可能白扣一次配额（视频即当天额度）并计失败，而不是弹重授权提醒 | `ensureProjectPage` 开头无条件 `await win.loadURL(target)`（每小时最多一次，多 3 秒可接受）；`checkAuth` 同理或改为 `reload()` |
| N-02 | 低 | `flow-draw-driver.mjs` `ensureProjectPage` | 固定 `sleep(3000)` 后判断；网速慢时已保存项目未加载完即判不可用 → 回首页点“新建项目” → `projectUrl` 被替换 | 偶发在用户 Flow 列表里多出空项目 | 把固定等待改为最多 10 秒、每 500ms 检查一次 `inspectWorkspace` 的小循环，`checkAuth` 复用 |
| N-03 | 低（待真机） | `flow-draw-driver.mjs` `snapshotMediaUrls` | 提交前快照只包含已加载完成的媒体；历史图片/视频若在快照后才加载完成，会被当作“新成品” | 仍有小概率存错文件 | 首次真机联调时开着“查看 Flow 窗口”核对；若出现误抓，改为提交前先滚到底等待 2 秒再拍快照，或以结果卡片数量增加为准 |
| N-04 | 低（文档） | `docs/FLOW_DRAW_DESIGN.md` L46、第 5 节 | 仍写“定位或创建名为「绯月抽卡」的专属项目”；拒批 60 分钟退避未写入调度规则 | 文档与实现不一致 | L46 改为“首次新建项目并复用 `projectUrl`，失效时回退新建”；第 5 节补一条“自动模式门控拒批后退避 60 分钟” |
| N-05 | 流程 | 项目根目录 `RELEASE_REVIEW.md` | 未找到 Flow 抽卡条目；代码未提交 Git；花园登记清单未准备 | 按全局规则，发布审核记录缺失时不得部署 | 安装正式版前补 `RELEASE_REVIEW.md` 条目、按模块提交 Git、准备花园登记清单（归属「网页角色组件 → 绯月（桌面精灵）」） |

## 4. 评分：**86 / 100**

| 维度 | 前次 | 本次 | 说明 |
| --- | --- | --- | --- |
| 需求覆盖 | 17 | 19 | 首次开启可自动探活，授权链路闭环 |
| 核心逻辑正确性 | 13 | 18 | 烧额度、重入、误恢复均已修；仅余 N-01 |
| 驱动健壮性 | 10 | 15 | 识别、错误检测、节流明显改善；真机未验证，N-01～N-03 |
| 安全与合规 | 17 | 19 | `importRef` 已收紧；不绕过登录/人机验证 |
| 最简设计 | 8 | 9 | 死代码已清；文档略滞后 |
| 复现分析与 UI | 7 | 9 | 参数不再被历史文本污染，扩展名准确 |

## 5. 上线结论

**代码层面：有条件可上线。** 自动抽卡开关默认关闭，装入正式版后用户不打开就不会访问 Google，风险可控。

上线前必须完成：
1. 修 N-01（改动约 2 行，防止掉线时白扣视频配额）；N-02、N-04 建议同批顺手处理。
2. 补 `RELEASE_REVIEW.md`，按模块提交 Git（`shell.mjs` 中只暂存 Flow 相关代码块），准备花园登记清单并取得部署确认（N-05）。

上线后首次使用建议：先手动触发 1 张图片，同时开着“查看 Flow 窗口”观察，确认登录、生成、抓取落盘、参数记录都正确（含 N-03），再打开自动抽卡并试 1 次视频。
