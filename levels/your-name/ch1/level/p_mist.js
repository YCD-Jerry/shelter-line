// Before the town is awake: a path along the shoulder of a hill, and when nothing is tapped the eyes go up. Down there lies the
// round lake under rose-coloured mist, the sun broken to pieces on it, the lamps of the far shore still lit, beams of light coming
// down aslant. Bright: the water. Quiet: the firs in the mist. One accent: the violet tree on the right.
import * as THREE from 'three';
import { mesh, canvasTex, once, held } from 'models/core.js';
import * as M from 'models/plants.js';
import { water, shafts, skyUniforms, SKY_GLSL } from 'engine/skies.js';
import { sheet, ring, wave, rng, smooth, lerp, corners, posAt, PI, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { paintedTree } from 'places/woods.js';
import { farTree, farFir, ranges } from 'places/far.js';
import { birds } from 'places/city.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';

const DEEP = -30, RL = 118, S2 = Math.SQRT1_2, CU = 152, CV = -40;
// a bank of mist: a soft heap, thin at the top, gone at its lower edge
const heap = () => once('mistheap', () => canvasTex(256, 128, (g, w, h) => { const r = rng(9); for (let i = 0; i < 120; i++) { const x = w * (0.14 + 0.72 * r()), y = h * (0.42 + 0.3 * r()), R = 12 + r() * 26, l = g.createRadialGradient(x, y, 0, x, y, R); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }));

export function* mist(W, B0, B1) {
  const LOOK = B0 + 2.0;
  // u: metres on along the middle of the picture from where the eyes go up, v: to the right of it
  const O = posAt(LOOK), at = (u, v) => [O.x + (u - v) * S2, O.z + (u + v) * S2], uv = (x, z) => [(x - O.x + z - O.z) * S2, (z - O.z - x + O.x) * S2], r = rng(31);
  const K = at(CU, CV), lake = (x, z) => { const [u, v] = uv(x, z); return Math.hypot((u - CU) * 1.12, (v - CV) * 0.86) - RL - 9 * (wave(x, z, 0.045, 1) - 0.5); };
  // ---- the land: level under the way, on the right the hill goes on up, everywhere else down to the water; round the water, hills
  const H = (x, z) => { const [u, v] = uv(x, z), g = W.gap(x, z), n = wave(x, z, 0.06, 3), m = wave(x, z, 0.02, 6), d = lake(x, z), out = Math.max(0, g - 3.4 - 1.6 * n), side = smooth((v - 6 - 0.10 * u) / 16) * (1 - smooth((u - 34) / 34));
    const down = lerp(0, DEEP + 7 + 9 * wave(x, z, 0.05, 8), smooth(out / 21)), up = 15 * smooth(out / 34) * (0.75 + 0.5 * n);
    let y = lerp(down, up, side); y = lerp(y, DEEP + 6 + 62 * (0.2 + m), smooth((d - 24) / 170) * smooth((u - 200) / 90)); y = lerp(y, DEEP + 16 + 40 * n, smooth((Math.abs(v) - 130) / 80) * (1 - smooth((u - 200) / 90)));
    if (d < 16) y = lerp(DEEP - 0.6, y, smooth((d + 1) / 17)); return d < 0 ? DEEP - 1 : y; };
  const C = [0x4c5634, 0x6a5c3a, 0x9a4838, 0x3e3f4c, 0xcfa258].map(c => new THREE.Color(c)), tone = (x, z, c) => { const [u, v] = uv(x, z), n = wave(x, z, 0.16, 4), h = wave(x, z, 0.09, 11); c.copy(C[0]).lerp(C[1], smooth(n * 2 - 0.5)); if (v > 4) c.lerp(C[2], 0.7 * smooth(h * 3 - 1.5) * smooth((v - 6) / 8)); if (v > 2) c.lerp(C[4], 0.8 * smooth(n * 3 - 1.7)); if (lake(x, z) < 90 && u > 60) c.lerp(C[3], 0.35); return c; };
  { const [cx, cz] = at(4, 2); sheet(W, { x0: cx - 58, z0: cz - 58, w: 116, d: 116, step: 1.3, h: H, tone, mat: swardMat('', true), name: 'the hill' }); yield;
    const [fx, fz] = at(150, 0); sheet(W, { x0: fx - 260, z0: fz - 260, w: 520, d: 520, step: 6, h: (x, z) => H(x, z) - (Math.abs(x - cx) < 53 && Math.abs(z - cz) < 53 ? 2.2 : 0.1), tone, mat: swardMat(), name: 'hills' }); } yield;
  way(W, B0 - 2.5, B1 + 6, { kind: 'earth' });
  W.add(water(520, 520, { deep: 0xb486b4, clear: 0.3, ripple: 0.03, name: 'round lake' }), K[0], K[1], { y: DEEP }); ranges(W, K[0], K[1], DEEP + 6, B0 + 0.2, [[250, 40, 0.5, 2], [300, 64, 0.32, 5], [350, 88, 0.2, 9]], B1); yield;
  // ---- the sun on the water: short strokes of light, close in the middle and fewer outward, each going on and off by itself
  { const g = new THREE.PlaneGeometry(170, 150).rotateX(-PI / 2), m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: skyUniforms(), vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
      fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec2 vU;' + SKY_GLSL + `
      float strokes(vec2 p, vec2 s, float k) { p *= s; float row = floor(p.y); p.x += 0.7 * skHash(vec2(row, 3.0)) * 9.0; vec2 id = vec2(floor(p.x), row), f = fract(p) - 0.5; float h = skHash(id), on = step(k, skHash(id + floor(skT * 3.0 + h * 7.0))); return on * smoothstep(0.5, 0.15, abs(f.x) / (0.4 + 0.6 * h)) * smoothstep(0.5, 0.1, abs(f.y)); }
      void main() {
      #include <clipping_planes_fragment>
      float d = length(vU * vec2(1.0, 0.85)), a = exp(-d * d * 5.0), b = exp(-d * d * 2.4), l = strokes(vU, vec2(11.0, 24.0), 1.0 - 0.98 * a) + 0.8 * strokes(vU + 0.37, vec2(9.0, 21.0), 1.0 - 0.5 * b) * b;
      vec3 c = mix(vec3(1.0, 0.52, 0.86), vec3(1.0, 0.95, 0.96), a) * (l * 7.0 + 1.1 * a + 0.25 * b); gl_FragColor = vec4(c, 1.0) * smoothstep(1.0, 0.75, d); }` }), o = new THREE.Mesh(g, m), [x, z] = at(118, -56); o.name = 'sun on the water'; o.renderOrder = 2; W.add(o, x, z, { y: DEEP + 1.2, ry: -PI * 0.75 }); }
  // the lamps of the far shore, and of the villages up the slopes behind it
  { const V = [], q = rng(5); for (let i = 0; i < 520; i++) { const c = i % 9, a = (c / 8 - 0.5) * 2.1 + (q() - 0.5) * 0.24, R = RL + 12 + Math.pow(q(), 1.6) * 60, [x, z] = at(CU + Math.cos(a) * R / 1.12, CV + Math.sin(a) * R / 0.86); V.push(x, H(x, z) + 2.4, z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.5, 1.35, 1.25), size: 1.25, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: once('lampdot', () => canvasTex(32, 32, (c) => { const l = c.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, '#fff'); l.addColorStop(0.35, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(0, 0, 32, 32); })) })); o.name = 'lamps over there'; W.add(o); } yield;

  // ---- trees: firs in the mist below, dark against the water; over there only heads; on the right the violet one
  const fir = [paintedTree('cedar', 1, 13), paintedTree('cedar', 2, 15), farFir(1)], T = [[], [], []];
  for (let i = 0; i < 1500; i++) { const u = -30 + r() * 118, v = -84 + r() * 150, [x, z] = at(u, v), y = H(x, z), k = 0.7 + r() * 0.5; if (y > -7 || lake(x, z) < 6 || wave(x, z, 0.07, 5) < 0.42 || y + 13 * k > DEEP + 26 + Math.max(0, 40 - u) * 0.3 && v < 22) continue; if (T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 4.6)) || !W.clear(x, z, { hw: 2.6, H: 12 * k, y })) continue; T[i % 2].push([x, y - 0.4, z, r() * TAU, k]); }
  for (let i = 0; i < 2; i++) W.many(fir[i], T[i]); yield;
  const F = [[], [], [], []]; for (let i = 0; i < 3600; i++) { const [x, z] = at(60 + r() * 330, (r() - 0.5) * 460), d = lake(x, z); if (d < 14 || wave(x, z, 0.03, 5) < 0.36 || d < 44 && r() < 0.7) continue; F[Math.floor(r() * 4)].push([x, H(x, z) - 0.4, z, r() * TAU, 0.8 + r() * 0.6]); if (i % 900 === 899) yield; }
  [farTree(1, { hue: 0.62, sat: 0.2, tiny: true }), farTree(2, { hue: 0.7, sat: 0.2, tiny: true }), farFir(2, { tiny: true }), farFir(3, { tiny: true })].forEach((o, i) => W.many(o, F[i], { shadow: false })); yield;
  const dyed = (o, c) => { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setRGB(...c); } }); return o; };
  for (const [u, v, h, c] of [[30, 27, 21, [5.0, 0.62, 3.0]], [38, 36, 17, [4.2, 0.8, 1.7]], [22, 40, 19, [3.6, 0.7, 3.4]]]) { const [x, z] = at(u, v); W.add(dyed(paintedTree('cedar', 1 + Math.round(h) % 2, h), c), x, z, { y: H(x, z) - 0.6 }); }
  // the slope on the right: heather, red and rust, with gold grass before it
  const A = [[], [], []], put = (n, k, one) => { for (let c = 0; c < n; c++) { const u0 = -12 + r() * 58, v0 = 4 + Math.pow(r(), 0.8) * 26, R = 1.6 + r() * 2.6; for (let i = 0; i < one; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R, [x, z] = at(u0 + Math.cos(a) * q * 1.6, v0 + Math.sin(a) * q); if (W.gap(x, z) < 4.6 || !W.clear(x, z, { hw: 0.5, H: 1 })) continue; A[k].push([x, H(x, z) - 0.12, z, r() * TAU, k < 2 ? 0.55 - 0.3 * q / R + r() * 0.12 : 0.8 + r() * 0.5]); } } };
  put(9, 0, 4); put(6, 1, 4); put(8, 2, 10);
  W.many(dyed(M.makeBush({ seed: 2 }), [2.5, 0.52, 0.45]), A[0], { shadow: false }); W.many(dyed(M.makeBush({ seed: 3 }), [0.95, 0.62, 0.5]), A[1], { shadow: false }); W.many(M.makeSilverGrass({ seed: 1 }), A[2], { shadow: false }); yield;

  // ---- the mist: banks of it between one row of trees and the next, thickest at the foot of the hill, drifting to the right
  { const L = [], q = rng(12); for (let i = 0; i < 60; i++) { const k = i / 46, u = 26 + 92 * Math.pow(q(), 0.8), v = -100 + 150 * q(), [x, z] = at(u, v), y = Math.max(H(x, z), DEEP), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heap(), color: new THREE.Color().setHSL(0.975 + 0.05 * q(), 0.72, 0.72 + 0.08 * q()), transparent: true, opacity: 0.8, depthWrite: false, fog: false })), w = 46 + 40 * q(); if (y > -9) continue; s.scale.set(w, w * 0.36, 1); s.name = 'mist'; s.renderOrder = 3; W.add(s, x, z, { y: y + 9 + 5 * q() }); L.push([s, x, z, q() * TAU]); }
    W.each((b, dt, t) => { if (b < B0 - 2 || b > B1 + 2) return; for (const [s, x, z, a] of L) { const d = 5 * Math.sin(t * 0.09 + a); s.position.x = x - d * S2; s.position.z = z + d * S2; } }); }
  // beams from the upper right, wide and rosy
  { const l = [[84, 4, 7], [100, 22, 5], [112, 40, 13], [96, -14, 4], [124, 62, 9]].map(([u, v, w]) => [...at(u, v), w, 74]), o = shafts(l, { colour: 0xffc4c0, op: 0.34, lean: [-0.62, 0.62] }); W.add(o, 0, 0, { y: DEEP + 2 }); }
  // ---- the answers: a ring on the path and light things flying up out of the grass; when the eyes go up, birds over the lake
  const air = motes(W, { colour: 0xffd6d0, seed: 6, size: 0.1, n: 190, op: 0.85, drift: [0.4, 0.1, 0.3] });
  for (const q of corners(B0, B1 + 0.1)) { const o = ring(W, q.x, q.z, { R: 5, colour: 0xffd0c0, power: 0.5 }); W.onTap(q.beat, () => { o.go(); const p = q.ahead(2.6); air.burst(p.x, 0.5, p.z, 16); }); }
  for (const [u, v, n, d] of [[92, -34, 16, 0.2], [100, -20, 12, 0.5]]) { const [x, z] = at(u, v), b = birds(W, x, z, { n, colour: 0x2a2640, seed: n, y: DEEP + 5 }); b.scale.setScalar(2.2); W.at(LOOK + d, () => b.fly()); }
  yield;
}
