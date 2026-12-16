"""Build the Drop 1 storyboard page (docs/storyboard/drop1.html) from the chart.

Usage: python game/sections/drop1/make_storyboard.py <repo>
Same method as docs/storyboard/make_storyboard.py (intro); the tap kinds here are the ones
game/sections/drop1/section.js uses (kindOf), so page and game say the same thing.
"""
import html
import json
import math
import os
import sys

repo = sys.argv[1] if len(sys.argv) > 1 else '.'
sys.path.insert(0, os.path.join(repo, 'chart'))
import linepath as lp  # noqa: E402

c = json.load(open(os.path.join(repo, 'chart', 'shelter.chart.json'), encoding='utf-8'))
off = c['audio']['offset_s']; spb = 60 / c['audio']['bpm']; mpb = lp.meters_per_beat(c)
B0, B1 = 32, 64                      # bar 9 beat 1 .. bar 17 beat 1
all_taps = [float(t['beat']) for t in c['taps']]
taps = [b for b in all_taps if B0 <= b < B1]
# Same walk as the slice and the realtime intro (from beat -2, so beat 0 is a turn).
pts, _ = lp.walk(all_taps, -2, (-2 * mpb, 0), c['line']['start_dir'], B1 + 2, mpb)
corner = {round(b, 3): (x, z) for b, x, z in pts}
gem = next((g for g in c.get('gems', []) if g.get('section') == 'build'), None)

RUN_BARS = (12, 16)


