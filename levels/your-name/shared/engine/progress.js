// How far the loading is, 0 to 1, and how many seconds are left: what is really done, never a guess at what somebody would like to see (Jerry, 12-26).
// Two things go on side by side: the stages, one after the other, and the song, that comes over the net meanwhile. Each counts for the seconds it took on this device the last time,
// and within itself by the curve it had then (a stage that is slow at its beginning is slow there again). What is there is what is no longer to be waited for: of both the one that has
// more before it. So 99 % is only there when a hundredth of the wait is left, whichever of the two it is.
//   const P = new Progress(['build', 'send', ...], (k, secs) => ...);   P.at('build', 0.3)   P.song(0.4)   P.end()
// A chapter that was never opened here: its seconds in usual.js (tools/usual.cjs), as much faster or slower as the chapter opened last was here. Nothing opened yet: secs is -1, since nobody knows.
import { load, save, NAME } from './store.js';
import USUAL from './usual.js';

// (what a chapter's first stretch, or only its beginning, costs of what the whole of it does; until this device has measured one)
const PART = { First: 0.42, Start: 0.16, Far: 0.3 }, N = 32, STRAIGHT = Array.from({ length: N + 1 }, (_, i) => i / N), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// one thing that takes its time: secs, how long it is thought to take; curve[i], the share of that time that was over when i of N parts were done
class Lane {
  constructor(secs, curve) { this.secs = secs; this.curve = curve || STRAIGHT; this.k = 0; this.seen = [[0, 0]]; }
  done() { const x = this.k * N, i = Math.min(N - 1, Math.floor(x)), c = this.curve; return this.secs * (c[i] + (c[i + 1] - c[i]) * (x - i)); }
  at(k, t) { k = clamp(k); if (k > this.k) { this.k = k; this.seen.push([k, t]); } }
  took(t) { const S = [...this.seen, [1, t]]; let j = 0; return { secs: +Math.max(0.02, t).toFixed(2), curve: STRAIGHT.map(k => { while (S[j + 1] && S[j + 1][0] < k) j++; const [a, x] = S[j], [b, y] = S[j + 1] || S[j]; return +clamp((b > a ? x + (y - x) * (k - a) / (b - a) : y) / Math.max(t, 1e-6)).toFixed(3); }) }; }
}

export class Progress {
  // kind: 'First', if only the first stretch of a chapter is built before the start, 'Far', if only a later stretch is, 'Behind', if the whole of it is built meanwhile (two/shell.js): these have times of their own
  // (show's third: the seconds as well as they can be guessed, for those who decide by them and do not show them)
  constructor(stages, show, kind = '') {
    this.kind = kind; const mine = load('pace' + kind, null), any = load('paceAny' + kind, null), usual = USUAL[NAME] || {}, there = any && (USUAL[any.of] || {}); this.known = !!(mine || any); this.show = show; this.names = ['files', ...stages]; this.took = {};
    // (as fast as the last one was: stage by stage, and what that one says nothing about as the whole of it)
    const whole = any ? Object.keys(any.pace).reduce(([a, b], n) => there[n] ? [a + any.pace[n].secs, b + there[n].secs] : [a, b], [0, 0]) : [1, 1], all = whole[1] > 0 ? whole[0] / whole[1] : 1;
    const lane = (n) => { if (mine && mine[n]) return new Lane(mine[n].secs, mine[n].curve); const w = usual[n] || { secs: 0.3 }, u = { ...w, secs: w.secs * (any || n === 'files' || n === 'song' ? 1 : PART[kind] || 1) }, r = any && any.pace[n] && there[n] && there[n].secs > 0.2 ? any.pace[n].secs / there[n].secs : all; return new Lane(u.secs * r, u.curve); };
    this.lanes = this.names.map(lane); this.tune = lane('song'); this.i = 0; this.t = 0; this.top = 0; this.hidden = document.hidden; document.addEventListener('visibilitychange', () => { this.hidden = true; });
    this.sum = this.lanes.reduce((a, l) => a + l.secs, 0); this.ts = 0; this.sung = null;
  }
  now() { return performance.now() / 1000; }      // (from the moment the page was asked for)
  at(name, k = 0) {
    const i = this.names.indexOf(name), t = this.now(); if (i < this.i) return; while (this.i < i) { const n = this.names[this.i]; this.took[n] = this.lanes[this.i].took(t - this.t); this.t = t; this.lanes[this.i].k = 1; this.i++; if (n === 'files') this.ts = t; }
    this.lanes[i].at(k, t - this.t); this.say();
  }
  // the song: how much of it is there
  song(k) { if (this.sung) return; const t = this.now() - this.ts; this.tune.at(k, t); if (k >= 1) this.sung = this.tune.took(t); else if (k > 0.02 && t / k > this.tune.secs) { this.tune.secs = t / k; this.tune.curve = STRAIGHT; } this.say(); }      // (a slower net than the last time: it weighs as much as it does today)
  say() {
    const t = this.now(), done = this.lanes.reduce((a, l, i) => a + (i < this.i ? l.secs : i === this.i ? l.done() : 0), 0), rest = this.sum - done, more = this.tune.secs - (this.sung ? this.tune.secs : this.tune.done()), all = Math.max(this.sum, this.lanes[0].secs + this.tune.secs);
    this.top = Math.max(this.top, clamp(1 - Math.max(rest, more) / all, 0, 0.9999));
    // the seconds: what is left of this stage, as much faster or slower as this stage goes; and of those after it, as the whole has gone until now. Both begin with "as the last time" and believe
    // the new only as it comes to weigh something: one stage that is ten times as long today says little about the others
    const l = this.lanes[this.i], own = l.done(), pace = (took, want, all) => (took + all) / (want + all), here = (l.secs - own) * pace(t - this.t, own, l.secs), then = (rest - l.secs + own) * pace(t, done, this.sum), tune = more * pace(t - this.ts, this.tune.done(), this.tune.secs);
    const guess = Math.max(here + then, tune); this.show(this.top, this.known ? guess : -1, guess);
  }
  // keep: false, if the page was opened by a tool and left something out: that says nothing about the next time
  end(keep = true) {
    const t = this.now(); this.took[this.names[this.i]] = this.lanes[this.i].took(t - this.t); this.took.song = this.sung || { secs: 0.02, curve: STRAIGHT };
    if (keep && !this.hidden) { save('pace' + this.kind, this.took); save('paceAny' + this.kind, { of: NAME, pace: this.took }); if (this.kind !== 'Behind') save('share', +(this.took.files.secs / t).toFixed(3)); } this.show(1, 0);      // (a page nobody looked at is slowed down by the browser: that says nothing)
  }
}
