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
