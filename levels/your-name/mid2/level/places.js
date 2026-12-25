import * as THREE from 'three';
import { once, canvasTex, tileTex, mesh, rng, held } from 'models/core.js';
import { kumi, LOOM } from 'places/kumi.js';
import { light } from 'places/lights.js';
import { crowd, person } from 'places/folk.js';
import { LIFE } from 'places/size.js';
import { Wood, country, BROAD, CEDAR as CED } from 'places/grove.js';
import { sugi, conifers } from 'places/conifers.js';
import { sheet, wave, smooth, lerp, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { shafts, SKY } from 'engine/skies.js';
import { fleece } from 'engine/clouds.js';
import { rim as crest } from 'places/rim.js';
import { opening } from '../../mid2c/level/lake.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { posAt } from 'engine/path.js';
import { woodFloor } from 'models/woodfloor.js';
import { fern, undergrowth } from 'models/undergrowth.js';
import { rockFinish } from 'models/rocks.js';
import { maple, farMaple, softBough, falling } from 'models/maple.js';
import { wake, MORNING } from './wake.js';
import { K, T, ROOM, WOOD, CEDAR, POOL, wood, rim } from './plan.js';
const at = (b, u = 0, v = 0) => { const p = posAt(b); return [p.x + u, p.z + v]; };

// ---- the red woods. Our eyes look along +x; u from the path into the picture, v along it
const cliff = () => once('mid2 cliff', () => { const m = rockFinish(new THREE.MeshStandardMaterial({ color: 0x8c98a8, vertexColors: true, roughness: 0.9 }), { dust: 0xd8dce0, dustK: 0.35, crack: 0x2c3444, bump: 1.2, size: 7 }); return m; });
const fallMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: { t: SKY.t }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: `varying vec2 vU; uniform float t;\n#include <clipping_planes_pars_fragment>
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() {\n#include <clipping_planes_fragment>\n float d = 1.0 - vU.y, s = n(vec2(vU.x * 16.0, d * 1.2 - t * 0.9)) * 0.6 + n(vec2(vU.x * 46.0, d * 3.0 - t * 2.1)) * 0.4, b = n(vec2(vU.x * 7.0 + 0.8 * n(vec2(d * 3.0, 1.0)), 3.0 + d * 0.8)), e = smoothstep(0.0, 0.10, vU.x) * smoothstep(1.0, 0.90, vU.x); float a = smoothstep(0.42, 0.86, s * 0.55 + b * 0.62) * e * smoothstep(0.0, 0.05, vU.y) * (0.75 + 0.35 * smoothstep(0.5, 1.0, vU.y)); gl_FragColor = vec4(mix(vec3(0.62, 0.76, 0.90), vec3(0.88, 0.94, 1.02), s), a * 0.72); }` });
function* maples(W) {
  const gully = (u, v) => smooth((u - 38) / 16) * smooth((128 - u) / 6) * smooth((15 - Math.abs(v + 9) + 0.05 * (100 - u)) / 6), r = rng(44), Z = WOOD.z, X = WOOD.x, H = (x, z) => { const u = x - X, v = z - Z, n = wave(x, z, 0.06, 3), g = Math.abs(u), up = Math.max(0, u - 4); return (g < 2.6 ? 0 : (u > 0 ? (0.17 * up + 0.20 * Math.max(0, up - 40)) * (0.75 + 0.5 * n) * (1 - 0.96 * gully(u, v)) : -0.10 * Math.max(0, -u - 3)) + 0.25 * n) + 9 * smooth((Math.abs(v + 4) - 22) / 34) * smooth(up / 20); };
  sheet(W, { x0: X - 44, z0: Z - 90, w: 190, d: 180, step: 1.8, h: H, tone: (x, z, c) => c.set(0x8a4a2c).lerp(new THREE.Color(0xc07a34), wave(x, z, 0.2, 5)).lerp(new THREE.Color(0x5a4636), 0.5 * smooth(1.4 - Math.abs(x - X) / 3)), mat: swardMat('', true), name: 'leaves on the ground' }); yield;
  way(W, -2, T.cedar + 0.6, { kind: 'earth' });
  // the rock face, grey and blue: the one cold place in the picture, and the water down it
  { const g = new THREE.PlaneGeometry(84, 44, 120, 80), p = g.attributes.position, c = new Float32Array(p.count * 3), F = (y, z) => { const e = wave(z, y, 0.11, 2), f = wave(z * 1.0, y * 0.5, 0.33, 6); return 7 * smooth((y + 17) / 34) ** 1.5 + 9 * (e - 0.5) + 3.6 * (f - 0.5) + 1.4 * (wave(z, y * 0.6, 0.8, 11) - 0.5) + 14 * smooth((y - 9 - 3 * wave(z, 3, 0.12, 8)) / 9); };
    for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, F(y, z), y, z); const k = 0.6 + 0.6 * wave(z, y, 0.25, 9); c.set([k * 0.82, k * 0.9, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const o = mesh(g, cliff(), 0, 0, 0, false); o.name = 'rock face'; o.receiveShadow = true; W.add(o, X + 100, Z - 7, { y: 13 });
    const f = new THREE.PlaneGeometry(22, 27, 40, 40), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getX(i) + 3, y = q.getY(i) - 2; q.setXYZ(i, F(y, z) - 0.7, y, z); } const w = new THREE.Mesh(f, fallMat()); w.material.side = THREE.DoubleSide; w.name = 'fall'; w.renderOrder = 2; W.add(w, X + 100, Z - 7, { y: 13 }); } yield;
  // trees, layer behind layer: orange on the left, gold and orange to the right and below, wine and red between; dark cedars above the rock
  // nothing may stand before the fall: what grows in the line of sight stays under it
  const air = country(W, { floor: -6, clear: 60, reach: 420, most: 0.55, deep: 20, shade: 0.1 }), D = new Wood(64, 16), P = {}, HUE = { gold: 0.26, orange: 0.46, red: 0.64, wine: 0.92, olive: 0.10 };
  for (let i = 0; i < 2100; i++) { const u = 10 + 100 * r() ** 0.85, v = (r() - 0.5) * (46 + u * 1.15), x = X + u, z = Z + v, y = H(x, z), e = v / (u + 34), sight = 7 + (u + 34) * 0.050, front = e > -0.235 && e < 0.02 && u < 90; let h = (u < 30 ? 6.5 : 9) * (0.8 + 0.5 * r()); if (front && y + h > sight) { h = sight - y; if (h < 4.2) continue; } if (u > 88 && Math.abs(v + 7) < 22) continue;
    const left = e < -0.16, n = wave(x, z, 0.07, 12), set = u > 98 ? (n > 0.55 ? 'olive' : 'red') : left ? (n > 0.66 ? 'red' : 'orange') : n > 0.56 ? 'gold' : n > 0.42 ? 'orange' : n > 0.33 ? 'red' : v > 10 && u < 34 ? 'wine' : 'gold', q = Math.floor(r() * 4); ((P[set] ||= [[], [], [], []])[q]).push([x, y - 0.3, z, 0, h / 7]); }
  for (const [set, L] of Object.entries(P)) for (const [q, l] of L.entries()) if (l.length) W.many(farMaple(q, 7, { hue: HUE[set] }), l, { shadow: false }); yield;
  for (let i = 0; i < 160; i++) { const u = 128 + 40 * r(), v = (r() - 0.5) * 130; D.add(r() < 0.5 ? CED + Math.floor(r() * 4) : BROAD + Math.floor(r() * 5), X + u, 33 + 6 * r(), Z + v, 11 + 4 * r(), [0x4c7a48, 0x6a8f4a, 0x3f6a52][i % 3], { sun: 0.7, sky: 0.8 }); }
  // the slopes on either side of the rock, up to the sky: no bare hill anywhere
  for (let i = 0, q = rng(91); i < 900; i++) { const u = 92 + 53 * q(), v = (q() - 0.5) * 176, c = q(), e = q(), n = wave(X + u, Z + v, 0.07, 12); if (Math.abs(v + 8) < 24 && u < 132) continue; D.add(e < 0.12 ? CED + Math.floor(c * 4) : BROAD + Math.floor(c * 5), X + u, H(X + u, Z + v) - 0.5, Z + v, 9 + 5 * c, e < 0.12 ? 0x3f6a52 : n > 0.6 ? [0xc9822e, 0xd09a3a][i % 2] : n > 0.4 ? [0xb85a2a, 0xc46a30][i % 2] : [0x9a3a2c, 0x7f8a40][i % 2], { sun: 0.8, sky: 0.8 }); }
  W.add(D.group(air, { name: 'red woods' }), 0, 0); yield;
  // the nearest of them leaf by leaf, on both sides of the path; leaves on the way and in the air
  { const M = [[7.0, -15, 1.4, 0.52], [7.5, 9, 1.35, 0.36], [8.5, 21, 1.3, 0.24], [12, -5, 1.0, 0.17], [9, -27, 1.3, 0.62]]; for (const [i, [u, v, k, hue]] of M.entries()) { const x = X + u, z = Z + v; W.add(maple({ seed: 3 + i, height: 7, hue, wide: 5 }), x, z, { y: H(x, z) - 0.1, s: k }); } yield;
    falling(W, X + 6, Z, { wide: 40, high: 13, n: 90, hue: 0.5 }); } yield;
  // the boughs before the lens, dark against the light: from the upper edge, and a clump of wine red low on the right
  { const B = [[-28.6, 9.05, -2.4, 1.9, 1.7, 0.90, 1], [-28.3, 9.15, -1.2, 1.2, 1.9, 0.80, 2], [-28.7, 9.05, 0.3, -1.3, 1.8, 0.88, 3], [-28.2, 9.2, 0.9, 1.7, 1.9, 0.82, 4], [-28.6, 9.1, 2.3, 1.4, 2.0, 0.90, 5], [-28.2, 9.25, 2.9, -1.8, 1.6, 0.78, 7], [-28.6, 5.55, 2.5, 1.5, 1.3, 1.0, 6], [-28.3, 5.7, 1.5, -1.5, 1.2, 0.98, 6]];
    for (const [u, y, v, turn, reach, hue, seed] of B) { const o = softBough({ seed, reach, droop: seed === 6 ? -0.35 : 0.42, hue, sun: seed === 6 ? 0.45 : 0.12, until: 12 }), [x, , z] = wood(u, y, v); W.add(o, x, z, { y, ry: turn }); W.each((q, dt, t) => { o.rotation.z = 0.02 * Math.sin(t * 0.7 + seed); }); } } yield;
  { const o = shafts([[X + 30, Z + 10, 7, 60], [X + 44, Z + 24, 5, 60], [X + 22, Z - 2, 4, 50]], { colour: 0xffd8b0, op: 0.30, lean: [0.1, 0.9] }); W.add(o, 0, 0, { y: -2 }); }
  // who goes by, only heads along the lower edge
  crowd(W, [[...at(5.2, 3.3, 3.2), 0, 1, 0, { who: 'schoolF', hair: 'cord', pose: 'walk', trim: 0xd23a26 }], [...at(5.2, 3.1, 0.4), 0, 1, 0, { who: 'oldF', pose: 'walk' }], [...at(5.2, 3.6, -1.8), 0, 1, 0, { who: 'kidF', hair: 'tail', pose: 'walk', a: 0xd8b04a }]], { seed: 3 }); yield;
}

