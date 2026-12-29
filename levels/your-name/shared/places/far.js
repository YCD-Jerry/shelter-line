// Trees for the hills, by the hundred: a crown of a few lumps with light on their tops, two or three hundred triangles each.
// Never nearer than about thirty metres; tiny: a third of that, for those beyond a hundred.
import * as THREE from 'three';
import { Strips, mesh, mat, clamp, setWind, held } from 'models/core.js';
import { rng, TAU, smooth } from './land.js';
import { skyUniforms, BACK } from '../engine/skies.js';
import { AIR, country } from './grove.js';

const lump = (R, seed, fine = 1, flat = 0.85) => { const G = new THREE.IcosahedronGeometry(1, fine), p = G.attributes.position, r = rng(seed), a = r() * 9, b = r() * 9; G.setAttribute('normal', p.clone()); for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = R * (1 + 0.15 * Math.sin(x * 6 + a) * Math.sin(y * 6 + b) + 0.1 * Math.sin(z * 9 + x * 7 + a)); p.setXYZ(j, x * k, y * k * flat, z * k); } return G; };
const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
export function farTree(seed = 1, { hue = 0.27, sat = 0.42, light = 0.36, tiny = false } = {}) {
  const r = rng(seed * 77), S = new Strips(), c = new THREE.Color(); S.add(new THREE.CylinderGeometry(0.16, 0.34, 3.6, 5, 1, true), 0x7a5f50, M4(0, 1.8, 0));
  for (let i = 0; i < (tiny ? 3 : 6); i++) { const a = i * 2.4 + r(), q = i ? 1.5 + r() * 0.6 : 0, R = (i ? 1.4 + r() * 0.6 : 2.2) * (tiny ? 1.18 : 1), y = 4.6 + (i ? (i % 3) * 0.75 - 0.3 : 1.2); S.add(lump(R, seed * 9 + i, i || tiny ? 1 : 2), c.setHSL(hue + (r() - 0.5) * 0.05, sat, light + r() * 0.06).getHex(), M4(Math.cos(a) * q, y, Math.sin(a) * q), (x, Y, z) => 0.62 + 0.5 * clamp(Y / R + 0.45) + 0.2 * Math.sin(x * 9 + i) * Math.sin(z * 8 + Y * 7)); }
  const o = mesh(S.geo(), mat(0xffffff, { vc: 1, r: 0.95 }), 0, 0, 0, false), g = new THREE.Group(); g.add(o); g.name = 'far wood'; return g;
}
export function farFir(seed = 1, { hue = 0.38, sat = 0.34, light = 0.27, tiny = false } = {}) {
  const r = rng(seed * 55), S = new Strips(), c = new THREE.Color(), H = 8.4; S.add(new THREE.CylinderGeometry(0.12, 0.26, 2, 5, 1, true), 0x6a5348, M4(0, 1, 0)); const n = tiny ? 4 : 6;
  for (let i = 0; i < n; i++) { const t = i / n, R = 1.95 * (1 - t) + 0.32, h = (2.3 - t * 0.7) * (tiny ? 1.4 : 1), G = new THREE.ConeGeometry(R, h, tiny ? 8 : 10, tiny ? 1 : 2, true), p = G.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j); if (y < 0) { const a = Math.atan2(p.getZ(j), p.getX(j)), k = 1 + 0.16 * Math.sin(a * 5 + i * 2 + seed) ; p.setX(j, p.getX(j) * k); p.setZ(j, p.getZ(j) * k); p.setY(j, y - 0.12 * Math.sin(a * 5 + i)); } } G.computeVertexNormals(); S.add(G, c.setHSL(hue + (r() - 0.5) * 0.03, sat, light + t * 0.06).getHex(), M4(0, 1.9 + t * (H - 2.6), 0), (x, y, z) => 0.55 + 0.5 * clamp(Math.hypot(x, z) / R) + 0.1 * Math.sin(x * 9 + z * 7)); }
  const o = mesh(S.geo(), mat(0xffffff, { vc: 1, r: 0.95 }), 0, 0, 0, false), g = new THREE.Group(); g.add(o); g.name = 'far wood'; return g;
}

