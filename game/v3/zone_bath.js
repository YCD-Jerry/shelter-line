// Bars 56.9-59.1: the bath. (2026-12-22, round 22 pass 2)
// A floor of big travertine slabs, no two alike, wet: thin sheets of water lie on it that give back the tall windows, and
// later the planet's red. Every tap sends a ring of light out over the wet stone. As the planet comes near the slabs
// themselves split. The round tub on its two stone steps, a brass filler running into it, foam made of bubbles; towels
// that are folded cloth, a rabbit in one skin, turned bottles and jars, a bucket of staves. Steam over all of it.
// world.js calls: bathFloorMat(WATER) for the floor, bathMakers(H) for the things, steamBuild / bathZoneUpdate.
import * as THREE from 'three';
import { held, known } from './rewind.js';

const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const NC = 14, NW = 20;
// the room, as the floor's shader reads it: its frame (origin, the way along it), where the windows stand at each length
// (uWall: distance out, for lengths of uSeg from uT0), the tub, the planet's nearness, the cracks (x, z, how far, seed)
export const BATHU = {
  frame: { value: new THREE.Vector4(0, 0, 1, 0) }, wall: { value: new Float32Array(NW).fill(12) }, seg: { value: new THREE.Vector4(-14, 6, 1, 0) },
  tub: { value: new THREE.Vector4(0, 0, 0, 1) }, red: { value: 0 }, cracks: { value: Array.from({ length: NC }, () => new THREE.Vector4(0, 0, 0, 0)) },
};
const NOISE = `
  float bh1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float bn1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bh1(i), bh1(i + vec2(1, 0)), f.x), mix(bh1(i + vec2(0, 1)), bh1(i + vec2(1, 1)), f.x), f.y); }
  float bfb(vec2 p) { return 0.55 * bn1(p) + 0.3 * bn1(p * 2.13 + 3.7) + 0.15 * bn1(p * 4.7 - 1.3); }`;

