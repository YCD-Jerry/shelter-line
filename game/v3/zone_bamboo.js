// The bamboo pool (bars 49 to 52): a still, deep green pool in the middle of a bamboo grove. The grove stands thick on
// both sides and closes over the way; the opening in its crown lies as a broken lane of light on the water. Clear green
// crystals with bright edges, koi under the surface that shoot away from a tap, leaves coming down.
// world.js calls: poolWaterMat(WATER) for the water, groveBuild(ctx) in bambooSet, groveUpdate(...) every frame,
// koiTap(x, z) on a tap, crystalGlass / edged for every green crystal there.
import * as THREE from 'three';
import { held, known } from './rewind.js';

export const POOL_PAL = { sun: [0xfff1c4, 2.7, -22, -30], hs: 0xd4ecc0, hg: 0x1f3a2a, hi: 0.86, bg: 0xb2cf9e, bloom: 0.62, aces: 0.45, sat: 1.1, fog: [20, 74] };
const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ------------------------------------------------------------------ the water
// The middle of the way, as a curve the shader can read: 16 points along the pool's axis (the crown is open over it)
const LANE = { ax: { value: new THREE.Vector4(0, 0, 1, 0) }, len: { value: 100 }, mid: { value: new Float32Array(16) } };
export function poolLane(posAt, b0, b1) {
  const a = posAt(b0), b = posAt(b1), L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
  LANE.ax.value.set(a.x, a.z, ux, uz); LANE.len.value = L;
  const sum = new Float32Array(16), n = new Float32Array(16);
  for (let q = b0; q <= b1; q += 0.1) { const p = posAt(q), u = (p.x - a.x) * ux + (p.z - a.z) * uz, v = -(p.x - a.x) * uz + (p.z - a.z) * ux, i = clamp(Math.round(u / L * 15), 0, 15); sum[i] += v; n[i]++; }
  for (let i = 0; i < 16; i++) LANE.mid.value[i] = n[i] ? sum[i] / n[i] : 0;
}
export function poolWaterMat(W) {
  const m = new THREE.MeshStandardMaterial({ color: 0x1c3a2e, roughness: 0.3, metalness: 0.0, transparent: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWT: W.t, uRip: W.rip, uU: W.u, uSky: W.sky, uSpot: W.spot, uLn: LANE.ax, uLen: LANE.len, uMid: LANE.mid });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWw; uniform float uWT, uSpot, uLen; uniform vec4 uRip[12]; uniform vec4 uU, uLn; uniform vec3 uSky; uniform float uMid[16];
      float wh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
      float wf(vec2 p) { return 0.5 * wn(p) + 0.28 * wn(p * 2.03 + 1.7) + 0.14 * wn(p * 4.1 - 3.1) + 0.08 * wn(p * 8.3 + 5.3); }
      float laneD(vec2 p) { vec2 d = p - uLn.xy; float u = clamp(dot(d, uLn.zw) / uLen * 15.0, 0.0, 14.999), v = -d.x * uLn.w + d.y * uLn.z; int i = int(u); return abs(v - mix(uMid[i], uMid[i + 1], fract(u))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vWw.xz; float n = wf(p * 0.07);
        diffuseColor.rgb = mix(vec3(0.010, 0.040, 0.036), vec3(0.030, 0.115, 0.082), smoothstep(0.3, 0.7, n));
        float u = (p.x + p.y) * 0.70710678 + 7.0 * smoothstep(13.0, 24.0, laneD(p));      // (it reaches in under the foot of the ice; off to the sides it ends sooner, over the valley)
        diffuseColor.a = smoothstep(uU.x, uU.y, u) * (1.0 - smoothstep(uU.z, uU.w, u)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p = vWw.xz;
        // small slow waves, and the rings of light going out from the line
        vec2 gr = vec2(wn(p * 1.1 + vec2(uWT * 0.25, 0.0)) - 0.5, wn(p * 1.1 + vec2(7.3, uWT * 0.22)) - 0.5) * 0.05 + vec2(wn(p * vec2(3.4, 2.2) - uWT * 0.3) - 0.5, wn(p * vec2(2.4, 3.6) + uWT * 0.27 + 3.0) - 0.5) * 0.045;
        float ringL = 0.0;
        for (int i = 0; i < 12; i++) {
          vec4 R = uRip[i]; float age = uWT - R.z; if (age < 0.0 || age > 2.6) continue;
          vec2 dv = p - R.xy; float rad = 0.3 + age * 2.1, d = length(dv), wd = 0.055 + age * 0.05, k = exp(-age * 1.9) * R.w;
          float q1 = (d - rad) / wd, q2 = (d - rad * 0.62) / wd, q3 = (d - rad * 0.33) / wd;
          float r1 = exp(-q1 * q1), r2 = exp(-q2 * q2) * 0.6, r3 = exp(-q3 * q3) * 0.35;
          ringL += (r1 + r2 + r3) * k; gr += dv / max(d, 0.05) * (r1 * q1 + r2 * q2) * 0.12 * k;
        }
        vec3 V = normalize(cameraPosition - vWw), N = normalize(vec3(gr.x, 1.0, gr.y)), R = reflect(-V, N);
        // what the water shows: follow the mirrored ray up to the crown of the grove, 13 m up; open sky over the way
        vec2 q = p + R.xz * (13.0 / max(R.y, 0.3)); float ld = laneD(q), wv = uWT * 0.05;
        float cov = wf(q * 0.17 + wv * 0.3) * 0.62 + wn(q * 0.75 + wv) * 0.26 + wn(q * 2.1 - wv) * 0.12;
        cov = smoothstep(0.47, 0.60, cov + (ld - 4.2) * 0.034);
        vec3 sky = mix(uSky, vec3(0.93, 1.0, 0.86), 0.55), leaf = mix(vec3(0.020, 0.075, 0.035), vec3(0.17, 0.33, 0.10), smoothstep(0.35, 0.8, wn(q * 0.9 + 4.0)) * (1.0 - smoothstep(6.0, 20.0, ld)));
        // culms in it: thin upright streaks, drawn out toward the eye, on the shaded sides
        vec2 e = normalize(V.xz); float az = dot(p, vec2(-e.y, e.x)), cu = smoothstep(0.80, 0.93, wn(vec2(az * 2.6 + gr.x * 9.0, floor(dot(p, e) * 0.06) * 3.7))) * smoothstep(4.0, 9.0, ld);
        leaf += vec3(0.09, 0.17, 0.055) * cu;
        float fr = 0.30 + 0.70 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
        diffuseColor.rgb *= 1.0 - 0.6 * fr;
        totalEmissiveRadiance += mix(sky * vec3(1.25, 1.75, 1.2), leaf * 1.3, cov) * fr * mix(0.35, 1.0, uSpot);
        // sun coming through: a net of light on the bed, only where the crown is open
        float c1 = abs(wn(p * 0.8 + vec2(uWT * 0.12, 0.0)) - wn(p * 0.8 + vec2(4.7, uWT * 0.1))), net = pow(1.0 - clamp(c1 * 5.0, 0.0, 1.0), 3.0);
        totalEmissiveRadiance += vec3(0.16, 0.30, 0.16) * net * (1.0 - smoothstep(3.0, 9.0, laneD(p))) * uSpot * 0.5;
        totalEmissiveRadiance += vec3(0.42, 1.0, 0.74) * ringL * 1.15;
      }`);
  };
  m.customProgramCacheKey = () => 'poolWater';
  return m;
}

// ------------------------------------------------------------------ crystals: clear green glass
// aEd: how far a fragment is from each real edge of its facet (edges between two halves of a flat face don't count)
export function edged(g0) {
  if (g0.userData.edged) return g0.userData.edged;
  const g = g0.index ? g0.toNonIndexed() : g0.clone(), P = g.attributes.position, n = P.count / 3, key = (i) => `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`;
  const N = [], E = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ed = new Float32Array(P.count * 3);
  for (let t = 0; t < n; t++) { a.fromBufferAttribute(P, t * 3); b.fromBufferAttribute(P, t * 3 + 1); c.fromBufferAttribute(P, t * 3 + 2); N.push(b.clone().sub(a).cross(c.clone().sub(a)).normalize());
    for (let e = 0; e < 3; e++) { const k = [key(t * 3 + e), key(t * 3 + (e + 1) % 3)].sort().join('|'); (E.get(k) || E.set(k, []).get(k)).push(t); } }
  for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const k = [key(t * 3 + e), key(t * 3 + (e + 1) % 3)].sort().join('|'), o = E.get(k).find(q => q !== t), flat = o !== undefined && N[o].dot(N[t]) > 0.985, op = (e + 2) % 3;
    for (let v = 0; v < 3; v++) ed[(t * 3 + v) * 3 + e] = flat ? 1 : v === op ? 1 : 0; }
  g.setAttribute('aEd', new THREE.BufferAttribute(ed, 3)); return g0.userData.edged = g;
}
// dark and smoky inside, veined, pale toward the points; the edges catch the light; facets turned to the sky are bright
// ice: the same glass in the ice's blue, for the ones at the foot of the cliff
export function crystalGlass(m, ice = false) {
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, base = pk === THREE.Material.prototype.customProgramCacheKey ? 'plain' : pk.call(m);
  m.transparent = false; m.opacity = 1; m.roughness = 0.16; m.metalness = 0;
  m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aEd; varying vec3 vEd, vCw;').replace('#include <project_vertex>', `#include <project_vertex>
      vEd = aEd; { vec4 cw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cw = instanceMatrix * cw;
      #endif
      vCw = (modelMatrix * cw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vEd, vCw;
      float ch(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float cn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ch(i), ch(i + vec3(1, 0, 0)), f.x), mix(ch(i + vec3(0, 1, 0)), ch(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ch(i + vec3(0, 0, 1)), ch(i + vec3(1, 0, 1)), f.x), mix(ch(i + vec3(0, 1, 1)), ch(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V = normalize(cameraPosition - vCw), Nw = normalize(cross(dFdx(vCw), dFdy(vCw))); if (dot(Nw, V) < 0.0) Nw = -Nw;
        vec3 pp = vCw - V * 0.35; float hz = clamp(vCw.y / 3.2, 0.0, 1.0);
        float vein = 1.0 - smoothstep(0.0, 0.07, abs(cn(pp * vec3(2.6, 1.1, 2.6)) - 0.5)), cloud = cn(vCw * 1.7 + 9.0), facet = ch(floor(Nw * 9.0 + 0.5) + 11.0);
        float up = clamp(Nw.y, 0.0, 1.0), fr = pow(1.0 - clamp(dot(Nw, V), 0.0, 1.0), 2.5);
        vec3 deep = mix(${ice ? 'vec3(0.03, 0.08, 0.34), vec3(0.16, 0.34, 0.88)' : 'vec3(0.006, 0.040, 0.026), vec3(0.055, 0.21, 0.135)'}, facet * 0.55 + cloud * 0.25 + hz * 0.2), pale = ${ice ? 'vec3(0.72, 0.88, 1.0)' : 'vec3(0.74, 0.96, 0.82)'};
        vec3 body = mix(deep, pale, clamp(hz * hz * 0.30 + up * 0.35 + step(0.82, facet) * 0.45, 0.0, 1.0));
        vec3 ew = vEd / max(fwidth(vEd), vec3(1e-4)); float ed = 1.0 - smoothstep(0.3, 1.6, min(ew.x, min(ew.y, ew.z))); ed *= 1.0 - 0.75 * smoothstep(0.012, 0.05, max(fwidth(vEd.x), max(fwidth(vEd.y), fwidth(vEd.z))));
        diffuseColor.rgb = body * mix(vec3(1.0), diffuseColor.rgb, 0.25) * 0.42;
        totalEmissiveRadiance = totalEmissiveRadiance * (0.25 + pale * 0.8) + body * 0.10 + pale * (vein * 0.10 + ed * (0.10 + 0.55 * facet) + fr * 0.22) * (0.35 + 0.65 * hz + 0.3 * facet); }`); };
  m.customProgramCacheKey = () => base + (ice ? '|glassI' : '|glass1');
  m.needsUpdate = true; return m;
}

// ------------------------------------------------------------------ the grove
let S = null;
function leafCardTex() {       // a hanging bough of bamboo leaves, painted blade by blade, dark ones first
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rngOf(4931);
  const C = [['#1d3a20', '#28502a'], ['#386a30', '#4c8238'], ['#6ba046', '#97c25c'], ['#b4d878', '#dcefa4']];
  for (let q = 0; q < 4; q++) for (let s = 0; s < [34, 34, 26, 12][q]; s++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 165, x = 256 + Math.cos(a) * d, y = 215 + Math.sin(a) * d * 0.72, n = 4 + Math.floor(r() * 4), dir = (r() - 0.5) * 1.5;
    for (let k = 0; k < n; k++) { const an = Math.PI / 2 + dir + (k - (n - 1) / 2) * 0.36 + (r() - 0.5) * 0.2, L = 52 + r() * 46, w = 6.5 + r() * 3; g.save(); g.translate(x, y); g.rotate(an);
      const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, C[q][0]); gr.addColorStop(1, C[q][1]); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.35, -w, L, 0); g.quadraticCurveTo(L * 0.35, w, 0, 0); g.fill(); g.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function groveBuild({ keep, posAt, midline, PX, PZ, clearView, culmTex, growMat, growMesh, setWind, druse, prism, BAMBOO, end, low, distTo, cam }) {
  const r = rngOf(4950), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), culms = [], cards = [];
  const mids = midline.filter(m => m.beat > BAMBOO - 1.6 && m.beat < end - 0.2);
  // nothing in front of the lens: every camera of the pool (both screen shapes) and its sight lines to the way ahead
  const eyes = []; for (let b = BAMBOO - 3; b <= end + 1; b += 0.5) for (const pt of [false, true]) { const c = cam(b, pt), to = []; for (let k = 0; k <= 4; k += 1) { const p = posAt(b + k); to.push([p.x - c.x, 0.5 - c.y, p.z - c.z]); } eyes.push([c, to]); }
  const inLens = (x, y, z, rad, near) => { for (const [c, to] of eyes) { const dx = x - c.x, dy = y - c.y, dz = z - c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > 1100) continue; if (d2 < near * near) return true;
    for (const [a, b, g] of to) { const k = clamp((dx * a + dy * b + dz * g) / (a * a + b * b + g * g), 0, 1), ex = dx - a * k, ey = dy - b * k, ez = dz - g * k; if (ex * ex + ey * ey + ez * ez < rad * rad) return true; } } return false; };
  const CC = [0x86b454, 0x9cc45e, 0x6e9c48, 0x5b8a42, 0xb2cc6c, 0x7aa85a];
  let acc = 0;
  for (const m of mids) {                          // rows going back from the water's edge: open and lit in front, dark behind
    if ((acc += 1) < (low ? 1.7 : 1)) continue; acc = 0;
    for (const sd of [1, -1]) for (const lat0 of [7.2, 10.5, 14.5, 19.5, 26]) {
      if (r() < 0.16) continue;
      const lat = lat0 + (r() - 0.5) * 3.2, al = (r() - 0.5) * 3, cx = m.x + PX * sd * lat + PZ * al, cz = m.z + PZ * sd * lat - PX * al;
      const H0 = 11 + r() * 7, far = lat0 > 12; if (distTo(cx, cz) < 5.2 || !clearView(cx, cz, 1.1, H0, m.beat, 0, [], 4.5)) continue;
      const n = 3 + Math.floor(r() * 4), gb = m.beat - 5.4 - r() * 0.5, lt = clamp(1.12 - (lat0 - 7) * 0.028, 0.5, 1.1);
      for (let i = 0; i < n; i++) { const a = r() * 6.28, d = 0.25 + r() * 0.95, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, H = H0 * (0.75 + r() * 0.4), rc = 0.1 + r() * 0.1, ln = 0.03 + r() * 0.14;
        const M = new THREE.Matrix4().compose(v.set(x, -0.1, z), q.setFromEuler(e.set(Math.cos(a) * ln, r() * 6, Math.sin(a) * ln)), sv.set(rc, H, rc)); if ([0.3, 0.55, 0.8, 1].some(h => { v.set(0, h, 0).applyMatrix4(M); return inLens(v.x, v.y, v.z, 0.5, 5); })) continue;
        const col = new THREE.Color(CC[Math.floor(r() * 6)]).multiplyScalar(lt);
        culms.push({ M, col, gb });
        for (let j = 0; j < (low ? 2 : 3); j++) { const hy = 0.42 + 0.58 * (j + r()) / 3, p = new THREE.Vector3(0, hy, 0).applyMatrix4(M), s = 2.5 + r() * 1.7, a1 = r() * 6.28, a2 = r(), a3 = r(); if (inLens(p.x, p.y - s * 0.2, p.z, s * 0.42, 6.5)) continue;
          cards.push({ M: new THREE.Matrix4().compose(p, q.setFromEuler(e.set(-0.55 + a2 * 0.75, a1, (a3 - 0.5) * 0.5, 'YXZ')), sv.setScalar(s)), col: new THREE.Color(0xffffff).multiplyScalar(lt * (0.62 + 0.42 * hy) * (0.85 + r() * 0.3)), gb: gb + 0.3 + hy * 0.4 }); } }
    }
  }
  const wd = (m) => setWind(m, 0.3, 2, 20);
  const cm = wd(growMat(new THREE.MeshStandardMaterial({ map: culmTex, roughness: 0.5 }), 'y', 0.9)), sh0 = cm.onBeforeCompile;
  cm.onBeforeCompile = (sh) => { sh0(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHy = position.y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHy;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(0.30, 0.42, 0.40), vec3(1.0), smoothstep(0.0, 0.42, vHy));'); };
  cm.customProgramCacheKey = () => 'groveCulm';
  const culmG = new THREE.CylinderGeometry(0.62, 1, 1, 6, 3, true).translate(0, 0.5, 0);
  keep(growMesh(culmG, cm, culms));
  const lm = wd(growMat(new THREE.MeshStandardMaterial({ map: leafCardTex(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x9cc860, emissiveIntensity: 0.14 }), 'all', 0.7)); lm.emissiveMap = lm.map;
  // a card is a bent sheet, its normals pointing up and out, so a bough takes the light as one soft mass
  const cg = new THREE.PlaneGeometry(1, 1, 2, 2), P = cg.attributes.position, Nn = cg.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setXYZ(i, x, y - 0.12, -0.5 * x * x - 0.35 * y * y); v.set(x * 0.9, 0.75 + y * 0.5, 0.5).normalize(); Nn.setXYZ(i, v.x, v.y, v.z); }
  keep(growMesh(cg, lm, cards));

  // great crystals standing in the pool (the film opens on them): bundles of long clear prisms, off the way
  const big = [], gm = crystalGlass(growMat(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x5aa87e, emissiveIntensity: 0.2, flatShading: true }), 'y', 0.7));
  let last = -99;
  for (const m of mids) { if (m.beat < BAMBOO + 0.6 || m.beat > end - 2.4 || m.beat - last < 1.7) continue;
    for (const sd of r() < 0.5 ? [1, -1] : [-1, 1]) { let ok = false;
      for (const lat of [5.6, 6.6, 7.8]) { const x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat, s = 3 + r() * 1.8; if (distTo(x, z) < 3.4 || !clearView(x, z, s * 0.42, s, m.beat)) continue;
        for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = k ? 0.35 + r() * 1.5 : 0, h = k ? s * (0.3 + r() * 0.55) : s * 1.12, w = k ? 0.4 + r() * 0.55 : 1.05, tl = k ? 0.14 + d * 0.2 : 0.06;
          q.setFromAxisAngle(sv.set(Math.sin(a), 0, -Math.cos(a)), tl).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6)); big.push({ M: new THREE.Matrix4().compose(v.set(x + Math.cos(a) * d, -0.2, z + Math.sin(a) * d), q, new THREE.Vector3(w, h, w)), gb: m.beat - 4.2 - r() * 0.3, k: Math.floor(r() * 4) }); }
        ok = true; last = m.beat; break; }
      if (ok) break; } }
  for (let k = 0; k < 4; k++) { const L = big.filter(o => o.k === k); if (L.length) keep(growMesh(edged(prism(k)), gm, L)).userData.hard = { name: 'crystal', y: 0 }; }

  // leaves lying on the water in drifts, and coming down through the light
  const lg = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.quadraticCurveTo(-0.1, 0.1, 0.5, 0); s.quadraticCurveTo(-0.1, -0.1, -0.5, 0); return new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2); })();
  const LC = [0xd8c65a, 0xb4b84c, 0x8aa844, 0xe6d88a, 0xa87c3a], fl = [];
  for (const m of mids) for (let k = 0; k < 5; k++) { const sd = r() < 0.5 ? 1 : -1, lat = 1.5 + r() * r() * 9, al = (r() - 0.5) * 4, n = 1 + Math.floor(r() * 4), x0 = m.x + PX * sd * lat + PZ * al, z0 = m.z + PZ * sd * lat - PX * al;
    for (let i = 0; i < n; i++) { const x = x0 + (r() - 0.5) * 1.3, z = z0 + (r() - 0.5) * 1.3; if (distTo(x, z) < 0.8) continue; fl.push({ M: new THREE.Matrix4().compose(v.set(x, 0.075, z), q.setFromEuler(e.set(0, r() * 6.28, 0)), sv.setScalar(0.34 + r() * 0.3)), col: LC[Math.floor(r() * 5)], gb: m.beat - 4.5 }); } }
  const leafM = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }); keep(growMesh(lg, growMat(leafM, 'all', 0.4), fl));
  const nf = low ? 50 : 110, fall = keep(new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, emissive: 0x3a4a18, emissiveIntensity: 0.5 }), nf)); fall.frustumCulled = false;
  const FL = Array.from({ length: nf }, (_, i) => { fall.setColorAt(i, new THREE.Color(LC[i % 4])); return { x: (r() - 0.5) * 34, z: (r() - 0.5) * 34, y: r() * 12, sp: 0.7 + r() * 0.6, ph: r() * 6.28, s: 0.34 + r() * 0.22 }; });

  // the koi: a body that tapers to a fan of tail, white with red-orange and black patches, seen through the water
  const kg = (() => { const pos = [], idx = [], nL = 18, nA = 8, prof = (t) => 0.13 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.65) * (1 - 0.55 * t);
    for (let i = 0; i <= nL; i++) { const t = i / nL, w = Math.max(0.012, prof(t)); for (let a = 0; a < nA; a++) { const th = a / nA * 6.283; pos.push(0.5 - t, Math.sin(th) * w * 0.32, Math.cos(th) * w); } }
    for (let i = 0; i < nL; i++) for (let a = 0; a < nA; a++) { const b = (a + 1) % nA, p = i * nA; idx.push(p + a, p + b, p + nA + a, p + b, p + nA + b, p + nA + a); }
    const B = pos.length / 3; pos.push(-0.46, 0, 0, -0.76, 0, 0.17, -0.66, 0, 0.02, -0.76, 0, -0.17, 0.22, 0, 0.1, 0.02, 0, 0.27, 0.06, 0, 0.1, 0.22, 0, -0.1, 0.02, 0, -0.27, 0.06, 0, -0.1);
    idx.push(B, B + 2, B + 1, B, B + 3, B + 2, B + 4, B + 6, B + 5, B + 7, B + 8, B + 9); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const K = [];
  for (const m of mids) { if (m.beat < BAMBOO || m.beat > end - 2 || r() > 0.42) continue; const sd = r() < 0.5 ? 1 : -1, R = 1 + r() * 1.3, lat = 2.4 + R + r() * 1.6, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat; if (distTo(x, z) < R + 1) continue;
    for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) K.push({ x, z, R: R * (0.75 + r() * 0.5), a: r() * 6.28, w: (r() < 0.5 ? 1 : -1) * (0.35 + r() * 0.3), s: 1.15 + r() * 0.75, ph: r() * 6.28, boost: 0, out: 0, seed: r() }); }
  let koi = null;
  if (K.length) { const g = kg.clone(); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K.flatMap(k => [k.ph, k.seed])), 2)); const uKT = { value: 0 };
    const km = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
    km.onBeforeCompile = (sh) => { sh.uniforms.uKT = uKT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; uniform float uKT; varying vec3 vKp; varying float vKs;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vKp = position; vKs = aK.y; float kt = 0.5 - position.x; transformed.z += sin(uKT * 6.5 + aK.x - kt * 4.2) * 0.085 * kt * (0.4 + kt);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vKp; varying float vKs; float kh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9371.3); } float kn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kh(i), kh(i + vec2(1, 0)), f.x), mix(kh(i + vec2(0, 1)), kh(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 kp = vKp.xz * vec2(4.6, 6.0) + vKs * 57.0; float a = kn(kp), b = kn(kp * 1.4 + 9.0); vec3 kc = vec3(0.98, 0.95, 0.88); kc = mix(kc, vec3(0.95, 0.24, 0.05), smoothstep(0.46, 0.54, a + step(0.75, vKs) * 0.4)); kc = mix(kc, vec3(0.05, 0.06, 0.08), smoothstep(0.66, 0.72, b)); if (vKp.x < -0.44) kc = mix(kc, vec3(0.95, 0.9, 0.8), 0.5); diffuseColor.rgb = mix(kc, vec3(0.10, 0.26, 0.18), 0.16); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.24;'); };
    km.customProgramCacheKey = () => 'koi';
    koi = keep(new THREE.InstancedMesh(g, km, K.length)); koi.frustumCulled = false; koi.renderOrder = 2; koi.receiveShadow = true; koi.userData.uKT = uKT; }
  S = { K, koi, FL, fall, M: new THREE.Matrix4(), q, e, v, sv, t0: 0, BAMBOO, end };
  return { culms: culms.length, cards: cards.length, big: big.length, koi: K.length };
}
export function groveUpdate(beat, dt, t, head) {
  if (!S) return; const { M, q, e, v, sv } = S;
  if (S.koi) { const u = S.koi.userData.uKT; u.value += dt; S.K.forEach((k, i) => { k.boost *= Math.exp(-dt * 1.6); k.out += ((k.boost > 0.05 ? 1.2 : 0) - k.out) * Math.min(1, dt * 1.5); k.a += k.w * dt * (1 + k.boost * 7); const R = k.R * (1 + 0.12 * Math.sin(t * 0.5 + k.ph)) + k.out, s = Math.sign(k.w);
      const x = k.x + Math.cos(k.a) * R, z = k.z + Math.sin(k.a) * R, hx = -Math.sin(k.a) * s, hz = Math.cos(k.a) * s; M.compose(v.set(x, 0.085, z), q.setFromEuler(e.set(0, Math.atan2(-hz, hx), 0)), sv.setScalar(k.s * clamp((beat - S.BAMBOO + 1.2) / 0.6, 0.001, 1) * clamp((S.end + 0.6 - beat) / 0.6, 0.001, 1))); S.koi.setMatrixAt(i, M); }); S.koi.instanceMatrix.needsUpdate = true; }
  const k = clamp((beat - S.BAMBOO + 0.5), 0, 1) * clamp(S.end - 0.5 - beat, 0, 1); S.fall.visible = S.fall.visible && k > 0;
  if (S.fall.visible) { S.FL.forEach((c, i) => { const y = 11 - ((c.y + t * c.sp) % 11), w = t * 1.6 + c.ph, wrap = (a, h) => h + ((a - h + 17) % 34 + 34) % 34 - 17;
      M.compose(v.set(wrap(c.x + Math.sin(w * 0.7) * 0.8, head.x + 5), y, wrap(c.z + Math.cos(w * 0.6) * 0.8, head.z + 5)), q.setFromEuler(e.set(Math.sin(w) * 0.9, w * 0.5, Math.cos(w * 1.1) * 0.7)), sv.setScalar(c.s * k + 1e-4)); S.fall.setMatrixAt(i, M); }); S.fall.instanceMatrix.needsUpdate = true; }
}
export function koiTap(x, z) { if (S) for (const k of S.K) if (Math.hypot(k.x - x, k.z - z) < 10) k.boost = 1; }
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [S]); held([LANE]);

// ------------------------------------------------------------------ the lotus leaves (Jerry 2026-12-22: make them 3D)
// A leaf one metre across the half, facing up. 22 veins stand up as ridges with the blade sunk between them (the drawn
// veins of lilyPadTex lie on the same angles); the rim waves and rolls over. 'float': lies on the water, a notch in it,
// its rim turned up. 'cup': the kind that stands on a stalk, dished to the middle, one side hanging lower
export function lotusLeaf(kind = 'float', seed = 1) {
  const cup = kind === 'cup', nv = 22, na = nv * 2, rad = cup ? [0.05, 0.2, 0.45, 0.7, 0.9, 1, 0.985] : [0.05, 0.25, 0.55, 0.82, 0.95, 1, 1.03];
  const p = [], uv = [], c = [], ix = [], gap = cup ? 0 : 0.13, r = rngOf(seed * 97 + (cup ? 5 : 0)), h0 = r() * 6.28, h1 = r() * 6.28;
  const step = Math.PI * 2 / na, n0 = cup ? 0 : 1, n1 = cup ? na : na - 1, row = n1 - n0 + 1, nr = rad.length;
  for (let j = 0; j < nr; j++) for (let i = n0; i <= n1; i++) {
    let a = i * step; if (gap && i === n0) a = gap; if (gap && i === n1) a = Math.PI * 2 - gap;
    const d = rad[j], e = Math.min(1, d), vein = i % 2 === 0 ? 1 : 0, wave = Math.sin(a * 5 + h0) * 0.6 + Math.sin(a * 3 + h1) * 0.4;
    const w = d * (1 + (cup ? 0.05 : 0.025) * wave * e * e), relief = (vein ? 0.012 : -0.016) * Math.sin(Math.PI * Math.min(0.92, e)) * (cup ? 1.5 : 1.15);
    let y = relief + (cup ? 0.42 * Math.pow(e, 1.5) + 0.075 * wave * e * e * e - 0.07 * Math.sin(a + h1) * e : 0.012 + 0.02 * wave * Math.pow(e, 4) + 0.1 * Math.pow(Math.max(0, (e - 0.72) / 0.28), 2));
    if (j === nr - 1) y -= cup ? 0.05 : 0.035;                                // the edge rolls over: the leaf has a thickness
    p.push(Math.cos(a) * w, y, Math.sin(a) * w); uv.push(0.5 + Math.cos(a) * Math.min(1, w) * 0.495, 0.5 - Math.sin(a) * Math.min(1, w) * 0.495);
    const k = (vein ? 1.14 : 0.86) * (cup ? 0.8 + 0.3 * e : 0.92 + 0.12 * e) * (j === nr - 1 ? 0.7 : j === nr - 2 ? 1.25 : 1); c.push(Math.min(1, k), Math.min(1, k), Math.min(1, k * 0.96));
  }
  for (let j = 0; j < nr - 1; j++) for (let i = 0; i < row - 1; i++) { const a = j * row + i, b = a + row; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const m = p.length / 3; p.push(0, cup ? 0.0 : 0.012, 0); uv.push(0.5, 0.5); c.push(1, 1, 0.9); for (let i = 0; i < row - 1; i++) ix.push(m, i + 1, i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  if (cup) { const N = g.attributes.normal; for (let j = 0; j < nr; j++) { const a = j * row, b = a + row - 1, v = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...v); for (const q of [a, b]) N.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } }      // (no seam where the round closes)
  return g;
}
