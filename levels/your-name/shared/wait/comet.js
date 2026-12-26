// The picture of the wait (wait.js): a flat night, a few stars, and one comet on its long way over the name of the song. How far it has come is how much of the song is there; when all of it
// is, it goes on out of the picture. Nothing else (Jerry, 12-26: as simple as can be, flat, and still beautiful). It runs in a worker, so that it goes on evenly while the page is
// busy; where a browser has no such thing, on the page itself.
//
//   const C = new Comet(canvas, tell)      tell({ marks }) once a song is there: the seconds each tenth of it took; tell({ met: true }) when the comet has left the picture
//   C.say({ size, words, begin, k, secs, done, show })      see `say`
//
// THE SECONDS. `begin` brings what the same song took the last time: `past`, the seconds at which each tenth of it was there. How this time compares with it says how long the rest will
// take. The number only ever goes down: faster or slower toward the truth, and it waits at the end. The comet goes by the share that is there, and so do the hundredths: never back, never still.
const { min, max, sqrt, sin, PI, floor, ceil } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// how a wait usually goes when nothing is known of this device: the share of the time that is over at each tenth
const USUAL = [0, 0.07, 0.14, 0.22, 0.31, 0.42, 0.54, 0.66, 0.78, 0.90, 1];

export class Comet {
  constructor(canvas, tell) { this.c = canvas; this.g = canvas.getContext('2d'); this.tell = tell; this.on = false; this.words = null; this.was = 0; this.size(1280, 720, 1); this.begin({}); }
  say(m) {
    if (m.size) this.size(...m.size); if (m.words) this.words = m.words;                                            // [width, height, dots]; { left (with {n}), x, y, size, font }
    if (m.begin) this.begin(m.begin); if ('k' in m) this.got(m.k, m.secs); if (m.done) this.done = this.done || this.now();
    if ('show' in m && m.show !== this.on) { this.on = m.show; this.was = 0; }
  }
  now() { return performance.now() / 1000; }
  begin({ past = null }) {
    this.told = null; this.wrong = false;      // (wrong: it takes much longer than was thought. Then no seconds at all, the comet says it)
    this.known = !!past; this.ref = past || USUAL.map(v => v * 24); this.t0 = this.now(); this.k = 0; this.tk = 0; this.marks = [0]; this.left = this.ref[10]; this.x = 0; this.done = 0; this.out = 0; this.over = false;
  }
  got(k, secs) { this.told = Number.isFinite(secs) && secs >= 0 ? { secs, t: this.now() - this.t0 } : null; if (k <= this.k) return; const t = this.now() - this.t0; this.k = k; this.tk = t; while (this.marks.length <= 10 && k >= this.marks.length / 10 - 1e-6) this.marks.push(t); if (k >= 1) this.tell({ marks: this.marks.map(v => +v.toFixed(2)) }); }
  // the seconds still to go, as well as it can be told
  rest(t) { if (this.told) return max(0.6, this.told.secs - (t - this.told.t)); const R = this.ref, i = min(9, floor(this.k * 10)), c = R[i] + (R[i + 1] - R[i]) * (this.k * 10 - i), T = R[10], sure = clamp(c / T / 0.25), pace = c > 0.3 ? 1 + (this.tk / c - 1) * sure : 1; return max(0.6, (T - c) * clamp(pace, 0.15, 8) - (t - this.tk) * 0.8); }
  step(t, dt) {
    if (this.done) this.left = max(0, this.left - dt * max(1.6, this.left / 0.35)); else { const R = this.rest(t - this.t0); if (this.k > 0.1 && R > this.left * 1.5 + 3) this.wrong = true; this.left = max(0.05, this.left - dt * clamp(this.left / R, 0.2, 5)); }
    // how much is there: after the true share, softly. Where that one stands still for a while (the page is busy) it goes on by itself, slower and slower, never far ahead of it
    const k = this.done ? 1.02 : min(0.99, this.k), gap = k - this.x; this.x = min(this.done ? 1 : 0.99, this.x + dt * (gap > 0 ? max(0.012, gap * (this.done ? 5 : 1.3)) : 0.012 * max(0.15, 1 + gap / 0.07)));
    if (this.done && this.x >= 1) { this.out += dt / 0.9; if (this.out >= 1 && !this.over) { this.over = true; this.tell({ met: true }); } }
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
    const S = this.words; if (!S) return; const n = ceil(this.left), say = !this.done && this.known && !this.wrong && this.left >= 1.2 && Number.isFinite(n) ? S.left.replace('{n}', n) : '', pct = `${floor(this.x * 100 + 1e-6)}%`;
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `300 ${S.size}px ${S.font}`; if ('letterSpacing' in g) g.letterSpacing = S.size * 0.12 + 'px'; g.fillText(say ? `${pct}　${say}` : pct, S.x + S.size * 0.06, S.y);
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