export function bathFloorMat(W) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uBF: BATHU.frame, uBW: BATHU.wall, uBS: BATHU.seg, uBTub: BATHU.tub, uBR: BATHU.red, uBC: BATHU.cracks, uBT: W.t, uBRip: W.rip });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBp; uniform vec4 uBF, uBS, uBTub, uBC[${NC}], uBRip[12]; uniform float uBW[${NW}], uBR, uBT;
      vec3 bStone; vec2 bSlope; float bWet, bGrout, bRing, bCrack;
      ${NOISE}
      // distance to the nearest broken edge (cells of a shattered slab)
      float bBreak(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(bh1(i + g), bh1(i + g + 71.7)), d = g + o - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else if (l < b) b = l; } return sqrt(b) - sqrt(a); }
      float bWallAt(float t) { int k = int(clamp(floor((t - uBS.x) / uBS.y), 0.0, ${NW - 1}.0)); float v = uBW[0]; for (int j = 0; j < ${NW}; j++) if (j == k) v = uBW[j]; return v; }
      void bathFloor(vec2 w) {
        vec2 q = w - uBF.xy, p = vec2(dot(q, uBF.zw), dot(q, vec2(-uBF.w, uBF.z)));
        // slabs in courses across the room, each its own length, shade and grain
        float cH = 2.7, row = floor(p.y / cH), L = 3.0 + 1.1 * bh1(vec2(row, 3.0)), sx = p.x / L + bh1(vec2(row, 9.0)) * 7.0, col = floor(sx);
        vec2 id = vec2(col, row); float h = bh1(id + 0.5), h2 = bh1(id + 31.0); vec2 f = vec2(fract(sx) * L, fract(p.y / cH) * cH), e2 = min(f, vec2(L, cH) - f); float e = min(e2.x, e2.y);
        float rough = bn1(p * 7.0) * 0.012, fw = fwidth(p.x) + fwidth(p.y);
        bGrout = 1.0 - smoothstep(0.022, 0.034 + fw, e + rough);
        float edge = 1.0 - smoothstep(0.03, 0.12, e);
        // travertine: warm bands along the slab, thin rusty lines in them, small filled pores
        vec2 g = p + h * 40.0; float warp = bfb(g * vec2(0.35, 0.9)) * 1.6;
        if (h2 > 0.6) g = g.yx; float band = bfb(vec2(g.x * 0.35, g.y * 1.5 + warp * 1.6)), line = 1.0 - abs(2.0 * bfb(vec2(g.x * 0.4, g.y * 1.9 + warp * 2.0)) - 1.0);
        bStone = mix(vec3(0.88, 0.81, 0.72), vec3(0.95, 0.91, 0.85), smoothstep(0.25, 0.7, band));
        bStone = mix(bStone, vec3(0.78, 0.65, 0.53), 0.30 * smoothstep(0.93, 0.99, line));
        bStone = mix(bStone, vec3(0.98, 0.95, 0.90), 0.5 * smoothstep(0.62, 0.8, band));
        float pore = smoothstep(0.76, 0.86, bn1(g * vec2(5.0, 17.0))) * smoothstep(0.45, 0.65, bn1(g * 1.3)); bStone *= 1.0 - 0.2 * pore * smoothstep(0.02, 0.004, fw);
        bStone *= 0.93 + 0.1 * h; bStone = mix(bStone, bStone * vec3(0.95, 1.0, 1.03), h2);
        bStone = mix(bStone, vec3(1.0, 0.97, 0.92), 0.25 * edge); bStone = mix(bStone, vec3(0.66, 0.58, 0.50), 0.8 * bGrout);
        // the slabs split near the end: a web of breaks spreading out from each blow
        bCrack = 0.0; float chip = 0.0;
        { float r0 = 0.0; for (int k = 0; k < ${NC}; k++) { vec4 c = uBC[k]; if (c.z < 0.01) continue; vec2 d = w - c.xy; float l = length(d), n = bn1(normalize(d + 1e-4) * 2.3 + c.w); r0 = max(r0, 1.0 - l / (c.z * (0.45 + 0.85 * n))); }
          if (r0 > 0.0) { vec2 z = p + 0.22 * (vec2(bn1(p * 1.9), bn1(p * 1.9 + 7.0)) - 0.5); float a = bBreak(z * 0.42), b = bBreak(z * 1.1 + 4.0), wd = 0.006 + 0.03 * r0 * r0;
            bCrack = (1.0 - smoothstep(wd * 0.5, wd + fw, a)) * smoothstep(0.0, 0.12, r0); bCrack = max(bCrack, 0.8 * (1.0 - smoothstep(wd * 0.6, wd * 1.3 + fw, b)) * smoothstep(0.6, 0.8, r0));
            chip = (1.0 - smoothstep(wd, wd * 3.0 + 0.03, a)) * smoothstep(0.0, 0.2, r0); } }
        // the water standing on it: thin sheets with soft lobed edges, more of it round the tub
        float dt = length((w - uBTub.xy)), pd = bfb(p * vec2(0.15, 0.22) + 5.0) + 0.24 * bn1(p * 0.75) + 0.3 * smoothstep(9.0, 4.0, dt) * uBTub.w;
        bWet = smoothstep(0.62, 0.68, pd - 0.03 * bGrout); float rim = smoothstep(0.60, 0.635, pd) * (1.0 - smoothstep(0.65, 0.72, pd));
        bStone *= 1.0 - 0.10 * smoothstep(0.52, 0.64, pd) - 0.06 * rim;
        // rings of the taps, and the water's own small movement
        bSlope = vec2(0.0); bRing = 0.0;
        for (int k = 0; k < 12; k++) { vec4 c = uBRip[k]; float age = uBT - c.z; if (age < 0.0 || age > 2.4) continue; vec2 d = w - c.xy; float l = length(d) + 1e-3, x = l - age * 5.2 - 0.6, en = exp(-x * x * 5.0) * exp(-age * 1.5) * c.w;
          bSlope += d / l * cos(x * 7.0) * en; bRing += max(0.0, exp(-x * x * 26.0) + 0.5 * exp(-(x + 0.8) * (x + 0.8) * 30.0)) * exp(-age * 1.7) * c.w; }
        bSlope = bSlope * 0.22 + 0.010 * vec2(bn1(p * 1.7 + uBT * 0.5) - 0.5, bn1(p * 1.7 + 9.0 - uBT * 0.4) - 0.5);
        bStone = mix(bStone, vec3(0.13, 0.09, 0.09), bCrack * 0.8); bStone += 0.06 * chip * (1.0 - bCrack);
      }
      // what the wet stone sees: up, out to the windows (bars and all), mist behind them, then the red planet
      vec3 bathSees(vec2 w, vec3 V, vec2 sl, float blur) {
        vec3 R = reflect(V, normalize(vec3(sl.x, 1.0, sl.y))); vec2 q = w - uBF.xy, d = vec2(dot(R.xz, uBF.zw), dot(R.xz, vec2(-uBF.w, uBF.z))), p = vec2(dot(q, uBF.zw), dot(q, vec2(-uBF.w, uBF.z)));
        float sd = uBS.z, S = bWallAt(p.x), k = (S - p.y) / (abs(d.y) < 1e-3 ? 1e-3 * sd : d.y);
        vec3 room = mix(vec3(1.0, 0.95, 0.90), vec3(0.34, 0.16, 0.19), uBR); if (k < 0.0) return room * 0.78;
        float t = p.x + d.x * k, y = R.y * k; S = bWallAt(t); k = (S - p.y) / d.y; if (k < 0.0) return room * 0.78; t = p.x + d.x * k; y = R.y * k;
        float bl = 0.05 + blur + k * 0.012, x = fract((t - uBS.x) / uBS.y) * uBS.y, open = smoothstep(1.7 - bl, 1.7 + bl, y) * smoothstep(9.2 + bl, 9.2 - bl, y) * smoothstep(0.3 - bl, 0.3 + bl, x) * smoothstep(uBS.y - 0.3 + bl, uBS.y - 0.3 - bl, x);
        float cx = abs(fract((x - 0.3) / 1.8 + 0.5) - 0.5) * 1.8, cy = abs(fract((y - 1.7) / 1.88 + 0.5) - 0.5) * 1.88; open *= mix(1.0, smoothstep(0.03, 0.10 + bl, cx) * smoothstep(0.02, 0.08 + bl, cy), clamp(1.2 - blur * 3.0, 0.0, 1.0));
        vec3 sky = mix(vec3(0.80, 0.85, 0.92), vec3(1.05, 1.08, 1.12), smoothstep(2.0, 9.0, y)); sky = mix(sky, mix(vec3(0.62, 0.10, 0.13), vec3(1.30, 0.42, 0.36), smoothstep(3.0, 8.0, y) * (0.7 + 0.3 * sin(y * 2.6 + t * 0.4))), uBR);
        return mix(room * smoothstep(12.0, 6.0, y), sky, open); }`)
      .replace('#include <map_fragment>', '#include <map_fragment>\n bathFloor(vBp.xz); diffuseColor.rgb = bStone * bStone;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(0.42 + 0.3 * bGrout + 0.3 * bCrack, 0.07, bWet * (1.0 - bCrack));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 V = normalize(vBp - cameraPosition); float c0 = clamp(-V.y, 0.0, 1.0), fr = pow(1.0 - c0, 3.0), w = bWet * (1.0 - 0.7 * bCrack);
          vec3 wet = bathSees(vBp.xz, V, bSlope, 0.0), dry = bathSees(vBp.xz, V, bSlope * 0.4 + 0.02, 0.45);
          float a = mix((0.10 + 0.35 * fr) * (1.0 - bGrout) * (1.0 - bCrack), 0.46 + 0.45 * fr, w); vec3 s = mix(dry, wet, w); diffuseColor.rgb *= 1.0 - a * 0.75; totalEmissiveRadiance += s * s * a * 0.62;
          // the mint light of the tub, moving on the stone round it; the taps' rings
          float dt = length(vBp.xz - uBTub.xy); vec2 p = vBp.xz * 0.9; float ca = pow(1.0 - abs(2.0 * bn1(p + vec2(uBT * 0.3, bn1(p * 1.4 - uBT * 0.25) * 1.5)) - 1.0), 5.0);
          totalEmissiveRadiance += vec3(0.30, 0.62, 0.50) * ca * smoothstep(8.5, 4.0, dt) * 0.30 * uBTub.w;
          totalEmissiveRadiance += mix(vec3(0.55, 0.80, 0.78), vec3(1.0, 0.45, 0.38), uBR) * bRing * (0.22 + 0.75 * w); }`);
  };
  m.customProgramCacheKey = () => 'bathFloor';
  return m;
}

