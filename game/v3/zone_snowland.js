// The snow country (bars 27.4 to 32): what lies round the cave's ice and the aurora's snowfield. One wide stretch of
// snow runs under both and on past every edge of their floors: level round the way, then drifts, then long white hills
// against the sky, a few firs far out on them. The snow is wind-carved, sparkles, holds blue in its hollows, and the
// aurora's light passes slowly over all of it.
// world.js calls: snowFinish(material) on the snow (a material that carries vWp, waveMat's place in the world),
// iceEdge(material, geometry, dist, b0, b1) on the cave's ice, snowLand(ctx) once, snowLandUpdate(beat, t, aur) every frame.
import * as THREE from 'three';
import { rockTex } from './zone_canyon.js';
import { held, known } from './rewind.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const U = { uSnT: { value: 0 }, uSnA: { value: 0 }, uSnGone: { value: 0 }, uSnTap: { value: new THREE.Vector4(0, 0, -99, 0) } };
const chain = (m, key, add) => { const pre = m.onBeforeCompile, own = pre !== THREE.Material.prototype.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = own ? (sh, r) => { pre.call(m, sh, r); add(sh); } : add; m.customProgramCacheKey = own ? () => pk.call(m) + key : () => key; return m; };

export function snowFinish(m) {
  return chain(m, 'snowland', (sh) => {
    Object.assign(sh.uniforms, U, { uSnR: { value: rockTex() } });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uSnR; uniform float uSnT, uSnA, uSnGone; uniform vec4 uSnTap;
      float snH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 snD = vec3(0.0), snE = vec3(0.0);
      { vec2 p = vWp.xz; vec4 a = texture2D(uSnR, p / 61.0), b = texture2D(uSnR, p.yx / 23.0 + 0.41), n = texture2D(uSnR, p / 7.3);
        if (uSnGone > 0.0 && n.b * 0.5 + a.b * 0.5 < uSnGone * 1.1 - 0.05 && vWp.y < -0.05) discard;       // (the far snow melts away at dawn, under the meadow)
        // wind has carved it: long low ridges bending with the ground, sharper where the snow is hard
        float w = (p.x * 0.81 + p.y * 0.58) * 2.1 + 9.0 * a.b + 5.0 * b.b, rip = 0.5 + 0.5 * sin(w), hard = smoothstep(0.44, 0.62, b.b); rip = mix(rip, rip * rip * (0.6 + 0.4 * rip), 0.7);
        float w2 = (p.x * 0.70 + p.y * 0.71) * 7.0 + 6.0 * b.b + 3.0 * n.b, fine = 0.5 + 0.5 * sin(w2);
        float hol = smoothstep(0.62, 0.36, a.b * 0.6 + b.b * 0.4);
        vec3 c = diffuseColor.rgb * mix(vec3(1.0), vec3(0.52, 0.66, 0.92), hol * 0.8);
        c *= (0.88 + 0.17 * rip * hard + 0.10 * (n.b - 0.5)) * (1.0 - 0.24 * uSnA);
        diffuseColor.rgb = c;
        float slope = cos(w) * (0.30 + 0.9 * hard) * 0.17 + cos(w2) * 0.035 * hard;
        snD = (viewMatrix * vec4(-vec3(0.81, 0.0, 0.58) * slope, 0.0)).xyz;
        // the aurora's light passing over the snow: broad bands, green to teal, violet at their edges, brighter where the snow stands up to it
        if (uSnA > 0.001) { float s = (p.x + p.y) * 0.0141, q = (p.x - p.y) * 0.0141;
          float v = texture2D(uSnR, vec2(q * 1.1 + uSnT * 0.012, s * 0.42 - uSnT * 0.007)).b, v2 = texture2D(uSnR, vec2(q * 2.3 - uSnT * 0.017, s * 0.7 + 0.37)).b, I = smoothstep(0.40, 0.72, v * 0.65 + v2 * 0.35);
          vec3 col = mix(vec3(0.10, 0.55, 0.62), vec3(0.16, 0.95, 0.46), smoothstep(0.35, 0.7, I)); col = mix(vec3(0.42, 0.22, 0.85), col, smoothstep(0.02, 0.34, I));
          float edge = clamp(0.62 + slope * 3.2 + 0.25 * rip * hard, 0.2, 1.3);
          snE += col * (0.02 + 0.42 * I * I) * edge * uSnA * diffuseColor.r;
          float ta = uSnT - uSnTap.z; if (ta >= 0.0 && ta < 3.0) { float d = length(p - uSnTap.xy), r = ta * 9.0, dr = (d - r) / (1.2 + ta); snE += vec3(0.30, 0.95, 0.66) * exp(-dr * dr) * exp(-ta * 1.5) * 0.30 * edge * uSnA; } }     // a tap: a ring of its light goes out over the snow
        // glints: single crystals that flash as the eye moves past
        float dist = length(vWp - cameraPosition), gk = smoothstep(60.0, 18.0, dist);
        if (gk > 0.0) { vec2 gc = floor(p * 5.0), gf = fract(p * 5.0) - 0.5; float h = snH(gc); vec3 V = normalize(cameraPosition - vWp);
          float tw = max(0.0, sin(h * 91.0 + dot(V, vec3(37.0, 21.0, 29.0)) * (2.0 + h) + uSnT * 0.7)); float sp = step(0.93, h) * tw * tw * tw * tw * smoothstep(0.22, 0.05, length(gf + (h - 0.965) * 6.0)); snE += vec3(0.75, 0.95, 1.0) * sp * gk * 0.8; }
      }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + snD);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += clamp(snE, 0.0, 1.5);')
    // under the aurora the far hills keep some of their own light: pale snow against the night, not only haze
    .replace('#include <fog_fragment>', `vec3 snC = gl_FragColor.rgb;
      #include <fog_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, snC, 0.5 * uSnA * smoothstep(0.0, 9.0, vWp.y));`);
  });
}
// what grows beyond the snow's end (the meadow) stands under snow through the aurora's night, and the dawn melts it out patch by patch
const THAW = { value: 1 };
export function thaw(m) {
  if (!m || m.userData.thaw || !m.isMeshStandardMaterial) return; m.userData.thaw = true;
  chain(m, 'thaw', (sh) => { if (!sh.fragmentShader.includes('varying vec3 vWp;') || sh.fragmentShader.includes('uThaw')) return; sh.uniforms.uThaw = THAW; sh.uniforms.uThR = { value: rockTex() };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uThaw; uniform sampler2D uThR;')
      .replace('#include <roughnessmap_fragment>', `if (uThaw < 1.0) { float q = texture2D(uThR, vWp.xz / 19.0).b * 0.7 + texture2D(uThR, vWp.xz / 5.3).b * 0.3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.98) * (0.86 + 0.2 * q), 1.0 - smoothstep(q - 0.06, q + 0.06, 0.16 + uThaw * 0.75)); }
      #include <roughnessmap_fragment>`); });
}
// the cave's ice thins out into the snow in a ragged shore, instead of ending in the square edge of its cells.
// dist(x, z): metres from the way; reach: where the cells end; b1: the beat it ends on along the way
export function iceEdge(m, g, dist, reach, b1, mpb) {
  const p = g.attributes.position, e = new Float32Array(p.count), memo = new Map();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = Math.round(x * 20) + ',' + Math.round(z * 20); let v = memo.get(k);
    if (v === undefined) { v = Math.min((reach - 0.8 - dist(x, z)) / 6, (b1 - (x + z) / mpb) / 1.3); memo.set(k, v); } e[i] = clamp(v, -1, 2); }
  g.setAttribute('aShore', new THREE.BufferAttribute(e, 1)); m.transparent = true;
  if (m.userData.shore) return m; m.userData.shore = true;       // (the material is kept: a second world must not add this to it again, or its program fails and the ice is gone)
  return chain(m, 'shore', (sh) => { sh.uniforms.uShR = { value: rockTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShore; varying float vShore; varying vec2 vShW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = aShore; vShW = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShore; varying vec2 vShW; uniform sampler2D uShR;')
      .replace('#include <opaque_fragment>', `{ float q = texture2D(uShR, vShW / 29.0).b * 0.65 + texture2D(uShR, vShW / 8.7).b * 0.35, k = vShore + (q - 0.5) * 1.5, a = smoothstep(0.12, 0.42, k);
        outgoingLight = mix(outgoingLight, outgoingLight * 0.6 + vec3(0.10, 0.24, 0.32), (1.0 - smoothstep(0.3, 0.62, k)) * a * 0.8); diffuseColor.a *= a; if (diffuseColor.a < 0.01) discard; }
      #include <opaque_fragment>`); });
}

