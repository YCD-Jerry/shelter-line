# Trees for the hills, painted once: each one is built out of some twenty thousand leaves in space, looked at from three heights and
# written down as a picture of what the light needs to know: how light the leaf is, how much sky it sees, which way it faces.
# The light itself comes later (grove.js), so one picture does for noon, dusk and night.
#   python3 trees.py out_dir      ->  trees.webp (r tone, g sky, b thinness; tone 0 is wood; alpha), trees_n.webp (which way it faces)
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; CELL, SS = 256, 4; PITCH = [8, 28, 52]

def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ball(r, n): return unit(r.normal(size=(n, 3)))

# a tree is leaves (p place, n facing, s half length, e how long against wide, t tone, d which way the dab lies) and wood (a, b, ra, rb)
def leaves(r, lumps, per, size, long=1.6, up=0.35, skin=0.30, crown=None, droop=0.0):
    P, N, S, T, D = [], [], [], [], []
    for (c, rad, flat) in lumps:
        n = int(per * (rad / 0.12) ** 2); q = ball(r, n); q[:, 1] = np.where(q[:, 1] < -0.35, -q[:, 1], q[:, 1]); k = 1 - skin * r.random(n) ** 2
        bump = 1 + 0.16 * np.sin(q[:, 0] * 7 + c[0] * 50) * np.sin(q[:, 1] * 6 + c[1] * 40) + 0.10 * np.sin(q[:, 2] * 11 + c[2] * 60)
        p = c + q * np.array([1, flat, 1]) * (rad * k * bump)[:, None]; m = unit(q * np.array([1, 1 / flat, 1]))
        if crown is not None: m = unit(m * 0.66 + unit(p - crown) * 0.34)
        m = unit(m + ball(r, n) * 0.34 + np.array([0, up, 0])); out = unit(q + np.array([0, -droop, 0]) + ball(r, n) * 0.5); d = unit(np.cross(np.cross(m, out), m) + ball(r, n) * 0.25)
        P.append(p); N.append(m); D.append(d); S.append(size * (0.65 + 0.7 * r.random(n))); T.append(np.clip(0.52 + 0.13 * r.normal() + 0.10 * r.normal(size=n) + 0.16 * (k - 0.85) / 0.15 * 0.3, 0.2, 1))
    return [np.concatenate(x) for x in (P, N, S, T, D)] + [long]

def broad(seed, wide=0.40, low=0.16, lumps=26, dome=1.0):
    r = np.random.default_rng(seed); L = []; mid = np.array([0, 0.56, 0]); lean = r.normal(size=2) * 0.03
    for i in range(lumps):
        h = (i + 0.5) / lumps; a = i * 2.39996 + r.random() * 0.7; y = low + 0.12 + h * (0.80 - low); k = (y - low) / (0.95 - low); w = wide * math.sin(min(1, 0.16 + 0.95 * k) * math.pi * 0.93) ** 0.62 * (0.60 + 0.42 * r.random()); w = w if i < lumps - 3 else w * 0.35
        rad = (0.120 + 0.050 * r.random()) * (1.12 - 0.35 * k) * wide / 0.40; L.append((np.array([math.cos(a) * w + lean[0] * k, y * dome, math.sin(a) * w + lean[1] * k]), rad, 0.80))
    wood = [((0, -0.02, 0), (lean[0], 0.30, lean[1]), 0.030, 0.020)] + [((lean[0], 0.22 + 0.02 * j, lean[1]), tuple(L[int(q)][0]), 0.016, 0.005) for j, q in enumerate(r.choice(lumps, 7, replace=False))]
    return leaves(r, L, 760, 0.0120, 1.5, 0.35, 0.34, mid), wood

# the planted cedar: a straight stem, bare at the foot, sprays in whorls that hang a little and turn up at the ends
def cedar(seed, wide=0.150, bare=0.20, tufts=92, blunt=0.0):
    r = np.random.default_rng(seed); L = []
    for i in range(tufts):
        k = (i + 0.5) / tufts; k = k ** 0.92; y = bare + k * (0.955 - bare); w = wide * (min(1, (1 - k) * (1.55 + blunt)) ** 0.80) * (0.60 + 0.40 * min(1, k * 5)) * (0.84 + 0.22 * math.sin(k * 46 + seed)); a = i * 2.39996 + r.random() * 0.8; q = w * (0.55 + 0.45 * r.random()); rad = 0.022 + 0.030 * (1 - k) * (0.6 + 0.6 * r.random())
        L.append((np.array([math.cos(a) * q, y - 0.16 * q, math.sin(a) * q]), rad, 0.95))
    L.append((np.array([0, 0.955, 0]), 0.020, 1.9)); core = [(np.array([0, bare + (0.9 - bare) * j / 9, 0]), wide * 0.55 * (1.05 - j / 9.5), 1.4) for j in range(9)]
    a, b = leaves(r, L, 2700, 0.0105, 2.3, 0.25, 0.45, None, 0.2), leaves(r, core, 260, 0.013, 1.6, 0.2, 0.5)
    a[3] = np.clip(a[3], 0, 1); b[3] = b[3] * 0.72; return [np.concatenate([x, y]) for x, y in zip(a[:5], b[:5])] + [2.0], [((0, -0.02, 0), (0, 0.6, 0), 0.0165, 0.010)]

