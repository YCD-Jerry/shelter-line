// Who is seen between the third and the last song, and moves: he, and an older colleague of his.
// They wear the clothes of duo.js, but on the bones of rig.js, so that they can lie, sit up, walk and turn round.
//
//   const o = alive(HIM_AT_DAWN, { live: [[0, 'lie'], [2.6, 'sit', { over: 2.6 }]], bind: 'rest', beat: 1 });  W.each(b => o.userData.play(b))
//   HIM_AT_DAWN   dark jacket, grey trousers, no cord round his wrist any more: he gave it back
//   HIM_LATER     grey suit, blue tie, a bag across his back
//   COLLEAGUE     long wavy brown hair, a pale belted coat, dark stockings; on the ring finger of her left hand a ring
import { V, TAU, loft, limb } from 'places/ink.js';
import { S, mix, loftOf, legF, hand, shoe } from 'places/body.js';
import { SHE, HE, LOOKS, trousers, jacket, arms, coatOf, shoe as duoShoe } from 'places/duo.js';
import { head, his, mane, fringe, edge, skinOf } from 'places/heads.js';

const side = (s) => s > 0 ? 'L' : 'R';
// ---- clothes that know nothing of bones: every piece goes, as a whole, to the part of the body it lies nearest to
const near = (p, a, b) => { const d = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / d.lengthSq())); return p.distanceTo(d.multiplyScalar(t).add(a)); };
function sorted(b, K, f) {
  const D = K.D, inv = K.skull.clone().invert(), was = {}, part = (P) => {
    const c = V(); P.forEach(p => c.add(p)); c.multiplyScalar(1 / P.length); const h = c.clone().applyMatrix4(inv); if (h.y > 0.012 && Math.hypot(h.x, h.z) < 0.16) return 'skull';
    for (const a of [K.armL, K.armR]) { const s = side(a.s), n = P.length, far = P.filter(p => p.clone().sub(a.wr).dot(a.h) > -0.004 && p.distanceTo(a.wr) < 0.24).length; if (far > n * 0.6) return 'hand' + s; if (P.reduce((m, p) => m + Math.min(near(p, a.sh, a.el), near(p, a.el, a.wr)), 0) / n < 0.075 && c.clone().sub(K.at(V(0, c.y, 0))).x * a.s > 0.05) return 'arm' + s; }
    for (const l of [K.legL, K.legR]) { const s = side(l.s); if (c.distanceTo(l.an) < 0.13) return 'foot' + s; if (c.y < D.hipY - 0.1 && P.reduce((m, p) => m + Math.min(near(p, l.hip, l.kn), near(p, l.kn, l.an)), 0) / P.length < 0.11) return 'leg' + s; }
    return c.y > D.neck - 0.03 && Math.abs(c.x) < 0.07 ? 'neck' : 'trunk'; };
  for (const k of ['surf', 'line', 'lock']) { was[k] = b[k]; b[k] = function (...a) { const n = this.P.length / 3, r = was[k].apply(this, a); if (this.belongs && this.P.length / 3 > n) { const P = []; for (let i = n; i < this.P.length / 3; i++) P.push(V(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2])); const q = part(P); for (let i = n; i < this.belongs.length; i++) this.belongs[i] = q; } return r; }; }
  f(); for (const k in was) delete b[k];
}
const wear = (look) => (b, K) => sorted(b, K, () => look(b, K));

