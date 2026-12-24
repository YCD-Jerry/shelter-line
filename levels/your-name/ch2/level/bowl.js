// The bowl seen from far off and from above: woods that stand on its slopes as woods (crater.js has single trees there, which from
// this far look as if they hung), and the flowers close to the way in broad drifts, for the camera that looks straight down.
import * as M from 'models/plants.js';
import { farTree, farFir } from 'places/far.js';
import { midline, rng, wave, smooth, TAU } from 'places/land.js';

export function* farWoods(W, { H, L }, b0, b1) {
  const r = rng(91), T = [[], [], [], []], m = midline(b0, b1, { w: 4 }).mid((b0 + b1) / 2);
  for (let i = 0; i < 5200; i++) { const a = r() * TAU, d = 60 + r() * 210, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d, y = H(x, z); if (y < 3.2 || y > 27 || L.loc(x, z).d < 46 || wave(x, z, 0.028, 9) < 0.55 - 0.05 * smooth((9 - y) / 6)) continue; const k = 0.7 + r() * 0.5; if (!W.clear(x, z, { hw: 3, H: 8 * k, y })) continue; T[r() < 0.62 ? i % 2 : 2 + i % 2].push([x, y - 0.4, z, r() * TAU, k]); }
  [farTree(1), farTree(2), farFir(1), farFir(2)].forEach((o, i) => W.many(o, T[i], { shadow: false })); yield;
}
export function drifts(W, { H, pool }, b0, b1) {
  const r = rng(17), L = midline(b0, b1, { w: 4 }), D = [[], []]; for (let i = 0; i < 620; i++) { const s = (r() < 0.5 ? -1 : 1) * (2.4 + 13 * r()), q = L.bank(b0 + r() * (b1 - b0), s), w = wave(q.x, q.z, 0.16, 4); if (w < 0.5 || W.gap(q.x, q.z) < 1.7 || pool(q.x, q.z) < 1.2) continue; D[wave(q.x, q.z, 0.09, 8) > 0.5 ? 0 : 1].push([q.x, H(q.x, q.z), q.z, r() * TAU, 1.2 + r() * 0.6]); }
  D.forEach((l, i) => W.many(M.makeFlowers({ kind: ['daisy', 'cosmos'][i], seed: 4 + i, count: 4, open: true }), l, { shadow: false }));
}
