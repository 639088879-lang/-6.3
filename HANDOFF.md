# 青野·漫游 2 km 交接 · 20261228-14

## 1. 当前总目标与验收标准

按指定尺寸完成北峰林山、52 米单股瀑布、75 米内嵌天然岩洞、10～14 米浅溪、无栏青石桥和 250～350 米山谷湖，保留双视角与齐胸麦田，通过语法和冒烟验证并推送 main，设备目标为 iPad Pro 2025 横屏 Safari 60 fps 和入门电脑低档至少 30 fps。

## 2. 已完成改动清单

基线为 `500f5e7`。根目录更新 `index.html`、`PROGRESS.md` 和 `HANDOFF.md`。以下路径相对 `world_2km/`。

- `src/config.js` 的 SPAWN、PEAK、道路和水路节点，`src/height.js` 的 terrainNode、drainage，`src/biomes.js` 的 surfaceLayers，`src/woodland.js` 的 seeds、build 和 `src/ground-material.js` 的林下材质共同定位西北 220 米平台、东北主峰、外缘林山、临空路段和桥湖岸密林。
- `src/hydrology.js` 的 basinHeight、riverAt、waterLevel、cavePoint、caveFloor、opening、fissures、grotto 与 `src/terrain.js` 的 TerrainChunk.update 处理河床、地下高程和实际地表开口。`tools/bake-relief.mjs` 通过本地岩石扫描法线生成 `assets/karst-relief.js`。`src/karst.js` 的 interior、escarpment 和 ceiling 使用扫描位移构成内壁、裂隙、崖面。旧洞壳和外围堆岩已拆除。
- `src/river-landmarks.js` 的 bridge、jetty、landmarks 接入单孔青石桥、低收边和 11 × 2.5 米木码头。`src/water-contact.js` 的 floorHeight、waterDepth、ceilingHeight、blocked、constrainWalk 处理洞内外分层碰撞与涉水。沿用 FollowCamera 与 Traveler。
- `src/water-surface.js` 的 sheet、waterSheets、waterMaterial 处理断崖分层、洞潭、深度消光、波纹、折射与倒影。`src/waterfall.js` 的 waterfall、spray、shafts 接入直瀑和三条光束。`src/watershed.js` 的 reflectorHeight、update 随新水位和视距控制镜面。`src/bank-life.js` 的 BankLife 和 `src/main.js` 去除所有芦苇生成与统计。
- `smoke-test.mjs` 和 `water-test.mjs` 增加尺寸、碰撞、网格、岸距与湖径测试，更新 `README.md`、`assets/SOURCES.md`、`index.html`。仅模块版本变化的文件包含 `src/brush-contact.js`、`src/controls.js`、`src/follow-camera.js`、`src/model-loader.js`、`src/riparian-mesh.js`、`src/rocks.js`、`src/streaming.js`、`src/traveler.js`、`src/tree-assets.js`、`src/tree-placement.js`、`src/wheat-material.js`、`src/wheat.js`、`src/woodland-material.js`。

## 3. 已运行验证与真实结果

- `node world_2km/tools/bake-relief.mjs` 成功。`find world_2km -type f \( -name '*.js' -o -name '*.mjs' \) -print0 | xargs -0 -n1 node --check` 验证 46 个文件通过，`git diff --check` 通过。
- `npm run smoke` 通过。1,390 个断面溪宽 10.5～13.4 米、98 个田边断面宽 2.3～3.2 米、24 条湖径在 250～350 米内。6,677 个水路网格采样、双视角进洞、地下潭、裂缝、桥面及码头通行通过。最大桥坡 7.56%。原麦田低中高档面数 308,984 / 403,110 / 540,122，5 米抽样占地 9.91%。400 个区块和 819,200 个基础高度场碰撞面通过。
- `node /tmp/check-water.mjs` 和 `python3 /tmp/world-link.py` 在当前环境离线编译链接 105 组程序通过。临时工具不随仓库提交。此前探针发现的源头浅水不足、桥端坡度、冷杉林缘数量问题已修复，当前代码测试无已知失败。未跑 headless 截图，未实测设备帧率或真机画面。

## 4. 未完成事项与下一步第一条指令

1. `git status --short --branch && git log -1 --format='%h %s'` 核对 main 与 origin/main 及 20261228-14 版本，勿重复重构。
2. 有设备时运行 `npm run dev`，从 (390, 498) 沿潭边向东穿水帘，再朝 Z 增大方向行至 (400, 570) 附近地下潭。检查外部 360° 洞口、竖缝和崖面衔接、第一和第三人称洞内贴墙与跳跃。检查麦田 (100, −155)、桥 (−110, −390) 和码头 (−520, −411)。
3. 实测平板 Safari 横屏和入门电脑低档帧率，重点检查密林与镜面。约 2,176 米的盘山路按 13 米每秒估算约 167 秒，第四阶段自行车接入后验证真实骑行时间及上桥手感。

## 5. 关键约束与已排雷结论

- 地图以 X 正向为东、Z 正向为北。主峰区域抽样最高约 405 米，边界采样约 286～351 米。林木高档 51,410 个布点，增加渲染开销。镜面仅在高档近水使用附近单个平面，每三帧刷新，无法精确表示每个倾斜河段。测试与真机画面、设备性能分开记录。
- 保持洞道位于原地形之下，保留 cliff 和天窗的真实开口。多层碰撞必须传脚底高程。洞壁以扫描起伏为基础，非整洞实地扫描。不可恢复独立洞壳、砖拱门、假芦苇、低模怪花、旧稻穗或添加道具。
- 保留麦田和旅人主体，保持单季统一色调。不得读取或输出环境变量、凭据或密钥。跳过 headless 截图。
