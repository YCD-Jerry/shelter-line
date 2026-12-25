// The morning train, full to the doors: the shared carriage (places/cars.js) with nobody's seat free, all in grey and black,
// all with their heads down. The line has just the width of its own floor.
import { CHART } from 'engine/chart.js';
import { posAt, beatOf } from 'engine/path.js';
import { trains } from 'places/cars.js';
import { carriage } from './carriage.js';
import { crowd } from 'places/folk.js';
import { corners, ring, midline, rng, PI } from 'places/land.js';

export function* packed(W, B0, B1, { seed = 44 } = {}) {
  const r = rng(seed), was = new Set(); W.scene.traverse((o) => { was.add(o); }); yield* carriage(W, trains(W, B0, B1, { beside: false, riders: 0, next: 2, hold: [B0 - 1.4, B1 + 1.2], outside: { bed: 0x8f8a84, warm: [1.04, 1.0, 0.92] }, seat: 0x4f6f94, stripe: 0xe8862a }), { solo: true }); W.scene.traverse((o) => { if (!was.has(o) && /mast/.test(o.name)) o.visible = false; });            // (a mast flying by the lens hides the line)
  const L = midline(B0, B1, { w: 3 }), F = [], words = (CHART.signs || []).map((s) => { const a = posAt(s.at ?? beatOf(s.percent)); return [a.x + Math.SQRT1_2 * (s.forward - s.right), a.z + Math.SQRT1_2 * (s.forward + s.right)]; });      // (nobody stands on a percent sign, or before it: engine/signs.js lays them there)
  for (let i = 0; i < 2400 && F.length < 130; i++) { const b = B0 - 1 + r() * (B1 - B0 + 3), s = r() < 0.16 ? -(3.4 + r() * 1.1) : 1.6 + r() * 2.9, q = L.bank(b, s); if (W.gap(q.x, q.z) < 1.62 || F.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 0.95) || words.some(([x, z]) => { const f = (q.x - x + q.z - z) * Math.SQRT1_2, r = (q.z - z - q.x + x) * Math.SQRT1_2; return Math.abs(r) < 3.2 && f > -7 && f < 2.4; })) continue; const man = r() < 0.62; F.push([q.x, q.z, q.ry + (r() < 0.5 ? 1 : -1) * PI / 2 + (r() - 0.5) * 0.7, 0, 0.82 + r() * 0.1, { who: man ? 'officeM' : 'officeF' }]); }
  crowd(W, F, { seed, y: 0.04, wear: 'office', do: ['phone', 'stand', 'phone', 'stand'] });
  for (const q of corners(B0 + 0.3, B1)) { const o = ring(W, q.x, q.z, { R: 4, colour: 0xd8e8ff, power: 0.6, y: 0.06 }); W.onTap(q.beat, () => o.go()); }
}
