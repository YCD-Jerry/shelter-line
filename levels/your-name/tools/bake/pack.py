"""All the baked grids of one chapter in one picture and one small list (engine/light.js reads both).
    /tmp/bl/bin/python pack.py --out ch2/level/bake hallway=l31.npz homeward=l33.npz ...        (the place's id in places.js = its grid)
Two sets of light for each point: a = how open it is to the sky, b = what its lamps and lit windows give it and what the sun gives back from walls and ground (x:lamp=... only the lamps, x:sun=... only the sun, else both, as strong as they are in the game).
Each set is an average and a direction: R0 and R1/R0 of the first two bands, eight bits a number."""
import sys, json, math, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
args = [x for x in sys.argv[1:] if '=' in x]; out = sys.argv[sys.argv.index('--out') + 1]
LAMP = 2.4                # (a lit window in the film gives more than its picture on a screen would)
W = 1536; tiles, meta = [], {}
def two(E, ok):
    E = np.nan_to_num(np.maximum(E, 0)); w = ok.astype(np.float32)
    k = lambda v, s: gaussian_filter(v, s, mode='nearest')
    m = np.maximum(k(w, .55), 1e-6); S = np.stack([k(E[..., i] * w, .55) for i in range(6)], -1) / m[..., None]; have = m > .02
    for s in (1, 1.6, 2.6, 5, 12):                      # what stands inside something takes the light of what is round it
        if have.all(): break
        h = have.astype(np.float32); m = np.maximum(k(h, s), 1e-9); F = np.stack([k(S[..., i] * h, s) for i in range(6)], -1) / m[..., None]; take = ~have & (m > .004); S[take] = F[take]; have |= take
    R0 = S.mean(-1); R1 = np.stack([S[..., 0] - S[..., 1], S[..., 4] - S[..., 5], S[..., 3] - S[..., 2]], -1) / 4      # (Blender's +x -x +y -y +z -z; three's x, y = +z, z = -y)
    q = R1 / np.maximum(R0, 1e-5)[..., None]; l = np.linalg.norm(q, axis=-1, keepdims=True); return R0, q * np.minimum(1, .98 / np.maximum(l, 1e-6))
for x in args:
    k, f = x.split('='); how = (k.split(':') + ['both'])[1]; place = k.split(':')[0]; z = np.load(f); M = json.loads(str(z['meta'])); ok = z['ok'] & (z['sky'].astype(np.float32).mean((-1, -2)) + z['lamp'].astype(np.float32).mean((-1, -2)) > .012); nu, nv, ny = ok.shape
    Y = np.array([.299, .587, .114]); L = z['lamp'].astype(np.float32) * (how != 'sun') * LAMP + (z['sun'].astype(np.float32) * np.array(M.get('sun', [0, 0, 0]), np.float32) if how != 'lamp' else 0); c = np.maximum(L[ok].reshape(-1, 3).mean(0), 1e-6); c = c / (c @ Y); c = c * .74 + .26
    a0, a1 = two(z['sky'].astype(np.float32) @ Y, ok); b0, b1 = two(L @ Y, ok); hi = max(float(np.quantile(b0, .9995)), 1e-3)
    A = np.sqrt(np.clip(a0 / 1.2, 0, 1)); B = np.sqrt(np.clip(b0 / hi, 0, 1)); q8 = lambda v, n=255: np.round(np.clip(v, 0, 1) * n) * (255 / n)
    for y in range(ny):
        for t in (np.concatenate([q8(a1[:, :, y] * .5 + .5, 85)], -1), q8(np.stack([A[:, :, y], B[:, :, y], B[:, :, y] * 0], -1)), q8(np.where(b0[:, :, y, None] > hi * .0004, b1[:, :, y], 0) * .5 + .5, 85)): tiles.append(t.transpose(1, 0, 2).astype(np.uint8))
    g = lambda v, n=3: [round(float(q), n) for q in v]; o = np.array(M['o'])[[0, 2]] + M['lo'][0] * np.array(M['f']) + M['lo'][1] * np.array(M['r'])
    meta[place] = {'o': g([o[0], M['y0'] + M['o'][1], o[1]]), 'f': g(M['f'], 5), 'cell': M['cell'], 'layer': M['layer'], 'n': [nu, nv, ny], 'hi': round(hi, 5), 'c': g(c)}
    print(place, ok.shape, 'sky', a0.mean().round(3), 'b', b0.mean().round(4), 'hi', round(hi, 3), 'c', g(c))
x = y = h = 0; at = []                                       # (tiles in rows, one after the other)
for t in tiles:
    if x + t.shape[1] > W: x, y, h = 0, y + h, 0
    at.append((x, y)); x += t.shape[1]; h = max(h, t.shape[0])
im = np.full((y + h, W, 3), 128, np.uint8)
for (x, y), t in zip(at, tiles): im[y:y + t.shape[0], x:x + t.shape[1]] = t
Image.fromarray(im).save(out + '.webp', lossless=True, quality=100, method=6); open(out + '.js', 'w').write("// Made by tools/bake/pack.py: where each place's grid of baked light stands (engine/light.js)\nimport { baked } from 'engine/light.js';\nexport const BAKE = baked(new URL('./bake.webp', import.meta.url).href, " + json.dumps(meta, separators=(',', ':')) + ");\n")
print(im.shape, os.path.getsize(out + '.webp') // 1024, 'KB')
