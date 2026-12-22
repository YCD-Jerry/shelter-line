// The city, twice: the first morning in somebody else's life (tokyo), and a spring eight years on (after). Just after rain
// both times: the street holds the sky, the towers hold it too, and the wires cut it into pieces. Bright: glass and
// puddles. Quiet: the towers' feet in haze. One accent: umbrellas; later the red rail of the stairs, and blossom.
import * as THREE from 'three';
import { tween, held, mesh, Kit, craft, box, METAL, PAINT as FLAT, tube, rbox } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeUtilityPole, makeVendingMachine, makeStreetLamp, makeCornerMirror, makeHouse, makeGardenWall, makeTrafficCone } from 'models/street.js';
import { makeBench } from 'models/play.js';
import { midline, corners, ring, rng, wave, posAt, PI, TAU, smooth, lerp, clamp, S2 } from './land.js';
import { wetMat, ASPHALT, PAVING, towers, train, wires, stripes, umbrella, birds, glassMat } from './city.js';
import { motes } from './air.js';
import { P } from '../engine/path.js';

// what both have: the wet street, its pavements, towers in ranks on both sides, haze between them
function* street(W, B0, B1, { seed, lit = 0.03, stretch = 1 }) {
  const r = rng(seed), L = midline(B0, B1, { w: 4 }), c = L.mid((B0 + B1) / 2);
  const g = mesh(new THREE.PlaneGeometry(520, 520).rotateX(-PI / 2), wetMat(ASPHALT, { colour: 0x8b95a4, wet: 0.72, name: 'street' }), 0, 0, 0, false); g.name = 'street'; W.add(g, c.x, c.z); yield;
  // the pavement: both sides, a kerb the light catches
  for (const s of [-1, 1]) { const P0 = [], U = [], I = [], n = Math.round((B1 - B0 + 26) * 2); for (let i = 0; i <= n; i++) { const b = B0 - 12 + i * 0.5; [[10.2, 0], [10.2, 0.22], [10.5, 0.24], [60, 0.24]].forEach(([q, y]) => { const p = L.bank(b, s * q); P0.push(p.x, y, p.z); }); if (i < n) for (let j = 0; j < 3; j++) { const a = i * 4 + j; s > 0 ? I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5) : I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); q.setIndex(I); q.computeVertexNormals(); const o = mesh(q, wetMat(PAVING, { colour: 0xb6bcc6, wet: 0.42, name: 'pavement' }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'pavement'; W.add(o, 0, 0); } yield;
  // towers: the first rank close enough to be cut off by the picture's edge, two more behind it, hazier
  const T = []; for (const [q0, step, hmin, hmax] of [[24, 2.7, 16, 34], [44, 3.6, 30, 64], [78, 5, 46, 100]]) for (const s of [-1, 1]) for (let b = B0 - 9; b < B1 + 16; b += step * (0.8 + r() * 0.4)) { const w = 9 + r() * 5 + q0 * 0.07, h = lerp(hmin, hmax, Math.pow(r(), 1.5)), q = L.bank(b, s * (q0 + w / 2 + r() * 6)); if (!W.clear(q.x, q.z, { hw: w * 0.75, H: h })) continue; T.push([q.x, q.z, w, w * (0.8 + r() * 0.5), h, L.bank(b, 0).ry]); }
  for (let i = 0; i < 26; i++) { const b = B1 + 14 + r() * 26, s = (r() - 0.5) * 230, q = L.bank(b, s); if (Math.abs(s) < 17) continue; T.push([q.x, q.z, 13 + r() * 9, 13 + r() * 9, 40 + r() * 70, q.ry]); }
  towers(W, T, { lit, seed }); yield; return { r, L };
}
const crossing = (L, b, { n = 9, w = 0.62, len = 4.2, off = 0 } = {}) => { const m = L.mid(b), t = Math.atan2(m.dx, m.dz); return Array.from({ length: n }, (_, i) => { const q = L.bank(b, (i - (n - 1) / 2) * 1.35 * (w / 0.62)); return [q.x + m.dx * off, q.z + m.dz * off, w, len, t]; }); };
const poles = (W, L, list, y0 = 0.24) => { const pts = [[], []]; for (const [b, s] of list) { const q = L.bank(b, s); if (W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 0.9, H: 9.2, y: y0 })) continue; const o = makeUtilityPole({ seed: 1 }); W.add(o, q.x, q.z, { y: y0, ry: q.ry, solid: [0.8, 0.8] }); pts[s < 0 ? 0 : 1].push([q.x, 8.1, q.z]); } return pts; };

