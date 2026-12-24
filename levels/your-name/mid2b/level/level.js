// The quiet passage between chapter 2 and 3 (../SCRIPT.md, "安静段二", its second part): what she made is brought to the one who
// lives in the rock; the feast, and the line goes dead; he goes to look for her, and the town is not there. He drinks what she
// left, finds out where her cord came from, and wakes in her on the last day. Nobody taps: the line turns by itself.
// These places were chapter 2 once; they keep its beats (107 is where they began), so that nothing in them had to be moved.
import { shot } from 'engine/shots.js';

export const T = { OFFER: 107, BOWL1: 114, MOUTH1: 121.5, FEAST: 122.1, OUT: 128, BRIDGE: 132, GONE: 149, WOOD: 172, RIM: 196, BOWL: 206, STONES: 212, THERE: 221, MOUTH2: 238.7,
  CAVE: 239.2, FALL: 247, TRAIN: 252, ROOM: 264, TOWN: 270, LAST: 277, STOP: 287, END: 288 };

export const LEVEL = {
  id: 'your-name-mid2b', title: { zh: '你的名字', en: 'Your Name', ja: '君の名は' }, sub: { zh: '口嚼酒', en: 'What she left', ja: '口噛み酒' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [T.FEAST, T.BRIDGE] },
  // her, in the train: she comes up to him, stands beside him, gives him the cord, and goes out of the door
  others: [{ from: 253, to: 263, gone: 264, fade: 0.6, stop: 0.01, pts: ({ posAt, MPB }) => her(posAt, MPB) },
    // on the rim: she is there too, three years away; he hears her. A trace in the mist, and gone
    { from: 280, to: 283.5, gone: 285.6, fade: 2, k: 0.16, beside: 4.2 }],
  hero: { wide: { p: [-18.7, 12.8, -27.8], t: [2.9, 8.2, 2.1], fov: 48 }, tall: { p: [-14.3, 18.5, -20.2], t: [4.5, 12.2, 4.8], fov: 71.6 } },      // (its own first picture)
};
// (along x with him; a step across takes as long as it is wide. Then she stands still, and he is carried on without her)
function her(posAt, MPB) {
  const FAR = 5.2, z = posAt(253).z, L = []; let b = 253, x = posAt(253).x + 2.5, d = FAR; const go = (dx, dz) => { x += dx; d += dz; b += (Math.abs(dx) + Math.abs(dz)) / MPB; L.push({ beat: b, x, z: z + d }); };
  L.push({ beat: b, x, z: z + d }); go(2.0 * MPB, 0); go(0, HER.by - FAR); go((HER.leaves - b) * MPB, 0); go(0, 1.6); return L;
}
export const HER = { by: 2.6, gives: 257.4, leaves: 260.6 };

export const VIEWS = [
  { b: 107, turn: 3, tall: 2, sky: 0.36, line: 0.74, far: 2.0, tallFar: 1.4, fov: 4 },
  { b: 111, ...shot('brink'), ease: 3.6 },                                                     // the whole of the bowl, once
  { b: 118.5, turn: -4, sky: 0.26, far: 1.15, fov: 6, ease: 5 },                               // arriving at the rock; seen as it will be seen again at 226
  { b: 125, ...shot('above', { far: 1.4 }), ease: 4 },                                         // the feast from over the lanterns
  { b: 130.4, turn: -24, tall: -20, sky: 0.56, far: 1.3, fov: 10, ease: 3.8 },                 // the music stops: up, to the comet
  { b: 136.5, ...shot('bridge'), ease: 4 },                                                    // alone, small, and nobody answers
  { b: 150, ...shot('follow', { turn: -6, sky: 0.4 }), ease: 3.4 },                              // the way she went to school, and nothing on it
  { b: 162, turn: 34, tall: 26, tilt: -1, far: 2.5, look: 9, fov: 18, ease: 8 },               // slowly up, till one sees two circles, one behind the other
  { b: 177, ...shot('low', { turn: -8, sky: 0.46 }), ease: 6 },                                // into the wood, close behind him
  { b: 187, turn: 14, tall: 8, sky: 0.36, far: 1.05, fov: 4, ease: 6 },
  { b: 200, ...shot('brink'), ease: 5 },                                                       // the same bowl, the same shot, in the rain
  { b: 211.5, ...shot('tele', { turn: -20, tall: -18 }), ease: 6 },                            // the tree, straight ahead
  { b: 229, turn: -29, tall: -31, sky: 0.4, line: 0.8, tallLine: 0.72, far: 1.9, fov: -20, tallFar: 1.2, ease: 9 },         // the tree, and the tree in the water, and he before it, very small
  { b: 234.4, turn: -12, tall: -27, tilt: -33, far: 1.1, look: 4.4, fov: 10, ease: 4 },                   // low over the water: the tree, and the tree in it
  { b: 237, turn: -27, tilt: -21, far: 1.0, look: 3.6, fov: 4, ease: 7 },
  // the passage: nobody taps, the camera may tell
  { b: 242.6, turn: -24, tilt: -12, far: 0.95, look: 1.8, fov: 4, ease: 3, tallTilt: -20 },
  { b: 246, turn: -38, tilt: -35, far: 0.8, look: 7.2, fov: 18, ease: 3.2 },                   // over on his back: what is painted on the roof
  { b: 249, turn: -14, tall: -10, sky: 0.60, far: 1.2, fov: 12, ease: 2.6 },                   // falling: only sky, and the comet over all of it
  { b: 254.8, turn: -14, tall: -22, sky: 0.42, line: 0.72, far: 0.6, tallFar: 1.0, fov: 6, ease: 3.6 },      // inside, under the roof: the two of them face to face, the city behind the glass
  { b: 264.6, turn: -39, tall: -41, sky: 0.36, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 3.6 },             // awake: down the length of her room, to the door
  { b: 273.5, turn: -4, sky: 0.44, line: 0.7, far: 1.2, fov: 4, ease: 5 },                                                      // the town on the day of the festival, the lake one circle
  { b: 281.6, turn: -6, tall: -14, sky: 0.60, far: 0.72, fov: 4, ease: 5 },                    // the sun, and one of them on either side of it
  { b: 287, turn: -10, tall: -22, tilt: -31, tallTilt: -35, far: 0.86, tallFar: 0.7, look: 3.9, fov: 2, ease: 4 },              // the rim, and far off a cloud: chapter 3 begins with this picture
];
