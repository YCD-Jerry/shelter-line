"""画路线预览图：一张整关俯视图，每段一张局部图，都是 SVG，放进 chart/previews/。

用法：python chart/preview.py
只用 Python 标准库。俯视图转了 45°：线一路往右走，A（+X）往右下拐，B（+Z）往右上拐。
因为线速恒定，横向位置正比于时间，所以下面的节奏条和上面的路是对齐的。
"""
import json
import math
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "previews"

NAMES = {
    "intro": "前奏", "drop1": "Drop 1", "verse1": "主歌 1", "chorus1": "副歌 1", "drop2": "Drop 2",
    "verse2": "主歌 2", "chorus2": "副歌 2", "predrop": "预备 drop", "final": "最终 drop", "outro": "最后的副歌和尾奏",
}
SCENE_NAMES = {
    "wake": "醒来", "build": "第一次造世界", "void": "白色虚空 → 雪坡", "canyon": "红岩峡谷 → 金色树影 → 极光",
    "meadow": "草原巨树、石柱之巅", "bamboo": "竹林浅水 → 夜里的穹顶 → 浴缸", "glitch": "黑白故障林",
    "rebuild": "数据重建的街道 → 发光的 Rin", "memory": "回忆：花瓣隧道、公园、圣诞、樱花、神社",
    "launch": "巨星压城 → 火箭升空 → 星海",
}
# 场景底色（取自大纲页的场景色，调淡后当背景）
SCENE_TINT = {
    "wake": "#f6c3d3", "build": "#e9a074", "void": "#bcd3ef", "canyon": "#e9a074", "meadow": "#8ad065",
    "bamboo": "#b9d3a6", "glitch": "#b0b0b8", "rebuild": "#7fe0d6", "memory": "#ffc2e2", "launch": "#c9a0c8",
}
# 层归成三组（分类色只用三种，过了色盲校验），再配形状做第二编码
GROUPS = {
    "vocal": "voice", "chop": "voice", "phase": "voice",
    "kick": "drum", "snare": "drum", "bass": "drum",
    "chord": "harm", "pluck": "harm", "arp": "harm",
}
GROUP_STYLE = {
    "voice": ("#257de0", "circle", "人声 / 切片 / 相位切片"),
    "drum": ("#f47230", "square", "鼓 / 低音"),
    "harm": ("#00b894", "diamond", "和弦 / pluck / 琶音"),
}
INK = "#191919"
INK2 = "#666666"
GRID = "#d9d9d9"
FONT = "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif"
SQ2 = math.sqrt(2)


def load():
    return json.loads((HERE / "shelter.chart.json").read_text(encoding="utf-8"))


class Geo:
    """线的几何：拍 -> (u, w)。u 沿着楼梯的总方向（米），w 是横向偏移（米，+ 是 B 一侧）。"""

    def __init__(self, chart):
        a = chart["audio"]
        self.spb = 60 / a["bpm"]
        self.off = a["offset_s"]
        self.v = chart["line"]["speed"]
        self.mpb = self.v * self.spb                     # 每拍多少米
        self.end_beat = (a["length_s"] - a["offset_s"]) / self.spb
        self.corners = [(0.0, 0.0, 0.0)]                 # (beat, x, z)
        d = chart["line"]["start_dir"]
        x = z = 0.0
        last = 0.0
        for t in chart["taps"] + [{"beat": self.end_beat}]:
            L = (t["beat"] - last) * self.mpb
            if d == "A":
                x += L
            else:
                z += L
            self.corners.append((t["beat"], x, z))
            d = "B" if d == "A" else "A"
            last = t["beat"]

    def uw(self, x, z):
        return (x + z) / SQ2, (z - x) / SQ2

    def at(self, beat):
        cs = self.corners
        for i in range(1, len(cs)):
            if beat <= cs[i][0] or i == len(cs) - 1:
                b0, x0, z0 = cs[i - 1]
                b1, x1, z1 = cs[i]
                f = 0 if b1 == b0 else (beat - b0) / (b1 - b0)
                return self.uw(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f)
        return self.uw(cs[-1][1], cs[-1][2])

    def poly(self, b0, b1):
        pts = [self.at(b0)]
        for b, x, z in self.corners:
            if b0 < b < b1:
                pts.append(self.uw(x, z))
        pts.append(self.at(b1))
        return pts

    def sec(self, beat):
        return self.off + beat * self.spb


