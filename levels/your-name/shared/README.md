# shared/：五章共用的一份

总负责的聊天改这里，各章只改自己的 `chN/`。缺什么、哪里不对，发消息说，不要自己复制一份改。

## 开一章

1. 把 `chapter.html` 复制成 `chN/index.html`，不用改。它的 import map 决定了这一章：`engine/`、`places/`、`models/` 都指向这里，`level/` 指向 `chN/level/`。
2. `chN/level/` 里放四个文件：`chart.json`（用 `tools/chart.py` 生成，第 2 章加 `--half`）、`level.js`（名字、两根线、标题和机位）、`places.js`（依次经过哪些地方）、`music.js`（没有歌时的代用曲，从 `bench/level/` 抄）。
3. 仓库根目录 `python3 -m http.server 8765`，打开 `/levels/your-name/chN/?mute`。`&auto` 自己跑，`&at=40` 停在第 40 拍。
4. 截图：`node skills/dancing-line-fan-level/scripts/stills.cjs --url http://localhost:8765/levels/your-name/chN/ --beats 0-40:4 --out /tmp/s_`，竖屏加 `--portrait`。

`bench/` 是样板间：每个共用的地方在里面都有一段，照着抄。

## 两根线（`level.js`）

```js
who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [24, 40] }   // 线从 a 色开始，每到 swaps 里的一拍换成另一色。红是她，蓝是他
others: [{ from: 40, to: 60, beside: 4.2 }]          // 另一根线：并排 4.2 米；meet: 50 是第 50 拍相遇、左右相反地编；stop: 0.4 是停在终点前
```

## 路：`places/way.js`

```js
import { way } from 'places/way.js';
way(W, 16, 32, { kind: 'stone' });     // stone 石板 asphalt 柏油 city 盲道 earth 土路 rock 岩脊 boards 木栈道 stones 水里的平石头 light 没有地面的地方
```

路自己沿着谱面铺好，拐角有一块圆石，线到之前两拍亮起来。共用的地方都已经铺好了路，只有自己另做地面的段落才要调用。

## 规矩

- 坐标一律从谱面来：`posAt(拍)`、`midline(b0, b1).bank(拍, 向右几米)`。换了谱，布景自己跟着走。不写死坐标。
- 硬的东西用 `W.group` 放，或者 `W.add(…, { solid: true })`，离路至少 1.9 米。什么算硬的，看 `PLAN.md` 第二节的表。
- 演的时候会变的数放进 `held({})`，动画用 `tween`，不用 `setTimeout`，不然复活时回不去。
