// Where chapter 3 goes, in the beats of the cut song (STORY.md). All of it stands in shared/places/; here is only
// the order, the hour, and what only this chapter has.
import * as THREE from 'three';
import { glow, glowTex, tween, ease, Kit, craft, PAINT, METAL, mesh } from 'models/core.js';
import { BAKE } from './bake.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { rim } from 'places/rim.js';
import { forest } from 'places/forest.js';
import { lean } from 'places/lean.js';
import { fernFloor } from 'places/fern.js';
import { moon } from 'places/comet.js';
import { way } from 'places/way.js';
import { midline, rng, smooth, clamp, K } from 'places/land.js';
import { motes } from 'places/air.js';
import { feast } from './feast.js';
import { lakeroad } from './road.js';
import { rides } from './bike.js';
import { shards } from './shards.js';
import { cracked } from './hand.js';
import { trips } from './trip.js';
import { alone } from './alone.js';
import { crest } from 'places/crest.js';
import { lakeside } from './lakeside.js';
import { boats } from './boats.js';
import { hamlet, signsBy } from './hamlet.js';
import { square } from './square.js';
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { LIFE } from 'places/size.js';
import { person, crowd, lantern, handLantern, whoIsThere } from 'places/folk.js';
import { alongRoad } from 'places/folkroad.js';
import { blaze } from 'places/blaze.js';
import { reflects } from 'engine/mirror.js';
import { strike } from './strike.js';
import { runs } from './runner.js';
import { night } from './sky.js';
import { hard, thin, both, posts } from './vista.js';
import { inhand } from './inhand.js';
import { SPLIT, TRIP, FALL, HAND, AWAY, SIGNS, FROM, STRIKE, BLANK, OVER } from './level.js';
import { fleece } from 'engine/clouds.js';
await fleece();      // (little clouds in rows: skies.js)
const DOOR = 467;       // the way ends in the town hall

const DOWN = 80, ROAD = 118, IN = 151, CUT = 165.666, STREET = 171, OUT = 206, BOATS = 246, LAKE = 262, ON = 304, STEEP = 334, TOWN = 356, SQUARE = 408, THERE = 454;       // the wood; the motorbike; the festival, and its light gone; the lane; out along the lake; down by the boathouses; where she falls; on; the hamlet above it, and its steep end; the town in the dark; its hall

// after the sun is down the sky is swept clean: only the thin comet and the young moon stand in it
// one night, and every place has its own blue: the sky is kept free for the comet, only a few clouds low down
const NIGHT = light.festival;
// (the rim keeps its own rows of little ones, ROWS) the clouds of the film's night: torn ones overhead, heaps along the hills, blue-grey and lit by the comet
const CLOUDS = { fleece: 0, high: 0.06, deck: 0.3, cum: 0.6 };
// (one night, one sky: the same clouds stand over all its places. A place with fewer of them takes some away in a few pictures, in full view.
const hour = ([l, k], film, o = {}) => [{ ...l, ...o, film: { ...l.film, ...(film.fleeceTo ? {} : CLOUDS), fleeceTo: 2.6, fleeceAt: [0.5, 0.5], fleeceC: 0x3a5c84, ...film } }, k];
// the last of the evening goes out over the crater: an ember along the edge of the world, then violet, then the first dark
// (over the rim the sun that has gone still shines on the rows from below, longer than on anything else; they go out, and in the wood, where one hardly sees the sky, those of the night come)
const ROWS = { high: 0.06, fleeceTo: 0.785, fleeceAt: [0, 0.4] }, EMBER = [{ ...light.ember[0], con: 1.32, sat: 1.12, sun: { ...light.ember[0].sun, colour: 0xffaa88, k: 5.4 }, sky: 0xa69cc4, air: 0xceaca4, top: 0x40507e, film: { ...light.ember[0].film, ...ROWS, zen: 0x40507e, mid: 0xb494b0, hor: new THREE.Color(0xffdca2).multiplyScalar(1.12), lit: 0xffd09a, sh: 0x8c6274, sunE: 0.26, squeeze: 1.6, cum: 0, star: 0.10, fleece: 0.40, fleeceC: 0xe8b4b4 } }, light.ember[1]],
  // (the first look at it, as the film has it: the sun a hand above the clouds; the far wall and our own slope stand in gold, over the horizon pale yellow, then lilac, then a deep clear blue; only a few high streaks)
  GOLDEN = [{ ...light.ember[0], exposure: 1.13, con: 1.30, sat: 1.10, sun: { ...light.ember[0].sun, colour: 0xffc890, k: 6.2 }, sky: 0xc0b4c8, ground: 0x9a7c66, air: 0xe6c8a4, top: 0x2a5684, film: { ...light.ember[0].film, zen: 0x344b65, mid: 0xccaed0, hor: new THREE.Color(0xffe09a).multiplyScalar(1.22), lit: 0xffe0b8, sh: 0xa494b4, squeeze: 3.0, high: 0.05, cum: 0, star: 0.05, ...ROWS, fleece: 0.30, fleeceC: 0xe6dcf0 } }, light.ember[1]],
  VIOLET = hour(light.afterglow, { zen: 0x4c4e78, mid: 0x966e80, hor: new THREE.Color(0xffd092).multiplyScalar(1.12), lit: 0xffcf8c, sh: 0x8a5670, sunE: 0.26, squeeze: 1.62, cum: 0, star: 0.25, ...ROWS, fleece: 0.40, fleeceC: 0xd89ca6 }, { con: 1.34, sat: 1.12, sun: { ...light.afterglow[0].sun, colour: 0xffb48e, k: 5.0 }, sky: 0xa696be, ground: 0x64505c, air: 0xd2a88e, top: 0x4a4c7a }),
  LINE = hour(light.afterglow, { zen: 0x26325c, mid: 0x6a5c92, hor: 0xf0a084, lit: 0xc094a4, sh: 0x4c4872, squeeze: 1.7, cum: 0, star: 0.8, ...ROWS, fleece: 0.5, fleeceC: 0xb07c94 }, { con: 1.30, sat: 1.10, sun: { ...light.afterglow[0].sun, colour: 0xf0a08c, k: 4.0 }, sky: 0x8a90c2, ground: 0x4a465a, air: 0x74647e, top: 0x1c2a50 }),      // all that is left of it: a line along the edge of the world, the stars already over it
  FIRST = hour(NIGHT, { zen: 0x0b1a36, mid: 0x203c62, hor: 0x6e5266, lit: 0x5c74a4, sh: 0x182848, squeeze: 2.2, cum: 0, ...ROWS, fleece: 0.36, fleeceC: 0x5a6a9c }, { air: 0x34405e, top: 0x0e1a38, sky: 0x7f92cc, ground: 0x383c50, hemi: 0.66 }),
  BARE = [{ ...FIRST[0], film: { ...FIRST[0].film, fleece: 0 } }, FIRST[1]];
