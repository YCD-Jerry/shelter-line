#!/usr/bin/env python3
# Little clouds in rows, high up: the scales of a fish, as they stand in the autumn sky of Japan. One square that tiles.
#   python3 fleece.py OUT.jpg [SEED]        needs numpy and Pillow, about ten seconds
# r  how much cloud: 0 none, 1 the middle of a thick one. Whoever draws them sets a line, and what lies above it is there: with a high line
#    each cloud is a small one, so a field of them can thin out towards its edge (engine/clouds.js, skFleece)
# g  the light of a sun that stands low on the right (+x) and shines on them from below
# b  how thick it is all round, for the grey under them by day
import sys
import numpy as np
from PIL import Image

N, SIZE, ROWS, EACH = 2048, 1024, 24, 21                 # (drawn twice as large as it is kept; rows in a square, clouds in a row)
out, g = sys.argv[1], np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 12)
f = np.fft.fftfreq(N) * N; K = np.hypot(*np.meshgrid(f, f)); cw, ch = N / ROWS, N / EACH


def unit(a): return ((a - a.mean()) / a.std()).astype(np.float32)
def white(): return np.fft.fft2(g.standard_normal((N, N), dtype=np.float32))
def grain(k0, wide=0.5): return unit(np.fft.ifft2(white() * np.exp(-((K - k0) / (wide * k0)) ** 2)).real)      # noise of one size, k0 to a square
def slow(k1, fall): s = white() * np.exp(-(K / k1) ** 2) / np.maximum(K, 1) ** fall; s[0, 0] = 0; return unit(np.fft.ifft2(s).real)
def soft(a, k1): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-(K / k1) ** 2)).real.astype(np.float32)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def pulled(a, dx, dy):
    """the picture pulled about, and still a square that tiles"""
    y, x = np.mgrid[0:N, 0:N].astype(np.float32); x += dx; y += dy; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; i %= N; j %= N; i2, j2 = (i + 1) % N, (j + 1) % N
    return (a[j, i] * (1 - u) + a[j, i2] * u) * (1 - v) + (a[j2, i] * (1 - u) + a[j2, i2] * u) * v


# ---- the clouds: in rows, each a flat heap with smaller lumps round its edge
P, heaps, size = 2.2, np.zeros((N, N), np.float32), slow(3.0, 0.4)
def lump(cx, cy, rx, ry, a, k):
    R = max(rx, ry) * 1.02; x, y = np.arange(int(np.floor(cx - R)), int(np.ceil(cx + R)) + 1), np.arange(int(np.floor(cy - R)), int(np.ceil(cy + R)) + 1)[:, None]; dx, dy, c, s = x - cx, y - cy, np.cos(a), np.sin(a)
    heaps[np.ix_(y[:, 0] % N, x % N)] += (k * np.clip(1 - ((dx * c + dy * s) / rx) ** 2 - ((dy * c - dx * s) / ry) ** 2, 0, 1) ** 0.75) ** P
for i in range(ROWS):
    first = g.random()
    for j in range(EACH):
        if g.random() < 0.05: continue
        cx, cy = (i + 0.5 + 0.6 * (g.random() - 0.5)) * cw, (j + first + 0.6 * (g.random() - 0.5)) * ch; r = cw * (0.50 + 0.07 * size[int(cy) % N, int(cx) % N]) * g.uniform(0.70, 1.20); e = g.uniform(1.0, 1.65); lump(cx, cy, r, r * e, g.normal(0, 0.25), g.uniform(0.80, 1.05))
        for _ in range(9): t = g.random() * 2 * np.pi; q = g.uniform(0.62, 0.98); s = g.uniform(0.26, 0.50) * r; lump(cx + np.cos(t) * r * q, cy + np.sin(t) * r * e * q, s, s, 0, g.uniform(0.35, 0.72))
h = pulled(heaps ** (1 / P), slow(2.4, 0.2) * cw * 0.85, slow(2.4, 0.2) * ch * 0.70)                                  # (the rows bend)
h = pulled(h, grain(ROWS * 1.7) * cw * 0.055, grain(ROWS * 1.7) * cw * 0.055)
# finer and finer towards the edges: fleece
fine = unit(-0.44 * np.abs(grain(ROWS * 3)) + 0.16 * grain(ROWS * 3.6) - 0.26 * np.abs(grain(ROWS * 6)) + 0.12 * grain(ROWS * 8) + 0.14 * grain(ROWS * 14))
h = np.clip((h + 0.10 * fine * (1.2 - 0.85 * step(0.3, 0.95, h))) / 1.22, 0, 1)

# ---- the light: some of it is lost in what lies between, and it falls on the side that is turned to it
there, dx = step(0.26, 0.70, h), 1 / cw; keep, t, T = np.exp(-dx / 0.55), np.zeros(N, np.float32), np.zeros_like(h)
for _ in range(2):                                                                                                      # (twice round, so that it tiles)
    for x in range(N - 1, -1, -1): t = (t + there[:, (x + 1) % N] * dx) * keep; T[:, x] = t
T = np.exp(-2.6 * T); b = soft(h, ROWS * 5); side = np.clip(0.5 - 0.21 * cw * (np.roll(b, -1, 1) - np.roll(b, 1, 1)), 0, 1)
L = np.clip(0.55 * T + 0.60 * side * (0.45 + 0.55 * T) - 0.02, 0, 1); L = 0.80 * L + 0.20 * soft(L, ROWS * 2.2)
a = np.stack([h, L, np.clip(1.25 * soft(there * h, ROWS * 3), 0, 1)], -1)
Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((SIZE, SIZE), Image.BOX).save(out, quality=84, subsampling=0, progressive=True)
