import * as THREE from 'three';
import { BAKE } from './bake.js';
import { light } from 'places/lights.js';
import { templeLane } from 'places/templelane.js';
import { shintoshin, SNOWNIGHT } from 'places/shintoshin.js';
import { shibuya } from 'places/shibuya.js';
import { exit } from 'places/exits.js';
import { STATIONSPRING } from 'places/sendagaya.js';
import { town } from 'places/town.js';
import { flat } from './flat.js';
import { packed, ENTRY } from './packed.js';
import { offices, AVENUELIGHT } from './offices.js';
import { blossom } from './blossom.js';
import { concourse, MORNING, SUNWARD } from './concourse.js';
import { trains } from 'places/cars.js';
import { cutting, APRIL } from 'places/cutting.js';
import { READING } from './library.js';
import { album } from './album.js';
import { TWO } from './two.js';
import { lens } from './sky.js';
import { carriage, aboard, RIDE, ARRIVE, CROWD } from './carriage.js';
import { tie } from './tie.js';
import { way } from 'places/way.js';
import { PALE } from './pale.js';
import { STOP, START } from 'engine/path.js';
// before the day has any colour: a high even grey over the city, a cold light in the rooms
const [N, NF] = light.winter, grey = [{ ...N, con: 1.2, sat: 0.95, exposure: 1.06, sun: { colour: 0xd6e2f2, k: 2.4, x: -18, z: 24, y: 22 }, sky: 0xa8bede, ground: 0x6c7484, hemi: 1.0, air: 0xb4c4d8, top: 0x7690b4, fog: [130, 640], film: { ...N.film, zen: 0x5c7eac, mid: 0x8fabcc, hor: 0xd9dfe6, lit: 0xdfe6ee, sh: 0x8c9cb8, sunC: 0xf2ece0, sunE: 0.12, cum: 0.1, high: 0.5, deck: 0.35, flare: 0 } }, { ...NF, cloud: 0, leak: 0 }];
// his room, before the day has any colour: the shade is blue, the first sun comes in low by the window (24 degrees up, a little from the right)
const early = [{ ...grey[0], con: 1.22, exposure: 1.05, sun: { colour: 0xffe9cc, k: 4.2, ...((a = 53.77 * Math.PI / 180, t = 20 * Math.PI / 180) => { const u = -Math.sin(t), s = Math.cos(t), y = Math.tan(24 * Math.PI / 180); return { x: 30 * (u * Math.sin(a) - s * Math.cos(a)), z: 30 * (u * Math.cos(a) + s * Math.sin(a)), y: 30 * y }; })() }, hemi: 0.95, sky: 0xa6bcdc, ground: 0x7c7f8c }, grey[1]];
// a bright cool noon between walls of glass; spring over the old moat; the hall of a station, warm and even
const [D0, DF] = light.noon, glassy = [{ ...D0, sat: 0.98, con: 1.34, sun: { colour: 0xfdf6ea, k: 4.2, x: 34, z: -6, y: 34 }, film: { ...D0.film, zen: 0x2f6cbc, mid: 0x74aee0, cum: 0.7, high: 0.6 } }, { ...DF, cloud: 0.3 }], clear = [{ ...D0, sat: 1.12, sun: { colour: 0xfff0d8, k: 4.4, x: 30, z: -10, y: 26 }, film: { ...D0.film, zen: 0x2a78d0, mid: 0x6cb8ea, hor: 0xd4eef6, cum: 0.8, high: 0.5 } }, { ...DF, cloud: 0.3 }], bay = [{ ...clear[0], film: { ...clear[0].film, zen: 0x3a9cc8, mid: 0x74c4da, hor: 0xc4eaee, cum: 0, high: 0.2 } }, clear[1]], inside = [{ ...clear[0], con: 1.2, sun: { colour: 0xfff0d8, k: 2.6, x: 26, z: -12, y: 34 }, hemi: 1.05, sky: 0xe4ebf0, ground: 0xa89c8c }, { ...DF, cloud: 0 }];

