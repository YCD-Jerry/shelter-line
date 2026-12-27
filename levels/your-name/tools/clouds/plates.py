#!/usr/bin/env python3
# The colours of the great clouds (plates.cpp), of the lake and of the thin high cloud: python3 plates.py SCENE W IN.raw OUT.png (OUT.c.png: on a plain ground, to look at)
import sys, numpy as np
from PIL import Image
RGB = lambda h: np.array([(h >> 16 & 255), (h >> 8 & 255), (h & 255)], np.float32) / 255
def ramp(x, stops):
    x = np.clip(x, 0, 1); at = [s[0] for s in stops]; C = np.stack([RGB(s[1]) for s in stops]); return np.stack([np.interp(x, at, C[:, i]) for i in range(3)], -1)
mix = lambda a, b, k: a + (b - a) * k[..., None]
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def soft(a, n):        # a wide soft blur, for what glows
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8')); w, h = im.size; return np.asarray(im.resize((max(1, w // n), max(1, h // n)), Image.BOX).resize((w, h), Image.BICUBIC), np.float32) / 255
def box(a, r):         # the mean over a square of 2 r + 1
    for ax in (0, 1): p = np.concatenate([np.repeat(a.take([0], ax), r + 1, ax), a, np.repeat(a.take([-1], ax), r, ax)], ax).cumsum(ax, dtype=np.float64); n = a.shape[ax]; a = ((p.take(range(2 * r + 1, 2 * r + 1 + n), ax) - p.take(range(0, n), ax)) / (2 * r + 1)).astype(np.float32)
    return a
def strokes(c, r):     # paint, not a photograph: every spot takes the calmest of the four fields it lies at the corner of (Kuwahara), so soft noise becomes flat strokes and edges stay
    g = c @ np.array([0.3, 0.6, 0.1], np.float32); m, m1, m2 = box(c, r), box(g, r), box(g * g, r); v = np.maximum(m2 - m1 * m1, 0); best = np.full(g.shape, 9, np.float32); o = c.copy()
    for dy, dx in ((-r, -r), (-r, r), (r, -r), (r, r)): q = np.roll(v, (dy, dx), (0, 1)); k = q < best; best = np.where(k, q, best); o[k] = np.roll(m, (dy, dx), (0, 1))[k]
    return o
def crisp(c, r, k): l = c @ np.array([0.3, 0.6, 0.1], np.float32); return np.clip(c * (1 + k * (l - box(l, r)) / np.maximum(l, 0.15))[..., None], 0, 1)      # the shades drawn apart, as a painter does it
VIEW = {'day': (-50, 50, -40, 1.2, -7), 'under': (-50, 50, 3, 50, 3), 'night': (-52, 52, -58, 1.2, 38), 'brow': (-50, 50, -46, 3, -7), 'scraps': (-50, 50, -66, -6, 30), 'lake': (-50, 50, -66, -6, 30), 'plug': (-14, 14, -22, 14, 0), 'heap': (-23, 23, -22, 24, 0)}
def soft2(x, y, s):    # smooth noise, 0..1
    a, b = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); u, v = x - a, y - b; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); h = lambda p, q: (np.sin((a + p) * 127.1 + (b + q) * 311.7 + s * 74.7) * 43758.5453) % 1.0
    return ((h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v).astype(np.float32)
fbm = lambda x, y, s, n=5: sum(soft2(x * 2 ** i, y * 2 ** i, s + i) / 2 ** i for i in range(n)) / (2 - 2 ** (1 - n))
def dots(img, x, y, col, k, w=0.7):        # points of light, each softly round, never smaller than a dot of the picture
    H, W, _ = img.shape
    for dy in range(-2, 3):
        for dx in range(-2, 3): X, Y = np.floor(x).astype(int) + dx, np.floor(y).astype(int) + dy; ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H); q = np.exp(-((X + 0.5 - x) ** 2 + (Y + 0.5 - y) ** 2) / (2 * w * w)) * k; np.add.at(img, (Y[ok], X[ok]), (col * q[:, None])[ok])
