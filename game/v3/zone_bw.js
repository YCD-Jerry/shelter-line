// The black-and-white wood (bars 59 to 62): an old road of cracked flagstones after rain, running through a wood of
// bare black trees to a thin light on the horizon. The puddles hold the bright broken clouds, the trees and the boxes
// of light, upside down (the mirrored copies really hang under the road, seen where the water lies).
// world.js calls: roadBuild(ctx) in realitySet, roadUpdate(beat, head) every frame.
import * as THREE from 'three';
import { held, known } from './rewind.js';

const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ROAD_PAL = { sun: [0xffffff, 2.3, 22, 20], hs: 0xf0f0f0, hg: 0x4a4a4a, hi: 0.95, bg: 0xd2d2d0, bloom: 0.85, aces: 0.35, sat: 1.0, fog: [20, 82] };

// ------------------------------------------------------------------ the trees: thick, crooked, few twigs, blunt ends
function crookedTree(r, H) {
  const pos = [], idx = [], tips = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (p0, dir0, len, R0, R1, sides, segs, depth) => {
    let p = p0.clone(), d = dir0.clone().normalize(), base = pos.length / 3; const pts = [], X = V(0, 0, 0), Z = V(0, 0, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, foot = depth === 0 ? 1 + 0.5 * Math.exp(-t * 8) : 1, R = (R0 + (R1 - R0) * t) * foot;
      X.set(1, 0, 0); if (Math.abs(d.x) > 0.8) X.set(0, 0, 1); Z.crossVectors(d, X).normalize(); X.crossVectors(Z, d).normalize();
      for (let k = 0; k < sides; k++) { const a = k / sides * 6.2832, f = R * (1 + (depth === 0 ? 0.16 * Math.sin(a * 3 + p0.x + t * 2) * (0.4 + Math.exp(-t * 5)) : 0)); pos.push(p.x + (X.x * Math.cos(a) + Z.x * Math.sin(a)) * f, p.y + (X.y * Math.cos(a) + Z.y * Math.sin(a)) * f, p.z + (X.z * Math.cos(a) + Z.z * Math.sin(a)) * f); }
      if (i) for (let k = 0; k < sides; k++) { const a = base + (i - 1) * sides + k, b = base + (i - 1) * sides + (k + 1) % sides; idx.push(a, a + sides, b, b, a + sides, b + sides); }
      pts.push({ p: p.clone(), d: d.clone(), R });
      if (i < segs) { p = p.clone().addScaledVector(d, len / segs); d.add(V((r() - 0.5) * 0.5, (r() - 0.35) * 0.22, (r() - 0.5) * 0.5).multiplyScalar(depth === 0 ? 0.35 : 1)).normalize(); }
    }
    const e = pts[segs], c = pos.length / 3; pos.push(e.p.x + e.d.x * R1 * 0.6, e.p.y + e.d.y * R1 * 0.6, e.p.z + e.d.z * R1 * 0.6);
    for (let k = 0; k < sides; k++) idx.push(base + segs * sides + k, c, base + segs * sides + (k + 1) % sides);
    return pts;
  };
  const fork = (pt, R, len, depth) => {
    const n = depth === 1 ? 2 + Math.floor(r() * 2) : 2, a0 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * 6.283 + (r() - 0.5) * 0.8, tl = depth === 1 ? 0.42 + r() * 0.35 : 0.5 + r() * 0.45, X = V(Math.cos(a), 0, Math.sin(a)), d = pt.d.clone().multiplyScalar(Math.cos(tl)).addScaledVector(X, Math.sin(tl)); d.y = Math.max(d.y, 0.12);
      const L = len * (0.75 + r() * 0.5), pts = limb(pt.p, d, L, R * (depth === 1 ? 0.72 : 0.62), R * 0.3, [0, 6, 5, 4, 3][depth], [0, 5, 4, 3, 2][depth], depth);
      if (depth >= 3) { tips.push(pts[pts.length - 1].p); if (depth === 4) continue; }
      if (depth < 4) { fork(pts[pts.length - 1], R * 0.42, L * 0.62, depth + 1); if (depth < 3 && r() < 0.75) fork({ ...pts[Math.floor(pts.length / 2)] }, R * 0.36, L * 0.5, Math.min(4, depth + 2)); }
    }
  };
  const tr = limb(V(0, -0.04, 0), V((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3), H * 0.38, H * 0.045, H * 0.03, 9, 7, 0);
  fork(tr[7], H * 0.032, H * 0.3, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return { geo: g, tips };
}
// dry stalks and thorn at the road's edge, one tuft
function thornGeo(r) {
  const pos = [], v = (a) => pos.push(...a);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.4, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.5 + r() * 0.75, lx = Math.cos(a) * h * (0.15 + r() * 0.5), lz = Math.sin(a) * h * (0.15 + r() * 0.5), w = 0.022 + r() * 0.02;
    const T = [x + lx, h, z + lz], M = [x + lx * 0.35, h * 0.55, z + lz * 0.35];
    for (let k = 0; k < 3; k++) { const p = k * 2.094, q = p + 2.094; v([x + Math.cos(p) * w, 0, z + Math.sin(p) * w]); v(T); v([x + Math.cos(q) * w, 0, z + Math.sin(q) * w]); }
    const b = a + 1.2 + r() * 2, l = h * 0.4; for (let k = 0; k < 2; k++) { v([M[0], M[1] - w, M[2]]); v([M[0] + Math.cos(b + k * 2.4) * l, M[1] + l * 0.7, M[2] + Math.sin(b + k * 2.4) * l]); v([M[0], M[1] + w, M[2]]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------ the road
let S = null;
const LEN = 24;
export function roadBuild({ solids, keep, posAt, midline, PX, PZ, clearView, fits, boxes, beatNear, Y, BW, DUSK, W, low, distTo }) {
  const r = rngOf(5901), a = posAt(BW), b = posAt(DUSK), L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, sum = new Float32Array(LEN), n = new Float32Array(LEN);
  // the middle of the road: the way's own wander, smoothed, with straight road before and after it
  for (let q = BW; q <= DUSK; q += 0.05) { const p = posAt(q), u = (p.x - a.x) * ux + (p.z - a.z) * uz, i = clamp(Math.round(u / L * (LEN - 1)), 0, LEN - 1); sum[i] += -(p.x - a.x) * uz + (p.z - a.z) * ux; n[i]++; }
  let mid = sum.map((s, i) => n[i] ? s / n[i] : 0); for (let k = 0; k < 2; k++) mid = mid.map((m, i) => (mid[Math.max(0, i - 1)] + 2 * m + mid[Math.min(LEN - 1, i + 1)]) / 4);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, transparent: true }), U = { uRT: W.t, uRip: W.rip, uAx: { value: new THREE.Vector4(a.x, a.z, ux, uz) }, uRL: { value: L }, uMid: { value: mid }, uFar: { value: new THREE.Vector2(0, 0) } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRw; uniform float uRT, uRL; uniform vec4 uRip[12]; uniform vec4 uAx; uniform float uMid[${LEN}]; uniform vec2 uFar; float rPud, rWet;
      float rh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec2 rh2(vec2 p) { return vec2(rh(p), rh(p + 17.3)); }
      float rn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
      float rf(vec2 p) { return 0.5 * rn(p) + 0.27 * rn(p * 2.03 + 1.7) + 0.15 * rn(p * 4.1 - 3.1) + 0.08 * rn(p * 8.3 + 5.3); }
      vec2 roadUV(vec2 p) { vec2 d = p - uAx.xy; float u = dot(d, uAx.zw), v = -d.x * uAx.w + d.y * uAx.z, s = clamp(u / uRL * ${LEN - 1}.0, 0.0, ${LEN - 1}.0 - 0.001); int i = int(s); return vec2(u, v - mix(uMid[i], uMid[i + 1], fract(s))); }
      // flagstones: distance to the joints, and which stone
      vec3 flag(vec2 p) { vec2 g = floor(p), f = fract(p), mr, id; float md = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j), q = o + rh2(g + o) * 0.8 + 0.1 - f; float d = dot(q, q); if (d < md) { md = d; mr = q; id = g + o; } }
        float e = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j), q = o + rh2(g + o) * 0.8 + 0.1 - f; if (dot(mr - q, mr - q) > 1e-4) e = min(e, dot(0.5 * (mr + q), normalize(q - mr))); } return vec3(e, id); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vRw.xz, uv = roadUV(p); float av = abs(uv.y), wob = rn(p * 0.45) * 1.6 + rn(p * 1.7) * 0.5, road = 1.0 - smoothstep(6.2, 7.0, av - wob + 1.0), far = length(cameraPosition.xz - p), fade = 1.0 - smoothstep(22.0, 48.0, far);
        vec3 fl = flag(vec2(uv.x * 0.62, uv.y * 0.78)); float gap = smoothstep(0.02, 0.075, fl.x + (rn(p * 5.0) - 0.5) * 0.03), st = rh(fl.yz), gr = rf(p * 2.6);
        float stone = (0.115 + 0.085 * st) * (0.72 + 0.5 * gr) * mix(1.0, mix(0.22, 1.0, gap), fade); stone += 0.035 * smoothstep(0.10, 0.075, fl.x) * smoothstep(0.03, 0.075, fl.x) * fade;
        float earth = 0.040 + 0.030 * rf(p * 0.7) + 0.05 * smoothstep(0.55, 0.8, rf(p * vec2(1.9, 2.3) + 7.0)) * fade;
        float low = rf(p * 0.16 + 3.0) + 0.10 * (1.0 - smoothstep(0.0, 6.0, av)) - 0.05 * gap - st * 0.05;           // the water finds the low places
        rPud = smoothstep(0.555, 0.60, low) * road; rWet = smoothstep(0.42, 0.56, low) * road;
        diffuseColor.rgb = vec3(mix(earth, stone * (1.0 - 0.45 * rWet), road)); diffuseColor.a = 1.0 - 0.5 * rPud; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.32, rWet);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p = vRw.xz, gr = vec2(rn(p * 2.3 + uRT * 0.35) - 0.5, rn(p * 2.3 - uRT * 0.31 + 9.0) - 0.5) * 0.02; float ring = 0.0;
        for (int i = 0; i < 12; i++) { vec4 R = uRip[i]; float age = uRT - R.z; if (age < 0.0 || age > 2.2) continue; vec2 dv = p - R.xy; float d = length(dv), wd = 0.10 + age * 0.05, k = exp(-age * 1.7) * R.w, q1 = (d - 0.3 - age * 5.2) / wd, q2 = (d - 0.2 - age * 3.4) / wd, r1 = exp(-q1 * q1), r2 = exp(-q2 * q2) * 0.55; ring += (r1 + r2) * k; gr += dv / max(d, 0.05) * (r1 * q1 + r2 * q2) * 0.10 * k; }
        vec3 V = normalize(cameraPosition - vRw), R = reflect(-V, normalize(vec3(gr.x, 1.0, gr.y)));
        // the sky it holds: high broken clouds, bright where they are thin, moving
        vec2 q = p * 0.35 + R.xz * (46.0 / max(R.y, 0.25)); q = vec2(dot(q, uAx.zw), dot(q, vec2(-uAx.w, uAx.z))) * vec2(0.030, 0.052) + vec2(uRT * 0.012, 0.0);
        float c = rf(q + rf(q * 1.7 + 4.0) * 0.55), cl = smoothstep(0.34, 0.66, c), rim = smoothstep(0.05, 0.0, abs(c - 0.52));
        float sky = mix(0.16, 0.95, cl) + rim * 0.12;
        // and the light at the end of the road, drawn out down the water toward the eye
        vec2 tf = uFar - cameraPosition.xz, tp = p - cameraPosition.xz; float side = abs(tf.x * tp.y - tf.y * tp.x) / max(length(tf), 0.1) + gr.x * 40.0 + gr.y * 25.0, beam = exp(-side * side * 1.6) + 0.22 * exp(-abs(side) * 0.9);
        sky += beam * 1.7;
        float fr = 0.42 + 0.58 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.0);
        totalEmissiveRadiance += vec3(sky * fr * rPud + sky * 0.10 * rWet * (1.0 - rPud) + beam * 0.10 * (1.0 - rPud));
        totalEmissiveRadiance += vec3(ring * mix(0.16, 1.0, max(rPud, rWet * 0.5))); }`); };
  m.customProgramCacheKey = () => 'wetroad';
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(340, 300).rotateX(-Math.PI / 2), m); pl.position.set(a.x + ux * L * 0.5, Y, a.z + uz * L * 0.5); pl.receiveShadow = true; pl.renderOrder = 1; keep(pl);

  // the trees: big ones in a loose avenue, leaning in a little; thin ones between and behind them, out into the haze
  const TV = Array.from({ length: 6 }, (_, k) => crookedTree(rngOf(6200 + k), 10)), byV = TV.map(() => []), lit = [], q = new THREE.Quaternion(), qy = new THREE.Quaternion(), ax = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sv = new THREE.Vector3();
  const plant = (x, z, H, bn, sd, lean, nb, big) => {
    const R = H * 0.055; if (!fits(x - R, x + R, z - R, z + R, { b0: bn - 6, b1: bn + 6, floor: false }) || !clearView(x, z, R + 0.1, H * 0.42, bn, 0, [], 4)) return false;
    if (!clearView(x, z, R, H * 0.6, bn, H * (big ? 0.2 : 0.26), [], 4)) return false;
    boxes.push({ x0: x - R, x1: x + R, z0: z - R, z1: z + R }); solids.round(x, z, R * 0.7, { y: Y, name: 'bare tree', fix: true }); const vi = Math.floor(r() * TV.length), s = H / 10;
    q.setFromAxisAngle(ax.set(PZ * -sd, 0, PX * sd), -lean).multiply(qy.setFromAxisAngle(up, r() * 6.28));
    const M = new THREE.Matrix4().compose(v.set(x, Y, z), q, sv.set(s, s, s)); byV[vi].push(M);
    const tips = TV[vi].tips.map(t => t.clone().applyMatrix4(M)).sort((a, b) => a.y - b.y); for (let i = 0; i < nb; i++) { const tp = tips[Math.floor(Math.pow(r(), 2.2) * tips.length)].clone(), Sz = (0.4 + r() * 0.45) * (big ? 1.35 : 0.9); if (tp.y - Y < 1.4 || distTo(tp.x, tp.z) < 2.6 || lit.some(o => Math.hypot(o.x - tp.x, o.y - tp.y, o.z - tp.z) < 1.7) || !clearView(tp.x, tp.z, Sz * 0.8, tp.y - Y + Sz, bn, 0, [], 4)) continue;
      lit.push({ x: tp.x, y: tp.y - Sz * 0.25, z: tp.z, S: Sz, red: r() < 0.21, ry: r() * 1.6, tilt: (r() - 0.5) * 0.9, lat: distTo(tp.x, tp.z), bn }); }
    return true; };
  let acc = 0, i = 0;
  const ms = midline.filter(o => o.beat > BW - 1 && o.beat < DUSK + 0.4);
  for (const o of ms) { if ((acc += 1) < 2.2) continue; acc = r() * 0.8; i++;
    for (const sd of [1, -1]) for (const [lat0, H0, big, p] of [[7.6, 13, 1, 0.85], [7.2, 6, 0, 0.7], [12.5, 9.5, 0, 0.9], [18, 14, 1, 0.75], [26, 12, 0, 0.7]]) { if (r() > p) continue;
      const lat = lat0 + (r() - 0.3) * 2.6, al = (r() - 0.5) * 4, x = o.x + PX * sd * lat + PZ * al, z = o.z + PZ * sd * lat - PX * al; if (distTo(x, z) < 4.2) continue;
      plant(x, z, H0 * (0.8 + r() * 0.45), beatNear(x, z), sd, 0.04 + r() * 0.12, lat0 < 10 ? 1 + Math.floor(r() * 3) : Math.floor(r() * 2.8), big); } }
  const bark = new THREE.MeshStandardMaterial({ color: 0x121213, roughness: 0.85 }), under = new THREE.MeshBasicMaterial({ color: 0x060606, side: THREE.DoubleSide }), flip = new THREE.Matrix4().makeTranslation(0, 2 * Y, 0).multiply(new THREE.Matrix4().makeScale(1, -1, 1)), F = new THREE.Matrix4(); let nT = 0;
  TV.forEach((t, vi) => { const list = byV[vi]; if (!list.length) return; nT += list.length; const im = new THREE.InstancedMesh(t.geo, bark, list.length), un = new THREE.InstancedMesh(t.geo, under, list.length);
    list.forEach((M, k) => { im.setMatrixAt(k, M); un.setMatrixAt(k, F.copy(flip).multiply(M)); }); im.castShadow = true; im.frustumCulled = un.frustumCulled = false; keep(im); if (!low) keep(un); });
  // the thorn along both edges, thick near the trees
  const th = []; for (const o of ms) for (const sd of [1, -1]) for (let k = 0, c = low ? 5 : 11; k < c; k++) { const lat = 5.4 + r() * r() * 9, al = (r() - 0.5) * 3, x = o.x + PX * sd * lat + PZ * al, z = o.z + PZ * sd * lat - PX * al; if (distTo(x, z) < 3.2 || Math.sin(x * 0.7) + Math.sin(z * 0.6 + 2) < -0.5) continue; const s = 0.6 + r() * 0.9; th.push(new THREE.Matrix4().compose(v.set(x, Y - 0.02, z), qy.setFromAxisAngle(up, r() * 6.28), sv.set(s, s * (0.7 + r() * 0.7), s))); }
  for (let k = 0; k < 3; k++) { const l = th.filter((_, j) => j % 3 === k), im = new THREE.InstancedMesh(thornGeo(rngOf(70 + k)), new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 1, side: THREE.DoubleSide }), l.length); l.forEach((M, j) => im.setMatrixAt(j, M)); im.frustumCulled = false; keep(im); }

  // the light at the end of the road: always as far off, the road leads to it (the film: a thread of white from the
  // horizon up out of sight), the lights of a town lying along the horizon at its foot
  const far = new THREE.Group(), bm = (w, o) => { const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: o } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uO; varying vec2 vU; void main() { float x = min(abs(vU.x - 0.5) * 2.0, 1.0); gl_FragColor = vec4(vec3(1.0), uO * pow(max(1.0 - x, 0.0), 2.2) * smoothstep(0.0, 0.03, vU.y)); }' }), h = new THREE.Mesh(new THREE.PlaneGeometry(w, 90).translate(0, 44, 0), mt); h.frustumCulled = false; h.renderOrder = 3; far.add(h); return mt; };
  const beams = [bm(1.5, 1.0), bm(11, 0.42)]; keep(far);
  S = { far, beams, U, a, ux, uz, L, Y, BW, DUSK };
  return { lit, trees: nT, thorn: th.length };
}
export function roadUpdate(beat, head, cam) {
  if (!S || !S.far.visible) return; const u = (head.x - S.a.x) * S.ux + (head.z - S.a.z) * S.uz, k = clamp((beat - S.BW - 0.2) / 1.2, 0, 1) * clamp((S.DUSK - 0.4 - beat) / 0.6, 0, 1);
  const x = S.a.x + S.ux * (u + 36), z = S.a.z + S.uz * (u + 36); S.far.position.set(x, S.Y, z); S.U.uFar.value.set(x, z);
  if (cam) S.far.rotation.y = Math.atan2(cam.x - x, cam.z - z); S.beams[0].uniforms.uO.value = k; S.beams[1].uniforms.uO.value = 0.42 * k;
}

// ------------------------------------------------------------------ the boxes of light: lanterns of thin paper, no lamp
// falls on them from outside (a red face never goes grey), brighter at the heart of each face and along its rounded edge,
// breathing slowly each in its own time; round every one a soft halo
export const BOXT = { value: 0 };
export function boxMat(red, size = 1) {
  const c = red ? 'vec3(1.0, 0.035, 0.07)' : 'vec3(1.0, 0.985, 0.96)', hot = red ? 'vec3(1.0, 0.075, 0.09)' : 'vec3(1.0)';
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff }); m.userData.uK = { value: 0 }; const uZ = { value: 1 / size };
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = BOXT; sh.uniforms.uK = m.userData.uK; sh.uniforms.uZ = uZ;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp, vBn; varying float vPh; uniform float uZ;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vBp = position * uZ; mat4 bm_ = modelMatrix;
      #ifdef USE_INSTANCING
        bm_ = bm_ * instanceMatrix;
      #endif
      vPh = fract(bm_[3].x * 0.137 + bm_[3].z * 0.211) * 6.2832; vBn = mat3(bm_) * normal;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp, vBn; varying float vPh; uniform float uT, uK;').replace('#include <opaque_fragment>', `
      { vec3 a = abs(vBp) * 2.0, n = normalize(vBn + 1e-5); float hi = max(a.x, max(a.y, a.z)), lo = min(a.x, min(a.y, a.z)), md = a.x + a.y + a.z - hi - lo;      // md: how near an edge of the face
        float heart = 1.0 - smoothstep(0.0, 1.05, length(vec2(md, lo))), rim = smoothstep(0.80, 0.97, md), br = 0.94 + 0.06 * sin(uT * 1.3 + vPh);
        float face = 0.90 + 0.10 * n.y + 0.06 * n.x;                                                                                          // (just enough between the faces to read as a cube)
        outgoingLight = mix(${c}, ${hot}, 0.55 * heart + 0.35 * rim) * (${red ? '1.15' : '0.82'} * face + 0.55 * heart + 0.45 * rim) * br * (1.0 + uK); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'lightbox' + (red ? 'r' : 'w'); return m;
}
export function boxHalo(n) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true, uniforms: { uH: { value: 800 }, uT: BOXT }, vertexShader: `#include <clipping_planes_pars_vertex>
    attribute float aS, aR; uniform float uH, uT; varying float vR, vK; void main() { vR = aR; vK = 0.92 + 0.08 * sin(uT * 1.3 + fract(position.x * 0.137 + position.z * 0.211) * 6.2832); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); mvPosition.z += aS * 0.9; gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aS < 0.02 ? 0.0 : min(projectionMatrix[1][1] * uH * 0.5 * aS * 5.2 / max(1.5, -mvPosition.z), 420.0);
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    varying float vR, vK; void main() {
    #include <clipping_planes_fragment>
    float d = clamp(length(gl_PointCoord - 0.5) * 2.0, 0.0, 1.0), a = 1.0 - d; gl_FragColor = vec4(mix(vec3(0.95, 0.97, 1.0) * 0.34, vec3(1.0, 0.03, 0.06) * 0.75, vR) * a * a * a * vK, 1.0); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.onBeforeRender = (rn) => { m.uniforms.uH.value = rn.domElement.height; }; return o;
}
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [S]); held([BOXT]);