// ---- how he lies, sits up and looks
const limbs = (o) => ({ lean: 0, side: 0, twist: 0, head: [0, 0, 0], ...o });
const hang = (s, o = {}) => ({ u: [s * 0.13, -1, 0.0], f: [s * 0.03, -1, 0.16], h: [0, -1, 0.1], n: [-s, 0, 0], k: 'soft', ...o }), stood = (s, z = 0, toe = 0.12) => ({ t: [s * 0.03, -1, 0.02 + z], s: [s * 0.01, -1, -0.03 + z * 0.4], toe });
const ground = (s, foot, pole, lift = 0.0) => ({ t: [0, 0, 1], s: [0, -1, 0], foot, pole, toe: 0.2, lift });
const HIS = {
  // on his back, one knee up, the left arm thrown out, the right hand on his chest
  lie: limbs({ tip: -1.50, lean: 0.05, head: [0.10, 0.30, 0.10], armL: { u: [0.95, -0.35, -0.10], f: [0.75, 0.55, -0.06], h: [0.6, 0.8, 0], n: [0, 0, 1], k: 'soft' }, armR: { u: [-0.42, -1, 0.10], f: [0.75, 0.20, 0.42], h: [0.95, 0.1, 0.05], n: [0, 0, -1], k: 'soft' }, legL: { t: [0.10, -1, 0.02], s: [0.10, -1, -0.02], toe: 0.3, lift: -1.35 }, legR: { t: [-0.10, -0.78, 0.62], s: [-0.02, -0.72, -0.70], toe: 0.1, lift: 0.0 } }),
  // sitting on the ground, looking out
  sit: limbs({ tip: -0.10, lean: 0.34, head: [-0.10, 0, 0], armL: { u: [0.42, -1, -0.42], f: [0.10, -1, -0.12], h: [0.45, -0.2, 0.9], n: [0, -1, 0.1], k: 'soft' }, armR: { u: [-0.25, -0.75, 0.62], f: [0.15, -0.10, 1], h: [0.1, -0.35, 1], n: [0.2, -1, 0], k: 'soft' }, legL: ground(1, [0.15, 0.02, 0.76], [0.35, 1, 0.1], -0.45), legR: ground(-1, [-0.12, -0.02, 0.50], [-0.25, 1, 0.2]) }),
  // the right hand comes up before his face, closed
  palm: limbs({ tip: -0.10, lean: 0.38, head: [0.32, -0.12, 0], armL: { u: [0.42, -1, -0.42], f: [0.10, -1, -0.12], h: [0.45, -0.2, 0.9], n: [0, -1, 0.1], k: 'soft' }, armR: { u: [0, -1, 0], f: [0, 0, 1], at: [-0.125, 0.40, 0.30], pole: [-1, -0.8, 0], h: [0.10, 1, 0.24], n: [0.18, 0.28, -1], k: 'fist' }, legL: ground(1, [0.15, 0.02, 0.76], [0.35, 1, 0.1], -0.45), legR: ground(-1, [-0.12, -0.02, 0.50], [-0.25, 1, 0.2]) }),
  stand: limbs({ lean: 0.01, head: [0.02, 0, 0], armL: hang(1), armR: hang(-1), legL: stood(1, 0.06, 0.2), legR: stood(-1) }),
  after: limbs({ lean: 0.01, twist: 0.05, head: [0.03, 0.10, 0], armL: hang(1), armR: hang(-1), legL: stood(1, 0.06, 0.2), legR: stood(-1) }),
  look: limbs({ lean: 0.05, head: [0.46, -0.16, 0], armL: hang(1), armR: { u: [-0.10, -1, 0.18], f: [0.22, 0.42, 1], h: [0.24, 0.55, 0.8], n: [0.10, 0.85, -0.55], k: 'touch' }, legL: stood(1, 0.06, 0.2), legR: stood(-1) }),
};
HIS.open = { ...HIS.palm, head: [0.36, -0.12, 0], armR: { ...HIS.palm.armR, k: 'open' } };
const jeans = [0x6c6a74, 0x9c97a4], boot = [0x3c3638, 0x817478], dark = [0x17151a, 0x3f3a3c];
// (his own hands: those of body.js, whose fingers have joints)
const bare = (b, K) => { for (const a of [K.armL, K.armR]) hand(b, K, a, K.D.skin); };
const dawn = (b, K) => { sorted(b, K, () => { trousers(b, K, jeans, { wide: 0.070, low: 0.02 }); for (const l of [K.legL, K.legR]) duoShoe(b, K, l, boot, dark, { w: 0.049, top: 0.12 }); jacket(b, K); head(b, K, 'him'); his(b, K); }); bare(b, K); };
export const HIM_AT_DAWN = { id: 'he at dawn', D: HE, draw: dawn, poses: HIS, pictures: true, skin: (m = 'calm') => skinOf('him', m), size: [0.6, 1.75, 0.6] };
export const HIM_LATER = { id: 'he, years later', D: HE, draw: wear((b, K) => LOOKS.him.suit(b, K)), poses: HIS, pictures: true, skin: (m = 'calm') => skinOf('him', m), size: [0.6, 1.75, 0.6] };