// ---------------------------------------------------------------- the things
const GE = new Map(), once = (k, f) => { if (!GE.has(k)) GE.set(k, f()); return GE.get(k); };
const lathe = (k, pts, n = 40) => once(k, () => { const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.LatheGeometry(c.getPoints(pts.length * 5), n); });
const latheS = (k, pts, n = 40) => once(k, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n));     // (straight between the points)
export const join = (parts) => {      // [geometry, matrix] -> one geometry (shared corners stay shared; normals in bytes)
  let nv = 0, ni = 0; for (const [g] of parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
  for (const [g, M] of parts) { const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, c = p.count; nm.getNormalMatrix(M);
    for (let i = 0; i < c; i++) { const k = a + i; v.fromBufferAttribute(p, i).applyMatrix4(M); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor[k * 4] = v.x * 127; nor[k * 4 + 1] = v.y * 127; nor[k * 4 + 2] = v.z * 127; if (t) { uv[k * 2] = t.getX(i); uv[k * 2 + 1] = t.getY(i); } }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[b++] = a + g.index.getX(i); else for (let i = 0; i < c; i++) idx[b++] = a + i; a += c; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setIndex(new THREE.BufferAttribute(idx, 1)); return o; };
export const TR = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
// a skin over several round bodies run together (seen from c every point of it must be in plain sight): f = signed distance
function skin(f, c, R, nu = 40, nv = 30) {
  const g = new THREE.SphereGeometry(1, nu, nv), p = g.attributes.position, d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let a = 0, b = R; for (let s = R; s > 0; s -= R / 40) if (f(c[0] + d.x * s, c[1] + d.y * s, c[2] + d.z * s) < 0) { a = s; b = s + R / 40; break; }
    for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (f(c[0] + d.x * m, c[1] + d.y * m, c[2] + d.z * m) < 0) a = m; else b = m; } p.setXYZ(i, c[0] + d.x * a, c[1] + d.y * a, c[2] + d.z * a); }
  // (normals from the distance itself: no seam)
  const n = g.attributes.normal, h = 0.01; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); d.set(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize(); n.setXYZ(i, d.x, d.y, d.z); }
  return g; }
const ball = (x, y, z, a, b, c) => (X, Y, Z) => { const u = (X - x) / a, v = (Y - y) / b, w = (Z - z) / c, k = Math.sqrt(u * u + v * v + w * w); return (k - 1) * Math.min(a, b, c); };
const meld = (k, ...fs) => (x, y, z) => { let s = 0; for (const f of fs) s += Math.exp(-f(x, y, z) / k); return -k * Math.log(Math.max(1e-30, s)); };

// a folded towel: three layers of cloth turned over on themselves, soft, a little uneven; the fold at the front (+z)
function towelGeo(w, d, h, seed) { return once(['tw', w, d, h, seed].join(), () => {
  const N = 3, r = rngOf(seed), t = h / N, pts = [], R = t * 0.47, z0 = -d / 2, z1 = d / 2;      // the outline of the folded cloth, seen from the side (z along, y up)
  const arc = (cz, cy, rad, a0, a1, n = 6) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cz + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } };
  // front: one fat fold round the two upper layers, one round the lowest; back: three ends with slits between them
  arc(z1 - R, R, R, -Math.PI / 2, Math.PI / 2 - 0.25); arc(z1 - R * 2.1, t * 2, t * 0.95, -Math.PI / 2 + 0.2, Math.PI / 2, 9);
  for (let k = N - 1; k >= 0; k--) { const off = (r() - 0.3) * 0.05; arc(z0 + R + off, (k + 0.5) * t, R, Math.PI / 2, Math.PI * 1.5); if (k) pts.push([z0 + d * 0.16, k * t]); }
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g0 = new THREE.ExtrudeGeometry(sh, { depth: w - 0.05, steps: 14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2, curveSegments: 1 });
  g0.translate(0, 0, -(w - 0.05) / 2).rotateY(Math.PI / 2); const p = g0.attributes.position, a = r() * 6, b = r() * 6;      // (now x across, z the fold)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = -p.getZ(i), u = x / w; p.setXYZ(i, x + 0.02 * Math.sin(z * 5 + a) * (y / h), y * (1 + 0.07 * Math.sin(u * 5 + a) * Math.sin(z * 3 + b) - 0.10 * Math.pow(Math.abs(u) * 2, 4)), z); }
  { const ix = p.array; for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) { const q = ix[i * 3 + 3 + k]; ix[i * 3 + 3 + k] = ix[i * 3 + 6 + k]; ix[i * 3 + 6 + k] = q; } }      // (z was turned over: wind it back)
  const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * 1.2; uv[i * 2 + 1] = (p.getZ(i) + p.getY(i)) * 1.2; } g0.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g0.computeVertexNormals(); return g0; }); }
// terry cloth: loops, and a woven band near the fold (dv: where)
let TERRY = null; const terry = () => TERRY || (TERRY = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rngOf(9201); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const x = r() * 256, y = r() * 256, v = 90 + r() * 165; g.fillStyle = `rgba(${v},${v},${v},.8)`; g.beginPath(); g.ellipse(x, y, 1.8, 1.2, r() * 3, 0, 6.3); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
const clothM = (c) => once('cm' + c, () => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 1, bumpMap: terry(), bumpScale: 2.2 });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBd = position.x;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBd;').replace('#include <map_fragment>', `#include <map_fragment>
      { float a = abs(abs(vBd) - 0.52), b = smoothstep(0.075, 0.065, a) - 0.75 * smoothstep(0.045, 0.035, a) * step(0.02, a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.96, 0.92), 0.7 * b * step(0.0, 1.0)); }`); };
  m.customProgramCacheKey = () => 'terry'; return m; });
// mint water in the tub: light moving through it, a ring where the filler falls in; k = the tap's stir
const POOLU = held({ t: { value: 0 }, k: { value: 0 }, red: BATHU.red });
const waterM = () => once('tubwater', () => { const m = new THREE.MeshStandardMaterial({ color: 0x5fb79a, roughness: 0.06, metalness: 0 });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uT: POOLU.t, uK: POOLU.k, uR: POOLU.red });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec3 vWq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz; vWq = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec3 vWq; uniform float uT, uK, uR;' + NOISE).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float r = length(vQ); vec2 fp = vQ - vec2(0.9, -1.75); float fr = length(fp), rg = sin(fr * 9.0 - uT * 9.0) * exp(-fr * 1.3) + uK * sin(r * 6.0 - uT * 14.0) * 0.8;
        vec2 p = vQ * 1.25 + rg * 0.12; float a = 1.0 - abs(2.0 * bn1(p + vec2(uT * 0.32, bn1(p * 1.7 - uT * 0.2) * 1.3)) - 1.0), b = 1.0 - abs(2.0 * bn1(p * 1.3 + 7.0 - vec2(0.0, uT * 0.28)) - 1.0), ca = pow(a, 5.0) + 0.7 * pow(b, 6.0);
        float deep = smoothstep(2.9, 0.8, r); vec3 c = mix(vec3(0.52, 0.84, 0.72), vec3(0.16, 0.50, 0.44), deep);
        diffuseColor.rgb = c * c * 0.9; totalEmissiveRadiance += c * c * 0.18 + vec3(0.60, 0.95, 0.80) * ca * 0.30 + vec3(0.8, 1.0, 0.95) * max(0.0, rg) * 0.16;
        vec3 V = normalize(vWq - cameraPosition); float sheen = smoothstep(0.55, 0.75, bfb(vQ * 0.5 + rg * 0.1 + V.xz * 2.0)); totalEmissiveRadiance += mix(vec3(0.55, 0.62, 0.68), vec3(0.85, 0.25, 0.22), uR) * sheen * 0.22; }`); };
  m.customProgramCacheKey = () => 'tubwater'; return m; });
