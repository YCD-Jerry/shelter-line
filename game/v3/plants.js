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
class Acc {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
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

// ------------------------------------------------------------------ materials
const DS_NORMAL = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '');
// leaves: drawn clusters, cut out where the drawing is clear; both sides lit as the outside of the crown
export function leafMat(map, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82, metalness: 0, color: opts.color || 0xffffff, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.ei || 0 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', DS_NORMAL); };
  m.customProgramCacheKey = () => 'leafCard';
  return m;
}
export function barkMat(col = 0x7a5a48) { return keep('barkMat' + col, () => new THREE.MeshStandardMaterial({ map: barkTex(col), vertexColors: true, roughness: 0.95, color: 0xffffff })); }

// ------------------------------------------------------------------ a broad-leaved tree
// H: height; spread: crown radius; lean; n limbs; dense: clumps per m^2 of crown; seed picks the shape
export function broadTreeGeo(seed, o = {}) {
  const H = o.H || 6, spread = o.spread || H * 0.42, key = 'broad' + seed + ':' + H.toFixed(1) + ':' + spread.toFixed(1) + ':' + (o.style || '');
  return keep(key, () => {
    const r = rand(seed * 7919 + 3), wood = new Acc(), leaves = new Acc();
    const style = o.style || 'round';                             // round (oak-like), tall (narrower, higher), weep (cherry: wide, low)
    const cy = H * (style === 'weep' ? 0.7 : style === 'tall' ? 0.7 : 0.66), Ry = H * (style === 'tall' ? 0.36 : style === 'weep' ? 0.24 : 0.3);
    const mid = new THREE.Vector3((r() - 0.5) * 0.4, cy, (r() - 0.5) * 0.4), rad = new THREE.Vector3(spread, Ry, spread);
    // the trunk: a flared foot, a lean and a soft S, splitting where the crown begins
    const R0 = o.R || H * 0.045, lean = (o.lean ?? 0.18) * (r() < 0.5 ? 1 : -1), la = r() * 6.28, ht = H * (style === 'weep' ? 0.38 : 0.48);
    const tp = []; for (let k = 0; k <= 4; k++) { const t = k / 4; tp.push(new THREE.Vector3(Math.cos(la) * lean * H * 0.25 * t * t + Math.sin(t * 3 + seed) * 0.08 * H * 0.1, t * ht, Math.sin(la) * lean * H * 0.25 * t * t)); }
    const aoW = (t, p) => 0.72 + 0.4 * cl(p.y / H * 1.6, 0, 1);
    tube(wood, tp, (t) => R0 * (1 + 0.7 * Math.exp(-t * 10)) * (1 - 0.3 * t), 9, 4, 2, aoW);
    const top = tp[4].clone(), tips = [];
    // limbs: out and up to the crown's shell, each with twigs forking off toward the shell near it
    const nL = o.limbs || 4 + Math.floor(r() * 3);
    for (let i = 0; i < nL; i++) {
      const a = i / nL * 6.283 + (r() - 0.5) * 0.9, e = style === 'weep' ? 0.15 + r() * 0.35 : 0.2 + r() * 0.55;
      const end = new THREE.Vector3(mid.x + Math.cos(a) * Math.cos(e) * spread * 0.82, mid.y + Math.sin(e) * Ry * 0.85, mid.z + Math.sin(a) * Math.cos(e) * spread * 0.82);
      const st = new THREE.Vector3().lerpVectors(tp[2], top, 0.5 + r() * 0.5);
      const m1 = new THREE.Vector3().lerpVectors(st, end, 0.45); m1.y += (style === 'weep' ? 0.1 : 0.25) * H * 0.3;
      const pts = [st, m1, end], Rl = R0 * (0.5 + r() * 0.15);
      const cv = tube(wood, pts, (t) => Rl * (1 - 0.85 * t) + 0.012, 6, 4, 1, aoW); tips.push(end);
      const nt = 2 + Math.floor(r() * 3);
      for (let j = 0; j < nt; j++) {
        const t0 = 0.35 + r() * 0.5, s0 = cv.getPointAt(t0), a2 = a + (r() - 0.5) * 1.6, e2 = e + (r() - 0.3) * 0.8;
        const e3 = new THREE.Vector3(mid.x + Math.cos(a2) * Math.cos(e2) * spread * (0.7 + r() * 0.3), mid.y + Math.sin(e2) * Ry * (0.7 + r() * 0.3), mid.z + Math.sin(a2) * Math.cos(e2) * spread * (0.7 + r() * 0.3));
        const m2 = new THREE.Vector3().lerpVectors(s0, e3, 0.5); m2.y += 0.1 * H * 0.2;
        tube(wood, [s0, m2, e3], (t) => Rl * (1 - 0.85 * t0) * 0.6 * (1 - 0.8 * t) + 0.008, 5, 3, 1, aoW); tips.push(e3);
      }
    }
    // foliage clumps: at every twig end, then over the shell (more on top than below), a few deeper in
    const clumps = [], rc = o.clumpR || spread * (style === 'weep' ? 0.25 : 0.34);
    for (const t of tips) clumps.push({ c: t, R: rc * (0.85 + r() * 0.3) });
    const nF = Math.round((o.fill ?? (style === 'weep' ? 0.75 : 1)) * spread * spread * 2.2);
    for (let i = 0; i < nF; i++) {
      const a = r() * 6.283, u = r() * 2 - 1, e = Math.asin(u) * (u < 0 ? 0.65 : 1), k = 0.72 + r() * 0.3;
      clumps.push({ c: new THREE.Vector3(mid.x + Math.cos(a) * Math.cos(e) * spread * k, mid.y + Math.sin(e) * Ry * k, mid.z + Math.sin(a) * Math.cos(e) * spread * k), R: rc * (0.8 + r() * 0.35) });
    }
    for (let i = 0; i < nF * 0.2; i++) { const a = r() * 6.283; clumps.push({ c: new THREE.Vector3(mid.x + Math.cos(a) * spread * 0.4, mid.y + (r() - 0.3) * Ry * 0.5, mid.z + Math.sin(a) * spread * 0.4), R: rc }); }
    const aoL = (v, d) => cl(0.42 + 0.38 * (v.y - mid.y) / Ry + 0.35 * d, 0.3, 1.08);
    const perC = o.cards || 7;
    for (const C of clumps) {
      const out = new THREE.Vector3().subVectors(C.c, mid);
      for (let k = 0; k < perC; k++) {
        const p = new THREE.Vector3((r() - 0.5), (r() - 0.5) * 0.8, (r() - 0.5)).multiplyScalar(C.R * 1.3).add(C.c);
        card(leaves, p, C.R * (1.45 + r() * 0.5), r, mid, rad, aoL, out);
      }
    }
    return { wood: wood.geo(), leaves: leaves.geo(), clumps: clumps.map(C => ({ x: C.c.x, y: C.c.y, z: C.c.z, R: C.R })), H, spread, top: mid.y + Ry };
  });
}

