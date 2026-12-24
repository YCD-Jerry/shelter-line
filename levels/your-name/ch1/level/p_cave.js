// Inside the rock, and then back through time. A narrow cave, tapers lighting up one after another; two small bottles, a red
// cord round their necks, one on each side of the way. When the line has drunk, the cord runs on along the floor and up the
// wall at the end, and what is painted there comes out of the dark: a star with two tails over a round lake. The rock goes,
// the painting stays: it is the whole sky now, and the lake lies under it. Three pictures: tapers, painting, sky.
import * as THREE from 'three';
import { way } from 'places/way.js';
import { Kit, craft, box, lathe, tube, mesh, tween, ease, held, canvasTex, glow, GLAZE, CLOTH, PAPER } from 'models/core.js';
import { cave as rock } from 'places/cave.js';
import { midline, corners, ring, rng, clamp, smooth, posAt, PI, TAU } from 'places/land.js';
import { ribbon } from 'places/cord.js';
import { eight, growing } from 'places/touches.js';
import { SKY_GLSL, skyUniforms } from 'engine/skies.js';
import { motes } from 'places/air.js';
import { memory, MEMORIES } from 'places/pastel.js';

const B0 = 88, SAKE = 92, EDGE = 96.4, B1 = 104;
export function sake(seed = 1) {
  const k = new Kit(seed), g = new THREE.Group();
  // (the flask a shrine offers: a narrow foot, high shoulders, a thin neck; a paper lid no wider than the neck needs)
  k.add(lathe([[0, 0], [0.42, 0], [0.45, 0.06], [0.37, 0.20], [0.46, 0.55], [0.64, 1.02], [0.76, 1.45], [0.74, 1.72], [0.56, 1.95], [0.30, 2.10], [0.19, 2.26], [0.17, 2.56], [0.25, 2.68], [0.2, 2.68], [0.12, 2.55]], 30), 0xf4efe6, GLAZE);
  const cap = new Kit(seed + 1); cap.add(lathe([[0, 0.09], [0.24, 0.08], [0.30, 0.02], [0.31, -0.14], [0.40, -0.34], [0.36, -0.34], [0.27, -0.14], [0.15, 0.0]], 11), 0xfbf7ee, PAPER);
  for (const y of [2.32, 2.40]) k.add(new THREE.TorusGeometry(0.215, 0.055, 7, 22).rotateX(PI / 2), 0xd8301e, CLOTH, 0, y, 0);
  k.add(tube([[0.16, 2.34, 0.14], [0.45, 2.12, 0.42], [0.72, 1.6, 0.6], [0.62, 0.8, 0.8], [0.8, 0.12, 1.2]], 0.045, 18, 6), 0xd8301e, CLOTH); k.add(tube([[0.12, 2.34, 0.18], [0.1, 2.1, 0.55], [-0.05, 1.5, 0.86], [-0.2, 0.5, 0.95], [-0.55, 0.1, 1.3]], 0.045, 18, 6), 0xd8301e, CLOTH);
  g.add(craft(k.geo(0.12, 0.5))); const c = craft(cap.geo(0)); c.position.y = 2.68; g.add(c); g.name = 'sake bottle'; g.userData.cap = c; const st = held({ open: false });
  g.userData.react = () => { if (st.open) return; st.open = true; tween(0.9, t => { const q = ease.out(t); c.position.set(0.9 * q, 2.68 + 1.3 * Math.sin(PI * Math.min(1, t * 1.05)) - 2.48 * q * q, 0.8 * q); c.rotation.set(q * 2.6, 0, -q * 1.4); }); };
  return g;
}

