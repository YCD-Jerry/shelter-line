// Before the first song: the comet comes down through the clouds. That is a take of film laid over the picture (shared/reel.js; chart.json,
// "film", which is only in the private page). Under it one looks up at the night over the roof; where the film ends, the look comes down
// from the sky to the roof. Here is only that look: numbers, no Three.js.
const { min, max, sin, cos, PI, hypot } = Math, clamp = (v) => min(1, max(0, v)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };

export const SPB = 0.7205, LEAD = 36, SECS = LEAD * SPB;      // (how long it is: chart.json, lead_beats)
export const TURN = SECS - 1.6 * SPB;                       // the film is over by then

const norm = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); }, RAD = PI / 180;
const TOP = 68, LENS = { wide: 52, tall: 72 };               // how far up one looks at the end, and the lens
// b: beats after the song's own start (negative before it). o: the pose the game would have by itself, changed here
export function pose(b, tall, o) {
  const t = SECS + b * SPB, k = 1 - quint((t - TURN) / 3.3); if (k <= 0.001) return;
  const v = norm(o.t.map((v, i) => v - o.p[i])), e = Math.asin(v[1]), a = Math.atan2(v[2], v[0]), p = e + (TOP * RAD - e) * k, w = a + (PI / 4 - a) * k; o.t[0] = o.p[0] + cos(p) * cos(w) * 20; o.t[1] = o.p[1] + sin(p) * 20; o.t[2] = o.p[2] + cos(p) * sin(w) * 20; o.fov += ((tall ? LENS.tall : LENS.wide) - o.fov) * k;
}
