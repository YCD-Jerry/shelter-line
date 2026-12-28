// The empty space of the opening titles: open ground, an open sky, one line where they meet, and people. Four times in the
// chapter: he and she among strangers; back to back with the cord between them; the years that go by; the last run.
//
//   yield* empty(W, b0, b1, { ground, far, edge, crowd: [from, to], room, dawn })     ground, far: its colour near and at the horizon; edge: the dark band along the way; dawn: [from, to, colour] the ground turns slowly
//   cord(W, a, b, { from, to, sag, wave, breaks })     a red cord between two things that move: a(b), b(b) give [x, y, z] at every beat
//   beside(W, o, { from, to, f, r, s, turn })  a figure that keeps up with the line: f metres ahead of it, r to the right
import * as THREE from 'three';
import { once, held, mesh, canvasTex } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { skyUniforms } from 'engine/skies.js';
import { water, tapRings, alongWay } from 'engine/water.js';
import { reflects, mirrorSky } from 'engine/mirror.js';
import { LIFE } from 'places/size.js';
import { corners, midline, posAt, rng, smooth, clamp, PI, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { person } from 'places/folk.js';
import { way } from 'places/way.js';

const GONE = held({ value: 0 });
// strangers: only their outline, dark violet near by, paler and paler further off, their feet lost in the light of the floor
const shadeMat = () => once('strangers', () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, fog: false }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), { uGone: GONE });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying float vSh;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec4 w = vec4(transformed, 1.0); vSh = fract(position.x * 0.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w; vSh = fract(instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.61);\n#endif\n vSw = (modelMatrix * w).xyz; }');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw; varying float vSh; uniform vec3 skHor; uniform float uGone;').replace('#include <opaque_fragment>', `
    { if (fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(0.0671, 0.00584)))) < uGone) discard; float d = length(vSw - cameraPosition), k = smoothstep(12.0, 95.0, d), up = smoothstep(0.0, 3.2, vSw.y); vec3 n = normalize(vNormal); float l = smoothstep(-0.25, 0.55, n.y * 0.7 + n.x * 0.5);
      vec3 dark = mix(vec3(0.050, 0.044, 0.150), vec3(0.120, 0.090, 0.240), vSh), pale = mix(vec3(0.30, 0.22, 0.54), vec3(0.42, 0.32, 0.70), vSh); vec3 c = mix(dark, pale, sqrt(k)); c *= 0.90 + 0.26 * l; c = mix(mix(c, vec3(0.80, 0.66, 0.98), 0.45 * k + 0.12), c, up); outgoingLight = c; }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'strangers'; return m; });
// the same shape with all that lies in one cell, c metres wide, drawn together in its middle. An outline without a face can do with little: a third of the triangles from 24 m on, a fifth from 48, a twelfth from 95
function coarse(g, c) { const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, at = new Map(), S = [], K = [], T = new Set(), out = []; for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], k = v.map(q => Math.round(q / c)).join(); let n = at.get(k); if (n === undefined) { at.set(k, n = S.length); S.push([0, 0, 0, 0, 0, 0, 0]); } const s = S[n]; for (let j = 0; j < 3; j++) s[j] += v[j]; s[3] += N.getX(i); s[4] += N.getY(i); s[5] += N.getZ(i); s[6]++; K.push(n); }
  for (let i = 0; i < I.length; i += 3) { const t = [K[I[i]], K[I[i + 1]], K[I[i + 2]]]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const k = t.slice().sort().join(); if (!T.has(k)) { T.add(k); out.push(...t); } }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(S.flatMap(s => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(S.flatMap(s => { const l = Math.hypot(s[3], s[4], s[5]) || 1; return [s[3] / l, s[4] / l, s[5] / l]; }), 3)); h.setIndex(out); h.boundingSphere = g.boundingSphere; return h; }
