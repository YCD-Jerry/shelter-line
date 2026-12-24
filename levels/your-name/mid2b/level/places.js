// Where the quiet passage goes (plan.js says when, bridge.js and plan.js from where one looks). The places themselves stand in
// shared/places/; here is the order, the hour, and what he holds in his hands: a telephone, a drawing, a flask.
import * as THREE from 'three';
import { Kit, craft, box, mesh, held, tween, canvasTex, once, PAINT as FLAT } from 'models/core.js';
import { posAt, P } from 'engine/path.js';
import { light } from 'places/lights.js';
import { home } from '../../ch2/level/p_home.js';
import { town } from 'places/town.js';
import { footbridge } from 'places/footbridge.js';
import { rim } from 'places/rim.js';
import { crater } from 'places/crater.js';
import { cave, bottle } from 'places/cave.js';
import { taki, POSES, bones, HE } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { place } from '../../ch2/level/place.js';
import { door } from 'places/door.js';
import { ribbon } from 'places/cord.js';
import { smooth, wave, midline, sheet, rng } from 'places/land.js';
import * as M_ from 'models/plants.js';
import { spot, vale } from 'places/vale.js';
import { swardMat } from 'places/sward.js';
import { way } from 'places/way.js';
import { paintedTree } from 'places/woods.js';
import { inThisAir } from 'places/grove.js';
import { SHEETS, LAKE } from 'places/sketches.js';
import { rockPainting } from './story.js';
// the last picture is the first one of the next passage: clear, and far off a cloud with a red light in it
import { apart } from './apart.js';
import { stands } from './bridge.js';
import { T, SPOT, K } from './plan.js';

const [MIST, MISTF] = light.mist, CLEARER = { ...MIST, sat: 0.80, sky: 0xa4bcc8, air: 0xa8bec8, top: 0x8aa6b6, fog: [160, 1800] };                        // no rain yet, everything grey: the water has to be seen from one end to the other
const NEARER = { ...MIST, sat: 0.8, sky: 0x9cd0d0, ground: 0x3a6a64, exposure: 1.04, air: 0xa2ccca, fog: [70, 460], film: { ...MIST.film, cum: 0 } };                          // in the bowl the tree has to be seen from the far side
const DUSK = [{ ...light.bridgeDusk[0], exposure: light.bridgeDusk[0].exposure * 1.18, hemi: (light.bridgeDusk[0].hemi ?? 0.8) * 1.2 }, light.bridgeDusk[1]];
const HILL = 16;                                                            // every time the same town (seed)

// ---- in his hands. Where a hand is in a pose, in the figure's own metres: { o the palm's middle, up along the fingers, n out of the palm }
const V = (...a) => new THREE.Vector3(...a);
Object.assign(POSES, {
  // the telephone before him in the right hand, he looks down at it
  dial: { him: { lean: 0.02, side: 0, twist: -0.06, head: [0.30, -0.14, 0.02], armR: { u: [-0.1, -1, 0.2], f: [0, 0, 1], to: [-0.075, 0.375, 0.305], pole: [-0.8, -1, -0.3], h: [0.10, 0.88, 0.42], n: [0.05, 0.42, -0.90], k: 'hold' }, armL: { u: [0.14, -1, 0.02], f: [0.06, -1, 0.14], h: [0, -1, 0.1], n: [-1, 0, 0], k: 'soft' }, legL: { t: [0.05, -1, 0.05], s: [0.03, -1, -0.06], toe: 0.25 }, legR: { t: [-0.05, -1, 0.0], s: [-0.02, -1, -0.03], toe: 0.18 }, phone: 'armR' } },
  // a sheet of paper in both hands, low; and before his eyes
  sheetLow: { him: { lean: 0.03, side: 0, twist: 0, head: [0.14, 0, 0], ...hands(0.10, 0.27, 0.50), ...legs() } }, sheetUp: { him: { lean: -0.01, side: 0, twist: 0, head: [0.0, 0, 0], ...hands(0.475, 0.37, 1), ...legs() } },
});
function hands(y, f, up) { const one = (s) => ({ u: [s * 0.4, -1, 0.2], f: [0, 0, 1], to: [s * 0.185, y, f], pole: [s * 1, -0.8, -0.3], h: [-s * 0.35, 0.5 * up + 0.2, 1 - 0.7 * up], n: [-s, 0.1, -0.2], k: 'hold' }); return { armL: one(1), armR: one(-1) }; }
function legs() { return { legL: { t: [0.05, -1, 0.05], s: [0.03, -1, -0.06], toe: 0.25 }, legR: { t: [-0.05, -1, 0.0], s: [-0.02, -1, -0.03], toe: 0.18 } }; }
const palm = (pose, arm, low) => { const a = bones(HE, POSES[pose].him)[arm], n = a.n.clone().normalize(), up = a.h.clone().addScaledVector(n, -a.h.dot(n)).normalize(); return { o: a.wr.clone().addScaledVector(up, 0.092).addScaledVector(n, 0.020).add(V(0, -low, 0)), up, n }; };
const lowOf = (o) => { let l = 0; o.traverse(m => { if (m.geometry?.userData.low !== undefined) l = m.geometry.userData.low; }); return l; };
const face = (o, { o: p, up, n }, out = 0) => { const x = V().crossVectors(up, n).normalize(); o.matrixAutoUpdate = false; o.matrix.makeBasis(x, up, n).setPosition(p.clone().addScaledVector(n, out)); return o; };

