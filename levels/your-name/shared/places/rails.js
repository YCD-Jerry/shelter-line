// Tracks and a motorway that run away from us side by side, the way the Chuo line and the Shuto expressway do west of
// Shinanomachi, and everything that moves on them: commuter trains with a yellow or an orange band, cars with their lamps lit.
// All of it at the size of our streets (a train 1.8 times life size), and made to be seen from sixty metres on.
//
//   const L = corridor(F, { u, from, bend })       the line it all follows. L.at(c, d) => { x, z, ry }: c metres away from us, d metres
//                                                  to the left of its middle. F: the place's own frame (at(u, s), RY); it bends to the left from `from` on
//   bed(W, L, { c0, c1, time })                    ballast, sleepers and rails on the right (TRACKS), tar and its walls on the left (LANES)
//   gantries(W, L, { c0, c1, time })               the posts and beams over the tracks, and the wires
//   trains(W, L, [{ track, dir, band, cars, from, v }], { B0, time, glow })      traffic(W, L, { B0, c0, c1, time, glow })
//   const glow = new Glows(W, n)                   lights far off, soft and always facing us: glow.next() => set(x, y, z, size, colour, power)
//   RAIL, road(c)                                  how high the rails lie, and the road, which climbs to a viaduct further out
//
// time: { night: 0..1 how dark it is, snow: 0..1 }
import * as THREE from 'three';
import { Kit, craft, mesh, once, canvasTex, rng, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { rowCar, rowMat } from 'models/railcar.js';
import { groundMat } from '../engine/ground.js';
import { withSky } from '../engine/skies.js';
import { K, PI } from './land.js';
import { wires } from './city.js';

const { max, min, abs, cos, sin } = Math, BIG = 1.8, box = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), ease = (t) => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };
export const RAIL = -14, HALF = 31, TRACKS = [-25.6, -18.8, -11.4, -4.6], LANES = [4.6, 10.6, 21.4, 27.4], MEDIAN = 16;       // (two lanes come toward us, right of the median; two run away)
export const road = (c) => RAIL + 1.6 + 7.4 * ease((c - 150) / 190);

export function corridor(F, { u = 0, from = 100, bend = 1400 } = {}) {
  return { at: (c, d = 0) => { const k = max(0, c - from), t = k / bend, q = F.at(u + k * k / (2 * bend) + d * cos(t), c - d * sin(t)); return { x: q.x, z: q.z, ry: F.RY - PI / 2 + t }; } };
}

