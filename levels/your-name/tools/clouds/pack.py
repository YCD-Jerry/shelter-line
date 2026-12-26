#!/usr/bin/env python3
# From the planes that clouds.cpp gives to the pictures the level loads.
#   pack.py heaps W OUT RAW H RAW H RAW H     the strips of heaps, one under the other: the great ones, the middle distance, the rows far off
#   pack.py over W OUT RAW H                  the broken layer over us
#   pack.py ice N OUT RAW N                   one grey picture, OUT.jpg
#   pack.py sea N OUT RAW N                   the sea of cloud: OUT-a.jpg how high it stands, light from above, from +x; OUT-b.jpg light from -x, +z, -z
#   pack.py puffs W OUT RAW H                 heads and scraps by themselves: OUT-a.jpg how much cloud, light from above, from below; OUT-b.jpg light from the right, from the left, from behind
# (heaps, over:) OUT-a.jpg holds how much cloud, light from above, its turn to come; OUT-b.jpg light from the right, from the left, from behind.
# (over: whose turn it is belongs to whole clouds: whole.py)
# Light is only known where there is cloud; round it the picture goes on with what is next to it, or the edges would go dark.
import sys
import numpy as np
from PIL import Image
from whole import turns

kind, w, out, GAP = sys.argv[1], int(sys.argv[2]), sys.argv[3], 8      # (GAP: empty rows between two strips, so that neither shows in the other from far off)
strips = [(np.fromfile(sys.argv[i], np.uint8).reshape(7, int(sys.argv[i + 1]), w).astype(np.float32) / 255) for i in range(4, len(sys.argv), 2)]


