// What the old papers say. The town stands up in light on both sides of a winter street; people leave it with a lamp in their
// hand and go on ahead, up a hill that stands where the street ends, and in the school on it one window after another lights: a tap,
// a window. Then the comet stands over the snow for four beats, a piece of it comes down, and every house goes out at once. The
// windows of the school do not. (The first time in the four chapters that we are told: the town is gone, and nobody in it died.)
import * as THREE from 'three';
import { held, tween, rng, glow } from 'models/core.js';
import { midline, corners, ring, smooth, S2, PI } from 'places/land.js';
import { echo } from './echo.js';

const H = 14.5, ROWS = 3, COLS = 13, WIN = ROWS * COLS;          // metres the hill is high; the windows of the school
const CLIP_V = '#include <common>\n#include <clipping_planes_pars_vertex>\n', END_V = '\n#include <clipping_planes_vertex>\n';
const RISE = `float rise(float x) { return ${H.toFixed(1)} * exp(-x * x / 620.0) + 0.5 * sin(x * 0.42) * smoothstep(8.0, 20.0, abs(x)); }`;
const HILL = `#include <clipping_planes_pars_fragment>
  uniform float a, n; varying vec2 v; ${RISE}
  float line(float d, float w) { return 1.0 - smoothstep(w * 0.5, w, abs(d)); }
  void main() {
  #include <clipping_planes_fragment>
  float h = rise(v.x), in1 = smoothstep(0.15, -0.15, v.y - h); vec3 c = mix(vec3(0.05, 0.08, 0.20), vec3(0.10, 0.17, 0.36), v.y / ${H.toFixed(1)}); float k = in1 * 0.93;
  float t = fract(v.y / 2.6) * 2.6 - 1.3; c += vec3(0.10, 0.17, 0.32) * line(t + 0.25 * sin(v.x * 0.6 + floor(v.y / 2.6) * 2.0), 0.10) * in1; c += vec3(0.42, 0.60, 0.95) * line(v.y - h, 0.20); k = max(k, line(v.y - h, 0.20));
  vec2 s = v - vec2(0.0, ${(H - 0.6).toFixed(1)}); float body = step(abs(s.x), 11.6) * step(0.0, s.y) * step(s.y, 7.0), mid = step(abs(s.x), 2.0) * step(0.0, s.y) * step(s.y, 9.4), on = max(body, mid);          // three floors, and a middle that stands up over them with a clock
  if (on > 0.5) { c = vec3(0.13, 0.18, 0.34); k = 0.98; c += vec3(0.35, 0.45, 0.70) * step(6.8, s.y) * step(s.y, 7.0) * body * (1.0 - mid);
    vec2 g = vec2((s.x + 11.05) / 1.7, (s.y - 0.5) / 2.1), i = floor(g), f = fract(g); if (i.x >= 0.0 && i.x < ${COLS}.0 && i.y >= 0.0 && i.y < ${ROWS}.0) { float id = mod(i.x * 5.0 + i.y * 3.0, ${COLS}.0) + i.y * ${COLS}.0, w = step(0.14, f.x) * step(f.x, 0.86) * step(0.18, f.y) * step(f.y, 0.80) * (1.0 - 0.6 * step(abs(f.x - 0.5), 0.03)), lit = clamp(n - id, 0.0, 1.0); c = mix(c, mix(vec3(0.07, 0.10, 0.22), vec3(2.3, 1.55, 0.72), lit), w); }
    float r = length(s - vec2(0.0, 8.0)); if (r < 0.85) c = mix(vec3(1.5, 1.4, 1.15), vec3(0.1), max(step(abs(s.x), 0.06) * step(8.0, s.y) * step(s.y, 8.6), step(abs(s.y - 8.0), 0.06) * step(0.0, s.x) * step(s.x, 0.45))); }
  gl_FragColor = vec4(c, k * a * smoothstep(0.0, 3.0, v.y)); }`;

