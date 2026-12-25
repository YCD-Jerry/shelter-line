// After the last lesson, toward evening, on her desk. Everybody has gone home; her exercise book lies open, and somebody else has written in it, in large signs over a
// whole page: who are you? The line is no wider here than what a red pencil draws, and it comes out of the red end of one; the way is what its blue end left on the wood
// and on the paper. Three metres are a centimetre of hers. It runs past rubber, ruler and shavings onto the page with the lesson on the hour of dusk, and with every
// tap one more stroke of a scribble appears beside it. With the six blows before the band comes in, the page with the question rises, step by step, till it stands
// like a wall with the sun behind it; it falls over us, and where it lay stands the gate of the shrine (gate.js: a hard cut on the beat, while the paper fills the picture).
//   yield* lesson(W, from, to);      with the light AFTER, as the place's keys: AFTER(from, to). to: the beat on which the page falls
// Everything is measured from the first corner: u metres ahead, s to the right. Behind the desk lies the classroom, out of focus: one picture (tex/lesson-room.webp).
import * as THREE from 'three';
import { Kit, box, rbox, rboxLite, lathe, held, tween, once, mesh, smooth, rng, PAINT as FLAT, GLAZE, WOOD, CLOTH, PAPER } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { P, posAt } from 'engine/path.js';
import { BACK } from 'engine/skies.js';
import { indoor } from 'places/indoor.js';
import { corners } from 'places/land.js';
import { LESSON } from 'places/classroom.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { NOTES, WHO, SHEET, cellOf, smallOf } from './letters.js';

const RAD = Math.PI / 180, S2 = Math.SQRT1_2, PI = Math.PI, shots = await Promise.all(['ink', 'room'].map((n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { console.warn('no picture lesson-' + n); ok(null); }; im.src = new URL(`tex/lesson-${n}.webp`, import.meta.url).href; })));
const pic = (i) => once('lesson picture ' + i, () => { const t = new THREE.Texture(shots[i]); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = !!t.image; return t; });
const v3 = (a) => `vec3(${a.map(v => v.toFixed(5)).join(', ')})`;
// a direction: az degrees to the right of straight ahead, up degrees over the horizon
const dir = (az, up = 0) => { const a = az * RAD, e = up * RAD; return [Math.cos(e) * S2 * (Math.cos(a) - Math.sin(a)), Math.sin(e), Math.cos(e) * S2 * (Math.cos(a) + Math.sin(a))]; };

// ---------------------------------------------------------------- the classroom, and the sun in its window
// The picture was taken 13.5 degrees upward with a lens of 66 (shared/rest/src/level/plan.js, VIEW.room). Here it hangs a little higher (LIFT), so that lake and blackboard
// are not hidden by the desk's far edge. The sun of the place stands where the sun of the picture is.
const LIFT = 7, TILT = 13.47 + LIFT, TY = Math.tan(33 * RAD), TX = TY * 2048 / 1078, SUN = { az: -11.07, up: 12.4 };
const ROOM = `uniform sampler2D uRoom;
  vec3 roomOf(vec3 d, float blur) { float z = max(dot(d, ${v3(dir(0, TILT))}), 0.12); vec2 q = vec2(dot(d, ${v3(dir(90))}) / ${TX.toFixed(4)}, dot(d, ${v3(dir(180, 90 - TILT))}) / ${TY.toFixed(4)}) / z * 0.5 + 0.5;
    vec3 t = texture2D(uRoom, clamp(q, 0.004, 0.996), blur).rgb; return pow(mix(t, 0.7 - 0.6 * log(max(1.0 - (t - 0.7) / 0.3, 0.03)), step(0.7, t)), vec3(2.2)); }`;