// (up on the rim the whole sky is open: more of its light comes down on grass and stones, and on the two who stand there)
const open = ([l, k], h = 1.55) => [{ ...l, hemi: l.hemi * h }, k];
const BLUE = hour(NIGHT, { zen: 0x0c1830, mid: 0x1c3450, hor: 0x44617e }, { air: 0x24384e, top: 0x141e34, sky: 0x8c9cc8 }),                                       // the way down: deep blue
  FEAST = hour(NIGHT, { zen: 0x0c162c, mid: 0x182d4a, hor: 0x3a5a78, lit: 0x6480a0, sh: 0x243850 }, { air: 0x202e48, top: 0x0e182c, sky: 0x98a0c8, ground: 0x7a5648, hemi: 0.46 }),      // the festival: a dark blue night, so that all the light is the lamps
  OUTAGE = hour(NIGHT, { zen: 0x0c161e, mid: 0x142a34, hor: 0x24444e, lit: 0x48666c, sh: 0x1c323a, fleeceC: 0x2c4c5c }, { air: 0x182c36, top: 0x0c161e, hemi: 0.42 }),              // no light anywhere: black and green
  ROADS = hour(NIGHT, { zen: 0x0c1830, mid: 0x1a3352, hor: 0x3f6880, lit: 0x6d8ea8, sh: 0x22384e }, { air: 0x20384c, top: 0x0e1a32, sky: 0x86a4d0, sat: 0.96 }),       // round the lake on the motorbike: dark, and the lamp in it
  DEEP = hour(NIGHT, { zen: 0x0e1a30, mid: 0x203854, hor: 0x4c6884, lit: 0x6c86a4, sh: 0x24384e }, { air: 0x2a3e56, top: 0x121c34, sky: 0x8c9cc8 }),       // round the bend: the blue gets heavier
  STILL = hour(light.hush, { zen: 0x0e1e3c, mid: 0x1e3e64, hor: 0x5088ae, lit: 0x86aac8, sh: 0x2a4a68 }, { air: 0x223f54, top: 0x0e1c34, sky: 0x88a8cc, sat: 0.98, con: 1.22, sun: { ...light.hush[0].sun, colour: 0xb4cce4, k: 1.8 } }),    // the lake: a clear deep blue, light over the far hills
  FACE = [{ ...STILL[0], sun: { ...light.hush[0].sun, colour: 0xa4e0ff, k: 3.2, x: 6, z: 30, y: 12 } }, STILL[1]],        // beside her: the comet itself is the lamp
  NEAR = [{ ...STILL[0], sun: light.hush[0].sun, sky: 0x9ca6b4, ground: 0x6c7684 }, { ...STILL[1], grade: 0.12, shadeK: 0.2 }],        // her hand before our eyes: the same cold, but one can see that it is skin
  UPHILL = hour(NIGHT, { zen: 0x0e192f, mid: 0x1a3250, hor: 0x426f92, lit: 0x6686a4, sh: 0x283e58 }, { air: 0x223a54, top: 0x101c30, sky: 0x86a0cc, ground: 0x3c4658 }),       // up with the others: the same blue night
  CLEARER = hour(NIGHT, { zen: 0x0c1a32, mid: 0x1c3e58, hor: 0x4e7a8c }, { air: 0x284a5c, top: 0x0e1c34 }),                                            // the bridge: clear
  EMPTY = hour(NIGHT, { zen: 0x0c162b, mid: 0x172c49, hor: 0x3a688c, lit: 0x5e7e9a, sh: 0x243a54 }, { air: 0x1e344c, top: 0x0e182c, sky: 0x7a9cd0, ground: 0x343e50, hemi: 0.62, sun: { ...light.festival[0].sun, colour: 0xa8c8f0, k: 1.6, y: 15 } }),      // the empty town: blue and dark, only the comet over it
  CLOSER = hour(NIGHT, { zen: 0x0e1a31, mid: 0x1b3552, hor: 0x44769a, lit: 0x6688a6, sh: 0x283f5a }, { air: 0x233c56, top: 0x101c30, sky: 0x80a0d4, ground: 0x384254, hemi: 0.70, sun: { ...light.festival[0].sun, colour: 0xa8ccf4, k: 2.1, y: 13 } }),      // it comes nearer: more of its light on the roofs and the woods
  LAST = hour(NIGHT, { zen: 0x141e3a, mid: 0x34466c, hor: 0x94747c, lit: 0xa8888c, sh: 0x3c4664, fleeceC: 0x747094 }, { air: 0x4a4a60, top: 0x1a2038, sky: 0x949cc8 }),
  BLAZE = hour(NIGHT, { zen: 0x141f54, mid: 0x3460a8, hor: 0x9cc0ec, lit: 0xdcecff, sh: 0x4a68a8, fleeceC: 0xdcecff }, { air: 0x5c80b8, top: 0x202e68, sky: 0x86a8f0, hemi: 0.3, sun: { ...light.festival[0].sun, colour: 0xd8ecff, k: 3.6, x: 9, z: 30, y: 9 } });      // and the light of the fall over all of it