def fmt_t(s):
    return f"{int(s // 60)}:{s % 60:04.1f}"


def marker(shape, cx, cy, r, fill, title=None, ring=False):
    t = f"<title>{escape(title)}</title>" if title else ""
    stroke = f' stroke="{INK}" stroke-width="2"' if ring else ' stroke="#ffffff" stroke-width="1.5"'
    if shape == "circle":
        m = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{fill}"{stroke}>{t}</circle>'
    elif shape == "square":
        m = f'<rect x="{cx - r:.1f}" y="{cy - r:.1f}" width="{2 * r:.1f}" height="{2 * r:.1f}" rx="1.5" fill="{fill}"{stroke}>{t}</rect>'
    else:
        rr = r * 1.25
        m = f'<path d="M{cx:.1f} {cy - rr:.1f}L{cx + rr:.1f} {cy:.1f}L{cx:.1f} {cy + rr:.1f}L{cx - rr:.1f} {cy:.1f}Z" fill="{fill}"{stroke}>{t}</path>'
    return m


def legend(x, y, with_burst=True):
    out = []
    for k, (col, shape, label) in GROUP_STYLE.items():
        out.append(marker(shape, x + 6, y - 5, 6, col))
        out.append(f'<text x="{x + 18}" y="{y}" font-size="14" fill="{INK}">{label}</text>')
        x += 30 + 15 * len(label)
    if with_burst:
        out.append(marker("circle", x + 6, y - 5, 6, "#ffffff", ring=True))
        out.append(f'<text x="{x + 18}" y="{y}" font-size="14" fill="{INK}">黑圈 = 连点（burst，镜头不动）</text>')
    return "".join(out)


def svg_doc(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
            f'font-family="{FONT}"><rect width="{w}" height="{h}" fill="#ffffff"/>{body}</svg>\n')


def bars_of(chart):
    return chart["audio"]["beats_per_bar"]


