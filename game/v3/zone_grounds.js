// The grounds of the park (beats 290.5 to 306.6) and of the shrine (332.6 to 348.5), 2026-12-22. Both had been one
// even picture from edge to edge: a lawn with single flowers on it, and brown gravel whose square seams showed. The
// official levels never leave a floor bare. Now
//   - the park is a kept garden: a walk of pale sand wanders beside the way, the swings, the slide and the sandboxes
//     stand on sand, and flowers grow in beds, hundreds of one colour together, with bare earth under them;
//   - the shrine has a broad avenue of old flagstones (it follows the middle of the way, not each turn: the way itself
//     stays unseen, as Jerry's rule asks), moss along its edges and in its joints, and raked gravel beyond.
// Sand, earth and stone are drawn in the floor's own shader, from a small map painted once in world space, so nothing
// lies on the floor that could flicker, and it costs no draw call.
// world.js calls: groundsFloor(material, zone, midline) where the floor is made, parkGarden(ctx) and shrineGarden(ctx) in finaleSet.
import * as THREE from 'three';
import { spireGeos } from './zone_meadow.js';

const MASKS = {};
// a map of one zone's ground: red = sand walk / paving, green = flower beds / moss
class Mask {
  constructor(pts, pad) {
    const xs = pts.map(p => p.x), zs = pts.map(p => p.z), x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad; this.S = Math.max(Math.max(...xs) + pad - x0, Math.max(...zs) + pad - z0); this.x0 = x0; this.z0 = z0;
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 1024; this.g = this.c.getContext('2d'); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, 1024, 1024); this.g.globalCompositeOperation = 'lighter'; this.k = 1024 / this.S;
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.NoColorSpace; this.t.flipY = false; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter;
  }
  px(x, z) { return [(x - this.x0) * this.k, (z - this.z0) * this.k]; }
  // a soft-edged round patch; its edge (where the shader cuts) lies at radius R
  blob(x, z, R, col) { const [a, b] = this.px(x, z), q = R * this.k * 1.5, gr = this.g.createRadialGradient(a, b, 0, a, b, q); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.4, `rgba(${col},.85)`); gr.addColorStop(0.67, `rgba(${col},.5)`); gr.addColorStop(1, `rgba(${col},0)`); this.g.globalCompositeOperation = 'lighten'; this.g.fillStyle = gr; this.g.fillRect(a - q, b - q, 2 * q, 2 * q); this.t.needsUpdate = true; }
}
const NOISE = `
  uniform sampler2D uGM; uniform vec3 uGB;
  float gdH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float gdN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gdH(i), gdH(i + vec2(1, 0)), f.x), mix(gdH(i + vec2(0, 1)), gdH(i + vec2(1, 1)), f.x), f.y); }
  float gdF(vec2 p) { return 0.55 * gdN(p) + 0.3 * gdN(p * 2.3 + 3.0) + 0.15 * gdN(p * 5.1 + 9.0); }
  vec4 gdM(vec2 w) { vec2 q = (w - uGB.xy) / uGB.z; return (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) ? vec4(0.0) : texture2D(uGM, q); }`;
const PARK_GLSL = `{ vec2 w = vWp.xz; float e = (gdF(w * 1.3) - 0.5) * 0.34; vec4 gm = gdM(w);
    float a = gdF(w * 0.07 + 4.0);                                                                       // the lawn: sunlit rises, lush hollows, faint mown lanes
    diffuseColor.rgb *= mix(vec3(0.74, 0.9, 0.72), vec3(1.16, 1.08, 0.82), smoothstep(0.32, 0.68, a)) * (0.965 + 0.07 * step(0.5, fract((w.x - w.y) * 0.19)));
    float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
    float bed = smoothstep(0.42, 0.56, gm.g + e), sand = smoothstep(0.47, 0.53, gm.r + e * 0.7);
    vec3 earth = mix(vec3(0.17, 0.10, 0.06), vec3(0.13, 0.17, 0.05), gdF(w * 3.1)) * (0.75 + 0.5 * gdN(w * 11.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, earth, bed * 0.8);
    float lip = smoothstep(0.36, 0.47, gm.r + e * 0.7) * (1.0 - sand);                                   // the turf stands a little higher than the sand: a dark lip
    diffuseColor.rgb *= 1.0 - 0.38 * lip;
    float grain = gdH(floor(w * 34.0)), pebble = step(0.955, gdH(floor(w * 9.0) + 7.0));
    vec3 sd = mix(vec3(0.74, 0.60, 0.40), vec3(0.86, 0.74, 0.54), gdF(w * 0.8)) * (0.94 + 0.12 * grain) * (1.0 - 0.14 * pebble) * (1.0 - 0.1 * smoothstep(0.62, 0.5, gm.r + e * 0.7));
    diffuseColor.rgb = mix(diffuseColor.rgb, sd, sand); }`;
