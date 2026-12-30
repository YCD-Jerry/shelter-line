# shared/：四章共用的一份

总负责的聊天改这里，各章只改自己的 `chN/`。缺什么、哪里不对，发消息说，不要自己复制一份改。

## 开一章

1. 把 `chapter.html` 复制成 `chN/index.html`，不用改。它的 import map 决定了这一章：`engine/`、`places/`、`models/` 都指向这里，`level/` 指向 `chN/level/`。
2. `chN/level/` 里放四个文件：`chart.json`（用 `tools/chart.py` 生成，第 2 章加 `--half`）、`level.js`（名字、两根线、标题和机位）、`places.js`（依次经过哪些地方）、`music.js`（没有歌时的代用曲，从 `bench/level/` 抄）。
3. 仓库根目录 `python3 -m http.server 8765`，打开 `/levels/your-name/chN/?mute`。`&auto` 自己跑，`&at=40` 停在第 40 拍。
4. 截图：`node skills/dancing-line-fan-level/scripts/stills.cjs --url http://localhost:8765/levels/your-name/chN/ --beats 0-40:4 --out /tmp/s_`，竖屏加 `--portrait`。

`bench/` 是样板间：每个共用的地方在里面都有一段，照着抄。

## 两根线（`level.js`）

```js
who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [24, 40] }   // 线从 a 色开始，每到 swaps 里的一拍换成另一色；写成 [394, 405] 就在这几拍里慢慢过渡。红是她，蓝是他
others: [{ from: 40, to: 60, beside: 4.2 }]          // 另一根线：并排 4.2 米；meet: 50 是第 50 拍相遇、左右相反地编；stop: 0.4 是停在终点前
```

线中途停下来休息，写在 `chart.json` 里：`"rests": [{ "from": 188, "to": 193 }]`，可以写好几段。`down`（默认 0.8 拍）是停下用的时间，`up`（默认 1.5 拍）是起步用的时间，都算在 from 到 to 里面。这几拍里不要放点。音乐照常走，后面的点仍按歌里的拍子判。

歌唱完以后还有过场的章，`chart.json` 里写 `"played_beat": 180`：百分比算到这一拍为止，过场里一直是 100%。最后一个拐角以后点击都不算，手滑不会摔。

## 路：`places/way.js`

```js
import { way } from 'places/way.js';
way(W, 16, 32, { kind: 'stone' });     // stone 石板 asphalt 柏油 city 盲道 earth 土路 rock 岩脊 boards 木栈道 stones 水里的平石头 light 没有地面的地方 pencil 桌面和纸上的蓝铅笔（来回涂的一条淡色，折线是用力压深的）
way(W, 42, 74, { kind: 'light', edge: 0x33407e });     // edge 路的两边各加一道深色：浅色的地配浅色的路时用
way(W, 28, 48, { kind: 'city', matte: true });     // matte 迎着低太阳的路加这一句：不反光，路的颜色不会被太阳洗白（看第 4 章写字楼大道）
// 换地方的地方，路要多铺：往前 2.5 拍、往后 6 拍，不然远处那一截没有路
// 地面不平的地方写 h: (x, z) => 地面高度，路就贴着地走；换到这个地方之前那三拍也要铺，不然换景的那一下，新地面上没有路
```

夜里只有一盏低低的月亮时写 `moon: [x, z]`（月亮在哪边）：那一侧的草影斜斜落在路边，另一侧亮，路的边也不再是锯齿。不写就和以前一样。

路自己沿着谱面铺好，拐角上什么标记都没有（Jerry 2026-12-24：线上不要任何圆形的点），路自己转过去就看得见。共用的地方都已经铺好了路，只有自己另做地面的段落才要调用。

## 规矩

- 坐标一律从谱面来：`posAt(拍)`、`midline(b0, b1).bank(拍, 向右几米)`。换了谱，布景自己跟着走。不写死坐标。
- `W.add(东西, x, z, { y, ry, s })`：`s` 是放大几倍，查穿模、挡镜头时按放大后的算；自己改 `scale` 它不知道。
- 硬的东西用 `W.group` 放，或者 `W.add(…, { solid: true })`，离路至少 1.9 米。什么算硬的，看 `PLAN.md` 第二节的表。
- 演的时候会变的数放进 `held({})`，动画用 `tween`，不用 `setTimeout`，不然复活时回不去。
- 自己另开一个 `Scene` 画小图的（灯、窗、倒影），里面的东西要在搭关卡时就造好，不要等到第一次画才造。复活是退回搭好那一刻，后来才造的退不回去：2026-12-24 就因为这个，摔过一次以后有灯的地方全是一片白。
- **屋里的太阳**：每扇窗写 `W.window(x, z, ry, { width, height: 上沿离地多高, sill })`，光就从那扇窗进来，不要在地上贴假光斑。外面是露天的车厢、广场上的大厅，再写 `W.roof(x, z, ry, { width, depth })`：只有屋顶下面归窗管，外面照常晒太阳。车厢会动的写 `of: 矩阵`，暂时不在的写 `when: () => false`。磨亮的地板（`reflects`）要在墙边断开，不然天花板的灯会映到屋外的地上。屋顶上的玻璃写 `flat: 离地多高`：玻璃平躺着，`width` 横着量、`height` 顺着 `ry` 量，光从上面落到地上（例子在 `ch4/level/concourse.js`）。
- **不归任何一段、前沿不切的东西**（扫过镜头的柱子、横进来的电车）：`W.root.add(物体)`，在 `W.before((renderer, camera) => …)` 里跟着镜头放。换景可以藏在它后面：例子是 `ch4/level/packed.js` 的 `entry`。
- **放大到像房子一样大的人**（`taki`、`mitsuha`、`person`，比平时大四倍以上）前沿不切，不然会看进他的头里：前沿碰到他，他整个人就走，完全扫过去以后才来。自动的，不用再按拍子藏（`engine/world.js` 的 `uncut`）。

## 更新页面以前，先查一遍有没有发白、发黑

```
python3 -m http.server 8765 &                  # 仓库根目录
node levels/your-name/tools/check.cjs          # 四章约 2 分钟；只查一章加 --ch 3，更密加 --every 2
```

- 每章自动跑两遍：一遍不摔，一遍开头摔一次、每个复活点再摔一次。整片发白、发黑、画面里有坏数、摔过以后和没摔过不一样，都会报出第几拍、百分之几、几分几秒。有问题时退出码是 1，**先修再更新页面**。
- `/tmp/check_chN.jpg` 是这一章每隔几拍一张的总图，有问题的带红框。顺便看一眼。
- 故意留白的地方写进 `level.js`：`pale: [[42.7, 74.6]]`（拍）；故意闪一下全白的，第三个数写 1：`[462.9, 463.6, 1]`。
- 报出来以后想看清楚：`--ch 3 --span 460,468 --every 0.25` 只细看这几拍。
- **真显卡**：云端没有显卡，画得对不等于玩家看到的对。打开试玩页，在标题上用键盘敲 `check`，它会静音跑完剩下的几章，把结果和总图留在屏幕上。没登录 Claude 的浏览器打不开试玩页，就用 `tools/card.js`，用法写在文件开头。

### 穿模：`tools/pierce.cjs`

```
node levels/your-name/tools/pierce.cjs --url http://localhost:8765/levels/your-name/ch1/ --out /tmp/p/ch1_
```

- 自己跑完一章，逐拍找两类问题：镜头钻进地面、树、房子或贴着东西（横竖屏都查）；看得见的两件东西互相穿插。出 `ch1_list.md` 和每处一张图（左边圈出位置，右边近看）。一章 2 到 10 分钟；只查一段加 `--beats 100-140`。
- 只是碰着、立在地里、树叶和树叶、石头和石头不算；木工接头排在最后。本来就该插在一起的，写 `userData.joins = true`。
- 查不到：做成一整个网格的街、着色器里的摆动、人（人用下面的 `stuck.cjs`）。

### 人穿进东西里：`tools/stuck.cjs`

```
node levels/your-name/tools/stuck.cjs --ch ch2 [--from 55 --to 73] [--step 2] [--portrait] --out /tmp/p/ch2_
```

- 查路人、乘客、客人：身体的中线碰没碰到墙、柱子、栏杆、车、座椅，人和人有没有叠在一起。走路的人在两次停拍之间也跟着查，穿过栏杆的那一下不会漏。
- 列出哪一拍、谁、在什么里、离镜头多远，每处一张图（左边圈出位置，右边近看）。一百拍约两分钟，长的一章分成两半同时跑。
- 花草、水、灯光不算，换景时已经扫掉的不算；两个走路的人在四十米外擦了一下肩，不用管。

### 手和包伸进别人身体：`tools/close.cjs`

```
node levels/your-name/tools/close.cjs --ch ch4 [--from 48 --to 72] [--portrait] --out /tmp/p/ch4_
```

- `stuck.cjs` 只看身体的中线，这个看站得近的两个人那一刻的真实姿势：手、包、脚有没有伸进对方身体，深几厘米。每对一行，两张图。五十拍约两分钟。
- 看得出来的，世界建好时已经自动少放一个（`folkclose.js`）；它再列出来的，看一眼图再说。小孩趴在大人背上，衣服贴着衣服，会列一行，不用管。

### 胳膊、腿和包穿进东西里：`tools/limbs.cjs`

```
node levels/your-name/tools/limbs.cjs --ch ch2 [--from 262 --to 330] [--portrait] --out /tmp/p/ch2_
```

- `stuck.cjs` 只看身体的中线，这个看每个路人那一刻真实的姿势：手臂、腿、身体、头和包里面的线，有没有穿过墙、栏杆、桌椅、车，穿过去几厘米。只列镜头看得见的，手和脚不算（它们本来就握着、踩着东西）。六十拍一到两分钟。
- 坐着的人大腿陷进坐垫几厘米会列出来，软的东西不用管；硬的椅子和桌面要看图。

### 脚有没有踩在地上：`tools/feet.cjs`

```
node levels/your-name/tools/feet.cjs --ch ch4 [--from 48 --to 92] --out /tmp/p/ch4_
```

- 从每个站着、走着的路人往下量到地面：悬空或者陷下去 4 厘米以上的列出来，每处两张图。正在上下人行道的那一步不算。

### 人有没有悄悄变少：`tools/people/howmany.cjs`

```
node levels/your-name/tools/people/howmany.cjs --ch ch3 [--from 304 --to 410] --than levels/your-name/tools/people/howmany.json
```

- 数每一拍画面里有多少个路人，和上一次存下来的比：哪几拍少了三分之一以上，一行一行列出来。没有路走、站在东西里、挡住拐角的人会自己不出现，不会报错，画面看着也没有哪里不对，只有数了才知道。
- 改了路边的东西、街的高低、镜头，就跑一遍；少得有道理，就用 `--out` 重新存一次。一章一到两分钟。

### 线头在画面哪里：`tools/head.cjs`

```
node levels/your-name/tools/head.cjs --ch ch4 [--from -17 --to 0] [--all] [--set '{"17":{"tallSide":-1.8}}']
```

- 每半拍算一次线头和往后一、二、三拍的路在画面里的位置，横屏、竖屏都算；只算机位，不建世界，一章几秒。改了 `VIEWS` 就跑一遍，竖屏最容易出画。
- `--set` 先试一组机位的数，不用改文件。
- 线头永远不低于画面的 88%（竖屏）、92%（横屏）：`engine/camera.js` 的 `LOWEST`，近的、低的机位会自动多往下看一点，站的地方不变。左右跑出画面的不会自动改，用 `tallSide`（整个镜头往右挪几米）或把 `tallFar` 放远。

### 镜头和路中间隔着什么：`tools/lens.cjs`

```
node levels/your-name/tools/lens.cjs --ch ch2 [--from 88 --to 124] [--portrait] --out /tmp/p/ch2_
```

- 自己走一遍，每 0.2 拍看两件事：有没有硬东西贴着镜头、占掉画面四分之一以上（镜头从横梁、柱子里穿过去），线头和后面三拍的路有没有被挡住。写出从哪一拍到哪一拍、几秒、是什么，每处一张图。一百拍三到五分钟。
- 电线、电线杆这样细的不算；叶子、花、人、灯光、玻璃不算。只闪一下（0.13 秒）的不用管，火车开过来遮住画面那种是有意的。
- 村口的鸟居自己会让开（`town.js` 的 `BARS`）：镜头和横梁一样高的那一段，那种屏幕上就没有鸟居。

### 路来不来得及看清：`tools/ahead.cjs`

```
node levels/your-name/tools/ahead.cjs --ch ch3 [--from 196 --to 240] [--tall]        # 每一下的拐角提前几秒进画面，不到 1 秒的列出来
node levels/your-name/tools/ahead.cjs --ch ch3 --from 0 --to 84 --colour 12          # 每 12 拍量一次路和旁边地面的颜色差，不到 20 的列出来
```

颜色差 5 几乎分不开，20 看得清，东京街上是 50 到 80。拐角前面有没有东西挡着，它不管，用上面的 `lens.cjs` 查。第 4 章很重，一次只跑这一章。

### 车靠左、百分号不压线：`tools/road.cjs`

```
node levels/your-name/tools/road.cjs --ch ch2 [--only 91,103]
```

- 日本靠左行驶：对面来的车应该在自己右手边。它量每一辆车，方向反了就列出来；停车场、两边都停着公交的站台岛本来就会列，看一眼就行。一章一分半。
- 路面上画的箭头它量不到：顺着街看，左半边的箭头朝前，右半边的朝自己；停止线画在开过来的那半边。
- 百分号离路不到 0.35 米也会列出来。改 `chart.json` 里 `signs` 的 `forward`（往前几米）和 `right`（往右几米）。

### 百分号看不看得清：`tools/signs.cjs`

```
node levels/your-name/tools/signs.cjs --ch ch2 --out /tmp/p/                          # 一章九个，横屏竖屏各玩一遍，约五分钟
node levels/your-name/tools/signs.cjs --ch ch2 --percent 20,70 --out /tmp/p/          # 只看这几个，只造它旁边那一段，一个不到一分钟
node levels/your-name/tools/signs.cjs --ch ch2 --percent 20 --find [--bare] --step 1  # 在附近找横屏竖屏都空的地方
```

- 每半拍量一次：字是不是整个在画面里、有多少被别的东西盖住（草、人、车、线，什么都算）、离路中间几米、和地面差多少亮。`free` 是整个露在外面的秒数，**1.2 秒以上才算看得清**；字还没到 16 个点高的时候不算。
- 挪了一段的路、换了镜头、加了人或者房子，就把那几拍的百分号再量一遍。`--find` 列出十二个好位置，把 `chart.json` 里那一个的 `forward`、`right`、`way`、`up` 改成它写的数。
- 草地上的百分号：字底下和字前面的草自己会踩平（`models/meadow.js` 的 `trodden`），找地方时写 `--bare`，当作没有草。
- 字的样子和大小不要改，能改的只有位置和颜色（`ink`：浅色地用深色，深色地用浅色）。

### 一闪一闪：`tools/blink.cjs`

停着拍看不出来的毛病：某样东西冒出来一两张画面又没了，一秒十几次，玩家看着像穿模。

```
node levels/your-name/tools/blink.cjs --ch ch4 [--from 157 --to 168] [--portrait]
```

让时钟按每秒 60 张走，什么都不画，只问每个网格“现在画不画、在不在画面里”。不到 3 张就变回去的，列出名字、拍数和次数；十拍约 40 秒。改了谁什么时候出现、消失，就跑一遍。同一个东西换一档粗细，会列出一两次，不要紧；几十次以上才是真的在闪。

### 该画的没画：`tools/missing.cjs`

画之前，引擎把画面外的东西都留下不画（`engine/cull.js`）。它记着每样东西在哪；一个组没动、只是组里的东西忽然搬了地方，它最多要过一秒才知道，这中间那样东西就从画面上没了，看着是闪一下。

```
node levels/your-name/tools/missing.cjs --ch ch1 [--from 117 --to 132] [--tall]
```

一张画面一张画面地找“在画面里、该显示、却没画”的东西，列出名字、拍数、几张。要载入整章，一次几分钟。查出来了就给那个组写 `userData.holds = 组里被搬的那样东西`，它一动就马上重新量。很大的人物由 `world.js` 的 `uncut()` 写好了，不用管。

### 整个画面白一下：`tools/flash.cjs`

某一张画面忽然比前后都亮（或暗）一大片。停着拍看不出来，`blink.cjs` 也查不到，因为东西都在，跳的是光。

```
node levels/your-name/tools/flash.cjs --ch ch4 [--from -19 --to -17] [--portrait] [--out 文件夹]
```

不给 `--from`、`--to` 就查这一章每一次换景（每次约一分钟）。最常见的原因：换景前沿带着一道光，正对着它的一整面墙、一整列车会在同一张画面里全亮。在那个地方的那一行写 `frontColour: 0, seam: 0` 就没有了（例子：第 4 章的 `packed`）。

### 轻重：`tools/weight.cjs`

```
node levels/your-name/tools/weight.cjs --url http://localhost:8765/levels/your-name/ch1/ [--on pc,phone] [--beats 100-140]
```

- 逐拍数画面里有多少三角形、要画几次、占多少显存、哪几样最重；不真的画，所以一章不到两分钟。
- 手机的尺度：三角形 50 万以内最好，别超过 100 万；绘制 400 次以内。
- 同样的东西会自动合成一次画（`engine/batch.js`），场景代码不用管，照常移动、隐藏。只有两条：同一种零件共用同一个几何和材质；自己写的着色器要用物体位置时，写 `modelMatrix * instanceMatrix`（包在 `#ifdef USE_INSTANCING` 里）。
- 一段还没到、或已经走过的场景整个不画（`cull.js` 的 `shut`）。自检：`__batchOff = true` 逐件画，`__cullOff = true` 全画，画面都应该一样。
- 远处的东西自动换成轻的（`engine/twins.js`）：世界建好以后，画得多的形状自己做出几份更省的，每一棵、每一件按离镜头多远各用各的，省掉的都小于屏幕上一个点。场景代码不用管。
  - 树、花、灌木、电线杆、栏杆这类东西照常放就行：一个形状多放几份，比每份各做一个新形状省得多（各做一个的，每份都要各配一套轻的）。
  - 一片东西放在一个 `InstancedMesh` 里、不超过 1500 个时，会拆开一棵一棵算，不在画面里的那几棵也不画了；矩阵不要每帧改写。
  - 哪件东西远看不对，就给它写 `userData.whole = true`，它就一直画全的。自检：`__twinsOff = true` 全用原来的，画面应该看不出差别。
  - 自动省不下来的形状（人的衣服、脸）可以自己带轻的几份：`geometry.userData.twins = [{ g: 轻的几何, e: 省掉的东西有几米 }, …]`，从细到粗，引擎就用这几份。样子看 `ch1/level/p_void.js` 的 `coarse`。
  - `models/leaves.js` 里会换粗细、换影子的树（`levels()`、`lighter()`）和杉树松树（`places/conifers.js`）也合起来画，单棵的、放在一个 `InstancedMesh` 里（不超过 200 棵）的都一样。合起来画的树，换幕时整棵出现、整棵离开。自己另写 `onBeforeRender`、`onBeforeShadow` 的东西合不起来，一件就要画一次：成片的东西不要这样写。
  - 长得一样、只差一个数的东西（一串灯笼亮了几盏）也能合成一次画：材质写 `userData.like = 名字`，每件写 `mesh.userData.own = { value }`，着色器在 `#ifdef USE_INSTANCING` 里从 `attribute float aOwn` 读这个数。样子看 `models/market.js` 的 `lampMat`。
  - 等着点亮的光晕（只加光的材质，`opacity` 是 0）不会画，不用自己藏。
- 远处的树林（`places/grove.js`）世界建好以后由 `engine/woods.js` 接手：所有树林的树存在一张表里，每片树林按远近分三次画完，不再一格一次。场景代码照旧种、照旧藏；建好以后只能整片移动，不能单独挪其中一格。自检：网址加 `?tiles` 是一格一格画的老样子，画面应该一样。
- 退回复活点（`engine/rewind.js`）时，矩阵一律由 `numbers()` 写回。不要把矩阵的 `elements` 当普通的列表整个换掉或写进别的东西：浏览器会从此把它存成慢的那种，全关每张画面都要多花几毫秒。
- 涂色也要力气。`tools/paint.cjs --url … [--beats 40-100]` 按手机的画面，逐拍数每个点平均算了几遍、哪几样最费。
  - 影子由显卡自己比（`engine/shadow.js`）；不透明的先画近的、后画远的，被挡住的点就不用算；换景时的切边在手机上交给显卡，开局先试一次它真的会切才用（`look.js` 的 `cutByCard`、`cuts`）；电脑一律在着色器里切：Jerry 的电脑说会、其实没切，后面几段的楼全露了出来（2026-12-26）。都不用管。
