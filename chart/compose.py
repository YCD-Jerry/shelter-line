"""谱面的源头：按小节写节奏型，运行后生成 shelter.chart.json。

用法：python chart/compose.py

改谱面就改这里的 BARS 表再重跑，不要手改 JSON（下次生成会被覆盖）。
每小节一行：小节号 -> [(拍内位置, 层), ...]；拍内位置以拍为单位，0 是这小节第 1 拍，
精度 1/12 拍（0.25 = 十六分，1/3 = 三连音）。burst 标记由脚本自动加：
离前一下或后一下不超过 1/4 拍的点击都算故意的连点。

现在的节奏型是按公开数据排的草稿（100 BPM、第一拍约 0.32 秒），
拿到 Jerry 的音频后要逐小节对着实际重音微调。
"""
import json
from fractions import Fraction as F
from pathlib import Path

HERE = Path(__file__).resolve().parent

AUDIO = {
    "bpm": 100,
    "offset_s": 0.32,
    "beats_per_bar": 4,
    "length_s": 219.0,
    "measured_on": "公开数据（100 BPM、第一拍约 0.32 秒，osu! 与 AcousticBrainz 交叉印证），待用 Jerry 的音频实测",
}

SECTIONS = [
    {"id": "intro",   "bars": [1, 8],   "scene": "wake",    "difficulty": 1, "follows": "每小节第 1 拍（和弦换）；最后两小节跟军鼓"},
    {"id": "drop1",   "bars": [9, 16],  "scene": "build",   "difficulty": 2, "follows": "切片主旋律的重音"},
    {"id": "verse1",  "bars": [17, 24], "scene": "void",    "difficulty": 1, "follows": "每句人声的第一个重音"},
    {"id": "chorus1", "bars": [25, 32], "scene": "canyon",  "difficulty": 3, "follows": "人声和反拍 pluck；最后 4 小节跟军鼓滚奏"},
    {"id": "drop2",   "bars": [33, 48], "scene": "meadow",  "difficulty": 3, "follows": "前半跟切片主音，后半加切分"},
    {"id": "verse2",  "bars": [49, 56], "scene": "bamboo",  "difficulty": 3, "follows": "只跟人声乐句（路晚出现）"},
    {"id": "chorus2", "bars": [57, 64], "scene": "glitch",  "difficulty": 4, "follows": "背景琶音的重音"},
    {"id": "predrop", "bars": [65, 72], "scene": "rebuild", "difficulty": 4, "follows": "相位切片的切分；最后两小节跟军鼓"},
    {"id": "final",   "bars": [73, 80], "scene": "memory",  "difficulty": 5, "follows": "切片加十六分，偶有双击"},
    {"id": "outro",   "bars": [81, 92], "scene": "launch",  "difficulty": 4, "difficulty_end": 1, "follows": "先跟人声和切片，85 小节后越来越疏"},
]

# ---- 节奏型（拍内位置） ----
def P(layer, *pos):
    return [(F(p).limit_denominator(12), layer) for p in pos]

# Drop 1 / Drop 2 前半：切片主旋律，3+3+2 八分的切分感
A = P("chop", 0, 1.5, 3)
B = P("chop", 0.5, 2, 3)
C = P("chop", 0, 1.5, 2.5, 3)
D = P("chop", 0, 2)
# Drop 2 后半：十六分切分（附点八分连成串）
Fp = P("chop", 0, 0.75, 1.5, 2.5, 3.25)
G = P("chop", 0.5, 1.5, 2.75, 3.5)
# 副歌 2：琶音重音，3-3-2 十六分分组
ARP1 = P("arp", 0, 0.75, 1.5, 2, 2.75, 3.5)
ARP2 = P("arp", 0.5, 1.25, 2, 2.75, 3.5)
# 预备 drop：相位切片
Q = P("phase", 0, 0.75, 1.5, 2.25, 3, 3.5)
R = P("phase", 0.5, 1.5, 2.25, 3)
R5 = P("phase", 0.5, 1.25, 2, 2.75, 3.5)

