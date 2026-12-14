"""Build the intro storyboard page (docs/storyboard/intro.html) from the chart. Usage: python make_storyboard.py <repo>"""
import json, sys, os, html
repo = sys.argv[1]
sys.path.insert(0, os.path.join(repo, 'chart'))
import linepath as lp

c = json.load(open(os.path.join(repo, 'chart', 'shelter.chart.json'), encoding='utf-8'))
off = c['audio']['offset_s']; spb = 60 / c['audio']['bpm']; mpb = lp.meters_per_beat(c)
taps = [float(t['beat']) for t in c['taps'] if t['beat'] <= 32]
pts, _ = lp.walk(taps, -1e-4, (0, 0), c['line']['start_dir'], 33.5, mpb)
corner = {round(b, 3): (x, z) for b, x, z in pts}

def kind(b):
    bar = int(b // 4) + 1; pos = b - (bar - 1) * 4
    if b == 32: return 'exit'
    if bar in (4, 8): return 'run'
    return {0: 'down', 1: 'pair1', 1.25: 'pair2', 1.75: 'small'}[pos]

NIGHT = {
 'down':  ('大', '一盏琥珀色玻璃吊灯亮起，暖光一圈圈铺开，地板上的影子跟着出现'),
 'pair1': ('中', '穹顶玻璃上一颗夜光星星贴纸"叮"地亮起'),
 'pair2': ('中', '紧挨着的第二颗星星亮起，两颗连成一小段'),
 'small': ('小', '拐角处飘起一粒小光点，慢慢往穹顶升（填满后面 1.35 秒的长直路）'),
 'exit': ('', ''),
 'run':   ('中→大', '穹顶上四根骨架一根接一根亮起，把已经亮的星星连成星座，一下比一下亮'),
}
MORNING = {
 'down':  ('大', '一件家具从地板里弹起、落位，落地带一点灰尘和回弹'),
 'pair1': ('中', '线边花盆里一朵花"啵"地开了'),
 'pair2': ('中', '旁边第二朵跟着开，颜色不同'),
 'small': ('小', '一片新叶从盆里舒展出来，或一本书自己翻开一页（填满后面的长直路）'),
 'exit': ('', ''),
 'run':   ('中→大', '线前方的地板块一级一级升起，搭成通往门洞的台阶'),
}
SPECIAL = {
 0:  ('大', '开场：床上的平板屏幕亮起，线从平板里出发；第一盏光就是屏幕光', '低机位，贴着床面，稍微仰着能看到暗紫的穹顶天花板'),
 4:  None, 8: None,
 16: ('最大', '天亮：太阳从穹顶边上升起，夜色一格一格退掉，整个穹顶变成冷青白的晨光；星星贴纸褪成白天的样子', '镜头绕着线转 45°，跟着阳光扫过去，第一次看清整个穹顶'),
 20: None, 24: None,
 32: ('最大', '线踩上最后一级台阶，从穹顶门洞冲出去', '镜头一路拉远：浮在云海上的整个穹顶，接 Drop 1'),
}
FURN = {20: '粉色波点沙发', 24: '五斗柜'}
LAMP = {4: '第一盏吊灯', 8: '第二盏吊灯'}
CAM = {
 1: '低机位，贴着床面往前看，仰角带到吊灯和暗紫天花板',
 2: '同上，慢慢往后退一点，让吊灯进画',
 3: '开始升高，穹顶的玻璃和星星占画面上半',
 4: '继续升到能看见整片星座，线在画面中下方',
 5: '天亮那一下绕转 45°，之后平视（大约孩子眼睛的高度）跟着线',
 6: '平视侧跟；长直路上让花盆、书脊从镜头前划过（只在没有点击的地方遮挡）',
 7: '同上，画面右侧开始露出门洞',
 8: '从线身后往上摇，对准门洞和门外的天',
}
rows = []
for i, b in enumerate(taps, 1):
    bar = int(b // 4) + 1; beat_in = b - (bar - 1) * 4 + 1
    k = kind(b); night = b < 16
    size, what = (NIGHT if night else MORNING)[k]
    if b in LAMP: what = LAMP[b] + '亮起：琥珀色的暖光一圈圈铺开，地板上的影子跟着出现'
    if b in FURN: what = FURN[b] + '从地板里弹起、落位，落地带一点灰尘和回弹'
    sp = SPECIAL.get(b)
    if sp: size, what = sp[0], sp[1]
    if k == 'run':
        n = int(b - (bar - 1) * 4) + 1
        what = (('穹顶第 %d 根骨架发光' % n) if night else ('线前方第 %d 级台阶从地板升起' % n)) + ('，把亮着的星星连成一个星座' if (n == 4 and night) else ('，台阶一直通到门洞' if n == 4 else ('，一下比一下亮' if night else '，一级比一级高') if n == 1 else ''))
    t = off + b * spb
    rows.append((i, b, t, bar, beat_in, size, what, night))

# SVG map
import math
R2 = math.sqrt(2)
us = [(p[1] + p[2]) / R2 for p in pts]; ws = [(p[2] - p[1]) / R2 for p in pts]
xs = [p[1] for p in pts]; zs = [p[2] for p in pts]
W, pad = 940, 40
s = (W - 2 * pad) / (max(us) - min(us))
H = int((max(ws) - min(ws)) * s + 2 * pad + 30)
def P(x, z): return pad + ((x + z) / R2 - min(us)) * s, pad + 10 + (max(ws) - (z - x) / R2) * s
seg = []
for (b0, x0, z0), (b1, x1, z1) in zip(pts, pts[1:]):
    a, bb = P(x0, z0), P(x1, z1)
    col = '#7b6fd6' if b1 <= 16.001 else '#e7a23a'
    seg.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{bb[0]:.1f}" y2="{bb[1]:.1f}" stroke="{col}" stroke-width="5" stroke-linecap="round"/>')
dots = []
for (i, b, t, bar, bi, size, what, night) in rows:
    x, z = corner[round(b, 3)]; px, py = P(x, z)
    r = 9 if size.startswith('最大') or size == '大' else 6.5
    dots.append(f'<g><circle cx="{px:.1f}" cy="{py:.1f}" r="{r}" fill="#fff" stroke="#333" stroke-width="1.5"/><text x="{px:.1f}" y="{(py-13) if i%2 else (py+22):.1f}" text-anchor="middle" font-size="12" fill="#333">{i}</text></g>')
bars = []
for bar in range(1, 10):
    b = (bar - 1) * 4
    for (bb, x, z) in pts:
        pass
    x, z = lp.at(pts, b) if hasattr(lp, 'at') else (0, 0)
    px, py = P(x, z)
    bars.append(f'<line x1="{px:.1f}" y1="{pad-25}" x2="{px:.1f}" y2="{H-8}" stroke="#ddd" stroke-dasharray="3 4"/><text x="{px+4:.1f}" y="{pad-14}" font-size="12" fill="#888">第{bar}小节</text>')
svg = f'<svg viewBox="0 {-0} {W} {H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;background:#fafafc;border:1px solid #e3e5ea;border-radius:8px">' + ''.join(bars) + ''.join(seg) + ''.join(dots) + '</svg>'

tr = []
for (i, b, t, bar, bi, size, what, night) in rows:
    cls = 'n' if night else 'm'
    tr.append(f'<tr class="{cls}"><td>{i}</td><td>{bar}</td><td>{bi:g}</td><td>{t:.2f}</td><td>{size}</td><td>{html.escape(what)}</td></tr>')

tmpl = open(os.path.join(os.path.dirname(__file__), 'storyboard_tmpl.html'), encoding='utf-8').read()
cam = ''.join(f'<tr><td>第 {k} 小节</td><td>{html.escape(v)}</td></tr>' for k, v in CAM.items())
out = tmpl.replace('%SVG%', svg).replace('%ROWS%', '\n'.join(tr)).replace('%CAM%', cam).replace('%N%', str(len(rows)))
os.makedirs(os.path.join(repo, 'docs', 'storyboard'), exist_ok=True)
open(os.path.join(repo, 'docs', 'storyboard', 'intro.html'), 'w', encoding='utf-8').write(out)
print('rows', len(rows), 'span', round(max(xs)), round(max(zs)))
