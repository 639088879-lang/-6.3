# 青野·漫游 2 km 交接 · 20261228-15

## 1. 当前总目标与验收标准

保持北峰林山、52 米单股直瀑、75 米内嵌天然岩洞、10～14 米浅溪、无栏青石桥、250～350 米山谷湖、双视角和齐胸麦田，通过网格、通行和渲染回归并推送 main，设备目标为 iPad Pro 2025 横屏 Safari 60 fps 和入门电脑低档至少 30 fps。

## 2. 已完成改动清单

接手时本地 main、origin/main 及远端 main 均为 `ce1e93d`，旧版 `20261228-14` 的基线测试通过。此前的山体、水系和植被改动见根目录 `PROGRESS.md`。本轮更新 `index.html`、`PROGRESS.md`、`HANDOFF.md`，以下路径相对 `world_2km/`。

- `src/karst.js` 的 rimDivisions、rim、interior、escarpment 与 `src/terrain.js` 的 TerrainChunk.update 统一地表切口、崖脚、洞口、三处天窗的分段、坐标精度和三角形绕序。
- `src/water-contact.js` 的 blocked、waterLanding 保护角色与相机的完整半径，并按飞行高度选取真实落点。修复贴侧壁抬升和关闭飞行卡在已删坡面的问题。`src/watershed.js` 的 reflectorHeight 分开瀑顶和深潭镜面。
- 新增 `src/inspection.js` 的 inspectionStart、FrameMeter，`src/main.js` 仅在指定测试地址开启八个起点及帧率读数。入口在 `README.md` 的「真机复核」一节，常规出生点、操作和界面不变。
- `water-test.mjs` 的 verifyKarst、落地、近裁剪面、镜面和计时回归，`smoke-test.mjs` 的 verifySurface，新增 `water-browser-test.mjs` 的双视角步行、跳跃与八机位 WebGL 回归。
- `index.html` 和模块查询串更新为 `20261228-15`。只更新版本参数的文件位于 `src/`，包括 bank-life.js、biomes.js、brush-contact.js、controls.js、follow-camera.js、ground-material.js、height.js、hydrology.js、model-loader.js、riparian-mesh.js、river-landmarks.js、rocks.js、streaming.js、traveler.js、tree-assets.js、tree-placement.js、water-surface.js、waterfall.js、wheat-material.js、wheat.js、woodland-material.js、woodland.js。

## 3. 已运行验证与真实结果

- `find world_2km -type f \( -name '*.js' -o -name '*.mjs' \) -print0 | xargs -0 -n1 node --check` 共 48 个脚本通过。`git diff --check` 通过。临时工具 `node /tmp/check-water.mjs` 和 `python3 /tmp/world-link.py` 编译链接 105 组程序通过，工具未提交。
- `npm run smoke` 通过。新增验证在旧网格上首先报 `unmatched edges at cliff, passage or skylights`，`1104 !== 0`。修复后 293,860 条洞区内部边全部反向配对，8,030 个相机近裁剪面角点、78 次崖口上方落地、6,677 个水路网格采样通过。400 区块、819,200 个基础碰撞面通过。溪宽 10.5～13.4 米，湖径 24 条合格，桥面最大纵坡 7.56%，麦田分区 9.91%。
- 运行过 `npm run dev`。桌面 WebKit 低档 `node world_2km/water-browser-test.mjs --webkit --low`、Chromium 高档 `node world_2km/water-browser-test.mjs` 均通过。每档双视角沿洞道行进，各两次跳跃落地，八处固定机位 WebGL 渲染和镜面状态通过，无截图。当前自动化验证无已知失败。
- 尚无实体平板、入门电脑的帧率及画质结论。浏览器脚本手动调度，不能用于性能验收。冷杉林机位低档约 145 万面、高档约 287 万面，均为主画面统计。

## 4. 未完成事项与下一步第一条指令

1. `git status --short --branch && git log -1 --format='%h %s'` 核对 main 和 `20261228-15`。有目标设备后查看 `world_2km/README.md` 的「真机复核」。电脑可运行 `npm run dev`，平板须使用设备可达的部署地址。
2. 从 `world_2km/?test=waterfall&quality=high` 开始，在 (390, 498) 向东穿水帘并朝 Z 增大方向走至地下潭边。环绕外崖观察接缝，复核天窗、双视角贴墙跳跃、麦田、桥和码头的实机观感。另测 forest、pier、crest，分别记录设备、档位、镜面状态、静止和移动的平均 FPS、P95。入门电脑指定 `quality=low`。
3. 第四阶段自行车接入后再验证盘山路实际骑行时间和上桥手感。当前 2,176 米除以 13 米每秒约为 167 秒，仅为估算。

## 5. 关键约束与已排雷结论

- X 正向为东，Z 正向为北。保留真实开口和地表下的洞道。碰撞必须传脚底高程，不能直接将完整高度场当作洞内或已挖空区域的地面。天窗与洞壁依赖同一细分格，修改需重跑配对测试。
- 保留麦田与旅人主体及单季色调，不恢复独立洞壳、砖拱门、假芦苇、低模怪花或旧稻穗，不添加道具。镜面仍使用邻近水平面，无法准确表示所有倾斜河段。
- 不读取或输出环境变量、凭据或密钥。跳过 headless 截图。沙箱限制本机监听和浏览器进程时，使用经批准的本机执行权限。自动化结果和真机验收分开记录。
