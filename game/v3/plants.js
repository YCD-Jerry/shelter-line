// Plants, modelled as plants (round 16, Jerry 2026-12-21: "no need to build everything as polygons; make all the
// plants more real first"; "the modelling still looks rough, you can tell at a glance it was vibe-coded").
//
// The way painted and filmed trees are made: a real branching skeleton (a trunk that flares at the foot and leans,
// limbs that fork into twigs, all tapering tubes with bark on them), and the foliage as many small cards, each a cluster
// of drawn leaves with see-through gaps, hung at the ends of the twigs and over the crown's shell. Each card is shaded
// as if it were part of one soft round crown (its normals point out from the crown's middle), darker inside and
// underneath, so the crown reads as a mass with light on one side and broken, leafy edges. Nothing is a ball.
//
// Everything here is worked out from a seed, built once per variant and kept (the level reuses a few of each).
import * as THREE from 'three';
import { held } from './rewind.js';

const CACHE = new Map();
const keep = (k, f) => { if (!CACHE.has(k)) CACHE.set(k, f()); return CACHE.get(k); };
function rand(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ textures, drawn once
function tex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const hex = (c) => '#' + new THREE.Color(c).getHexString();
function shade(c, k) { const o = new THREE.Color(c); o.offsetHSL(0, 0, k); return '#' + o.getHexString(); }
// one leaf: a pointed oval on a curved stalk, base to tip along `ang`, lighter toward the tip, a darker midrib
function leaf(g, x, y, len, wid, ang, base, tip, rib = true) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, base); gr.addColorStop(1, tip); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 0);
  g.bezierCurveTo(len * 0.25, -wid * 1.1, len * 0.7, -wid * 0.9, len, 0);
  g.bezierCurveTo(len * 0.7, wid * 0.8, len * 0.25, wid * 1.0, 0, 0); g.fill();
  if (rib) { g.strokeStyle = 'rgba(20,35,15,0.28)'; g.lineWidth = Math.max(0.6, wid * 0.12); g.beginPath(); g.moveTo(len * 0.05, 0); g.quadraticCurveTo(len * 0.5, -wid * 0.08, len * 0.92, 0); g.stroke(); }
  g.restore();
}
// a cluster of broad leaves on a few twigs, filling a ragged round patch (the edge of the patch is leaves, not a line)
export function leafTex(cols, kind = 'broad', seed = 1) {
  if (kind === 'broad' || kind === 'small' || kind === 'blossom') return massTex(cols, kind, seed);
  return keep('leafTex' + kind + cols.join(',') + seed, () => tex(512, 512, (g, W) => {
    const r = rand(seed * 977 + 13), C = W / 2;
    if (kind === 'blossom') {                              // cherry: five-petal flowers in heaps, a few young leaves
      for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * W * 0.36; leaf(g, C + Math.cos(a) * d, C + Math.sin(a) * d, 26 + r() * 18, 8 + r() * 4, r() * 6.28, '#5d7a3a', '#a5bf6a', false); }
      const P = cols.map(hex);
      for (let i = 0; i < 150; i++) {
        const a = r() * 6.28, d = Math.pow(r(), 0.7) * W * 0.4, x = C + Math.cos(a) * d, y = C + Math.sin(a) * d, R = 11 + r() * 9, lit = (y < C ? 0.06 : -0.05) + (r() - 0.5) * 0.08;
        const c0 = P[Math.floor(r() * P.length)], rot = r() * 6.28;
        for (let k = 0; k < 5; k++) { const pa = rot + k * 1.2566; g.save(); g.translate(x, y); g.rotate(pa);
          const gr = g.createRadialGradient(R * 0.5, 0, 0, R * 0.5, 0, R * 0.7); gr.addColorStop(0, shade(c0, lit + 0.08)); gr.addColorStop(1, shade(c0, lit - 0.04)); g.fillStyle = gr;
          g.beginPath(); g.ellipse(R * 0.52, 0, R * 0.55, R * 0.38, 0, 0, 6.283); g.fill(); g.restore(); }
        g.fillStyle = 'rgba(190,70,100,0.8)'; g.beginPath(); g.arc(x, y, R * 0.18, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(255,240,180,0.9)'; for (let k = 0; k < 5; k++) { const pa = r() * 6.28; g.fillRect(x + Math.cos(pa) * R * 0.28 - 1, y + Math.sin(pa) * R * 0.28 - 1, 2, 2); }
      }
      return;
    }
    if (kind === 'needle') {                               // a fir frond: a stem up the middle, branchlets off both sides, dense short needles
      const P = cols, nd = (x, y, a, len, base, lit) => { g.strokeStyle = shade(base, lit); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); };
      for (let pass = 0; pass < 2; pass++) for (let s = 0; s < 3; s++) {
        const x0 = C + (s - 1) * W * 0.16 + (r() - 0.5) * 20, y0 = W * 0.98, ang = -Math.PI / 2 + (s - 1) * 0.22, L = W * (0.85 - Math.abs(s - 1) * 0.15);
        const base = P[Math.floor(r() * P.length)], lk = pass ? 0.04 : -0.08;
        for (let t = 0.04; t < 1; t += 0.05) {
          const x = x0 + Math.cos(ang) * L * t, y = y0 + Math.sin(ang) * L * t;
          for (const sd of [-1, 1]) {
            const ba = ang + sd * (0.95 - t * 0.2), bl = W * 0.2 * (1 - t * 0.65) * (0.8 + r() * 0.4);
            for (let u = 0; u < 1; u += 0.09) { const bx = x + Math.cos(ba) * bl * u, by = y + Math.sin(ba) * bl * u, nl = 12 * (1 - u * 0.4) + r() * 5;
              nd(bx, by, ba + 0.7, nl, base, lk + (r() - 0.5) * 0.08 + u * 0.05); nd(bx, by, ba - 0.7, nl, base, lk - 0.03 + (r() - 0.5) * 0.08); }
          }
        }
        g.strokeStyle = '#4a3828'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(ang) * L, y0 + Math.sin(ang) * L); g.stroke();
      }
      return;
    }
    if (kind === 'bamboo') {                               // bamboo: long narrow leaves hanging in fans from thin twigs
      for (let s = 0; s < 7; s++) {
        const x0 = W * (0.15 + r() * 0.7), y0 = W * (0.1 + r() * 0.35), n = 4 + Math.floor(r() * 4), base = cols[Math.floor(r() * cols.length)];
        g.strokeStyle = 'rgba(90,110,50,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 - 40, y0 - 30); g.lineTo(x0, y0); g.stroke();
        for (let k = 0; k < n; k++) { const a = Math.PI * (0.25 + 0.5 * r()) + (r() - 0.5) * 0.6; leaf(g, x0, y0, 130 + r() * 90, 10 + r() * 5, a, shade(base, -0.05), shade(base, 0.08)); }
      }
      return;
    }
    // broad leaves: twigs from below the middle, each with leaves along it; darker leaves first (deeper in), then lighter
    const P = cols;
    for (let pass = 0; pass < 2; pass++) {
      const nT = pass ? 9 : 7;
      for (let s = 0; s < nT; s++) {
        const a0 = -Math.PI / 2 + (r() - 0.5) * 2.6, L = W * (0.22 + r() * 0.16), x0 = C + (r() - 0.5) * W * 0.25, y0 = C + W * 0.12 + r() * W * 0.1;
        const base = P[Math.floor(r() * P.length)], lk = pass ? 0.02 : -0.09;
        g.strokeStyle = 'rgba(70,52,34,0.9)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a0) * L, y0 + Math.sin(a0) * L); g.stroke();
        const nl = 9 + Math.floor(r() * 6);
        for (let k = 0; k < nl; k++) {
          const t = 0.15 + 0.85 * k / nl, x = x0 + Math.cos(a0) * L * t, y = y0 + Math.sin(a0) * L * t, sd = k % 2 ? 1 : -1;
          const la = a0 + sd * (0.55 + r() * 0.5), len = (kind === 'small' ? 22 : 34) + r() * 16, lit = lk + (y < C ? 0.05 : -0.04) + (r() - 0.5) * 0.1;
          leaf(g, x, y, len, len * (kind === 'small' ? 0.38 : 0.34), la, shade(base, lit - 0.05), shade(base, lit + 0.07));
        }
        leaf(g, x0 + Math.cos(a0) * L, y0 + Math.sin(a0) * L, 34 + r() * 10, 12, a0 + (r() - 0.5) * 0.4, shade(base, lk), shade(base, lk + 0.1));
      }
    }
  }));
}
// (round 16 pass 2, Jerry 2026-12-21 04:09: the card trees looked odd, out of keeping with the rest of the level, which is
// soft and painted.) The leaves of a broad tree, a bush or a cherry are now drawn on the surface of soft lumpy masses,
// like the trees in the film: this is the skin of those masses, a seamless tile of overlapping leaves (or blossoms),
// darker between them, with no holes in it.
function massTex(cols, kind, seed) {
  const t = keep('massTex' + kind + cols.join(',') + seed, () => tex(512, 512, (g, W) => {
    const r = rand(seed * 613 + 7), P = cols;
    const dark = new THREE.Color(P[0]).lerp(new THREE.Color(0x1c2a18), kind === 'blossom' ? 0.15 : 0.45);
    g.fillStyle = '#' + dark.getHexString(); g.fillRect(0, 0, W, W);
    const wrap = (f) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) f(dx, dy); };
    if (kind === 'blossom') {
      for (let i = 0; i < 520; i++) {
        const x = r() * W, y = r() * W, R = 12 + r() * 10, c0 = P[Math.floor(r() * P.length)], lit = (r() - 0.5) * 0.12, rot = r() * 6.28;
        wrap((dx, dy) => { for (let k = 0; k < 5; k++) { g.save(); g.translate(x + dx, y + dy); g.rotate(rot + k * 1.2566);
          const gr = g.createRadialGradient(R * 0.5, 0, 0, R * 0.5, 0, R * 0.7); gr.addColorStop(0, shade(c0, lit + 0.07)); gr.addColorStop(1, shade(c0, lit - 0.06)); g.fillStyle = gr;
          g.beginPath(); g.ellipse(R * 0.52, 0, R * 0.55, R * 0.4, 0, 0, 6.283); g.fill(); g.restore(); }
          g.fillStyle = 'rgba(200,80,110,0.7)'; g.beginPath(); g.arc(x + dx, y + dy, R * 0.16, 0, 6.283); g.fill(); });
      }
      return;
    }
    const n = kind === 'small' ? 1500 : 1000, L0 = kind === 'small' ? 22 : 32;
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n / 3; i++) {
      const x = r() * W, y = r() * W, len = L0 + r() * L0 * 0.5, a = r() * 6.283, base = P[Math.floor(r() * P.length)], lit = (pass - 1) * 0.05 + (r() - 0.5) * 0.08;
      wrap((dx, dy) => leaf(g, x + dx, y + dy, len, len * 0.36, a, shade(base, lit - 0.06), shade(base, lit + 0.06), pass === 2));
    }
  }, true));
  t.userData.solid = true; t.userData.thin = kind === 'blossom' ? 0.20 : 0.0; t.userData.sprig = sprigTex(cols, kind, seed); return t;
}
// (2026-12-22: the lumpy masses alone read as broccoli.) Over them lie sprigs: four drawn twigs of leaves (or heaps of
// blossom) on one sheet, cut out where the sheet is clear. The masses give the crown its body, the sprigs its leaves
// and its broken edge
function sprigTex(cols, kind, seed) {
  return keep('sprig' + kind + cols.join(',') + seed, () => tex(512, 512, (g, W) => {
    const r = rand(seed * 331 + 17), P = cols, h = W / 2, avg = P.reduce((a, c) => a.add(new THREE.Color(c)), new THREE.Color(0, 0, 0)).multiplyScalar(1 / P.length);
    g.fillStyle = '#' + avg.getHexString(); g.globalAlpha = 0.004; g.fillRect(0, 0, W, W); g.globalAlpha = 1;      // (the clear parts keep the leaves' colour: no dark rims far off)
    for (let q = 0; q < 4; q++) { const ox = (q % 2) * h, oy = Math.floor(q / 2) * h; g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, h - 4, h - 4); g.clip(); g.translate(ox, oy);
      if (kind === 'blossom') { for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.6) * h * 0.36, x = h / 2 + Math.cos(a) * d, y = h * 0.52 + Math.sin(a) * d, R = 15 + r() * 9, c0 = P[Math.floor(r() * P.length)], rot = r() * 6.28, lit = (r() - 0.4) * 0.1;
        for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(rot + k * 1.2566); const gr = g.createRadialGradient(R * 0.4, 0, 0, R * 0.5, 0, R * 0.8); gr.addColorStop(0, shade(c0, lit + 0.06)); gr.addColorStop(1, shade(c0, lit - 0.04)); g.fillStyle = gr; g.beginPath(); g.ellipse(R * 0.55, 0, R * 0.58, R * 0.42, 0, 0, 6.283); g.fill(); g.restore(); }
        g.fillStyle = 'rgba(205,84,118,.75)'; g.beginPath(); g.arc(x, y, R * 0.17, 0, 6.283); g.fill(); } }
      else { const n = kind === 'small' ? 11 : 8, L = h * (kind === 'small' ? 0.27 : 0.36), x0 = h / 2, y0 = h * 0.95, x1 = h / 2 + (r() - 0.5) * h * 0.2, y1 = h * 0.24;
        g.strokeStyle = 'rgba(84,66,40,1)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (r() - 0.5) * 40, h * 0.6, x1, y1); g.stroke();
        const L1 = []; for (let i = 0; i < n; i++) { const t = 0.08 + 0.9 * i / n, sd = i % 2 ? 1 : -1; L1.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, -Math.PI / 2 + sd * (0.62 + r() * 0.5) * (1.15 - t * 0.5), L * (0.75 + r() * 0.35) * (1.05 - t * 0.25)]); }
        L1.push([x1, y1 + 8, -Math.PI / 2 + (r() - 0.5) * 0.4, L * 0.85]); L1.sort(() => r() - 0.5);
        for (const [x, y, a, len] of L1) { const base = P[Math.floor(r() * P.length)], lit = (r() - 0.45) * 0.1; leaf(g, x, y, len, len * 0.40, a, shade(base, lit - 0.05), shade(base, lit + 0.10)); } }
      g.restore(); } }));
}
// bark: long ridges and cracks running up the stem, a cool shadowy brown with warm and grey streaks
export function barkTex(col = 0x6b4a3a) {
  return keep('bark' + col, () => tex(128, 512, (g, W, H) => {
    const r = rand(55); g.fillStyle = hex(col); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const x = r() * W, w = 2 + r() * 6, k = (r() - 0.5) * 0.25; g.fillStyle = shade(col, k); g.globalAlpha = 0.55; g.fillRect(x, 0, w, H); }
    g.globalAlpha = 1;
    for (let i = 0; i < 40; i++) { let x = r() * W, y = r() * H; g.strokeStyle = `rgba(25,15,10,${0.35 + r() * 0.3})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y);
      const n = 6 + Math.floor(r() * 10); for (let k = 0; k < n; k++) { x += (r() - 0.5) * 6; y += 6 + r() * 10; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '230,210,190' : '40,30,25'},${0.08 + r() * 0.12})`; g.fillRect(r() * W, r() * H, 2 + r() * 4, 4 + r() * 10); }
  }, true));
}

