// The last picture: the red cord from her head to his, lying in the air between them as an eight. The same knot as in
// places/touches.js, but its middle can be chosen: here it has to stand against the blue steps, clear of their red rails.
import * as THREE from 'three';
import { glow, smooth } from 'models/core.js';
import { eight, growing } from 'places/touches.js';
import { TAU, S2 } from 'places/land.js';

// a, b: the two heads; at: the beat it begins; right, ahead, up: from the middle between the heads (metres, as the camera sees it)
export function tie(W, a, b, at, { right = 0, ahead = 3.7, up = 2.7, size = 3.1 } = {}) {
  const C = [(a.x + b.x) / 2 + S2 * (ahead - right), up, (a.z + b.z) / 2 + S2 * (ahead + right)];
  const e = eight(W, C, { from: at, takes: 4, size, width: 0.10, ends: [[a.x, 0.95, a.z], [b.x, 0.95, b.z]] });
  const loop = [[-0.5, 0.06], [-0.52, 0.5], [-0.48, 0.92], [0, 0.95], [0.48, 0.92], [0.52, 0.5], [0.5, 0.06]];
  for (const [h, u, v] of [[a, 1, 0], [b, 0, 1]]) growing(W, loop.map(([q, y]) => [h.x + q * u, y, h.z + q * v]), { width: 0.12, sway: 0, name: 'the eight' }, (x) => (x - at - 3.8) / 0.8).userData.hangs = 'between the two';
  // eight beads were lost along the way; every one that was found gives the cord one more light
  const beads = Array.from({ length: 8 }, (_, i) => { const p = e.on((i + 0.5) / 8 * TAU), g = glow(0xffd9e4, 0.8, 1); g.name = 'bead'; g.material.fog = false; W.add(g, p[0], p[2], { y: p[1] }); g.userData.hangs = 'on the cord'; return g; });
  W.each((x, dt, t) => { const got = W.gems?.list ? W.gems.list.filter(g => g.taken).length : 8; beads.forEach((g, i) => { const k = i < got ? smooth((x - at - 1.4 - i * 0.24) / 0.5) : 0; g.visible = k > 0; if (k > 0) g.scale.setScalar((0.9 + 0.15 * Math.sin(t * 2.4 + i)) * k); }); });
}