// what stands on the telephone: seven days she wrote down for him. [the day, a line]: our own words, nobody's
const DAYS = [['9/7', '今日もカフェ。'], ['9/10', 'バイト、皿を割った。'], ['9/13', '絵、ほめられたよ。'], ['9/17', '先輩と帰った！'], ['9/21', 'ネクタイ、上達中。'], ['9/26', '東京タワー！'], ['10/2', 'デート、楽しんで。']];
const W0 = 384, H0 = 768, TOP = 150, STEP = 80;
function screen() {
  const page = canvasTex(W0, H0, (g) => { g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, W0, H0); g.fillStyle = '#c9525c'; g.fillRect(0, 0, W0, 112); g.fillStyle = '#fff'; g.font = '600 44px "Noto Sans CJK JP","Hiragino Sans",sans-serif'; g.textBaseline = 'middle'; g.fillText('日記', 30, 62);
    DAYS.forEach(([d, s], i) => { const y = TOP + i * STEP; g.fillStyle = '#e6dfd6'; g.fillRect(20, y + STEP - 10, W0 - 40, 2); g.fillStyle = '#c9525c'; g.font = '600 24px "Noto Sans CJK JP",sans-serif'; g.fillText(d, 24, y + 32); g.fillStyle = '#38343a'; g.font = '500 27px "Noto Sans CJK JP",sans-serif'; g.fillText(s, 92, y + 32); }); });
  const call = canvasTex(W0, H0, (g) => { const q = g.createLinearGradient(0, 0, 0, H0); q.addColorStop(0, '#2a3350'); q.addColorStop(1, '#4a3a52'); g.fillStyle = q; g.fillRect(0, 0, W0, H0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = '300 62px "Noto Sans CJK JP",sans-serif'; g.fillText('三葉', W0 / 2, 190); g.font = '300 28px "Noto Sans CJK JP",sans-serif'; g.fillStyle = '#c8cce0'; g.fillText('呼び出し中', W0 / 2, 262); g.fillStyle = '#e0524e'; g.beginPath(); g.arc(W0 / 2, 610, 54, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(W0 / 2 - 26, 602, 52, 16); });
  const u = { page: { value: page }, call: { value: call }, k: { value: 0 }, wipe: { value: held(new Float32Array(7)) } };
  const m = new THREE.ShaderMaterial({ clipping: true, uniforms: u, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec2 vU; uniform sampler2D page, call; uniform float k; uniform float wipe[7]; void main() {
    #include <clipping_planes_fragment>
    vec3 c = texture2D(page, vU).rgb; float y = ((1.0 - vU.y) * ${H0}.0 - ${TOP}.0) / ${STEP}.0; int n = int(floor(y));
    for (int i = 0; i < 7; i++) if (i == n && y >= 0.0 && vU.x > 1.0 - wipe[i]) c = vec3(0.92, 0.89, 0.85);
    c = mix(c, texture2D(call, vU).rgb, k); gl_FragColor = vec4(c * 0.92, 1.0); }` });
  return { m, u };
}
function* bridge(W) {
  const F = yield* footbridge(W, T.bridge, T.lakes + 2, { time: 'dusk' }), s = SPOT.bridge = stands(F), he = taki({ pose: 'dial' }), { m, u } = screen(), g = new THREE.Group(); he.scale.setScalar(K); g.add(he); g.name = 'he, and his telephone';
  const lit = mesh(new THREE.PlaneGeometry(0.060, 0.126), m, 0, 0, 0, false); face(lit, palm('dial', 'armR', lowOf(he)), 0.0068); lit.name = 'its screen'; he.add(lit); W.add(g, s.x, s.z, { ry: s.ry });
  // it rings for a while; then the diary again, and one line after the other goes, from its end to its beginning
  W.each((b) => { u.k.value = smooth((b - T.dial) / 0.25) * (1 - smooth((b - T.dead) / 0.3)); for (let i = 0; i < 7; i++) u.wipe.value[i] = smooth((b - T.dead - 0.7 - i * 0.45) / 0.5); });
}

// ---- the slope over the water. A row of green rails and an old sign keep people out; his drawing of it, from memory
function rails(n = 7) {
  const k = new Kit(4), G = 0x3f8a62; for (let i = 0; i < n; i++) k.at((i - (n - 1) / 2) * 1.26, 0, 0.05 * Math.sin(i * 2.3), { ry: 0.05 * Math.sin(i * 1.7) }, () => { for (const x of [-0.56, 0.56]) { k.add(box(0.07, 0.92, 0.07, 0.02), G, FLAT, x, 0.46, 0); k.add(box(0.09, 0.06, 0.46, 0.02), G, FLAT, x, 0.03, 0); } for (const y of [0.86, 0.60, 0.34]) k.add(box(1.14, y > 0.8 ? 0.14 : 0.06, 0.05, 0.02), y > 0.8 ? 0x55a077 : G, FLAT, 0, y, 0); });
  const o = craft(k.geo(0.2)); o.name = 'green rails'; return o;
}
const sign = () => { const g = new THREE.Group(), k = new Kit(2); for (const x of [-0.42, 0.42]) k.add(box(0.05, 1.5, 0.05, 0.01), 0x8a8d88, FLAT, x, 0.75, 0); k.add(box(1.1, 0.62, 0.03, 0.01), 0xd9d6cc, FLAT, 0, 1.22, 0); g.add(craft(k.geo(0.2)));
  const p = mesh(new THREE.PlaneGeometry(1.06, 0.58), new THREE.MeshStandardMaterial({ roughness: 0.8, map: once('keep out sign', () => canvasTex(512, 280, (c) => { c.fillStyle = '#e4e0d4'; c.fillRect(0, 0, 512, 280); c.fillStyle = '#b8352c'; c.font = '700 96px "Noto Sans CJK JP",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('立入禁止', 256, 112); c.fillStyle = '#4a4a4a'; c.font = '500 34px "Noto Sans CJK JP",sans-serif'; c.fillText('復興庁　この先 危険', 256, 214); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(120,84,52,${0.08 + 0.1 * ((i * 7) % 5) / 5})`; c.fillRect((i * 97) % 512, (i * 53) % 200, 3 + (i % 4), 40 + (i * 31) % 90); } })) }), 0, 1.22, 0.018, false); g.add(p); g.name = 'keep out'; return g; };
