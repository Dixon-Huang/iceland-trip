# 冰岛 2026.12.2–12.9（回忆）

装在 iPhone 主屏幕上的离线网页：每天的照片、走过的地方、实际路线地图和相册。

## 装到手机

1. 用 **Safari** 打开 `https://dixon-huang.github.io/iceland-trip/`
2. 点底部的分享按钮 → **添加到主屏幕**
3. 已经装过的，联网打开一次就会自动更新

## 加照片

1. 把大图放进 `p/`，缩略图放进 `p/t/`，两个文件同名，例如 `p/geysir-1.jpg` 和 `p/t/geysir-1.jpg`
2. 在 `data.js` 的 `photos` 里加一行：`["geysir-1", "geysir", 1600, 1200],`（名字、地点代号、宽、高）
3. 换照片时用新名字，不要覆盖旧文件（手机上已缓存的大图不会自动更新）

只放风景照：不放人脸、车牌、小票。

## 改去过的地方

在 `data.js` 的 `days` 里，`stops` 按先后写地点代号；`aurora` 写看到极光的地方；新地点先在 `places` 里加一行。

提交后，仓库的 Actions 页会自动检查格式；出现红叉时点进去能看到哪里写错了。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.html` / `style.css` / `app.js` | 界面 |
| `data.js` | 地点、每天去过的地方、路线、照片列表 |
| `p/`、`p/t/` | 照片大图和缩略图 |
| `map-shape.js` | 冰岛海岸线（Natural Earth 1:10m，公有领域） |
| `sw.js` | 离线缓存 |
| `manifest.webmanifest`、`icons/` | 主屏幕图标 |
