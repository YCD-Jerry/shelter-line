// Water that lies still: a lake, a pond, a moat. It shows the sky (skies.js) and, where it is told to, what stands round it
// (mirror.js). Three things make it look like water and not like glass:
//   - ripples lean towards and away from us, so far off everything in it is drawn out downwards, and small waves that are finer
//     than a dot of the picture are not lost, they make the mirror rough (the third number of the wave picture keeps count)
//   - wind: patches where it is ruffled and pale strips where it lies calm, the way one sees them from a hill
//   - a low sun (or the moon) breaks up on it into single sparks, close together under it, fewer to the sides
import * as THREE from 'three';
import { once, rng } from 'models/core.js';
import { skyUniforms, SKY_GLSL } from './skies.js';
import { MIRROR, MIRROR_GLSL } from './mirror.js';

// the waves, a square that tiles: r, g how the water leans, b how much it leans in all (squared), a how high it stands
const M = 4;            // (the steepest lean the picture can hold)
const waveTex = () => once('waves', () => {
  const N = 256, r = rng(19), S = new Float32Array(N).map((_, i) => Math.sin(i / N * 2 * Math.PI)), W = [];
  for (let i = 0; i < 90; i++) { const k = 3 * Math.pow(18, Math.pow(r(), 0.8)), a = 0.5 + (r() + r() - 1) * 1.5, x = Math.round(k * Math.cos(a)), z = Math.round(k * Math.sin(a)), l = Math.hypot(x, z) || 1; W.push([x, z, Math.floor(r() * N), 1 / Math.pow(l, 0.35), l]); }
  let sum = 0; for (const w of W) sum += w[3] * w[3] / 2; const s = 1 / Math.sqrt(sum), D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0, h = 0; for (const [i, j, p, k, l] of W) { const q = ((i * x + j * y + p) % N + N) % N, c = S[(q + N / 4) % N] * k * s; a += c * i / l; b += c * j / l; h += S[q] * k * s * 3 / l; } const o = (y * N + x) * 4, f = (v) => Math.max(0, Math.min(255, Math.round((v / M * 0.5 + 0.5) * 255))); D[o] = f(a); D[o + 1] = f(b); D[o + 2] = Math.min(255, Math.round((a * a + b * b) / (M * M) * 255)); D[o + 3] = Math.max(0, Math.min(255, Math.round(128 + 60 * h))); }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
});
const WAVES = { value: null };