// ------------------------------------------------------------------ geometry builders
// arrays that become one BufferGeometry (position, normal, uv, color, index)
const CMAX = 1.35;      // (the leaves' shades run a little over 1: kept in bytes, scaled back in the shader)
class Acc {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.f = []; this.parts = []; }      // (f: the open flowers' corners, nine each; parts: how many of i and of f there were after each mass)
  get count() { return this.p.length / 3; }
  geo(small = false) { const g = new THREE.BufferGeometry();
    if (this.f.length) { const m = this.i.length, n = this.f.length / 9; for (const k of [0, 1, 2]) for (let i = 0; i < n; i++) if ((i % 4 === 0 ? 0 : i % 4 === 2 ? 1 : 2) === k) for (let q = 0; q < 9; q++) this.i.push(this.f[i * 9 + q]);
      g.userData.crown = { mass: m, all: this.i.length, parts: this.parts }; this.f = []; }      // (the masses first, then every fourth flower, the ones half way between, the rest: a crown can be drawn in part)
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (small) { const n = this.count, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), P = new Uint32Array(this.i); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127); C[i * 4 + k] = Math.min(255, Math.max(0, Math.round(this.c[i * 3 + k] * 255 / CMAX))); }
      g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); C.fill(255, 0, 0); for (let i = 0; i < n; i++) C[i * 4 + 3] = 255; g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(P, 1)); g.computeBoundingSphere(); return g; }
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
// a tapering tube along a smooth curve through pts: rad(t) the radius at t (0 foot, 1 tip); the tip closes to a point
function tube(A, pts, rad, radial = 7, per = 4, uScale = 1, ao = () => 1) {
  const curve = new THREE.CatmullRomCurve3(pts), segs = Math.max(2, (pts.length - 1) * per), F = curve.computeFrenetFrames(segs, false), L = curve.getLength();
  const base = A.count, p = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const t = s / segs; curve.getPointAt(t, p); const R = rad(t), N = F.normals[s], B = F.binormals[s], a = ao(t, p);
    for (let k = 0; k <= radial; k++) {
      const th = k / radial * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
      nn.set(N.x * cs + B.x * sn, N.y * cs + B.y * sn, N.z * cs + B.z * sn);
      A.p.push(p.x + nn.x * R, p.y + nn.y * R, p.z + nn.z * R); A.n.push(nn.x, nn.y, nn.z); A.u.push(k / radial * uScale, t * L / 1.6); A.c.push(a, a, a);
    }
  }
  for (let s = 0; s < segs; s++) for (let k = 0; k < radial; k++) {
    const a = base + s * (radial + 1) + k, b = a + radial + 1; A.i.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return curve;
}
// one leaf card: a square of side S at c, turned by q; its normals lean out from the crown's middle `mid` (scaled by
// the crown's radii) so the whole crown shades as one soft mass; ao darkens it inside and underneath
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _cn = new THREE.Vector3();
// a bough's card: a strip from a to b (texture v along it), w wide, tipped up by `tilt` about its own length, sagging a little
function boughCard(A, a, b, w, tilt, mid, rad, aoF, r) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(); d.normalize();
  const side = new THREE.Vector3(-d.z, 0, d.x).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize();
  side.applyAxisAngle(d, tilt + (r() - 0.5) * 0.3);
  const base = A.count, N = 3;
  for (let s = 0; s <= N; s++) {
    const t = s / N, c = new THREE.Vector3().copy(a).addScaledVector(d, L * (t * 1.08 - 0.04)); c.y -= Math.sin(t * Math.PI) * L * 0.04;
    const ww = w * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)) * (1 - 0.35 * t);
    for (const k of [-1, 1]) {
      const v = c.clone().addScaledVector(side, k * ww * 0.5);
      _n.set((v.x - mid.x) / rad.x, (v.y - mid.y) / rad.y, (v.z - mid.z) / rad.z); const dd = _n.length(); _n.normalize().multiplyScalar(0.6).addScaledVector(up, 0.4).normalize();
      const ao = aoF(v, dd);
      A.p.push(v.x, v.y, v.z); A.n.push(_n.x, _n.y, _n.z); A.u.push(k < 0 ? 0 : 1, t); A.c.push(ao, ao, ao);
    }
  }
  for (let s = 0; s < N; s++) { const i0 = base + s * 2; A.i.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); }
}
function card(A, c, S, r, mid, rad, aoF, out = null, flat = 0) {
  _e.set((r() - 0.5) * 3.2 * (1 - flat) - flat * Math.PI / 2 * 0.85, r() * 6.283, (r() - 0.5) * 3.2 * (1 - flat)); _q.setFromEuler(_e);
  if (out) { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), out, new THREE.Vector3(0, 1, 0)); const q2 = new THREE.Quaternion().setFromRotationMatrix(m); _q.slerp(q2, 0.45); }
  const base = A.count, corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let k = 0; k < 4; k++) {
    _v.set(corners[k][0] * S, corners[k][1] * S, 0).applyQuaternion(_q).add(c);
    _n.set((_v.x - mid.x) / rad.x, (_v.y - mid.y) / rad.y, (_v.z - mid.z) / rad.z); const d = _n.length(); _n.normalize();
    _cn.set(0, 0, 1).applyQuaternion(_q); if (_cn.dot(_n) < 0) _cn.negate(); _n.multiplyScalar(0.75).addScaledVector(_cn, 0.25).normalize();
    const a = aoF(_v, d);
    A.p.push(_v.x, _v.y, _v.z); A.n.push(_n.x, _n.y, _n.z); A.u.push(uv[k][0], uv[k][1]); A.c.push(a, a, a);
  }
  A.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

