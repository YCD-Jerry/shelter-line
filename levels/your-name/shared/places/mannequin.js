// A dressmaker's dummy, to try rig.js with and to copy the way of doing it from: a plain figure without a face, a long plait
// with a ribbon and a pleated skirt, so that everything that can swing is there.
//
//   const o = alive(MANNEQUIN, { live: [[0, 'stand'], [4, 'run', { wind: [0, 0, -0.08] }]] }); W.add(o, x, z); W.each(b => o.userData.play(b));
import { V, TAU, loft, limb } from './ink.js';
import { MEASURES as D, loftOf, armF, legF, hand, shoe } from './body.js';
import { fitted } from './pleats.js';

const LINEN = [0xb7a184, 0xe9d8ba], TOP = [0x2c6f78, 0x57aab0], SKIRT = [0x4c4a66, 0x7a789c], PLAIT = [0xa8733c, 0xe0ac66], RIBBON = [0xc7b23a, 0xf4e27a], SHOE = [0x2f4a44, 0x5a8478], SOLE = [0x1c2a28, 0x36504a], DARK = [0x23222e, 0x2c2b3a];
const side = (s) => s > 0 ? 'L' : 'R', q = D.arm, l0 = D.leg;

function draw(b, K) {
  // legs, dark short trousers under the skirt, shoes
  for (const l of [K.legL, K.legR]) {
    b.as('leg' + side(l.s), () => { const f = legF(K, l, [[0, l0 * 1.06, l0 * 1.1], [0.2, l0 * 0.92, l0 * 0.95], [0.4, l0 * 0.66], [0.6, l0 * 0.60], [0.74, l0 * 0.66, l0 * 0.74], [0.9, l0 * 0.44, l0 * 0.48], [1, l0 * 0.42, l0 * 0.48]]); b.surf(f, 14, 20, { col: LINEN }); const u = legF(K, l, [[0, l0 * 1.16, l0 * 1.22], [0.2, l0 * 1.01, l0 * 1.04], [0.4, l0 * 0.76], [1, l0 * 0.5]]); b.surf((a, v) => u(a, v * 0.18), 12, 3, { col: DARK, line: false }); });
    b.as('foot' + side(l.s), () => shoe(b, K, l, SHOE, SOLE));
  }
  b.surf(loftOf(K, [[D.hipY + 0.13, 0.104, 0.082], [D.hipY + 0.04, 0.134, 0.106], [D.hipY - 0.02, 0.140, 0.112, -0.004], [D.hipY - 0.07, 0.116, 0.094, -0.004], [D.hipY - 0.088, 0.03, 0.04]]), 18, 6, { col: DARK, line: false });
  // a sleeveless top and the arms
  b.surf(loftOf(K, [[D.waist - 0.035, 0.112, 0.088], [D.waist, 0.114, 0.089], [D.waist + 0.10, 0.128, 0.097], [D.chest, 0.142, 0.104], [D.chest + 0.055, 0.146, 0.095], [D.shY + 0.004, 0.136, 0.078], [D.shY + 0.032, 0.100, 0.062], [D.neck - 0.012, 0.062, 0.052]]), 28, 15, { col: TOP });
  for (const a of [K.armL, K.armR]) b.as('arm' + side(a.s), () => { b.surf(armF(K, a, [[0, q * 1.10, q * 1.20], [0.2, q * 0.98], [0.42, q * 0.86], [0.62, q * 0.88], [0.85, q * 0.68], [1, q * 0.56, q * 0.52]]), 12, 14, { col: LINEN }); b.surf((u, v) => { const t = u * TAU, r = q * 1.14 * Math.sin(v * Math.PI); return V(Math.cos(t) * r, q * 1.14 * Math.cos(v * Math.PI), Math.sin(t) * r).add(a.sh); }, 12, 8, { col: LINEN }); hand(b, K, a, LINEN); });
  // neck and head: an egg with a seam down the middle, like a dummy's
  const at = (x, y, z) => V(x, y, z).applyMatrix4(K.skull); b.as('neck', () => b.surf(limb([V(0, D.neck - 0.045, -0.006).applyMatrix4(K.chest), at(0, 0.055, -0.024)], [[0, D.neckR * 1.2], [0.4, D.neckR], [1, D.neckR]], V(0, 0, 1), 6), 14, 7, { col: LINEN }));
  b.as('skull', () => { const egg = loft([[-0.006, 0.002, 0.030, 0.002], [0.004, 0.026, 0.024, 0.026], [0.045, 0.058, 0.002, 0.066], [0.100, 0.071, -0.010, 0.086], [0.150, 0.066, -0.014, 0.080], [0.190, 0.038, -0.012, 0.048], [0.206, 0.002, -0.010, 0.003]].map(([y, w, z, d]) => ({ c: at(0, y, z), x: at(w, y, z).sub(at(0, y, z)), z: at(0, y, z + d).sub(at(0, y, z)) }))); b.surf(egg, 26, 18, { col: LINEN }); b.line(egg, [[0.25, 0.06], [0.25, 0.5], [0.25, 0.94]], 0.0026); b.surf((u, v) => { const t = u * TAU, r = 0.026 * Math.sin(v * Math.PI); return at(Math.cos(t) * r, 0.150 + Math.sin(t) * r, -0.098 - 0.022 * Math.cos(v * Math.PI)); }, 10, 6, { col: RIBBON }); });
  // the plait, bead after bead, and the two ends of its ribbon
  const run = [[0, 0.150, -0.112], [0, 0.085, -0.150], [0, -0.010, -0.160], [0, -0.120, -0.158], [0, -0.230, -0.150], [0, -0.330, -0.142]].map(p => at(...p));
  b.as('plait', () => { const f = limb(run, [[0, 0.020], [0.3, 0.027], [0.8, 0.021], [0.93, 0.012], [1, 0.001]], V(0, 0, -1), 22), bead = (u, v) => { const c = f(0, v).add(f(0.5, v)).multiplyScalar(0.5); return f(u, v).sub(c).multiplyScalar(0.82 + 0.26 * Math.abs(Math.sin(v * Math.PI * 9))).add(c); }; b.surf(bead, 10, 44, { col: PLAIT }); }, { on: 'skull', pts: run, swing: { stiff: 5, down: 0.75, air: 3.0, damp: 3.2 } });
  for (const s of [1, -1]) { const P = [[s * 0.012, 0.148, -0.118], [s * 0.060, 0.120, -0.140], [s * 0.078, 0.060, -0.146], [s * 0.074, 0.000, -0.142]].map(p => at(...p)); b.as('ribbon' + side(s), () => b.lock(P, 0.026, 0.004, V(0, 0, -1).transformDirection(K.skull), { col: RIBBON, start: 0.5, fat: 0.8, n: 9 }), { on: 'skull', pts: P, swing: { stiff: 7, down: 0.7, air: 2.6, damp: 3.5 } }); }
}

