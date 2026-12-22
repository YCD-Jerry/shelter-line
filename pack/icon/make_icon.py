#!/usr/bin/env python3
"""Draw the app icon (Windows .ico, Android launcher icons) for the Shelter packages.

    python3 pack/icon/make_icon.py

Writes, next to this file:
  shelter.ico              Windows: 16-256 px, rounded square
  icon-256.png, icon-512.png   the same picture as PNG (window icon, release page)
  android/                 res folders for pack/android: legacy icons (square and round) and the adaptive-icon layers
                           (background, foreground, monochrome for themed icons on Android 13+)

The picture: a twilight sky (indigo to rose to peach, a low sun), the pink line climbing in 90-degree turns like the
level seen from above, its head glowing, and a few cyan pixel blocks (the film's digital world). Original artwork.
Needs Pillow.
"""
import math
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
S = 1024                                    # master size; everything is drawn at this size, then scaled down


def lerp(a, b, k):
    return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(len(a)))


def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def background():
    """Sky gradient, a soft low sun and a few stars, full bleed."""
    stops = [(0.0, hexc('1c1442')), (0.42, hexc('4f2a80')), (0.74, hexc('d45c95')), (1.0, hexc('ffb487'))]
    img = Image.new('RGBA', (S, S))
    row = ImageDraw.Draw(img)
    for y in range(S):
        t = y / (S - 1)
        for i in range(len(stops) - 1):
            if stops[i][0] <= t <= stops[i + 1][0]:
                k = (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])
                c = lerp(stops[i][1], stops[i + 1][1], k)
                break
        row.line([(0, y), (S - 1, y)], fill=c)
    # the sun: a warm disc low in the sky with a wide soft glow (drawn at quarter size, blurred, scaled up)
    q = S // 4
    glow = Image.new('L', (q, q), 0)
    d = ImageDraw.Draw(glow)
    cx, cy = q * 0.5, q * 0.70
    d.ellipse([cx - q * 0.30, cy - q * 0.30, cx + q * 0.30, cy + q * 0.30], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(q * 0.10)).resize((S, S), Image.BICUBIC)
    sun = Image.new('RGBA', (S, S), hexc('ffe3b8'))
    img = Image.composite(sun, img, glow)
    disc = Image.new('L', (S, S), 0)
    ImageDraw.Draw(disc).ellipse([S * 0.5 - S * 0.17, S * 0.70 - S * 0.17, S * 0.5 + S * 0.17, S * 0.70 + S * 0.17], fill=120)
    disc = disc.filter(ImageFilter.GaussianBlur(6))
    img = Image.composite(Image.new('RGBA', (S, S), hexc('fff1d6')), img, disc)
    # stars in the upper sky
    rnd = random.Random(7)
    st = ImageDraw.Draw(img)
    for _ in range(34):
        x, y = rnd.uniform(0.06, 0.94) * S, rnd.uniform(0.04, 0.46) * S
        r = rnd.choice([2.2, 2.8, 3.6])
        a = rnd.randint(110, 220)
        st.ellipse([x - r, y - r, x + r, y + r], fill=(255, 244, 252, a))
    return img


# the line: segments along the two directions of the level seen from above (A goes up-right, B up-left)
A = (math.cos(math.radians(30)), -math.sin(math.radians(30)))
B = (-A[0], A[1])
RUNS = [('A', 175), ('B', 120), ('A', 205), ('B', 105), ('A', 150)]
W = 70            # line width
DEPTH = 34        # the line's side, seen below its top


def path_points(scale=1.0):
    pts = [(0.0, 0.0)]
    for d, n in RUNS:
        v = A if d == 'A' else B
        x, y = pts[-1]
        pts.append((x + v[0] * n * scale, y + v[1] * n * scale))
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    ox = S / 2 - (min(xs) + max(xs)) / 2
    oy = S / 2 - (min(ys) + max(ys)) / 2 + 6 * scale
    return [(x + ox, y + oy) for x, y in pts]


def segment_quads(pts, w):
    """Each run as a flat bar on the ground: a parallelogram w wide, sides along the other direction, ends overlapping."""
    quads = []
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        d = RUNS[i][0]
        along = A if d == 'A' else B
        side = B if d == 'A' else A
        h = w / 2
        # the ends reach half a width past the turn, so two runs overlap into a square corner
        ax0, ay0 = x0 - along[0] * h, y0 - along[1] * h
        ax1, ay1 = x1 + along[0] * h, y1 + along[1] * h
        quads.append([(ax0 + side[0] * h, ay0 + side[1] * h), (ax1 + side[0] * h, ay1 + side[1] * h),
                      (ax1 - side[0] * h, ay1 - side[1] * h), (ax0 - side[0] * h, ay0 - side[1] * h)])
    return quads


