# Her bear, modelled after the film (55 s in her room, 243 s in the Christmas box, 281 s in the pod): a big plain round
# head, fat pillow ears, small button eyes resting on the upper edge of a soft muzzle, a dash of a nose, a small
# crooked frown; a small body in a loose washed-out blue tee; fat arms and legs without paw pads.
# Every part is a stuffed cushion sewn to the next. The tee is rings of cloth round the body with a few soft
# folds. The shade in the creases is baked into the corners' colours, so the game only draws triangles.
#   pip install bpy scipy;  python art/blender/bear.py   ->  game/v3/bear_data.js
import bpy  # (brings mathutils: Blender's ray casting)
import sys, os, base64, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial.transform import Rotation as Rot

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'v3', 'bear_data.js')
FUR, CREAM, TEE, THREAD, SEAM = 'fur', 'cream', 'tee', 'thread', 'seam'
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
G = lambda x, w: np.exp(-(x / w) ** 2)

# ---------------------------------------------------------------- cushions: a closed form, every direction of a ball sent somewhere (y up, z to the front)
def ball(nu, nv, pole='y'):
    P = [[0, 1, 0]]
    for j in range(1, nv):
        b = j / nv * np.pi
        for i in range(nu):
            a = i / nu * 2 * np.pi; P.append([np.sin(b) * np.sin(a), np.cos(b), np.sin(b) * np.cos(a)])
    P.append([0, -1, 0]); F = []; at = lambda j, i: 1 + (j - 1) * nu + i % nu; end = 1 + (nv - 1) * nu
    for i in range(nu):
        F += [[0, at(1, i), at(1, i + 1)], [end, at(nv - 1, i + 1), at(nv - 1, i)]]
        for j in range(1, nv - 1):
            F += [[at(j, i), at(j + 1, i), at(j + 1, i + 1)], [at(j, i), at(j + 1, i + 1), at(j, i + 1)]]
    P, F = np.array(P, float), np.array(F)
    if pole == 'z': P = P[:, [0, 2, 1]] * [1, -1, 1]; P = P * 1.0
    return P, F
def superq(D, p):          # a ball made fuller (p > 2)
    return D / (np.abs(D) ** p).sum(1, keepdims=True) ** (1 / p)