const SHRINE_GLSL = `{ vec2 w = vWp.xz; float u = (w.x + w.y) * 0.70711, v = (w.y - w.x) * 0.70711, e = (gdF(w * 1.1) - 0.5) * 0.3; vec4 gm = gdM(w);
    float moss = smoothstep(0.55, 0.63, gdF(w * 0.13 + 2.0) + 0.16 * smoothstep(0.1, 0.4, gm.r) * (1.0 - smoothstep(0.55, 0.75, gm.r)) + (gdF(w * 1.7) - 0.5) * 0.14);
    vec3 mc = mix(vec3(0.17, 0.25, 0.07), vec3(0.31, 0.40, 0.12), gdF(w * 0.9 + 6.0)) * (0.8 + 0.4 * gdN(w * 13.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, mc, moss * 0.88);
    // flagstones: courses across the avenue, each broken where it falls; a stone lies whole or not at all, so the edge steps in and out
    float RW = 1.32, SW = 1.95, row = floor(u / RW), fu = fract(u / RW) * RW, vv = v / SW + gdH(vec2(row, 3.0)), c = floor(vv), j0 = 0.38 * gdH(vec2(row, c)); if (fract(vv) < j0) { c -= 1.0; }
    float L = c + 0.38 * gdH(vec2(row, c)), R = c + 1.0 + 0.38 * gdH(vec2(row, c + 1.0)); float cv = ((L + R) * 0.5 - gdH(vec2(row, 3.0))) * SW, cu = (row + 0.5) * RW;
    vec2 cw = vec2(cu - cv, cu + cv) * 0.70711; float on = step(0.5, gdM(cw).r + (gdH(vec2(row, c) + 11.0) - 0.5) * 0.24);
    float wob = (gdN(w * 2.6) - 0.5) * 0.05, dx = min((vv - L) * SW, (R - vv) * SW) + wob, dy = min(fu, RW - fu) + wob, d = min(dx, dy); d = min(d, length(max(vec2(0.13) - vec2(dx, dy), 0.0)) > 0.13 ? 0.0 : d);
    float fw = fwidth(u) + 0.001, st = smoothstep(0.035 - fw * 0.5, 0.055 + fw, d) * on, h = gdH(vec2(row, c) + 5.0), h2 = gdH(vec2(row, c) + 23.0);
    vec3 stone = mix(vec3(0.42, 0.40, 0.38), vec3(0.60, 0.565, 0.51), h) * mix(vec3(1.0), vec3(0.93, 0.98, 1.05), h2); stone *= 0.88 + 0.24 * gdF(w * 2.2 + h * 9.0); stone *= 0.95 + 0.1 * gdH(floor(w * 26.0));
    stone *= 1.0 + 0.2 * smoothstep(0.17, 0.07, d) * step(dy, dx + 0.02) - 0.1 * smoothstep(0.17, 0.07, d) * step(dx, dy);                                      // worn edges catch the light
    stone = mix(stone, mc * 1.15, 0.6 * smoothstep(0.62, 0.74, gdF(w * 0.8 + 30.0) + 0.1 * smoothstep(0.25, 0.05, d)));
    vec3 joint = mix(vec3(0.16, 0.17, 0.10), mc * 0.8, gdN(w * 1.2));
    diffuseColor.rgb = mix(diffuseColor.rgb, joint, on * 0.92); diffuseColor.rgb = mix(diffuseColor.rgb, stone, st);
    float pt = step(0.93, gdH(floor(w * 7.0) + 2.0)) * step(length(fract(w * 7.0) - 0.5), 0.3) * smoothstep(0.42, 0.62, gdF(w * 0.35 + 12.0));             // petals, drifted together
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.62, 0.72), pt * 0.9); }`;

export function groundsFloor(m, zone, mid) {
  const pts = mid.filter(p => (zone === 17 ? p.beat > 288 && p.beat < 309 : p.beat > 330 && p.beat < 351)); if (!pts.length) return;
  const M = MASKS[zone] = new Mask(pts, 22), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  if (zone === 21) {     // the avenue: along the middle of the way, about 9 m across, a little wider and narrower
    const q = pts.filter((_, i) => i % 2 === 0); q.forEach((p, i) => { let x = 0, z = 0, n = 0; for (let k = -5; k <= 5; k++) { const o = q[Math.min(q.length - 1, Math.max(0, i + k))]; x += o.x; z += o.z; n++; } M.blob(x / n, z / n, 4.6 + 0.6 * Math.sin(p.beat * 1.3), '255,0,0'); }); }
  m.onBeforeCompile = (sh) => { base(sh); sh.uniforms.uGM = { value: M.t }; sh.uniforms.uGB = { value: new THREE.Vector3(M.x0, M.z0, M.S) };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + (zone === 17 ? PARK_GLSL : SHRINE_GLSL)); };
  m.customProgramCacheKey = () => key + 'grounds' + zone; m.needsUpdate = true;
}

