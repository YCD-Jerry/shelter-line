// What a train in the middle of Tokyo runs through: a dozen tracks side by side and the silver trains on them, masts and wires, and the hard
// shadows of houses one does not see. Everything outside runs back past whoever rides (places/cars.js); some of the trains keep up
// with us for a while, others stand. Measures as in cars.js: metres, the floor of a train at y = 0, the ballast at BED.
//
//   const out = yield* yard(W, K, { go, far, day, stop })   then, every frame:   out(head)
//     K      the track: at(s, r) -> { x, z, ry }, s metres along it, r to its right      head   how far along it one is
//     go     { value } the metres the world has run back      still   { value } 1 at full speed, 0 when it stands
//     far    where the second train runs (0: there is none)
//     city   what towers() (skyline.js) is told about the houses beyond the wall: { tone, air }, lighter and further off
import * as THREE from 'three';
import { Kit, craft, box, tube, rod, mesh, once, rng, METAL, PAINT } from 'models/core.js';
import { rowCar, rowMat, YARDSHADE } from 'models/railcar.js';
import { groundMat } from '../engine/ground.js';
import { towers } from './skyline.js';
import { docomo, tocho } from './landmarks.js';
import { PI } from './land.js';

export const BED = -2.0;
const FIRST = 15.5, NEXT = 11.5, ROWS = 7, LEFT = -20.5;                    // the first row beyond the last train we ride in, the distance from track to track, one row on our left
const SC = [2.55, 1.82, 1.62], SLOT = 19.7 * SC[2];                          // a row's car: wider than it is, or it would look narrow beside ours

// ballast, sleepers and rails painted into one sheet that follows the track, a wall on either side, and what lies above it
const GROUND = `{ vec2 q = vec2(vAt.x + uGo, vAt.y); float still = 1.0 - uRush, sharp = mix(0.55, 1.0, still); vec3 n = normalize(cross(dFdx(vGp), dFdy(vGp)));
    float grit = gN(q * vec2(mix(1.2, 5.0, still), 5.0)) * 0.6 + gN(q * vec2(mix(2.0, 11.0, still), 11.0)) * 0.4; c = tone * (0.74 + 0.40 * grit * fine + 0.20 * (1.0 - fine)) * (0.84 + 0.30 * gN(q * vec2(0.06, 0.31))); c = mix(c, c * vec3(0.80, 0.66, 0.52), smoothstep(0.45, 0.75, gN(q * vec2(0.035, 0.22) + 9.0)) * 0.6);
    if (abs(n.y) < 0.4) { float f = fract(q.x / 7.0) * 7.0, j = min(f, 7.0 - f); c = wall * (0.80 + 0.26 * gN(vec2(q.x * 0.35, vGp.y * 1.6)) - 0.26 * smoothstep(0.45, 0.8, gN(vec2(q.x * mix(0.5, 1.6, still), vGp.y * 0.3)))); c *= 1.0 - 0.4 * gLine(j, 0.10) * sharp; c *= 0.62 + 0.38 * smoothstep(-2.0, 1.6, vGp.y); }
    else if (vGp.y > 1.0) { c = above * (0.84 + 0.26 * gN(vec2(q.x * 0.25, q.y * 0.6))); }
    else { float m = uFar + ${(FIRST).toFixed(1)}, a = abs(q.y); if (uFar > 0.0) a = min(a, abs(q.y - uFar)); if (q.y > m - 6.0) a = min(a, abs(mod(q.y - m + ${(NEXT / 2).toFixed(2)}, ${NEXT.toFixed(1)}) - ${(NEXT / 2).toFixed(2)})); a = min(a, min(abs(q.y - (${LEFT.toFixed(1)})), abs(q.y + 14.2)));
      float tie = smoothstep(2.36, 2.30, a), bar = smoothstep(0.30, 0.36, fract(q.x / 1.16)) * smoothstep(0.80, 0.74, fract(q.x / 1.16)), rail = 1.0 - smoothstep(0.05, 0.13, abs(a - 1.26)), web = 1.0 - smoothstep(0.10, 0.30, abs(a - 1.26));
      c = mix(c, c * vec3(0.66, 0.58, 0.52), smoothstep(2.0, 0.3, a) * 0.55); c = mix(c, vec3(0.56, 0.535, 0.49) * (0.8 + 0.3 * gH(vec2(floor(q.x / 1.16), 3.0))), tie * mix(0.42, bar, sharp) * 0.85); c *= 1.0 - 0.45 * web; c = mix(c, vec3(0.30, 0.20, 0.13), web * 0.55); c = mix(c, vec3(0.80, 0.78, 0.74), rail); rough = mix(rough, 0.3, rail);
      c *= 1.0 - 0.62 * smoothstep(12.4, 7.2, abs(q.y)); if (uFar > 0.0) c *= 1.0 - 0.62 * smoothstep(12.4, 7.2, abs(q.y - uFar));      // (dark under the two trains, and beside them)
      float duct = abs(a - 4.6); c = mix(c, vec3(0.62, 0.61, 0.58) * (1.0 - 0.35 * gLine(fract(q.x / 1.9) * 1.9, 0.07) * sharp), smoothstep(0.34, 0.28, duct) * step(3.0, a) * 0.8); }
    c *= mix(vec3(1.0), vec3(0.24, 0.25, 0.33), uShade * yardShade(vGp.xz)); }`;