// ---- old cedars. Close to the ground; the two in front wear a rope of rice straw with folded paper, behind them the wood stands stem by stem
const straw = () => new THREE.MeshStandardMaterial({ color: 0xd6c8a4, roughness: 0.95, emissive: 0x6a5a40, emissiveIntensity: 0.25 }), paper = () => new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x8090a0, emissiveIntensity: 0.25 });
function rope(R, y, tilt = 0.04) {
  const G = new THREE.Group(), M = straw(), P = paper(); for (let s = 0; s < 3; s++) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const a = i / 90 * TAU, t = a * 13 + s * TAU / 3, q = R + 0.13 + 0.10 * Math.cos(t); return new THREE.Vector3(Math.cos(a) * q, 0.10 * Math.sin(t) - 0.10 * Math.cos(a), Math.sin(a) * q); }), true); G.add(mesh(new THREE.TubeGeometry(c, 420, 0.125, 6, true), M)); }
  for (let i = 0; i < 6; i++) { const a = Math.PI + (i - 2.5) * 0.52, z = new THREE.Shape([[0, 0], [0.16, 0], [0.16, -0.16], [0.26, -0.16], [0.26, -0.36], [0.36, -0.36], [0.36, -0.62], [0.20, -0.62], [0.20, -0.44], [0.10, -0.44], [0.10, -0.24], [0, -0.24]].map(p => new THREE.Vector2(p[0] - 0.18, p[1] - 0.12))), o = mesh(new THREE.ShapeGeometry(z), P); o.position.set(Math.cos(a) * (R + 0.30), -0.02, Math.sin(a) * (R + 0.30)); o.rotation.y = -a + Math.PI / 2; G.add(o); }
  G.position.y = y; G.rotation.z = tilt; const o = new THREE.Group(); o.add(G); o.name = 'straw rope'; return o;
}
function* cedars(W) {
  const r = rng(71), X = CEDAR.x, Z = CEDAR.z, H = (x, z) => 0.5 * (wave(x, z, 0.09, 2) - 0.5) * smooth((Math.abs(x - X) - 2) / 6) - 0.02;
  // moss, fallen twigs, two trodden ways: theirs, and behind it the line's
  const way = (x) => Math.max(smooth(1.5 - Math.abs(x - X + 6.4) / 0.9), smooth(1.7 - Math.abs(x - X) / 1.4)), OLD = [[-18.6, -2.7, 1.12], [-13.6, 9.0, 1.05]], foot = (x, z) => Math.min(...OLD.map(([u, v, g]) => Math.hypot(x - X - u, z - Z - v) - g));
  woodFloor(W, { x0: X - 46, z0: Z - 74, w: 150, d: 148, step: 1.5, h: H, litter: (x, z) => 0.05 + 0.6 * wave(x, z, 0.19, 5), moss: (x, z) => 0.55 + 0.45 * wave(x, z, 0.13, 9), path: (x, z) => 0.8 * way(x), light: (x, z) => 1 - 0.5 * smooth(1 - foot(x, z) / 1.2), size: LIFE, roof: 0.35, name: 'needles and moss' }); yield;
  { const F = [], q = rng(93), beds = Array.from({ length: 74 }, () => [-24 + 40 * q(), -16 + 36 * q(), 1.2 + 2.6 * q()]), open = (u, v) => Math.abs(u + 6.0) > 2.8 && Math.abs(u) > 2.2 && foot(X + u, Z + v) > 0.7 && (u > -20 || Math.abs(v + 1) > 2.2) && u > -25.5;
    for (const [u0, v0, R] of beds) for (let k = 0; k < 7; k++) { const a = q() * TAU, d = R * Math.sqrt(q()), u = u0 + d * Math.cos(a), v = v0 + d * Math.sin(a) * 1.3, z = 0.55 + 0.6 * q() - 0.18 * d / R; if (!open(u, v) || F.some(f => Math.hypot(f[0] - X - u, f[2] - Z - v) < 0.75)) continue; F.push([X + u, H(X + u, Z + v) - 0.03, Z + v, q() * TAU, z * LIFE, Math.floor(q() * 3)]); }
    undergrowth(W, ['lacy', 'sword', 'crown'].map((kind, i) => fern({ seed: i + 1, kind, hue: 0.16, shade: 0.5 })), F, { shadow: true }); yield; }
  // the two old ones
  for (const [i, [u, v, girth, seed]] of [[-18.6, -2.7, 1.12, 5], [-13.6, 9.0, 1.05, 8]].entries()) { const o = sugi({ seed, height: 38, bole: 0.27, girth, wide: 5.2, rich: 1.1 }); W.add(o, X + u, Z + v, { y: H(X + u, Z + v) - 0.1 }); W.add(rope(girth * 0.99, 0, i ? -0.05 : 0.05), X + u, Z + v, { y: 3.5 - 0.25 * i }); } yield;
  // the wood
  const near = [[], [], []], far = [], D = new Wood(90, 26); for (let i = 0; i < 620; i++) { const u = -12 + 100 * r() ** 0.8, v = (r() - 0.5) * (46 + (u + 28) * 1.7); if (Math.abs(u) < 3.4 || u < -4 && Math.abs(v - 3) < 12) continue; const x = X + u, z = Z + v; if ([...near.flat(), ...far].some(p => Math.hypot(p[0] - x, p[2] - z) < 3.5 + u * 0.012)) continue; if (u < 34) near[i % 3].push([x, H(x, z) - 0.1, z, r() * 6, 0.85 + 0.35 * r()]); else far.push([x, 0, z]); }
  for (const [i, L] of near.entries()) { conifers(W, sugi({ seed: 21 + i, height: 27, bole: 0.40, girth: 0.52, wide: 3.1 }), L, { hard: false }); yield; } const air = country(W, { floor: -2, clear: 24, reach: 95, most: 0.92, deep: 6, shade: 0.1 }); for (const [x, , z] of far) D.add(CED + Math.floor(r() * 4), x, H(x, z) - 0.5, z, 26 + 6 * r(), [0x2f6a58, 0x387866, 0x2a5e54][Math.floor(r() * 3)], { sun: 0.6, sky: 0.9, turn: r(), seed: r() }); W.add(D.group(air, { name: 'cedars behind' }), 0, 0); yield;
  { const o = shafts([[X - 4, Z - 12, 3.0, 60], [X + 8, Z - 1, 2.0, 60], [X - 9, Z + 5, 1.6, 60], [X + 3, Z + 15, 2.6, 60]], { colour: 0xd8fff0, op: 0.30, lean: [0.1, 0.75] }); W.add(o, 0, 0, { y: -3 }); }
  // (she carries her grandmother; the little one comes after)
  crowd(W, [[...at(15.2, -6.5, 1.6), 0, 1, 0, { who: 'schoolF', hair: 'cord', trim: 0xd23a26, with: { who: 'oldF', a: 0xb8a0b4, b: 0x6c6478 }, how: 'back', side: 1 }]], { seed: 5 });
  { const o = person({ who: 'kidF', hair: 'tail', pose: 'walk', a: 0xd86a3a, seed: 5 }), y = (z) => H(X - 5.8, z); o.scale.setScalar(LIFE); W.add(o, X - 5.8, Z); W.each((b) => { o.position.z = Z - 2.9 + 1.0 * (b - 12) + 0.35 * Math.sin((b - 12) * 0.8); o.position.y = y(o.position.z); }); } yield;
}

