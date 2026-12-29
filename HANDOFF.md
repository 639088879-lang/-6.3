# 青野·漫游 2 km 交接 · 20261228-16

## 1. 当前总目标与验收标准

完成缓坡山体、27 米瀑布与内嵌洞道、自然湖岸、第三人称首帧可见和四项设置，保留写实麦田与现有水面着色器，通过自动回归并同步到 origin/main，设备性能目标为 iPad Pro 2025 横屏 Safari 60 fps 和入门电脑低档至少 30 fps。

## 2. 已完成改动清单

本版基于 `60c4eca`。接手时工作区已有未提交的实现，已逐项复核、修正并更新验证。根目录 `index.html`、`world_2km/index.html` 和模块查询串统一为 `20261228-16`。`PROGRESS.md` 顶部记录本轮结果。以下路径相对 `world_2km/`。

- `src/height.js` 的 terrainNode、gradeGrid、sampleTerrainHeight、surfaceHeight 展宽山脚、限制高度梯度并区分基础地形与上游岩台。`src/streaming.js` 的 ChunkScheduler.update 将细粗网格步长比限制在 1:4。`src/terrain.js` 和 `src/ground-material.js` 保持开孔与接缝、补入陡坡面法线和三平面裸岩覆盖。`src/biomes.js` 重新匹配林区与裸岩分布。
- `src/hydrology.js`、`src/karst.js`、`src/rocks.js`、`src/river-landmarks.js`、`src/riparian-mesh.js`、`src/waterfall.js` 共用瀑顶与岩层边界。rockShelf、escarpment、outcrops 承托上游、缝合洞口和三处天窗、合批堆叠 21 块现有岩石。收窄瀑顶位移以免岩面越过河床边界。
- `src/water-contact.js`、`src/water-surface.js`、`src/watershed.js`、`src/bank-life.js`、`src/woodland.js`、`src/inspection.js` 使用分层落脚、水深与镜头碰撞，移除木码头几何、材质分支、专用岸坡和碰撞，保留青石桥和自然湖岸。北岸测试入口改为 `?test=shore`。
- `src/main.js`、`src/controls.js`、`src/follow-camera.js`、`src/traveler.js` 修正切换、兼容点击、首帧取景、仰视、斜坡抖动与飞行显隐。FollowCamera.update 先求安全角度再做阻尼，cameraFloor 按镜头高度处理岩台上空。
- `index.html`、`styles.css`、新增 `src/settings.js`、`src/config.js`、`src/wheat.js` 和 `src/main.js` 实现画质、帧率上限及读数、视角、灵敏度和 localStorage 持久化。未手选时保留自动分档，手选后固定。根入口无参数启动，带参数测试直接打开 `world_2km/`。
- `src/brush-contact.js`、`src/model-loader.js`、`src/tree-assets.js`、`src/tree-placement.js`、`src/wheat-material.js`、`src/woodland-material.js` 同步依赖版本。`README.md`、`assets/SOURCES.md`、`smoke-test.mjs`、`travel-test.mjs`、`water-test.mjs`、`water-browser-test.mjs` 已同步文档与测试。

## 3. 已运行验证与真实结果

- `find world_2km -type f \( -name '*.js' -o -name '*.mjs' \) -print0 | xargs -0 -n1 node --check` 和 `git diff --check` 通过。共 49 个 JS/MJS。水面着色器自 ripples 起与基线逐字节一致。
- `npm run smoke` 通过。出生点 220 米，东北主峰约 248.1 米。819,200 个基础三角面实测最大 46.13°，三组渲染布局实测最大 46.47°。岩台 2,872 面最大 45.12°，洞区 231,712 条内部边配对，8,016 个近裁剪角点、6,677 个河道采样、75 米洞道双向通行、桥面与自然岸滩均通过。麦穗高 1.15～1.35 米，临溪田边距水 2.3～3.2 米。
- 接手初版的 `node world_2km/water-browser-test.mjs` 在 Chromium 高档通过。补充修复后，`node world_2km/water-browser-test.mjs --webkit --low` 和 `node world_2km/water-browser-test.mjs --webkit` 均通过。首帧地面脚底 220 米、飞行脚底 272 米，主相机各一次实际绘制，遮挡查询通过，顶点无裁切。验证三入口同步、设置持久化、镜头越过岩台与天窗、两种视角各两次跳跃、八机位渲染与反射。未发现未解决的自动回归失败。

## 4. 未完成事项与下一步第一条指令

1. 代码与无截图自动回归已完成。接手先运行 `git status --short --branch && git log -1 --oneline` 确认当前版本，避免按旧需求重复开发。
2. 有实体设备后按 `world_2km/README.md` 的「真机复核」打开瀑顶、洞口、湖岸和密林等机位，记录画质、镜面、平均 FPS 和 P95，检查旅人背影、岩层过渡、转向及洞内外通行。性能测试选 60 fps 或不限，避免 30 fps 上限干扰。
3. 仅在真机复核得到可复现问题后针对性调整。当前桌面浏览器使用手动帧调度，无法验证设备帧率和最终外观。

## 5. 关键约束与已排雷结论

- 保持纯写实 PBR、现有水面着色器、平地麦田与相邻浅溪。未获新要求前不新增地标、替代码头、季节或时间 UI。按要求跳过截图，不运行会截图的 test:browser、test:field、visual-check.mjs。
- X 正向为东，Z 正向为北。基础高度场限制坡度，独立岩台在洞道上方。通行和相机检查要区分脚底、镜头与岩台高度，保留洞口及天窗真实开孔。不能用强制 visible 绕过取景或防穿模。
- 本地监听在沙箱内曾报 `listen EPERM: operation not permitted 127.0.0.1`，按客户端授权在沙箱外运行后通过。保护凭据和个人资料，不输出环境变量或远程地址。
