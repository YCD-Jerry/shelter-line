// Between the second and the third song: an autumn day in the hills, five pictures: red maples, old cedars, cords, a leaf on the
// water, and from the rim one looks back: one lake. This day he is she, for the last time: the line is blue. What is seen when:
// plan.js. Only data.
import { pose, T } from './plan.js';
export const LEVEL = {
  id: 'your-name-m2', title: { zh: '産霊', en: 'Musubi', ja: '産霊' }, sub: { zh: '', en: '', ja: '' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [] }, others: [],
  lead: { till: 99, pose }, pale: [],
  unseen: (b) => b >= T.wake,      // (he is awake: the line is not in this room)
  says: [[23.0, 28.6, { zh: '绳子会缠住，会散开，再接上。时间也是。', en: 'A cord tangles, comes apart, is tied again. So does time.', ja: '紐はもつれて、ほどけて、またつながる。時間も同じ。' }]],
  hero: { wide: { p: [0, 6, -10], t: [0, 2, 0], fov: 46 }, tall: { p: [0, 6, -10], t: [0, 2, 0], fov: 66 } },
};
export const VIEWS = [{ b: 0, sky: 0.4, turn: 0 }];
