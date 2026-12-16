// The first 40 seconds (bars 1-16): her room in the morning, then at bar 9 night falls and the room
// starts coming apart into pixels. Everything here is built in code from a few small, rounded pieces.
//
// Jerry's rules this file follows (AGENTS.md section 4):
// - the road is invisible: furniture and books frame it, and a missed turn runs into something;
// - every tap gets an answer: the thing standing at that corner reacts, and the floor rings;
// - close camera, few models, film colours (warm honey wood, dusty rose, cream, dark olive wood).
import * as THREE from 'three';
import { tween, ease, clamp, lerp } from '../engine/tween.js';
import { MPB, LINE_W, distToPath, beatNear } from './path.js';

export const DROP = 32;          // bar 9 (the drop): night
export const CANYON = 64;        // bar 17: the red rock canyon (film: cliffs, blue sky, the big tree and its light pillar)
export const SNOW = 96, CAVE = 104, AURORA = 120;   // bar 25 golden tree in the snow, bar 27 the icicle cave, bar 31 the aurora
const FLOOR_R = 17;              // the floor reaches this far from the route (fills the picture, like a real room)
const CELL = 1.6;                // floor is cut on this grid, so its edge reads as pixels
const GAP = 0.55;                // clear space between the side of the line and any object
const HALF = LINE_W / 2;

// ---------------------------------------------------------------- colours (from the film frames)
export const COL = {
  wood: 0xb88d66, woodDark: 0x4f4034, woodMid: 0x7a5c44, cream: 0xf0e4d0, white: 0xf3eee8,
  rose: 0x9a6174, roseLight: 0xc78f9b, blush: 0xe6c0c2, brass: 0xc9a160, sage: 0x99a48c,
  slate: 0x7f90a6, ochre: 0xc79a52, bearFur: 0xb29576, bearShirt: 0x8a9db2, ink: 0x2c2630,
  pixel: 0xbff6ff, amber: 0xffb257, line: 0xff9fc2,
};
const BOOKS = [COL.rose, COL.cream, COL.sage, COL.slate, COL.ochre, COL.roseLight, 0x8c6a58];

// ---------------------------------------------------------------- small helpers
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const GEO = new Map();
// rounded box: flat faces, edges rounded with radius r (soft, toy-like; the whole look depends on it)
export function rbox(w, h, d, r = 0.12) {
  r = Math.max(0.01, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
  const key = `b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`;
  if (GEO.has(key)) return GEO.get(key);
  const g = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  const map = (t, half) => { const a = Math.abs(t); if (a <= 0.125 + 1e-6) return t / 0.125 * (half - r); return Math.sign(t) * (half - r + r * (a - 0.125) / 0.375); };
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), w / 2), map(p.getY(i), h / 2), map(p.getZ(i), d / 2));
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    nn.copy(v).sub(c);
    if (nn.lengthSq() < 1e-10) nn.set(n.getX(i), n.getY(i), n.getZ(i));
    nn.normalize();
    v.copy(c).addScaledVector(nn, r);
    p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  g.computeBoundingSphere();
  GEO.set(key, g); return g;
}
// lighter rounded box (one step of rounding): for the hundreds of small pieces in the heaps
export function rboxLite(w, h, d, r = 0.08) {
  r = Math.max(0.01, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
  const key = `l${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`;
  if (GEO.has(key)) return GEO.get(key);
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  const map = (t, half) => { const a = Math.abs(t); if (a <= 0.25 + 1e-6) return t / 0.25 * (half - r); return Math.sign(t) * (half - r + r * (a - 0.25) / 0.25); };
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), w / 2), map(p.getY(i), h / 2), map(p.getZ(i), d / 2));
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    nn.copy(v).sub(c); if (nn.lengthSq() < 1e-10) nn.set(n.getX(i), n.getY(i), n.getZ(i)); nn.normalize();
    v.copy(c).addScaledVector(nn, r); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  g.computeBoundingSphere(); GEO.set(key, g); return g;
}
// ---- finer small things: pillows, real books, lidded boxes, lettered blocks, a striped ball
function mergeGeos(list) {        // [geometry, x, y, z] -> one non-indexed geometry (position + normal + uv)
  const pos = [], nor = [], uv = [];
  for (const [g0, x = 0, y = 0, z = 0] of list) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()).translate(x, y, z);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    if (g.attributes.uv) uv.push(...g.attributes.uv.array); else for (let i = 0; i < g.attributes.position.count; i++) uv.push(0, 0);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.computeBoundingSphere(); return out;
}
// a cushion: square-ish in plan, full in the middle, pinched at the corners and edges
export function pillowGeo(w, h, d, pinch = 0.45, e2 = 0.22) {
  const key = `p${w},${h},${d},${pinch},${e2}`; if (GEO.has(key)) return GEO.get(key);
  const g = new THREE.SphereGeometry(1, 28, 14), p = g.attributes.position, sgn = (v, m) => Math.sign(v) * Math.pow(Math.abs(v), m);
  for (let i = 0; i < p.count; i++) {
    const y = clamp(p.getY(i), -1, 1), phi = Math.asin(y), th = Math.atan2(p.getZ(i), p.getX(i)), cp = Math.cos(phi);
    const X = cp * sgn(Math.cos(th), e2), Z = cp * sgn(Math.sin(th), e2), Y = sgn(Math.sin(phi), 0.75);
    const f = (1 - pinch * X * X) * (1 - pinch * Z * Z);
    p.setXYZ(i, X * w / 2, Y * h / 2 * f, Z * d / 2);
  }
  g.computeVertexNormals(); g.computeBoundingSphere(); GEO.set(key, g); return g;
}
// a book lying flat, 1.3 x 0.26 x 1.0: cover = two boards + a rounded spine; pages = the cream block + a gilt band
function bookGeos() {
  if (GEO.has('bookCover')) return { cover: GEO.get('bookCover'), pages: GEO.get('bookPages') };
  const board = new THREE.BoxGeometry(1.3, 0.035, 1.0);
  const cover = mergeGeos([[board, 0, 0.1125, 0], [board, 0, -0.1125, 0], [rboxLite(1.3, 0.26, 0.08, 0.035), 0, 0, -0.47]]);
  const pages = mergeGeos([[rboxLite(1.24, 0.19, 0.92, 0.02), 0, 0, 0.03], [new THREE.BoxGeometry(1.32, 0.012, 0.1), 0, 0.132, -0.33]]);
  GEO.set('bookCover', cover); GEO.set('bookPages', pages); return { cover, pages };
}
function boxGeos() {
  if (GEO.has('boxBody')) return { body: GEO.get('boxBody'), lid: GEO.get('boxLid'), label: GEO.get('boxLabel') };
  const body = rboxLite(1.36, 0.84, 1.06, 0.06).clone().translate(0, -0.08, 0);
  const lid = rboxLite(1.46, 0.18, 1.16, 0.05).clone().translate(0, 0.41, 0);
  const label = mergeGeos([[new THREE.BoxGeometry(0.5, 0.26, 0.02), 0, -0.06, 0.54], [new THREE.BoxGeometry(0.3, 0.08, 0.02), 0, -0.06, -0.54]]);
  GEO.set('boxBody', body); GEO.set('boxLid', lid); GEO.set('boxLabel', label); return { body, lid, label };
}
let LETTERS = null;
function letterTex(i) {
  LETTERS = LETTERS || ['A', 'B', 'C', '★'].map(ch => canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 7; g.beginPath(); g.roundRect(10, 10, 108, 108, 16); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 78px "Arial Rounded MT Bold","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70);
  }));
  return LETTERS[i % LETTERS.length];
}
function blockDecalGeo() {         // a letter panel on the top and the four sides of a 0.75 block
  if (GEO.has('decal')) return GEO.get('decal');
  const pl = new THREE.PlaneGeometry(0.6, 0.6), parts = [];
  const top = pl.clone().rotateX(-Math.PI / 2); parts.push([top, 0, 0.377, 0]);
  for (let k = 0; k < 4; k++) { const f = pl.clone().rotateY(k * Math.PI / 2); const a = k * Math.PI / 2; parts.push([f, Math.sin(a) * 0.377, 0, Math.cos(a) * 0.377]); }
  const g = mergeGeos(parts); GEO.set('decal', g); return g;
}
function ballGeo() {                // six wedges, crisp edges, white caps
  if (GEO.has('ballS')) return GEO.get('ballS');
  const g = new THREE.SphereGeometry(0.55, 24, 16).toNonIndexed(), p = g.attributes.position, cols = [];
  const W = [COL.rose, COL.cream, COL.sage, COL.cream, COL.ochre, COL.cream].map(c => new THREE.Color(c)), white = new THREE.Color(0xf7f3ee);
  for (let i = 0; i < p.count; i += 3) {
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(i + k); cy += p.getY(i + k); cz += p.getZ(i + k); }
    const c = Math.abs(cy / 3) > 0.47 ? white : W[Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 6) % 6];
    for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); GEO.set('ballS', g); return g;
}

function geo(key, make) { if (!GEO.has(key)) GEO.set(key, make()); return GEO.get(key); }
const sphere = (seg = 18) => geo('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
const cyl = (rt, rb, h, seg = 20, open = false) => geo(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
const MATS = new Map();
export function mat(color, o = {}) {
  const key = JSON.stringify([color, o]);
  if (!o.unique && MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.8, metalness: o.m ?? 0,
    emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: o.op !== undefined, opacity: o.op ?? 1,
    side: o.side ?? THREE.FrontSide, depthWrite: o.dw ?? true, map: o.map ?? null });
  if (!o.unique) MATS.set(key, m);
  return m;
}
function mesh(g, m, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o;
}
const sc = (o, s) => { o.scale.setScalar(s); return o; }, rx = (o, a) => { o.rotation.x = a; return o; };
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let GLOW = null;
export function glowTex() {
  return GLOW || (GLOW = canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)');
    r.addColorStop(0.6, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  }));
}
export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5; return s;
}
let WOOD = null;
function woodTex() {
  return WOOD || (WOOD = canvasTex(1024, 1024, (g, W, H) => {
    const r = rng(11), rows = 8, rh = H / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 400;
      while (x < W) {
        const L = 260 + r() * 420, v = 0.96 + r() * 0.07;
        g.fillStyle = `rgb(${Math.round(192 * v)},${Math.round(158 * v)},${Math.round(130 * v)})`;
        g.fillRect(x, i * rh, L, rh);
        for (let k = 0; k < 7; k++) {          // grain
          g.strokeStyle = `rgba(90,55,30,${0.015 + r() * 0.02})`; g.lineWidth = 1 + r() * 2;
          const y = i * rh + 6 + r() * (rh - 12); g.beginPath(); g.moveTo(x, y);
          g.bezierCurveTo(x + L * 0.3, y + (r() - 0.5) * 8, x + L * 0.7, y + (r() - 0.5) * 8, x + L, y + (r() - 0.5) * 6); g.stroke();
        }
        g.fillStyle = 'rgba(70,40,25,.16)'; g.fillRect(x, i * rh, 2, rh);
        x += L;
      }
      g.fillStyle = 'rgba(70,40,25,.2)'; g.fillRect(0, i * rh, W, 2);
    }
  }));
}
let CHECK = null;
const checkTex = () => CHECK || (CHECK = canvasTex(128, 128, (g) => {
  g.fillStyle = '#f1dfe0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d7a3ac';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32);
}));
let KUMA = null;
const kumaTex = () => KUMA || (KUMA = canvasTex(256, 160, (g) => {
  g.fillStyle = '#e9ecea'; g.strokeStyle = '#59606e'; g.lineWidth = 8;
  g.beginPath(); g.roundRect(14, 14, 228, 132, 36); g.fill(); g.stroke();
  g.fillStyle = '#353946'; g.font = '600 92px "Hiragino Maru Gothic ProN","Yu Gothic","Microsoft YaHei",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('くま', 128, 86);
}));

// ---------------------------------------------------------------- props
// Each builder returns { g, w, d, h, react(), kind } with footprint w (local x) by d (local z),
// origin at the floor in the middle of the footprint. Front faces local +z.

function makeBooks(r) {
  const g = new THREE.Group(), n = 2 + Math.floor(r() * 3), books = [];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const w = 1.25 + r() * 0.4, d = 0.95 + r() * 0.25, h = 0.22 + r() * 0.12, b = new THREE.Group();
    const bg = bookGeos(), cv = mesh(bg.cover, mat(BOOKS[Math.floor(r() * BOOKS.length)])), pg = mesh(bg.pages, mat(COL.cream));
    for (const o of [cv, pg]) o.scale.set(w / 1.3, h / 0.26, d / 1.0);
    b.add(cv, pg);
    b.position.y = y + h / 2; b.rotation.y = (r() - 0.5) * 0.35; y += h; g.add(b); books.push(b);
  }
  let hop = 0;
  return { g, w: 1.8, d: 1.4, h: y, kind: 'books', react() {
    const b = books[books.length - 1], y0 = b.userData.y0 ?? (b.userData.y0 = b.position.y), r0 = b.rotation.y;
    hop++;
    tween(0.42, k => { b.position.y = y0 + Math.sin(Math.PI * k) * 1.1; b.rotation.y = r0 + ease.out(k) * Math.PI * 0.5; b.rotation.z = Math.sin(Math.PI * k) * 0.25; });
  } };
}

function makeLamp(r, scale = 1.0) {
  const g = new THREE.Group();
  const shadeM = mat(COL.cream, { unique: true, e: 0xffc58a, ei: 0, side: THREE.DoubleSide });
  const bulbM = mat(0xfff1d8, { unique: true, e: 0xffd9a0, ei: 0 });
  g.add(mesh(cyl(0.34, 0.42, 0.14), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 0.07, 0));
  g.add(mesh(cyl(0.05, 0.05, 1.15, 8), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 0.7, 0));
  g.add(sc(mesh(sphere(12), bulbM, 0, 1.3, 0, false), 0.17));
  g.add(mesh(cyl(0.36, 0.62, 0.7, 24, true), shadeM, 0, 1.52, 0));
  const halo = glow(0xffc98e, 4.2, 0); halo.position.y = 1.4; g.add(halo);
  g.scale.setScalar(scale);
  let on = false;
  return { g, w: 1.4 * scale, d: 1.4 * scale, h: 1.9 * scale, kind: 'lamp', react() {
    const first = !on; on = true;
    tween(first ? 0.5 : 0.35, k => {
      const a = first ? ease.out(k) : 1 + 0.6 * Math.sin(Math.PI * k);
      shadeM.emissiveIntensity = 0.22 * a; bulbM.emissiveIntensity = 2.2 * a; halo.material.opacity = 0.6 * a;
    });
  } };
}

function makeCushion(r) {
  const g = new THREE.Group(), c = r() < 0.5 ? COL.roseLight : COL.blush;
  const body = mesh(pillowGeo(1.9, 0.7, 1.9), mat(c)); body.position.y = 0.35;
  body.add(mesh(sphere(10), mat(COL.rose), 0, 0.34, 0, false)); body.children[0].scale.set(0.09, 0.05, 0.09);
  g.add(body); g.rotation.y = (r() - 0.5) * 0.4;
  return { g, w: 2.0, d: 2.0, h: 0.62, kind: 'cushion', react() {
    tween(0.45, k => { const s = 1 - 0.35 * Math.exp(-7 * k) * Math.cos(12 * k); body.scale.set(2 - s, s, 2 - s); body.position.y = 0.31 * s; });
  } };
}

function makeFlower(r) {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.42, 0.32, 0.75, 18), mat(COL.white), 0, 0.375, 0));
  g.add(mesh(cyl(0.38, 0.38, 0.05, 18), mat(0x5a4636), 0, 0.73, 0));
  const stem = mesh(cyl(0.04, 0.04, 0.9, 6), mat(COL.sage), 0, 1.15, 0, false); g.add(stem);
  for (const s2 of [-1, 1]) { const lf = mesh(sphere(10), mat(0x8fa07e), s2 * 0.2, 1.05 + (s2 > 0 ? 0.15 : 0), 0, false); lf.scale.set(0.24, 0.05, 0.1); lf.rotation.z = s2 * 0.5; g.add(lf); }
  const head = new THREE.Group(); head.position.y = 1.62; g.add(head);
  const pc = r() < 0.5 ? COL.blush : 0xf6e6e0;
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, p = mesh(sphere(10), mat(pc), Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
    p.scale.set(0.24, 0.1, 0.24); p.visible = false; head.add(p); petals.push(p);
  }
  const bud = mesh(sphere(10), mat(COL.rose), 0, 0, 0); bud.scale.setScalar(0.17); head.add(bud);
  let open = false;
  return { g, w: 1.0, d: 1.0, h: 1.8, kind: 'flower', react() {
    if (!open) { open = true; petals.forEach((p, i) => tween(0.4, k => { p.visible = true; const s = Math.max(0.001, ease.back(k)); p.scale.set(0.24 * s, 0.1 * s, 0.24 * s); }, i * 0.025)); bud.material = mat(COL.ochre); }
    else tween(0.35, k => { head.scale.setScalar(1 + 0.3 * Math.sin(Math.PI * k)); });
  } };
}

function makeChest(r) {
  const g = new THREE.Group(), W = 3.4, D = 1.9, H = 2.7;
  g.add(mesh(rbox(W, H, D, 0.1), mat(COL.woodDark), 0, H / 2 + 0.15, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.22, 0.3, 0.22, 0.05), mat(COL.woodDark), sx * (W / 2 - 0.2), 0.15, sz * (D / 2 - 0.2)));
  const drawers = [];
  for (let i = 0; i < 3; i++) {
    const dr = new THREE.Group(); dr.position.set(0, 0.62 + i * 0.8, D / 2 - 0.02);
    dr.add(mesh(rbox(W - 0.3, 0.66, 0.16, 0.05), mat(COL.woodMid)));
    for (const sx of [-0.7, 0.7]) dr.add(sc(mesh(sphere(10), mat(COL.brass, { r: 0.3, m: 0.7 }), sx, 0, 0.12, false), 0.09));
    g.add(dr); drawers.push(dr);
  }
  // something small on top
  const top = r() < 0.5 ? makeFlower(r) : makeBooks(r); top.g.position.set((r() - 0.5) * 1.2, H + 0.15, 0); top.g.scale.setScalar(0.85); g.add(top.g);
  let next = 0;
  return { g, w: W, d: D, h: H + 0.15, kind: 'chest', react() {
    const dr = drawers[next % 3], z0 = D / 2 - 0.02; next++;
    const out = dr.userData.out = !dr.userData.out;
    tween(0.3, k => { const e = ease.back(k); dr.position.z = out ? z0 + 0.55 * e : z0 + 0.55 * (1 - e); });
    top.react();
  } };
}

