// One city, two streets, a row of trees between them. He runs in this one, she in the next, and they are always one
// crossing apart. The trees between them go through a whole year: blossom, leaf, red leaf, snow.
import * as THREE from 'three';
import { Kit, craft, box, mesh, rng, held, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { midline, corners, ring, PI, TAU, S2 } from 'places/land.js';
import { way } from 'places/way.js';
import { wetMat, ASPHALT, PAVING, towers, stripes, birds } from 'places/city.js';
import { shop, gable, SHOPS } from 'places/shops.js';
import { crowd } from 'places/folk.js';
import { motes } from 'places/air.js';
import { reflects } from 'engine/mirror.js';
import { band } from './band.js';

export const ACROSS = 11.5;                                  // the next street: moved by (-ACROSS, ACROSS), as level.js moves her line
const SIDE = ACROSS / S2, MID = SIDE / 2;
// a signal for whoever crosses: one lamp on, one off
function signal() {
  const g = new THREE.Group(), k = new Kit(3); k.add(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 10), 0x59636f, METAL, 0, 2.3, 0); k.add(box(0.62, 1.3, 0.4, 0.06), 0x2c343e, METAL, 0, 4.1, 0.1); for (const y of [4.42, 3.82]) k.add(box(0.6, 0.07, 0.3, 0.02), 0x2c343e, METAL, 0, y + 0.27, 0.36); g.add(craft(k.geo(0)));
  const u = held({ go: false }), lamp = (y, on, c, off) => { const m = held(new THREE.MeshBasicMaterial({ color: new THREE.Color(...(on ? c : off)) })), o = mesh(new THREE.CircleGeometry(0.21, 18), m, 0, y, 0.31, false); g.add(o); return (v) => m.color.setRGB(...(v ? c : off)); };
  const red = lamp(4.42, false, [3.4, 0.35, 0.25], [0.16, 0.05, 0.05]), green = lamp(3.82, true, [0.3, 2.6, 1.7], [0.04, 0.14, 0.11]); g.name = 'signal'; g.userData.stop = (v) => { u.go = v; red(v); green(!v); }; return g;
}
const YEAR = [
  { name: 'spring', trees: () => [M.makeCherry({ seed: 1, far: true }), M.makeCherry({ seed: 3, far: true })], size: 0.78, fall: [0xffc9dc, 0xffb4cf, 0xffe0ea], n: 260 },
  { name: 'summer', trees: () => [M.makeTree({ seed: 2, height: 5.4, style: 'round', far: true }), M.makeTree({ seed: 5, height: 5.0, style: 'round', far: true })], size: 0.86, fall: [0x8fb84a], n: 24 },
  { name: 'autumn', trees: () => [M.makeTree({ seed: 3, height: 5.4, style: 'round', far: true, colors: { leaf: 0xd8482a } }), M.makeTree({ seed: 4, height: 5.2, style: 'round', far: true, colors: { leaf: 0xf0a62a } })], size: 0.86, fall: [0xe0562c, 0xf0a62a, 0xc83c28], n: 230 },
  { name: 'winter', trees: () => [M.makeBareTree({ seed: 2, height: 5.6 }), M.makeBareTree({ seed: 4, height: 5.2 })], size: 0.9, fall: [0xf4f8ff, 0xe4ecf8], n: 340, flat: 1.9 },
];

