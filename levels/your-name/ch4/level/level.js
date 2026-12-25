// Chapter 4: the two of them look for each other in one city, for eight years, and find each other on the stairs.
// Only data, no Three.js: scripts read it too. The places are in places.js, the beats in chart.json, the story in STORY.md.
import { shot } from '../../shared/engine/shots.js';

const START = -36;

export const LEVEL = {
  id: 'your-name-4', title: { zh: '没什么大不了', en: 'Nandemonaiya' }, sub: { zh: '第四章', en: 'Chapter four', ja: '第四章' }, line: 0x2f8fff,
  who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [164, 188, 200] },          // he, until they see each other through the glass; then she out of her station, he out of his, and she up to the stairs
  others: [
    { from: 0.5, to: 26, gone: 27.5, pts: ({ way }) => way(-2, 26).reverse().map(p => ({ beat: 24 - p.beat + 2.5, x: p.x - 2.7, z: p.z + 2.7 })) },      // she comes toward him over the bridge: they pass at 13
    { from: 49, to: 70, gone: 71.5, beside: -5.2, late: -3 },                                  // the same crossing, a green light ahead of him
    { from: 149, to: 158, gone: 161, beside: -12.4 },                                          // the other train, as long as one looks at both from above
    { from: 211, to: 224, gone: 400, stop: 0.4, pts: ({ way }) => { const p = way(211, 224), e = p[p.length - 1], K = 0.38, S = 2.3; return p.map(q => ({ beat: q.beat, x: e.x + S - K * (q.z - e.z), z: e.z - S + K * (q.x - e.x) })); } },      // the last street, from the other end: he comes along the foot of the hill, her steps turned a quarter round and shorter; the two last ones run together at the foot of the stairs
  ],
  close: [      // the stairs, after the last tap: they pass each other; then her face, and he up there behind her; and a little nearer
    { b: 228, ease: 5.5, from: 224, wide: { p: [-5.4, 3.4, 4.2], t: [2.7, 4.7, 13.6], fov: 44 }, tall: { p: [-3.4, 4.3, -3.2], t: [2.0, 5.4, 13.4], fov: 63 } },
    { b: 233.5, ease: 4.2, from: 224, wide: { p: [2.7, 3.1, 2.8], t: [1.0, 4.9, 15.0], fov: 46 }, tall: { p: [2.9, 3.4, -1.2], t: [2.0, 5.3, 15.0], fov: 62 } },
    { b: 241, ease: 6, from: 224, wide: { p: [3.0, 3.1, 3.4], t: [1.3, 4.9, 15.0], fov: 44 }, tall: { p: [3.1, 3.3, -0.3], t: [2.1, 5.1, 15.0], fov: 60 } }],
  hero: { wide: { p: [-9.5, 7.2, -10.6], t: [9, 3.4, 0.9], fov: 42 }, tall: { p: [-9.5, 9.5, -10.2], t: [9, 3.6, 0.9], fov: 60 } },      // along his desk, the lamp, and him at the far end; the head of the line close by
};
// how much of the picture is sky (shared/README.md): a third as a rule, half where the sky is what one looks at. Every place is seen
// from another side, and what it is about lies in the picture
export const VIEWS = [
  { b: START, ...shot('front', { turn: 50, tall: 42, far: 0.95, tallFar: 0.9, sky: 0.36 }) },      // close by: the head of the line is found at once
  { b: START + 3, ...shot('front', { turn: 58, tall: 50, far: 1.35, tallFar: 1.3, sky: 0.36 }), ease: 5 }, { b: -23.5, ...shot('front', { turn: 32, tall: 23, far: 1.35, tallFar: 1.3, sky: 0.40 }), ease: 5 },      // his room, open on our side
  { b: -17.5, sky: 0.32, line: 0.74, turn: 6, far: 0.70, fov: 10, tall: 1, tallSky: 0.24, tallFar: 0.95, tallLine: 0.68, ease: 2.6 }, { b: -8.5, sky: 0.32, line: 0.74, turn: -9, far: 0.70, fov: 10, tall: -13, tallSky: 0.24, tallFar: 0.95, tallLine: 0.68, ease: 7.5 }, { b: -4, sky: 0.32, line: 0.74, turn: -8, far: 0.70, fov: 10, tall: -12, tallSky: 0.24, tallFar: 0.95, tallLine: 0.68, ease: 4.5 },      // in the crowded train, a little over the heads
  { b: 1.5, sky: 0.62, line: 0.84, turn: 32, far: 1.8, fov: 14, tall: 24, tallSky: 0.5, tallLine: 0.78, tallFar: 1.7, ease: 4.2 }, { b: 13.6, sky: 0.62, line: 0.84, turn: 32, far: 1.8, fov: 14, tall: 24, tallSky: 0.5, tallLine: 0.78, tallFar: 1.7 }, { b: 19, ...shot('low', { turn: -14, tall: -14, sky: 0.46, far: 1.1 }), ease: 5 },
  { b: 30, ...shot('front', { turn: 40, tall: 34, sky: 0.50, far: 1.45 }), ease: 5 }, { b: 41, ...shot('low', { turn: 5, tall: -5, sky: 0.56 }), ease: 7 },
  { b: 50, sky: 0.42, turn: 2, far: 2.0, fov: 6, line: 0.78, ease: 5 }, { b: 59, ...shot('above', { turn: -14, tall: -8, far: 2.0 }), ease: 5 }, { b: 63.8, sky: 0.46, line: 0.80, turn: 0, far: 1.05, fov: 8, tall: 0, tallSky: 0.45, tallLine: 0.75, tallFar: 0.88, tallSide: 1.5, ease: 4.6 }, { b: 68.4, sky: 0.46, line: 0.80, turn: 3, far: 1.05, fov: 8, tall: 2, tallSky: 0.45, tallLine: 0.75, tallFar: 0.88, tallSide: 1.5, ease: 4.6 }, 
 
  { b: 75.4, sky: 0.34, turn: 0, far: 1.25, fov: 8, ease: 4 }, { b: 86, sky: 0.34, turn: 5, far: 1.35, fov: 8, ease: 5 },                  // over the book, towards him
  { b: 92.5, ...shot('side', { turn: 40, tall: 30, sky: 0.42, far: 1.9, tallFar: 1.6 }), ease: 5 }, { b: 102.5, sky: 0.27, turn: 86, tall: 70, tallSky: 0.33, far: 3.0, tallFar: 2.6, line: 0.86, tallLine: 0.8, fov: 12, ease: 6 }, { b: 109, sky: 0.27, turn: 80, tall: 64, tallSky: 0.33, far: 3.0, tallFar: 2.6, line: 0.86, tallLine: 0.8, fov: 12, ease: 5 },      // from high up on the hill: the whole round lake
  { b: 114.5, ...shot('bridge', { turn: 72, tall: 60, sky: 0.585, tallSky: 0.52, far: 1.1, tallFar: 1.2, tallSide: 0.8, fov: 8, line: 0.855, tallLine: 0.77 }), ease: 5 }, { b: 121.6, ...shot('bridge', { turn: 68, tall: 57, sky: 0.575, tallSky: 0.52, far: 1.14, tallFar: 1.2, tallSide: 0.8, fov: 8, line: 0.85, tallLine: 0.77 }), ease: 5 }, { b: 126.4, ...shot('bridge', { turn: 14, tall: 6, sky: 0.50, tallSky: 0.46, far: 1.05, tallFar: 1.0, fov: 10, line: 0.82, tallLine: 0.76 }), ease: 4.8 },      // low under the trees: the flowers fill the picture, the city stands in the gaps
  { b: 133.6, sky: 0.47, line: 0.79, turn: 5, far: 0.98, fov: 8, tall: -4, tallSky: 0.40, tallFar: 0.90, tallLine: 0.78, tallSide: 0.6, ease: 7.5 }, { b: 139.6, sky: 0.45, line: 0.77, turn: 3, far: 0.64, fov: 8, tall: -4, tallSky: 0.40, tallFar: 0.86, tallLine: 0.77, tallSide: 1.3, ease: 4.5 }, { b: 141, sky: 0.45, line: 0.77, turn: 4, far: 0.64, fov: 8, tall: -4, tallSky: 0.40, tallFar: 0.86, tallLine: 0.77, tallSide: 1.3 }, { b: 146, sky: 0.47, line: 0.80, turn: 32, far: 1.0, fov: 8, tall: 20, tallSky: 0.40, tallFar: 0.95, tallLine: 0.78, tallSide: 1.0, ease: 5 },      // the hall of the station, along its whole length
  { b: 151, sky: 0.17, line: 0.80, turn: 48, far: 2.1, tall: 46, tallSky: 0.17, tallLine: 0.72, tallFar: 1.6, ease: 5 }, { b: 156.8, sky: 0.17, line: 0.80, turn: 52, far: 2.1, tall: 50, tallSky: 0.17, tallLine: 0.72, tallFar: 1.6, ease: 5.8 },      // from above: two trains side by side in the yard, two lines in step
  { b: 162.7, sky: 0.36, turn: 74, far: 1.25, fov: -8, line: 0.86, tall: 58, tallSky: 0.40, tallFar: 1.60, tallLine: 0.80, tallSide: 2, ease: 5.9 }, { b: 165.4, sky: 0.36, turn: 74, far: 1.25, fov: -8, line: 0.86, tall: 58, tallSky: 0.40, tallFar: 1.60, tallLine: 0.80, tallSide: 2 },      // window to window: they see each other at 164
  { b: 169.9, sky: 0.40, turn: -4, far: 0.70, fov: 10, line: 0.82, tall: -6, tallSky: 0.44, tallFar: 0.95, tallLine: 0.74, ease: 4.5 }, { b: 171.9, sky: 0.40, turn: -4, far: 0.70, fov: 10, line: 0.82, tall: -6, tallSky: 0.44, tallFar: 0.95, tallLine: 0.74 }, { b: 174.4, sky: 0.42, turn: 33, far: 0.70, fov: 10, line: 0.82, tall: 10, tallSky: 0.48, tallFar: 1.0, tallLine: 0.76, ease: 2.5 },      // the camera comes in by the left wall, under the lamps, and rides along
  { b: 177.5, sky: 0.60, tallSky: 0.52, turn: 24, tall: 16, line: 0.86, tallLine: 0.80, far: 1.15, tallFar: 1.1, fov: 10, ease: 3 }, { b: 181.5, ...shot('low', { turn: 27, tall: 22, sky: 0.46, far: 1.15, tallFar: 1.1 }), ease: 4 }, { b: 187, ...shot('low', { turn: 37, tall: 30, sky: 0.45, far: 1.3, tallFar: 1.25 }), ease: 5 },       // the whole sky first, then down into the street
  { b: 190, ...shot('low', { turn: 14, tall: 8, sky: 0.47, far: 0.98, tallFar: 0.95 }), ease: 3 }, { b: 194, ...shot('low', { turn: 18, tall: 12, sky: 0.47, far: 1.05, tallFar: 1.0 }), ease: 4 }, { b: 198.5, ...shot('front', { turn: 48, tall: 40, sky: 0.42 }), ease: 4 },
  { b: 205, sky: 0.42, turn: -20, tall: -30, far: 1.3, fov: 10, ease: 7 }, { b: 215, sky: 0.36, turn: -2, tall: 0, far: 1.3, tallFar: 1.75, fov: 12, ease: 8 },      // along the side of the hill: the city on the left, a long way down
  { b: 221, sky: 0.40, turn: -15, tall: -10, far: 1.35, tallFar: 1.7, fov: 9, ease: 4.2 }, { b: 224, ...shot('low', { turn: -11, tall: -7, sky: 0.44, far: 1.3, fov: 2, line: 0.84, tallFar: 1.55 }), ease: 3 },      // from low down, straight up the long stairs
];
