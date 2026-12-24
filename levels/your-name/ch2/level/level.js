// Chapter 2, Zenzenzense: two people live each other's days; then it stops, he goes to look for her, and the town is not
// there. (STORY.md) The colour of the line is whose mind it is, the place is whose body: red she, blue he.
// The beats at which the story turns, all of them at the start of a sung line or of the band:
export const T = { FIRST: 15.5, CITY: 32, BACK: 56, TOWN2: 87, CITY2: 98, TOWN3: 107, CITY3: 114, FEAST: 122, OUT: 128, GONE: 132, RIM: 148, BAND: 164, BOWL: 196, STONES: 212, THERE: 221, DOOR: 238.7 };

export const LEVEL = {
  id: 'your-name-2', title: { zh: '前前前世', en: 'Zenzenzense', ja: '前前前世' }, sub: { zh: '第二章', en: 'Chapter two', ja: '第二章' },
  line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [T.FIRST, T.CITY, T.BACK, T.CITY2, T.TOWN3, T.CITY3, T.OUT] },
  // the paper door of her house, just opened, and the morning in it
  hero: { wide: { p: [-9, 2.8, -7.5], t: [9, 3.6, 4], fov: 46 }, tall: { p: [-12, 3.6, -7], t: [8, 4.6, 1.5], fov: 64 } },
};

// Five moves, each where the story turns; in between the camera only shows the way
export const VIEWS = [
  { b: 0, turn: 0, tilt: -4, far: 1.05 },
  { b: 8, turn: 0, tilt: 1, far: 1.06, ease: 7 },
  { b: 36, turn: 0, tilt: -20, far: 1.16, look: 4.2, fov: 8, ease: 5 },            // 1: her first look at the city: up
  { b: 47, turn: 0, tilt: 1, far: 1.06, ease: 7 },
  { b: 131.5, turn: 0, tilt: -3, far: 1.04, ease: 3.5 },
  { b: 141, turn: 44, tall: 34, tilt: -5, far: 1.75, look: 2.4, fov: 8, ease: 8.5 },       // 2: the place where the town was: up and round, till both circles are there
  { b: 151, turn: 0, tilt: -6, far: 1.0, ease: 8 },                                   // 3: down behind the line: hard going
  { b: 168, turn: 24, tall: 18, tilt: -14, far: 1.25, look: 2.6, fov: 8, ease: 6 },   // 4: over the rim: the bowl, and the tree in it
  { b: 182, turn: 5, tilt: -3, far: 1.1, ease: 10 },
  { b: 226, turn: -6, tilt: -19, far: 1.15, look: 3.6, fov: 6, ease: 8 },             // 5: the rock and the tree, and the door in its foot
  { b: 237, turn: -27, tilt: -21, far: 1.0, look: 3.6, fov: 4, ease: 7 },
];