export function* twin(W, B0, B1, { seed = 33 } = {}) {
  const L = midline(B0, B1, { w: 2 }), r = rng(seed), c = L.mid((B0 + B1) / 2), part = (B1 - B0) / 4, seen = [], half = (b) => b >= B0 && b < B1 ? Math.floor((b - B0) / part) : b < B0 ? 0 : 3;
  const g = mesh(new THREE.PlaneGeometry(520, 520).rotateX(-PI / 2), wetMat(ASPHALT, { colour: 0x5c6678, wet: 0.42, name: 'twin' }), 0, 0, 0, false); g.name = 'street'; W.add(g, c.x, c.z);
  way(W, B0 - 2.5, B1 + 6, { kind: 'city', y: 0.03 }); for (const o of way(W, B0, B1, { kind: 'asphalt', tint: 0x7c8494, inlay: false, y: 0.026, name: 'her way' })) { o.position.x -= ACROSS; o.position.z += ACROSS; } yield;
  // ---- the pavements outside; between the streets a long bed for the trees, broken where one can cross
  const slab = wetMat(PAVING, { colour: 0xa9a7a6, wet: 0.3, name: 'twin pavement' }), out = SIDE + 8.8; band(W, L, B0 - 8, B1 + 10, [[-60, 0.24], [-9.15, 0.24], [-8.8, 0.2], [-8.8, 0]], slab, { name: 'pavement' }); band(W, L, B0 - 8, B1 + 10, [[out, 0], [out, 0.2], [out + 0.35, 0.24], [out + 60, 0.24]], slab, { name: 'pavement' });
  const cross = [B0, B0 + part, B0 + 2 * part, B0 + 3 * part, B1], soil = new THREE.MeshStandardMaterial({ color: 0x5d6b46, roughness: 1 }), kerb = new THREE.MeshStandardMaterial({ color: 0xc9cbd0, roughness: 0.8 });
  for (let i = 1; i < cross.length; i++) { const a = cross[i - 1] + 0.75, e = cross[i] - 0.75; band(W, L, a, e, [[MID - 1.05, 0], [MID - 1.05, 0.34], [MID - 0.8, 0.34], [MID - 0.8, 0.3]], kerb, { name: 'kerb' }); band(W, L, a, e, [[MID + 0.8, 0.3], [MID + 0.8, 0.34], [MID + 1.05, 0.34], [MID + 1.05, 0]], kerb, { name: 'kerb' }); band(W, L, a, e, [[MID - 0.8, 0.3], [MID + 0.8, 0.3]], i === 4 ? new THREE.MeshStandardMaterial({ color: 0xe8eef8, roughness: 0.9 }) : soil, { name: 'bed' }); for (const b of [a, e]) { const q = L.bank(b, MID); W.add(craft(box(2.1, 0.34, 0.2, 0.05), {}), q.x, q.z, { y: 0.17, ry: q.ry }); } }
  { const S = []; for (const b of cross) { const m = L.mid(b), t = Math.atan2(m.dx, m.dz); for (let i = 0; i < 25; i++) { const q = L.bank(b, -8 + i * (SIDE + 16) / 24); S.push([q.x, q.z, 0.62, 5.2, t]); } } W.add(stripes(S), 0, 0, { y: 0.02 }); } yield;
  // ---- the year
  const LEAF = new THREE.CircleGeometry(0.17, 5).scale(0.7, 1, 1).rotateX(-PI / 2), FM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  for (let s = 0; s < 4; s++) { const Y = YEAR[s], T = Y.trees(), at = [[], []], a = B0 + s * part, put = (b, q, k) => { const p = L.bank(b, q); if (W.gap(p.x, p.z) < 2.2 || !W.clear(p.x, p.z, { hw: 2.1 * k, H: 5.2 * k, low: 1.6 })) return; at[at[0].length > at[1].length ? 1 : 0].push([p.x, 0.26, p.z, r() * TAU, k]); };
    for (let b = a + 1.1; b < a + part - 0.7; b += 1.5) put(b, MID + (r() - 0.5) * 0.3, Y.size * (0.92 + r() * 0.16)); for (let b = a + (s ? 0.4 : -4); b < a + part + (s === 3 ? 6 : 0); b += 2.4) { put(b + r() * 0.5, -10.6, Y.size * 1.1); put(b + 0.8 + r() * 0.5, out + 1.8, Y.size * 1.1); }
    T.forEach((t, i) => { if (at[i].length) seen.push(...W.many(t, at[i])); });
    // what has fallen, thickest under them
    const n = Y.n, im = new THREE.InstancedMesh(LEAF, FM, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), z = new THREE.Vector3(), col = new THREE.Color(); for (let i = 0; i < n; i++) { const b = a + r() * part, u = r() + r() + r() - 1.5, side = r() < 0.6 ? MID + u * 5 : r() < 0.5 ? -9 + u * 3 : out + u * 3, p = L.bank(b, side), k = (Y.flat || 1) * (0.7 + r() * 0.7), h = Math.abs(side - MID) < 1 ? 0.33 : side < -9.1 || side > out + 0.3 ? 0.28 : 0.045; im.setMatrixAt(i, m.compose(v.set(p.x, h + r() * 0.015, p.z), q.setFromEuler(e.set((r() - 0.5) * 0.25, r() * TAU, (r() - 0.5) * 0.25)), z.setScalar(k))); im.setColorAt(i, col.set(Y.fall[Math.floor(r() * Y.fall.length)])); } im.name = 'fallen ' + Y.name; im.receiveShadow = true; im.computeBoundingSphere(); W.add(im); yield; }
  // ---- before the first houses on the left: a little park at the corner, all in blossom, benches under it
  { const C = [M.makeCherry({ seed: 1, far: true }), M.makeCherry({ seed: 3, far: true })], at = [[], []], done = []; for (let i = 0; i < 260 && done.length < 24; i++) { const p = L.bank(B0 - 5 + r() * 11, -13 - r() * 34), k = 0.95 + r() * 0.35; if (done.some(o => Math.hypot(o[0] - p.x, o[1] - p.z) < 5.6) || !W.clear(p.x, p.z, { hw: 2.6 * k, H: 5.4 * k, low: 1.6 })) continue; done.push([p.x, p.z]); at[i % 2].push([p.x, 0.26, p.z, r() * TAU, k]); } C.forEach((t, i) => { if (at[i].length) seen.push(...W.many(t, at[i])); });
    const lawn = new THREE.MeshStandardMaterial({ color: 0x86a860, roughness: 1 }); band(W, L, B0 - 8, B0 + 7, [[-60, 0.27], [-14.5, 0.27], [-14.5, 0.24]], lawn, { name: 'lawn' }); } yield;
  // ---- the houses outside both streets, the towers behind them
  const spots = Array.from({ length: SHOPS }, () => []), ends = []; let k = seed, shut = false; for (const [s, front] of [[-1, 13.2], [1, SIDE + 13.4]]) for (let b = B0 - 7; b < B1 + 14;) { const v = (k = (k * 5 + 3) % 97) % SHOPS, [w, h, d] = shop(v).userData.size, step = (w + 0.15) / 8.57 * 1.12, q = L.bank(b + step / 2, s * (front + d / 2)); b += step; if (W.clear(q.x, q.z, { hw: w / 2, hd: d / 2, H: h, ry: q.ry + PI / 2 })) { const at = [q.x, 0.24, q.z, q.ry + (s < 0 ? -PI / 2 : PI / 2)]; spots[v].push(at); if (!shut) ends.push([v, s, at]); shut = true; } else shut = false; }
  for (let v = 0; v < SHOPS; v++) seen.push(...W.many(shop(v), spots[v])); for (const [v, s, at] of ends) W.many(gable(v, s), [at]); yield;
  const T = []; for (const [q0, step, lo, hi] of [[30, 3.1, 26, 50], [52, 3.8, 40, 78], [84, 5, 54, 118]]) for (const s of [-1, 1]) for (let b = B0 - 9; b < B1 + 18; b += step * (0.8 + r() * 0.4)) { const w = 10 + r() * 6 + q0 * 0.07, h = lo + (hi - lo) * Math.pow(r(), 1.5), q = L.bank(b, s * (q0 + w / 2 + r() * 6) + (s > 0 ? SIDE : 0)); if (s < 0 && b < B0 + 6 && q0 < 80) continue; if (W.clear(q.x, q.z, { hw: w * 0.75, H: h })) T.push([q.x, q.z, w, w * (0.8 + r() * 0.5), h, L.bank(b, 0).ry]); }
  for (let i = 0; i < 30; i++) { const s = (r() - 0.5) * 230, q = L.bank(B1 + 14 + r() * 26, s); if (s < -16 || s > SIDE + 16) T.push([q.x, q.z, 13 + r() * 9, 13 + r() * 9, 36 + r() * 76, q.ry]); } seen.push(towers(W, T, { lit: 0.03, seed, shadow: false })); yield;
  const F = []; for (let i = 0; i < 64; i++) { const right = r() < 0.5, b = B0 - 1 + r() * (B1 - B0 + 8), q = L.bank(b, right ? out + 0.9 + r() * 1.6 : -10 - r() * 1.6); if (W.gap(q.x, q.z) > 1.9) F.push([q.x, q.z, q.ry + (r() < 0.5 ? 0 : PI), r() < 0.8 ? 0.8 : 0, 0.8 + r() * 0.1]); } seen.push(...crowd(W, F, { seed, y: 0.24, wear: 'town' }));
  // ---- the signals: green for the one of them, red for the other, at every crossing
  for (const b of cross.slice(1, 4)) { const s = signal(), q = L.bank(b - 0.9, MID); W.add(s, q.x, q.z, { ry: q.ry + PI, y: 0.3, solid: [0.5, 0.5] }); W.at(b - 1.6, () => s.userData.stop(true)); W.at(b + 3, () => s.userData.stop(false)); }
  reflects(W, seen, B0, B1);
  const pink = motes(W, { colour: 0xffd4e2, seed: 5, size: 0.17, op: 0.95, drift: [0.9, -0.5, 0.5], shape: 'petal', add: false, n: 120 }), TINT = [0xffd4e2, 0xd8f0b0, 0xf08a4a, 0xffffff].map(q => new THREE.Color(q)), t = new THREE.Color(); W.each((b) => { const u = Math.min(3, Math.max(0, (b - B0) / part - 0.5)), i = Math.min(2, Math.floor(u)); pink.tint(t.copy(TINT[i]).lerp(TINT[i + 1], u - i)); });
  corners(B0 + 0.4, B1).forEach((q, i) => { const o = ring(W, q.x, q.z, { R: 7, colour: 0xeaf4ff, power: 0.7 }), p = q.ahead(3.1), fly = i % 5 === 3 ? birds(W, p.x, p.z, { seed: i + 1, n: 7 }) : null; W.onTap(q.beat, () => { o.go(); pink.burst(q.x, 0.4, q.z, 20); if (fly) fly.fly(); }); });
}
