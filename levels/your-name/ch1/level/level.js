// The chapter's name, who the line is and how the camera sees it. Only data, no Three.js: scripts read it too. Its places
// are in places.js, its beats in chart.json.
import { shot } from '../../shared/engine/shots.js';
import { pose } from './fall.js';

// red is she, blue is he: the colour says whose mind it is, the place whose body
const RED = 0xe62a2a, BLUE = 0x2f8fff;
// the last run: when the next picture comes (people.js, apart): both from the side, her face, his, from above, away from us
export const LAST = [164.5, 169, 172.5, 174.1, 178];
export const LEVEL = {
  lead: { till: 3.2, pose },      // before the song: the piece comes down through the clouds (fall.js, p_fall.js)
  id: 'your-name-1', title: { zh: '梦灯笼', en: 'Dream Lantern' }, sub: { zh: '第一章', en: 'Chapter one', ja: '第一章' },
  line: BLUE,
  rush: [[133.6, 140.2, 0.8, 1.4, 2.6]],      // the flight: the sides fly by too fast to be made out
  who: { a: BLUE, b: RED, swaps: [14, 71.4, 87.7, 118.9, 149.5] },
  others: [],
  pale: [[42.7, 74.6], [118.9, 130.7], [159.9, 179.6], [179.6, 180.6, 1]],      // white ground on purpose, as in the film's opening: the check (shared/engine/check.js) lets these pass
  // the title's own view, in metres from where the line starts: low on the roof, over the railing to the city and the comet
  hero: { wide: { p: [-5.5, 2.6, -8.5], t: [5.5, 6.4, 7.5], fov: 50 }, tall: { p: [-6, 3.2, -9.5], t: [4, 7.6, 7.5], fov: 72 } },
};

