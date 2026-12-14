"""把打点工具里记下的时间（秒）变成拍，吸到网格上，按小节打印，方便抄进 compose.py。

用法：python chart/from_taps.py taps.json [--bpm 100] [--offset 0.32]
taps.json 就是打点工具"复制"出来的那段：{"times": [秒, ...], ...}

人手点下去总会比真正的拍子晚一点（反应 + 声音延迟），而且每个人晚得差不多一样。
脚本先估这个固定的晚（所有点到最近十六分格的偏差的中位数），扣掉再吸格。
吸格：默认吸到十六分（1/4 拍）；如果离三连音格（1/3 拍）明显更近，就吸三连音。
"""
import json
import statistics
import sys
from fractions import Fraction as F


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(1)
    bpm, off = 100.0, 0.32
    if "--bpm" in args:
        bpm = float(args[args.index("--bpm") + 1])
    if "--offset" in args:
        off = float(args[args.index("--offset") + 1])
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    data = json.load(open(args[0], encoding="utf-8"))
    times = sorted(data["times"] if isinstance(data, dict) else data)
    spb = 60 / bpm
    raw = [(t - off) / spb for t in times]

    # 固定的晚：到最近十六分格的偏差（拍）的中位数
    dev = [b - round(b * 4) / 4 for b in raw]
    lag = statistics.median(dev)
    print(f"{len(times)} 下；估计你的手平均晚 {lag * spb * 1000:+.0f} 毫秒，已扣掉")

    out, far = [], []
    for b in raw:
        b -= lag
        q4 = F(round(b * 4), 4)
        q3 = F(round(b * 3), 3)
        best = q3 if abs(float(q3) - b) + 0.02 < abs(float(q4) - b) else q4
        if abs(float(best) - b) > 0.09:
            far.append((b, best))
        out.append(best)
    # 去重：两下吸到同一格，只留一个
    snapped = sorted(set(out))
    if len(snapped) < len(out):
        print(f"有 {len(out) - len(snapped)} 下吸到了同一格，已合并")
    if far:
        print(f"{len(far)} 下离网格比较远（超过 0.09 拍），可能是点歪了，要听一下：" +
              "、".join(f"拍 {float(b):.2f}" for b, _ in far[:12]))
    print()
    bars = {}
    for b in snapped:
        bar = int(b // 4) + 1
        bars.setdefault(bar, []).append(b - (bar - 1) * 4)
    for bar in sorted(bars):
        pos = ", ".join(f"{float(p):g}" if p.denominator in (1, 2, 4) else f"F({p.numerator},{p.denominator})" for p in bars[bar])
        print(f"    {bar}: P(\"?\", {pos}),")


if __name__ == "__main__":
    main()