# the red pine of the crests: a leaning stem, needles in flat clouds that touch each other
def pine(seed, wide=0.30):
    r = np.random.default_rng(seed); L = []; a0 = r.random() * 6.28; n = 24
    stem = lambda t: np.array([0.075 * math.sin(t * 3.4 + a0) * t + 0.05 * t, t, 0.06 * math.cos(t * 2.9 + a0) * t]); wood = [(tuple(stem(j / n * 0.9) - np.array([0, 0.02, 0])), tuple(stem((j + 1.2) / n * 0.9) - np.array([0, 0.02, 0])), 0.024 * (1 - 0.72 * j / n), 0.024 * (1 - 0.72 * (j + 1) / n)) for j in range(n)]
    for i in range(20):
        t = (i + 0.5) / 20; y = 0.46 + 0.47 * t; a = i * 2.39996 + r.random(); w = wide * (1 - t ** 2.2) * (0.45 + 0.55 * r.random()) + 0.03; s = stem(min(0.88, y - 0.06)); c = np.array([s[0] + math.cos(a) * w, y + 0.03 * r.normal(), s[2] + math.sin(a) * w])
        for q in range(5): o = r.normal(size=3) * np.array([0.050, 0.012, 0.050]); L.append((c + o, (0.058 + 0.034 * r.random()) * (1.1 - 0.3 * t), 0.50))
        wood.append((tuple(s - np.array([0, 0.03, 0])), tuple(c - np.array([0, 0.012, 0])), 0.010, 0.004))
    return leaves(r, L, 900, 0.0120, 2.6, 0.6, 0.5), wood

# how much sky each leaf sees, with six neighbours of its own kind round it; and how thin the crown is there
def sky(P, N, gap, seed):
    r = np.random.default_rng(seed + 5); n = len(P); near = [P] + [P + np.array([math.cos(i * math.pi / 3 + 0.3) * gap, -0.05 * r.random(), math.sin(i * math.pi / 3 + 0.3) * gap]) for i in range(6)]; ALL = np.concatenate(near); seen = np.zeros(n); W = 0; thin = np.zeros(n); alone = np.zeros(n); M = 90; m = 0
    for i in range(M):
        u = (i + 0.5) / M; y = u ** 0.7; a = i * 2.39996; d = np.array([math.cos(a) * math.sqrt(1 - y * y), y, math.sin(a) * math.sqrt(1 - y * y)]); s = unit(np.cross(d, [0.13, 0.2, 1.0])); t = np.cross(d, s); g = 0.017
        def hidden(C):
            x = np.floor((C @ s + 3) / g).astype(int); z = np.floor((C @ t + 3) / g).astype(int); K = 360; top = np.full(K * K, -9.0); np.maximum.at(top, x * K + z, C @ d); return top, K
        top, K = hidden(ALL); x = np.floor((P @ s + 3) / g).astype(int); z = np.floor((P @ t + 3) / g).astype(int); dep = P @ d; v = 1 - np.clip((top[x * K + z] - dep - 0.022) / 0.05, 0, 1); w = 0.55 + 0.45 * y; seen += v * w; W += w
        if y < 0.55: top, K = hidden(P); alone += 1 - np.clip((top[x * K + z] - dep - 0.03) / 0.10, 0, 1); m += 1
    return seen / W, alone / m

