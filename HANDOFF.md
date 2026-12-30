# 青野·漫游 2 km 交接 · 20261230-17

## 1. 当前总目标与验收标准

消除 27 米瀑布的绿色平台感、山坡折角和屏幕中间的风景图例，保留水系、洞道、上下层通行和原有设置，通过语法与冒烟检查。

## 2. 已完成改动清单

已核对根目录和 `world_2km/`。本地解压版原为 `20261228-16`，无 `.git`。上一轮的缓坡、麦田、自然湖岸、第三人称和设置记录保留在 `PROGRESS.md`。以下源码路径相对 `world_2km/`。

- `src/ground-material.js` 的 `projectRock` 共享世界坐标三平面投影。`waterfallRockMaterial` 只绑定 `mountain_rock`。周边地形用几何坡度、平滑法线和岩区权重控制裸岩，约 36° 起或岩区核心强制纯岩石。颜色、法线和粗糙度均在道路与河床混合后取岩石值。`src/river-landmarks.js` 的 `landmarks` 将岩台和石块与桥、洞内的苔藓材质分开。
- `src/hydrology.js` 的 `bedrockWeight` 覆盖岩台、崖脚和两侧缓坡，外围平滑退让。`src/biomes.js`、`src/rocks.js` 同步约束林木、草甸与零散岩石。`fallBlocks` 从 21 块增至 25 块，新增四块跨越瀑顶边缘的岩石。`src/water-contact.js` 的 `overlapRock` 由实际岩块范围确定碰撞边界。
- `src/height.js` 的 `terrainNode` 降低细节噪声的频率、振幅和层数。`smoothSlopes` 以五轮四邻域拉普拉斯平滑分别处理基础高度和上层岩台。水道、出生点和低海拔麦田受保护。`buildHeights` 将岩台三边在 18 米内过渡到山坡，在水流两侧形成不等高岩肩。
- `src/karst.js` 的 `escarpment` 收圆崖顶并让两侧岩壁向潭边伸出。`src/terrain.js` 的 `TerrainGeometry.finish` 在索引生成后调用 `computeVertexNormals()`，区块边界使用跨区块采样，岩台与两侧山体统一使用 `rimNormal`。原有地形开孔、天窗、洞道和水面着色器保留。
- `index.html`、`styles.css`、`browser-test.mjs` 清理图例 DOM、色块、响应式样式与旧选择器。保留左上信息、右上设置、操作提示和触控。`smoke-test.mjs`、`water-test.mjs` 增加 UI 结构、材质绑定、岩区权重、共边法线、瀑顶出水和岩石嵌入检查。
- 根目录 `index.html` 三个跳转入口、`world_2km/index.html` 的样式与主模块、`smoke-test.mjs` 和 `src/` 内所有原带版本的导入统一为 `20261230-17`。仅同步查询串的模块包括 `bank-life.js`、`brush-contact.js`、`controls.js`、`follow-camera.js`、`inspection.js`、`main.js`、`model-loader.js`、`riparian-mesh.js`、`settings.js`、`streaming.js`、`traveler.js`、`tree-assets.js`、`tree-placement.js`、`water-surface.js`、`waterfall.js`、`watershed.js`、`wheat-material.js`、`wheat.js`、`woodland-material.js`、`woodland.js`。

## 3. 已运行验证与真实结果

- `node --check` 逐个检查 `world_2km/` 下全部 49 个 JS/MJS 文件，均通过。
- `npm run smoke` 通过。出生点 220 米，东北主峰约 247.88 米。基础地形 819,200 面最大坡角 46.05°，三组绘制布局最大 45.55°，岩台 2,872 面最大 42.04°。瀑布从 139 米降至 112 米，出水口 45 个采样点全部畅通。洞区 231,712 条内部边反向配对，6,677 个水路采样、8,016 个近裁剪角点、75 米洞道双向通行通过。1,390 个浅溪横断面宽 10.5～13.4 米，98 个临田断面距麦田 2.3～3.0 米。
- 本轮未运行浏览器、截图、GPU 着色器编译或真机性能测试。材质检查覆盖资源绑定和生成的着色器文本，最终画面与设备帧率尚未实测。

## 4. 未完成事项与下一步第一条指令

1. 若继续本地开发，先核对两处入口均为 `20261230-17`。依赖就绪后在项目根目录执行 `npm run smoke`。
2. 若恢复发布，先在已授权的目标仓库核对 `git status --short --branch` 和 `git log -1 --oneline`，对比解压版与远端基线后再合入。此份目录无 Git 历史，尚未推送。
3. 若安排真机复核，可用 `world_2km/?test=crest` 和 `world_2km/?test=waterfall` 检查远近材质、岩肩衔接、水帘、洞口及 HUD。设备性能目标仍为 iPad Pro 2025 横屏 Safari 60 fps 和入门电脑低档至少 30 fps。

## 5. 关键约束与已排雷结论

- 本轮按要求仅使用 `node --check` 和 `npm run smoke` 验证，跳过 headless 截图与 `water-browser-test.mjs`。解压包没有依赖目录，冒烟测试使用锁文件对应的 `draco3dgltf`、`sharp` 及其 Windows 依赖。
- X 正向为东，Z 正向为北。瀑顶与洞道共享水平位置，需分别采样高度。平滑时不能跨落差取平均，也不能让上游盖住洞口或天窗。保留真实的水深、落脚、相机碰撞和区块共边。
- 瀑顶平坦处也要维持纯岩石。只靠坡角无法覆盖这些区域。林下覆盖、苔藓和河床沉积不应改变瀑布岩层的最终材质。
