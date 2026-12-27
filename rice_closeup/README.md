# 稻穗三丛并排特写验证页

这是独立验证页，不修改主场景。页面使用上一阶段抓取的本地 Three.js bundle，稻穗几何由 `main.js` 程序化生成。

```bash
python3 -m http.server 4173
```

然后打开 `http://127.0.0.1:4173/rice_closeup/`。

页面内置了 NaN 保护、WebGL 上下文丢失提示、自动 LOD、近景帧率显示和每丛面数统计。
