# 青野漫游 · 统一交接｜2027-01-01｜网页 20270101-20

## 1. 当前总目标与验收标准

本机以 `ue_qingye/Qingye.uproject` 为 UE 5.9 游戏主工程，保留可以穿过的瀑布。`world_2km/` 为 4 × 4 公里的 Three.js 预览，保持无瀑布的自然山坡、连续水路、完整远景和可通行洞道。网页改动需通过语法检查、烟测，并按提交核对 Pages。

## 2. 已完成改动清单

- 统一工作目录为本机“文档 / Codex / 青野漫游”。根目录有本文件、`PROGRESS.md`、`package.json` 和 `world_2km/`。完整本机副本另含 `ue_qingye/`。旧的解压版、历史会话工作副本和 `local-source` 均不作为开发基线。
- **UE 主工程**位于 `ue_qingye/`。默认关卡 `Content/Qingye/Maps/Qingye_HighMountain.umap`，含 `Config/`、`Content/`、`Source/`、`Play.cmd`、原实走记录和实景页。此工程使用蓝图，`Source/README.md` 说明源码入口，当前没有 C++ 模块。用户的四张参考原图在 `References/Waterfall/`，下次调整瀑布时一并查看。本次没有修改 UE 关卡或材质。
- **网页预览**基于 `9d5e398` 的 4 公里扩图与鼠标移动转向，保留旧 URL。以下文件均相对 `world_2km/`。在 `src/hydrology.js` 统一入潭弯道、出水口的河床和水位过渡，`clearOutlet` 对泉源、入口、进出水口按岩块完整范围避让。在 `src/height.js` 对洞顶两肩局部平滑，`src/karst.js` 提升洞内暗部并让反射光对齐三处天窗。
- `src/biomes.js`、`src/woodland.js` 与 `src/distance-cover.js` 共用林木留空规则，远处草丛随视距适当增高。`src/tree-placement.js` 的 `slide` 在树干避让和滑步时同时约束地图边界。已更新 `smoke-test.mjs`、`water-test.mjs`、两级入口、模块版本和两份 README。`src/cave-light.js` 已在 Git 中。
- `.gitignore` 排除本地 UE 工程，`world_2km/dev-server.mjs` 也不提供 UE 文件。网页远端为 [639088879-lang/-6.3](https://github.com/639088879-lang/-6.3) 的 `main` 分支，默认入口为[在线预览](https://639088879-lang.github.io/-6.3/world_2km/?v=20270101-20)。

## 3. 已运行验证与真实结果

- 50 个 JS/MJS 的 `node --check`、`npm run smoke`、`git diff --check` 通过。1,600 个区块，3,276,800 个碰撞三角面。洞顶横向相邻切线最大变化 16.48°，三组地形布局最大坡角 45.28°。
- 水潭 13,488 个水深超过 5 厘米的采样点无漏面，干岸越界 0，水面与计算水位最大偏差 3.69 厘米以内。11,498 个水路采样、75 米洞道双向通行、8,016 个相机角点通过。37,581 个草甸采样点距最近远景植被最大 10.41 米。边界落地失败从 29/301 降至 0/301，留空区误生成的远景树从 139 降至 0。
- 本机 UE 副本与原交付件的 200 个文件逐一校验一致。已核对合入后的 UE 5.9 `-game -nullrhi` 运行记录，默认地图进入游玩，退出码 0，0 错误、25 条警告。原 UE 实走到水帘 211.1 秒，238,140 条遮挡采样漏遮 0。这些是已有记录，本轮未重跑实走。
- 上一版 [9d5e398 的 Pages 部署](https://github.com/639088879-lang/-6.3/actions/runs/53150850203) 已核实成功。新版以 [Actions](https://github.com/639088879-lang/-6.3/actions) 中匹配提交的记录和线上入口、模块内容为准。检查命令及数据口径见 `PROGRESS.md`。
- 只对旧网页 26 张历史截图做了像素复核。遵照本轮验证范围，未拍新图、未跑 `water-browser-test.mjs`，未验收新画面或设备帧率。旧版高档帧率不能用于本版。

## 4. 未完成事项与下一步第一条指令

1. 新窗口先确认打开的是含 `ue_qingye/Qingye.uproject` 的“青野漫游”目录。若只有网页仓库，请使用本机完整工作区或完整交接包。查阅 `ue_qingye/开始游玩.md` 和 `ue_qingye/References/Waterfall/README.md`，再按新任务进入对应工程。
2. 若继续瀑布美术，在 UE 工程中对照四张样图和 `青野·云瀑-实景与路线.html`，先检查沿岸山径、正面与斜侧遮挡、穿帘入洞亮度和回望。若修改水帘，重验步行、遮挡和折返通行。
3. 若安排网页实景验收，按 `world_2km/README.md` 的 `pool`、`hillside`、`cave`、`grotto` 机位复核，再测目标设备。保留 iPad Pro 2025 横屏 Safari 60 fps、入门电脑低档 30 fps 的目标。

## 5. 关键约束与已排雷结论

- 新游戏功能、地形、材质和蓝图以 UE 为主。保留 Water 插件、岩壁与洞内共用材质、双面不透明且不挡角色的主水帘、600 厘米/秒最高步速和原胶囊。不要把 UE 工程、缓存、运行日志或用户参考图推到公开网页仓库。
- 网页只作预览。不要恢复旧瀑布、岩台、冲击泡沫或旧碰撞体。X 正向为东，Z 正向为北。洞口在 (800, 900)，洞顶和地下共用平面坐标，落地和镜头必须分层。保留双视角、触屏和设置。
- `world_2km` 是兼容目录名。旧文档中 2 公里版的坐标和结论仅供历史对照。验证时优先采用 `node --check` 与 `npm run smoke`，不要默认启动耗时的浏览器软件渲染。
