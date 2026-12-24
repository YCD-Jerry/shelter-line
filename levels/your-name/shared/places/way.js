// The way (PLAN.md, the players' first rule: it can be told from its surroundings at a glance). Two things, one on the other:
//   the road   smooth, with bends a cart could take, of what the place is made of: flagstones, trodden earth, worn rock,
//              boards (engine/road.js says where it runs). In a street the street itself is the road, there is none
//   the track  a narrow inlay in it exactly under the route, corner for corner, a little brighter than the road, brightest
//              in the next few beats; with a mark in every corner, which lights up two beats before the line gets there
// It lies flat: nothing on it can be touched. Every place in this folder lays its own; call it yourself only where you
// build the ground yourself.
//
//   way(W, b0, b1, { kind: 'stone' })
//   kind   stone    flagstones in a village lane, a temple path   asphalt  a painted stripe on a country road
//          city     the yellow line of studs on a pavement        earth    trodden ground through grass, ragged at the edge
//          boards   a landing stage, a bridge                     rock     worn ledge on bare rock
//          stones   flat stones in water: the only way over it    light    where there is no ground at all
//   half   half the track's width in metres (its kind's own)      tint     the road's colour, if the kind's own will not do
//   glow   0..1: how much light of its own it has: nothing by day, 0.2 in a night without lamps
//   y      its height over the ground, 0.02                       inlay    false: no marks in the corners
import * as THREE from 'three';
import { rng, once, mesh } from 'models/core.js';
import { P, HOPS, MPB, START, posAt, paced } from '../engine/path.js';
import { sections, toXZ } from '../engine/road.js';
import { groundMat } from '../engine/ground.js';

// road: the paint of the road (s metres along, d across, m metres from its middle, e metres to its edge); tint, ragged: how far
// its edge is eaten into. track: the paint of the inlay (d from its middle, w half its width), line: its colour
const EDGE = 'c *= 1.0 - 0.30 * gLine(abs(e - 0.03), 0.06); c *= 1.0 + 0.07 * step(e, 0.30);';
const KINDS = {
  stone: { tint: 0xb9b3a6, line: 0xe6e0d2, half: 0.78, mark: 0x9a968c,
    road: `{ float R = 1.05, row = floor(s / R), W = 1.15 + 0.7 * gH(vec2(row, 3.0)), o = gH(vec2(row, 8.0)) * W, id = gH(vec2(row, floor((d + o) / W))); vec2 f = vec2(fract(s / R) * R, mod(d + o, W)), q = min(f, vec2(R, W) - f); float j = min(q.x, q.y) + 0.05 * (gN(p * 3.0) - 0.5);
      c *= mix(vec3(0.80, 0.83, 0.88), vec3(1.10, 1.06, 0.98), id) * (0.86 + 0.18 * gN(p * 1.7) + 0.08 * gN(p * 11.0) * fine); float joint = gLine(j, 0.06); c = mix(c, c * vec3(0.44, 0.52, 0.40), joint * (0.45 + 0.55 * fine)); rough = 0.8; } ` + EDGE,
    track: `{ float R = 0.92, f = fract(s / R) * R, id = gH(vec2(floor(s / R), 4.0)); c *= (0.92 + 0.12 * id) * (0.94 + 0.08 * gN(p * 9.0) * fine); c *= 1.0 - 0.34 * gLine(min(f, R - f), 0.04) * (0.4 + 0.6 * fine); rough = 0.7; } c *= 1.0 - 0.4 * gLine(abs(e - 0.02), 0.04);` },
  asphalt: { line: 0xf0efe9, half: 0.62, mark: 0xb7bcc4, track: `{ float worn = gN(p * 2.2) * 0.6 + gN(p * 9.0) * 0.4; c *= 0.94 + 0.08 * gN(p * 1.3); c *= 0.80 + 0.20 * smoothstep(0.12, 0.34, worn); rough = 0.8; }` },
  city: { line: 0xe0ac1e, half: 0.52, mark: 0xe8b524, square: true,
    track: `{ float B = 0.52, f = fract(s / B) * B; vec2 k = vec2(fract(s / B * 2.0) - 0.5, d * 7.2); float bar = smoothstep(0.34, 0.24, abs(fract(k.y) - 0.5)) * smoothstep(0.46, 0.38, abs(f / B - 0.5)); c *= 0.90 + 0.10 * gN(p * 1.2); c *= mix(1.0, 0.86 + 0.30 * bar, fine); c *= 1.0 - 0.35 * gLine(min(f, B - f), 0.02) * fine; rough = 0.6; }` },
  earth: { tint: 0xa98c62, line: 0xdcc296, half: 0.72, mark: 0xb7ae9e, ragged: 1.0, soft: 0.34,
    road: `{ c *= 0.80 + 0.20 * gN(p * 0.7) + 0.13 * gN(p * 4.0) + 0.06 * gN(p * 19.0) * fine; float rut = exp(-pow((abs(m) - 1.05) / 0.30, 2.0)); c *= 1.0 - 0.10 * rut; float peb = step(0.80, gH(floor(p * 3.3))) * (1.0 - smoothstep(0.10, 0.16, length(fract(p * 3.3) - 0.5))); c = mix(c, vec3(0.60, 0.56, 0.50), peb * fine * 0.8); c = mix(c * vec3(0.72, 0.80, 0.60), c, smoothstep(0.0, 1.5, e + 0.8 * gN(p * 1.6))); rough = 0.95; }`,
    track: `{ c *= 0.90 + 0.10 * gN(p * 1.1) + 0.08 * gN(p * 6.0); rough = 0.95; }` },
  rock: { tint: 0xa3937f, line: 0xe2d3bd, half: 0.72, mark: 0xb0a08c, ragged: 0.9, soft: 0.30,
    road: `{ float n = gN(p * 0.7) * 0.6 + gN(p * 2.3) * 0.4, a = abs(gN(p * 0.8 + 9.0) - 0.5) * 2.0; c *= 0.76 + 0.34 * n + 0.08 * gN(p * 13.0) * fine; c *= 1.0 - 0.20 * gLine(a, 0.05) * fine; rough = 0.92; }`,
    track: `{ c *= 0.88 + 0.14 * gN(p * 0.9) + 0.07 * gN(p * 7.0); rough = 0.85; }` },
  boards: { tint: 0x9c754e, line: 0xd9ae78, half: 0.78, mark: 0x8a6a4a,
    road: `{ float B = 0.46, row = floor(s / B), id = gH(vec2(row, 2.0)), f = fract(s / B) * B, g = gN(vec2(d * 1.1 + id * 30.0, s * 15.0)) * 0.6 + gN(vec2(d * 4.0, s * 40.0)) * 0.4; c *= mix(0.82, 1.14, id) * (0.86 + 0.24 * g * fine); c *= 1.0 - 0.6 * gLine(min(f, B - f), 0.022); if (e < 0.26) c *= 0.74; rough = 0.62; }`,
    track: `{ float g = gN(vec2(d * 14.0, s * 1.1)) * 0.6 + gN(vec2(d * 38.0, s * 2.6)) * 0.4; c *= 0.90 + 0.18 * g * fine; c *= 1.0 - 0.42 * gLine(abs(e - 0.09), 0.03); rough = 0.5; }` },
  light: { line: 0xeaf2ff, half: 1.15, mark: 0xffffff, glow: 0.55, track: `{ c *= 0.55 + 0.45 * smoothstep(0.0, 0.5, w - e); rough = 0.5; }` },
  stones: { tint: 0xb9bcb8 },
};
const head = { value: -1e9 };                                    // how far along the way the line is: x + z, in metres

