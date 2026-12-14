"""把 Jerry 打过的段落按"重复的旋律"迁移到后面。
规矩（Jerry 2026-12-13）：重复的段落他只打不一样的地方；一样的部分从前一次照搬，再合并。
他自己在重复段里打的点：离照搬来的点 1/4 拍以内的，替换掉照搬的；否则直接加上。
哪段重复哪段是用人声轨逐 1/4 拍的音高类相似度量出来的（见 README）。"""
import json
from pathlib import Path
HERE = Path(__file__).parent
demo = [round((t - 49.638) / 0.6 * 4) / 4 for t in json.loads((HERE / "takes/jerry-demo4.json").read_text(encoding="utf-8"))["times"]]
bs = lambda bar: (bar - 1) * 4
REPEATS = [  # (目标起止小节, 来源起止小节)
    ((9, 16), (1, 8)),
    ((33, 40), (9, 16)), ((41, 48), (9, 16)),
    ((49, 56), (17, 24)),
    ((57, 64), (25, 32)),
    ((65, 71), (1, 7)),
    ((73, 80), (9, 16)), ((81, 88), (9, 16)),
    ((89, 95), (25, 31)),
]
RUNUP = [32, 56, 72]          # 皇冠前的助跑小节，必须空着
beats = {}                    # 小节 → 这一小节的点（小节内拍位，0 起）
def put(bar, L): beats[bar] = sorted(set(L))
for b in range(1, 33): put(b, [x - bs(b) for x in demo if bs(b) <= x < bs(b + 1)])
log = []
for (t0, t1), (s0, s1) in REPEATS:
    for k in range(t1 - t0 + 1):
        tb, sb = t0 + k, s0 + k
        copied = beats.get(sb, [])
        own = [x - bs(tb) for x in demo if bs(tb) <= x < bs(tb + 1)]
        keep = [c for c in copied if all(abs(c - o) > 0.25 for o in own)]
        put(tb, keep + own)
    log.append(f"{t0}–{t1} ← {s0}–{s1}")
dropped = {b: beats.get(b, []) for b in RUNUP if beats.get(b)}
for b in RUNUP: beats[b] = []
out = sorted(bs(b) + x for b in beats for x in beats[b])
spec = json.loads((HERE / "takes/jerry-spec.json").read_text(encoding="utf-8"))
spec["sections"] = [{"beat_range": [-4, 380], "digits": "", "beats": out,
    "from": "Jerry 粉色点（jerry-demo4，第 1–33 小节）+ 按重复旋律迁移：" + "，".join(log) + "。第 96 小节起速度不稳，不迁移",
    "repeats": [{"bars": list(t), "copy_from_bars": list(s)} for t, s in REPEATS],
    "runup_dropped": {str(k): v for k, v in dropped.items()}}]
(HERE / "takes/jerry-spec.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
print("迁移：", "；".join(log)); print("助跑小节里被拿掉的点：", dropped); print("第 1–95 小节共", len(out), "下")
for b in range(1, 96): print(f"{b:3d}: {' '.join(f'{x+1:g}' for x in beats.get(b, []))}", end="   " if b % 4 else "\n")
