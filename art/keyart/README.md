# 宣传图

- `shelter_wide.jpg`：横版，3840×2160，带字（字都是英文，不分语言）；`shelter_wide_clean.jpg`：没有字。
- 第二版（2026-12-22，Jerry：场景再丰富、视角高一点、线浅一点、天空要过渡）。粉线从卧室出发，过峡谷、雪地、草地；琥珀线从开满彼岸花的山坡出发，过竹林莲池；两条线在神社的樱花下会合，一起走到光柱。旁边有水灯、水上圆门和金字塔。
- 第三版（2026-12-22，Jerry：要素再多一点，“粉丝自制”改成 Claude Opus 5.6）：加了圣诞小岛、亮着灯的街角、升空的飞船、白鸟，都在 `views.js` 的 `extra`。
- 天空从左到右是晚霞、极光、宇宙星辰，水里有倒影（`scene.js` 的 `skyC`，分界在 `views.js` 的 `band`）。
- 字：标题下是体验链接 ycdjry.com/shelter，右下角是 December 2026、Jerry、@ycdjry、ycdjry.com，都在 `title.cjs`。
- 全部用游戏自己的模型拼的，不是截图：这几个地方在关卡里并不挨着。没有用原片画面。
- 左下角写音乐出处和 Claude Opus 5.6。不要写成官方作品。

重新出图（在仓库根目录）：

```
python3 -m http.server 8765
node art/keyart/render.cjs wide 3840 2160 36 /tmp/wide.png 4096     # 没有显卡时约五分钟；先用 1920 1080 4 看构图
node art/keyart/title.cjs /tmp/wide.png art/keyart/shelter_wide.jpg
```

`views.js` 放镜头、光和每个小世界里的东西（加竖版就在这里加一个视角），`scene.js` 是画法。
影子和倒影这么柔，是因为同一个画面画了三十六遍，每遍太阳、天光、镜头都挪一点点，再取平均。