// glazed bottles: the colour deepens toward the edge, as in glass
const glassM = (c) => once('gl' + c, () => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.12, metalness: 0.05, emissive: c, emissiveIntensity: 0.12 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float f = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.3, 0.95, f); totalEmissiveRadiance += vec3(0.5) * smoothstep(0.86, 1.0, f) * 0.35; }'); };
  m.customProgramCacheKey = () => 'bathglass'; return m; });
let WOODT = null; const woodT = () => WOODT || (WOODT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), r = rngOf(9202); g.fillStyle = '#e9d2ae'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 170; i++) { const x = r() * 256, v = r(); g.strokeStyle = v < 0.6 ? `rgba(150,104,62,${0.08 + r() * 0.2})` : `rgba(255,240,214,${0.15 + r() * 0.2})`; g.lineWidth = 0.8 + r() * 2.4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 14, 170, x + (r() - 0.5) * 14, 340, x + (r() - 0.5) * 8, 512); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
const TOWELS = [0xf0a9bd, 0xf7ccd8, 0xf8efe4, 0xe58ea8, 0xb9dccb];

export function bathMakers(H) {      // H: { mat, mesh, tween, rbox, sphere, cyl }
  const { mat, mesh, tween, rbox, sphere, cyl } = H, brass = mat(0xe6b45e, { r: 0.22, m: 0.35, e: 0x6a4210, ei: 0.35 }), pale = () => mat(0xf6f1e8, { r: 0.35 });
  const teak = () => once('teak', () => new THREE.MeshStandardMaterial({ color: 0xe0b98a, map: woodT(), roughness: 0.62 }));
  const stone = () => once('trav', () => { const m = new THREE.MeshStandardMaterial({ color: 0xf0e2cd, roughness: 0.5 }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSt;' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 g = vec2(vSt.x + vSt.z, vSt.y * 5.0 + (vSt.x - vSt.z) * 0.9); float w = bfb(g * vec2(0.3, 0.8)), b = bfb(vec2(g.x * 0.25, g.y * 2.2 + w * 3.0)), l = 1.0 - abs(2.0 * bfb(vec2(g.x * 0.3, g.y * 3.0 + w * 4.0)) - 1.0);
          diffuseColor.rgb *= mix(vec3(0.84, 0.76, 0.68), vec3(1.03, 1.01, 0.98), smoothstep(0.25, 0.7, b)); diffuseColor.rgb *= 1.0 - vec3(0.10, 0.18, 0.24) * smoothstep(0.92, 0.99, l); }`); }; m.customProgramCacheKey = () => 'trav'; return m; });
  const B = {};
  B.towels = (r, n) => {
    const g = new THREE.Group(); let y = 0; const c0 = Math.floor(r() * 5);
    for (let i = 0; i < n; i++) { const w = 1.5 - i * 0.12, h = 0.4 - i * 0.02, t = mesh(towelGeo(w, 1.0 - i * 0.06, h, 40 + (i * 7 + c0) % 5), clothM(TOWELS[(c0 + i * 2) % 5]), (r() - 0.5) * 0.08, y, (r() - 0.5) * 0.06); t.rotation.y = (r() - 0.5) * 0.24; g.add(t); y += h * 0.95; }
    return { g, w: 1.7, d: 1.25, h: y, kind: 'towels', react() { tween(0.45, k => { g.scale.y = 1 + 0.16 * Math.sin(k * Math.PI) * (1 - k * 0.5); }); } }; };
  // the rabbit: one skin over haunches, chest, head and cheeks; long ears, one bent over; a mint ribbon
  B.bunny = () => {
    const g = new THREE.Group(), fur = mat(0xfcf8f3, { r: 0.95 }), pink = mat(0xf2afbf, { r: 0.85 }), dark = mat(0x2b1d20, { r: 0.15 });
    g.add(mesh(once('bunny', () => skin(meld(0.05, ball(0, 0.36, -0.06, 0.42, 0.36, 0.42), ball(0, 0.62, 0.02, 0.28, 0.3, 0.26), ball(-0.27, 0.22, 0.06, 0.2, 0.22, 0.27), ball(0.27, 0.22, 0.06, 0.2, 0.22, 0.27), ball(0, 1.03, 0.08, 0.33, 0.3, 0.31), ball(-0.12, 0.95, 0.27, 0.13, 0.11, 0.12), ball(0.12, 0.95, 0.27, 0.13, 0.11, 0.12)), [0, 0.7, 0.03], 1.1, 44, 34)), fur));
    const ear = (inn) => once('ear' + inn, () => { const e = new THREE.SphereGeometry(1, 18, 16), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 1) / 2, w = (inn ? 0.62 : 1) * (0.07 + 0.075 * Math.sin(Math.pow(v, 0.8) * Math.PI)), x = p.getX(i) * w; p.setXYZ(i, x, (inn ? 0.07 + v * 0.52 : v * 0.66), p.getZ(i) * (inn ? 0.012 : 0.038) + (inn ? 0.046 : 0) + x * x * 5 - v * v * 0.1); } e.computeVertexNormals(); return e; });
    const ears = []; for (const s of [-1, 1]) { const E = new THREE.Group(); E.position.set(s * 0.13, 1.25, 0.02); E.rotation.z = -s * (s > 0 ? 0.75 : 0.14); E.rotation.y = s * 0.2; E.add(mesh(ear(0), fur), mesh(ear(1), pink, 0, 0, 0, false)); g.add(E); ears.push(E);
      const e = mesh(sphere(12), dark, s * 0.155, 1.09, 0.345, false); e.scale.set(0.042, 0.052, 0.03); g.add(e); const sp = mesh(sphere(6), mat(0xffffff, { e: 0xffffff, ei: 0.6 }), s * 0.155 + 0.014, 1.11, 0.373, false); sp.scale.setScalar(0.012); g.add(sp);
      const pw = mesh(sphere(14), fur, s * 0.13, 0.42, 0.27); pw.scale.set(0.085, 0.15, 0.1); pw.rotation.x = -0.5; g.add(pw); const ft = mesh(sphere(14), fur, s * 0.24, 0.07, 0.28); ft.scale.set(0.12, 0.075, 0.22); ft.rotation.y = s * 0.2; g.add(ft); }
    const nose = mesh(sphere(10), pink, 0, 1.02, 0.395, false); nose.scale.set(0.036, 0.026, 0.022); g.add(nose); const tl = mesh(sphere(14), fur, 0, 0.3, -0.5); tl.scale.setScalar(0.13); g.add(tl);
    const rb = mat(0x86c7b0, { r: 0.6 }), tor = mesh(once('ribbon', () => new THREE.TorusGeometry(0.225, 0.034, 8, 30).rotateX(Math.PI / 2)), rb, 0, 0.8, 0.04); tor.rotation.x = 0.12; g.add(tor);
    for (const s of [-1, 1]) { const bw = mesh(sphere(12), rb, s * 0.09, 0.78, 0.29, false); bw.scale.set(0.09, 0.055, 0.03); bw.rotation.z = s * 0.35; g.add(bw); } const kn = mesh(sphere(8), rb, 0, 0.78, 0.3, false); kn.scale.setScalar(0.035); g.add(kn);
    const st = held({ y0: null }); return { g, w: 0.95, d: 0.95, h: 1.7, kind: 'bunny', react() { if (st.y0 === null) st.y0 = g.position.y; const y0 = st.y0; tween(0.45, k => { const a = Math.sin(k * Math.PI); g.position.y = y0 + 0.55 * a; ears.forEach((E, i) => { E.rotation.x = -0.5 * a * (i ? 1.3 : 1); }); }); } }; };
  // a hinoki bucket: staves with round edges, two hoops of twisted copper, two tall staves with a bar for the hand; water in it, a small bowl beside it, a stool
  B.bucket = () => {
    const g = new THREE.Group(), bk = new THREE.Group(), cop = mat(0xd08a5c, { r: 0.28, m: 0.35 }); g.add(bk);
    bk.add(mesh(once('staves', () => { const n = 16, seg = 6, prof = [[0.5, 0], [0.525, 0.02], [0.62, 0.86], [0.605, 0.885], [0.56, 0.885], [0.545, 0.865], [0.47, 0.14], [0.0, 0.14]], l = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), n * seg), p = l.attributes.position, u = l.attributes.uv;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = Math.abs((((a / 6.28318 * n) % 1) + 1) % 1 - 0.5) * 2, R = Math.hypot(p.getX(i), p.getZ(i)), k = R > 0.44 ? 1 - 0.035 * Math.pow(f, 8) : 1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); u.setXY(i, a * 0.8, p.getY(i) * 0.6); } l.computeVertexNormals(); return l; }), teak(), 0, 0, 0));
    for (const [y, R] of [[0.17, 0.55], [0.66, 0.603]]) { const h = mesh(once('hoop2', () => new THREE.TorusGeometry(1, 0.03, 8, 48).rotateX(Math.PI / 2)), cop, 0, y, 0, false); h.scale.set(R, 1, R); bk.add(h); }
    for (const s of [-1, 1]) { const st = mesh(rbox(0.09, 0.62, 0.24, 0.03), teak(), s * 0.6, 1.05, 0); st.rotation.z = -s * 0.1; bk.add(st); } const bar = mesh(cyl(0.05, 0.05, 1.42, 12), teak(), 0, 1.2, 0); bar.rotation.z = Math.PI / 2; bk.add(bar);
    bk.add(mesh(once('bw2', () => new THREE.CircleGeometry(0.56, 30).rotateX(-Math.PI / 2)), mat(0x9fd8c4, { r: 0.05, e: 0x3f8f78, ei: 0.25 }), 0, 0.72, 0, false));
    const bowl = mesh(lathe('ladleb', [[0.01, 0.02], [0.16, 0.02], [0.25, 0.1], [0.29, 0.24], [0.265, 0.24], [0.22, 0.12], [0.01, 0.07]], 28), teak(), 0.95, 0.56, 0.12); bowl.rotation.z = 0.05; g.add(bowl);
    const st = new THREE.Group(); st.position.set(1.05, 0, 0.25); st.rotation.y = 0.3; g.add(st); for (let i = 0; i < 4; i++) st.add(mesh(rbox(0.98, 0.09, 0.145, 0.035), teak(), 0, 0.5, -0.24 + i * 0.16)); for (const s of [-1, 1]) { const l = mesh(rbox(0.09, 0.48, 0.56, 0.03), teak(), s * 0.36, 0.23, 0); l.rotation.z = s * 0.1; st.add(l); } st.add(mesh(rbox(0.7, 0.08, 0.08, 0.025), teak(), 0, 0.24, 0));
    return { g, w: 2.3, d: 1.5, h: 1.2, kind: 'bucket', react() { tween(0.5, k => { bk.rotation.z = 0.16 * Math.sin(k * 16) * (1 - k); bk.position.y = 0.12 * Math.sin(k * Math.PI); }); } }; };
  // turned bottles: a pump bottle, a tall one with a glass ball, a flask with a cork, a jar of bath salt
  B.bottles = (r) => {
    const g = new THREE.Group(), n = 3, cols = [0x7fc0dc, 0xf2a9bd, 0x8fcfb6, 0xe9b878], parts = [], k0 = Math.floor(r() * 4);
    const label = (b, R, y, h) => { const l = mesh(once('lab' + R + h, () => new THREE.CylinderGeometry(R, R, h, 24, 1, true, -0.9, 1.8)), mat(0xfbf5ea, { r: 0.8 }), 0, y, 0, false); b.add(l); const s = mesh(once('las' + R, () => new THREE.CylinderGeometry(R + 0.003, R + 0.003, 0.025, 20, 1, true, -0.6, 1.2)), mat(0xb98a5a, { r: 0.8 }), 0, y + h * 0.2, 0, false); b.add(s); };
    const KIND = [
      (b, m) => { b.add(mesh(lathe('pumpb', [[0.01, 0], [0.2, 0], [0.235, 0.04], [0.235, 0.4], [0.225, 0.58], [0.16, 0.7], [0.085, 0.76], [0.08, 0.82]], 30), m)); label(b, 0.24, 0.3, 0.26); b.add(mesh(cyl(0.095, 0.095, 0.1, 20), brass, 0, 0.85, 0, false), mesh(cyl(0.022, 0.022, 0.16, 8), brass, 0, 0.97, 0, false), mesh(cyl(0.06, 0.05, 0.05, 16), brass, 0, 1.06, 0, false)); const nz = mesh(cyl(0.02, 0.026, 0.2, 8), brass, 0, 1.055, 0.1, false); nz.rotation.x = Math.PI / 2 + 0.12; b.add(nz); },
      (b, m) => { b.add(mesh(lathe('tallb', [[0.01, 0], [0.15, 0], [0.18, 0.05], [0.18, 0.6], [0.14, 0.84], [0.06, 0.98], [0.055, 1.12], [0.075, 1.14]], 28), m)); label(b, 0.186, 0.38, 0.34); const s = mesh(sphere(16), glassM(0xf8e6ee), 0, 1.23, 0, false); s.scale.setScalar(0.1); b.add(s); },
      (b, m) => { b.add(mesh(lathe('flask', [[0.01, 0], [0.2, 0], [0.29, 0.08], [0.31, 0.22], [0.25, 0.4], [0.1, 0.5], [0.075, 0.62], [0.09, 0.64]], 30), m)); b.add(mesh(cyl(0.075, 0.062, 0.14, 14), mat(0xc79a68, { r: 0.95 }), 0, 0.69, 0, false)); const s = mesh(once('twine', () => new THREE.TorusGeometry(0.095, 0.016, 6, 20).rotateX(Math.PI / 2)), mat(0xe7d6b8, { r: 1 }), 0, 0.53, 0, false); b.add(s); },
      (b, m) => { b.add(mesh(lathe('jar', [[0.01, 0], [0.2, 0], [0.25, 0.05], [0.255, 0.28], [0.22, 0.36], [0.21, 0.4]], 30), m)); b.add(mesh(lathe('jarlid', [[0.235, 0.385], [0.24, 0.43], [0.16, 0.48], [0.035, 0.5], [0.03, 0.54], [0.06, 0.58], [0.04, 0.63], [0.005, 0.64]], 26), pale())); label(b, 0.262, 0.17, 0.15); } ];
    const AT = [[-0.38, -0.05], [0.12, -0.12], [0.5, 0.12]]; for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.position.set(AT[i][0] + (r() - 0.5) * 0.06, 0, AT[i][1] + (r() - 0.5) * 0.08); b.rotation.y = (r() - 0.5) * 0.8; b.scale.setScalar(1 + r() * 0.12); KIND[(k0 + i) % 4](b, glassM(cols[(k0 * 3 + i) % 4])); g.add(b); parts.push(b); }
    return { g, w: 1.6, d: 0.8, h: 1.4, kind: 'bottles', react() { parts.forEach((b, i) => tween(0.4, k => { const t = k * 1.3 - i * 0.12; b.position.y = t > 0 ? 0.3 * Math.sin(Math.min(1, t) * Math.PI) : 0; })); } }; };
  // a rolled towel, its layers wound up at the ends (it lies along x)
  B.roll = (c, len = 0.75, R = 0.2) => { const g = new THREE.Group(), T = once('spiral', () => { const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 128, 128); q.strokeStyle = 'rgba(60,30,40,.55)'; q.lineWidth = 3.4; q.beginPath(); for (let a = 0; a < 26; a += 0.1) q.lineTo(64 + Math.cos(a) * (3 + a * 2.3), 64 + Math.sin(a) * (3 + a * 2.3)); q.stroke(); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; });
    const body = mesh(once('roll' + len + R, () => { const l = new THREE.LatheGeometry([[R * 0.9, -len / 2], [R, -len / 2 + 0.03], [R * 1.02, 0], [R, len / 2 - 0.03], [R * 0.9, len / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 26), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.10 * (((a + 3.1416) / 6.2832) % 1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.95); } l.rotateZ(Math.PI / 2); l.computeVertexNormals(); return l; }), clothM(c)); g.add(body);
    const em = once('rolle' + c, () => new THREE.MeshStandardMaterial({ color: c, map: T, roughness: 1 })); for (const s of [-1, 1]) { const e = mesh(once('rend' + R, () => new THREE.CircleGeometry(R * 0.97, 24)), em, s * (len / 2 - 0.006), 0, 0, false); e.rotation.y = s * Math.PI / 2; g.add(e); } return g; };
  // a woven basket: willow over and under upright rods, a plaited rim, two loops for the hands
  B.basket = (R0, R1, h) => { const g = new THREE.Group(), wil = once('willow', () => { const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'), z = rngOf(9205); q.fillStyle = '#6b4a2c'; q.fillRect(0, 0, 128, 128); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = i * 32 + (j % 2) * 16, y = j * 16, v = 0.85 + z() * 0.2; for (const o of [0, -128]) { const d = q.createLinearGradient(0, y, 0, y + 15); d.addColorStop(0, `rgb(${150 * v},${108 * v},${66 * v})`); d.addColorStop(0.4, `rgb(${232 * v},${190 * v},${134 * v})`); d.addColorStop(1, `rgb(${120 * v},${82 * v},${48 * v})`); q.fillStyle = d; q.beginPath(); q.ellipse(x + 16 + o, y + 8, 17, 7.6, 0, 0, 6.3); q.fill(); } } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 2.4); t.anisotropy = 4; return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.85, side: THREE.DoubleSide }); });
    g.add(mesh(latheS(['bsk', R0, R1, h].join(), [[R0, 0], [(R0 + R1) / 2 + 0.05, h * 0.5], [R1, h]], 32), wil)); g.add(mesh(cyl(R0, R0, 0.04, 24), wil, 0, 0.03, 0, false)); const lin = mesh(latheS(['bskl', R1, h].join(), [[0.01, h * 0.55], [R1 * 0.9, h * 0.6], [R1 * 0.97, h], [R1 * 1.07, h + 0.03], [R1 * 1.1, h - 0.03], [R1 * 1.09, h - h * 0.2]], 40), clothM(0xf8efe4), 0, 0, 0); lin.material = once('linen', () => { const m = mat(0xf8efe4, { r: 1 }).clone(); m.side = THREE.DoubleSide; return m; }); g.add(lin);
    for (const s of [-1, 1]) { const l = mesh(once('bskh', () => new THREE.TorusGeometry(0.15, 0.032, 8, 18, Math.PI)), once('bskhm', () => new THREE.MeshStandardMaterial({ color: 0xc08e58, roughness: 0.8 })), s * R1 * 1.06, h - 0.04, 0); l.rotation.y = Math.PI / 2; g.add(l); } return g; };
  // the round tub on two steps of the same stone (its front is +z)
  B.tub = (r) => {
    const g = new THREE.Group(), R = 3.4, H = 1.75, STEP = 0.52, PR = R + 0.85, E = 0.74;
    const enamel = once('enamel', () => new THREE.MeshStandardMaterial({ color: 0xfaf1e4, roughness: 0.16 }));
    const nose = (k, R1, y0, h) => { const m = mesh(latheS(k, [[0.01, h], [R1 - 0.1, h], [R1 - 0.045, h - 0.012], [R1 - 0.012, h - 0.045], [R1, h - 0.09], [R1 - 0.012, h - 0.13], [R1 - 0.05, h - 0.15], [R1 - 0.05, 0]].reverse(), 72), stone(), 0, y0, 0); m.scale.set(1, 1, E); return m; };
    g.add(nose('step1', PR, 0, 0.26), nose('step2', PR - 0.42, 0.26, 0.26));
    // small mint tiles let into the upper step's face
    { const n = 96, tl = once('mosaic', () => { const parts = [], b = new THREE.BoxGeometry(0.2, 0.1, 0.03); for (let i = 0; i < n; i++) { const a = i / n * 6.28318, x = Math.cos(a) * (PR - 0.462), z = Math.sin(a) * (PR - 0.462) * E, nx = Math.cos(a) * E, nz = Math.sin(a); parts.push([b, TR(x, 0.33, z, 0, Math.atan2(nx, nz), 0)]); } return join(parts); }); g.add(mesh(tl, mat(0x8fc9b4, { r: 0.18 }), 0, 0, 0, false)); }
    const t = new THREE.Group(); t.position.y = STEP; g.add(t);
    const body = mesh(once('tubB', () => { const pr = [[0.01, 0.02], [R * 0.80, 0.02], [R * 0.84, 0.05], [R * 0.865, 0.14], [R * 0.86, 0.2], [R * 0.875, 0.26], [R * 0.915, 0.6], [R * 0.935, 1.0], [R * 0.94, H - 0.36], [R * 0.95, H - 0.26], [R * 0.985, H - 0.2], [R, H - 0.12], [R * 0.995, H - 0.04], [R * 0.975, H + 0.01], [R * 0.945, H + 0.02], [R * 0.915, H - 0.01], [R * 0.895, H - 0.08], [R * 0.885, H - 0.2], [R * 0.86, H * 0.5], [R * 0.8, 0.28], [0.01, 0.24]];
      const n = 48, seg = 4, l = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), n * seg), p = l.attributes.position;      // (its wall is reeded all round, soft upright folds, under the rolled rim)
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(x, z), a = Math.atan2(z, x), out = rr > R * 0.86 && y > 0.22 && y < H - 0.3 ? 1 : 0, k = 1 - 0.014 * out * Math.pow(Math.abs(Math.sin(a * n / 2)), 6) + 0.006 * out; p.setX(i, x * k); p.setZ(i, z * k * E); } l.computeVertexNormals();
      { const nn = l.attributes.normal, rows = pr.length, last = n * seg; for (let j = 0; j < rows; j++) for (const c of [0, 1, 2]) nn.setComponent(last * rows + j, c, nn.getComponent(j, c)); } return l; }), enamel); t.add(body);
    { const b = mesh(once('tubring', () => new THREE.TorusGeometry(R * 0.868, 0.045, 10, 96).rotateX(Math.PI / 2)), brass, 0, 0.17, 0, false); b.scale.z = E; t.add(b); }
    const water = mesh(once('tubW2', () => new THREE.RingGeometry(0.001, R * 0.885, 64, 6).rotateX(-Math.PI / 2)), waterM(), 0, H - 0.3, 0, false); water.scale.z = E; water.receiveShadow = true; t.add(water);
    // foam: drifts of bubbles of every size
    const foam = new THREE.Group(); t.add(foam);
    { const q = rngOf(77), L = [], IS = [[-1.9, 0.7, 0.85], [-1.1, 1.5, 0.6], [0.2, 1.75, 0.7], [1.7, 1.15, 0.9], [2.35, 0.1, 0.55], [-2.3, -0.5, 0.6], [-0.6, -0.2, 0.42], [1.0, 0.45, 0.35]];
      for (const [x, z, s] of IS) for (let i = 0, n = Math.floor(46 * s); i < n; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * s, k = 1 - d / s, b = 0.05 + (0.04 + 0.16 * k) * q() + 0.07 * k; const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d * 0.8; if (Math.hypot(X, Z) > R * 0.86) continue; L.push([X, H - 0.31 + b * 0.12 + k * 0.10 * q(), Z * E, b]); }
      const im = new THREE.InstancedMesh(once('foamb', () => new THREE.SphereGeometry(1, 10, 6, 0, 6.2832, 0, 1.75)), once('foamm', () => new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.28, emissive: 0xd8f0e8, emissiveIntensity: 0.34 })), L.length); L.forEach(([x, y, z, b], i) => im.setMatrixAt(i, TR(x, y, z, 0, 0, 0, b))); im.receiveShadow = true; im.frustumCulled = false; foam.add(im); }
    // the filler: two brass pillars and an arch, standing on the step on the window's side; water falling from it
    { const F = new THREE.Group(); F.position.set(0.9, -0.26, -R * E - 0.22); t.add(F); const tube = (pts, rad, n = 30) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, rad, 12), brass);
      F.add(tube([[0, 0, 0], [0, 1.6, 0], [0, 2.5, 0.02], [0, 2.88, 0.22], [0, 2.95, 0.6], [0, 2.8, 0.92], [0, 2.62, 0.98]], 0.075), mesh(cyl(0.2, 0.24, 0.09, 24), brass, 0, 0.045, 0), mesh(cyl(0.12, 0.12, 0.14, 20), brass, 0, 2.05, 0)); { const n = mesh(cyl(0.1, 0.09, 0.1, 18), brass, 0, 2.6, 0.98, false); F.add(n); }
      for (const s of [-1, 1]) { const arm = mesh(cyl(0.045, 0.045, 0.36, 12), brass, s * 0.2, 2.05, 0, false); arm.rotation.z = Math.PI / 2; F.add(arm); const wh = new THREE.Group(); wh.position.set(s * 0.42, 2.05, 0); wh.rotation.set(0.4 * s, 0, 0); for (let k = 0; k < 2; k++) { const c = mesh(cyl(0.028, 0.028, 0.34, 10), brass, 0, 0, 0, false); c.rotation.x = k * Math.PI / 2; wh.add(c); } const cap = mesh(sphere(14), pale(), s * 0.03, 0, 0, false); cap.scale.setScalar(0.075); wh.add(cap); F.add(wh); }
      const fall = mesh(once('fall', () => new THREE.CylinderGeometry(0.055, 0.075, 1, 14, 8, true).translate(0, -0.5, 0)), once('fallm', () => { const m = new THREE.MeshStandardMaterial({ color: 0xd9f5ec, roughness: 0.05, transparent: true, opacity: 0.55, emissive: 0x9fdcc8, emissiveIntensity: 0.35, depthWrite: false }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = POOLU.t; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position.y * 9.0 + uT * 13.0 + position.x * 20.0; transformed.xz *= 1.0 + 0.12 * sin(position.y * 14.0 + uT * 16.0);');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.45) * smoothstep(0.55, 1.0, sin(vF));'); }; m.customProgramCacheKey = () => 'fall'; return m; }), 0, 2.56, 0.98, false); fall.scale.y = 2.56 - 0.26 - (H - 0.3); F.add(fall); }
    const tw = B.towels(rngOf(3), 2); tw.g.position.set(-R * 0.62, H - 0.0, -R * 0.46); tw.g.rotation.y = 0.62; tw.g.scale.setScalar(0.95); t.add(tw.g);
    // one towel hanging over the rim toward the way
    { const cl = mesh(once('hang', () => { const w = 1.25, nx = 26, ny = 30, h = new THREE.PlaneGeometry(1, 1, nx, ny), p = h.attributes.position, u = h.attributes.uv; const L = 2.0;
        for (let i = 0; i < p.count; i++) { const a = p.getX(i), s = (0.5 - p.getY(i)) * L, inn = 0.5; let y, z; if (s < inn) { y = -(inn - s); z = -0.2; } else if (s < inn + 0.5) { const q = (s - inn) / 0.5 * Math.PI; y = 0.13 * Math.sin(q); z = -0.2 * Math.cos(q); } else { y = -(s - inn - 0.5); z = 0.2 - (s - inn - 0.5) * 0.06; }
          const d = clamp(-y, 0, 2), f = 0.045 * Math.sin(a * 17 + 1) * d + 0.03 * Math.sin(a * 7) * d; p.setXYZ(i, a * w * (1 - 0.05 * d) + 0.02 * Math.sin(d * 6), y + (z > 0.1 ? 0.03 * Math.sin(a * 9) * d : 0), z + f); u.setXY(i, a * 1.5, s * 1.2); } h.computeVertexNormals(); return h; }), once('hangm', () => { const m = clothM(0xf0a9bd).clone(); m.side = THREE.DoubleSide; m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => ''; return m; }));
      const a = 1.95, rr = R * 0.955; cl.position.set(Math.cos(a) * rr, H + 0.03, Math.sin(a) * rr * E); cl.rotation.y = Math.atan2(Math.cos(a) * E, Math.sin(a)); t.add(cl); }
    const bun = B.bunny(); bun.g.position.set(R * 0.72, H - 0.02, -R * 0.42); bun.g.rotation.y = -0.6; bun.g.scale.setScalar(0.85); t.add(bun.g);
    // on the steps: bottles, a candle
    { const bt = B.bottles(rngOf(11)); bt.g.position.set(-R * 0.86, 0.0, R * E * 0.62); bt.g.rotation.y = -0.7; bt.g.scale.setScalar(0.62); g.add(bt.g); bt.g.position.y = STEP; const a = 2.45; bt.g.position.set(Math.cos(a) * (PR - 0.62), 0.26, Math.sin(a) * (PR - 0.62) * E); bt.g.position.y = STEP; bt.g.scale.setScalar(0.5); }
    return { g, w: PR * 2 + 0.2, d: PR * 1.48 + 0.2, h: STEP + H + 1.5, kind: 'tub', react() { tween(1.1, k => { POOLU.k.value = Math.sin(k * Math.PI) * (1 - k); foam.position.y = 0.05 * Math.sin(k * 20) * (1 - k); }); } }; };
  return B;
}

// ---------------------------------------------------------------- steam: soft banks rising off the tub and lying along the floor
let SM = null; known(() => SM);
export function steamBuild(K) {      // K: { keep, Y, tub: {x, z}, mid: [{x, z, beat}], low }
  const r = rngOf(9203), n = K.low ? 16 : 34, c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 26, X = 64 + Math.cos(a) * d, Yy = 64 + Math.sin(a) * d, R = 16 + r() * 22, q = x.createRadialGradient(X, Yy, 0, X, Yy, R); q.addColorStop(0, 'rgba(255,255,255,.11)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n), S = [];
  for (let i = 0; i < n; i++) { const tub = i < n * 0.55 && K.tub, m = K.mid[Math.floor(r() * K.mid.length)] || { x: 0, z: 0 }, a = r() * 6.28, d = tub ? Math.sqrt(r()) * 2.8 : 3 + r() * 6; S.push(tub ? { x: K.tub.x + Math.cos(a) * d, z: K.tub.z + Math.sin(a) * d, y0: 2.2, up: 2.6, s: 2.6 + r() * 2, ph: r(), sp: 0.1 + r() * 0.07, a: 0.55 } : { x: m.x + Math.cos(a) * d, z: m.z + Math.sin(a) * d, y0: 0.3, up: 0.5, s: 4 + r() * 3, ph: r(), sp: 0.05 + r() * 0.04, a: 0.26 }); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1));
  const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: 0xffffff, size: 1, transparent: true, depthWrite: false, opacity: 1 });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS, aA; varying float vA;').replace('gl_PointSize = size;', 'gl_PointSize = size * aS; vA = aA;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\n diffuseColor.a *= vA;'); };
  m.customProgramCacheKey = () => 'steam'; const o = new THREE.Points(g, m); o.frustumCulled = false; K.keep(o); SM = { o, S, pos, sz, al, m, Y: K.Y }; return o;
}
// every frame of the bath: k = the planet's nearness 0..1, cr = the cracks [{ x, z, S, on }]
export function bathZoneUpdate(t, k, cr) {
  POOLU.t.value = t; BATHU.red.value = k;
  for (let i = 0; i < NC; i++) { const c = cr[i], v = BATHU.cracks.value[i]; if (c) v.set(c.x, c.z, c.S * c.on, i * 3.7); else v.z = 0; }
  if (SM) { SM.S.forEach((s, i) => { const u = (s.ph + t * s.sp) % 1; SM.pos[i * 3] = s.x + Math.sin(t * 0.3 + i) * 0.5; SM.pos[i * 3 + 1] = SM.Y + s.y0 + s.up * u; SM.pos[i * 3 + 2] = s.z + Math.cos(t * 0.24 + i * 2) * 0.5; SM.sz[i] = s.s * (0.7 + 0.6 * u); SM.al[i] = s.a * Math.sin(u * Math.PI); }); for (const a of ['position', 'aS', 'aA']) SM.o.geometry.attributes[a].needsUpdate = true; SM.m.color.setRGB(1, 1 - 0.35 * k, 1 - 0.38 * k); }
}
// the lower wall's tiles: small upright glazed ones, hand-cut, each a little different
let ZEL = null; export const wallTiles = () => ZEL || (ZEL = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rngOf(9204), nx = 8, ny = 4, w = 64, h = 128; g.fillStyle = '#6f9486'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * w + 2, y = j * h + 2, W = w - 4, Hh = h - 4, v = r(), l = 200 + v * 40, q = g.createLinearGradient(x, y, x + W * (0.3 + r()), y + Hh); q.addColorStop(0, `rgb(${l * 0.84},${l * 1.02},${l * 0.94})`); q.addColorStop(0.5, `rgb(${l * 0.72},${l * 0.93},${l * 0.84})`); q.addColorStop(1, `rgb(${l * 0.66},${l * 0.86},${l * 0.78})`); g.fillStyle = q; g.fillRect(x, y, W, Hh);
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 1, y + 1, W - 2, 3); g.fillRect(x + 1, y + 1, 2, Hh - 2); g.fillStyle = 'rgba(30,70,60,.28)'; g.fillRect(x + 1, y + Hh - 4, W - 2, 3); g.fillRect(x + W - 3, y + 2, 2, Hh - 4); const s = g.createLinearGradient(x, y + Hh * 0.1, x + W, y + Hh * 0.45); s.addColorStop(0.3, 'rgba(255,255,255,0)'); s.addColorStop(0.5, `rgba(255,255,255,${0.12 + r() * 0.3})`); s.addColorStop(0.7, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x + 3, y + 4, W - 6, Hh - 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })());
// (what changes here while the level plays: put back after a fall, rewind.js)
held([BATHU]);