def ground(H, W, az0, az1, e0, e1, EYE=2500):      # the land under the lower sea: dark hills, the lights of a town in the hollows, two white roads
    r = np.random.default_rng(7); az = np.radians(np.linspace(az0, az1, W))[None, :].repeat(H, 0); el = np.radians(np.minimum(np.linspace(e1, e0, H), -0.6))[:, None].repeat(W, 1); t = EYE / -np.sin(el); x, z = t * np.cos(el) * np.sin(az), t * np.cos(el) * np.cos(az)
    hill = fbm(x / 2600, z / 1500, 3); c = ramp(smooth(0.25, 0.75, hill), [(0, 0x1c2147), (0.5, 0x292a52), (1, 0x3a3862)]); c = mix(c, np.broadcast_to(RGB(0x4d5a92), c.shape), 0.6 * smooth(9000, 30000, z)).astype(np.float32)
    to = lambda x, z: ((np.degrees(np.arctan2(x, z)) - az0) / (az1 - az0) * W, (e1 + np.degrees(np.arctan2(EYE, np.hypot(x, z)))) / (e1 - e0) * H); s = W / 1024
    n = 160000; X, Z = r.uniform(-6000, 14000, n), r.uniform(1500, 26000, n); low = 1 - fbm(X / 2600, Z / 1500, 3); keep = r.random(n) < 0.9 * smooth(0.40, 0.56, low) * smooth(0.40, 0.60, fbm(X / 1700 + 9, Z / 1100, 21)); X, Z = X[keep], Z[keep]; u, v = to(X, Z); m = len(X); col = np.stack([RGB(h) for h in (0xffffff, 0xdfe6ff, 0xffe2b8, 0xffc0d8)])[r.integers(0, 4, m)]; dots(c, u, v, col, (0.45 + 1.6 * r.random(m) ** 3) * np.clip(9000 / np.hypot(X, Z), 0.35, 1), 0.62 * s)
    for P in ([(-1500, 3900), (200, 3700), (1900, 4050), (3300, 3800), (4700, 4600), (3000, 5600), (3600, 7000), (6200, 7600), (9500, 9000)], [(-400, 5600), (1200, 6600), (2300, 8600), (4600, 9800), (8600, 12500)]):
        P = np.array(P, float); q = np.linspace(0, len(P) - 1.001, 2600); i = q.astype(int); f = (q - i)[:, None]; g = lambda k: P[np.clip(i + k, 0, len(P) - 1)]; w = 0.5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3); u, v = to(w[:, 0], w[:, 1]); L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(u), np.diff(v)))]); a = np.arange(0, L[-1], 0.8); u, v = np.interp(a, L, u), np.interp(a, L, v); dots(c, u, v, np.broadcast_to(RGB(0xe4dcff), (len(u), 3)), np.full(len(u), 0.30), 0.6 * s)
    return c