function* lakes(W) {
  // a shoulder of the hill above the valley. Along the way the ground is even; to its right it falls away, and there lies all of it
  const M = midline(T.lakes, T.tree, { w: 4 }), r = rng(8), q = M.bank(T.lakes + 4.5, 8.2), n = [-Math.SQRT1_2, Math.SQRT1_2], ry = Math.atan2(n[0], n[1]), s = SPOT.lakes = { x: q.x, z: q.z, y: 0, ry };
  const over = (x, z) => (x - s.x) * n[0] + (z - s.z) * n[1], H = (x, z) => { const u = over(x, z), k = Math.max(0, u - 6 - 2.4 * wave(x, z, 0.05, 4)); return -0.034 * k * k / (1 + 0.045 * k) + (u < -16 ? 0.30 * (-16 - u) * (0.7 + 0.6 * wave(x, z, 0.06, 7)) : 0) + 0.3 * (wave(x, z, 0.2, 3) - 0.5) * smooth((Math.abs(u + 8) - 7) / 4); };
  const F = yield* spot(s.x, s.z, { s: 470, r: -90, up: 270, way: Math.PI * 0.75, bear: Math.atan2(352, -701), off: (x, z) => Math.hypot(x - s.x, z - s.z), gone: true }), V = yield* vale(W, F, { h: () => -120, span: [T.lakes, T.tree], air: { clear: 300, reach: 1500, most: 0.80, deep: 60, mist: 0.12, shade: 0.35 }, wat: { deep: 0x3a6a80, clear: 0.4, ripple: 0.05, haze: [900, 2800, 0.45] } }); yield;
  sheet(W, { x0: s.x - 130, z0: s.z - 130, w: 260, d: 260, step: 2.2, h: H, tone: (x, z, c) => c.set(0x4c6a36).lerp(new THREE.Color(0x8a8a4e), 0.7 * wave(x, z, 0.12, 5)), mat: swardMat('', true), name: 'the slope' }); way(W, T.lakes - 0.6, T.tree + 0.6, { kind: 'earth' }); yield;
  { const P = [[], [], []]; for (let i = 0; i < 620; i++) { const x = s.x + (r() - 0.5) * 120, z = s.z + (r() - 0.5) * 120, u = over(x, z); if (u > 40 || wave(x, z, 0.15, 3) < 0.45 || !W.clear(x, z, { hw: 0.6, H: 2, y: H(x, z) }) || Math.hypot(x - s.x, z - s.z) < 6 || u < -1 && u > -7 && Math.abs(x + z - s.x - s.z) < 6) continue; P[i % 3].push([x, H(x, z) - 0.05, z, r() * 6, 0.7 + 0.5 * r()]); } P.forEach((l, i) => W.many(M_.makeSilverGrass({ seed: 1 + i }), l, { shadow: false })); }
  for (const [a, b, k, m] of [[-19, 9, 9, 'broad'], [-26, 4, 11, 'broad'], [22, 12, 9, 'broad'], [31, 3, 12, 'broad']]) { const x = s.x + n[1] * a + n[0] * b, z = s.z - n[0] * a + n[1] * b; W.add(inThisAir(paintedTree(m, 1 + Math.abs(a) % 3, k), V.air), x, z, { y: H(x, z) - 0.3, ry: a }); }
  const low = taki({ look: 'hike', pose: 'sheetLow' }), up = taki({ look: 'hike', pose: 'sheetUp' }), g = new THREE.Group(), drawing = mesh(new THREE.PlaneGeometry(0.40, 0.28), new THREE.MeshStandardMaterial({ map: SHEETS[LAKE], roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: SHEETS[LAKE], emissiveIntensity: 0.16 }), 0, 0, 0, false); drawing.name = 'his drawing';
  for (const o of [low, up]) { o.scale.setScalar(K); g.add(o); } const paper = new THREE.Group(); paper.scale.setScalar(K); paper.add(drawing); g.add(paper); g.name = 'he, and his drawing'; W.add(g, s.x, s.z, { y: s.y, ry });
  W.each((b) => { const k = smooth((b - T.lift) / 0.7), on = k > 0.5; low.visible = !on; up.visible = on; drawing.position.set(0, 0.90 + 0.10 + 0.375 * k + 0.06, 0.29 + 0.10 * k); drawing.rotation.set(-0.95 + 0.90 * k, PIY, 0); });
  const R = rails(9); R.scale.setScalar(K); const e = [s.x + n[0] * 5.4, s.z + n[1] * 5.4]; W.add(R, ...e, { y: H(...e) - 0.05, ry }); const S = sign(), f = [s.x + n[0] * 4.9 + n[1] * 3.4, s.z + n[1] * 4.9 - n[0] * 3.4]; S.scale.setScalar(K); W.add(S, ...f, { y: H(...f), ry: ry + Math.PI + 0.12 });
}
const PIY = Math.PI;      // (the side with the picture is toward him)

