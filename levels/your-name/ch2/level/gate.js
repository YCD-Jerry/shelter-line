// The old gate among the cedars, and a whole day over it: the first thing one sees of the village. One looks up at it from the
// left below, and the picture stays as it is while noon, evening and deep night go by, without a halt (places/lapse.js).
//
// The line runs on all the while. So the gate, its wall, its lanterns and the wood are a stage of their own that goes along
// with the camera, all but an eighth of the way: they come a little nearer and no more. Only the stones underfoot pass by.
//   yield* gate(W, b0, b1, { k })        k(beat): how much of the day is gone, 0..1 (places/lapse.js)
import * as THREE from 'three';
import { rng, smooth, lerp } from 'models/core.js';
import { oldTorii } from 'places/oldgate.js';
import { oldLantern, dryWall, paleSteps } from 'places/drystone.js';
import * as M from 'models/plants.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { broad } from 'models/broad.js';
import { sugi, farConifer } from 'places/conifers.js';
import { LOOKCFG } from 'engine/look.js';
import { swardMat } from 'places/sward.js';
import { corners, sheet, wave, PI } from 'places/land.js';
import { motes } from 'places/air.js';
import { forecourt } from './forecourt.js';

export const LOWSUN = { az: 54, e: 0.33 };                                // the evening's sun: its azimuth in degrees, the sine of its height
// the sun's way over the day: from high on the left it comes down behind the beam, slower the lower it stands, touches the ridge one sees through the gate and goes down behind it, piece by piece. k 0..1 -> [azimuth, height] in degrees
export const SUNWAY = (k) => [22 + 49 * k, k < 0.7 ? 12 + 50 * (1 - k / 0.82) ** 1.7 : 13.93 - 27 * (k - 0.7)];
const SUNSIZE = 2.4;                                                      // half its width, in degrees: as a long lens sees it
const GOES = 0.88, FV = 1.109, FH = 1.97;                                 // how much of the way the stage goes along; the picture's height and width a metre before the lens
export function* gate(W, B0, B1, { k = () => 0, from = 0, mid = 7.5 } = {}) {
  const r = rng(4), c = poseAt(focusAt(mid, false), 0, mid, false), a = Math.atan2(c.t[0] - c.p[0], c.t[2] - c.p[2]), S = new THREE.Group(), f0 = focusAt(mid, false, {}), o = { x: c.p[0], z: c.p[2] }; S.name = 'the gate and its wood';
  // on the stage: z into the picture, x to the LEFT. at(sx, d): d metres from the lens, sx across the picture (0 left, 1 right)
  const at = (sx, d) => [-(sx - 0.5) * FH * d, d], put = (m, sx, d, y = 0, ry = 0, s = 1) => { const [x, z] = at(sx, d); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); S.add(m); return m; };
  // ---- the gate: the right post nearer than the left one, so that its beams climb to the right
  const R = at(0.635, 84), Q = at(0.375, 126), wide = Math.hypot(R[0] - Q[0], R[1] - Q[1]), turn = Math.atan2(R[1] - Q[1], -(R[0] - Q[0])), high = wide * 0.90, base = 6.4, m = wide / 4.7;
  // (one looks steeply up at it: its posts draw together toward the top, and it leans a little out of the upright, as in a picture taken from the lower left)
  const g = oldTorii({ height: 5, width: 0.94, text: '宮水神社', seed: 3 }); g.traverse(q => { if (!q.isMesh) return; const G = q.geometry = q.geometry.clone(), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.034 * p.getY(i))); G.computeBoundingSphere(); });
  g.position.set((R[0] + Q[0]) / 2, base, (R[1] + Q[1]) / 2); g.rotation.set(0, PI + turn, -0.05, 'YXZ'); g.scale.set(m * 1.05, high / 5, m * 1.4); S.add(g); yield;
  // ---- the pale steps up to it, and the rough wall on the right with the lantern on it. All of it twelve times as large as life
  { const st = paleSteps({ n: 6, w: 7.4, rise: 0.092, tread: 0.30, moss: 0.35, sides: false, seed: 2, colour: 0xc4bccb }); st.scale.setScalar(12); st.position.set(at(0.47, 76)[0], 0, 74); st.rotation.y = PI; st.name = 'steps'; S.add(st);
    const A = at(0.635, 74), B = at(1.14, 56), len = Math.hypot(B[0] - A[0], B[1] - A[1]), w = dryWall({ L: len / 11, h: 1.15, t: 0.8, size: 0.37, round: 0.42, moss: 0.7, grass: 1.1, seed: 4, colour: 0xb8b2a2 }); w.scale.setScalar(11); w.position.set((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2); w.rotation.y = PI - Math.atan2(B[1] - A[1], B[0] - A[0]); w.name = 'rough wall'; S.add(w); }
  put(oldLantern({ height: 2.0, seed: 2, moss: 0.4 }), 0.712, 88, 11.4, 0.3, 11).name = 'lantern'; put(oldLantern({ height: 2.0, seed: 5, moss: 0.6 }), 0.262, 130, base - 3.2, 0.2, 9.5).name = 'lantern'; yield;
  // the ground it all stands on: a bank of grass and fern that rises from the paving, higher at the right behind the wall
  { const e = new THREE.PlaneGeometry(700, 230, 90, 40).rotateX(-PI / 2).translate(0, 0, 200), p = e.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), sx = 0.5 - x / (FH * z), right = smooth((sx - 0.63) / 0.05), side = smooth((0.20 - sx) / 0.06); p.setY(i, -0.6 + (base + 0.4 + 2.2 * side) * smooth((z - (side ? 92 : 97)) / 14) + 6.4 * right * smooth((z - 74 + 40 * Math.max(0, 1 - right)) / 6) + 0.5 * Math.sin(x * 0.21) * Math.sin(z * 0.17)); const v = 0.75 + 0.5 * wave(x, z, 0.12, 3); C[i * 3] = 0.12 * v; C[i * 3 + 1] = 0.22 * v; C[i * 3 + 2] = 0.075 * v; }
    e.setAttribute('color', new THREE.BufferAttribute(C, 3)); e.computeVertexNormals(); const q = new THREE.Mesh(e, swardMat('', false)); q.name = 'bank'; S.add(q); } yield;
  // ---- the wood: tall cedars at the left out of the picture, one behind the gate, lower ones through it, a mountain far off
  const kinds = [1, 2, 3].map(n => sugi({ seed: n, height: 22, bole: 0.06, wide: 4.6, rich: 1.5, colour: 0x33604c })), few = LOOKCFG.phone || LOOKCFG.low, back = [0, 1].map(n => farConifer('sugi', n, 22, { colour: 0x33604c, close: 0.8 })), L = [];
  for (const [sx, d, top] of [[0.14, 150, 0.80], [0.03, 135, 0.62], [0.245, 165, 0.60], [0.31, 200, 0.40], [0.40, 175, 0.62], [0.49, 210, 0.19], [0.565, 220, 0.20], [0.44, 220, 0.24], [0.355, 215, 0.36], [0.20, 190, 0.52], [0.09, 185, 0.66], [0.62, 230, 0.30], [0.70, 200, 0.38], [0.76, 190, 0.46], [0.83, 170, 0.52], [-0.05, 160, 0.72], [0.53, 240, 0.17], [0.27, 230, 0.44], [0.92, 160, 0.56], [1.02, 150, 0.60], [0.66, 215, 0.36], [-0.14, 170, 0.7], [1.12, 160, 0.6], [0.80, 118, 0.56], [0.90, 124, 0.66], [1.0, 116, 0.60], [0.08, 230, 0.56], [0.17, 250, 0.44], [-0.02, 240, 0.60], [0.35, 260, 0.34], [0.46, 270, 0.21], [0.59, 270, 0.22], [0.74, 250, 0.42], [0.88, 230, 0.50], [-0.10, 130, 0.78], [0.205, 210, 0.46]]) L.push([sx, d, top * FV * d / 22]);
  // (the rows at the back are one picture each: a dozen whole cedars one behind the other were half of all that a phone had to paint here)
  L.forEach(([sx, d, s], i) => { put(d >= (few ? 170 : 195) ? back[i % 2].clone() : kinds[i % 3].clone(), sx, d, base - 4, i * 1.9, s).name = 'cedar'; }); yield;
  const low = [1, 2].map(n => M.makeTree({ seed: n, height: 7.6, style: 'round', far: true, leaves: [0x24462e, 0x2c5034, 0x203e2c] })); for (let i = 0; i < 26; i++) { const sx = -0.12 + i * 0.05 + (r() - 0.5) * 0.03, d = 148 + r() * 34; if (sx > 0.42 && sx < 0.60) continue; put(low[i % 2].clone(), sx, d, base - 2, i, (0.10 + 0.06 * r()) * FV * d / 7.6).name = 'undergrowth'; }
  { const n = 60, V = [], I = [], C = []; for (let i = 0; i <= n; i++) { const sx = -0.4 + 1.8 * i / n, h = (0.10 + 0.20 * Math.exp(-(((sx - 0.76) / 0.16) ** 2)) + 0.13 * Math.exp(-(((sx - 0.51) / 0.13) ** 2)) + 0.012 * Math.sin(i * 2.3)) * FV * 420, [x, z] = at(sx, 420); V.push(x, -10, z, x, h, z); C.push(0.20, 0.36, 0.42, 0.22, 0.42, 0.44); if (i < n) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); const h = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); h.name = 'mountain'; S.add(h); }
  // the broad crowns that hang into the upper right corner; long grass and fern before the wall and at the left foot of the bank
  // (their stems stand outside the picture, or in the dark behind the wall)
  [[1.13, 64, 78, 0.4, 8, 4], [1.24, 96, 84, 2.1, 6, 10]].forEach(([sx, d, h, ry, y, seed]) => { put(broad({ kind: 'keyaki', seed, height: 11, hue: 0.26, near: 1e9 }), sx, d, y, ry, h / 11).name = 'broad tree'; });
  const fern = [1, 2].map(n => M.makeBush({ seed: n, leaf: 0x46663a })); for (let i = 0; i < 34; i++) { const right = i > 22, sx = right ? 0.80 + (i - 22) * 0.030 : -0.16 + i * 0.0165, d = right ? 50 - (i - 22) * 0.9 + 3 * r() : 90 + 10 * r(); put(fern[i % 2].clone(), sx, d, right ? -0.5 : 0, i * 2.1, (right ? 2.6 : 3.4) * (0.7 + 0.6 * r())).name = 'fern'; } yield;
  // the light of the day. In the afternoon the sun comes past the beam; in the evening it sinks behind the cedars one sees through the gate (LOWSUN), and fine
  // rays fan out from it through the wood. The two stone lanterns stay dark, as at night in the film
  const ev = { value: 0 }, gone = { value: new THREE.Vector2(0, 1) }, lamp = { a: { value: 0 }, t: { value: 0 } }, lamps = [], panes = []; { const pane = (w, h, uniforms, frag, x, y, d) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 v; void main() { v = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: `#include <clipping_planes_pars_fragment>\nvarying vec2 v; uniform float a, t, fan, low; uniform vec3 col;
      float H(float n) { return fract(sin(n * 12.9898) * 43758.5453); } float ray(float u) { float i = floor(u), f = fract(u); return mix(H(i), H(i + 1.0), f * f * (3.0 - 2.0 * f)); }\n void main() {\n#include <clipping_planes_fragment>\n ${frag} }` })); q.position.set(x, y, d); q.rotation.y = PI; q.name = 'light'; q.renderOrder = 6; q.userData.free = 1; S.add(q); panes.push([q, uniforms.a]); return q; };
    // (one light that goes along with the sun. fan: its rays, which open out below it the lower it stands; the clouds that race past it let through now more, now less)
    const D = 128, lens = { a: { value: 0 }, t: { value: 0 }, fan: { value: 0 }, low: { value: 0 }, col: { value: new THREE.Color() } }, sunset = pane(300, 300, lens, `vec2 q = v * 150.0; float r = length(q), w = atan(q.x, -q.y), far = 20.0 + 46.0 * ray(w * 9.0 + 71.0 + t * 0.7);
      float f = 0.46 * ray(w * 5.0 + 3.0 + t) + 0.32 * ray(w * 13.0 + 40.0 - t * 1.6) + 0.22 * ray(w * 31.0 + 90.0 + t * 2.3); f = f * f * f * 5.0 * exp(-r / far) * smoothstep(3.0, 16.0, r) * mix(1.0, 1.0 - smoothstep(1.3, 2.7, abs(w)), low) * (1.0 - smoothstep(0.6, 1.0, length(v)));
      float g = 0.13 * exp(-r / 30.0); gl_FragColor = vec4(col * (f * fan + g) * a * (1.0 - smoothstep(0.7, 1.0, length(v))), 1.0);`, 0, 0, D), HIGH = new THREE.Color(1.0, 0.92, 0.76), WARM = new THREE.Color(1.0, 0.76, 0.48), RED = new THREE.Color(1.0, 0.46, 0.26);
    // (the sun itself stands behind the ridge: a whole round disc that the mountain covers from below)
    const FAR = 440, SIZE = 110, sol = { a: { value: 1 }, col: { value: new THREE.Color() }, t: { value: 0 } }, orb = pane(SIZE * 2, SIZE * 2, sol, `float r = length(v) * ${SIZE.toFixed(1)}, R = ${(FAR * Math.tan(SUNSIZE * PI / 180)).toFixed(2)}, on = 1.0 - smoothstep(R - 0.7, R + 0.7, r), g = 0.55 * exp(-max(r - R, 0.0) / 9.0) + 0.24 * exp(-max(r - R, 0.0) / 34.0);
      gl_FragColor = vec4(col * (on * 3.0 + (1.0 - on) * g * (1.0 - smoothstep(0.6, 1.0, length(v)))), on) * a;`, 0, 0, FAR); orb.material.blending = THREE.CustomBlending; orb.material.blendSrc = THREE.OneFactor; orb.material.blendDst = THREE.OneMinusSrcAlphaFactor; orb.renderOrder = 1; orb.name = 'the sun';
    // (the lanterns: a light that thins out far into the dark)
    const lit = []; S.traverse(m => { if (m.userData.light) lit.push([m, m.children.find(q => q.isSprite)]); }); for (const [m] of lit) lamps.push([m.position.x, m.position.y + 1.39 / 2.1 * 2.0 * m.scale.x, m.position.z]) && pane(56, 56, { a: { value: 0 }, t: { value: 0 } }, 'float r = length(v); gl_FragColor = vec4(vec3(1.0, 0.56, 0.24) * a * (0.26 * exp(-r * r * 42.0) + 0.12 * exp(-r * 5.0)) * (1.0 - smoothstep(0.6, 1.0, r)), 1.0);', ...[m.position.x, c.p[1] + (m.position.y + 1.39 / 2.1 * 2.0 * m.scale.x - c.p[1]), m.position.z].map((q, i) => (i === 1 ? c.p[1] : 0) + (q - (i === 1 ? c.p[1] : 0)) * (1 - 8 / m.position.z)));
    const hump = (v, a, b, c, d) => smooth((v - a) / (b - a)) * smooth((d - v) / (d - c));
    W.each((b) => { const v = k(b), [az, el] = SUNWAY(v), off = PI / 2 - a - az * PI / 180, thin = 0.80 + 0.13 * Math.sin(b * 1.9) + 0.07 * Math.sin(b * 4.3 + 1);
      for (const [q, d] of [[sunset, D], [orb, FAR]]) { q.position.x = Math.tan(off) * d; q.position.y = c.p[1] + Math.tan(el * PI / 180) * d / Math.cos(off); } lens.a.value = 0.9 * hump(v, 0.05, 0.25, 0.57, 0.71) * thin; sol.a.value = 1 - smooth((v - 0.78) / 0.08); sol.col.value.copy(HIGH).lerp(WARM, smooth((40 - el) / 18)).lerp(RED, 0.85 * smooth((22 - el) / 6)); lens.low.value = smooth((46 - el) / 24); lens.fan.value = lerp(0.08, 0.26, lens.low.value); lens.t.value = b * 0.30; lens.col.value.copy(HIGH).lerp(WARM, smooth((44 - el) / 20)).lerp(RED, smooth((21 - el) / 10));
      ev.value = hump(v, 0.42, 0.57, 0.63, 0.76); gone.value.set(Math.sin(az * PI / 180), -Math.cos(az * PI / 180)); lamp.a.value = smooth((v - 0.72) / 0.09); for (const [m, halo] of lit) { m.userData.light(0); halo.visible = false; } for (const [q, a] of panes) q.visible = a.value > 0.002; }); }
  S.traverse(m => { if (m.isMesh) { m.castShadow = false; } });
  W.add(S, o.x, o.z, { ry: a }); W.each((b) => { const p = focusAt(Math.max(from, Math.min(b, B1)), false, {}); S.position.x = o.x + (p.x - f0.x) * GOES; S.position.z = o.z + (p.z - f0.z) * GOES; });
  // ---- underfoot: old slabs that moss has taken half back, water in their hollows, and the pale way through them
  const uK = { value: 0 }; W.each((b) => { uK.value = k(b); });
  yield* forecourt(W, B0, B1, { a, stage: S, feet: [R, Q], gate: { base, up: high / 5, wide: m * 1.05 }, trees: L.map(([sx, d, s]) => [sx, s * 22 / (FV * d)]), fh: FH, fv: FV, lamps, day: uK, ev, lamp: lamp.a, low: LOWSUN, side: gone, p0: focusAt((B0 + B1) / 2, false, {}) });
  const air = motes(W, { colour: 0xfff0c8, seed: 3, size: 0.09, op: 0.6 }); for (const q of corners(B0, B1)) W.onTap(q.beat, () => { const p = q.ahead(3); air.burst(p.x, 0.5, p.z, 7); });
}
