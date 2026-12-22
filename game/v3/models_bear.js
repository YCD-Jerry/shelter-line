// Her bear (Jerry 2026-12-22 03:37: the plush did not feel right, not like the film's). After the film (55 s in her room,
// 242 s in the Christmas box, 281 s in the pod): oat-coloured short plush that has been hugged a lot. The head is as
// tall as the body and wider at the cheeks than on top; the muzzle is big, pale and low, the small dull eyes sit right
// on its upper edge, the nose is a thin stitched wedge and the mouth a crooked へ; thick round ears; a loose washed-out
// grey-blue tee that flares over the hips; fat arms and legs with round ends.
// The nap is real: a few skins over the body, each a little further out, cut into tufts by a noise (aF: how far out,
// how long the nap). They cast no shadow. Sizes are the old bear's, so nothing around it has to move.
import * as THREE from 'three';

const KEEP = new Map(), once = (k, f) => { if (!KEEP.has(k)) KEEP.set(k, f()); return KEEP.get(k); };
const cl = (x) => Math.min(1, Math.max(0, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const OAT = [0.53, 0.385, 0.25], CREAM = [0.86, 0.76, 0.62];      // (linear light)

// ---------------------------------------------------------------- shapes
// a closed form: every direction of a ball sent somewhere by f(x, y, z)
function blob(nu, nv, f) {
  const P = [], D = [], I = [], put = (x, y, z) => { P.push(...f(x, y, z)); D.push(x, y, z); };
  put(0, 1, 0); for (let j = 1; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i / nu * Math.PI * 2, b = j / nv * Math.PI; put(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)); } put(0, -1, 0);
  const at = (j, i) => 1 + (j - 1) * nu + i % nu, end = 1 + (nv - 1) * nu;
  for (let i = 0; i < nu; i++) { I.push(0, at(1, i), at(1, i + 1)); I.push(end, at(nv - 1, i + 1), at(nv - 1, i)); for (let j = 1; j < nv - 1; j++) I.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1)); }
  return { P, D, I };
}
// a stuffed tube along an axis: fuller than an egg (p), R(t) thick at t = -1 .. 1
const sausage = (nu, nv, p, half, R, bend) => blob(nu, nv, (x, y, z) => { const q = Math.hypot(x, z) || 1e-6, k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), p)), 1 / p) / q, r = R(y) * (q < 1e-5 ? 0 : k); const b = bend(y); return [x * r + b[0], y * half, z * r + b[1]]; });
const egg = (c, r) => (p) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]; return (Math.hypot(x, y, z) - 1) * Math.min(...r); };
// parts sewn together: { s: blob, col(p, d), nap, near: [distance functions], m: matrix } -> the body, and its nap
function sew(parts, skins) {
  const mk = (from, to) => { const P = [], N = [], C = [], F = [], I = [];
    for (const q of parts) { const g = q.g || (q.g = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.s.P, 3)); g.setIndex(q.s.I); if (q.m) g.applyMatrix4(q.m); g.computeVertexNormals(); return g; })()), p = g.attributes.position.array, n = g.attributes.normal.array, V = p.length / 3;
      const shade = q.shade || (q.shade = Array.from({ length: V }, (_, i) => { const v = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], c = q.col(v, [q.s.D[i * 3], q.s.D[i * 3 + 1], q.s.D[i * 3 + 2]]); let k = 1; for (const f of q.near || []) k *= 0.56 + 0.44 * sm(-0.02, 0.2, f(v)); return c.map(x => x * k); }));
      for (let l = from; l <= to; l++) { const h = l / skins, b = P.length / 3; if (l && !q.nap) continue;
        for (let i = 0; i < V; i++) { const o = (q.napAt ? q.napAt(p[i * 3 + 1]) : 1) * q.nap * h; P.push(p[i * 3] + n[i * 3] * o, p[i * 3 + 1] + n[i * 3 + 1] * o - o * h * 0.35, p[i * 3 + 2] + n[i * 3 + 2] * o); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); C.push(...shade[i]); F.push(h, h ? o / h : 0); }
        for (const i of q.s.I) I.push(b + i); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I); return g; };
  return { body: mk(0, 0), nap: mk(1, skins) };
}
const furMat = () => once('fur', () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aF; varying vec4 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  { float o = aF.x * aF.y; vF = vec4(position - normal * o + vec3(0.0, o * aF.x * 0.35, 0.0), aF.x); }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vF;
      float bH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float bN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(bH(i), bH(i + vec3(1, 0, 0)), f.x), mix(bH(i + vec3(0, 1, 0)), bH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bH(i + vec3(0, 0, 1)), bH(i + vec3(1, 0, 1)), f.x), mix(bH(i + vec3(0, 1, 1)), bH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float bT = bN(vF.xyz * 34.0); if (vF.w > 0.01 && bT < 0.26 + 0.5 * vF.w) discard;       // the tufts thin out toward their tips
      float bV = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
      diffuseColor.rgb *= (0.92 + 0.11 * vF.w) * (0.95 + 0.1 * bN(vF.xyz * 5.0)) * (1.0 + 0.22 * bV * bV);      // dark at the roots, stroked this way and that, velvety where it turns away`); };
  m.customProgramCacheKey = () => 'bear'; return m;
});

