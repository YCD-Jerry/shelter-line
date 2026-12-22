# 宣传图

- `shelter_wide.jpg`：横版，3840×2160，带标题和署名（中文）；`shelter_wide_en.jpg`：英文；`shelter_wide_clean.jpg`：没有字。
- 画面内容：粉线从卧室出发，穿过峡谷、雪地、草地、神社、水晶，走到海上的光柱。小熊坐在房间边上看着。
- 全部用游戏自己的模型拼的，不是截图：这几个地方在关卡里并不挨着。没有用原片画面。
- 署名写音乐出处和“粉丝自制”，不要写成官方作品。

重新出图（在仓库根目录）：

```
python3 -m http.server 8765
node art/keyart/render.cjs wide 3840 2160 40 /tmp/wide.png 4096     # 没有显卡时约五分钟；先用 1920 1080 4 看构图
node art/keyart/title.cjs /tmp/wide.png art/keyart/shelter_wide.jpg zh   # 或 en
```

`views.js` 放镜头、光和每个小世界里的东西（加竖版就在这里加一个视角），`scene.js` 是画法。
影子和倒影这么柔，是因为同一个画面画了四十遍，每遍太阳、天光、镜头都挪一点点，再取平均。