// ---------------------------------------------------------------- the ground: a band of strips that follows the line
// strips: [[d0, y0, d1, y1, part], ...], y a number or a function of c. aAt: metres along, and across (on a wall: up from its foot)
export function band(L, strips, c0, c1, step = 9) {
  const P = [], A = [], K_ = [], I = [], n = Math.ceil((c1 - c0) / step), Y = (y, c) => typeof y === 'function' ? y(c) : y;
  for (const [d0, y0, d1, y1, part] of strips) for (let i = 0; i <= n; i++) { const c = c0 + (c1 - c0) * i / n, k = P.length / 3, wall = abs(d1 - d0) < 0.8; for (const [d, y, w] of [[d0, y0, 0], [d1, y1, 1]]) { const q = L.at(c, d); P.push(q.x, Y(y, c), q.z); A.push(c, wall ? w * (Y(y1, c) - Y(y0, c)) : d); K_.push(part); } if (i < n) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 2)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(K_, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// a pulse train and a single line, both averaged over the dot of the picture they fall on: so far off nothing may flicker
const LINES = /* glsl */`
  float rP(float x, float lo, float hi, float w) { w = max(w, 1e-4); float a = x - 0.5 * w, b = x + 0.5 * w, k = hi - lo; return clamp((floor(b) * k + clamp(fract(b) - lo, 0.0, k) - floor(a) * k - clamp(fract(a) - lo, 0.0, k)) / w, 0.0, 1.0); }
  float rL(float d, float w, float f) { f = max(f, 1e-4); return clamp((0.5 * w - abs(d)) / f + 0.5, 0.0, 1.0) * min(1.0, w / f); }`;
// the paint knows: q metres along and across, part, f how much of q a dot holds. gShine: how much of the sky it throws back
function bandMat(paint, name, uniforms) {
  const m = groundMat(`{ vec2 q = vAt, f = fwidth(vAt); float part = floor(vPart + 0.5); ${paint} }`, { colour: 0xffffff, name, uniforms }), was = m.onBeforeCompile, key = m.customProgramCacheKey; m.side = THREE.DoubleSide;
  withSky(m, '{ vec3 v = normalize(vSkW - cameraPosition); vec3 r = reflect(v, vec3(0.0, 1.0, 0.0)); outgoingLight = mix(outgoingLight, skyCol(normalize(vec3(r.x, max(r.y, 0.02), r.z)), 0.0), gShine); }', name); const sky = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); sky.call(this, s, r); s.vertexShader = 'attribute vec2 aAt; attribute float aPart; varying vec2 vAt; varying float vPart;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = aAt; vPart = aPart;'); s.fragmentShader = 'varying vec2 vAt; varying float vPart; uniform float uSnow; uniform float uTracks[4]; uniform vec3 uWall, uBed, uTie, uIvy, uTar, uPanel; float gShine = 0.0;\n' + LINES + '\n' + s.fragmentShader; };
  m.customProgramCacheKey = () => key.call(m) + ' band'; return m;
}
const CONCRETE = `c = uWall * (0.86 + 0.22 * gN(q * vec2(0.35, 1.3))) * (1.0 - 0.30 * smoothstep(0.42, 0.78, gN(vec2(q.x * 0.9, q.y * 0.16 + 7.0)))); c *= 1.0 - 0.45 * rP(q.x / 5.4, 0.0, 0.022, f.x / 5.4); c *= 0.70 + 0.30 * smoothstep(0.0, 2.6, q.y);`;
const TRACKBED = `
  if (part < 0.5) { float a = 99.0; for (int i = 0; i < 4; i++) a = min(a, abs(q.y - uTracks[i])); float grit = mix(0.5, gN(q * 4.0) * 0.6 + gN(q * 9.0) * 0.4, 1.0 - smoothstep(0.15, 0.5, f.x));
    c = uBed * (0.78 + 0.40 * grit) * (0.82 + 0.34 * gN(q * vec2(0.05, 0.31))); c = mix(c, c * vec3(0.70, 0.58, 0.50), 0.6 * smoothstep(2.3, 0.4, a)); float tie = rP(q.x / 1.16, 0.26, 0.76, f.x / 1.16) * smoothstep(1.98, 1.86, a); c = mix(c, uTie, 0.75 * tie);
    float sn = uSnow * smoothstep(0.20, 0.44, gN(q * vec2(0.22, 0.5)) * 0.5 + gN(q * vec2(0.9, 1.7)) * 0.3 + 0.12 + 0.2 * smoothstep(1.6, 2.6, a)) * (1.0 - 0.55 * tie); c = mix(c, vec3(0.80, 0.84, 0.92), sn);
    float web = rL(a - 0.96, 0.42, f.y), rail = rL(a - 0.96, 0.17, f.y); c = mix(c, vec3(0.16, 0.12, 0.11), 0.75 * web); c = mix(c, vec3(0.62), rail); gShine = 0.85 * rail; }
  else { ${CONCRETE} float ivy = smoothstep(0.50, 0.62, gN(vec2(q.x * 0.10, 3.0)) * 0.7 + gN(vec2(q.x * 0.9, q.y * 0.9)) * 0.42 - 0.030 * (6.0 - q.y)); c = mix(c, mix(uIvy, vec3(0.70, 0.74, 0.82), uSnow * 0.5) * (0.55 + 0.7 * gN(q * 3.2)), ivy); }`;