// deep: its own colour, seen where one looks down into it; clear: how much of that shows (0 a mirror from everywhere, 1 only at
// a flat angle); ripple: how rough it is; scale: the size of its waves; glint: how strongly the sun breaks up on it; mirror: how
// much of what stands round it is seen in it (say which: reflects() in mirror.js); open: metres after which it melts into the
// foot of the sky, for water that has no other shore; haze: [from, to, most] how it goes over into the air
// (metres, metres, 0..1), without it only as much as the hills behind it do; windy: how much more of it is ruffled (0.1: about half)
export function waterMat({ deep = 0x1c4a6a, clear = 0.45, ripple = 0.05, scale = 0.09, glint = 1, name = 'lake', extra = '', uniforms = {}, mirror = 0, open = 0, haze = null, windy = 0 } = {}) {
  WAVES.value ||= waveTex();
  const m = new THREE.ShaderMaterial({ clipping: true, fog: false, uniforms: { ...skyUniforms(), wW: WAVES, wDeep: { value: new THREE.Color(deep) }, wP: { value: new THREE.Vector4(clear, ripple, scale, glint) }, ...(mirror ? MIRROR : {}), ...uniforms },
    vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vW; varying float vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vP = projectionMatrix[1][1] * 0.5; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vW; varying float vP; uniform vec3 wDeep; uniform vec4 wP; uniform sampler2D wW;' + SKY_GLSL + (mirror ? MIRROR_GLSL : '') + `
      // one sheet of waves: how it leans here, and (z) how much of its lean is too fine to be seen from here
      vec3 waves(vec2 p) { vec4 t = texture2D(wW, p); vec2 s = (t.rg * 2.0 - 1.0) * ${M.toFixed(1)}; return vec3(s, max(t.b * ${(M * M).toFixed(1)} - dot(s, s), 0.0)); }
      void main() {
        #include <clipping_planes_fragment>
        vec3 e = vW - cameraPosition; float far = length(e); vec3 v = e / far; vec2 q = vW.xz * wP.z, along = normalize(v.xz + 1e-5), side = vec2(-along.y, along.x);
        // the wind: long strips across it, ruffled ones and calm ones, that wander slowly
        vec2 wq = vec2(dot(vW.xz, vec2(0.8, 0.6)), dot(vW.xz, vec2(-0.6, 0.8))); float gust = texture2D(skN, wq * vec2(0.0021, 0.0062) + vec2(skT * 0.0011, 0.13)).a * 0.54 + texture2D(skN, wq * vec2(0.0075, 0.021) + vec2(skT * 0.0024, 0.4)).r * 0.30 + texture2D(skN, wq * vec2(0.022, 0.094) + vec2(skT * 0.004, 0.7)).b * 0.16, wind = smoothstep(${(0.42 - windy).toFixed(3)}, ${(0.70 - windy).toFixed(3)}, gust), k = wP.y * mix(0.10, 0.70, wind);
        vec3 a = waves(q * 0.9 + vec2(skT * 0.020, skT * 0.012)), b = waves(vec2(q.y, -q.x) * 2.3 + vec2(0.37 - skT * 0.030, skT * 0.017)), g = waves(q * 0.21 + vec2(-skT * 0.006, skT * 0.005));
        vec2 lean = (a.xy * 0.62 + b.xy * 0.50 + g.xy * 0.34) * k; float rough = sqrt((a.z * 0.38 + b.z * 0.25 + g.z * 0.12) * k * k + 0.000004);
        vec3 N = normalize(vec3(-lean.x, 1.0, -lean.y)), r = reflect(v, N); r.y = abs(r.y) + rough * 0.55 * (1.0 - smoothstep(0.0, 0.35, -v.y));
        // where the wind goes over it one sees the little slopes that lean to us, and in them the sky higher up instead of the shore
        float ruffled = wind * wind; r.y += 0.20 * ruffled * (1.0 - smoothstep(0.10, 0.60, -v.y)); r = normalize(r);
        // (seen flat, a rough lake is never quite a mirror: what leans away from us is hidden, what leans to us shows its depth)
        float cs = clamp(max(dot(-v, N), 0.0) + rough * 0.7, 0.0, 1.0), f = 1.0 - cs; f = f * f * f * (0.6 * f * f + 0.4); f = mix(max(0.04, 1.0 - wP.x), 1.0, f);
        skSoft = vec2(0.0015 + rough * (0.3 + 1.4 * max(-v.y, 0.0)), 0.003 + rough * 1.5); vec3 c = skyCol(r, 0.0);
        ${mirror ? `{ vec4 l = mirrorOf(vW, vec2(dot(lean, side) * (0.35 + 1.6 * max(-v.y, 0.0)), dot(lean, along) * -2.0) * vP, (0.002 + rough * 0.8) * vP) * (1.0 - 0.62 * ruffled); c = mix(c, c * (1.0 - l.a) + l.rgb * 0.86, ${mirror.toFixed(2)}); }` : ''}
        c = mix(wDeep * (0.6 + 0.6 * (skMid + skHor) * 0.5), c, f);
        // the sun on it: first the light of all the sparks too small to be seen alone, then those one can see
        { vec3 h = normalize(skSunV + vec3(0.0, 0.02, 0.0) - v); vec2 sl = h.xz / max(h.y, 0.05); float w = 0.030 + wP.y * 0.8 * mix(0.6, 1.3, wind), P = exp(-dot(sl, sl) / (2.0 * w * w)) * wP.w * skAmt.w * smoothstep(0.0, 0.10, skSunV.y + 0.06);
          if (P > 0.002) { c += skSunC * P * 0.10; vec2 gq = vec2(atan(v.z, v.x) * 330.0, 3300.0 / far); for (int j = 0; j < 2; j++) { vec2 o = gq * (j == 0 ? 1.0 : 0.52) + float(j) * 7.3; o.x += 13.0 * skHash(vec2(floor(o.y), 3.0)); vec2 i = floor(o), z = fract(o) - 0.5; float h1 = skHash(i + 1.7), tm = skT * (0.9 + 1.6 * h1) + h1 * 17.0, on = step(1.0 - min(0.92, P * 0.62), skHash(i + floor(tm))) * sin(3.14159 * fract(tm)); z.x += (h1 - 0.5) * 0.4; c += skSunC * on * (j == 0 ? 1.0 : 1.7) * (1.0 - smoothstep(0.10, 0.42, length(z * vec2(0.9, 2.1)))) * 2.4 * smoothstep(4.0, 16.0, far); } } }
        ${extra}
        c = mix(c, skHor, ${open ? `smoothstep(${(open * 0.35).toFixed(1)}, ${open.toFixed(1)}, far)` : haze ? `${haze[2].toFixed(2)} * smoothstep(${haze[0].toFixed(1)}, ${haze[1].toFixed(1)}, far)` : '0.55 * (1.0 - exp(-far / 1900.0))'});
        gl_FragColor = vec4(c, 1.0); }` }); m.name = name; return m;
}
export const water = (w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), waterMat(o)); m.name = 'water'; return m; };
