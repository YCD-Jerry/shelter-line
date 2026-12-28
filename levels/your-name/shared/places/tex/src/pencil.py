# His pencil drawings (../sketches.webp, ../pinned.webp; places/sketches.js cuts them up): a picture of one of our own places becomes a pencil drawing.
# Fine outlines drawn twice, light hatching along the forms (line integral convolution), paper grain, edges that run out in strokes.
#
#   python3 pencil.py folder out        needs numpy and opencv. folder: town.jpg lake.jpg gate.jpg field.jpg girl.jpg road.jpg steps.jpg street.jpg,
#                                       1280 by 896, taken from the running chapters without line, way, people and sky (one even colour in its stead:
#                                       hide world.sky), and docomo.jpg tower.jpg tocho.jpg cocoon.jpg, 700 by 980, on white
import sys, cv2, numpy as np
def noise(h, w, cell, seed):                       # smooth noise 0..1
    r = np.random.default_rng(seed); g = r.random((int(h / cell) + 3, int(w / cell) + 3)).astype(np.float32); return np.clip(cv2.resize(g, (int((g.shape[1]) * cell), int((g.shape[0]) * cell)), interpolation=cv2.INTER_CUBIC)[:h, :w], 0, 1)
def warp(I, amp, cell, seed):
    h, w = I.shape[:2]; dx = (noise(h, w, cell, seed) - 0.5) * 2 * amp; dy = (noise(h, w, cell, seed + 1) - 0.5) * 2 * amp; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); return cv2.remap(I, X + dx.astype(np.float32), Y + dy.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def lic(N, vx, vy, n=16, step=1.3):
    h, w = N.shape; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); acc = N.copy(); cnt = 1
    for sgn in (1, -1):
        x, y = X.copy(), Y.copy()
        for i in range(n):
            fx = cv2.remap(vx, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); fy = cv2.remap(vy, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); x += sgn * step * fx; y += sgn * step * fy; acc += cv2.remap(N, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); cnt += 1
    return acc / cnt
def field(L, ang, s=6.0, own=0.65):                # along the forms where there are any, else one slant
    g = cv2.GaussianBlur(L, (0, 0), 1.6); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3); a, b, c = [cv2.GaussianBlur(q, (0, 0), s) for q in (gx * gx, gx * gy, gy * gy)]
    th = 0.5 * np.arctan2(2 * b, a - c) + np.pi / 2; coh = np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-6); m = np.clip((np.sqrt(a + c) * 14) * coh, 0, 1) * own
    c2, s2 = np.cos(2 * th), np.sin(2 * th); C, S = np.cos(2 * ang), np.sin(2 * ang); x = m * c2 + (1 - m) * C; y = m * s2 + (1 - m) * S; t = 0.5 * np.arctan2(y, x); return np.cos(t).astype(np.float32), np.sin(t).astype(np.float32)
def strokes(h, w, vx, vy, n, seed, cell=2.0):      # even stripes of noise pulled out along the field, 0..1, evenly spread
    r = np.random.default_rng(seed); N = r.random((int(h / cell) + 1, int(w / cell) + 1)).astype(np.float32); N = cv2.resize(N, (w, h), interpolation=cv2.INTER_LINEAR); q = lic(N, vx, vy, n); m, s = q.mean(), q.std(); return np.clip(0.5 + (q - m) / (s * 3.4), 0, 1)
def lines(L, s, k=1.6, gain=7.0, thr=0.012):       # a line where it is darker than round about: thin, never a filled surface
    a = cv2.GaussianBlur(L, (0, 0), s); b = cv2.GaussianBlur(L, (0, 0), s * k); return np.clip((b - a - thr) * gain, 0, 1).astype(np.float32)
def edges(L, s, gain=2.2, thr=0.05):               # and a line where two surfaces meet
    g = cv2.GaussianBlur(L, (0, 0), s); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3) / 4; gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3) / 4; m = np.sqrt(gx * gx + gy * gy); t = np.arctan2(gy, gx); X, Y = np.meshgrid(np.arange(L.shape[1], dtype=np.float32), np.arange(L.shape[0], dtype=np.float32)); c, sn = np.cos(t).astype(np.float32) * 1.2, np.sin(t).astype(np.float32) * 1.2
    p = cv2.remap(m, X + c, Y + sn, cv2.INTER_LINEAR); q = cv2.remap(m, X - c, Y - sn, cv2.INTER_LINEAR); keep = np.clip((m - np.maximum(p, q)) * 60 + 0.75, 0, 1); return np.clip((m - thr) * gain * 4, 0, 1) * keep
