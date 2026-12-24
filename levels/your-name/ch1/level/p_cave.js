// Inside the rock, and then back through time. Two small bottles stand beside the way, a red cord round their necks; what is
// in them wakes the river, and the river takes the line down through everything it remembers. Bright: the river. Quiet:
// the rock, and after it the dark. One accent: the red cord.
import * as THREE from 'three';
import { way } from 'places/way.js';
import { Kit, craft, box, lathe, tube, mesh, tween, ease, held, once, canvasTex, glow, glowTex, GLAZE, CLOTH, PAPER, WOOD } from 'models/core.js';
import { makeBoulder } from 'models/rocks.js';
import { groundMat } from 'engine/ground.js';
import { midline, corners, sheet, ring, rng, wave, clamp, smooth, lerp, posAt, PI, TAU, S2 } from 'places/land.js';
import { ribbon } from 'places/cord.js';
import { SKY_GLSL, skyUniforms } from 'engine/skies.js';
import { motes } from 'places/air.js';
import { memory, MEMORIES } from 'places/pastel.js';

const B0 = 88, B1 = 104, SAKE = 92, EDGE = 96.6;
export function sake(seed = 1) {
  const k = new Kit(seed), g = new THREE.Group();
  // (the flask a shrine offers: a narrow foot, high shoulders, a thin neck; a paper lid no wider than the neck needs)
  k.add(lathe([[0, 0], [0.42, 0], [0.45, 0.06], [0.37, 0.20], [0.46, 0.55], [0.64, 1.02], [0.76, 1.45], [0.74, 1.72], [0.56, 1.95], [0.30, 2.10], [0.19, 2.26], [0.17, 2.56], [0.25, 2.68], [0.2, 2.68], [0.12, 2.55]], 30), 0xf4efe6, GLAZE);
  const cap = new Kit(seed + 1); cap.add(lathe([[0, 0.09], [0.24, 0.08], [0.30, 0.02], [0.31, -0.14], [0.40, -0.34], [0.36, -0.34], [0.27, -0.14], [0.15, 0.0]], 11), 0xfbf7ee, PAPER);
  for (const y of [2.32, 2.40]) k.add(new THREE.TorusGeometry(0.215, 0.055, 7, 22).rotateX(PI / 2), 0xd8301e, CLOTH, 0, y, 0);
  k.add(tube([[0.16, 2.34, 0.14], [0.45, 2.12, 0.42], [0.72, 1.6, 0.6], [0.62, 0.8, 0.8], [0.8, 0.12, 1.2]], 0.045, 18, 6), 0xd8301e, CLOTH); k.add(tube([[0.12, 2.34, 0.18], [0.1, 2.1, 0.55], [-0.05, 1.5, 0.86], [-0.2, 0.5, 0.95], [-0.55, 0.1, 1.3]], 0.045, 18, 6), 0xd8301e, CLOTH);
  g.add(craft(k.geo(0.12, 0.5))); const c = craft(cap.geo(0)); c.position.y = 2.68; g.add(c); g.name = 'sake bottle'; g.userData.cap = c; const st = held({ open: false });
  g.userData.react = () => { if (st.open) return; st.open = true; tween(0.9, t => { const q = ease.out(t); c.position.set(0.9 * q, 2.68 + 1.3 * Math.sin(PI * Math.min(1, t * 1.05)) - 2.48 * q * q, 0.8 * q); c.rotation.set(q * 2.6, 0, -q * 1.4); }); };
  return g;
}
const CHALK_F = SKY_GLSL + `varying vec3 vW; uniform vec2 k; uniform float hu;
  void main() {
    vec3 d = normalize(vW - cameraPosition), F = normalize(vec3(1.0, -0.16, 1.0)), R = normalize(cross(F, vec3(0.0, 1.0, 0.0))), U = cross(R, F); float c = clamp(dot(d, F), -1.0, 1.0), ang = atan(dot(d, U), dot(d, R)) / 6.2832, z = log(tan(acos(c) * 0.5) + 0.03);
    float n1 = texture2D(skN, vec2(ang * 2.0 + 0.08 * z, z * 0.16 - skT * 0.05)).r, n2 = texture2D(skN, vec2(ang * 5.0, z * 0.22 - skT * 0.09 + 0.4)).g, n3 = texture2D(skN, vec2(ang * 17.0, z * 0.34 - skT * 0.16)).r, n4 = texture2D(skN, vec2(ang * 41.0, z * 0.6 - skT * 0.24)).b;
    float tooth = 0.72 + 0.56 * skHash(floor(gl_FragCoord.xy * 0.5)), near = smoothstep(0.55, -2.4, z);
    vec3 a = mix(vec3(0.030, 0.034, 0.16), vec3(0.13, 0.075, 0.34), smoothstep(0.38, 0.62, n1)); a = mix(a, vec3(0.03, 0.20, 0.36), smoothstep(0.50, 0.72, n2) * 0.8); a = mix(a, vec3(0.42, 0.14, 0.34), smoothstep(0.60, 0.78, texture2D(skN, vec2(ang * 3.0 + 0.5, z * 0.2 - skT * 0.07)).g) * 0.55);
    a += vec3(0.50, 0.62, 0.95) * smoothstep(0.56, 0.74, n3) * 0.34 * tooth + vec3(0.95, 0.80, 0.86) * smoothstep(0.62, 0.80, n4) * 0.20 * tooth;
    a = mix(a, vec3(0.020, 0.024, 0.13), 0.62); float in1 = smoothstep(0.6, -1.4, z), in2 = smoothstep(-0.9, -3.0, z); vec3 w = mix(vec3(0.10, 0.06, 0.30), vec3(0.50, 0.13, 0.26), in1); w = mix(w, vec3(0.95, 0.38, 0.20), in2); w += (n1 - 0.5) * vec3(0.30, 0.14, 0.24) + max(0.0, n3 - 0.50) * vec3(1.3, 0.75, 0.70) * tooth;
    a *= 0.62; a = mix(a, w, clamp(k.y * (0.35 + 0.9 * near) + k.y * k.y * 0.4, 0.0, 1.0)); a += vec3(0.3, 0.4, 0.9) * near * near * 0.3 * (1.0 - k.y);
    a = mix(a, mix(vec3(0.050, 0.030, 0.150), vec3(0.95, 0.42, 0.36), smoothstep(-0.7, -3.4, z)) + (n1 - 0.5) * vec3(0.10, 0.05, 0.16) + smoothstep(0.62, 0.8, n3) * 0.05 * tooth, hu * 0.92);        // (and then it is quiet: one red thread, a small light far down)
    gl_FragColor = vec4(a, k.x); }`;
