# Finds room for the nine percent signs, on the open ground beside the way: off the lane, off the spots where the corners
# answer a tap, as near as can be to the beat a sign stands for. Run it after taps.py: the way has moved then.
#   python3 tools/signs.py [level/chart.json]
import sys, json, math, os

M, S, WORD, HIGH, LANE = 7.2, math.sqrt(0.5), 5.6, 2.2, 2.4       # metres a beat; a word's length and height; from the middle of the way to a sign
# how far to the side of the line to look (metres), how many beats earlier or later a sign may lie, how wide the open ground
# is there (metres from the middle of the road to its edge), and the beat to look from, where the sign's own beat falls on a
# seam between two places
ROOM = {10: (4, 7, -3, 6.4, 12.6), 20: (4, 7.4, 3, 8), 30: (4, 8, 3, 9), 40: (4, 8, 3, 9), 50: (3.8, 5.6, 1.4, 8, 89), 60: (3.6, 6, 1.6, 7, 106.6), 70: (4, 8, 3, 9), 80: (3.8, 7, 2, 8, 145.4), 90: (4, 8, 3, 9, 162)}

def path(c):
    x = z = d = 0; b = c['start_beat']; P = [(b, x, z)]; C = []
    for t in sorted(q['beat'] for q in c['taps']) + [c['end_beat'] + 10]:
        x, z = (x + (t - b) * M, z) if d == 0 else (x, z + (t - b) * M); C.append((x + 3, z) if d == 0 else (x, z + 3)); P.append((t, x, z)); d ^= 1; b = t
    return P, C

def across(P, b):          # how far to the right the way lies, on the picture, over the beats round b: the middle of the road
    q = []
    for i in range(-16, 17):
        t = max(P[0][0], b + i / 4); k = max(n for n in range(len(P) - 1) if P[n][0] <= t); (a, x0, z0), (e, x1, z1) = P[k], P[k + 1]; u = (t - a) / (e - a); q.append(S * ((z0 + (z1 - z0) * u) - (x0 + (x1 - x0) * u)))
    return sum(q) / len(q)

def rate(P, C, b, r, way):
    i = max(k for k in range(len(P) - 1) if P[k][0] <= b); (a, x0, z0), (e, x1, z1) = P[i], P[i + 1]; k = (b - a) / (e - a); x, z = x0 + (x1 - x0) * k - S * r, z0 + (z1 - z0) * k + S * r
    u, v = ((0, 1), (1, 0)) if way == 'z' else ((-1, 0), (0, 1)); Q = [(x + u[0] * m * WORD / 2 + v[0] * n * HIGH / 2, z + u[1] * m * WORD / 2 + v[1] * n * HIGH / 2) for m in (-1, -0.5, 0, 0.5, 1) for n in (-1, 0, 1)]
    off = min(math.hypot(px - min(max(px, A[1]), B[1]), pz - min(max(pz, A[2]), B[2])) for A, B in zip(P[max(0, i - 8):i + 9], P[max(1, i - 7):i + 10]) for px, pz in Q)
    return off, max(abs(S * (pz - px) - across(P, b)) for px, pz in Q), min(math.hypot(px - cx, pz - cz) for px, pz in Q for cx, cz in C[max(0, i - 8):i + 9])

if __name__ == '__main__':
    f = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'level', 'chart.json'); text = open(f, encoding='utf-8').read(); c = json.loads(text); P, C = path(c)
    for s in c['signs']:
        lo, hi, reach, wide, *at = ROOM[s['percent']]; own = c['start_beat'] + (c.get('played_beat', c['end_beat']) - c['start_beat']) * s['percent'] / 100; b0 = at[0] if at else own; best = None
        for i in range(int(abs(reach) * 5) + 1):
            b = b0 + math.copysign(i / 5, reach)
            for j in range(int((hi - lo) * 5) + 1):
                for side in ((-1,) if s['percent'] == 90 else (1, -1)):        # (at 90 % the other line runs on the right)
                    r = side * (lo + j / 5); way = 'z' if side > 0 else 'x'; off, out, spot = rate(P, C, b, r, way); v = 2 * min(spot, 1.9) + 0.5 * min(off, 3) - 0.15 * abs(r) - 0.3 * i / 5
                    if off >= LANE and out <= wide and (best is None or v > best[0]): best = (v, b, r, way, off, spot)
        if not best: print(s['percent'], 'no room'); continue
        s.update(at=round(best[1], 2), forward=0, right=round(best[2], 2), way=best[3]); print(f"{s['percent']} % at beat {best[1]:.1f} (stands for {own:.1f}), {best[2]:+.1f} m, {best[4]:.1f} m off the way")
    head, tail = json.dumps({k: v for k, v in c.items() if k != 'taps'}, ensure_ascii=False, indent=1).rstrip('}\n'), text[text.index('"taps": ['):]; new = head + ',\n ' + tail; json.loads(new); open(f, 'w', encoding='utf-8').write(new)
