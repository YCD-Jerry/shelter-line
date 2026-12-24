// Chapter 3, Sparkle: they meet at dusk; when it is dark only she is left, and she runs down to the town. (STORY.md)
// The line in your hand is his (blue) up to beat 72, where the light goes, and hers (red) from there; in the pale place after
// the end it slowly turns blue again, and with that chapter 4 begins.
import { shot } from 'engine/shots.js';

export const MEET = 28, DARK = 72, SPLIT = 176, FALL = 267.6, UP = 272.5, FROM = 456.8, STRIKE = 463.4, BLANK = 467, WAKE = 473.2, OVER = 467;       // (FROM: the three pictures begin; STRIKE: it is in the lake; BLANK: the pale place comes)

// Two lines in one cord: they set out from the same point and are together again after every third turn, crossing half-way.
// Ours goes a, b, c (over, up, over); the other goes b/2, a + c, b/2 (up, over, up). Both are as long, so they arrive together.
// Two turns left at the end go a, b against b, a
function braid({ way }, from, to) {
  const W = way(from, to), out = [W[0]], d = (p, q) => ({ x: q.x - p.x, z: q.z - p.z, n: q.beat - p.beat }), end = W.length - 1; let i = 0;
  while (i < end) {
    const p = W[i], left = end - i;
    if (left === 2 || left === 4) { const b = d(W[i + 1], W[i + 2]); out.push({ beat: p.beat + b.n, x: p.x + b.x, z: p.z + b.z }, W[i += 2]); continue; }
    if (left < 2) { out.push(W[++i]); continue; }
    const b = d(W[i + 1], W[i + 2]), e = W[i += 3], m = { beat: p.beat + b.n / 2, x: p.x + b.x / 2, z: p.z + b.z / 2 };
    out.push(m, { beat: e.beat - b.n / 2, x: e.x - b.x / 2, z: e.z - b.z / 2 }, e);
  }
  return out;
}

// She comes along the other side, closer with every turn, and both are at the same stone on beat `at`: [dx, dz] in metres, one after the other
// (only forward steps: the engine draws no line that runs back)
const COMING = [[0, 9], [14, 0], [0, 9], [9, 0], [0, 7], [9, 0], [0, 6], [8, 0]];
export const LONG = COMING.reduce((s, [a, b]) => s + a + b, 0);
function coming({ posAt, MPB }, at) {
  const o = posAt(at), out = [{ beat: at, x: o.x, z: o.z }];
  for (const [dx, dz] of [...COMING].reverse()) { const q = out[0]; out.unshift({ beat: q.beat - (Math.abs(dx) + Math.abs(dz)) / MPB, x: q.x - dx, z: q.z - dz }); }
  return out;
}

export const LEVEL = {
  id: 'your-name-3', title: { zh: '火花', en: 'Sparkle', ja: 'スパークル' }, sub: { zh: '第三章', en: 'Chapter three', ja: '第三章' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [DARK, [OVER + 3, OVER + 14]] },
  pale: [[STRIKE - 0.5, STRIKE + 0.2, 1], [BLANK - 0.4, BLANK + 0.5, 1]],      // two white flashes on purpose, a quarter of a second each: the check (shared/engine/check.js) lets these pass
  others: [
    { from: MEET - 12.1, to: MEET, gone: MEET + 6, fade: 3, pts: (T) => coming(T, MEET) },
    { from: MEET, to: DARK, gone: DARK + 2.5, fade: 0.01, pts: (T) => braid(T, MEET, DARK) },          // together, until the light goes
    { from: DARK, to: DARK + 1.4, gone: DARK + 3.6, fade: 0.01, meet: DARK },                          // his, from here on: a step the other way, and nothing
  ],
  // the clear road over the clouds that chapter 2 ended on
  hero: { wide: { p: [-10, 2.6, -8.5], t: [9, 4.4, 4.5], fov: 46 }, tall: { p: [-13, 3.4, -7.5], t: [8, 5.2, 1.5], fov: 64 } },
};

