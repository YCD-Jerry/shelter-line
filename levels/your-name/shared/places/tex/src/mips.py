"""The smaller copies of a sheet of sprays, painted anew instead of averaged: a crown thirty metres off has fewer and larger leaves, each still
whole and with a light of its own, as a painter would set them; averages of a thousand small ones are a smear.
    python mips.py broad 2x2 0:spray 1:spray 2:whorl 3:clump
    python mips.py needles 4x2 0:sprig 1:sprig 2:sprigs 3:sprigs 4:sprig 5:sprig 6:sprigs 7:sprigs
-> ../broad_m.webp ...: from the second copy on, one under the other; on the left what the light has to know, on the right which way it faces"""
import sys, os, numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); name = sys.argv[1]; nx, ny = map(int, sys.argv[2].split('x')); KIND = dict(q.split(':') for q in sys.argv[3:]); SS = 4
C = np.asarray(Image.open(f'{here}/../{name}.webp').convert('RGBA'), np.float32) / 255; H, W = C.shape[:2]; cw, ch = W // nx, H // ny
# leaves: how long one is in dots of its copy (from the second copy, a quarter of the sheet's size, on)
LONG = {128: 17, 64: 12.5, 32: 8.6, 16: 5.4, 8: 4}; SLIM = {'spray': .27, 'whorl': .21, 'clump': .29, 'star': .52, 'stars': .52, 'sprig': .085, 'sprigs': .09}; MANY = ('clump', 'stars', 'sprigs')
def cell(k, L, seed):
    x0, y0 = (k % nx) * cw, (k // nx) * ch; src = C[y0:y0 + ch, x0:x0 + cw]; kind = KIND.get(str(k), 'clump'); D = cw >> L; n = D * SS; r = np.random.default_rng(seed * 77 + k * 7 + L); f = cw / n
    a = src[..., 3]; box = max(1, int(cw * .035)); from scipy.ndimage import uniform_filter; dens = uniform_filter(a, box); leaf = a > .5; hue0 = float(np.median(src[..., 0][leaf])); thin = src[..., 2]
    col = np.zeros((n, n, 4), np.float32); nor = np.zeros((n, n, 3), np.float32); nor[..., 2] = 1; long = LONG[D] * SS * (1.45 if 'sprig' in kind else 1); ys, xs = np.nonzero(dens > (.30 if kind not in MANY else .42)); area = len(xs) / f / f; count = int(area / (long * long * SLIM[kind] * 1.10) * (2.6 if kind in MANY else 1.55)) + 3
    P = []                                                # (spread evenly: each new one as far from the others as it finds a place)
    for i in range(count):
        t = r.integers(0, len(xs), 12); q = np.stack([xs[t], ys[t]], 1) / f; best = 0 if not P else int(np.argmax(np.min(np.linalg.norm(q[:, None] - np.array(P)[None], axis=2), axis=1) * (.6 + .4 * r.random(12)))); P.append(q[best])
    P = np.array(P); mid = np.array([n / 2, n * (.96 if kind in ('spray', 'star', 'sprig') else .52)]); order = r.permutation(len(P)); low = np.linspace(0, 1, len(P))
    Y, X = np.mgrid[0:n, 0:n].astype(np.float32) + .5
    for j, i in enumerate(order):
        p = P[i]; d = p - mid; up = np.array([0., -1.]); d = d / (np.linalg.norm(d) + 1e-6)
        if kind in ('spray', 'star', 'sprig'): d = np.array([np.sign(d[0]) * min(1, abs(p[0] - n / 2) / (n * .2)) * .95, -.62]) 
        else: d = d * .85 + up * .45
        an = np.arctan2(d[1], d[0]) + r.normal(0, .42); d = np.array([np.cos(an), np.sin(an)]); s = np.array([-d[1], d[0]]); l = long * r.uniform(.78, 1.22); o = p - d * l * .5; w = l * SLIM[kind] * r.uniform(.85, 1.15)
        m = int(l * .75) + 2; ya, yb, xa, xb = max(0, int(p[1]) - m), min(n, int(p[1]) + m), max(0, int(p[0]) - m), min(n, int(p[0]) + m)
        if yb <= ya or xb <= xa: continue
        x, y = X[ya:yb, xa:xb] - o[0], Y[ya:yb, xa:xb] - o[1]; u = (x * d[0] + y * d[1]) / l; v = (x * s[0] + y * s[1]) / w; prof = np.sin(np.pi * np.clip(u, 0, 1) ** .82) ** .8; on = (u > 0) & (u < 1) & (np.abs(v) < prof)
        if 'star' in kind: q0, q1 = x * d[0] + y * d[1] - l * .30, x * s[0] + y * s[1]; th0 = np.arctan2(q1, q0); on = (np.hypot(q0, q1) < l * .60 * (.30 + .70 * np.abs(np.cos(th0 * 3.5)) ** 1.5) * (1 - .35 * np.abs(th0) / np.pi)) & (np.abs(th0) < 2.75)
        # what lies under it loses some of its sky, most just beside it
        sh = np.clip(1.35 - np.sqrt(((u - .5) / .62) ** 2 + (v / 1.7) ** 2), 0, 1); col[ya:yb, xa:xb, 1] *= 1 - .55 * sh * col[ya:yb, xa:xb, 3]
        k1 = low[j]; hue = hue0 + r.normal(0, .055) + (.05 if k1 > .7 else -.03); sky = .34 + .66 * k1 ** .8 * r.uniform(.86, 1.0); sky = sky * (1 - .16 * np.clip(-v, 0, 1)); th = 1 - .55 * (1 - k1)
        if 'sprig' in kind: hue = max(.27, .25 + .36 * k1 + r.normal(0, .05))      # (needles: the first number is their tone, dark to light)
        tl = r.uniform(.12, .62); ta = r.uniform(0, 2 * np.pi); N = np.array([np.cos(ta) * tl, np.sin(ta) * tl]) + .22 * np.array([d[0], -d[1]]); vy = np.clip(v / np.maximum(prof, .1), -1, 1); nx_, ny_ = N[0] + .30 * vy * s[0], N[1] - .30 * vy * s[1]
        z = np.sqrt(np.maximum(.05, 1 - nx_ ** 2 - ny_ ** 2)); q = np.stack([nx_, ny_, z], -1); q /= np.linalg.norm(q, axis=-1, keepdims=True)
        T = col[ya:yb, xa:xb]; T[on] = np.stack([np.full(on.sum(), np.clip(hue, .06, .86)), (sky if np.ndim(sky) else np.full(on.shape, sky))[on], np.full(on.sum(), th), np.ones(on.sum())], -1); nor[ya:yb, xa:xb][on] = q[on]
    al = col[..., 3:]; g = lambda v: v.reshape(D, SS, D, SS, -1).mean((1, 3)); A = g(al); out = np.concatenate([g(col[..., :3] * al) / np.maximum(A, 1e-3), A], -1); nn = g(nor * np.where(al > 0, 1, .02)); nn /= np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-4)
    return out, nn                                          # (z: veins, none at this size: written as the middle)
Ls = [L for L in (2, 3, 4, 5) if (cw >> L) >= 8]; big = W >> 2; tall = sum(H >> L for L in Ls); A = np.zeros((tall, big, 4), np.float32); B = np.full((tall, big, 3), .5, np.float32); at = 0
for L in Ls:
    for k in range(nx * ny):
        a, b = cell(k, L, 5); w, h = cw >> L, ch >> L; y, x = at + (k // nx) * h, (k % nx) * w; a[..., :3] = np.where(a[..., 3:] > .02, a[..., :3], .4); A[y:y + h, x:x + w] = a; B[y:y + h, x:x + w, :2] = b[..., :2] * .5 + .5
    at += H >> L
B = np.concatenate([B, np.ones_like(B[..., :1])], -1); Image.fromarray((np.clip(np.concatenate([A, B], 1), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{here}/../{name}_m.webp', quality=90, alpha_quality=95, method=6, exact=True); print(A.shape, os.path.getsize(f'{here}/../{name}_m.webp') // 1024, 'KB')
