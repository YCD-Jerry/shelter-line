// Snow that has settled on things, and trees in winter. For the ground itself write it into its paint (engine/ground.js).
//
//   snowed(material, k)      a copy of any lit material on which snow lies wherever it looks up, k 0..1
//   underSnow(object, k)     the same for everything an object is made of; what they share stays shared
//   winterTree({ seed, height, snow })      a bare tree that forks up into fine twigs, for thirty metres off and more (some 700 triangles)
//   bareKeyaki({ seed, height, bark })      a zelkova in winter to walk under: limbs fan out from a short stem like a vase and end in a haze of fine twigs (some 2,500
//                                           triangles). W.many(bareKeyaki(...), [[x, y, z, turn, scale], ...]); its shadow is as fine as it is
//   drift(points, { w, h, seed, worn })      snow that lies along the top of a rail or a wall: a low soft ridge, now higher, now lower, and here and there a hand has wiped it off (worn 0..1).
//                                           points: [[x, y, z], ...], y: the top it lies on; w: how wide that is. Gives back a geometry (16 triangles a metre), for a Kit or a mesh of its own
//   snowfall(W, { n, op, size, wind, fall, dim })      it snows round the camera, wherever that looks; dim: how bright a flake is where no lamp is near (by night less than 1)
//   airy(object, { y, x, z, lamp, low, reach, far, high })      a street by night while it snows, for the houses along it (copies of their materials): the lamps' light climbs up the
//                                           walls that look at it and dies out, and the farther and the higher something is, the more of the pale dark of the sky lies before it.
//                                           y: how high the street lies, x, z: the middle of its light, lamp: its colour, low: how strong, reach: how many metres up; far, high: how thick the air is, tone: how dark the walls themselves are (1)
import * as THREE from 'three';
import { once, rng, mesh, canvasTex } from 'models/core.js';
import { SKY } from '../engine/skies.js';
import { LAMPLIGHT } from '../engine/look.js';

