// The two things only this chapter has: the comet somebody painted in the cave a long time ago, and the red cord that goes
// from her to him in the train. Both after pictures of the film (../STORY.md, the list of pictures).
import * as THREE from 'three';
import { mesh, held, canvasTex, clamp } from 'models/core.js';
import { ribbon } from 'places/cord.js';
import { posAt, rng, smooth, lerp, PI, TAU } from 'places/land.js';

// ---- on the rock that hangs over the way: a comet with its tail, a red piece that leaves it, and under that a round lake. Hardly to
// be seen at first; from beat `wake` on a light runs out of its head along the tail, and he understands
const PW = 1024, PH = 640, HEAD = [0.25, 0.60], FALLS = [0.40, 0.80];         // (where the head stands, and the lake: across, down)
function painting() {
  const rock = canvasTex(PW, PH, (g) => {
    const r = rng(5); g.fillStyle = '#4a3f3c'; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 900; i++) { const x = r() * PW, y = r() * PH, s = 10 + r() * 70; g.globalAlpha = 0.05 + r() * 0.09; g.fillStyle = ['#6a5a50', '#2c2628', '#7a6656', '#3a3436'][i % 4]; g.beginPath(); g.ellipse(x, y, s * 1.8, s * 0.5, -0.25 + r() * 0.3, 0, TAU); g.fill(); }
    for (let i = 0; i < 26; i++) { let x = r() * PW, y = r() * PH, a = r() * TAU; for (const [w, c, d] of [[2.6, '#1a1618', 0], [1.2, '#8a7868', 2]]) { let X = x, Y = y + d, A = a; g.globalAlpha = 0.5; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X, Y); for (let j = 0; j < 9; j++) { A += Math.sin(i * 7 + j * 2.3) * 0.7; X += Math.cos(A) * 26; Y += Math.sin(A) * 14; g.lineTo(X, Y); } g.stroke(); } } g.globalAlpha = 1;
  });
  const paint = canvasTex(PW, PH, (g) => {
    g.clearRect(0, 0, PW, PH); const r = rng(9), hx = HEAD[0] * PW, hy = HEAD[1] * PH;
    // a finger dipped in earth: every stroke is many thin ones that run dry
    const stroke = (P, col, w, a, dry = 1) => { const n = Math.ceil(w * 1.3); for (let i = 0; i < n; i++) { const o = (r() - 0.5) * w; g.strokeStyle = col; g.lineWidth = 1 + r() * 2.4; let on = false; g.beginPath(); const from = r() * 0.05, to = dry * (0.72 + 0.28 * r()); for (let j = 0; j <= 60; j++) { const t = j / 60; if (t < from || t > to || r() < 0.05) { on = false; continue; } const [x, y, k = 1] = P(t); const X = x + o * k * 0.5, Y = y + o * k; on ? g.lineTo(X, Y) : g.moveTo(X, Y); on = true; } g.globalAlpha = a * (0.35 + 0.65 * r()); g.stroke(); } g.globalAlpha = 1; };
    // the tail bends up and away to the right and opens like a fan
    const tail = (up, len, open) => (t) => [hx + len * t, hy - up * Math.pow(t, 0.72) + 46 * t * t, 0.18 + open * t];
    stroke(tail(390, 700, 3.2), '#4f86c0', 34, 0.85); stroke(tail(335, 720, 2.8), '#9cc4e0', 28, 0.85); stroke(tail(285, 700, 2.4), '#e9e4d8', 24, 0.85); stroke(tail(235, 660, 2.2), '#b04a78', 24, 0.9); stroke(tail(192, 620, 2.0), '#c23a30', 22, 0.95); stroke(tail(330, 640, 1.2), '#f8f4ea', 10, 0.95);
    for (let i = 0; i < 5; i++) stroke((t) => { const a = -0.62 + i * 0.13; return [hx + Math.cos(a) * 190 * t, hy + Math.sin(a) * 190 * t, 0.4]; }, i % 2 ? '#c8472e' : '#f4ecd8', 7, 0.85);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 19 * Math.sqrt(r()); g.globalAlpha = 0.7; g.fillStyle = '#fbf4e2'; g.beginPath(); g.arc(hx + Math.cos(a) * q, hy + Math.sin(a) * q, 3 + r() * 5, 0, TAU); g.fill(); }
    // the piece that comes away: it leaves out of the middle of the tail, runs beside the head for a while, and bends down to the lake.
    // One comet that forks (never a second one that crosses the first)
    const fx = FALLS[0] * PW, fy = FALLS[1] * PH, [ax, ay] = tail(285, 700, 0)(0.34), cx = hx + 118, cy = hy - 34, fork = (t) => { const u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * fx, u * u * ay + 2 * u * t * cy + t * t * (fy - 20), 0.25 + 0.9 * t]; };
    stroke(fork, '#e98a5a', 20, 0.8, 1.25); stroke(fork, '#d8361e', 13, 1, 1.35); stroke(fork, '#fbe6cc', 4, 0.95, 1.35);
    for (const [R, c] of [[78, '#e9dcc4'], [70, '#5f8fb4']]) stroke((t) => { const a = t * TAU * 1.12 - 1.2; return [fx + Math.cos(a) * R, fy + 14 + Math.sin(a) * R * 0.34, 0.6]; }, c, 9, 0.9);
    for (let i = 0; i < 9; i++) { const x = fx + 118 + i * 22, y = fy + 6 + 8 * Math.sin(i * 1.7), c = i % 3 ? '#a8321f' : '#e9dcc4'; for (const l of [[0, -10, 0, 8], [-9, -1, 0, -6], [0, -6, 9, -11 + 9 * (i % 2)], [0, 7, -6, 20], [0, 7, 6, 20]]) stroke((t) => [x + l[0] + (l[2] - l[0]) * t, y + l[1] + (l[3] - l[1]) * t, 0.3], c, 4, 0.95); g.globalAlpha = 0.95; g.fillStyle = c; g.beginPath(); g.arc(x, y - 15, 4.6, 0, TAU); g.fill(); }          // people, a row of them
    g.globalAlpha = 1;
  });
  return { rock, paint };
}
export function rockPainting(W, at, wake, side = -3.4) {
  const p = posAt(at), { rock, paint } = painting(), u = { rock: { value: rock }, paint: { value: paint }, k: { value: held(new THREE.Vector2(0, 0)) }, head: { value: new THREE.Vector2(HEAD[0], 1 - HEAD[1]) } };
  const g = new THREE.PlaneGeometry(25, 15.6, 60, 38), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, 0.5 * Math.sin(x * 0.7 + Math.sin(y * 0.5)) + 0.4 * Math.sin(y * 0.9 + x * 0.3) + 0.012 * x * x); }
  const m = new THREE.ShaderMaterial({ transparent: true, clipping: true, uniforms: u, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: `#include <common>
    #include <clipping_planes_pars_fragment>
    varying vec2 vU; varying vec3 vP; uniform sampler2D rock, paint; uniform vec2 k, head; void main() {
    #include <clipping_planes_fragment>
    vec3 r = texture2D(rock, vU).rgb, n = normalize(cross(dFdx(vP), dFdy(vP))); vec4 q = texture2D(paint, vU); vec3 c = q.rgb; float d = distance(vU * vec2(1.6, 1.0), head * vec2(1.6, 1.0)), run = smoothstep(k.y * 1.7, k.y * 1.7 - 0.30, d) * step(0.001, k.y), edge = exp(-pow((d - k.y * 1.7) * 6.0, 2.0)) * step(0.001, k.y) * (1.0 - k.y);
    float light = (0.30 + 0.75 * max(0.0, n.z * 0.6 + n.x * 0.5 - n.y * 0.4)) * k.x, a = q.a * (0.55 + 0.45 * smoothstep(0.02, 0.08, r.r));
    vec3 o = mix(r * light * vec3(0.42, 0.52, 0.80), c * light * 1.1, clamp(a, 0.0, 1.0)); o += c * a * (1.25 * run + 1.5 * edge) + r * vec3(0.55, 0.62, 0.95) * (0.8 * run + edge);
    vec2 e = (vU - 0.5) * 2.0; float w = 1.0 - smoothstep(0.35, 1.0, length(e * vec2(0.95, 1.0))); gl_FragColor = vec4(o * w, max(w, 0.0)); }` });
  const o = new THREE.Mesh(g, m); o.name = 'the comet on the rock'; o.renderOrder = 2; o.userData.hangs = 'the roof of the cave'; const h = new THREE.Group(); h.add(o); o.rotation.x = 0.52; W.add(h, p.x, p.z + side, { y: 7.4, ry: -PI / 2 }); h.name = o.name;           // (it looks back along the way, and down)
  W.each((b) => { u.k.value.set(smooth((b - wake + 5) / 4), clamp((b - wake) / 2.4)); });
}

