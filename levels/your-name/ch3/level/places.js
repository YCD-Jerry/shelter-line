// Where chapter 3 goes, in the beats of the cut song (STORY.md). All of it stands in shared/places/; here is only
// the order, the hour, and what only this chapter has.
import * as THREE from 'three';
import { glow, tween, ease } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { rim } from 'places/rim.js';
import { forest } from 'places/forest.js';
import { moon } from 'places/comet.js';
import { fall } from 'places/fall.js';
import { way } from 'places/way.js';
import { midline, rng } from 'places/land.js';
import { ribbon } from 'places/cord.js';
import { motes } from 'places/air.js';
import { OTHERS } from 'engine/two.js';
import { feast } from './feast.js';
import { pale, PALE } from './pale.js';
import { steps } from './steps.js';
import { lakeside } from './lakeside.js';
import { climb } from './climb.js';
import { bridge } from './bridge.js';
import { square } from './square.js';
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { strike } from './strike.js';
import { runs } from './runner.js';
import { night } from './sky.js';
import { apart } from './apart.js';
import { MEET, DARK, SPLIT, FALL, FROM, STRIKE, BLANK, OVER } from './level.js';

const DOWN = 80, IN = 118, STREET = 158.5, OUT = 186, UPHILL = 229, BRIDGE = 264, TOWN = 291, SQUARE = 332, CUT = 152, HALL = 364;                       // into the wood, into the festival, the lane, out of it again, the town in the dark

// after the sun is down the sky is swept clean: only the thin comet and the young moon stand in it
const clear = ([l, k]) => [{ ...l, film: { ...l.film, cum: 0, high: 0.1 } }, k], LATE = clear(light.afterglow), CLEAR = clear(light.festival), NIGHT = light.festival;
// one night, and every place has its own blue: the sky is kept free for the comet, only a few clouds low down
const hour = ([l, k], film, o = {}) => [{ ...l, ...o, film: { ...l.film, high: 0.14, cum: 0.3, ...film } }, k];
const BLUE = hour(NIGHT, { zen: 0x121d46, mid: 0x23437e, hor: 0x5578a4 }, { air: 0x2c4470, top: 0x141e44, sky: 0x8c9ce0 }),                                       // the way down: deep blue
  FEAST = hour(NIGHT, { zen: 0x1c1838, mid: 0x4a3050, hor: 0xb0704c, lit: 0xc08a68, sh: 0x4a3454, high: 0.3, cum: 0 }, { air: 0x5a4048, top: 0x201a38, sky: 0xc09cb0, ground: 0x7a5648 }),      // the festival: warm
  OUTAGE = hour(NIGHT, { zen: 0x0c161e, mid: 0x142a34, hor: 0x24444e, lit: 0x48666c, sh: 0x1c323a, cum: 0.5 }, { air: 0x182c36, top: 0x0c161e, hemi: 0.42 }),              // no light anywhere: black and green
  STILL = hour(light.hush, { zen: 0x0a1c26, mid: 0x173c44, hor: 0x4a7c80, lit: 0x7ba0a0, sh: 0x24444a, cum: 0, high: 0.34 }, { air: 0x1e4248, top: 0x0a1c26, sky: 0x84b4bc, sat: 0.92 }),    // the lake: cold, green
  LILAC = hour(NIGHT, { zen: 0x19143a, mid: 0x3c2a62, hor: 0x8e5a80, lit: 0x9c7c9e, sh: 0x40305c, cum: 0.5 }, { air: 0x46345c, top: 0x1c1638, sky: 0xa48cd0, ground: 0x54405c }),       // up with the others: violet and red
  CLEARER = hour(NIGHT, { zen: 0x0c1a40, mid: 0x1a4a7c, hor: 0x5aa2b4, cum: 0.1, high: 0.1 }, { air: 0x2a5a78, top: 0x0e1c40 }),                                            // the bridge: clear
  TWOFOLD = hour(NIGHT, { zen: 0x140e2c, mid: 0x2a1c46, hor: 0x943c48, lit: 0xa05c68, sh: 0x342448, cum: 0, high: 0.5 }, { air: 0x4a2a48, top: 0x180f2c, sky: 0x5c90ff, ground: 0x3c2848, hemi: 0.62, sun: { ...light.festival[0].sun, colour: 0xff6e60, k: 3.1, y: 15 } }),      // the empty town: the comet's own two lights, blue from above, red from the side
  LAST = hour(NIGHT, { zen: 0x161842, mid: 0x3c3474, hor: 0xa0647c, lit: 0xb07a90, sh: 0x443a70 }, { air: 0x54406c, top: 0x1c1a44, sky: 0xa08cd8 }),
  BLAZE = hour(NIGHT, { zen: 0x141f54, mid: 0x3460a8, hor: 0x9cc0ec, lit: 0xdcecff, sh: 0x4a68a8 }, { air: 0x5c80b8, top: 0x202e68, sky: 0xa8c6ff, hemi: 0.6, sun: { ...light.festival[0].sun, colour: 0xd8ecff, k: 3.6, x: 9, z: 30, y: 9 } });      // and the light of the fall over all of it