// The painting, in the colours one gets out of earth and shells, on rock that has flaked: the star comes down from the upper
// left, in the middle its tail parts, red and blue; under it the round lake, ring in ring; on the shore people with their arms up
const mural = () => canvasTex(1536, 1024, (g, w, h) => {
  const r = rng(19), line = (pts, col, wide, a, n = 14) => { for (let i = 0; i < n; i++) { g.strokeStyle = col; g.globalAlpha = a * (0.3 + 0.7 * r()); g.lineWidth = 1.5 + r() * wide * 0.28; g.beginPath(); const ox = (r() - 0.5) * wide, oy = (r() - 0.5) * wide; pts.forEach(([x, y], j) => { const X = x + ox + (r() - 0.5) * 5, Y = y + oy + (r() - 0.5) * 5; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); } g.globalAlpha = 1; };
  g.fillStyle = '#5b5058'; g.fillRect(0, 0, w, h); g.filter = 'blur(26px)'; for (let i = 0; i < 90; i++) { g.fillStyle = ['#71625f', '#453d49', '#8a7768', '#3c3644', '#66585e'][i % 5]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * w, r() * h, 40 + r() * 150, 30 + r() * 70, r() * 3, 0, TAU); g.fill(); } g.filter = 'none'; g.globalAlpha = 1;
  // the tail: long strokes that start together at the head and open
  const head = [930, 420], tail = (x1, y1, bend, cols, n, wide) => { for (let i = 0; i < n; i++) { const f = i / (n - 1) - 0.5, pts = []; for (let j = 0; j <= 16; j++) { const t = j / 16, e = f * wide * (0.12 + t); pts.push([head[0] + (x1 - head[0]) * t + e * 0.35 + bend * Math.sin(t * PI) * 0.3, head[1] + (y1 - head[1]) * t + e + bend * Math.sin(t * PI)]); } line(pts, cols[Math.floor((f + 0.5) * (cols.length - 0.01))], 15, 0.55, 7); } };
  tail(60, 40, -70, ['#f2ead8', '#8fc4d8', '#3f7fb0', '#2f5a98', '#7fa8cc'], 26, 330); tail(150, 360, -40, ['#f0d8b8', '#e07a50', '#c8402c', '#a02c28'], 16, 170);
  for (let i = 0; i < 160; i++) { const a = r() * TAU, R = 10 + 62 * r(); g.strokeStyle = i % 3 ? '#fff6e2' : '#ffd9a0'; g.globalAlpha = 0.5; g.lineWidth = 3; g.beginPath(); g.moveTo(head[0], head[1]); g.lineTo(head[0] + Math.cos(a) * R, head[1] + Math.sin(a) * R); g.stroke(); } g.globalAlpha = 1;
  line([[985, 452], [1060, 520], [1130, 600]], '#d8452e', 16, 0.8, 16); g.fillStyle = '#e8583a'; g.beginPath(); g.arc(1140, 612, 19, 0, TAU); g.fill();        // (the piece that comes off)
  for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; pts.push([1010 + Math.cos(a) * (60 + k * 56), 822 + Math.sin(a) * (17 + k * 17)]); } line(pts, k % 2 ? '#8fc4d8' : '#f2ead8', 9, 0.55, 9); }
  for (let i = 0; i < 15; i++) { const x = 90 + i * 98 + (r() - 0.5) * 30, y = 960 + (r() - 0.5) * 16, s = 26 + r() * 10; line([[x, y], [x, y - s * 1.3]], '#b03a2c', 7, 0.9, 8); line([[x - s * 0.6, y - s * 2.0], [x, y - s * 1.2], [x + s * 0.6, y - s * 2.0]], '#b03a2c', 5, 0.9, 7); line([[x - s * 0.4, y + s * 0.7], [x, y], [x + s * 0.4, y + s * 0.7]], '#b03a2c', 5, 0.9, 7); g.fillStyle = '#b03a2c'; g.beginPath(); g.arc(x, y - s * 1.75, s * 0.26, 0, TAU); g.fill(); }
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h * 0.5; g.fillStyle = '#f2ead8'; g.globalAlpha = 0.6; g.beginPath(); g.arc(x, y, 2 + r() * 4, 0, TAU); g.fill(); }
  // and where it has come off with the years
  g.filter = 'blur(1.2px)'; for (let i = 0; i < 1500; i++) { const x = r() * w, y = r() * h, s = 2 + 15 * r() ** 4; g.fillStyle = r() < 0.5 ? '#4a414b' : '#63565a'; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(x, y, s * (0.7 + r()), s * (0.4 + r() * 0.6), r() * 3, 0, TAU); g.fill(); } for (let i = 0; i < 9; i++) { let x = r() * w, y = 0; g.strokeStyle = '#1c1822'; g.globalAlpha = 0.7; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y); while (y < h) { x += (r() - 0.5) * 90; y += 30 + r() * 60; g.lineTo(x, y); } g.stroke(); } g.filter = 'none';
  // the light of the tapers does not reach the edges
  g.globalAlpha = 1; for (const [x0, y0, x1, y1] of [[0, 0, 260, 0], [w, 0, w - 260, 0], [0, 0, 0, 230]]) { const G = g.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, '#000'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, w, h); }
});