function ground(W, K, far, day, u, R, bed) {
  const F = [[-150, 5.0], [-34, 3.2], [-27.4, 3.0], [-27, 2.9], [-27, BED], [-8, BED], [R, BED], [R, 2.9], [R + 0.4, 3.0], [R + 12, 3.2], [R + 150, 5.0]], P = [], A = [], I = [], S = []; for (let s = -90; s <= K.len + 170; s += 4) S.push(s);
  for (let j = 1; j < F.length; j++) for (const s of S) { const k = P.length / 3; for (const [r, y] of [F[j - 1], F[j]]) { const p = K.at(s, r); P.push(p.x, y, p.z); A.push(s, r); } if (s !== S[S.length - 1]) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); g.computeVertexNormals();
  const col = (v) => ({ value: new THREE.Color(v) }), m = groundMat(GROUND, { colour: 0xffffff, name: 'railyard', uniforms: { ...u, uFar: { value: far }, tone: col(day ? bed : 0x272c42), wall: col(day ? 0xcfc6b4 : 0x343a56), above: col(day ? 0xb4b0a4 : 0x232a40) } }), was = m.onBeforeCompile; m.side = THREE.DoubleSide;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = 'attribute vec2 aAt; varying vec2 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = aAt;'); s.fragmentShader = `varying vec2 vAt; uniform float uGo, uRush, uFar; uniform vec3 tone, wall, above;\n${YARDSHADE}\n` + s.fragmentShader; };
  const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'yard'; W.add(o); return o;
}
// two cream posts and a trussed beam over four tracks, with everything that hangs on it. Its foot at r = 0, the other at `span`
const gantry = (span) => once('yard gantry ' + span, () => { const k = new Kit(8), C = 0xe9e4d2, S = 0xb9b8b4, D = 0x6a665e, H = 12.4; for (const x of [0, span]) { k.add(new THREE.CylinderGeometry(0.24, 0.32, H, 8), C, PAINT, x, H / 2, 0); for (const y of [1.3, 4.4, 7.4]) k.add(new THREE.CylinderGeometry(0.36, 0.36, 0.15, 8), 0xa8a294, METAL, x, y, 0); k.add(new THREE.BoxGeometry(0.6, 0.95, 0.5), 0xb9bdb0, PAINT, x + 0.1, 2.7, 0.36); }
  const n = Math.round(span / 1.9), y0 = 9.9, y1 = 11.1; for (const y of [y0, y1]) for (const z of [-0.32, 0.32]) k.add(new THREE.BoxGeometry(span, 0.13, 0.13), C, PAINT, span / 2, y, z); for (let i = 0; i < n; i++) { const a = span * i / n, b = span * (i + 1) / n; for (const z of [-0.32, 0.32]) rod(k, [a, i % 2 ? y0 : y1, z], [b, i % 2 ? y1 : y0, z], 0.045, C, PAINT); }
  for (let r = NEXT / 2; r < span; r += NEXT) { for (const s of [-1, 1]) { rod(k, [r + s * 2.0, y0, 0], [r + s * 2.0, 8.6, 0], 0.05, S); } rod(k, [r - 2.0, 8.7, 0], [r + 2.0, 8.3, 0], 0.05, S); for (const [x, y] of [[r - 2.0, 9.4], [r + 2.0, 9.2], [r, 11.6]]) for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 6), 0x9a5a3a, PAINT, x, y + i * 0.13, 0); }
  const o = craft(k.geo(0)); o.name = 'gantry'; return o; });
