// Shinjuku, laid out from the real place (not from any picture of it): the street on the east side of the railway, looking
// south. What tells it from every other street in Japan, all of it in one view:
//   the drum      a round-fronted building with three screens side by side, a ribbon of light under them
//   the yard      seven tracks on a bank right beside the street, gantries one behind the other, trains both ways, and the
//                 steel girders where the big road goes through under them
//   the far ones  over the tracks the west side's towers (the twin one, the woven one), and down the line the stepped one
//                 with a clock and a spire
// Its houses are at the size of its people: a floor is 5.2 m (blocks.js). The names on the signs are made up.
//
//   const S = yield* shinjuku(W, b0, b1, { time: 'day' })     day: light.yard     dusk: light.magic     night: light.cityNight
//     gate      how far along the stretch the big road crosses, 0..1 (0.6); the round building stands on its far corner
//     seed      other people, other cars
//   Gives back { at(u, s), len, drum }: u metres along the street from b0, s metres to the right of it
// The shade of the houses is worked out for the sun of the place's own light.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rod, held, tween, canvasTex, once, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { reflects } from '../engine/mirror.js';
import { corners, ring, rng, clock, K, PI, TAU, lerp, clamp } from './land.js';
import { curved, sign, frame, arrow, manholes } from './tokyoparts.js';
import { towers, train, wires, stripes } from './city.js';
import { crowd } from './folk.js';
import { way } from './way.js';
import { Skin, skinMat, sunMap, WIDE, TALL, PLATE, BANNER, PLAIN, TILE, PANEL, SHOP, LED } from './cityskin.js';
import { wall, office, framed, hanging, FH, G0 } from './blocks.js';
import { signal, lamp, guard, boxes, vending } from './streetkit.js';
import { sunOf, eyeAt, ground, ROAD, SLABS, worn, paint, row, parked } from './streetside.js';

// metres. WIDE_: how wide the bank of the railway is, UP: how high; TRACK: from track to track; CAR: how much larger than life a train; GAP: half the big road
const YW = 58, UP = 5.4, TRACKS = 7, TRACK = 7.6, CAR = 1.8, R = 19, GAP = 13;
const TIMES = {
  day: { dark: 0, wet: 0, lit: 0.02, road: 0x74757f, paving: 0xb9b2aa, tone: 1 },
  dusk: { dark: 0.75, wet: 0.45, lit: 0.42, road: 0x565a70, paving: 0x9088a0, tone: 0.62 },
  night: { dark: 1, wet: 0.62, lit: 0.55, road: 0x3a4154, paving: 0x5c6172, tone: 0.36 },
};