// Mountains at the end of the world: three ranges one behind the other, each paler; only their upper edges come out of the haze
// They come up out of the haze over the last beat before `from` (the front of a new place does not reach so far in time), and go back into it after `to`
export function ranges(W, x, z, y, from, list = [[305, 30, 0.62, 2], [345, 46, 0.44, 5], [385, 66, 0.28, 9]], to = 1e9, pale = 0) {        // (pale: how much they are the colour of the sky over the horizon, not of the shade)
  const k = held({ value: 0 }), all = []; W.each((b) => { k.value = smooth((b - from + 1) / 1.1) * (1 - smooth(b - to)); for (const o of all) o.visible = k.value > 0.004; });
  // (a ridge is worn, not drawn with a compass: crests of every size on each other's backs, long shoulders, few peaks, and no two alike)
  const h1 = (i, m, q) => { i = ((i % m) + m) % m; const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); }, line = (a, m, q) => { const x = a / TAU * m, i = Math.floor(x), f = x - i, e = f * f * (3 - 2 * f); return h1(i, m, q) * (1 - e) + h1(i + 1, m, q) * e; }, crease = (a, m, q) => { const v = 1 - Math.abs(2 * line(a, m, q) - 1); return v * v * (3 - 2 * v); };
  for (const [R, hh, tint, sd] of list) { const n = 960, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = a + 0.05 * line(a, 13, sd + 3), big = line(w, 11, sd) * 0.62 + line(w, 23, sd + 5) * 0.38, y = hh * (0.14 + 0.52 * big * big * 1.5 + (0.30 * crease(w, 31, sd + 7) + 0.13 * crease(w, 71, sd + 9)) * (0.35 + big) + 0.055 * crease(w, 163, sd + 11) + 0.03 * line(a, 401, sd + 13)); P.push(Math.cos(a) * R, -34, Math.sin(a) * R, Math.cos(a) * R, y, Math.sin(a) * R); U.push(a * R, y, a * R, y); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, clipping: true, transparent: true, uniforms: { ...skyUniforms(), k, tint: { value: tint }, pale: { value: pale } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying float vY; varying vec2 vS; void main() { vY = position.y; vS = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: 'varying float vY; varying vec2 vS; uniform float tint, k, pale; uniform vec3 skHor, skZen, skSh, skMid;\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y); }\n#include <clipping_planes_pars_fragment>\nvoid main() {\n#include <clipping_planes_fragment>\n vec3 c = mix(skHor, mix(mix(skSh, skZen, 0.6) * 0.62, skMid * vec3(0.78, 0.66, 0.74), pale), tint * smoothstep(-16.0, 34.0, vY)); float down = max(vS.y - vY, 0.0), lean = n2(vec2(vS.x * 0.012, 3.0)) - 0.5; vec2 q = vec2(vS.x + down * lean * 2.4, down); float side = n2(q * vec2(0.075, 0.030)) * 0.62 + n2(q * vec2(0.21, 0.085) + 7.0) * 0.38; c = mix(c, mix(c * vec3(0.86, 0.87, 0.92), c * 1.10 + skMid * 0.05, smoothstep(0.36, 0.64, side)), 0.75 * smoothstep(0.0, 1.6, down) * smoothstep(-14.0, 12.0, vY)); if (k < 0.004) discard; gl_FragColor = vec4(c, k); }' });
    const o = new THREE.Mesh(g, m); o.name = 'far ranges'; o.frustumCulled = false; o.renderOrder = -R / 1000; W.add(o, x, z, { y }); o.userData.clip = o.userData.clip?.slice(1); all.push(o); }
  return all;        // (they never come nearer: a place that is long moves them along)
}

