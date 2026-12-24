// The thing in the middle of the bowl: a great slab of rock, split off and fallen against its other half, so that there is a
// dark way in underneath; and on top of the split a very old tree, wider than it is high, its roots down over the stone, a
// straw rope with white paper round it. The same one stands beside the way by day and far below at dusk.
//
//   shintai({ hour })     hour: 'summer' (green)   'autumn' (gone to bronze and gold)   'rain' (dark, blue-green)
//             light: true   a quarter of the triangles, for its image in the water (engine/mirror.js) or for far away
//
// Built in its own directions, u to the right, y up, v toward whoever comes along the way (+x +z), and turned at the end.
import * as THREE from 'three';
import { Kit, craft, tube, box, CLOTH, PAPER, mesh, once, rng, clamp, smooth, lerp, TAU, setWind } from 'models/core.js';
import { Acc, blob, sprigs, leafMat, barkMat } from 'models/plants.js';
import { rockFinish, crackGeo } from 'models/rocks.js';

const { sin, cos, hypot, abs, max, min, pow, PI } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the stone: hewn blocks, each a handful of planes [nx, ny, nz, how far out]
// at: where; turn: [round z (it leans), round y]. A block is inside where the high power mean of the distances is under 1
const WEAR = 26, blocks = (L) => L.map(b => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, b.turn[1], b.turn[0], 'YZX')).setPosition(...b.at); return { ...b, pl: b.pl.map(([x, y, z, d]) => { const l = hypot(x, y, z); return [x / l, y / l, z / l, d]; }), m, inv: m.clone().invert() }; });
const BLOCKS = blocks([
  // the fallen slab, in two lengths side by side: low on the left, its upper end on the other block
  { at: [-3.35, 2.75, 1.25], turn: [0.60, 0.10], seg: 44, pl: [[0.02, 1, 0.06, 0.86], [0, -1, 0, 0.84], [1, 0.22, 0.1, 4.3], [-1, 0.1, 0.12, 4.7], [-0.16, 0.05, 1, 1.72], [0, 0, -1, 1.5], [-0.72, 0.4, 0.6, 3.5], [0.5, 0.72, 0.5, 2.95], [0.1, 0.72, 0.72, 1.62], [0.75, -0.2, 0.66, 3.6]] },
  { at: [-3.75, 2.75, -1.6], turn: [0.66, -0.06], seg: 40, pl: [[-0.03, 1, -0.05, 0.98], [0, -1, 0, 0.95], [1, 0.1, -0.1, 4.6], [-1, 0.16, -0.1, 4.2], [0, 0, 1, 1.42], [0.1, 0.05, -1, 1.7], [-0.7, 0.45, -0.6, 3.2], [0.1, 0.7, -0.75, 1.8]] },
  // the half that stands: a foot and a broken-off head on it
  { at: [2.7, 0.95, 0.1], turn: [0.05, -0.12], seg: 40, pl: [[0, 1, 0, 1.3], [0, -1, 0, 1.6], [1, 0.16, 0.1, 3.3], [-1, 0.06, 0.05, 2.75], [0.12, 0.1, 1, 3.0], [0, 0.06, -1, 3.1], [0.72, 0.1, 0.7, 3.4], [-0.6, 0.1, 0.8, 3.15], [0.5, 0.8, 0.45, 2.6], [0.6, 0.1, -0.8, 3.3]] },
  { at: [2.25, 3.2, -0.45], turn: [-0.13, 0.2], seg: 38, pl: [[0.10, 1, 0.05, 1.25], [0, -1, 0, 1.2], [1, 0.3, 0.05, 2.75], [-1, 0.0, 0.1, 2.35], [0.06, 0.22, 1, 2.35], [0, 0.1, -1, 2.4], [0.66, 0.35, 0.72, 2.6], [-0.55, 0.3, 0.8, 2.5], [0.55, 0.85, 0.1, 2.1]] },
  // behind, closing the hollow
  { at: [-0.7, 1.7, -3.1], turn: [0.0, 0.3], seg: 30, pl: [[-0.1, 1, 0.1, 2.3], [0, -1, 0, 2.4], [1, 0.1, 0, 3.4], [-1, 0.2, 0, 3.2], [0, 0.1, 1, 1.5], [0, 0.2, -1, 1.7], [0.6, 0.5, -0.6, 2.4], [-0.6, 0.5, -0.6, 2.6]] },
  // the jamb on the left that holds the slab up, and the step before the hollow
  { at: [-3.9, 0.45, 2.5], turn: [0.08, 0.5], seg: 26, pl: [[0.1, 1, 0.1, 0.95], [0, -1, 0, 1.3], [1, 0.1, 0, 1.5], [-1, 0.2, 0, 1.6], [0, 0.2, 1, 1.15], [0, 0, -1, 1.2], [0.7, 0.4, 0.6, 1.4], [-0.6, 0.4, 0.7, 1.5]] },
  { at: [-1.15, -0.05, 2.75], turn: [0.02, 0.12], seg: 22, pl: [[0.02, 1, 0.03, 0.30], [0, -1, 0, 0.7], [1, 0.1, 0, 1.25], [-1, 0.1, 0, 1.3], [0, 0.1, 1, 0.75], [0, 0, -1, 0.8], [0.7, 0.2, 0.7, 1.15], [-0.7, 0.2, 0.7, 1.2]] },
  { at: [-1.3, -0.35, 0.3], turn: [0, 0.05], seg: 24, pl: [[0.0, 1, 0.02, 0.42], [0, -1, 0, 0.5], [1, 0, 0, 1.9], [-1, 0, 0, 2.2], [0, 0, 1, 2.3], [0, 0, -1, 2.3]] },
]);

