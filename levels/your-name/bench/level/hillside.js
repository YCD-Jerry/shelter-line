// A mountainside in autumn as one sees it from the other side of a valley: every tree a picture (maple.js farMaple, conifers.js farConifer).
// This is how to plant one: a few near trees along the foot, hue in drifts and not tree by tree, planted cedars in blocks between them.
import * as THREE from 'three';
import { posAt } from 'engine/path.js';
import { way } from 'places/way.js';
import { sheet, wave, rng, lerp, smooth, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { farMaple } from 'models/maple.js';
import { farConifer } from 'places/conifers.js';
import { horizon } from 'places/horizon.js';

export function* hillside(W, b0, b1, { seed = 5 } = {}) {
  const S2 = Math.SQRT1_2, o = posAt((b0 + b1) / 2), r = rng(seed), at = (l, f) => [o.x + (f + l) * S2, o.z + (f - l) * S2], to = (x, z) => { const dx = x - o.x, dz = z - o.z; return [(dx - dz) * S2, (dx + dz) * S2]; };      // (l: metres to the left, f: into the picture)
  const up = (l, f) => { const u = Math.max(0, f - 34 - 6 * Math.sin(l * 0.03 + 1)); return -3 * smooth((f - 8) / 10) * (1 - smooth((f - 24) / 14)) + (0.62 * u - 0.0010 * u * u) * (0.86 + 0.34 * wave(l, 0, 0.016, 3)) + 5 * (wave(l, f, 0.03, 7) - 0.5) * smooth(u / 30); }, H = (x, z) => up(...to(x, z));
  sheet(W, { x0: o.x - 150, z0: o.z - 150, w: 420, d: 420, step: 4.2, h: H, tone: (x, z, c) => c.set(0x7c4a28).lerp(new THREE.Color(0x5c6a30), smooth((wave(x, z, 0.05, 4) - 0.3) * 2.5)), mat: swardMat('', true), name: 'mountainside' }); way(W, b0 - 1, b1 + 1, { kind: 'earth' }); yield;
  const M = new Map(), C = [[], []]; let n = 0;
  for (let f = 30; f < 205; f += 4.4 + f * 0.012) for (let l = -150 - f * 0.5; l < 150 + f * 0.5; l += 5.2 + f * 0.012) { const a = l + (r() - 0.5) * 4.6, d = f + (r() - 0.5) * 4.2, [x, z] = at(a, d), y = up(a, d), k = lerp(0.95, 1.55, r()) * (f < 40 ? 0.9 : 1.1), w = wave(a, d, 0.028, 11), v = wave(a, d, 0.055, 23);
    if (w > 0.62 || (f > 150 && w > 0.45)) { C[r() < 0.5 ? 0 : 1].push([x, y - 0.6, z, r() * TAU, k * 0.62]); continue; } const hue = v < 0.36 ? 0.80 : v < 0.46 ? 0.64 : v < 0.56 ? 0.50 : v < 0.66 ? 0.32 : 0.12, key = Math.floor(r() * 3) + ',' + hue; (M.get(key) || M.set(key, []).get(key)).push([x, y - 0.4, z, r() * TAU, k]); n++; }
  for (const [key, l] of M) { const [i, hue] = key.split(','); W.many(farMaple(+i, 7, { hue: +hue }), l, { shadow: false }); } yield; C.forEach((l, i) => W.many(farConifer('sugi', i, 23), l, { shadow: false })); horizon(W, o.x, o.z, 6, b0, b1); console.info('hillside', n, 'maples'); yield;
}