// one soft lumpy mass of leaves round c, radius R: a sphere pushed in and out by a few octaves of noise (a cauliflower
// edge, never a ball's), its bottom flattened; normals half its own, half the whole crown's, so the crown shades as one
// soft form with light on top; ao darker inside and underneath; uv by bearing and height so the leaves stay one size
const icoOf = (det) => { const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, map = new Map(), pos = [], idx = [];   // shared corners welded
  for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(4) + ',' + P.getY(i).toFixed(4) + ',' + P.getZ(i).toFixed(4); let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(j); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o; }, ICO1 = icoOf(1), ICO2 = icoOf(2), ICO3 = icoOf(3), TILE = 1.9;
function hn3(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
function vn3(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hn3(ix + a, iy + b, iz + c);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w); }
function blob(A, C, R, mid, rad, aoF, r, sq = 0.82, bloom = false, K = '', far = false) {
  const G = far ? ICO1 : R > 1.25 ? ICO3 : ICO2, P = G.attributes.position, base = A.count, o = r() * 50;
  const skin = (x, y, z, out) => { const f = 0.55 * vn3(x * 1.6 + o, y * 1.6, z * 1.6) + 0.3 * vn3(x * 3.4 + o, y * 3.4 + 2, z * 3.4) + 0.15 * vn3(x * 7 + o, y * 7, z * 7 + 3), k = 0.78 + 0.42 * f, yy = y < 0 ? y * 0.62 : y;
    return out.set(C.x + x * R * k, C.y + yy * R * k * sq, C.z + z * R * k); };
  const crown = (v, x, y, z, k) => { _n.set((v.x - mid.x) / rad.x, (v.y - mid.y) / rad.y, (v.z - mid.z) / rad.z); const d = _n.length(); _n.normalize(); _cn.set(x, y, z).multiplyScalar(k).addScaledVector(_n, 1 - k).normalize(); return d; };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    skin(x, y, z, _v); const d = crown(_v, x, y, z, 0.55), a = aoF(_v, d) * (0.74 + 0.25 * (y * 0.5 + 0.5));     // (a little darker than the leaves lying on it: depth between them)
    A.p.push(_v.x, _v.y, _v.z); A.n.push(_cn.x, _cn.y, _cn.z); A.c.push(a, a, a);
    A.u.push(0, 0);          // (the skin is laid on by place: leafMat)
  }
  const I = G.index; for (let i = 0; i < I.count; i++) A.i.push(base + I.getX(i));
  if (bloom || K === 'kite') foliage(A, R, r, skin, crown, aoF, bloom); if (bloom) A.parts.push([A.i.length, A.f.length]);
}
// (2026-12-22, Jerry: some of the modelling is still rough. The masses' outlines were smooth, so a tree read as a heap of
// balls.) Real leaves stand out all over a mass: each a folded kite growing out of the skin and hanging over a little
// (bloom: open five-cornered blossoms facing out instead), lit as part of the crown, every one its own shade
const _t = new THREE.Vector3(), _w = new THREE.Vector3(), _o = new THREE.Vector3(), _p2 = new THREE.Vector3();
function foliage(A, R, r, skin, crown, aoF, bloom) {
  const len = bloom ? 0.066 + 0.028 * Math.min(1.5, R) : 0.13 + 0.115 * Math.min(2, R), area = 10.5 * R * R, N = Math.round((R > 1.6 ? 0.72 : 1) * Math.min(bloom ? 230 : 420, area * (bloom ? 1.15 : 0.95) / (len * len * (bloom ? 5 : 1.6)) ));
  for (let i = 0; i < N; i++) {
    const y = 1 - 1.62 * (i + r()) / N, th = i * 2.39996 + r() * 0.8, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(th) * q, z = Math.sin(th) * q;
    skin(x, y, z, _v); const d = crown(_v, x, y, z, 0.6), a = aoF(_v, d) * (0.84 + 0.3 * r() + 0.1 * y), S = len * (0.7 + 0.6 * r()), base = A.count;
    _o.set(x, y, z); _t.set(r() - 0.5, r() - 0.7, r() - 0.5); _t.addScaledVector(_o, -_t.dot(_o)).normalize(); _w.crossVectors(_o, _t);      // out of the skin; along it (hanging); across
    const push = (P3, c) => { A.p.push(P3.x, P3.y, P3.z); A.n.push(_cn.x, _cn.y, _cn.z); A.c.push(a * c, a * c, a * c); A.u.push(0, 0); };
    if (bloom) {
      const tilt = (r() - 0.5) * 1.3, rot = r() * 6.28; _t.addScaledVector(_o, tilt).normalize(); _w.addScaledVector(_o, (r() - 0.5) * 0.9).normalize(); { const q2 = r(), out = q2 * q2 * q2; _v.addScaledVector(_o, S * 0.4 + out * R * 0.75); if (out > 0.2) _v.y -= out * R * 0.25; }      // (some stand well out on their twigs: an airy edge)
      const pk = r(), tg = 1 - 0.13 * pk, tb = 1 - 0.07 * pk, push5 = (P3, c) => { push(P3, c); const L = A.c.length; A.c[L - 2] *= tg; A.c[L - 1] *= tb; };
      for (let k = 0; k < 5; k++) push5(_p2.copy(_v).addScaledVector(_t, Math.cos(rot + k * 1.2566) * S).addScaledVector(_w, Math.sin(rot + k * 1.2566) * S), 1.02 + 0.1 * (k % 2));
      A.f.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4);
    } else {
      const up = 0.35 + 0.75 * r(), W = S * (0.3 + 0.12 * r()); _t.addScaledVector(_o, up).normalize();
      push(_p2.copy(_v).addScaledVector(_o, -0.03), 0.82);
      push(_p2.copy(_v).addScaledVector(_t, S * 0.42).addScaledVector(_w, W).addScaledVector(_o, 0.03), 1.0);
      push(_p2.copy(_v).addScaledVector(_t, S), 1.16);
      push(_p2.copy(_v).addScaledVector(_t, S * 0.42).addScaledVector(_w, -W).addScaledVector(_o, 0.03), 0.94);
      A.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
}
// sprigs laid over a mass: spread evenly round it, each leaning out and hanging a little, like shingles; lit as the
// mass under them is. (uv + 10 tells the material that this is a card)
function sprigs(A, C, R, mid, rad, aoF, r, sq, n, S) {
  const o = r() * 6.28, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const y = 1 - 1.72 * (i + 0.5) / n, a = o + i * 2.39996 + (r() - 0.5) * 0.5, c = Math.sqrt(Math.max(0, 1 - y * y));
    N.set(Math.cos(a) * c, y, Math.sin(a) * c); P.set(C.x + N.x * R * 0.93, C.y + (y < 0 ? y * 0.62 : y) * R * sq * 0.95, C.z + N.z * R * 0.93);
    _n.set((P.x - mid.x) / rad.x, (P.y - mid.y) / rad.y, (P.z - mid.z) / rad.z); const d = _n.length(); if (d < 0.62) continue; _n.normalize();      // (none deep inside the crown)
    // along the sprig: out from the mass, turned at random round it, drooping
    X.crossVectors(up, N); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(N, X).normalize(); const w = (r() - 0.5) * 3.4;
    Z.copy(Y).multiplyScalar(-Math.cos(w)).addScaledVector(X, Math.sin(w)).addScaledVector(N, 0.55 + r() * 0.5); Z.y -= 0.15; Z.normalize();
    X.crossVectors(Z, N).normalize(); const s = S * (0.75 + r() * 0.5), base = A.count, q = Math.floor(r() * 4), u0 = (q % 2) * 0.5, v0 = Math.floor(q / 2) * 0.5, al = aoF(P, d) * (0.98 + 0.2 * Math.max(0, y));
    _cn.copy(N).multiplyScalar(0.55).addScaledVector(_n, 0.45).normalize();
    for (const [a1, b1] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { A.p.push(P.x + X.x * a1 * s + Z.x * (b1 - 0.25) * s, P.y + X.y * a1 * s + Z.y * (b1 - 0.25) * s, P.z + X.z * a1 * s + Z.z * (b1 - 0.25) * s);
      A.n.push(_cn.x, _cn.y, _cn.z); A.c.push(al, al, al); A.u.push(10 + u0 + (a1 + 0.5) * 0.5, 10 + v0 + b1 * 0.5); }
    A.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
}
// ------------------------------------------------------------------ materials
const DS_NORMAL = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '');
// while the picture is a line drawing (post 'sketch' draws the edges of the light) the crowns go flat, in a few big curved
// patches: their outline and some loose inner strokes are drawn, not every leaf. World.fx sets it.
export const LEAFU = { sk: { value: 0 } };
const FLATGL = `
  float lfh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float lfn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(lfh(i), lfh(i + vec3(1, 0, 0)), f.x), mix(lfh(i + vec3(0, 1, 0)), lfh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(lfh(i + vec3(0, 0, 1)), lfh(i + vec3(1, 0, 1)), f.x), mix(lfh(i + vec3(0, 1, 1)), lfh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
const FLATOUT = `if (uSk > 0.001) { float q = lfn(vMP * 1.5); outgoingLight = mix(outgoingLight, vec3(0.05, 0.07, 0.05) * (1.0 + 1.4 * step(0.44, q) + 2.0 * step(0.6, q)), smoothstep(0.0, 0.5, uSk)); }
#include <opaque_fragment>`;
// leaves: drawn clusters, cut out where the drawing is clear; both sides lit as the outside of the crown
export function leafMat(map, opts = {}) {
  if (map.userData.solid) {     // leaf masses: the leaves laid on in three directions (no seams, no pinch at the poles)
    const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, vertexColors: true, roughness: 0.9, metalness: 0, color: opts.color || 0xffffff, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.ei || 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSprig = { value: map.userData.sprig }; sh.uniforms.uSk = LEAFU.sk; sh.uniforms.uThin = { value: map.userData.thin || 0 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec3 vMN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position; vMN = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP; varying vec3 vMN; uniform sampler2D uSprig; uniform float uSk, uThin;' + FLATGL).replace('#include <opaque_fragment>', FLATOUT).replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= ${CMAX.toFixed(2)};`).replace('#include <normal_fragment_begin>', DS_NORMAL).replace('#include <map_fragment>', `
        vec3 tw = pow(abs(normalize(vMN)), vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
        vec3 tp = vMP / ${TILE.toFixed(2)};
        vec4 sampledDiffuseColor = vec4(1.0);
        if (vMapUv.x > 5.0) { sampledDiffuseColor = texture2D(uSprig, vMapUv - 10.0); if (sampledDiffuseColor.a < 0.38 + 0.7 * smoothstep(12.5, 8.0, vViewPosition.z)) discard;      // (a crown close before the lens: its sprigs draw in, so they never lie over the line)
          sampledDiffuseColor = vec4(sampledDiffuseColor.rgb * 1.12, 1.0); }
        else sampledDiffuseColor = texture2D(map, tp.zy) * tw.x + texture2D(map, tp.xz) * tw.y + texture2D(map, tp.xy) * tw.z;
        diffuseColor *= sampledDiffuseColor;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += diffuseColor.rgb * uThin;'); };      // (light comes through petals: their shaded side is never dull)
    m.customProgramCacheKey = () => 'leafMass6'; return m; }
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82, metalness: 0, color: opts.color || 0xffffff, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.ei || 0 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uSk = LEAFU.sk; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define LEAFCARD\nvarying vec3 vMP; uniform float uSk;' + FLATGL).replace('#include <normal_fragment_begin>', DS_NORMAL).replace('#include <opaque_fragment>', FLATOUT).replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= ${CMAX.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'leafCard4';
  return m;
}
export function barkMat(col = 0xa07a62) { return keep('barkMat' + col, () => new THREE.MeshStandardMaterial({ map: barkTex(col), vertexColors: true, roughness: 0.95, color: 0xffffff })); }

// ------------------------------------------------------------------ a broad-leaved tree
// H: height; spread: crown radius; lean; n limbs; dense: clumps per m^2 of crown; seed picks the shape
export function broadTreeGeo(seed, o = {}) {
  const H = o.H || 6, spread = o.spread || H * 0.42, key = 'broad' + seed + ':' + H.toFixed(1) + ':' + spread.toFixed(1) + ':' + (o.style || '') + (o.far ? 'f' : '');
  return keep(key, () => {
    const r = rand(seed * 7919 + 3), wood = new Acc(), leaves = new Acc(), far = !!o.far, limb = (A, p, f, n, per, u, ao) => tube(A, p, f, far ? 4 : n, far ? 1 : per, u, ao);      // (far: a plain one for the distance, a sixth of the triangles)
    const style = o.style || 'round';                             // round (oak-like), tall (narrower, higher), weep (cherry: wide, low)
    const cy = H * (style === 'weep' ? 0.7 : style === 'tall' ? 0.7 : 0.66), Ry = H * (style === 'tall' ? 0.36 : style === 'weep' ? 0.24 : 0.3);
    const mid = new THREE.Vector3((r() - 0.5) * 0.4, cy, (r() - 0.5) * 0.4), rad = new THREE.Vector3(spread, Ry, spread);
    // the trunk: a flared foot, a lean and a soft S, splitting where the crown begins
    const R0 = o.R || H * 0.045, lean = (o.lean ?? 0.18) * (r() < 0.5 ? 1 : -1), la = r() * 6.28, ht = H * (style === 'weep' ? 0.38 : 0.48);
    const tp = []; for (let k = 0; k <= 4; k++) { const t = k / 4; tp.push(new THREE.Vector3(Math.cos(la) * lean * H * 0.25 * t * t + Math.sin(t * 3 + seed) * 0.08 * H * 0.1, t * ht, Math.sin(la) * lean * H * 0.25 * t * t)); }
    const aoW = (t, p) => 0.92 + 0.3 * cl(p.y / H * 1.6, 0, 1);
    limb(wood, tp, (t) => R0 * (1 + 0.7 * Math.exp(-t * 10)) * (1 - 0.3 * t), 9, 4, 2, aoW);
    if (style !== 'weep' && !far) { const r3 = rand(seed * 97 + 5), nr = 5 + Math.floor(r3() * 3);          // roots: thick ribs running down the foot and out into the ground
      for (let i = 0; i < nr; i++) { const a = i / nr * 6.283 + (r3() - 0.5) * 0.6, L = R0 * (2.6 + r3() * 2.2), c = Math.cos(a), q = Math.sin(a), b = (r3() - 0.5) * L * 0.5;
        limb(wood, [new THREE.Vector3(c * R0 * 0.45, R0 * (3.2 + r3() * 1.6), q * R0 * 0.45), new THREE.Vector3(c * R0 * 1.15, R0 * 1.0, q * R0 * 1.15), new THREE.Vector3(c * L * 0.75 - q * b * 0.4, R0 * 0.22, q * L * 0.75 + c * b * 0.4), new THREE.Vector3(c * L * 1.25 - q * b, -R0 * 0.35, q * L * 1.25 + c * b)], (t) => R0 * (0.36 + 0.2 * Math.sin(t * 3.1)) * (1 - 0.55 * t), 6, 4, 1, aoW); } }
    const top = tp[4].clone(), tips = [];
    // limbs: out and up to the crown's shell, each with twigs forking off toward the shell near it
    const nL = o.limbs || 4 + Math.floor(r() * 3);
    for (let i = 0; i < nL; i++) {
      const a = i / nL * 6.283 + (r() - 0.5) * 0.9, e = style === 'weep' ? 0.15 + r() * 0.35 : 0.2 + r() * 0.55;
      const end = new THREE.Vector3(mid.x + Math.cos(a) * Math.cos(e) * spread * 0.82, mid.y + Math.sin(e) * Ry * 0.85, mid.z + Math.sin(a) * Math.cos(e) * spread * 0.82);
      const st = new THREE.Vector3().lerpVectors(tp[2], top, 0.5 + r() * 0.5);
      const m1 = new THREE.Vector3().lerpVectors(st, end, 0.45); m1.y += (style === 'weep' ? 0.1 : 0.25) * H * 0.3;
      const pts = [st, m1, end], Rl = R0 * (0.5 + r() * 0.15);
      const cv = limb(wood, pts, (t) => Rl * (1 - 0.85 * t) + 0.012, 6, 4, 1, aoW); tips.push(end);
      const nt = 2 + Math.floor(r() * 3);
      for (let j = 0; j < nt; j++) {
        const t0 = 0.35 + r() * 0.5, s0 = cv.getPointAt(t0), a2 = a + (r() - 0.5) * 1.6, e2 = e + (r() - 0.3) * 0.8;
        const e3 = new THREE.Vector3(mid.x + Math.cos(a2) * Math.cos(e2) * spread * (0.7 + r() * 0.3), mid.y + Math.sin(e2) * Ry * (0.7 + r() * 0.3), mid.z + Math.sin(a2) * Math.cos(e2) * spread * (0.7 + r() * 0.3));
        const m2 = new THREE.Vector3().lerpVectors(s0, e3, 0.5); m2.y += 0.1 * H * 0.2;
        limb(wood, [s0, m2, e3], (t) => Rl * (1 - 0.85 * t0) * 0.6 * (1 - 0.8 * t) + 0.008, 5, 3, 1, aoW); tips.push(e3);
      }
    }
    // foliage clumps: at every twig end, then over the shell (more on top than below), a few deeper in
    const clumps = [], rc = o.clumpR || spread * (style === 'weep' ? 0.165 : 0.34);      // (cherries: many small clouds of blossom with air between them)
    for (const t of tips) clumps.push({ c: t, R: rc * (0.85 + r() * 0.3) });
    const nF = Math.round((o.fill ?? (style === 'weep' ? 1.7 : 1)) * spread * spread * 2.2);
    for (let i = 0; i < nF; i++) {
      const a = r() * 6.283, u = r() * 2 - 1, e = Math.asin(u) * (u < 0 ? 0.65 : 1), k = 0.72 + r() * 0.3;
      clumps.push({ c: new THREE.Vector3(mid.x + Math.cos(a) * Math.cos(e) * spread * k, mid.y + Math.sin(e) * Ry * k, mid.z + Math.sin(a) * Math.cos(e) * spread * k), R: rc * (0.8 + r() * 0.35) });
    }
    const aoL = (v, d) => cl(0.5 + 0.4 * (v.y - mid.y) / Ry + 0.3 * d, 0.36, 1.1);
    // (round 16 pass 2) each clump a soft lumpy mass of leaves (blob), the twigs reaching into them; gaps between
    // the masses let the limbs show, as in the film's painted trees
    // blossom is modelled (open flowers standing out of the mass); green leaves are the drawn sprigs, far lighter to draw
    const weep = style === 'weep', sq = weep ? 0.7 : 0.82, K = globalThis.__leaf || '';
    for (const C of clumps) blob(leaves, C.c, C.R * (weep ? 1.08 : 1), mid, rad, aoL, r, sq, weep && !far, K, far);
    if (!weep && K !== 'kite') { const r2 = rand(seed * 577 + 41), nOf = (C) => 16 + C.R * C.R * 22, thin = Math.min(far ? 0.3 : 1, 4500 / clumps.reduce((n, C) => n + nOf(C), 0));      // (a great tree: fewer, larger sprigs)
      for (const C of clumps) sprigs(leaves, C.c, C.R * 1.04, mid, rad, aoL, r2, sq, Math.round(nOf(C) * thin), (H * 0.055 + C.R * 0.42) / Math.pow(thin, 0.4)); }
    return { wood: wood.geo(), leaves: leaves.geo(true), clumps: clumps.map(C => ({ x: C.c.x, y: C.c.y, z: C.c.z, R: C.R })), H, spread, top: mid.y + Ry };
  });
}

// a crown's corners in the order it was built, each mass followed by its own flowers (what is strewn over it by a seed
// falls in the same places as before the flowers were put last)
export function builtOrder(g) {
  const I = g.index, c = g.userData.crown; if (!I || !c) return I && I.array; const out = new Uint32Array(I.count), n = (c.all - c.mass) / 9, q = Math.ceil(n / 4), h = Math.floor((n + 1) / 4);
  const at = (i) => c.mass + 9 * (i % 4 === 0 ? i / 4 : i % 4 === 2 ? q + (i - 2) / 4 : q + h + (i - 1) / 2); let k = 0, a = 0, b = 0;
  for (const [i1, f1] of c.parts) { for (; a < i1; a++) out[k++] = I.array[a]; for (; b < f1; b += 9) { const s = at(b / 9); for (let j = 0; j < 9; j++) out[k++] = I.array[s + j]; } }
  for (; a < c.mass; a++) out[k++] = I.array[a]; return out;
}
// a crown in blossom drawn in part (a flower is three triangles, and a tree has nine thousand): its shadow is the
// masses' and one flower in four, and share is how much of the flowers this mesh shows (a double in the water needs
// only some)
export function lightShade(mesh, share = 1) {
  const c = mesh.geometry.userData.crown; if (!c) return mesh;
  const upTo = (k) => ({ start: 0, count: c.mass + Math.ceil((c.all - c.mass) / 9 * k) * 9 }), part = upTo(share), shade = upTo(0.25); let was = null;
  const put = (g, q) => { if (g.drawRange.count === 0) return; was = g.drawRange; g.drawRange = q; }, back = (g) => { if (was) { g.drawRange = was; was = null; } };      // (count 0: only being sent to the card)
  mesh.onBeforeShadow = (r, o, c1, c2, g) => put(g, shade); mesh.onAfterShadow = (r, o, c1, c2, g) => back(g);
  if (share < 1) { mesh.onBeforeRender = (r, s, c1, g) => put(g, part); mesh.onAfterRender = (r, s, c1, g) => back(g); }
  return mesh;
}

// ------------------------------------------------------------------ a conifer: whorls of drooping boughs up a straight stem
// (2026-12-22: remade. The old boughs were flat cards on bare sticks: black spider legs under the snow.) Every bough is
// now an arched frond, like a bird's wing: it leaves the stem level, bends down under its load and lifts a little at the
// tip, its sides hanging; over it lies a second, narrower one, which is where the snow lies. Whorls close enough that no
// stick shows. far: a plain one for the horizon
function frond(A, p0, dir, L, W, o, r, aoF) {
  const { na = 4, nc = 4, lift = 0, sag = 0.35, arch = 0.34, roll = 0 } = o, sx = -dir.z, sz = dir.x, base = A.count, P = [];
  for (let i = 0; i <= na; i++) { const t = i / na, x = L * (t * 1.02 - 0.02), y = lift * (1 - t * t * 0.6) + L * (0.10 * Math.sin(t * 2.2) - sag * t * t + 0.10 * sag * t * t * t * t), w = W * (0.62 + 0.38 * Math.sin(Math.min(1, t * 2.2) * 1.5708)) * (1 - 0.42 * t * t);
    for (let k = 0; k <= nc; k++) { const c = k / nc * 2 - 1, q = c * w * 0.5; P.push(new THREE.Vector3(p0.x + dir.x * x + sx * q, p0.y + y - Math.abs(c) ** 1.6 * w * arch * (0.8 + 0.4 * t) + c * roll * w, p0.z + dir.z * x + sz * q)); } }
  const at = (i, k) => P[Math.min(na, Math.max(0, i)) * (nc + 1) + Math.min(nc, Math.max(0, k))], u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= na; i++) for (let k = 0; k <= nc; k++) { const p = at(i, k); u.subVectors(at(i + 1, k), at(i - 1, k)); v.subVectors(at(i, k + 1), at(i, k - 1)); n.crossVectors(v, u).normalize(); if (n.y < 0) n.negate();
    const ao = aoF(p, i / na, Math.abs(k / nc * 2 - 1)); A.p.push(p.x, p.y, p.z); A.n.push(n.x, n.y, n.z); A.u.push(0.04 + 0.92 * k / nc, i / na); A.c.push(ao, ao, ao); }
  for (let i = 0; i < na; i++) for (let k = 0; k < nc; k++) { const q = base + i * (nc + 1) + k; A.i.push(q, q + 1, q + nc + 1, q + 1, q + nc + 2, q + nc + 1); }
}
export function pineTreeGeo(seed, o = {}) {
  const H = o.H || 4.6, far = !!o.far, key = 'pine' + seed + ':' + H + (far ? 'f' : '');
  return keep(key, () => {
    const r = rand(seed * 4211 + 9), wood = new Acc(), leaves = new Acc(), R0 = H * 0.035, Rb = o.R || H * 0.3;
    const lean = (r() - 0.5) * 0.12, stem = []; for (let k = 0; k <= 5; k++) stem.push(new THREE.Vector3(lean * Math.sin(k * 0.6), k / 5 * H * 0.98, (r() - 0.5) * 0.06));
    tube(wood, stem, (t) => R0 * (1 + 0.9 * Math.exp(-t * 14)) * (1 - 0.92 * t) + 0.01, far ? 5 : 8, far ? 2 : 3, 2, (t) => 0.8 + 0.3 * t);
    const clumps = [], dir = new THREE.Vector3(), p0 = new THREE.Vector3(), step = far ? 0.12 : 0.078;
    for (let y = H * 0.13, w = 0; y < H * 0.95; y += H * step * (0.9 + r() * 0.25) * (1 - 0.35 * y / H), w++) {
      const f = (y - H * 0.13) / (H * 0.87), len = Rb * Math.pow(1 - f, 0.82) * (0.9 + r() * 0.2) + 0.16, n = far ? 5 : 7 - Math.round(f * 2), rot = w * 2.4 + r() * 0.5;
      const sag = 0.42 - 0.35 * f;                              // the old low boughs hang, the young ones at the top still point up
      for (let i = 0; i < n; i++) { const a = rot + i / n * 6.283 + (r() - 0.5) * 0.35, l = len * (0.78 + r() * 0.34), wd = Math.min(l * 1.05, 6.283 * l * 0.62 / n * 1.5) + 0.12, roll = (r() - 0.5) * 0.16;
        dir.set(Math.cos(a), 0, Math.sin(a)); p0.set(lean * Math.sin(y / H * 3), y + (r() - 0.5) * H * 0.02, 0);
        const g = 0.86 + 0.24 * f, ao = (k) => (v, t, c) => cl(g * k * (0.46 + 0.5 * Math.pow(t, 0.7) + 0.12 * (1 - c)), 0.3, 1.15);
        frond(leaves, p0, dir, l, wd, { na: far ? 3 : 4, nc: far ? 2 : 4, sag, roll }, r, ao(0.92));
        if (!far) frond(leaves, p0, dir, l * (0.8 + r() * 0.12), wd * 0.66, { na: 4, nc: 2, sag: sag * 0.92, lift: 0.05 + l * 0.05, arch: 0.42, roll }, r, ao(1.1));
        clumps.push({ x: dir.x * l * 0.7, y: y - l * sag, z: dir.z * l * 0.7, R: l * 0.4 }); }
    }
    for (let k = 0; k < (far ? 2 : 4); k++) { const a = k * 1.571 + 0.4; dir.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); frond(leaves, p0.set(lean * 0.14, H * 0.93, 0), dir, 0.34, 0.3, { na: 2, nc: 2, sag: -1.1, arch: 0.3 }, r, () => 1.05); }   // the leader
    return { wood: wood.geo(), leaves: leaves.geo(true), clumps, H };
  });
}

// ------------------------------------------------------------------ a bush: many twigs from one root, leaf cards round a low dome
export function bushGeo(seed, o = {}) {
  const W = o.W || 1.1, Hh = o.H || 0.9, key = 'bush' + seed + ':' + W + ':' + Hh + (o.bloom ? 'b' : '');
  return keep(key, () => {
    const r = rand(seed * 3301 + 5), wood = new Acc(), leaves = new Acc(), mid = new THREE.Vector3(0, Hh * 0.5, 0), rad = new THREE.Vector3(W, Hh * 0.6, W);
    const n = 6 + Math.floor(r() * 4), clumps = [];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, e = 0.4 + r() * 0.9, end = new THREE.Vector3(Math.cos(a) * Math.cos(e) * W * 0.8, Hh * 0.35 + Math.sin(e) * Hh * 0.6, Math.sin(a) * Math.cos(e) * W * 0.8);
      tube(wood, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(end.x * 0.4, end.y * 0.5, end.z * 0.4), end], (t) => 0.035 * (1 - 0.8 * t), 4, 2, 1, () => 0.55);
    }
    const aoL = (v, d) => cl(0.45 + 0.5 * v.y / Hh + 0.25 * d, 0.34, 1.08), nc = Math.round(10 + W * W * 10);
    blob(leaves, new THREE.Vector3(0, Hh * 0.52, 0), W * 0.62, mid, rad, aoL, r, 0.8, o.bloom);     // the heart of it: no hole seen from above
    for (let i = 0; i < nc; i++) {
      const a = r() * 6.283, u = r(), k = 0.55 + r() * 0.45, c = new THREE.Vector3(Math.cos(a) * W * k * Math.sqrt(1 - u * u * 0.6), Hh * (0.25 + 0.75 * u) * k + 0.1, Math.sin(a) * W * k * Math.sqrt(1 - u * u * 0.6));
      clumps.push({ x: c.x, y: c.y, z: c.z, R: W * 0.3 });
      if (i % 2 === 0) { const Rb = W * (0.42 + r() * 0.12), K = globalThis.__leaf || ''; blob(leaves, c, Rb * (o.bloom ? 1 : 0.92), mid, rad, aoL, r, 0.8, o.bloom, K); if (!o.bloom && K !== 'kite') sprigs(leaves, c, Rb, mid, rad, aoL, rand(seed * 71 + i), 0.8, 20, W * 0.42); }   // (round 16 pass 2: soft masses, not cards)
    }
    return { wood: wood.geo(), leaves: leaves.geo(true), clumps, H: Hh };
  });
}

