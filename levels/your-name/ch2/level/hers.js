// The first time: he wakes up in her room and does not know it. The door slides aside; the bed is still warm, its cover thrown back, a telephone he has never
// seen lies on the mat and rings. Then on over the mats.
// The sun lies in the room from the start: when every tap let it through one more pane, the way flashed (Jerry, 2026-12-25).
import { herroom, hers } from 'places/herroom.js';
import { corners } from 'places/land.js';
import { way } from 'places/way.js';
import { posAt } from 'engine/path.js';
import { T } from './level.js';

// (from where the line comes in: the room stands round the way, wherever the song puts it)
export const RY = Math.PI / 4, IN = posAt(T.FIRST), AT = { x: IN.x + 14.21, z: IN.z + 10.69 }, HERS = hers(RY);
export function* hersRoom(W, b0, b1) {
  const H = yield* herroom(W, { ...AT, ry: RY, seen: [b0, b1], bed: [-12.2, -26.5, -Math.PI / 2] }), C = corners(b0, b1);      // (her bed lies along the left wall: across the room its cover hid the way for four beats)
  way(W, b0 - 0.5, b1 + 0.2, { kind: 'sash', glow: 0.10 });
  C.forEach((q, i) => W.onTap(q.beat, () => { if (!i) H.open(); H.pull(i % 3 ? 0.3 : 0.7); }));
  // three quick taps: the telephone by the pillow rings and rings
  C.slice(5, 8).forEach((q) => W.onTap(q.beat, H.ring));
  return H;
}