def normals(P, F):
    n = np.zeros_like(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(n, F[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

def lumps(D, seed, k=1.0):       # stuffing is never even: a few broad swellings, different on every part
    g = np.random.default_rng(seed); o = np.zeros(len(D))
    for f, a in ((2.1, 0.55), (3.3, 0.45), (5.2, 0.25)):
        for _ in range(3): w = g.normal(size=3); w *= f / np.linalg.norm(w); o += a * np.sin(D @ w + g.uniform(0, 6.28)) / 3
    return o * k
def gathers(a, seed, n):         # cloth drawn together by a thread: n uneven pleats round the angle a, 0 .. 1 (1 in the crease)
    g = np.random.default_rng(seed); o = np.zeros_like(a)
    for i in range(n):
        d = a - (i + g.uniform(-0.28, 0.28)) / n * 2 * np.pi; d = np.arctan2(np.sin(d), np.cos(d)); o = np.maximum(o, g.uniform(0.55, 1) * G(d, g.uniform(0.5, 0.8) * 1.5 / n))
    return o
HC = np.array([0, 2.60, 0.04])                    # the middle of the head; everything on it is placed from here
HR = np.array([1.12, 0.955, 0.94])
def head_shape(D):
    q = superq(D, 2.12) * HR
    low = sm(0.25, -0.55, D[:, 1])
    q[:, 0] *= 1 + 0.035 * low - 0.05 * sm(0.1, 1, D[:, 1])                     # cheeks a little fuller than the crown
    q[:, 2] *= 1 - 0.05 * sm(0.2, 1, D[:, 1])
    q[:, 1] -= 0.03 * G(D[:, 0], 0.35) * sm(0.6, 1, D[:, 1])                      # a little sunk between the ears
    return q * (1 + 0.012 * lumps(D, 3))[:, None]
MC, MR = np.array([0, -0.40, 0.575]), np.array([0.71, 0.525, 0.475])
def muz_z(x, y, o=0.0):
    u = np.clip(1 - np.abs((x - MC[0]) / MR[0]) ** 2.2 - np.abs((y - MC[1]) / MR[1]) ** 2.2, 0, None)
    return MC[2] + MR[2] * u ** (1 / 2.2) + o

def ear_shape(D, seed):                           # a pillow: full at the rim, dished in front, drawn together where it is sewn on
    q = superq(D, 2.2) * [0.575, 0.585, 0.275]; q[:, :2] *= (1 + 0.035 * lumps(D, seed))[:, None]
    r = np.hypot(D[:, 0], D[:, 1]); front = sm(0.0, 0.5, D[:, 2]); foot = sm(0.25, -0.8, D[:, 1])
    q[:, 2] -= front * 0.09 * (1 - sm(0.1, 0.85, r)); q[:, 0] *= 1 - 0.17 * foot
    a = np.arctan2(D[:, 0], -D[:, 1] + 0.95); c = np.zeros(len(D)); g = np.random.default_rng(seed)           # (the bearing seen from the foot of the ear)
    for a0, w, k in ((-0.62, 0.10, 0.8), (-0.18, 0.085, 1.0), (0.22, 0.09, 0.75), (0.66, 0.11, 0.9)):
        c = np.maximum(c, k * G(a - a0 - g.uniform(-0.07, 0.07), w) * sm(0.10 + g.uniform(-0.1, 0.1), -0.45, D[:, 1]))
    q[:, 2] -= np.sign(D[:, 2]) * 0.075 * c * sm(0, 0.25, np.abs(D[:, 2]))
    return q, c

def limb(D, L, R, p=2.7, bend=None):              # a stuffed tube along y, R(t) thick at t = -1 .. 1
    y = D[:, 1]; s = np.hypot(D[:, 0], D[:, 2]); k = np.clip(1 - np.abs(y) ** p, 0, None) ** (1 / p)
    d = np.divide(D[:, [0, 2]], np.maximum(s, 1e-9)[:, None]); r = R(y) * k * (s > 1e-6)
    q = np.stack([d[:, 0] * r, y * L, d[:, 1] * r], 1)
    if bend is not None: q += bend(y)
    return q

PARTS = []     # { name, group, P, F, col (per corner: name of the cloth), pivot }
def part(name, group, P, F, cloth, occl=True): PARTS.append(dict(name=name, group=group, P=np.asarray(P, float), F=np.asarray(F), cloth=cloth, occl=occl)); return PARTS[-1]

def body_at(D):
    q = superq(D, 2.2) * [0.76, 0.86, 0.68]; q[:, 0] *= 1 + 0.08 * sm(0.3, -0.7, D[:, 1]) - 0.16 * sm(0.0, 1, D[:, 1]); q[:, 2] *= 1 + 0.10 * sm(0.4, -0.5, D[:, 1]) - 0.10 * sm(0, 1, D[:, 1])
    return q + [0, 0.88, 0]
ARM_P = [np.array([s * 0.60, 1.50, 0.02]) for s in (-1, 1)]        # the shoulders: where the arms turn
ARM_L = 0.61
def arm_shape(D, s):         # the weight has gone into the hand; the elbow gives a little
    q = limb(D, ARM_L, lambda t: 0.325 - 0.035 * t, 2.5, lambda t: np.stack([s * 0.05 * (1 - t * t), 0 * t, 0.09 * t * t], 1))
    q *= (1 + 0.035 * lumps(D, 11 + s))[:, None]; c = 0.6 * G(D[:, 1] - 0.02, 0.09) * sm(0.1, 0.9, -s * D[:, 0]); q[:, 0] += s * 0.035 * c; q[:, 2] *= 1.04
    return Rot.from_euler('xz', [-0.30, s * 0.42]).apply(q + [0, -0.48, 0]) + ARM_P[(s + 1) // 2], c
def arm_local(P, s): return Rot.from_euler('xz', [-0.30, s * 0.42]).inv().apply(P - ARM_P[(s + 1) // 2])
def leg_shape(D, s):
    # (its own y runs from the hip, -1, to the foot, +1; the foot is the fatter end, its sole a soft flat)
    t = D[:, 1]; q = limb(D, 0.66, lambda t: 0.375 + 0.085 * sm(-0.6, 0.8, t), 2.75, lambda t: np.stack([0 * t, 0 * t, -0.055 * sm(0.0, 1, t)], 1))
    a = np.arctan2(D[:, 0], D[:, 2]); hip = gathers(a, 21 + s, 7) * sm(0.05, -0.55, t); q[:, [0, 2]] *= (1 - 0.13 * hip)[:, None]          # drawn in at the hip
    q[:, 1] -= 0.035 * sm(0.75, 1.0, t); rim = G(t - 0.80, 0.055) * 0.75; q[:, [0, 2]] *= (1 - 0.022 * rim)[:, None]                        # the sole is a round piece sewn on
    q *= (1 + 0.032 * lumps(D, 31 + s))[:, None]
    q = Rot.from_euler('x', np.pi / 2).apply(q); q = Rot.from_euler('y', s * 0.46).apply(q) + [s * 0.60, 0.425, 0.67]
    low = q[:, 1] < 0.12; y = q[:, 1]; sit = np.where(low, 0.12 - 0.12 * np.tanh((0.12 - y) / 0.12), y); out = sm(0.35, 0.0, y)       # it lies on its own weight: flat below, wider for it
    q[:, 1] = sit; q[:, 0] += s * 0.02 * out; return q, np.maximum(hip, rim)

def stitch(name, group, way, out, w, cloth, lift=0.006):       # one stitch: a narrow strip lying on the cloth, way: places, out: directions
    way, out = np.asarray(way, float), np.asarray(out, float); out = out / np.linalg.norm(out, axis=1, keepdims=True); t = np.gradient(way, axis=0); b = np.cross(out, t); b /= np.linalg.norm(b, axis=1, keepdims=True); m = len(way)
    k = w * (0.35 + 0.65 * np.sin(np.linspace(0.12, np.pi - 0.12, m)))[:, None]; P = np.concatenate([way + b * k, way - b * k]) + np.concatenate([out, out]) * lift; F = []
    for i in range(m - 1): F += [[i, m + i, i + 1], [i + 1, m + i, m + i + 1]]
    q = part(name, group, P, F, cloth, False); q['N'] = np.concatenate([out, out]); return q
def on(shape, D, *a):          # places on a shape and which way is out there, for directions D
    D = np.asarray(D, float); D = D / np.linalg.norm(D, axis=1, keepdims=True); e = 1e-3; P = shape(D, *a)[0]; t = np.cross(D, [0.31, 0.52, 0.79]); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(D, t)
    n = np.cross(shape((D + t * e) / np.linalg.norm(D + t * e, axis=1, keepdims=True), *a)[0] - P, shape((D + u * e) / np.linalg.norm(D + u * e, axis=1, keepdims=True), *a)[0] - P); return P, n * np.sign((n * (P - P.mean(0))).sum(1).sum() or 1)
def tube(pts, r, n=6, closed=False):
    pts = np.asarray(pts); m = len(pts); P, F = [], []
    for i in range(m):
        t = pts[(i + 1) % m if closed else min(i + 1, m - 1)] - pts[i - 1 if closed else max(i - 1, 0)]; t /= np.linalg.norm(t)
        a = np.cross(t, [0, 0, 1.0]); a /= max(np.linalg.norm(a), 1e-6); b = np.cross(t, a); rr = r if closed else r * (0.35 if i in (0, m - 1) else 1)
        for k in range(n): P.append(pts[i] + rr * (np.cos(k / n * 6.28319) * a + np.sin(k / n * 6.28319) * b))
    for i in range(m if closed else m - 1):
        for k in range(n):
            a, b, c, d = i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + k, ((i + 1) % m) * n + (k + 1) % n; F += [[a, b, c], [b, d, c]]
    if not closed:
        for k in range(1, n - 1): F += [[0, k + 1, k], [(m - 1) * n, (m - 1) * n + k, (m - 1) * n + k + 1]]
    return np.array(P), np.array(F)
SEAMWAY, MOUTH = [], []
def build():
    D, F = ball(44, 28); part('head', 'head', head_shape(D) + HC, F, FUR)
    D, F = ball(32, 18); part('muzzle', 'head', superq(D, 2.2) * MR + MC + HC, F, CREAM)
    for s in (-1, 1):
        D, F = ball(40, 20); ear = lambda D, s: (lambda q: (Rot.from_euler('xzy', [0.10, -s * (0.76 + 0.03 * s), s * 0.30]).apply(q[0]) + HC + [s * 0.95, 0.655 - 0.015 * s, -0.06], q[1]))(ear_shape(D, 41 + s)); q, c = ear(D, s)
        part('ear', 'earR' if s > 0 else 'earL', q, F, FUR)['crease'] = c
        D, F = ball(24, 20); q, c = arm_shape(D, s); part('arm', 'armR' if s > 0 else 'armL', q, F, FUR)['crease'] = c
        D, F = ball(36, 26); q, c = leg_shape(D, s); part('leg', 'body', q, F, FUR)['crease'] = c
        for i in range(13):                         # the sole's stitches
            a = (i + np.linspace(-0.27, 0.27, 4)) / 13 * 2 * np.pi; b = np.arccos(0.80); P, N = on(leg_shape, np.stack([np.sin(b) * np.sin(a), np.cos(b) + 0 * a, np.sin(b) * np.cos(a)], 1), s); c0 = np.array([s * 0.95, 0.43, 1.0]); N *= np.sign((N * (P - c0)).sum(1))[:, None]
            if P[:, 1].min() > 0.06: stitch('stitch', 'body', P, N, 0.0100, SEAM, 0.024)
        for a0, y0, y1 in ((-0.50, -0.42, -0.10), (-0.02, -0.40, 0.02), (0.44, -0.42, -0.13)):               # and where the ear is drawn together
            y = np.linspace(y0, y1, 5); x = np.tan(a0) * (0.95 - y); D = np.stack([x, y, np.sqrt(np.clip(1 - x * x - y * y, 0.02, 1))], 1); P, N = on(ear, D, s); N *= np.sign(N[:, 2])[:, None]; stitch('stitch', 'earR' if s > 0 else 'earL', P, N, 0.0110, SEAM, 0.022)
    D, F = ball(28, 18); part('trunk', 'body', body_at(D), F, FUR)
    # the seam round the muzzle: a thin brown thread where it is sewn to the head
    T = bvh(PARTS[0]['P'], PARTS[0]['F']); S = []
    for a in np.linspace(0, 2 * np.pi, 72, endpoint=False):
        lo, hi = 0.3, 1.0
        for _ in range(14):
            m = (lo + hi) / 2; e = np.array([np.cos(a), np.sin(a)]); e = e / (np.abs(e) ** 2.2).sum() ** (1 / 2.2) * MR[:2] * m + MC[:2]; q = np.array([e[0], e[1], muz_z(e[0], e[1])]) + HC
            if signed(T, [q])[0] > 0: lo = m
            else: hi = m
        S.append(q)
    SEAMWAY[:] = S
    # the nose: a soft wedge of stitches, wide and low
    D, F = ball(16, 8); x = D[:, 0] * 0.165; y = -0.105 + D[:, 1] * 0.045 * (1 - 0.35 * D[:, 0] ** 2) + 0.012 * D[:, 0] ** 2
    part('nose', 'head', np.stack([x, y, muz_z(x, y) - 0.002 + D[:, 2] * 0.046], 1) + HC, F, THREAD, False)
    # the frown: two stitches, the right one longer, as in the film
    k = np.linspace(0, 1, 17); L, A, B = np.array([-0.135, -0.575]), np.array([-0.030, -0.385]), np.array([0.205, -0.580])
    way = np.where(k[:, None] < 0.5, L + (A - L) * (k[:, None] * 2) , A + (B - A) * (k[:, None] * 2 - 1))
    way0 = way; way = (np.roll(way, 1, 0) + 2 * way + np.roll(way, -1, 0)) / 4 * ((k > 0) & (k < 1))[:, None] + way * ((k == 0) | (k == 1))[:, None]       # (no hard point)
    way[:, 1] += 0.016 * np.sin(k * 2 * np.pi) ** 2                                         # each stitch bows out a little
    P, F = tube(np.stack([way[:, 0], way[:, 1], muz_z(way[:, 0], way[:, 1], 0.016)], 1) + HC, 0.0190); MOUTH[:] = list(np.stack([way[:, 0], way[:, 1], muz_z(way[:, 0], way[:, 1])], 1) + HC); part('mouth', 'head', P, F, THREAD, False)
    P, F = tube(SEAMWAY, 0.0072, 4, True); part('seam', 'head', P, F, SEAM, False)

# ---------------------------------------------------------------- the tee: rings round the body and the shoulders, a little loose, a few soft folds
def bvh(P, F): return BVHTree.FromPolygons([Vector(p) for p in P], [tuple(int(i) for i in f) for f in F])
def signed(t, Q):          # distance to a closed form, inside negative
    o = np.empty(len(Q))
    for i, q in enumerate(Q):
        p, n, _, d = t.find_nearest(Vector(q)); o[i] = d if (Vector(q) - p).dot(n) > 0 else -d
    return o
def rings(R):              # rows of closed rings -> a cloth
    h, n = R.shape[:2]; F = []
    for j in range(h - 1):
        for i in range(n): a, b, c, d = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n; F += [[a, c, b], [b, c, d]]
    return R.reshape(-1, 3), np.array(F)
# folds: [angle, height, angle's drift per unit down, width, depth, from, to]
FOLDS = [[0.98, 1.40, -0.75, 0.10, 0.030, 1.42, 0.98], [1.22, 1.30, -0.35, 0.11, 0.026, 1.32, 0.80], [-0.95, 1.40, 0.85, 0.10, 0.030, 1.42, 1.00], [-1.25, 1.28, 0.30, 0.11, 0.026, 1.30, 0.80],
         [0.50, 0.95, 0.5, 0.09, 0.016, 0.98, 0.72], [-0.62, 0.92, -0.4, 0.09, 0.016, 0.95, 0.72], [2.2, 1.40, 0.7, 0.13, 0.034, 1.42, 0.85], [-2.25, 1.38, -0.6, 0.13, 0.034, 1.42, 0.9], [2.9, 1.0, 0.3, 0.12, 0.02, 1.1, 0.70]]
def tee():
    from scipy.ndimage import gaussian_filter
    n = 60; Y = np.array([1.79, 1.77, 1.74, 1.70, 1.65, 1.58, 1.50, 1.41, 1.32, 1.23, 1.14, 1.05, 0.97, 0.89, 0.82, 0.765, 0.735, 0.72, 0.70, 0.665]); A = np.arange(n) / n * 2 * np.pi
    D, F = ball(48, 32); B = bvh(body_at(D), F); D, F = ball(24, 18); S = [bvh(superq(D, 2.1) * [0.36, 0.34, 0.345] + ARM_P[(s + 1) // 2] + [s * 0.03, -0.06, 0], F) for s in (-1, 1)]
    W = np.zeros((len(Y), n))
    for j, y in enumerate(Y):
        for i, a in enumerate(A):
            u = np.array([np.sin(a), 0, np.cos(a)]); f = lambda t: (lambda h: 0 if h[0] is None else 3 - h[3])(t.ray_cast(Vector(u * 3 + [0, min(y, 1.72), 0]), Vector(-u)))
            b, c = f(B), max(f(t) for t in S); k = 0.10; W[j, i] = max(b, c) + (0.25 * k * max(0, 1 - abs(b - c) / k) ** 2 if c else 0)
    W = gaussian_filter(W, [0.7, 1.0], mode=['nearest', 'wrap']) + 0.045 + 0.045 * sm(1.3, 0.7, Y)[:, None]; W[:3] *= np.array([0.70, 0.84, 0.94])[:, None]
    for a0, y0, k, w, dp, top, end in FOLDS:
        d = A[None] - a0 - k * (y0 - Y[:, None]); d = np.arctan2(np.sin(d), np.cos(d)); e = sm(top + 0.08, top - 0.08, Y) * sm(end - 0.1, end + 0.12, Y); W += (-G(d, w) + 0.45 * G(np.abs(d) - 1.7 * w, w)) * dp * e[:, None]
    low = sm(1.15, 0.66, Y)[:, None]; W += low * (0.018 * np.sin(A * 5 + 0.9) + 0.012 * np.sin(A * 9 + 2.0)); W[-4] -= 0.012; W[-1] += 0.006
    R = np.stack([np.sin(A) * W, np.repeat(Y[:, None], n, 1) + low * 0.016 * np.sin(A * 3 + 1), np.cos(A) * W], -1)
    Nh = lambda R: np.stack([R[..., 0], 0 * R[..., 0], R[..., 2]], -1)
    for i in range(0, n, 3): j = np.arange(i, i + 3) % n; stitch('stitch', 'body', R[-5][j] * 0.5 + R[-4][j] * 0.5, Nh(R[-5][j]), 0.0075, 'teeseam')      # the hem's stitches
    turn = [R[-1] * [0.97, 1, 0.97] - [0, 0.008, 0], R[-1] * [0.93, 1, 0.93] + [0, 0.03, 0]]; part('tee', 'body', *rings(np.concatenate([R, turn])), TEE)
    for s in (-1, 1):       # the sleeves: out of the shoulder, a little wider at the cuff
        m = 30; T = np.array([0.14, 0.06, -0.02, -0.10, -0.18, -0.25, -0.305, -0.325, -0.34, -0.375]); A2 = np.arange(m) / m * 2 * np.pi; w = 0.352 + 0.052 * sm(-0.02, -0.38, T); w[:2] = [0.27, 0.332]; w[-3] -= 0.010
        w = w[:, None] + 0.010 * np.sin(A2 * 4 + s) * sm(-0.1, -0.35, T)[:, None]; w += -0.022 * G(np.arctan2(np.sin(A2 - 0.5 * s - T[:, None] * 2 * s), np.cos(A2 - 0.5 * s - T[:, None] * 2 * s)), 0.22) * sm(0.0, -0.12, T)[:, None]
        R = np.stack([np.sin(A2) * w, np.repeat(T[:, None], m, 1), np.cos(A2) * w], -1); R = np.concatenate([R, [R[-1] * [0.96, 1, 0.96] - [0, 0.008, 0], R[-1] * [0.90, 1, 0.90] + [0, 0.035, 0]]])
        put = lambda P: Rot.from_euler('xz', [-0.30, s * 0.42]).apply(P) + ARM_P[(s + 1) // 2]; turnd = Rot.from_euler('xz', [-0.30, s * 0.42])
        for i in range(0, m, 3): j = np.arange(i, i + 3) % m; w0 = R[6][j]; stitch('stitch', 'armR' if s > 0 else 'armL', put(w0), turnd.apply(w0 * [1, 0, 1]), 0.0075, 'teeseam')
        P, F = rings(R); part('sleeve', 'armR' if s > 0 else 'armL', Rot.from_euler('xz', [-0.30, s * 0.42]).apply(P) + ARM_P[(s + 1) // 2], F, TEE)

# ---------------------------------------------------------------- shade, colours, out
COL = {FUR: [0.600, 0.438, 0.292], CREAM: [0.850, 0.735, 0.600], TEE: [0.425, 0.515, 0.555], THREAD: [0.125, 0.058, 0.050], SEAM: [0.45, 0.31, 0.215], 'teeseam': [0.27, 0.35, 0.40]}      # (linear light)
DIP = {FUR: [0.64, 0.46, 0.38], CREAM: [0.62, 0.42, 0.36], TEE: [0.42, 0.45, 0.58], THREAD: [1, 1, 1], SEAM: [1, 1, 1], 'teeseam': [1, 1, 1]}                            # what the creases go to
def bake(P, N, tree, rays=64, far=0.9):
    k = np.arange(rays) + 0.5; ph = np.arccos(np.sqrt(1 - k / rays)); th = np.pi * (1 + 5 ** 0.5) * k; H = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1); o = np.empty(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        n = n if n @ n > 0.5 else np.array([0, 1.0, 0]); t = np.cross(n, [0, 1, 0] if abs(n[1]) < 0.9 else [1, 0, 0]); t /= np.linalg.norm(t); b = np.cross(n, t); W = H @ np.stack([t, b, n]); s = 0; q = Vector(p + n * 0.012)
        for w in W:
            h = tree.ray_cast(q, Vector(w), far); s += 1 if h[0] is None else (h[3] / far) ** 0.7
        o[i] = s / rays
    return o
def pile(q, trunk):           # how long the plush stands at each corner, 0 .. 1: short where something is sewn on, none under the shirt
    P, n = q['P'], q['name']; near = lambda pts, a, b, k: k + (1 - k) * sm(a, b, np.min(np.linalg.norm(P[:, None] - np.asarray(pts)[None], axis=2), axis=1))
    if n not in ('head', 'muzzle', 'ear', 'arm', 'leg', 'trunk'): return np.zeros(len(P))
    l = (0.55 if n == 'muzzle' else 1.0) * (1 - 0.65 * q.get('crease', np.zeros(len(P))))
    if n in ('head', 'muzzle'):
        eyes = [np.array(e[:3]) + HC for e in EYES]; l = l * near(SEAMWAY, 0.02, 0.17, 0.32) * near(eyes, 0.12, 0.27, 0.30)
    if n == 'muzzle': x = np.linspace(-0.15, 0.15, 9); l = l * near(MOUTH, 0.03, 0.14, 0.3) * near(np.stack([x, 0 * x - 0.105, muz_z(x, 0 * x - 0.105)], 1) + HC, 0.06, 0.18, 0.3)
    if n == 'arm': l = l * sm(-0.35, -0.48, arm_local(P, 1 if q['group'] == 'armR' else -1)[:, 1])
    if n == 'trunk': l = l * sm(0.66, 0.54, P[:, 1])
    if n == 'leg': l = l * np.maximum(sm(0.02, 0.12, signed(trunk, P)), sm(0.62, 0.50, P[:, 1]))
    return l
EYES = []
def main():
    build(); tee()
    allP = np.concatenate([q['P'] for q in PARTS if q['occl']]); off = 0; allF = []
    for q in PARTS:
        if q['occl']: allF.append(q['F'] + off); off += len(q['P'])
    allP = np.concatenate([allP, [[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9]]]); allF.append(np.array([[0, 2, 1], [0, 3, 2]]) + off); tree = bvh(allP, np.concatenate(allF))
    T0 = bvh(PARTS[0]['P'], PARTS[0]['F']); trunk = next(q for q in PARTS if q['name'] == 'trunk'); trunk = bvh(trunk['P'], trunk['F'])
    for s in (-1, 1):                                # the eyes rest on the head just over the muzzle
        x, y = s * EYE[0], EYE[1]; h = T0.ray_cast(Vector((x, HC[1] + y, 4)), Vector((0, 0, -1))); EYES.append([round(v, 4) for v in (h[0] - Vector(HC))] + [round(v, 4) for v in h[1]])
    solid = [(q, bvh(q['P'], q['F'])) for q in PARTS if q['name'] in ('head', 'muzzle', 'ear', 'trunk', 'leg', 'arm')]
    for q in PARTS:
        q['N'] = q['N'] if 'N' in q else normals(q['P'], q['F']); inside = np.zeros(len(q['P']))
        for o, t in solid:
            if o is q or q['name'] in ('nose', 'mouth', 'seam', 'stitch'): continue
            inside = np.minimum(inside, np.where((d := signed(t, q['P'])) < 0, d, 0) if o['group'] == q['group'] else 0)
        ao = bake(q['P'], q['N'], tree) if q['occl'] else np.ones(len(q['P'])); ao = np.where(inside < -0.004, np.maximum(ao, 0.52), ao)
        if q['name'] == 'sleeve': ao = np.maximum(ao, 0.70 * sm(-0.10, 0.0, arm_local(q['P'], 1 if q['group'] == 'armR' else -1)[:, 1]))       # (the top of the sleeve comes out when the arms fly up)
        if q['name'] == 'trunk': inside = np.where(q['P'][:, 1] > 0.95, -1, inside)
        ao = ao * (1 - 0.42 * q.get('crease', 0)); k = sm(0.12, 0.80, ao)[:, None]; c, d = np.array(COL[q['cloth']]), np.array(DIP[q['cloth']]); q['C'] = c * (d + (1 - d) * k); q['L'] = pile(q, trunk)
        q['F'] = q['F'][~(inside[q['F']] < -0.05).all(1)]
    groups = {}
    for q in PARTS:
        name, F = q['group'], q['F']; u, inv = np.unique(F, return_inverse=True); e = groups.setdefault(name, dict(P=[], N=[], C=[], L=[], F=[], n=0)); piv = PIV.get(name, np.zeros(3))
        e['P'].append(q['P'][u] - piv); e['N'].append(q['N'][u]); e['C'].append(q['C'][u]); e['L'].append(q['L'][u]); e['F'].append(inv.reshape(-1, 3) + e['n']); e['n'] += len(u)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); out = {}; tris = 0
    for k, e in groups.items():
        P, N, C, L, F = [np.concatenate(e[c]) for c in 'PNCLF']; H = F[(L[F] > 0.02).any(1)]; tris += len(F); print(k, len(P), len(F))
        out[k] = dict(p=b64(np.round(P * 8000).astype('<i2')), n=b64(np.round(N * 127).astype('i1')), c=b64(np.round(np.sqrt(np.clip(C, 0, 1)) * 255).astype('u1')), i=b64(F.astype('<u2')), l=b64(np.round(L * 255).astype('u1')), h=b64(H.astype('<u2')), at=np.round(PIV.get(k, np.zeros(3)), 4).tolist())
    # the chest: where the label lies on the cloth, a grid of places
    T = bvh(*[next(q for q in PARTS if q['name'] == 'tee')[k] for k in 'PF']); L = []
    for j in range(7):
        for i in range(11):
            x, y = (i / 10 - 0.5) * 0.62 + 0.01, 1.13 - (j / 6 - 0.5) * 0.43; h = T.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1))); L.append([x, y, h[0][2]])
    L = np.array(L).reshape(7, 11, 3)
    for _ in range(3): z = np.pad(L[:, :, 2], 1, 'edge'); L[:, :, 2] = np.maximum(L[:, :, 2], (z[:-2, 1:-1] + z[2:, 1:-1] + z[1:-1, :-2] + z[1:-1, 2:]) / 4)
    L[:, :, 2] += 0.012; out['label'] = dict(p=b64(np.round(L.reshape(-1, 3) * 8000).astype('<i2')), w=11, h=7)
    out['eyes'] = EYES
    with open(OUT, 'w') as f: f.write('// made by art/blender/bear.py: her bear (places in 1/8000, directions in 1/127, square roots of the colours in 1/255)\nexport default ' + json.dumps(out, separators=(',', ':')) + ';\n')
    print('triangles', tris, 'bytes', os.path.getsize(OUT))
EYE = (0.375, 0.092)
PIV = {'head': HC, 'armL': ARM_P[0], 'armR': ARM_P[1], 'earL': HC + [-0.72, 0.52, -0.08], 'earR': HC + [0.72, 0.52, -0.08]}
if __name__ == '__main__': main()
