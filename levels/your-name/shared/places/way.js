// The way: one road under the line in every place, that can be told from its surroundings at a glance (PLAN.md, the
// players' first rule). A band along the route itself, corners and all, paler and smoother than the ground beside it, with
// an edge; a round inlay in every corner, which lights up two beats before the line gets there. It lies flat: nothing on it
// can be touched. Every place in this folder lays its own; call it yourself only where you build the ground yourself.
//
//   way(W, b0, b1, { kind: 'stone' })
//   kind   stone    slabs in a village lane, a temple path     asphalt  the pale lane on a country road
//          city     paving between two yellow lines of studs    earth    trodden ground through grass, ragged at the edge
//          boards   a landing stage, a bridge                   rock     worn ledge on bare rock
//          stones   flat stones in water: the only way over it  light    where there is no ground at all
//   half   half its width in metres (1.7)                       tint     its colour, if the kind's own will not do
//   glow   0..1: how much light of its own it has: nothing by day, 0.2 in a night without lamps
//   y      its height over the ground, 0.02                     inlay    false: no round stones in the corners
import * as THREE from 'three';
import { rng, once, mesh } from 'models/core.js';
import { P, HOPS, MPB, START, posAt, paced } from '../engine/path.js';
import { groundMat } from '../engine/ground.js';

// In a kind's paint: s metres along, d metres off the middle (left -, right +), w half the width, e metres to the edge
const KINDS = {
  stone: { tint: 0xcfc8ba, inlay: 0x8d8a86, paint: `{ float R = 1.15, row = floor(s / R), n = 1.0 + floor(gH(vec2(row, 3.0)) * 1.99), W = 2.0 * w / (n + 1.0), id = gH(vec2(row, floor((d + w) / W)) + 0.5); vec2 f = vec2(fract(s / R) * R, mod(d + w, W)), q = min(f, vec2(R, W) - f); float j = min(q.x, q.y) + 0.03 * (gN(p * 4.0) - 0.5);
    c *= mix(vec3(0.90, 0.91, 0.95), vec3(1.08, 1.05, 1.0), id) * (0.90 + 0.12 * gN(p * 2.1) + 0.08 * gN(p * 11.0) * fine); c *= 1.0 - 0.42 * gLine(j, 0.05) * (0.4 + 0.6 * fine); rough = 0.8; }` },
  asphalt: { tint: 0xbfc2c6, inlay: 0x7e858e, paint: `{ c *= 0.92 + 0.08 * gN(p * 1.3) + 0.09 * gN(p * 14.0) * fine; c = mix(c, vec3(0.93, 0.94, 0.95), gLine(abs(e - 0.22), 0.11) * step(0.12, gN(p * 2.6))); rough = 0.9; }` },
  city: { tint: 0xd4d6da, inlay: 0xe8c23a, paint: `{ vec2 q = vec2(s, d + w) / 0.6, f = fract(q), g = min(f, 1.0 - f); c *= 0.93 + 0.10 * gH(floor(q)) - 0.02; c *= 1.0 - 0.25 * gLine(min(g.x, g.y) * 0.6, 0.02) * fine; rough = 0.55;
    float on = step(abs(e - 0.42), 0.17); vec2 k = vec2(s, e - 0.42) * 8.6, h = fract(k) - 0.5; c = mix(c, vec3(0.80, 0.56, 0.07) * (0.86 + 0.34 * (1.0 - smoothstep(0.20, 0.30, length(h))) * fine), on); }` },
  earth: { tint: 0xc9ab7c, inlay: 0xa79f92, ragged: 0.75, paint: `{ c *= 0.84 + 0.16 * gN(p * 0.9) + 0.12 * gN(p * 5.0) + 0.06 * gN(p * 19.0) * fine; float rut = exp(-pow((abs(d) - 0.72) / 0.26, 2.0)); c *= 1.0 + 0.10 * rut; float peb = step(0.80, gH(floor(p * 3.3))) * (1.0 - smoothstep(0.10, 0.16, length(fract(p * 3.3) - 0.5))); c = mix(c, vec3(0.62, 0.59, 0.54), peb * fine * 0.8); rough = 0.95; }` },
  rock: { tint: 0xc4b6a4, inlay: 0x9a8c7c, ragged: 0.6, paint: `{ float n = gN(p * 0.7) * 0.6 + gN(p * 2.3) * 0.4, a = abs(gN(p * 0.8 + 9.0) - 0.5) * 2.0; c *= 0.82 + 0.26 * n + 0.08 * gN(p * 13.0) * fine; c *= 1.0 - 0.10 * gLine(a, 0.035) * fine; rough = 0.92; }` },
  boards: { tint: 0xb98f63, inlay: 0x8a6a4a, paint: `{ float B = 0.44, row = floor(s / B), id = gH(vec2(row, 2.0)), f = fract(s / B) * B, g = gN(vec2(d * 1.1 + id * 30.0, s * 15.0)) * 0.6 + gN(vec2(d * 4.0, s * 40.0)) * 0.4; c *= mix(0.82, 1.14, id) * (0.86 + 0.24 * g * fine); c *= 1.0 - 0.6 * gLine(min(f, B - f), 0.022); if (e < 0.26) c *= 0.80; rough = 0.7; }` },
  light: { tint: 0xeaf2ff, inlay: 0xffffff, glow: 0.55, paint: `{ c *= 0.55 + 0.45 * smoothstep(0.0, 0.5, w - e); rough = 0.5; }` },
  stones: { tint: 0xb9bcb8, inlay: null },
};
const head = { value: -1e9 };                                    // how far along the way the line is: x + z, in metres

