// The asphalt of a village lane, as old as the houses along it: laid piece by piece, dug up for a pipe and closed again, cracked
// where the lorries go, its edge broken off and grown into. All of it stays faint: the way that is painted on it comes first.
//
//   W.add(oldRoad(L, b0, b1, { edge, colour }), 0, 0, { y: 0.012 })
//     L       the middle of the lane (land.js midline)
//     edge    (x, z, { b, r }) => metres to the edge of the road, less than 0 on it: what the turf beside it asks as well
//     colour  of the asphalt      from, to   how far to the left and right of the middle it may reach
//   strip(rows, colour)      the same surface for any other road. rows: [x, z of its left edge, x, z of its right edge, r of the left, r of the right], one after the other
import * as THREE from 'three';
import { once, rng, mesh, smooth } from 'models/core.js';
import { groundMat } from '../engine/ground.js';
import { damp } from './damp.js';

// Broken plates, seen from above, a piece that fits on to itself on all sides: red how light a plate is, green the gaps, blue
// the lip of a gap that looks to one side. Not every plate has come loose all round: a third of the gaps are left out.
const N = 512, CELLS = 8, TILE = 9;
const plates = () => once('old road plates', () => { const r = rng(5), at = Array.from({ length: CELLS * CELLS }, () => [0.12 + 0.76 * r(), 0.12 + 0.76 * r(), r()]), D = new Uint8Array(N * N * 4), S = CELLS / N, two = Math.PI * 2 / CELLS, mod = (a) => (a % CELLS + CELLS) % CELLS;
  for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { let u = x * S, v = y * S; const a = u * two, b = v * two;
    u += 0.10 * Math.sin(3 * b + 1.3 * Math.sin(2 * a)) + 0.05 * Math.sin(11 * b + 4 * a + 1) + 0.025 * Math.sin(23 * b - 9 * a); v += 0.10 * Math.sin(3 * a + 1.7 * Math.sin(2 * b) + 2) + 0.05 * Math.sin(13 * a - 3 * b) + 0.025 * Math.sin(27 * a + 7 * b);
    const i = Math.floor(u), j = Math.floor(v); let d1 = 9, px = 0, py = 0, id = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = mod(j + q) * CELLS + mod(i + p), X = i + p + at[c][0], Y = j + q + at[c][1], d = (X - u) ** 2 + (Y - v) ** 2; if (d < d1) { d1 = d; px = X; py = Y; id = c; } }
    let gap = 0, lip = 0;
    for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const c = mod(j + q) * CELLS + mod(i + p); if (c === id) continue; const X = i + p + at[c][0], Y = j + q + at[c][1], dx = X - px, dy = Y - py, l = Math.hypot(dx, dy); if (l > 2) continue; const e = ((px + X) / 2 - u) * dx / l + ((py + Y) / 2 - v) * dy / l, h = (Math.min(c, id) * 37 + Math.max(c, id) * 101) % 97 / 97; if (h < 0.34) continue; const w = 0.008 + 0.022 * h * h;
      gap = Math.max(gap, 1 - smooth((e - w) / 0.026)); if (dx - dy > 0) lip = Math.max(lip, (1 - smooth((e - w - 0.02) / 0.05)) * smooth((e - w) / 0.02)); }
    D[o] = 255 * at[id][2]; D[o + 1] = 255 * gap; D[o + 2] = 255 * lip; D[o + 3] = 255; }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.name = 'old road'; t.needsUpdate = true; return t; });

