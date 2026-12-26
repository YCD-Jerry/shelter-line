// After the last lesson, toward evening, on her desk. Everybody has gone home; her exercise book lies open, and somebody else has written in it, in large signs over a
// whole page: who are you? The line is no wider here than what a red pencil draws, and it comes out of the red end of one; the way is what its blue end left on the wood
// and on the paper. Three metres are a centimetre of hers. It runs past the rubber and what a sharpener peeled off (they hop as it knocks by) onto the page with the lesson
// on the hour of dusk; there every tap adds a stroke to a scribble in the margin, the lake, the gate, the comet (scribble.js). With the six blows before the band comes in the
// page with the question rises, step by step, till it stands like a wall with the sun behind it; it falls over us, and where it lay stands the gate itself (gate.js: a hard
// cut on the beat, while paper fills the picture).
//   yield* lesson(W, from, to);      with the light AFTER, as the place's keys: AFTER(from, to). to: the beat on which the page falls
// Everything is measured from the first corner: u metres ahead, s to the right. Behind the desk lies the classroom, out of focus: one picture (tex/lesson-room.webp).
import * as THREE from 'three';
import { Kit, box, held, once, mesh, smooth, clamp, rng, PAPER, CLOTH } from 'models/core.js';
import { pencil, leadPencil, rubber, sleeveGeo, crumbGeo, sharpener, curlGeo, thin, textbook, coverGeo, pencilCase, linen, rulerGeo, RULE, flagGeo } from 'models/ondesk.js';
import { groundMat } from 'engine/ground.js';
import { P, posAt } from 'engine/path.js';
import { BACK } from 'engine/skies.js';
import { indoor } from 'places/indoor.js';
import { corners } from 'places/land.js';
import { LESSON } from 'places/classroom.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { cord } from 'places/braids.js';
import { NOTES, WHO, SHEET, cellOf, smallOf } from './letters.js';
import { scribble } from './scribble.js';

const RAD = Math.PI / 180, S2 = Math.SQRT1_2, PI = Math.PI, CM = 3, shots = await Promise.all(['ink', 'room', 'print'].map((n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { console.warn('no picture lesson-' + n); ok(null); }; im.src = new URL(`tex/lesson-${n}.webp`, import.meta.url).href; })));
const pic = (i) => once('lesson picture ' + i, () => { const t = new THREE.Texture(shots[i]); t.colorSpace = i > 1 ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = !!t.image; return t; });
const v3 = (a) => `vec3(${a.map(v => v.toFixed(5)).join(', ')})`, f3 = (v) => v.toFixed(3);
// a direction: az degrees to the right of straight ahead, up degrees over the horizon
const dir = (az, up = 0) => { const a = az * RAD, e = up * RAD; return [Math.cos(e) * S2 * (Math.cos(a) - Math.sin(a)), Math.sin(e), Math.cos(e) * S2 * (Math.cos(a) + Math.sin(a))]; };

// ---------------------------------------------------------------- the classroom, and the sun in its window
// The picture was taken 3 degrees upward with a lens of 90 (shared/rest/src/level/plan.js, VIEW.room). Here it hangs a little higher (LIFT), so that lake and blackboard
// are not hidden by the desk's far edge. The sun of the place stands where the sun of the picture is.
const LIFT = 7, TILT = 3 + LIFT, TY = 1, TX = 1.5, SUN = { az: -11.07, up: 12.4 };
const ROOM = `uniform sampler2D uRoom;
  vec3 roomOf(vec3 d, float blur) { float z = max(dot(d, ${v3(dir(0, TILT))}), 0.12); vec2 q = vec2(dot(d, ${v3(dir(90))}) / ${TX.toFixed(4)}, dot(d, ${v3(dir(180, 90 - TILT))}) / ${TY.toFixed(4)}) / z * 0.5 + 0.5;
    vec3 t = texture2D(uRoom, clamp(q, 0.004, 0.996), blur).rgb; t = pow(mix(t, 0.7 - 0.6 * log(max(1.0 - (t - 0.7) / 0.3, 0.03)), step(0.7, t)), vec3(2.2)); return max(mix(vec3(dot(t, vec3(0.30, 0.55, 0.15))), t, 1.12), 0.0) * 0.86; }`;
const [NOON, FINISH] = LESSON, toSun = dir(SUN.az, SUN.up), sun = (k, line = 1) => ({ colour: 0xffa55c, k, line, x: toSun[0] * 40, y: toSun[1] * 40, z: toSun[2] * 40, off: 72 });
const DUSK = { ...NOON, sun: sun(8.5), sky: 0x9a96de, ground: 0xb98468, hemi: 0.95, air: 0xe8b0a0, top: 0x4a5aa8, exposure: 1.0, bloom: 0.30, con: 1.14, sat: 1.08, fog: [600, 3000], film: { ...NOON.film, zen: 0x2c4690, mid: 0xa078b8, hor: 0xffa878, sunC: 0xffc078, sunE: 0.10, disc: 0, flare: 0, cum: 0 } };
const EVENING = { ...FINISH, shade: [0.90, 0.80, 1.14], leakC: 0xffa070, leak: 0.05, air: 0, grain: 0.03, pool: 0 };
// once the page stands, what lies before it lies in its shade
export const AFTER = (from, to) => [[from, DUSK, EVENING], [to - 2.4, DUSK, EVENING], [to - 1.1, { ...DUSK, sun: sun(2.2), hemi: 1.02, bloom: 0.45 }, EVENING]];