// the morning after the snow comes up in the wall of glass: the blue hour, then the sun, at its own azimuth, so that it climbs in the panes to where the day has it
const [A0, AF] = AVENUELIGHT, risen = (el, colour, k, line) => { const a = Math.atan2(A0.sun.z, A0.sun.x), h = el * Math.PI / 180, c = Math.cos(h) * 42; return { colour, k, line, x: Math.cos(a) * c, z: Math.sin(a) * c, y: Math.sin(h) * 42 }; };
const BLUEHOUR = [{ ...A0, sat: 1.04, con: 1.14, exposure: 1.02, bloom: 0.9, sun: risen(6, 0xe0a0a0, 1.2, 4), sky: 0x8296c4, ground: 0x6a6270, hemi: 1.05, air: 0x9a92a8, film: { ...A0.film, zen: 0x20365f, mid: 0x5b6b98, hor: 0xe2a88e, lit: 0xd08c8c, sh: 0x434c78, sunC: 0xffb48c, sunE: 0.03, disc: 0, cum: 0.28, high: 0.6, flare: 0 } }, { ...AF, cloud: 0, shade: [0.90, 0.95, 1.08], lift: 0.2 }];
const SUNRISE = [{ ...A0, sat: 1.1, con: 1.18, exposure: 1.04, bloom: 0.9, sun: risen(12, 0xffb07a, 3.8, 4.4), sky: 0xa4b2de, ground: 0x8a6c70, hemi: 1.2, air: 0xe8b6a0, film: { ...A0.film, zen: 0x274478, mid: 0x7d86b4, hor: 0xffc59a, lit: 0xffb48c, litK: 1.05, sh: 0x5c5f92, sunC: 0xffc48c, sunE: 0.1, cum: 0.395, high: 0.7, flare: 0.5 } }, { ...AF, cloud: 0 }];

// the town that is no more, in the last light: gold on the tops of the clouds, their feet already blue
const [V0, VF] = light.evening, lastLight = [{ ...V0, film: { ...V0.film, zen: 0x183254, mid: 0x58768e, lit: 0xffcca4, litK: 1, sh: 0x34456a, squeeze: 1.7, high: 0.34 } }, VF];
// the end of that afternoon: the sun low over the city, exactly between the two of them
const [H, HF] = light.home, last = [{ ...H, con: 1.22, exposure: 1.12, sky: 0xa2b0e4, ground: 0x8a92aa, hemi: 0.72, sun: { colour: 0xffe6c4, k: 6.0, line: 3, x: -8, z: -30, y: 27 }, film: { ...H.film, hor: 0xffe6c8, sunC: 0xffe2b0, flare: 0.5 } }, { ...HF, shade: [0.87, 0.90, 1.09], shadeK: 0.8 }];

// two places meet in the middle of a street: the way goes on past the seam on both sides of it, so that it never ends in the picture
const on = (W, b0, b1) => { if (b0 > START) way(W, b0 - 2.5, b0, { kind: 'city', y: 0.03 }); if (b1 < STOP) way(W, b1, b1 + 6, { kind: 'city', y: 0.03 }); };

