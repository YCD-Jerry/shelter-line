// A sea of cloud, seen from above: heads that catch the light, hollows that lie in shade. Its shape, and how light falls through it
// from every side, come out of tools/clouds (sea) and are kept in two pictures that tile:
//   sea-a   how high it stands, light from above, light from +x        sea-b   light from -x, from +z, from -z
// They are laid down twice, once as large as a heap and once four times as large and aslant, so nothing is seen to come again.
// It has no end: it goes along with the camera, in a fan that is fine near by and wide far off, out to where the sky begins.
import * as THREE from 'three';
import { once } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from './skies.js';
import { load, picture } from './clouds.js';
import { LOOKCFG } from './look.js';

const P = typeof window === 'undefined' ? [] : await Promise.all(['sea-a', 'sea-b'].map(load)), REACH = 4200;
// (a corner of the net: how far to the side of where we look, -1..1; how far off; how far to the next one)
const fan = () => once('cloudfan', () => {
  const low = LOOKCFG.phone || LOOKCFG.low, A = low ? 100 : 150, k = low ? 0.034 : 0.021, R = []; for (let r = 6; r < REACH; r += Math.max(1.6, r * k * (r < 500 ? 1 : 2))) R.push(r); R.push(REACH); const p = [], ix = []; for (let j = 0; j < R.length; j++) for (let i = 0; i <= A; i++) p.push(i / A * 2 - 1, R[j], (R[Math.min(R.length - 1, j + 1)] - R[Math.max(0, j - 1)]) / 2);
  for (let j = R.length - 2; j >= 0; j--) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e5, -1e5, -1e5), new THREE.Vector3(1e5, 1e5, 1e5)); return g;
});
// w: a place on the ground -> where it lies in the picture, laid down as large as a heap (xy) and four times as large (zw)
const LAY = /* glsl */`uniform sampler2D seA, seB; uniform vec2 seK; const mat2 ASLANT = mat2(0.8253, -0.5646, 0.5646, 0.8253);
  vec4 seaAt(vec2 w) { return vec4(w / seK.y + vec2(skT * 0.0009, 0.0), ASLANT * w / (seK.y * 4.3) + vec2(0.37, 0.61 + skT * 0.0002)); }
  // how high the sea stands there, in parts of high; l: how coarsely it is looked at
  float seaTop(vec4 u, float l) { float low = textureLod(seA, u.xy, 6.0).r, h = 5.6 * (textureLod(seA, u.xy, l).r - low) + 1.3 * (low - 0.32) + 2.2 * (textureLod(seA, u.zw, max(l - 2.1, 0.0)).r - 0.32); return h < 0.0 ? 0.55 * h : h / (1.0 + 0.40 * h); }`;
