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
// Round 11 (Jerry 2026-12-20: the film has gaps between the stones, keep them; the line may jump a gap from nothing, as
// official levels do, but it must stay smooth: no kinks, no risers). So the line is never sloped and never bent up or
// down: it runs flat on a stone, and at the gap to the next, higher stone the head alone jumps an arc over it (the
// trail breaks in the air and goes on where it lands; a tap in the air does nothing), half a beat from any tap.
// At the black of bar 48 it runs off the high ground's edge and drops to the grass the same way.
// The crystals (bars 52-53, a rest with no taps): three such jumps from one cluster's points to the next, higher one.
// (c: null: never set down; what comes after stands this high)
export const LIFTS = [
  { a: 140.38, b: 148.62, c: 189.35, d: 189.8, h: HIGH, arc: 0.55,
    hops: [[140.38, 140.62], [141.38, 141.62], [142.38, 142.62], [143.38, 143.62], [144.38, 144.62], [146.5, 146.74], [148.38, 148.62]], down: [189.35, 189.8] },
  { a: 205.9, b: 207.4, c: null, d: null, h: 3.4, arc: 0.85, hops: [[205.9, 206.28], [206.46, 206.84], [207.02, 207.4]] },
];
export const LIFT = LIFTS[0];
export function liftAt(beat) {
  let y = 0;
  for (const L of LIFTS) {
    const n = L.hops.length; let lv = 0, air = false;
    for (let i = 0; i < n; i++) {
      const [a, b] = L.hops[i]; if (beat <= a) break;
      if (beat >= b) { lv = (i + 1) / n; continue; }
      const t = (beat - a) / (b - a); lv = (i + t) / n; y += L.arc * 4 * t * (1 - t); air = true; break;
    }
    let ly = L.h * lv;
    if (L.down && beat > L.down[0]) {           // off the edge: a little hop out, then down onto the grass
      const t = Math.min(1, (beat - L.down[0]) / (L.down[1] - L.down[0]));
      ly = L.h * (1 - t * t) + (t < 1 ? 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t) : 0);
    }
    y += ly;
  }
  return y;
}
// the jumps (beats in the air): [a, b] each
export const HOPS = LIFTS.flatMap(L => L.down ? [...L.hops, L.down] : L.hops);
export function hopAt(beat) { for (const h of HOPS) if (beat > h[0] && beat < h[1]) return h; return null; }
export const BENDS = [...HOPS.flat(), 380].sort((a, b) => a - b);   // (380: bar 96, where the amber line stops and the pink one goes on: main.js)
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
// (2026-12-22: asked tens of thousands of times while the world is built, each time over the whole route. The way only
// ever goes toward +x and +z, so from the piece nearest along x + z the search can stop, each way, as soon as the pieces
// are further off than the best so far. The answer is the same.)
export function distToPath(pts, x, z, b0 = -1e9, b1 = 1e9) {
  const n = pts.length - 1; let best = 1e9, best2 = 1e18, lo = 0, hi = n - 1; const u = x + z;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].x + pts[m].z <= u) lo = m; else hi = m - 1; }
  const look = (i) => {
    const a = pts[i], b = pts[i + 1]; if (b.beat < b0 || a.beat > b1) return;
    const dx = Math.max(a.x - x, 0, x - b.x), dz = Math.max(a.z - z, 0, z - b.z), d2 = dx * dx + dz * dz;
    if (d2 < best2 * 1.000001) { const d = Math.hypot(dx, dz); if (d < best) { best = d; best2 = d * d; } }
  };
  for (let i = lo; i < n; i++) { const a = pts[i]; if (a.beat > b1 || a.x - x > best || a.z - z > best) break; look(i); }
  for (let i = lo - 1; i >= 0; i--) { const b = pts[i + 1]; if (b.beat < b0 || x - b.x > best || z - b.z > best) break; look(i); }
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
