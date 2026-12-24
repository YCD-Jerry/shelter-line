// Tokyo, in four weathers: one city, seen on four days. The street holds the sky, the towers hold it too, and the wires cut
// it into pieces. Quiet: the towers' feet in haze. One accent a day: umbrellas, breath and snow, blossom, lit windows.
//
//   yield* tokyo(W, b0, b1, { time: 'rain' })    rain: bright, just after it   winter: a cold morning, thin snow
//                                                spring: cherry trees          night: lamps, wet asphalt
//     rail: false      no railway over the far end                seed       another row of houses
//     w   how far the street follows the way's own bends, in beats (5; 2 where a long straight stretch would run it under the pavement)
//   yield* stairs(W, b0, b1, { time: 'spring' })  the same street, that ends (at b1) at the foot of the long stairs with the
//     red rails; returns { up(u, v) }: metres up the hill and to the right, and { foot, HT }
//   What every street is made of, `street`, is here too, for a place of your own
import * as THREE from 'three';
import { tween, held, mesh, Kit, craft, box, METAL, PAINT as FLAT, tube, rbox } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeUtilityPole, makeVendingMachine, makeStreetLamp, makeCornerMirror, makeHouse, makeTrafficCone } from 'models/street.js';
import { makeBench } from 'models/play.js';
import { midline, corners, ring, rng, spread, wave, posAt, clock, K, PI, TAU, smooth, lerp, S2 } from './land.js';
import { wetMat, ASPHALT, PAVING, towers, train, wires, stripes, umbrella, birds } from './city.js';
import { motes } from './air.js';
import { groundMat } from '../engine/ground.js';
import { MPB, END } from '../engine/path.js';
import { reflects, double } from '../engine/mirror.js';
import { gable, shop, SHOPS } from './shops.js';
import { crowd } from './people.js';
import { someone, bow } from './touches.js';
import { way } from './way.js';

const DAY = {
  rain: { wet: 0.66, lit: 0.05, road: 0x636c7c, paving: 0xa9a7a6 },
  winter: { wet: 0.16, lit: 0.09, road: 0x565d6b, paving: 0x969ba6 },
  spring: { wet: 0.5, lit: 0.03, road: 0x636c7c, paving: 0xa9a7a6 },
  night: { wet: 0.72, lit: 0.42, road: 0x3c4356, paving: 0x5c6172, tone: 0.36 },
};

