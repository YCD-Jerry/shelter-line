// Between the second and the third song: twilight, the only time they see each other. What it shows and when: plan.js. Only data.
import { pose, T, hers, steps } from './plan.js';
import { SIDE } from 'engine/side.js';
export const LEVEL = {
  id: 'your-name-m2c', title: { zh: '黄昏', en: 'Twilight', ja: 'かたわれ時' }, sub: { zh: '', en: '', ja: '' },
  // blue in the wood (it is she who runs, and he who is in her); on the rim the way is his body's: red, until each is himself again
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [], turns: [[T.rim, 0], T.swap] },
  others: [{ from: T.rim, to: T.stop, gone: T.turn, fade: 0.1, pts: hers }, { from: T.come, to: T.near, gone: T.dark + 0.5, fade: 0.5, pts: steps }],
  unseen: (b) => SIDE.now === 'hers' && b >= T.turn && b < T.swap,      // she looks round, and there is nobody: not even his line
  lead: { till: 99, pose }, pale: [], hers: {},      // (the cameras of both sides: plan.js)
  hero: { wide: { p: [0, 6, -10], t: [0, 2, 0], fov: 46 }, tall: { p: [0, 6, -10], t: [0, 2, 0], fov: 66 } },
};
export const VIEWS = [{ b: 0, sky: 0.4, turn: 0 }];
