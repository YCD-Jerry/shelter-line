"""生成主歌 1 峡谷段的分镜表 docs/storyboard/canyon.html（数据来自谱面和同目录的 plan.js）。

用法：python game/sections/canyon/make_storyboard.py
"""
import html
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(REPO, "chart"))
import linepath as lp  # noqa: E402

chart = json.load(open(os.path.join(REPO, "chart", "shelter.chart.json"), encoding="utf-8"))
src = open(os.path.join(HERE, "plan.js"), encoding="utf-8").read()
PLAN = json.loads(src[src.index("{", src.index("PLAN")):src.rindex("}") + 1])

off = chart["audio"]["offset_s"]
spb = 60 / chart["audio"]["bpm"]
mpb = lp.meters_per_beat(chart)
all_taps = [float(t["beat"]) for t in chart["taps"]]
burst = {round(float(t["beat"]), 4) for t in chart["taps"] if t.get("burst")}
# 和 game/slice 一样：从拍 −2 出发，拍 0 那一下也拐
pts, _ = lp.walk(all_taps, -2, (-2 * mpb, 0), chart["line"]["start_dir"], 100, mpb)
F, T = PLAN["from"], PLAN["to"]
taps = [b for b in all_taps if F < b < T]
R2 = math.sqrt(2)


def uw(x, z):
    return (x + z) / R2, (z - x) / R2


def xz(u, w):
    return (u - w) / R2, (u + w) / R2


def path_dist(x, z, b0=60, b1=100):
    best = 1e9
    b = b0
    while b <= b1:
        px, pz = lp.at(pts, b)
        best = min(best, math.hypot(px - x, pz - z))
        b += 0.125
    return best


mesas = []
for m in PLAN["clusters"]:
    hx, hz = lp.at(pts, m["beat"])
    hu, hw = uw(hx, hz)
    x, z = xz(hu + m["ahead"], hw + m["lat"])
    mesas.append({**m, "x": x, "z": z})