// what both have: the wet road, its pavements, the front row of shops, towers in ranks behind them, haze between them
const ROAD = 9.0, FRONT = 12.6;
export function* street(W, B0, B1, { seed, lit = 0.03, folk = 60, keep = null, hill = 0, wet = 0.66, road = 0x636c7c, paving = 0xa9a7a6, tone = 1, w = 5 }) {
  const r = rng(seed), L = midline(B0, B1, { w }), c = L.mid((B0 + B1) / 2), seen = [];
  const g = mesh(new THREE.PlaneGeometry(520, 520).rotateX(-PI / 2), wetMat(ASPHALT, { colour: road, wet, name: 'street' + road + wet }), 0, 0, 0, false); g.name = 'street'; W.add(g, c.x, c.z); way(W, B0, B1, { kind: 'city', y: 0.03 }); yield;
  // the pavement: both sides, a kerb the light catches, a gutter
  for (const s of [-1, 1]) { const P0 = [], I = [], C = [], n = Math.round(((B1 - B0) / K + 26) * 2); for (let i = 0; i <= n; i++) { const b = B0 + (i * 0.5 - 12) * K; [[ROAD, 0], [ROAD, 0.2], [ROAD + 0.34, 0.24], [ROAD + 0.35, 0.24], [60, 0.24]].forEach(([q, y], j) => { const p = L.bank(b, s * q); P0.push(p.x, y, p.z); const t = j < 3 ? 1.35 : 1; C.push(t, t, t); }); if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j; s < 0 ? I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6) : I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const m = wetMat(PAVING, { colour: paving, wet: wet * 0.6, name: 'pavement' + paving + wet }); const o = mesh(q, m, 0, 0, 0, false); o.name = 'pavement'; W.add(o); } yield;
  // the front row: narrow houses shoulder to shoulder, cut off by the picture's edges
  const ends = [], spots = Array.from({ length: SHOPS }, () => []); let k = seed; for (const s of [-1, 1]) for (let b = B0 - 5.5 * K, open = true; b < B1 + 13 * K;) { const v = (k = (k * 5 + 3) % 97) % SHOPS, [w, h, d] = shop(v).userData.size, step = (w + 0.15) / MPB * 1.14, q = L.bank(b + step / 2, s * (FRONT + d / 2)); b += step; if ((keep && !keep(b, s)) || !W.clear(q.x, q.z, { hw: w / 2, hd: d / 2, H: h, ry: q.ry + PI / 2 })) { open = true; continue; } const at = [q.x, 0.24, q.z, q.ry + (s < 0 ? -PI / 2 : PI / 2)]; spots[v].push(at); if (open) ends.push([v, s < 0 ? -1 : 1, at]); open = false; }
  for (let v = 0; v < SHOPS; v++) seen.push(...W.many(shop(v), spots[v])); yield;
  for (const [v, s, at] of ends) seen.push(...W.many(gable(v, s), [at])); yield;
  // towers: ranks behind, each hazier than the one before
  const T = []; for (const [q0, step, hmin, hmax] of [[30, 3.1, 26, 50], [50, 3.8, 40, 78], [82, 5, 54, 118]]) for (const s of [-1, 1]) for (let b = B0 - 9 * K; b < B1 + 18 * K; b += step * K * (0.8 + r() * 0.4)) { const w = 10 + r() * 6 + q0 * 0.07, h = lerp(hmin, hmax, Math.pow(r(), 1.5)), q = L.bank(b, s * (q0 + w / 2 + r() * 6)); if ((hill && b > B1 - 3 * K) || !W.clear(q.x, q.z, { hw: w * 0.75, H: h })) continue; T.push([q.x, q.z, w, w * (0.8 + r() * 0.5), h, L.bank(b, 0).ry]); }
  for (let i = 0; i < 34; i++) { const b = B1 + (13 + r() * 26) * K, s = (r() - 0.5) * 230, q = L.bank(b, s); if (Math.abs(s) < 21 || (hill && b < B1 + 20 * K)) continue; T.push([q.x, q.z, 13 + r() * 9, 13 + r() * 9, 36 + r() * 76, q.ry]); }
  seen.push(towers(W, T, { lit, seed, tone, shadow: false })); yield;
  // the one everybody knows the city by: stepped, with a spire, at the far end of the street
  { const q = L.bank(B1 + 21 * K, hill ? -34 : -15), S = [[17, 0, 62], [13.5, 62, 16], [10, 78, 11], [6.5, 89, 9], [3, 98, 6]]; seen.push(towers(W, [], { list: S.map(([w, y, h], i) => [q.x, y, q.z, w, h, w, q.ry, i % 2 ? 0xe9e4da : 0xf3efe6, i * 7 + 3, i === 0 ? 0 : 1]), lit, tone, seed: 2, name: 'the tall one', shadow: false })); const k = new Kit(3); k.add(new THREE.CylinderGeometry(0.12, 0.5, 26, 8), 0xe8ebee, METAL, 0, 117, 0); k.add(new THREE.CylinderGeometry(2.0, 2.0, 0.4, 24).rotateX(PI / 2), 0xf7f7f3, FLAT, 0, 83, -5.1); W.add(craft(k.geo(0)), q.x, q.z, { ry: q.ry }); }
  // the people on the pavements: they go to work, and nobody looks up
  const F = []; for (let i = 0; i < folk * (B1 - B0) / K / 20; i++) { const b = B0 - 2 * K + r() * (B1 - B0 + 9 * K), s = (r() < 0.5 ? -1 : 1) * (10.4 + r() * 1.7), q = L.bank(b, s); if (W.gap(q.x, q.z) < 1.6 || (keep && !keep(b, s))) continue; F.push([q.x, q.z, q.ry + (r() < 0.5 ? 0 : PI), r() < 0.8 ? 0.7 + r() * 0.4 : 0, 0.8 + r() * 0.1]); if (b < B0 + 0.6 * K) F.pop(); }        // (none in the lower edge of the picture the street begins with)
  const people = crowd(W, F, { seed, y: 0.24 }); seen.push(...people); reflects(W, seen, B0, B1 >= END ? 1e9 : B1); return { r, L, seen };
}
const crossing = (L, b, { n = 9, w = 0.62, len = 4.2, off = 0 } = {}) => { const m = L.mid(b), t = Math.atan2(m.dx, m.dz); return Array.from({ length: n }, (_, i) => { const q = L.bank(b, (i - (n - 1) / 2) * 1.35 * (w / 0.62)); return [q.x + m.dx * off, q.z + m.dz * off, w, len, t]; }); };
const poles = (W, L, list, y0 = 0.24) => { const pts = [[], []]; for (const [b, s] of list) { const q = L.bank(b, s); if (W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 0.9, H: 9.2, y: y0 })) continue; const o = makeUtilityPole({ seed: 1 }); W.add(o, q.x, q.z, { y: y0, ry: q.ry, solid: [0.8, 0.8] }); pts[s < 0 ? 0 : 1].push([q.x, 8.1, q.z]); } return pts; };