// ------------------------------------------------------------------ a conifer: whorls of drooping boughs up a straight stem
export function pineTreeGeo(seed, o = {}) {
  const H = o.H || 4.6, key = 'pine' + seed + ':' + H;
  return keep(key, () => {
    const r = rand(seed * 4211 + 9), wood = new Acc(), leaves = new Acc(), R0 = H * 0.035, Rb = o.R || H * 0.3;
    const mid = new THREE.Vector3(0, H * 0.48, 0), rad = new THREE.Vector3(Rb, H * 0.55, Rb);
    const stem = []; for (let k = 0; k <= 5; k++) stem.push(new THREE.Vector3((r() - 0.5) * 0.06, k / 5 * H, (r() - 0.5) * 0.06));
    tube(wood, stem, (t) => R0 * (1 + 0.5 * Math.exp(-t * 12)) * (1 - 0.92 * t) + 0.01, 8, 3, 2, (t) => 0.6 + 0.4 * t);
    const aoL = (v, d) => cl(0.35 + 0.5 * (v.y / H) * 0.6 + 0.4 * d * 0.7, 0.28, 1.05);
    const clumps = [];
    for (let y = H * 0.16; y < H * 0.97; y += H * (0.085 + r() * 0.03)) {
      const f = (y - H * 0.12) / (H * 0.88), len = Rb * (1 - f) * (0.85 + r() * 0.3) + 0.18, n = 5 + Math.floor(r() * 3), rot = r() * 6.28;
      for (let i = 0; i < n; i++) {
        const a = rot + i / n * 6.283 + (r() - 0.5) * 0.4, dx = Math.cos(a), dz = Math.sin(a), droop = 0.35 + f * 0.1;
        const p0 = new THREE.Vector3(0, y, 0), p1 = new THREE.Vector3(dx * len * 0.5, y + len * 0.05, dz * len * 0.5), p2 = new THREE.Vector3(dx * len, y - len * droop, dz * len);
        tube(wood, [p0, p1, p2], (t) => R0 * 0.35 * (1 - f * 0.6) * (1 - 0.8 * t) + 0.006, 4, 2, 1, () => 0.6);
        // needle sprays: cards laid along the bough from near the stem to past its tip, one flat and one tipped up a
        // little, each drawn spray pointing outward; the upper ones lighter (lit), the lower darker
        boughCard(leaves, p0, p2, len * 0.7 + 0.45, -0.05, mid, rad, aoL, r);
        boughCard(leaves, p0, p2, len * 0.6 + 0.4, 0.6, mid, rad, aoL, r);
        if (len > 0.9) { const q0 = new THREE.Vector3().lerpVectors(p0, p2, 0.35); const off = new THREE.Vector3(-dz, 0, dx).multiplyScalar(len * 0.25 * (r() < 0.5 ? 1 : -1)); boughCard(leaves, q0, p2.clone().add(off), len * 0.6 + 0.3, 0.3, mid, rad, aoL, r); }
        clumps.push({ x: p2.x * 0.7, y: p2.y, z: p2.z * 0.7, R: len * 0.4 });
      }
    }
    for (let k = 0; k < 3; k++) card(leaves, new THREE.Vector3(0, H * (0.93 + k * 0.03), 0), 0.5 - k * 0.1, r, mid, rad, aoL, new THREE.Vector3(0, 1, 0), 0);   // the leader
    return { wood: wood.geo(), leaves: leaves.geo(), clumps, H };
  });
}