// a post by itself with an arm, for the side one looks over
const post = () => once('yard post', () => { const k = new Kit(8), C = 0xe9e4d2, S = 0xb9b8b4; k.add(new THREE.CylinderGeometry(0.22, 0.32, 12, 10), C, PAINT, 0, 6, 0); k.add(tube([[0, 8.6, 0], [0.3, 9.9, 0], [1.6, 10.5, 0], [5.4, 10.6, 0]], 0.13, 14, 6), S, METAL); rod(k, [0, 8.0, 0], [5.0, 9.8, 0], 0.06, S); rod(k, [5.0, 10.6, 0], [5.0, 8.7, 0], 0.05, S); for (const [x, y] of [[0.5, 8.4], [0.6, 10.3], [4.6, 9.6]]) for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 8), 0x9a5a3a, PAINT, x + i * 0.13, y, 0); for (const y of [1.2, 4.1, 6.9]) k.add(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 10), 0xa8a294, METAL, 0, y, 0); k.add(box(0.6, 0.95, 0.5, 0.04), 0xb9bdb0, PAINT, 0.1, 2.7, 0.36); const o = craft(k.geo(0)); o.name = 'post'; return o; });
// what stands about between the tracks: a cabinet, a yellow rail, a low signal
const things = () => once('yard things', () => { const G = [];
  { const k = new Kit(2); k.add(box(1.5, 2.0, 0.9, 0.05), 0xa9b3a4, PAINT, 0, 1.2, 0); k.add(box(1.6, 0.12, 1.0, 0.03), 0x8c9688, PAINT, 0, 2.25, 0); k.add(box(1.7, 0.3, 1.1, 0.03), 0xb9b4a8, PAINT, 0, 0.15, 0); k.add(box(0.03, 1.5, 0.03, 0.005), 0x4a5048, PAINT, 0, 1.25, 0.46); k.add(box(0.9, 1.3, 0.8, 0.05), 0xbfc4bc, PAINT, 1.5, 0.75, 0.1); G.push(craft(k.geo(0))); }
  { const k = new Kit(3), Y = 0xe2b21c; for (const x of [-1.6, 1.6]) k.add(tube([[x, 0, 0], [x, 1.9, 0], [x * 0.9, 2.05, 0], [0, 2.05, 0]], 0.07, 12, 6), Y, PAINT); k.add(box(3.1, 0.12, 0.10, 0.02), Y, PAINT, 0, 1.15, 0); G.push(craft(k.geo(0))); }
  { const k = new Kit(4); k.add(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 8), 0xd8d4c6, PAINT, 0, 2.2, 0); k.add(box(0.9, 1.9, 0.34, 0.12), 0x24262c, PAINT, 0, 4.9, 0); for (const [y, c] of [[5.5, 0x3a2a1c], [4.95, 0x37d08c], [4.4, 0x4a1a18]]) k.add(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 12).rotateX(PI / 2), c, PAINT, 0, y, -0.2); for (let i = 0; i < 6; i++) k.add(box(0.5, 0.05, 0.05, 0.01), 0xb4b0a4, METAL, 0, 0.7 + i * 0.5, 0.12); G.push(craft(k.geo(0))); }
  return G; });

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Z = new THREE.Vector3(), OUT = new THREE.Matrix4().makeScale(0, 0, 0);
// one model many times over, each at list[i] = [s, r, y, turn, size]: run past again and again, `S` metres from one time to the next
function passing(W, K, model, list, name, S, back, cast = false) {
  const own = []; model.updateMatrixWorld(true); model.traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, list.length); im.name = name; im.frustumCulled = false; im.castShadow = cast; im.receiveShadow = true; W.add(im); own.push(im); });
  return (head, go) => { list.forEach(([s, r, y, a = 0, k = 1], i) => { const u = (((s - go - head) % S) + S) % S - back + head, p = K.at(u, r); M.compose(V.set(p.x, y, p.z), Q.setFromAxisAngle(UP, p.ry + a), Z.setScalar(k)); for (const im of own) im.setMatrixAt(i, M); }); for (const im of own) im.instanceMatrix.needsUpdate = true; };
}