def smooth(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def special_w(sp, b):
    return smooth((b - sp["in"][0]) / (sp["in"][1] - sp["in"][0])) * (1 - smooth((b - sp["out"][0]) / (sp["out"][1] - sp["out"][0])))


N = 3200
top_n = sum(1 for k in range(N) if all(special_w(sp, F + (T - F) * k / N) == 0 for sp in PLAN["specials"]))
TOP_SHARE = 100 * top_n / N
nxt = lambda b: min(t for t in all_taps if t > b)
for sp in PLAN["specials"]:      # the rule: starts with >= 1.5 beats free, back to top-down >= 1 beat before the next tap
    assert nxt(sp["in"][0]) - sp["in"][0] >= 1.5 and nxt(sp["in"][0]) - sp["out"][1] >= 1.0, sp

phr = PLAN["phrases"]


def phrase_of(b):
    k = max(i for i, p in enumerate(phr) if p <= b + 1e-6) if b >= phr[0] - 1e-6 else -1
    return k


def side(lat):
    return "正前方" if abs(lat) < 12 else ("右边" if lat > 0 else "左边")


ORD = "一二三四五六七"
rows = []
for i, b in enumerate(taps, 1):
    bar = int(b // 4) + 1
    bi = b - (bar - 1) * 4 + 1
    k = phrase_of(b)
    in_phrase = sum(1 for t in taps if phr[k] < t <= b + 1e-6) if k >= 0 else 0
    is_burst = round(b, 4) in burst
    if any(abs(b - p) < 1e-4 for p in phr):
        m = mesas[k]
        if abs(b - 95.25) < 1e-4:
            size = "最大"
            what = ("记忆点：最后一下。线刚从大树旁边过去，右前方落下全段最粗的一道光柱，光里的一大片岩块一起长高到 16 米左右，"
                    "成了一座塔林；整条走廊被暖光照亮，树叶飘过路面（接副歌 1 的金色树影）")
        else:
            size = "大"
            what = (f"第{ORD[k]}句开头：{'右' if m['lat'] > 0 else '左'}前方约 20 米落下一道暖白光柱，光里那一片红岩块一起慢慢长高"
                    f"（最多再高 {m['lift']} 米，约 1 秒到顶，落位轻轻一沉），光柱随后散开；同时拐角外侧也落一道细光、升起一根石笋，路角亮一下")
    elif is_burst:
        size = "中"
        what = "连点：拐角外侧又一根石笋挨着上一根升起，一根比一根高，像一级级台阶；细光一闪"
    else:
        size = "小"
        what = (f"拐角外侧落下一道细光，一根石笋从红沙里升起（这一句第 {in_phrase} 根，比上一根高一点），"
                f"脚下扬起一圈红沙，路角亮一下")
    rows.append((i, b, off + b * spb, bar, bi, size, what))

EVENTS = [
    (64, "进场", "第 17 小节第 1 拍（没有点击，接 Drop 1 的尾巴）：一道宽光从线头往前扫过去，走廊两边的红岩块跟着光一排排从沙里升起来，红色世界铺开（镜头保持俯视）"),
    (76.2, "换气", "第 20 小节整小节没有点击（约 2.5 秒长直路）：特殊镜头之一。镜头落到路的正后方贴地（约 2 米），顺着峡谷看出去：两边是层层叠叠的红岩块，上面是钴蓝的天和白云；拍 79 之前回到俯视"),
    (91.5, "大树", "第 24 小节（约 2.2 秒长直路）：特殊镜头之二。贴地从路后方看，路左边一棵深绿大树，树冠伸到天上，叶子飘过路面；拍 94.25 之前回到俯视"),
]

# ---------------------------------------------------------------- SVG 俯视图（转 45°，线从左往右）
seg_pts = [(b, x, z) for b, x, z in pts if 60 <= b <= 97]
x60, z60 = lp.at(pts, 62)
x97, z97 = lp.at(pts, 97)
poly = [(62, x60, z60)] + [p for p in seg_pts if 62 < p[0] < 97] + [(97, x97, z97)]
objs_uw = [uw(p[1], p[2]) for p in poly] + [uw(m["x"], m["z"]) for m in mesas]
us = [a for a, _ in objs_uw]
ws = [c for _, c in objs_uw]
W, pad = 940, 40
umin, umax = min(us) - 12, max(us) + 12
wmin, wmax = min(ws) - 26, max(ws) + 26
s = (W - 2 * pad) / (umax - umin)
Hh = int((wmax - wmin) * s + 2 * pad)


def P(x, z):
    u, w = uw(x, z)
    return pad + (u - umin) * s, pad + (w - wmin) * s


svg = []
for bar in range(17, 26):
    px, py = P(*lp.at(pts, (bar - 1) * 4))
    svg.append(f'<line x1="{px:.1f}" y1="12" x2="{px:.1f}" y2="{Hh-6}" stroke="#e7d8cf" stroke-dasharray="3 4"/>'
               f'<text x="{px+4:.1f}" y="24" font-size="12" fill="#9a8a80">第{bar}小节</text>')
for m in mesas:
    px, py = P(m["x"], m["z"])
    svg.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{m["r"]*s:.1f}" fill="#b4532f" fill-opacity=".55" stroke="#7a2f1c"/>'
               f'<text x="{px:.1f}" y="{py+4:.1f}" text-anchor="middle" font-size="11" fill="#fff">{ORD[mesas.index(m)]}</text>')
for (b0, x0, z0), (b1, x1, z1) in zip(poly, poly[1:]):
    a, c = P(x0, z0), P(x1, z1)
    col = "#d8c7ba" if b1 <= 64.001 or b0 >= 96 else "#e04f86"
    svg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{c[0]:.1f}" y2="{c[1]:.1f}" stroke="{col}" stroke-width="4" stroke-linecap="round"/>')
tb = PLAN["tree"]["beat"]
tx, tz = lp.at(pts, tb)
tu, tw = uw(tx, tz)
px, py = P(*xz(tu, tw + PLAN["tree"]["lat"]))
svg.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{5*s:.1f}" fill="#2f6a3a" fill-opacity=".8"/><text x="{px:.1f}" y="{py-9*s-4:.1f}" text-anchor="middle" font-size="12" fill="#2f6a3a">大树</text>')
# the corridor band (24 m each side) drawn under everything
svg.insert(0, '<g opacity=".16">' + "".join(f'<circle cx="{P(*lp.at(pts, bb))[0]:.1f}" cy="{P(*lp.at(pts, bb))[1]:.1f}" r="{24*s:.1f}" fill="#b4532f"/>' for bb in [62 + 0.5 * k for k in range(71)]) + '</g>')
for (i, b, t, bar, bi, size, what) in rows:
    x, z = lp.at(pts, b)
    px, py = P(x, z)
    r = 7 if size in ("大", "最大") else 4.5
    svg.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{r}" fill="#fff" stroke="#333" stroke-width="1.3"/>')
    if size in ("大", "最大"):
        svg.append(f'<text x="{px:.1f}" y="{py-11:.1f}" text-anchor="middle" font-size="12" font-weight="600" fill="#333">{i}</text>')
svg_html = (f'<svg viewBox="0 0 {W} {Hh}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="峡谷段路线俯视图" '
            f'style="width:100%;height:auto;background:#fbf6f2;border:1px solid #eadfd8;border-radius:8px">' + "".join(svg) + "</svg>")

# ---------------------------------------------------------------- 表格
tr = []
ev = sorted(EVENTS)
for (i, b, t, bar, bi, size, what) in rows:
    while ev and ev[0][0] < b:
        eb, en, et = ev.pop(0)
        tr.append(f'<tr class="ev"><td>—</td><td>{int(eb//4)+1}</td><td></td><td>{off+eb*spb:.2f}</td><td>{en}</td><td>{html.escape(et)}</td></tr>')
    cls = "big" if size in ("大", "最大") else ""
    tr.append(f'<tr class="{cls}"><td>{i}</td><td>{bar}</td><td>{bi:g}</td><td>{t:.2f}</td><td>{size}</td><td>{html.escape(what)}</td></tr>')

CAM_TXT = {
    "默认（约 {:.0f}% 的时间）".format(TOP_SHARE): "俯视：线头后方 22 米、上方 20 米，俯角约 42°，前方能看到 60 米以上的路（约 5 秒）。每小节绕线头左右偏 6–12°，让画面有一点呼吸；线头一直在画面中心。",
    "第 17 小节": "俯视。进场的一道光从线头往前扫，走廊里的岩块一排排升起来。",
    "第 20 小节（拍 76.25–79）": "特殊镜头一·换气：整小节没有点击。0.7 拍内落到路正后方贴地（约 2 米），顺着峡谷看天和云，拍 78.3 起回升，拍 79 回到俯视（下一下点击在拍 80）。",
    "第 24 小节（拍 91.8–94.25）": "特殊镜头二·大树：长直路。贴地从路后方看大树和天，拍 94.25 回到俯视（下一下在拍 95.25）。",
    "第 24 小节最后一下（拍 95.25）": "俯视。记忆点那一下不在特殊镜头里（下一拍就是副歌的第一下），光柱和塔林在画面右上方升起。",
}
cam = "".join(f"<tr><td>{html.escape(k)}</td><td>{html.escape(v)}</td></tr>" for k, v in CAM_TXT.items())

import base64
def _img(name, cap):
    b = base64.b64encode(open(os.path.join(REPO, "art", "previews", name), "rb").read()).decode()
    return f'<figure style="margin:0"><img alt="{cap}" src="data:image/jpeg;base64,{b}" style="width:100%;height:auto;border-radius:8px;display:block"><figcaption><small>{cap}</small></figcaption></figure>'
shots_html = ('<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:12px;align-items:start">'
              + _img("canyon_game_portrait.jpg", "手机竖屏，俯视，第 19 小节（拍 73.5）：线身后也是走廊里的岩块")
              + '<div style="display:grid;gap:12px">' + _img("canyon_game_landscape.jpg", "桌面横屏，俯视，第 22 小节第一下（拍 84.3）：右前方光柱、光里的岩块长高，拐角外的石笋和路角发亮")
              + _img("canyon_game_finale.jpg", "记忆点之后（拍 96.4，俯视）：最粗的光柱、塔林、左边的大树") + '</div></div>'
              + '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;margin-top:12px">'
              + _img("canyon_game_breath.jpg", "特殊镜头一·换气（拍 77.6）") + _img("canyon_game_tree.jpg", "特殊镜头二·大树（拍 93.0）") + '</div>')
n_big = sum(1 for r in rows if r[5] in ("大", "最大"))
page = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>峡谷分镜表</title>
<meta name="claude:search" content="一段节奏游戏关卡的分镜表：红岩峡谷段每一下点击画面上发生什么、每小节的镜头、路的做法和要做的模型清单。有路线俯视图、点击时间表和配色。类似动画分镜或关卡设计文档。">
<style>
  :root {{ color-scheme: light; }}
  :root {{ --ink:#22191a; --mute:#75655f; --line:#eadfd8; --bg:#fdfaf8; --accent:#b4532f; --soft:#f8ece5; --sky:#2c5aa8; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; background:var(--bg); color:var(--ink); font:16px/1.7 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }}
  main {{ max-width:980px; margin:0 auto; padding:40px 16px 80px; }}
  h1 {{ font-size:28px; line-height:1.3; margin:0 0 8px; }}
  h2 {{ font-size:21px; margin:44px 0 12px; padding-top:8px; border-top:1px solid var(--line); }}
  .sub {{ color:var(--mute); margin:0 0 24px; }}
  .box {{ background:var(--soft); border-left:4px solid var(--accent); padding:14px 18px; border-radius:6px; margin:18px 0; }}
  .box p {{ margin:6px 0; }}
  .swatches {{ display:flex; flex-wrap:wrap; gap:10px; margin:10px 0; }}
  .swatches div {{ display:flex; align-items:center; gap:6px; font-size:13.5px; color:var(--mute); }}
  .swatches i {{ width:28px; height:28px; border-radius:6px; border:1px solid rgba(0,0,0,.08); }}
  table {{ width:100%; border-collapse:collapse; font-size:14.5px; margin:10px 0 6px; }}
  th, td {{ border-bottom:1px solid var(--line); padding:7px 8px; vertical-align:top; text-align:left; }}
  th {{ font-weight:600; background:#f4ebe6; }}
  td:nth-child(-n+5) {{ white-space:nowrap; font-variant-numeric:tabular-nums; }}
  tr.big td:first-child {{ border-left:4px solid var(--accent); font-weight:600; }}
  tr.ev td {{ background:#eef3fb; color:#24406e; }}
  .wrap {{ overflow-x:auto; }}
  small {{ color:var(--mute); }}
  li {{ margin:4px 0; }}
  code {{ background:#f1e7e1; padding:1px 5px; border-radius:4px; font-size:.92em; }}
</style>
</head>
<body>
<main>
<h1>主歌 1 分镜表：红岩峡谷（第 17–24 小节）</h1>
<p class="sub">按谱面 <code>chart/shelter.chart.json</code> 里这 8 小节的 {len(rows)} 下点击排的（拍 64–96），每一下写清楚画面上发生什么。时间是短片版 mp3 里的秒数。2026-12-15，峡谷段聊天。</p>

<div class="box">
  <p><b>2026-12-15 改版：</b>照 <code>docs/handoff.md</code> 的「镜头角度规则」和「建模范围」两条重做。镜头约 {TOP_SHARE:.0f}% 的时间是俯视，只在两段没有点击的长直路上用贴地镜头。场景只做镜头里的走廊：路两边铺满高低错落的红岩块，走廊外交给雾。原来的远处台地、140 米孤峰和峡谷岩壁都删了。</p>
  <p><b>这一段讲什么：</b>造完第一座塔以后，她安静下来开始唱。线走进一条红岩峡谷，<b>她每唱一句，天上落下一道光，光里的红岩一起长高</b>：这条峡谷是被她一句句唱出来的。最后线从峡谷边一棵大树旁边过去，落下最大的一道光，接副歌 1 的金色树影。</p>
  <p><b>回应语言：光落下，岩升起。</b>大小跟着人声：每句开头（{n_big} 下）是"光柱 + 一片岩块长高"；句子中间是"细光 + 石笋"，一句里一根比一根高；连点是石笋挨着升起、像台阶。比 Drop 安静：升起用约 1 秒的慢缓动、落位轻轻一沉，像呼吸，不弹不跳。</p>
  <p><b>记忆点：</b>第 24 小节最后一下（拍 95.25）。线刚过大树，落下全段最粗的光柱，光里一大片岩块长成塔林。</p>
</div>

<h2>一、路线俯视图</h2>
<p><small>图转了 45°，线从左往右走（往右 = 镜头的前方）；虚线是每小节的开头；粉色是这一段，灰色是前后段。白点 = 一下点击，大白点 = 一句的开头（带编号）。淡红的带子是岩块铺满的走廊（路两边各 24 米，外面交给雾）；深红圈是每句开头光柱落下、岩块长高的地方（带编号，按真实大小）；绿圈是大树。</small></p>
{svg_html}
<p><small>这 8 小节线走 230 米。前 3 小节点得密（每小节 5 下，跟人声的音节），第 20 小节整小节没有点击（换气），第 21–23 小节又密，第 24 小节只有最后一下。长直路是画面最容易空的地方，所以两段长直路分别安排了"呼吸镜头"和"大树"。</small></p>

<h2>二、每一下点击发生什么</h2>
<p><small>蓝底的行是没有点击的时刻（进场、换气、大树）。"回应大小"：大 = 光柱 + 台地，小 = 细光 + 石笋。回应都在点下去那一刻开始，0.2 秒内看得见。</small></p>
<div class="wrap">
<table>
<thead><tr><th>#</th><th>小节</th><th>拍</th><th>秒</th><th>回应</th><th>画面上发生什么</th></tr></thead>
<tbody>
{chr(10).join(tr)}
</tbody>
</table>
</div>

<h2>三、镜头</h2>
<p><small>照「镜头角度规则」：默认俯视，特殊角度只放在之后至少 1.5 拍都没有点击的地方，下一下点击前 1 拍回到俯视（生成这页时脚本会检查这两条）。整段 32 拍里，完全俯视的时间占 <b>{TOP_SHARE:.1f}%</b>，其余是两个贴地镜头和它们混入、混出的过程。线头始终在屏幕中心的框里。原片"低机位看峡谷和天"的感觉，只留给这两个换气的空当。</small></p>
<div class="wrap"><table><thead><tr><th>小节</th><th>镜头</th></tr></thead><tbody>{cam}</tbody></table></div>

<h2>四、路</h2>
<ul>
  <li><b>一级级长出来的实体路</b>：路是一块块米白色的砂岩石板，平时沉在红沙下面，线到之前约 2.5 拍（1.5 秒）从沙里升起来，所以前面的路始终提前看得见。</li>
  <li>路面米白、岩石深红，明暗拉得开；路角在点下去的那一刻亮一下暖光。</li>
  <li>路是从岩块里切出来的一条：路两边留一窄条红沙，再往外就是一级级变高的岩块（靠路 0.3–1 米，越往外越高，走廊边上 8–13 米）。</li>
</ul>

<h2>五、颜色</h2>
<div class="swatches">
  <div><i style="background:#7a2a1a"></i>深红褐岩壁</div><div><i style="background:#b4532f"></i>砂岩</div><div><i style="background:#dd8a55"></i>浅岩层</div>
  <div><i style="background:#93432a"></i>谷底红沙</div><div><i style="background:#f3e3d0"></i>路（米白砂岩）</div>
  <div><i style="background:#1d4596"></i>钴蓝天顶</div><div><i style="background:#9ebfe6"></i>地平线</div><div><i style="background:#ffffff"></i>积云</div>
  <div><i style="background:#1f4a2c"></i>深绿树</div><div><i style="background:#fff0d2"></i>光柱（暖白）</div>
</div>
<p><small>主色相：红褐；点缀：暖白的光。粉色只留给线。暗面真暗（台地背光那一面接近深红黑），靠钴蓝的天和白云把画面提亮。</small></p>

<h2>六、要做的东西（全部是实时 3D，动作用代码做）</h2>
<div class="wrap">
<table>
<thead><tr><th>东西</th><th>数量</th><th>怎么动</th><th>文件</th></tr></thead>
<tbody>
<tr><td>红岩块（3 种：方块、带一圈浅色岩层、缺一角）</td><td>约 1360 块</td><td>铺满走廊，高度错开；进场时一排排升起；每句开头光里的那一片再长高</td><td><code>canyon_blocks.glb</code></td></tr>
<tr><td>石笋</td><td>约 24 根</td><td>每下点击升起一根，一句里越来越高</td><td><code>canyon_props.glb</code></td></tr>
<tr><td>峡谷边的大树</td><td>1 棵</td><td>树冠随风起伏，叶子飘</td><td><code>canyon_tree.glb</code></td></tr>
<tr><td>灌木、碎石</td><td>约 370</td><td>摆在路边的红沙上和岩块顶上，随岩块升起</td><td><code>canyon_props.glb</code></td></tr>
<tr><td>积云</td><td>10 朵</td><td>俯视时看不到，只在两个贴地镜头里出现；地上有云影滑过</td><td><code>canyon_props.glb</code></td></tr>
<tr><td>光柱、细光、扬沙、飘叶</td><td>—</td><td>代码生成（发光的圆柱和小碎片）</td><td>—</td></tr>
<tr><td>路（砂岩石板）</td><td>—</td><td>线到之前从沙里升起</td><td>代码生成</td></tr>
</tbody>
</table>
</div>
<p><small>实测：3 个模型文件共 178 KB（原来 4 个 324 KB）。三角面：岩块 20 / 36 / 26、大树 1137、石笋 246、灌木 60、碎石 20、积云 720。一共 8 个模块，加光柱、路和地面三样代码生成的。画面里最多约 12.5 万个三角面（含阴影）。</small></p>
<h2>七、实机截图（测试页，静音自动跑）</h2>
<p><small>测试页：<code>game/sections/canyon/test.html?auto&amp;mute</code>。截图存在 <code>art/previews/canyon_game_*.jpg</code>。</small></p>
{shots_html}

<h2>八、要你定的</h2>
<ol>
  <li>"光落下，岩升起"这个回应语言，对不对味？</li>
  <li>走廊里的岩块现在是"靠路低、往外高"，要不要更陡、更像峡谷（两边更早变高）？</li>
  <li>这一段的记忆碎片（谱面里在拍 91.17，现在写的是"雪坡上一个人的脚印"，那是旧的场景）建议改成"峡谷边的大树下"，正好在大树前。</li>
</ol>
</main>
</body>
</html>
"""
out = os.path.join(REPO, "docs", "storyboard", "canyon.html")
open(out, "w", encoding="utf-8").write(page)
print("rows", len(rows), "big", n_big, "top-down %.1f%%" % TOP_SHARE)
for m in mesas:
    print("cluster", m["beat"], "r", m["r"], "lift", m["lift"])
