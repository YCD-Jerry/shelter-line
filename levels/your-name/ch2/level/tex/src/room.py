# Puts the classroom behind the desk out of focus (../lesson-room.webp): every point of light becomes a disc, as in a lens that looks at something 20 cm away.
#   python3 room.py <the picture taken by shared/rest/src/lesson.cjs --only desk-room> <out.webp> [radius in dots, 12] [width, 1024]
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1:3]
R = float(sys.argv[3]) if len(sys.argv) > 3 else 12.0
W = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
a = np.asarray(Image.open(src).convert('RGB'), dtype=np.uint8)
h, w = a.shape[:2]
lut = ((np.arange(256) / 255.0 + 0.055) / 1.055) ** 2.4
lut[:11] = np.arange(11) / 255.0 / 12.92
v = lut[a].astype(np.float32)
lum = v @ np.array([0.30, 0.55, 0.15], dtype=np.float32)
# what is nearly white was far brighter than white: the sun, its path on the lake, the edge of the sill
v *= (1.0 + 26.0 * np.clip((lum - 0.72) / 0.28, 0, 1) ** 3)[..., None]
# the lens: a disc a little brighter at its rim, its edge soft by one dot
n = int(R) + 2
y, x = np.mgrid[-n:n + 1, -n:n + 1]
d = np.hypot(x, y)
k = np.clip(R + 0.5 - d, 0, 1) * (1 + 0.45 * (d / R) ** 6)
k /= k.sum()
p = 2 * n
H, V = h + 2 * p, w + 2 * p
f = np.fft.rfft2(k, (H, V))
o = np.empty_like(v)
for c in range(3):
    q = np.pad(v[..., c], p, mode='edge')
    b = np.fft.irfft2(np.fft.rfft2(q) * f, (H, V))
    o[..., c] = np.roll(b, (-n, -n), (0, 1))[p:-p, p:-p]
print('brightest', o.max(axis=(0, 1)))
# into 8 bits: straight up to 0.7, then the rest of the way slowly (the shader knows the way back: lesson.js ROOM)
o = np.clip(o, 0, None)
s = np.where(o <= 0.0031308, o * 12.92, 1.055 * np.maximum(o, 1e-6) ** (1 / 2.4) - 0.055)
t = np.where(s < 0.7, s, 0.7 + 0.3 * (1 - np.exp(-(s - 0.7) / 0.6)))
im = Image.fromarray((np.clip(t, 0, 1) * 255 + 0.5).astype(np.uint8))
im = im.resize((W, round(W * h / w)), Image.LANCZOS)
im.save(out, quality=88, method=6)
print(im.size)
