// The headphones of the skin that has to be earned, and the notes that spring up at a turn (Jerry 2026-12-21; made again
// 2026-12-22 15:05: "look what these headphones have become"). As in the official game: a dark pair on the head of the
// line. A padded band well over the top, slim sliders, round cups with soft cushions. Built round a head of size 1; it
// faces along z. The game and the pictures of the skins' page (ui/make_skins.cjs) use this same pair.
import * as THREE from 'three';

const ring = (pts, n = 40) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), n).rotateZ(-Math.PI / 2);      // turned round x, the way a cup faces
// a flat strap with rounded edges bent into half an ellipse: rx, ry to its middle, w wide, t thick, from angle a to pi - a
function strap(rx, ry, w, t, a = 0, n = 36) {
  const pos = [], idx = [], sec = [], C = 4, e = t / 2;
  for (let q = 0; q < 4; q++) for (let i = 0; i <= C; i++) { const b = (q + i / C) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1; sec.push([sx * (w / 2 - e) + Math.cos(b) * e, sy * 0.0001 + Math.sin(b) * e]); }
  const m = sec.length;
  for (let i = 0; i <= n; i++) { const u = a + (Math.PI - 2 * a) * i / n, c = Math.cos(u), s = Math.sin(u), L = Math.hypot(c / rx, s / ry), nx = c / rx / L, ny = s / ry / L;
    for (const [z, h] of sec) pos.push(c * rx + nx * h, s * ry + ny * h, z);
    if (i < n) for (let j = 0; j < m; j++) { const p = i * m + j, q = i * m + (j + 1) % m; idx.push(p, q, p + m, q, q + m, p + m); } }
  for (const [o, f] of [[0, 1], [n * m, 0]]) for (let j = 1; j < m - 1; j++) f ? idx.push(o, o + j + 1, o + j) : idx.push(o, o + j, o + j + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function makePhones() {
  const g = new THREE.Group(), std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
  const shell = std(0x747986, 0.45), soft = std(0x3b3e47, 0.92), steel = std(0xe6e8ed, 0.35), add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const Y = 0.06, X = 0.66;
  add(strap(X + 0.03, 0.8, 0.22, 0.07, 0.42), shell, 0, Y); add(strap(X - 0.035, 0.735, 0.17, 0.075, 0.62), soft, 0, Y);          // the band and the pad under it
  add(strap(X + 0.03, 0.8, 0.075, 0.035, 0.1), steel, 0, Y);                                                                     // the sliders, coming out of its ends
  const cup = ring([[0, 0.17], [0.2, 0.17], [0.3, 0.15], [0.345, 0.1], [0.36, 0.03], [0.35, -0.03], [0.3, -0.05]]), pad = ring([[0.16, -0.04], [0.29, -0.03], [0.335, -0.065], [0.335, -0.11], [0.29, -0.15], [0.21, -0.15], [0.17, -0.11], [0.16, -0.04]]), cap = ring([[0, 0.186], [0.17, 0.186], [0.185, 0.178], [0.185, 0.16]]);
  for (const s of [-1, 1]) for (const [geo, m] of [[cup, shell], [pad, soft], [cap, steel]]) add(geo, m, s * (X + 0.02), -0.02).rotation.y = s > 0 ? 0 : Math.PI;
  for (const m of [shell, soft, steel]) marked(m);
  return g;
}
// The picture's own effects (the line drawing, the black, ../engine/post.js) leave the line as it is, by its pink; the
// headphones are grey, so they say it in the alpha they write, which nothing else ever makes negative: -4 means 'leave me'
function marked(m) {
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = -4.0;'); };
  m.customProgramCacheKey = () => 'phones'; return m;
}
// (the notes say it too, as far as they cover: they take five times their own alpha away from what is there)
export const NOTE_BLEND = { blending: THREE.CustomBlending, blendEquationAlpha: THREE.ReverseSubtractEquation, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneFactor, blendAlpha: 5 };
// The notes, white (each sprite gives its colour), with a soft dark edge so that they read on pale floors too: an eighth,
// a pair of eighths, a sixteenth, a pair of sixteenths, a quarter, a treble clef
export const NOTES = 6;
export function noteTex(kind = 0) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const headAt = (a, b) => { x.moveTo(a + 17, b - 7); x.ellipse(a, b, 18, 13, -0.42, 0, 6.3); }, stem = (a, b, top) => x.rect(a + 9.5, top, 7, b - top - 3);
  const flag = (a, b) => { x.moveTo(a, b); x.bezierCurveTo(a + 3, b + 20, a + 31, b + 24, a + 24, b + 54); x.bezierCurveTo(a + 23, b + 38, a + 13, b + 31, a, b + 28); x.closePath(); };
  const beam = (a, b, y0, y1, t = 12) => { x.moveTo(a, y0); x.lineTo(b, y1); x.lineTo(b, y1 + t); x.lineTo(a, y0 + t); x.closePath(); };
  const shape = [
    () => { headAt(48, 98); stem(48, 98, 18); flag(64, 18); },
    () => { headAt(32, 100); stem(32, 100, 32); headAt(86, 90); stem(86, 90, 22); beam(41.5, 102.5, 30, 20); },
    () => { headAt(48, 100); stem(48, 100, 12); flag(64, 12); flag(64, 34); },
    () => { headAt(32, 102); stem(32, 102, 28); headAt(86, 92); stem(86, 92, 18); beam(41.5, 102.5, 26, 16, 10); beam(41.5, 102.5, 43, 33, 10); },
    () => { headAt(56, 98); stem(56, 98, 18); },
  ][kind];
  x.lineJoin = x.lineCap = 'round'; const dark = 'rgba(60,30,60,.4)';
  if (shape) { x.beginPath(); shape(); x.strokeStyle = dark; x.lineWidth = 5; x.stroke(); x.fillStyle = '#fff'; x.fill(); }
  else {
    const clef = new Path2D('M60 78C52 76 50 65 59 62C70 58 80 67 77 78C74 91 54 93 46 82C36 67 50 53 60 43C72 31 73 10 65 10C56 10 54 28 57 44L67 104C69 118 50 120 50 108'), dot = new Path2D('M50 101a6 6 0 1 0 .1 0Z');
    x.strokeStyle = dark; x.lineWidth = 12; x.stroke(clef); x.lineWidth = 5; x.stroke(dot); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 7; x.stroke(clef); x.fill(dot);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