export function* school(W, B0, B1, { leave = B0 + 6, first = B0 + 17, full = B0 + 30, hit = B0 + 31 } = {}) {
  const L = midline(B0, B1, { w: 5 }), r = rng(8), st = held({ n: 0 }), a = held({ value: 0 }), n = held({ value: 0 }), beat = held({ value: 0 }), g = held(new THREE.Group()); g.name = 'the hill with the school'; g.frustumCulled = false;
  // ---- the town, in light, and the moment it goes out
  const homes = [[B0 + 1.5, 'house', 3, -12], [B0 + 3, 'home', 3, 12], [B0 + 5.5, 'house', 3.4, 12.4], [B0 + 7, 'home', 3.4, -12.2], [B0 + 9, 'house', 3.8, -12], [B0 + 10.5, 'home', 3.8, 12], [B0 + 12.5, 'house', 4.6, 12.2], [B0 + 13.5, 'home', 5, -12]]; for (const [b, at, q] of [[15.5, 19.5, 12.1], [24, 33.5, -12.2], [25, 35.5, 12.2], [26, 38.5, -12.1], [27, 40.5, 12.3]]) homes.push([B0 + b, q < 0 ? 'house' : 'home', at - b, q]);        // (none that the low camera of the comet would have to look through)
  for (const [b, kind, ahead, q] of homes) { const e = echo(W, L, kind, b + ahead, q, { colour: 0xffb870, turn: q < 0 ? PI / 2 : -PI / 2 }); W.at(b, () => e.up(0.5, 0.6)); W.at(hit, () => e.down(0.5)); } yield;
  // ---- the hill: it stands where the street ends, and comes a little nearer all the while
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(90, H + 12).translate(0, (H + 12) / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: { a, n }, vertexShader: CLIP_V + 'varying vec2 v; void main() { v = position.xy; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;' + END_V + '}', fragmentShader: HILL })); plane.name = 'hill'; plane.renderOrder = 6; plane.frustumCulled = false; g.add(plane);
  // the lamps on it: they leave the foot one by one, go up in three bends and in at the door
  const quad = (N, make) => { const q = new THREE.InstancedBufferGeometry(), o = new THREE.PlaneGeometry(1, 1); q.setIndex(o.index); q.setAttribute('position', o.attributes.position); q.setAttribute('uv', o.attributes.uv); q.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => make(i)).flat()), 4)); q.instanceCount = N; q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return q; };
  const GLOW = '#include <clipping_planes_pars_fragment>\nvarying vec2 q; varying float k; void main() {\n#include <clipping_planes_fragment>\nfloat d = length(q - 0.5) * 2.0; gl_FragColor = vec4((vec3(1.0, 0.62, 0.26) * exp(-d * d * 4.5) + vec3(1.6, 1.3, 0.9) * smoothstep(0.30, 0.16, d)) * k * smoothstep(1.0, 0.8, d), 1.0); }', dots = (geo, vertex, name) => { const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: { b: beat, a }, vertexShader: CLIP_V + 'attribute vec4 aL; uniform float b, a; varying vec2 q; varying float k; void main() { q = uv;' + vertex + 'gl_Position = projectionMatrix * mvPosition;' + END_V + '}', fragmentShader: GLOW })); o.name = name; o.frustumCulled = false; o.renderOrder = 7; return o; };
  g.add(dots(quad(90, (i) => [leave + 2 + (full - 12 - leave) * i / 90 + r() * 0.3, r(), r(), r()]), `float u = clamp((b - aL.x) / 11.0, 0.0, 1.0), w = u * 3.0, z = abs(fract(w * 0.5 + 0.25) * 2.0 - 1.0) * 2.0 - 1.0, s = step(aL.x, b) * (1.0 - smoothstep(0.96, 1.0, u)) * (1.5 + aL.z);
    vec3 p = vec3(z * (14.0 - 8.0 * u) * (1.0 - smoothstep(0.86, 1.0, u)) + (aL.y - 0.5) * 1.6, 0.9 + u * ${(H - 0.7).toFixed(1)} + 0.25 * sin(b * 3.0 + aL.w * 40.0), 0.5); k = a; vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); mvPosition.xy += position.xy * s;`, 'lamps on the hill'));
  const m0 = L.mid(hit); W.add(g, m0.x + S2 * 85, m0.z + S2 * 85, { ry: PI / 4 + PI });
  // the lamps in the street: from the doors, along both pavements, away ahead of us
  const N = 34, start = Array.from({ length: N }, (_, i) => [leave + (full - leave) * i / N, (i % 2 ? 1 : -1) * (8.0 + r() * 1.4), 1.2 + r() * 0.5, r()]), geo = quad(N, () => [0, -50, 0, 0]), at = geo.attributes.aL; held(at.array); const walk = dots(geo, 'vec4 mvPosition = viewMatrix * vec4(aL.xyz, 1.0); mvPosition.xy += position.xy * 1.7; k = aL.w;', 'lamps in the street'); W.add(walk, m0.x, m0.z);
  W.each((b) => { const on = b > leave - 1 && b < B1 + 2; g.visible = walk.visible = on; if (!on) return; beat.value = b; a.value = smooth((b - leave + 0.5) / 5); const c = L.mid(b), D = 92 - 14 * smooth((b - leave) / (full - leave)); g.position.set(c.x + S2 * D, 0, c.z + S2 * D);
    start.forEach(([t, q, y, s], i) => { const u = b - t, p = L.bank(t + 1.5 + Math.max(0, u) * 1.9, q); at.setXYZW(i, p.x, y + 0.12 * Math.sin(b * 6 + s * 9), p.z, smooth(u / 0.5) * smooth((13 - (t + 1.5 + u * 1.9 - b)) / 4)); }); at.needsUpdate = true; });
  // ---- it comes down: one white breath over the end of the street, the houses are gone, the lamps go on
  const m = L.mid(hit), o = ring(W, m.x, m.z, { R: 40, colour: 0xbfd8ff, power: 1.3, y: 0.08, secs: 2.2 }); W.at(hit, () => o.go());
  const piece = held(glow(0xffb090, 15, 1)), tail = held(new THREE.Mesh(new THREE.PlaneGeometry(5.5, 40).translate(0, 23, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { float w = 1.0 - abs(v.x - 0.5) * 2.0; gl_FragColor = vec4(mix(vec3(3.4, 2.0, 1.5), vec3(0.8, 0.5, 1.7), v.y) * w * w * (1.0 - v.y) * (1.0 - v.y), 1.0); }' }))), white = held(glow(0xe8f0ff, 150, 0));
  for (const [x, name] of [[piece, 'the piece that falls'], [tail, 'its tail'], [white, 'the fall']]) { x.name = name; x.frustumCulled = false; x.renderOrder = 5; if (x.material.fog !== undefined) x.material.fog = false; g.add(x); } tail.rotation.z = -0.5;
  W.each((b) => { const u = (b - hit + 2.4) / 2.4, down = u > 0 && u < 1.02, e = b - hit, lit = e > -0.05 && e < 3; piece.visible = tail.visible = down; white.visible = lit; if (!down && !lit) return; piece.position.set(-2 + 9 * (1 - u), 6 + 21 * (1 - u * u), -3); tail.position.copy(piece.position); white.position.set(0, 8, -3); white.material.opacity = lit ? 0.95 * Math.exp(-Math.max(0, e) * 1.6) * (1 - smooth((e - 2) / 1)) : 0; });
  // ---- a tap, a window
  const taps = corners(first, full + 0.2); taps.forEach((q, i) => W.onTap(q.beat, () => { const from = n.value, to = WIN * (i + 1) / taps.length; st.n = to; tween(0.5, t => { n.value = Math.max(n.value, from + (to - from) * t); }); }));
}
