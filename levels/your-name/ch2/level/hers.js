// The first time: he wakes up in her room and is her. The door slides aside, her little sister looks in and says nothing; on the bed sits somebody who looks at
// a pair of hands and does not know them. Then on over the mats, and with every tap one more pane of the window lets the sun in.
import { herroom, hers } from 'places/herroom.js';
import { corners } from 'places/land.js';
import { way } from 'places/way.js';

export const RY = Math.PI / 4, AT = { x: 99.42, z: 73.12 }, HERS = hers(RY);
export function* hersRoom(W, b0, b1) {
  const H = yield* herroom(W, { ...AT, ry: RY, seen: [b0, b1], lit: 0 }), C = corners(b0, b1);
  way(W, b0 - 0.5, b1 + 0.2, { kind: 'sash', glow: 0.10 });
  C.forEach((q, i) => W.onTap(q.beat, () => { if (!i) H.open(); if (q.beat > 22.5) H.more(); H.pull(i % 3 ? 0.3 : 0.7); }));
  return H;
}