// ---- a tap: a ring runs out over the wet, and an umbrella turns, or birds go up, or blossom, or breath
function answers(W, B0, B1, time, seen) {
  const col = [0xe8604c, 0x4c8fd8, 0xf2b84a, 0xf4f6fa, 0x5fae8c, 0xe88aa6], spring = time === 'spring', dry = time !== 'rain';
  const air = spring ? motes(W, { colour: 0xffd4e2, seed: 5, size: 0.17, op: 0.95, drift: [0.9, -0.5, 0.5], shape: 'petal', add: false, n: 190 }) : motes(W, time === 'winter' ? { colour: 0xffffff, seed: 2, size: 0.10, op: 0.9, drift: [0.5, -0.9, 0.2], n: 260, add: false } : { colour: time === 'night' ? 0xffd9a8 : 0xffffff, seed: 2, size: 0.07, op: 0.5, drift: [0.2, -0.1, 0.1] });
  corners(B0 + 0.5 * K, B1).forEach((q, i) => { const o = ring(W, q.x, q.z, { R: 7, colour: spring ? 0xfff0f6 : time === 'night' ? 0xffc890 : 0xeaf4ff, power: 0.7, y: 0.05 }), p = q.ahead(3.1), fly = time !== 'night' && i % (dry ? 3 : 4) === (dry ? 1 : 3) && birds(W, p.x, p.z, { seed: i + 1, n: 8 }); let u = null;
    if (!fly && !dry) { u = umbrella({ colour: col[i % 6], seed: i + 1 }); if (!W.group([[u, 0, 0, i]], 0, 0, 0, { spot: p, room: 1.1, reach: 1.6, maybe: true })) u = null; else seen.push(u); }
    const l = time === 'night' && W.lamp(q.x, q.z, { colour: 0xffd0a0, reach: 6, k: 0.8 }); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.3, q.z, spring ? 26 : 14); if (u) u.userData.react(); else if (fly) fly.fly(); if (l) l.light(0.5); }); });
  return air;
}
// ---- what grows along the pavements: round trees, cherry trees and what they have dropped, or bare ones with snow under them
function* greenery(W, L, B0, B1, time, seen, hill = false) {
  const r = rng(77), last = hill ? B1 - 4 * K : B1 + 4 * K;
  if (time === 'spring') {
  // cherry trees along both pavements, their crowns leaning into the picture from its edges
  const T = []; for (let b = B0 - 2 * K; b < last; b += 3.0 * K) for (const s of [-1, 1]) { const q = L.bank(b + r() * K, s * (10.4 + r() * 0.8)), k = 0.95 + r() * 0.2; if (W.gap(q.x, q.z) < 4 || !W.clear(q.x, q.z, { hw: 3.6 * k, H: 5.7 * k, y: 0.24 })) continue; T.push([q.x, 0.2, q.z, r() * TAU, k]); } W.many(M.makeCherry({ seed: 1 }), T.filter((_, i) => i % 2)); W.many(M.makeCherry({ seed: 3 }), T.filter((_, i) => !(i % 2))); seen.push(...double(W, M.makeCherry({ seed: 1, far: true }), T));
  // what has fallen lies in drifts: along the kerbs, under the trees, and wide over the last few metres before the stairs
  { const N = Math.round((W.low ? 85 : 150) * (B1 - B0) / K), P = []; for (let i = 0; i < N * 4 && P.length < N; i++) { const b = B0 + (r() * ((B1 - B0) / K + 5) - 3) * K, s = (r() - 0.5) * 24, q = L.bank(b, s), e = Math.abs(Math.abs(s) - 8.2) < 1.6 ? 1 : 0.16, n = wave(q.x, q.z, 0.22, 5); if (r() < e * smooth((n - 0.25) * 2.4) + (hill && b > B1 - 8 * K ? 0.42 * smooth((n - 0.4) * 5) : 0)) P.push(q); }
    const g = new THREE.CircleGeometry(0.15, 5).scale(0.72, 1, 1).rotateX(-PI / 2), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), P.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), E2 = new THREE.Euler(), c2 = new THREE.Color(), T0 = new THREE.Vector3(), K0 = new THREE.Vector3(); P.forEach((p, i) => { im.setMatrixAt(i, m.compose(T0.set(p.x, Math.abs(L.loc(p.x, p.z).r) > ROAD + 0.1 ? 0.28 : 0.045 + r() * 0.02, p.z), q.setFromEuler(E2.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3)), K0.setScalar(0.7 + r() * 0.7))); im.setColorAt(i, c2.set([0xffc9dc, 0xffb4cf, 0xffe0ea][Math.floor(r() * 3)])); }); im.name = 'fallen petals'; im.receiveShadow = true; im.computeBoundingSphere(); W.add(im); } yield;
  return; }
  const TR = []; for (let i = 0; i < 9 * (B1 - B0) / K / 20; i++) { const b = B0 + (1 + i * 2.4 + r()) * K, q = L.bank(b, (i % 2 ? 1 : -1) * 10.2); if (b > last || W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 2.0, H: 6.4, y: 0.24, low: 2.4 })) continue; TR.push([q.x, 0.2, q.z, r() * TAU, 0.8]); }
  seen.push(...W.many(time === 'winter' ? M.makeBareTree({ seed: 2, height: 6.4 }) : M.makeTree({ seed: 2, height: 6.6, style: 'round' }), TR)); yield;
  if (time === 'winter') { // thin snow: what is left of the night along the kerbs and at the foot of the walls, torn at the edges
    const V = [], D = [], I = []; for (const s of [-1, 1]) for (const [d, w, y] of [[8.1, 1.7, 0.034], [10.7, 3.4, 0.256]]) { let k = -1; for (let b = B0 - 6 * K; b < B1 + 10 * K; b += 0.25 * K) { const a = L.bank(b, s * (d - w / 2)), e = L.bank(b, s * (d + w / 2)), n = V.length / 3; V.push(a.x, y, a.z, e.x, y, e.z); D.push(0, 1); if (k >= 0) I.push(k, k + 1, n, n, k + 1, n + 1); k = n; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(V.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
    const m = groundMat(`{ float n = gN(p * 0.55) * 0.55 + gN(p * 1.9) * 0.3 + gN(p * 6.5) * 0.15, h = n - 0.40 - 1.5 * pow(abs(vS - 0.5) * 2.0, 3.0) * 0.35; if (h < 0.0) discard; c = mix(vec3(0.60, 0.70, 0.88), vec3(0.95, 0.97, 1.0), smoothstep(0.0, 0.09, h)) * (0.94 + 0.06 * gN(p * 9.0)); rough = 0.8; vec2 q = p * 1.9; bump = (vec2(gN(q + vec2(0.2, 0.0)), gN(q + vec2(0.0, 0.2))) - gN(q)) * 0.9 * fine; }`, { colour: 0xffffff, name: 'thin snow' }), was = m.onBeforeCompile;
    m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -1; m.onBeforeCompile = function (q, R) { was.call(this, q, R); q.vertexShader = 'attribute float aS; varying float vS;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = aS;'); q.fragmentShader = 'varying float vS;\n' + q.fragmentShader; };
    const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'snow'; W.add(o); yield; }
}

export function* tokyo(W, B0, B1, { time = 'rain', rail = true, seed = 40, w = 5 } = {}) {
  const { r, L, seen } = yield* street(W, B0, B1, { seed, w, ...DAY[time] }), { every } = clock(B0, B1), night = time === 'night';
  W.add(stripes([...every([[2.6, 0], [8.4, 1], [15.4, 0]], 0).flatMap(([b, big]) => crossing(L, b, big ? { n: 13, w: 0.8, len: 6 } : {}))]), 0, 0, { y: 0.02 });
  { const S = []; for (let b = B0 - 2 * K; b < B1 + 2 * K; b += 0.62 * K) for (const s of [-8.5, 8.5]) { const q = L.bank(b, s); S.push([q.x, q.z, 0.16, 3.0, q.ry]); } W.add(stripes(S, { op: 0.8, name: 'kerb line' }), 0, 0, { y: 0.018 }); } yield;
  // the railway over the end of the street, and trains on it both ways
  if (rail) { const e = L.bank(B1 + 6.5 * K, 0), k = new Kit(2); k.add(box(210, 1.6, 9, 0.05), 0xb4bec8, FLAT, 0, 8.2, 0); for (const s of [-1, 1]) k.add(box(210, 1.1, 0.3, 0.04), 0xd6dee6, FLAT, 0, 9.5, s * 4.4); for (let i = -7; i <= 7; i++) if (Math.abs(i) > 0) k.add(box(2, 8, 3, 0.1), 0xa4aeb8, FLAT, i * 14, 4, 0); const br = craft(k.geo(0.1, 4)); br.name = 'railway bridge'; W.add(br, e.x, e.z, { ry: e.ry }); seen.push(br);
  const dx = Math.cos(e.ry), dz = -Math.sin(e.ry); [[2, 1, 1, 40], [-2, -1, 7, 44], [2, 1, 14, 42], [-2, -1, 22, 44], [2, 1, 30, 41]].forEach(([o, s, at, v], i) => { const t = train({ cars: 5, band: i % 2 ? 0xf08a3c : 0x4fae5c }); W.add(t, e.x, e.z, { y: 9.1, ry: e.ry + s * PI / 2 }); seen.push(t); const nx = Math.sin(e.ry), nz = Math.cos(e.ry); W.each((b) => { const d = s * (((b - B0) / K - at) * v - 60); t.visible = Math.abs(d) < 190; t.position.x = e.x + dx * d + nx * o; t.position.z = e.z + dz * d + nz * o; }); }); } yield;
  // poles and wires: across the light, over the way
  const [a, b] = poles(W, L, [...every([[-0.5, -10.9], [3, -10.9], [6.6, -10.9], [10.2, -10.9], [14, -10.9], [17.6, -10.9]]), ...every([[1, 10.9], [5, 10.9], [9, 10.9], [12.6, 10.9], [16.4, 10.9]])]); W.add(wires([a, b, a.map(p => [p[0], p[1] - 0.7, p[2]]), b.map(p => [p[0], p[1] - 0.7, p[2]]), ...a.slice(1, -1).map((p, i) => b[i + 1] ? [p, b[i + 1]] : [p, p])], { sag: 0.7 })); yield;
  // the pavements: machines that hum, planters, lamps, a mirror on the corner; umbrellas put down since the rain stopped
  const put = (o, b, s, ry = 0, opt = {}) => W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, s), ry: L.bank(b, s).ry + (s < 0 ? -PI / 2 : PI / 2) + ry, room: 1.2, reach: 3, y: () => 0.24, maybe: true, ...opt });
  every([[1.6, -11.7, 0], [1.9, -11.7, 1], [11.4, 11.7, 2], [11.8, 11.7, 0]]).forEach(([b, s, v]) => { const at = put(makeVendingMachine({ variant: v, seed: v }), b, s); if (at && night) W.lamp(at.x, at.z, { colour: 0xbfe0ff, reach: 5, k: 0.9, on: true }); }); every([[4.6, -11.6], [7.4, 11.7], [13, -11.6], [17.6, 11.7]]).forEach(([b, s], i) => put(M.makePlanter({ seed: i + 1 }), b, s)); every([[3.6, 10.2], [8.2, -10.2], [14.8, 10.2], [19, -10.2]]).forEach(([b, s]) => { const at = put(makeStreetLamp({ light: night }), b, s); if (at && night) W.lamp(at.x, at.z, { colour: 0xffc890, reach: 9, k: 1.1, on: true }); }); every([[6.2, 10.4]]).forEach(([b, s]) => put(makeCornerMirror({}), b, s, 0.4)); every([[10, -11.8]]).forEach(([b, s]) => put(makeBench({ seed: 2 }), b, s)); every([[16.6, -10.4], [17, -10.2]]).forEach(([b, s]) => put(makeTrafficCone({}), b, s));
  yield* greenery(W, L, B0, B1, time, seen);
  every([[7.4, -9.6]]).slice(0, 1).forEach(([b, s]) => { const q = L.bank(b, s); if (W.gap(q.x, q.z) > 1.6) seen.push(someone(W, q.x, q.z, q.ry + PI, b - 1.2 * K)); });
  answers(W, B0, B1, time, seen);
}

