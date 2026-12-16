"""Build the Drop 2 storyboard page (docs/storyboard/meadow.html) from the chart.

Usage:  python game/sections/meadow/tools/make_storyboard_meadow.py
Reads chart/shelter.chart.json (taps of bars 33-48 = beats 128..192) and chart/linepath.py (read only).
The per-tap wording here is the same table game/sections/meadow/section.js implements.
"""
import html
import json
import math
import os
import sys

REPO = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'chart'))
import linepath as lp  # noqa: E402

c = json.load(open(os.path.join(REPO, 'chart', 'shelter.chart.json'), encoding='utf-8'))
off = c['audio']['offset_s']; spb = 60 / c['audio']['bpm']; mpb = lp.meters_per_beat(c)
B0, B1 = 128, 192                     # bar 33 downbeat .. bar 49 downbeat
all_taps = [float(t['beat']) for t in c['taps']]
pts, _ = lp.walk([b for b in all_taps if b <= B1 + 1], -1e-4, (0, 0), c['line']['start_dir'], B1 + 1, mpb)
taps = [b for b in all_taps if B0 <= b < B1]
gem = next(g for g in c['gems'] if g['section'] == 'meadow')

RUN_BARS = {36, 40, 44, 48}
PHRASE = [(33, 36, 'grass', '#c9a227', '草浪'), (37, 40, 'pillar', '#8d8a80', '石柱'),
          (41, 44, 'tree', '#4f8f3a', '巨树'), (45, 48, 'tear', '#222222', '撕裂')]


def phrase(bar):
    for a, b, k, col, name in PHRASE:
        if a <= bar <= b:
            return k, col, name