def foreground(scale=1.0, mono=False):
    """The line, its glow, its head, the pixel blocks. Transparent background."""
    pts = path_points(scale)
    w, depth = W * scale, DEPTH * scale
    quads = segment_quads(pts, w)
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))

    # glow under everything (quarter size, blurred)
    q = 4
    gl = Image.new('L', (S // q, S // q), 0)
    gd = ImageDraw.Draw(gl)
    for quad in quads:
        gd.polygon([(x / q, y / q + depth / q / 2) for x, y in quad], fill=200)
    hx, hy = pts[-1]
    gd.ellipse([(hx - 120 * scale) / q, (hy - 120 * scale) / q, (hx + 120 * scale) / q, (hy + 120 * scale) / q], fill=255)
    gl = gl.filter(ImageFilter.GaussianBlur(9 * scale)).resize((S, S), Image.BICUBIC)
    if not mono:
        img = Image.composite(Image.new('RGBA', (S, S), (255, 120, 185, 255)), img, gl.point(lambda v: v * 0.62))

    d = ImageDraw.Draw(img)
    side_c = (255, 255, 255, 255) if mono else hexc('b8327a')
    top_c = (255, 255, 255, 255) if mono else hexc('ff7fbd')
    # the side: the top shape pushed down step by step
    for k in range(0, int(depth) + 1, 2):
        for quad in quads:
            d.polygon([(x, y + k) for x, y in quad], fill=side_c)
    # the top, lighter towards the head
    for i, quad in enumerate(quads):
        c = top_c if mono else lerp(hexc('ff6fb2'), hexc('ffb0d6'), i / (len(quads) - 1))
        d.polygon(quad, fill=c)
    # the head: a small block, almost white, at the end of the last run
    hs = w * 0.62
    head = [(hx, hy - hs), (hx + A[0] * hs * 1.15, hy), (hx, hy + hs), (hx - A[0] * hs * 1.15, hy)]
    for k in range(0, int(depth * 0.9) + 1, 2):
        d.polygon([(x, y + k - depth * 0.35) for x, y in head], fill=(255, 255, 255, 255) if mono else hexc('ff9fcd'))
    d.polygon([(x, y - depth * 0.35) for x, y in head], fill=(255, 255, 255, 255) if mono else hexc('fff4fa'))

    # pixel blocks floating near the line (the film's cyan pixels)
    rnd = random.Random(3)
    blocks = [(-0.26, -0.20, 40), (0.24, -0.27, 30), (0.31, 0.02, 24), (-0.30, 0.10, 28), (0.15, 0.22, 20),
              (-0.12, -0.33, 22), (0.34, -0.14, 18), (-0.20, 0.28, 18)]
    for bx, by, bs in blocks:
        x, y, s = S / 2 + bx * S * scale, S / 2 + by * S * scale, bs * scale
        a = rnd.randint(170, 235)
        col = (255, 255, 255, 255) if mono else ((150, 240, 255, a) if rnd.random() < 0.65 else (255, 250, 255, a))
        d.rectangle([x - s / 2, y - s / 2, x + s / 2, y + s / 2], fill=col)
    return img


def rounded_mask(size, radius_k):
    m = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1], radius=int(size * 4 * radius_k), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def circle_mask(size):
    m = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, size * 4 - 1, size * 4 - 1], fill=255)
    return m.resize((size, size), Image.LANCZOS)


def main():
    bg = background()
    fg_full = foreground(scale=1.15)           # Windows and legacy icons: the line fills the tile
    fg_adapt = foreground(scale=0.86)         # adaptive layers: inside the 66/108 safe circle
    mono = foreground(scale=0.86, mono=True)

    tile = Image.alpha_composite(bg, fg_full)
    rounded = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    rounded.paste(tile, (0, 0), rounded_mask(S, 0.22))
    rounded.resize((512, 512), Image.LANCZOS).save(os.path.join(HERE, 'icon-512.png'))
    rounded.resize((256, 256), Image.LANCZOS).save(os.path.join(HERE, 'icon-256.png'))
    rounded.save(os.path.join(HERE, 'shelter.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

    res = os.path.join(HERE, 'android')
    for dpi, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        os.makedirs(os.path.join(res, 'mipmap-' + dpi), exist_ok=True)
        sq = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        sq.paste(tile, (0, 0), rounded_mask(S, 0.18))
        sq.resize((px, px), Image.LANCZOS).save(os.path.join(res, 'mipmap-' + dpi, 'ic_launcher.png'))
        rd = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        rd.paste(tile, (0, 0), circle_mask(S))
        rd.resize((px, px), Image.LANCZOS).save(os.path.join(res, 'mipmap-' + dpi, 'ic_launcher_round.png'))
    # adaptive-icon layers: 108 dp, drawn once at xxxhdpi (432 px); the system scales them for other screens
    lay = os.path.join(res, 'mipmap-xxxhdpi')
    bg.convert('RGB').resize((432, 432), Image.LANCZOS).save(os.path.join(lay, 'ic_launcher_bg.png'))
    fg_adapt.resize((432, 432), Image.LANCZOS).save(os.path.join(lay, 'ic_launcher_fg.png'))
    mono.resize((432, 432), Image.LANCZOS).save(os.path.join(lay, 'ic_launcher_mono.png'))
    print('icons written to', HERE)


if __name__ == '__main__':
    main()
