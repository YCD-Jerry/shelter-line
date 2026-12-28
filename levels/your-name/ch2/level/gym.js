// The gymnasium of her school, on a bright morning: a floor of boards with the lines of three games on it, a gallery under tall
// windows, a stage at the far end, and on the right the big sliding doors stand open: there lies the lake. He is her for a day and
// plays as he always does; nobody has seen her like that. Every tap is a pass, the last one goes in.
//   yield* gym(W, b0, b1, { until })      until: the beat of the last throw
import * as THREE from 'three';
import { Kit, craft, box, tube, rod, mesh, held, tween, once, canvasTex, METAL, WOOD, CLOTH, PAINT as FLAT } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { frame as street } from 'places/tokyoparts.js';
import { spot, vale } from 'places/vale.js';
import { corners, midline, sheet, smooth, PI, TAU } from 'places/land.js';
import { paintedTree } from 'places/woods.js';
import { inThisAir } from 'places/grove.js';
import { mitsuha, POSES, rest } from 'places/duo.js';
import { crowd, goes, person } from 'places/folk.js';
import { BALL, grasped, passing } from 'places/folkrig.js';
import { LIFE as M } from 'places/size.js';
import { way } from 'places/way.js';
import { beatAtSec, secAt } from 'engine/path.js';
import { motes } from 'places/air.js';

// a throw from the jump: both arms up, the right hand behind the ball
POSES.shoot = { her: { lean: -0.04, side: 0.03, twist: 0.10, head: [-0.34, 0.10, 0], air: 0.30, armR: { u: [-0.26, 0.72, 0.62], f: [0.10, 1, 0.16], h: [0.04, 0.9, -0.42], n: [0.05, 0.45, 1], k: 'open' }, armL: { u: [0.34, 0.62, 0.66], f: [-0.16, 1, 0.20], h: [-0.10, 1, 0.12], n: [-0.8, 0, 0.5], k: 'soft' }, legL: { t: [0.05, -1, 0.10], s: [0.02, -1, -0.30], toe: 0.1, lift: 0.7 }, legR: { t: [-0.04, -1, 0.02], s: [-0.02, -1, -0.46], toe: -0.05, lift: 0.8 }, wind: [0, 0.05, -0.04], blow: 0.5 } };

const HIGH = 9.4 * M;                                                     // to the foot of the roof
// boards along the hall and the lines: white for basketball, green and red for the other games. o: the hall's middle, e: which way it runs
const FLOOR = (o, e, len) => `{ vec2 d = p - 500.0 - vec2(${o[0].toFixed(3)}, ${o[1].toFixed(3)}); vec2 e = vec2(${e[0].toFixed(5)}, ${e[1].toFixed(5)}); vec2 q = vec2(dot(d, e), dot(d, vec2(-e.y, e.x)));
  float row = floor(q.y / 0.42), L = 3.6, sx = q.x + gH(vec2(row, 5.0)) * 40.0, id = gH(vec2(floor(sx / L), row)); vec2 f = vec2(fract(sx / L) * L, fract(q.y / 0.42) * 0.42); float grain = gN(vec2(sx * 0.8 + id * 30.0, q.y * 15.0));
  float joint = max(gLine(min(f.y, 0.42 - f.y), 0.012), gLine(min(f.x, L - f.x), 0.012)); c *= mix(vec3(0.90, 0.86, 0.80), vec3(1.10, 1.07, 1.0), id) * (0.90 + 0.18 * grain); c *= 1.0 - 0.34 * joint * (0.2 + 0.8 * fine);
  vec2 H = vec2(${(len / 2).toFixed(2)}, 13.5); vec2 a = abs(q); float w = 0.05 + 0.5 * fwidth(q.x), l = 0.0, g = 0.0, r = 0.0;
  #define LN(x) (1.0 - smoothstep(0.075, 0.075 + w, abs(x)))
  float in_ = step(a.x, H.x + 0.08) * step(a.y, H.y + 0.08); l = max(LN(a.x - H.x), LN(a.y - H.y)); l = max(l, LN(q.x)); l = max(l, LN(length(q) - 3.24)); float k = H.x - a.x;
  l = max(l, LN(a.y - 4.4) * step(k, 10.4)); l = max(l, LN(k - 10.4) * step(a.y, 4.4)); l = max(l, LN(length(vec2(k - 10.4, q.y)) - 3.24) * step(10.4, k)); l = max(l, LN(length(vec2(k - 2.8, q.y)) - 12.1) * step(2.8, k)); l *= in_;
  g = max(LN(abs(a.x - 7.0) - 5.4), LN(a.y - 5.5) * step(abs(a.x - 7.0), 5.4)) * step(a.y, 5.5); r = max(LN(a.x - 16.2), LN(a.y - 8.1)) * step(a.x, 16.3) * step(a.y, 8.2); r = max(r, LN(a.x - 5.4) * step(a.y, 8.1));
  c = mix(c, vec3(0.20, 0.50, 0.36), 0.75 * g); c = mix(c, vec3(0.80, 0.26, 0.22), 0.75 * r); c = mix(c, vec3(0.97, 0.96, 0.92), 0.94 * l); rough = 0.34 + 0.16 * grain; }`;

