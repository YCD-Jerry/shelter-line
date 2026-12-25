// Ropes of rice straw, twisted of three strands, as they are made every January in the villages of Ōmi and Yamato: one round the stem of the oldest tree of a wood; or one as thick
// as a man, hung between two old trees right across the way, where the village ends and the mountain begins. Folded white paper and bundles of straw hang from them, loose straws
// stand off all along. The great one is one single rope: it comes round the one stem, hangs over the way, goes round the other stem, and its two ends hang down frayed.
//
//   const R = strawRope({ a: { x, z, r }, b: { x, z, r }, y: 9, sag: 1.8, thick: 0.5 })      everything in the world's own metres
//   const Q = strawRing({ at: { x, z, r }, y: 6, face: [dx, dz], thick: 0.3 })               face: the side from which one sees it
//   W.add(R, 0, 0)
//     a, b     the two stems, seen by who comes along the way: left, right. r: how thick each is there: a number (half across) or r(angle), angle in the x-z plane
//     y        how high it is tied; sag: how far it hangs down in the middle; thick: half across in the middle (it grows thinner to both ends)
//     turns    how often it goes round each stem
//     papers, tassels    how many of them; seed: another rope
//   R.userData.move(t, gust)      every frame: t seconds, gust 0..1 (somebody goes by below): it swings, paper and straw a little after it
//   stemAt(tree, y)               { x, z, r } of an oldCedar() that stands in the world, at height y
import * as THREE from 'three';
import { once, mesh, held, tileTex } from './core.js';

const { sin, cos, PI, min, max, round, floor, abs, hypot, atan2 } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rng = (s) => { let a = (s * 2654435761 + 57) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// stalks beside and over each other, each with its own light side and the shade it throws on the next. 1.1 m round a strand, 1.1 m along it
const stalks = () => once('straw stalks', () => { const t = tileTex(512, 512, (g, w, h) => { const r = rng(12); g.fillStyle = '#6d5529'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h, l = 90 + 240 * r(), a = 0.10 + 0.10 * (r() - 0.5), W = 2.2 + 2.6 * r(), age = r(), c = age < 0.12 ? [150, 146, 92] : age < 0.30 ? [142, 108, 58] : age < 0.72 ? [198, 164, 98] : [226, 200, 138], line = (dx, k, col) => { g.strokeStyle = col; g.lineWidth = W * k; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox < -60 || x + ox > w + 60 || y + oy < -340 || y + oy > h + 60) continue; g.beginPath(); g.moveTo(x + ox + dx, y + oy); g.lineTo(x + ox + dx + l * a, y + oy + l); g.stroke(); } };
    line(W * 0.55, 1.1, 'rgba(48,32,12,.55)'); line(0, 1, `rgb(${c.map(v => round(v * (0.86 + 0.14 * r())))})`); line(-W * 0.22, 0.28, 'rgba(255,246,214,.40)'); } }); t.anisotropy = 8; return t; });

// how it swings. aHang: how far it goes with the rope (1 in the middle, 0 where it is tied), metres below its own pin, its own time
const SWING = `
  { float slow = sin(uSt * 0.83 + 1.0) * 0.6 + sin(uSt * 1.31) * 0.4, q = 0.10 * slow + 0.42 * uSg * sin(uSt * 4.1), p = 0.10 * sin(uSt * 1.9 + aHang.z) + 0.07 * sin(uSt * 3.3 + aHang.z * 2.7) + 0.55 * uSg * sin(uSt * 5.2 - 0.9 + aHang.z * 0.5);
    transformed += uSw * (aHang.x * q + aHang.y * (p + 0.4 * q)); transformed.y += 0.5 * aHang.y * p * p; }`;