// the pieces of the way between two beats, without the leaps: there is nothing under a leap
function pieces(b0, b1) {
  const cut = [b0, ...P.map(q => q.beat).filter(b => b > b0 && b < b1), ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > b0 && b < b1), b1].sort((a, b) => a - b), L = [];
  for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], b = cut[i], m = (a + b) / 2; if (b - a < 1e-6 || HOPS.some(h => m > h.a && m < h.b)) continue; const p = posAt(a), A = posAt(m).dir === 'A', l = (paced(b) - paced(a)) * MPB; if (l < 1e-6) continue; L.push({ x: p.x, z: p.z, A, l, s: p.x + p.z }); }
  return L;
}
// a ground material that knows where it is on the way. attr: the attribute that says so; lift: over what it lies
function wayMat(paint, colour, glow, name, lift) {
  const t = groundMat(paint, { colour, uniforms: { wHead: head }, name }), was = t.onBeforeCompile; if (glow) { t.emissive = new THREE.Color(colour); t.emissiveIntensity = glow; }
  t.polygonOffset = true; t.polygonOffsetFactor = t.polygonOffsetUnits = -lift; t.side = THREE.DoubleSide;
  t.onBeforeCompile = function (sh, r) { was.call(this, sh, r); sh.vertexShader = 'attribute vec4 aWay; varying vec4 vWay;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWay = aWay;'); sh.fragmentShader = 'varying vec4 vWay; uniform float wHead;\n' + sh.fragmentShader; }; return t;
}
const flat = (pos, loc, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(loc, 4)); g.setIndex(ix); return g; };
const TOLD = `float to = (vGp.x + vGp.z - wHead) / ${MPB.toFixed(3)};`;            // (beats until the line is there)