def kind(b):
    bar = int(b // 4) + 1; pos = round(b - (bar - 1) * 4, 3)
    if bar in RUN_BARS and pos in (0, 1, 2, 3):
        return 'run', int(pos) + 1
    if pos == 0: return 'down', 0
    if pos in (0.75, 1): return 'pair1', 0
    if pos == 1.25: return 'pair2', 0
    if 1.5 <= pos < 2.5: return 'small', 0
    return 'pickup', 0


SIZE = {'down': '大', 'pair1': '中', 'pair2': '中', 'small': '小', 'pickup': '小', 'run': '中→大'}
WORDS = {
 'grass': {
  'down': '一阵大风从拐角卷出去：草地块一圈圈抬起、草顶亮一下，草被吹倒；拐角"噗"地开出一丛白花',
  'pair1': '拐角外侧开一簇小白花，近处的草被吹得一伏',
  'pair2': '紧挨着内侧再开一簇小黄花，和上一簇成一对',
  'small': '拐角扬起一把花瓣，顺着风飞向前面的长直路（填满长直路）',
  'pickup': '风"吸一口气"：拐角的草往回收一下，给下一小节的大风蓄力',
  'run': '前方草地里第 %d 根石柱破土升起，一根比一根高（预告下一句的石柱路）',
 },
 'pillar': {
  'down': '线踏上一根新石柱：柱顶"咚"地往下一沉再弹回，顶上的草被风刮平，一团尘土和碎石从柱边落进深谷',
  'pair1': '脚下这根石柱顶的草一伏，柱边落下一串碎石',
  'pair2': '紧接着下一根也一伏，两根成一对',
  'small': '柱顶吹起一小团尘土，顺风飘走',
  'pickup': '远处一根孤柱从谷底升起一截（画面边上一直在长东西）',
  'run': '第 %d 根石柱落定，一下比一下重：尘土一圈比一圈大，碎石落进深谷（这几根是提前 4 拍从谷底冲上来的）',
 },
 'tree': {
  'down': '风推秋千：秋千荡起一大下；巨树树冠"哗"地一抖，一大团叶子被吹出来飞过画面',
  'pair1': '树冠左边抖一下，落下一小股叶子',
  'pair2': '右边跟着抖一下，又一小股',
  'small': '一片大叶子从镜头前飘过',
  'pickup': '秋千荡回来，叶子在空中打个旋',
  'run': '树下的花一圈圈往外开：第 %d 圈，一圈比一圈大',
 },
 'tear': {
  'down': '画面被横着撕开一条：上下错位、红蓝分离；拐角一块草地变成黑白，地里浮起几个黑白方块',
  'pair1': '一道细撕裂扫过画面',
  'pair2': '紧挨着第二道，方向相反',
  'small': '草里浮起一个黑白小方块，又沉回去',
  'pickup': '颜色往外漏一下（整个画面掉一下饱和度）',
  'run': '第 %d 下撕裂，一下比一下宽；云和远处的城市剪影跟着错位',
 },
}
SPECIAL = {
 128: ('最大', '皇冠（检查点 1）：线捡起皇冠，一阵金色的风从这里炸开，整片草坡由近到远翻一遍草浪，满天花瓣'),
 144: ('大', '草地块从这一下开始由近到远一块块掉进深谷，路下面的石柱露出来，路就站在柱顶上'),
 160: ('最大', '★ 记忆点：线从最后一根石柱跃上巨树的山顶，俯视里巨树占住画面左上方，一阵大风从树下吹出去：草浪一直推到地平线，秋千被吹到最高，满天叶子和花瓣'),
 176: ('大', '第一次撕裂：整个画面定格 2 帧，然后横着裂成几条错开；颜色开始流失（原片 2:30 的故障闪回）'),
 191: ('最大', '最后一下：最宽的撕裂，画面一瞬全黑白；到第 49 小节第 1 拍硬切进竹林'),
}
CAM = [
 ('32', '★ 特殊镜头 1（助跑小节，4 拍没有点击）：低机位侧视，地平线、钴蓝天和远处的巨树亮相；第 32 小节第 3 拍起混回俯视，第 4 拍（皇冠前 1 拍）已经完全是俯视'),
 ('33–36', '俯视（俯角约 42°，略偏右），浅一点的俯角让上半个画面带到远处草坡和天'),
 ('37–40', '俯视，俯角加到约 52°，往下看得见 75 米深的谷和从谷底冲上来的石柱'),
 ('41', '俯视（约 41°，拉远一点），巨树在画面左上方。★ 特殊镜头 2（记忆点，第 41 小节第 2 拍后半有 1.8 拍没有点击）：镜头沉到低处看树和秋千，第 4 拍前（下一下点击前 1 拍）回到俯视'),
 ('42–44', '俯视（约 41°），巨树一直在画面边上'),
 ('45–48', '俯视（约 47–50°），稍近；撕裂、错位都在画面上发生，第 48 小节慢慢往前推'),
]

rows = []
for i, b in enumerate(taps, 1):
    bar = int(b // 4) + 1; beat_in = b - (bar - 1) * 4 + 1
    k, n = kind(b); ph, col, name = phrase(bar)
    size, what = SIZE[k], WORDS[ph][k]
    if k == 'run': what = what % n
    if round(b, 3) in SPECIAL: size, what = SPECIAL[round(b, 3)]
    rows.append((i, b, off + b * spb, bar, beat_in, size, what, ph))

# ---------------------------------------------------------------- route map (rotated 45° so the line runs left -> right)
R2 = math.sqrt(2)
seg_pts = [p for p in pts if 123.9 <= p[0] <= B1 + 0.01]
x124, z124 = lp.at(pts, 124); x192, z192 = lp.at(pts, B1)
seg_pts = [(124, x124, z124)] + [p for p in seg_pts if p[0] > 124]
if seg_pts[-1][0] < B1: seg_pts.append((B1, x192, z192))
us = [(p[1] + p[2]) / R2 for p in seg_pts]; ws = [(p[2] - p[1]) / R2 for p in seg_pts]
W, pad = 940, 30
s = (W - 2 * pad) / (max(us) - min(us))
Hs = int((max(ws) - min(ws)) * s + 2 * pad + 40)
def P(x, z): return pad + ((x + z) / R2 - min(us)) * s, pad + 24 + (max(ws) - (z - x) / R2) * s
svg = []
for bar in range(32, 50):
    x, z = lp.at(pts, (bar - 1) * 4); px, py = P(x, z)
    svg.append(f'<line x1="{px:.1f}" y1="14" x2="{px:.1f}" y2="{Hs-6}" stroke="#e2e4ea" stroke-dasharray="3 4"/>'
               f'<text x="{px+3:.1f}" y="12" font-size="10.5" fill="#999">{bar}</text>')
for (b0, x0, z0), (b1, x1, z1) in zip(seg_pts, seg_pts[1:]):
    bar = int(b0 // 4) + 1
    col = '#bbbbbb' if bar < 33 else phrase(min(bar, 48))[1]
    a, bb = P(x0, z0), P(x1, z1)
    svg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{bb[0]:.1f}" y2="{bb[1]:.1f}" stroke="{col}" stroke-width="4" stroke-linecap="round"/>')
for (i, b, t, bar, bi, size, what, ph) in rows:
    x, z = lp.at(pts, b); px, py = P(x, z)
    r = 6.5 if size in ('大', '最大') else 4.2
    svg.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{r}" fill="#fff" stroke="#333" stroke-width="1.3"/>')
    if size in ('大', '最大') or i % 5 == 0:
        svg.append(f'<text x="{px:.1f}" y="{py-9:.1f}" text-anchor="middle" font-size="10.5" fill="#333">{i}</text>')
gx, gz = lp.at(pts, gem['beat']); gpx, gpy = P(gx, gz)
svg.append(f'<path d="M{gpx:.1f} {gpy-8:.1f} l6 8 -6 8 -6 -8z" fill="#5fc8e8" stroke="#1d6f8a"/>')
cx_, cz_ = lp.at(pts, 128); cpx, cpy = P(cx_, cz_)
svg.append(f'<path d="M{cpx-8:.1f} {cpy+12:.1f} l2 -10 4 5 2 -7 2 7 4 -5 2 10z" fill="#f1c232" stroke="#8a6d10"/>')
svg_html = (f'<svg viewBox="0 0 {W} {Hs}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="第 32 到 48 小节的路线俯视图" '
            'style="width:100%;height:auto;background:#fafafc;border:1px solid var(--line);border-radius:8px">' + ''.join(svg) + '</svg>')

tr = []
for (i, b, t, bar, bi, size, what, ph) in rows:
    tr.append(f'<tr class="{ph}"><td>{i}</td><td>{bar}</td><td>{bi:.3g}</td><td>{t:.2f}</td><td>{size}</td><td>{html.escape(what)}</td></tr>')
cam = ''.join(f'<tr><td>第 {k} 小节</td><td>{html.escape(v)}</td></tr>' for k, v in CAM)
span_u = (max(us) - min(us)); span_w = (max(ws) - min(ws))

SHOTS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.html'), encoding='utf-8').read() if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots.html')) else ''
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'storyboard_meadow_tmpl.html'), encoding='utf-8').read()
out = (page.replace('%SVG%', svg_html).replace('%ROWS%', '\n'.join(tr)).replace('%CAM%', cam)
       .replace('%SHOTS%', SHOTS).replace('%N%', str(len(rows))).replace('%SPAN%', f'{span_u:.0f} × {span_w:.0f}')
       .replace('%GEM%', f'第 {int(gem["beat"]//4)+1} 小节第 {gem["beat"]%4+1:.3g} 拍'))
dst = os.path.join(REPO, 'docs', 'storyboard', 'meadow.html')
open(dst, 'w', encoding='utf-8').write(out)
print('rows', len(rows), 'span', round(span_u), round(span_w), '->', dst)
