// What moves on the lake while a song is being built (wait.js): two lines come from the two shores and meet in the middle when it is ready. Drawn on a clear
// canvas over the picture, flat on its water (the camera of src/level/plan.js, written out here once more). It runs in a worker, so that it goes on evenly while
// the page is busy; where a browser has no such thing, on the page itself. No Three.js.
//
//   const L = new Lake(canvas, tell)      tell({ x: 0..1 }) four times a second: how much of the wait is over; tell({ met: true }) once they have met
//   L.say({ size, words, begin, k, tap, done, show })      see `say`
//
// THE SECONDS. `begin` brings what the same song took the last time: `past`, the seconds at which each tenth of it was there. How this time compares with it says
// how long the rest will take. The number on the screen only ever goes down: it goes faster or slower toward the truth, and waits at the end. The lines go by the
// share that is there, and so does the bar under the words: the two never contradict each other.
const VIEW = { wide: { eye: [30, 128, -555], look: [-4, -56, 0], fov: 54, w: 16, h: 9 }, tall: { eye: [30, 140, -520], look: [0, -60, 0], fov: 80, w: 1, h: 2 } };
const WATER = -24, W = 4.2, HIGH = 5, { min, max, abs, sqrt, sin, cos, exp, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const RED = ['#ff5a48', '#c42a22', '255,90,72'], BLUE = ['#58b0ff', '#1f62c4', '88,176,255'];
// how a wait usually goes when nothing is known of this device: the share of the time that is over at each tenth
const USUAL = [0, 0.07, 0.14, 0.22, 0.31, 0.42, 0.54, 0.66, 0.78, 0.90, 1], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = sqrt(dot(a, a)); return a.map(v => v / l); };