// ---------------------------------------------------------------- the round building: it looks toward +z
function drumHouse(dark) {
  const k = new Skin(), F = 8, H = G0 + F * FH, n = 36, all = (f, a = -PI, b = PI, m = n) => k.bend(f, a, b, m), white = 0xf1f2f0; k.on(0, R);
  // the shops at its foot, set back under a lip; a post before every other bay
  all((i, c) => { k.pane(0, 0.5, -1.7, c * 0.93, G0 - 2.4, SHOP); k.box(0, 0, -1.7, c, 0.5, 0.35, 0x565b60); k.box(0, G0 - 1.9, -1.9, c + 0.05, 1.9, 2.3, 0xe4e8e8, PANEL); k.box(c / 2, 0, -1.7, 0.16, G0 - 1.8, 0.3, 0xc6cdd0); if (i % 3 === 0) k.box(0, 0, -0.5, 0.75, G0 - 1.8, 0.75, 0xd9dcda, PANEL); else if (i % 3 === 1) k.pic(0, G0 - 1.62, 0.43, c * 0.94, 0.8, PLATE(i * 5 + 1), 0.3 + 0.4 * dark); });
  // above it glass, and a white band at every floor with a thin shadow line; fine posts between
  for (let f = 0; f < F; f++) { const y = G0 + f * FH; all((i, c) => { k.pane(0, y + 1.55, -0.55, c * 0.985, FH - 1.55); k.box(0, y, -0.55, c + 0.05, 1.42, 0.75, white, PANEL); k.box(0, y + 1.42, -0.55, c + 0.06, 0.13, 0.95, 0xcdd3d6); k.box(c / 2, y + 1.55, -0.55, 0.12, FH - 1.55, 0.36, 0xb7c0c5); if (i % 4 === 0) k.box(0, y + 1.55, -0.5, 0.34, FH - 1.55, 0.6, white, PANEL); }); }
  all((i, c) => { k.box(0, H, -0.7, c + 0.06, 2.4, 1.1, white, PANEL, { back: true }); k.box(0, H + 2.4, -0.75, c + 0.08, 0.2, 1.3, 0xc4cacd, PLAIN, { back: true }); });
  // the frame the screens hang in: dark, proud of the wall, brackets over and under it
  const w1 = 16.6, h1 = w1 * 0.5625, a1 = w1 / (R + 1.1), gap = 0.03, y0 = G0 + FH * 1.35, half = a1 * 1.5 + gap * 1.5, scale = (c) => c * (R + 1.1) / R; all((i, c) => { k.box(0, y0 - 2.6, 0.1, scale(c) + 0.02, h1 + 3.4, 0.9, 0x171b21, PLAIN, { ao: 0, dirt: 0 }); k.box(0, y0 + h1 + 0.8, -0.3, scale(c) + 0.02, 0.16, 1.9, 0x3a4148); }, -half - 0.03, half + 0.03, 26);
  for (let j = 0; j < 3; j++) { const m = (j - 1) * (a1 + gap), s = 9; k.bend((i, c) => k.flat(0, y0, 1.06, scale(c) + 0.01, h1, [LED, j, w1, h1], [[i / s, 0], [(i + 1) / s, 0], [(i + 1) / s, 1], [i / s, 1]]), m - a1 / 2, m + a1 / 2, s); }
  // on the roof: a smaller drum, machines, a board on legs
  k.on(0, R * 0.56); all((i, c) => k.box(0, H, -0.5, c + 0.05, 7.4, 0.5, 0xd5d9d8, PANEL), -PI, PI, 20); k.on(0, 0); k.box(0, H + 7.3, -7.4, 14.8, 0.2, 14.8, 0xb9bfc0); for (let i = 0; i < 9; i++) { const x = -10.4 + i * 2.6; k.box(x, H + 1, 4.2, 0.26, 15, 0.26, 0x5e676d, PLAIN, { back: true }); } for (const y of [3, 7, 11, 15]) k.box(0, H + y, 4.1, 21.4, 0.16, 0.16, 0x5e676d, PLAIN, { back: true }); framed(k, 0, H + 4.4, 4.6, 19.4, 10.9, WIDE(6), { power: 0.12 + 0.5 * dark });
  const g = new THREE.Group(), say = (text, a, b, y, h, r, bg, fg, p) => { const q = curved([[a, b, y, y + h]], r, 32); q.deleteAttribute('aN'); g.add(mesh(q, sign(text, 1024, Math.round(1024 * h / ((b - a) * r)), bg, fg, p), 0, 0, 0, false)); };
  say('ひかり坂ビジョン　　HIKARIZAKA VISION　　ひかり坂ビジョン', -half, half, y0 - 2.0, 1.4, R + 1.07, '#0b1422', '#ffd873', 0.55 + 0.75 * dark); say('ひかり坂会館', -0.40, 0.40, H - 0.55, 2.7, R + 0.47, '#f3f3ef', '#c8372d', 0.10 + 0.6 * dark);
  return { k, g, w: R * 1.86, d: R * 1.86, H: H + 2.5 };
}

// ---------------------------------------------------------------- the woven tower: a tall egg wrapped in white bands
function wovenTower(h, w, night) {
  const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new THREE.Vector2(Math.max(0.02, w * Math.pow(Math.sin(PI * (0.19 + 0.81 * t)), 0.62)), t * h)); }
  const tex = once('woven' + night, () => { const t = canvasTex(256, 256, (c) => { c.fillStyle = night ? '#1b2a44' : '#456a90'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) { c.fillStyle = night ? (y % 48 ? '#24385a' : '#d9a868') : (y % 32 ? '#5f86ac' : '#3a5b7e'); c.fillRect(0, y, 256, 8); } c.strokeStyle = night ? '#8a96b4' : '#f4f6f8'; c.lineWidth = 15; for (let i = -2; i < 4; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * 128, s > 0 ? 0 : 256); c.lineTo(i * 128 + 256, s > 0 ? 256 : 0); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); return t; });
  const o = mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: night ? 0.35 : 0.05 }), 0, 0, 0, false); o.name = 'the woven tower'; return o;
}