const TARMAC = `
  if (part < 0.5) { float e = abs(q.y - ${MEDIAN.toFixed(1)}), k = e < 8.4 ? e - 5.4 : e - 11.4; c = uTar * (0.90 + 0.18 * gN(q * vec2(0.05, 0.7))); c *= 1.0 - 0.10 * exp(-pow((abs(k) - 1.45) / 0.5, 2.0)); c *= 1.0 - 0.16 * exp(-k * k / 0.5); rough = 0.86; c *= 1.0 - 0.5 * rP(q.x / 40.0, 0.0, 0.014, f.x / 40.0);
    float sn = uSnow * (smoothstep(11.9, 13.4, e) + smoothstep(2.6, 1.6, e) + 0.40 * exp(-k * k / 0.35) * smoothstep(0.35, 0.6, gN(q * vec2(0.12, 0.9)))); c = mix(c, vec3(0.80, 0.84, 0.92), clamp(sn, 0.0, 1.0) * 0.9); c = mix(c, vec3(0.86, 0.86, 0.82), max(max(rL(e - 2.4, 0.3, f.y), rL(e - 14.0, 0.3, f.y)), rL(e - 8.4, 0.26, f.y) * rP(q.x / 36.0, 0.0, 0.4, f.x / 36.0)) * 0.85 * (1.0 - clamp(sn, 0.0, 1.0))); gShine = 0.10 + 0.16 * uSnow * (1.0 - clamp(sn, 0.0, 1.0)); }
  else if (part < 1.5) { ${CONCRETE} }
  else { float post = rP(q.x / 3.6, 0.0, 0.07, f.x / 3.6), slat = rP(q.y / 0.42, 0.0, 0.2, f.y / 0.42); c = mix(uPanel, uPanel * 1.22, smoothstep(1.4, 1.5, q.y)) * (0.92 + 0.12 * gN(q * vec2(0.28, 0.6))); c *= 1.0 - 0.20 * slat * step(q.y, 1.9); c *= 1.0 - 0.5 * post; }`;
const v3 = (c) => { const q = new THREE.Color(c); return { value: new THREE.Vector3(q.r, q.g, q.b) }; };

export function bed(W, L, { c0 = 66, c1 = 470, time: { night = 0, snow = 0 } = {}, ground = -8 } = {}) {
  const u = { uSnow: { value: snow }, uWall: v3(snow ? 0xb4b8c0 : night ? 0xa49aa4 : 0xc4beb2) }, A = -HALF, Z = HALF;
  const rails = mesh(band(L, [[A, RAIL, 0.9, RAIL, 0], [A - 0.1, ground + 0.9, A, RAIL, 1], [0.9, RAIL, 1.0, (c) => road(c) + 1.7, 1]], c0, c1), bandMat(`${TRACKBED}`, 'tracks', { ...u, uTracks: { value: TRACKS }, uBed: v3(snow ? 0x9c948e : night ? 0x8c7a74 : 0xb09a80), uTie: v3(night ? 0x9a8e8c : 0xa39c92), uIvy: v3(night ? 0x35503a : 0x3f6b32) }), 0, 0, 0, false); rails.name = 'tracks'; W.add(rails);
  const b = 0.5, tar = mesh(band(L, [[1.0, road, Z - 0.5, road, 0], [1.0, road, 1.05, (c) => road(c) + 1.7, 1], [MEDIAN - b, road, MEDIAN - b + 0.15, (c) => road(c) + 1.7, 1], [MEDIAN + b, road, MEDIAN + b - 0.15, (c) => road(c) + 1.7, 1], [MEDIAN - b + 0.15, (c) => road(c) + 1.7, MEDIAN + b - 0.15, (c) => road(c) + 1.7, 1], [Z - 0.5, road, Z - 0.4, (c) => road(c) + 5.2, 2], [Z - 0.4, RAIL, Z - 0.35, (c) => road(c) + 5.2, 1]], c0, c1), bandMat(TARMAC, 'motorway', { ...u, uTar: v3(snow ? 0x596070 : night ? 0x585666 : 0x7c7e86), uPanel: v3(snow ? 0xa9b6c4 : night ? 0x8f9cb0 : 0xb4c4c4) }), 0, 0, 0, false); tar.name = 'motorway'; W.add(tar); return { rails, tar };
}

