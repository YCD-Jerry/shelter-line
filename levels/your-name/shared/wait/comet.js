// The picture of the wait (wait.js): a flat night, a few stars, and one comet on its long way over the name of the song. How far it has come is how much of the song is there; when all of it
// is, it goes on out of the picture. Nothing else (Jerry, 12-26: as simple as can be, flat, and still beautiful). It runs in a worker, so that it goes on evenly while the page is
// busy; where a browser has no such thing, on the page itself.
//
//   const C = new Comet(canvas, tell)      tell({ met: true }) when the comet has left the picture
//   C.say({ size, words, begin, k, secs, done, show })      see `say`
//
// The number and the comet never stand still and never rush (Jerry, 12-29): see Pace. No seconds are shown: a promise nobody can keep.
const { min, max, sqrt, sin, PI, floor } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// How far the wait has come, as it is shown. What is reported (to: 0..1) comes in leaps, with stops of some seconds between them; what is shown goes on all the time: a part of what is left
// every second, as large as the seconds still to go by the guess allow, slower the further it is ahead of what was reported, quicker, but not in a leap, when it is behind. It is never
// quite there before the song is.
export class Pace {
  constructor() { this.x = this.k = this.v = 0; this.secs = -1; }
  to(k, secs = -1) { this.k = max(this.k, k); this.secs = secs; }
  step(dt) {
    const last = this.secs > 0 ? clamp(this.secs * 1.3, 7, 40) : 18, behind = this.k - this.x, on = (0.999 - this.x) / last / (1 + 7 * max(0, -behind)), want = on + (behind > 0 ? min(0.10, behind * 0.45) : 0);
    this.v += (want - this.v) * (1 - Math.exp(-dt * 2.5)); this.x = min(0.999, this.x + this.v * dt); return this.x;
  }
}