let N = null;
// ctx: { root, mid: [{x, z, beat}], dist(x, z), mat (the snow's own, shared), pine: { leaves, wood, leafMat, woodMat }, rng, s0, s1, low } ; s0, s1: where it starts and ends along x + z
export function snowLand(ctx) {
  const { root, dist, mat, pine, r, a, b, low } = ctx, R2 = Math.SQRT1_2;
  const sA = (a.x + a.z) * R2 - 26, sB = (b.x + b.z) * R2 + 150, l0 = ((a.z - a.x) + (b.z - b.x)) * R2 / 2, W = 170, st = low ? 6 : 4, nx = Math.ceil((sB - sA) / st), nz = Math.ceil(2 * W / st);
  const T = Array.from({ length: 1024 }, () => r()), v2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), h = (p, q) => T[((p * 57 + q * 131) % 1024 + 1024) % 1024]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const hAt = (x, z) => { const d = dist(x, z), k = sm((d - 17) / 26), far = sm((d - 48) / 70); if (d < 15) return -0.1;
    const long = v2(x / 41 + 3, z / 41), mid = v2(x / 17, z / 17 + 9); return -0.1 + k * (0.3 + 3.4 * long * long + 1.5 * mid * mid) + far * (3 + 17 * Math.pow(long, 1.4) + 4 * mid); };
  const pos = [], idx = [], H = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const s = sA + i * st, l = l0 - W + j * st, x = (s - l) * R2, z = (s + l) * R2, y = hAt(x, z); pos.push(x, y, z); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = i * (nz + 1) + j, e = q + nz + 1; idx.push(q, q + 1, e, q + 1, e + 1, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.computeVertexNormals(); }
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, pos[i * 3] / 14, pos[i * 3 + 2] / 14);
  const land = new THREE.Mesh(g, mat); land.receiveShadow = true; land.visible = false; root.add(land);
  // firs in small stands on the far drifts
  const P = []; for (let t = 0; t < 400 && P.length < (low ? 40 : 90); t++) { const s = sA + 60 + r() * (sB - sA - 70), l = l0 + (r() - 0.5) * 2 * (W - 10), x = (s - l) * R2, z = (s + l) * R2, d = dist(x, z); if (d < 34) continue;
    const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const X = x + (i ? (r() - 0.5) * 9 : 0), Z = z + (i ? (r() - 0.5) * 9 : 0); if (dist(X, Z) < 30) continue; P.push([X, hAt(X, Z) - 0.15, Z, 1.1 + r() * 1.3, r() * 6.28]); } }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), firs = [];
  for (const [geo, m] of [[pine.leaves, pine.leafMat], [pine.wood, pine.woodMat]]) { const im = new THREE.InstancedMesh(geo, m, P.length); P.forEach(([x, y, z, S, ry], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, ry), new THREE.Vector3(S, S, S)))); im.visible = false; root.add(im); firs.push(im); }
  return N = { land, firs, all: [land, ...firs] };
}
// aur: how much of the aurora's night is there; from b0 to b1 the far land stands; it melts over the last beat and a half
export function snowLandUpdate(beat, t, aur, b0, b1) {
  U.uSnT.value = t % 3600; U.uSnA.value = aur; THAW.value = beat < b0 ? 1 : clamp((beat - (b1 - 2.0)) / 2.6, 0, 1); U.uSnGone.value = sm((beat - (b1 - 1.4)) / 1.4);
  if (N) { const on = beat > b0 && beat < b1; N.land.visible = on; for (const f of N.firs) f.visible = beat > b0 && beat < b1 - 1.0; }
}
export function snowTap(x, z) { U.uSnTap.value.set(x, z, U.uSnT.value, 0); }
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [N]); held([U, THAW]);
