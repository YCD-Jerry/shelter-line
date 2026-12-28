// The footbridge where he rings her up and nobody answers; and, once more, where she stood with her telephone three years before (the
// painted passage, shared/vision): the same bridge, the same place on it, the same two cameras. So all of it is said here, once.
//
//   const F = yield* footbridge(W, B0, B1, { time: 'dusk' }), s = stands(F)      { x, z, y, ry }: where one stands, and which way one looks
//   W.add(figure, s.x, s.z, { ry: s.ry })                                        scale K
//   BRIDGE.near(s, wide), BRIDGE.far(s, wide) -> { p, t, f }                     the camera, where it looks, its angle; wide: the picture lies
// The stretch of way must be as long as here (B1 - B0 = 19 beats of 7.57 m) with the same corners: TAPS, counted from B0.
const { sin, cos, PI } = Math, K = 1.8;
export const TAPS = [];                     // (the line waits at the feet while the telephone rings; its corners after that are in chart.json, 9 to 17)
const by = (s, [l, u, f]) => [s.x + (cos(s.ry) * l + sin(s.ry) * f) * K, (s.y || 0) + u * K, s.z + (-sin(s.ry) * l + cos(s.ry) * f) * K];
export const stands = (F) => { const u = F.len * 0.40, q = F.at(u, F.right(u) - 1.7); return { x: q.x, z: q.z, y: 0, ry: F.RY - PI / 2 }; };
export const BRIDGE = {
  near: (s, w) => ({ p: by(s, w ? [-0.42, 1.60, -0.30] : [-0.40, 1.62, -0.36]), t: by(s, w ? [0.02, 1.22, 0.50] : [-0.05, 1.20, 0.50]), f: w ? 40 : 54 }),
  far: (s, w) => ({ p: by(s, w ? [6.5, 1.3, -12] : [3.4, 0.95, -10.5]), t: by(s, w ? [-1.6, 2.6, 8] : [-0.4, 3.0, 8]), f: w ? 46 : 62 }),
};
