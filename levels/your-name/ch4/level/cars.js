// Two trains side by side after dark, seen from above with their roofs off: his with blue seats, hers with red, both warm,
// the night running backward past them. The two lines take the same steps for the first time. At `see` they see each other
// through the glass, and it is her we follow from then on. Then the door at the end opens.
import * as THREE from 'three';
import { Kit, craft, box, rbox, mesh, glow, once, rng, held, tween, ease, METAL, CLOTH, PAINT as FLAT } from 'models/core.js';
import { midline, corners, ring, smooth, PI, S2 } from 'places/land.js';
import { way } from 'places/way.js';
import { groundMat } from 'engine/ground.js';
import { towers } from 'places/city.js';
import { motes } from 'places/air.js';
import { posAt, MPB } from 'engine/path.js';
import { band, bar } from './band.js';

export const BESIDE = 11.8;                                  // the other train: moved by (-BESIDE, BESIDE), as level.js moves the other line
const HALF = 6.6, WAIST = 1.0, HEAD = 2.7;
const FLOOR = `{ float n = step(0.72, gH(floor(p * 9.0))) * fine; c *= 0.95 + 0.07 * gN(p * 0.8); c = mix(c, c * 0.86, n * 0.5); rough = 0.42; }`;

// what goes by outside: lamps of the city drawn out into streaks, faster the nearer they are
function night(W, L, b0, b1, inner, outer) {
  const r = rng(77), n = 420, P = [], A = [], C = [], I = [], tone = [[1.0, 0.72, 0.4], [0.55, 0.75, 1.0], [1.0, 0.94, 0.84], [1.0, 0.36, 0.28]];
  for (let i = 0; i < n; i++) { const s = r() < 0.5 ? -1 : 1, d = 1.5 + 46 * r() * r(), lat = s < 0 ? inner - d : outer + d, y = -1.6 + r() * (2 + d * 0.3), len = 3 + r() * 9, c = tone[Math.floor(r() * 4)], k = P.length / 3, h = 0.05 + d * 0.004; for (const [e, u] of [[0, -h], [1, -h], [1, h], [0, h]]) { P.push(r.a ?? 0, y + u, 0); A.push(lat, e * len, i / n * 150 + r() * 0, 34 / (1 + d * 0.05)); C.push(...c); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { t: { value: 0 }, at: { value: new THREE.Vector4() } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aA; attribute vec3 aC; uniform float t; uniform vec4 at; varying vec3 vC; varying float vE; void main() { float u = mod(aA.z - t * aA.w, 150.0) - 45.0; vE = aA.y > 0.0 ? 1.0 : 0.0; vC = aC * smoothstep(-45.0, -20.0, u) * smoothstep(105.0, 60.0, u); u += aA.y;
    vec2 d = at.zw, q = at.xy + d * u + vec2(-d.y, d.x) * aA.x; vec4 mvPosition = viewMatrix * vec4(q.x, position.y, q.y, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec3 vC; varying float vE; void main() {
    #include <clipping_planes_fragment>
    gl_FragColor = vec4(vC * (0.15 + 0.85 * (1.0 - vE)) * 0.9, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'lamps going by'; o.renderOrder = 3; W.add(o, 0, 0); W.each((b, dt, t) => { if (b < b0 - 3 || b > b1 + 3) return; const p = L.mid(b); u.t.value = t; u.at.value.set(p.x, p.z, S2, S2); }); return o;
}

// one carriage: floor, walls to the waist, glass, a bright rail over it, seats, straps
function* carriage(W, L, b0, b1, { from = { x: 0, z: 0 }, seat, stripe, sway, gleam }) {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide, ...o }), opt = { from }, wall = M(0xe9dfce), out = M(0x9aa6ba, { metalness: 0.3, roughness: 0.45 }), cloth = M(seat, { roughness: 0.95 }), sill = M(0xd8dde4, { metalness: 0.4, roughness: 0.4 }), light = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.75, 1.2) }), at = (b, r) => { const q = L.bank(b, r); return { x: q.x + from.x, z: q.z + from.z, ry: q.ry }; };
  band(W, L, b0, b1, [[-HALF, 0], [HALF, 0]], groundMat(FLOOR, { colour: 0xb9ab98, name: 'car floor' }), { ...opt, name: 'car floor' });
  for (const s of [-1, 1]) {
    band(W, L, b0, b1, [[s * HALF, 0], [s * HALF, WAIST]], wall, { ...opt, name: 'car wall', solid: true }); band(W, L, b0, b1, [[s * (HALF + 0.22), WAIST], [s * (HALF + 0.22), -1.5]], out, { ...opt, name: 'car side' }); band(W, L, b0, b1, [[s * (HALF + 0.25), 0.72], [s * (HALF + 0.25), 0.28]], M(stripe), { ...opt, name: 'stripe' }); band(W, L, b0, b1, [[s * HALF - 0.12, WAIST], [s * HALF + 0.24, WAIST]], sill, { ...opt, name: 'sill' });
    band(W, L, b0, b1, bar(s * (HALF + 0.08), HEAD + 0.12, 0.3, 0.24), sill, { ...opt, name: 'rail over the glass', shadow: true }); band(W, L, b0, b1, [[s * (HALF - 0.14), HEAD + 0.02], [s * (HALF - 0.14), HEAD + 0.2]], light, { ...opt, name: 'car light' });
    band(W, L, b0, b1, [[s * (HALF + 0.08), WAIST], [s * (HALF + 0.08), HEAD]], gleam, { ...opt, name: 'glass' });
    band(W, L, b0, b1, bar(s * (HALF - 1.55), 3.05, 0.07, 0.07), sill, { ...opt, name: 'strap rail' }); yield; }
  // the benches, a door between each two; a post at either end of a bench
  const posts = [], post = new Kit(2); post.add(new THREE.CylinderGeometry(0.045, 0.045, 3.05, 8), 0xdfe4ea, METAL, 0, 1.52, 0); const doors = [], D = new Kit(3); for (const s of [-1, 1]) { D.add(box(0.1, HEAD - 0.1, 0.96, 0.03), 0xcfd6de, METAL, 0, HEAD / 2, s * 0.5); D.add(box(0.13, 1.1, 0.62, 0.02), 0x24304a, METAL, 0, 1.82, s * 0.5); }
  for (const s of [-1, 1]) for (let b = b0 + 0.35; b + 1.6 <= b1; b += 2.2) { const e = b + 1.72; band(W, L, b, e, s > 0 ? [[HALF - 1.35, 0.1], [HALF - 1.35, 0.66], [HALF - 0.36, 0.6], [HALF - 0.2, 1.42], [HALF - 0.02, 1.42]] : [[-HALF + 0.02, 1.42], [-HALF + 0.2, 1.42], [-HALF + 0.36, 0.6], [-HALF + 1.35, 0.66], [-HALF + 1.35, 0.1]], cloth, { ...opt, name: 'seat', solid: true, step: 0.2 });
    for (const x of [b, e]) { const q = at(x, s * (HALF - 1.4)); posts.push([q.x, 0, q.z]); } const q = at(e + 0.24, s * (HALF - 0.04)); doors.push([q.x, 0, q.z, q.ry]); }
  { const g = new THREE.Group(); g.add(craft(post.geo(0))); g.name = 'post'; W.many(g, posts, { shadow: false }); const d = new THREE.Group(); d.add(craft(D.geo(0))); d.name = 'car door'; W.many(d, doors, { shadow: false }); } yield;
  // window posts, and the straps: they all swing together
  { const k = new Kit(4); k.add(box(0.2, HEAD - WAIST, 0.16, 0.03), 0xe4e8ee, METAL, 0, (HEAD + WAIST) / 2, 0); const g = new THREE.Group(), T = []; g.add(craft(k.geo(0))); g.name = 'window post'; for (const s of [-1, 1]) for (let b = b0; b < b1; b += 0.44) { const q = at(b, s * (HALF + 0.06)); T.push([q.x, 0, q.z, q.ry]); } W.many(g, T, { shadow: false }); }
  { const k = new Kit(5); k.add(box(0.05, 0.5, 0.03, 0.01), 0xf2efe6, FLAT, 0, -0.25, 0); k.add(new THREE.TorusGeometry(0.15, 0.035, 6, 14), 0xfaf8f2, FLAT, 0, -0.63, 0); const T = []; for (const s of [-1, 1]) for (let b = b0 + 0.3; b < b1; b += 0.13) { const q = at(b, s * (HALF - 1.55)); T.push([q.x, 3.05, q.z, q.ry]); }
    const m = once('strapmat', () => { const t = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); t.onBeforeCompile = (s) => { s.uniforms.sway = sway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 sway;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float a = sway.x * sin(sway.y + instanceMatrix[3].x * 0.11), c = cos(a), d = sin(a); transformed = vec3(transformed.x, transformed.y * c - transformed.z * d, transformed.y * d + transformed.z * c); }'); }; t.customProgramCacheKey = () => 'strap'; return t; }), g = new THREE.Group(); g.add(mesh(k.geo(0), m, 0, 0, 0, false)); g.name = 'straps'; W.many(g, T, { shadow: false }); } yield;
}

export function* trains(W, B0, B1, { see = 164, open = 172.6, part = 169 } = {}) {
  const L = midline(B0, B1, { w: 1 }), a = B0 - 7, door = open + 1.5, sw = held({ v: new THREE.Vector2(0, 0) }), sway = { value: sw.v };
  const glassOf = (c) => { const k = held({ value: 0.10 }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(c) }, k }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mvPosition = viewMatrix * vec4(vP, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform vec3 col; uniform float k; varying vec3 vP; void main() {\n#include <clipping_planes_fragment>\nfloat s = smoothstep(0.35, 0.5, abs(fract((vP.x + vP.z) * 0.11 + vP.y * 0.22) - 0.5)); gl_FragColor = vec4(col * k * (0.5 + 0.9 * s), 1.0); }' }); return { m, k }; };
  const mine = glassOf(0xbcd8ff), hers = glassOf(0xffd0b8);
  way(W, B0, door + 3, { kind: 'city', y: 0.03 }); yield;
  yield* carriage(W, L, a, door + 0.3, { seat: 0x3a62b0, stripe: 0x2f7fe0, sway, gleam: mine.m }); yield* carriage(W, L, a, part + 3, { from: { x: -BESIDE, z: BESIDE }, seat: 0xb23a3e, stripe: 0xe0382e, sway, gleam: hers.m });
  // ---- outside: the bed of the tracks, the lamps that go by, the city standing further off
  const c = L.mid((B0 + B1) / 2), bed = mesh(new THREE.PlaneGeometry(640, 640).rotateX(-PI / 2), groundMat('{ c *= 0.8 + 0.4 * gN(p * 0.7); }', { colour: 0x1c2444, name: 'track bed' }), 0, 0, 0, false); bed.name = 'track bed'; W.add(bed, c.x, c.z, { y: -2.2 });
  night(W, L, B0, B1, -HALF - 5, BESIDE / S2 + HALF + 5);
  { const r = rng(5), T = [], mid = BESIDE / S2 / 2; for (const [q0, step, lo, hi] of [[46, 2.4, 10, 26], [66, 2.8, 18, 46], [96, 3.6, 30, 84]]) for (const s of [-1, 1]) for (let b = a - 4; b < B1 + 18; b += step * (0.8 + r() * 0.4)) { const w = 11 + r() * 7, q = L.bank(b, mid + s * (q0 + r() * 7)); T.push([q.x, q.z, w, w * (0.8 + r() * 0.4), lo + (hi - lo) * Math.pow(r(), 1.6), q.ry, -2.2]); } for (let i = 0; i < 30; i++) { const q = L.bank(B1 + 18 + r() * 14, (r() - 0.5) * 210); T.push([q.x, q.z, 13 + r() * 9, 13 + r() * 9, 18 + r() * 56, q.ry, -2.2]); } towers(W, T, { lit: 0.24, tone: 0.34, seed: 61, name: 'evening city', shadow: false }); } yield;
  // ---- the door at the end of the carriage: two leaves, and the day behind them
  const p = posAt(door), ry = p.dir === 'A' ? PI / 2 : 0, side = p.dir === 'A' ? [0, 1] : [1, 0], put = (o, s, solid) => W.add(o, p.x + side[0] * s, p.z + side[1] * s, { ry, solid });
  { const k = new Kit(6); for (const s of [-1, 1]) k.add(box(5.2, 3.6, 0.3, 0.05), 0xe4dccc, FLAT, s * 5.6, 1.8, 0); k.add(box(6.2, 0.7, 0.3, 0.05), 0xe4dccc, FLAT, 0, 3.35, 0); k.add(box(6.0, 0.08, 0.36, 0.02), 0xc8d0d8, METAL, 0, 2.98, 0); const f = craft(k.geo(0)); f.name = 'end of the carriage'; put(f, 0, true); }
  const leaves = [-1, 1].map(s => { const k = new Kit(7); k.add(box(2.96, 2.96, 0.12, 0.05), 0xcfd6de, METAL, 0, 1.48, 0); k.add(box(1.7, 1.2, 0.15, 0.04), 0x9fc0e8, FLAT, 0, 1.9, 0); const o = held(craft(k.geo(0))); o.name = 'leaf of the door'; put(o, s * 1.49, false); return { o, s }; });
  const day = held(glow(0xfff6e4, 9, 0)); day.name = 'daylight'; W.add(day, posAt(door + 0.8).x, posAt(door + 0.8).z, { y: 2.4 }); const step = W.lamp(posAt(door + 0.4).x, posAt(door + 0.4).z, { colour: 0xfff0d0, reach: 16, k: 1.6 });
  W.at(open, () => step.light(0.7)); W.at(open, () => tween(0.75, (t) => { const e = ease.inOut(t); for (const { o, s } of leaves) o.position.set(p.x + side[0] * s * (1.49 + 2.9 * e), 0, p.z + side[1] * s * (1.49 + 2.9 * e)); day.material.opacity = 0.9 * e; }));
  // ---- a tap: a ring on the floor, and every strap in both trains swings
  const air = motes(W, { colour: 0xffe0b0, seed: 8, size: 0.09, op: 0.5, n: 60, drift: [-0.4, 0.05, -0.4], up: 3 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffd8a0, power: 0.6, y: 0.05 }), o2 = ring(W, q.x - BESIDE, q.z + BESIDE, { R: 6, colour: 0xffd8a0, power: 0.6, y: 0.05 }), l = W.lamp(q.x, q.z, { colour: 0xffc890, reach: 6, k: 0.5 }); W.onTap(q.beat, () => { o.go(); o2.go(); l.light(0.4); air.burst(q.x, 0.5, q.z, 10); const s0 = sw.v.x; tween(1.6, t => { sw.v.set(Math.max(s0 * (1 - t), 0.34 * (1 - t) ** 2), t * 9.5); }); }); }
  // they see each other: the two rows of glass between them light up, and everything else holds its breath
  W.at(see - 0.35, () => tween(2.8, (t) => { const k = smooth(Math.min(1, t * 7)) * (1 - t) ** 1.4; mine.k.value = 0.10 + 1.0 * k; hers.k.value = 0.10 + 1.0 * k; })); const s = posAt(see), big = ring(W, s.x - BESIDE / 2, s.z + BESIDE / 2, { R: 22, colour: 0xfff0dc, power: 0.9, y: 0.07, secs: 2.6 }); W.at(see, () => { big.go(); air.burst(s.x, 1, s.z, 60); air.burst(s.x - BESIDE, 1, s.z + BESIDE, 60); });
}
