#!/usr/bin/env python3
"""The pictures of tex/ at half their size, for telephones and tablets: tex/half/<the same name>.   python3 half.py   (Pillow, numpy, node)

A phone's card gets every large picture half as wide and half as high anyway (engine/smaller.js, engine/clouds.js): here that is done beforehand, so the phone need not
fetch and unpack four times the dots first. shared/bring.js hands it the small file under the large one's name; where a small one is missing it takes the large one.
Sheets of leaves are halved cell by cell with the filter the game itself uses for its second copy (../../picturemath.js, copies); skins and clouds dot by dot.
Not here: which way things face (_n), what a shader reads at a size it names (trees, conifers, needles, ranges), anything with letters on it, the baked light;
and the heaps of cloud (heaps, fleece): night light draws out the least grain of a picture saved twice, and one saved without it is hardly smaller.
Run it again when one of these pictures is painted anew."""
import io, os, subprocess, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); tex = os.path.dirname(here); out = os.path.join(tex, 'half'); os.makedirs(out, exist_ok=True)
Q, H = [0, .5, 1], [0, 1]
LEAVES = {'maple': (Q, Q), 'azalea': (Q, Q), 'cherry': (Q, Q), 'broad': (Q, Q), 'meadow': ([0, .25, .5, .75, 1], [0, .25, .5, 1]), 'wildflowers': ([0, .25, .5, .75, 1], [0, .25, .5, 1]),
          'nanohana': ([0, .25, .5, .75, 1], H), 'fern': ([0, .375, .625, 1], H), 'maple_floor': ([0, .5, .75, 1], Q),
          'maples': ([0, 640 / 1920, 1280 / 1920, 1], H), 'broads': ([v / 1968 for v in (0, 416, 832, 1200, 1568, 1968)], H), 'cherrys': ([0, 672 / 2016, 1344 / 2016, 1], H)}
SKINS = ['litter', 'maple_carpet', 'bark_maple', 'bark_old', 'bark_sakura', 'bark_sugi']
CLOUDS = ['over-a', 'over-b', 'puffs-a', 'puffs-b', 'sea-a', 'sea-b', 'ice']
JS = """import('file://' + process.argv[1]).then(({ copies }) => { const [W, H, xs, ys] = JSON.parse(process.argv[2]), L = []; process.stdin.on('data', d => L.push(d)).on('end', () => {
  const c = copies(new Uint8Array(Buffer.concat(L)), W, H, { xs: xs.map(x => x * W), ys: ys.map(y => y * H), solid: false, least: 4 })[1]; process.stdout.write(Buffer.from(c.data)); }); });"""
def leaves(n, xs, ys):
    im = Image.open(f'{tex}/{n}.webp').convert('RGBA'); W, H = im.size
    import json
    r = subprocess.run(['node', '--no-warnings', '--input-type=commonjs', '-e', JS, os.path.join(tex, '..', 'picturemath.js'), json.dumps([W, H, xs, ys])], input=im.tobytes(), stdout=subprocess.PIPE, check=True).stdout
    a = np.frombuffer(r, np.uint8).reshape(H // 2, W // 2, 4)[::-1].astype(np.float32); al = a[..., 3:]; rgb = np.where(al > 0, a[..., :3] * 255 / np.maximum(al, 1), 0)
    return Image.fromarray(np.concatenate([np.clip(rgb + .5, 0, 255), al], -1).astype(np.uint8), 'RGBA')
def plain(im):
    a = np.asarray(im).astype(np.uint16); a = a[:a.shape[0] // 2 * 2, :a.shape[1] // 2 * 2]; b = (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2] + 2) >> 2
    return Image.fromarray(b.astype(np.uint8), im.mode)
def save(im, f, **how):
    im.save(f, **how); full = os.path.join(tex, os.path.basename(f)); print(f'{os.path.basename(f):20} {im.size[0]:5}x{im.size[1]:<5} {os.path.getsize(full) // 1024:5} -> {os.path.getsize(f) // 1024} KB'); return os.path.getsize(full) - os.path.getsize(f)
won = 0
for n, (xs, ys) in LEAVES.items(): won += save(leaves(n, xs, ys), f'{out}/{n}.webp', quality=90, method=6, alpha_quality=95)
for n in SKINS: won += save(plain(Image.open(f'{tex}/{n}.webp')), f'{out}/{n}.webp', quality=90, method=6, exact=True, alpha_quality=95)
for n in CLOUDS: im = Image.open(f'{tex}/{n}.jpg'); won += save(im.resize(((im.width + 1) // 2, (im.height + 1) // 2), Image.BOX), f'{out}/{n}.jpg', quality=97, subsampling=0, optimize=True, progressive=True)
print(f'{won / 1e6:.1f} MB less')