// Up to the town hall: the film's own night, from which she steps into the red room. A deep blue sky, light blue along the hills; the comet is the
// lamp, and with every eighth beat it stands lower and shines stronger, the shadows of the trees longer (u: 0 .. 1)
// (LIT: a light nearly white against shadows of a deeper blue, and a bright edge on whatever stands against it: so stone, leaves and tiles keep their shape in one single colour of night)
const LIT = ([l, look], o) => [{ ...l, con: 1.24, sky: 0x6a80c0, ...o, sun: { ...l.sun, colour: 0xc0dcff, ...o.sun } }, { ...look, rimK: 1.3, rim: [0.55, 0.80, 1.05] }];
const nearer = (u) => LIT(hour(NIGHT, { zen: 0x0f1c34, mid: 0x1d3a5a, hor: 0x4c80a6, lit: 0x6c90b2, sh: 0x2a4460 }, { air: 0x223c54, top: 0x101e32, ground: 0x3a4458 }),
  { hemi: 0.42, sun: { k: 2.3 + 1.1 * u, line: 0.5, x: 30 * Math.cos(1.42), z: 30 * Math.sin(1.42), y: 15 - 7 * u } });

// By the lake the comet itself is the lamp, low behind what one looks at: it draws a cold edge along the rail, the tops of the trees and the side of the road.
// (az: where it stands there, as in COMET.keys; k: how strong; line: the line takes little of it: seen against so low a light its top would be white)
const byIt = ([l, look], az, k = 2.7, y = 8, rimK = 1.5) => [{ ...l, sun: { ...l.sun, colour: 0xa8e0ff, k, line: 0.5, x: 30 * Math.cos(az), z: 30 * Math.sin(az), y }, film: { ...l.film, sunC: 0xc4ecff, sunE: 0.11 } }, { ...look, rimK, rim: [0.55, 0.86, 1.1], moon: 0.9 }];

