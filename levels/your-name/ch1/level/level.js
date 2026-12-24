// The chapter's name, who the line is and how the camera sees it. Only data, no Three.js: scripts read it too. Its places
// are in places.js, its beats in chart.json, what each part tells in ../STORY.md.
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
export const VIEWS = [
  { b: 0, sky: 0.40, turn: -26, tall: -22, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10 },
  { b: 7.5, sky: 0.33, turn: 2, tall: 0, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 5 },
  { b: 17.6, sky: 0.33, turn: -10, tall: -5, far: 1.12, fov: 8, ease: 4 },
  { b: 24.4, sky: 0.46, turn: 7, tall: 3, far: 1.12, fov: 8, ease: 5 },
  { b: 33.6, sky: 0.42, turn: -14, tall: -10, far: 1.3, fov: 10, ease: 3 },
  { b: 37.8, sky: 0.45, turn: -18, tall: -13, far: 1.9, fov: 12, ease: 2.6 },          // ! the lake under the mist
  { b: 42, sky: 0.31, turn: 10, tall: 4, far: 1.1, fov: 8, ease: 3 },
  { b: 53.4, sky: 0.5, turn: -3, far: 1.05, fov: 6, ease: 1.9 },          // ! nobody taps: up to the footbridge, and the day is over
  { b: 56, sky: 0.36, turn: -8, tall: -3, far: 1.1, fov: 8, ease: 2.4 },
  { b: 62, sky: 0.3, turn: 6, tall: 2, far: 1.1, fov: 8, ease: 4 },
  { b: 73, sky: 0.40, turn: -4, far: 1.2, fov: 12, ease: 3.2 },            // ! the crater opens
  { b: 82.6, sky: 0.46, turn: -9, tall: -4, far: 1.15, fov: 8, ease: 6 },
  { b: 89.6, sky: 0.3, turn: 8, tall: 3, far: 1.02, fov: 6, ease: 4 },
  { b: 95.2, sky: 0.46, turn: -8, tall: -4, far: 0.95, fov: 9, ease: 3.4 },            // ! the painting at the end of the cave
  { b: 99.6, sky: 0.56, turn: -7, tall: -5, far: 1.25, fov: 13, ease: 2.6 },           // ! it is the sky now
  { b: 110.4, sky: 0.46, turn: -30, tall: -8, far: 1.1, fov: 12, ease: 5 },            // ! one: the sea of clouds
  { b: 124.6, sky: 0.5, turn: -4, tall: -6, far: 1.0, fov: 10, ease: 4.4 },             // ! the sun, and somebody coming out of it
  { b: 135.8, sky: 0.48, turn: 24, tall: 4, far: 1.5, fov: 12, ease: 3.4 },               // ! dark, and nobody
  { b: 143, sky: 0.33, turn: -8, tall: -4, far: 1.15, fov: 8, ease: 5 },
  { b: 151.6, sky: 0.46, turn: 4, tall: 2, far: 1.15, fov: 9, ease: 6 },
  { b: 157.4, sky: 0.56, turn: -26, tall: -6, far: 1.2, fov: 14, ease: 2.6 },// ! up, to the comet
  { b: 162.6, sky: 0.38, turn: 5, tall: 2, far: 1.15, fov: 11, ease: 3.2 },
  { b: 172, sky: 0.5, turn: -4, tall: -12, far: 1.05, fov: 9, ease: 5 },
  { b: 178.4, sky: 0.33, turn: -8, tall: -10, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 3 },
  // the passage after the song: one more day, along one floor, to the door
  { b: 184.4, sky: 0.36, turn: -38, tall: -40, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 5 },
  { b: 189.4, sky: 0.42, turn: 12, tall: 22, far: 0.8, tallSky: 0.45, tallFar: 0.66, fov: 10, ease: 4.4 },          // ! she stands and looks over the lake
  { b: 198.6, sky: 0.36, turn: -40, tall: -42, far: 0.86, tallSky: 0.43, tallFar: 0.66, fov: 10, ease: 4.4 },
];
