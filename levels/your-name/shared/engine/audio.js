// The music and the beat clock. One rule holds the game together: the picture is drawn from the time the player HEARS,
// never by adding up frames. beatAt(now) is the only clock there is.
import { Ambient } from './ambient.js';
import { CHART } from './chart.js';
import { SPB, secAt, beatAtSec } from './path.js';
import { load, save, loadFile } from './store.js';

const OFFSET = CHART.audio.offset_s || 0;          // where beat 0 is in the file, in seconds
// files of one song begin with more or less silence: the first sound is looked for, and the whole is moved to fit
function firstSound(buf) { const d = buf.getChannelData(0), n = Math.round(buf.sampleRate / 100); for (let i = 0; i + n < d.length && i < buf.sampleRate * 8; i += n) for (let j = i; j < i + n; j++) if (Math.abs(d[j]) > 0.02) return i / buf.sampleRate; return 0; }

// Inside the film (your-name/index.html) one sound card is open from the first song to the last: the page around holds it, so that no
// part has to be tapped before it may sound. Its clock counts from when that page was opened, ours from later: AHEAD
let OUTER = null, AHEAD = 0; try { if (parent !== window && parent.film && parent.film.sound) { OUTER = parent.film; AHEAD = performance.timeOrigin - parent.performance.timeOrigin; } } catch { /* somebody else's page */ }