// s: metres along the lane, r: to the right of its middle, e: metres to the nearer edge
const PAINT = `{ float s = vLn.x, r = vLn.y, e = min(vLn.z, vLn.w) - 0.20 * gN(p * 1.6) - 0.10 * gN(p * 6.1); if (e < 0.0) discard;
  float far = length(vViewPosition), near = 1.0 - smoothstep(22.0, 90.0, far), close = 1.0 - smoothstep(8.0, 26.0, far);
  c *= 0.90 + 0.20 * (gN(p * 2.7) * 0.4 + gN(p * 9.0) * 0.6 * fine + 0.3 * (1.0 - fine)); c *= 1.0 + 0.16 * (gN(p * 31.0) - 0.5) * close; c *= 0.95 + 0.10 * gN(vec2(s * 0.11, r * 0.5));
  // where it was dug up and closed again: a square of newer asphalt, and a long one over the pipe that runs along the lane
  vec2 g = vec2(s / 9.0, (r + 8.0) / 4.0), id = floor(g), f = fract(g) * vec2(9.0, 4.0), h = vec2(0.9 + 1.7 * gH(id + 3.0), 0.6 + 0.8 * gH(id + 5.0)), m = h + 0.3 + (vec2(8.4, 3.4) - 2.0 * h) * vec2(gH(id + 7.0), gH(id + 9.0)), q = abs(f - m) - h; float pd = max(q.x, q.y), on = step(gH(id + 17.0), 0.24), k = floor(s / 41.0), pipe = max(abs(r - 2.7) - 0.55, abs(fract(s / 41.0) - 0.5) * 41.0 - 8.0 - 11.0 * gH(vec2(k, 3.0))), dug = max(on * (1.0 - smoothstep(-0.03, 0.03, pd)), 1.0 - smoothstep(-0.03, 0.03, pipe)), seam = max(on * gLine(abs(pd), 0.05), gLine(abs(pipe), 0.05));
  // loose plates, in patches and never the same way round
  float z1 = smoothstep(0.46, 0.60, gN(p * 0.17 + 3.0)), z2 = smoothstep(0.44, 0.58, gN(p * 0.14 + 31.0)) * (1.0 - z1); vec3 a = texture2D(lnT, p / ${TILE.toFixed(1)}).rgb * z1 + texture2D(lnT, vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) / 12.7 + 0.31).rgb * z2; a *= 1.0 - dug; float z = (z1 + z2) * (1.0 - dug);
  // the edge: earth on it, moss in its gaps
  float rim = 1.0 - smoothstep(0.0, 1.5, e + 0.9 * (gN(p * 0.8) - 0.5));
  c *= 1.0 - 0.07 * dug; c *= 1.0 + 0.09 * (a.r - 0.5 * z); c *= 1.0 + 0.07 * a.b * near; c = mix(c, c * mix(vec3(0.66, 0.67, 0.70), vec3(0.50, 0.62, 0.36), rim), a.g * (0.26 + 0.40 * near)); c *= 1.0 - 0.20 * seam * near;
  c = mix(c, c * vec3(0.88, 0.86, 0.72), rim * 0.85); c *= 1.0 - 0.16 * rim * smoothstep(0.62, 0.74, gN(p * 7.0)) * fine; c *= 1.0 - 0.42 * gLine(e, 0.06) * near; rough = 0.95; }`;
const plain = (colour) => { const m = groundMat(PAINT, { colour, uniforms: { lnT: { value: plates() } }, tools: 'uniform sampler2D lnT; varying vec4 vLn;', name: 'old road' }), was = m.onBeforeCompile; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -1;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = 'attribute vec4 aLn; varying vec4 vLn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLn = aLn;'); }; return m; }, mat = (colour) => once('old road ' + colour, () => plain(colour));

export function oldRoad(L, b0, b1, { edge, colour = 0x74777e, from = -8.3, to = 7.4, step = 0.1, dew = null } = {}) {
  const rows = [], sd = (b, r) => { const q = L.bank(b, r); return edge(q.x, q.z, { b, r }); };
  // how far it goes on one side of the middle at beat b: outward in steps until the turf begins, then to where it does
  const reach = (b, s, end) => { let r = s * 2, e = sd(b, r); while (Math.abs(r) < Math.abs(end)) { const n = r + s * 0.25, f = sd(b, n); if (f >= 0) return r + s * 0.25 * e / (e - f); r = n; e = f; } return end; };
  const n = Math.ceil((b1 - b0) / step); for (let i = 0; i <= n; i++) { const b = b0 + i * step, l = reach(b, -1, from), h = reach(b, 1, to), a = L.bank(b, l), c = L.bank(b, h); rows.push([a.x, a.z, c.x, c.z, l, h]); }
  const o = strip(rows, colour, dew); o.name = 'the lane'; return o;
}
// (dew: the settings of damp() when dew or a little rain still lies on it, else it is dry)
export function strip(rows, colour = 0x74777e, dew = null) {
  const P = [], M = [], A = [], I = []; let S = 0, was = null; rows.forEach(([x, z, u, w, l, h], i) => { const t = -l / (h - l), m = [x + (u - x) * t, z + (w - z) * t]; S += was ? Math.hypot(m[0] - was[0], m[1] - was[1]) : 0; was = m; P.push(x, 0, z, u, 0, w); M.push(0, 1, 0, 0, 1, 0); A.push(S + 200, l, 0, h - l, S + 200, h, h - l, 0); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('aLn', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeBoundingSphere(); return mesh(g, dew ? once('dewy lane ' + colour + JSON.stringify(dew), () => damp(plain(colour), { value: dew.wet ?? 1 }, { mirror: false, ...dew })) : mat(colour), 0, 0, 0, false);
}
