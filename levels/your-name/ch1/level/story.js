// What only this chapter tells, set into the shared places: the lines the other one drew here long ago, and the light it
// leaves behind when the day is over.
import { mirrored, OTHERS } from 'engine/two.js';
import { trail } from 'places/trail.js';
import { motes } from 'places/air.js';
import { clamp, smooth, rng, TAU } from 'places/land.js';
import { glow } from 'models/core.js';

// the same steps, the other way round, from the place where both were at beat `at`: seen from above the two make a plait
export const wornLine = (W, at, b0, b1, look) => trail(W, mirrored(at, b0, b1), look);

// The oncoming line is past, the sun is down: what it drew comes loose from the ground and goes up among the stars. It does
// not say goodbye
export function gone(W, { from = 133.6, over = 139 } = {}) {
  const L = OTHERS[0].pts, r = rng(77), N = 44, air = motes(W, { colour: 0xffb8a0, seed: 4 }), bits = [];
  const len = L.slice(1).map((p, i) => Math.abs(p.x - L[i].x) + Math.abs(p.z - L[i].z)), all = len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < N; i++) { let s = (0.02 + 0.5 * i / N) * all, k = 0; while (s > len[k]) s -= len[k++]; const a = L[k], b = L[k + 1], t = s / len[k], g = glow(0xff7a5a, 1.7, 1); g.name = 'what is left'; g.material.opacity = 0; g.material.fog = false; g.userData.hangs = 'light'; const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; W.add(g, x, z, { y: 0.5 }); bits.push({ g, x, z, at: i / N, a: r() * TAU, v: 0.6 + r() * 0.9 }); }
  W.at(from, () => { for (let i = 0; i < N; i += 5) air.burst(bits[i].x, 0.5, bits[i].z, 12); });
  W.each((b, dt, t) => { const on = b > from - 0.1 && b < over + 1; for (const o of bits) { o.g.visible = on; if (!on) continue; const s = Math.max(0, b - from - o.at * 0.6); o.g.position.set(o.x + Math.sin(o.a + s * 0.7) * 1.2 * s + 3 * s * smooth(s), 0.5 + o.v * s * (0.7 + 0.6 * s), o.z + Math.cos(o.a * 1.7 + s * 0.6) * 1.2 * s + 3 * s * smooth(s)); o.g.scale.setScalar((1.8 - 0.9 * smooth(s / 1.6)) * (0.9 + 0.2 * Math.sin(t * 5 + o.a))); o.g.material.opacity = 0.9 * smooth((b - from) / 0.3) * (1 - smooth((b - over + 1.6) / 1.6)); } });
}
