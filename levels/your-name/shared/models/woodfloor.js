// The floor of a wood of cedars: what lies there and what grows flat on it. Dark crumbling earth; cushions of moss, painted star by star; fallen ends of
// cedar twigs, brown and red, needle by needle, thick under the trees and thin where people walk; and the way itself, earth trodden pale and hard, whose
// edge frays out into all that. One sheet that knows at every corner how much of each there is; the painted squares (places/tex/src/undergrowth.html)
// are laid out at two sizes and turns, so that nothing is seen twice.
//
//   woodFloor(W, { x0, z0, w, d, step, h, hole, litter, moss, path, light, size: LIFE, roof })
//     x0 .. hole      as with sheet() (land.js)
//     litter, moss    (x, z) => 0 none .. 1 nothing else is seen
//     path            (x, z) => 0..1: where the ground is trodden (1 bare)
//     light           (x, z) => 0..1: how much light gets there at all: less at the foot of a thick stem, under a rock
//     size            how much larger than life everything is; roof: 0..1, how much of the sun the crowns keep off (on top of what throws a shadow in the picture itself)
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { LOOK } from '../engine/look.js';
import { pictures, surface } from '../places/pictures.js';
import { ROOF } from './leaves.js';

const [MOSS, MOSS_N, LITTER, LITTER_N] = await pictures(['moss', 'moss_n', 'litter', 'litter_n']);
const TOOLS = /* glsl */`varying vec4 vFl; varying vec3 vFlP; uniform sampler2D tMoss, tMossN, tLit, tLitN; uniform float uFlSize, uFlRoof, uFlT; uniform vec2 uFlSun, uFlWind; vec3 flN = vec3(0.0, 0.0, 1.0); float flSky = 1.0;
float flH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float flV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(flH(i), flH(i + vec2(1, 0)), f.x), mix(flH(i + vec2(0, 1)), flH(i + vec2(1, 1)), f.x), f.y); }`;
const PAINT = /* glsl */`{
  vec2 p = (vFlP.xz + 700.0) / uFlSize; float dots = log2(max(length(fwidth(p)) * 1000.0, 1.0)), fine = 1.0 - smoothstep(2.0, 5.0, dots), n1 = flV(p * 1.9), n2 = flV(p * 0.34 + 9.0), n3 = flV(p * 7.0 + 3.0), n4 = flV(p * 0.11 + 31.0), g = 0.30 * vFl.w + 0.70 * vFl.w * vFl.w;
  // ---- the earth: dark and crumbling, or trodden
  float path = smoothstep(0.34, 0.66, vFl.z + (n1 - 0.5) * 0.34 + (n3 - 0.5) * 0.16 * fine); vec3 c = mix(vec3(0.070, 0.048, 0.034), vec3(0.140, 0.096, 0.064), 0.6 * n3 + 0.4 * n1);
  { vec2 q = vec2(dot(p, vec2(0.7071)), dot(p, vec2(-0.7071, 0.7071))); float dust = flV(q * vec2(0.9, 2.6)) * 0.6 + flV(q * vec2(3.1, 9.0) + 4.0) * 0.4; vec3 worn = mix(vec3(0.500, 0.252, 0.122), vec3(0.740, 0.430, 0.235), smoothstep(0.25, 0.75, dust) * (0.55 + 0.45 * n2)); worn *= 0.90 + 0.20 * mix(0.5, n3, fine);
    // (from near: grit, small hollows and cracks)
    if (path > 0.01 && dots < 4.0) { float k = 1.0 - smoothstep(1.0, 3.6, dots); vec2 e = q / 0.36; vec3 A = texture2D(tMoss, e, -0.5).rgb, B = texture2D(tMoss, vec2(-e.y, e.x) * 0.37 + 0.2).rgb, nA = texture2D(tMossN, e, -0.5).rgb * 2.0 - 1.0; worn *= mix(1.0, (0.70 + 0.50 * A.g) * (0.80 + 0.40 * B.g), k); flN = normalize(mix(flN, vec3(nA.xy * 0.55, 0.9), path * k)); }
    c = mix(c, worn, path); }
  // ---- moss: thick cushions, thinner at the edge, where single stars stand in the earth
  { float a = 0.9, ca = cos(a), sa = sin(a); mat2 R = mat2(ca, sa, -sa, ca); vec2 q = p / 0.42; vec4 A = texture2D(tMoss, q, -0.5), B = texture2D(tMoss, R * p / 1.36 + 0.4); vec3 nA = texture2D(tMossN, q, -0.5).rgb * 2.0 - 1.0; float near = 1.0 - smoothstep(1.4, 4.2, dots);
    float much = vFl.y * 1.25 - 0.10 + (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.40 - 1.15 * path, on = smoothstep(0.34, 0.60, much + near * (A.r * A.g * 2.6 - 0.45)); float hue = clamp(mix(B.r, A.r, 0.35 + 0.65 * near) + (n4 - 0.5) * 0.5 + (B.g - 0.45) * 0.4, 0.0, 1.0), sky = mix(0.62, A.g, near) * (0.62 + 0.60 * B.g);
    vec3 m = mix(mix(vec3(0.026, 0.062, 0.018), vec3(0.082, 0.140, 0.026), smoothstep(0.05, 0.45, hue)), vec3(0.215, 0.290, 0.048), smoothstep(0.40, 0.95, hue)); m = mix(m, vec3(dot(m, vec3(0.45, 0.50, 0.05))) * vec3(1.10, 0.88, 0.40), 0.35 * smoothstep(0.55, 0.8, n2)); m *= 0.42 + 0.98 * sky; c = mix(c, m, on); flN = normalize(mix(flN, vec3(nA.xy, 0.75), 0.85 * on * near)); flSky = mix(1.0, 0.45 + 0.75 * sky, on); }
  // ---- what fell from the trees. Every twig in the picture has a number; where few lie only the low ones are shown, each of them whole
  { float lie = vFl.x * (1.0 - 0.88 * path); float d0 = clamp(lie + (n1 - 0.5) * 1.1 * lie * (1.0 - lie) * 2.0 + (n2 - 0.5) * 0.5 * lie, 0.0, 1.0), farL = smoothstep(1.6, 4.6, dots), all = 0.0; vec3 L = vec3(0.0), N = vec3(0.0);
    for (int k = 0; k < 2; k++) { float fk = float(k), a = 0.5 + fk * 1.9, ca = cos(a), sa = sin(a); mat2 R = mat2(ca, sa, -sa, ca); vec2 q = R * p / 1.2 * (1.0 - 0.12 * fk) + fk * vec2(0.31, 0.77); vec4 A = texture2D(tLit, q, -0.6); float d = d0 * (1.05 - 0.12 * fk), few = 1.0 - smoothstep(0.03, 0.05, A.b - (floor(d * 13.0) - 0.5) / 12.0), many = smoothstep(-0.05, 0.30, d - 0.32 * texture2D(tLit, q * 0.21).b), o = smoothstep(0.26, 0.56, mix(A.a, 0.62, farL)) * mix(few, many, farL) * (1.0 - all); if (o < 0.004) continue;
      vec3 n = texture2D(tLitN, q, -0.6).rgb * 2.0 - 1.0; n.xy = n.xy * R; float h = clamp(A.r + 0.25 * fk + (n4 - 0.5) * 0.3, 0.0, 1.0); vec3 b = mix(mix(vec3(0.480, 0.205, 0.080), vec3(0.330, 0.150, 0.068), smoothstep(0.1, 0.5, h)), vec3(0.200, 0.120, 0.080), smoothstep(0.5, 0.95, h)); b = mix(b, vec3(0.190, 0.148, 0.110), 0.5 * smoothstep(0.6, 1.0, A.b)); L += b * (0.40 + 0.92 * A.g) * (1.0 - 0.34 * fk) * o; N += vec3(n.xy, 0.8) * o; all += o; }
    if (all > 0.01) { c = mix(c * (1.0 - 0.35 * all), L / all, all); flN = normalize(mix(flN, normalize(N / all), all * (1.0 - farL))); flSky = mix(flSky, 1.0, all); } }
  diffuseColor.rgb = c * (0.35 + 0.65 * g); flSky *= g; }`;