// ---- cords, side by side, each braided its own way, and the light they run into
// one repeat of a braid, painted: threads that cross, each with its own light and shadow
const thread = (g, x0, y0, x1, y1, w, c, up = 0.35) => { g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = 'rgba(40,20,24,.55)'; g.beginPath(); g.moveTo(x0 + 1, y0 + 2); g.lineTo(x1 + 1, y1 + 2); g.stroke(); g.lineWidth = w * 0.86; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineWidth = w * 0.22; g.strokeStyle = `rgba(255,252,236,${up})`; const n = Math.hypot(x1 - x0, y1 - y0) || 1, a = (y1 - y0) / n * w * 0.2, b = -(x1 - x0) / n * w * 0.2; g.beginPath(); g.moveTo(x0 + a, y0 + b); g.lineTo(x1 + a, y1 + b); g.stroke(); };
const PLAITS = {
  bone: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const n = 8, d = h / n; for (let k = -n; k < 2 * n; k++) for (let c = 0; c < 4; c++) { const x = c * w / 4, s = c % 2 ? 1 : -1; thread(g, x + 4, k * d + (s > 0 ? 0 : w / 4), x + w / 4 - 4, k * d + (s > 0 ? w / 4 : 0), d * 0.86, (k + n) % 8 === 5 ? B : A); } },
  wave: (A, B, C) => (g, w, h) => { const L = [A, B, C, B]; for (let k = -4; k < 12; k++) { g.fillStyle = L[(k + 8) % 4]; g.beginPath(); const y = (x) => k * h / 8 + Math.abs((x / w * 3) % 1 - 0.5) * h * 0.30; g.moveTo(0, y(0)); for (let x = 0; x <= w; x += 6) g.lineTo(x, y(x)); g.lineTo(w, h * 2); g.lineTo(0, h * 2); g.fill(); } for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(60,10,16,.20)' : 'rgba(255,240,220,.16)'; g.beginPath(); g.ellipse((i + 0.5) * w / 40, (j + 0.5) * h / 40, w / 90, h / 74, 0.5, 0, 7); g.fill(); } },
  rope: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const r = rng(5); for (let k = -10; k < 26; k++) for (let c = 0; c < 6; c++) { const x = c * w / 6 + (k % 2) * w / 12, y = k * h / 16; thread(g, x, y, x + w / 7, y + h / 9 * (c % 2 ? 1 : -1), h / 30, r() < 0.24 ? B : A, 0.4); } },
  knit: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const n = 14, m = 16; for (let i = 0; i < n; i++) for (let j = -1; j <= m; j++) { const x = (i + 0.5) * w / n, y = (j + (i % 2) * 0.5) * h / m; thread(g, x - w / n * 0.26, y - h / m * 0.26, x + w / n * 0.26, y + h / m * 0.26, h / m * 0.52, (i + j) % 5 === 0 ? B : A, 0.5); } },
  scale: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const n = 5, m = 8; for (let j = -1; j <= m; j++) for (let i = 0; i <= n; i++) { const x = (i + (j % 2) * 0.5) * w / n, y = j * h / m; for (const s of [-1, 1]) { thread(g, x, y, x + s * w / n * 0.46, y + h / m * 0.7, h / m * 0.34, (i * 3 + j + 9) % 4 ? A : B); } } },
};
const CORDS = [ // from the right of the picture to its left: x of its middle, half as wide, pattern, colours, how long one repeat
  [-7.2, 1.9, 'scale', ['#f0dcae', '#e09a3e', '#b8a894'], 3.4], [-4.1, 1.05, 'knit', ['#cfe6c8', '#8cc8b0', '#5a8f7c'], 2.6], [-1.75, 1.15, 'knit', ['#2f8f8c', '#7fc4b4', '#17504f'], 2.0], [-0.42, 0.16, 'rope', ['#b8c83a', '#d8dc6a', '#66781e'], 0.7], [1.15, 1.28, 'bone', ['#f6e4d6', '#d8a24a', '#b06a5c'], 3.2], [3.55, 1.0, 'rope', ['#c8a02c', '#8c6a1c', '#5a4212'], 2.4], [5.5, 0.92, 'wave', ['#8e2430', '#f0dcc0', '#c06a4a'], 2.8], [7.6, 1.05, 'bone', ['#f0c8bc', '#c84e48', '#a04a4a'], 2.6], [9.7, 0.98, 'knit', ['#2a7f86', '#d8c46a', '#144a52'], 2.2], [11.9, 1.1, 'wave', ['#d8b040', '#f4e6c4', '#9a5a2a'], 3.2], [14.2, 1.1, 'bone', ['#e8d0c0', '#5a8f8c', '#8a5a5c'], 2.8], [16.5, 1.1, 'rope', ['#b8604c', '#e8c890', '#5a2420'], 2.4], [18.9, 1.15, 'scale', ['#d8e0c0', '#4a8f8c', '#7a8a70'], 3.0], [21.3, 1.1, 'wave', ['#2a6f78', '#e8d8a8', '#9ac0a8'], 3.0], [23.7, 1.1, 'bone', ['#e0a848', '#a8443c', '#7a4a20'], 2.6], [-10.6, 1.3, 'wave', ['#d8743c', '#f6e4c0', '#a03c2c'], 3.0],
];
function* cords(W) {
  const [X, Z0] = at(T.cords, 0, -26), L = 150, GOLD = { value: new THREE.Color(1.45, 1.02, 0.42) };
  for (const [i, [x, w, kind, C, rep]] of CORDS.entries()) {
    const nx = 14, nz = 60, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, u = g.attributes.uv; for (let k = 0; k < p.count; k++) { const s = p.getX(k) * 2, t = p.getY(k) + 0.5, e = Math.abs(s); u.setXY(k, s * 0.5 + 0.5, t * L / rep); p.setXYZ(k, -s * w * (1 - 0.03 * e ** 6), -0.03 - 0.42 * Math.min(w, 1) * e ** 5, t * L); } g.computeVertexNormals();
    const map = tileTex(512, 512, PLAITS[kind](...C)); map.anisotropy = 16; const m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 0.78 });
    m.onBeforeCompile = (q) => { q.uniforms.gC = GOLD; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 gC;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float d_ = length(vViewPosition), k_ = smoothstep(7.0, 40.0, d_); gl_FragColor.rgb = mix(gl_FragColor.rgb, gC, k_ * (0.55 + 0.45 * k_)) + gC * 0.10 * smoothstep(5.0, 20.0, d_); }'); }; m.customProgramCacheKey = () => 'cord in the light';
    const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'cord ' + i; W.add(o, X + x + 1.75, Z0); if (i % 3 === 2) yield; }
  const back = mesh(new THREE.PlaneGeometry(90, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 1 }), 0, 0, 0, false); back.name = 'under the cords'; W.add(back, X, Z0 + L / 2, { y: -0.75 });
  motes(W, { n: 80, colour: 0xffe6a8, size: 0.07, op: 0.7, seed: 3 }); yield;
}
function* hands(W) { const g = kumi({ from: -5.8, to: 6.5, deep: 3.4 }); g.scale.setScalar(K); W.add(g, ROOM.x, ROOM.z, { ry: Math.PI / 2 }); for (const b of [T.hands + 0.5, T.hands + 1.6, T.hands + 2.7]) W.at(b, () => g.userData.react()); yield; }

