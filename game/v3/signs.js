// The nine signs, 10 % to 90 %, one at each tenth of the way. Second design (Jerry 2026-12-22: the first nine, each made of
// something else, had no taste). Looked at again in the official levels: every sign of a level is the same thing, a round
// hairline numeral lying flat on open ground beside the line, in one quiet colour taken from the place, with no board, no
// texture and no effect. So ours are one design too: one hand (the circles and straight strokes of the title's and the
// result card's typeface, Poiret One), one size, one weight, its small % on the same baseline. Only the colour changes.
// They belong to the place: they lie on its ground (30 % is cut into a stone, 50 % is on a box of light, 80 % on the hub of the
// big wheel, Jerry 2026-12-22), and nothing on them moves.
// Beats: the same sum as the result card (main.js showCard): 0 % at -2, 100 % at 484.
import * as THREE from 'three';
import { distToPath, yAt } from './path.js';

const S2 = Math.SQRT1_2;
export const beatOf = (pct) => -2 + 486 * pct / 100;
const SIZE = 2.2, WEIGHT = 0.074, SMALL = 0.6, GAP = 0.17;          // metres high; the stroke, the % and the space between, in parts of that

// ---- the numerals, one high, as the middle lines of their strokes: [width, strokes]; a stroke is points, closed if it is a ring
const ring = (x, y, r, n = 56) => Object.assign(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]), { shut: true });
const arc = (x, y, r, a, b, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
const SIX = [ring(0.36, 0.36, 0.36), [[0.5, 1], [0.0484, 0.541]]];        // (the stem touches the ring and goes on along it)
const GL = {
  0: [1, [ring(0.5, 0.5, 0.5, 72)]],
  1: [0.2, [[[0, 1], [0.2, 1], [0.2, 0]]]],
  2: [0.7, [[...arc(0.34, 0.67, 0.33, 180, -38), [0, 0], [0.7, 0]]]],
  3: [0.56, [arc(0.28, 0.765, 0.235, 165, -90), arc(0.28, 0.265, 0.265, 90, -165)]],
  4: [0.68, [[[0.5, 0], [0.5, 1], [0, 0.24], [0.68, 0.24]]]],
  5: [0.66, [[[0.6, 1], [0.16, 1], [0.09, 0.56], ...arc(0.33, 0.33, 0.33, 136, -160)]]],
  6: [0.72, SIX],
  7: [0.62, [[[0, 1], [0.62, 1], [0.12, 0]]]],
  8: [0.54, [ring(0.27, 0.77, 0.23), ring(0.27, 0.27, 0.27)]],
  9: [0.72, SIX.map(l => Object.assign(l.map(([x, y]) => [0.72 - x, 1 - y]), { shut: l.shut }))],
  '%': [1.02, [[[0.14, 0], [0.88, 1]], ring(0.23, 0.77, 0.23, 40), ring(0.79, 0.23, 0.23, 40)]],
};
// a word as flat strokes of one weight, its middle at 0, 0
function wordGeo(text, weight = WEIGHT) {
  const P = [], I = []; let x = 0; const all = [];
  for (const c of text) { const k = c === '%' ? SMALL : 1, [w, L] = GL[c]; for (const l of L) all.push(Object.assign(l.map(p => [x + p[0] * k, p[1] * k]), { shut: l.shut })); x += w * k + GAP; }
  const cx = (x - GAP) / 2, h = weight / 2;
  for (const l of all) {
    const n = l.length, at = P.length / 3, dir = (i, j) => { const a = l[i], b = l[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    for (let i = 0; i < n; i++) {
      const d1 = l.shut || i ? dir((i + n - 1) % n, i) : dir(0, 1), d2 = l.shut || i < n - 1 ? dir(i, (i + 1) % n) : d1;
      let nx = -d1[1] - d2[1], ny = d1[0] + d2[0]; const q = Math.hypot(nx, ny); nx /= q; ny /= q; const m = h / Math.max(0.3, nx * -d1[1] + ny * d1[0]);      // (corners are mitred)
      P.push(l[i][0] - cx + nx * m, l[i][1] - 0.5 + ny * m, 0, l[i][0] - cx - nx * m, l[i][1] - 0.5 - ny * m, 0);
    }
    for (let i = 0; i < (l.shut ? n : n - 1); i++) { const a = at + i * 2, b = at + (i + 1) % n * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.userData.w = cx * 2; return g;
}

// where each lies: metres forward (f) and to the right (r) of the line at its beat, as the picture sees them; way: how its words
// run ('z' up to the right, 'x' down to the right: the two directions of the line); up: above the ground; ink: its colour.
// Each spot was picked by hand: open ground, clear of the way, in the picture on a wide screen and on an upright phone alike
const PLAN = [
  { p: 10, at: 45, f: -0.5, r: -4, way: 'z', up: 0.05, ink: 0x1d4f78, from: 38, to: 46.9 },      // (Jerry 2026-12-22 12:37: not on the heaving stones; on the clean glass floor, the last thing before the line breaks out)
  { p: 20, f: 1, r: 8, way: 'z', up: 0.06, ink: 0xffe2bd, from: 86, to: 102 },
  { p: 30, f: 3.5, r: 6.4, on: 'stone', size: 1.5, ink: 0x4e473b, from: 133, to: 160 },       // (Jerry 2026-12-22: cut into one of our stones)
  { p: 40, f: 4, r: -3.3, way: 'z', up: 0.17, ink: 0xf2fff4, from: 191.3, to: 203 },
  { p: 50, f: 8, r: 1.5, on: 'box', size: 0.7, ink: 0xffffff, from: 238.6, to: 246 },             // (Jerry 2026-12-22: on one of the small boxes)
  { p: 60, f: 6, r: 6.4, way: 'z', up: 0.05, ink: 0x6a2aa8, from: 286.2, to: 290.9 },
  { p: 70, f: 7.5, r: -0.5, way: 'z', up: 0.06, ink: 0x3d322e, from: 333.4, to: 347.4 },
  // (80 % is on the hub of the big wheel by the bay, Jerry 2026-12-22: zone_city.js wheelBuild)
  { p: 90, f: 5, r: 5.4, way: 'z', up: 0.12, ink: 0xe9e4ff, from: 428, to: 437.6 },
];
const WAY = { z: [[0, 1], [1, 0]], x: [[-1, 0], [0, 1]] };          // along the words, up the words (on the ground)

// a clear, level spot near the one asked for: hw, hh its half sizes along (u) and up (v)
export function clearSpot(W, x, z, u, v, hw, hh, b, { side = null, reach = 5, lane = 1.0 } = {}) {
  const near = W.props.filter(p => !p.hang && Math.hypot(p.g.position.x - x, p.g.position.z - z) < reach + hw + 6), P = W.P;
  let best = null, bs = 1e9;
  for (let i = -reach; i <= reach; i += 0.5) for (let j = -reach; j <= reach; j += 0.5) {
    const cx = x + (i * S2) - j * S2, cz = z + (i * S2) + j * S2, s = i * i * 0.8 + j * j; if (s >= bs) continue;
    if (side && Math.sign(-(cx - side.x) + (cz - side.z)) !== side.s) continue;
    let ok = true, y0 = W.groundAt(cx, cz);
    for (let a = -1; a <= 1 && ok; a += 0.5) for (let c = -1; c <= 1; c += 0.5) { const px = cx + u[0] * hw * a + v[0] * hh * c, pz = cz + u[1] * hw * a + v[1] * hh * c;
      if (distToPath(P, px, pz, b - 12, b + 14) < lane + (b > 287.9 && b < 349 ? 2.0 : 0) || Math.abs(W.groundAt(px, pz) - y0) > 0.05) { ok = false; break; }
      for (const q of near) if (Math.abs(q.g.position.x - px) < (q.w || 1) / 2 + 0.15 && Math.abs(q.g.position.z - pz) < (q.d || 1) / 2 + 0.15) { ok = false; break; } if (!ok) break; }
    if (ok) { best = { x: cx, z: cz, y: y0 }; bs = s; }
  }
  return best;
}

// the numerals alone, lit, for something that is built elsewhere
export const litWords = (pct, size, ink = 0xffffff) => { const w = new THREE.Mesh(wordGeo(pct + '%', 0.1), new THREE.MeshBasicMaterial({ color: ink })); w.scale.setScalar(size); return w; };
// the box of light that carries the 50 %: it is one of the wood's own red boxes (world.js), a big one on the ground, a face to us
const BOX = 2.1, FACE = -Math.PI * 0.75;
export function signBox(W) {
  const S = PLAN.find(o => o.on === 'box'), a = W.posAt(beatOf(S.p)), x = a.x + S2 * (S.f - S.r), z = a.z + S2 * (S.f + S.r);
  return { x, y: W.groundAt(x, z) + BOX / 2, z, S: BOX, ry: FACE, when: 238.3 };
}
// a standing stone like the others of the meadow, broad, its front dressed flat; the numerals are cut into it: the dark of
// the cut, and along its lower edge the thin light the sun leaves there
export const FRONT = 0.36;
export function dressed(menhir) {
  const g = menhir(931, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > FRONT) p.setZ(i, FRONT); g.computeVertexNormals(); return g;
}

export class Signs {
  constructor(W, kit = {}) {
    this.W = W; this.list = [];
    for (const S of PLAN) {
      const b = beatOf(S.p); if (b > W.endBeat - 4) continue;
      const a = W.posAt(S.at ?? b), [u, v] = WAY[S.way || 'z'], x = a.x + S2 * (S.f - S.r), z = a.z + S2 * (S.f + S.r), y = (S.y ?? W.groundAt(x, z)) + (S.up || 0);
      const m = new THREE.MeshStandardMaterial({ color: S.ink, emissive: S.ink, emissiveIntensity: S.lit ?? 0.35, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const geo = wordGeo(S.p + '%'), N = new Float32Array(geo.attributes.position.count * 3); for (let i = 2; i < N.length; i += 3) N[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      if (S.on) { this.upright(W, S, b, x, z, geo, kit); continue; }
      const g = new THREE.Mesh(geo, m); g.scale.setScalar(SIZE); g.receiveShadow = true; g.renderOrder = 5;          // (after the water and the wet road, which are drawn late too)
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(u[0], 0, u[1]), new THREE.Vector3(v[0], 0, v[1]), new THREE.Vector3(0, 1, 0))); g.position.set(x, y, z); g.visible = false;
      W.root.add(g); this.list.push({ ...S, b, g, x, y, z, m });
    }
  }
  upright(W, S, b, x, z, geo, kit) {        // on the face of something that stands there
    const g = new THREE.Group(), y = W.groundAt(x, z), words = (ink, dx, dy, k) => {
      const m = S.on === 'box' ? new THREE.MeshBasicMaterial({ color: ink, transparent: true, depthWrite: false }) : new THREE.MeshStandardMaterial({ color: ink, roughness: 1, transparent: true, depthWrite: false });
      m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2 - 2 * k; const w = new THREE.Mesh(geo, m); w.scale.setScalar(S.size); w.position.set(dx, dy, 0.012 + 0.004 * k); w.renderOrder = 5 + k; return w; };
    g.position.set(x, y, z); g.rotation.y = FACE;
    if (S.on === 'stone') {
      const D = 1.5, H = 3.0, st = new THREE.Mesh(dressed(kit.menhir), kit.rock); st.scale.set(5.2, H + 0.5, D); st.position.y = -0.5; st.castShadow = st.receiveShadow = true;
      const f = new THREE.Group(); f.position.set(0, H * 0.56, FRONT * D); f.add(words(0xfff6e2, 0.025, -0.035, 0), words(S.ink, 0, 0, 1)); const lean = new THREE.Group(); lean.rotation.x = -0.2; lean.add(st, f); g.add(lean);
    } else { const f = words(S.ink, 0, BOX / 2, 1); f.position.z += BOX / 2; g.add(f); }
    g.visible = false; W.root.add(g); this.list.push({ ...S, b, g, x, y, z, m: S.on === 'box' ? g.children[0].material : { opacity: 1 }, H: S.on === 'stone' ? 3 : 0 });
  }
  update(beat) {                      // there while its place is; it only comes and goes with it
    for (const o of this.list) {
      const on = beat > o.from && beat < o.to; if (o.g.visible !== on) o.g.visible = on;
      if (on) o.m.opacity = Math.min(1, (beat - o.from) / 0.8, (o.to - beat) / 0.8);
      if (on && o.H) o.g.position.y = o.y - (o.H + 0.6) * (1 - o.m.opacity) ** 2;          // (the stone comes up out of the ground, far ahead)
    }
  }
}
