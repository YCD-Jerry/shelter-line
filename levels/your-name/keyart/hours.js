// The two hours of the picture's sky, in the game's own terms (engine/skies.js film), and where the comet stands (radians from the middle of the picture, radians up)
const CLOUDS = { cum: 0.52, heapAt: 0.17, deck: 0.35, overAt: 0.0 };      // (the same clouds in both hours, or the two would not join)
export const HOURS = {
  dusk: { zen: 0x123a8c, mid: 0x4f7fc4, hor: 0xffa848, lit: 0xffae68, litK: 1.3, sh: 0x4c4c8e, sunC: 0xffb060, squeeze: 1.5, sunE: 0.045, high: 0.35, star: 0.1, disc: 1, column: 0.35, ...CLOUDS }, duskSun: -0.56,
  night: { zen: 0x030a2a, mid: 0x08205e, hor: 0x1f4a92, lit: 0x74aada, litK: 0.85, sh: 0x142c5a, sunC: 0x3a6ab0, squeeze: 1.3, sunE: 0.2, high: 0.0, star: 1, disc: 0, ...CLOUDS },
  city: { zen: 0x07123a, mid: 0x12306e, hor: 0x3a5aa0, lit: 0x74aada, sh: 0x142c5a, sunC: 0x3a6ab0, squeeze: 1.3, sunE: 0.2, high: 0.0, star: 1, disc: 0, ...CLOUDS },
  comet: { az: 0.385, el: 0.165, dir: [0.30, 0.165], L: 2.6, k: 0.85 },
};