// high: how far its heads stand over y; heaps grow wider with it. bowl: { x, z, dx, dz, wide, long }: two straight sides and round ends, long along (dx, dz), that has no cloud over it. hole: [x, z, r, how open 0..1]
export function cloudSea({ high = 9, y0 = 0, hole = [0, 0, 0, 0], bowl = null, wide = 21 } = {}) {
  const q = bowl || { x: 0, z: 0, dx: 1, dz: 0, wide: 1, long: 1 }, [a, b] = ['a', 'b'].map((n, i) => { const t = picture(P[i], 'sea ' + n, { tall: true }); t.anisotropy = LOOKCFG.phone ? 4 : 8; return t; });
  const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, side: THREE.DoubleSide, uniforms: { ...skyUniforms(), seA: { value: a }, seB: { value: b }, seK: { value: new THREE.Vector2(high, high * wide) }, cO: { value: new THREE.Vector4(...hole) }, cE: { value: new THREE.Vector4(q.x, q.z, q.dx, q.dz) }, cF: { value: new THREE.Vector3(q.wide, q.long, bowl ? 1 : 0) } },
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vW, vN; uniform float skT; uniform vec4 cO, cE; uniform vec3 cF; ${LAY}
      float top(vec2 p, float l) {
        vec4 u = seaAt(p); float r = distance(p, cameraPosition.xz), y = seK.x * (1.0 + 2.2 * smoothstep(140.0, 1300.0, r)) * seaTop(u, l), o = cO.z > 0.0 || cF.z > 0.0 ? 0.10 * (textureLod(seA, u.zw, 4.0).r - 0.3) : 0.0;
        if (cO.z > 0.0) y -= 34.0 * cO.w * (1.0 - smoothstep(0.52, 1.02, length((p - cO.xy) / cO.z) + o));
        if (cF.z > 0.0) { vec2 d = p - cE.xy; float c = (d.y * cE.z - d.x * cE.w) / cF.x, e = max(0.0, abs(dot(d, cE.zw)) - cF.y + cF.x) / cF.x; y -= 70.0 * cF.z * (1.0 - smoothstep(0.86, 1.04, sqrt(c * c + e * e) + o)); }
        return y;
      }
      void main() {
        vec2 f = -vec2(viewMatrix[0][2], viewMatrix[2][2]) + (viewMatrix[1][2] > 0.0 ? vec2(viewMatrix[0][1], viewMatrix[2][1]) : vec2(0.0)); f = normalize(f + vec2(1e-5, 0.0)); float a = position.x * 1.36, e = position.z;
        vec2 p = cameraPosition.xz - f * 34.0 + mat2(cos(a), sin(a), -sin(a), cos(a)) * f * position.y; float l = log2(max(e / seK.y * float(textureSize(seA, 0).x), 1.0)), y = top(p, l);
        vN = vec3(y - top(p + vec2(e, 0.0), l), e, y - top(p + vec2(0.0, e), l)); vW = vec3(p.x, modelMatrix[3].y + y, p.y);
        vec3 v = vW - cameraPosition; float d = length(v); if (d > 600.0) v *= (600.0 + 380.0 * (1.0 - exp((600.0 - d) / 380.0))) / d;      // (what the camera's eye does not reach is drawn nearer, in its place)
        vec4 mvPosition = viewMatrix * vec4(cameraPosition + v, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying vec3 vW, vN;` + SKY_GLSL + LAY + `
      // the part of a light from s that a place sends on: a, b its two pictures
      float seaFall(vec3 s, vec3 a, vec3 b) { vec3 w = s * s; return w.x * (s.x > 0.0 ? a.b : b.r) + w.y * a.g + w.z * (s.z > 0.0 ? b.g : b.b); }
      void main() {
        #include <clipping_planes_fragment>
        vec3 v = vW - cameraPosition; float far = length(v); v /= far; vec4 u = seaAt(vW.xz);
        vec3 a = texture2D(seA, u.xy).rgb, b = texture2D(seB, u.xy).rgb, A = texture2D(seA, u.zw).rgb, B = texture2D(seB, u.zw).rgb, c = texture2D(seA, u.xy * 5.3 + 0.37).rgb, d = texture2D(seB, u.xy * 5.3 + 0.37).rgb;
        float open = clamp((a.b + b.r + b.g + b.b) * (0.42 + 0.34 * (A.b + B.r + B.g + B.b)) * 0.55, 0.0, 1.4);
        // (light from a sun that is almost down still falls a little from above)
        vec3 s = normalize(vec3(skSunV.x, max(skSunV.y, 0.0) + 0.10, skSunV.z)), S = vec3(ASLANT * s.xz, s.y).xzy;
        float l = max(seaFall(s, a, b) - 0.10, 0.0) * (0.35 + 1.55 * seaFall(S, A, B)) * (0.55 + 1.05 * seaFall(s, c, d)); l = smoothstep(0.06, 0.50, l);
        vec3 k = mix(skSh * (0.46 + 0.60 * open), skLit, l);
        float near = max(dot(v, normalize(vec3(skSunV.x, max(skSunV.y, 0.0) - 0.10, skSunV.z))), 0.0); near *= near; near *= near; near *= near; k += skSunC * near * (0.10 + 0.80 * l) * skAmt.w;
        if (skCo.x > 0.01) { vec3 m = normalize(vec3(cos(skCh.x), 0.45, sin(skCh.x))); k += vec3(0.20, 0.36, 0.66) * skCo.x * seaFall(m, a, b) * (0.3 + 1.2 * seaFall(vec3(ASLANT * m.xz, m.y).xzy, A, B)); }
        // (where a head turns away from us it is thin: there it goes over softly into what lies behind it, and lets light through)
        float turn = abs(dot(normalize(vN), v)) / (abs(v.y) + 0.03) + 0.9 * (c.r - 0.32), rim = 1.0 - smoothstep(0.10, 1.00, turn); k += (skLit * 0.10 + skSunC * near * 0.45 * skAmt.w) * rim;
        vec3 air = skHor + skSunC * near * 0.12; k = mix(k, air, 0.62 * (1.0 - exp(-far / 1500.0))); k = mix(k, air, smoothstep(0.45, 0.96, far / ${REACH.toFixed(1)}));
        gl_FragColor = vec4(k + skPillar(v), smoothstep(0.0, 0.55, turn)); }` });      // (its far side is drawn first: fan)
  const o = new THREE.Mesh(fan(), m); o.name = 'cloud sea'; o.position.y = y0; o.renderOrder = -5; o.frustumCulled = false; return o;
}
