// Shinjuku, laid out from the real place (not from any picture of it): the street on the east side of the railway, looking
// south. What tells it from every other street in Japan, all of it in one view:
//   the drum      a round-fronted building with three screens side by side (13.1 x 7.4 m each, a ribbon of light under them)
//   the yard      ten tracks on a bank right beside the street, gantries one behind the other, trains both ways, and the
//                 steel girders where the big road goes through under them
//   the far ones  over the tracks the west side's towers (the twin one, the woven one), and down the line the stepped one
//                 with a clock and a spire
// The names on the signs are made up.
//
//   const S = yield* shinjuku(W, b0, b1, { time: 'day' })     day: light.noon     night: light.cityNight
//     gate      how far along the stretch the big road crosses, 0..1 (0.6); the round building stands on its far corner
//     seed      another row of houses
//   Gives back { at(u, s), len, drum }: u metres along the street from b0, s metres to the right of it
import * as THREE from 'three';
import { Kit, craft, mesh, box, rod, held, tween, canvasTex, once, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeStreetLamp } from 'models/street.js';
import { groundMat } from '../engine/ground.js';
import { reflects } from '../engine/mirror.js';
import { corners, ring, rng, clock, K, PI, TAU, lerp } from './land.js';
import { screenMat, curved, sign, wetMat, taxi, bus, hangingSigns, frame, arrow, manholes, grove } from './tokyoparts.js';
import { ASPHALT, PAVING, glassMat, towers, train, wires, stripes } from './city.js';
import { shop, SHOPS } from './shops.js';
import { crowd } from './folk.js';
import { way } from './way.js';

// metres. WIDE, UP: how wide and high the bank of the railway is; TRACK: from track to track
const WIDE = 46, UP = 3.4, TRACKS = 10, TRACK = 4.4, R = 17, FLOOR = 4.1;
const TIMES = {
  day: { wet: 0, lit: 0.02, road: 0x94949a, paving: 0xb4afa6, tone: 1, screen: 1.0 },
  night: { wet: 0.62, lit: 0.5, road: 0x3a4154, paving: 0x5c6172, tone: 0.36, screen: 1.5 },
};

// shop windows all the way round: a warm room, shelves, a coloured board over each
const fronts = () => once('drumshops', () => { const r = rng(8), t = canvasTex(512, 128, (g) => { for (let i = 0; i < 4; i++) { const x = i * 128; g.fillStyle = ['#c65a42', '#2f6f8a', '#e8b23e', '#4c7f5a'][i]; g.fillRect(x, 0, 128, 34); g.fillStyle = '#fbf6ea'; for (let j = 0; j < 5; j++) g.fillRect(x + 26 + j * 16, 11, 11, 12); const l = g.createLinearGradient(0, 34, 0, 128); l.addColorStop(0, '#fff0cc'); l.addColorStop(1, '#c08a56'); g.fillStyle = l; g.fillRect(x, 34, 128, 94); for (let y = 0; y < 3; y++) for (let j = 0; j < 15; j++) { g.fillStyle = ['#8a4a3a', '#46708a', '#e9d9b0', '#b7793c', '#6d8a5c'][Math.floor(r() * 5)]; const h = 9 + r() * 9; g.fillRect(x + 6 + j * 8, 64 + y * 22 - h, 6, h); } g.fillStyle = '#3a4048'; for (const e of [0, 62, 124]) g.fillRect(x + e, 34, 4, 94); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4.5, 1); return t; });
const rooms = () => once('drumrooms', () => { const r = rng(5), t = canvasTex(512, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0, on = true; x < 48; x++) { if (x % 6 === 0) on = r() < 0.6; g.fillStyle = on ? ['#ffdca4', '#ffe6bc'][Math.floor(r() * 2)] : '#16203a'; g.fillRect(x * 10.67, y * 32, 11, 32); } }); return t; });

