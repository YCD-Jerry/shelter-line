// The clouds by themselves, to see how each kind is called: ?show=clouds
//   0-12 the sea of cloud under a low sun     12-24 the same from below, drawn down to a tip, then torn open
import { light } from 'places/lights.js';
import { posAt } from 'engine/path.js';
import { cloudSea, cloudLamp, puffs } from 'engine/cloudsea.js';

export const CLOUDS = [
  { id: 'gold', len: 12, keys: [[0, ...light.twilight]], *build(W, a, b) { const p = posAt(a + 6), sea = cloudSea({ high: 44, big: 1.2, haze: [500, 3600] }); W.add(sea, p.x, p.z, { y: -62 }); W.each((t) => { sea.visible = t < b; }); } },
  { id: 'under', len: 12, keys: [[0, ...light.twilight]], *build(W, a, b) { const p = posAt(a + 6), lamp = cloudLamp(), sea = cloudSea({ under: true, high: 44, big: 1.2, haze: [500, 3600], lamp }); W.add(sea, p.x, p.z, { y: 60 }); W.each((t) => { sea.visible = t >= a && t < b; }); } },
];
