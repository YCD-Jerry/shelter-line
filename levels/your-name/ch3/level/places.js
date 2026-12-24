// Where chapter 3 goes, in the beats of the cut song (STORY.md). All of it stands in shared/places/; here is only
// the order, the hour, and what only this chapter has.
import * as THREE from 'three';
import { glow, tween, ease, Kit, craft, PAINT, METAL, mesh } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { rim } from 'places/rim.js';
import { forest } from 'places/forest.js';
import { moon } from 'places/comet.js';
import { fall } from 'places/fall.js';
import { way } from 'places/way.js';
import { midline, rng, smooth, clamp } from 'places/land.js';
import { ribbon } from 'places/cord.js';
import { motes } from 'places/air.js';
import { feast } from './feast.js';
import { pale, PALE } from './pale.js';
import { lakeroad } from './road.js';
import { rides } from './bike.js';
import { shards } from './shards.js';
import { cracked, herPalm } from './hand.js';
import { lakeside } from './lakeside.js';
import { square } from './square.js';
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { LIFE } from 'places/size.js';
import { person } from 'places/folk.js';
import { strike } from './strike.js';
import { runs } from './runner.js';
import { night } from './sky.js';
import { goes } from './away.js';
import { hard, thin, both } from './vista.js';
import { MEET, DARK, SPLIT, FALL, UP, FROM, STRIKE, BLANK, WAKE } from './level.js';

const DOWN = 80, ROAD = 118, IN = 151, CUT = 161, STREET = 171, OUT = 190, BEND = 228, LAKE = 262, ON = 312, TOWN = 356, SQUARE = 408, HALL = 440;       // the wood; the motorbike; the festival, and its light gone; the lane; out along the lake, round the bend; where she falls; on; the town in the dark; its hall

