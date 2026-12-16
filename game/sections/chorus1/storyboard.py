"""Build the chorus-1 storyboard page (docs/storyboard/chorus1.html) from the chart.

Usage:  python game/sections/chorus1/storyboard.py [shot1.webp shot2.webp ...]
Optional screenshots are embedded under "实机画面" (data URIs, keep them small).
"""
import base64
import html
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'chart'))
import linepath as lp  # noqa: E402

c = json.load(open(os.path.join(REPO, 'chart', 'shelter.chart.json'), encoding='utf-8'))
off = c['audio']['offset_s']
spb = 60 / c['audio']['bpm']
mpb = lp.meters_per_beat(c)
B0, B1, EXIT = 96.0, 128.0, 112.0
all_taps = [float(t['beat']) for t in c['taps']]
taps = [b for b in all_taps if B0 <= b < B1]
burst = {float(t['beat']) for t in c['taps'] if t.get('burst')}
pts, _ = lp.walk(all_taps, -2.0, (-2 * mpb, 0), c['line']['start_dir'], 131, mpb)
pts = [p for p in pts if 92 <= p[0] <= 131]

# Phrase starts (vocal line begins after a gap of >= 1 beat) and bar downbeats get the big response.
def big(b, prev):
    return b == B0 or b % 4 == 0 or (prev is not None and b - prev >= 1.0)

CAVE_BIG = '冰凌簇亮起：拐角正上方一整簇 3–5 根冰凌从尖到根亮成青白，旁边深渊里一根冰晶"长"出来（grow），台阶边缘一圈冷光'
CAVE_MID = '拐角上方一根冰凌亮起（glow），亮完不全灭，留一点余光（走过的洞顶越来越亮）'
SKY_BIG = '一道极光帘从天顶往下抖开（sweep），拐角外侧一组 3 根高冰柱从雪里升起（rise）、发光'
SKY_MID = '极光帘子轻轻一颤、亮一档，拐角外侧一根冰柱从雪里升起（rise）'
SPECIAL = {
    96.0: ('最大', '入洞：身后峡谷的金色暖光还在台阶上，第一簇冰凌亮起青光，暖色从这里开始一拍拍退掉'),
    99.583333: ('大', '第二句：冰凌簇亮起，深渊里第一根大冰晶长出来，看清下面是无底的冰晶林'),
    110.5: ('大', '最后一句：冰凌簇亮起，正前方洞口的绿光突然变亮，像有人掀开了帘子'),
    111.5: ('中', '洞里最后一下：冰凌亮起；半拍后线冲出洞口（第 29 小节第 1 拍，没有点击）'),
    113.25: ('大', '极光里的第一下（连点的前一下）：第一道极光帘落下'),
    113.5: ('中', '连点的后一下：第二道帘子紧跟着落下，两道叠在一起'),
    120.0: ('大', '第 31 小节重拍：整幅极光换一层颜色（绿 → 青白），拐角外侧升起一组 3 根冰柱'),
    123.5: ('中', '最后一下：拐角升起一根冰柱，前面是 4.5 拍（32 米）没有点击的长直路，冰柱跑道变密'),
}