const ball = () => once('gym ball', () => { const g = new THREE.Group(); g.add(craft(once('gym ball g', () => { const k = new Kit(3), R = BALL * M; k.add(new THREE.SphereGeometry(R, 20, 14), 0xd8702c, FLAT); for (const o of [{}, { rx: PI / 2 }, { rz: PI / 2 }]) k.add(new THREE.TorusGeometry(R * 1.0, 0.012, 5, 30), 0x3a2620, FLAT, 0, 0, 0, o); return k.geo(0); }))); g.name = 'ball'; return g; });
function hoop() {
  const g = new THREE.Group(), k = new Kit(9), Y = 3.05 * M; g.name = 'hoop';
  k.add(box(1.8 * M, 1.05 * M, 0.08, 0.02), 0xf6f7f8, FLAT, 0, Y + 0.38 * M, 0); for (const [w, h, y] of [[1.8 * M, 0.09, 0.90 * M], [1.8 * M, 0.09, -0.14 * M], [0.62 * M, 0.08, 0.50 * M], [0.62 * M, 0.08, 0.05 * M]]) k.add(box(w, h, 0.03, 0.01), 0xc8382c, FLAT, 0, Y + y, 0.05);
  for (const s of [-1, 1]) { k.add(box(0.09, 1.05 * M, 0.03, 0.01), 0xc8382c, FLAT, s * 0.88 * M, Y + 0.38 * M, 0.05); k.add(box(0.08, 0.45 * M, 0.03, 0.01), 0xc8382c, FLAT, s * 0.29 * M, Y + 0.28 * M, 0.05); rod(k, [s * 0.6 * M, Y + 0.7 * M, 0], [s * 0.6 * M, Y + 1.0 * M, -2.6], 0.07, 0x5a6470); rod(k, [s * 0.6 * M, Y, 0], [s * 0.6 * M, Y + 1.0 * M, -2.6], 0.05, 0x5a6470); }
  k.add(new THREE.TorusGeometry(0.235 * M, 0.035, 8, 26).rotateX(PI / 2), 0xe25a26, METAL, 0, Y, 0.40 * M); g.add(craft(k.geo(0)));
  const n = new Kit(4); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const a = i / 12 * TAU, P = [0, 0.33, 0.66, 1].map(t => { const r = 0.225 * M * (1 - 0.42 * t), b = a + s * t * 0.62; return [Math.cos(b) * r, -t * 0.42 * M, Math.sin(b) * r]; }); n.add(tube(P, 0.018, 6, 4), 0xffffff, CLOTH); }
  const net = craft(n.geo(0)); net.position.set(0, Y, 0.40 * M); g.add(net); g.userData.net = net; g.userData.ring = [0, Y, 0.40 * M]; return g;
}

