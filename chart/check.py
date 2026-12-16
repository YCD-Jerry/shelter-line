"""按 docs/handoff.md 检查谱面，并打印每段的点击数、平均间隔和最短间隔。

用法：python chart/check.py [谱面路径]      （默认 chart/shelter.chart.json）
有错误时退出码为 1；警告不影响通过。只用 Python 标准库。
"""
import json
import sys

import linepath as lp
from fractions import Fraction as F
from pathlib import Path

HERE = Path(__file__).resolve().parent

SCENES = ["wake", "build", "canyon", "aurora", "meadow", "bamboo", "glitch", "rebuild", "memory", "launch"]
LAYERS = {"kick", "snare", "chord", "pluck", "vocal", "chop", "arp", "phase", "bass"}
TOTAL_RANGE = (300, 350)          # 全关目标点击数
MIN_GAP = F(1, 4)                 # 两下之间最少 1/4 拍，除非是 burst
MAX_BURST_RUN = 4                 # 一串连点最多几下（前人的坑：8 连点）
FIRST_BURST_MAX = 2               # 第一次出现连点只用双击做预告
MIN_FIRST_TAP_S = 4.0             # 第一下前至少留几秒给玩家看提示
CHECKPOINTS = 3
CROWN_SECTIONS = ["drop2", "chorus2", "final"]   # 皇冠放在这三段的第一拍（handoff 拍板）
RUNUP_BARS = 1                    # 皇冠前至少 1 小节没有点击，复活点就在那里
END_STRAIGHT_BEATS = 4            # 最后一下之后至少这么多拍直路，好让线飞出去
GEMS = 10
DETOUR_GEMS = 4
DETOUR_FROM = "drop2"             # 岔路只放在中后段：从这一段起
DETOUR_SEEN_S = 1.5               # 岔路至少提前这么多秒看得见

# 每秒点击数 -> 密度等级（左闭右开）
RATE_LEVELS = [(0.0, 1), (0.8, 2), (1.5, 3), (2.1, 4), (2.8, 5)]
# 声明难度允许的最短间隔（拍）
MIN_GAP_FOR_DIFF = {1: F(1), 2: F(1, 2), 3: F(1, 4), 4: F(1, 4), 5: F(1, 4)}
REVEAL_BONUS_LEAD = 4             # 路提前不超过这么多拍亮起、且盖住半段以上：难度 +1


class Report:
    def __init__(self):
        self.errors, self.warnings = [], []

    def err(self, msg):
        self.errors.append(msg)

    def warn(self, msg):
        self.warnings.append(msg)

    def design(self, msg):
        """设计尺子（总数、难度和密度对应、路晚出现不叠连点……）：Jerry 可以推翻，只提醒不算错。"""
        self.warnings.append("［设计建议］" + msg)


def rate_level(rate):
    lvl = 1
    for lo, l in RATE_LEVELS:
        if rate >= lo:
            lvl = l
    return lvl


