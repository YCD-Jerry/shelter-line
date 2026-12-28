// The guard rail of a country road, as it stands beside every road round the lake: a ribbon of pressed steel with two ribs, painted
// white long ago, the panels lapped and bolted to round posts with a cap. Rust comes out under the bolts and along the lower lip,
// what the lorries threw up lies between the ribs.
//
//   const { ribbon, x, z, posts, at } = guardrail(runs, { side: 1 });  W.add(ribbon, x, z);  W.many(posts, at);
//     runs   [[[x, z], ...], ...]: every run of it, close enough together for its bends. On level ground, y 0
//     side   1: the road lies to the left of that direction, the ribs bulge toward it     -1: to the right
//     top    how high its upper lip lies. With 1.22 its lower rib is as high as the line, so solids.js finds the whole of it
//     ends   true: each run ends in a piece that curls away from the road
//     ribbon a mesh that belongs at x, z      posts  one post, `at` [[x, y, z, turn, 1], ...] is where it stands
import * as THREE from 'three';
import { once, canvasTex, rng, mesh } from 'models/core.js';
import { LIFE } from './size.js';

// the ribbon from its upper to its lower lip, metres of the real thing: how high over its middle, how far out toward the road
const HALF = [[0.175, 0.012], [0.160, 0.018], [0.141, 0.046], [0.122, 0.068], [0.082, 0.070], [0.062, 0.052], [0.028, 0.006]], RIBS = [...HALF, [0, 0], ...HALF.map(([y, d]) => [-y, d]).reverse()];
const RUN = RIBS.reduce((L, [y, d], i) => { L.push(i ? L[i - 1] + Math.hypot(y - RIBS[i - 1][0], d - RIBS[i - 1][1]) : 0); return L; }, []), V = RUN.map(l => l / RUN.at(-1));
const OUT = RIBS.map((_, i) => { const a = RIBS[Math.max(0, i - 1)], b = RIBS[Math.min(RIBS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[0] - b[0]) / l, (b[1] - a[1]) / l]; });      // (toward the road, up)
const PANEL = 4 * LIFE, SUB = 4, W = 1024, H = 128, POST = 64;

