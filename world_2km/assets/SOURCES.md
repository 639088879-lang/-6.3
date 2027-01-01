# 青野 4 km 运行资产与许可

模型以米为单位，Y 轴向上。每个 GLB 的场景依次为 LOD0 到最远一级。表中三角面数按一次实例、全部分件统计。贴图预算按 RGBA8 与完整 mipmap 估算，未计入顶点、索引、解码临时内存和阴影缓冲。

| 原作及链接 | 文件 | 各级三角面 | 贴图约 MiB |
|---|---|---:|---:|
| [Realistic HD Black poplar (89/105)](https://sketchfab.com/3d-models/realistic-hd-black-poplar-89105-7db61f3887a64911b74a8e2d6c953e5f) | `models/black-poplar.glb` | 207341 / 22036 / 3537 / 716 | 36 |
| [Realistic HD Hong Kong orchid tree (8/40)](https://sketchfab.com/3d-models/realistic-hd-hong-kong-orchid-tree-840-dd7ce9b6dc114e4eb70a3894a899368f) | `models/hong-kong-orchid-tree.glb` | 103706 / 15592 / 2075 / 349 | 27 |
| [Realistic HD Red oak leaf litter (4/36)](https://sketchfab.com/3d-models/realistic-hd-red-oak-leaf-litter-436-f1b185c956b64934bdf1ab422d4ff374) | `models/red-oak-leaf-litter.glb` | 1984 / 964 / 384 | 19 |
| [Wheat](https://sketchfab.com/3d-models/wheat-1e4643b88a1f4683a9765287ff2871cb) | `models/wheat.glb` | 8 / 6 / 4 | 16 |
| 仓库 CC0 冷杉 A | `models/silver-fir.glb` | 13310 / 2278 / 622 | 9.33 |

- 前三套模型的作者为 [PlantCatalog](https://sketchfab.com/PlantCatalog)，Wheat 的作者为 [ljungman](https://sketchfab.com/ljungman)。这四套采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。转换包括烘焙节点变换、整理材质、树叶图集及独立法线 UV、按分件简化、WebP 和 Draco 压缩。小麦保留原作交叉麦簇和透明遮罩，调整单位与原点，按原始面的子集分三级。运行时另施加季节调色、风和接触形变。
- 冷杉使用仓库 `staging_inspect/assets/cc0/models/trees/fir_tree_a_lod{0,1}.glb`。运行 `node world_2km/tools/pack-models.mjs fir` 可重新生成。加宽中央树干，中景使用原作者第二组针叶枝，远一级保留连通枝簇及简化木质网格。白桦外观沿用黑杨网格及贴图授权，运行时收窄树冠，保留原作树皮独立 UV 和法线，按树皮亮度估算粗糙度，根颈处加深并强化法线。
- 两处既有百年树继续共用 [Poly Haven Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) 的 `grove/elder.glb` 和原有三对颜色、法线图。细节档为 155742 / 21577 面。草甸近景草花使用项目自制 `woodland*.webp`。历史版本的投影和手绘麦穗图集不再加载。

- 田间木板桥复用 [Poly Haven 岛树系列的枝干贴图](grove/SOURCES.md)（CC0）。沿木板和梁的长轴分别展开 `grove/twig.webp` 和 `grove/twig-n.webp`，使用 512 px 色图和法线。路边狗尾巴草与地表共用 Leafy Grass 贴图。

## 树冠

- `models/black-poplar-crown.glb` 和 `models/hong-kong-orchid-tree-crown.glb` 衍生自 PlantCatalog 黑杨和洋紫荆，沿用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。`models/silver-fir-crown.glb` 使用上表冷杉。
- 在仓库根目录运行 `node world_2km/tools/bake-crowns.mjs` 重新生成三套图集。每套取 LOD0 木质、枝和叶的三向侧投影与俯视投影。阔叶侧投影剔除较远处的背面叶簇，保留木质枝干。冷杉侧面只取朝前的枝叶，俯视分四个高度独立投影。春花独立渲染，避免花色烘进全年树冠。颜色图按覆盖率预乘线性反照率后转 sRGB，细节图保存法线和叶片占比，阔叶树为 512 × 512 WebP，冷杉为 1024 × 1024 WebP。每套分别约 2.67 和 10.67 MiB，含 mipmap。
- 第一场景与中景树干合用，第二场景包含完整树形，阔叶树每场景各 38 面。冷杉每场景 44 面，由三向分段交叉面和四层水平枝冠组成。两棵蓝花楹保留其原有层级。

## 旅人

`src/traveler.js` 在本地构建原创 1.72 m 衣着人体网格，3,704 个三角面、13 个关节，顶点色与 PBR 材质共用一次主绘制。深度和颜色使用相同的骨骼矩阵，无需外部模型或贴图。

## 地表

[Poly Haven](https://polyhaven.com/license) 的五套 CC0 材质分别为 [Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Withered Grass](https://polyhaven.com/a/withered_grass)、[Forest Ground 06](https://polyhaven.com/a/forest_ground_06)、[Mossy Rock](https://polyhaven.com/a/mossy_rock) 和 [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path)。`tools/pack-ground.mjs` 核对 2K 来源文件，缩放至 1K 并生成 `ground/` 下的十张 WebP。颜色图使用 sRGB，`-n.webp` 使用线性 OpenGL 法线，透明通道保存粗糙度。

裸岩来自仓库 `staging_inspect/assets/cc0/textures/mountain_rock/` 的漫反射与 OpenGL 法线图。运行 `node world_2km/tools/pack-rock.mjs` 生成 `mountain_rock.webp` 与 `mountain_rock-n.webp`，粗糙度由亮度估算。六套地表纹理约 64 MiB，岩块复用地表的裸岩和苔岩两套贴图。

## 水系

`src/riparian-mesh.js`、`src/river-landmarks.js`、`src/bank-life.js`、`src/waterfall.js`、`src/water-surface.js` 在本地生成洞穴、青石券拱、砾石和水体网格。洞内与悬崖由 `src/karst.js` 构建。运行 `node world_2km/tools/bake-relief.mjs` 从仓库 CC0 mountain_rock 法线贴图经泊松积分恢复相对位移，输出 `assets/karst-relief.js`。该数据给出表面起伏，洞道平面、截面和岩缝位置由地形设计决定。岩壁、青石和河床复用上述裸岩、苔石及泥土地表扫描图。水纹、泡沫和体积光由着色器计算，无新增外部素材。

## 解码与释放

浏览器使用本地 [Draco 1.5.7](../vendor/draco/LICENSE) 解码器，来自 draco3dgltf，JS 包装器增加 ES 模块默认导出。相同模型的材质、几何体和贴图跨区块共享。引用数归零后保留 90 帧，销毁世界时立即释放。原始 ZIP、glTF 和地表输入文件保留在 Git 忽略的 `raw_assets/` 中。
