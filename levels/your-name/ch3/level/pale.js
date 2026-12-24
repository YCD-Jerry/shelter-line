// Nowhere: the place between two chapters, after the light has gone out over everything. It is the ground the film's own
// titles stand on: pale blue above, white along the horizon, a breath of violet below, and far off the outline of a city. One light
// road runs through it; on both sides people stand, pale and still, who know nobody. A red cord runs along the road to the two of them:
// from her hair to his wrist, while they stand back to back; then it lets go. Chapter 4 begins in the same place: PALE is its light, pale() builds it.
//
//   keys: [[BLANK, ...PALE]]      yield* pale(W, b0, b1, { cord: { her, him, from, there, joined, till } })      b0, b1: from where to where it can be seen
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { midline, rng, wave, TAU } from 'places/land.js';
import { way } from 'places/way.js';
import { crowd } from 'places/folk.js';
import { wetMat } from 'places/city.js';
import { reflects } from 'engine/mirror.js';
import { ribbon } from 'places/cord.js';
import { clamp } from 'models/core.js';

const [HOME, HOMELOOK] = light.home, AIR = 0xfbf8ff;
export const PALE = [{ ...HOME, con: 1.04, aces: 1, sat: 1.06, sun: { colour: 0xfff8f4, k: 1.0, x: 16, y: 30, z: 26 }, sky: 0xeaf4ff, ground: 0xd9c6f0, hemi: 0.72, air: AIR, top: 0xcfe6f6, exposure: 1.6, bloom: 0.12, fog: [34, 150],
  film: { ...HOME.film, zen: 0x6fb2e0, mid: 0xb4daf2, squeeze: 2.2, hor: AIR, lit: 0xffffff, sh: 0xe6dcf4, sunC: 0x000000, cum: 0, high: 0, deck: 0, star: 0, disc: 0, flare: 0, column: 0, beams: 0 } }, { ...HOMELOOK, cloud: 0, leak: 0, pool: 0.1, shade: [0.9, 0.86, 1.1] }];

