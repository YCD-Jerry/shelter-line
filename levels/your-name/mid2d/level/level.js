// Between the second and the third song, fourth of five (../../SCRIPT.md, "安静段二"): he has drunk, and sees her whole life, and the
// night it ends; then he wakes in her room and there is still time. What is seen when: plan.js. Only data.
import { T } from './plan.js';
export const LEVEL = {
  id: 'your-name-m2d', title: { zh: '三叶', en: 'Mitsuha', ja: '三葉' }, sub: { zh: '', en: '', ja: '' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [] }, others: [], pale: [],
  hero: { wide: { p: [0, 6, -10], t: [0, 2, 0], fov: 46 }, tall: { p: [0, 6, -10], t: [0, 2, 0], fov: 66 } },
};
export const VIEWS = [
  { b: T.room + 0.6, turn: -39, tall: -41, sky: 0.36, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 1 },             // awake: down the length of her room, to the door
  { b: T.town + 3.5, turn: 3, tall: 2, sky: 0.40, line: 0.74, far: 2.0, tallFar: 1.4, fov: 4, ease: 5 },                         // one lake: the shot of the days they lived for one another (ch2)
];