// Every place has a shot of its own (engine/shots.js), and no two beside each other are alike. The slow turns lie where one place
// becomes the next
export const VIEWS = [
  { b: 0, ...shot('brink', { tall: 40 }) },                                                          // the whole bowl, and a line on its edge
  { b: 17, ease: 11, ...shot('wide', { turn: 12, far: 1.7 }) },                                     // along the edge: she comes nearer on the other side
  { b: 29, ease: 11, sky: 0.58, turn: -62, far: 0.86, line: 0.86, fov: -10, tall: -54, tallSky: 0.46, tallFar: 1.35, tallLine: 0.8 },          // from the side: the two, the sun on the cloud between them
  { b: 41, ease: 8, ...shot('above', { turn: -14, tilt: 24, far: 1.5 }) },                         // two lines in one cord, from above
  { b: 60, ease: 11, sky: 0.57, turn: -56, far: 0.86, line: 0.86, fov: -10, tall: -52, tallSky: 0.46, tallFar: 1.35, tallLine: 0.8 },          // the same two once more; and then she is by herself
  { b: 72, ease: 7, sky: 0.54, turn: 2, far: 1.15, fov: 8 },                                      // a thin comet, a moon; the place beside her is empty
  { b: 89, ease: 9, ...shot('side', { turn: 6, sky: 0.27, far: 1.1 }) },                          // she runs down: the trunks go by
  { b: 105, ease: 8, ...shot('low', { turn: -6, sky: 0.46, far: 0.95 }) },                         // where the wood opens: the comet
  { b: 122, ease: 7, sky: 0.36, turn: -9, far: 0.92, line: 0.80, fov: 2, tall: -15, tallSky: 0.38, tallFar: 0.95, tallLine: 0.8 },      // low behind the motorbike, the lights of the town over the rail
  { b: 137, ease: 9, ...shot('wide', { turn: -10, sky: 0.42, far: 1.45 }) },                        // the lake opens
  { b: 151, ease: 8, sky: -0.16, turn: -4, far: 1.7, line: 0.72, tallSky: -0.2, tallLine: 0.74, tallFar: 1.45 },                         // the festival from above, and it goes out
  { b: 167, ease: 7, ...shot('low', { turn: -8, sky: 0.42, far: 0.9 }) },                          // down among them: nobody moves
  { b: 177, ease: 6, sky: 0.6, turn: -2, far: 1.15, fov: 10, line: 0.86, tallSky: 0.55, tallFar: 0.92, tallLine: 0.8 },           // the head put back: it comes apart
  { b: 193, ease: 8, ...shot('side', { turn: 27, sky: 0.46, far: 1.1 }) },                         // the chorus: beside her, the rail and the lake go by
  { b: 212, ease: 8, ...shot('low', { turn: 8, sky: 0.48 }) },
  { b: 229, ease: 9, ...shot('wide', { turn: 20, sky: 0.46 }) },                                   // round the bend
  { b: 246, ease: 9, ...shot('side', { turn: 34, sky: 0.44, far: 1.05 }) },
  { b: 268.5, ease: 7, sky: 0.3, turn: 10, far: 0.62, line: 0.62, fov: 8, tallSky: 0.34, tallFar: 0.7 },                          // she has fallen: down to her
  { b: 290, ease: 12, sky: 0.36, turn: -26, far: 1.2 },                                            // slowly back from her: the rock, the rail, the water
  { b: 320, ease: 8, ...shot('wide', { turn: 10, sky: 0.44, far: 1.6 }) },                                    // and on
  { b: 332, ease: 9, ...shot('side', { turn: 32, sky: 0.44, far: 1.3 }) },
  { b: 356, ease: 8, ...shot('low', { sky: 0.47, turn: -3, far: 0.92, line: 0.72, fov: 4 }) },     // into the dark town
  { b: 376, ease: 7, ...shot('above', { turn: -14, tilt: 22, far: 1.4 }) },                        // the empty lane: lanterns on the ground
  { b: 386, ease: 8, ...shot('follow', { turn: -22, sky: 0.42, far: 1.1 }) },                                               // and she runs along it
  { b: 397, ease: 8, sky: 0.36, turn: 28, tall: 26, tallSky: 0.36, far: 2.5, tallFar: 2.1, line: 0.86, tallLine: 0.8, fov: 12 },          // from high up the slope: the whole round lake, the town, and her small light in it
  { b: 412, ease: 9, ...shot('wide', { turn: -15 }) },                                             // the long way up to the town hall
  { b: 428, ease: 8, ...shot('low', { turn: -8, line: 0.8, far: 1 }) },                            // from below, up the long way
  { b: 442, ease: 9, sky: 0.36, turn: 20, far: 1.45, fov: -20, line: 0.84 },                           // straight at the door: red light, and she before it
  { b: 459, ease: 2, sky: 0.46, turn: 92, far: 1.4, fov: 6 },                                     // and where it comes down
  { b: 463, ease: 2, sky: 0.42, turn: 96, far: 1.55, fov: 6 },                                     // over the lake
  { b: 468.4, ease: 2.5, sky: 0.42, turn: 34, far: 2.1, fov: 2, line: 0.78 },                        // the empty edge, he very small
  { b: 476, ease: 5, sky: 0.5, turn: 0, far: 1.12, tallFar: 1.5, fov: 4 },
];