// ---------------------------------------------------------------- the round building: it looks toward +z
function drumHouse(uCut, uBeat, night, screen) {
  const g = new THREE.Group(), k = new Kit(11), F = 8, H = 5.2 + F * FLOOR; g.name = 'the round building';
  const tubeOf = (r, h, y, c, m = FLAT, seg = 72) => k.add(new THREE.CylinderGeometry(r, r, h, seg), c, m, 0, y + h / 2, 0);
  tubeOf(R + 0.5, 0.7, 4.5, 0xe9ecee);                        // the shops at its foot, set back under a lip
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.add(box(0.7, 4.6, 0.5, 0.03), 0xd8dcdf, FLAT, Math.sin(a) * (R - 0.2), 2.3, Math.cos(a) * (R - 0.2), { ry: a }); }
  for (let f = 0; f <= F; f++) tubeOf(R, f === F ? 1.8 : 1.25, 5.2 + f * FLOOR, 0xeef0f0);          // glass, and a white band at every floor
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.add(new THREE.BoxGeometry(0.16, H - 5.2, 0.16), 0xc9d0d5, METAL, Math.sin(a) * (R - 0.1), 5.2 + (H - 5.2) / 2, Math.cos(a) * (R - 0.1), { ry: a }); }
  tubeOf(R * 0.55, 4.4, H + 1.6, 0xcdd3d6); k.add(box(5, 3, 4, 0.05), 0xaeb7bd, METAL, 4, H + 3.2, -5);
  // the glass between the bands holds the sky (after dark the offices behind it are lit), and the shops at its foot are open
  g.add(mesh(new THREE.CylinderGeometry(R - 0.25, R - 0.25, H - 5.2, 72, 1, true), night ? new THREE.MeshStandardMaterial({ map: rooms(), emissive: 0xffffff, emissiveMap: rooms(), emissiveIntensity: 0.8 }) : glassMat(0x3a5f86, 0.85), 0, 5.2 + (H - 5.2) / 2, 0, false), mesh(new THREE.CylinderGeometry(R - 0.7, R - 0.7, 4.6, 72, 1, true), new THREE.MeshStandardMaterial({ map: fronts(), roughness: 0.5, emissive: 0xffffff, emissiveMap: fronts(), emissiveIntensity: night ? 0.9 : 0.35 }), 0, 2.3, 0, false));
  // the frame the screens hang in: dark, a hand's breadth proud of the wall
  const W1 = 13.1 / (R + 0.6), gap = 0.035, y0 = 14.0, y1 = y0 + 7.4, half = W1 * 1.5 + gap * 2; const frame = curved([[-half - 0.03, half + 0.03, y0 - 2.5, y1 + 0.8]], R + 0.35, 64); frame.deleteAttribute('aN');
  g.add(craft(k.geo(0)), mesh(frame, new THREE.MeshStandardMaterial({ color: 0x141a22, roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0, false));
  const pics = mesh(curved([-1, 0, 1].map((i) => { const m = i * (W1 + gap); return [m - W1 / 2, m + W1 / 2, y0, y1, i + 1]; }), R + 0.6), screenMat(uCut, uBeat, screen), 0, 0, 0, false); pics.name = 'screens'; pics.receiveShadow = false; g.add(pics);
  const say = (text, a0, a1, y, h, r, bg, fg, p) => { const q = curved([[a0, a1, y, y + h]], r, 32); q.deleteAttribute('aN'); g.add(mesh(q, sign(text, 1024, Math.round(1024 * h / ((a1 - a0) * r)), bg, fg, p), 0, 0, 0, false)); };
  say('ひかり坂ビジョン　　HIKARIZAKA VISION　　ひかり坂ビジョン', -half, half, y0 - 1.7, 1.15, R + 0.6, '#0b1422', '#ffd873', night ? 1.3 : 0.55);
  say('ひかり坂会館', -0.42, 0.42, H - 1.0, 2.9, R + 0.25, '#f3f3ef', '#c8372d', night ? 0.8 : 0.12);
  return { g, H };
}

// ---------------------------------------------------------------- the woven tower: a tall egg wrapped in white bands
function wovenTower(h, w, night) {
  const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new THREE.Vector2(Math.max(0.02, w * Math.pow(Math.sin(PI * (0.19 + 0.81 * t)), 0.62)), t * h)); }
  const tex = once('woven' + night, () => { const t = canvasTex(256, 256, (c) => { c.fillStyle = night ? '#1b2a44' : '#456a90'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) { c.fillStyle = night ? (y % 48 ? '#24385a' : '#d9a868') : (y % 32 ? '#5f86ac' : '#3a5b7e'); c.fillRect(0, y, 256, 8); } c.strokeStyle = night ? '#8a96b4' : '#f4f6f8'; c.lineWidth = 15; for (let i = -2; i < 4; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * 128, s > 0 ? 0 : 256); c.lineTo(i * 128 + 256, s > 0 ? 256 : 0); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); return t; });
  const o = mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: night ? 0.35 : 0.05 }), 0, 0, 0, false); o.name = 'the woven tower'; return o;
}

