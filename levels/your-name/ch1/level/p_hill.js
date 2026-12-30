// A hill with nothing on it but grass, and the sky. Three times in the chapter: the night of the comet, close behind her; the
// same night from far off, two small people on its edge; and the summer day it is remembered by.
//
//   yield* hill(W, b0, b1, { time: 'night' | 'day', crest: beat, broad, moon })     crest: the hill goes up ahead of that beat and has its edge there
//   broad: no round top but a wide down that rolls on to both sides, for a camera that comes in from high above it
//   turn: other mountains before the camera: the ring of them turned by so much
//   moon: [x, z]   the way to a low moon: the one light of that night. The ground is dark but for what lies toward it, one side of the way lies in the shade of its grass, and no flowers but those a tap wakes
import * as THREE from 'three';
import { posy, clearing } from 'models/meadow.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { lineAt, posAt, beatOf } from 'engine/path.js';
import { CHART } from 'engine/chart.js';
import { LIFE } from 'places/size.js';
import { sheet, grass, wave, rng, smooth, lerp, corners, midline, K, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { swardMat } from 'places/sward.js';
import { farTree, farFir } from 'places/far.js';
import { paintedTree } from 'places/woods.js';
import { horizon } from 'places/horizon.js';
import { way } from 'places/way.js';

// where the camera comes by at beats b0 to b1, on a wide screen and on an upright one: near(x, z): is this spot in its picture and only a few metres off? each(f): f(the pose, its way, how wide it sees)
function lens(b0, b1) {
  const C = []; for (const tall of [false, true]) for (let b = b0; b <= b1; b += 0.25) { const c = poseAt(focusAt(b, tall), 0, b, tall), dx = c.t[0] - c.p[0], dz = c.t[2] - c.p[2], l = Math.hypot(dx, dz), f = c.fov * Math.PI / 360; const low = Math.tan(Math.atan2(c.p[1] - c.t[1], l) + f); C.push({ b, tall, x: c.p[0], y: c.p[1], z: c.p[2], dx: dx / l, dz: dz / l, low, foot: c.p[1] / low, wide: Math.tan(f) * (tall ? 9 / 19.5 : 16 / 9) }); }
  // the line as it lies in each of these pictures, its last beats: how far along the look and to the side
  for (const c of C) c.line = [0, 0.4, 0.8, 1.2, 1.7, 2.2, 2.8, 3.5].map(k => { const p = lineAt(c.b - k), a = p.x - c.x, b = p.z - c.z; return [a * c.dx + b * c.dz, b * c.dx - a * c.dz]; });
  const hides = (x, z, r, top) => C.some(c => { const a = x - c.x, b = z - c.z, d = a * c.dx + b * c.dz, s = b * c.dx - a * c.dz; return d > 0.5 && c.line.some(([D, S]) => d < D && Math.abs(s / d - S / D) < (r + 0.5) / d && top > c.y * (1 - d / D) - 0.05); });
  // the percent sign on the ground: read from these pictures, up to two dozen metres off, it is not to stand behind a flower
  const signs = (CHART.signs || []).map(({ percent, at, forward: f, right: r, way }) => { const a = posAt(at ?? beatOf(percent)), h = Math.SQRT1_2, mid = [a.x + h * (f - r), a.z + h * (f + r)], [u, v] = way === 'x' ? [[-1, 0], [0, 1]] : [[0, 1], [1, 0]], dots = [-2.9, -2.2, -1.5, -0.7, 0, 0.7, 1.5, 2.2, 2.9].flatMap(i => [-0.9, 0.9].map(j => [mid[0] + u[0] * i + v[0] * j, mid[1] + u[1] * i + v[1] * j]));
    return { mid, dots, S: C.map(c => ({ c, to: dots.map(([X, Z]) => [(X - c.x) * c.dx + (Z - c.z) * c.dz, (Z - c.z) * c.dx - (X - c.x) * c.dz]).filter(([D, S]) => D > 3 && D < 24 && Math.abs(S) < D * c.wide) })).filter(q => q.to.length) }; }).filter(n => n.S.length);
  const bars = (x, z, r, top) => signs.some(n => Math.hypot(x - n.mid[0], z - n.mid[1]) < 20 && (n.dots.some(([X, Z]) => Math.hypot(x - X, z - Z) < r + 0.3) || n.S.some(({ c, to }) => { const a = x - c.x, b = z - c.z, d = a * c.dx + b * c.dz, s = b * c.dx - a * c.dz; return d > 0.5 && to.some(([D, S]) => d < D && Math.abs(s / d - S / D) < r / d && top > c.y * (1 - d / D)); })));
  // and somebody who stands there: nothing comes before them from the knees up
  const people = (W) => [...(W.taken || []).filter(q => q.H > 5).map(q => [q.x, q.z]), ...W.root.children.filter(o => { let on = false; o.traverse(q => { on = on || /^(taki|mitsuha|person)$/.test(q.name); }); return on; }).map(o => [o.position.x, o.position.z])].filter(([x, z]) => Math.hypot(x - C[0].x, z - C[0].z) < 260);
  const before = (S, x, z, r, top) => C.some(c => { const a = x - c.x, b = z - c.z, d = a * c.dx + b * c.dz, s = b * c.dx - a * c.dz; return d > 0.5 && S.some(([X, Z]) => { const A = X - c.x, B = Z - c.z, D = A * c.dx + B * c.dz, q = B * c.dx - A * c.dz; return D > d && D < 34 && Math.abs(q) < D * c.wide && Math.abs(s / d - q / D) < (r + 0.2) / d + 0.8 / D && top > c.y + (0.9 - c.y) * d / D; }); });
  return { C, hides, bars, people, before, near: (x, z) => C.some(c => { const a = x - c.x, b = z - c.z, d = a * c.dx + b * c.dz, s = b * c.dx - a * c.dz; return d > 1.8 && d < Math.max(8, c.foot * 1.3) && Math.abs(s) < d * c.wide * 1.15; }) };
}
const BARE = true;      // (the film's two pictures of this hill: dark grass, not a flower on it. Only what a tap wakes is left; the places are still counted out, so that all that comes after stays where it is)
const drift = (x, z) => wave(x, z, 0.16, 2) + 0.5 * wave(x, z, 0.43, 7);
// flowers in front of everything: a handful wherever the lens comes close, as high as the line and the way before it let them stand. Gives back where: no grass grows in there
function* nearest(W, V, H, r, B0) {
  const at = [], F = [['cosmos', 1.05], ['nokongiku', 0.76]], L = [[[], []], [[], []]], room = W.low ? 1.7 : 1.25, S0 = V.people(W);
  const first = V.C.filter(c => c.tall && c.b < B0 + 4.5);      // (an upright picture is narrow: its lower corner on the open side is planted on purpose, the first thing one sees)
  for (const [n, c] of [...V.C.map(c => [5, c]), ...first.map(c => [6, c])]) { for (let i = 0; i < n; i++) { const own = n === 6, d = own ? c.foot * (1.0 + 0.5 * r()) : Math.max(2.3, c.foot * (0.34 + 0.86 * r())), s = (own ? 0.45 + 0.55 * r() : (2 * r() - 1) * 1.05) * c.wide * d, j = r() < 0.62 ? 0 : 1, v = r() < 0.5 ? 0 : 1, a = r() * TAU, x = c.x + c.dx * d - c.dz * s, z = c.z + c.dz * d + c.dx * s, y = H(x, z); if (W.gap(x, z) < 1.7 || at.some(q => Math.hypot(q[0] - x, q[1] - z) < room) || c.b > B0 + 7 && d > 4.5 && drift(x, z) < 0.80) continue;      // (at first a whole corner of them, then in drifts with dark grass between)
      const top = F[j][1] * LIFE, k = [1.2, 1.05, 0.9, 0.75, 0.6, 0.48, 0.38].find(k => (c.y - y - top * k) / d < c.low - 0.02 && !V.hides(x, z, 0.8, y + top * k * 1.15) && !V.bars(x, z, 0.9, y + top * k * 1.1) && W.clear(x, z, { hw: 0.7, H: top * k * 1.1, y })); if (!k || V.before(S0, x, z, 0.8, y + top * k * 1.15)) continue; at.push([x, z]); L[j][v].push([x, y - 0.04, z, a, k]); } yield; }
  if (BARE) return [];
  L.forEach((q, j) => q.forEach((list, v) => { if (!list.length) return; const [im] = W.many(posy(F[j][0], { seed: 2 + v, light: 1.0 }), list, { shadow: false });
    W.late.push(() => { const none = new THREE.Matrix4().makeScale(0, 0, 0), S = V.people(W); list.forEach(([x, y, z, , k], i) => { if (!V.before(S, x, z, 0.8, y + F[j][1] * LIFE * k * 1.15)) return; im.setMatrixAt(i, none); im.instanceMatrix.needsUpdate = true; }); }); }));
  return at;
}

export function* hill(W, B0, B1, { time = 'night', crest = null, seed = 3, broad = false, moon = null, turn = 0 } = {}) {
  const night = time === 'night', r = rng(seed * 13), L = midline(B0, B1, { w: 4 }), m0 = L.mid((B0 + B1) / 2), D = [m0.dx, m0.dz], S = broad ? 336 : Math.max(240, (B1 - B0) * 7.2 + 170);
  const c0 = crest === null ? null : L.mid(crest), P = c0 && { x: c0.x + c0.dx * 27 - c0.dz * 19, z: c0.z + c0.dz * 27 + c0.dx * 19 };
  // level round the way, then over the edge and down on every side; the crest, if there is one, stands before the sky
  const down = (x, z) => { const { r, d } = L.loc(x, z), on = (x - m0.x) * D[0] + (z - m0.z) * D[1], k = smooth((d - 6) / 26); return 1.5 * (wave(x, z, 0.09, 2) - 0.45) * smooth((d - 5) / 12) + 9 * (wave(x, z, 0.036, seed) - 0.45) * k + 5 * Math.exp(-(((r - 36) / 17) ** 2) - ((on + 6) / 34) ** 2) - 38 * smooth((-r - 32) / 100) - 36 * smooth((r - 58) / 100) - 34 * smooth((on - (B1 - B0) * 3.6 - 15) / 100); };
  const H = broad ? down : (x, z) => { const q = L.loc(x, z), out = Math.max(0, q.d - 9), past = Math.max(0, (x - m0.x) * D[0] + (z - m0.z) * D[1] - (B1 - B0) * 3.6 - 12), n = wave(x, z, 0.06, seed), roll = 1.5 * (wave(x, z, 0.09, 2) - 0.45) * smooth((q.d - 5) / 12); let y = roll - 30 * smooth((out - 13) / 75) - 26 * smooth(past / 80) + 1.6 * n * smooth(out / 14);
    if (P) { const e = Math.hypot(x - P.x, z - P.z) / 22; y += 6.0 * Math.exp(-e * e) * smooth((q.d - 5) / 12); } return y; };
  const V = moon && lens(B0, B1);
  const C = (moon ? [0x2b4c4c, 0x20424e, 0x40685e, 0x2a4c60, 0x55706e] : night ? [0x33573f, 0x264a40, 0x4a7450, 0x1f3a3c] : [0x6faa3c, 0x3f8a4c, 0xa6c24e, 0x4c8a50]).map(c => new THREE.Color(c)), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.11, 4) - 0.5) * 4) * 0.8).lerp(C[2], smooth((wave(x, z, 0.09, 0.6) - 0.5) * 4)).lerp(C[3], smooth((L.off(x, z) - (moon ? 14 : 40)) / (moon ? 34 : 60))).lerp(C[4] || c, moon && L.off(x, z) < 14 ? 0.7 * smooth((3.4 - W.gap(x, z)) / 2.4) : 0);      // (by moonlight the trodden edge of the way is paler)
  sheet(W, { x0: m0.x - S / 2, z0: m0.z - S / 2, w: S, d: S, step: 2, h: H, tone, mat: swardMat(), name: 'the hill' }); yield;
  const near = V ? yield* nearest(W, V, H, rng(seed * 29), B0) : [], covered = (x, z) => near.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.95);
  way(W, B0 - 3, B1 + 1, { kind: 'earth', ...(moon ? { tint: 0x5c6874, line: 0xb8cce2, glow: 0.07, moon } : night ? { tint: 0x6f7c86, line: 0xc8d8ea, glow: 0.10 } : {}) });
  grass(W, { x0: m0.x - S / 2, z0: m0.z - S / 2, w: S, d: S, tone, h: H, kinds: ['turf', 'low', 'tall'], season: night && !moon ? 'autumn' : 'summer', ...(moon ? { flowers: {} } : {}), ...(broad ? { reach: 96, flowers: { himejoon: 0.44, nadeshiko: 0.24, clover: 0.22 } } : (P || !night) && { reach: 80 }), keep: (x, z) => { const q = L.loc(x, z), top = P && Math.hypot(x - P.x, z - P.z) < 30 && x - P.x + z - P.z < 7; if (W.gap(x, z) < 1.1 || !top && (q.d > (broad ? 36 : night ? 25 : 34) || q.b < B0 - (broad ? 6 : 3) || q.b > B1 + 4) || covered(x, z)) return 0;
    // (over the edge of the hill it goes on, thirty metres each way, silver along the sky; only where one looks along at the two who stand there it is short: who.small)
    if (top) { const a = (x - P.x + z - P.z) * Math.SQRT1_2, c = (z - P.z - x + P.x) * Math.SQRT1_2 - 0.45 * a, e = Math.min(Math.abs(c + 2.6), Math.abs(c - 4.2)) - 0.5 * wave(x, z, 0.8, 4); if (a > -15 && a < 1.5 && e < 1.9) return e < 0.8 ? 1.5 : 2.5; if (Math.abs(c - 0.8) < 24 && wave(x, z, 0.24, 6) > 0.30) return a > 1.5 ? 3.5 : 3; }
    if (V && V.bars(x, z, 0.9, H(x, z) + 0.9)) return 1.5; if (V && q.b > 20 && q.d > 3 && drift(x, z) > 0.86 && V.near(x, z)) return 3; const n = q.d < 3.4 + 2.4 * wave(x, z, 0.5, 3) ? 1 : 2 + (wave(x, z, 0.2, 9) > 0.55 ? 1 : 0); return broad && q.d < 8 && !W.clear(x, z, { hw: 2.1, H: 2, y: H(x, z) }) ? n + 0.5 : n; } }); yield;        // (a half: grass, but no flowers)
  // woods far below, and ranges behind them
  if (broad) { const T = [[], [], [], []], ahead = (x, z) => { const { r } = L.loc(x, z), on = (x - m0.x) * D[0] + (z - m0.z) * D[1]; return on > -20 && r > -46 && r < 40; }; for (let i = 0; i < 2600; i++) { const x = m0.x + (r() - 0.5) * (S - 16), z = m0.z + (r() - 0.5) * (S - 16), y = H(x, z), k = 0.75 + 0.5 * r(); if (L.off(x, z) < 40 || wave(x, z, 0.055, 5) < 0.50 || ahead(x, z) && y + 11 * k > -3 || T.some(l => l.some(q => Math.hypot(q[0] - x, q[2] - z) < 4.4)) || !W.clear(x, z, { hw: 4, H: 10 * k, y })) continue; T[i % 7 === 0 ? 3 : i % 3].push([x, y - 0.4, z, r() * TAU, k]); }
    [paintedTree('broad', 1, 10), paintedTree('broad', 2, 9), paintedTree('broad', 4, 11), paintedTree('cedar', 1, 13)].forEach((o, i) => W.many(o, T[i], { shadow: false })); }
  else { const F = [[], [], []]; for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = S / 2 * (0.45 + 0.5 * r()), x = m0.x + Math.cos(a) * d, z = m0.z + Math.sin(a) * d; if (L.off(x, z) < 58 || (i & 1) && night || wave(x, z, 0.05, 5) < 0.42) continue; F[i % 3].push([x, H(x, z) - 0.6, z, r() * TAU, 0.8 + r() * 0.7]); } const h = night ? { hue: 0.44, sat: 0.24, light: 0.20 } : {}; [farTree(1, { ...h, tiny: true }), farTree(2, { ...h, tiny: true }), farFir(1, { ...h, tiny: true })].forEach((o, i) => W.many(o, F[i], { shadow: false })); }
  horizon(W, m0.x, m0.z, 4, B0 + 0.2, B1, { round: true, haze: night ? 1.25 : 1, turn }); yield;
  const lit = stretch(W, B0, B1, { colour: night ? 0xc4e6ff : 0xfffae0, power: 0.75, half: 0.55 });
  // on every corner a handful of flowers comes up out of the grass
  const all = []; corners(B0, B1).forEach((q, i) => { const kinds = moon ? ['nokongiku', 'cosmos', 'nokongiku'] : night ? ['nokongiku', 'cosmos', 'waremoko'] : ['himejoon', 'nadeshiko', 'cosmos'], up = []; for (let j = 0; j < 2; j++) { const p = q.ahead(3.0 + 0.6 * j, (j - 0.5) * 2.2), f = kinds[(i + j) % 3]; if (W.gap(p.x, p.z) < 1.5 || !W.clear(p.x, p.z, { hw: 0.8, H: 1.7, y: H(p.x, p.z) })) continue; const o = posy(f, { seed: 1 + (i + j) % 4, closed: 0.45, light: night ? 0.8 : 1.4 }); W.add(o, p.x, p.z, { y: H(p.x, p.z) - 0.04, ry: i }); up.push(o); all.push(o); }
    W.onTap(q.beat, () => { lit.go(q); for (const o of up) o.userData.react(); }); }); W.late.push(() => clearing(W, all));
  yield; return { H, L, P };
}
