// A body to be dressed: its measures, how it stands, its trunk, limbs, hands and shoes. It is nobody in particular: whoever is
// made with it brings measures, clothes, a head and colours of their own (mannequin.js shows how). rig.js gives it bones.
//
//   const K = bones(D, pose), b = new Ink(); b.surf(loftOf(K, [[height, half width, half depth], ...]), 28, 14, { col }); hand(b, K, K.armL, col);
//   D      measures in metres: see MEASURES
//   pose   lean, side, twist, tip, head [nod, turn, tilt], armL/R { u upper arm, f forearm, h fingers, n palm: directions [left, up, forward]; k how the hand is held },
//          legL/R { t thigh, s shin, toe turned out, lift heel up }, wind, blow
import * as THREE from 'three';
import { loft, limb, V, TAU } from './ink.js';

export const mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const M4 = THREE.Matrix4;
// heights of the joints, half distances between them, lengths and thicknesses, of somebody 1.66 m tall
export const MEASURES = { pel: 0.90, hip: 0.075, hipY: 0.87, knee: 0.465, ank: 0.088, waist: 1.015, chest: 1.215, sh: 0.140, shY: 1.300, neck: 1.370, chin: 1.420, head: 1.10, up: 0.268, fore: 0.238, hand: 1.0, arm: 0.038, leg: 0.068, foot: 0.24, neckR: 0.042 };

// a joint of two bones: el and wr so that the hand gets to `to` (metres from between the hips), the elbow toward `pole`
function bend(sh, to, pole, a, c, el, wr, u, f) { const d = to.clone().sub(sh), l = Math.min(d.length(), (a + c) * 0.995), w = d.clone().normalize(), q = V(...pole).addScaledVector(w, -V(...pole).dot(w)).normalize(), x = (a * a - c * c + l * l) / (2 * l); el.copy(sh).addScaledVector(w, x).addScaledVector(q, Math.sqrt(Math.max(0, a * a - x * x))); wr.copy(sh).addScaledVector(w, l); u.copy(el).sub(sh).normalize(); f.copy(wr).sub(el).normalize(); }

// the frames and joints of a body in a pose
export function bones(D, p) {
  const eul = (x, y, z) => new M4().makeRotationFromEuler(new THREE.Euler(x, y, z, 'YXZ')), about = (o, m) => new M4().makeTranslation(o.x, o.y, o.z).multiply(m).multiply(new M4().makeTranslation(-o.x, -o.y, -o.z));
  const [roll, way = 0] = p.hips || [0], go = about(V(0, D.pel, 0), eul(p.tip || 0, (p.twist || 0) * -0.3, 0)), pel = go.clone().multiply(new M4().makeTranslation(way, 0, 0)).multiply(about(V(0, D.pel, 0), eul(0, 0, roll))), chest = pel.clone().multiply(about(V(0, D.waist, 0), eul(p.lean || 0, p.twist || 0, (p.side || 0) - roll))), [hx, hy, hz] = p.head || [0, 0, 0], skull = chest.clone().multiply(about(V(0, D.neck, -0.01), eul(hx, hy, hz))).multiply(new M4().makeTranslation(0, D.chin, D.set ?? 0.012).scale(V(D.head, D.head, D.head)));
  const neck = chest.clone().multiply(about(V(0, D.neck, -0.01), eul(hx * 0.5, hy * 0.5, hz * 0.5))), at = (q) => { if (D.slim) q = D.slim(q.clone()); const s = S(D.waist - 0.05, D.chest, q.y); return q.clone().applyMatrix4(pel).lerp(q.clone().applyMatrix4(chest), s); }, dir = (m, d) => V(...d).transformDirection(m), K = { D, p, pel, chest, skull, neck, at, wind: V(...(p.wind || [0, 0, 0])) };
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const a = p['arm' + k], sh = V(s * D.sh, D.shY, -0.008).applyMatrix4(chest), u = dir(chest, a.u), f = dir(chest, a.f), el = sh.clone().addScaledVector(u, D.up), wr = el.clone().addScaledVector(f, D.fore); if (a.to || a.at) bend(sh, a.at ? V(0, D.hipY, 0).add(V(...a.at)) : V(0, D.hipY, 0).add(V(...a.to)).applyMatrix4(chest), a.pole, D.up, D.fore, el, wr, u, f); K['arm' + k] = { s, sh, el, wr, u, f, h: dir(chest, a.h), n: dir(chest, a.n), k: a.k, hang: a.hang, fall: a.fall };
    const l = p['leg' + k], hip = V(s * D.hip, D.hipY, 0).applyMatrix4(pel), t = dir(go, l.t), z = dir(go, l.s), kn = hip.clone().addScaledVector(t, D.hipY - D.knee), an = kn.clone().addScaledVector(z, D.knee - D.ank); if (l.foot) bend(hip, V(0, D.hipY, 0).add(V(...l.foot)), l.pole, D.hipY - D.knee, D.knee - D.ank, kn, an, t, z); K['leg' + k] = { s, hip, kn, an, t, z, toe: l.toe || 0, lift: l.lift || 0, way: l.way, sole: l.sole, front: V(Math.sin(s * (l.toe || 0) * 0.5), 0, 1).addScaledVector(t, -t.z).normalize() }; }
  return K;
}
// rings of a garment round the trunk: [height, half width, half depth, how far forward]
export const loftOf = (K, rows, o = {}) => loft(rows.map(([y, a, b, z = 0]) => { const c = K.at(V(0, y, z)); return { c, x: K.at(V(a, y, z)).sub(c), z: K.at(V(0, y, z + b)).sub(c), e: o.e || 2.25, k: o.k }; }));
const bent = (a, b, c) => [a, a.clone().lerp(b, 0.5), a.clone().lerp(b, 0.90), b.clone().lerp(c, 0.10), b.clone().lerp(c, 0.5), c];
export const armF = (K, a, r, n = 14) => limb(bent(a.sh, a.el, a.wr), r, a.n.clone().multiplyScalar(-1).addScaledVector(V(0, 0, 1), 0.4).normalize(), n);
export const legF = (K, l, r, n = 16) => limb(bent(l.hip, l.kn, l.an), r, l.front, n);


