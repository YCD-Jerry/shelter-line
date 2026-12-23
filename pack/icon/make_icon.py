#!/usr/bin/env python3
"""Make every size of the game's icon.

    python3 pack/icon/make_icon.py          (about 2 minutes: Node.js draws the picture, Pillow and numpy cut it)

The picture: the pink line takes its two turns and goes in at a lit door. It is drawn by render.mjs. Writes:
  shelter.ico, icon-256.png, icon-512.png   Windows: rounded square, 16-256 px (16-24 px use a simpler drawing)
  android/                                  launcher icons: square, round, adaptive (picture + one-colour version)
  game/v3/ui/icon-48.png, icon-180.png, icon-512.png   the web page: browser tab, home screen, app
"""
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
UI = os.path.join(HERE, '..', '..', 'game', 'v3', 'ui')


def draw(name, px, samples):
    """Run render.mjs; linear light as an array px x px x 3."""
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, name)
        subprocess.run(['node', os.path.join(HERE, 'render.mjs'), name, str(px), str(samples), raw], check=True)
        return np.fromfile(raw, np.float32).reshape(px, px, 3)


def picture(a):
    """Linear light to a picture; the brightest fifth rolls off softly instead of clipping."""
    a = np.where(a > .8, .8 + .2 * (1 - np.exp(-(a - .8) / .2)), a)
    return Image.fromarray((np.clip(a, 0, 1) ** (1 / 2.2) * 255 + .5).astype('uint8'), 'RGB')


def cut(img, px, radius):
    """img at px x px with rounded corners; radius is a share of the side (0.5 = circle)."""
    m = Image.new('L', (px * 4, px * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, px * 4 - 1, px * 4 - 1], radius=px * 4 * radius, fill=255)
    out = img.resize((px, px), Image.LANCZOS).convert('RGBA')
    out.putalpha(m.resize((px, px), Image.LANCZOS))
    return out


def main():
    wide = picture(draw('wide', 1536, 100))
    tile = wide.crop((256, 256, 1280, 1280))        # the middle two thirds: what Android shows, and every other icon
    tiny = picture(draw('tiny', 384, 256))
    mono = draw('mono', 432, 16)[:, :, 0]

    cut(tile, 512, .22).save(os.path.join(HERE, 'icon-512.png'))
    cut(tile, 256, .22).save(os.path.join(HERE, 'icon-256.png'))
    sizes = [256, 128, 64, 48, 40, 32, 24, 20, 16]
    icons = [cut(tiny if s <= 24 else tile, s, .22) for s in sizes]
    icons[0].save(os.path.join(HERE, 'shelter.ico'), sizes=[(s, s) for s in sizes], append_images=icons[1:])

    res = os.path.join(HERE, 'android')
    for dpi, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
        os.makedirs(os.path.join(res, 'mipmap-' + dpi), exist_ok=True)
        cut(tile, px, .18).save(os.path.join(res, 'mipmap-' + dpi, 'ic_launcher.png'))
        cut(tile, px, .5).save(os.path.join(res, 'mipmap-' + dpi, 'ic_launcher_round.png'))
    # adaptive layers: 108 dp, drawn once at xxxhdpi (432 px); the system cuts the shape and scales them
    lay = os.path.join(res, 'mipmap-xxxhdpi')
    wide.resize((432, 432), Image.LANCZOS).save(os.path.join(lay, 'ic_launcher_bg.png'))
    one = Image.new('RGBA', (432, 432), (255, 255, 255, 0))
    one.putalpha(Image.fromarray((np.clip(mono, 0, 1) * 255 + .5).astype('uint8')))
    one.save(os.path.join(lay, 'ic_launcher_mono.png'))

    cut(tile, 48, .22).save(os.path.join(UI, 'icon-48.png'))
    tile.resize((180, 180), Image.LANCZOS).save(os.path.join(UI, 'icon-180.png'))      # iPhones round it themselves
    cut(tile, 512, .22).save(os.path.join(UI, 'icon-512.png'))                         # app.webmanifest: the page as an app
    print('icons written to', HERE)


if __name__ == '__main__':
    main()