export function* tokyo(W) {
  const { r, L } = yield* street(W, 40, 60, { seed: 40, lit: 0.05 });
  W.add(stripes([...crossing(L, 42.6), ...crossing(L, 48.4, { n: 13, w: 0.8, len: 6 }), ...crossing(L, 55.4)]), 0, 0, { y: 0.02 });
  { const S = []; for (let b = 38; b < 62; b += 0.62) for (const s of [-9.6, 9.6]) { const q = L.bank(b, s); S.push([q.x, q.z, 0.16, 3.0, q.ry]); } W.add(stripes(S, { op: 0.8, name: 'kerb line' }), 0, 0, { y: 0.018 }); } yield;
  // the railway over the end of the street, and trains on it both ways
  const e = L.bank(65.5, 0), k = new Kit(2); k.add(box(210, 1.6, 9, 0.05), 0xb4bec8, FLAT, 0, 8.2, 0); for (const s of [-1, 1]) k.add(box(210, 1.1, 0.3, 0.04), 0xd6dee6, FLAT, 0, 9.5, s * 4.4); for (let i = -7; i <= 7; i++) if (Math.abs(i) > 0) k.add(box(2, 8, 3, 0.1), 0xa4aeb8, FLAT, i * 14, 4, 0); const br = craft(k.geo(0.1, 4)); br.name = 'railway bridge'; W.add(br, e.x, e.z, { ry: e.ry });
  const dx = Math.cos(e.ry), dz = -Math.sin(e.ry); [[2, 1, 41, 40], [-2, -1, 47, 44], [2, 1, 54, 42]].forEach(([o, s, at, v], i) => { const t = train({ cars: 5, band: i % 2 ? 0xf08a3c : 0x4fae5c }); W.add(t, e.x, e.z, { y: 9.1, ry: e.ry + s * PI / 2 }); const nx = Math.sin(e.ry), nz = Math.cos(e.ry); W.each((b) => { const d = s * ((b - at) * v - 60); t.visible = Math.abs(d) < 190; t.position.x = e.x + dx * d + nx * o; t.position.z = e.z + dz * d + nz * o; }); }); yield;
  // poles and wires: across the light, over the way
  const [a, b] = poles(W, L, [[39.5, -11.6], [43, -11.6], [46.6, -11.6], [50.2, -11.6], [54, -11.6], [57.6, -11.6], [61, -11.6], [41, 11.6], [45, 11.6], [49, 11.6], [52.6, 11.6], [56.4, 11.6], [60, 11.6]]); W.add(wires([a, b, a.map(p => [p[0], p[1] - 0.7, p[2]]), b.map(p => [p[0], p[1] - 0.7, p[2]]), ...a.slice(1, -1).map((p, i) => b[i + 1] ? [p, b[i + 1]] : [p, p])], { sag: 0.7 })); yield;
  // the pavements: machines that hum, planters, lamps, a mirror on the corner; umbrellas put down since the rain stopped
  const put = (o, b, s, ry = 0, opt = {}) => W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, s), ry: L.bank(b, s).ry + (s < 0 ? -PI / 2 : PI / 2) + ry, room: 1.2, reach: 3, y: () => 0.24, maybe: true, ...opt });
  [[41.6, -12.4, 0], [41.9, -12.6, 1], [51.4, 12.6, 2], [51.8, 12.6, 0]].forEach(([b, s, v]) => put(makeVendingMachine({ variant: v, seed: v }), b, s)); [[44.6, -12.2], [47.4, 12.4], [53, -12.2], [57.6, 12.4]].forEach(([b, s], i) => put(M.makePlanter({ seed: i + 1 }), b, s)); [[43.6, 11.4], [48.2, -11.4], [54.8, 11.4], [59, -11.4]].forEach(([b, s]) => put(makeStreetLamp({}), b, s)); put(makeCornerMirror({}), 46.2, 11.4, 0.4); put(makeBench({ seed: 2 }), 50, -13, 0); [[56.6, -11.2], [57, -11.4]].forEach(([b, s]) => put(makeTrafficCone({}), b, s));
  for (let i = 0; i < 9; i++) { const b = 40 + i * 2.5 + r(), s = (i % 2 ? 1 : -1) * (15 + r() * 3); put(M.makeTree({ seed: 1 + i % 5, height: 6.6, style: 'round' }), b, s, 0, { room: 4 }); } yield;
  // ---- the answers: a ring through the puddle, and an umbrella, or birds
  const C = corners(40.5, 60), col = [0xe8604c, 0x4c8fd8, 0xf2b84a, 0xf4f6fa, 0x5fae8c, 0xe88aa6];
  const air = motes(W, { colour: 0xffffff, seed: 2, size: 0.07, op: 0.5, drift: [0.2, -0.1, 0.1] });
  C.forEach((q, i) => { const o = ring(W, q.x, q.z, { R: 7, colour: 0xeaf4ff, power: 0.7, y: 0.035 }), p = q.ahead(3.1), fly = i % 4 === 3 && birds(W, p.x, p.z, { seed: i + 1, n: 8 }); let u = null; if (!fly) { u = umbrella({ colour: col[i % 6], seed: i + 1 }); if (!W.group([[u, 0, 0, i]], 0, 0, 0, { spot: p, room: 1.1, reach: 1.6, maybe: true })) u = null; } W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.2, q.z, 12); if (u) u.userData.react(); else if (fly) fly.fly(); }); });
}

