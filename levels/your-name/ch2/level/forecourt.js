// The court before the old gate, after a morning of rain. Moss has taken half of the big old slabs back; it stands thickest along the way, where
// nobody treads but in the middle: there one small stone lies before the other, worn pale. In the hollows of the slabs water has been left, and the
// gate hangs in it upside down, with the sky of the hour behind it. The first leaves have come down.
//
// It is all as large as the gate, twelve times life: a star of moss is a hand wide, a fallen leaf nearly as broad as the line.
//
//   yield* forecourt(W, b0, b1, { a, stage, feet, gate, trees, lamps, day, ev, lamp, low })
//     a, stage       the way the camera looks (radians), and the group of the gate and its wood that goes along with it (gate.js)
//     feet, gate     where its two posts stand on that stage, [x, z] each; { base, up, wide }: how high its foot is, how many metres a metre of
//                    places/oldgate.js (height 5) is, upward and across
//     trees          [[across the picture 0..1, how high in it 0..1], ...]: what stands behind it, dark in the water; fh, fv: the picture's width and height a metre before the lens
//     lamps          [[x, y, z], ...] on the stage
//     day, ev, lamp  { value } 0..1: how much of the day is gone; how much of the low sun is there; how bright the lamps burn
//     low, side      { az, e }: where that sun stands; { value }: across its way as it goes on (the shadows of the posts turn with it)
import * as THREE from 'three';
import { mesh, once, rng, smooth, lerp, clamp } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { sections, toXZ } from 'engine/road.js';
import { skyUniforms, SKY_GLSL } from 'engine/skies.js';
import { pictures, surface } from 'places/pictures.js';
import { fern, undergrowth } from 'models/undergrowth.js';
import { way } from 'places/way.js';
import { PI, TAU } from 'places/land.js';

const [MOSS, MOSS_N] = await pictures(['moss', 'moss_n']);
const LIFE = 12, S2 = Math.SQRT1_2;

