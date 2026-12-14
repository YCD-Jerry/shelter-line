# 现成素材调研 v0（2026-12-13）

画风：Jerry 定了先照草原样板来（低多边形、平面着色、纯色、粉彩、柔雾）。
做法：能搬的就搬现成的 CC0 素材，用脚本统一改成我们的规矩；场景的"招牌物件"自己建。

## 素材库

| 来源 | 许可证（已在官网核对） | 风格 | 格式 | 备注 |
|---|---|---|---|---|
| [Kenney](https://kenney.nl/assets/category:3D) | CC0，可随意用、可再分发，不用署名 | 平面配色低模，最接近我们 | GLB/FBX/OBJ | 新包的颜色在一张调色贴图里，导入时要把贴图颜色转成纯色材质 |
| [Quaternius](https://quaternius.com) | 包页面写 CC0；但 2026-08-28 起有新的"Quaternius 素材许可"，不许把素材本身当素材再分发 | 平面低模（老包）/ 带贴图（Stylized Nature MegaKit） | FBX/OBJ/Blend，部分 glTF | 仓库是公开的，原样放进去可能算再分发；用前要按下载时附带的许可证文件再确认 |
| [Poly Pizza](https://poly.pizza) | 每个模型单独标，多数 CC-BY（要署名），少数 CC0 | 作者很杂，风格不统一 | GLB | 什么都搜得到：鸟居、电线杆、日式房子、秋千、蛋糕、竹子、冰柱、火箭 |

## Kenney 里可能用上的包（都是 CC0）

furniture-kit（140，床、灯、柜子、沙发、电视、浴缸、盆栽）、nature-kit（330，树、岩石、悬崖块、草、花）、food-kit（200，蛋糕）、holiday-kit（100，圣诞）、space-kit（150）、city-kit-commercial（50，高楼，做远景城市）、city-kit-suburban（40）、city-kit-roads（90，路灯）、brick-kit（290）、mini-forest（20）、graveyard-kit（90，枯树）。
每个包里具体有哪些模型，要下载后才能看到。
2026-12-13 按 Jerry 的意思只下载了最关键的两个：furniture-kit（5.1 MB，140 个）和 nature-kit（10.5 MB，329 个），放在仓库外的临时文件夹。许可证文件写的都是 CC0；全是纯色材质，没有贴图。能用的见 [scene-sheets.md](scene-sheets.md) 末尾。其余的包（包括 Quaternius）没下载，大部分东西自己建。
挑选用的总表脚本：`art/blender/contact_sheet.py`。

## 每段的打算（★ = 招牌物件，自己建）

| 段 | 搬现成的 | 自己建 |
|---|---|---|
| 前奏 wake | 床、五斗柜、吊灯、盆栽（Kenney furniture） | ★玻璃穹顶骨架、★心形抱枕、平板 |
| Drop 1 build | — | ★飞来拼塔的石块（方块，几行脚本） |
| 主歌 1 canyon | 树（Kenney nature） | ★红岩台地 |
| 副歌 1 aurora | 雪松（Kenney nature / Quaternius） | 冰柱（锥体）、极光（游戏里的着色器） |
| Drop 2 meadow | 远景城市（Kenney commercial）、秋千（Poly Pizza 或自己建） | 大树、草、石柱（样板已有） |
| 主歌 2 bamboo | 竹子（Poly Pizza，或自己建：竹节就是圆柱） | ★紫夜冰崖 |
| 副歌 2 glitch | 枯树（Kenney graveyard / Quaternius） | 黑白红方块 |
| 预备 drop rebuild | 电线杆、日式房子、樱花树（Poly Pizza，要署名） | 街道布局 |
| 最终 drop memory | 蛋糕（Kenney food）、秋千、小熊、鸟居（Poly Pizza） | ★按孩子尺寸放大后的摆法、花瓣 |
| 尾奏 launch | 远景城市（Kenney commercial）、舱（Quaternius space / Kenney space） | ★巨大星球、发射光柱、天空之镜、星空 |

## 特效不用建模，游戏里现成的做法

- 极光：几条竖着的带子网格加渐变透明的着色器（网上的极光着色器多是全屏的，我们要改成低模带子）。
- 草图上色：每个模型同时生成一份白色描边（three.js 的 EdgesGeometry），填色按"离线头多远"慢慢显出来；参考 Codrops 的进度遮罩揭示教程。
- 光柱、星空、花瓣：叠加发光的圆柱、点精灵、粒子。

## 统一的导入流程（准备写成 art/blender/import_kit.py）

导入 → 缩放到米、原点放底面中心、正面朝 −Y → 贴图颜色转纯色、合并到不超过 4 个调色板材质 → 检查面数 → 导出 `场景代号_物件名.glb` → 在 `art/CREDITS.md` 记来源、作者、许可证。

## 前人踩过的坑（拼素材包常见）

| 坑 | 对策 |
|---|---|
| 几家素材混用，风格不统一 | 一律换成我们的调色板纯色，同一场景尽量只用一家 |
| 大小、朝向、原点各不相同 | 导入脚本统一处理，每件都在预览场景里和路、线比一下 |
| 带贴图或面数过高 | 转纯色；超标的减面或换掉 |
| 忘了署名，或用了不许再分发的素材 | 每件都记进 CREDITS；公开仓库优先用 CC0 |
