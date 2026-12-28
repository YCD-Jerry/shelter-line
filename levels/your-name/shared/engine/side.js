// The one meeting, seen from two sides: the first time from his, and once it has been seen to its end, from hers. Story,
// length and light are the same, only the camera stands elsewhere: level.js LEVEL.hers = { views, still, close }.
// Remembered in this browser; a passage that was skipped has not been seen. ?side=his / ?side=hers, and a switch among the
// words of the pause page, are for looking it over: both go out before the game does.
import { load, save } from './store.js';
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('side');
export const SIDE = { now: asked === 'his' || asked === 'hers' ? asked : typeof localStorage !== 'undefined' && load('met', 0) ? 'hers' : 'his' };
export const met = () => save('met', 1);