// the city beyond the wall on either side, low in front, higher behind, and two houses everybody knows. R: where the wall on the right stands. (It stands still while all else runs back: it is far off)
export function beyond(W, K, R, { day = true, marks = null, city = {}, rows = [[14, 15, 7, 17], [34, 18, 14, 34], [66, 25, 26, 78]] } = {}) {
  const q = rng(5), L = []; for (const [d, st, lo, hi] of rows) for (const s of [-1, 1]) for (let x = -50; x < K.len + 190; x += st * (0.8 + q() * 0.4)) { const w = 11 + q() * 7, p = K.at(x, s < 0 ? -30 - d - q() * 7 : R + d + q() * 7); L.push([p.x, p.z, w, w * (0.8 + q() * 0.4), lo + (hi - lo) * Math.pow(q(), 1.6), p.ry, 3]); } for (let i = 0; i < 34; i++) { const p = K.at(K.len + 175 + q() * 90, (q() - 0.35) * 300); L.push([p.x, p.z, 13 + q() * 9, 13 + q() * 9, 16 + q() * 58, p.ry, -2]); } const M = marks || [[docomo, 0.98, 74, 0.50], [tocho, 0.30, 128, 0.52]], near = M.map(([, f, d, k]) => { const p = K.at(K.len * f, R + d); return [p.x, p.z, k * 46]; });
  towers(W, L.filter(([x, z]) => !near.some(([X, Z, w]) => Math.hypot(x - X, z - Z) < w)), { lit: day ? 0.03 : 0.24, tone: day ? 1 : 0.34, seed: 61, name: 'city outside', shadow: false, ...city }); for (const [f, at, d, k] of M) { const o = f({ lit: day ? 0 : 0.6, air: 0.7 }), p = K.at(K.len * at, R + d); o.scale.setScalar(k); W.add(o, p.x, p.z, { y: -3, ry: p.ry - PI / 2 }); }
}