const [NOON, FINISH] = LESSON, toSun = dir(SUN.az, SUN.up), sun = (k) => ({ colour: 0xff9650, k, x: toSun[0] * 40, y: toSun[1] * 40, z: toSun[2] * 40, off: 72 });
const DUSK = { ...NOON, sun: sun(15), sky: 0x8f8fe0, ground: 0x8a5f70, hemi: 0.72, air: 0xe8b0a0, top: 0x4a5aa8, exposure: 1.0, bloom: 0.55, con: 1.14, sat: 1.08, fog: [600, 3000], film: { ...NOON.film, zen: 0x2c4690, mid: 0xa078b8, hor: 0xffa878, sunC: 0xffc078, sunE: 0.10, disc: 0, flare: 0, cum: 0 } };
const EVENING = { ...FINISH, shade: [0.90, 0.80, 1.14], leakC: 0xffa070, leak: 0.14, air: 0, grain: 0.03, pool: 0 };
// once the page stands, what lies before it lies in its shade
export const AFTER = (from, to) => [[from, DUSK, EVENING], [to - 2.4, DUSK, EVENING], [to - 1.1, { ...DUSK, sun: { ...sun(3.2), line: 6 }, hemi: 0.80, bloom: 0.7 }, EVENING]];

// ---------------------------------------------------------------- the measures, in metres; the first corner of the way is 0
const HALF = 38.5, PAGE = 55, BLOCK = 4.2;                                  // the exercise book: half the length of its spine, a page's width, how thick the leaves lie on the far side
const DESK = { turn: 15, far: 186, left: -112, R: 9 };                      // the desk's top: how far it is turned to the right of us, where its far edge lies and its left one, its round corner
const IN = (O) => `vec2 dd = p - 500.0 - vec2(${O.x.toFixed(3)}, ${O.z.toFixed(3)}); float u = (dd.x + dd.y) * 0.707107, s = (dd.y - dd.x) * 0.707107;`;