// (dark: how much of the light is gone at a point, 0..1; here in the hollow under the slab)
const hollow = (p) => 0.82 * smooth((2.6 - hypot(p.x + 1.1, (p.y - 1.0) * 0.8, (p.z - 0.6) * 0.8)) / 1.6);
function hewn(b, k, thin = 1, dark = hollow) {
  const g = new THREE.SphereGeometry(1, Math.round(b.seg * thin), Math.round(b.seg * 0.6 * thin)), P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3), n = V(0, 0, 0), p = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let s = 0, best = -9, id = 0; n.set(0, 0, 0);
    b.pl.forEach((q, j) => { const d = (x * q[0] + y * q[1] + z * q[2]) / q[3]; if (d > best) { best = d; id = j; } if (d > 0) { s += pow(d, WEAR); const w = pow(d, WEAR - 1) / q[3]; n.x += q[0] * w; n.y += q[1] * w; n.z += q[2] * w; } });
    const R = pow(s, -1 / WEAR); p.set(x * R, y * R, z * R).applyMatrix4(b.m); n.normalize().transformDirection(b.m); P.setXYZ(i, p.x, p.y, p.z); N.setXYZ(i, n.x, n.y, n.z);
    // light where it faces up, dark toward the ground and in the hollow under the slab
    const t = (0.70 + 0.16 * clamp(p.y / 4) + 0.20 * n.y) * (0.93 + 0.14 * ((id * 0.618 + k * 0.37) % 1)) * (1 - dark(p)) * lerp(0.7, 1, smooth((p.y + 0.4) / 1.3)); C[i * 3] = t; C[i * 3 + 1] = t * 0.99; C[i * 3 + 2] = t; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g;
}
const _q = V(0, 0, 0), inside = (x, y, z, B = BLOCKS) => B.some(b => { _q.set(x, y, z).applyMatrix4(b.inv); let s = 0; for (const q of b.pl) { const d = (_q.x * q[0] + _q.y * q[1] + _q.z * q[2]) / q[3]; if (d > 0) s += pow(d, WEAR); if (s > 1) return false; } return true; });
const topOf = (x, z, from = 7, B = BLOCKS) => { if (inside(x, from, z, B)) return from; for (let y = from; y > -0.3; y -= 0.12) if (inside(x, y, z, B)) return y + 0.06; return -0.3; };

const STONE = () => once('shintaistone', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0xd2c6b2, vertexColors: true, roughness: 0.95 }), { dust: 0x8f9a62, dustK: 0.34, crack: 0x4a463e, bump: 1.25, size: 5.2, low: 1.3 }));

