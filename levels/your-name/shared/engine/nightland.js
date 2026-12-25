// The land far below, by night, as one sees it from over the clouds: dark hills, and the lights of its towns, thick in the middle and
// thinner outwards, with lamps along the road from one town to the next. Seen through the gaps of a sea of cloud (cloudsea.js: gaps),
// which takes its warm light from below out of the same list.
//
//   nightLand(towns, { y, leave })     towns: [[x, z, metres from the middle to the edge, how many lights 0..1], ...], up to eight,
//                                      in the order in which the road goes through them. In the world's metres
//     leave   [x, z, radius]: here nothing is drawn (a real valley stands there)
// It is one flat sheet and has no end; no lamp is ever smaller than a dot of the picture (it would flicker), it grows paler instead.
import * as THREE from 'three';
import { once } from 'models/core.js';
import { SKY_GLSL, skyUniforms, BACK } from './skies.js';

export const TOWNS = 8, townList = (towns) => ({ nlT: { value: Array.from({ length: TOWNS }, (_, i) => new THREE.Vector4(...(towns[i] || [0, 0, 1, 0]))) }, nlN: { value: Math.min(TOWNS, towns.length) } });
export const TOWNS_GLSL = /* glsl */`uniform vec4 nlT[${TOWNS}]; uniform int nlN;
  // how much light goes up from the towns under this place, 0..1
  float townGlow(vec2 p) { float s = 0.0; for (int i = 0; i < ${TOWNS}; i++) { if (i >= nlN) break; vec2 q = p - nlT[i].xy; s += nlT[i].w * exp(-dot(q, q) / (1.4 * nlT[i].z * nlT[i].z)); } return min(s, 1.0); }`;
