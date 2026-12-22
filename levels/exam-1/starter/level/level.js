// The level's name and how the camera sees it. Only data, no Three.js: scripts read it too. Its places are in places.js,
// its beats in chart.json, who the line is in story.js.
export const LEVEL = {
  id: 'dream-lantern', title: { zh: '梦灯笼', en: 'Dream Lantern' }, sub: { zh: '忘了在找谁，还在找', en: 'Still looking, and no longer sure for whom' },
  // the title's own view, in metres from where the line starts: low on the mats, over the braiding stand, out of the window
  hero: { wide: { p: [-7.6, 3.1, -5.4], t: [5.0, 1.8, 11.0], fov: 48 }, tall: { p: [-9.6, 3.4, -7.0], t: [5.4, 2.0, 8.6], fov: 66 } },
};

// Where the camera stands (engine/camera.js). High where the way needs reading, low where the sky is the thing to see:
// the railway, the crater's rim, the end. look: metres the camera looks over the line, so that the sky comes into the picture
export const VIEWS = [
  { b: 0, turn: 10, tall: 1, tilt: -15, tallTilt: -26, far: 1.16, look: 3.0, fov: 8 },
  { b: 9, turn: 6, tall: 1, tilt: -14, tallTilt: -26, far: 1.12, look: 2.4, fov: 6, ease: 6 },
  { b: 19.4, turn: 9, tall: 2, tilt: -16, far: 1.18, look: 4.2, fov: 9, ease: 3.4 },
  { b: 28, turn: 3, tilt: -16, far: 1.16, look: 4.0, fov: 8, ease: 6 },
  { b: 35.5, turn: -30, tall: -34, tilt: -21, far: 1.25, look: 4.6, fov: 17, ease: 5 },
  { b: 39, turn: -26, tall: -30, tilt: -21, far: 1.25, look: 4.6, fov: 13, ease: 2 },
  { b: 44, turn: -3, tilt: -15, far: 1.14, look: 3.6, fov: 8, ease: 5 },
  { b: 54, turn: 6, tilt: -17, far: 1.18, look: 4.6, fov: 10, ease: 7 },
  { b: 63.5, turn: 0, tilt: -15, far: 1.16, look: 3.8, fov: 8, ease: 5 },
  { b: 73.5, turn: 3, tilt: -17, far: 1.72, look: 6.4, fov: 19, ease: 5 },
  { b: 81, turn: -3, tilt: -15, far: 1.34, look: 5.8, fov: 13, ease: 6 },
  { b: 86, turn: -8, tilt: -20, far: 1.24, look: 7.0, fov: 14, ease: 4 },
  { b: 90.5, turn: 3, tilt: -13, far: 1.05, look: 2.0, fov: 5, ease: 4 },
  { b: 98, turn: 0, tall: -3, tilt: -13, far: 1.14, look: 3.2, fov: 8, ease: 5 },
  { b: 107, turn: -6, tilt: -18, far: 1.22, look: 5.0, fov: 10, ease: 4 },
  { b: 115, turn: 5, tilt: -17, far: 1.2, look: 4.6, fov: 9, ease: 6 },
  { b: 121, turn: 0, tilt: -18, far: 1.22, look: 5.0, fov: 10, ease: 5 },
  { b: 127.5, tallTilt: -4, turn: -4, tilt: 9, far: 1.95, look: -0.6, fov: 9, ease: 5.5 },      // up, to see that the two lines have plaited a cord
  { b: 133.5, turn: 0, tilt: -18, far: 1.2, look: 5.0, fov: 10, ease: 5 },
  { b: 137, turn: 0, tall: -3, tilt: -18, far: 1.2, look: 5.4, fov: 11, ease: 4 },
  { b: 143, turn: 4, tilt: -19, far: 1.25, look: 6.6, fov: 14, ease: 5 },
  { b: 150, turn: 12, tall: 11, tilt: -17, far: 1.3, look: 6.4, fov: 15, ease: 6 },
  { b: 156, turn: 15, tall: 25, tallFar: 1.6, tallSide: 8, tilt: -19, far: 1.34, look: 6.8, fov: 14, ease: 4 },
  { b: 163, tallFar: 1.36, turn: -4, tilt: -14, far: 1.14, look: 3.4, fov: 8, ease: 4 },
  { b: 171, tallFar: 1.36, turn: 4, tilt: -16, far: 1.16, look: 4.0, fov: 9, ease: 6 },
  { b: 178, tallFar: 1.36, turn: 0, tilt: -16, far: 1.16, look: 4.0, fov: 8, ease: 5 },
];
