// How far the loading is, 0 to 1, going up as evenly as the time does: each stage counts for as long as it took the last time
// on this device (never yet: as long as in the chapter that was built last; the very first time: a guess), and secs says how many seconds are probably left.
//   const P = new Progress([['build', 6], ['send', 2]], (k, secs) => ...);   P.at('build', 0.3)   P.end()
import { load, save } from './store.js';

export class Progress {
  constructor(stages, show, key = 'took') {
    const last = load(key, null) || load(key + 'Any', null) || {}; this.key = key; this.show = show; this.names = stages.map(s => s[0]); this.want = stages.map(([n, s]) => last[n] > 0 ? last[n] : s); this.sum = this.want.reduce((a, s) => a + s, 0);
    this.i = 0; this.k = 0; this.took = {}; this.t0 = this.t = performance.now(); this.top = 0;
  }
  at(name, k = 0) {
    const i = this.names.indexOf(name), now = performance.now(); if (i > this.i) { this.took[this.names[this.i]] = (now - this.t) / 1000; this.t = now; this.i = i; } else if (i < this.i) return;
    const before = this.want.slice(0, i).reduce((a, s) => a + s, 0), done = before + this.want[i] * Math.min(1, Math.max(0, k)); this.top = Math.max(this.top, Math.min(0.995, done / this.sum));
    const gone = (now - this.t0) / 1000, pace = done > 1 ? Math.min(6, Math.max(0.15, gone / done)) : 1; this.show(this.top, (this.sum - done) * pace);
  }
  end() { this.took[this.names[this.i]] = (performance.now() - this.t) / 1000; for (const n in this.took) this.took[n] = +Math.max(0.05, this.took[n]).toFixed(2); save(this.key, this.took); save(this.key + 'Any', this.took); this.show(1, 0); }
}
