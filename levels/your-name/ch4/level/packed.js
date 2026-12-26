// The morning train, full to the doors: the shared carriage (places/cars.js) with every seat taken, all in grey and black, all with their
// heads down. One stands in it, a little above the heads, and looks along it. The line has just the width of its own floor.
import * as THREE from 'three';
import { CHART } from 'engine/chart.js';
import { posAt, lineAt, beatOf, beatNear, START } from 'engine/path.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { stopped } from 'models/railcar.js';
import { trains } from 'places/cars.js';
import { carriage } from './carriage.js';
import { crowd, STAGES } from 'places/folk.js';
import { corners, ring, rng, PI } from 'places/land.js';

// How one gets into it from the room before. There is no tap from -18.24 to -16.01: in that time a train comes in across the picture, stops with a door before us, the door opens, and
// we are inside. come, stop: it slides in; open: its door parts, and from there on the camera goes in by it; through: nothing of it is left in the picture
export const ENTRY = { come: -18.78, stop: -18.08, open: -17.84, through: -17.18 };
const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// It stands so close to the lens (1.2 m) that nothing is nearer, and its sill lies across the picture at `foot` (0 the upper edge, 1 the lower): under that the line and its way are
// seen all the time. It belongs to no place, so that no front cuts it (engine/world.js)
function entry(W, { come, stop, open, through }, { band = 0xe8862a, foot = 0.735, near = 1.2, tallest = 2.42 } = {}) {
  const t = stopped(1, { band, entry: true }), g = t.g, DOOR = 2.45, which = t.doors.findIndex((z) => Math.abs(z - DOOR) < 0.1), y0 = 1 - 2 * foot; g.traverse((o) => { o.castShadow = false; }); g.name = 'the train that comes in'; g.visible = false; g.userData.big = true; W.root.add(g);
  W.before((r, cam) => { const b = W.st.beat, on = b > come && b < through; g.visible = on; if (!on) return; const e = cam.matrixWorld.elements, p = cam.position, h = Math.hypot(e[8], e[10]), fx = -e[8] / h, fz = -e[10] / h, k = Math.tan(cam.fov * PI / 360);
    // the ray through the middle of the picture at height y (1 above, -1 below): how high it is where it meets the train
    const high = (y) => { const d = [0, 1, 2].map((i) => -e[8 + i] + e[4 + i] * y * k), q = near / (d[0] * fx + d[2] * fz); return [p.y + d[1] * q, q]; }, [lo, q] = high(y0), [hi] = high(1), wide = k * cam.aspect * q, s0 = (hi - lo) / tallest, in_ = sm((b - open - 0.12) / (through - open - 0.12)) ** 1.5, s = s0 * (1 + in_ * (1.12 * Math.max(wide / 0.62, (hi - lo) / 1.86) / s0 - 1)), drop = 1.4 * (lo - high(-1)[0]) * Math.max(0, in_ - 0.35) / 0.65, X = (wide + 7.5 * s0) * Math.max(0, 1 - (b - come) / (stop - come)) ** 2.4;
    g.position.set(p.x + fx * near + e[0] * (X + DOOR * s), lo - drop, p.z + fz * near + e[2] * (X + DOOR * s));      // (the sill goes by under us at the end)
    g.rotation.y = Math.atan2(fx, fz) + PI / 2; g.scale.setScalar(s); t.run.value = -X * 0.4; t.open(which, sm((b - open) / 0.34)); t.show(); for (const o of t.riders.door) o.visible = b < open; for (const o of t.riders.sides) o.visible = s < wide; });      // (the panes beside the door begin a metre from its middle: once they are out of the picture nobody is needed behind them)
}

