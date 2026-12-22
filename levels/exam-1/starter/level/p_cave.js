// Inside the rock, and then back through time. Two small bottles stand beside the way, a red cord round their necks; what is
// in them wakes the river, and the river takes the line down through everything it remembers. Bright: the river. Quiet:
// the rock, and after it the dark. One accent: the red cord.
import * as THREE from 'three';
import { Kit, craft, lathe, tube, mesh, tween, ease, held, once, canvasTex, glow, glowTex, GLAZE, CLOTH, PAPER, WOOD } from 'models/core.js';
import { makeBoulder, makeCliff } from 'models/rocks.js';
import { groundMat } from '../engine/ground.js';
import { midline, corners, sheet, ring, rng, wave, clamp, smooth, lerp, posAt, PI, TAU, S2 } from './land.js';
import { SKY_GLSL, skyUniforms } from './sky.js';
import { motes } from './air.js';
import { memory, MEMORIES } from './pastel.js';

const B0 = 88, B1 = 104, SAKE = 92, EDGE = 96.6;
export function sake(seed = 1) {
  const k = new Kit(seed), g = new THREE.Group();
  k.add(lathe([[0, 0], [0.62, 0], [0.7, 0.1], [0.84, 0.55], [0.8, 1.0], [0.56, 1.42], [0.34, 1.66], [0.3, 1.95], [0.38, 2.06], [0.3, 2.08], [0.24, 1.98]], 26), 0xf2ece0, GLAZE);
  const cap = new Kit(seed + 1); cap.add(lathe([[0, 0.3], [0.3, 0.26], [0.5, 0.1], [0.56, -0.08], [0.5, -0.1], [0.2, 0.0]], 22), 0xf7f2e8, PAPER);
  for (const y of [1.6, 1.68, 1.76]) k.add(new THREE.TorusGeometry(0.37, 0.05, 7, 22).rotateX(PI / 2), 0xd8301e, CLOTH, 0, y, 0);
  k.add(tube([[0.3, 1.66, 0.22], [0.55, 1.5, 0.45], [0.62, 1.0, 0.72], [0.5, 0.5, 0.95], [0.75, 0.12, 1.25]], 0.05, 18, 6), 0xd8301e, CLOTH); k.add(tube([[0.2, 1.66, 0.3], [0.2, 1.4, 0.62], [0.05, 0.8, 0.86], [-0.2, 0.2, 1.1], [-0.55, 0.1, 1.3]], 0.05, 18, 6), 0xd8301e, CLOTH);
  g.add(craft(k.geo(0.2, 0.5))); const c = craft(cap.geo(0)); c.position.y = 2.1; g.add(c); g.name = 'sake bottle'; g.userData.cap = c; const st = held({ open: false });
  g.userData.react = () => { if (st.open) return; st.open = true; tween(0.9, t => { const q = ease.out(t); c.position.set(0.9 * q, 2.1 + 1.3 * Math.sin(PI * Math.min(1, t * 1.05)) - 1.9 * q * q, 0.8 * q); c.rotation.set(q * 2.6, 0, -q * 1.4); }); };
  return g;
}
const RIVER_F = `#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec2 vU; varying vec3 vW; uniform vec2 on;` + SKY_GLSL + `
  void main() {
  #include <clipping_planes_fragment>
    float e = abs(vU.x), lit = smoothstep(on.x + 0.6, on.x - 0.8, abs(vU.y - 92.0)) * on.y; if (lit < 0.01) discard;
    float s = vU.y * 1.35, n = texture2D(skN, vec2(vU.x * 0.35 + 0.1 * sin(s), s * 0.10 - skT * 0.16)).r, m = texture2D(skN, vec2(vU.x * 1.1, s * 0.27 - skT * 0.3)).b, f = texture2D(skN, vec2(vU.x * 2.4 + n * 0.3, s * 0.34 - skT * 0.44)).r;
    float thread = pow(clamp(1.0 - abs(n - 0.5) * 7.0, 0.0, 1.0), 2.0) + 0.7 * pow(clamp(1.0 - abs(f - 0.5) * 8.0, 0.0, 1.0), 3.0), edge = 1.0 - smoothstep(0.62 + 0.3 * n, 1.0, e);
    vec3 c = mix(vec3(0.02, 0.16, 0.30), vec3(0.05, 0.52, 0.62), n) * 0.9 + vec3(0.35, 1.0, 0.95) * thread * 0.75 + vec3(1.0) * pow(m, 6.0) * 5.0; c = mix(c, c * vec3(1.35, 0.75, 1.5) + vec3(0.10, 0.02, 0.14), smoothstep(97.0, 102.0, vU.y));
    gl_FragColor = vec4(c, edge * lit * (0.86 + 0.14 * thread)); }`;