// ---------------------------------------------------------------- the tee
// half its width at a height (the depth is 0.86 of it), and the folds: from under the arms, and hanging at the hem
const TW = [[0.60, 1.1], [0.8, 1.04], [1.1, 0.97], [1.45, 0.9], [1.72, 0.8], [1.9, 0.58], [2.0, 0.42]];
const teeW = (y) => { let i = 0; while (i < TW.length - 2 && y > TW[i + 1][0]) i++; const [a, b] = [TW[i], TW[i + 1]]; return a[1] + (b[1] - a[1]) * sm(0, 1, (y - a[0]) / (b[0] - a[0])) ; };
const FOLD = [[0.95, 1.5, 0.9, 0.09], [1.12, 1.3, 1.3, 0.1], [-0.9, 1.5, -1.0, 0.09], [-1.2, 1.25, -1.2, 0.1], [2.3, 1.4, -0.7, 0.12], [-2.4, 1.3, 0.8, 0.12], [3.1, 1.1, 0.3, 0.13]];
const teeAt = (a, y) => { const low = sm(1.25, 0.6, y); let r = teeW(y) + low * 0.035 * Math.sin(a * 7 + 0.8) + low * 0.02 * Math.sin(a * 11 + 2);
  for (const [a0, y0, k, w] of FOLD) { let d = a - a0 - k * (y0 - y) * 0.55; d = Math.atan2(Math.sin(d), Math.cos(d)); r -= 0.045 * Math.exp(-d * d / (w * w)) * sm(0.5, 0.1, Math.abs(y - y0 + 0.2)); }
  return [Math.sin(a) * r, y + low * 0.03 * Math.sin(a * 3 + 1), Math.cos(a) * r * 0.86]; };
function cloth(nu, rows, f, shade) {      // rows of a tube, f(angle, row) -> place; the last rows turn in, so the hem has a thickness
  const P = [], U = [], C = [], I = []; rows.forEach((v, j) => { for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, p = f(a, v), k = shade(v, p); P.push(...p); U.push(i / nu * 1.5, j / rows.length); C.push(k, k, k); } });
  const n = nu + 1; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nu; i++) { const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < rows.length; j++) { const a = j * n, b = a + nu, v = [0, 1, 2].map(k => N.array[a * 3 + k] + N.array[b * 3 + k]), l = Math.hypot(...v) || 1; N.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}
const teeGeo = () => once('tee', () => { const R = [2.0, 1.95, 1.88, 1.8, 1.7, 1.58, 1.45, 1.32, 1.19, 1.06, 0.94, 0.83, 0.74, 0.68, 0.665, 0.62, 0.6, -0.61, -0.72];
  return cloth(56, R, (a, y) => { const p = teeAt(a, Math.abs(y)); return y < 0 ? [p[0] * 0.93, p[1] + 0.03, p[2] * 0.93] : y === 0.665 ? [p[0] * 0.985, p[1], p[2] * 0.985] : p; }, (y) => y < 0 ? 0.6 : y === 0.665 ? 0.8 : y > 1.85 ? 0.8 : 1); });
const sleeveGeo = () => once('sleeve', () => { const R = [0.24, 0.2, 0.14, 0.06, -0.04, -0.16, -0.27, -0.33, -0.345, -0.4, -0.42, 0.42, 0.34], W = (y) => 0.04 + 0.33 * Math.sqrt(sm(0.26, -0.16, y)) + 0.055 * sm(-0.1, -0.42, y);
  return cloth(26, R, (a, y) => { const q = y > 0.3 ? -y : y, r = (W(q) + 0.018 * Math.sin(a * 5) * sm(0, -0.4, q)) * (y > 0.3 ? 0.9 : y === -0.345 ? 0.97 : 1); return [Math.sin(a) * r, q + (y > 0.3 ? 0.03 : 0), Math.cos(a) * r]; }, (y) => y > 0.3 ? 0.55 : y === -0.345 ? 0.8 : 1); });