export function* lesson(W, from, to) {
  const O = P[1], uv = (x, z) => [((x - O.x) + (z - O.z)) * S2, ((z - O.z) - (x - O.x)) * S2], at = (u, s) => ({ x: O.x + (u - s) * S2, z: O.z + (u + s) * S2 }), uAt = (b) => { const q = posAt(b); return uv(q.x, q.z)[0]; };
  const FOLD = Math.round(uAt(to)) + 26, NEAR = FOLD - PAGE, put = (o, u, s, y = 0, turn = 0, more = {}) => { const q = at(u, s); return W.add(o, q.x, q.z, { y, ry: PI / 4 + PI + turn, ...more }); };      // (a model looks along its +z: toward us; its x runs to the right)
  const room = { uRoom: { value: pic(1) } }, L = indoor({ at: [O.x, O.z], ry: PI / 4 + 40 * RAD + PI / 2, wall: 230, pane: [-120, 120, 6, 120], post: [0.0, 0.5, 1.0], postW: 5, sky: 0xf0b8b4, haze: 0xffb070, k: 0.8, amb: 0.72 });
  // ---- the classroom, as far off as can be: it stands round the lens and goes with it
  { const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: room, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: `varying vec3 vD; ${ROOM} void main() { gl_FragColor = vec4(roomOf(normalize(vD), 0.0), 1.0); }` }), o = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), m); o.name = 'the classroom behind'; o.frustumCulled = false; o.renderOrder = BACK + 1; o.castShadow = false; W.root.add(o); W.each((b) => { o.visible = b < to; }); }
  // ---- the desk: varnished beech, the marks of years of pens. The window lies in it, longer the flatter one looks; its far edge is out of focus already
  const c = Math.cos(DESK.turn * RAD), n = Math.sin(DESK.turn * RAD), WOODS = `{ ${IN(O)} vec2 q = vec2(s * ${c.toFixed(5)} - u * ${n.toFixed(5)}, u * ${c.toFixed(5)} + s * ${n.toFixed(5)});
      float ax = q.x + 700.0, ay = q.y + 300.0, px = fwidth(ay) + 1e-4, f = ay * 0.052 + 1.5 * gN(vec2(ax * 0.0043, ay * 0.014)) + 0.35 * gN(vec2(ax * 0.017, ay * 0.053) + 5.0), rg = fract(f * 1.7), late = smoothstep(0.25, 0.92, rg) * (1.0 - smoothstep(0.92, 1.0, rg));
      float fib = mix(0.5, gN(vec2(ax * 0.10, ay * 2.6 + f * 5.0)), 1.0 - smoothstep(0.2, 0.7, px)), fine2 = mix(0.5, gN(vec2(ax * 0.45, ay * 9.0)), 1.0 - smoothstep(0.05, 0.22, px)), pore = smoothstep(0.70, 0.90, gN(vec2(ax * 0.55, ay * 7.0) + 40.0)) * (1.0 - smoothstep(0.08, 0.30, px));
      c = mix(vec3(0.80, 0.53, 0.27), vec3(0.56, 0.32, 0.135), clamp(0.60 * late + 0.40 * (fib - 0.35) + 0.16 * (fine2 - 0.5), 0.0, 1.0)); c *= 1.0 - 0.26 * pore; c *= 0.92 + 0.16 * gN(vec2(ax, ay) * 0.018 + 3.0);
      rough = 0.36 + 0.14 * gN(q * 0.06) + 0.10 * late; dull = 0.92 - 0.25 * late - 0.3 * pore; bump += vec2(0.707107) * (fib - 0.5) * 0.020;
      vec2 e = vec2(${(DESK.left + 400).toFixed(1)} - (q.x + 400.0), q.y - ${DESK.far.toFixed(1)}); vec2 k = max(e + ${DESK.R.toFixed(1)}, 0.0); float out_ = length(k) + min(max(e.x, e.y) + ${DESK.R.toFixed(1)}, 0.0) - ${DESK.R.toFixed(1)}; brim = out_; }`;
  const varnish = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = function (q, r) { was.call(this, q, r); q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 e = normalize(vGp - cameraPosition), m = vec3(e.x + bump.x, abs(e.y), e.z + bump.y); float g = 1.0 - abs(e.y), fr = 0.045 + 0.70 * g * g * g * g * g; vec3 l = vec3(0.0); for (int i = 0; i < 5; i++) { float h = float(i) - 1.4; l += roomOf(normalize(vec3(m.x, max(m.y + h * 0.035, 0.0), m.z)), 2.5) * (i < 3 ? 0.26 : 0.11); }
      outgoingLight = outgoingLight * (1.0 - 0.7 * fr * dull) + l * fr * dull; float soft = 0.9 + 0.012 * length(vViewPosition); outgoingLight = mix(outgoingLight, roomOf(e, 0.0), smoothstep(-soft, soft, brim)); }\n#include <opaque_fragment>`); }; return m; };
  const top = mesh(new THREE.PlaneGeometry(520, 420).rotateX(-PI / 2), L.lit(varnish(groundMat(WOODS, { colour: 0xffffff, name: 'her desk', tools: `float dull, brim; ${ROOM}`, uniforms: room })), { gloss: 0 }), 0, 0, 0, false); top.receiveShadow = true; top.name = 'her desk'; put(top, 90, 0, -0.06); yield;
  // ---- the exercise book: the leaf the way runs over lies nearly flat on the wood, on the far side lie all the others
  const LEAF_ = `float gap = 2.1, w = fwidth(s) + 0.02, far = 1.0 - smoothstep(0.35, 1.5, w); c = vec3(0.955, 0.940, 0.905) * (0.985 + 0.03 * gN(p * 0.9)); c = mix(c, vec3(0.50, 0.66, 0.86), 0.70 * far * (1.0 - smoothstep(0.045, 0.045 + w, abs(fract(s / gap) - 0.5) * gap)));
      bump += vec2(gN(p * 0.10) - 0.5, gN(p * 0.10 + 40.0) - 0.5) * 0.05; rough = 0.93;`;
  const paper = L.lit(groundMat(`{ ${IN(O)} float a = u - ${NEAR.toFixed(1)}; ${LEAF_} c *= 1.0 - 0.5 * exp(-max(0.0, ${PAGE.toFixed(1)} - a) * 0.7); }`, { colour: 0xffffff, name: 'the page of the lesson' }));
  const leaf = mesh(new THREE.PlaneGeometry(HALF * 2, PAGE).rotateX(-PI / 2), paper, 0, 0, 0, false); leaf.receiveShadow = true; leaf.name = 'the page of the lesson'; put(leaf, NEAR + PAGE / 2, 0, 0);
  yield* page(W, { FOLD, to, at, L }); yield;
  way(W, from - 0.5, to + 4.6, { kind: 'pencil' }); yield;
  const air = motes(W, { colour: 0xffd8a8, seed: 4, size: 0.10 });
  for (const q of corners(from, to + 0.01)) { const p = q.ahead(3); W.onTap(q.beat, () => { air.burst(p.x, 0.5, p.z, 7); }); }
}