- 两张贴得太近的面会来回闪。`tools/fight.cjs --url … --ch 4 --from -36 --to 0 [--portrait]` 把同一幕用几种近处切面各画一遍，列出会闪的是哪两件东西。
  - 自己写的材质不要随手写 `discard`；要用换景前沿那道光（`lkWiped`）就先叫一次 `useWipe()`。
- 手机的贴图（`engine/smaller.js`）：大于 512×512 的贴图在手机上自动减半，一章省 50 到 170 MB。场景代码不用管；要贴着镜头读的字，给那张贴图写 `texture.userData.whole = true`。自检：网址加 `?whole` 就不减。
- 加载慢：`tools/load.cjs --url …/ch2/` 列出从打开到标题页每一步的秒数；`--url …/your-name/ --from mid1` 量换幕（从 mid1 换到下一段）；`--net 50` 按 50 Mbps 的网速算，`--top 12` 再列出最花时间的脚本和函数。着色器种类越多加载越久：能用 `craft()` 这类现成材质的，不要再做一种新的。
- **手机打开更快**（Jerry 2026-12-26：“后面你可以想想怎么处理移动端加载过慢的问题”），四样东西，场景代码都不用管：
  - 着色器边搭边翻译（`engine/early.js`）：清单是 `chN/programs.json`，由 `node levels/your-name/tools/programs.cjs [--ch 2]` 录，一章一两分钟，**和页面一起发**。清单旧了不会错，只是新的那几个照旧现等；材质改得多了，或 `--check` 说缺得多，就重录。同一份清单还记着彩排里哪些步会带来新画法。`files.json` 里每一章有一个 `code`（这一章用到的脚本合起来的记号），清单里也记着录的时候的 `code`：两个一样，开场前就只彩排这些步，第二首少等十几秒；不一样，就照旧每拍都摆一张，慢一点，不会错。**所以顺序是：改完代码 → `files.cjs` → `programs.cjs` → 再 `files.cjs` → 发页面。**
  - 一章的文件一次全部要来，图片存在玩家的设备上（`bring.js`，写在每一章的 `index.html` 里）：主机不许浏览器留文件的时候才存，认 `files.json` 里的内容标记，图换了旧的就作废。所以**发页面前一定要重新生成 `files.json`**，不然玩家还看见旧图。
  - 不用碰场景的计算交给手机的其他核心（`engine/beside.js`，最多三个帮手，活写在 `besidework.js` 里）：远处用的简单模型、树叶和草地的贴图、远山的林影。不许开帮手的地方照旧自己算。新画一张树叶用 `places/pictures.js` 的 `cutout` / `sheet`，它们马上给出贴图，数字算好了再填进去；所以搭场景的时候不要去读这张图里的数字。帮手的文件里不能 `import` three。
  - 搭场景占打开时间的八成，每件东西都要问几十次“离路多远”“这里能不能放”。这类函数里不要新建对象和列表，不要用 `Math.hypot`（比平方慢十倍，最后开一次根号就行），能先排除的先排除。
  - 量：`tools/load.cjs --on phone`，网址加 `?times` 会在标题页左下角列出每一步的秒数、真下载了多少；玩家在设置的“这次打开”那一行看得到总共几秒。对照：`?one` 不用 `bring.js`，`?late` 不用清单。
- **开头真的放一段视频**（`shared/reel.js`，Jerry 2026-12-27：“还不如真的放一段视频呢”）：视频盖在游戏画面上、界面下，跟着同一个钟走，放完一秒内化到游戏自己的画面。放哪段写在 `chart.json` 的 `film: { file, beats }`；和歌一样，**视频和这一行都不进仓库**，只加在私人页面里（片段在项目文件 `your-name/clips/`）。没有视频时看到的是屋顶的夜空。 **2026-12-27 起歌从视频第一秒就响**（第一章 `chart.json`：线从第 32 拍出发，`lead_beats` 把前面 23 秒都留给视频）。`film.meet`：视频最后一张里最亮的那道光叠到游戏画面里同一样东西上（位置、大小、转几度，横屏竖屏各一份），然后才化开。 **中间也能放**：加 `from`（从哪一拍切过去），`soft` 是化出要几秒，`pan` 是竖屏看哪一块。第 3 章结尾碎块落下就是这样放的（`strike.mp4`，末尾自己亮成白；怎么剪的见项目文件 `your-name/review/strike.py`）。**同一个镜头在两章里都有，改一处就要改另一处。**
- **边玩边备**（`shared/two/`，Jerry 2026-12-26：“先加载一小段时间，然后等后面边玩也边加载”）：游戏不在页面里跑，在旁边的帮手（Worker）里跑。**规矩（Jerry 2026-12-30）：点进去不定死几秒：先求演得流畅、声音和画面对得上，在这个前提下等得越短越好（现在每首大约 5 到 6 秒）；看到的永远是做好的场景（不要临时代替的画面，不要淡入）。** 所有设备都走接力：第一个只搭最前面两三个场景，搭好就能玩；后面的在旁边搭，画面一迟到就让一让（`kind`，开头那段要够长，这个让才有余地）；它的场景一站好，第二个就开始搭长一段，接过去；最后一个把整关搭好、彩排好，悄悄接到线正在的那一拍，前面的随后关掉。同时最多三个。歌也先解开头一小段就响，整首解好了在同一处接上（`engine/audio.js` 的 `more`）。打开链接就先搭第一首；停在选歌画面时，再把另外几首的开头一首一首搭好放着（`index.html` 的 `stock`）。页面只留界面、声音和手指（`two/shell.js`）。场景代码照旧写，守四条：
  - 每一棒搭到第几拍，写在 `tools/first.cjs`（`start` 是前面几棒，第一棒越短开得越快，但要撑到第二棒搭好）：要停在换景前四拍；加了、挪了地方就看一眼还对不对。设备慢的话第一棒会自己少搭一点。
  - 一个地方不能靠后面的地方才搭得对：开头一段单独搭，画面必须和整关里的一样（公共的随机数也一样）。
  - 帮手里没有页面：场景里不要用 `document`、`window` 上的东西，只有 `document.createElement('canvas')`、`new Image()`、`fetch` 图片、`matchMedia('(pointer: coarse)')` 照常能用（替身在 `two/inwork.js`）。
  - 演的时候才变的东西，照旧只由拍数和 `held()` 决定：接过去的那个是从前八拍重演过来的。
  - 内存说不到 8 GB 或者没说（iPhone）、处理器不到 4 核的设备只走两棒：最前面一两个场景，然后整关。什么时候不用它：网址里带着自检用的参数（`?two` 可以硬要）、上次在这台设备上出过事（记一个星期，或者到这一章改动为止）。那就是老样子：`main.js` 在页面里整关搭完再开始。
  - 帮手用的是打包好的一个文件（`chN/play.made.js`、`shared/shell.made.js`），`files.cjs` 每次自动做好（`tools/made.cjs`，第一次会用 npm 取 esbuild）。它们不进 git，但**要和页面一起发**；没有它们也不会错，就是老样子。
  - 开头玩完了后面还没好，就停下来等：第一个停画、只留最后一幅，显卡全给第二个（不停画的话，慢机器上要多等四倍）。试这一段：`__two.leap(60, null)`。
  - 自检：控制台里 `__two.now`、`__two.next` 是两个帮手，`__two.shown` 是接过去的时刻。
- 换幕少等：演这一段的时候，`index.html` 悄悄把下一段的文件先取好（一次两个，最低优先级，快演完就不再开始新的）。要取哪些写在 `files.json` 里，由 `node levels/your-name/tools/files.cjs` 生成。**每次更新页面前重新生成，和页面一起发**（`check.cjs` 查全部十段时会顺手生成）；平时改场景不用管它，也不用提交，免得互相冲突。漏了的文件到时候照旧现取，不会出错。自检：在页面里看 `film.ahead()`。
- 画贴图时不要先写 `g.filter = 'blur(…)'` 再一笔一笔画：每一笔都会把整幅模糊一遍，350 笔就停六秒。用 `soften(g, 2, (g) => { … })`（`models/core.js`）画完只模糊一次；不写第三个参数，就是把画布上已经有的一起模糊。
- 搭场景的生成器照常在段落之间写 `yield`；让出去用 `engine/steps.js` 的 `rest()` / `walk()`，不要用 `setTimeout(…, 0)`：浏览器每次至少拖 4 毫秒，几百次就是好几秒。
- **开始前整章彩排一遍**（`engine/rehearse.js`，Jerry 2026-12-25：“我愿意一开始的等候时间稍微长一点，以换取游戏进程的流畅”）：线按四分之一拍一步从头走到尾，镜头、影子、倒影、后期都照真的来，每一种画法只画一个三角形，然后全部退回开头。这样着色器、贴图、模型都在等候时准备好，演的时候不现编译、不送、不还。场景代码不用管，只要守四条：
  - 演的时候才出现的东西，要由拍数或 `held()` 里的状态决定（彩排时也会出现）；不要用 `setTimeout`、不要等真的点击才造。
  - 演的时候不要新建材质、几何、贴图，不要改 `material.needsUpdate`、灯的盏数、`castShadow` 的灯。倒影里要亮着的光就把 `W.sun, W.sun.target, W.hemi` 放进名单，别的灯不要加。
  - 一章全部的模型和贴图：电脑一次送完；手机能用的约 480 MB（`main.js` 的 `ROOM`）。手机装不下时（`stream.js` 的 `only`），彩排里从没画到的不送，贴图和特别大的模型全部先送，剩下的边演边送小块；玩到一半转屏，会改成边演边送全部。所以画什么、画哪一种精细程度，要由拍数和远近决定，不能看帧率。
  - 同样的数字在两个模型里只送一次（`pack.js`），同一张树皮也是（`pictures.js` 的 `surface`），所以同一种东西尽量用同一个种子、同一份做法。
  - 进度由 `main.js` 报给 `ui.loading(k, secs)`：k 从 0 到 1，全好了才到 1；secs 是大约还剩几秒（`engine/progress.js` 记得这台设备上次每一步花了多久）。
- 量卡顿：`tools/hitch.cjs --url …/ch2/ [--on pc,phone] [--beats 100-140] [--plain]` 逐帧录：哪一拍慢、慢在哪（现编译、送显卡、内存）。演的时候“programs”和“sent”应该是 0。改了共用材质或倒影就跑一遍。`--plain` 是不彩排的样子。带 `?fixed ?check ?at ?debug` 的页面不彩排，加 `?rehearse` 就彩排。
- 同一种材质用在单件和成批的东西上没关系（`engine/kinds.js`）；透明的双面材质照常写 `DoubleSide`（`engine/faces.js` 自己分两遍画，不用管）。
- 复制材质（`material.clone()`）会连它自己的着色器一起带走；要另外加东西，复制以后再写 `onBeforeCompile` 和 `customProgramCacheKey`。

## 地方（`places/`，做好的）

都是生成器：`yield* 名字(W, 开始拍, 结束拍, { … })`。没有原点，自己沿着谱面铺；段长随意。样子看 `bench/?show=名字`。

