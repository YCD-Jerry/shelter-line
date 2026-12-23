// Music and the music clock (same method as game/demo and game/slice).
// The chosen mp3 lives in IndexedDB 'shelter-demo' (shared with the rhythm demo on the same site).
export class Music {
  constructor(chart, { mute = false, localUrl = null } = {}) {
    this.chart = chart; this.mute = mute; this.localUrl = localUrl;
    this.spb = 60 / chart.audio.bpm;
    this.beat0File = chart.audio.offset_s;
    this.clipStart = chart.audio.clip_start_s ?? this.beat0File - 0.24;
    this.off = null; this.synced = null;          // (see sync)
    this.ctx = null; this.buffer = null; this.src = null; this.gain = null;
    this.rate = 1;                     // playback speed (auto play only: 0.5-2; the beat clock runs at the same speed)
    this.clock = { mode: 'perf', t0: 0, p0: 0, startBeat: 0 };
    this.latency = (Number(localStorage.getItem('shelter-lat')) || 0) / 1000;
    const v = Number(localStorage.getItem('shelter-vol'));
    this.busy = new Promise(r => { this.begun = r; });          // (settled when a file is being fetched or unpacked)
    this.vol = Number.isFinite(v) && localStorage.getItem('shelter-vol') !== null ? Math.min(1, Math.max(0, v)) : 0.9;   // this page's own volume (the slider), kept between visits
  }
  setVolume(v) {
    this.vol = Math.min(1, Math.max(0, v)); try { localStorage.setItem('shelter-vol', String(this.vol)); } catch (e) { /* private mode */ }
    if (this.gain && this.ctx && !this.mute) { const t = this.ctx.currentTime; this.gain.gain.cancelScheduledValues(t); this.gain.gain.setTargetAtTime(this.vol, t, 0.05); }
  }
  ensureCtx() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); return this.ctx; }
  heard(perfNow) {
    const c = this.ctx, plain = c.currentTime - (c.outputLatency || c.baseLatency || 0) - (performance.now() - perfNow) / 1000;
    if (c.getOutputTimestamp) {
      const ts = c.getOutputTimestamp();
      const h = ts.contextTime + (perfNow - ts.performanceTime) / 1000;
      if (ts.contextTime > 0 && ts.performanceTime > 0 && Math.abs(h - plain) < 0.6) return h;      // (some browsers give a stale or a wrong pair)
    }
    return plain;
  }
  // The sound card reports its time in steps, a few milliseconds early or late each time; followed as it is, the line
  // trembles by that much. So the page's own even clock is what the beat runs on, and it is drawn gently toward the sound
  // card's: call sync() once a frame. (off: sound card time minus page time, in seconds.)
  sync(perfNow) {
    if (!this.ctx || this.clock.mode !== 'ctx' || this.ctx.state !== 'running') return;
    const raw = this.heard(perfNow) - perfNow / 1000, dt = Math.min(0.1, Math.max(0, (perfNow - (this.synced ?? perfNow)) / 1000)); this.synced = perfNow;
    if (this.off === null || Math.abs(raw - this.off) > 0.1) { this.off = raw; return; }          // (a real break in the sound: go to it at once)
    // quickly before the first note, slowly after, and never by more than 1 % of the speed: a phone tells its time in
    // coarse steps and changes its mind about the delay, and the line was seen to go faster and slower with that
    const e = raw - this.off, since = (perfNow - this.clock.p0) / 1000;
    if (since < 0) this.off += e * (1 - Math.exp(-dt * 20));
    else { const m = (since < 1.5 ? 0.03 : 0.01) * dt; this.off += Math.max(-m, Math.min(m, e * (1 - Math.exp(-dt * 0.8)))); }
  }
  beatAt(perfNow) {
    const k = this.clock;
    if (k.mode === 'ctx') return k.startBeat + ((this.off === null ? this.heard(perfNow) : perfNow / 1000 + this.off) - k.t0) * this.rate / this.spb;
    return k.startBeat + (perfNow - k.p0) / 1000 * this.rate / this.spb;
  }
  // --- choosing the file
  async idb() { return new Promise((ok, no) => { const r = indexedDB.open('shelter-demo', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
  async save(name, bytes) { try { const d = await this.idb(); d.transaction('f', 'readwrite').objectStore('f').put({ name, bytes }, 'audio'); } catch (e) { /* private mode */ } }
  async loadSaved() { try { const d = await this.idb(); return await new Promise(ok => { const q = d.transaction('f').objectStore('f').get('audio'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } }
  async useBytes(bytes, mine = false) {       // (mine: nobody else needs these bytes, no copy of the whole file)
    this.ensureCtx();
    const unpack = this.ctx.decodeAudioData(mine ? bytes : bytes.slice(0)); this.begun(); this.buffer = await unpack;
    if (this.buffer.duration > 300) { this.beat0File = this.chart.audio.offset_s; this.clipStart = this.chart.audio.clip_start_s ?? this.beat0File - 0.24; }
    else { this.beat0File = 0.32; this.clipStart = Math.max(0, this.beat0File - 0.24); }   // standard version, same bars 1-80
  }
  // Returns a label of what was found, or null (then the page shows the file picker).
  async find() {
    const s = await this.loadSaved();
    if (s && s.bytes) { try { await this.useBytes(s.bytes, true); return s.name + '（上次选的）'; } catch (e) { /* fall through */ } }
    if (this.localUrl) {
      try {
        const get = fetch(this.localUrl); this.begun(); const r = await get;
        if (r.ok && (r.headers.get('content-type') || '').includes('audio')) { await this.useBytes(await r.arrayBuffer(), true); this.own = true; return '短片版（自带）'; }
      } catch (e) { /* not on this machine */ }
    }
    return null;
  }
  // --- the sound of a clear: a file beside the page (not in the repository, like the song); without it nothing sounds
  async cue(url) {
    if (this.mute) return;
    try { const r = await fetch(url); if (r.ok) this.cueBuf = await this.ensureCtx().decodeAudioData(await r.arrayBuffer()); } catch (e) { /* no such file: silent */ }
  }
  ring(delay = 0) {
    if (this.mute || !this.cueBuf || !this.ctx || this.ctx.state !== 'running') return;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = this.cueBuf; g.gain.value = this.vol; src.connect(g).connect(this.ctx.destination); src.start(this.ctx.currentTime + delay);
  }
  // --- playing: call start() inside the tap handler (iOS needs the gesture)
  async start(startBeat) {
    this.ensureCtx();
    // an iPhone's silent switch mutes a page's sound unless the page says that it plays music
    try { if (navigator.audioSession && this.buffer) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }
    const resumed = this.ctx.resume().catch(() => {});
    await Promise.race([resumed, new Promise(r => setTimeout(r, 250))]);
    const lead = 0.15, k = this.clock;
    k.startBeat = startBeat; this.off = null; this.synced = null;
    if (this.ctx.state === 'running') { k.mode = 'ctx'; k.t0 = this.ctx.currentTime + lead + (this.ctx.outputLatency || this.ctx.baseLatency || 0); }
    else k.mode = 'perf';
    k.p0 = performance.now() + lead * 1000;
    this.stop(0);
    if (!this.buffer || k.mode !== 'ctx') return;
    const src = this.ctx.createBufferSource(); src.buffer = this.buffer;
    const g = this.ctx.createGain();
    src.connect(g).connect(this.ctx.destination);
    const clipBeat = (this.clipStart - this.beat0File) / this.spb;
    const when = k.t0 + (clipBeat - startBeat) * this.spb / this.rate, at = Math.max(this.ctx.currentTime, when);
    src.playbackRate.value = this.rate;
    // coming in part way through the song (after a pause, from a revive point) the music fades up instead of jumping in
    const mid = startBeat > 0.5, v = this.mute ? 0 : this.vol;
    g.gain.setValueAtTime(mid ? 0 : v, at); if (mid) g.gain.linearRampToValueAtTime(v, at + 0.45);
    src.start(at, this.clipStart + Math.max(0, this.ctx.currentTime - when) * this.rate);
    this.src = src; this.gain = g;
  }
  stop(fade, tape = false) {               // (tape: it also slows down as it goes, like a tape running out)
    if (!this.src) return;
    const src = this.src, g = this.gain; this.src = null;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
    if (tape) { const r = src.playbackRate; r.setValueAtTime(r.value, t); r.linearRampToValueAtTime(r.value * 0.35, t + fade); }
    try { src.stop(t + Math.max(0.03, fade) + 0.05); } catch (e) { /* already stopped */ }
  }
}