// a book standing on its spine edge beside the route; it falls away from the route ahead of the line
function makeDomino(r) {
  const g = new THREE.Group(), pivot = new THREE.Group(); g.add(pivot);
  const L = 1.35, T = 0.26, H = 1.9, c = BOOKS[Math.floor(r() * BOOKS.length)];
  const b = mesh(rbox(L, H, T, 0.05), mat(c), 0, H / 2, -T / 2);
  b.add(mesh(rbox(L - 0.06, H - 0.12, T * 0.7, 0.03), mat(COL.cream), 0, 0.03, -0.02));
  pivot.add(b);                 // pivot on the bottom edge at local z = 0; falls toward -z
  return { g, w: L, d: T, h: H, fallD: H, kind: 'domino', pivot, react() {
    tween(0.3, k => { b.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * k)); });
  } };
}

// a stack of glowing pixel cubes (the room breaking into pixels): rises out of the floor before the line comes
function makeTower(r, n) {
  const g = new THREE.Group(), S = 1.15, cubes = [];
  const edgesGeo = geo('edges' + S, () => new THREE.EdgesGeometry(new THREE.BoxGeometry(S, S, S)));
  const add = (i) => {
    const c = new THREE.Group();
    const m = mat(0xe8fbff, { unique: true, e: COL.pixel, ei: 0.25, op: 0.82, r: 0.35 });
    const cube = mesh(rbox(S, S, S, 0.04), m); c.add(cube);
    const e = new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); c.add(e);
    c.position.y = S / 2 + i * S; c.rotation.y = (r() - 0.5) * 0.12; g.add(c); cubes.push({ c, m }); return c;
  };
  for (let i = 0; i < n; i++) add(i);
  return { g, w: 1.3, d: 1.3, h: n * S, kind: 'tower', react() {
    const c = add(cubes.length), y = c.position.y, top = cubes[cubes.length - 1];
    tween(0.28, k => { c.position.y = y + 5 * (1 - ease.bounce(k)); });
    for (const { m } of cubes) tween(0.5, k => { m.emissiveIntensity = 0.25 + 2.2 * Math.exp(-5 * k); });
  } };
}

// a glass pendant lamp hanging from far above (cord leaves the top of the picture); never in the line's way
function makePendant(r, y = 4.4) {
  const g = new THREE.Group(), swing = new THREE.Group(); swing.position.y = y + 14; g.add(swing);
  swing.add(mesh(cyl(0.025, 0.025, 4.5, 6), mat(0x2a2422), 0, -11.75, 0, false));
  swing.add(mesh(cyl(0.12, 0.16, 0.3, 12), mat(COL.brass, { r: 0.3, m: 0.7 }), 0, -14.1, 0, false));
  const glassM = mat(0xffd9a6, { unique: true, op: 0.55, e: COL.amber, ei: 0.2, r: 0.15, side: THREE.DoubleSide, dw: false });
  const shade = mesh(geo('pshade', () => new THREE.SphereGeometry(0.75, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), glassM, 0, -14.8, 0, false);
  shade.scale.set(1, 0.8, 1);
  swing.add(shade);
  const bulbM = mat(0xfff0d0, { unique: true, e: 0xffc070, ei: 1.5 });
  swing.add(sc(mesh(sphere(12), bulbM, 0, -14.55, 0, false), 0.22));
  const halo = glow(0xffb866, 6, 0.55); halo.position.y = -14.55; swing.add(halo);
  const phase = r() * 6.28;
  return { g, w: 1.2, d: 1.2, h: 0, kind: 'pendant', hang: true, swing, react() {
    tween(0.6, k => { const a = Math.exp(-4 * k); bulbM.emissiveIntensity = 1.5 + 5 * a; halo.material.opacity = 0.55 + 0.45 * a; glassM.emissiveIntensity = 0.2 + 1.2 * a; });
    swing.userData.kick = 0.12;
  }, update(t, dt) {
    swing.userData.kick = (swing.userData.kick || 0) * Math.exp(-dt * 1.5);
    swing.rotation.z = Math.sin(t * 1.3 + phase) * (0.012 + swing.userData.kick);
    swing.rotation.x = Math.cos(t * 1.1 + phase) * 0.01;
  } };
}

// ---- hero pieces
function makeBed() {
  const g = new THREE.Group(), L = 12.5, W = 8.6;      // long side along local x, headboard at -x
  const iron = mat(0x3b3434, { r: 0.45, m: 0.5 });
  g.add(mesh(rbox(L, 0.9, W, 0.12), mat(COL.woodDark), 0, 0.75, 0));
  g.add(mesh(rbox(L - 0.3, 1.0, W - 0.3, 0.4), mat(COL.cream), 0, 1.6, 0));
  // duvet: dusty rose, thrown back toward the foot
  const duvet = mesh(rbox(L * 0.62, 0.7, W + 0.2, 0.34), mat(COL.rose), L * 0.19, 2.25, 0); g.add(duvet);
  const fold = mesh(rbox(1.3, 0.8, W + 0.1, 0.38), mat(COL.roseLight), L * 0.19 - L * 0.31 + 0.3, 2.35, 0); g.add(fold);
  // pillows (one checked, like the film)
  const pc = mesh(rbox(2.0, 0.85, 3.4, 0.4), mat(0xffffff, { map: checkTex() }), -L / 2 + 1.6, 2.4, -1.9); pc.rotation.z = 0.25; g.add(pc);
  const pw = mesh(rbox(2.0, 0.85, 3.4, 0.4), mat(COL.blush), -L / 2 + 1.7, 2.35, 1.8); pw.rotation.z = 0.2; g.add(pw);
  // iron headboard and footboard rails
  for (const [x, h] of [[-L / 2 - 0.1, 4.2], [L / 2 + 0.1, 2.9]]) {
    for (const s of [-1, 1]) g.add(mesh(cyl(0.12, 0.12, h, 10), iron, x, h / 2, s * (W / 2)));
    g.add(rx(mesh(cyl(0.09, 0.09, W, 10), iron, x, h - 0.1, 0), Math.PI / 2));
    g.add(rx(mesh(cyl(0.07, 0.07, W, 10), iron, x, h * 0.62, 0), Math.PI / 2));
    for (let i = 1; i < 7; i++) g.add(mesh(cyl(0.04, 0.04, h * 0.4, 6), iron, x, h * 0.8 - 0.1, -W / 2 + i * W / 7));
    for (const s of [-1, 1]) g.add(sc(mesh(sphere(10), mat(COL.brass, { r: 0.3, m: 0.7 }), x, h + 0.1, s * W / 2), 0.2));
  }
  return { g, w: L + 0.5, d: W + 0.4, h: 4.3, kind: 'bed', react() {
    tween(0.5, k => { const s = 1 + 0.06 * Math.exp(-6 * k) * Math.sin(14 * k); duvet.scale.y = s; fold.scale.y = s; pc.rotation.x = 0.1 * Math.exp(-5 * k) * Math.sin(12 * k); });
  } };
}

function makeBear() {
  const g = new THREE.Group(), fur = mat(COL.bearFur), shirt = mat(COL.bearShirt), dark = mat(COL.ink, { r: 0.4 });
  const body = new THREE.Group(); g.add(body);
  const torso = mesh(sphere(20), shirt, 0, 1.25, 0); torso.scale.set(1.1, 1.2, 0.95); body.add(torso);
  const label = new THREE.Mesh(geo('kumaPlane', () => new THREE.PlaneGeometry(0.95, 0.6)), new THREE.MeshStandardMaterial({ map: kumaTex(), roughness: 0.9, transparent: true }));
  label.position.set(0, 1.35, 0.93); label.rotation.x = -0.12; body.add(label);
  for (const s of [-1, 1]) {
    const leg = mesh(sphere(16), fur, s * 0.62, 0.42, 0.55); leg.scale.set(0.5, 0.42, 0.75); body.add(leg);
    const foot = mesh(sphere(14), mat(0xd8c4a8), s * 0.62, 0.42, 1.25); foot.scale.set(0.34, 0.34, 0.08); body.add(foot);
    const arm = mesh(sphere(14), fur, s * 1.05, 1.35, 0.25); arm.scale.set(0.36, 0.7, 0.4); arm.rotation.z = s * 0.45; body.add(arm);
    const sleeve = mesh(sphere(14), shirt, s * 0.92, 1.75, 0.15); sleeve.scale.set(0.42, 0.36, 0.42); body.add(sleeve);
  }
  const head = new THREE.Group(); head.position.set(0, 2.75, 0.05); body.add(head);
  const skull = mesh(sphere(22), fur); skull.scale.set(1.0, 0.9, 0.9); head.add(skull);
  for (const s of [-1, 1]) {
    const ear = mesh(sphere(14), fur, s * 0.72, 0.68, -0.05); ear.scale.set(0.34, 0.34, 0.2); head.add(ear);
    const eye = mesh(sphere(10), dark, s * 0.3, 0.12, 0.8, false); eye.scale.setScalar(0.085); head.add(eye);
  }
  const muzzle = mesh(sphere(16), mat(0xdcc8ad), 0, -0.22, 0.7); muzzle.scale.set(0.46, 0.33, 0.28); head.add(muzzle);
  const nose = mesh(sphere(10), dark, 0, -0.1, 0.97, false); nose.scale.set(0.12, 0.05, 0.05); head.add(nose);
  for (const s of [-1, 1]) { const m = mesh(rbox(0.22, 0.035, 0.04, 0.015), dark, s * 0.09, -0.3, 0.97, false); m.rotation.z = s * -0.55; head.add(m); }  // the frown
  g.scale.setScalar(1.35);
  return { g, w: 3.8, d: 3.6, h: 4.6, kind: 'bear', head, react() {
    tween(0.42, k => { body.position.y = Math.sin(Math.PI * k) * 0.45; body.rotation.z = Math.sin(Math.PI * 2 * k) * 0.08; });
  } };
}

function makeRoundTable(r) {
  const g = new THREE.Group();
  g.add(mesh(cyl(1.7, 1.7, 0.16, 36), mat(COL.white), 0, 2.0, 0));
  g.add(mesh(cyl(0.12, 0.16, 1.9, 12), mat(COL.white), 0, 1.0, 0));
  g.add(mesh(cyl(0.7, 0.8, 0.1, 24), mat(COL.white), 0, 0.05, 0));
  const tab = mesh(rbox(1.4, 0.07, 1.0, 0.06), mat(0x2b2d33, { r: 0.3 }), -0.4, 2.12, 0.1); tab.rotation.y = 0.3; g.add(tab);
  const scr = mesh(rbox(1.25, 0.02, 0.85, 0.04), mat(0x101418, { unique: true, e: 0x7fdcff, ei: 0.05, r: 0.2 }), 0, 0.045, 0, false); tab.add(scr);
  g.add(mesh(cyl(0.2, 0.17, 0.32, 14), mat(COL.cream), 0.7, 2.24, -0.4));
  return { g, w: 3.5, d: 3.5, h: 2.3, kind: 'table', react() {
    tween(0.7, k => { scr.material.emissiveIntensity = 0.05 + 1.6 * Math.exp(-4 * k); });
  } };
}

function makeToyTower(r) {   // gem 2 "第一座积木塔": wooden blocks that stack themselves on the beat
  const g = new THREE.Group(), parts = [];
  const cols = [COL.roseLight, COL.cream, COL.slate, COL.ochre, COL.sage, COL.blush, COL.cream];
  let y = 0;
  for (let i = 0; i < 7; i++) {
    const w = i % 2 ? 1.0 : 1.9, h = i % 2 ? 1.1 : 0.55;
    const p = mesh(i === 6 ? cyl(0, 0.75, 1.0, 4) : rbox(w, h, w, 0.06), mat(cols[i]), 0, y + (i === 6 ? 0.5 : h / 2), 0);
    if (i === 6) p.rotation.y = Math.PI / 4;
    y += i === 6 ? 1.0 : h; p.visible = false; g.add(p); parts.push(p);
  }
  let built = 0;
  return { g, w: 2.0, d: 2.0, h: y, kind: 'toy', parts, add() {
    if (built >= parts.length) return; const p = parts[built++], y0 = p.position.y;
    tween(0.3, k => { p.visible = true; p.position.y = y0 + 6 * (1 - ease.bounce(k)); });
  }, react() { this.add(); } };
}

function makeGem() {
  const g = new THREE.Group();
  const m = mat(0xffe6f0, { unique: true, e: 0xff8fbf, ei: 1.2, r: 0.2, op: 0.92 });
  const c = mesh(geo('oct', () => new THREE.OctahedronGeometry(0.55, 0)), m, 0, 1.35, 0); c.scale.set(1, 1.5, 1); g.add(c);
  const h = glow(0xffa6cc, 3.6, 0.7); h.position.y = 1.35; g.add(h);
  return { g, c, h, m };
}

// ---- the room's corners: a few big, finished pieces (each one a small scene of its own)
let RUGS = null;
function rugTex(k) {
  RUGS = RUGS || [
    canvasTex(256, 256, (g, W) => { g.fillStyle = '#b97f8c'; g.fillRect(0, 0, W, W); g.strokeStyle = '#f0e2d2'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, W - 28);
      g.lineWidth = 3; g.strokeRect(30, 30, W - 60, W - 60); g.fillStyle = '#e9cdbf';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(64 + i * 43, 64 + j * 43); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); } }),
    canvasTex(256, 256, (g, W) => { g.fillStyle = '#efe4d2'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a7b29a' : '#d7b9a8'; g.fillRect(0, 20 + i * 28, W, 10); } }),
    canvasTex(256, 256, (g, W) => { g.fillStyle = '#f2e6d8'; g.fillRect(0, 0, W, W);
      for (const [rr, c] of [[118, '#c98f9b'], [100, '#f2e6d8'], [84, '#c98f9b'], [60, '#e8c9c4'], [30, '#b97f8c']]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, rr, 0, 7); g.fill(); } }),
  ];
  return RUGS[k % RUGS.length];
}
function rug(w, d, k, round = false) {
  const m = mat(0xffffff, { map: rugTex(k), r: 0.95 });
  const o = round ? new THREE.Mesh(geo('rugR', () => new THREE.CylinderGeometry(0.5, 0.5, 0.06, 48)), m) : new THREE.Mesh(rbox(w, 0.06, d, 0.03), m);
  if (round) o.scale.set(w, 1, d);
  o.position.y = 0.03; o.receiveShadow = true; return o;
}
function lampHead(color = COL.cream) {   // a cone shade with a warm inside and a glow
  const g = new THREE.Group();
  const shadeM = mat(color, { unique: true, e: 0xffc58a, ei: 0.12, side: THREE.DoubleSide });
  g.add(mesh(cyl(0.3, 0.62, 0.62, 22, true), shadeM, 0, 0, 0));
  const bulb = mesh(sphere(10), mat(0xfff1d8, { e: 0xffd9a0, ei: 2.0 }), 0, -0.12, 0, false); bulb.scale.setScalar(0.14); g.add(bulb);
  const halo = glow(0xffc98e, 3.2, 0.45); halo.position.y = -0.2; g.add(halo);
  g.userData = { shadeM, halo };
  return g;
}
function flare(head) {
  const { shadeM, halo } = head.userData;
  tween(0.5, k => { const a = Math.exp(-5 * k); shadeM.emissiveIntensity = 0.12 + 0.6 * a; halo.material.opacity = 0.45 + 0.5 * a; });
}
function makeChair(cushion = COL.rose) {
  const g = new THREE.Group(), wood = mat(COL.woodMid);
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.7, 0.7]) g.add(mesh(rbox(0.18, 1.5, 0.18, 0.05), wood, sx, 0.75, sz));
  g.add(mesh(rbox(1.8, 0.2, 1.8, 0.06), wood, 0, 1.55, 0));
  g.add(mesh(rbox(1.6, 0.24, 1.6, 0.1), mat(cushion), 0, 1.75, 0));
  g.add(mesh(rbox(1.8, 1.9, 0.18, 0.06), wood, 0, 2.55, 0.81));
  for (const sx of [-0.7, 0.7]) g.add(mesh(rbox(0.18, 1.9, 0.18, 0.05), wood, sx, 2.5, 0.81));
  return g;
}
function makeDeskCorner(r) {
  const g = new THREE.Group(), wood = mat(COL.woodMid), dark = mat(COL.woodDark);
  g.add(rug(6.4, 5.4, 1));
  const desk = new THREE.Group(); desk.position.z = -1.0; g.add(desk);
  desk.add(mesh(rbox(4.6, 0.24, 2.2, 0.06), wood, 0, 2.5, 0));
  for (const sx of [-2.05, 2.05]) for (const sz of [-0.9, 0.9]) desk.add(mesh(rbox(0.2, 2.4, 0.2, 0.05), dark, sx, 1.2, sz));
  desk.add(mesh(rbox(1.4, 1.5, 2.0, 0.06), wood, 1.45, 1.6, 0));
  for (const y of [1.2, 1.9]) { desk.add(mesh(rbox(1.2, 0.55, 0.1, 0.03), mat(COL.cream), 1.45, y, 1.02, false)); desk.add(sc(mesh(sphere(8), mat(COL.brass, { r: 0.3, m: 0.7 }), 1.45, y, 1.1, false), 0.07)); }
  // laptop, open, its screen softly lit
  const lap = new THREE.Group(); lap.position.set(-0.6, 2.62, 0.15); lap.rotation.y = 0.15; desk.add(lap);
  lap.add(mesh(rbox(1.5, 0.08, 1.05, 0.03), mat(0xd9d4cf, { r: 0.4, m: 0.3 })));
  const scr = mesh(rbox(1.5, 0.95, 0.06, 0.03), mat(0xd9d4cf, { r: 0.4, m: 0.3 }), 0, 0.47, -0.5); scr.rotation.x = -0.25; lap.add(scr);
  scr.add(mesh(rbox(1.35, 0.8, 0.02, 0.01), mat(0x2a3140, { unique: true, e: 0x9fd8ff, ei: 0.25 }), 0, 0, 0.035, false));
  // desk lamp on an arm
  const arm = new THREE.Group(); arm.position.set(1.7, 2.62, -0.5); desk.add(arm);
  arm.add(mesh(cyl(0.3, 0.36, 0.12, 18), dark, 0, 0.06, 0));
  const a1 = mesh(cyl(0.05, 0.05, 1.3, 8), mat(COL.brass, { r: 0.3, m: 0.7 }), -0.2, 0.7, 0, false); a1.rotation.z = 0.35; arm.add(a1);
  const a2 = mesh(cyl(0.05, 0.05, 1.0, 8), mat(COL.brass, { r: 0.3, m: 0.7 }), -0.55, 1.4, 0, false); a2.rotation.z = -1.0; arm.add(a2);
  const head = lampHead(COL.sage); head.position.set(-0.95, 1.5, 0); head.rotation.z = 0.5; head.scale.setScalar(0.75); arm.add(head);
  const bk = makeBooks(r); bk.g.scale.setScalar(0.62); bk.g.position.set(0.95, 2.62, 0.3); desk.add(bk.g);
  desk.add(mesh(cyl(0.18, 0.16, 0.36, 14), mat(COL.roseLight), 0.4, 2.8, 0.55));
  const chair = makeChair(r() < 0.5 ? COL.rose : COL.sage); chair.position.set(-0.4, 0, 1.15); chair.rotation.y = 0.25; g.add(chair);
  return { g, w: 5.2, d: 4.8, h: 3.4, kind: 'desk', react() { flare(head); bk.react(); } };
}
function makeReadingNook(r) {
  const g = new THREE.Group(), c = r() < 0.6 ? COL.rose : COL.sage, cm = mat(c), dark = mat(COL.woodDark);
  g.add(rug(6.6, 4.6, 2, true));
  const chair = new THREE.Group(); g.add(chair);
  for (const sx of [-1.1, 1.1]) for (const sz of [-1.0, 1.0]) chair.add(mesh(rbox(0.22, 0.4, 0.22, 0.06), dark, sx, 0.2, sz));
  chair.add(mesh(rbox(2.9, 0.9, 2.6, 0.35), cm, 0, 0.8, 0));
  const seat = mesh(rbox(2.0, 0.42, 1.9, 0.2), mat(COL.blush), 0, 1.42, 0.25); chair.add(seat);
  chair.add(mesh(rbox(2.9, 2.3, 0.7, 0.33), cm, 0, 2.0, -0.95));
  for (const sx of [-1.15, 1.15]) chair.add(mesh(rbox(0.62, 1.55, 2.6, 0.28), cm, sx, 1.45, 0));
  const pil = mesh(rbox(1.0, 0.85, 0.3, 0.15), mat(0xffffff, { map: checkTex() }), 0.45, 2.0, -0.45); pil.rotation.z = 0.3; chair.add(pil);
  chair.rotation.y = 0.12;
  // tall floor lamp
  const fl = new THREE.Group(); fl.position.set(-2.4, 0, -0.9); g.add(fl);
  fl.add(mesh(cyl(0.42, 0.5, 0.12, 20), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 0.06, 0));
  fl.add(mesh(cyl(0.05, 0.05, 4.4, 8), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 2.3, 0));
  const head = lampHead(COL.cream); head.position.y = 4.6; head.scale.setScalar(1.35); fl.add(head);
  // round side table with a cup and an open book
  const st = new THREE.Group(); st.position.set(2.3, 0, -0.5); g.add(st);
  st.add(mesh(cyl(0.75, 0.75, 0.1, 28), mat(COL.white), 0, 1.7, 0));
  st.add(mesh(cyl(0.08, 0.1, 1.65, 10), mat(COL.white), 0, 0.85, 0));
  st.add(mesh(cyl(0.45, 0.5, 0.08, 20), mat(COL.white), 0, 0.04, 0));
  st.add(mesh(cyl(0.17, 0.14, 0.26, 14), mat(COL.cream), 0.25, 1.88, 0.1));
  const ob = mesh(rbox(0.9, 0.06, 0.6, 0.02), mat(COL.cream), -0.15, 1.79, -0.15); ob.rotation.y = 0.5; st.add(ob);
  return { g, w: 6.4, d: 3.8, h: 5.2, kind: 'nook', react() {
    flare(head);
    tween(0.4, k => { const sq = 1 - 0.25 * Math.exp(-7 * k) * Math.cos(12 * k); seat.scale.set(2 - sq, sq, 1); });
  } };
}
function makeBigPlant(r) {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.8, 0.62, 1.4, 22), mat(COL.cream), 0, 0.7, 0));
  g.add(mesh(cyl(0.82, 0.82, 0.22, 22), mat(COL.roseLight), 0, 1.05, 0));
  g.add(mesh(cyl(0.72, 0.72, 0.06, 22), mat(0x5a4636), 0, 1.38, 0));
  const leaves = new THREE.Group(); leaves.position.y = 1.4; g.add(leaves);
  const greens = [0x8fa07e, 0x7d8f6e, 0xa3b08f, 0x92a585];
  const n = 9 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r() * 0.4, up = 0.5 + r() * 0.7, len = 1.6 + r() * 1.4;
    const stem = new THREE.Group(); stem.rotation.y = a; leaves.add(stem);
    const tilt = new THREE.Group(); tilt.rotation.z = -(Math.PI / 2 - up); stem.add(tilt);
    tilt.add(mesh(cyl(0.035, 0.05, len, 6), mat(0x6f805e), 0, len / 2, 0, false));
    const blade = mesh(sphere(12), mat(greens[i % greens.length], { side: THREE.DoubleSide }), 0, len + 0.55, 0);
    blade.scale.set(0.5, 0.75, 0.07); blade.rotation.y = Math.PI / 2; tilt.add(blade);
  }
  g.scale.setScalar(1.15);
  return { g, w: 3.0, d: 3.0, h: 5, kind: 'plant', react() {
    tween(0.6, k => { leaves.rotation.y = Math.sin(k * Math.PI * 3) * 0.12 * (1 - k); leaves.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * k)); });
  } };
}
function makeToyPile(r) {
  const g = new THREE.Group(), cols = [COL.roseLight, COL.cream, COL.slate, COL.ochre, COL.sage, COL.blush];
  g.add(rug(4.2, 4.2, 0, false));
  const blocks = [];
  for (let i = 0; i < 7; i++) {
    const s = 0.75 + r() * 0.3, b = mesh(rbox(s, s, s, 0.08), mat(cols[i % cols.length]), (r() - 0.5) * 2.4, 0, (r() - 0.5) * 2.4);
    b.position.y = s / 2; b.rotation.y = r() * 1.5; g.add(b); blocks.push(b);
  }
  // a little tower of three
  for (let k = 0; k < 3; k++) { const b = mesh(rbox(0.85, 0.85, 0.85, 0.08), mat(cols[(k + 2) % cols.length]), -1.2, 0.43 + k * 0.85, -1.0); b.rotation.y = k * 0.3; g.add(b); }
  const ball = new THREE.Group(); ball.position.set(1.1, 0.65, 0.9); g.add(ball);
  ball.add(mesh(geo('hemiT', () => new THREE.SphereGeometry(0.65, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), mat(COL.rose)));
  ball.add(mesh(geo('hemiB', () => new THREE.SphereGeometry(0.65, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), mat(COL.cream)));
  return { g, w: 3.6, d: 3.6, h: 2.6, kind: 'toys', react() {
    tween(0.45, k => { ball.position.y = 0.65 + Math.sin(Math.PI * k) * 1.2; ball.rotation.x = k * 3; });
  } };
}

// ---- the canyon (bars 17-24): faceted red rock, sand, green trees
export function flatMat(color) {
  const key = 'flat' + color; if (MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.92 }); MATS.set(key, m); return m;
}
function jitterGeo(base, amt, seed) {       // move each corner a little (shared corners move together): hand-cut facets
  const g = base.clone(), p = g.attributes.position, r = rng(seed), m = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!m.has(k)) m.set(k, [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt]);
    const d = m.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const ROCKC = [0xa8492e, 0xbc5e3b, 0x93402a, 0xc9714a, 0xb2553a, 0xd08a5c];
const GREENS = [0x6f9a4a, 0x7fae55, 0x5d8a40, 0x93bb62, 0x88b45c];
function tuftGeo() {
  return geo('tuft', () => { const parts = []; for (let i = 0; i < 7; i++) { const c = new THREE.ConeGeometry(0.06, 0.6 + (i % 3) * 0.15, 4); c.rotateZ((i - 3) * 0.12); c.rotateY(i * 0.9); parts.push([c, Math.cos(i) * 0.12, 0.32, Math.sin(i) * 0.12]); } return mergeGeos(parts); });
}
const rockGeo = (k) => geo('rock' + k, () => jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.42, 100 + k).scale(1, 0.72, 1));
const clumpGeo = (k) => geo('clump' + k, () => jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.3, 200 + k));
let SAND = null;
function sandTex() {
  return SAND || (SAND = canvasTex(512, 512, (g, W) => {
    const r = rng(21); g.fillStyle = '#c67a52'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 80; i++) { const x = r() * W, y = r() * W, R = 20 + r() * 70, c = r() < 0.5 ? '178,96,62' : '222,154,108', gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,60,40' : '245,205,165'},${0.2 + r() * 0.3})`; const z = 1 + r() * 3; g.fillRect(r() * W, r() * W, z, z); }
    g.strokeStyle = 'rgba(150,80,50,.12)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = r() * W; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6); g.stroke(); }
  }));
}
function makeBoulder(r) {
  const g = new THREE.Group(), s = 1.1 + r() * 0.7;
  const m = mesh(rockGeo(Math.floor(r() * 3)), flatMat(ROCKC[Math.floor(r() * ROCKC.length)]), 0, s * 0.62, 0); m.scale.setScalar(s); m.rotation.y = r() * 6; g.add(m);
  const m2 = mesh(rockGeo(Math.floor(r() * 3)), flatMat(ROCKC[Math.floor(r() * ROCKC.length)]), s * 0.8, s * 0.3, s * 0.4); m2.scale.setScalar(s * 0.45); g.add(m2);
  return { g, w: 2.3 * s, d: 2.3 * s, h: 1.5 * s, kind: 'boulder', react() {
    tween(0.42, k => { m.position.y = s * 0.62 + Math.sin(Math.PI * k) * 0.7; m.rotation.z = Math.sin(Math.PI * k) * 0.12; });
  } };
}
function makeShrub(r) {
  const g = new THREE.Group(), clumps = [], n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const s = 0.6 + r() * 0.5, a = r() * 6.28, d = i ? 0.5 + r() * 0.4 : 0;
    const c = mesh(clumpGeo(i % 3), flatMat(GREENS[i % GREENS.length]), Math.cos(a) * d, s * 0.8 + (i ? 0 : 0.3), Math.sin(a) * d); c.scale.setScalar(s); g.add(c); clumps.push(c);
  }
  return { g, w: 2.2, d: 2.2, h: 1.9, kind: 'shrub', react() {
    clumps.forEach((c, i) => { const s0 = c.scale.x; tween(0.35, k => c.scale.setScalar(s0 * (1 + 0.2 * Math.sin(Math.PI * k))), i * 0.03); });
  } };
}
function makeTree(r, big = false, leaves = GREENS) {
  const g = new THREE.Group(), H = big ? 10 : 5 + r() * 2.5, R = big ? 1.1 : 0.45, bark = flatMat(0x6b4a3a);
  g.add(mesh(cyl(R * 0.7, R, H, 8), bark, 0, H / 2, 0));
  for (let i = 0; i < (big ? 4 : 2); i++) { const b = mesh(cyl(R * 0.22, R * 0.4, H * 0.45, 6), bark, 0, H * 0.78, 0); b.rotation.z = (i % 2 ? -1 : 1) * (0.6 + r() * 0.4); b.rotation.y = r() * 6; g.add(b); }
  const canopy = new THREE.Group(); canopy.position.y = H; g.add(canopy);
  const n = big ? 18 : 7, spread = big ? 6.5 : 2.4;
  const mats = leaves.map(c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85, transparent: true, opacity: 1 }));
  for (let i = 0; i < n; i++) {
    const s = (big ? 2.4 : 1.3) + r() * (big ? 1.6 : 0.8), a = r() * 6.28, d = Math.sqrt(r()) * spread;
    const c = mesh(clumpGeo(i % 3), mats[i % mats.length], Math.cos(a) * d, (r() - 0.3) * (big ? 2.4 : 1.2), Math.sin(a) * d);
    c.scale.set(s, s * 0.8, s); c.castShadow = true; canopy.add(c);
  }
  return { g, w: R * 2 + 0.6, d: R * 2 + 0.6, h: H + 3, kind: big ? 'bigtree' : 'tree', canopy, H, mats, crown: spread + (big ? 3.5 : 1.8), op: 1, react() {
    tween(0.6, k => { canopy.rotation.z = Math.sin(k * Math.PI * 2) * 0.03 * (1 - k); });
  } };
}