| 地方 | 选项 | 说明 |
|---|---|---|
| `templelane.js` `templeLane` | 光用 `light.home`（太阳从右后方来，台阶上才有那道斜影）；路要停在台阶脚下 | **台阶前的最后一条街**：四谷若叶、须贺町那一带的寺町小路。右边是寺院的泥墙、开着的山门、钟楼、黑松和大殿的屋顶，转角一家鲷鱼烧老铺（有人排队），再过去是上坡小巷、月租停车场、带院子的房子；左边樱花树下的砖路和白栏杆，栏杆外是山谷里的房子和远处的新宿（`real/wakaba.js` 1090 栋真楼加 `farwest.js`）；最后是小广场和长台阶（`steps.js`）：三道红扶手，台阶顶 14.4 米，长 22.3 米，山上是老树林。每点一下，最近的树抖下一阵花，有时鸽子飞起，有时钟楼的撞木荡一下。还回 `{ up(往前, 往左), foot, HT, air, L, seen }`。看法：陈列室 `?show=lane` |
| `shinjuku.js` `shinjuku` | `time: 'day' \| 'dusk' \| 'night'`，`gate`（大路口在这一段的几成处，默认 0.6），白天可以加 `puddles: 0.9`（阵雨刚过，路面是干的，低处留着水洼，映出云、高楼和行人）和 `until`（镜头只待到哪一拍，过了就不用再画倒影） | 新宿，照真实地理搭：路口拐角的圆弧大屏幕楼，左边一排杂居楼，右边水泥高台上一大片铁轨和来回的电车，铁桥下面过大路，对岸是都厅双塔和西新宿的高楼，尽头是代代木带钟的尖塔（都来自 `landmarks.js`）。每点一下，三块屏幕换一幅画。白天配 `light.yard`，黄昏（雨后，路面有倒影）配 `light.magic`，夜里配 `light.cityNight`；从左前方照过来的光都行，`light.noon` 会让楼面背光。看法：陈列室 `?show=shinjuku`、`?show=shinjukudusk` |
| `day.js` `shinjukuDay` `dayKeys` `day` `DAYVIEW` | `from`、`to`（从哪一拍过到哪一拍），`pace` 改快慢 | **新宿铁轨边的一整天**：镜头不动，十拍左右从清晨过到深夜。太阳和影子扫过街面，云跑，电车一趟接一趟，红绿灯换，傍晚窗子一扇扇亮。地方写 `place('day', T.DAY, dayKeys(from, to), (W) => shinjukuDay(W, T.DAY, T.NEXT + 2, { from, to }), { early: 1 })`，镜头写 `LEVEL.still = [{ from, to, ease: 3, ...DAYVIEW }]`（横竖屏各一个机位）。`day(k)`（k 从 0 到 1）给出这一刻各种灯亮多少，自己加的东西也能跟着走。看法：陈列室 `?show=shinjukuday` |
| `schoolroof.js` `schoolroof` | `left`、`right`（屋顶多宽），`hut`，`people`，`bearing`（287：正前方是哪个方位），`before`（屋顶往身后铺多少米；超过 40 米就自己摆上长椅、花箱、太阳能板和学生，地上漆着给直升机看的校名） | **学校屋顶的午饭时间**：水泥板、铁丝网和它的影子、楼梯间上的水箱、蓝长椅、便当、鸽子。学校是编的，景是真的：从新宿御苑东头越过树顶看代代木的钟楼、都厅和西新宿。配 `light.lunch`，机位用长焦 `{ sky: 0.4, turn: -8, far: 2, fov: -14 }`。看法：陈列室 `?show=schoolroof` |
| `cafe.js` `cafe` `TERRACE` `PLAN` | `at`（咖啡馆在街上的第几米），`people` | **东京街角的咖啡馆**：砖楼底层、绿白条的雨篷、折叠门推开，门前木露台、大理石小桌、遮阳伞、粉笔菜单；旁边是花店、旧书店、面包房（店名全是编的）。前四下点击撑开四把伞，之后每点一下端上一样东西。配 `light.terrace`，机位用 `TERRACE`。`PLAN` 是桌椅的平面图，`spot(桌, 椅)` 给出坐下的位置，`cafe()` 交回的 `at(x, z)` 换成世界坐标：要放自己的人物就用这两个。自己这一边有一处空着（小广场），低低的太阳从那里照进来，皇冠那个拐角就在光里；对面的房子只有一层，露台才晒得到。看法：陈列室 `?show=cafe` |
| `littlesquare.js` `littleSquare` `crownsOf` | `from to`（街上的第几米到第几米），`front`（离路中间多远），`depth`，`lay`（街的地面，楼影才接得上），`crowns`，`rest`（谁坐着） | **一排房子中间空出来的小广场**：砖地、老榉树、绕着树干的一圈长椅、树篱、自行车挡、立钟、饮水台。先问 `crownsOf(W, F, [[u, s, 大小], …])` 哪几棵树能站（不挡路、不挡镜头），它们的 `.shade` 交给街的 `sunMap`。窄街里的太阳几乎都从这种空处进来：**想让哪一段路亮，就在它朝太阳的那边留一个空** |
| `stationfront.js` | `trough(季节, i)` `glories(i)` `king()` `phoneBox()` `letterBox()` `quarterMap()` `papers()` `board(i)` | **车站前、店门口的小东西**：石头花槽（`'spring'` 郁金香，`'summer'` 鼠尾草和金盏花）、牵牛花盆、将棋王将石座、绿电话亭、邮筒、街区地图、杂志架、折叠立牌。都朝 +z，和人一样大；上面的字共用一张小图，影子只由大块的面来投，可以放很多 |
| 街上的小东西 | | `florist.js` 卖花的手推车 `flowerCart()`、铁皮桶里的一束 `bunch(k, r, x, y, z, { kind: 'daisy' / 'rose' / 'tulip' / 'spray' })`、花店门口的架子 `flowerRack`；`cloth.js` `canvas()` 太阳照过来会透亮的布（雨篷、伞、旗）；`hedge.js` `climber({ w, h, turn })` 爬满半面墙的藤；`streetside.js` `figures('30', …)` 写在路面上的限速数字；`busker.js` `busker(W, x, z, ry, { crowd: 9 })` 街头歌手，带吉他、麦克风、小音箱和打开的琴盒，还回围着听的人，交给这个地方自己的 `crowd`。杜鹃用 `azalea({ bloom: 0.62 })`：花之间要看得见叶子，开满了像一团粉色的球 |
| `cafelogs.js` `cafelogs` | `people`，其余参数同 `town` | **糸守的原木咖啡馆**，和上一行是一对：同一张 `PLAN`、同一个机位 `TERRACE`，露台落在画面同一处。它自己把小镇（黄昏）带来，不用再叫 `town`。湖边架起来的半圆木平台、原木片桌子、树墩凳、手写的“カフェ”牌子、旧灯泡；每点一下锯一刀，或者落下一张桌子和它的凳子。配 `light.gold`。交回 `at(x, z)`、`turn`、`saw`（锯木人站哪、朝哪），放自己的人物用。看法：陈列室 `?show=cafelogs` |
| `realtown.js` `realtown` | `eye`、`up`、`bearing`、`ahead`、`lit`、`on` | **真的东京**：把 `maps/*.js` 里的真楼放到背后，位置、高低都是真的，远处按视线收拢，看起来不变；有名的几栋自动换成 `landmarks.js`。换一个地方看：`maps/plateau.py view`，用法在它的文件头 |
| `railyard.js` `bed` `rails` `trainsOn` | | 一片真铁轨：碎石、枕木、磨亮的轨面、草；`trainsOn` 是来回的电车，窗和车灯跟着 `glow` 亮。样子看 `shinjuku.js` |
| `signals.js` `signals` | 灯每一两拍变一次，车流不断（`rushhour.js`：先排好所有车的时刻，凡是会碰到线、碰到别的车、挡住镜头的都不放进来）。`apart: [[u, s, 几米], …]` 不让路人靠近的地方，`hour` | 新宿西口警察署后面的路口，照真的搭：地块、路缘、标线、圆梁、树都量自实测图和航拍，1.9 倍大，**全都站住不动**，线从近处街角走上斑马线，从圆梁底下斜穿过去。深夜、日出、正午一路过去，夜里路是湿的；天亮以后是雨后清晨：太阳从两栋高楼中间低低地照过来，长影子，水洼照着天。写法 `place('city', B0, ringKeys(B0 + 1, 47.5), (W) => signals(W, B0, B1 + 2, { change: 36.3 }))`，机位写在各章的 `VIEWS`（样子看第 2 章）。还回 `{ at, RY, put, home, beam }`。点一下什么都不闪 |
| `footbridge.js` `footbridge` | `time: 'dusk' \| 'snow'`，`avenue`（铁轨在这一段的几成处，0.5），`path: false`（没有点击的安静段，不画黄色的路），`south`（桥南头的远景，黄昏默认有，雪天默认不搭） | 信浓町站前的天桥，照真的搭：路就是桥面，桥栏外四条铁轨和首都高速并排伸向远处，尽头是带钟的尖塔和西新宿，左边是外苑的老树。落日或者下雪。配 `light.bridgeDusk` 或 `light.bridgeSnow`，机位 `shot('bridge')`。顺着桥面往南看（`aoyama.js`）：桥头的楼梯和电梯，外苑东通り两边的树，真的青山双塔和六本木，路的尽头是亮着灯的东京塔。人放在桥的远侧（`right(u) - 1.5`），近侧会挡线。还回 `{ at, len, left, right, RY }` |
| `exits.js` `exit` | `place: 'sendagaya' \| 'south'`，`hall`（闸机在前方几米），`wet`（0.7），`spring` | 雨刚停的两个车站口，照真实照片搭，四周是实测的真楼。`southexit.js` 新宿南口：一长排浅色站房、绿字站名、宽大的闸机厅、白色天桥，铺地像镜子。`sendagaya.js` 千驮谷：高架公路从头顶扫过，影子里亮着灯的小站房、方钟、黄带电车。同一个站前有两个时候：`spring: true` 配它自己的 `STATIONSPRING`（四月上午，樱花、郁金香，高架下面影子很深），不写就是八月早晨，配 `STATIONSUMMER`（低低的金色太阳照进高架下面，牵牛花、上学的人）。每点一下开一扇闸门，脚下溅起水（春天还扬起花瓣）；线快到时鸽子飞起来。还回 `{ at, len, RY, X, face }`。**南口的夜里**：`place: 'south', time: 'night', hall: 60`，光用 `southexit.js` 里的 `SOUTHLIGHT`：绿色站名、海报、检票大厅都亮着，马路对面是照实物搭的巴士总站，路尽头是新宿公园塔，车靠左走。样子：第 2 章 402 到 410 拍 |
| `keyakizaka.js` `keyakizaka` | `seed` | **六本木榉树坂的夜里**：雨后的坡道，两排被路灯照亮的榉树、街旗、店面，尽头是橙金色的东京塔，天桥上站着看塔的人，灯光都倒映在路上。天桥往后是实测的真楼。配同一个文件里的 `KEYAKILIGHT`，那一行写 `{ early: 1, soil: true }`。样子：第 2 章 383 到 392 拍。还回 `{ at, put, len, RY, KERB, BRIDGE }` |
| `moatdeck.js` `moatdeck` | `seed`，`people` | **外濠，夏末的傍晚**（饭田桥到市谷之间，照真的搭，店是编的）：水边的木栈道，白栏杆上一盏盏圆灯，灯串底下坐着吃饭的人，尽头是立在水里、亮着灯的老船屋咖啡馆；对岸树脚下黄色和橙色的电车开过，全都倒映在水里。**每点一下，栏杆上往前亮一盏灯。** 配同一个文件里的 `MOATLIGHT`，那一行写 `{ early: 1, soil: true, gone: 0.6 }`；机位要稍微偏左，看着水（第 2 章 `level.js` 的 `MOAT`）。样子：第 2 章 368 到 375 拍。还回 `{ at, put, RY, EDGE }` |
| `avenue.js` `avenue` | `seed`，`people` | **西新宿的中央通り**，照真的搭（冬末，雪后第二天，太阳刚从都厅两座塔中间升起来）：右边一整面玻璃大厅照出街景、行人和天，尽头过一座桥是都厅。配 `AVENUELIGHT`（同一个文件），机位先 `shot('front')` 再 `shot('low')`。`glass.show(东西)` 让它也照进玻璃，`glass.only(东西)` 只在玻璃里看得见。还回 `{ at, put, len, left, right, WALL, KERB, glass, trees }` |
| `moat.js` `moat` | `right`，`ground`，`lit`，`air` | 四谷的坡顶，从护城河沟里的站台抬头看：棕砖的椭圆教堂、旁边的尖钟塔、白色的大学楼，后面是实测的麹町。接在 `station.js` 后面：`yield* moat(W, lay(B0, B1), { right: 70 })` |
| `pocketpark.js` `pocketPark` | `x z ry`（靠景的那一边的中点，往哪边进去），`w d`，`name`，`hedge`，`trees` | **街角小公园**：东京每个街区坡边都有的那种。踩实的沙地、秋千（一个座位还在晃）、滑梯、弹簧木马、沙坑、饮水台、立钟、朝着景的长椅、沿栏杆一道修过的树篱。离线五米以上，光跟着那一章走 |
| `farwest.js` `farwest` | `x z a`（从哪里往哪看），`d`（多远），`y`，`k`（一米多大），`lit on air snow tone`，`wide`，`only`，`feet` | **天边的西新宿**：带钟的尖塔、都厅双塔、蚕茧、三井、裙摆大楼，按从东边看过去的真实角度站着，脚下是真楼。白天、夜里、下雪都行，整套几万个三角形。任何看得见东京天边的画面都用它。用法看 `tokyo.js` 的 `stairs`、`ch1/level/p_roof.js` |
| `skyline.js` `towers` `Blocks` | `towers(W, [[x, z, 宽, 深, 高, 转角], …], { lit, name, s })` | 三十米外到十公里外的楼，全在一次绘制里：九种外墙，窗洞有深浅，楼顶有机房、水箱、招牌。`s` 是一米多大：近处 1，远处 0.5 到 0.7，窗子才不会太大。`Blocks` 用来一栋一栋自己搭 |
| `realcity.js` `real`、`real/*.js` | `real(W, 一块, F, { but, keep, paint, high, k, y, lit, on, air })` | **真的街区**：政府实测的每栋楼，位置、高低、外墙颜色都是真的。已经切好六块：西新宿 `west`、中央通り `chuo`、新宿南口 `south`、千驮谷 `sendagaya`、四谷 `yotsuya`、青山到六本木 `aoyama`。要新的一块，用 `tools/plateau.mjs` 切，见 `real/README.md` |
| `highrise.js`、`metropolis.js`、`rooftop.js` | | 站在脚下抬头看的摩天楼（窗框和竖肋真的凸出来）；从高处看的整个东京（真的路网、铁路、河、公园）；高楼的平屋顶（积水、栏杆、空调、水箱）。`rooftop(…, { flats: { gate: [左, 右] }, wash: -1, wet: 0, lit: 0, hut: 0 })` 是公寓楼的屋顶：透空的栏杆，线从开口出去，晾着的床单和被子、花箱、躺椅，楼梯间在镜头后面投下影子。**从屋顶看城市要分三层**：近处屋顶有一片阴影，中间最亮，远处越远越淡：`metropolis` 的 `clouds: 0.8` 让云影落在城市上、光从云缝里斜着漏下来（看第 1 章 107 拍，配 `gain: 2.6`、`air: 0.55`）；`air` 写 2（大于 1 就是雾色从多近开始，2 就是近一倍），太阳低低地从侧后方来（y 大约是水平距离的六成），主角的塔两边各空出一栋楼的宽度，天上只留一大朵云。样子看第 1 章 131 拍 |
| `crossroads.js` | | **宽马路和路口用这个铺**：`track` 顺着路中线的一条路（问哪里、朝哪边），`plate` `kerbs` 一块块人行道和路缘石，`Marks` 斑马线、停止线、车道线，`Pools` 一次把几十盏路灯照在地上的光画好（不跟着点击变）。地块从 `real/*-ground.js` 来。样子看 `signals.js`、`omekaido.js` |
| 东京的零件 | | `kerbside.js` 细杆红绿灯、只给行人的灯 `walkLight`、路灯、自行车、公交站牌、花岗岩路缘；`citybus.js` 东京的公交车（`cityBus({ band, night, no, to, ad })`：前后门、线路灯牌，夜里车窗亮着、看得见坐着的人）；`letters.js` 站名立体字；`neon.js` 楼顶招牌字；`gates.js` 闸机、售票机、指示牌、`cloths` 墙上的长幅（图在 `tex/src/hall.cjs`）；`rails.js` 铁轨、高速、跑动的电车和车流（`trains` 的 `tracks` 写每条轨道离中线几米、`rail` 写轨面多高，就能放到别的铁路上）；`snow.js` 落雪、冬天的树、`bareKeyaki`，`underSnow` 给一件东西顶上盖雪、`drift` 顺着一条边积起来的雪（栏杆顶、路缘）；`hedge.js` 修剪过的树篱和伸进画面的枝叶；`mirrorglass.js` 照得出街景的玻璃墙；`damp.js` 会慢慢干的湿路（`damp(材质, 湿, { dry: 1 })` 只留水洼，别处是干的；`{ slush: true }` 压脏的雪泥不反光，车辙还是湿的）；`city.js` 的 `wires(…, { near: 6 })` 电线在镜头前 12 到 6 米淡掉，不会横在画面里，也不会断在半空；`roundbeam.js` 圆形信号灯梁。用法都写在各自的文件头 |
| `shibuya.js` `shibuya` | `time: 'day' \| 'dusk' \| 'night'`，`cross`（路口在这一段的几成处，默认 0.5） | 涩谷，照真实地理搭（2016 年的样子）：五组斑马线，只有一组是斜的；对面是玻璃楼，大屏幕下面一排看得见人的咖啡窗；岔路口立着银色圆筒楼；几条街都从谷底往上爬，右边是铁路高架。玻璃楼和广告楼之间是**中心街**（`centergai.js`，照真的搭）：白管子弯成的门、写着街名的灯柱、一整条砖路、敞着门的店，最后是岔路口那栋切角的石头楼；路过了路口就直接走进去。路两边那两组斑马线上的人会走。招牌自编。白天配 `light.crossing`（太阳在左后方，前面一朵大积雨云），夜里配 `light.cityNight`；镜头用 `{ sky: 0.47, turn: 2, far: 1.5, fov: 12, line: 0.76 }` 最好看，至少给 20 拍。还回 `{ at(往前, 往右), len, cross }`。黄昏是雨后的，配 `light.magic`（陈列室 `?show=shibuyadusk`） |
| `cityskin.js` | | 楼的外皮，一种材质管全部：瓷砖、墙板、玻璃（映天、看得见屋里）、店面、大屏幕、招牌；`sunMap / shaded` 让楼的影子落在整片街上，`{ leaves: [[x, z, 多宽, 多高]] }` 再加上树荫的碎影。影子的边是直的、干净的（12-25 改），地图粗一点（每米两点）也不会有锯齿。图在 `tex/*.webp`，**打包可玩版时要一起带上**。`glow: { value }` 让整栋楼的招牌跟着时间亮灭；`own: [图, 图, 图]` 最多三张自己的图；`sheer: true` 是看得进去的玻璃（配 `lookin.js`） |
| `blocks.js` | | 搭楼：`tenants`（杂居楼）、`office`、`foot`（店面）、`roof`、`framed`、`hanging`、`stair`、`machine`。人有 3.5 米高，所以一层楼 5.2 米、底层 7.2 米，别再用 3.5 米。成排的房子给 `tenants` 传 `snug: beside(place, x, 进深, 下一栋高, 上一栋高)`：挨着邻居的那面是素墙，外楼梯和空调不会插进隔壁（`streetside.js` 的 `row` 已经带了） |
| `shopfronts.js` `openShop` | `sort`（`CAPSULES` 扭蛋 `SHOES` 鞋 `VINTAGE` 旧衣 `CHEMIST` 药妆 `BURGERS` 汉堡 `CLAWS` 娃娃机 `FRUIT` 水果 `FACES` 大头贴），`from`，`cloth`，`out`，`open`（开在转角：那一头也敞着） | **敞着门的店**：没有玻璃，里面三面货架、一排灯，货摆到街上来（扭蛋机、衣架、水果箱、写着价钱的花车）。画在房子自己的 `Skin` 里，不多花一次绘制。同一个文件里还有招幌旗 `nobori`、立牌 `standing`、雨篷 `awning`。材质要写 `skinMat(sm, { own: STREET })`。样子：第 4 章 62 到 71 拍 |
| `lookin.js` `cafe` `books` `back` `end` `guests` | 一格一格地画：`y`，`top`（地板和天花板），`o`（玻璃在哪），`deep`（后墙在哪），`lit`，`busy`（坐了几成人） | **看得进去的屋子**：窗后是真的房间和真的路人，不是贴图。两种：沿窗坐着往下看的咖啡馆（吧台、高脚凳、吊灯、杯子、电脑），和书店（新书摆在橱窗里，后面是书架和分类牌）。只给紧挨着线、或者占画面中间的房子用；别处的窗照旧用 `cityskin.js` 的 `CAFE`、`SHOP`。屋子画在房子自己的 `Skin` 里，玻璃是另一个网格：`skinMat(sm, { sheer: true })`，不投影、不进倒影。人最后用 `guests()` 一次放好，也可以把 `seats` 直接并进那一处自己的 `crowd`（少几次绘制）。两种都有 `door: true`：这一格是门（咖啡馆是带铜把手的木门，不放吧台）；书店的 `plate` 是门上那条字（默认是涩谷那家的店名，别家写 `null`），`poster` 是橱窗里挂哪张（0 是八月新书，1 是红伞，`null` 不挂）。样子：涩谷路口的玻璃楼（第 4 章 62 到 67 拍，第 2 章 352 到 359 拍），中心街汉堡店的二楼，千驮谷站前的书店和老咖啡馆（第 4 章 177 拍，第 2 章 312 拍） |
| `landmarks.js` `docomo` `tocho` `tokyoTower` `moriTower` `mitsui` `sompo` `cocoon` `parkTower` | `lit`（0 白天 … 1 夜里，亮多少窗），`air`（远处的空气盖多少，0.8） | 东京一眼认得出的八栋楼，照实物的样子和高度做：代代木带钟的尖塔、都厅双塔、东京塔（`gold: true` 是夜里从塔里透出来的橙金色灯光）、新宿公园塔（三座尖顶是玻璃的，夜里从里面亮）、六本木森大厦、带大斜撑的黑楼、下摆张开的楼（白壳夹深色楼体，常被说像 PS5）、蚕茧大厦（先放进了新宿，Jerry 还没看过；文件里 `COCOON = false` 就从所有街景里拿掉，别处要放也先看这个开关）。单位是米，原点在地面中心，正面朝 +z，每栋一个网格、不到 7000 个三角形，自己缩放。不带影子。看：陈列室 `?show=landmarks`；单看一栋、和照片比：`?show=building&one=cocoon&turn=0.5` |
| `streetside.js` | | **新做一条东京的街从这里开始**：地面（柏油、两种铺地、旧标线，干的接楼影，湿的有倒影）、一排排楼 `row`、停着的车 `parked`、行道树 `zelkovas`、天黑后橱窗会亮的自动售货机 `machines`、这个地方的太阳 `sunOf`、镜头离得多近 `eyeAt`（树冠至少留 18 米）。用法写在文件头，样子看 `shinjuku.js`。湿地面用 `damp.js` 的 `damp(材质, { value })`：倒影拉成长条，不碎。晴天只留几汪映着天的水：`{ dry: 1, rim: 0.28, clear: 0.5, size: 0.6 }`，`where` 写哪里淋得到雨（屋檐、高架下面是干的）。水洼要放在路的正前方才映得到天，放在旁边只映到暗处，看着像脏 |
| `streetkit.js` | | 日本街上的东西：`signal`（`to: [直行, 左, 右]` 是蓝牌上的路名）、`lamp`、`guard`、`car`、`lorry`、`vending`、`boxes` |
| `tex/src/` | | 广告和招牌的画法，牌子全是编的。改了就跑 `node make.cjs 字体文件夹`（@fontsource 的开源字体） |
| `tokyoparts.js` | | 东京几处共用的零件：大屏幕、出租车、公交车、招牌、路面箭头、井盖、行道树，还有跟着路线宽窄变化的街道 `frame()` |
| `station.js` `station` | `name`（默认四谷），`shut`（从第几拍起每点一下关一扇门），`goes`（第几拍开走），`seed` | 早高峰的四谷站：站台在旧护城河的沟里，两边石墙、草坡、树，红条的地铁从桥上过。右边停着橙条电车，每点一下开一扇门、挤出两个人，然后一扇一扇关上、开走。站台顺着整段折线放，路再折也在站台里。配 `keys: [[B0, ...PLATFORM]]`（同一个文件），机位 `shot('side', { sky: 0.38, line: 0.76, tall: 0 })`。`lay(B0, B1)` 给出站台的坐标 |
| `cars.js` `trains` | `time`，`beside`（旁边再来一列），`see`（两边隔窗看见），`open` `stop`（第几拍到哪一站开门），`aside`（到这拍为止左墙拿掉，从左边往里看），`swap`（换成对面那列车里），`riders`，`next`（下一站的字），`hold: [从, 到]`（路离墙 1.9 米以上的一段），`ceiling`（天花板的明暗），`prints`（广告自己有多亮：1 是平常，太阳很强的车厢里 0.3，不然满墙广告比路还抢眼），`bright`（路自己发的光：车厢的阴影里 0.4 左右，黄色才是黄的），`shafts`（早晨从窗里斜进来的光束，0.1；太阳要低，17 到 20 度），`outside`，`seat` `stripe`。全部写在文件头 | 电车车厢，用两种看法都成立：镜头低于 6.5 米就在天花板下面，看得见灯、风口、吊着的广告；更高就像看玩具屋，天花板自己不见。太阳只从窗进来，照在地上、座位、人身上，外面经过的柱子和树会挡一下。路要大致朝一个方向走，左右各 4 米以内。例子：第 4 章 `level.js` 146 到 178 拍（两列车并排）、`ch4/level/packed.js`（早高峰，挤满人） |
| `models/railcar.js` | `flank()` 近看的一侧，`stopped(n)` 停着的一列、每扇门单独开（`{ entry: true }` 只要一张脸，给镜头从门里走进去用），`aboard()` 窗里坐着站着的人（画的），`rowCar(0 \| 1 \| 2)` 加 `rowMat()` 远处的整节车（250 到 500 面，中间、带受电弓、车头） | 银色通勤电车的外形，真实米数，放大 1.8 倍用 |
| `models/ceiling.js`、`models/onplatform.js` | `ceilingGeo overGeo lowGeo foldsGeo endGeo`；`new Stand(种子)`，往上放 `post vending bins notices hang clock name bench mark`，`eave(n)` 头顶的站台棚 | 车厢天花板那一套（灯、风口、扶手、吊着的广告、门上的显示屏、车头的长窗）；站台上的东西（售货机、告示板、挂牌、紧急按钮、长椅）。店和牌子都是编的，没有铁路公司的标志 |
| `models/shop.js` | `new Goods(种子)`，往上放 `shop(b)` `stall(b)`，最后 `b.mesh(L, 名字)`；`KEEPER` 是店员站的地方 | 大厅里的小售货亭（饮料柜、报纸、杂志、饭团）和旁边的花摊，单位是真实的米，摆的时候放大 1.8 倍。`vase(b)` 是花店门口的大瓷瓶，返回每根枝子插的角度和长短（枝子用 `cherryBough`）。店名、报刊、饮料都是编的，印的东西在 `places/tex/src/kiosk.cjs` 里画。摆法照 `ch4/level/concourse.js` |
| `models/platform.js` | `canopy board nameSign seats bin kiosk stationHouse platformMat` | 站台上的东西：顶棚、电子屏、站名牌、椅子、垃圾桶、小卖部、带钟的站房；`platformMat` 是画着黄线、排队线和顶棚影子的地面 |
| `indoor.js` `indoor` | `at ry wall`（窗在哪面墙）`pane`（窗洞）`sky k amb`，`lamps`（每盏灯是一个光锥）`boards`（挡在灯旁边的板），`rows`（一排同样的灯：`at` 第一盏、`step` 到下一盏、`n` 至少 2），`share: [天光, 太阳]`（这个地方自己的光有几成照到屋里的东西，默认都是 1），`bounce: [{ rect: [u0, u1, s0, s1], colour, k }]`（太阳照亮的地面把光反回墙和天花板；写 `y: 离地多高` 就是高处一块亮的地方往下照，屋顶的玻璃），`beams: { …, roof: { y, panes, k } }`（从屋顶玻璃落下来的光柱） | 屋里的光：离窗越远越暗的天光、台灯、桌面上窗的倒影。`L.lit(材质)`、`L.mesh(kit.geo())` 让东西站进这种光里；人和线只认这个地方自己的光，不认屋里的灯：全靠灯照的大厅，把 `keys` 的光调到人好看，再用 `share` 让墙和东西少吃一点。摆完以后 `yield* L.settle(桌面, 东西)` 算出每件东西的软影子（地板也行，`rays: [14, 3]`）。`beams: { panes, colour, k, far }` 让空气里看得见斜光（每帧 `L.sun(LOOK.uLkSunD.value)`），`L.glass(几何)` 是窗玻璃，`L.dust(W, …)` 是光里的灰尘。太阳另由 `W.window` 照进来：`paint` 自己画窗格，小房间再给 `mid: [x, z], wide: 20`，影子边缘才清楚 |
| `models/study.js` | `new Desk(种子)`，往上放 `books pile mug penCup armLamp cardModel fileBox roundClock laptop phone potPlant roll can …`，最后 `d.mesh(L)` | 桌上的东西，单位是分米。书名和印的字都是编的；用法照 `ch4/level/flat.js` |
| `sketches.js` | `SHEETS[n]`（湖、鸟居、小镇、梯田、系红绳的背影、湖边的路），`PINNED` 里的几座高楼 | 泷的铅笔画，由我们自己的场景转成（`tex/src/pencil.py`）。场景大改以后重拍一遍再跑 |
| `classroom.js` `classroom` `LESSON` | `x z`（地板正中），`k`（1.8），`empty`（桌面留空的座位 `[列, 排]`），`out: false`（窗外不要湖和山），`seen`（在屋里的拍数），`after`（放学以后：桌面收干净，椅子推进去，只剩她的书包），`lake`（湖在哪一边，弧度），`trees: false`（窗前不要树），`mood`（换一个钟点的光） | 糸守高中的教室，九月下午三点四十三分：三扇大窗、斜光、窗格的影子、会动的窗帘、光里的灰尘，窗外是同一个圆湖。黑板上是“黄昏時、誰そ彼、かたわれ時”。+z 朝黑板，+x 是窗，不能转。配 `keys: [[0, ...LESSON]]`。还回 `seat(列, 排)`、`desk(列, 排)`、`board`、`curtain`、`L`（自己的东西用 `L.lit(材质)` 站进这里的光）；镜头退到后墙外面时后墙自己消失。看：陈列室 `?show=classroom`，或直接看 `mid1` |
| `herroom.js` `herroom` `hers` | `x z ry`（门口正中、往里看的方向），`k`（15），`shut`（纸门先关多少），`lit`（右半扇窗先透进几格阳光），`bed: [x, z, 转角]`（床在哪，单位分米；别放在线头要走的那一侧，被子有 1.5 米高，会挡路），`seen`（在屋里的拍数） | 三叶的房间，清晨：十二张半榻榻米、整面纸窗、窗下的书桌、挂着的制服、转着的电风扇、床边的手机。放大 15 倍，线是榻榻米上的一根细线，路用 `kind: 'sash'`。屋里的东西按分米摆，`H.at(X, Z)` 换成场景里的位置。配 `keys: [[B0, ...hers(ry)]]`，`hers(ry, { cool: 0–1 })` 更清冷。还回 `open()` 拉门、`more()` 多透一格阳光、`ring()` 手机响、`pull()` 灯绳晃。例子：`ch2/level/hers.js` |
| `daybreak.js` `daybreak` `daybreakLight` | `b`（线停下的那一拍，等于 `chart.json` 的 `stop_beat`），`ahead`（门在前面几米，5），`dawn: [起, 止]`（太阳从哪一拍升到哪一拍，不写就是已经升起），`k`（12），`seen` | 第一首歌的最后一幕：三叶家一楼关着的四扇纸门，天亮了，门缝里一线光落在榻榻米上，枝上两只麻雀。门横在线的正前方，线停在门缝前。配 `keys: [[起, ...daybreakLight(ry, 0)], [止, ...daybreakLight(ry, 1)]]`，`ry` 是线走的方向。例子：`ch1/level/places.js` 的 `wake` |
| `models/herthings.js` | `new Hers(种子)`，往上放 `herDesk onDesk whiteShelf chest lowTable cushion uniform violet spindleChair bear telephone fanFoot fanHead …`；床上的东西是 `futon pillow cover` | 她屋里的东西，单位是分米。被子是当布算出来的（`src/cover.mjs`），布料是 `herroom.js` 的 `bedding(名字)`；`lowTable(d, { c, leg })` 可以换木头的颜色 |
| `models/school.js` | `new Things(种子)`，往上放 `openBook openNote shutBook pencilCase pen bag lectern bellBox wallClock framed chalk readers cosmos cubbies broomLocker`，`pin(…)` 贴纸；桌椅是 `deskTop deskFrame chair` 加 `topMat`，成排放用 InstancedMesh | 教室里的东西，单位是分米。课本、告示、黑板都是自己画的（`tex/src/school.cjs`），书页上是《万叶集》的和歌 |
| `models/ondesk.js` | `pencil`（一头红一头蓝）`leadPencil rubber sharpener textbook pencilCase rulerGeo flagGeo`，铅笔屑 `curlGeo(第几种, 漆的颜色)`，橡皮屑 `crumbGeo` | 课桌上的东西，近到能看见木纹，单位是厘米，放大 3 倍用。料子：`linen()` 麻布，`thin()` 透得过阳光的薄片。用在第 2 章开头（`ch2/level/lesson.js`）；书和橡皮上的字是自己画的（`ch2/level/tex/src/prints.cjs`） |
| `trattoria.js` `trattoria` `DINNER` | `k`（1.8），`seed`，`guests: false` `staff: false`（自己放人），`answers: false`（打点自己接，叫 `H.on(拍)`） | 泷打工的意大利餐厅，晚上：两层高的大厅，左边吧台、绿凳子和一整面酒柜，右边回廊下的白桌布和拱窗、窗外是蓝色的街，尽头是明亮的开放厨房、旋转楼梯和门。路要一段斜着往前的密密小锯齿，最后接一段长直路出门；走道左右各 4.5 米没有硬东西。配 `keys: [[B0, ...DINNER]]`。每点一下点亮下一支蜡烛，每三下厨房递出一盘菜。还回 `taki` `okudera`（留给两个人的位置 `{ x, z, ry }`）、`at(X, Z)`、`L` |
| `models/trattoria.js` | `new Goods(种子)`（比 `Desk` 多了 `pin disc glass light set`），`laid` 摆好的一桌、`chair stool clothTable roundTable bottle chandelier sconce globes railing winding drape lemonTree reception coatStand oven rack` | 餐厅里的东西，单位是分米。招牌、菜单、海报、画都是自己画的（`tex/src/trattoria.cjs`） |
| `town.js` `town` | `time: 'morning' \| 'dusk' \| 'festival' \| 'night'`，`lake`（湖心在第几拍旁边） | 小镇的下坡路，右边是圆湖。还回灯的清单 `OUT`。`out: 拍`：山上变电所一闪，全镇的灯都灭，之后点亮的灯笼仍然亮；`out: 'already'` 一开始就黑。`people: false`：灯笼和摊子都在，一个人也没有。`torii: false`：不放大鸟居。`hall: 拍`：路左边台阶上的镇公所，`T.hall.userData.open()` 开门，灯光照下来；`office: false`：这一段路边没有镇公所，它的位置上是两座老屋 |
| `guardrail.js` `guardrail` | `runs`（一串或几串 `[x, z]`），`side`（1 路在它左边，-1 在右边），`ends: false` 两头不卷 | 乡下路边的**波形钢护栏**，照电影：两道棱、七米二一块、接缝和螺栓、锈、圆立柱。`const G = guardrail([点], { side: 1 }); W.add(G.ribbon, G.x, G.z); W.many(G.posts, G.at)`。上沿 1.22 米，下面那道棱正好和线一样高，碰撞才认得出整条。比白路暗：夜里别给它加光。第 3 章的 `railing(W, edge(…), s)` 就是它 |
| `lane.js` `oldRoad` | `oldRoad(L, b0, b1, { edge, colour })`，`edge(x, z, { b, r })` 是到路边还有几米（小于 0 就在路上） | 村里的老柏油路：铺过几回、补过几块、挖过一条水管又填上，裂缝很淡，边上碎了、长了青苔。路边的弧线由 `edge` 决定，和草地用同一个，所以两边对得上。放在高 0.012 米，白路盖在它上面。只要路面本身、不要草边，用 `strip(一行行的 [左边 x, z, 右边 x, z, 左边离路中线几米, 右边几米], 颜色)`：第 3 章干的湖边路（`vista.js` 的 `tarmac`）就是它 |
| `models/shore.js` | `lampPost()`（木灯柱，顶上有个小两坡屋顶，照电影湖边那种，4.6 米，不发光）`nets(i)`（晾着的渔网）`floats(i)`（一串玻璃浮球）`boxes(i)` `oars(i)` `buoys(i)` `coil(i)` `bollard()`（系船的铁桩）`drying(i)`（晒鱼架）`rowboat(i)`（四种木船，`rowboat.eye` 是系绳子的地方） | 老渔村岸边的东西，第 3 章的船屋（`ch3/level/boats.js`）用。都是现成的一份：摆第二次先 `clone()`；`i` 换一种 |
| `crater.js` `crater` | `time: 'noon' \| 'rain' \| 'dusk' \| 'autumn'`（秋天配 `light.gold`），`brook`（第几拍过小溪），`mouth` | 坑底：绿草、水、水里平石头、大石头上一棵树。还回 `{ C, pool, H }` |
| `rim.js` `rim` | `tree`（树在第几拍旁边），`rain` | 坑沿：光秃的褐色岩脊，左边云海，右边整个大坑，坑底绿草、一圈水、中间一棵树。时刻跟着光走：brink（黄昏前，天从深蓝到淡紫到奶黄）、gold、twilight、afterglow、festival，雨天用 mist。多长都行。**要看见整个坑，配 `...shot('brink')`**：从坑外往里看，线贴着近处的坑沿走。沿着走用 wide。大太阳下写 `tilt: 0.25`：碎石几乎不歪，不然岩壁上一块黑一块亮，像迷彩。`until: 拍`：下一个地方已经盖过来了，这里的云海从那一拍起收掉，不然云头会从下一处的地面里冒出来 |
| `crest.js` `crest` | `crest('dusk')` 或 `crest('noon')`，给出 `{ heath, lay, grown, surge }` | **坑沿第 2、3 章是同一个地方，别再各做各的。** 三步：`const R = yield* rim(W, b0, b1, { tree, autumn: true, heath, lay })`（草地的颜色和一块块石板路），`yield* grown(W, b0, b1, R, { cairns: [[拍, 边, 大小], …], rocks: [[拍, 边, 转, seed, { long, high, deep }], …] })`（草、石堆、裂开的大石），`surge(W, R, { … })`（云从对面山沿翻过来往下流）。换个钟点就在 `HOURS` 里加一行颜色，形状不动 |
| `comet.js` `comet`、`moon`、`drown` | `come, split, hit, gone, head, drift, dir, size` | 彗星照电影重画：头朝左下，尾巴往右上弯。`head` 方位和高低，`dir` 尾巴的方向，`size` 1 占满天空、0.25 是月亮旁边那颗小的；`moon` 是一弯月亮；`drown` 是白光吞掉一切 |
| `touches.js` `eight`、`knot` | `eight(W, [x, y, z], { from, takes, till, size, ends })` | 空中绕成 8 字的红绳，照电影片头；`till` 起慢慢松开。`knot` 是结尾两根线之间的那一根，现在也是 8 字 |
| `lights.js` 的 `film` | 见下面“天、云、水” | 这一刻的天、云、太阳 |
| `crater.js` 新参数 | `pond`（米，默认 27）、`lush`（默认 1）、`moor: true` | 石头外圈静水的半径，48 能装下整棵树的倒影；远处草的疏密；`moor` 是坑底一条弯弯的河和八个小水潭，岸边有莎草和芒草，像真的高山湿原（第 2 章 230–262 拍） |
| `marsh.js` `marsh` | `const M = marsh({ x0, z0, size, river: [[x, z, 半宽], …], pools: [[x, z, 半径, 转], …], also: 已经有的水, seed })` | 草地里的水：岸线有小湾、草舌头、小岛，不是药片一样的圆。四步：地面高度加上 `M.bed(M.d(x, z))`（是负数：地面在水边低一手掌，岸线由水自己画，不由地面的网格切），水写 `water(…, { shore: { ...M.shore, bank: 1, colour: 岸上草的颜色, pads: 1 } })`，草和花躲开 `M.d(x, z) < 1`，岸边长草 `M.sedge(W, { h, keep, y, autumn })`；`M.spots(几处)` 给出岸边能摆石头、芒草的地方 |
| `shintai.js` `shintai` | `hour: 'summer' \| 'autumn' \| 'rain'`，`light: true`（水里的倒影用） | 御神体，照电影：断成高低两截的巨石、贴着右端垂到地面的树干、右边几乎垂到草上的树冠。高 20 米、宽 32 米，正面朝着来的人；要看全它，镜头离开至少 45 米 |
| `models/carve.js` `carve` | 一个“离石头多远”的函数 | 任何形状的石头：几块相加相减就有台阶、裂口、洞，棱是硬的。`plane / body / without / facets` 是零件 |
| `models/crown.js` `crown` `thrift` | 一串 `[x, y, z, 半径]` 的叶团，`leaf` 叶子大小 | 成团的树叶，给树冠、灌木、垂在墙上的绿用；`thrift()` 让影子只画大块，不碎 |
| `places/lightshade.js` `front` `throws` `spare` `onlyWet` | `front(k, () => k.add(…))` 里加的零件替整件东西投影子；`spare(东西)` 零件太碎的不投；`onlyWet(W, 替身, [[x, y, z, ry], …])` 只在水里出现的简单替身 | 画面不变，影子和倒影变轻。瓦片、雕花、长椅这类零件多的东西用：台阶前那条街最重的一拍从 110 万个三角形减到 89 万。先用 `tools/weight.cjs` 看哪几样最重（写着 shadow 的那几行） |
| `places/canopy.js` `leafy` | `seed`，`height`，`far` 成片时用，`colours` 用 `DAY` 或 `NIGHT` | 有体积的树：从上面看、站在旁边看都行。`woods.js` 的树是一张对着镜头的画，从上面看会变成鱼鳞 |
| `places/kumi.js` `beside`（加 `end: true`：屋子左边那头也用纸门关上，镜头顺着屋子看时才需要） | `side`（1 路右，-1 路左），`off` 离路几米，`k` 放大几倍，`her: false` 不要人 | 她在编绳：纸门、旧地板、榻榻米上的光斑、一圈小锤子的圆编绳台、红绳绕过她手心；`beside(W, 拍)` 一句就摆好，每点一下 `它.userData.react()`，小锤子换位。光用 `LOOM`，路用 `kind: 'light', half: 0.8`，镜头横着看过去：`{ turn: 84, sky: 0.34, far: 0.95, fov: -6, tall: 72, tallSky: 0.34, tallFar: 0.95 }`。只要台子用 `marudai()` |
| `places/cub.js` `cub` | `riders: false` 只要车，`lamp` 车灯多亮（0–1） | 敕使河原的摩托，她坐在后面抱着他：从背后看是车灯前的两个黑影和一盏红尾灯，光晕和路上的光都带着。真实大小，朝 +z 开，放大 2.5–2.9 倍；`它.userData.roll(米)` 转轮子，`lean(角度)` 压弯，`lamp(k)` 调亮暗。两个人约 5.2 万个三角形，车 1.9 万；只从背后和侧面看，头盔里他的脸是借瀧的 |
| `town.js` `gone` | `seed`（和前面的 `town` 用同一个） | `lake`（湖心在第几拍旁边）；三年后的同一条坡路：房子没了，湖成了两个叠在一起的圆，墙和栏杆断断续续，铁轨悬在半空。配 `light.mist` |
| `conifers.js` `sugi` `matsu` `farConifer` | `sugi({ seed, height, bole: 枝下高 0–1, wide: 树冠半径 })`；`matsu({ seed, height, kind: 'red' \| 'black', lean })`；成片用 `conifers(W, sugi({…}), [[x, y, z, 转, 缩放], …])`；40 米以外用 `farConifer('sugi', 0 或 1, 高, { bare: true 是林子里下半截没枝的，close 同枫树 })` | **杉树和松树都用这个**，不要再写第二套：枝条从树干长出来，先垂再翘，针叶一穗一穗，树皮是真的起伏。近处一棵约 4 千个三角形，远处两个。远树的图是给近树拍的，改了近树要重跑 `tex/src/conifers.cjs`。站在 `vale()` 的山前面，外面套一层 `inThisAir(树, V.air)`，空气才和后面的山一样 |
| `grove.js` `Wood` `country` | `const air = country(W, { floor: 山谷底有多高 }), w = new Wood(); w.add(CEDAR + 0 到 3 或 BROAD + 0 到 4 或 PINE, x, y, z, 高, 颜色, { nx, nz: 坡往哪边斜, sun, sky }); W.add(w.group(air), 0, 0)` | **一整坡一整坡的山林**：每棵是一张对着镜头的画，两个三角形。镜头走近、画被放大时，它自己长出一枝一枝的针叶和叶片，背光时朝太阳的一边有一道亮边，暗面映着天色；镜头升高时三张画慢慢过渡，不会突然换。离镜头 20 米以内还是种真树（`conifers.js`、`canopy.js`）。近看用的那块枝叶是 `tex/src/trees_near.py` 画的 |
| `models/maple.js` `maple` `maples` `middleMaple` `farMaple` | `maple({ seed, height, wide: 枝伸多远, stems: 1–4, bole: 从多高分叉, lean, rich, hue })`；`hue` 是红到哪里：0 还绿着、0.17 黄、0.33 金、0.5 橙、0.67 朱红、0.83 深红、1 带紫 | **秋天的枫树都用这个**：枝条一层层平着伸开，叶子看得清五裂，从下面看会透光。`seed` 3、9、12、13、14 树形最好。离树冠 9 米以内自动换成一片片叶子的那棵，树形不变；`middleMaple` 只要中景那棵，`farMaple(0 到 2, 高, { hue, close })` 两个三角形，30 米以外用；`close` 是旁边的树挨得多近：0 独自站着，0.7（默认）成片，下半截暗下去，满山的树才一棵一棵分得开。一面山怎么种看 `bench/?show=hillside`。成片用 `maples(W, maple({…}), [[x, y, z, 转, 缩放], …])`。粉色的晨光、晚霞里，红色会糊成平平一片：写 `leaf: { own: 0.52（一枝一枝差多少）, light: [0.56, 1.15, 2.0] }`，例子在 `ch1/level/p_mist.js`。改了近处的树要重跑 `tex/src/stands.cjs` |
| `models/maple.js` `softBough` `carpet` `falling` | `softBough({ seed, reach: 几米长, droop, hue, sun: 0–1, rich, until })`；`carpet(W, { x0, z0, w, d, h: 地面高度, much, hue, light, drift })`；`falling(W, x, z, { wide, high, n, hue })` | 镜头前虚掉的一枝（往 +x 伸，离镜头 2–7 米最好看）；铺满地面的落叶，给了 `drift` 就漂在水上；空中飘的落叶。`falling` **自己会放进世界**，不要再 `W.add` 一次。同一个文件里的 `flurry(W, { n, wide, size, ground, pool })` 给点击用：`const F = flurry(W, {…})`，点一下写 `F(x, y, z, hue)`，枝头就松开一把叶子，慢慢落地再淡掉 |
| `maplewood.js` `maplewood` | `seed`，`hue`（−0.1 还绿，0.1 更红），`arch: true` 树可以长到路上方（自己有机位时才用），`brook: false` 不要溪水，`trees` 亲手摆的树，`near` 镜头前虚掉的枝叶，`free: (x, z) => false` 要留空的地方 | 秋天的山路：左边上坡，右边落到一条溪，对面整坡的颜色，后面是杉树。光用同一个文件里的 `AUTUMN`：`[[b0, ...AUTUMN]]`。站着不动的机位写在 `LEVEL.still`，样子看 `bench/?show=maples` |
| `brook.js` `brookLine` `brook` | `const B = brookLine([[x, z], …], { y0, y1, step: 几米一跌 })`，`brook(W, B, { wide, trees: 岸上树的颜色, open })` | 山里的小溪：一跌一跌往下，跌的地方是一缕缕白水，中间清而深，照出岸上的树。地面自己挖低，水有多高问 `B.level(x, z)`，每一跌在哪问 `B.falls`；`last` 是最后一跌以后再平流几米，`fall` 是最后一跌有多高（不写就和别的一样）；从上往下看见得到底：石头和沉下去的叶子 |
| `waterfall.js` `waterfall` | `const F = yield* waterfall(W, { line: 岩壁脚下的一串 [x, z]（面对着它从左到右）, foot: [x, z] 水落在哪, high, pool: 潭面高度, wide: [上沿, 石台, 脚下], sun: 0–1 太阳照到多低, seed })` | 山谷尽头的岩壁和瀑布：水从石槽冲出来，砸在一级石台上，再散成一层纱，后面露出湿的石头。每点一下 `F.go()` 放下一股水。岩壁后面的坡从 `F.within(x, z)` 起往上长，不然会从石缝里穿出来；`F.ledges` 是能长东西的台阶。样子：第 2 首 140–154 拍 |
| `models/oldcedar.js` `oldCedar` | `oldCedar({ seed: 1、2、4、6, girth: 齐胸处的半径（0.6 高大，1 是神木，1.6 最老的）, height, bole: 枝下高, wide, moss: 0–1.6 })` | 几百年的老杉：竖沟很深的树皮，树脚撑开成一道道棱，棱再变成爬在地上的根，根上和背阴面有青苔。单棵用 `W.add(oldCedar({…}), x, z, { y, s: LIFE, solid: [1.35 * girth * LIFE, 1.35 * girth * LIFE] })`，地不平时 `y` 取树脚四周最低的那一点。贴着镜头的那棵写 `fine: 40`；根会爬到路上就写 `roots: 0.6`，或者 `without: [第几条]`（`它.userData.roots` 列出每一条根往哪爬、爬多远） |
| `models/strawrope.js` `strawRope` `strawRing` `stemAt` | `strawRope({ a: stemAt(左边的树, 高), b: stemAt(右边的树, 高), y: 绑多高, sag: 中间垂下几米, thick, papers, tassels })`；`strawRing({ at: stemAt(树, 高), y, face: [从哪边看], thick })` | 三股稻草绞成的注连绳，带折纸和草穗：一根横在两棵老树中间的路上，或者一圈围在树干上。坐标都是世界的米，`W.add(绳, 0, 0)`；每帧写 `绳.userData.move(t, 0–1 有人经过)`，它会跟着荡一下 |
| `cedaravenue.js` `cedaravenue` | `girth`，`off: 树离路中线几米`，`trees`、`stand` 亲手摆的树（`stand` 不再问挡不挡，自己负责），`free: (x, z, 树有多宽) => false` 要留空的地方，`level: [[x, z, 半径]]` 要平的地（百分号），`beams: 0` 不要自带的光柱 | 两排老杉夹着的山路，照真实的神社参道来，布置是自己的。光用同一个文件里的 `GROVE`：`[[b0, ...GROVE]]`。样子看 `bench/?show=avenue` |
| `models/woodfloor.js` `woodFloor` | `woodFloor(W, { x0, z0, w, d, step, h: 地面高度, litter, moss, path, light, size: LIFE, roof })`，后四个都是 `(x, z) => 0–1` | 林子里的地：落下的杉枝、青苔、踩出来的路，一整块，自己分得开近看远看。`roof` 是头顶的树冠挡掉多少太阳（0.88 是密林），地上剩下几块会晃的光斑 |
| `models/undergrowth.js` `fern` `sasa` `undergrowth` | `fern({ seed, kind: 'lacy' \| 'sword' \| 'crown', size, hue })`，`sasa({ seed, high, wide, hue })`，成片用 `undergrowth(W, [fern(…), sasa(…)], [[x, y, z, 转, 缩放, 第几种], …])` | 林下的蕨和竹草。`shade` 给和 `woodFloor` 的 `roof` 一样的数，光斑就落在同一处。机位贴得很近时竹草给 `near: 5` |
| `models/broad.js` `broad` `broads` `farBroad` `heap` `creeper` `potted` | `broad({ kind: 'keyaki' \| 'oak' \| 'garden' \| 'bush', seed, height, wide, hue: 0.15 深绿 – 0.5 嫩绿 – 0.88 金黄, light: 一个数或 [红, 绿, 蓝], odd: 0–0.4 一边伸得更远更低, rich })`，成片用 `broads(W, broad({…}), [[x, y, z, 转, 缩放], …], { shadow, hard })`；四十米以外用 `farBroad('keyaki', 高, { which: 0–1, hue, close })`，一棵两个三角形 ；从高处看下去的一大片（离镜头 12 米以外）写 `coarse: true, limbs: false`，再把 `clump`、`leaf` 放大，一棵只要几百个三角形 | 夏天的阔叶树和灌木，照真实树种：榉树（枝干像花瓶一样散开）、常绿的橡树、庭院小树、灌木。近处看得清一片片叶子，走远自动换成粗的，再远用图。尺寸是真实的米，和人放在一起时缩放 `LIFE`。`heap([[x, y, z, 半径], …])` 只要叶子不要树（墙头、土坡、绿篱），`creeper([[x, y, z, 墙面朝向 x、z, 半径], …], { hue, near })` 贴在墙上的葛和常春藤，`potted` 是花盆里的 |
| `models/plants.js` `makeTree` `makeGardenTree` `makeBush` `makeCherry` `makeAzalea` | `makeTree({ seed, style: 'round' 橡树 \| 'wild' 榉树, height, hue, leaves: [几种颜色], far: true 站得远的、2 只要粗的 })`，单位是场景的米 | **各章一直在用的名字，里面就是 `broad` `cherry` `azalea` 这几种**，不要再写第二套树。整棵要暗一点、红一点，给名叫 `crown` 的网格换材质的颜色，或者写 `hue`、`leaves`。几棵放在一个 `W.many` 里时，每棵按自己离镜头多远换粗细。四十米以外成片的用 `woods.js` 的 `paintedTree(kind, seed, 高, { hue })`，一棵两个三角形 |
| `models/cherry.js` `cherry` `cherries` `farCherry` `cherryBough` | `cherry({ seed, height, wide, bole, rich, hue: 0 白 – 0.1 淡粉 – 0.3 粉 })`；`cherryBough({ seed, reach, droop, hue, soft: true 贴着镜头虚掉 })` | 盛开的染井吉野：矮而黑的树干低低分叉，枝子平着伸开、末端下垂，花一团团长在枝上，透光 |
| `models/azalea.js` `azalea`，`models/nanohana.js` `nanohana` `shokatsu` `bed` | `azalea({ seed, bloom: 0–1, hue: 0 白 – 0.4 粉 – 0.8 洋红 })`；`nanohana(bed(宽, 深, { seed, much, y }), { seed })` | 修剪成垫子的杜鹃；河堤和铁路边的油菜花，`shokatsu` 是树荫里的紫色二月兰，一丛两个三角形 |
| `overhead.js` `overhead` `shadeBefore`，`petals.js` `flurry` `strewn` | `overhead(W, b0, b1, { make: (i) => cherryBough({…}), every, deep, low, side })`；`flurry(W, { wind, n })`，`.gust(1)`、`.burst(x, y, z)` 给点击用 | 画面上沿一枝接一枝垂下来的枝条（横屏竖屏各摆各的，看不到断头），地上跟着走的树影；空中的落樱，地面材质里的一条条花瓣 |
| `cutting.js` `cutting` | `trains(W, b0, b1, { …, outside: { place: cutting } })`，光用同一个文件里的 `APRIL` | 车窗外四月的铁路边：开满油菜花的土坡，坡顶一条巷子、一棵接一棵的老樱花、后面是房子 |
| `models/lanehouse.js` `laneHouse` | `laneHouse({ w, d, h, roof: 'gable' \| 'flat', tone, tile, door: 'f' \| 'b' \| 'l' \| 'r', boards, seed })` | 东京老街巷子里的小房子，四面都做全：门、窗、空调外机、电表、雨水管、墙脚的花盆。零件也能单独用：`sash entrance cooler meter gutter spout pots` |
| `models/hillhouse.js` `hillHouse` `KINDS` | `hillHouse(n)`，n 从 0 到 9；`userData.size` 是宽、深、高 | 东京山坡上的十种房子，瓦顶、铁皮顶、平顶、公寓都有，面数少，成片用 `W.many`。近处要细看的用 `laneHouse` |
| `models/cornershop.js` `cornerShop` `SHOP` `postBox` `lotBoard` `wheelStop` `blockWall` | `cornerShop({ name })`；`SHOP` 里有师傅、排队的人、坐着的人站在哪、朝哪 | 街角卖鲷鱼烧的两层木头老铺：瓦的披檐、柜台上的铁模和烤好的鱼、藏青布帘、灯笼、幡、红长凳。还有圆邮筒、停车场的牌子和挡车块、水泥砖矮墙 |
| `models/laneposts.js` `lanePole` `slopePost` `notices` `stoneLantern` `stoneStub` | `lanePole({ trafo, lamp, sign })`，`userData.wires` 是挂电线的点 | 小路边立着的东西：水泥电线杆（变压器、路灯、街名绿牌、黄黑条），坡名木桩，布告栏，石灯笼，石墩 |
| `places/temple.js` `templeHall` `templeGate` `belfry` `earthWall` `Tiles` | `earthWall(far)` 一段 3.6 米 | 寺院：大殿、山门（`userData.board` 挂匾）、钟楼（撞木叫 `beam on ropes`，自己荡）、泥墙；`Tiles` 铺真的瓦垄 |
| `land.js` `grass`，`models/meadow.js` `posy` `clearing` | `grass(W, { x0, z0, w, d, tone: 和地面用同一个, h: 地面高度, keep: (x, z) => 0 不长、1、2、3 长 kinds 里第几种（1.5 是第 1 种但不开花，屋顶前面用）, kinds: ['turf' 到脚踝, 'low' 到膝盖, 'tall' 到胸口], season: 'summer' \| 'autumn' \| 'spring', flowers: { cosmos: 0.2 } 或 false })`；`posy('himejoon', { seed, closed: 0.45 })` | **近处的草坡和野花都用这个**，尺寸照真的（按 `LIFE`），贴着路边长（`W.gap` 从 1.1 米起）。挡住线、前面两拍的路、站着的人、百分号的地方，它自己会变矮、让开。风一浪一浪吹过；每点一下，从那个拐角荡开一圈风。花有九种：himejoon 一年蓬、cosmos 波斯菊、nadeshiko 瞿麦、kikyo 桔梗、nokongiku 野菊、higanbana 彼岸花、waremoko 地榆、clover、dandelion，数字是占多少地。`tone` 给红、金、紫，长出来的就是转红、转金的草和一片紫花（一种颜色一次 `grass`）；`silk: [1, 0.78, 0.5]` 芒草穗变金色，逆光时用；`edge: 1.2` 沿着石板地多一排短草；`reach` 是多少米以外不画。陡坡不用另外处理：给了 `h`，每一丛的根就顺着坡长（花只有根顺着坡，花头不歪）。站在 `W.taken` 里的房子，里面不长草。`posy` 是拐角上的一把花，点下去 `它.userData.react()` 就长高；摆完写 `W.late.push(() => clearing(W, [它们]))`，挡住人的那几把会拿掉 |
| `models/leaves.js` | `leafMaterial(家族, { kind, hue, light, … })`，`GREENS`（蕨、草）、`CROWNS`（整棵的树冠），`likeness([颜色, …])` 换算成 `{ hue, light }`；`Leaves` `Wood` `settle` `levels` | 所有阔叶共用的部分：叶子怎么画、光怎么落上去、怎么透过来。要做一种新的植物就从这里开始，不要再写一套材质；画叶子的工具是 `tex/src/grow.js`（`node src/grow.cjs <页>`，在 `places/tex` 里跑）。草是 `kind: 'tuft'`：一丛一张画，脚站在地上 |
| `forest.js` `forest` | `seed`，`clear: [从, 到]`（这几拍林子让开，前方看得到天，右边看得到小镇；山坡上是银色的芒草，路绕着前面有树的山脊走下去），`town: false` 不要山下的灯火 | 夜里下山的林间土路：高杉树、月光、一盏盏先亮起来的石灯笼。配 `light.festival` 或 `hush` |
| `shrinewood.js` `shrineWood` | `lamps = yield* shrineWood(W, { L, H, b0, b1, from: (拍, 边) => 离路中线几米起, seed, deep: 32, lit: {} })` | 神社四周的老林子：橡树、樟树、榉树的树冠连成一片，树下有灌木。每棵只长到不挡路那么大。`lit` 是林边的灯，把近处的叶子照暖，返回 `[[拍, 灯], …]`，停电时一起关。样子：第 3 章 152–170 拍 |
| `verge.js` `verge` | `yield* verge(W, { L, H, b0, b1, side: 墙在哪边, from: 柏油边离路几米, bank: 另一边长到几米, wall: { at, lean, top: (拍) => 高 }, silver: 0–1, seed })` | 乡间公路边长的东西：贴着柏油的短草、秋天的芒草和野花、墙脚的灌木、从墙头一条条垂下来的葛藤。电线杆要先摆，灌木才会让开。样子：第 3 章 118–150 拍 |
| `room.js` `room` | `stand`（编绳台在第几拍旁边，`false` 不要） | 她的房间：榻榻米长厅，右边一排纸门，每点一下拉开一扇，早晨照进来；门外是花园和山下的圆湖。配 `light.room` 或 `waking` |
| `blaze.js` `blaze` | `{ x, y, z, from, to, size: 烟柱高几米, wind: [往 x 偏, 往 z 偏]，按 size 的几成, start: 哪一拍起火（不写就是早已烧着）, thick, wide }` | 夜里远处的一场火和它的烟：下半截被火照成橘红，往上变成深蓝灰，挡住星星，慢慢翻动，不闪。离镜头是烟柱高的 3 到 10 倍时最好看；`y` 比树顶低一点，火苗的脚就藏在树后面。自己会放进世界；前面有水就写 `reflects(W, 它.meshes, 从, 到, 水面高度)` |
| `cave.js` `cave` | `seed`，`bottles`（两只酒瓶在第几拍旁边） | 石洞：路前面两拍的水晶先亮。配 `light.cave`。两头是空的，门另外放 |
| `door.js` `door` | `at`，`kind: 'paper' \| 'stone' \| 'train'`，`open`（不写就一直关着），`past: false` 过去以后不沉下去 | 横在路上的门，章和章之间用；不是生成器，直接 `door(W, {…})`。开着时线从正中穿过 |