// where it stands in every place: over the way, a little to the right, so that the lake has it too
const COMET = { from: 65, split: SPLIT, hit: STRIKE - 1, gone: BLANK + 1, keys: [[65, 0.62, 0.24, 0.22], [78, 0.62, 0.22, 0.24], [90, 0.98, 0.15, 0.55], [118, 0.96, 0.14, 0.7], [158, 0.8, 0.15, 0.95], [176, 0.84, 0.17, 1.15], [190, 0.96, 0.17, 1.2], [228, 0.96, 0.17, 1.3], [240, 0.72, 0.18, 1.35], [264, 0.86, 0.18, 1.4], [291, 0.86, 0.18, 1.5], [332, 0.8, 0.19, 1.6], [380, 0.86, 0.22, 1.9]] };

// one sees further than a place is long: its road goes on before and behind it
const further = (W, a, b, a1, b1, o) => { if (a !== null) way(W, a, a1, o); if (b !== null) way(W, b1, b, o); };

// where the camera is low, even a small thing at the edge can stand before the way: of those with this name the few that do go down
function clearView(W, name, b0, b1, hw = 1.5, H = 1.7) {
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), a = posAt(b0), z = posAt(b1), from = a.x + a.z, to = z.x + z.z;
  const all = [], kinds = new Set(); W.root.traverse(o => { if (o.isInstancedMesh) { all.push(o); if (o.userData.hard?.name === name || o.name === name) kinds.add(o.geometry); } });
  all.forEach(o => { if (!kinds.has(o.geometry)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); p.add(o.position); if (p.x + p.z < from || p.x + p.z > to || W.clear(p.x, p.z, { hw: s.x * hw, H: s.x * H, y: p.y })) continue; p.y -= 60; o.setMatrixAt(i, M.compose(p.sub(o.position), q, s)); } });
}

