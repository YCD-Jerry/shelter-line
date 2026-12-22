// Her room in the morning (bars 1 to 5): everything in it, modelled as furniture is made. (Jerry 2026-12-22: "some of the
// modelling is still rough"; each part of the level is to be rebuilt as thoroughly as the ridge over the bay.)
// A thing is put together from parts in a Kit: every part keeps its own colour, what it is made of (painted, wood, cloth,
// metal, glaze, paper) and which way its grain runs, and the whole becomes ONE mesh with one material (craftMat), so a
// chest of sixty parts costs one draw. The shapes are kept (ONCE), so ten chests share one geometry.
// world.js calls the make...Geo builders below from its own makers (makeChest, makeLamp, ...), which keep the footprints,
// the taps' answers and the random numbers they always had.
import * as THREE from 'three';

export const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, TAU = Math.PI * 2;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ONCE = new Map(), once = (k, f) => { if (!ONCE.has(k)) ONCE.set(k, f()); return ONCE.get(k); };
export const PAINT = 0, WOOD = 1, CLOTH = 2, METAL = 3, GLAZE = 4, PAPER = 5, LEAF = 6;

// ---------------------------------------------------------------- the material
const CRAFT = new Map();
export function craftMat(o = {}) {
  const key = JSON.stringify(o); if (CRAFT.has(key)) return CRAFT.get(key);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: o.flat ? THREE.FrontSide : THREE.DoubleSide, color: o.color ?? 0xffffff }); m.defines = { ...m.defines, LOOK_FINE: 1 };
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aG; varying vec4 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vG = aG;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vG;
      float cH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cH(i), cH(i + vec2(1, 0)), f.x), mix(cH(i + vec2(0, 1)), cH(i + vec2(1, 1)), f.x), f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float cK = floor(vG.w + 0.5), cRf = 0.62, cMt = 0.0;
      if (cK > 0.5 && cK < 1.5) {                   // wood: long figure, fine pores along the grain
        vec2 q = vec2(vG.y * 0.8 + vG.z * 1.1, vG.x); float w = cN(vec2(q.x * 1.6, q.y * 0.28)), rg = fract(q.x * 2.4 + w * 2.6);
        float fig = smoothstep(0.0, 0.6, rg) * (1.0 - smoothstep(0.74, 1.0, rg)), fd = 1.0 - smoothstep(0.35, 1.2, fwidth(q.x) * 46.0);
        diffuseColor.rgb *= 0.80 + 0.26 * fig + 0.22 * (cN(vec2(q.x * 46.0, q.y * 1.7)) - 0.5) * fd + 0.14 * (cN(q * vec2(0.9, 0.22) + 9.0) - 0.5); cRf = 0.58 + 0.12 * (1.0 - fig);
      } else if (cK > 1.5 && cK < 2.5) {            // cloth: the weave close to, soft mottling
        vec2 q = vec2(vG.x, vG.y + vG.z) * 15.0; float fd = 1.0 - smoothstep(0.25, 0.7, max(fwidth(q.x), fwidth(q.y)));
        diffuseColor.rgb *= 0.97 + 0.11 * fd * (abs(fract(q.x) - 0.5) + abs(fract(q.y) - 0.5) - 0.5) + 0.12 * (cN(q * 0.11) - 0.5); cRf = 0.95;
      } else if (cK > 2.5 && cK < 3.5) { cRf = 0.3 + 0.15 * cN(vG.xy * 6.0); cMt = 0.7; }
      else if (cK > 3.5 && cK < 4.5) { cRf = 0.24; diffuseColor.rgb *= 0.97 + 0.06 * cN(vG.xy * 3.0 + vG.z); }
      else if (cK > 4.5 && cK < 5.5) { float fd = 1.0 - smoothstep(0.2, 0.8, fwidth(vG.y) * 40.0); diffuseColor.rgb *= 1.0 - 0.16 * fd * step(0.62, fract(vG.y * 40.0 + 0.3 * cN(vG.xz * 3.0))); cRf = 0.9; }
      else if (cK > 5.5) { cRf = 0.5; diffuseColor.rgb *= 0.9 + 0.2 * cN(vG.xy * 2.0); }
      else { diffuseColor.rgb *= 0.975 + 0.05 * cN(vG.xy * 2.2 + vG.z * 1.7); }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = cRf;')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = cMt;'); };
  m.customProgramCacheKey = () => 'craft'; CRAFT.set(key, m); return m;
}

// ---------------------------------------------------------------- the kit
const _m = new THREE.Matrix4(), _l = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3();
export class Kit {
  constructor(seed = 7) { this.r = rngOf(seed); this.P = []; this.N = []; this.C = []; this.G = []; this.I = []; this.m = new THREE.Matrix4(); }
  at(x, y, z, o, fn) { const old = this.m.clone(); this.m.multiply(_l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.setScalar(o.s || 1))); fn(this); this.m.copy(old); return this; }
  // o: rx ry rz, s or sx sy sz, g: the grain's axis (0 x, 1 y, 2 z; else the longest), v: how far its shade may differ, tint(x, y, z) -> factor
  add(g, col, kind = PAINT, x = 0, y = 0, z = 0, o = {}) {
    const sx = o.sx ?? o.s ?? 1, sy = o.sy ?? o.s ?? 1, sz = o.sz ?? o.s ?? 1, p = g.attributes.position, n = g.attributes.normal, base = this.P.length / 3;
    _m.multiplyMatrices(this.m, _l.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.set(sx, sy, sz))); _n3.getNormalMatrix(_m);
    if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, d = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz], ax = o.g ?? d.indexOf(Math.max(...d));
    const sd = kind === PAPER ? 0 : this.r() * 40, vr = 1 + (this.r() - 0.5) * (o.v ?? (kind === WOOD ? 0.16 : 0.04)), L = [0, 0, 0]; _c.set(col);
    for (let i = 0; i < p.count; i++) {
      L[0] = p.getX(i) * sx; L[1] = p.getY(i) * sy; L[2] = p.getZ(i) * sz; const t = o.tint ? o.tint(p.getX(i), p.getY(i), p.getZ(i)) * vr : vr;
      this.G.push(L[ax] + sd, (kind === PAPER ? L[1] : L[(ax + 1) % 3]) + sd * 0.37, L[(ax + 2) % 3] + sd * 0.71, kind);
      _v.fromBufferAttribute(p, i).applyMatrix4(_m); this.P.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(n, i).applyMatrix3(_n3).normalize(); this.N.push(_v.x, _v.y, _v.z);
      this.C.push(_c.r * t, _c.g * t, _c.b * t); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(base + i);
    return this;
  }
  // ao: how much darker it is at the floor, and up to what height
  geo(ao = 0.3, h = 0.7) {
    if (ao) for (let i = 0; i < this.P.length; i += 3) { const k = 1 - ao * (1 - sm(this.P[i + 1] / h)); this.C[i] *= k; this.C[i + 1] *= k; this.C[i + 2] *= k; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(this.G, 4)); g.setIndex(this.I); g.computeBoundingSphere(); return g;
  }
}
export const craft = (g, o) => { const m = new THREE.Mesh(g, craftMat(o)); m.castShadow = m.receiveShadow = true; return m; };

// ---------------------------------------------------------------- the parts
// a box whose edges are cut and softened (44 triangles)
export function box(w, h, d, r = 0.03) {
  r = Math.min(r, w * 0.49, h * 0.49, d * 0.49); return once(`b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`, () => {
    const X = w / 2, Y = h / 2, Z = d / 2, P = [], N = [], I = [], id = {};
    for (const a of [0, 1, 2]) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const q = [0, 0, 0], n = [0, 0, 0], H = [X, Y, Z]; q[a] = s * H[a]; q[(a + 1) % 3] = u * (H[(a + 1) % 3] - r); q[(a + 2) % 3] = v * (H[(a + 2) % 3] - r); n[a] = s; id[[a, s, u, v]] = P.length / 3; P.push(...q); N.push(...n); }
    const tri = (a, b, c) => { const g = (i) => V3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), A = g(a), n = g(b).sub(A).cross(g(c).sub(A)); if (n.dot(A.add(g(b)).add(g(c))) < 0) I.push(a, c, b); else I.push(a, b, c); };
    const K = (a, sg) => { const s = sg[a], u = sg[(a + 1) % 3], v = sg[(a + 2) % 3]; return id[[a, s, u, v]]; };
    for (const a of [0, 1, 2]) for (const s of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => id[[a, s, u, v]]); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
    for (const a of [0, 1, 2]) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [-1, 1]) for (const t of [-1, 1]) { const S = (e) => { const g = [0, 0, 0]; g[a] = s; g[b] = t; g[c] = e; return g; }; const p = K(a, S(-1)), q = K(a, S(1)), u = K(b, S(1)), v = K(b, S(-1)); tri(p, q, u); tri(p, u, v); } }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(K(0, [x, y, z]), K(1, [x, y, z]), K(2, [x, y, z]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; });
}
export const lathe = (pts, seg = 18) => once('l' + seg + pts.join(';'), () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg));
const TOR = () => once('tor', () => new THREE.TorusGeometry(1, 0.05, 6, 40).rotateX(Math.PI / 2));
const ball = (seg = 12) => once('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
export const tube = (pts, r, seg = 16, rad = 6, closed = false) => once('t' + [r, seg, rad, closed] + pts.map(p => p.map(q => q.toFixed(3))).join(';'), () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed), seg, r, rad, closed));
const rod = (k, a, b, r, col, kind = METAL) => { const A = V3(...a), D = V3(...b).sub(A), L = D.length(); _q.setFromUnitVectors(V3(0, 1, 0), D.normalize()); const e = new THREE.Euler().setFromQuaternion(_q, 'YXZ'); return k.add(once('rod', () => new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0)), col, kind, ...a, { sx: r, sy: L, sz: r, rx: e.x, ry: e.y, rz: e.z, g: 1 }); };
// a surface: f(u, v) -> [x, y, z], u and v 0..1
export function sheet(key, nu, nv, f, wrap = false) {
  return once('f' + key, () => { const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    if (wrap) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j, b = nu * (nv + 1) + j; _v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, _v.x, _v.y, _v.z); n.setXYZ(b, _v.x, _v.y, _v.z); } }
    return g; });
}
// a blade: pointed, folded along the middle, arching over
const blade = (len, wid, droop = 0.4, fold = 0.3, nv = 7) => sheet(`bl${len},${wid},${droop},${fold},${nv}`, 2, nv, (u, v) => { const w = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.04 + v * 0.96))), 0.75) * (1 - 0.25 * v), x = (u - 0.5) * wid * w; return [x, v * len * (1 - 0.18 * v * droop), Math.abs(u - 0.5) * wid * fold * w - v * v * len * droop]; });
// cloth folded into a flat pile: the folds round in front, the edges open at the back
export const folded = (k, w, h, d, col, x, y, z, o = {}) => { const n = o.n || 3; for (let i = 0; i < n; i++) k.add(box(w * (1 - 0.02 * (i % 2)), h / n * 1.06, d * (1 - 0.015 * i), h / n * 0.45), col, CLOTH, x + (k.r() - 0.5) * 0.03, y + h / n * (i + 0.5), z + (k.r() - 0.5) * 0.03, { ry: (o.ry || 0) + (k.r() - 0.5) * 0.04, v: 0.09 }); };
const pull = (k, x, y, z, w = 0.34) => { k.add(box(w, 0.1, 0.02, 0.01), 0xc79a4c, METAL, x, y, z); k.add(tube([[-w * 0.36, 0, 0], [-w * 0.34, -0.07, 0.07], [0, -0.1, 0.09], [w * 0.34, -0.07, 0.07], [w * 0.36, 0, 0]], 0.022, 12, 6), 0xe0b45e, METAL, x, y, z + 0.01); };
// a book lying flat; a book of paper and cloth for the desks and shelves
export const kitBook = (k, w, h, d, col, x, y, z, o = {}) => k.at(x, y, z, o, () => { const t = Math.min(0.03, h * 0.16); k.add(box(w, t, d, 0.01), col, CLOTH, 0, t / 2, 0); k.add(box(w, t, d, 0.01), col, CLOTH, 0, h - t / 2, 0); k.add(box(w, h, 0.05, 0.02), col, CLOTH, 0, h / 2, -d / 2 + 0.01, { v: 0.12 });
  k.add(box(w - 0.07, h - t * 2, d - 0.06, 0.008), 0xf3e8d2, PAPER, 0, h / 2, 0.0); });