光在 `places/lights.js`：`keys: [[16, ...light.morning], [60, ...light.festival]]`。名字有 room morning flight noon mist cave fall waking gold twilight afterglow festival hush rain evening valley winter cityNight spring home。 **白天的街，太阳要在我们身后**：`light.crossing`（左后方）、`light.yard`（右后方）、`terrace`、`exit`；`light.noon` 的太阳在正前方，是给草地用的，放在街上整条街都落在蓝影子里。天黑的街靠 `W.lamp`：湿柏油上 `k` 要 2.4 以上才看得见。
下雨、下雪、飞尘在 `places/air.js`（`rain(W)`、`motes(W, {…})`）。

## 天、云、水

**天和云**（`engine/skies.js`、`clouds.js`）只看光里的 `film`，各章在 `places.js` 里 `{ ...l, film: { ...l.film, 要改的 } }`：
- 颜色：`zen` 头顶，`mid` 半空，`hor` 天边；`lit` 云的亮面，`sh` 云的暗面。**照真的天调**：黄昏是天边金、半空灰蓝，夜里是深蓝；不要粉紫、荧光青，画完还要过一遍调色，会更艳。
- 云（0 到 1）：`cum` 天边的大云，`deck` 头顶的碎云（按十步增加，每一步多几朵完整的云；0.5 以上是阴天，云底自己会暗下来），`high` 高空的丝状云（也带来几朵碎云）；`heapAt` 大云在哪个方位，`heapWide` 占多宽。大云一共十档，一朵一朵地来；`cum` 写多少都会自动靠到最近的一档，不会停在半朵上。0.1 以下只有天边的远云。
- 一排排的鱼鳞云（秋天的白天、落日从下面照红的黄昏，抬头的镜头最好看）：`places.js` 顶上写 `await fleece()`（从 `engine/clouds.js` 引入，图只在用到它的章节里下载），`film` 里写 `fleece: 0.55`（0.4 是稀稀几排，0.7 几乎铺满）、`fleeceTo`（光从哪个方位来，从 +x 往 +z 转的弧度，写 `Math.atan2(z, x)`，一般是太阳那边）、`fleeceC`（被照亮的颜色，不写就是 `lit`）、`fleeceAt: [0, 0]`（整片挪一挪）。月亮旁边它自己会让开；天上有彗星时，靠近彗尾的几排会被照成蓝色和紫色，湖里也有。有它的时候 `high` 写 0.06（不然头顶的碎云也会来）。从它继承的光（`...film`）不要鱼鳞云，要写 `fleece: 0`。夜里天上想有云，用它，不要用 `deck`：夜里的碎云像浮着的石头。样子看第 1 章的天台（-4 到 13 拍）、第 3 章的山顶（-4 到 60 拍）和湖边（206 到 262 拍）。
- 一束束照下来的光（云缝、树缝、鸟居）：`shafts([[x, z, 宽, 高], …], { colour, op, lean: [每高一米往 x 偏多少, 往 z 偏多少] })`（`engine/skies.js`）。一片里有十二道细光，长短不一、两头自己散掉。一处两三片就够，不要再用一根根实心的光柱。
- 太阳：`sunE` 高度，`sunX sunZ` 方位，`sunC` 颜色，`disc` 日轮，`flare` 光晕，`column` 光柱，`beams` 云缝里的光；`star` 星星多亮。弯月用 `moon(W, { come, gone, head: [方位, 仰角], size })`（`places/comet.js`），细细一弯，看得见暗的那一面。
- **夜里只有月亮这一个光**（样子看第 1 章 14 到 42 拍，照抄 `ch1/level/places.js` 的 `MOONRISE`）：月亮放在一座大云后面，`film` 里写 `behind: 1`、`disc: 0.8`、`sunX sunZ sunE` 对着云的肩膀，云边和旁边的小云会自己亮，光晕收得很紧，不会糊成一片灰。`sun` 也放在同一个方位，`line: 0.1`（不然线的顶面会被照白）。地面写在后一个括号里：`glade: 0.85`，朝月亮的草和土发亮，两边暗下去。前后两段的 `film` 要写同一组方位（`SAME`），换景时月亮和云才不会滑动。
- **正对着落日**（样子看第 2 章 98 拍和 212 拍）：`light.valley`，太阳落在一朵大云的缺口里。`behind: 1` 对太阳也管用：日轮在云后面，云边烧亮。镜头朝 30 到 50 度看，天边放在画面中间或更低。`deck: 0.5` 是满天碎云从下面烧亮。对着太阳时 `sun.line` 写 0.5 到 1.2，不然线的顶面会被照白。`flare` 会画在山和墙的前面，太阳被挡住的地方写 0；走着走着太阳才出来的，用 keys 在那一拍让它亮起来（第 2 章红叶谷 151 拍）。换景时太阳换到另一边，会自己在原处淡掉、到新的地方再亮，不用管。
- 太阳沉进树梢，光一道道散开，再穿过门铺到路上：抄 `ch2/level/gate.js`（`LOWSUN`、`pane`），地上一条条的光在 `ch2/level/forecourt.js` 的 `paint`。
- 雨后的石板地（浅色的路、两边的青苔、映着天和树的水洼）：抄 `ch2/level/forecourt.js`。水洼里的树林、石阶和门是算出来的，不重画一遍场景，手机也用得起。
- **彗星和它的碎片都画在天空里**，云、山、树、房子自然挡得住。不要拿网格或光点挂在镜头前几百米的地方：山比它远，就挡不住。碎片跟着红色那块一起走：`SKY.train.value.set(裂开后过了几拍, 1)`（样子看 `ch3/level/shards.js`，每一块多大、落后多少、多久灭在 `skies.js` 的 `skBits`）；要先用 `falling()` 说清红色那块去哪。
- 有彗星的夜里，云自己会被照亮：朝着尾巴最近的那一段的一面是蓝的，尾巴下面偏紫。所以 `lit`、`sh` 要写得暗，不然云是一片匀的灰。
- 大积云的底不是一条线：往下挂成一缕一缕，贴着天边的那几朵化进空气里（`clouds.js` 里 `skHeap` 的 `foot`：从哪个仰角起、到哪个仰角变实、往下挂多长）。不要给云加一颗颗亮的小疙瘩，试过，像石头。
- 云的形状是算出来的图，想换形状看 `tools/clouds/README.md`。
- 自己写的材质要映出天（玻璃、湿路）：`SKY_GLSL` 里的 `skyCol(方向, 0.0)`，云在这里只粗看一眼，比画在天上的省一半；只要空气的颜色和彗星、不要云，用 `skFew(方向)`，几乎不花力气，被别的东西盖住大半的地方用它就够。
- **天最后画**，只画没被挡住的地方，手机省一整屏。平时不用管。自己写的不透明东西如果不写深度（`depthWrite: false`），要排在天后面：`renderOrder = BACK + 1` 以上（`BACK` 从 `engine/skies.js` 引入），不然会被天盖掉。头顶整片被云盖住时，每拍写一句 `SKY.roof.next = 0.1`：天从这个高度往上不细画。

