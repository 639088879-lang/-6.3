# 《青野 · 漫游》线上构建资产审计

## 审计范围

- 目标地址为 `https://qingye-wander-110966530141.us-west1.run.app/`
- 工作目录为 `staging_inspect/`
- 已保存入口 HTML、2 个 JavaScript bundle、1 个 CSS bundle、11 个 GLB 引用以及 16 个贴图引用
- 共纳入体积统计 31 个线上资源，`asset_urls.txt` 保存从 bundle 中提取出的 27 个资源路径
- 诊断脚本为 `staging_inspect/audit_assets.mjs`
- 脚本结果为 `staging_inspect/audit_summary.json`
- 体积中的 Gzip 数值由 Node.js `zlib.gzipSync` 以 level 9 计算，用于统一比较，不代表服务器协商后的精确传输字节数
- 本阶段没有读取或打印系统环境变量、凭证或其他敏感信息

沙箱内首次访问域名时 DNS 解析失败。之后只对用户给出的公开地址执行了受控网络下载。所有文件均落在工作区内。

## 结论摘要

1. 首屏瓶颈主要在模型和贴图的并发首载，不在 JavaScript。已抓取资源原始体积为 39.26 MiB，排除未实际使用的错误 `hiker-opt.glb` 后仍约为 39.26 MiB。GLB 与 JPG、PNG 响应没有 `Content-Encoding`，按响应头判断实际首载约 38.70 MiB。JavaScript、CSS 与 HTML 的合计原始体积只有 0.76 MiB，服务器对它们启用了 Gzip。
2. 地形构造函数会立即请求 14 个独立地形贴图，合计 16.57 MiB。树木加载器会为 4 个树种同时请求 LOD0 与 LOD1，共 8 个 GLB，合计 19.55 MiB。稻穗加载器通过 `Promise.all` 同时请求 LOD0、LOD1、LOD2 billboard 与叶片贴图，合计 2.38 MiB。
3. 入口是 Vite 风格的少量 bundle。入口 HTML 只挂载 `index-Go41YosC.js`，并预加载 `three-DXfBzlfD.js`。没有发现真实 Source Map，也没有发现未打包的模块目录。建议后续基于已确认的核心资产搭建干净的 Vite + Three.js 模块化工程，保留必要的视觉和交互行为，不把当前压缩 bundle 当作长期维护源码。
4. 稻穗 LOD0 的 GLB 不是约 8,000 个顶点，而是 16,066 个顶点、7,999 个三角面。它是单材质、双面渲染，内嵌 1024×1024 JPEG，未使用 Draco 或 Meshopt。LOD1 为 2,862 个顶点、1,097 个三角面，仍复用 1024×1024 JPEG。
5. 当前稻田实例化逻辑会在约 0.82 米的英雄区域网格与约 1.16 米的普通区域网格上生成稻丛，每个稻丛再生成 10 至 17 个稻穗实例。质量模式下 iPad 会自动选择 `quality` 预设，包含 1.5 的像素比上限、抗锯齿、两级阴影级联、10 步体积云、泛光与后处理。近景稻穗的 GPU 顶点处理和填充率压力因此会叠加，和实测约 32 FPS 的现象一致。

## 资源体积统计

### 分类汇总

| 分类 | 数量 | 原始字节 | 原始体积 | Gzip 字节 | Gzip 体积 |
|---|---:|---:|---:|---:|---:|
| HTML | 1 | 1,103 | 0.001 MiB | 551 | 0.001 MiB |
| JavaScript | 2 | 790,074 | 0.75 MiB | 211,184 | 0.20 MiB |
| CSS | 1 | 7,453 | 0.007 MiB | 2,220 | 0.002 MiB |
| GLB | 11 | 22,875,335 | 21.81 MiB | 16,799,561 | 16.02 MiB |
| JPG、PNG 等贴图 | 16 | 17,492,994 | 16.68 MiB | 17,463,425 | 16.65 MiB |
| 合计 | 31 | 41,166,959 | 39.26 MiB | 34,476,941 | 32.88 MiB |

### 原始大小与 Gzip 排名