def beat_of(x, rep, where):
    """读一个拍数，确认拍 × 12 是整数，返回精确分数。"""
    if not isinstance(x, (int, float)) or isinstance(x, bool):
        rep.err(f"{where}：拍数 {x!r} 不是数字")
        return None
    v = F(x).limit_denominator(1200)
    if (v * 12).denominator != 1 or abs(float(v) - x) > 1e-6:
        rep.err(f"{where}：拍数 {x} × 12 不是整数（精度只到 1/12 拍）")
        return None
    return v


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def check(chart):
    rep = Report()
    stats = []

    # ---- 顶层 ----
    if chart.get("format") != "shelter-line-chart":
        rep.err('format 必须是 "shelter-line-chart"')
    if chart.get("version") != 0:
        rep.warn(f"version 是 {chart.get('version')}，这个脚本按 v0 写的")
    audio = chart.get("audio", {})
    for k in ("bpm", "offset_s", "beats_per_bar", "length_s", "measured_on"):
        if k not in audio:
            rep.err(f"audio 缺 {k}")
    bpm = audio.get("bpm", 100)
    off = audio.get("offset_s", 0)
    bpb = audio.get("beats_per_bar", 4)
    length = audio.get("length_s", 0)
    spb = 60 / bpm
    sec = lambda b: off + float(b) * spb
    line = chart.get("line", {})
    if line.get("start_dir") not in ("A", "B"):
        rep.err("line.start_dir 必须是 A 或 B")
    if not isinstance(line.get("speed"), (int, float)) or line.get("speed", 0) <= 0:
        rep.err("line.speed 必须是正数")

    # ---- 段落 ----
    sections = chart.get("sections", [])
    if len(sections) != 10:
        rep.err(f"应该是 10 段，现在 {len(sections)} 段")
    expect_bar = 1
    ids = set()
    for s in sections:
        sid = s.get("id", "?")
        if sid in ids:
            rep.err(f"段落 id 重复：{sid}")
        ids.add(sid)
        b0, b1 = s.get("bars", [0, 0])
        if b0 != expect_bar:
            rep.err(f"段落 {sid} 从第 {b0} 小节开始，应接着第 {expect_bar} 小节")
        if b1 < b0:
            rep.err(f"段落 {sid} 的小节范围倒了")
        expect_bar = b1 + 1
        if s.get("scene") not in SCENES:
            rep.err(f"段落 {sid} 的 scene {s.get('scene')!r} 不在场景代号表里")
        for k in ("difficulty", "difficulty_end"):
            if k in s and s[k] not in (1, 2, 3, 4, 5):
                rep.err(f"段落 {sid} 的 {k} 必须是 1–5")
        if "difficulty" not in s:
            rep.err(f"段落 {sid} 缺 difficulty")
        if not s.get("follows"):
            rep.warn(f"段落 {sid} 没写 follows（跟哪一层）")
    if [s.get("scene") for s in sections] != SCENES:
        rep.err("十段的场景顺序和 handoff 的场景代号表对不上")
    last_bar = sections[-1]["bars"][1] if sections else 0
    song_beats = (length - off) / spb
    if sections and (last_bar - 1) * bpb > song_beats:
        rep.err(f"最后一段到第 {last_bar} 小节，但歌只有约 {song_beats / bpb:.1f} 小节")

    # ---- 点击 ----
    taps = chart.get("taps", [])
    beats = []
    for i, t in enumerate(taps):
        b = beat_of(t.get("beat"), rep, f"第 {i + 1} 下")
        if b is None:
            beats.append(None)
            continue
        if t.get("layer") not in LAYERS:
            rep.err(f"第 {i + 1} 下（拍 {float(b):g}）的 layer {t.get('layer')!r} 不认识，可用：{sorted(LAYERS)}")
        if "burst" in t and t["burst"] is not True:
            rep.err(f"第 {i + 1} 下的 burst 只能写 true 或不写")
        beats.append(b)
    if any(b is None for b in beats):
        return rep, stats
    for i in range(1, len(beats)):
        if beats[i] <= beats[i - 1]:
            rep.err(f"第 {i + 1} 下（拍 {float(beats[i]):g}）没有比上一下晚")
    if not (TOTAL_RANGE[0] <= len(taps) <= TOTAL_RANGE[1]):
        rep.design(f"全关 {len(taps)} 下，目标 {TOTAL_RANGE[0]}–{TOTAL_RANGE[1]} 下")
    if taps:
        if beats[0] < 0:
            rep.err("第一下在拍 0 之前")
        if sec(beats[0]) < MIN_FIRST_TAP_S:
            rep.design(f"第一下在 {sec(beats[0]):.2f} 秒，前面至少留 {MIN_FIRST_TAP_S} 秒给玩家看提示")
        if sec(beats[-1]) > length - 1.0:
            rep.err(f"最后一下在 {sec(beats[-1]):.2f} 秒，歌在 {length} 秒结束，至少留 1 秒")
        if beats[-1] > last_bar * bpb:
            rep.err("最后一下落在所有段落之外")

    # 间隔和连点
    burst = [bool(t.get("burst")) for t in taps]
    gaps = [None] + [beats[i] - beats[i - 1] for i in range(1, len(beats))]
    for i in range(1, len(beats)):
        g = gaps[i]
        if g < MIN_GAP and not (burst[i] and burst[i - 1]):
            rep.err(f"拍 {float(beats[i - 1]):g} → {float(beats[i]):g} 只隔 {g} 拍，少于 1/4 拍又没标 burst")
        elif g == MIN_GAP and not (burst[i] and burst[i - 1]):
            rep.err(f"拍 {float(beats[i - 1]):g} → {float(beats[i]):g} 是十六分连点，两下都要标 burst（镜头靠它判断不动）")
    # 连成串的 burst
    runs, cur = [], []
    for i in range(len(taps)):
        if burst[i] and cur and gaps[i] <= MIN_GAP:
            cur.append(i)
        else:
            if cur:
                runs.append(cur)
            cur = [i] if burst[i] else []
    if cur:
        runs.append(cur)
    for r in runs:
        if len(r) < 2:
            rep.err(f"拍 {float(beats[r[0]]):g} 标了 burst，但前后都没有十六分以内的邻居")
        if len(r) > MAX_BURST_RUN:
            rep.err(f"拍 {float(beats[r[0]]):g} 起 {len(r)} 连点，超过上限 {MAX_BURST_RUN}")
    if runs and len(runs[0]) > FIRST_BURST_MAX:
        rep.warn(f"第一次连点就是 {len(runs[0])} 连，新招最好先用双击预告")

    # ---- 检查点 ----
    cps = chart.get("checkpoints", [])
    if len(cps) != CHECKPOINTS:
        rep.err(f"检查点应有 {CHECKPOINTS} 个，现在 {len(cps)} 个")
    sec_starts = {(s["bars"][0] - 1) * bpb: s["id"] for s in sections}
    cp_beats = []
    for j, c in enumerate(cps):
        b = beat_of(c.get("beat"), rep, f"检查点 {j + 1}")
        if b is None:
            continue
        cp_beats.append(b)
        if b not in sec_starts:
            rep.err(f"皇冠 {j + 1}（拍 {float(b):g}）不在段落起点")
        elif j < len(CROWN_SECTIONS) and sec_starts[b] != CROWN_SECTIONS[j]:
            rep.err(f"皇冠 {j + 1} 在 {sec_starts[b]} 的起点，handoff 定的是 {CROWN_SECTIONS[j]}")
        rb = beat_of(c.get("respawn_beat"), rep, f"皇冠 {j + 1} 的 respawn_beat") if "respawn_beat" in c else None
        if rb is None:
            rep.err(f"皇冠 {j + 1} 缺 respawn_beat")
        else:
            if rb != b - RUNUP_BARS * bpb:
                rep.err(f"皇冠 {j + 1} 的 respawn_beat 是 {float(rb):g}，应该是皇冠前 {RUNUP_BARS} 小节（拍 {float(b - RUNUP_BARS * bpb):g}）")
            inside = [x for x in beats if rb <= x < b]
            if inside:
                rep.design(f"皇冠 {j + 1} 前的助跑小节里有点击（Jerry 打的，保留）：拍 {', '.join(f'{float(x):g}' for x in inside)}；游戏重来时会自动带跑这一小节，到皇冠再交给玩家")
        for i in range(1, len(beats)):
            if burst[i] and burst[i - 1] and beats[i - 1] < b <= beats[i]:
                rep.err(f"皇冠 {j + 1} 落在连点中间")
    if cp_beats != sorted(cp_beats):
        rep.err("皇冠没按时间排")
    # 越往后越密：开局→皇冠 1→皇冠 2→皇冠 3 的间隔要一个比一个短
    marks = [F(0)] + cp_beats
    spans = [marks[k + 1] - marks[k] for k in range(len(marks) - 1)]
    if any(spans[k + 1] >= spans[k] for k in range(len(spans) - 1)):
        rep.err("皇冠的间隔没有越往后越短：" + "、".join(f"{float(x) * spb:.0f} 秒" for x in spans))

    # ---- 结尾直路 ----
    if taps and song_beats - float(beats[-1]) < END_STRAIGHT_BEATS:
        rep.err(f"最后一下之后只剩 {song_beats - float(beats[-1]):.2f} 拍直路，至少要 {END_STRAIGHT_BEATS} 拍让线飞出去")

    # ---- 路晚出现 ----
    reveals = chart.get("reveal", [])
    reveal_cover = {}
    for j, r in enumerate(reveals):
        bb = r.get("beats", [])
        if len(bb) != 2:
            rep.err(f"reveal {j + 1} 的 beats 要写 [开始, 结束]")
            continue
        a, b = beat_of(bb[0], rep, f"reveal {j + 1} 开始"), beat_of(bb[1], rep, f"reveal {j + 1} 结束")
        if a is None or b is None:
            continue
        lead = r.get("lead_beats")
        if not isinstance(lead, (int, float)) or lead < 1:
            rep.err(f"reveal {j + 1} 的 lead_beats 至少 1 拍")
            continue
        owner = [s for s in sections if (s["bars"][0] - 1) * bpb <= a and b <= s["bars"][1] * bpb]
        if not owner:
            rep.err(f"reveal {j + 1}（拍 {float(a):g}–{float(b):g}）跨了段落，只能放在一段里")
            continue
        sid = owner[0]["id"]
        if owner[0]["difficulty"] >= 5:
            rep.err(f"reveal {j + 1} 放在最难段 {sid}，难点叠难点")
        if lead <= REVEAL_BONUS_LEAD:
            reveal_cover[sid] = reveal_cover.get(sid, 0) + (b - a)
        for i in range(1, len(beats)):
            if a <= beats[i] < b and burst[i]:
                rep.design(f"reveal {j + 1} 里有连点（拍 {float(beats[i]):g}）：路晚出现时不叠连点")
            if a <= beats[i] < b and gaps[i] < lead / 4:
                rep.warn(f"reveal {j + 1} 里拍 {float(beats[i]):g} 离上一下只有 {float(gaps[i]):g} 拍")

    # ---- 记忆碎片和岔路 ----
    check_gems(chart, rep, sections, beats, taps, burst, bpb, spb, reveals)

    # ---- 每段统计和难度 ----
    for s in sections:
        sid = s["id"]
        b0 = F((s["bars"][0] - 1) * bpb)
        b1 = F(s["bars"][1] * bpb)
        t0, t1 = sec(b0), min(sec(b1), length)
        idx = [i for i, b in enumerate(beats) if b0 <= b < b1]
        n = len(idx)
        in_gaps = [gaps[i] for i in idx if i > 0 and beats[i - 1] >= b0]
        dur = t1 - t0
        rate = n / dur if dur > 0 else 0
        layers = {}
        for i in idx:
            layers[taps[i]["layer"]] = layers.get(taps[i]["layer"], 0) + 1
        st = {
            "id": sid, "bars": s["bars"], "n": n, "dur": dur, "rate": rate,
            "avg": (sum(float(g) for g in in_gaps) / len(in_gaps) * spb) if in_gaps else None,
            "min": (float(min(in_gaps)) * spb) if in_gaps else None,
            "min_beats": min(in_gaps) if in_gaps else None,
            "bursts": sum(1 for i in idx if burst[i]),
            "layers": layers, "difficulty": s["difficulty"], "difficulty_end": s.get("difficulty_end"),
        }
        bonus = 1 if reveal_cover.get(sid, 0) * 2 >= (b1 - b0) else 0
        st["reveal_bonus"] = bonus

        def judge(rate_, declared, label, min_gap=None):
            lvl = rate_level(rate_) + bonus
            ok = lvl == declared
            if not ok:
                rep.design(f"{label}：每秒 {rate_:.2f} 下 → 密度等级 {rate_level(rate_)}"
                        + (f" + 路晚出现 1" if bonus else "") + f" = {lvl}，和声明的难度 {declared} 不符")
            if min_gap is not None and min_gap < MIN_GAP_FOR_DIFF[declared]:
                rep.design(f"{label}：最短间隔 {min_gap} 拍，难度 {declared} 最短只许 {MIN_GAP_FOR_DIFF[declared]} 拍")
            return lvl

        if s.get("difficulty_end") is None:
            st["level"] = judge(rate, s["difficulty"], sid, st["min_beats"])
            if s["difficulty"] <= 2 and st["bursts"]:
                rep.design(f"{sid}：难度 {s['difficulty']} 的段落不该有连点")
        else:
            # 渐变段：前 4 小节对 difficulty，后 4 小节对 difficulty_end，中间按 4 小节一组不能变密
            groups = []
            bar = s["bars"][0]
            while bar <= s["bars"][1]:
                g0, g1 = F((bar - 1) * bpb), F(min(bar + 3, s["bars"][1]) * bpb)
                gt0, gt1 = sec(g0), min(sec(g1), length)
                gi = [i for i in idx if g0 <= beats[i] < g1]
                g_gaps = [gaps[i] for i in gi if i > 0 and beats[i - 1] >= g0]
                groups.append((bar, len(gi) / (gt1 - gt0) if gt1 > gt0 else 0, min(g_gaps) if g_gaps else None))
                bar += 4
            st["groups"] = groups
            judge(groups[0][1], s["difficulty"], f"{sid} 开头 4 小节", groups[0][2])
            judge(groups[-1][1], s["difficulty_end"], f"{sid} 最后 4 小节", groups[-1][2])
            for (ba, ra, _), (bb_, rb, _) in zip(groups, groups[1:]):
                if rb > ra + 1e-9:
                    rep.design(f"{sid}：第 {bb_} 小节起比前面还密，应该先密后疏")
            st["level"] = None
        stats.append(st)

    # 难度一路往上：除了明确的喘气段（主歌 1）和尾奏，声明难度不该往回掉超过 1
    diffs = [s["difficulty"] for s in sections]
    for k in range(1, len(diffs) - 1):
        if diffs[k] < max(diffs[:k]) - 1 and sections[k]["id"] != "verse1":
            rep.warn(f"{sections[k]['id']} 的难度 {diffs[k]} 比前面低了不止 1")
    return rep, stats


