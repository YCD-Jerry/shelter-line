// The cord that ties the two of them, and a few small things nobody is told about.
import * as THREE from 'three';
import { Kit, craft, mesh, glow, held, once, tween, ease, puff, tube, box, rbox, CLOTH, METAL, PAINT as FLAT, clamp, smooth } from 'models/core.js';
import { ribbon } from './cord.js';
import { crowd } from './people.js';
import { RED, BLUE } from './who.js';
import { posAt, PI, TAU, S2 } from './land.js';

// a cord that is only as long as `upTo` says (0..1): the rest has not been laid yet
export function growing(W, pts, o, upTo) {
  const c = ribbon(pts, o), g = c.geometry, n = g.index.count, ring = 6 * 6; W.add(c, 0, 0); c.frustumCulled = false;
  W.each((b) => { const k = clamp(upTo(b)), m = Math.floor(n * k / ring) * ring; c.visible = m > 0; c.geometry.setDrawRange(0, m); }); return c;
}
// between dusk and dark: a cord down the middle of the two ways. Laid over it, theirs make the braid
export function braid(W, b0, b1) {
  const o = posAt(b0), len = (b1 - b0) * 7.2 / 2, pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * len, s = 0.42 * Math.sin(t * 0.9); pts.push([o.x + t - s, 0.16, o.z + t + s]); }
  return growing(W, pts, { width: 0.15, sway: 0, name: 'cord between them' }, (b) => (b - b0) / (b1 - b0) * 1.02);
}
// The cord in the air, laid in a wide figure of eight, thin and light, both ends free with a small tuft on each: the first
// picture of the film. at: [x, y, z] its middle (metres); from: the beat it begins to draw itself, over `takes` beats; till:
// from there it comes undone again over as many (leave out: it stays). size: how far a loop goes to the side
export function eight(W, at, { from, takes = 3.2, till = 1e9, size = 3.4, width = 0.085, ends = null, turn = [-S2, S2] } = {}) {
  const R = turn, F = [R[1], -R[0]], P = (r, u, f) => [at[0] + R[0] * r + F[0] * f, at[1] + u, at[2] + R[1] * r + F[1] * f], s = size, pts = [];
  // (one end comes in from the left, up and over; two loops, the right one a little higher; and out to the right)
  if (ends) pts.push(ends[0], [ends[0][0] * 0.6 + P(-s * 0.7, 0, 0)[0] * 0.4, at[1] * 0.45, ends[0][2] * 0.6 + P(-s * 0.7, 0, 0)[2] * 0.4]); else pts.push(P(-s * 0.18, s * 0.62, 0.3), P(-s * 0.05, s * 0.52, 0.32), P(-s * 0.10, s * 0.36, 0.3));
  for (let i = 0; i <= 72; i++) { const t = -0.62 * PI + i / 72 * TAU * 1.06; pts.push(P(s * Math.sin(t), s * (0.27 * Math.sin(2 * t) + 0.05 * Math.sin(t)), 0.34 * Math.cos(t))); }
  if (ends) pts.push([ends[1][0] * 0.6 + P(s * 0.7, 0, 0)[0] * 0.4, at[1] * 0.45, ends[1][2] * 0.6 + P(s * 0.7, 0, 0)[2] * 0.4], ends[1]); else pts.push(P(-s * 0.62, s * 0.14, -0.32), P(-s * 0.36, s * 0.40, -0.34), P(-s * 0.44, s * 0.58, -0.3));
  const c = growing(W, pts, { width, sway: 0.07, name: 'the eight' }, (b) => b < till ? smooth((b - from) / takes) : 1 - smooth((b - till) / takes)); c.userData.hangs = 'between the two';
  if (!ends) for (const [q, b] of [[pts[0], from], [pts[pts.length - 1], from + takes]]) { const o = mesh(new THREE.SphereGeometry(width * 1.7, 10, 8), once('eighttuft', () => new THREE.MeshStandardMaterial({ color: 0xc83a24, roughness: 0.8 })), 0, 0, 0, false); o.name = 'the eight'; o.userData.hangs = 'between the two'; W.add(o, q[0], q[2], { y: q[1] }); W.each((x) => { const k = smooth((x - b) / 0.4) * (1 - smooth((x - till) / 0.4)); o.visible = k > 0; o.scale.setScalar(Math.max(0.01, k)); }); }
  return { c, on: (t) => P(s * Math.sin(t), s * (0.27 * Math.sin(2 * t) + 0.05 * Math.sin(t)), 0.34 * Math.cos(t)) };
}
// the end: the cord goes from one head to the other and lies between them in an eight. Eight beads were lost along the way;
// every one that was found gives it one more light
export function knot(W, a, b, at) {
  const C = [(a.x + b.x) / 2 + 2.6, 2.7, (a.z + b.z) / 2 + 2.6], e = eight(W, C, { from: at, takes: 4, size: 3.1, width: 0.10, ends: [[a.x, 0.95, a.z], [b.x, 0.95, b.z]] });
  for (const [h, u, v] of [[a, 1, 0], [b, 0, 1]]) growing(W, [[-0.5, 0.06], [-0.52, 0.5], [-0.48, 0.92], [0, 0.95], [0.48, 0.92], [0.52, 0.5], [0.5, 0.06]].map(([q, y]) => [h.x + q * u, y, h.z + q * v]), { width: 0.12, sway: 0, name: 'the eight' }, (x) => (x - at - 3.8) / 0.8).userData.hangs = 'between the two';
  const beads = Array.from({ length: 8 }, (_, i) => { const p = e.on((i + 0.5) / 8 * TAU), g = glow(0xffd9e4, 0.8, 1); g.name = 'bead'; g.material.fog = false; W.add(g, p[0], p[2], { y: p[1] }); g.userData.hangs = 'on the cord'; return g; });
  W.each((x, dt, t) => { const got = W.gems?.list ? W.gems.list.filter(g => g.taken).length : 8; beads.forEach((g, i) => { const k = i < got ? smooth((x - at - 1.4 - i * 0.24) / 0.5) : 0; g.visible = k > 0; if (k > 0) g.scale.setScalar((0.9 + 0.15 * Math.sin(t * 2.4 + i)) * k); }); });
}
// ---------------------------------------------------------------- nobody is told about these
export function cat() {
  const k = new Kit(3), FUR = 0xf3ece0, TAN = 0xd99a5a; k.add(puff(0.8), FUR, CLOTH, 0, 0.42, 0, { sx: 0.72, sy: 0.42, sz: 0.5 }); k.add(puff(0.8), TAN, CLOTH, 0.16, 0.6, -0.04, { sx: 0.4, sy: 0.28, sz: 0.42 }); k.add(puff(0.9), FUR, CLOTH, -0.62, 0.42, 0.24, { sx: 0.32, sy: 0.27, sz: 0.28 }); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.1, 0.2, 5), s < 0 ? TAN : FUR, CLOTH, -0.64 + s * 0.02, 0.70, 0.24 + s * 0.15); k.add(new THREE.TorusGeometry(0.27, 0.035, 6, 18), 0xd8301e, CLOTH, -0.44, 0.40, 0.18, { ry: 0.9 });
  const g = new THREE.Group(), tail = new THREE.Group(), q = new Kit(4); q.add(tube([[0, 0.12, 0], [0.3, 0.12, 0.22], [0.2, 0.13, 0.6], [-0.2, 0.14, 0.72]], 0.075, 14, 7), TAN, CLOTH); tail.add(craft(q.geo(0))); tail.position.set(0.6, 0, 0.05); g.add(craft(k.geo(0.1)), tail); g.name = 'cat'; g.userData.tail = tail; return g;
}
// one in the crowd who goes nowhere: a red cord in her hair. When the line has passed she turns to look after it
export function someone(W, x, z, turn, at, y = 0.24) {
  const g = new THREE.Group(); const S = { add: (o) => g.add(o) }, im = crowd(S, [[0, 0, 0, 0, 0.84], [0, 0, 0, 0, 0.84]].slice(0, 2), { seed: 3, coats: [0xf4f1ec] }); im.forEach((m, i) => { if (i !== 1) g.remove(m); });
  const k = new Kit(2); k.add(new THREE.TorusGeometry(0.25, 0.05, 7, 18).rotateX(PI / 2), 0xe0301e, CLOTH, 0, 2.93, -0.05); for (const s of [-1, 1]) k.add(tube([[0, 2.95, -0.3], [s * 0.18, 3.02, -0.42], [s * 0.26, 2.86, -0.44], [s * 0.12, 2.6, -0.4]], 0.035, 10, 5), 0xe0301e, CLOTH); g.add(craft(k.geo(0))); g.name = 'someone'; W.add(g, x, z, { y, ry: turn }); W.at(at, () => tween(1.6, t => { g.rotation.y = turn + PI * 0.85 * ease.inOut(t); })); return g;
}
// a bow of the same cord, tied on something by somebody
export function bow(s = 1) { const k = new Kit(5); for (const e of [-1, 1]) { k.add(tube([[0, 0, 0], [e * 0.3, 0.2, 0.03], [e * 0.42, 0, 0.05], [e * 0.26, -0.12, 0.03], [0, 0, 0]], 0.04, 18, 6), 0xe0301e, CLOTH); k.add(tube([[0, 0, 0], [e * 0.12, -0.3, 0.06], [e * 0.2, -0.62, 0.02]], 0.035, 10, 5), 0xe0301e, CLOTH); } const o = craft(k.geo(0)); o.scale.setScalar(s); o.name = 'bow'; return o; }
// what the round mirror on the bend shows: the same road, and on it a line of the other colour
export function mirrorShows(m) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), G = g.createLinearGradient(0, 0, 0, 128); G.addColorStop(0, '#8fc4f2'); G.addColorStop(0.45, '#e4f2fb'); G.addColorStop(0.46, '#7fa05a'); G.addColorStop(1, '#b9b3a8'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#' + new THREE.Color(BLUE).getHexString(); g.lineWidth = 11; g.beginPath(); g.moveTo(30, 126); g.lineTo(58, 100); g.lineTo(44, 86); g.lineTo(74, 66); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mt = new THREE.MeshBasicMaterial({ map: t }); for (const s of [-1, 1]) { const a = s * 0.55, o = mesh(new THREE.CircleGeometry(0.26 * 1.5, 28), mt, (s * 0.3 + Math.sin(a) * 0.175) * 1.5, 2.43 * 1.5, (0.08 + Math.cos(a) * 0.175) * 1.5, false); o.rotation.set(0.12, a, 0, 'YXZ'); m.add(o); } return m;
}
// the diary they kept for each other, as tall as a doorway: with every tap one more day of it is gone
export function diary(rows = 7) {
  const g = new THREE.Group(), k = new Kit(9), w = 4.2, h = 8.2, u = held({ value: 0 }); k.add(rbox(w, h, 0.34, 0.3), 0x2b2f3c, METAL, 0, h / 2, 0); g.add(craft(k.geo(0)));
  const m = new THREE.ShaderMaterial({ clipping: true, uniforms: { n: u }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    varying vec2 v; void main() { v = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <common>
    #include <clipping_planes_pars_fragment>
    uniform float n; varying vec2 v; float H(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.2))) * 437.5); }
    void main() {
    #include <clipping_planes_fragment>
    vec2 p = vec2(v.x, 1.0 - v.y); vec3 c = vec3(0.985, 0.975, 0.96); float R = ${rows.toFixed(1)};
    if (p.y < 0.11) c = mix(vec3(0.93, 0.36, 0.30), vec3(1.0), step(abs(p.y - 0.065), 0.012) * step(0.34, p.x) * step(p.x, 0.66));
    else { float y = (p.y - 0.13) / 0.85 * R, i = floor(y), f = fract(y), gone = clamp(n - (R - 1.0 - i), 0.0, 1.0), keep = step(H(floor(vec2(p.x * 26.0, f * 11.0)) + i), 1.0 - smoothstep(0.0, 1.0, gone * 2.0 - (1.0 - p.x)));
      float day = step(0.07, p.x) * step(p.x, 0.21) * step(0.22, f) * step(f, 0.74), a = step(0.28, p.x) * step(p.x, 0.62 + 0.28 * H(vec2(i, 1.0))) * step(abs(f - 0.36), 0.075), b = step(0.28, p.x) * step(p.x, 0.50 + 0.38 * H(vec2(i, 2.0))) * step(abs(f - 0.63), 0.05);
      vec3 ink = mod(i, 2.0) < 0.5 ? vec3(0.87, 0.20, 0.16) : vec3(0.15, 0.36, 0.86); c = mix(c, ink, day * keep); c = mix(c, vec3(0.20, 0.20, 0.30), a * keep * 0.9); c = mix(c, vec3(0.52, 0.52, 0.62), b * keep * 0.8); c = mix(c, vec3(0.86, 0.86, 0.90), step(0.96, f)); }
    gl_FragColor = vec4(c, 1.0); }` });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.34, h - 0.5).translate(0, h / 2, 0.18), m); g.add(s); g.name = 'diary'; g.userData.lose = () => { const a = u.value, b = Math.min(rows, Math.floor(a + 0.999) + 1); tween(0.8, t => { u.value = Math.max(u.value, a + (b - a) * t); }); }; return g;
}
// a felt pen that somebody was holding a moment ago. y: the ground's height where it falls
export function pen(y) {
  const g = new THREE.Group(), k = new Kit(3), q = (r, h, c, x) => k.add(new THREE.CylinderGeometry(r, r, h, 18).rotateZ(Math.PI / 2), c, METAL, x, 0, 0); q(0.24, 1.35, 0xf7f3ea, 0.0); q(0.245, 0.16, 0xd8301e, 0.55); q(0.26, 0.62, 0x20242e, 0.92); q(0.2, 0.3, 0xe8e2d6, -0.8); q(0.09, 0.26, 0x3a3f4c, -1.12); g.add(craft(k.geo(0))); g.name = 'felt pen'; g.visible = false;
  g.userData.fall = () => { g.visible = true; tween(1.5, t => { const a = Math.min(1, t / 0.55), b = Math.max(0, (t - 0.55) / 0.45); g.position.y = y + 0.26 + 4.4 * (1 - a * a) + 0.7 * Math.sin(Math.PI * Math.min(1, b * 1.4)) * (1 - b); g.rotation.set(0, 0.5 + 1.1 * t, (1 - Math.min(1, t * 1.25)) * 5.2); }); }; return g;
}