**水**（`engine/water.js`）：`W.add(water(宽, 深, { deep, clear, ripple, mirror, ... }), x, z, { y })`
- `deep` 水自己的颜色，`clear` 从上往下看露出多少；`ripple` 波纹多粗（0.03 是静湖）；`rain`（0 到 1）雨点打在水上，一圈圈荡开（天上的雨另外写 `rain(W)`）；`windy` 多少水面被风吹皱（皱的地方映高处的天，彗星的光就落在那里；彗星的两个头各自在水上拖一条碎光，一白一红，一直到对岸，不用写）；`glint` 太阳的碎光；`haze: [从几米, 到几米, 最多几成]` 远处融进空气多少，不写就和后面的山一样。
- 林子里的黑水（天只从一个口子照进来，树影比树更深）和「点一下荡开一圈、水上的叶子跟着起伏」，写法在 `ch2/level/climb.js` 的 `blackWater`、`afloat`、`RIPPLE`，样子看第 2 首 196–211 拍。
- 岸上的东西要映进水里，写两处：水上 `mirror: 0.92`，再告诉它映什么：`reflects(W, [网格, ...], 从第几拍, 到第几拍, 水面高度)`（`engine/mirror.js`，用歌的拍数，自己数拍子的地方用 `O.t(b)`）。被挡住看不见的水不要写，一写就要多画一遍；只露面一两拍的水加 `{ ahead: 0, after: 0 }`，前后就不多画。跟着地面一起从脚下滑过去的湖（第 1 章飞行）写 `rides: true`，波纹才留在水里。换景的那一刻，倒影自己归镜头正前面的那一处，而且是完整的，不用提前写；从一片湖换到另一片湖，那一行写 `early: 1, inward: true`，新的岸在第一拍上就是全的。
- 水里要映一大群东西：倒影是把原来的模型整个再画一遍，不会自己换轻的，几十个人就能多出一百多万个三角形。另放一份轻的，写 `userData.double = true`（平时不画），名单里写这一份，不写原来的。
- **路直接铺在水上**（下过雨的盐湖，样子看第 1 章 43–74 拍，写法在 `ch1/level/p_void.js` 的 `empty(…, { wet })`）：`way: alongWay(从第几拍, 到第几拍)`，路两边几米的水起一点风皱，只映高一点、深一点的天，不映白云，浅色的路就不会贴着一样白的倒影。`const R = tapRings()`，`water({ taps: R })`，点一下写 `R.tap(x, z)`：从那里荡开一小圈，三秒散掉，不发光。水面高度是 0 时，`reflects` 里写 0.001。
- **夜里从高处看下去的静水**会是一整块素蓝。写 `stars: 1.7`，没有风、没有山影的地方就映出星星，再加一点风（`windy: 0.09`），彗星的光路也会散得好看。样子：第 3 章 118 到 150 拍，经 `country()` 传进去：`vale: { wat: { windy, stars } }`。
- **手机上的大片静水**：水占半张画面时，最贵的是照在里面的云。写 `water({ skyIn: true, bare: ['comet', 'moon', 'fleece'] })`，再把 `...mirrorSky(W)` 放进 `reflects()` 的名单：手机上云先画进倒影那张小图，水面直接照它（第 1 章正午 14 份降到 10 份）；`bare` 是这片天里从来没有的东西，着色器里就不带。电脑上的画面不变。
- **黄昏的远山**：远处的山平时取天的中段和天边的颜色（`film.mid`、`film.hor`），天边一金，山就发褐发紫。给 `film` 写 `far`（远山，灰蓝）和 `foot`（山脚，淡一点），山就不跟着天走；不写和从前一样。竖屏看得到更高的天：`squeeze` 1.5 左右，山脊上是金的，往上才过渡到蓝。样子：第 2 章 `places.js` 的 `AFTERGLOW`、`FIRSTSTAR`。
- 糸守的大湖由 `vale.js` 统一放好，四周的山、树、村子和灯火已经映在里面。伸进湖里的那道石崖在 `bluff.js`（一块块岩石、石台上的树和灌木），四章共用一份，不要在别处另做。
- 天上有彗星时，每一片湖自己就会映出那道光：平静处是清楚的倒影，起风处散成碎光，不用写。别的光（坠落的碎块、一排灯）要自己报：`const line = lightLine()`，`water({ line })`，每拍写 `line.a`（亮的一头）、`line.b`、`line.c`（颜色乘亮度，黑色是关）、`line.wide.value`。夜里从高处看湖用 `clear: 0.55, deep: 0x0e2c48`，水深一些，光才亮。
- 湖上荡开一圈水波：`const ring = { value: new THREE.Vector4(x, z, 0, 0) }`，`water({ ring })`（`vale` 的写进 `wat`），每拍写 `ring.value.z`（最前面一圈走了几米）和 `ring.value.w`（多陡，0.2 看得很清楚，0 是没有）。它自己不发光，只是把水里的倒影推斜，样子看第 1 章 192 拍；不要在水面上叠发光的圆环。

