// One flight, no cut: from his balcony in Tokyo out over the railing, through between the twin towers, over green ridges, over the
// round lake, down to the old house on the hill where she is. The way hangs in the air and goes on as always; what flies is the
// land: it stands in one group that slides toward us, slowly first, then fast, and comes to rest at the house.
import * as THREE from 'three';
import { Kit, craft, mesh, box, tube, once, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { water } from 'engine/skies.js';
import { sheet, corners, ring, midline, posAt, wave, rng, smooth, lerp, PI, TAU, S2 } from 'places/land.js';
import { towers } from 'places/city.js';
import { farTree, farFir, ranges } from 'places/far.js';
import { homestead } from 'places/homes.js';
import { mitsuha } from 'places/duo.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { cityBelow, crisp } from './p_city.js';
import { steppedRoof, balcony } from './p_roof.js';

const TWIN = 330, CITY = 560, LAKE = 1130, LR = 128, END = 1420, LOW = -74;        // metres along the flight
// a bicycle leaned at the railing: two wheels, a blue frame, a basket
export const bicycle = () => once('bicycle', () => { const k = new Kit(3), B = 0x2f6f9c, D = 0x23272e, R = 0.34, w = [[-0.55, R], [0.55, R]]; for (const [x, y] of w) { k.add(new THREE.TorusGeometry(R, 0.022, 6, 28), D, FLAT, x, y, 0); for (let i = 0; i < 9; i++) k.add(box(0.008, R * 2, 0.008, 0.001), 0xc8ced4, METAL, x, y, 0, { rz: i / 9 * PI }); k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8).rotateX(PI / 2), D, METAL, x, y, 0); }
  for (const p of [[[-0.55, R, 0], [-0.10, 0.30, 0], [0.36, 0.78, 0], [-0.22, 0.80, 0], [-0.55, R, 0]], [[-0.10, 0.30, 0], [-0.25, 0.92, 0]], [[0.55, R, 0], [0.40, 0.80, 0], [0.36, 0.98, 0]]]) for (let i = 1; i < p.length; i++) k.add(tube([p[i - 1], p[i]], 0.02, 2, 7), B, METAL); k.add(tube([[0.20, 1.0, -0.26], [0.36, 1.0, -0.2], [0.40, 1.0, 0], [0.36, 1.0, 0.2], [0.20, 1.0, 0.26]], 0.016, 14, 6), 0xd0d6dc, METAL); k.add(box(0.26, 0.07, 0.15, 0.03), D, FLAT, -0.27, 0.95, 0); k.add(box(0.30, 0.22, 0.28, 0.02), 0x6a7480, METAL, 0.62, 0.86, 0); const o = craft(k.geo(0)); o.name = 'bicycle'; return o; });