def draw(tree, wide, gap, seed, th):
    (P, N, S, T, D, long), wood = tree; ao, thin = sky(P, N, gap, seed); th = math.radians(th); c, s = math.cos(th), math.sin(th); H = CELL * SS; Wd = int(H * wide); C = np.array([0, 0.5, 0])
    X = np.array([1.0, 0, 0]); Y = np.array([0, c, -s]); Z = np.array([0, s, c]); Q = (P - C); k = H / 1.10; sx = Wd / 2 + (Q @ X) * k; sy = H / 2 - (Q @ Y) * k; sz = Q @ Z; o = np.argsort(sz)
    B = np.cross(N, D); lx, ly = (D @ X) * S * k, -(D @ Y) * S * k; bx, by = (B @ X) * S * k / long, -(B @ Y) * S * k / long
    # a dab seen edge on still has a width
    a, b, m = Image.new('RGB', (Wd, H)), Image.new('RGB', (Wd, H)), Image.new('L', (Wd, H)); da, db, dm = ImageDraw.Draw(a), ImageDraw.Draw(b), ImageDraw.Draw(m)
    F = N * np.sign((N @ Z) + 0.35)[:, None]; F = np.where((N @ Z)[:, None] < -0.35, unit(N + Z * 0.9), N)
    todo = [(sz[i], i, None) for i in o]
    for w in wood:
        A, E = np.array(w[0]), np.array(w[1])
        for j in range(14): p, q = A + (E - A) * j / 14, A + (E - A) * (j + 1) / 14; todo.append((float(((p + q) / 2 - C) @ Z) - 0.004, -1, (p, q, w[2] + (w[3] - w[2]) * j / 14)))
    todo.sort(key=lambda t: t[0]); G = [(1, 0), (0.62, 0.72), (-0.35, 0.80), (-1, 0.1), (-0.45, -0.78), (0.6, -0.72)]
    for _, i, w in todo:
        if i < 0:
            p, q, R = w; u = np.array([(p - C) @ X, -((p - C) @ Y)]) * k + [Wd / 2, H / 2]; v = np.array([(q - C) @ X, -((q - C) @ Y)]) * k + [Wd / 2, H / 2]; e = v - u; e = np.array([-e[1], e[0]]) / max(1e-6, np.linalg.norm(e)) * R * k; y = float(p[1]); g = int(255 * min(1, 0.25 + 0.5 * y))
            for f0, f1, nx in [(-1, -0.3, -0.75), (-0.3, 0.4, 0.05), (0.4, 1, 0.8)]:
                poly = [tuple(u + e * f0), tuple(u + e * f1), tuple(v + e * f1), tuple(v + e * f0)]; sg = 1 if e[0] > 0 else -1; da.polygon(poly, (6, g, 40)); db.polygon(poly, (int(127.5 + 127 * nx * sg), 135, int(127.5 + 100 * math.sqrt(1 - nx * nx)))); dm.polygon(poly, 255)
            continue
        poly = [(sx[i] + u * lx[i] + v * bx[i], sy[i] + u * ly[i] + v * by[i]) for u, v in G]; f = F[i]; nx, ny, nz = f[0], f[1], f[2]
        da.polygon(poly, (int(255 * T[i]), int(255 * ao[i]), int(255 * thin[i]))); db.polygon(poly, (int(127.5 + 127 * nx), int(127.5 + 127 * ny), int(127.5 + 127 * nz))); dm.polygon(poly, 255)
    # shrink, weighing by how much of a dot is covered, and let the colour run out under the edge
    w, h = Wd // SS, CELL; M = np.asarray(m, np.float32) / 255; small = lambda x: x.reshape(h, SS, w, SS, -1).mean((1, 3)); cov = small(M[..., None]); out = []
    for im in (a, b):
        x = small(np.asarray(im, np.float32) * M[..., None]) / np.maximum(cov, 1e-4); have = cov[..., 0] > 0.02
        for _ in range(24):
            if have.all(): break
            s_, n_ = np.zeros_like(x), np.zeros((h, w, 1), np.float32)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): q = np.roll(x * have[..., None], (dy, dx), (0, 1)); e = np.roll(have, (dy, dx), (0, 1)); s_ += q; n_ += e[..., None]
            g = (~have) & (n_[..., 0] > 0); x[g] = (s_ / np.maximum(n_, 1))[g]; have = have | g
        x[~have] = x[have].mean(0); out.append(x)
    return out[0], out[1], cov[..., 0]

KINDS = [(cedar(11), 0.5, 0.30), (cedar(12, 0.165, 0.16, 100), 0.5, 0.32), (cedar(13, 0.135, 0.26, 84, 0.4), 0.5, 0.28), (cedar(14, 0.175, 0.10, 104, 0.3), 0.5, 0.34),
         (broad(21, 0.37), 1, 0.68), (broad(22, 0.375, 0.12, 34, 0.95), 1, 0.70), (broad(23, 0.34, 0.20, 26), 1, 0.62), (broad(24, 0.385, 0.10, 36, 0.92), 1, 0.72), (broad(25, 0.33, 0.14, 26, 1.0), 1, 0.60), (pine(31, 0.27), 1, 0.66)]
if __name__ == '__main__':
    only = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(len(KINDS)); from concurrent.futures import ProcessPoolExecutor
    jobs = [(i, p) for i in only for p in range(3)]
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(draw, *zip(*[(KINDS[i][0], KINDS[i][1], KINDS[i][2], i, PITCH[p]) for i, p in jobs])))
    xs = {}; x = 0
    for i in only: xs[i] = x; x += int(CELL * KINDS[i][1])
    A = np.zeros((CELL * 3, x, 4), np.float32); B = np.zeros((CELL * 3, x, 3), np.float32)
    for (i, p), (a, b, m) in zip(jobs, R): w = a.shape[1]; A[p * CELL:(p + 1) * CELL, xs[i]:xs[i] + w, :3] = a; A[p * CELL:(p + 1) * CELL, xs[i]:xs[i] + w, 3] = m * 255; B[p * CELL:(p + 1) * CELL, xs[i]:xs[i] + w] = b
    np.savez_compressed(OUT + '/atlas.npz', a=A.astype(np.uint8), b=B.astype(np.uint8)); print(A.shape, xs)
