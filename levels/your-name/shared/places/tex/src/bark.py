# The bark of a cedar (long strips that lie over one another and peel), of a pine (plates like a tortoise's shell) and of a maple (smooth, streaked, with lichen), of a cedar some hundreds of years old, and of an old cherry (rough bars across it), all without a seam.
#   python3 bark.py [out folder]   ->  bark_sugi.webp, bark_sugi_n.webp (1 m round, 3 m up), bark_matsu.webp, bark_matsu_n.webp (0.8 m each way), bark_maple.webp, bark_maple_n.webp, bark_sakura.webp, bark_sakura_n.webp (0.8 m round, 1.6 m up); [only this one]
import sys, os, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(r, W, H, nx, ny):            # smooth noise 0..1 that closes on itself, nx by ny waves
    g = r.random((ny, nx)).astype(np.float32); x = np.arange(W) * nx / W; y = np.arange(H) * ny / H; i, j = x.astype(int), y.astype(int); f, h = x - i, y - j; f, h = f * f * (3 - 2 * f), (h * h * (3 - 2 * h))[:, None]
    a = lambda p, q: g[np.ix_((j + q) % ny, (i + p) % nx)]; return (a(0, 0) * (1 - f) + a(1, 0) * f) * (1 - h) + (a(0, 1) * (1 - f) + a(1, 1) * f) * h
def cells(r, W, H, nx, ny, long, wx, wy, jit=0.9):
    # the nearest and the next of a loose lattice of points, in a space pulled `long` times upwards: whose piece is it, how far is its edge
    P = np.stack(np.meshgrid(np.arange(nx), np.arange(ny)), -1).reshape(-1, 2).astype(np.float32); P[:, 0] += 0.5 * (P[:, 1] % 2); P = (P + 0.5 + (r.random(P.shape) - 0.5) * jit) * [W / nx, H / ny]; X = np.arange(W)[None, :] + wx; Y = np.arange(H)[:, None] + wy
    d1 = np.full((H, W), 1e9, np.float32); d2 = d1.copy(); who = np.zeros((H, W), np.int32)
    for k, (px, py) in enumerate(P): dx = (X - px + W / 2) % W - W / 2; dy = ((Y - py + H / 2) % H - H / 2) / long; d = np.hypot(dx, dy).astype(np.float32); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); who = np.where(n, k, who); d1 = np.where(n, d, d1)
    return who, d2 - d1, r.random(len(P)).astype(np.float32)
