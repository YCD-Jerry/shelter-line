// Somebody seen against the light: only the shape is left, dark, with a thin edge where the sun comes round it, and below a
// little paler, as if the air were in between. No face, no hands, no folds: what tells who it is, is the outline.
//
//   const S = silhouette(mitsuha({ look: 'uniform', pose: 'run' }), { dark, pale, edge })      the figure itself, its materials changed
//     dark, pale   its colour at the head and at the feet      edge: the colour of the light round it
//     own          how much of their own colours is still seen in that shade, 0..1; tint: what the shade does to them
//   S.userData.cut    { value: [from, to] } what is seen of it, in metres over its feet (life size): two shapes in one place can
//                     so go over into each other from the feet up. change(b, at, takes) in here gives the height
import * as THREE from 'three';

export const TALL = 1.95;
export function silhouette(o, { dark = 0x141c4a, pale = 0x3a4c94, edge = 0xffe6c8, k = 0.5, own = 0, tint = [0.50, 0.56, 0.80] } = {}) {
  const U = { shDark: { value: new THREE.Color(dark) }, shPale: { value: new THREE.Color(pale) }, shOwn: { value: own }, shTint: { value: new THREE.Vector3(...tint) }, shEdge: { value: new THREE.Color(edge).multiplyScalar(k) }, shCut: { value: new THREE.Vector2(-1, 9) }, shAt: { value: new THREE.Vector2(0, 1) } }, was = new Map();
  const of = (m, line) => { if (was.has(m)) return was.get(m); const q = m.clone(), own = m.onBeforeCompile; q.defines = { ...m.defines };      // (a copied material loses them, and the finish then hemmed every drawn line and every lock in white)
    const key = m.customProgramCacheKey(); q.customProgramCacheKey = () => key + ' against the light' + (line ? ' line' : ''); q.onBeforeCompile = function (s, r) { own.call(this, s, r);      // (as it is now: the finish, look.js, is laid on the copy later, and must not come with the original once more)
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vShY; uniform vec2 shAt;').replace('#include <project_vertex>', '#include <project_vertex>\n vShY = ((inverse(viewMatrix) * mvPosition).y - shAt.x) / shAt.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShY; uniform vec3 shDark, shPale, shEdge; uniform vec2 shCut; uniform float shOwn; uniform vec3 shTint;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vShY < shCut.x || vShY > shCut.y) discard;').replace('#include <opaque_fragment>', `{ vec3 c_ = mix(shPale, shDark, smoothstep(-0.1, 1.15, vShY)); c_ = mix(c_, outgoingLight * shTint, shOwn); ${line ? '' : `
        #if NUM_DIR_LIGHTS > 0
          vec3 n_ = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0); vec2 to_ = directionalLights[0].direction.xy; to_ /= max(length(to_), 0.05); float in_ = 1.0;
          #ifdef USE_COLOR
            in_ = smoothstep(0.012, 0.024, max(vColor.r, max(vColor.g, vColor.b)));      // (the drawn lines, and the far side of a lock seen between two others, catch no light)
          #endif
          c_ += shEdge * smoothstep(0.62, 0.95, dot(n_.xy, to_)) * smoothstep(0.80, 0.30, n_.z) * in_ * (gl_FrontFacing ? 1.0 : 0.0);
        #endif`}
        // (where one shape goes over into the next there is a line of light)
        float d_ = min(abs(vShY - shCut.x), abs(vShY - shCut.y)); c_ += shEdge * 1.2 * exp(-d_ * d_ * 9000.0); outgoingLight = c_; }
      #include <opaque_fragment>`); }; was.set(m, q); return q; };
  o.traverse((m) => { if (m.isMesh && m.material) m.material = Array.isArray(m.material) ? m.material.map((q) => of(q, /outline/.test(m.name))) : of(m.material, /outline/.test(m.name)); });
  o.userData.cut = U.shCut; o.userData.level = (y, size) => U.shAt.value.set(y, size); return o;
}