export function* after(W) {
  const { r, L } = yield* street(W, 160, 180, { seed: 160, lit: 0.03 });
  const air = motes(W, { colour: 0xffd4e2, seed: 5, size: 0.17, op: 0.95, drift: [0.9, -0.5, 0.5], shape: 'petal', add: false, n: 190 });
  // cherry trees along both pavements, their crowns leaning into the picture from its edges
  const T = []; for (let b = 158; b < 186; b += 2.3) for (const s of [-1, 1]) { const q = L.bank(b + r(), s * (13.5 + r() * 2.5)), k = 1.25 + r() * 0.25; if (b > 175 && s > 0) continue; if (W.gap(q.x, q.z) < 4 || !W.clear(q.x, q.z, { hw: 3.6 * k, H: 5.7 * k, y: 0.24 })) continue; T.push([q.x, 0.2, q.z, r() * TAU, k]); } W.many(M.makeCherry({ seed: 1 }), T.filter((_, i) => i % 2)); W.many(M.makeCherry({ seed: 3 }), T.filter((_, i) => !(i % 2))); yield;
  W.add(stripes([...crossing(L, 162.8), ...crossing(L, 169)]), 0, 0, { y: 0.02 });
  const [a, b] = poles(W, L, [[159.4, -11.6], [163, -11.6], [166.8, -11.6], [170.6, -11.6], [174.4, -11.6], [161, 11.6], [165, 11.6], [169, 11.6], [173, 11.6]]); W.add(wires([a, b], { sag: 0.7 })); yield;
  // ---- the stairs at the end, red rails on both sides: the line comes to rest at the foot of them, a step short of the other
  const E = posAt(180), up = Math.PI / 4, st = new Kit(9), N = 16; for (let i = 0; i < N; i++) st.add(box(15, 0.42 * (i + 1), 0.86, 0.02), i % 2 ? 0xc6cad2 : 0xd4d8de, FLAT, 0, 0.21 * (i + 1), i * 0.84); st.add(box(15, 0.42 * N, 14, 0.02), 0xccd0d8, FLAT, 0, 0.21 * N, N * 0.84 + 6.6); for (const s of [-1, 1]) st.add(box(1.1, 0.42 * N + 2, N * 0.84 + 14, 0.05), 0xb0b6c0, FLAT, s * 8.0, 0.21 * N - 0.8, N * 0.42 + 6);
  const stairs = craft(st.geo(0.15, 1)); stairs.name = 'stairs'; W.add(stairs, E.x + 5.2, E.z + 5.2, { ry: up });
  const rl = new Kit(10), run = (x) => { const y0 = 1.9, top = 0.42 * N; rl.add(tube([[x, 0.1, -1.0], [x, y0, -0.9], [x, y0 + 0.05, -0.6], [x, y0 + top, N * 0.84 - 0.6], [x, y0 + top + 0.02, N * 0.84 + 9]], 0.11, 60, 8), 0xe2392a, METAL); rl.add(tube([[x, 0.95, -0.9], [x, 0.98, -0.6], [x, 0.98 + top, N * 0.84 - 0.6], [x, 0.98 + top, N * 0.84 + 9]], 0.07, 60, 8), 0xe2392a, METAL); for (let i = 0; i <= 7; i++) { const z = -0.5 + i * 1.9; rl.add(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 8), 0xd23226, METAL, x, 0.5 * z + 1.1, z); } }; run(-6.6); run(6.6); run(0); const rails = craft(rl.geo(0)); rails.name = 'red rails'; rails.userData.hangs = 'on the stairs'; W.add(rails, E.x + 5.2, E.z + 5.2, { ry: up }); yield;
  // trees and houses at the top of the stairs, against the sky
  const f = (u, v) => [E.x + 5.2 + S2 * (u + v), E.z + 5.2 + S2 * (u - v)]; for (const [u, v, k] of [[19, -9, 1.5], [22, 10, 1.6], [28, -3, 1.4]]) { const [x, z] = f(u, v); W.add(M.makeCherry({ seed: 2 }), x, z, { y: 0.42 * N, ry: u }).scale.setScalar(k); } yield;
  const put = (o, b, s, opt = {}) => W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, s), ry: L.bank(b, s).ry + (s < 0 ? -PI / 2 : PI / 2), room: 1.2, reach: 3, y: () => 0.24, maybe: true, ...opt }); [[162, 12.4], [167.6, -12.4]].forEach(([b, s], i) => put(makeVendingMachine({ variant: i }), b, s)); [[164.6, -12.4], [171.6, 12.6]].forEach(([b, s]) => put(makeBench({ seed: 1 }), b, s)); [[160.6, 11.6], [166, 11.4], [172, -11.4]].forEach(([b, s]) => put(makeStreetLamp({}), b, s));
  corners(160.5, 180).forEach((q, i) => { const o = ring(W, q.x, q.z, { R: 7, colour: 0xfff0f6, power: 0.7, y: 0.035 }), p = q.ahead(2.6), fly = i % 5 === 2 && birds(W, p.x, p.z, { seed: i + 4, n: 7 }); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 26); if (fly) fly.fly(); }); });
}
