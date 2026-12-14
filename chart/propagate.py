"""Jerry 改了前面一次出现的段落、后面重复的地方还没改时，把改动带过去。
只动"和旧版照搬结果一模一样"的小节（说明 Jerry 没碰过）；不在 1/4 拍格上的点（他贴着词改的）
在目标小节里再贴到 ±100 ms 内最近的词起点。输入：takes/pink.json（新）、takes/pink.before-0158.json（旧）、takes/words.json。"""
import json
from pathlib import Path
HERE = Path(__file__).parent
OFF, SPB, BAR = 49.638, 0.6, 2.4
new = sorted(set(round(t, 4) for t in json.loads((HERE / "takes/pink.json").read_text(encoding="utf-8"))["times"]))
old = sorted(set(round(t, 4) for t in json.loads((HERE / "takes/pink.before-0158.json").read_text(encoding="utf-8"))["times"]))
words = [w[0] for w in json.loads((HERE / "takes/words.json").read_text(encoding="utf-8"))["words"]]
t0 = lambda bar: OFF + (bar - 1) * BAR
inbar = lambda L, bar: [t - t0(bar) for t in L if t0(bar) - 1e-6 <= t < t0(bar + 1) - 1e-6]
ongrid = lambda x: abs(x / SPB * 4 - round(x / SPB * 4)) < 0.02
same = lambda a, b: len(a) == len(b) and all(abs(x - y) < 0.004 for x, y in zip(a, b))
PAIRS = [(s, s + 32) for s in range(28, 32)] + [(s, s + 64) for s in range(25, 32)]   # 副歌1→副歌2（Jerry 没改到的 60–63）、副歌1→最后的副歌
out, log = list(new), []
for src, tgt in PAIRS:
    cur, was = inbar(new, tgt), inbar(old, src)
    if not same(cur, was):
        log.append(f"{tgt} 小节 Jerry 改过或和旧版不同，不动"); continue
    srcnew = inbar(new, src)
    if same(srcnew, was):
        continue
    out = [t for t in out if not (t0(tgt) - 1e-6 <= t < t0(tgt + 1) - 1e-6)]
    for x in srcnew:
        t = t0(tgt) + x
        if not ongrid(x):
            near = min(words, key=lambda w: abs(w - t))
            if abs(near - t) <= 0.1: t = near
        out.append(round(t, 4))
    log.append(f"{tgt} 小节 ← {src} 小节的新点")
out = sorted(set(out))
(HERE / "takes/pink.json").write_text(json.dumps({"source": "Jerry 2026-12-14 01:58 的粉色点 + propagate.py 把副歌 1 的改动带到没改过的重复小节", "times": out}, ensure_ascii=False), encoding="utf-8")
print("\n".join(log)); print("点数", len(new), "→", len(out))
