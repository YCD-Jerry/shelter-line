// The first time: he wakes up in her room and is her. The door slides aside, her little sister looks in and says nothing; on the bed sits somebody who looks at
// a pair of hands and does not know them. Then on over the mats, and with every tap one more pane of the window lets the sun in.
import { herroom, hers } from 'places/herroom.js';
import { corners } from 'places/land.js';
import { way } from 'places/way.js';

export const RY = Math.PI / 4, AT = { x: 99.42, z: 73.12 }, HERS = hers(RY);
export function* hersRoom(W, b0, b1) {
  const H = yield* herroom(W, { ...AT, ry: RY, seen: [b0, b1], lit: 0, sister: true }), C = corners(b0, b1);
  way(W, b0 - 0.5, b1 + 0.2, { kind: 'sash', glow: 0.10 });
  C.forEach((q, i) => W.onTap(q.beat, () => { if (!i) H.open(); if (q.beat > 22.5) H.more(); H.pull(i % 3 ? 0.3 : 0.7); }));
  // on the fourth tap she looks up
  C.slice(3, 5).forEach((q, i) => W.onTap(q.beat, () => { H.her.userData.look(1 + i); if (i) H.her.userData.face('startled'); })); W.onTap(C[1].beat, () => H.sister.userData.look(1));
  // three quick taps: the telephone by the pillow rings and rings
  C.slice(5, 8).forEach((q) => W.onTap(q.beat, H.ring));
  // (the sister is gone as soon as she is out of the picture: a tall one passes right by her elbow)
  W.each((b) => { H.her.visible = b > b0 - 0.3 && b < 25; H.sister.visible = b > b0 - 0.3 && b < (innerHeight > innerWidth ? 20.7 : 21.6); });
  return H;
}