export function* pale(W, b0, b1, { cord = null, crowd: people = true } = {}) {
  const p = posAt((b0 + b1) / 2), L = midline(b0, b1, { w: 4 }), r = rng(47), pair = cord ? [cord.her, cord.him].map(o => o.position) : [], off = (x, z) => Math.min(99, ...pair.map(q => Math.hypot(q.x - x, q.z - z)));
  // the ground: smooth and a little wet, so that everyone who stands on it stands in it as well
  const floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), wetMat('', { colour: 0xd6bcf2, wet: 0.15, name: 'the pale ground' }), 0, 0, 0, false); floor.receiveShadow = true; floor.name = 'the pale ground'; W.add(floor, p.x, p.z, { y: -0.02 });
  way(W, b0, b1, { kind: 'asphalt', tint: 0xffffff, glow: 0.22 }); yield;
  // far out, on both sides and at the end, a city: no more than its outline, paler the further it is
  const T = [], n = new THREE.Object3D(); for (let i = 0; i < 1500 && T.length < 190; i++) { const b = b0 - 6 + r() * (b1 - b0 + 34), s = (r() < 0.5 ? -1 : 1) * (56 + 80 * r()), q = L.bank(b, s), w = 5 + 9 * r(), h = (7 + 34 * r() ** 2.2) * (0.6 + 0.4 * wave(q.x, q.z, 0.05, 3)); if (L.off(q.x, q.z) < 50 || T.some(t => Math.hypot(t[0] - q.x, t[1] - q.z) < (t[2] + w) * 0.62)) continue; T.push([q.x, q.z, w, h, r()]); }
  const M = []; for (const [x, z, w, h, k] of T) { const put = (dx, dz, a, b, c, y) => { n.position.set(x + dx, y + b / 2, z + dz); n.scale.set(a, b, c); n.updateMatrix(); M.push(n.matrix.clone()); }; put(0, 0, w, h, w * (0.7 + 0.5 * k), 0); if (k < 0.55) put(w * 0.1, 0, w * 0.6, h * 0.16, w * 0.5, h); if (k > 0.75) put(0, 0, 0.5, h * 0.45, 0.5, h); if (k > 0.3 && k < 0.6) put(-w * 0.2, w * 0.1, w * 0.24, 2, w * 0.3, h); }
  const city = new THREE.InstancedMesh(once('unitbox', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshLambertMaterial({ color: 0xb6a6e0 }), M.length); M.forEach((m, i) => city.setMatrixAt(i, m)); city.name = 'the city far away'; city.computeBoundingSphere(); W.add(city); yield;
  // people: in twos and threes and by themselves, close together here and nobody there, grown-ups and children; the colour has
  // gone out of their clothes. Never one on the road, never one before it, never one near the two of them
  const COATS = [0xc4b4ee, 0xd8caf6, 0xaea4e2, 0xe6dcfa, 0xb8c4ee, 0xe4c6e6], A = []; if (people) for (let i = 0; i < 2600 && A.length < 210; i++) { const b = b0 - 2 + r() * (b1 - b0 + 16), s = (r() < 0.5 ? -1 : 1) * (8 + 44 * r() ** 1.3), q = L.bank(b, s); if (wave(q.x, q.z, 0.16, 5) < 0.52 || W.gap(q.x, q.z) < 6 || off(q.x, q.z) < 9 || b > 397 && b < 412 && Math.abs(s) < 17 || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6 })) continue;
    const m = 1 + Math.floor(3 * r() ** 1.5), t = r() * TAU; for (let j = 0; j < m; j++) { const x = q.x + j * (0.9 + 0.5 * r()) * Math.cos(t), z = q.z + j * (0.9 + 0.5 * r()) * Math.sin(t); if (A.some(o => Math.hypot(o[0] - x, o[1] - z) < 0.8)) continue; const a = COATS[Math.floor(r() * 6)], e = COATS[Math.floor(r() * 6)]; A.push([x, z, t + (r() - 0.5) * 1.2, 0, 0.86 + 0.22 * r(), { a, b: e, print: 0, tone: 0x8f84bc }]); } }
  const wet = crowd(W, A, { seed: 9, wear: 'office', fine: 26, do: ['stand', 'phone', 'talk', 'stand', 'phone', 'turn'] }); for (const o of wet.all) o.name = 'people who know nobody'; reflects(W, [...wet, city, ...(cord ? [cord.her, cord.him] : [])], b0, 1e9); yield;
  // the cord: it comes from the line, runs on beside the road, and goes to her hair and from there to his wrist, until it lets go
  if (cord) { const { her, him, from, there, joined, till } = cord, a = posAt(from), P0 = her.position, P1 = him.position, s0 = her.scale.x, s1 = him.scale.x, hair = [P0.x, 1.44 * s0, P0.z], q = [], n = 9;
    for (let i = 0; i < n; i++) { const t = i / n, x = a.x + 2 + (hair[0] - a.x - 2) * t, z = a.z + 3.2 + (hair[2] - a.z - 3.2) * t; q.push([x, 1.1 + (hair[1] - 1.1) * t * t + 0.9 * Math.sin(i * 1.7) * (1 - t) + 0.5, z + 1.3 * Math.sin(i * 2.1) * (1 - t)]); } q.push(hair);
    const w = [P1.x, 0.86 * s1, P1.z], mid = [(hair[0] + w[0]) / 2, Math.min(hair[1], w[1]) - 0.22 * s0, (hair[2] + w[2]) / 2], A = ribbon(q, { width: 0.13, sway: 0.3, name: 'the cord' }), B = ribbon([hair, [(hair[0] * 2 + mid[0]) / 3, (hair[1] + mid[1]) / 2, (hair[2] * 2 + mid[2]) / 3], mid, [(w[0] * 2 + mid[0]) / 3, (w[1] + mid[1]) / 2 - 0.1, (w[2] * 2 + mid[2]) / 3], w], { width: 0.075, sway: 0.1, name: 'the cord' });
    for (const o of [A, B]) { o.userData.hangs = 'from her hair to his wrist'; o.frustumCulled = false; W.add(o, 0, 0); } const nA = A.geometry.index.count, nB = B.geometry.index.count, part = (o, n, s, e) => { const m = 36; s = Math.floor(n * clamp(s) / m) * m; e = Math.floor(n * clamp(e) / m) * m; o.visible = e > s; o.geometry.setDrawRange(s, e - s); };
    W.each((b) => { part(A, nA, (b - from - 3) / (there - from), (b - from) / (there - from) + 0.12); part(B, nB, 0, Math.min((b - there) / (joined - there), 1 - (b - till) / 1.4)); }); }
  yield;
}
