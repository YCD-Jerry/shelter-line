// The one town and its round lake from the hill, when the sun has just gone, and when the stars are out (?light=dusk | night).
import { light } from 'places/lights.js';
import { town } from 'places/town.js';


const LIGHT = new URLSearchParams(location.search).get('light') || 'dusk', FAR = [600, 2600];
const [V0, VF] = light.evening, DUSK = [{ ...V0, fog: FAR, film: { ...V0.film, zen: 0x183254, mid: 0x58768e, lit: 0xffcca4, litK: 1, sh: 0x34456a, squeeze: 1.7, high: 0.34 } }, VF];
const [N0, NF] = light.hush, NIGHT = [{ ...N0, fog: FAR }, NF];
export const PLACES = [{ id: 'lake', from: 0, keys: [[0, ...(LIGHT === 'night' ? NIGHT : DUSK)]], *build(W) {
  yield* town(W, 4, 26, { time: 'dusk', lake: 17, people: false });
  W.root.traverse(o => { if (o.isMesh && /^ground track/.test(o.material.customProgramCacheKey())) o.visible = false; });      // (nobody walks here: the lane without the inlay under a line)
} }];
