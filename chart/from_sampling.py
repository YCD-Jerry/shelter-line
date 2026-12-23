"""把「采音工具 MusicSamplingLab」导出的打点接进我们的谱面。

用法：
  python chart/from_sampling.py LineTiming.json chart.json 新谱面.json

第一个文件：用「散点采音」打完，在「工具 → 测试与导出 → 导出时间点」得到的 LineTiming.json。
（「导出工程 JSON」是给工具自己存档用的，这里不读。）
第二个文件：关卡现在的谱面，只读，用它的 audio.map（或 bpm + offset_s）把秒换成拍。
结果写到第三个文件，不会覆盖原来的谱面。

每一下先扣掉手的平均延迟，再对到最近的四分之一拍或三分之一拍；
离得远的列出来，回去听一听，不替你改。
"""
import json
import statistics
import sys
from pathlib import Path

FAR = 0.045  # 秒：离格子比这远的，提醒去听


def read_taps(path):
    d = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if d.get("format") != "music-together.line-timing":
        sys.exit("这不是 LineTiming.json。请在采音工具里点「工具 → 测试与导出 → 导出时间点」。")
    t = sorted(e["musicTimeSec"] for e in d["events"] if not e.get("mask") and e.get("enabled", True))
    if not t:
        sys.exit("文件里没有打点。")
    return t


def beat_map(audio):
    m = audio.get("map")
    if not m:
        step = 60 / audio["bpm"]
        m = [[0, audio["offset_s"]], [1, audio["offset_s"] + step]]
    return m


def convert(x, m, a, b):
    """在折线 m 上从第 a 列换到第 b 列，两头按最边上的速度延长。"""
    i = 0
    while i < len(m) - 2 and x >= m[i + 1][a]:
        i += 1
    p, q = m[i], m[i + 1]
    return p[b] + (x - p[a]) * (q[b] - p[b]) / (q[a] - p[a])


def snap(b):
    q, h = round(b * 4) / 4, round(b * 3) / 3
    return h if abs(h - b) + 0.02 < abs(q - b) else q


def main(src, chart, out):
    if Path(out).resolve() in (Path(src).resolve(), Path(chart).resolve()):
        sys.exit("第三个文件要用新名字，免得盖掉原来的。")
    c = json.loads(Path(chart).read_text(encoding="utf-8"))
    m = beat_map(c["audio"])
    taps = read_taps(src)

    def off(t):
        return t - convert(round(convert(t, m, 1, 0) * 2) / 2, m, 0, 1)

    lag = statistics.median(off(t) for t in taps)
    beats, far = [], []
    for t in taps:
        b = snap(convert(t - lag, m, 1, 0))
        d = t - lag - convert(b, m, 0, 1)
        beats.append(round(b, 4))
        if abs(d) > FAR:
            far.append((t, b, d))
    doubled = [b for a, b in zip(beats, beats[1:]) if a == b]
    beats = sorted(set(beats))

    c["taps"] = [int(b) if b == int(b) else b for b in beats]
    c["draft"] = True
    Path(out).write_text(json.dumps(c, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    print(f"读到 {len(taps)} 下，写进 {len(beats)} 下：{out}")
    print(f"手平均{'早' if lag < 0 else '晚'} {abs(lag) * 1000:.0f} 毫秒，已经扣掉。")
    for t, b, d in far:
        print(f"  {t:8.3f} 秒 → 第 {b:g} 拍，差 {d * 1000:+.0f} 毫秒，回去听一听")
    if doubled:
        print("  两下落在同一格，只留一下：第", ", ".join(f"{b:g}" for b in doubled), "拍")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
