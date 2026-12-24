// The rim of the crater: a ridge of bare brown rock above the clouds. The way runs along the crest. On the left the mountain
// goes down in gullies into a sea of cloud, on the right into the bowl, green at the bottom, water winding round the rock
// with the tree. The sun stands straight ahead. Nothing grows up here: worn slabs of stone, heaped to both sides, are the edge.
//
//   yield* rim(W, b0, b1, { tree, rain })     tree: which beat the rock with the tree lies beside (the middle)     rain: true
//   The hour comes from the light: gold, twilight, afterglow, festival; with rain: mist (lights.js). Any length: a longer stay, a longer bowl.
//   Gives back { L, H(x, z), C, sea }: L.bank(b, r) for things of your own, how high the ground, where the tree is, the clouds
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import { planesGeo, rockFinish } from 'models/rocks.js';
import { own, ring, wave, rng, clamp, smooth, lerp, PI, TAU, S2 } from './land.js';
import { groundMat } from '../engine/ground.js';
import { SKY, cloudSea, water } from '../engine/skies.js';
import { ranges } from './far.js';
import { shintai } from './shintai.js';
import { motes, rain } from './air.js';
import { way } from './way.js';

const { abs, min, max, hypot, sin, cos, atan2, floor } = Math;
// numbers strung on a line, and a soft curve through them: 0..1
const hash = (i, k) => { const q = sin(i * 127.1 + k * 311.7) * 43758.5453; return q - floor(q); }, line = (x, k) => { const i = floor(x), f = x - i; return lerp(hash(i, k), hash(i + 1, k), f * f * (3 - 2 * f)); };