// ---------------------------------------------------------------- the wood: ribbed, as a trunk is that has grown over its own roots
// a limb through pts; rad(t) how thick; rib: how deep the furrows; the ribs wind a little
function limb(A, pts, rad, { n = 9, per = 5, rib = 0.14, wind = 0.6, ph = 0, u = 2, lit = 1 } = {}) {
  if (A.light) { if (n < 9) return; n = 6; per = 3; } const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), S = max(2, (pts.length - 1) * per), F = c.computeFrenetFrames(S, false), L = c.getLength(), base = A.count, p = V(0, 0, 0), q = V(0, 0, 0);
  for (let s = 0; s <= S; s++) { const t = s / S, R = rad(t); c.getPointAt(t, p); for (let k = 0; k <= n; k++) { const a = k / n * TAU, w = sin(a * 4 + ph + t * wind * 6) * 0.6 + sin(a * 7 + ph * 2 - t * 5) * 0.4, f = 1 + rib * w, cs = cos(a), sn = sin(a), B = F.binormals[s], N = F.normals[s]; q.set(N.x * cs + B.x * sn, N.y * cs + B.y * sn, N.z * cs + B.z * sn);
      A.p.push(p.x + q.x * R * f, p.y + q.y * R * f, p.z + q.z * R * f); A.n.push(q.x, q.y, q.z); A.u.push(k / n * u, t * L / 2.6); const m = clamp(q.y * 0.9 + 0.15) * smooth((8 - p.y) / 5), v = lit * (1.0 + 0.26 * w) * (0.80 + 0.30 * clamp(q.y * 0.5 + 0.5)); A.c.push(v * (1 - 0.30 * m), v * (1 + 0.10 * m), v * (1 - 0.42 * m)); } }
  for (let s = 0; s < S; s++) for (let k = 0; k < n; k++) { const a = base + s * (n + 1) + k, b = a + n + 1; A.i.push(a, a + 1, b, a + 1, b + 1, b); } return c;
}

// the boughs, each a cloud of leaves of its own: [u, y, v, size, which limb carries it]. All over a low dome, wider than it is
// high, and then those that make it this tree and no other: a shoulder on the left, and to the right the long low limb that
// hangs out over the water
const FOOT = [0.85, 4.0, -0.55], FORK = V(1.3, 6.9, -0.4);
// how each main limb leaves the fork, and where it has got to when the boughs begin
const LIMBS = [[[0.9, 9.0, -0.9], [0.5, 12.0, -1.2]], [[2.7, 8.7, -0.8], [4.8, 11.0, -1.0]], [[3.6, 7.5, 0.2], [6.3, 8.0, 0.9], [9.0, 7.9, 1.1]], [[-0.4, 8.7, -0.8], [-3.0, 10.8, -1.2]], [[-1.1, 7.8, 0.4], [-3.7, 8.8, 1.1], [-6.6, 8.9, 0.8]], [[1.4, 8.4, 1.4], [1.2, 10.2, 3.4]]];
const PADS = (() => { const r = rng(41), L = [], N = 27; for (let i = 0; i < N; i++) { const h = 1 - 0.93 * pow((i + 0.5) / N, 0.92), a = i * 2.39996 + 0.7 + (r() - 0.5) * 0.35, q = Math.sqrt(1 - h * h), x = 0.7 + cos(a) * q * (9.4 + 0.9 * cos(a)) * (0.94 + r() * 0.12), z = -0.3 + sin(a) * q * 6.9 * (0.94 + r() * 0.12), y = 8.9 + h * 6.6 + (r() - 0.5) * 0.9; L.push([x, y, z, 1.95 + 0.95 * r() + 0.35 * h, h > 0.72 ? 0 : sin(a) > 0.75 ? 5 : cos(a) > 0 ? (h > 0.42 ? 1 : 2) : h > 0.42 ? 3 : 4]); }
  return L.concat([[11.9, 8.1, 0.5, 1.8, 2], [13.3, 6.9, 1.2, 1.25, 2], [10.6, 6.9, 2.6, 1.35, 2], [-10.6, 9.2, 1.0, 1.7, 4], [-8.9, 7.8, 2.9, 1.3, 4]]); })();

