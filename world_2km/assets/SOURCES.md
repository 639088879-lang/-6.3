# 青野 2 km 运行资产与许可

模型以米为单位，Y 轴向上。每个 GLB 的场景依次为 LOD0 到最远一级。表中三角面数按一次实例、全部分件统计。贴图预算按 RGBA8 与完整 mipmap 估算，未计入顶点、索引、解码临时内存和阴影缓冲。

| 原作及链接 | 文件 | 各级三角面 | 贴图约 MiB |
|---|---|---:|---:|
| [Realistic HD Black poplar (89/105)](https://sketchfab.com/3d-models/realistic-hd-black-poplar-89105-7db61f3887a64911b74a8e2d6c953e5f) | `models/black-poplar.glb` | 207341 / 22036 / 3537 / 716 | 36 |
| [Realistic HD Hong Kong orchid tree (8/40)](https://sketchfab.com/3d-models/realistic-hd-hong-kong-orchid-tree-840-dd7ce9b6dc114e4eb70a3894a899368f) | `models/hong-kong-orchid-tree.glb` | 103706 / 15592 / 2075 / 349 | 27 |
| [Realistic HD Red oak leaf litter (4/36)](https://sketchfab.com/3d-models/realistic-hd-red-oak-leaf-litter-436-f1b185c956b64934bdf1ab422d4ff374) | `models/red-oak-leaf-litter.glb` | 1984 / 964 / 384 | 19 |
| [Realistic HD Sour orange (13/30)](https://sketchfab.com/3d-models/realistic-hd-sour-orange-1330-b43cd4bd95384d6d9bd414e2c8980bb3) | `models/sour-orange.glb` | 126801 / 21556 / 2618 / 470 | 24 |
| [Wheat](https://sketchfab.com/3d-models/wheat-1e4643b88a1f4683a9765287ff2871cb) | `models/wheat.glb` | 8 / 6 / 4 | 16 |
| [CC0 ホテイチク Golden Bamboo, Phyllostachys aurea](https://sketchfab.com/3d-models/cc0-golden-bamboo-phyllostachys-aurea-42f5747a9e1a474ba9922342ab86dc6f) | `models/golden-bamboo.glb` | 16149 / 2779 / 889 / 511 | 21 |

- 前四套模型的作者为 [PlantCatalog](https://sketchfab.com/PlantCatalog)，Wheat 的作者为 [ljungman](https://sketchfab.com/ljungman)。这五套采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。转换包括烘焙节点变换、整理材质、树叶图集及独立法线 UV、按分件简化、WebP 和 Draco 压缩。小麦保留原作交叉麦簇和透明遮罩，调整单位与原点，按原始面的子集分三级。运行时另施加季节调色、风和接触形变。
- 金竹作者为 [ffish.asia / floraZia.com](https://sketchfab.com/ffishAsia-and-floraZia)，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。原件只扫描了一段带侧枝的竹节。已有 GLB 去掉独立比例方块，裁切扫描段，用焊接后的紧凑位置表减面，再恢复每个角点的 UV。每竿沿轴排列 14 段扫描网格，上部保留侧枝。原件只提供颜色图，未附独立竹叶或法线图。
- 两处既有百年树继续共用 [Poly Haven Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) 的 `grove/elder.glb` 和原有三对颜色、法线图。细节档为 155742 / 21577 面。草甸近景草花使用项目自制 `woodland*.webp`。历史版本的投影和手绘麦穗图集不再加载。

## 阔叶树与果树远景

- `models/black-poplar-crown.glb`、`models/hong-kong-orchid-tree-crown.glb` 和 `models/sour-orange-crown.glb` 分别衍生自上表中 PlantCatalog 的黑杨、洋紫荆、酸橙，沿用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。在仓库根目录运行 `node world_2km/tools/bake-crowns.mjs` 可从现有 GLB 重新生成。原模型文件保持不变。
- 每种树取 LOD0 木质、枝、叶及花瓣的三向侧投影和俯视投影。颜色图按覆盖率预乘线性反照率后转 sRGB，细节图保存法线和叶片占比，均为 512 × 512 WebP。光照、季节染色和积雪留给运行时。每种树两个场景共享两张图，含 mipmap 约 2.67 MiB。
- 第一个场景配合实木树干补充中景树冠，第二个场景包含完整树形。每个场景各 38 面，末级单材质实例化。渲染时跳过原黑杨、洋紫荆、酸橙 GLB 中过度简化的末级，竹竿和两棵蓝花楹保留原有层级。

## 地表

[Poly Haven](https://polyhaven.com/license) 的五套 CC0 材质分别为 [Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Withered Grass](https://polyhaven.com/a/withered_grass)、[Forest Ground 06](https://polyhaven.com/a/forest_ground_06)、[Mossy Rock](https://polyhaven.com/a/mossy_rock) 和 [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path)。`tools/pack-ground.mjs` 核对 2K 来源文件，缩放至 1K 并生成 `ground/` 下的十张 WebP。颜色图使用 sRGB，`-n.webp` 使用线性 OpenGL 法线，透明通道保存粗糙度。合计约 53.3 MiB。

## 解码与释放

浏览器使用本地 [Draco 1.5.7](../vendor/draco/LICENSE) 解码器，来自 draco3dgltf，JS 包装器增加 ES 模块默认导出。相同模型的材质、几何体和贴图跨区块共享。引用数归零后保留 90 帧，销毁世界时立即释放。原始 ZIP、glTF 和地表输入文件保留在 Git 忽略的 `raw_assets/` 中。