// Where the camera stands (engine/camera.js), after the film's own pictures: ../../SCRIPT.md, "view".
// People are as big as people (places/size.js: 3 m), so where someone is to be seen the camera comes down to the height of
// their eyes and stands near, with a longer lens: they grow slowly and stay in the picture for some beats.
const LOOKUP = { sky: 0.66, far: 0.82, fov: 4, line: 0.855, tallLine: 0.74, tallSky: 0.54, tallFar: 0.84 };
const EYE = { sky: 0.50, far: 0.80, fov: -4, line: 0.80, tallLine: 0.70, tallSky: 0.44, tallFar: 0.84 };
export const VIEWS = [
  { b: 0, ...LOOKUP, turn: 0, tall: 0 },                                     // the roof, he is small, the city and the sky are wide ...
  { b: 7, ...LOOKUP, sky: 0.62, turn: 18, tall: 6, far: 0.70, ease: 6 },     // ... close past him, the light of the comet over half the sky ...
  { b: 17, ...LOOKUP, sky: 0.67, line: 0.88, turn: -62, tall: -34, far: 0.62, tallSky: 0.62, tallLine: 0.80, tallFar: 0.74, tallSide: -1.8, ease: 9 },      // ... on round, without a stop, to her side: the comet is not in the picture yet ...
  { b: 25.5, ...LOOKUP, sky: 0.68, line: 0.88, turn: 2, tall: 0, tallSky: 0.62, tallLine: 0.79, ease: 7.5 },                       // ... and it comes in as we go round behind her
  { b: 35, ...LOOKUP, sky: 0.74, far: 1.15, fov: 14, turn: 0, tall: 0, line: 0.90, ease: 6 },    // the whole sky, and the name in it
  { b: 45.6, ...EYE, turn: -8, tall: -4, ease: 3 },                          // among strangers, at the height of their eyes
  { b: 56.4, ...EYE, turn: 8, tall: 3, ease: 6 },
  { b: 61, sky: 0.53, turn: 48, tall: 22, far: 1.2, fov: 6, line: 0.84, tallSky: 0.46, tallLine: 0.74, tallFar: 1.1, ease: 4 },      // back to back: quite from the side
  { b: 73, ...EYE, turn: 14, tall: 6, ease: 3 },
  { b: 76.4, sky: 0.44, turn: 0, tall: 0, far: 1.5, fov: 2, line: 0.82, tallSky: 0.38, tallLine: 0.74, tallFar: 1.2, ease: 3 },      // the whole city, and the sun
  { b: 83.9, ...shot('bridge'), turn: 80, tall: 64, ease: 6.2 },
  { b: 90.6, sky: 0.34, turn: 62, tall: 36, far: 1.06, fov: -6, line: 0.90, tallSky: 0.34, tallLine: 0.78, tallFar: 1.3, tallSide: 4, ease: 2.6 },     // she makes a cord: straight across the way
  { b: 95.4, sky: 0.40, turn: 8, tall: 2, far: 0.80, fov: -2, line: 0.78, tallSky: 0.36, tallLine: 0.70, tallFar: 0.80, ease: 4.4 },      // the dance: low over the boards
  { b: 102.6, ...LOOKUP, sky: 0.72, turn: -2, tall: -2, ease: 2.6 },
  { b: 107, sky: 0.56, turn: 0, tall: 0, far: 1.5, fov: 2, line: 0.86, tallSky: 0.46, tallLine: 0.74, tallFar: 1.2, ease: 2 },
  { b: 111.2, sky: 0.15, turn: -16, tall: 6, far: 2.0, fov: 4, line: 0.86, tallSky: 0.2, tallFar: 1.6, ease: 2.2 },
  { b: 115, ...LOOKUP, sky: 0.62, turn: 0, tall: 0, ease: 2.4 },
  { b: 121, sky: 0.52, turn: 30, tall: 12, far: 0.95, fov: 6, line: 0.84, tallSky: 0.44, tallLine: 0.78, tallFar: 0.9, ease: 3 },
  { b: 131, sky: 0.55, turn: 7.5, tall: 7.5, far: 0.9, fov: 4, line: 0.81, tallSky: 0.42, tallLine: 0.72, tallFar: 0.8, ease: 2 },       // his roof: the red tower to the right, the city hall, where the way goes, to the left ...
  { b: 137, sky: 0.42, turn: -6, tall: -4, far: 1.6, fov: 14, line: 0.74, tallSky: 0.38, tallFar: 1.3, ease: 4 },      // ... one flight ...
  { b: 141, sky: 0.30, turn: -6, tall: -4, far: 1.7, fov: 14, line: 0.70, tallSky: 0.30, tallFar: 1.4, ease: 3.6 },
  { b: 143.4, sky: 0.40, turn: -2, tall: -2, far: 0.95, fov: 2, line: 0.80, tallSky: 0.38, tallLine: 0.72, tallFar: 0.85, ease: 2.2 },   // ... to the old house
  { b: 146.4, sky: 0.56, turn: 2, tall: 2, far: 0.9, fov: 4, line: 0.84, tallSky: 0.48, tallLine: 0.74, tallFar: 0.85, ease: 2.6 },
  { b: 152.4, ...LOOKUP, sky: 0.58, turn: 24, tall: 12, ease: 4.6 },
  { b: 157.4, tilt: 9, turn: 0, tall: 0, far: 0.86, fov: 4, tallTilt: 7, tallFar: 0.9, ease: 4.2 },                  // the hands, from above
  // the last run: a new picture every four or five beats (LAST), each reached in a beat and a half, the way always in the same place
  { b: 162.4, sky: 0.26, turn: 40, tall: 20, far: 1.0, fov: 6, line: 0.72, tallSky: 0.30, tallFar: 1.0, ease: 3.4 },     // only feet and the cord
  { b: LAST[0] + 0.9, sky: 0.50, turn: 26, tall: 10, far: 1.25, fov: 4, line: 0.84, tallSky: 0.46, tallLine: 0.78, tallFar: 1.2, ease: 1.8 },      // both of them, the cord drawn tight
  { b: LAST[1] + 0.9, sky: 0.36, turn: 22, tall: 8, far: 1.0, fov: 0, line: 0.71, tallSky: 0.44, tallLine: 0.76, tallFar: 0.95, ease: 1.8 },      // her
<<<<<<< HEAD
  { b: LAST[2] + 1.1, sky: 0.36, turn: -10, tall: -4, far: 1.0, fov: 0, line: 0.71, tallSky: 0.44, tallLine: 0.76, tallFar: 0.95, ease: 2.4 },    // him
  { b: LAST[3] + 2.8, tilt: 10, turn: 0, tall: 0, far: 1.35, fov: 4, tallTilt: 4, tallFar: 1.15, ease: 3.2 },                                      // from above
  { b: LAST[4] + 1.6, sky: 0.22, turn: 0, tall: 0, far: 1.2, fov: 8, line: 0.76, tallSky: 0.24, tallLine: 0.74, tallFar: 1.0, ease: 2.6 },       // a little down again: they run away from us, one on each side of the way
  // after the last tap: she wakes, four seconds of her room, and the card comes
  { b: 182.8, ...IN, sky: 0.36, turn: -38, tall: -40, ease: 2.8 },
=======
  { b: LAST[2] + 0.9, sky: 0.36, turn: -18, tall: -8, far: 1.0, fov: 0, line: 0.71, tallSky: 0.44, tallLine: 0.76, tallFar: 0.95, ease: 1.8 },    // him
  { b: LAST[3] + 0.8, tilt: 32, turn: 0, tall: 0, far: 1.35, fov: 4, tallTilt: 26, tallFar: 1.15, ease: 1.5 },                                      // from above
  { b: LAST[4] + 0.7, sky: 0.34, turn: 6, tall: 2, far: 0.78, fov: 12, line: 0.76, tallSky: 0.34, tallLine: 0.74, tallFar: 0.8, ease: 1.3 },       // down again: they run over us
  // after the last tap, under the white: she wakes, four seconds before her paper doors, and the card comes
  { b: 180.7, turn: -38, tall: -43, sky: 0.36, line: 0.80, far: 1.55, fov: 10, tallSky: 0.43, tallLine: 0.745, tallFar: 1.2, ease: 1.1 },
  { b: 183.6, turn: -38, tall: -43, sky: 0.38, line: 0.74, far: 2.15, fov: 10, tallSky: 0.43, tallLine: 0.70, tallFar: 1.5, ease: 2.9 },      // (it stays back while the line runs on to the doors)
>>>>>>> 2e399a95117ad971129d4df7d56b958befe5d817
];

