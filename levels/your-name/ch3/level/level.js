// Chapter 3, Sparkle: they meet at dusk; when it is dark only she is left, and she runs down to the town. (STORY.md)
// The line in your hand is his (blue) up to beat 72, where the light goes, and hers (red) from there; in the pale place after
// the end it slowly turns blue again, and with that chapter 4 begins.
export const MEET = 28, DARK = 72, SPLIT = 176, FALL = 191.6, UP = 196.5, FROM = 380.8, BLANK = 390.2, OVER = 391;       // (FROM: the three pictures begin; BLANK: behind them the pale place comes)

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

// Five moves, each where the story turns and the hand has little to do; between them the camera only shows the way
export const VIEWS = [
  { b: 0, turn: 0, tilt: -20, far: 1.1, look: 3.6, fov: 4 },                 // level with the clouds: one red light in them
  { b: 10, turn: 0, tilt: 2, far: 1.12, ease: 5 },
  { b: 30.5, turn: 0, tilt: -31, far: 1.05, look: 3.4, fov: 4, ease: 5 },     // 1: they see each other: level with them, the sun straight behind
  { b: 36.5, turn: 0, tilt: 2, far: 1.16, ease: 5.5 },
  { b: 70.5, turn: 0, tilt: -27, far: 1.2, look: 4.8, fov: 8, ease: 6 },     // 2: the last light, a thin comet, a moon;
  { b: 76, turn: 5, tilt: -26, far: 1.2, look: 4.8, fov: 8, ease: 5 },       //    and the place beside her is empty
  { b: 88, turn: 5, tilt: -23, far: 1.16, look: 5.6, fov: 12, ease: 8 },      //    over the wood the comet fills the sky
  { b: 100, turn: 0, tilt: 2, far: 1.08, ease: 9 },
  { b: 146, turn: 0, tilt: 17, far: 1.45, ease: 7 },                         // (the festival, from above)
  { b: 160, turn: 0, tilt: 3, far: 1.1, ease: 7 },
  { b: 176, turn: 0, tilt: -29, far: 1.16, look: 5, fov: 12, ease: 9 },     // 3: it comes apart
  { b: 194.5, turn: -4, tilt: -10, far: 0.72, ease: 7 },                     // 4: she has fallen: down to her
  { b: 214, turn: 0, tilt: 0, far: 1.02, ease: 16 },
  { b: 291, turn: 0, tilt: 3, far: 1.1, ease: 12 },
  { b: 364, turn: -11, tallSide: -8, tilt: -3, far: 1.28, ease: 6 },                       // 5: the town hall, its door is open;
  { b: 376, turn: 6, tilt: -23, far: 1.25, look: 4.6, fov: 6, ease: 10 },    //    and where it comes down
  { b: 389, turn: 0, tilt: -15, far: 1.15, look: 3.4, fov: 4, ease: 7 },     // behind the three pictures: level in the pale place
];