BARS = {
    # 前奏：前两小节不点，让玩家看提示；3–6 小节每小节第 1 拍；7–8 跟军鼓
    3: P("chord", 0), 4: P("chord", 0), 5: P("chord", 0), 6: P("chord", 0),
    7: P("snare", 0, 2),
    8: P("snare", 0, 1, 2, 3),
    # Drop 1
    9: A, 10: B, 11: A, 12: C, 13: A, 14: B, 15: A, 16: D,
    # 主歌 1：每句人声的第一个重音
    17: P("vocal", 0, 2.5), 18: P("vocal", 2),
    19: P("vocal", 0, 2.5), 20: P("vocal", 2),
    21: P("vocal", 0, 1.5, 3), 22: P("vocal", 2),
    23: P("vocal", 0, 2.5), 24: P("vocal", 1, 3),
    # 副歌 1：人声 + 反拍 pluck；29 起军鼓滚奏，30 小节先预告一次双击，31 小节才是 4 连
    25: P("vocal", 0, 1.5) + P("pluck", 2.5, 3.5),
    26: P("vocal", 1, 2) + P("pluck", 3.5),
    27: P("vocal", 0, 1.5) + P("pluck", 2.5, 3.5),
    28: P("vocal", 1, 2, 3),
    29: P("snare", 0, 1, 2, 3),
    30: P("snare", 0, 1, 2, 3, 3.25),
    31: P("snare", 0, 1, 1.5, 2, 2.25, 2.5, 2.75),
    # 32 小节不点：皇冠 1 前的助跑直路，滚奏冲进 Drop 2
    # Drop 2（检查点 1）：前半同 Drop 1，后半加切分
    33: A, 34: B, 35: A, 36: A, 37: A, 38: B, 39: A, 40: P("chop", 0, 1, 2, 2.5, 3),
    41: Fp, 42: G, 43: Fp, 44: P("chop", 0, 1, 2, 3),
    45: Fp, 46: G, 47: Fp, 48: P("chop", 0, 1, 2),
    # 主歌 2：只跟人声乐句，路晚出现
    49: P("vocal", 0, 2.5), 50: P("vocal", 0.5, 2.5),
    51: P("vocal", 0, 2.5), 52: P("vocal", 0.5, 2, 3),
    53: P("vocal", 0, 1.5, 2.5), 54: P("vocal", 0.5, 2.5),
    55: P("vocal", 0, 1.5, 2.5),
    # 56 小节不点：皇冠 2 前的助跑直路
    # 副歌 2（检查点 2）：琶音重音
    57: ARP1, 58: ARP2, 59: ARP1, 60: P("arp", 0.5, 1.25, 2, 3),
    61: ARP1, 62: ARP2, 63: ARP1, 64: P("arp", 0.5, 1.5, 2, 2.5, 3),
    # 预备 drop：相位切片；71 小节军鼓推进，末尾 4 连
    65: Q, 66: R5, 67: Q, 68: R5, 69: Q, 70: R5,
    71: P("snare", 0, 0.5, 1, 1.5, 2, 2.25, 2.5, 2.75),
    # 72 小节不点：皇冠 3 前的助跑直路
    # 最终 drop（检查点 3）：切片 + 十六分，偶有双击
    73: P("chop", 0, 0.5, 1, 1.5, 2, 2.75, 3.5),
    74: P("chop", 0, 0.5, 1, 1.5, 2.5) + P("bass", 3, 3.25, 3.5),
    75: P("chop", 0, 0.75, 1.5, 2, 2.5, 3, 3.5),
    76: P("chop", 0.5, 1, 1.5, 2.25, 3, 3.5),
    77: P("chop", 0, 0.5, 1, 1.5, 2, 2.75, 3.5),
    78: P("chop", 0, 0.5, 1, 1.5, 2.5) + P("bass", 3, 3.25, 3.5),
    79: P("chop", 0, 0.75, 1.5, 2, 2.5, 3, 3.5),
    80: P("chop", 0, 0.5, 1, 1.5) + P("snare", 2, 2.25, 2.5, 2.75),
    # 最后的副歌和尾奏：81–84 还密，85 起打散，越来越疏，91 小节第 1 拍是最后一下
    81: P("vocal", 0) + P("chop", 0.75, 1.5, 2, 2.75, 3.5),
    82: P("chop", 0.5, 1, 1.75, 2.5, 3),
    83: P("vocal", 0) + P("chop", 0.75, 1.5, 2, 2.75, 3.5),
    84: P("chop", 0.5, 1, 2, 2.5, 3),
    85: P("vocal", 0, 1.5, 3), 86: P("vocal", 0.5, 2, 3),
    87: P("vocal", 0, 2), 88: P("vocal", 0, 2.5),
    89: P("chord", 0, 2), 90: P("chord", 0),
    91: P("chord", 0),
}