def hardest_taps(sec_beats, window=2):
    """2 拍窗口里点得最多的那几串，各自的最后一下。"""
    counts = {b: sum(1 for c in sec_beats if b - window <= c <= b) for b in sec_beats}
    top = max(counts.values()) if counts else 0
    return [b for b, n in counts.items() if n == top]


def check_gems(chart, rep, sections, beats, taps, burst, bpb, spb, reveals):
    gems = chart.get("gems", [])
    if len(gems) != GEMS:
        rep.err(f"记忆碎片应有 {GEMS} 颗，现在 {len(gems)} 颗")
    by_key = {}
    for s in sections:
        by_key[s["id"]] = s
        by_key[s["scene"]] = s
    seen = {}
    gem_beats = []
    detours = []
    order = [s["id"] for s in sections]
    crowns = [(F(c.get("respawn_beat", c["beat"])), F(c["beat"])) for c in chart.get("checkpoints", [])]
    for j, g in enumerate(gems):
        tag = f"碎片 {j + 1}"
        s = by_key.get(g.get("section"))
        if s is None:
            rep.err(f"{tag} 的 section {g.get('section')!r} 不是段落 id 也不是场景代号")
            continue
        seen[s["id"]] = seen.get(s["id"], 0) + 1
        if not str(g.get("memory", "")).strip():
            rep.err(f"{tag}（{s['id']}）没写 memory")
        b = beat_of(g.get("beat"), rep, tag)
        if b is None:
            continue
        gem_beats.append(b)
        b0, b1 = F((s["bars"][0] - 1) * bpb), F(s["bars"][1] * bpb)
        if not (b0 <= b < b1):
            rep.err(f"{tag} 在拍 {float(b):g}，不在它写的段落 {s['id']} 里")
        if "detour" in g:
            detours.append((j, g, s, b))
            continue
        # 主路上的碎片：放在这段最难那几下刚过去的地方
        sec_beats = [x for x in beats if b0 <= x < b1]
        hard = hardest_taps(sec_beats)
        if not any(h < b <= h + 2 for h in hard):
            rep.err(f"{tag}（{s['id']}，拍 {float(b):g}）不在这段最难那几下之后 2 拍内（最难的串结束在拍 "
                    + "、".join(f"{float(h):g}" for h in hard) + "）")
    for sid in order:
        if seen.get(sid, 0) != 1:
            rep.err(f"段落 {sid} 有 {seen.get(sid, 0)} 颗碎片，应该正好 1 颗")
    if gem_beats != sorted(gem_beats):
        rep.err("碎片没按时间排")
    if len(detours) != DETOUR_GEMS:
        rep.design(f"岔路上的碎片应有 {DETOUR_GEMS} 颗，现在 {len(detours)} 颗")

    lead_s = DETOUR_SEEN_S
    for j, g, s, gb in detours:
        tag = f"碎片 {j + 1}（{s['id']}）的岔路"
        d = g["detour"]
        if order.index(s["id"]) < order.index(DETOUR_FROM):
            rep.err(f"{tag}：岔路只放在中后段（{DETOUR_FROM} 起）")
        if s["difficulty"] >= 5:
            rep.err(f"{tag}：最难段不放岔路，难点叠难点")
        fb = [beat_of(x, rep, f"{tag} 的 beats") for x in d.get("beats", [])]
        if len(fb) != 2 or None in fb:
            rep.err(f"{tag}：beats 要写 [分叉, 汇合]")
            continue
        f0, f1 = fb
        if not (f0 < gb < f1):
            rep.err(f"{tag}：碎片（拍 {float(gb):g}）不在岔路的分叉和汇合之间")
        b0, b1 = F((s["bars"][0] - 1) * bpb), F(s["bars"][1] * bpb)
        if not (b0 <= f0 and f1 < b1):
            rep.err(f"{tag}：岔路要整个在这一段里")
        dbeats = []
        for k, t in enumerate(d.get("taps", [])):
            x = beat_of(t.get("beat"), rep, f"{tag} 第 {k + 1} 下")
            if x is None:
                continue
            if t.get("layer") not in LAYERS:
                rep.err(f"{tag} 第 {k + 1} 下的 layer {t.get('layer')!r} 不认识")
            if not (f0 <= x <= f1):
                rep.err(f"{tag} 第 {k + 1} 下（拍 {float(x):g}）不在分叉和汇合之间")
            dbeats.append((x, bool(t.get("burst"))))
        if [x for x, _ in dbeats] != sorted({x for x, _ in dbeats}):
            rep.err(f"{tag}：点击没按拍从小到大排或有重复")
            continue
        main_in = [x for x in beats if f0 <= x <= f1]
        diff = sorted(set(main_in) ^ {x for x, _ in dbeats})
        # beats 从第一处不同包到最后一处不同；前后最多再包进和岔路连成十六分连点的主路点
        dset = [x for x, _ in dbeats]
        ok_span = bool(diff) and f0 <= diff[0] and diff[-1] <= f1
        if ok_span:
            for edge, inner in ((f0, diff[0]), (f1, diff[-1])):
                if edge != inner and not (edge in dset and edge in main_in and abs(inner - edge) <= MIN_GAP * len(dset)):
                    ok_span = False
            pre = [x for x in dset if x < diff[0]]
            post = [x for x in dset if x > diff[-1]]
            for grp, ref in ((pre, diff[0]), (post, diff[-1])):
                chain = sorted(grp + [ref])
                if any(chain[k + 1] - chain[k] > MIN_GAP for k in range(len(chain) - 1)):
                    ok_span = False
        if not ok_span:
            rep.err(f"{tag}：beats 应该从岔路和主路第一处不同包到最后一处不同（前后只许多包连成连点的主路点）"
                    + (f"；现在不同的是拍 {float(diff[0]):g} 到 {float(diff[-1]):g}" if diff else "；现在和主路一模一样"))
        # 走岔路时整条点击序列的间隔
        seq = [(x, burst[i]) for i, x in enumerate(beats) if x < f0] + dbeats + [(x, burst[i]) for i, x in enumerate(beats) if x > f1]
        for k in range(1, len(seq)):
            if not (f0 - 1 <= seq[k][0] <= f1 + 1):
                continue
            gap = seq[k][0] - seq[k - 1][0]
            if gap <= MIN_GAP and not (seq[k][1] and seq[k - 1][1]):
                rep.err(f"{tag}：拍 {float(seq[k - 1][0]):g} → {float(seq[k][0]):g} 只隔 {gap} 拍，又没标 burst")
        if len(dbeats) <= len(main_in):
            rep.err(f"{tag}：岔路 {len(dbeats)} 下，主路同一段 {len(main_in)} 下，岔路应该比主路难一点（多点几下）")
        # 看得见：分叉前 1.5 秒到汇合，不能有"路晚出现"把它藏起来
        seen_from = f0 - F(lead_s / spb).limit_denominator(12)
        for r in reveals:
            ra, rb_ = F(r["beats"][0]), F(r["beats"][1])
            if ra < f1 and seen_from < rb_ and r["lead_beats"] * spb < lead_s:
                rep.err(f"{tag}：和\"路晚出现\"重叠，岔路至少要提前 {lead_s} 秒看得见")
        for ra, cb in crowns:
            if ra <= f1 and f0 <= cb:
                rep.err(f"{tag}：和皇冠 / 复活助跑重叠")
        # 几何：汇合时位置和朝向都和主路一样（= 往 A、往 B 的总时间都相等），只往一侧鼓，离主路够远
        geo = lp.analyse_detour(chart, {"beats": [float(f0), float(f1)], "taps": [{"beat": float(x)} for x, _ in dbeats]}, float(gb))
        if geo["end_gap_m"] > 1e-6:
            rep.err(f"{tag}：汇合时离主路还差 {geo['end_gap_m']:.2f} 米，往 A、往 B 的总时间和主路不相等")
        if not geo["same_heading"]:
            rep.err(f"{tag}：汇合后朝向和主路不一样")
        if not geo["single"]:
            rep.err(f"{tag}：岔路中途碰回主路又分开，应该只分叉一次、汇合一次")
        if not geo["plateau"]:
            rep.err(f"{tag}：岔路离主路忽远忽近，应该鼓出去以后保持同样的距离再汇合")
        if not geo["one_sided"]:
            rep.err(f"{tag}：岔路和主路交叉了，应该只往一侧鼓出去")
        if geo["min_clear"] < lp.CLEAR_M:
            rep.err(f"{tag}：岔路离主路最近只有 {geo['min_clear']:.1f} 米，至少 {lp.CLEAR_M} 米才看得出是两条路")
        if geo["full_beats"] < 1:
            rep.err(f"{tag}：真正分开的那一截不到 1 拍")
        if geo.get("gem_clear", 0) < lp.CLEAR_M:
            rep.err(f"{tag}：碎片离主路只有 {geo.get('gem_clear', 0):.1f} 米，走主路也会碰到它")
        g["_geo"] = geo