// ---------------------------------------------------------------- the ground's own paint
// uv: how far along the crest, how far across it (metres), so that whatever the rain has washed runs straight down every wall.
// The vertex colour says which side of a gully we are on; where it is green it is the meadow. Here: finer runnels, rubble
// caught in them, and on the crest itself bare slabs with grit between
const WEATHER = `{ vec3 gn = normalize(cross(dFdx(vGp), dFdy(vGp))); float steep = smoothstep(0.95, 0.78, abs(gn.y)), green = smoothstep(0.02, 0.09, c.g - c.r), near = 1.0 - smoothstep(26.0, 60.0, length(vViewPosition)); vec2 q = vRun;
    // the walls: runnels that join on the way down, dark where the wet stays, the light caught on every rib
    float w1 = gN(vec2(q.x * 0.20 + 40.0, q.y * 0.07 + 40.0)), run = gN(vec2(q.x * 0.62 + 2.6 * w1 + 60.0, q.y * 0.11 + 60.0)), thin = gN(vec2(q.x * 1.9 + 3.0 * w1 + 90.0, q.y * 0.30 + 90.0)), rub = gN(vec2(q.x * 1.1 + 70.0, q.y * 0.9 + 70.0)) * 0.6 + gN(vec2(q.x * 2.9 + 70.0, q.y * 2.3 + 70.0)) * 0.4;
    float l = run * 0.62 + thin * 0.38; vec3 wall = c * mix(vec3(0.60, 0.55, 0.64), vec3(1.26, 1.16, 1.02), smoothstep(0.30, 0.66, l)); wall *= 1.0 + (gN(vec2(q.x * 5.0 + 9.0 * thin + 30.0, q.y * 1.1 + 30.0)) - 0.5) * 0.42 * near; { float th2 = gN(vec2(q.x * 1.9 + 3.0 * w1 + 90.4, q.y * 0.30 + 90.0)), rn2 = gN(vec2(q.x * 0.62 + 2.6 * w1 + 60.25, q.y * 0.11 + 60.0)); vec2 al = normalize(vec2(-gn.z, gn.x) + 1e-4); al *= sign(dot(al, vec2(dFdx(q.x) * dFdx(vGp.x) + dFdy(q.x) * dFdy(vGp.x), dFdx(q.x) * dFdx(vGp.z) + dFdy(q.x) * dFdy(vGp.z)))); bump += al * ((th2 - thin) * 1.5 + (rn2 - run) * 1.8) * steep * (0.25 + 0.75 * near); } { float by = vGp.y * 0.55 + 1.6 * gN(vec2(q.x * 0.05 + 20.0, 5.0)) + 0.5 * gN(vec2(q.x * 0.3 + 20.0, vGp.y * 0.2 + 100.0)) + 200.0, bed = gN(vec2(q.x * 0.03 + 50.0, by * 1.7)), lip = gN(vec2(q.x * 0.09 + 50.0, by * 3.9)); wall *= mix(vec3(0.80, 0.76, 0.84), vec3(1.18, 1.12, 1.03), smoothstep(0.34, 0.64, bed * 0.6 + lip * 0.4)); } float shelf = gN(vec2(q.x * 0.33 + 30.0, vGp.y * 1.3 + 300.0)); wall *= 1.0 - 0.30 * gLine(abs(shelf - 0.5), 0.05) * smoothstep(0.45, 0.6, gN(q * 0.21 + 80.0)) * near; wall *= mix(1.0, 0.70 + 0.5 * smoothstep(0.35, 0.6, rub), smoothstep(0.40, 0.62, gN(vec2(q.x * 0.09 + 20.0, q.y * 0.06 + 20.0))));
    // the crest: grit and bare rock, flat stones lying about on it, close together here, hardly any there
    float patch_ = gN(p * 0.13 + 9.0), grain = gN(p * 5.1) * 0.5 + gN(p * 2.1) * 0.5; vec3 top = c * (0.80 + 0.26 * gN(p * 0.33) + 0.12 * patch_) * mix(1.0, 0.82 + 0.36 * grain, near);
    if (near > 0.01 && steep < 0.99) for (int n = 0; n < 2; n++) { float z = n == 0 ? 0.62 : 1.55; vec2 g = p * z + float(n) * 13.0 + 0.14 * vec2(gN(p * 1.3), gN(p * 1.3 + 17.0)), i = floor(g), f = g - i - 0.5; float id = gH(i + 5.0), t = gH(i + 23.0) * 6.283, size = 0.20 + 0.26 * gH(i + 47.0);
      vec2 o = f - (vec2(gH(i + 3.0), gH(i + 11.0)) - 0.5) * (0.9 - 2.0 * size), k = vec2(cos(t) * o.x + sin(t) * o.y, cos(t) * o.y - sin(t) * o.x) * vec2(1.0, 1.35); float th = atan(k.y, k.x), d = length(k) * (1.0 + 0.10 * cos(th * 5.0 + id * 9.0) + 0.06 * cos(th * 3.0 + id * 20.0)) / size;
      float on = step(id, 0.18 + 0.75 * smoothstep(0.35, 0.68, patch_)) * near; vec3 st = c * mix(vec3(0.92, 0.88, 0.93), vec3(1.22, 1.16, 1.09), gH(i + 71.0)) * (0.90 + 0.20 * grain);
      top *= 1.0 - 0.24 * on * (1.0 - smoothstep(0.98, 1.20, d)); top = mix(top, st, on * (1.0 - smoothstep(0.93, 1.0, d))); bump -= normalize(o + 1e-4) * 0.42 * on * smoothstep(0.62, 0.95, d) * (1.0 - smoothstep(0.98, 1.06, d)) * (1.0 - steep); }
    vec3 g = c * (0.74 + 0.42 * gN(p * 0.19) + 0.30 * gN(p * 0.71)) * mix(vec3(0.78, 0.94, 0.94), vec3(1.16, 1.06, 0.78), gN(p * 0.06));
    c = mix(mix(top, wall, steep), g, green * (1.0 - 0.7 * steep)); rough = 0.95; }`;
