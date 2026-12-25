// A tall wall of glass that shows what really stands before it: the houses over the way, the people who pass, the sky above them with its own
// clouds. No two panes hang quite alike and each of them bulges a little, so every one breaks the picture in its own way. Behind it is a hall:
// one looks into it where what is mirrored is dark, and where one stands straight before a pane.
//
//   const G = glassWall(W, { x, z, ry }, b0, b1)      an upright plane through (x, z) that looks along ry, as a thing would that is put down with that turn
//   G.show(o, ...)         what is to be seen in it: things that are in W already, before the glass. The sky needs no telling
//   G.only(o)              something in W that is seen nowhere but in the glass
//   mesh(plane, G.mat({ pane: [3.6, 3.2], name }))      the glass. uv: metres along the wall and up, so that the panes fall between their bars
//     back   how much it mirrors where one looks straight at it (0.36): from the side it is a mirror anyway        tint   the colour of what it gives back
//     tilt   [how far a pane may hang askew, how far it bulges] in radians ([0.020, 0.020])                       far    metres to what is seen in it (45)
//   skyGlass({ pane, back, name })     glass that lies aslant, a roof: it shows the sky alone
//
// The picture in it is drawn once more every frame, from behind the glass, with half the dots of the screen, while the line is between b0 and b1; so
// show it little, and light things. One wall at a time for the whole level.
import * as THREE from 'three';
import { held } from 'models/core.js';
import { unlit } from '../engine/mirror.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';

const DOTS = 480000, rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 }), eye = new THREE.PerspectiveCamera(), CLEAR = new THREE.Color(0, 0, 0), sets = new WeakMap();
eye.userData.thin = 0.6;
const GLASS = { mgT: { value: rt.texture }, mgM: { value: new THREE.Matrix4() }, mgK: held({ value: 0 }) }, p = new THREE.Vector3(), f = new THREE.Vector3(), t = new THREE.Vector3(), R = new THREE.Matrix4(), was = new THREE.Color();

function draw(W, S, r, cam, scene) {
  const b = W.st.beat, w = S.find((s) => b > s.b0 - 1 && b < s.b1 + 1 && s.list.length && !s.list.some((o) => (o.userData.clip || []).some((c) => c.constant < -1e8))); GLASS.mgK.value = 0; if (!w) return;      // (a place whose front has not begun is not there yet)
  p.setFromMatrixPosition(cam.matrixWorld); const away = (p.x - w.x) * w.nx + (p.z - w.z) * w.nz; if (away < 0.2) return; GLASS.mgK.value = 1;
  const h = Math.max(16, Math.round(Math.sqrt(DOTS / cam.aspect))), l = Math.max(16, Math.round(h * cam.aspect)); if (rt.width !== l || rt.height !== h) rt.setSize(l, h);
  const back = (v, d) => { v.x -= 2 * d * w.nx; v.z -= 2 * d * w.nz; return v; };      // to the other side of the glass
  R.extractRotation(cam.matrixWorld); f.set(0, 0, -1).applyMatrix4(R); t.copy(p).add(f); back(t, away + f.x * w.nx + f.z * w.nz); eye.position.copy(back(p, away)); eye.up.set(0, 1, 0).applyMatrix4(R); back(eye.up, eye.up.x * w.nx + eye.up.z * w.nz); eye.lookAt(t); eye.updateMatrixWorld();
  eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse); GLASS.mgM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  const root = W.root, all = root.children, need = r.shadowMap.needsUpdate, to = r.getRenderTarget(), bg = scene.background, al = r.getClearAlpha(); r.getClearColor(was);
  const seen = w.list.filter((o) => o.parent && (o.visible || o.userData.inGlass)); for (const o of seen) if (o.userData.inGlass) o.visible = true;
  root.children = seen.concat(unlit(W)); r.shadowMap.needsUpdate = false; scene.background = null; r.setClearColor(CLEAR, 0); r.setRenderTarget(rt); r.clear(); r.render(scene, eye);
  for (const o of seen) if (o.userData.inGlass) o.visible = false; r.setRenderTarget(to); r.setClearColor(was, al); scene.background = bg; r.shadowMap.needsUpdate = need; root.children = all;
}