// ---- in the cave he sits down before the two flasks, and drinks
function* inside(W) { yield* cave(W, T.cave, T.room + 1, { bottles: T.drink - 1.2 }); rockPainting(W, T.drink + 3.6, T.drink + 1.4); }

// a length of the cord on the way itself, beside the line, from beat a to beat b: it goes round the corners with it
function cord(W, a, b) {
  const L = [{ beat: a, ...posAt(a) }, ...P.filter(p => p.beat > a && p.beat < b), { beat: b, ...posAt(b) }], S = 1.15, pts = [];
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(l / 1.6)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const k = j / n, w = 0.10 * Math.sin((p.beat + (q.beat - p.beat) * k) * 5.3); pts.push([p.x + (q.x - p.x) * k + S + w, 0.1, p.z + (q.z - p.z) * k - S + w]); } }
  return W.add(ribbon(pts, { width: 0.1, sway: 0, name: 'red cord' }), 0, 0);
}
// the way in under the rock, open from three beats before he gets there. The same one both times
const mouth = (W, at) => door(W, { at, kind: 'stone', open: at - 3 });
// The walls of the bowl as the film has them: bare brown rock to the edge, no wood on them (crater.js grows meadows and trees up there)
function bare(W, n0, tint = 0x8a745f, beds = true) {
  const rock = new THREE.Color(tint), dark = new THREE.Color(tint).multiplyScalar(0.62), c = new THREE.Color(), m = new THREE.Matrix4();
  for (const o of W.root.children.slice(n0)) {
    if (o.isInstancedMesh && o.count) { let y = 0; if (!beds && /flower|daisy|bloom/i.test(o.name + o.parent?.name)) { o.visible = false; continue; } for (let i = 0; i < o.count; i += Math.max(1, o.count >> 5)) { o.getMatrixAt(i, m); y = Math.max(y, m.elements[13]); } if (y > 4) o.visible = false; continue; }
    if (o.name !== 'crater floor') continue; const P = o.geometry.attributes.position, C = o.geometry.attributes.color;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 2) continue; const x = P.getX(i), z = P.getZ(i), k = smooth((y - 3 - 3 * wave(x, z, 0.08, 2)) / 6), g = wave(x, z, 0.16, 5) * 0.6 + wave(x, z, 0.42, 7) * 0.4; c.fromBufferAttribute(C, i).lerp(g > 0.5 ? rock : dark, k * (0.75 + 0.25 * g)); C.setXYZ(i, c.r, c.g, c.b); P.setY(i, 2 + (y - 2) * 1.55); }
    P.needsUpdate = C.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere();
  }
}
export const PLACES = [
  // he rings her up, and nobody is there. They never change places again
  place('bridge', T.bridge, [[T.bridge, ...DUSK]], bridge, { early: 1 }),
  // he comes all the same, and the slope is there, and nothing on it
  place('gone', T.lakes, [[T.lakes, CLEARER, MISTF]], lakes),
  place('bowl', T.tree, [[T.tree, NEARER, MISTF]], function* (W) { const n = W.root.children.length; yield* crater(W, T.tree, T.cave, { time: 'rain', mouth: T.mouth, brook: 6.6, pond: 48, lush: 0.6 }); bare(W, n, 0x6f8078, false); cord(W, T.tree + 6, T.mouth - 1.2); mouth(W, T.mouth); stand(W, taki({ look: 'hike', pose: 'straps' }), { b: 48, x: 0.4, foot: 1.22 }); }),
  place('cave', T.cave, [[T.cave, ...light.cave]], inside),
  // (T.vision to T.room: the painted passage comes in here, shared/vision)
  place('waking', T.room, [[T.room, ...light.waking], [T.room + 3, ...light.room]], function* (W) { yield* home(W, T.room, T.town + 1, { bed: [T.room + 1.8, -6.2], rooms: [T.room + 3.6], seed: 1, until: T.town - 0.8 }); door(W, { at: T.town - 0.8, kind: 'paper', open: T.town - 2.6 }); }, { early: 1 }),
  place('eve', T.town, [[T.town, ...light.gold]], (W) => town(W, T.town, T.rim + 2, { time: 'festival', seed: HILL }), { early: 1 }),
  place('last', T.rim, [[T.rim, ...light.gold]], function* (W) { yield* rim(W, T.rim, T.end + 6, { rain: false }); const h = posAt(T.stop); apart(W, { o: { x: h.x + 54.2, z: h.z + 53.3 }, red: { x: h.x + 45.3, z: h.z + 69.7 } }); }),
];
