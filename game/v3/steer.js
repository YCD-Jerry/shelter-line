// The line under the player's hand. No Three.js, no DOM, like path.js.
//
// The most ordinary line there is (Jerry 2026-12-22 02:47: "the plainest one, even a little clumsy; it must not change
// its place, no animation"): it runs straight, a tap turns it by a right angle at that very spot, and what has been
// drawn never moves again. Nothing slides, nothing jumps back.
//
// A tap a little early or late therefore leaves the line a little beside the way (0.05 s: 0.6 m). It must not add up
// over 498 taps, so the next straight piece makes up for it in the one way that cannot be seen: the head runs it a
// touch faster or slower. In between, its speed never changes. (Jerry 2026-12-22 17:41, on a phone: it does not feel smooth.
// Up to 15 % within a single piece was seen: at one turn in ten the speed changed by a quarter. Now it is 8 % at the
// most, over as many pieces as it takes; only a line far off the way, more than REST, comes back quicker.)
import { MPB, posAt, yAt } from './path.js';

export const EVEN = 0.08, REST = 0.6, FAST = 0.4;       // (a share of the speed; metres; the share when it is far off)
// beside another line (bars 73-88, main.js touchesPink) the line keeps closer to its own way: a touch is a fall there, and
// what one tap was off must not be added to the next. (The pieces are long there: it is hardly to be seen)
export const CLOSE = { from: 286, to: 348, even: 0.2, rest: 0.2 };
export const flip = d => d === 'A' ? 'B' : 'A';

export class Steer {
  constructor(P, b0) {
    this.P = P; this.last = P.length - 2;         // P[1..last] are the corners
    let n = 1; while (n <= this.last && P[n].beat <= b0) n++;
    const p = posAt(P, b0);
    this.next = n;                                // the corner the next tap is for
    this.pts = [{ x: p.x, z: p.z, y: yAt(P, b0), b: b0, gap: false }];   // the points of the drawn line: once here, they stay
    this.free = null; this.run(p.x, p.z, b0, P[n - 1].dir);
  }
  // a new straight piece from (x, z) at beat b, at the speed that brings it level with its corner on the corner's beat
  run(x, z, b, dir) {
    const c = this.P[Math.min(this.next, this.P.length - 1)], left = c.beat - b, way = dir === 'A' ? c.x - x : c.z - z;
    const near = b >= CLOSE.from && b < CLOSE.to, EV = near ? CLOSE.even : EVEN, RS = near ? CLOSE.rest : REST; let v = MPB;
    if (left > 0.001) {
      v = Math.max(MPB * (1 - EV), Math.min(MPB * (1 + EV), way / left));
      const over = way - v * left;                // still this far off at the corner: more than REST is not left for the next pieces
      if (Math.abs(over) > RS) v = Math.max(MPB * (1 - FAST), Math.min(MPB * (1 + FAST), (way - Math.sign(over) * RS) / left));
    }
    this.leg = { x, z, b, dir, v, end: Math.max(b, c.beat) };
  }
  head(b, o = {}) {
    const g = this.free || this.leg, t = Math.max(0, b - g.b), s = this.free ? t * MPB : Math.min(t, g.end - g.b) * g.v + Math.max(0, b - g.end) * MPB;
    o.x = g.x + (g.dir === 'A' ? s : 0); o.z = g.z + (g.dir === 'B' ? s : 0); o.y = this.free ? g.y : yAt(this.P, b); o.dir = g.dir; return o;
  }
  // the tap for the next corner, at beat b: turn here and now
  turn(b) {
    const h = this.head(b), k = this.next++;
    this.pts.push({ x: h.x, z: h.z, y: h.y, b, c: this.P[k].beat, gap: false });      // (c: the corner's own beat, which says the piece's colour)
    this.run(h.x, h.z, b, flip(h.dir)); return k;
  }
  // a new piece of the line in the middle of a straight run (path.js BENDS); gap: the head flew here, nothing is drawn behind it
  bend(k, gap) { const h = this.head(k); this.pts.push({ x: h.x, z: h.z, y: h.y, b: k, gap }); }
  // off the way from beat b on (a corner missed; or, turned: a tap where there was none): it runs straight, on its own
  leave(b, turned) {
    const h = this.head(b);
    if (turned) this.pts.push({ x: h.x, z: h.z, y: h.y, b, gap: false });
    this.free = { x: h.x, z: h.z, y: h.y, b, dir: turned ? flip(h.dir) : h.dir };
  }
  // and on it again: a tap at beat b turns it the way the route goes, with corner n the next one
  join(b, n) {
    const h = this.head(b); this.pts.push({ x: h.x, z: h.z, y: h.y, b, gap: false });
    this.free = null; this.next = n; this.run(h.x, h.z, b, flip(h.dir));
  }
}

// Is a tap at beat bt for the corner at beat cb? (all in beats) win: how far off it may be. Everybody taps a little to
// one side of the beat, and it is always the same side (their hand, their headphones); the window moves over with them,
// by 0.04 s at the most, so a steady player is not caught out by the edge that is nearer.
export class Judge {
  constructor(win, spb) { this.win = win; this.max = 0.04 / spb; this.lean = 0; }
  hit(bt, cb) { return Math.abs(bt - cb - this.lean) <= this.win; }
  over(b, cb, grace = 0) { return b > cb + this.lean + this.win + grace; }
  learn(bt, cb) { this.lean += (Math.max(-this.max, Math.min(this.max, bt - cb)) - this.lean) * 0.06; }
}
