// Woods over any ground: planted cedar in blocks with straight borders, dark and even, between woods of many greens, red pines
// along the crests, here and there a cutting with rows of young trees. Up at the tree line they get lower and thinner, then
// only shrubs are left, in the hollows last. Painted trees (grove.js), so for slopes from some thirty metres on.
//
//   const air = country(W, { floor: 0 });
//   const w = yield* woodland(air, { u0: -100, u1: 100, v0: -100, v1: 100, on: (u, v) => height, sun: [x, y, z] });   W.add(w.group, x, z, { ry });
//
//   on(u, v)       the height of the ground; u and v are the group's own x and z
//   free(u, v)     1 trees, 0 none (roads, fields, water, houses), between: thinner
//   size(u, v)     1: a cedar of five metres (highlands.js is one fifth of life size); 5: as tall as in life
//   line [y0, y1]  the tree line: from y0 on they get lower, above y1 nothing is left                 limit(u, v)   what no top may pass
//   eyes           points [u, y, v] it is seen from, all looking along +u: what none of them sees is not planted
//   kind(u, v)     to say oneself what stands where: 'cedar' 'broad' 'pine' 'bank' (low, by water) 'shrub' 'young' 'cut' (just planted) or null
//   sun            where the light comes from, in the group's own directions (nothing: straight up, no slope shades another)
import * as THREE from 'three';
import { Field, sunOn, skyOn, seenFrom, rnd, lattice } from './relief.js';
import { Wood, CEDAR, BROAD, PINE } from './grove.js';

export const TALL = { cedar: 5.0, broad: 3.7, bank: 2.7, pine: 3.8, shrub: 1.1, young: 1.1, cut: 0.6 };
const col = (l) => l.map(c => new THREE.Color(c)), smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const CED = col([0x2b6446, 0x2f6d48, 0x386f45, 0x295c4b, 0x3f7848]), BRO = col([0x4a8a3a, 0x5f9c3e, 0x538d45, 0x6ba048, 0x3f7f42, 0x7ea552, 0x4c9152, 0x629243]), PIN = col([0x3b7746, 0x47804a]), BANK = col([0x7fae4a, 0x6ea04a, 0x93b45a]), YOUNG = col([0x5f9a4c, 0x6aa552]), SHRUB = col([0x4f8244, 0x5d8c48, 0x457a46, 0x6f9650]);

// blocks of land, each somebody's: what stands there, how tall, which green, how light
export const plots = (seed, { cell = 58, cedar = 0.46, broad = 0.40, young = 0.06, cut = 0.035 } = {}) => { const M = new Map(), at = (i, j) => { const k = i * 4099 + j; let c = M.get(k); if (!c) { const q = rnd(k * 31 + seed); q(); const x = q(), a = x < cedar ? 'cedar' : x < cedar + broad ? 'broad' : x < cedar + broad + young ? 'young' : x < cedar + broad + young + cut ? 'cut' : 'pine'; M.set(k, c = { u: (i + 0.12 + q() * 0.76) * cell, v: (j + 0.12 + q() * 0.76) * cell, a, tall: 0.80 + q() * 0.36, tint: Math.floor(q() * 5), light: 0.90 + q() * 0.22 }); } return c; };
  return (u, v) => { const i = Math.floor(u / cell), j = Math.floor(v / cell); let b = 1e9, c = null; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const q = at(i + a, j + e), d = (q.u - u) * (q.u - u) + (q.v - v) * (q.v - v); if (d < b) { b = d; c = q; } } return c; }; };