export function way(W, b0, b1, { kind = 'stone', half, tint, line, glow, y = 0.02, inlay = true, name = 'the way' } = {}) {
  const K = KINDS[kind], B0 = Math.max(START - 0, b0), out = [], g0 = glow ?? K.glow ?? 0; half ??= K.half; if (!W.wayHead) { W.wayHead = true; W.each((b, dt, t, h) => { head.value = h.x + h.z; }); }
  const L = pieces(B0, b1), put = (g, m, h, n) => { const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = n; W.add(o, 0, 0, { y: h }); out.push(o); return o; }; if (kind === 'stones') { out.push(stones(W, L, 1.7, tint ?? K.tint, y)); return out; }
  // the road, piece by piece between the leaps
  if (K.road) { const cuts = [B0 <= START ? START - 24 : B0, ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > B0 && b < b1), b1], pos = [], loc = [], ix = [];
    for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], md = (a + b) / 2; if (b - a < 1e-3 || HOPS.some(h => md > h.a && md < h.b)) continue; const S = sections(a, b), k0 = pos.length / 3;
      S.forEach(({ u, lo, hi }, n) => { const c = (lo + hi) / 2, h = (hi - lo) / 2, in1 = Math.min(1.2, h * 0.6); for (const v of [lo, lo + in1, c, hi - in1, hi]) { const [x, z] = toXZ(u, v); pos.push(x, 0, z); loc.push(u + 500, v + 500, h - Math.abs(v - c), v - c); } if (n) for (let q = 0; q < 4; q++) { const A = k0 + (n - 1) * 5 + q, B = A + 5; ix.push(A, A + 1, B, B, A + 1, B + 1); } }); }
    if (ix.length) put(flat(pos, loc, ix), once(`road ${kind} ${tint} ${g0}`, () => wayMat(`{ float s = vWay.x, d = vWay.y, e = vWay.z, m = vWay.w; ${K.ragged ? `if (e < ${K.ragged.toFixed(2)} * (0.65 * gN(p * 0.9) + 0.35 * gN(p * 3.7))) discard;` : ''} ${K.road} }`, tint ?? K.tint, g0 * 0.6, `road ${kind}`, 2)), y, name + ' road'); }
  // The track. Its left edge is the route itself moved by (half, -half), its right edge the route moved the other way: so it
  // never folds over itself, however close the corners are. Before the start it goes on straight, for the first picture
  const pos = [], loc = [], ix = []; if (B0 <= START && L.length) { const p = L[0]; L.unshift({ x: p.x - (p.A ? 26 : 0), z: p.z - (p.A ? 0 : 26), A: p.A, l: 26, s: p.s - 26 }); }
  for (const q of L) { const k = pos.length / 3, x1 = q.x + (q.A ? q.l : 0), z1 = q.z + (q.A ? 0 : q.l);
    for (const [x, z] of [[q.x, q.z], [x1, z1]]) for (const e of [-1, 1]) { pos.push(x - e * half, 0, z + e * half); loc.push((q.A ? x - e * half : z + e * half) + 500, (q.A ? 1 : -1) * e * half, 0, 0); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const col = line ?? (K.road ? K.line : tint ?? K.line);
  put(flat(pos, loc, ix), once(`track ${kind} ${half} ${col} ${g0}`, () => wayMat(`{ float s = vWay.x, d = vWay.y, w = ${half.toFixed(2)}, e = w - abs(d); ${K.soft ? `if (e < ${K.soft} * (0.5 * gN(p * 2.0) + 0.5 * gN(p * 6.0))) discard;` : ''} ${K.track}
      ${TOLD} c *= 1.0 + 0.26 * smoothstep(-0.1, 0.5, to) * (1.0 - smoothstep(2.5, 6.0, to)); }`, col, g0, `track ${kind} ${half}`, 4)), y + 0.006, name);
  if (inlay && K.mark) { const C = P.slice(1, -1).filter(q => q.beat >= B0 && q.beat < b1); if (C.length) out.push(marks(W, C, y + 0.014, K.mark, K.square)); }
  return out;
}

// the marks in the corners: round stones; on a pavement the square plates of round studs that say: here it turns. Each lights
// up in the last two beats before the line is there, and goes out behind it
function marks(W, C, y, colour, square) {
  const g = once('way mark' + !!square, () => (square ? new THREE.PlaneGeometry(1.62, 1.62) : new THREE.CircleGeometry(0.62, 32)).rotateX(-Math.PI / 2)), m = once('way mark ' + colour, () => {
    const t = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7, emissive: 0xfff0d2, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); t.defines = { LOOK_GROUND: '' };
    t.onBeforeCompile = (s) => { s.uniforms.wHead = head; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAt; varying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = position.xz; vAt = instanceMatrix[3].x + instanceMatrix[3].z;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAt; varying vec2 vM; uniform float wHead;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float to = (vAt - wHead) / ${MPB.toFixed(3)}, on = smoothstep(2.4, 0.9, to) * smoothstep(-0.25, 0.0, to); ${square ? `vec2 k = fract((vM + 0.81) / 0.27) - 0.5; float stud = smoothstep(0.36, 0.28, length(k)), rim = step(0.76, max(abs(vM.x), abs(vM.y))); diffuseColor.rgb *= 0.84 + 0.28 * stud - 0.4 * rim; totalEmissiveRadiance *= on * (0.35 + 0.5 * stud);`
          : `float r = length(vM); totalEmissiveRadiance *= on * (0.30 + 0.75 * smoothstep(0.36, 0.50, r)); diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.03, 0.0, abs(r - 0.48));`} }`); };
    t.customProgramCacheKey = () => 'way mark' + !!square; return t; });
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
