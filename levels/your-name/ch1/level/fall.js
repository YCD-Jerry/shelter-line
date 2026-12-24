// Before the first song: a piece of the comet comes down through the clouds, and under them lies Itomori. Where the piece is and
// where the camera stands, second by second. Only numbers, no Three.js. Everything in metres from where the line will start:
// f into the picture, r to its right, y up.
const { min, max, sqrt, sin, cos, tan, PI, hypot } = Math, S2 = Math.SQRT1_2;
const clamp = (v) => min(1, max(0, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); }, lerp = (a, b, t) => a + (b - a) * t;

export const SPB = 0.7205, LEAD = 18, SECS = LEAD * SPB;      // (how long it is: chart.json, lead_beats)
export const UP = 860, CLOUD = -62;                         // how high over the lane one looks from; where the top of the clouds lies
export const HIT = { f: 850, r: 80, y: -UP - 10 }, FROM = { f: 470, r: 400, y: 620 };
export const TURN = SECS - 1.6 * SPB;                       // from here on it is the roof: nothing but sky is in the picture then

// how far down its way the piece is, 0..1: fast through the clear air, slower to the eye once it is far below
const WAY = (() => { const L = [0]; for (let i = 1; i <= 400; i++) { const t = i * 0.05; L.push(L[i - 1] + lerp(0.128, 0.062, smooth((t - 4.4) / 2.2)) * 0.05); } return L; })();
export const downAt = (t) => { const i = clamp((t - 0.5) / 20) * 400, j = Math.floor(i); return min(1.05, lerp(WAY[j], WAY[min(400, j + 1)], i - j)); };
export const pieceAt = (t, o = {}) => { const k = downAt(t); o.f = lerp(FROM.f, HIT.f, k); o.r = lerp(FROM.r, HIT.r, k); o.y = lerp(FROM.y, HIT.y, k); return o; };

const eye = (t, tall) => { const k = quint((t - 2.9) / 4.6); return { f: lerp(0, 96, k), r: lerp(0, -8, k), y: lerp(24, -270, k) }; };
const norm = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); };
const tip = (d, a) => { const h = hypot(d[0], d[2]) || 1e-6, e = Math.atan2(d[1], h) + a, c = cos(e); return [d[0] / h * c, sin(e), d[2] / h * c]; };
// b: beats after the song's own start (negative before it). o: the pose the game would have by itself, changed here. s: where the line starts
export function pose(b, tall, o, s) {
  const t = SECS + b * SPB; if (t > TURN) { const a = 1.12 * (1 - quint((t - TURN) / 3.3)); if (a > 0.001) { const d = tip(norm(o.t.map((v, i) => v - o.p[i])), a); for (let i = 0; i < 3; i++) o.t[i] = o.p[i] + d[i] * 20; } return; }
  const e = eye(t, tall), p = pieceAt(t), w = smooth((t - 0.9) / 2.0), far = smooth((t - 5.2) / 2.4);
  // first over the clouds to the end of the sky; then the piece; then, under the clouds, the piece and the whole lake
  const ahead = norm([1, tall ? 0.10 : 0.075, 0]), at = [lerp(p.f, HIT.f + 90, 0.5 * far), lerp(p.y, HIT.y, 0.55 * far), lerp(p.r, -70, 0.7 * far)], down = norm([at[0] - e.f, at[1] - e.y, at[2] - e.r]);
  let d = norm(ahead.map((v, i) => lerp(v, down[i], w * 0.96))); const up = quint((t - (TURN - 2.7)) / 2.5); if (up > 0) { const h = Math.atan2(d[1], hypot(d[0], d[2])); d = tip(d, (1.18 - h) * up); const yaw = Math.atan2(d[2], d[0]) * (1 - up), c = hypot(d[0], d[2]); d = [cos(yaw) * c, d[1], sin(yaw) * c]; }
  const W = (f, y, r) => [s.x + S2 * (f - r), y, s.z + S2 * (f + r)]; o.p = W(e.f, e.y, e.r); const q = W(e.f + d[0] * 20, e.y + d[1] * 20, e.r + d[2] * 20); o.t = q; o.fov = tall ? 72 : lerp(50, 56, far); 
}