// ---- in the train. Out of her hand the cord goes up, lies in the air as a great 8 round the two of them, comes down to him and
// goes round the line; then it leaves her. It runs along with both of them. by: how far beside him she is
export function handsOver(W, { from, by, leaves }) {
  const p = posAt(from), Y = 0.55, R = [-0.29, 0.96], C = [-0.9, 2.75, by / 2], pts = [], at = (r, up, f = 0) => [C[0] + R[0] * r + R[1] * f, C[1] + up, C[2] + R[1] * r - R[0] * f];
  const start = [-0.6, 0.95, by], add = (...q) => pts.push(q); add(...start); add(-0.8, 1.5, by + 0.4); { const N = 64; for (let i = 0; i <= N; i++) { const t = 0.35 + i / N * TAU * 1.02; pts.push(at(4.3 * Math.sin(t), 1.15 * Math.sin(2 * t) + 0.25 * Math.sin(t), 0.35 * Math.cos(t))); } }
  add(-0.9, 1.9, 0.5); for (let i = 0; i <= 22; i++) { const a = PI / 2 - i / 22 * TAU * 2; add(-1.0 - i * 0.012, Y - 0.12 + 0.62 * Math.sin(a), 0.62 * Math.cos(a)); }          // (twice round him)
  const c = ribbon(pts, { width: 0.085, sway: 0.10, name: 'the cord goes over' }), n = c.geometry.index.count, ring = 6 * 6, g = new THREE.Group(); c.frustumCulled = false; g.add(c); g.name = c.name; g.userData.hangs = 'between the two'; W.add(g, p.x, p.z);
  W.each((b, dt, t, h) => { const k = smooth((b - from) / 2.6), gone = smooth((b - leaves) / 1.6) * 0.80 + 0.20 * smooth((b - leaves - 1.7) / 1.2), m = Math.floor(n * k / ring) * ring; g.visible = m > 0 && gone < 0.999; c.geometry.setDrawRange(0, m); c.userData.run.value = gone; if (h) g.position.x = h.x; });
}