// A belt of trees on level land, a few hundred metres off: round crowns in three rows, clumps of them and gaps between, each crown lit by the sun
// of the hour on its own side and dark at the foot. A strip of two triangles a step; all of it is drawn in the shader.
//   belt(W, x, z, y, from, to, { R: 330, tall: 12, cut: [dx, dz, metres], seed, haze: 0.35, wood: 0.5 })      cut: it stands only where the ring lies further that way than so many metres     wood: 0 lone clumps .. 1 one long wood
export function belt(W, x, z, y, from, to = 1e9, { R = 330, tall = 12, cut = [1, 0, -1e6], seed = 1, haze = 0.35, wood = 0.5, colour = 0x4c7a34 } = {}) {
  const P = [], U = [], I = [], n = 120, H = tall * 1.5; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a) * R, d = Math.sin(a) * R; P.push(c, -1, d, c, H, d); U.push(a * R, -1, a * R, H); if (i < n && Math.max(...[a, a + TAU / n].map(q => R * (Math.cos(q) * cut[0] + Math.sin(q) * cut[1]))) > cut[2] - 12) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const k = held({ value: 0 }), o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, clipping: true, transparent: true, depthWrite: false, uniforms: { ...country(W), k, haze: { value: haze }, wood: { value: wood }, seed: { value: seed }, tall: { value: tall }, cut: { value: new THREE.Vector4(...cut, R) }, tint: { value: new THREE.Color(colour) } }, vertexShader: `#include <clipping_planes_pars_vertex>
varying vec2 vS; varying vec3 vA; void main() { vS = uv; vA = normalize(vec3(position.x, 0.0, position.z)); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <clipping_planes_vertex>
}`, fragmentShader: `#include <common>
#include <clipping_planes_pars_fragment>
varying vec2 vS; varying vec3 vA; uniform float k, haze, wood, seed, tall; uniform vec3 tint; uniform vec4 cut;
${AIR}
void main() {
  #include <clipping_planes_fragment>
  vec3 A = normalize(vA), Rt = vec3(-A.z, 0.0, A.x), c = vec3(0.0); float a = 0.0, fw = max(fwidth(vS.y), 1e-3) * 1.2; vec2 leaf = vec2(hlN(vS * 0.9 + seed), hlN(vS * 0.9 + seed + 31.0)) - 0.5, fine = vec2(hlN(vS * 2.6), hlN(vS * 2.6 + 17.0)) - 0.5;
  for (int j = 0; j < 3; j++) { float jf = float(j), size = tall * (0.86 - 0.20 * jf), step_ = size * 0.52, cell = floor(vS.x / step_);
    for (int i = -1; i <= 1; i++) { float id = cell + float(i); vec2 q = vec2(id, seed * 7.0 + jf * 19.0); float h1 = hlH(q), h2_ = hlH(q + 41.0), h3 = hlH(q + 83.0), cx = (id + 0.5 + 0.7 * (h1 - 0.5)) * step_, there = smoothstep(0.50, 0.62, hlN(vec2(cx * 0.011 + seed * 3.0, jf * 0.35)) + 0.42 * (wood - 0.5) + 0.10 * (h2_ - 0.5)) * step(cut.z, cut.w * (cos(cx / cut.w) * cut.x + sin(cx / cut.w) * cut.y));
      if (there < 0.3) continue; float rr = size * (0.36 + 0.20 * h2_) * (0.55 + 0.45 * there), cy = tall * (0.62 - 0.20 * jf) * (0.70 + 0.55 * h3) * (0.55 + 0.45 * there); vec2 d = (vS - vec2(cx, cy)) / rr + leaf * 0.34 + fine * 0.16; float below = step(d.y, 0.0), r1 = below > 0.5 ? abs(d.x) + 0.10 * smoothstep(0.0, -1.2, d.y) : length(d), on = clamp((1.0 - r1) * rr / fw + 0.5, 0.0, 1.0); if (on < 0.01) continue;
      vec3 n_ = normalize(Rt * d.x + vec3(0.0, 1.0, 0.0) * (d.y + 0.25) - A * sqrt(max(1.0 - min(dot(d, d), 1.0), 0.02)) + (Rt * leaf.x + vec3(0.0, leaf.y, 0.0)) * 1.1); float nl = smoothstep(-0.05, 0.75, dot(n_, hlSun)), dark = mix(0.34, 1.0, smoothstep(-1.5, 0.35, d.y)) * (0.80 + 0.5 * (leaf.y + 0.5) * 0.8);
      vec3 b = tint * mix(vec3(0.72, 0.86, 0.92), vec3(1.34, 1.16, 0.74), h1) * (0.8 + 0.4 * h3), t = (b * (mix(hlLow, hlSky, 0.5 + 0.5 * n_.y) + uLkLift * 0.4) * uLkShade * 1.2 + (b * vec3(1.5, 1.3, 0.8)) * hlSunC * nl * 0.95) * dark; c = mix(c, t, on); a = max(a, on); } }
  if (a * k < 0.004) discard; vec3 air = mix(hlMid, hlHor, 0.35); c = mix(c, air, haze + 0.10 * smoothstep(tall * 0.5, 0.0, vS.y)); float gr = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, vec3(gr) * vec3(0.46, 0.92, 1.50), 0.75 * uLkMoon); gl_FragColor = vec4(c, a * k * smoothstep(-0.9, -0.2, vS.y));
}` })); o.name = 'a belt of trees'; o.frustumCulled = o.castShadow = o.receiveShadow = false; o.renderOrder = BACK + 3 - R / 1e4;      // (after the sky and the mountains, which lie behind everything)
  W.add(o, x, z, { y }); if (o.userData.clip) o.userData.clip = o.userData.clip.slice(1);
  W.each((b) => { k.value = smooth((b - from + 1) / 1.1) * (1 - smooth(b - to)); o.visible = k.value > 0.004; }); return o;
}
