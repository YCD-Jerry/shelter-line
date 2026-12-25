// Before the town is awake: a path that runs out on a grassy spur, high over the round lake, and when nothing is tapped the eyes go
// up. We look against the light: tall grass and wild flowers stand along the edge with a bright rim, the firs below are dark in the
// mist, the sun lies broken to pieces on the water, the lamps of the far shore are still lit. Bright: the middle of the lake.
// Quiet: the firs. One accent: the red maple on the slope to the right, so near that its boughs reach into the picture.
import * as THREE from 'three';
import { canvasTex, once } from 'models/core.js';
import { maple, falling, under, fallen } from 'models/maple.js';
import { shafts } from 'engine/skies.js';
import { sheet, grass, wave, midline, rng, smooth, lerp, posAt, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { paintedTree } from 'places/woods.js';
import { matsu, farConifer } from 'places/conifers.js';
import { spot, vale } from 'places/vale.js';
import { homes, shore, ground, MAP } from 'places/itomori.js';
import { birds } from 'places/city.js';
import { way } from 'places/way.js';

const S2 = Math.SQRT1_2, upright = () => innerHeight > innerWidth;
// a bank of mist: a soft heap, thin at the top, gone at its lower edge
const heap = () => once('mistheap', () => canvasTex(256, 128, (g, w, h) => { const r = rng(9); for (let i = 0; i < 120; i++) { const x = w * (0.14 + 0.72 * r()), y = h * (0.42 + 0.3 * r()), R = 12 + r() * 26, l = g.createRadialGradient(x, y, 0, x, y, R); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }));

export function* mist(W, B0, B1) {
  const LOOK = B0 + 2.0, END = B1 + 7;
  // u: metres on along the middle of the picture from where the eyes go up, v: to the right of it
  const O = posAt(LOOK), at = (u, v) => [O.x + (u - v) * S2, O.z + (u + v) * S2], uv = (x, z) => [(x - O.x + z - O.z) * S2, (z - O.z - x + O.x) * S2], r = rng(31);
  // The way goes on where it is no longer walked, out to the end of the spur: one sees where it leads
  const WAY = []; for (let b = B0 - 6; b < END; b += 0.12) { const p = posAt(b); WAY.push([p.x, p.z]); }
  const off = (x, z) => { let d = 1e9; for (const q of WAY) d = Math.min(d, (q[0] - x) ** 2 + (q[1] - z) ** 2); return Math.sqrt(d); }, L = midline(B0 - 3, END, { w: 3 });
  // the one Itomori, from high on the hill over the town: the tongue of land on the left, the town under the mist
  const F = yield* spot(O.x, O.z, { s: -96, r: -150, up: 74, off }), DEEP = MAP.lake.y - F.y0;
  // The spur: level as far as the line runs on it, then a dip and a last rise before the lake. On its left it falls away in bays and shoulders, on its right there is a slope, until the lake opens there too
  const H = (x, z) => { const [u] = uv(x, z), { r: s } = L.loc(x, z), n = wave(x, z, 0.06, 3), m = wave(x, z, 0.21, 8), g = off(x, z), bay = 0.5 + 0.5 * Math.sin(u * 0.23 + 0.6 + 0.8 * Math.sin(u * 0.11));
    const crest = -3.2 * smooth((u - 17) / 15) + 1.9 * smooth((u - 32) / 10) - 34 * smooth((u - 45) / 40), down = (o) => 34 * smooth(o / 50) + 1.8 * n * smooth(o / 12), a = Math.max(0, -s - 3.4 - 4.2 * bay - 1.6 * m), b = Math.max(0, s - 4.6 - 1.8 * m - 2.6 * (1 - bay) * smooth((u - 10) / 10)), up = 10.5 * smooth(b / 14) + 0.16 * Math.max(0, b - 10) + 0.7 * (n - 0.5) * smooth(b / 8);
    return lerp(crest + (s < 0 ? -down(a) : lerp(up, -0.85 * down(b), smooth((u - 8) / 24))), F.h(x, z), smooth((g - 34) / 50)); };
  const C = [0x456f3e, 0x7b8a3c, 0x5c8040, 0xa88c48].map(c => new THREE.Color(c)), tone = (x, z, c) => { const n = wave(x, z, 0.16, 4), h = wave(x, z, 0.09, 11), k = wave(x, z, 0.33, 6), s = L.loc(x, z).r; return c.copy(C[0]).lerp(C[1], smooth(n * 2.4 - 0.7)).lerp(C[2], 0.6 * smooth(h * 3 - 1)).lerp(C[3], 0.75 * smooth((k - 0.52) * 5) * smooth((Math.abs(s) - 3) / 4)); };
  { const [cx, cz] = at(8, 2); sheet(W, { x0: cx - 66, z0: cz - 66, w: 132, d: 132, step: 1.4, h: H, tone, mat: swardMat('', true), name: 'the hill' }); } yield;
  way(W, B0 - 2.5, END, { kind: 'earth', h: H });
  // (where the maple stands: on an upright screen further on, where that narrow picture has its edge)
  const NEAR = at(-2, 19), ON = at(13, 12.5), under_ = (x, z) => Math.min(...[NEAR, ON].map(p => Math.hypot(x - p[0], z - p[1])));
  // what grows on it: turf by the way, grass to the knee with asters and cosmos in it, and susuki along the edges, where it stands against the water
  { const [cx, cz] = at(12, 4), G = { x0: cx - 44, z0: cz - 44, w: 88, d: 88, reach: 104, season: 'autumn', h: H, tone, silk: [1.0, 0.74, 0.56] };
    const kind = (x, z) => { const g = W.gap(x, z); if (g < 1.3 || H(x, z) < -19) return 0; const { r: s } = L.loc(x, z), n = wave(x, z, 0.30, 7); return g < 2.8 || under_(x, z) < 4.2 ? 1 : s < -4.4 && n > 0.30 || s > 5 && n > 0.52 ? 3 : 2; };
    grass(W, { ...G, S: 1.4, kinds: ['turf', 'low', ['tall', 0.9]], flowers: { cosmos: 0.22, nokongiku: 0.26 }, keep: kind, name: 'meadow' }); yield; }

  // the sun on the water: a small heart of sparks, fewer and fewer round it; the rest of the lake keeps the rose of the sky
  const sun = { value: new THREE.Vector3() }, WIDE = [...at(470, -40), 1.18], TALL = [...at(470, 78), 1.95], GLINT = `{ vec2 q = vW.xz - gSun.xy, u = vec2(q.y - q.x, q.x + q.y) * ${S2.toFixed(5)}; vec2 h1 = u * vec2(0.0125, 0.0085) * gSun.z; float a = exp(-dot(h1, h1)), b = exp(-dot(u * vec2(0.0045, 0.0033), u * vec2(0.0045, 0.0033))), on = 0.0;
      for (int k = 0; k < 2; k++) { vec2 e = u * (k == 0 ? vec2(0.074, 0.23) : vec2(0.125, 0.38)) + float(k) * 0.37; e.x += 6.0 * skHash(vec2(floor(e.y), 3.0)); vec2 i = floor(e), f = abs(fract(e) - 0.5); float h = skHash(i); on += step(0.985 - 0.72 * a - 0.17 * b, skHash(i + floor(skT * 3.0 + h * 7.0))) * (1.0 - smoothstep(0.2 + 0.2 * h, 0.5, f.x)) * (1.0 - smoothstep(0.15, 0.5, f.y)); }
      c = mix(c, vec3(1.0, 0.46, 0.62), 0.32 + 0.28 * b) + mix(vec3(1.3, 0.42, 0.78), vec3(1.7, 1.20, 1.15), a) * on + vec3(0.30, 0.17, 0.18) * a; }`;
  W.each(() => { sun.value.set(...(upright() ? TALL : WIDE)); });
  const BELOW = [];      // (the valley's own trees are painted for further off: those that stand within ninety metres are planted further down, finer)
  const V = yield* vale(W, F, { h: H, warm: true, span: [B0, B1], open: (x, z) => off(x, z) < 92 && BELOW.push([x, z]) > 0, air: { clear: 90, reach: 900, most: 0.66, deep: 40, shade: 0.35 }, wat: { deep: 0x8a6cae, clear: 0.5, ripple: 0.03, haze: [300, 1200, 0.5], uniforms: { gSun: sun }, extra: GLINT } }); V.lake.material.fragmentShader = 'uniform vec3 gSun;\n' + V.lake.material.fragmentShader;
  // the lamps of the far shore, of the town below and of the villages up the slopes
  { const V = [], q = rng(5), put = (s, r, y) => { const p = F.rigid(s, r); V.push(p.x, y - F.y0, p.z); }; for (const h of homes()) if (q() < 0.8) put(h.s + (q() - 0.5) * 14, h.r + (q() - 0.5) * 14, h.y + 4); for (let i = 0; i < 260; i++) { const a = -0.1 + q() * 3.2, R = MAP.lake.R + 10 + Math.pow(q(), 1.8) * 90, s = Math.cos(a) * R, r = MAP.lake.r + Math.sin(a) * R; if (shore(s, r) > 4) put(s, r, ground(s, r) + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.5, 1.35, 1.25), size: 5, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: once('lampdot', () => canvasTex(32, 32, (c) => { const l = c.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, '#fff'); l.addColorStop(0.35, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(0, 0, 32, 32); })) })); o.name = 'lamps over there'; o.frustumCulled = false; W.add(o); } yield;

  // ---- firs in the mist below, dark against the water; over there only their heads
  const fir = [paintedTree('cedar', 1, 13), paintedTree('cedar', 2, 15)], T = [[], []];
  for (let i = 0; i < 900; i++) { const u = -34 + r() * 140, v = -84 + r() * 150, [x, z] = at(u, v), y = H(x, z), k = 0.7 + r() * 0.5; if (y > -7 || wave(x, z, 0.07, 5) < 0.42 || y + 14 * k > -3 - 0.10 * Math.max(0, u) && v < 26) continue; if (T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 4.6)) || !W.clear(x, z, { hw: 2.6, H: 12 * k, y })) continue; T[i % 2].push([x, y - 0.4, z, r() * TAU, k]); }
  for (let i = 0; i < 2; i++) W.many(fir[i], T[i]);
  // the wood round the foot of the spur: tall cedars, the nearest a frame on the left, none of them higher than the shine on the water
  { const q = rng(17), kinds = [farConifer('sugi', 0, 26), farConifer('sugi', 1, 26)], S = [[], []]; for (const [X, Z] of BELOW) { const a = q(), t = q() * TAU, [w, v] = uv(X, Z), u = w - 7, [x, z] = at(u, v), y = H(x, z); let k = 0.84 + 0.40 * q(); if (y < DEEP + 1.5) continue; while (k > 0.45 && (y + 26 * k > (v > -20 ? -6 - 0.14 * Math.max(0, u) : 1.5 - 0.17 * Math.max(0, u - 14)) || !W.clear(x, z, { hw: 3.6, H: 26 * k, y }))) k *= 0.86; if (k > 0.45) S[a < 0.5 ? 0 : 1].push([x, y - 0.4, z, t, k]); } kinds.forEach((o, i) => W.many(o, S[i], { shadow: false })); } yield;
  // on the last rise a pine, bent toward the lake, dark before its light: the path leads the eye there
  { const [x, z] = at(41, -10.5); const pine = matsu({ seed: 4, height: 10, kind: 'red', lean: 0.7, wide: 5.4 }); pine.traverse(o => { o.castShadow = false; }); W.add(pine, x, z, { y: H(x, z) - 0.2, ry: 0.4 }); }
  // the maple, and its leaves on the turf round its foot and in the air
  { const tree = maple({ seed: 9, height: 15, wide: 8.6, stems: 3, bole: 0.15, lean: 0.45, hue: 0.74, leaf: { own: 0.52, light: [0.56, 1.15, 2.0] } }); W.add(tree, ...NEAR, { y: H(...NEAR) - 0.2, ry: 2.6 }); W.each(() => { const [x, z] = upright() ? ON : NEAR; if (tree.position.x !== x) tree.position.set(x, H(x, z) - 0.2, z); });
    for (const p of [NEAR, ON]) { const lie = fallen(W, { singles: under([[...p, 4.4]], { seed: 4, thick: 5, size: 1.6 }).singles, y: (x, z) => H(x, z) + 0.14, hue: 0.62, seed: 3 }); W.each(() => { for (const o of lie) o.visible = upright() === (p === ON); }); } const [x, z] = at(4, 8); falling(W, x, z, { wide: 40, high: 22, n: 130, hue: 0.62, size: 1.7, seed: 6 }); } yield;

  // ---- the mist: banks of it between one row of trees and the next, thickest at the foot of the hill, drifting to the right
  { const L = [], q = rng(12); for (let i = 0; i < 120; i++) { const far = i > 74, u = far ? 90 + 110 * q() : 24 + 56 * q(), v = far ? -190 + 380 * q() : -100 + 150 * q(), [x, z] = at(u, v), y = Math.max(H(x, z), DEEP), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heap(), color: new THREE.Color().setHSL(0.955 + 0.04 * q(), 0.95, 0.70 + 0.08 * q()), transparent: true, opacity: 0.72, depthWrite: false, fog: false })), w = (far ? 90 : 46) + 50 * q(); if (y > -14) continue; s.scale.set(w, w * 0.22, 1); s.name = 'mist'; s.renderOrder = 3; W.add(s, x, z, { y: y + 3 + 4 * q() }); L.push([s, x, z, q() * TAU]); }
    W.each((b, dt, t) => { if (b < B0 - 2 || b > B1 + 2) return; for (const [s, x, z, a] of L) { const d = 5 * Math.sin(t * 0.09 + a); s.position.x = x - d * S2; s.position.z = z + d * S2; } }); }
  // beams from the upper right, wide and rosy
  { const l = [[150, -20, 16], [170, 34, 9], [205, 78, 26], [190, -70, 8], [240, 128, 18]].map(([u, v, w]) => [...at(u, v), w, 190]), o = shafts(l, { colour: 0xffb8c4, op: 0.24, lean: [-0.5, 0.5] }), m = o.children[0].material; W.add(o, 0, 0, { y: DEEP + 2 }); W.each((b) => { m.opacity = 0.24 * (1 - smooth((b - B1 + 1.4) / 1.0)); }); }
  // ---- when the eyes go up, birds over the lake (every tap sends a breath of wind through the grass: meadow.js)
  for (const [u, v, n, d] of [[92, -34, 16, 0.2], [100, -20, 12, 0.5]]) { const [x, z] = at(u, v), b = birds(W, x, z, { n, colour: 0x2a2640, seed: n, y: DEEP + 5 }); b.scale.setScalar(2.2); W.at(LOOK + d, () => b.fly()); }
  yield;
}