// ---- a pool under trees, seen from straight above: their dark shapes and the sky between them lie in it, leaves float, one still comes down
const LOBES = [[0, 1], [0.72, 0.86], [1.36, 0.66], [2.02, 0.40]];
const leafTex = () => once('mid2 leaf', () => canvasTex(256, 256, (g, w) => { g.translate(w / 2, w * 0.60); const R = w * 0.55, P = []; const tip = (a, l, s) => [Math.sin(a) * l * R * s, -Math.cos(a) * l * R]; const L = [...LOBES.slice(1).reverse().map(([a, l]) => [-a, l]), ...LOBES];
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, R * 0.10); L.forEach(([a, l], i) => { const w0 = 0.17 + 0.05 * l, e = (q, d) => [Math.sin(a + d) * l * R * q, -Math.cos(a + d) * l * R * q]; g.lineTo(...e(0.30, -w0 * 1.7)); g.quadraticCurveTo(...e(0.60, -w0 * 1.15), ...e(0.68, -w0 * 0.80)); g.lineTo(...e(0.72, -w0 * 0.55)); g.quadraticCurveTo(...e(0.88, -w0 * 0.28), ...e(1, 0)); g.quadraticCurveTo(...e(0.88, w0 * 0.28), ...e(0.72, w0 * 0.55)); g.lineTo(...e(0.68, w0 * 0.80)); g.quadraticCurveTo(...e(0.60, w0 * 1.15), ...e(0.30, w0 * 1.7)); void i; }); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-atop';
  { const q = g.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, 'rgba(110,60,60,.55)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-w, -w, 2 * w, 2 * w); } g.strokeStyle = 'rgba(110,30,30,.55)'; for (const [a, l] of L) { g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(...tip(a, l * 0.92, 1)); g.stroke(); } g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#d8b0a0'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(4, R * 0.35, -6, R * 0.68); g.stroke(); void P; }));
