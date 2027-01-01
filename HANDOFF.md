# 青野漫游 · 统一交接｜2027-01-02｜网页 20270102-21

**版本确认**　[网页预览](https://639088879-lang.github.io/-6.3/world_2km/) · [网页仓库](https://github.com/639088879-lang/-6.3) · [Pages 部署记录](https://github.com/639088879-lang/-6.3/actions)。`20270102-21` 是本次网页的缓存版本。发布情况需按实际提交、Pages 作业与响应文件确认，不能仅看查询参数。原 `20270101-20` 的交接内容见历史提交 `3dce9ac`。

## 1. 当前总目标与验收标准

保留本机 UE 5.9 主工程，完成 4 × 4 公里 Three.js 网页的拖动转向和夏末地貌分区。开阔草甸占 35%～40%，两片麦田靠溪，冷杉集中在山脊和高坡，山腰阔叶林避开临空视野。两座桥、瀑布、75 米洞道和地下潭要可正常通行或按水深限行。保留第三人称旅人、触屏、四项设置及原性能预算。

## 2. 已完成改动清单

完整工程在本机“文档 / Codex / 青野漫游”。`ue_qingye/Qingye.uproject` 存在，UE 文件继续由根目录 `.gitignore` 排除。网页基于 `0359a92` 的水潭、洞顶、远景和边界修复。以下路径相对 `world_2km/`。

- `src/controls.js` 的 `installControls` 只接收从画布开始的左键或右键拖动。`src/follow-camera.js` 的 `FollowCamera.update` 当帧应用鼠标转角，保留触屏缓动与障碍回缩。E、V 和右下角按钮切换人称。`index.html` 与根入口、模块版本已同步。
- `src/biomes.js` 的 `surfaceLayers`、`canPlantGrove`、`openShoulder`、`groveDensity` 供地表、近景和远景共用。`src/woodland.js`、`src/woodland-geometry.js`、`src/woodland-material.js`、`src/distance-cover.js`、`src/rocks.js` 处理林线、路边狗尾巴草、野花、湖滩、桥头苔石和临空留白。
- `src/main.js`、`src/season.js`、`src/wheat-material.js` 固定夏末绿叶与金麦，保留夜间暖灯和内部材质测试接口。`src/wheat.js` 处理麦簇避让。沿用已有 GLB、PBR、草花图集和树枝木纹，来源见 `assets/SOURCES.md`。
- `src/irrigation.js` 的 `gradeDitch`、`ditchInfo`、`plankBridge` 共用沟床与桥面参数。`src/waterfall.js` 的 `waterfall` 从洞口岩缝出水，落在浅滩。`src/height.js`、`src/hydrology.js`、`src/water-surface.js`、`src/water-contact.js`、`src/watershed.js` 同步地形、波纹、步行、反射和释放。保留东坡山泉与原有进出水路。
- `src/inspection.js` 新增 `meadow`、`switchback`、`planks`、`waterfall`。更新两份 README，补齐 `smoke-test.mjs`、`travel-test.mjs`、`biome-test.mjs`、`irrigation-test.mjs`、`water-test.mjs`。同步可选脚本 `browser-test.mjs`、`water-browser-test.mjs`、`visual-check.mjs`，本轮未运行这些脚本。

## 3. 已运行验证与真实结果

- `node --check` 检查全部 54 个网页 JS/MJS，`npm run smoke` 通过。5 米网格草甸 38.44%、冷杉林 37.17%、阔叶林 19.48%、麦田 2.48%。盘山路末弯西侧 55 米处地表低 37.34 米。远景误入留空区的树为 0，319 个边界落地检查无失败。
- 浅溪实测宽 10.5～13.2 米，麦田距实测水边 2.3～3.5 米。灌溉沟 2,284 个湿点，桥面 134 处采样支撑，双向通行。57 列水帘均衔接岩缝与潭水，落点最大水深 0.823 米。水潭 13,488 个湿点无漏面，干岸越界 0。75 米洞道折返、8,016 个相机角点、1,600 个区块和 3,276,800 个碰撞三角面通过。详见 [PROGRESS.md](PROGRESS.md)。
- 按本版范围没有截图、浏览器软件渲染或设备帧率结果。UE 本轮未改动或重跑。旧 UE 实走与遮挡数据仅适用于其独立关卡，见 `ue_qingye/HANDOFF.md`。

## 4. 未完成事项与下一步第一条指令

1. 在完整目录执行 `git status -sb`、`git log -3 --oneline`，对照 `git ls-remote --heads origin main`。此次授权发布的是 `20270102-21` 网页及说明。若已同提交且 Pages 成功，无需重复推送。核验步骤见 [PROGRESS.md](PROGRESS.md)。
2. 后续若安排真机验收，按 [操作与机位](world_2km/README.md) 先看草甸、盘山路、木板桥、瀑布和洞道。分别记录静止及移动各三组 10 秒 FPS / P95。目标为 iPad Pro 2025 横屏 Safari 60 fps、入门电脑低档至少 30 fps。
3. 若继续 UE 美术，从 `ue_qingye/HANDOFF.md` 接续。对照四张原图和实景页看山径、水帘、洞内亮度与回望。若调整水帘，重新实走、检查遮挡和折返。

## 5. 关键约束与已排雷结论

- 网页只作预览。本版需求已取代旧版的悬停转向与撤掉瀑布要求。水帘从现有洞口上方落下，不添加旧岩台、挡路碰撞体或额外地标。X 正向为东，Z 正向为北。洞顶和地下分层，涉水上限 0.92 米。出生点保留原有山顶平地与暖灯。
- 默认只跑语法检查和烟测。禁止混入竹林、果林、旧稻穗或无关道具。保留 `world_2km/` 路径与两级入口。勿向网页仓库推送 UE、缓存、运行日志、用户参考图或本地交接包。
- UE 主工程继续保留 Water 插件、岩壁与洞内共用材质、双面不透明且不挡角色的主水帘、600 厘米/秒最高步速和原胶囊。
