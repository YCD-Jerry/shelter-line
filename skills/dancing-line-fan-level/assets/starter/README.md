# 起步关卡「点灯」

一个能玩的 42 秒小关卡：夜里的房间，点一下亮一盏灯；天亮了，换到早晨的花园，点一下开一片花。它的用处是让你第一天就站在我们返工二十二轮之后的起点上：线、镜头、画法、换景、拾取、复活、界面都已经做好，**你只换谱面、曲子和地方**。

## 跑起来

把整个 `assets/` 复制到你的项目里（`starter/` 要用旁边的 `models/`），在那里起一个本地服务：

```
python3 -m http.server 8765      # 然后打开 http://localhost:8765/starter/
```

不用安装，不用打包。Three.js（r170，2026-12）放在 `vendor/` 里。直接双击 `index.html` 打不开：浏览器不让本地文件互相读取。

空格、F、鼠标左键、点屏幕都是转弯；P 或 Esc 暂停。

## 换成你的关卡

按这个顺序，每一步都能马上看见结果：

1. **谱面** `level/chart.json`。现在的点是占位的（`draft: true`），配着自带的小曲。用 `scripts/tap.html` 自己听着歌打一遍，把 `taps` 和 `audio` 换掉，再改 `end_beat`。钻石、皇冠、复活点、跳、百分号也在这个文件里，写拍号就行。
2. **曲子**。把歌放在 `index.html` 旁边，文件名写进 `chart.json` 的 `audio.file`，`offset_s` 是第 0 拍在文件里的秒数。没有歌时用 `level/music.js` 现场合成。不是你的歌，不要放进公开仓库。
3. **地方** `level/places.js`：一行一个地方，写从第几拍开始、用哪个建造函数、光和画法的数值。新地方照着 `level/garden.js` 写：先光，再地面，再收边和尽头，最后才是花草。
4. **镜头** `level/level.js`：每十到十六拍换一个看法，慢慢转过去。标题画面的镜头和名字也在这里。竖屏只转一半；一段如果靠转镜头才看得见，给它写 `tall`，那是竖屏自己的转角。

## 文件

| 文件 | 管什么 |
|---|---|
| `level/` | 你的关卡：谱面、地方、镜头、曲子。平时只改这里 |
| `main.js` | 一局怎么开始、怎么判、怎么失败、怎么复活，每一帧做什么 |
| `engine/path.js` `steer.js` | 路线；点下去怎么转、误差怎么抹平 |
| `engine/world.js` | 摆东西的工具：`group` 摆一套，`many` 摆很多份，`clear` 问会不会挡线，`onTap` 接点击 |
| `engine/ground.js` | 地面：草、木板、石板、沙四种样板，按世界坐标画，不平铺 |
| `engine/look.js` `post.js` `linelook.js` | 画法、后期、线 |
| `engine/camera.js` | 镜头 |
| `engine/pickups.js` `signs.js` `ui.js` `i18n.js` | 钻石和皇冠、百分号、界面、文字 |
| `engine/audio.js` | 时钟：画面永远跟着声音走 |
| `engine/rewind.js` | 复活时把关卡放回去，不重建 |
| `engine/cull.js` `stream.js` `pack.js` `warm.js` | 只画看得见的、提前送进显卡、压小、预热 |

## 五条容易踩的

- **会变的东西放进 `held({...})`**（`models/core.js`）。写成函数里的 `let`，复活时放不回去。也不要用 `setTimeout`，用 `tween` 的延迟参数。
- **随机都从 `rng(种子)` 来。** 每次打开都一样，截图才能比。中间多取一个数，后面的全会挪位置：改完用 `scripts/layout.cjs` 比一下。
- **高的东西用 `W.group` 摆**，它会躲开线和镜头；放不下就不放，`stills.cjs` 和 `playthrough.cjs` 会报是哪一件、在第几拍：图上看不出少了什么。直接 `W.add` 的不会躲。
- **一样的东西很多份用 `W.many`**，一次画完。花、草、远处的树都这样。
- **线过了 `end_beat` 还会再跑约 9 拍**（65 米），结算卡就盖在这段画面上。终点的大东西要让线穿得过去（花园的拱门在 `posAt(67.7)`），或者放到路的一侧、再远一点；镜头跟着线走，也别挡它。

## 网址参数

`?mute` 不出声，`?auto` 自己跑，`?from=9` 从第 9 小节，`?at=40` 停在第 40 拍，`?fixed` 不自动降画质，`?debug` 报着色器错误。自查工具靠它们和 `window.__review`（`scripts/README.md`）。

字体 Jost（SIL OFL）和 Three.js（MIT）的许可在 `vendor/`。
