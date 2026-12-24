// The last picture before twilight: the way over the rim, clear as far as one sees; and further on the clouds come over the edge
// from outside and pour down into the bowl, as they do on a real mountain in the evening. A red light is in them. Where she is, one cannot see
//
//   apart(W, { crest, H, from, to, light })     crest, H: what rim() gives back; from, to: where they come over, metres round the ring; light: [metres round the ring, height]
import { NormalBlending } from 'three';
import { glow, lerp, smooth } from 'models/core.js';
import { puffs, cloudLand, cloudLamp } from 'engine/cloudsea.js';
import { rng } from 'places/land.js';

export function apart(W, { crest, H, from, to, light: [ls, ly] }) {
  const r = rng(31), L = [], mid = crest((from + to) / 2, -4), lamp = cloudLamp(), heap = (s, w, up, size, kind, a = 1) => { const [x, z] = crest(s, w); L.push({ x, z, y: Math.max(H(x, z), -19) + up * size, size, kind, a, flip: r() < 0.5, turn: (r() - 0.5) * 0.5 }); };
  // outside great heaps lean against the mountain, a few of them stand over the edge; inside it runs down the wall in tongues, torn, thinner and thinner
  for (let s = from; s < to; s += 6 + 8 * r()) { const e = smooth((s - from) / 18) * smooth((to - s) / 26), big = r(); heap(s, 24 + 16 * r(), 0.40, lerp(22, 42, big * big) * lerp(0.5, 1, e), Math.floor(r() * 4)); if (r() < 0.55) heap(s + 5 * r(), 7 + 7 * r(), 0.16 + 0.10 * r(), lerp(11, 25, r() * r()) * lerp(0.6, 1, e), Math.floor(r() * 4)); }
  for (let s = from + 7; s < to - 6; s += 9 + 11 * r()) { const long = 14 + 34 * r() * r(), wide = 13 + 9 * r(); for (let d = -4, k; d < long; d += wide * (0.30 + 0.12 * k)) { k = Math.max(0, d) / long; heap(s + 5 * (r() - 0.5) + 0.22 * d, -d, lerp(0.16, 0.08, k), wide * lerp(1.15, 0.6, k) * (0.85 + 0.35 * r()), k < 0.12 && r() < 0.5 ? Math.floor(r() * 4) : 4 + Math.floor(r() * 4), lerp(1, 0.25, k * k)); } }
  const c = puffs(L, { near: [14, 34], lamp, land: cloudLand(mid[0], mid[1], 1.5 * (to - from) + 90, H, -8, 96), name: 'clouds over the edge' }); c.renderOrder = 3; W.add(c);
  const [x, z] = crest(ls, 2), y = H(x, z) + ly; lamp.at.set(x, y, z); lamp.reach = 8;
  // (the light itself: only a small heart, the rest is what the cloud does with it)
  const heart = [[glow(0xff3a26), 6, 0.75], [glow(0xffd8c4), 1.8, 1]]; heart.forEach(([q], i) => { q.name = 'a red light in the cloud'; q.userData.hangs = 'in the cloud'; q.material.fog = false; q.material.depthTest = false; q.material.blending = NormalBlending; q.renderOrder = 6 + i; W.add(q, x, z, { y }); });
  W.each((b, dt, t) => { const k = 0.93 + 0.07 * Math.sin(t * 2.4); lamp.colour.setRGB(3.4 * k, 0.40 * k, 0.22 * k); for (const [q, size, a] of heart) { q.material.opacity = a * k; q.scale.setScalar(size); } });
}