const RIVER_F = `#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec2 vU; varying vec3 vW; uniform vec2 on; uniform float hu;` + SKY_GLSL + `
  void main() {
  #include <clipping_planes_fragment>
    float far = length(vW - cameraPosition), e = abs(vU.x), lit = smoothstep(on.x + 0.6, on.x - 0.8, abs(vU.y - 92.0)) * on.y; if (lit < 0.01) discard;
    float s = vU.y * 1.05, q = 0.0; float red = 0.0; vec3 c = mix(vec3(0.012, 0.07, 0.13), vec3(0.02, 0.17, 0.26), texture2D(skN, vec2(vU.x * 0.22, s * 0.05 - skT * 0.05)).r), warm = mix(vec3(0.25, 0.95, 0.90), vec3(0.62, 0.55, 1.0), smoothstep(97.0, 102.0, vU.y)); c = mix(c, vec3(0.05, 0.03, 0.16), smoothstep(97.0, 102.0, vU.y));
    // strands of light, over and under each other as in a braid: they run with the water
    for (int i = 0; i < 5; i++) { float f = float(i), ph = f * 2.399, x = 0.78 * sin(s * (0.62 + 0.05 * mod(f, 3.0)) + ph) * (0.55 + 0.45 * sin(s * 0.21 + f)), w = (0.010 + 0.010 * fract(f * 0.37)) * (i == 2 ? 1.0 - 0.4 * hu : 1.0), d = abs(vU.x - x), run = 0.55 + 0.45 * sin(s * 2.2 - skT * (2.0 + 0.5 * mod(f, 4.0)) + ph * 3.0), core = smoothstep(w * 1.6, w * 0.4, d), halo = exp(-d / (w * 6.0)); if (i == 2) red = clamp(core + halo * 0.6, 0.0, 1.0);
      if (i == 2) core *= 1.0 - 0.55 * hu * smoothstep(0.30, 0.12, abs(fract(s * 1.5 + (vU.x - x) / w * 0.30) - 0.5));        // (in the fall it is the only thing left: a cord, one sees how it is laid)
      vec3 h = i == 2 ? vec3(1.0, 0.16, 0.10) : i == 4 ? vec3(1.0, 0.86, 0.62) : warm; c += h * (core * (0.16 + 0.5 * run) + halo * 0.13 * (0.3 + run)) * (i == 2 ? 1.0 + 0.7 * hu : 1.0 - 0.93 * hu); }
    float sp = texture2D(skN, vec2(vU.x * 2.2, s * 0.35 - skT * 0.22)).b; c += warm * smoothstep(0.74, 0.86, sp) * 0.5 * (1.0 - hu); c = mix(c, c * vec3(0.8, 0.5, 0.75), hu);
    float edge = 1.0 - smoothstep(0.70, 1.0, e + 0.10 * sin(s * 3.0) * sin(s * 1.3)); gl_FragColor = vec4(c, edge * lit * mix(1.0, red, 0.92 * hu) * (1.0 - smoothstep(38.0, 74.0, far))); }`;