// ------------------------------------------------------------------ a bush: many twigs from one root, leaf cards round a low dome
export function bushGeo(seed, o = {}) {
  const W = o.W || 1.1, Hh = o.H || 0.9, key = 'bush' + seed + ':' + W + ':' + Hh;
  return keep(key, () => {
    const r = rand(seed * 3301 + 5), wood = new Acc(), leaves = new Acc(), mid = new THREE.Vector3(0, Hh * 0.5, 0), rad = new THREE.Vector3(W, Hh * 0.6, W);
    const n = 6 + Math.floor(r() * 4), clumps = [];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, e = 0.4 + r() * 0.9, end = new THREE.Vector3(Math.cos(a) * Math.cos(e) * W * 0.8, Hh * 0.35 + Math.sin(e) * Hh * 0.6, Math.sin(a) * Math.cos(e) * W * 0.8);
      tube(wood, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(end.x * 0.4, end.y * 0.5, end.z * 0.4), end], (t) => 0.035 * (1 - 0.8 * t), 4, 2, 1, () => 0.55);
    }
    const aoL = (v, d) => cl(0.4 + 0.55 * v.y / Hh + 0.25 * d, 0.3, 1.05), nc = Math.round(10 + W * W * 10);
    for (let i = 0; i < nc; i++) {
      const a = r() * 6.283, u = r(), k = 0.55 + r() * 0.45, c = new THREE.Vector3(Math.cos(a) * W * k * Math.sqrt(1 - u * u * 0.6), Hh * (0.25 + 0.75 * u) * k + 0.1, Math.sin(a) * W * k * Math.sqrt(1 - u * u * 0.6));
      clumps.push({ x: c.x, y: c.y, z: c.z, R: W * 0.3 });
      for (let j = 0; j < 4; j++) card(leaves, c.clone().add(new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5).multiplyScalar(W * 0.35)), W * (0.55 + r() * 0.3), r, mid, rad, aoL, c.clone().sub(mid));
    }
    return { wood: wood.geo(), leaves: leaves.geo(), clumps, H: Hh };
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
