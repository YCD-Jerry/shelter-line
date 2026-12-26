// The song, for the game beside the page. It sounds in the page (engine/audio.js); its clock is told here at every picture the page makes, and
// between two of them it goes on by itself: beatAt is the same sum as there. Both clocks count the same seconds, from different beginnings (D).
import { far, G } from './inwork.js';
import { SPB, secAt, beatAtSec } from '../engine/path.js';

export class Music {
  constructor({ mute = false } = {}) { this.mute = mute; this.ctx = this.buffer = null; this.latency = G.lat; this.rate = 1; this.off = null; this.clock = { mode: 'perf', t0: 0, p0: 0, beat: 0 }; this.D = -1e15; far.on('clock', (d) => this.hear(d)); }
  // (how far apart the two beginnings are: what was said longest under way says too little, so the largest is the true one)
  hear({ n, clock, off, rate, lat }) { this.D = Math.max(this.D, n - performance.now()); this.clock = clock; this.off = off; this.rate = rate; this.latency = lat; }
  prepare(heard = () => {}) { far.on('heard', ({ v }) => heard(v)); return far.ask('tune'); }
  sync() {} open() { return null; } bed() {} score() {} ambient() {} can() { return far.ask('can'); }
  setRate(r) { far.say('music', { f: 'setRate', a: [r] }); }
  async start(beat) { this.hear(await far.ask('start', { beat })); }
  stop(fade = 0.02, tape = false) { far.say('music', { f: 'stop', a: [fade, tape] }); }
  beatAt(now) {
    const k = this.clock, at = now + this.D, h = k.mode === 'ctx' ? at / 1000 + (this.off || 0) - k.t0 : (at - k.p0) / 1000, w = k.was;
    return h < 0 && w ? beatAtSec(w.sec + (h + w.len) * w.rate) : beatAtSec(secAt(k.beat) + h * this.rate);
  }
}