export function* cave(W) {
  const r = rng(88), L = midline(B0, B1, { w: 4 });
  way(W, B0 - 2, EDGE - 0.4, { kind: 'rock', y: 0.06, glow: 0.12 }); way(W, EDGE - 0.4, B1 + 0.4, { kind: 'light', y: 0.06 });        // (over the edge there is no ground: only the light the steps stand on)
  // ---- the floor: wet rock, which breaks off where the river goes over the edge
  const brk = (x, z) => { const q = L.loc(x, z); return q.b + 0.5 * Math.sin(q.r * 0.7) + 0.3 * Math.sin(q.r * 1.9) + Math.abs(q.r) * 0.02 > EDGE; };
  const c0 = posAt(92), R1 = new THREE.Color(0x6e6a6c), R2 = new THREE.Color(0x3a3c4a), R3 = new THREE.Color(0x8c8074), MOSS = new THREE.Color(0x4c6a4a), tone = (x, z, c, y) => { const q = L.loc(x, z), n = wave(x, z, 0.35, 2); c.copy(R1).lerp(R2, n).lerp(R3, smooth((5 - q.d) / 3) * 0.45).lerp(MOSS, 0.5 * smooth(1 - Math.abs(y - 1.6) / 1.4) * smooth(wave(x, z, 0.5, 8) * 2 - 0.8)); return c; };
  // the chamber: a floor, and all round it rock that goes up in shelves and leans in
  // (where the ground ends it does not end in an edge: it goes down, further and further, into the chalk)
  const down = (q) => -26 * Math.max(0, (q.b + 0.45 * Math.sin(q.r * 0.7) + 0.2 * Math.sin(q.r * 1.9) - 94.6) / 2) ** 2.2, Hq = (x, z) => { const q = L.loc(x, z), n = wave(x, z, 0.23, 1), m = wave(x, z, 0.7, 5), a = q.d - 9.5 - 3.5 * n; if (a < 0) return down(q) + 0.35 * smooth((q.d - 5) / 4) * m; const t = a / 7, st = Math.floor(t * 3 + m) / 3; return down(q) + 0.35 * m + (13 * smooth(0.45 * t + 0.55 * st) + 2.2 * (m - 0.5) * smooth(t) + 5 * smooth((a - 9) / 14)) * smooth((EDGE - 0.7 - q.b) / 1.8); };
  sheet(W, { x0: c0.x - 56, z0: c0.z - 56, w: 112, d: 112, step: 1.0, h: Hq, tone, hole: brk, name: 'cave rock', shadow: true, paint: `{ float n = gN(p * 0.8) * 0.5 + gN(p * 2.3) * 0.3 + gN(p * 7.0) * 0.2 * fine, y = vGp.y, bed = gN(vec2(y * 1.6 + 0.5 * n, 3.0)) * 0.6 + gN(vec2(y * 5.0 + n, 9.0)) * 0.4; float up = smoothstep(0.4, 1.4, y); c *= mix(0.72 + 0.5 * n, 0.45 + 0.95 * bed, up); float k = abs(gN(p * 0.45 + 9.0 + y * 0.2) - 0.5); c *= 1.0 - 0.5 * gLine(k, 0.016); rough = 0.55 + 0.4 * n; bump = vec2(gN(p * 1.7) - 0.5, gN(p * 1.7 + 5.0) - 0.5) * 0.4; }` }); yield;
  for (let i = 0; i < 34; i++) { const b = 86 + r() * 10.4, s = r() < 0.5 ? -1 : 1, d = 5.2 + r() * 6; W.group([[makeBoulder({ size: 0.4 + r() * 1.0, lies: 'bare', seed: 1 + i % 5 }), 0, 0, r() * TAU]], 0, 0, 0, { spot: L.bank(b, s * d), room: 1.0, reach: 1.5, maybe: true }); } yield;
  // the roots of the tree that stands on the rock (it was seen from outside): they have grown through the roof and down the walls
  { const k = new Kit(14), R9 = rng(41); for (let i = 0; i < 26; i++) { const b = 86.4 + R9() * 6.4, s = i % 2 ? 1 : -1, d0 = 17 + R9() * 5, d1 = 7.6 + R9() * 5, q0 = L.bank(b, s * d0), q1 = L.bank(b + (R9() - 0.5) * 1.6, s * d1), h = 12 + R9() * 4, pts = []; for (let j = 0; j <= 9; j++) { const t = j / 9, x = lerp(q0.x, q1.x, Math.pow(t, 1.6)) + Math.sin(j * 1.3 + i) * 0.45, z = lerp(q0.z, q1.z, Math.pow(t, 1.6)) + Math.cos(j * 1.1 + i * 2) * 0.45, g = Hq(x, z); pts.push([x - c0.x, Math.max(g + 0.16, lerp(h, 0.1, Math.pow(t, 0.8))), z - c0.z]); } const w = 0.12 + R9() * 0.26; k.add(tube(pts, w, 34, 7), [0x7a5e48, 0x6a4e3c, 0x8a6c52][i % 3], WOOD); if (i % 3 === 0) k.add(tube(pts.slice(3).map(([x, y, z], j) => [x + 0.5 + 0.25 * j, y + 0.05, z - 0.3 - 0.2 * j]), w * 0.45, 20, 5), 0x6a4e3c, WOOD); } const o = craft(k.geo(0.1)); o.name = 'roots'; o.userData.hangs = 'from the roof'; W.add(o, c0.x, c0.z); } yield;

  // ---- the river, asleep until the bottles are opened
  const P = [], U = [], I = [], n = 150; for (let i = 0; i <= n; i++) { const b = 86.5 + (B1 + 7 - 86.5) * i / n, w = 6.2 + 1.2 * Math.sin(b * 1.3) + 2.2 * smooth((b - 95) / 4); for (let j = 0; j <= 4; j++) { const u = j / 2 - 1, q = L.bank(b, u * w); P.push(q.x, 0, q.z); U.push(u, b); if (i < n && j < 4) { const k = i * 5 + j; I.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const on = held(new THREE.Vector2(0, 0));
  const hush = held({ value: 0 }); W.each((beat) => { hush.value = smooth((beat - 96.4) / 2.4); }); const river = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, uniforms: { ...skyUniforms(), on: { value: on }, hu: hush }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; varying vec3 vW; void main() { vU = uv; vW = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: RIVER_F })); river.name = 'river of light'; river.frustumCulled = false; river.renderOrder = 1; W.add(river, 0, 0, { y: 0.05 });
  // on the wall behind them, almost gone: somebody painted a star with a tail here, long ago. The water's light finds it
  { const q = L.bank(SAKE + 1.2, -9.4), m = new THREE.MeshBasicMaterial({ map: memory('comet'), transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }), o = mesh(new THREE.PlaneGeometry(8, 6), m, 0, 0, 0, false); o.name = 'old painting'; o.renderOrder = 1; o.rotation.set(-0.5, -PI * 0.62, 0, 'YXZ'); W.add(o, q.x, q.z, { y: 4.2 }); o.rotation.set(-0.5, -PI * 0.62, 0, 'YXZ'); W.at(SAKE + 0.3, () => tween(1.8, t => { m.opacity = 0.06 + 0.6 * ease.inOut(t); })); }
  // the bottles, one on each side: the line passes between them
  const at = posAt(SAKE), dir = at.dir === 'A', a = sake(1), b = sake(2);
  // each on a low block of cut stone with a cup before it and two small flames: somebody comes here once a year
  const altar = (x, z, o, i) => { const k = new Kit(20 + i); k.add(box(3.0, 0.5, 2.4, 0.08), 0x9a958c, 0, 0, 0.25, 0); k.add(box(2.4, 0.4, 1.9, 0.06), 0xb4aea2, 0, 0, 0.7, 0); k.add(lathe([[0, 0], [0.16, 0], [0.28, 0.12], [0.24, 0.14], [0.12, 0.05]], 16), 0xd8301e, GLAZE, 0.75, 0.9, 0.62); for (const s of [-1, 1]) k.add(lathe([[0, 0], [0.13, 0], [0.13, 0.42], [0, 0.42]], 12), 0xf6efe0, PAPER, s * 1.15, 0.5, 0.98); const g = craft(k.geo(0.2, 0.5)); g.name = 'altar'; W.add(g, x, z, { ry: PI * 1.25, solid: [1.6, 1.4] }); W.add(o, x, z, { y: 0.9, ry: PI * 1.25 }); for (const s of [-1, 1]) { const f = glow(0xffb45c, 0.9, 1); f.name = 'flame'; const c = Math.cos(PI * 1.25), n = Math.sin(PI * 1.25); W.add(f, x + c * s * 1.15 + n * 0.98, z - n * s * 1.15 + c * 0.98, { y: 1.12 }); W.each((beat, dt, t) => { f.scale.setScalar(0.9 + 0.12 * Math.sin(t * 9 + s * 2 + i) + 0.06 * Math.sin(t * 23 + i)); }); } W.lamp(x, z, { colour: 0xffa850, reach: 12, k: 1.5, on: true }); };
  altar(at.x + (dir ? 5.2 : -5.2), at.z + (dir ? -5.2 : 5.2), a, 0); altar(at.x + (dir ? -0.4 : 5.8), at.z + (dir ? 5.8 : -0.4), b, 1); for (const o of [a, b]) o.scale.setScalar(0.95);
  W.onTap(SAKE, () => { a.userData.react(); b.userData.react(); on.y = 1; }); W.each((beat) => { on.x = 0.3 + 30 * ease.inOut(clamp((beat - SAKE) / 7.4)); if (beat > 102) on.y = Math.min(on.y, 1 - smooth((beat - 102.4) / 1.4)); }); yield;

  // in the fall the red strand is a real cord, thick, turning as it goes, close beside the line
  { const pts = []; for (let b = 95; b <= 113; b += 0.3) { const q = L.bank(b, -5.2 + 1.6 * Math.sin(b * 0.9)); pts.push([q.x, 1.2 + 1.1 * Math.sin(b * 1.3) - 9 * smooth((96.4 - b) / 1.6), q.z]); } const c = ribbon(pts, { width: 0.42, sway: 0.3, name: 'the cord in the fall' }); W.add(c, 0, 0); W.each((b) => { c.visible = b > 95 && b < 104.2; }); } yield;
  // ---- where one falls: no cave and no sky, a whole round of chalk, drawn outward from the point we fall to. Dark blue
  // at first, then the rose of a morning comes through it from the middle
  { const u = { ...skyUniforms(), hu: hush, k: { value: held(new THREE.Vector2(0, 0)) } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: u, vertexShader: 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: CHALK_F }), o = mesh(new THREE.SphereGeometry(90, 40, 24), m, 0, 0, 0, false);
    o.name = 'chalk'; o.userData.sky = true; o.frustumCulled = false; o.renderOrder = -5; W.add(o); W.each((b, dt, t, head) => { u.k.value.set(smooth((b - 95.2) / 2) * (1 - smooth((b - 102.6) / 1.3)), smooth((b - 99.5) / 3.5)); o.visible = u.k.value.x > 0.003; if (head) o.position.set(head.x, 0, head.z); }); }
  // ---- the fall: pictures out of a life go up past the line, drawn in chalk; a tap lights one
  const pics = [], PL = new THREE.PlaneGeometry(1, 1);
  const C = corners(93.5, B1), all = []; for (let i = 0; i < 6; i++) { const b = 96.8 + i * 1.5, s = i % 2 ? 1 : -1, q = L.bank(b, s * (11.5 + (i * 7 % 3) * 1.5)), k = 8.0 + (i * 3 % 3) * 0.8; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, uniforms: { map: { value: memory(MEMORIES[i % MEMORIES.length]) }, k: { value: 0.32 }, a: { value: 1 } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec2 vU; uniform sampler2D map; uniform float k, a; void main() {\n#include <clipping_planes_fragment>\nvec4 c = texture2D(map, vU); gl_FragColor = vec4(c.rgb * (0.40 + 0.95 * k), c.a * a * (0.55 + 0.45 * k)); }' });
    const o = new THREE.Mesh(PL, m); o.scale.set(k * 1.35, k, 1); o.name = 'memory'; o.renderOrder = 2; W.add(o, q.x, q.z, { y: 0.4 }); o.rotation.set(-0.30, -PI * 0.75 - s * 0.34, 0, 'YXZ'); const st = held({ k: 0.32 }); held(m.uniforms.k); all.push({ o, b, st, u: m.uniforms.k, a: m.uniforms.a, y: 2.6 + (i % 3) * 1.1 }); }
  W.each((beat, dt, t) => { for (const p of all) { p.o.visible = beat > 92.5; p.o.position.y = p.y + (beat - p.b) * 0.55 + 0.2 * Math.sin(t * 0.8 + p.b); p.u.value = p.st.k; p.a.value = 1 - smooth((beat - 96.6 - 1.6 * clamp((p.b - 97) / 9)) / 1.0); } }); yield;
  const air = motes(W, { colour: 0x9ff0f0, seed: 9, size: 0.13, n: 220, drift: [0.1, 2.6, 0.1], op: 0.9, up: 5 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: q.beat < 92 ? 0x7fc8d8 : 0xb0fff4, power: q.beat < 92 ? 0.35 : 0.8, y: 0.08 }), p = all.reduce((a, c) => Math.abs(c.b - q.beat - 1) < Math.abs(a.b - q.beat - 1) ? c : a); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.4, q.z, q.beat < 92 ? 10 : 24); if (q.beat > 93) tween(0.9, t => { p.st.k = Math.max(p.st.k, 0.32 + 0.68 * ease.out(t)); }); }); }
}
