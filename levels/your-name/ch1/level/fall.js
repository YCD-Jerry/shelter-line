// While the first song begins: the comet comes down through the clouds. That is a take of film laid over the picture (shared/reel.js; chart.json,
// "film", which is only in the private page). Under it one looks up at the comet over the roof; the film
// goes over into it, streak upon streak, and the look comes down to the roof. Here is only that look: numbers, no Three.js.
const { min, max, sin, cos, PI, hypot } = Math, clamp = (v) => min(1, max(0, v)), quint = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };

const TURN = -0.6, SPB = 0.708;                            // beats after the line sets off: from here the look comes down (the film is over by then)

const norm = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); }, RAD = PI / 180;
const TOP = 36, SIDE = 34, LENS = { wide: 40, tall: 60 };      // how far up and to the right of the way one looks, and the lens: the comet lies across the picture as its light on the lake does in the film's last picture
// b: beats after the line sets off (negative before that). o: the pose the game would have by itself, changed here
export function pose(b, tall, o) {
  const k = 1 - quint((b - TURN) * SPB / 2.9); if (k <= 0.001) return;
  const v = norm(o.t.map((v, i) => v - o.p[i])), e = Math.asin(v[1]), a = Math.atan2(v[2], v[0]), p = e + (TOP * RAD - e) * k, w = a + (PI / 4 + SIDE * RAD - a) * k; o.t[0] = o.p[0] + cos(p) * cos(w) * 20; o.t[1] = o.p[1] + sin(p) * 20; o.t[2] = o.p[2] + cos(p) * sin(w) * 20; o.fov += ((tall ? LENS.tall : LENS.wide) - o.fov) * k;
}