function tree(light) {
  return once('shintaitree' + (light ? 'light' : ''), () => {
    const r = rng(1207), wood = new Acc(), leaves = new Acc(), F = V(...FOOT); wood.light = light;
    limb(wood, [F.clone().add(V(-0.1, -1.2, 0)), F.clone().add(V(0, 0.3, 0)), V(1.0, 5.3, -0.65), V(1.25, 6.2, -0.45), FORK.clone().add(V(0.05, 0.7, 0))], (t) => 1.32 * (1 + 0.7 * Math.exp(-t * 7)) * (1 - 0.16 * t), { n: 26, per: 6, rib: 0.13, u: 5 });
    const arms = LIMBS.map((L, i) => limb(wood, [FORK.clone().add(V((L[0][0] - FORK.x) * 0.1, -1.0, (L[0][2] - FORK.z) * 0.1)), ...L.map(q => V(...q))], (t) => [0.62, 0.62, 0.60, 0.55, 0.60, 0.48][i] * (1 - 0.55 * t), { n: 12, per: 7, rib: 0.12, ph: i * 1.3, u: 3 }));
    // each bough by a branch from the limb that carries it, sinuous, never straight
    for (const [x, y, z, R, k] of PADS) { const c = arms[k]; let bt = 0.4, bd = 1e9; for (let t = 0.35; t <= 1; t += 0.05) { const q = c.getPointAt(t), d = hypot(q.x - x, (q.y - y) * 1.3, q.z - z) + (q.y > y ? 3 : 0); if (d < bd) { bd = d; bt = t; } } const a = c.getPointAt(bt), e = V(x, y - R * 0.15, z), m = a.clone().lerp(e, 0.45); m.y += 0.10 * a.distanceTo(e) * (r() < 0.6 ? 1 : -0.6); m.x += (r() - 0.5) * 0.9; m.z += (r() - 0.5) * 0.9; const w = [0.62, 0.62, 0.60, 0.55, 0.60, 0.48][k] * (1 - 0.55 * bt) * 0.8; limb(wood, [a, m, e], (t) => w * (1 - 0.8 * t) + 0.03, { n: 7, per: 5, rib: 0.06, u: 2, ph: x });
      for (let j = 0; j < 2; j++) { const g = r() * TAU, f = e.clone().add(V(cos(g) * R * 0.8, R * (0.1 + 0.3 * r()), sin(g) * R * 0.8)), h = m.clone().lerp(e, 0.5); limb(wood, [h, h.clone().lerp(f, 0.5).add(V(0, 0.2, 0)), f], (t) => w * 0.42 * (1 - 0.85 * t) + 0.02, { n: 5, per: 3, rib: 0, u: 1 }); } }
    // the roots: they run out over the stone, down its faces and into the ground
    for (let i = 0; i < 11; i++) { const a0 = i / 11 * TAU + (r() - 0.5) * 0.4, thick = i % 3 ? 0.30 + 0.16 * r() : 0.52 + 0.1 * r(), pts = []; let a = a0, x = F.x + cos(a) * 0.55, z = F.z + sin(a) * 0.55, y = F.y + 0.45; pts.push(V(x, y, z)); x = F.x + cos(a) * 1.25; z = F.z + sin(a) * 1.25; let turn = (r() < 0.5 ? -1 : 1) * (0.1 + 0.14 * r()), len = 0; const far = 5.5 + r() * 4;
      for (let s = 0; s < 40 && len < far; s++) { const h = topOf(x, z, min(6.5, y + 0.6)) + thick * 0.28; if (h > y - 0.75) { y = h; pts.push(V(x, y, z)); const st = 0.55; a += turn + (r() - 0.5) * 0.34; if (r() < 0.3) turn = -turn; x += cos(a) * st; z += sin(a) * st; len += st; } else { y -= 0.55; const o = thick * 0.35; pts.push(V(x + cos(a) * (o - 0.42), y, z + sin(a) * (o - 0.42))); len += 0.55; a += (r() - 0.5) * 0.2; } if (y < -0.1) break; } { const e = pts[pts.length - 1]; pts.push(V(e.x + cos(a) * 0.25, -1.0, e.z + sin(a) * 0.25)); }
      if (pts.length > 3) limb(wood, pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1), (t) => thick * (1.15 * Math.exp(-t * 3) + 0.62 * (1 - t) + 0.10), { n: 9, per: 4, rib: 0.12, ph: i, u: 2, lit: 0.94 }); }
    // the leaves: every bough light on top and dark beneath, and all of them darker toward the trunk
    const mid = V(0.8, 9.6, 0), cards = []; for (const [x, y, z, R] of PADS) {
      const c = V(x, y, z), rad = V(R * 1.2, R * 0.86, R * 1.2), m = V(x, y - R * 0.2, z), ao = (v, d) => { const h = (v.y - m.y) / rad.y, deep = clamp(hypot(v.x - mid.x, (v.z - mid.z) * 1.3) / 11); return clamp((0.74 + 0.46 * h) * (0.78 + 0.30 * deep) * (0.86 + 0.24 * clamp((v.y - 7) / 9)), 0.44, 1.24); };
      const bits = [[c, 0.80]]; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r() * 1.2, d = R * (0.66 + r() * 0.24); bits.push([V(x + cos(a) * d * 1.12, y - R * (0.02 + r() * 0.26), z + sin(a) * d), 0.44 + r() * 0.14]); }
      bits.forEach(([q, f], i) => { const B = R * f; blob(leaves, q, B, m, rad, ao, r, 0.68, false, light || i > 0); });
      const at = leaves.i.length; for (const [q, f] of bits) { const B = R * f; sprigs(leaves, q, B * 1.05, m, V(rad.x * 0.8, rad.y * 0.8, rad.z * 0.8), ao, r, 0.70, Math.round((9 + B * B * 17) * (light ? 0.3 : 1)), (0.98 + 0.12 * B) * (light ? 1.7 : 1)); } cards.push(...leaves.i.splice(at)); }
    // (the masses first, then the sprigs, every third of them ahead of the rest: its shadow is drawn from that much of it)
    const mass = leaves.i.length, first = [], rest = []; for (let i = 0; i < cards.length; i += 6) for (let k = 0; k < 6; k++) (i % 18 ? rest : first).push(cards[i + k]); for (const L of [first, rest]) for (const q of L) leaves.i.push(q);
    return { wood: wood.geo(), leaves: leaves.geo(true), shade: mass + first.length };
  });
}
// (the leaf's colours are what the sun finds in them: far from white, or the light behind them turns them to neon)
// its shadow from a part of it
const thrift = (m, count) => { let was = null; m.onBeforeShadow = (r, o, c1, c2, g) => { if (g.drawRange.count === 0) return; was = g.drawRange; g.drawRange = { start: 0, count }; }; m.onAfterShadow = (r, o, c1, c2, g) => { if (was) { g.drawRange = was; was = null; } }; return m; };
const LEAF = { summer: [0x47733a, 0x355f33, 0x5a8442, 0x6d9350], autumn: [0xa67c30, 0x8a5a2a, 0xc79638, 0xd6b04c], rain: [0x527d68, 0x456e5e, 0x628e78, 0x7aa48a] };