CHECKPOINT_BARS = [33, 57, 73]          # 3 顶皇冠：Drop 2、副歌 2、最终 drop 的第一拍；前一小节不点，复活从那里开始
REVEAL = [                               # 主歌 2：前半提前 4 拍，后半提前 2 拍
    {"bars": [49, 52], "lead_beats": 4},
    {"bars": [53, 56], "lead_beats": 2},
]
BURST_GAP = F(1, 4)

# 10 颗记忆碎片，每段 1 颗。memory 用短片场景的地点或情绪，自己的话。
# 主路上的 6 颗自动放在这一段最难那几下（2 拍里点得最多的地方）刚过去的地方。
# 岔路上的 4 颗：岔路 = 主路的点，加上 pairs（多点的两下，跟 layer 那一层），
# 再把 shift 范围里的点整体挪 delta 拍（跟同一层晚/早一个八分的回声）。
# 这样构造的岔路一定往一侧鼓出去约 5 米，再原路汇合，A、B 两个方向的总时间都和主路相等。
MEMORIES = {
    "intro":   {"memory": "吊灯下醒来"},
    "drop1":   {"memory": "第一座积木塔"},
    "verse1":  {"memory": "雪坡上一个人的脚印"},
    "chorus1": {"memory": "峡谷上空的极光"},
    "drop2":   {"memory": "躺在草地上看云",
                "detour": {"layer": "chord", "pairs": [(144.5, 145), (154, 154.5)], "shift": None}},
    "verse2":  {"memory": "竹林浅水里的脚步"},
    "chorus2": {"memory": "故障林里那块红色",
                "detour": {"layer": "arp", "pairs": [(238.5, 239.5)], "shift": ((232, 235.5), 0.5)}},
    "predrop": {"memory": "从数据里长回来的家门口",
                "detour": {"layer": "chord", "pairs": [(268, 268.75), (275.25, 276)], "shift": None}},
    "final":   {"memory": "和爸爸一起看樱花"},
    "outro":   {"memory": "火箭的尾迹",
                "detour": {"layer": "chord", "pairs": [(324, 324.75), (331.25, 332)], "shift": None}},
}
HARD_WINDOW = 2                          # 判断"最难那几下"的窗口（拍）


def hardest_tap(beats):
    """这一段里 2 拍窗口内点得最多的那一串的最后一下（并列取最晚的）。"""
    best, best_n = None, -1
    for b in beats:
        n = sum(1 for c in beats if b - HARD_WINDOW <= c <= b)
        if n >= best_n:
            best, best_n = b, n
    return best


def snap12(x):
    return F(round(float(x) * 12), 12)


