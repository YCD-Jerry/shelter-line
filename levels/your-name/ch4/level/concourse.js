// Another spring, a morning like every morning: he goes through the gates and up the moving stairs. The big hall of the station, seen from low down along its
// whole length: a ceiling with its rows of lamps, on the right a wall of piers with high windows between them, and through those the sun, slanting toward us,
// in broad bars down to the polished floor. Under the windows, in the cool shade, stand the green gates; at every tap the next one opens. Behind them it goes on.
// At the end the wall stops: two moving stairs go up into the light, to the platforms.
// Somebody in the crowd has a red cord in her hair. The line comes near, she turns her head: it is somebody else.
//
// Measured along the hall (u), from the point where the line comes in, and across it (t, to the right) from the middle of the way, which runs from t = -4 to 4
// as long as it is among the gates, comes in from the left before that and goes out to the right after it. Life is LIFE times as big here (places/size.js).
import * as THREE from 'three';
import { Kit, box, held, tween, once, rng, mesh, canvasTex, GLAZE, PAINT as FLAT } from 'models/core.js';
import { Board, SIGN, PITCH, HINGE, LANE, plate, gate, flap, plaque, stairs, step, machines, poster, hang, fascia, clock, hand, passer } from 'models/gates.js';
import { makeCherry } from 'models/plants.js';
import { corners, ring, K, PI, TAU, lerp } from 'places/land.js';
import { frame } from 'places/tokyoparts.js';
import { towers } from 'places/city.js';
import { groundMat } from 'engine/ground.js';
import { reflects, MIRROR, MIRROR_GLSL } from 'engine/mirror.js';
import { LOOK } from 'engine/look.js';
import { indoor } from 'places/indoor.js';
import { light } from 'places/lights.js';
import { acts, crowd, person } from 'places/folk.js';
import { way } from 'places/way.js';
import { secAt } from 'engine/path.js';
import { LIFE } from 'places/size.js';
import { twin } from './library.js';

const { sin, cos, min, max, floor, hypot } = Math, D = PI / 180;
// the hall lies a little askew to the way's own frame, so that the gates stand beside it all along
const ASKEW = 9.5 * D, MIDDLE = 11.7;
export const HALL = { A: -64, Z: 150, LEFT: -26, WING: -66, TURN: 24, ROW: -14.6, WALL: 10.8, THICK: 1.7, DOOR: 7.5, SILL: 8.9, TOP: 15.7, CEIL: 18.9, BACK: 34, BAY: 18, GATES: 8.95, END: 98, OPEN: 134, DEEP: 44, UP: 9 };
const piers = []; for (let u = -46; u <= HALL.END; u += HALL.BAY) piers.push(u);
// the sun: forty degrees up, before us on the right, so that it comes in by the windows over the gates and meets us
const RY0 = 46.68 * D, SUN = ((a, h) => ({ x: 30 * sin(a), z: 30 * cos(a), y: 30 * Math.tan(h) }))(RY0 + ASKEW - 50 * D, 40 * D);
const [N, NF] = light.noon;
export const MORNING = [{ ...N, con: 1.24, sat: 1.06, exposure: 1.0, bloom: 0.55, sun: { colour: 0xffdfae, k: 4.9, line: 3.2, ...SUN }, sky: 0xc2cbe0, ground: 0xb9a692, hemi: 0.86, air: 0xdfe4ee, film: { ...N.film, zen: 0x3a80d0, mid: 0x8fc2ea, hor: 0xf2f0ea, lit: 0xfffaf0, sunC: 0xfff0d2, sunE: 0.3, cum: 0.5, high: 0.4, flare: 0 } }, { ...NF, shade: [0.90, 0.92, 1.07], grain: 0.035, cloud: 0, leak: 0, pool: 0.1 }];

