// What wide roads and the land between them are laid out with, after the government's survey (real/*-ground.js): the plots and their kerbs, ways along the middle of a road, and what is painted
// along them. All of it in the metres of a place's own frame: u ahead, s to the right, at(u, s) => { x, z }.
//
//   const T = track([[u, s], ...])         a smooth way through these points. T.L: how long it is; T.at(d) => [u, s, hu, hs]: where one is after d metres, and which way it runs there
//     off(T.at(d), left)                   the same spot, so many metres further to the left          turn(hu, hs)      the ry of a thing that looks along it
//   plate(at, rings, y)                    a flat piece of ground: the first ring is its edge, the others are holes
//   kerbs(kit, ring, { w, h, colour })     stones along such an edge, their tops h over the kit's 0
//   const M = new Marks(at, high)          paint. high(u, s): how high the road lies there (0)
//     M.bar(u, s, w, d, hu, hs)            a stripe w wide, d long along (hu, hs)
//     M.along(T, left, { from, till, dash, gap, w })     a line beside a way, broken where gap is more than 0
//     M.zebra([u, s], [u, s], long, { bar, gap })        from kerb to kerb, the way one walks over it; long: how wide it is
//     M.mesh(material, name)
//   const L = new Pools({ at, RY }, [u, s, wide]); L.add(u, s, reach, colour, k); L.done()     what many lamps throw on the ground, one picture for all of it, `wide` metres square from (u, s)
//     groundMat(paint + LIT, { ...L.lit(k, base) })      a ground that shows it, k times as strong (a number or { value }); base: how light it is where no lamp reaches
import * as THREE from 'three';
import { mesh, once, PAINT as FLAT } from 'models/core.js';

const { min, max, atan2, hypot, round, floor, ceil, sin, cos, exp } = Math;

export function track(P, step = 3) { const c = new THREE.CatmullRomCurve3(P.map(([u, s]) => new THREE.Vector3(u, 0, s)), false, 'centripetal'), n = round(c.getLength() / step), Q = c.getSpacedPoints(n), L = c.getLength(); return { L, at(d) { const f = min(n - 1e-6, max(0, d / L * n)), i = floor(f), a = Q[i], b = Q[i + 1], l = hypot(b.x - a.x, b.z - a.z), t = f - i, e = Q[min(n, i + 2)], du = b.x - a.x + (e.x - b.x) * t, ds = b.z - a.z + (e.z - b.z) * t, m = hypot(du, ds) || l; return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, du / m, ds / m]; } }; }
export const off = ([u, s, hu, hs], left) => [u + hs * left, s - hu * left, hu, hs], turn = (hu, hs) => atan2(-hs, hu);

const sewn = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g; };
export function plate(at, rings, y = 0) {
  const V = rings.map((q) => q.map(([u, s]) => new THREE.Vector2(u, s))), P = [], I = []; for (const [u, s] of rings.flat()) { const q = at(u, s); P.push(q.x, y, q.z); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) { const f = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) > 0; I.push(a, f ? b : c, f ? c : b); } return sewn(P, I);
}
const flat = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
export const kerbs = (k, L, { w = 0.5, h = 0.3, colour = 0x8f949b, y = 0, keep = null } = {}) => L.forEach((a, i) => { const b = L[(i + 1) % L.length], du = b[0] - a[0], ds = b[1] - a[1]; if (keep && !keep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) return; k.add(flat(w, h, 1), colour, FLAT, -(a[1] + b[1]) / 2, y + h / 2, (a[0] + b[0]) / 2, { ry: atan2(-ds, du), sz: hypot(du, ds) + 0.2 }); });

export class Marks {
  constructor(at, high = () => 0) { this.at = at; this.high = high; this.P = []; this.I = []; }
  // (long ones in pieces, so that they follow a road that rises)
  bar(u, s, w, d, hu = 1, hs = 0) { const { P, I } = this, m = hypot(hu, hs), a = hu / m, c = hs / m, nd = ceil(d / 2.4), nw = ceil(w / 2.4), o = P.length / 3, id = (i, j) => o + i * (nw + 1) + j;
    for (let i = 0; i <= nd; i++) for (let j = 0; j <= nw; j++) { const z = (i / nd - 0.5) * d, x = (j / nw - 0.5) * w, U = u + a * z + c * x, V = s + c * z - a * x, q = this.at(U, V); P.push(q.x, this.high(U, V), q.z); if (i && j) I.push(id(i - 1, j - 1), id(i, j - 1), id(i, j), id(i - 1, j - 1), id(i, j), id(i - 1, j)); } }
  along(T, left, { from = 0, till = T.L, dash = 5.2, gap = 4.3, w = 0.26 } = {}) { for (let d = from; d + dash <= min(till, T.L) + 0.01; d += dash + gap) this.bar(...off(T.at(d + dash / 2), left).slice(0, 2), w, dash + (gap ? 0 : 0.1), ...T.at(d + dash / 2).slice(2)); }
  zebra([u0, s0], [u1, s1], long, { bar = 0.86, gap = 0.86 } = {}) { const l = hypot(u1 - u0, s1 - s0), n = floor((l + gap) / (bar + gap)), e = (l - n * (bar + gap) + gap) / 2, hu = (u1 - u0) / l, hs = (s1 - s0) / l; for (let i = 0; i < n; i++) { const d = e + bar / 2 + i * (bar + gap); this.bar(u0 + hu * d, s0 + hs * d, long, bar, hu, hs); } }
  mesh(material, name = 'road paint') { const o = mesh(sewn(this.P, this.I), material, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return o; }
}

// Real lamps would each cost every material once more, and one that is lit near the line only would be seen to go on: these burn all over the place at once, and nothing that is tapped changes them
export const LIT = `{ vec2 w0 = vGp.xz - plO.xy; c *= plB + plK * texture2D(plT, (vec2(dot(w0, plO.zw), dot(w0, vec2(-plO.w, plO.z))) - plW.xy) / plW.z).rgb; }`;
export class Pools {
  constructor({ at, RY }, box, n = 256) { const o = at(0, 0); this.n = n; this.box = box; this.D = new Float32Array(n * n * 3); this.t = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.u = { plO: { value: new THREE.Vector4(o.x, o.z, sin(RY), cos(RY)) }, plW: { value: new THREE.Vector3(...box) }, plT: { value: this.t } }; }
  add(u, s, R, colour, k = 1) { const { n: N, D } = this, c = new THREE.Color(colour), e = this.box[2] / N, x0 = (u - this.box[0]) / e, y0 = (s - this.box[1]) / e, n = 2.6 * R / e; for (let y = max(0, floor(y0 - n)); y <= min(N - 1, y0 + n); y++) for (let x = max(0, floor(x0 - n)); x <= min(N - 1, x0 + n); x++) { const q = hypot(x - x0, y - y0) * e / R, l = k * max(0, 1 / (1 + q * q * 1.6) ** 2 - 0.007), i = (y * N + x) * 3; D[i] += c.r * l; D[i + 1] += c.g * l; D[i + 2] += c.b * l; } }
  done() { const A = this.t.image.data; for (let i = 0; i < this.n * this.n; i++) { for (let j = 0; j < 3; j++) A[i * 4 + j] = 255 * (1 - exp(-this.D[i * 3 + j] * 0.9)); A[i * 4 + 3] = 255; } this.t.needsUpdate = true; }
  lit(k, base = 1) { return { uniforms: { ...this.u, plK: typeof k === 'object' ? k : { value: k }, plB: { value: base } }, tools: 'uniform vec4 plO; uniform vec3 plW; uniform sampler2D plT; uniform float plK, plB;' }; }
}