def lake(W, az0=-50, az1=50, e0=-66, e1=-6, EYE=2600):        # the round lake seen from the air at night, woods and fields round it, the roads and few lamps of its shore. The comet in it is laid on in the game
    H = round(W * (e1 - e0) / (az1 - az0)); r = np.random.default_rng(3); az = np.radians(np.linspace(az0, az1, W))[None, :].repeat(H, 0); el = np.radians(np.linspace(e1, e0, H))[:, None].repeat(W, 1); t = EYE / -np.sin(el); x, z = t * np.cos(el) * np.sin(az), t * np.cos(el) * np.cos(az)
    LX, LZ, RX, RZ = -250, 2350, 1500, 980; a = np.arctan2((z - LZ) / RZ, (x - LX) / RX); R = np.hypot((x - LX) / RX, (z - LZ) / RZ) - 1 - 0.17 * (fbm(np.cos(a) * 2.2 + 5, np.sin(a) * 2.2 + 5, 9) - 0.5) * 2 - 0.05 * (fbm(x / 160, z / 160, 14, 4) - 0.5); water = smooth(0.008, -0.008, R)
    wood = fbm(x / 1300, z / 900, 3); tree = fbm(x / 40, z / 40, 31, 4); field = smooth(0.52, 0.56, fbm(x / 420, z / 330, 41, 3)) * smooth(0.85, 0.15, R); ridge = np.gradient(fbm(x / 900, z / 700, 51, 6), axis=0) * -60
    c = ramp(0.75 * wood + 0.30 * tree + 0.0, [(0, 0x1a2a44), (0.4, 0x243750), (0.7, 0x30455f), (1, 0x40597a)]); c = c * (1 + np.clip(ridge, -0.22, 0.35))[..., None]; c = mix(c, ramp(tree, [(0, 0x3a5474), (1, 0x5c7ea0)]), 0.55 * field); c = mix(c, np.broadcast_to(RGB(0x4d76a8), c.shape), 0.75 * smooth(4500, 16000, z))
    sky = ramp(smooth(LZ - RZ, LZ + RZ, z), [(0, 0x1f4f74), (0.5, 0x2f6a94), (1, 0x5a92bd)]); sky = mix(sky, np.broadcast_to(RGB(0x7fb0d2), c.shape), 0.45 * smooth(0.5, 0.78, fbm(x / 900, z / 420, 61))); shore = smooth(-0.07, -0.005, R); sky = mix(sky, np.broadcast_to(RGB(0x1d3c58), c.shape), 0.8 * shore); c = mix(c, sky, water); c = mix(c, np.broadcast_to(RGB(0x8fb2cc), c.shape), 0.5 * np.exp(-(R / 0.006) ** 2)); c = c.astype(np.float32)
    s = W / 1024; to = lambda x, z: ((np.degrees(np.arctan2(x, z)) - az0) / (az1 - az0) * W, (e1 + np.degrees(np.arctan2(EYE, np.hypot(x, z)))) / (e1 - e0) * H)
    def line(P, col, k, w):
        q = np.linspace(0, len(P) - 1.001, 1200); i = q.astype(int); f = (q - i)[:, None]; w0 = P[i] * (1 - f) + P[i + 1] * f; u, v = to(w0[:, 0], w0[:, 1]); L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(u), np.diff(v)))]); 
        if L[-1] < 2: return
        a = np.arange(0, L[-1], 0.8); dots(c, np.interp(a, L, u), np.interp(a, L, v), np.broadcast_to(RGB(col), (len(a), 3)), np.full(len(a), k), w * s)
    edge = lambda th, m: np.stack([LX + RX * m * np.cos(th), LZ + RZ * m * np.sin(th)], -1); th = np.linspace(0, 2 * np.pi, 80); wob = 0.04 * np.sin(3 * th + 1) + 0.03 * np.sin(5 * th)
    line(edge(th, (1.13 + wob)[:, None][:, 0]), 0x9fb6cc, 0.16, 0.55); line(edge(th[34:78], (1.36 + 2 * wob)[34:78]), 0x9fb6cc, 0.13, 0.5)
    for q in np.linspace(2.9, 5.6, 34): m = np.linspace(1.08, 1.75 + 0.5 * r.random(), 8); line(edge(q + 0.10 * np.cumsum(r.normal(0, 0.35, 8)), m), 0x9fb6cc, 0.11, 0.45)
    for m0 in (1.22, 1.48, 1.62): line(edge(np.linspace(3.0, 5.4, 60), m0 + 0.05 * np.sin(np.linspace(0, 14, 60) + m0 * 9)), 0x9fb6cc, 0.10, 0.45)
    n = 1100; q, m = r.normal(4.0, 0.75, n), 1.07 + np.abs(r.normal(0, 0.22, n)); P = edge(q, m); u, v = to(P[:, 0], P[:, 1]); dots(c, u, v, np.stack([RGB(h) for h in (0xffe0b0, 0xffc890, 0xe8f0ff)])[r.integers(0, 3, n)], 0.15 + 0.8 * r.random(n) ** 3, 0.55 * s); return c, np.ones(c.shape[:2], np.float32)
