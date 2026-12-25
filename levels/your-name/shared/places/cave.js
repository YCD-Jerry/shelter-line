// Inside the rock: a cleft with walls close on both sides, black overhead. Stones along the way light up one by one just
// before the line gets there, so that one sees a few steps and no more.
//
//   yield* cave(W, b0, b1, { seed, bottles })     for the light cave (lights.js); bottles: the beat beside which the two offering bottles stand
//   Its two ends are open: put door(W, { kind: 'stone', ... }) there (door.js)
import * as THREE from 'three';
import { mesh, once, held, tween, ease, Kit, craft, lathe, tube, GLAZE, CLOTH } from 'models/core.js';
import { crackGeo, cliffGeo, rockFinish } from 'models/rocks.js';
import { own, sheet, ring, wave, rng, smooth, PI, TAU } from './land.js';
import { groundMat } from '../engine/ground.js';
import { motes } from './air.js';
import { way } from './way.js';

const FLOOR = `{ float n = gN(p * 0.6) * 0.5 + gN(p * 2.4) * 0.5, a = abs(gN(p * 0.45 + 9.0) - 0.5) * 2.0; c *= 0.70 + 0.5 * n + 0.12 * gN(p * 9.0) * fine; c *= 1.0 - 0.4 * gLine(a, 0.06) * fine; rough = mix(0.95, 0.35, smoothstep(0.55, 0.75, gN(p * 0.25 + 30.0)) * smoothstep(0.02, 0.06, c.r)); }`;
const rock = () => once('caverock', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0x86828a, vertexColors: true, roughness: 0.9 }), { dust: 0x4a5a5c, dustK: 0, crack: 0x14161c, bump: 1.4, size: 4 }));
// what a shrine offers: a white flask, a red cord round its neck
export function bottle() {
  const k = new Kit(2); k.add(lathe([[0, 0], [0.42, 0], [0.45, 0.06], [0.37, 0.20], [0.46, 0.55], [0.64, 1.02], [0.76, 1.45], [0.74, 1.72], [0.56, 1.95], [0.30, 2.10], [0.19, 2.26], [0.17, 2.56], [0.25, 2.68], [0.2, 2.68], [0.12, 2.55]], 30), 0xf4efe6, GLAZE);
  for (const y of [2.32, 2.40]) k.add(new THREE.TorusGeometry(0.215, 0.055, 7, 22).rotateX(PI / 2), 0xd8301e, CLOTH, 0, y, 0); k.add(tube([[0.16, 2.34, 0.14], [0.45, 2.12, 0.42], [0.72, 1.6, 0.6], [0.62, 0.8, 0.8], [0.8, 0.12, 1.2]], 0.045, 18, 6), 0xd8301e, CLOTH);
  const o = craft(k.geo(0.12, 0.5)); o.name = 'offering bottle'; return o;
}
// tapers left burning on a stone for whoever walked in before: the flame is one bright drop, its glow a soft disc that breathes. The disc is drawn as if
// it stood 2.5 m nearer, so that it lies over the floor before the stone too, and it is gone where the floor would still cut it off in a straight line
const LIVE = { value: 0 }, glow = () => once('taperglow', () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: 1 }, uT: LIVE }, vertexShader: 'varying vec2 vP; varying float vH, vL; uniform float uT; void main(){ vP = uv * 2.0 - 1.0; vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float k = length(modelMatrix[0].xyz) * (1.0 + 0.05 * sin(uT * 7.0 + o.x * 3.0) + 0.03 * sin(uT * 13.0 + o.z)); vec4 v = viewMatrix * o; v.xy += position.xy * k; vH = o.y + (viewMatrix[1][0] * position.x + viewMatrix[1][1] * position.y) * k; vL = -2.5 * max(viewMatrix[1][2], 0.02); gl_Position = projectionMatrix * v; v.z = min(v.z + 2.5, -0.6); v = projectionMatrix * v; gl_Position.z = v.z / v.w * gl_Position.w; }', fragmentShader: 'varying vec2 vP; varying float vH, vL; void main(){ float d = length(vP), a = max(0.0, 1.0 - d); gl_FragColor = vec4(vec3(1.0, 0.52, 0.18) * (a * a * 0.50 + pow(a, 6.0) * 0.8) * smoothstep(vL, vL + 1.3, vH), 1.0); }' }); return m; });
function tapers(seed) {
  const g = new THREE.Group(), r = rng(seed * 13 + 5), k = new Kit(2), fire = [], n = 3 + seed % 3; const base = mesh(once('cavestone0', () => crackGeo(210, 14, 11)), rock()); base.scale.set(0.95, 0.5, 0.8); base.position.y = 0.12; g.add(base);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r(), R = i ? 0.42 : 0, h = 0.35 + 0.5 * r(), x = Math.cos(a) * R, z = Math.sin(a) * R; k.add(lathe([[0, 0], [0.13 + 0.05 * r(), 0], [0.10, 0.06], [0.085, 0.12], [0.08, h - 0.04], [0.06, h], [0, h - 0.02]], 12), 0xf6ead2, GLAZE, x, 0.42, z); fire.push([x, 0.42 + h + 0.02, z]); }
  g.add(craft(k.geo(0.05, 0.4))); const on = new THREE.Group(); for (const [x, y, z] of fire) { const f = mesh(once('taperfire', () => lathe([[0.001, 0], [0.05, 0.05], [0.055, 0.10], [0.03, 0.20], [0.001, 0.30]], 10)), once('taperfiremat', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.0, 0.9) })), x, y, z, false); f.receiveShadow = false; on.add(f); }
  const q = mesh(once('taperdisc', () => new THREE.PlaneGeometry(2, 2)), glow(), 0, 0.95, 0, false); q.scale.setScalar(3.9); q.frustumCulled = true; q.renderOrder = 4; on.add(q); on.visible = false; g.add(on); g.userData.fire = on; g.name = 'candles'; return g;
}
export function* cave(world, b0, b1, { seed = 1, bottles = null } = {}) {
  const { W, B0, B1, u, midline, corners } = own(world, b0, b1, 0), r = rng(seed * 31), L = midline(B0, B1, { w: 4 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82, S = len * 0.72 + 70;
  const G = new THREE.Color(0x5a565c), G2 = new THREE.Color(0x44424c); sheet(W, { x0: MID.x - S / 2, z0: MID.z - S / 2, w: S, d: S, step: 1.6, h: (x, z) => { const f = smooth((W.gap(x, z) - 2.4) / 4); return f && f * (0.9 * wave(x, z, 0.3, 2) + 5 * smooth((L.off(x, z) - 9) / 9)); }, tone: (x, z, c) => c.copy(G).lerp(G2, wave(x, z, 0.2, 3)).multiplyScalar(1 - 0.985 * smooth((L.off(x, z) - 11) / 5)), mat: groundMat(FLOOR, { name: 'cave floor' }), name: 'cave floor' }); yield;
  way(world, b0 - 1, b1 + 1, { kind: 'stone', tint: 0xb8b6c0, glow: 0.2 });
  // the walls: tall cleft rock, edge to edge, further out where they would stand before the camera
  const V = [0, 1, 2].map(k => once('cavewall' + k, () => { const g = cliffGeo(8.5, 12 + 2 * k, 4, 40 + k * 3, 1), p = g.attributes.position, c = g.attributes.color; if (c) for (let i = 0; i < p.count; i++) { const f = 0.015 + 0.985 * (1 - smooth((p.getY(i) - 3.5) / 6)); c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } return g; })); let i = 0; for (let b = B0 - 3; b < B1 + 4; b += 1.05) for (const s of [-1, 1]) for (const d of [8.4, 10.5, 13, 16]) { const q = L.bank(b, s * (d + r() * 0.8)), k = i++ % 3, ry = q.ry + PI / 2 + (r() - 0.5) * 0.3, H = 15; if (W.gap(q.x, q.z) < 5.2 || !W.clear(q.x, q.z, { hw: 4.2, hd: 2.6, H, ry })) continue; W.add(mesh(V[k], rock()), q.x, q.z, { ry, y: -0.4 }).name = 'cave wall'; break; } yield;
  { const l = [[], [], []]; for (let j = 0; j < 90 * Math.max(1, len / 60); j++) { const q = L.bank(B0 - 2 + r() * (B1 - B0 + 4), (r() < 0.5 ? -1 : 1) * (4.6 + r() * 5)), k = 0.25 + 0.8 * r() ** 2; if (W.gap(q.x, q.z) < 2.2 + k) continue; l[j % 3].push([q.x, 0.25 * k, q.z, r() * TAU, k]); } l.forEach((a, k) => { const o = mesh(once('cavestone' + k, () => crackGeo(210 + k * 5, 14, 11)), rock()); o.name = 'stone'; for (const m of W.many(o, a)) m.userData.hard = { name: 'stone' }; }); } yield;
  // the roof: it comes down on both sides to meet the walls, lower here, higher there
  { const T = new THREE.Color(0x4a4650), T2 = new THREE.Color(0x2c2a36), roof = sheet(W, { x0: MID.x - S / 2, z0: MID.z - S / 2, w: S, d: S, step: 2, h: (x, z) => 15.5 + 5 * (wave(x, z, 0.09, 7) - 0.5) + 3.4 * Math.abs(wave(x, z, 0.23, 8) - 0.5) + 1.6 * (wave(x, z, 0.7, 9) - 0.5) - 9 * smooth((L.off(x, z) - 6) / 9), tone: (x, z, c) => c.copy(T2).lerp(T, wave(x, z, 0.3, 6)).multiplyScalar(1 - 0.9 * smooth((L.off(x, z) - 12) / 6)), mat: once('caveroof', () => { const m = rockFinish(new THREE.MeshStandardMaterial({ color: 0xb8b2ba, vertexColors: true, roughness: 0.95, side: THREE.BackSide }), { dustK: 0, crack: 0x14161c, bump: 1.4, size: 5 }); return m; }), name: 'cave roof' }); roof.castShadow = false; } yield;
  // candles at the feet of the walls, dark until the line is near; the light goes along with it, two beats ahead
  const air = motes(W, { colour: 0xffc98a, seed: 3, size: 0.07, n: 120, op: 0.5, drift: [0.05, 0.08, 0.02] }); W.each((b, dt) => { LIVE.value = b; });
  for (let b = B0 + 0.4, j = 0; b < B1; b += 1.5, j++) { const q = L.bank(b, (j % 2 ? 1 : -1) * 5.6), c = tapers(1 + j % 5), at = W.group([[c, 0, 0, r() * 6]], 0, 0, 0, { spot: q, room: 0.4, reach: 2.4, maybe: true }); if (!at) continue; const l = W.lamp(at.x, at.z, { colour: 0xffa050, reach: 13, on: false }); W.at(b - 1.8, () => { l.light(0.95); c.userData.fire.visible = true; }); }
  if (bottles !== null) { const b = u(bottles), at = W.group([[bottle(), -0.95, 0, 0.5], [bottle(), 0.95, 0.2, 2.2]], 0, 0, 0, { spot: L.bank(b, 4.6), ry: L.bank(b, 0).ry - PI / 2, room: 0.4, reach: 3, maybe: true }); if (at) { const l = W.lamp(at.x, at.z, { colour: 0xffd9a0, reach: 9, on: false }); W.at(b - 2, () => l.light(0.8)); } }
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 5, colour: 0xffd9a0, power: 0.5 }), p = q.ahead(2.4); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 14); }); }
  yield; return { L };
}