**云海和单朵的云**（`engine/cloudsea.js`，样板间 `bench/?show=clouds`，要抄的写法都在 `bench/level/clouds.js`）：

| 要什么 | 写法 |
|---|---|
| 云海 | `cloudSea({ high: 30 })`，`high` 云头多高（米）。没有边，跟着镜头走，**所以一定要写 `W.each(b => { sea.visible = … })`，只在自己那一段出现**，不然会盖住别的场景 |
| 从下面看的云底 | `cloudSea({ under: true, … })`，放在云海下面约 58 米；镜头到了云下面才显示 |
| 从很高的地方看出去的云海 | 加 `aloft: 1`：一直到天边都站着大云头，不会变成一块灰毯子；头顶很远的那层云底也写它，云底就是一道一道往远处去的长褶（`aloft: { x, z }` 定褶往哪个方向去） |
| 云海里竖起来的几座大云 | `towers([{ x, z, y: 脚的高度, tall: 高几米, kind: 0 到 4, flip }, …], { eye: [大概从哪里看], roof: 上面那层云多高 })`：几公里外，各站各的位置，镜头往下掉时它们会错开。样子：第 1 章 -31 到 -17 拍 |
| 砸开的洞 | `sea.userData.hole.set(x, z, 半径, 开多少 0..1)` |
| 倒挂下来的尖 | `userData.pull.set(x, z, 半径, 往下几米)`，`userData.lean.set(往 x 偏几米, 往 z 偏几米)` |
| 云里的一团光 | `const lamp = cloudLamp()`，`cloudSea({ lamp })`，写 `lamp.at`、`lamp.colour`、`lamp.reach` |
| 云缝和下面的灯火 | `cloudSea({ gaps: 0.5, towns })` 加 `nightLand(towns)`（`engine/nightland.js`），`towns = [[x, z, 半径, 多少灯 0..1], …]`，按公路经过的顺序；镜头往下看 15 度以上才看得进去。镜头要掉进去的那一处加 `fill: [x, z, 半径, 1.4]` 把云补实，不然近处看得见又薄又破的边 |
| 圆湖四周的薄云 | `cloudSea({ high: 15, big: 1.8, thin: 1, gaps: 0.35, thick: 16, hole: [湖心 x, 湖心 z, 400, 1], land })` |
| 贴着山坡薄下去 | `land: cloudLand(x, z, 边长, (x, z) => 地面高度, 云面高度)`，给云海和云片都行 |
| 单朵的云、撕碎的云片 | `puffs([{ x, y, z, size, kind, turn, flip }, …], { near: [16, 60] })`，`kind` 0 到 3 是云朵，4 到 7 是碎片；`near` 让贴到镜头的那几片自己消失，不会糊住画面。`haze` 写得和它们旁边那片云海一样，不然像剪下来的纸片；`glow` 是下面的灯火从底下照上来；从上面看、在云海下面的那些，写 `renderOrder = -5.5`，先于云海画 |
| 会飘走、散掉、又重新长出来的碎云 | `puffs` 里的碎片（`kind` 4 到 7）可以再写 `go: [dx, dy, dz]`（飘多远）和 `since`（0 到 1，错开），每拍写 `userData.flow`（走了几趟，**按拍算**）。它从边上开始化掉，不会变成半透明的影子。`dim: 0.6` 给背光低处的碎云 |
| 云翻过山沿往下淌 | `pour((u, v) => [x, y, z], { u: [从, 到], reach: u => 0..1, high: 4, wide: 90 })`：一层云贴着地面铺过去，`v` 0 在云海里、1 是淌得最远的地方，`reach` 让它分成一条条舌头。每拍写 `userData.on`（盖过来多少）和 `flow`（淌了几米）。样子见 `ch3/level/crest.js` 的 `surge`；山沿后面要站几朵 `puffs`，不然看着像积雪 |
| 云海中间一个干净的大口子 | `cloudSea({ hole: [x, z, 半径, 1], edge: 几米, … })`：口子四周站一圈云头，壁是陡的。山顶看见湖的那种，直接用 `mid2c/level/lake.js` 的 `opening()` |
| 镜头从云里穿过去 | `const inside = cloudRush()`，每拍写 `inside.userData.on`（0 到 1，到 1 时后面可以换景），`glow` 是云里的颜色。**不要用一片平色顶替**，那就是看不清画面的雾 |
| 天黑下来，云要暗一点 | `sea.userData.light`、`puffs(…).userData.light`（1 到 0）；不想让彗星照到它：`userData.comet = 0` |
| 远处融进天边 | `haze: [从几米, 到几米]`。镜头比云面高得多时，云海自己会铺得更远，距离也跟着放大 |

## 四章连着放

`levels/your-name/index.html` 是整部电影的页面：一章在框里跑，跑完把最后一幅画（关着的门）留在屏幕上，放掉这一章，再在后面装下一章；装好了门还在原处，点一下就开。各章不用管它，只要守三条：
- 结束拍以后画面要停得住：门关着，后 3 拍里不要再有大动作。最后一幅就是结束拍后第 3 拍的画面。
- 下一章的标题画面（`level.js` 的 `hero`）对着同一扇门，机位尽量和上一章最后一幅一样。
- 单独打开 `chN/` 照旧能玩，结算卡也照旧。

绳结在 `places/touches.js`：`knot(W, 红线线头 {x, z}, 蓝线线头 {x, z}, 第几拍开始打)`，从两根线头各长出一段绳，在两人中间系成一个结，约 5 拍打完；用在 `stairs` 的台阶脚下。

## 安静段落：没有歌的几段（`mid1`、`mid2`、`mid2b`、`mid2d`、`mid2c`、`mid3`）

**2026-12-25 起不再播放（Jerry 04:25）**，文件只留作参考。

**换景要看半途那一眼。** 新场景是一道前沿从镜头后面扫过去的，切到一半时最容易露馅：新地方还没到的地方是空的，深的、远的东西被切开。每一次换景在半途截一张，横屏竖屏都看。能用的写法（`engine/world.js`）：

- **首选 `inward: true`**（写在地方那一行，和 `early: 1` 一起）：前沿反过来，从天边往镜头走。新地方先露出山和远处的楼，旧地方在线脚下留到最后，哪一帧停下来都是完整的画。从屋里出去最好看：墙先打开，桌子后面已经是新地方。样子：第 2 章 32、87、121、279、303 拍，第 4 章 89 拍。屋里那一段的光要写对外面的天（`film`）：夜里的屋子写成白天的天，墙一开会闪一下大白天。
- `soil: true`：从后往前扫的换景，切开的地面、山坡下面会露出一片白，写上它就补成这个时辰 `ground` 的颜色，不合适就直接写颜色 `soil: 0x6a5c34`。`inward` 自带。从高处看、脚下是云海的地方不要写。
- 树、灌木、草丛和花不会被切成两半，前沿到了树根才整棵换（`engine/look.js` 的 `PLANT`，按材质的名字认）。自己做的新植物，材质名照 `models/leaves.js` 的样子以 ` spray`、` stand`、` tuft`、` bark` 结尾就行。
- `东西.userData.entire = true`：这一件不切开，前沿碰到它就整件消失或出现，例如台灯，不然灯罩会悬在天上。
- `W.whole(东西, …)`：远处的楼群、屋顶下面的城、整片地面，不让前沿切开，换景一开始就整个在那里，藏在旧场景后面。写在 `W.add` 后面。
- **新地方的路提前 1.2 拍铺好：`way(W, B0 - 1.2, ...)`。** 从第一拍才铺，换景那一瞬前方的路会断开，下一个拐角看不见。
- **旧地方的路也要多铺 2 拍多：`way(W, B0 - 1.2, B1 + 2.4, ...)`**（地面还接着往前的地方）。只铺到最后一拍，换景前两三拍路就断在画面中间，像没做完。从城里换到乡下（`inward: true`）不用：远处先换成了新地方，那里有新的路。
- **从城里换到乡下，永远 `inward: true`**（先来远山，近处最后换）；从乡下换到城里永远不写它（先来近处的街）。反过来，高楼就会立在老房子后面，看着像没做完（Jerry 2026-12-25）。`gone: 0.6`：前沿走到六成，旧地方剩下的远山一下收掉，不留一条悬在半空。
- 地方那一行：`rush: 2.4` 前沿一下子冲到天边（默认 5，越小越快）；`light: 0.5` 天光在前半段就换好，免得夜景先被照成白天；`light: [0.55, 1]` 反过来，天光留到后半段才换，免得黑夜里的山林先被下一条街的灯照得翠绿；`back: 78` 前沿从身后多远的地方开始（默认 45 米）。镜头停着不动、线自己跑远的那几段（`LEVEL.still`），`back` 要盖过镜头脚下，新地方也要一直铺到镜头脚下，屋顶用 `schoolroof` 的 `before`。
- 换景那一刻镜头正好会穿过的东西就别放，例如小镇的大鸟居：`town`、`lakeside` 写 `torii: false`。

**硬切要写 `early: 1e-9`。** 镜头在某一拍直接换地方时，那个地方的一行要写 `early: 1e-9`，不然新场景是从镜头后面扫过来的，会有半秒是新旧各切一半的坏画面，自动检查查不出来。以前写的 0.04 也不行：旧地方比镜头早走一两帧，会闪一下空的海或蓝天。改完把切点前后各四帧（每秒 60 帧）都截下来看。

一拍就是一秒，线自己走。照 `mid2/` 抄一份，再把名字加进 `index.html` 的 `PARTS`、`tools/relay.cjs` 和 `tools/check.cjs`。每段最多一分钟左右，至少有一下是玩家点的。

- `chart.json`：`"watch": true`；`"asks": [{ "beat": 37, "wait": 4 }]` 是这一拍前慢下来等一下点，不点过几秒自己发生；`"dead": true` 点了没有回应；`"rests"` 线停下来又走；`"stop_beat"` 线停在这里，画面还在。
- `level.js`：`says: [[从, 到, { zh, en, ja }]]` 一行字；`lead: { till, pose(b, 竖屏, o) }` 自己定机位（改 `o.p o.t o.fov o.far`）；`who.turns: [拍]` 两根线换回颜色；`hers`、`unseen` 是另一边看到的。
- **声音**（`engine/ambient.js`）：`level/music.js` 里导出 `ambient = { air, hits, room }`，现场的风、雨、电话、水滴就跟着画面的拍子边放边做；等玩家点的时候声音也一起等。`air` 是一层层的底声，`hits` 是一下一下的，`room` 是山洞那样的回声。能用的声音写在文件开头。
- 手绘的那一段（`shared/vision/`）：建场景时调一次 `vision(W, B0)`，从 `B0` 起 46.6 秒整幅画面都是它，世界不画。画在 `src/plates.html`，上色用 `src/paint.py`，单独看用 `bench/vision.html?at=秒`。红绳的走法写在 `vision.js` 的 `SCRIPT` 里，竖屏用 `tall` 给两个点就会顺着绳子移过去。
- **中场休息**（`index.html`）：歌和 `ACTS` 里写了名字的安静段，前面停一下：上一段最后一幅画留着，风声不断，浮出名字，点一下才开始。其余的自己接着走。所以每段最后一幅画要站得住，中间偏下留空。

## 等候画面（`wait/`，2026-12-26 重做）

Jerry：“加载界面尽可能简约一些……就一个最简单的加载界面，但又足够有美感，比方说可以把那个流星放上去，纯 2D 的。” 所以只有：平涂的夜空、几颗星、一颗彗星、歌名、一行“百分之几，还有几秒”。不要再加线、纸灯、句子或别的进度条，彗星飞到哪里就是装到哪里。

- `wait.js` 是接口（总页面 `index.html` 用），`comet.js` 画画面。它在 worker 里画，页面忙着建场景时照样动；浏览器没有 worker 就退回页面里画。没有图片，不用下载。
- 倒计时：把这一章上次装到每个十分之一用了几秒记在浏览器里（`your-name.wait.chN`），和这次比着估。只减不增。进度只认 `ui.loading(k)`。
- 成绩卡点一下就能走：下一首还没装好，就先看着彗星等，它飞出画面以后自己开始。

## 两首歌之间的那张画（`rest.js`，2026-12-25）
第一首歌的结算卡后面，一秒以后换成放学后的教室：黑板上写着“黄昏時”，她的笔记本摊在桌上，十二秒里从下午慢慢变成黄昏。第二首歌照常在后面加载，不多等，也不多加载一次。
- 图在歌开始几秒后预取，自己留着（可玩页不许浏览器缓存）；没到或失败就留着原来的最后一张画面。从设置里跳转没有结算卡，所以也没有它。
- 四张图：`rest/lesson-<day|dusk>-<wide|tall>.webp`，一次只取横屏或竖屏的两张，约 400 KB。**发布可玩页时连 `shared/rest.js` 和 `shared/rest/*.webp` 一起传，`rest/src/` 不用传。**
- 重拍：开着 8765 的服务，运行 `node levels/your-name/shared/rest/src/lesson.cjs`（一张约三分钟）。场景在 `rest/src/level/places.js`，机位在 `plan.js`。构图要给结算卡让出中间，给“点一下继续”让出底下中间。
- 别的歌后面也想要一张：拍好图，在 `index.html` 的 `REST` 里加一行。

## 自动播放和倍速（Jerry 06:52，每章都有）
标题页、暂停、设置里同一个控件：关 / 0.5 到 2 倍；玩的时候右上角显示速度，点一下换下一档；键盘 A 开关，左右键调速。歌、线、镜头、动画按同一个钟一起变快变慢。各章不用写任何东西，但动画的时间只能来自 `update(b, dt)`、`tween`，不能自己读 `performance.now()`。`?auto=2` 直接两倍速。自动播放的一局不记成绩。
`chart.json` 里写 `tail_beats: 17`：开场时线身后已经有 17 拍长的线（接上一章最后一张）。`posAt(早于 START 的拍)` 往身后直着退。

## 镜头：先说天空占多少（第二轮，Jerry 给了 30 分以后）
第一轮的镜头俯角 40 度，天空整段在画面外，每一章都像在看地面。现在 `VIEWS` 里写 `{ b, sky, turn, far, fov, ease }`：
- `sky` 地平线在画面从上往下的第几成。平时 0.28 到 0.35；该看天的时候 0.45 到 0.6；0.15 以下只能偶尔一次。高度和俯角自动算出来，`tilt / look` 不用再写。
- `line` 线头在画面多低（0.68），竖屏可以另给 `tallSky / tallLine`。
- `turn` 每个地方换一个方向（正负 10 到 30 度），让太阳、彗星、湖这样的主角落在画面里，换的时候慢慢绕过去。


## 路和夜（第二轮）
- 路分两层：`road` 是一条有弯度、边缘圆滑的真路（石板、土、岩、木板），`track` 是正好压在路线下的窄亮条，拐角有标记。街上（`city`、`asphalt`）没有 road，东京是黄色盲道加拐角的圆点砖。`half` 现在是亮条的半宽，不用再写；`tint` 是路的颜色，`line` 是亮条的颜色。摆东西照旧用 `W.gap`，它已经把整条路让出来（`engine/road.js`）。
- 夜里的光（festival、hush、cityNight）带 `moon`：树和草变成暗蓝绿。细东西边上的白线去掉了。杉树有树冠了。

## 糸守的房子和院子（places/homes.js、dooryard.js、spire.js、rubble.js；`town()` 里已经用上）