def kind(b):
    bar = int(b // 4) + 1; pos = round(b - (bar - 1) * 4, 3)
    if b == B0: return 'open'
    if bar in RUN_BARS: return 'run'
    return {0: 'down', 1: 'pair1', 1.25: 'pair2', 1.75: 'off'}.get(pos, 'pick')


ROMAN = '一二三四五六七八'
TEXT = {
    'down':  ('大', '一块巨石从云里砸在拐角前方路边的地块上，"轰"地一圈尘土；前方塔坑里的十字塔同时高一层（第 {n} 层，共 7 层）'),
    'pair1': ('中', '拐角左边一块地块"咔"地弹上来，和路边齐平'),
    'pair2': ('中', '右边那块紧跟着弹上来，两块像钳子一样把路夹紧'),
    'off':   ('小', '拐角处踢起一把碎石，翻着跟头飞出去（填满后面那段长直路）'),
    'pick':  ('小→中', '路边的地块上"啵"地冒出一座小方块房子（原片的方块城自己长出来）'),
}
RUN12 = ['线前方左边第 1 块地块升起来', '第 2 块，比上一块高', '第 3 块，再高一截', '第 4 块最高，四块连成往上的台阶']
RUN16 = {60: ('大', '最后一层（第 7 层）落到塔顶，塔身搭完'),
         61: ('中', '十字塔左边的横臂"咔"地伸出来'),
         62: ('中', '右边的横臂伸出来，十字的样子出来了'),
         63: ('中→大', '前后两条横臂一起伸出来'),
         63.5: ('最大', '塔尖落下，十字塔完成；下一拍（第 17 小节第 1 拍）一道光柱从云缝里砸在塔上，交给下一段')}
BASE = '每一下都有：拐角下那块石头"咔"地压实，往下沉一点再弹回，石缝里透出一圈暖白的光，一圈尘土散开。'

rows = []
n_down = 0
for i, b in enumerate(taps, 1):
    bar = int(b // 4) + 1; beat_in = b - (bar - 1) * 4 + 1
    k = kind(b)
    if k == 'open':
        n_down += 1
        size, what = '最大', ('记忆点：线从云海里冲出来，云层被撕开，镜头一下升到高处往下看，第一次看见整个世界：'
                            '脚下是一整片高高低低的风化石块，路是其中切出的一条，前方坑里的十字塔刚起头，石块正往线的前面飞来拼路。坑里的塔同时落下第 1 层')
    elif k == 'down':
        n_down += 1
        size, what = TEXT['down'][0], TEXT['down'][1].format(n=n_down)
    elif k == 'run' and bar == 12:
        size, what = '中→大', RUN12[int(b) - 44]
    elif k == 'run':
        size, what = RUN16[b if b != int(b) else int(b)]
    else:
        size, what = TEXT[k]
    rows.append((i, b, off + b * spb, bar, beat_in, size, what, k))

# ---------------------------------------------------------------- SVG map (rotated 45 deg: stairs go left -> right)
R2 = math.sqrt(2)
sel = [p for p in pts if B0 - 1 <= p[0] <= B1 + 1.01]
us = [(p[1] + p[2]) / R2 for p in sel]; ws = [(p[2] - p[1]) / R2 for p in sel]
W, pad = 940, 40
s = (W - 2 * pad) / (max(us) - min(us))
Hh = int((max(ws) - min(ws)) * s + 2 * pad + 40)


def P(x, z): return pad + ((x + z) / R2 - min(us)) * s, pad + 20 + (max(ws) - (z - x) / R2) * s


BAR_COL = ['#8d8576', '#a2978a', '#7f8ea6', '#c9a24a', '#8d8576', '#a2978a', '#7f8ea6', '#c9a24a']
seg = []
for (b0, x0, z0), (b1, x1, z1) in zip(sel, sel[1:]):
    a, bb = P(x0, z0), P(x1, z1)
    bar = min(16, max(9, int(((b0 + b1) / 2) // 4) + 1))
    col = BAR_COL[bar - 9] if B0 <= (b0 + b1) / 2 < B1 else '#cfd3da'
    seg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{bb[0]:.1f}" y2="{bb[1]:.1f}" stroke="{col}" stroke-width="6" stroke-linecap="round"/>')
dots = []
for (i, b, t, bar, bi, size, what, k) in rows:
    x, z = corner[round(b, 3)]; px, py = P(x, z)
    big = size in ('大', '最大')
    dots.append(f'<g><circle cx="{px:.1f}" cy="{py:.1f}" r="{9 if big else 5.5}" fill="#fff" stroke="#333" stroke-width="1.5"/>'
                f'<text x="{px:.1f}" y="{(py - 13) if i % 2 else (py + 22):.1f}" text-anchor="middle" font-size="11.5" fill="#333">{i}</text></g>')
if gem:
    gx, gz = lp.at(pts, gem['beat']); px, py = P(gx, gz)
    dots.append(f'<g><path d="M{px:.1f} {py-11:.1f} L{px+8:.1f} {py:.1f} L{px:.1f} {py+11:.1f} L{px-8:.1f} {py:.1f}Z" fill="#f1cf7a" stroke="#8a6b1f"/>'
                f'<text x="{px+12:.1f}" y="{py+4:.1f}" font-size="11.5" fill="#8a6b1f">碎片</text></g>')
bars = []
for bar in range(9, 18):
    x, z = lp.at(pts, (bar - 1) * 4); px, py = P(x, z)
    bars.append(f'<line x1="{px:.1f}" y1="{pad - 22}" x2="{px:.1f}" y2="{Hh - 8}" stroke="#ddd" stroke-dasharray="3 4"/>'
                f'<text x="{px + 4:.1f}" y="{pad - 10}" font-size="12" fill="#888">{bar}</text>')
svg = (f'<svg viewBox="0 0 {W} {Hh}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;background:#fafafc;border:1px solid #e3e5ea;border-radius:8px">'
       + ''.join(bars) + ''.join(seg) + ''.join(dots) + '</svg>')

span_x = max(p[1] for p in sel) - min(p[1] for p in sel); span_z = max(p[2] for p in sel) - min(p[2] for p in sel)

# ---------------------------------------------------------------- straights (where the screen would go empty)
straights = []
for (b0, x0, z0), (b1, x1, z1) in zip(pts, pts[1:]):
    if B0 <= b0 < B1 and b1 - b0 >= 1.5:
        straights.append((b0, b1, (b1 - b0) * mpb, (b1 - b0) * spb))

KIND_COL = {'open': 'k0', 'down': 'k1', 'run': 'k1', 'pair1': 'k2', 'pair2': 'k2', 'off': 'k3', 'pick': 'k3'}
tr = []
for (i, b, t, bar, bi, size, what, k) in rows:
    tr.append(f'<tr class="{KIND_COL[k]}"><td>{i}</td><td>{bar}</td><td>{bi:.3g}</td><td>{int(t // 60)}:{t % 60:05.2f}</td><td>{size}</td><td>{html.escape(what)}</td></tr>')
    if gem and b < gem['beat'] <= (rows[i][1] if i < len(rows) else 99):
        gt = off + gem['beat'] * spb
        tr.append(f'<tr class="gem"><td>◆</td><td>{int(gem["beat"] // 4) + 1}</td><td>{gem["beat"] - (int(gem["beat"] // 4)) * 4 + 1:.3g}</td><td>{int(gt // 60)}:{gt % 60:05.2f}</td><td>碎片</td>'
                  f'<td>记忆碎片"{html.escape(gem["memory"])}"浮在这段长直路的正中，线经过就收下：碎片"叮"地一亮，化成一颗小光点飞向远处的塔（用全关共用的碎片模型 common_shard）</td></tr>')

CAM = [
    ('默认（全段约 97% 的时间）', '俯视：从线头斜后上方往下看，俯角约 48°，离线 19 米、高 21 米，前方能看到约 3 秒的路；每小节轻轻"呼吸"一下（高度、角度微动），不抢眼'),
    ('第 9 小节第 1 拍', '亮相：冲出云团那一刻镜头升到高处（高 42 米、俯角约 54°，还是俯视），一拍之内落回默认俯视，正好赶上第 2 拍的连点'),
    ('第 10 小节，拍 37.75 → 39', '唯一的特殊角度：这一小节最长的直路（2.25 拍没有点击），镜头压低到侧面（高 5 米），看前面正在长高的十字塔；拍 39（下一下点击前 1 拍）已经回到俯视'),
    ('第 16 小节', '仍是俯视，慢慢升高一点（高 29 米），让前方路下的十字塔完整进画：横臂伸出、塔尖落下，下一拍光柱落在塔上'),
]
cam = ''.join(f'<tr><td>{html.escape(k)}</td><td>{html.escape(v)}</td></tr>' for k, v in CAM)
st = ''.join(f'<li>第 {int(a // 4) + 1} 小节，拍 {a:g} → {b:g}：{m:.1f} 米，{t:.2f} 秒</li>' for a, b, m, t in straights)

PAGE = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Drop 1 分镜表（第 9–16 小节）</title>
<meta name="claude:search" content="A storyboard sheet for one section of a rhythm line game level: a rotated top-down route map, a table of what happens on screen for every tap, a camera plan per bar, how the road is built and a list of models. Muted grey-brown stone colours on white. Also known as a shot list or beat sheet.">

<style>
  :root {{ --ink:#1d1f24; --mute:#6a6f7a; --line:#e3e5ea; --bg:#fbfbfc; --accent:#9a7a3a; --soft:#f4f1ea; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; background:var(--bg); color:var(--ink); font:16px/1.7 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }}
  main {{ max-width:980px; margin:0 auto; padding:40px 20px 80px; }}
  h1 {{ font-size:28px; line-height:1.3; margin:0 0 8px; }}
  h2 {{ font-size:21px; margin:44px 0 12px; padding-top:8px; border-top:1px solid var(--line); }}
  .sub {{ color:var(--mute); margin:0 0 24px; }}
  .box {{ background:var(--soft); border-left:4px solid var(--accent); padding:14px 18px; border-radius:6px; margin:18px 0; }}
  .box p {{ margin:6px 0; }}
  table {{ width:100%; border-collapse:collapse; font-size:14.5px; margin:10px 0 6px; }}
  th, td {{ border-bottom:1px solid var(--line); padding:7px 8px; vertical-align:top; text-align:left; }}
  th {{ font-weight:600; background:#f1f2f5; }}
  td:nth-child(-n+5) {{ white-space:nowrap; font-variant-numeric:tabular-nums; }}
  tr.k0 td:first-child {{ border-left:5px solid #c9a24a; }}
  tr.k1 td:first-child {{ border-left:5px solid #8d8576; }}
  tr.k2 td:first-child {{ border-left:5px solid #7f8ea6; }}
  tr.k3 td:first-child {{ border-left:5px solid #d9d4ca; }}
  tr.gem td {{ background:#fbf5e4; }}
  .wrap {{ overflow-x:auto; }}
  .sw {{ display:inline-block; width:22px; height:6px; border-radius:3px; vertical-align:middle; margin-right:6px; }}
  .chips span {{ display:inline-block; margin:2px 6px 2px 0; padding:2px 10px; border-radius:999px; font-size:13px; color:#fff; }}
  small {{ color:var(--mute); }}
  li {{ margin:4px 0; }}
  code {{ background:#f1f2f5; padding:1px 5px; border-radius:4px; font-size:.92em; }}
</style>
</head>
<body>
<main>
<h1>Drop 1 分镜表：第 9–16 小节（场景 build）</h1>
<p class="sub">按谱面里这 8 小节的 {len(rows)} 下点击排的（<code>chart/shelter.chart.json</code>，拍 32 到 64），每一下写清楚画面上发生什么。时间是短片版 mp3 里的分:秒。2026-12-15，Drop 1 聊天。这张表由 <code>game/sections/drop1/make_storyboard.py</code> 生成，游戏里的回应和它用同一套分类。</p>

<div class="box">
  <p><b>这一段讲什么：</b>她第一次动手造世界。线从前奏的穹顶门口冲出来，扎穿一团云，<b>豁然开朗</b>：脚下是一整片高高低低的风化石块，路就是从石块里切出来的一条；路本身是飞来的石块，一节一节拼上去；前方的坑里，一座十字形的石塔跟着重拍一层层长高。只做镜头里那条走廊，走廊外交给雾。</p>
  <p><b>回应语言：拼。</b>每一下点击都是一块石头"咔"地落位。每小节第 1 拍（重拍）最大：一块巨石从天上砸在路边，前方的塔高一层；中间紧挨的两下是一对：路两边的地块一左一右弹上来；第三下小：踢起碎石；末尾的弱起：路边冒出一座小方块房子。第 12、16 小节是连续四下：第 12 小节四块地块一级比一级高，第 16 小节把十字塔拼完。</p>
  <p><b>颜色：</b>主色是灰褐风化石块和阴天灰蓝（照原片风格卡 <code>art/film-style.md</code>），点缀色是光柱的暖白（石缝的光、最后的光柱；照风格圣经 <code>art/style-bible.md</code>）。粉色只留给线。不学饭制的沙黄色。</p>
  <p class="chips"><span style="background:#4a453f">深石 #4a453f</span><span style="background:#8a8272">风化石 #8a8272</span><span style="background:#9d9381">地块 #9d9381</span><span style="background:#e2dccd;color:#333">路面 #e2dccd</span><span style="background:#8f8673">路侧 #aaa18e</span><span style="background:#9aa9bf;color:#333">阴天 #9aa9bf</span><span style="background:#a7b1bf;color:#333">雾 #a7b1bf</span><span style="background:#fff6e4;color:#333">光柱白 #fff6e4</span></p>
</div>

<h2>一、路线俯视图</h2>
<p><span><i class="sw" style="background:#8d8576"></i>每小节一种颜色，循环</span>　白点 = 一下点击，大白点 = 大回应，◆ = 记忆碎片</p>
{svg}
<p><small>图转了 45°，线从左往右走；虚线和数字是每小节的开头。这一段的路大约 {span_x:.0f} × {span_z:.0f} 米。每小节的骨架都一样：重拍拐一下、紧接两下急拐、再拐一下，然后一段长直路，最后一个弱起；第 12、16 小节是连续四下。</small></p>

<h2>二、每一下点击发生什么</h2>
<p><small>{html.escape(BASE)}下表写的是在这之上加的那一个回应。左边色条：<b style="color:#c9a24a">金</b> = 记忆点，<b style="color:#8d8576">深</b> = 大（重拍、连续四下），<b style="color:#7f8ea6">蓝</b> = 成对的中回应，<b style="color:#bdb6a8">浅</b> = 小回应。回应都<b>正好在点击那一刻开始</b>，0.15–0.3 秒到位。</small></p>
<div class="wrap">
<table>
<thead><tr><th>#</th><th>小节</th><th>拍</th><th>时间</th><th>回应大小</th><th>画面上发生什么</th></tr></thead>
<tbody>
{''.join(tr)}
</tbody>
</table>
</div>

<h2>三、镜头</h2>
<p><small>线头始终在屏幕中心的框里，镜头只改高度、角度和远近（照引擎接口 <code>camera()</code> 返回的提示，由引擎平滑过渡）。照 <code>docs/handoff.md</code>"镜头角度规则"：默认俯视，特殊角度只放在之后 1.5 拍以上没有点击的地方，并在下一下点击前 1 拍回到俯视。原片"碎石从前景飞过"改成：俯视镜头里，长直路上一块碎石从画面左右边缘掠过，不经过线。</small></p>
<div class="wrap"><table><thead><tr><th>什么时候</th><th>镜头</th></tr></thead><tbody>{cam}</tbody></table></div>

<h2>四、路的处理</h2>
<ul>
  <li><b>路就是飞来的石块。</b>线前方的路一块一块从四面八方的空中飞过来，翻着跟头落位，落位时轻轻一顿。每块石头在线到达前 2 拍（1.2 秒、14 米）已经拼好，拐角提前看得清；更远的地方能看见石块还在半路上飞。</li>
  <li><b>走过的路会塌。</b>线走过 4 拍以后，身后的路石一块块松开、翻着往下掉，落进石块的缝里。这样身后永远在动，也不留一条长尾巴挡画面。</li>
  <li><b>路是从地形里切出来的一条。</b>路两边铺满 2 米、4 米见方的石块，高高低低，靠近路的比路面低半米到一米，离路越远越高；路面是画面里最亮的颜色。走廊宽约一屏（桌面每边 30 米、手机每边 20 米），外面什么都不做，雾在 30–95 米之间把它收掉。</li>
  <li>引擎接口里写 <code>road: 'hidden'</code>：引擎不画自己的路，路由这一段自己拼。判定照常用谱面的路。</li>
</ul>

<h2>五、长直路上一直在动的东西</h2>
<p><small>画面最容易空的是长直路。这一段的长直路：</small></p>
<ul>{st}</ul>
<p>这些地方：一块碎石从画面左右边缘掠过（只在长直路上，不经过线）；拐角踢起的碎石飞出去；身后的路在塌；悬浮的石块一直在慢慢浮动、自转；云在路下面慢慢飘。</p>

<h2>六、要做的东西</h2>
<table><thead><tr><th>东西</th><th>怎么做</th><th>用在哪</th></tr></thead><tbody>
<tr><td>路石（3 种）</td><td>Blender：<code>build_block.glb</code>（顶面 <code>pal_road</code>、侧面 <code>pal_road_side</code>）</td><td>拼路、塌路</td></tr>
<tr><td>地块（2 种）</td><td>Blender：<code>build_terrain.glb</code>，2×2×10 米的石柱，游戏里放大成 2 米或 4 米一格，按三种石色实例化</td><td>铺满走廊；成对弹起、第 12 小节的台阶</td></tr>
<tr><td>碎岩（4 种）</td><td>Blender：<code>build_rock.glb</code></td><td>走廊上方少量浮石、踢起的碎石、长直路上从画面边缘掠过的石头</td></tr>
<tr><td>小方块房子（4 种）和大石块</td><td>Blender：<code>build_city.glb</code></td><td>弱起冒出的房子、远处地块上的小城；重拍砸下来的巨石</td></tr>
<tr><td>云团（1 种）</td><td>Blender：<code>build_cloud.glb</code></td><td>开头冲穿的那团云</td></tr>
<tr><td>主角：十字塔（塔层、横臂、塔尖）</td><td>Blender：<code>build_tower.glb</code></td><td>前方塔坑里，每个重拍长一层，第 16 小节拼成十字</td></tr>
<tr><td>主角：记忆碎片、光柱</td><td>全关共用 <code>common_shard.glb</code>、<code>common_pillar.glb</code></td><td>拍 58.25 的碎片；第 17 小节第 1 拍落在塔上的光柱</td></tr>
<tr><td>天、走廊下的暗底、尘土圈</td><td>代码生成</td><td>全段</td></tr>
</tbody></table>
<p><small>15 个模块加 3 个主角物件；这一段自己的模型加起来 149 KB（6 个 glb、1842 面），加上两个共用模型 175 KB。所有模型由 <code>art/blender/build_kit.py</code> 一个脚本生成，材质名是全关共用的调色板键（<code>pal_road</code>、<code>pal_road_side</code>、<code>pal_rock</code>、<code>pal_stone*</code>、<code>pal_cloud</code>），已用 <code>common_audit.py</code> 自查通过。</small></p>

<h2>七、这一段的记忆点</h2>
<div class="box"><p><b>第 9 小节第 1 拍：冲出云海。</b>前奏最后线冲出穹顶门洞，这一拍线扎穿云层，云被撕开，镜头一下升到高处往下看（还是俯视），第一次看清整个世界：脚下的方块城、半空里搭了一半的十字塔、满天往路上飞的石头。之后整整 8 小节，这座塔跟着重拍一层层长高，到第 16 小节最后半拍拼成十字，光柱落下。</p></div>

<h2>八、和原计划不一样的地方</h2>
<ul>
  <li>天色：<code>art/scene-plan.md</code> 写的是"灰蓝石块配晴天"，后来的原片风格卡 <code>art/film-style.md</code> 改成"灰褐风化石块，阴天灰蓝"。这里照风格卡做阴天。</li>
  <li>记忆碎片和最后的光柱用全关共用的 <code>common_shard.glb</code>、<code>common_pillar.glb</code>。</li>
  <li>最后那道光柱落在第 17 小节第 1 拍，已经是下一段（主歌 1）的开头；峡谷段正好用"光柱"做回应，可以接上。需要总指挥跟下一段对一下。</li>
</ul>
</main>
</body>
</html>
'''
out = os.path.join(repo, 'docs', 'storyboard', 'drop1.html')
open(out, 'w', encoding='utf-8').write(PAGE)
print('rows', len(rows), 'straights', len(straights), 'span', round(span_x), round(span_z), '->', out)
