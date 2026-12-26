// A pocket park: the corner that was left over between a slope and the houses, as every quarter of Tokyo has one. Trodden sand in a frame of
// concrete, a swing behind its low guard, a slide, two animals on springs, a tap to drink from, a clock on a mast, benches that look out
// over the city across a clipped hedge. Somebody has only just gone: one seat of the swing still goes to and fro.
//
//   yield* pocketPark(W, { x, z, ry, w: 30, d: 12, y: 0.24, name: '坂下児童遊園' })
//       x, z: the middle of the side with the view; ry: which way one goes in from there; w along that side, d into the park; y: the pavement round it
//       hedge  how far the hedge runs on past the two ends, [left, right] as one looks in      trees  false: none
// Twice life size like the people (size.js). Nothing in it is in anybody's way: keep it five metres off the line. What is tall asks for the camera's sight first.
import * as THREE from 'three';
import { mesh, Kit, craft, box, rod, tube, once, canvasTex, METAL, PAINT as FLAT } from 'models/core.js';
import { makeSwing, makeSlide, makeSandbox, makeSpringRider, makeBench } from 'models/play.js';
import { spare } from './lightshade.js';
import { farBroad } from 'models/broad.js';
import { plantOut } from 'models/leaves.js';
import { groundMat } from '../engine/ground.js';
import { hedge as clipped } from './hedge.js';
import { PI, TAU } from './land.js';

const { sin, cos } = Math, GREY = 0xbdb8ac, STEEL = 0xb9c0c2, YELLOW = 0xe8b83a, GREEN = 0x3f7f68;
const pole = (r, h, n = 12) => once(`park pole ${r},${h}`, () => new THREE.CylinderGeometry(r, r * 1.12, h, n)), named = (o, name) => { o.name = name; return o; };
// sand that children run on: drifts of two tones, grit close by, darker where it never quite dries
const SAND = `{ float big = gN(p * 0.16) * 0.6 + gN(p * 0.53 + 3.0) * 0.4, grit = gN(p * 17.0) * 0.6 + gN(p * 41.0) * 0.4; c *= mix(vec3(0.84, 0.82, 0.80), vec3(1.08, 1.06, 1.02), smoothstep(0.25, 0.75, big)); c *= 0.93 + 0.14 * grit * fine; c *= 1.0 - 0.24 * smoothstep(0.58, 0.74, gN(p * 0.27 + 19.0)); }`;

// the clock: two faces on a mast, as in every park
const face = () => once('park clock face', () => new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTex(256, 256, (g) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#23303a'; g.lineCap = 'butt'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * TAU); g.lineWidth = i % 5 ? 2 : 9; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, i % 5 ? -104 : -88); g.stroke(); g.restore(); }
  g.lineCap = 'round'; for (const [a, l, w] of [[8.42 / 12, 60, 12], [0.42, 90, 8]]) { g.save(); g.rotate(a * TAU); g.lineWidth = w; g.beginPath(); g.moveTo(0, 16); g.lineTo(0, -l); g.stroke(); g.restore(); } g.fillStyle = '#23303a'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); }) }));
export const parkClock = () => { const o = new THREE.Group(), H = 7.4, k = new Kit(3), drum = once('park clock drum', () => new THREE.CylinderGeometry(0.86, 0.86, 0.42, 30).rotateX(PI / 2)), rim = once('park clock rim', () => new THREE.TorusGeometry(0.86, 0.055, 8, 34));
  k.add(pole(0.12, H), GREEN, METAL, 0, H / 2, 0); k.add(pole(0.21, 0.9), GREEN, METAL, 0, 0.45, 0); k.add(drum, GREEN, METAL, 0, H + 0.8, 0); for (const e of [-1, 1]) k.add(rim, GREEN, METAL, 0, H + 0.8, e * 0.21); o.add(craft(k.geo(0)));
  for (const e of [0, 1]) { const q = mesh(once('park clock disc', () => new THREE.CircleGeometry(0.82, 30)), face(), 0, H + 0.8, e ? -0.222 : 0.222, false); q.rotation.y = e * PI; o.add(q); } return named(o, 'park clock'); };