- `homestead({ kind, seed, roof, plain })`：long 两层、整面木格窗、长坡瓦顶（近处的主角） · low 一层，长屋檐盖过廊子 · iron 一层，蓝铁皮顶 · store 白仓库 · bank 圆拱窗小楼 · boat 船屋（两层，下面深色木板，上面白墙木骨，后半截站在水里的木桩上，朝水开一个黑洞洞的船口）· slip 它旁边的铁皮小棚。正面朝 +z，`userData.size` 是宽、高、深。近处 2300 到 5200 个三角形，影子由一个看不见的简单外壳来投（一两百个）；`plain: true` 给离镜头 30 米以外的，两三百个。瓦的起伏是一张法线贴图（`relief`），不要改回写在顶点里：远处每片瓦会变成一个闪的亮点。
- `clockTower()`：褐色木板墙、菱形铜瓦、钟形绿顶的钟楼，约 3700 个三角形。`town(..., { spire: 拍 })` 决定它立在第几拍旁边（湖边那一侧），默认在湖打开之前；`spire: false` 不要。`T.spire` 是它本身。
- 参考图 `itomori` 的角度：镜头放在 `T.spire` 的 +x 15.6、+y 34、-z 28.6，看向它的 +x 6、+y 17、+z 26，视角 38 度（方向是世界坐标）。
- `hall({ bays, floors, lit, waits, empty, time })`（`places/hall.js`）：镇公所，正面朝 +z。村道边 5 间宽、2 层，约 1.4 万个三角形；第 3 章 9 间、3 层，放大 1.45 倍，约 2.3 万个。窗里是真的看得进去的房间（一张图加着色器，不多花三角形）。`lit` 屋里多亮（演的时候用 `userData.light(k)`），`empty` 几成房间没开灯，`waits` 开门前门里透出多少光，`time` 钟上几点。`userData.open(秒)` 开门。
- `rubble(W, at, b0, b1, { h, skip, keep })`：乱石墙，每块石头都不一样，约二十个三角形一块。
- `footing({ w, d, h, seed, night })`：山坡上的房子脚下的石头基座，三面有石头。
- 院子（`dooryard.js`，东西的模型在 `models/farmyard.js`）。每一样都先问 `W.fits`、`W.taken`，放不下就不放；用自己的随机数，不动别处的布局：
  - `yield* doors(W, homes, { room, seed, not })`：门前的石板、箱子、水槽、花盆。`homes` 是 `[{ o, x, z, y, ry }]`。
  - `yield* lots(W, spots, { room, H, seed, day, reach, not, what })`：菜地、晒稻架、收割完的稻田、小货车、柿子树、木棚、晾衣杆，`day` 才有衣服晾着。
  - `stairs(W, homes, foot)`：从巷子沿石墙上到门口的一道石阶。 `panes(W, homes, { k, on })`：窗里的光落在地上，返回的灯可以 `.out(秒)`。
  - 摆好以后用 `mown(草和花的网格, 位置清单)` 把压在院子下面的草去掉。

## 路上的人（places/folk.js，代替 people.js）

和主角同一种画法，画得简单，不抢戏。都是我们自己的普通人，不照任何真人做。看一眼：陈列室 `?show=shibuya`、`?show=festival`、`?show=class`、`?show=table`、`?show=pairs`（结伴的、背着人的）、`?show=up`（一起抬头）、`?show=rain`（撑伞）。

```js
crowd(W, [[x, z, 朝向, 走不走 0..1, 0, { who, pose, ... }, y], ...], { seed, y, wear: 'festival', do: ['sky', 'talk'], hurry: true })
person({ who: 'yukataF', pose: 'sky', a: 0xf6ebe6, b: 0x9a3a62, print: 4, hair: 'bun' })   // 单独一个人，真人大小，场景里乘 LIFE
```

- **大小不用管：** 所有人都是自己身高的 1.8 倍（`size.js` 的 `LIFE`，和主角同一个数），上下差 5%。名单第五项不再起作用。人旁边的东西也按这个数：车、自动售货机、站牌、护栏、桌椅都照真的尺寸做，再乘 `LIFE`，不然人就显得矮（“路人显得像小学生一样高”）。`?show=size` 把它们和人并排放着看。
- **精细度不用管：** 全关一起算，画面里最高的几个人画得最细（走出画面的马上让出名额；屏幕的点越密，要占更多的点才算大），越小越省，手指甲那么高的人一百多个三角形。涩谷路口四百多人同屏，25 万到 39 万个三角形（含影子）。`fine`、`tiny` 不用写了；只有 `fine: 0` 还有用：全都画简单的、没有影子（玻璃里的倒影）。换粗细的那一下，旧的一点点淡出、新的一点点淡入（0.35 秒），看不出来；同一个人很少再换回去（一段里至多四五个）。
- **走的人自己走：** 顺着你给的朝向走，步速是真人的，线经过的时候正好在你放的地方附近，看得见时不掉头。不要再逐帧挪他们，脚会打滑（整列电车带着人一起动没关系）。离线太近的地方，他就在空着的那一段里来回走；连几步路都没有的，自动改成站着。
- **走的人自己绕开东西：** 建世界时给每个人算好这十米怎么走，桌椅、柱子、墙、别的行人都绕过去，台阶和坡跟着上下；实在没有路就站着。不用再替他们躲。花桶车、摊位、柱子也算，凡是名字带 `flower`、`grass`、`glow` 的才当作可以踩过去。站的地方正好在东西里面、旁边又没有空位的人，就不出现。想知道哪一处有多少人走得动：`node tools/ways.cjs 网址 --out 前缀`，会数出来并画一张俯视图；画面里有没有人卡在东西里：`node tools/stuck.cjs --ch ch4 --from 48 --to 72 --url 网址 --out 前缀`（一群人、单独放的人、跑步的主角都查；有人在跑就加 `--step 0.25`）；有没有人挡住下一个拐角：`node tools/hidden.cjs --ch ch4 --from 48 --to 72 --url 网址`，再加 `--portrait` 查一遍竖屏。
- **不挡路，不挡人：** 世界建好以后，谁会在点之前的 1.3 秒里把那个拐角挡住 0.3 秒以上，谁就不出现；主角要跑过的地方也不会站着人，只要主角身上写了 `userData.where(拍) => { x, z }`（不在时给 `null`）。镜头改了也不用再管。坐在会开的车里的那群人写 `aboard: true`，这条就不管他们。
- **只走人行道：** 沿街走的人放在人行道上，`y` 写人行道的高度，他就一直留在人行道上，街拐弯他也拐。过街的人放在车道上，`y` 写车道的高度，朝向横着过街。线正从那里来、过不去的人不出现，不会站在车道上。哪边都能过的大路口加 `scramble: true`，过不去的人先换个方向走。护栏立在路边往里 0.8 米，别往人行道中间挪。（Jerry 12-25：“有人物在路上走了，但已经在护栏外头了”。）
- **没有人行道、整条都给人走的街：** 写 `street: (x, z) => 那里的地面有多高`，每个人的 `y` 也照这个高度写（`centergai.js`）。上坡的街一定要写：不写的话，坡上的地面会被当成墙，旁边又有人行道时，街上的人会被当成站在马路中间，两种人都会悄悄不见（中心街因此少过三分之二的人）。线两边 5 米以内只有走着的人，走不开的不出现，不会有人呆站在路中间。一个地方只能有一条这样的街。
- **站在柜台后面的人：** 他脚下离柜台、墙、架子至少留 0.4 米（人是真人的 1.8 倍宽），太近了会被挪到旁边，旁边没有空位就不出现。`plate`、`stir`（在灶台边做菜）是贴着台子站的，不会被挪。高出地面半米以上的平台单独算一层，不会被当成墙。`midline(…).bank(拍, r)` 给的 `ry` 是路往前的方向，r 为正在右边：右边的人写 `ry + PI / 2` 才是面朝路，左边的写 `ry - PI / 2`（祭典的摊主曾经全都背对着客人）。摊主写 `lacks: ['pack', 'shoulder', 'tote']`，身上就没有包。
- **脚踩在地上：** 站着的人会自己落到（或升到）脚下的地面上，差 0.45 米以内都行，`y` 不用算到厘米；走着的人上下人行道时，先迈的那只脚踩上去，人才跟着高起来。
- **轮流出现的人：** `when: [[195.7, 199]]`（拍）这一群只在这几拍里在，一个一个淡入淡出，前后错开 `over` 拍（默认 1）；一天快进的路口每个钟点一群，再各给一个号 `shift: 0、1、2`，说明他们不会同时在，不用互相让路。不要自己按拍改 `visible` 换人，整批一换就是闪（Jerry 12-25：“路人一直在闪”）。
- **一天快进的地方**（`W.rush`）人只比平时快三倍，不跟着云快四十倍。要知道第几拍人走到哪一秒，用 `clockAt(W, 拍)`（`folkpaint.js`），不要用 `secAt`。
- **镜头前要空着的地方：** `(W.lens ||= []).push({ from, to, out: (x, z, 拍) => 挡不挡 })`，这几拍里谁会走到那里，谁就不出现（第 4 章最后那条街）。
- **不要逐帧改一群人的网格**（`setMatrixAt`、`instanceMatrix`）：每张画面都会重排谁画哪一档，改了就是闪、或者两个人换了身体。
- **栏杆不会隔开两个人：** 自动补上的同伴要是落在栏杆或墙的另一边，两个人一起往线这边挪，没地方就只留一个。你自己名单里写在栏杆外的人不会动，写之前先看清栏杆在哪。
- **小孩不单独出现：** 旁边没有大人的小孩，看着就像把大人做小了，所以自动换成大人；有大人牵着、并排走着、正在说话的才留下（村里和祭典上，和别的孩子在一起也行）。一定要一个人的小孩，在第六项写明 `who: 'kidF'`。
- **结伴的人不用管：** 走的人里有一部分两三个人一起走：说话的朋友和同学、牵手的情侣、大人牵着小孩、慢慢走的老两口。脚步一致，时不时看对方一眼，掉头以后换另一只手。多少人结伴按 `wear` 来（校服最多，上班的最少，表在 `folkpairs.js` 的 `SHARE`），也可以自己写 `pairs: 0..1`，0 是人人都一个人走。总人数不变。
  指定一对：`[x, z, 朝向, 1, 0, { who: 'yukataM', pose: 'walk', how: 'hand', with: { who: 'yukataF', hair: 'bun' } }]`。`how`：`hand` 牵手 · `lead` 大人牵小孩（先写谁都行）· `talk` 并排说话，不写就自己选。站着只有 `sky` 和 `stand` 能牵手。两个人要空出约 3 米宽，太窄的地方会自动分开走。
- **背着人：** `how: 'back'`，前一个人背着后一个人，大人背孩子、年轻人背老人都行，走着站着都行：`[x, z, 朝向, 1, 0, { who: 'casualF', with: { who: 'oldF' }, how: 'back' }]`，`[x, z, 朝向, 0, 0, { who: 'yukataM', with: { who: 'kidYukata' }, how: 'back', pose: 'sky' }]`（站着一起抬头看天）。下面的人上身前倾，两手反托在身后，步子小而慢；上面的人两臂搭过肩、膝盖在腰两侧、脸靠在肩头，跟着每一步一起一落；背着的小孩有一半睡着了。`side: 1` 脸靠在他左肩，`-1` 右肩（镜头在哪边就写哪边）。背人的两位都不带包。位置和占地跟一个人一样。
  祭典里大约每十二个大人自动有一个背着孩子，街上很少（`tired: 0..1` 自己定，0 是没有；表在 `folkpairs.js` 的 `TIRED`）。
- **包不用管：** 有的人斜挎包、背双肩包、肩上挂托特包、手里提包。斜挎包的那只手会从包外面摆，挂托特包的人握着包带；牵着手、插着口袋的人，包会自动换到不碍事的地方。
- `wear`：town 平常 · summer 夏天 · festival 祭典 · office 上班 · winter 冬天 · school 校服 · class 夏季校服。
- **不会有双胞胎，老人不会太多：** 一起走或站得近的两个人，发型、包、走法不会一样；`wear: 'town'` 里老人最多十个里一个（自己写了 `who: 'oldM'`、`'oldF'` 的不算）。
- `do`（站着的人做什么）：stand · talk 两人说话（会自动配一个人）· phone 看手机 · photo 举手机拍（老人和小孩没有手机，会自己换成看天或指天）· sky 看天 · point 指天 · turn 回头 · wave 招手。`hurry: true` 时走的人都在跑。
- **到某一拍一起抬头：** `up: { at: [176, 178], way: 0.96 }`。这两拍之间，他们先是一两个，然后一片，先后停下、转向 `way`（弧度，从 +x 转向 +z）、抬头看天，之后一直看着，不再走动。手机在手里的接着拍，有人这时才掏出手机，有一两个孩子伸手指；牵着手的、背着孩子的一起停一起转。走的人只停在不挡线、旁边没有别人的地方，找不到这种地方的人就不出现。摔倒重来不用管：全由时间算出来，退回那一拍之前，他们又照旧走。不写 `at` 就是早已经在看了：都站着，朝着 `way`。样子看 `?show=up`。
- **和线同一条路、同一个方向走的人**（第 3 章夜里全村往上走）：
  ```js
  import { alongRoad } from 'places/folkroad.js';
  const F = alongRoad(W, 开始拍, 结束拍, { edge: 路面比石板宽出多少米, H: 地面高度, others: [也在那里跑的主角] });   // 场景都摆好以后再叫
  const o = F.add(person({ who: 'yukataF', pose: 'run' }), { at: 304, lead: 9, side: 1 });     // 第 304 拍时在线前面 9 拍的地方，路的右边；没有路可走就返回 null
  if (o) lantern(W, o, { from: 313 });                                                       // 左手提一只纸灯笼，第 313 拍点亮，光跟着他走
  F.add(person({ who: 'kidYukata', pose: 'jog' }), { at: 304, lead: 9.4, beside: o });       // 和他一起的人：走同一边
  ```
  步速是真人的（每秒 4.2 米），线一个一个追上他们、超过去。路线自己算好：在石板和路边之间，从膝盖到头顶都不碰柱子、屋檐、挂着的灯笼，不穿过线的路，不撞别人；会把下一个拐角挡住超过 0.2 秒的位置不用。只有左手伸出来的姿势（`run`）能提灯笼，不提的用 `jog`。`handLantern()` 是单独一只，和他们手里的一样，放地上、挂起来都行（第 3 章镇上掉了一路）。
  **改了路边的东西就数一遍人（`tools/people/howmany.cjs`）：** 柱子旁边再放一只灯笼、一张桌子，这一条就可能没有路走，人会悄悄变少。每根柱子边上留 1.2 米空着。
- **自己带着一个人跑：** 他身上有 `userData.ran(跑了多少米)`（和主角一样），每一拍告诉他就行，脚不会打滑。真人跑步每秒 4 到 5 米，再快就像在飞。
- **他沿着线自己的路跑：** 用 `roadside(b0, b1).bank(拍, 离路中间几米)`（`folkroad.js`），一直在柏油路上，不会在拐弯的地方抄到草地上；`W` 的 `side` 只保证离线有多远。第 3 章的 `runs(…, { road: 柏油路比石板宽出几米 })` 就是这样跑的。
- **下雨下雪撑伞：** `crowd(W, 名单, { umbrellas: 0.8 })`，八成的人撑伞；`wear: 'winter'` 时伞顶有一点雪。黑、深蓝、灰和透明塑料伞最多，偶尔一把暗红或米色。左手举伞，右手照旧（插兜、提包、看手机）；站着说话的两个人各撑一把、站得开一点，情侣合撑一把。跑的、坐着的、牵着小孩的、背着人的不撑。走路让人按伞的宽度算（一把伞约 1.9 米宽），伞不碰伞、不碰树枝；放不下的地方那个人就没有伞。自己挑地方让两个撑伞的人站着，要隔开 1.9 米以上。
  指定一个人写在第六项：`umbrella: 'red'`（颜色名在 `folkpaint.js` 的 `HUES`）或 `umbrella: false`；两个人同撑一把：`{ who: 'coatM', pose: 'walk', how: 'share', umbrella: 'red', with: { who: 'coatF' } }`。返回的那一份要交给 `inTheWet(W, [...])`，湿地面里才有他们的倒影。
- **别站进别人身体里：** 面对面说话的两个人至少隔开 1.4 米，一抬手才碰不到对方。自己挑地方摆人的时候，`whoIsThere(W)` 给出已经有人的位置 `[[x, z], ...]`（祭典的路上 `town()` 已经放了一批）。
- **手和包不会伸进别人身体里：** 两个人站得近、擦肩而过的时候，世界建好那一刻先把两个人每一刻的姿势算出来，手、包、脚要是会伸进对方身体 2 厘米以上、又看得出来，就只留一个（`folkclose.js`，约 0.1 到 0.2 秒）。一起来的人（牵手、说话、背着的）和并排坐着的人不算。想自己看一遍，用 `tools/close.cjs`。
- **头不会伸进树叶里：** 树冠把一个人的头整个埋住时，那个人就不出现；走着的人看得见的一路上有一步是这样，也不出现（`folkclose.js` 的 `leafed`）。想留住树下的人，树冠最低处离地至少 3.4 米。想自己看一遍，用 `tools/stuck.cjs --leaves`。
- **手机屏幕自己会亮：** 白天是一块浅色，天一黑就亮起来；举过头顶拍的时候，屏幕上是夜空。
- **风不用管：** 头发、裙摆、宽袖子和围巾跟着这一处的风动，和树、草、花瓣是同一阵（`look.js` 每种光里的 `wind`：白天 1，室内和静的夜里 0，只剩一点点动静）。风只把衣服从身上掀开，不往身体里压。
- **单独站着的人**（`pose`，不写就自己选）：`stand` · `easy` 重心放在一条腿上 · `front`、`hands` 一只手搭着另一只，放在身前 · `back` 手背在身后 · `folded` 抱着手臂 · `akimbo` 叉腰 · `inPockets` 两手插兜 · `listen` 听人说话 · `heed` 听人说话，一只手插兜 · `laugh` 笑，手挡在嘴前 · `bent` 腰有点弯的老人 · `glance` 听见有人来，从左肩回头看（`acts(W, 她, [[拍, 'toGlance']])` 从 `hands` 转过去）。
- **车里：** `sit`（多半看手机，有人手放腿上）、`rest` 手放腿上看着前面、`doze` 打瞌睡、`read` 看书（写法 `{ pose: 'sit' }`；站的位置是脚，朝 +z，座面离地 0.42 米、靠背在身后 0.45 米，都是真人的米，再乘 1.8）；`strap` 抓吊环（吊环离地 1.80 米）。
- **公园长椅：** 椅子（`makeBench`）放好以后 `onBench(椅子, e, { who, pose })` 给出名单里的一项，e 从 -1（看过去的左头）到 1，两个人坐就写 -0.75 和 0.75。`bask` 靠着抬头看花、看星星 · `read` · `rest` · `sit` 看手机 · `doze`；两个人说话，左边的 `tells`、右边的 `harksR`（反过来是 `harks`、`tellsR`）。椅子放低 4.5 厘米，高度才和人的腿合得上。写法看 `ch4/level/blossom.js`。
- **教室里：** 学生 `{ who: 'summerSchoolF' | 'summerSchoolM', pose: 'write' }` 低头写字，`chin` 左手托腮看左边（`chinR` 看右边），`attend` 直着听课。那一点是脚，朝 +z；椅面中心在脚后 0.25 米，桌子中心在脚前 0.28 米、桌面高 0.70 米，本子中心在脚前 0.25 米。老师 `person({ who: 'teacher', pose: 'board' })` 右手写黑板、左手拿书，黑板面在她脚前 0.50 米；`acts(W, 老师, [[12, 'toClass'], [20, 'toBoard']])` 让她在第 12 拍迈步转过来讲课，第 20 拍转回去，摔倒、拖进度条以后也对。都是真人的米，再乘 1.8；照抄 `bench/level/people.js`。
- **桌边：** 坐着 `chat` 说话（一只手比划）· `hear` 两手捧着杯子听 · `sip` 端起来喝一口 · `wine` 举酒杯 · `dine` 用叉子吃 · `glee` 笑。那一点是脚，朝 +z 对着桌子；椅面高 0.42、椅背在脚后 0.45，桌面高 0.70、桌边离脚不超过 0.10（`SEAT`、`SEATBACK`、`DESK` 可以从 `folk.js` 引）。杯子、酒杯、叉子是他们自己带的，桌上别再给他们摆一份；盘子和菜由场景摆，盘心在脚前 0.235。街角咖啡馆 `cafe.js` 就是这么用的。
- **餐厅里干活的人：** `{ who: 'cook', pose: 'cook' }` 厨师站在 0.90 高的台子后面（`COUNTER`，台边在脚前 0.17），轮流是 `plate` 摆盘和 `stir` 端着平底锅翻炒；`{ who: 'waiterM' | 'waiterF', pose: 'tray' }` 托着盘子站，走动的自动托着盘子走，酒和菜在盘子上。a 是上衣或背心，b 是裤子和围裙，`trim` 是领巾。样子看 `?show=table`。
- 单独指定一个人写在第六项：`{ who, pose, hair, a, b, print, trim, tone, kits, lacks }`，衣服有近三十种（`who`），`a`、`b` 是什么写在 `folkwear.js`；领带、蝴蝶结、围巾的颜色是 `trim`。身上带什么本来是抽签的：`kits: ['scarf', 'glasses']` 只带这几样，`lacks: ['ears', 'mask']` 不要这几样（名字在 `folkbody.js` 的 `KIT`；`ears` 是头戴耳机，夜里往山上跑的人就不该戴）。
- **体育课：** `who: 'gymF' | 'gymM'`，白 T 恤带深蓝边、深蓝长裤带一道白条、白球鞋；b 是裤子和边的颜色。
- **边跑边传球：** `goes(W, person({ who: 'gymF', pose: passing('L', 0) }), (拍) => [x, z, 朝向, 跑了多远, 动作名], 所有会用到的动作名)`，返回 `(拍) => [x, y, z]`，就是球在他手里的位置。动作是 `passing('L', 0..6)`（`folkrig.js`；L 是同伴在左边，0 等球，3 拿着，6 刚传出去），用 `grasped(-1..1)` 挑最近的一个；脚步按跑了多远来，不会打滑。球的半径是 `BALL × LIFE`。例子：`ch2/level/gym.js`。
- **光自己会到身上：** 站在楼影、树影里会暗下来，灯笼和摊位（`W.lamp`）的暖光会照到身上。不要换他们的 `material`。
- 返回的是湿地面里该看到的那一份，直接 `seen.push(...crowd(...))`；要拿全部网格用返回值的 `.all`（整群一起挪可以；要藏就把 `.all` 里每一个的 `visible` 设成 `false`，它自己不会再去动这一项，不会闪）。
- **改了衣服或动作以后自己查：** `node tools/people/people.cjs`（用法写在文件开头）。`look` 从任何一边看任何一种衣服和动作，一定要从上面和背后也看；`seen` 量出走路、坐下时该盖住却露出来的地方，还有远处简单的那几档里戳出来的胳膊和腿（`bare`），`--than` 和改之前的比，`--wind` 放在大风里量；`look --wind 1.6,90 --strip 0.3` 看同一个人在风里的一串动作；`near` 把一章里离镜头最近的人剪出来看。
- 文件：`folk.js` 人群 · `folkrig.js` 骨架和六十来种动作 · `folklanes.js` 走的人的路 · `folkroad.js` 顺着线的路走的人 · `folkpairs.js` 谁和谁结伴 · `folkup.js` 一起抬头 · `folkrain.js` 伞 · `folkbody.js folkhair.js folkwear.js` 身体、15 种头发、衣服 · `folkpaint.js` 上色 · `folkmoves.js` 动作数据（真人动作记录 100STYLE，CC BY 4.0，骨头用 VRM 的名字，别的骨架也能用；怎么来的见 `tools/moves/README.md`）。

