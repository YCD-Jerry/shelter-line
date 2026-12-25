// Before the first song, one take, straight down: stars and a white trail; the sun on a sea of cloud; through it, and out at its
// underside, that is drawn down into a point; a second sea, already night, with the lights of towns in its gaps, and the piece goes into
// it; and under that, still, the whole round lake, with the comet lying in it as one stroke of light. Then the eyes go up, and it is
// the roof. Where the piece is and where the camera stands, second by second. Only numbers, no Three.js. Everything in metres from
// where the line will start: f into the picture, r to its right, y up.
const { min, max, sin, cos, PI, hypot } = Math, S2 = Math.SQRT1_2;
const clamp = (v) => min(1, max(0, v)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };

export const SPB = 0.7205, LEAD = 36, SECS = LEAD * SPB;      // (how long it is: chart.json, lead_beats)
export const UP = 860, DAY = 560, NIGHT = -300;             // how high over the lane the roof lies; the tops of the two seas of cloud
export const TURN = SECS - 1.6 * SPB;                       // from here on it is the roof: nothing but sky is in the picture then

// a soft way through [second, value, value, ...], without running over
const way = (K) => { const n = K[0].length - 1, M = K.map((k, i) => { if (!i || i === K.length - 1) return k.slice(1).map(() => 0); const a = K[i - 1], b = K[i + 1]; return k.slice(1).map((v, j) => { const p = (v - a[j + 1]) / (k[0] - a[0]), q = (b[j + 1] - v) / (b[0] - k[0]); return p * q <= 0 ? 0 : 2 * p * q / (p + q); }); });
  return (t) => { if (t <= K[0][0]) return K[0].slice(1); let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u, o = []; for (let j = 0; j < n; j++) o.push((2 * u3 - 3 * u2 + 1) * a[j + 1] + (u3 - 2 * u2 + u) * h * M[i][j] + (3 * u2 - 2 * u3) * b[j + 1] + (u3 - u2) * h * M[i + 1][j]); return o; }; };

// ---- the piece: how high it is; from that where, on its slanting way. It goes toward the place of the second lake
const HIGH = way([[0, 1500], [6, 960], [9.2, 560], [10.8, 470], [16.4, -300], [18.4, -560]]); export const HIT = { f: 860, r: 202, y: -UP }, FROM = { f: 640, r: 560, y: 1500 };
export const pieceAt = (t, o = {}) => { o.y = HIGH(t)[0]; const k = (FROM.y - o.y) / (FROM.y - HIT.y); o.f = FROM.f + (HIT.f - FROM.f) * k; o.r = FROM.r + (HIT.r - FROM.r) * k; return o; };
export const GONE = 16.4;                                   // when it is in the lower cloud

// ---- the camera:     second, f, r, y, how far up it looks (degrees), how far to the right
const EYE = way([[0, 0, 0, 900, 58, 31], [2.5, 0, 0, 890, 50, 28], [5, 10, 0, 850, 33, 25], [6.6, 20, 0, 770, 14, 21], [8, 30, 0, 690, 2, 18], [9.2, 38, 0, 622, -5, 16], [10.2, 44, 0, 535, 3, 15], [11.0, 50, 0, 440, 9, 14], [12.6, 80, -5, 290, 3, 12], [14.6, 130, -15, 90, -9, 8], [16.6, 190, -30, -100, -14, 4], [18.2, 260, -50, -275, -19, -3], [19.4, 330, -70, -420, -25, -9], [21, 390, -88, -480, -26.5, -12], [24, 430, -100, -515, -25, -13]]);
const norm = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); }, RAD = PI / 180;
export const eyeAt = (t) => EYE(t)[2];                      // how high the camera is
const TOP = 68, LENS = { wide: 52, tall: 72 };               // how far up one looks at the end, and the lens
export const LAKE = [19.4, TURN - 2.2];                     // from when to when one looks at the lake
// b: beats after the song's own start (negative before it). o: the pose the game would have by itself, changed here. s: where the line starts
export function pose(b, tall, o, s) {
  const t = SECS + b * SPB; if (t > TURN) { const k = 1 - quint((t - TURN) / 3.3); if (k > 0.001) { const v = norm(o.t.map((v, i) => v - o.p[i])), e = Math.asin(v[1]), a = Math.atan2(v[2], v[0]), p = e + (TOP * RAD - e) * k, w = a + (PI / 4 - a) * k; o.t[0] = o.p[0] + cos(p) * cos(w) * 20; o.t[1] = o.p[1] + sin(p) * 20; o.t[2] = o.p[2] + cos(p) * sin(w) * 20; o.fov += ((tall ? LENS.tall : LENS.wide) - o.fov) * k; } return; }      // (the roof takes the look over just as it is, height, side and lens: under one sky the cut cannot be seen)
  const [f, r, y, p0, w0] = EYE(t), up = quint((t - LAKE[1]) / 2.1), p = (p0 + (TOP - p0) * up) * RAD, w = (w0 + (tall ? 12 * (1 - quint((t - 14) / 4.5)) : 0)) * (1 - up) * RAD, d = [cos(p) * cos(w), sin(p), cos(p) * sin(w)], W = (f, y, r) => [s.x + S2 * (f - r), y, s.z + S2 * (f + r)];
  o.p = W(f, y, r); o.t = W(f + d[0] * 20, y + d[1] * 20, r + d[2] * 20); o.fov = tall ? LENS.tall : LENS.wide; o.far = 4600;
}
