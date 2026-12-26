// The show room: every shared place, one after the other, on a run that belongs to no song.
import { DAYVIEW } from 'places/day.js';
const show = new URLSearchParams(location.search).get('show');
const still = JSON.parse(new URLSearchParams(location.search).get('still') || 'null');      // ?still={"wide":{"p":[0,1.6,-6],"t":[0,2.4,8],"fov":50}}: a camera that stands there (engine/camera.js)
const STANDS = { shinjukuday: { from: 1, to: 13, ...DAYVIEW }, classroom: { from: 0, to: 24, beat: 3, wide: { p: [0.4, 3.2, -12.3], t: [-1.3, 1.65, -0.55], fov: 46 }, tall: { p: [2.4, 3.6, -11.1], t: [-0.9, 1.8, -0.4], fov: 66 } } };      // (places with a camera of their own)
export const LEVEL = { still: STANDS[show] ? [{ ease: 1, ...STANDS[show], ...still }] : still ? [{ from: 1, to: 90, ease: 1, ...still }] : [], id: 'your-name-bench', title: { zh: '样板间', en: 'Show room' }, sub: { zh: '五章共用的地方', en: 'What the five chapters share' }, line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [32] },
  hero: { wide: { p: [-9, 5, -6.5], t: [6, 2.4, 11], fov: 42 }, tall: { p: [-9, 5, -6.5], t: [6, 3.2, 3.6], fov: 62 } } };
// (two ways of looking, by turns: high, to read the plan, and low, to see what stands there)
const asked = new URLSearchParams(location.search).get('view');      // ?view={"sky":0.4,"turn":50}: one view for all of it, to try a shot
export const VIEWS = asked ? [{ b: 0, ...JSON.parse(asked) }] : new URLSearchParams(location.search).get('show') === 'duo' ? [{ b: 0, sky: 0.5, turn: 0, far: 0.95, fov: 6 }] : Array.from({ length: 14 }, (_, i) => i % 2 ? { b: i * 8, sky: 0.42, turn: 12, far: 1.15, fov: 9, ease: 4 } : { b: i * 8, sky: 0.28, turn: -10, far: 1.1, fov: 6, ease: 4 });
