import * as THREE from 'three';
import { light } from 'places/lights.js';
import { held, ease } from 'models/core.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { footbridge } from './bridge.js';
import { twin } from './twin.js';
import { trains } from './cars.js';
import { school } from './school.js';
import { comet } from 'places/comet.js';
import { motes } from 'places/air.js';
import { knot, someone } from 'places/touches.js';
import { way } from 'places/way.js';
import { midline } from 'places/land.js';
import { OTHERS } from 'engine/two.js';
import { posAt, STOP } from 'engine/path.js';
// the footbridge: a winter morning without a sun, thin snow, and nothing on the ground as bright as the way
const [N, NF] = light.winter, grey = [{ ...N, sun: { ...N.sun, k: 2.8, line: 3.8 }, sky: 0xaebdd6, ground: 0x666e80, hemi: 0.72, air: 0xc6d2e0, top: 0x8fa4c0, exposure: 1.02, con: 1.22, fog: [60, 380], film: { ...N.film, zen: 0x7f98b8, mid: 0xa4b6ce, hor: 0xd2dce6, sunE: 0.1, cum: 0.7, high: 1, flare: 0 } }, { ...NF, cloud: 0 }];

// the comet's light has not gone yet: there is nothing in the picture but the line. It clears from close by outward
const veil = (fog, k) => ({ ...N, air: 0xffffff, top: 0xffffff, sky: 0xffffff, hemi: 1.1, exposure: 1.16, sat: 0.9, fog, film: { ...N.film, zen: 0xffffff, mid: 0xffffff, hor: 0xffffff, lit: 0xffffff, sh: k, sunE: 0, cum: 0, high: 0, flare: 0 } });
const white = [veil([2, 13], 0xffffff), { ...NF, cloud: 0 }], thin = [veil([14, 90], 0xf4f7fb), { ...NF, cloud: 0 }];

function whiteout(W) {
  W.scene.traverse(o => { const m = o.material; if (m && m.customProgramCacheKey && /^line/.test(m.customProgramCacheKey())) m.fog = false; });         // whatever the air does, the line stays the line
  const far = new THREE.Mesh(new THREE.CylinderGeometry(33, 33, 260, 40, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); held(far.material); far.name = 'what is left of the light'; far.frustumCulled = false; far.renderOrder = 9;
  W.add(far, 0, 0); W.each(b => { far.visible = b < 10.5; if (!far.visible) return; const p = posAt(Math.max(b, -4)); far.position.set(p.x, 60, p.z); far.material.opacity = 1 - ease.inOut(Math.min(1, Math.max(0, (b - 2) / 8))); });
}

// two places meet in the middle of a street: the way goes on past the seam on both sides of it, so that it never ends in the picture
const on = (W, b0, b1) => { if (b0 > -4) way(W, b0 - 2.5, b0, { kind: 'city', y: 0.03 }); if (b1 < STOP) way(W, b1, b1 + 6, { kind: 'city', y: 0.03 }); };
const [M, MF] = light.morning, ride = [{ ...M, exposure: 1.0, con: 1.36 }, MF];              // the morning of the two trains
const city = function* (W, b0, b1, time) { yield* tokyo(W, b0, b1, { time, w: 2 }); on(W, b0, b1); };

export const PLACES = [
  { id: 'winter', from: -4, keys: [[-4, ...white], [0, ...white], [5, ...thin], [11, ...light.winter]], *build(W) { yield* city(W, -4, 28, 'winter'); whiteout(W); } },
  { id: 'bridge', from: 28, early: true, keys: [[28, ...grey]], build: (W) => footbridge(W, 28, 48) },
  { id: 'twin', from: 48, early: true, keys: [[48, ...light.spring], [53, ...light.spring], [56, ...light.morning], [59, ...light.morning], [62, ...light.gold], [65, ...light.gold], [68, ...light.winter]], build: (W) => twin(W, 48, 72) },
  // he keeps going back to the old papers about that town (school.js): evening, then night, and what they say in lamps
  { id: 'papers', from: 72, early: true, keys: [[72, ...light.evening], [77, ...light.evening], [83, ...light.afterglow], [90, ...light.cityNight]], *build(W) {
    yield* city(W, 72, 112, 'winter'); motes(W, { colour: 0xffffff, seed: 9, size: 0.15, op: 0.95, drift: [1.6, -1.9, 0.6], n: 620, store: 1, add: false }); comet(W, { come: 81, split: 84.5, hit: 88, gone: 88.4, head: [0.72, 0.2], drift: 0.1 }); yield* school(W, 72, 112, { leave: 78, hit: 88, full: 109 });
  } },
  // and he still does not know whom he is looking for. Three times there is a red cord in the crowd, and three times it is somebody else
  { id: 'night', from: 112, early: true, keys: [[112, ...light.cityNight]], *build(W) {
    yield* city(W, 112, 148, 'night'); const L = midline(112, 148, { w: 2 }); for (const [b, r] of [[119, 9.7], [128, -9.7], [137, 9.7]]) { const q = L.bank(b, r); someone(W, q.x, q.z, q.ry, b - 1.5); W.lamp(q.x, q.z, { colour: 0xffd0a0, reach: 5, k: 1.1, on: true }); }
  } },
  { id: 'trains', from: 148, early: true, keys: [[148, ...ride], [170, ...ride], [175, ...light.spring]], build: (W) => trains(W, 148, 176, { see: 164, open: 172.6, part: 169 }) },
  { id: 'spring', from: 176, early: true, keys: [[176, ...light.spring]], build: (W) => city(W, 176, 200, 'spring') },
  { id: 'stairs', from: 200, early: true, keys: [[200, ...light.spring], [220, ...light.home]], *build(W) {
    yield* stairs(W, 200, STOP, { time: 'spring', w: 2 }); on(W, 200, STOP);
    const o = OTHERS[OTHERS.length - 1].pts, [p, q] = o.slice(-2), d = Math.hypot(q.x - p.x, q.z - p.z), blue = { x: q.x - (q.x - p.x) / d * 0.4, z: q.z - (q.z - p.z) / d * 0.4 };
    knot(W, posAt(STOP), blue, STOP + 3);
  } },
];