// ---------------------------------------------------------------- over the tracks: posts on either side, a lattice beam, what holds the wires
const gantry = (c) => once('corridor gantry' + c, () => { const k = new Kit(3), a = -30.0, b = -0.1, H = 12.6, y0 = 10.2, y1 = 11.8, n = 16, X = (i) => a + (b - a) * i / n, w = (b - a) / n, dl = Math.hypot(w, y1 - y0), sl = Math.atan2(y1 - y0, w); for (const x of [a, b]) { k.add(box(0.46, H, 0.46), c, METAL, x, H / 2, 0); k.add(box(0.95, 0.9, 0.95), 0xa9a49a, FLAT, x, 0.45, 0); }
  for (const y of [y0, y1]) k.add(box(b - a, 0.2, 0.24), c, METAL, (a + b) / 2, y, 0); for (let i = 0; i < n; i++) k.add(box(dl, 0.1, 0.1), c, METAL, (X(i) + X(i + 1)) / 2, (y0 + y1) / 2, 0, { rz: i % 2 ? -sl : sl });
  for (const d of TRACKS) { k.add(box(0.12, 2.6, 0.12), c, METAL, d + 1.9, y0 - 1.3, 0); k.add(box(2.3, 0.09, 0.09), 0xb9bdbd, METAL, d + 0.8, y0 - 2.2, 0, { rz: 0.16 }); k.add(box(0.3, 0.42, 0.3), 0x8f4d34, GLAZE, d + 1.6, y0 - 1.95, 0); k.add(box(0.26, 0.5, 0.26), 0xe6e4dc, GLAZE, d, y0 - 0.45, 0); }
  k.add(box(1.1, 2.1, 0.4), 0x1d2026, FLAT, TRACKS[1] - 1.9, y0 - 1.6, -0.3); k.add(box(0.44, 0.44, 0.08), 0x35e08a, GLAZE, TRACKS[1] - 1.9, y0 - 1.1, -0.53); const g = craft(k.geo(0)); g.name = 'gantry'; return g; });
export function gantries(W, L, { c0 = 84, c1 = 440, step = 34, time: { night = 0 } = {} } = {}) {
  const P = [], C = []; for (let c = c0; c < c1; c += step) { const q = L.at(c, 0); C.push(c); P.push([q.x, RAIL, q.z, q.ry]); } W.many(gantry(night ? 0x8d93a4 : 0xc2c6bd), P, { shadow: false });
  const run = (d, y) => C.map((c) => { const q = L.at(c, d); return [q.x, RAIL + y, q.z]; }); W.add(wires([...TRACKS.flatMap((d) => [run(d, 8.1), run(d, 9.8)]), run(-29.4, 12.9), run(-30.6, 12.9), run(-0.6, 12.9)], { w: 0.05, sag: 0.5, colour: night ? 0x2c3048 : 0x4a5058 }));
}