// ---------------------------------------------------------------- what the film's own stills show (project files, your-name/film)
// a word put into a shader somebody else wrote: `end`, right before the colour goes out. The key says so, or two materials would share one program
const reword = (m, key, change) => { if (!m || m.userData.reworded) return; m.userData.reworded = true; const was = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = change(s.fragmentShader); }; m.customProgramCacheKey = () => k + '|' + key; m.needsUpdate = true; };
const each = (o) => o.isMesh ? [].concat(o.material) : [];
// the line through the cutting: no rape in flower beside it, only the yellow green of young leaves
const leafy = (W) => W.scene.traverse((o) => { if (o.name === 'rape blossom' || o.name === 'flowers going by') for (const m of each(o)) reword(m, 'leafy', (f) => f.replace('#include <opaque_fragment>', '{ float y = smoothstep(0.0, 0.5, min(outgoingLight.r, outgoingLight.g) - outgoingLight.b); outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.3, 0.6, 0.1)) * vec3(1.0, 1.02, 0.34) * 0.66, y); }\n#include <opaque_fragment>')); });
// the last street is dry
const dry = (W) => W.scene.traverse((o) => { for (const m of each(o)) if (/temple lane/.test(m.customProgramCacheKey?.() || '')) reword(m, 'dry', (f) => f.replace('if (pudK + dampK > 0.01)', 'if (false)').replace('pudK = smoothstep(0.40, 0.44, q) * ok; dampK = smoothstep(0.16, 0.42, q) * ok;', '')); });
// the shade of a house that no picture shows: it lies over the stairs from below on the left to above on the right, stepped like roofs. Drawn on the stairs ([to the left, up the hill]),
// then carried toward the sun of the last light, so that it falls just there
const up1 = (i) => Math.max(0, i * 0.645), LYING = [[6, -2], [6, 0], [4.3, 1.2], [2.7, 3], [2.7, 4.2], [1.0, 6.2], [1.0, 7.8], [-1.1, 10.2], [-1.1, 11.8], [-3.0, 14.6], [-4.6, 15.8], [-4.6, 0], [-4.6, -2]].map(([l, i]) => [l, i, up1(i)]);
const houseShade = (W, hill, sun) => { const at = LYING.map(([l, i, y]) => { const q = hill.up(i, l); return new THREE.Vector3(q.x, y, q.z); }), d = new THREE.Vector3(sun.x, sun.y, sun.z).normalize().multiplyScalar(16), P = at.map((v) => v.add(d)), T = THREE.ShapeUtils.triangulateShape(LYING.map(([l, i]) => new THREE.Vector2(l, i)), []);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((v) => [v.x, v.y, v.z]), 3)); g.setIndex(T.flat()); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); o.castShadow = true; o.name = 'the shade of a house'; W.add(o, 0, 0); return o; };

// the line seen from above lies in the gold of an early sun, with haze in it (the still of the yellow train)
const [G, GF] = aboard(APRIL), GOLDEN = [{ ...G, sat: 1.06, exposure: 1.06, bloom: 0.5, sun: { ...G.sun, colour: 0xffd48c, k: 6.6 }, sky: 0xb4b0d4, ground: 0xb49a6c, air: 0xf6e4b8, top: 0xd8d0b0, fog: [50, 420] }, { ...GF, shade: [0.96, 0.90, 1.0], leak: 0.22, leakC: 0xffe2a0 }];

