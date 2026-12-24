// Chapter 4: the two of them look for each other in one city, for eight years, and find each other on the stairs.
// Only data, no Three.js: scripts read it too. The places are in places.js, the beats in chart.json, the story in STORY.md.
import { shot } from '../../shared/engine/shots.js';

const START = -36;

export const LEVEL = {
  id: 'your-name-4', title: { zh: '没什么大不了', en: 'Nandemonaiya' }, sub: { zh: '寻', en: 'Seek' }, line: 0x2f8fff,
  who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [164, 188, 200] },          // he, until they see each other through the glass; then she out of her station, he out of his, and she up to the stairs
  others: [
    { from: 0.5, to: 26, gone: 27.5, pts: ({ way }) => way(-2, 26).reverse().map(p => ({ beat: 24 - p.beat + 2.5, x: p.x - 2.7, z: p.z + 2.7 })) },      // she comes toward him over the bridge: they pass at 13
    { from: 49, to: 70, gone: 71.5, beside: -7.5, late: -3 },                                  // the same crossing, a green light ahead of him
    { from: 149, to: 170, gone: 172.5, beside: -12.4 },                                                                                                    // the other train
    { from: 212, to: 224, gone: 400, meet: 225, stop: 0.4 },                                                                                           // the last street, from the other end
  ],
  hero: { wide: { p: [-9.17, 9.48, -13.11], t: [3.88, 3.4, 2.47], fov: 48 }, tall: { p: [-7.76, 15.4, -17.53], t: [8.69, 3.4, 2.12], fov: 71.6 } },      // the first of VIEWS as it stands at the start: where chapter 3 left the camera
};
// how much of the picture is sky (shared/README.md): a third as a rule, half where the sky is what one looks at. Every place is seen
// from another side, and what it is about lies in the picture
export const VIEWS = [
  { b: START, turn: 0, tilt: -15, far: 1.15, look: 3.4, fov: 4 },                 // chapter 3's last picture, the same numbers
  { b: START + 3, ...shot('front', { turn: 58, tall: 50, far: 1.35, tallFar: 1.3, sky: 0.36 }), ease: 5 },      // his room, open on our side
  { b: -15.5, ...shot('side', { turn: 30, tall: 24, sky: 0.30, tallSky: 0.34, far: 1.05, tallFar: 1.0, line: 0.80, fov: -6 }), ease: 3.5 }, { b: -4, ...shot('side', { turn: 18, tall: 12, sky: 0.32, far: 1.1, line: 0.78, fov: 0 }), ease: 6 },
  { b: 1.5, ...shot('bridge'), ease: 5 }, { b: 24, ...shot('bridge') },
  { b: 30, ...shot('front', { turn: 40, tall: 34, sky: 0.46, far: 1.5 }), ease: 5 }, { b: 42, ...shot('low', { turn: 20, tall: 14, sky: 0.52 }), ease: 7 },
  { b: 50, sky: 0.42, turn: 2, far: 2.0, fov: 6, line: 0.78, ease: 5 }, { b: 59, ...shot('above', { turn: -14, tall: -8, far: 2.0 }), ease: 5 }, { b: 67, sky: 0.42, turn: 10, far: 1.8, fov: 6, ease: 5 },
  { b: 76, sky: 0.34, turn: 0, far: 1.25, fov: 8, ease: 5 }, { b: 86, sky: 0.34, turn: 5, far: 1.35, fov: 8, ease: 5 },                  // over the book, towards him
  { b: 92.5, ...shot('side', { turn: 40, tall: 30, sky: 0.42, far: 1.9, tallFar: 1.6 }), ease: 5 }, { b: 104, ...shot('wide', { turn: 28, tall: 20 }), ease: 8 },
  { b: 114.5, ...shot('bridge', { turn: 76, tall: 62, sky: 0.52, tallSky: 0.46, far: 1.25, tallFar: 1.2, line: 0.82 }), ease: 5 }, { b: 128, ...shot('bridge', { turn: 72, tall: 60, sky: 0.50, tallSky: 0.46, far: 1.3, tallFar: 1.2, line: 0.81 }), ease: 6 },      // he looks at the city over the trees
  { b: 132.5, ...shot('front', { sky: 0.42, turn: 60, tall: 48, far: 1.4, tallFar: 1.3 }), ease: 5 }, { b: 146, ...shot('front', { sky: 0.40, turn: 52, tall: 40, far: 1.35, tallFar: 1.3 }), ease: 6 },
  { b: 153, ...shot('side', { turn: 34, tall: 26, sky: 0.32, tallSky: 0.36, far: 1.15, tallFar: 1.05, line: 0.80, fov: -4 }), ease: 6 }, { b: 162.4, ...shot('side', { turn: 60, tall: 46, sky: 0.36, tallSky: 0.38, far: 0.86, tallFar: 0.84, line: 0.86, tallLine: 0.78, fov: -8 }), ease: 6 }, { b: 166, ...shot('side', { turn: 60, tall: 46, sky: 0.36, tallSky: 0.38, far: 0.86, tallFar: 0.84, line: 0.86, tallLine: 0.78, fov: -8 }) }, { b: 170, sky: 0.32, turn: -8, far: 1.4, fov: 6, ease: 4.5 },  // two trains side by side; they see each other at 164
  { b: 177.5, ...shot('front', { sky: 0.62, tallSky: 0.55, turn: 50, tall: 44, line: 0.86 }), ease: 5 }, { b: 180.5, ...shot('front'), ease: 3 }, { b: 187, ...shot('front') },       // the whole sky first, then down into the street
  { b: 190, ...shot('front', { turn: 58 }), ease: 3 }, { b: 198, ...shot('front', { turn: 52, sky: 0.42 }) },
  { b: 205, sky: 0.42, turn: -20, tall: -12, far: 1.3, fov: 10, ease: 7 }, { b: 215, sky: 0.36, turn: -2, tall: 0, far: 1.3, tallFar: 1.75, fov: 12, ease: 8 },      // along the side of the hill: the city on the left, a long way down
  { b: 225, ...shot('low', { turn: -6, tall: -4, sky: 0.46, far: 1.25, fov: 0, line: 0.84, tallFar: 1.5 }), ease: 7 },      // from low down, straight up the long stairs
  { b: 235, ...shot('side', { turn: -64, tall: -66, sky: 0.52, tallSky: 0.5, far: 0.9, line: 0.84, tallLine: 0.8, tallFar: 1.2, fov: -6 }), ease: 9 }, { b: 241, ...shot('side', { turn: -64, tall: -66, sky: 0.55, tallSky: 0.5, far: 0.78, line: 0.88, tallLine: 0.8, tallFar: 1.1, fov: -8 }), ease: 6 },      // and round to the side: the two of them face to face, the sun between them
];
