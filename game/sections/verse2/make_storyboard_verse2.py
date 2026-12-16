"""Build the verse 2 storyboard (docs/storyboard/verse2.html) from the chart.
Usage: python game/sections/verse2/make_storyboard_verse2.py <repo>
Same idea as docs/storyboard/make_storyboard.py (intro), own page layout."""
import html
import json
import math
import os
import sys

repo = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sys.path.insert(0, os.path.join(repo, 'chart'))
import linepath as lp  # noqa: E402

c = json.load(open(os.path.join(repo, 'chart', 'shelter.chart.json'), encoding='utf-8'))
off = c['audio']['offset_s']; spb = 60 / c['audio']['bpm']
B0, B1 = 192.0, 224.0
taps = [t for t in c['taps'] if B0 < t['beat'] <= B1]
pts = lp.main_path(c)
gem = next((g for g in c.get('gems', []) if g.get('section') == 'bamboo'), None)
cp = next((k for k in c.get('checkpoints', []) if B0 < k['beat'] <= B1 + 0.01), None)


def bar_of(b):
    return int(b // 4) + 1, b - (int(b // 4)) * 4 + 1


# ------------------------------------------------------------------ responses
FIRST = {193, 196, 201, 208.75, 212, 216.75}          # first tap of each vocal phrase
LAST_BAMBOO = 203.75


def response(i, b, prev, nxt, burst):
    b = round(b, 2)
    bar, bi = bar_of(b)
    bamboo = b < 206
    if bamboo:
        if b == 193:
            return '大', '竹林里的第一下：一束光从竹叶缝里落到拐角，水面一圈涟漪荡开，一朵白花在拐角外侧张开（路在这之前 4 拍就已经从倒影里浮上来了）'
        if b == LAST_BAMBOO:
            return '大', '涟漪荡开的同时，前方的竹子向两边倒开，让出一条出口（接第 52 小节的长直路）'
        if burst and nxt and nxt - b <= 0.26:
            return '中', '一对白花中的第一朵张开，涟漪'
        if burst:
            return '中', '一对白花中的第二朵紧跟着张开，两圈涟漪叠在一起'
        if b in FIRST:
            return '大', '这一句的第一下：一束光从叶缝落到拐角上，亮一下再退；涟漪大一圈，白花张开'
        if bi >= 4:
            return '中', '涟漪 + 白花；拐角外侧的一根竹子轻轻一晃，竹叶抖落几片'
        return '小', '涟漪荡开，拐角外侧一朵白花张开'
    # ice
    if b == 208.75:
        return '大', '冰面上第一下：三连击的第一根冰晶从冰下长出来，拐角周围的冰块由近到远亮一圈'
    if burst:
        k = [208.75, 209, 209.25, 216.75, 217, 217.25].index(b) % 3 + 1 if b in (208.75, 209, 209.25, 216.75, 217, 217.25) else 1
        if b == 216.75:
            return '大', '三连击第 1 下：冰晶长出来，拐角周围一大片冰块由近到远亮起来'
        return '中', '三连击第 %d 下：冰晶一根比一根高，冰面上一圈冷光的裂纹荡开' % k
    if b in FIRST:
        return '大', '这一句的第一下：拐角外侧长出一根高高的冰柱，拐角周围的冰块亮一圈再退'
    if b == 219.67:
        return '中', '冰晶 + 冷光圈，两边一大片冰块由近到远亮起来；后面整整一小节没有点击，镜头压低仰看冰墙之间的夜空'
    if b in (223.17, 223.58):
        return '中', '起拍：两根冰晶一左一右长出来，镜头开始抬起，交给副歌 2 的皇冠'
    return '小', '拐角外侧长出一小簇冰晶（长出、发光、退成冷蓝），冰面裂纹光圈'


rows = []
for i, t in enumerate(taps):
    b = float(t['beat'])
    prev = float(taps[i - 1]['beat']) if i else None
    nxt = float(taps[i + 1]['beat']) if i + 1 < len(taps) else None
    size, what = response(i, b, prev, nxt, t.get('burst', False))
    bar, bi = bar_of(b)
    rows.append((i + 1, b, off + b * spb, bar, bi, size, what, b < 206))

# ------------------------------------------------------------------ map
sel = [p for p in pts if 189 <= p[0] <= 226]
R2 = math.sqrt(2)
us = [(x + z) / R2 for _, x, z in sel]; ws = [(z - x) / R2 for _, x, z in sel]
W, pad = 940, 46
s = (W - 2 * pad) / (max(us) - min(us))
Hh = int((max(ws) - min(ws)) * s + 2 * pad + 40)


def P(x, z):
    return pad + ((x + z) / R2 - min(us)) * s, pad + 18 + (max(ws) - (z - x) / R2) * s


seg = []
for (b0, x0, z0), (b1, x1, z1) in zip(sel, sel[1:]):
    a, bb = P(x0, z0), P(x1, z1)
    col = '#3f8a5e' if b1 <= 206 else '#7b5ad6'
    if b1 <= B0 or b0 >= B1:
        col = '#c9ccd3'
    seg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{bb[0]:.1f}" y2="{bb[1]:.1f}" stroke="{col}" stroke-width="5" stroke-linecap="round"/>')
dots = []
for (i, b, t, bar, bi, size, what, bam) in rows:
    x, z = lp.at(pts, b); px, py = P(x, z)
    r = 8.5 if size == '大' else 5.5
    dots.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{r}" fill="#fff" stroke="#333" stroke-width="1.4"/>'
                f'<text x="{px:.1f}" y="{(py - 12) if i % 2 else (py + 21):.1f}" text-anchor="middle" font-size="11" fill="#333">{i}</text>')