export function* gym(W, B0, B1, { until = B1 - 3 } = {}) {
  const F = street(W, B0, B1, { room: 2.6, least: 8 }), { at, put, len, RY } = F, p0 = at(0, 0); let l0 = 0, r0 = 0; for (let u = -10; u < len + 6; u += 3) { l0 = Math.max(l0, F.left(u)); r0 = Math.max(r0, F.right(u)); }
  const SL = Math.max(16.5, l0 + 5), SR = Math.max(15.5, r0 + 3.4), A = -46, E = len + 13, MID = (len + 2) / 2, CL = 50, e = [Math.sin(RY), Math.cos(RY)], c0 = at(MID, 0);
  // everything of the house in one frame: x to the LEFT, z along the hall
  const G = new THREE.Group(); G.name = 'gym'; const K = (n) => new Kit(n), lay = (k, name, o) => { const m = craft(k.geo(0), o); m.name = name; m.castShadow = false; G.add(m); return m; };
  const floor = mesh(new THREE.PlaneGeometry(SL + SR, E - A + 14).rotateX(-PI / 2), groundMat(FLOOR([c0.x, c0.z], e, CL), { colour: 0xd9a566, name: 'gym floor' }), (SL - SR) / 2, -0.012, (E + 14 + A) / 2, false); floor.receiveShadow = true; floor.name = 'boards'; G.add(floor); way(W, B0 - 0.6, B1 + 2, { kind: 'asphalt', line: 0x1c6a58 });
  // ---- left: boards to the height of a man and a half, a gallery, tall windows over it
  const BAY = 9, nB = Math.ceil((E - A) / BAY), bay = (i) => E - (i + 0.5) * BAY, Wd = 0xc08a52, W2 = 0xa8733f, PL = 0xf1ece0, FR = 0x6d7a80, DEEP = 0xdccfb8;
  { const k = K(5), x = SL; k.add(box(0.3, 5.6, E - A, 0.02), Wd, WOOD, x + 0.15, 2.8, (E + A) / 2); for (let z = A; z < E; z += 0.9) k.add(box(0.06, 5.5, 0.05, 0.01), 0x8a5c32, FLAT, x - 0.02, 2.8, z); k.add(box(0.44, 0.34, E - A, 0.03), W2, WOOD, x, 5.7, (E + A) / 2);
    k.add(box(0.3, 3.2, E - A, 0.02), PL, FLAT, x + 0.15, 7.3, (E + A) / 2); k.add(box(0.3, HIGH - 15.2, E - A, 0.02), PL, FLAT, x + 0.15, (HIGH + 15.2) / 2, (E + A) / 2);
    k.add(box(2.6, 0.26, E - A, 0.03), 0xcfc6b4, FLAT, x - 1.3, 7.9, (E + A) / 2); for (const y of [8.6, 9.3, 9.95]) k.add(box(0.09, 0.09, E - A, 0.02), 0x4e7a68, METAL, x - 2.5, y, (E + A) / 2); for (let z = A; z < E; z += 1.5) k.add(box(0.07, 2.0, 0.07, 0.01), 0x4e7a68, METAL, x - 2.5, 9.0, z);
    for (let i = 0; i <= nB; i++) { const z = E - i * BAY; k.add(box(0.9, HIGH, 0.9, 0.05), DEEP, FLAT, x - 0.2, HIGH / 2, z); k.at(x - 1.3, 7.2, z, {}, () => k.add(box(2.4, 0.3, 0.3, 0.03), 0x4e7a68, METAL)); }
    lay(k, 'left wall'); }
  // ---- right: the doors, pushed aside, one panel before the other; windows over them
  const OPEN = 0.80, DH = 4.3 * M, x = -SR;
  { const k = K(6); k.add(box(0.3, 9 - DH, E - A, 0.02), PL, FLAT, x - 0.15, (9 + DH) / 2, (E + A) / 2); k.add(box(0.3, HIGH - 15.2, E - A, 0.02), PL, FLAT, x - 0.15, (HIGH + 15.2) / 2, (E + A) / 2); k.add(box(0.5, 0.3, E - A, 0.03), 0x5a6468, METAL, x, DH + 0.05, (E + A) / 2);
    for (let i = 0; i <= nB; i++) k.add(box(0.9, HIGH, 0.9, 0.05), DEEP, FLAT, x + 0.2, HIGH / 2, E - i * BAY);
    for (let i = 0; i < nB; i++) { const z = bay(i), w = BAY * (1 - OPEN) + 0.5; for (const s of [1]) k.at(x - 0.35, DH / 2, z + s * (BAY - w) / 2, {}, () => { for (const d of [0, 0.16]) { k.add(box(0.12, DH, w, 0.02), 0x5f8a94, FLAT, -d, 0, -d * 1.4); for (const y of [-DH / 2 + 0.5, 0, DH / 2 - 0.4]) k.add(box(0.18, 0.2, w, 0.02), 0x4a6f78, METAL, -d, y, -d * 1.4); } }); k.add(box(0.5, 0.12, BAY, 0.03), 0x8a8f90, METAL, x, 0.02, z); }
    lay(k, 'right wall'); }
  { // the tall windows on both sides: frames, and glass one hardly sees
    const k = K(7), gl = []; for (const s of [1, -1]) for (let i = 0; i < nB; i++) { const X = s > 0 ? SL : -SR, z = bay(i), w = BAY - 1.1, h = 15.2 - 9; for (let j = 0; j <= 4; j++) k.add(box(0.16, h, 0.12, 0.02), FR, METAL, X + s * 0.1, 9 + h / 2, z + (j / 4 - 0.5) * w); for (const y of [0, 0.36, 0.7, 1]) k.add(box(0.16, 0.13, w, 0.02), FR, METAL, X + s * 0.1, 9 + h * y, z); gl.push([X + s * 0.16, 9 + h / 2, z, w, h]);
      const p = at(z, -X); W.window(p.x, p.z, RY + (s > 0 ? -PI / 2 : PI / 2), { width: w, height: 15.2, sill: 9, cols: 4, rows: 3, bar: 0.12, curtain: 0, name: 'gym high', wide: 120 }); if (s < 0) { const o = at(z - BAY * (1 - OPEN) / 2, SR); W.window(o.x, o.z, RY + PI / 2, { width: BAY * OPEN - 0.6, height: DH, sill: 0, cols: 1, rows: 1, bar: 0.02, curtain: 0, name: 'gym door', wide: 120 }); } }
    lay(k, 'window frames'); const g = new Kit(1); for (const [X, y, z, w, h] of gl) g.add(new THREE.PlaneGeometry(w, h).rotateY(PI / 2), 0xffffff, FLAT, X, y, z); const m = new THREE.Mesh(g.geo(0), new THREE.MeshBasicMaterial({ color: 0xdceeff, transparent: true, opacity: 0.20, depthWrite: false, side: THREE.DoubleSide })); m.name = 'glass'; G.add(m); }
  yield;
  // ---- the roof: a shallow vault on steel trusses, two rows of lamps close under it (lower, they swept past the lens on a tall screen)
  { const k = K(8), RISE = 5.2, X0 = -SR, X1 = SL, yv = (x) => HIGH + RISE * (1 - ((x - (X0 + X1) / 2) / ((X1 - X0) / 2)) ** 2), N = 12; for (let i = 0; i < N; i++) { const a = X0 + (X1 - X0) * i / N, b = X0 + (X1 - X0) * (i + 1) / N, ya = yv(a), yb = yv(b); k.add(box(Math.hypot(b - a, yb - ya) + 0.05, 0.2, E - A, 0.02), 0xe2dccd, FLAT, (a + b) / 2, (ya + yb) / 2 + 0.25, (E + A) / 2, { rz: Math.atan2(yb - ya, b - a) }); }
    for (let i = 0; i <= nB; i++) { const z = E - i * BAY - 0.02; for (let j = 0; j < N; j++) { const a = X0 + (X1 - X0) * j / N, b = X0 + (X1 - X0) * (j + 1) / N, lo = (x) => HIGH - 0.6 + (yv(x) - HIGH) * 0.62; rod(k, [a, yv(a) - 0.1, z], [b, yv(b) - 0.1, z], 0.13, 0x587468); rod(k, [a, lo(a), z], [b, lo(b), z], 0.11, 0x587468); rod(k, j % 2 ? [a, lo(a), z] : [a, yv(a) - 0.1, z], j % 2 ? [b, yv(b) - 0.1, z] : [b, lo(b), z], 0.07, 0x587468); } }
    lay(k, 'roof'); const q = K(9), P = []; for (let i = 0; i < nB; i++) for (const s of [-0.5, 0.5]) { const X = (X0 + X1) / 2 + s * (X1 - X0) * 0.5; q.at(X, HIGH + 1.5, bay(i), {}, () => { q.add(new THREE.CylinderGeometry(0.3, 0.95, 0.9, 16, 1, true), 0x6a7a74, METAL, 0, 0, 0); q.add(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), 0x4a5450, METAL, 0, 1.2, 0); }); P.push([X, HIGH + 1.1, bay(i)]); }
    lay(q, 'lamps', { side: THREE.DoubleSide }); const b = new Kit(2); for (const p of P) b.add(new THREE.SphereGeometry(0.42, 12, 8), 0xffffff, FLAT, ...p); const o = new THREE.Mesh(b.geo(0), new THREE.MeshBasicMaterial({ color: 0xfff6e2 })); o.name = 'lamps lit'; G.add(o); }
  // ---- the far end: the stage, its curtain half drawn, the school's flag, the clock; the hoop before it
  { const k = K(10), SW = 21, z = E, cx = (SL - SR) / 2, HH = 12.4; const L = SL - cx - SW / 2; for (const s of [-1, 1]) { k.add(box(L, HIGH + 5.4, 0.4, 0.02), PL, FLAT, cx + s * (SW / 2 + L / 2), (HIGH + 5.4) / 2, z + 0.2); k.add(box(L, 5.6, 0.5, 0.02), Wd, WOOD, cx + s * (SW / 2 + L / 2), 2.8, z + 0.12); k.add(box(0.7, HH, 0.7, 0.04), W2, WOOD, cx + s * (SW / 2), HH / 2, z); }
    k.add(box(SW, HIGH + 5.4 - HH, 0.4, 0.02), PL, FLAT, cx, (HIGH + 5.4 + HH) / 2, z + 0.2); k.add(box(SW + 1.4, 0.7, 0.7, 0.04), W2, WOOD, cx, HH, z); k.add(box(SW, 1.9, 0.5, 0.03), Wd, WOOD, cx, 0.95, z); k.add(box(SW, 0.2, 13, 0.02), 0xb98850, WOOD, cx, 1.95, z + 6.4); k.add(box(SW + 6, HH + 2, 0.3, 0.02), 0x54606c, FLAT, cx, HH / 2 + 1, z + 12.8); for (const s of [-1, 1]) k.at(cx + s * (SW / 2 - 2.6), 0, z - 1.0, {}, () => { for (let i = 0; i < 4; i++) k.add(box(2.6, 0.46 * (4 - i), 0.5, 0.02), W2, WOOD, 0, 0.23 * (4 - i), -i * 0.5 + 0.5); });
    // the curtain: heavy folds, crimson, gathered at both sides
    const fold = (x0, x1, y0, y1, col) => { const n = Math.ceil(Math.abs(x1 - x0) / 0.34), V = [], I = [], C = []; for (let i = 0; i <= n; i++) { const X = x0 + (x1 - x0) * i / n, d = Math.sin(i * PI / 2) * 0.26, t = new THREE.Color(col).multiplyScalar(0.82 + 0.26 * (0.5 - 0.5 * Math.sin(i * PI / 2))); for (const y of [y0, y1]) { V.push(X, y, z + 0.9 + d); C.push(t.r, t.g, t.b); } if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, once('gym curtain', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }))); m.name = 'curtain'; m.receiveShadow = true; G.add(m); };
    fold(cx - SW / 2, cx - SW / 2 + 6.4, 2.0, HH, 0x9c2436); fold(cx + SW / 2 - 6.4, cx + SW / 2, 2.0, HH, 0x9c2436); fold(cx - SW / 2, cx + SW / 2, HH - 2.2, HH + 0.1, 0xb02c3e); lay(k, 'far wall');
    const sign = mesh(new THREE.PlaneGeometry(9.6, 1.6).rotateY(PI), new THREE.MeshStandardMaterial({ map: once('gym sign', () => canvasTex(768, 128, (g) => { g.fillStyle = '#3f5a4e'; g.fillRect(0, 0, 768, 128); g.strokeStyle = '#d9c98c'; g.lineWidth = 6; g.strokeRect(8, 8, 752, 112); g.fillStyle = '#f4ecd0'; g.font = '700 74px "Noto Serif CJK JP", "Noto Sans CJK JP", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('糸 守 高 等 学 校', 384, 68); })), roughness: 0.8 }), cx, HH + 2.4, z - 0.15, false); sign.name = 'sign'; G.add(sign);
    const c = new Kit(11); c.add(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 30).rotateX(PI / 2), 0x3a4048, METAL); c.add(new THREE.CylinderGeometry(0.96, 0.96, 0.22, 30).rotateX(PI / 2), 0xfafaf6, FLAT, 0, 0, -0.02); for (let i = 0; i < 12; i++) c.add(box(0.07, 0.18, 0.03, 0.005), 0x2a2e34, FLAT, Math.sin(i * PI / 6) * 0.78, Math.cos(i * PI / 6) * 0.78, -0.14, { rz: -i * PI / 6 }); c.add(box(0.08, 0.56, 0.03, 0.01), 0x2a2e34, FLAT, 0.17, 0.2, -0.15, { rz: -0.7 }); c.add(box(0.06, 0.78, 0.03, 0.01), 0x2a2e34, FLAT, -0.34, 0.12, -0.15, { rz: 1.25 }); const cl = lay(c, 'clock'); cl.position.set(cx - SW / 2 - 2.6, 10.6, z - 0.1); }
  W.add(G, p0.x, p0.z, { ry: RY }); yield;
  const goal = hoop(), HU = MID + CL / 2 - 2.8 + 0.4 * M + 1.2; put(goal, HU, 0, 0, PI); const q0 = at(HU - 0.40 * M, 0), RING = [q0.x, 3.05 * M, q0.z];
  // ---- outside: the yard, a wire fence, trees, and beyond them the lake and the hills, where they really are
  const L = midline(B0, B1, { w: 4 }), off = (X, Z) => { const dx = X - p0.x, dz = Z - p0.z, u = dx * e[0] + dz * e[1], s = -dx * e[1] + dz * e[0]; return Math.hypot(Math.max(0, A - u, u - E - 14), Math.max(0, s - SR, -s - SL)); }, sOf = (X, Z) => -(X - p0.x) * e[1] + (Z - p0.z) * e[0];
  const c1 = at((A + E) / 2, 0), V = yield* spot(c1.x, c1.z, { s: -190, r: 88, up: -19, way: Math.atan2(e[1], e[0]), bear: 0, off }); const T = yield* vale(W, V, { span: [B0, B1] }); yield;
  const YARD = new THREE.Color(0xd8c39a), GR = new THREE.Color(0x7fae4a), h = (X, Z) => { const s = sOf(X, Z); return s < SR + 26 ? -0.3 + (s < 0 ? Math.min(0, V.h(X, Z)) * smooth((-s - SL - 8) / 20) : 0) : Math.min(-0.3, V.h(X, Z) * smooth((s - SR - 26) / 14) - 0.3); };
  { const a = at((A + E) / 2, SR + 20), o = sheet(W, { x0: a.x - 110, z0: a.z - 110, w: 220, d: 220, step: 4, h: (X, Z) => { const s = sOf(X, Z); return s > -SL - 1 && s < SR - 1 ? -3 : h(X, Z); }, tone: (X, Z, c) => { const s = sOf(X, Z); c.copy(YARD).lerp(GR, smooth((s - SR - 14) / 5)); }, mat: groundMat('{ c *= 0.92 + 0.14 * gN(p * 0.6) + 0.05 * gN(p * 5.0); }', { name: 'school yard' }), name: 'yard' }); o.castShadow = false;
    const k = K(12); for (let u = A; u <= E + 20; u += 4.2) k.add(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 7), 0x5c8a76, METAL, -(SR + 23), 1.9, u); for (const y of [0.2, 1.5, 2.8, 4.0]) k.add(box(0.06, 0.06, E + 20 - A, 0.01), 0x5c8a76, METAL, -(SR + 23), y, (A + E + 20) / 2); const f = craft(k.geo(0)); f.name = 'fence'; W.add(f, p0.x, p0.z, { ry: RY });
    const TR = [[], []]; for (let u = A + 6, i = 0; u < E + 24; u += 11 + (i * 7 % 5), i++) { const q = at(u, SR + 27 + (i * 5 % 4)); TR[i % 2].push([q.x, h(q.x, q.z), q.z, i * 1.7, 0.9 + (i % 3) * 0.12]); } [1, 2].forEach((n, i) => W.many(inThisAir(paintedTree('broad', n, 9), T.air), TR[i], { shadow: false })); } yield;
  // ---- who is there. The others stand along the wall and look on; three wait by the stage, five play
  const PE = (a, i) => ({ who: 'gymF', print: 0, hair: ['tail', 'bob', 'pixie'][i % 3], pose: a }), look = (u, s, U, S) => { const a = at(u, s), b = at(U, S); return Math.atan2(b.x - a.x, b.z - a.z); }, LIST = [];
  for (let i = 0; i < 26; i++) { const u = -12 + i * (E + 8) / 26 + (i * 13 % 5) * 0.24, s = -(SL - 1.7 - (i % 3 === 1 ? 1.3 : 0)), a = at(u, s); if (i % 6 === 5) continue; LIST.push([a.x, a.z, look(u, s, u + 7, 0), 0, 1, i % 3 ? { who: 'schoolF', pose: ['talk', 'stand', 'point', 'photo'][i % 4] } : { who: 'schoolM', pose: ['stand', 'talk'][i % 2] }]); }
  for (const [u, s, p] of [[E - 2.2, -8, 'stand'], [E - 2.0, -6.4, 'talk'], [E - 2.4, 9, 'point']]) { const a = at(u, s); LIST.push([a.x, a.z, look(u, s, u - 9, 0), 0, 1, PE(p, LIST.length)]); }
  crowd(W, LIST, { seed: 12, wear: 'school' });
  // ---- she: under the hoop, off the ground
  const she = mitsuha({ pose: 'shoot', face: 'smile', faces: ['wide'] }), HUu = HU - 11.5, S = -Math.max(F.left(HUu) + 0.6, 5.4), sp = at(HUu, S); she.scale.setScalar(M); W.add(she, sp.x, sp.z, { ry: Math.atan2(RING[0] - sp.x, RING[2] - sp.z) });
  const HAND = [sp.x, 2.28 * M, sp.z], b = ball().clone(), Q = corners(B0 + 0.2, until + 0.1), n = Q.length, st = held({ i: 0, k: 1, up: 0, net: 0, at: Q.map(() => 1e9), from: [0, 0, 0] }); W.add(b, 0, 0);
  const wake = new THREE.CylinderGeometry(0.012, BALL * M * 0.62, 1, 10, 6, true).rotateX(-PI / 2).translate(0, 0, -0.5), Z = wake.attributes.position, thin = new Float32Array(Z.count * 4); for (let i = 0; i < Z.count; i++) thin.set([1, 0.93, 0.80, 0.55 * (1 + Z.getZ(i)) ** 1.6], i * 4); wake.setAttribute('color', new THREE.BufferAttribute(thin, 4));
  const trail = new THREE.Mesh(wake, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); trail.name = 'a streak behind the ball'; trail.visible = false; b.add(trail);
  // Five of them run up the hall beside the line, not as fast as it, and pass each other the ball over it: at every tap it flies to the one on the other side who is nearest to where it has to be by
  // then, always ahead of the line. The last but one is hers, then the throw. [how far before her he is when she throws, how far from the middle of the way]
  const TEAM = [[-14.2, 5.8, 'tail'], [-12.4, -4.7, 'bob'], [-8.6, 9.0, 'pixie'], [-6.0, -7.1, 'tail'], [0.7, 7.0, 'bob']], PACE = 5.1, due = Q.map(q => secAt(q.beat)), end = due[n - 1], fly = due.map((t, i) => Math.min(0.30, 0.85 * ((due[i + 1] ?? t + 1) - t)));
  const who = due.slice(0, -1).map((_, i) => { const e = (n - i) % 2 ? -1 : 1, g = TEAM[0][0] + (TEAM.at(-1)[0] - TEAM[0][0]) * i / (n - 2); let k = -1; TEAM.forEach(([u, s], j) => { if (s * e > 0 && (k < 0 || Math.abs(u - g) < Math.abs(TEAM[k][0] - g))) k = j; }); return k; });
  // what his hands do, second t: they wait (-1), have it (0), have thrown it (1) and come back
  const hands = (j, t) => { let g0 = j === who[0] ? 0 : -1, t0 = -1e9, does = () => g0; const next = (t1, f) => { const g = does(t1 - t0); g0 = g; t0 = t1; does = f; }, caught = (x) => g0 * (1 - smooth(x / 0.10)), thrown = (x) => x < 0.07 ? g0 + (1 - g0) * x / 0.07 : 1 - 2 * smooth((x - 0.16) / 0.28);
    for (let i = 0; i < who.length; i++) { if (who[i] !== j) continue; const a = i ? st.at[i - 1] + fly[i - 1] : 1e9, c = st.at[i]; if (i && a < Math.min(t, c)) next(a, caught); if (c > t) break; next(c, thrown); } return does(t - t0); };
  const plays = TEAM.map(([u, s, hair], j) => { const side = s > 0 ? 'L' : 'R', names = [0, 1, 2, 3, 4, 5, 6].map(i => passing(side, i)), o = person({ who: 'gymF', hair, seed: 11 + j * 3, pose: names[0] }), at0 = at(HUu, s); o.scale.setScalar(M * (0.97 + 0.02 * (j * 3 % 4))); W.add(o, at0.x, at0.z);
    return goes(W, o, (beat) => { const t = secAt(beat) - end, d = Math.min(t, 2.2), run = PACE * (d < 0 ? d : d - d * d / 4.4), w = 0.9 * t + j * 2.1, p = at(HUu + u + run, s + 0.35 * Math.sin(w)), turn = Math.atan2(0.315 * Math.cos(w), PACE); return [p.x, p.z, RY - turn, run + 60 + j * 1.1, names[grasped(hands(j, t + end))]]; }, names); }); yield;
  Q.forEach((q, i) => W.onTap(q.beat, () => { const last = i === n - 1, live = Math.abs(W.st.beat - q.beat) < 0.5, now = live ? W.st.beat : q.beat; if (!last) { const h = plays[who[i]](now); st.from = live ? [b.position.x - h[0], b.position.y - h[1], b.position.z - h[2]] : [0, 0, 0]; } st.at[i] = secAt(now); st.i = i + 1;
    if (last) { st.k = 0; tween(0.95, (t) => { st.k = t; if (t >= 1) tween(0.5, (v) => { st.net = Math.sin(v * PI); }); }); } if (i >= n - 2) tween(last ? 0.9 : 0.34, (t) => { st.up = last ? 1 - t * t : Math.sin(t * PI / 2); }); }));
  const dust = motes(W, { colour: 0xfff4dc, seed: 6, size: 0.07, op: 0.55 }); W.onTap(Q.at(-1).beat, () => dust.burst(RING[0], RING[1], RING[2], 26));
  const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), go = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, 1);
  W.each((beat) => {
    const i = st.i - 1, t = secAt(beat); let k = 1, turns = 0, p, q; b.scale.setScalar(1);
    if (i === n - 1) { k = st.k; p = HAND; q = RING; const f = mix(p, q, k); f[1] += Math.sin(k * PI) * 3.4; if (k >= 1) { const d = Math.max(0, beat - until - 1.4); f[1] = Math.max(0.25, RING[1] - 9 * d * d); } b.position.set(...f); turns = n + k * 2; }
    else if (i < 0) b.position.set(...plays[who[0]](beat));
    else { const to = i === n - 2 ? null : plays[who[i + 1]], t1 = st.at[i] + fly[i]; k = Math.min(1, Math.max(0, (t - st.at[i]) / fly[i])); turns = i + k;
      if (k >= 1) b.position.set(...(to ? to(beat) : HAND)); else { p = plays[who[i]](beatAtSec(st.at[i])).map((v, a) => v + st.from[a]); q = to ? to(beatAtSec(t1)) : HAND; const f = mix(p, q, k); f[1] += Math.sin(k * PI) * 0.7; b.position.set(...f); } }
    // (in the air it turns backwards about its own way, and is drawn a little longer than it is)
    if (k < 1) { go.set(q[0] - p[0], 0, q[2] - p[2]).normalize(); b.quaternion.setFromUnitVectors(ahead, go); if (i < n - 1) b.scale.set(0.94, 0.94, 1 + 0.45 * Math.sin(k * PI)); } trail.visible = i >= 0 && i < n - 1; trail.scale.z = 0.1 + 4.6 * Math.sin(k * PI);          // (as short as that it lies in the ball)
    b.children[0].rotation.x = -turns * 4.2;
    she.position.y = st.up * 0.62 * M; goal.userData.net.scale.set(1 + 0.16 * st.net, 1 + 0.22 * st.net, 1 + 0.16 * st.net); she.userData.face(st.i >= n - 1 ? 'wide' : 'smile', beat); });
}