// ---- snow, ice and aurora (bars 25-32)
const GOLDS = [0xf2c14e, 0xe8a83e, 0xf5d27a, 0xd98f3a, 0xffe08a];
const ICE = 0xbfeeff;
let SNOWT = null;
function snowTex() {
  return SNOWT || (SNOWT = canvasTex(512, 512, (g, W) => {
    const r = rng(33); g.fillStyle = '#eef3fb'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * W, R = 25 + r() * 80, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, r() < 0.5 ? 'rgba(190,208,235,.35)' : 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; const z = 1 + r() * 2; g.fillRect(r() * W, r() * W, z, z); }
  }));
}
function iceMat(glow = 0.25, op = 0.78) { return new THREE.MeshStandardMaterial({ color: ICE, emissive: 0x3fb6d6, emissiveIntensity: glow, roughness: 0.12, metalness: 0.1, transparent: true, opacity: op, flatShading: true }); }
const crystalGeo = (k) => geo('crys' + k, () => jitterGeo(new THREE.OctahedronGeometry(1, 0), 0.18, 500 + k).scale(0.42, 1.6, 0.42));
// a pine in tiers, each tier with snow lying on it
function pineGeos() {
  if (GEO.has('pineT')) return { tiers: GEO.get('pineT'), snow: GEO.get('pineS'), trunk: GEO.get('pineK') };
  const tiers = [], snowp = [];
  for (let i = 0; i < 4; i++) {
    const R = 1.25 - i * 0.26, H = 1.3 - i * 0.12, y = 0.9 + i * 0.78;
    tiers.push([jitterGeo(new THREE.ConeGeometry(R, H, 9, 1), 0.08, 600 + i), 0, y, 0]);
    snowp.push([jitterGeo(new THREE.ConeGeometry(R * 0.82, H * 0.42, 9, 1), 0.05, 650 + i), 0, y + H * 0.36, 0]);
  }
  const t = mergeGeos(tiers), sn = mergeGeos(snowp), k = cyl(0.14, 0.2, 1.0, 7);
  GEO.set('pineT', t); GEO.set('pineS', sn); GEO.set('pineK', k); return { tiers: t, snow: sn, trunk: k };
}
function makePine(r, scale = 1) {
  const g = new THREE.Group(), P = pineGeos(), body = new THREE.Group(); g.add(body);
  body.add(mesh(P.trunk, flatMat(0x5b4537), 0, 0.5, 0));
  body.add(mesh(P.tiers, flatMat([0x2f5a4a, 0x365f4f, 0x2b5245][Math.floor(r() * 3)]), 0, 0, 0));
  body.add(mesh(P.snow, flatMat(0xf4f8ff), 0, 0, 0));
  g.scale.setScalar(scale * (0.9 + r() * 0.3)); g.rotation.y = r() * 6;
  return { g, w: 2.4 * scale, d: 2.4 * scale, h: 4.4 * scale, kind: 'pine', react() {
    tween(0.45, k => { body.rotation.z = Math.sin(k * Math.PI * 3) * 0.08 * (1 - k); body.scale.setScalar(1 + 0.06 * Math.sin(Math.PI * k)); });
  } };
}
function makeSnowRock(r) {
  const g = new THREE.Group(), s = 1.0 + r() * 0.6, body = new THREE.Group(); g.add(body);
  const rock = mesh(rockGeo(Math.floor(r() * 3)), flatMat([0x7d8796, 0x6d7685, 0x8a93a1][Math.floor(r() * 3)]), 0, s * 0.6, 0); rock.scale.setScalar(s); body.add(rock);
  const cap = mesh(geo('snowcap', () => jitterGeo(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.1, 700)), flatMat(0xf4f8ff), 0, s * 0.95, 0);
  cap.scale.set(s * 0.85, s * 0.35, s * 0.85); body.add(cap);
  return { g, w: 2.2 * s, d: 2.2 * s, h: 1.5 * s, kind: 'snowrock', react() {
    tween(0.4, k => { body.position.y = Math.sin(Math.PI * k) * 0.5; cap.scale.y = s * 0.35 * (1 + 0.3 * Math.sin(Math.PI * k)); });
  } };
}
function makeCrystal(r) {
  const g = new THREE.Group(), m = iceMat(0.5, 0.85), n = 3 + Math.floor(r() * 3), parts = [];
  for (let i = 0; i < n; i++) {
    const c = mesh(crystalGeo(i % 3), m, (r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); const s = (i ? 0.55 : 0.9) + r() * 0.35;
    c.scale.setScalar(s); c.position.y = 1.5 * s; c.rotation.z = (r() - 0.5) * 0.7; c.rotation.x = (r() - 0.5) * 0.7; g.add(c); parts.push(c);
  }
  const halo = glow(0x9ff3ff, 4, 0.35); halo.position.y = 1.4; g.add(halo);
  return { g, w: 2.0, d: 2.0, h: 3, kind: 'crystal', react() {
    tween(0.6, k => { const a = Math.exp(-5 * k); m.emissiveIntensity = 0.5 + 2.5 * a; halo.material.opacity = 0.35 + 0.6 * a; });
  } };
}

// ---------------------------------------------------------------- the world
export class World {
  constructor(scene, P, { startBeat = -2, endBeat = 64, gems = [], low = false } = {}) {
    this.scene = scene; this.P = P; this.endBeat = endBeat; this.low = low;
    this.root = new THREE.Group(); scene.add(this.root);
    this.props = []; this.boxes = []; this.events = []; this.ev = 0; this.updaters = [];
    this.cornerProp = new Map(); this.uniqueMats = []; this.trees = [];
    this.r = rng(20261216);
    this.t = 0;
    this.lights();
    this.floor();
    this.sky();
    this.scatter();
    this.dress();
    this.gems = gems.map(gm => {
      const p = this.posAt(gm.beat), o = makeGem(); o.g.position.set(p.x, 0, p.z); this.root.add(o.g);
      return { ...gm, ...o, taken: false };
    });
    this.events.sort((a, b) => a.beat - b.beat);
    this.skipTo(startBeat);
  }
  posAt(beat) {
    const P = this.P; let i = 0; while (i < P.length - 2 && P[i + 1].beat <= beat) i++;
    const p = P[i], s = (beat - p.beat) * MPB; return p.dir === 'A' ? { x: p.x + s, z: p.z } : { x: p.x, z: p.z + s };
  }
  zone(beat) { return beat < DROP ? 'room' : 'night'; }

  // ------------------------------------------------------------ light and air
  lights() {
    const hemi = this.hemi = new THREE.HemisphereLight(0xf3dccb, 0x6a4a52, 1.1); this.root.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffd3a0, 2.4);
    sun.castShadow = true; const S = this.low ? 1024 : 2048; sun.shadow.mapSize.set(S, S);
    const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 120;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
    this.root.add(sun, sun.target);
    // at night a warm pool of lamplight travels with the line
    this.pool = new THREE.PointLight(0xffb062, 0, 17, 1.7); this.root.add(this.pool);
  }
  // morning -> late golden -> night (hard cut on the drop)
  palette(beat) {
    const K = [
      { b: -99, sun: [0xffd6a6, 3.1], hs: 0xf5e2d6, hg: 0x6c5272, hi: 0.78, bg: 0xeed9cf, cloud: [0xfff3ea, 0.9], ex: 1.0, pool: 0 },
      { b: 22, sun: [0xffcf9c, 3.0], hs: 0xf2d9cc, hg: 0x6c5272, hi: 0.76, bg: 0xeccfc4, cloud: [0xffeee4, 0.9], ex: 1.0, pool: 0 },
      { b: 31.9, sun: [0xffb98c, 2.6], hs: 0xdcbcc4, hg: 0x5a3c62, hi: 0.72, bg: 0xdcb8bc, cloud: [0xf3d3d0, 0.85], ex: 0.97, pool: 0 },
      { b: 32, sun: [0x93a4ff, 0.55], hs: 0x3c4282, hg: 0x1c1428, hi: 0.55, bg: 0x111433, cloud: [0x2a3168, 0.5], ex: 1.05, pool: 22 },
      { b: 63.95, sun: [0x93a4ff, 0.55], hs: 0x434a8e, hg: 0x1c1428, hi: 0.6, bg: 0x141838, cloud: [0x2f3672, 0.5], ex: 1.05, pool: 22 },
      { b: 64, sun: [0xfff2e0, 3.4], hs: 0xa9c8ff, hg: 0x7a4030, hi: 0.95, bg: 0x86aee8, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0 },
      { b: 95.95, sun: [0xfff0dc, 3.4], hs: 0xa9c8ff, hg: 0x7a4030, hi: 0.95, bg: 0x8ab2ea, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0 },
      { b: 96, sun: [0xffcf86, 3.0], hs: 0xd3e2ff, hg: 0x7d8fb8, hi: 0.95, bg: 0xdfe8f6, cloud: [0xffffff, 0.9], ex: 1.0, pool: 0 },
      { b: 103.95, sun: [0xffc27a, 2.8], hs: 0xc9dbff, hg: 0x7088b2, hi: 0.9, bg: 0xd3e0f2, cloud: [0xffffff, 0.9], ex: 1.0, pool: 0 },
      { b: 104, sun: [0x8fd8ff, 0.9], hs: 0x4f8fb0, hg: 0x0f2a3a, hi: 0.7, bg: 0x0e2232, cloud: [0x1f4a66, 0.4], ex: 1.08, pool: 0 },
      { b: 119.95, sun: [0x8fd8ff, 0.9], hs: 0x4f8fb0, hg: 0x0f2a3a, hi: 0.7, bg: 0x0e2232, cloud: [0x1f4a66, 0.4], ex: 1.08, pool: 0 },
      { b: 120, sun: [0xa8ffd8, 0.8], hs: 0x3f7a8f, hg: 0x101a2a, hi: 0.65, bg: 0x0b1a2b, cloud: [0x1a3a44, 0.4], ex: 1.06, pool: 0 },
      { b: 999, sun: [0xa8ffd8, 0.8], hs: 0x3f7a8f, hg: 0x101a2a, hi: 0.65, bg: 0x0b1a2b, cloud: [0x1a3a44, 0.4], ex: 1.06, pool: 0 },
    ];
    let i = 0; while (i < K.length - 2 && K[i + 1].b <= beat) i++;
    const a = K[i], b = K[i + 1], f = clamp((beat - a.b) / (b.b - a.b), 0, 1);
    const C = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), f);
    return { sunC: C(a.sun[0], b.sun[0]), sunI: lerp(a.sun[1], b.sun[1], f), hs: C(a.hs, b.hs), hg: C(a.hg, b.hg), hi: lerp(a.hi, b.hi, f),
      bg: C(a.bg, b.bg), cloudC: C(a.cloud[0], b.cloud[0]), cloudO: lerp(a.cloud[1], b.cloud[1], f), ex: lerp(a.ex, b.ex, f), pool: lerp(a.pool, b.pool, f),
      night: beat >= DROP && beat < CANYON ? 1 : 0, canyon: beat >= CANYON && beat < SNOW ? 1 : 0,
      snow: beat >= SNOW && beat < CAVE ? 1 : 0, cave: beat >= CAVE && beat < AURORA ? 1 : 0, aurora: beat >= AURORA ? 1 : 0 };
  }
  sky() {
    // a sea of soft clouds far below the floating room, and stars that only show at night
    const r = rng(5), P = this.P, last = P[P.length - 1];
    this.clouds = [];
    const tex = canvasTex(256, 256, (g) => {
      for (let i = 0; i < 14; i++) {
        const x = 50 + r() * 156, y = 90 + r() * 70, R = 30 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      }
    });
    for (let i = 0; i < (this.low ? 40 : 70); i++) {
      const t = r(), x = lerp(-30, last.x + 30, t) + (r() - 0.5) * 120, z = lerp(-30, last.z + 30, t) + (r() - 0.5) * 120;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: true }));
      const S = 30 + r() * 40; s.scale.set(S, S * 0.55, 1); s.position.set(x, -18 - r() * 26, z); this.root.add(s); this.clouds.push(s);
    }
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = r(); pos[i * 3] = lerp(-60, last.x + 60, t) + (r() - 0.5) * 220; pos[i * 3 + 1] = -30 - r() * 60; pos[i * 3 + 2] = lerp(-60, last.z + 60, t) + (r() - 0.5) * 220; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.5, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.root.add(this.stars);
  }

  // ------------------------------------------------------------ the floor: one floating slab, edge cut on a pixel grid
  floor() {
    const P = this.P, xs = P.map(p => p.x), zs = P.map(p => p.z);
    const x0 = Math.min(...xs) - FLOOR_R - 12, x1 = Math.max(...xs) + FLOOR_R, z0 = Math.min(...zs) - FLOOR_R - 6, z1 = Math.max(...zs) + FLOOR_R;
    const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), on = new Uint8Array(nx * nz), r = rng(3);
    const extra = this.floorExtra = [];
    extra.push({ x0: -11, x1: 10.5, z0: -13.5, z1: 2 });          // under the bed at the start
    const inExtra = (x, z) => extra.some(e => x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
      const d = distToPath(P, x, z, -99, this.endBeat + 1.2);
      const jag = (r() - 0.5) * 1.1;                                   // a slightly ragged pixel edge
      if (d < FLOOR_R + jag || inExtra(x, z)) on[i * nz + j] = 1;
    }
    // night: whole chunks of floor far from the road fall away on the drop, and the stars show through
    const hole = new Uint8Array(nx * nz), hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
    this.holeCells = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!on[i * nz + j]) continue;
      const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
      if (hash(Math.floor(x / 4.8), Math.floor(z / 4.8)) > 0.36) continue;
      const bn = beatNear(P, x, z); if (distToPath(P, x, z) < 4.6 || bn < DROP + 1 || bn > CANYON - 1.5) continue;
      hole[i * nz + j] = 1; on[i * nz + j] = 0; this.holeCells.push({ x, z });
    }
    this.grid = { x0, z0, nx, nz, on };
    const zone = new Uint8Array(nx * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (on[i * nz + j]) { const bn = beatNear(P, x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL); zone[i * nz + j] = bn >= SNOW ? 2 : bn >= CANYON ? 1 : 0; }
    const top = [[], [], []], uv = [[], [], []], side = [[], [], []], edgeCells = [];
    const T = 9.6, TS = 14, D = 1.4;
    const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!on[i * nz + j]) continue;
      const zz = zone[i * nz + j], ax = x0 + i * CELL, az = z0 + j * CELL, bx = ax + CELL, bz = az + CELL, tt = zz ? TS : T;
      quad(top[zz], [ax, 0, az], [ax, 0, bz], [bx, 0, bz], [bx, 0, az]);
      for (const [x, z] of [[ax, az], [ax, bz], [bx, bz], [ax, az], [bx, bz], [bx, az]]) uv[zz].push(x / tt, z / tt);
      const nb = (a, b) => a >= 0 && b >= 0 && a < nx && b < nz && on[a * nz + b] && zone[a * nz + b] === zz;
      let edge = false, sd = side[zz];
      if (!nb(i - 1, j)) { quad(sd, [ax, 0, bz], [ax, 0, az], [ax, -D, az], [ax, -D, bz]); edge = true; }
      if (!nb(i + 1, j)) { quad(sd, [bx, 0, az], [bx, 0, bz], [bx, -D, bz], [bx, -D, az]); edge = true; }
      if (!nb(i, j - 1)) { quad(sd, [ax, 0, az], [bx, 0, az], [bx, -D, az], [ax, -D, az]); edge = true; }
      if (!nb(i, j + 1)) { quad(sd, [bx, 0, bz], [ax, 0, bz], [ax, -D, bz], [bx, -D, bz]); edge = true; }
      if (edge && !zz) edgeCells.push({ x: ax + CELL / 2, z: az + CELL / 2, beat: beatNear(P, ax + CELL / 2, az + CELL / 2) });
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(top[0], 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv[0], 2)); tg.computeVertexNormals();
    const wood = woodTex(); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    const fm = this.floorMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72, color: 0xf8efea });
    const fl = new THREE.Mesh(tg, fm); fl.receiveShadow = true; this.root.add(fl);
    this.canyonObjs = [];
    if (top[1].length) {
      const sgS = new THREE.BufferGeometry(); sgS.setAttribute('position', new THREE.Float32BufferAttribute(top[1], 3)); sgS.setAttribute('uv', new THREE.Float32BufferAttribute(uv[1], 2)); sgS.computeVertexNormals();
      const st = sandTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping;
      const sand = new THREE.Mesh(sgS, new THREE.MeshStandardMaterial({ map: st, roughness: 0.95 })); sand.receiveShadow = true; this.root.add(sand);
      const ss = new THREE.BufferGeometry(); ss.setAttribute('position', new THREE.Float32BufferAttribute(side[1].length ? side[1] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); ss.computeVertexNormals();
      const sandSide = new THREE.Mesh(ss, flatMat(0x9a4a30)); this.root.add(sandSide);
      for (const o of [sand, sandSide]) { o.visible = false; this.canyonObjs.push(o); }
    }
    this.snowObjs = [];
    if (top[2].length) {
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(top[2], 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv[2], 2)); g2.computeVertexNormals();
      const st = snowTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping;
      const sm = this.snowMat = new THREE.MeshStandardMaterial({ map: st, roughness: 0.55, color: 0xffffff });
      const sn = new THREE.Mesh(g2, sm); sn.receiveShadow = true; this.root.add(sn);
      const s2 = new THREE.BufferGeometry(); s2.setAttribute('position', new THREE.Float32BufferAttribute(side[2].length ? side[2] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); s2.computeVertexNormals();
      const sns = new THREE.Mesh(s2, flatMat(0xd8e4f4)); this.root.add(sns);
      for (const o of [sn, sns]) { o.visible = false; this.snowObjs.push(o); }
    }
    const htop = [], huv = [];
    for (const c of this.holeCells) {
      const ax = c.x - CELL / 2, az = c.z - CELL / 2, bx = ax + CELL, bz = az + CELL;
      quad(htop, [ax, 0, az], [ax, 0, bz], [bx, 0, bz], [bx, 0, az]);
      for (const [x, z] of [[ax, az], [ax, bz], [bx, bz], [ax, az], [bx, bz], [bx, az]]) huv.push(x / T, z / T);
    }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(htop.length ? htop : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(huv.length ? huv : [0, 0, 0, 0, 0, 0], 2)); hg.computeVertexNormals();
    this.holeFloor = new THREE.Mesh(hg, fm); this.holeFloor.receiveShadow = true; this.root.add(this.holeFloor);
    this.at(DROP, (instant) => { this.holeFloor.visible = false; if (!instant) this.dropTiles(); });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(side[0], 3)); sg.computeVertexNormals();
    const sd = new THREE.Mesh(sg, mat(COL.white, { r: 0.6 })); sd.receiveShadow = true; this.root.add(sd);
    this.edgeCells = edgeCells;
    // pixels peeling off the edge of the room at night (instanced cubes that rise and fade)
    const n = this.low ? 160 : 320, pm = new THREE.MeshStandardMaterial({ color: 0xeafcff, emissive: COL.pixel, emissiveIntensity: 0.9, transparent: true, opacity: 0.85, roughness: 0.4 });
    const im = this.pix = new THREE.InstancedMesh(rbox(0.5, 0.5, 0.5, 0.03), pm, n); im.frustumCulled = false; im.count = 0; this.root.add(im);
    this.pixSeeds = Array.from({ length: n }, () => ({ cell: null, t: 0, life: 0, s: 0 }));
    this.pixOn = 0;
  }
  // ------------------------------------------------------------ the floor is never bare: petals and window light by day,
  // a field of glowing pixel tiles by night (like the flower fields of the official levels). Kept off the road itself.
  scatter() {
    const P = this.P, r = rng(77), g = this.grid, day = [], night = [];
    for (let i = 0; i < (this.low ? 1400 : 2600); i++) {
      const x = g.x0 + r() * g.nx * CELL, z = g.z0 + r() * g.nz * CELL;
      if (!this.floorAt(x, z)) continue;
      const d = distToPath(P, x, z); if (d < HALF + 0.45) continue;
      const b = beatNear(P, x, z);
      if (b >= SNOW) { (this._snowScatter = this._snowScatter || []).push({ x, z, ry: r() * 6.28, s: 0.7 + r() * 0.7, c: r(), d, b }); continue; }
      if (b >= CANYON) { (this._canyonScatter = this._canyonScatter || []).push({ x, z, ry: r() * 6.28, s: 0.7 + r() * 0.7, c: r(), d }); continue; }
      (b < DROP ? day : night).push({ x, z, ry: r() * 6.28, s: 0.7 + r() * 0.7, c: r(), d });
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    const petal = new THREE.InstancedMesh(geo('petal', () => new THREE.CircleGeometry(0.32, 7).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ roughness: 0.9 }), day.length);
    day.forEach((p, i) => { q.setFromAxisAngle(v.set(0, 1, 0), p.ry); M.compose(v.set(p.x, 0.02, p.z), q, s.set(p.s * 1.4, 1, p.s * 0.8)); petal.setMatrixAt(i, M);
      petal.setColorAt(i, col.set(p.c < 0.45 ? COL.blush : p.c < 0.75 ? 0xf6e7df : COL.roseLight)); });
    petal.receiveShadow = true; this.root.add(petal);
    const tile = new THREE.InstancedMesh(geo('ptile', () => new THREE.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2)),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), Math.max(1, night.length));
    night.forEach((p, i) => { q.setFromAxisAngle(v.set(0, 1, 0), Math.round(p.ry / 1.57) * 1.57); M.compose(v.set(p.x, 0.03, p.z), q, s.setScalar(p.s)); tile.setMatrixAt(i, M);
      tile.setColorAt(i, col.setRGB(0.3 + 0.35 * p.c, 0.7 + 0.3 * p.c, 1.0)); });
    tile.visible = false; this.root.add(tile); this.nightTiles = tile;
    // snow: soft lumps; in the cave, glints of ice
    const ss = this._snowScatter || [];
    if (ss.length) {
      const lump = new THREE.InstancedMesh(geo('lump', () => new THREE.SphereGeometry(0.5, 10, 6).scale(1, 0.35, 1)), flatMat(0xf4f8ff), ss.length);
      const shard = new THREE.InstancedMesh(crystalGeo(1), iceMat(0.6, 0.85), ss.length);
      let nl = 0, ns = 0;
      ss.forEach((p) => {
        q.setFromAxisAngle(v.set(0, 1, 0), p.ry);
        if (p.b >= CAVE && p.b < AURORA && p.c < 0.5) { M.compose(v.set(p.x, 0.25 * p.s, p.z), q, s.setScalar(0.18 + 0.25 * p.s)); shard.setMatrixAt(ns++, M); }
        else { M.compose(v.set(p.x, 0.02, p.z), q, s.setScalar(0.5 + 0.9 * p.s * p.c)); lump.setMatrixAt(nl++, M); }
      });
      lump.count = nl; shard.count = ns;
      for (const o of [lump, shard]) { o.receiveShadow = true; o.visible = false; this.root.add(o); this.snowObjs.push(o); }
    }
    // canyon: pebbles and little tufts of grass
    const cs = this._canyonScatter || [];
    if (cs.length) {
      const peb = new THREE.InstancedMesh(rockGeo(1), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), cs.length);
      const tuft = new THREE.InstancedMesh(tuftGeo(), flatMat(0x7f9a4e), cs.length);
      let np = 0, nt = 0;
      cs.forEach((p) => {
        q.setFromAxisAngle(v.set(0, 1, 0), p.ry);
        if (p.c < 0.6) { M.compose(v.set(p.x, 0.05, p.z), q, s.setScalar(0.16 + 0.22 * p.s * p.c)); peb.setMatrixAt(np, M); peb.setColorAt(np++, col.set(ROCKC[Math.floor(p.c * 10) % ROCKC.length])); }
        else { M.compose(v.set(p.x, 0, p.z), q, s.setScalar(0.5 + 0.5 * p.s)); tuft.setMatrixAt(nt++, M); }
      });
      peb.count = np; tuft.count = nt;
      for (const o of [peb, tuft]) { o.receiveShadow = true; o.visible = false; this.root.add(o); this.canyonObjs.push(o); }
    }
    this.at(DROP, () => { tile.visible = true; });
    // window light lying on the floor (the film's bedroom is full of it)
    const wtex = canvasTex(256, 192, (c, W, H) => {
      const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.15, 'rgba(255,255,255,1)'); gr.addColorStop(0.85, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 10, W, H - 20); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
      c.fillRect(W / 2 - 5, 0, 10, H); c.fillRect(0, H / 2 - 4, W, 8);
    });
    const wm = new THREE.MeshBasicMaterial({ map: wtex, color: 0xffd9a8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    this.windowLight = wm;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i]; if (a.beat >= DROP - 1 || r() < 0.35) continue;
      const side = r() < 0.5 ? 1 : -1, lat = side * (2 + r() * 6), ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      const o = new THREE.Mesh(geo('wl', () => new THREE.PlaneGeometry(7, 5).rotateX(-Math.PI / 2)), wm);
      o.position.set(a.x + ux * 3 + uz * lat, 0.04, a.z + uz * 3 + ux * lat); o.rotation.y = 0.5; this.root.add(o);
    }
  }
  // ------------------------------------------------------------ depth: the room has walls (learned from the official
  // levels: tall things on both sides of the picture, strings across overhead, one bright place far ahead)
  midline() {
    if (this.mid) return this.mid;
    const P = this.P, out = [];
    for (let b = P[0].beat; b <= this.endBeat - 1; b += 0.25) {
      let x = 0, z = 0, n = 0;
      for (let t = -1.5; t <= 1.5001; t += 0.5) { const p = this.posAt(b + t); x += p.x; z += p.z; n++; }
      out.push({ beat: b, x: x / n, z: z / n });
    }
    // keep points about 1 m apart along the midline
    const pts = [out[0]];
    for (const p of out) { const q = pts[pts.length - 1]; if (Math.hypot(p.x - q.x, p.z - q.z) >= 1) pts.push(p); }
    return (this.mid = pts);
  }
  walls() {
    const r = rng(404), mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;     // p: across the room (screen right)
    const units = this.wallUnits = [], books = [];
    const dark = mat(COL.woodDark), mid2 = mat(COL.woodMid), white = mat(COL.white), brass = mat(COL.brass, { r: 0.3, m: 0.7 });
    const paneM = mat(0xfff6e8, { e: 0xfff1d6, ei: 1.6, r: 0.2 });
    const curtM = mat(COL.cream, { op: 0.82, side: THREE.DoubleSide, e: 0xffe3c4, ei: 0.25 });
    const pattern = ['case', 'case', 'window', 'ward', 'case', 'window', 'case', 'ward', 'window', 'case'];
    for (const side of [1, -1]) {
      let i = side > 0 ? 0 : 4, acc = side > 0 ? 0 : 2;
      for (let j = 1; j < mid.length; j++) {
        const m = mid[j]; if (m.beat > DROP + 3) break;
        acc += 1; if (acc < 4.4) continue; acc = 0;
        const kind = pattern[i++ % pattern.length], lat = 13.6 + r() * 1.4;
        const x = m.x + PX * side * lat, z = m.z + PZ * side * lat;
        if (distToPath(this.P, x, z) < 7.5) continue;
        const g = new THREE.Group(), H = 6.5 + r() * 2.5;
        if (kind === 'case') {
          const W = 4.2, D = 1.3;
          // an open case: back, sides, top, shelves; books stand on the shelves
          g.add(mesh(rbox(W, H, 0.14, 0.04), mid2, 0, H / 2, -D / 2 + 0.07));
          for (const s2 of [-1, 1]) g.add(mesh(rbox(0.18, H, D, 0.05), dark, s2 * (W / 2 - 0.09), H / 2, 0));
          g.add(mesh(rbox(W + 0.2, 0.22, D + 0.15, 0.06), dark, 0, H + 0.05, 0));
          const rows = Math.floor((H - 0.6) / 1.35);
          for (let k = 0; k <= rows; k++) g.add(mesh(rbox(W - 0.3, 0.12, D - 0.1, 0.03), dark, 0, 0.39 + k * 1.35, 0, false));
          for (let k = 0; k < rows; k++) {
            const y = 0.45 + k * 1.35;
            let bx = -W / 2 + 0.3;
            while (bx < W / 2 - 0.5) {
              const bw = 0.16 + r() * 0.14, bh = 0.7 + r() * 0.3, lean = r() < 0.12 ? 0.25 : 0;
              books.push({ g, x: bx + bw / 2, y: y + bh / 2 + 0.02, z: -0.05, w: bw, h: bh, lean, c: BOOKS[Math.floor(r() * BOOKS.length)] });
              bx += bw + 0.03 + (r() < 0.1 ? 0.4 : 0);
            }
          }
        } else if (kind === 'ward') {
          const W = 4.0, D = 1.6;
          g.add(mesh(rbox(W, H, D, 0.1), dark, 0, H / 2, 0));
          for (const s2 of [-1, 1]) {
            g.add(mesh(rbox(W / 2 - 0.2, H - 0.8, 0.12, 0.05), mid2, s2 * W / 4, H / 2, D / 2, false));
            g.add(sc(mesh(sphere(10), brass, s2 * 0.25, H / 2, D / 2 + 0.12, false), 0.1));
          }
          g.add(mesh(rbox(W + 0.3, 0.25, D + 0.3, 0.06), dark, 0, H + 0.12, 0, false));
        } else {
          // a tall window: white frame, glowing panes (morning outside), curtains that breathe
          const W = 4.6, Hh = H + 1;
          g.add(mesh(rbox(W, 0.3, 0.5, 0.06), white, 0, 0.15, 0));
          g.add(mesh(rbox(W, 0.3, 0.5, 0.06), white, 0, Hh, 0, false));
          for (const xx of [-W / 2, 0, W / 2]) g.add(mesh(rbox(0.22, Hh, 0.4, 0.05), white, xx, Hh / 2, 0, false));
          for (const yy of [Hh * 0.38, Hh * 0.7]) g.add(mesh(rbox(W, 0.16, 0.36, 0.04), white, 0, yy, 0, false));
          g.add(mesh(rbox(W - 0.1, Hh - 0.2, 0.06, 0.02), paneM, 0, Hh / 2, -0.12, false));
          const cg = geo('curtain', () => { const q = new THREE.PlaneGeometry(1.6, 1, 8, 1); const p = q.attributes.position;
            for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 7) * 0.12); q.translate(0, -0.5, 0); q.computeVertexNormals(); return q; });
          for (const s2 of [-1, 1]) {
            const c = new THREE.Mesh(cg, curtM); c.scale.y = Hh - 0.3; c.position.set(s2 * (W / 2 - 0.5), Hh - 0.15, 0.45); c.receiveShadow = true; g.add(c);
            this.updaters.push({ update: (t) => { c.rotation.x = Math.sin(t * 0.9 + x * 0.1 + s2) * 0.06; c.scale.x = 1 + Math.sin(t * 0.7 + z * 0.1) * 0.06; } });
          }
          // a shaft of morning light falling into the room
          const beam = new THREE.Mesh(geo('beam', () => new THREE.PlaneGeometry(3.6, 15).translate(0, -7.5, 0)), this.beamMat());
          beam.position.set(0, Hh * 0.75, 0.4); beam.rotation.x = 0.95; g.add(beam);
          g.userData.beam = beam;
        }
        g.position.set(x, 0, z);
        g.rotation.y = side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25;
        g.traverse(o => { if (o.isMesh) o.castShadow = false; });
        this.root.add(g); units.push({ g, beat: m.beat, H, x, z });
      }
    }
    // all the books on all the shelves: one instanced mesh
    const bm = new THREE.InstancedMesh(rbox(1, 1, 1, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.85 }), Math.max(1, books.length));
    const M = new THREE.Matrix4(), L = new THREE.Matrix4(), col = new THREE.Color();
    books.forEach((b, k) => {
      b.g.updateMatrixWorld(true);
      L.makeTranslation(b.x, b.y, b.z).multiply(new THREE.Matrix4().makeRotationZ(b.lean)).multiply(new THREE.Matrix4().makeScale(b.w, b.h, 0.8));
      M.multiplyMatrices(b.g.matrixWorld, L); bm.setMatrixAt(k, M); bm.setColorAt(k, col.set(b.c));
    });
    this.root.add(bm); this.shelfBooks = bm;
    this.garlands();
    this.motes();
    // the drop: the walls break into pixels and blow away, and the room is open to the night sky
    this.at(DROP, (instant) => this.shatter(instant));
  }
  beamMat() {
    return this._beam || (this._beam = new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-in';
      const h = c.createLinearGradient(0, 0, W, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.3, 'rgba(0,0,0,1)'); h.addColorStop(0.7, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = h; c.fillRect(0, 0, W, H);
    }), color: 0xffd8a8, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  }
  // strings of little flags and warm bulbs across the room, overhead: the nearest layer of the picture
  garlands() {
    const r = rng(9), mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, flags = [], bulbs = [];
    const lineMat = new THREE.LineBasicMaterial({ color: 0x5a4a48 });
    this.garlandObjs = [];
    let acc = 6;
    for (const m of mid) {
      if (m.beat > DROP + 2) break;
      if ((acc += 1) < 15) continue; acc = r() * 4;
      const tilt = (r() - 0.5) * 6, n = 26, pts = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n, lat = lerp(-11, 11, u), sag = 2.2 * Math.sin(Math.PI * u);
        pts.push(new THREE.Vector3(m.x + PX * lat + tilt * u * 0.3, 8.2 - sag + (u - 0.5) * 0.6, m.z + PZ * lat - tilt * u * 0.3));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat); this.root.add(line); this.garlandObjs.push(line);
      for (let k = 1; k < n; k++) {
        const p = pts[k];
        if (k % 2) flags.push({ p, ry: Math.atan2(PX, PZ) + Math.PI / 2, c: [COL.cream, COL.roseLight, COL.sage, COL.ochre, COL.blush][Math.floor(r() * 5)], ph: r() * 6 });
        else bulbs.push(p);
      }
    }
    const fg = geo('flag', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.9, 0], 3)); g.computeVertexNormals(); return g; });
    const fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), Math.max(1, flags.length));
    const col = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    flags.forEach((f, k) => { fm.setColorAt(k, col.set(f.c)); });
    const bm = new THREE.InstancedMesh(sphere(8), mat(0xfff0d0, { e: 0xffc070, ei: 2.2 }), Math.max(1, bulbs.length));
    bulbs.forEach((p, k) => { M.compose(p.clone().setY(p.y - 0.15), q.identity(), one.clone().setScalar(0.13)); bm.setMatrixAt(k, M); });
    this.root.add(fm, bm); this.garlandObjs.push(fm, bm);
    this.updaters.push({ update: (t) => {
      if (!fm.visible) return;
      flags.forEach((f, k) => { e.set(Math.sin(t * 1.7 + f.ph) * 0.25, f.ry, 0); q.setFromEuler(e); M.compose(f.p, q, one); fm.setMatrixAt(k, M); });
      fm.instanceMatrix.needsUpdate = true;
    } });
  }
  // dust floating in the morning light, around the line
  motes() {
    const n = this.low ? 120 : 260, pos = new Float32Array(n * 3), r = rng(31);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 30; pos[i * 3 + 1] = 0.5 + r() * 9; pos[i * 3 + 2] = (r() - 0.5) * 30; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xffe2b8, size: 0.16, map: glowTex(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    this.dust = new THREE.Points(g, m); this.dust.frustumCulled = false; this.root.add(this.dust);
  }
  shatter(instant) {
    const units = [...(this.wallUnits || []), ...(this.vignettes || [])];
    for (const o of [...(this.garlandObjs || []), this.shelfBooks, this.dust]) if (o) o.visible = false;
    for (const u of units) u.g.visible = false;
    if (instant) return;
    // every wall piece near the drop bursts into glowing cubes that fly up and away
    const near = units.filter(u => Math.abs(u.beat - DROP) < 10);
    const pieces = [];
    const r = rng(1);
    for (const u of near) for (let k = 0; k < 9; k++) pieces.push({ x: u.x + (r() - 0.5) * 4, y: r() * Math.min(u.H, 6), z: u.z + (r() - 0.5) * 4,
      vx: (r() - 0.5) * 1.2, vy: 0.5 + r() * 1.2, vz: (r() - 0.5) * 1.2, s: 0.3 + r() * 0.5, d: r() * 0.6, rot: r() * 3 });
    if (!pieces.length) return;
    const im = new THREE.InstancedMesh(rbox(1, 1, 1, 0.04), new THREE.MeshStandardMaterial({ color: 0xeafcff, emissive: COL.pixel, emissiveIntensity: 0.6 }), pieces.length);
    im.frustumCulled = false; this.root.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    tween(3.2, k => {
      const t = k * 3.2;
      pieces.forEach((p, i) => {
        const tt = Math.max(0, t - p.d), a = tt <= 0 ? 1 : Math.max(0, 1 - tt / 2.6);
        v.set(p.x + p.vx * tt, p.y + p.vy * tt + 0.25 * tt * tt, p.z + p.vz * tt); e.set(p.rot + tt, p.rot * 0.5 + tt * 0.7, 0); q.setFromEuler(e);
        M.compose(v, q, s.setScalar(Math.max(0.001, p.s * a))); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
      if (k >= 1) this.root.remove(im);
    });
  }
  floorAt(x, z) {
    const g = this.grid, i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL);
    return i >= 0 && j >= 0 && i < g.nx && j < g.nz && g.on[i * g.nz + j] === 1;
  }

  // ------------------------------------------------------------ placing things
  // a footprint (world axis-aligned rect) is free when it keeps GAP from the line's side everywhere,
  // does not touch another object, and stands on the floor
  fits(x0, x1, z0, z1, { gap = GAP, floor = true, b0 = -99, b1 = 1e9 } = {}) {
    const P = this.P, m = HALF + gap;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      if (b.beat < b0 || a.beat > b1) continue;
      if (x1 > Math.min(a.x, b.x) - m && x0 < Math.max(a.x, b.x) + m && z1 > Math.min(a.z, b.z) - m && z0 < Math.max(a.z, b.z) + m) return false;
    }
    for (const o of this.boxes) if (x1 > o.x0 - 0.25 && x0 < o.x1 + 0.25 && z1 > o.z0 - 0.25 && z0 < o.z1 + 0.25) return false;
    if (floor) for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) if (!this.floorAt(x, z)) return false;
    return true;
  }
  // put prop p with its centre at (x, z), turned by ry (multiple of 90 degrees); returns p or null
  put(p, x, z, ry = 0, opt = {}) {
    const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), wx = p.w * c + p.d * sn, wz = p.w * sn + p.d * c;
    const box = { x0: x - wx / 2, x1: x + wx / 2, z0: z - wz / 2, z1: z + wz / 2 };
    if (!opt.force && !this.fits(box.x0, box.x1, box.z0, box.z1, opt)) return null;
    p.g.position.set(x, 0, z); p.g.rotation.y = ry; this.root.add(p.g);
    if (!p.hang) { box.prop = p; this.boxes.push(box); }
    this.props.push(p); if (p.update) this.updaters.push(p);
    p.box = box; return p;
  }
  at(beat, fn) { this.events.push({ beat, fn }); }

  // ------------------------------------------------------------ dressing the route
  dress() {
    const P = this.P, r = this.r;
    // hero pieces first
    const bed = makeBed(); this.put(bed, 2.6, -6.0, 0, { force: true });
    this.bed = bed;
    const nightstand = makeChest(r); this.put(nightstand, -5.9, -2.4, Math.PI / 2, { force: true });
    this.put(makeLamp(r, 1.0), -6.0, -5.2, 0, { force: true }).react();   // her bedside lamp is already on
    // the bear sits beside the long run of bar 3 and watches the line go by
    this.bear = this.put(makeBear(), 60.5, 29.0, 0, { gap: 0.55 });
    // round table with the tablet, bar 5
    this.table = this.put(makeRoundTable(r), 93, 61.5, 0);
    // pendant lamps over the first memory (gem at beat 26.25, "吊灯下醒来")
    for (const [x, z] of [[123.2, 76.3], [128.6, 82.2]]) this.put(makePendant(r, 4.6), x, z, 0, { force: true });
    // gem 2's toy tower, bars 15-16, builds itself on the beat
    let toy = null; for (const [x, z] of [[241.3, 191], [247.2, 191], [241.3, 194]]) if ((toy = this.put(makeToyTower(r), x, z, 0, { gap: 0.8 }))) break;
    this.toy = toy;
    if (toy) for (let b = 54; b < 61; b++) this.at(b, () => toy.add());

    this.placeBigTree();
    // the corner pieces: one thing straight ahead of every turn. If you do not turn, you run into it;
    // when you do turn, it answers the tap.
    for (let k = 1; k < P.length - 1; k++) this.cornerPiece(k);
    // the way itself: heaps of things that happen to leave a gap (never neat rows)
    this.piles();
    // bigger furniture a little further out, so the room feels full (room part only)
    this.furnish();
    // night: lamps along the way drop in on the drop
    this.nightLamps();
    // walls, garlands, light shafts and dust (the room part)
    this.walls();
    // the night half: towers that build themselves, star strings, high lamps, a far pillar of light
    this.nightTowers();
    this.nightStrings();
    this.highLamps();
    this.pillar();
    this.canyonSet();
    this.snowSet();
  }
  cornerPiece(k) {
    const P = this.P, c = P[k], din = P[k - 1].dir, dout = c.dir, r = this.r, snow = c.beat >= SNOW, canyon = c.beat >= CANYON && !snow, night = c.beat >= DROP && c.beat < CANYON;
    const ux = din === 'A' ? 1 : 0, uz = din === 'B' ? 1 : 0;              // the way you were going
    const ox = dout === 'A' ? 1 : 0, oz = dout === 'B' ? 1 : 0;            // the way you turn
    const kinds = snow ? (c.beat >= CAVE && c.beat < AURORA ? ['crystal', 'crystal', 'snowrock'] : c.beat >= AURORA ? ['crystal', 'snowrock'] : ['snowrock', 'pine']) : canyon ? ['boulder', 'shrub', 'boulder'] : night ? ['tower3', 'tower2', 'tower1'] : (P[k].beat - P[k - 1].beat >= 1.5 ? ['chest', 'lamp', 'books', 'flower', 'cushion'] : ['lamp', 'books', 'flower', 'cushion']);
    const order = night || canyon || snow ? kinds : kinds.slice().sort(() => r() - 0.5).sort((a, b) => (a === 'chest' ? -1 : 0) - (b === 'chest' ? -1 : 0));
    for (const kind of order) {
      const p = this.make(kind);
      for (const ahead of [2.0, 2.3, 2.7]) for (const side of [0, -0.5, -1.0, 0.5]) {
        const dist = ahead + p.d / 2;                                        // near edge `ahead` metres past the corner
        const x = c.x + ux * dist + ox * side, z = c.z + uz * dist + oz * side;
        const ry = din === 'A' ? -Math.PI / 2 : Math.PI;                    // front faces the oncoming line
        if (this.put(p, x, z, ry, { b0: c.beat - 6, b1: c.beat + 10 })) {
          this.cornerProp.set(k, p);
          if (night) this.rise(p, c.beat - 1.25);
          if (canyon) { p.g.visible = false; this.canyonObjs.push(p.g); }
          if (snow) { p.g.visible = false; this.snowObjs.push(p.g); }
          return;
        }
      }
    }
  }
  make(kind) {
    const r = this.r;
    switch (kind) {
      case 'chest': return makeChest(r);
      case 'lamp': return makeLamp(r);
      case 'books': return makeBooks(r);
      case 'flower': return makeFlower(r);
      case 'cushion': return makeCushion(r);
      case 'tower1': return makeTower(r, 1);
      case 'tower2': return makeTower(r, 2);
      case 'tower3': return makeTower(r, 3);
      case 'boulder': return makeBoulder(r);
      case 'shrub': return makeShrub(r);
      case 'pine': return makePine(r, 0.8);
      case 'snowrock': return makeSnowRock(r);
      case 'crystal': return makeCrystal(r);
    }
  }
  // night pieces slide up out of the floor a beat or so before the line gets there
  rise(p, beat) {
    p.g.visible = false; const y0 = 0;
    this.at(beat, (instant) => {
      p.g.visible = true;
      if (instant) { p.g.position.y = y0; return; }
      tween(0.45, k => { p.g.position.y = y0 - 3.2 * (1 - ease.out(k)); p.g.scale.setScalar(0.6 + 0.4 * ease.back(k)); });
    });
  }
  // ---- the way itself: things lying about in heaps, of every size, at every distance. Nothing in a row.
  // The road is simply where nothing happens to be. A few tall piles of books slump over just before the line.
  piles() {
    const P = this.P, r = this.r, v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3();
    const inst = { mound: [], sr: [], cap: [], pt: [], ps: [], pk: [], ice: [], shard: [], rock0: [], rock1: [], rock2: [], tuft: [], bush: [], book: [], pages: [], cushion: [], button: [], box: [], lid: [], label: [], block: [], d0: [], d1: [], d2: [], d3: [], ball: [], cloth: [] }, cubes = [];
    const light = (c) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35).getHex();
    const put1 = (kind, x, y, z, ry, sc, col, tilt = 0) => {
      const M = new THREE.Matrix4().compose(v.set(x, y, z), q.setFromEuler(e.set(tilt, ry, tilt * 0.6)), sv.set(sc, sc, sc));
      inst[kind].push({ M, col });
      if (kind === 'book') inst.pages.push({ M });
      if (kind === 'cushion') inst.button.push({ M });
      if (kind === 'box') { inst.lid.push({ M, col: light(col) }); inst.label.push({ M }); }
      if (kind === 'block') inst['d' + Math.floor(r() * 4)].push({ M, col: [COL.ink, COL.rose, COL.slate, 0xf7f3ee][Math.floor(r() * 4)] });
    };
    const CUSH = [COL.blush, COL.roseLight, COL.cream, COL.sage], BOX = [COL.cream, COL.blush, COL.sage, 0xa9b6c4, 0xd9b77e];
    const BLK = [COL.rose, COL.cream, COL.slate, COL.ochre, COL.sage, COL.blush], CLO = [COL.cream, COL.blush, COL.sage, 0xd8cfe0];
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const DAY = [['stack', 30], ['cushion', 18], ['boxes', 14], ['blocks', 16], ['cloth', 12], ['ball', 10]];
    const kindOf = () => { let t = r() * 100; for (const [k, w] of DAY) if ((t -= w) < 0) return k; return 'stack'; };
    const RAD = { stack: 0.9, cushion: 1.15, boxes: 0.95, blocks: 1.15, cloth: 0.85, ball: 0.95, pix: 0.9, rock: 1.0, tuft: 0.6, bush: 0.95, mound: 1.1, srock: 1.0, spine: 1.1, ice: 0.95, shard: 0.7 };
    const element = (kind, x, z, rot, beat) => {
      if (kind === 'stack') { let y = 0; const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { put1('book', x + (r() - 0.5) * 0.15, y + 0.13, z + (r() - 0.5) * 0.15, rot + (r() - 0.5) * 0.6, 1, pick(BOOKS)); y += 0.26; } }
      else if (kind === 'cushion') { put1('cushion', x, 0.31, z, rot, 1, pick(CUSH)); if (r() < 0.4) put1('cushion', x + 0.15, 0.8, z - 0.1, rot + 0.7, 0.8, pick(CUSH)); else if (r() < 0.4) put1('book', x, 0.74, z, rot + 1.1, 0.85, pick(BOOKS)); }
      else if (kind === 'boxes') { let y = 0; const n = 1 + Math.floor(r() * 2.4); for (let i = 0; i < n; i++) { const sc = 1 - 0.14 * i; put1('box', x + (r() - 0.5) * 0.2, y + 0.5 * sc, z + (r() - 0.5) * 0.2, rot + (r() - 0.5) * 0.4, sc, pick(BOX)); y += sc; } }
      else if (kind === 'blocks') { const n = 3 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const sc = 0.8 + r() * 0.45, a = r() * 6.28, d = r() * 0.75, up = i > 1 && r() < 0.35; put1('block', x + Math.cos(a) * d, (up ? 0.75 : 0) + 0.375 * sc, z + Math.sin(a) * d, r() * 6.28, sc, pick(BLK)); } }
      else if (kind === 'cloth') { let y = 0; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { put1('cloth', x + (r() - 0.5) * 0.2, y + 0.08, z + (r() - 0.5) * 0.2, rot + (r() - 0.5) * 0.5, 1, pick(CLO)); y += 0.16; } }
      else if (kind === 'ball') { put1('ball', x, 0.55, z, r() * 6.28, 1, 0xffffff, (r() - 0.5) * 1.2); put1('block', x + 0.8, 0.33, z - 0.3, r() * 3, 0.85, pick(BLK)); }
      else if (kind === 'mound') { const sc = 0.8 + r() * 0.7; put1('mound', x, 0, z, r() * 6.28, sc); }
      else if (kind === 'srock') { const sc = 0.55 + r() * 0.5; put1('sr', x, sc * 0.55, z, r() * 6.28, sc, pick([0x7d8796, 0x6d7685, 0x8a93a1])); put1('cap', x, sc * 0.86, z, r() * 6.28, sc); }
      else if (kind === 'spine') { const sc = 0.45 + r() * 0.35; const ry = r() * 6.28; put1('pt', x, 0, z, ry, sc, pick([0x2f5a4a, 0x365f4f, 0x2b5245])); put1('ps', x, 0, z, ry, sc); put1('pk', x, 0.5 * sc, z, ry, sc); }
      else if (kind === 'ice') { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const sc = 0.5 + r() * 0.6; put1('ice', x + (r() - 0.5) * 0.8, sc * 0.5, z + (r() - 0.5) * 0.8, r() * 6.28, sc, undefined, (r() - 0.5) * 0.6); } }
      else if (kind === 'shard') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const sc = 0.35 + r() * 0.45; put1('shard', x + (r() - 0.5) * 0.9, sc * 1.4, z + (r() - 0.5) * 0.9, r() * 6.28, sc, undefined, (r() - 0.5) * 0.8); } }
      else if (kind === 'rock') { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const sc = (i ? 0.35 : 0.6) + r() * 0.55, a = r() * 6.28, d = i ? 0.5 + r() * 0.5 : 0;
          put1('rock' + Math.floor(r() * 3), x + Math.cos(a) * d, sc * 0.55, z + Math.sin(a) * d, r() * 6.28, sc, pick(ROCKC), (r() - 0.5) * 0.4); } }
      else if (kind === 'tuft') { for (let i = 0; i < 3; i++) put1('tuft', x + (r() - 0.5) * 0.8, 0, z + (r() - 0.5) * 0.8, r() * 6.28, 0.8 + r() * 0.6); }
      else if (kind === 'bush') { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const sc = 0.5 + r() * 0.4; put1('bush', x + (r() - 0.5) * 0.7, sc * 0.8, z + (r() - 0.5) * 0.7, r() * 6.28, sc, pick(GREENS)); } }
      else if (kind === 'pix') {             // night: a clump of glowing cubes that slides up out of the floor
        const n = 1 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) { const S = 0.5 + r() * 0.85, a = r() * 6.28, d = i ? 0.4 + r() * 0.4 : 0, up = i === 2 && r() < 0.5;
          cubes.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: up ? 0.9 : 0, S, ry: r() * 1.5, when: beat - 1.4 - r() * 0.5 }); }
      }
    };
    this.topples = 0;
    // heaps: a few things of one sort pushed together (books with books, toys with toys), heap after heap,
    // the first piece of each heap close to the way, the rest spilling outward; between heaps, a gap of any size
    const STHEMES = [['mound', 'srock', 'spine'], ['srock', 'srock', 'mound'], ['spine', 'mound', 'mound'], ['srock', 'mound', 'ice']];
    const ITHEMES = [['ice', 'ice', 'shard'], ['ice', 'shard', 'srock'], ['shard', 'shard', 'ice']];
    const CTHEMES = [['rock', 'rock', 'tuft'], ['rock', 'bush', 'tuft', 'rock'], ['rock', 'rock', 'rock'], ['bush', 'tuft', 'rock']];
    const THEMES = [['stack', 'stack', 'stack', 'cloth'], ['cushion', 'cushion', 'cloth', 'stack'], ['blocks', 'ball', 'blocks', 'stack'], ['boxes', 'boxes', 'stack', 'cushion'], ['cloth', 'cushion', 'stack', 'ball']];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1], L = (b.beat - a.beat) * MPB, ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      if (a.beat < DROP - 1 && L >= 4 && r() < 0.6) this.topple(a, L, ux, uz, r() < 0.5 ? 1 : -1);
      for (const side of [1, -1]) {
        let s = -0.6 + r() * 1.6;
        while (s < L + 0.6) {
          const bb = a.beat + s / MPB, zoneN = bb >= SNOW ? 3 : bb >= CANYON ? 2 : bb >= DROP ? 1 : 0, night0 = zoneN === 1;
          const ST = bb >= CAVE && bb < AURORA ? ITHEMES : STHEMES;
          const theme = zoneN === 3 ? ST[Math.floor(r() * ST.length)] : zoneN === 2 ? CTHEMES[Math.floor(r() * CTHEMES.length)] : THEMES[Math.floor(r() * THEMES.length)];
          const n = 2 + Math.floor(r() * 4), span = 1.0 + r() * 2.0;
          for (let i = 0; i < n; i++) {
            const along = s + (r() - 0.5) * span, beat = a.beat + along / MPB; if (beat < -1.6) continue;
            const kind = night0 ? 'pix' : theme[Math.floor(r() * theme.length)], R = RAD[kind];
            const near = HALF + GAP + 0.05 + (i === 0 ? r() * 0.35 : r() * r() * 2.6);
            const lat = side * (near + R), x = a.x + ux * along + uz * lat, z = a.z + uz * along + ux * lat;
            if (!this.fits(x - R, x + R, z - R, z + R, { b0: beat - 4, b1: beat + 4 })) continue;
            this.boxes.push({ x0: x - R * 0.8, x1: x + R * 0.8, z0: z - R * 0.8, z1: z + R * 0.8 });
            element(kind, x, z, r() * 6.28, beat);
          }
          s += span + 0.5 + r() * r() * 4.5;
        }
      }
    }
    const mk = (kind, g, m) => { const list = inst[kind]; if (!list.length) return;
      const im = new THREE.InstancedMesh(g, m, list.length); const col = new THREE.Color();
      list.forEach((o, i) => { im.setMatrixAt(i, o.M); if (o.col !== undefined) im.setColorAt(i, col.set(o.col)); });
      im.castShadow = true; im.receiveShadow = true; this.root.add(im); };
    const canyonMk = (kind, g, m) => { const n0 = this.root.children.length; mk(kind, g, m); for (let i = n0; i < this.root.children.length; i++) { const o = this.root.children[i]; o.visible = false; this.canyonObjs.push(o); } };
    for (let k = 0; k < 3; k++) canyonMk('rock' + k, rockGeo(k), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.92 }));
    const snowMk = (kind, g, m) => { const n0 = this.root.children.length; mk(kind, g, m); for (let i = n0; i < this.root.children.length; i++) { const o = this.root.children[i]; o.visible = false; this.snowObjs.push(o); } };
    const PG = pineGeos();
    snowMk('mound', geo('mound', () => jitterGeo(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.08, 710).scale(1.2, 0.55, 1.0)), flatMat(0xf4f8ff));
    snowMk('sr', rockGeo(2), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }));
    snowMk('cap', geo('snowcap', () => jitterGeo(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.1, 700)).clone().scale(0.85, 0.35, 0.85), flatMat(0xf4f8ff));
    snowMk('pt', PG.tiers, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }));
    snowMk('ps', PG.snow, flatMat(0xf4f8ff));
    snowMk('pk', PG.trunk, flatMat(0x5b4537));
    snowMk('ice', geo('icechunk', () => jitterGeo(new THREE.IcosahedronGeometry(0.7, 0), 0.2, 720)), iceMat(0.35, 0.8));
    snowMk('shard', crystalGeo(2), iceMat(0.7, 0.85));
    canyonMk('tuft', tuftGeo(), flatMat(0x7f9a4e));
    canyonMk('bush', clumpGeo(1), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85 }));
    const BG = bookGeos(), XG = boxGeos();
    mk('book', BG.cover, new THREE.MeshStandardMaterial({ roughness: 0.75 }));
    mk('pages', BG.pages, mat(COL.cream));
    mk('cushion', pillowGeo(1.6, 0.62, 1.6), new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    mk('button', geo('btn', () => new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.55, 1).translate(0, 0.305, 0)), mat(COL.rose));
    mk('box', XG.body, new THREE.MeshStandardMaterial({ roughness: 0.85 }));
    mk('lid', XG.lid, new THREE.MeshStandardMaterial({ roughness: 0.8 }));
    mk('label', XG.label, mat(0xf7f3ee));
    mk('block', rboxLite(0.75, 0.75, 0.75, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.55 }));
    for (let k = 0; k < 4; k++) mk('d' + k, blockDecalGeo(), new THREE.MeshStandardMaterial({ map: letterTex(k), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    mk('ball', ballGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
    mk('cloth', pillowGeo(1.3, 0.2, 0.95, 0.15, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    const cubeM = this.pixCubeMat = new THREE.MeshStandardMaterial({ color: 0xdff8ff, emissive: COL.pixel, emissiveIntensity: 1.0, roughness: 0.3 });
    const cube = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.05), cubeM, Math.max(1, cubes.length));
    cube.castShadow = true; cube.receiveShadow = true; this.root.add(cube);
    this.pileSet = { cubes, cube };
  }
  topple(a, L, ux, uz, side) {
    const r = this.r, s = L * (0.3 + r() * 0.4), beat = a.beat + s / MPB;
    const ox = uz * side, oz = ux * side, D = 1.0, near = HALF + GAP + 0.5;
    const cx = a.x + ux * s + ox * (near + D / 2), cz = a.z + uz * s + oz * (near + D / 2);
    const n = 5 + Math.floor(r() * 3), H = n * 0.26;
    if (!this.fits(cx - 0.9, cx + 0.9, cz - 0.9, cz + 0.9, { b0: beat - 4, b1: beat + 4 })) return;
    if (!this.fits(Math.min(cx, cx + ox * (H + 0.6)) - 0.8, Math.max(cx, cx + ox * (H + 0.6)) + 0.8, Math.min(cz, cz + oz * (H + 0.6)) - 0.8, Math.max(cz, cz + oz * (H + 0.6)) + 0.8, { b0: beat - 4, b1: beat + 4 })) return;
    const pivot = new THREE.Group(); pivot.position.set(cx + ox * D / 2, 0, cz + oz * D / 2); this.root.add(pivot);
    for (let i = 0; i < n; i++) {
      const bg = bookGeos(), b = mesh(bg.cover, mat(BOOKS[Math.floor(r() * BOOKS.length)]), -ox * D / 2 + (r() - 0.5) * 0.12, 0.13 + i * 0.26, -oz * D / 2 + (r() - 0.5) * 0.12);
      b.add(mesh(bg.pages, mat(COL.cream), 0, 0, 0));
      b.rotation.y = (ux ? 0 : Math.PI / 2) + (r() - 0.5) * 0.35; pivot.add(b);
    }
    this.boxes.push({ x0: cx - 0.9, x1: cx + 0.9, z0: cz - 0.9, z1: cz + 0.9 });
    // tip outward: about the road's direction, the top moving away from the road
    const ax = new THREE.Vector3(ux, 0, uz), sign = Math.sign((uz * 0 - 0 * 1) * ox + (ux * 1 - uz * 0) * oz - (uz * 1) * ox) || 1;
    const cross = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 1, 0));
    const dir = Math.sign(cross.x * ox + cross.z * oz) || sign;
    this.at(beat - 0.8, (instant) => {
      const end = 1.32 * dir;
      if (instant) { pivot.quaternion.setFromAxisAngle(ax, end); return; }
      tween(0.42, k => { const t = k < 0.85 ? (k / 0.85) ** 2 : 1 - Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.05; pivot.quaternion.setFromAxisAngle(ax, end * t); });
    });
    this.topples++;
  }
  pileUpdate(beat, all = false) {
    const { cubes, cube } = this.pileSet, M = new THREE.Matrix4(), Ry = new THREE.Matrix4(), S = new THREE.Matrix4(), RISE = 0.7;
    let dirty = false;
    cubes.forEach((c, i) => {
      const p = (beat - c.when) / RISE;
      if (!all && (p < -0.2 || p > 1.4) && c.done === (p > 1.4)) return;
      c.done = p > 1.4;
      const k = clamp(p, 0, 1), y = -c.S * 1.3 * (1 - ease.back(k)), s = p <= 0 ? 0.0001 : c.S;
      M.makeTranslation(c.x, c.y + y + c.S / 2, c.z).multiply(Ry.makeRotationY(c.ry)).multiply(S.makeScale(s, s, s));
      cube.setMatrixAt(i, M); dirty = true;
    });
    if (dirty) cube.instanceMatrix.needsUpdate = true;
  }
  furnish() {
    const mid = this.midline(), r = this.r, PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const makers = [makeDeskCorner, makeReadingNook, makeBigPlant, makeToyPile, makeReadingNook, makeBigPlant, makeDeskCorner, makeToyPile];
    this.vignettes = [];
    let i = 0, acc = 2, side = 1;
    for (const m of mid) {
      if (m.beat > DROP + 6) break;
      if ((acc += 1) < 7) continue;
      acc = r() * 2;
      const make = makers[i % makers.length];
      let done = false;
      for (const lat of [8.4, 9.4, 7.6, 10.2]) for (const along of [0, 2, -2]) {
        if (done) break;
        const p = make(r), x = m.x + PX * side * lat + Math.SQRT1_2 * along, z = m.z + PZ * side * lat + Math.SQRT1_2 * along;
        const ry = side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25;           // face the road
        if (this.put(p, x, z, ry, { gap: 1.4 })) { this.vignettes.push({ g: p.g, beat: m.beat, H: p.h, x, z }); i++; done = true; }
      }
      side = -side;
    }
    this.clusters();
  }
  // small groups (never single things) in the band between the road and the room's corners
  clusters() {
    const mid = this.midline(), r = this.r, PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const kinds = [['books', 'cushion'], ['flower', 'books', 'books'], ['lamp', 'cushion'], ['books', 'books', 'flower'], ['cushion', 'cushion', 'books']];
    let acc = 0, side = -1, n = 0;
    for (const m of mid) {
      if (m.beat > DROP + 1) break;
      if ((acc += 1) < 5) continue;
      acc = r() * 1.5; side = -side;
      const set = kinds[n++ % kinds.length], lat = 4.6 + r() * 1.6;
      const cx = m.x + PX * side * lat, cz = m.z + PZ * side * lat;
      set.forEach((kind, j) => {
        const p = this.make(kind), a = j * 2.1 + r(), d = j === 0 ? 0 : 1.3 + r() * 0.5;
        for (let t = 0; t < 3; t++) if (this.put(p, cx + Math.cos(a + t) * d, cz + Math.sin(a + t) * d, Math.floor(r() * 4) * Math.PI / 2, { gap: 1.0 })) break;
      });
    }
  }
  // ------------------------------------------------------------ bars 25-32: the golden tree in the snow, the icicle cave, the aurora
  snowSet() {
    const mid = this.midline(), r = rng(2525), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, show = [];
    let acc = 0;
    for (const m of mid) {
      if (m.beat < SNOW - 0.5) continue; if (m.beat > this.endBeat - 2) break;
      if ((acc += 1) < 3.6) continue; acc = r() * 1.4;
      for (const side of [1, -1]) {
        const lat = 9 + r() * 7, x = m.x + PX * side * lat + (r() - 0.5) * 2, z = m.z + PZ * side * lat + (r() - 0.5) * 2;
        if (distToPath(this.P, x, z) < 6.5) continue;
        if (m.beat < CAVE || m.beat >= AURORA) {
          // snow field: stands of pines, and soft white hills further out
          const p = makePine(r, 1.4 + r() * 1.1); p.g.position.set(x, 0, z); this.root.add(p.g); show.push(p.g);
          if (r() < 0.5) { const p2 = makePine(r, 1.0 + r() * 0.6); p2.g.position.set(x + (r() - 0.5) * 3.5, 0, z + (r() - 0.5) * 3.5); this.root.add(p2.g); show.push(p2.g); }
          if (r() < 0.6) { const hill = mesh(geo('hill', () => jitterGeo(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.06, 730)), flatMat(0xf1f5fc), x + PX * side * 6, 0, z + PZ * side * 6);
            hill.scale.set(5 + r() * 5, 2 + r() * 3, 5 + r() * 5); this.root.add(hill); show.push(hill); }
        } else {
          // the cave: walls of ice on both sides, cropped by the picture
          const slab = mesh(geo('iceslab' + (acc > 0.7 ? 1 : 0), () => jitterGeo(new THREE.BoxGeometry(1, 1, 1, 2, 3, 2), 0.16, 740 + (acc > 0.7 ? 1 : 0))), this.iceWallMat || (this.iceWallMat = iceMat(0.3, 0.72)), x, 0, z);
          const H = 7 + r() * 8; slab.scale.set(3 + r() * 3, H, 3 + r() * 3); slab.position.y = H / 2 - 0.5; slab.rotation.y = r() * 1.5; slab.castShadow = false;
          this.root.add(slab); show.push(slab);
        }
      }
      // in the cave, icicles hang over both sides of the way, glowing (the nearest layer)
      if (m.beat >= CAVE && m.beat < AURORA && r() < 0.8) for (const side of [1, -1]) {
        const lat = 3 + r() * 5, x = m.x + PX * side * lat, z = m.z + PZ * side * lat, L = 2 + r() * 4.5;
        const ic = mesh(geo('icicle', () => new THREE.ConeGeometry(0.35, 1, 6, 1).rotateX(Math.PI)), this.icicleMat || (this.icicleMat = iceMat(0.9, 0.85)), x, 11.5 - L / 2, z, false);
        ic.scale.set(0.8 + r() * 0.8, L, 0.8 + r() * 0.8); this.root.add(ic); show.push(ic);
      }
    }
    // the aurora: tall green curtains far off on both sides, waving
    const curtains = this.curtains = [];
    const ctex = canvasTex(64, 256, (g, W, H) => { const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(120,255,190,0)'); gr.addColorStop(0.15, 'rgba(120,255,190,.9)');
      gr.addColorStop(0.55, 'rgba(90,220,255,.45)'); gr.addColorStop(1, 'rgba(160,120,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
    for (let i = 0; i < 6; i++) {
      const b = AURORA + 1 + i * 3, p = this.posAt(b), side = i % 2 ? 1 : -1, lat = 19 + (i % 3) * 5;
      const geoC = new THREE.PlaneGeometry(70, 46, 24, 1); geoC.translate(0, 30, 0);
      const c = new THREE.Mesh(geoC, new THREE.MeshBasicMaterial({ map: ctex, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      c.position.set(p.x + PX * side * lat, 0, p.z + PZ * side * lat); c.rotation.y = Math.PI / 4 + (r() - 0.5) * 0.6;
      c.userData.base = Float32Array.from(geoC.attributes.position.array); c.userData.ph = r() * 6;
      c.visible = false; this.root.add(c); curtains.push(c);
    }
    this.at(AURORA - 2, () => curtains.forEach(c => { c.visible = true; }));
    // snow falling around the line
    const n = this.low ? 300 : 650, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = r() * 16; pos[i * 3 + 2] = (r() - 0.5) * 40; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowfall = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, map: glowTex(), transparent: true, opacity: 0.9, depthWrite: false }));
    this.snowfall.frustumCulled = false; this.snowfall.visible = false; this.root.add(this.snowfall);
    for (const o of show) { o.visible = false; this.snowObjs.push(o); }
    this.at(SNOW, (instant) => {
      for (const o of this.snowObjs) o.visible = true;
      this.snowfall.visible = true;
      if (instant) return;
      const h = this.posAt(SNOW);
      for (const o of show) { const d = Math.hypot(o.position.x - h.x, o.position.z - h.z), sy = o.scale.y; o.scale.y = 0.001;
        tween(0.5, k => { o.scale.y = Math.max(0.001, sy * ease.back(k)); }, Math.min(1.2, d / 60)); }
    });
  }
  snowUpdate(beat, dt, head) {
    if (this.snowfall && this.snowfall.visible) {
      const a = this.snowfall.geometry.attributes.position.array, fall = beat >= CAVE && beat < AURORA ? 0.4 : 2.2;
      for (let i = 0; i < a.length; i += 3) {
        a[i + 1] -= dt * fall; a[i] += Math.sin(this.t * 0.7 + i) * dt * 0.3;
        if (a[i + 1] < 0) a[i + 1] += 16;
        const dx = a[i] - head.x, dz = a[i + 2] - head.z;
        if (dx > 20) a[i] -= 40; if (dx < -20) a[i] += 40; if (dz > 20) a[i + 2] -= 40; if (dz < -20) a[i + 2] += 40;
      }
      this.snowfall.geometry.attributes.position.needsUpdate = true;
      this.snowfall.material.color.set(beat >= CAVE && beat < AURORA ? 0x9ff3ff : 0xffffff);
    }
    if (this.snowMat) this.snowMat.color.set(beat >= CAVE && beat < AURORA ? 0x7fb6d0 : beat >= AURORA ? 0x9fc8d8 : 0xffffff);
    if (beat >= CAVE && beat < AURORA && this.icicleMat) this.icicleMat.emissiveIntensity = 0.7 + 1.0 * Math.exp(-(beat - Math.floor(beat)) * 5);
    if (this.curtains && beat >= AURORA - 2) for (const c of this.curtains) {
      const p = c.geometry.attributes.position, b0 = c.userData.base;
      for (let i = 0; i < p.count; i++) p.array[i * 3 + 2] = b0[i * 3 + 2] + Math.sin(b0[i * 3] * 0.08 + this.t * 0.9 + c.userData.ph) * 4;
      p.needsUpdate = true; c.material.opacity = 0.55 + 0.25 * Math.sin(this.t * 0.7 + c.userData.ph);
    }
  }
  // ------------------------------------------------------------ the canyon (bars 17-24)
  // the big tree: its crown shades the road where the memory lies (gem 3). Placed before anything else is.
  placeBigTree() {
    const r = rng(4242), gb = 91.17, gp = this.posAt(gb), P = this.P;
    const seg = P.findIndex((p, i) => i < P.length - 1 && P[i + 1].beat > gb), dir = P[Math.max(0, seg)].dir;
    for (const lat of [7, -7, 8.5, -8.5, 10, -10, 12, -12]) for (const along of [0, 3, -3]) {
      const t = makeTree(r, true), x = gp.x + (dir === 'A' ? along : lat), z = gp.z + (dir === 'A' ? lat : along);
      if (this.put(t, x, z, r() * 6, { gap: 1.8 })) { this.bigTree = t; this.trees.push(t); break; }
    }
    // where it will stand again: beside the way a few beats into the snow, its leaves gone gold
    const gb2 = 100, gq = this.posAt(gb2), seg2 = P.findIndex((p, i) => i < P.length - 1 && P[i + 1].beat > gb2), dir2 = P[Math.max(0, seg2)].dir;
    for (const lat of [8, -8, 9.5, -9.5, 11, -11]) for (const along of [0, 3, -3]) {
      const t = makeTree(r, true, GOLDS), x = gq.x + (dir2 === 'A' ? along : lat), z = gq.z + (dir2 === 'A' ? lat : along);
      if (this.put(t, x, z, r() * 6, { gap: 1.8 })) { this.goldTree = t; this.trees.push(t); t.g.visible = false; return; }
    }
  }
  canyonSet() {
    const mid = this.midline(), r = rng(1717), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, grow = [];
    // cliffs: layered red rock on both sides, cropped by the picture
    let acc = 0;
    for (const m of mid) {
      if (m.beat < CANYON - 1) continue; if (m.beat > SNOW + 1) break;
      if ((acc += 1) < 4.5) continue; acc = r() * 1.5;
      for (const side of [1, -1]) {
        const lat = 14 + r() * 4, x = m.x + PX * side * lat, z = m.z + PZ * side * lat;
        if (distToPath(this.P, x, z) < 9) continue;
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 4 + (r() - 0.5) * 0.35;
        let y = 0; const n = 3 + Math.floor(r() * 3), W = 6 + r() * 3, Dd = 5 + r() * 2;
        for (let i = 0; i < n; i++) {
          const h = 2.4 + r() * 3.4, w = W * (1 - i * 0.07) * (0.9 + r() * 0.2), d = Dd * (1 - i * 0.05);
          const blk = mesh(geo('cliffb' + (i % 4), () => jitterGeo(new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), 0.14, 300 + i)), flatMat(ROCKC[(i * 2 + Math.floor(r() * 2)) % ROCKC.length]), (r() - 0.5) * 0.9, y + h / 2, (r() - 0.5) * 0.9);
          blk.scale.set(w, h, d); blk.castShadow = false; g.add(blk); y += h * 0.96;
        }
        this.root.add(g); grow.push(g);
      }
    }
    // a few green trees beside the way
    let side = 1; acc = 6;
    for (const m of mid) {
      if (m.beat < CANYON + 1) continue; if (m.beat > SNOW - 2) break;
      if ((acc += 1) < 13) continue; acc = r() * 4;
      for (const lat of [7, 8.5, 10]) { const t = makeTree(r); if (this.put(t, m.x + PX * side * lat, m.z + PZ * side * lat, r() * 6, { gap: 1.6 })) { grow.push(t.g); this.trees.push(t); break; } }
      side = -side;
    }
    if (this.bigTree) grow.push(this.bigTree.g);
    for (const g of grow) { g.visible = false; this.canyonObjs.push(g); }
    // the cut on bar 17: the canyon appears, rocks and trees grow up out of the sand
    this.at(CANYON, (instant) => {
      const h = this.posAt(CANYON);
      for (const o of this.canyonObjs) o.visible = true;
      if (instant) return;
      for (const g of grow) {
        const d = Math.hypot(g.position.x - h.x, g.position.z - h.z), sy = g.scale.y;
        g.scale.y = 0.001;
        tween(0.5, k => { g.scale.y = Math.max(0.001, sy * ease.back(k)); }, Math.min(1.2, d / 60));
      }
    });
    // end of bar 24: the big tree breaks into cyan pixels and blows away (as in the film)
    if (this.bigTree) this.at(92.75, (instant) => this.treeToPixels(instant));      // just after the line passes under it, still in view
  }
  // the big tree is digitised: it breaks into cyan pixels, the pixels stream forward along the way,
  // and the tree builds itself again ahead, golden, in the snow (bar 25)
  treeToPixels(instant) {
    const t = this.bigTree, gt = this.goldTree; t.g.visible = false;
    if (instant) { if (gt) gt.g.visible = true; return; }
    const r = rng(5), pieces = [], wp = new THREE.Vector3();
    t.canopy.children.forEach(c => { c.getWorldPosition(wp); for (let k = 0; k < 4; k++) pieces.push({ x: wp.x + (r() - 0.5) * 3, y: wp.y + (r() - 0.5) * 2, z: wp.z + (r() - 0.5) * 3, s: 0.22 + r() * 0.35 }); });
    for (let k = 0; k < 14; k++) pieces.push({ x: t.g.position.x + (r() - 0.5), y: r() * t.H, z: t.g.position.z + (r() - 0.5), s: 0.2 + r() * 0.3 });
    // targets: inside the golden tree's crown and trunk
    const tgt = gt ? gt.g.position : this.posAt(100);
    pieces.forEach(p => {
      const a = r() * 6.28, d = Math.sqrt(r()) * 6, up = r() < 0.8;
      p.tx = tgt.x + (up ? Math.cos(a) * d : (r() - 0.5)); p.ty = up ? 10 + (r() - 0.3) * 2.4 : r() * 10; p.tz = tgt.z + (up ? Math.sin(a) * d : (r() - 0.5));
      p.cx = (p.x + p.tx) / 2 + (r() - 0.5) * 8; p.cy = Math.max(p.y, p.ty) + 8 + r() * 6; p.cz = (p.z + p.tz) / 2 + (r() - 0.5) * 8;
      p.d = r() * 0.5; p.rot = r() * 3;
    });
    const im = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.05), new THREE.MeshStandardMaterial({ color: 0xdff8ff, emissive: COL.pixel, emissiveIntensity: 0.8 }), pieces.length);
    im.frustumCulled = false; this.root.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), FLY = 1.7;
    tween(FLY + 0.6, k => {
      const tt0 = k * (FLY + 0.6);
      pieces.forEach((p, i) => {
        const u = clamp((tt0 - p.d) / FLY, 0, 1), w = ease.inOut(u), a = 1 - w, b2 = w;
        v.set(a * a * p.x + 2 * a * b2 * p.cx + b2 * b2 * p.tx, a * a * p.y + 2 * a * b2 * p.cy + b2 * b2 * p.ty, a * a * p.z + 2 * a * b2 * p.cz + b2 * b2 * p.tz);
        e.set(p.rot + u * 6, p.rot + u * 4, 0); q.setFromEuler(e);
        M.compose(v, q, sc.setScalar(Math.max(0.001, p.s * (1 - 0.4 * Math.sin(Math.PI * u)) * (u >= 1 ? Math.max(0, 1 - (tt0 - p.d - FLY) / 0.4) : 1)))); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
      if (k >= 1) this.root.remove(im);
    });
    // the golden tree builds up as the pixels arrive
    if (gt) tween(0.7, k => { gt.g.visible = true; gt.g.scale.setScalar(Math.max(0.001, ease.back(k))); }, FLY * 0.75);
  }
  // ------------------------------------------------------------ the night half (bars 9-16): the dream builds itself
  // floor chunks far from the road drop into the starry dark on the drop, nearest first
  dropTiles() {
    const h = this.posAt(DROP), list = (this.holeCells || []).filter(c => Math.hypot(c.x - h.x, c.z - h.z) < 75);
    if (!list.length) return;
    const im = new THREE.InstancedMesh(rboxLite(CELL * 0.98, 0.45, CELL * 0.98, 0.04), new THREE.MeshStandardMaterial({ map: woodTex(), color: 0x6f75a8, roughness: 0.7 }), list.length);
    im.frustumCulled = false; im.receiveShadow = true; this.root.add(im);
    const r = rng(12), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const P = list.map(c => ({ ...c, d: Math.hypot(c.x - h.x, c.z - h.z) / 26 + r() * 0.25, rx: (r() - 0.5) * 3, rz: (r() - 0.5) * 3 }));
    tween(5, k => {
      const t = k * 5;
      P.forEach((c, i) => {
        const tt = Math.max(0, t - c.d), a = tt < 1.8 ? 1 : Math.max(0, 1 - (tt - 1.8) / 0.8);
        e.set(c.rx * tt, 0, c.rz * tt); q.setFromEuler(e);
        M.compose(v.set(c.x, -0.23 - 6 * tt * tt, c.z), q, sc.setScalar(Math.max(0.001, a))); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
      if (k >= 1) this.root.remove(im);
    });
  }
  // on both sides, towers of glowing cubes stack themselves up on the half-beat; a few cubes glow amber like lit windows
  nightTowers() {
    const mid = this.midline(), r = rng(808), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, white = [], amber = [];
    let acc = 0;
    for (const m of mid) {
      if (m.beat < DROP - 1 || m.beat > CANYON - 2) continue;
      if ((acc += 1) < 3.4) continue; acc = r() * 1.6;
      for (const side of [1, -1]) {
        if (r() < 0.2) continue;
        const lat = 8 + r() * 7, S = 1.0 + r() * 1.0, n = 3 + Math.floor(r() * 8);
        const x = m.x + PX * side * lat + (r() - 0.5) * 2.5, z = m.z + PZ * side * lat + (r() - 0.5) * 2.5, hh = S * 0.62;
        if (!this.fits(x - hh, x + hh, z - hh, z + hh, { gap: 2.4 })) continue;
        this.boxes.push({ x0: x - hh, x1: x + hh, z0: z - hh, z1: z + hh });
        const start = Math.max(DROP + 0.25 + r() * 0.75, m.beat - 4 + r() * 0.5), ry = (r() - 0.5) * 0.4;
        let y = 0;
        for (let i = 0; i < n; i++) {
          const sz = S * (1 - 0.035 * i) * (0.9 + r() * 0.15);
          (r() < 0.15 ? amber : white).push({ x: x + (r() - 0.5) * 0.14, z: z + (r() - 0.5) * 0.14, y: y + sz / 2, s: sz, ry: ry + (r() - 0.5) * 0.25, land: start + i * 0.5 });
          y += sz;
        }
      }
    }
    const mw = new THREE.MeshStandardMaterial({ color: 0xdff8ff, emissive: COL.pixel, emissiveIntensity: 0.8, roughness: 0.3 });
    const ma = new THREE.MeshStandardMaterial({ color: 0xffe6c4, emissive: COL.amber, emissiveIntensity: 1.2, roughness: 0.35 });
    const imW = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.05), mw, Math.max(1, white.length));
    const imA = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.05), ma, Math.max(1, amber.length));
    for (const im of [imW, imA]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; this.root.add(im); }
    this.towerSet = { white, amber, imW, imA, mw, ma };
  }
  towerUpdate(beat, all = false) {
    const T = this.towerSet, M = new THREE.Matrix4(), Ry = new THREE.Matrix4(), S = new THREE.Matrix4(), DUR = 0.35;
    for (const [list, im] of [[T.white, T.imW], [T.amber, T.imA]]) {
      let dirty = false;
      list.forEach((c, i) => {
        const p = (beat - (c.land - DUR)) / DUR;
        if (!all && (p < -0.3 || p > 1.6) && c.done === (p > 1.6)) return;
        c.done = p > 1.6;
        const vis = p > 0, y = c.y + (vis ? 8 * (1 - ease.bounce(clamp(p, 0, 1))) : 0), s = vis ? c.s : 0.0001;
        M.makeTranslation(c.x, y, c.z).multiply(Ry.makeRotationY(c.ry)).multiply(S.makeScale(s, s, s));
        im.setMatrixAt(i, M); dirty = true;
      });
      if (dirty) im.instanceMatrix.needsUpdate = true;
    }
  }
  // strings of tiny star lights across the dark, high up: the nearest layer at night
  nightStrings() {
    const mid = this.midline(), r = rng(99), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, bulbs = [], objs = [];
    const lineMat = new THREE.LineBasicMaterial({ color: 0x8d93c9, transparent: true, opacity: 0.45 });
    let acc = 6;
    for (const m of mid) {
      if (m.beat < DROP + 1) continue; if (m.beat > CANYON - 3) break;
      if ((acc += 1) < 12) continue; acc = r() * 4;
      const n = 34, pts = [], tilt = (r() - 0.5) * 4;
      for (let k = 0; k <= n; k++) { const u = k / n, lat = lerp(-12.5, 12.5, u), sag = 2.6 * Math.sin(Math.PI * u);
        pts.push(new THREE.Vector3(m.x + PX * lat + tilt * u * 0.3, 8.8 - sag + (u - 0.5) * 0.8, m.z + PZ * lat - tilt * u * 0.3)); }
      objs.push(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
      for (let k = 1; k < n; k++) bulbs.push(pts[k].clone().setY(pts[k].y - 0.12));
    }
    const bm = new THREE.InstancedMesh(sphere(8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd7f7ff, emissiveIntensity: 2.6 }), Math.max(1, bulbs.length));
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(0.1, 0.1, 0.1);
    bulbs.forEach((p, k) => { M.compose(p, q, one); bm.setMatrixAt(k, M); });
    objs.push(bm);
    for (const o of objs) { o.visible = false; this.root.add(o); }
    this.at(DROP + 0.5, () => objs.forEach(o => { o.visible = true; }));
  }
  // far ahead, a pillar of light: where the dream is going (the canyon's light pillar comes next)
  pillar() {
    const p = this.posAt(this.endBeat - 2.5);
    const tex = canvasTex(32, 256, (c, W, H) => { const g = c.createLinearGradient(0, H, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    const m1 = new THREE.MeshBasicMaterial({ map: tex, color: 0xbff6ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const m2 = m1.clone(); m2.opacity = 0.75;
    const g = new THREE.Group(); g.position.set(p.x + 7, 0, p.z + 7);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 150, 28, 1, true), m1); outer.position.y = 75; g.add(outer);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 150, 20, 1, true), m2); inner.position.y = 75; g.add(inner);
    const base = glow(0xbff6ff, 26, 0.85); base.position.y = 1.5; base.material.fog = false; g.add(base);
    g.visible = false; this.root.add(g); this.pillarMats = [m1, m2];
    this.at(DROP, () => { g.visible = true; });
  }
  highLamps() {             // a second row of amber lamps hanging high, close to the camera
    const mid = this.midline(), r = rng(66), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    let acc = 3;
    for (const m of mid) {
      if (m.beat < DROP) continue; if (m.beat > CANYON - 2) break;
      if ((acc += 1) < 7) continue; acc = r() * 3;
      const side = r() < 0.5 ? 1 : -1, lat = side * (3 + r() * 5);
      const p = makePendant(r, 7 + r() * 2.2);
      if (!this.put(p, m.x + PX * lat, m.z + PZ * lat, 0, { floor: false, gap: 1.0 })) continue;
      this.nightPend.push(p); p.g.visible = false;
      this.at(Math.max(DROP, m.beat - 3), (instant) => { p.g.visible = true; if (instant) return;
        const y = p.swing.position.y; tween(0.7, k2 => { p.swing.position.y = y + 10 * (1 - ease.bounce(k2)); }); });
    }
  }
  nightLamps() {
    const P = this.P, r = this.r;
    this.nightPend = [];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1]; if (b.beat <= DROP) continue;
      const L = (b.beat - a.beat) * MPB; if (L < 4 || a.beat >= CANYON - 1.5) continue;
      const ux = a.dir === 'A' ? 1 : 0, uz = a.dir === 'B' ? 1 : 0, side = r() < 0.5 ? 1 : -1, s = L * (0.3 + r() * 0.4);
      const lat = side * (2.4 + r() * 2.8);
      const p = makePendant(r, 4.2 + r() * 1.2);
      if (!this.put(p, a.x + ux * s + uz * lat, a.z + uz * s + ux * lat, 0, { floor: false, gap: 1.2 })) continue;
      this.nightPend.push(p);
      p.g.visible = false;
      const when = Math.max(DROP, a.beat - 2.5);
      this.at(when, (instant) => {
        p.g.visible = true; if (instant) return;
        const y = p.swing.position.y; tween(0.6, k2 => { p.swing.position.y = y + 9 * (1 - ease.bounce(k2)); });
      });
    }
  }

  // ------------------------------------------------------------ playing
  skipTo(beat) {            // a run that starts later: everything before it has already happened
    if (this.pileSet) this.pileUpdate(beat, true);
    if (this.towerSet) this.towerUpdate(beat, true);
    while (this.ev < this.events.length && this.events[this.ev].beat <= beat) this.events[this.ev++].fn(true);
    this.lastBeat = beat;
  }
  // the tap on corner k landed: its piece answers, the floor rings
  react(k) {
    const P = this.P, c = P[k], p = this.cornerProp.get(k);
    if (p) p.react();
    else {                    // nothing stands at this corner: the nearest thing answers instead
      let best = null, bd = 9; for (const q of this.props) { if (!q.box) continue; const d = Math.hypot((q.box.x0 + q.box.x1) / 2 - c.x, (q.box.z0 + q.box.z1) / 2 - c.z); if (d < bd) { bd = d; best = q; } }
      if (best) best.react();
    }
    if (this.bear && c.beat >= 9.5 && c.beat <= 18) this.bear.react();
    if (Math.abs(c.beat - 20) < 0.01 && this.table) this.table.react();
    if (c.beat >= DROP) for (const q of this.nightPend || []) {
      const d = Math.hypot(q.g.position.x - c.x, q.g.position.z - c.z); if (d < 14 && q.g.visible) q.react();
    }
    this.ripple(c.x, c.z, c.beat >= DROP);
  }
  ripple(x, z, night) {
    const g = geo('ring', () => new THREE.RingGeometry(0.82, 1.0, 48));
    const m = new THREE.MeshBasicMaterial({ color: night ? 0xaef4ff : 0xfff0dc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.03, z); this.root.add(o);
    tween(0.7, k => { const s = 0.6 + 2.6 * ease.out(k); o.scale.set(s, s, s); m.opacity = 0.85 * (1 - k); if (k >= 1) { this.root.remove(o); m.dispose(); } });
  }
  takeGem(gm) {
    if (gm.taken) return; gm.taken = true;
    const y = gm.c.position.y;
    tween(0.6, k => { gm.c.position.y = y + 2.5 * ease.out(k); gm.c.scale.setScalar(Math.max(0.001, (1 - k) * 1.6)); gm.h.material.opacity = 0.7 + 1.5 * Math.sin(Math.PI * k); gm.h.scale.setScalar(3.6 + 6 * k); if (k >= 1) gm.g.visible = false; });
  }
  // a tree crown between the camera and the line fades to a ghost, so the line is never hidden
  fadeCrowns(dt, head, cam) {
    if (!cam || !this.trees.length) return;
    const c = new THREE.Vector3(), h = new THREE.Vector3(head.x, 0.4, head.z), seg = new THREE.Vector3(), tmp = new THREE.Vector3();
    seg.subVectors(cam, h); const L2 = seg.lengthSq();
    for (const t of this.trees) {
      if (!t.g.visible) continue;
      t.canopy.getWorldPosition(c);
      const k = clamp(tmp.subVectors(c, h).dot(seg) / L2, 0, 1), d = tmp.copy(h).addScaledVector(seg, k).distanceTo(c);
      const want = d < t.crown ? 0.04 : 1;
      t.op += (want - t.op) * Math.min(1, dt * 8);
      for (const m of t.mats) { m.opacity = t.op; m.depthWrite = t.op > 0.6; }
      t.canopy.visible = t.op > 0.07;
    }
  }
  update(beat, dt, head, cam) {
    this.fadeCrowns(dt, head, cam);
    this.t += dt;
    while (this.ev < this.events.length && this.events[this.ev].beat <= beat) this.events[this.ev++].fn(false);
    const L = this.palette(beat);
    this.sun.color.copy(L.sunC); this.sun.intensity = L.sunI;
    this.hemi.color.copy(L.hs); this.hemi.groundColor.copy(L.hg); this.hemi.intensity = L.hi;
    const sx = beat < DROP ? -16 : beat < CANYON ? -8 : beat < SNOW ? -20 : beat < CAVE ? -28 : beat < AURORA ? -4 : 10, sz = beat < DROP ? -26 : beat < CANYON ? 14 : beat < SNOW ? -6 : beat < CAVE ? 6 : beat < AURORA ? -4 : -20;       // low morning sun; high moon at night
    this.sun.position.set(head.x + sx, 34, head.z + sz); this.sun.target.position.set(head.x, 0, head.z);
    this.pool.intensity = L.pool; this.pool.position.set(head.x + 2, 5.5, head.z + 2);
    this.floorMat.color.set(L.night ? 0x6f75a8 : 0xf8efea);
    for (const c of this.clouds) { c.material.color.copy(L.cloudC); c.material.opacity = L.cloudO; c.position.x += dt * 0.6; }
    this.stars.material.opacity = (L.night || L.aurora) * 0.9;
    if (this.windowLight) this.windowLight.opacity = L.night ? 0 : 0.22 * clamp((DROP - beat) / 6, 0.3, 1);
    for (const u of this.updaters) u.update(this.t, dt);
    for (const gm of this.gems) if (!gm.taken) { gm.c.rotation.y += dt * 1.6; gm.c.position.y = 1.35 + Math.sin(this.t * 2.2) * 0.15; }
    if (this.bear && this.bear.head) {    // the bear's head follows the line
      const b = this.bear, wx = head.x - b.g.position.x, wz = head.z - b.g.position.z, d = Math.hypot(wx, wz);
      const want = d < 26 ? clamp(Math.atan2(wx, wz), -1.0, 1.0) : 0;
      b.head.rotation.y += (want - b.head.rotation.y) * Math.min(1, dt * 4);
    }
    this.pileUpdate(beat);
    if (this.towerSet) this.towerUpdate(beat);
    if (beat >= DROP && beat < CANYON) {    // the night breathes on the beat
      const pulse = Math.exp(-(beat - Math.floor(beat)) * 5);
      this.pixCubeMat.emissiveIntensity = 0.8 + 0.7 * pulse;
      if (this.towerSet) { this.towerSet.mw.emissiveIntensity = 0.55 + 0.9 * pulse; this.towerSet.ma.emissiveIntensity = 0.9 + 1.2 * pulse; }
      if (this.nightTiles) this.nightTiles.material.opacity = 0.45 + 0.5 * pulse;
      if (this.pillarMats) { this.pillarMats[0].opacity = 0.3 + 0.2 * pulse; this.pillarMats[1].opacity = 0.65 + 0.3 * pulse; }
    }
    if (this.dust && this.dust.visible) {
      const p = this.dust.geometry.attributes.position, a = p.array;
      for (let i = 0; i < a.length; i += 3) {
        a[i + 1] += dt * 0.25; a[i] += Math.sin(this.t * 0.5 + i) * dt * 0.1;
        let dx = a[i] - head.x, dz = a[i + 2] - head.z;
        if (dx > 15) a[i] -= 30; if (dx < -15) a[i] += 30; if (dz > 15) a[i + 2] -= 30; if (dz < -15) a[i + 2] += 30;
        if (a[i + 1] > 9.5) a[i + 1] = 0.5;
      }
      p.needsUpdate = true;
    }
    this.snowUpdate(beat, dt, head);
    this.pixels(beat, dt, head);
    this.lastBeat = beat;
    return L;
  }
  // night: pixels peel off the room's edge near the line and float up
  pixels(beat, dt, head) {
    const im = this.pix; if (beat < DROP || beat >= CANYON) { im.count = 0; return; }
    const near = this.edgeCells.filter(c => Math.abs(c.x - head.x) < 34 && Math.abs(c.z - head.z) < 34);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    let n = 0;
    for (const p of this.pixSeeds) {
      p.t += dt;
      if (!p.cell || p.t > p.life) {
        if (!near.length) continue;
        p.cell = near[Math.floor(Math.random() * near.length)]; p.t = 0; p.life = 2 + Math.random() * 3; p.s = 0.4 + Math.random() * 0.9;
        p.ox = (Math.random() - 0.5) * 1.6; p.oz = (Math.random() - 0.5) * 1.6; p.sp = 0.8 + Math.random() * 1.8; p.rot = Math.random() * 3;
      }
      const k = p.t / p.life, a = Math.sin(Math.PI * Math.min(1, k)) ;
      v.set(p.cell.x + p.ox, -0.6 + p.t * p.sp, p.cell.z + p.oz);
      e.set(p.rot + p.t * 0.6, p.rot * 0.7 + p.t * 0.4, 0); q.setFromEuler(e); s.setScalar(p.s * Math.max(0.05, a));
      M.compose(v, q, s); im.setMatrixAt(n++, M);
    }
    im.count = n; im.instanceMatrix.needsUpdate = true;
  }
  // is a block of half size h at (x, z) touching anything solid?
  hit(x, z, h = HALF) {
    for (const o of this.boxes) {
      if (o.prop && o.prop.g && !o.prop.g.visible) continue;
      if (x + h > o.x0 && x - h < o.x1 && z + h > o.z0 && z - h < o.z1) return o.prop || o;
    }
    return null;
  }
  dispose() {
    this.scene.remove(this.root);
    this.root.traverse(o => { if (o.material && !Array.isArray(o.material) && o.material.userData.keep !== true) { /* shared materials stay cached */ } });
  }
}