// how the light falls on ground F when it is wooded: S1 the sun on the crowns, S0 on the ground between them, sky, and what is seen
export function* lie(F, kind, { size = () => 1, sun = null, eyes = null, view = {} } = {}) {
  const crown = F.like().fill((u, v, k) => F.a[k] + (TALL[kind(u, v)] ?? 0) * 0.8 * size(u, v)); yield; const top = F.like(), full = F.like().fill(() => 1); let S1 = full, S0 = full;
  if (sun) { for (let k = 0; k < top.a.length; k++) top.a[k] = crown.a[k] + 0.3; S1 = yield* sunOn(crown, top, sun, 0.10); for (let k = 0; k < top.a.length; k++) top.a[k] = F.a[k] + 0.2; S0 = yield* sunOn(crown, top, sun, 0.05); }
  const sky = skyOn(crown); yield; return { crown, S1, S0, sky, seen: eyes ? yield* seenFrom(crown, eyes, view) : full };
}
export function* plant(A, F, L, { u0, u1, v0, v1, kind, plot, free = () => 1, size = () => 1, limit = null, near = 220, seed = 1, tile = 96, name = 'woods', more = null }) {
  const wood = new Wood(tile), r = rnd(seed * 101 + 7), c = new THREE.Color(), noise = lattice(5);
  const put = (what, u, v, H, colour, least = 1.4) => { const y = F.at(u, v), e = 3; if (limit) { H = Math.min(H, limit(u, v) - y); if (H < least) return; } const nx = -(F.at(u + e, v) - F.at(u - e, v)) / (2 * e), nz = -(F.at(u, v + e) - F.at(u, v - e)) / (2 * e), l = Math.hypot(nx, 1, nz); wood.add(what, u, y - 0.024 * H, v, H, colour, { nx: nx / l, nz: nz / l, sun: L.S1.at(u, v), sky: L.sky.at(u, v), turn: r(), seed: r() }); };
  const may = (u, v) => { if (L.seen.at(u, v) < 0.02) return false; const f = free(u, v); return f >= 1 || f > 0 && r() < f; };
  // (cedars in rows, the others as they came; beyond `near` metres from the middle fewer and larger ones)
  for (const [step, cedar, jit] of [[1.55, true, 0.34], [1.72, false, 0.85]]) for (const [a, b, big] of [[Math.max(v0, -near), Math.min(v1, near), 1], [v0, -near, 1.27], [near, v1, 1.27]]) { let rows = 0; if (b > a) for (let u = u0; u < u1; u += step * big * size(u, (a + b) / 2)) { for (let v = a; v < b;) { const s = size(u, v) * big, w = step * s, x = u + (r() - 0.5) * jit * w, z = v + (r() - 0.5) * jit * w; v += w; const k = kind(x, z); if (!k || (k === 'cedar') !== cedar || k === 'young' || k === 'cut' || !may(x, z)) continue; const q = r();
        if (cedar) { const p = plot(x, z); c.copy(CED[p.tint]).multiplyScalar(p.light * (0.92 + 0.16 * r())); put(CEDAR + Math.floor(q * 4), x, z, s * TALL.cedar * p.tall * (0.92 + 0.16 * r()), c); continue; }
        if (k === 'pine' && q < 0.62) { c.copy(PIN[q < 0.3 ? 0 : 1]).multiplyScalar(0.92 + 0.2 * r()); put(PINE, x, z, s * 3.9 * (0.8 + 0.4 * r()), c); continue; }
        if (k === 'bank' && noise(x * 0.13 + 21, z * 0.13) < 0.40 + 0.10 * q) continue;
        const pal = k === 'bank' ? BANK : k === 'shrub' ? SHRUB : BRO, H = k === 'bank' ? 2.3 : k === 'shrub' ? 1.15 : 3.6; c.copy(pal[Math.floor((noise(x * 0.10, z * 0.10) * 1.7 + noise(x * 0.31 + 5, z * 0.31) * 0.9 + r() * 0.35) * 4) % pal.length]).multiplyScalar(0.88 + 0.26 * r()); put(BROAD + Math.floor(r() * 5), x, z, s * H * (0.72 + 0.56 * r()), c, 0.5); } if (++rows % 24 === 0) yield; } }
  // the cuttings: young cedars in rows along the slope
  for (let u = u0, i = 0; u < u1; u += 1.25 * size(u, 0)) { for (let v = v0; v < v1; v += size(u, v)) { const k = kind(u, v); if (k !== 'young' && k !== 'cut' || !may(u, v)) continue; const p = plot(u, v), s = size(u, v) * (k === 'cut' ? 0.6 : 1); c.copy(YOUNG[p.tint & 1]).multiplyScalar(0.9 + 0.2 * r()); put(CEDAR + Math.floor(r() * 4), u + (r() - 0.5) * 0.2 * s, v + (r() - 0.5) * 0.2 * s, s * (0.9 + 0.5 * r()), c, 0.5); } if (++i % 60 === 0) yield; }
  if (more) more((u, v, H) => { c.copy(BANK[Math.floor(r() * 3)]); put(BROAD + Math.floor(r() * 5), u, v, H, c, 0.5); }, r);
  return { group: wood.group(A, { name }), trees: wood.n };
}
export function* woodland(A, o) {
  const { u0, u1, v0, v1, on, seed = 1, line = null, free = () => 1, cell = 4 } = o, F = new Field(u0 - cell * 2, v0 - cell * 2, Math.ceil((u1 - u0) / cell) + 5, Math.ceil((v1 - v0) / cell) + 5, cell).fill(on), K = skyOn(F), plot = plots(seed, o.shares), noise = lattice(seed + 40); yield;
  const kind = o.kind ?? ((u, v) => { if (free(u, v) <= 0) return null; const c = plot(u, v), k = K.at(u, v); if (line) { const t = (F.at(u, v) - line[0]) / (line[1] - line[0]) + 0.5 * (noise(u * 0.045, v * 0.045) - 0.5) + 0.25 * (noise(u * 0.17, v * 0.17) - 0.5) + 0.5 * (k - 0.66); if (t > 0.92) return null; if (t > 0.40) return noise(u * 0.21 + 3, v * 0.21) > 0.30 + 0.75 * (t - 0.40) ? 'shrub' : null; if (t > 0.05) return c.a === 'cedar' && t < 0.18 ? 'cedar' : 'pine'; }
    return k > 0.86 && c.a !== 'cedar' && noise(u * 0.05 + 9, v * 0.05) > 0.42 ? 'pine' : c.a; });
  const size = o.size ?? (() => 1), high = line ? (u, v) => size(u, v) * (1 - 0.45 * smooth((F.at(u, v) - line[0]) / (line[1] - line[0]) / 0.4)) : size;
  const L = yield* lie(F, kind, { ...o, size: high }), w = yield* plant(A, F, L, { ...o, kind, plot, size: high }); return { ...w, F, kind, plot, light: L };
}
