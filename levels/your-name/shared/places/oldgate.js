// An old vermilion shrine gate (the common curved kind), made to be stood under: round posts that lean in a little on a stone
// footing, a tie beam run through the posts and wedged, two beams above that rise at their ends, a cap of old boards, a board to
// write on in the middle; a black sleeve with iron hoops at the foot, if wanted. The paint is old (places/oldwood.js). It copies no gate in particular.
//
//   const g = oldTorii({ height: 5, width: 0.8, stout: 1.4, peel: 0.2, text: '', seed: 1 })     stands on y = 0, looks toward +z, in metres; W.add(g, x, z, { ry, solid: true })
//     height   to the top of the cap at its middle. Flakes, rings and cracks keep their real size: for a gate that is to look huge give a big
//              height, for one that is to look as this one does, only nearer, scale the group
//     width    from post to post at the ground, as a part of the height
//     stout    how thick the posts are: 1 slim, 1.4 heavy
//     peel     how much of the paint has gone, as a part of all of it: 0 fresh, 0.2 marks on the weather side and along the edges, 0.5 half bare wood
//     text     what the board says, one to five signs written downward ('' = a bare board); ink: its colour
//     red      the paint; cap: 'wood' grey-brown old boards on the top beam, 'black' the beam itself black under sheet iron; band: 1 a black sleeve at the foot
//     glow     how much of its red it holds in the shade and at night, by a little light of its own
import * as THREE from 'three';
import { Old, rect, IRON, STONE, PAINTED } from './oldwood.js';

const { PI, max, min, abs, exp, cos, pow, sin } = Math, M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
const UP = M(0, 0, 0, 0, 0, PI / 2), sst = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };      // (a beam stood on its end)

