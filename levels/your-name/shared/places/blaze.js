// A fire far off at night and the smoke that stands over it: a column that rolls upward, bends with the wind and thins out. Its foot
// is lit from below, further up it is a dark blue thing that hides the stars. It rolls slowly and never flickers.
//
//   const fire = blaze(W, { x, y, z, from, to, size, wind, start })
//     x, y, z     where it burns (y: the ground there; what stands before it hides its foot)
//     from, to    from which beat to which it is there      start   the beat at which it breaks out; not given: it has been burning for a while
//     size        how high the smoke reaches, metres: seen best from three to ten times as far
//     wind        [x, z]: how far its top has been blown to the side, in parts of size
//     thick       how dense the smoke is, 0..1 (0.9)         wide     how broad the fire is, in parts of size (0.16)
// Gives back { meshes, power }: the meshes are in the world already; hand them on to reflects(W, fire.meshes, a, b, y) where water lies
// before it. fire.power = 0..1 how fiercely it burns, may be changed while it plays.
//
// How the smoke is made: puffs (the single clouds of tools/clouds, which know how light falls through them from six sides) are born at the
// fire one after the other, rise, grow, turn and fray. All of it is worked out in the vertex shader from the time alone. They are always
// drawn in the order of their age, each one handing its place on to the next: so nothing pops, whatever the moment one looks.
import * as THREE from 'three';
import { held, once } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';
import { FALL, puffPics } from '../engine/cloudsea.js';
import { LOOKCFG } from '../engine/look.js';

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, FAR = 1e5;
const quads = (n) => once('blaze' + n, () => { const p = [], ix = []; for (let j = 0; j < n; j++) { for (let c = 0; c < 4; c++) p.push(c & 1 ? 1 : -1, c > 1 ? 1 : -1, j); const o = j * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; });
// where we look from, and the two sides of a picture that is turned to us and stands upright
const FACE = 'vec3 c = o, f = normalize(c - cameraPosition), r = normalize(cross(f, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)), u = cross(r, f);';
const LIFE = 72;      // how long a puff lives, from the fire to where it is gone, for a column a hundred metres high: by the clock of the sky (skT, 1.4 to a beat), so about half a minute

export function blaze(W, { x, y = 0, z, from, to = 1e9, size = 90, wind = [0.35, 0.15], start = null, thick = 0.9, wide = 0.16 } = {}) {
  const N = LOOKCFG.phone || LOOKCFG.low ? 34 : 56, P = held({ power: 1 }), k = held({ value: 0 }), old = held({ value: 1 }), life = LIFE * Math.sqrt(size / 100);
  const U = { ...skyUniforms(), ...puffPics(), blK: k, blOld: old, blS: { value: new THREE.Vector4(size, wide, thick, N) }, blW: { value: new THREE.Vector2(...wind) } };
  const HEAD = `uniform float blK, blOld; uniform vec4 blS; uniform vec2 blW;`, mat = (vert, frag, o = {}) => new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, ...o,
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      uniform float skT; ${HEAD} varying vec2 vU; ${vert.replace('END', 'vec4 mvPosition = viewMatrix * vec4(w, 1.0); gl_Position = blK < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n')}`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      ${HEAD} varying vec2 vU; ${SKY_GLSL} ${frag.replace('{', '{\n#include <clipping_planes_fragment>\n')}` });

  const smoke = new THREE.Mesh(quads(N), mat(`varying vec3 vL, vC; varying vec4 vS; float h1(float n) { return fract(sin(mod(n, 311.0) * 12.9898) * 43758.5453); }
      void main() {
        // the oldest is drawn first. s: how many have been born by now
        float s = skT * ${(N / life).toFixed(4)}, slot = ${(N - 1).toFixed(1)} - position.z, age = (slot + fract(s)) / blS.w, id = floor(s) - slot, a = h1(id), b = h1(id + 0.37), e = h1(id + 0.71), S = blS.x;
        vec3 o = modelMatrix[3].xyz; float up = age * (1.40 - 0.40 * age), way = b * 6.28318;
        // it goes straight up at first and is then taken along by the wind, in long slow bends
        o.y += S * (0.035 + 0.965 * up); o.xz += S * (blW * pow(up, 1.7) + vec2(0.030, -0.022) * sin(up * 9.0 - skT * 0.05) * up);
        o += S * (blS.y * 0.36 + 0.17 * up) * sqrt(a) * vec3(cos(way), 0.45 * (e - 0.5), sin(way));
        ${FACE} float g = S * (blS.y * 1.05 + 0.40 * up) * (0.78 + 0.50 * e), t = way + (a - 0.5) * (1.2 + 2.6 * age), cs = cos(t), sn = sin(t), flip = e > 0.5 ? 1.0 : -1.0; vec2 q = position.xy; vec3 r1 = r * cs + u * sn, u1 = u * cs - r * sn, w = c + (r1 * q.x + u1 * q.y) * g * 0.5;
        // (most are thick heaps, one in four is a torn one)
        float kind = floor(h1(id + 0.13) * 4.0) + (h1(id + 0.91) > 0.74 ? 4.0 : 0.0); vU = (vec2(mod(kind, 4.0), floor(kind / 4.0)) + 0.5 + 0.496 * vec2(q.x * flip, -q.y)) * vec2(0.25, 0.5); r1 *= flip;
        vec3 l = modelMatrix[3].xyz + vec3(0.0, 0.03 * S, 0.0) - w; float d = length(l); l /= d; vL = vec3(dot(l, r1), dot(l, u1), dot(l, f)); l = normalize(vec3(cos(skCh.x), 0.9, sin(skCh.x))); vC = vec3(dot(l, r1), dot(l, u1), dot(l, f));
        // what comes to it from the fire; how frayed it is; how much of it there is; how high it has come
        vS = vec4(exp(-d / (0.23 * S)), age, smoothstep(0.0, 0.05, age) * (1.0 - smoothstep(0.70, 1.0, age)) * (1.0 - smoothstep(blOld - 0.12, blOld, age)), up);
        END }`.replace('varying vec3 vL', 'uniform vec2 skCh; varying vec3 vL'),
    `varying vec3 vL, vC; varying vec4 vS; uniform sampler2D puA, puB; ${FALL}
      void main() {
        vec3 a = texture2D(puA, vU).rgb, b = texture2D(puB, vU).rgb; float lo = 0.06 + 0.34 * vS.y * vS.y, A = smoothstep(lo, lo + 0.46, a.r) * vS.z * blS.z * (1.0 - 0.32 * vS.w) * blK; if (A < 0.004) discard;
        // by itself it is a dark thing: a little of the night from above, the light of the comet on its shoulders
        vec3 c = mix(skSh, skMid, 0.35) * (0.16 + 0.34 * puFall(normalize(vec3(0.0, 1.0, 0.0) + 0.6 * vC), a, b)); if (skCo.x > 0.01) c += vec3(0.10, 0.19, 0.36) * min(skCo.x, 1.6) * puFall(vC, a, b);
        // and the fire from below: yellow where it is close, red where little of it still comes
        float l = smoothstep(0.12, 0.95, puFall(vL, a, b)) * vS.x * blK; c += vec3(3.0, 0.52, 0.07) * l + vec3(1.9, 1.25, 0.30) * l * l;
        // (far off the night lies over it)
        c = mix(c, skHor, 0.16); gl_FragColor = vec4(c, A); }`));
  smoke.name = 'smoke of a fire'; smoke.renderOrder = -3;

  // the fire itself: tongues of a slow flame, broad at the foot
  const flame = new THREE.Mesh(quads(1), mat(`void main() { vec3 o = modelMatrix[3].xyz; ${FACE} vU = vec2(position.x, position.y * 0.5 + 0.5); vec3 w = c + r * position.x * blS.x * blS.y * 1.15 + vec3(0.0, 1.0, 0.0) * blS.x * blS.y * (-0.10 + 0.95 * vU.y); END }`,
    `void main() {
        float x = vU.x, y = vU.y, n = texture2D(skN, vec2(x * 0.34 + 0.13, y * 0.15 - skT * 0.028)).r - 0.5, m = texture2D(skN, vec2(x * 0.95 + 0.61, y * 0.34 - skT * 0.050)).g - 0.5; x += (0.55 * n + 0.20 * m) * y;
        float top = 0.26 + 0.70 * smoothstep(0.34, 0.70, texture2D(skN, vec2(x * 0.85 + 0.37, skT * 0.006)).r), v = (1.0 - x * x * 1.3) * top - y + 0.16 * m, A = smoothstep(-0.03, 0.10, v) * smoothstep(0.05, 0.34, y - 0.10 * x * x + 0.8 * m * (1.0 - y)) * blK; A *= A; if (A < 0.004) discard;
        gl_FragColor = vec4(mix(vec3(1.4, 0.20, 0.02), mix(vec3(2.6, 0.72, 0.10), vec3(3.2, 1.75, 0.55), smoothstep(0.26, 0.62, v)), smoothstep(0.02, 0.28, v)), A); }`));
  flame.name = 'a fire far off'; flame.renderOrder = -2.9;

  // its light on what stands round it and in the air: laid a little before it, so that it falls on the near trees too
  const glow = new THREE.Mesh(quads(1), mat(`void main() { vec3 o = modelMatrix[3].xyz + vec3(0.0, 0.05 * blS.x, 0.0); ${FACE} c -= f * 0.42 * blS.x; vU = position.xy; vec3 w = c + (r * position.x + u * position.y * 0.80) * blS.x * 0.95; END }`,
    `void main() { float d2 = dot(vU, vU), a = max(1.0 - d2, 0.0); a *= a; gl_FragColor = vec4((vec3(0.80, 0.21, 0.04) * exp(-d2 * 26.0) + vec3(0.26, 0.075, 0.028) * exp(-d2 * 6.0)) * a * blK, 0.0); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  glow.name = 'the light of a fire'; glow.renderOrder = -3.1;

  const meshes = [smoke, flame, glow]; for (const o of meshes) { o.castShadow = o.receiveShadow = false; o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), FAR); o.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-FAR, -FAR, -FAR), new THREE.Vector3(FAR, FAR, FAR)); o.frustumCulled = false; W.add(o, x, z, { y }); }
  W.each((b) => { const on = smooth((b - from + 1) / 1) * (1 - smooth(b - to)); k.value = on * P.power * (start === null ? 1 : smooth((b - start) / 1.5)); old.value = start === null ? 1.2 : Math.min(1.2, Math.max(0, 0.04 + (b - start) * 1.4 / life)); for (const o of meshes) o.visible = k.value > 0.004; });
  return { meshes, get power() { return P.power; }, set power(v) { P.power = v; } };
}