const CUTS = [['officeM', 'stand'], ['officeF', 'stand'], ['summerM', 'phone'], ['summerF', 'stand', 'long'], ['schoolM', 'stand'], ['officeM', 'phone'], ['summerF', 'phone', 'bob']];
export function strangers(W, list, name = 'strangers', wet = false) {        // list: [x, z, turn, scale]; wet: they stand in water, which shows them with a fifth of their triangles
  const all = [], under = new THREE.Group(); CUTS.forEach(([who, pose, hair], k) => { const L = list.filter((_, i) => i % CUTS.length === k); if (!L.length) return; let g = null; person({ who, pose, hair, seed: 3 + k }).traverse(o => { if (o.name === 'people' && !g) g = o.geometry; });
    const G = once('stranger' + k, () => { const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); const I = g.index, r = g.drawRange; q.setIndex(Array.from(I.array.slice(r.start, r.count === Infinity ? undefined : r.start + r.count))); q.computeBoundingSphere(); q.userData.twins = [[0.05, 0.0086], [0.09, 0.0173], [0.16, 0.034]].map(([c, e]) => ({ g: coarse(q, c), e })); return q; });
    const im = new THREE.InstancedMesh(G, shadeMat(), L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); L.forEach(([x, z, t, s], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, t), new THREE.Vector3(s, s, s)))); im.castShadow = false; im.name = name; im.computeBoundingSphere(); all.push(W.add(im) || im);
    if (wet) { const d = new THREE.InstancedMesh(G.userData.twins[1].g, shadeMat(), L.length); d.instanceMatrix = im.instanceMatrix; d.boundingSphere = im.boundingSphere; d.castShadow = false; d.name = name; under.add(d); all.push(d); } });
  if (wet) { under.name = name + ', in the water'; under.visible = false; under.userData.double = true; W.add(under); }
  // where they stand: a soft dark spot, no hard shadow
  const S = new THREE.InstancedMesh(once('footspot', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), once('footspotmat', () => new THREE.MeshBasicMaterial({ color: 0x6a5a9a, transparent: true, opacity: 0.5, depthWrite: false, fog: false, map: canvasTex(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 2, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); }) })), list.length), m = new THREE.Matrix4(); list.forEach(([x, z, , s], i) => S.setMatrixAt(i, m.makeScale(1.5 * s, 1, 1.0 * s).setPosition(x, 0.03, z))); S.name = 'spots'; S.renderOrder = 1; S.computeBoundingSphere(); W.add(S); return [...all, S];
}

export function* empty(W, B0, B1, { ground = 0xc9aef8, far = 0xae8cf2, line = 0xffffff, edge = 0x4a3c8c, crowd = [], dense = 1, room = 3.2, keep = null, seed = 5, dawn = null, wet = null } = {}) {
  const r = rng(seed), L = midline(B0, B1, { w: 4 }), m0 = L.mid((B0 + B1) / 2), F = new THREE.Color(far), taps = wet && tapRings();
  const g = wet ? water(1100, 1100, { deep: ground, clear: 0.5, ripple: 0.012, mirror: 0.92, open: 700, glint: 0, bare: ['comet', 'moon', 'fleece'], skyIn: true, taps, way: alongWay(B0 - 1, B1 + 2), name: 'the wet floor', ...wet }) : mesh(new THREE.PlaneGeometry(1100, 1100, 8, 8).rotateX(-PI / 2), groundMat(`{ float d = length(vViewPosition); c = mix(c, vec3(${F.r.toFixed(3)}, ${F.g.toFixed(3)}, ${F.b.toFixed(3)}), smoothstep(14.0, 130.0, d)); rough = 0.95; }`, { colour: ground, name: 'empty' + ground + far }), 0, 0, 0, false); g.receiveShadow = !wet; g.name = 'the empty floor'; W.add(g, m0.x, m0.z);
  if (dawn) { const a = new THREE.Color(ground), z = new THREE.Color(dawn[2]), c = wet ? g.material.uniforms.wDeep.value : g.material.color; W.each((b) => c.lerpColors(a, z, smooth((b - dawn[0]) / (dawn[1] - dawn[0])))); }
  way(W, B0 - 1, B1 + 2, { kind: 'light', line, edge, glow: 0.35, half: 0.92 }); yield;
  // crowd: [[from, to], ...] in beats. They are there from a beat before to a beat after, then they thin out like smoke
  for (const [c0, c1] of crowd) { const P = []; for (let i = 0; i < 4200 && P.length < 20 * (c1 - c0 + 3) * dense; i++) { const q = L.bank(c0 - 1 + r() * (c1 - c0 + 6), (r() - 0.5) * 96 * Math.sqrt(r())), d = L.off(q.x, q.z), k = LIFE * (0.94 + r() * 0.12); if (d > 46 || W.gap(q.x, q.z) < room + 0.3 || (keep && keep(q.x, q.z)) || !W.clear(q.x, q.z, { hw: 0.7, H: 4 }) || (W.taken || []).some(t => t.place === W.cur && Math.hypot(t.x - q.x, t.z - q.z) < 4.4) || P.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < 1.9)) continue; P.push([q.x, q.z, r() * TAU, k]); }
    for (const o of strangers(W, P, 'strangers', !!wet)) W.each((b) => { o.visible = b > c0 - 4 && b < c1 + 1.5; }); yield; }
  W.each((b) => { if (b < B0 - 3 || b > B1 + 3) return; let g = 1; for (const [c0, c1] of crowd) if (b < c1 + 1.6) { g = Math.min(g, Math.max(b > c1 ? (b - c1) / 1.4 : 0, 1 - smooth((b - c0 + 3) / 1.6))); break; } GONE.value = g; }); yield;
  const lit = stretch(W, B0, B1, { colour: 0xff9ab0, power: 0.7, half: 0.7 });
  for (const q of corners(B0, B1)) W.onTap(q.beat, () => { lit.go(q); if (wet) taps.tap(q.x, q.z); });
  if (wet) { const me = W.places.indexOf(W.cur), no = /the way|floor|spots|sign|stretch|lit|crown|gem|strangers$/; const list = W.root.children.filter(o => o.userData.place === me && !no.test(o.name)); reflects(W, [...list, ...mirrorSky(W), W.sun, W.sun.target, W.hemi], B0 - 1, B1 + 0.5, 0.001, { ahead: 1, after: 1 }); }
  yield; return { L };
}