export function* cave(W) {
  yield* rock(W, B0, 93.4, { seed: 4 }); const L = midline(B0, B1, { w: 4 }); way(W, 94, EDGE + 1, { kind: 'stone', tint: 0xb8b6c0, glow: 0.2 });
  // ---- the wall at the end, with the painting
  const q0 = L.bank(EDGE + 2.3, 0), p0 = L.mid(94), hx = q0.x - p0.x, hz = q0.z - p0.z, ry = Math.atan2(-hx, -hz), g = new THREE.PlaneGeometry(36, 24, 72, 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), n = Math.sin(x * 0.9 + 2 * Math.sin(y * 0.5)) * 0.35 + Math.sin(y * 1.7 + x * 0.4) * 0.22 + Math.sin(x * 2.9 + y * 2.1) * 0.12; p.setZ(i, n + 0.018 * x * x + Math.max(0, y - 6) * 0.35); } g.computeVertexNormals();
  const T = mural(), m = new THREE.MeshStandardMaterial({ map: T, roughness: 0.95, emissive: 0xffc79a, emissiveMap: T, emissiveIntensity: 0.02 }), wall = mesh(g, m, 0, 0, 0, false); wall.name = 'painted wall'; W.add(wall, q0.x, q0.z, { y: 10.5, ry }); let M = null; yield;
  W.each((b) => { M ||= wall.material; M.emissiveIntensity = 0.02 + 0.95 * smooth((b - 91.4) / 2.6) + 0.5 * smooth((b - 95) / 1.2); });
  // ---- the bottles, one on each side: the line passes between them
  // each on a low block of cut stone with a cup before it and two small flames: somebody comes here once a year
  const at = posAt(SAKE), dir = at.dir === 'A', a = sake(1), b = sake(2);
  const altar = (x, z, o, i) => { const k = new Kit(20 + i); k.add(box(3.0, 0.5, 2.4, 0.08), 0x9a958c, 0, 0, 0.25, 0); k.add(box(2.4, 0.4, 1.9, 0.06), 0xb4aea2, 0, 0, 0.7, 0); k.add(lathe([[0, 0], [0.16, 0], [0.28, 0.12], [0.24, 0.14], [0.12, 0.05]], 16), 0xd8301e, GLAZE, 0.75, 0.9, 0.62); for (const s of [-1, 1]) k.add(lathe([[0, 0], [0.13, 0], [0.13, 0.42], [0, 0.42]], 12), 0xf6efe0, PAPER, s * 1.15, 0.5, 0.98); const g = craft(k.geo(0.2, 0.5)); g.name = 'altar'; W.add(g, x, z, { ry: PI * 1.25, solid: [1.6, 1.4] }); W.add(o, x, z, { y: 0.9, ry: PI * 1.25 }); for (const s of [-1, 1]) { const f = glow(0xffb45c, 0.9, 1); f.name = 'flame'; const c = Math.cos(PI * 1.25), n = Math.sin(PI * 1.25); W.add(f, x + c * s * 1.15 + n * 0.98, z - n * s * 1.15 + c * 0.98, { y: 1.12 }); W.each((beat, dt, t) => { f.scale.setScalar(0.9 + 0.12 * Math.sin(t * 9 + s * 2 + i) + 0.06 * Math.sin(t * 23 + i)); }); } W.lamp(x, z, { colour: 0xffa850, reach: 12, k: 1.5, on: true }); };
  const A = [at.x + (dir ? 5.2 : -5.2), at.z + (dir ? -5.2 : 5.2)], Z = [at.x + (dir ? -0.4 : 5.8), at.z + (dir ? 5.8 : -0.4)]; altar(...A, a, 0); altar(...Z, b, 1); for (const o of [a, b]) o.scale.setScalar(0.95);
  // ---- the two cords: off the bottles, along both sides of the way, up the wall to the star
  for (const [[x, z], s] of [[A, 1], [Z, -1]]) { const side = Math.sign(L.loc(x, z).r) || s, pts = [[x, 3.1, z]]; for (let u = SAKE + 0.7; u <= EDGE + 1.2; u += 0.35) { const q = L.bank(u, side * (4.6 + 0.8 * Math.sin(u * 2.6 + side))); pts.push([q.x, 0.18, q.z]); }
    const nx = Math.sin(ry), nz = Math.cos(ry), up = (rx, y, out) => [q0.x + nz * rx + nx * out, y, q0.z - nx * rx + nz * out]; const e = pts[pts.length - 1], rx = (e[0] - q0.x) * nz - (e[2] - q0.z) * nx; pts.push(up(rx, 0.4, 1.6), up(rx * 0.9, 5, 1.2), up(rx * 0.35 + 1.6, 9.6, 1.0), up(3.9, 11.6, 0.9)); const c = growing(W, pts, { width: 0.13, sway: 0.05, name: 'cord from the bottles' }, (t) => ease.inOut(clamp((t - SAKE - 0.1) / 3.2))); c.userData.hangs = 'along the wall'; }
  W.onTap(SAKE, () => { a.userData.react(); b.userData.react(); }); yield;
}