// what the board says, drawn: gold leaf that has mostly gone
function plate(text, ink, r) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 416; const g = c.getContext('2d'); g.fillStyle = '#463c36'; g.fillRect(0, 0, 256, 416);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '8,6,6' : '150,138,122'},${0.03 + r() * 0.09})`; g.fillRect(r() * 256, r() * 416, 1 + r() * 2.5, 20 + r() * 160); }
  const L = [...text]; if (L.length) { const s = min(200, 372 / L.length); g.font = `700 ${s * 0.94}px "Noto Serif CJK JP", "Noto Serif JP", "Yu Mincho", "Hiragino Mincho ProN", "Songti SC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [col, d] of [['rgba(0,0,0,.6)', 3], [ink, 0]]) { g.fillStyle = col; L.forEach((q, i) => g.fillText(q, 128 + d * 0.6, 208 + (i - (L.length - 1) / 2) * s + d)); }
    for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(70,60,54,${0.25 + r() * 0.6})`; const w = 1 + r() * 5; g.fillRect(r() * 256, r() * 416, w * 0.7, w * (1 + r() * 3)); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function oldTorii({ height = 5, width = 0.8, stout = 1.4, peel = 0.2, text = '', ink = '#c9a44e', seed = 1, red = 0xc65a34, cap = 'wood', band = 0, glow = 0.06 } = {}) {
  const G = new THREE.Group(), k = new Old(seed), s = height / 5, X = width * height / 2, lean = 0.017, r0 = 0.225 * s * stout, r1 = 0.19 * s * stout, black = 0x2f2829, dark = cap === 'black', thick = 1 + (stout - 1) * 0.45, yN = 3.44 * s, yR = 4.30 * s, yS = 4.42 * s, hS = 0.27 * s, xAt = (y) => X - y * Math.tan(lean), iron = 0x33302f;
  const LS = 2 * xAt(yS) + 1.75 * s, LK = 2 * xAt(yS) + 2.25 * s, from = X * 0.86, rise = (x) => 0.29 * s * pow(max(0, (abs(x) - from) / (LK / 2 - from)), 1.8);
  // ---- the posts
  for (const e of [-1, 1]) { const at = M(e * X, 0, 0, 0, 0, e * lean), b = band ? 0.92 * s : 0, hum = e * 13 + seed;
    const F = 1 + (stout - 1) * 0.8; k.beam({ L: 1.06 * s * F, shape: rect(0.42 * s, 1.06 * s * F, -0.05 * s), round: 0.035 * s, colour: 0x8f8a80, kind: STONE, gone: 0.75, at: M(e * X, 0, 0, 0, 0.03 * e) });
    k.turn({ prof: [[0.42, 0.14], [0.42, 0.20], [0.395, 0.245], [0.33, 0.27], [0.2, 0.275]].map(([r, y]) => [r * s * F, y * s]), seg: 28, colour: 0x9a948a, kind: STONE, gone: 0.5, at: M(e * X, 0, 0) });
    const ys = []; for (let i = 0, n = 22; i <= n; i++) ys.push(0.26 * s + (yS - 0.26 * s) * i / n); const rad = (y) => r0 + (r1 - r0) * pow(y / yS, 1.25);
    k.turn({ prof: ys.map(y => [rad(y), y]), seg: 32, colour: red, at, rough: 0.006, shade: (y) => 1 - 0.34 * exp(-(yR - y) / (0.16 * s)) - 0.22 * exp(-abs(y - yN + 0.16 * s) / (0.10 * s)),
      // (weather comes from outside: that side has lost most, in long patches; under the beams hardly any)
      gone: (y, a) => peel * (0.15 + 2.1 * pow(0.5 + 0.5 * cos(a - (e > 0 ? 0 : PI) - 0.35 * e), 2) * sst(0.25, 0.75, k.slow(y / s * 0.8 + hum + cos(a) * 0.7)) + 0.9 * exp(-max(0, y - b - 0.26 * s) / (0.30 * s))) - 0.10 * exp(-(yR - y) / (0.3 * s)) });
    if (band) { const o = 0.016 * s, w = (y, h, d) => [[rad(y) + o, y], [rad(y) + o + d * 0.75, y + 0.004 * s], [rad(y) + o + d, y + h * 0.28], [rad(y) + o + d, y + h * 0.72], [rad(y) + o + d * 0.75, y + h - 0.004 * s], [rad(y) + o, y + h]];
      k.turn({ prof: [[rad(0.27 * s) + o, 0.27 * s], [rad(0.5 * s) + o, 0.5 * s], [rad(0.7 * s) + o, 0.7 * s], [rad(b) + o, b], [rad(b) - 0.01 * s, b + 0.012 * s]], seg: 32, colour: black, at, gone: (y, a) => peel * (0.5 + 0.7 * k.slow(y * 3 + hum * 2 + a)) + 0.2 * peel * exp(-(y - 0.27 * s) / (0.12 * s)) });
      for (const [y, h] of [[0.29 * s, 0.075 * s], [b - 0.095 * s, 0.085 * s]]) { k.turn({ prof: w(y, h, 0.014 * s), seg: 32, colour: iron, kind: IRON, gone: 0.9, at, fit: false }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + 0.2, q = rad(y) + o + 0.013 * s; k.turn({ prof: dome(0.017 * s, 0.012 * s), seg: 8, colour: 0x4a4542, kind: IRON, gone: 0.4, fit: false, at: at.clone().multiply(M(cos(a) * q, y + h / 2, sin(a) * q, PI / 2, PI / 2 - a)) }); } } }
    // the ring the beams lie on
    k.turn({ prof: [[r1 * 0.9, yR - 0.012 * s], [r1 + 0.075 * s, yR], [r1 + 0.10 * s, yR + 0.025 * s], [r1 + 0.10 * s, yS - 0.03 * s], [r1 + 0.085 * s, yS - 0.006 * s], [r1 * 0.5, yS]], seg: 32, colour: dark ? black : red, gone: peel * 0.8, at });
    // the wedges that hold the tie beam, one on either side of the post; a cover over the nail
    for (const f of [-1, 1]) k.beam({ L: 0.34 * s, shape: [[0, -0.062 * s * thick], [0, 0.062 * s * thick], [0.085 * s, 0.062 * s * thick], [0.085 * s, -0.062 * s * thick]], round: 0.008 * s, colour: red, gone: peel * 1.25, endGone: 0.7, bend: (t) => ({ y: 0, s: 1 - 0.32 * t * f }), at: M(e * xAt(yN) + f * (rad(yN) + 0.145 * s), yN + 0.155 * s * thick, 0) });
    for (const z of [-1, 1]) k.turn({ prof: [[0.078 * s, 0], [0.078 * s, 0.008 * s], [0.06 * s, 0.014 * s], ...dome(0.036 * s, 0.026 * s).map(([a, b]) => [a, b + 0.014 * s])], seg: 18, colour: 0x3b3634, kind: IRON, gone: 0.8, fit: false, at: M(e * xAt(yN), yN, z * (rad(yN) - 0.006 * s), z * PI / 2) }); }
  // ---- the beams
  // (most along the edges and on top, where water stands)
  const worn = (off, more = 0) => (t, up, edge) => peel * (0.10 + 1.0 * sst(0.3, 0.8, k.slow(t * 3.4 + off)) + (edge ? 1.5 : 0) + (up > 0.5 ? 1.6 : up < -0.5 ? -0.4 : 0) + 0.8 * pow(abs(t), 6)) + more;
  k.beam({ L: 2 * xAt(yN) + 1.36 * s, shape: rect(0.31 * s * thick, 0.165 * s * thick), round: 0.013 * s, steps: 16, colour: red, gone: worn(3), endGone: 0.35 + 0.5 * peel, at: M(0, yN, 0), shade: (t) => 1 - 0.2 * exp(-abs(abs(t) * (xAt(yN) + 0.68 * s) - xAt(yN)) / (0.26 * s)) });
  k.beam({ L: LS, shape: rect(hS, 0.33 * s * thick, hS / 2), round: 0.016 * s, steps: 32, colour: red, gone: worn(17), endGone: 0.3 + 0.5 * peel, cut: 0.22, bend: (t) => ({ y: rise(t * LS / 2), s: 1 + 0.08 * t * t }), at: M(0, yS, 0), shade: (t, up) => up < -0.5 ? 0.78 : 1 });
  const wd = (P) => P.map(([y, z]) => [y, z * thick]), cs = wd([[0, -0.20 * s], [0.185 * s, -0.255 * s], [0.225 * s, -0.255 * s], [0.225 * s, 0.255 * s], [0.185 * s, 0.255 * s], [0, 0.20 * s]]), roof = (o) => wd([[0.205 * s - o, -0.285 * s - o], [0.24 * s, -0.292 * s - o], [0.375 * s + o, 0], [0.24 * s, 0.292 * s + o], [0.205 * s - o, 0.285 * s + o]]), bk = (t) => ({ y: hS * 0.08 * t * t + rise(t * LK / 2), s: 1 + 0.24 * pow(abs(t), 3) });
  k.beam({ L: LK, shape: cs, round: 0.012 * s, steps: 32, colour: dark ? black : red, gone: worn(29), endGone: 0.35 + 0.4 * peel, cut: 0.26, bend: bk, at: M(0, yS + hS - 0.004 * s, 0), shade: (t, up) => up < -0.5 ? 0.8 : 1 });
  k.beam({ L: LK + 0.05 * s, shape: roof(0), round: 0.009 * s, steps: 32, colour: dark ? 0x37312f : 0x6a5f55, kind: dark ? IRON : PAINTED, gone: dark ? 0.55 : 0.86, endGone: 0.9, cut: 0.26, bend: bk, at: M(0, yS + hS - 0.004 * s, 0) });
  if (dark) { const n = 2 * Math.round(LK / (0.92 * s) / 2) + 1; for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) / ((n - 1) / 2) * 0.93, b = bk(t), x = t * LK / 2, sl = (bk(t + 0.01).y - bk(t - 0.01).y) / (0.01 * LK); k.beam({ L: 0.034 * s, shape: roof(0.011 * s).map(([y, z]) => [0.205 * s + (y - 0.205 * s) * b.s, z * (1 + (b.s - 1) * 0.5)]), round: 0.006 * s, colour: 0x3d3633, kind: IRON, gone: 0.8, at: M(x, yS + hS - 0.004 * s + b.y, 0, 0, 0, Math.atan(sl)) }); } }
  // ---- the strut in the middle, and the board on it
  const y0 = yN + 0.155 * s * thick, y1 = yS; k.beam({ L: y1 - y0, shape: rect(0.25 * s, 0.15 * s), round: 0.01 * s, steps: 4, colour: red, gone: worn(41), ends: false, at: M(0, (y0 + y1) / 2, 0).multiply(UP), shade: (t) => 1 - 0.25 * pow(max(0, t), 3) });
  const h = 0.74 * s, w = 0.46 * s, B = M(0, (y0 + y1) / 2 + 0.035 * s, 0.165 * s * thick, 0.13), on = (m) => B.clone().multiply(m), fr = [[0, 0], [0.075 * s, 0.045 * s], [0.092 * s, 0.075 * s], [0.080 * s, 0.092 * s], [0.0, 0.03 * s]];
  k.beam({ L: h, shape: rect(w, 0.03 * s), round: 0.006 * s, colour: 0x3a302c, gone: 0.35 + 0.4 * peel, at: on(UP.clone()) });
  for (const e of [-1, 1]) { const mitre = (l) => ({ L: l + 0.03 * s, shape: fr.map(([y, z]) => [y, z]), round: 0.006 * s, steps: 2, cut: 0.62, colour: 0x7c2a1c, gone: peel * 1.05, endGone: 0.6 });
    k.beam({ ...mitre(w), at: on(M(0, e * h / 2, 0, 0, 0, 0)).multiply(e > 0 ? M(0, 0, 0) : new THREE.Matrix4().makeScale(1, -1, 1)) });
    k.beam({ ...mitre(h), at: on(M(e * w / 2, 0, 0, 0, 0, -e * PI / 2)) });
    k.beam({ L: 0.30 * s, shape: rect(0.018 * s, 0.018 * s), round: 0.004 * s, colour: iron, kind: IRON, gone: 0.6, at: M(e * 0.13 * s, y1 - 0.015 * s, 0.17 * s * thick).multiply(UP) }); }
  G.add(k.mesh('old gate', glow));
  { const P = plate(text, ink, k.r), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: P, roughness: 0.85, emissive: 0xffffff, emissiveMap: P, emissiveIntensity: glow * 0.8 })); m.applyMatrix4(on(M(0, 0, 0.0165 * s))); m.receiveShadow = true; m.name = 'board'; G.add(m); }
  G.name = 'old gate'; G.userData.hangs = 'on its posts'; return G;
}
const dome = (r, h) => [0, 0.25, 0.5, 0.75, 1].map(t => [r * cos(t * PI / 2), h * sin(t * PI / 2)]);
