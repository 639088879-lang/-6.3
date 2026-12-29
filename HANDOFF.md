# 青野 2 km 交接 · 20261228-12

## 1. 当前总目标与验收标准

在既有写实麦田和四季系统上实现双视角旅人、清晰冷杉、真实树皮、稀疏大岩与林下侧分，完成语法、冒烟测试及 main 推送，设备预算为 iPad Pro 2025 Safari 横屏 60 fps 和入门电脑低档至少 30 fps。

## 2. 已完成改动清单

前一版 `85d99d0` 的山野骨架已完成。下列路径除根入口和进度外均相对于 `world_2km/`。

- `src/controls.js` 的 installControls、`src/main.js` 的 perspective、move、setCameraFromState 及 `index.html`、`styles.css` 接入 V 键和多指切换。新增 `src/traveler.js` 的 Traveler、`src/follow-camera.js` 的 FollowCamera 和 safeDistance。第三人称独立步行与奔跑速度。默认第一人称。
- `src/woodland.js` 的 obstacles 复用跨块碰撞数据，seeds 和 build 按生境权重植树、分档渲染。配套 `src/biomes.js` 的 surfaceLayers、`src/tree-placement.js` 的 treePlacement、`src/config.js` 的 VEGETATION、`src/rocks.js` 的 rockSeeds、`src/height.js` 的 streamBank。
- `tools/pack-models.mjs`、`tools/bake-crowns.mjs` 生成 `assets/models/silver-fir.glb` 和 `assets/models/silver-fir-crown.glb`。三向六段交叉片与四层俯视投影分开烘焙。树皮及冷杉覆盖率见 `src/tree-assets.js` 的 treeMaterial、coverage。
- `src/brush-contact.js` 的 brushContact 在 `src/tree-assets.js` 与 `src/woodland-material.js` 中复用 `src/streaming.js` 传入的麦田轨迹。
- 根 `index.html` 和世界入口、模块查询串更新。仅版本变化的模块包括 `src/ground-material.js`、`src/model-loader.js`、`src/terrain.js`、`src/wheat-material.js`、`src/wheat.js`。
- `travel-test.mjs`、`smoke-test.mjs` 增加回归验证。`README.md`、`assets/SOURCES.md` 与根 `PROGRESS.md` 已更新。

## 3. 已运行验证与真实结果

- `node --check` 逐文件验证 34 个 JS/MJS 通过。`node world_2km/travel-test.mjs` 与 `npm run smoke` 通过。400 个区块、819,200 个碰撞三角面和原麦田预算均通过。岩块 289 个，较原先 8,480 个减少约 96.6%。
- `node /tmp/check-travel.mjs` 和 `python3 /tmp/world-link.py` 在本次环境离线编译链接 90 组程序通过。临时工具不随仓库发布。最初旅人法线阶段出现 `error: 'joint' undeclared`，已把矩阵声明移至 main 开头并复测通过。当前无已知测试失败。
- 按要求跳过 headless 截图，未实测真机画面与设备帧率。

## 4. 未完成事项与下一步第一条指令

1. `git status --short --branch && git log -1 --oneline` 核对 20261228-12 对应 main 提交，勿重复改造麦田或回滚冷杉。
2. 如具备真机，运行 `npm run dev` 后在 iPad Safari 横屏检查摇杆、右滑与第三指切换、树后镜头回缩、低枝侧分和阴影。入门电脑用 `?quality=low`。
3. 记录帧率与在屏网格。重点看冷杉林 (453, 904)、盘山路 (636, 81) 和麦田 (−315, 370)。有实测证据再调整预算。

## 5. 关键约束与已排雷结论

- 旧 hiker 文件为 HTML，禁止当作 GLB 加载。使用本地单网格和 13 个关节。无专用白桦扫描件，保留原黑杨纹理和独立法线，粗糙度按亮度估算。
- 不混季，不恢复冷杉弧顶壳、横纹噪点、随机碎石、旧稻穗、竹林或果林。不新增未经确认的道具及地标。不读取或输出环境变量、凭据或密钥。
- 本地通过离线验证不等于达到真机帧率。完整模型延长视距会增加高档三角面。
