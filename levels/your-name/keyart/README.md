# 《你的名字》主海报（2026-12-30）

- `your-name_wide.jpg`：横版 3840×2160，带字；`your-name_wide_clean.jpg`：没有字。风格照 Shelter 的宣传图第三版（`art/keyart/`）。
- 四首歌的场景拼成一个世界，立在同一片静水上，全部用游戏自己的模型；不是截图，没有电影画面，没有人物。
- **红线**从编绳的和室出发，过糸守的老房子、枫林、神社；**蓝线**从东京的路口出发，过电车和露天咖啡座；两条线在火口里会合，一起走向水里的鸟居。
- 旁边：雪里的电话亭和两把伞、秋祭的摊子、雾湖的松、水灯、地平线上的东京。樱花石阶在中间。
- 天空从左到右是黄昏、彗星的夜、东京的清晨（`scene.js` 的 `skyC`，分界在 `view.js` 的 `band`，彗星的位置是 `comet`）。
- 不写成官方作品，不用任何商标。

重新出图（在仓库根目录）：

```
python3 -m http.server 8765
node levels/your-name/keyart/render.cjs 1600 900 2 /tmp/a.png            # 看构图，40 秒
node levels/your-name/keyart/render.cjs 3840 2160 24 /tmp/wide.png 4096  # 成品，没有显卡约 7 分钟
node levels/your-name/keyart/title.cjs /tmp/wide.png levels/your-name/keyart/your-name_wide.jpg
node levels/your-name/keyart/title.cjs /tmp/wide.png levels/your-name/keyart/your-name_wide_clean.jpg clean
```

`view.js` 是镜头、两条线的走法和光，`places.js` 是每个小世界里的东西，`scene.js` 是天空、水和画法。
