# 自查工具

这些工具在没有显卡的云端机器上也能跑：用 Playwright 的无头 Chromium 加 SwiftShader 画 WebGL，用 Python 的 PIL 和 numpy 处理图片。都在一个真实的 72 小节关卡上实测过（结果见本文最后）。

工具只能抓数得出来的毛病。好不好看，最后还得靠眼睛对照原作和官方关卡（`../references/self-review.md`）。

## 准备

```
npm i -D playwright && npx playwright install chromium   # 机器上已经有 Playwright 的话跳过
pip install pillow numpy                                   # 图片工具
# ffmpeg：filmframes.py 要用
python3 -m http.server 8765                                # 在游戏的根目录起一个本地服务
```

## 游戏要留的"自查钩子"

### 网址参数

| 参数 | 作用 |
|---|---|
| `?mute` | 不出声、不弹选歌，用 `performance.now()` 当时钟，画面照常 |
| `?auto` | 游戏自己完美地点 |
| `?from=<小节>` | 从某一小节开始（带助跑） |
| `?at=<拍>` | 自动跑到那一拍后，把线和镜头停在那一拍；世界自己的时间（风、水、灯、正在播的动画）继续走 |
| `?fixed` | 不自动降分辨率 |

游戏时间要按真实时间（音频时钟）走，不按帧数。SwiftShader 只有几帧每秒，按帧数走的话拍子就乱了。

### `window.__review`

| 字段 | 必须 | 是什么 |
|---|---|---|
| `THREE` | 是 | 游戏用的 three.js 模块（工具用它投影和打射线） |
| `scene`, `camera` | 是 | 场景和正在用的镜头 |
| `lineWidth` | 是 | 线宽，米 |
| `beat()` | 是 | 画面现在显示的拍 |
| `state()` | 是 | `'title'` `'starting'` `'play'` `'pause'` `'fail'` `'end'` 等 |
| `head()` | 是 | 线头 `{x, y, z}`，y 是它脚下的面 |
| `pathAt(beat)` | 是 | 路线在那一拍的位置 `{x, y, z}`（和玩家怎么点无关） |
| `taps` | 是 | 拐角的拍号，从小到大 |
| `bpm` | | 有了它数字也用秒给出 |
| `hold(beat)` | tapcheck 要 | 把 `?at` 的停点移到另一拍 |
| `gems()` | | `{got, total}` |
| `fails()`, `fps()` | | 失败次数、帧率 |
| `ready()` | | 按一下键就会开始了（着色器编译完、提示出来） |
| `ignore` | | 遮挡测试要穿过去的东西：线本身、发光、天空 |
| `camOverride(v)` | | `v = {pos: [x,y,z], look: [x,y,z], fov}` 把镜头临时放到别处看近景；`null` 还原 |

已经写好的游戏不想改代码，就写一个适配层（`adapter.example.js`），用 `--adapter` 传给工具：它在页面自己的脚本之前加载，等游戏的全局变量出现后把它们对上。

## 工具

| 工具 | 查什么 | 用法 |
|---|---|---|
| `stills.cjs` | 指定拍的截图 + 数字：线的可见宽度、线头位置、前方能看见几拍、被什么挡住、画面里大概几样东西 | `node stills.cjs --url URL --beats 12,40.5,0-32:4 --out shots/r5_ [--portrait]` |
| `playthrough.cjs` | 自动跑完全程（0 失误、0 报错、全收集）；一下都不点必须很快失败 | `node playthrough.cjs --url URL [--out shots/run_ --every 20]` |
| `tapcheck.cjs` | 每个拐角点下去，附近有没有东西动 | `node tapcheck.cjs --url URL --bars 1-8` |
| `motion.cjs` + `motiondiff.py` | 不用点的直路上，世界在不在动 | `node motion.cjs --url URL --beats 30.5,77 --out shots/mo_` |
| `camsim.mjs` | 不开浏览器，一秒钟把镜头扫完全关 | `node camsim.mjs my-camera-model.mjs --runs` |
| `aircheck.py` | 远处（画面上方）是不是比近处柔和；和上一版比有没有变硬、发白 | `python3 aircheck.py --before old/r7_ --after new/r8_ --beats 12,80` |
| `palette.py` | 每张图的主色，排成色条和原作比 | `python3 palette.py strip.png a.jpg b.jpg` |
| `sheet.py` | 多张图拼成一张，带标签 | `python3 sheet.py out.jpg *.jpg --cols 4` |
| `beforeafter.py` | 改前改后左右排 | `python3 beforeafter.py out.jpg old/r7_ new/r8_ "12:卧室,80:峡谷"` |
| `filmframes.py` | 从原作视频按小节取帧（只取画面），拼联系表 | `python3 filmframes.py film.mp4 --offset 49.638 --bpm 100 --bars 1-72 --out study/film/` |
| `chartcheck.py` | 谱面的尺子：最短间隔、连点、空中、助跑、结尾、每段密度 | `python3 chartcheck.py chart.json` |

