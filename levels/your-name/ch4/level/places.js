import * as THREE from 'three';
import { light } from 'places/lights.js';
import { held, ease } from 'models/core.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { footbridge } from './bridge.js';
import { twin } from './twin.js';
import { trains } from './cars.js';
import { echoes } from './echo.js';
import { comet } from 'places/comet.js';
import { motes } from 'places/air.js';
import { knot } from 'places/touches.js';
import { OTHERS } from 'engine/two.js';
import { posAt, STOP } from 'engine/path.js';
// the footbridge: rain that is still falling, a low grey sky, and nothing on the ground as bright as the way
const [R, RF] = light.rain, wetDay = [{ ...R, sun: { ...R.sun, k: 2.6, line: 3.6 }, sky: 0xa6b8d2, ground: 0x59627a, hemi: 0.72, air: 0xb4c4d6, top: 0x7f96b4, exposure: 1.0, sat: 1.0, con: 1.22, fog: [60, 380], film: { ...R.film, zen: 0x6d88ac, mid: 0x93aac6, hor: 0xc2d0de, lit: 0xdde6ee, litK: 1.05, sh: 0x8699b4, sunE: 0.2, cum: 0.9, high: 1, flare: 0 } }, { ...RF, cloud: 0 }];

// the comet's light has not gone yet: there is nothing in the picture but the line. It clears from close by outward
const [N, NF] = light.winter, veil = (fog, k) => ({ ...N, air: 0xffffff, top: 0xffffff, sky: 0xffffff, hemi: 1.1, exposure: 1.16, sat: 0.9, fog, film: { ...N.film, zen: 0xffffff, mid: 0xffffff, hor: 0xffffff, lit: 0xffffff, sh: k, sunE: 0, cum: 0, high: 0, flare: 0 } });
const white = [veil([2, 13], 0xffffff), { ...NF, cloud: 0 }], thin = [veil([14, 90], 0xf4f7fb), { ...NF, cloud: 0 }];

function whiteout(W) {
  W.scene.traverse(o => { const m = o.material; if (m && m.customProgramCacheKey && /^line/.test(m.customProgramCacheKey())) m.fog = false; });         // whatever the air does, the line stays the line
  const far = new THREE.Mesh(new THREE.CylinderGeometry(33, 33, 260, 40, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); held(far.material); far.name = 'what is left of the light'; far.frustumCulled = false; far.renderOrder = 9;
  W.add(far, 0, 0); W.each(b => { far.visible = b < 10.5; if (!far.visible) return; const p = posAt(Math.max(b, -4)); far.position.set(p.x, 60, p.z); far.material.opacity = 1 - ease.inOut(Math.min(1, Math.max(0, (b - 2) / 8))); });
}

export const PLACES = [
  { id: 'winter', from: -4, keys: [[-4, ...white], [0, ...white], [5, ...thin], [11, ...light.winter]], *build(W) { yield* tokyo(W, -4, 28, { time: 'winter', w: 2 }); whiteout(W); } },
  { id: 'bridge', from: 28, early: true, keys: [[28, ...wetDay]], build: (W) => footbridge(W, 28, 48) },
  { id: 'twin', from: 48, early: true, keys: [[48, ...light.spring], [53, ...light.spring], [56, ...light.morning], [59, ...light.morning], [62, ...light.gold], [65, ...light.gold], [68, ...light.winter]], build: (W) => twin(W, 48, 72) },
  // the winter street again, without her. He sings it twice: the second time the evening turns into that other evening on the
  // rim, for as long as it lasts, and more of what is lost stands up at the side of the way
  { id: 'snow', from: 72, early: true, keys: [[72, ...light.evening], [88, ...light.evening], [92, ...light.twilight], [99, ...light.twilight], [104, ...light.evening]], *build(W) {
    yield* tokyo(W, 72, 112, { time: 'winter', w: 2 }); motes(W, { colour: 0xffffff, seed: 9, size: 0.15, op: 0.95, drift: [1.6, -1.9, 0.6], n: 620, store: 1, add: false });
    echoes(W, 72, 112, [[74, 'house', 3.2, -12, 1.5], [78, 'home', 3.2, 12, 1.5], [83, 'house', 3, 12, 1.4], [87.5, 'gate', 3.5, 0, 1.6], [90, 'home', 3.4, -12, 1.5], [92, 'house', 3.6, 12, 1.5], [94.5, 'house', 3.4, -12, 1.5], [97.5, 'gate', 3.5, 0, 1.7], [99.5, 'home', 3.4, 12, 1.4], [107, 'gate', 3.5, 0, 1.0]]); comet(W, { come: 101, gone: 106 });
  } },
  // eight years of the same windows: what stands up is fainter each time, and at last nothing does
  { id: 'night', from: 112, early: true, keys: [[112, ...light.cityNight]], *build(W) {
    yield* tokyo(W, 112, 148, { time: 'night', w: 2 }); echoes(W, 112, 148, [[115, 'house', 3.4, 12, 1.1], [121, 'home', 3.4, -12, 0.8], [128, 'gate', 3.6, 0, 0.5], [135, 'home', 3.4, 12, 0.28]], { colour: 0xffd8a8 });
  } },
  { id: 'trains', from: 148, early: true, keys: [[148, ...light.evening]], build: (W) => trains(W, 148, 176) },
  // the same street a third time, in the spring: now it stays
  { id: 'spring', from: 176, early: true, keys: [[176, ...light.spring]], *build(W) {
    yield* tokyo(W, 176, 200, { time: 'spring', w: 2 }); echoes(W, 176, 200, [[177.5, 'gate', 4, 0, 0.9], [181.5, 'gate', 4, 0, 0.9], [185.5, 'gate', 4, 0, 1], [189.5, 'gate', 4, 0, 1], [193, 'gate', 4, 0, 1.1]], { keep: true, colour: 0xff9a50 });
  } },
  { id: 'stairs', from: 200, early: true, keys: [[200, ...light.spring], [220, ...light.home]], *build(W) {
    yield* stairs(W, 200, STOP, { time: 'spring', w: 2 });
    const o = OTHERS[OTHERS.length - 1].pts, [p, q] = o.slice(-2), d = Math.hypot(q.x - p.x, q.z - p.z), blue = { x: q.x - (q.x - p.x) / d * 0.4, z: q.z - (q.z - p.z) / d * 0.4 };
    knot(W, posAt(STOP), blue, STOP + 3);
  } },
];
