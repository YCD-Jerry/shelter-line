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

// Where the camera stands (engine/camera.js). One steady view to a place, chosen so that the way is read; it goes over to
// the next while the place changes. Only five times does it move for the story, where hardly anything is tapped: marked !
export const VIEWS = [
  { b: 0, turn: 8, tall: 1, tilt: -12, tallTilt: -24, far: 1.14, look: 2.4, fov: 6 },
  { b: 18, turn: 6, tall: 2, tilt: -10, far: 1.18, look: 2.4, fov: 6, ease: 5 },
  { b: 33, turn: 0, tilt: -10, far: 1.18, look: 2.4, fov: 6, ease: 3 },
  { b: 37.8, turn: -17, tall: -12, tilt: -6, tallTilt: -10, far: 2.1, look: 6.8, fov: 12, ease: 2.2 },          // ! the lake under the mist: the eyes go up from the path
  { b: 42, turn: 0, tilt: -10, far: 1.18, look: 2.6, fov: 6, ease: 3 },
  { b: 53.4, turn: -3, tilt: -31, far: 1.0, look: 6.3, fov: -7, ease: 1.7 },          // ! nobody taps: up to the footbridge, and the day is over
  { b: 55.1, turn: 0, tilt: -10, far: 1.18, look: 2.6, fov: 6, ease: 1.5 },
  { b: 62, turn: 0, tilt: -9, far: 1.16, look: 2.4, fov: 5, ease: 4 },
  { b: 73, turn: 2, tilt: -12, far: 1.6, look: 4.8, fov: 13, ease: 3.2 },            // ! the crater opens
  { b: 82, turn: 0, tilt: -10, far: 1.26, look: 3.0, fov: 8, ease: 6 },
  { b: 91, turn: 2, tilt: -8, far: 1.06, look: 1.8, fov: 4, ease: 4 },
  { b: 106, turn: 0, tilt: -11, far: 1.22, look: 3.0, fov: 7, ease: 4 },
  { b: 122, turn: 0, tilt: -22, far: 1.3, look: 6.4, fov: 13, ease: 4 },             // ! the sun, and somebody coming out of it
  { b: 135.6, turn: 0, tilt: 2, far: 1.75, look: 0, fov: 8, ease: 2 },               // ! dark, and nobody: seen from far off
  { b: 143, turn: 6, tall: 2, tilt: -10, far: 1.22, look: 2.6, fov: 7, ease: 5 },
  { b: 157.9, turn: -3, tall: -3, tilt: -28, tallTilt: -34, far: 1.3, look: 11.5, fov: 18, ease: 2.4 },// ! up, to the comet
  { b: 162.6, turn: 0, tilt: -17, far: 1.24, look: 5.6, fov: 14, ease: 3.2 },
  { b: 178.6, turn: 0, tilt: -12, far: 1.0, look: 2.4, fov: 6, ease: 3.4 },
  { b: 182.6, turn: -4, tilt: -14, far: 1.02, look: 2.6, fov: 6, ease: 3 },
  // the passage after the song
  { b: 187.4, turn: -14, tall: -6, tilt: -19, far: 1.7, look: 4.6, fov: 12, ease: 4.4 },
  { b: 193.4, turn: -11, tall: -6, tilt: -20, far: 2.1, look: 5.4, fov: 12, ease: 5 },
  { b: 197.4, turn: -8, tilt: -13, far: 1.0, look: 2.6, fov: 6, ease: 3.4 },
  { b: 203.6, turn: -8, tilt: -15, far: 0.92, look: 2.6, fov: 5, ease: 4.4 },
];
