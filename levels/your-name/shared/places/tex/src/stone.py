"""Weathered field stone that closes on itself both ways, 1.7 m: grey with rust, pale lichen and dark pits; and how it lies toward the light.   python stone.py -> ../stone.webp ../stone_n.webp"""
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
N = 512; r = np.random.default_rng(4); here = os.path.dirname(os.path.abspath(__file__)); fx = np.fft.fftfreq(N)[:, None]; fy = np.fft.fftfreq(N)[None]; f = np.sqrt(fx ** 2 + fy ** 2) * N
def noise(lo, hi, p=1.0):              # periodic, from lo to hi waves across
    a = np.fft.fft2(r.standard_normal((N, N))) * np.where((f >= lo) & (f <= hi), np.maximum(f, 1) ** -p, 0); v = np.real(np.fft.ifft2(a)); return (v - v.mean()) / v.std()
def cells(n):                          # nearest and second nearest of n points, round the corner
    P = r.random((n, 2)) * N; y, x = np.mgrid[0:N, 0:N]; d = np.stack([np.hypot((x - a + N / 2) % N - N / 2, (y - b + N / 2) % N - N / 2) for a, b in P]); d.partition(1, 0); return d[0], d[1]
big, mid, fine = noise(1, 7, 1.2), noise(6, 40, 1.1), noise(40, 200, .7); a, b = cells(26); crack = np.clip(1 - (b - a) / (3.0 + 2 * noise(3, 9)), 0, 1) * (noise(2, 6) > .55)
pit = np.clip(noise(30, 90, .4) - 1.35, 0, 1.4); facet = gaussian_filter(np.minimum(b - a, 40) / 40, 3, mode='wrap')
h = big * 2.2 + mid * 1.25 + fine * .30 + facet * 2.6 - pit * 1.4 - gaussian_filter(crack, .8, mode='wrap') * 3.2
v = .80 + .05 * big + .055 * mid + .035 * fine - .20 * pit - .34 * gaussian_filter(crack, .7, mode='wrap') + .05 * (facet - .5); C = np.stack([v * 1.0, v * .985, v * .955], -1)
rust = np.clip(noise(2, 12, 1.2) - .7, 0, 1)[..., None] * .7; C = C * (1 - rust) + C * np.array([1.08, .90, .70]) * rust
sp = np.clip((noise(9, 26, .8) + .8 * noise(2, 5, 1) - 1.55) * 3, 0, 1) * np.clip(.65 + .35 * noise(60, 150, .3), 0, 1); C = C * (1 - .62 * sp[..., None]) + np.array([.90, .92, .80]) * .62 * sp[..., None]; h = h + sp * .5
low = np.clip((noise(5, 18, 1) - 1.0) * 1.6, 0, 1)[..., None]; C = C * (1 - .5 * low) + C * np.array([.62, .74, .48]) * .5 * low
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5; n = np.stack([-gx * .95, gy * .95, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
Image.fromarray((np.clip(C, 0, 1) * 255).astype(np.uint8)).save(here + '/../stone.webp', quality=82, method=6); Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(here + '/../stone_n.webp', quality=84, method=6); print([os.path.getsize(f'{here}/../{q}.webp') // 1024 for q in ('stone', 'stone_n')])
