#!/usr/bin/env python3
"""Lays the colour on: from the scenes put together in plates.html to the painted pictures of the passage.
  python3 paint.py <folder with pl_NAME.png> <out folder> name ...
Each comes out twice, NAME.webp and NAME_soft.webp (the same, far out of focus), 1024 x 576."""
import sys, numpy as np, cv2
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]; W, H = 1536, 864;      # painted at this size, kept at two thirds of it
rng = np.random.default_rng(5)

def noise(s, seed):                                   # soft noise, s pixels a grain
    r = np.random.default_rng(seed); g = r.random((H // s + 3, W // s + 3)).astype(np.float32); return cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)

def strokes(a, r):                                    # Kuwahara: every point takes the calmest of the four fields round it, so colour lies in flat dabs with clean edges
    a = a.astype(np.float32); k = r + 1; m = cv2.boxFilter(a, -1, (k, k), borderType=cv2.BORDER_REFLECT); v = cv2.boxFilter(a * a, -1, (k, k), borderType=cv2.BORDER_REFLECT) - m * m; v = v.sum(2); best = None; h = r // 2
    for dx, dy in ((-h, -h), (h, -h), (-h, h), (h, h)):
        M = np.float32([[1, 0, dx], [0, 1, dy]]); mm = cv2.warpAffine(m, M, (W, H), borderMode=cv2.BORDER_REFLECT); vv = cv2.warpAffine(v, M, (W, H), borderMode=cv2.BORDER_REFLECT)
        if best is None: best, bv = mm, vv
        else: k_ = vv < bv; best = np.where(k_[..., None], mm, best); bv = np.where(k_, vv, bv)
    return best

for i, n in enumerate(names):
    a = cv2.imread(f'{src}/pl_{n}.png')[..., :3]; a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    # the edge of every dab wanders a little: no straight line in it was ruled
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); w = 3.2; a = cv2.remap(a, x + w * (noise(26, i) - .5) + 1.6 * (noise(7, i + 40) - .5), y + w * (noise(26, i + 9) - .5) + 1.6 * (noise(7, i + 50) - .5), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    edge = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY); p = strokes(strokes(a, 7), 4)
    # colour: shadows to violet, lights to cream, all of it paler than life; big washes of rose and blue run through it
    L = p.mean(2, keepdims=True); p = p * .90 + .10 * L; dark, lite = np.float32([.52, .33, .40]), np.float32([.93, .97, 1.0]); p = p * (1 - .42 * (1 - L)) + dark * .42 * (1 - L); p = p * (1 - .16 * L) + lite * .16 * L
    wash = noise(190, i + 3)[..., None]; p *= 1 + (wash - .5) * np.float32([.16, -.02, -.10]); p = p ** .92
    # coloured pencil: hatching that follows the shadows, and a broken violet line where things meet
    t = (x * .82 + y * .57 + 5 * noise(30, i + 7)); hatch = (np.sin(t * 1.55) * .5 + .5) * noise(3, i + 11); sh = np.clip(1.15 - 1.7 * p.mean(2), 0, 1); p *= 1 - (.16 * sh * hatch)[..., None]
    g = cv2.GaussianBlur(edge, (0, 0), 1.0); e = np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)); e = np.clip((e - .10) * 2.2, 0, 1) * np.clip(noise(22, i + 21) * 1.7 - .3, 0, 1); p = p * (1 - .55 * e[..., None]) + np.float32([.42, .22, .30]) * .55 * e[..., None]
    # light runs over its edges; the tooth of the paper
    b = cv2.GaussianBlur(np.clip(p - .74, 0, 1), (0, 0), 22); p = 1 - (1 - np.clip(p, 0, 1)) * (1 - 1.5 * b); tooth = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), .8); p *= 1 + (.26 * (tooth - .5))[..., None]
    v = np.hypot((x / W - .5) * 1.1, y / H - .5)[..., None]; pale = np.clip((v - .43) * 2.4, 0, 1) * .55; p = p * (1 - pale) + np.float32([.96, .92, .94]) * pale
    p = np.clip(p * 255, 0, 255).astype(np.uint8); cv2.imwrite(f'{out}/{n}.webp', cv2.resize(p, (1024, 576), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84]); s = cv2.GaussianBlur(p, (0, 0), 22); cv2.imwrite(f'{out}/{n}_soft.webp', cv2.resize(s, (256, 144)), [cv2.IMWRITE_WEBP_QUALITY, 80])
