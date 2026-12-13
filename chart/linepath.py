"""线的几何：由点击的拍算出线走过的折线。check.py 和 preview.py 共用。只用标准库。

坐标：x、z 是地面上的米；A = +X，B = +Z。
u = (x + z) / √2 是沿楼梯总方向走了多远，w = (z − x) / √2 是横向偏移（+ 是 B 一侧）。
"""
import math

SQ2 = math.sqrt(2)
CLEAR_M = 2.5          # 岔路和主路分开时，两条路中心线至少隔这么远（路宽 1 米，中间留 1.5 米空）


def other(d):
    return "B" if d == "A" else "A"


def meters_per_beat(chart):
    return chart["line"]["speed"] * 60 / chart["audio"]["bpm"]


def end_beat(chart):
    a = chart["audio"]
    return (a["length_s"] - a["offset_s"]) * a["bpm"] / 60


def walk(tap_beats, start_beat, start_xz, start_dir, stop_beat, mpb):
    """从 start_beat 的位置和朝向出发，按 tap_beats（> start_beat 且 <= stop_beat 的）拐弯，走到 stop_beat。
    返回 (折线角点 [(beat, x, z)], 走到 stop_beat 后的朝向)。"""
    x, z = start_xz
    d = start_dir
    last = start_beat
    pts = [(start_beat, x, z)]
    for b in tap_beats:
        if b <= start_beat or b > stop_beat:
            continue
        L = (b - last) * mpb
        if d == "A":
            x += L
        else:
            z += L
        pts.append((b, x, z))
        d = other(d)
        last = b
    L = (stop_beat - last) * mpb
    if L > 0:
        if d == "A":
            x += L
        else:
            z += L
        pts.append((stop_beat, x, z))
    return pts, d


def main_path(chart):
    beats = [float(t["beat"]) for t in chart["taps"]]
    pts, _ = walk(beats, 0.0, (0.0, 0.0), chart["line"]["start_dir"], end_beat(chart), meters_per_beat(chart))
    return pts


def at(pts, beat):
    """折线上某一拍的位置 (x, z)。"""
    if beat <= pts[0][0]:
        return pts[0][1], pts[0][2]
    for i in range(1, len(pts)):
        b1, x1, z1 = pts[i]
        if beat <= b1:
            b0, x0, z0 = pts[i - 1]
            f = 0 if b1 == b0 else (beat - b0) / (b1 - b0)
            return x0 + (x1 - x0) * f, z0 + (z1 - z0) * f
    return pts[-1][1], pts[-1][2]


def state_before(chart, beat):
    """主路在 beat 这一刻（还没处理 beat 上的点击）的位置和朝向。"""
    mpb = meters_per_beat(chart)
    beats = [float(t["beat"]) for t in chart["taps"] if float(t["beat"]) < beat]
    pts, d = walk(beats, 0.0, (0.0, 0.0), chart["line"]["start_dir"], beat, mpb)
    return (pts[-1][1], pts[-1][2]), d


def uw(x, z):
    return (x + z) / SQ2, (z - x) / SQ2


def _dist_seg(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az
    L2 = dx * dx + dz * dz
    f = 0 if L2 == 0 else max(0.0, min(1.0, ((px - ax) * dx + (pz - az) * dz) / L2))
    cx, cz = ax + f * dx, az + f * dz
    return math.hypot(px - cx, pz - cz)


def dist_to(pts, x, z):
    return min(_dist_seg(x, z, pts[i - 1][1], pts[i - 1][2], pts[i][1], pts[i][2]) for i in range(1, len(pts)))


def detour_paths(chart, detour):
    """岔路和对应那段主路的折线，都从分叉拍走到汇合拍。"""
    mpb = meters_per_beat(chart)
    f0, f1 = (float(b) for b in detour["beats"])
    pos, d = state_before(chart, f0)
    main_beats = [float(t["beat"]) for t in chart["taps"] if f0 <= float(t["beat"]) <= f1]
    det_beats = [float(t["beat"]) for t in detour["taps"]]
    # 分叉拍上的点击也要算：从 f0 前一点点出发
    eps = 1e-9
    mp, md = walk(main_beats, f0 - eps, pos, d, f1, mpb)
    dp, dd = walk(det_beats, f0 - eps, pos, d, f1, mpb)
    return mp, md, dp, dd, main_beats, det_beats


def analyse_detour(chart, detour, gem_beat=None):
    """返回岔路的几何事实，给检查和画图用。"""
    mpb = meters_per_beat(chart)
    f0, f1 = (float(b) for b in detour["beats"])
    mp, md, dp, dd, main_beats, det_beats = detour_paths(chart, detour)
    diff = sorted(set(main_beats) ^ set(det_beats))
    res = {
        "fork": f0, "join": f1, "diff": diff,
        "main_n": len(main_beats), "det_n": len(det_beats),
        "end_gap_m": math.hypot(mp[-1][1] - dp[-1][1], mp[-1][2] - dp[-1][2]),
        "same_heading": md == dd,
        "main_pts": mp, "det_pts": dp,
    }
    # 横向差：每 1/12 拍采样一次
    lat = []
    steps = int(round((f1 - f0) * 12))
    for k in range(steps + 1):
        b = f0 + k / 12
        mx, mz = at(mp, b)
        dx, dz = at(dp, b)
        lat.append((b, uw(dx - mx, dz - mz)[1], dx, dz))
    res["max_lat"] = max(abs(l) for _, l, _, _ in lat) if lat else 0
    res["one_sided"] = all(l >= -1e-6 for _, l, _, _ in lat) or all(l <= 1e-6 for _, l, _, _ in lat)
    res["side"] = "B" if any(l > 1e-6 for _, l, _, _ in lat) else "A"
    # 只分开一次：离开主路的采样必须连成一整段，中间不能碰回主路再分开
    apart = [k for k, (_, l, _, _) in enumerate(lat) if abs(l) > 1e-6]
    res["single"] = bool(apart) and apart[-1] - apart[0] + 1 == len(apart)
    # 岔路离开主路足够远的那一截：横向差达到最大值的 90% 以上
    full_k = [k for k, (b, l, x, z) in enumerate(lat) if abs(l) >= 0.9 * res["max_lat"] and res["max_lat"] > 0]
    full = [(lat[k][0], lat[k][2], lat[k][3]) for k in full_k]
    # 鼓出去的那一截要是一整段平台：一路保持同样的距离，不能忽远忽近
    res["plateau"] = bool(full_k) and full_k[-1] - full_k[0] + 1 == len(full_k)
    res["full_beats"] = (full[-1][0] - full[0][0]) if full else 0
    res["full_range"] = (full[0][0], full[-1][0]) if full else (f0, f0)
    # 和整条主路（分叉前后各 8 拍）的最近距离
    whole = main_path(chart)
    near = [p for p in whole if f0 - 8 <= p[0] <= f1 + 8]
    near = [(f0 - 8, *at(whole, f0 - 8))] + near + [(f1 + 8, *at(whole, f1 + 8))]
    res["min_clear"] = min((dist_to(near, x, z) for _, x, z in full), default=0)
    if gem_beat is not None:
        gx, gz = at(dp, float(gem_beat))
        res["gem_clear"] = dist_to(near, gx, gz)
        res["gem_xz"] = (gx, gz)
    return res