const VERT = `#include <common>
  #include <clipping_planes_pars_vertex>
  varying vec3 vW, vN, vA; varying vec2 vU;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vA = normalize(vec3(vN.z, 0.0, -vN.x)); vU = uv; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
  }`;
const FRAG = (flat) => `#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec3 vW, vN, vA; varying vec2 vU; uniform sampler2D mgT; uniform mat4 mgM; uniform float mgK, gBack, gFar; uniform vec2 gPane, gTilt; uniform vec3 gTint;
  ${SKY_GLSL}
  float gHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  void main() {
    #include <clipping_planes_fragment>
    vec2 g = vU / gPane, id = floor(g), q = fract(g) - 0.5; float a = gHash(id + 3.0), b = gHash(id + 17.0), c = gHash(id + 31.0); vec2 lean = (vec2(a, b) - 0.5) * gTilt.x + q * gTilt.y * (0.3 + 1.4 * c);
    vec3 n0 = normalize(vN), up = cross(n0, vA) * (cross(n0, vA).y < 0.0 ? -1.0 : 1.0), v = normalize(vW - cameraPosition), n = normalize(n0 + vA * lean.x + up * lean.y), r = reflect(v, n), d = normalize(vec3(r.x, max(r.y, 0.015), r.z));
    vec3 seen = skyCol(d, 0.0); if (r.y < 0.0) seen = mix(seen, skHor * vec3(0.52, 0.44, 0.40), smoothstep(0.0, 0.10, -r.y));
    ${flat ? '' : `if (mgK > 0.5) { vec4 w = mgM * vec4(vW + r * gFar, 1.0); vec2 k = w.xy / w.w, e = vec2(dFdx(vU.x), 0.0); vec4 s = texture2D(mgT, clamp(k, 0.003, 0.997)); s.a = clamp(s.a, 0.0, 1.0); seen = seen * (1.0 - s.a) + s.rgb; }`}
    float look_ = clamp(-dot(v, n), 0.0, 1.0), F = gBack + (0.97 - gBack) * pow(1.0 - look_, 3.0); seen *= mix(gTint, vec3(1.0), 0.6 * pow(1.0 - look_, 3.0)) * (0.95 + 0.10 * c);
    vec2 m = (0.5 - abs(q)) * gPane; float e = max(fwidth(vU.x), fwidth(vU.y)); seen *= mix(1.0, 0.72, (1.0 - smoothstep(0.03, 0.07 + e, min(m.x, m.y))) * (1.0 - smoothstep(0.1, 0.6, e)));
    gl_FragColor = vec4(seen * F, F);
  }`;
const pane = (flat, { pane: P = [3.6, 3.2], back = 0.36, tint = 0xdcebf4, tilt = [0.020, 0.020], far = 45, name = 'glass' } = {}) => {
  const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: VERT, fragmentShader: FRAG(flat),
    uniforms: { ...skyUniforms(), ...GLASS, gPane: { value: new THREE.Vector2(...P) }, gBack: { value: back }, gFar: { value: far }, gTilt: { value: new THREE.Vector2(...tilt) }, gTint: { value: new THREE.Color(tint) } } }); m.name = name; return m; };

export function glassWall(W, { x, z, ry }, b0, b1) {
  while (W.raw) W = W.raw; let S = sets.get(W); if (!S) { sets.set(W, S = []); const all = S; W.before((r, cam, scene) => draw(W, all, r, cam, scene)); }
  const list = []; S.push({ x, z, nx: Math.sin(ry), nz: Math.cos(ry), b0, b1, list });
  return { show: (...o) => { list.push(...o.flat().filter(Boolean)); }, only: (o) => { o.visible = false; o.userData.inGlass = true; list.push(o); return o; }, mat: (o) => pane(false, o) };
}
export const skyGlass = (o) => pane(true, o);
