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
import { night } from './sky.js';
import { apart } from './apart.js';
import { MEET, DARK, SPLIT, FALL, FROM, BLANK, OVER } from './level.js';

const DOWN = 80, IN = 118, STREET = 158.5, OUT = 186, UPHILL = 229, BRIDGE = 264, TOWN = 291, SQUARE = 332, CUT = 152, HALL = 364;                       // into the wood, into the festival, the lane, out of it again, the town in the dark

// after the sun is down the sky is swept clean: only the thin comet and the young moon stand in it
const clear = ([l, k]) => [{ ...l, film: { ...l.film, cum: 0, high: 0.1 } }, k], LATE = clear(light.afterglow), CLEAR = clear(light.festival), NIGHT = light.festival;
// one night, and every place has its own blue: the sky is kept free for the comet, only a few clouds low down
const hour = ([l, k], film, o = {}) => [{ ...l, ...o, film: { ...l.film, high: 0.14, cum: 0.3, ...film } }, k];
const BLUE = hour(NIGHT, { zen: 0x121d46, mid: 0x23437e, hor: 0x5578a4 }, { air: 0x2c4470, top: 0x141e44, sky: 0x8c9ce0 }), STILL = hour(light.hush, {}), LILAC = hour(NIGHT, { zen: 0x1a1a44, mid: 0x3a3a76, hor: 0x7c6a98, lit: 0x8a7cae, sh: 0x3a3866 }, { air: 0x3c3a68, top: 0x1a1a40, sky: 0x9a92dc }),
  CLEARER = hour(NIGHT, { zen: 0x0c1a40, mid: 0x1a4a7c, hor: 0x5aa2b4, cum: 0.22 }, { air: 0x2a5a78, top: 0x0e1c40 }), LANE = hour(NIGHT, { cum: 0.4 }), LAST = hour(NIGHT, { zen: 0x161842, mid: 0x3c3474, hor: 0xa0647c, lit: 0xb07a90, sh: 0x443a70 }, { air: 0x54406c, top: 0x1c1a44, sky: 0xa08cd8 });

// where it stands in every place: over the way, a little to the right, so that the lake has it too
const COMET = { from: 65, split: SPLIT, hit: FROM + 2.5, gone: FROM + 5, keys: [[65, 0.62, 0.24, 0.22], [78, 0.62, 0.22, 0.24], [90, 0.98, 0.15, 0.55], [118, 0.96, 0.14, 0.7], [158, 0.8, 0.15, 0.95], [176, 0.84, 0.17, 1.15], [190, 0.96, 0.17, 1.2], [228, 0.96, 0.17, 1.3], [240, 0.72, 0.18, 1.35], [264, 0.86, 0.18, 1.4], [291, 0.86, 0.18, 1.5], [332, 0.8, 0.19, 1.6], [380, 0.86, 0.22, 1.9]] };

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

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...light.gold], [23, ...light.gold], [30, ...light.twilight], [64, ...light.twilight], [69, ...LATE], [DARK + 5, ...CLEAR]],
    *build(W) { const R = yield* rim(W, -4, DOWN + 2, { tree: MEET + 5 }); theTwo(W, R); { const red = OTHERS[0].pts[0]; apart(W, { o: posAt(14.5), red, open: [1.5, 8.5], gone: red.beat + 0.5 }); } clearView(W, 'stones at the edge', 2, DOWN); givesBack(W, 61.4); further(W, null, DOWN + 6, 0, DOWN + 3, { kind: 'rock', tint: 0xe2d6c4 });
      night(W, COMET); moon(W, { come: 66, gone: 80, head: [0.98, 0.17] }); } },
  { id: 'steps', from: DOWN, keys: [[DOWN, ...CLEAR], [DOWN + 9, ...BLUE]],
    *build(W) { const S = yield* steps(W, DOWN, IN); clearView(W, 'stone lantern', DOWN, IN, 0.7, 3); theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 98, x: 0.84, head: 0.2, foot: 0.98, ground: S.H }); } },
  { id: 'feast', from: IN, keys: [[IN, ...light.festival]],
    *build(W) { yield* feast(W, IN, STREET + 1, { cut: CUT }); further(W, IN - 2.5, STREET + 6, IN - 1, STREET + 2, { kind: 'stone', glow: 0.14 }); } },
  { id: 'lane', from: STREET, keys: [[STREET, ...LANE]],
    *build(W) { yield* town(W, STREET, OUT + 2, { time: 'festival', out: 'already' }); clearView(W, 'people', STREET, OUT, 0.6, 3.6); further(W, STREET - 2.5, OUT + 6, STREET, OUT + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'lakeside', from: OUT, keys: [[OUT, ...STILL]],
    *build(W) { const S = yield* lakeside(W, OUT, UPHILL); inHerHand(W); theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 200, x: 0.78, head: 0.18, foot: 0.8, ground: S.H }); } },
  { id: 'climb', from: UPHILL, keys: [[UPHILL, ...LILAC]], *build(W) { yield* climb(W, UPHILL, BRIDGE); } },
  { id: 'bridge', from: BRIDGE, keys: [[BRIDGE, ...CLEARER]], *build(W) { yield* bridge(W, BRIDGE, TOWN); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...LANE]],
    *build(W) { yield* town(W, TOWN, SQUARE + 2, { time: 'festival', out: 'already', people: false, lake: 316 }); further(W, TOWN - 2.5, SQUARE + 6, TOWN, SQUARE + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'square', from: SQUARE, keys: [[SQUARE, ...BLUE], [356, ...BLUE], [374, ...LAST]],
    *build(W) { const S = yield* square(W, SQUARE, BLANK, { open: HALL - 2, stop: FROM }); theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 373, x: 0.84, head: 0.2, foot: 0.97, face: 'away' });
      fall(W, { from: FROM, pierce: 384.6, lake: 387.8, hit: OVER, to: OVER + 0.7 }); } },
  { id: 'pale', from: BLANK, keys: [[BLANK, ...PALE]],
    *build(W) { yield* pale(W, BLANK - 1, 424, { cord: { from: OVER + 0.4, takes: 5, till: 399 } });
      theyStand(W, mitsuha({ look: 'night', pose: 'back' }), { b: 399, x: 0.3, head: 0.3, foot: 0.76, face: 'right' }); theyStand(W, taki({ look: 'dusk', pose: 'back' }), { b: 408, x: 0.17, head: 0.2, foot: 0.92, face: 'left' }); } },
];