def draw(img, size, sky=None, ang=-0.95, red=None, seed=1, fade=0.16, flat=9, local=0.55, lo=2, hi=88, gamma=0.8, deep=1.0, line=1.0, soft=0.55, paper=(0xef, 0xea, 0xe2), lead=(0x3c, 0x40, 0x4a), open_=1.0, clouds=0.0):
    W, H = size; S = 2; I = cv2.resize(img, (W * S, H * S), interpolation=cv2.INTER_AREA)
    for _ in range(3): I = cv2.bilateralFilter(I, flat, 34, 9)
    lab = cv2.cvtColor(I.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); L = lab[..., 0] / 100; h, w = L.shape
    M = np.zeros((h, w), np.float32) if sky is None else np.clip(cv2.GaussianBlur(cv2.resize(sky.astype(np.float32), (w, h)), (0, 0), 1.4), 0, 1); solid = M < 0.5
    A = np.where(solid, L, 0); nb = cv2.GaussianBlur(A.astype(np.float32), (0, 0), 60); nw = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 60); big = nb / np.maximum(nw, 0.02)
    T = (1 - local) * L + local * (0.55 + (L - big) * 1.3); a, b = np.percentile(T[solid], lo), np.percentile(T[solid], hi); T = np.clip((T - a) / (b - a), 0, 1) ** gamma
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32); cx, cy = np.full((h, w), np.cos(ang), np.float32), np.full((h, w), np.sin(ang), np.float32); run = strokes(h, w, cx, cy, 90, seed + 90, 7.0)
    d = np.minimum(np.minimum(X, w - X) / w, np.minimum(Y, h - Y) / h * 0.8); out_ = np.clip((d + 0.10 * (run - 0.5) + 0.05 * (noise(h, w, 150, seed + 9) - 0.5) - 0.02) / fade, 0, 1); out_ = 1 - open_ * (1 - out_ * out_ * (3 - 2 * out_))
    D = (1 - T) * (1 - M) * out_; tooth = noise(h, w, 2.1, seed + 7) * 0.6 + noise(h, w, 4.3, seed + 8) * 0.4; vx, vy = field(L, ang, 7, 0.7); g = np.zeros((h, w), np.float32)
    # tones: a pale rubbed ground, then hatching one way, across it where it is dark, once more where it is darkest
    g += soft * 0.30 * D ** 1.1
    q = strokes(h, w, vx, vy, 24, seed + 1); g += 0.62 * np.clip((D - 0.10) / 0.9, 0, 1) ** 0.95 * np.clip((q - 0.62 + 0.75 * D) * 2.6, 0, 1)
    ax, ay = field(L, ang + 0.62, 7, 0.35); q = strokes(h, w, ax, ay, 20, seed + 2); g += 0.55 * np.clip((D - 0.42) / 0.58, 0, 1) * np.clip((q - 0.60 + 0.7 * D) * 2.4, 0, 1) * deep
    ax, ay = field(L, ang - 0.75, 7, 0.1); q = strokes(h, w, ax, ay, 16, seed + 3); g += 0.65 * np.clip((D - 0.68) / 0.32, 0, 1) * np.clip((q - 0.5 + 0.6 * D) * 2.0, 0, 1) * deep
    # outlines, each drawn twice and not quite in the same place; the hand presses more here than there
    E = np.maximum(np.maximum(lines(L, 1.5), 0.8 * lines(L, 2.8, gain=6)), 0.75 * edges(L, 1.6)); E = E * np.clip(1 - 0.0 * M, 0, 1); press = 0.40 + 0.80 * noise(h, w, 80, seed + 5); e = np.maximum(0.95 * warp(E, 1.6, 90, seed + 20), 0.5 * warp(E, 4.0, 130, seed + 40)); of = np.clip(out_ * 1.6, 0, 1); g = 1 - (1 - np.clip(g, 0, 1)) * (1 - 0.88 * line * np.clip(e * press, 0, 1) * of)
    if clouds: C = lines(cv2.GaussianBlur(L, (0, 0), 3), 5, gain=9, thr=0.004); g += clouds * 0.35 * C * M * out_
    g = g * (0.66 + 0.68 * np.clip((tooth - 0.30) * 2.1 + g * 0.55, 0, 1))
    pp = np.array(paper[::-1], np.float32) * (0.988 + 0.024 * noise(h, w, 3, seed + 12))[..., None] * (0.985 + 0.02 * noise(h, w, 200, seed + 13))[..., None]; ld = np.array(lead[::-1], np.float32); al = np.clip(1 - np.exp(-1.35 * np.clip(g, 0, 1.3)), 0, 0.86)[..., None]; out = pp * (1 - al) + ld * al
    if red is not None:
        R = np.clip(cv2.GaussianBlur(cv2.resize(red.astype(np.float32), (w, h)), (0, 0), 1.0), 0, 1) * of; q = strokes(h, w, *field(L, -0.6, 6, 0.8), 20, 77); k = np.clip(R * (0.70 + 0.45 * q) * (0.72 + 0.4 * tooth), 0, 1)[..., None]; pen = np.array([0x34, 0x3a, 0xd6], np.float32); sh = (0.62 + 0.38 * np.clip(T * 1.2, 0, 1))[..., None]; out = out * (1 - k) + pen * sh * (1 - 0.45 * al) * k
    return cv2.resize(np.clip(out, 0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA)

# ---------------------------------------------------------------- the two sheets of drawings
def even(img):                                     # the one colour that stands where the sky was: run together from the top edge
    I = cv2.GaussianBlur(img, (0, 0), 1.0); h, w = I.shape[:2]; m = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(6, w, 40): cv2.floodFill(I, m, (x, 3), 0, (2, 2, 2), (2, 2, 2), 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    return m[1:-1, 1:-1] / 255
def white(img): return (cv2.GaussianBlur(img, (0, 0), 1.0).min(axis=2) > 243).astype(np.float32)
def reds(img, sat, hue):                           # the only colour he takes: a gate, a cord
    q = cv2.cvtColor(img, cv2.COLOR_BGR2HSV); r = ((q[..., 0] < hue) | (q[..., 0] > 180 - hue)) & (q[..., 1] > sat) & (q[..., 2] > 60); return cv2.morphologyEx(r.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(np.float32)
if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]; L = lambda n: cv2.imread(f'{src}/{n}.jpg'); fit = lambda q, w, h: cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA); A = np.full((1344, 1280, 3), 230, np.uint8); B = np.full((716, 1024, 3), 230, np.uint8)
    one = lambda n, seed, sky=even, red=None, **o: draw(L(n), (1280, 896), sky=sky(L(n)), red=red and reds(L(n), *red), seed=seed, **{'fade': 0.16, **o})
    for i, q in enumerate([one('lake', 4), one('gate', 5, red=(130, 6)), one('town', 3), one('field', 10), one('girl', 7, sky=white, red=(120, 10), fade=0.05, local=0.3, gamma=0.6), one('road', 8)]): A[i // 2 * 448:i // 2 * 448 + 448, i % 2 * 640:i % 2 * 640 + 640] = fit(q, 640, 448)
    for i, n in enumerate(['docomo', 'tower', 'tocho', 'cocoon']): B[0:358, i * 256:i * 256 + 256] = fit(draw(L(n), (700, 980), sky=white(L(n)), seed=30 + i, fade=0.10, local=0.45, gamma=0.75, hi=80, ang=-1.1), 256, 358)
    for i, q in enumerate([one('steps', 9), one('street', 22, sky=lambda t: np.zeros(t.shape[:2]))]): B[358:716, i * 512:i * 512 + 512] = fit(q, 512, 358)
    cv2.imwrite(f'{out}/sketches.webp', A, [cv2.IMWRITE_WEBP_QUALITY, 74]); cv2.imwrite(f'{out}/pinned.webp', B, [cv2.IMWRITE_WEBP_QUALITY, 76])