export class Comet {
  constructor(canvas, tell) { this.c = canvas; this.g = canvas.getContext('2d'); this.tell = tell; this.on = false; this.words = null; this.was = 0; this.size(1280, 720, 1); this.begin(); }
  say(m) {
    if (m.size) this.size(...m.size); if (m.words) this.words = m.words;                                            // [width, height, dots]; { x, y, size, font }
    if (m.begin) this.begin(); if ('k' in m) this.pace.to(m.k, Number.isFinite(m.secs) ? m.secs : -1); if (m.done) this.done = this.done || this.now();
    if ('show' in m && m.show !== this.on) { this.on = m.show; this.was = 0; }
  }
  now() { return performance.now() / 1000; }
  begin() { this.pace = new Pace(); this.x = 0; this.done = 0; this.out = 0; this.over = false; }
  step(t, dt) {
    if (this.done) this.x += (1 - this.x) * (1 - Math.exp(-dt * 9)); else this.x = this.pace.step(dt);      // (the comet is where the number is)
    if (this.done) { this.out += dt / 0.9; if (this.out >= 1 && !this.over) { this.over = true; this.tell({ met: true }); } }
  }
  // ---- the picture. What does not move is painted once for each size
  size(w, h, dots) {
    this.c.width = Math.round(w * dots); this.c.height = Math.round(h * dots); this.w = w; this.h = h; this.dots = dots; const tall = h > w;
    // its way: an arch over the name, from the left edge down to the right one
    this.A = tall ? [-0.10 * w, 0.40 * h] : [-0.04 * w, 0.47 * h]; this.B = tall ? [0.42 * w, 0.17 * h] : [0.44 * w, -0.04 * h]; this.C = tall ? [1.06 * w, 0.40 * h] : [1.03 * w, 0.47 * h]; this.unit = sqrt(w * h) / 1000 * (tall ? 1.25 : 1);
    let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; this.stars = Array.from({ length: tall ? 70 : 110 }, () => { const y = r() ** 1.25; return { x: r() * w, y: y * 0.86 * h, r: (0.6 + 1.5 * r() ** 4) * (0.8 + 0.4 * this.unit), a: (0.40 + 0.60 * r()) * (1 - 0.6 * y), p: r() * 7, live: r() < 0.3 }; });
  }
  at(t) { const { A, B, C } = this, u = 1 - t; return [u * u * A[0] + 2 * u * t * B[0] + t * t * C[0], u * u * A[1] + 2 * u * t * B[1] + t * t * C[1]]; }
  across(t) { const { A, B, C } = this, x = (1 - t) * (B[0] - A[0]) + t * (C[0] - B[0]), y = (1 - t) * (B[1] - A[1]) + t * (C[1] - B[1]), l = sqrt(x * x + y * y); return [y / l, -x / l]; }
  // a flat ribbon behind the head: from `head` back over `long` of its way, at its far end `up` over that way and `down` under it, and clear there
  ribbon(head, long, up, down, colour, alpha, start = 0) {
    const g = this.g, n = 36, P = [], Q = [], a = this.at(head - start), b = this.at(head - long); for (let i = 0; i <= n; i++) { const f = i / n, t = head - start - (long - start) * f, [x, y] = this.at(t), [nx, ny] = this.across(t), w = f ** 0.8; P.push([x + nx * up * w, y + ny * up * w]); Q.unshift([x - nx * down * w, y - ny * down * w]); }
    const l = g.createLinearGradient(...a, ...b); for (const [s, k] of [[0, 1], [0.35, 0.62], [0.7, 0.2], [1, 0]]) l.addColorStop(s, `rgba(${colour},${(alpha * k).toFixed(3)})`); g.fillStyle = l; g.beginPath(); [...P, ...Q].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
  }
  sky() {
    const { w, h, g } = this, l = g.createLinearGradient(0, 0, 0, h); for (const [s, c] of [[0, '#0b1236'], [0.45, '#1b2a66'], [0.78, '#3f4a92'], [1, '#7a6aa8']]) l.addColorStop(s, c); g.fillStyle = l; g.fillRect(0, 0, w, h);
  }
  draw(t) {
    const g = this.g, U = this.unit; g.setTransform(this.dots, 0, 0, this.dots, 0, 0); this.sky();
    for (const s of this.stars) { g.globalAlpha = s.a * (s.live ? 0.65 + 0.35 * sin(t * 1.1 + s.p) : 1); g.fillStyle = '#e8eeff'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 2 * PI); g.fill(); } g.globalAlpha = 1;
    const q = 0.05 + 0.87 * this.x + 0.5 * this.out * this.out, long = 0.16 + 0.62 * ease(q * 1.4), [x, y] = this.at(q);
    // its tail: one wide veil, in it three strands that part from each other, a rose one under them, and the bright thread
    this.ribbon(q, long, 170 * U, 8 * U, '48,104,226', 0.40); this.ribbon(q, long * 0.96, 118 * U, -52 * U, '88,176,255', 0.34); this.ribbon(q, long * 0.90, 64 * U, -22 * U, '110,205,255', 0.46); this.ribbon(q, long, -14 * U, 54 * U, '232,120,196', 0.44, 0.02); this.ribbon(q, long * 0.86, 24 * U, 9 * U, '232,249,255', 1);
    for (const [r, a] of [[90, 0.34], [26, 0.75]]) { const R = r * U, f = g.createRadialGradient(x, y, 0, x, y, R); for (let i = 0; i <= 6; i++) f.addColorStop(i / 6, `rgba(150,215,255,${(a * (1 - i / 6) ** 2.4).toFixed(3)})`); g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, 2 * PI); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6 * U, 0, 2 * PI); g.fill();
    const S = this.words; if (!S || !(S.size > 1)) return; const n = floor(this.x * 1000 + 1e-6), pct = this.done && this.x > 0.995 ? '100%' : `${floor(n / 10)}.${n % 10}%`;
    // (every figure in a place of its own, as wide as the widest: else the whole number would tremble)
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `300 ${S.size}px ${S.font}`; const wide = [...pct].map(c => (/\d/.test(c) ? g.measureText('0').width : g.measureText(c).width) + S.size * 0.12); let at = S.x - wide.reduce((a, q) => a + q, 0) / 2; [...pct].forEach((c, i) => { g.fillText(c, at + wide[i] / 2, S.y); at += wide[i]; });
  }
  frame() { const t = this.now(), dt = this.was ? min(0.1, t - this.was) : 0; this.was = t; this.step(t, dt); if (this.on) this.draw(t); }
}

// in a worker: the page hands over the canvas, and then only says what happens
if (typeof document === 'undefined') {
  let C = null; const turn = () => { C.frame(); (self.requestAnimationFrame || ((f) => setTimeout(f, 16)))(turn); };
  self.onmessage = ({ data: m }) => {
    if (m.canvas) { C = new Comet(m.canvas, (v) => self.postMessage(v)); if (m.font && self.fonts) { const f = new FontFace('Jost', `url(${m.font})`, { weight: '100 900' }); self.fonts.add(f); f.load().catch(() => {}); } turn(); }
    if (C) C.say(m);
  };
  self.postMessage({ here: true });
}