def build_gems(chart):
    import linepath as lp
    bpb = AUDIO["beats_per_bar"]
    main = [F(t["beat"]).limit_denominator(12) for t in chart["taps"]]
    layer_of = {F(t["beat"]).limit_denominator(12): t["layer"] for t in chart["taps"]}
    gems = []
    for s in SECTIONS:
        m = MEMORIES[s["id"]]
        b0, b1 = F(bar_start(s["bars"][0])), F(s["bars"][1] * bpb)
        sec_beats = [b for b in main if b0 <= b < b1]
        gem = {"section": s["scene"], "memory": m["memory"]}
        if "detour" not in m:
            h = hardest_tap(sec_beats)
            nxt = next((b for b in main if b > h), h + 2)
            gem["beat"] = num(h + min(F(1, 2), (nxt - h) / 2))
            gems.append(gem)
            continue
        dt = m["detour"]
        det = {b: layer_of[b] for b in main}
        if dt["shift"]:
            (lo, hi), delta = dt["shift"]
            moved = {b: l for b, l in det.items() if F(lo) <= b <= F(hi)}
            for b in moved:
                del det[b]
            for b, l in moved.items():
                det[b + F(delta)] = l
        for pair in dt["pairs"]:
            for b in pair:
                det[F(b)] = dt["layer"]
        diff = sorted(set(det) ^ set(main))
        fork, join = diff[0], diff[-1]
        # 走岔路时整条序列里的十六分连点，也标 burst
        seq = [b for b in main if b < fork] + [b for b in sorted(det) if fork <= b <= join] + [b for b in main if b > join]
        bset = {seq[i] for i in range(len(seq)) for j in (i - 1, i + 1)
                if 0 <= j < len(seq) and abs(seq[j] - seq[i]) <= BURST_GAP}
        d_taps = []
        for b in sorted(det):
            if fork <= b <= join:
                o = {"beat": num(b), "layer": det[b]}
                if b in bset:
                    o["burst"] = True
                d_taps.append(o)
        detour = {"beats": [num(fork), num(join)], "taps": d_taps}
        r = lp.analyse_detour(chart, detour)
        # 碎片放在岔路鼓得最开那一截的正中间，夹在两下之间
        mid = (r["full_range"][0] + r["full_range"][1]) / 2
        inner = sorted(det)
        before = max(b for b in inner if b <= mid)
        after = min(b for b in inner if b > mid)
        g = F(round(float((before + after) / 2) * 4), 4)   # 尽量落在十六分格上，好读
        if g in det or not (before < g < after):
            g = snap12((before + after) / 2)
        gem["beat"] = num(g)
        gem["detour"] = detour
        gems.append(gem)
    return gems


def bar_start(bar):
    return (bar - 1) * AUDIO["beats_per_bar"]


def num(x):
    x = F(x)
    return int(x) if x.denominator == 1 else round(float(x), 6)


def build():
    taps = []
    for bar in sorted(BARS):
        for pos, layer in BARS[bar]:
            taps.append({"beat": F(bar_start(bar)) + pos, "layer": layer})
    taps.sort(key=lambda t: t["beat"])
    for i, t in enumerate(taps):
        prev_gap = t["beat"] - taps[i - 1]["beat"] if i else None
        next_gap = taps[i + 1]["beat"] - t["beat"] if i + 1 < len(taps) else None
        if (prev_gap is not None and prev_gap <= BURST_GAP) or (next_gap is not None and next_gap <= BURST_GAP):
            t["burst"] = True
    out_taps = []
    for t in taps:
        o = {"beat": num(t["beat"]), "layer": t["layer"]}
        if t.get("burst"):
            o["burst"] = True
        out_taps.append(o)
    chart = {
        "format": "shelter-line-chart",
        "version": 0,
        "audio": AUDIO,
        "line": {"speed": 12, "start_dir": "A"},
        "sections": SECTIONS,
        "taps": out_taps,
        "checkpoints": [{"beat": bar_start(b), "respawn_beat": bar_start(b - 1)} for b in CHECKPOINT_BARS],
        "gems": [],
        "reveal": [{"beats": [bar_start(r["bars"][0]), bar_start(r["bars"][1] + 1)], "lead_beats": r["lead_beats"]} for r in REVEAL],
    }
    chart["gems"] = build_gems(chart)
    return chart


def dump(chart):
    # 每个 tap 一行，方便人读和 diff
    lines = ["{"]
    keys = list(chart)
    for k in keys:
        v = chart[k]
        comma = "," if k != keys[-1] else ""
        if isinstance(v, list) and v and isinstance(v[0], dict):
            lines.append(f'  "{k}": [')
            for j, item in enumerate(v):
                c = "," if j < len(v) - 1 else ""
                lines.append("    " + json.dumps(item, ensure_ascii=False) + c)
            lines.append("  ]" + comma)
        else:
            lines.append(f'  "{k}": ' + json.dumps(v, ensure_ascii=False) + comma)
    lines.append("}")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    chart = build()
    path = HERE / "shelter.chart.json"
    path.write_text(dump(chart), encoding="utf-8")
    print(f"写好 {path.name}：{len(chart['taps'])} 下点击")