const COPY = new Map();
export function snowed(m, k = 1) {
  if (!m.isMeshStandardMaterial || m.userData.snowed) return m; let c = COPY.get(m); if (c) return c; COPY.set(m, c = m.clone()); c.userData = { ...m.userData, snowed: true }; c.defines = { ...m.defines }; const was = m.onBeforeCompile, key = m.customProgramCacheKey, base = key === THREE.Material.prototype.customProgramCacheKey ? was.toString() : null, u = { value: k };
  c.onBeforeCompile = function (s, r) { was.call(m, s, r); s.uniforms.uSnowK = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 snw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        snw = instanceMatrix * snw;
      #endif
      vSnW = (modelMatrix * snw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSnW; uniform float uSnowK;
      float snH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float snN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(snH(i), snH(i + vec2(1, 0)), f.x), mix(snH(i + vec2(0, 1)), snH(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 n = normalize(inverseTransformDirection(normal, viewMatrix)); vec2 p = vSnW.xz + 500.0; float on = uSnowK * smoothstep(0.30, 0.62, n.y + 0.26 * (snN(p * 1.9) - 0.5) + 0.16 * (snN(p * 6.0) - 0.5)); vec3 k = mix(vec3(1.0), vec3(0.80, 0.84, 0.92) / max(diffuseColor.rgb, vec3(0.025)), on); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; reflectedLight.directSpecular *= 1.0 - 0.8 * on; }`); };
  c.customProgramCacheKey = () => 'snowed ' + (base ?? key.call(m)); return c;
}
export function underSnow(o, k = 1) { o.traverse((q) => { if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map((m) => snowed(m, k)) : snowed(q.material, k); }); return o; }

export function drift(points, { w = 0.4, h = 0.15, seed = 1, worn = 0.25, step = 0.5 } = {}) {
  const at = [0], P = [], N = [], I = [], wave = (d, k) => { const x = d * k, i = Math.floor(x), f = x - i, g = f * f * (3 - 2 * f), v = (j) => { const q = Math.sin((j + seed * 17.3) * 127.1) * 43758.5453; return q - Math.floor(q); }; return v(i) * (1 - g) + v(i + 1) * g; };
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2])); const L = at[at.length - 1], n = Math.max(2, Math.round(L / step)), ACROSS = [[-1, 0], [-0.72, 0.7], [0, 1], [0.72, 0.7], [1, 0]];
  const lies = (i) => { const d = L * i / n; return Math.min(1, Math.max(0, (wave(d, 0.21) - worn) * 7)) * Math.min(1, d / 0.6, (L - d) / 0.6); };
  // (where it is worn away there is nothing to draw)
  for (let i = 0, was = -2; i <= n; i++) { const here = lies(i); if (!here && !(i && lies(i - 1)) && !(i < n && lies(i + 1))) continue; const d = L * i / n; let j = 1; while (j < at.length - 1 && at[j] < d) j++; const a = points[j - 1], b = points[j], l = at[j] - at[j - 1], t = (d - at[j - 1]) / l, nx = (b[2] - a[2]) / l, nz = (a[0] - b[0]) / l;
    const H = h * here * (0.65 + 0.6 * wave(d, 0.9)), X = w / 2 * (here ? 0.80 + 0.24 * wave(d, 1.7) : 0.2);
    for (const [x, y] of ACROSS) { P.push(a[0] + (b[0] - a[0]) * t + nx * x * X, a[1] + (b[1] - a[1]) * t + y * H - 0.01, a[2] + (b[2] - a[2]) * t + nz * x * X); const c = Math.abs(x) === 1 ? 0.9 : Math.abs(x) * 0.7, q = Math.hypot(c, 1); N.push(nx * Math.sign(x) * c / q, 1 / q, nz * Math.sign(x) * c / q); }
    if (was === i - 1) for (let k = 0; k < 4; k++) { const e = P.length / 3 - 10 + k; I.push(e, e + 5, e + 1, e + 1, e + 5, e + 6); } was = i; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// (glass is left out of it: what a pane shows has light of its own)
const AIRY = new Map(), TERMS = [['cOverK', '1.0 - cOverK'], ['fPane', '1.0 - fPane'], ['lmWin', '1.0 - lmWin']];
export function airy(o, { y = 0, x = 0, z = 0, lamp = 0xffb872, low = 0.4, reach = 26, far = 0.0011, high = 0.0030, tone = 1 } = {}) {
  const u = { aiO: { value: new THREE.Vector3(x, y, z) }, aiL: { value: new THREE.Color(lamp).multiplyScalar(low) }, aiK: { value: new THREE.Vector3(reach, far, high) }, aiHor: SKY.hor, aiMid: SKY.mid, aiZen: SKY.zen }, id = [x, y, z, lamp, low, reach, far, high, tone].map((v) => (+v).toFixed(4)).join();
  const copy = (m) => { if (!m.isMeshStandardMaterial) return m; const at = m.uuid + id; if (AIRY.has(at)) return AIRY.get(at); const c = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey, base = key === THREE.Material.prototype.customProgramCacheKey ? was.toString() : null; AIRY.set(at, c); c.userData = m.userData; c.defines = { ...m.defines }; c.color.multiplyScalar(tone);
    c.onBeforeCompile = function (s, r) { was.call(m, s, r); Object.assign(s.uniforms, u); const wall = TERMS.find(([w]) => s.fragmentShader.includes(w))?.[1] ?? '1.0';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAiW;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 aiw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          aiw = instanceMatrix * aiw;
        #endif
        vAiW = (modelMatrix * aiw).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAiW; uniform vec3 aiO, aiL, aiK, aiHor, aiMid, aiZen;').replace('#include <opaque_fragment>', `{ vec3 v = vAiW - cameraPosition, n = normalize(cross(dFdx(vAiW), dFdy(vAiW)) + 1e-12); float d = length(v), h = max(vAiW.y - aiO.y, 0.0), up = max(v.y / d, 0.0), wall = ${wall}, to = dot(n.xz, normalize(aiO.xz - vAiW.xz + 1e-3));
        outgoingLight *= mix(1.0, 0.72 + 0.34 * to, wall); outgoingLight += diffuseColor.rgb * aiL * exp(-h / aiK.x) * wall * max(0.62 + 0.62 * to - 0.35 * n.y, 0.12);
        vec3 sky = mix(mix(aiHor, aiMid, smoothstep(0.0, 0.26, up)), aiZen, smoothstep(0.16, 0.8, up)) + aiL * 0.10 * exp(-h / (aiK.x * 1.6)); outgoingLight = mix(outgoingLight, sky, 1.0 - exp(-max(d - 60.0, 0.0) * aiK.y - max(h - 50.0, 0.0) * aiK.z)); }
        #include <opaque_fragment>`); };
    c.customProgramCacheKey = () => 'airy ' + (base ?? key.call(m)); return c; };
  o.traverse((q) => { if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map(copy) : copy(q.material); }); return o;
}

// ---------------------------------------------------------------- a tree without its leaves
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const winterGeo = (seed) => once('winter tree ' + seed, () => {
  const r = rng(seed * 131 + 7), P = [], N = [], I = [], up = V(0, 1, 0);
  // a limb from a to b, a little bent, with `n` sides (2: a flat twig)
  const limb = (a, b, r0, r1, n, seg) => { const d = b.clone().sub(a).normalize(), x = d.clone().cross(abs(d.y) > 0.92 ? V(1, 0, 0) : up).normalize(), y = d.clone().cross(x), sag = x.clone().multiplyScalar((r() - 0.5) * 0.12 * a.distanceTo(b)), k0 = P.length / 3; for (let i = 0; i <= seg; i++) { const t = i / seg, c = a.clone().lerp(b, t).addScaledVector(sag, 4 * t * (1 - t)), q = r0 + (r1 - r0) * t; for (let j = 0; j < n; j++) { const w = j / n * 6.2832, o = x.clone().multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)); P.push(c.x + o.x * q, c.y + o.y * q, c.z + o.z * q); n > 2 ? N.push(o.x, o.y, o.z) : N.push(0, 1, 0); } if (i) for (let j = 0; j < (n > 2 ? n : 1); j++) { const e = (j + 1) % n, k = k0 + (i - 1) * n; I.push(k + j, k + e, k + n + j, k + e, k + n + e, k + n + j); } } };
  // each fork: the way it came, turned outward, its children spread round it
  const grow = (a, d, len, rad, level) => { const b = a.clone().addScaledVector(d, len), n = [6, 4, 3, 3, 2][level], end = rad * [0.72, 0.66, 0.60, 0.5, 0.2][level]; limb(a, b, rad, end, n, level < 2 ? 2 : 1); if (level === 4) return; const kids = [4, 3, 4, 4][level], turn = r() * 6.28, x = d.clone().cross(abs(d.y) > 0.92 ? V(1, 0, 0) : up).normalize(), y = d.clone().cross(x);
    for (let i = 0; i < kids; i++) { const w = turn + i * 6.2832 / kids + (r() - 0.5) * 0.7, out = [0.52, 0.50, 0.62, 0.72][level] * (0.75 + 0.5 * r()), q = d.clone().multiplyScalar(Math.cos(out)).addScaledVector(x, Math.sin(out) * Math.cos(w)).addScaledVector(y, Math.sin(out) * Math.sin(w)); q.y += 0.16; grow(a.clone().lerp(b, i && level ? 0.55 + 0.45 * r() : 1), q.normalize(), len * [0.92, 0.70, 0.62, 0.62][level] * (0.8 + 0.4 * r()), end * 0.86, level + 1); } };
  const { abs } = Math; grow(V(0, -0.1, 0), V((r() - 0.5) * 0.10, 1, (r() - 0.5) * 0.10).normalize(), 2.5, 0.27, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingBox(); const h = g.boundingBox.max.y; g.scale(1 / h, 1 / h, 1 / h); g.computeBoundingSphere(); return g; });
export function winterTree({ seed = 1, height = 9, snow = 1, bark = 0x5a4c48 } = {}) { const m = once('winter bark' + bark, () => new THREE.MeshStandardMaterial({ color: bark, roughness: 0.95, side: THREE.DoubleSide })), o = mesh(winterGeo(seed), snow ? snowed(m, snow) : m); o.scale.setScalar(height); o.name = 'a tree in winter'; const g = new THREE.Group(); g.add(o); g.name = o.name; return g; }

// the last twigs, drawn: one that forks and forks again until it is a line of light
// a twig of a zelkova: at every bud it turns a little and lets another one go, left and right in turn, all in one plane, like a fan
const spray = () => once('spray of bare twigs', () => canvasTex(512, 512, (g, S) => { const r = rng(53); g.lineCap = g.lineJoin = 'round';
  const go = (x, y, a, l, w, depth) => { const n = Math.max(3, Math.round(l / [22, 16, 11, 9][depth])), s = l / n, bend = (r() - 0.5) * 0.06, home = depth ? a + (Math.PI / 2 - a) * 0.45 : Math.PI / 2; let side = r() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) { const t = i / n, b = a + side * 0.11, X = x + Math.cos(b) * s, Y = y - Math.sin(b) * s, W = Math.max(0.9, w * (1 - 0.78 * t)); g.lineWidth = W; g.strokeStyle = ['#433b37', '#4b423d', '#564c46', '#5e544d'][depth]; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a += bend + (home - a) * 0.10;
      if (depth < 3 && i && i < n - 1) { const k = depth ? 1 - 0.55 * t : Math.sin(Math.PI * (0.20 + 0.70 * t)), L = l * [0.60, 0.46, 0.40][depth] * k * (0.72 + 0.5 * r()); if (L > 10) go(x, y, a + side * (0.52 + 0.24 * r()), L, W * 0.62, depth + 1); } side = -side; } }; go(S / 2, S - 1, Math.PI / 2, S * 0.80, 6.5, 0); }));