// the pieces of the way between two beats, without the leaps: there is nothing under a leap
function pieces(b0, b1) {
  const cut = [b0, ...P.map(q => q.beat).filter(b => b > b0 && b < b1), ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > b0 && b < b1), b1].sort((a, b) => a - b), L = [];
  for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], b = cut[i], m = (a + b) / 2; if (b - a < 1e-6 || HOPS.some(h => m > h.a && m < h.b)) continue; const p = posAt(a), A = posAt(m).dir === 'A', l = (paced(b) - paced(a)) * MPB; if (l < 1e-6) continue; L.push({ x: p.x, z: p.z, A, l, s: p.x + p.z }); }
  return L;
}

export function way(W, b0, b1, { kind = 'stone', half = 1.7, tint, glow, y = 0.02, inlay = true, name = 'the way' } = {}) {
  const K = KINDS[kind], B0 = Math.max(START - 0, b0), out = [], g0 = glow ?? K.glow ?? 0; if (!W.wayHead) { W.wayHead = true; W.each((b, dt, t, h) => { head.value = h.x + h.z; }); }
  const L = pieces(B0, b1); if (kind === 'stones') { out.push(stones(W, L, half, tint ?? K.tint, y)); return out; }
  // The left edge is the route itself moved by (half, -half), the right edge the route moved the other way: so it never
  // folds over itself, however close the corners are. Before the start it goes on straight, for the first picture
  const pos = [], loc = [], ix = []; if (B0 <= START) { const p = L[0]; L.unshift({ x: p.x - (p.A ? 26 : 0), z: p.z - (p.A ? 0 : 26), A: p.A, l: 26, s: p.s - 26 }); }
  for (const q of L) { const k = pos.length / 3, x1 = q.x + (q.A ? q.l : 0), z1 = q.z + (q.A ? 0 : q.l);
    for (const [x, z, s] of [[q.x, q.z, 0], [x1, z1, q.l]]) for (const e of [-1, 1]) { pos.push(x - e * half, 0, z + e * half); loc.push(q.A ? x - e * half : z + e * half, (q.A ? 1 : -1) * e * half); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setAttribute('aWay', new THREE.Float32BufferAttribute(loc, 2)); geo.setIndex(ix);
  const m = once(`way ${kind} ${half} ${tint} ${g0}`, () => {
    const t = groundMat(`{ float s = vWay.x + 500.0, d = vWay.y, w = ${half.toFixed(2)}, e = w - abs(d); ${K.ragged ? `if (e < ${K.ragged.toFixed(2)} * (0.6 * gN(p * 1.1) + 0.4 * gN(p * 3.7))) discard;` : ''} ${K.paint}
      ${K.ragged ? '' : 'c *= 1.0 - 0.45 * gLine(abs(e - 0.02), 0.05); c *= 1.0 + 0.10 * step(e, 0.24);'}
      float to = (vGp.x + vGp.z - wHead) / ${MPB.toFixed(3)}; c *= 1.0 + 0.16 * smoothstep(-0.1, 0.6, to) * (1.0 - smoothstep(1.6, 4.0, to)); }`, { colour: tint ?? K.tint, uniforms: { wHead: head }, name: `way ${kind} ${half}` }), was = t.onBeforeCompile;
    if (g0) { t.emissive = new THREE.Color(tint ?? K.tint); t.emissiveIntensity = g0; }
    t.polygonOffset = true; t.polygonOffsetFactor = t.polygonOffsetUnits = -2; t.side = THREE.DoubleSide;
    t.onBeforeCompile = function (sh, r) { was.call(this, sh, r); sh.vertexShader = 'attribute vec2 aWay; varying vec2 vWay;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWay = aWay;'); sh.fragmentShader = 'varying vec2 vWay; uniform float wHead;\n' + sh.fragmentShader; }; return t; });
  const o = mesh(geo, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o, 0, 0, { y }); out.push(o);
  if (inlay && K.inlay !== null) { const C = P.slice(1, -1).filter(q => q.beat >= B0 && q.beat < b1); if (C.length) out.push(discs(W, C, y + 0.008, K.inlay, half)); }
  return out;
}

// the round inlays: stone by day; each lights up in the last two beats before the line is there, and goes out behind it
function discs(W, C, y, colour, half) {
  const g = once('way inlay', () => new THREE.RingGeometry(0.0, 0.74, 32, 1).rotateX(-Math.PI / 2)), m = once('way inlay ' + colour, () => {
    const t = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7, emissive: 0xfff0d2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); t.defines = { LOOK_GROUND: '' };
    t.onBeforeCompile = (s) => { s.uniforms.wHead = head; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAt, vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = length(position.xz); vAt = instanceMatrix[3].x + instanceMatrix[3].z;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAt, vR; uniform float wHead;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float to = (vAt - wHead) / ${MPB.toFixed(3)}, on = smoothstep(2.4, 0.9, to) * smoothstep(-0.25, 0.0, to); totalEmissiveRadiance *= on * (0.30 + 0.75 * smoothstep(0.44, 0.60, vR)); diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.03, 0.0, abs(vR - 0.60)); }`); };
    t.customProgramCacheKey = () => 'way inlay'; return t; });
  const im = new THREE.InstancedMesh(g, m, C.length), M = new THREE.Matrix4(); C.forEach((q, i) => im.setMatrixAt(i, M.makeTranslation(q.x, 0, q.z))); im.name = 'corner stones'; im.receiveShadow = true; im.computeBoundingSphere(); return W.add(im, 0, 0, { y });
}

// flat stones across water, worn round, each a long step from the last, one always lying in the corner
function stones(W, L, half, tint, y) {
  const kinds = [1, 2, 3].map(k => once('way stone' + k, () => { const r = rng(k * 7), n = 14, R = Array.from({ length: n }, () => 0.86 + r() * 0.2), P0 = [0, 0, 0], I = [], ring = (f, h) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P0.push(Math.cos(a) * R[i] * f, h, Math.sin(a) * R[i] * f); } };
    ring(0.93, 0); ring(1, -0.07); ring(1.04, -0.9); for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(0, 1 + j, 1 + i); for (const q of [1, 1 + n]) I.push(q + i, q + j, q + n + i, q + j, q + n + j, q + n + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }));
  const at = [[], [], []], r = rng(5), put = (x, z, s) => at[Math.floor(r() * 3)].push([x, 0, z, r() * 6.28, s]);
  for (const q of L) { const n = Math.max(1, Math.round(q.l / 2.7)); for (let i = 0; i < n; i++) { const k = i / n * q.l, off = i ? (r() - 0.5) * 0.35 : 0; put(q.x + (q.A ? k : off), q.z + (q.A ? off : k), half * (i ? 0.74 + r() * 0.12 : 0.92)); } }
  const m = once('way stones ' + tint, () => { const t = groundMat(`{ float up = smoothstep(0.6, 0.95, (vec4(normalize(vNormal), 0.0) * viewMatrix).y), n = gN(p * 1.7) * 0.6 + gN(p * 6.0) * 0.4; c *= 0.80 + 0.30 * n; c = mix(c * vec3(0.42, 0.47, 0.44), c, up); c = mix(c, c * vec3(0.72, 0.9, 0.62), smoothstep(0.6, 0.75, gN(p * 0.9 + 4.0)) * up * 0.6); rough = 0.7;
      float to = (vGp.x + vGp.z - wHead) / ${MPB.toFixed(3)}; c *= 1.0 + 0.22 * smoothstep(-0.1, 0.6, to) * (1.0 - smoothstep(1.6, 4.0, to)) * up; }`, { colour: tint, uniforms: { wHead: head }, name: 'way stones' }), was = t.onBeforeCompile; t.onBeforeCompile = function (s, q) { was.call(this, s, q); s.fragmentShader = 'uniform float wHead;\n' + s.fragmentShader; }; return t; });
  const g = new THREE.Group(); kinds.forEach((geo, i) => { if (!at[i].length) return; const im = new THREE.InstancedMesh(geo, m, at[i].length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), k = new THREE.Vector3(); at[i].forEach(([x, , z, a, s], j) => im.setMatrixAt(j, M.compose(v.set(x, 0, z), Q.setFromAxisAngle(up, a), k.set(s, 1, s)))); im.receiveShadow = im.castShadow = true; im.computeBoundingSphere(); g.add(im); });
  g.name = 'flat stones'; return W.add(g, 0, 0, { y: y - 0.01 });
}