// Mist stands at the foot of the walls and creeps over the meadow, lit as the clouds are
const MIST = `{ vec2 mq = vec2((vGp.x - vGp.z) * 0.7071, (vGp.x + vGp.z) * 0.7071 * 0.55 + vGp.y * 1.3) + 700.0; float t1 = gN(mq * 0.045 + vec2(rT * 0.012, 0.0)), a = 0.55 * gN(mq * vec2(0.020, 0.050) + 1.1 * t1 + vec2(rT * 0.010, 3.0)) + 0.28 * gN(mq * vec2(0.055, 0.13) + 1.6 * t1 + vec2(rT * 0.02, 9.0)) + 0.17 * gN(mq * vec2(0.17, 0.34) + 1.2 * t1);
    float k = smoothstep(0.47, 0.84, a) * smoothstep(-14.0, -31.0, vGp.y + 9.0 * t1) * smoothstep(30.0, 90.0, length(vViewPosition)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(rHor, rLit, 0.5), k * rK); }`;
const ground = (wet) => { const m = groundMat(WEATHER, { name: 'weathered', uniforms: { rT: SKY.t, rLit: SKY.lit, rHor: SKY.hor, rK: { value: wet ? 0.8 : 0.6 } } }), base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float rT, rK; uniform vec3 rLit, rHor;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + MIST); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRun = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRun;'); }; return m; };

// ---------------------------------------------------------------- the stones: flat slabs, broken along their beds and worn round
// kind: which one; fine: how many corners round it. Each leans in its own way, so that a heap is a heap
const SLABS = [[0.36, 1.25, 0.9, 0.12], [0.30, 1.05, 1.15, -0.18], [0.44, 1.0, 0.85, 0.24], [0.25, 1.3, 0.8, -0.09], [0.52, 0.9, 0.95, -0.28], [0.33, 1.15, 1.0, 0.36]];
const slabGeo = (kind, fine) => { const r = rng(900 + kind * 17), [h, w, d, lean] = SLABS[kind], pl = [[0.05, 1, 0.04, h], [0, -1, 0, h * 1.1]], n = 6 + kind % 3;
  for (let i = 0; i < n; i++) { const a = (i + 0.5 * r()) / n * TAU, c = cos(a), s = sin(a), R = hypot(c * w, s * d) * (0.88 + 0.2 * r()); pl.push([c, 0.12 * (r() - 0.3), s, R]); if (i % 2) pl.push([c * 0.62, 0.78, s * 0.62, 0.62 * R + 0.60 * h]); }
  const g = planesGeo(pl.map(([x, y, z, q]) => { const l = hypot(x, y, z); return [x / l, y / l, z / l, q / (l > 1.05 || l < 0.95 ? l : 1)]; }), fine, Math.round(fine * 0.6), 20); g.rotateZ(lean).rotateX(lean * 0.6 * (kind % 2 ? 1 : -1)); return g; };
const slab = (kind, fine) => { const o = mesh(once('rimslab' + kind + '.' + fine, () => slabGeo(kind, fine)), once('rimslabmat' + kind % 3, () => rockFinish(new THREE.MeshStandardMaterial({ color: [0xc4ab98, 0xae9a8e, 0xd0b8a2][kind % 3], vertexColors: true, roughness: 0.92 }), { dust: 0xd6bda2, dustK: 0.30, crack: 0x4a3a3c, bump: 0.45, size: 4.6, low: 1.2 }))); o.name = 'stone'; return o; };