// where it stands in every place: over the way, a little to the right, so that the lake has it too
// The red piece goes to the town, seen from every place of this chapter: AIMS says for each where that is (from which beat, the point).
// The road round the lake is one road: from the far shore, the town over the water on the right, on round it until the town lies ahead
const AIMS = [[STREET, [0.93, 0.27]], [TOWN, [1.04, 0.27]]], aim = (b, C) => { if (C?.hit) AIMS.push([b, C.hit]); return C; };
const COMET = { to: AIMS, from: 14, split: SPLIT, hit: STRIKE - 1, gone: BLANK - 1, keys: [[14, 1.72, 0.30, 0.16], [57, 1.72, 0.30, 0.19], [69, 0.62, 0.24, 0.22], [78, 0.62, 0.22, 0.24], [90, 0.94, 0.17, 0.5], [116, 0.94, 0.3, 0.6], [124, 1.0, 0.31, 0.65], [132.5, 0.16, 0.3, 0.72], [136, 0.16, 0.3, 0.74], [145, 0.72, 0.27, 0.8], [151, 0.86, 0.17, 0.85], [172, 0.84, 0.19, 1.0], [176.5, 1.04, 0.40, 1.75], [180, 1.04, 0.40, 1.8], [184, 0.965, 0.36, 1.85], [187, 0.95, 0.35, 1.85], [196, 0.80, 0.32, 1.5], [201, 0.80, 0.32, 1.4], [207.5, 2.05, 0.27, 1.35], [215, 2.05, 0.27, 1.35], [224, 3.02, 0.25, 1.4], [229, 3.02, 0.25, 1.4], [236, 2.86, 0.2, 1.4], [238.5, 2.86, 0.2, 1.4], [245.6, 1.45, 0.27, 1.4], [258, 1.5, 0.28, 1.35], [266, 0.90, 0.30, 1.25], [289.4, 0.95, 0.33, 1.3], [298.4, 2.5, 0.27, 1.35], [300, 2.5, 0.27, 1.35], [304, 2.2, 0.27, 1.35], [312, 0.85, 0.36, 1.35], [322, 0.95, 0.34, 1.35], [334, 0.95, 0.33, 1.4], [358, 0.88, 0.32, 1.5], [408, 0.84, 0.31, 1.55], [414, 0.86, 0.25, 1.55], [440, 0.96, 0.24, 1.6], [450, 1.02, 0.27, 1.65], [456, 1.06, 0.34, 1.7]] };

// one sees further than a place is long: its road goes on before and behind it
const further = (W, a, b, a1, b1, o) => { if (a !== null) way(W, a, a1, o); if (b !== null) way(W, b1, b, o); };

// what throws no shadow here: at night nobody misses the shadow of a wire or a rail, and it costs as much as the thing itself
const unlit = (W, names) => { const i = W.places.indexOf(W.cur); for (const o of W.root.children) if (o.userData.place === i && names.test(o.name)) o.traverse(m => { m.castShadow = false; }); };

// where the camera is low, even a small thing at the edge can stand before the way: of those with this name the few that do go down
function clearView(W, name, b0, b1, hw = 1.5, H = 1.7) {
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), a = posAt(b0), z = posAt(b1), from = a.x + a.z, to = z.x + z.z;
  const all = [], kinds = new Set(); W.root.traverse(o => { if (o.isInstancedMesh) { all.push(o); if (o.userData.hard?.name === name || o.name === name) kinds.add(o.geometry); } });
  all.forEach(o => { if (!kinds.has(o.geometry)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); p.add(o.position); if (p.x + p.z < from || p.x + p.z > to || W.clear(p.x, p.z, { hw: s.x * hw, H: s.x * H, y: p.y })) continue; p.y -= 60; o.setMatrixAt(i, M.compose(p.sub(o.position), q, s)); } });
}

// over the dark half of the town the substation burns, on the hill above her lane: seen when the camera looks back
function burning(W, S, b0, b1, lake) {
  const p = S.F.rigid(-300, -58), f = blaze(W, { x: p.x, y: S.F.h(p.x, p.z) + 13, z: p.z, from: b0, to: b1 + 1, size: 120, wind: [-0.35, -0.35] }); reflects(W, f.meshes, b0, b1 + 1, lake);
}

// it breaks in two: within two beats everybody out there stops, one after the other, and looks up at it (folk.js)
const SEEN = { at: [SPLIT, SPLIT + 2], way: 0.96 };
// the crossroads where the festival breaks up: all of them stand in the road with their heads back and their telephones up, only she runs
function gazers(W, b0, b1, { seed = 41, turned = 0.5, wide = 5.9, does = ['photo', 'stand', 'photo', 'turn', 'sky', 'stand'] } = {}) {
  const L = midline(b0 - 2, b1 + 2, { w: 5 }), r = rng(seed), P = [], there = whoIsThere(W);
  for (let i = 0; i < 900 && P.length < 46; i++) { const b = b0 + (b1 - b0) * r(), q = L.bank(b, (r() < 0.5 ? -1 : 1) * (2.6 + (wide - 2.6) * r())); if (W.gap(q.x, q.z) < 2.5 || [...there, ...P].some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < 1.35) || (W.taken || []).some(t => t.place === W.cur && Math.hypot(t.x - q.x, t.z - q.z) < 1 + Math.max(t.hw, t.hd)) || !W.clear(q.x, q.z, { hw: 0.7, H: 3.1 })) continue; P.push([q.x, q.z, q.ry + turned * (r() - 0.5) + (r() < 0.12 ? 2 : 0), 0]); }
  crowd(W, P, { seed: 12, wear: 'festival', do: does, up: SEEN }); posts(W, P);
}

// from here on she carries it closed in her hand: a little warmth that goes with her
const warm = (o) => { const g = glow(0xffa860, 0.5, 0.9); g.position.set(-0.28, 0.98, 0.16); g.name = 'what she holds'; o.add(g); return o; };

// she, all along the way: beside the line and a little before it, never behind the camera
const her = (W, L, b0, b1, o) => runs(W, L, b0, b1, { ...o, o: mitsuha({ look: 'night', pose: 'run' }) });

// they are as solid as anybody
const theyStand = (W, who, o) => W.solids.add(stand(W, who, o), W.cur, { fix: true });