// against the sun one sees their dark side, and close about it they catch its light. From afar they are a haze: a little denser than the picture is there. In their shade they are single again
const twigMat = () => once('bare twigs', () => { const m = new THREE.MeshStandardMaterial({ map: spray(), roughness: 1, transparent: true, alphaTest: 0.06, depthWrite: false, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'bare twigs';
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.a = min(1.0, diffuseColor.a * 1.35);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    { float to = dot(-geometryViewDir, directionalLights[0].direction); reflectedLight.directDiffuse *= 0.10 + 0.45 * (1.0 - to); reflectedLight.directSpecular *= 0.05 + 0.9 * pow(max(to, 0.0), 160.0); }
  #endif`); }; return m; });
// (no gloss and no rim on a limb: thin as they are, they would be hemmed with white dots against the sun)
const barkMat = (bark) => once('bare bark' + bark, () => { const m = new THREE.MeshStandardMaterial({ color: bark, roughness: 0.95, vertexColors: true }); m.customProgramCacheKey = () => 'bare bark'; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define uLkRimK 0.0').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.12;'); }; return m; });
const twigShade = () => once('shade of bare twigs', () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customProgramCacheKey = () => 'shade of bare twigs'; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'if (diffuseColor.a < 0.32) discard;'); }; return m; });
const keyakiGeo = (seed) => once('bare zelkova ' + seed, () => {
  const r = rng(seed * 37 + 3), P = [], N = [], C = [], I = [], p2 = [], n2 = [], u2 = [], i2 = [], X = V(0, 0, 0), Y = V(0, 0, 0), T = V(0, 0, 0), UP = V(0, 1, 0), S = V(1, 0, 0);
  const limb = (L, r0, r1, sides) => { const b = P.length / 3; L.forEach((q, i) => { T.copy(L[Math.min(L.length - 1, i + 1)]).sub(L[Math.max(0, i - 1)]).normalize(); X.crossVectors(T, Math.abs(T.y) > 0.9 ? S : UP).normalize(); Y.crossVectors(T, X); const R = r0 + (r1 - r0) * i / (L.length - 1); for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s, k = 0.86 + 0.14 * ny + 0.10 * (r() - 0.5); P.push(q.x + nx * R, q.y + ny * R, q.z + nz * R); N.push(nx, ny, nz); C.push(k, k, k); } if (i) for (let j = 0; j < sides; j++) { const c = b + i * sides + j, d = b + i * sides + (j + 1) % sides; I.push(c - sides, d - sides, c, c, d - sides, d); } }); };
  const twig = (q, d, l) => { const b = p2.length / 3; T.copy(d).normalize(); X.set(r() - 0.5, (r() - 0.5) * 0.4, r() - 0.5).cross(T).normalize(); for (const [f, h] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { p2.push(q.x + X.x * f * l + T.x * h * l, q.y + X.y * f * l + T.y * h * l, q.z + X.z * f * l + T.z * h * l); Y.set(q.x, 2.4, q.z).normalize(); n2.push(Y.x, Y.y, Y.z); u2.push(f + 0.5, h); } i2.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  // a way of n steps from p along d that bends up toward the light and trembles a little
  const way = (p, d, l, n, rise) => { const L = [p.clone()], q = p.clone(), e = d.clone(); for (let i = 0; i < n; i++) { e.y += rise / n; e.x += (r() - 0.5) * 0.16; e.z += (r() - 0.5) * 0.16; e.normalize(); q.addScaledVector(e, l / n); L.push(q.clone()); } return L; };
  const off = (d, tilt, turn) => { X.crossVectors(d, Math.abs(d.y) > 0.95 ? S : UP).normalize(); Y.crossVectors(d, X).normalize(); return d.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(X, Math.sin(tilt) * Math.cos(turn)).addScaledVector(Y, Math.sin(tilt) * Math.sin(turn)).normalize(); };
  const along = (L, t) => { const f = t * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)); return [L[i].clone().lerp(L[i + 1], f - i), L[i + 1].clone().sub(L[i]).normalize()]; };
  const grow = (p, d, l, R, level) => { const L = way(p, d, l, level === 1 ? 4 : level === 2 ? 3 : 2, level === 1 ? 0.22 : 0.16); limb(L, R, R * (level === 3 ? 0.35 : 0.55), level === 1 ? 7 : level === 2 ? 5 : 3); const [e, f] = along(L, 1);
    if (level === 3) { twig(e, f, 1.25 + r() * 0.5); for (const t of [0.35, 0.68]) { const [q, g] = along(L, t); twig(q, off(g, 0.55 + r() * 0.3, r() * 6.28), 1.0 + r() * 0.5); } return; } const n = level === 1 ? 4 : 3, a0 = r() * 6.28; for (let i = 0; i < n; i++) { const [q, g] = along(L, level === 1 ? 0.42 + 0.19 * i : 0.36 + 0.32 * i); grow(q, i === n - 1 ? off(g, 0.12, r() * 6.28) : off(g, 0.42 + r() * 0.26, a0 + i * 2.4), l * (i === n - 1 ? 0.62 : 0.60 - 0.05 * i + r() * 0.1), R * (0.52 - 0.05 * i), level + 1); } };
  { const T0 = way(V(0, 0, 0), V((r() - 0.5) * 0.08, 1, (r() - 0.5) * 0.08).normalize(), 2.1, 4, 0); limb([V(0, -0.1, 0), V(0, 0.18, 0)], 0.40, 0.27, 9); limb(T0, 0.27, 0.22, 9); const [e] = along(T0, 1), n = 5 + Math.floor(r() * 2), a0 = r() * 6.28; for (let i = 0; i < n; i++) { const [q] = along(T0, 0.72 + 0.28 * ((i * 3) % n) / n), a = a0 + i / n * 6.283 + (r() - 0.5) * 0.5, t = i === 0 ? 0.12 : 0.40 + r() * 0.26; grow(i === 0 ? e : q, V(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)), 3.3 + r() * 0.7, 0.135 - 0.006 * i, 1); } }
  const G = (p, n, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(i); return g; }, wood = G(P, N, I), twigs = G(p2, n2, i2); wood.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); twigs.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); return { wood, twigs };
});
export function bareKeyaki({ seed = 1, height = 15, bark = 0x9a8f86 } = {}) {
  const { wood, twigs } = keyakiGeo(seed), o = new THREE.Group(), w = mesh(wood, barkMat(bark)), t = mesh(twigs, twigMat()); t.renderOrder = 3; t.customDepthMaterial = twigShade(); o.add(w, t); o.scale.setScalar(height / 9.4); o.name = 'a zelkova in winter'; const g = new THREE.Group(); g.add(o); g.name = o.name; return g;
}

