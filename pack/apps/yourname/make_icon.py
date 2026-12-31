#!/usr/bin/env python3
"""The icon of 《你的名字》 (the same picture as the website's icon-512.png) in every size the two apps need: needs Pillow, a few seconds."""
import os
from PIL import Image, ImageDraw
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon')
SKY = [(0, (22, 30, 92)), (.5, (88, 80, 170)), (.78, (232, 146, 168)), (1, (255, 200, 142))]
S = 4


def picture(n, k=1.0, mono=False):
    """n: size; k: how large the drawing stands in it (Android cuts its own shape out, so there it is smaller and the line goes on to the edge)."""
    N = n * S; im = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(im)
    if not mono:
        for y in range(N):
            t = y / (N - 1); i = max(j for j in range(len(SKY) - 1) if SKY[j][0] <= t); (a, p), (b, q) = SKY[i], SKY[i + 1]; f = (t - a) / (b - a)
            d.line([(0, y), (N, y)], fill=tuple(round(u + (v - u) * f) for u, v in zip(p, q)) + (255,))
    at = lambda x, y: ((256 + (x - 256) * k) * N / 512, (256 + (y - 256) * k) * N / 512)
    white = (255, 255, 255, 255); red, blue = ((white, white) if mono else ((232, 42, 44, 255), (46, 144, 255, 255)))
    # the comet: a wedge that fades towards its end
    tail = Image.new('RGBA', (N, N)); t = ImageDraw.Draw(tail); n_ = 160
    for i in range(n_):
        f, g = i / n_, (i + 1) / n_; w = lambda u: 20 * (1 - u); A, B = (199, 217), (440, 54); L = 291; nx, ny = 163 / L, 241 / L
        c = lambda u, s: at(A[0] + (B[0] - A[0]) * u + s * nx * w(u), A[1] + (B[1] - A[1]) * u + s * ny * w(u))
        t.polygon([c(f, 1), c(g, 1), c(g, -1), c(f, -1)], fill=(255, 255, 255, round(235 * (1 - f))))
    im = Image.alpha_composite(im, tail); d = ImageDraw.Draw(im)
    d.ellipse([*at(178, 196), *at(220, 238)], fill=white)
    end = 512 if k == 1 else 1200
    for box in [(38, 402, 82, end), (38, 402, 218, 446), (174, 314, 218, 446), (174, 314, 332, 358)]:
        d.rectangle([*at(*box[:2]), *at(*box[2:])], fill=red)
    d.rectangle([*at(332, 314), *at(452, 358)], fill=blue)
    return im.resize((n, n), Image.LANCZOS)


def cut(im, r):
    n = im.width; m = Image.new('L', (n * S, n * S)); ImageDraw.Draw(m).rounded_rectangle([0, 0, n * S - 1, n * S - 1], r * n * S, fill=255)
    im = im.copy(); im.putalpha(m.resize((n, n), Image.LANCZOS)); return im


def save(im, *p):
    p = os.path.join(HERE, *p); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p)


save(cut(picture(256), .2), 'icon-256.png')
sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]; L = [cut(picture(n), .2) for n in sizes]
L[-1].save(os.path.join(HERE, 'app.ico'), sizes=[(n, n) for n in sizes], append_images=L[:-1])
for name, n in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items():
    save(cut(picture(n), .2), 'android', 'mipmap-' + name, 'ic_launcher.png'); save(cut(picture(n, .74), .5), 'android', 'mipmap-' + name, 'ic_launcher_round.png')
save(picture(432, .56).convert('RGB'), 'android', 'mipmap-xxxhdpi', 'ic_launcher_bg.png'); save(picture(432, .56, True), 'android', 'mipmap-xxxhdpi', 'ic_launcher_mono.png')
