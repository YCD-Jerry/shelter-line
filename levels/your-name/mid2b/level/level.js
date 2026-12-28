// The quiet passage between the second and the third song, after the last change of places (../../SCRIPT.md, "安静段二分五场", 2 to 4):
// he rings her up and nobody is there; he finds the town, and it is a lake; he drinks what she left. What is seen when: plan.js. Only data.
import { shot } from 'engine/shots.js';
import { pose, T } from './plan.js';
export const LEVEL = {
  id: 'your-name-m2b', title: { zh: '口嚼酒', en: 'What she left', ja: '口噛み酒' }, sub: { zh: '', en: '', ja: '' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [] }, others: [],
  lead: { till: 999, pose }, pale: [],
  hero: { wide: { p: [0, 6, -10], t: [0, 2, 0], fov: 46 }, tall: { p: [0, 6, -10], t: [0, 2, 0], fov: 66 } },
};
export const VIEWS = [
  { b: T.tree, turn: -20, tall: -18, sky: 0.42, line: 0.80, tallLine: 0.72, far: 1.9, fov: -14, tallFar: 1.3 },                                    // the tree in the rain, the tree in the water, and the line very small
  { b: T.mouth - 1, turn: -20, tall: -20, tilt: -21, far: 1.1, look: 3.8, fov: 4, ease: 9 },
  { b: T.cave + 2.6, turn: -24, tilt: -12, far: 0.95, look: 1.8, fov: 4, ease: 2.4, tallTilt: -20 },
  { b: T.drink - 0.6, turn: -30, tilt: -16, far: 0.9, look: 2.4, fov: 6, ease: 4 },
  { b: T.drink + 4, turn: -38, tall: -38, tilt: -35, far: 0.8, tallFar: 1.25, look: 7.2, fov: 18, ease: 3.2 },                 // over on his back: what is painted on the roof
];