// ---------------------------------------------------------------- the measures, in metres; the first corner of the way is 0
const HALF = 38.5, PAGE = 55, BLOCK = 2.3;                                  // the exercise book: half the length of its spine, a page's width, how thick the leaves lie on the far side
const DESK = { turn: 15, far: 186, left: -112, R: 9 };                      // the desk's top: how far it is turned to the right of us, where its far edge lies and its left one, its round corner
// what lies on it: where its middle is, how it is turned (0: its x to the right, its z toward us; more: its right end goes away from us), its size for the shade at its foot (width, depth, strength)
const PUT = { rubber: { u: 12.5, s: -14.5, turn: 0.42, w: 12.9, d: 5.7, k: 0.50 }, sharpener: { u: 28.5, s: 15.5, turn: 2.05, w: 7.6, d: 4.2, k: 0.5 }, ruler: { u: 47, s: -24.5, turn: 1.66, w: 55.8, d: 9, k: 0.10 },
  book: { u: 9, s: 58, turn: 0.12, w: 54.6, d: 77.1, k: 0.55 }, pouch: { u: 79, s: 71, turn: 0.16, w: 57, d: 18, k: 0.60 }, lead: { u: 95, s: -12.5, turn: 221 * RAD, w: 41, d: 2.6, k: 0.42, end: true }, pencil: { u: -23.9, s: 23.9, turn: -45 * RAD, w: 51.6, d: 2.2, k: 0.30, end: true } };
const IN = (O) => `vec2 dd = p - 500.0 - vec2(${f3(O.x)}, ${f3(O.z)}); float u = (dd.x + dd.y) * 0.707107, s = (dd.y - dd.x) * 0.707107;`;
const FOOT = `float foot(vec2 q, vec2 h, float r) { vec2 e = abs(q) - h; return exp(-max(length(max(e, 0.0)) + min(max(e.x, e.y), 0.0), 0.0) / r); }
  float under(float u, float s) { float o = 0.0; ${Object.values(PUT).map(({ u, s, turn, w, d, k, end }) => { const c = Math.cos(turn), n = Math.sin(turn), h = end ? w / 2 : 0; return `{ vec2 a = vec2(u - ${f3(u)}, s - ${f3(s)}); o = max(o, ${f3(k)} * foot(vec2(a.x * ${f3(n)} + a.y * ${f3(c)} - ${f3(h)}, a.y * ${f3(n)} - a.x * ${f3(c)}), vec2(${f3(w / 2)}, ${f3(d / 2)}), ${f3(0.35 + 0.10 * d)})); }`; }).join(' ')} return o; }`;