export function shintai({ seed = 1, mouth = false, hour = 'summer', light = false } = {}) {
  const g = new THREE.Group(), t = new THREE.Group(); g.name = 'rock with the tree'; t.rotation.y = -0.75 * PI; g.add(t);
  const stone = mesh(once('shintairock' + (light ? 'light' : ''), () => { const L = BLOCKS.map((b, k) => hewn(b, k, light ? 0.5 : 1)), r = rng(77); for (let i = 0; i < 15; i++) { const a = 0.5 + i / 15 * 5.3 + r() * 0.3 + PI / 2, R = 5.0 + r() * 2.6, k = 0.35 + 0.75 * r() ** 2, s = crackGeo(31 + i % 5, 12, 13), m = new THREE.Matrix4().compose(V(cos(a) * R * 1.05, k * 0.30, sin(a) * R * 0.86), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.5, r() * 6, r() * 0.5)), V(k * 1.3, k, k)); s.applyMatrix4(m); L.push(s); } return join(L); }), STONE()); stone.name = 'split rock'; t.add(stone);
  const T = tree(light), w = mesh(T.wood, barkMat(0xb5a68e)), l = mesh(T.leaves, leafMat(LEAF[hour] || LEAF.summer, 'small', { seed: 3, wind: [0.07, 18] })); w.name = 'old wood'; l.name = 'crown'; t.add(w, l);
  // the rope round the trunk, three strands laid together, tassels and folded paper hanging from it
  thrift(l, T.shade); if (light) return g;
  t.add(once2(() => { const k = new Kit(3), z = new Kit(4), cx = 1.08, cz = -0.58, y0 = 5.72, R = 1.56, q = (a, o, e = 0.17) => [cx + cos(a) * (R + e * cos(a * 9 + o)), y0 - 0.12 * sin(a) + e * sin(a * 9 + o), cz + sin(a) * (R + e * cos(a * 9 + o))]; for (const o of [0, 2.09, 4.19]) k.add(tube(Array.from({ length: 48 }, (_, i) => q(i / 48 * TAU, o)), 0.17, 78, 5, true), 0xd9c08a, CLOTH);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.35, x = cx + cos(a) * (R + 0.26), v = cz + sin(a) * (R + 0.26), ry = PI / 2 - a; for (let j = 0; j < 4; j++) z.add(box(0.30, 0.40, 0.03, 0.004), 0xfaf8f2, PAPER, x + (j % 2 ? 0.16 : -0.05) * -sin(a), y0 - 0.42 - j * 0.33, v + (j % 2 ? 0.16 : -0.05) * cos(a), { ry }); } const g2 = new THREE.Group(); g2.add(craft(k.geo(0.1)), craft(z.geo(0))); return g2; }));
  return g;
}
const once2 = (f) => { const p = once('shintairope', () => f().children.map(m => [m.geometry, m.material])), g = new THREE.Group(); for (const [a, b] of p) g.add(mesh(a, b)); g.name = 'straw rope'; return g; };
// several shapes with corners of their own made one
function join(L) { const P = [], N = [], C = [], I = []; for (const g of L) { const b = P.length / 3; for (const [k, o] of [['position', P], ['normal', N], ['color', C]]) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) o.push(a.getX(i), a.getY(i), a.getZ(i)); } for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
// for whatever else is of the same rock (door.js)
export { blocks, hewn, topOf, limb, join, STONE, LEAF };
