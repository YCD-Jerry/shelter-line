// What every place here is laid out with: the middle of the way through it, ground bent to a height, things set out along
// the way, and the ring that a drop, a fall or a door sends over water and stone.
import * as THREE from 'three';
import { rng, tween, clamp, smooth, lerp, ease, held, once, mesh } from 'models/core.js';
import { P, START, TAIL, MPB, posAt, beatNear } from '../engine/path.js';
import { groundMat } from '../engine/ground.js';
import { stretch } from './stretch.js';
import { sow } from 'models/meadow.js';

// The places are measured in steps of 8.23 m (a beat of the first song). K: how many beats of this chapter's song one such
// step is; clock(b0, b1): t(u) the beat u steps into a place, every(list): a list of [step, ...] set out again each 20 steps
export const STEP = 8.226, K = STEP / MPB;
export const clock = (b0, b1, len = 20) => { const t = (u) => b0 + u * K, n = (b1 - b0) / K; return { t, n, every: (list, more = 1.5) => { const L = []; for (let k = 0; k < n + more; k += len) for (const [u, ...q] of list) if (u + k < n + more) L.push([t(u + k), ...q]); return L; } }; };

export const PI = Math.PI, TAU = PI * 2, S2 = Math.SQRT1_2;
export const wave = (x, z, k, s = 0) => 0.5 + 0.25 * Math.sin(x * k + s + Math.sin(z * k * 0.7 + s) * 1.7) + 0.25 * Math.sin(z * k * 1.23 - s * 2 + Math.sin(x * k * 0.6) * 1.9);
// where the way is at any beat, also before the start
const S0 = START - TAIL, at = (b) => { if (b >= S0) return posAt(b); const p = posAt(S0), d = (b - S0) * MPB * S2 * S2 * 1.2; return { x: p.x + d, z: p.z + d }; };
// The way without its corners, from beat b0 to b1 and a little further: ground, walls and rows follow this, never the corners.
// (w, more: in steps)
//   mid(b)      a point on it and its direction          bank(b, r)  r metres to its right, ry looking along the way
//   loc(x, z)   { b, r, d }: the beat it is beside, how far to the right (left: negative), how far away
export function midline(b0, b1, { w = 4, more = 14 } = {}) {
  const L = [], A = b0 - more * K, B = b1 + more * K, H = 0.5 * K;
  for (let b = A; b <= B; b += H) { let x = 0, z = 0; const n = w * 4; for (let i = -n; i <= n; i++) { const p = at(b + i / 4 * K); x += p.x; z += p.z; } L.push([x / (2 * n + 1), z / (2 * n + 1)]); }
  const mid = (b) => { const t = clamp((b - A) / H, 0, L.length - 1.001), i = Math.floor(t), k = t - i, p = L[i], q = L[i + 1], u = L[Math.max(0, i - 3)], v = L[Math.min(L.length - 1, i + 4)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return { x: lerp(p[0], q[0], k), z: lerp(p[1], q[1], k), dx: (v[0] - u[0]) / l, dz: (v[1] - u[1]) / l }; };
  const bank = (b, r) => { const m = mid(b); return { x: m.x - m.dz * r, z: m.z + m.dx * r, ry: Math.atan2(m.dx, m.dz) }; };
  // (asked a million times: from a point far off no nearer one can come for as many steps as it is farther than the nearest so far)
  const LX = Float64Array.from(L, p => p[0]), LZ = Float64Array.from(L, p => p[1]); let gap = 1e-6; for (let i = 1; i < L.length; i++) gap = Math.max(gap, Math.hypot(LX[i] - LX[i - 1], LZ[i] - LZ[i - 1])); gap = 1 / (gap * 1.0001);
  // (and one asks for places side by side: the nearest point of the last one is a good first guess, and sets the bound. A hair more than its distance, so that the same point is found as without.
  // Every other question is about a place that was asked for a moment ago, how high, what colour, does grass grow: the last thousand answers are kept)
  const n = 1024, KX = new Float64Array(n).fill(NaN), KZ = new Float64Array(n), KD = new Float64Array(n), KI = new Int32Array(n); let near = 0;
  const find = (x, z, e) => { const u = LX[near] - x, v = LZ[near] - z; let d = Math.min(1e9, (u * u + v * v) * 1.000001 + 1e-9), r = Math.sqrt(d), k = 0; for (let i = 0; i < LX.length;) { const a = LX[i] - x, b = LZ[i] - z, q = a * a + b * b; if (q < d) { d = q; r = Math.sqrt(q); k = i++; } else i += Math.max(1, (Math.sqrt(q) - r) * gap | 0); } KX[e] = x; KZ[e] = z; KD[e] = d; KI[e] = near = k; };
  const loc = (x, z) => { const e = ((x * 73.13 | 0) ^ (z * 3181.7 | 0)) & (n - 1); if (KX[e] !== x || KZ[e] !== z) find(x, z, e); const k = KI[e], d = Math.sqrt(KD[e]), m = mid(A + k * H), s = -(x - m.x) * m.dz + (z - m.z) * m.dx; return { b: A + k * H, r: Math.sign(s) * d, d }; };
  return { mid, bank, loc, off: (x, z) => loc(x, z).d, L, A, B };
}
// the corners between two beats: { beat, x, z, dir: where the line was going, ahead(f, s): f metres straight on, s to the side it turns to }
export const corners = (b0, b1) => P.slice(1, -1).map((q, i) => { const A = P[i].dir === 'A'; return { beat: q.beat, x: q.x, z: q.z, dir: P[i].dir, ry: A ? -PI / 2 : PI, ahead: (f, s = 0) => A ? { x: q.x + f, z: q.z + s } : { x: q.x + s, z: q.z + f } }; }).filter(q => q.beat >= b0 && q.beat < b1);

// ground: one sheet from (x0, z0), w wide and d deep, bent to h(x, z), coloured by tone(x, z, colour, y)
// where the ground is steep a pattern laid from above is drawn out into streaks. This one is laid from the side instead:
// beds of rock, broken across, one over the other, moss on the ledges between them
export const CRAG = `{ vec3 gn = normalize(cross(dFdx(vGp), dFdy(vGp))); float steep = smoothstep(0.80, 0.52, abs(gn.y));
    if (steep > 0.01) { vec2 al = normalize(vec2(-gn.z, gn.x) + 1e-4); float u = dot(vGp.xz, abs(al.x) > abs(al.y) ? vec2(1.0, 0.35) : vec2(0.35, 1.0)), y = vGp.y + 2.4 * gN(p * 0.09) + 0.8 * gN(p * 0.31), bed = floor(y * 0.42), in1 = fract(y * 0.42), k = gH(vec2(bed, 7.0)), blk = gH(vec2(floor(u * (0.16 + 0.12 * k) + k * 9.0), bed));
      float joint = smoothstep(0.0, 0.10, in1) * smoothstep(1.0, 0.80, in1), grain = gN(vec2(u * 0.9, vGp.y * 2.6)) * 0.6 + gN(vec2(u * 2.7, vGp.y * 5.0)) * 0.4;
      vec3 rock = mix(vec3(0.150, 0.155, 0.165), vec3(0.30, 0.285, 0.265), blk * 0.6 + k * 0.4) * (0.55 + 0.75 * grain) * (1.0 - 0.45 * (1.0 - joint) * smoothstep(0.35, 0.6, gN(vec2(u * 0.22, bed * 3.1)))); rock = mix(rock, c * 0.85, smoothstep(0.70, 0.95, in1) * smoothstep(0.35, 0.6, gN(vec2(u * 0.3, bed))));
      c = mix(c, rock, steep); } }`;
export function sheet(W, { x0, z0, w, d, step = 2, h = () => 0, tone, paint, mat, name = 'ground', shadow = false, hole = null }) {
  const nx = Math.round(w / step), nz = Math.round(d / step), G = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = G.attributes.position, C = tone && new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); if (tone) (tone(x, z, c, y) || c).toArray(C, i * 3); }
  if (tone) G.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (hole) { const I = G.index.array, K = []; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], e = I[i + 2]; if (!hole((p.getX(a) + p.getX(b) + p.getX(e)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(e)) / 3)) K.push(a, b, e); } G.setIndex(K); }
  G.computeVertexNormals(); const o = mesh(G, mat || groundMat(paint), 0, 0, 0, shadow); o.receiveShadow = true; o.name = name; W.add(o); return o;
}
// blades: a patch of lawn set out again and again where keep(x, z) says so (0: none, 1..: which kind), in the ground's own colour
// The same ground in tiles, only where keep(x, z) says so: for a fine sheet along a long lane. What is out of the picture is not
// drawn. The tiles share their corners and their normals, so no seam shows
export function* tiles(W, { x0, z0, w, d, step = 1.15, n = 32, h, tone, mat, name = 'ground', keep = () => true }) {
  const T = n * step, idx = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const c = new THREE.Color(), all = []; let made = 0;
  for (let I = 0; I * T < w; I++) for (let J = 0; J * T < d; J++) { const X = x0 + I * T, Z = z0 + J * T; if (!keep(X + T / 2, Z + T / 2, T * 0.71)) continue;
    const m = n + 3, Y = new Float32Array(m * m); for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) Y[i * m + j] = h(X + (i - 1) * step, Z + (j - 1) * step);
    const V = [], N = [], C = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const k = (i + 1) * m + j + 1, x = X + i * step, z = Z + j * step, nx = Y[k - m] - Y[k + m], nz = Y[k - 1] - Y[k + 1], l = Math.hypot(nx, 2 * step, nz); V.push(x - X, Y[k], z - Z); N.push(nx / l, 2 * step / l, nz / l); (tone(x, z, c, Y[k]) || c).toArray(C, C.length); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx); const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o, X, Z); all.push(o); if (++made % 4 === 0) yield; }
  return all;
}
// The grass on it: grass(W, { x0, z0, w, d, keep, tone, h, kinds, season, ... }) is a meadow of models/meadow.js, where keep(x, z) says which of `kinds` grows (1, 2, ..; 0: none), in the colours
// of the ground (tone, the same as the sheet's). With meshes of makeLawn in the second place, grass(W, src, { ... }), it is the short lawn that lay here before
export function grass(W, src, o) { return o ? lawn(W, src, o) : sow(W, src); }
function lawn(W, src, { x0, z0, w, d, S = 3.5, keep, tone, h = () => 0, kinds = [[1.5, 1.6]], bright = 2.6, reach = 40, seed = 5, name = 'lawn' }) {
  const r = rng(seed), at = kinds.map(() => []), c = new THREE.Color(), m = new THREE.Matrix4(), t = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), k = new THREE.Vector3();
  for (let x = x0; x < x0 + w; x += S) for (let z = z0; z < z0 + d; z += S) { const n = keep(x, z); if (n) at[Math.min(kinds.length, n) - 1].push([x + (r() - 0.5) * S * 0.3, z + (r() - 0.5) * S * 0.3]); }
  kinds.forEach(([wide, tall], i) => { if (!at[i].length) return; const s = src[i % src.length], im = new THREE.InstancedMesh(s.geometry, s.material, at[i].length); at[i].forEach(([x, z], j) => { im.setMatrixAt(j, m.compose(t.set(x, h(x, z), z), q.setFromAxisAngle(up, Math.floor(r() * 4) * PI / 2), k.set(wide, tall * (0.8 + r() * 0.4), wide))); tone(x, z, c, h(x, z)); im.setColorAt(j, c.multiplyScalar(bright)); }); im.name = name; im.userData.reach = reach; im.receiveShadow = true; im.computeBoundingSphere(); W.add(im); });
}
// a ring that runs outward over the ground from (x, z): ring.go(). On a corner of the way there is no ring: the stretch ahead lights up (no round marks on the way)
const RING_F = `varying vec2 vU; uniform vec3 col; uniform vec2 k;
  #include <clipping_planes_pars_fragment>
  void main() {
  #include <clipping_planes_fragment>
  float d = length(vU) , w = 0.05 + 0.05 * k.x, a = exp(-pow(abs(d - k.x) / w, 2.0)) + 0.5 * exp(-pow(abs(d - k.x * 0.62) / w, 2.0)); gl_FragColor = vec4(col * a * k.y, a * k.y); }`;
