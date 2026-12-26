// The green mound with the stone stairs, in still water, and the cherry trees that stand along them (posters 4 and 5).
//
//   const M = yield* hill(W, { f, w, n, rise, tread, half, trees, far })
//      f   how far in the lowest step lies      w  how broad the stairs are      n, rise, tread  how many steps, how high, how deep each
//      half   how far the mound reaches to both sides      trees  [[f, r, scale, seed], ...] cherry trees (near ones, flower by flower)
//      M.y(f, r)  how high the ground is      M.up(f)  how high the stairs are      M.seen  what the water mirrors
import * as THREE from 'three';
import { paleSteps } from 'places/drystone.js';
import { cherry, cherries } from 'models/cherry.js';
import { tiles, wave, clamp, smooth } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { sow } from 'models/meadow.js';
import { PETALS, strewn } from 'places/petals.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { at, back, RY, S } from './set.js';

export function* hill(W, { f = 20, w = 10, n = 48, rise = 0.374, tread = 0.92, half = 70, trees = [], green = [0x5f9a3c, 0x8fbf4c, 0x3f7a3a], grass = true, reach = 90, moss = 0.35, seed = 1 } = {}) {
  const deep = n * tread, top = n * rise, seen = [];
  const up = (F) => clamp(Math.floor((F - f) / tread) + 1, 0, n) * rise, slope = (F) => clamp((F - f) / deep) * top;
  // the ground: beside the stairs it goes up with them, a little lower than their edge; to both sides it falls away in a long soft shoulder
  const y = (F, r) => { const a = Math.abs(r); if (a < w / 2 - 0.3 && F > f - 1 && F < f + deep + 0.5) return slope(F - 2.5) - 1.2; const g = soil(F, r), b = smooth((F - f - deep + 2) / 2) * (1 - smooth((a - w / 2 - 1) / 5)); return g + (Math.min(g, top - 0.12) - g) * b; }, soil = (F, r) => { const a = Math.abs(r), s = half * (0.86 + 0.28 * wave(F, r, 0.03, 3)), side = 1 - smooth((a - w * 0.5) / (s - w * 0.5)), lead = f + 2.2 * wave(r, F, 0.09, 1) - 0.8 + 0.10 * a, t = (F - lead) / deep; if (side <= 0 || t <= -0.2) return -1.4; const h = top * smooth(clamp(t)) ** 0.92 * (0.35 + 0.65 * side) * side, l = slope(F) - 0.10, k = 1 - smooth((a - w * 0.5) / 7); return Math.min(1.9, 7 * t + 1.1) * smooth((t + 0.16) / 0.2) * side - 1.4 + (h * (1 - k) + Math.max(0, l) * k) * 1 + 0.7 * k * smooth((F - f) / 1.2) + (0.8 * wave(F, r, 0.13, 5) - 0.4) * (1 - k) * side; };
  const c0 = new THREE.Color(green[0]), c1 = new THREE.Color(green[1]), c2 = new THREE.Color(green[2]), h = (x, z) => { const q = back(x, z); return y(q.f, q.r); }, foot = trees.map(([F, r]) => at(F, r)), tone = (x, z, c) => { const a = wave(x, z, 0.11, 2), b = wave(x, z, 0.043, 8); let d = 9; for (const q of foot) d = Math.min(d, Math.hypot(q.x - x, q.z - z)); return c.copy(c0).lerp(c1, smooth(a * 1.6 - 0.3)).lerp(c2, 0.8 * smooth((0.5 - b) * 3)).multiplyScalar(0.42 + 0.58 * smooth((d - 0.8) / 2.6)); };      // (dark round the foot of every tree)
  const mid = at(f + deep * 0.62, 0), R = half + deep * 0.62, inside = (x, z, more = 0) => { const q = back(x, z); return Math.abs(q.r) < half * 1.16 + more && q.f > f - 6 - more && q.f < f + deep * 1.5 + more; };
  const G = yield* tiles(W, { x0: mid.x - R, z0: mid.z - R, w: R * 2, d: R * 2, step: 0.9, h, tone, mat: groundMat(PAINT.hill + strewn('0.42 * ptStreak(p, vec2(0.3, 0.95)) + 0.10'), { tools: PETALS, name: 'poster mound' }), keep: inside, name: 'mound' }); for (const o of G) { o.castShadow = true; seen.push(o); } yield;
  const s = 2.2, steps = paleSteps({ n, w: w / s, rise: rise / s, tread: tread / s, moss, seed, colour: 0xe2dccd }), p = at(f, 0); steps.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); W.add(steps, p.x, p.z, { ry: RY + Math.PI, s }); seen.push(steps); yield;
  const kinds = [1, 5, 9]; for (const [i, sd] of kinds.entries()) { const list = trees.filter((q, j) => (q[3] ?? j) % 3 === i); if (!list.length) continue; const all = cherries(W, cherry({ seed: sd, near: 130, hue: S('hue', 0.17) }), list.map(([F, r, k], j) => { const q = at(F, r); return [q.x, y(F, r) - 0.15, q.z, j * 2.4 + i, k]; }), { hard: false }); seen.push(...[all].flat(3).filter((o) => o && o.isObject3D)); yield; }
  if (grass) { const L = sow(W, { x0: mid.x - R, z0: mid.z - R, w: R * 2, d: R * 2, S: 1.15, season: 'spring', kinds: ['turf', ['low', 0.7]], tone, h: (x, z) => h(x, z) - 0.05, reach, keep: (x, z) => { const q = back(x, z); if (!inside(x, z) || Math.abs(q.r) < w / 2 + 0.7 && q.f > f - 0.4 || y(q.f, q.r) < 0.12) return 0; return wave(x, z, 0.21, 4) > 0.5 ? 2 : 1; } }); seen.push(...[L].flat(3).filter((o) => o && o.isObject3D)); }
  return { y, up, top, deep, f, seen, end: f + deep };
}