// how the fingers are bent: at the knuckle, the middle, the tip; how far apart
export const CURL = { soft: [0.32, 0.12, 0.35, 0.02], reach: [0.05, 0.42, 0.30, 0.05], touch: [0.42, 0.62, 0.42, 0.05], pocket: [0.2, 0.1, 0.2, 0], open: [-0.05, 0.02, 0.05, 0.21], fist: [1.1, 1.3, 0.9, 0], loose: [0.70, 0.95, 0.60, 0], hold: [0.34, 0.50, 0.40, 0.03], flat: [0.06, 0.04, 0.02, 0.13] };
export function hand(b, K, a, col) {
  const S_ = a.s > 0 ? 'L' : 'R';
  const q = K.D.hand, d = a.h.clone().normalize(), n = a.n.clone().addScaledVector(d, -a.n.dot(d)).normalize(), side = V().crossVectors(d, n).normalize().multiplyScalar(-a.s), at = (f, s, u) => a.wr.clone().addScaledVector(d, f * q).addScaledVector(side, s * q).addScaledVector(n, u * q), [c0, c1, c2, fan] = CURL[a.k] || CURL.soft;      // (side: toward the thumb)
  const sd = side.dot(V().crossVectors(d, n)) > 0 ? 1 : -1, pal = loft([[0, 0.022, 0.017], [0.022, 0.029, 0.018], [0.05, 0.037, 0.016], [0.078, 0.036, 0.012], [0.090, 0.028, 0.006]].map(([f, w, h]) => ({ c: at(f, 0, 0), x: side.clone().multiplyScalar(w * q), z: n.clone().multiplyScalar(h * q), e: 2.6 }))); b.as('hand' + S_, () => b.surf(pal, 10, 6, { col }));
  for (let i = 0; i < 4; i++) { const s = 0.0265 - i * 0.0178, L = [0.066, 0.074, 0.069, 0.054][i] * q, r = [0.0080, 0.0083, 0.0079, 0.0069][i] * q, lay = d.clone().applyAxisAngle(n, -sd * (1.5 - i) * fan), axis = V().crossVectors(lay, n).normalize(); let v = lay.clone(), p = at(0.078, s, 0); const pts = [p.clone()]; [c0 * (1 + i * 0.12), c1 * (1 + i * 0.1), c2].forEach((c, j) => { v.applyAxisAngle(axis, c); p = p.clone().addScaledVector(v, L * [0.44, 0.31, 0.25][j]); pts.push(p); });
    b.as('finger' + S_ + i, () => b.surf(limb(pts, [[0, r], [0.6, r * 0.92], [0.93, r * 0.72], [1, r * 0.25]], n, 6), 6, 5, { col })); }
  const T = [at(0.018, 0.024, 0.004), at(0.042, 0.043, 0.012), at(0.066, 0.052, 0.020), at(0.090, 0.050, 0.026)]; b.as('thumb' + S_, () => b.surf(limb(T, [[0, 0.012 * q], [0.6, 0.0095 * q], [0.92, 0.0075 * q], [1, 0.002]], n, 7), 6, 7, { col }));
}
// a shoe: from the heel forward; top: how high it closes round the ankle
export function shoe(b, K, l, col, sole, { top = 0.05, w = 0.040 } = {}) {
  const L = K.D.foot, f = V(Math.sin(l.s * l.toe), 0, Math.cos(l.toe)), x = V(Math.cos(l.toe), 0, -Math.sin(l.s * l.toe)), dn = l.lift, up = V(0, 1, 0), g = f.clone().multiplyScalar(Math.cos(dn)).addScaledVector(up, -Math.sin(dn)), v = V().crossVectors(g, x).normalize(), o = l.an.clone().addScaledVector(v, -K.D.ank), P = (t, h) => o.clone().addScaledVector(g, (t - 0.27) * L).addScaledVector(v, h);
  const rows = [[0, 0.030, 0.6, 0.030], [0.05, 0.062, 0.8, 0.034], [0.20, 0.075, 0.95, 0.040], [0.38, 0.072, 0.92, 0.036], [0.55, 0.056, 1.02, 0.030], [0.75, 0.044, 1.10, 0.024], [0.92, 0.034, 0.86, 0.018], [1.0, 0.018, 0.35, 0.010]]; b.surf(loft(rows.map(([t, h, a]) => ({ c: P(t, h * 0.5 + 0.010), x: x.clone().multiplyScalar(w * a), z: v.clone().multiplyScalar(h * 0.5), e: 2.7 }))), 12, 8, { col });
  b.surf(loft(rows.map(([t, , a]) => ({ c: P(t * 1.01 - 0.005, 0.009), x: x.clone().multiplyScalar(w * a * 1.07 + 0.002), z: v.clone().multiplyScalar(0.0095), e: 3.4 }))), 12, 7, { col: sole, line: false });
  if (top > 0.05) b.surf(loft([[0.05, 0.043], [0.09, 0.042], [top, 0.045], [top + 0.004, 0.038]].map(([h, r]) => ({ c: P(0.25, h), x: x.clone().multiplyScalar(r), z: g.clone().multiplyScalar(r * 1.12) }))), 12, 4, { col });
}