export function* rim(world, b0, b1, { tree = (b0 + b1) / 2, rain: wet = false } = {}) {
  const O = own(world, b0, b1, 0), { W, B0, B1, midline, corners, t, u } = O, r = rng(31), L = midline(B0, B1, { w: 5, more: 34 }), MID = (B0 + B1) / 2, RATE = 5.8167, half = (B1 - B0) / 2 * RATE;
  // The bowl is a ring: two straight sides and a round end each, WIDE across to the middle, the middle OFF metres right of the
  // way. Whatever is on the ground is measured along the ring (s, 0 beside the way's middle) and across it (w, 0 at the inner
  // edge, outward positive), so gullies run straight down and the corners of the ground follow them
  const WIDE = 74, OFF = 82, SEG = max(105, half + 38) - WIDE, HALF = 2 * SEG + PI * WIDE, c0 = L.mid(MID);
  // (the middle of the way wanders; near it the crest goes along, further off the ring stands still)
  const N = 2 * Math.ceil((half + 190) / 2), wander = Float32Array.from({ length: N + 1 }, (_, i) => { const m = L.mid(MID + (i - N / 2) * 2 / RATE); return (m.z - c0.z - (m.x - c0.x)) * S2; });
  let k0 = 0, k1 = 0, kn = 0; for (let i = 0; i <= N; i++) { const a = (i - N / 2) * 2; if (abs(a) < half) { k0 += wander[i]; k1 += a * wander[i]; kn += a * a; } } k0 /= half + 1e-6; k1 /= kn || 1; const mean = (a) => k0 + k1 * clamp(a, -half, half), off = (a) => { const q = clamp(a / 2 + N / 2, 0, N - 0.001), i = floor(q); return lerp(wander[i], wander[i + 1], q - i) - mean(a); }, hold = (v) => 1 - smooth((abs(v) - 20) / 78);
  const place = (a, q) => { const m = mean(a), o = off(a); let v = q; for (let i = 0; i < 9; i++) v = q + o * hold(v); v += m; return [c0.x + (a - v) * S2, c0.z + (a + v) * S2]; };
  const find = (x, z) => { const a = (x - c0.x + z - c0.z) * S2, v = (z - c0.z - x + c0.x) * S2 - mean(a); return [a, v - off(a) * hold(v)]; };
  const round = (f) => (s, ...o) => { const e = HALF - 30; if (abs(s) < e) return f(s, ...o); const k = smooth((s > 0 ? s - e : s + HALF + 30) / 60), v = s > 0 ? s : s + 2 * HALF; return lerp(f(v, ...o), f(v - 2 * HALF, ...o), k); };
  const beside = (s) => 1 - smooth((abs(s) - half - 12) / 46), edge = round((s) => lerp(5 * (line(s / 46, 3) - 0.5), 2.4 * (line(s / 11, 4) - 0.5) + 1.2 * (line(s / 4.1, 5) - 0.5), beside(s))), flat = round((s) => lerp(3.4, 16.6, beside(s)) + 2.4 * (line(s / 8, 6) - 0.5) + 1.2 * (line(s / 3.1, 7) - 0.5));
  const toRing = (a, q) => { const c = clamp(a, -SEG, SEG), dx = a - c, dy = q - OFF, R = hypot(dx, dy); let s; if (dx === 0) s = dy < 0 ? a : a < 0 ? -HALF + SEG + a : HALF - SEG - a; else s = Math.sign(dx) * (SEG + WIDE * (atan2(dy, abs(dx)) + PI / 2)); return [s, R - WIDE - edge(s)]; };
  const fromRing = (s, w) => { const R = WIDE + edge(s) + w, k = Math.sign(s) || 1, l = abs(s); if (l <= SEG) return [s, OFF - R]; if (l >= HALF - SEG) return [k * (HALF - l), OFF + R]; const f = (l - SEG) / WIDE - PI / 2; return [k * (SEG + cos(f) * R), OFF + sin(f) * R]; };

  // gullies: how far the wall stands back or comes forward at s; they shift a little on the way down, as water does
  const ridge = (x, k) => { const v = abs(line(x, k) - line(x + 0.5, k + 9)) * 2; return min(1, v); };
  const rib = round((s, d) => { const m = 1.6 * (line(s / 23, 11) - 0.5) * d * 0.16; return 1.25 * (ridge((s + m) / 7.6, 12) - 0.42) + 0.62 * (ridge((s - m) / 3.3, 13) - 0.4) + 0.9 * (line(s / 19, 14) - 0.5); });
  const soft = (a, b) => { const h = clamp(0.5 + (b - a) / 6); return max(0, lerp(b, a, h) - 1.5 * h * (1 - h)); };
  const fall = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 1.75;
  // hard beds stand out of the wall as ledges, soft ones wear back between them: steps, each running a way along the wall and
  // breaking off. The crest itself, away from the path, goes up and down against the sky
  const ledge = round((s, k) => { const q = k * 5.2 + 1.1 * (line(s / 27, 41) - 0.5) + 0.35 * (line(s / 7, 42) - 0.5), i = floor(q), f = q - i, hold = smooth((line(s / 13 + i * 7.7, 43) - 0.22) * 4); return (smooth((f - 0.42) / 0.5) - f) / 5.2 * hold * smooth(k * 7) * smooth((1 - k) * 7); });
  const crest = round((s) => (1 - beside(s)) * (9 * (line(s / 37, 44) - 0.35) + 3.4 * (line(s / 12, 45) - 0.5) + 1.3 * (line(s / 4.7, 46) - 0.5)));
  const DEEP = 40, WALL = 31, OUT = 54, DOWN = 47;
  // the meadow at the bottom: the river comes in at one end, parts round the tree and goes out at the other; brooks run to it
  const [tx, tz] = (() => { const c = L.bank(u(tree), OFF - 6); return [c.x, c.z]; })(), [ta, tq] = find(tx, tz);
  const RIVER = [[[-34, 5], [-29, -2], [-23, -13], [-12, -22], [2, -25], [15, -20], [24, -9], [30, 3], [39, 9]], [[-29, -2], [-27, 9], [-17, 20], [-2, 24], [13, 22], [23, 14], [30, 3]], [[2, -25], [9, -29], [20, -31], [31, -27]], [[-34, 5], [-40, 14], [-52, 17]], [[39, 9], [47, 19], [60, 22]], [[-23, -13], [-31, -21], [-43, -24], [-58, -23]]], BROAD = [3.4, 1.9, 1.1, 1.0, 1.1, 1.3];
  const brook = (a) => 9 * sin(a / 17) + 5 * sin(a / 7.3 + 1), wet_ = (a, q) => { const x = a - ta, y = q - tq; let d = 99; RIVER.forEach((l, j) => { for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], ex = bx - ax, ey = by - ay, f = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)); d = min(d, hypot(x - ax - ex * f, y - ay - ey * f) - BROAD[j] * (0.55 + 0.95 * line((x + y * 0.6) / 9, 20 + j))); } });
    const l = abs(x) - 34; if (l > 0) d = min(d, abs(y - (x < 0 ? 5 : 9) - (brook(x) - brook(Math.sign(x) * 34)) * smooth(l / 14)) - 2.6 * (0.6 + 0.8 * line(x / 11, 30))); return d + 1.1 * (wave(a, q, 0.42, 3) - 0.5) + 0.5 * (wave(a, q, 1.1, 6) - 0.5); };
  const meadow = (a, q, x, z) => { const d = wet_(a, q), g = 0.35 + 0.9 * wave(x, z, 0.11, 4) + 0.3 * wave(x, z, 0.31, 1); return lerp(-0.9, g, smooth((d + 0.7) / 2.0)); };
  // the lay of the land in the ring's own measure, and what a place is made of: rib, how far down (0..1), inside or out
  const lay = (s, w, a, q, x, z, o) => { const top = flat(s); let y = 0; o.k = 0; o.g = 0; o.rib = 0;
    const gap = abs(q) < 46 ? W.gap(x, z) : 99, keep = gap - 6.2 - 2.4 * line(a / 5 + q / 7, 8);
    if (w < 0) { const d = soft(-w, keep), v = rib(s, d); o.rib = v; const f = d + 3.0 * v * smooth(d / 5) * (1 - smooth((d - 22) / 12)); o.k = fall(f / WALL); o.led = ledge(s, o.k); o.k += 0.9 * o.led; o.g = smooth((d - 25.5 - 3.2 * v - 3 * (line(s / 5, 15) - 0.5)) / 3.5); y = -DEEP * o.k + (d > 24 ? smooth((d - 24) / 8) * meadow(a, q, x, z) : 0); }
    else if (w > top) { const d = soft(w - top, keep), v = rib(s + 400, d); o.rib = v; o.k = fall((d + 2.7 * v * smooth(d / 6)) / OUT); y = -DOWN * o.k; }
    const rough = smooth((gap - 2.6) / 3) * (1 - o.k); return y + (1 - o.k) ** 1.5 * crest(s) + rough * (0.34 * (wave(x, z, 0.62, 2) - 0.42) + 0.22 * (wave(x, z, 1.5, 7) - 0.5)) * (o.g > 0.5 ? 0 : 1); };
  const tmp = {}, H = (x, z) => { const [a, q] = find(x, z), [s, w] = toRing(a, q); return lay(s, w, a, q, x, z, tmp); };

  // ---- the ground: a net whose lines run along the crest and down the gullies, close beside the way, wide on the far side
  const TAN = new THREE.Color(0xe6cda8), BROWN = new THREE.Color(0xb0947e), SHADE = new THREE.Color(0x74606a), CREST = new THREE.Color(0xa2948e), GREEN = new THREE.Color(0x5d7f3e), DARK = new THREE.Color(0x33573f), MUD = new THREE.Color(0x8f8a66), col = new THREE.Color();
  const tone = (s, w, a, q, o) => { col.copy(CREST).lerp(BROWN, 0.4 * line(s / 6 + w * 0.2, 16)); const k = smooth(o.k * 9); if (k > 0) { const v = smooth(o.rib * 0.75 + 0.42); _c.copy(SHADE).lerp(BROWN, smooth(v * 2)).lerp(TAN, smooth(v * 2 - 0.9)); _c.lerp(BROWN, 0.35 * line(s / 31, 17)); col.lerp(_c, k); }
    if (o.g > 0) { const d = wet_(a, q); _c.copy(GREEN).lerp(DARK, clamp(0.85 * smooth((line(a / 9, 18) * 0.5 + line(q / 7, 19) * 0.5 - 0.36) * 4) + 0.5 * smooth(1 - d / 5))).lerp(MUD, 0.55 * smooth(1 - abs(d - 0.2) / 1.0)); col.lerp(_c, o.g); } return col; }, _c = new THREE.Color();
  const mat = ground(wet), net = (P, C, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = 'crater rim'; return o; };
  const RO = [62, 52, 43, 36, 30, 25, 20.5, 16.8, 13.6, 10.8, 8.4, 6.3, 4.5, 3, 1.8, 0.8], RI = [0.6, 1.5, 2.7, 4.1, 5.7, 7.5, 9.5, 11.7, 14, 16.4, 18.8, 21.2, 23.6, 26, 28.5, 31, 33.5, 36, 38.5, 41], RP = 13;
  { const S = []; for (let s = -HALF; s < HALF - 0.4; s += abs(s) < half + 34 ? 1.15 : 2.5) S.push(s); S.push(HALF); const n = RO.length + RP + 1 + RI.length, PATCH = 48;
    for (let i0 = 0; i0 < S.length - 1; i0 += PATCH) { const i1 = min(S.length - 1, i0 + PATCH), P = [], C = [], U = [], I = [], far = 1 - beside(S[i0 + ((i1 - i0) >> 1)]);
      // (one column more at either end, only for the normals, so that no seam shows)
      const col0 = max(0, i0 - 1), col1 = min(S.length - 1, i1 + 1); for (let i = col0; i <= col1; i++) { const s = S[i], top = flat(s); for (let j = 0; j < n; j++) { const w = j < RO.length ? top + RO[j] : j <= RO.length + RP ? top * (1 - (j - RO.length) / RP) : -RI[j - RO.length - RP - 1], [a, q] = fromRing(s, w), [x, z] = place(a, q), o = {}, y = lay(s, w, a, q, x, z, o); P.push(x, y, z); tone(s, w, a, q, o).toArray(C, C.length); U.push(s, w); } }
      for (let i = 0; i < col1 - col0; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; if ((i + j) % 2) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b + 1, b, a, a + 1, b + 1); }
      const o = net(P, C, U, I), K = [], lo = (i0 - col0), hi = lo + (i1 - i0); for (let i = lo; i < hi; i++) for (let j = 0; j < n - 1; j++) K.push(...I.slice((i * (n - 1) + j) * 6, (i * (n - 1) + j) * 6 + 6)); o.geometry.setIndex(K); W.add(o); if (i0 % (PATCH * 3) === 0) yield; } }
  // (the bottom: an even net of its own, finest round the tree)
  { const A = [], q0 = OFF - WIDE + 36, q1 = OFF + WIDE - 36, Q = Array.from({ length: Math.ceil((q1 - q0) / 1.5) + 1 }, (_, i) => q0 + i * 1.5), end = SEG + WIDE - 36; for (let a = -end; a < end;) { A.push(a); a += lerp(1.5, 3.4, smooth((abs(a - ta) - 52) / 60)); } A.push(end); const P = [], C = [], U = [], I = [], m = Q.length;
    for (const a of A) for (const q of Q) { const [x, z] = place(a, q), [s, w] = toRing(a, q), o = {}, y = lay(s, w, a, q, x, z, o); P.push(x, y, z); tone(s, w, a, q, o).toArray(C, C.length); U.push(a, q); }
    const inn = (i, j) => { const [, w] = toRing(A[i], Q[j]); return w < -39.6; }; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < m - 1; j++) if (inn(i, j) || inn(i + 1, j) || inn(i, j + 1) || inn(i + 1, j + 1)) { const a = i * m + j, b = a + m; I.push(a, b + 1, b, a, a + 1, b + 1); } const o = net(P, C, U, I); o.name = 'crater floor'; W.add(o); } yield;
  way(world, b0 - 2, b1 + 1, { kind: 'rock', tint: 0xe2d6c4 });

  // clouds and far mountains go along with whoever walks here: they have no end
  const [cx, cz] = place(0, OFF), lean = hypot(1, k1), ax = [(1 - k1) * S2 / lean, (1 + k1) * S2 / lean], sea = cloudSea(760, { step: 6, high: 11, bowl: { x: cx, z: cz, dx: ax[0], dz: ax[1], wide: WIDE + 3, long: (SEG + WIDE) * lean + 3 } }); sea.material.clipping = false; W.add(sea, c0.x, c0.z, { y: -19 });
  const far = ranges(W, c0.x, c0.z, -8, B0, [[305, 15, 0.62, 2], [345, 25, 0.44, 5], [385, 38, 0.28, 9]], B1);
  W.each((b) => { sea.visible = b > B0 - 2.4 && b < B1 + 1.5; if (!sea.visible) return; const m = L.mid(clamp(b, B0, B1)), g = 6; sea.position.set(Math.round((m.x + 60) / g) * g, -19 - 60 * (1 - clamp((b - B0 + 2.4) / 2.4)) ** 2, Math.round((m.z + 60) / g) * g); for (const o of far) { o.position.x = m.x + 40; o.position.z = m.z + 40; } });

  // the bottom of the bowl: the water stands where the ground is lower, the rock and its tree on dry ground in the middle
  const C = L.bank(u(tree), OFF - 6), size = 2 * (SEG + WIDE) + 10, pond = water(2 * WIDE - 56, size - 56, { deep: 0x2a4a58, clear: 0.10, ripple: 0.015, name: 'crater pond' }); W.add(pond, cx, cz, { y: -40.15, ry: atan2(ax[0], ax[1]) });
  const rock = shintai({ hour: wet ? 'rain' : 'summer' }); rock.scale.setScalar(1.2); W.add(rock, C.x, C.z, { y: H(C.x, C.z) - 0.4 }); yield;

  // the edge: slabs heaped to both sides all along the crest, big ones below, smaller ones on them and in the gaps
  { const level = (x, z, k, most) => hypot(H(x + k, z) - H(x - k, z), H(x, z + k) - H(x, z - k)) / (2 * k) < most;
    const brink = (b, s) => { let d = 6.5; for (; d < 16; d += 0.7) { const q = L.bank(b, s * d); if (H(q.x, q.z) < -0.7) break; } return d; };
    const BIG = SLABS.map(() => []), SMALL = SLABS.map(() => []), set = (k, big, ...m) => (big ? BIG : SMALL)[k % SLABS.length].push(m);
    for (let b = B0 - 3; b < B1 + 4; b += 0.105) for (const s of [-1, 1]) { const swell = smooth((wave(b * 9, s * 50, 0.13, 1) - 0.3) * 2.2); if (r() > 0.16 + swell) continue; const q = L.bank(b, s * max(6.4, brink(b, s) + 0.9 - 2.6 * swell * r() - 1.2 * r())), k = (0.36 + 0.95 * r() ** 2.0) * (0.62 + 0.72 * swell); if (W.gap(q.x, q.z) < 2.3 + k * 1.25) continue; if (H(q.x, q.z) < -1.6) continue; if (k > 0.95 && !W.clear(q.x, q.z, { hw: k, H: k * 1.1, y: H(q.x, q.z) })) continue;
      const y = H(q.x, q.z), kind = floor(r() * 6); set(kind, k > 0.55, q.x, y + 0.16 * k, q.z, r() * TAU, k);
      for (let j = 0; j < (k > 0.6 ? 2 : k > 0.45 ? 1 : 0); j++) { const a = r() * TAU, l = k * (0.5 + 0.6 * r()), x = q.x + cos(a) * l, z = q.z + sin(a) * l, m = k * (0.42 + 0.3 * r()); if (W.gap(x, z) < 2.3 + m * 1.25 || H(x, z) < -2.2) continue; set(floor(r() * 6), m > 0.55, x, max(H(x, z) + 0.16 * m, y + k * (0.62 - 0.35 * l / k)), z, r() * TAU, m); } }
    const LOW = SLABS.map(() => []); for (let i = 0; i < 1100 * (B1 - B0) / 24; i++) { const b = B0 - 3 + r() * (B1 - B0 + 6), s = (r() < 0.5 ? -1 : 1) * (10 + 26 * r() ** 1.5), q = L.bank(b, s); if (wave(q.x, q.z, 0.2, 4) < 0.42) continue; const k = 0.35 + 1.5 * r() ** 3; if (W.gap(q.x, q.z) < 3 + k * 1.3 || !level(q.x, q.z, 0.5 + k, 0.8)) continue; LOW[i % 6].push([q.x, H(q.x, q.z) + 0.02 * k, q.z, r() * TAU, k]); }
    for (let i = 0; i < 6; i++) { for (const m of W.many(slab(i, 16), BIG[i])) m.userData.hard = { name: 'stones at the edge' }; for (const m of W.many(slab(i, 10), SMALL[i])) m.userData.hard = { name: 'stones at the edge' }; W.many(slab(i, 10), LOW[i], { shadow: false }); } } yield;

  // ---- what answers a tap: dust off the stone goes away with the wind, light runs out over the rock
  const air = motes(W, { colour: 0xffd9a0, seed: 4, size: 0.1, op: 0.7, drift: [0.9, 0.15, -0.5] }); if (wet) rain(W);
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: 0xffd9a8, power: 0.5, y: 0.08 }), p = q.ahead(2.4); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 20); }); }
  yield; return { L: midlineOf(L, t, u), H, C, sea };
}
// the middle of the way, in the song's beats again
const midlineOf = (L, t, u) => ({ mid: (b) => L.mid(u(b)), bank: (b, r) => L.bank(u(b), r), loc: (x, z) => { const q = L.loc(x, z); return { ...q, b: t(q.b) }; }, off: L.off });
