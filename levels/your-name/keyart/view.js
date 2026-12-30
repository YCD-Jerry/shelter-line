// The camera, the ways of the two lines, the light. The camera looks toward +x +z: +z runs to the right in the picture, +x to the left, both away from the eye.
const turn = (eye, yaw, pitch, L = 80) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; return [eye[0] + Math.cos(y) * Math.cos(p) * L, eye[1] - Math.sin(p) * L, eye[2] + Math.sin(y) * Math.cos(p) * L]; };
const EYE = [-61.6, 34, -58.6];
export const VIEW = {
  eye: EYE, look: turn(EYE, 45.4, 8.6), fov: 34.5, focus: 104, lens: 0.05,
  // (x, z), only ever +x or +z, as in the game: hers from the braiding room, his from Tokyo
  red: [[-4.6, -4.2], [-4.6, -0.6], [-1.9, -0.6], [-1.9, 14.2], [1.7, 14.2], [1.7, 29.6], [4.4, 29.6], [4.4, 34.6], [14.2, 34.6], [14.2, 36.6], [32, 36.6], [32, 77], [92.7, 77]],
  blue: [[33.6, -10.5], [33.6, 25.2], [96, 25.2], [96, 78]],
  after: { red: [[92, 76.2], [92, 184]], blue: [[96, 77], [96, 184]], h: 0.42, w: 1.7 },      // (from where they meet: flatter and wider, so that one sees both from this low)
  crater: [95, 77, 26],
  redC: 0xff5048, redE: 0xff3a34, redI: 0.26, blueC: 0x3a93ff, blueE: 0x1f78ff, blueI: 0.30,
  gate: [94, 172, 22], city: [36, -3], snow: [134, 26, 1.9], fest: [-19, 43.5], pine: [8, 76],
  lanterns: [[12, 6, 1.15], [15.5, 10.5, 1.3], [13, 14.5, 1.1], [19.5, 6.5, 1.2], [20.5, 13.5, 1.15], [16, 19.5, 1.2], [21, 20, 1.1], [17.5, 1, 1.25], [14, -5, 1.2], [20.5, -4.5, 1.1], [18, -11, 1.3], [12.5, -14, 1.15]],
  band: [-0.34, 0.52], comet: [0.196, 0.046, 0.93, 0.36], skyScale: 4.0, cloud: 0.62, calm: [0.5, 0.9, 0.24, 0.085], pil: 1,
  pillar: [92, 0, 172], mid: [22, 22], reach: 58,
  sun: [-0.42, 0.62, -0.66], sunC: 0xffd2a6, sunI: 3.2, sunSize: 0.045, skyI: 1.8, hemi: 0.35, ex: 1.0, bloom: 0.35, sat: 1.12, vig: 0.16,
};
