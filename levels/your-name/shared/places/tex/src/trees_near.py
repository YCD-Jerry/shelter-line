# What a painted tree of the hills (trees.py, grove.js) lacks when one comes near it: its picture is 256 points high, and at thirty
# metres it is drawn three times that size. This is one patch of crown, four metres square, that fits onto itself on all sides, of
# the sprays the near trees have (needles.webp, broad.webp): laid over a painted tree it gives its leaves an edge again.
#   python3 trees_near.py out_dir      ->  trees_near.webp, 1024 x 512: on the left the cedar, on the right the broad leaves
#   r  how much lighter or darker the leaf is than the crown round it (128: just as light)
#   g  which spray lies over which, 0..255, every value as often as the next: where a crown ends, the uppermost reach out furthest
import sys, os, numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; N = 512
def sheet(name):
    a, n = (np.asarray(Image.open(os.path.join(HERE, '..', f + '.webp')).convert('RGBA')).astype(np.float32) / 255 for f in (name, name + '_n')); return a, n
# softened by s points, round the edges of the patch
def blur(v, s): f = np.fft.fftfreq(N); return np.fft.ifft2(np.fft.fft2(v) * np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None] ** 2))).real.astype(np.float32)
# one spray cut out of its sheet: how light each of its leaves is, 0..1, and where it is leaf at all
def spray(a, n, x, y, w, light):
    c, m = a[y:y + w, x:x + w], n[y:y + w, x:x + w]; v = light(c, m); k = c[..., 3] > 0.5; v = np.clip((v - v[k].mean()) / (v[k].std() + 1e-6) * 0.17 + 0.5, 0, 1); return Image.fromarray((np.dstack([v * 255, c[..., 3] * 255])).astype(np.uint8), 'LA')
def patch(seed, stamps, count, size, lean, under):
    r = np.random.default_rng(seed); V = np.full((N, N), 0.18, np.float32); H = np.zeros((N, N), np.float32)
    for i in range(count):
        k = i / count; im = stamps[r.integers(len(stamps))]; s = int(size * (0.72 + 0.56 * r.random())); im = im.resize((s, s), Image.LANCZOS).rotate(float(r.normal() * lean), Image.BICUBIC, expand=True)
        if r.random() < 0.5: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        q = np.asarray(im).astype(np.float32) / 255; h, w = q.shape[:2]; x, y = r.integers(N), r.integers(N); X, Y = (np.arange(w) + x) % N, (np.arange(h) + y) % N; at = np.ix_(Y, X); al = q[..., 1]; soft = np.asarray(im.getchannel('A').filter(ImageFilter.GaussianBlur(s * 0.035))).astype(np.float32) / 255
        # the spray's shade on what lies under it, a little lower down
        Yd = (Y + int(s * 0.07)) % N; sh = np.ix_(Yd, X); V[sh] *= 1 - under * soft
        tone = (q[..., 0] - 0.5) + 0.52 + 0.16 * r.normal() * 0.6; V[at] = V[at] * (1 - al) + al * tone; top = al > 0.5; H[at] = np.where(top, k + 0.10 * (q[..., 0] - 0.5), H[at])
    # no large lights and darks: they would show how the patch comes again and again
    V -= blur(V, N * 0.07); V = np.clip(V / V.std() * 0.19 + 0.5, 0, 1); H += r.random(H.shape) * 1e-4; R = np.empty(N * N, np.float32); R[np.argsort(H.ravel())] = np.linspace(0, 1, N * N); H = R.reshape(N, N); return np.dstack([V, H])
a, n = sheet('needles'); C = [spray(a, n, x, 0, 256, lambda c, m: 0.55 * c[..., 0] + 0.45 * c[..., 1] + 0.25 * m[..., 1]) for x in (0, 256, 512, 768)]
b, m = sheet('broad'); B = [spray(b, m, x, y, 512, lambda c, q: 0.7 * c[..., 1] + 0.5 * q[..., 1] - 0.25 * c[..., 0]) for x, y in ((0, 0), (512, 0), (512, 512))]
cedar = patch(3, C[:2] * 3 + C[2:], 420, 150, 34, 0.42); broad = patch(8, B, 460, 118, 50, 0.40)
im = np.zeros((N, 2 * N, 3), np.float32); im[:, :N, :2] = cedar; im[:, N:, :2] = broad; im[..., 2] = 0.5
Image.fromarray((im * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, 'trees_near.webp'), quality=88, method=6)