// ---- the cord: a thin tube along one single curve between two points that move. One curve and not pieces put together, so its bend
// changes evenly from end to end. The two points that shape it hang a third of the way in from each end; they are heavy, follow the
// one they belong to a little late, swing past and come to rest: that is all that moves it
const CORD_V = `#include <common>
  #include <clipping_planes_pars_vertex>
  uniform vec3 A, B, P, Q; uniform vec4 k; uniform float t, gap; varying vec3 vN, vE; varying float vS, vL;
  // (k: how high a slow swell runs along it, how long it is, how far it has come apart, its half width)
  vec3 at(float s) { float r = 1.0 - s; vec3 p = r * r * r * A + 3.0 * r * r * s * P + 3.0 * r * s * s * Q + s * s * s * B; float w = sin(s * 3.14159), l = s * k.y; vec3 d = normalize(B - A + 1e-4), n = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
    p += k.x * w * w * (vec3(0.0, 1.0, 0.0) * sin(l * 0.42 - t * 2.1) + n * 0.8 * sin(l * 0.31 - t * 1.6 + 1.0));
    // once it has given, each half falls and lashes, most at its loose end
    if (k.z > 0.0) { float e = min(min(s, r) / (0.5 - gap), 1.0); e *= e; p.y -= e * k.z * (0.4 + k.z) * k.y * 0.20; p += e * k.z * (1.0 - k.z) * k.y * 0.26 * (vec3(0.0, 1.0, 0.0) * sin(e * 5.0 - k.z * 11.0) + n * cos(e * 4.0 - k.z * 8.0)); } return p; }
  void main() { float s = position.x; vec3 p = at(s), d = normalize(at(s + 0.004) - at(s - 0.004)), n = normalize(cross(d, vec3(0.13, 1.0, 0.07))), u = cross(n, d); vN = n * position.y + u * position.z; vS = s; vL = s * k.y / k.w + atan(position.z, position.y) * 0.9; vec4 mvPosition = viewMatrix * vec4(p + vN * k.w * smoothstep(-0.004, 0.006, min(s, 1.0 - s)), 1.0); vE = normalize(cameraPosition - p); gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
  }`, CORD_F = `varying vec3 vN, vE; varying float vS, vL; uniform float gap;
  #include <clipping_planes_pars_fragment>
  void main() {
  #include <clipping_planes_fragment>
  if (abs(vS - 0.5) < gap) discard; vec3 n = normalize(vN), h = normalize(vec3(-0.3, 0.9, -0.3) + normalize(vE)); float l = smoothstep(-0.7, 0.9, dot(n, normalize(vec3(-0.3, 0.9, -0.3)))), w = fwidth(vL), braid = mix(1.0, 0.80 + 0.32 * smoothstep(-0.4, 0.6, sin(vL)), 1.0 - smoothstep(0.6, 2.0, w));
  gl_FragColor = vec4(mix(vec3(0.20, 0.006, 0.012), vec3(0.78, 0.035, 0.028), l) * braid + vec3(0.55, 0.22, 0.14) * pow(max(dot(n, h), 0.0), 24.0), 1.0);
  #include <colorspace_fragment>
  }`;
