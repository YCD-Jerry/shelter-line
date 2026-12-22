// The nine signs, 10 % to 90 %, one at each tenth of the way (Jerry 2026-12-22: "don't forget the percent signs, nine of
// them, and where each goes must be designed"). In the official levels they belong to the place: written thin on a log, a
// plate, a plank, the ground, beside the line where it is at that moment, never on the screen. So each of ours is made
// of what its place is made of:
//   10 cut into a slab of the new earth   20 drawn in the canyon's sand   30 daisies in the meadow
//   40 light on the bamboo pool           50 road paint in the black-and-white wood   60 petals of the violet fall
//   70 ink on a votive board (ema) at the shrine   80 lamps on the bridge's far rail   90 a constellation in the dark water
// As the line reaches the tenth the sign lights up once. All of it follows from the beat alone, so it is right after a
// revive or a jump too. Beats: the same sum as the result card (main.js showCard): 0 % at -2, 100 % at 484.
import * as THREE from 'three';
import { distToPath, yAt } from './path.js';

const S2 = Math.SQRT1_2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const rnd = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const beatOf = (pct) => -2 + 486 * pct / 100;

// ---- a hand's thin numerals, as strokes in a box one high (x to the right, y up)
const el = (cx, cy, rx, ry, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 + i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const bz = (...p) => { const o = []; for (let i = 0; i + 3 < p.length; i += 3) for (let k = i ? 1 : 0; k <= 14; k++) { const t = k / 14, u = 1 - t, [a, b, c, d] = p.slice(i, i + 4); o.push([0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j])); } return o; };
const six = bz([.46, 1], [.2, .88], [.02, .62], [.02, .3], [.02, -.1], [.55, -.1], [.55, .3], [.55, .67], [.1, .69], [.03, .36]);
const GL = {
  0: [.72, [el(.28, .5, .27, .5)]], 1: [.5, [[[.05, .8], [.27, 1], [.27, 0]]]],
  2: [.72, [[...bz([.03, .74], [.05, 1.08], [.53, 1.1], [.53, .73], [.53, .48], [.22, .28], [.02, 0]), [.56, 0]]]],
  3: [.7, [[[.05, 1], [.5, 1], [.23, .6], ...bz([.23, .6], [.64, .64], [.64, 0], [.25, 0], [.12, 0], [.04, .07], [.01, .16])]]],
  4: [.72, [[[.4, 0], [.4, 1], [0, .3], [.57, .3]]]],
  5: [.7, [[[.5, 1], [.1, 1], [.05, .56], ...bz([.05, .56], [.25, .74], [.56, .62], [.54, .31], [.52, -.04], [.15, -.08], [.01, .14])]]],
  6: [.72, [six]], 7: [.7, [[[.02, 1], [.54, 1], [.18, 0]]]], 8: [.72, [el(.28, .75, .2, .25), el(.28, .26, .27, .26)]],
  9: [.72, [six.map(([x, y]) => [.57 - x, 1 - y])]], '%': [.7, [[[.06, 0], [.6, 1]], el(.14, .8, .13, .19, 18), el(.53, .2, .13, .19, 18)]],
};
export function strokes(text) { let x = 0; const out = []; for (const c of text) { const [w, s] = GL[c]; for (const l of s) out.push(l.map(p => [p[0] + x, p[1]])); x += w; } return { w: x - 0.12, L: out }; }
// points along the strokes, evenly spaced
function dots(text, gap) {
  const { w, L } = strokes(text), o = [];
  L.forEach((l, li) => { let len = 0; for (let i = 1; i < l.length; i++) len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
    const closed = Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 0.01, n = Math.max(1, Math.round(len / gap)), st = len / n; let need = 0, i = 1, at = 0;
    for (let k = 0; k < n + (closed ? 0 : 1); k++, need += st) { while (i < l.length - 1 && at + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) < need) { at += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); i++; }
      const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) || 1, t = Math.min(1, (need - at) / d); o.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t, li]); } });
  return { w, L: o };
}
// ---- the written ones: a picture of the strokes, kept between runs
const TEX = {};
function inkTex(text, kind) {
  const key = text + kind; if (TEX[key]) return TEX[key];
  const W = 768, H = 384, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), { w, L } = strokes(text), M = 44, k = Math.min((W - 2 * M) / w, H - 2 * M), r = rnd(text.charCodeAt(0) * 77);
  const x0 = (W - w * k) / 2, y0 = (H + k) / 2, line = (lw, col, dx = 0, dy = 0) => { g.lineWidth = lw; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; for (const l of L) { g.beginPath(); l.forEach((p, i) => { const X = x0 + p[0] * k + dx, Y = y0 - p[1] * k + dy; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); } };
  if (kind === 'cut') { line(27, 'rgba(255,240,205,.75)', 4, 6); line(25, '#5a3f28'); line(15, '#33210f', -2, -3); }
  else if (kind === 'sand') {                          // a finger's furrow: pushed-up sand on both sides, shadow in the middle
    for (let n = 0; n < 900; n++) { const l = L[Math.floor(r() * L.length)], p = l[Math.floor(r() * l.length)], a = r() * 6.3, d = 14 + r() * 20; g.fillStyle = r() < 0.5 ? 'rgba(255,214,170,.5)' : 'rgba(120,52,26,.35)'; g.fillRect(x0 + p[0] * k + Math.cos(a) * d, y0 - p[1] * k + Math.sin(a) * d, 2 + r() * 3, 2 + r() * 3); }
    line(38, 'rgba(255,222,184,.8)', 3, 4); line(27, '#8d4526'); line(16, '#5b2713', -2, -3);
  } else if (kind === 'paint') { line(46, 'rgba(14,14,18,.6)'); line(31, '#f4f4f0'); g.globalCompositeOperation = 'destination-out';                       // worn by wheels and rain
    for (let n = 0; n < 1500; n++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.7})`; const s = 1 + r() * r() * 7; g.fillRect(r() * W, r() * H, s, s * (0.5 + r())); }
    for (let n = 0; n < 16; n++) { g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 1 + r() * 2.5; g.beginPath(); let X = r() * W, Y = r() * H; g.moveTo(X, Y); for (let i = 0; i < 6; i++) g.lineTo(X += (r() - .5) * 90, Y += (r() - .5) * 90); g.stroke(); }
  } else if (kind === 'light') { g.shadowColor = '#fff'; g.shadowBlur = 26; line(13, 'rgba(255,255,255,.9)'); g.shadowBlur = 8; line(9, '#fff'); }
  else if (kind === 'ema') {                           // a board of cypress, the ink a brush's
    g.fillStyle = '#e2b77c'; g.fillRect(0, 0, W, H); for (let n = 0; n < 90; n++) { g.strokeStyle = `rgba(${r() < .5 ? '150,95,45' : '255,226,176'},${0.08 + r() * 0.18})`; g.lineWidth = 1 + r() * 4; const Y = r() * H, a = r() * 14, f = r() * 6; g.beginPath(); for (let X = 0; X <= W; X += 24) g.lineTo(X, Y + Math.sin(X / 150 + f) * a); g.stroke(); }
    g.strokeStyle = '#b3372c'; g.lineWidth = 9; g.strokeRect(16, 16, W - 32, H - 32); line(30, '#241a18'); line(37, 'rgba(36,26,24,.35)');
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.k = k / H; return TEX[key] = t;
}

// where each goes: beat b, then metres forward (f) and to the right (r) as the picture sees them; h: how tall; lie: fix: the
// spot was picked by hand from the ones that are clear, clear of the way, and in the picture on a wide screen and an upright phone alike (y above the ground), else the nearest clear one is taken; lie: which
// way its words run ('z' up to the right, 'x' down to the right, as the two directions of the way; 'cam' upright, facing us; 'up' upright along a rail)
const PLAN = [
  { p: 10, f: 7.5, r: -4.5, h: 2.1, lie: 'x', kind: 'cut', from: 45.6, to: 62 },
  { p: 20, f: 4, r: 8.5, h: 2.5, lie: 'x', fix: 0.06, kind: 'sand', from: 86, to: 102 },
  { p: 30, f: 1.7, r: 5.6, h: 2.7, fix: 0, lie: 'x', kind: 'daisy', from: 133, to: 160 },
  { p: 40, f: 3.9, r: 6.1, h: 2.0, fix: 0.17, lie: 'z', kind: 'water', from: 191.3, to: 203 },
  { p: 50, f: 8.5, r: 0.5, h: 2.3, lie: 'z', fix: 0.14, kind: 'paint', from: 233.2, to: 246 },
  { p: 60, f: 9.5, r: 4.2, h: 2.8, lie: 'cam', kind: 'petal', from: 286.2, to: 290.9 },
  { p: 70, f: 3.5, r: 3.5, h: 1.5, fix: 0, lie: 'cam', kind: 'ema', from: 333.4, to: 347.4 },
  { p: 80, f: 0, r: 0, h: 2.5, lie: 'up', kind: 'lamps', from: 377, to: 396 },
  { p: 90, f: 5, r: 5.4, h: 2.6, lie: 'z', kind: 'stars', from: 428, to: 437.6 },
];
const BASIS = { z: [[0, 1], [1, 0]], x: [[-1, 0], [0, 1]] };          // along the words, up the words (on the ground)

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
const flat = (w, h) => new THREE.PlaneGeometry(w, h);
// lay something made in the plane (x along the words, y up them) on the ground, or stand it facing the camera
function lay(o, lie, x, y, z) {
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  if (lie === 'cam') { X.set(-S2, 0, S2); Y.set(0.26, 0.93, 0.26).normalize(); } else if (lie === 'up') { X.set(0, 0, 1); Y.set(0, 1, 0); } else { const [u, v] = BASIS[lie]; X.set(u[0], 0, u[1]); Y.set(v[0], 0, v[1]); }
  Z.crossVectors(X, Y); o.matrixAutoUpdate = true; o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); o.position.set(x, y, z); return o;
}
const daisyGeo = () => {          // eight white petals round a yellow heart, looking up (+z here)
  const p = [], c = [], id = [], v = (x, y, z, r, g, b) => { p.push(x, y, z); c.push(r, g, b); return p.length / 3 - 1; };
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, ca = Math.cos(a), sa = Math.sin(a), q = (l, w, z, s) => v(ca * l - sa * w, sa * l + ca * w, z, s, s, s);
    const f = q(0.04, 0, 0, 0.72), l = q(0.13, -0.05, 0.03, 0.95), r = q(0.13, 0.05, 0.03, 0.95), t = q(0.21, 0, 0.015, 1); id.push(f, l, t, f, t, r); }
  const m = v(0, 0, 0.055, 1, 0.72, 0.1), ring = Array.from({ length: 7 }, (_, i) => v(Math.cos(i / 7 * 6.2832) * 0.06, Math.sin(i / 7 * 6.2832) * 0.06, 0.02, 0.95, 0.55, 0.04)); ring.forEach((k, i) => id.push(m, k, ring[(i + 1) % 7]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
};
const petalGeo = () => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.42, -0.2, 0.36, 0.34, 0.08, 0.5); s.lineTo(0, 0.4); s.lineTo(-0.08, 0.5); s.bezierCurveTo(-0.36, 0.34, -0.42, -0.2, 0, -0.5); return new THREE.ShapeGeometry(s, 5); };
const lightMat = (map, col, mode) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide,
  uniforms: { map: { value: map }, uC: { value: new THREE.Color(col) }, uA: { value: 0 }, uT: { value: 0 }, uF: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D map; uniform vec3 uC; uniform float uA, uT, uF; varying vec2 vU;
    void main() { vec2 u = vU; ${mode === 'water' ? 'u += vec2(sin(u.y * 26.0 + uT * 1.9), sin(u.x * 34.0 - uT * 1.5)) * vec2(0.0028, 0.005) * (1.0 + 0.6 * uF);' : ''}
      float a = texture2D(map, u).a * uA * smoothstep(-0.12, 0.06, uA * 1.35 - u.x * 0.3); if (a < 0.01) discard;
      gl_FragColor = vec4(uC * (1.0 + 1.6 * uF), min(1.0, a * (0.9 + 0.5 * uF))); }` });