const swing = (m, U, dir) => { m.onBeforeCompile = (s) => { s.uniforms.uSt = U.t; s.uniforms.uSg = U.gust; s.uniforms.uSw = { value: dir }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aHang; uniform float uSt, uSg; uniform vec3 uSw;').replace('#include <begin_vertex>', '#include <begin_vertex>' + SWING); }; m.customProgramCacheKey = () => 'straw rope'; return m; };

// a heap of triangles: position, uv, how light, how it hangs
class Heap { constructor() { this.p = []; this.u = []; this.c = []; this.h = []; this.i = []; } get n() { return this.p.length / 3; }
  v(p, u, c, h) { this.p.push(p.x, p.y, p.z); this.u.push(...u); this.c.push(c, c, c); this.h.push(...h); return this.n - 1; }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['uv', this.u, 2], ['color', this.c, 3], ['aHang', this.h, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 1.5; return g; } }

class Rope {
  constructor(seed) { this.r = rng(seed * 13 + 2); this.S = new Heap(); this.P = new Heap(); }
  // pts: [[where, how far it goes with the swing], ...]; T(m, u): half across. Three strands, each a tube of its own along its own winding line, and loose straws
  lay(pts, T, { N = 330, loose = 420 } = {}) {
    const { r, S } = this, curve = new THREE.CatmullRomCurve3(pts.map(p => p[0]), false, 'centripetal'), long = curve.getLength(), n1 = pts.length - 1;
    const at = this.at = Array.from({ length: N + 1 }, (_, k) => { const t = curve.getUtoTmapping(k / N), i = min(n1 - 1, floor(t * n1)), m = lerp(pts[i][1], pts[i + 1][1], t * n1 - i); return { p: curve.getPoint(t), m, T: T(m, k / N), s: k / N * long }; });
    let psi = 0; const X = V3(), Y = V3(), tan = V3(); at.forEach((q, k) => { tan.subVectors(at[min(N, k + 1)].p, at[max(0, k - 1)].p).normalize(); if (!k) X.set(0, 1, 0); X.addScaledVector(tan, -X.dot(tan)).normalize(); Y.crossVectors(tan, X); q.X = X.clone(); q.Y = Y.clone(); q.t = tan.clone(); q.psi = psi; psi += TAU * (long / N) / (6.4 * q.T); });
    const M = 11; for (let s = 0; s < 3; s++) { const C = at.map(q => { const e = q.psi + s * TAU / 3; return q.p.clone().addScaledVector(q.X, cos(e) * q.T * 0.545).addScaledVector(q.Y, sin(e) * q.T * 0.545); }), base = S.n, t = V3(), x = V3(0, 1, 0), z = V3(); let run = 0;
      C.forEach((c, k) => { t.subVectors(C[min(N, k + 1)], C[max(0, k - 1)]).normalize(); if (!k) x.set(0, 1, 0); x.addScaledVector(t, -x.dot(t)).normalize(); z.crossVectors(x, t); if (k) run += c.distanceTo(C[k - 1]); const q = at[k], w = q.T * 0.475 * (1 + 0.05 * sin(k * 0.9 + s * 2)), out = V3().subVectors(c, q.p).normalize();
        for (let j = 0; j <= M; j++) { const e = j / M * TAU, d = V3().addScaledVector(x, cos(e)).addScaledVector(z, sin(e)), deep = clamp(0.5 + 0.75 * d.dot(out)); S.v(d.clone().multiplyScalar(w).add(c), [j / M + s * 0.31, run / 1.1], 0.34 + 0.66 * smooth(deep * 1.25), [q.m, 0, 0]); } });
      for (let k = 0; k < N; k++) for (let j = 0; j < M; j++) { const p = base + k * (M + 1) + j, o = p + M + 1; S.i.push(p, p + 1, o, p + 1, o + 1, o); } }
    for (let i = 0; i < loose; i++) { const q = at[floor(r() * N)], e = r() * TAU, o = V3().addScaledVector(q.X, cos(e)).addScaledVector(q.Y, sin(e)), d = q.t.clone().multiplyScalar(r() < 0.5 ? 1 : -1).addScaledVector(o, 0.25 + 0.7 * r()).normalize(); this.stalk(q.p.clone().addScaledVector(o, q.T * 0.88), d, (0.18 + 0.42 * r()) * clamp(q.T / 0.4, 0.5, 1), 0.022, 0.85 + 0.5 * r(), () => [q.m, 0, 0]); }
    return this;
  }
  // one thin stalk: from p along d, l long, w wide, bending down a little
  stalk(p, d, l, w, c, h, droop = 0.25) { const { S, r } = this, sd = V3().crossVectors(d, V3(0, 1, 0)); if (sd.lengthSq() < 1e-3) { const e = r() * TAU; sd.set(cos(e), 0, sin(e)); } sd.normalize().multiplyScalar(w / 2); const u = r(), m = p.clone().addScaledVector(d, l * 0.55), e = p.clone().addScaledVector(d, l); m.y -= droop * l * 0.18; e.y -= droop * l * 0.62; const v = (q, k, t) => S.v(q.clone().addScaledVector(sd, k), [u + 0.01 * k, t * l], c, h(q)); const i = v(p, -1, 0); v(p, 1, 0); v(m, -0.9, 0.5); v(m, 0.9, 0.5); v(e, 0, 1); S.i.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
  // straw side by side, all from about p along dir, spreading
  broom(p, dir, l, w, m, ph, soft, n, spread) { const { r } = this, pin = p.y; for (let i = 0; i < n; i++) { const e = r() * TAU, k = Math.sqrt(r()), d = dir.clone().add(V3(cos(e) * k * spread, 0, sin(e) * k * spread)).normalize(), s = p.clone().add(V3(cos(e) * k * w, 0, sin(e) * k * w)); this.stalk(s, d, l * (0.78 + 0.34 * r()), 0.034, 0.55 + 0.65 * k * r() + 0.25 * r(), (q) => [m, max(0, pin - q.y) * soft, ph], 0); } }
  // its two ends, frayed, hanging beside the stem
  ends(l = 1.5, n = 150) { const { at, r } = this; for (const [q, s] of [[at[0], -1], [at[at.length - 1], 1]]) this.broom(q.p.clone(), q.t.clone().multiplyScalar(0.35 * s).add(V3(0, -1, 0)).normalize(), l, q.T * 0.8, 0, r() * 6, 0.12, n, 0.16); }
  // a bundle of straw under the rope: thin at its neck, where a cord goes round it, spread out below
  tassel(q, l) { const { S, r } = this, p = q.p.clone().add(V3(0, -q.T * 0.5, 0)), ph = r() * 6; this.broom(p, V3(0, -1, 0), l, 0.10, q.m, ph, 0.16, 190, 0.17);
    const y0 = p.y - q.T * 0.5 - 0.20; for (let c = 0; c < 3; c++) { const b0 = S.n, yc = y0 - c * 0.062; for (let j = 0; j <= 12; j++) for (let k = 0; k < 5; k++) { const e = j / 12 * TAU, f = k / 4 * TAU, w0 = 0.150 + 0.036 * cos(f); S.v(V3(p.x + cos(e) * w0, yc + 0.036 * sin(f), p.z + sin(e) * w0), [f / TAU * 0.2, j / 12], 0.75 + 0.35 * cos(f), [q.m, (p.y - yc) * 0.16, ph]); } for (let j = 0; j < 12; j++) for (let k = 0; k < 4; k++) { const m = b0 + j * 5 + k; S.i.push(m, m + 1, m + 5, m + 1, m + 6, m + 5); } } }
  // the paper: one strip, cut from both sides in turn and folded over, so that it hangs in steps like lightning. U: along its width, k: its size
  paper(q, U, k, out = null) { const { P, r } = this, p = q.p.clone().add(V3(0, -q.T * 0.6, 0)), ph = r() * 6, G = out || V3(-U.z, 0, U.x); let x0 = -0.17, y0 = -q.T * 0.2, z0 = 0; if (out) p.addScaledVector(out, q.T * 0.5);
    for (let s = 0; s < 5; s++) { const w = 0.36, h = s ? 0.44 : 0.52, sl = 0.14, tilt = (s & 1 ? -1 : 1) * 0.085, b0 = P.n, put = (u, v, z, c) => { const o = p.clone().addScaledVector(U, u * k).addScaledVector(G, z * k); o.y += v * k; P.v(o, [u, v], c, [q.m, max(0, -v * k) * (out ? 0.16 : 0.34), ph]); }, shade = s ? 0.74 : 0.9;
      put(x0, y0, z0, shade); put(x0 + w, y0, z0 + tilt, shade); put(x0 + sl, y0 - h, z0 + 0.03, 1); put(x0 + w + sl, y0 - h, z0 + 0.03 + tilt, 1); P.i.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3); y0 -= h * 0.80; x0 += sl - 0.20 + (s & 1 ? 0.02 : -0.02); z0 += 0.05; } }
  // dir: the way it swings (somebody goes by in that direction)
  done(dir) { const G = new THREE.Group(), U = held({ t: { value: 0 }, gust: { value: 0 } }), straw = swing(new THREE.MeshStandardMaterial({ map: stalks(), bumpMap: stalks(), bumpScale: 3.0, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }), U, dir), paper = swing(new THREE.MeshStandardMaterial({ color: 0xf6f4ec, emissive: 0xfff2d8, emissiveIntensity: 0.20, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), U, dir);      // (it is thin: what light falls on its back shines through)
    const o1 = mesh(this.S.geo(), straw), o2 = mesh(this.P.geo(), paper); o1.name = 'straw rope'; o2.name = 'folded paper'; o1.receiveShadow = o2.receiveShadow = true; G.add(o1, o2); G.name = 'straw rope'; G.userData.move = (t, gust = 0) => { U.t.value = t; U.gust.value = gust; }; return G; }
}

export function strawRope({ a, b, y = 9, sag = 1.8, thick = 0.5, turns = 1.4, papers = 5, tassels = 4, seed = 1 }) {
  const K = new Rope(seed), { r } = K, L0 = hypot(b.x - a.x, b.z - a.z), R = V3((b.x - a.x) / L0, 0, (b.z - a.z) / L0), F = V3(R.z, 0, -R.x), thin = thick * 0.44, pitch = thin * 2.25, dirAt = (e) => V3(R.x * cos(e) + F.x * sin(e), 0, R.z * cos(e) + F.z * sin(e));
  const rad = (q, d) => typeof q.r === 'function' ? q.r(atan2(d.z, d.x)) : q.r, spot = (q, e, up) => { const d = dirAt(e), w = rad(q, d) + thin * 0.86; return V3(q.x + d.x * w, y + up, q.z + d.z * w); };
  // turns round the left stem, over the way, turns round the right stem. e = -90 degrees is the side toward us: there it leaves the one and comes to the other
  const pts = [], T1 = turns * TAU, n1 = round(20 * turns), front = -PI / 2; for (let i = 0; i < n1; i++) { const u = i / n1; pts.push([spot(a, front - T1 * (1 - u), pitch * turns * (1 - u)), 0]); }
  const A = spot(a, front, 0), B = spot(b, front, 0); for (let i = 0; i <= 26; i++) { const t = i / 26, h = 4 * t * (1 - t); pts.push([V3(lerp(A.x, B.x, t), y - sag * h, lerp(A.z, B.z, t)), h]); }
  for (let i = 1; i <= n1; i++) { const u = i / n1; pts.push([spot(b, front + T1 * u, pitch * turns * u), 0]); }
  K.lay(pts, (m) => lerp(thin, thick, smooth(m * 1.05))).ends(); const at = K.at, i0 = at.findIndex(q => q.m > 0.02), i1 = at.length - 1 - [...at].reverse().findIndex(q => q.m > 0.02), slot = (u) => at[clamp(round(lerp(i0, i1, u)), 0, at.length - 1)];
  for (let i = 0; i < tassels; i++) K.tassel(slot((i + 1) / (tassels + 1) + 0.012 * (r() - 0.5)), 1.75 + 0.35 * r());
  for (let i = 0; i < papers; i++) { const e = (r() - 0.5) * 0.7; K.paper(slot((i + 0.5) / papers + 0.01 * (r() - 0.5)), V3(R.x * cos(e) - R.z * sin(e), 0, R.z * cos(e) + R.x * sin(e)), 1.18 + 0.12 * r()); }
  return K.done(F);
}

export function strawRing({ at: q, y = 5, face = [0, 1], thick = 0.28, turns = 2, papers = 4, size = 1.0, seed = 1 }) {
  const K = new Rope(seed), { r } = K, f = atan2(face[1], face[0]), rad = (e) => typeof q.r === 'function' ? q.r(e) : q.r, n = round(26 * turns) + 6, pitch = thick * 1.86, pts = [];
  // it hangs a little lower in front; both ends come out there, one over the other
  for (let i = 0; i <= n; i++) { const u = i / n, e = f - 0.42 + u * (turns * TAU + 0.84), w = rad(e) + thick * 0.86 + (u > 0.93 ? thick * 1.5 * smooth((u - 0.93) / 0.07) : 0); pts.push([V3(q.x + cos(e) * w, y + pitch * (turns / 2 - turns * u) - 0.22 * cos(e - f), q.z + sin(e) * w), 0]); }
  K.lay(pts, () => thick, { N: round(150 * turns), loose: round(110 * turns) }).ends(1.2, 90);
  for (let i = 0; i < papers; i++) { const e = f + (i - (papers - 1) / 2) * 0.62 + 0.10 * (r() - 0.5), w = rad(e) + thick * 0.9, U = V3(-sin(e), 0, cos(e)), o = V3(cos(e), 0, sin(e)); K.paper({ p: V3(q.x + cos(e) * w, y - pitch * turns / 2 - 0.22 * cos(e - f), q.z + sin(e) * w), m: 0, T: thick }, U, size * (0.94 + 0.12 * r()), o); }
  return K.done(V3(-sin(f), 0, cos(f)));
}

// how far an old cedar's bark is from its middle, all round, at height y of the world. tree: what oldCedar() gave, already standing where it stands. A rope spans the furrows: only the ribs count
export function stemAt(tree, y) {
  tree.updateMatrixWorld(true); let o = null; tree.traverse(m => { if (m.isMesh && m.name === 'old stem') o = m; }); const g = o.geometry, p = g.attributes.position, v = V3(), n = 48, D = new Float32Array(n), ix = g.index, { start, count } = g.userData.parts.near, k = tree.scale.y, seen = new Set(), L = [];
  // (the two rows of its bark that lie next to that height, above and below)
  let up = 1e9, low = -1e9; const V = []; for (let i = start; i < start + count; i++) { const j = ix.getX(i); if (seen.has(j)) continue; seen.add(j); v.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld); if (v.y >= y) up = min(up, v.y); else low = max(low, v.y); V.push([v.x, v.y, v.z]); }
  for (const [x, h, z] of V) if (h > low - 0.12 * k && h < up + 0.12 * k) L.push([x, z]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of L) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); } const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (const [x, z] of L) { const i = (round(atan2(z - cz, x - cx) / TAU * n) + n) % n; D[i] = max(D[i], hypot(x - cx, z - cz)); }
  const mean = D.reduce((s, d) => s + d, 0) / n, H = Array.from(D, (_, i) => { let w = 0; for (let j = -4; j <= 4; j++) { const e = D[(i + j + n) % n] || mean, a = j / n * TAU; w = max(w, e * cos(a)); } return w; });
  return { x: cx, z: cz, r: (a) => { const t = ((a / TAU * n) % n + n) % n, i = floor(t); return lerp(H[i], H[(i + 1) % n], t - i); } };
}
