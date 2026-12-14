"""短片版第 64 小节到结尾：能搬 Jerry 点的就搬，搬不了的用音频排一版草稿。

用法：python chart/auto_late.py audio/shelter_film_version.mp3
输出：chart/takes/late.json，compose.py 读它。需要 numpy、scipy、ffmpeg。

1. 搬：每小节的频谱和 Jerry 打过的第 1–63 小节逐个比，相似度 ≥ 0.97（同一段音乐的重复，
   比如加长的最终 drop）就照搬那一小节 Jerry 的点。
2. 稳定 100 BPM 的其余小节（到第 95 小节）：取这小节音频起音最强的几个十六分位置。
   在第 1–63 小节上试过，这样只能对上 Jerry 的点 60%，所以标 draft，要 Jerry 重打。
3. 第 96 小节以后（约 4:38 起）音乐不在 100 BPM 网格上：直接取起音峰，按真实时间吸到 1/12 拍（5 毫秒），
   越往后越疏，标 draft。
"""
import json
import sys
from pathlib import Path

import numpy as np

import align_take as A

HERE = Path(__file__).resolve().parent
B1 = 49.638
SPB = 0.6
FIRST_BAR = 64
GRID_LAST_BAR = 95          # 到这一小节为止还是稳定的 100 BPM
CLIP_END = 341.2            # 最后一声结束
RUNUP_BARS = {72}           # 皇冠 3 前的助跑小节
SIM_OK = 0.97
AUTO_PER_BAR = 5


def bar_features(x, nbars):
    feats = []
    for b in range(1, nbars + 1):
        s = int((B1 + (b - 1) * 2.4) * A.SR)
        seg = x[s:s + int(2.4 * A.SR)]
        if len(seg) < 1000:
            feats.append(np.zeros(32))
            continue
        Sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
        f = np.fft.rfftfreq(len(seg), 1 / A.SR)
        edges = np.geomspace(40, 10000, 33)
        v = np.array([Sp[(f >= edges[i]) & (f < edges[i + 1])].mean() for i in range(32)])
        v = np.log1p(v)
        v = v - v.mean()
        feats.append(v / (np.linalg.norm(v) + 1e-9))
    return np.array(feats)


def main():
    audio = Path(sys.argv[1])
    x = A.decode(audio)
    t, h, a = A.envelopes(x, 45, CLIP_END + 2)
    env = h + 0.5 * a
    st = lambda s: A.strength(t, env, s)
    take = json.loads((HERE / "takes" / "jerry-take1.aligned.json").read_text(encoding="utf-8"))
    jb = {}
    for o in take["taps"]:
        b = round(o["beat"] * 4) / 4
        jb.setdefault(int(b // 4) + 1, []).append(b - (int(b // 4)) * 4)
    last_bar = int((CLIP_END - B1) / 2.4) + 1
    F = bar_features(x, last_bar)
    tapped = [b for b in jb if b <= 63]
    out = []
    report = []
    for bar in range(FIRST_BAR, GRID_LAST_BAR + 1):
        if bar in RUNUP_BARS:
            report.append(f"{bar}: 空（皇冠 3 助跑）")
            continue
        sims = [(float(F[bar - 1] @ F[j - 1]), j) for j in tapped]
        s, j = max(sims)
        base = (bar - 1) * 4
        if s >= SIM_OK:
            for p in jb[j]:
                out.append({"beat": base + p, "layer": "chop", "src": f"搬第 {j} 小节"})
            report.append(f"{bar}: 搬第 {j} 小节（相似 {s:.2f}）{len(jb[j])} 下")
        else:
            pos = [base + k / 4 for k in range(16)]
            top = sorted(pos, key=lambda p: -st(B1 + p * SPB))[:AUTO_PER_BAR]
            for p in sorted(top):
                out.append({"beat": p, "layer": "vocal", "src": "音频自动", "draft": True})
            report.append(f"{bar}: 自动 {AUTO_PER_BAR} 下（最像第 {j} 小节，相似 {s:.2f}，不够）")
    # 自由速度的结尾：起音峰，越往后越疏
    t0 = B1 + GRID_LAST_BAR * 2.4
    t1 = CLIP_END - 4 * SPB                      # 最后留至少 4 拍直路
    m = (t >= t0) & (t <= t1)
    tt, ee = t[m], env[m]
    peaks = [i for i in range(1, len(ee) - 1) if ee[i] >= ee[i - 1] and ee[i] > ee[i + 1] and ee[i] > 1.0]
    peaks.sort(key=lambda i: -ee[i])
    chosen = []
    for i in peaks:
        s = tt[i]
        frac = (s - t0) / (t1 - t0)
        gap = 0.45 + 1.6 * frac                   # 开头最密约 0.45 秒一下，最后约 2 秒一下
        if all(abs(s - c) >= gap for c in chosen):
            chosen.append(s)
    for s in sorted(chosen):
        beat = round((s - B1) / SPB * 12) / 12
        out.append({"beat": beat, "layer": "vocal", "src": "音频自动（自由速度）", "draft": True})
    report.append(f"96–{last_bar}: 自由速度，自动 {len(chosen)} 下")
    out.sort(key=lambda o: o["beat"])
    res = {"bar1_s": B1, "clip_end_s": CLIP_END, "first_bar": FIRST_BAR, "taps": out, "report": report}
    dst = HERE / "takes" / "late.json"
    dst.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    print("\n".join(report))
    print(f"共 {len(out)} 下，写好 {dst}")


if __name__ == "__main__":
    main()
