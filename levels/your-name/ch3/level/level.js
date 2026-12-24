// Chapter 3, Sparkle: they meet at dusk; when it is dark only she is left, and she runs down to the town. (STORY.md)
// The line in your hand is his (blue) up to beat 192, where the light goes, and hers (red) from there.
export const DARK = 192, MEET = 72;

// Two lines in one cord: they set out from the same point and are together again after every third turn, crossing half-way.
// Ours goes a, b, c (over, up, over); the other goes b/2, a + c, b/2 (up, over, up). Both are as long, so they arrive together
function braid({ way }, from, to) {
  const W = way(from, to), out = [W[0]], d = (p, q) => ({ x: q.x - p.x, z: q.z - p.z, n: q.beat - p.beat });
  for (let i = 0; i + 3 < W.length; i += 3) {
    const p = W[i], b = d(W[i + 1], W[i + 2]), e = W[i + 3], m = { beat: p.beat + b.n / 2, x: p.x + b.x / 2, z: p.z + b.z / 2 };
    out.push(m, { beat: e.beat - b.n / 2, x: e.x - b.x / 2, z: e.z - b.z / 2 }, e);
  }
  return out;
}

// She comes along the other side, closer with every turn, and both are at the same stone on beat `at`: [dx, dz] in metres, one after the other
// (only forward steps: the engine draws no line that runs back)
const COMING = [[0, 6], [10, 0], [0, 8], [8, 0], [0, 6], [8, 0]];
function coming({ posAt, MPB }, at) {
  const o = posAt(at), out = [{ beat: at, x: o.x, z: o.z }];
  for (const [dx, dz] of [...COMING].reverse()) { const q = out[0]; out.unshift({ beat: q.beat - (Math.abs(dx) + Math.abs(dz)) / MPB, x: q.x - dx, z: q.z - dz }); }
  return out;
}

export const LEVEL = {
  id: 'your-name-3', title: { zh: '火花', en: 'Sparkle', ja: 'スパークル' }, sub: { zh: '第三章', en: 'Chapter three', ja: '第三章' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [DARK] },
  others: [
    { from: MEET - 7.9, to: MEET, gone: MEET + 6, fade: 2, pts: (T) => coming(T, MEET) },
    { from: MEET, to: DARK, gone: DARK + 3, fade: 0.01, pts: (T) => braid(T, MEET, DARK) },          // together, until the light goes
  ],
  // the stone door stands open over him, the sun over the bowl beside it
  hero: { wide: { p: [-10, 2.6, -8.5], t: [9, 4.4, 4.5], fov: 46 }, tall: { p: [-13, 3.4, -7.5], t: [8, 5.2, 1.5], fov: 64 } },
};

// Four moves, each where the story turns and the hand has little to do; between them the camera only shows the way
export const VIEWS = [
  { b: 0, turn: 0, tilt: -6, far: 1.05 },
  { b: 12, turn: 0, tilt: 2, far: 1.08, ease: 8 },
  { b: 77, turn: 0, tilt: -21, far: 1.24, look: 4.8, fov: 6, ease: 9 },      // 1: they meet, the sun behind them
  { b: 92, turn: 0, tilt: 2, far: 1.16, ease: 10 },
  { b: 180, turn: 4, tilt: -9, far: 1.16, look: 1.6, ease: 16 },        // the sky takes more of the picture
  { b: 200, turn: 12, tilt: 3, far: 1.24, ease: 8 },                    // 2: the place beside her is empty
  { b: 220, turn: 3, tilt: -3, far: 1.04, ease: 12 },
  { b: 278, turn: 0, tilt: -21, far: 1.16, look: 4.4, fov: 8, ease: 10 }, // 3: up to the comet
  { b: 291, turn: 0, tilt: 3, far: 1.1, ease: 8 },
  { b: 374, turn: 6, tilt: -23, far: 1.25, look: 4.6, fov: 6, ease: 12 },        // 4: where it comes down
];
