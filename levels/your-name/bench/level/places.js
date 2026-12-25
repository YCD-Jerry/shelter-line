// Which places to show: ?show=tokyo (level.js lists them). Each stands on its own stretch of the made-up run.
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { way } from 'places/way.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { tokyo, stairs } from 'places/tokyo.js';
import { footbridge } from 'places/footbridge.js';
import { signals, ringKeys } from 'places/signals.js';
import { exit } from 'places/exits.js';
import * as LM from 'places/landmarks.js';
import { Blocks } from 'places/skyline.js';
import { highrise } from 'places/highrise.js';
import { real } from 'places/realcity.js';
import west from 'places/real/west.js';
import { Skin, skinMat, sunRun } from 'places/cityskin.js';
import { frame } from 'places/tokyoparts.js';
import { shinjuku } from 'places/shinjuku.js';
import { shibuya } from 'places/shibuya.js';
import { shinjukuDay, dayKeys } from 'places/day.js';
import { schoolroof } from 'places/schoolroof.js';
import { cafe } from 'places/cafe.js';
import { cafelogs } from 'places/cafelogs.js';
import { station } from 'places/station.js';
import { town, gone } from 'places/town.js';
import { crater } from 'places/crater.js';
import { forest } from 'places/forest.js';
import { room } from 'places/room.js';
import { knot, eight } from 'places/touches.js';
import { cave } from 'places/cave.js';
import { door } from 'places/door.js';
import { rim } from 'places/rim.js';
import { comet, drown } from 'places/comet.js';
import { fall, fallKeys } from 'places/fall.js';
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { alive } from 'places/rig.js';
import { LIFE } from 'places/size.js';
import { MANNEQUIN } from 'places/mannequin.js';
import { crag } from 'places/crag.js';
import { midline } from 'places/land.js';
import { beside as loom, LOOM } from 'places/kumi.js';
import { classroom, LESSON } from 'places/classroom.js';
import { oldTorii } from 'places/oldgate.js';
import { cords } from 'places/braids.js';
import { oldLantern, dryWall, paleSteps } from 'places/drystone.js';
import { CLASS, TABLE, PAIRS, UP, SIZE } from './people.js';
import { maplewood, AUTUMN } from 'places/maplewood.js';
import { hillside } from './hillside.js';
import { cedaravenue, GROVE } from 'places/cedaravenue.js';
import { CLOUDS } from './clouds.js';

