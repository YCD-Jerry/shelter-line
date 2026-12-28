// A drawn face on a head that turns. It belongs to nobody: xiaoman.js (a person of our own) shows how a design is handed in.
//
// A drawing of a face from the front, from three quarters and from the side are three drawings that do not fit one solid shape.
// So the head has three shapes and changes from one to the other with the place it is SEEN from (not with how it turns), and what
// is drawn on it (eyes, brows, mouth) changes with it. Three things, each can be switched off to see what it does:
//   turn   the shape and the drawing follow the angle: front, three quarters (another one for the far side), side
//   flat   the head is drawn as through a long lens, however near the camera is; the neck goes over from one to the other
//   light  the shadow on the face is laid down by hand: how far the light may come round before each place goes dark
//
//   const h = face(DESIGN); bust.add(h.group); each frame, before drawing: h.see(camera, sun)      sun: a direction in the world
//   DESIGN: see xiaoman.js. All its measures are in heads: the chin is y = 0, the crown y = 1, the ears lie at z = 0, she looks along +z
import * as THREE from 'three';
import { SKIN, EDGE, drawn } from './ink.js';

const { PI, abs, max, min, sign, pow, sin, cos, atan2, exp, floor, hypot } = Math, RAD = PI / 180;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), pw = (t, e) => sign(t) * pow(abs(t), e);
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// rows of numbers read at any height, smooth in between
export const table = (T) => (y) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] <= y) i++; const a = T[i], b = T[i + 1], f = max(0, min(1, (y - a[0]) / (b[0] - a[0]))), p = T[i - 1] || a, q = T[i + 2] || b; return a.slice(1).map((_, k) => cr(p[k + 1], a[k + 1], b[k + 1], q[k + 1], f)); };
const bump = (x, m, w) => exp(-(((x - m) / w) ** 2));

// ---------------------------------------------------------------- the three shapes
// at(az, y, key): the place on the head at this turn round it (0 the front, + her left) and this height
export function skin(D) {
  const S = table(D.skull), N = { front: table(D.nose.front), quarter: table(D.nose.quarter), side: table(D.nose.side) }, far = table(D.far);
  return (az, y, key = 'front') => {
    const [W, F, B, e] = S(y), s = cos(az), c = sin(az), m = (F + B) / 2, e2 = key === 'side' ? e - 0.42 * (1 - smooth(0.18, 0.36, y)) : e;
    let x = W * pw(c, 2 / e2), z = m + (s > 0 ? F - m : m - B) * pw(s, 2 / e2);
    if (s > 0) { const [d, w] = N[key](y); z += d * exp(-((x / w) ** 2)); }
    if (key === 'quarter' && s > -0.2) { const k = bump(az, -56 * RAD, 26 * RAD) * far(y)[0]; x += c * k; z += s * k; }        // (seen from her left: the far cheek is the edge of the drawing)
    if (key === 'side' && az > 0) { const k = bump(az, 44 * RAD, 20 * RAD) * bump(y, D.eye.y, 0.12) * D.socket; x += c * k * 0.4; z -= k; }
    return [x, y, z];
  };
}

// ---------------------------------------------------------------- what is drawn on it
// the numbers of one drawing, all of one kind, so that any two of them can be mixed
const mixed = (L) => { const [[a]] = L; if (typeof a === 'number') return L.reduce((t, [v, k]) => t + v * k, 0); if (Array.isArray(a)) return a.map((_, i) => mixed(L.map(([v, k]) => [v[i], k]))); return Object.fromEntries(Object.keys(a).map(n => [n, mixed(L.map(([v, k]) => [v[n], k]))])); };

const HEAD = `attribute vec3 aQl, aQr, aSl, aSr; uniform vec4 uKey; varying vec3 vP;`;
const BEGIN = ` vP = position; transformed += aQl * uKey.x + aQr * uKey.y + aSl * uKey.z + aSr * uKey.w;`;
// drawn as from far away: every point is moved on the screen to where a long lens would put it; how near it is to the camera stays
const LENS = `#include <project_vertex>
  { float lk_ = uLens.z * smoothstep(uLens.x, uLens.y, transformed.y), lc_ = -(modelViewMatrix * vec4(0.0, uLens.w, 0.0, 1.0)).z; if (lc_ > 0.0) { mvPosition.xy *= -mvPosition.z / mix(-mvPosition.z, lc_, lk_); gl_Position = projectionMatrix * mvPosition; } }`;
