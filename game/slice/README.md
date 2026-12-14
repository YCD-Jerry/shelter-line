# 可玩切片：前奏（第 1–8 小节）

打开 `game/slice/index.html` 就能玩。点屏幕、按 **F** 或空格拐弯。

网址参数：`?mute` 静音（节拍照走）、`?auto` 线按谱面自己拐、`?fps` 显示帧率。

## 画面是怎么做的

游戏镜头是固定朝向的正交相机（水平 45°、俯 40°），所以布景不用"低模 + 烘焙光照贴图"，而是用 Cycles **按游戏镜头的方向直接渲成画面块**（每块 1024×1024，每米 40 像素），游戏把它们铺在路面所在的平面上。Cycles 的反弹光、玻璃、体积云、雾、软阴影都原样保留，手机只需要画几张贴图。

每块画面配一张**高度图**（这一像素看到的表面的 y）。沿着视线，越往深处越低，所以只看高度就知道实时的线是在布景前面还是后面，也能算出线的影子落在布景上的位置。

同一套布景渲两遍光：夜（第 1–4 小节）和晨（第 5–8 小节），游戏在第 4 小节最后一拍交叉淡入。另有两张低清全景图（夜、晨），给开场和结尾的拉远镜头用。

路和线是实时画的（Three.js，AgX 色调映射），然后和画面块一起过一遍与预览图相同的调色（泛光、暗部偏冷、分离色调、饱和度、暗角，参数来自 `art/blender/hq_wake.py` 的 NIGHT_LOOK / DREAMY）。

## 文件

| 文件 | 是什么 |
|---|---|
| `index.html`、`game.js` | 页面和渲染、镜头、音频、流程 |
| `core.js` | 不依赖引擎的逻辑：由谱面算路、线按真实点击拐弯、判定。迁 Unity 时只用 C# 重写这一个 |
| `core.test.mjs` | `node game/slice/core.test.mjs`：和 `chart/linepath.py` 对数，检查判定 |
| `vendor/three.module.min.js` | Three.js r170（固定版本，放进仓库） |
| `assets/wake/` | 画面块（`night_*`、`day_*` 的 WebP）、高度图（`h_*` PNG）、全景（`wide_*`）、`plates.json` |
| `bake/slice_layout.py` | 布局：路线（由谱面算）、穹顶和家具的位置、画面块范围 |
| `bake/bake_wake.py` | Blender 脚本：借用 `art/blender/hq_wake.py` 的建模函数搭场景，按谱面的路摆布景，渲画面块 |
| `bake/compare.py`、`compare/` | 游戏截图和建模预览图左右并排的对比图 |
| `bake/pack_plates.py` | 裁边、压成 WebP/PNG、写 `plates.json`，并报告布景在哪些拍挡住了线 |

## 重新烘焙（谱面第 1–8 小节改了，或建模改了）

```
blender -b -P game/slice/bake/bake_wake.py -- layout   # 先看一张低清总览（带路），约 3 分钟
blender -b -P game/slice/bake/bake_wake.py -- full     # 全部画面块，AMD 880M 上约 1–1.5 小时
python game/slice/bake/pack_plates.py
```

渲出的原图在 `%TEMP%/shelter-slice-raw`（不进仓库）。设 `SLICE_SKIP_DONE=1` 可以接着上次没渲完的继续。
谱面第 1–8 小节一改，路就变了，画面要重烘；游戏会在控制台提醒。