export function* packed(W, B0, B1, { seed = 44 } = {}) {
  const r = rng(seed), was = new Set(); W.scene.traverse((o) => { was.add(o); }); const T = yield* carriage(W, trains(W, B0, B1, { beside: false, riders: 1.9, next: 2, hold: [B0 - 1.4, B1 + 1.2], outside: { bed: 0x9a948c, warm: [1.10, 1.04, 0.92], city: { tone: 1.22, air: 0.95 } }, seat: 0x4f6f94, stripe: 0xe8862a, wide: 64, ceiling: [0.30, 0.42, 0.52], prints: 0.3, sunny: true, bright: 0.45, shafts: 0.10 })); W.scene.traverse((o) => { if (!was.has(o) && /mast/.test(o.name)) o.visible = false; });            // (a mast flying by the lens hides the line)
  // whoever stands: as close together as they can, but far enough from the way for a tap that comes a little early or late; nobody before the line or the next two beats of its way, in a wide picture or a tall one, and nobody on a percent sign or before it (engine/signs.js lays them there)
  const seat = new Map(), lens = (b, tall) => { const k = b + (tall ? 't' : 'w'); if (!seat.has(k)) seat.set(k, [...poseAt(focusAt(b, tall), 0, b, tall).p]); return seat.get(k); }, TOP = 3.1;
  const hides = (x, z) => { const bn = Math.round(beatNear(x, z) * 4) / 4; for (const tall of [false, true]) for (let b = Math.max(START, bn - 7); b <= bn + 3; b += 0.25) { const c = lens(b, tall); for (let a = -0.6; a <= 2.3; a += 0.2) { const s = lineAt(b + a), dx = s.x - c[0], dz = s.z - c[2], l2 = dx * dx + dz * dz, t0 = c[1] > TOP ? (c[1] - TOP) / (c[1] - 0.3) : 0, t = Math.min(0.97, Math.max(t0, ((x - c[0]) * dx + (z - c[2]) * dz) / l2)); if (Math.hypot(c[0] + dx * t - x, c[2] + dz * t - z) < 0.60) return true; } } return false; };
  const words = (CHART.signs || []).map((s) => { const at = s.at ?? beatOf(s.percent), a = posAt(at); return [a.x + Math.SQRT1_2 * (s.forward - s.right), a.z + Math.SQRT1_2 * (s.forward + s.right), at, s.way]; }).filter(([, , b]) => b > B0 && b < B1);
  // (while the line comes up to them they are read from farther off as well: nobody in between, seen from either lens)
  const reads = (x, z) => words.some(([X, Z, at, way]) => { for (const tall of [false, true]) for (let b = at - 3.5; b <= at + 1.5; b += 0.25) { const c = lens(b, tall); for (let a = -2.6; a < 3; a += 1.3) { const dx = X + (way === 'x' ? -a : 0) - c[0], dz = Z + (way === 'x' ? 0 : a) - c[2], t0 = c[1] > TOP ? (c[1] - TOP) / c[1] : 0, t = Math.min(1, Math.max(t0, ((x - c[0]) * dx + (z - c[2]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(c[0] + dx * t - x, c[2] + dz * t - z) < 0.55) return true; } } return false; });
  const F = [], near = (x, z, d) => F.some((f) => Math.hypot(f[0] - x, f[1] - z) < d) || T.folk.some((f) => Math.hypot(f[0] - x, f[1] - z) < d);
  for (const c of T.cars) { const S = Math.sin(c.ry), C = Math.cos(c.ry); for (let i = 0; i < 900; i++) { const x = Math.max(-5.36, Math.min(5.36, (r() * 2 - 1) * 5.5)), z = (r() - 0.5) * (T.long - 0.6), X = c.x + C * x + S * z, Z = c.z - S * x + C * z; if (W.gap(X, Z) < 2.3 || near(X, Z, 1.02) || words.some(([x, z]) => { const f = (X - x + Z - z) * Math.SQRT1_2, r = (Z - z - X + x) * Math.SQRT1_2; return Math.abs(r) < 3.2 && f > -7 && f < 3.8; }) || hides(X, Z) || reads(X, Z)) continue;
    F.push([X, Z, c.ry + (r() < 0.68 ? 0 : PI) + (r() - 0.5) * 1.5, 0, 0, { who: r() < 0.62 ? 'officeM' : 'officeF', pose: r() < 0.55 ? 'phone' : 'stand' }]); } yield; }
  for (const m of crowd(W, F, { seed, y: 0.03, wear: 'office' }).all) if (m.name === 'people') W.solids.add(m, W.cur, { fix: true });      // (whoever runs off the way runs into somebody)
  // Three hundred people in one picture: fewer of them than elsewhere are drawn in full. Those in front hide most of the others, and nobody sees which of the heads behind are plain. Fewest of all
  // where the footbridge comes in, for then there are two places to draw
  const S = STAGES.get(W.root), usual = S.most, some = (k) => W.low ? usual : usual.map((n, i) => Math.round(n * [0.75, 0.7, 0.65, 0.45][i] * k)), here = some(1), last = some(0.7);
  W.before(() => { const b = W.st.beat; S.most = b < B0 - 2 || b > B1 + 1 ? usual : b > B1 - 3.5 ? last : here; });
  entry(W, ENTRY);
  // the white at the far end belongs to the inside of the car: whoever looks down on it from above, as in a tall picture, sees the yard and the town clearly
  W.before((q, cam, scene) => { const b = W.st.beat, k = sm((cam.position.y - 5.8) / 1.2); if (b < B0 || b > B1 + 1 || !k) return; const f = scene.fog; f.near += (70 - f.near) * k; f.far += (380 - f.far) * k; });
  for (const q of corners(B0 + 0.3, B1)) { const o = ring(W, q.x, q.z, { R: 4, colour: 0xd8e8ff, power: 0.6, y: 0.06 }); W.onTap(q.beat, () => o.go()); }
}