// ---- the colleague
const HAIR = [0x6e4636, 0xa8704c], COAT = [0xb9a48c, 0xf2e2c8], BELT = [0x8c7660, 0xcdb394], KNIT = [0x6a2c3a, 0xa04a54], TIGHTS = [0x28242c, 0x4a4450], HEEL = [0x2c2024, 0x5c4444], RING = [0xf4e2b0, 0xfffbe8], INK = 0x1c1a24;
function colleague(b, K) {
  const D = K.D, l0 = D.leg, y0 = D.waist;
  for (const l of [K.legL, K.legR]) { b.as('leg' + side(l.s), () => b.surf(legF(K, l, [[0, l0 * 1.06, l0 * 1.1], [0.2, l0 * 0.92, l0 * 0.95], [0.4, l0 * 0.66], [0.6, l0 * 0.60], [0.74, l0 * 0.66, l0 * 0.74], [0.9, l0 * 0.44, l0 * 0.48], [1, l0 * 0.42, l0 * 0.48]]), 14, 20, { col: TIGHTS })); b.as('foot' + side(l.s), () => shoe(b, K, l, HEEL, [0x171214, 0x3a2c2c], { top: 0.10, w: 0.036 })); }
  b.surf(loftOf(K, [[D.hipY + 0.13, 0.100, 0.080], [D.hipY + 0.02, 0.128, 0.100], [D.hipY - 0.06, 0.110, 0.088], [D.hipY - 0.085, 0.03, 0.04]]), 16, 5, { col: TIGHTS, line: false });
  // under the coat something wine-red shows at the throat
  b.surf(loftOf(K, D.torso.slice(3).map(([y, a, c]) => [y, a + 0.002, c + 0.002])), 24, 10, { col: KNIT, line: false });
  // the coat above the belt, its lapels, its sleeves
  sorted(b, K, () => coatOf(b, K, COAT, [[y0 - 0.010, 0.120, 0.098], [y0 + 0.02, 0.121, 0.098], [y0 + 0.07, 0.130, 0.104], [1.10, 0.138, 0.110], [1.17, 0.146, 0.113], [1.225, 0.145, 0.103], [1.262, 0.136, 0.086], [1.290, 0.108, 0.072], [1.312, 0.082, 0.064]], { gap: 0.002, deep: 1.10, arm: [[0, 1.40, 1.75], [0.2, 1.66], [0.42, 1.52], [0.62, 1.46], [0.88, 1.32], [1, 1.36]], lapel: COAT }));
  // the belt, tied, and below it the coat falls in soft folds to under the knee: a ring of strings
  const bf = loftOf(K, [[y0 - 0.024, 0.122, 0.101], [y0 - 0.020, 0.127, 0.106], [y0 + 0.016, 0.127, 0.106], [y0 + 0.020, 0.122, 0.101]]); b.surf(bf, 24, 4, { col: BELT }); b.lock([V(0.02, y0, 0.108), V(0.035, y0 - 0.10, 0.128), V(0.045, y0 - 0.22, 0.135)].map(p => p.applyMatrix4(K.pel)), 0.034, 0.006, V(0, 0, 1), { col: BELT, start: 0.8, fat: 0.95, n: 6 });
  const len = 0.52, skirt = (u, v) => { const th = u * TAU, w = 0.012 * S(0.08, 0.9, v) * Math.sin(th * 9 + 0.6); return V(Math.cos(th) * (mix(0.121, 0.160, S(0, 0.40, v)) + 0.040 * v * v + w), y0 - 0.012 - v * len, Math.sin(th) * (mix(0.099, 0.132, S(0, 0.40, v)) + 0.046 * v * v + w)).applyMatrix4(K.pel); };
  b.as('skirt', () => { b.surf(skirt, 72, 8, { col: COAT }); b.line(skirt, [[0.235, 0.02], [0.238, 0.5], [0.232, 0.99]], 0.005, { col: INK, n: 12, blunt: true }); b.line(skirt, [[0.75, 0.55], [0.75, 0.8], [0.75, 0.99]], 0.004, { col: INK, n: 8 }); for (const u of [0.08, 0.42]) b.line(skirt, [[u, 0.16], [u + 0.015, 0.24], [u + 0.02, 0.34]], 0.004, { col: INK, n: 6 }); b.line(skirt, Array.from({ length: 13 }, (_, i) => [i / 12, 0.955]), 0.003, { col: INK, n: 40, blunt: true }); }, { on: 'pel', ring: Array.from({ length: 16 }, (_, i) => [0.10, 0.40, 0.70, 1].map(v => skirt(i / 16, v))) });
  // her hands; the ring
  for (const a of [K.armL, K.armR]) hand(b, K, a, D.skin);
  { const a = K.armL, q = D.hand, d = a.h.clone().normalize(), n = a.n.clone().addScaledVector(d, -a.n.dot(d)).normalize(), s = V().crossVectors(d, n).normalize().multiplyScalar(-1), p = a.wr.clone().addScaledVector(d, 0.097 * q).addScaledVector(s, -0.0091 * q); b.as('fingerL2', () => { b.surf(limb([p, p.clone().addScaledVector(d, 0.0055)], [[0, 0.0098 * q], [1, 0.0098 * q]], n, 2), 14, 1, { col: RING }); b.surf((u, v) => { const t = u * TAU, r = 0.0042 * Math.sin(v * Math.PI); return p.clone().addScaledVector(d, 0.003 + Math.sin(t) * r).addScaledVector(s, Math.cos(t) * r).addScaledVector(n, -0.0105 - 0.004 * Math.cos(v * Math.PI)); }, 6, 4, { col: [0xe8f4ff, 0xffffff] }); }); }
  b.as('skull', () => head(b, K, 'grown', { lips: [0xb4545a, 0xd06c6c] }));
}
// long hair in broad waves, parted at the side; it swings from the head
function herHair(b, K) {
  let q; b.as('skull', () => { q = colleagueHead(b, K); }); const { h, T, r } = q, strip = (c) => (u, v) => [c + u * 0.16, 0.66 - 0.60 * v, 2];
  const wave = (x, y, z, ph, a = 0.013) => { const k = S(0.06, -0.10, y); return T(x + a * k * Math.sin(y * 34 + ph), y, z + a * 0.8 * k * Math.cos(y * 34 + ph)); };
  const strand = (x0, z0, x1, z1, y1, w, ph, o = {}) => { const P = Array.from({ length: 9 }, (_, i) => { const t = i / 8, y = mix(0.06, y1, t), e = S(0, 0.5, t); return wave(mix(x0, x1, e), y, mix(z0, z1, e), ph); }); b.lock(P, w, w * 0.45, V(P[4].x - T(0, 0, 0).x, 0, P[4].z - T(0, 0, 0).z).normalize(), { col: HAIR, start: 0.75, fat: 0.8, n: 18, mid: h.mid, soft: 0.45, tex: strip(r()), edge: 0x2a1a16, line: true, ...o }); };
  const spine = [[0, 0.05, -0.096], [0, -0.06, -0.122], [0, -0.18, -0.132], [0, -0.32, -0.128]].map(p => T(...p));
  b.as('hair', () => { const sheet = loft(Array.from({ length: 12 }, (_, i) => { const t = i / 11, y = mix(0.10, -0.30, t), w = mix(0.084, 0.092, S(0, 0.6, t)) * (1 - 0.5 * S(0.8, 1, t)), c = T(0, y, mix(-0.050, -0.100, S(0, 0.6, t))), e = 1 + 0.07 * Math.sin(y * 34); return { c, x: T(w * e, y, 0).sub(T(0, y, 0)), z: T(0, y, mix(0.056, 0.034, t) * e).sub(T(0, y, 0)), e: 2.3 }; })); b.surf(sheet, 22, 22, { col: HAIR, mid: h.mid, soft: 0.3, tex: (u, v) => [u * 3, 0.66 - 0.60 * v, 2] });
    for (let i = 0; i < 11; i++) { const a = (i - 5) / 5; strand(a * 0.066, -0.094 + a * a * 0.03, a * 0.094, -0.128 + a * a * 0.045, -0.31 - 0.05 * r(), 0.036 + 0.010 * r(), i * 1.1); } }, { on: 'skull', pts: spine });
  for (const s of [1, -1]) { const root = [[s * 0.080, 0.06, 0.000], [s * 0.094, -0.06, 0.018], [s * 0.096, -0.16, 0.050], [s * 0.088, -0.26, 0.064]].map(p => T(...p)); b.as('lock' + side(s), () => { strand(s * 0.080, 0.004, s * 0.092, 0.058, -0.26, 0.046, s, {}); strand(s * 0.086, -0.030, s * 0.106, 0.018, -0.24, 0.044, s + 1.4); strand(s * 0.080, -0.055, s * 0.104, -0.040, -0.28, 0.044, s + 2.8); }, { on: 'skull', pts: root }); }
}
function colleagueHead(b, K) { let s0 = 41; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, h = mane(b, K, HAIR, edge([[0, 0.158], [0.095, 0.150], [0.140, 0.090], [0.20, 0.040], [0.25, 0.0], [0.5, 0.0]])); fringe(b, h, r, 'grown', HAIR); for (const s of [1, -1]) { const u = (d) => 0.25 - s * d; h.lay([[u(0.120), 0.200, -0.004], [u(0.165), 0.150, 0.008], [u(0.186), 0.095, 0.010], [u(0.190), 0.040, 0.008]], 0.050, { start: 0.7, fat: 0.7, n: 9 }); } return { h, T: h.to, r }; }
const HERS = {
  stand: limbs({ lean: 0.01, head: [0.02, 0, 0.03], armL: hang(1, { u: [0.20, -1, 0.02] }), armR: hang(-1, { u: [-0.16, -1, 0.02] }), legL: stood(1, 0.05, 0.2), legR: stood(-1) }),
  // the left hand up beside her face, open, its back to us or its palm: a small goodbye
  bye: limbs({ lean: -0.02, side: -0.02, head: [0.02, 0.05, 0.10], armL: { u: [0.42, -0.85, 0.42], f: [0.16, 1, 0.34], h: [0.05, 1, 0.10], n: [-0.15, 0, 1], k: 'open' }, armR: hang(-1, { u: [-0.16, -1, 0.02] }), legL: stood(1, 0.05, 0.2), legR: stood(-1) }),
};
export const COLLEAGUE = { id: 'the colleague', D: SHE, draw(b, K) { colleague(b, K); herHair(b, K); }, poses: HERS, pictures: true, skin: (m = 'smile') => skinOf('grown', m), size: [0.6, 1.62, 0.6] };