const lens = (m, u) => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s) => { f(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uLens;').replace('#include <project_vertex>', LENS); }; m.customProgramCacheKey = () => k + ' lens'; return m; };

const DECL = `varying vec3 vP; uniform vec3 uSun; uniform vec4 uOn; uniform float uUp[14], uLo[14], uTh[14]; uniform vec4 uEye[2], uIris[2], uBrow[2], uBrow2[2], uMouth, uMouth2, uNose; uniform vec3 cLit, cOwn, cLash, cBrow, cMouth, cBlush, cIris[4], cSpot; uniform vec4 uSpots[14]; uniform sampler2D uFringe;
  float at7(float a, float b, float c, float d, float f) { return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f); }
  #define READ(A) { float g = clamp((t + 1.2) / 0.4, 0.0, 5.999); int i = int(g); float f = g - float(i); return at7(A[o + max(i - 1, 0)], A[o + i], A[o + i + 1], A[o + min(i + 2, 6)], f); }
  float up_(int o, float t) READ(uUp)
  float lo_(int o, float t) READ(uLo)
  float th_(int o, float t) READ(uTh)
  float bell_(float x, float m, float w) { x = (x - m) / w; return exp(-x * x); }
  float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }      // d below 0: inside; its edge is one pixel wide at any size
  float stroke_(vec2 p, vec4 a, vec2 w, float arch) { float t = clamp((p.x - a.x) / (a.z - a.x), 0.0, 1.0), y = mix(a.y, a.w, t) + arch * 4.0 * t * (1.0 - t); return max(abs(p.y - y) - mix(w.x, w.y, t), max(min(a.x, a.z) - p.x, p.x - max(a.x, a.z))); }
  // how far round to the side (in quarter turns) the light may come before this place goes dark; +x is the side it comes from
  float dark_(vec2 q) { float a = q.x, y = q.y, T = 1.0 + a * 0.98;
    T += 0.16 * bell_(y, 0.33, 0.095) * bell_(a, -0.36, 0.17);                                   // the patch of light on the far cheek
    T -= 0.15 * bell_(y, 0.47, 0.075) * bell_(a, -0.24, 0.17);                                   // the hollow of the far eye
    float n = min((y - 0.232) * 7.0, min((0.400 - y) * 3.4 + a * 3.2, 0.012 - a) * 2.4); T -= 0.40 * smoothstep(0.0, 0.30, n);       // the nose throws a three-cornered shadow on the far side
    T += 0.16 * bell_(y, 0.330, 0.110) * bell_(a, 0.035, 0.050);                                 // and keeps the light on its bridge
    T -= 0.10 * smoothstep(0.20, 0.06, y) * smoothstep(0.10, -0.25, a);                          // under the mouth, toward the jaw
    return T; }`;
const COLOUR = `{ vec2 p = vP.xy; float ax = abs(p.x), sd = p.x > 0.0 ? 1.0 : -1.0; int e = p.x > 0.0 ? 0 : 1, o = e * 7; vec3 c = lit_, k = own_; float front = step(0.0, vP.z);
  // a breath of red on the cheeks, freckles
  float bl = bell_(ax, 0.205, 0.075) * bell_(p.y, 0.300, 0.045) * front; c = mix(c, cBlush, bl * 0.42); k = mix(k, cBlush * 0.72, bl * 0.35);
  for (int i = 0; i < 14; i++) { float d = in_(length((p - uSpots[i].xy) * vec2(1.0, 1.15)) - uSpots[i].z) * uSpots[i].w * front; c = mix(c, cSpot, d); k = mix(k, cSpot * 0.8, d); }
  // brows
  vec4 b = uBrow[e]; float br = in_(stroke_(vec2(ax, p.y), b, uBrow2[e].xy, uBrow2[e].z)) * front; c = mix(c, cBrow, br); k = mix(k, cBrow * 0.8, br);
  // the eye: white between the two lids, iris behind them, the lash over all
  vec4 E = uEye[e]; vec2 q = (vec2(ax, p.y) - E.xy) / E.zw; float up = up_(o, q.x), lo = lo_(o, q.x), th = th_(o, q.x);
  float open = in_(max(max(q.y - up, lo - q.y), abs(q.x) - 1.2)) * front; vec3 wh = mix(vec3(0.965, 0.955, 0.950), vec3(0.62, 0.64, 0.74), smoothstep(0.62, 0.05, up - q.y) * 0.85);
  vec4 I = uIris[e]; vec2 r = (vec2(ax, p.y) - I.xy) / I.zw; float R = length(r), ir = in_((R - 1.0) * I.z);
  vec3 ic = mix(cIris[1], cIris[2], smoothstep(0.45, -0.75, r.y)); ic = mix(ic, cIris[0], smoothstep(-0.05, 0.75, r.y) * 0.9);
  ic = mix(ic, cIris[3], in_((length((r - vec2(0.0, -0.52)) / vec2(0.62, 0.34)) - 1.0) * I.z * 0.4) * 0.55);                 // light gathered at its foot
  ic = mix(ic, cIris[0], max(smoothstep(0.80, 0.92, R), in_((length(r / vec2(0.40, 0.44) - vec2(0.0, 0.05)) - 1.0) * I.z * 0.4)));       // the ring, the pupil
  ic = mix(ic, ic * 0.55, smoothstep(0.42, 0.10, up - q.y));                                                                  // the lid's shadow on it
  float gl = in_((length((r * vec2(sd, 1.0) - vec2(uSun.x > 0.0 ? 0.30 : -0.30, 0.44)) / vec2(0.27, 0.25)) - 1.0) * I.z * 0.27), gl2 = in_((length((r * vec2(sd, 1.0) - vec2(uSun.x > 0.0 ? -0.34 : 0.34, -0.42)) / vec2(0.13, 0.12)) - 1.0) * I.z * 0.13);
  vec3 ey = mix(wh, ic, ir); ey = mix(ey, vec3(1.0), max(gl, gl2 * 0.85) * ir); c = mix(c, ey, open); k = mix(k, mix(ey * vec3(0.80, 0.80, 0.90), vec3(1.0), max(gl, gl2 * 0.7) * ir * 0.8), open);
  float over = max(q.x - 1.2, 0.0) / 0.42, lb = up + over * uBrow2[e].w, lt = lb + th * (1.0 - over);       // beyond the outer corner it goes on and ends in a point
  float la = in_(max(max(lb - 0.03 - q.y, q.y - lt), max(-q.x - 1.2, q.x - 1.62))) * front;
  float ll = in_(abs(q.y - lo + 0.02) - 0.045 * smoothstep(-0.55, 0.75, q.x) * smoothstep(1.25, 0.95, q.x)) * step(abs(q.x), 1.2) * front;
  float cr_ = in_(abs(q.y - up - th - 0.20) - 0.030 * smoothstep(-0.95, -0.2, q.x) * smoothstep(1.25, 0.4, q.x)) * step(abs(q.x), 1.2) * front;
  vec3 lash = cLash; c = mix(c, mix(cOwn, cLash, 0.55), max(ll * 0.8, cr_ * 0.75)); k = mix(k, mix(cOwn, cLash, 0.65), max(ll * 0.8, cr_ * 0.75)); c = mix(c, lash, la); k = mix(k, lash * 0.8, la);
  // the mouth: a line that is heavier at its middle and corners, the shade under the lower lip
  float mx = (p.x - uMouth.x) / (uMouth.y - uMouth.x), my = uMouth.z + uMouth2.x * (2.0 * mx - 1.0) * (2.0 * mx - 1.0) - uMouth2.y * bell_(mx, 0.5, 0.16), mt = uMouth.w * (0.55 + 0.75 * bell_(mx, 0.5, 0.20) + 0.55 * bell_(mx, uMouth2.z, 0.10));
  float mo = in_(max(abs(p.y - my) - mt, max(-mx, mx - 1.0) * (uMouth.y - uMouth.x))) * front; c = mix(c, cMouth, mo); k = mix(k, cMouth * 0.8, mo);
  float lp = in_(max(abs(p.y - uMouth.z + 0.036) - 0.0045 * (1.0 - pow(abs(2.0 * mx - 1.0) / 0.46, 2.0)), (abs(mx - 0.5) - 0.23) * (uMouth.y - uMouth.x))) * front * uMouth2.w; c = mix(c, cOwn, lp * 0.85); k = mix(k, cOwn * 0.86, lp * 0.7);
  // under the nose
  vec2 n = (p - uNose.xy) / uNose.zw; float ns = in_(max(abs(n.x) + max(n.y, 0.0) * 1.2 - 1.0, max(-n.y - (1.0 - n.x * n.x) * 0.9, n.y - 0.55)) * uNose.w) * front; c = mix(c, mix(cOwn, cMouth, 0.35), ns * 0.9); k = mix(k, mix(cOwn, cMouth, 0.45) * 0.9, ns * 0.9);
  lit_ = c; own_ = k; }`;
const BIAS = `{ vec2 a_ = vec2(atan(vP.x, max(vP.z, -0.2) + 0.12) / 1.5708, vP.y); float th_ = atan(uSun.x, uSun.z) / 1.5708, s_ = th_ < 0.0 ? -1.0 : 1.0; a_.x *= s_;
   float T_ = dark_(a_) - abs(th_); T_ = min(T_, (vP.y - 0.022 + 0.05 * abs(vP.x)) * 9.0 + (vP.z - 0.16) * 1.2);       // below the jaw it is always dark
   vec2 h_ = vec2(atan(vP.x, vP.z) / 1.5708 + clamp(uSun.x, -0.6, 0.6) * 0.055, vP.y + 0.034 + 0.02 * uSun.y); float hs_ = texture2D(uFringe, vec2(h_.x * 0.5 + 0.5, h_.y)).r;      // what the fringe throws on the forehead
   T_ = min(T_, (0.5 - hs_) * 0.5 + (vP.z > 0.0 ? 0.0 : 1.0)); d_ = mix(d_, 0.16 + T_ * 0.9, uOn.z); w_ = fwidth(d_) * 0.8 + 0.004; }`;

const col = (c) => new THREE.Color(c);
export function face(D, { size = 0.215, from = [-0.42, -0.05] } = {}) {
  const at = skin(D), P = [], N = [], C = [], L = [], O = [], E = [], M = { aQl: [], aQr: [], aSl: [], aSr: [] }, I = [];
  // round the head: close together where the face is; up it: close together at the nose and the mouth
  const deg = [0, 1.6, 3.4, 5.4, 7.6, 10, 13, 16.5, 20.5, 25, 30, 35.5, 41, 47, 53, 59, 65, 71, 77, 84, 92, 102, 114, 128, 144, 162, 180], A = [...deg.slice(1).reverse().map(a => -a), ...deg].map(a => a * RAD), Y = D.heights, w = A.length, one = [D.colour.own, D.colour.lit].map(col), dark = col(D.colour.line);
  for (const y of Y) for (const a of A) {
    const p = at(a, y), q = (k, s) => { const v = at(a * s, y, k); return [v[0] * s - p[0], v[1] - p[1], v[2] - p[2]]; }, h = 1e-3, g = (da, dy) => { const u = at(a + da, min(0.9995, max(0.0005, y + dy)), 'side'); return new THREE.Vector3(...u); }, n = g(h, 0).sub(g(-h, 0)), m = g(0, h).sub(g(0, -h)); m.cross(n).normalize(); if (m.dot(new THREE.Vector3(p[0], (y - 0.5) * 0.8, p[2] + 0.06)) < 0) m.negate();
    P.push(...p); N.push(m.x, m.y, m.z); O.push(m.x, m.y, m.z); C.push(one[0].r, one[0].g, one[0].b); L.push(one[1].r, one[1].g, one[1].b); E.push(dark.r, dark.g, dark.b);
    M.aQl.push(...q('quarter', 1)); M.aQr.push(...q('quarter', -1)); M.aSl.push(...q('side', 1)); M.aSr.push(...q('side', -1));
  }
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aLit', L, 3], ['aOut', O, 3], ['aEdge', E, 3], ['aSway', P.map(() => 0).slice(0, P.length / 3 * 2), 2], ...Object.entries(M).map(([k, a]) => [k, a, 3])]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); g.userData.skin = I.length; g.computeBoundingSphere();
  const U = { uKey: { value: new THREE.Vector4() }, uLens: { value: new THREE.Vector4(from[0], from[1], 1, 0.45) }, uSun: { value: new THREE.Vector3(0.4, 0.5, 0.8) }, uOn: { value: new THREE.Vector4(1, 1, 1, 1) }, uFringe: { value: D.fringe() }, uSpots: { value: Array.from({ length: 14 }, (_, i) => new THREE.Vector4(...(D.spots[i] || [0, -9, 0, 0]))) },
    ...Object.fromEntries(['uUp', 'uLo', 'uTh'].map(k => [k, { value: new Float32Array(14) }])), ...Object.fromEntries(['uEye', 'uIris', 'uBrow', 'uBrow2'].map(k => [k, { value: [new THREE.Vector4(), new THREE.Vector4()] }])), ...Object.fromEntries(['uMouth', 'uMouth2', 'uNose'].map(k => [k, { value: new THREE.Vector4() }])),
    cLit: { value: col(D.colour.lit) }, cOwn: { value: col(D.colour.own) }, cLash: { value: col(D.colour.lash) }, cBrow: { value: col(D.colour.brow) }, cMouth: { value: col(D.colour.mouth) }, cBlush: { value: col(D.colour.blush) }, cSpot: { value: col(D.colour.spot) }, cIris: { value: D.colour.iris.map(col) } };
  const X = { program: ' face', uniforms: U, head: HEAD, begin: BEGIN }, skinM = lens(SKIN(' face ' + D.id, { ...X, decl: DECL, bias: BIAS, colour: COLOUR, front: 1 }), U), edgeM = lens(EDGE(' face ' + D.id, { ...X, line: 0.0052 }), U);
  const o = drawn(g, D.id + ' face', skinM); o.children[1].material = edgeM; for (const k in M) o.children[1].geometry.setAttribute(k, g.attributes[k]); const group = new THREE.Group(); group.scale.setScalar(size); group.add(o);
  // hair, neck and collar go through the same lens. (geometry in heads as well)
  const mine = (geo, name, key = 'rest', x = {}) => { const m = drawn(geo, name, lens(SKIN(` ${key} ${D.id}`, { program: ' ' + key, ...x }), U)); m.children[1].material = lens(EDGE(` ${key} ${D.id}`, { program: ' ' + key, line: 0.0060 }), U); group.add(m); return m; };
  const eye = new THREE.Vector3(), inv = new THREE.Matrix4(), on = { turn: 1, flat: 1, light: 1 }, look = { shut: 0, x: 0, y: 0 };
  // from where it is seen, in turns round the head: + her left. Shapes: the front up to 12 degrees, three quarters at 42, the side from 80
  const see = (camera, sun) => {
    group.updateWorldMatrix(true, false); inv.copy(group.matrixWorld).invert(); eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inv); const yaw = atan2(eye.x, eye.z) / RAD, s = yaw < 0 ? 1 : 0, a = abs(yaw), q = smooth(10, 42, a) * (1 - smooth(46, 82, a)), S = smooth(46, 82, a), t = on.turn;
    U.uKey.value.set(s ? 0 : q * t, s ? q * t : 0, s ? 0 : S * t, s ? S * t : 0); U.uLens.value.z = on.flat; U.uOn.value.z = on.light; U.uSun.value.copy(sun).transformDirection(inv);
    const f = 1 - (q + S) * t, w = (near) => { const A = D.draw; return mixed([[A.front, f], [near ? A.near : A.far, q * t], [near ? A.side : A.far, S * t]]); };
    for (const e of [0, 1]) { const d = w(e === s), E = d.eye, b = d.brow; for (let i = 0; i < 7; i++) { const lo = d.lo[i], up = d.up[i], c = look.shut, y = lo + (up - lo) * 0.22 - 0.12; U.uUp.value[e * 7 + i] = up + (y - up) * c; U.uLo.value[e * 7 + i] = lo + (y - lo) * c * 0.9; U.uTh.value[e * 7 + i] = d.th[i]; } U.uEye.value[e].set(...E); U.uIris.value[e].set(d.iris[0] + look.x * (e ? -1 : 1), d.iris[1] + look.y, d.iris[2], d.iris[3]); U.uBrow.value[e].set(...b); U.uBrow2.value[e].set(...d.brow2); }
    const m = mixed([[D.mouth.front, f], [D.mouth.quarter, q * t], [D.mouth.side, S * t]]), k = s ? -1 : 1; U.uMouth.value.set(...(s ? [-m.x1, -m.x0] : [m.x0, m.x1]), m.y, m.w); U.uMouth2.value.set(m.smile, m.dip, s ? 1 - m.corner : m.corner, m.lip); U.uNose.value.set(m.nose[0] * k, m.nose[1], m.nose[2], m.nose[3]);
    return { yaw, q, S };
  };
  return { group, see, on, look, mine, U, at, mesh: o };
}