// One lamp lights another: whoever lives there is on the way up by now, one family after another, with a paper lantern or two. They run as people run, so the line comes up with one after another and
// leaves them behind; those ahead are a string of lights along the road. From place to place they are the same ones, and they make way for her (folkroad.js)
// (while a percent sign beside the road is read, nobody runs over it or between it and the lens: to them that bit of ground is taken, and they pass on the other side)
//   at, first: at this beat the first of them are so many beats ahead of the line;  lit: from this beat on the lanterns come on, the nearest first (without it they all burn)
const HOMES = [['yukataF', 'kidYukata'], ['summerM', 'oldF'], ['yukataM', 'summerF', 'kidM'], ['casualF'], ['oldM', 'summerF'], ['casualM', 'yukataF', 'kidF'], ['yukataM'], ['casualF', 'summerM']];
const kept = (b0, b1) => signsBy(b0, b1).flatMap(({ b, at }) => {
  const L = []; for (let f = -7; f <= 3; f += 2) for (let r = -3; r <= 3; r += 2) L.push(at(f, r)); return L.map(q => ({ userData: { where: (t) => t > b - 4 && t < b + 0.8 ? q : null } }));
});
function* goingUp(W, b0, b1, { at = b0, first = 6, every = 1.35, last = 13, lit = null, edge = 2.9, H, her } = {}) {
  const F = alongRoad(W, Math.min(at, b0) - 6, b1 + 14, { edge, H, others: [her, ...kept(b0, b1)] });
  for (let k = 0; ; k++) { const r = rng(23 + 7 * k), lead = first + every * (k + 0.7 * (r() - 0.5)); if (lead - 0.37 * (b1 - at) > last) break; if (lead - 0.37 * (b0 - at) < -1) continue;
    let head = null; HOMES[k % HOMES.length].forEach((who, i) => { const back = 0.36 * i + 0.12 * r(), out = 0.9 + (i % 2 ? 1.2 : 0) + 0.4 * r(), size = LIFE * (0.96 + 0.08 * r()), lamp = i === 0 || (i === 1 && !/^kid/.test(who) && r() < 0.4); if (i && !head) return;      // (a child is there with somebody or not at all)
      const one = F.add(person({ who, pose: lamp ? 'run' : 'jog', seed: 3 + 5 * k + i, lacks: ['ears', 'mask'] }), { at, lead: lead - back, side: k % 2 ? 1 : -1, from: b0 - 2.2, to: b1 + 2.2, out, size, beside: head, name: 'they go up' }); if (one && lamp) lantern(W, one, lit === null ? {} : { from: lit + every * k }); head ||= one; }); yield; }
}