| 原始排名 | Gzip 排名 | 资源 | 原始字节 | Gzip 字节 | Gzip/原始 |
|---:|---:|---|---:|---:|---:|
| 1 | 4 | `assets/cc0/models/trees/island_tree_02_lod0.glb` | 4,871,472 | 2,929,445 | 0.6013 |
| 2 | 5 | `assets/cc0/models/trees/island_tree_03_lod0.glb` | 4,622,284 | 2,771,565 | 0.5996 |
| 3 | 1 | `assets/cc0/textures/stone_steps/nor_gl.jpg` | 3,947,495 | 3,941,862 | 0.9986 |
| 4 | 2 | `assets/cc0/textures/stone_steps/diff.jpg` | 3,569,941 | 3,555,789 | 0.9960 |
| 5 | 3 | `assets/cc0/textures/stone_steps/arm.jpg` | 3,354,292 | 3,348,811 | 0.9984 |
| 6 | 6 | `assets/cc0/models/trees/island_tree_02_lod1.glb` | 2,686,884 | 2,112,597 | 0.7863 |
| 7 | 7 | `assets/cc0/models/trees/island_tree_03_lod1.glb` | 2,430,112 | 1,955,084 | 0.8045 |
| 8 | 8 | `assets/cc0/textures/road_2k/nor_gl.jpg` | 1,926,367 | 1,926,546 | 1.0001 |
| 9 | 10 | `assets/cc0/models/trees/fir_tree_a_lod0.glb` | 1,778,792 | 1,331,702 | 0.7487 |
| 10 | 9 | `assets/cc0/textures/road_2k/diff.jpg` | 1,555,807 | 1,555,256 | 0.9996 |
| 11 | 12 | `assets/cc0/models/trees/fir_tree_a_lod1.glb` | 1,444,788 | 1,231,769 | 0.8526 |
| 12 | 13 | `assets/cc0/models/trees/fir_tree_b_lod0.glb` | 1,427,348 | 1,188,369 | 0.8326 |
| 13 | 11 | `assets/cc0/rice_scan/rice_lod0.glb` | 1,418,580 | 1,241,688 | 0.8753 |
| 14 | 14 | `assets/cc0/models/trees/fir_tree_b_lod1.glb` | 1,239,344 | 1,131,223 | 0.9128 |
| 15 | 15 | `assets/cc0/rice_scan/rice_lod1.glb` | 954,628 | 905,568 | 0.9486 |
| 16 | 16 | `assets/cc0/textures/road_2k/arm.jpg` | 778,081 | 774,622 | 0.9956 |
| 17 | 25 | `assets/three-DXfBzlfD.js` | 534,903 | 134,339 | 0.2511 |
| 18 | 17 | `assets/cc0/textures/grass/nor_gl.jpg` | 449,558 | 449,551 | 1.0000 |
| 19 | 18 | `assets/cc0/textures/ruts/nor_gl.jpg` | 367,174 | 367,259 | 1.0002 |
| 20 | 19 | `assets/cc0/textures/grass/diff.jpg` | 341,762 | 341,760 | 1.0000 |
| 21 | 20 | `assets/cc0/textures/mountain_rock/diff.jpg` | 284,798 | 284,850 | 1.0002 |
| 22 | 21 | `assets/cc0/textures/mountain_rock/nor_gl.jpg` | 281,472 | 281,547 | 1.0003 |
| 23 | 27 | `assets/index-Go41YosC.js` | 255,171 | 76,845 | 0.3012 |
| 24 | 22 | `assets/cc0/textures/cliff/diff.jpg` | 227,237 | 227,277 | 1.0002 |
| 25 | 23 | `assets/cc0/textures/dirt_path_acg/diff.jpg` | 144,284 | 144,296 | 1.0001 |
| 26 | 24 | `assets/cc0/textures/dirt_path_acg/nor_gl.jpg` | 142,777 | 142,772 | 1.0000 |
| 27 | 26 | `assets/cc0/rice_scan/rice_lod2_billboard.png` | 108,095 | 107,570 | 0.9951 |
| 28 | 28 | `assets/cc0/rice_scan/rice_leaf_scan_diff.jpg` | 13,854 | 13,657 | 0.9858 |
| 29 | 29 | `assets/index-Bd-cW3ci.css` | 7,453 | 2,220 | 0.2979 |
| 30 | 30 | `index.html` | 1,103 | 551 | 0.4995 |
| 31 | 31 | `assets/cc0/models/hiker-opt.glb` | 1,103 | 551 | 0.4995 |

JPG、PNG 与未压缩 GLB 的 Gzip 比例接近 1，说明继续依赖 HTTP Gzip 对这些资源几乎没有收益。对 HTML、两个 JavaScript bundle、一个 GLB 和一个 JPG 做了响应头抽样核验。HTML 与 JavaScript 开启了 Gzip，JavaScript 为一年 immutable 缓存。抽样的 GLB 与 JPG 没有 `Content-Encoding`，缓存为 60 秒并需要重新验证。PNG 未单独做响应头抽样，因此这里不把它的服务器压缩状态作为确定结论。

## 入口结构与 Source Map

入口 HTML 的结构如下。

- `./assets/index-Go41YosC.js` 以 `type="module"` 加载
- `./assets/three-DXfBzlfD.js` 通过 `modulepreload` 加载
- `./assets/index-Bd-cW3ci.css` 作为样式入口加载
- 没有发现其他模块脚本、动态 import 入口或可直接维护的源码目录

脚本检查结果如下。

