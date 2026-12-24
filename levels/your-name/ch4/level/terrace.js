// The terrace over the tracks, a winter night: where the two of them stand closest and do not know it. On the left a long railing, and
// a storey below it the lines of the big station, lit trains sliding by both ways; across them the city, and the one tower
// everybody knows it by. On the right one row of cafes, open late. The bare trees are hung with small lamps, and they come on,
// tree by tree, as the line gets there. The one thing to look at: that tower, and the trees that light up on the way to it.
import * as THREE from 'three';
import { Kit, craft, box, mesh, rng, held, METAL, PAINT as FLAT } from 'models/core.js';
import { makeBareTree, makePlanter } from 'models/plants.js';
import { makeStreetLamp } from 'models/street.js';
import { makeBench } from 'models/play.js';
import { midline, corners, ring, PI } from 'places/land.js';
import { wetMat, ASPHALT, PAVING, towers } from 'places/city.js';
import { shop, gable, SHOPS } from 'places/shops.js';
import { litTrain } from 'places/station.js';
import { crowd } from 'places/folk.js';
import { someone } from 'places/touches.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { band, bar } from './band.js';

const EDGE = -10.4, DEEP = -8.2, SIDE = 11.4, IRON = 0x5f6f8c;

// Small lamps, thousands of them in one draw: list [x, y, z, colour, on]. on: the beat a lamp comes on at. blink: they breathe slowly (the red ones on the roofs)
export function lamps(W, list, { size = 0.2, blink = false, name = 'small lamps' } = {}) {
  const n = list.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), A = new Float32Array(n * 2), c = new THREE.Color(), r = rng(n); list.forEach(([x, y, z, col, on = -1e6], i) => { P.set([x, y, z], i * 3); c.set(col); C.set([c.r, c.g, c.b], i * 3); A.set([on, r()], i * 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aL', new THREE.BufferAttribute(A, 2)); g.computeBoundingSphere();
  const u = { b: { value: 0 }, t: { value: 0 }, px: { value: 900 } }, v = new THREE.Vector2();
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec3 color; attribute vec2 aL; uniform float b, t, px; varying vec3 vC;
void main() { float k = clamp((b - aL.x - aL.y * 0.7) / 0.35, 0.0, 1.0), fl = 1.0 + 1.6 * exp(-max(0.0, b - aL.x - aL.y * 0.7) * 2.2); vC = color * k * fl * ${blink ? '(0.25 + 0.75 * smoothstep(-0.2, 0.7, sin(t * 2.1 + aL.y * 3.0)))' : '(0.8 + 0.2 * sin(t * 1.7 + aL.y * 40.0))'};
vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; float s = ${size.toFixed(3)} * px / max(1.0, -mvPosition.z); vC *= min(1.0, s / 2.2); gl_PointSize = max(2.2, s) * step(0.001, k);\n#include <clipping_planes_vertex>\n}`,
    fragmentShader: `#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vC; void main() {\n#include <clipping_planes_fragment>\nfloat d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * (a * a * 0.7 + smoothstep(0.45, 0.25, d) * 1.5), 1.0); }` });
  const o = new THREE.Points(g, m); o.name = name; o.renderOrder = 4; W.add(o, 0, 0);
  W.before((R, cam) => { R.getDrawingBufferSize(v); u.px.value = v.y / (2 * Math.tan(cam.fov * PI / 360)); }); W.each((b, dt, t) => { u.b.value = b; u.t.value = t; }); return o;
}

export function* terrace(W, B0, B1, { seed = 33 } = {}) {
  const L = midline(B0, B1, { w: 3 }), r = rng(seed), a = B0 - 6, e = B1 + 9;
  // ---- the deck, its edge and its railing
  band(W, L, a, e, [[EDGE, 0], [60, 0]], wetMat(PAVING, { colour: 0x6f7690, wet: 0.45, name: 'terrace' }), { name: 'deck' }); way(W, B0 - 2.5, B1 + 6, { kind: 'city', y: 0.04 }); yield;
  const steel = new THREE.MeshStandardMaterial({ color: IRON, roughness: 0.5, metalness: 0.3 }), pale = new THREE.MeshStandardMaterial({ color: 0x8c93a8, roughness: 0.85 });
  band(W, L, a, e, [[EDGE - 0.5, DEEP], [EDGE - 0.5, 0.26], [EDGE, 0.26], [EDGE, 0]], pale, { name: 'deck edge' });
  band(W, L, a, e, bar(EDGE - 0.15, 1.5, 0.2, 0.12), steel, { name: 'railing', solid: true, shadow: true }); band(W, L, a, e, bar(EDGE - 0.15, 0.5, 0.08, 0.08), steel, { name: 'railing' });
  { const k = new Kit(2); k.add(box(0.05, 1.2, 0.05, 0.01), IRON, METAL, 0, 0.9, 0); const g = new THREE.Group(), P = []; for (let b = a; b < e; b += 0.09) { const q = L.bank(b, EDGE - 0.15); P.push([q.x, 0, q.z, q.ry]); } g.add(craft(k.geo(0))); g.name = 'uprights'; W.many(g, P, { shadow: false }); } yield;
  // ---- a storey below: ballast, rails, two platforms with their long lit roofs, the masts of the wires
  const c = L.mid((B0 + B1) / 2), yard = mesh(new THREE.PlaneGeometry(760, 760).rotateX(-PI / 2), wetMat(ASPHALT, { colour: 0x2a2c3e, wet: 0.3, name: 'yard' }), 0, 0, 0, false); yard.name = 'yard'; W.add(yard, c.x, c.z, { y: DEEP });
  const TRACK = [-17, -22, -37, -42, -57, -62], rail = new THREE.MeshStandardMaterial({ color: 0x9aa6c4, roughness: 0.35, metalness: 0.6 }); for (const t of TRACK) for (const s of [-0.8, 0.8]) band(W, L, a - 4, e + 6, [[t + s - 0.12, DEEP + 0.2], [t + s + 0.12, DEEP + 0.2]], rail, { name: 'rail' });
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.9) }), roof = new THREE.MeshStandardMaterial({ color: 0x4a546e, roughness: 0.7 });
  for (const q of [-29.5, -49.5]) { band(W, L, a - 2, e + 4, [[q - 4.4, DEEP], [q - 4.4, DEEP + 1.5], [q + 4.4, DEEP + 1.5], [q + 4.4, DEEP]], pale, { name: 'platform' }); band(W, L, a - 2, e + 4, [[q - 4.2, DEEP + 5.6], [q, DEEP + 6.3], [q + 4.2, DEEP + 5.6], [q + 4.2, DEEP + 5.3]], roof, { name: 'platform roof' }); band(W, L, a - 2, e + 4, [[q + 4.3, DEEP + 5.25], [q + 4.3, DEEP + 5.05]].reverse(), lit, { name: 'tubes' }); band(W, L, a - 2, e + 4, [[q + 1.5, DEEP + 1.55], [q + 4.2, DEEP + 1.55]], new THREE.MeshBasicMaterial({ color: 0x8a6f52 }), { name: 'lit platform' }); } yield;
  { const k = new Kit(3); k.add(box(0.4, 9, 0.4, 0.03), 0x4c5876, METAL, 5.4, 4.5, 0); k.add(box(0.4, 9, 0.4, 0.03), 0x4c5876, METAL, -5.4, 4.5, 0); k.add(box(11, 0.5, 0.4, 0.03), 0x4c5876, METAL, 0, 8.8, 0); const g = new THREE.Group(), P = []; g.add(craft(k.geo(0))); g.name = 'masts'; for (let b = a; b < e + 4; b += 3.4) for (const q of [-19.5, -39.5, -59.5]) { const m = L.bank(b, q); P.push([m.x, DEEP, m.z, m.ry]); } W.many(g, P, { shadow: false }); }
  // trains: each carriage goes along the bend by itself. [track, way, beat it passes the middle of the picture, metres a beat, carriages, band]
  const TR = [[0, 1, B0 + 7, 13, 6, 0x4fae5c], [1, -1, B0 + 13, 15, 6, 0xf08a3c], [2, 1, B0 + 16, 12, 6, 0xf2d24a], [0, 1, B0 + 25, 13, 6, 0x4fae5c], [3, -1, B0 + 22, 16, 6, 0x4c8fd8], [1, -1, B0 + 32, 15, 6, 0xf08a3c], [4, 1, B0 + 28, 12, 6, 0x4c8fd8]].map(([t, s, at, v, n, col]) => ({ t, s, at, v, cars: Array.from({ length: n }, (_, i) => { const g = litTrain(col, 1); if (i) g.children[g.children.length - 1].visible = false; g.name = 'train'; g.traverse(o => { o.castShadow = false; }); return W.add(g, c.x, c.z, { y: DEEP + 0.1 }); }) }));
  const place = (b) => { for (const T of TR) T.cars.forEach((g, i) => { const l = 17 * g.scale.x, u = T.at + (T.s * (b - T.at) * T.v - T.s * i * l) / 6.06; g.visible = u > a - 3 && u < e + 5 && Math.abs(b - T.at) < 16; if (!g.visible) return; const q = L.bank(u, TRACK[T.t]); g.position.x = q.x; g.position.z = q.z; g.rotation.y = q.ry + (T.s < 0 ? PI : 0); }); }; place(B0); W.each((b) => { if (b > B0 - 5 && b < B1 + 3) place(b); }); yield;
  // ---- across the tracks: the city, low in front, higher behind, and that tower alone against the sky
  const T = [], roofs = [], f = (b, q) => L.bank(b, q); for (const [q0, n, lo, hi, w0] of [[-74, 26, 9, 20, 13], [-104, 24, 14, 38, 15], [-150, 26, 20, 62, 18]]) for (let i = 0; i < n; i++) { const b = a - 4 + (e + 44 - a) * (i + r() * 0.6) / n, m = f(Math.min(b, e), q0 - r() * 18), d = Math.max(0, b - e) * 6.06, w = w0 + r() * 8, h = lo + (hi - lo) * r() ** 1.6; T.push([m.x + Math.SQRT1_2 * d, m.z + Math.SQRT1_2 * d, w, w * (0.8 + r() * 0.5), h, m.ry, DEEP]); if (h > hi * 0.6) roofs.push([m.x + Math.SQRT1_2 * d, DEEP + h + 2.5, m.z + Math.SQRT1_2 * d, 0xff3a2c]); }
  for (let i = 0; i < 40; i++) { const m = f(e, (r() - 0.62) * 260), d = 70 + r() * 230, w = 10 + r() * 12, h = 8 + r() * 26; T.push([m.x + Math.SQRT1_2 * d, m.z + Math.SQRT1_2 * d, w, w, h, m.ry, DEEP]); } towers(W, T, { lit: 0.15, tone: 0.5, seed, name: 'towers', shadow: false });
  { const m = f(e, -92), d = 86, x = m.x + Math.SQRT1_2 * d, z = m.z + Math.SQRT1_2 * d, S = [[20, 0, 54], [16, 54, 15], [12, 69, 11], [8, 80, 9], [4, 89, 6]]; towers(W, [], { list: S.map(([w, y, h], i) => [x, DEEP + y, z, w, h, w, m.ry, i % 2 ? 0xf4ead8 : 0xfff6e4, i * 7 + 3, i === 0 ? 0 : 1]), lit: 0.4, tone: 1.15, seed: 2, name: 'the one tower', shadow: false });
    const k = new Kit(3); k.add(new THREE.CylinderGeometry(0.14, 0.6, 30, 8), 0xfff2dc, METAL, 0, 110, 0); k.add(new THREE.CylinderGeometry(2.6, 2.6, 0.4, 28).rotateX(PI / 2), 0xfffdf2, FLAT, 0, 74.5, -6.2); const o = craft(k.geo(0)); o.castShadow = false; o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xffe2b0); o.material.emissiveIntensity = 0.55; W.add(o, x, z, { y: DEEP, ry: m.ry }); roofs.push([x, DEEP + 125, z, 0xff3a2c]);
    // its corners and its steps are lit from below, as they are every night
    const E = []; const co = Math.cos(m.ry), si = Math.sin(m.ry); for (const [w, y, h] of S) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 0; i < 9; i++) { const px = sx * w * 0.51, pz = sz * w * 0.51; E.push([x + px * co + pz * si, DEEP + y + 0.6 + i * Math.min(1.3, h / 9), z - px * si + pz * co, i < 4 ? 0xffd9a0 : 0x9a6a3c]); } lamps(W, E, { size: 2.2, name: 'its light' }); } lamps(W, roofs, { size: 1.5, blink: true, name: 'roof lamps' }); yield;
  // ---- the cafes, one row
  const spots = Array.from({ length: SHOPS }, () => []); const ends = []; let k = seed, open = true; for (let b = a - 1; b < e + 4;) { const v = (k = (k * 5 + 3) % 97) % SHOPS, [w, , d] = shop(v).userData.size, step = (w + 0.15) / 6.06, q = L.bank(b + step / 2, SIDE + 3.4 + d / 2); b += step; if (!W.clear(q.x, q.z, { hw: w / 2, hd: d / 2, H: 14, ry: q.ry + PI / 2 })) { open = true; continue; } const at = [q.x, 0.02, q.z, q.ry + PI / 2]; spots[v].push(at); if (open) ends.push([v, at]); open = false; } for (let v = 0; v < SHOPS; v++) W.many(shop(v), spots[v]); for (const [v, at] of ends) W.many(gable(v, 1), [at]); yield;
  // ---- the trees and their lamps: ice white along the railing, gold along the cafes. A tree comes on when the line is two beats away
  const kinds = [1, 2, 3].map(s => { const g = makeBareTree({ seed: s, height: 9 }), P = []; g.updateMatrixWorld(true); const p = new THREE.Vector3(); g.traverse(o => { if (!o.isMesh) return; const A = o.geometry.attributes.position, rr = rng(s * 9); for (let i = 0; i < 2600 && P.length < 900; i++) { p.fromBufferAttribute(A, Math.floor(rr() * A.count)).applyMatrix4(o.matrixWorld); if (p.y > 1.4 || rr() < 0.12) P.push(p.toArray()); } }); g.traverse(o => { o.castShadow = false; }); return { g, P, at: [] }; });
  const small = [], pools = [], up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(); let n = 0; for (const [s, q0, step, cold] of [[-1, -8.7, 1.55, 1], [1, 10.2, 1.75, 0]]) for (let b = B0 - 3; b < B1 + 7; b += step) { const q = L.bank(b, q0); if (W.gap(q.x, q.z) < 2.6 || !W.clear(q.x, q.z, { hw: 1.5, H: 8.6, low: 3 })) continue; const K = kinds[n++ % 3], t = r() * 6.28, z = 0.9 + r() * 0.25; K.at.push([q.x, 0, q.z, t, z]); pools.push([q.x, q.z, cold ? 0x6fa8ff : 0xffa850, b - 4]); for (const u of K.P) { v.fromArray(u).multiplyScalar(z).applyAxisAngle(up, t); small.push([q.x + v.x, v.y, q.z + v.z, cold ? (r() < 0.75 ? 0xbfe0ff : 0x7fb4ff) : (r() < 0.8 ? 0xffd28c : 0xffb060), b - 4.2]); } }
  // what they throw on the wet stones: a pool of the same colour under each, coming on with it
  { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: { b: { value: 0 } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec4 aC; uniform float b; varying vec2 v; varying vec3 vC; void main() { v = uv * 2.0 - 1.0; vC = aC.rgb * smoothstep(0.0, 1.2, b - aC.w); vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec2 v; varying vec3 vC; void main() {\n#include <clipping_planes_fragment>\nfloat a = max(0.0, 1.0 - dot(v, v)); gl_FragColor = vec4(vC * a * a * a * 0.5, 1.0); }' }), pools.length), M = new THREE.Matrix4(), A = new Float32Array(pools.length * 4), C = new THREE.Color();
    pools.forEach(([x, z, col, on], i) => { im.setMatrixAt(i, M.makeScale(13, 1, 13).setPosition(x, 0.035, z)); C.set(col); A.set([C.r, C.g, C.b, on], i * 4); }); im.geometry.setAttribute('aC', new THREE.InstancedBufferAttribute(A, 4)); im.name = 'pools'; im.renderOrder = 2; im.computeBoundingSphere(); W.add(im); W.each((b) => { im.material.uniforms.b.value = b; }); }
  for (const K of kinds) W.many(K.g, K.at, { shadow: false }); lamps(W, small, { size: 0.19, name: 'lamps in the trees' }); yield;
  // ---- what one finds on a terrace: benches that look at the trains, troughs with flowers, lamps; people at the railing, in twos, their backs to us
  const spot = (b, q, o, turn, solid = [0.6, 0.6], room = 1.8) => { const m = L.bank(b, q); if (W.gap(m.x, m.z) < room) return null; W.add(o, m.x, m.z, { ry: m.ry + turn, solid }); return m; };
  for (let b = B0 - 1, i = 0; b < B1 + 5; b += 5, i++) { spot(b + 0.6, -9.3, makeBench({ seed: i + 1 }), -PI / 2, true); spot(b + 3.1, SIDE + 0.6, makePlanter({ seed: i + 2 }), PI / 2, true); const m = spot(b + 2.2, i % 2 ? SIDE - 0.4 : -9.4, makeStreetLamp({ light: true }), 0); if (m) W.lamp(m.x, m.z, { colour: 0xffd0a0, reach: 9, k: 1.0, on: true }); }
  const F = [], stand = (b, q, t, w = 0) => { const m = L.bank(b, q); if (W.gap(m.x, m.z) < 1.9 || !W.clear(m.x, m.z, { hw: 0.6, H: 3 })) return; F.push([m.x, m.z, m.ry + t, w, 0.84 + r() * 0.08]); };
  for (let b = B0; b < B1 + 6; b += 2.3 + r() * 1.6) { stand(b, EDGE + 0.75, -PI / 2 + (r() - 0.5) * 0.5); if (r() < 0.7) stand(b + 0.16, EDGE + 0.75, -PI / 2 + (r() - 0.5) * 0.9); } for (let b = B0; b < B1 + 6; b += 1.5 + r()) stand(b, SIDE + 1.6 + r() * 1.2, r() < 0.5 ? 0 : PI, 0.8); crowd(W, F, { seed, wear: 'winter', do: ['talk', 'photo', 'stand', 'point'] });
  for (const [b, q] of [[119, -9.2], [128, 9.9], [137, -9.2]]) { const m = L.bank(b, q); if (W.gap(m.x, m.z) < 1.8) continue; someone(W, m.x, m.z, m.ry + (q < 0 ? -PI / 2 : PI), b - 1.5, 0); W.lamp(m.x, m.z, { colour: 0xffd0a0, reach: 5, k: 1.1, on: true }); }
  // ---- a tap: a ring in the wet, and light shaken out of the trees
  const air = motes(W, { colour: 0xffe2b0, seed: 5, size: 0.10, op: 0.9, n: 70, drift: [0.25, -0.25, 0.1], up: 4 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: 0xffd9a0, power: 0.7, y: 0.06 }); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.2, q.z, 14); }); }
}