// ------------------------------------------------------------------ a bare tree: a trunk that forks and forks again into fine twigs (no leaves)
export function bareTreeGeo(r, H) {
  const wood = new Acc(), tips = [], up = new THREE.Vector3(0, 1, 0);
  const grow = (p, dir, len, rad, depth) => {
    const bend = new THREE.Vector3((r() - 0.5) * 0.35, 0, (r() - 0.5) * 0.35), m = p.clone().addScaledVector(dir, len * 0.5).addScaledVector(bend, len * 0.25), q = p.clone().addScaledVector(dir, len).addScaledVector(bend, len * 0.15);
    tube(wood, [p, m, q], (t) => rad * (1 - 0.38 * t) * (depth === 3 ? 1 + 0.6 * Math.exp(-t * 14) : 1), depth >= 2 ? 7 : depth === 1 ? 5 : 4, depth >= 2 ? 3 : 2, 1, () => 1);
    if (depth === 0) { tips.push(q); return; }
    const n = depth >= 3 ? 3 + Math.floor(r() * 2) : 2 + Math.floor(r() * 2), y0 = r() * 6.28, nd = q.clone().sub(m).normalize();
    for (let i = 0; i < n; i++) {
      const a = y0 + i / n * 6.283 + (r() - 0.5) * 0.9, tilt = (depth >= 3 ? 0.5 : 0.6) + r() * 0.4, at = (depth >= 3 ? 0.62 : 0.5) + r() * 0.45;
      const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), d2 = nd.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt)).normalize();
      const from = p.clone().lerp(q, at);
      grow(from, d2, len * (0.56 + r() * 0.2), rad * 0.38 * (1 - at * 0.3) + 0.01, depth - 1);
    }
    if (depth >= 2 && r() < 0.6) grow(q, nd.clone().add(new THREE.Vector3((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3)).normalize(), len * 0.5, rad * 0.55, depth - 2);
  };
  grow(new THREE.Vector3(), new THREE.Vector3((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize(), H * 0.42, 0.12 + H * 0.02, 3);
  return { geo: wood.geo(), tips };
}
// (what changes here while the level plays: put back after a fall, rewind.js)
held([LEAFU]);