const kumaTex = (canvasTex) => once('kuma', () => canvasTex(256, 176, (g, W, H) => {       // a white patch, くま stitched by hand in thin brown thread
  g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#efe9de'; g.strokeStyle = '#6d5049'; g.lineWidth = 6; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 52); g.fill(); g.stroke();
  g.lineWidth = 9; const s = (f) => { g.beginPath(); f(); g.stroke(); };
  s(() => { g.moveTo(92, 44); g.quadraticCurveTo(66, 70, 52, 88); g.quadraticCurveTo(70, 108, 94, 134); });
  s(() => { g.moveTo(134, 62); g.lineTo(204, 58); }); s(() => { g.moveTo(138, 86); g.lineTo(200, 83); });
  s(() => { g.moveTo(170, 38); g.bezierCurveTo(173, 70, 173, 96, 172, 118); g.bezierCurveTo(168, 142, 132, 142, 134, 124); g.bezierCurveTo(138, 108, 176, 112, 206, 136); });
}));

// ---------------------------------------------------------------- the bear
const HEAD = [1.14, 1.0, 0.95], MUZ = { c: [0, -0.36, 0.48], r: [0.76, 0.6, 0.72] };
const headAt = (x, y, z) => { const k = 1 - 0.13 * sm(-0.1, 1, y) + 0.03 * sm(0.1, -0.5, y); return [x * HEAD[0] * k, (y > 0 ? y * (1 - 0.05 * y * y) : y) * HEAD[1], z * HEAD[2] * (1 - 0.06 * sm(0.2, 1, y))]; };
const muzAt = (x, y, o = 0) => { const u = (x - MUZ.c[0]) / MUZ.r[0], v = (y - MUZ.c[1]) / MUZ.r[1]; return [x, y, MUZ.c[2] + MUZ.r[2] * Math.sqrt(Math.max(0, 1 - u * u - v * v)) + o]; };
const seam = (a, b, r) => { const p = Array.from({ length: 7 }, (_, i) => { const k = i / 6; return new THREE.Vector3(...muzAt(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.012 * Math.sin(k * Math.PI), 0.006)); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 8, r, 6); };
const SKINS = 4;
const headGeo = () => once('head', () => { const mz = egg(MUZ.c, MUZ.r), hd = egg([0, 0, 0], HEAD), ears = [-1, 1].map(s => egg([s * 0.88, 0.8, -0.06], [0.47, 0.47, 0.22]));
  return sew([
    { s: blob(36, 24, headAt), nap: 0.036, near: [mz, ...ears], col: () => OAT },
    { s: blob(30, 20, (x, y, z) => [MUZ.c[0] + x * MUZ.r[0], MUZ.c[1] + y * MUZ.r[1], MUZ.c[2] + z * MUZ.r[2]]), nap: 0.02, near: [(p) => hd(p) * 1.6 + 0.02], col: () => CREAM }], SKINS); });
const earGeo = () => once('ear', () => sew([{ s: blob(24, 16, (x, y, z) => { const q = Math.hypot(x, y); return [x * 0.55, y * 0.54, z * 0.29 - (z > 0 ? 0.17 * (1 - sm(0.15, 0.86, q)) : 0)]; }), nap: 0.036, near: [(p) => 0.44 + p[1] * 0.9], col: (p, d) => OAT.map(c => c * (d[2] > 0 ? 0.88 + 0.12 * sm(0.4, 0.9, Math.hypot(d[0], d[1])) : 1)) }], SKINS));
const armGeo = () => once('arm', () => sew([{ s: sausage(18, 14, 2.7, 0.62, (t) => 0.31 - 0.05 * t, (t) => [0, 0.07 * t * t]), m: new THREE.Matrix4().makeTranslation(0, -0.52, 0), nap: 0.036, napAt: (y) => sm(-0.36, -0.5, y), near: [(p) => -0.38 - p[1]], col: () => OAT }], SKINS));
const LEG = { x: 0.56, y: 0.46, z: 0.72, ry: 0.44 };
const trunkGeo = () => once('trunk', () => { const belly = egg([0, 1.0, 0], [0.86, 1.0, 0.74]), tee = (p) => (p[1] - 0.6) * -1, flo = (p) => p[1] * 0.8;
  const leg = (s) => { const c = new THREE.Vector3(s * LEG.x, LEG.y, LEG.z), a = new THREE.Vector3(Math.sin(s * LEG.ry), 0, Math.cos(LEG.ry)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a); return { s: sausage(22, 20, 3.0, 0.86, (t) => 0.39 + 0.085 * t, (t) => [0, -0.035 * sm(0.2, 1, t)]), m: new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1)), nap: 0.036, near: [belly, flo], col: (p, d) => OAT.map((v, i) => v + (CREAM[i] - v) * 0.3 * sm(0.93, 0.97, d[1])).map(v => v * (1 - 0.3 * Math.exp(-(((d[1] - 0.925) / 0.022) ** 2)))) }; };   // (the sole: a round piece, sewn in)
  return sew([{ s: blob(20, 14, (x, y, z) => [x * 0.9, 1.0 + y * 1.0, z * 0.76]), nap: 0, near: [(p) => tee(p) + 0.05, flo], col: () => OAT }, leg(-1), leg(1)], SKINS); });