// ---------------------------------------------------------------- furniture
const WOODS = [{ body: 0xa06d48, face: 0xbd8759, dark: 0x6f4a33, top: 0x8a5b3c }, { body: 0xe9dfcf, face: 0xf4ecdf, dark: 0xcbbca6, top: 0xa87450, paint: 1 }, { body: 0xb9c2ae, face: 0xccd3c0, dark: 0x97a18c, top: 0xa87450, paint: 1 }, { body: 0xd3a3a2, face: 0xe2b9b5, dark: 0xb58583, top: 0x9a6a48, paint: 1 }];
const turned = (H, r) => { const y = [0, 0.05, 0.09, 0.16, 0.22, 0.3, 0.62, 0.7, 0.74, 0.8, 0.86, 1], q = [0.55, 0.8, 0.62, 0.95, 1.15, 0.8, 1.05, 0.7, 1.0, 1.0, 0.75, 0.9]; return lathe([[0, 0], ...y.map((t, i) => [q[i] * r, t * H]), [0, H]], 12); };
// a chest of three drawers, W 3.4, D 1.9, its top at 2.85: feet, posts, panelled sides, a moulded top
export const chestGeo = (v) => once('chest' + v, () => { const k = new Kit(31 + v), W = 3.4, D = 1.9, H = 2.85, c = WOODS[v % WOODS.length], K = c.paint ? PAINT : WOOD;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.add(lathe([[0, 0], [0.1, 0], [0.17, 0.07], [0.18, 0.15], [0.12, 0.23], [0.15, 0.3], [0, 0.3]], 14), c.top, WOOD, x * (W / 2 - 0.2), 0, z * (D / 2 - 0.2)); k.add(box(0.2, H - 0.48, 0.2, 0.04), c.body, K, x * (W / 2 - 0.1), 0.3 + (H - 0.48) / 2, z * (D / 2 - 0.1), { g: 1 }); }
  k.add(box(W - 0.24, H - 0.5, D - 0.24, 0.02), c.dark, K, 0, 0.3 + (H - 0.5) / 2, 0); k.add(box(W, 0.13, D, 0.03), c.body, K, 0, 0.36, 0);
  for (const s of [-1, 1]) { k.add(box(0.05, H - 0.95, D - 0.62, 0.02), c.face, K, s * (W / 2 - 0.1), 1.5, 0, { g: 1 }); }
  for (let i = 0; i < 4; i++) k.add(box(W - 0.38, 0.07, 0.08, 0.015), c.body, K, 0, 0.43 + i * 0.755, D / 2 - 0.06);
  k.add(box(W + 0.1, 0.08, D + 0.08, 0.03), c.body, K, 0, H - 0.17, 0); k.add(box(W + 0.26, 0.12, D + 0.22, 0.045), c.top, WOOD, 0, H - 0.07, 0);
  // a narrow linen runner across the top, its ends hanging
  k.add(sheet('runner', 20, 6, (u, w) => { const L = D + 0.9, s = (u - 0.5) * L, e = Math.abs(s) - (D / 2 + 0.11), z = e > 0 ? Math.sign(s) * (D / 2 + 0.13) : s, y = e > 0 ? -e : 0; return [(w - 0.5) * 0.95 + 0.012 * Math.sin(u * 40), y + 0.006 + (e > 0 ? 0 : 0.004 * Math.sin(u * 25 + w * 9)), z]; }), 0xf6ece0, CLOTH, -0.25, H - 0.005, 0, { tint: (x, y) => y < -0.24 ? 0.82 : Math.abs(x) > 0.4 ? 0.86 : 1 });
  return k.geo(0.34, 1.0); });
// one of its drawers (its front in the plane z = 0): raised panel, two brass pulls, a keyhole; what is folded in it shows when it is out
export const drawerGeo = (v) => once('drawer' + v, () => { const k = new Kit(77 + v), W = 2.98, c = WOODS[v % WOODS.length], K = c.paint ? PAINT : WOOD;
  k.add(box(W, 0.64, 0.1, 0.02), c.body, K, 0, 0, 0.02); k.add(box(W - 0.22, 0.44, 0.07, 0.035), c.face, K, 0, 0, 0.06);
  for (const s of [-1, 1]) { pull(k, s * 0.82, 0.04, 0.1); k.add(box(0.05, 0.5, 1.3, 0.01), 0xc9a27c, WOOD, s * (W / 2 - 0.12), -0.02, -0.66); }
  k.add(lathe([[0, 0], [0.05, 0], [0.05, 0.02], [0.02, 0.025], [0, 0.02]], 10), 0xd9ac58, METAL, 0, 0.05, 0.095, { rx: Math.PI / 2 }); k.add(box(W - 0.2, 0.04, 1.3, 0.01), 0xc9a27c, WOOD, 0, -0.26, -0.66);
  const F = [0xe8b9bf, 0xf4ece0, 0xa9b8c9, 0xb8c3a6]; for (let i = 0; i < 4; i++) folded(k, 0.62, 0.36, 0.85, F[(i + v) % 4], -1.05 + i * 0.7, -0.22, -0.55);
  return k.geo(0); });
// a tall wardrobe with two panelled doors under a heavy cornice; boxes and a hat box kept on top
export const wardrobeGeo = (v, H) => once(`ward${v},${H.toFixed(1)}`, () => { const k = new Kit(51 + v), W = 4.0, D = 1.6, c = WOODS[v % WOODS.length], K = c.paint ? PAINT : WOOD, C = 0xd0a24e;
  k.add(box(W, H - 0.4, D, 0.04), c.body, K, 0, H / 2 - 0.05, 0, { g: 1 }); k.add(box(W + 0.18, 0.4, D + 0.16, 0.05), c.dark, K, 0, 0.2, 0); k.add(box(W + 0.1, 0.09, D + 0.1, 0.03), c.face, K, 0, 0.44, 0);
  for (const [w, h, y] of [[0.1, 0.12, -0.3], [0.24, 0.12, -0.19], [0.44, 0.14, -0.06], [0.3, 0.08, 0.05]]) k.add(box(W + w, h, D + w, 0.035), c.face, K, 0, H + y, 0);
  for (const s of [-1, 1]) { const dw = W / 2 - 0.16, x = s * (W / 4 - 0.02), dh = H - 1.05, y = 0.52 + dh / 2; k.add(box(dw, dh, 0.1, 0.02), c.body, K, x, y, D / 2 + 0.02, { g: 1 });
    for (const [y0, y1] of [[0.62, 0.62 + dh * 0.34], [0.78 + dh * 0.34, dh + 0.36]]) { const h = y1 - y0; k.add(box(dw - 0.42, h - 0.12, 0.05, 0.02), c.dark, K, x, (y0 + y1) / 2, D / 2 + 0.06, { g: 1 }); k.add(box(dw - 0.56, h - 0.28, 0.07, 0.035), c.face, K, x, (y0 + y1) / 2, D / 2 + 0.07, { g: 1 }); }
    k.add(lathe([[0, 0], [0.06, 0], [0.045, 0.05], [0.1, 0.1], [0.09, 0.17], [0, 0.19]], 12), C, METAL, s * 0.17, H * 0.46, D / 2 + 0.07, { rx: Math.PI / 2 });
    for (const q of [0.2, 0.8]) k.add(box(0.05, 0.3, 0.06, 0.02), C, METAL, s * (W / 2 - 0.13), H * q, D / 2 + 0.05); }
  k.at(-0.95, H + 0.09, 0, { ry: 0.14 }, () => { k.add(box(1.3, 0.6, 1.0, 0.04), 0xe6c7bb, PAINT, 0, 0.3, 0); k.add(box(1.38, 0.16, 1.08, 0.04), 0xf2e3d6, PAINT, 0, 0.58, 0); k.add(box(0.36, 0.2, 0.02, 0.01), 0xfbf5ea, PAINT, 0, 0.26, 0.51); });
  k.add(lathe([[0, 0], [0.55, 0], [0.55, 0.55], [0.6, 0.55], [0.6, 0.72], [0.55, 0.76], [0, 0.77]], 28), 0xb7c4d4, PAINT, 0.75, H + 0.09, 0); k.add(tube([[-0.6, 0, 0], [-0.4, 0.05, 0], [0, 0.06, 0], [0.4, 0.05, 0], [0.6, 0, 0]], 0.03, 16, 5), 0xd58c9c, CLOTH, 0.75, H + 0.83, 0);
  return k.geo(0.4, 1.6); });
// an open case: mouldings, a boarded back, shelves with a lip; the slots its shelves leave free of books hold her things
const SHELFW = [{ body: 0x9a6b49, back: 0x7d543a, lip: 0xb3825a }, { body: 0xe6dccd, back: 0xcdbda8, lip: 0xf4ebde, paint: 1 }];
export const caseGeo = (v, W, H, D, rows, slots) => once(`case${v},${W},${H.toFixed(2)},${D},${slots.map(s => s.map(q => q.toFixed ? q.toFixed(2) : q))}`, () => { const k = new Kit(91 + v), c = SHELFW[v % 2], K = c.paint ? PAINT : WOOD;
  const nb = Math.round(W / 0.6); for (let i = 0; i < nb; i++) k.add(box(W / nb - 0.02, H, 0.08, 0.02), c.back, K, -W / 2 + (i + 0.5) * W / nb, H / 2, -D / 2 + 0.05, { g: 1, v: 0.12 });
  for (const s of [-1, 1]) { k.add(box(0.16, H, D, 0.03), c.body, K, s * (W / 2 - 0.08), H / 2, 0, { g: 1 }); k.add(box(0.2, H - 0.4, 0.07, 0.025), c.lip, K, s * (W / 2 - 0.09), H / 2, D / 2, { g: 1 }); }
  k.add(box(W + 0.12, 0.34, D + 0.12, 0.04), c.body, K, 0, 0.17, 0); for (const [w, h, y] of [[0.08, 0.1, -0.02], [0.22, 0.12, 0.08], [0.34, 0.1, 0.18]]) k.add(box(W + w, h, D + w, 0.03), c.lip, K, 0, H + y, 0);
  for (let i = 0; i <= rows; i++) { k.add(box(W - 0.3, 0.1, D - 0.1, 0.015), c.body, K, 0, 0.39 + i * 1.35, 0); k.add(box(W - 0.32, 0.13, 0.05, 0.02), c.lip, K, 0, 0.385 + i * 1.35, D / 2 - 0.03); }
  for (const [x, y, w, t] of slots) k.at(x, y, 0.06, {}, () => ornament(k, t, w));
  return k.geo(0.4, 1.4); });