// after the sun is down the sky is swept clean: only the thin comet and the young moon stand in it
const clear = ([l, k]) => [{ ...l, film: { ...l.film, cum: 0, high: 0.1 } }, k], LATE = clear(light.afterglow), CLEAR = clear(light.festival), NIGHT = light.festival;
// one night, and every place has its own blue: the sky is kept free for the comet, only a few clouds low down
// at dusk the sun stands over the sea of cloud on the left: from the side it is between the two of them
const over = ([l, k], x = 32, z = -7) => [{ ...l, sun: { ...l.sun, x, z } }, k], GOLDEN = over(light.gold), DUSKY = over(light.twilight);
const hour = ([l, k], film, o = {}) => [{ ...l, ...o, film: { ...l.film, high: 0.14, cum: 0.3, ...film } }, k];
const BLUE = hour(NIGHT, { zen: 0x0c1638, mid: 0x1a3568, hor: 0x426490, cum: 0.08 }, { air: 0x223658, top: 0x141e44, sky: 0x8c9ce0 }),                                       // the way down: deep blue
  FEAST = hour(NIGHT, { zen: 0x1c1838, mid: 0x4a3050, hor: 0xb0704c, lit: 0xc08a68, sh: 0x4a3454, high: 0.3, cum: 0 }, { air: 0x5a4048, top: 0x201a38, sky: 0xc09cb0, ground: 0x7a5648 }),      // the festival: warm
  OUTAGE = hour(NIGHT, { zen: 0x0c161e, mid: 0x142a34, hor: 0x24444e, lit: 0x48666c, sh: 0x1c323a, cum: 0.5 }, { air: 0x182c36, top: 0x0c161e, hemi: 0.42 }),              // no light anywhere: black and green
  ROADS = hour(NIGHT, { zen: 0x0c1830, mid: 0x1a3352, hor: 0x3f6880, lit: 0x6d8ea8, sh: 0x22384e, cum: 0.35, high: 0.2 }, { air: 0x20384c, top: 0x0e1a32, sky: 0x86a4d0, sat: 0.96 }),       // round the lake on the motorbike: dark, and the lamp in it
  DEEP = hour(NIGHT, { zen: 0x10143c, mid: 0x26306c, hor: 0x5c6498, lit: 0x8088b4, sh: 0x2c3260, cum: 0.3 }, { air: 0x2e3560, top: 0x12163c, sky: 0x9098dc }),       // round the bend: the blue gets heavier
  STILL = hour(light.hush, { zen: 0x0a1c26, mid: 0x173c44, hor: 0x4a7c80, lit: 0x7ba0a0, sh: 0x24444a, cum: 0, high: 0.34 }, { air: 0x1e4248, top: 0x0a1c26, sky: 0x84b4bc, sat: 0.92 }),    // the lake: cold, green
  LILAC = hour(NIGHT, { zen: 0x19143a, mid: 0x3c2a62, hor: 0x8e5a80, lit: 0x9c7c9e, sh: 0x40305c, cum: 0.5 }, { air: 0x46345c, top: 0x1c1638, sky: 0xa48cd0, ground: 0x54405c }),       // up with the others: violet and red
  CLEARER = hour(NIGHT, { zen: 0x0c1a40, mid: 0x1a4a7c, hor: 0x5aa2b4, cum: 0.1, high: 0.1 }, { air: 0x2a5a78, top: 0x0e1c40 }),                                            // the bridge: clear
  TWOFOLD = hour(NIGHT, { zen: 0x0a1028, mid: 0x141f42, hor: 0x5a3450, lit: 0x74506c, sh: 0x1e2444, cum: 0, high: 0.4 }, { air: 0x241f3c, top: 0x0c122a, sky: 0x5c90ff, ground: 0x3c2848, hemi: 0.62, sun: { ...light.festival[0].sun, colour: 0xff6e60, k: 1.8, y: 15 } }),      // the empty town: the comet's own two lights, blue from above, red from the side
  LAST = hour(NIGHT, { zen: 0x161842, mid: 0x3c3474, hor: 0xa0647c, lit: 0xb07a90, sh: 0x443a70 }, { air: 0x54406c, top: 0x1c1a44, sky: 0xa08cd8 }),
  BLAZE = hour(NIGHT, { zen: 0x141f54, mid: 0x3460a8, hor: 0x9cc0ec, lit: 0xdcecff, sh: 0x4a68a8 }, { air: 0x5c80b8, top: 0x202e68, sky: 0x86a8f0, hemi: 0.3, sun: { ...light.festival[0].sun, colour: 0xd8ecff, k: 3.6, x: 9, z: 30, y: 9 } });      // and the light of the fall over all of it

// where it stands in every place: over the way, a little to the right, so that the lake has it too
const COMET = { from: 65, split: SPLIT, hit: STRIKE - 1, gone: BLANK - 1, keys: [[65, 0.62, 0.24, 0.22], [78, 0.62, 0.22, 0.24], [90, 0.94, 0.17, 0.5], [118, 0.9, 0.2, 0.6], [151, 0.86, 0.17, 0.85], [172, 0.84, 0.19, 1.0], [178.5, 0.97, 0.36, 1.8], [187, 0.95, 0.35, 1.85], [192, 0.92, 0.17, 1.35], [228, 0.96, 0.18, 1.55], [266, 0.96, 0.17, 1.25], [304, 0.96, 0.17, 1.3], [316, 0.72, 0.18, 1.35], [340, 0.86, 0.18, 1.4], [367, 0.86, 0.18, 1.5], [408, 0.8, 0.19, 1.6], [456, 0.86, 0.22, 1.9]] };

// one sees further than a place is long: its road goes on before and behind it
const further = (W, a, b, a1, b1, o) => { if (a !== null) way(W, a, a1, o); if (b !== null) way(W, b1, b, o); };

