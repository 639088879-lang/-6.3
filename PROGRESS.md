# 阶段进度

## 当前阶段

### 1. 资产与加载瓶颈诊断

状态为已完成。

- [x] 检查工作区目录和 Git 状态
- [x] 创建 `staging_inspect/`
- [x] 抓取线上入口 HTML
- [x] 解析并下载 JavaScript、CSS、GLB 与核心贴图
- [x] 编写并运行 `staging_inspect/audit_assets.mjs`
- [x] 统计原始体积与本地 Gzip 体积排行
- [x] 核验 Source Map、modulepreload 和 bundle 结构
- [x] 解析 GLB JSON chunk、顶点数、三角面数、材质、内嵌贴图分辨率及 Draco、Meshopt 状态
- [x] 记录异常资源 `hiker-opt.glb`，该路径返回入口 HTML 而非有效 GLB
- [x] 生成完整报告 `AUDIT_REPORT.md`

关键检查点如下。

- 首屏资源按当前代码路径估算约 39.26 MiB 原始体积
- 地形贴图合计约 16.57 MiB
- 8 个树木 LOD GLB 合计约 19.55 MiB
- 稻穗相关资源合计约 2.38 MiB
- 稻穗 LOD0 为 16,066 顶点、7,999 三角面、1024×1024 JPEG、无 Draco、无 Meshopt
- 没有发现真实 Source Map

## 后续里程碑

### 2. 搭建本地 Vite 热更新预览环境

状态为待确认技术方案。

- 创建模块化入口与 Three.js 场景生命周期
- 接入已审计的模型和贴图目录
- 保留线上相机、移动端输入和基础 HUD 作为行为对照
- 增加资源加载时间线与 WebGL renderer.info 采样

### 3. 重做 3 丛并排稻穗特写验证页

状态为待确认技术方案。

- 8 至 10 穗错落布局
- 细长带尖谷粒外形
- 单穗控制在 2,000 至 3,000 面
- 里暗外亮 AO 与近景材质验证
- 在 iPad Pro Safari 上记录 60 FPS、GPU 时间、draw call 与显存趋势

### 4. GLB 压缩与首屏分帧加载优化

状态为待确认技术方案。

- 评估 Draco 与 Meshopt 的兼容性和解码成本
- 拆分 LOD 共享贴图，避免每个 GLB 重复内嵌同一张图片
- 把地形贴图、远景树种和稻田远景实例放入分帧或按距离加载队列
- 为 iPad Pro 与入门级桌面端设置独立质量预算
- 用首屏时间、首帧可交互时间与持续 FPS 作为验收指标

## 本阶段交付文件

- `AUDIT_REPORT.md`
- `PROGRESS.md`
- `staging_inspect/audit_assets.mjs`
- `staging_inspect/audit_summary.json`
- `staging_inspect/index.html`
- `staging_inspect/assets/`

