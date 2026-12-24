// Chapter 2, Zenzenzense: two people live each other's days; then it stops, he goes to look for her, and the town is not
// there. He drinks what she left, and finds out where her cord came from. (STORY.md)
// The colour of the line is whose mind it is, the place is whose body: red she, blue he.
// The beats at which the story turns, up to the last tap (232.75) all of them at the start of a sung line or of the band:
export const T = { OUTSIDE: -2.7, FIRST: 15.5, CITY: 32, BACK: 56, TOWN2: 87, CITY2: 98, OFFER: 107, MOUTH1: 121.5, FEAST: 122.1, OUT: 128, GONE: 132, RIM: 148, BAND: 164, BOWL: 196, STONES: 212, THERE: 221, MOUTH2: 238.7,
  // after the song nobody taps, the line goes straight on: PLAN.md section 4, the passage from chapter 2 to 3
  CAVE: 239.2, FALL: 247, TRAIN: 252, ROOM: 264, TOWN: 270, LAST: 277, STOP: 287, END: 288 };

export const LEVEL = {
  id: 'your-name-2', title: { zh: '前前前世', en: 'Zenzenzense', ja: '前前前世' }, sub: { zh: '第二章', en: 'Chapter two', ja: '第二章' },
  line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [T.FIRST, T.CITY, T.BACK, T.CITY2, T.OFFER, T.FEAST, T.OUT] },
  // her, in the train: she comes up to him, stands beside him, gives him the cord, and goes out of the door
  others: [{ from: 253, to: 263, gone: 264, fade: 0.6, pts: ({ posAt, MPB }) => her(posAt, MPB) },
    // on the rim: she is there too, three years away; he hears her. A trace in the mist, and gone
    { from: 280, to: 283.5, gone: 285.6, fade: 2, k: 0.16, beside: 4.2 }],
  // chapter 1's last camera, before the same shut door
  hero: { wide: { p: [-9.58, 7.58, -8.43], t: [2.47, 2.6, 2.47], fov: 49 }, tall: { p: [-12.08, 12.32, -12.66], t: [2.12, 2.6, 2.12], fov: 75 } },
};
// (along x with him; a step across takes as long as it is wide)
function her(posAt, MPB) {
  const FAR = 5.6, BY = 2.6, z = posAt(253).z, L = []; let b = 253, x = posAt(253).x + 2.5, d = FAR; const go = (dx, dz) => { x += dx; d += dz; b += (Math.abs(dx) + Math.abs(dz)) / MPB; L.push({ beat: b, x, z: z + d }); };
  L.push({ beat: b, x, z: z + d }); go(2.0 * MPB, 0); go(0, BY - FAR); go(5.2 * MPB, 0); go(0, 14); return L;
}
export const HER = { by: 2.6, gives: 257.4, leaves: 260.6 };

// Moves only where the story turns; in between the camera shows the way
export const VIEWS = [
  { b: -0.6, turn: 26, tall: 16, tilt: -12, far: 1.7, look: 5.5, fov: 14 },          // out of the door: the town, and the lake, one circle
  { b: 6.5, turn: 0, tilt: 1, far: 1.06, ease: 6.5 },
  { b: 36, turn: 0, tilt: -20, far: 1.16, look: 4.2, fov: 8, ease: 5 },            // 1: her first look at the city: up
  { b: 47, turn: 0, tilt: 1, far: 1.06, ease: 7 },
  { b: 100, turn: 0, tilt: -21, far: 1.12, look: 5, fov: 10, ease: 4 },
  { b: 109, turn: 0, tilt: 1, far: 1.06, ease: 5 },
  { b: 118.5, turn: -4, tilt: -17, far: 1.15, look: 3.6, fov: 6, ease: 8 },            // 2: arriving at the rock; seen as it will be seen again at 226
  { b: 126, turn: 0, tilt: 1, far: 1.06, ease: 6 },
  { b: 130.4, turn: 0, tilt: -26, far: 1.2, look: 8, fov: 14, ease: 2.4 },          // the music stops: up, to the comet
  { b: 139.5, turn: 38, tall: 30, tilt: -3, far: 2.3, look: 8, fov: 16, ease: 7 },          // 3: the place where the town was: up and round, till one sees two circles, one behind the other
  { b: 151, turn: 0, tilt: -6, far: 1.0, ease: 8 },                                   // down behind the line: hard going
  { b: 168, turn: 24, tall: 18, tilt: -14, far: 1.25, look: 2.6, fov: 8, ease: 6 },   // 4: over the rim: the bowl, and the tree in it
  { b: 182, turn: 5, tilt: -3, far: 1.1, ease: 10 },
  { b: 204, turn: -2, tilt: -15, far: 1.18, look: 3.4, fov: 7, ease: 10 },            // 5: the rock and the tree far ahead in the mist, and nearer with every step; then the mouth in its foot
  { b: 226, turn: -6, tilt: -19, far: 1.15, look: 3.6, fov: 6, ease: 8 },
  { b: 234.4, turn: -12, tilt: -33, far: 1.1, look: 4.4, fov: 10, ease: 4 },          // low over the water: the tree, and the tree in it
  { b: 237, turn: -27, tilt: -21, far: 1.0, look: 3.6, fov: 4, ease: 7 },
  // the passage: nobody taps, the camera may tell
  { b: 242.6, turn: -24, tilt: -12, far: 0.95, look: 1.8, fov: 4, ease: 3 },
  { b: 246, turn: -38, tilt: -35, far: 0.8, look: 7.2, fov: 18, ease: 3.2 },          // over on his back: what is painted on the roof
  { b: 250, turn: -20, tilt: 16, far: 1.25, look: 0, fov: 14, ease: 3.4 },            // falling: from above, nothing under him
  { b: 255, turn: -8, tilt: -10, far: 0.9, look: 1.4, fov: 2, ease: 4 },              // the two of them, side by side
  { b: 264.5, turn: -39, tall: -36, tilt: -14, far: 0.92, look: 2.2, fov: 6, ease: 3.5 },             // awake: down the length of her room, to the door
  { b: 273.5, turn: 2, tilt: -12, far: 1.2, look: 3.0, fov: 8, ease: 5 },               // the town on the day of the festival, the lake one circle
  { b: 286, turn: -10, tall: -22, tilt: -31, tallTilt: -35, far: 0.86, tallFar: 0.7, look: 3.9, fov: 2, ease: 9 },             // the rim, and the mist straight ahead: chapter 3 begins with this picture
];
