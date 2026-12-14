// node game/slice/core.test.mjs — checks core.js against chart/linepath.py numbers and judging rules.
import { readFileSync } from 'node:fs';
import { makeRoad, Line, at } from './core.js';
const chart = JSON.parse(readFileSync(new URL('../../chart/shelter.chart.json', import.meta.url), 'utf8'));
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
const road = makeRoad(chart, -2, 33);
// Values printed by game/slice/bake/slice_layout.py (linepath.walk) for the same slice.
const want = { '-2': [-14.4, 0], 0: [0, 0], 8: [36, 21.6], 16: [68.4, 46.8], 24: [104.4, 68.4], 32: [136.8, 93.6] };
for (const [b, [x, z]] of Object.entries(want)) {
  const [px, pz] = at(road.pts, +b);
  ok(Math.abs(px - x) < 1e-6 && Math.abs(pz - z) < 1e-6, `road at beat ${b}: ${px},${pz} want ${x},${z}`);
}
// Perfect taps never fail.
let line = new Line(road, 'A');
for (const b of road.taps) { line.judge(b); line.tap(b); }
ok(line.judge(33) === null, 'perfect run failed at ' + line.failBeat);
// 70 ms late on the first tap still holds (1 m pad), 120 ms late falls off.
const late = ms => { const l = new Line(road, 'A'); for (const b of road.taps) { const t = b === 0 ? ms / 600 : b; l.judge(t); l.tap(t); } return l.judge(33); };
ok(late(70) === null, '70 ms late should pass');
ok(late(120) !== null, '120 ms late should fail');
// No taps at all: falls off after the first corner (beat 0 + 1 m).
line = new Line(road, 'A');
const f = line.judge(10);
ok(f !== null && f > 0 && f < 0.2, 'no-tap fail beat ' + f);
console.log(bad ? `${bad} failed` : 'all core tests pass');
process.exit(bad ? 1 : 0);
