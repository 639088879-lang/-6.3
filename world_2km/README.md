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
- 离开范围后的 chunk 几何体释放，以及可接入 GLB/KTX2 的本地资产引用释放接口
- 两片谷地麦田、野花草甸、竹林、落叶阔叶林、山脚果树林和两棵孤立百年树
- 山顶小屋出生点平地、暖黄夜灯、干泥主路和临空盘山路
- 山泉、瀑布崖壁、深洞、浅溪、青石拱桥和湖盆坑位
- 秋季与冬季材质、植被状态接口

## 植被资产

运行时直接加载 `assets/` 下的 WebP 图集。林木使用弯曲的分叉枝干、带透明通道的枝叶和远景轮廓实例。颜色、法线与粗糙度贴图共用图集坐标。水面仍为后续阶段预留。

需要重新烘焙时，在安装 Pillow 和 NumPy 的 Python 环境中先运行 `tools/bake_wheat.py`，再运行 `tools/bake_woodland.py`。后者使用仓库内的 CC0 Poly Haven 树木 `staging_inspect/assets/cc0/models/trees/island_tree_02_lod0.glb` 的树皮、法线与叶片，以及本项目的麦穗贴图。竹节、秋果、野花和枝簇排列由烘焙脚本生成。

## 操作和开发调试

- 左摇杆移动，右侧滑动看向，向上滑抬头。键鼠可使用 WASD、方向键和鼠标拖动。空格跳跃，Shift 加速，O 切换俯瞰，R 回出生点。
- 右上角「创造模式」默认关闭。「速度」循环切换 1×、3×、8×、20×，同时影响步行、飞行和升降。飞行时按住右侧「上升」「下降」，或使用空格上升、C 或 Shift 下降。关闭创造模式会回到当前水平位置的地面。
- 将 `src/config.js` 的 `SHOW_DEV_CONTROLS` 改为 `false` 即可隐藏调试按钮。发布时同步更新 HTML 和已修改模块的版本参数。

## 验证

`npm run smoke` 无需浏览器，会核对三角形绕序、边界配对、法线、LOD 切换和资源释放。浏览器回归使用 Playwright 开发依赖。

```bash
npm ci
npx playwright install chromium
npm run test:browser
```

浏览器测试自动启动本地临时端口，用 DPR 2 的 Chromium 触屏模拟检查移动、相机、飞行、倍速和布局，并把出生点、远山截图写入仓库的 `screenshots/`。SwiftShader 软件渲染可能需要数分钟。
