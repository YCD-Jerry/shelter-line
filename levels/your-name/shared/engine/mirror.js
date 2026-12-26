// The wet street's mirror: what stands on it, drawn once more upside down into a small picture of its own, and the ground's
// shader lays that picture where water stands. Only what is told to be in it (reflects) is drawn, and only while the line
// is in a place that has wet ground. One mirror for the level, at one height at a time: a street lies at height 0, a lake
// further down. (What reaches under that height, like the hills that go on under a lake, is cut off there.)
import * as THREE from 'three';
import { held, once } from 'models/core.js';
import { skyUniforms, SKY_GLSL, BACK } from './skies.js';
import { LOOKCFG } from './look.js';

const rt = new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType, samples: 4 }), vc = new THREE.PerspectiveCamera(), CLEAR = new THREE.Color(0, 0, 0);      // (smooth edges, or a lamp in a polished floor has steps like a staircase; a phone goes without: they cost it 11 MB)
vc.userData.thin = 0.6;      // (woods by the ten thousand: in a picture this small, and moved by the waves, so many of their trees do)
export const MIRROR = { mrT: { value: rt.texture }, mrM: { value: new THREE.Matrix4() }, mrK: held({ value: 0 }) };
// What is drawn in a mirror is drawn without lamps (its shade alone). But a picture with no lamp at all needs a second program for every material in it,
// and three.js, seeing the number of lamps change twice a frame, looks up the program of everything there is anew each time: a stop at the first sight of
// every lake, and a fifth of a frame's work ever after. So the lamps are there, and black. (look.js knows this sun by its colour: a hair under nothing)
const SUN0 = new THREE.DirectionalLight(new THREE.Color(-1e-6, -1e-6, -1e-6), 1), HEMI0 = new THREE.HemisphereLight(0, 0, 0); SUN0.position.set(0, 0, 0);
// (a place may name the lamps themselves in its list, so that what its wet street mirrors is lit as it is: then the black ones stay out)
export function unlit(W, list) { if (list.includes(W.sun)) return list; SUN0.shadow = W.sun.shadow; SUN0.castShadow = W.sun.castShadow; SUN0.visible = W.sun.visible; HEMI0.visible = W.hemi.visible; return list.concat(SUN0, HEMI0); }
const sets = new WeakMap(), _pl = new THREE.Plane(), _q = new THREE.Vector4(), _n = new THREE.Vector4(), _p = new THREE.Vector3(), _t = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Matrix4(), _c = new THREE.Color();
// these things are seen in the wet ground (or in the water at height y) from beat a to beat b. One with userData.double is seen nowhere else: a lighter copy
// of something heavy, for the mirror alone (hide it: visible = false). a, b: the song's own beats (in a place that counts its own: O.t(b)).
// Where two waters of different heights overlap in time, the one that began later has the mirror: let a street's begin when the scene goes over to it.
// ahead, after: how much longer it is drawn, for a water that is seen from the place before and the place after its own (0: it is out of sight then)
export function reflects(W, list, a, b, y = 0, { ahead = 9, after = 1.5 } = {}) {
  while (W.raw) W = W.raw; if (W.low || LOOKCFG.phone) rt.samples = 0; let S = sets.get(W); if (!S) { S = []; sets.set(W, S); W.before((r, cam, scene) => draw(W, S, r, cam, scene)); }
  S.push({ list, a, b, y, ahead, after });
}
function draw(W, S, r, cam, scene) {
  const b = W.st.beat, near = S.filter(s => b > s.a - s.ahead && b < s.b + s.after); MIRROR.mrK.value = near.length ? 1 : 0; if (!near.length) return;
  // (while one place goes over into the next, P into P + 1, the mirror belongs to the one that lies before the camera: with a front that comes from the horizon that is the old one till late)
  const P = (W.fronts || []).findIndex(F => Math.abs(F.pNew.constant) < 1e8), own = P < 0 ? -1 : W.reach(W.fronts[P], b)[0] > (W.fronts[P].way < 0 ? 0.62 : 0.42) ? P + 1 : P, at = (s) => s.list.find(o => o.userData.place !== undefined)?.userData.place ?? -1;
  const out = (s) => P >= 0 && (at(s) === P || at(s) === P + 1) ? (at(s) === own ? 0 : 1) : Math.max(s.a - b, b - s.b, 0), Y = near.reduce((m, s) => out(s) < out(m) || out(s) === out(m) && s.a > m.a ? s : m).y, on = near.filter(s => s.y === Y);
  if (LOOKCFG.phone && rt.height > rt.width !== cam.aspect < 1) rt.setSize(rt.height, rt.width);      // (held upright, a phone has it upright too: as many dots, and none of them three times as high as wide)
  _p.setFromMatrixPosition(cam.matrixWorld); _r.extractRotation(cam.matrixWorld); _f.set(0, 0, -1).applyMatrix4(_r).add(_p); _t.set(_f.x, 2 * Y - _f.y, _f.z);
  vc.position.set(_p.x, 2 * Y - _p.y, _p.z); vc.up.set(0, 1, 0).applyMatrix4(_r); vc.up.y *= -1; vc.lookAt(_t); vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  MIRROR.mrM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  if (Y !== 0) {      // the picture begins at the water: the near side of what it takes in is laid along it
    _pl.setComponents(0, 1, 0, -Y - 0.02).applyMatrix4(vc.matrixWorldInverse); const e = vc.projectionMatrix.elements; _n.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant); _q.set((Math.sign(_n.x) + e[8]) / e[0], (Math.sign(_n.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); _n.multiplyScalar(2 / _n.dot(_q)); e[2] = _n.x; e[6] = _n.y; e[10] = _n.z + 1; e[14] = _n.w; }
  // (and it stands whole in it: cut off where the front has come to, its hills would end in the lake along a plumb line. Not where both are in it)
  const has = (i) => on.some(s => s.list.some(o => o.userData.place === i)), half = P < 0 ? null : !has(P) ? W.fronts[P].pNew : !has(P + 1) ? W.fronts[P].pOld : null, cut = half && half.constant; if (half) half.constant = 1e9;
  const root = W.root, all = root.children, need = r.shadowMap.needsUpdate, was = r.getRenderTarget(), bg = scene.background, al = r.getClearAlpha(); r.getClearColor(_c);
  root.children = unlit(W, on.flatMap(s => s.list).filter(o => o.parent && (o.visible || o.userData.double))); for (const o of root.children) if (o.userData.double) o.visible = true; r.shadowMap.needsUpdate = false; scene.background = null; r.setClearColor(CLEAR, 0); r.setRenderTarget(rt); r.clear(); r.render(scene, vc);
  for (const o of root.children) if (o.userData.double) o.visible = false; r.setRenderTarget(was); r.setClearColor(_c, al); scene.background = bg; r.shadowMap.needsUpdate = need; root.children = all; if (half) half.constant = cut;
}
// in a ground's shader: what the water at this point shows, over the sky it would show else
export const MIRROR_GLSL = `uniform sampler2D mrT; uniform mat4 mrM; uniform float mrK; vec4 mirrorAt(vec3 w, vec2 rip) { if (mrK < 0.5) return vec4(0.0); vec4 q = mrM * vec4(w, 1.0); vec2 uv = q.xy / q.w + rip; return texture2D(mrT, uv) * 0.5 + texture2D(mrT, uv + vec2(0.0, 0.004)) * 0.25 + texture2D(mrT, uv - vec2(0.0, 0.004)) * 0.25; }      // (a: how much of the sky it hides there)
vec3 mirrored(vec3 w, vec2 rip, vec3 sky) { vec4 c = mirrorAt(w, rip); return mix(sky, c.rgb / max(c.a, 0.001), clamp(c.a, 0.0, 1.0)); }
// for a lake: the same, moved by its waves (move) and drawn out up and down; its light is already multiplied by how much of it there is (a).
// The picture ends at the far shore. What a wave would look up beyond that line (+y) is not the sky: it takes what stands right before it
vec4 mirrorOf(vec3 w, vec2 move, float drawn) { if (mrK < 0.5) return vec4(0.0); vec4 q = mrM * vec4(w, 1.0); vec2 at = q.xy / q.w, uv = at + move; vec4 m = texture2D(mrT, uv); if (move.y > 0.0 && m.a < 0.5) { vec4 n = texture2D(mrT, at); if (n.a > m.a) m = n; }
  vec4 s = m * 0.28; for (int i = -2; i < 3; i++) if (i != 0) { float k = float(i); vec4 n = texture2D(mrT, uv + vec2(0.0, k * 0.62 * drawn)); if (i > 0 && n.a < m.a) n = m; s += n * (abs(k) < 1.5 ? 0.23 : 0.13); } s.a = min(s.a, 1.0); return s; }`;
// The sky, for a phone's wide still water (water({ skyIn: true })): clouds are the dearest thing in a water, and there each dot of it worked them out once more. In this small picture they are worked out
// for a tenth of the dots, and the waves pull at them anyway. It lies behind everything, as far away as a sky is, and leaves the picture open there (a 0): only what stands in it counts as standing. On a computer: nothing
export function mirrorSky(W) {
  if (!LOOKCFG.phone) return []; while (W.raw) W = W.raw; const m = once('sky in the water', () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms(), vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w; }', fragmentShader: '#define SK_NO_COMET\n#define SK_NO_MOON\n#define SK_NO_FLEECE\nvarying vec3 d; ' + SKY_GLSL + ' void main() { gl_FragColor = vec4(skyCol(normalize(d), 0.0), 0.0); }' }));
  const o = new THREE.Mesh(once('sky in the water, its dome', () => new THREE.SphereGeometry(300, 32, 20)), m); o.name = 'sky in the water'; o.frustumCulled = false; o.renderOrder = BACK; o.visible = false; o.userData.double = true; o.userData.place = W.places.indexOf(W.cur); W.root.add(o); return [o];
}
// the light copies: the same places, another model
export const double = (W, o, places) => W.many(o, places, { shadow: false }).map(m => { m.visible = false; m.userData.double = true; return m; });
