// The footbridge on a winter evening, the last of a thin snow falling. He goes one way, she comes the other way, and they pass at beat `pass`. Under it run two
// rivers of lamps: white ones that come, red ones that go. One thing to look at: the other line.
import * as THREE from 'three';
import { Kit, craft, box, rbox, mesh, once, rng, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { midline, corners, ring, K, PI, TAU } from 'places/land.js';
import { way } from 'places/way.js';
import { wetMat, ASPHALT, PAVING, towers, stripes, umbrella } from 'places/city.js';
import { shop, SHOPS } from 'places/shops.js';
import { crowd, person } from 'places/folk.js';
import { motes } from 'places/air.js';
import { groundMat } from 'engine/ground.js';
import { makeStreetLamp } from 'models/street.js';
import { band, bar } from './band.js';

const HALF = 9.6, DEEP = -7.6, IRON = 0x86b0a6;
// a car, looking along +z, and its lamps apart: they shine
export const car = () => once('car', () => { const k = new Kit(4); k.add(rbox(1.8, 0.72, 4.3, 0.2), 0xffffff, METAL, 0, 0.72, 0); k.add(rbox(1.56, 0.62, 2.3, 0.22), 0x26303e, GLAZE, 0, 1.28, -0.2); k.add(rbox(1.42, 0.1, 1.7, 0.05), 0xffffff, METAL, 0, 1.6, -0.25); for (const z of [-1.35, 1.35]) for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 12).rotateZ(PI / 2), 0x1c2026, FLAT, s * 0.84, 0.34, z); return k.geo(0.1); });
const lampsGeo = (z) => once('carlamps' + z, () => { const k = new Kit(5); for (const s of [-1, 1]) k.add(box(0.46, 0.2, 0.1, 0.03), 0xffffff, FLAT, s * 0.6, 0.78, z); return k.geo(0); });
// the light a lamp throws on the wet road before it
const poolGeo = (z) => once('carpool' + z, () => new THREE.PlaneGeometry(2.6, 9).rotateX(-PI / 2).translate(0, 0.06, z * 2.9));
const poolMat = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(c) } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 v; void main() { v = uv; vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform vec3 col; varying vec2 v; void main() {\n#include <clipping_planes_fragment>\nvec2 p = v * 2.0 - 1.0; float a = max(0.0, 1.0 - dot(p, p)); gl_FragColor = vec4(col * a * a * 0.5, 1.0); }' });

function traffic(W, L, B0, B1) {
  const r = rng(9), list = []; for (const [q, way] of [[-13.4, -1], [-17.2, -1], [-21, -1], [13.4, 1], [17.2, 1], [21, 1]]) for (let i = 0; i < 9; i++) list.push({ q, way, at: (i + r() * 0.55) / 9, v: 0.9 + 0.16 * Math.abs(q % 3) });
  const n = list.length, span = B1 - B0 + 20, col = [0xe9edf2, 0x2c3a5a, 0xc9ced6, 0x9a3a34, 0xf0e2c0, 0x3c4048], body = new THREE.InstancedMesh(car(), craft(car()).material, n), c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  list.forEach((_, i) => body.setColorAt(i, c.set(col[Math.floor(r() * 6)]))); const sets = [body]; for (const [way, z, tint, pool] of [[-1, 2.16, [3.2, 3.0, 2.6], 0xfff0d0], [1, -2.16, [3.0, 0.22, 0.14], 0xff3a28]]) { const m = list.map((q, i) => i).filter(i => list[i].way === way), a = new THREE.InstancedMesh(lampsGeo(z), new THREE.MeshBasicMaterial({ color: new THREE.Color(...tint) }), m.length), b = new THREE.InstancedMesh(poolGeo(Math.sign(z)), poolMat(pool), m.length); a.userData.of = b.userData.of = m; sets.push(a, b); }
  for (const s of sets) { s.name = 'cars'; s.frustumCulled = false; s.castShadow = false; W.add(s); s.position.set(0, 0, 0); }
  const run = (b) => { list.forEach((q, i) => { const u = (((q.at * span + q.way * (b - B0) * q.v) % span) + span) % span, m = L.bank(B0 - 6 + u, q.q); q.m = (q.m || new THREE.Matrix4()).compose(p.set(m.x, DEEP, m.z), Q.setFromAxisAngle(up, m.ry + (q.way < 0 ? PI : 0)), one); body.setMatrixAt(i, q.m); }); body.instanceMatrix.needsUpdate = true; for (const s of sets.slice(1)) { s.userData.of.forEach((i, j) => s.setMatrixAt(j, list[i].m)); s.instanceMatrix.needsUpdate = true; } };
  run(B0); W.each((b) => { const on = b > B0 - 4 && b < B1 + 3; for (const s of sets) s.visible = on; if (on) run(b); });
}

// The picture of the film (bridge.jpg of the study): the long dark side of a footbridge right across the evening, the stars over it, and
// under it the low sun between the towers. It stands over the deck we run on; high on it two small figures go the opposite way,
// and pass on the same beat as the two lines.
const UNDER = 13.2, GIRDER = 4.2;
const roadSign = () => canvasTex(512, 440, (g, w, h) => { g.fillStyle = '#dfe6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#23407e'; g.fillRect(9, 9, w - 18, h - 18); g.fillStyle = g.strokeStyle = '#eef3fb'; g.textAlign = 'center'; const T = (t, x, y, s) => { g.font = `600 ${s}px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif`; g.fillText(t, x, y); };
  T('赤羽橋', 130, 82, 56); T('Akabanebashi', 130, 116, 26); T('天現寺橋', 378, 82, 56); T('Tengenjibashi', 378, 116, 26); T('桜田門', 108, 236, 56); T('渋谷', 420, 232, 56); T('Shibuya', 420, 266, 26);
  const arrow = (x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0); g.lineWidth = 30; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.beginPath(); g.moveTo(x1 + Math.cos(a) * 44, y1 + Math.sin(a) * 44); for (const k of [-1, 1]) g.lineTo(x1 - Math.sin(a) * 40 * k, y1 + Math.cos(a) * 40 * k); g.fill(); };
  arrow(256, 400, 256, 178); arrow(256, 342, 92, 342); arrow(256, 342, 420, 342); g.fillStyle = '#23407e'; for (const x of [160, 352]) { g.beginPath(); g.moveTo(x - 30, 318); g.lineTo(x + 30, 318); g.lineTo(x, 370); g.fill(); } });
function overhead(W, L, at, pass) {
  const m = L.bank(at, 0), g = new THREE.Group(), k = new Kit(12), X = 62, top = UNDER + GIRDER; g.name = 'the bridge over it';
  k.add(box(X * 2, GIRDER - 1.1, 5.4, 0.05), 0x33425c, FLAT, 0, UNDER + 1.1 + (GIRDER - 1.1) / 2, 0, { v: 0 }); k.add(box(X * 2, 0.5, 4.4, 0.05), 0x1e2940, FLAT, 0, UNDER + 0.85, 0, { v: 0 }); k.add(box(X * 2, 0.34, 0.5, 0.05), 0x222d44, FLAT, 0, UNDER + 0.17, -2.0, { v: 0 }); k.add(box(X * 2, 0.34, 0.5, 0.05), 0x222d44, FLAT, 0, UNDER + 0.17, 2.0, { v: 0 });
  for (let x = -X + 3; x < X; x += 6) { k.add(box(0.12, GIRDER - 1.3, 0.08, 0.02), 0x2a374f, FLAT, x, UNDER + 1.1 + (GIRDER - 1.1) / 2, -2.74); k.add(box(0.3, 0.3, 4.4, 0.02), 0x222d44, FLAT, x, UNDER + 0.45, 0); }                   // the seams of its plates, the braces under it
  k.add(box(X * 2, 0.62, 0.2, 0.04), 0xe8c4b8, FLAT, 0, top + 0.31, -2.6, { v: 0 }); k.add(box(X * 2, 0.62, 0.2, 0.04), 0xb8a4b4, FLAT, 0, top + 0.31, 2.6, { v: 0 });
  for (const z of [-2.6, 2.6]) { k.add(box(X * 2, 0.16, 0.2, 0.04), 0xc98f92, METAL, 0, top + 2.42, z, { v: 0 }); k.add(box(X * 2, 0.08, 0.1, 0.02), 0xa9767e, METAL, 0, top + 2.2, z, { v: 0 }); k.add(box(X * 2, 0.08, 0.1, 0.02), 0xa9767e, METAL, 0, top + 0.72, z, { v: 0 }); for (let x = -X; x < X; x += 4.6) k.add(box(0.16, 1.8, 0.16, 0.02), 0xb07c84, METAL, x, top + 1.5, z); }
  for (const x of [-27, 27]) k.add(box(2.2, UNDER - DEEP + 1, 2.6, 0.1), 0x2c3850, FLAT, x, (UNDER + DEEP) / 2, 0); g.add(craft(k.geo(0)));
  { const b = new Kit(2); b.add(box(0.07, 1.5, 0.07, 0.01), 0xb8858c, METAL); const n = Math.floor(X * 2 / 0.46), im = new THREE.InstancedMesh(b.geo(0), craft(b.geo(0)).material, n * 2), M = new THREE.Matrix4(); for (let i = 0; i < n * 2; i++) im.setMatrixAt(i, M.makeTranslation(-X + (i % n) * 0.46, top + 1.46, i < n ? -2.6 : 2.6)); im.name = 'uprights'; g.add(im); }
  const sign = mesh(new THREE.PlaneGeometry(8.4, 7.2).rotateY(PI), new THREE.MeshStandardMaterial({ map: roadSign(), roughness: 0.6 }), -15, UNDER + 4.1, -3.0); sign.name = 'road sign'; g.add(sign);
  W.add(g, m.x, m.z, { ry: m.ry });
  const S = Math.cos(m.ry), C = -Math.sin(m.ry), two = [person({ who: 'coatM', pose: 'walk', a: 0x3a4258 }), person({ who: 'coatF', pose: 'walk', a: 0xe8d8c0, hair: 'long' })].map((g, i) => { g.scale.setScalar(2.0); return W.add(g, m.x, m.z, { y: top + 0.3, ry: m.ry + (i ? -PI / 2 : PI / 2) }); });
  W.each((b) => { if (b > 26 && b < 50) two.forEach((q, i) => { const d = 7 + (i ? -1 : 1) * (b - pass) * 1.9; q.position.set(m.x + S * d, top + 0.3, m.z + C * d); }); });
}

export function* footbridge(W, B0, B1, { pass = 37, seed = 21 } = {}) {
  const L = midline(B0, B1, { w: 3 }), r = rng(seed), a = B0 - 5, e = B1 + 9;
  // ---- the deck: wet slabs, a kerb, a fascia; pillars under it
  band(W, L, a, e, [[-HALF, 0], [HALF, 0]], wetMat(PAVING, { colour: 0x747c8e, wet: 0.2, name: 'deck' }), { name: 'deck' });
  way(W, B0 - 2.5, B1 + 6, { kind: 'city', y: 0.05 }); yield;
  const steel = new THREE.MeshStandardMaterial({ color: IRON, roughness: 0.55, metalness: 0.2 }), pale = new THREE.MeshStandardMaterial({ color: 0xaab2bd, roughness: 0.85 });
  for (const s of [-1, 1]) band(W, L, a, e, s < 0 ? [[-HALF - 0.4, -1.5], [-HALF - 0.4, 0.22], [-HALF, 0.22], [-HALF, 0]] : [[HALF, 0], [HALF, 0.22], [HALF + 0.4, 0.22], [HALF + 0.4, -1.5]], pale, { name: 'deck edge' });
  // the railing: a round top rail, a thinner one under it, uprights. A wall, everywhere in these four chapters
  for (const s of [-1, 1]) { band(W, L, a, e, bar(s * (HALF + 0.12), 1.34, 0.16, 0.13), steel, { name: 'railing', solid: true, shadow: true }); band(W, L, a, e, bar(s * (HALF + 0.12), 0.42, 0.08, 0.08), steel, { name: 'railing' }); }
  { const k = new Kit(2); k.add(box(0.05, 1.12, 0.05, 0.01), IRON, METAL, 0, 0.78, 0); const P = []; for (const s of [-1, 1]) for (let b = a; b < e; b += 0.075) { const q = L.bank(b, s * (HALF + 0.12)); P.push([q.x, 0, q.z, q.ry]); } const g = new THREE.Group(); g.add(craft(k.geo(0))); g.name = 'uprights'; W.many(g, P, { shadow: false }); }
  { const k = new Kit(3); for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.8, 0.8, -DEEP, 16), 0x9aa3ae, FLAT, s * 6, DEEP / 2 - 0.4, 0); k.add(box(17, 1.1, 1.8, 0.1), 0xa4adb8, FLAT, 0, -1.6, 0); const g = new THREE.Group(); g.add(craft(k.geo(0))); g.name = 'pillars'; W.many(g, Array.from({ length: Math.ceil((e - a) / 3.4) }, (_, i) => { const q = L.bank(a + i * 3.4, 0); return [q.x, 0, q.z, q.ry]; })); } yield;
  // ---- the road it goes along, a storey below
  const c = L.mid((B0 + B1) / 2), road = mesh(new THREE.PlaneGeometry(620, 620).rotateX(-PI / 2), wetMat(ASPHALT, { colour: 0x2c3446, wet: 0.5, name: 'under' }), 0, 0, 0, false); road.name = 'street'; W.add(road, c.x, c.z, { y: DEEP });
  { const S = []; for (let b = a; b < e; b += 0.7) for (const q of [-19.1, -15.3, 15.3, 19.1]) { const m = L.bank(b, q); S.push([m.x, m.z, 0.16, 2.6, m.ry]); } W.add(stripes(S, { op: 0.75, name: 'lanes' }), 0, 0, { y: DEEP + 0.03 }); }
  for (const s of [-1, 1]) band(W, L, a, e, s < 0 ? [[-70, DEEP + 0.24], [-24, DEEP + 0.24], [-24, DEEP]] : [[24, DEEP], [24, DEEP + 0.24], [70, DEEP + 0.24]], wetMat(PAVING, { colour: 0x8a90a0, wet: 0.5, name: 'under paving' }), { name: 'pavement' }); traffic(W, L, B0, B1); overhead(W, L, 40.4, pass); yield;
  // ---- the city on both sides of it
  const spots = Array.from({ length: SHOPS }, () => []); let k = seed; for (const s of [-1, 1]) for (let b = a - 3; b < e + 6;) { const v = (k = (k * 5 + 3) % 97) % SHOPS, [w, , d] = shop(v).userData.size, step = (w + 0.2) / 8.57 * 1.1, q = L.bank(b + step / 2, s * (28.5 + d / 2)); b += step; if (b > 41) continue;        /* beyond the bridge the city lies low and open: the sun goes down in it */ spots[v].push([q.x, DEEP + 0.24, q.z, q.ry + (s < 0 ? -PI / 2 : PI / 2)]); }
  for (let v = 0; v < SHOPS; v++) W.many(shop(v), spots[v]); yield;
  const T = []; for (const [q0, step, lo, hi] of [[46, 3.6, 24, 40], [70, 4.6, 30, 58], [102, 6, 38, 84]]) for (const s of [-1, 1]) for (let b = a - 9; b < 43; b += step * (0.8 + r() * 0.4)) { const w = 11 + r() * 7, q = L.bank(b, s * (q0 + r() * 7)); T.push([q.x, q.z, w, w * (0.8 + r() * 0.5), lo + (hi - lo) * Math.pow(r(), 1.5), q.ry, DEEP]); }
  // low roofs to the horizon, and the towers of the picture, one by one, with the sky between them
  for (let i = 0; i < 260; i++) { const u = 47 + r() * 40, v = (r() < 0.5 ? -1 : 1) * (36 + r() * 150), q = L.bank(e, v), f = (u - e) * 6.06; T.push([q.x + Math.SQRT1_2 * f, q.z + Math.SQRT1_2 * f, 8 + r() * 10, 8 + r() * 10, 4 + r() * 6, q.ry, DEEP]); }
  for (const [f, v, w, h] of [[118, -112, 11, 25], [126, -92, 11, 25], [122, -64, 13, 24], [134, -34, 14, 29], [128, -24, 15, 24], [140, 14, 16, 37], [130, 25, 14, 27], [136, 66, 34, 21], [146, 82, 17, 33], [128, 112, 13, 25]]) { const q = L.bank(41, v); T.push([q.x + Math.SQRT1_2 * f, q.z + Math.SQRT1_2 * f, w, w, h, q.ry, DEEP]); } towers(W, T, { lit: 0.10, tone: 0.8, seed, name: 'towers', shadow: false }); yield;
  // ---- people under umbrellas along the railings, on their own way; nobody looks up
  const F = [], U = [[], [], [], []]; for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, b = B0 - 1 + r() * (B1 - B0 + 6), q = L.bank(b, s * (8.2 + r() * 0.5)); if (W.gap(q.x, q.z) < 2.7 || F.some(f => Math.hypot(f[0] - q.x, f[1] - q.z) < 2.7) || !W.clear(q.x, q.z, { hw: 1.2, H: 3.9 })) continue; F.push([q.x, q.z, q.ry + (r() < 0.5 ? 0 : PI), 0, 0.84]); U[i % 4].push([q.x + 0.3, 0.62, q.z + 0.2, r() * TAU, 0.86]); }
  crowd(W, F, { seed: 4, wear: 'winter' }); [0x5a6f94, 0xe9edf2, 0xd8a24c, 0x3f4c66].forEach((col, i) => { const u = umbrella({ colour: col, seed: i + 1 }); u.children[0].scale.set(1, 1, 1); u.rotation.z = 0; if (U[i].length) W.many(u, U[i]); });
  for (let b = B0 + 2, i = 0; b < B1 + 4; b += 4.5, i++) { const s = i % 2 ? 1 : -1, q = L.bank(b, s * 9.1); if (W.gap(q.x, q.z) < 2.2) continue; W.add(makeStreetLamp({ light: true }), q.x, q.z, { ry: q.ry, solid: [0.5, 0.5] }); W.lamp(q.x, q.z, { colour: 0xffd8a0, reach: 8, k: 0.8, on: true }); } yield;
  // ---- the snow: thin, torn at the edges, along both kerbs and on the rail; a tap is a ring in it; and where they pass the two rings run through each other
  { const m = groundMat('{ float n = gN(p * 0.55) * 0.55 + gN(p * 1.9) * 0.3 + gN(p * 6.5) * 0.15; if (n < 0.44) discard; c = mix(vec3(0.62, 0.72, 0.88), vec3(0.95, 0.97, 1.0), smoothstep(0.44, 0.53, n)); rough = 0.85; }', { colour: 0xffffff, name: 'snow on the deck' }); m.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { band(W, L, a, e, s < 0 ? [[-HALF, 0.035], [-6.2, 0.035]] : [[6.2, 0.035], [HALF, 0.035]], m, { name: 'snow' }); band(W, L, a, e, s < 0 ? [[-70, DEEP + 0.28], [-24, DEEP + 0.28]] : [[24, DEEP + 0.28], [70, DEEP + 0.28]], m, { name: 'snow' }); }
    band(W, L, a, e, bar(-HALF - 0.12, 1.45, 0.13, 0.07), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 }), { name: 'snow on the rail' }); band(W, L, a, e, bar(HALF + 0.12, 1.45, 0.13, 0.07), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9 }), { name: 'snow on the rail' }); }
  motes(W, { colour: 0xffffff, seed: 9, size: 0.14, op: 0.95, drift: [1.4, -1.7, 0.5], n: 240, store: 1, add: false }); const air = motes(W, { colour: 0xffffff, seed: 3, size: 0.10, op: 0.8, n: 20, up: 2.2, add: false });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: 0xdcecff, power: 0.75, y: 0.06 }); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.2, q.z, 16); }); }
  const p = L.bank(pass, 0), red = ring(W, p.x - 1.4, p.z + 1.4, { R: 15, colour: 0xff6a5a, power: 1.1, y: 0.07, secs: 2.4 }), blue = ring(W, p.x, p.z, { R: 15, colour: 0x6ab0ff, power: 1.1, y: 0.07, secs: 2.4 }); W.at(pass, () => { red.go(); blue.go(); });
}