export function* stairs(W, B0, B1, { time = 'spring', seed = 160, w = 5 } = {}) {
  const { r, L, seen } = yield* street(W, B0, B1, { seed, w, ...DAY[time], keep: (b, s) => b < B1 - 3.4 * K, hill: 46 }), { every } = clock(B0, B1 - 4.5 * K);
  yield* greenery(W, L, B0, B1, time, seen, true);
  W.add(stripes(every([[2.8], [9]], 0).flatMap(([b]) => crossing(L, b))), 0, 0, { y: 0.02 });
  const [a, b] = poles(W, L, [...every([[-0.6, -10.9], [3, -10.9], [6.8, -10.9], [10.6, -10.9], [14.4, -10.9]], 0), ...every([[1, 10.9], [5, 10.9], [9, 10.9], [13, 10.9]], 0)]); W.add(wires([a, b], { sag: 0.7 })); yield;
  // ---- the stairs at the end, red rails on both sides: the line comes to rest at the foot of them, a step short of the other
  const E = posAt(B1), up = Math.PI / 4, st = new Kit(9), N = 16; for (let i = 0; i < N; i++) st.add(box(15, 0.42 * (i + 1), 0.86, 0.02), i % 2 ? 0xc6cad2 : 0xd4d8de, FLAT, 0, 0.21 * (i + 1), i * 0.84); st.add(box(15, 0.42 * N, 14, 0.02), 0xccd0d8, FLAT, 0, 0.21 * N, N * 0.84 + 6.6); for (const s of [-1, 1]) st.add(box(1.1, 0.42 * N + 2, N * 0.84 + 14, 0.05), 0xb0b6c0, FLAT, s * 8.0, 0.21 * N - 0.8, N * 0.42 + 6);
  const stairs = craft(st.geo(0.15, 1)); stairs.name = 'stairs'; W.add(stairs, E.x + 5.2, E.z + 5.2, { ry: up }); seen.push(stairs);
  const rl = new Kit(10), run = (x) => { const y0 = 1.9, top = 0.42 * N; rl.add(tube([[x, 0.1, -1.0], [x, y0, -0.9], [x, y0 + 0.05, -0.6], [x, y0 + top, N * 0.84 - 0.6], [x, y0 + top + 0.02, N * 0.84 + 9]], 0.11, 60, 8), 0xe2392a, METAL); rl.add(tube([[x, 0.95, -0.9], [x, 0.98, -0.6], [x, 0.98 + top, N * 0.84 - 0.6], [x, 0.98 + top, N * 0.84 + 9]], 0.07, 60, 8), 0xe2392a, METAL); for (let i = 0; i <= 7; i++) { const z = -0.5 + i * 1.9; rl.add(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 8), 0xd23226, METAL, x, 0.5 * z + 1.1, z); } }; run(-6.6); run(6.6); const rails = craft(rl.geo(0)); rails.name = 'red rails'; rails.userData.hangs = 'on the stairs'; W.add(rails, E.x + 5.2, E.z + 5.2, { ry: up }); yield;
  // the hill they climb: a wall of old stone on both sides with green hanging over it, and on top of it an ordinary quarter:
  // houses, gardens, a pole, cherry trees that lean out over the steps
  const HT = 0.42 * N, f = (u, v) => [E.x + 5.2 + S2 * (u + v), E.z + 5.2 + S2 * (u - v)], tone = new THREE.Color();
  { const st2 = new Kit(12), R3 = rng(31), TON = [0xb9b2a4, 0xa8a296, 0xc6bfb0, 0x9a978e]; for (const s of [-1, 1]) for (let y = 0, k = 0; y < HT - 0.1; y += 0.84, k++) for (let x = 8.6 + (k % 2) * 0.7; x < 46; x += 1.5) st2.add(new THREE.BoxGeometry(1.44, 0.78, 0.8), TON[Math.floor(R3() * 4)], FLAT, s * (x + 0.7), y + 0.42, 0.3 + y * 0.09); for (const s of [-1, 1]) st2.add(box(38, 0.3, 1.1, 0.05), 0xd8d3c8, FLAT, s * 27.6, HT + 0.1, 1.0); const o = craft(st2.geo(0.25, 0.6)); o.name = 'stone wall'; W.add(o, E.x + 5.2, E.z + 5.2, { ry: up }); seen.push(o);
    const top = mesh(new THREE.PlaneGeometry(96, 60).rotateX(-PI / 2).translate(0, 0, 31.2), new THREE.MeshStandardMaterial({ color: 0x9fbf68, roughness: 1 }), 0, 0, 0, false); top.name = 'hill top'; W.add(top, E.x + 5.2, E.z + 5.2, { ry: up, y: HT - 0.02 }); const path = mesh(new THREE.PlaneGeometry(15, 60).rotateX(-PI / 2).translate(0, 0, 31.2), new THREE.MeshStandardMaterial({ color: 0xcfcabf, roughness: 1 }), 0, 0, 0, false); path.name = 'hill top'; W.add(path, E.x + 5.2, E.z + 5.2, { ry: up, y: HT + 0.02 }); }
  [[8, 15, 0, 2], [9, 26, 1, 1], [8.5, 37, 4, 2], [8, -15.5, 3, 1], [9, -26.5, 2, 2], [8.5, -37.5, 5, 1], [25, 12.5, 5, 2], [26, -13, 0, 2], [24, 2.5, 1, 1]].forEach(([u, v, k, fl]) => { const [x, z] = f(u, v), o = makeHouse({ seed: k + 1, style: k, floors: fl }); W.add(o, x, z, { y: HT, ry: up + PI }); });
  { const CH = [[3.6, 11, 1.25], [4.4, -11.4, 1.35], [3.2, 21, 1.1], [3.4, -21.6, 1.15], [17, 8.6, 1.3], [17.5, -8.8, 1.3], [3.2, 32, 1.1], [3.4, -33, 1.1]].map(([u, v, k], i) => { const [x, z] = f(u, v); return [x, HT, z, i * 1.3, k]; }); W.many(M.makeCherry({ seed: 1 }), [CH[0]]); W.many(M.makeCherry({ seed: 3 }), [CH[1]]); W.many(M.makeCherry({ seed: 1, far: true }), CH.slice(2)); seen.push(...double(W, M.makeCherry({ seed: 1, far: true }), CH.slice(0, 4)));
    const G = spread(66, 8, (i, r) => { const s = r() < 0.5 ? -1 : 1, [x, z] = f(1.0 + r() * 1.4, s * (9 + r() * 34)); return [x, HT + 0.1, z, r() * TAU, 0.7 + r() * 0.6]; }); W.many(M.makeBush({ seed: 2 }), G.filter((_, i) => i % 3 === 0), { shadow: false }); W.many(M.makeAzalea({ seed: 2 }), G.filter((_, i) => i % 9 === 1), { shadow: false });
    const pl = [[2.2, 9.4], [2.2, -9.6]].map(([u, v]) => { const [x, z] = f(u, v); W.add(makeUtilityPole({ seed: 1 }), x, z, { y: HT, ry: up }); return [x, HT + 8.1, z]; }), far2 = f(2.4, 34), far3 = f(2.4, -34); W.add(wires([[[far2[0], HT + 8, far2[1]], ...pl, [far3[0], HT + 8, far3[1]]], [[far2[0], HT + 7.3, far2[1]], ...pl.map(p => [p[0], p[1] - 0.7, p[2]]), [far3[0], HT + 7.3, far3[1]]]], { sag: 0.9 })); } yield;
  const put = (o, b, s, opt = {}) => W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, s), ry: L.bank(b, s).ry + (s < 0 ? -PI / 2 : PI / 2), room: 1.2, reach: 3, y: () => 0.24, maybe: true, ...opt }); every([[2, 11.7], [7.6, -11.7]]).forEach(([b, s], i) => put(makeVendingMachine({ variant: i }), b, s)); every([[4.6, -11.7], [11.6, 11.7]]).forEach(([b, s]) => put(makeBench({ seed: 1 }), b, s)); every([[0.6, 10.9], [6, 10.2], [12, -10.2]]).forEach(([b, s]) => put(makeStreetLamp({}), b, s));
  every([[8.2, -10.4]]).slice(0, 1).forEach(([at, side]) => { const q = L.bank(at, side), b = makeBench({ seed: 2 }), w = bow(1.1); w.position.set(0.95, 1.05, 0.42); b.add(w); W.group([[b, 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry - PI / 2, room: 0.8, reach: 2.5, y: () => 0.24, maybe: true }); });
  const air = answers(W, B0, B1, time, seen); return { up: (u, v = 0) => { const [x, z] = f(u, v); return { x, z }; }, foot: { x: E.x, z: E.z }, HT, air, L, seen };
}
