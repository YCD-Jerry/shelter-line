// The camera, the ways of the two lines, the light. The camera looks toward +x +z: +z runs to the right in the picture, +x to the left, both away from the eye.
const turn = (eye, yaw, pitch, L = 80) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; return [eye[0] + Math.cos(y) * Math.cos(p) * L, eye[1] - Math.sin(p) * L, eye[2] + Math.sin(y) * Math.cos(p) * L]; };
const EYE = [-61.6, 34, -58.6];
export const VIEW = {
  eye: EYE, look: turn(EYE, 45.4, 6.2), fov: 37, sky: 1.5, focus: 104, lens: 0.05,
  // (x, z), only ever +x or +z, as in the game: hers from the braiding room, his from Tokyo
  red: [[-4.6, -4.2], [-4.6, -0.6], [-1.9, -0.6], [-1.9, 14.2], [1.7, 14.2], [1.7, 29.6], [4.4, 29.6], [4.4, 34.6], [14.2, 34.6], [14.2, 36.6], [32, 36.6], [32, 77], [92.7, 77]],
  blue: [[33.6, -28], [33.6, 25.2], [96, 25.2], [96, 78]],
  after: { red: [[92, 76.2], [92, 1400]], blue: [[96, 77], [96, 1400]], h: 0.42, w: 1.7 },      // (from where they meet: flatter and wider, so that one sees both from this low)
  crater: [95, 77, 26],
  redC: 0xff5048, redE: 0xff3a34, redI: 0.26, blueC: 0x3a93ff, blueE: 0x1f78ff, blueI: 0.30,
  gate: [94, 172, 22], room: [35.2, -25.4], city: [37.2, -4.2], cityB: 24, roof: [84, -7, 1.15], town: [46, 133, 21], halt: [-8, 88], snow: [143, 62, 1.9], fest: [-19, 43.5], pine: [1.5, 51],
lanterns: [[12, 6, 1.15], [15.5, 10.5, 1.3], [13, 14.5, 1.1], [19.5, 6.5, 1.2], [20.5, 13.5, 1.15], [16, 19.5, 1.2], [21, 20, 1.1], [17.5, 1, 1.25], [14, -5, 1.2], [20.5, -4.5, 1.1], [18, -11, 1.3], [12.5, -14, 1.15], [20, -19, 1.2], [8, -20, 1.1]], drift: 70,
  band: [-0.62, 0.34],
  pillar: [92, 0, 172], mid: [26, 26], reach: 78,
  // the light: gold, low, from the left; everything that turns away from it lies in the blue of the sky
  sun: [0.42, 0.40, -0.80], sunC: 0xffb066, sunI: 3.4, sunSize: 0.03, skyI: 1.15, zen: 0x3f6cd8, hor: 0x6f86d0, back: 0x5b78d8, hemi: 0.45, hemiS: 0x4f78dc, hemiG: 0x3a3558, ex: 1.0, bloom: 0.5, sat: 1.12, vig: 0.22, env: 0.55,
};