const plain = () => once('hall plain', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'hall plain'; return m; });
// walls and ceilings of big plates with a fine joint between them; every plate a little lighter or darker than the next. (vInP: where in the hall, from places/indoor.js)
const plates = () => once('hall plates', () => { const m = twin(plain()), was = m.onBeforeCompile; m.onBeforeCompile = function (q, r) { was.call(this, q, r); q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 N = abs(normalize(cross(dFdx(vInP), dFdy(vInP)) + 1e-5)); vec2 z = N.y > 0.6 ? vec2(3.0, 2.25) : vec2(4.5, 1.72), q = (N.y > 0.6 ? vInP.xz : vec2(N.z > 0.6 ? vInP.x + 1.0 : vInP.z, vInP.y - 0.6)) / z, f = fract(q), i = floor(q), w = fwidth(q); vec2 e = min(f, 1.0 - f) * z, p = w * z; float near = 1.0 - smoothstep(0.10, 0.45, max(w.x, w.y));
    diffuseColor.rgb *= 1.0 + 0.055 * (fract(sin(dot(i, vec2(12.99, 78.23))) * 437.5) - 0.5) * near - 0.30 * near * max(1.0 - smoothstep(0.018, 0.018 + p.x, e.x), 1.0 - smoothstep(0.018, 0.018 + p.y, e.y)); }`); }; m.customProgramCacheKey = () => 'hall plates'; return m; });
const tube = () => once('hall lamps', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.72, 1.74, 1.66) }));
// polished stone in big squares, a darker row now and then; it shows the lamps, the windows and the people upside down, the more the flatter one looks
const polished = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = function (q, r) { was.call(this, q, r); q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', `{ float g = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); vec4 l = mirrorOf(vGp, tilt * vec2(0.008, 0.012), 0.012); outgoingLight = outgoingLight * (1.0 - 0.32 * l.a) + l.rgb * (0.10 + 0.62 * g * g * g) * dull; }\n#include <opaque_fragment>`); }; return m; };
const STONE = (a) => `{ vec2 A = vec2(${sin(a).toFixed(5)}, ${cos(a).toFixed(5)}), q = vec2(dot(p, A), dot(p, vec2(-A.y, A.x))) / 1.8, i = floor(q), f = fract(q); float id = gH(i + 300.0), px = fwidth(q.x) + fwidth(q.y), near = 1.0 - smoothstep(0.12, 0.6, px), band = step(9.0, mod(i.y, 10.0));
  c *= 0.93 + 0.11 * id + 0.05 * (gN(p * 1.3) - 0.5) + 0.05 * (gN(p * 17.0) - 0.5) * near; c = mix(c, c * vec3(0.66, 0.64, 0.68), band * 0.55); float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)); c *= 1.0 - 0.42 * gLine(e, 0.014) * near;
  rough = 0.34 + 0.10 * id + 0.16 * gN(p * 0.7); bump += (vec2(id, fract(id * 9.1)) - 0.5) * 0.010 * near; tilt = (vec2(id, fract(id * 9.1)) - 0.5) * near; dull = 0.62 + 0.38 * gN(p * 0.35 + 7.0); }`;

export function* concourse(W, B0, B1, { seed = 27 } = {}) {
  const r = rng(seed), F = frame(W, B0, B1, { room: 3, least: 7 }), RY = F.RY + ASKEW, p0 = F.at(0, 0), dx = sin(RY), dz = cos(RY), at = (u, t) => ({ x: p0.x + dx * u - dz * (t + MIDDLE), z: p0.z + dz * u + dx * (t + MIDDLE) }), put = (o, u, t, y = 0, ry = 0, opt = {}) => { const q = at(u, t); return W.add(o, q.x, q.z, { y, ry: RY + ry, ...opt }); }, inv = (q) => { const x = q.x - p0.x, z = q.z - p0.z; return [x * dx + z * dz, -x * dz + z * dx - MIDDLE]; };
  const { A, Z, LEFT, WALL, THICK, DOOR, SILL, TOP, CEIL, BACK, BAY, GATES, END, OPEN, DEEP, UP, WING, TURN, ROW } = HALL, zero = at(0, 0), REAL = (o) => { o.scale.setScalar(LIFE); return o; }, hung = (o, what) => { o.userData.hangs = what; return o; };
  const STAIRS = { u: 114.5, t: 14 }; let ride = null;
  // ---- the light: the band of windows on the right; lamps over the gates and along the ceiling
  const bays = piers.slice(0, -1).map(u => u + BAY / 2), HW = 6.7, L = indoor({ at: [zero.x, zero.z], ry: RY, wall: WALL, pane: [A, END, SILL, TOP], post: [], sky: 0xdfe8fb, haze: 0xfff0da, k: 1.5, amb: 0.9, share: [0.86, 1],
    rows: [{ at: [-58, DOOR - 0.4, 8.6], step: [9, 0], n: 18, colour: 0xf2fbff, k: 0.95, reach: 6.5, cone: 0.1 }, { at: [-58, CEIL - 0.6, -6], step: [15, 0], n: 14, colour: 0xf4f2ff, k: 0.42, reach: 17, cone: 0.05 }],
    beams: { panes: bays.slice(1).map(u => [u - HW, u + HW, SILL, TOP]), colour: 0xffe9c6, k: 0.016, far: 40 } });
  W.before(() => L.sun(LOOK.uLkSunD.value));
  for (const u of bays) { const q = at(u, WALL); W.window(q.x, q.z, RY + PI / 2, { width: HW * 2, height: TOP, sill: SILL, cols: 4, rows: 2, bar: 0.07, curtain: 0, name: 'high window', wide: 150 }); }
  { const q = at((END + OPEN) / 2, DEEP); W.window(q.x, q.z, RY + PI / 2, { width: OPEN - END - 2, height: CEIL, sill: UP + 1, cols: 9, rows: 3, bar: 0.08, curtain: 0, name: 'the glass over the stairs', wide: 150 }); const p = at(OPEN, (14 + DEEP) / 2 - 0.5); W.window(p.x, p.z, RY + PI, { width: DEEP - 15, height: CEIL - 1.2, sill: 1.3, cols: 7, rows: 3, bar: 0.05, curtain: 0, name: 'the glass beside the stairs', wide: 150 }); }
  const lay = (k, m, name, shadow = false) => { const o = new THREE.Mesh(k.geo(0), m); o.name = name; o.castShadow = shadow; o.receiveShadow = true; return o; }, flat = (u0, u1, t0, t1, y, m, name, down = false) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(t1 - t0, u1 - u0).rotateX(down ? PI / 2 : -PI / 2), m); o.name = name; o.receiveShadow = true; return put(o, (u0 + u1) / 2, (t0 + t1) / 2, y); };
  // ---- the floor, and the yellow line one follows over it
  flat(A, Z + 1, WING, DEEP, 0, L.lit(polished(groundMat(STONE(RY), { colour: 0x8f8b8b, name: 'hall floor', tools: 'vec2 tilt; float dull; ' + MIRROR_GLSL, uniforms: MIRROR })), { gloss: 0.35 }), 'the floor');
  for (const o of way(W, B0 - 2.4, B1 + 2.2, { kind: 'city', half: 0.72, y: 0.03 })) o.material = L.lit(twin(o.material), { gloss: 0.3 }); yield;
  // ---- the shell. The right wall is one sheet with holes (boxes set side by side show a hair of light at every joint)
  const shell = new Kit(61), WHITE = 0xc9c2b8, side = (o) => put(o, 0, 0, 0, 0), seen = [];
  { const hole = (a, b, y0, y1) => [[a, y0], [a, y1], [b, y1], [b, y0]], outline = [[A, DOOR], [END + 1.5, DOOR], [END + 1.5, TOP + 1], [OPEN - 1.5, TOP + 1], [OPEN - 1.5, 0], [Z, 0], [Z, CEIL], [A, CEIL]], wall = plate(outline, THICK, bays.map(u => hole(u - HW, u + HW, SILL, TOP)));
    shell.at(0, 0, 0, { ry: -PI / 2 }, () => shell.add(wall, WHITE, FLAT, 0, 0, -0, { v: 0 })); }
  yield; { const o = lay(shell, L.lit(plates()), 'the wall over the gates'); /* x along u after the turn */ put(o, 0, WALL + THICK / 2, 0, 0); }
  yield* rest();
  function* rest() {
    // window frames, what one sees of the panes
    const k = new Kit(62), G = new THREE.PlaneGeometry(1, 1), FR = 0x5c6570; for (const u of bays) { for (let i = 0; i <= 4; i++) k.add(box(0.5, TOP - SILL, 0.26, 0.03), FR, FLAT, 0, (SILL + TOP) / 2, u - HW + 0.13 + i * (HW * 2 - 0.26) / 4, { v: 0 }); for (const y of [SILL + 0.13, (SILL + TOP) / 2, TOP - 0.13]) k.add(box(0.44, 0.26, HW * 2, 0.03), FR, FLAT, 0, y, u, { v: 0 }); } put(lay(k, L.kit, 'window bars'), 0, WALL + 0.9);
    { const P = [], I = []; for (const u of bays) { const b = P.length / 3; P.push(0, SILL, u - HW, 0, SILL, u + HW, 0, TOP, u + HW, 0, TOP, u - HW); I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = L.glass(g, { gleam: 0.10 }); put(o, 0, WALL + 0.9); const q = new THREE.Mesh(g, once('panes in the floor', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.40, 1.48), side: THREE.DoubleSide }))); q.name = 'the windows in the floor'; q.visible = false; q.userData.double = true; put(q, 0, WALL - 0.1); seen.push(q); }
    yield;
    // the ceiling with its ribs and its rows of lamps; the lower one behind the gates. From the left, where the line comes in, a broad passage runs into the hall
    const c = new Kit(63), lamps = new Kit(64), WARM = 0xcdc6bb, PALE = 0xd9d5cd, W2 = WALL - WING, plane = (w, h, x, y, z, ry, col) => c.add(new THREE.PlaneGeometry(w, h).rotateY(ry), col, FLAT, x, y, z, { v: 0 });
    c.add(new THREE.PlaneGeometry(W2, Z - A).rotateX(PI / 2), PALE, FLAT, -(WING + WALL) / 2, CEIL, (A + Z) / 2, { v: 0 }); for (let u = A; u < Z; u += 9) { c.add(new THREE.BoxGeometry(W2, 0.9, 0.8), 0xc6c0b8, FLAT, -(WING + WALL) / 2, CEIL - 0.45, u, { v: 0 }); } for (const t of [-20.5, ROW + 1.8, -5.5, 2]) for (let u = A + 4.5; u < Z - 4; u += 9) lamps.add(new THREE.BoxGeometry(0.62, 0.10, 6.6), 0xffffff, FLAT, -t, CEIL - 0.10, u, { v: 0 }); for (const t of [-29, -38, -47, -56]) for (let u = A + 4.5; u < TURN - 4; u += 9) lamps.add(new THREE.BoxGeometry(0.62, 0.10, 6.6), 0xffffff, FLAT, -t, CEIL - 0.10, u, { v: 0 });
    c.add(new THREE.PlaneGeometry(BACK - WALL, END - A).rotateX(PI / 2), 0xbfbcbc, FLAT, -(BACK + WALL) / 2, DOOR, (A + END) / 2, { v: 0 }); for (const t of [15.5, 21.5, 27.5]) for (let u = A + 6; u < END - 2; u += 9) lamps.add(new THREE.BoxGeometry(0.5, 0.10, 6.4), 0xffffff, FLAT, -t, DOOR - 0.08, u, { v: 0 }); lamps.add(new THREE.BoxGeometry(0.34, 0.08, END - A), 0xffffff, FLAT, -(WALL - 1.0), DOOR - 0.12, (A + END) / 2, { v: 0 });
    // the walls: on the left, round the corner of the passage, behind the gates
    plane(Z - TURN, CEIL, -LEFT, CEIL / 2, (TURN + Z) / 2, -PI / 2, WARM); plane(LEFT - WING, CEIL, -(LEFT + WING) / 2, CEIL / 2, TURN, PI, WARM); plane(TURN - A, CEIL, -WING, CEIL / 2, (A + TURN) / 2, -PI / 2, WARM); plane(END - A, DOOR, -BACK, DOOR / 2, (A + END) / 2, PI / 2, 0xb1b0b6);
    put(lay(c, L.lit(plates()), 'the ceiling and the walls'), 0, 0); const lm = new THREE.Mesh(lamps.geo(0), tube()); lm.name = 'lamps'; put(lm, 0, 0); seen.push(lm); yield;
    // where the stairs go up it is all glass, right and left and behind them
    { const g = new Kit(60), e = new Kit(59), T0 = 14, T1 = DEEP - 1, Y1 = CEIL - 1.2; for (const [u, y0] of [[END + 0.4, 9], [OPEN, 1.3]]) { g.at(0, 0, u, { ry: PI }, () => g.add(plate([[WALL + 0.4, 0], [DEEP, 0], [DEEP, CEIL], [WALL + 0.4, CEIL]], 0.8, [[[T0, y0], [T0, Y1], [T1, Y1], [T1, y0]]]), WHITE, FLAT, 0, 0, 0, { v: 0 })); e.at(0, 0, u, { ry: PI }, () => { for (let i = 0; i <= 7; i++) e.add(box(0.24, Y1 - y0, 0.4, 0.03), FR, FLAT, lerp(T0, T1, i / 7), (y0 + Y1) / 2, 0, { v: 0 }); for (const y of [y0 + 0.12, lerp(y0, Y1, 0.36), lerp(y0, Y1, 0.70), Y1 - 0.12]) e.add(box(T1 - T0, 0.24, 0.36, 0.03), FR, FLAT, (T0 + T1) / 2, y, 0, { v: 0 }); }); }
      g.add(new THREE.PlaneGeometry(DEEP - WALL, OPEN - END).rotateX(PI / 2), PALE, FLAT, -(DEEP + WALL) / 2, CEIL, (OPEN + END) / 2, { v: 0 }); put(lay(g, L.lit(plates()), 'the hall of the stairs'), 0, 0); put(lay(e, L.kit, 'its glass'), 0, 0); }
    // the end of the hall, all glass, and the square before the station behind it
    { const w = WALL - LEFT, m = (LEFT + WALL) / 2, g = new Kit(65), e = new Kit(66), X0 = -17, X1 = 13, Y1 = 15.6; g.add(plate([[-w / 2, 0], [X0, 0], [X0, Y1], [X1, Y1], [X1, 0], [w / 2, 0], [w / 2, CEIL], [-w / 2, CEIL]], 1.2), WHITE, FLAT, 0, 0, 0, { v: 0 }); put(lay(g, L.lit(plates()), 'the end of the hall'), Z, m, 0, PI);
      for (let i = 0; i <= 6; i++) e.add(box(i % 3 ? 0.26 : 0.5, Y1, 0.5, 0.03), FR, FLAT, lerp(X0, X1, i / 6), Y1 / 2, 0, { v: 0 }); for (const y of [5.6, 10.6, Y1 - 0.2]) e.add(box(X1 - X0, y === 5.6 ? 0.7 : 0.3, 0.46, 0.03), FR, FLAT, (X0 + X1) / 2, y, 0, { v: 0 }); put(lay(e, L.kit, 'the doors'), Z, m, 0, PI); }
    // the glass over the stairs
    { const w = OPEN - END, e = new Kit(67); for (let i = 0; i <= 9; i++) e.add(box(0.3, CEIL - UP, 0.4, 0.03), FR, FLAT, (i / 9 - 0.5) * (w - 1), (CEIL + UP) / 2, 0, { v: 0 }); for (const y of [UP + 0.6, UP + 4.4, CEIL - 0.3]) e.add(box(w, 0.3, 0.4, 0.03), FR, FLAT, 0, y, 0, { v: 0 }); e.add(box(w, UP, 0.8, 0.03), 0xb9bac6, FLAT, 0, UP / 2, 0, { v: 0 }); e.add(box(w, 0.8, DEEP - 38, 0.03), 0xc9cad2, FLAT, 0, UP - 0.4, (DEEP - 38) / 2, { v: 0 }); put(lay(e, L.kit, 'the glass over the stairs'), (OPEN + END) / 2, DEEP, 0, PI / 2); }
    yield;
    // ---- piers of warm stone, a lit picture on two sides of each; over the gates the band that says what lies behind them
    { const b = new Board(68); piers.forEach((u, i) => { b.at(-(WALL + 0.2), 0, u, {}, () => { b.add(box(2.6, DOOR + 0.2, 2.8, 0.06), 0xb79f8d, FLAT, 0, DOOR / 2, 0, { v: 0 }); b.add(box(2.7, 0.5, 2.9, 0.05), 0x6d625e, FLAT, 0, 0.25, 0, { v: 0 }); for (const y of [2.1, 4.0, 5.9]) b.add(new THREE.BoxGeometry(2.62, 0.05, 2.82), 0x8f7d70, FLAT, 0, y, 0, { v: 0 }); b.at(0, 0, 0, { s: LIFE }, () => { poster(b, (i * 5 + 1) % 12, 0, 1.75, -0.79, 1.03, { ry: PI }); poster(b, (i * 5 + 4) % 12, 0.733, 1.75, 0, 1.03, { ry: PI / 2 }); }); }); });
      bays.forEach((u, i) => b.at(-(WALL - 0.12), DOOR - 0.72, u, { ry: PI / 2, s: LIFE }, () => fascia(b, (BAY - 2.8) / LIFE))); put(b.mesh(L, 'the piers', { glow: 0.74, shadow: false }), 0, 0); }
    yield;
    // ---- a row of square columns down the left of the hall, a lit picture on each (one is left out: there the camera swings round toward the stairs); behind them, along the wall, shop windows
    { const b = new Board(69); for (let i = 0, u = TURN + 2; u < Z - 8; u += BAY, i++) if (i !== 3) b.at(-ROW, 0, u, {}, () => { b.add(box(2.5, CEIL - 0.9, 2.5, 0.08), 0xc3b7a8, FLAT, 0, (CEIL - 0.9) / 2, 0, { v: 0 }); b.add(box(2.62, 0.62, 2.62, 0.06), 0x6d625e, FLAT, 0, 0.31, 0, { v: 0 }); for (const y of [2.1, 4.0, 5.9, 7.8, 11.4, 15.0]) b.add(new THREE.BoxGeometry(2.52, 0.05, 2.52), 0x94867a, FLAT, 0, y, 0, { v: 0 }); b.at(0, 0, 0, { s: LIFE }, () => { poster(b, (i * 7 + 8) % 12, 0, 1.75, -0.70, 1.10, { ry: PI }); poster(b, (i * 7 + 3) % 12, -0.70, 1.75, 0, 1.10, { ry: -PI / 2 }); }); });
      for (let i = 0, u = TURN + 11; u < Z - 6; u += BAY, i++) b.at(-(LEFT + 0.1), 0, u, { ry: -PI / 2, s: LIFE }, () => { b.add(box(8.4, 0.72, 0.5, 0.03), [0x2f6b58, 0xb8552f, 0x31507c, 0x7d3a4c][i % 4], FLAT, 0, 3.4, 0.25, { v: 0 }); if (i % 3 === 0) b.sign(0, 3.4, 0.52, 1.8, 0.62, SIGN.flowers); for (let j = 0; j < 5; j++) poster(b, (i * 5 + j * 3) % 12, -3.3 + j * 1.65, 1.62, 0.05, 1.42); }); put(b.mesh(L, 'columns', { glow: 0.74, shadow: false }), 0, 0); }
    yield;
  }
  // ---- the gates: eight ways through between two piers; where the tickets are sold there are none
  const P = PITCH * LIFE, SHOP = 6, WAYS = [], bodies = []; bays.forEach((u, i) => { if (i === SHOP - 1) return; for (let j = 0; j <= 8; j++) { const q = at(u + (j - 4) * P, GATES); bodies.push([q.x, 0, q.z, RY + PI / 2, LIFE]); if (j < 8) WAYS.push(u + (j - 3.5) * P); } });
  const gb = new Board(5); gate(gb); const gm = gb.mesh(L, 'a gate', { glow: 0.9 }); const gates = W.many(gm, bodies); yield; W.solids.add(gates[0], W.cur, { fix: true }); yield;      // (who misses a corner to the right runs into them)
  // what each tap opens: the nearest way through that is still ahead of the line
  const taps = corners(B0 - 0.2, B1 + 0.2).map(q => ({ q, u: inv(q)[0] })), used = new Set(), opens = taps.map(({ u }) => { let best = -1, b = 1e9; WAYS.forEach((w, i) => { if (used.has(i)) return; const d = w - u, s = d < 4 ? 40 - d * 3 : Math.abs(d - 9); if (s < b) { b = s; best = i; } }); used.add(best); return best; }), free = new Set(); WAYS.forEach((_, i) => { if (!used.has(i) && r() < 0.42) free.add(i); });
  const pads = { shut: [], open: [] }, marks = { no: [[], []], go: [[], []] }, HX = P / 2 - HINGE.x * LIFE, HT = GATES - HINGE.z * LIFE, pose = (w, e, a) => { const q = at(w - e * HX, HT); return [q.x, HINGE.y * LIFE, q.z, RY - e * (PI / 2 + a), LIFE]; }, body = (w, e) => { const q = at(w + e * P / 2, GATES); return [q.x, 0, q.z, RY + PI / 2, LIFE]; };
  WAYS.forEach((w, i) => { if (used.has(i)) return; const f = free.has(i); for (const e of [-1, 1]) { pads[f ? 'open' : 'shut'].push(pose(w, e, f ? 1.45 : 0)); marks[f ? 'go' : 'no'][e > 0 ? 1 : 0].push(body(w, e)); } });
  const leather = new THREE.Mesh(flap(), L.kit), print = gm.children[1].material; leather.name = 'the pads of the gates'; W.many(leather, [...pads.shut, ...pads.open], { shadow: false }); const sign = (go, e) => { const o = new THREE.Mesh(plaque(go, e), print); o.name = 'what one may do here'; return o; }; for (const g of ['no', 'go']) for (const e of [0, 1]) W.many(sign(g === 'go', e ? 1 : -1), marks[g][e], { shadow: false });
  const single = (o, [x, y, z, ry, s]) => { o.scale.setScalar(s); return W.add(o, x, z, { y, ry }); };
  taps.forEach(({ q }, i) => { const w = WAYS[opens[i]], two = [-1, 1].map(e => [e, single(leather.clone(), pose(w, e, 0)), single(sign(false, e), body(w, e)), single(sign(true, e), body(w, e))]); for (const [, , , go] of two) go.visible = false; const o = ring(W, q.x, q.z, { R: 5, colour: 0xfff2d8, power: 0.5, y: 0.05 });
    W.onTap(q.beat, () => { o.go(); for (const [, , no, go] of two) { no.visible = false; go.visible = true; } tween(0.34, (t) => { const k = 1 - (1 - t) ** 3; for (const [e, f] of two) f.rotation.y = RY - e * (PI / 2 + 1.45 * k); }); }); }); yield;
  // ---- where the tickets are sold: the machines under the map
  { const b = new Board(70), u = bays[SHOP - 1]; b.at(0, 0, 0, { s: LIFE }, () => machines(b, 6)); b.add(new THREE.BoxGeometry(BAY - 2.8, DOOR, 0.3), 0xd8d5d2, FLAT, 0, DOOR / 2, -0.2, { v: 0 }); const o = put(b.mesh(L, 'ticket machines', { glow: 0.8, shadow: false }), u, WALL - 0.4, 0, PI / 2); W.solids.add(o, W.cur, { name: 'ticket machines' }); }
  // ---- behind the gates: pictures, the ways up to the other tracks
  { const b = new Board(71); bays.forEach((u, i) => { b.at(-u, 0, 0, { s: LIFE }, () => { for (let j = 0; j < 3; j++) poster(b, (i * 3 + j * 4 + 2) % 12, -2.9 + j * 1.25, 1.9, 0.02, 1.03); b.sign(2.6, 2.9, 0.06, 4.2, 0.57, i % 2 ? SIGN.tracks : SIGN.central); b.add(new THREE.BoxGeometry(3.6, 2.5, 0.05), 0x6c7488, FLAT, 2.6, 1.25, 0.03, { v: 0 }); for (let j = 0; j < 9; j++) b.add(new THREE.BoxGeometry(3.4, 0.15, 0.02), [0xe8ecf4, 0xaab2c6][j % 2], FLAT, 2.6, 0.12 + j * 0.27, 0.07, { v: 0 }); }); }); put(b.mesh(L, 'behind the gates', { glow: 0.7, shadow: false }), 0, BACK - 0.1, 0, PI / 2); }
  yield;
  // ---- the moving stairs
  { const b = new Board(72), { u, t } = STAIRS, S = stairs(b, 3, { up: UP / LIFE }), o = REAL(b.mesh(L, 'moving stairs')); put(o, u, t, 0, -PI / 2); W.solids.add(o, W.cur, { name: 'moving stairs' });
    const n = floor(S.LEN / 0.40), steps = new THREE.InstancedMesh(step(), L.kit, n * 3), M = new THREE.Matrix4(); steps.name = 'its steps'; steps.receiveShadow = true; o.add(steps); const T = held([0]), who = ['officeM', 'officeF', 'shirtM', 'blouseF', 'casualF', 'officeM', 'coatM', 'summerF', 'schoolF', 'officeM'], riders = []; const go = (s) => { for (let l = 0; l < 3; l++) for (let i = 0; i < n; i++) { const f = ((i / n + (l < 2 ? 1 : -1) * s) % 1 + 1) % 1, [y, z] = S.at(f); steps.setMatrixAt(l * n + i, M.makeTranslation(S.x(l), y + 0.03, z)); } steps.instanceMatrix.needsUpdate = true; for (const q of riders) { const f = ((q.f + (q.l < 2 ? 1 : -1) * s) % 1 + 1) % 1, [y, z] = S.at(f); q.o.position.set(S.x(q.l) + q.x, y + 0.03, z); q.o.visible = !q.gone && f > 0.03 && f < 0.97; } };
    for (let l = 0; l < 3; l++) for (let i = 0, k = l; i < 7; i++) { if (r() < 0.22) continue; const f = (Math.round((i + 0.5 + r() * 0.3) / 7 * n) + 0.0) / n, p = person({ who: who[(k++ * 3 + l) % who.length], pose: ['stand', 'phone', 'stand', 'hands', 'bag'][(i + l * 2) % 5], seed: l * 10 + i }); p.rotation.y = l < 2 ? 0 : PI; hung(p, 'on the stairs'); p.traverse(m => { if (m.isMesh) m.castShadow = false; }); o.add(p); riders.push({ o: p, l, f, x: (r() < 0.75 ? -1 : 1) * 0.16 }); }
    // (until b0 he stands at the foot of them. Whoever would come up through him there, or stand on his step later, has gone up long ago)
    ride = (q, l, b0) => { hung(q, 'on the stairs'); q.position.x = S.x(l) - 0.16; o.add(q); const way = (b) => 0.05 + Math.max(0, secAt(b) - secAt(b0)) * 0.5 / S.LEN; for (const p of riders) if (p.l === l) for (let b = B0 - 3; b < B1 + 3; b += 0.25) if (Math.abs(((p.f + secAt(b) * 0.5 / S.LEN) % 1 + 1) % 1 - way(b)) * S.LEN < 0.45) p.gone = true;
      W.each((b) => { const [y, z] = S.at(min(0.97, way(b))); q.position.y = y + 0.03; q.position.z = z; }); return q; };
    steps.computeBoundingSphere(); go(0); steps.computeBoundingSphere(); steps.frustumCulled = false; W.each((b) => { if (b > B0 - 3 && b < B1 + 3) go(secAt(b) * 0.5 / S.LEN); }); }
  yield;
  // ---- what hangs from the ceiling: ways out, the trains, the clock. (The first one keeps to the left: on an upright phone it would fly by right before the lens)
  const from = (y) => (CEIL - y) / LIFE - 0.4; for (const [rect, u, t, y, w, back] of [[SIGN.gates, 22, -9, 12.4, 4.4, SIGN.exit], [SIGN.exit, 58, -11, 12.4, 5.4, SIGN.gates], [SIGN.led, 74, 3.2, 12.6, 5.2, SIGN.led], [SIGN.chuo, 104, -4, 12.4, 5.2, SIGN.exit], [SIGN.exit, 132, -12, 12.4, 5.0, SIGN.gates]]) { const b = new Board(73); hang(b, rect, w, { rod: from(y), back }); hung(put(REAL(b.mesh(L, 'a board', { glow: 0.72, shadow: false })), u, t, y, PI), 'from the ceiling'); }
  { const b = new Board(74); for (const [i, d] of [[SIGN.sobu, -3.5], [SIGN.chuo, 3.5]]) b.at(-d / LIFE, 0, 0, {}, () => hang(b, i, 3.6, { rod: 2.4 })); hung(put(REAL(b.mesh(L, 'which train', { glow: 0.72, shadow: false })), STAIRS.u, STAIRS.t - 1, 11.6, PI / 2), 'over the stairs'); }
  { const b = new Board(75), y = 12.9; clock(b, 0.86, from(y)); const o = REAL(b.mesh(L, 'the clock', { glow: 0.8, shadow: false })), hands = [[0.42, 0.055, 0.110, 0x1d2026], [0.62, 0.040, 0.116, 0x1d2026], [0.66, 0.014, 0.122, 0xd2342c]].map(([l, w, z, c]) => { const h = new THREE.Mesh(hand(l, w, c), L.kit); h.position.z = z; o.add(h); return h; }); hung(put(o, 88, -3.4, y, PI), 'from the ceiling'); const turn = (s) => { const m = 8 * 60 + 3 + s / 60; hands[0].rotation.z = -m / 720 * TAU; hands[1].rotation.z = -m / 60 * TAU; const k = floor(s), f = min(1, (s - k) * 6); hands[2].rotation.z = -(k - 1 + f) / 60 * TAU; }; turn(20); W.each((b, dt, s) => { if (b > B0 - 3 && b < B1 + 3) turn(20 + s); }); }
  yield;
  // ---- outside: the morning, cherry trees before the station, the towers
  { const q = flat(Z + 0.6, Z + 120, -90, 90, -0.05, groundMat('{ c *= 0.92 + 0.12 * gN(p * 0.3); }', { colour: 0xcfc8c4, name: 'the square' }), 'the square before the station'); q.receiveShadow = false; const C = []; for (const [u, t, s] of [[172, -24, 2.0], [178, -13, 2.3], [170, 6, 1.9], [184, -2, 2.4], [190, 14, 2.2], [192, -30, 2.4], [198, -9, 2.2]]) { const p = at(u, t); C.push([p.x, 0, p.z, r() * TAU, s]); } for (const j of [0, 1]) W.many(makeCherry({ seed: 3 + j * 2, far: true }), C.filter((_, i) => i % 2 === j), { shadow: false });
    const T = [], far = (u, t, w, h) => { const p = at(u, t); T.push([p.x, p.z, w, w * 0.8, h, RY, 0]); }; for (let i = 0; i < 9; i++) far(Z + 90 + r() * 60, -70 + i * 17 + r() * 6, 14 + r() * 9, 34 + r() * 46); for (let i = 0; i < 22; i++) far(-60 + i * 17 + r() * 8, 118 + r() * 60, 15 + r() * 10, 42 + r() * 56); towers(W, T, { lit: 0.02, seed, shadow: false, name: 'the city behind the glass' }); }
  yield;
  // ---- the people: a stream along the left, more behind the gates, some who wait
  const who = [], near = (u, t) => who.some(f => hypot(f[0] - at(u, t).x, f[1] - at(u, t).z) < 1.5), man = (u, t, a, w, own) => { const q = at(u, t); if (W.gap(q.x, q.z) < 2.6 || near(u, t)) return false; who.push([q.x, q.z, RY + a, w, 0, own]); return true; };
  // (they come in groups, as the trains let them out; most go the way the line goes)
  // (nobody's way leads into the row of columns: it is at u = 26, 44 ... 134, t = ROW)
  // Close by on the left as long as we go straight down the hall; where we turn toward the stairs we look across that side, so there they keep to the far one
  for (const [u0, n, back] of [[24, 4, 0], [31, 6, 0], [39, 5, PI], [45, 7, 0], [53, 4, 0]]) for (let i = 0; i < n; i++) man(u0 + r() * 7, -9.0 - r() * 3.2, back, 1); for (const [u0, n, back] of [[66, 5, 0], [76, 6, 0], [84, 4, PI], [92, 7, 0], [101, 5, 0], [111, 6, PI], [121, 6, 0]]) for (let i = 0; i < n; i++) man(u0 + r() * 8, -17.6 - r() * 3.9, back, 1);
  for (let i = 0; i < 15; i++) man(30 + r() * 110, -17.6 - r() * 6.8, i % 2 ? 0 : PI, 1); for (let i = 0; i < 26; i++) man(-10 + r() * 106, 14 + r() * 17, r() < 0.5 ? 0 : PI, 1); for (let i = 0; i < 14; i++) { const u = 116 + r() * 30, t = -11 + r() * 18, a = r() < 0.5 ? -PI / 2 : r() < 0.5 ? 0 : PI; man(a < 0 && [116, 134].some(c => Math.abs(u - c) < 2.8) ? u + 5 : u, t, a, 1); } for (let i = 0; i < 9; i++) man(-40 + r() * 58, -30 - r() * 26, r() < 0.5 ? PI / 2 : -PI / 2, 1);
  for (const [i, u] of piers.entries()) if (i > 1 && r() < 0.8) man(u + (r() - 0.5) * 1.6, WALL - 2.4, PI / 2 + (r() - 0.5) * 0.8, 0, { who: ['officeF', 'shirtM', 'casualF', 'officeM', 'blouseF'][i % 5], pose: ['phone', 'phone', 'stand', 'phone'][i % 4] }); for (const j of [0, 2, 3]) man(bays[SHOP - 1] + (j - 1.5) * 1.68, WALL - 2.6, -PI / 2, 0, { who: ['oldF', 'shirtM', 'summerF', 'officeM'][j], pose: 'stand' });
  const all = crowd(W, who, { seed, wear: 'office' }); if (all) seen.push(...[].concat(all).filter(o => o?.isObject3D)); yield;
  // the girl with the red cord: the line comes straight up to her, she looks round, and it is somebody else
  const HER = { u: 60.5, t: 4.5, b: 138.3 }; { const o = person({ who: 'summerF', hair: 'cord', pose: 'hands', seed: 4, a: 0xe07a62, b: 0xf3ead6 }); o.name = 'somebody else'; put(REAL(o), HER.u, HER.t, 0, 0.2); acts(W, o, [[HER.b, 'toGlance']]); }
  passer(W, 0, 134.4, 137.6); passer(W, 1, 141.2, 143.8, { into: 0.66 });
  reflects(W, seen, B0 - 2, B1 + 1);
  L.dust(W, { n: 460, box: [-10, 110, 0.3, 13, -12, 9], size: 0.055, colour: 0xfff0d2, op: 0.7, seed: 5 });
  return { at, put, RY, len: F.len, L, HER, STAIRS, ride };
}