const floorMat = (size, roof) => once(['wood floor', size, roof].join(), () => {
  const T = once('wood floor pictures', () => [surface(MOSS), surface(MOSS_N), surface(LITTER), surface(LITTER_N)]), U = { tMoss: { value: T[0] }, tMossN: { value: T[1] }, tLit: { value: T[2] }, tLitN: { value: T[3] }, uFlSize: { value: size }, uFlRoof: { value: roof }, uFlSun: LOOK.uLkSunD, uFlT: LOOK.uLkT, uFlWind: LOOK.uLkWind };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFl; varying vec4 vFl; varying vec3 vFlP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFl = aFl; vFlP = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = '#define LOOK_GROUND\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + TOOLS + ROOF).replace('#include <color_fragment>', '#include <color_fragment>\n' + PAINT)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 up = normalize((vec4(normal, 0.0) * viewMatrix).xyz), S = normalize(vec3(1.0, 0.0, 0.0) - up * up.x), T = cross(S, up); normal = normalize((viewMatrix * vec4(S * flN.x + T * flN.y + up * max(flN.z, 0.25), 0.0)).xyz); }')
      // (crowns that are out of the picture: broad shade, a few spots of sun on the ground, stirring)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (uFlRoof > 0.001) { float on = 1.0 - uFlRoof * (1.0 - 0.45 * smoothstep(0.3, 0.8, vFl.z)) * (1.0 - roofed(vFlP, uFlSun, uFlWind, uFlT)); reflectedLight.directDiffuse *= on; reflectedLight.directSpecular *= on; }
        reflectedLight.indirectDiffuse *= flSky;`); };
  m.customProgramCacheKey = () => 'wood floor'; return m;
});
export function woodFloor(W, { x0, z0, w, d, step = 1.5, h = () => 0, hole = null, litter = () => 0.5, moss = () => 0.5, path = () => 0, light = () => 1, size = 1, roof = 0, name = 'floor of the wood' } = {}) {
  const nx = Math.round(w / step), nz = Math.round(d / step), G = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = G.attributes.position, F = new Float32Array(p.count * 4), I = G.index.array, K = [], c = (v) => Math.max(0, Math.min(1, v)); G.deleteAttribute('uv');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, h(x, z)); F.set([c(litter(x, z)), c(moss(x, z)), c(path(x, z)), c(light(x, z))], i * 4); } G.setAttribute('aFl', new THREE.BufferAttribute(F, 4)); G.computeVertexNormals();
  if (hole) { for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], e = I[i + 2]; if (!hole((p.getX(a) + p.getX(b) + p.getX(e)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(e)) / 3)) K.push(a, b, e); } G.setIndex(K); }
  G.computeBoundingSphere(); const o = mesh(G, floorMat(size, roof), 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); return o;
}
