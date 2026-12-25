#!/usr/bin/env python3
"""The Milky Way for a clear night far from any town: shared/places/tex/milky.jpg.

    python3 milky.py [out.jpg]          (numpy and Pillow, about five seconds)

The picture lies along the band: left to right 3.4 lengths, up and down 1.168 (lastsky.js: one length is the distance to the
sheet). It holds what one cannot see singly: the glow of the far stars, the clouds they stand in, the dust before them, and the
faintest stars. The ones with a name are drawn by the shader, sharp, at the size of a dot of the screen.
Everything here is made of noise and made up; it is no photograph and no part of the real sky."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

W, H, LONG = 2048, 704, 3.4
D = LONG / W
A, V = np.meshgrid((np.arange(W) + 0.5) * D - LONG / 2, H * D / 2 - (np.arange(H) + 0.5) * D)
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bell = lambda x, s: np.exp(-(x / s) ** 2)


def field(seed, fall, along=1.0, big=1.4, small=0.004):
    """Clouds of noise: every size from big to small, the small ones weaker the larger `fall`; `along`: drawn out along the band."""
    n = np.random.default_rng(seed).standard_normal((1024, W))
    k = np.hypot(np.fft.rfftfreq(W, D)[None] * along, np.fft.fftfreq(1024, D)[:, None])
    k[0, 0] = 1
    f = np.fft.irfft2(np.fft.rfft2(n) * k ** (-fall / 2) * (k > 1 / big) * np.exp(-(k * small) ** 2))[160:160 + H]
    return (f - f.mean()) / f.std()


def bent(f, dx, dy):
    """f, looked up a little beside where one stands: turns even noise into wisps."""
    x, y = np.arange(W)[None] + dx / D, np.arange(H)[:, None] + dy / D
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = x - i, y - j
    g = lambda q, p: f[np.clip(q, 0, H - 1), p % W]
    return (g(j, i) * (1 - u) + g(j, i + 1) * u) * (1 - v) + (g(j + 1, i) * (1 - u) + g(j + 1, i + 1) * u) * v


def soft(f, s):
    k = np.hypot(np.fft.rfftfreq(W)[None], np.fft.fftfreq(H)[:, None])
    return np.fft.irfft2(np.fft.rfft2(f) * np.exp(-2 * (np.pi * k * s) ** 2), s=(H, W))


# where the band runs: not quite straight
mid = 0.035 * np.sin(A * 1.7 + 0.6) + 0.018 * np.sin(A * 4.1 + 2.0)
v = V - mid
heart = bell(A - 0.30, 0.50)                                     # the bright bulge in its middle

# the light of all the stars one cannot see singly: a wide veil, a bright core, and the clouds they gather in
glow = 0.085 * bell(v, 0.46) + 0.36 * bell(v, 0.19) * (0.62 + 0.5 * heart) + 0.62 * heart * bell(v, 0.150)
wx, wy = 0.050 * field(1, 3.4), 0.035 * field(2, 3.4)
heaps = bent(field(3, 3.0, 1.35), wx, wy)
glow = glow * np.exp(0.40 * heaps * (0.45 + 0.55 * bell(v, 0.24)) - 0.08) * np.exp(0.15 * field(4, 2.2, 1.0, 0.12))

# the dust that lies before them: one long rift that splits the band, side lanes that leave it aslant, and fine threads
ridge = lambda seed, fall, along, big, bend, slant, thin: np.clip(1 - np.abs(bent(field(seed, fall, along, big), bend * field(seed + 40, 3.3) + slant * v, bend * field(seed + 60, 3.3))) / thin, 0, 1)
lanes = np.maximum(ridge(5, 3.2, 2.2, 0.8, 0.060, 1.1, 0.60), 0.9 * ridge(6, 3.2, 2.2, 0.7, 0.055, -1.3, 0.50))
threads = ridge(8, 2.7, 1.6, 0.26, 0.030, 0.6, 0.50)
torn = smooth(bent(field(13, 2.7, 1.5, 0.45), 0.035 * field(14, 3.0), 0.030 * field(15, 3.0)), -1.1, 0.9)
rift = bell(v + 0.022 + 0.030 * np.sin(A * 3.1) + 0.012 * field(16, 3.2, 1.5, 0.8), 0.034 + 0.030 * (1 + np.sin(A * 2.3 + 1.2)) / 2)
dust = smooth(0.95 * rift * (0.30 + 0.70 * torn) + 0.62 * lanes * bell(v, 0.155) * (0.45 + 0.55 * torn) + 0.24 * threads * bell(v, 0.19), 0.12, 1.12)
through = np.exp(-3.1 * dust - 0.40 * threads * bell(v, 0.16))

# colours: blue far out, a pale rose towards the heart, amber where the dust lets only red through; a few red clouds of gas
warm = np.clip(0.10 + 0.85 * heart * bell(v, 0.26) + 0.28 * dust + 0.10 * field(12, 3.2), 0, 1)[..., None]
light = (glow * through)[..., None]
C = light * (np.array([0.40, 0.56, 1.00]) * (1 - warm) + np.array([1.16, 0.84, 0.72]) * warm)
C += (glow * (1 - through))[..., None] * np.array([0.050, 0.034, 0.052])
r = np.random.default_rng(5)
for _ in range(11):
    x, y, s = r.uniform(-1.4, 1.4), r.normal(0, 0.055), r.uniform(0.010, 0.030)
    C += (bell(np.hypot(A - x, (v - y) * 1.3), s) * np.exp(0.7 * heaps) * r.uniform(0.10, 0.30))[..., None] * np.array([1.0, 0.26, 0.46]) * (0.35 + 0.65 * through[..., None])

# the faintest stars: the more, the brighter it is there
lum = C.mean(2)
p = 0.004 + 0.115 * np.clip(lum / 0.55, 0, 1.3)
hit = r.random((H, W)) < p
much = np.where(hit, 0.05 * (1 - r.random((H, W))) ** -0.62, 0)
much = np.minimum(much, 0.95)
tint = r.random((H, W))[..., None]
C += soft(much, 0.55)[..., None] * 1.9 * (np.array([1.0, 0.82, 0.66]) * tint + np.array([0.70, 0.84, 1.0]) * (1 - tint))

# it fades out towards the edges of the sheet
C *= (smooth(np.abs(V), H * D / 2, H * D / 2 - 0.14) * smooth(np.abs(A), LONG / 2, LONG / 2 - 0.25))[..., None]
out = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'shared/places/tex/milky.jpg'
Image.fromarray((np.clip(C, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)).save(out, quality=80, optimize=True)
print(out, W, H, 'brightest', C.max().round(2))