// ---------------------------------------------------------------- lights far off
export class Glows {
  constructor(W, n) { this.n = 0; const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); q.setAttribute('iP', this.P); q.setAttribute('iC', this.C); q.instanceCount = n;
    // (light is added and hides nothing: with additive blending each of them would write down its whole square as hiding the sky, and in a wet road it would stand as a black bar)
    const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec4 iP; attribute vec3 iC; varying vec2 vQ; varying vec3 vC;
      void main() { vQ = position.xy; vC = iC; vec4 mvPosition = modelViewMatrix * vec4(iP.xyz, 1.0);
      #include <clipping_planes_vertex>
      float gk = 1.0 - min(0.6 * iP.w / max(length(mvPosition.xyz), 0.01), 0.5); mvPosition.xyz *= gk; mvPosition.xy += position.xy * iP.w * gk;      // (a little nearer than its lamp and as much smaller: what stands beside the lamp does not cut the glow in two)
      gl_Position = projectionMatrix * mvPosition; }`, fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying vec2 vQ; varying vec3 vC;
      void main() {
      #include <clipping_planes_fragment>
      float d = length(vQ), a = max(0.0, 1.0 - d), g = 0.22 * a * a + 0.9 * exp(-d * d * 34.0); gl_FragColor = vec4(vC * g, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); this.mesh = new THREE.Mesh(q, m); this.mesh.name = 'lights far off'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; W.add(this.mesh); }
  // a place in the list: call what it gives back every time the light moves
  next() { const i = this.n++, c = new THREE.Color(); return (x, y, z, size, colour, power = 1) => { c.set(colour).multiplyScalar(power); this.P.setXYZW(i, x, y, z, size); this.C.setXYZ(i, c.r, c.g, c.b); this.P.needsUpdate = this.C.needsUpdate = true; }; }
}

// ---------------------------------------------------------------- trains
// track 0..3; dir 1 away from us, -1 toward us; cars 4..10; from: metres along at beat B0; v metres a beat
// (another line than this one: tracks: how far to the left of L's middle each of them lies, rail: how high)
export function trains(W, L, list, { B0 = 0, c0 = 60, c1 = 460, time: { night = 0, snow = 0 } = {}, glow = null, tracks = TRACKS, rail = RAIL } = {}) {
  const LONG = 19.7 * BIG, all = [[], [], []], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(BIG, BIG, BIG), OUT = new THREE.Matrix4().makeScale(0, 0, 0), y = rail + 1.13 * BIG + 0.12, col = new THREE.Color();
  list.forEach((t, n) => { const N = t.cars || 6; t.span = c1 - c0 + N * LONG; for (let i = 0; i < N; i++) { const end = i === 0 || i === N - 1, kind = end ? 2 : i % 2 ? 1 : 0, lamp = glow && end ? [glow.next(), glow.next()] : null; all[kind].push({ t, i, N, id: (n * 13 + i * 7) % 97 / 97, back: i === N - 1, lamp }); } });
  const mat = rowMat({ pane: night ? [1.95 * night + 0.5, 1.6 * night + 0.5, 1.1 * night + 0.5] : [1.3, 1.25, 1.1], tone: snow ? [0.98, 1.0, 1.05] : [1, 1, 1] }), ims = all.map((A, kind) => { const g = rowCar(kind).clone(), B = new Float32Array(A.length * 3), id = new Float32Array(A.length); A.forEach((q, i) => { col.set(q.t.band).toArray(B, i * 3); id[i] = q.id; }); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(id, 1)); const im = new THREE.InstancedMesh(g, mat, A.length); im.name = 'trains on the line'; im.frustumCulled = false; im.castShadow = false; W.add(im); return im; });
  W.each((b) => { all.forEach((A, kind) => { A.forEach(({ t, i, N, back, lamp }, j) => { const run = (((t.from + (b - B0) * t.v) % t.span) + t.span) % t.span, head = t.dir > 0 ? c0 + run : c1 - run, c = head - t.dir * (i + 0.5) * LONG, on = c > c0 - 4 && c < c1 - 10; if (!on) { ims[kind].setMatrixAt(j, OUT); if (lamp) for (const f of lamp) f(0, -99, 0, 0.01, 0, 0); return; }
      const d = tracks[t.track], p = L.at(c, d), turn = (t.dir > 0) === back ? PI : 0; ims[kind].setMatrixAt(j, M.compose(V.set(p.x, y, p.z), Q.setFromAxisAngle(UP, p.ry + turn), S)); if (lamp) lamp.forEach((f, e) => { const o = L.at(c - 9.95 * BIG, d + (e ? 1 : -1) * 0.88 * BIG), us = (t.dir < 0) !== back; us ? f(o.x, y + 0.78 * BIG, o.z, 2.2, back ? 0xff2a1c : 0xfff0cc, (0.5 + 1.5 * night) * (back ? 0.8 : 1)) : f(0, -99, 0, 0.01, 0, 0); }); }); ims[kind].instanceMatrix.needsUpdate = true; }); });
  return ims;
}

// ---------------------------------------------------------------- cars, small and light: a body drawn from its side, glass, wheels
// (drawn at twice the size of a real one and brought to the measure of the people by TO)
const TO = BIG / 2, SIDES = { car: [[-4.4, 0.55], [-4.45, 1.95], [-3.5, 2.15], [-2.7, 2.90], [0.6, 2.94], [2.1, 2.12], [4.1, 1.85], [4.45, 1.3], [4.4, 0.55]], van: [[-4.3, 0.55], [-4.35, 3.8], [1.9, 3.95], [3.6, 2.2], [4.3, 1.9], [4.35, 0.55]], lorry: [[-7.4, 1.0], [-7.4, 6.0], [3.4, 6.0], [3.4, 4.4], [5.6, 4.2], [6.3, 2.6], [6.3, 0.8]], coach: [[-9, 0.7], [-9, 5.9], [8.6, 5.9], [9.2, 2.6], [9.2, 0.7]] }, WIDTH = { car: 3.3, van: 3.4, lorry: 4.3, coach: 4.5 };
export const farCar = (kind) => once('small ' + kind, () => { const k = new Kit(2), S = SIDES[kind], w = WIDTH[kind], s = new THREE.Shape(); S.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); k.add(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-PI / 2), 0xffffff, METAL); const G = 0x20293a, D = 0x15171c, z1 = S[0][0], z2 = S[S.length - 1][0];
  const side = { car: [[-2.55, 2.2, 3.1, 0.6]], van: [[-0.4, 2.3, 4.4, 1.15]], lorry: [[4.5, 2.7, 1.5, 1.3]], coach: [[-0.4, 3.1, 16.6, 1.9]] }[kind]; for (const [z, y, l, h] of side) k.add(box(w + 0.05, h, l), G, GLAZE, 0, y + h / 2, z + (kind === 'car' ? 1.6 : 0)); if (kind === 'car') { k.add(box(2.7, 1.2, 0.05), G, GLAZE, 0, 2.51, 1.42, { rx: -1.07 }); k.add(box(2.7, 0.95, 0.05), G, GLAZE, 0, 2.49, -3.16, { rx: 0.82 }); } else if (kind === 'van') { k.add(box(2.9, 2.0, 0.05), G, GLAZE, 0, 3.05, 2.83, { rx: -0.78 }); k.add(box(2.7, 1.2, 0.05), G, GLAZE, 0, 2.9, -4.36); } else if (kind === 'coach') { k.add(box(3.9, 2.6, 0.05), G, GLAZE, 0, 4.2, 8.95, { rx: -0.18 }); k.add(box(3.6, 1.4, 0.05), G, GLAZE, 0, 4.6, -9.02); } else k.add(box(3.7, 1.5, 0.05), G, GLAZE, 0, 3.4, 5.99, { rx: -0.42 });
  for (const z of [z1 * 0.66, z2 * 0.68]) k.add(box(w + 0.02, 1.2, 1.35), D, FLAT, 0, 0.62, z); k.add(box(w - 0.5, 0.3, 0.06), 0xb01c16, GLAZE, 0, 1.6, z1 - 0.05); k.add(box(w - 0.5, 0.3, 0.06), 0xf4f2e8, GLAZE, 0, 1.45, z2 + 0.06); const g = craft(k.geo(0.2, 1.5)); g.geometry.scale(TO, TO, TO); g.name = kind; return g; });
const PAINTS = [0xf0f1ef, 0x1c1f26, 0xc9cdd1, 0x2a3f6a, 0x8d1f28, 0xe9ebea, 0x50565e, 0x9fb3bd, 0xf0b41c, 0xf4f4f1, 0x20242a, 0x2f6b56];
export function traffic(W, L, { B0 = 0, c0 = 62, c1 = 455, seed = 5, every = 27, time: { night = 0 } = {}, glow = null } = {}) {
  const r = rng(seed), kinds = Object.keys(SIDES), all = kinds.map(() => []), span = c1 - c0, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  LANES.forEach((d, l) => { const dir = d < MEDIAN ? -1 : 1, v = [11.5, 14.5, 14.0, 11.0][l], n = Math.round(span / every); for (let i = 0; i < n; i++) { const x = r(), k = x < 0.60 ? 0 : x < 0.80 ? 1 : x < 0.93 ? 2 : 3; all[k].push({ d, dir, v, at: (i + 0.15 + 0.7 * r()) * span / n, lamp: glow ? [glow.next(), glow.next()] : null }); } });
  const ims = all.map((A, k) => { const o = farCar(kinds[k]), im = new THREE.InstancedMesh(o.geometry, o.material, A.length); A.forEach((q, i) => im.setColorAt(i, col.set(k > 1 ? PAINTS[(i * 5) % 2 ? 0 : 9] : PAINTS[Math.floor(r() * PAINTS.length)]))); im.name = 'cars on the motorway'; im.frustumCulled = false; im.castShadow = false; W.add(im); return im; });
  W.each((b) => { all.forEach((A, k) => { const end = SIDES[kinds[k]][0][0] * TO, front = SIDES[kinds[k]][SIDES[kinds[k]].length - 1][0] * TO, w = (WIDTH[kinds[k]] / 2 - 0.45) * TO; A.forEach((q, i) => { const run = (((q.at + (b - B0) * q.v) % span) + span) % span, c = q.dir > 0 ? c0 + run : c1 - run, p = L.at(c, q.d), y = road(c); ims[k].setMatrixAt(i, M.compose(V.set(p.x, y, p.z), Q.setFromAxisAngle(UP, p.ry + (q.dir > 0 ? 0 : PI)), S));
    if (q.lamp) { const z = q.dir > 0 ? end - 0.15 : -front - 0.15; q.lamp.forEach((f, e) => { const o = L.at(c + z, q.d + (e ? w : -w)); f(o.x, y + 1.6 * TO, o.z, q.dir > 0 ? 1.5 : 2.1, q.dir > 0 ? 0xff2214 : 0xffeccb, (0.25 + 1.25 * night) * (q.dir > 0 ? 0.9 : 1)); }); } }); ims[k].instanceMatrix.needsUpdate = true; }); });
  return ims;
}

// ---------------------------------------------------------------- along the motorway: lamps on the median, a green board with the ways
const mast = (c, lit) => once(`motorway lamp ${c},${lit}`, () => { const k = new Kit(4), H = 15; k.add(new THREE.CylinderGeometry(0.13, 0.26, H, 7), c, METAL, 0, H / 2, 0); for (const e of [-1, 1]) { k.add(box(3.2, 0.12, 0.12), c, METAL, e * 1.6, H + 0.25, 0, { rz: e * 0.16 }); k.add(box(1.9, 0.18, 0.62), c, METAL, e * 3.7, H + 0.52, 0); k.add(box(1.6, 0.05, 0.46), lit ? 0xfff0cf : 0xdfe4e6, GLAZE, e * 3.7, H + 0.41, 0); } const g = craft(k.geo(0)); g.name = 'motorway lamp'; return g; });
export function lamps(W, L, { c0 = 92, c1 = 440, step = 37, time: { night = 0 } = {}, glow = null } = {}) {
  const P = []; for (let c = c0; c < c1; c += step) { const p = L.at(c, MEDIAN), y = road(c) + 1.5; P.push([p.x, y, p.z, p.ry]); if (glow && night) for (const e of [-1, 1]) { const o = L.at(c, MEDIAN + e * 3.7); glow.next()(o.x, y + 15.3, o.z, 3.4, 0xffdca8, 1.1 * night); } } W.many(mast(night ? 0x6d7288 : 0xaeb6bc, night > 0.3), P, { shadow: false });
}
// ways: [[name, name in Latin letters], ...], one lane each
const guide = (ways) => once('green board ' + ways, () => canvasTex(1024, 384, (g, w, h) => { g.fillStyle = '#0b7a4b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f6f2'; g.lineWidth = 9; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#f2f6f2'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = ways.length; ways.forEach(([a, b], i) => { const x = w * (i + 0.5) / n; g.font = '700 92px "Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif'; g.fillText(a, x, 110, w / n - 60); g.font = '600 40px sans-serif'; g.fillText(b, x, 192, w / n - 60); g.beginPath(); g.moveTo(x - 46, 262); g.lineTo(x + 46, 262); g.lineTo(x + 46, 278); g.lineTo(x + 14, 278); g.lineTo(x, 348); g.lineTo(x - 14, 278); g.lineTo(x - 46, 278); g.fill(); if (i) g.fillRect(w * i / n - 3, 50, 6, h - 100); }); }));
export function boardOver(W, L, c, ways, { time: { night = 0 } = {} } = {}) {
  const k = new Kit(6), C = 0x9aa3a8, H = 12.5, a = MEDIAN - 0.1, b = HALF + 0.6; for (const x of [a, b]) k.add(box(0.5, H, 0.5), C, METAL, x, H / 2, 0); for (const y of [H - 4.6, H - 0.6]) for (const z of [-0.5, 0.5]) k.add(box(b - a, 0.2, 0.2), C, METAL, (a + b) / 2, y, z); for (let i = 0; i < 7; i++) k.add(box(0.14, 4, 0.9), C, METAL, a + (i + 0.5) * (b - a) / 7, H - 2.6, 0); const g = craft(k.geo(0)); g.name = 'the frame of the board'; const t = guide(ways), o = mesh(new THREE.PlaneGeometry(13.6, 5.1).rotateY(PI).translate((a + b) / 2, H - 2.7, -0.75), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.10 + 0.55 * night }), 0, 0, 0, false); o.name = 'the green board'; g.add(o); const p = L.at(c, 0); W.add(g, p.x, p.z, { y: road(c), ry: p.ry }); return g;
}
