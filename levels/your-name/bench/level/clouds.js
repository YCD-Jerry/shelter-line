// The clouds by themselves, to see how each kind is called: ?show=clouds
//   0-12 the sea of cloud under a low sun     12-24 the same from below, drawn down to a tip, then torn open
//   24-36 a round lake by night: the comet's tail lies across it as broken light; from 30 on thin cloud lies round it, and a line of light comes down over it
//   36-48 a sea of cloud by night that lies open here and there, over the lights of towns
import { light } from 'places/lights.js';
import { posAt } from 'engine/path.js';
import { cloudSea, cloudLand, cloudLamp } from 'engine/cloudsea.js';
import { lightLine } from 'engine/water.js';
import { nightLand } from 'engine/nightland.js';
import { smooth } from 'places/land.js';
import { spot, vale } from 'places/vale.js';
import { comet } from 'places/comet.js';

export const CLOUDS = [
  { id: 'gold', len: 12, keys: [[0, ...light.twilight]], *build(W, a, b) { const p = posAt(a + 6), sea = cloudSea({ high: 44, big: 1.2, haze: [500, 3600] }); W.add(sea, p.x, p.z, { y: -62 }); W.each((t) => { sea.visible = t < b; }); } },
  { id: 'under', len: 12, keys: [[0, ...light.twilight]], *build(W, a, b) { const p = posAt(a + 6), y = 60, lamp = cloudLamp(), sea = cloudSea({ under: true, high: 44, big: 1.2, haze: [500, 3600], lamp }), at = [p.x + 40, p.z + 80]; W.add(sea, p.x, p.z, { y }); sea.userData.lean.set(20, -14); lamp.reach = 42;
    // first the tip comes down, then a light in it, then the cloud tears open there and the tip goes back up into it
    W.each((t) => { const u = t - a, k = smooth((u - 1) / 5) * (1 - smooth((u - 8) / 3)), o = smooth((u - 7.5) / 3); sea.visible = t >= a && t < b; sea.userData.pull.set(at[0], at[1], 90, 74 * k); sea.userData.hole.set(at[0], at[1], 75, o); lamp.at.set(at[0] + 10 * k, y + 16 - 50 * k, at[1] - 7 * k); lamp.colour.setRGB(3.2, 0.8, 0.9).multiplyScalar(smooth((u - 4.5) / 2.5)); }); } },
  { id: 'lake', len: 12, keys: [[0, ...light.festival]], *build(W, a, b) { const p = posAt(a + 6), F = yield* spot(p.x, p.z, { s: 0, r: -135, up: 160 }), line = lightLine(); yield* vale(W, F, { night: true, warm: true, span: [a, b], air: { clear: 500, reach: 2400, most: 0.55, mist: 0.2, shade: 0.1 }, wat: { line, clear: 0.55, deep: 0x0e2c48 } }); comet(W, { come: a - 2, gone: a + 6, head: [0.42, 0.34], drift: [0, 0], dir: [0.62, 0.78], size: 1.1 });
    const at = (f, r) => [p.x + Math.SQRT1_2 * (f - r), p.z + Math.SQRT1_2 * (f + r)], [mx, mz] = at(560, 0), ring = cloudSea({ high: 15, big: 1.8, thin: 1, gaps: 0.35, hole: [mx, mz, 400, 1], thick: 16, haze: [900, 3600], land: cloudLand(mx, mz, 2400, F.h, -112) }); W.add(ring, mx, mz, { y: -112 }); W.each((t) => { ring.visible = t > a + 6 && t < b; });
    W.each((t) => { const u = smooth((t - a - 7) / 4), [x, z] = at(900 - 380 * u, 420 - 420 * u), [X, Z] = at(1500 - 380 * u, 1100 - 420 * u); line.a.set(x, 420 - 470 * u, z); line.b.set(X, 900 - 470 * u, Z); line.c.setRGB(1.5, 0.75, 0.62).multiplyScalar(smooth((t - a - 6.5) / 0.8)); }); } },
  { id: 'towns', len: 12, keys: [[0, ...light.festival]], *build(W, a, b) { const p = posAt(a + 6), at = (f, r) => [p.x + Math.SQRT1_2 * (f - r), p.z + Math.SQRT1_2 * (f + r)], towns = [[...at(-500, -900), 300, 0.7], [...at(260, -420), 300, 0.9], [...at(640, 30), 330, 1], [...at(700, 700), 300, 0.9], [...at(1350, 420), 380, 1], [...at(1500, -420), 340, 0.9], [...at(2300, -900), 400, 0.9], [...at(3000, 200), 500, 1]];
    const sea = cloudSea({ high: 30, big: 1.2, gaps: 0.5, towns, haze: [900, 4000] }), land = nightLand(towns); W.add(sea, p.x, p.z, { y: -70 }); W.add(land, p.x, p.z, { y: -420 }); W.each((t) => { sea.visible = land.visible = t >= a && t < b; }); } },
];
