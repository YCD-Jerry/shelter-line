// The route, and nothing else: corners from the chart's tap beats. No Three.js, no DOM, no audio,
// so a later Unity port only rewrites this file. Same rule as chart/linepath.py walk():
// the line moves 12 m/s (1 beat = 7.2 m), starts going A (+X), and every tap turns it 90 degrees.

export const BPM = 100, SPB = 60 / BPM, SPEED = 12, MPB = SPEED * SPB;
export const LINE_W = 0.8;           // the line is a 0.8 x 0.8 m block

// pts: [{beat, x, z, dir}] where dir is the direction AFTER this point. The first point is the start,
// the last is the end; every point in between is a corner (a tap).
export function buildPath(tapBeats, startBeat, endBeat) {
  let x = 0, z = 0, d = 'A', last = startBeat;
  const pts = [{ beat: startBeat, x, z, dir: d }];
  for (const b of tapBeats) {
    if (b <= startBeat || b >= endBeat) continue;
    const L = (b - last) * MPB;
    if (d === 'A') x += L; else z += L;
    d = d === 'A' ? 'B' : 'A';
    pts.push({ beat: b, x, z, dir: d });
    last = b;
  }
  const L = (endBeat - last) * MPB;
  if (d === 'A') x += L; else z += L;
  pts.push({ beat: endBeat, x, z, dir: d, end: true });
  return pts;
}

// Where the line is carried up off the ground. Bars 36-38 (the film, bar 36: she stands on a stone that rises, more
// stones rise; Jerry 2026-12-17: the stones go up and up, and the ground can go up with them, never back down): the
// stones carry the line up onto high ground (HIGH), and it runs on up there to the black of bar 48, where it is set
// down unseen. Bars 51-52, in the long rest: the tips of the crystals in the bamboo shallows (the film: she stands on
// the top of a crystal) carry it up onto the ice cliff (bars 53-56), whose top is that much higher: it is not set
// down again before the second crown. The height of the route is a smooth rise and fall, taken at the corners and at a few bends
// (BENDS) in a long straight run, straight in between: every piece of the line stays one straight block, tilted a
// little where it climbs.
export const HIGH = 7.5;
// Round 10 (Jerry 2026-12-19: our line in the air is inelegant; official levels never leave it on nothing and never
// slope it over gaps): the stones are a stair. The line runs flat on each stone and goes up a crisp short riser in the
// middle of a run (half a beat from any tap), as 大教堂's line climbs its stair; up there it runs on the stones' tops.
export const LIFTS = [
  { a: 140.3, b: 150.0, c: 189.6, d: 191.2, h: HIGH, steps: [140.5, 141.5, 142.5, 143.5, 144.5, 146.6, 148.5], rise: 0.09 },
  // the crystals (bars 52-53, a rest with no taps): the line hops from one cluster's points to the next, higher one, as
  // the official line jumps a gap (战殇, 大教堂): the head alone flies an arc, the trail breaks in the air and goes on
  // where it lands. (c: null: never set down; what comes after stands this high)
  { a: 205.9, b: 207.4, c: null, d: null, h: 3.4, hops: [[205.9, 206.28], [206.46, 206.84], [207.02, 207.4]], arc: 0.85 },
];
export const LIFT = LIFTS[0];
const sstep = (x0, x1, x) => { const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return t * t * (3 - 2 * t); };
export function liftAt(beat) {
  let y = 0;
  for (const L of LIFTS) {
    if (L.hops) {                     // level after each hop; an arc while in the air
      const n = L.hops.length; let lv = 0;
      for (let i = 0; i < n; i++) {
        const [a, b] = L.hops[i]; if (beat <= a) break;
        if (beat >= b) { lv = (i + 1) / n; continue; }
        const t = (beat - a) / (b - a); y += L.h * (i + t) / n + L.arc * 4 * t * (1 - t); lv = -1; break;
      }
      if (lv >= 0) y += L.h * lv;
      continue;
    }
    const up = L.steps ? L.steps.reduce((u, s) => u + Math.min(1, Math.max(0, (beat - s) / L.rise)), 0) / L.steps.length : sstep(L.a, L.b, beat);
    y += L.h * up * (L.c == null ? 1 : 1 - sstep(L.c, L.d, beat));
  }
  return y;
}
// the hops (beats in the air): [a, b] each
export const HOPS = LIFTS.flatMap(L => L.hops || []);
export function hopAt(beat) { for (const h of HOPS) if (beat > h[0] && beat < h[1]) return h; return null; }
export const BENDS = LIFTS.filter(L => L.bends || L.steps || L.hops).flatMap(L => {
  if (L.hops) return L.hops.flat();
  if (L.steps) return L.steps.flatMap(s => [s, s + L.rise]);   // the foot and the top of each riser
  const o = []; for (let i = 0; i <= L.bends; i++) { o.push(L.a + (L.b - L.a) * i / L.bends); if (L.c != null) o.push(L.c + (L.d - L.c) * i / L.bends); }
  return o;
}).sort((a, b) => a - b);
export function yAt(pts, beat) {
  if (hopAt(beat)) return liftAt(beat);
  const i = segAt(pts, beat), p = pts[i], q = pts[i + 1];
  let b0 = p.beat, b1 = q && q.beat > p.beat ? q.beat : Infinity;
  for (const k of BENDS) { if (k > b0 && k <= beat) b0 = k; if (k > beat && k < b1) b1 = k; }
  if (!isFinite(b1)) return liftAt(b0);
  const ya = liftAt(b0), yb = liftAt(b1), t = Math.min(1, Math.max(0, (beat - b0) / (b1 - b0)));
  return ya + (yb - ya) * t;
}

// index of the segment that holds `beat` (segment i goes from pts[i] to pts[i+1])
export function segAt(pts, beat) {
  let lo = 0, hi = pts.length - 2;
  if (beat <= pts[0].beat) return 0;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].beat <= beat) lo = m; else hi = m - 1; }
  return Math.min(lo, pts.length - 2);
}

export function posAt(pts, beat) {
  const i = segAt(pts, beat), p = pts[i];
  const s = Math.max(0, beat - p.beat) * MPB;
  return p.dir === 'A' ? { x: p.x + s, z: p.z, dir: 'A', i } : { x: p.x, z: p.z + s, dir: 'B', i };
}

// distance from (x, z) to the route between beats b0 and b1 (whole route if omitted)
export function distToPath(pts, x, z, b0 = -1e9, b1 = 1e9) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (b.beat < b0 || a.beat > b1) continue;
    const dx = Math.max(Math.min(a.x, b.x) - x, 0, x - Math.max(a.x, b.x));
    const dz = Math.max(Math.min(a.z, b.z) - z, 0, z - Math.max(a.z, b.z));
    const d = Math.hypot(dx, dz);
    if (d < best) best = d;
  }
  return best;
}

// nearest beat on the route to (x, z): used to decide which part of the level a spot belongs to
export function beatNear(pts, x, z) {
  let best = 1e9, beat = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const cx = Math.min(Math.max(x, Math.min(a.x, b.x)), Math.max(a.x, b.x));
    const cz = Math.min(Math.max(z, Math.min(a.z, b.z)), Math.max(a.z, b.z));
    const d = Math.hypot(x - cx, z - cz);
    if (d < best) { best = d; beat = a.beat + (Math.abs(cx - a.x) + Math.abs(cz - a.z)) / MPB; }
  }
  return beat;
}
