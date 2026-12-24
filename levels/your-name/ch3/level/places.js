// Where chapter 3 goes, in the beats of the cut song (STORY.md). All of it stands in shared/places/; here is only
// the order, the hour, and the white at the end.
import * as THREE from 'three';
import { mesh, glow, tween, ease, held } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { rim } from 'places/rim.js';
import { forest } from 'places/forest.js';
import { comet, moon } from 'places/comet.js';
import { fall } from 'places/fall.js';
import { way } from 'places/way.js';
import { ribbon } from 'places/cord.js';
import { motes } from 'places/air.js';
import { OTHERS } from 'engine/two.js';
import { feast } from './feast.js';
import { MEET, DARK, SPLIT, FALL, FROM, BLANK, OVER } from './level.js';

const DOWN = 80, IN = 144, LANE = 158.5, OUT = 186, TOWN = 291, CUT = 152, HALL = 364, SEEN = 83;                       // into the wood, into the festival, the lane, out of it again, the town in the dark; the comet fills the sky

// the mist on the rim that chapter 2 ends in and this one begins in: the same place and hour, and one sees ten steps of it
const [GOLD, GOLDLOOK] = light.gold, M = 0xf0dccb;
export const VEIL = [{ ...GOLD, con: 1.08, sun: { ...GOLD.sun, k: 2.6 }, sky: 0xd8cfe6, hemi: 1.0, air: M, top: M, fog: [9, 34], film: { ...GOLD.film, zen: 0xd9d2e4, mid: 0xe8d8d6, hor: M, lit: M, sh: 0xdccfd6, cum: 0, high: 0, deck: 0, disc: 0, flare: 0, sunE: 0.5 } }, GOLDLOOK];

// the white that ends the chapter: the far things go first, then the front takes the street, and the way and the line are left
const [NIGHT, NIGHTLOOK] = light.festival, W1 = 0xffffff;
const WHITE = [{ ...NIGHT, con: 1, aces: 0, sun: { colour: 0xffffff, k: 3.2, line: 2.6, x: 22, y: 24, z: 26 }, sky: 0xffffff, ground: 0xffffff, hemi: 1.8, air: W1, top: W1, exposure: 3.2, bloom: 0.2, fog: [30, 70], film: { ...NIGHT.film, zen: W1, mid: W1, hor: W1, lit: W1, sh: W1, sunC: 0x000000, star: 0, cum: 0, high: 0, deck: 0 } }, { ...NIGHTLOOK, shade: [1, 1, 1], pool: 0 }];

// after the sun is down the sky is swept clean: only the thin comet and the young moon stand in it
const clear = ([l, k]) => [{ ...l, film: { ...l.film, cum: 0, high: 0.1 } }, k], LATE = clear(light.afterglow), CLEAR = clear(light.festival);

// one sees further than a place is long: its road goes on before and behind it
const further = (W, a, b, a1, b1, o) => { if (a !== null) way(W, a, a1, o); if (b !== null) way(W, b1, b, o); };

// where the camera is level with them, even a low stone at the edge can stand before the way: those few go
function lowStones(W, b0, b1) {
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), a = posAt(b0), z = posAt(b1), from = a.x + a.z, to = z.x + z.z;
  const all = [], kinds = new Set(); W.root.traverse(o => { if (o.isInstancedMesh) { all.push(o); if (o.userData.hard?.name === 'stones at the edge') kinds.add(o.geometry); } });
  all.forEach(o => { if (!kinds.has(o.geometry)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, q, s); p.add(o.position); if (p.x + p.z < from || p.x + p.z > to || W.clear(p.x, p.z, { hw: s.x * 1.5, H: s.x * 1.7, y: p.y })) continue; p.y -= 60; o.setMatrixAt(i, M.compose(p.sub(o.position), q, s)); } });
}