| 检查项 | 结果 |
|---|---|
| `staging_inspect/assets/**/*.map` | 0 个 |
| JavaScript、CSS 中的 `sourceMappingURL` | 0 个 |
| 直接探测 3 个常见 `.map` 地址 | 返回 1,103 字节入口 HTML，属于 SPA fallback，不是真实 Source Map |
| JavaScript bundle 数量 | 2 个 |
| CSS bundle 数量 | 1 个 |
| 判断 | 已打包的 Vite 风格产物，适合以核心资产为基础建立干净模块化工程 |

`hiker-opt.glb` 也返回了入口 HTML，文件头为 `<!DOCTYPE html>`，不是有效 GLB。这表明部署中该路径缺失或被 SPA fallback 接管。当前入口传入 `hideAvatar: true`，首屏不会主动加载这个模型，但第三人称功能若启用仍可能触发加载失败。

## GLB 二进制与 glTF JSON 审计

脚本解析了 GLB 头部、JSON chunk、BIN chunk、accessors、primitive mode、材质、内嵌 image bufferView 与压缩扩展。顶点数按每个 primitive 的 POSITION accessor count 汇总，三角面数根据 index accessor 与 primitive mode 计算。

| 文件 | 原始大小 | 顶点 | 三角面 | 材质 | 内嵌贴图分辨率 | Draco | Meshopt | 结果 |
|---|---:|---:|---:|---|---|---|---|---|
| `assets/cc0/models/hiker-opt.glb` | 1,103 | — | — | — | — | — | — | 无效，缺少 glTF magic header |
| `assets/cc0/models/trees/fir_tree_a_lod0.glb` | 1,778,792 | 14,337 | 13,310 | Bark、Leaves | 512×512 JPEG、512×512 JPEG、1024×1024 PNG、512×512 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/fir_tree_a_lod1.glb` | 1,444,788 | 7,657 | 9,970 | Bark、Leaves | 512×512 JPEG、512×512 JPEG、1024×1024 PNG、512×512 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/fir_tree_b_lod0.glb` | 1,427,348 | 7,541 | 6,402 | Bark、Leaves | 512×512 JPEG、512×512 JPEG、1024×1024 PNG、512×512 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/fir_tree_b_lod1.glb` | 1,239,344 | 3,781 | 4,522 | Bark、Leaves | 512×512 JPEG、512×512 JPEG、1024×1024 PNG、512×512 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/island_tree_02_lod0.glb` | 4,871,472 | 65,687 | 72,284 | Bark、BarkBranches、Leaves | 1024×1024 JPEG、1024×1024 JPEG、512×512 JPEG、512×512 JPEG、1024×1024 PNG、1024×1024 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/island_tree_02_lod1.glb` | 2,686,884 | 23,277 | 33,930 | Bark、BarkBranches、Leaves | 1024×1024 JPEG、1024×1024 JPEG、512×512 JPEG、512×512 JPEG、1024×1024 PNG、1024×1024 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/island_tree_03_lod0.glb` | 4,622,284 | 62,704 | 62,279 | Bark、BarkBranches、Leaves | 1024×1024 JPEG、1024×1024 JPEG、512×512 JPEG、512×512 JPEG、1024×1024 PNG、1024×1024 JPEG | 否 | 否 | 正常 |
| `assets/cc0/models/trees/island_tree_03_lod1.glb` | 2,430,112 | 20,145 | 23,690 | Bark、BarkBranches、Leaves | 1024×1024 JPEG、1024×1024 JPEG、512×512 JPEG、512×512 JPEG、1024×1024 PNG、1024×1024 JPEG | 否 | 否 | 正常 |
| `assets/cc0/rice_scan/rice_lod0.glb` | 1,418,580 | 16,066 | 7,999 | QS1596-W20-1-1 | 1024×1024 JPEG | 否 | 否 | 正常 |
| `assets/cc0/rice_scan/rice_lod1.glb` | 954,628 | 2,862 | 1,097 | QS1596-W20-1-1 | 1024×1024 JPEG | 否 | 否 | 正常 |

### 稻穗模型专项判断

- LOD0 的三角面数为 7,999，和线上描述的约 8,000 面一致
- POSITION 顶点数为 16,066，说明模型存在较多按面或按带状结构拆分的顶点，不能把三角面数直接当作顶点数
- LOD0 与 LOD1 都是单材质双面模型，材质名为 `QS1596-W20-1-1`
- 两个 LOD 都内嵌同一张 1024×1024 JPEG，LOD0 文件中这张图约 855 KiB
- 没有 Draco、Meshopt 或其他几何压缩扩展，GLB 主要由未压缩几何与内嵌贴图构成

## 首屏加载链路

从 `index-Go41YosC.js` 的压缩代码中确认了以下流程。

