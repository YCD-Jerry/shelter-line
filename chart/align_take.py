"""把 Jerry 用打点工具打的一遍，对着音频里真实的起音吸到拍子网格上。

用法：
  python chart/align_take.py audio/shelter_film_version.mp3 chart/takes/jerry-take1.json --bar1 49.638

做法：
1. ffmpeg 把音频解成单声道 22050 Hz；短时傅里叶变换后做打击乐 / 旋律分离（HPSS），
   得到"旋律起音"（人声、切片、和弦）和"全部起音"两条包络。
2. 估出手的固定延迟（每一下到最近十六分格偏差的中位数），扣掉。
3. 每一下在附近的十六分格里挑：音频起音最强、又离手点得近的那个格。
   只用十六分格：在短片版第 1–47 小节所有重复的小节上比过，每个"三连音"位置旁边的十六分格起音都更强，
   这首歌没有三连音。要放开就加 --triplets。
4. 输出 chart/takes/<名字>.aligned.json：每一下原始时间、吸到的拍、起音强度、挪了多少；
   compose.py 读它生成谱面。

只认手点下去的位置，不加不减点；吸格只修时间。需要 numpy 和 scipy。
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import median_filter

SR = 22050
HOP = 128
NFFT = 1024
TRIPLETS = False
DETECT_BIAS = 0.012          # 这套起音检测比真实起音早约 12 毫秒（用人造鼓点量过）


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def envelopes(x, t0, t1):
    a, b = int(max(0, t0) * SR), int(t1 * SR)
    x = x[a:b]
    nfr = (len(x) - NFFT) // HOP
    win = np.hanning(NFFT).astype(np.float32)
    mags = []
    for k in range(0, nfr, 8000):
        idx = np.arange(NFFT)[None, :] + HOP * np.arange(k, min(nfr, k + 8000))[:, None]
        mags.append(np.abs(np.fft.rfft(x[idx] * win, axis=1)).astype(np.float32))
    M = np.vstack(mags)
    H = median_filter(M, size=(31, 1))
    P = median_filter(M, size=(1, 31))
    mh = H ** 2 / (H ** 2 + P ** 2 + 1e-9)
    f = np.fft.rfftfreq(NFFT, 1 / SR)
    band = (f >= 150) & (f < 5000)

    def flux(S, sel):
        L = np.log1p(100 * S[:, sel])
        e = np.r_[0, np.maximum(0, np.diff(L, axis=0)).sum(1)]
        e = e - np.convolve(e, np.ones(60) / 60, "same")
        e = np.maximum(e, 0)
        return e / (e.std() + 1e-9)

    harm = flux(M * mh, band)
    allb = flux(M, f < 11000)
    t = a / SR + np.arange(len(harm)) * HOP / SR + NFFT / 2 / SR + DETECT_BIAS
    return t, harm, allb


def strength(t, env, at, w=0.02):
    m = (t >= at - w) & (t <= at + w)
    return float(env[m].max()) if m.any() else 0.0


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    global TRIPLETS
    TRIPLETS = "--triplets" in args
    audio, take = Path(args[0]), Path(args[1])
    bar1 = float(args[args.index("--bar1") + 1]) if "--bar1" in args else 49.638
    bpm = float(args[args.index("--bpm") + 1]) if "--bpm" in args else 100.0
    spb = 60 / bpm
    times = sorted(json.loads(take.read_text(encoding="utf-8"))["times"])
    x = decode(audio)
    t, harm, allb = envelopes(x, times[0] - 3, times[-1] + 3)
    env = harm + 0.5 * allb

    beats = np.array([(s - bar1) / spb for s in times])
    lag = float(np.median(beats - np.round(beats * 4) / 4))
    out, used = [], set()
    for s, b in zip(times, beats):
        bc = b - lag
        cands = set()
        for q in ((4, 3) if TRIPLETS else (4,)):
            for k in range(int(np.floor((bc - 0.3) * q)), int(np.ceil((bc + 0.3) * q)) + 1):
                g = k / q
                if abs(g - bc) <= 0.3:
                    cands.add(round(g * 12) / 12)
        scored = []
        for g in cands:
            is16 = abs(g * 4 - round(g * 4)) < 1e-9
            st = strength(t, env, bar1 + g * spb)
            prior = np.exp(-((g - bc) / 0.12) ** 2) * (1.0 if is16 else 0.55)
            scored.append((st * prior, g, st))
        scored.sort(reverse=True)
        pick = next((c for c in scored if c[1] not in used), scored[0])
        used.add(pick[1])
        nearest16 = round(bc * 4) / 4
        out.append({"time_s": round(s, 4), "beat": round(pick[1] * 12) / 12, "strength": round(pick[2], 2),
                    "hand_beat": round(bc, 3), "moved": round(pick[1] - nearest16, 3)})
    out.sort(key=lambda o: o["beat"])
    res = {"source": take.name, "bar1_s": bar1, "bpm": bpm, "hand_lag_ms": round(lag * spb * 1000, 1), "taps": out}
    dst = take.with_name(take.stem + ".aligned.json")
    dst.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    weak = [o for o in out if o["strength"] < 0.8]
    moved = [o for o in out if abs(o["moved"]) > 1e-6]
    print(f"{len(out)} 下，手平均晚 {res['hand_lag_ms']} 毫秒；{len(moved)} 下没吸到最近的十六分（音频里旁边的格更强），"
          f"{len(weak)} 下附近音频起音很弱")
    print("写好", dst)


if __name__ == "__main__":
    main()
