// Chapter 2, Zenzenzense: two people live each other's days; then it stops, he goes to look for her, and the town is not
// there. He drinks what she left, and finds out where her cord came from. (STORY.md)
// The colour of the line is whose mind it is, the place is whose body: red she, blue he.
// The beats at which the story turns, up to the last tap (232.75) all of them at the start of a sung line or of the band:
import { shot } from 'engine/shots.js';

export const T = { OUTSIDE: -2.7, FIRST: 15.5, CITY: 32, BACK: 56, EVENING: 72, TOWN2: 87, CITY2: 98, OFFER: 107, MOUTH1: 121.5, FEAST: 122.1, OUT: 128, GONE: 132, WOOD: 148, BAND: 164, RIM: 172, BOWL: 196, STONES: 212, THERE: 221, MOUTH2: 238.7,
  // after the song nobody taps, the line goes straight on: PLAN.md section 4, the passage from chapter 2 to 3
  CAVE: 239.2, FALL: 247, TRAIN: 252, ROOM: 264, TOWN: 270, LAST: 277, STOP: 287, END: 288 };

export const LEVEL = {
  id: 'your-name-2', title: { zh: '前前前世', en: 'Zenzenzense', ja: '前前前世' }, sub: { zh: '第二章', en: 'Chapter two', ja: '第二章' },
  line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [T.FIRST, T.CITY, T.BACK, T.CITY2, T.OFFER, T.FEAST, T.OUT] },
  // her, in the train: she comes up to him, stands beside him, gives him the cord, and goes out of the door
  others: [{ from: 253, to: 263, gone: 264, fade: 0.6, stop: 0.01, pts: ({ posAt, MPB }) => her(posAt, MPB) },
    // on the rim: she is there too, three years away; he hears her. A trace in the mist, and gone
    { from: 280, to: 283.5, gone: 285.6, fade: 2, k: 0.16, beside: 4.2 }],
  // chapter 1's last camera, before the same shut door
  hero: { wide: { p: [-13.18, 5.32, -0.33], t: [2.47, 3.06, 2.47], fov: 54 }, tall: { p: [-13.72, 6.21, -0.14], t: [2.12, 4.52, 2.12], fov: 74 } },
};
// (along x with him; a step across takes as long as it is wide. Then she stands still, and he is carried on without her)
function her(posAt, MPB) {
  const FAR = 5.2, z = posAt(253).z, L = []; let b = 253, x = posAt(253).x + 2.5, d = FAR; const go = (dx, dz) => { x += dx; d += dz; b += (Math.abs(dx) + Math.abs(dz)) / MPB; L.push({ beat: b, x, z: z + d }); };
  L.push({ beat: b, x, z: z + d }); go(2.0 * MPB, 0); go(0, HER.by - FAR); go((HER.leaves - b) * MPB, 0); go(0, 1.6); return L;
}
export const HER = { by: 2.6, gives: 257.4, leaves: 260.6 };

// Moves only where the story turns; in between the camera shows the way
export const VIEWS = [
  // one place, one picture (../STORY.md): never the same shot twice running
  { b: -0.6, ...shot('wide', { turn: 15, tall: 10, far: 1.6 }) },                              // out of the door: the town, and the lake, one circle
  { b: 8.4, ...shot('low', { turn: -10, sky: 0.5, far: 0.95 }), ease: 6 },                     // she runs, late for school
  { b: 18.2, ...shot('side'), ease: 6 },                                                       // the line turns blue: the two of them, face to face
  { b: 27, ...shot('above'), ease: 6 },                                                        // the roofs of her town
  { b: 36, ...shot('low', { turn: -4 }), ease: 5 },                                            // her first look at the city: up
  { b: 46, ...shot('above'), ease: 6 },                                                        // the crossing, the umbrellas
  { b: 60.5, ...shot('wide', { turn: -6 }), ease: 5.5 },                                       // down the length of the platform, a train on either side, the cord from one to the other
  { b: 76, ...shot('tele', { sky: 0.44 }), ease: 6 },
  { b: 90.5, ...shot('wide', { turn: 6, far: 1.6 }), ease: 5 },                                                       // home, red, the light in the sky
  { b: 100.6, ...shot('low', { turn: 0, sky: 0.52 }), ease: 4 },                               // the comet at the end of the street
  { b: 111, ...shot('tele'), ease: 6 },                                                        // the tree on its rock, gold
  { b: 118.5, turn: -4, sky: 0.26, far: 1.15, fov: 6, ease: 5 },                               // arriving at the rock; seen as it will be seen again at 226
  { b: 125, ...shot('above', { far: 1.4 }), ease: 4 },                                         // the feast from over the lanterns
  { b: 130.4, turn: -24, tall: -20, sky: 0.56, far: 1.3, fov: 10, ease: 3.8 },                 // the music stops: up, to the comet
  { b: 134.6, ...shot('side', { turn: 30 }), ease: 2.8 },                                      // he is here, and it is not
  { b: 141, turn: 38, tall: 30, tilt: -3, far: 2.3, look: 8, fov: 16, ease: 6 },               // the place where the town was: up and round, till one sees two circles, one behind the other
  { b: 152, ...shot('follow', { turn: -10, sky: 0.3, far: 1 }), ease: 8 },
  { b: 160.4, ...shot('side', { turn: 40 }), ease: 6 },                                        // he runs, and the trunks go by
  { b: 177, ...shot('wide'), ease: 7 },                                                        // over the rim
  { b: 188.4, ...shot('low', { turn: -14 }), ease: 8 },
  { b: 202, ...shot('above'), ease: 7 },                                                       // flowers in the rain
  { b: 213, ...shot('tele', { turn: -20, tall: -18 }), ease: 7 },                                                        // the tree, straight ahead
  { b: 226, turn: -23, tall: -27, sky: 0.33, far: 1.25, fov: -14, tallFar: 1.0, ease: 8 },
  { b: 234.4, turn: -12, tilt: -33, far: 1.1, look: 4.4, fov: 10, ease: 4 },                   // low over the water: the tree, and the tree in it
  { b: 237, turn: -27, tilt: -21, far: 1.0, look: 3.6, fov: 4, ease: 7 },
  // the passage: nobody taps, the camera may tell
  { b: 242.6, turn: -24, tilt: -12, far: 0.95, look: 1.8, fov: 4, ease: 3 },
  { b: 246, turn: -38, tilt: -35, far: 0.8, look: 7.2, fov: 18, ease: 3.2 },                   // over on his back: what is painted on the roof
  { b: 249, turn: -14, tall: -10, sky: 0.60, far: 1.2, fov: 12, ease: 2.6 },                   // falling: only sky, and the comet over all of it
  { b: 254.8, turn: -14, tall: -30, sky: 0.42, line: 0.72, far: 0.6, fov: 6, ease: 3.6 },      // inside, under the roof: the two of them face to face, the city behind the glass
  { b: 264.6, turn: -39, tall: -41, sky: 0.36, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 3.6 },             // awake: down the length of her room, to the door
  { b: 273.5, turn: -4, sky: 0.44, line: 0.7, far: 1.2, fov: 4, ease: 5 },                                                      // the town on the day of the festival, the lake one circle
  { b: 281.6, turn: -6, tall: -14, sky: 0.46, far: 1.15, fov: 4, ease: 5 },                    // the sun, and one of them on either side of it
  { b: 287, turn: -10, tall: -22, tilt: -31, tallTilt: -35, far: 0.86, tallFar: 0.7, look: 3.9, fov: 2, ease: 4 },              // the rim, and far off a cloud: chapter 3 begins with this picture
];