1. `sn` 地形构造函数同步创建 14 个 `TextureLoader` 请求，包含 road、stone steps、dirt path、ruts、grass、mountain rock 与 cliff 贴图。
2. `jn` 稻田字段构造函数立即通过 `Promise.all` 请求 `rice_lod0.glb`、`rice_lod1.glb`、`rice_lod2_billboard.png` 与 `rice_leaf_scan_diff.jpg`。
3. `qn` 树木字段构造函数生成全地图 placement，并为 4 个树种各自通过 `Promise.all` 请求 LOD0 与 LOD1。代码没有把远处树种的 GLB 延迟到相机接近时再请求。
4. 入口将 `hideAvatar: true` 传给玩家控制器，因此正常首屏不会请求 `hiker-opt.glb`。
5. 加载遮罩等待树木 ready、天穹 ready 与稻田 ready。代码同时设置了 5.5 秒的强制隐藏计时器。网络或解析超过这个时间时，遮罩会先消失，场景资源仍可能继续准备。

按代码中的请求集合估算，除了错误的 hiker fallback，首屏会触达几乎全部已抓取 GLB 与贴图，约为 39.26 MiB 原始资源。按已抽样的响应头和资源类型推算，网络首载约为 38.70 MiB，实际数字仍应以完整瀑布流采样为准。这个量级足以解释“正在生成原野与天穹”停留时间长，尤其是在 iPad Safari 的并发解码和 GPU 纹理上传阶段。

## 近景稻穗性能链路

`_buildFoliageAndCollectClumps` 在约 80×80 米的稻田范围内用 0.82 米网格生成英雄区域，再用 1.16 米网格生成普通区域。`_populateScannedPanicleChunks` 对每个 clump 生成 10 至 17 个稻穗实例，其中前 6 个作为 flag leaf 处理。每个分块会创建 3 个 `InstancedMesh`，分别绑定 LOD0、LOD1 和 billboard 几何。

质量模式的近景阈值来自 `_updateLOD`。

| 区域 | LOD0 | LOD1 | LOD2 billboard |
|---|---:|---:|---:|
| 英雄 clump | 0 至 4.0 米 | 4.0 至 9.0 米 | 更远，按 10.5 米及视距规则衰减 |
| 普通 clump | 0 至 2.2 米 | 2.2 至 6.6 米 | 更远，按 13 米及视距规则衰减 |

代码还会把扫描模型转换为自定义 geometry，并在稻穗材质中进行风场、法线和颜色计算。当前 `quality` 预设在 iPad 上由平台检测自动选择，包含抗锯齿、1.5 像素比上限、两级阴影级联、10 步体积云、泛光与后处理。近景稻穗模型本身是 7,999 三角面，实例数量又由密集 clump 网格放大，因而容易在顶点阶段、片元阶段和纹理带宽上同时产生压力。

## 工程方案判断

### 直接反解当前 bundle

当前 bundle 没有 Source Map，变量名已压缩，Three.js 也已经单独打进 vendor bundle。继续反解只能得到高耦合的运行时逻辑，难以建立可测试的资源分层与加载策略。

### 基于资产搭建干净 Vite + Three.js 工程

这个方向更适合后续阶段。建议保留当前已确认的核心资产作为基线，重新建立场景、加载器、LOD、稻田实例化、性能采样和 UI 的模块边界。现有 bundle 可以作为行为对照，不作为长期维护源码。

## 建议的后续技术重点

1. 首屏只加载最小场景集合，地形贴图、远景树种与稻田 billboard 采用分帧或按距离加载。
2. 对 GLB 做 Draco 或 Meshopt 几何压缩，并把 GLB 内嵌贴图拆出，避免 LOD0 与 LOD1 重复携带同一张 1024×1024 图片。
3. 近景稻穗先做 3 丛并排特写验证页，目标为 8 至 10 穗错落、细长带尖谷粒、单穗 2,000 至 3,000 面、里暗外亮 AO，再将验证结果接回稻田实例化系统。
4. 为 iPad Pro 单独设置流畅预设，先限制稻穗实例上限与近景 LOD0 数量，再逐步恢复画质选项。
5. 修复 `hiker-opt.glb` 的部署路径，避免 SPA fallback 返回入口 HTML，并为静态资源设置长期 immutable 缓存与正确的压缩策略。

## 审计限制

- 本阶段使用 Node.js 离线解析文件，没有在真实 iPad Safari 中采集 GPU 时间、draw call、纹理显存或 WebGL 扩展状态
- Gzip 排名是统一的本地压缩比较，服务器对图片和 GLB 没有启用 HTTP 压缩，因此不能把全部 Gzip 字节当作实际网络传输量
- 资源是否已在用户浏览器缓存中未知，首访与重复访问的网络量会不同
- `hiker-opt.glb` 和三个 `.map` 探测路径被 SPA fallback 接管，报告按无效资产处理，没有把入口 HTML 当作模型或 Source Map