// they left in a hurry: paper lanterns lie along the edges of the lane, most of them trodden flat; a few somebody let fall still burn, with
// a little light round them; others stand where they were put down, leaning on the rail. L: the lane as the town laid it out, in its own
// beats, the rail RAIL metres from its middle. Beside every pole a way stays free for whoever runs there
const RAIL = 7.1;
function fallen(W, L, b0, b1) {
  [b0, b1] = [b0, b1].map(b => { const p = posAt(b); return L.loc(p.x, p.z).b; });
  const r = rng(19), c = new THREE.Color(), n = new THREE.Object3D(), rail = [], flat = [], burn = [], stand = W.root.children.filter(o => o.userData.place === W.places.indexOf(W.cur) && /lanternPole|stall|steps of/.test(o.name)), off = (list, q, d) => list.every(p => Math.hypot(p.x - q.x, p.z - q.z) > d);
  const room = (q) => W.gap(q.x, q.z) > 2.3 && stand.every(o => Math.hypot(o.position.x - q.x, o.position.z - q.z) > (o.name === 'stall' ? 3 : /steps/.test(o.name) ? 6 : 2)) && off([...rail, ...flat, ...burn], q, 1.5);
  for (let b = b0 + 1; b < b1;) { const q = L.bank(b, RAIL - 0.38); if (W.gap(q.x, q.z) > 2.4 && off(stand.map(o => o.position), q, 1.1)) { rail.push(q); b += 1.4 + 2.6 * r(); } else b += 0.2; }
  for (let i = 0; i < 400 && flat.length < 26; i++) { const q = L.bank(b0 - 2 + r() * (b1 - b0 + 4), r() < 0.55 ? -4 - 3 * r() ** 0.6 : 4 + 2.4 * r() ** 0.6); if (room(q)) flat.push(q); }
  for (let i = 0; i < 400 && burn.length < 11; i++) { const q = L.bank(b0 + (i % 11) * (b1 - b0) / 10 + 2 * (r() - 0.5), (r() < 0.5 ? -1 : 1) * (4 + 2.3 * r())); if (room(q)) burn.push(q); }
  // the paper body with its ribs, the two black rings, a wire to hold it by; `lies`: on its side, along x
  const model = (h, lies = 0) => { const k = new Kit(6), P = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = Math.sin(Math.PI * (0.14 + 0.72 * t)); P.push(new THREE.Vector2(0.36 * a + 0.012 * (i % 2), (t - 0.5) * h)); }
    k.at(0, 0, 0, { rz: lies * Math.PI / 2 }, k => { k.add(new THREE.LatheGeometry(P, 18), 0xffffff, PAINT, 0, 0, 0, { tint: (x, y) => Math.round((y / h + 0.5) * 24) % 2 ? 1 : 0.72 }); for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 14), 0x1c1a20, PAINT, 0, s * h * 0.5, 0); k.add(new THREE.TorusGeometry(0.15, 0.012, 5, 14, Math.PI), 0x1c1a20, METAL, 0, h * 0.5, 0); }); return craft(k.geo(0)); };
  const PAPER = [0xd0523e, 0xf2e4cc, 0xe0954c, 0xf2e4cc], set = (o, list, put, name, { tints = PAPER, shade = true } = {}) => { o.updateMatrixWorld(true); const all = []; o.traverse(m => { if (!m.isMesh) return; const im = new THREE.InstancedMesh(m.geometry, m.material, list.length); list.forEach((q, i) => { put(q, i, n); n.updateMatrix(); im.setMatrixAt(i, n.matrix); im.setColorAt(i, c.set(tints[i % tints.length])); }); im.name = name; im.castShadow = shade; im.renderOrder = m.renderOrder; im.computeBoundingSphere(); W.add(im); all.push(im); }); return all; };
  hard(W, set(model(0.8, 1), flat, (q, i, n) => { n.position.set(q.x, 0.075, q.z); n.rotation.set(0.10 * (r() - 0.5), r() * 6, 0.14 * (r() - 0.5)); n.scale.set(0.9 + 0.2 * r(), 0.16 + 0.10 * r(), 1.15 + 0.2 * r()); }, 'lanterns on the ground'));
  { const o = handLantern(), pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff8a3c, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.geometry = o.geometry.clone().rotateZ(Math.PI / 2).translate(-0.21, 0, 0); pool.renderOrder = 5;
    hard(W, set(o, burn, (q, i, n) => { n.position.set(q.x, 0.21, q.z); n.rotation.set(2 * r() - 1, r() * 6, 0.3 * (r() - 0.5), 'YZX'); n.scale.setScalar(LIFE); }, 'lanterns still burning', { tints: [0xffffff], shade: false })); set(pool, burn, (q, i, n) => { n.position.set(q.x, 0.022, q.z); n.rotation.set(0, 0, 0); n.scale.setScalar(3.4); }, 'light round a lantern', { tints: [0xffffff], shade: false }); for (const q of burn) W.lamp(q.x, q.z, { colour: 0xff9a4c, reach: 4, k: 2.2, on: true }); }
  hard(W, set(model(0.74), rail, (q, i, n) => { n.position.set(q.x, 0.42, q.z); n.rotation.set(0, q.ry + 0.4 * (r() - 0.5), 0.22); n.scale.setScalar(0.95); }, 'lanterns by the rail', { shade: false }));
}

// forest.js measures the way in steps from where it begins: the same by this song's beats
const inBeats = (L, b0) => ({ mid: (b) => L.mid((b - b0) / K), bank: (b, r) => L.bank((b - b0) / K, r), loc: (x, z) => { const q = L.loc(x, z); return { ...q, b: b0 + q.b * K }; }, off: L.off });

