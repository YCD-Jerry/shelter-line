// The line under the player's hand (2026-12-22, Jerry: work on the hand feel). No Three.js, no DOM, like path.js.
//
// Before: a tap a little early did nothing until the corner's own beat (up to 0.13 s of waiting), and a tap a little
// late made the head jump from where it was back onto the way in one frame. Now the line turns on the very moment of
// the tap, wherever it is, and what it is off the way by then melts away over the next half beat: the whole last piece
// of the line slides over with it, so it stays one unbroken line of right angles and never jumps. The beat it is on is
// never lost: a tap 50 ms late turns 50 ms late and is back in step by the time the next one comes.
//
// How: after a turn the head runs on the new straight piece ("leg") with two offsets that ease to nothing: `a` across
// it and `l` along it. The corner it turned at carries `a` too. As the turns alternate, a corner's x offset and z offset
// belong to the legs on its two sides, and each leg stays straight.
import { MPB, posAt, yAt } from './path.js';

export const SETTLE = 0.45;                       // beats (0.27 s): shorter and an early turn would nearly stop the head
const NONE = { v: 0, t: -1e9 };
const smooth = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
export const flip = d => d === 'A' ? 'B' : 'A';

export class Steer {
  constructor(P, b0) {
    this.P = P; this.last = P.length - 2;         // P[1..last] are the corners
    let n = 1; while (n <= this.last && P[n].beat <= b0) n++;
    const p = posAt(P, b0), q = P[n - 1];
    this.next = n;                                // the corner the next tap is for
    this.leg = { x: q.x, z: q.z, beat: q.beat, dir: q.dir };
    this.a = NONE; this.l = NONE; this.stop = Infinity; this.free = null;
    this.pts = [{ x: p.x, z: p.z, y: yAt(P, b0), b: b0, ex: NONE, ez: NONE, gap: false }];   // the points of the drawn line
  }
  val(e, b) { return e.v === 0 ? 0 : e.v * (1 - smooth((Math.min(b, this.stop) - e.t) / SETTLE)); }
  // where a point of the line is at beat b, and whether it has come to rest
  at(i, b, o = {}) { const p = this.pts[i]; o.x = p.x + this.val(p.ex, b); o.z = p.z + this.val(p.ez, b); o.y = p.y; return o; }
  rested(i, b) { const p = this.pts[i], t = Math.min(b, this.stop); return b >= this.stop || (t - p.ex.t >= SETTLE && t - p.ez.t >= SETTLE); }
  head(b, o = {}) {
    const f = this.free;
    if (f) { const s = Math.max(0, b - f.b) * MPB; o.x = f.x + (f.dir === 'A' ? s : 0); o.z = f.z + (f.dir === 'B' ? s : 0); o.y = f.y; o.dir = f.dir; return o; }
    const g = this.leg, s = (b - g.beat) * MPB + this.val(this.l, b), c = this.val(this.a, b), A = g.dir === 'A';
    o.x = g.x + (A ? s : c); o.z = g.z + (A ? c : s); o.y = yAt(this.P, b); o.dir = g.dir; return o;
  }
  // the tap for the next corner, at beat b: turn here and now
  turn(b) {
    const k = this.next++, c = this.P[k], A = this.leg.dir === 'A', s = (b - c.beat) * MPB;
    const na = { v: s + this.val(this.l, b), t: b }, nl = { v: this.val(this.a, b) - s, t: b };
    this.pts.push({ x: c.x, z: c.z, y: yAt(this.P, c.beat), b: c.beat, ex: A ? na : this.a, ez: A ? this.a : na, gap: false });
    this.a = na; this.l = nl; this.leg = { x: c.x, z: c.z, beat: c.beat, dir: flip(this.leg.dir) };
    return k;
  }
  // a new piece of the line in the middle of a leg (path.js BENDS); gap: the head flew here, nothing is drawn behind it
  bend(k, gap) {
    const g = this.leg, s = (k - g.beat) * MPB, A = g.dir === 'A';
    this.pts.push({ x: g.x + (A ? s : 0), z: g.z + (A ? 0 : s), y: yAt(this.P, k), b: k, ex: A ? this.l : this.a, ez: A ? this.a : this.l, gap });
  }
  // off the way from beat b on (a corner missed; or, turned: a tap where there was none): it runs straight, on its own
  leave(b, turned) {
    const h = this.head(b);
    if (!this.free) this.stop = b;
    if (turned) this.pts.push({ x: h.x, z: h.z, y: h.y, b, ex: NONE, ez: NONE, gap: false });
    this.free = { x: h.x, z: h.z, y: h.y, b, dir: turned ? flip(h.dir) : h.dir };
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