export function cord(W, a, b, { from, to = 1e9, breaks = 1e9, sag = () => 0.6, wave = () => 0.14, width = 0.07 } = {}) {
  const G = once('cordtube', () => { const n = 200, m = 10, V = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const w = j / m * TAU; V.push(i / n, Math.cos(w), Math.sin(w)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = i * m + j, q = i * m + (j + 1) % m; I.push(p, p + m, q, q, p + m, q + m); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); return g; });
  const v3 = () => new THREE.Vector3(), u = held({ A: v3(), B: v3(), P: v3(), Q: v3(), VP: v3(), VQ: v3(), k: new THREE.Vector4(), there: false }), T = held({ value: 0 }), gap = held({ value: -1 }), o = new THREE.Mesh(G, new THREE.ShaderMaterial({ clipping: true, side: THREE.DoubleSide, uniforms: { A: { value: u.A }, B: { value: u.B }, P: { value: u.P }, Q: { value: u.Q }, k: { value: u.k }, gap, t: T }, vertexShader: CORD_V, fragmentShader: CORD_F })); o.frustumCulled = false; o.name = 'the red cord'; o.userData.hangs = 'between the two'; W.add(o);
  // (a weight on a soft spring: 1.3 swings a second, and most of it gone after two)
  const go = v3(), pull = (p, v, dt) => { for (let left = Math.min(dt, 0.2); left > 0; left -= 0.008) { const h = Math.min(left, 0.008); v.addScaledVector(p, -66 * h).addScaledVector(go, 66 * h).multiplyScalar(Math.exp(-5.2 * h)); p.addScaledVector(v, h); } };
  W.each((x, dt, t) => { o.visible = x > from && x < to; if (!o.visible) { u.there = false; return; } u.A.set(...a(x)); u.B.set(...b(x)); T.value = t; const low = sag(x) * 1.333, far = u.A.distanceTo(u.B);
    for (const [p, v, f] of [[u.P, u.VP, 0.30], [u.Q, u.VQ, 0.70]]) { go.copy(u.A).lerp(u.B, f); go.y -= low; if (!u.there || p.distanceTo(go) > far + 6) { p.copy(go); v.set(0, 0, 0); } else pull(p, v, dt); } u.there = true;
    const apart = clampT((x - breaks) / 2.4); u.k.set(wave(x), far + low, apart, width); gap.value = x > breaks ? 0.46 * (1 - (1 - apart) ** 2) * 0.9 + 0.002 : -1; }); return o;
}
const clampT = (v) => Math.max(0, Math.min(1, v));

// ---- a figure that keeps up with the line, on the smoothed way, so that it goes evenly
export function beside(W, o, { from, to, f = 4, r = -5, s = 2.2, turn = 0, y = 0, drift = null, gait = 2 }) {
  const L = midline(from, to, { w: 3 }), at = (b) => { const d = drift ? drift(b) : [0, 0], m = L.mid(b), F = f + d[0], R = r + d[1]; return { x: m.x + m.dx * F - m.dz * R, z: m.z + m.dz * F + m.dx * R, ry: Math.atan2(m.dx, m.dz) + turn }; }; o.scale.setScalar(s); W.add(o, 0, 0);
  W.each((b) => { o.visible = b > from && b < to; if (!o.visible) return; const q = at(b); o.position.set(q.x, y, q.z); o.rotation.y = q.ry; if (o.userData.step) o.userData.step(b * gait); }); o.userData.at = at; return o;
}

// ---- white over the whole picture: it rises until beat `at` and lets go of what comes then
export function white(W, at, { rise = 0.45, fall = 0.6 } = {}) {
  const k = held({ value: 0 }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k }, transparent: true, depthTest: false, depthWrite: false, fog: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform float k; void main() { gl_FragColor = vec4(vec3(1.75, 1.72, 1.68), clamp(k * 1.7 - 0.7 * smoothstep(0.1, 1.4, length(v - vec2(0.0, 0.2))), 0.0, 1.0)); }' }));
  o.frustumCulled = false; o.renderOrder = 60; o.name = 'white over everything'; W.add(o, 0, 0); W.each((b) => { k.value = b < at ? smooth((b - at + rise) / rise) : 1 - smooth((b - at - 0.08) / fall); o.visible = k.value > 0.001; }); return o;
}