def lateral_drift(chart):
    """线头偏离正斜线的最大距离（米），只是参考。"""
    spb = 60 / chart["audio"]["bpm"]
    v = chart["line"]["speed"]
    x = z = 0.0
    d = chart["line"]["start_dir"]
    last = 0.0
    worst = 0.0
    for t in chart["taps"] + [{"beat": (chart["audio"]["length_s"] - chart["audio"]["offset_s"]) / spb}]:
        L = (t["beat"] - last) * spb * v
        if d == "A":
            x += L
        else:
            z += L
        worst = max(worst, abs(z - x) / 2 ** 0.5)
        d = "B" if d == "A" else "A"
        last = t["beat"]
    return worst


def main():
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "shelter.chart.json"
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    chart = load(path)
    rep, stats = check(chart)

    print(f"谱面：{path.name}   共 {len(chart.get('taps', []))} 下   "
          f"BPM {chart['audio']['bpm']}   第一拍 {chart['audio']['offset_s']} 秒")
    print()
    head = f"{'段落':<8}{'小节':>7}{'点击':>6}{'每秒':>7}{'平均间隔':>9}{'最短间隔':>9}{'连点':>5}{'难度':>8}  层"
    print(head)
    print("-" * 86)
    for st in stats:
        avg = f"{st['avg']:.2f}s" if st["avg"] else "-"
        mn = f"{st['min']:.2f}s" if st["min"] else "-"
        dd = f"{st['difficulty']}→{st['difficulty_end']}" if st["difficulty_end"] else str(st["difficulty"])
        if st["reveal_bonus"]:
            dd += "*"
        layers = " ".join(f"{k}{v}" for k, v in sorted(st["layers"].items(), key=lambda kv: -kv[1]))
        bars = f"{st['bars'][0]}–{st['bars'][1]}"
        print(f"{st['id']:<10}{bars:>7}{st['n']:>6}{st['rate']:>7.2f}{avg:>9}{mn:>9}{st['bursts']:>5}{dd:>8}  {layers}")
        for g in st.get("groups", []):
            print(f"{'':<10}{'从 ' + str(g[0]):>7}{'':>6}{g[1]:>7.2f}")
    print("-" * 86)
    print("* = 这段有\"路晚出现\"，难度按密度等级 + 1 算")
    print(f"线头最大横向偏移：{lateral_drift(chart):.1f} 米（参考，不算错）")
    a = chart["audio"]
    sec_of = lambda b: a["offset_s"] + float(b) * 60 / a["bpm"]
    song_end = (a["length_s"] - a["offset_s"]) * a["bpm"] / 60
    print()
    prev = 0.0
    for j, c in enumerate(chart.get("checkpoints", [])):
        t = sec_of(c["beat"])
        print(f"皇冠 {j + 1}：拍 {c['beat']:g}（{int(t // 60)}:{t % 60:04.1f}，{t / a['length_s'] * 100:.0f}%）"
              f"  复活点拍 {c.get('respawn_beat', '?')}  离上一处 {t - prev:.0f} 秒")
        prev = t
    print(f"终点：{a['length_s']:.0f} 秒，离皇冠 3 {a['length_s'] - prev:.0f} 秒；最后一下后直路 "
          f"{song_end - float(chart['taps'][-1]['beat']):.2f} 拍")
    print()
    for j, g in enumerate(chart.get("gems", [])):
        where = "主路"
        if "detour" in g:
            d = g["detour"]
            geo = g.get("_geo", {})
            where = (f"岔路 拍 {d['beats'][0]:g}–{d['beats'][1]:g}，{len(d['taps'])} 下"
                     f"（主路同段 {geo.get('main_n', '?')} 下），往 {geo.get('side', '?')} 侧鼓出 {geo.get('max_lat', 0):.1f} 米")
        print(f"碎片 {j + 1:>2}：{g['section']:<8} 拍 {g['beat']:<9g} {where}  「{g['memory']}」")
    print()
    for w in rep.warnings:
        print(("提醒：" if w.startswith("［设计建议］") else "警告：") + w)
    for e in rep.errors:
        print("错误：" + e)
    if rep.errors:
        print(f"\n没通过：{len(rep.errors)} 个错误，{len(rep.warnings)} 个警告")
        sys.exit(1)
    print(f"全部通过（{len(rep.warnings)} 个警告）")


if __name__ == "__main__":
    main()