// where the camera is low, even a small thing at the edge can stand before the way: of those with this name the few that do go down
function clearView(W, name, b0, b1, hw = 1.5, H = 1.7) {
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), a = posAt(b0), z = posAt(b1), from = a.x + a.z, to = z.x + z.z;
  const all = [], kinds = new Set(); W.root.traverse(o => { if (o.isInstancedMesh) { all.push(o); if (o.userData.hard?.name === name || o.name === name) kinds.add(o.geometry); } });
  all.forEach(o => { if (!kinds.has(o.geometry)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); p.add(o.position); if (p.x + p.z < from || p.x + p.z > to || W.clear(p.x, p.z, { hw: s.x * hw, H: s.x * H, y: p.y })) continue; p.y -= 60; o.setMatrixAt(i, M.compose(p.sub(o.position), q, s)); } });
}

// the picture of this chapter: he on the left and she on the right, each a hand out to the other, and the last of the sun between
// them. The same picture again when the sun goes, the cord from his hand to hers: he comes apart into light, his end of it falls, and
// she stands there with her hand out. When it is dark she is alone, and looks up
function theTwo(W, R) {
  const ground = R?.H || (() => 0);
  theyStand(W, taki({ look: 'dusk', pose: 'reach' }), { b: 30, x: 0.36, foot: 0.812, face: 'right', ground }); theyStand(W, mitsuha({ look: 'night', pose: 'reach' }), { b: 30, x: 0.575, foot: 0.812, face: 'left', ground });
  const him = stand(W, taki({ look: 'dusk', pose: 'reach' }), { b: 64.4, x: 0.37, foot: 0.86, face: 'right', ground }), her = stand(W, mitsuha({ look: 'night', pose: 'reach' }), { b: 64.4, x: 0.60, foot: 0.86, face: 'left', ground });
  for (const o of [him, her]) W.solids.add(o, W.cur, { fix: true }); W.each((b) => { her.visible = b > 45 && b < 70.8; if (b < 46) him.visible = b > 45; }); goes(W, him, { from: 61.7, to: 63.7, colour: 0xffd090, id: 'he' });
  { const P = him.position, Q = her.position, dx = Q.x - P.x, dz = Q.z - P.z, l = Math.hypot(dx, dz), hand = (p, s, k, up) => [p.x + k * dx / l * s, p.y + up * s, p.z + k * dz / l * s], a = hand(P, him.scale.x, 0.36, 1.16), h = hand(Q, her.scale.x, -0.47, 1.0), at = (t, y) => [a[0] + (h[0] - a[0]) * t, y, a[2] + (h[2] - a[2]) * t], g = Q.y;
    const over = ribbon([a, at(0.25, (a[1] * 3 + h[1]) / 4 - 0.5), at(0.5, (a[1] + h[1]) / 2 - 0.75), at(0.75, (a[1] + h[1] * 3) / 4 - 0.5), h], { width: 0.055, sway: 0.12, name: 'the cord between them' }), down = ribbon([h, at(0.995, h[1] - 0.45), at(0.99, g + 0.9), at(0.98, g + 0.14), at(0.87, g + 0.09), at(0.80, g + 0.12), at(0.74, g + 0.08)], { width: 0.055, sway: 0.05, name: 'the cord in her hand' });
    for (const o of [over, down]) { o.userData.hangs = 'from her hand'; o.frustumCulled = false; W.add(o, 0, 0); } const part = (o, s, e) => { const n = o.geometry.index.count, m = 36; s = Math.floor(n * clamp(s) / m) * m; e = Math.floor(n * clamp(e) / m) * m; o.visible = e > s; o.geometry.setDrawRange(s, e - s); };
    W.each((b) => { const u = (b - 62.6) / 1.3; part(over, smooth(u), b > 50 && u < 1 ? 1 : 0); part(down, 0, smooth(u - 0.2)); }); }
  { const o = mitsuha({ look: 'night', pose: 'up' }); theyStand(W, o, { b: 78, x: 0.69, foot: 0.75, face: 'away', ground }); W.each((b) => { o.visible = b >= 70.8; }); }
}