export class Lake {
  constructor(canvas, tell) { this.c = canvas; this.g = canvas.getContext('2d'); this.tell = tell; this.on = false; this.words = null; this.was = 0; this.sent = 0; this.size(1280, 720, 1); this.begin({}); }
  say(m) {
    if (m.size) this.size(...m.size); if (m.words) this.words = m.words;                                            // [width, height, dots]; { soon, left (with {n}), x, y, size, font }
    if (m.begin) this.begin(m.begin); if ('k' in m) this.got(m.k, m.secs); if (m.tap) this.tap(); if (m.done) this.done = this.done || this.now();
    if ('show' in m && m.show !== this.on) { this.on = m.show; if (m.show) this.was = 0; else this.g.clearRect(0, 0, this.c.width, this.c.height); }
  }
  now() { return performance.now() / 1000; }
  size(w, h, dots) {
    this.c.width = Math.round(w * dots); this.c.height = Math.round(h * dots); this.w = w; this.h = h; const v = this.v = w > h ? VIEW.wide : VIEW.tall, tall = w <= h; this.dots = dots; this.U = tall ? 142 : 285;
    this.f = unit(sub(v.look, v.eye)); this.r = unit(cross(this.f, [0, 1, 0])); this.u = cross(this.r, this.f); const s = max(w / v.w, h / v.h); this.H = v.h * s; this.zoom = this.H / 2 / Math.tan(v.fov * PI / 360);      // (as the picture under it: object-fit cover)
  }
  // a point of the studio (metres from the lake's middle: s, height, r) on the screen
  at(s, y, r) { const d = sub([s, y, r], this.v.eye), z = max(1, dot(d, this.f)); return [this.w / 2 + dot(d, this.r) / z * this.zoom, this.h / 2 - dot(d, this.u) / z * this.zoom]; }
  begin({ past = null }) {
    this.told = null; this.wrong = false;      // (wrong: it takes much longer than was thought. Then no number at all, the bar says it)
    const U = USUAL; this.known = !!past; this.ref = past || U.map(v => v * 24); this.t0 = this.now(); this.k = 0; this.tk = 0; this.marks = [0]; this.left = this.ref[10]; this.x = 0; this.done = 0; this.metAt = 0; this.dir = 1; this.d = 0; this.vNow = -186; this.turns = [[0, -186]]; this.next = 26; this.hand = -9; this.rings = []; this.lamps = []; this.seed = 5;
  }
  rnd() { return (this.seed = this.seed * 16807 % 2147483647) / 2147483647; }
  got(k, secs) { this.told = Number.isFinite(secs) && secs >= 0 ? { secs, t: this.now() - this.t0 } : null; if (k <= this.k) return; const t = this.now() - this.t0; this.k = k; this.tk = t; while (this.marks.length <= 10 && k >= this.marks.length / 10 - 1e-6) this.marks.push(t); if (k >= 1) this.tell({ marks: this.marks.map(v => +v.toFixed(2)) }); }
  // the seconds still to go, as well as it can be told
  rest(t) { if (this.told) return max(0.6, this.told.secs - (t - this.told.t)); const R = this.ref, i = min(9, Math.floor(this.k * 10)), c = R[i] + (R[i + 1] - R[i]) * (this.k * 10 - i), T = R[10], sure = clamp(c / T / 0.25), pace = c > 0.3 ? 1 + (this.tk / c - 1) * sure : 1; return max(0.6, (T - c) * clamp(pace, 0.15, 8) - (t - this.tk) * 0.8); }
  // how far to this side and that the lines may go, `s` metres from the middle
  room(s) { return [-sqrt(max(0, 352 * 352 - s * s)) + (abs(s) > 200 ? 16 : 58), s > 110 ? -164 : -112]; }
  turn() { if (this.d - this.turns[this.turns.length - 1][0] < 4) return false; this.turns.push([this.d, this.vNow]); this.dir *= -1; return true; }
  tap() {
    if (!this.on || this.done) return; this.turn(); this.hand = this.now(); this.next = this.d + 60;
    for (const [side, c] of [[1, RED[2]], [-1, BLUE[2]]]) { const s = side * (this.U - this.d); this.rings.push({ s, r: this.vNow, t: this.hand, c, big: 30 }); }
    // a paper lantern is set on the water beside one of them, now here, now there
    const side = this.lamps.length % 2 ? -1 : 1; if (this.lamps.length < 80) this.lamps.push({ s: side * (this.U - this.d) + (this.rnd() - 0.5) * 16, r: this.vNow - this.dir * (13 + 12 * this.rnd()), t: this.hand, p: this.rnd() * 6, turn: this.rnd() * 1.5 });
  }
  step(t, dt) {
    if (this.done) { this.left = max(0, this.left - dt * max(1.6, this.left / 0.35)); } else { const R = this.rest(t - this.t0); if (this.k > 0.1 && R > this.left * 1.5 + 3) this.wrong = true; this.left = max(0.05, this.left - dt * clamp(this.left / R, 0.2, 5)); }
    // how much is there: after the true share, softly. Where that one stands still for a while (the page is busy) it goes on by itself, slower and slower, never far ahead of it
    const k = this.done ? 1.02 : min(0.99, this.k), gap = k - this.x; this.x = min(this.done ? 1 : 0.99, this.x + dt * (gap > 0 ? max(0.012, gap * (this.done ? 5 : 1.3)) : 0.012 * max(0.15, 1 + gap / 0.07)));
    const goal = this.x * this.U; let go = goal - this.d; const n = Math.ceil(go / 2);
    for (let i = 0; i < n; i++) { const q = go / n; this.d += q; this.vNow += this.dir * q * 1.5; const [lo, hi] = this.room(this.U - this.d), out = this.dir > 0 ? this.vNow > min(hi, this.room(this.d - this.U)[1]) : this.vNow < lo; if (out) this.turn(); else if (this.d > this.next && t - this.hand > 2.5 && this.U - this.d > 8) { this.turn(); this.next = this.d + 26 + 34 * this.rnd(); } }
    if (this.done && this.x >= 1 && !this.metAt) { this.metAt = t; for (const [c, big, l] of [['255,255,255', 250, 0], ['255,214,170', 170, 0.12]]) this.rings.push({ s: 0, r: this.vNow, t: t + l, c, big, slow: 1.5 }); }
    if (this.metAt && t - this.metAt > 0.85 && !this.over) { this.over = true; this.tell({ met: true }); } if (!this.metAt) this.over = false;
  }
  poly(P, fill) { const g = this.g; g.fillStyle = fill; g.beginPath(); P.forEach((p, i) => { const q = this.at(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); g.fill(); }
  // one of the two lines: a bar like the one that is played with, its light on the water, its image in it
  line(side, C) {
    const P = [...this.turns, [this.d, this.vNow]].map(([d, v]) => [side * (this.U - d), v]), Q = []; P[0] = [P[0][0] + side * 6, P[0][1]];
    for (let i = 1; i < P.length; i++) { let [a, b] = [P[i - 1], P[i]]; const l = sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2); if (l < 0.05) continue; const x = (b[0] - a[0]) / l * W, z = (b[1] - a[1]) / l * W; Q.push([[a[0] - x - z, a[1] - z + x], [b[0] + x - z, b[1] + z + x], [b[0] + x + z, b[1] + z - x], [a[0] - x + z, a[1] - z - x]]); }
    const flat = (q, y, f) => this.poly(q.map(p => [p[0], y, p[1]]), f), grown = (q, k) => { const mx = (q[0][0] + q[2][0]) / 2, mz = (q[0][1] + q[2][1]) / 2, n = Q.length; return q.map((p, i) => { const o = q[(i + (i % 2 ? 3 : 1)) % 4]; const ex = p[0] - o[0], ez = p[1] - o[1], a = q[3 - i], ax = p[0] - a[0], az = p[1] - a[1], le = sqrt(ex * ex + ez * ez) || 1, la = sqrt(ax * ax + az * az) || 1; return [p[0] + (ex / le + ax / la) * k, p[1] + (ez / le + az / la) * k]; }); };
    for (const k of [9, 5.5, 2.5]) for (const q of Q) flat(grown(q, k), WATER, `rgba(${C[2]},.055)`);
    const side2 = (q, y0, y1, f) => { for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], nx = b[1] - a[1], nz = a[0] - b[0], mx = (a[0] + b[0]) / 2 - this.v.eye[0], mz = (a[1] + b[1]) / 2 - this.v.eye[2], cx = (q[0][0] + q[2][0]) / 2 - (a[0] + b[0]) / 2, cz = (q[0][1] + q[2][1]) / 2 - (a[1] + b[1]) / 2, o = nx * cx + nz * cz > 0 ? -1 : 1; if ((nx * mx + nz * mz) * o < 0) this.poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], f); } };
    this.g.globalAlpha = 0.30; for (const q of Q) side2(q, WATER, WATER - HIGH * 1.5, C[1]); this.g.globalAlpha = 1; for (const q of Q) side2(q, WATER, WATER + HIGH, C[1]); for (const q of Q) flat(q, WATER + HIGH, C[0]);
  }
  ring(q, t) { const g = this.g, a = (t - q.t) / (q.slow || 1.1); if (a < 0) return; const R = q.big * (1 - (1 - min(1, a)) ** 2.4), n = q.big > 100 ? 90 : 40; for (const [k, w] of [[1, 1.6], [0.72, 0.9]]) { g.beginPath(); for (let i = 0; i <= n; i++) { const f = i / n * 2 * PI, p = this.at(q.s + cos(f) * R * k, WATER, q.r + sin(f) * R * k); i ? g.lineTo(...p) : g.moveTo(...p); } g.lineWidth = w * (q.big > 100 ? 1.5 : 1); g.strokeStyle = `rgba(${q.c},${0.85 * max(0, 1 - a) ** 1.3 * k})`; g.stroke(); } }
  lamp(o, t) {
    const a = ease((t - o.t) / 0.5), g = this.g, y = WATER + 0.3 * sin(t * 1.3 + o.p), s = o.s + 1.2 * sin(t * 0.13 + o.p), r = o.r + (t - o.t) * 0.12, w = 1.7, h = 4.4 * a, warm = 0.88 + 0.12 * sin(t * 2.1 + o.p * 3), [x0, y0] = this.at(s, y, r), m = this.zoom / max(1, dot(sub([s, y, r], this.v.eye), this.f)), R = 15 * m;
    const glow = g.createRadialGradient(x0, y0 - 2 * m, 0, x0, y0 - 2 * m, R); glow.addColorStop(0, `rgba(255,190,110,${0.42 * a * warm})`); glow.addColorStop(0.35, `rgba(255,160,80,${0.13 * a * warm})`); glow.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = glow; g.beginPath(); g.ellipse(x0, y0 - 2 * m, R, R * 0.62, 0, 0, 2 * PI); g.fill();
    const c = cos(o.turn) * w, z = sin(o.turn) * w, B = [[c, z], [-z, c], [-c, -z], [z, -c]], F = B.map((p, i) => [p, B[(i + 1) % 4]]).filter(([p, q]) => p[1] + q[1] < 0).sort((p, q) => q[0][1] + q[1][1] - p[0][1] - p[1][1]);
    for (const [k, dy] of [[0.28, -1], [1, 1]]) { g.globalAlpha = k * a; F.forEach(([p, q], i) => { const A = this.at(s + p[0], y, r + p[1]), D = this.at(s + p[0], y + h * dy, r + p[1]), f = g.createLinearGradient(...A, ...D); f.addColorStop(0, i ? '#ffdc9c' : '#ffe9b8'); f.addColorStop(1, i ? '#f59a4a' : '#ffb364'); this.poly([[s + p[0], y, r + p[1]], [s + q[0], y, r + q[1]], [s + q[0], y + h * dy, r + q[1]], [s + p[0], y + h * dy, r + p[1]]], f); }); } g.globalAlpha = 1;
  }
  draw(t) {
    const g = this.g; g.setTransform(this.dots, 0, 0, this.dots, 0, 0); g.clearRect(0, 0, this.w, this.h); this.rings = this.rings.filter(q => t - q.t < (q.slow || 1.1)); g.lineCap = 'round';
    if (this.metAt) { const a = t - this.metAt, p = this.at(0, WATER, this.vNow), R = min(this.w, this.h) * 0.5, k = min(1, a / 0.18) * exp(-a * 1.6), f = g.createRadialGradient(...p, 0, ...p, R); f.addColorStop(0, `rgba(255,244,224,${0.75 * k})`); f.addColorStop(0.3, `rgba(255,214,176,${0.24 * k})`); f.addColorStop(1, 'rgba(255,200,160,0)'); g.fillStyle = f; g.beginPath(); g.ellipse(...p, R, R * 0.55, 0, 0, 2 * PI); g.fill(); }
    for (const q of this.rings) this.ring(q, t); for (const o of [...this.lamps].sort((a, b) => b.r - a.r)) if (o.r > this.vNow) this.lamp(o, t); this.line(1, RED); this.line(-1, BLUE); for (const o of this.lamps) if (o.r <= this.vNow) this.lamp(o, t);
    const S = this.words; if (S) { const n = Math.ceil(this.left), sure = this.known && !this.wrong, say = this.done || this.left < 1.2 && this.x > 0.9 ? S.soon : sure && this.left >= 1.2 && Number.isFinite(n) ? S.left.replace('{n}', n) : S.near; g.font = `300 ${S.size}px ${S.font}`; if ('letterSpacing' in g) g.letterSpacing = S.size * 0.12 + 'px'; g.textAlign = 'center'; g.shadowColor = 'rgba(10,16,40,.7)'; g.shadowBlur = 14 * this.dots; g.fillStyle = 'rgba(255,255,255,.94)'; g.fillText(say, S.x, S.y); this.bar(S); g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  }
  // how far it is, in plain sight: a thin line under the words that fills from the left, and the hundredths
  bar(S) {
    const g = this.g, w = min(this.w * 0.62, 340), x = S.x - w / 2, y = S.y + S.size * 1.35, h = 4, one = (l, f) => { g.fillStyle = f; g.beginPath(); g.roundRect ? g.roundRect(x, y, l, h, h / 2) : g.rect(x, y, l, h); g.fill(); };
    one(w, 'rgba(255,255,255,.26)'); g.shadowBlur = 0; one(max(h, w * this.x), 'rgba(255,255,255,.96)'); g.shadowBlur = 14 * this.dots; g.font = `400 ${S.size * 0.92}px ${S.font}`; if ('letterSpacing' in g) g.letterSpacing = S.size * 0.06 + 'px'; g.fillText(`${Math.floor(this.x * 100 + 1e-6)}%`, S.x, y + S.size * 1.55);
  }
  frame() { const t = this.now(), dt = this.was ? min(0.1, t - this.was) : 0; this.was = t; this.step(t, dt); if (!this.on) return; this.draw(t); if (t - this.sent > 0.25) { this.sent = t; this.tell({ x: this.x }); } }
}

// in a worker: the page hands over the canvas, and then only says what happens
if (typeof document === 'undefined') {
  let L = null; const turn = () => { L.frame(); (self.requestAnimationFrame || ((f) => setTimeout(f, 16)))(turn); };
  self.onmessage = ({ data: m }) => {
    if (m.canvas) { L = new Lake(m.canvas, (v) => self.postMessage(v)); if (m.font && self.fonts) { const f = new FontFace('Jost', `url(${m.font})`, { weight: '100 900' }); self.fonts.add(f); f.load().catch(() => {}); } turn(); }
    if (L) L.say(m);
  };
  self.postMessage({ here: true });
}