export function* flight(W, B0, B1) {
  const L = midline(B0, B1, { w: 5 }), OUT = 133.4, GO = 133.0, ARR = B1 - 0.3, m0 = L.mid(B0), r = rng(77);
  const D = [S2, S2], N = [-S2, S2], loc = (u, v) => [u * D[0] + v * N[0], u * D[1] + v * N[1]];
  // the land's own group; add and many put into it instead of into the world
  const G = new THREE.Group(); G.name = 'the land'; W.add(G, 0, 0); const LAND = new Proxy(W, { get: (o, k) => k === 'add' ? (q, x = 0, z = 0, { y = 0, ry = 0 } = {}) => { W.add(q, x, z, { y, ry }); G.add(q); return q; } : k === 'many' ? (...a) => { const l = W.many(...a); for (const q of l) G.add(q); return l; } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
  // how far it has flown at beat b, and how high the land lies under the way then
  const glide = (b) => { const k = Math.max(0, Math.min(1, (b - GO) / (ARR - GO))); return END * k * k * k * (k * (k * 6 - 15) + 10); };
  W.each((b) => { const c = Math.max(B0 - 6, Math.min(b, B1 + 4)), m = L.mid(c), a = (m.x - m0.x) * D[0] + (m.z - m0.z) * D[1], v = (m.x - m0.x) * N[0] + (m.z - m0.z) * N[1], s = glide(c), q = loc(a - s, v * smooth((c - OUT) / 5)); G.position.set(m0.x + q[0], 0, m0.z + q[1]); G.visible = b > B0 - 5 && b < B1 + 3; });
  // ---- the balcony: his roof by day, a railing of brown iron, a bicycle, pots
  const out = (x, z) => W.gap(x, z) < 2.3; yield* balcony(W, B0 - 1, OUT, { open: out }); { const p = W.side(132.2, 4.4, -6.2), o = bicycle().clone(); o.scale.setScalar(2.1); W.add(o, p.x, p.z, { ry: -0.6 }); }
  way(W, B0 - 1, B1 + 2, { kind: 'light', line: 0xffffff, glow: 0.7, half: 0.85 }); yield;
  // ---- Tokyo, and in it the two towers on one foot
  yield* cityBelow(LAND, { x: 0, z: 0 }, { yaw: PI / 4, down: -LOW, seed: 14, wide: 480, spread: 1.15, near: 50, clusters: [[-0.36, 400, 8], [0.38, 420, 9], [-0.62, 380, 6], [0.7, 380, 6]], iron: [0.52, 330], hole: (x, z) => { const u = x * D[0] + z * D[1], v = x * N[0] + z * N[1]; return u > CITY - 20 || (Math.abs(u - TWIN) < 46 && Math.abs(v) < 70); } });
  { const own = [], put = (u, v, y, w, h, d, i) => { const [x, z] = loc(u, v); own.push([x, LOW + y, z, w, h, d, PI / 4, i % 2 ? 0x8f9db4 : 0xa8b4c8, i * 5 + 3, i ? 1 : 0]); }; put(TWIN, 0, 0, 92, 56, 40, 1); for (const s of [-1, 1]) { put(TWIN, s * 29, 56, 32, 62, 34, 2); for (const e of [-1, 1]) for (const f of [-1, 1]) put(TWIN + f * 8, s * 29 + e * 8.5, 118, 11, 13, 11, 3); put(TWIN, s * 29, 118, 14, 9, 14, 4); }
    const im = crisp(towers(LAND, [], { list: own, lit: 0.04, seed: 4, shadow: false, name: 'the two towers' }), 0.3); im.name = 'the two towers'; } yield;
  // ---- the mountains: ridge behind ridge, all wood; the lake lies round in them like a coin; the last hill carries the house
  const [KX, KZ] = loc(LAKE, -14), hx = END + 30, uv = (x, z) => [x * D[0] + z * D[1], x * N[0] + z * N[1]];
  const H = (x, z) => { const [u, v] = uv(x, z), rid = (k, s) => 1 - Math.abs(2 * wave(x, z, k, s) - 1), big = rid(0.0105, 3), mid = rid(0.027, 8), fine = wave(x, z, 0.07, 2), in1 = smooth((u - CITY + 40) / 190), open = smooth((Math.abs(v) - 16) / 120);
    let y = LOW - 3 + in1 * (6 + (34 + 34 * open) * big * big + 15 * mid * (0.5 + 0.5 * open) + 4 * fine); const d = Math.hypot(x - KX, z - KZ) - LR * (1 + 0.05 * (wave(x, z, 0.03, 5) - 0.5)); y = lerp(lerp(LOW - 2, LOW + 26 + 7 * fine, smooth(d / 26)), y, smooth((d - 22) / 90)); if (d < 0) y = LOW - 8 + 6 * smooth(1 + d / 20);
    const e = Math.hypot((u - hx) / 1.5, v - 6); y = lerp(LOW + 70 - 0.5, y, smooth((e - 26) / 74)); return y; };
  const C = [0x2f6a34, 0x4d8a3c, 0x1f5236, 0x86a24a, 0x9c7a58, 0x7a9a46].map(c => new THREE.Color(c)), tone = (x, z, c) => { const n = wave(x, z, 0.05, 4), d = Math.hypot(x - KX, z - KZ) - LR, [u, v] = uv(x, z), e = Math.hypot((u - hx) / 1.5, v - 6); c.copy(C[0]).lerp(C[1], smooth(n * 2 - 0.4)).lerp(C[2], smooth((wave(x, z, 0.02, 9) - 0.45) * 3)).lerp(C[3], smooth((wave(x, z, 0.035, 14) - 0.68) * 6) * 0.7); if (d > -6 && d < 30) c.lerp(C[4], 0.85 * (1 - smooth((d - 12) / 14))); if (e < 40) c.lerp(C[5], 0.8 * (1 - smooth((e - 24) / 14))); return c; };
  const WOOD = '{ float a = gN(p * 0.55), b = gN(p * 0.21 + 9.0), k = gN(p * 1.5); c *= 0.52 + 0.62 * a * a + 0.40 * b + 0.16 * k * fine; c *= mix(vec3(0.86, 1.0, 0.96), vec3(1.14, 1.06, 0.80), smoothstep(0.35, 0.7, a)); bump = 0.9 * (vec2(gN(p * 0.55 + vec2(0.4, 0.0)), gN(p * 0.55 + vec2(0.0, 0.4))) - a); rough = 1.0; }';
  { const [cx, cz] = loc((CITY + END) / 2 + 60, 0), S = 1240; const keep = (x, z) => { const [u, v] = uv(x, z); return u < CITY - 60 || Math.abs(v) > 430 || u > END + 330; }; sheet(LAND, { x0: cx - S / 2, z0: cz - S / 2, w: S, d: S, step: 6, h: H, tone, mat: groundMat(WOOD, { name: 'wooded hills' }), hole: keep, name: 'mountains' }); yield;
    const w = water(330, 330, { deep: 0x4f7ec0, clear: 0.2, ripple: 0.02, name: 'round lake above' }); LAND.add(w, KX, KZ, { y: LOW + 8 }); }
  { const T = [[], [], []]; for (let i = 0; i < 16000 && T[0].length < 1150; i++) { const u = CITY + r() * (END - CITY + 90), v = (r() - 0.5) * 420 * (0.25 + r()), [x, z] = loc(u, v), d = Math.hypot(x - KX, z - KZ) - LR, e = Math.hypot((u - hx) / 1.5, v - 6); if (d < 26 || e < 30 || wave(x, z, 0.04, 6) < 0.40) continue; T[i % 3].push([x, H(x, z) - 0.8, z, r() * TAU, 0.42 + r() * 0.34]); } // (in bands across the flight: one that lies behind us is not drawn any more)
    const BAND = 120, woods = []; [farTree(1, { tiny: true }), farFir(1, { tiny: true }), farFir(2, { tiny: true })].forEach((o, i) => { for (let u0 = CITY; u0 < END + 90; u0 += BAND) { const l = T[i].filter(([x, , z]) => { const u = uv(x, z)[0]; return u >= u0 && u < u0 + BAND; }); if (l.length) woods.push([u0 + BAND, LAND.many(o, l, { shadow: false })]); } });
    W.each((b) => { const s = glide(b); for (const [end, l] of woods) for (const q of l) q.visible = end > s - 60; }); } yield;
  // ---- the old house: two floors, a green roof, on a wall of stones; firs behind it, a road round the foot of the hill
  { const at = (u, v, o, ry = 0, y = 0) => { const [x, z] = loc(u, v); o.scale.multiplyScalar(1.45); LAND.add(o, x, z, { y: LOW + 70 - 0.5 + y, ry }); return o; }, hs = homestead({ kind: 'long', seed: 5, roof: 0x3f7a5c }), two = homestead({ kind: 'low', seed: 2, roof: 0x4a8a68 }); at(END + 26, 12, hs, PI * 1.24); at(END + 24, 34, two, PI * 1.30);
    const she = mitsuha({ look: 'uniform', pose: 'turn' }); she.scale.setScalar(1.7); at(END + 9, 7, she, PI * 1.2); const k = new Kit(6), q = rng(4); for (let i = 0; i < 44; i++) for (let j = 0; j < 4; j++) k.add(box(1.5 + q() * 0.5, 0.86, 0.9, 0.12), [0x9a968c, 0x8a867e, 0xaca698, 0x7e7c78][Math.floor(q() * 4)], FLAT, (i - 22) * 1.35 + (j % 2) * 0.7, -j * 0.84 + 0.3, q() * 0.16); const wall = craft(k.geo(0)); wall.name = 'stone wall'; at(END + 15, 22, wall, -PI / 4 + PI / 2);
    const F = [[], []]; for (let i = 0; i < 70; i++) { const u = END + 40 + r() * 46, v = -34 + r() * 96, [x, z] = loc(u, v); F[i % 2].push([x, H(x, z) - 0.5, z, r() * TAU, 0.8 + r() * 0.5]); } F.forEach((l, i) => LAND.many(i ? farFir(4) : farTree(3), l, { shadow: false })); }
  ranges(W, L.mid(140).x, L.mid(140).z, -50, 134.6, [[620, 74, 0.5, 2], [700, 104, 0.34, 5], [780, 130, 0.22, 9]], B1); yield;
  // ---- the answers: rings on the way, bright strokes of wind that shoot past
  const air = motes(W, { colour: 0xffffff, seed: 2, size: 0.10, op: 0.9, drift: [-2.4, 0.1, -2.4], n: 150 }); for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 6.5, colour: 0xffffff, power: 0.8 }), p = q.ahead(3); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.6, p.z, 18); }); }
  yield;
}