// ---------------------------------------------------------------- the ground: slabs, moss, the floor of the wood
// vFc: x metres outside the band the way runs in (inside it: negative), y metres across from the middle of the view
const TOOLS = `varying vec2 vFc; uniform sampler2D fcM, fcN; uniform float uK, uEv, uLa; uniform vec4 uF; uniform vec2 uSide;`;
const paint = (p0, e) => `{ vec2 d = p - 500.0 - vec2(${p0.x.toFixed(2)}, ${p0.z.toFixed(2)}), e = vec2(${e[0].toFixed(5)}, ${e[1].toFixed(5)}), q = vec2(dot(d, e), dot(d, vec2(-e.y, e.x))) + 0.25 * vec2(gN(p * 0.7), gN(p * 0.7 + 8.0));
  float H = 5.2, row = floor(q.x / H), w = 6.5 + 4.0 * gH(vec2(row, 3.0)), y = q.y + 9.0 * gH(vec2(row, 7.0)), id = gH(vec2(row, floor(y / w)) + 0.5); vec2 f = vec2(fract(q.x / H) * H, fract(y / w) * w), m = min(f, vec2(H, w) - f); float j = min(m.x, m.y);
  float on = 0.0, n1 = gN(p * 0.55), n2 = gN(p * 0.17 + 9.0), n3 = gN(p * 1.9 + 3.0), dots = log2(max(length(fwidth(p)) * 85.0, 1.0)), near = 1.0 - smoothstep(1.4, 4.2, dots), off = vFc.x, wood = smoothstep(17.0, 25.0, off + 9.0 * (n2 - 0.5));
  // the stone: each slab of its own grey, worn at its edges, dark where it is still wet
  float damp = smoothstep(0.40, 0.62, gN(p * 0.13 + 4.0) * 0.7 + n1 * 0.3); vec3 st = c * mix(vec3(0.78, 0.79, 0.90), vec3(1.10, 1.04, 1.02), id) * (0.80 + 0.22 * gN(p * 1.3) + 0.12 * gN(p * 7.0) * fine); st *= 1.0 - 0.16 * smoothstep(0.62, 0.72, gN(p * 2.6 + 21.0)) * fine; st *= mix(1.0, 0.66, damp); st *= 1.0 + 0.10 * gLine(abs(j - 0.20), 0.09) * fine; rough = mix(0.85, 0.42, damp);
  c = mix(st, vec3(0.045, 0.040, 0.036), gLine(j, 0.075));
  // the moss: a thick bank of it along the way, out of the joints, in islands, and everywhere towards the wood; star by star where it thins out
  { mat2 R = mat2(0.6216, 0.7833, -0.7833, 0.6216); vec2 s = p / ${(0.42 * LIFE).toFixed(2)}; vec4 A = texture2D(fcM, s, -0.5), B = texture2D(fcM, R * p / ${(1.36 * LIFE).toFixed(2)} + 0.4); vec3 nA = texture2D(fcN, s, -0.5).rgb * 2.0 - 1.0;
    float band = 1.0 - smoothstep(-0.2, 3.4, off + 4.2 * (n1 - 0.5) + 1.8 * (n3 - 0.5)), seam = 1.0 - smoothstep(0.0, 0.16 + 1.5 * n2 * n2 * (0.4 + n3), j), isle = smoothstep(0.56, 0.70, n2 * 0.7 + n1 * 0.3), much = max(max(band, 0.78 * seam), max(0.9 * isle, wood * 0.95));
    on = smoothstep(0.34, 0.60, much * 1.22 - 0.08 + near * (A.r * A.g * 2.6 - 0.45)); float hue = clamp(mix(B.r, A.r, 0.35 + 0.65 * near) + (n2 - 0.5) * 0.5 + (B.g - 0.45) * 0.4, 0.0, 1.0), sky = mix(0.62, A.g, near) * (0.62 + 0.60 * B.g);
    vec3 g = mix(mix(vec3(0.026, 0.062, 0.018), vec3(0.070, 0.130, 0.026), smoothstep(0.05, 0.45, hue)), vec3(0.170, 0.250, 0.044), smoothstep(0.40, 0.95, hue)); g *= 0.42 + 0.98 * sky;
    // (towards the wood what fell from the cedars lies on it: brown twigs)
    float t1 = gN(vec2(dot(p, vec2(0.8, 0.6)) * 0.5, dot(p, vec2(-0.6, 0.8)) * 4.2)), t2 = gN(vec2(dot(p, vec2(0.45, -0.89)) * 0.6 + 7.0, dot(p, vec2(0.89, 0.45)) * 4.6)); g = mix(g, vec3(0.150, 0.082, 0.046) * (0.7 + 0.6 * n3), smoothstep(0.70, 0.80, max(t1, t2)) * smoothstep(0.35, 0.65, n1 + 0.5 * wood - 0.25) * (0.25 + 0.65 * wood) * mix(0.5, 1.0, fine));
    c = mix(c, g, on); rough = mix(rough, 1.0, on); bump -= nA.xy * 0.62 * on * near; bump += (m.x < m.y ? e * (f.x < H * 0.5 ? 1.0 : -1.0) : vec2(-e.y, e.x) * (f.y < w * 0.5 ? 1.0 : -1.0)) * -0.30 * gLine(j, 0.10) * (1.0 - on) * fine; }
  // the light of the day comes down between the crowns and wanders on; in the evening it falls through the gate and lies like a carpet on the ground, between the long shadows of the two posts
  vec2 v = p * 0.16 + vec2(uK * 5.0, -uK * 3.0); float leaf = smoothstep(0.46, 0.60, gN(v) * 0.6 + gN(v * 2.7 + 3.0) * 0.4); c *= mix(mix(vec3(0.60, 0.66, 0.84), vec3(1.06), leaf), vec3(1.0), uEv);
  if (uEv > 0.001) { vec2 n = uSide, g = p - 500.0 - uF.xy; float s = dot(g, n), l = dot(g, vec2(n.y, -n.x)), wide = dot(uF.zw - uF.xy, n), lap = smoothstep(0.38, 0.62, gN(vec2(s * 0.16, l * 0.035) + 9.0) * 0.65 + gN(vec2(s * 0.45, l * 0.10)) * 0.35);
    float in_ = smoothstep(2.5, 7.5, s) * (1.0 - smoothstep(wide - 8.5, wide - 3.5, s)), out_ = 1.0 - smoothstep(-9.0, -3.0, s) * (1.0 - smoothstep(wide + 3.5, wide + 9.5, s)); c *= mix(vec3(1.0), mix(vec3(0.46, 0.50, 0.78), vec3(1.62, 1.30, 0.94), in_ * (0.18 + 0.82 * lap) + out_ * 0.4 * lap), uEv); c *= 1.0 + uEv * in_ * lap * (0.75 * on + 0.55 * damp * (1.0 - on)); }
  // at night the sky still lies on the stones, and softer on the moss: the ground is never a black hole
  c = mix(c, c * vec3(1.9, 2.0, 1.9) + mix(vec3(0.030, 0.040, 0.052), vec3(0.020, 0.050, 0.044), on) * (0.7 + 0.6 * n1), uLa); }`;