## 人站到画面前面（places/duo.js + places/stand.js）

三葉和瀧：`mitsuha({ look: 'uniform' | 'night', pose: 'back' | 'reach' })`，`taki({ look: 'uniform' | 'dusk', pose })`。全部的衣服和姿势写在 `duo.js` 开头。头在 `heads.js`：脸是画上去的（眼睛有虹膜和高光），头发有发丝和一道亮带，正面、侧面、背面都能近看，头最大可以占画面的一半高。一个人约 3 万个三角形（最多 3.4 万），跑步的四倍（只画其中一张）。2026-12-24 起还有：`look: 'miko'` 配 `pose: 'dance'`（巫女舞：金冠、铃、白衣红裙，衣服在 `miko.js`）；`pose: 'grab'`（一只手张开伸向镜头：三葉从正面平视，瀧从上方约 20 度看，手离镜头约 1 米）；`pose: 'phone'` 配 `face: 'shout'`（身子往前冲，手机举在脸前大喊，拍腰以上）；`look: 'kimono'` 配 `pose: 'sit'`（三葉穿和服坐着，只给编绳那一幕，衣服在 `kimono.js`）；瀧的 `look: 'hike'`（深色外套加橄榄绿登山包，`gear.js`）配 `pose: 'straps'`（双手握着背带站着，照 tree.jpg 的背影）或 `'climb'`（弯着身子往上爬一级）。太阳在镜头这一侧时，人是大半边亮、一侧有影子，和电影一样；太阳在背后时只剩一道亮边。七种表情：`face: 'calm' | 'wide'（愣住）| 'call'（喊人）| 'shout'（皱眉大喊）| 'smile' | 'tears'（含泪笑）| 'closed'`；演的时候要换脸，造的时候先报上名字 `faces: ['tears', 'closed']`，再 `W.each(b => o.userData.face(b < 120 ? 'wide' : 'tears', b))`，带上拍数还会眨眼。不要自己算位置和大小，用 `stand`，你只说画面要什么样：

```js
import { mitsuha, taki } from 'places/duo.js'; import { stand } from 'places/stand.js';
stand(W, mitsuha({ look: 'uniform', pose: 'back' }), { b: 74, x: 0.8, head: 0.16, foot: 0.98, face: 'away' });
```

- `b` 是哪一拍看到这张画面；`x` 横向在哪（0 左 1 右）；`head`、`foot` 头和脚在画面的多高处（0 上 1 下）；`face`：`away / left / right / here`。挡路会自动往外挪；`ground: (x, z) => 高度`。
- 那一拍的机位要 `sky: 0.45–0.55`，头才会衬着天空。人从远处小小的走到这么大，再从镜头边上滑过去，所以前后约 3 拍都看得见。
- 竖屏位置会不一样（人小一点、靠中间），自己看一眼。
- 一章 4 到 6 次，每次都是故事里的一刻；不要每个地方都站一个。

## 会动的人：places/rig.js（骨架）+ places/body.js（身体）

骨架不认识任何角色：长什么样、穿什么，由调用的人给。照着 `mannequin.js`（没有脸的人台：长辫子、发带、百褶裙）抄一份，换成自己的设计。样子看 `bench/?show=rig`。

```js
import { alive } from 'places/rig.js'; import { MANNEQUIN } from 'places/mannequin.js';
const o = alive(MANNEQUIN, { live: [[60, 'stand'], [64, 'walk'], [68, 'run', { turns: 0.8 }], [76, 'reach', { over: 1.5 }]] });
W.add(o, x, z, { ry }); W.each((b) => o.userData.play(b));
```

- `live` 是动作表：`[第几拍, 做什么, { over: 用几拍过渡, … }]`。`run`（女生）、`runMan`（男生）来自 `runs.js`，`walk stroll idle` 来自 `moves.js`，其他是这个人自己的 `poses`。跑步不要用 `jog`、`sprint`：那是动作游戏里的跑法，弓着背，像大猩猩。`turns` 是一拍走几圈（0.5 = 每拍落一只脚）。
- 往前走的距离用 `o.userData.gone(b)`（米，乘上缩放），脚才不打滑。反过来也行：先定人怎么走，再按走过的米数去 `play`（`duo.js` 的 `ran`）。
- 每一块画的东西都要用 `as` 说清楚属于哪根骨头，没说的跟着躯干走。不要让程序按远近去猜：袖口、包带会猜错，跑起来就散了。
- `more: (stance, beat) => …` 最后再改一下姿势（一只手扶着包带、脚踩台阶）；`blown: true` 是说头发按跑着的样子画的，站定以后会自己垂下来。
- 只由拍数决定，跳到哪一拍、复活都一样，不用 `held`。
- 画的时候用 `b.as('armL', () => …)` 说明哪一块属于哪根骨头；会荡的东西给一串点（`{ on: 'skull', pts }`），裙子给一圈（`{ on: 'pel', ring }`）。头发和飘带不会穿过身体。
- 一个人两次绘制，人台约 1.7 万个三角形。骨头最多 255 根。
- 走路的动作来自 Quaternius 的 Universal Animation Library（CC0，公有领域），由 `tools/motion.py` 转成 `moves.js`。跑步来自真人的动作记录（ACCAD，CC BY 3.0），在 Blender 里用 Rigify 绑骨后做成 `runs.js`，见 `tools/run/README.md`。

### 跑步的两个人，和台阶上的脚：duo.js 的 `run`、places/treads.js

```js
const o = mitsuha({ look: 'uniform', pose: 'run' });                  // 七套衣服都行；瀧也一样
W.each((b) => o.userData.ran(走过多少米));                              // 步子跟着路走，脚不打滑。没有路的地方用 step(b * 4)：一拍一圈，两只脚都落在拍子上
const T = treads(SHE, [[s, y], …], { r: 10.28, side: 1, up: true });    // 一只脚接一只脚踩在哪；s 往前几米，y 多高，都除以人的缩放
o.userData.under((st, r) => T.feet(st, r, 1)); const [s, y] = T.root(r); // 人跟着脚走，T.end 是到的那一圈
mitsuha({ look: 'adult', pose: 'run', then: [[T.end - 0.5, 'stand', { over: 1.2 }]] });      // 跑完站住
```

- 一圈是两步。左脚踩实在 0.28 圈，右脚在 0.78 圈。她一圈跑 3.2 米，他 2.7 米（缩放是 1 的时候）。
- 两个人背对背跑开时，留在后面的腿会伸到对方那里：让一个靠前一点、一个靠后一点（`ch1/level/people.js` 的 `ASIDE`）。

## 会跟着镜头变的脸：places/face.js（通用件，不属于任何角色）

正面、斜侧、侧面在动画里是三张对不上的画，所以一个头有三个形状，按**从哪边看过来**自动混合，画在脸上的眼、眉、鼻、口跟着一起变。照着 `xiaoman.js`（小满，我们自己设计的人）抄一份，换成自己的设计。样子看 `bench/face/`，三个开关可以一项一项关掉来比。

```js
import { xiaoman } from 'places/xiaoman.js';
const s = xiaoman(); scene.add(s.group);          // 每帧画之前：s.see(camera, 太阳方向)
```

- 尺寸用“头”做单位：下巴 y = 0，头顶 y = 1，脸朝 +z，她的左边是 +x。
- `nose.front / quarter / side`：同一个鼻子，侧面画得长，正面几乎没有。`far`：斜侧时远处脸颊的轮廓（眉骨、眼窝、颧骨）。`draw.front / near / far / side`：眼睛的七点上下眼睑、睫毛粗细、虹膜和眉。
- `s.on.turn / flat / light` 分别是：脸跟着角度变、像长焦镜头那样画头、脸上的影子按画的来。`s.look.shut` 闭眼，`s.look.x / y` 看向哪里。
- 改完要看九个角度（正面、左右 25、45、65、90 度），再从上往下看一次。斜侧先看远处那只眼和脸颊的边，侧面先看眼睛离鼻梁多远。
- 连头发和肩膀约 3.4 万个三角形（加上描线 6.7 万），只给画面里最近的一两个人用。还没有接进任何一章，也没有在真手机上看过。

## 百褶裙：places/pleats.js（通用件，谁都能穿）

真的布：24 道褶子会开会合，跟着胯摆，搭在抬起的大腿上，停下来自己垂好。腿不会穿出来，褶子不会换位置。样子看 `bench/?show=rig`。

```js
import { fitted, drape, makeWay } from 'places/pleats.js';
const FIT = fitted(D, { len: 0.40, col: [0x4c4a66, 0x7a789c] });      // D：这个人的身体尺寸（body.js）；col：[影子里, 亮处]
const GIRL = { ..., skirt: FIT };                                     // 骨架上的人（rig.js）：写这一行就穿上了，draw 里不要再画裙子
makeWay(K, FIT); drape(b, K, FIT, { sway: 0.009 });                   // 静止画里的人（duo.js 那种）：先让垂着的手往外让一点，再按这个姿势把布垂好；sway：下摆在风里动几米
drape(b, K, FIT, { round: [K0, K1, K2, K3], at: 1 });                 // 跑步的几张画：at 是第几张，布是真跑了几圈以后的样子
```

- 尺寸：`len` 长短，`flare` 下摆张开多少，`waist`、`hips` 腰和胯的 `[半宽, 半深]`，`thigh` 大腿多粗，`belt` 腰头的颜色，`n` 和 `cloth` 几道褶子、一道用多少布，`lift: [52, 40]` 前面、后面最多飘起多少度。
- 只有放在骨架上才会一直摆。静止画换得再快，也只是几张画。
- 裙子里照样画一条深色短裤；上衣下摆收进腰头里，背心下摆要盖在裙子外面（`duo.js` 的 `HEM`）。
- 静止画里的线要自己有宽度：进了关卡，`pack.js` 只留每个角的方向，不留长短，靠“往外推多远”画出来的线会消失。样子要在关卡里看，只在自己的小页面里看不出来。
- 第 1 到 3 章里她的校服裙就是它：站着是垂好的（`duo.js` 的 `skirt`），跑起来在骨架上，一直连着摆。
- 手：手和前臂会把布压进去。垂着的手离胯太近时，骨架上的人自己会把手臂往外让（`yields`）；静止画里要在画手臂之前叫 `makeWay`。还不能坐着穿，下面没有椅子托着布。
- 花费：两次绘制，约 6200 个三角形；一张画面约 0.7 毫秒，从中间进场约 13 毫秒（没在手机上量过）。
- **换了身材、尺寸或动作以后自己查：** `node tools/skirt.cjs check --figure places/文件.js:名字`（她自己：`--figure places/duo.js:figure:her,uniform`）。走、跑、急停、上台阶、转身、大风一共 21 种动作，逐张画面量腿有没有穿出来、褶子有没有乱、手有没有陷进布里，约一分钟。`look` 出图。

## 旧鸟居和旧石头：places/oldgate.js、drystone.js（通用件，不照任何一座真的或电影里的）

样板间 `bench/?show=oldgate`（白天、黄昏、深夜各一段，`&peel=0.5&text=…&glow=0.2&cap=black&band=1&light=1` 试参数）。都是真实的米，站在 y = 0，正面朝 +z；和人放在一起时整体乘 `LIFE`。

```js
import { oldTorii } from 'places/oldgate.js';
import { oldLantern, dryWall, paleSteps } from 'places/drystone.js';
const g = oldTorii({ height: 6.4, width: 0.8, stout: 1.4, peel: 0.2, text: '' }); g.scale.setScalar(LIFE);
W.add(g, p.x, p.z, { ry: p.ry + Math.PI, solid: true });     // 匾朝着走过来的人
```

- `height` 到顶盖中间的高度，`width` 两柱间距是高度的几分之几，`stout` 柱子粗细（1 细，1.4 壮），`peel` 掉了多少漆（0 新，0.2 只在朝外的一面和木头边上有几道，0.5 一半是木头），`text` 匾上从上往下的字（空着就是一块旧木板），`red` 漆的颜色，`cap` 顶上是旧木板（`'wood'`）还是黑漆铁皮（`'black'`），`band: 1` 柱脚加黑箍，`glow` 背光和夜里还剩多少红（默认 0.06）。
- **要显得巨大，就给大的 `height`**：漆皮和木纹保持真实大小。只是镜头凑近，就放大整个组。贴到 1 米处看，漆的边、木头的裂口都是清楚的。约 4000 个三角形，一次绘制。
- `oldLantern({ height: 2.1, moss, light })`：`light` 0 到 1，默认不亮，演的时候用 `o.userData.light(k)` 点亮。`dryWall({ L, h, t, bend })`：石头一块块咬合，四面都有；`size` 石头大小，`round` 从劈开的方石（0）到圆毛石（1），`grass` 缝里的草。一米约 1700 个三角形，长墙分成几段放。`paleSteps({ n, w, rise, tread })`：向 −z 往上走，`userData.top(z)` 是那里的高度；常踩的中间没有青苔。
- 匾上的字用玩家机器上的明朝体或宋体，没有就是普通字体。

## 编好的绳子：places/braids.js（通用件，按常见组纽的编法算出来的）

样板间 `bench/?show=cords`：七根并排，线在上面跑。

```js
import { cords, cord } from 'places/braids.js';
W.add(cords({ n: 5, L: 60, w: 5, kinds: [{ pattern: 'arrow', across: 6, colours: [0xb4302a, 0xb4302a, 0xecdcc0] }, { pattern: 'twill', across: 4, colours: [0x2c4a78], colours2: [0xe6e0d0] }] }), x, z, { ry });
```

- 一排绳子从 z = 0 往 +z 躺着，**上表面正好在 y = 0，是平的**，线直接贴着跑；股线的高低是在着色器里算的，再近也不糊。
- `L` 长，`w` 宽，`n` 几根，`gap` 间隙（宽度的几分之几），`flat` 厚度（1 就是圆绳）。`pattern`：`'arrow'` 矢羽根（人字），`'twill'` 两股交叉（两组颜色不同就成菱形）；`across` 一排几列；`colours` 按股循环，最多 12 个；`fuzz` 绒毛，`shine` 0 棉 1 丝，`tassel: true` 两头扎好、散成穗。
- 单根 `cord({ path: [[x, y, z], …], flat: 1, … })` 可以垂着、绕着。
- 七根 5 米宽、150 米长约 15 万个三角形；绒毛只在近处画。

## 机位：engine/shots.js

`import { shot } from '../../shared/engine/shots.js'`（路径按自己的文件改）。`VIEWS = [{ b: 0, ...shot('wide') }, { b: 32, ease: 6, ...shot('tele', { turn: -8 }) }]`。

| 名字 | 是什么 | 用在 |
|---|---|---|
| follow | 平时跟在线后面 | 一章最多三分之一 |
| wide | 大远景，线很小 | 到一个地方、一个人 |
| tele | 长焦，远处的东西又近又大 | 鸟居、大树、塔、月亮、彗星 |
| side | 从侧面看，地方像长卷一样过去 | 走路、奔跑、电车、两个人面对面 |
| above | 往下看 | 屋顶、路口、雨伞、人群、花海，一次 8 到 16 拍 |
| low | 贴着地，花在镜头前，天很大 | 靠近一个人、坠落、惊叹 |

- 一处一种，相邻两处不能一样；一章至少用五种。第二个参数改数字。
- wide、tele 的镜头站在线后面四十多米：那一段身后不能有横在路上的东西（鸟居、桥、房子），否则会挡住。side 要看清线右前方那一侧的布景。
- 试一个机位：`bench/?show=town&view={"sky":0.4,"turn":50}`。竖屏已经调过，前方至少看得到三拍。

## 镜头停住不动

`LEVEL.still = [{ from, to, ease, wide: { p, t, fov }, tall: { p, t, fov } }]`：第 from 到 to 拍镜头站着不动，前后用 ease 拍平滑过去。p 和 t 是 [往左, 往上, 往画面里]，单位米，从这段路的中间量起。`W.rush((拍) => 到这一拍为止云一共多走了多远)` 让云和星星在这几拍里跑得快，水不跟着快：1000 大约是远处大云走 20 度。例子在 `places/day.js`。

**延时镜头**（Jerry 2026-12-26：“光芒可是一直在变的，云也是在飞速移动的”“太阳是要真的落下去，不是消失掉”），用 `places/lapse.js`：
- `lapse(from, to, [[k, 光, 收尾], …], { path, wind })` 把几个钟点连成一条不停也不跳的线，返回 `{ keys, wind, k }`：`keys` 给 `place()`，`wind` 给 `W.rush()`。`path(k)` 是天上太阳的 [方位, 高度]。
- 太阳要走完全程：从山脊、楼缝里出来，或一点点沉到山后面。不许原地淡出，也不许一拍一格地换天色。落山的例子是 `ch2/level/gate.js`（太阳是一张放在山后面的圆，山自己挡住它），日出是 `signals.js` 的 `ringDay`。
- 低太阳的光束用 `places/rays.js` 的 `sunRays(W, { path, k, strength })`，镜头动也对得准。
- 主光换边（太阳换成月亮）要在最暗的时候、从头顶上绕过去，不然树会突然变亮。
- 查：每 0.1 拍截一张，看整幅亮度的曲线有没有折。

**两位主角的远景**（Jerry 2026-12-26：不怼着脸拍）：`places/silhouette.js` 的 `silhouette(人, { dark, pale, edge })` 给出逆光的剪影，衣服和边光还看得出。两人之间的红绳永远是一条弯度连续的线（像苹果那样），有惯性，不许有折角：`ch1/level/p_void.js` 的 `cord()`、`ch4/level/tie.js`。

## 看图快一点

网址加 `?only=112,130`：只搭这几拍用到的地方，别的都不搭，云端半分钟内出图（整章要一两分钟）。`node skills/dancing-line-fan-level/scripts/stills.cjs --url "http://localhost:8765/levels/your-name/ch4/?only=112,130" --beats 114,118 …`。只用来看，交之前还是要跑整章的检查。

## 用了别人的数据，要写出处

`places/maps/` 和 `places/real/` 里的楼来自国土交通省 PLATEAU 三维城市模型（千代田区、港区、新宿区、涩谷区，2025 年度），公共数据许可 1.0，和 CC BY 4.0 兼容：要写出处，并说明加工过。**凡是用了 `realtown.js`、`realcity.js` 的章节，游戏里的“关于”要有这一行：**

> 出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成

跑步和走路的真人动作记录也要写作者：ACCAD, The Ohio State University（CC BY 3.0，`runs.js`）和 100STYLE（CC BY 4.0，`folkmoves.js`）。都写在 `shared/engine/i18n.js` 的 `credits` 里。
