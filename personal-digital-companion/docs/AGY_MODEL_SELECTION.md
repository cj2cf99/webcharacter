# 绯月自动选择 AGY 轻量中度模型

## 需求

> 帮我确认我的桌宠的agy cli是否仍在正常运行，以及检查记录，我怀疑我设定的agy cli路径现在是断开的
>
> 切换为hydrogen -medium
>
> 更新 wsl2的的默认模型
>
> 绯月的调用这边也改掉
>
> 另外能改成默认吗，agy cli那边应会在模型下线后自动切换吗
>
> 我想默认使用中度思考的当前轻量模型，请帮我设计和完成这部分功能
>
> 这个当前是 agy cli中可用的当前
>
> 随着模型的更新，这个当前的轻量模型应该能自己更新，而不是要我天天关注
>
> 能默认让agy cli恒定走轻量中档吗
>
> 模型更新应该挺频繁的，我不想持续关注这个
>
> 绯月的agy cli接口里似乎有gemini兜底，把兜底逻辑去掉

绯月默认从当前使用的 AGY CLI 实例读取可用模型清单，优先采用轻量档的中度思考版本。今天的实际选择为 `gemini-4-hydrogen-medium`。CLI 模型更新后，下次刷新自动选择更新的匹配项。

## 选型与恢复

1. 按需调用同一路径的 `agy models`，启动预热也会触发查询。结果共享，20 分钟内复用。查询超时或没有匹配项时，一分钟后有任务再查。
2. 只选清单中标为 Medium 的条目。识别 Hydrogen、Flash、Lite 等档位名称及清楚的轻量描述，优先选版本较新的 Gemini 轻量项，排除 Neon、Carbon、Orchestrator 等高档或编排型号。CLI 1.5.25 公开清单仅含 ID 和名称，未来没有轻量标记的品牌名可能无法分类。[Google Antigravity 模型说明](https://antigravity.google/docs/models)
3. 型号被 CLI 拒绝时，当次刷新清单并重新执行一次，刷新时排除刚被拒绝的型号。用户或调用方显式指定的型号仍由调用方决定。清单暂不可用或无法确认轻量 Medium 型号时，AGY 分支返回 `AGY_LIGHT_MODEL_UNAVAILABLE`。

2026-12-05 JST 的正式日志在 00:04:50 到 00:25:40 记录了四次 AGY 失败转半岛、半岛失败后由 Gemini 恢复。候选将半岛设为该调用的终点，半岛失败后返回错误。由 AGY 开始的对练生成使用 AGY CLI、半岛、DeepSeek 官方三段顺序。原有显式 Gemini API 停用规则适用于各入口。

冷启动、待命、结构化任务、持续会话、AGY 识图和借用共用选型逻辑。健康的进行中会话保留上下文，在下一次建会话时应用新的选择。工作任务与批处理成功记录在 `agy_model` 写入传给 CLI 的型号。功能沿用原工作目录、调用权限和本机资料。

## WSL2 终端的严格默认档

原生 AGY 的用户偏好已设为 `Gemini 4 Hydrogen (Medium)`。Google 说明，保存的型号下线后原生 CLI 会回到服务默认模型。[Google Antigravity CLI 默认模型设置](https://antigravity.google/docs/settings#settings-available-only-in-settingsjson)

`agy-wsl` 的 Bash 通过 `PATH` 优先使用 [轻量档启动器](../tools/agy-default-wsl.sh)，安装位置为 `~/.local/agy-default/bin/agy`。普通 `agy` 和 `agy -p` 每次启动前都向原 AGY 二进制读取当时的可用清单，选择最新的可识别轻量 Medium 型号。清单读取失败或没有匹配项时提示并停止启动。管理子命令、显式指定模型或思考档、继续旧会话使用原 AGY 行为。

已验证 Bash 登录和交互入口、原 CLI 1.5.25 的版本参数、无模型参数的真实推理，以及模拟新增型号、旧型号退出和找不到轻量 Medium 的情形。实测自动选中 `gemini-4-hydrogen-medium`。原启动配置备份位于 `~/.local/agy-default/backup/`。

## 验收

真实 WSL2 测试覆盖清单读取、当前型号、冷启动与预热时的结构化输出、工作任务和日志。模拟清单覆盖旧型号仍在时引入新版、型号拒绝后立即重选、显式覆盖及缺少轻量项。正式安装后核对本机实例、菜单 AGY 推理入口和新的任务日志。

查阅全局 `G:/selftool/resourceforlater/docs/FRAMEWORK_PREFERENCES.md`、项目 `AGENTS.md`、`CLAUDE.md`、开发指南、[项目备忘录索引](TASK_TEMPLATE_PREVIEW.md)及[WSL2 AGY 发布前自审](reviews/COMBINED_DEPLOY_SELF_REVIEW_2026-11-25.md)。索引中未找到独立的全局或绯月设计备忘录。沿用原 CLI 接线与预热机制，将自动选择集中在一个模块内，无附加依赖或后台定时任务。