// ---------------------------------------------------------------- the flowers of the beds
const GEO = new Map(), geo = (k, f) => { let g = GEO.get(k); if (!g) GEO.set(k, g = f()); return g; };
function build(fn) { const P = [], C = [], c = new THREE.Color(); fn((a, b, d, col, k = 1) => { P.push(...a, ...b, ...d); c.set(col).multiplyScalar(k); for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
const stalkGeo = (H, leaves, LL) => build(tri => { for (let k = 0; k < 3; k++) { const a = k * 2.094, b = a + 2.094, w = 0.018; tri([Math.cos(a) * w, 0, Math.sin(a) * w], [0, H, 0], [Math.cos(b) * w, 0, Math.sin(b) * w], 0x6aa040, k ? 1 : 0.8); }
  for (let k = 0; k < leaves; k++) { const a = k * 2.4 + 0.5, c = Math.cos(a), s = Math.sin(a), L = LL * (1 - k * 0.12), w = 0.045, m = [c * L * 0.5, H * 0.42, s * L * 0.5], tip = [c * L, H * 0.5, s * L], l = [m[0] - s * w, m[1], m[2] + c * w], r = [m[0] + s * w, m[1], m[2] - c * w]; tri([0, 0.03, 0], l, r, 0x5f9a3c); tri(l, tip, r, 0x86bc58); } });
// a tulip: six petals to a cup, open a little at the top (seen from above it is a ring of colour with a dark heart)
const tulipGeo = () => geo('tulip', () => build(tri => { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, d = 0.56, R = k % 2 ? 0.105 : 0.12, p = (q, rad, y) => [Math.cos(q) * rad, y, Math.sin(q) * rad], b0 = p(a - 0.3, 0.02, 0.56), b1 = p(a + 0.3, 0.02, 0.56), m0 = p(a - d, R, 0.67), m1 = p(a + d, R, 0.67), t = p(a, R * 0.86, 0.82);
  tri(b0, m0, b1, 0xffffff, 0.74); tri(b1, m0, m1, 0xffffff, 0.86); tri(m0, t, m1, 0xffffff, k % 2 ? 1 : 0.93); } }));
// a cosmos: eight broad petals nearly flat, tilted to the light
const cosmosGeo = () => geo('cosmos', () => build(tri => { const T = (x, y, z) => [x, 0.7 + y - z * 0.28 + x * 0.12, z]; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, h = 0.34, R = 0.17, p = (q, rad, y) => T(Math.cos(q) * rad, y, Math.sin(q) * rad); const o = p(a, 0.025, 0), l = p(a - h, R * 0.78, 0.022), r = p(a + h, R * 0.78, 0.022), t0 = p(a - 0.16, R, 0.012), t1 = p(a + 0.16, R, 0.012), s = k % 2 ? 1 : 0.9; tri(o, r, l, 0xffffff, 0.84 * s); tri(l, r, t0, 0xffffff, s); tri(t0, r, t1, 0xffffff, s); } }));
const heartGeo = () => geo('heart', () => build(tri => { const T = (x, y, z) => [x, 0.7 + y - z * 0.28 + x * 0.12, z]; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, b = (k + 1) / 7 * 6.283; tri(T(0, 0.05, 0), T(Math.cos(b) * 0.05, 0.02, Math.sin(b) * 0.05), T(Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05), 0xffc83a, 1); } }));
const BEDS = [{ k: 'tulip', c: [0xff4a5e, 0xff6a70, 0xf03a58] }, { k: 'cosmos', c: [0xff9cc8, 0xffb8d8, 0xf27ab4] }, { k: 'spire', c: [0x8f7dff, 0xa893ff, 0x6f66e8] }, { k: 'tulip', c: [0xffc93a, 0xffdc6a, 0xffb02a] }, { k: 'cosmos', c: [0xffffff, 0xfff6fb, 0xfdf0ff] }];

