# 青野·漫游 2 km 交接 · 20261228-13

## 1. 当前总目标与验收标准

保留现有麦田、双视角和季节光照，完成林下清理与阔叶树冠透光调整，打通山泉、瀑布、深洞、浅溪、青石拱桥与湖岸，要求语法及冒烟测试通过、推送 main，设备目标为 iPad Pro 2025 横屏 Safari 稳定 60 fps、入门电脑低档至少 30 fps。

## 2. 已完成改动清单

从 `9e05201` 续接。根目录更新 `index.html`、`README.md`、`PROGRESS.md`、`HANDOFF.md`。以下均相对 `world_2km/`。

- `src/config.js`、`src/woodland.js` 的 build、`src/tree-assets.js` 的 prepareBroadleaf、coverage、treeMaterial 和 `tools/bake-crowns.mjs` 的 project 去除灌木加载、烘焙和实例，调整阔叶遮罩与亮度。删除 `assets/models/woodland-shrub.glb`，重烘 `assets/models/black-poplar-crown.glb` 与 `assets/models/hong-kong-orchid-tree-crown.glb`。
- `src/hydrology.js` 的 riverAt、waterLevel、basinHeight、bridgeDeck、cavePoint 和 gorgeRocks 提供共用水位、断面与路径。`src/height.js` 的 terrainNode 接入河床，`src/biomes.js` 增加 BRIDGE_ROAD，`src/streaming.js` 的 channelTiles 保留河道细分。`src/terrain.js` 和 `src/ground-material.js` 用 bank 属性混合河床、湿度、洞内遮蔽与岸霜。
- `src/water-contact.js` 的 constrainWalk、floorHeight、ceilingHeight、cameraFloor、waterLanding 处理深水、桥、码头、洞壁及岩石。`src/main.js` 的 move、groundAt、setCameraFromState、toggleCreative 接入接触逻辑。`src/follow-camera.js` 的 safeDistance 额外传递镜头采样高度。
- `src/riparian-mesh.js` 的 Surface 和 `src/river-landmarks.js` 的 landmarks 构建券石、桥面、木栈道、双层裂隙岩洞和岩块。`src/bank-life.js` 的 BankLife 更新水边实例。`src/waterfall.js` 的 cascade 构建六股落水、泡沫飞沫与裂隙体积光。
- `src/water-surface.js` 的 waterSheets、waterMaterial 和 `src/watershed.js` 的 Watershed、mirrorView 处理透射、折射、波纹、环境与平面反射、四季参数和释放。`src/atmosphere.js` 抽出 skyLight 供天空和水面共享。`src/main.js` 的 frame 逐帧按实际质量调度，`src/config.js` 仅高档开启动态反射。
- `index.html`、`styles.css` 更新图例。仅模块查询版本变动的文件有 `src/brush-contact.js`、`src/controls.js`、`src/model-loader.js`、`src/rocks.js`、`src/traveler.js`、`src/tree-placement.js`、`src/wheat-material.js`、`src/wheat.js` 和 `src/woodland-material.js`。更新 `README.md`、`assets/SOURCES.md`，新增 `water-test.mjs` 并接入 `smoke-test.mjs`。

## 3. 已运行验证与真实结果

- `node world_2km/tools/bake-crowns.mjs` 完成。起初洋紫荆侧投影高阈值覆盖率仅 58 格，回调裁剪深度后原下限 60 格通过。冷杉文件与上一版一致。
- `find world_2km -type f \( -name '*.js' -o -name '*.mjs' \) -print0 | xargs -0 -n1 node --check` 的 43 个文件及 `npm run smoke` 通过。水路实网格采样 5,059 点、双视角洞内通行、三处天窗、双向步行过桥、最大坡度 7.56%、涉水与限深、镜面裁剪和资源释放通过。400 个区块和 819,200 个碰撞三角面检查通过。
- 岸线 144 米，低档近岸 296 个麦簇，三档麦田面数 308,984 / 403,110 / 540,122。全图原林地大岩布点 294 处，水系专用岩体另计。
- `node /tmp/check-water.mjs` 和 `python3 /tmp/world-link.py` 在本机离线编译链接 108 组程序通过。中间出现的「mist redeclared」和「vColor undeclared」已通过变量改名和预初始化实例色解决。临时验证工具不随仓库提交。已跳过 headless 截图，无已知失败的代码测试。

## 4. 未完成事项与下一步第一条指令

1. `git status --short --branch && git log -1 --format='%h %s'` 核对本地和远端 main。若此前推送受阻，先检查分支差异再正常推送，勿强推。
2. 有目标设备后运行 `npm run dev`，按 `world_2km/README.md` 的坐标检查潭西岸 (241, 255.6) → 水帘 → 洞底 (208, 190)，田边浅溪 (100, −155)、桥 (−110, −390)、码头 (−520, −346) 和远景阔叶。检查一、三人称镜头、日落、月光、岸霜及档位切换。
3. 分别记录 iPad Safari 横屏和入门电脑低档的帧时间、绘制调用和面数。未取得真机画面或帧率，第四阶段自行车尚未接入。

## 5. 关键约束与已排雷结论

- 麦田沿岸不可整段统一重新挖深，否则 144 米临溪岸线会缩短。保留原麦穗、麦高、交互、第三人称和冷杉，不恢复贴片灌木、旧稻穗、竹林或果林，不增加清单外的道具。不要读取或输出环境变量、密钥、凭据。
- 旧 waterInfo 表示整条植被避让带。实际水位与涉水限制使用 waterLevel 和 waterDepth。瀑布岩台与下方洞道有两层高度，碰撞必须传入脚底高程。西侧转弯不要补入阻塞通道的巨石。
- 高档近水复用一张 512 × 320 镜面贴图，通常每三帧更新，平面按最近水位近似。中低档及俯瞰关闭镜面及屏幕折射。模拟渲染调度、离线着色器编译与几何预算均不能证明真机帧率。