export function nightLand(towns, { y = -900, leave = null } = {}) {
  const m = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...skyUniforms(), ...townList(towns), nlL: { value: new THREE.Vector3(...(leave || [0, 0, 0])) } },
    vertexShader: 'varying vec3 vW; void main() { vec3 p = position; p.xz += cameraPosition.xz; vW = vec3(p.x, modelMatrix[3].y, p.z); vec3 v = vW - cameraPosition; float d = length(v); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + v * min(1.0, 900.0 / d), 1.0); }',
    fragmentShader: `varying vec3 vW; uniform vec3 nlL; ${SKY_GLSL + TOWNS_GLSL}
      // the lamps of one chequered ground with cells of so many metres: P how likely a cell has one, size: how large they are (metres); px: metres to a dot of the picture here
      vec3 lamps(vec2 p, float cell, float P, float size, float px, float seed) {
        vec2 g = p / cell, i = floor(g), f = fract(g) - 0.5; float h = skHash(i + seed), k = skHash(i * 1.3 + seed + 4.0), r = max(size * (0.7 + 0.6 * k), 0.70 * px), all = smoothstep(0.35, 0.80, px / cell); vec2 o = (vec2(skHash(i + seed + 1.7), skHash(i + seed + 8.3)) - 0.5) * 0.7;
        vec3 c = k < 0.60 ? vec3(1.0, 0.44, 0.10) : k < 0.88 ? vec3(1.0, 0.66, 0.34) : vec3(0.74, 0.92, 1.0); float d = length(f - o) * cell / r, m = skHash(i + seed + 2.9), b = step(h, P) * (0.25 + 1.6 * m * m * m) * exp(-d * d) * (0.90 + 0.10 * sin(skT * (1.0 + 2.0 * k) + h * 60.0)) * min(1.0, size * size * 1.8 / (r * r) + 0.10);
        return mix(c * b * 2.4, vec3(1.0, 0.46, 0.14) * P * min(size * size * 3.0 / (cell * cell), 0.12), all);
      }
      void main() {
        vec3 v = vW - cameraPosition; float far = length(v), px = length(fwidth(vW.xz)) * 0.7; vec2 p = vW.xz; if (nlL.z > 0.0 && distance(p, nlL.xy) < nlL.z) discard;
        // hills and valleys, only just to be told apart
        float hill = texture2D(skN, p / 2600.0).a * 0.55 + texture2D(skN, p / 900.0 + 0.3).r * 0.30 + texture2D(skN, p / 240.0).b * 0.15, side = texture2D(skN, (p + 26.0) / 900.0 + 0.3).r - texture2D(skN, (p - 26.0) / 900.0 + 0.3).r; vec3 c = mix(skSh * 0.20, skSh * 0.52, clamp(0.5 + 3.5 * side, 0.0, 1.0)) * (0.6 + 0.8 * hill);
        // the towns: streets lie one way in one and another way in the next, bend with the land, and no house stands on the steep
        float road = 1e6, along = 0.0, P = 0.0, n1 = texture2D(skN, p / 620.0 + 0.7).r, n2 = texture2D(skN, p / 620.0 + vec2(0.2, 0.4)).r, lump = texture2D(skN, p / 1100.0 + 0.13).g; vec2 q = p, bent = 70.0 * (vec2(n1, n2) - 0.5);
        for (int i = 0; i < ${TOWNS}; i++) { if (i >= nlN) break; vec4 t = nlT[i]; vec2 d = p - t.xy; float a = float(i) * 0.7 + 0.35, l = length(d + 2.0 * bent) / t.z, w = t.w * (1.10 * exp(-l * l * 2.4) + 0.12 * exp(-l * l * 0.6)) * smoothstep(0.68, 0.42, hill + 0.10 * l); if (w > P) { P = w; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (d + bent); }
          if (i > 0) { vec2 A = nlT[i - 1].xy, B = t.xy - A; float L = length(B); vec2 e = B / L, n = vec2(-e.y, e.x); float s0 = dot(p - A, e), s = clamp(s0, 0.0, L), way = sin(s / L * 3.14159) * (sin(s * 0.0050 + float(i)) * 0.055 + 0.045 * sin(s * 0.0021 + float(i) * 2.0)) * L, D = abs(dot(p - A, n) - way); if (s0 > 0.0 && s0 < L && D < road) { road = D; along = s; } } }
        // lit streets: rows of lamps, close together; between them windows, in clumps
        float some = P * (0.35 + 1.1 * smoothstep(0.25, 0.70, lump)); vec3 s = lamps(q, 13.0, some * 0.42, 1.0, px, 3.0) + lamps(q + 9.0, 31.0, some * 0.55, 1.7, px, 17.0) + 1.5 * lamps(q - 5.0, 83.0, some * 0.40, 2.6, px, 29.0);
        { vec2 g = q / vec2(97.0, 143.0), z = abs(fract(g) - 0.5) * vec2(97.0, 143.0), r = vec2(max(1.6, 0.75 * px)), u = (fract(q.yx / 23.0) - 0.5) * 23.0, on = exp(-(z * z + u * u) / (r * r)) * min(1.0, 4.5 / (r.x * r.x) + 0.12) * step(vec2(skHash(floor(g.xx) + 0.5), skHash(floor(g.yy) + 0.7)), vec2(0.75)); s += vec3(1.0, 0.44, 0.10) * min(P * 1.6, 1.0) * (1.5 * (on.x + on.y) * (1.0 - smoothstep(0.35, 0.8, px / 23.0)) + 0.045 * (exp(-z.x * z.x / (30.0 + px * px)) + exp(-z.y * z.y / (30.0 + px * px)))) + vec3(1.0, 0.44, 0.14) * 0.022 * some; }
        if (road < 40.0) { float r = max(1.9, 0.75 * px), z = (fract(along / 31.0) - 0.5) * 31.0, on = exp(-(road * road + z * z) / (r * r)) * min(1.0, 7.0 / (r * r) + 0.12); s += vec3(1.0, 0.44, 0.10) * (1.9 * on * (1.0 - smoothstep(0.35, 0.8, px / 31.0)) + 0.060 * exp(-road * road / (30.0 + px * px))); }
        c += s; // (the air between has the colour of the shade: down there it is night already, even while the foot of the sky still burns)
        vec3 air = mix(min(skHor * 0.8, skSh * 2.0), skSh, 0.6); c = mix(c, air, 0.60 * (1.0 - exp(-max(far - 500.0, 0.0) / 3200.0))); gl_FragColor = vec4(c, 1.0); }` });
  const o = new THREE.Mesh(once('night land', () => { const g = new THREE.RingGeometry(1, 9000, 32, 10).rotateX(-Math.PI / 2); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; }), m); o.name = 'the land below by night'; o.frustumCulled = false; o.renderOrder = BACK + 1; o.position.y = y; return o;
}