// the last of the three pictures ends in white; out of that white the line comes slowly into sight again
function outOfWhite(W, b0, b1) {
  const k = held({ value: 0 }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, depthWrite: false, fog: false, uniforms: { k }, vertexShader: 'void main() { gl_Position = vec4(position.xy, -0.999, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(vec3(3.0), k); }' }));
  o.name = 'white'; o.frustumCulled = false; o.renderOrder = 61; o.castShadow = o.receiveShadow = false; o.userData.keep = true; W.add(o, 0, 0);
  W.each((b) => { k.value = b < b0 ? 0 : Math.max(0, Math.min(1, (b1 - b) / (b1 - b0 - 0.3))); o.visible = k.value > 0; });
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
  const p = posAt(FALL + 1.2), A = p.dir === 'A', x = p.x + (A ? 1.5 : 1.7), z = p.z + (A ? 1.7 : 1.5), g = glow(0xffb870, 1, 0), hot = glow(0xfff0d8, 1, 0), l = W.lamp(x, z, { colour: 0xffb870, reach: 8, k: 1.1, on: false }), dust = motes(W, { colour: 0xcbbfae, seed: 4, size: 0.1, n: 90, drift: [0.1, 0.05, 0.1] }), up = motes(W, { colour: 0xffd9a0, seed: 8, size: 0.09, n: 90, drift: [0.1, 0.5, 0.05] });
  for (const o of [g, hot]) { o.material.opacity = 0; o.name = 'the light in her hand'; o.userData.hangs = 'in her hand'; W.add(o, x, z, { y: 0.8 }); } const q = posAt(FALL);
  W.at(FALL, () => dust.burst(q.x, 0.3, q.z, 30)); W.at(FALL + 1.8, () => { l.light(1.6); tween(1.2, t => { const e = ease.out(t); g.material.opacity = 0.8 * e; hot.material.opacity = e; g.scale.setScalar(1.5 + 3 * e); hot.scale.setScalar(0.4 + 0.9 * e); }); up.burst(x, 0.7, z, 16); });
}

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...VEIL], [0.5, ...VEIL], [9, ...light.gold], [23, ...light.gold], [30, ...light.twilight], [64, ...light.twilight], [69, ...LATE], [DARK + 5, ...CLEAR]],
    *build(W) { yield* rim(W, -4, DOWN + 2, { tree: MEET + 5 }); lowStones(W, 2, DOWN); givesBack(W, 61.4); further(W, null, DOWN + 6, 0, DOWN + 3, { kind: 'rock', tint: 0xe2d6c4 });
      comet(W, { come: 65, gone: 80, head: [0.62, 0.235], drift: [0.02, -0.015], dir: [-0.5, 0.86], size: 0.22 }); moon(W, { come: 66, gone: 80, head: [0.98, 0.17] }); } },
  { id: 'down', from: DOWN, keys: [[DOWN, ...CLEAR], [SEEN + 6, ...light.festival]],
    *build(W) { yield* forest(W, DOWN, IN, { clear: [DOWN + 1, 94] }); further(W, DOWN - 2.5, IN + 6, DOWN - 1, IN + 1, { kind: 'earth', glow: 0.2 });
      comet(W, { come: SEEN, gone: 100, head: [0.93, 0.21], size: 1.2 }); comet(W, { come: 160, split: SPLIT, hit: FROM + 2.5, gone: FROM + 5, head: [0.58, 0.20], size: 1.3 }); } },
  { id: 'feast', from: IN, keys: [[IN, ...light.festival]],
    *build(W) { yield* feast(W, IN, LANE + 1, { cut: CUT }); further(W, IN - 2.5, LANE + 6, IN - 1, LANE + 2, { kind: 'stone', glow: 0.14 }); } },
  { id: 'lane', from: LANE, keys: [[LANE, ...light.festival]],
    *build(W) { yield* town(W, LANE, OUT + 2, { time: 'festival', out: 'already' }); further(W, LANE - 2.5, OUT + 6, LANE, OUT + 2, { kind: 'asphalt', glow: 0.16 }); } },
  { id: 'alone', from: OUT, keys: [[OUT, ...light.hush], [212, ...light.hush], [260, ...light.festival]],
    *build(W) { yield* forest(W, OUT, TOWN, { seed: 5, town: false, clear: [272, 289] }); inHerHand(W); further(W, OUT - 2.5, TOWN + 6, OUT - 1, TOWN + 1, { kind: 'earth', glow: 0.2 }); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...light.festival]],
    *build(W) { const T = yield* town(W, TOWN, BLANK + 2, { time: 'festival', out: 'already', people: false, hall: HALL, lake: 394 }); W.at(HALL - 2, () => T.hall.userData.open(2.4)); further(W, TOWN - 2.5, null, TOWN, 0, { kind: 'asphalt', glow: 0.16 });
      fall(W, { from: FROM, pierce: 384.6, lake: 387.8, hit: OVER, to: OVER + 3 }); } },
  { id: 'white', from: BLANK, frontColour: W1, keys: [[BLANK, ...WHITE]],
    *build(W) { const p = posAt((BLANK + OVER) / 2 + 8), g = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: W1 }), 0, 0, 0, false); W.add(g, p.x, p.z, { y: -0.02 }); outOfWhite(W, OVER + 2.7, OVER + 7); yield; } },
];