def spread(planes, cover, wrap_y):
    """fills what lies outside the cloud from coarser and coarser copies of the picture"""
    c, f, stack = cover, planes * cover, []
    while min(c.shape) > 1:
        stack.append((f, c)); n = [(s + 1) // 2 * 2 for s in c.shape]
        pad = ((0, n[0] - c.shape[0]), (0, n[1] - c.shape[1]))
        c = np.pad(c, pad, 'edge'); f = np.pad(f, ((0, 0),) + pad, 'edge')
        c = c.reshape(n[0] // 2, 2, n[1] // 2, 2).mean((1, 3)); f = f.reshape(-1, n[0] // 2, 2, n[1] // 2, 2).mean((2, 4))
    g = f / np.maximum(c, 1e-6)
    for f, c in reversed(stack):
        up = np.repeat(np.repeat(g, 2, 1), 2, 2)[:, :c.shape[0], :c.shape[1]]
        up = (up + np.roll(up, 1, 2) + np.roll(up, -1, 2)) / 3; up = (up + np.concatenate([up[:, :1], up[:, :-1]], 1) + np.concatenate([up[:, 1:], up[:, -1:]], 1)) / 3; k = np.clip(c * 1.02, 0, 1); own = f / np.maximum(c, 1e-6); g = own * k + up * (1 - k)
    return g


def closed(a, small=160):
    """the same cloud without its smallest holes: a round spot of sky in the middle of a cloud looks punched"""
    a, seen = a.copy(), a >= 0.6
    for j, i in zip(*np.nonzero(~seen)):
        if seen[j, i]: continue
        seen[j, i] = True; hole = [(j, i)]
        for y, x in hole:
            for v, u in ((y, (x + 1) % w), (y, (x - 1) % w), (y + 1, x), (y - 1, x)):
                if 0 <= v < len(a) and not seen[v, u]: seen[v, u] = True; hole.append((v, u))
        if len(hole) < small:
            for y, x in hole: a[max(0, y - 3):y + 4, max(0, x - 3):x + 4] = 1
    return a


def soften(x, n):
    for ax, m in ((0, n), (1, n)):
        x = np.concatenate([np.take(x, range(-m - 1, 0), ax) if ax else np.zeros((m + 1, w), x.dtype), x, np.take(x, range(m), ax) if ax else np.zeros((m, w), x.dtype)], ax).cumsum(ax)
        x = (np.take(x, range(2 * m + 1, x.shape[ax]), ax) - np.take(x, range(x.shape[ax] - 2 * m - 1), ax)) / (2 * m + 1)
    return x


if kind == 'ice':
    Image.fromarray((strips[0][0] * 255 + 0.5).astype(np.uint8)).save(f'{out}.jpg', quality=88); sys.exit()
if kind == 'sea':
    P = (strips[0] * 255 + 0.5).astype(np.uint8)
    for n, c in (('a', (0, 1, 2)), ('b', (3, 4, 5))): Image.fromarray(np.stack([P[i] for i in c], -1)).save(f'{out}-{n}.jpg', quality=90, subsampling=0)
    sys.exit()
if kind == 'puffs':
    P = strips[0]; a = P[0]; L = spread(np.stack([np.where(a > 0.004, p / np.maximum(a, 0.004), 0).clip(0, 1) for p in P[1:6]]), np.where(a > 0.02, a, 0), False)
    for n, X in (('a', (a, L[0], L[4])), ('b', (L[1], L[2], L[3]))): Image.fromarray((np.stack(X, -1).clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}-{n}.jpg', quality=90, subsampling=0)
    sys.exit()
if kind == 'over':          # a scrap that hung under its cloud like a lamp: taken out (left, top, right, bottom)
    for x0, y0, x1, y1 in [(1494, 630, 1562, 692)]: strips[0][:6, y0:y1, x0:x1] *= np.linspace(1, 0, 6)[np.minimum(np.arange(y1 - y0), 5)][None, :, None]
if kind == 'heaps':          # one that comes early must not stand behind one that comes later: it would be seen with a bite out of it. (To move one nearer, make all its measures smaller with the distance: it looks the same)
    LISTS = [[[0] + [float(x) for x in l.split()[1:]] for l in open(f'{f}.txt') if l[:1] not in ('\n', '#')] for f in ('great', 'middle', 'far')]; half = lambda h: np.degrees(np.arctan(0.56 * h[4] / h[2]))
    for H in LISTS[:2]:
        for a, b in [(a, b) for a in H for b in H if a[8] > b[8] and a[2] > b[2]]:
            if abs((a[1] - b[1] + 60) % 120 - 60) < half(a) + half(b): print(f'the heap at {b[1]} degrees (turn {b[8]}) bites into the one at {a[1]} (turn {a[8]})')
A, B, at = [], [], 0
for P in strips:
    a = P[0]; L = spread(np.stack([np.where(a > 0.004, p / np.maximum(a, 0.004), 0).clip(0, 1) for p in P[1:5]]), np.where(a > 0.02, a, 0), False)
    # whose turn it is must be the same all over a cloud, thin edges too, and where two meet the later one keeps the border: nothing of it is to be seen before its turn
    if kind == 'over': turn, crumbs = turns(P, spread); a = closed(np.where(crumbs, 0, a))
    else:
        own = np.unique([h[8] for H in LISTS for h in H]); m = a > 0.35
        t = np.where(m, own[np.abs((P[6] / np.maximum(a, 0.004))[..., None] - own).argmin(-1)], 9); a = closed(a, 80)
        for _ in range(7): t = np.minimum.reduce([t, np.roll(t, 1, 1), np.roll(t, -1, 1), np.vstack([t[1:], t[-1:]]), np.vstack([t[:1], t[:-1]])])
        k = (t < 9).astype(np.float32); turn = spread((soften(np.where(t < 9, t, 0).astype(np.float64), 1) / np.maximum(soften(k.astype(np.float64), 1), 1e-6))[None].astype(np.float32), k, False)[0]
    A.append(np.stack([a, L[0], turn], -1)); B.append(np.stack([L[1], L[2], L[3]], -1)); print('strip', at, at + a.shape[0]); at += a.shape[0]
    if P is not strips[-1]:
        for X in (A, B): e = np.repeat(X[-1][-1:], GAP, 0).copy(); e[..., 0] *= X is B; X.append(e)
        at += GAP
for n, X in (('a', A), ('b', B)):
    x = np.concatenate(X); print(n, x.shape[1], 'x', x.shape[0])
    Image.fromarray((x.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}-{n}.jpg', quality=92, subsampling=0)
