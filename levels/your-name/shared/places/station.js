// A station at nightfall. Two trains, one on either side of the platform, hers with the red band and his with the blue: they
// were on the same platform once, on different days. The red cord goes from the one door to the other through the air, and
// on the ground is the line the other one drew, crossing this one again and again. Then her train leaves, and his.
// Bright: the trains' windows. Quiet: the blue of the hour. One accent: the red.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rbox, METAL, PAINT as FLAT, once } from 'models/core.js';
import { makeVendingMachine } from 'models/street.js';
import { makeBench } from 'models/play.js';
import { midline, corners, ring, rng, smooth, clock, K, STEP, PI } from './land.js';
import { SKY } from '../engine/skies.js';
import { way } from './way.js';
import { motes } from './air.js';
import { ribbon } from './cord.js';
import { crowd } from './folk.js';
import { reflects } from '../engine/mirror.js';
import { wetMat, PAVING, towers, train, wires, stripes } from './city.js';
import { diary, someone } from './touches.js';

const HALF = 11.5, TRACK = HALF + 3.7, BIG = 1.9;       // half the platform; the middle of a track; how much larger than the street's a train is here
// the windows of a train after dark: lamps along the ceiling, and people standing in front of them
const LIT = () => once('trainlit', () => new THREE.ShaderMaterial({ clipping: true, uniforms: { mid: SKY.mid }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    varying vec3 vP; varying float vD; void main() { vP = position; vec4 w = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vP.x += floor(w.x + w.z) * 3.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vD = -mvPosition.z; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <common>
    #include <clipping_planes_pars_fragment>
    uniform vec3 mid; varying vec3 vP; varying float vD; float H(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
    void main() {
    #include <clipping_planes_fragment>
    float y = vP.y - 2.0; vec3 c = mix(vec3(1.0, 0.62, 0.30), vec3(1.25, 0.98, 0.66), smoothstep(0.0, 0.9, y)); c += vec3(0.7, 0.62, 0.48) * smoothstep(0.05, 0.02, abs(y - 0.86));
    for (int k = 0; k < 2; k++) { float s = 0.46 + 0.2 * float(k), z = vP.z / s + float(k) * 0.4, i = floor(z), r = H(i + float(k) * 71.0); if (r > 0.5) { float h = 0.42 + 0.28 * H(i + 9.0), x = (fract(z) - 0.5) * s; float body = max(step(length(vec2(x, (y - h) * 0.86)), 0.095), step(abs(x), 0.17) * step(y, h - 0.12)); c = mix(c, vec3(0.20, 0.10, 0.12) + 0.12 * float(k), body * 0.9); } }
    gl_FragColor = vec4(mix(c, mid, smoothstep(60.0, 190.0, vD) * 0.55), 1.0); }` }));
export function litTrain(band, cars) { const g = train({ cars, band }); g.traverse(m => { if (m.isMesh && m.material.name === '' && m.geometry.index && m.geometry.attributes.position.count === 88) m.material = LIT(); }); g.scale.setScalar(BIG); return g; }
// a lamp of the platform: one post, two arms, a long tube under each
function lampPost() {
  const g = new THREE.Group(), k = new Kit(5); k.add(new THREE.CylinderGeometry(0.13, 0.17, 8.4, 10), 0x46507a, METAL, 0, 4.2, 0); k.add(box(0.5, 0.3, 0.5, 0.05), 0x3a4468, METAL, 0, 0.15, 0); k.add(box(5.6, 0.16, 0.22, 0.03), 0x46507a, METAL, 0, 8.3, 0); for (const s of [-1, 1]) k.add(box(2.2, 0.14, 0.42, 0.03), 0xdfe4f0, METAL, s * 1.6, 8.16, 0); g.add(craft(k.geo(0)));
  const m = once('tube', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.62, 1.2) })); for (const s of [-1, 1]) g.add(mesh(box(2.0, 0.09, 0.2, 0.02), m, s * 1.6, 8.05, 0, false)); g.name = 'platform lamp'; return g;
}
// the board with the station's name: no letters, only the line, the two stops beside it and a dot for here
function nameBoard() {
  const g = new THREE.Group(), k = new Kit(6); for (const s of [-1, 1]) k.add(box(0.16, 4.4, 0.16, 0.03), 0x46507a, METAL, s * 2.7, 2.2, 0); k.add(rbox(6.0, 2.2, 0.26, 0.08), 0x39436a, METAL, 0, 3.7, 0); g.add(craft(k.geo(0)));
  const q = new Kit(7), W = 0xfdfaf2; q.add(box(5.6, 1.9, 0.02, 0.005), W, FLAT, 0, 3.7, 0.15); q.add(box(5.6, 0.34, 0.03, 0.005), 0xe0301e, FLAT, 0, 3.2, 0.16); q.add(box(0.62, 0.62, 0.04, 0.01), 0x2f8fff, FLAT, 0, 3.2, 0.17); for (const [x, w] of [[-0.7, 0.5], [0, 0.5], [0.7, 0.5]]) q.add(box(w, 0.5, 0.03, 0.01), 0x2a3150, FLAT, x, 4.1, 0.16); for (const s of [-1, 1]) q.add(box(0.9, 0.16, 0.03, 0.01), 0x8a90a8, FLAT, s * 2.0, 3.62, 0.16); const f = craft(q.geo(0)); f.material = f.material.clone(); f.material.emissive = new THREE.Color(0xffffff); f.material.emissiveIntensity = 0.12; g.add(f); g.name = 'station board'; return g;
}

export function* station(W, B0, B1, { diary: book = true, leave = 5.6, come = 2.6, go = 8.8, seed = 60 } = {}) {
  const r = rng(seed), { t: T0 } = clock(B0, B1), L = midline(B0, B1, { w: 4 }), p0 = L.mid(B0), p1 = L.mid(B1), len = Math.hypot(p1.x - p0.x, p1.z - p0.z), D = [(p1.x - p0.x) / len, (p1.z - p0.z) / len], RY = Math.atan2(D[0], D[1]), seen = [], back = [];
  // along the platform and across it, in metres: u = 0 at the first beat; s to the right
  const at = (u, s) => ({ x: p0.x + D[0] * u - D[1] * s, z: p0.z + D[1] * u + D[0] * s, ry: RY }), put = (o, u, s, ry = 0, opt = {}) => { const q = at(u, s); W.add(o, q.x, q.z, { ry: RY + ry, ...opt }); seen.push(o); return o; }, slab = (w, h, d, u, s, y, m, name) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, 0, 0, 0, false); o.name = name; o.receiveShadow = true; const q = at(u, s); W.add(o, q.x, q.z, { ry: RY, y }); return o; };
  const per = len / (B1 - B0), U = (b) => (b - B0) * per, FAR = 200 + len / 2, MID = len / 2 + 20;
  way(W, B0, B1, { kind: 'city', y: 0.03 });
  // ---- the platform: washed tiles, the yellow line one stands behind, a white edge; the tracks lie lower
  const flat = mesh(new THREE.PlaneGeometry(HALF * 2, FAR * 2).rotateX(-PI / 2), wetMat(PAVING, { colour: 0x666e98, wet: 0.62, name: 'platform' }), 0, 0, 0, false); flat.name = 'platform'; { const q = at(MID, 0); W.add(flat, q.x, q.z, { ry: RY }); }
  const wall = new THREE.MeshStandardMaterial({ color: 0x5a628a, roughness: 0.9 }), bed = new THREE.MeshStandardMaterial({ color: 0x2c3354, roughness: 1 }); for (const s of [-1, 1]) slab(0.5, 2.6, FAR * 2, MID, s * (HALF - 0.24), -1.31, wall, 'platform edge'); { const q = at(MID, 0), o = mesh(new THREE.PlaneGeometry(640, 640).rotateX(-PI / 2), bed, 0, 0, 0, false); o.name = 'track bed'; W.add(o, q.x, q.z, { y: -2.55 }); }
  { const Y = [], E = [], R = [], bar = (s, w) => { const q = at(MID, s); return [q.x, q.z, w, FAR * 2, RY]; }; for (const s of [-1, 1]) { Y.push(bar(s * (HALF - 2.3), 0.85)); E.push(bar(s * (HALF - 0.3), 0.5)); for (const t of [TRACK - 1.4, TRACK + 1.4]) R.push(bar(s * t, 0.16)); } W.add(stripes(Y, { colour: 0xf2c230, name: 'yellow line' }), 0, 0, { y: 0.02 }); W.add(stripes(E, { colour: 0xf2f4fa, name: 'platform edge line' }), 0, 0, { y: 0.02 }); W.add(stripes(R, { colour: 0xb8c0d8, name: 'rails' }), 0, 0, { y: -2.4 }); } yield;
  // ---- the trains. Hers stands with its lamps on and leaves; his comes in the other way and goes too (leave, come, go: steps into the place)
  const her = litTrain(0xe0301e, 5), his = litTrain(0x2f7fe8, 5), carsLen = her.userData.length * BIG; for (const o of [her, his]) { W.add(o, p0.x, p0.z, { y: -1.75 }); o.userData.hangs = 'on its rails'; seen.push(o); }
  const run = (o, s, turn, u) => { const q = at(u, s); o.position.x = q.x; o.position.z = q.z; o.rotation.y = RY + turn; };
  W.each((b) => { const u = (b - B0) / K, g1 = Math.max(0, u - leave), c1 = Math.max(0, come - u), off = Math.max(0, u - go), here = u > -4 && b < B1 + 2 * K; run(her, -TRACK, 0, 74 + 7.5 * g1 * g1); run(his, TRACK, PI, -34 + 9 * c1 * c1 - 5 * off * off); her.visible = here && g1 < 7; his.visible = here && off < 8; });
  // the light of their windows falls on the platform
  for (let b = B0 - K; b < B1 + 6 * K; b += 0.9 * K) for (const s of [-1, 1]) { const q = at(U(b), s * (HALF - 1.2)); W.lamp(q.x, q.z, { colour: 0xff9a52, reach: 6.5, k: 0.75, on: true }); } yield;
  // ---- what stands on the platform: lamps, benches, machines, the name of the place
  const lamps = []; for (let b = B0 + 0.9 * K, i = 1; b < B1 + 7 * K; b += 1.9 * K, i++) { const s = i % 2 ? 7.4 : -7.4, q = at(U(b), s); if (W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 2.4, H: 6.2, ry: RY })) continue; put(lampPost(), U(b), s, PI / 2 + PI / 2, { solid: [0.7, 0.7] }); lamps.push({ x: q.x, z: q.z, l: W.lamp(q.x, q.z, { colour: 0xffc890, reach: 7.5, k: 0.9, on: true }) }); }
  const maybe = (o, b, s, ry, hw = 1.6, H = 3.4) => { const q = at(U(b), s); if (W.gap(q.x, q.z) < hw + 0.9 || !W.clear(q.x, q.z, { hw, H, ry: RY + ry })) return null; return put(o, U(b), s, ry, { solid: true }); };
  maybe(makeVendingMachine({ variant: 0, seed: 1 }), T0(2.4), -7.3, PI / 2); maybe(makeVendingMachine({ variant: 1, seed: 2 }), T0(2.75), -7.3, PI / 2); maybe(makeBench({ seed: 3 }), T0(5.4), 7.3, -PI / 2); maybe(makeBench({ seed: 5 }), T0(9.6), -7.3, PI / 2); maybe(makeVendingMachine({ variant: 2, seed: 3 }), T0(12.2), 7.4, -PI / 2); maybe(nameBoard(), T0(3.9), 7.2, PI + 0.55, 2.4, 5); maybe(nameBoard(), T0(13.6), -7.2, PI - 0.55, 2.4, 5);
  // ---- the people: in rows before the doors, a few who walk; and one who does not
  const F = []; for (let i = 0; i < 130 * ((B1 - B0) / K + 12) / 24; i++) { const b = B0 + (r() * ((B1 - B0) / K + 12) - 3) * K, sd = r() < 0.5 ? -1 : 1, s = sd * (5.6 + r() * 3.9), q = at(U(b), s); if (W.gap(q.x, q.z) < 2.6 || !W.clear(q.x, q.z, { hw: 0.6, H: 3.2 })) continue; if (F.some(f => Math.hypot(f[0] - q.x, f[1] - q.z) < 1.1)) continue; const w = r() < 0.18; F.push([q.x, q.z, w ? RY + (r() < 0.5 ? 0 : PI) : RY - sd * PI / 2 + (r() - 0.5) * 0.5, w ? 0.7 : 0, 0.82 + r() * 0.1]); }
  seen.push(...crowd(W, F, { seed: 60, wear: 'office', do: ['stand', 'phone', 'stand', 'talk'] })); { const q = at(U(T0(6.4)), -6.6); if (W.gap(q.x, q.z) > 1.6) seen.push(someone(W, q.x, q.z, RY + PI, T0(6.4), 0)); } yield;
  // ---- over the tracks: masts whose arms end above their own track (a beam across the platform hid the line on a phone held upright), wires, and the city behind with its windows on
  const ARM = 7.2, wr = [[], [], [], []], k = new Kit(8); for (let i = -1; i < 8 + len / 60; i++) { const u = -16 + i * 34; for (const s of [-1, 1]) k.add(box(0.5, 17, 0.5, 0.05), 0x39436c, METAL, s * (TRACK + 5.2), 5.9, u); for (const s of [-1, 1]) { k.add(box(ARM, 0.5, 0.4, 0.05), 0x39436c, METAL, s * (TRACK + 5.2 - ARM / 2), 14.2, u); k.add(box(ARM, 0.22, 0.3, 0.04), 0x39436c, METAL, s * (TRACK + 5.2 - ARM / 2), 12.9, u); for (let j = 0; j < 3; j++) k.add(box(0.12, 1.2, 0.12, 0.02), 0x39436c, METAL, s * (TRACK + 5.2 - ARM + 0.2 + j * 2.6), 13.5, u); } [-TRACK - 0.8, -TRACK + 0.8, TRACK - 0.8, TRACK + 0.8].forEach((s, n) => { const q = at(u, s); wr[n].push([q.x, 12.2, q.z]); }); }
  const masts = craft(k.geo(0.1, 6)); masts.name = 'masts'; put(masts, 0, 0); const wire = wires(wr, { w: 0.05, sag: 0.5, colour: 0x232a4c }); W.add(wire); seen.push(wire);
  const T = []; for (const [q0, step, a, z] of [[34, 15, 12, 26], [54, 19, 22, 46], [86, 26, 34, 84]]) for (const s of [-1, 1]) for (let u = -70; u < len + 150; u += step * (0.8 + r() * 0.4)) { const w = 11 + r() * 7 + q0 * 0.05, q = at(u, s * (q0 + w / 2 + r() * 5)); T.push([q.x, q.z, w, w * (0.8 + r() * 0.4), a + (z - a) * Math.pow(r(), 1.6), RY, -2.5]); } for (let i = 0; i < 26; i++) { const s = (r() - 0.5) * 200, q = at(len + 130 + r() * 90, s); T.push([q.x, q.z, 13 + r() * 9, 13 + r() * 9, 22 + r() * 64, RY, -2.5]); } const city = towers(W, T, { lit: 0.2, tone: 0.34, seed: 61, name: 'evening city', shadow: false }); seen.push(city); yield;
  // ---- the cord: out of her door, over the platform, to his; and at the far end up into the sky
  const pts = [], N1 = 60 + (B1 - B0) / K, n = Math.round((B1 - B0) / K / 0.6 + 32); for (let i = 0; i <= n; i++) { const b = i * 0.6 - 3 + 60, q = at((b - 60) * STEP * 0.98, 7.4 + 2.2 * Math.sin(b * 0.8) - 12 * Math.max(0, Math.min(1.6, (b - N1 + 1) / 5))); pts.push([q.x, 5.2 + 1.2 * Math.sin(b * 1.1) + 9 * Math.pow(Math.max(0, (b - N1 + 2) / 7), 2), q.z]); } const cord = ribbon(pts, { width: 0.24 }); W.add(cord, 0, 0); seen.push(cord); reflects(W, seen, B0, B1);
  // ---- the diary they kept for each other, on the platform's big screen: a day of it goes with every tap
  let days = null, dq = null; if (book) { days = diary(8); days.scale.setScalar(0.72); dq = at(U(T0(7.5)), -7.0); W.add(days, dq.x, dq.z, { ry: RY + PI - 0.55, solid: true }); seen.push(days); W.lamp(dq.x, dq.z, { colour: 0xffe2d0, reach: 5, k: 0.7, on: true }); }
  W.each((b) => { cord.userData.run.value = smooth((b - B1 + 1.8 * K) / (1.9 * K)) * 0.62; });
  // ---- a tap: a ring in the wet, the nearest lamp flares up, the cord swings
  const air = motes(W, { colour: 0xffd9a8, seed: 6, size: 0.1, op: 0.6, drift: [0.2, 0.15, 0.2], up: 5 });
  for (const q of corners(B0 + 0.4 * K, B1)) { const g = ring(W, q.x, q.z, { R: 8, colour: 0xffc890, power: 0.8, y: 0.035 }), l = W.lamp(q.x, q.z, { colour: 0xffb070, reach: 5, k: 0.6 }); W.onTap(q.beat, () => { g.go(); l.light(0.4); air.burst(q.x, 0.6, q.z, 14); if (days && q.beat > T0(2.5)) { days.userData.lose(); air.burst(dq.x, 4.5, dq.z, 12); } if (q.beat < B1 - 1.6 * K) cord.userData.pluck(q.x + 5, q.z + 5); }); }
}