const lawn = (W, b, colour = 0x5c8a3c) => { const c = posAt(b), g = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.grass, { colour }), 0, 0, 0, false); g.receiveShadow = true; W.add(g, c.x, c.z, { y: -0.01 }); };
const SHOW = {
  way: [{ id: 'ways', keys: [[0, ...light.morning]], *build(W) { lawn(W, 30); ['stone', 'asphalt', 'city', 'earth', 'rock', 'boards', 'stones', 'light'].forEach((kind, i) => way(W, i ? i * 8 : -4, i * 8 + 8 + (i === 7 ? 46 : 0), { kind })); } }],
  tokyo: [['rain', 'rain'], ['winter', 'winter'], ['night', 'cityNight']].map(([time, l]) => ({ id: time, len: 20, keys: [[0, ...light[l]]], build: (W, a, b) => tokyo(W, a, b, { time }) })).concat([{ id: 'stairs', len: 30, keys: [[0, ...light.spring], [22, ...light.home]], build: (W, a, b) => stairs(W, a, b, {}) }]),
  footbridge: ['dusk', 'snow'].map((time) => ({ id: time, len: 24, keys: [[0, ...light[time === 'dusk' ? 'bridgeDusk' : 'bridgeSnow']]], build: (W, a, b) => footbridge(W, a, b, { time }) })),
  exits: ['sendagaya', 'south'].map((place) => ({ id: place, len: 24, keys: [[0, ...light.exit]], build: (W, a, b) => exit(W, a, b, { place }) })),
  // from deep night to noon in one shot
  signals: [{ id: 'crossing', len: 24, keys: ringKeys(0, 14), build: (W, a, b) => signals(W, a, b, { ride: 1 }) }],
  // one building by itself, in real metres, to hold against a photograph: ?show=building&one=cocoon&turn=0.5
  building: [{ id: 'one', len: 24, keys: [[0, ...light.yard]], build: function* (W, a, b) { const q = new URLSearchParams(location.search), o = LM[q.get('one') || 'cocoon']({ lit: +q.get('lit') || 0, air: 0 }); W.add(o, 400, 400, { ry: +q.get('turn') || 0 }); } }],
  landmarks: [['yard', 0], ['magic', 0.7]].map(([l, lit]) => ({ id: l, len: 24, keys: [[0, ...light[l]]], build: function* (W, a, b) { const F = frame(W, a, b); [LM.docomo, LM.tocho, LM.tokyoTower, LM.moriTower, LM.mitsui, LM.sompo].forEach((make, i) => { const o = make({ lit }); o.scale.setScalar(0.4); F.put(o, 150 + (i % 2) * 20, -130 + i * 56, 0, Math.PI + [0.35, 0.5, 0.2, 0.3, 0.6, 0.5][i]); }); } })),
  skyline: [['yard', 0], ['cityDawn', 0.3], ['magic', 0.6]].map(([l, lit]) => ({ id: l, len: 24, keys: [[0, ...light[l]]], build: function* (W, a, b) { const F = frame(W, a, b), k = new Blocks({ seed: 5 }), at = (u, s, ry) => { const p = F.at(u, s); k.at(p.x, p.z, F.RY + ry, { s: 0.6 }); return k; }; lawn(W, a + 12, 0x6a7078);
    ['slab', 'notch', 'steps', 'twin', 'crown', 'cross', 'eight'].forEach((form, i) => { at(150 + (i % 2) * 16, -100 + i * 36, Math.PI + (i - 3) * 0.12).tower(42, 34, 130 + (i * 37 % 60), { form }); }); for (let i = 0; i < 14; i++) at(92 + (i % 3) * 7, -78 + i * 13, Math.PI + 0.1).mid(15 + i % 4 * 2, 16, 20 + (i * 7 % 5) * 5, { sign: 0.8 }); W.add(k.mesh('towers', { lit, shadow: true })); yield; } })),
  shinjukuday: [{ id: 'day', len: 14, keys: dayKeys(1, 13), build: (W, a, b) => shinjukuDay(W, a, b, { from: 1, to: 13 }) }],
  cafelogs: [{ id: 'cafelogs', len: 10.4, keys: [[0, ...light.gold]], build: (W, a, b) => cafelogs(W, a, b) }],
  cafe: [{ id: 'cafe', len: 12, keys: [[0, ...light.terrace]], build: (W, a, b) => cafe(W, a, b) }],
  schoolroof: [{ id: 'schoolroof', len: 16, keys: [[0, ...light.lunch]], *build(W, a, b) { yield* schoolroof(W, a, b); way(W, a, b + 1, { kind: 'asphalt', half: 0.7 }); } }],
  // the real city from the survey, seen from above
  real: ['noon', 'cityNight'].map((l) => ({ id: l, len: 24, keys: [[0, ...light[l]]], build: function* (W, a, b) { window.__real = real(W, west, frame(W, a, b), { lit: 0.6, on: l === 'noon' ? 0.05 : 1, air: 0.7, shops: true }); } })),
  highrise: [['cityNight', 1, 0.45], ['cityDawn', 0.8, 0.18], ['noon', 0, 0.03]].map(([l, night, on]) => ({ id: l, len: 24, keys: [[0, ...light[l]]], build: function* (W, a, b) { const F = frame(W, a, b), L = ['fins', 'frames', 'bands', 'glass', 'stone'].map((kind, i) => { const k = new Skin(), T = highrise(k, { kind, seed: i + 2, w: 30 + i * 2, d: 34, n: 22 + i * 4, steps: kind === 'stone' ? [[14, 0.8, 0.84], [26, 0.6, 0.7]] : [] }); return { k, T, u: 118 + (i % 2) * 26, s: -96 + i * 48 }; }); lawn(W, a + 12, 0x6a7078); yield;
    const R = sunRun(L.map(({ T, u, s }) => ({ ...F.at(u, s), w: T.w, d: T.d, ry: F.RY + Math.PI, h: T.H })), W.sun), m = skinMat(R, { night, on }); W.each(R.turn); for (const { k, u, s } of L) F.put(k.mesh('high-rise', m), u, s, 0, Math.PI); } })),
  shinjukudusk: [{ id: 'dusk', len: 24, keys: [[0, ...light.magic]], build: (W, a, b) => shinjuku(W, a, b, { time: 'dusk' }) }],
  shinjuku: [['day', 'yard'], ['dusk', 'magic'], ['night', 'cityNight']].map(([time, l]) => ({ id: time, len: 24, keys: [[0, ...light[l]]], build: (W, a, b) => shinjuku(W, a, b, { time }) })),
  shibuya: [['day', 'crossing'], ['dusk', 'magic'], ['night', 'cityNight']].map(([time, l]) => ({ id: time, len: 24, keys: [[0, ...light[l]]], build: (W, a, b) => shibuya(W, a, b, { time }) })),
  shibuyadusk: [{ id: 'dusk', len: 24, keys: [[0, ...light.magic]], build: (W, a, b) => shibuya(W, a, b, { time: 'dusk' }) }],
  class: CLASS, table: TABLE, pairs: PAIRS, up: UP, size: SIZE, clouds: CLOUDS,
  station: [{ id: 'station', len: 16, keys: [[0, ...light.evening]], build: (W, a, b) => station(W, a, b, {}) }],
  town: [['morning', 'morning'], ['dusk', 'twilight'], ['night', 'hush']].map(([time, l]) => ({ id: time, len: 20, keys: [[0, ...light[l]]], build: (W, a, b) => town(W, a, b, { time }) })),
  festival: [{ id: 'festival', len: 26, keys: [[0, ...light.festival]], *build(W, a, b) { const T = yield* town(W, a, b, { time: 'festival' }); comet(W, { come: a + 1, split: a + 9, hit: a + 20, gone: a + 23 }); yield* drown(W, a, b, { hit: a + 20, town: T }); } }],
  fall: [{ id: 'fall', len: 30, keys: [[0, ...light.festival], [5.99, ...light.festival], ...fallKeys(6, 11, 15, 20.99), [21, ...light.festival]], *build(W, a, b) { yield* town(W, a, b, { time: 'festival', out: 'already', people: false }); yield* fall(W, { from: a + 6, pierce: a + 11, lake: a + 15, hit: a + 19, to: a + 21 }); } }],
  eight: [{ id: 'eight', len: 20, keys: [[0, ...light.morning]], *build(W, a, b) { lawn(W, a + 8, 0xd8d4e4); way(W, a - 2, b + 2, { kind: 'stone' }); const p = posAt(a + 9), q = posAt(a + 16); eight(W, [p.x + 3, 2.8, p.z + 3], { from: a + 2 }); knot(W, { x: q.x - 4, z: q.z + 4 }, { x: q.x + 4, z: q.z - 4 }, a + 8); } }],
  pond: [{ id: 'pond', len: 26, keys: [[0, ...light.mist]], build: (W, a, b) => crater(W, a, b, { time: 'rain', pond: 48, lush: 0.6 }) }],
  crater: [['noon', 'noon'], ['rain', 'mist'], ['dusk', 'twilight']].map(([time, l]) => ({ id: time, len: 18, keys: [[0, ...light[l]]], build: (W, a, b) => crater(W, a, b, { time }) })),
  autumn: [{ id: 'autumn', len: 18, keys: [[0, ...light.gold]], build: (W, a, b) => crater(W, a, b, { time: 'autumn' }) }],
  cut: [{ id: 'cut', len: 34, keys: [[0, ...light.festival]], *build(W, a, b) { const T = yield* town(W, a, b, { time: 'festival', out: a + 10, hall: a + 24 }); W.at(a + 22, () => T.hall.userData.open()); } }],
  dark: [{ id: 'dark', len: 30, keys: [[0, ...light.hush]], *build(W, a, b) { const T = yield* town(W, a, b, { time: 'festival', out: 'already', hall: a + 20, people: false }); W.at(a + 18, () => T.hall.userData.open()); } }],
  brink: [{ id: 'brink', len: 36, keys: [[0, ...light.brink]], build: (W, a, b) => rim(W, a, b) }],
  rim: [{ id: 'gold', len: 60, keys: [[0, ...light.gold], [22, ...light.gold], [32, ...light.twilight], [44, ...light.twilight], [52, ...light.festival]], build: (W, a, b) => rim(W, a, b) }],
  gone: [{ id: 'gone', len: 24, keys: [[0, ...light.mist]], build: (W, a, b) => gone(W, a, b) }],
  forest: [{ id: 'forest', len: 30, keys: [[0, ...light.festival]], build: (W, a, b) => forest(W, a, b, { clear: [a + 12, a + 20] }) }],
  maples: [{ id: 'maples', len: 26, keys: [[0, ...AUTUMN]], build: (W, a, b) => maplewood(W, a, b, { arch: true, ...JSON.parse(new URLSearchParams(location.search).get('wood') || '{}') }) }],
  // a mountainside of far maples and cedars, seen from the other side of a valley
  hillside: [{ id: 'hillside', len: 26, keys: [[0, ...AUTUMN]], build: (W, a, b) => hillside(W, a, b) }],
  avenue: [{ id: 'avenue', len: 26, keys: [[0, ...GROVE]], build: (W, a, b) => cedaravenue(W, a, b, { ...JSON.parse(new URLSearchParams(location.search).get('wood') || '{}') }) }],
  cave: [{ id: 'cave', len: 24, keys: [[0, ...light.cave]], build: (W, a, b) => cave(W, a, b, { bottles: a + 8 }) }],
  doors: ['paper', 'stone', 'train'].map((kind, i) => ({ id: kind, len: 12, keys: [[0, ...light[['morning', 'mist', 'evening'][i]]]], *build(W, a, b) { lawn(W, a + 6, [0x8a8a80, 0x5c7a4c, 0x8a90a0][i]); way(W, a, b, { kind: ['stone', 'earth', 'city'][i] }); door(W, { at: a + 6.5, kind, open: a + 5 }); } })),
  // an old gate over the way, stone things beside it, by day, at dusk and in deep night (?peel= &glow= &text= &cap=black &band=1 &light=1)
  oldgate: ['noon', 'twilight', 'hush'].map((l) => ({ id: 'gate' + l, len: 24, keys: [[0, ...light[l]]], *build(W, a, b) { lawn(W, a + 12, 0x6a8448); way(W, a - 2, b + 2, { kind: 'stone' }); const q = new URLSearchParams(location.search), L = midline(a, b), put = (o, at, right, turn = 0) => { const p = L.bank(at, right); o.scale.setScalar(LIFE); W.add(o, p.x, p.z, { ry: p.ry + turn }); return o; };
    put(oldTorii({ height: 6.4, peel: +(q.get('peel') ?? 0.2), glow: +(q.get('glow') ?? 0.06), cap: q.get('cap') || 'wood', band: +(q.get('band') || 0), text: q.get('text') || '' }), a + 12, 0, Math.PI); for (const e of [-1, 1]) { put(oldLantern({ seed: 2 + e, light: +(q.get('light') || 0) }), a + 9, e * 8.5, Math.PI); put(dryWall({ L: 7, seed: 4 + e }), a + 15.5, e * 12, Math.PI / 2); } put(paleSteps({ n: 8 }), a + 11.4, -15, Math.PI); } })),
  // a row of braided cords to run on, by day, at dusk, at night
  cords: ['noon', 'twilight', 'hush'].map((l) => ({ id: 'cords' + l, len: 24, keys: [[0, ...light[l]]], *build(W, a, b) { const L = midline(a, b), p = L.bank(a - 3, 0), q = L.bank(b + 3, 0), o = cords({ n: 7, w: 5, L: Math.hypot(q.x - p.x, q.z - p.z) }); W.add(o, p.x, p.z, { ry: Math.atan2(q.x - p.x, q.z - p.z) }); } })),
  wet: [{ id: 'wet', len: 16, keys: [[0, ...light.mist]], build: (W, a, b) => rim(W, a, b, { rain: true }) }],
  room: [{ id: 'room', len: 24, keys: [[0, ...light.room]], build: (W, a, b) => room(W, a, b) }],
  kumi: [{ id: 'kumi', len: 24, keys: [[0, ...LOOM]], *build(W, a, b) { way(W, a, b, { kind: 'light', half: 0.8, line: 0xffd9a0, glow: 0.3 }); const k = loom(W, a + 10); for (let i = 0; i < 6; i++) W.at(a + 8 + i, () => k.userData.react()); } }],
  duo: [['noon', 'back', 'uniform', 'uniform'], ['gold', 'reach', 'night', 'dusk'], ['twilight', 'reach', 'night', 'dusk'], ['spring', 'turn', 'adult', 'suit'], ['hush', 'run', 'night', 'dusk'], ['noon', 'wave', 'uniform', 'uniform'], ['festival', 'up', 'yukata', 'boy'], ['winter', 'umbrella', 'coat', 'suit']].map(([l, pose, hers, his]) => ({ id: l + pose, len: 14, keys: [[0, ...light[l]]], *build(W, a, b) { lawn(W, a + 7); way(W, a, b, { kind: 'stone' }); const p = posAt(a + 5), at = (o, d, r, ry) => { o.scale.setScalar(2.1); W.add(o, p.x + d - r, p.z + d + r, { ry }); if (o.userData.step) W.each((q) => o.userData.step(q * 2)); }, face = pose === 'reach'; at(mitsuha({ look: hers, pose }), 7, 5, face ? -0.78 : 0.78); at(taki({ look: his, pose }), 7, -5, face ? 2.35 : 0.78); } })),
  rig: ['noon', 'twilight'].map((l) => ({ id: 'rig' + l, len: 24, keys: [[0, ...light[l]]], *build(W, a, b) { lawn(W, a + 12); way(W, a, b, { kind: 'stone' });
    const put = (live, at, d, r, ry) => { const o = alive(MANNEQUIN, { live: live.map(([u, ...q]) => [a + u, ...q]) }), p = posAt(at); o.scale.setScalar(LIFE); W.add(o, p.x + d - r, p.z + d + r, { ry }); W.each((q) => o.userData.play(q)); return o; };
    // one looks round, reaches out and waves; the other sets off, runs along the way and stops again
    put([[0, 'stand'], [4, 'look', { over: 2 }], [8, 'reach', { over: 1.5 }], [12, 'wave', { over: 1.5 }], [17, 'stand', { over: 2 }]], a + 16, 6, 9, -2.35);
    const o = put([[0, 'stand'], [2, 'walk'], [5, 'jog', { turns: 0.8, wind: [0, 0, -0.08] }], [12, 'sprint', { turns: 0.8, wind: [0, 0, -0.10] }], [19, 'idle', { over: 2 }]], a + 9, 0, -7, 0.785), f = o.position.clone();
    W.each((q) => { const m = o.userData.gone(q) * LIFE * Math.SQRT1_2; o.position.set(f.x + m, f.y, f.z + m); }); } })),
  crag: [['noon', 'grey', 11], ['gold', 'ochre', 14], ['hush', 'grey', 10], ['mist', 'dark', 16], ['twilight', 'brown', 12]].map(([l, stone, h], i) => ({ id: l + stone, len: 14, keys: [[0, ...light[l]]], *build(W, a, b) { lawn(W, a + 7, 0x6a7a4c); way(W, a - 2, b + 2, { kind: 'asphalt' }); const L = midline(a - 4, b + 4); crag(W, (u) => L.bank(u, -12.5), a - 4, b + 4, { h, stone, seed: i + 1 }); } })),
  // the classroom: the line goes up the aisle by the windows at beats 2 to 4, the camera stands at the back
  classroom: [{ id: 'classroom', len: 24, keys: [[0, ...LESSON]], *build(W, a) { const p = posAt(a + 3); yield* classroom(W, { x: p.x - 2.39 * 1.8, z: p.z }); } }],
  long: [{ id: 'long', len: 94, keys: [[0, ...light.festival]], build: (W, a, b) => town(W, a, b, { time: 'festival', lake: b - 6 }) }],
};
const list = SHOW[new URLSearchParams(location.search).get('show') || 'tokyo'] || SHOW.tokyo; let at = 0;
export const PLACES = list.map((q, i) => { const a = at, b = i === list.length - 1 ? a + (q.len || 20) : a + (q.len || 20); at = b; return { ...q, from: i ? a : -4, early: i ? true : undefined, keys: q.keys.map(([u, ...k]) => [i || u ? a + u : -4, ...k]), *build(W) { yield* q.build(W, a, b); } }; });