export function ring(W, x, z, { y = 0.05, R = 6, colour = 0xffffff, power = 0.9, secs = 1.3, name = 'ring' } = {}) {
  const c = P.slice(1, -1).find(q => Math.abs(q.x - x) + Math.abs(q.z - z) < 0.01); if (c) return stretch();      // (a corner of the way: nothing, see there)
  const u = held({ k: new THREE.Vector2(0, 0) }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(colour) }, k: { value: u.k } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: RING_F });
  const o = new THREE.Mesh(once('ringplane', () => new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2)), m); o.scale.setScalar(R); o.renderOrder = 4; o.name = name; o.visible = false; const st = held({ o }); W.add(o, x, z, { y });
  o.go = () => { o.visible = true; tween(secs, (t) => { u.k.set(0.08 + 0.84 * ease.out(t), power * (1 - t) * (1 - t)); if (t >= 1) o.visible = false; }); }; o.st = st; return o;
}
export const rings = (W, b0, b1, o) => corners(b0, b1).forEach(q => { const a = ring(W, q.x, q.z, o); W.onTap(q.beat, () => a.go()); });
// many things of the same kind along both sides of the way: fn(i, r) gives [beat, right, seed...]
export const spread = (n, seed, fn) => { const r = rng(seed), L = []; for (let i = 0; i < n; i++) { const q = fn(i, r); if (q) L.push(q); } return L; };
export { rng, clamp, smooth, lerp, beatNear, posAt };

