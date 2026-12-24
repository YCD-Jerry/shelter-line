// Somebody drawn who moves: from one pose into the next in a few drawings, as in the film (one drawing about every tenth of a second).
//   const him = acts('him', { look: 'dusk', id: 'he calls', keys: [[0, CALL, 'call'], [9, 'stand', 'calm', 1.8]] });
//   W.add(him, x, z) or stand(W, him, …); W.each(b => him.userData.play(b));
//   keys   [beat, pose, face, over]    from that beat on it goes into this pose, taking `over` beats (2). pose: a name of duo.js, or { … } like the
//          ones there, laid over 'stand'. Only one drawing is ever shown, so it costs in a frame what a still figure costs.
//   beat   seconds a beat lasts (0.6): how many drawings a change gets
import * as THREE from 'three';
import { mitsuha, taki, POSES } from './duo.js';

const ARM = ['u', 'f', 'h', 'n'], num = (a, b, t) => a + (b - a) * t;
function between(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return num(a, b, t);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => between(v, b[i] ?? v, t));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? between(a[k], b[k], t) : t < 0.5 ? a[k] : b[k]; return o; }
  return t < 0.5 ? a : b;
}
// (a direction half-way between two that look apart has no length: it is sent round the front)
const mend = (p) => { for (const s of ['armL', 'armR']) for (const k of ARM) { const v = p[s]?.[k]; if (v && Math.hypot(...v) < 0.25) v[2] += 0.6; } return p; };
const soft = (t) => t * t * (3 - 2 * t);

export function acts(who, { look, id, keys, beat = 0.6 }) {
  const make = who === 'her' ? mitsuha : taki, full = (p) => typeof p === 'string' ? POSES[p][who] : { ...POSES.stand[who], ...p }, faces = [...new Set(keys.map(k => k[2] || 'calm')), 'closed'], o = new THREE.Group(), all = [], cuts = [];
  const draw = (p, face) => { const name = `${id} ${all.length}`; POSES[name] = { [who]: mend(structuredClone(p)) }; const q = make({ look, pose: name, face, faces }); q.visible = !all.length; o.add(q); all.push(q); return all.length - 1; };
  let last = null; keys.forEach(([b, pose, face = 'calm', over = 2], i) => { const p = full(pose);
    if (last) { const n = Math.max(2, Math.round(over * beat * 9)); for (let k = 1; k < n; k++) cuts.push([b + over * k / n, draw(between(last, p, soft(k / n)), face), face]); cuts.push([b + over, draw(p, face), face]); }
    else cuts.push([-1e9, draw(p, face), face]); last = p; });
  o.name = all[0].name; o.userData.size = all[0].userData.size;
  o.userData.play = (b) => { let c = cuts[0]; for (const q of cuts) if (q[0] <= b) c = q; else break; all.forEach((q, i) => { q.visible = i === c[1]; }); all[c[1]].userData.face(c[2], b); };
  return o;
}