const down = (s, o = {}) => ({ u: [s * 0.20, -1, 0], f: [s * 0.12, -1, 0.16], h: [s * 0.05, -1, 0.1], n: [-s, 0, 0], k: 'soft', ...o }), leg = (s, z = 0, toe = 0.1) => ({ t: [s * 0.03, -1, 0.02 + z], s: [s * 0.01, -1, -0.03 + z * 0.4], toe });
const pose = (o) => ({ lean: 0, side: 0, twist: 0, head: [0, 0, 0], armL: down(1), armR: down(-1), legL: leg(1), legR: leg(-1), ...o });
export const POSES = {
  stand: pose({}),
  look: pose({ twist: 0.36, head: [-0.04, 0.85, 0], armL: down(1, { u: [0.26, -1, -0.12] }), legL: leg(1, -0.08, 0.4), legR: leg(-1, 0.08, 0) }),
  reach: pose({ lean: 0.05, twist: -0.14, armR: { u: [-0.10, -0.70, 0.70], f: [0.06, -0.05, 1], h: [0.06, 0.08, 1], n: [0.3, -1, 0], k: 'reach' }, legR: leg(-1, 0.10) }),
  wave: pose({ side: -0.07, head: [-0.12, 0.2, 0.05], armL: { u: [0.45, 1, 0.12], f: [0.10, 1, 0.20], h: [0.06, 1, 0.05], n: [0.1, 0, 1], k: 'open' } }),
};
export const MANNEQUIN = { id: 'mannequin', D, draw, poses: POSES, skirt: fitted(D, { col: SKIRT }), size: [0.6, 1.66, 0.6] };
