// the camera for the three of them, laid out by the beats at which each begins: { cords, rim, bowl, end }. Along the cords toward the stand; up on the rim one looks out over
// the clouds, then turns down into the bowl; there from high up, the whole round of it, coming lower as the line comes near the water and the tree
const POND = { sky: 0.37, line: 0.82, far: 1.15, tallSky: 0.41, tallLine: 0.77, tallFar: 1.1, fov: 10 };
export const climbViews = (T) => [
  { b: T.cords + 2.4, turn: -6, tall: -6, sky: 0.30, line: 0.80, far: 1.35, tallSky: 0.36, tallLine: 0.76, tallFar: 1.15, fov: 8, ease: 3.6 },
  // (over the pond, climb.js leaf: the way out stays in the middle, the red shore on the left, the little island comes by on the right)
  { b: T.leaf + 2.4, turn: -3, tall: -8, ...POND, ease: 4.5 }, { b: T.leaf + 8, turn: 3, tall: -7, ...POND, ease: 5 }, { b: T.rim - 1.2, turn: 0, tall: -4, ...POND, ease: 5 },
  { b: T.rim + 2.6, turn: -14, tall: -10, sky: 0.46, line: 0.84, far: 1.25, tallSky: 0.44, tallLine: 0.78, tallFar: 1.2, fov: 10, ease: 4.4 }, { b: T.bowl - 3, turn: 30, tall: 24, sky: 0.36, line: 0.82, far: 1.7, tallSky: 0.38, tallLine: 0.76, tallFar: 1.4, fov: 10, ease: 9 },
  // (down in it: low along the brook, the grass before the lens; from high up, the water winding through the whole round; from the side, the tree against the light; then straight at it, over the pond)
  { b: T.bowl + 3.4, turn: -24, tall: -16, sky: 0.50, line: 0.86, far: 0.92, tallSky: 0.46, tallLine: 0.80, tallFar: 0.95, fov: 12, ease: 4.8 }, { b: T.bowl + 8, turn: -18, tall: -12, sky: 0.50, line: 0.86, far: 0.92, tallSky: 0.46, tallLine: 0.80, tallFar: 0.95, fov: 12, ease: 4 },
  { b: T.bowl + 14.5, turn: 16, tall: 12, sky: 0.20, line: 0.80, far: 2.5, tallSky: 0.24, tallLine: 0.74, tallFar: 1.9, fov: 10, ease: 6 }, { b: T.bowl + 18.5, turn: 20, tall: 14, sky: 0.20, line: 0.80, far: 2.5, tallSky: 0.24, tallLine: 0.74, tallFar: 1.9, fov: 10, ease: 4 },
  { b: T.end - 7.5, turn: 25, tall: 18, sky: 0.52, line: 0.86, far: 1.0, tallSky: 0.48, tallLine: 0.80, tallFar: 1.0, fov: 12, ease: 5 }, { b: T.end - 2.4, turn: -4, tall: -4, sky: 0.46, line: 0.84, far: 1.15, tallSky: 0.44, tallLine: 0.78, tallFar: 1.1, fov: 10, ease: 5 },
];
