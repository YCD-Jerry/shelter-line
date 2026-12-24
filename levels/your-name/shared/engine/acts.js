// A quiet passage asks for one thing to be done by hand: a page turned, a cup emptied, a sign written in a palm. Nobody can
// fail. chart.json: "asks": [{ "beat": 40 }], and if wanted "wait": 4, "dead": true, "cut": true (the music, "score", breaks off with this tap: main.js)
// Towards that beat time runs slower and slower and stands still just before it: the line rests, the picture breathes. A tap,
// and what the places have put behind that beat (W.each(b => ... b > 40 ...)) happens at once. No tap: after `wait` seconds it
// happens by itself. dead: the tap is heard and nothing answers; it goes on when the wait is over.
// No Three.js, no clock of its own: feed it the music's beat once a frame, it answers the beat of the picture.
const SLOW = 1.2, NEAR = 0.02;      // so many beats before the act time begins to slow; so close to it, it stands
export class Acts {
  constructor(list, spb) { this.list = (list || []).map(a => ({ wait: 4, dead: false, ...a })).sort((a, b) => a.beat - b.beat); this.spb = spb; this.back(-1e9); }
  // from beat b on nothing has been done yet
  back(b) { this.i = this.list.findIndex(a => a.beat > b); if (this.i < 0) this.i = this.list.length; this.b = this.raw = null; this.pace = 1; this.stood = 0; this.done = false; this.tries = 0; }
  // raw: the music's beat now; self: it plays itself (auto play waits only as long as a hand would). Answers the picture's beat
  at(raw, self = false) {
    if (this.b === null) { this.raw = raw; return this.b = this.short(raw); } const d = Math.max(0, raw - this.raw); this.raw = raw; const a = this.list[this.i], left = a ? a.beat - this.b : 1e9;
    if (a && left < SLOW && !this.done) {
      const go = Math.min(1, Math.sqrt(left / SLOW) * 1.05); this.pace = Math.min(this.pace + d * 2, go); this.b = Math.min(a.beat - NEAR * 0.5, this.b + d * this.pace);
      if (a.beat - this.b < NEAR * 6) { this.stood += d * this.spb; if (this.stood > (self ? 0.7 : a.wait)) this.done = true; }
    } else { this.pace = Math.min(this.done ? 3 : 1, this.pace + d * (this.done ? 9 : 1.6)); if (!this.done && this.pace > 1) this.pace = 1; this.b += d * this.pace; if (a && this.b >= a.beat) { this.i++; this.done = false; this.stood = 0; this.tries = 0; this.pace = Math.min(this.pace, 1); this.b = this.short(this.b); } }
    return this.b;
  }
  // (a long hitch never carries the picture past the next thing to be done by hand)
  short(b) { const a = this.list[this.i]; return a ? Math.min(b, a.beat - NEAR) : b; }
  // is it waiting for a hand (and has it for a moment: then a word may say so)
  get asks() { const a = this.list[this.i]; return !!a && !this.done && a.beat - this.b < SLOW; }
  get long() { return this.asks && this.stood > 1.1 && !this.tries; }
  tap() { if (!this.asks) return false; this.tries++; if (!this.list[this.i].dead) this.done = true; return true; }
}
