# 青野·漫游 2×2km 基础世界

本地预览使用仓库内的 Three.js bundle 和零依赖 HTTP server。

```bash
npm run dev
```

打开 `http://127.0.0.1:4173/world_2km/`。

俯瞰完整 20×20 区块布局可以打开以下地址。

```text
http://127.0.0.1:4173/world_2km/?test=overview
```

当前骨架包含以下内容。

- 2,000m × 2,000m 高度场，20×20 个 100m chunk
- LOD0～LOD3 地形网格和按相机距离调度
- 按区块释放实例，跨区共享 GLB 几何体和 PBR 贴图
- 两片谷地麦田、野花草甸、竹林、落叶阔叶林、山脚果树林和两棵孤立百年树
- 山顶小屋出生点平地、暖黄夜灯、干泥主路和临空盘山路
- 山泉、瀑布崖壁、深洞、浅溪、青石拱桥和湖盆坑位
- 春夏秋冬叶色、地表与积雪切换接口

## 植被资产

模型、作者、许可与改动见[运行资产清单](assets/SOURCES.md)。本地 Draco 解码器直接读取六套 GLB。黑杨和洋紫荆混植于阔叶林，红橡落叶在秋季林下贴坡铺设。酸橙保留原果实分件，金竹使用竹节扫描网格。两棵原有百年树继续使用蓝花楹。黑杨、洋紫荆与酸橙中景保留真实枝干和叶片，远景使用从同一树种近景网格烘焙的 38 面树冠代理，按需单独加载。

西侧两片谷地种植约 39.7 公顷小麦。四个距离段共用 Wheat 原作三级网格与内嵌颜色、法线和粗糙度，站立眼高 1.62 m，静止穗尖 1.15～1.35 m。近处沿行走方向分开，离开后回弹。交叠带中心为 18、48、110、218 m。最外层复用四面交叉麦簇，逐渐融入地表麦浪，264 m 后由地表连续表现穗色、起伏和霜雪。

光照使用散射天空、ACES、高度雾和 PCF 软阴影。高档采用三级阴影，中档两级，低档和俯瞰关闭动态阴影。场景使用已提交的运行资产。预览与测试均无须重打包模型。

## 操作和开发调试

- 左摇杆移动，右侧滑动看向，向上滑抬头。键鼠可使用 WASD、方向键和鼠标拖动。空格跳跃，Shift 加速，O 切换俯瞰，R 回出生点。
- 右上角「创造模式」默认关闭。「速度」循环切换 1×、3×、8×、20×，同时影响步行、飞行和升降。飞行时按住右侧「上升」「下降」，或使用空格上升、C 或 Shift 下降。关闭创造模式会回到当前水平位置的地面。
- 键盘 1、2、3、4 分别切换秋、冬、春、夏。步行和跑步会贴树干滑动，创造模式飞行可穿越，退出时先推出树干再落地。
- 将 `src/config.js` 的 `SHOW_DEV_CONTROLS` 改为 `false` 即可隐藏调试按钮。发布时同步更新 HTML 和已修改模块的版本参数。

## 验证

首次运行测试前用 `npm ci` 安装开发依赖。`npm run smoke` 无需浏览器，会核对分区占比与连通性、种植避让、GLB 分件及树干截面、扫掠碰撞、地形接缝、细节切换和资源释放。复核 [PROGRESS.md](../PROGRESS.md) 中的 2 m 网格占比可运行以下命令。

```bash
node --input-type=module -e "import { coverageSummary } from './world_2km/src/biomes.js'; console.table(coverageSummary(2))"
```

浏览器回归使用 Playwright 开发依赖。

```bash
npm ci
npx playwright install chromium
npm run test:browser
npm run test:field
node world_2km/visual-check.mjs screenshots forest orchard bamboo elder wheat ears overview
node world_2km/visual-check.mjs /tmp/lighting --low dusk moon winter spring summer
```

浏览器测试自动启动本地临时端口，用 DPR 2 的 Chromium 触屏模拟检查移动、相机、飞行、倍速和布局，并把出生点、远山截图写入仓库的 `screenshots/`。SwiftShader 软件渲染可能需要数分钟。

固定机位脚本会等待 GLB、PBR 纹理和区块队列就绪，检查场景错误、网格分件、实例材质和退出后的缓存。销毁世界、天空及阴影后检查 Three.js 记录的几何体与纹理计数。日落与月光仅用于检查材质受光，运行时未加入昼夜循环。