// a sheet that knows how far it is from the way: long strips beside the band, narrow near it
function land(b0, b1) {
  const L = sections(b0, b1).filter((_, i) => i % 3 === 0), A = L[0], Z = L[L.length - 1], S = [{ ...A, u: A.u - 220 }, { ...A, u: A.u - 60 }, ...L, { ...Z, u: Z.u + 70 }, { ...Z, u: Z.u + 330 }], out = [320, 90, 40, 24, 14, 8, 4, 0], pos = [], at = [], ix = [], n = out.length * 2 + 1;
  S.forEach(({ u, lo, hi }, k) => { const c = (lo + hi) / 2, row = [...out.map(d => [lo - d, d]), [c, (lo - hi) / 2], ...out.slice().reverse().map(d => [hi + d, d])]; for (const [v, d] of row) { const [x, z] = toXZ(u, v); pos.push(x, 0, z); at.push(d, v); } if (k) for (let i = 0; i < n - 1; i++) { const a = (k - 1) * n + i, b = a + n; ix.push(a, a + 1, b, b, a + 1, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aFc', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(ix); return g;
}

// ---------------------------------------------------------------- the water
// The gate, the steps, the wood behind and the lamps are worked out from where they stand, not drawn once more: the gate is four strokes, the wood one line.
// What is seen is stretched a little upward (more so from a low camera), or there would be nothing but the foot of the wood in it.
const WATER = `#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec3 vW; varying vec3 vQ; uniform vec4 uS, uG; uniform vec3 uM, uSun, uDay; uniform vec2 uH; uniform vec3 uL[2]; uniform sampler2D tTop; uniform float uEv, uLamp;` + SKY_GLSL + `
  vec3 seen(vec3 P, vec3 w) { vec2 o = P.xz - uS.xy, X = vec2(uS.w, -uS.z), Z = uS.zw, q = vec2(dot(o, X), dot(o, Z)), d = vec2(dot(w.xz, X), dot(w.xz, Z)); d.y = max(d.y, 0.05);
    // the sky, or the wood before it
    float t = (160.0 - q.y) / d.y, sx = 0.5 - (q.x + d.x * t) / (uH.x * 160.0), top = texture2D(tTop, vec2((sx + 0.3) / 1.6, 0.5)).r * uH.y * 160.0 + 2.4, wood = 1.0 - smoothstep(-1.2, 1.2, w.y * t - top); vec3 c = wood < 0.99 ? skyCol(w, 0.0) : vec3(0.0);
    c = mix(c, uDay * vec3(0.100, 0.180, 0.110) * (1.0 - 0.80 * uLamp) * (0.8 + 0.5 * smoothstep(0.0, 1.0, w.y * t / max(top, 1.0))), wood);
    if (uEv > 0.002) { float az = (w.x * uSun.z - w.z * uSun.x) / length(uSun.xz) / length(w.xz), el = w.y - uSun.y; c += uEv * vec3(1.0, 0.70, 0.38) * (1.9 * exp(-az * az * 900.0 - el * el * 60.0) + 0.55 * exp(-abs(az) * 9.0 - abs(el) * 4.0)); }
    // the steps before the gate, and the wall beside them
    { float s = (74.0 - q.y) / d.y, x = 0.5 - (q.x + d.x * s) / (uH.x * 74.0), y = w.y * s; c = mix(c, uDay * vec3(0.50, 0.47, 0.52), smoothstep(0.20, 0.22, x) * (1.0 - smoothstep(6.4, 7.0, y + 5.0 * smoothstep(0.62, 0.66, x) * -1.0))); }
    // the gate
    vec2 g = uG.zw - uG.xy; float wide = length(g); g /= wide; vec2 n = vec2(-g.y, g.x); float k = dot(uG.xy - q, n) / dot(d, n); if (k > 0.0) { float s = dot(q + d * k - uG.xy, g) - wide * 0.5, y = (k * w.y - uM.x) / uM.y, x = abs(s) / uM.z, half_ = 2.35 * (1.0 - 0.034 * y) - 0.017 * y, r = 0.315 - 0.049 * clamp(y / 4.4, 0.0, 1.0), up = 0.29 * pow(clamp((x - 2.02) / 1.38, 0.0, 1.0), 1.8), b = 0.035;
      float post = (1.0 - smoothstep(r - b, r + b, abs(x - half_))) * step(0.0, y) * step(y, 4.42), tie = (1.0 - smoothstep(0.12, 0.17, abs(y - 3.44))) * step(x, 2.75), beam = smoothstep(4.24, 4.34, y - up) * (1.0 - smoothstep(4.98, 5.08, y - up)) * step(x, 3.3), a = max(post, max(tie, beam));
      c = mix(c, uDay * vec3(0.80, 0.160, 0.075) * (post > 0.5 ? 0.50 + 0.60 * sqrt(max(0.0, 1.0 - pow(min(1.0, abs(x - half_) / r), 2.0))) : 0.8), a); }
    if (uLamp > 0.002) for (int i = 0; i < 2; i++) { float s = (uL[i].z - q.y) / d.y; vec2 e = vec2(q.x + d.x * s - uL[i].x, w.y * s - uL[i].y); c += uLamp * vec3(1.0, 0.55, 0.22) * (1.5 * exp(-e.x * e.x / 8.0 - e.y * e.y / 60.0) + 0.42 * exp(-abs(e.x) / 2.6 - abs(e.y) / 34.0) + 0.05 * exp(-abs(e.x) / 12.0 - abs(e.y) / 30.0)); }
    return c; }
  void main() {
    #include <clipping_planes_fragment>
    vec2 p = vW.xz; float n = texture2D(skN, p * 0.050 + vQ.z).r, m = texture2D(skN, p * 0.19 + vQ.z).b, deep = 0.74 - length(vQ.xy) - 1.15 * (n - 0.5) - 0.30 * (m - 0.5); if (deep < -0.20) discard;
    float in_ = smoothstep(0.0, 0.022, deep), rim = smoothstep(-0.20, 0.0, deep); vec3 v = normalize(vW - cameraPosition); float far = length(vW - cameraPosition);
    // hardly a breath of wind; now and then a drop comes down from the crowns
    vec2 g = (vec2(texture2D(skN, p * 0.11 + vec2(skT * 0.006, 0.0)).a, texture2D(skN, p * 0.11 + vec2(0.37, skT * 0.007)).a) - 0.5) * 0.034; { float T = skT * 0.34 + vQ.z * 7.0, i = floor(T), a = T - i; vec2 o = (vec2(skHash(vec2(i, vQ.z)), skHash(vec2(i + 3.7, vQ.z))) - 0.5) * 0.7, l = (vQ.xy - o) * 2.6; float r = length(l), u = (r - 2.1 * a) / (0.10 + 0.10 * a); g += l / max(r, 0.01) * u * exp(-u * u) * 0.16 * (1.0 - a) * (1.0 - a) * smoothstep(0.0, 0.04, a); }
    vec3 w = reflect(v, normalize(vec3(g.x, 1.0, g.y))); w.y = abs(w.y) * (1.0 + 3.0 / max(cameraPosition.y, 2.0)); w = normalize(w);
    float f = 1.0 + dot(v, vec3(0.0, 1.0, 0.0)); vec3 c = mix(vec3(0.020, 0.024, 0.022), seen(vW, w), 0.42 + 0.58 * f * f); c *= 0.80 + 0.20 * smoothstep(0.0, 0.10, deep);
    gl_FragColor = vec4(mix(vec3(0.012, 0.014, 0.012), c, in_), mix(0.62 * rim * rim, 1.0, in_));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// list: [x, z, half as long, half as wide, turn]
function water(list, U) {
  const pos = [], loc = [], ix = []; list.forEach(([x, z, a, b, t], i) => { const c = Math.cos(t), s = Math.sin(t), k = i * 4; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + u * a * c - v * b * s, 0, z + u * a * s + v * b * c); loc.push(u * 1.15, v * 1.15, (i * 0.37) % 1); } ix.push(k, k + 2, k + 1, k, k + 3, k + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(loc, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { ...skyUniforms(), ...U }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec3 aQ; varying vec3 vW, vQ; void main() { vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: WATER }); return mesh(g, m, 0, 0, 0, false);
}
// how high the wood stands against the sky, from the left of the picture (-0.3) to the right (1.3)
function skyline(trees) { const N = 512, D = new Uint8Array(N * 4), r = rng(6); for (let i = 0; i < N; i++) { const x = -0.3 + 1.6 * i / N; let h = 0.15 + 0.03 * Math.sin(i * 0.31) + 0.02 * r(); for (const [sx, top] of trees) { const k = Math.abs(x - sx) / (0.066 * top); if (k < 1) h = Math.max(h, top * (1 - Math.pow(k, 1.25) + 0.05 * (r() - 0.5))); } D[i * 4] = 255 * clamp(h); D[i * 4 + 3] = 255; } const t = new THREE.DataTexture(D, N, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

// ---------------------------------------------------------------- the leaves
// a maple's leaf, a metre across: seven fingers, each folded along its rib and drawn to a point; it lies hollow, its tips turned up or down
const FINGERS = [[0, 1, 0.150], [0.62, 0.92, 0.140], [-0.60, 0.93, 0.140], [1.24, 0.72, 0.115], [-1.26, 0.70, 0.115], [1.98, 0.40, 0.075], [-2.0, 0.41, 0.075]], T = [0, 0.30, 0.44, 0.56, 0.68, 0.80, 0.91, 1], WIDE = [0, 0.62, 0.78, 1, 0.86, 0.66, 0.34, 0];
const leaf = (seed, inner, outer, rib, curl) => once('court leaf' + seed, () => { const r = rng(seed * 17), P = [], C = [], I = [], a = new THREE.Color(inner), b = new THREE.Color(outer), c = new THREE.Color(rib), q = new THREE.Color(), add = (x, y, z, col) => { P.push(x * 0.56, y, z * 0.56); C.push(col.r, col.g, col.b); return P.length / 3 - 1; };
  for (const [an, len, wid] of FINGERS) { const s = Math.sin(an + (r() - 0.5) * 0.08), k = Math.cos(an + (r() - 0.5) * 0.08), up = curl * (0.7 + 0.6 * r()), L = len * (0.94 + 0.12 * r()); for (const side of [-1, 1]) { let was = null; T.forEach((t, i) => { const w = WIDE[i] * wid * L * (i > 1 && i < 6 && i % 2 ? 1.14 : 0.94) * side * 1.35, d = t * L, y = 0.05 + up * t * t; q.copy(a).lerp(b, smooth(t * 1.15 + 0.2 * (r() - 0.5))); const e = [add(s * d, y - 0.014, k * d, q.clone().lerp(c, 0.75 - 0.35 * t)), add(s * d + k * w, y + 0.030 * Math.abs(WIDE[i]), k * d - s * w, q)]; if (was) side > 0 ? I.push(was[0], e[0], was[1], was[1], e[0], e[1]) : I.push(was[0], was[1], e[0], was[1], e[1], e[0]); was = e; }); } }
  { const o = [add(-0.012, 0.045, 0, c), add(0.012, 0.045, 0, c), add(0.10, 0.02, -0.42, c), add(0.13, 0.02, -0.41, c), add(0.26, 0.05, -0.74, c), add(0.29, 0.05, -0.73, c)]; I.push(o[0], o[1], o[2], o[1], o[3], o[2], o[2], o[3], o[4], o[3], o[5], o[4]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });

// ----------------------------------------------------------------
export function* forecourt(W, B0, B1, { a, stage, feet: [R, Q], gate: { base, up, wide }, trees, fh, fv, lamps, day, ev, lamp, low, side, p0 }) {
  const e = [Math.sin(a), Math.cos(a)], uF = { value: new THREE.Vector4() }, uS = { value: new THREE.Vector4() }, r = rng(23);
  // (the light that falls on what faces us: what stands in the water has it too)
  const uDay = { value: new THREE.Color() }, sunny = new THREE.Color(), one = (l, out) => out.copy(l.color).multiplyScalar(1.7 * l.intensity / PI);
  W.each(() => { const H = W.hemi, s = W.sun, l = Math.hypot(s.position.x - s.target.position.x, s.position.y - s.target.position.y, s.position.z - s.target.position.z) || 1, k = Math.max(0, ((s.target.position.x - s.position.x) * e[0] + (s.target.position.z - s.position.z) * e[1]) / l); one(H, uDay.value).lerp(one({ color: H.groundColor, intensity: H.intensity }, sunny), 0.5).add(one(s, sunny).multiplyScalar(k)); });
  W.each(() => { const f = ([x, z]) => [stage.position.x + x * e[1] + z * e[0], stage.position.z - x * e[0] + z * e[1]]; uF.value.set(...f(R), ...f(Q)); uS.value.set(stage.position.x, stage.position.z, e[0], e[1]); });
  const M = groundMat(paint(p0, e), { colour: 0x918f92, uniforms: { uK: day, uEv: ev, uLa: lamp, uF, uSide: side, fcM: { value: surface(MOSS) }, fcN: { value: surface(MOSS_N) } }, tools: TOOLS, name: 'before the gate' }), was = M.onBeforeCompile;
  M.onBeforeCompile = function (s, q) { was.call(this, s, q); s.vertexShader = 'attribute vec2 aFc; varying vec2 vFc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFc = aFc;'); };
  // (the road is moss here and one with the ground)
  const [road] = way(W, B0, B1 + 4, { kind: 'stone', line: 0xfaf3e4, half: 0.68, glow: 0.05 }); road.geometry = land(B0 - 6, B1 + 8); road.material = M; road.position.y = -0.02; road.name = 'paving'; yield;
  // ---- water stands beside the way, now left, now right, never nearer than two metres
  const S = sections(B0 - 1, B1 + 4), at = (u, side, far) => { const q = S[Math.max(0, Math.min(S.length - 1, Math.round(u / 0.5)))]; return toXZ(q.u, side > 0 ? q.hi + far : q.lo - far); }, len = S.length * 0.5, pools = [];
  for (const [u, side, far, l, b] of [[6, 1, 6.5, 6.2, 3.2], [15, -1, 6, 5.4, 3.4], [25, 1, 5.4, 4.6, 2.8], [31, -1, 9, 7, 3.6], [41, 1, 7.2, 6.4, 3.6], [49, -1, 5.6, 5, 3], [59, 1, 5.6, 5.4, 3.2], [66, -1, 8, 6.6, 3.6], [76, 1, 6.6, 6, 3.4], [84, -1, 6, 5.2, 3.2], [94, 1, 6, 6, 3.4]]) if (u < len) { const [x, z] = at(u, side, far); pools.push([x, z, l, b, PI / 4 + (r() - 0.5) * 0.5]); }
  const pool = water(pools, { uS, uG: { value: new THREE.Vector4(...R, ...Q) }, uM: { value: new THREE.Vector3(base, up, wide) }, uH: { value: new THREE.Vector2(fh, fv) }, uL: { value: lamps.map(p => new THREE.Vector3(...p)) }, tTop: { value: skyline(trees) }, uDay, uEv: ev, uLamp: lamp, uSun: { value: new THREE.Vector3(Math.cos(low.az * PI / 180) * Math.sqrt(1 - low.e ** 2), low.e, Math.sin(low.az * PI / 180) * Math.sqrt(1 - low.e ** 2)) } }); pool.name = 'pools'; W.add(pool, 0, 0, { y: 0.0 }); yield;
  // ---- the leaves that have come down: by twos and threes, a few in the water
  const kinds = [[1, 0xd8782c, 0xb23420, 0xf0b060, 0.16], [2, 0xe8b444, 0xd06a28, 0xf6d88a, -0.05], [3, 0xb8602c, 0x7c3a22, 0xd89a58, 0.24]].map(([s, i, o, b, c]) => { const m = mesh(leaf(s, i, o, b, c), once('court leaves', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 })), 0, 0, 0, true), g = new THREE.Group(); g.add(m); g.name = 'fallen leaf'; return g; }), P = [[], [], []];
  const drop = (x, z, y = 0.0) => { if (W.gap(x, z) > 0.75) P[Math.floor(r() * 2.6)].push([x, y, z, r() * TAU, 0.95 + 0.55 * r()]); };
  for (let u = 2; u < len; u += 3.2 + 3.4 * r()) { const s = r() < 0.5 ? -1 : 1, d = -1.2 + 12 * r() ** 1.6, n = 1 + Math.floor(2.6 * r()), [x, z] = at(u, s, d); for (let i = 0; i < n; i++) drop(x + (r() - 0.5) * 3.2, z + (r() - 0.5) * 3.2); }
  for (const [x, z, l, b] of pools) for (let i = 0; i < 3; i++) if (r() < 0.8) drop(x + (r() - 0.5) * l, z + (r() - 0.5) * b, 0.01);
  P.forEach((l, i) => l.length && W.many(kinds[i], l)); yield;
  // ---- ferns grow out of the joints further out: they frame the picture below and pass by
  const F = [], green = new THREE.Color(); for (let u = 0; u < len; u += 7 + 5 * r()) for (const s of [-1, 1]) { const o = u + 4 * r(), d = 9.5 + 7 * r(), n = 2 + Math.floor(3 * r()); for (let i = 0; i < n; i++) { const [x, z] = at(o + (i ? (r() - 0.5) * 5 : 0), s, d + (i ? 1 + 3 * r() : 0)); F.push([x, -0.06, z, r() * TAU, (i ? 0.45 + 0.4 * r() : 0.9 + 0.35 * r()) * 4.2]); } }
  for (const im of undergrowth(W, [['lacy', 1, 0.18], ['sword', 2, 0.10], ['lacy', 3, 0.24]].map(([kind, seed, hue]) => fern({ kind, seed, hue, old: 1, near: 26 })), F, { shadow: true })) { im.name = 'ferns of the court'; for (let i = 0; i < im.count; i++) im.setColorAt(i, green.setRGB(0.50, 0.60, 0.56).multiplyScalar(0.75 + 0.45 * ((i * 13 % 17) / 17))); }
}
