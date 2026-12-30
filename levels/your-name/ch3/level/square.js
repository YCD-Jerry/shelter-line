// The long way up to the town hall: flagstones between two rows of dark trees, nobody there, every house below it dark; at the
// end of it the one building that still has light. From the first beat one sees where she is going. At `open` its doors part.
import { THREE, country, beside, hard, STONE, once, mesh, glow, smooth, clamp, lerp, wave, rng, PI } from './vista.js';
import { corners, midline, grass } from 'places/land.js';
import { offRoad } from 'engine/road.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { hall } from 'places/hall.js';
import { PAVING } from 'places/city.js';
import { maple, maples, under, fallen, falling } from 'models/maple.js';
import { Kit, craft, box, rbox, PAINT, METAL, tween, ease } from 'models/core.js';
import { tarmac, inFront, thicket } from './vista.js';
import { dryWall } from 'places/drystone.js';
import { homestead } from 'places/homes.js';

// The leaves of that night: dark green, light where the comet falls on them and deep in their shade (over the finish the maples have anyway)
const nightly = (o) => { o.traverse(m => { const a = m.isMesh && m.material; if (!a?.onBeforeCompile || !a.customProgramCacheKey || !/crown/.test(m.name) || a.userData.nightly) return; a.userData.nightly = true; const was = a.onBeforeCompile, key = a.customProgramCacheKey();
  a.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float l = dot(outgoingLight, vec3(0.45, 0.45, 0.10)); outgoingLight = mix(vec3(0.44, 1.08, 0.84) * l, outgoingLight, 0.12) * mix(0.75, 2.2, smoothstep(0.012, 0.09, l)); }\n#include <opaque_fragment>'); }; a.customProgramCacheKey = () => key + ' nightly'; }); return o; };

export function* square(W, b0, b1, { seed = 11, open = 1e9, stop = b1, at = null } = {}) {
  // (to the right the town lies open, down to where the piece will fall: no wood stands before that)
  const E = [midline(b0, b1, { w: 5 }).mid(b0 - 4), midline(b0, b1, { w: 5 }).mid(b1 + 4)], rightOf = (x, z) => (z - E[0].z) * (E[1].x - E[0].x) - (x - E[0].x) * (E[1].z - E[0].z);
  const LAKE = -24, prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 14 ? 0 : 1.6 * smooth((u - 14) / 0.6) + 0.34 * Math.max(0, Math.min(u, 74) - 18) * (0.7 + 0.6 * n); } return r < 14 ? 0 : -1.2 * smooth((r - 14) / 0.8) - 0.3 * Math.min(r - 14, 46) * (0.8 + 0.4 * n) - 14 * smooth((r - 58) / 24) + 46 * smooth((r - 175) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, at: at && { ...at, vale: { open: (x, z) => rightOf(x, z) > 0 && rightOf(x, z) < 88 * Math.hypot(E[1].x - E[0].x, E[1].z - E[0].z) } }, seed, far: 190, step: 2, lawn: [13, 24], tone: (r, b, c) => { if (b > stop + 2 && Math.abs(r) < 15.4) c.lerp(STONE, 0.8 * smooth((b - stop - 2) / 2)); },
    wood: [['broad', -17, -60, 170, 8], ['cedar', -26, -75, 170, 13], ['cedar', 178, 245, 1000, 11, 0.9], ['cedar', 213, 251, 900, 7, 0.5]] }), { L, H, r } = C;
  C.seen.push(...thicket(W, H, [1140, 1226, 1246, 1306], 6, 8, (x, z) => H(x, z) > 2.5 && L.off(x, z) > 40));      // (the slope over the lower town, bare since the woods leave the view of the hall open)
  C.seen.push(...thicket(W, H, [1372, 1446, 1360, 1500], 5.6, 8, (x, z) => H(x, z) > 0.2 && L.off(x, z) > 17 && (x > 1378 || z > 1408) && L.off(x, z) > 20), ...thicket(W, H, [1318, 1374, 1420, 1486], 6.2, 6, (x, z) => H(x, z) > -14));      // (and the hill behind the hall: one sees it bare when the lens climbs over the roof)
  yield* tarmac(W, b0 - 3, b1 + 5, { out: 4.2, colour: 0x646872, paint: PAVING, name: 'the square' }); way(W, b0 - 2.5, b1 + 3, { kind: 'stone', glow: 0.18, tint: 0x6c6764 }); yield;
  // The nearer the end, the closer it gets: old stone walls on both sides, from bar to bar higher and nearer to the way, and the dark
  // trees behind them lean over it. Only before the door is there room again. (No tree stands before the one lit house)
  { const door = L.mid(stop + 11); const D = (b) => lerp(8.4, 3.9, smooth((b - b0 - 4) / (open - b0 - 10))), T = [[], []], WALLS = [1.3, 2.3, 3.4].map(() => []), st = 0.25;
    for (const s of [-1, 1]) { const A = []; for (let b = b0 - 3; b < open - 0.5; b += st) A.push(beside(W, L, b, s, 2.5, D(b), 20)?.r ?? 20);
      const top = A.map((_, i) => Math.max(...A.slice(Math.max(0, i - 7), i + 8))), R = top.map((_, i) => { const q = top.slice(Math.max(0, i - 7), i + 8); return q.reduce((x, y) => x + y) / q.length; });
      const P = R.map((r, i) => L.bank(b0 - 3 + i * st, s * r)); let last = P[0], tree = s > 0 ? 8 : 2;
      for (let i = 1; i < P.length; i++) { const q = P[i], d = Math.hypot(q.x - last.x, q.z - last.z); if (d < 4.5) continue; const b = b0 - 3 + i * st, n = Math.min(2, Math.floor(3 * clamp((b - b0 - 5) / (open - b0 - 8)))), ry = Math.atan2(-(q.z - last.z), q.x - last.x), x = (q.x + last.x) / 2, z = (q.z + last.z) / 2; last = q; if (d > 9) continue;
        if (W.gap(x, z) > 2.7) for (let j = n; j >= 0; j--) if (W.clear(x, z, { hw: 2.4, H: [1.4, 2.4, 3.5][j] })) { WALLS[j].push([x, -0.15, z, s > 0 ? ry + PI : ry, 1]); break; }
        tree += d; if (tree < 12.5) continue; const e = L.bank(b, s * (R[i] + 3.3)), k = 1.05 + 0.3 * r(); if (W.gap(e.x, e.z) < 4 || !W.clear(e.x, e.z, { hw: 2.4 * k, H: 10 * k }) || inFront(e.x, e.z, 7, door, 426, 456)) continue; tree = 0; T[T[0].length > T[1].length ? 1 : 0].push([e.x, 0, e.z, r() * 6, k]); } }
    // (maples, green and all but black, as the film's nights have the trees. What has fallen lies along the walls and out over the stones)
    { const by = new Map(); T.flat().forEach(([x, y, z, t, k], i) => { const key = i % 4; by.has(key) || by.set(key, []); by.get(key).push([x, y, z, t, k * 1.42]); }); for (const [i, l] of by) { maples(W, nightly(maple({ seed: [3, 14, 5, 12][i], height: 6.6, stems: 2 + i % 2, bole: 0.30, wide: 3.9, rich: 0.8, hue: [-0.36, -0.42, -0.30, -0.45][i], leaf: { light: 0.12 } })), l, { shadow: true }); yield; }
      const Y = (x, z) => H(x, z) + 0.035, F = under(T.flat().map(([x, , z, , k]) => [x, z, 4.6 * k]), { seed: 4, thick: 0.34, size: 1.5, keep: (x, z) => { const g = W.gap(x, z), q = L.loc(x, z); return Math.abs(q.r) > 12.6 ? 0 : 0.10 + 0.75 * smooth((g - 1.6) / 4) * (0.35 + 0.65 * smooth((wave(x, z, 0.31, 6) - 0.4) * 5)); } }); fallen(W, { ...F, y: Y, hue: 0.05, seed: 7 }); yield; for (let b = b0 + 2; b < open; b += 7) { const q = L.mid(b); falling(W, q.x, q.z, { wide: 26, high: 9, n: 8, hue: 0.05, size: 1.5, seed: b }); } }
    // (their shadow is thrown by a plain block inside the stones: it looks the same and costs next to nothing)
    WALLS.forEach((l, i) => { const h = [1.3, 2.3, 3.4][i]; if (!l.length) return; const w = W.many(dryWall({ L: 5.3, h, t: 0.8, size: 0.72, round: 0.4, moss: 0.55, grass: 0.6, colour: 0x8e8b84, seed: 5 + i, back: false, plain: true }), l, { shadow: false }); hard(W, w); W.many(mesh(new THREE.BoxGeometry(5.14, h - 0.10, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a2723, roughness: 1 }), 0, h / 2 - 0.06, 0), l); });
    // the flagstones lie in grass: turf up to the walls, and beyond the one on the hill's side it grows knee-high toward the wood
    const stones = (x, z) => WALLS.some(l => l.some(([X, , Z, ry]) => { const dx = x - X, dz = z - Z, c = Math.cos(ry), s = Math.sin(ry); return Math.abs(dx * c - dz * s) < 2.7 && Math.abs(dx * s + dz * c) < 0.75; }));
    const M0 = L.mid(b0 - 3), M1 = L.mid(stop + 12), dark = new THREE.Color(0x2f4c3e), moss = new THREE.Color(0x4c6b44), x0 = Math.min(M0.x, M1.x) - 16, z0 = Math.min(M0.z, M1.z) - 16, x1 = Math.max(M0.x, M1.x, L.bank(stop, -27).x + 2) + 16;
    grass(W, { x0, z0, w: x1 - x0, d: Math.max(M0.z, M1.z) + 16 - z0, S: 1.6, reach: 60, season: 'autumn', h: H, flowers: { nokongiku: 0.12, himejoon: 0.10 }, tone: (x, z, c) => c.copy(dark).lerp(moss, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)), name: 'the green', keep: (x, z) => {
      const e = offRoad(x, z) - 4.2; if (e < 0.25 || e > 26) return 0; const q = L.loc(x, z), bank = q.r < -13.4 && q.b > stop - 14; if (bank ? q.r < -27 || q.b > stop + 12 : Math.abs(q.r) > 13.6 || e > 12 || q.b < b0 - 2.5 || q.b > stop + 3.5 || stones(x, z)) return 0; if (bank) return wave(x, z, 0.21, 8) > 0.5 ? 3 : 2; const n = wave(x, z, 0.21, 8); return q.r > 0 || e < 1.2 ? 1 : n > 0.62 && q.r < -10 ? 3 : n + 0.06 * (-q.r - 7) > 0.46 ? 2 : 1; } }); } yield;
  // the dark houses under the wall on the right, as the town has them: tiles, plaster over boards, no light behind any pane
  { const T = [], KIND = ['long', 'low', 'store', 'iron'], S = { long: 7.6, low: 8.2, iron: 8.2, store: 5.6 }, at_ = {}; for (let i = 0; i < 900 && T.length < 52; i++) { const kind = KIND[i % 4], q = L.bank(b0 - 8 + r() * (b1 - b0 + 24), 23 + 40 * r() ** 1.3), y = H(q.x, q.z), e = S[kind]; if (T.some(t => Math.hypot(t[0] - q.x, t[1] - q.z) < t[2] + e) || !W.clear(q.x, q.z, { hw: e * 0.85, H: 9, y })) continue;
      T.push([q.x, q.z, e]); const seed = 1 + (T.length * 5 + i) % 3; (at_[kind + seed] ??= [kind, seed, []])[2].push([q.x, Math.min(...[[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([u, v]) => H(q.x + u, q.z + v))) + 0.5, q.z, q.ry + (r() < 0.3 ? 0 : -PI / 2) + 0.24 * (r() - 0.5), 1]); }
    for (const [kind, seed, l] of Object.values(at_)) C.seen.push(...W.many(homestead({ kind, seed, plain: true }), l, { shadow: false })); } yield;
  // the town hall, straight ahead: its windows are lit from its own engine, and warm light stands behind the glass of its doors; when somebody opens them it is red as a fire in there
  const m = L.mid(stop + 11), h = hall({ seed: 3, bays: 9, floors: 3, lit: 0.85, waits: 0.5, empty: 0.3, time: [8, 40] }), ry = Math.atan2(-m.dx, -m.dz); h.scale.setScalar(1.45); h.userData.hangs = 'on its base'; W.add(h, m.x, m.z, { ry, y: 0 });
  { const st = [0, 1, 2, 3, 4].map(i => { const q = L.mid(stop + 9.4 - i * 2.4); return W.lamp(q.x, q.z, { colour: 0xff7a3a, reach: 15 - i, k: 1.5 - 0.2 * i, on: i === 0 }); }), g = glow(0xff6a2c, 34, 1), q = L.mid(stop + 10.4); g.name = 'the light from its door'; g.material.opacity = 0; g.material.fog = false; W.add(g, q.x, q.z, { y: 4 });
    W.at(open, () => { h.userData.open(2.4); st.forEach((l, i) => l.light(1.4 + 0.5 * i)); tween(2.6, t => { g.material.opacity = lerp(0.12, 0.5, ease.out(t)); }); });
    // (from far off the door is no more than a spark: there its light spreads wider)
    W.each((b) => { if (b < open) g.material.opacity = lerp(0.42, 0.12, smooth((b - b0) / 34)); }); } yield;
  const air = motes(W, { colour: 0xffd070, seed: 5, size: 0.12, n: 140, drift: [0.25, -0.35, 0.15] });
  for (const q of corners(b0, b1)) { const p = q.ahead(2.6); W.onTap(q.beat, () => air.burst(p.x, 0.8, p.z, 14)); }
  yield; return { ...C, hall: h };
}
