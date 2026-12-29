// The way up to the shrine on the night of the festival, seen from above: two rows of stalls, roof against roof, every roof
// a cloth of another colour, lit through from below by the lamp that hangs under it; people between them, a red gate at the end, dark
// trees to both sides; then from among them, between the paper lanterns and what lies on the counters (stalls.js). At `cut` the power goes: the cloths go out like one lamp, and only the lanterns she passes burn.
//   yield* feast(W, b0, b1, { cut })
import * as THREE from 'three';
import { mesh, glow, held, tween, ease, once, Kit, craft, box, METAL, WOOD, PAINT } from 'models/core.js';
import { makeTorii } from 'models/japan.js';
import { makeLanternPole } from 'models/market.js';
import { midline, corners, sheet, grass, wave, rng, smooth, clamp, lerp, CRAG, PI, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { shrineWood } from 'places/shrinewood.js';
import { motes } from 'places/air.js';
import { crowd } from 'places/folk.js';
import { way } from 'places/way.js';
import { posts } from './vista.js';
import { goods, lanternGeo } from './stalls.js';

// (the warm ones first: they are taken more often)
const CLOTH = [0xe8c040, 0xc8662a, 0xe2a030, 0x86c060, 0xb85a2a, 0xe04c9c, 0xd89038, 0xa4bcd8, 0xc84a30, 0x9aa848, 0xe8d8a8, 0x4f9a88];
const DEEP = 4.9, HIGH = 4.05, LOW = 3.35;                       // a roof: how deep, how high at the way, how high at the back
const KEEPS = ['talk', 'hands', 'talk', 'folded', 'akimbo', 'talk', 'back'];                       // how those who sell stand behind their counters: they look over it at whoever comes by

// one light for all of it: 1 lit, 0 out
const lit = held({ value: 1 });
const shining = (m, k, key, tint = '1.0, 0.80, 0.52') => { m.onBeforeCompile = (s) => { s.uniforms.fLit = lit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float fLit;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vec3(${tint}) * fLit * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => key; return m; };

export function* feast(W, b0, b1, { cut = 1e9, seed = 7 } = {}) {
  const L = midline(b0, b1, { w: 3 }), r = rng(seed), MID = L.mid((b0 + b1) / 2), len = (b1 - b0) * 4.15, st = 0.86;      // (st: beats from one stall to the next, about 3.6 m)
  // how far out a row stands: past the widest swing of the way near it, and never with a sudden step
  const need = (b, s) => { let d = 5.0; for (let u = -0.7; u <= 0.7; u += 0.1) for (let a = 5.0; a < 10; a += 0.2) { const q = L.bank(b + u, s * a); if (W.gap(q.x, q.z) > 2.5) { d = Math.max(d, a); break; } } return d; };
  const N = Math.ceil((b1 - b0 + 5) / st), front = [-1, 1].map(s => { const raw = Array.from({ length: N + 1 }, (_, i) => need(b0 - 1.5 + i * st, s)); return raw.map((_, i) => { let m = 0; for (let j = -1; j <= 1; j++) m = Math.max(m, raw[clamp(i + j, 0, N)]); return m; }); });
  const at = (i) => b0 - 1.5 + i * st, POSTS = [], poles = [];

  // ---- the ground: trodden earth between the rows, moss and needles under the trees, going up a little to both sides
  const H = (x, z) => { const q = L.loc(x, z); return q.d < 15 ? 0 : 5.5 * smooth((q.d - 15) / 34) * (0.6 + 0.8 * wave(x, z, 0.06, 2)); }, S = len + 190, EARTH = new THREE.Color(0x4a4a50), MOSS = new THREE.Color(0x35513a), DARK = new THREE.Color(0x263d33);
  sheet(W, { x0: MID.x - S / 2, z0: MID.z - S / 2, w: S, d: S, step: 3.2, h: H, mat: swardMat(CRAG), name: 'shrine wood', tone: (x, z, c) => { const q = L.loc(x, z); return c.copy(DARK).lerp(MOSS, smooth((wave(x, z, 0.15, 4) - 0.35) * 3)).lerp(EARTH, 1 - smooth((q.d - 11 + 1.6 * (wave(x, z, 0.3, 2) - 0.5)) / 1.6)); } }); yield;
  way(W, b0 - 1, b1 + 1, { kind: 'stone', glow: 0.14, tint: 0x8a7f74 });

  // ---- the roofs: each hangs between its poles, two or three cloths side by side, one of them striped
  const P = [], C = [], I = [], c = new THREE.Color(), c2 = new THREE.Color(), frame = new Kit(31), WARES = [], bulbs = [], lamps = [], sellers = [], q3 = rng(seed + 11); const o = MID; let no = Math.floor(6 * q3());
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    { const q = L.bank(at(i) + st / 2, s * (front[(s + 1) / 2][i] + 2)); if (i < 9 && !W.clear(q.x, q.z, { hw: 2.2, H: 4.2 })) continue; }      // (where one comes in from higher up: none before the way)
    if (Math.abs(at(i) + st / 2 - (b1 - 1.4)) < 0.72) continue;      // (the gate stands clear of them)
    const F = front[(s + 1) / 2], a = at(i), z = a + st * 0.97, fa = F[i], fb = F[i + 1], tone = CLOTH[Math.floor(r() ** 1.2 * CLOTH.length)], other = CLOTH[Math.floor(r() * CLOTH.length)], stripe = r() < 0.25, off = r() < 0.16 ? 0.28 : 1, lu = 0.35 + 0.3 * r(), lv = 0.3 + 0.3 * r(), nx = 9, nz = 9, up = 0.25 * (r() - 0.5);
    const put = (u, v, dim) => { const q = L.bank(lerp(a, z, u), s * (lerp(fa, fb, u) + v * DEEP)), warm = dim * off * (0.42 + 0.75 * Math.exp(-(((u - lu) / 0.42) ** 2 + ((v - lv) / 0.45) ** 2))) * (0.88 + 0.24 * wave(q.x, q.z, 1.7, i)); P.push(q.x - o.x, lerp(HIGH, LOW, v) + up - 0.22 * Math.sin(PI * u) * (0.35 + 0.65 * Math.sin(PI * v)), q.z - o.z); C.push(c.r * warm, c.g * warm, c.b * warm); };
    // (every small square has its own corners, so that a stripe has a clean edge)
    for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) {
      const p = P.length / 3, hem = k === 0 || k === nx - 1 ? 0.62 : j % 3 === 0 ? 0.93 : 1; c.set(stripe && Math.floor(j / 1.5) % 2 ? other : tone);
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put((k + x) / nx, (j + y) / nz, hem); if (s > 0) I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); else I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    // the edge of the roof hangs down in front in points, and a cloth closes the back: from within, the lamp shines on both
    { const nx = 14, y0 = (u) => HIGH + up - 0.22 * Math.sin(PI * u) * 0.35, add = (u, v, y, col, k) => { const q = L.bank(lerp(a, z, u), s * (lerp(fa, fb, u) + v)); P.push(q.x - o.x, y, q.z - o.z); C.push(col.r * k, col.g * k, col.b * k); }, quad = (p) => { if (s > 0) I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); else I.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); };
      for (let k = 0; k < nx; k++) { c.set(k % 2 ? other : tone); if (k % 2 && !stripe) c.set(0xf4e8d0); const p = P.length / 3, A = k / nx, B = (k + 1) / nx, M = (A + B) / 2; add(A, -0.03, y0(A), c, 0.62 * off); add(B, -0.03, y0(B), c, 0.62 * off); add(A, -0.05, y0(A) - 0.26, c, 0.8 * off); add(B, -0.05, y0(B) - 0.26, c, 0.8 * off); quad(p); add(M, -0.05, y0(M) - 0.38, c, 0.85 * off); I.push(p + 2, p + 3, p + 4); }
      c.set(tone).lerp(c2.set(0x7a3a28), 0.45); for (let j = 0; j < 5; j++) for (let k = 0; k < 6; k++) { const p = P.length / 3; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const u = (k + x) / 6, v = (j + y) / 5; add(u, DEEP - 0.12 - 0.07 * ((k + x) % 2), lerp(LOW + up, 0.25, v), c, off * (0.16 + 0.6 * Math.exp(-(((u - 0.5) / 0.4) ** 2 + ((v - 0.15) / 0.5) ** 2)))); } quad(p); } }
    // poles, a counter with its wares, a row of paper lanterns under the edge
    for (const [b, f] of [[a, fa], [z, fb]]) for (const [d, y] of [[0.05, HIGH], [DEEP - 0.05, LOW]]) { const q = L.bank(b, s * (f + d)); POSTS.push([q.x, q.z]); frame.add(box(0.11, y, 0.11, 0.02), 0x8a8f98, METAL, q.x - o.x, y / 2 + up * 0.5, q.z - o.z); }
    const m = (a + z) / 2, fm = (fa + fb) / 2, q = L.bank(m, s * (fm + 0.95)); frame.add(box(2.9, 1.05, 0.95, 0.04), [0xb8442e, 0xe9e0cc, 0x3f6a8c, 0xc98a2e][Math.floor(r() * 4)], PAINT, q.x - o.x, 0.53, q.z - o.z, { ry: q.ry + PI / 2 });
    const g8 = Math.floor(i / 7) + (s > 0 ? 99 : 0); goods(WARES[g8] ??= new Kit(32 + g8), no++, (u, v) => { const q = L.bank(lerp(a, z, u), s * (lerp(fa, fb, u) + v)); return { x: q.x - o.x, z: q.z - o.z, ry: q.ry }; }, q3); { const w = L.bank(m + 0.12 * (q3() - 0.5), s * (fm + 1.95)); if (i % 3 !== 1) sellers.push([w.x, w.z, w.ry + s * PI / 2, 0, 0.76, { pose: KEEPS[sellers.length % KEEPS.length], lacks: ['pack', 'shoulder', 'tote', 'mask', 'ears'] }]); }
    for (let k = 0; k < 3; k++) { const w = L.bank(lerp(a, z, (k + 0.5) / 3), s * (lerp(fa, fb, (k + 0.5) / 3) - 0.12)); bulbs.push([w.x, HIGH + up - 0.74, w.z, k]); }
    lamps.push([m, W.lamp(...Object.values((({ x, z }) => ({ x, z }))(L.bank(m, s * (fm - 0.6)))), { colour: 0xff9444, reach: 7.5, k: 0.95, on: true })]); if (i % 4 === 3) yield;
  }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = mesh(g, shining(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.85, 'feastcloth')); m.name = 'stall roofs'; m.castShadow = false; m.userData.hangs = 'between the poles'; W.add(m, o.x, o.z);
    const f = craft(frame.geo(0.2)); f.name = 'stall frames'; W.add(f, o.x, o.z, { solid: true }); f.traverse(q => { q.castShadow = false; }); for (const k of WARES) if (k) { const w = craft(k.geo(0)); w.name = 'wares'; w.userData.hangs = 'on the counters'; W.add(w, o.x, o.z); w.traverse(q => { q.castShadow = false; }); } }
  { const im = new THREE.InstancedMesh(lanternGeo(), shining(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, vertexColors: true }), 2.1, 'feastbulb', '1.0, 0.52, 0.15'), bulbs.length), m = new THREE.Matrix4();
    bulbs.forEach(([x, y, z, k], i) => { im.setMatrixAt(i, m.makeTranslation(x, y, z)); im.setColorAt(i, c.set([0xffe2b8, 0xffd8a0, 0xffecd0][k])); }); im.name = 'festival lanterns'; im.userData.hangs = 'under the roofs'; im.castShadow = false; W.add(im, 0, 0); } yield;

  // ---- behind the rows, over their roofs, before the dark of the wood: cords from pole to pole, large lanterns on them. None hangs before the way or comes near the eye
  { const EYES = []; for (let b = b0 - 4; b <= b1 + 2; b += 0.5) for (const c of W.eyes(b).c) EYES.push(c.p); const L8 = [], cord = [], poles8 = [], m = new THREE.Matrix4(), dn = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), u = new THREE.Quaternion(), step = 1.5, far = (x, y, z) => EYES.every(e => Math.hypot(e[0] - x, e[1] - y, e[2] - z) > 3.6);
    for (const s of [-1, 1]) for (let i = 0, was = null; b0 - 2 + i * step < b1 + 1.5; i++) { const b = b0 - 2 + i * step, f = Math.max(...[-1, 0, 1].map(k => front[(s + 1) / 2][clamp(Math.round((b - b0 + 1.5) / st) + k, 0, N)])) + DEEP + 0.45, q = L.bank(b, s * f), Y = 6.6 + 0.35 * ((i * 2 + (s > 0 ? 1 : 0)) % 3), p = { x: q.x, z: q.z, Y }; if (Math.abs(b - (b1 - 1.4)) < 0.7 || !far(p.x, Y, p.z) || !W.clear(p.x, p.z, { hw: 0.12, H: Y })) { was = null; continue; } poles8.push([p.x, p.z, Y]); lamps.push([b, W.lamp(p.x, p.z, { colour: 0xffa04c, reach: 9, k: 0.75, on: true })]);
      if (was) { const at = (t) => [lerp(was.x, p.x, t), lerp(was.Y, p.Y, t) - 0.95 * 4 * t * (1 - t), lerp(was.z, p.z, t)], P8 = [0.1, 0.3, 0.5, 0.7, 0.9].map(at); if (P8.every(([x, y, z]) => far(x, y, z) && W.clear(x, z, { hw: 0.35, H: y, low: y - 1.1 }))) { L8.push(...P8); for (let k = 0; k < 8; k++) cord.push([at(k / 8), at((k + 1) / 8)]); } } was = p; }
    if (L8.length) { const im = new THREE.InstancedMesh(lanternGeo(0.36, 0.84), once('feast bulb large', () => shining(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, vertexColors: true }), 2.1, 'feastbulb', '1.0, 0.52, 0.15')), L8.length); L8.forEach(([x, y, z], i) => { im.setMatrixAt(i, m.makeTranslation(x, y - 0.52, z)); im.setColorAt(i, c.set([0xffe2b8, 0xff9a70, 0xffecd0][i % 3])); }); im.name = 'lanterns over the roofs'; im.userData.hangs = 'on cords'; im.castShadow = false; W.add(im, 0, 0);
      const K8 = new Kit(77); for (const [x, z, y] of poles8) K8.add(new THREE.CylinderGeometry(0.045, 0.075, y + 0.4, 7), 0x8c9a5c, WOOD, x - o.x, (y + 0.4) / 2, z - o.z); for (const [a, e] of cord) { v.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); const l = v.length(); const g = new THREE.CylinderGeometry(0.018, 0.018, l, 4); g.applyQuaternion(u.setFromUnitVectors(dn, v.normalize())); K8.add(g, 0x1c1a20, PAINT, (a[0] + e[0]) / 2 - o.x, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2 - o.z); }
      const f = craft(K8.geo(0)); f.name = 'cords and poles'; f.userData.hangs = 'between the poles'; W.add(f, o.x, o.z); f.traverse(q => { q.castShadow = false; }); } } yield;

  // ---- a tap: a lantern on its pole by the corner lights up. These burn oil: they do not go out with the rest
  const air = motes(W, { colour: 0xffb46c, seed: 5, size: 0.12, n: 160, drift: [0.2, 0.5, 0.1] });
  corners(b0 + 0.2, b1).forEach((q, i) => { const e = q.ahead(2.6), l = makeLanternPole({ seed: i + 1 }), away = (p) => Math.min(...POSTS.map(t => Math.hypot(t[0] - p.x, t[1] - p.z))), spot = [2.6, 2.9, 2.3, 3.2, 2.0].map(d => q.ahead(d)).find(p => away(p) > 0.55), a = spot && W.group([[l, 0, 0, i]], 0, 0, 0, { spot, room: 0.8, reach: 0.5, maybe: true }), g = glow(0xff9a4c, 5, 0); g.material.opacity = 0; if (a) { poles.push(a); W.add(g, a.x, a.z, { y: 2.4 }); }
    W.onTap(q.beat, () => { air.burst(e.x, 1.6, e.z, 14); if (a) { l.userData.react('tap', 1); tween(0.5, t => { g.material.opacity = 0.75 * ease.out(t); }); } }); }); yield;

  // ---- the gate at the end, people between the rows, the wood
  { const q = L.bank(b1 - 1.4, 0), t = makeTorii({ seed: 1, width: 8.0, height: 5.9 }); t.scale.setScalar(2.25); t.userData.hangs = 'on its posts'; W.add(t, q.x, q.z, { ry: q.ry }); }
  { const list = [], q2 = rng(seed + 3); for (let b = b0 - 1; b < b1; b += 0.26) { const s = q2() < 0.5 ? -1 : 1, v = (b - b0 + 1.5) / st, F = Math.min(...[Math.floor(v), Math.ceil(v)].map(i => front[(s + 1) / 2][clamp(i, 0, N)])), q = L.bank(b, s * (F - 0.6 - 1.1 * q2())); if (W.gap(q.x, q.z) > 2.2 && !poles.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 0.8) && !POSTS.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < 0.75)) list.push([q.x, q.z, q.ry + (q2() < 0.7 ? s * PI / 2 : q2() < 0.5 ? 0 : PI) + q2() * 0.5, 0, 0.78 + q2() * 0.1]); }
    // nobody has his head in a paper lantern, nor whoever may come to stand at his side (folk.js puts that one 0.9 to 1.2 m to the left or right)
    for (const p of list) for (const [x, , z] of bulbs) for (const side of [0, -1, 1]) { const X = p[0] + side * 1.05 * Math.cos(p[2]) - x, Z = p[1] - side * 1.05 * Math.sin(p[2]) - z, d = Math.hypot(X, Z), k = 0.6 / (d || 1) - 1; if (d < 0.6 && W.gap(p[0] + X * k, p[1] + Z * k) > 2.2) { p[0] += X * k; p[1] += Z * k; } }
    crowd(W, sellers, { seed: 21, wear: 'festival', fine: 30 }); crowd(W, list, { seed: 9, wear: 'festival', fine: 30, do: ['talk', 'sky', 'stand', 'photo', 'talk', 'point', 'turn'] }); posts(W, list); } yield;
  lamps.push(...yield* shrineWood(W, { L, H, b0, b1, seed, from: (b, s) => front[(s + 1) / 2][clamp(Math.round((b - b0 + 1.5) / st), 0, N)] + DEEP, lit: {}, top: (b, s) => (s > 0 && b > b0 + 9 ? 13 : 99) })); yield;       // (on the right, ahead, the comet stands over the wood: nothing high there)
  { const h = len / 2 + 26; grass(W, { x0: MID.x - h, z0: MID.z - h, w: h * 2, d: h * 2, S: 2.0, reach: 40, season: 'autumn', kinds: ['turf', 'low'], flowers: null, h: H, tone: (x, z, q) => q.copy(MOSS), keep: (x, z) => { const q = L.loc(x, z); return q.d < 12.4 || q.d > 26 || q.b < b0 - 4 || q.b > b1 + 4 ? 0 : wave(x, z, 0.23, 2) < 0.45 ? 1 : 2; } }); } yield;

  // ---- the power goes: a flash over the hill on the left, one flicker, and dark
  const h = L.bank(cut + 7, -72), y = H(h.x, h.z) + 12, fl = glow(0x5c9cff, 90, 1), em = glow(0xff7a3c, 30, 1); for (const g of [fl, em]) { g.material.opacity = 0; g.material.fog = false; g.name = 'the substation'; W.add(g, h.x, h.z, { y }); }
  W.at(cut, () => tween(1.6, t => { fl.material.opacity = (t < 0.12 ? t / 0.12 : (1 - t) ** 2.2) * (t > 0.2 && t < 0.28 ? 0.3 : 1); }));
  // while the next place comes in, two places are drawn at once: what is lost in the dark by then stays away
  const here = W.places.indexOf(W.cur), late = W.root.children.filter(q => q.userData.place === here && /outline/.test(q.name));
  W.each((b, dt, s) => { if (b < b0 - 3 || b > b1 + 8) return; for (const q of late) q.visible = b < b1 - 1.9; const u = b - cut, k = u < 0.06 ? 1 : u < 0.2 ? 0.3 : u < 0.32 ? 0.8 : 0; lit.value = k; for (const [, l] of lamps) if (l.st) l.st.k = k; em.visible = u > 0; em.material.opacity = 0.5 * smooth(u / 0.4) * (0.85 + 0.1 * Math.sin(s * 9)); });
}
