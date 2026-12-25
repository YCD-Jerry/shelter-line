// They all look up: what a crowd (folk.js: up) does at one moment of the song. First one or two whom one sees well, then more and
// more, each in his own time. Whoever walks comes to a stop with his feet under him, whoever talks breaks off; each turns with a few
// small steps toward what there is to see, his head before his feet, and puts it back. Who holds up a telephone goes on with that,
// others get theirs out, a child or two point, one asleep on somebody's back wakes. From then on they stand there and look.
// It follows from the second of the song alone, so it is right after a fall too, and before that moment they are as they were.
//   lookUp(C, B, W, does)     C: a crowd with C.up = { at: [from, to], way }: between these beats they begin, toward `way` (radians from +x to +z);
//                             B: the ways of all who walk (folklanes.js lanes): each of these people gets two rows more there, one for him, one for his shape from afar;
//                             does: { still, STAY, STEP, kind(who), rig(who), plain, move(p, name), astride(p) }, see folk.js (still: [x, z, 0] of everybody
//                             who stands, in all the crowds; whoever comes to a stop is added, with the second from which he stands there)
//   films(p, has)             does he have a telephone with him that he gets out for it?  has: his clothes have one
import { posAt } from '../engine/path.js';
import { N, MORE, LANE, clockAt } from './folkpaint.js';
import { MOVES, J, joined } from './folkrig.js';
import { KIT } from './folkbody.js';
import { carry } from './folkpairs.js';
import { where, heading } from './folklanes.js';

const { PI, SQRT1_2, abs, sin, cos, min, max, floor, ceil, hypot, round } = Math, WIDE = (N + MORE) * 4;
const near = (a) => a - 2 * PI * round(a / (2 * PI)), ease = (x) => { const t = max(0, min(1, x)); return t * t * (3 - 2 * t); };
const own = (p, k) => { const x = sin(p.ph * 971.3 + p.n * 12.9898 + k * 37.719) * 43758.5453; return x - floor(x); };        // (a number of his own, 0..1)
const HELD = /^\S+ (hand|held|lead|led) ([LR])/, IN_HAND = [KIT.phone, KIT.brief, KIT.fan, KIT.text, KIT.tray, KIT.book, KIT.cup];
const looks = (p) => !p.go && (/^(sky|skyHand|point|photo|photoUp)( |$)/.test(p.move) || !!p.bears && / sky/.test(p.move));
export const films = (p, has) => has && !p.hand && !p.bears && !p.rides && !looks(p) && MOVES[p.move].sit === undefined && !/^(old|kid)/.test(p.who) && !IN_HAND.some(k => p.kits.includes(k)) && own(p, 6) < 0.6;

// when his feet pass each other in the course of one round of steps: twice, 0..1
const PASS = new Map();
function passes(R, name) {
  const key = R.size + name; if (PASS.has(key)) return PASS.get(key); const { F, n } = R.work(name), ahead = F.map(f => f.P[J.L.foot][2] - f.P[J.R.foot][2]), at = [];
  ahead.forEach((a, i) => { const b = ahead[(i + 1) % n]; if (a > 0 !== b > 0) at.push((i + a / (a - b)) / n); }); PASS.set(key, at); return at;
}