// from here on she carries it closed in her hand: a little warmth that goes with her
const warm = (o) => { const g = glow(0xffa860, 0.5, 0.9); g.position.set(-0.28, 0.98, 0.16); g.name = 'what she holds'; o.add(g); return o; };

// they are as solid as anybody
const theyStand = (W, who, o) => W.solids.add(stand(W, who, o), W.cur, { fix: true });

// one lamp lights another: with every bar a few more of them come out and go up the road, each with a paper lantern
function goingUp(W, L, b0, b1, not = []) {
  const WHO = ['yukataF', 'kidYukata', 'summerM', 'yukataM', 'summerF', 'kidM', 'oldF'], r = rng(23);
  for (let i = 0; i < 13; i++) { const a = b0 + (b1 - b0 - 8) * Math.sqrt(i / 13), o = person({ who: WHO[i % 7], pose: 'run', seed: i + 3 }), g = glow(0xffa048, 1.0, 0.95), k = mesh(new THREE.SphereGeometry(0.11, 10, 8).scale(1, 1.25, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.2, 0.5) }), 0.3, 0.72, 0.2, false); g.position.copy(k.position); o.add(k, g); const one = runs(W, L, a, a + 11, { o, r: (i % 2 ? 1 : -1) * (4.6 + 0.8 * r()), back: 0.4 + r(), gain: 8, most: 0.45, not, name: 'they go up' }); if (one) not.push(one); }
}