# ------------------------------------------------------------------ 整关
def overview(chart, geo):
    bpb = bars_of(chart)
    taps = chart["taps"]
    W, M = 3000, 70
    umax = geo.end_beat * geo.mpb / SQ2
    sx = (W - 2 * M) / umax
    ws = [w for b, x, z in geo.corners for w in [geo.uw(x, z)[1]]]
    wmin, wmax = min(ws), max(ws)
    top = 150
    ph = (wmax - wmin) * sx + 80
    X = lambda u: M + u * sx
    Y = lambda w: top + 40 + (wmax - w) * sx
    hist_top = top + ph + 70
    hist_h = 170
    H = int(hist_top + hist_h + 90)
    out = []
    n = len(taps)
    out.append(f'<text x="{M}" y="52" font-size="34" font-weight="700" fill="{INK}">Shelter 谱面 v0 · 整关俯视图</text>')
    out.append(f'<text x="{M}" y="88" font-size="18" fill="{INK2}">{n} 下点击 · 100 BPM · 第一拍 {chart["audio"]["offset_s"]} 秒（公开数据，待实测）'
               f' · 线速每秒 {chart["line"]["speed"]} 米 · 转了 45°：线一路往右走，往上拐是 B（+Z），往下拐是 A（+X）。横轴正比于时间。</text>')
    out.append(f'<g transform="translate({M},126)">{legend(0, 0)}</g>')
    # 段落色带
    for s in chart["sections"]:
        b0 = (s["bars"][0] - 1) * bpb
        b1 = min(s["bars"][1] * bpb, geo.end_beat)
        x0, x1 = X(b0 * geo.mpb / SQ2), X(b1 * geo.mpb / SQ2)
        out.append(f'<rect x="{x0:.1f}" y="{top}" width="{x1 - x0:.1f}" height="{hist_top + hist_h - top + 4:.1f}" '
                   f'fill="{SCENE_TINT[s["scene"]]}" opacity="0.22"/>')
        out.append(f'<line x1="{x0:.1f}" y1="{top}" x2="{x0:.1f}" y2="{hist_top + hist_h + 4:.1f}" stroke="{GRID}" stroke-width="1"/>')
        d = s["difficulty"]
        dd = f"难度 {d}" + (f"→{s['difficulty_end']}" if s.get("difficulty_end") else "")
        cnt = sum(1 for t in taps if b0 <= t["beat"] < s["bars"][1] * bpb)
        out.append(f'<text x="{x0 + 8:.1f}" y="{top + 22}" font-size="17" font-weight="700" fill="{INK}">{NAMES[s["id"]]}</text>')
        out.append(f'<text x="{x0 + 8:.1f}" y="{top + 42}" font-size="13" fill="{INK2}">{dd} · {cnt} 下 · {fmt_t(geo.sec(b0))}</text>')
    # 路晚出现
    for r in chart["reveal"]:
        u0, u1 = r["beats"][0] * geo.mpb / SQ2, r["beats"][1] * geo.mpb / SQ2
        out.append(f'<rect x="{X(u0):.1f}" y="{top + 50}" width="{(u1 - u0) * sx:.1f}" height="{ph - 40:.1f}" fill="none" '
                   f'stroke="{INK2}" stroke-dasharray="5 4" rx="4"/>')
        out.append(f'<text x="{X(u0) + 4:.1f}" y="{top + ph + 4:.1f}" font-size="12" fill="{INK2}">路提前 {r["lead_beats"]} 拍亮</text>')
    # 路
    pts = geo.poly(0, geo.end_beat)
    d = "M" + " L".join(f"{X(u):.1f} {Y(w):.1f}" for u, w in pts)
    out.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')
    # 检查点
    for j, c in enumerate(chart["checkpoints"]):
        u, w = geo.at(c["beat"])
        cx, cy = X(u), Y(w)
        out.append(f'<line x1="{cx:.1f}" y1="{cy:.1f}" x2="{cx:.1f}" y2="{cy - 46:.1f}" stroke="{INK}" stroke-width="2"/>'
                   f'<path d="M{cx:.1f} {cy - 46:.1f} l18 7 l-18 7 z" fill="{INK}"/>'
                   f'<text x="{cx + 22:.1f}" y="{cy - 34:.1f}" font-size="14" font-weight="700" fill="{INK}">检查点 {j + 1}</text>')
    # 起点终点
    u, w = geo.at(0)
    out.append(f'<circle cx="{X(u):.1f}" cy="{Y(w):.1f}" r="6" fill="{INK}"/><text x="{X(u) - 8:.1f}" y="{Y(w) - 12:.1f}" font-size="14" fill="{INK}" text-anchor="middle">起点</text>')
    u, w = geo.at(taps[-1]["beat"])
    out.append(f'<circle cx="{X(u):.1f}" cy="{Y(w):.1f}" r="6" fill="{INK}"/><text x="{X(u) - 70:.1f}" y="{Y(w) - 12:.1f}" font-size="14" fill="{INK}">最后一下</text>')
    # 每小节点击数（单一系列，不用图例）
    nbars = chart["sections"][-1]["bars"][1]
    counts = [0] * nbars
    for t in taps:
        counts[int(t["beat"] // bpb)] += 1
    cmax = 8
    out.append(f'<text x="{M}" y="{hist_top - 14:.1f}" font-size="16" font-weight="700" fill="{INK}">每小节点击数</text>')
    for k in (0, 4, 8):
        yy = hist_top + hist_h - k / cmax * hist_h
        out.append(f'<line x1="{M}" y1="{yy:.1f}" x2="{W - M}" y2="{yy:.1f}" stroke="{GRID}" stroke-width="1"/>'
                   f'<text x="{M - 8}" y="{yy + 4:.1f}" font-size="12" fill="{INK2}" text-anchor="end">{k}</text>')
    bw = bpb * geo.mpb / SQ2 * sx
    for i, c in enumerate(counts):
        if not c:
            continue
        x0 = X(i * bpb * geo.mpb / SQ2) + 1
        hh = c / cmax * hist_h
        y0 = hist_top + hist_h - hh
        out.append(f'<path d="M{x0:.1f} {hist_top + hist_h:.1f} V{y0 + 3:.1f} q0 -3 3 -3 H{x0 + bw - 5:.1f} q3 0 3 3 V{hist_top + hist_h:.1f} Z" '
                   f'fill="#257de0"><title>第 {i + 1} 小节：{c} 下</title></path>')
    for b in range(1, nbars + 1, 8):
        xx = X((b - 1) * bpb * geo.mpb / SQ2)
        out.append(f'<text x="{xx + 2:.1f}" y="{hist_top + hist_h + 20:.1f}" font-size="12" fill="{INK2}">{b}</text>')
    out.append(f'<text x="{M}" y="{hist_top + hist_h + 50:.1f}" font-size="13" fill="{INK2}">横轴下的数字是小节号。线头最大横向偏移 '
               f'{max(abs(wmin), abs(wmax)):.0f} 米。由 chart/preview.py 生成。</text>')
    return svg_doc(W, H, "".join(out))


# ------------------------------------------------------------------ 每段
def section_svg(chart, geo, s, idx):
    bpb = bars_of(chart)
    taps = chart["taps"]
    b0 = (s["bars"][0] - 1) * bpb
    b1 = min(s["bars"][1] * bpb, geo.end_beat)
    W, M = 1800, 70
    u0 = b0 * geo.mpb / SQ2
    u1 = b1 * geo.mpb / SQ2
    pts = geo.poly(b0, b1)
    wmin = min(w for _, w in pts)
    wmax = max(w for _, w in pts)
    # 横向撑满；稀疏的段落楼梯很高，就把路的高度封顶在 520 像素（整张图等比缩小，节奏条照样对齐）
    sx = min((W - 2 * M) / (u1 - u0), 520 / max(wmax - wmin, 1e-6))
    top = 200
    road = max(3.0, 1.0 * sx)
    ph = (wmax - wmin) * sx + 2 * road + 70
    X = lambda u: M + (u - u0) * sx
    Y = lambda w: top + 40 + road + (wmax - w) * sx
    BX = lambda beat: X(beat * geo.mpb / SQ2)
    strip_top = top + ph + 60
    strip_h = 90
    H = int(strip_top + strip_h + 80)
    sel = [t for t in taps if b0 <= t["beat"] < s["bars"][1] * bpb]
    gaps = [sel[i]["beat"] - sel[i - 1]["beat"] for i in range(1, len(sel))]
    dur = geo.sec(b1) - geo.sec(b0)
    out = []
    tint = SCENE_TINT[s["scene"]]
    out.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="{tint}" opacity="0.16"/>')
    dd = f"{s['difficulty']}" + (f" → {s['difficulty_end']}" if s.get("difficulty_end") else "")
    out.append(f'<text x="{M}" y="54" font-size="32" font-weight="700" fill="{INK}">{idx}. {NAMES[s["id"]]}'
               f'<tspan font-size="20" font-weight="400" fill="{INK2}">  第 {s["bars"][0]}–{s["bars"][1]} 小节 · '
               f'{fmt_t(geo.sec(b0))}–{fmt_t(geo.sec(b1))} · 难度 {dd}</tspan></text>')
    out.append(f'<text x="{M}" y="88" font-size="17" fill="{INK}">场景：{SCENE_NAMES[s["scene"]]}（{s["scene"]}）　·　跟：{escape(s["follows"])}</text>')
    stats = (f"{len(sel)} 下 · 每秒 {len(sel) / dur:.2f} 下 · 平均间隔 {sum(gaps) / len(gaps) * geo.spb:.2f} 秒 · "
             f"最短间隔 {min(gaps) * geo.spb:.2f} 秒（{min(gaps):g} 拍）· 连点 {sum(1 for t in sel if t.get('burst'))} 下") if gaps else f"{len(sel)} 下"
    out.append(f'<text x="{M}" y="116" font-size="17" fill="{INK2}">{stats}</text>')
    out.append(f'<g transform="translate({M},156)">{legend(0, 0)}</g>')
    # 路晚出现的范围
    for r in chart["reveal"]:
        if r["beats"][1] <= b0 or r["beats"][0] >= b1:
            continue
        xa, xb = BX(max(r["beats"][0], b0)), BX(min(r["beats"][1], b1))
        out.append(f'<rect x="{xa:.1f}" y="{top:.1f}" width="{xb - xa:.1f}" height="{strip_top + strip_h - top + 10:.1f}" '
                   f'fill="{INK}" opacity="0.05"/><text x="{xa + 6:.1f}" y="{top + 18:.1f}" font-size="14" fill="{INK}">'
                   f'路晚出现：线头前方只亮 {r["lead_beats"]} 拍（{r["lead_beats"] * geo.mpb:.1f} 米）</text>')
    # 小节线（竖直的淡线，穿过路和节奏条）
    for bar in range(s["bars"][0], s["bars"][1] + 2):
        bb = (bar - 1) * bpb
        if bb > b1 + 1e-9:
            break
        xx = BX(bb)
        out.append(f'<line x1="{xx:.1f}" y1="{top + 26:.1f}" x2="{xx:.1f}" y2="{strip_top + strip_h:.1f}" stroke="{GRID}" stroke-width="1"/>')
        if bar <= s["bars"][1]:
            out.append(f'<text x="{xx + 4:.1f}" y="{top + 40:.1f}" font-size="13" fill="{INK2}">{bar}</text>')
    # 路面（1 米宽，按比例）和线
    d = "M" + " L".join(f"{X(u):.1f} {Y(w):.1f}" for u, w in pts)
    out.append(f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="{road + 4:.1f}" stroke-linejoin="miter" stroke-linecap="square"/>')
    out.append(f'<path d="{d}" fill="none" stroke="#cfcfcf" stroke-width="{road:.1f}" stroke-linejoin="miter" stroke-linecap="square"/>')
    out.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>')
    r_m = max(5.0, min(8.0, road * 0.6))
    for t in sel:
        u, w = geo.at(t["beat"])
        col, shape, _ = GROUP_STYLE[GROUPS[t["layer"]]]
        bar = int(t["beat"] // bpb) + 1
        pos = t["beat"] - (bar - 1) * bpb
        title = f"拍 {t['beat']:g}（第 {bar} 小节第 {pos + 1:g} 拍）· {fmt_t(geo.sec(t['beat']))} · {t['layer']}" + (" · 连点" if t.get("burst") else "")
        out.append(marker(shape, X(u), Y(w), r_m, col, title, ring=t.get("burst", False)))
    # 检查点
    for j, c in enumerate(chart["checkpoints"]):
        if b0 <= c["beat"] < b1:
            u, w = geo.at(c["beat"])
            cx, cy = X(u), Y(w)
            out.append(f'<line x1="{cx:.1f}" y1="{cy:.1f}" x2="{cx:.1f}" y2="{cy - 50:.1f}" stroke="{INK}" stroke-width="2"/>'
                       f'<path d="M{cx:.1f} {cy - 50:.1f} l20 8 l-20 8 z" fill="{INK}"/>'
                       f'<text x="{cx + 24:.1f}" y="{cy - 37:.1f}" font-size="15" font-weight="700" fill="{INK}">检查点 {j + 1}</text>')
    # 节奏条：拍子网格 + 点击
    out.append(f'<text x="{M}" y="{strip_top - 12:.1f}" font-size="15" font-weight="700" fill="{INK}">节奏条（和上面的路对齐；细线是拍，淡点线是十六分）</text>')
    cy = strip_top + strip_h / 2
    out.append(f'<line x1="{BX(b0):.1f}" y1="{cy:.1f}" x2="{BX(b1):.1f}" y2="{cy:.1f}" stroke="{GRID}" stroke-width="1"/>')
    beat = b0
    while beat <= b1 + 1e-9:
        xx = BX(beat)
        out.append(f'<line x1="{xx:.1f}" y1="{cy - 14:.1f}" x2="{xx:.1f}" y2="{cy + 14:.1f}" stroke="#bdbdbd" stroke-width="1"/>')
        for q in (0.25, 0.5, 0.75):
            if beat + q < b1:
                xq = BX(beat + q)
                out.append(f'<circle cx="{xq:.1f}" cy="{cy:.1f}" r="1.3" fill="#c4c4c4"/>')
        beat += 1
    for t in sel:
        col, shape, _ = GROUP_STYLE[GROUPS[t["layer"]]]
        out.append(marker(shape, BX(t["beat"]), cy, 5.5, col, f"拍 {t['beat']:g} · {t['layer']}", ring=t.get("burst", False)))
    out.append(f'<text x="{M}" y="{strip_top + strip_h + 34:.1f}" font-size="13" fill="{INK2}">路面按 1 米宽画；1 拍 = {geo.mpb:.1f} 米，十六分 = {geo.mpb / 4:.1f} 米。'
               f'鼠标停在点上能看到拍数和时间。由 chart/preview.py 生成。</text>')
    return svg_doc(W, H, "".join(out))


def index_html(chart, files):
    items = "\n".join(f'<figure><img src="{f}" alt="{escape(cap)}"><figcaption>{escape(cap)}</figcaption></figure>' for f, cap in files)
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shelter 谱面 v0 · 路线预览</title>
<style>
body{{margin:0;padding:24px;font-family:{FONT};background:#f7f7f7;color:{INK}}}
h1{{font-size:24px;margin:0 0 4px}} p{{color:{INK2};margin:0 0 20px}}
figure{{margin:0 0 28px;background:#fff;border-radius:10px;padding:8px;box-shadow:0 1px 3px rgba(0,0,0,.08)}}
img{{width:100%;height:auto;display:block}} figcaption{{font-size:13px;color:{INK2};padding:6px 4px 0}}
</style></head><body>
<h1>Shelter 谱面 v0 · 路线预览</h1>
<p>{len(chart['taps'])} 下点击；时间按公开数据（100 BPM、第一拍 {chart['audio']['offset_s']} 秒）排，拿到音频后要重测。点图片可以在新标签里放大看。</p>
{items}
<script>document.querySelectorAll('img').forEach(i=>i.onclick=()=>open(i.src));</script>
</body></html>
"""


def main():
    chart = load()
    geo = Geo(chart)
    OUT.mkdir(exist_ok=True)
    files = []
    (OUT / "overview.svg").write_text(overview(chart, geo), encoding="utf-8")
    files.append(("overview.svg", "整关俯视图 + 每小节点击数"))
    for i, s in enumerate(chart["sections"], 1):
        name = f"{i:02d}-{s['id']}.svg"
        (OUT / name).write_text(section_svg(chart, geo, s, i), encoding="utf-8")
        files.append((name, f"{i}. {NAMES[s['id']]}（第 {s['bars'][0]}–{s['bars'][1]} 小节）"))
    (OUT / "index.html").write_text(index_html(chart, files), encoding="utf-8")
    print(f"写好 {len(files)} 张图和 previews/index.html")


if __name__ == "__main__":
    main()