// he gives the cord back: it goes over from his line to hers, once, in the four beats in which nobody sings
function givesBack(W, b) {
  const L = OTHERS[1].pts, hers = (x) => { const i = Math.max(0, L.findIndex(q => q.beat > x) - 1), p = L[i], q = L[i + 1], k = (x - p.beat) / (q.beat - p.beat); return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k }; };
  const o = posAt(b + 0.6), h = hers(b + 3.4), q = [0, 0.2, 0.4, 0.6, 0.8, 1].map(k => [o.x + (h.x - o.x) * k, 0.9 + 1.7 * Math.sin(Math.PI * k), o.z + (h.z - o.z) * k]), c = ribbon(q, { width: 0.17, sway: 0.25, name: 'the cord goes back' });
  c.userData.hangs = 'in the air, from one to the other'; W.add(c, 0, 0); c.frustumCulled = false; const n = c.geometry.index.count, all = 36;
  W.each((x) => { const a = Math.max(0, Math.min(1, (x - b) / 3.4)), z = Math.max(0, Math.min(1, (x - b - 3.0) / 1.8)), s = Math.floor(n * z / all) * all, e = Math.floor(n * a / all) * all; c.visible = e > s; c.geometry.setDrawRange(s, e - s); });
}
// where she fell: dust, stillness, and then a small warm light by her hand. It is the only one in the wood
function inHerHand(W) {
  const p = posAt(FALL + 1.2), A = p.dir === 'A', x = p.x + (A ? 1.5 : 1.7), z = p.z + (A ? 1.7 : 1.5), g = glow(0xffb870, 1, 0), hot = glow(0xfff0d8, 1, 0), l = W.lamp(x, z, { colour: 0xffb870, reach: 6, k: 0.2, on: false }), dust = motes(W, { colour: 0xcbbfae, seed: 4, size: 0.1, n: 90, drift: [0.1, 0.05, 0.1] }), up = motes(W, { colour: 0xffd9a0, seed: 8, size: 0.09, n: 90, drift: [0.1, 0.5, 0.05] });
  for (const o of [g, hot]) { o.material.opacity = 0; o.name = 'the light in her hand'; o.userData.hangs = 'in her hand'; W.add(o, x, z, { y: 0.8 }); } const q = posAt(FALL);
  W.at(FALL, () => dust.burst(q.x, 0.3, q.z, 30)); W.at(FALL + 1.8, () => { l.light(1.6); tween(1.2, t => { const e = ease.out(t); g.material.opacity = 0.8 * e; hot.material.opacity = e; g.scale.setScalar(1.5 + 3 * e); hot.scale.setScalar(0.4 + 0.9 * e); }); up.burst(x, 0.7, z, 16); });
}

// the picture of this chapter: he on the left and she on the right, each a hand out to the other, and the last of the sun between
// them. When it is dark, the same place: her hand is still out, and there is nobody
function theTwo(W, R) {
  const ground = R?.H || (() => 0);
  theyStand(W, taki({ look: 'dusk', pose: 'reach' }), { b: 32, x: 0.22, head: 0.2, foot: 0.68, face: 'right', ground }); theyStand(W, mitsuha({ look: 'night', pose: 'reach' }), { b: 32, x: 0.84, head: 0.24, foot: 0.74, face: 'left', ground });
  theyStand(W, mitsuha({ look: 'night', pose: 'reach' }), { b: 78, x: 0.74, head: 0.26, foot: 0.7, face: 'left', ground });
}

// they are as solid as anybody
const theyStand = (W, who, o) => W.solids.add(stand(W, who, o), W.cur, { fix: true });