// two panels, unrolled, one below the other, and a post laid on its side
const picture = () => once('guard rail picture', () => { const t = canvasTex(W, 2 * H + POST, (g) => {
  const r = rng(12), RUST = (a) => `rgba(${112 + r() * 26 | 0},${62 + r() * 18 | 0},34,${a})`, soot = (a) => `rgba(66,70,72,${a})`;
  const blot = (x, y, w, h, c) => { const G = g.createRadialGradient(0, 0, 0, 0, 0, 1); G.addColorStop(0, c); G.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y); g.scale(w, h); g.fillStyle = G; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const run = (x, y, l, w, c) => { const G = g.createLinearGradient(0, y, 0, y + l); G.addColorStop(0, c); G.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = G; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * 0.2, y + l); g.lineTo(x - w * 0.2, y + l); g.fill(); };
  const bolt = (x, y, old) => { run(x + (r() - 0.5) * 2, y + 2, 10 + r() * 26 * old, 5, RUST(0.25 + 0.35 * old)); g.fillStyle = 'rgba(40,44,48,.55)'; g.beginPath(); g.arc(x + 0.8, y + 1.4, 5.2, 0, 7); g.fill(); g.fillStyle = old > 0.6 ? '#9a8674' : '#b9bfc2'; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 1.2, y - 1.4, 1.5, 0, 7); g.fill(); };
  for (const p of [0, 1]) { const R = (k) => Math.round(V[k] * H); g.save(); g.beginPath(); g.rect(0, p * H, W, H); g.clip(); g.translate(0, p * H); g.fillStyle = p ? '#cdd2d3' : '#d6dadb'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) blot(r() * W, r() * H, 40 + r() * 130, 8 + r() * 26, r() < 0.5 ? 'rgba(255,255,255,0.10)' : soot(0.07));
    // what lies in the hollow between the ribs and on the lower lip, and runs down from there
    for (let i = 0; i < 46; i++) { blot(r() * W, R(7) + 6 + r() * 6, 30 + r() * 70, 5 + r() * 6, soot(0.16)); blot(r() * W, H - 4, 30 + r() * 80, 6 + r() * 8, soot(0.18)); }
    for (let i = 0; i < 70; i++) run(r() * W, r() < 0.5 ? R(3) : R(8) + 4, 16 + r() * 34, 2 + r() * 5, soot(0.10 + 0.10 * r()));
    // paint knocked off the ribs, where something went along them: bare steel, brown at its rim
    for (let i = 0; i < (p ? 7 : 4); i++) { let x = r() * W, y = (r() < 0.5 ? R(3) : R(10)) + r() * 8; for (let j = 0; j < 3; j++) { const l = 8 + r() * 30; g.strokeStyle = RUST(0.35 + 0.2 * r()); g.lineWidth = 1.4 + r() * 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 2); g.stroke(); x += l * (0.6 + r()); y += (r() - 0.5) * 5; } if (r() < 0.5) run(x, y + 1, 12 + r() * 22, 3, RUST(0.35)); }
    // rust along both lips
    for (let i = 0; i < 90; i++) { const x = r() * W, up = r() < 0.3; blot(x, up ? 1 : H - 1, 3 + r() * (p ? 22 : 12), 2 + r() * 5, RUST(0.35 + r() * 0.4)); }
    if (p) for (const x of [250, 262, 700]) run(x + r() * 6, R(9), 34, 9, RUST(0.5));
    // the lap: the next panel lies over this one, eight bolts through both; a bolt to the post in the middle
    g.fillStyle = 'rgba(40,46,52,.55)'; g.fillRect(80, 0, 2.2, H); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(77.6, 0, 2, H); for (const x of [16, 62]) for (const k of [2.2, 5.6, 8.4, 11.8]) { const i = Math.floor(k), y = (V[i] + (V[i + 1] - V[i]) * (k - i)) * H; bolt(x, y, r()); }
    for (const x of [40, W / 2]) { g.fillStyle = 'rgba(30,34,38,.75)'; g.fillRect(x - 9, R(7) - 3.4, 18, 6.8); bolt(x, R(7), 0.8 * r()); } g.restore(); }
  // the post, its foot at the left
  g.save(); g.translate(0, 2 * H); g.fillStyle = '#b9bfc1'; g.fillRect(0, 0, W, POST); for (let i = 0; i < 40; i++) blot(r() * W, r() * POST, 30 + r() * 120, 3 + r() * 8, soot(0.10)); { const G = g.createLinearGradient(0, 0, 260, 0); G.addColorStop(0, 'rgba(84,66,46,.75)'); G.addColorStop(0.5, 'rgba(96,86,70,.30)'); G.addColorStop(1, 'rgba(96,86,70,0)'); g.fillStyle = G; g.fillRect(0, 0, 260, POST); } for (let i = 0; i < 22; i++) blot(r() * 330, r() * POST, 6 + r() * 26, 2 + r() * 4, RUST(0.5)); g.restore();
}); t.anisotropy = 8; return t; });
const mat = () => once('guard rail', () => { const m = new THREE.MeshStandardMaterial({ map: picture(), color: 0xd6dbdc, roughness: 0.78, side: THREE.DoubleSide }); m.defines.LOOK_ROCK = ''; return m; });      // (dull, and next to no light of the sky on its edges: at night a white band along the road would be a second way)