// K: what world.js lends: { canvasTex, cottonTex, tween }; o.nap false: without the nap (a bear seen small)
export function buildBear(K, o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const fur = furMat(), tee = once('teeM', () => new THREE.MeshStandardMaterial({ color: 0xb4b4a9, map: K.cottonTex(), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const thread = once('thread', () => new THREE.MeshStandardMaterial({ color: 0x4d3531, roughness: 0.75 })), bead = once('bead', () => new THREE.MeshStandardMaterial({ color: 0x3f3038, roughness: 0.42 })), glint = once('glint', () => new THREE.MeshBasicMaterial({ color: 0xb9a9b4 }));
  const add = (to, geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
  const plush = (to, s) => { add(to, s.body, fur); if (o.nap !== false) add(to, s.nap, fur, false); };
  plush(body, trunkGeo()); add(body, teeGeo(), tee);
  add(body, once('patch', () => { const p = new THREE.PlaneGeometry(0.74, 0.5, 14, 8), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i) + 1.34, r = teeW(y); a.setXYZ(i, x, y, r * 0.86 * Math.sqrt(Math.max(0, 1 - x * x / (r * r))) + 0.018); } p.computeVertexNormals(); return p; }),
    once('patchM', () => new THREE.MeshStandardMaterial({ map: kumaTex(K.canvasTex), transparent: true, alphaTest: 0.4, roughness: 0.95 })), false);
  const arms = [], ears = [], AZ = 0.3;
  for (const s of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(s * 0.78, 1.66, 0.05); arm.rotation.set(-0.3, 0, s * AZ); body.add(arm); arms.push(arm); plush(arm, armGeo()); add(arm, sleeveGeo(), tee); }
  // the head turns (world.js: it follows the line); the face inside it is tipped back a little, to be seen from above
  const head = new THREE.Group(); head.position.set(0, 2.88, 0.05); body.add(head); const face = new THREE.Group(); face.rotation.x = -0.1; head.add(face);
  plush(face, headGeo());
  add(face, once('mouth', () => { const g = new THREE.BufferGeometry(), L = [seam([-0.045, -0.36], [-0.21, -0.63], 0.027), seam([-0.055, -0.35], [0.27, -0.63], 0.027)], P = [], N = [], I = []; for (const q of L) { const b = P.length / 3; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (const i of q.index.array) I.push(b + i); }
    const n = 12, b = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { const u = i / n * 2 - 1, v = j / 2 - 1, h = 0.045 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.2), 0.7) * (1 - 0.25 * u); P.push(...muzAt(u * 0.2, -0.045 + v * h + 0.015 * u, 0.012 + 0.03 * (1 - v * v) * (1 - u * u))); N.push(0, 0.25, 0.97); }        // the nose: satin stitches, a thin wedge
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = b + i * 5 + j; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }), thread, false);
  const ball = once('ball', () => new THREE.SphereGeometry(1, 16, 12));
  for (const s of [-1, 1]) {
    const eye = add(face, ball, bead, false); eye.position.set(s * 0.43, 0.3, 0.85); eye.scale.set(0.098, 0.105, 0.07); eye.rotation.y = s * 0.4;
    const gl = add(face, ball, glint, false); gl.position.set(s * 0.43 - 0.03, 0.34, 0.905); gl.scale.setScalar(0.02);
    const ear = new THREE.Group(); ear.position.set(s * 0.9, 0.8, -0.08); ear.rotation.set(0, s * 0.22, -s * 0.5); face.add(ear); ears.push(ear); plush(ear, earGeo());
  }
  g.scale.setScalar(1.35);
  return { g, w: 3.8, d: 3.6, h: 5.2, kind: 'bear', head, react() {
    K.tween(0.45, k => { body.position.y = Math.sin(Math.PI * k) * 0.45; body.rotation.z = Math.sin(Math.PI * 2 * k) * 0.07;
      for (const e of ears) e.rotation.x = -Math.sin(Math.PI * k) * 0.35;                                       // ears flop
      arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (AZ + Math.sin(Math.PI * k) * 0.45); }); });       // arms fly up a little
  } };
}