// ---------------------------------------------------------------- the bank of the railway: L long, its face to the street (+x)
function bank(L, sd) {
  const k = new Skin(), r = rng(sd), n = Math.round(L / 9), c = L / n; k.on(PI / 2, YW / 2);
  for (let i = 0; i < n; i++) { const a = (i + 0.5) * c - L / 2; k.seed = i * 3 + sd; k.box(a, 0, -1, c - 0.08, UP, 1, r() < 0.5 ? 0xa8a298 : 0x9c978f, PANEL, { ao: 0.2 }); k.box(a - c / 2, 0, -1, 0.9, UP - 0.5, 1.4, 0xb1aca1, PANEL, { ao: 0.2 }); for (const y of [1.1, 2.9]) for (const e of [-0.28, 0.28]) k.box(a + e * c, y, -0.02, 0.24, 0.24, 0.10, 0x4a4844); }
  k.box(0, UP, -1.3, L, 0.42, 1.8, 0xc3bfb4, PANEL); k.box(0, UP - 1.0, 0, L, 0.22, 0.24, 0x6d7276); k.box(0, UP - 1.35, 0, L, 0.14, 0.16, 0x4d5256); k.on(PI, L / 2); k.box(0, 0, -1, YW, UP, 1, 0xa39d93, PANEL); k.on(0, L / 2); k.box(0, 0, -1, YW, UP, 1, 0xa39d93, PANEL); k.on(-PI / 2, YW / 2); k.box(0, 0, -1, L, UP, 1, 0xa39d93, PANEL); return k;
}
// a tower of the other side, close enough for its windows: floors of one long window each
function highRise(i) { const k = new Skin(), [w, d, n, kind, col] = [[30, 24, 19, 'ribbon', 0xd8d2c8], [26, 26, 23, 'curtain', 0x8fa3b0], [34, 20, 17, 'grid', 0xb39c86], [24, 28, 21, 'ribbon', 0x7d8891], [32, 22, 18, 'curtain', 0xa9b8bf]][i % 5], fh = 5.2; k.seed = i * 7 + 2; for (const [ry, o, l] of [[0, d / 2, w], [-PI / 2, w / 2, d]]) { k.on(ry, o - 0.42); wall(k, l, 0, n, rng(i + 3), { kind, col, skin: PANEL, bay: kind === 'grid' ? 4.2 : 6.4, junk: 0, fh }); } for (const [ry, o, l] of [[PI, d / 2, w], [PI / 2, w / 2, d]]) { k.on(ry, o - 0.42); k.box(0, 0, 0, l, n * fh, 0.42, col, PANEL); } k.on(0, 0); k.box(0, n * fh, -d / 2, w, 1.6, d, col, PANEL); k.box(-2, n * fh + 1.6, -d * 0.3, w * 0.5, 5, d * 0.5, 0xbfc4c4, PANEL); return { k, w, d, H: n * fh }; }