// what stands on a shelf between the books
function ornament(k, t, w) {
  const B = [0x8c4a52, 0xe3cfb0, 0x5f7688, 0xb8894c, 0x7d8f72];
  if (t === 0) { k.add(lathe([[0, 0], [0.13, 0], [0.24, 0.14], [0.26, 0.3], [0.15, 0.5], [0.09, 0.58], [0.13, 0.66], [0.1, 0.66], [0.06, 0.57]], 20), 0x9db7bd, GLAZE); for (let i = 0; i < 5; i++) { const a = i * 2.4; k.add(tube([[0, 0.5, 0], [Math.cos(a) * 0.06, 0.8, Math.sin(a) * 0.06], [Math.cos(a) * 0.2, 1.02, Math.sin(a) * 0.16]], 0.012, 6, 4), 0x7c8f5a, LEAF); k.add(ball(8), i % 2 ? 0xf2d9d6 : 0xe7a8b0, PAINT, Math.cos(a) * 0.2, 1.03, Math.sin(a) * 0.16, { s: 0.055 }); } }
  else if (t === 1) { let y = 0; for (let i = 0; i < 4; i++) { const h = 0.12 + k.r() * 0.05; kitBook(k, 0.8, h, 0.6, B[(i * 2 + 1) % 5], 0, y, 0, { ry: (k.r() - 0.5) * 0.3 }); y += h; } k.add(lathe([[0, 0], [0.12, 0], [0.15, 0.02], [0.14, 0.17], [0.12, 0.17], [0.12, 0.03], [0, 0.03]], 16), 0xf6efe4, GLAZE, 0.05, y, 0.05); k.add(tube([[0.13, 0.14, 0], [0.22, 0.12, 0], [0.21, 0.05, 0], [0.13, 0.04, 0]], 0.018, 10, 5), 0xf6efe4, GLAZE, 0.05, y, 0.05); }
  else if (t === 2) { k.at(0, 0, 0, { rx: -0.16, ry: 0.15 }, () => { k.add(box(0.7, 0.86, 0.06, 0.02), 0xc9a05a, METAL, 0, 0.45, 0); k.add(box(0.56, 0.72, 0.02, 0.005), 0xf4ede0, PAINT, 0, 0.45, 0.03); k.add(box(0.42, 0.56, 0.02, 0.005), 0x9fc3d6, PAINT, 0, 0.46, 0.036, { tint: (x, y) => 0.85 + y * 0.6 }); k.add(ball(10), 0x7f9a68, PAINT, 0, 0.24, 0.045, { sx: 0.2, sy: 0.12, sz: 0.01 }); k.add(ball(8), 0xf6d9a0, PAINT, 0.1, 0.6, 0.045, { sx: 0.05, sy: 0.05, sz: 0.01 }); }); }
  else if (t === 3) { k.add(lathe([[0, 0], [0.2, 0], [0.18, 0.05], [0.05, 0.08], [0.04, 0.2], [0, 0.2]], 16), 0x8a5b3c, WOOD); k.add(ball(20), 0x86aebd, GLAZE, 0, 0.55, 0, { s: 0.3 }); k.add(tube([[0, 0.17, 0], [0.33, 0.35, 0], [0.33, 0.75, 0], [0, 0.92, 0]], 0.018, 14, 5), 0xd0a24e, METAL); for (const [a, b, s] of [[0.4, 0.3, 0.17], [2.2, -0.1, 0.13], [4.1, 0.35, 0.15], [5.2, -0.5, 0.1]]) k.add(ball(10), 0xb9bd86, PAINT, Math.cos(a) * Math.cos(b) * 0.27, 0.55 + Math.sin(b) * 0.27, Math.sin(a) * Math.cos(b) * 0.27, { sx: s, sy: s * 0.8, sz: s }); }
  else if (t === 4) { k.add(lathe([[0, 0], [0.18, 0], [0.24, 0.3], [0.27, 0.3], [0.27, 0.36], [0.2, 0.36], [0.19, 0.32], [0, 0.32]], 18), 0xd9977c, PAINT); for (let i = 0; i < 9; i++) { const a = i * 0.7, x = Math.cos(a), z = Math.abs(Math.sin(a)) * 0.9 + 0.15, L = 0.35 + 0.5 * k.r(); k.add(tube([[x * 0.1, 0.34, z * 0.1], [x * 0.3, 0.46, z * 0.32], [x * 0.38, 0.2, z * 0.55], [x * 0.4, 0.3 - L, z * 0.58]], 0.012, 10, 4), 0x7c9a5a, LEAF);
      for (let j = 0; j < 5; j++) { const q = j / 4; k.add(blade(0.17, 0.13, 0.3, 0.2, 3), j % 2 ? 0x7fa860 : 0x93b86d, LEAF, x * (0.32 + 0.08 * q), 0.42 - q * (0.12 + L), z * (0.36 + 0.22 * q), { rx: 2.2, ry: a + j * 2, rz: 0.4 }); } } }
  else { k.add(lathe([[0, 0], [0.3, 0], [0.3, 0.02], [0, 0.02]], 24), 0xd0a24e, METAL, 0, 0.36, 0.05, { rx: Math.PI / 2 }); k.add(lathe([[0.27, 0], [0.32, 0], [0.33, 0.06], [0.31, 0.12], [0.27, 0.12]], 24), 0xd58c9c, PAINT, 0, 0.36, 0, { rx: Math.PI / 2 }); k.add(lathe([[0, 0], [0.27, 0], [0.27, 0.01], [0, 0.01]], 24), 0xfaf4e8, PAINT, 0, 0.36, 0.09, { rx: Math.PI / 2 }); k.add(box(0.02, 0.17, 0.01, 0.004), 0x3a3038, PAINT, 0, 0.43, 0.11); k.add(box(0.13, 0.025, 0.01, 0.004), 0x3a3038, PAINT, 0.05, 0.36, 0.11);
    for (const s of [-1, 1]) { k.add(ball(10), 0xe0b45e, METAL, s * 0.17, 0.72, 0.06, { sx: 0.11, sy: 0.09, sz: 0.11 }); rod(k, [s * 0.16, 0.12, 0.06], [s * 0.26, 0, 0.06], 0.022, 0xd0a24e); } }
}
// a book seen on a shelf: its spine (toward +z) rounded, with a lettered panel and two bands, the page tops pale; 1 x 1 x 1
export const spineGeo = () => once('spine', () => { const P = [], N = [], C = [], I = [], rows = [0, 0.09, 0.125, 0.6, 0.62, 0.8, 0.82, 0.9, 0.925, 1], sh = [1, 1.9, 1, 1.0, 1.55, 1.55, 1, 1.9, 1], S = 5;
  const quad = (a, b, c, d, n, s) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (const q of n) N.push(...q); for (let i = 0; i < 4; i++) C.push(s, s, s); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const pt = (i) => { const t = (i / S - 0.5) * 2, z = 0.36 + 0.14 * Math.sqrt(Math.max(0, 1 - t * t * 0.96)); return [t * 0.5, z, [t * 0.8, 0, Math.sqrt(Math.max(0.05, 1 - t * t * 0.64))]]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < S; i++) { const a = pt(i), b = pt(i + 1), y0 = rows[j] - 0.5, y1 = rows[j + 1] - 0.5; quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [a[2], b[2], b[2], a[2]], sh[j]); }
  for (const s of [-1, 1]) quad([s * 0.5, -0.5, s * 0.5 - (s > 0 ? 0 : 0)], [s * 0.5, -0.5, -s * 0.5], [s * 0.5, 0.5, -s * 0.5], [s * 0.5, 0.5, s * 0.5], Array(4).fill([s, 0, 0]), 0.92);
  quad([-0.5, 0.5, 0.36], [0.5, 0.5, 0.36], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], Array(4).fill([0, 1, 0]), 1.0); quad([-0.36, 0.501, 0.33], [0.36, 0.501, 0.33], [0.36, 0.501, -0.5], [-0.36, 0.501, -0.5], Array(4).fill([0, 1, 0]), 2.3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; });

// a tall window that opens to the floor: moulded casing, two leaves of eight panes, a brass rod on brackets
export const windowGeo = (W, H) => once(`win${W},${H.toFixed(1)}`, () => { const k = new Kit(14), w = 0xfbf5ec, d = 0xe9dfd0;
  for (const s of [-1, 1]) { k.add(box(0.34, H + 0.1, 0.34, 0.05), w, PAINT, s * (W / 2 + 0.05), H / 2, 0, { g: 1 }); k.add(box(0.14, H, 0.42, 0.04), d, PAINT, s * (W / 2 + 0.12), H / 2, 0, { g: 1 }); }
  k.add(box(W + 0.7, 0.34, 0.4, 0.05), w, PAINT, 0, H + 0.1, 0); k.add(box(W + 0.95, 0.13, 0.62, 0.04), w, PAINT, 0, H + 0.32, 0.02); k.add(box(W + 0.6, 0.18, 0.8, 0.05), d, PAINT, 0, 0.09, 0.05);
  for (const s of [-1, 1]) { const lw = W / 2 - 0.16, x = s * (lw / 2 + 0.02); for (const q of [-1, 1]) k.add(box(0.17, H - 0.25, 0.16, 0.03), w, PAINT, x + q * (lw / 2 - 0.07), H / 2 + 0.05, 0, { g: 1 }); k.add(box(lw, 0.8, 0.16, 0.03), w, PAINT, x, 0.58, 0); k.add(box(lw - 0.42, 0.48, 0.2, 0.05), d, PAINT, x, 0.58, 0); k.add(box(lw, 0.18, 0.16, 0.03), w, PAINT, x, H - 0.15, 0);
    k.add(box(0.075, H - 1.1, 0.12, 0.02), w, PAINT, x, H / 2 + 0.4, 0, { g: 1 }); for (let i = 1; i < 4; i++) k.add(box(lw - 0.2, 0.075, 0.12, 0.02), w, PAINT, x, 0.98 + (H - 1.22) * i / 4, 0); }
  k.add(lathe([[0, 0], [0.05, 0], [0.04, 0.05], [0.06, 0.09], [0, 0.11]], 10), 0xd9ac58, METAL, 0.16, H * 0.4, 0.09, { rx: Math.PI / 2 }); k.add(box(0.07, 0.4, 0.03, 0.01), 0xd9ac58, METAL, 0.16, H * 0.4, 0.09);
  rod(k, [-W / 2 - 0.75, H + 0.02, 0.62], [W / 2 + 0.75, H + 0.02, 0.62], 0.055, 0xcfa050); for (const s of [-1, 1]) { k.add(ball(14), 0xe0b45e, METAL, s * (W / 2 + 0.82), H + 0.02, 0.62, { s: 0.13 }); rod(k, [s * (W / 2 + 0.3), H + 0.02, 0.1], [s * (W / 2 + 0.3), H + 0.02, 0.62], 0.035, 0xcfa050); }
  return k.geo(0.16, 1.2); });
