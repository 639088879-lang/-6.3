# 青野·漫游

[已发布的预览](https://639088879-lang.github.io/-6.3/world_2km/) · [操作与测试机位](world_2km/README.md) · [开发交接](HANDOFF.md) · [验证记录](PROGRESS.md)

从西北山脊出发，可以顺着盘山路看谷地，也可以穿过野花草甸和成熟麦田，沿溪走到青石桥和湖岸。东侧山泉和洞口瀑布汇入同一座水潭。从浅滩穿过水帘，能沿 75 米长的洞道走到地下潭。

网页使用夏末配色。4 × 4 公里的地图分成 1,600 个 100 米区块，草甸约占 38.4%。保留原有预览路径 `world_2km/`。

## 本地预览

使用 Node.js 20 或更新版本。在仓库根目录执行以下命令。

```bash
npm run dev
```

打开 [出生点](http://127.0.0.1:4173/world_2km/)、[草甸](http://127.0.0.1:4173/world_2km/?test=meadow)、[木板桥](http://127.0.0.1:4173/world_2km/?test=planks)、[正看瀑布](http://127.0.0.1:4173/world_2km/?test=waterfall) 或 [全图俯瞰](http://127.0.0.1:4173/world_2km/?test=overview)。按住鼠标左键或右键拖动转向，松手即可移到设置。WASD 移动，E 或 V 切换人称，R 回到出生点。

安装依赖用 `npm ci`，运行不依赖浏览器的回归检查用 `npm run smoke`。

## 本机游戏工程

本机的 `ue_qingye/Qingye.uproject` 是 UE 5.9 主工程《青野·云瀑》，有独立的山路、瀑布与洞穴。网页使用 Three.js 单独实现。公开仓库与 Pages 均不包含本地 UE 工程及参考图。