// they left in a hurry: paper lanterns lie along the lane, on their sides, out
function fallen(W, b0, b1) {
  const L = midline(b0, b1, { w: 5 }), r = rng(19), g = new THREE.SphereGeometry(0.44, 14, 10).scale(1, 0.8, 1), c = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), at = [];
  for (let i = 0; i < 260 && at.length < 90; i++) { const q = L.bank(b0 - 2 + r() * (b1 - b0 + 4), (r() < 0.5 ? -1 : 1) * (3.5 + 4.5 * r())); if (W.gap(q.x, q.z) > 2.3) at.push(q); }
  const o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), at.length); at.forEach((q, i) => { const s = 0.7 + 0.6 * r(); o.setMatrixAt(i, M.compose(new THREE.Vector3(q.x, 0.34 * s, q.z), Q.setFromEuler(E.set(1.2 + 0.5 * r(), r() * 6, 0.3 * r())), new THREE.Vector3(s, s, s))); o.setColorAt(i, c.set([0xc84a3c, 0xe8d8c0, 0xd88a48][i % 3])); }); o.name = 'lanterns on the ground'; o.castShadow = true; o.computeBoundingSphere(); W.add(o); W.solids.add(o, W.cur, { fix: true });
}

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...light.gold], [23, ...light.gold], [30, ...light.twilight], [64, ...light.twilight], [69, ...LATE], [DARK + 5, ...CLEAR]],
    *build(W) { const R = yield* rim(W, -4, DOWN + 2, { tree: MEET + 5 }); theTwo(W, R); { const red = OTHERS[0].pts[0]; apart(W, { o: posAt(14.5), red, open: [1.5, 8.5], gone: red.beat + 0.5 }); } clearView(W, 'stones at the edge', 2, DOWN); givesBack(W, 61.4); further(W, null, DOWN + 6, 0, DOWN + 3, { kind: 'rock', tint: 0xe2d6c4 });
      night(W, COMET); moon(W, { come: 66, gone: 80, head: [0.98, 0.17] }); } },
  { id: 'steps', from: DOWN, keys: [[DOWN, ...CLEAR], [DOWN + 9, ...BLUE]],
    *build(W) { const S = yield* steps(W, DOWN, IN); clearView(W, 'stone lantern', DOWN, IN, 0.7, 3); theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 98, x: 0.84, head: 0.2, foot: 0.98, ground: S.H }); } },
  { id: 'feast', from: IN, keys: [[IN, ...FEAST], [CUT - 0.3, ...FEAST], [CUT + 0.8, ...OUTAGE]],
    *build(W) { yield* feast(W, IN, STREET + 1, { cut: CUT }); further(W, IN - 2.5, STREET + 6, IN - 1, STREET + 2, { kind: 'stone', glow: 0.14 }); } },
  { id: 'lane', from: STREET, keys: [[STREET, ...OUTAGE]],
    *build(W) { yield* town(W, STREET, OUT + 2, { time: 'festival', out: 'already' }); clearView(W, 'people', STREET, OUT, 0.6, 3.6); further(W, STREET - 2.5, OUT + 6, STREET, OUT + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'lakeside', from: OUT, keys: [[OUT, ...STILL]],
    *build(W) { const S = yield* lakeside(W, OUT, UPHILL); inHerHand(W); theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 200, x: 0.78, head: 0.18, foot: 0.8, ground: S.H }); } },
  { id: 'climb', from: UPHILL, keys: [[UPHILL, ...LILAC]], *build(W) { const S = yield* climb(W, UPHILL, BRIDGE); runs(W, S.L, 231, 248, { r: -6, back: -1, gain: 6, H: S.H }); } },
  { id: 'bridge', from: BRIDGE, keys: [[BRIDGE, ...CLEARER]], *build(W) { yield* bridge(W, BRIDGE, TOWN); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...TWOFOLD]],
    *build(W) { yield* town(W, TOWN, SQUARE + 2, { time: 'festival', out: 'already', people: false, lake: 316 }); fallen(W, TOWN, SQUARE); runs(W, midline(TOWN, SQUARE, { w: 5 }), 298, 318, { r: 6, back: -0.5, gain: 7 }); further(W, TOWN - 2.5, SQUARE + 6, TOWN, SQUARE + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'square', from: SQUARE, keys: [[SQUARE, ...BLUE], [356, ...BLUE], [374, ...LAST], [STRIKE - 0.3, ...LAST], [STRIKE + 0.3, ...BLAZE]],
    *build(W) { const S = yield* square(W, SQUARE, BLANK, { open: HALL - 2, stop: FROM }); theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 373, x: 0.84, head: 0.2, foot: 0.97, face: 'away' });
      fall(W, { from: FROM, pierce: 383.3, lake: 385.3, hit: STRIKE - 0.6, to: STRIKE });
      { const p = posAt(STRIKE + 1), a = 1.27; strike(W, { at: STRIKE - 0.2, till: BLANK + 1.5, x: p.x + 200 * Math.cos(a), z: p.z + 200 * Math.sin(a), y: -24, R: 120 }); } } },
  { id: 'pale', from: BLANK, keys: [[BLANK, ...PALE]],
    *build(W) { const her = stand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 407, x: 0.5, head: 0.27, foot: 0.77, face: 'right' }), him = stand(W, taki({ look: 'dusk', pose: 'back' }), { b: 407, x: 0.31, head: 0.24, foot: 0.77, face: 'left' });
      yield* pale(W, BLANK - 1, 424, { cord: { her, him, from: OVER + 0.6, there: 400, joined: 402, till: 404.6 } }); } },
];
