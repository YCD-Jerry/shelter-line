// Chapter 4: the two of them look for each other in one city, for eight years, and find each other on the stairs.
// Only data, no Three.js: scripts read it too. The places are in places.js, the beats in chart.json, the story in STORY.md.
import { shot } from '../../shared/engine/shots.js';

export const LEVEL = {
  id: 'your-name-4', title: { zh: '没什么大不了', en: 'Nandemonaiya' }, sub: { zh: '寻', en: 'Seek' }, line: 0x2f8fff,
  who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [164] },          // he until they see each other through the glass, she from then on
  others: [
    { from: 29.5, to: 47, gone: 48, pts: ({ way }) => way(27, 44.5).reverse().map(p => ({ beat: 74 - p.beat, x: p.x - 2.7, z: p.z + 2.7 })) },      // she comes toward him over the bridge: they pass at 37
    { from: 49, to: 60, gone: 61, beside: -11.5, late: -4 }, { from: 62, to: 70, gone: 71.5, beside: -11.5, late: -2.5 },                                  // the next street: always a crossing ahead; nearer the second time, and still not there
    { from: 149, to: 170, gone: 172.5, beside: -12.4 },                                                                                                    // the other train
    { from: 212, to: 224, gone: 400, meet: 225, stop: 0.4 },                                                                                           // the last street, from the other end
  ],
  hero: { wide: { p: [-9.17, 9.48, -13.11], t: [3.88, 3.4, 2.47], fov: 48 }, tall: { p: [-7.76, 15.4, -17.53], t: [8.69, 3.4, 2.12], fov: 71.6 } },      // the first of VIEWS as it stands at the start: where chapter 3 left the camera
};
// how much of the picture is sky (shared/README.md): a third as a rule, half where the sky is what one looks at. Every place is seen
// from another side, and what it is about lies in the picture
export const VIEWS = [
  { b: 0, turn: 0, tilt: -15, far: 1.15, look: 3.4, fov: 4 },                 // chapter 3's last picture, the same numbers
  { b: 6, sky: 0.36, turn: 14, tall: -7, far: 1.25, fov: 8, ease: 5 }, { b: 14, sky: 0.46, turn: 12, tall: -8, far: 1.25, fov: 8, ease: 6 }, { b: 24, ...shot('side', { turn: 46, tall: 22, sky: 0.4, far: 1.15 }), ease: 5 }, { b: 29.5, sky: 0.42, turn: 4, tall: -6, far: 1.3, fov: 8, ease: 5 },         // the first snow: the old moat on the right, the train across it
  { b: 35.5, sky: 0.5, turn: 0, far: 1.3, fov: 8, ease: 7 }, { b: 42, sky: 0.46, turn: 0, far: 1.3, fov: 8 },           // the footbridge across the evening
  { b: 51, ...shot('above', { turn: 10, tall: 4, tilt: 26, tallTilt: 18, far: 2.0, tallFar: 1.5 }), ease: 5 }, { b: 58, ...shot('above', { turn: 22, tall: 8, tilt: 24, tallTilt: 18, far: 2.0, tallFar: 1.5 }), ease: 6 }, { b: 64.5, ...shot('low', { turn: 16, tall: 8, sky: 0.46, tallSky: 0.44, far: 1.0, tallFar: 1.1 }), ease: 5 }, { b: 70.5, ...shot('tele', { turn: 6, tall: 4, sky: 0.36, far: 2.0, fov: -14 }), ease: 5 },     // the years go by
  { b: 76, sky: 0.4, turn: 0, far: 1.12, fov: 10, ease: 5 }, { b: 86, sky: 0.36, turn: 4, far: 1.2, fov: 10, ease: 8 }, { b: 92.5, sky: 0.46, turn: 0, far: 1.3, fov: 10, ease: 5 },                  // the reading room; the winter street behind it
  { b: 99, ...shot('tele', { sky: 0.58, tallSky: 0.52, turn: 0, tall: 0, far: 1.9, fov: -8 }), ease: 6 }, { b: 105, ...shot('tele', { sky: 0.58, tallSky: 0.52, turn: 0, tall: 0, far: 1.9, fov: -8 }) },       // the comet over the school
  { b: 117, sky: 0.4, turn: -16, far: 1.3, fov: 10, ease: 7 }, { b: 129, sky: 0.46, turn: -14, far: 1.3, fov: 10, ease: 9 }, { b: 142, sky: 0.36, turn: -6, far: 1.35, fov: 10, ease: 11 },  // the terrace: the tracks and that tower on the left
  { b: 153, sky: 0.26, turn: 4, far: 1.4, fov: 6, ease: 6 }, { b: 162.4, ...shot('side', { turn: 28, tall: 24, sky: 0.30, tallSky: 0.36, far: 1.15, tallFar: 0.95, line: 0.84, tallLine: 0.76, fov: -17 }), ease: 7 }, { b: 165, ...shot('side', { turn: 28, tall: 24, sky: 0.30, tallSky: 0.36, far: 1.15, tallFar: 0.95, line: 0.84, tallLine: 0.76, fov: -17 }) }, { b: 170, sky: 0.32, turn: -8, far: 1.4, fov: 6, ease: 4.5 },  // two trains side by side; they see each other at 164
  { b: 177.5, sky: 0.52, turn: 0, far: 1.3, fov: 16, ease: 6.5 }, { b: 187, sky: 0.5, turn: 0, far: 1.3, fov: 16 },       // out of the station: the light over the city
  { b: 194, ...shot('above', { turn: 4, tall: 0, tilt: 28, tallTilt: 18, far: 1.8, tallFar: 1.4 }), ease: 5.5 }, { b: 198, ...shot('above', { turn: -8, tall: -4, tilt: 26, tallTilt: 18, far: 1.8, tallFar: 1.4 }) },                // looking for each other
  { b: 205, sky: 0.42, turn: -20, tall: -12, far: 1.3, fov: 10, ease: 7 }, { b: 215, sky: 0.36, turn: -2, tall: 0, far: 1.3, tallFar: 1.75, fov: 12, ease: 8 },      // along the side of the hill: the city on the left, a long way down
  { b: 225, ...shot('low', { turn: -6, tall: -4, sky: 0.46, far: 1.25, fov: 0, line: 0.84, tallFar: 1.5 }), ease: 7 },      // from low down, straight up the long stairs
  { b: 235, ...shot('side', { turn: -64, tall: -66, sky: 0.52, tallSky: 0.5, far: 0.9, line: 0.84, tallLine: 0.8, tallFar: 1.2, fov: -6 }), ease: 9 }, { b: 241, ...shot('side', { turn: -64, tall: -66, sky: 0.55, tallSky: 0.5, far: 0.78, line: 0.88, tallLine: 0.8, tallFar: 1.1, fov: -8 }), ease: 6 },      // and round to the side: the two of them face to face, the sun between them
];