rows = []
prev = None
for i, b in enumerate(taps, 1):
    bar = int(b // 4) + 1
    bi = b - (bar - 1) * 4 + 1
    cave = b < EXIT
    if round(b, 3) in {round(k, 3) for k in SPECIAL}:
        size, what = next(v for k, v in SPECIAL.items() if abs(k - b) < 1e-3)
    elif big(b, prev):
        size, what = '大', CAVE_BIG if cave else SKY_BIG
    else:
        size, what = '中', CAVE_MID if cave else SKY_MID
    if b in burst:
        size += '（连点）'
    rows.append((i, b, off + b * spb, bar, bi, size, what, cave))
    prev = b

# ---------- route map (rotated 45° so the line goes left to right) ----------
R2 = math.sqrt(2)
def uv(x, z):
    return (x + z) / R2, (z - x) / R2
us = [uv(p[1], p[2])[0] for p in pts]
ws = [uv(p[1], p[2])[1] for p in pts]
W, pad = 940, 44
s = (W - 2 * pad) / (max(us) - min(us))
H = int((max(ws) - min(ws)) * s + 2 * pad + 40)
def P(x, z):
    u, w = uv(x, z)
    return pad + (u - min(us)) * s, pad + 18 + (max(ws) - w) * s

def at(b):
    for (b0, x0, z0), (b1, x1, z1) in zip(pts, pts[1:]):
        if b0 <= b <= b1:
            f = (b - b0) / (b1 - b0) if b1 > b0 else 0
            return x0 + (x1 - x0) * f, z0 + (z1 - z0) * f
    return pts[-1][1], pts[-1][2]

svg = []
for bar in range(25, 34):
    x, z = at((bar - 1) * 4)
    px, _ = P(x, z)
    svg.append(f'<line x1="{px:.1f}" y1="{pad-24}" x2="{px:.1f}" y2="{H-6}" class="g"/><text x="{px+4:.1f}" y="{pad-12}" class="t">{bar}</text>')
# cave shell and mouth
x, z = at(EXIT)
mx, _ = P(x, z)
x0, _ = P(*at(B0))
svg.append(f'<rect x="{x0:.1f}" y="{pad}" width="{mx-x0:.1f}" height="{H-pad-10}" class="cave"/>')
svg.append(f'<text x="{(x0+mx)/2:.1f}" y="{H-16}" class="lab" text-anchor="middle">冰柱洞</text>')
svg.append(f'<text x="{(mx+P(*at(B1))[0])/2:.1f}" y="{H-16}" class="lab" text-anchor="middle">极光雪原</text>')
svg.append(f'<line x1="{mx:.1f}" y1="{pad}" x2="{mx:.1f}" y2="{H-10}" class="mouth"/>')
for (b0, x0_, z0), (b1, x1, z1) in zip(pts, pts[1:]):
    a, bb = P(x0_, z0), P(x1, z1)
    cls = 'r0' if b1 <= B0 + 1e-6 else ('r1' if b1 <= EXIT + 1e-6 else ('r2' if b0 < B1 - 1e-6 else 'r0'))
    if b0 < EXIT < b1:  # split at the mouth
        m = P(*at(EXIT))
        svg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{m[0]:.1f}" y2="{m[1]:.1f}" class="r1"/>')
        a, cls = m, 'r2'
    svg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{bb[0]:.1f}" y2="{bb[1]:.1f}" class="{cls}"/>')
# spire runway: one spire per sixteenth (per 1/8 in the dense roll)
rb = EXIT + 0.25
while rb < B1:
    x, z = at(rb)
    px, py = P(x, z)
    svg.append(f'<circle cx="{px:.1f}" cy="{py-9:.1f}" r="1.6" class="sp"/>')
    rb += 0.25 if 125 <= rb < 127.5 else 0.5
for (i, b, t, bar, bi, size, what, cave) in rows:
    x, z = at(b)
    px, py = P(x, z)
    r = 8.5 if size.startswith(('最大', '大')) else 5.5
    svg.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{r}" class="d"/><text x="{px:.1f}" y="{(py-13) if i % 2 else (py+22):.1f}" class="n" text-anchor="middle">{i}</text>')
x, z = at(B1)
px, py = P(x, z)
svg.append(f'<path d="M{px-9:.1f} {py+4:.1f} l3 -11 l6 6 l6 -6 l3 11 z" class="crown"/><text x="{px+12:.1f}" y="{py+4:.1f}" class="n">皇冠 1</text>')
gx, gz = at(119.5)
gpx, gpy = P(gx, gz)
svg.append(f'<path d="M{gpx:.1f} {gpy-16:.1f} l5 6 l-5 6 l-5 -6 z" class="gem"/>')
SVG = f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">' + ''.join(svg) + '</svg>'

TR = '\n'.join(
    f'<tr class="{"c" if cave else "a"}"><td>{i}</td><td>{bar}</td><td>{bi:.3g}</td><td>{t:.2f}</td><td>{size}</td><td>{html.escape(what)}</td></tr>'
    for (i, b, t, bar, bi, size, what, cave) in rows)

CAM = [
    ('25–28', '<b>俯视</b>：在线身后斜上方 8.5 米、往后 10 米，往下约 40° 看线头，前方能看到 50 米以上的路。镜头在倒挂的冰凌林里穿行：头顶的冰凌从画面上方一根根掠过，挡不到线和路'),
    ('29', '<b>俯视</b>。记忆点（第 1 拍冲出洞口）不换角度，镜头用 1.5 拍往上、往后拉开（高 12 米、后 14 米，还是约 40°），画面一下子开阔起来。画面上方的雾里亮起极光帘，绿光一条条落在雪地的方块上'),
    ('30–31', '<b>俯视</b>，跟第 29 小节一样'),
    ('32', '<b>唯一的特殊角度</b>：第 31 小节最后一下之后有 4.5 拍没有点击（皇冠前的长直路），用 1.2 拍绕到侧面、略往上看，雾里的极光帘和一根根亮起的冰柱跑道排在一个画面里；第 4 拍前（下一下点击前 1 拍）已经回到俯视，接皇冠'),
]
CAMROWS = ''.join(f'<tr><td>第 {k} 小节</td><td>{v}</td></tr>' for k, v in CAM)

shots = ''
if len(sys.argv) > 1:
    figs = []
    for p in sys.argv[1:]:
        b64 = base64.b64encode(open(p, 'rb').read()).decode()
        figs.append(f'<figure><img src="data:image/webp;base64,{b64}" alt="实机画面"><figcaption>{html.escape(os.path.basename(p))}</figcaption></figure>')
    shots = '<h2 id="shots">实机画面（测试页截图）</h2><div class="shots">' + ''.join(figs) + '</div>'

PAGE = open(os.path.join(HERE, 'storyboard_tmpl.html'), encoding='utf-8').read()
out = (PAGE.replace('%SVG%', SVG).replace('%ROWS%', TR).replace('%CAM%', CAMROWS)
       .replace('%N%', str(len(rows))).replace('%NC%', str(sum(1 for r in rows if r[7])))
       .replace('%NA%', str(sum(1 for r in rows if not r[7]))).replace('%SHOTS%', shots))
dst = os.path.join(REPO, 'docs', 'storyboard', 'chorus1.html')
open(dst, 'w', encoding='utf-8').write(out)
print('rows', len(rows), 'bytes', len(out.encode()), '->', dst)