// (paper has no mirror in it, not even when one looks along it toward the sun; what the varnish mirrors is the room itself, not the sun once more)
const matt = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = function (q, r) { was.call(this, q, r); q.fragmentShader = q.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = 0.0; material.specularColor = vec3(0.0);'); }; return m; };
// how the leaves are ruled, and what a ruled leaf looks like at q (along the spine, away from the fold)
const RULED = (q, n) => `float gap = 2.1, w = fwidth(${q}.x) + 0.02, far = 1.0 - smoothstep(0.35, 1.5, w); vec3 leaf = vec3(0.965, 0.948, 0.910) * (0.985 + 0.03 * ${n}(${q} * 0.9 + 90.0)); leaf = mix(leaf, vec3(0.50, 0.66, 0.86), 0.70 * far * (1.0 - smoothstep(0.045, 0.045 + w, abs(fract(${q}.x / gap + 0.5) - 0.5) * gap)));`;

export function* lesson(W, from, to) {
  const O = P[1], uv = (x, z) => [((x - O.x) + (z - O.z)) * S2, ((z - O.z) - (x - O.x)) * S2], at = (u, s) => ({ x: O.x + (u - s) * S2, z: O.z + (u + s) * S2 }), uAt = (b) => { const q = posAt(b); return uv(q.x, q.z)[0]; };
  const FOLD = Math.round(uAt(to)) + 26, NEAR = FOLD - PAGE, put = (o, u, s, y = 0, turn = 0, more = {}) => { const q = at(u, s); return W.add(o, q.x, q.z, { y, ry: PI / 4 + PI + turn, ...more }); };      // (a model looks along its +z: toward us; its x runs to the right)
  const room = { uRoom: { value: pic(1) } }, L = indoor({ at: [O.x, O.z], ry: PI / 4 + 40 * RAD + PI / 2, wall: 230, pane: [-120, 120, 6, 120], post: [0.0, 0.5, 1.0], postW: 5, sky: 0xf0b8b4, haze: 0xffb070, k: 0.8, amb: 0.72 });
  // ---- the classroom, as far off as can be: it stands round the lens and goes with it
  { const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: room, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }', fragmentShader: `varying vec3 vD; ${ROOM} void main() { gl_FragColor = vec4(roomOf(normalize(vD), 0.0), 1.0); }` }), o = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), m); o.name = 'the classroom behind'; o.frustumCulled = false; o.renderOrder = BACK + 1; o.castShadow = false; W.root.add(o); W.each((b) => { o.visible = b < to; }); }
  // ---- the sun comes in between the posts of the window: long lanes of light along the desk, their edges soft, the way in the middle of the widest
  { const D = 340, a = SUN.az * RAD, mid = 0, wide = 300, x = (w) => (w + wide / 2) / wide * 512, q = at(D * Math.cos(a) - mid * Math.sin(a), D * Math.sin(a) + mid * Math.cos(a)); W.window(q.x, q.z, Math.atan2(-toSun[0], -toSun[2]), { width: wide, height: 108, sill: 0, name: 'the window by her desk', wide: 460, mid: (({ x, z }) => [x, z])(at(72, 0)), paint: (g, w, h) => { g.filter = 'blur(4px)'; g.fillStyle = '#fff'; for (const [l, r] of LANES) g.fillRect(x(l), -20, x(r) - x(l), h + 40); } }); }
  // ---- the desk: varnished beech, the marks of years of pens. The window lies in it, longer the flatter one looks; its far edge is out of focus already
  const c = Math.cos(DESK.turn * RAD), n = Math.sin(DESK.turn * RAD), WOODS = `{ ${IN(O)} vec2 q = vec2(s * ${c.toFixed(5)} - u * ${n.toFixed(5)}, u * ${c.toFixed(5)} + s * ${n.toFixed(5)});
      float ax = q.x + 700.0, ay = q.y + 300.0, px = fwidth(ay) + 1e-4, f = ay * 0.040 + 3.4 * gN(vec2(ax * 0.0036, ay * 0.0105)) + 0.6 * gN(vec2(ax * 0.014, ay * 0.045) + 5.0), rg = fract(f * 1.7), late = smoothstep(0.25, 0.92, rg) * (1.0 - smoothstep(0.92, 1.0, rg)) * (0.35 + 0.65 * smoothstep(0.30, 0.70, gN(vec2(ax * 0.0021, floor(f * 1.7) * 7.31))));
      float fib = mix(0.5, gN(vec2(ax * 0.10, ay * 2.6 + f * 5.0)), 1.0 - smoothstep(0.2, 0.7, px)), fine2 = mix(0.5, gN(vec2(ax * 0.45, ay * 9.0)), 1.0 - smoothstep(0.05, 0.22, px)), pore = smoothstep(0.70, 0.90, gN(vec2(ax * 0.55, ay * 7.0) + 40.0)) * (1.0 - smoothstep(0.08, 0.30, px));
      c = mix(vec3(0.80, 0.53, 0.27), vec3(0.56, 0.32, 0.135), clamp(0.60 * late + 0.40 * (fib - 0.35) + 0.16 * (fine2 - 0.5), 0.0, 1.0)); c *= 1.0 - 0.26 * pore; c *= 0.92 + 0.16 * gN(vec2(ax, ay) * 0.018 + 3.0); c *= 1.0 - under(u, s);
      rough = 0.36 + 0.14 * gN(q * 0.06) + 0.10 * late; dull = (0.92 - 0.25 * late - 0.3 * pore) * (1.0 - under(u, s)); bump += vec2(0.707107) * (fib - 0.5) * 0.020;
      vec2 e = vec2(${(DESK.left + 400).toFixed(1)} - (q.x + 400.0), q.y - ${DESK.far.toFixed(1)}); vec2 k = max(e + ${DESK.R.toFixed(1)}, 0.0); float out_ = length(k) + min(max(e.x, e.y) + ${DESK.R.toFixed(1)}, 0.0) - ${DESK.R.toFixed(1)}; brim = out_; }`;
  const varnish = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = function (q, r) { was.call(this, q, r); q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 e = normalize(vGp - cameraPosition), m = vec3(e.x + bump.x, abs(e.y), e.z + bump.y); float g = 1.0 - abs(e.y), fr = 0.045 + 0.70 * g * g * g * g * g; vec3 l = vec3(0.0); for (int i = 0; i < 7; i++) { float h = float(i) - 3.0; l += roomOf(normalize(vec3(m.x, abs(m.y + h * (0.025 + 0.22 * m.y)), m.z)), 4.6) * (0.235 - 0.031 * abs(h) * 1.0); }
      outgoingLight = outgoingLight * (1.0 - 0.7 * fr * dull) + l * fr * dull; float soft = 0.35 + 0.006 * length(vViewPosition); outgoingLight = mix(outgoingLight, roomOf(e, 0.0), smoothstep(-soft, soft, brim)); }\n#include <opaque_fragment>`); }; return m; };
  const top = mesh(new THREE.PlaneGeometry(520, 420).rotateX(-PI / 2), L.lit(varnish(matt(groundMat(WOODS, { colour: 0xffffff, name: 'her desk', tools: `float dull, brim; ${ROOM} ${FOOT}`, uniforms: room }))), { gloss: 0 }), 0, 0, 0, false); top.receiveShadow = true; top.name = 'her desk'; put(top, 90, 0, -0.06); yield;
  // ---- the exercise book: the leaf the way runs over lies nearly flat on the wood, on the far side lie all the others; a cover of blue card under both
  const paper = L.lit(matt(groundMat(`{ ${IN(O)} float a = u - ${NEAR.toFixed(1)}; vec2 q = vec2(s, a); ${RULED('q', 'gN')} c = leaf;
      ${NOTES.marked.map(([col, row, i0, i1]) => { const y = ROW(col, row), a = 7 + (i0 - 0.35) * PITCH, b = 7 + (i1 - 0.65) * PITCH; return `{ vec2 e = vec2(abs(s - ${f3(y + 0.15)}) - 0.72, abs(a - ${f3((a + b) / 2)}) - ${f3((b - a) / 2)}) + 0.18 * gN(p * 1.3); c *= mix(vec3(1.0), vec3(1.0, 0.86, 0.36), 0.9 * (1.0 - smoothstep(0.0, 0.10 + fwidth(s), max(e.x, e.y)))); }`; }).join(' ')}
      bump += vec2(gN(p * 0.10) - 0.5, gN(p * 0.10 + 40.0) - 0.5) * 0.05; rough = 0.93; c *= (1.0 - 0.5 * exp(-max(0.0, ${PAGE.toFixed(1)} - a) * 0.7)) * (1.0 - under(u, s)); }`, { colour: 0xffffff, name: 'the page of the lesson', tools: FOOT })));
  const leaf = mesh(new THREE.PlaneGeometry(HALF * 2, PAGE).rotateX(-PI / 2), paper, 0, 0, 0, false); leaf.receiveShadow = true; leaf.name = 'the page of the lesson'; put(leaf, NEAR + PAGE / 2, 0, 0);
  { const k = new Kit(3), t = (BLOCK - 0.12) / CM; k.add(box(HALF * 2 / CM + 0.14, 0.012, PAGE * 2 / CM + 0.14, 0.004), 0x4f7894, CLOTH, 0, -0.014, 0, { v: 0 }); k.add(box(HALF * 2 / CM, t, PAGE / CM - 1.1, 0.01), 0xe6dfd2, PAPER, 0, t / 2 - 0.01, -(PAGE / 2 / CM + 0.52), { v: 0 }); const o = L.mesh(k.geo(0)); o.scale.setScalar(CM); o.name = 'her exercise book'; put(o, FOLD, 0, 0); }
  yield* page(W, { FOLD, to, at, L }); put(notes(L), NEAR, 0, 0.02).renderOrder = 0.05; yield;
  way(W, from + 0.01, to + 4.6, { kind: 'pencil' }); yield;
  const knock = things(W, L, put); yield; scribble(W, { to, uv: [NEAR, 0], put, L, ink: (m) => L.lit(matt(m)) }); yield;
  const air = motes(W, { colour: 0xffd8a8, seed: 4, size: 0.055, up: 1.6, spread: 1.6 });
  for (const q of corners(from, to + 0.01)) { const p = q.ahead(3); W.onTap(q.beat, () => { knock(uAt(q.beat)); air.burst(p.x, 0.5, p.z, 5); }); }
}
// where the light falls along the desk: from how far left of the middle to how far right (metres, square to the sun)
const LANES = [[-150, -52], [-34, 42], [62, 104]];

// ---------------------------------------------------------------- what lies about
function things(W, L, put) {
  const own = (geo, { u, s, turn }, name, more = {}) => { const o = L.mesh(geo); o.name = name; o.scale.setScalar(CM); if (more.tilt) { const g = new THREE.Group(); o.rotation.z = more.tilt; g.add(o); g.name = name; return put(g, u, s, more.y || 0, turn); } return put(o, u, s, more.y || 0, turn, { solid: more.solid ?? true }); }, made = (seed, f) => { const k = new Kit(seed); f(k); return k; };
  // (the red pencil is held: its point stands on the wood, its other end is somewhere up in a hand)
  own(made(1, (k) => { k.at(-0.26, -0.22, 0, {}, () => pencil(k)); }).geo(0), PUT.pencil, 'the red and blue pencil', { tilt: 0.085, y: 0.05 });
  const r0 = own(made(2, rubber).geo(0.45, 0.5), PUT.rubber, 'her rubber'), prints = (geo, x, y, w, h) => { const g = geo.clone(), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (x + a.getX(i) * w) / 944, 1 - (y + (1 - a.getY(i)) * h) / 640); return g; };
  const printed = L.lit(new THREE.MeshStandardMaterial({ map: pic(2), roughness: 0.62 })), sleeve = new THREE.Mesh(prints(sleeveGeo(), 465, 0, 478, 640), printed); sleeve.receiveShadow = true; r0.add(sleeve);
  own(made(3, sharpener).geo(0.35, 0.5), PUT.sharpener, 'her sharpener'); { const p = own(made(5, pencilCase).geo(0.4, 2.4), PUT.pouch, 'her pencil case'); p.material = L.lit(linen());
    // (at the tab of its zip a bit of cord, braided at home: over the end of the case it hangs down to the desk)
    const { u, s, turn } = PUT.pouch, c = cord({ w: 1.25, flat: 0.8, across: 4, pattern: 'twill', colours: [0xc4381f, 0xc4381f, 0xe88a3a], colours2: [0xc4381f, 0x2f5f9a, 0xc4381f], path: [[-26.4, 16.7, 2.9], [-29.6, 16.4, 3.9], [-32.2, 13.4, 5.0], [-33.2, 7.6, 6.2], [-34.4, 2.4, 7.8], [-37.4, 0.8, 11.2], [-40.6, 0.7, 16.6], [-39.4, 0.7, 22.0]], fuzz: 0.35, shine: 0.7, tassel: true, seed: 4 }); c.name = 'a cord braided at home'; c.traverse((o) => { if (o.isMesh) L.lit(o.material); }); put(c, u, s, 0, turn); } own(made(6, leadPencil).geo(0.3, 0.3), PUT.lead, 'what she writes with');
  const b0 = own(made(7, textbook).geo(0.35, 0.6), PUT.book, 'the old texts'), cover = new THREE.Mesh(prints(coverGeo(), 0.5, 0, 452, 640), printed); cover.receiveShadow = true; b0.add(cover);
  // ---- the ruler: clear plastic. The marks and the light in its edges are painted; each centimetre has its number
  { const { u, s, turn } = PUT.ruler, c = Math.cos(turn), n = Math.sin(turn), O = P[1], cell = (d) => { const q = smallOf(String(d)); return `vec2(${q.x}.0, ${q.y}.0)`; }, m = groundMat(`{ ${IN(O)} vec2 a = vec2(u - ${f3(u)}, s - ${f3(s)}) / ${CM}.0, q = vec2(a.x * ${f3(n)} + a.y * ${f3(c)}, a.y * ${f3(n)} - a.x * ${f3(c)}); vec3 nn = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz); float side = 1.0 - smoothstep(0.3, 0.7, abs(nn.y)), e = min(${f3(RULE.l / 2)} - abs(q.x), ${f3(RULE.w / 2)} - abs(q.y)), px = fwidth(q.x) + 1e-4, py = fwidth(q.y) + 1e-4;
      float x = q.x + 9.0, mm = floor(x * 10.0 + 0.5), len = mod(mm, 10.0) < 0.5 ? 0.62 : mod(mm, 5.0) < 0.5 ? 0.46 : 0.30, y = ${f3(RULE.w / 2 - 0.06)} - q.y, on = step(-0.5, mm) * step(mm, 180.5) * step(0.0, y) * (1.0 - smoothstep(len - py, len + py, y)), k = on * (1.0 - smoothstep(0.010, 0.010 + px, abs(x - mm / 10.0))) * mix(1.0, 0.45, smoothstep(0.04, 0.12, px));
      { float d = floor(x + 0.5), t = floor(d / 10.0), o = d - 10.0 * t, two = step(9.5, d); vec2 z = vec2((x - d) / 0.50 + 0.5 + (two > 0.5 ? (x < d ? 0.24 : -0.24) : 0.0), (y - 0.70) / 0.50); float g = two > 0.5 && x < d ? t : o; if (d > -0.5 && d < 18.5 && z.x > 0.0 && z.x < 1.0 && z.y > 0.0 && z.y < 1.0) { vec2 at_ = ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(d => `g < ${d}.5 ? ${cell(d)} : `).join('')}${cell(9)}; float v = texture2D(uInk, vec2((at_.x + (0.12 + 0.76 * z.x) * ${SHEET.small}.0) / ${SHEET.w}.0, 1.0 - (at_.y + (0.12 + 0.76 * z.y) * ${SHEET.small}.0) / ${SHEET.h}.0)).r, w = max(fwidth(v), 0.02); k = max(k, smoothstep(0.5 - w, 0.5 + w, v)); } }
      float rim = max(side, 1.0 - smoothstep(0.02, 0.10 + px, e)); c = mix(vec3(0.70, 0.86, 0.92), vec3(0.98, 0.97, 0.92), rim); c = mix(c, vec3(0.05, 0.06, 0.09), k * (1.0 - side)); diffuseColor.a = max(mix(0.12, 0.62, rim), k * 0.92); rough = 0.16; }`, { colour: 0xffffff, name: 'clear plastic', tools: 'uniform sampler2D uInk;', uniforms: { uInk: { value: pic(0) } } }); m.transparent = true; m.depthWrite = false; const o = new THREE.Mesh(rulerGeo(), L.lit(m)); o.name = 'her ruler'; o.scale.setScalar(CM); o.renderOrder = 0.4; o.receiveShadow = true; put(o, u, s, 0.03, turn, { solid: true }); }
  // ---- slips of coloured foil between the leaves
  const foil = L.lit(thin(0.34)); [[66, 0], [73.5, 1], [79, 2], [92, 0]].forEach(([u, i], j) => { const o = new THREE.Mesh(flagGeo(i), foil); o.name = 'a slip of foil'; o.scale.setScalar(CM); o.castShadow = true; put(o, u, HALF - 2.2, 0.05, (j % 2 ? 0.06 : -0.05)); });
  // ---- what the sharpener peeled off and what the rubber left. As the line knocks by they hop, the nearest highest, and come to rest as they lay
  const r = rng(77), RED = 0xd23527, BLUE = 0x2a4ea6, peel = L.lit(thin(0.42)), curls = [[21.5, 10.6, 1, RED], [31.5, 16.8, 0, BLUE], [35.5, 10.4, 4, RED], [38.4, 14.2, 3, RED], [17.0, 15.2, 2, BLUE], [44.2, 10.8, 1, BLUE], [27.0, 19.6, 3, RED], [50.0, 12.8, 0, RED], [34.0, -10.6, 0, RED], [39.5, -13.4, 2, RED], [7.0, 11.4, 3, BLUE], [46.5, -11.2, 4, BLUE], [57.5, 15.5, 1, RED], [2.0, -10.8, 1, RED], [25.0, -11.8, 3, RED]];
  const loose = curls.map(([u, s, i, col], j) => { const o = new THREE.Mesh(curlGeo(i, col), peel); o.name = 'a shaving'; o.scale.setScalar(CM * (0.62 + 0.30 * r())); o.castShadow = o.receiveShadow = true; put(o, u, s, 0, r() * 6.28); o.rotation.order = 'YXZ'; const lie = [0.10, -0.12, 0.16][j % 3] * (0.6 + r()); o.rotation.x = lie; return { o, u, s, y: Math.abs(lie) * 1.6 * (o.scale.x / CM), rx: lie, ry: o.rotation.y, spin: r() < 0.5 ? 1 : -1, high: 1.0 + 0.8 * r() }; });
  const N = 130, sorts = [0, 1, 2], bits = Array.from({ length: N }, (_, i) => { for (;;) { const near = i < 80, a = r() * 6.28, q = Math.sqrt(r()), u = near ? 13 + 17 * q * Math.cos(a) : -6 + 74 * r(), s = near ? -14 + 9 * q * Math.sin(a) : (r() < 0.6 ? -1 : 1) * (7.4 + 12 * r() * r()); if (Math.abs(s) < 7.2 || Math.hypot(u - 12.5, s + 14.5) < 5.2) continue; return { u, s, a: r() * 6.28, k: CM * (0.7 + 0.6 * r()), sort: i % 3, high: 0.5 + 0.9 * r(), spin: Math.floor(1 + 2 * r()) * (r() < 0.5 ? -1 : 1) }; } });
  const heaps = sorts.map((q) => { const list = bits.filter((b) => b.sort === q), m = new THREE.InstancedMesh(crumbGeo(q), peel, list.length); m.name = 'crumbs of rubber'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; put(m, 0, 0, 0); return { m, list }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), K = new THREE.Vector3(), lay = (m, i, b, h = 0, t = 0) => m.setMatrixAt(i, M.compose(V.set(b.s, h + 0.01, -b.u), Q.setFromEuler(E.set(t * 5 * b.spin, b.a, t * 3))  , K.setScalar(b.k)));
  for (const { m, list } of heaps) { list.forEach((b, i) => lay(m, i, b)); m.instanceMatrix.needsUpdate = true; }
  // a knock: where the line was, and when; three of them are remembered, more never sound together
  const st = held({ i: 0, live: false, u: new Float32Array(3).fill(-1e3), t: new Float32Array(3).fill(-1e3), now: 0 }), hop = (u, s, high) => { let h = 0, f = 0; for (let j = 0; j < 3; j++) { const d = Math.hypot(u - st.u[j] - 7, s * 0.7), k = Math.exp(-((d / 13) ** 2)); if (k < 0.05) continue; const t = st.now - st.t[j] - 0.004 * d, T = 0.34 * Math.sqrt(k * high) + 0.05; if (t <= 0 || t > T * 1.45) continue; const a = t < T ? 4 * (t / T) * (1 - t / T) : 0.16 * Math.sin((t / T - 1) / 0.45 * PI), y = a * k * high; if (y > h) { h = y; f = t < T ? t / T : 1; } } return [h, f]; };
  W.each((b, dt, t) => { st.now = t; if (!st.live) return; st.live = t - Math.max(...st.t) < 1.2; for (const c of loose) { const [h, f] = hop(c.u, c.s, c.high); c.o.position.y = c.y + h * 0.75; c.o.rotation.x = c.rx + 0.34 * h * c.spin; c.o.rotation.y = c.ry + 0.7 * h * c.spin; }
    for (const { m, list } of heaps) { list.forEach((b, i) => { const [h, f] = hop(b.u, b.s, b.high); lay(m, i, b, h * 0.42, 0.10 * h); }); m.instanceMatrix.needsUpdate = true; } });
  for (const c of loose) c.o.position.y = c.y;
  return (u) => { const j = st.i++ % 3; st.u[j] = u; st.t[j] = st.now; st.live = true; };
}

// ---------------------------------------------------------------- her own notes: small, one row to a line, away from us; the top of her page lies to the left
const PITCH = 1.95, ROW = (col, i) => (col === 'left' ? -35.7 : 29.4) + i * 4.2;
function notes(L) {
  const Pn = [], U = [], I = [], r = rng(9), size = 2.05, S = SHEET; for (const col of ['left', 'right']) NOTES[col].forEach((row, i) => [...row].forEach((c, j) => { const q = smallOf(c); if (!q) return; const s = ROW(col, i) + 0.16 * (r() - 0.5), u = 7 + j * PITCH + 0.14 * (r() - 0.5), h = size / 2 * (0.94 + 0.12 * r()), a = 0.09 * (r() - 0.5), n = Pn.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const gx = (x * Math.cos(a) - y * Math.sin(a)) * h, gy = (x * Math.sin(a) + y * Math.cos(a)) * h; Pn.push(s - gy, 0, -(u + gx)); U.push((q.x + (x + 1) / 2 * q.s) / S.w, 1 - (q.y + (1 - y) / 2 * q.s) / S.h); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pn, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Pn.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ color: 0x2b2f3e, roughness: 0.9, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.defines = { ...m.defines, USE_UV: '', LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'her notes'; m.onBeforeCompile = (s) => { s.uniforms.uInk = { value: pic(0) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uInk;').replace('#include <color_fragment>', '#include <color_fragment>\n { float v = texture2D(uInk, vUv).r, e = max(fwidth(v) * 0.8, 0.02); diffuseColor.a = 0.84 * smoothstep(0.5 - e, 0.5 + e, v + 0.03); }'); };
  const o = new THREE.Mesh(g, L.lit(matt(m))); o.name = 'her notes'; o.receiveShadow = true; o.castShadow = false; return o;
}

// ---------------------------------------------------------------- the page with the question
// One sheet, held at the fold. Its outline from the fold to its free edge is worked out here, for every picture, from the beat alone: N + 1 points, (toward us, up), close together at the fold.
const N = 32, ALONG = Array.from({ length: N + 1 }, (_, i) => PAGE * (i / N) ** 1.5), REST = (d) => 1.1 * Math.exp(-d / (BLOCK / 1.028));
function outline(b, to, P) {
  const t = b - to, hit = (at, by) => by * (1 - Math.exp(-Math.max(0, t - at) * 9)), breath = smooth((t + 6) / 3) * (0.05 + 0.03 * Math.sin(b * 2.1));
  const root = breath + hit(-2, 0.42) + hit(-1.667, 0.32) + hit(-1.333, 0.28) + hit(-1, 0.22) + hit(-0.667, 0.14), late = t - 0.10, h2 = (at, by) => by * (1 - Math.exp(-Math.max(0, late - at) * 6)), tip = breath * 0.4 + h2(-2, 0.40) + h2(-1.667, 0.31) + h2(-1.333, 0.27) + h2(-1, 0.21) + h2(-0.667, 0.10);
  // (for the last hundredths it hangs right before the lens, till the cut: there the picture is paper from edge to edge)
  const f = Math.max(0, (t + 0.667) / 0.667), R = 10, x0 = Math.min(29.2, -R * (PI - 1.42) + (34 + R * (PI - 1.42)) * f * f * f), w = smooth(root / 0.4); let x = 0, y = 0; P[0].set(0, 0);
  for (let i = 1; i <= N; i++) { const l = ALONG[i] - ALONG[i - 1], m = (ALONG[i] + ALONG[i - 1]) / 2, up = root + (tip - root) * m / PAGE, roll = Math.max(up, Math.min(PI, PI - (m - x0) / R)), a = REST(m) * (1 - w) + (f > 0 ? roll : up) * w; x -= Math.cos(a) * l; y += Math.sin(a) * l; P[i].set(x, y); }
  return P;
}
function* page(W, { FOLD, to, at, L }) {
  const pts = held(Array.from({ length: N + 1 }, () => new THREE.Vector2())), low = at(FOLD, 0), g = new THREE.PlaneGeometry(HALF * 2, 1, 8, N), pos = g.attributes.position, shift = held({ uP: { value: pts }, uSunK: { value: 0 } });
  for (let i = 0; i < pos.count; i++) { const j = Math.round((pos.getY(i) + 0.5) * N); pos.setXYZ(i, pos.getX(i), j, ALONG[j]); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  // what is written on it, upright for whoever comes along the way: two rows of three signs; where the picture is narrow, two columns, read from the right
  const laid = (where) => WHO.flatMap((row, j) => [...row].map((c, i) => new THREE.Vector4(cellOf(c).x, ...where(i, j)))), WIDE = laid((i, j) => [(i - 1) * 16.2 + [2.6, 1.6][j], [32.5, 15.5][j] + [0.5, -0.3, 0.2][i], 16.5]), TALL = laid((i, j) => [[9.9, -4.5][j] + [0.3, -0.4, 0.2][i], 41.5 - i * 14.2 + [0.4, -0.5][j], 14.2]), sign = { uSign: { value: WIDE } };
  W.before((_, cam) => { sign.uSign.value = cam.aspect < 1 ? TALL : WIDE; });
  const m = matt(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, side: THREE.DoubleSide })), flat = m.onBeforeCompile; m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'the page with the question';
  m.onBeforeCompile = function (s, r) { flat.call(this, s, r); Object.assign(s.uniforms, shift, sign, { uInk: { value: pic(0) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec2 uP[${N + 1}]; varying vec2 vQ;`).replace('#include <beginnormal_vertex>', `int i = int(position.y + 0.5); vec2 a = uP[i > 0 ? i - 1 : 0], b = uP[i < ${N} ? i + 1 : ${N}], t = normalize(b - a); vec3 objectNormal = vec3(0.0, -t.x, t.y);`).replace('#include <begin_vertex>', `vQ = position.xz; vec3 transformed = vec3(position.x, uP[i].y, uP[i].x);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ; uniform sampler2D uInk; uniform float uSunK; uniform vec4 uSign[6];
      float pH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float pN(vec2 p) { p += 300.0; vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(pH(i), pH(i + vec2(1, 0)), f.x), mix(pH(i + vec2(0, 1)), pH(i + vec2(1, 1)), f.x), f.y); }
      float inked(vec4 k, vec2 q) { vec2 o = (q - k.yz) / k.w + 0.5; if (o.x < 0.0 || o.y < 0.0 || o.x > 1.0 || o.y > 1.0) return 0.0; return texture2D(uInk, vec2((k.x + o.x * ${SHEET.big}.0) / ${SHEET.w}.0, 1.0 - (1.0 - o.y) * ${SHEET.big}.0 / ${SHEET.h}.0)).r; }`).replace('#include <color_fragment>', `#include <color_fragment>
      float ink = 0.0; { vec2 q = vQ; ${RULED('q', 'pN')} vec3 c = leaf;
        if (gl_FrontFacing) { vec2 z = q + 0.22 * vec2(pN(q * 1.1) - 0.5, pN(q * 1.1 + 30.0) - 0.5); float v = 0.0; for (int i = 0; i < 6; i++) v = max(v, inked(uSign[i], z)); float e = max(fwidth(v), 0.004), far = smoothstep(0.02, 0.09, fwidth(q.x)), rag = 0.045 * (pN(q * vec2(3.0, 5.0)) - 0.5) * (0.4 + 0.6 * far) + 0.03 * (pN(q * 9.0) - 0.5) * far; ink = smoothstep(0.5 - e, 0.5 + e, v + rag); ink *= 0.93 + 0.07 * mix(pN(q * 0.55), smoothstep(0.25, 0.6, pN(q * vec2(5.0, 9.0))), far); c = mix(c, vec3(0.055, 0.050, 0.075), ink * 0.97); }
        c *= 1.0 - 0.45 * exp(-q.y * 0.9); diffuseColor.rgb = c; }`)
      // (the light that comes through it from behind: strongest where one looks into the sun)
      .replace('#include <opaque_fragment>', `{ vec3 e = normalize(vWp - cameraPosition), sd = ${v3(toSun)}; vec3 nn = normalize(cross(dFdx(vWp), dFdy(vWp))); float back = max(0.0, -dot(nn, sd) * sign(dot(nn, cameraPosition - vWp))), glow = pow(max(dot(e, sd), 0.0), 90.0); outgoingLight += diffuseColor.rgb * uSunK * (vec3(1.0, 0.60, 0.30) * (0.62 * back) + vec3(1.0, 0.72, 0.42) * glow * 1.6 * back) * (1.0 - 0.6 * ink); }\n#include <opaque_fragment>`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;'); };
  const o = new THREE.Mesh(g, L.lit(m)); o.name = 'the page with the question'; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; o.position.set(low.x, 0, low.z); o.rotation.y = PI / 4 + PI; W.root.add(o);
  W.each((b) => { o.visible = b < to; if (!o.visible) return; outline(b, to, pts); shift.uSunK.value = 1.0; });
  yield;
}
