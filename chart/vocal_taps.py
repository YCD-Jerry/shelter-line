"""从分离出来的人声轨里扒重音当点击。

先用 Demucs 把人声单独抽出来（见 README），再：
  python chart/vocal_taps.py <人声.wav> --eval     用第 1–63 小节对 Jerry 的点，调门槛、打印命中率
  python chart/vocal_taps.py <人声.wav> --write    把 late.json 里的机器草稿换成人声轨扒的点

做法：人声轨的起音包络（150–5000 Hz 对数频谱的正向变化），
稳定 100 BPM 的地方看每个十六分格附近有没有足够强的人声起音；
第 96 小节以后（自由速度）直接取人声起音峰，按真实时间吸到 1/12 拍（5 毫秒）。
门槛用 Jerry 在第 1–63 小节打的点调：让扒出来的点和他的点最像（F1 最高）。
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SR = 22050
HOP = 128
NFFT = 1024
BIAS = 0.012
B1 = 49.638
SPB = 0.6
STEADY_LAST_BAR = 95
CLIP_END = 341.2
RUNUP = {32, 56, 72}


def decode(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def vocal_env(x):
    nfr = (len(x) - NFFT) // HOP
    win = np.hanning(NFFT).astype(np.float32)
    f = np.fft.rfftfreq(NFFT, 1 / SR)
    band = (f >= 150) & (f < 5000)
    flux, rms = [], []
    prev = None
    for k in range(0, nfr, 8000):
        idx = np.arange(NFFT)[None, :] + HOP * np.arange(k, min(nfr, k + 8000))[:, None]
        M = np.abs(np.fft.rfft(x[idx] * win, axis=1)).astype(np.float32)
        L = np.log1p(100 * M[:, band])
        if prev is not None:
            L = np.vstack([prev, L])
        d = np.maximum(0, np.diff(L, axis=0)).sum(1)
        if prev is None:
            d = np.r_[0, d]
        flux.append(d)
        rms.append(np.sqrt((M[:, band] ** 2).mean(1)))
        prev = L[-1:]
    e = np.concatenate(flux)
    r = np.concatenate(rms)
    e = e - np.convolve(e, np.ones(60) / 60, "same")
    e = np.maximum(e, 0)
    t = np.arange(len(e)) * HOP / SR + NFFT / 2 / SR + BIAS
    m = (t > B1) & (t < CLIP_END)
    e = e / (np.percentile(e[m], 99) + 1e-9)
    loud = 20 * np.log10(r + 1e-9)
    return t, e, loud


def strength(t, e, at, w=0.025):
    m = (t >= at - w) & (t <= at + w)
    return float(e[m].max()) if m.any() else 0.0


def loudness(t, loud, at):
    m = (t >= at) & (t <= at + 0.12)
    return float(loud[m].mean()) if m.any() else -120.0


def grid_taps(t, e, loud, bars, th, gate):
    out = []
    for bar in bars:
        if bar in RUNUP:
            continue
        for k in range(16):
            b = (bar - 1) * 4 + k / 4
            s = B1 + b * SPB
            if strength(t, e, s) >= th and loudness(t, loud, s) >= gate:
                out.append(b)
    return out


def jerry():
    d = json.loads((HERE / "takes" / "jerry-take1.aligned.json").read_text(encoding="utf-8"))
    return {round(o["beat"] * 4) / 4 for o in d["taps"]}


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    x = decode(sys.argv[1])
    t, e, loud = vocal_env(x)
    J = {b for b in jerry() if b < 63 * 4}
    bars = [b for b in range(1, 64)]
    cfg = HERE / "takes" / "vocal_cfg.json"
    if "--eval" in sys.argv:
        gate_ref = np.percentile(loud[(t > B1) & (t < CLIP_END)], 30)
        best = None
        for th in np.arange(0.05, 0.6, 0.025):
            for g in (-200, gate_ref - 10, gate_ref, gate_ref + 5):
                P = set(grid_taps(t, e, loud, bars, th, g))
                hit = len(P & J)
                prec = hit / max(1, len(P))
                rec = hit / max(1, len(J))
                f1 = 2 * prec * rec / max(1e-9, prec + rec)
                if best is None or f1 > best[0]:
                    best = (f1, th, g, prec, rec, len(P))
        f1, th, g, prec, rec, n = best
        print(f"最好的门槛：起音 {th:.3f}、响度 {g:.1f} dB → 扒出 {n} 下；Jerry 打的 {len(J)} 下里命中 {rec:.0%}，"
              f"扒出来的点有 {prec:.0%} 是 Jerry 也点了的（F1 {f1:.2f}）")
        cfg.write_text(json.dumps({"th": float(th), "gate": float(g), "f1": float(f1), "precision": prec, "recall": rec}), encoding="utf-8")
        return
    # 用 --eval 在第 1–63 小节上调出来的最好设置（峰值法）：人声起音峰（±0.09 秒内最大）、
    # 门槛 0.425、整体往后挪 0.03 秒，再吸到最近的十六分格。和 Jerry 的点：准 65%、全 72%（F1 0.68）。
    TH, SHIFT, NMS = 0.425, 0.03, 0.09
    w = int(NMS / (HOP / SR))
    # 整首都用这一套方法（Jerry 2026-12-13：他自己的打点也不完全准 → 统一按人声轨来）
    first = 1
    t_lo, t_hi = B1 - 0.1, CLIP_END - 4 * SPB      # 最后留至少 4 拍直路
    idx = np.nonzero((t >= t_lo) & (t <= t_hi))[0]
    peaks = [i for i in idx if e[i] >= TH and e[i] == e[max(0, i - w):i + w + 1].max()]
    new, seen = [], set()
    steady_end = B1 + STEADY_LAST_BAR * 4 * SPB
    for i in peaks:
        s_ = t[i] + SHIFT
        if s_ < steady_end:
            b = round((s_ - B1) / SPB * 4) / 4              # 稳定段：吸十六分格
            src = "steady"
        else:
            b = round((s_ - B1) / SPB * 12) / 12            # 自由速度：吸 5 毫秒
            src = "free"
        bar = int(b // 4) + 1
        if b < 0 or bar in RUNUP or b in seen:
            continue
        seen.add(b)
        new.append({"beat": b, "strength": round(float(e[i]), 3), "src": src})
    # 比十六分还近的只留更响的那一下
    new.sort(key=lambda o: o["beat"])
    thin = []
    for o in new:
        if thin and o["beat"] - thin[-1]["beat"] < 0.25:
            if o["strength"] > thin[-1]["strength"]:
                thin[-1] = o
            continue
        thin.append(o)
    # 一串十六分连点最多 4 下：更长的串去掉中间最轻的一下，拆成两小串
    while True:
        runs, cur = [], [0]
        for k in range(1, len(thin)):
            if thin[k]["beat"] - thin[k - 1]["beat"] <= 0.25 + 1e-9:
                cur.append(k)
            else:
                runs.append(cur); cur = [k]
        runs.append(cur)
        long_runs = [r for r in runs if len(r) > 4]
        if not long_runs:
            break
        for r in long_runs:
            drop = min(r[1:-1], key=lambda k: thin[k]["strength"])
            thin[drop] = None
        thin = [o for o in thin if o]
    res = {"source": "Demucs htdemucs 人声轨", "bar1_s": B1, "clip_end_s": CLIP_END,
           "settings": {"threshold": TH, "shift_s": SHIFT, "nms_s": NMS},
           "vs_jerry_bars_1_63": "准 65%、全 72%（F1 0.68）；Jerry 自己说他的点也不完全准",
           "taps": thin}
    dst = HERE / "takes" / "vocal_all.json"
    dst.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    free = sum(1 for o in thin if o["src"] == "free")
    print(f"整首从人声轨扒出 {len(thin)} 下（稳定段 {len(thin) - free}，自由速度段 {free}），写好 {dst}")

if __name__ == "__main__":
    main()
