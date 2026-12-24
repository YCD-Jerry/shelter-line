// The two of them, five times in this chapter: each time one step nearer. Where they stand in the picture is said here and nowhere
// else; how they look is one line (HIM, HER).
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';

const HIM = { look: 'dusk' }, HER = { look: 'night' };                    // (until the clothes they wear eight years later are there)
const him = (pose = 'back') => taki({ ...HIM, pose }), her = (pose = 'back') => mitsuha({ ...HER, pose });

export const TWO = {
  // the first winter: he stands at the wall over the moat and doesn't know what he is looking for
  moat: (W) => stand(W, him(), { b: 15, x: 0.25, head: 0.24, foot: 0.93, face: -16, ground: () => 0.2 }),
  // a winter later, on the terrace: she, at the railing, looks across the tracks at the same tower
  terrace: (W) => stand(W, her(), { b: 125.2, x: 0.17, head: 0.27, foot: 0.86, face: 18 }),
  // two trains, side by side: each sees the other through the glass
  trains: (W) => { stand(W, him('reach'), { b: 164, x: 0.14, head: 0.20, foot: 0.98, face: 'right' }); stand(W, her('reach'), { b: 164, x: 0.86, head: 0.24, foot: 0.90, face: 'left' }); },
  // out of the station: she looks up into the light, and then she runs
  light: (W) => stand(W, her(), { b: 185.5, x: 0.83, head: 0.20, foot: 0.97, face: -8 }),
  // the stairs. They have passed each other; both have turned round
  stairs: (W) => { stand(W, her('reach'), { b: 236, x: 0.11, head: 0.26, foot: 1.0, face: 'right' }); stand(W, him('reach'), { b: 236, x: 0.735, head: 0.41, foot: 0.78, face: 'left' }); },
};