function* pool(W) {
  const r = rng(12), { x: X, z: Z, leaf: far } = POOL, U = held({ rip: { value: new THREE.Vector4(0, 0, -1, 0) } }), lx = X - far, lz = Z, drop = held({ b: -1 });
  const wm = new THREE.ShaderMaterial({ clipping: true, uniforms: { t: SKY.t, rip: U.rip }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 vP; void main() { vec4 w_ = modelMatrix * vec4(position, 1.0); vP = w_.xz; vec4 mvPosition = viewMatrix * w_; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: `varying vec2 vP; uniform float t; uniform vec4 rip;\n#include <clipping_planes_pars_fragment>
    float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p) { return n(p) * 0.5 + n(p * 2.1 + 7.0) * 0.27 + n(p * 4.3 + 3.0) * 0.15 + n(p * 9.1) * 0.08; }
    void main() {\n#include <clipping_planes_fragment>\n vec2 p = vP + 300.0, q = p; vec2 d = vP - rip.xy; float l = length(d), ring = 0.0, a = 0.0;
      if (rip.z >= 0.0) for (int i = 0; i < 2; i++) { float R = (rip.z - float(i) * 0.55) * 1.85 , w = l - R; if (R > 0.0) { float e = exp(-w * w * 420.0) * exp(-R * 0.22); ring += e * (0.55 + 0.45 * smoothstep(0.25, 0.7, n(vec2(atan(d.y, d.x) * 2.2 + 9.0, float(i) * 5.0 + R * 0.3)))); a += sin(w * 9.0) * exp(-w * w * 4.0) * exp(-R * 0.2); } }
      q += d / max(l, 0.01) * a * 0.10; q += 0.10 * vec2(sin(p.y * 1.7 + t * 0.6) + 0.5 * sin(p.x * 2.9 - t * 0.5), cos(p.x * 1.3 + t * 0.5));
      // the crowns above are dark, the sky between them comes through in patches that run with the ripples; boughs lie across it as long dark strokes
      vec2 s = q * vec2(0.34, 0.62) + vec2(0.35 * n(q * 0.8), 0.0); float f = fb(s * 1.1 + 4.0), g = fb(q * vec2(1.3, 2.4)), sky = smoothstep(0.50, 0.66, f * 0.70 + g * 0.30), hot = smoothstep(0.60, 0.80, f * 0.66 + g * 0.36); float bough = smoothstep(0.045, 0.0, abs(n(q * vec2(0.16, 0.30) + 11.0) - 0.5)) + 0.7 * smoothstep(0.03, 0.0, abs(n(q * vec2(0.42, 0.5) + 31.0) - 0.5));
      vec3 deep = mix(vec3(0.018, 0.032, 0.034), vec3(0.060, 0.062, 0.040), fb(q * 0.7 + 20.0)); deep += vec3(0.06, 0.035, 0.012) * smoothstep(0.55, 0.8, n(q * 1.9 + 50.0));
      vec3 c = mix(deep, mix(vec3(0.13, 0.19, 0.29), vec3(0.30, 0.25, 0.32), n(q * 0.25)), sky * 0.85); c = mix(c, vec3(0.95, 0.93, 1.0), hot * 0.62); c = mix(c, deep * 0.8, clamp(bough, 0.0, 1.0) * 0.75);
      c += ring * vec3(0.55, 0.62, 0.70); gl_FragColor = vec4(c, 1.0); }` });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), wm); water.name = 'pool'; W.add(water, X - 29.2, Z, { y: -0.16 });
  // the bank: worn stones along the way
  { const m = rockFinish(new THREE.MeshStandardMaterial({ color: 0x575a58, roughness: 0.6 }), { dust: 0x4a5a34, dustK: 0.25, crack: 0x23241f, bump: 1, size: 3 }), g = [0, 1, 2, 3].map(i => { const q = rng(60 + i), s = new THREE.Shape(), n = 13; for (let k = 0; k < n; k++) { const a = k / n * TAU, R = 0.80 + 0.22 * q(); s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R * 0.86); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.14, bevelSegments: 3, curveSegments: 2 }).rotateX(-Math.PI / 2); });
    for (let z = -16; z < 17; z += 1.55) for (let x = 0; x < 9; x += 1.62) { const o = mesh(g[Math.floor(r() * 4)], m); o.receiveShadow = true; o.rotation.y = r() * 6; o.scale.set(0.95 + 0.2 * r(), 0.8, 0.95 + 0.2 * r()); o.name = 'stone of the bank'; W.add(o, X - 0.55 + x + 0.35 * (r() - 0.5) + (Math.round(z / 1.55) % 2) * 0.35, Z + z + 0.3 * (r() - 0.5), { y: -0.49 + 0.03 * r() }); }
    const e = mesh(new THREE.PlaneGeometry(14, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2c3220, roughness: 1 }), 0, 0, 0, false); e.receiveShadow = true; e.name = 'moss between'; W.add(e, X + 6.6, Z, { y: -0.13 }); } yield;
  // leaves on the water: they turn a little and drift; a ring that goes by lifts them
  const tex = leafTex(), G = new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), M = [0xd8372c, 0xe2562e, 0xe88a34, 0xecb04a, 0xc83a44, 0xe06a4a].map(c => new THREE.MeshBasicMaterial({ map: tex, color: c, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })), all = [];
  for (let i = 0; i < 260; i++) { const x = X - 1.6 - 14 * r(), z = Z + (r() - 0.5) * 17; if (Math.hypot(x - lx, z - lz) < 1.5 || all.some(a => Math.hypot(a.x - x, a.z - z) < 0.75 + 0.9 * wave(x, z, 0.5, 3))) continue; const o = new THREE.Mesh(G, M[Math.floor(r() * 6)]); o.name = 'leaf on the water'; o.scale.setScalar(0.72 + 0.4 * r()); W.add(o, x, z, { y: -0.12 }); all.push({ o, x, z, a: r() * 6, s: r() * 6 }); }
  const one = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: tex, color: 0xe02a26, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })), sh = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: tex, color: 0x05080a, transparent: true, opacity: 0.45, depthWrite: false })); one.name = 'the leaf'; sh.name = 'its shadow'; W.add(sh, lx, lz, { y: -0.13 }); W.add(one, lx, lz, { y: 2 });
  W.each((b, dt, t) => {
    if (b < T.leaf - 1 || b > T.rim + 1) return; const w = b - (T.ask + 0.18); U.rip.value.set(lx, lz, w, 0);
    for (const a of all) { const d = Math.hypot(a.x - lx, a.z - lz), k = w > 0 ? Math.exp(-((d - w * 1.85) ** 2) * 2) : 0; a.o.position.set(a.x + 0.10 * Math.sin(t * 0.3 + a.s) + (a.x - lx) / d * k * 0.14, -0.12 + 0.05 * k, a.z + 0.08 * Math.cos(t * 0.27 + a.s) + (a.z - lz) / d * k * 0.14); a.o.rotation.y = a.a + 0.16 * Math.sin(t * 0.2 + a.s); }
    const f = Math.max(0, Math.min(1, (b - T.leaf) / (T.ask - 1.2 - T.leaf))), y = lerp(3.4, 0.9, smooth(f)) * (b > T.ask ? Math.max(0, 1 - ((b - T.ask) / 0.18) ** 2) : 1), up = Math.min(1, y / 0.9), spin = t * 0.9 * (b > T.ask ? 0 : 1); one.position.set(lx + 0.35 * up * Math.sin(t * 1.1), y - 0.10, lz + 0.25 * up * Math.cos(t * 0.9)); if (b <= T.ask) drop.b = spin; one.rotation.set(0.28 * up * Math.sin(t * 1.7), drop.b, 0.28 * up * Math.cos(t * 1.4)); sh.position.set(one.position.x - 0.35 * y, -0.13, one.position.z - 0.25 * y); sh.rotation.y = drop.b; sh.scale.setScalar(1 + 0.25 * y); });
  yield;
}