def paint(name, a):
    H, W, _ = a.shape; A, sun, sky, up, far = a[..., 0], a[..., 1], np.clip(a[..., 2], 0, 1), np.clip(a[..., 3], 0, 1), a[..., 4]; az0, az1, e0, e1, sa = VIEW[name]
    az = np.linspace(az0, az1, W)[None, :].repeat(H, 0); el = np.linspace(e1, e0, H)[:, None].repeat(W, 1); near = np.exp(-((az - sa) / 24) ** 2); flat = lambda h: np.broadcast_to(RGB(h), (H, W, 3))
    if name == 'day':
        c = ramp(1.1 * sky + 0.62 * up - 0.46, [(0, 0x5a5480), (0.35, 0x857a9a), (0.7, 0xb09eaa), (1, 0xd8c2bc)]); lit = ramp(sun, [(0, 0xd8a890), (0.3, 0xf6cfa6), (0.7, 0xffe8c4), (1, 0xfffaea)]); c = mix(c, lit, smooth(0.04, 0.5, sun))
        d = smooth(2.5, 26, far); c = mix(c, mix(flat(0xd9b8b4), flat(0xffdcae), near), 0.6 * d); c = crisp(crisp(c, max(3, W // 34), 0.55), max(2, W // 130), 0.5); al = A
    elif name == 'brow':
        k = smooth(0.10, 0.52, sun) * (0.45 + 0.55 * smooth(-36, -12, el)); c = ramp(0.75 * sky + 0.40 * up - 0.16 + 0.25 * (fbm(az / 9, el / 7, 6, 4) - 0.5), [(0, 0x322f4a), (0.35, 0x4d4562), (0.7, 0x725c78), (1, 0xa07e90)]); c = mix(c, flat(0x4f5a6c), 0.45 * smooth(5, 45, az)); lit = ramp(sun, [(0, 0x9c6478), (0.3, 0xd98a6e), (0.6, 0xf6b878), (1, 0xffe2a8)]); low = smooth(-12, -36, el); c = c * (1 - 0.30 * low)[..., None]; c = mix(c, lit, k * (1 - 0.45 * low)); al = A
    elif name == 'scraps':
        c = ramp(0.65 * sky + 0.5 * up - 0.10, [(0, 0x3a5488), (0.35, 0x5577b0), (0.7, 0x7b9fd2), (1, 0x9cc0ea)]); lit = ramp(sun, [(0, 0x7ea4d8), (0.5, 0xa4c8f0), (1, 0xd4e8fc)]); c = mix(c, lit, smooth(0.05, 0.55, sun) * 0.9); c = mix(c, flat(0x6f9acc), 0.5 * smooth(5, 20, far)); al = A
    elif name == 'plug':
        c = ramp(0.9 * sky + 0.12, [(0, 0x4c4b78), (0.5, 0x6d6690), (1, 0xa59cc0)]); c = mix(c, flat(0xd8c4d2), smooth(0.2, 0.8, sun) * 0.7); al = A * smooth(14, 8, el)
    elif name == 'heap':        # cream where the last light still reaches it, rose where it turns away, and the blue of the evening in its shade and toward its foot
        c = ramp(0.75 * sky + 0.45 * up - 0.10, [(0, 0x6069a4), (0.35, 0x767ab2), (0.7, 0x9088ba), (1, 0xb09ac2)]); k = smooth(0.30, 0.72, sun + 0.50 * (fbm(az / 6 + 3, el / 5, 8, 4) - 0.5)) * smooth(-17, -2, el); lit = ramp(sun, [(0, 0xa98aae), (0.35, 0xc9a3b2), (0.65, 0xe0c0b4), (1, 0xf4e2cb)]); lit = mix(lit, flat(0xcf9fb6), 0.55 * smooth(0.45, 0.65, fbm(az / 9 + 7, el / 6, 18, 4))); c = mix(c, lit, k); c = mix(c, flat(0x6d8cc8), 0.6 * smooth(-6, -18, el)); al = A
    elif name == 'under':
        c = ramp(0.5 * up + 1.5 * sky - 0.62 + 0.5 * (fbm(az / 11, el ** 0.5 * 5.5, 5) - 0.5), [(0, 0x2c3058), (0.4, 0x434776), (0.7, 0x62669e), (1, 0x9a8fc0)]); d = smooth(6, 30, far); k = smooth(0.03, 0.42, sun); lit = ramp(d, [(0, 0x7a74a8), (0.45, 0xb49cc6), (1, 0xffdccb)]); c = mix(c, lit, k * (0.5 + 0.5 * d)); c = mix(c, flat(0xffe2d0), 0.9 * smooth(16, 40, far)); c = crisp(c, max(3, W // 60), 0.5); al = A * smooth(4.0, 7.0, el)
    else:
        g = ground(H, W, az0, az1, e0, e1); c = ramp(0.6 * sky + 0.55 * up - 0.10, [(0, 0x2c3a80), (0.3, 0x4460ae), (0.65, 0x6a8ed6), (1, 0x8ab4f0)]); lit = ramp(sun, [(0, 0x7ea8ea), (0.5, 0xa0caf8), (1, 0xd8ecff)]); deep = smooth(-24, -50, el); c = mix(c, c * RGB(0x8f92c4) * 0.95, deep); c = mix(c, lit, smooth(0.05 + 0.25 * deep, 0.5 + 0.35 * deep, sun) * 0.9); c = mix(c, flat(0x86b2ea), 0.65 * smooth(5, 34, far)); c = g + (c - g) * A[..., None]; al = np.maximum(A, smooth(0.2, -0.6, el))
    return c, al
def wisps(W):          # thin high cloud, white, only how much of it: above, small fleecy scraps in rows; below, two long feathers drawn out across the sky
    H = W // 8; x, y = np.meshgrid(np.arange(W) / H, np.arange(H) / H); w = fbm(x * 1.1, y * 2.2, 71, 4) - 0.5; a = smooth(0.52, 0.74, fbm(x * 5 + 2 * w, y * 15 + 3 * w, 72, 5)) * smooth(0.46, 0.62, fbm(x * 1.4, y * 3.2, 73, 3)) * smooth(0, 0.12, y) * smooth(1, 0.88, y)
    b = np.zeros_like(a)
    for (y0, y1, wide, k, s0) in ((0.78, 0.18, 0.050, 1.0, 81), (0.92, 0.55, 0.030, 0.6, 91), (0.30, 0.10, 0.020, 0.35, 95)): mid = y0 + (y1 - y0) * (x / 8) ** 0.75 + 0.035 * np.sin(x * 1.3 + s0) + 0.03 * (fbm(x * 1.6, x * 0, s0, 4) - 0.5); d = (y - mid) / wide; thick = 0.35 + 1.3 * soft2(x * 1.2, x * 0, s0 + 3); b = np.maximum(b, k * np.exp(-(d / thick) ** 2) * smooth(0.30, 0.66, fbm(x * 3 - y * 4, d * 0.9 + x * 2, s0 + 5, 5)))
    b *= smooth(0, 0.8, x) * smooth(8, 7, x); m = np.concatenate([a, b]); return np.ones(m.shape + (3,), np.float32), m
# all of them on two sheets, 2048 wide: plates.py pack DIR OUTDIR. Where each lies stands in ch1/level/p_fall.js
PAGES = {'fall-a': [('day', 0, 0, 2048, 844), ('brow', 0, 844, 2048, 1004), ('under', 0, 1848, 2048, 963), ('night', 0, 2811, 2048, 1166)], 'fall-b': [('lake', 0, 0, 2048, 1229), ('scraps', 0, 1229, 2048, 1229), ('heap', 0, 2458, 1024, 1024), ('wisps', 0, 3482, 2048, 512)]}
def pack(src, out):
    for page, L in PAGES.items():
        im = Image.new('RGBA', (2048, max(y + h for _, x, y, w, h in L)))
        for n, x, y, w, h in L: im.paste(Image.open(f'{src}/{n}.png').convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'), (x, y))
        im.save(f'{out}/{page}.webp', quality=86, method=4, exact=False); print(page, im.size)
if __name__ == '__main__':
    if sys.argv[1] == 'pack': pack(*sys.argv[2:4]); sys.exit()
    name, W, src, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]; c, al = lake(W) if name == 'lake' else wisps(W) if name == 'wisps' else paint(name, np.fromfile(src, np.float32).reshape(-1, W, 6)); c = c if name == 'wisps' else 0.35 * c + 0.65 * strokes(c.astype(np.float32), max(2, W // 420)) if name != 'heap' else 0.4 * c + 0.6 * strokes(c.astype(np.float32), W // 300)
    im = Image.fromarray((np.clip(np.dstack([c, al]), 0, 1) * 255 + 0.5).astype('uint8'), 'RGBA')
    if '.c.' not in out: im.save(out)
    else: b = Image.new('RGBA', im.size, {'day': (110, 150, 215, 255), 'brow': (223, 199, 186, 255), 'night': (48, 60, 98, 255), 'scraps': (40, 70, 100, 255)}.get(name, (150, 113, 173, 255))); b.alpha_composite(im); b.convert('RGB').save(out)