export function* shinjuku(W, B0, B1, { time = 'day', gate = 0.6, seed = 21 } = {}) {
  const T = TIMES[time], night = time === 'night', r = rng(seed), seen = [], { t: step } = clock(B0, B1);
  // a straight street: u metres along it, s to the right; its kerbs (left, right) keep three metres off the route
  const { at, put, len, RY, left, right, pavement } = frame(W, B0, B1); let KERB = 0, LEFT = 0; for (let u = -100; u < len + 60; u += 3) { KERB = Math.max(KERB, right(u)); LEFT = Math.max(LEFT, left(u)); } const YARD = KERB + 5;        // (KERB, LEFT: at their widest)
  const A = -110, Z = len + 330, MID = (A + Z) / 2, LONG = Z - A, GATE = len * gate;         // GATE: where the big road goes through under the railway
  // ---- the ground: road, pavements, the big road across
  const flat = (w, d, u, s, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, u, s, y); };
  flat(620, LONG + 200, MID, 0, 0, wetMat(ASPHALT, { colour: T.road, wet: T.wet, name: 'shinjuku' + time }), 'street'); way(W, B0, B1, { kind: 'city', y: 0.03 });
  const pave = wetMat(PAVING, { colour: T.paving, wet: T.wet * 0.6, name: 'shinjukupave' + time });
  for (const [u0, u1] of [[A, GATE - 11], [GATE + 11, Z]]) { pavement(u0, u1, 1, YARD + 1, pave); pavement(u0, u1, -1, 92, pave); } yield;
  { const S = [], bar = (u, s, w, d) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY]); }; for (const e of [-14.4, 14.4]) for (let s = -left(GATE + e) + 1; s <= right(GATE + e) - 1; s += 1.5) bar(GATE + e, s, 0.75, 4.6); for (let u = A; u < Z; u += 9) if (Math.abs(u - GATE) > 19) for (const s of [-left(u) + 0.7, right(u) - 0.7]) bar(u, s, 0.16, 6); for (let u = A; u < Z; u += 9) if (Math.abs(u - GATE) > 22) bar(u, (right(u) - left(u)) / 2, 0.2, 5); for (let s = -80; s < 80; s += 8) if (s < -LEFT - 1 || s > KERB + 1) bar(GATE, s, 4.2, 0.18); for (const u of [GATE - 24, GATE - 58, GATE + 40]) for (const e of [-1, 1]) arrow(S, at, RY, u, (right(u) - left(u)) / 2 + e * 3.4, e > 0); W.add(stripes(S), 0, 0, { y: 0.02 }); W.add(manholes(at, RY, r, -30, len + 20, () => 5), 0, 0, { y: 0.018 }); }
  // ---- the bank the railway lies on, open where the road goes through, and the girders over the gap
  const sC = YARD + WIDE / 2, stone = groundMat('{ vec2 q = vec2((vGp.x + vGp.z) / 2.6, vGp.y / 0.85); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q), e = min(f, 1.0 - f) * vec2(2.6, 0.85); c *= (0.84 + 0.22 * gH(floor(q))) * (0.8 + 0.3 * gN(vec2(p.x * 0.5, vGp.y))); c *= 1.0 - 0.35 * gLine(min(e.x, e.y), 0.05) * fine; rough = 0.9; }', { colour: night ? 0x6c7080 : 0xa39c90, name: 'bank' });
  const gravel = groundMat('{ c *= 0.72 + 0.5 * gN(p * 2.6) * fine + 0.25 * (1.0 - fine); c *= 0.9 + 0.2 * gN(p * 0.2); rough = 1.0; }', { colour: night ? 0x4e4a50 : 0x8d7f72, name: 'gravel' });
  for (const [u0, u1] of [[A, GATE - 11], [GATE + 11, Z]]) { const o = mesh(new THREE.BoxGeometry(WIDE, UP, u1 - u0), stone, 0, 0, 0, false); o.receiveShadow = true; o.name = 'railway bank'; put(o, (u0 + u1) / 2, sC, UP / 2, 0, { solid: true }); }
  flat(WIDE - 0.6, LONG, MID, sC, UP + 0.02, gravel, 'gravel');
  { const k = new Kit(4), teal = 0x5f8a86; for (const x of [-WIDE / 2, WIDE / 2]) { k.add(box(0.5, 2.3, 23.6, 0.03), teal, METAL, x, UP + 0.1, 0); for (const y of [-1.0, 1.25]) k.add(box(1.1, 0.16, 23.6, 0.02), 0x76a19c, METAL, x, UP + 0.1 + y, 0); for (let i = -7; i <= 7; i++) k.add(box(0.8, 2.1, 0.12, 0.01), 0x537c78, METAL, x, UP + 0.1, i * 1.6); } k.add(box(WIDE - 1, 0.5, 23, 0.02), 0x3c4a50, METAL, 0, UP - 0.7, 0); for (const z of [-4, 4]) for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(0.35, 0.35, UP - 0.9, 12), 0x8fa09f, METAL, -WIDE / 2 + 4 + i * 7.6, (UP - 0.9) / 2, z); const o = craft(k.geo(0)); o.name = 'girders'; put(o, GATE, sC); } yield;
  // rails and sleepers, all in two draws
  const S0 = YARD + 3.2, sOf = (i) => S0 + i * TRACK; { const G = [], B = [], bar = (l, u, s, w, d) => { const q = at(u, s); l.push([q.x, q.z, w, d, RY]); }; for (let i = 0; i < TRACKS; i++) { for (const e of [-0.72, 0.72]) bar(G, MID, sOf(i) + e, 0.14, LONG); for (let u = A + 60; u < len + 130; u += 1.5) bar(B, u, sOf(i), 2.5, 0.42); } W.add(stripes(B, { colour: night ? 0x5c5a62 : 0xb4aca0, op: 0.85, name: 'sleepers' }), 0, 0, { y: UP + 0.05 }); W.add(stripes(G, { colour: night ? 0xaab4d8 : 0xe6ebf0, op: 1, name: 'rails' }), 0, 0, { y: UP + 0.12 }); }
  // the fence on the edge of the bank
  { const k = new Kit(6), n = 14; for (const y of [0.5, 1.5]) k.add(box(0.07, 0.07, n * 2, 0.01), 0xdfe5e8, METAL, 0, y, 0); for (let i = 0; i <= n; i++) k.add(box(0.06, 1.6, 0.06, 0.01), 0xdfe5e8, METAL, 0, 0.8, (i - n / 2) * 2); const f = craft(k.geo(0)); f.name = 'fence'; const P = []; for (let u = A + 40; u < len + 150; u += n * 2) { const q = at(u, YARD + 0.4); P.push([q.x, UP, q.z, RY]); } W.many(f, P); } yield;
  // the gantries: a mast on either side of the yard and a lattice beam over all ten tracks, one behind the other to the horizon
  { const k = new Kit(9), c = night ? 0x5b6580 : 0x8e9aa6, H = 8.6, a = -WIDE / 2 + 0.9, b = WIDE / 2 - 0.9; for (const x of [a, 0, b]) for (const e of [-0.35, 0.35]) k.add(box(0.18, H, 0.18, 0.01), c, METAL, x + e, H / 2, 0); for (const y of [H - 1.1, H]) k.add(box(WIDE - 1.4, 0.16, 0.16, 0.01), c, METAL, 0, y, 0); const n = 30; for (let i = 0; i < n; i++) { const x0 = lerp(a, b, i / n), x1 = lerp(a, b, (i + 1) / n); rod(k, [x0, i % 2 ? H : H - 1.1, 0], [x1, i % 2 ? H - 1.1 : H, 0], 0.05, c); } for (let i = 0; i < TRACKS; i++) { const x = WIDE / 2 - (sOf(i) - YARD); k.add(box(0.1, 1.5, 0.1, 0.01), c, METAL, x + 0.9, H - 1.8, 0); rod(k, [x + 0.9, H - 2.4, 0], [x - 0.3, H - 2.7, 0], 0.045, 0xdfe5e8); }
    const g = craft(k.geo(0)); g.name = 'gantry'; const P = []; for (let u = GATE - 78; u < len + 260; u += 26) { const q = at(u, sC); P.push([q.x, UP, q.z, RY]); } W.many(g, P);
    const run = (s, y) => { const l = []; for (let u = GATE - 78; u < len + 260; u += 26) { const q = at(u, s); l.push([q.x, y, q.z]); } return l; }; W.add(wires(Array.from({ length: TRACKS }, (_, i) => [run(sOf(i), UP + 5.9), run(sOf(i), UP + 7.0)]).flat(), { w: 0.03, sag: 0.35, colour: night ? 0x46506c : 0x4a5563 })); } yield;
  // ---- the trains: both ways, on every other track, each in its line's colour
  [[0, 1, 0x7fc342, 2, 17], [2, -1, 0xf0862e, 6, 21], [4, 1, 0xf5cf3a, 9, 16], [6, -1, 0x7fc342, 0, 18], [8, 1, 0xf0862e, 5, 22]].forEach(([track, way1, band, from, v]) => { const o = train({ cars: 7, band }), half = o.userData.length / 2, s = sOf(track); o.userData.hangs = 'on its rails'; o.scale.setScalar(1.12); put(o, 0, s, UP + 0.1, way1 > 0 ? 0 : PI); seen.push(o);
    W.each((b) => { const d = (((b - B0) / K + from) * v * 0.62) % 420 - 150, u = way1 > 0 ? d + half : len + 120 - d - half, q = at(u, s); o.position.x = q.x; o.position.z = q.z; o.visible = u > A && u < Z - 40; }); }); yield;
  // ---- the round building, turned to the one who comes down the street
  const uCut = held({ value: 0 }), uBeat = { value: 0 }, uD = GATE + 13 + R, sD = -(left(GATE + 13 + R) + R + 3), D = drumHouse(uCut, uBeat, night, T.screen); W.each((b) => { uBeat.value = b; });
  put(D.g, uD, sD, 0.24, PI + 0.62, { solid: true }); seen.push(D.g); if (night) for (const e of [-14, 0, 14]) { const q = at(uD + e, -left(uD + e) - 1); W.lamp(q.x, q.z, { colour: 0xa8ccff, reach: 13, k: 1.0, on: true }); } yield;
  // the row of houses: behind an open square before the crossing (so that the round building is seen from far), on the street after it
  const spots = Array.from({ length: SHOPS }, () => []), hung = []; let v = seed, nth = 0; for (let u = A + 40; u < len + 170;) { v = (v * 5 + 3) % 97; const i = v % SHOPS, [w, h, d] = shop(i).userData.size, mid = u + w / 2; u += w + 0.2; if (Math.abs(mid - uD) < R + w / 2 + 2 || Math.abs(mid - GATE) < 14 + w / 2) continue; const front = mid < GATE ? LEFT + 15 : Math.max(left(mid - w / 2), left(mid), left(mid + w / 2)) + 4.6, q = at(mid, -(front + d / 2)); spots[i].push([q.x, 0.24, q.z, RY - PI / 2]);
    if (mid > len + 110) continue; for (const [e, y, k] of [[-0.42, 8.6, 1], [0.1, 12.6, 1.25]]) { if (y + 3.4 * k > h + 1 || r() < 0.12) continue; const p = at(mid + e * w, -(front - 0.95 * k)); hung.push([p.x, y, p.z, RY + PI, 1.6 * k, 6.2 * k, nth++ * 5 + 2]); } if (nth % 3 === 0) { const p = at(mid, -(front + 1.2)); hung.push([p.x, h + 3.4, p.z, RY - PI / 2 - 0.5, 1.7, 5.6, nth * 7 + 1]); } }
  for (let i = 0; i < SHOPS; i++) seen.push(...W.many(shop(i), spots[i])); { const o = hangingSigns(hung, night ? 0.9 : 0.12); W.add(o); seen.push(o); } yield;
  // ---- the towers. Near ones left of the street; over the tracks the west side; down the line the stepped one
  const N = [], far = (u, s, w, d, h, t = 0) => { const q = at(u, s); N.push([q.x, q.z, w, d, h, RY + t]); };
  for (let u = -40; u < len + 210; u += 25) for (const s of [-54, -84]) { if (Math.abs(u - uD) < 34 && s > -60) continue; far(u + r() * 8, s - r() * 10, 15 + r() * 8, 15 + r() * 6, (s < -60 ? 42 : 26) + r() * 26); }
  for (let u = 20; u < len + 260; u += 23) far(u, YARD + WIDE + 14 + r() * 8, 16 + r() * 7, 14 + r() * 8, 13 + r() * 17);          // the low houses along the other edge of the yard
  for (const [u, s, w, d, h] of [[150, 128, 26, 26, 84], [205, 112, 30, 20, 92], [250, 168, 27, 27, 104], [300, 128, 34, 18, 88], [120, 170, 30, 22, 80], [330, 205, 28, 28, 98]]) far(u, s, w, d, h, 0.2);
  seen.push(towers(W, N, { lit: T.lit, seed, tone: T.tone, shadow: false, name: 'towers of Shinjuku' })); yield;
  const col = (w, y, h, u, s, c, sd, kind = 0, d = w, t = 0) => { const q = at(u, s); return [q.x, y, q.z, w, h, d, RY + t, c, sd, kind]; };
  // the twin one: a broad body, two heads, each a square with a smaller one turned on top of it
  const tw = { u: 235, s: 118 }, own = [col(46, 0, 66, tw.u, tw.s, 0xd3d6da, 11, 0, 20)]; for (const e of [-14.5, 14.5]) own.push(col(16, 66, 30, tw.u, tw.s + e, 0xd3d6da, 12, 0, 17), col(12, 96, 11, tw.u, tw.s + e, 0xe2e4e6, 13, 0, 12, PI / 4), col(9, 107, 4, tw.u, tw.s + e, 0xc4c9cf, 14, 1));
  // the stepped one: every storey-block a little narrower than the last, a clock near the top, a spire
  const st = { u: len + 330, s: 8 }, steps = [[25, 0, 58], [21.5, 58, 13], [18, 71, 11], [14.5, 82, 9], [11, 91, 8], [7.5, 99, 7], [4.4, 106, 6]]; steps.forEach(([w, y, h], i) => own.push(col(w, y, h, st.u, st.s, i % 2 ? 0xe6dfd2 : 0xf1ebdf, i * 7 + 3, i ? 1 : 0)));
  seen.push(towers(W, [], { list: own, lit: T.lit, seed: 3, tone: T.tone, shadow: false, name: 'the two everybody knows' }));
  { const k = new Kit(3), c = night ? 0x9aa4bc : 0xe8ebee; k.add(new THREE.CylinderGeometry(0.12, 1.0, 26, 8), c, METAL, 0, 125, 0); for (const [w, y] of steps.slice(1)) for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(new THREE.ConeGeometry(0.55, 4.5, 6), c, METAL, x * w * 0.5, y + 1.6, z * w * 0.5); k.add(new THREE.CylinderGeometry(4.3, 4.3, 0.5, 36).rotateX(PI / 2), 0xf7f7f3, FLAT, 0, 87, -7.6); k.add(box(0.45, 3.6, 0.2, 0.02), 0x2a3448, FLAT, 0, 88.5, -8.0); k.add(box(2.7, 0.45, 0.2, 0.02), 0x2a3448, FLAT, -1.2, 87, -8.0); put(craft(k.geo(0)), st.u, st.s); }
  put(wovenTower(100, 15.5, night), 178, 84); yield;
  // ---- what stands along the pavements: round trees and lamps on the railway's side, people who go to work
  const free = (u, s, o) => { const q = at(u, s); return Math.abs(u - GATE) > 15 && W.gap(q.x, q.z) > (o.room || 2.4) && W.clear(q.x, q.z, o) ? q : null; };
  { const P = [], Q = []; for (let u = -30; u < len + 60; u += 15) { const q = free(u, right(u) + 2.6, { hw: 2, H: 6, y: 0.24, low: 2.2 }); if (q) P.push([q.x, 0.24, q.z, r() * TAU, 0.62]); }
    for (const [c, m] of [[GATE - 34, 6], [GATE - 62, 5], [GATE - 86, 4]]) for (let i = 0; i < m * 3; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 9, u = c + Math.cos(a) * d, q = free(u, -(left(u) + 11 + Math.sin(a) * d * 0.6), { hw: 2.4, H: 7, y: 0.24, low: 2.2 }); if (q && P.every((p) => Math.hypot(p[0] - q.x, p[2] - q.z) > 4.6)) P.push([q.x, 0.24, q.z, r() * TAU, 0.7 + r() * 0.32]); }
    for (let u = GATE - 80; u < GATE - 16; u += 8) { const q = free(u, -left(u) - 3 - r(), { hw: 0.8, H: 1, room: 2.2 }); if (q) Q.push([q.x, 0.24, q.z, RY + PI / 2]); } grove(W, P); W.many(M.makePlanter({ seed: 3 }), Q); }
  for (let u = -6; u < len + 20; u += 26) { const s = -left(u) - 1, q = free(u, s, { hw: 0.5, H: 6, y: 0.24 }); if (!q) continue; put(makeStreetLamp({ light: night }), u, s, 0.24, -PI / 2, { solid: true }); if (night) W.lamp(q.x, q.z, { colour: 0xffc890, reach: 9, k: 1, on: true }); }
  // people in knots, not in a file: those who wait at the crossing, those before the shops, those who walk by the railway
  const F = [], who = (u, s, ry, walk) => { const q = at(u, s); if (W.gap(q.x, q.z) < 1.9 || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6, y: 0.24 }) || F.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 1)) return; F.push([q.x, q.z, RY + ry, walk, 0.82 + r() * 0.1]); };
  for (let i = 0; i < (night ? 14 : 30); i++) who(GATE - 12.6 - r() * 4.5, -left(GATE - 14) - 0.8 - r() * 11, (r() - 0.5) * 0.7, 0); for (let i = 0; i < (night ? 6 : 14); i++) who(GATE + 12.8 + r() * 3, right(GATE + 14) + 0.8 + r() * 3.5, PI + (r() - 0.5) * 0.7, 0);
  for (let i = 0; i < (night ? 44 : 92); i++) { const u = r() * (len + 70) - 14, e = r() < 0.72 ? -1 : 1; if (Math.abs(u - GATE) > 14) who(u, e < 0 ? -(left(u) + 0.9 + r() * (u < GATE ? 13 : 3)) : right(u) + 0.9 + r() * 2.6, r() < 0.5 ? 0 : PI, r() < 0.8 ? 0.8 : 0); }
  crowd(W, F, { seed, y: 0.24, wear: night ? 'office' : 'town' }); yield;
  // ---- cars: taxis and buses along both kerbs wherever the route leaves room, and a queue at the light on the big road, both ways
  { const kinds = [[0xf2b81e, 0xd8452e], [0x20262e, 0xe8ebee], [0x2f7a4e, 0xf2d24a], [0xe8ebee, 0x2a62a8]], P = kinds.map(() => []), B = [], car = (u, s, ry, i, big) => { const q = at(u, s), hd = big ? 9.6 : 4.7, c = Math.cos(RY + ry), n = Math.sin(RY + ry); if ([-1, -0.5, 0, 0.5, 1].some((e) => W.gap(q.x + n * hd * e, q.z + c * hd * e) < 3.9) || !W.clear(q.x, q.z, { hw: 2, hd, H: big ? 5.8 : 3.6, ry: RY + ry })) return false; (big ? B : P[i % 4]).push([q.x, q.z, RY + ry]); return true; };
    for (const e of [-1, 1]) for (let u = -34, i = e + 1; u < len + 110; i++) { const big = i % 5 === 3, k = e < 0 ? left(u) : right(u); if (Math.abs(u - GATE) < 26) { u += 6; continue; } if (r() < 0.8) car(u, e * (k - 2.3), e < 0 ? 0 : PI, i, big); u += big ? 22 : 11 + r() * 5; }
    for (let i = 0; i < 6; i++) { car(GATE - 4.6, -LEFT - 7 - i * 11, PI / 2 * -1, i + 1, i === 2); car(GATE + 4.6, KERB + 9 + i * 11, PI / 2, i, false); }
    P.forEach((l, i) => l.forEach(([x, z, ry]) => { const o = taxi(...kinds[i]).clone(); W.add(o, x, z, { ry, solid: true }); seen.push(o); })); for (const [x, z, ry] of B) { const o = bus(0xf0f2f2, 0x2f8a62).clone(); W.add(o, x, z, { ry, solid: true }); seen.push(o); } } yield;
  // ---- a tap: a ring on the ground, and all three screens cut to their next picture
  let n = 0; for (const q of corners(B0 + 0.3 * K, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: night ? 0xa8ccff : 0xffffff, power: 0.7, y: 0.05 }), to = ++n; W.onTap(q.beat, () => { o.go(); tween(0.28, (t) => { uCut.value = to - 1 + t; }); }); }
  if (T.wet > 0.3) reflects(W, seen, B0, B1);
  return { at, len, drum: { u: uD, s: sD, H: D.H }, step };
}