// the tap: one drinks from the top, one washes one's hands at the side; a grating under it
export const drinkingTap = () => once('park tap', () => { const k = new Kit(5); k.add(box(1.9, 0.12, 1.5, 0.04), 0xa9a498, FLAT, 0.35, 0.06, 0); k.add(box(0.8, 0.03, 0.9, 0.01), 0x5f6463, METAL, 0.72, 0.125, 0); k.add(box(0.62, 1.42, 0.62, 0.05), 0xc9c3b6, FLAT, 0, 0.80, 0); k.add(box(0.78, 0.16, 0.78, 0.05), 0xd6d1c5, FLAT, 0, 1.56, 0); k.add(box(0.52, 0.03, 0.52, 0.01), 0x8d9290, METAL, 0, 1.645, 0);
  k.add(tube([[0, 1.62, 0.02], [0, 1.80, 0.02], [0.05, 1.88, 0.02], [0.13, 1.86, 0.02]], 0.035, 12, 7), STEEL, METAL); k.add(tube([[0.30, 1.08, 0], [0.52, 1.10, 0], [0.60, 1.04, 0], [0.60, 0.94, 0]], 0.042, 12, 7), STEEL, METAL); k.add(box(0.2, 0.05, 0.05, 0.02), STEEL, METAL, 0.46, 1.20, 0); return named(craft(k.geo(0.16, 1.4)), 'park tap'); });
// a hoop of pipe that keeps bicycles and scooters out
export const hoop = (c = STEEL) => once('park hoop' + c, () => { const k = new Kit(3), w = 0.72, h = 1.34; k.add(tube([[-w, 0, 0], [-w, h - 0.34, 0], [-w + 0.10, h - 0.10, 0], [-w + 0.34, h, 0], [w - 0.34, h, 0], [w - 0.10, h - 0.10, 0], [w, h - 0.34, 0], [w, 0, 0]], 0.065, 40, 9), c, METAL); rod(k, [-w, 0.62, 0], [w, 0.62, 0], 0.045, c); return named(craft(k.geo(0)), 'park hoop'); });
// the guard before and behind a swing
const guard = (l) => once('swing guard' + l, () => { const k = new Kit(3); for (const y of [1.10, 0.58]) rod(k, [-l / 2, y, 0], [l / 2, y, 0], y > 1 ? 0.075 : 0.05, YELLOW); for (let i = 0; i < 4; i++) k.add(pole(0.07, 1.10, 9), YELLOW, METAL, (i / 3 - 0.5) * l, 0.55, 0); return named(craft(k.geo(0)), 'swing guard'); });
// its name, on a board between two posts
const board = (name) => { const o = new THREE.Group(), k = new Kit(4); for (const e of [-1, 1]) k.add(pole(0.075, 2.5, 9), 0x7a5f45, FLAT, e * 1.42, 1.25, 0); k.add(box(3.1, 0.94, 0.12, 0.03), 0x8a6b4c, FLAT, 0, 1.94, 0); k.add(box(3.4, 0.10, 0.34, 0.03), 0x6e5540, FLAT, 0, 2.5, 0); o.add(craft(k.geo(0)));
  const m = once('park board ' + name, () => new THREE.MeshStandardMaterial({ roughness: 0.75, map: canvasTex(512, 144, (g) => { g.fillStyle = '#f1e9d6'; g.fillRect(0, 0, 512, 144); g.fillStyle = '#34463c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 72px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif'; g.fillText(name, 256, 76, 470); }) })); for (const e of [0, 1]) { const q = mesh(once('park board face', () => new THREE.PlaneGeometry(2.86, 0.78)), m, 0, 1.94, e ? -0.065 : 0.065, false); q.rotation.y = e * PI; o.add(q); } return named(o, 'park board'); };

