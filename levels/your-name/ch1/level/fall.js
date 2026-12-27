// Before the first song, one take, straight down: stars and a white trail; the sun on a sea of cloud; through it, and out at its
// underside, that is drawn down into a point; a second sea, already night, with the lights of towns in its gaps, and the piece goes into
// it; and under that, still, the whole round lake, with the comet lying in it as one stroke of light. Then the eyes go up, and it is
// the roof. What is seen until then is painted (p_fall.js); here is only how long it takes, and how the look comes down from the sky to the
// roof. Only numbers, no Three.js.
const { min, max, sin, cos, PI, hypot } = Math, clamp = (v) => min(1, max(0, v)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };

export const SPB = 0.7205, LEAD = 36, SECS = LEAD * SPB;      // (how long it is: chart.json, lead_beats)
export const TURN = SECS - 1.6 * SPB;                       // from here on it is the roof: nothing but sky is in the picture then
export const RATE = 1.475;                                  // so many seconds of the take in one of ours (p_fall.js, F)

const norm = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); }, RAD = PI / 180;
const TOP = 68, LENS = { wide: 52, tall: 72 };               // how far up one looks at the end, and the lens
// b: beats after the song's own start (negative before it). o: the pose the game would have by itself, changed here
export function pose(b, tall, o) {
  const t = SECS + b * SPB, k = 1 - quint((t - TURN) / 3.3); if (k <= 0.001) return;
  const v = norm(o.t.map((v, i) => v - o.p[i])), e = Math.asin(v[1]), a = Math.atan2(v[2], v[0]), p = e + (TOP * RAD - e) * k, w = a + (PI / 4 - a) * k; o.t[0] = o.p[0] + cos(p) * cos(w) * 20; o.t[1] = o.p[1] + sin(p) * 20; o.t[2] = o.p[2] + cos(p) * sin(w) * 20; o.fov += ((tall ? LENS.tall : LENS.wide) - o.fov) * k;
}