export function* cave(W) {
  const r = rng(88), L = midline(B0, B1, { w: 4 });
  // ---- the floor: wet rock, which breaks off where the river goes over the edge
  const brk = (x, z) => { const q = L.loc(x, z); return q.b + 0.5 * Math.sin(q.r * 0.7) + 0.3 * Math.sin(q.r * 1.9) + Math.abs(q.r) * 0.02 > EDGE; };
  const c0 = posAt(94), tone = (x, z, c) => { const q = L.loc(x, z); return c.set(0x3f5a6c).lerp(new THREE.Color(0x24384c), wave(x, z, 0.35, 2)).lerp(new THREE.Color(0x5c7a84), smooth((5 - q.d) / 3) * 0.6); };
  const Hq = (x, z) => { const q = L.loc(x, z), a = Math.max(0, q.d - 8); return a * a * 0.02 + 0.8 * smooth(a / 3) * wave(x, z, 0.6, 1); };
  sheet(W, { x0: c0.x - 70, z0: c0.z - 75, w: 110, d: 120, step: 1.5, h: Hq, tone, hole: brk, name: 'cave floor', paint: `{ float n = gN(p * 0.8) * 0.5 + gN(p * 2.3) * 0.3 + gN(p * 7.0) * 0.2 * fine; c *= 0.6 + 0.8 * n; float k = abs(gN(p * 0.45 + 9.0) - 0.5); c *= 1.0 - 0.5 * gLine(k, 0.02); rough = 0.35 + 0.4 * n; bump = vec2(gN(p * 1.7) - 0.5, gN(p * 1.7 + 5.0) - 0.5) * 0.5; }` }); yield;
  // the walls: standing rock close on both sides, stones that broke off at their foot, teeth from the roof at the edge of the picture
  for (let b = 86; b < 97; b += 0.72) for (const s of [-1, 1]) { const q = L.bank(b, s * (13 + r() * 5)), H = 7 + r() * 5; W.group([[makeCliff({ kind: 'columns', width: 7, height: H, depth: 4, lies: 'bare', seed: 1 + Math.floor(r() * 6), colors: {} }), 0, 0, r() * 0.6]], 0, 0, 0, { spot: q, ry: q.ry + (s < 0 ? PI / 2 : -PI / 2), room: 3.4, reach: 3, maybe: true }); } yield;
  for (let i = 0; i < 26; i++) { const b = 87 + r() * 9.4, s = r() < 0.5 ? -1 : 1; W.group([[makeBoulder({ size: 0.5 + r() * 1.1, lies: 'bare', seed: 1 + i % 5 }), 0, 0, r() * TAU]], 0, 0, 0, { spot: L.bank(b, s * (5.5 + r() * 6)), room: 1.2, reach: 1.5, maybe: true }); } yield;

  // ---- the river, asleep until the bottles are opened
  const P = [], U = [], I = [], n = 150; for (let i = 0; i <= n; i++) { const b = 86.5 + (B1 + 7 - 86.5) * i / n, w = 6.2 + 1.2 * Math.sin(b * 1.3) + 2.2 * smooth((b - 95) / 4); for (let j = 0; j <= 4; j++) { const u = j / 2 - 1, q = L.bank(b, u * w); P.push(q.x, 0, q.z); U.push(u, b); if (i < n && j < 4) { const k = i * 5 + j; I.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const on = held(new THREE.Vector2(0, 0));
  const river = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, uniforms: { ...skyUniforms(), on: { value: on } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; varying vec3 vW; void main() { vU = uv; vW = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: RIVER_F })); river.name = 'river of light'; river.frustumCulled = false; river.renderOrder = 1; W.add(river, 0, 0, { y: 0.05 });
  // the bottles, one on each side: the line passes between them
  const at = posAt(SAKE), a = sake(1), b = sake(2), altar = (x, z, o) => { const s = makeBoulder({ size: 1.0, lies: 'moss', seed: 2 }); s.scale.y = 0.55; W.add(s, x, z, { y: -0.2 }); W.add(o, x, z, { y: 0.62, solid: [1.6, 1.6] }); };
  const dir = at.dir === 'A'; altar(at.x + (dir ? 3 : -3), at.z + (dir ? -3 : 3), a); altar(at.x + 3.2, at.z + 3.2, b); for (const o of [a, b]) { o.scale.setScalar(1.25); W.lamp(o.position.x, o.position.z, { colour: 0xffd9a0, reach: 6, k: 0.8, on: true }); }
  W.onTap(SAKE, () => { a.userData.react(); b.userData.react(); on.y = 1; tween(4.2, t => { on.x = 0.3 + 30 * ease.inOut(t); }); }); yield;

  // ---- the fall: pictures out of a life go up past the line, drawn in chalk; a tap lights one
  const pics = [], PL = new THREE.PlaneGeometry(1, 1);
  const C = corners(93.5, B1), all = []; for (let i = 0; i < 15; i++) { const b = 95.6 + i * 0.62, s = i % 2 ? 1 : -1, q = L.bank(b, s * (9.5 + (i * 7 % 5) * 1.1)), k = 6.2 + (i * 3 % 4) * 1.1; if (b > 105) break; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, uniforms: { map: { value: memory(MEMORIES[i % MEMORIES.length]) }, k: { value: 0.32 } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec2 vU; uniform sampler2D map; uniform float k; void main() {\n#include <clipping_planes_fragment>\nvec4 c = texture2D(map, vU); gl_FragColor = vec4(c.rgb * (0.35 + 1.0 * k), c.a * (0.30 + 0.7 * k)); }' });
    const o = new THREE.Mesh(PL, m); o.scale.set(k * 1.35, k, 1); o.name = 'memory'; o.renderOrder = 2; W.add(o, q.x, q.z, { y: 0.4 }); o.rotation.set(-0.55, -PI * 0.75 + s * 0.28, 0, 'YXZ'); const st = held({ k: 0.32 }); held(m.uniforms.k); all.push({ o, b, st, u: m.uniforms.k, y: 0.5 + (i % 3) * 0.9 }); }
  W.each((beat, dt, t) => { for (const p of all) { p.o.visible = beat > 92.5; p.o.position.y = p.y + (beat - p.b) * 0.75 + 0.2 * Math.sin(t * 0.8 + p.b); p.u.value = p.st.k; } }); yield;
  const air = motes(W, { colour: 0x9ff0f0, seed: 9, size: 0.13, n: 220, drift: [0.1, 2.6, 0.1], op: 0.9, up: 5 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: q.beat < 92 ? 0x7fc8d8 : 0xb0fff4, power: q.beat < 92 ? 0.35 : 0.8, y: 0.08 }), p = all.reduce((a, c) => Math.abs(c.b - q.beat - 1) < Math.abs(a.b - q.beat - 1) ? c : a); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.4, q.z, q.beat < 92 ? 10 : 24); if (q.beat > 93) tween(0.9, t => { p.st.k = Math.max(p.st.k, 0.32 + 0.68 * ease.out(t)); }); }); }
}