// Where one falls to: the painting has become the sky, and there is water under it that holds the same star once more
const SKY_F = `#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec3 vW; uniform vec2 k; uniform vec3 F, R;` + SKY_GLSL + `
  float tuft(vec2 q) { return texture2D(skN, q).r * 0.6 + texture2D(skN, q * 2.7 + 0.3).g * 0.4; }
  // one tail: from its head h along a, w wide at the head and opening; x: how bright, y: which side of its middle
  vec2 tail(vec2 p, vec2 h, vec2 a, float w, float open, float len, float bend) { vec2 q = p - h; float s = dot(q, a), d = dot(q, vec2(-a.y, a.x)) - bend * s * s; if (s < -w) return vec2(0.0); float wide = w + open * max(s, 0.0), e = d / wide, fibre = tuft(vec2(e * 0.55 + 0.1 * s, s * 0.16 - skT * 0.02)); return vec2(exp(-e * e * 2.2) * smoothstep(-w, w * 0.6, s) * exp(-max(s, 0.0) / len) * smoothstep(0.22, 0.72, fibre + 0.22 * exp(-e * e * 6.0)), e); }
  vec3 paint(vec2 p) {
    float n = tuft(p * vec2(0.10, 0.22) + 0.2), m = tuft(p * vec2(0.5, 0.16) + vec2(0.0, 0.5)), tooth = 0.80 + 0.40 * skHash(floor(gl_FragCoord.xy * 0.5));
    vec3 c = mix(vec3(0.016, 0.034, 0.13), vec3(0.004, 0.007, 0.042), smoothstep(0.0, 0.8, p.y)); c = mix(c, vec3(0.040, 0.030, 0.17), smoothstep(0.42, 0.66, n) * 0.8); c = mix(c, vec3(0.008, 0.085, 0.16), smoothstep(0.48, 0.70, m) * 0.6); c += vec3(0.07, 0.10, 0.22) * exp(-abs(p.y) * 6.0);
    vec2 g = p * 46.0, id = floor(g); float st = skHash(id); if (st > 0.965) c += vec3(0.8, 0.85, 1.0) * smoothstep(0.30, 0.0, length(fract(g) - 0.5)) * (0.5 + 0.5 * sin(skT * 2.0 + st * 400.0));
    vec2 h = vec2(0.20, 0.27), a = normalize(vec2(-0.86, 0.52)); vec2 A = tail(p, h, a, 0.022, 0.20, 1.5, 0.10), B = tail(p, h + vec2(0.13, -0.075), normalize(vec2(-0.93, 0.36)), 0.013, 0.085, 0.62, 0.0);
    vec3 cool = mix(vec3(0.20, 0.62, 1.0), vec3(0.72, 0.40, 1.0), smoothstep(-0.8, 0.9, A.y)); cool = mix(cool, vec3(0.92, 0.98, 1.0), exp(-A.y * A.y * 9.0) * 0.7); c += cool * A.x * 0.95 * tooth; c += vec3(1.0, 0.16, 0.07) * B.x * 1.3 * tooth;
    float dh = length((p - h) * vec2(1.0, 1.1)), db = length(p - h - vec2(0.13, -0.075)); c += vec3(0.85, 0.95, 1.0) * (0.0011 / (dh * dh + 0.0007)) + vec3(1.0, 0.42, 0.24) * (0.00035 / (db * db + 0.0004)); return c; }
  void main() {
  #include <clipping_planes_fragment>
    vec3 d = normalize(vW - cameraPosition); float f = max(0.05, dot(d, F)); vec2 p = vec2(dot(d, R), d.y) / f; bool low = p.y < 0.0; vec2 q = p; float dist = 0.0;
    if (low) { dist = 1.0 / max(0.02, -p.y); q = vec2(p.x + 0.05 * (tuft(vec2(p.x * dist * 0.09, dist * 0.16 - skT * 0.03)) - 0.5) * min(3.0, 8.0 / dist + 0.6), -p.y + 0.10 * (tuft(vec2(p.x * dist * 0.05 + 0.4, dist * 0.22 + skT * 0.02)) - 0.5)); q.y = max(0.0, q.y); }
    vec3 c = paint(q); if (low) { c = c * mix(0.62, 0.9, exp(p.y * 4.0)) + vec3(0.0, 0.010, 0.035); float ln = tuft(vec2(p.x * dist * 0.03, dist * 0.6 - skT * 0.05)); c += vec3(0.30, 0.5, 0.8) * smoothstep(0.60, 0.72, ln) * 0.10; }
    // and then a morning comes up behind it
    vec2 u = vec2(q.x - 0.02, q.y * 1.4); float r2 = dot(u, u), n = tuft(vec2(atan(u.y, u.x) * 0.5, 0.05 * log(r2 + 0.01) - skT * 0.03)); vec3 w = mix(vec3(1.0, 0.72, 0.46), vec3(0.86, 0.38, 0.46), smoothstep(0.0, 0.22, r2)); w = mix(w, vec3(0.32, 0.18, 0.46), smoothstep(0.10, 1.1, r2 + 0.3 * (n - 0.5))); w += (n - 0.5) * vec3(0.16, 0.08, 0.10); w += vec3(1.0, 0.7, 0.4) * 0.02 / (r2 + 0.02); if (low) w *= 0.86;
    c = mix(c, w, k.y * smoothstep(1.7, 0.0, sqrt(r2) - 2.4 * k.y + 0.6)); gl_FragColor = vec4(c, 1.0); }`;