// they left in a hurry: paper lanterns lie along the edges of the lane, most of them trodden flat, a few still burning; others hang
// where somebody put them down on the rail
function fallen(W, b0, b1) {
  const L = midline(b0, b1, { w: 5 }), r = rng(19), c = new THREE.Color(), E = new THREE.Euler(), n = new THREE.Object3D(), flat = [], round = [], hung = [], stand = W.root.children.filter(o => o.userData.place === W.places.indexOf(W.cur) && /lanternPole|stall|steps of/.test(o.name)), room = (q) => W.gap(q.x, q.z) > 2.3 && !stand.some(o => Math.hypot(o.position.x - q.x, o.position.z - q.z) < (o.name === 'stall' ? 3 : /steps/.test(o.name) ? 6 : 1.1)) && ![...flat, ...round].some(p => Math.hypot(p.x - q.x, p.z - q.z) < 1.1);
  for (let i = 0; i < 400 && flat.length < 26; i++) { const q = L.bank(b0 - 2 + r() * (b1 - b0 + 4), (r() < 0.55 ? -1 : 1) * (4 + 3 * r() ** 0.6)); if (room(q)) flat.push(q); }
  for (let i = 0; i < 400 && round.length < 11; i++) { const q = L.bank(b0 + (i % 11) * (b1 - b0) / 10 + 2 * (r() - 0.5), (r() < 0.5 ? -1 : 1) * (4 + 2.4 * r())); if (room(q)) round.push(q); }
  for (let b = b0 + 1; b < b1; b += 1.4 + 2.6 * r()) hung.push(L.bank(b, 6.96));
  // the paper body with its ribs, the two black rings, a wire to hold it by
  const model = (h, lit) => { const k = new Kit(6), P = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = Math.sin(Math.PI * (0.14 + 0.72 * t)); P.push(new THREE.Vector2(0.36 * a + 0.012 * (i % 2), (t - 0.5) * h)); } k.add(new THREE.LatheGeometry(P, 18), 0xffffff, PAINT); for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 14), 0x1c1a20, PAINT, 0, s * h * 0.5, 0); k.add(new THREE.TorusGeometry(0.15, 0.012, 5, 14, Math.PI), 0x1c1a20, METAL, 0, h * 0.5, 0); const o = craft(k.geo(0)); if (lit) o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new THREE.Color(0xff8a3c); m.material.emissiveIntensity = 0.9; } }); return o; };
  const set = (o, list, put, name) => { o.updateMatrixWorld(true); const all = []; o.traverse(m => { if (!m.isMesh) return; const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); list.forEach((q, i) => { put(q, i, n); n.updateMatrix(); im.setMatrixAt(i, n.matrix); im.setColorAt(i, c.set([0xd0523e, 0xf2e4cc, 0xe0954c, 0xf2e4cc][i % 4])); }); im.name = name; im.castShadow = true; im.computeBoundingSphere(); W.add(im); all.push(im); }); return all; };
  hard(W, set(model(0.24, false), flat, (q, i, n) => { n.position.set(q.x, 0.1, q.z); n.rotation.set(0.16 * (r() - 0.5), r() * 6, 0.24 * (r() - 0.5)); n.scale.set(1.15 + 0.3 * r(), 0.7, 0.85 + 0.2 * r()); }, 'lanterns on the ground'));
  hard(W, set(model(0.8, true), round, (q, i, n) => { n.position.set(q.x, 0.36, q.z); n.rotation.set(1.35 + 0.2 * r(), r() * 6, 0.2 * r(), 'YXZ'); n.scale.setScalar(1); }, 'lanterns still burning')); for (const q of round) W.lamp(q.x, q.z, { colour: 0xff9a4c, reach: 5, k: 0.8, on: true });
  for (const m of set(model(0.74, false), hung, (q, i, n) => { n.position.set(q.x, 0.62, q.z); n.rotation.set(0.06, r() * 6, 0.1 * (r() - 0.5)); n.scale.setScalar(0.95); }, 'lanterns on the rail')) { m.userData.hangs = 'on the rail'; m.castShadow = false; }
}

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...light.brink], [9, ...light.brink], [17, ...GOLDEN], [28, ...DUSKY], [64, ...DUSKY], [69, ...LATE], [DARK + 5, ...CLEAR]],
    *build(W) { const R = yield* rim(W, -4, DOWN + 2, { tree: MEET + 5 }); theTwo(W, R); clearView(W, 'stones at the edge', 2, DOWN); further(W, null, DOWN + 6, 0, DOWN + 3, { kind: 'rock', tint: 0xe2d6c4 });
      night(W, COMET); moon(W, { come: 66, gone: 80, head: [0.98, 0.17] }); } },
  { id: 'wood', from: DOWN, keys: [[DOWN, ...CLEAR], [DOWN + 8, ...BLUE]],
    *build(W) { const S = yield* forest(W, DOWN + 1, ROAD + 3, { seed: 5, town: true, clear: [111, 117] }); runs(W, S.L, 86, 108, { r: 6.4, back: -1, gain: 4.5, H: S.H }); further(W, DOWN - 2, null, DOWN + 1, 0, { kind: 'earth', glow: 0.2 }); } },
  { id: 'road', from: ROAD, keys: [[ROAD, ...ROADS]],
    *build(W) { const C = yield* lakeroad(W, ROAD, IN, { lake: -1, wall: true, seed: 11 }); rides(W, C.L, ROAD + 1, IN, { r: -3.2, ahead: 2.4, room: 1.5, H: C.H }); } },
  { id: 'feast', from: IN, keys: [[IN, ...FEAST], [CUT - 0.3, ...FEAST], [CUT + 0.8, ...OUTAGE]],
    *build(W) { yield* feast(W, IN, STREET + 1, { cut: CUT }); further(W, IN - 2.5, STREET + 6, IN - 1, STREET + 2, { kind: 'stone', glow: 0.14 }); } },
  { id: 'lane', from: STREET, keys: [[STREET, ...OUTAGE]],
    *build(W) { yield* town(W, STREET, OUT + 2, { time: 'festival', out: 'already' }); thin(W); both(W); clearView(W, 'people', STREET, OUT, 0.6, 3.6); shards(W, SPLIT, OUT + 1, [0.99, 0.325]); further(W, STREET - 2.5, OUT + 6, STREET, OUT + 2, { kind: 'asphalt', glow: 0.16 }); } },
  // the first chorus: she runs along the lake, the comet in two over her, and beside the road they still take pictures of it
  { id: 'shore', from: OUT, keys: [[OUT, ...CLEARER]], *build(W) { yield* lakeroad(W, OUT, BEND, { lake: 1, wall: false, town: -1e9, folk: [OUT + 1, BEND], seed: 11 }); } },
  { id: 'bend', from: BEND, keys: [[BEND, ...DEEP]], *build(W) { yield* lakeroad(W, BEND, LAKE, { lake: 1, wall: false, town: -1e9, folk: [BEND + 1, LAKE - 8], seed: 14 }); } },
  { id: 'lakeside', from: LAKE, keys: [[LAKE, ...STILL]],
    *build(W) { const S = yield* lakeside(W, LAKE, ON); cracked(W, FALL + 0.4); herPalm(W, { from: FALL + 0.9, to: UP - 0.7, seen: 270.4 }); runs(W, S.L, 284, 304, { r: -6, back: -1, gain: 6, H: S.H, o: warm(mitsuha({ look: 'night', pose: 'run' })) }); } },
  { id: 'on', from: ON, keys: [[ON, ...CLEARER]], *build(W) { const S = yield* lakeroad(W, ON, TOWN, { lake: 1, wall: false, town: -1e9, seed: 17 }); runs(W, S.L, ON + 2, ON + 22, { r: -6, back: -1, gain: 6, H: S.H, o: warm(mitsuha({ look: 'night', pose: 'run' })) }); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...TWOFOLD]],
    *build(W) { yield* town(W, TOWN, SQUARE + 2, { time: 'festival', out: 'already', people: false, lake: 385 }); thin(W); both(W); fallen(W, TOWN, SQUARE); { const L = midline(TOWN, SQUARE, { w: 5 }); const her = runs(W, L, 379, 396, { r: 5, back: -0.5, gain: 7 }); goingUp(W, L, 372, 407, her ? [her] : []); } further(W, TOWN - 2.5, SQUARE + 6, TOWN, SQUARE + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'square', from: SQUARE, keys: [[SQUARE, ...BLUE], [432, ...BLUE], [450, ...LAST], [STRIKE - 0.3, ...LAST], [STRIKE + 0.3, ...BLAZE]],
    *build(W) { const S = yield* square(W, SQUARE, BLANK, { open: 450, stop: FROM }); { const q = midline(SQUARE, BLANK, { w: 5 }).mid(FROM + 9.7), her = mitsuha({ look: 'night', pose: 'reach' }); her.scale.setScalar(LIFE); W.add(her, q.x, q.z, { ry: Math.atan2(q.dx, q.dz) }); W.each((b) => { her.visible = b > HALL; }); }
      fall(W, { from: FROM, pierce: 459.3, lake: 461.3, hit: STRIKE - 0.6, to: STRIKE });
      { const p = posAt(STRIKE + 1), a = 2.3; strike(W, { at: STRIKE - 0.2, till: BLANK + 0.5, change: BLANK, x: p.x + 200 * Math.cos(a), z: p.z + 200 * Math.sin(a), y: -24, R: 120 }); } } },
  // morning, the empty edge once more: he stands there far off, looks at his hand, and nothing is written in it
  { id: 'dawn', from: BLANK, early: 0.5, keys: [[BLANK, ...light.brink]],
    *build(W) { const R = yield* rim(W, BLANK - 1, WAKE + 1, { tree: WAKE + 4 }); both(W); clearView(W, 'stones at the edge', BLANK, WAKE); theyStand(W, taki({ look: 'dusk', pose: 'stand' }), { b: 470.6, x: 0.44, foot: 0.68, face: 'left', ground: R?.H }); } },
  // the ground goes pale: people who know nobody, and only he. Chapter 4 begins here
  { id: 'pale', from: WAKE, keys: [[WAKE, ...PALE]],
    *build(W) { stand(W, taki({ look: 'dusk', pose: 'stand' }), { b: 479, x: 0.40, foot: 0.735, face: 'left' }); yield* pale(W, WAKE - 1, 500, {}); } },
];