// ctx: { world, r, Y, add, mids, PX, PZ, distToPath, P, setWind, b0, b1, low }
export function parkGarden(ctx) {
  const { world, r, Y, add, mids, PX, PZ, distToPath, P, setWind, b0, b1, low } = ctx, M = MASKS[17]; if (!M) return;
  const ms = mids(b0 - 2, b1 + 1.5); if (!ms.length) return; const inBox = (x, z, g) => world.boxes.some(q => x > q.x0 - g && x < q.x1 + g && z > q.z0 - g && z < q.z1 + g);
  // the walk: on the left of the way for a while, wandering; and sand under everything there is to play on
  const walk = (m) => 6.6 + 1.5 * Math.sin(m.beat * 0.75 + 0.6), W = []; for (const m of ms) { const l = walk(m), x = m.x + PX * l, z = m.z + PZ * l; W.push([x, z]); M.blob(x, z, 1.0, '255,0,0'); }
  for (const p of world.props) if (/swingset|slide|sandbox/.test(p.kind || '') && ms.some(m => Math.hypot(m.x - p.g.position.x, m.z - p.g.position.z) < 14)) { const { x, z } = p.g.position; for (const [a, b, R] of [[0, 0, 2.7], [1.4, 0.6, 1.9], [-1.3, -0.8, 1.8], [-0.4, 1.5, 1.7]]) M.blob(x + a, z + b, R * (p.kind === 'sandbox' ? 0.8 : 1.05), '255,0,0'); }
  // the beds: long drifts of one colour, now this side now that, thick in the middle; none on the way, the walk or a thing
  const L = { tulip: [], cosmos: [], spire: [] }, MAX = low ? 1500 : 4200; let n = 0, kind = 0, next = 0;
  ms.forEach((m, mi) => { if (mi < next || n > MAX) return; next = mi + 1 + Math.floor(r() * 2); const sd = r() < 0.5 ? 1 : -1, B = BEDS[(kind++) % BEDS.length], lat = 3.4 + r() * 6.5, cx = m.x + PX * sd * lat, cz = m.z + PZ * sd * lat, a = 0.785 + (r() - 0.5) * 0.9, ca = Math.cos(a), sa = Math.sin(a), la = 2.2 + r() * 1.9, lb = 1.0 + r() * 0.8;
    const num = Math.floor(la * lb * (low ? 14 : 30)); let got = 0;
    for (let i = 0; i < num; i++) { const q = Math.sqrt(r()), th = r() * 6.283, p = Math.cos(th) * q * la, s = Math.sin(th) * q * lb + 0.35 * Math.sin(p * 1.4), x = cx + ca * p - sa * s, z = cz + sa * p + ca * s;
      const d = distToPath(P, x, z, m.beat - 6, m.beat + 6); if (d < 2.0 || inBox(x, z, 0.15) || W.some(w => Math.hypot(w[0] - x, w[1] - z) < 1.35)) continue;
      const near = Math.min(1, (d - 1.6) / 2.4); L[B.k].push({ x, z, ry: r() * 6.283, s: (0.85 + r() * 0.35) * (0.72 + 0.28 * near) * (1.12 - 0.3 * q), c: B.c[Math.floor(r() * B.c.length)], lx: (r() - 0.5) * 0.24, lz: (r() - 0.5) * 0.24, b: m.beat }); n++; got++;
      if (got % 5 === 1) M.blob(x, z, 0.62, '0,255,0'); } });
  const wm = (rough) => setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: rough }), 0.07, 0), leaf = wm(0.85), petal = wm(0.55), sg = spireGeos();
  const G = { tulip: [geo('tst', () => stalkGeo(0.58, 3, 0.26)), tulipGeo()], cosmos: [geo('cst', () => stalkGeo(0.7, 4, 0.2)), cosmosGeo(), heartGeo()], spire: [sg.stalk, sg.bloom] };
  const mt = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), c = new THREE.Color(), up = 3.4;
  for (const k in L) for (let b = b0 - 3; b < b1 + 2; b += 4) { const Q = L[k].filter(p => p.b >= b && p.b < b + 4); if (!Q.length) continue;      // a bed's worth at a time, so they come up as the line comes near
    G[k].forEach((g, gi) => { const im = new THREE.InstancedMesh(g, gi ? petal : leaf, Q.length); Q.forEach((p, i) => { im.setMatrixAt(i, mt.compose(v.set(p.x, 0, p.z), q.setFromEuler(e.set(p.lz, p.ry, p.lx)), s.setScalar(p.s))); if (gi === 1) im.setColorAt(i, c.set(p.c)); });
      im.position.y = Y - 0.01; im.castShadow = gi === 1; im.receiveShadow = true; im.frustumCulled = false; add('park', im, b + 1, up); }); }
}