bars = []
for bar in range(49, 58):
    x, z = lp.at(pts, (bar - 1) * 4.0); px, _ = P(x, z)
    bars.append(f'<line x1="{px:.1f}" y1="{pad - 26}" x2="{px:.1f}" y2="{Hh - 6}" stroke="#ddd" stroke-dasharray="3 4"/>'
                f'<text x="{px + 4:.1f}" y="{pad - 14}" font-size="12" fill="#888">{bar}</text>')
marks = []
if gem:
    x, z = lp.at(pts, gem['beat']); px, py = P(x, z)
    marks.append(f'<rect x="{px - 6:.1f}" y="{py - 6:.1f}" width="12" height="12" transform="rotate(45 {px:.1f} {py:.1f})" fill="#5fd0e6" stroke="#1d6a7a"/>')
if cp:
    x, z = lp.at(pts, cp['beat']); px, py = P(x, z)
    marks.append(f'<text x="{px:.1f}" y="{py + 6:.1f}" text-anchor="middle" font-size="18">♛</text>')
svg = (f'<svg viewBox="0 0 {W} {Hh}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;background:#fafafc;'
       f'border:1px solid #e3e5ea;border-radius:8px">' + ''.join(bars) + ''.join(seg) + ''.join(dots) + ''.join(marks) + '</svg>')

span_u = max(us) - min(us); span_w = max(ws) - min(ws)

tr = []
for (i, b, t, bar, bi, size, what, bam) in rows:
    cls = 'g' if bam else 'p'
    tr.append(f'<tr class="{cls}"><td>{i}</td><td>{bar}</td><td>{bi:.3g}</td><td>{t:.2f}</td><td>{size}</td><td>{html.escape(what)}</td></tr>')

CAM = [
    (49, '<b>俯视</b>（默认镜头）：在线头斜后上方约 20 米，往下看约 50°，前方 30 多米的路都看得见。竹林长在路两边高高低低的长苔土台上，竹竿和竹叶从画面四边划过；离镜头太近、或挡住线头的竹子会自动收起。'),
    (50, '俯视。'),
    (51, '俯视。最后一下（拍 203.75）之后到第 53 小节第一下之间有 5 拍没有点击，留给记忆点。'),
    (52, '<b>特殊镜头 1，记忆点"出竹林"</b>（拍 204–207.4）：竹子向两边倒开，镜头一路降到贴着水面、抬头看；夜落下来，天变成深紫配绯红，水面从线头开始结冰，冰块一圈圈亮起。拍 207.4 回到俯视，比第 53 小节第一下（拍 208.75）早 1.35 拍。'),
    (53, '俯视（稍微偏一点角度，让一边的冰墙进画）。'),
    (54, '俯视，偏角换到另一边。'),
    (55, '俯视。'),
    (56, '<b>特殊镜头 2，助跑小节</b>（拍 220.6–223）：整小节没有点击，镜头压低，仰看两边冰墙之间的紫红夜空；拍 223 回到俯视，比第 57 小节第一下（拍 224.08）早 1.08 拍。'),
]
cam = ''.join(f'<tr><td>第 {k} 小节</td><td>{v}</td></tr>' for k, v in CAM)

