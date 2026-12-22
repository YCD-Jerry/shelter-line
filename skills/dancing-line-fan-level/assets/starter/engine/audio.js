// The music and the beat clock. One rule holds the game together: the picture is drawn from the time the player HEARS,
// never by adding up frames. beatAt(now) is the only clock there is.
import { CHART } from './chart.js';
import { SPB } from './path.js';
import { load, save } from './store.js';

const OFFSET = CHART.audio.offset_s || 0;          // where beat 0 is in the file, in seconds

export class Music {
  constructor({ mute = false } = {}) {
    this.mute = mute; this.ctx = null; this.buffer = null; this.src = null; this.gain = null; this.off = null; this.synced = null;
    this.clock = { mode: 'perf', t0: 0, p0: 0, beat: 0 }; this.latency = load('lat', 0) / 1000; this.vol = load('vol', 0.9);
  }
  // chart.json audio.file: a song of yours beside index.html (keep it out of a public repository unless it is yours to
  // give away). Without one, the tune is made on the spot: level/music.js
  async prepare() {
    if (this.mute) return;
    try { const f = CHART.audio.file, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100);
      this.buffer = f ? await C.decodeAudioData(await (await fetch(f)).arrayBuffer()) : await (await import('../level/music.js')).render(OFFSET); } catch (e) { console.warn('no music, the clock runs without it', e); }
  }
  setVolume(v) { this.vol = v; save('vol', v); if (this.gain) this.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  setLatency(ms) { this.latency = ms / 1000; save('lat', ms); }
  open() { if (!this.ctx && !this.mute) this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); return this.ctx; }
  // what the ear hears at this moment, in the sound card's time
  heard(now) {
    const c = this.ctx, plain = c.currentTime - (c.outputLatency || c.baseLatency || 0) - (performance.now() - now) / 1000;
    if (c.getOutputTimestamp) { const s = c.getOutputTimestamp(), h = s.contextTime + (now - s.performanceTime) / 1000; if (s.contextTime > 0 && s.performanceTime > 0 && Math.abs(h - plain) < 0.6) return h; }    // (some browsers give a stale pair)
    return plain;
  }
  // The sound card reports its time in steps, a few milliseconds early or late; followed as it is, the line trembles. So
  // the page's own even clock runs the beat and is drawn gently toward the card's. Once a frame
  sync(now) {
    if (!this.ctx || this.clock.mode !== 'ctx' || this.ctx.state !== 'running') return;
    const raw = this.heard(now) - now / 1000, dt = Math.min(0.1, Math.max(0, (now - (this.synced ?? now)) / 1000)); this.synced = now;
    if (this.off === null || Math.abs(raw - this.off) > 0.1) { this.off = raw; return; }           // (a real break in the sound: go to it at once)
    this.off += (raw - this.off) * (1 - Math.exp(-dt * (now < this.clock.p0 ? 20 : 2.5)));
  }
  beatAt(now) {
    const k = this.clock; if (k.mode === 'ctx') return k.beat + ((this.off === null ? this.heard(now) : now / 1000 + this.off) - k.t0) / SPB;
    return k.beat + (now - k.p0) / 1000 / SPB;
  }
  // call it inside the tap's own handler: a phone only lets sound begin there
  async start(beat) {
    const k = this.clock, lead = 0.15; this.stop(0);
    if (this.open()) await Promise.race([this.ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 250))]);
    k.beat = beat; k.p0 = performance.now() + lead * 1000; k.mode = 'perf'; this.off = this.synced = null;
    if (!this.ctx || !this.buffer || this.ctx.state !== 'running') return;
    k.mode = 'ctx'; k.t0 = this.ctx.currentTime + lead + (this.ctx.outputLatency || this.ctx.baseLatency || 0);
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = this.buffer; src.connect(g).connect(this.ctx.destination);
    const file = OFFSET + beat * SPB, when = k.t0 + Math.max(0, -file), at = Math.max(this.ctx.currentTime, when), mid = file > 0.5;
    g.gain.setValueAtTime(mid ? 0 : this.vol, at); if (mid) g.gain.linearRampToValueAtTime(this.vol, at + 0.45);      // (coming in part way through, it fades up)
    src.start(at, Math.max(0, file) + at - when); this.src = src; this.gain = g;
  }
  // tape: it slows down as it fades, like a tape running out (a fall)
  stop(fade = 0.02, tape = false) {
    if (!this.src) return; const { src, gain: g } = this, t = this.ctx.currentTime; this.src = null; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
    if (tape) { src.playbackRate.setValueAtTime(1, t); src.playbackRate.linearRampToValueAtTime(0.35, t + fade); } src.stop(t + Math.max(0.03, fade) + 0.05);
  }
  // one short click (measuring the sound's delay)
  click(at) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1200; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(this.vol * 0.6, at + 0.002); g.gain.exponentialRampToValueAtTime(0.001, at + 0.07); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 0.1); }
}
