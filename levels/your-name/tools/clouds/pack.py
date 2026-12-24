#!/usr/bin/env python3
# From the planes that clouds.cpp gives to the pictures the level loads:   pack.py heaps|deck RAW W H OUT
# OUT-a.jpg holds how much cloud, light from above, how far away (deck: ice); OUT-b.jpg light from the right (+x), the left (-x), behind (+z).
# Light is only known where there is cloud; round it the picture goes on with what is next to it, or the edges would go dark.
import sys
import numpy as np
from PIL import Image

kind, raw, w, h, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
P = np.fromfile(raw, np.uint8).reshape(7, h, w).astype(np.float32) / 255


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
        up = (up + np.roll(up, 1, 2) + np.roll(up, -1, 2)) / 3; k = np.clip(c * 1.02, 0, 1); own = f / np.maximum(c, 1e-6); g = own * k + up * (1 - k)
    return g


if kind == 'heaps':
    a = P[0]; L = spread(np.stack([np.where(a > 0.004, p / np.maximum(a, 0.004), 0).clip(0, 1) for p in P[1:]]), np.where(a > 0.02, a, 0), False)
    A, B = np.stack([a, L[0], L[5]], -1), np.stack([L[1], L[2], L[3]], -1)
else:
    a = P[0]; L = spread(P[1:6], np.where(a > 0.02, a, 0), True); A, B = np.stack([a, L[0], P[6]], -1), np.stack([L[1], L[2], L[3]], -1)
for n, x in (('a', A), ('b', B)):
    Image.fromarray((x.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}-{n}.jpg', quality=92, subsampling=0)