gem_note = ''
if gem:
    gb, gbi = bar_of(gem['beat'])
    gem_note = (f'<li><b>记忆碎片的位置：</b>谱面里竹林这颗碎片（"{html.escape(gem["memory"])}"）在拍 {gem["beat"]:.3f}，'
                f'也就是第 {gb} 小节，已经在冰崖里了，不在竹林。要么把碎片挪到第 49–51 小节，要么把这段记忆改成冰崖的。'
                f'测试页里先用一个占位的小钻石放在原位。</li>')

N = len(rows)
page = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>主歌 2 分镜表</title>
<meta name="claude:search" content="A storyboard for one section of a rhythm line game: a route map, a table of what happens on screen at every tap, camera notes per bar, how the road appears, and a list of models to build. Bamboo shallows then a purple-night ice cliff.">
<style>
  :root {{ --ink:#1d1f24; --mute:#6a6f7a; --line:#e3e5ea; --bg:#fbfbfc; --accent:#3f8a5e; --soft:#eef5f0; --acc2:#7b5ad6; }}
  @media (prefers-color-scheme: dark) {{ :root:not([data-theme="light"]) {{ --ink:#e8e9ec; --mute:#9aa0ab; --line:#30333a; --bg:#15171b; --soft:#1d2a22; }} }}
  :root[data-theme="dark"] {{ --ink:#e8e9ec; --mute:#9aa0ab; --line:#30333a; --bg:#15171b; --soft:#1d2a22; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; background:var(--bg); color:var(--ink); font:16px/1.7 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }}
  main {{ max-width:980px; margin:0 auto; padding:40px 16px 80px; }}
  h1 {{ font-size:28px; line-height:1.3; margin:0 0 8px; }}
  h2 {{ font-size:21px; margin:44px 0 12px; padding-top:8px; border-top:1px solid var(--line); }}
  .sub {{ color:var(--mute); margin:0 0 24px; }}
  .box {{ background:var(--soft); border-left:4px solid var(--accent); padding:14px 18px; border-radius:6px; margin:18px 0; }}
  .box p {{ margin:6px 0; }}
  .key {{ border-left-color:var(--acc2); }}
  table {{ width:100%; border-collapse:collapse; font-size:14.5px; margin:10px 0 6px; }}
  th, td {{ border-bottom:1px solid var(--line); padding:7px 8px; vertical-align:top; text-align:left; }}
  th {{ font-weight:600; background:rgba(127,127,140,.12); }}
  .t td:nth-child(-n+5) {{ white-space:nowrap; font-variant-numeric:tabular-nums; }}
  tr.g td:first-child {{ border-left:4px solid #3f8a5e; }}
  tr.p td:first-child {{ border-left:4px solid #7b5ad6; }}
  .wrap {{ overflow-x:auto; }}
  .legend span {{ display:inline-block; margin-right:16px; }}
  .sw {{ display:inline-block; width:22px; height:5px; border-radius:3px; vertical-align:middle; margin-right:6px; }}
  small {{ color:var(--mute); }}
  li {{ margin:4px 0; }}
  .shots {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr)); gap:14px; }}
  .shots figure {{ margin:0; }} .shots img {{ width:100%; height:auto; border-radius:6px; display:block; }}
  .shots figcaption {{ font-size:13.5px; color:var(--mute); margin-top:4px; }} .shots .tall img {{ max-width:300px; }}
  .chips span {{ display:inline-block; width:26px; height:26px; border-radius:6px; margin-right:4px; vertical-align:middle; border:1px solid rgba(0,0,0,.15); }}
</style>
</head>
<body>
<main>
<h1>主歌 2 分镜表：第 49–56 小节</h1>
<p class="sub">按谱面里的 {N} 下点击排的（<code>chart/shelter.chart.json</code>，拍 192–224，只跟人声乐句）。时间是短片版 mp3 里的秒数。2026-12-15，主歌 2 聊天。已做成能玩的实时 3D 段落，表里写的和游戏里一致。</p>

<div class="box">
  <p><b>这一段讲什么：</b>Drop 2 的大风草原之后，突然安静下来。前 4 小节，线在阴凉的竹林浅水里穿行，光从叶缝里一束束落下，水上漂着白花；第 52 小节一口气冲出竹林，夜落下来，水结成冰；后 4 小节在紫红夜空下，从两边一级级高起来的冰块和冰墙之间走过，走到第 57 小节的皇冠。</p>
  <p><b>回应语言：</b>竹林里是"<b>水</b>"：每一下一圈涟漪、一朵白花张开，每句第一下有一束光落到拐角。冰里是"<b>冰</b>"：每一下拐角外长出一簇冰晶，冰面上荡开一圈冷光，每句第一下长出高冰柱、拐角周围的冰块由近到远亮一圈。两半的乐句是同一个形状（5 下、5 下、6 下），所以回应也一一对应：水里的花，就是冰里的晶。</p>
  <p><b>路：</b>路出现得晚，从水面的倒影里浮上来（前半提前 4 拍，后半只提前 2 拍，所以后半更紧）。</p>
</div>

<div class="box key">
  <p><b>这段的记忆点：第 52 小节"出竹林"。</b>5 拍长直路里没有点击：竹子向两边倒开，镜头降到贴着水面抬头看，天从暗绿一下子换成深紫和绯红，水面从线头开始一路结冰，两边的冰块一圈圈亮起来。第 53 小节第一下之前镜头已经回到俯视，第一下正好落在冰上。</p>
</div>

<h2>一、路线俯视图</h2>
<p class="legend"><span><i class="sw" style="background:#3f8a5e"></i>竹林（第 49–52 小节）</span><span><i class="sw" style="background:#7b5ad6"></i>冰（第 53–56 小节）</span><span>白点 = 一下点击，大白点 = 大回应</span><span>◆ 记忆碎片　♛ 皇冠 2</span></p>
{svg}
<p><small>图转了 45°，线从左往右走；虚线和数字是每小节的开头。这一段大约 {span_u:.0f} × {span_w:.0f} 米。第 52 小节和第 56 小节各有一条长直路（36 米和 32 米），是换场和喘气的地方，也是画面最容易空的地方：竹林里靠落叶、晃动的光斑和划过的竹竿撑满，冰里靠飘的冰尘、闪烁的星星和一片片亮起的冰块。</small></p>

<h2>二、每一下点击发生什么</h2>
<div class="wrap">
<table class="t">
<thead><tr><th>#</th><th>小节</th><th>拍</th><th>秒</th><th>回应</th><th>画面上发生什么</th></tr></thead>
<tbody>
{chr(10).join(tr)}
</tbody>
</table>
</div>
<p><small>回应都正好从点击那一刻开始，0.15–0.3 秒到位（动作词汇：花和涟漪是 pop，冰晶是 grow，光束和冰块是 glow，路块是 rise）。点错或没点，回应就不出现：所以玩家能"听见"自己点对了。</small></p>

<h2>三、镜头</h2>
<p><small>照"镜头角度规则"：默认俯视，特殊角度只放在两段没有点击的长直路里，并在下一下点击前 1 拍之内回到俯视。实测（测试页逐帧统计，俯视 = 镜头往下看线头至少 38°）：<b>本段 19.2 秒里俯视占 81%</b>，每一下点击前 1 拍内都是俯视。线头始终在屏幕中心的框里；竹子、冰块、冰晶在屏幕上挡住线头时会自动收起（射线检查 0 次被挡）。</small></p>
<div class="wrap"><table><thead><tr><th>小节</th><th>镜头</th></tr></thead><tbody>{cam}</tbody></table></div>

<h2>四、路</h2>
<ul>
  <li><b>第 49–52 小节（竹林）：</b>水面下先出现一条淡淡发亮的倒影，然后路一块块（每块 1.8 米，正好一个十六分音符）从倒影里浮上来，比线早 4 拍到位。路是浅色的石板，在深色水面上一眼能看清。</li>
  <li><b>第 53–56 小节（冰）：</b>同样的做法，只是冰下的倒影换成冷蓝的光，路是冰砖，只比线早 2 拍浮上来，更紧张。</li>
  <li><b>第 56 小节：</b>谱面已改成空的助跑小节（没有点击），皇冠 2 前留出整整 1 小节直路，复活后有 2.4 秒助跑。路照样提前 2 拍浮上来。</li>
</ul>

<h2>五、要做的东西</h2>
<div class="wrap">
<table>
<thead><tr><th>东西</th><th>做法</th><th>数量</th><th>怎么动</th></tr></thead>
<tbody>
<tr><td>长苔土台</td><td>Blender：<code>bamboo2_bank.glb</code></td><td>约 190 块，高低不一</td><td>竹林走廊的"地形"：路两边铺满，竹子长在上面</td></tr>
<tr><td>河石</td><td>Blender：<code>bamboo2_rock.glb</code></td><td>约 10 块</td><td>贴着路边的浅水里</td></tr>
<tr><td>竹竿</td><td>Blender：<code>bamboo2_stalk.glb</code></td><td>约 340 根，只在路两边约 24 米宽的走廊里</td><td>一直随风轻晃；挡住线头或贴近镜头的自动收起；第 51 小节最后一下向两边倒开</td></tr>
<tr><td>竹叶</td><td>Blender：<code>bamboo2_leaves.glb</code></td><td>约 830 簇</td><td>跟着竹竿晃；拍子上抖落叶子</td></tr>
<tr><td>白花（带浮叶）</td><td>Blender：<code>bamboo2_flower.glb</code></td><td>点击 16 朵 + 水上 130 朵</td><td>点击时张开（pop）；平时随水轻轻起伏</td></tr>
<tr><td>冰块、冰墙</td><td>Blender：<code>icecliff2_block.glb</code>、<code>icecliff2_wall.glb</code></td><td>约 480 块：路边矮，越往外越高，走廊边上是冰墙（不做远处的大崖）</td><td>第 52 小节从近到远依次亮起；每句第一下拐角周围的冰块亮一圈（glow，每块单独发光）</td></tr>
<tr><td>冰晶簇</td><td>Blender：<code>icecliff2_shard.glb</code></td><td>点击 18 簇 + 冰面上 64 簇</td><td>点击时从冰下长出来（grow），发光再退</td></tr>
<tr><td>水面 / 冰面</td><td>代码（着色器）</td><td>1</td><td>光斑流动、涟漪；第 52 小节从线头开始结冰，涟漪变成裂纹光圈</td></tr>
<tr><td>光束</td><td>代码（半透明发光片）</td><td>10 束常亮 + 每句第一下落下的 3 束</td><td>一直慢慢呼吸；每句第一下落到拐角</td></tr>
<tr><td>天</td><td>代码（渐变）</td><td>1</td><td>竹林里暗绿；第 52 小节换成深紫 + 绯红，星星闪</td></tr>
<tr><td>落叶、冰尘</td><td>代码（粒子）</td><td>—</td><td>长直路上一直在动</td></tr>
<tr><td>路块</td><td>代码</td><td>129 块</td><td>从倒影里浮上来（rise）</td></tr>
</tbody>
</table>
</div>
<p class="chips"><small>颜色（原片风格卡）：</small> <span style="background:#0c1f18"></span><span style="background:#2f5a3a"></span><span style="background:#e9efd0"></span><span style="background:#ffffff"></span>　竹林：暗绿阴凉、黄绿光斑、白花　<span style="background:#24123e"></span><span style="background:#b8325a"></span><span style="background:#cfe4ff"></span><span style="background:#f4f8ff"></span>　冰：深紫、绯红、冰蓝（冰块压暗，冰砖路最亮）。粉色只留给线。</p>

<h2>六、截图（测试页实拍，静音）</h2>
<div class="shots">
<figure><img src="shots/desktop_bar50_grove.jpg" alt="第 50 小节，俯视竹林走廊"><figcaption>第 50 小节 · 俯视：竹子长在长苔土台上，路从水上穿过，白花和涟漪是点击的回应</figcaption></figure>
<figure><img src="shots/desktop_bar52_memory.jpg" alt="第 52 小节，出竹林"><figcaption>第 52 小节 · 记忆点（特殊镜头 1）：贴着冰面仰看，水从线头开始结冰，冰块亮起</figcaption></figure>
<figure><img src="shots/desktop_bar54_ice.jpg" alt="第 54 小节，俯视冰走廊"><figcaption>第 54 小节 · 俯视：两边冰块一级级高起来，冰砖路最亮，冰晶和冷光圈是点击的回应</figcaption></figure>
<figure><img src="shots/desktop_bar56_runup.jpg" alt="第 56 小节，助跑"><figcaption>第 56 小节 · 助跑（特殊镜头 2）：冰墙之间的紫红夜空</figcaption></figure>
<figure class="tall"><img src="shots/phone_bar50_grove.jpg" alt="手机竖屏，第 50 小节"><figcaption>手机竖屏 · 第 50 小节（虚线是线头必须待在里面的中心框）</figcaption></figure>
</div>

<h2>七、要你定的</h2>
<ol>
  {gem_note}
  <li>"竹林是水、冰是冰"这套回应语言对不对味？第 52 小节"出竹林、水结冰"当记忆点行不行？</li>
</ol>
</main>
</body>
</html>
'''
out = os.path.join(repo, 'docs', 'storyboard', 'verse2.html')
open(out, 'w', encoding='utf-8').write(page)
print('rows', N, 'span', round(span_u), round(span_w), '->', out)