function* top(W) {
  const R = yield* crest(W, T.rim, T.end + 1, { tree: 47, sea: { edge: 60 }, path: 0xc8ab8a }); yield;
  // grandmother in front, the little one, and she who is he: small, on the edge of all that
  crowd(W, [[...at(43.4, 1.0, -1.0), Math.PI / 4, 1, 0, { who: 'oldF', pose: 'walk' }], [...at(42.3, 1.2, -0.8), Math.PI / 4, 1, 0, { who: 'kidF', hair: 'tail', pose: 'walk', a: 0xd86a3a }], [...at(41.3, 0.9, -0.9), Math.PI / 4, 1, 0, { who: 'schoolF', hair: 'cord', pose: 'walk', trim: 0xd23a26 }]], { seed: 8 }); yield;
  // back over the shoulder: the clouds have opened over the valley, and there it lies, one round lake (the same picture as at twilight, mid2c)
  yield* opening(W, R, { rim, from: T.back, to: T.end, which: (b) => b > T.back - 0.1 ? 1 : 0 });
}
await fleece();
const [A0, AF] = light.noon, RED = [{ ...A0, con: 1.2, exposure: 1.1, sat: 1.12, bloom: 0.55, sun: { colour: 0xffe0b0, k: 5.4, x: 22, z: 26, y: 25 }, sky: 0xb0b4dc, ground: 0xb07850, hemi: 0.9, fog: [120, 700], film: { ...A0.film, fleece: 0.62, fleeceTo: 0.87, fleeceAt: [0, 0], cum: 0.12, high: 0.1 } }, { ...AF, shade: [0.96, 0.84, 1.02], leak: 0.12 }];      // (the sky of autumn: small clouds in rows)
const GREEN = [{ ...A0, con: 1.16, exposure: 0.92, sat: 1.05, bloom: 0.6, sun: { colour: 0xffe2b4, k: 3.2, x: 24, z: 14, y: 30 }, sky: 0x9cc4bc, ground: 0x5a5a40, hemi: 1.25, fog: [30, 130], film: { ...A0.film, zen: 0x6fb0a8, mid: 0x9cd2c4, hor: 0xdff2e4, cum: 0, high: 0, deck: 0 } }, { ...AF, shade: [0.74, 0.98, 1.02], leak: 0.06 }];
const GOLD = [{ ...A0, con: 1.12, exposure: 1.0, sat: 1.1, bloom: 0.75, sun: { colour: 0xffe0a0, k: 3.6, x: 14, z: 26, y: 18 }, sky: 0xd8c8b8, ground: 0x9a7858, hemi: 0.9, fog: [60, 200] }, { ...AF, leak: 0.2 }];
const STILL = [{ ...A0, con: 1.1, exposure: 1.0, sat: 1.05, bloom: 0.4, sun: { colour: 0xfff0dc, k: 2.6, x: 16, z: -10, y: 40 }, sky: 0xa8bcd0, ground: 0x5a5a48, hemi: 0.8, fog: [100, 400] }, { ...AF, leak: 0.02 }];
// (a cut is a cut: the camera is somewhere else at once, so nothing may still be on its way in)
const one = (id, from, L, build) => ({ id, from, early: 1e-9, keys: [[from, ...L]], build });
export const PLACES = [one('maples', 0, RED, maples), one('cedars', T.cedar, GREEN, cedars), one('cords', T.cords, GOLD, cords), one('hands', T.hands, LOOM, hands), one('leaf', T.leaf, STILL, pool), one('rim', T.rim, light.noon, top), one('bed', T.wake, MORNING, wake)];
