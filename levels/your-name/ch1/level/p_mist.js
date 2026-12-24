// Before the town is awake: a path along the shoulder of a hill, and when nothing is tapped the eyes go up. Down there lies the
// round lake under rose-coloured mist, the sun broken to pieces on it, the lamps of the far shore still lit, beams of light coming
// down aslant. Bright: the water. Quiet: the firs in the mist. One accent: the violet tree on the right.
import * as THREE from 'three';
import { canvasTex, once } from 'models/core.js';
import * as M from 'models/plants.js';
import { shafts } from 'engine/skies.js';
import { sheet, grass, wave, rng, smooth, lerp, corners, posAt, PI, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { swardMat } from 'places/sward.js';
import { paintedTree } from 'places/woods.js';
import { sugi } from 'places/conifers.js';
import { spot, vale } from 'places/vale.js';
import { homes, shore, ground, MAP } from 'places/itomori.js';
import { birds } from 'places/city.js';
import { way } from 'places/way.js';

const S2 = Math.SQRT1_2;
// a bank of mist: a soft heap, thin at the top, gone at its lower edge
const heap = () => once('mistheap', () => canvasTex(256, 128, (g, w, h) => { const r = rng(9); for (let i = 0; i < 120; i++) { const x = w * (0.14 + 0.72 * r()), y = h * (0.42 + 0.3 * r()), R = 12 + r() * 26, l = g.createRadialGradient(x, y, 0, x, y, R); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }));

export function* mist(W, B0, B1) {
  const LOOK = B0 + 2.0;
  // u: metres on along the middle of the picture from where the eyes go up, v: to the right of it
  const O = posAt(LOOK), at = (u, v) => [O.x + (u - v) * S2, O.z + (u + v) * S2], uv = (x, z) => [(x - O.x + z - O.z) * S2, (z - O.z - x + O.x) * S2], r = rng(31);
  // the hill carries the way only as far as it is walked here; then it falls away and the lake lies open
  const WAY = []; for (let b = B0 - 6; b < B1 + 1.7; b += 0.12) { const p = posAt(b); WAY.push([p.x, p.z]); }
  const off = (x, z) => { let d = 1e9; for (const q of WAY) d = Math.min(d, (q[0] - x) ** 2 + (q[1] - z) ** 2); return Math.sqrt(d); };
  // the one Itomori, from high on the hill over the town: the tongue of land on the left, the town under the mist
  const F = yield* spot(O.x, O.z, { s: -96, r: -150, up: 74, off }), DEEP = MAP.lake.y - F.y0;
  const H = (x, z) => { const [u, v] = uv(x, z), g = off(x, z), n = wave(x, z, 0.06, 3), out = Math.max(0, g - 3.2 - 1.2 * n), side = smooth((v - 7) / 15) * (1 - smooth((u - 2 - 0.55 * v) / 24)), down = (-30 * smooth(out / 40) - 2.2 * n * smooth(out / 10)) * (1 - smooth((v + 2) / 9) * (1 - smooth((u - 6 - 0.3 * v) / 16))), up = 9 * smooth(out / 34) * (0.7 + 0.6 * n); return lerp(lerp(down, up, side), F.h(x, z), smooth((g - 34) / 50)); };
  // the slope on the right lies in patches, each of one colour: heather in flower, red leaves, moss, and gold grass nearest to us
  const C = [0x4a7040, 0x7c8a3e, 0xa83248, 0x7a4a86, 0xd8a24c].map(c => new THREE.Color(c)), tone = (x, z, c) => { const [u, v] = uv(x, z), n = wave(x, z, 0.16, 4), h = wave(x, z, 0.19, 11), k = wave(x, z, 0.23, 6), right = smooth((v - 3.5) / 5); c.copy(C[0]).lerp(C[1], smooth(n * 2 - 0.5)); c.lerp(C[2], 0.85 * right * smooth((h - 0.50) * 9)); c.lerp(C[3], 0.85 * right * smooth((k - 0.54) * 9)); return c.lerp(C[4], 0.85 * smooth((n - 0.55 - 0.02 * Math.max(0, u - 4)) * 7) * smooth((v + 1) / 6)); };
  { const [cx, cz] = at(4, 2); sheet(W, { x0: cx - 64, z0: cz - 64, w: 128, d: 128, step: 1.4, h: H, tone, mat: swardMat('', true), name: 'the hill' }); } yield;
  // blades on it, in the colour of the ground under them, longer toward the edges: there they stand against the water
  { const src = [1, 2, 3].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 18 }).children[0]), [cx, cz] = at(12, 4);
    grass(W, src, { x0: cx - 42, z0: cz - 42, w: 84, d: 84, S: 3.2, h: H, kinds: [[1.4, 0.8], [1.5, 1.9], [1.5, 2.8]], bright: 2.0, reach: 70, tone: (x, z, c) => { tone(x, z, c); return c.setRGB(c.r * 1.25, c.g * 0.92, c.b * 1.5); }, keep: (x, z) => { const g = W.gap(x, z); if (g < 1.9 || H(x, z) < -9) return 0; return g < 3.6 ? 1 : g < 6 ? 2 : 3; } }); } yield;
  way(W, B0 - 2.5, B1 + 1.6, { kind: 'earth' });
  // the sun on the water: short strokes of light, close in the middle and fewer outward, each going on and off by itself
  const SUN = at(470, -40), GLINT = `{ vec2 q = vW.xz - vec2(${SUN.map(v => v.toFixed(1)).join(', ')}), u = vec2(q.y - q.x, (q.x + q.y) * 0.8) * ${(S2 / 215).toFixed(5)}; float d = dot(u, u), a = exp(-d * 5.0), b = exp(-d * 1.7), on = 0.0;
      for (int k = 0; k < 2; k++) { vec2 e = u * (k == 0 ? vec2(16.0, 60.0) : vec2(27.0, 95.0)) + float(k) * 0.37; e.x += 6.0 * skHash(vec2(floor(e.y), 3.0)); vec2 i = floor(e), f = abs(fract(e) - 0.5); float h = skHash(i); on += step(1.0 - 0.95 * a - 0.25 * b, skHash(i + floor(skT * 3.0 + h * 7.0))) * (1.0 - smoothstep(0.2 + 0.2 * h, 0.5, f.x)) * (1.0 - smoothstep(0.15, 0.5, f.y)); }
      c = mix(c, vec3(1.0, 0.46, 0.62), 0.34 + 0.34 * b) + mix(vec3(1.5, 0.45, 1.0), vec3(1.6, 1.3, 1.4), a) * (on * 0.85 + 0.10 * a); }`;
  yield* vale(W, F, { h: H, warm: true, span: [B0, B1], air: { clear: 90, reach: 900, most: 0.66, deep: 40, shade: 0.35 }, wat: { deep: 0x8a6cae, clear: 0.5, ripple: 0.03, haze: [300, 1200, 0.5], extra: GLINT } });
  // the lamps of the far shore, of the town below and of the villages up the slopes
  { const V = [], q = rng(5), put = (s, r, y) => { const p = F.rigid(s, r); V.push(p.x, y - F.y0, p.z); }; for (const h of homes()) if (q() < 0.8) put(h.s + (q() - 0.5) * 14, h.r + (q() - 0.5) * 14, h.y + 4); for (let i = 0; i < 260; i++) { const a = -0.1 + q() * 3.2, R = MAP.lake.R + 10 + Math.pow(q(), 1.8) * 90, s = Math.cos(a) * R, r = MAP.lake.r + Math.sin(a) * R; if (shore(s, r) > 4) put(s, r, ground(s, r) + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.5, 1.35, 1.25), size: 5, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: once('lampdot', () => canvasTex(32, 32, (c) => { const l = c.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, '#fff'); l.addColorStop(0.35, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(0, 0, 32, 32); })) })); o.name = 'lamps over there'; o.frustumCulled = false; W.add(o); } yield;

  // ---- trees: firs in the mist below, dark against the water; over there only heads; on the right the violet one
  const fir = [paintedTree('cedar', 1, 13), paintedTree('cedar', 2, 15)], T = [[], [], []];
  for (let i = 0; i < 700; i++) { const u = -30 + r() * 118, v = -84 + r() * 150, [x, z] = at(u, v), y = H(x, z), k = 0.7 + r() * 0.5; if (y > -5 || wave(x, z, 0.07, 5) < 0.42 || y + 14 * k > -3 && v < 22) continue; if (T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 4.6)) || !W.clear(x, z, { hw: 2.6, H: 12 * k, y })) continue; T[i % 2].push([x, y - 0.4, z, r() * TAU, k]); }
  for (let i = 0; i < 2; i++) W.many(fir[i], T[i]); yield;
  // the tall one on the right, violet and rose where the light comes through it, and what stands round its foot
  for (const [u, v, h, wide, colour, seed] of [[23, 27, 23, 8.6, 0x5a3a78, 3], [36, 23, 14, 5.6, 0x7a4474, 2]]) { const [x, z] = at(u, v); W.add(sugi({ seed, height: h, bole: 0.04, wide, colour }), x, z, { y: H(x, z) - 0.5, ry: seed }); } yield;
  const dyed = (o, c) => { o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setRGB(...c); } }); return o; };
  // the slope on the right: heather, red and rust, with gold grass before it
  const A = [[], [], []], put = (n, k, one) => { for (let c = 0; c < n; c++) { const u0 = -12 + r() * 58, v0 = 4 + Math.pow(r(), 0.8) * 26, R = 1.6 + r() * 2.6; for (let i = 0; i < one; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R, [x, z] = at(u0 + Math.cos(a) * q * 1.6, v0 + Math.sin(a) * q); if (W.gap(x, z) < 4.6 || !W.clear(x, z, { hw: 0.5, H: 1 })) continue; A[k].push([x, H(x, z) - 0.12, z, r() * TAU, k < 2 ? 0.55 - 0.3 * q / R + r() * 0.12 : 0.8 + r() * 0.5]); } } };
  put(11, 0, 5); put(6, 1, 4); put(9, 2, 10);
  // gold grass on the shoulder left of the way, where the hill ends and the water begins
  for (let c = 0; c < 9; c++) { const u0 = -4 + c * 3.6 + r() * 2, v0 = -6.5 - r() * 4; for (let i = 0; i < 7; i++) { const [x, z] = at(u0 + (r() - 0.5) * 4, v0 + (r() - 0.5) * 3); if (W.gap(x, z) < 4 || !W.clear(x, z, { hw: 0.5, H: 1.6, y: H(x, z) })) continue; A[2].push([x, H(x, z) - 0.12, z, r() * TAU, 0.7 + r() * 0.5]); } }
  W.many(dyed(M.makeBush({ seed: 2 }), [2.5, 0.52, 0.45]), A[0], { shadow: false }); W.many(dyed(M.makeBush({ seed: 3 }), [1.3, 0.55, 1.5]), A[1], { shadow: false }); W.many(dyed(M.makeSilverGrass({ seed: 1 }), [1.0, 0.80, 0.52]), A[2], { shadow: false }); yield;

  // ---- the mist: banks of it between one row of trees and the next, thickest at the foot of the hill, drifting to the right
  { const L = [], q = rng(12); for (let i = 0; i < 120; i++) { const far = i > 74, u = far ? 90 + 110 * q() : 24 + 56 * q(), v = far ? -190 + 380 * q() : -100 + 150 * q(), [x, z] = at(u, v), y = Math.max(H(x, z), DEEP), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heap(), color: new THREE.Color().setHSL(0.955 + 0.04 * q(), 0.95, 0.70 + 0.08 * q()), transparent: true, opacity: 0.72, depthWrite: false, fog: false })), w = (far ? 90 : 46) + 50 * q(); if (y > -7) continue; s.scale.set(w, w * 0.22, 1); s.name = 'mist'; s.renderOrder = 3; W.add(s, x, z, { y: y + 3 + 4 * q() }); L.push([s, x, z, q() * TAU]); }
    W.each((b, dt, t) => { if (b < B0 - 2 || b > B1 + 2) return; for (const [s, x, z, a] of L) { const d = 5 * Math.sin(t * 0.09 + a); s.position.x = x - d * S2; s.position.z = z + d * S2; } }); }
  // beams from the upper right, wide and rosy
  { const l = [[150, -20, 16], [170, 34, 9], [205, 78, 26], [190, -70, 8], [240, 128, 18]].map(([u, v, w]) => [...at(u, v), w, 190]), o = shafts(l, { colour: 0xffb8c4, op: 0.42, lean: [-0.5, 0.5] }), m = o.children[0].material; W.add(o, 0, 0, { y: DEEP + 2 }); W.each((b) => { m.opacity = 0.42 * (1 - smooth((b - B1 + 1.4) / 1.0)); }); }
  // ---- the answers: the path ahead lights up; when the eyes go up, birds over the lake
  const lit = stretch(W, B0, B1 + 0.1, { colour: 0xffeadc, power: 0.75, half: 0.55 });
  for (const q of corners(B0, B1 + 0.1)) { W.onTap(q.beat, () => { lit.go(q); }); }
  for (const [u, v, n, d] of [[92, -34, 16, 0.2], [100, -20, 12, 0.5]]) { const [x, z] = at(u, v), b = birds(W, x, z, { n, colour: 0x2a2640, seed: n, y: DEEP + 5 }); b.scale.setScalar(2.2); W.at(LOOK + d, () => b.fly()); }
  yield;
}