export function* fall(W) {
  const L = midline(EDGE, B1, { w: 4 }); way(W, EDGE - 1, B1 + 0.4, { kind: 'light', y: 0.06 });
  const f0 = L.mid(98), f1 = L.mid(101), l = Math.hypot(f1.x - f0.x, f1.z - f0.z), F = new THREE.Vector3((f1.x - f0.x) / l, 0, (f1.z - f0.z) / l), R = new THREE.Vector3(-F.z, 0, F.x), k = held(new THREE.Vector2(1, 0));
  { const m = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, clipping: true, uniforms: { ...skyUniforms(), k: { value: k }, F: { value: F }, R: { value: R } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: SKY_F }), o = mesh(new THREE.SphereGeometry(90, 40, 24), m, 0, 0, 0, false);
    o.name = 'painted sky'; o.userData.sky = true; o.frustumCulled = false; o.renderOrder = -5; W.add(o); W.each((b, dt, t, head) => { k.y = smooth((b - 101) / 2.4); o.visible = b > EDGE - 2 && b < B1 + 2; if (head) o.position.set(head.x, 0, head.z); }); } yield;
  // ---- the cord comes along with it, and lays itself in an eight over the way: the line goes through underneath
  const c = L.bank(101.4, 0), s = 9.5; eight(W, [c.x, 9.6, c.z], { from: 96.6, takes: 3, till: 102.3, size: s, width: 0.24, turn: [R.x, R.z] });
  { const pts = []; for (let b = 95; b <= 113; b += 0.3) { const q = L.bank(b, -6.4 + 1.8 * Math.sin(b * 0.9)); pts.push([q.x, 1.2 + 1.1 * Math.sin(b * 1.3), q.z]); } const o = ribbon(pts, { width: 0.26, sway: 0.3, name: 'the cord in the fall' }); W.add(o, 0, 0); o.userData.hangs = 'in the air'; } yield;
  // ---- pictures out of a life go up past the line on both sides, drawn in chalk; a tap lights one
  const PL = new THREE.PlaneGeometry(1, 1), all = [], KEEP = MEMORIES.filter(q => q !== 'comet'); for (let i = 0; i < 11; i++) { const b = 97 + i * 0.75, s = i % 2 ? 1 : -1, q = L.bank(b, s * (10.5 + (i * 7 % 4) * 1.7)), w = 5.4 + (i * 3 % 4) * 0.8;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, uniforms: { map: { value: memory(KEEP[i % KEEP.length]) }, k: held({ value: 0.32 }), a: held({ value: 1 }) }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec2 vU; uniform sampler2D map; uniform float k, a; void main() {\n#include <clipping_planes_fragment>\nvec4 c = texture2D(map, vU); gl_FragColor = vec4(c.rgb * (0.40 + 0.95 * k), c.a * a * (0.55 + 0.45 * k)); }' });
    const o = new THREE.Mesh(PL, m); o.scale.set(w * 1.35, w, 1); o.name = 'memory'; o.userData.hangs = 'in the air'; o.renderOrder = 2; W.add(o, q.x, q.z); o.rotation.set(-0.16, Math.atan2(-F.x, -F.z) - s * 0.34, 0, 'YXZ'); all.push({ o, b, st: held({ k: 0.32 }), y: 2.4 + (i * 5 % 4) * 2.6 }); }
  W.each((beat, dt, t) => { for (const p of all) { p.o.position.y = p.y + (beat - p.b) * 0.7 + 0.2 * Math.sin(t * 0.8 + p.b); const u = p.o.material.uniforms; u.k.value = p.st.k; u.a.value = smooth((beat - p.b + 3.4) / 1.2) * (1 - smooth((beat - 101.6) / 1.6)); } }); yield;
  const air = motes(W, { colour: 0x9fd0ff, seed: 9, size: 0.12, n: 200, drift: [0.1, 1.8, 0.1], op: 0.9, up: 5 });
  for (const q of corners(EDGE - 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xbfe4ff, power: 0.7, y: 0.08 }), p = all.reduce((a, c) => Math.abs(c.b - q.beat - 1.4) < Math.abs(a.b - q.beat - 1.4) ? c : a); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.4, q.z, 20); tween(0.9, t => { p.st.k = Math.max(p.st.k, 0.32 + 0.68 * ease.out(t)); }); }); }
}