// bushes out of the way of whoever walks there
const mown = (list, free) => { const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), k = new THREE.Vector3(); for (const o of list) o.traverse(i => { if (!i.isInstancedMesh || !/bush/i.test(i.name + o.name)) return; for (let j = 0; j < i.count; j++) { i.getMatrixAt(j, m); m.decompose(p, q, k); if (!free(p.x + o.position.x * (i !== o), p.z + o.position.z * (i !== o), 1.1 * k.x)) i.setMatrixAt(j, m.compose(p, q, k.setScalar(0.0001))); } i.instanceMatrix.needsUpdate = true; }); };

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...open(GOLDEN, 1.2)], [11, ...open(GOLDEN, 1.2)], [20, ...open(EMBER, 0.95)], [30, ...open(VIOLET, 1.0)], [42, ...open(VIOLET, 1.0)], [54, ...open(LINE, 1.1)], [62, ...open(LINE, 1.1)], [69, ...open(FIRST, 1.2)], [77, ...FIRST]],
    *build(W) { const { lay, surge } = crest('dusk'), R = yield* rim(W, -4, DOWN + 2, { tree: 33, lay, haze: 1, sea: { high: 7, heads: 0.35 }, meadow: [0x929c80, 0x4a6a5e] }); surge(W, R, { heads: [17, 10, 17, 0], lean: [10, 20] }); W.each((b) => { const k = 0.15 + 0.85 * smooth((b - 59) / 9); for (const o of R.skyline) if (o.userData.comet !== undefined) o.userData.comet = k; });      // (the comet is small yet: the clouds keep the last of the sun until one looks at it)
      alone(W, R); clearView(W, 'stones at the edge', 2, DOWN); further(W, null, DOWN + 6, 0, DOWN + 3, { kind: 'rock', tint: 0xe2d6c4 }); } },
  { id: 'wood', from: DOWN, keys: [[DOWN, ...FIRST], [DOWN + 4, ...BARE], [DOWN + 8, ...BLUE]],
    *build(W) { const n = W.root.children.length, S = yield* forest(W, DOWN + 1, ROAD + 3, { seed: 5, town: true, clear: [111, 117] }); S.L = inBeats(S.L, DOWN + 1); lean(W.root.children.slice(n), S.H); const she = runs(W, S.L, 86, 108, { r: 4.8, back: -1, gain: 4.5, H: S.H }), her = Array.from({ length: 90 }, (_, i) => she?.userData.where(86.05 + i * 0.244)).filter(Boolean), free = (x, z, r) => her.every(p => Math.hypot(p.x - x, p.z - z) > r + 0.8); mown(W.root.children.slice(n), free); fernFloor(W, S, DOWN, ROAD + 2, { n: 24, from: 4.4, to: 15, free }); further(W, DOWN - 2, null, DOWN + 1, 0, { kind: 'earth', glow: 0.2 }); } },
  { id: 'road', from: ROAD, keys: [[ROAD, ...ROADS]],
    *build(W) { const C = yield* lakeroad(W, ROAD, IN, { lake: -1, wall: true, seed: 11, more: [4, 27], at: { round: -45, vale: { wat: { windy: 0.09, stars: 1.7 } } } }); rides(W, C.L, ROAD + 1, IN, { r: -3.2, ahead: 2.4, room: 1.5, H: C.H }); } },
  { id: 'feast', from: IN, glow: { lamp: (b) => (b < CUT ? 1 : 0) }, keys: [[IN, ...FEAST], [CUT - 0.3, ...FEAST], [CUT + 0.8, ...OUTAGE]],
    *build(W) { yield* feast(W, IN, STREET + 1, { cut: CUT }); further(W, IN - 2.5, STREET + 6, IN - 1, STREET + 2, { kind: 'stone', glow: 0.14, tint: 0x8a7f74 }); } },
  { id: 'lane', from: STREET, glow: { lamp: 0, open: 0.5, lift: 1.3 }, keys: [[STREET, ...OUTAGE]],
    *build(W) { yield* town(W, STREET, OUT + 2, { time: 'festival', out: 'already', up: SEEN }); thin(W); both(W); clearView(W, 'people', STREET, OUT, 0.3, 1.8); gazers(W, 177, 192, { seed: 50, turned: 3, wide: 6.5, does: ['talk', 'film', 'stand', 'film', 'talk', 'turn', 'film'] }); gazers(W, 193, OUT + 1); her(W, null, 192, 205.95, { r: 3.8, road: 4, back: 0.6, gain: 4 }); further(W, STREET - 2.5, OUT + 6, STREET, OUT + 2, { kind: 'asphalt', glow: 0.16 }); } },
  // the first chorus: she runs along the lake, the comet in two over her, and beside the road they still take pictures of it. First
  // right beside her, then from high up, looking back at all of it, then down before her: she comes at us with the comet behind her
  { id: 'shore', from: OUT, early: 1, inward: true, keys: [[OUT, ...byIt(CLEARER, 2.05)], [214, ...byIt(CLEARER, 2.05)], [223, ...byIt(CLEARER, 3.05)], [230, ...byIt(CLEARER, 3.05)], [239, ...byIt(DEEP, 2.85)]],
    *build(W) { const S = aim(OUT, yield* lakeroad(W, OUT, BOATS, { lake: 1, wall: false, town: -1e9, folk: [OUT + 12, BOATS - 8, 3.1], lane: 4.2, more: [28, 7], seed: 11, at: { round: -56 } })); burning(W, S, OUT, BOATS, -9); her(W, S.L, OUT - 0.65, BOATS, { r: 4.2, back: 0.5, gain: 2.5, H: S.H }); } },
  { id: 'boats', from: BOATS, keys: [[BOATS, ...byIt(DEEP, 2.0, 2, 8, 0.45)], [251, ...byIt(DEEP, 1.75, 2, 8, 0.45)], [LAKE, ...byIt(DEEP, 1.75, 2, 8, 0.45)]], *build(W) { const S = aim(BOATS, yield* boats(W, BOATS, LAKE, { at: { round: 90 } })); her(W, S.L, BOATS - 0.65, LAKE, { r: 4, back: 1, gain: 4, H: S.H }); } },
  { id: 'lakeside', from: LAKE, early: 1, inward: true, glow: { open: 0.55, lift: 1.4 }, keys: [[LAKE, ...STILL]],
    *build(W) { const S = aim(LAKE, yield* lakeside(W, LAKE, HAND + 2, { at: { round: 118 } })); cracked(W, FALL + 0.4, 8.5); trips(W, S.L, LAKE - 1, TRIP, { H: S.H }); } },
  // nothing but her hand on the broken road; the line runs into it
  { id: 'palm', from: HAND, keys: [[HAND, ...NEAR]], *build(W) { yield* inhand(W, HAND, AWAY, { signs: SIGNS }); } },
  // up again: back out of the hand to behind her, then beside her face, and the comet lights the half of it that is turned to the lake
  { id: 'again', from: AWAY, glow: { open: 0.5, lift: 1.35 }, keys: [[AWAY, ...STILL], [289, ...STILL], [296, ...FACE]],
    *build(W) { const S = aim(AWAY, yield* lakeside(W, AWAY, ON, { at: { round: 138 }, seed: 8, bay: [293, ON + 1] })); her(W, S.L, 282, ON + 1, { r: -3.6, road: 3.4, back: -1, gain: 2.2, H: S.H }); } },
  // no light in any house: with every tap one comes on, and those who live there go up with her. The last piece of it is the steepest
  { id: 'hamlet', from: ON - 1, keys: [[ON - 1, ...byIt(CLEARER, 2.2, 2.2, 9)], [305, ...byIt(CLEARER, 2.2, 2.2, 9)], [313, ...CLEARER]], *build(W) { const S = aim(ON, yield* hamlet(W, ON, STEEP, { seed: 4, at: { round: 160 } })), h = her(W, S.L, ON - 0.92, STEEP, { r: 3.6, road: 2.9, back: 2, gain: 4, H: S.H }); yield* goingUp(W, ON, STEEP, { lit: ON + 9, H: S.H, her: h }); } },
  { id: 'steep', from: STEEP, keys: [[STEEP, ...LIT(UPHILL, { hemi: 0.44, sun: { k: 3.2 } })]], *build(W) { const S = aim(STEEP, yield* hamlet(W, STEEP, TOWN, { seed: 9, steep: 9, top: TOWN + 22, at: { round: 172 } })), h = her(W, S.L, STEEP + 0.4, TOWN, { r: 3.6, road: 2.9, back: 1, gain: 4, H: S.H }); yield* goingUp(W, STEEP, TOWN, { at: ON, last: 17, lit: ON + 9, H: S.H, her: h }); } },
  { id: 'town', from: TOWN, glow: { open: 0.6, lift: 1.25 }, keys: [[TOWN, ...LIT(EMPTY, { hemi: 0.46, sun: { k: 2.8 } })], [372, ...LIT(EMPTY, { hemi: 0.46, sun: { k: 2.8 } })], [398, ...LIT(CLOSER, { hemi: 0.46, sun: { k: 3.2 } })]],
    *build(W) { const T = yield* town(W, TOWN, SQUARE + 2, { time: 'festival', out: 'already', people: false, lake: 385, office: false }); thin(W); unlit(W, /utilityPole|road rail/); both(W); fallen(W, T.L, TOWN, SQUARE); { const her = runs(W, null, 379, 396, { r: 4.2, road: 4, back: -0.5, gain: 7 }); yield* goingUp(W, TOWN, SQUARE, { at: 372, first: 5, last: 15, edge: 4, her }); } further(W, TOWN - 2.5, SQUARE + 6, TOWN, SQUARE + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'square', from: SQUARE, glow: { open: 0.45, lift: 1.45 }, keys: [[SQUARE, ...nearer(0)], ...[416, 424, 432, 440, 448].flatMap((b, i) => [[b - 1, ...nearer(i / 5)], [b + 1.5, ...nearer((i + 1) / 5)]]), [FROM - 0.01, ...nearer(1)], [STRIKE - 0.3, ...LAST], [STRIKE + 0.3, ...BLAZE]],
    *build(W) { const S = aim(SQUARE, yield* square(W, SQUARE, DOOR, { open: 450, stop: FROM, at: { s: 78, r: -62, up: 14, bear: 102, warm: false } })); { const L = midline(SQUARE, DOOR, { w: 5 }), m = L.mid(FROM + 9.7), door = (S.hall.updateMatrixWorld(), S.hall.localToWorld(new THREE.Vector3(1.1, 0, 2.4))), run = her(W, L, SQUARE + 1.5, THERE, { r: 3.4, back: 2, gain: FROM + 9.7 - THERE, end: { x: door.x, z: door.z, from: FROM + 3.5 } }), q = run?.userData.where(THERE - 0.01) ?? m, o = mitsuha({ look: 'night', pose: 'reach' }); o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: Math.atan2(m.dx, m.dz) }); W.each((b) => { o.visible = b >= THERE; }); }
      strike(W, { at: STRIKE - 0.2, till: OVER + 2, change: BLANK, stay: true, x: S.hit[0], z: S.hit[2], y: S.F.h(S.hit[0], S.hit[2]), R: 250 }); } },
];
PLACES.bake = BAKE;
// one comet and one moon over all of it, whichever place is built first (?only= builds a few)
for (const q of PLACES) { const own = q.build; q.build = function* (W) { if (!W.skyIsUp) { W.skyIsUp = true; night(W, COMET); shards(W, SPLIT); moon(W, { come: 50, gone: 80, head: [0.98, 0.17] }); } yield* own(W); }; }