export function* yard(W, K, { go, still, far = 0, day = true, rows = ROWS, bed = 0xb89f78, warm = [1.16, 1.03, 0.80], marks = null, posts = true, city = {} } = {}) {
  const R = far + FIRST + NEXT * (rows - 1) + 8, mid = K.at(K.len / 2), D = [Math.sin(mid.ry), Math.cos(mid.ry)], u = { uGo: go, uRush: still, uShade: { value: day ? 1 : 0 }, uYd: { value: new THREE.Vector4(D[0], D[1], 0, 0) } }, out = [], r = rng(31);
  ground(W, K, far, day, u, R, bed); yield;
  // the rows: [track, how fast against the ground (metres a beat), its colours, where its trains begin and end (slots of 12)]
  const N = 12, S = N * SLOT, OR = 0xf08018, YE = 0xeebb14, GR = 0x4aa64c, BL = 0x2f9ad0, LI = 0x8cc63c, B = [[LEFT, 0, OR, '..<==P==>...'], [0, 8.4, OR, 'P==P=><==P=='], [1, 0, GR, '==P==>.<==P='], [2, 11.6, YE, '=P==P==P==P='], [3, 0, OR, '>.<=P==P=><='], [4, 5.5, LI, '=P==P==P==P='], [5, 0, GR, 'P==>..<==P==']].filter(([k]) => k < rows), cars = [[], [], []];
  B.forEach(([k, v, c, L], n) => { const x = k < 0 ? k : far + FIRST + NEXT * k; [...L].forEach((q, i) => { if (q === '.') return; const kind = q === '<' || q === '>' ? 2 : q === 'P' ? 1 : 0; cars[kind].push({ s: (i + 0.13 * n) * SLOT, r: x, v, c, turn: q === '<' ? PI : 0, id: (n * 13 + i * 7) % 97 / 97 }); }); });
  const mat = rowMat({ run: go, yd: u.uYd, shade: u.uShade, pane: day ? [1.30, 1.20, 0.98] : [1.9, 1.55, 1.05], tone: day ? warm : [1, 1, 1] }), ims = cars.map((L, kind) => { const g = rowCar(kind).clone(), A = new Float32Array(L.length * 3), id = new Float32Array(L.length), c = new THREE.Color(); L.forEach((q, i) => { c.set(q.c).toArray(A, i * 3); id[i] = q.id; }); g.setAttribute('aB', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(id, 1)); const im = new THREE.InstancedMesh(g, mat, L.length); im.name = 'trains in the yard'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; W.add(im); return im; });
  out.push((head, run, t) => { cars.forEach((L, kind) => { L.forEach((q, i) => { const w = (((q.s + q.v * t - run - head) % S) + S) % S - 90 + head, p = K.at(w, q.r); M.compose(V.set(p.x, BED + 1.13 * SC[1] + 0.12, p.z), Q.setFromAxisAngle(UP, p.ry + q.turn), Z.set(...SC)); ims[kind].setMatrixAt(i, M); }); ims[kind].instanceMatrix.needsUpdate = true; }); }); yield;
  // masts, wires, cabinets
  const step = 30, span = NEXT * 2, G = []; for (let k = 0; k + 1 < rows; k += 2) for (let i = 0; i < 9; i++) G.push([i * step + (k % 4) * 6, far + FIRST - NEXT / 2 + NEXT * k, BED, PI]); out.push(passing(W, K, gantry(span), G, 'gantry going by', 9 * step, 70));
  if (posts) out.push(passing(W, K, post(), Array.from({ length: 7 }, (_, i) => [i * 38.6, -11.6, BED, PI]), 'mast going by', 7 * 38.6, 70));
  const T = [[], [], []]; for (let i = 0; i < 46; i++) { const k = Math.floor(r() * (rows + 1)), x = k === 0 ? (r() < 0.4 ? -22.6 : far + FIRST - NEXT / 2 + 0.6) : far + FIRST + NEXT * (k - 0.5) + (r() - 0.5) * 1.2; T[r() < 0.42 ? 0 : r() < 0.6 ? 1 : 2].push([i / 46 * 270 + r() * 4, x, BED, r() < 0.5 ? 0 : PI / 2, 0.95]); } things().forEach((o, i) => { if (T[i].length) out.push(passing(W, K, o, T[i], 'by the track', 270, 80)); });
  { const P = [], I = [], w = 0.045, put = (r0, y, sag) => { for (let s = -80; s < K.len + 150; s += 10) { const k = P.length / 3; for (const [e, h] of [[0, -w], [0, w], [10, -w], [10, w]]) { const p = K.at(s + e, r0), f = ((s + e) % 30 + 30) % 30 / 30; P.push(p.x, y - sag * 4 * f * (1 - f) + h, p.z); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }; for (let k = 0; k < rows; k++) { const x = far + FIRST + NEXT * k; put(x, BED + 8.45, 0); put(x, BED + 10.3, 1.1); if (k % 2) put(x + NEXT / 2, BED + 12.2, 0.5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, new THREE.MeshBasicMaterial({ color: day ? 0x4a4640 : 0x0c0f18, side: THREE.DoubleSide }), 0, 0, 0, false); o.name = 'wires'; W.add(o); } yield;
  beyond(W, K, R, { day, marks, city });
  return (head, run, t) => { const p = K.at(head); u.uYd.value.set(D[0], D[1], run - (p.x * D[0] + p.z * D[1]) + head, -p.x * D[1] + p.z * D[0]); for (const f of out) f(head, run, t); };
}