export function* shinjuku(W, B0, B1, { time = 'day', gate = 0.6, seed = 21, sun = sunOf(W) } = {}) {
  const T = TIMES[time], dark = T.dark, night = dark > 0.5, r = rng(seed), seen = [], { t: step } = clock(B0, B1), uCut = held({ value: 0 }), uBeat = { value: 0 }; W.each((b) => { uBeat.value = b; });
  // a straight street: u metres along it, s to the right; its kerbs (left, right) keep three metres off the route
  const F0 = frame(W, B0, B1), { at, put, len, RY, left, right, pavement } = F0; let KERB = 0, LEFT = 0; for (let u = -100; u < len + 60; u += 3) { KERB = Math.max(KERB, right(u)); LEFT = Math.max(LEFT, left(u)); } const YARD = KERB + 7;        // (KERB, LEFT: at their widest)
  const A = -110, Z = len + 330, MID = (A + Z) / 2, LONG = Z - A, GATE = len * gate, sC = YARD + YW / 2, c0 = (a, b) => [(a + b) / 2, b - a];         // GATE: where the big road goes through under the railway
  // ---- where every house stands. The list first, for the shade of all of them has to be known before the ground is laid
  const H = [], uD = GATE + GAP + 3 + R, sD = -(Math.max(left(uD - R), left(uD), left(uD + R)) + R + 4), D = drumHouse(dark), stand = (b, u, s, ry, name) => { H.push({ ...b, u, s, ry, name }); }; yield;
  stand(D, uD, sD, PI + 0.62, 'the round building'); const count = { n: 0 }, along = function* (from, to, f, o) { for (const { u, s, ry, ...b } of yield* row(from, to, f, { count, night: dark, ...o })) stand(b, u, s, ry, 'house'); };
  const edge = (d) => Math.max(left(d - 7), left(d), left(d + 7)); yield* along(GATE - 118, GATE - GAP - 5, (d, h) => [d, -(LEFT + 19 + h), -PI / 2], { big: true }); yield* along(uD + R + 1, len + 96, (d, h) => [d, -(edge(d) + 5 + h), -PI / 2], { tall: 1 }); yield* along(LEFT + 40, LEFT + 88, (d, h) => [GATE - GAP - 6 - h, -d, 0], { big: true });
  const at0 = at(GATE, 0), blocks = H.map(({ u, s, w, d, H: h, ry }) => { const q = at(u, s); return { x: q.x, z: q.z, w, d, ry: RY + ry, h }; }); for (const [u0, u1] of [[A, GATE - GAP], [GATE + GAP, Z]]) { const [u, l] = c0(u0, u1), q = at(u, sC); blocks.push({ x: q.x, z: q.z, w: YW, d: l, ry: RY, h: UP }); }
  const sm = dark > 0.9 ? null : sunMap(blocks, sun, { x0: at0.x - 165, z0: at0.z - 165, size: 330, n: 640 }), skin = skinMat(sm, { night: dark, cut: uCut, beat: uBeat, name: 'shinjuku' + time }); yield;
  for (const { k, g, u, s, ry, name } of H) { const o = k.mesh(name, skin); if (g) { g.add(o); g.name = name; } put(g || o, u, s, 0.2, ry, { solid: true }); seen.push(g || o); } yield;
  if (night) for (const e of [-14, 0, 14]) { const q = at(uD + e, -left(uD + e) - 1); W.lamp(q.x, q.z, { colour: 0xa8ccff, reach: 13, k: 1.0, on: true }); }
  // ---- the ground: road, pavements, the big road across
  const lay = ground({ sm, wet: T.wet }), flat = (w, d, u, s, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, u, s, y); };
  flat(620, LONG + 200, MID, 0, 0, lay(ROAD, { colour: T.road, name: 'shinjuku' + time }), 'street'); way(W, B0, B1, { kind: 'city', y: 0.03 });
  const pave = lay(SLABS, { colour: T.paving, wet: T.wet * 0.7, name: 'shinjukupave' + time }); for (const [u0, u1] of [[A, GATE - GAP], [GATE + GAP, Z]]) { pavement(u0, u1, 1, YARD + 1, pave); pavement(u0, u1, -1, 92, pave); } yield;
  { const S = [], bar = (u, s, w, d) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY]); }; for (const e of [-1, 1]) { const u0 = GATE + e * (GAP + 5); for (let s = -left(u0) + 1; s <= right(u0) - 1; s += 1.8) bar(u0, s, 0.92, 7.5); const s1 = (e < 0 ? -left(GATE) : right(GATE)) * 1 + e * 5; for (let q = -GAP + 1; q < GAP; q += 1.8) bar(GATE + q, s1, 7.5, 0.92); bar(GATE + e * (GAP + 11), -e * ((e > 0 ? left(GATE + e * 24) : right(GATE + e * 24)) / 2), (e > 0 ? left(GATE + 24) : right(GATE - 24)) - 1, 0.7); }
    for (let u = A; u < Z; u += 9) { if (Math.abs(u - GATE) > GAP + 12) for (const s of [-left(u) + 0.7, right(u) - 0.7]) bar(u, s, 0.2, 9); if (Math.abs(u - GATE) > GAP + 16) bar(u, (right(u) - left(u)) / 2, 0.22, 5); } for (let s = -90; s < 90; s += 8) if (s < -LEFT - 11 || s > KERB + 11) bar(GATE, s, 4.4, 0.24); for (const u of [GATE - 32, GATE - 66, GATE + 46]) for (const e of [-1, 1]) arrow(S, at, RY, u, (right(u) - left(u)) / 2 + e * 3.8, e > 0);
    W.add(paint(S, night ? new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.6, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) : worn(sm)), 0, 0, { y: 0.022 }); W.add(manholes(at, RY, r, -30, len + 20, () => 5), 0, 0, { y: 0.018 }); } yield;
  // ---- the railway: the bank, open where the road goes through, gravel, sleepers and rails, the girders over the gap
  for (const [u0, u1] of [[A, GATE - GAP], [GATE + GAP, len + 200]]) { const [u, l] = c0(u0, u1), o = bank(l, u0 < 0 ? 2 : 5).mesh('railway bank', skin); put(o, u, sC, 0, 0, { solid: true }); seen.push(o); }
  flat(YW - 1, LONG, MID, sC, UP + 0.02, ground({ sm })('{ float a = gN(p * 2.6), b = gN(p * 7.0); c *= 0.66 + 0.34 * a * fine + 0.30 * b * fine + 0.30 * (1.0 - fine); c *= 0.86 + 0.28 * gN(p * 0.2); c = mix(c, c * vec3(1.05, 0.82, 0.66), smoothstep(0.45, 0.8, gN(p * 0.7 + 8.0)) * 0.6); rough = 1.0; }', { colour: night ? 0x6a6470 : 0x9a8d80, name: 'gravel' + time }), 'gravel');
  { const k = new Kit(4), teal = 0x4f7d79, w = GAP * 2 + 1; for (const x of [-YW / 2, YW / 2]) { k.add(box(0.7, 3.6, w, 0.03), teal, METAL, x, UP + 0.6, 0); for (const y of [-1.7, 1.8]) k.add(box(1.5, 0.22, w, 0.02), 0x69958f, METAL, x, UP + 0.6 + y, 0); for (let i = -7; i <= 7; i++) k.add(box(1.1, 3.4, 0.16, 0.01), 0x456f6b, METAL, x, UP + 0.6, i * w / 15.2); } k.add(box(YW - 1, 0.7, w - 1, 0.02), 0x39464b, METAL, 0, UP - 0.9, 0); for (const z of [-5, 5]) for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(0.5, 0.5, UP - 1.2, 14), 0x8fa09f, METAL, -YW / 2 + 5 + i * 9.6, (UP - 1.2) / 2, z); const o = craft(k.geo(0)); o.name = 'girders'; put(o, GATE, sC); seen.push(o); } yield;
  const S0 = YARD + 6.2, sOf = (i) => S0 + i * TRACK; { const G = [], B = [], bar = (l, u, s, w, d) => { const q = at(u, s); l.push([q.x, q.z, w, d, RY]); }; for (let i = 0; i < TRACKS; i++) { for (const e of [-1.05, 1.05]) bar(G, MID, sOf(i) + e, 0.2, LONG); for (let u = A + 60; u < len + 130; u += 2.1) bar(B, u, sOf(i), 4.2, 0.62); } W.add(stripes(B, { colour: night ? 0x55505a : 0x7d736a, op: 0.8, name: 'sleepers' }), 0, 0, { y: UP + 0.05 }); W.add(stripes(G, { colour: night ? 0xc4b8d0 : 0xe6ebf0, op: 1, name: 'rails' }), 0, 0, { y: UP + 0.16 }); }
  // the fence on the edge of the bank: posts, three rails, a net of thin bars
  { const k = new Kit(6), n = 12, c = night ? 0x8a8fa8 : 0xc9d0d3; for (const y of [0.25, 1.5, 2.7]) k.add(box(0.09, 0.09, n * 2.4, 0.01), c, METAL, 0, y, 0); for (let i = 0; i <= n * 4; i++) k.add(box(i % 4 ? 0.035 : 0.11, i % 4 ? 2.45 : 2.9, i % 4 ? 0.035 : 0.11, 0.005), c, METAL, 0, i % 4 ? 1.47 : 1.45, (i / 4 - n / 2) * 2.4); const f = craft(k.geo(0)); f.name = 'fence'; const P = []; for (let u = A + 40; u < len + 150; u += n * 2.4) if (Math.abs(u - GATE) > GAP + n * 1.2 - 2) { const q = at(u, YARD + 0.5); P.push([q.x, UP + 0.4, q.z, RY]); } W.many(f, P); } yield;
  // the gantries: a mast on either side of the yard and a lattice beam over all the tracks, one behind the other to the horizon
  { const k = new Kit(9), c = night ? 0x4c5068 : 0x808b95, h = 14, a = -YW / 2 + 1.6, b = YW / 2 - 1.6, n = 26; for (const x of [a, 0, b]) { for (const e of [-0.5, 0.5]) k.add(box(0.26, h, 0.26, 0.01), c, METAL, x + e, h / 2, 0); for (let i = 0; i < 7; i++) rod(k, [x - 0.5, i * 2, 0], [x + 0.5, i * 2 + 2, 0], 0.05, c); } for (const y of [h - 1.7, h]) k.add(box(YW - 2.6, 0.22, 0.22, 0.01), c, METAL, 0, y, 0); for (let i = 0; i < n; i++) { const x0 = lerp(a, b, i / n), x1 = lerp(a, b, (i + 1) / n); rod(k, [x0, i % 2 ? h : h - 1.7, 0], [x1, i % 2 ? h - 1.7 : h, 0], 0.07, c); } for (let i = 0; i < TRACKS; i++) { const x = YW / 2 - (sOf(i) - YARD); k.add(box(0.15, 2.4, 0.15, 0.01), c, METAL, x + 1.5, h - 2.9, 0); rod(k, [x + 1.5, h - 3.8, 0], [x - 0.5, h - 4.3, 0], 0.07, 0xdfe5e8); for (const y of [0, 0.35]) k.add(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 8), 0xe9ece8, METAL, x + 1.5, h - 4.1 - y, 0); }
    const g = craft(k.geo(0)); g.name = 'gantry'; const P = [], U = []; for (let u = GATE - 96; u < len + 260; u += 34) if (Math.abs(u - GATE) > 6) U.push(u); for (const u of U) { const q = at(u, sC); P.push([q.x, UP, q.z, RY]); } W.many(g, P);
    const run = (s, y) => U.map((u) => { const q = at(u, s); return [q.x, y, q.z]; }); W.add(wires(Array.from({ length: TRACKS }, (_, i) => [run(sOf(i), UP + 9.6), run(sOf(i), UP + 11.2)]).flat(), { w: 0.045, sag: 0.45, colour: night ? 0x343a52 : 0x4a5563 })); } yield;
  // ---- the trains: both ways, each in its line's colour
  [[0, 1, 0x7fc342, 2, 17], [1, -1, 0x7fc342, 7, 18], [3, 1, 0xf5cf3a, 9, 16], [4, -1, 0xf0862e, 0, 21], [6, 1, 0xf0862e, 5, 22]].forEach(([track, way1, band, from, v]) => { const o = train({ cars: 6, band }), half = o.userData.length / 2 * CAR, s = sOf(track); o.userData.hangs = 'on its rails'; o.scale.setScalar(CAR); put(o, 0, s, UP + 0.16, way1 > 0 ? 0 : PI); seen.push(o);
    W.each((b) => { const d = (((b - B0) / K + from) * v * 0.62) % 480 - 170, u = way1 > 0 ? d + half : len + 130 - d - half, q = at(u, s); o.position.x = q.x; o.position.z = q.z; o.visible = u > A && u < Z - 40; }); }); yield;
  // ---- the towers. Behind the row on the left; over the tracks low houses and the west side; down the line the stepped one
  const N = [], far = (u, s, w, d, h, t = 0) => { const q = at(u, s); N.push([q.x, q.z, w, d, h, RY + t]); };
  for (let u = -60; u < len + 230; u += 27) for (const s of [-74, -104]) { if (Math.abs(u - GATE) < 26) continue; far(u + r() * 8, s - r() * 10, 18 + r() * 8, 17 + r() * 6, (s < -90 ? 72 : 52) + r() * 30); }
  for (let u = 20; u < len + 280; u += 21) far(u, YARD + YW + 14 + r() * 8, 17 + r() * 5, 14 + r() * 6, 17 + r() * 16);          // the low houses along the other edge of the yard
  for (const [u, s, w, d, h] of [[330, 150, 34, 24, 108], [310, 215, 30, 30, 118], [180, 235, 32, 28, 104], [60, 210, 34, 26, 96]]) far(u, s, w, d, h, 0.2); seen.push(towers(W, N, { lit: T.lit, seed, tone: T.tone, shadow: false, name: 'towers of Shinjuku' })); yield;
  for (const [i, u, s, t] of [[0, 104, 146, 0.3], [1, 150, 182, 0.1], [3, 262, 140, 0.35], [2, 222, 196, 0.2], [4, 60, 160, 0.4]]) { const b = highRise(i), o = b.k.mesh('a tower of the west side', skin); put(o, u, YARD - 20 + s - 14, 0, PI / 2 + PI / 2 + t); seen.push(o); yield; }
  const col = (w, y, h, u, s, c, sd, kind = 0, d = w, t = 0) => { const q = at(u, s); return [q.x, y, q.z, w, h, d, RY + t, c, sd, kind]; };
  // the twin one: a broad body, two heads, each a square with a smaller one turned on top of it
  const tw = { u: 290, s: 178 }, own = [col(50, 0, 82, tw.u, tw.s, 0xd3d6da, 11, 0, 22)]; for (const e of [-16, 16]) own.push(col(18, 82, 34, tw.u, tw.s + e, 0xd3d6da, 12, 0, 19), col(13, 116, 12, tw.u, tw.s + e, 0xe2e4e6, 13, 0, 13, PI / 4), col(10, 128, 5, tw.u, tw.s + e, 0xc4c9cf, 14, 1));
  // the stepped one: every storey-block a little narrower than the last, a clock near the top, a spire
  const st = { u: len + 330, s: 8 }, steps = [[27, 0, 66], [23, 66, 15], [19.4, 81, 13], [15.6, 94, 10], [11.8, 104, 9], [8, 113, 8], [4.7, 121, 7]]; steps.forEach(([w, y, h], i) => own.push(col(w, y, h, st.u, st.s, i % 2 ? 0xe6dfd2 : 0xf1ebdf, i * 7 + 3, i ? 1 : 0)));
  seen.push(towers(W, [], { list: own, lit: T.lit, seed: 3, tone: T.tone, shadow: false, name: 'the two everybody knows' }));
  { const k = new Kit(3), c = night ? 0x9aa4bc : 0xe8ebee; k.add(new THREE.CylinderGeometry(0.12, 1.1, 30, 8), c, METAL, 0, 143, 0); for (const [w, y] of steps.slice(1)) for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(new THREE.ConeGeometry(0.6, 5, 6), c, METAL, x * w * 0.5, y + 1.8, z * w * 0.5); k.add(new THREE.CylinderGeometry(4.6, 4.6, 0.5, 36).rotateX(PI / 2), 0xf7f7f3, night ? METAL : FLAT, 0, 99, -8.1); k.add(box(0.45, 3.8, 0.2, 0.02), 0x2a3448, FLAT, 0, 100.6, -8.5); k.add(box(2.9, 0.45, 0.2, 0.02), 0x2a3448, FLAT, -1.3, 99, -8.5); put(craft(k.geo(0)), st.u, st.s); }
  put(wovenTower(112, 17, night), 196, YARD + YW + 44); yield;
  // ---- the corners of the big road: lights on long arms, rails; wires along the houses
  const free = (u, s, o) => { const q = at(u, s); return Math.abs(u - GATE) > GAP + 1 && W.gap(q.x, q.z) > (o.room || 2.4) && W.clear(q.x, q.z, { y: 0.24, ...o }) ? q : null; };
  [[-1, -1, 1], [-1, 1, 0], [1, -1, 1], [1, 1, 0]].forEach(([a, e, b], i) => { const u = GATE + a * (GAP + 2), base = e < 0 ? left(u) : right(u); let s = e * (base + 1.8); for (let j = 0; j < 9 && !W.clear(at(u, s).x, at(u, s).z, { hw: 0.7, H: 13, y: 0.24 }); j++) s += e * 1.2; if (e > 0 && s > YARD - 0.8) return; const q = at(u, s); if (W.gap(q.x, q.z) < 2.2) return; const o = signal({ arm: i === 1 ? 11 : 9, board: i === 1, go: 0, flip: b, to: ['新宿駅', '靖国通り', '青梅街道'] }).clone(); put(o, u, s, 0.24, PI, { solid: [1, 1] }); seen.push(o); if (e < 0) for (const j of [0, 4.1]) put(guard().clone(), u + a * (13 + j), -(left(u + a * (13 + j)) + 0.8), 0.24, PI / 2, { solid: true }); });
  { const f = (u) => -(left(u) + 4.6), P = []; for (let u = uD + R + 4; u < len + 90; u += 30) { const q = at(u, f(u)); P.push([q.x, 19, q.z]); } if (P.length > 1) W.add(wires([P, P.map(([x, y, z]) => [x, y + 1.4, z])], { w: 0.035, sag: 1.0, colour: 0x23262e })); }
  // ---- the open square before the crossing: old trees; along the railway younger ones; lamps, machines, boxes
  { const G = [[0x27452a, 0x1f3b26, 0x335430, 0x40633a], [0x24402b, 0x1d3627, 0x2e4e30, 0x3b5d38], [0x2d4b29, 0x243f25, 0x3a592f, 0x476a38]], P = []; for (let i = 0; i < 70 && P.length < 7; i++) { const u = GATE - GAP - 12 - r() * 84, s = -(LEFT + 10.5 + r() * 3.5), q = free(u, s, { hw: 4.4, H: 12, low: 5 }); if (q && eyeAt(W, q.x, q.z) > 19 && P.every((p) => Math.hypot(p[0] - q.x, p[2] - q.z) > 11)) P.push([q.x, 0.24, q.z, r() * TAU, 1.15 + r() * 0.25]); } [2, 4, 5].forEach((n, j) => { const L = P.filter((_, i) => i % 3 === j); if (L.length) seen.push(...W.many(M.makeTree({ style: 'wild', far: true, seed: n, height: 7.6, leaves: G[j] }), L)); });
    const Q = []; for (let u = -34; u < len + 90; u += 21) { const s = YARD - 2.2, q = free(u, s, { hw: 3, H: 9, low: 4 }); if (q && eyeAt(W, q.x, q.z) > 14) Q.push([q.x, 0.24, q.z, r() * TAU, 0.92 + r() * 0.22]); } if (Q.length) seen.push(...W.many(M.makeTree({ style: 'wild', seed: 7, height: 7.4, leaves: [0x29482a, 0x213d26, 0x355630, 0x42653a], far: true }), Q)); }
  const pole = [lamp(skin, 0, night), lamp(skin, 4, night)]; let nl = 0; for (let u = -10; u < len + 40; u += 29) for (const e of [-1, 1]) { const s = e * ((e < 0 ? left(u) : right(u)) + 1.2), q = free(u + (e > 0 ? 14 : 0), s, { hw: 0.4, H: 17, room: 2.2 }); if (!q) continue; put(pole[nl++ % 2].clone(), u + (e > 0 ? 14 : 0), s, 0.24, PI / 2, { solid: [1, 1] }); if (night) W.lamp(q.x, q.z, { colour: 0xffc890, reach: 11, k: 1, on: true }); }
  for (let u = -24, i = 0; u < len + 60; u += 17, i++) for (const e of [-1, 1]) { const v = i % 3 === 1, o = v ? vending() : i % 3 === 2 ? boxes() : null; if (!o) continue; const s = e > 0 ? (v ? YARD - 1.4 : right(u) + 2) : -(v ? (u < GATE - GAP - 4 ? LEFT + 17.6 : left(u) + 3.6) : left(u) + 2); if (free(u, s, { hw: 2.2, H: 4, room: 2.6 })) { const c = o.clone(); if (v) c.scale.setScalar(0.92); put(c, u, s, 0.24, e * (PI / 2 + (v ? 0.5 : 0)), { solid: true }); } } yield;
  // ---- the people: those who wait at the crossing and go over it, those before the shops, those who walk by the railway
  const Q = [], P = [], nn = night ? 0.6 : 1, who = (l, u, s, ry, walk) => { const q = at(u, s); if (W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6, y: 0.24 }) || l.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 1.15)) return; l.push([q.x, q.z, RY + ry, walk, 0.82 + r() * 0.1]); };
  for (let i = 0; i < 44 * nn; i++) who(P, GATE - GAP - 1.5 - r() * 7, -left(GATE - 16) - 1 - r() * 14, (r() - 0.5) * 0.7, r() < 0.2 ? 0.8 : 0); for (let i = 0; i < 26 * nn; i++) who(P, GATE + GAP + 1.5 + r() * 6, -left(GATE + 16) - 1 - r() * 9, PI + (r() - 0.5) * 0.7, 0); for (let i = 0; i < 14 * nn; i++) who(P, GATE + (r() < 0.5 ? -1 : 1) * (GAP + 2 + r() * 5), right(GATE) + 1 + r() * 4, (r() - 0.5) * 0.7, 0);
  for (let i = 0; i < 30 * nn; i++) { const e = r() < 0.5 ? -1 : 1, u = GATE - GAP + 1 + r() * (2 * GAP - 2), s = (e < 0 ? -left(GATE) : right(GATE)) + e * (1.6 + r() * 6.4); who(Q, u, s, r() < 0.5 ? 0 : PI, 0.9); } for (let i = 0; i < 40 * nn; i++) { const e = r() < 0.5 ? -1 : 1, u = GATE + e * (GAP + 1.8 + r() * 6.4), s = lerp(-left(u) + 0.8, right(u) - 0.8, r()); who(Q, u, s, (r() < 0.5 ? 1 : -1) * PI / 2, 0.9); }
  for (let i = 0; i < 120 * nn; i++) { const u = r() * (len + 90) - 24, e = r() < 0.76 ? -1 : 1; if (Math.abs(u - GATE) > GAP + 2) who(P, u, e < 0 ? -(left(u) + 1 + r() * (u < GATE ? 15 : 3)) : right(u) + 1 + r() * 4, r() < 0.5 ? 0 : PI, r() < 0.75 ? 0.8 : 0); }
  crowd(W, P, { seed, y: 0.24, wear: night ? 'office' : 'town', fine: 24, tiny: 42 }); crowd(W, Q, { seed: seed + 4, y: 0.02, wear: 'office', fine: 24, tiny: 42, cuts: 6 }); yield;
  // ---- cars: along both kerbs wherever the route leaves room, and a queue at the light on the big road, both ways
  { const stood = parked(W, F0, skin, { seen }); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const s = e < 0 ? -LEFT - 15 - i * 11.6 : KERB + 15 + i * 11.6; stood(GATE + e * 3.6, s, e * PI / 2, i + (e > 0 ? 3 : 0), false); stood(GATE + e * 9, s + e * (i === 1 ? 4 : 0), e * PI / 2, i * 3 + 1, i === 1 && e < 0); if (i % 2) stood(GATE - e * 5, s + e * 5, -e * PI / 2, i + 5, false); }
    for (const e of [-1, 1]) for (let u = -40, i = e + 2; u < len + 130; i++) { const big = i % 5 === 3; if (Math.abs(u - GATE) < GAP + 16) { u += 5; continue; } if (r() < 0.75) stood(u, e * ((e < 0 ? left(u) : right(u)) - 2.3), e < 0 ? 0 : PI, i, big); u += big ? 23 : 13 + r() * 6; } } yield;
  // ---- a tap: a ring on the ground, and all three screens cut to their next picture
  let n = 0; for (const q of corners(B0 + 0.3 * K, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: night ? 0xa8ccff : 0xffffff, power: 0.7, y: 0.05 }), to = ++n; W.onTap(q.beat, () => { o.go(); tween(0.28, (t) => { uCut.value = to - 1 + t; }); }); }
  if (T.wet > 0.3) reflects(W, seen, B0, B1);
  return { at, len, drum: { u: uD, s: sD, H: D.H }, step };
}
