# 《你的名字》主海报（2026-12-30）

- `your-name_wide_logo.jpg`：横版 3840×2160，官方标题字「君の名は。/ your name.」，其余英语，网址放大（Jerry 2026-12-30）；`your-name_wide_clean.jpg`：没有字。
- 只有“一个拼起来的世界、线从中间穿过”这个构思来自 Shelter 的宣传图；颜色、光、天空和画法照电影的气氛（Jerry 2026-12-30）。用游戏自己的模型画的，不是截图，没有电影画面，没有人物。
- **天空最多两段（Jerry）：** 左边黄昏，右边夜晚，两边是同一片云。
- **彗星照电影静帧：** 小而硬的亮头，尾巴像扇子一样张开（白、青、紫），旁边有短划和一块掉下来的红色碎片，云从前面过。写在 `skypic.js` 的 `COMET`，位置在 `hours.js`。
- **红线**从编绳的和室出发，过糸守的老房子、枫林、神社；**蓝线**从他的房间出发，过新宿路口、铁路边的小巷；两条线在火口里会合，穿过水里的鸟居，去东京。
- 旁边：湖边小镇、山里小站、秋祭、看彗星的天台、雪里的电话亭、松岛、水灯。
- 远处的东京一栋一栋建（`shared/places/skyline.js`），地标照真的来（`landmarks.js`）；`places.js` 的 `dark` 让夕阳照不到它，只有窗灯亮。
- 不写成官方作品，不用任何商标。

重新出图（在仓库根目录）：

```
python3 -m http.server 8765
node levels/your-name/keyart/render.cjs 1600 900 2 /tmp/a.png            # 看构图，1 分钟
node levels/your-name/keyart/render.cjs 3840 2160 24 /tmp/wide.png 4096  # 成品，没有显卡约 7 分钟
node levels/your-name/keyart/title.cjs /tmp/wide.png levels/your-name/keyart/your-name_wide_logo.jpg
node levels/your-name/keyart/title.cjs /tmp/wide.png levels/your-name/keyart/your-name_wide_clean.jpg clean
```

`hours.js` 是黄昏和夜晚的颜色，`skypic.js` 把游戏的天空画成两张长图，`view.js` 是镜头、两条线的走法和光，`places.js` 是每个小世界里的东西，`scene.js` 是水、调色和画法。

`title-official.svg` 是电影的标题字，照官网 kiminona.com 的标题图描成矢量；下面的 your name. 用相近的 Liberation Sans Bold 排在原来的位置上。小字是 Jost。