export class Signs {
  constructor(W) {
    this.W = W; this.list = []; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    for (const S of PLAN) {
      const b = beatOf(S.p); if (b > W.endBeat - 4) continue;
      const text = S.p + '%', a = W.posAt(b), g = new THREE.Group(), hw = strokes(text).w * S.h / 2, wide = !!BASIS[S.lie], [u, w] = wide ? BASIS[S.lie] : [[-S2, S2], [S2, S2]], r = rnd(900 + S.p);
      let x = a.x + S2 * S.f - S2 * S.r, z = a.z + S2 * S.f + S2 * S.r, y = yAt(W.P, b);
      if (S.kind === 'lamps') { const c = W.posAt(b + 0.62); x = c.x + 2.75; z = c.z; y += 2.1; }       // standing on the far rail of the bridge, over the water
      else if (S.fix !== undefined) y = W.groundAt(x, z) + S.fix; else if (S.kind !== 'petal') { const c = clearSpot(W, x, z, u, w, hw + 0.25, wide ? S.h / 2 + 0.25 : 0.9, b, { side: { ...a, s: Math.sign(S.r) }, reach: 6 }); if (c) { x = c.x; z = c.z; y = c.y; } else { y = W.groundAt(x, z); console.info('sign', S.p, 'no clear spot'); } }
      const o = { ...S, b, g, x, y, z, tick: null }; g.visible = false; W.root.add(g); this.list.push(o);
      const paint = (kind, extra = {}) => { const t = inkTex(text, kind), hh = S.h / t.userData.k, m = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, ...extra }); const p = new THREE.Mesh(flat(hh * 2, hh), m); p.receiveShadow = true; p.renderOrder = 5; o.m = m; return p; };      // (after the water and the wet road, which are drawn late too)
      if (S.kind === 'cut') {                          // its own slab, lying a little proud of the rest
        const box = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.1, S.h + 1.0, 0.5, 6, 4, 1), new THREE.MeshStandardMaterial({ color: 0xb99560, roughness: 0.9, flatShading: true })), p = box.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) > hw + 0.5 || Math.abs(p.getY(i)) > S.h / 2 + 0.45) { p.setX(i, p.getX(i) * (0.95 + 0.05 * Math.sin(p.getY(i) * 5.1 + 1))); p.setY(i, p.getY(i) * (0.94 + 0.06 * Math.sin(p.getX(i) * 3.7))); }
        box.geometry.computeVertexNormals(); box.castShadow = box.receiveShadow = true; const h = new THREE.Group(); h.add(box); const t = paint('cut'); t.position.z = 0.262; h.add(t); lay(h, S.lie, x, y + 0.1, z); g.add(h);
        o.tick = (bt, k, fl) => { const d = clamp((bt - (b - 2.2)) / 1.1, 0, 1), s = 1 - (1 - d) ** 3; h.position.y = y + 0.1 + 9 * (1 - s); h.visible = d > 0; o.m.emissiveIntensity = 0.9 * fl; };          // (it flies in and settles, as the other stones do)
      } else if (S.kind === 'sand' || S.kind === 'paint') { const p = paint(S.kind); g.add(lay(p, S.lie, x, y, z)); o.tick = (bt, k, fl) => { o.m.opacity = k; o.m.emissiveIntensity = (S.kind === 'paint' ? 0.25 : 0) + 0.8 * fl; }; }
      else if (S.kind === 'water') { const t = inkTex(text, 'light'), hh = S.h / t.userData.k, m = lightMat(t, 0xf2fff4, 'water'); { const q = new THREE.Mesh(flat(hh * 2, hh), m); q.renderOrder = 5; g.add(lay(q, S.lie, x, y, z)); } o.tick = (bt, k, fl) => { m.uniforms.uA.value = k; m.uniforms.uT.value = W.t; m.uniforms.uF.value = fl; }; }
      else if (S.kind === 'ema') {
        const t = inkTex(text, 'ema'), wood = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.85 }), red = new THREE.MeshStandardMaterial({ color: 0xc23a2e, roughness: 0.7 }), bw = 3.7, bh = 1.85, h = new THREE.Group();
        const add = (gm, m, X, Y, Z = 0, rz = 0) => { const q = new THREE.Mesh(gm, m); q.position.set(X, Y, Z); q.rotation.z = rz; q.castShadow = q.receiveShadow = true; h.add(q); return q; };
        o.m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
        const swing = new THREE.Group(); swing.position.y = 2.75; h.add(swing); const board = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.12), [wood, wood, wood, wood, o.m, wood]); board.position.y = -0.42 - bh / 2; board.castShadow = board.receiveShadow = true; swing.add(board);
        for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.1, 0.12, 3.1, 10), red, s * (bw / 2 + 0.42), 1.55); add(new THREE.BoxGeometry(bw * 0.62, 0.1, 0.75), wood, s * bw * 0.27, 3.22, 0, -s * 0.2); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 6), red); c.position.set(s * bw * 0.33, -0.2, 0); swing.add(c); }
        add(new THREE.BoxGeometry(bw + 1.3, 0.13, 0.16), red, 0, 2.8);
        h.rotation.y = Math.PI * 1.25; h.position.set(x, y, z); g.add(h); o.tick = (bt, k, fl) => { const d = Math.max(0, bt - b); swing.rotation.x = 0.03 * Math.sin(W.t * 1.3) + (bt > b ? 0.2 * Math.exp(-d * 0.7) * Math.sin(d * 4.4) : 0); o.m.emissiveIntensity = 0.35 * fl; };      // (the wind of the lines sets it swinging)
      } else {                                         // the ones made of many small things
        const gap = { daisy: 0.075, petal: 0.052, lamps: 0.115, stars: 0.2 }[S.kind], D = dots(text, gap), n = D.L.length, cx = D.w / 2;
        const mat = S.kind === 'daisy' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.12 }) : S.kind === 'petal' ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x5a0f86, emissiveIntensity: 0.25 }) : new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
        const geo = S.kind === 'daisy' ? daisyGeo() : S.kind === 'petal' ? petalGeo() : new THREE.CircleGeometry(0.5, S.kind === 'lamps' ? 16 : 10), im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.castShadow = S.kind === 'daisy'; if (S.kind === 'stars') im.renderOrder = 5; g.add(im);
        const base = lay(new THREE.Object3D(), S.lie, x, y, z); base.updateMatrix(); const c = new THREE.Color();
        const it = D.L.map(([X, Y], i) => { const l = v.set((X - cx) * S.h, (Y - 0.5) * S.h, 0).applyMatrix4(base.matrix).clone(); if (S.kind === 'petal') l.y += 1.7; return { l, X, k: r(), a: r() * 6.28, b: r() * 6.28, s: 0.8 + r() * 0.45, d: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5) }; });
        if (S.kind === 'daisy') for (const t of it) { t.l.x += (t.k - 0.5) * 0.1; t.l.z += (t.s - 1) * 0.12; t.l.y = W.groundAt(t.l.x, t.l.z) + 0.34 + t.k * 0.08; }
        if (S.kind === 'petal') it.forEach((t, i) => im.setColorAt(i, c.setHex([0x5c1a9c, 0x7a22b8, 0x4a1488, 0x9a2cc4][Math.floor(t.k * 4)])));
        let lines = null;
        if (S.kind === 'stars') { const p = []; D.L.forEach((d, i) => { const n1 = D.L[i + 1]; if (n1 && n1[2] === d[2]) { const A = it[i].l, B = it[i + 1].l; p.push(A.x, A.y + 0.1, A.z, B.x, B.y + 0.1, B.z); } }); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xbfd4ff, transparent: true, opacity: 0, depthWrite: false })); lines.frustumCulled = false; g.add(lines); }
        if (S.kind === 'lamps') {                      // the rail sign's thin steel frame, on two legs
          const st = new THREE.MeshStandardMaterial({ color: 0x27324c, roughness: 0.5, metalness: 0.4 }), W2 = D.w * S.h / 2 + 0.45, H2 = S.h / 2 + 0.4, bar = (w, h, X, Y) => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.09, h, w), st); q.position.set(x + 0.09, y + Y, z + X); q.castShadow = true; g.add(q); };
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, H2 * 2, W2 * 2), new THREE.MeshStandardMaterial({ color: 0x0b1226, roughness: 0.45, metalness: 0.3 })); back.position.set(x + 0.12, y, z); back.castShadow = true; g.add(back);      // (dark behind the lamps, so that they read against the sea)
          bar(W2 * 2, 0.09, 0, H2); bar(W2 * 2, 0.09, 0, -H2); for (const s of [-1, 1]) { bar(0.09, H2 * 2, s * W2, 0); bar(0.12, 0.9, s * W2 * 0.8, -H2 - 0.42); }
        }
        const qb = base.quaternion;
        o.tick = (bt, k, fl) => {
          for (let i = 0; i < n; i++) { const t = it[i]; let s = 1; v.copy(t.l); q.copy(qb);
            if (S.kind === 'daisy') { const d = clamp((bt - (b - 4.2 + t.X * 0.9 + t.k * 0.5)) / 0.7, 0, 1); s = t.s * 1.12 * (d < 1 ? 1 - (1 - d) ** 2 * Math.cos(d * 4.5) : 1 + 0.25 * fl); if (d <= 0) s = 0; v.y -= 0.3 * (1 - d); q.multiply(new THREE.Quaternion().setFromEuler(e.set((t.k - 0.5) * 0.5 + 0.1 * Math.sin(W.t * 1.7 + v.x), (t.s - 1) * 0.8, t.a))); }
            else if (S.kind === 'petal') { const c = sm((bt - (b - 3.0 + t.k * 1.0)) / 1.3), go = Math.max(0, bt - (b + 0.35 + t.k * 0.3)), f = 1 - c; s = 0.23 * t.s * sm((bt - (b - 3.2)) / 0.5) * clamp(1.15 - go * 0.9, 0, 1);
              v.x += t.d.x * 16 * f + go * go * 5 * (t.d.x + 0.35); v.y += t.d.y * 9 * f + Math.sin(W.t * 2 + t.a) * 0.03 + go * go * 4 * (t.k + 0.3); v.z += t.d.z * 16 * f + go * go * 5 * (t.d.z + 0.35); q.multiply(new THREE.Quaternion().setFromEuler(e.set(f * t.a + go * 2 + (t.k - 0.5) * 0.7, f * t.b + go * 3 + 0.25 * Math.sin(W.t * 1.4 + t.b), t.a))); }
            else if (S.kind === 'lamps') { const on = sm((bt - (b - 4.5 + t.X * 1.6)) / 0.35); s = 0.21 * (0.7 + 0.3 * on) * (1 + 0.3 * fl); im.setColorAt(i, c.setRGB(0.1 + 0.9 * on + fl, 0.2 + 1.7 * on + fl, 0.28 + 1.9 * on + fl)); }
            else { const on = sm((bt - (b - 4 + t.X * 1.3 + t.k * 0.5)) / 0.6), tw = 0.75 + 0.35 * Math.sin(W.t * (2 + t.k * 2) + t.a); s = (0.1 + 0.13 * t.k * t.k) * on * tw * (1 + 0.6 * fl) + 1e-4; v.y += 0.12; im.setColorAt(i, c.setRGB(1.7 + fl, 1.75 + fl, 2.3 + fl)); }
            im.setMatrixAt(i, M.compose(v, q, sv.setScalar(Math.max(1e-4, s)))); }
          im.instanceMatrix.needsUpdate = true; if (im.instanceColor && S.kind !== 'petal') im.instanceColor.needsUpdate = true;
          if (mat.transparent) mat.opacity = k; if (lines) lines.material.opacity = 0.45 * k * sm((bt - (b - 2.2)) / 1.5) + 0.4 * fl;
        };
      }
    }
  }
  update(beat) {
    for (const o of this.list) {
      const on = beat > o.from && beat < o.to; if (o.g.visible !== on) o.g.visible = on; if (!on) continue;
      o.tick(beat, Math.min(sm((beat - o.from) / 0.8), sm((o.to - beat) / 0.8)), beat < o.b ? 0 : Math.exp(-(beat - o.b) * 0.8) * Math.min(1, (beat - o.b) / 0.12));
    }
  }
}
