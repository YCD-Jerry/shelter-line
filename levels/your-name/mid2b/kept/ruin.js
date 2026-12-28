// What a piece of the comet left of the town: the gate she stood under broken off, houses pushed over and sunk into the slope,
// poles down with their wires, the lane broken at its edges, and what people put up afterwards so that nobody goes in there.
// It stands along the same way as the town of the festival (places.js 'feast'): the gate is the same gate.
//   ruin(W, b0, b1, { H, gate })     H(x, z): the ground (what gone() gives back), gate: the beat at which the gate stood
import * as THREE from 'three';
import { Kit, craft, box, tube, once, canvasTex, METAL, PAINT as FLAT } from 'models/core.js';
import { makeHouse, makeUtilityPole, makeTrafficCone } from 'models/street.js';
import { makeBoulder } from 'models/rocks.js';
import { midline, rng, PI, TAU } from 'places/land.js';

const RED = 0xc04a34, PALE = 0x7c5a4c, BLACK = 0x4a3a38;
// a post snapped off: a round shaft that ends in splinters
function post(k, h, r, seed) {
  const R = rng(seed); k.add(new THREE.CylinderGeometry(r * 0.93, r, h, 18), RED, FLAT, 0, h / 2, 0); k.add(new THREE.CylinderGeometry(r * 1.18, r * 1.24, 1.5, 18), BLACK, FLAT, 0, 0.75, 0);
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, q = r * (0.3 + 0.55 * R()), l = 0.5 + 1.5 * R(); k.add(new THREE.ConeGeometry(0.16 + 0.12 * R(), l, 4), i % 3 ? 0xb08a68 : PALE, FLAT, Math.cos(a) * q, h + l / 2 - 0.1, Math.sin(a) * q, { rx: 0.2 * (R() - 0.5), rz: 0.2 * (R() - 0.5) }); }
}
const geo = (name, make, fall = 0.15) => craft(once('ruin ' + name, () => { const k = new Kit(9); make(k); return k.geo(fall); }));
// a trestle, striped yellow and black, with a lamp on it
const STRIPES = () => once('ruin stripes', () => new THREE.MeshStandardMaterial({ roughness: 0.7, map: canvasTex(256, 32, (g) => { g.fillStyle = '#e8b81c'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#23211f'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 16, 32); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } }) }));
function trestle() {
  const g = new THREE.Group(); g.add(geo('trestle', (k) => { for (const s of [-1, 1]) for (const f of [-1, 1]) k.add(tube([[s * 1.15, 0, f * 0.42], [s * 1.0, 1.25, 0]], 0.045, 2, 6), 0xd8a21a, METAL); k.add(new THREE.SphereGeometry(0.13, 10, 8), 0xd8402c, FLAT, 0.9, 1.4, 0); }, 0));
  const bar = new THREE.Mesh(once('ruin bar', () => new THREE.BoxGeometry(2.7, 0.3, 0.06)), STRIPES()); bar.position.y = 1.06; const low = bar.clone(); low.position.y = 0.58; bar.castShadow = low.castShadow = true; g.add(bar, low); g.name = 'keep out'; return g;
}
export function* ruin(W, b0, b1, { H, gate }) {
  const L = midline(b0, b1, { w: 4 }), r = rng(31), put = (o, b, s, { y = 0, ry = 0, rx = 0, rz = 0, k = 1, solid = false } = {}) => { const q = L.bank(b, s), g = new THREE.Group(); o.rotation.set(rx, 0, rz); o.scale.setScalar(k); g.add(o); g.name = o.name; g.userData.hangs = 'sunk in the ground'; return W.add(g, q.x, q.z, { y: H(q.x, q.z) + y, ry: q.ry + ry, solid }); };
  // the gate: one post still up, the other snapped, its beam across the slope
  const up = geo('post standing', (k) => { post(k, 11.4, 0.82, 4); k.add(box(5.2, 0.8, 0.62, 0.05), RED, FLAT, 1.6, 8.9, 0, { rz: -0.05 }); }), stub = geo('post snapped', (k) => post(k, 3.1, 0.82, 7)), beam = geo('beam', (k) => { k.add(tube([[-9.8, 0.75, 0], [-5, 0.12, 0], [0, 0, 0], [4.6, 0.1, 0]], 0.62, 16, 10), RED, FLAT); k.add(tube([[-10.2, 1.7, 0], [-5, 1.02, 0], [0, 0.9, 0], [4.9, 1.0, 0]], 0.5, 16, 10), BLACK, FLAT); });
  up.name = stub.name = beam.name = 'the broken gate'; put(up, gate, -9.0, { rz: 0.05, rx: 0.04 }); put(stub, gate, 8.6, { rz: -0.12 }); put(beam, gate + 0.9, 13.5, { ry: 0.75, rz: -0.22, y: 0.5 }); yield;
  // houses: only the roofs are left above the ground, at all angles
  for (const [b, s, ry, rx, rz, y, i] of [[gate - 2.2, 15.5, 1.9, 0.10, 0.34, -1.8, 0], [gate + 1.6, 19, 0.7, -0.28, -0.2, -2.0, 3], [gate + 4.3, 14.5, 2.5, 0.2, -0.36, -1.7, 1], [gate - 0.6, 28, 1.2, 0.3, 0.12, -1.9, 5], [gate + 6.4, 25, 0.2, -0.16, 0.3, -1.9, 2], [gate + 3.0, -17, 1.4, 0.16, 0.26, -1.5, 4]]) { const o = makeHouse({ seed: 2 + i, style: i, floors: 1, light: false }); o.name = 'a house, pushed over'; put(o, b, s, { ry, rx, rz, y }); } yield;
  // poles, and their wires on the ground
  const wire = []; for (const [b, s, rx, rz] of [[gate - 1.6, 10.6, 0.1, -0.42], [gate + 2.6, 11.4, -0.3, 0.5], [gate + 5.4, 10.8, 0.2, -0.3], [gate + 1.0, -12.4, -0.1, -0.55]]) { const o = makeUtilityPole({ seed: 1 }); o.name = 'a pole, down'; put(o, b, s, { rx, rz, y: -0.3 }); if (s > 0) wire.push(L.bank(b, s + (rz < 0 ? 4 : -3))); }
  { const c = wire[0], k = new Kit(2); for (let i = 1; i < wire.length; i++) for (const d of [0, 0.7]) { const p = wire[i - 1], q = wire[i], Q = []; for (let j = 0; j <= 14; j++) { const t = j / 14, x = p.x + (q.x - p.x) * t + d + Math.sin(t * 9 + i) * 0.8, z = p.z + (q.z - p.z) * t + d; Q.push([x - c.x, H(x, z) + 0.12 + 7.6 * Math.pow(Math.abs(2 * t - 1), 3.2), z - c.z]); } k.add(tube(Q, 0.035, 28, 4), 0x23262e, FLAT); } const o = craft(k.geo(0)); o.name = 'wires, down'; W.add(o, c.x, c.z); }
  // the lane: plates of asphalt heaved up along its edges, boulders that came down with it
  const plate = geo('plate', (k) => { k.add(box(2.6, 0.34, 1.9, 0.04), 0x6c6f76, FLAT, 0, 0, 0); k.add(box(2.5, 0.3, 1.8, 0.04), 0x8a7a66, FLAT, 0.05, -0.3, 0.04); }), PL = []; plate.name = 'broken asphalt';
  for (let b = b0 + 1; b < b1; b += 0.42) for (const s of [-1, 1]) { if (r() < 0.45) continue; const at = s * (5.4 + r() * 1.7), q = L.bank(b, at); if (W.gap(q.x, q.z) < 2.6) continue; const o = plate.clone(); o.scale.set(0.6 + r() * 0.6, 1, 0.6 + r() * 0.7); PL.push(o); o.rotation.set((r() - 0.5) * 0.7, 0, s * (0.12 + r() * 0.4)); const g = new THREE.Group(); g.add(o); g.name = o.name; W.add(g, q.x, q.z, { y: 0.02 + 0.2 * r(), ry: q.ry + (r() - 0.5), solid: true }); }
  for (let i = 0; i < 16; i++) { const s = (r() < 0.75 ? 1 : -1) * (9.5 + r() * 11), q = L.bank(b0 + 1 + r() * (b1 - b0), s), o = makeBoulder({ size: 0.8 + 1.6 * r() ** 2, lies: 'moss', seed: 1 + i % 5 }); W.add(o, q.x, q.z, { y: H(q.x, q.z) - 0.3, ry: r() * TAU }); } yield;
  // afterwards: trestles and cones along both sides, tape from one to the next
  const T = []; for (let b = b0 + 0.9, i = 0; b < b1 - 0.6; b += 1.05, i++) for (const s of [-1, 1]) { const q = L.bank(b + (s > 0 ? 0 : 0.5), s * 5.3); if (W.gap(q.x, q.z) < 2.4) { T.push([s, null]); continue; } if ((i + (s > 0)) % 3 === 2) W.add(makeTrafficCone({ seed: i }), q.x, q.z, { solid: true }); else W.add(trestle(), q.x, q.z, { ry: q.ry + PI / 2 + (r() - 0.5) * 0.3, solid: true }); T.push([s, q]); }
  const k = new Kit(3), o0 = L.bank(b0, 0); for (const s of [-1, 1]) { const Q = T.filter(t => t[0] === s).map(t => t[1]); for (let i = 1; i < Q.length; i++) { const p = Q[i - 1], q = Q[i]; if (!p || !q) continue; const N = 10; for (let j = 0; j < N; j++) { const a = j / N, e = (j + 1) / N, y = (t) => 1.12 - 0.36 * 4 * t * (1 - t), x0 = p.x + (q.x - p.x) * a, x1 = p.x + (q.x - p.x) * e, z0 = p.z + (q.z - p.z) * a, z1 = p.z + (q.z - p.z) * e, l = Math.hypot(x1 - x0, z1 - z0); k.add(new THREE.BoxGeometry(0.02, 0.1, l), j % 2 ? 0xd8402c : 0xf2efe6, FLAT, (x0 + x1) / 2 - o0.x, (y(a) + y(e)) / 2, (z0 + z1) / 2 - o0.z, { ry: Math.atan2(x1 - x0, z1 - z0), rx: -Math.atan2(y(e) - y(a), l) }); } } }
  const tape = craft(k.geo(0)); tape.name = 'tape'; W.add(tape, o0.x, o0.z); yield;
}
