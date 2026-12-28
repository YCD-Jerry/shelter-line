#!/usr/bin/env python3
"""Finds the beats at which a player cannot make out the picture: fog, white, or dark over all of it.

  1. stills of the whole chapter, small ones, every two beats (about 5 seconds each on a machine without a graphics card):
       node ../../skills/dancing-line-fan-level/scripts/stills.cjs --url http://localhost:8765/levels/your-name/ch1/ \
            --beats -4-206:2 --size 640x360 --out /tmp/hz/c1_          (and once more with --portrait)
  2. python3 tools/haze.py /tmp/hz/c1_ [--sheet out.jpg]

For each still:
  seen    of 12 x 8 fields, how many hold something one can see (edges, or a step in brightness), in per cent. The sky may be
          empty, so a good picture has 45 and more, a street 90. Below 30 it is a blur.
  range   how far the light and the dark in it lie apart (5th to 95th of a hundred, of 255). Below 45 all is one tone.
  near    the same count for the lower half alone, where the line and the way are. Below 35 the player has nothing to go by.
A beat that fails one of the three is listed; neighbours are put together into stretches. It can't tell a picture that is
meant to be plain from a mistake: look at each one it names. One rule has no exception: line and way are seen at every beat.
"""
import sys, glob, os, re
import numpy as np
from PIL import Image

def look(f):
    a = np.asarray(Image.open(f).convert('L').resize((192, 128) if '_p' not in os.path.basename(f) else (128, 192), Image.BOX), float)
    h, w = a.shape; ny, nx = (8, 12) if w > h else (12, 8); t = a.reshape(ny, h // ny, nx, w // nx).transpose(0, 2, 1, 3).reshape(ny, nx, -1)
    gy = np.abs(np.diff(a, axis=0, prepend=a[:1])); gx = np.abs(np.diff(a, axis=1, prepend=a[:, :1])); g = np.maximum(gx, gy).reshape(ny, h // ny, nx, w // nx).transpose(0, 2, 1, 3).reshape(ny, nx, -1)
    see = (np.percentile(g, 92, axis=2) > 7) | (t.std(axis=2) > 11); lo, hi = np.percentile(a, [5, 95]); return 100 * see.mean(), hi - lo, 100 * see[ny // 2:].mean()

def main():
    pre = sys.argv[1]; F = []
    for f in glob.glob(pre + '*.jpg'):
        m = re.fullmatch(r'(-?[\d.]+)(_p)?\.jpg', f[len(pre):])
        if m: F.append((float(m[1]), m[2] or '', f))
    F.sort(); bad = []; step = min((b[0] - a[0] for a, b in zip(F, F[1:]) if b[0] > a[0]), default=2)
    for b, p, f in F:
        s, r, n = look(f)
        if s < 30 or r < 45 or n < 35: bad.append((b, p, f, s, r, n))
    run = []
    for q in bad + [(1e9, '', '', 0, 0, 0)]:
        if run and q[0] - run[-1][0] > step * 1.5:
            w = min(run, key=lambda x: x[3]); print(f"{run[0][0]:g}-{run[-1][0]:g}: {len(run)} stills, worst at {w[0]:g}{w[1]}: seen {w[3]:.0f}, range {w[4]:.0f}, near {w[5]:.0f}"); run = []
        run.append(q)
    print(f'{len(F)} stills, {len(bad)} not clear')
    if '--sheet' in sys.argv and bad:
        P = [(Image.open(q[2]), q) for q in bad[:60]]; w, h = 320, 180; from PIL import ImageDraw
        S = Image.new('RGB', (w * 5, h * ((len(P) + 4) // 5)))
        for i, (im, q) in enumerate(P): im.thumbnail((w, h)); ImageDraw.Draw(im).text((4, 3), f'{q[0]:g}{q[1]}  {q[3]:.0f} {q[4]:.0f} {q[5]:.0f}', fill=(255, 60, 60)); S.paste(im, (w * (i % 5), h * (i // 5)))
        S.save(sys.argv[sys.argv.index('--sheet') + 1], quality=85)
main()