def shade(h, sx, sy):                  # a height in metres -> the way it faces; and how deep a dot lies among its neighbours
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * sx); dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / (2 * sy); n = np.stack([-dx, -dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def blur(a, k):
    for ax, q in ((0, k), (1, k)): c = np.cumsum(np.concatenate([np.take(a, range(-q, 0), ax), a, np.take(a, range(0, q + 1), ax)], ax), ax); n = a.shape[ax]; a = (np.take(c, range(2 * q + 1, n + 2 * q + 1), ax) - np.take(c, range(0, n), ax)) / (2 * q + 1)
    return a
def save(name, c, n): Image.fromarray((np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=86, method=6); Image.fromarray(((n * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}_n.webp', quality=88, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp'), os.path.getsize(f'{OUT}/{name}_n.webp'))
C = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255

def sugi():
    W, H = 512, 1024; r = np.random.default_rng(5); sway = 13 * (noise(r, W, H, 3, 5) - 0.5) + 5 * (noise(r, W, H, 7, 13) - 0.5); wy = 60 * (noise(r, W, H, 9, 4) - 0.5)
    # broad strips, narrow ones over them, and the threads they are made of
    a, ea, ra = cells(r, W, H, 13, 5, 11, sway, wy); b, eb, rb = cells(r, W, H, 30, 9, 15, sway * 1.25 + 3, wy * 0.6); t = noise(r, W, H, 150, 22) * 0.55 + noise(r, W, H, 256, 40) * 0.45; t2 = noise(r, W, H, 80, 8)
    ka, kb = sm(0, 7.5, ea), sm(0, 3.6, eb); h = 0.0125 * (0.30 + 0.70 * ra[a]) * ka + 0.0050 * (0.25 + 0.75 * rb[b]) * kb + 0.0016 * t + 0.0016 * t2
    n = shade(h, 1.0 / W, 3.0 / H); low = np.clip((h - blur(h, 7)) / 0.0042, -1, 1); deep = np.clip(1 + 0.75 * np.minimum(low, 0) - 0.30 * (1 - ka) , 0.16, 1)
    red, tan, grey, pale = C('7c513c'), C('93705a'), C('8f8076'), C('b8a694'); k = (0.60 * ra[a] + 0.40 * rb[b])[..., None]; c = red * (1 - k) + tan * k; g = (sm(0.50, 0.80, noise(r, W, H, 5, 3) * 0.45 + 0.55 * rb[b]))[..., None]; c = c * (1 - 0.75 * g) + grey * 0.75 * g
    c = c + (pale - c) * (0.55 * sm(0.25, 0.95, low) * kb)[..., None]; c *= (0.80 + 0.34 * t)[..., None]; m = (0.35 * sm(0.60, 0.78, noise(r, W, H, 4, 6) * 0.6 + 0.4 * t2))[..., None]; c = c * (1 - m) + C('7f8a6c') * m * (0.75 + 0.4 * t[..., None]); c = C('2a1c18') + (c - C('2a1c18')) * deep[..., None]
    save('bark_sugi', c, n); return c, n
def matsu():
    # thick plates, longer than wide, that break up toward their edges into thinner scales; the furrows between them wide here and closed there
    W, H = 512, 512; r = np.random.default_rng(8); f = noise(r, W, H, 64, 90) * 0.5 + noise(r, W, H, 128, 170) * 0.5; o, o2, big = noise(r, W, H, 30, 34), noise(r, W, H, 60, 66), noise(r, W, H, 4, 3)
    wx = 40 * (noise(r, W, H, 5, 4) - 0.5) + 16 * (noise(r, W, H, 14, 9) - 0.5) + 9 * (o - 0.5) + 4 * (o2 - 0.5); wy = 46 * (noise(r, W, H, 5, 5) - 0.5) + 18 * (noise(r, W, H, 13, 12) - 0.5) + 12 * (o2 - 0.5)
    a, ea, ra = cells(r, W, H, 9, 4, 2.3, wx, wy, 1.0); b, eb, rb = cells(r, W, H, 17, 9, 2.0, wx * 1.2 + 9, wy * 1.1, 1.0); d, ed, rd = cells(r, W, H, 34, 22, 1.6, wx * 1.5 + 5, wy * 1.4, 1.0)
    wide = 3.5 + 17 * big + 9 * (o - 0.5); ka = sm(0.5, wide, ea); kb = sm(0, 4.5, eb); kd = sm(0, 2.6, ed); h = ka * (0.013 + 0.007 * ra[a]) + ka * kb * (0.0065 * rb[b]) + kd * (0.0024 * rd[d]) * (0.3 + 0.7 * ka) + 0.0012 * f
    n = shade(h, 0.8 / W, 0.8 / H); low = np.clip((h - blur(h, 8)) / 0.0058, -1, 1); up = np.clip((h - blur(h, 3)) / 0.0022, -1, 1)
    grey, tan, red, pale, warm = C('6f6663'), C('8b7466'), C('8a4f39'), C('b0a196'), C('a57a62'); k = (0.45 * ra[a] + 0.55 * rb[b])[..., None]; c = grey * (1 - k) + tan * k; q = (0.5 * sm(0.62, 0.95, rd[d]))[..., None]; c = c * (1 - q) + warm * q
    e = (0.75 * (1 - sm(0.15, 0.85, ka)))[..., None]; c = c * (1 - e) + red * e; c = c + (pale - c) * (0.42 * sm(0.15, 0.9, up) * ka)[..., None]; c *= (0.80 + 0.36 * f)[..., None]
    deep = np.clip(0.18 + 0.82 * sm(0, 0.55, ka) + 0.45 * np.minimum(low, 0) + 0.20 * np.minimum(up, 0), 0.12, 1); c = C('211714') + (c - C('211714')) * deep[..., None]; save('bark_matsu', c, n); return c, n
def maple():
    # smooth and grey, with fine pale and dark streaks up its length, thin cracks that open and close again, a few old scars across, green on the wet side, lichen in round patches (0.8 m round, 1.6 m up)
    W, H = 768, 1536; r = np.random.default_rng(3); sway = 22 * (noise(r, W, H, 2, 3) - 0.5) + 9 * (noise(r, W, H, 6, 9) - 0.5) + 4 * (noise(r, W, H, 15, 24) - 0.5); X = (np.arange(W)[None, :] + sway).astype(int) % W; Y = np.arange(H)[:, None]; bend = lambda a: a[Y, X]
    s1, s2, s3 = bend(noise(r, W, H, 22, 5)), bend(noise(r, W, H, 64, 11)), bend(noise(r, W, H, 190, 26)); f = noise(r, W, H, 280, 500) * 0.5 + noise(r, W, H, 130, 230) * 0.5; big = noise(r, W, H, 4, 5) * 0.6 + noise(r, W, H, 9, 12) * 0.4
    # the cracks: where two long narrow pieces of skin meet, but only in some places, and never much wider than a finger nail
    b, eb, rb = cells(r, W, H, 15, 7, 13, sway * 1.1 + 5 * (noise(r, W, H, 40, 60) - 0.5), 70 * (noise(r, W, H, 9, 5) - 0.5)); d, ed, rd = cells(r, W, H, 34, 13, 14, sway * 1.2 + 4 * (noise(r, W, H, 60, 90) - 0.5), 50 * (noise(r, W, H, 15, 8) - 0.5)); some = sm(0.46, 0.66, noise(r, W, H, 6, 5) * 0.6 + noise(r, W, H, 13, 16) * 0.4); some2 = sm(0.44, 0.70, noise(r, W, H, 8, 9))
    crack = (1 - sm(0.4, 0.8 + 3.4 * some, eb)) * some; fine = (1 - sm(0.2, 0.6 + 1.6 * some2, ed)) * some2; crack = np.maximum(crack, 0.55 * fine); crack *= 1 - 0.8 * sm(0.50, 0.85, blur(crack, 5)); lip = np.clip(1 - np.abs(eb - 5.5) / 3.5, 0, 1) * some
    pale = sm(0.52, 0.85, s2 * 0.5 + s3 * 0.5); across = sm(0.80, 0.90, noise(r, W, H, 26, 300)) * sm(0.60, 0.72, noise(r, W, H, 9, 30))
    q0 = 26 * (noise(r, W, H, 14, 28) - 0.5) + 12 * (noise(r, W, H, 50, 100) - 0.5); q1 = 26 * (noise(r, W, H, 14, 28) - 0.5) + 12 * (noise(r, W, H, 50, 100) - 0.5); a, ea, ra = cells(r, W, H, 9, 17, 1.0, q0, q1); q = noise(r, W, H, 36, 72) * 0.5 + noise(r, W, H, 110, 220) * 0.5; lich = sm(2, 26, ea) * (ra[a] > 0.76) * sm(0.36, 0.66, q)
    h = 0.0018 * s1 + 0.0011 * s2 + 0.0006 * f - 0.0042 * crack + 0.0010 * lip + 0.0009 * across + 0.0006 * lich * (0.6 + 0.8 * f); n = shade(h, 0.8 / W, 1.6 / H); low = np.clip((h - blur(h, 9)) / 0.0018, -1, 1)
    grey, warm, light, dark = C('8a8079'), C('97816e'), C('bdb3a8'), C('40332d'); k = big[..., None]; c = grey * (1 - k) + warm * k; c = c + (light - c) * (0.50 * pale + 0.30 * lip)[..., None]; g = (0.42 * sm(0.50, 0.78, noise(r, W, H, 3, 4) * 0.6 + 0.4 * s1) * (0.6 + 0.6 * f))[..., None]; c = c * (1 - g) + C('74794f') * g
    c *= (0.82 + 0.34 * f)[..., None]; c = c + (dark - c) * np.clip(0.80 * crack + 0.32 * np.maximum(-low, 0) + 0.30 * across, 0, 0.86)[..., None]
    L = (C('a4ad98') * (ra[a] < 0.88)[..., None] + C('c6c8ba') * (ra[a] >= 0.88)[..., None]) * (0.80 + 0.38 * f)[..., None]; c = c + (L - c) * (0.40 * lich)[..., None]; save('bark_maple', c, n); return c, n
def pieces(r, W, H, nx, ny, long, wx, wy, jit=0.9):
    # as cells(), and where on its piece a dot lies: -1 its lower end .. 1 its upper end
    P = np.stack(np.meshgrid(np.arange(nx), np.arange(ny)), -1).reshape(-1, 2).astype(np.float32); P[:, 0] += 0.5 * (P[:, 1] % 2); P = (P + 0.5 + (r.random(P.shape) - 0.5) * jit) * [W / nx, H / ny]; X = np.arange(W)[None, :] + wx; Y = np.arange(H)[:, None] + wy
    d1 = np.full((H, W), 1e9, np.float32); d2 = d1.copy(); who = np.zeros((H, W), np.int32); up = np.zeros((H, W), np.float32)
    for k, (px, py) in enumerate(P): dx = (X - px + W / 2) % W - W / 2; dy = (Y - py + H / 2) % H - H / 2; d = np.hypot(dx, dy / long).astype(np.float32); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); who = np.where(n, k, who); up = np.where(n, -dy / (H / ny), up); d1 = np.where(n, d, d1)
    return who, d2 - d1, r.random(len(P)).astype(np.float32), np.clip(up, -1, 1)
def far(e, sx, sy): gy, gx = np.gradient(e); return e / np.maximum(np.hypot(gx / sx, gy / sy), 0.02 / sx)      # (how far a dot is from the edge of its piece, in metres, whichever way the edge runs)
def old():
    # an old cedar's: thick ridges that part and join again up the stem, dark furrows between them, each ridge a pile of long strips whose lower ends have come loose; worn grey outside, red where one fell off (1.6 m round, 3.2 m up)
    W, H = 1024, 1024; r = np.random.default_rng(12); sx, sy = 1.6 / W, 3.2 / H; f = noise(r, W, H, 300, 60) * 0.5 + noise(r, W, H, 500, 90) * 0.5; f2 = noise(r, W, H, 150, 26); big = noise(r, W, H, 4, 3)
    sway = 60 * (noise(r, W, H, 3, 4) - 0.5) + 26 * (noise(r, W, H, 8, 9) - 0.5) + 9 * (noise(r, W, H, 26, 30) - 0.5); wy = 70 * (noise(r, W, H, 11, 4) - 0.5) + 60 * (noise(r, W, H, 60, 8) - 0.5)
    a, ea, ra, ua = pieces(r, W, H, 12, 3, 9.0, sway, wy, 1.0); b, eb, rb, ub = pieces(r, W, H, 34, 6, 9.0, sway * 1.12 + 5, wy * 1.6, 1.0); d, ed, rd, ud = pieces(r, W, H, 84, 13, 10.0, sway * 1.2 + 9, wy * 1.8, 1.0)
    ea, eb, ed = far(ea, sx, sy), far(eb, sx, sy), far(ed, sx, sy); wide = 0.011 + 0.034 * big * big + 0.008 * (noise(r, W, H, 14, 14) - 0.5); ka = sm(0.0008, wide, ea); kb = sm(0, 0.0050, eb); kd = sm(0, 0.0028, ed)
    loose = np.clip(-ub, 0, 1) ** 1.5 * (rb[b] > 0.30); loose2 = np.clip(-ud, 0, 1) ** 1.5 * (rd[d] > 0.45)
    h = 0.024 * ka * (0.70 + 0.30 * ra[a]) + 0.016 * np.sqrt(np.clip(ea / 0.055, 0, 1)) + (0.30 + 0.70 * ka) * (0.0060 * rb[b] * kb + 0.0085 * loose * kb + 0.0030 * rd[d] * kd + 0.0040 * loose2 * kd) + 0.0010 * f + 0.0010 * f2
    n = shade(h * 0.75, sx, sy); lo1, lo2 = np.clip((h - blur(h, 4)) / 0.0046, -1, 1), np.clip((h - blur(h, 20)) / 0.0130, -1, 1); up = np.clip((h - blur(h, 3)) / 0.0022, -1, 1)
    red, brown, tan, grey, pale = C('8a4a30'), C('74503c'), C('97735a'), C('8f8072'), C('c2ac98'); k = (0.30 * ra[a] + 0.45 * rb[b] + 0.25 * rd[d])[..., None]; c = brown * (1 - k) + tan * k; q = sm(0.66, 0.80, 0.5 * rd[d] + 0.5 * rb[b])[..., None]; c = c * (1 - 0.75 * q) + red * 0.75 * q
    w = (sm(0.30, 0.95, ka) * sm(0.38, 0.66, 0.55 * noise(r, W, H, 7, 4) + 0.45 * rb[b]))[..., None]; c = c * (1 - 0.62 * w) + grey * 0.62 * w; e = (0.70 * (1 - sm(0.10, 0.80, ka)))[..., None]; c = c * (1 - e) + C('6e3a26') * e
    c = c + (pale - c) * (0.40 * sm(0.30, 1.0, up) * sm(0.35, 1.0, ka))[..., None]; c *= (0.74 + 0.36 * f + 0.18 * f2)[..., None]; g = (0.26 * sm(0.58, 0.78, noise(r, W, H, 5, 5) * 0.6 + 0.4 * f2) * ka)[..., None]; c = c * (1 - g) + C('7d8664') * g
    deep = np.clip(0.30 + 0.70 * sm(0, 0.70, ka) + 0.42 * np.minimum(lo1, 0) + 0.36 * np.minimum(lo2, 0), 0.10, 1); c = C('24140e') + (c - C('24140e')) * deep[..., None]; save('bark_old', c, n); return c, n
def sakura():
    # an old cherry's: dark and a little glossy, with raised rough bars across it (the cracks it breathes through), in rows that rise and fall round the stem; where it is oldest the skin has burst up and down into rough black plates; pale lichen (0.8 m round, 1.6 m up)
    W, H = 512, 1024; r = np.random.default_rng(6); X, Y = np.arange(W)[None, :], np.arange(H)[:, None]; f = noise(r, W, H, 180, 300) * 0.5 + noise(r, W, H, 256, 512) * 0.5; f2 = noise(r, W, H, 60, 110); big = noise(r, W, H, 3, 4) * 0.62 + noise(r, W, H, 8, 10) * 0.38
    wave = 34 * (noise(r, W, H, 3, 6) - 0.5) + 14 * (noise(r, W, H, 9, 16) - 0.5) + 5 * (noise(r, W, H, 34, 50) - 0.5); bars = np.zeros((H, W), np.float32); who = bars.copy()
    # (bars: each a flat lens, 3 to 14 cm long, one finger high at most)
    for y0 in np.arange(0, H, 15.5):
        x = r.random() * W
        while True:
            l = 12 + 62 * r.random() ** 1.7; t = 2.0 + 3.2 * r.random(); dx = (X - x + W / 2) % W - W / 2; dy = (Y + wave - y0 - 7 * (r.random() - 0.5) + H / 2) % H - H / 2; b = np.clip(1 - (dx / l) ** 2, 0, 1) ** 0.5 * t; k = np.clip(1 - (dy / np.maximum(b, 0.3)) ** 2, 0, 1) * (b > 0.4); bars = np.maximum(bars, k); x += 2 * l + 14 + 90 * r.random()
            if r.random() < 0.34: break
    a, ea, ra = cells(r, W, H, 9, 9, 2.6, 34 * (noise(r, W, H, 9, 14) - 0.5) + 12 * (f2 - 0.5), 60 * (noise(r, W, H, 12, 9) - 0.5)); d, ed, rd = cells(r, W, H, 26, 40, 1.2, 14 * (f2 - 0.5), 12 * (f - 0.5)); aged = sm(0.50, 0.66, big); ka = sm(0.5, 7, ea); kd = sm(0, 3, ed); rough = bars * (0.45 + 0.55 * noise(r, W, H, 200, 330))
    wrink = noise(r, W, H, 14, 260); h = 0.0030 * rough + 0.0007 * wrink + 0.0004 * f + aged * (0.0085 * ka * (0.5 + 0.5 * ra[a]) + 0.0030 * rd[d] * kd) + 0.0016 * noise(r, W, H, 10, 22); n = shade(h, 0.8 / W, 1.6 / H); low = np.clip((h - blur(h, 6)) / 0.0026, -1, 1)
    skin, brown, bar, black = C('5b5150'), C('6b5850'), C('a08d80'), C('1c1514'); k = noise(r, W, H, 5, 8)[..., None]; c = skin * (1 - k) + brown * k; c = c + (C('8f8a8a') - c) * (0.30 * sm(0.55, 0.9, wrink) * (1 - aged))[..., None]; c = c + (bar - c) * (0.86 * rough * (1 - 0.35 * aged))[..., None]; c = c * (1 - 0.42 * aged[..., None]) + C('3e3532') * 0.42 * aged[..., None]
    c *= (0.80 + 0.40 * f)[..., None]; c = black + (c - black) * np.clip(1 + 0.60 * np.minimum(low, 0) - 0.80 * aged * (1 - ka), 0.12, 1)[..., None]
    q, eq, rq = cells(r, W, H, 8, 15, 1.0, 26 * (noise(r, W, H, 14, 28) - 0.5) + 14 * (f2 - 0.5), 26 * (noise(r, W, H, 14, 28) - 0.5)); lich = sm(3, 22, eq) * (rq[q] > 0.80) * sm(0.40, 0.70, f2 * 0.6 + f * 0.4); c = c + (C('a9b09c') * (0.80 + 0.36 * f)[..., None] - c) * (0.46 * lich)[..., None]; save('bark_sakura', c, n); return c, n
if __name__ == '__main__':
    for f in (sugi, matsu, maple, old, sakura):
        if len(sys.argv) < 3 or sys.argv[2] == f.__name__: f()