// a curtain hanging in pleats from its rings, drawn aside and tied at the waist; side: -1 or 1 (hem at y 0)
export const curtainGeo = (H, side) => once(`curt${H.toFixed(1)},${side}`, () => { const k = new Kit(3), W = 1.55, T = 0.36, col = 0xf6dcd2;
  const f = (u, v) => { const y = H * (1 - v), t = v < 1 - T ? sm(v / (1 - T)) : 1, b = v < 1 - T ? 0 : sm((v - (1 - T)) / T), w = W * (1 - 0.66 * t + 0.34 * b), out = side * (W * 0.42 * t - W * 0.1 * b), am = 0.055 + 0.04 * (1 - t) + 0.03 * b; return [(u - 0.5) * w + out, y, am * Math.sin(u * TAU * 6.5 + 0.6) + 0.03 * Math.sin(v * 5 + u * 3)]; };
  k.add(sheet(`curt${H.toFixed(1)},${side}`, 78, 22, f), col, CLOTH, 0, 0, 0, { g: 1, tint: (x, y, z) => 0.86 + 1.7 * z + (y < 0.35 ? -0.1 : 0) });
  const [cx] = f(0.5, 1 - T); k.add(once('tie', () => new THREE.TorusGeometry(1, 0.09, 8, 28).rotateX(Math.PI / 2)), 0xc9818f, CLOTH, cx, H * T, 0, { sx: 0.33, sy: 1.1, sz: 0.17 }); k.add(tube([[0, 0, 0], [0.05, -0.2, 0.05], [0.03, -0.45, 0.05]], 0.03, 8, 5), 0xc9818f, CLOTH, cx, H * T, 0.16); k.add(lathe([[0, 0], [0.075, 0], [0.05, 0.16], [0.03, 0.2], [0, 0.2]], 10), 0xd9ac58, CLOTH, cx + 0.03, H * T - 0.62, 0.21);
  for (let i = 0; i < 7; i++) k.add(once('ring', () => new THREE.TorusGeometry(0.085, 0.018, 6, 14).rotateY(Math.PI / 2)), 0xe0b45e, METAL, (i / 6 - 0.5) * W * 0.94, H + 0.02, 0);
  return k.geo(0); });
// the wall behind it all: a papered field (its own mesh, WALLPAPER) over a panelled dado, skirting and a cornice
export const panelGeo = (W, H) => once(`wall${W},${H}`, () => { const k = new Kit(19), w = 0xf7efe4, d = 0xe8dccb; k.add(box(W, 2.6, 0.12, 0.01), w, PAINT, 0, 1.3, 0); k.add(box(W, 0.5, 0.24, 0.05), w, PAINT, 0, 0.25, 0.04); k.add(box(W, 0.14, 0.3, 0.05), w, PAINT, 0, 2.66, 0.05); k.add(box(W, 0.16, 0.2, 0.04), w, PAINT, 0, H - 0.9, 0.02);
  for (const s of [-1, 1]) { const x = s * W / 4, w2 = W / 2 - 0.35; k.add(box(w2, 1.6, 0.16, 0.03), d, PAINT, x, 1.55, 0.0); k.add(box(w2 - 0.2, 1.4, 0.2, 0.04), w, PAINT, x, 1.55, 0.0); }
  // a print in an oak frame and a small oval one, where the wall shows between the furniture
  k.at(W / 2 - 0.62, 5.5, 0.05, {}, () => { k.add(box(1.0, 1.35, 0.08, 0.03), 0xb07c52, WOOD); k.add(box(0.84, 1.19, 0.1, 0.01), 0xfaf4e8, PAINT); k.add(box(0.6, 0.9, 0.11, 0.01), 0xa9c3cf, PAINT, 0, 0, 0, { tint: (x, y) => 0.92 + y * 0.35 }); k.add(ball(10), 0x8ba06e, PAINT, -0.05, -0.32, 0.05, { sx: 0.23, sy: 0.1, sz: 0.02 }); k.add(ball(10), 0xd98f97, PAINT, 0.08, 0.02, 0.05, { sx: 0.13, sy: 0.15, sz: 0.02 }); k.add(box(0.025, 0.3, 0.02, 0.005), 0x8a6a50, PAINT, 0.08, -0.18, 0.055); });
  k.at(-W / 2 + 0.68, 5.9, 0.05, {}, () => { k.add(TOR(), 0xcfa050, METAL, 0, 0, 0, { rx: Math.PI / 2, sx: 0.4, sz: 0.52, sy: 1 }); k.add(ball(20), 0xf7eee0, PAINT, 0, 0, 0, { sx: 0.39, sy: 0.51, sz: 0.03 }); k.add(ball(12), 0x6f6068, PAINT, 0, 0.1, 0.02, { sx: 0.12, sy: 0.15, sz: 0.02 }); k.add(ball(12), 0x6f6068, PAINT, 0, -0.18, 0.02, { sx: 0.2, sy: 0.14, sz: 0.02 }); });
  k.add(box(W, 0.3, 0.3, 0.06), w, PAINT, 0, H - 0.1, 0.05); k.add(box(W, 0.2, 0.5, 0.07), w, PAINT, 0, H + 0.12, 0.1); return k.geo(0.12, 1.5); });
