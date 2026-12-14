"""把一句简谱旋律（比如 1651、6715323652）对到检测出来的音头上。
输入 jp.json：to_jianpu.py 的输出，每个音头一条 {t, m, m2, s}（m=新出现最强的音，m2=第二强的不同音名，s=强度）。
做法：动态规划找一串按时间递增的音头，音名依次等于模板；相邻两音间隔 0.1–1.5 秒（跨一个漏掉的音就放宽一倍）；
允许整句最多漏 K 个音（每漏一个扣分），得分 = 命中音的强度之和（只靠第二强音命中的打 6 折）。
用法: python melody_align.py jp.json 6715323652 303 309 [1651 283 285 ...]
"""
import json, sys, functools

PC = {"1": 0, "2": 2, "3": 4, "4": 5, "5": 7, "6": 9, "7": 11}   # 简谱 → 音名（C 大调，1 = C）


def pcs(o):
    s = {o["m"] % 12}
    if o.get("m2") is not None:
        s.add(o["m2"] % 12)
    return s


def best(E, Ts, a, b, K=3, pen=1.2):
    ev = [o for o in E if a <= o["t"] <= b]
    n, T, L = len(ev), [PC[c] for c in Ts], len(Ts)

    @functools.lru_cache(None)
    def f(k, i, miss):
        if T[k] not in pcs(ev[i]):
            return (-1e9, None)
        sc = ev[i]["s"] * (1 if ev[i]["m"] % 12 == T[k] else 0.6)
        rest = L - 1 - k
        res = (sc - pen * rest, [(Ts[k], ev[i]["t"])]) if miss + rest <= K else (-1e9, None)
        for kk in range(k + 1, min(L, k + 1 + K - miss + 1)):
            for j in range(i + 1, n):
                g = ev[j]["t"] - ev[i]["t"]
                if g < 0.1:
                    continue
                if g > 1.5 * (kk - k):
                    break
                r = f(kk, j, miss + kk - k - 1)
                if r[1] and sc + r[0] - pen * (kk - k - 1) > res[0]:
                    res = (sc + r[0] - pen * (kk - k - 1), [(Ts[k], ev[i]["t"])] + r[1])
        return res

    bb = (-1e9, None)
    for i in range(n):
        for k0 in range(K + 1):
            r = f(k0, i, k0)
            if r[1] and r[0] - pen * k0 > bb[0]:
                bb = (r[0] - pen * k0, r[1])
    return bb


if __name__ == "__main__":
    E = [o for o in json.load(open(sys.argv[1])) if o["s"] >= 0.5]
    args = sys.argv[2:]
    for i in range(0, len(args), 3):
        T, a, b = args[i], float(args[i + 1]), float(args[i + 2])
        s, m = best(E, T, a, b)
        print(T, a, b, "得分", round(s, 2), m)