// A place that keeps a clock of its own: it was laid out once, in steps from `base` on, and stands on any stretch of any song.
//   const { W, midline, corners, posAt, B0, B1, t, raw } = own(world, b0, b1, base)
// Inside, every beat is a step of that clock (B0 is `base`), what the world answers is too; t(u) is the real beat, raw the real world.
// A midline that gives way: where a long straight stretch takes the line far from the middle, everything `from` metres out and
// further is moved outwards there, so that a wall or a rail beside the lane keeps `room` metres from the way whatever the chart is
export function yielding(L, posAt, B0, B1, { from = 7, room = 2.6, step = 0.25 } = {}) {
  const n = Math.ceil((B1 - B0 + 8) / step), a = B0 - 4, out = [new Float32Array(n + 1), new Float32Array(n + 1)];
  for (let i = 0; i <= n * 3; i++) { const p = posAt(a + i * step / 3), q = L.loc(p.x, p.z), s = q.r > 0 ? 1 : 0, k = Math.round((q.b - a) / step), need = Math.abs(q.r) + room - from; if (need > 0) for (let j = Math.max(0, k - 3); j <= Math.min(n, k + 3); j++) out[s][j] = Math.max(out[s][j], need); }
  const soft = out.map(o => o.map((_, i) => { let v = 0, w = 0; for (let j = -5; j <= 5; j++) { const c = 6 - Math.abs(j); v += c * Math.max(...[-2, -1, 0, 1, 2].map(e => o[clamp(i + j + e, 0, n)])); w += c; } return v / w; }));
  const by = (b, r) => { const o = soft[r > 0 ? 1 : 0], t = clamp((b - a) / step, 0, n - 0.001), i = Math.floor(t); return lerp(o[i], o[i + 1], t - i); };
  const bank = (b, r) => L.bank(b, r + Math.sign(r) * by(b, r) * smooth(Math.abs(r) / from));
  // (back from where a thing stands to where it would have stood: a few steps are near enough)
  const loc = (x, z) => { const q = L.loc(x, z), e = by(q.b, q.r); if (e < 0.01) return q; let r = Math.abs(q.r) - e; for (let i = 0; i < 4; i++) r = Math.abs(q.r) - e * smooth(Math.max(0, r) / from); return { ...q, r: Math.sign(q.r) * Math.max(0, r) }; };
  return { ...L, bank, loc, by };
}
export function own(raw, b0, b1, base) {
  const t = (u) => b0 + (u - base) * K, u = (b) => base + (b - b0) / K, B0 = base, B1 = u(b1), over = {
    raw, at: (b, f) => raw.at(t(b), () => f(b)), each: (f) => raw.each((b, ...q) => f(u(b), ...q)), onTap: (b, f) => raw.onTap(t(b), f.isObject3D ? f : () => f(b)), side: (b, f, r) => raw.side(t(b), f, r), group: (list, b, ...q) => raw.group(list, t(b), ...q) };
  const W = new Proxy(raw, { get: (o, k) => k in over ? over[k] : typeof o[k] === 'function' ? o[k].bind(o) : o[k], set: (o, k, v) => { o[k] = v; return true; } });
  const mid = (x, y, o) => { const L = midline(t(x), t(y), o); return { ...L, mid: (b) => L.mid(t(b)), bank: (b, r) => L.bank(t(b), r), loc: (x, z) => { const q = L.loc(x, z); return { ...q, b: u(q.b) }; } }; };
  const every = (list, len, more = 1.5) => { const L = []; for (let k = 0; k < B1 - B0 + more; k += len) for (const [b, ...q] of list) if (b + k < B1 + more) L.push([b + k, ...q]); return L; };
  return { W, t, u, B0, B1, every, midline: mid, corners: (x, y) => corners(t(x), t(y)).map(q => ({ ...q, beat: u(q.beat) })), posAt: (b) => posAt(t(b)) };
}