// one post: a pipe, its cap as high as the upper lip, its axis at x 0, z 0
const SLIM = 0.06 * LIFE;
const postGeo = (top) => once('guard rail post' + top, () => { const y0 = -0.4, pts = [[SLIM, y0], [SLIM, top - 0.10], [SLIM * 1.14, top - 0.10], [SLIM * 1.14, top - 0.04], [0, top + 0.015]], n = 8, P = [], N = [], U = [], I = [];
  for (const s of [1, 3, 4]) { const [a, y] = pts[s - 1], [b, z] = pts[s], l = Math.hypot(b - a, z - y), nr = (z - y) / l, ny = (a - b) / l, k = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); P.push(c * a, y, q * a, c * b, z, q * b); N.push(c * nr, ny, q * nr, c * nr, ny, q * nr); for (const h of [y, z]) U.push((h - y0) / (top - y0 + 0.1) * 0.98 + 0.01, 1 - (2 * H + 3 + (POST - 6) * i / n) / (2 * H + POST)); if (i < n) { I.push(k + 2 * i, k + 2 * i + 1, k + 2 * i + 2); if (b) I.push(k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g; });

export function guardrail(runs, { side = 1, top = 1.22, ends = true, seed = 3 } = {}) {
  const [cx, cz] = runs[0][runs[0].length >> 1], P = [], N = [], U = [], I = [], at = [], r = rng(seed), M = RIBS.length, Y = top - RIBS[0][0] * LIFE, off = -side * (SLIM + 0.02);
  for (const run of runs) { if (run.length < 2) continue;
    // its length laid out again in steps of a quarter of a panel
    const S = [0]; for (let i = 1; i < run.length; i++) S.push(S[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1])); const len = S.at(-1), n = Math.max(1, Math.round(len / PANEL * SUB)), step = len / n; let j = 0;
    const spot = (s) => { while (j < run.length - 2 && S[j + 1] < s) j++; while (j && S[j] > s) j--; const k = (s - S[j]) / (S[j + 1] - S[j] || 1); return [run[j][0] + (run[j + 1][0] - run[j][0]) * k, run[j][1] + (run[j + 1][1] - run[j][1]) * k]; }, D = Array.from({ length: n + 1 }, (_, i) => spot(Math.min(len, i * step)));
    const dir = (i) => { const a = D[Math.max(0, i - 1)], b = D[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const ring = ([x, z], [dx, dz], u, p) => { const ox = dz * side, oz = -dx * side, k = P.length / 3; RIBS.forEach(([y, d], q) => { P.push(x - cx + ox * d * LIFE, Y + y * LIFE, z - cz + oz * d * LIFE); N.push(ox * OUT[q][0], OUT[q][1], oz * OUT[q][0]); U.push(0.002 + u * 0.996, 1 - (p * H + 2 + (H - 4) * V[q]) / (2 * H + POST)); }); return k; }, skin = (a, b) => { if (side < 0) [a, b] = [b, a]; for (let q = 0; q < M - 1; q++) I.push(a + q, b + q, a + q + 1, b + q, b + q + 1, a + q + 1); };
    for (let i = 0; i < n; i += SUB) { const e = Math.min(n, i + SUB), p = r() < 0.4 ? 1 : 0; let k = ring(D[i], dir(i), 0, p), [ax, az] = dir(i); for (let q = i + 1; q <= e; q++) { const [bx, bz] = dir(q); if (q < e && Math.abs(ax * dir(q + 1)[1] - az * dir(q + 1)[0]) < 0.05) continue; const m = ring(D[q], [bx, bz], (q - i) / SUB, p); skin(k, m); k = m; [ax, az] = [bx, bz]; } }      // (a ring at every joint, and between two joints only where it bends)
    // its ends go round, away from whoever drives into them
    if (ends) for (const e of [0, 1]) { const s = e ? 1 : -1, d0 = dir(e ? n : 0); let [x, z] = D[e ? n : 0], a = Math.atan2(d0[1] * s, d0[0] * s), was = null; for (let q = 0; q <= 6; q++) { const c = [Math.cos(a) * s, Math.sin(a) * s], k = ring([x, z], c, 0.62 + 0.05 * q, 0); if (was !== null) e ? skin(was, k) : skin(k, was); was = k; const l = q ? 0.20 : 0.45; a += (q ? 0.62 : 0.2) * side * s; x += Math.cos(a) * l; z += Math.sin(a) * l; } }
    for (let i = 0; i <= n; i += SUB / 2) { const [dx, dz] = dir(i), q = 0.28 * (dx || dz ? 1 : 0), w = i === n ? -q : i ? 0 : q; at.push([D[i][0] + dx * w + dz * off, 0, D[i][1] + dz * w - dx * off, Math.atan2(dx, dz), 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
  const ribbon = mesh(g, mat()), posts = mesh(postGeo(top), mat()); ribbon.name = posts.name = 'road rail'; ribbon.userData.hangs = 'on its posts'; return { ribbon, x: cx, z: cz, posts, at };
}