export function* pocketPark(W, { x: X, z: Z, ry = 0, w = 30, d = 12, y = 0.24, name = '坂下児童遊園', hedge = [3, 3], trees = true } = {}) {
  const c = cos(ry), s = sin(ry), at = (u, v) => ({ x: X + c * u + s * v, z: Z - s * u + c * v }), put = (o, u, v, turn = 0, h = y) => { const p = at(u, v); return W.add(o, p.x, p.z, { y: h, ry: ry + turn }); }, V0 = 2.7, mid = V0 + d / 2, L = w / 2;
  // ---- the ground, a hand higher than the pavement, and its frame, open where one goes in
  const sand = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), groundMat(SAND, { colour: 0xd9c8a6, name: 'park sand' }), 0, 0, 0, false); put(named(sand, 'park ground'), 0, mid, 0, y + 0.10);
  { const k = new Kit(6), side = (l, u, v, turn) => k.add(box(l, 0.26, 0.3, 0.04), GREY, FLAT, u, 0.08, v, { ry: turn }); side(w + 0.3, 0, V0, 0); side(d, -L, mid, PI / 2); side(d, L, mid, PI / 2); const open = 5.4, a = -L + 4.2; side(a + L, (a - L) / 2, V0 + d, 0); side(L - a - open, (a + open + L) / 2, V0 + d, 0); const o = craft(k.geo(0)); o.name = 'park frame'; o.castShadow = false; put(o, 0, 0);
    for (const e of [0.9, 2.7, 4.5]) put(hoop().clone(), a + e, V0 + d + 0.1); put(board(name), a - 2.3, V0 + d + 0.9, 0.12); } yield;
  // ---- what one plays with. Seen from the slope below: the slide from its side, the swing from in front
  const swing = makeSwing({ seed: 3 }), S = [-L * 0.36, mid + 1.3]; put(swing, ...S, 0, y + 0.10); for (const e of [-1, 1]) put(guard(6.4).clone(), S[0], S[1] + e * 3.5, 0, y + 0.10);
  { const seats = []; swing.traverse((q) => { if (Math.abs(q.position.y - 2.7) < 1e-3 && Math.abs(Math.abs(q.position.x) - 0.85) < 1e-3) seats.push(q); }); W.each((b, dt, t) => { if (seats[0]) seats[0].rotation.x = 0.30 * sin(t * 2.3) * (0.82 + 0.18 * sin(t * 0.31)); if (seats[1]) seats[1].rotation.x = 0.03 * sin(t * 1.7 + 1); }); } yield;
  put(makeSlide({ seed: 1 }), L * 0.20, mid + 0.9, PI / 2 + 0.06, y + 0.10); yield; put(makeSpringRider({ seed: 1 }), L * 0.56, V0 + 2.6, 0.5, y + 0.10); put(makeSpringRider({ seed: 4 }), L * 0.74, V0 + 5.4, -0.7, y + 0.10); put(spare(makeSandbox({ seed: 2 })), L * 0.70, V0 + d - 2.7, 0.04, y + 0.06); yield;
  for (const [u, k] of [[-L * 0.80, 1], [-L * 0.12, 2], [L * 0.30, 3]]) put(spare(makeBench({ seed: k })), u, V0 + 1.0, PI, y + 0.10); put(drinkingTap().clone(), -L * 0.84, mid + 1.6, 0.4, y + 0.08); { const p = at(L * 0.02, V0 + d - 0.9); if (W.clear(p.x, p.z, { hw: 0.4, H: 9, y })) put(parkClock(), L * 0.02, V0 + d - 0.9, 0.35, y + 0.06); }
  // ---- the hedge along the rail, and one big tree at the far end
  { const n = 7, line = Array.from({ length: n + 1 }, (_, i) => { const p = at(-L - hedge[0] + (w + hedge[0] + hedge[1]) * i / n, 1.25 + 0.06 * sin(i * 2.1)); return [p.x, p.z]; }), o = clipped(line, { h: 1.25, w: 1.3, seed: 6, thick: 4 }); W.add(o, 0, 0, { y }); } yield;
  if (trees) { const list = [[L + 3.2, mid + 0.5, 0.86, 1], [-L * 1.16, V0 + d + 0.6, 0.62, 2.2]].filter(([u, v, k]) => { const p = at(u, v); return W.clear(p.x, p.z, { hw: 4.4 * k, H: 11 * k, y, low: 3 * k }); }).map(([u, v, k, t]) => { const p = at(u, v); return [p.x, y, p.z, t, k]; }); if (list.length) plantOut(W, farBroad('keyaki', undefined, { hue: 0.36 }), list, { hard: false }); }
  return { at };
}