export const PLACES = [
  // years later. A morning in his room, and the train he takes to be asked again why he wants the job
  { id: 'flat', from: START, keys: [[START, ...PALE], [START + 2.5, ...early]], *build(W) { TWO.flat(W, { ...yield* flat(W, START, ENTRY.open), gone: ENTRY.stop }); } },      // (he is there until the train has come in before him)
  { id: 'packed', from: ENTRY.open, early: 0.24, glow: { open: 0.5, lift: 1.3 }, seam: 0, frontColour: 0, keys: [[ENTRY.open, ...CROWD]], *build(W) { yield* packed(W, ENTRY.open, -1); } },      // (no light at this front: it goes through the whole side of the train at one stroke, and that was a white flash)
  // snow: two umbrellas pass each other on the long footbridge, both slow down, neither turns round in time
  { id: 'bridge', from: -1, early: true, keys: [[-1, ...grey], [0.7, ...SNOWNIGHT]], *build(W) { TWO.bridge(W, yield* shintoshin(W, -1, 28), 13); } },
  { id: 'offices', from: 28, early: true, keys: [[28, ...BLUEHOUR], [29, ...SUNRISE], [29.3, ...SUNRISE], [31.5, ...AVENUELIGHT]], *build(W) { yield* offices(W, 28, 48); } },
  { id: 'shibuya', from: 48, early: true, glow: { open: 0.55, lift: 1.2 }, keys: [[48, ...light.crossing]], *build(W) { TWO.shibuya(W, yield* shibuya(W, 48, 72, { time: 'day', cross: 0.5 })); way(W, 72, 75, { kind: 'city', y: 0.03 }); } },      // (the way goes on past the end: the books come from the far end of the street, and until they are here one still sees the next corners)
  { id: 'papers', from: 72, early: true, inward: true, soil: 0x74665c, keys: [[72, ...READING], [87, ...READING]], *build(W) { TWO.album(W, yield* album(W, 72, 90)); } },
  // he goes into the pictures: the town as it was, and at every tap another light in it
  { id: 'town', from: 90, early: true, inward: true, glow: { open: 0.6, lift: 1.2 }, soil: 0x6a5c34, keys: [[90, ...lastLight]], *build(W) { yield* town(W, 90, 112, { time: 'dusk', lake: 103, torii: false }); } },      // (without the great gate: it would stand just where the camera comes in, and hide the line)
  { id: 'blossom', from: 112, early: true, glow: { open: 0.45, lift: 1.35 }, keys: [[112, bay[0], { ...bay[1], shade: [1.12, 0.92, 0.95], shadeK: 0.8, lift: 0.28 }]], *build(W) { TWO.blossom(W, yield* blossom(W, 112, 130)); } },
  { id: 'concourse', from: 130, early: true, glow: { lamp: 0.3, open: 0.75, lift: 1.08 }, keys: [[130, ...MORNING], [141, ...MORNING], [143, ...SUNWARD], [147, ...SUNWARD]], *build(W) { TWO.hall(W, yield* concourse(W, 130, 148)); } },
  { id: 'trains', from: 148, early: true, inward: true, keys: [[148, ...GOLDEN], [157, ...GOLDEN], [160, ...RIDE], [167.2, ...RIDE], [168.2, ...ARRIVE], [175, ...ARRIVE]], *build(W) {
    // (once we are out of it nothing of the train is drawn any more: first the trees along the track, then the cars)
    const was = new Set(), late = []; W.scene.traverse(o => { was.add(o); }); const T = yield* carriage(W, trains(W, 148, 176, { see: 164, open: 172.6, come: 157.5, part: 166.2, aside: 167.5, swap: 164, next: 0, next2: 1, stop: '千駄ヶ谷', dazzle: 0.02, bright: 0.4, outside: { place: cutting } }), { look: [159.5, 167.5], swap: 164 }); leafy(W); W.scene.traverse(o => { if (!was.has(o) && o.visible) late.push([o, /going by/.test(o.name) ? 176.5 : 181]); }); W.each((b) => { for (const [o, t] of late) o.visible = b < t && !o.userData.off && !(t < 180 && /mast/.test(o.name) && b > 159.5 && b < 167); });            // (no mast flies through the picture while the two look at each other)
    TWO.trains(W, T); } },
  // she out of her station, he out of his, in the same minute
  { id: 'hers', from: 176, early: true, glow: { lamp: 0.22, open: 0.8, lift: 1.12 }, keys: [[176, ...STATIONSPRING]], *build(W) { TWO.hers(W, yield* exit(W, 176, 188, { place: 'sendagaya', spring: true }), 176, 188); } },
  { id: 'his', from: 188, early: true, keys: [[188, ...light.exit]], *build(W) { TWO.his(W, yield* exit(W, 188, 200, { place: 'south' }), 188, 200); } },
  { id: 'stairs', from: 200, early: true, glow: { lamp: 0.08, open: 0.9, lift: 1.04 }, keys: [[200, ...light.home], [222, ...light.home], [228, ...last]], *build(W) {
    let hill; yield* lens(W, (function* () { hill = yield* templeLane(W, 200, STOP); })(), 200, STOP); on(W, 200, STOP); dry(W); houseShade(W, hill, last[0].sun);
const t = TWO.stairs(W, 200, STOP, hill); tie(W, t.hers, t.his, STOP + 11, { across: t.across });
  } },
];
PLACES.bake = BAKE;
