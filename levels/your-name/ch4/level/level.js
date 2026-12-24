// Chapter 4: the two of them look for each other in one city, for eight years, and find each other on the stairs.
// Only data, no Three.js: scripts read it too. The places are in places.js, the beats in chart.json, the story in STORY.md.
export const LEVEL = {
  id: 'your-name-4', title: { zh: '没什么大不了', en: 'Nandemonaiya' }, sub: { zh: '寻', en: 'Seek' }, line: 0x2f8fff,
  who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [164] },          // he until they see each other through the glass, she from then on
  others: [
    { from: 29.5, to: 47, gone: 48, pts: ({ way }) => way(27, 44.5).reverse().map(p => ({ beat: 74 - p.beat, x: p.x - 2.7, z: p.z + 2.7 })) },      // she comes toward him over the bridge: they pass at 37
    { from: 49, to: 60, gone: 61, beside: -11.5, late: -4 }, { from: 62, to: 70, gone: 71.5, beside: -11.5, late: -2.5 },                                  // the next street: always a crossing ahead; nearer the second time, and still not there
    { from: 149, to: 170, gone: 172.5, beside: -11.8 },                                                                                                    // the other train
    { from: 212, to: 224, gone: 400, meet: 225, stop: 0.4 },                                                                                           // the last street, from the other end
  ],
  hero: { wide: { p: [-9.17, 9.48, -13.11], t: [3.88, 3.4, 2.47], fov: 48 }, tall: { p: [-7.76, 15.4, -17.53], t: [8.69, 3.4, 2.12], fov: 71.6 } },      // the first of VIEWS as it stands at the start: where chapter 3 left the camera
};
export const VIEWS = [
  { b: 0, turn: 0, tilt: -15, far: 1.15, look: 3.4, fov: 4 },                 // chapter 3's last picture, the same numbers
  { b: 5, turn: 0, tilt: -16, far: 1.16, tallFar: 1.4, look: 4.0, fov: 8, ease: 4 },
  { b: 35.5, turn: 0, tilt: -20, tallTilt: -29, far: 1.24, tallFar: 1.3, look: 7.4, fov: 8, ease: 7 }, { b: 42, turn: 0, tilt: -20, tallTilt: -29, far: 1.24, tallFar: 1.3, look: 7.4, fov: 8 },
  { b: 52, turn: 0, tilt: -6, far: 1.45, look: 2.0, fov: 6, ease: 6 },
  { b: 74, turn: 0, tilt: -16, far: 1.16, look: 4.0, fov: 8, ease: 5 },
  { b: 98.5, turn: 0, tilt: -22, far: 1.24, tallFar: 1.3, look: 9, fov: 10, ease: 7 }, { b: 104.5, turn: 0, tilt: -22, far: 1.24, tallFar: 1.3, look: 9, fov: 10 }, { b: 111, turn: 0, tilt: -16, far: 1.16, look: 4.0, fov: 8, ease: 6 },
  { b: 154, turn: 0, tilt: 0, far: 1.5, look: 0.5, fov: 4, ease: 7 },
  { b: 177.5, turn: 0, tilt: -26, far: 1.24, tallFar: 1.3, look: 9.4, fov: 18, ease: 6.5 }, { b: 187, turn: 0, tilt: -26, far: 1.24, tallFar: 1.3, look: 9.4, fov: 18 }, { b: 194, turn: 0, tilt: -16, far: 1.16, look: 4.0, fov: 8, ease: 6 },
  { b: 212, turn: 0, tilt: -20, far: 1.24, tallFar: 1.75, look: 6.0, fov: 13, ease: 9 },
  { b: 229, turn: -5, tilt: -30, far: 1.2, tallTilt: -27, tallFar: 1.68, tallSide: -2.6, look: 6.2, fov: 6, ease: 6 },                               // straight up the stairs, from low down
];