// ---------------------------------------------------------------- it snows
// (n flakes in a box of air before the lens; what leaves it on one side comes in again on the other, so that they stay where they are when the camera moves)
const flake = () => once('flake', () => canvasTex(64, 64, (g) => { const r = rng(5); for (let i = 0; i < 9; i++) { const x = 32 + (r() - 0.5) * 22, y = 32 + (r() - 0.5) * 22, R = 10 + r() * 9, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.5, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } }));
// (flakes near a lamp take its colour: W.lamp keeps a picture from above of what its lamps throw down, engine/lamps.js)
export function snowfall(W, { n = 1600, op = 0.95, size = 0.13, wind = [0.9, 0.35], fall = 2.6, dim = 1 } = {}) {
  const r = rng(23), P = new Float32Array(n * 3), A = new Float32Array(n * 4); for (let i = 0; i < n * 3; i++) P[i] = r() * 64; for (let i = 0; i < n * 4; i++) A[i] = r();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.BufferAttribute(A, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { t: { value: 0 }, op: { value: op }, size: { value: size }, px: { value: 900 }, map: { value: flake() }, wind: { value: new THREE.Vector3(wind[0], fall, wind[1]) }, dim: { value: dim }, uLkLampT: LAMPLIGHT.uLkLampT, uLkLampO: LAMPLIGHT.uLkLampO }, v = new THREE.Vector2(), i0 = W.places.indexOf(W.cur), from = W.cur.from, to = W.places[i0 + 1]?.from ?? 1e9;
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: u, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aR; uniform float t, size, px; uniform vec3 wind; varying float vA; varying vec3 vL; uniform sampler2D uLkLampT; uniform vec4 uLkLampO;
    void main() { vec3 box = vec3(64.0, 36.0, 64.0), f = -vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]), c = cameraPosition + normalize(f) * 27.0 + vec3(0.0, 1.5, 0.0), p = position; float k = 0.7 + 0.6 * aR.x; p += vec3(wind.x, -wind.y * k, wind.z) * t; p.xz += (0.35 + 0.4 * aR.y) * vec2(sin(t * (0.7 + aR.z) + aR.w * 6.3), cos(t * (0.6 + aR.w) + aR.z * 6.3));
      p = c + mod(p - c, box) - box * 0.5; vec3 e = abs(p - c) / box * 2.0; float d = distance(p, cameraPosition); vA = smoothstep(1.6, 5.0, d) * smoothstep(1.0, 0.86, max(e.x, max(e.y, e.z))) * (0.65 + 0.35 * aR.z); vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; float s = size * (0.55 + 0.9 * aR.y * aR.y) * px / max(-mvPosition.z, 0.1); vA *= min(1.0, s / 2.2); float far = px / 900.0; vA *= 1.0 - 0.5 * smoothstep(14.0 * far, 40.0 * far, s); gl_PointSize = clamp(s, 2.2, 44.0 * far);
      vL = vec3(0.0); if (uLkLampO.w > 0.0) { vec2 q = (p.xz - uLkLampO.xy) / uLkLampO.z + 0.5, e2 = smoothstep(0.0, 0.05, q) * smoothstep(0.0, 0.05, 1.0 - q); vL = min(texture2D(uLkLampT, q).rgb, vec3(1.6)) * e2.x * e2.y * smoothstep(13.0, 6.0, p.y) * smoothstep(-3.0, 0.5, p.y); }
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform float op, dim; uniform sampler2D map; varying float vA; varying vec3 vL; void main() {
    #include <clipping_planes_fragment>
    gl_FragColor = vec4(vec3(0.97, 0.985, 1.0) * dim + vL * 0.9, texture2D(map, gl_PointCoord).a * vA * op); }` })); o.frustumCulled = false; o.name = 'snow falling'; o.renderOrder = 6; W.add(o, 0, 0);
  W.before((R, cam) => { if (!o.visible) return; R.getDrawingBufferSize(v); u.px.value = v.y / (2 * Math.tan(cam.fov * Math.PI / 360)); }); W.each((b, dt, t) => { u.t.value = t + 20; o.visible = b > from - 1.5 && b < to + 1.5; }); return o;
}