export function lookUp(C, B, W, does) {
  const { at: [from, to], way } = C.up, t0 = clockAt(W, from), t1 = clockAt(W, to), line = posAt(from), o = C.all[0].position, q = { x: 0, y: 0, z: 0 };
  const place = (p, t) => { if (p.go) where(p, t, q); else { q.x = p.x; q.z = p.z; } return [q.x + o.x, q.z + o.z]; }, turnOf = (p, now) => near(PI / 2 - way + (own(p, 1) - 0.5) * 0.6 - now);
  // each with those who do it together with him.  plain: how badly one sees him from the camera (best: some fifteen metres ahead of the line)
  const led = new Set(); for (const p of C.P) { for (const m of p.mates || []) led.add(m); if (p.bears) led.add(p.bears); if (p.holds && p.n < p.holds.n) led.add(p.holds); }
  const L = C.P.filter(p => !p.gone && !led.has(p) && MOVES[p.move].sit === undefined && !MOVES[p.move].exact).map(p => { const [x, z] = place(p, t0), a = (x - line.x + z - line.z) * SQRT1_2, s = (z - line.z - x + line.x) * SQRT1_2; return { p, x, z, all: [p, ...(p.mates || []), ...(p.holds ? [p.holds] : [])], plain: abs(a - 15) + 0.6 * abs(s) + (a < 3 ? 60 : 0) }; }).sort((a, b) => a.plain - b.plain);
  // who looks up already looks the right way from the beginning (two hand in hand go round the middle between them)
  for (const { p } of L) if (looks(p)) { const a = turnOf(p, p.ry), c = cos(a), s = sin(a), m = p.holds; if (m) { const x = (p.x + m.x) / 2, z = (p.z + m.z) / 2; for (const k of [p, m]) { const dx = k.x - x, dz = k.z - z; k.x = x + dx * c + dz * s; k.z = z + dz * c - dx * s; k.ry += a; } } else { p.ry += a; if (p.bears) p.bears.ry = p.ry; } }
  const free = L.filter(w => !looks(w.p)), first = free[0]; if (!first) return;

  // ---- when each begins: it goes out from the first one, more or less. (Of two who talk the one who has it before him sees it first)
  free.forEach((w, i) => { w.T = t0 + (t1 - t0) * (i < 2 ? 0.22 * i : 0.32 + 0.68 * min(1, 0.6 * hypot(w.x - first.x, w.z - first.z) / 45 + 0.4 * own(w.p, 2))); w.a = turnOf(w.p, w.p.ry); w.D = 0.75 + 0.3 * own(w.p, 3); });
  for (const b of free) { const a = b.p.talks && free.find(w => w.p === b.p.talks); if (!a) continue; const [one, other] = abs(a.a) < abs(b.a) ? [a, b] : [b, a]; one.T = min(a.T, b.T); other.T = one.T + 0.22 + 0.2 * own(other.p, 4); }
  // whoever walks stops as one foot passes the other (M: when he would have been there without slowing down), where he hides nothing and nobody else stands or has to pass
  for (const w of free.filter(w => w.p.go).sort((a, b) => a.T - b.T)) {
    const { p } = w, R = does.rig(p.who), name = does.move(p, p.move), per = p.per || R.move(name).far; let least = 1e9;
    for (const f of passes(R, name)) for (let k = ceil((t0 * p.go + 97 * p.ph) / per + 3.1 * p.ph - f), M; (M = ((f + k - 3.1 * p.ph) * per - 97 * p.ph) / p.go) < t1 + 5; k++) {
      const h = heading(p, M), a = turnOf(p, p.ry + h.a), D = w.D + 0.2 + 0.35 * abs(a) / PI, T = M - D / 2; let bad = abs(T - w.T) + (h.on ? 0 : 3), ill = 0; if (T < t0 || bad >= least) continue;
      const at = w.all.map(m => place(m, M)); for (const [x, z] of at) { if (!W.clear(x, z, { hw: 0.55, H: p.tall * 1.05, y: p.y + o.y })) ill += 12; if (does.still.some(s => hypot(s[0] - x, s[1] - z) < 1.3)) ill += 8; } bad += ill;
      for (let t = t0; t < M && bad < least; t += 0.2) { const [x, z] = place(p, t); if (does.still.some(s => s[2] && s[2] < t && hypot(s[0] - x, s[1] - z) < 0.9)) { bad += 4; break; } }
      if (bad < least) { least = bad; w.stop = { a, D, T, at, back: h.back, bad, ill }; } }
    // (who finds no such place is not there at all)
    if (!w.stop || w.stop.ill) { for (const m of [...w.all, ...(p.bears ? [p.bears] : [])]) m.gone = true; continue; } Object.assign(w, w.stop); does.still.push(...w.at.map(s => [...s, w.T])); }

  // ---- and what each does then
  let points = L.slice(0, 12).filter(w => /^point/.test(w.p.move)).length;
  for (const w of free) if (!w.p.gone) {
    const { p } = w, far = abs(w.a), D = p.go ? w.D : w.D + 0.3 * far / PI, onBack = p.bears && [carry(p.who, p.bears.who, { ...p.carries, still: 'sky' }), carry(p.who, p.bears.who, { ...p.carries, still: false }), does.astride(p)];
    [...w.all, ...(p.bears ? [p.bears] : [])].forEach((m, i) => {
      const G = does.rig(m.who), M = does.plain, kind = does.kind(m.who), one = (L) => { const l = L[kind] || L[''] || L.F; return l[floor(own(m, 5) * l.length)]; }, held = !onBack && HELD.exec(m.move), mate = held && w.all.find(v => v !== m && HELD.test(v.move));
      let what = 'sky', then, steps = m.go ? m.move : does.STEP[kind] || 'walk';
      if (onBack) [then, steps, what] = onBack.map(l => l[i]);
      else { if (m.kits.includes(KIT.phone)) what = one(does.STAY.film); else if (/^kid/.test(m.who) && points < 2) { points++; what = 'point'; } else if (!held) what = m.kits.includes(KIT.brief) ? 'skyBag' : one(does.STAY.sky); then = held ? joined(what, held[1], w.back === (held[2] === 'L') ? 'R' : 'L') : what; if (held && !m.go) steps = joined(steps, held[1], held[2]); }
      const now = G.move(does.move(m, m.move)), a = G.move(does.move(m, then)), b = G.move(does.move(m, steps)), A = M.move(/^sky/.test(what) ? 'sky' : what), Z = M.move('walk'), mid = mate ? (m === p ? mate.side : -m.side) / 2 * (w.back ? -1 : 1) : 0;
      const when = [w.T, held || onBack ? -D : D, w.a + (m.late ? 100 : 0), mid], round = [far > 1.7 ? 1.5 : 1, 0.6 * ease((far - 0.35) / 0.9) * (m.go ? 0.7 : 1)];
      m.then = { T: w.T, D }; m.slot = B.next; B.next += 2;
      for (const [k, v, s, on] of [[0, a, b, w.back && now.back ? now.n : 0], [1, A, Z, 0]]) { const e = (m.slot + k) * WIDE; if (m.way >= 0) B.T.copyWithin(e, m.way * WIDE, m.way * WIDE + N * 4); else B.T[e + 3] = LANE.L; B.T.set([...when, v.row, v.n, 1 / v.secs, 0, s.row + on, s.n, ...round], e + N * 4); }
    });
  }
  globalThis.__up?.push({ C, W, L, free, t0, t1 });            // (for whoever checks it)
}
