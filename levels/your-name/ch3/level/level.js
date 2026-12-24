// Chapter 3, Sparkle: they meet at dusk; when it is dark only she is left, and she runs down to the town. (STORY.md)
// The line in your hand is his (blue) up to beat 72, where the light goes, and hers (red) from there; in the pale place after
// the end it slowly turns blue again, and with that chapter 4 begins.
export const MEET = 28, DARK = 72, SPLIT = 176, FALL = 191.6, UP = 196.5, FROM = 380.8, STRIKE = 387.4, BLANK = 391, OVER = 391;       // (FROM: the three pictures begin; STRIKE: it is in the lake; BLANK: the pale place comes)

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
  others: [
    { from: MEET - 12.1, to: MEET, gone: MEET + 6, fade: 3, pts: (T) => coming(T, MEET) },
    { from: MEET, to: DARK, gone: DARK + 2.5, fade: 0.01, pts: (T) => braid(T, MEET, DARK) },          // together, until the light goes
    { from: DARK, to: DARK + 1.4, gone: DARK + 3.6, fade: 0.01, meet: DARK },                          // his, from here on: a step the other way, and nothing
  ],
  // the clear road over the clouds that chapter 2 ended on
  hero: { wide: { p: [-10, 2.6, -8.5], t: [9, 4.4, 4.5], fov: 46 }, tall: { p: [-13, 3.4, -7.5], t: [8, 5.2, 1.5], fov: 64 } },
};

// Every place is looked at from another side, and there is always sky (shared/README.md: sky is its share of the picture). The
// slow turns lie where one place becomes the next. In five spots the story asks for more: there one looks up, or from above, or close
export const VIEWS = [
  { b: 0, sky: 0.46, turn: -4, far: 1.1, fov: 4 },                 // level with the clouds: one red light in them
  { b: 11, sky: 0.33, turn: -16, far: 1.1, ease: 7 },
  { b: 30, sky: 0.5, turn: -5, far: 1.05, tallFar: 1.5, fov: 4, ease: 6 },       // 1: they see each other, the sun straight behind
  { b: 40, sky: 0.34, turn: 17, far: 1.12, ease: 8 },              // the other side of the ridge: the bowl, the first shade in it
  { b: 50, sky: 0.27, turn: -16, far: 1.12, ease: 8 },
  { b: 62, sky: 0.5, turn: 3, far: 1.0, tallFar: 1.45, fov: 4, ease: 7 },      // the same two once more; and then she is by herself
  { b: 70.5, sky: 0.54, turn: 2, far: 1.15, fov: 8, ease: 8 },     // 2: the last light, a thin comet, a moon; the place beside her is empty
  { b: 88, sky: 0.36, turn: 20, far: 1.12, fov: 4, ease: 10 },     // down the steps: lake and lights on the right, the comet over them
  { b: 102, sky: 0.46, turn: 10, far: 1.1, fov: 6, ease: 8 },
  { b: 119, sky: 0.2, turn: -6, far: 1.1, ease: 8 },             // in among the stalls
  { b: 130, sky: 0.31, turn: -10, far: 1.08, ease: 9 },
  { b: 144, sky: 0.03, turn: 4, far: 1.5, ease: 9 },               // 3: all of the festival from above, and it goes out
  { b: 161, sky: 0.3, turn: -8, far: 1.1, ease: 8 },
  { b: 174, sky: 0.46, turn: 4, far: 1.15, fov: 6, ease: 8 },       // it comes apart
  { b: 188, sky: 0.38, turn: 10, far: 1.05, ease: 9 },             // along the lake
  { b: 194.5, sky: 0.46, turn: 12, far: 0.78, ease: 5 },            // 4: she has fallen: down to her
  { b: 214, sky: 0.34, turn: 10, far: 1.08, ease: 12 },
  { b: 222, sky: 0.36, turn: -26, far: 1.2, ease: 7 },              // from the water's side: the rock over her
  { b: 233, sky: 0.32, turn: -14, far: 1.12, ease: 10 },           // up with the others
  { b: 250, sky: 0.46, turn: -4, far: 1.1, fov: 6, ease: 9 },
  { b: 268, sky: 0.35, turn: 5, far: 1.14, fov: 4, ease: 9 },     // over the bridge
  { b: 279, sky: 0.47, turn: -3, far: 0.92, line: 0.72, ease: 7 },    // low, along the rail
  { b: 295, sky: 0.28, turn: -8, far: 1.05, ease: 8 },             // the dark lane
  { b: 314, sky: 0.33, turn: 14, far: 1.08, ease: 10 },
  { b: 337, sky: 0.36, turn: -15, far: 1.12, ease: 9 },             // the long way up to the town hall
  { b: 350, sky: 0.56, turn: -8, far: 1.0, line: 0.8, ease: 8 },     // from below, up the long way
  { b: 370, sky: 0.46, turn: -10, far: 1.12, ease: 12 },
  { b: 379, sky: 0.54, turn: 0, far: 1.2, fov: 6, ease: 9 },       // 5: and where it comes down
  { b: 387, sky: 0.38, turn: 17, far: 1.55, fov: 6, ease: 6 },     // 6: over the lake
  { b: 397, sky: 0.5, turn: 0, far: 1.12, tallFar: 1.5, fov: 4, ease: 6 },
];