// ---------------------------------------------------------------- the page with the question
// One sheet, held at the fold. Its outline from the fold to its free edge is worked out here, for every picture, from the beat alone: 25 points, (toward us, up).
const N = 24, REST = (d) => 1.15 * Math.exp(-d * PAGE / 2.9);
function outline(b, to, P) {
  const t = b - to, hit = (at, by) => by * (1 - Math.exp(-Math.max(0, t - at) * 9)), breath = smooth((t + 6) / 3) * (0.05 + 0.03 * Math.sin(b * 2.1));
  const root = breath + hit(-2, 0.42) + hit(-1.667, 0.32) + hit(-1.333, 0.28) + hit(-1, 0.22) + hit(-0.667, 0.14), late = t - 0.10, h2 = (at, by) => by * (1 - Math.exp(-Math.max(0, late - at) * 6)), tip = breath * 0.4 + h2(-2, 0.40) + h2(-1.667, 0.31) + h2(-1.333, 0.27) + h2(-1, 0.21) + h2(-0.667, 0.10);
  const f = Math.max(0, (t + 0.667) / 0.667), R = 10, x0 = -R * (PI - 1.42) + (34 + R * (PI - 1.42)) * f * f * f, w = smooth(root / 0.4); let x = 0, y = 0; P[0].set(0, 0);
  for (let i = 1; i <= N; i++) { const d = (i - 0.5) / N, up = root + (tip - root) * d, roll = Math.max(up, Math.min(PI, PI - (d * PAGE - x0) / R)), a = REST(d) * (1 - w) + (f > 0 ? roll : up) * w; x -= Math.cos(a) * PAGE / N; y += Math.sin(a) * PAGE / N; P[i].set(x, y); }
  return P;
}
function* page(W, { FOLD, to, at, L }) {
  const pts = held(Array.from({ length: N + 1 }, () => new THREE.Vector2())), low = at(FOLD, 0), g = new THREE.PlaneGeometry(HALF * 2, 1, 8, N), pos = g.attributes.position, shift = held({ uP: { value: pts }, uSunK: { value: 0 } });
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i), Math.round((pos.getY(i) + 0.5) * N), 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  // what is written on it: two rows of three signs, upright for whoever comes along the way
  const Z = 16.5, sign = (c, x, y) => { const q = cellOf(c); return `vec4(${q.x}.0, ${x.toFixed(2)}, ${y.toFixed(2)}, ${Z.toFixed(1)})`; }, S = WHO.flatMap((row, j) => [...row].map((c, i) => sign(c, (i - 1) * 16.2 + [0.6, -0.4][j], [32.5, 15.5][j] + [0.5, -0.3, 0.2][i])));
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, side: THREE.DoubleSide }); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'the page with the question';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, shift, { uInk: { value: pic(0) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec2 uP[${N + 1}]; varying vec2 vQ;`).replace('#include <beginnormal_vertex>', `int i = int(position.y + 0.5); vec2 a = uP[i > 0 ? i - 1 : 0], b = uP[i < ${N} ? i + 1 : ${N}], t = normalize(b - a); vec3 objectNormal = vec3(0.0, -t.x, t.y);`).replace('#include <begin_vertex>', `vQ = vec2(position.x, position.y * ${(PAGE / N).toFixed(5)}); vec3 transformed = vec3(position.x, uP[i].y, uP[i].x);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ; uniform sampler2D uInk; uniform float uSunK;
      float pH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float pN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(pH(i), pH(i + vec2(1, 0)), f.x), mix(pH(i + vec2(0, 1)), pH(i + vec2(1, 1)), f.x), f.y); }
      float inked(vec4 k, vec2 q) { vec2 o = (q - k.yz) / k.w + 0.5; if (o.x < 0.0 || o.y < 0.0 || o.x > 1.0 || o.y > 1.0) return 0.0; return texture2D(uInk, vec2((k.x + o.x * ${SHEET.big}.0) / ${SHEET.w}.0, 1.0 - (1.0 - o.y) * ${SHEET.big}.0 / ${SHEET.h}.0)).r; }`).replace('#include <color_fragment>', `#include <color_fragment>
      float ink = 0.0; { vec2 q = vQ; float gap = 2.1, w = fwidth(q.x) + 0.02, far = 1.0 - smoothstep(0.35, 1.5, w); vec3 c = vec3(0.955, 0.940, 0.905) * (0.985 + 0.03 * pN(q * 0.9 + 90.0)); c = mix(c, vec3(0.50, 0.66, 0.86), 0.70 * far * (1.0 - smoothstep(0.045, 0.045 + w, abs(fract(q.x / gap + 0.5) - 0.5) * gap)));
        if (gl_FrontFacing) { vec2 z = q + 0.22 * vec2(pN(q * 1.1) - 0.5, pN(q * 1.1 + 30.0) - 0.5); float v = 0.0; ${S.map(k => `v = max(v, inked(${k}, z));`).join(' ')} float e = max(fwidth(v), 0.004), rag = 0.045 * (pN(q * vec2(3.0, 5.0)) - 0.5) + 0.03 * (pN(q * 9.0) - 0.5); ink = smoothstep(0.5 - e, 0.5 + e, v + rag); ink *= 0.90 + 0.10 * smoothstep(0.25, 0.6, pN(q * vec2(5.0, 9.0))); c = mix(c, vec3(0.055, 0.050, 0.075), ink * 0.97); }
        c *= 1.0 - 0.45 * exp(-q.y * 0.9); diffuseColor.rgb = c; }`)
      // (the light that comes through it from behind: strongest where one looks into the sun)
      .replace('#include <opaque_fragment>', `{ vec3 e = normalize(vWp - cameraPosition), sd = ${v3(toSun)}; vec3 nn = normalize(cross(dFdx(vWp), dFdy(vWp))); float back = max(0.0, -dot(nn, sd) * sign(dot(nn, cameraPosition - vWp))), glow = pow(max(dot(e, sd), 0.0), 90.0); outgoingLight += diffuseColor.rgb * uSunK * (vec3(1.0, 0.60, 0.30) * (0.62 * back) + vec3(1.0, 0.72, 0.42) * glow * 1.6 * back) * (1.0 - 0.6 * ink); }\n#include <opaque_fragment>`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;'); };
  const o = new THREE.Mesh(g, L.lit(m)); o.name = 'the page with the question'; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; o.position.set(low.x, 0, low.z); o.rotation.y = PI / 4 + PI; W.root.add(o);
  W.each((b) => { o.visible = b < to; if (!o.visible) return; outline(b, to, pts); shift.uSunK.value = 1.0; });
  // under it the next one, empty, on all the leaves that are left
  yield;
}
