// the camera for the three of them, laid out by the beats at which each begins: { cords, rim, bowl, end }. Along the cords toward the stand; up on the rim one looks out over
// the clouds, then turns down into the bowl; there from high up, the whole round of it, coming lower as the line comes near the water and the tree
const POND = { sky: 0.37, line: 0.82, far: 1.15, tallSky: 0.41, tallLine: 0.77, tallFar: 1.1, fov: 10 };
export const climbViews = (T) => [
  { b: T.cords + 2.4, turn: -6, tall: -6, sky: 0.30, line: 0.80, far: 1.35, tallSky: 0.36, tallLine: 0.76, tallFar: 1.15, fov: 8, ease: 3.6 },
  // (over the pond, climb.js leaf: the way out stays in the middle, the red shore on the left, the little island comes by on the right)
  { b: T.leaf + 2.4, turn: -3, tall: -8, ...POND, ease: 4.5 }, { b: T.leaf + 8, turn: 3, tall: -7, ...POND, ease: 5 }, { b: T.rim - 1.2, turn: 0, tall: -4, ...POND, ease: 5 },
  { b: T.rim + 2.6, turn: -14, tall: -10, sky: 0.46, line: 0.84, far: 1.25, tallSky: 0.44, tallLine: 0.78, tallFar: 1.2, fov: 10, ease: 4.4 }, { b: T.bowl - 3, turn: 30, tall: 24, sky: 0.36, line: 0.82, far: 1.7, tallSky: 0.38, tallLine: 0.76, tallFar: 1.4, fov: 10, ease: 9 },
  { b: T.bowl + 3, turn: 10, tall: 6, sky: 0.36, line: 0.80, far: 1.8, tallSky: 0.38, tallLine: 0.74, tallFar: 1.4, fov: 10, ease: 4.6 }, { b: T.end - 8, turn: -8, tall: -6, sky: 0.46, line: 0.84, far: 1.15, tallSky: 0.44, tallLine: 0.78, tallFar: 1.1, fov: 10, ease: 14 },
];