### 数字怎么读

- **`lwPct`**：线头处线的可见宽度（像在截图上量的那样，含侧面）占画面短边的百分比。官方竖屏截图线头处约 5%，靠近画面底部更粗。建议 4–9%。`lwFlatPct` 只量方块横向的宽度，约是前者的一半到三分之二。
- **`head`**：线头在画面里的位置（横、竖，0–1，竖向从上往下）。建议竖向 0.45–0.65。
- **`ahead` / `aheadS`**：前方连续看得见的路有几拍 / 几秒（最多量 8 拍）。`why` 说明为什么停在那里：出了画面，或者被什么挡住（物体的名字，没有名字就是几何体类型：给你的物体起名字，这里就好查）。建议至少 2 秒。
- **`hidden2`**：接下来 2 拍里被挡住的比例，应该是 0。`headHiddenBy`：线头被什么挡住，应该是 `null`。
- **`things` / `groups`**：画面里大概有几样"东西"、成几组。很粗略：同一组网格算一样东西，大量重复的小东西算一样，地板一样的扁东西不算，被挡住的不算。只适合和自己的上一版比；和官方比请人工数（官方每屏 15–30 样，3–5 组）。`hug`：贴着接下来 2 拍的路（2 个线宽以内）的东西有几样。
- **tapcheck**：它找的是"点了以后附近什么都没动"的拐角。同一时间段里拍子本身引起的变化（东西按时到位）也会被当成回应，所以它查不出回应好不好；连点时上一下的回应还没停，会盖住下一下：连点的结果用眼睛看。
- **motiondiff**：0.8 秒内变化超过 8 级灰度的像素比例。我们实测：有风的草原约 8%，石头为主的峡谷约 0.2%。接近 0 说明点击之间画面是静止的，看看是不是该有风、有光在动；但不要靠乱动把它堆上去。

### 镜头模型（camsim）

把镜头写成纯函数，导出这几样：

```js
export const lineWidth = 0.8, range = [0, 288], bpm = 100;
export const skip = [[121.2, 127.9]];                 // 特殊镜头，不算
export function route(beat) { return { x, y, z }; }  // 线在哪
export function camera(beat, portrait) { return { pos: [x, y, z], look: [x, y, z], fov }; }
```

和游戏共用同一张镜头表和同一套公式，这样模拟出来的就是玩家看到的（不含平滑和遮挡）。

## 注意

- 截图前工具会等 1.5 秒（`--settle`），让延迟加载的东西和阴影到位。
- 每个拍单独开一个页面，从前一小节左右开始自己跑过去，所以截到的就是玩家那一刻看到的；`--one-page` 更快但不那么真实。
- 页面的报错（`pageerror`、`console.error`）会一起打印出来。
- 原作和官方关卡的截图只放在私有的学习文件夹，不要拼进要分享的图里。

## 实测记录

在一个 72 小节（288 拍）的 Three.js 关卡上，云端 4 核、无显卡：

- `playthrough.cjs`：自动跑 186 秒到终点，0 失误、收集物 8/8、0 报错；不点的那次在第一个拐角后 0.57 拍失败。
- `stills.cjs`：每张约 20 秒；数字和项目里原来的量法一致（线头位置相同，可见宽度换成了截图量法）。
- `tapcheck.cjs`：第 3–6 小节 16 个拐角，15 个查到回应，1 个连点里的要人看；对照实验（在没有点击的地方查）大多查不到变化。
- `camsim.mjs`：0.3 秒扫完全关，横屏前方少于 3 拍的时间 0.6%，竖屏 1.5%，并列出了是哪几拍。
- `motion.cjs`：草原有风 7.7%，峡谷 0.2%（岩石不动，只有几丛灌木）。
