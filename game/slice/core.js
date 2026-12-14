// Engine-free game logic for the slice: road from the chart, the line from real taps, judging.
// No Three.js, no DOM, no audio: a later Unity port rewrites only this file in C# and checks it
// against core.test.mjs. Everything is a function of the music beat.
//
// Coordinates (docs/handoff.md): metres, Y up, A = +X, B = +Z, road top y = 0, line y 0..1.

export const ROAD_HALF = 1.0;      // road is 2 m wide (same as chart/linepath.py and the art scripts)
export const LINE_HALF = 0.5;      // line cross-section 1 x 1 m

export function metersPerBeat(chart) { return chart.line.speed * 60 / chart.audio.bpm; }

// Same algorithm as chart/linepath.py walk(): corners [{beat, x, z}] from tap beats.
export function walk(tapBeats, startBeat, startX, startZ, startDir, stopBeat, mpb) {
  let x = startX, z = startZ, d = startDir, last = startBeat;
  const pts = [{ beat: startBeat, x, z }];
  for (const b of tapBeats) {
    if (b <= startBeat || b > stopBeat) continue;
    const L = (b - last) * mpb;
    if (d === 'A') x += L; else z += L;
    pts.push({ beat: b, x, z });
    d = d === 'A' ? 'B' : 'A';
    last = b;
  }
  const L = (stopBeat - last) * mpb;
  if (L > 0) { if (d === 'A') x += L; else z += L; pts.push({ beat: stopBeat, x, z }); }
  return { pts, dir: d };
}

export function at(pts, beat) {
  if (beat <= pts[0].beat) return [pts[0].x, pts[0].z];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (beat <= p.beat) {
      const q = pts[i - 1], f = p.beat === q.beat ? 0 : (beat - q.beat) / (p.beat - q.beat);
      return [q.x + (p.x - q.x) * f, q.z + (p.z - q.z) * f];
    }
  }
  const e = pts[pts.length - 1];
  return [e.x, e.z];
}

// The fixed road of a slice: chart taps between startBeat and endBeat.
export function makeRoad(chart, startBeat, endBeat) {
  const mpb = metersPerBeat(chart);
  const taps = chart.taps.map(t => +t.beat).filter(b => b > startBeat && b <= endBeat);
  const { pts } = walk(taps, startBeat, startBeat * mpb, 0, chart.line.start_dir, endBeat, mpb);
  const rects = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    rects.push({
      x0: Math.min(a.x, b.x) - ROAD_HALF, x1: Math.max(a.x, b.x) + ROAD_HALF,
      z0: Math.min(a.z, b.z) - ROAD_HALF, z1: Math.max(a.z, b.z) + ROAD_HALF,
    });
  }
  return { taps, pts, rects, mpb, startBeat, endBeat };
}

export function onRoad(road, x, z) {
  for (const r of road.rects) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
  return false;
}

// The player's line: starts where the road starts, turns exactly when the player taps.
export class Line {
  constructor(road, startDir) {
    this.road = road; this.mpb = road.mpb;
    this.corners = [{ beat: road.startBeat, x: road.pts[0].x, z: road.pts[0].z }];
    this.dir = startDir;
    this.dir0 = startDir;
    this.checked = road.startBeat;     // judged up to this beat
    this.failBeat = null;
  }
  head(beat) {
    const c = this.corners[this.corners.length - 1];
    const L = Math.max(0, beat - c.beat) * this.mpb;
    return this.dir === 'A' ? [c.x + L, c.z] : [c.x, c.z + L];
  }
  // A tap heard at `beat`. Ignored after a fail or if it is not after the last corner.
  tap(beat) {
    const c = this.corners[this.corners.length - 1];
    if (this.failBeat !== null || beat <= c.beat) return false;
    const [x, z] = this.head(beat);
    this.corners.push({ beat, x, z });
    this.dir = this.dir === 'A' ? 'B' : 'A';
    this.checked = Math.min(this.checked, beat);
    return true;
  }
  // Judge everything up to `beat`; returns the fail beat (first beat the head centre left the road) or null.
  judge(beat, step = 1 / 48) {
    if (this.failBeat !== null) return this.failBeat;
    const until = Math.min(beat, this.road.endBeat);
    for (let b = this.checked; b <= until; b += step) {
      const [x, z] = this.posAt(b);
      if (!onRoad(this.road, x, z)) { this.failBeat = b; return b; }
    }
    this.checked = Math.max(this.checked, until);
    return null;
  }
  posAt(beat) {
    let i = this.corners.length - 1;
    while (i > 0 && this.corners[i].beat > beat) i--;
    const c = this.corners[i];
    const d = (i % 2 === 0) === (this.dir0 === 'A') ? 'A' : 'B';
    const L = Math.max(0, beat - c.beat) * this.mpb;
    return d === 'A' ? [c.x + L, c.z] : [c.x, c.z + L];
  }
}
