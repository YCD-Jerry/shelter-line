// The clouds by themselves, to see how each kind is called: ?show=clouds
//   0-12 the sea of cloud under a low sun     12-24 the same from below, drawn down to a tip, then torn open
import { light } from 'places/lights.js';
import { posAt } from 'engine/path.js';
import { cloudSea, cloudLamp } from 'engine/cloudsea.js';
import { smooth } from 'places/land.js';

export const CLOUDS = [
  { id: 'gold', len: 12, keys: [[0, ...light.twilight]], *build(W, a, b) { const p = posAt(a + 6), sea = cloudSea({ high: 44, big: 1.2, haze: [500, 3600] }); W.add(sea, p.x, p.z, { y: -62 }); W.each((t) => { sea.visible = t < b; }); } },
  { id: 'under', len: 12, keys: [[0, ...light.twilight]], *build(W, a, b) { const p = posAt(a + 6), y = 60, lamp = cloudLamp(), sea = cloudSea({ under: true, high: 44, big: 1.2, haze: [500, 3600], lamp }), at = [p.x + 40, p.z + 80]; W.add(sea, p.x, p.z, { y }); sea.userData.lean.set(20, -14); lamp.reach = 42;
    // first the tip comes down, then a light in it, then the cloud tears open there and the tip goes back up into it
    W.each((t) => { const u = t - a, k = smooth((u - 1) / 5) * (1 - smooth((u - 8) / 3)), o = smooth((u - 7.5) / 3); sea.visible = t >= a && t < b; sea.userData.pull.set(at[0], at[1], 90, 74 * k); sea.userData.hole.set(at[0], at[1], 75, o); lamp.at.set(at[0] + 10 * k, y + 16 - 50 * k, at[1] - 7 * k); lamp.colour.setRGB(3.2, 0.8, 0.9).multiplyScalar(smooth((u - 4.5) / 2.5)); }); } },
];
