# 旧版植被资产与许可

以下记录保留用于追溯旧版文件。部分旧版模型和贴图已移除。当前场景的模型、材质及署名见[运行资产清单](../SOURCES.md)。

模型单位为米，Y 轴向上。下表统计三角面，不含实例倍数。近中景从 GLB 的索引、位置、法线和 UV 直接建立共享几何体。每个场景表示一档细节，树干、分枝和树叶分别实例化。竹子分为竿和叶，苹果单独成批。

| 来源与授权 | 运行文件 | 从近到远的三角面 | 用途 |
|---|---|---:|---|
| [Poly Haven Island Tree 01](https://polyhaven.com/a/island_tree_01) | `island1.glb` | 46,334 / 9,803 / 2,120 | 阔叶林和果林 |
| [Poly Haven Island Tree 02](https://polyhaven.com/a/island_tree_02) | 仓库原件 `island_tree_02_lod0.glb` 和 `island2.glb` | 72,284 / 8,707 / 1,525 | 阔叶林和果林 |
| [Poly Haven Island Tree 03](https://polyhaven.com/a/island_tree_03) | 仓库原件 `island_tree_03_lod0.glb` 和 `island3.glb` | 62,279 / 8,709 / 1,495 | 低分叉阔叶树和果树 |
| [Poly Haven Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) | `elder.glb` | 155,742 / 21,577 | 两处百年树 |
| [Nobiax / Yughues, Free Bamboo v1](https://opengameart.org/content/free-bamboo-v1) | `bamboo.glb` | 1,440 / 555 | 每竿一份原始模型，每丛 5～9 竿 |
| [Poly Haven Food Apple 01](https://polyhaven.com/a/food_apple_01) | `apple.glb` | 232 | 秋季近景挂果 |

[Poly Haven 授权](https://polyhaven.com/license)与竹子原包内的 `readme.txt` 均为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。原有两份岛树 GLB 在 `staging_inspect/assets/cc0/models/trees/`。仓库的两种冷杉和旧岛树 LOD1 未接入。项目没有独立苹果树整株扫描件，果树由三种真实树形缩放、换叶色并在分枝顶点挂果得到。

## 转换与纹理

- 岛树 02、03 最近档使用原始 LOD0。其余岛树档位和蓝花楹由对应的 Poly Haven 网格离线减面，保留各分件及 UV，按叶簇连通分量疏减并补偿叶面积。蓝花楹另去重叠面。竹子由原包 `Bamboo 01.obj` 按原面与 UV 转为 GLB，调整到约 10.6 m 高。苹果来自原始 glTF 减面。提交的是运行用 GLB，未附数百 MB 的离线源模型。
- 颜色纹理是 sRGB，`-n.webp` 是线性法线。树皮按树种独立，岛树共享 `twig`、`leaf`。蓝花楹使用自身树干、枝条、叶片三套贴图。竹子使用原包的漫反射和法线，保留节环及叶缘遮罩。苹果贴图为 256 px，竹子及枝条为 512 px，其余树木贴图为 1,024 px。
- 林下地表取自 Poly Haven 的 [Forest Ground 06](https://polyhaven.com/a/forest_ground_06)、[Forest Leaves 03](https://polyhaven.com/a/forest_leaves_03)、[Leaf Scattered Gravel](https://polyhaven.com/a/leaf_scattered_gravel)、[Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Mossy Rock](https://polyhaven.com/a/mossy_rock)。1K 法线的透明通道存粗糙度，雪季切换林下落叶对，四组同时使用。
- `skyline.webp` 是 2,048 × 2,048 的远景图集。前 14 格由本目录及仓库原有 GLB 正交投影产生，最后两格为项目自制草甸及小麦。重新烘焙可运行 `python world_2km/tools/bake_woodland.py`，需要 Pillow、NumPy、Node 和已有的 `wheat.webp`。脚本通过 `project-grove.mjs` 读取已打包的模型，无须下载源文件。
- 按 RGBA8 含 mipmap 计算，1K 贴图每张约 5.33 MiB，远景图集约 21.33 MiB，四对林下贴图约 42.67 MiB。WebP 大小仅代表下载量。模型和贴图由跨区引用计数管理，最后一个批次离开后保留 90 帧以免边缘抖动，销毁世界时立即释放。实际硬件占用仍须用设备工具测量。