let PAPERT = null;
export function wallpaper() {      // a warm rose ground, a trellis of small sprigs and blossoms (one tile is 2.4 m)
  if (PAPERT) return PAPERT; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rngOf(5), W = 512; g.fillStyle = '#eccfc4'; g.fillRect(0, 0, W, W); for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(255,246,238,.2)'; g.fillRect(x, 0, 32, W); }
  const sprig = (x, y, f) => { g.save(); g.translate(x, y); g.scale(f, 1); g.strokeStyle = '#a9ad87'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-24, 34); g.quadraticCurveTo(-10, 0, 14, -30); g.stroke(); g.fillStyle = '#b3b992'; for (const [a, b, q] of [[-18, 16, -0.6], [-6, 2, 0.9], [-2, -12, -0.5], [8, -14, 1.0]]) { g.save(); g.translate(a, b); g.rotate(q); g.beginPath(); g.ellipse(9, 0, 10, 4.4, 0, 0, 7); g.fill(); g.restore(); }
    g.translate(16, -34); for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566 + 0.3); g.fillStyle = i % 2 ? '#d98f97' : '#e2a3a6'; g.beginPath(); g.ellipse(8.5, 0, 8.5, 6.4, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#f6e2b2'; g.beginPath(); g.arc(0, 0, 4.2, 0, 7); g.fill(); g.restore(); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) sprig(64 + i * 128 + (j % 2 ? 64 : 0) - (j % 2 && i === 3 ? 512 : 0), 64 + j * 128, (i + j) % 2 ? 1 : -1); for (let j = 1; j < 4; j += 2) sprig(0, 64 + j * 128, 1), sprig(512, 64 + j * 128, 1);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(120,70,60,${0.02 + r() * 0.03})`; g.fillRect(r() * W, r() * W, 1 + r() * 2, 1); }
  PAPERT = new THREE.CanvasTexture(c); PAPERT.colorSpace = THREE.SRGBColorSpace; PAPERT.wrapS = PAPERT.wrapT = THREE.RepeatWrapping; PAPERT.anisotropy = 8; return PAPERT;
}
let OUTT = null;
export function outside() {        // what the panes show: a hazy morning, a bank of trees, a little garden wall
  if (OUTT) return OUTT; const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), r = rngOf(12), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#bfe0ee'); q.addColorStop(0.45, '#fdf0d6'); q.addColorStop(0.72, '#ffe2b0'); q.addColorStop(1, '#f2d9a4'); g.fillStyle = q; g.fillRect(0, 0, 256, 512);
  g.filter = 'blur(6px)'; for (let i = 0; i < 90; i++) { const y = 330 + r() * 150, k = (y - 330) / 150; g.fillStyle = `rgba(${200 - k * 90 | 0},${206 - k * 50 | 0},${130 - k * 40 | 0},.5)`; g.beginPath(); g.arc(r() * 256, y, 18 + r() * 26, 0, 7); g.fill(); }
  g.filter = 'blur(3px)'; for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,244,200,${0.2 + r() * 0.35})`; g.beginPath(); g.arc(r() * 256, 330 + r() * 160, 3 + r() * 8, 0, 7); g.fill(); } g.filter = 'none';
  OUTT = new THREE.CanvasTexture(c); OUTT.colorSpace = THREE.SRGBColorSpace; return OUTT;
}

// ---------------------------------------------------------------- lamps
// a pleated shade: rt, rb: its radius at top and foot (y from -h/2 to h/2)
export const pleats = (rt, rb, h, n = 30) => sheet(`pl${rt},${rb},${h},${n}`, n * 4, 5, (u, v) => { const a = u * TAU, w = 1 + 0.035 * Math.sin(u * TAU * n), R = (rt + (rb - rt) * (v + 0.10 * Math.sin(v * Math.PI))) * w; return [Math.cos(a) * R, h / 2 - v * h, Math.sin(a) * R]; }, true);
export const shadeTrim = (k, rt, rb, h, col, y = 0) => { for (const [R, t, q] of [[rt, 0.022, h / 2], [rb, 0.03, -h / 2]]) k.add(TOR(), col, CLOTH, 0, y + q, 0, { sx: R * 1.01, sz: R * 1.01, sy: t / 0.05 }); };
// a table lamp's foot: a glazed gourd on a brass ring, neck, a pull chain (the shade sits at 1.52)
export const lampBaseGeo = (v) => once('lampb' + v, () => { const k = new Kit(8 + v), c = [0x9fb9bb, 0xe7a9a8, 0xf0e4cf, 0x8d9fbe][v % 4]; k.add(lathe([[0, 0], [0.36, 0], [0.38, 0.03], [0.36, 0.08], [0.24, 0.1], [0, 0.1]], 24), 0xd0a24e, METAL);
  k.add(lathe([[0, 0.1], [0.2, 0.1], [0.32, 0.22], [0.36, 0.4], [0.3, 0.58], [0.17, 0.7], [0.14, 0.78], [0.19, 0.88], [0.18, 0.97], [0.09, 1.04], [0, 1.05]], 26), c, GLAZE); k.add(lathe([[0, 1.03], [0.1, 1.03], [0.07, 1.08], [0.045, 1.12], [0.045, 1.26], [0.075, 1.28], [0.07, 1.34], [0, 1.34]], 14), 0xd9ac58, METAL);
  k.add(tube([[0.05, 1.2, 0.05], [0.1, 1.1, 0.12], [0.12, 0.95, 0.15]], 0.01, 8, 4), 0xe0b45e, METAL); k.add(ball(8), 0xe0b45e, METAL, 0.12, 0.92, 0.15, { s: 0.035 }); shadeTrim(k, 0.36, 0.62, 0.7, 0xd9a78f, 1.52); k.add(lathe([[0, 0], [0.03, 0], [0.05, 0.06], [0.02, 0.1], [0, 0.12]], 10), 0xe0b45e, METAL, 0, 1.86, 0); return k.geo(0.15, 0.4); });

// ---------------------------------------------------------------- plants
export const potGeo = (v) => once('pot' + v, () => { const k = new Kit(61 + v), c = [0xf6efe6, 0xe9b9a4, 0xb9cbd2, 0xe8d3a4][v % 4], b = [0xdc9aa2, 0xf8efe4, 0xf6efe6, 0xf6efe6][v % 4];
  k.add(lathe([[0, 0], [0.44, 0], [0.5, 0.05], [0.5, 0.08], [0.42, 0.07], [0, 0.06]], 26), c, GLAZE); k.add(lathe([[0, 0.06], [0.28, 0.06], [0.3, 0.09], [0.36, 0.55], [0.4, 0.58], [0.42, 0.62], [0.42, 0.73], [0.39, 0.76], [0.35, 0.74], [0.34, 0.66], [0, 0.66]], 28), c, GLAZE); for (const y of [0.24, 0.29]) k.add(TOR(), b, GLAZE, 0, y, 0, { sx: 0.292 + y * 0.12, sz: 0.292 + y * 0.12, sy: 0.4 });
  k.add(sheet('soil', 16, 5, (u, v2) => { const a = u * TAU, R = v2 * 0.35; return [Math.cos(a) * R, 0.72 - v2 * v2 * 0.05 + 0.018 * Math.sin(a * 5 + v2 * 14) * (1 - v2 * 0.3), -Math.sin(a) * R]; }, true), 0x5c4132, PAINT);
  // a rosette of leaves at the foot, the stem with two more
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + v, L = 0.5 + 0.16 * k.r(); k.add(blade(L, 0.25, 0.75, 0.35), i % 2 ? 0x6f9a55 : 0x86ad64, LEAF, Math.cos(a) * 0.05, 0.7, Math.sin(a) * 0.05, { ry: Math.PI / 2 - a, rx: 0.75 + 0.2 * k.r() }); }
  k.add(tube([[0, 0.68, 0], [0.04, 0.95, 0.02], [0.02, 1.25, -0.02], [0, 1.57, 0]], 0.032, 14, 6), 0x7ea35c, LEAF); for (const [y, a] of [[1.0, 0.6], [1.2, 3.6]]) k.add(blade(0.34, 0.17, 0.6, 0.3), 0x7ea35c, LEAF, 0.03, y, 0, { ry: a, rx: 0.8 });
  k.add(lathe([[0, 0], [0.05, 0], [0.11, 0.06], [0.12, 0.1], [0, 0.1]], 12), 0x6f9a55, LEAF, 0, 1.52, 0); return k.geo(0.28, 0.5); });
// the open flower: two rings of ribbed petals, turned up a little at the tips; its eye
export const bloomGeo = (v) => once('bloomh' + v, () => { const k = new Kit(5), [a, b] = [[0xf7c8cf, 0xfbe4e4], [0xfffaf2, 0xf6ead8]][v % 2]; for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const t = (i + j * 0.5) / 9 * TAU, L = j ? 0.36 : 0.46; k.add(sheet(`pet${j}`, 4, 6, (u, q) => { const w = 0.19 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.1 + 0.82 * q))), 0.6), x = (u - 0.5) * w; return [x, 0.02 + 0.1 * q * q - 1.2 * x * x + (j ? 0.03 + 0.06 * q : 0), 0.05 + q * L]; }), j ? b : a, PAINT, 0, 0, 0, { ry: t, tint: (x, y, z) => 0.84 + 0.42 * z }); } return k.geo(0); });
export const eyeGeo = () => once('eye', () => { const k = new Kit(6); k.add(lathe([[0, -0.01], [0.13, 0], [0.14, 0.05], [0.1, 0.1], [0, 0.115]], 16), 0xe8b23c, PAINT); for (let i = 0; i < 20; i++) { const R = 0.12 * Math.sqrt((i + 0.5) / 20), a = i * 2.4; k.add(ball(6), i % 3 ? 0xf6cf62 : 0xc98524, PAINT, Math.cos(a) * R, 0.1 - R * R * 3, Math.sin(a) * R, { s: 0.022 }); } return k.geo(0); });
// a leaf of the big plant: broad, split to the vein in fingers, each finger drooping
const splitLeaf = () => once('split', () => { const P = [], I = [], n = 6; const strip = (f, m) => { const o = P.length / 3; for (let i = 0; i <= m; i++) { const [a, b] = f(i / m); P.push(...a, ...b); } for (let i = 0; i < m; i++) { const q = o + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
  const z = (x, y) => -0.32 * y * y - 0.22 * x * x + 0.1 * Math.abs(x); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const y0 = i / n * 0.86, y1 = (i + 0.93) / n * 0.86, W = 0.52 * Math.pow(Math.sin(Math.PI * (0.16 + 0.74 * (i + 0.5) / n)), 0.8), up = 0.05 + 0.2 * (i / n);
    strip((t) => { const x = s * W * t, k = 1 - Math.pow(t, 3) * 0.75, m = (y0 + y1) / 2 + up * t, h = (y1 - y0) / 2 * k; return [[x, m - h, z(x, m - h)], [x, m + h, z(x, m + h) + 0.015 * (1 - t)]]; }, 4); }
  strip((t) => { const y = 0.8 + 0.3 * t, w = 0.1 * (1 - t * t); return [[-w, y, z(w, y)], [w, y, z(w, y)]]; }, 3); strip((t) => { const y = -0.02 + 1.08 * t; return [[-0.014 * (1 - t), y, z(0, y) + 0.02], [0.014 * (1 - t) + 0.002, y, z(0, y) + 0.02]]; }, 6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
export const basketGeo = () => once('basket', () => { const k = new Kit(22), R = (y) => 0.62 + 0.2 * Math.sin(y * 1.9 + 0.15); k.add(sheet('wick', 96, 30, (u, v) => { const y = v * 1.36, a = u * TAU, row = v * 10, q = Math.sin(u * TAU * 16 + (Math.floor(row) % 2) * Math.PI) * Math.sin((row % 1) * Math.PI), r = R(y) + 0.035 * q + 0.012 * Math.sin((row % 1) * Math.PI); return [Math.cos(a) * r, y, -Math.sin(a) * r]; }, true), 0xc99b62, PAINT, 0, 0, 0, { tint: (x, y, z) => { const d = Math.hypot(x, z) - R(y); return 0.62 + clamp(d + 0.03, 0, 0.08) * 7.5; } });
  k.add(TOR(), 0xb98850, PAINT, 0, 1.38, 0, { sx: 0.81, sz: 0.81, sy: 1.4 }); for (const s of [-1, 1]) k.add(tube([[s * 0.78, 1.2, -0.22], [s * 0.95, 1.42, -0.16], [s * 0.98, 1.5, 0], [s * 0.95, 1.42, 0.16], [s * 0.78, 1.2, 0.22]], 0.045, 14, 6), 0xb98850, PAINT); k.add(lathe([[0, 1.28], [0.5, 1.27], [0.78, 1.24]], 22), 0x5c4132, PAINT); return k.geo(0.35, 0.8); });
// its leaves on long arching stalks; st: [{ a (bearing), lean, H, leaves: [size] }] as world.js drew them
export function leavesGeo(st) { const k = new Kit(24), G = [0x4f8a4b, 0x5e9a55, 0x3f7a48, 0x6aa95e]; let n = 0;
  for (const s of st) s.L.forEach((len, i) => { const t = i / Math.max(1, s.L.length - 1), a = s.a + i * 2.4, out = (0.35 + 0.95 * (1 - t)) * (0.8 + s.lean), h = s.H * (0.35 + 0.65 * t), X = Math.cos(a) * out, Z = Math.sin(a) * out;
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.1 * Math.cos(s.a), 0, 0.1 * Math.sin(s.a)), V3(X * 0.3, h * 0.55, Z * 0.3), V3(X, h, Z)]), 8, 0.028, 5), 0x6f8f4e, LEAF); k.add(splitLeaf(), G[(n++) % 4], LEAF, X, h, Z, { ry: Math.PI / 2 - a, rx: 0.75 + 0.75 * (1 - t), s: len * 1.05, v: 0.2, tint: (x, y) => 0.86 + 0.24 * y + 0.12 * (Math.abs(x) < 0.03 ? 1 : 0) }); });
  return k.geo(0); }

// ---------------------------------------------------------------- the reading corner
const ROSE = { c: 0xb9707f, l: 0xcf8c98, d: 0x9a5768 }, SAGE = { c: 0x8f9f84, l: 0xa9b79c, d: 0x74846b };
// a deep armchair: rolled arms with pleated faces, a buttoned back between two wings, turned feet, a woollen throw
export const armchairGeo = (v) => once('armch' + v, () => { const k = new Kit(41 + v), c = v ? SAGE : ROSE, W = 2.9;
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(lathe([[0, 0], [0.07, 0], [0.1, 0.04], [0.07, 0.1], [0.14, 0.24], [0.16, 0.34], [0, 0.36]], 12), 0x7a4e34, WOOD, x * 1.18, 0, z * 1.02);
  k.add(box(W - 0.3, 0.52, 2.4, 0.12), c.c, CLOTH, 0, 0.6, 0); for (const y of [0.4, 0.84]) k.add(tube([[-1.3, 0, 1.2], [0, 0, 1.23], [1.3, 0, 1.2]], 0.03, 10, 5), c.d, CLOTH, 0, y, 0.0);
  for (const s of [-1, 1]) { k.add(box(0.44, 1.1, 2.35, 0.14), c.c, CLOTH, s * 1.2, 1.05, 0.02); k.add(once('arm', () => new THREE.CylinderGeometry(0.33, 0.33, 2.42, 22, 6).rotateX(Math.PI / 2)), c.l, CLOTH, s * 1.24, 1.62, 0.04, { sx: 1.05, sy: 0.92 });
    k.add(sheet('armface', 44, 5, (u, q) => { const a = u * TAU, R = q * 0.335; return [Math.cos(a) * R, Math.sin(a) * R * 0.92, 0.05 * (1 - q) + 0.02 * q * Math.sin(a * 11)]; }, true), c.c, CLOTH, s * 1.24, 1.62, 1.26, { tint: (x, y, z) => 0.8 + 5 * z }); k.add(ball(10), c.d, CLOTH, s * 1.24, 1.62, 1.31, { sx: 0.06, sy: 0.06, sz: 0.04 }); k.add(tube([[s * 1.24 + 0.32 * -s, 1.55, 1.26], [s * 1.24 + 0.2 * -s, 0.9, 1.21], [s * 1.24 + 0.2 * -s, 0.4, 1.2]], 0.028, 10, 5), c.d, CLOTH);
    // the wing
    k.add(sheet('wing' + s, 14, 12, (u, q) => { const y = 1.7 + q * 1.62, dp = 0.95 * (1 - 0.62 * sm((q - 0.45) / 0.55)) * (0.72 + 0.28 * Math.sin(q * Math.PI)), a = u * TAU, z = -0.85 + (0.5 + 0.5 * Math.cos(a)) * dp, x = s * (1.22 + 0.16 * Math.sin(a) + 0.12 * (z + 0.85)); return [x, y, z]; }, true), c.c, CLOTH, 0, 0, 0, { g: 1 }); }
  k.add(box(W - 0.5, 2.4, 0.42, 0.16), c.c, CLOTH, 0, 2.05, -1.02, { g: 1 }); k.add(once('arm2', () => new THREE.CylinderGeometry(0.24, 0.24, 2.6, 18, 4).rotateZ(Math.PI / 2)), c.l, CLOTH, 0, 3.28, -0.94);
  const B = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j % 2); i++) B.push([(i - (j % 2 ? 1 : 1.5)) * 0.52, 1.95 + j * 0.36]);
  k.add(sheet('tuft', 44, 34, (u, q) => { const x = (u - 0.5) * 2.14, y = 1.3 + q * 1.95, e = Math.min(1, Math.min(u, 1 - u) * 7, Math.min(q, 1 - q) * 8); let d = 9; for (const [a, b] of B) d = Math.min(d, Math.hypot(x - a, y - b)); const crease = Math.min(1, d / 0.3); return [x, y, -0.86 + 0.3 * Math.sqrt(Math.max(0, e)) * (0.55 + 0.45 * Math.sqrt(crease))]; }), c.l, CLOTH, 0, 0, 0, { g: 1, tint: (x, y, z) => 0.72 + 0.5 * clamp((z + 0.86) / 0.3, 0, 1) });
  for (const [a, b] of B) k.add(ball(8), c.d, CLOTH, a, b, -0.67, { sx: 0.045, sy: 0.045, sz: 0.03 });
  // the throw over the left arm: broad stripes, a fringe
  const thr = (u, q) => { const s = (u - 0.45) * 2.9, a = clamp(s / 0.36, -1.5, 1.5), over = Math.abs(s) > 0.54 ? Math.abs(s) - 0.54 : 0; return [-1.24 + Math.sin(a) * 0.4 + Math.sign(s) * 0.03 * Math.sin(q * 22) * Math.min(1, over * 2) - (s < 0 ? 0.05 * over : -0.02), 1.64 + Math.cos(a) * 0.36 - over, 0.1 + (q - 0.5) * 1.15 + 0.03 * Math.sin(u * 9)]; };
  k.add(sheet('throw', 40, 26, thr), 0xf5e6d0, CLOTH, 0, 0, 0, { tint: (x, y, z) => { const f = ((z + 0.5) * 4.6) % 1; return f < 0.2 ? 0.62 : f < 0.28 ? 0.8 : 1; } }); for (let i = 0; i < 22; i++) { const p = thr(0, (i + 0.5) / 22); rod(k, p, [p[0] - 0.02, p[1] - 0.17, p[2] + (k.r() - 0.5) * 0.04], 0.014, 0xf5e6d0, CLOTH); }
  return k.geo(0.35, 1.0); });
export const seatGeo = (v) => once('seat' + v, () => { const k = new Kit(43), c = v ? SAGE : ROSE; k.add(sheet('seat', 48, 16, (u, q) => { const a = u * TAU, ph = (q - 0.5) * Math.PI, e = (t, p) => Math.sign(t) * Math.pow(Math.abs(t), p), cp = Math.pow(Math.max(0, Math.cos(ph)), 0.35); return [cp * e(Math.cos(a), 0.28) * 0.94, e(Math.sin(ph), 0.7) * 0.25 * (1 + 0.14 * (1 - Math.min(1, cp * Math.abs(Math.cos(a))))), -cp * e(Math.sin(a), 0.28) * 1.05]; }, true), c.l, CLOTH);
  for (const y of [-0.17, 0.17]) k.add(tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU, e = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.3); return [e(Math.cos(a)) * 0.945, y, e(Math.sin(a)) * 1.055]; }), 0.026, 60, 5, true), c.d, CLOTH); return k.geo(0); });
// beside it: a tall lamp on a lion-footed stand (shade at 4.6), a small round table with tea and an open book
export const floorLampGeo = () => once('flamp', () => { const k = new Kit(44); k.add(lathe([[0, 0], [0.46, 0], [0.48, 0.05], [0.4, 0.1], [0.2, 0.14], [0.09, 0.2], [0.07, 0.34], [0.12, 0.4], [0.12, 0.46], [0.05, 0.52], [0.045, 2.2], [0.1, 2.26], [0.1, 2.34], [0.045, 2.4], [0.045, 4.3], [0.09, 4.33], [0.09, 4.4], [0, 4.42]], 22), 0xcfa050, METAL);
  shadeTrim(k, 0.405, 0.837, 0.837, 0xd9a78f, 4.6); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; k.add(lathe([[0, 0], [0.026, 0], [0.012, 0.1], [0, 0.11]], 6), 0xd9a78f, CLOTH, Math.cos(a) * 0.84, 4.07, Math.sin(a) * 0.84); } return k.geo(0.2, 0.6); });
export const teaTableGeo = () => once('teat', () => { const k = new Kit(45), w = 0xf6eee2; k.add(lathe([[0, 1.62], [0.6, 1.62], [0.74, 1.66], [0.78, 1.7], [0.76, 1.75], [0.7, 1.74], [0.68, 1.72], [0, 1.72]], 36), w, PAINT); k.add(lathe([[0, 0.34], [0.09, 0.34], [0.14, 0.42], [0.08, 0.55], [0.06, 0.9], [0.12, 1.1], [0.13, 1.2], [0.06, 1.34], [0.1, 1.56], [0.2, 1.63], [0, 1.64]], 18), w, PAINT);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4, x = Math.cos(a), z = Math.sin(a); k.add(tube([[x * 0.06, 0.46, z * 0.06], [x * 0.28, 0.4, z * 0.28], [x * 0.46, 0.14, z * 0.46], [x * 0.6, 0.05, z * 0.6]], 0.052, 14, 7), w, PAINT); k.add(ball(8), w, PAINT, x * 0.61, 0.05, z * 0.61, { s: 0.07, sy: 0.05 }); }
  // the cup, half full, in its saucer with a spoon; the book left open, face up
  k.at(0.3, 1.74, 0.18, {}, () => { k.add(lathe([[0, 0], [0.13, 0], [0.24, 0.045], [0.25, 0.06], [0.14, 0.03], [0, 0.03]], 24), 0xfaf4ec, GLAZE); k.add(lathe([[0, 0.03], [0.08, 0.03], [0.15, 0.1], [0.17, 0.24], [0.155, 0.24], [0.14, 0.12], [0.09, 0.06]], 24), 0xfaf4ec, GLAZE); k.add(lathe([[0, 0.2], [0.152, 0.2]], 20), 0xb06a34, GLAZE); k.add(tube([[0.16, 0.2, 0], [0.24, 0.2, 0], [0.24, 0.12, 0], [0.14, 0.09, 0]], 0.016, 12, 6), 0xfaf4ec, GLAZE); k.add(TOR(), 0xdc8f9c, GLAZE, 0, 0.238, 0, { sx: 0.163, sz: 0.163, sy: 0.2 }); rod(k, [-0.05, 0.06, 0.18], [0.2, 0.07, 0.1], 0.011, 0xe6d9c0); });
  k.at(-0.26, 1.74, -0.12, { ry: 0.5 }, () => { for (const s of [-1, 1]) { k.add(box(0.44, 0.02, 0.58, 0.008), 0x8c4a52, CLOTH, s * 0.225, 0.012, 0); k.add(sheet('page' + s, 10, 2, (u, q) => [s * (0.005 + u * 0.41), 0.025 + 0.075 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.55 + 0.1) * (1 - 0.6 * u), (q - 0.5) * 0.54]), 0xfbf3e2, PAINT); k.add(box(0.41, 0.05, 0.54, 0.01), 0xf3e8d2, PAPER, s * 0.21, 0.04, 0, { sy: 0.7 }); for (let i = 0; i < 7; i++) k.add(box(0.28, 0.004, 0.012, 0.001), 0xb9a893, PAINT, s * 0.22, 0.104 - 0.012 * 1, -0.2 + i * 0.062); } k.add(box(0.03, 0.006, 0.7, 0.002), 0xc9566c, CLOTH, 0.02, 0.1, 0.1); });
  return k.geo(0.25, 0.5); });

// ---------------------------------------------------------------- the desk
export const chairGeo = (v) => once('chair' + v, () => { const k = new Kit(71 + v), w = 0xb07c52, d = 0x94633f; for (const x of [-0.74, 0.74]) { k.add(turned(1.5, 0.12), w, WOOD, x, 0, -0.72); k.add(tube([[x, 0, 0.86], [x * 0.99, 0.8, 0.78], [x * 0.97, 1.6, 0.76], [x * 0.94, 2.6, 0.9], [x * 0.9, 3.45, 1.08]], 0.085, 18, 8), w, WOOD, 0, 0, 0, { g: 1 }); k.add(ball(10), w, WOOD, x * 0.9, 3.5, 1.09, { s: 0.11 }); rod(k, [x, 0.55, -0.72], [x, 0.55, 0.8], 0.05, d, WOOD); }
  rod(k, [-0.72, 0.8, -0.72], [0.72, 0.8, -0.72], 0.05, d, WOOD); rod(k, [-0.72, 0.7, 0.8], [0.72, 0.7, 0.8], 0.05, d, WOOD); k.add(box(1.8, 0.16, 1.75, 0.07), w, WOOD, 0, 1.55, 0); for (const [y, z] of [[2.15, 0.83], [2.7, 0.92], [3.2, 1.02]]) k.add(sheet('slat', 10, 2, (u, q) => [(u - 0.5) * 1.36, (q - 0.5) * 0.3 + 0.05 * Math.sin(u * Math.PI), 0.09 * Math.sin(u * Math.PI)]), w, WOOD, 0, y, z, { g: 0 }), k.add(box(1.36, 0.05, 0.06, 0.02), d, WOOD, 0, y - 0.16, z);
  for (const s of [-1, 1]) k.add(tube([[s * 0.68, 1.75, 0.76], [s * 0.75, 1.6, 0.84], [s * 0.6, 1.4, 0.95]], 0.022, 8, 5), v ? 0x74846b : 0x9a5768, CLOTH); return k.geo(0.3, 0.8); });
// the desk, 4.6 wide, its top at 2.62: a pedestal of three drawers, turned legs, a low rack along the back; and what lies on it
export const deskGeo = () => once('desk', () => { const k = new Kit(73), w = 0xb07c52, d = 0x94633f, f = 0xf1e6d6; k.add(box(4.8, 0.14, 2.3, 0.05), w, WOOD, 0, 2.55, 0); k.add(box(4.6, 0.12, 2.12, 0.03), d, WOOD, 0, 2.43, 0); k.add(box(2.7, 0.3, 0.09, 0.02), w, WOOD, -0.72, 2.24, 0.96); k.add(box(1.1, 0.2, 0.05, 0.02), f, PAINT, -0.72, 2.25, 1.01); pull(k, -0.72, 2.27, 1.03);
  for (const z of [-0.88, 0.88]) k.add(turned(2.4, 0.15), w, WOOD, -2.05, 0, z); k.add(box(1.5, 2.1, 2.02, 0.04), w, WOOD, 1.45, 1.35, 0, { g: 1 }); k.add(box(1.6, 0.2, 2.1, 0.04), d, WOOD, 1.45, 0.24, 0); for (const x of [0.85, 2.05]) for (const z of [-0.85, 0.85]) k.add(lathe([[0, 0], [0.08, 0], [0.12, 0.06], [0.09, 0.14], [0, 0.15]], 10), d, WOOD, x, 0, z);
  for (let i = 0; i < 3; i++) { const y = 0.72 + i * 0.63; k.add(box(1.32, 0.54, 0.08, 0.02), f, PAINT, 1.45, y, 1.02); k.add(box(1.12, 0.36, 0.06, 0.03), 0xfbf4ea, PAINT, 1.45, y, 1.05); pull(k, 1.45, y + 0.03, 1.09); }
  k.add(box(4.5, 0.08, 0.5, 0.02), w, WOOD, 0, 3.35, -0.84); for (const x of [-2.2, -0.7, 0.8, 2.2]) k.add(box(0.08, 0.72, 0.5, 0.02), w, WOOD, x, 2.98, -0.84, { g: 1 }); k.add(box(4.5, 0.7, 0.05, 0.02), d, WOOD, 0, 2.98, -1.08);
  const B = [0x8c4a52, 0xe3cfb0, 0x5f7688, 0xb8894c, 0x7d8f72, 0xc98f9b]; let x = -2.08; for (let i = 0; i < 9; i++) { const t = 0.1 + k.r() * 0.05, h = 0.46 + k.r() * 0.14; k.add(box(t, h, 0.36, 0.015), B[i % 6], CLOTH, x + t / 2, 2.62 + h / 2, -0.82, { g: 1, v: 0.1 }); x += t + 0.012; }
  for (let i = 0; i < 4; i++) k.add(box(1.1, 0.03, 0.42, 0.01), [0xfbf3e2, 0xf0dcd2, 0xe3ead8, 0xfbf3e2][i], PAPER, 1.5 + (k.r() - 0.5) * 0.05, 2.65 + i * 0.05, -0.82, { ry: (k.r() - 0.5) * 0.05 });
  // on the rack: a photograph, a cactus, an old camera
  k.at(-1.5, 3.39, -0.84, { ry: 0.2 }, () => ornament(k, 2, 0.6)); k.at(1.55, 3.39, -0.84, { s: 0.9 }, () => { k.add(lathe([[0, 0], [0.17, 0], [0.22, 0.3], [0.24, 0.3], [0.24, 0.36], [0, 0.34]], 16), 0xe7a98e, PAINT); k.add(sheet('cact', 40, 10, (u, q) => { const a = u * TAU, R = 0.17 * Math.sin(Math.min(1, 0.25 + q * 0.75) * Math.PI) * (1 + 0.13 * Math.cos(a * 9)) + 0.001; return [Math.cos(a) * R, 0.33 + q * 0.42, -Math.sin(a) * R]; }, true), 0x6f9a66, LEAF); k.add(ball(8), 0xf09aa8, PAINT, 0, 0.76, 0, { s: 0.06 }); });
  k.at(0.05, 3.39, -0.84, { ry: -0.25 }, () => { k.add(box(0.6, 0.36, 0.26, 0.04), 0x4a3f44, PAINT, 0, 0.18, 0); k.add(box(0.6, 0.09, 0.27, 0.03), 0xd8cfc4, METAL, 0, 0.36, 0); k.add(lathe([[0, 0], [0.13, 0], [0.13, 0.14], [0.1, 0.16], [0.09, 0.12], [0, 0.11]], 18), 0xc9c2ba, METAL, 0, 0.17, 0.13, { rx: Math.PI / 2 }); k.add(ball(8), 0xc9566c, PAINT, 0.2, 0.42, 0, { s: 0.035 }); });
  // the laptop's base and keys, a mug of pencils, her sketches, an eraser and a ruler
  k.at(-0.6, 2.62, 0.2, { ry: 0.15 }, () => { k.add(box(1.5, 0.07, 1.05, 0.03), 0xdedad6, METAL, 0, 0.035, 0); k.add(box(1.3, 0.01, 0.5, 0.004), 0x8d8a92, PAINT, 0, 0.071, -0.14); const key = once('key', () => new THREE.BoxGeometry(0.082, 0.02, 0.078)); for (let a = 0; a < 5; a++) for (let b = 0; b < 13; b++) if (a < 4 || b < 3 || b > 8) k.add(key, 0x3c3a42, PAINT, -0.6 + b * 0.1, 0.08, -0.34 + a * 0.098); k.add(box(0.46, 0.02, 0.05, 0.005), 0x3c3a42, PAINT, 0.0, 0.08, 0.052); k.add(box(0.5, 0.006, 0.28, 0.002), 0xc6c2be, METAL, 0, 0.073, 0.33); });
  k.at(0.62, 2.62, -0.28, {}, () => { k.add(lathe([[0, 0], [0.16, 0], [0.17, 0.03], [0.17, 0.38], [0.15, 0.38], [0.15, 0.05], [0, 0.05]], 20), 0xe7a9a8, GLAZE); k.add(tube([[0.16, 0.3, 0], [0.28, 0.28, 0], [0.27, 0.12, 0], [0.16, 0.1, 0]], 0.022, 12, 6), 0xe7a9a8, GLAZE); const Pn = [0xe0b04a, 0xc9566c, 0x5f8fb0, 0x7fa860, 0xd98a4a, 0x7a6aa8]; for (let i = 0; i < 6; i++) { const a = i * 1.05, x0 = Math.cos(a) * 0.06, z0 = Math.sin(a) * 0.06, x1 = Math.cos(a) * 0.17, z1 = Math.sin(a) * 0.17, h = 0.62 + 0.1 * k.r(); rod(k, [x0, 0.06, z0], [x1, h, z1], 0.021, Pn[i], PAINT); k.add(lathe([[0, 0.07], [0.02, 0]], 6), 0xf0d9b4, PAINT, x1, h, z1); } });
  for (const [a, b, q, c] of [[0.55, 0.55, 0.4, 0xfffaf0], [0.75, 0.62, -0.15, 0xfdf4ea], [-1.75, 0.45, 0.2, 0xfffaf0]]) { k.at(a, 2.625 + 0.004 * q, b, { ry: q }, () => { k.add(box(0.62, 0.008, 0.82, 0.002), c, PAINT, 0, 0.004, 0); for (let i = 0; i < 5; i++) k.add(tube([[-0.2 + 0.05 * i, 0.012, -0.25 + 0.1 * i], [-0.05 + 0.05 * i, 0.012, -0.32 + 0.12 * i], [0.12, 0.012, -0.2 + 0.1 * i]], 0.006, 8, 3), i % 2 ? 0xc98f9b : 0x7f90a6, PAINT); }); }
  rod(k, [0.2, 2.66, 0.95], [0.9, 2.66, 0.82], 0.022, 0xe0b04a, PAINT); k.add(box(0.2, 0.08, 0.11, 0.02), 0xf2b7bd, PAINT, 1.1, 2.66, 0.9, { ry: 0.5 });
  kitBook(k, 0.95, 0.13, 0.7, 0x5f7688, 1.62, 2.62, 0.35, { ry: 0.2 }); kitBook(k, 0.85, 0.11, 0.64, 0xc98f9b, 1.66, 2.75, 0.35, { ry: -0.15 });
  return k.geo(0.3, 0.9); });
// its lamp on two jointed arms with springs (the shade is the maker's own, at the end)
export const armLampGeo = () => once('armlamp', () => { const k = new Kit(74), c = 0x8fa58d; k.add(lathe([[0, 0], [0.32, 0], [0.33, 0.05], [0.26, 0.1], [0.08, 0.13], [0.06, 0.2], [0, 0.2]], 22), c, PAINT); const A = [0, 0.18, 0], B = [-0.42, 1.3, 0], C = [-0.95, 1.72, 0]; for (const z of [-0.05, 0.05]) { rod(k, [A[0], A[1], z], [B[0], B[1], z], 0.024, c, PAINT); rod(k, [B[0], B[1], z], [C[0], C[1], z], 0.024, c, PAINT); }
  for (const p of [A, B, C]) k.add(lathe([[0, -0.09], [0.075, -0.09], [0.075, 0.09], [0, 0.09]], 14), 0xcfa050, METAL, p[0], p[1], 0, { rx: Math.PI / 2 }); k.add(tube(Array.from({ length: 40 }, (_, i) => [-0.02 - 0.18 * i / 39 + 0.04 * Math.cos(i * 1.3), 0.25 + 0.48 * i / 39, 0.04 * Math.sin(i * 1.3)]), 0.009, 120, 4), 0xcfa050, METAL); return k.geo(0); });
let SCREEN = null;
export function screenTex() {      // the drawing on her screen: a house on a hill, a wide sky
  if (SCREEN) return SCREEN; const c = document.createElement('canvas'); c.width = 256; c.height = 152; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 152); q.addColorStop(0, '#5a86c8'); q.addColorStop(0.6, '#f6c9b0'); q.addColorStop(1, '#fbe3c0'); g.fillStyle = q; g.fillRect(0, 0, 256, 152);
  g.fillStyle = '#fff6ea'; for (const [x, y, s] of [[60, 40, 1], [170, 30, 1.3], [120, 58, 0.7]]) for (const [a, b, R] of [[0, 0, 11], [13, 3, 9], [-13, 4, 8], [4, -6, 9]]) { g.beginPath(); g.arc(x + a * s, y + b * s, R * s, 0, 7); g.fill(); } g.fillStyle = '#7fa46a'; g.beginPath(); g.moveTo(0, 122); g.quadraticCurveTo(80, 84, 160, 112); g.quadraticCurveTo(210, 126, 256, 108); g.lineTo(256, 152); g.lineTo(0, 152); g.fill(); g.fillStyle = '#f5ead8'; g.fillRect(96, 82, 30, 20); g.fillStyle = '#c2606c'; g.beginPath(); g.moveTo(91, 83); g.lineTo(111, 68); g.lineTo(131, 83); g.fill();
  g.fillStyle = 'rgba(40,44,60,.85)'; g.fillRect(0, 0, 256, 11); g.fillRect(0, 11, 18, 141); g.fillStyle = '#ff9fc2'; for (let i = 0; i < 7; i++) g.fillRect(5, 18 + i * 14, 8, 8); SCREEN = new THREE.CanvasTexture(c); SCREEN.colorSpace = THREE.SRGBColorSpace; return SCREEN;
}

// ---------------------------------------------------------------- toys
const TOY = [0xd9707f, 0xf2dcae, 0x7f9fc0, 0xe6ac4f, 0x9bb588, 0xf0b9b6];
const wedge = (w, h, d) => once(`wdg${w},${h},${d}`, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }).translate(0, 0.03, -d / 2 + 0.03); });
const archG = (w, h, d, r) => once(`arch${w},${h},${d},${r}`, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -d / 2 + 0.03); });
// a castle of wooden bricks, a little train going round it, a ring stacker, a top (3.6 x 3.6)
export const toysGeo = () => once('toys', () => { const k = new Kit(82), T = (i) => TOY[i % 6]; const cube = (x, y, z, w, h, d, c, ry = 0) => k.add(box(w, h, d, 0.05), T(c), WOOD, x, y + h / 2, z, { ry, v: 0.05 }), cyl = (x, y, z, R, h, c) => k.add(lathe([[0, 0], [R - 0.03, 0], [R, 0.03], [R, h - 0.03], [R - 0.03, h], [0, h]], 20), T(c), WOOD, x, y, z), cone = (x, y, z, R, h, c) => k.add(lathe([[0, 0], [R, 0], [R, 0.05], [0.04, h], [0, h]], 20), T(c), WOOD, x, y, z);
  k.at(-0.55, 0, -0.65, { ry: 0.35 }, () => { cube(0, 0, 0, 2.2, 0.42, 1.0, 1); for (const s of [-1, 1]) { cyl(s * 0.82, 0.42, 0, 0.36, 1.0, s > 0 ? 2 : 0); cyl(s * 0.82, 1.42, 0, 0.42, 0.14, 1); cone(s * 0.82, 1.56, 0, 0.42, 0.72, s > 0 ? 0 : 3); } k.add(archG(1.0, 0.7, 0.7, 0.3), T(3), WOOD, 0, 0.42, 0, { v: 0.05 }); cube(0, 1.12, 0, 1.0, 0.24, 0.7, 4); cube(-0.26, 1.36, 0, 0.4, 0.4, 0.4, 5, 0.1); k.add(wedge(0.5, 0.34, 0.42), T(0), WOOD, -0.26, 1.76, 0, { ry: 0.1 }); cube(0.28, 1.36, 0.05, 0.34, 0.34, 0.34, 2, 0.4); });
  // the train
  const car = (x, z, ry, c, loco) => k.at(x, 0, z, { ry }, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) k.add(lathe([[0, -0.05], [0.13, -0.05], [0.15, 0], [0.13, 0.05], [0, 0.05]], 14), 0x7a4e34, WOOD, s * 0.24, 0.15, q * 0.25, { rx: Math.PI / 2 }); k.add(box(0.8, 0.12, 0.42, 0.04), 0xc99a66, WOOD, 0, 0.24, 0);
    if (loco) { k.add(lathe([[0, 0], [0.17, 0], [0.19, 0.03], [0.19, 0.46], [0, 0.48]], 16), T(c), WOOD, 0.36, 0.5, 0, { rz: Math.PI / 2 }); k.add(box(0.32, 0.5, 0.42, 0.04), T(c + 1), WOOD, -0.2, 0.54, 0); k.add(box(0.42, 0.07, 0.5, 0.03), T(c), WOOD, -0.2, 0.82, 0); k.add(lathe([[0, 0], [0.05, 0], [0.05, 0.14], [0.09, 0.2], [0, 0.2]], 12), T(3), WOOD, 0.24, 0.67, 0); } else { k.add(box(0.72, 0.26, 0.38, 0.04), T(c), WOOD, 0, 0.42, 0); for (let i = 0; i < 3; i++) k.add(ball(10), T(i + c + 1), WOOD, -0.2 + i * 0.2, 0.6, 0, { s: 0.11 }); } });
  car(0.05, 1.25, 0.1, 0, true); car(-0.85, 1.2, -0.18, 2, false); car(-1.62, 0.92, -0.62, 4, false);
  k.at(1.15, 0, -1.0, {}, () => { k.add(lathe([[0, 0], [0.38, 0], [0.4, 0.05], [0.36, 0.1], [0, 0.1]], 22), 0xc99a66, WOOD); rod(k, [0, 0.1, 0], [0, 0.95, 0], 0.05, 0xc99a66, WOOD); for (let i = 0; i < 5; i++) k.add(once(`tr${i}`, () => new THREE.TorusGeometry(0.27 - i * 0.03, 0.085, 10, 22).rotateX(Math.PI / 2)), T([0, 3, 1, 4, 2][i]), WOOD, 0, 0.19 + i * 0.155, 0); k.add(ball(12), T(0), WOOD, 0, 1.0, 0, { s: 0.11 }); });
  k.at(1.35, 0.02, 0.05, { rz: -0.42 }, () => { k.add(lathe([[0, 0], [0.03, 0.04], [0.1, 0.12], [0.3, 0.26], [0.32, 0.32], [0.22, 0.4], [0.05, 0.44], [0.035, 0.7], [0.06, 0.74], [0, 0.78]], 22), T(2), WOOD, 0, 0, 0, { tint: (x, y) => y > 0.24 && y < 0.34 ? 1.35 : 1 }); });
  cube(1.55, 0, 0.55, 0.5, 0.5, 0.5, 5, 0.5); return k.geo(0.3, 0.6); });

// ---------------------------------------------------------------- the small things of the heaps (drawn as instances)
// a book lying flat, 1.3 x 0.26 x 1.0, its spine at -z. cover: two boards, a rounded back with raised bands (instance colour);
// inside: the pages, the fore-edge hollowed, a ribbon, and gilt: a panel on the back, a frame on the front board
// (about 230 are drawn at once, twice with their shadows: whatever the eye cannot tell from a flat patch is one)
const patch = (w, d, face) => once(`pt${w},${d},${face}`, () => { const g = new THREE.PlaneGeometry(w, d); return face === 'y' ? g.rotateX(-Math.PI / 2) : g.rotateY(face * Math.PI / 2); });
const brick = (w, h, d) => once(`bk${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
export const bookCover = () => once('bcover', () => { const k = new Kit(1), U = [0, 2, 3, 4, 5, 6, 7, 9, 10, 11, 13]; k.add(box(1.3, 0.034, 0.97, 0.012), 0xffffff, CLOTH, 0, 0.113, 0.015, { v: 0 }); k.add(brick(1.3, 0.034, 0.97), 0xffffff, CLOTH, 0, -0.113, 0.015, { v: 0 });
  k.add(sheet('bback', 10, 5, (u, v) => { const a = (v - 0.5) * Math.PI, i = U[Math.round(u * 10)], x = (i / 13 - 0.5) * 1.3, b = i === 3 || i === 6 || i === 10 ? 0.014 : 0; return [x, Math.sin(a) * (0.128 + b), -0.44 - Math.cos(a) * (0.085 + b)]; }), 0xffffff, CLOTH, 0, 0, 0, { g: 0, v: 0, tint: (x) => Math.abs(x) > 0.6 ? 0.8 : 0.92 }); const g = k.geo(0); g.deleteAttribute('aG'); return g; });
export const bookPages = () => once('bpages', () => { const k = new Kit(2); k.add(sheet('fore', 1, 6, (u, v) => [(u - 0.5) * 1.23, (v - 0.5) * 0.19, 0.46 - 0.03 * Math.sin(v * Math.PI)]), 0xf6ecd8, PAPER); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(patch(0.88, 0.03, s), i % 2 ? 0xe6d8bf : 0xfaf2e2, PAPER, s * 0.617, -0.07 + i * 0.047, 0, { v: 0 }); k.add(brick(1.22, 0.186, 0.88), 0xf6ecd8, PAPER, 0, 0, 0, { v: 0 });
  const G = 0xe6bd6a, y = 0.1332; for (const s of [-1, 1]) { k.add(patch(1.1, 0.014, 'y'), G, METAL, 0, y, 0.03 + s * 0.36, { v: 0 }); k.add(patch(0.014, 0.734, 'y'), G, METAL, s * 0.55, y, 0.03, { v: 0 }); } k.add(once('medal', () => new THREE.CircleGeometry(0.1, 6).rotateX(-Math.PI / 2)), G, METAL, 0, y, 0.03, { v: 0 });
  k.add(sheet('gilt', 1, 5, (u, v) => { const a = (v - 0.5) * 2.0; return [0.13 + u * 0.24, Math.sin(a) * 0.131, -0.443 - Math.cos(a) * 0.09]; }), G, METAL, 0, 0, 0, { v: 0 }); k.add(patch(0.03, 0.18, 'y'), 0xc9566c, CLOTH, 0.3, -0.058, 0.53, { v: 0 }); const g = k.geo(0); g.deleteAttribute('aG'); return g; });
// the piping round a square cushion (the shape is zone_glass.js softCushion's) and its button
export const pipingGeo = (w, h, d) => once(`pip${w},${h},${d}`, () => { const k = new Kit(3), e = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.3), pts = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU, X = e(Math.cos(a)), Z = e(Math.sin(a)); return [X * w / 2 * (1 - 0.05 * (1 - Z * Z)), 0, Z * d / 2 * (1 - 0.05 * (1 - X * X))]; }); k.add(tube(pts, 0.032, 56, 5, true), 0xffffff, CLOTH); k.add(ball(8), 0xffffff, CLOTH, 0, h * 0.485, 0, { sx: 0.075, sy: 0.035, sz: 0.075 }); const g = k.geo(0); g.deleteAttribute('aG'); return g; });
// a folded blanket, 1.3 x 0.17 x 0.95: three layers, two woven stripes across one end
export const blanketGeo = () => once('blank', () => { const k = new Kit(4); for (let i = 0; i < 3; i++) k.add(box(1.3 - 0.02 * i, 0.06, 0.95 - 0.02 * (i % 2), 0.028), 0xffffff, CLOTH, (i - 1) * 0.008, -0.057 + i * 0.057, 0, { v: 0.1 }); for (const [x, w, s] of [[0.36, 0.11, 0.66], [0.5, 0.04, 0.66]]) k.add(sheet(`strp${x}`, 1, 8, (u, v) => { const a = (v - 0.5) * 1.9, z = clamp(a, -0.475, 0.475), o = Math.abs(a) - 0.475; return [x + (u - 0.5) * w, o > 0 ? 0.075 - Math.min(o, 0.15) : 0.0885, o > 0 ? Math.sign(a) * 0.482 : z]; }), 0xffffff, CLOTH, 0, 0, 0, { tint: () => s, v: 0 }); const g = k.geo(0); g.deleteAttribute('aG'); return g; });
// a storage box, 1.36 x 0.84 x 1.06 (body), its lid with a lip, a brass frame for the label, a hand hole at each end
export const boxBody = () => once('xbody', () => { const k = new Kit(5); k.add(box(1.36, 0.84, 1.06, 0.035), 0xffffff, PAINT, 0, -0.08, 0, { v: 0 }); for (const s of [-1, 1]) { k.add(box(0.014, 0.12, 0.36, 0.006), 0xffffff, PAINT, s * 0.68, 0.06, 0, { v: 0, tint: () => 0.35 }); } for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-0.42, 0.24]) { k.add(box(0.13, 0.13, 0.02, 0.008), 0xffffff, PAINT, x * 0.62, y, z * 0.53, { v: 0, tint: () => 0.72 }); } const g = k.geo(0); g.deleteAttribute('aG'); return g; });
export const boxLid = () => once('xlid', () => { const k = new Kit(5); k.add(box(1.46, 0.17, 1.16, 0.035), 0xffffff, PAINT, 0, 0.415, 0, { v: 0 }); k.add(box(1.32, 0.02, 1.02, 0.008), 0xffffff, PAINT, 0, 0.503, 0, { v: 0, tint: () => 0.93 }); k.add(tube([[-0.73, 0.38, 0], [-0.6, 0.51, 0], [0, 0.518, 0], [0.6, 0.51, 0], [0.73, 0.38, 0]], 0.02, 14, 5), 0xffffff, CLOTH, 0, 0, 0.0, { tint: () => 0.68, v: 0 }); const g = k.geo(0); g.deleteAttribute('aG'); return g; });
export const boxLabel = () => once('xlabel', () => { const k = new Kit(5); for (const s of [-1, 1]) { k.add(box(0.5, 0.26, 0.016, 0.004), 0xfbf6ec, PAINT, 0, -0.06, s * 0.536, { v: 0 }); for (const q of [-1, 1]) { k.add(box(0.56, 0.03, 0.03, 0.008), 0xd9ac58, METAL, 0, -0.06 + q * 0.14, s * 0.54, { v: 0 }); k.add(box(0.03, 0.31, 0.03, 0.008), 0xd9ac58, METAL, q * 0.265, -0.06, s * 0.54, { v: 0 }); } for (let i = 0; i < 2; i++) k.add(box(0.3 - i * 0.1, 0.022, 0.004, 0.001), 0x8a7a76, PAINT, -0.02 - i * 0.03, -0.02 - i * 0.07, s * 0.546, { v: 0 }); } const g = k.geo(0); g.deleteAttribute('aG'); return g; });
