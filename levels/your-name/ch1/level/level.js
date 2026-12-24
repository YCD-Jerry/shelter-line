// The chapter's name, who the line is and how the camera sees it. Only data, no Three.js: scripts read it too. Its places
// are in places.js, its beats in chart.json, what each part tells in ../STORY.md.
import { shot } from '../../shared/engine/shots.js';

const RED = 0xe62a2a, BLUE = 0x2f8fff;
// its way from beat a to beat b when it comes the other way and goes by at beat `at`, `by` metres to the right: our own way, run backwards
const toward = (way, at, a, b, by) => way(2 * at - b, 2 * at - a).reverse().map(p => ({ beat: 2 * at - p.beat, x: p.x + by, z: p.z - by }));
export const LEVEL = {
  id: 'your-name-1', title: { zh: '梦灯笼', en: 'Dream Lantern' }, sub: { zh: '第一章 梦', en: 'One. The dream' },
  line: RED,
  // red is she, blue is he: the colour says whose mind it is, the place whose body. Through the gate he wakes in her; in Tokyo it is her,
  // in his; he goes looking, and falls into her day; at nightfall he is gone, and the one left on the rim is she
  who: { a: RED, b: BLUE, swaps: [24, 40, 72, 134] },
  // the only two times the other one is there: it comes the other way along the rim and goes by; and years later it walks across the street
  others: [
    { from: 119, to: 134, gone: 136, pts: ({ way }) => toward(way, 128, 119, 134, 2.6) },
    { from: 161, to: 176, gone: 176.4, beside: -4.2, fade: 1 },
  ],
  // the title's own view, in metres from where the line starts: low on the mats, straight at the paper doors, the braiding stand
  // before them and the line where she would sit
  hero: { wide: { p: [2.3, 3.7, -7.9], t: [2.0, 3.0, 7.6], fov: 46 }, tall: { p: [1.7, 4.0, -8.1], t: [1.6, 3.0, 7.6], fov: 64 } },
};

// Where the camera stands (engine/camera.js): sky says how far down the horizon lies. Low, so that the sky is in every
// picture; every place looks another way, so that what it is there for (a lake, a tree, the sun, the comet) stands in it.
// It goes over to the next while the place changes; where hardly anything is tapped it moves for the story: marked !
// One place, one way of looking at it (engine/shots.js). House: from the mats. Village: a long lens on the red gate. Lake: wide.
// Tokyo: low between the houses, then from above on the crossing, then a long lens on the bridge and the sun behind it.
// Station: behind the line, the train beside it. Crater: wide, then low in the flowers. Rim: wide over the clouds, a long lens on the two, low and dark.
// The night: from above over the stalls, then down low and up to the comet. The stairs: a long lens. The house once more.
const IN = { far: 0.86, fov: 10, tallSky: 0.43, tallFar: 0.66 };
export const VIEWS = [
  { b: 0, ...IN, sky: 0.42, turn: -26, tall: -22, line: 0.76 },
  { b: 7.5, ...IN, sky: 0.34, turn: 2, tall: 0, ease: 5 },
  { b: 18.6, ...shot('tele', { turn: -8, tall: -5, sky: 0.4 }), ease: 4 },              // ! the red gate
  { b: 24.9, ...shot('low', { turn: 5, tall: 3, sky: 0.48, far: 0.95 }), ease: 3.6 },   // ! red turns to blue between them
  { b: 30.4, ...shot('follow', { turn: 8, tall: 3 }), ease: 3.4 },
  { b: 34, ...shot('wide', { turn: -14, tall: -10, sky: 0.44 }), ease: 2.6 },
  { b: 37.8, ...shot('wide', { turn: -20, tall: -13, sky: 0.46 }), ease: 2.6 },         // ! the lake under the mist
  { b: 42.4, ...shot('low', { turn: 6, tall: 4, sky: 0.48, far: 0.95 }), ease: 2.6 },   // ! her, in his town
  { b: 48.4, ...shot('above', { turn: -6, tall: -4 }), ease: 3.6 },                     // ! umbrellas
  { b: 53.8, ...shot('tele', { turn: -3, tall: -2, sky: 0.48 }), ease: 2.4 },           // ! nobody taps: the footbridge, and the day is over
  { b: 63.4, ...shot('follow', { turn: 6, tall: 2, sky: 0.42, fov: 12 }), ease: 4.6 },
  { b: 73.4, ...shot('wide', { turn: -4, tall: -3, sky: 0.42 }), ease: 3.2 },           // ! the crater opens
  { b: 82.6, ...shot('low', { turn: -9, tall: -4, sky: 0.48, far: 1.0 }), ease: 5 },    // ! the tree
  { b: 89.6, sky: 0.3, turn: 8, tall: 3, far: 1.02, fov: 6, ease: 3.4 },
  { b: 95.2, sky: 0.46, turn: -8, tall: -4, far: 0.95, fov: 9, ease: 3.4 },             // ! the painting at the end of the cave
  { b: 99.6, sky: 0.56, turn: -7, tall: -5, far: 1.25, fov: 13, ease: 2.6 },            // ! it is the sky now
  { b: 110.4, ...shot('wide', { turn: -30, tall: -10, sky: 0.46, far: 1.8 }), ease: 5 },             // ! one: the sea of clouds
  { b: 125, ...shot('tele', { turn: -4, tall: -6, sky: 0.5, far: 1.9 }), ease: 5 },     // ! two: both of them, and the light between
  { b: 136.4, ...shot('low', { turn: 24, tall: 4, sky: 0.5, far: 1.3, fov: 10 }), ease: 3.4 },       // ! three: dark, and one of them
  { b: 145.4, ...shot('above', { turn: -10, tall: -6, tilt: 34 }), ease: 4.4 },         // the stalls and their lanterns
  { b: 152.2, ...shot('low', { turn: 2, tall: 0, sky: 0.5, far: 1.0 }), ease: 4 },
  { b: 157.6, ...shot('low', { turn: -26, tall: -24, sky: 0.58, far: 1.2 }), ease: 2.8 },            // ! up, to the comet
  { b: 163.4, ...shot('tele', { turn: -4, tall: -4, sky: 0.42 }), ease: 3.2 },          // the stairs at the end of the street
  { b: 172.4, sky: 0.5, turn: -4, tall: -12, far: 1.05, fov: 9, ease: 4.6 },
  { b: 178.4, ...IN, sky: 0.36, turn: -8, tall: -10, ease: 3 },
  // the passage after the song: one more day, along one floor, to the door
  { b: 184.4, ...IN, sky: 0.36, turn: -38, tall: -40, ease: 5 },
  { b: 189.4, ...IN, sky: 0.42, turn: 12, tall: 22, far: 0.8, tallSky: 0.45, ease: 4.4 },          // ! she stands and looks over the lake
  { b: 198.6, ...IN, sky: 0.36, turn: -40, tall: -42, ease: 4.4 },
];