// a file, and while it comes how much of it is there: heard(0..0.9); the last tenth is for reading it as sound
// part: given what is there so far, as soon as that is some twenty seconds of music, and again whenever it is twice as much
const SOME = 6e5, join = (L, n) => { const out = new Uint8Array(n); n = 0; for (const p of L) { out.set(p, n); n += p.length; } return out.buffer; };
async function bytes(url, heard, part) {
  if (window.__bring && !window.__bring.light) await window.__bring.early;
  // (no byte for ten seconds: the rest is asked for anew, from where it stopped, five times at the most)
  const stall = (p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(no, 10000, new Error('no byte')); })]).finally(() => clearTimeout(t)); }, t0 = performance.now(); if (window.__bring && window.__bring.slow) await Promise.race([window.__bring.tiny(''), new Promise(r => setTimeout(r, 6000))]);      // (on a slow line the pictures come first)
  let again = 5, paused = false;
  let r = await stall(fetch(url)).catch(() => fetch(url)); const all = +r.headers.get('content-length') || 5e6; if (!r.body || !r.body.getReader) return r.arrayBuffer(); let from = r.body.getReader(), L = [], n = 0, next = SOME, last = performance.now();
  for (;;) { let q; try { q = await stall(from.read()); } catch (e) { for (;;) { if (!again--) throw e; from.cancel().catch(() => {}); try { r = await stall(fetch(url, { headers: { Range: `bytes=${n}-` } })); if (r.ok) break; } catch { /* once more */ } } if (r.status !== 206) { L = []; n = 0; } from = r.body.getReader(); continue; }
    const { done, value } = q; if (done) break; L.push(value); n += value.length;
    // (a slow line: so much to begin with, and the rest when the opening picture stands, bring.js)
    const B = window.__bring; if (B && B.slow && !paused && n > SOME * 0.4 && n < all * 0.8) { paused = true; next = n * 3; await part(join(L, n)); from.cancel().catch(() => {}); await B.stands; try { r = await stall(fetch(url, { headers: { Range: `bytes=${n}-` } })); } catch { r = await fetch(url, { headers: { Range: `bytes=${n}-` } }); } if (r.status !== 206) { L = []; n = 0; } from = r.body.getReader(); last = performance.now(); continue; } if (next === SOME && n > SOME * 0.4 && performance.now() - t0 > 4000) next = SOME * 0.4 + 1; heard(Math.min(0.9, 0.9 * n / all)); if (n >= next && n < all * 0.8 && (next <= SOME || performance.now() - last > 8000)) { next = n * 2; last = performance.now(); part(join(L, n)); } }      // (SOME; on a slow net ten seconds of music will do to begin with. More of it, before all is there, only on a slow net: every piece is read as sound anew)
  const out = join(L, n); heard(0.9); if (next === SOME && n > 2 * SOME) await part(out.slice(0, SOME)); return out;
}
export class Music {
  constructor({ mute = false } = {}) {
    this.mute = mute; this.ctx = null; this.buffer = null; this.got = 0; this.src = null; this.gain = null; this.off = null; this.synced = null; this.err = 0; this.slipped = false; this.silent = false;
    this.clock = { mode: 'perf', t0: 0, p0: 0, beat: 0 }; this.shift = 0; this.own = false; this.latency = load('lat', 0) / 1000; this.vol = load('vol', 0.9); this.rate = 1; this.soon = new Promise(r => { this.some = r; });      // (soon: so much of the song is there that it can begin; what comes later is joined on, more(). rate: how fast the song and its clock run; only when the level plays itself, see setRate)
  }
  // chart.json audio.file: a song of yours beside index.html (keep it out of a public repository unless it is yours to
  // give away). Without one, the tune is made on the spot: level/music.js
  async prepare(heard = () => {}) { try { await this.bring(heard); } finally { this.some(); } }
  async bring(heard) {
    if (this.mute) return heard(1);
    const mine = CHART.audio.ask && !CHART.audio.file ? await loadFile() : null; if (mine && await this.use(mine.slice(0))) return heard(1);       // (the song this player chose last time)
    try { const f = CHART.audio.file, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100);
      if (f) { const read = async (b) => { const n = b.byteLength; this.more(await C.decodeAudioData(b), n); }; await read(await bytes(f, heard, async (b) => { try { await read(b); this.some(); } catch { /* then all of it is waited for */ } })); } else { const m = await import('level/music.js'); if (m.ambient) this.place = new Ambient(m.ambient); this.buffer = await m.render(OFFSET); } } catch (e) { console.warn('no music, the clock runs without it', e); }
    heard(1);
  }
  // More of the song is there than was. Is it being played, the longer piece takes over at the very same place, a moment from now, with no gap: both are the same sounds
  // (n: out of how many bytes it was read. Its length in seconds says nothing: a browser may take that from the head of the file, and what is not there yet is silence)
  // Is the page kept busy just then, the new piece may be started after its time: it would begin at the place it was given all the same, and the song lag behind the picture from there on. So it is looked at,
  // and done once more; only when the new one is known to be in time does the old one go
  more(buf, n) { if (n <= this.got) return; this.got = n; this.buffer = buf; if (this.silent) { const n = performance.now() + 150; this.start(this.beatAt(n)); } else this.joined(0.12); }      // (silent: the song began without its sound, that had not come)
  joined(ahead) {
    const buf = this.buffer; if (!this.src || this.src.buffer === buf || this.clock.mode !== 'ctx') return;
    const c = this.ctx, k = this.clock, { src, gain } = this, p = performance.now(), T = c.currentTime + ahead, file = secAt(k.beat) + this.shift + (T - k.t0) * this.rate, s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; s.playbackRate.value = this.rate; s.connect(g).connect(c.destination); g.gain.value = 0;
    const J = 0.012, before = file < 0.02, at = before ? k.t0 - (secAt(k.beat) + this.shift) / this.rate : T; s.start(at, before ? 0 : file);
    if (c.currentTime > at - 0.02 || performance.now() - p > (at - T + ahead - 0.02) * 1000) { s.stop(); s.disconnect(); setTimeout(() => this.joined(Math.min(1, ahead * 2)), 200); return; } this.src = s; this.gain = g;
    if (before) { src.stop(); g.gain.value = this.vol; return; }
    gain.gain.cancelScheduledValues(T); gain.gain.setValueAtTime(this.vol, T); gain.gain.linearRampToValueAtTime(0, T + J); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(this.vol, T + J); src.stop(T + J + 0.01);
  }
  // the player's own file, as bytes. Answers false if it is no music this browser can read, or by its length another recording
  async use(bytes) {
    const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100); let b; try { b = await C.decodeAudioData(bytes); } catch { return false; }
    if (CHART.audio.length_s && Math.abs(b.duration - CHART.audio.length_s) > 6) return false;
    this.buffer = b; this.got = Infinity; this.own = true; this.shift = firstSound(b) - (CHART.audio.first_sound_s || 0); return true;
  }
  setVolume(v) { this.vol = v; save('vol', v); if (this.gain) this.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  // (changed in another chapter while this one was waiting)
  reread() { this.latency = load('lat', 0) / 1000; this.setVolume(load('vol', 0.9)); }
  setLatency(ms) { this.latency = ms / 1000; save('lat', ms); }
  open() { if (!this.ctx && !this.mute) this.ctx = OUTER ? OUTER.sound() : new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); return this.ctx; }
  // may sound begin without a new tap here? (a browser lets it once the player has tapped somewhere on the page)
  async can() { if (this.mute || !this.buffer) return true; await Promise.race([this.open().resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]); return this.ctx.state === 'running'; }
  // what the ear hears at this moment, in the sound card's time
  heard(now) {
    const c = this.ctx, plain = c.currentTime - (c.outputLatency || c.baseLatency || 0) - (performance.now() - now) / 1000;
    if (c.getOutputTimestamp) { const s = c.getOutputTimestamp(), h = s.contextTime + (now + AHEAD - s.performanceTime) / 1000; if (s.contextTime > 0 && s.performanceTime > 0 && Math.abs(h - plain) < 0.6) return h; }    // (some browsers give a stale pair)
    return plain;
  }
  // The sound card reports its time in steps, a few milliseconds early or late; followed as it is, the line trembles. So
  // the page's own even clock runs the beat and is drawn toward the card's, changing the speed by 1 % at the most (3 % in
  // the first second and a half): a phone reports in coarse steps, and a line that follows them is seen to stutter. Once a frame.
  // But when the sound has really slipped (a busy device drops a bit of it), and is found more than 30 ms away for a third of a second (err), the picture goes after it at 8 %: within a second they are together again
  sync(now) {
    if (!this.ctx || this.clock.mode !== 'ctx' || this.ctx.state !== 'running') return;
    const raw = this.heard(now) - now / 1000, dt = Math.min(0.1, Math.max(0, (now - (this.synced ?? now)) / 1000)); this.synced = now;
    if (this.off === null || Math.abs(raw - this.off) > 0.1) { this.off = raw; this.err = 0; return; }           // (a real break in the sound: go to it at once)
    const e = raw - this.off, since = (now - this.clock.p0) / 1000; this.err += (e - this.err) * (1 - Math.exp(-dt * 5)); if (Math.abs(this.err) > 0.03) this.slipped = true; else if (Math.abs(this.err) < 0.008) this.slipped = false;
    const most = (this.slipped ? 0.08 : since < 1.5 ? 0.03 : 0.01) * dt; this.off += since < 0 ? e * (1 - Math.exp(-dt * 20)) : Math.max(-most, Math.min(most, this.slipped ? this.err : e * (1 - Math.exp(-dt * 0.8))));
  }
  beatAt(now) {
    const k = this.clock, h = k.mode === 'ctx' ? (this.off === null ? this.heard(now) : now / 1000 + this.off) - k.t0 : (now - k.p0) / 1000, w = k.was;
    return h < 0 && w ? beatAtSec(w.sec + (h + w.len) * w.rate) : beatAtSec(secAt(k.beat) + h * this.rate);      // (was: the speed before the last change, which is still being heard for a moment)
  }
  // Another speed, also in the middle of the song, without a gap or a jump: the song is played slower or faster (and so
  // lower or higher, like a tape), and the clock counts on at the new speed from the very moment the change is heard
  setRate(r) {
    if (r === this.rate) return; const k = this.clock, old = this.rate;
    if (this.src || k.mode === 'perf') {
      const ctx = k.mode === 'ctx', T = ctx ? this.ctx.currentTime + 0.03 : performance.now() / 1000, t0 = ctx ? k.t0 : k.p0 / 1000, len = T - t0, sec = secAt(k.beat);
      if (ctx) this.src.playbackRate.setValueAtTime(r, T);
      if (len > 0) { k.was = { sec, len, rate: old }; k.beat = beatAtSec(sec + len * old); if (ctx) k.t0 = T; else k.p0 = T * 1000; }
    }
    this.rate = r;
  }
  // call it inside the tap's own handler: a phone only lets sound begin there
  async start(beat) {
    const k = this.clock, lead = 0.15; this.stop(0); this.silent = !this.mute && !this.buffer;
    if (this.open()) await Promise.race([this.ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 250))]);
    if (OUTER && this.ctx && this.ctx.state !== 'running') { OUTER = null; AHEAD = 0; this.ctx = null; await Promise.race([this.open().resume().catch(() => {}), new Promise(r => setTimeout(r, 250))]); }      // (a browser that takes a tap in here for no tap out there)
    k.beat = beat; k.p0 = performance.now() + lead * 1000; k.mode = 'perf'; k.was = null; this.off = this.synced = null; this.err = 0; this.slipped = false;
    if (!this.ctx || !this.buffer || this.ctx.state !== 'running') return;
    k.mode = 'ctx'; k.t0 = this.ctx.currentTime + lead + (this.ctx.outputLatency || this.ctx.baseLatency || 0);
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = this.buffer; src.connect(g).connect(this.ctx.destination);
    const file = secAt(beat) + this.shift, when = k.t0 + Math.max(0, -file) / this.rate, at = Math.max(this.ctx.currentTime, when), mid = file > 0.5;
    g.gain.setValueAtTime(mid ? 0 : this.vol, at); if (mid) g.gain.linearRampToValueAtTime(this.vol, at + 0.45);      // (coming in part way through, it fades up)
    src.playbackRate.value = this.rate; src.start(at, Math.max(0, file) + (at - when) * this.rate); this.src = src; this.gain = g; { const late = this.ctx.currentTime - at; if (late > 0) k.t0 += late; }      // (started after its time, the page was busy: so much later the song is)
  }
  // tape: it slows down as it fades, like a tape running out (a fall)
  stop(fade = 0.02, tape = false) {
    this.silent = false; if (!this.src) return; const { src, gain: g } = this, t = this.ctx.currentTime; this.src = null; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
    if (tape) { src.playbackRate.setValueAtTime(this.rate, t); src.playbackRate.linearRampToValueAtTime(this.rate * 0.35, t + fade); } src.stop(t + Math.max(0.03, fade) + 0.05);
  }
  // A piece of music inside a quiet passage (chart.json "score"): it comes in softly, runs by itself however long the player is waited for, and is cut off
  // with no fade at all. want: how many seconds into it we should be, or null: silence. Called once a frame
  async bed(file) { try { const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100); this.bedBuf = await C.decodeAudioData(await (await fetch(file)).arrayBuffer()); } catch (e) { console.warn('no score', e); } }
  score(want) {
    if (this.mute || !this.bedBuf || !this.ctx) return; const c = this.ctx;
    if (want === null) { if (!this.bedSrc) return; const { bedSrc: s, bedGain: g } = this, t = c.currentTime; this.bedSrc = null; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.004); s.stop(t + 0.01); return; }
    if (this.bedSrc || want >= this.bedBuf.duration) return; const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = this.bedBuf; s.connect(g).connect(c.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(this.vol, t + (want < 1 ? 2.5 : 0.5)); s.start(t, want); this.bedSrc = s; this.bedGain = g;
  }
  // the sounds of the place (level/music.js `ambient`): the picture is at beat b; null: silence
  ambient(b) { if (this.place && !this.mute) this.place.at(this.ctx, this.vol, b); }
  // one short click (measuring the sound's delay)
  click(at) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1200; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(this.vol * 0.6, at + 0.002); g.gain.exponentialRampToValueAtTime(0.001, at + 0.07); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 0.1); }
}
