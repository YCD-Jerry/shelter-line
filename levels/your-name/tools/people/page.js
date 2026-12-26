// The page behind people.cjs: the passers-by (shared/places/folk*.js) by themselves, outside any chapter.
//   look(list, { cols, w, h, sun, bg })      each in a cell of his own, drawn with the game's own shader and shadow
//   seen(who, move, lod, times)              how much of what ought to be covered by clothes shows while he moves, in cm2
import * as THREE from 'three';
import { Figure, head, SLOT, KIT } from 'places/folkbody.js';
import { WEAR, figure } from 'places/folkwear.js';
import { rig, MOVES, joined, passing, under } from 'places/folkrig.js';
import { paint, NOW, HUES, HANG0, AIR } from 'places/folkpaint.js';
import { moved } from 'places/folk.js';
import { SKY } from 'engine/skies.js';
import { LOOK } from 'engine/look.js';

const { PI, sin, cos, abs, hypot, floor, min, max } = Math, RAD = PI / 180;
// (some ways of moving are only made when somebody needs them: 'walk hand L 1.16', 'talk under B')
const made = (m) => { if (!MOVES[m]) { if (/^pass [LR] \d$/.test(m)) return passing(m[5], +m[7]); const [, base, hold] = m.match(/^(.*) under (\w+)$/) || [], [b, how, side, per] = m.split(' '); if (base) under(base, hold); else joined(b, how, side, +per || 0); } return m; };
window.LISTS = { who: Object.keys(WEAR), moves: Object.keys(MOVES), kits: Object.keys(KIT) };

// ---------------------------------------------------------------- to look at them
// what a movement needs to stand or sit on: [colour, across, high, deep, x, y, z]
const CHAIR = [['#4a7a5a', 1.1, 0.42, 0.47, 0, 0.21, -0.255], ['#4a7a5a', 1.1, 0.50, 0.10, 0, 0.62, -0.52]], STOOL = [['#c49a6a', 0.42, 0.02, 0.40, 0, 0.41, -0.25], ['#c49a6a', 0.42, 0.20, 0.02, 0, 0.72, -0.46]];
const SETS = [[/^(sit|rest|doze|read)$/, CHAIR], [/^(write|chin|chinR|attend)$/, [...STOOL, ['#d2a878', 0.65, 0.02, 0.45, 0, 0.69, 0.28]]], [/^(chat|hear|sip|wine|dine|glee|gleeM)$/, [...STOOL, ['#ece6da', 0.60, 0.022, 0.60, 0, 0.689, 0.40]]], [/^(plate|stir)$/, [['#bfc5cc', 1.0, 0.90, 0.50, 0, 0.45, 0.42]]], [/^(board|toBoard|toClass)$/, [['#2f5a48', 3.4, 1.2, 0.03, 0, 1.50, 0.515]]]];
window.look = (list, { cols = 7, w = 270, h = 440, sun = [-50, 40], bg = '#a9c3d8' } = {}) => {
  const rows = Math.ceil(list.length / cols), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), errors = []; R.setPixelRatio(1); R.setSize(w * min(cols, list.length), h * rows); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.setScissorTest(true); SKY.t.value = 0;
  R.debug.onShaderError = (gl, p, v, f) => errors.push((gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f)).slice(0, 900));
  list.forEach((o, i) => {
    const s = new THREE.Scene(), light = new THREE.DirectionalLight(0xfff2d8, 3.6), [az, el] = sun.map(v => v * RAD); s.background = new THREE.Color(bg); s.add(new THREE.HemisphereLight(0x9cc4fa, 0x8f8a84, 1.3), light, light.target); light.target.position.set(0, 0.9, 0); light.position.set(sin(az) * cos(el) * 6, sin(el) * 6 + 0.9, cos(az) * cos(el) * 6); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.normalBias = 0.02; Object.assign(light.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.1, far: 14 });
    const thing = (g, c) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.receiveShadow = true; s.add(m); return m; }; thing(new THREE.CircleGeometry(9, 40).rotateX(-PI / 2), '#9a9c9e');
    for (const [c, x, y, z, ...at] of SETS.find(([k]) => k.test(o.move))?.[1] || []) { const m = thing(new THREE.BoxGeometry(x, y, z), c); m.position.set(...at); m.castShadow = true; }
    // umbrella=navy,A,2: its colour (HUES), how he holds it (under in folkrig.js), how much snow lies on it (0..3).  walk_hand_L_1.16: together with somebody, as joined() in folkrig.js has it
    const U = (o.kits || []).find(k => /^umbrella/.test(k)), [hue = 'navy', hold = 'A', snow = 0] = (U?.split('=')[1] || '').split(',').filter(Boolean), roof = U ? { hue: Object.keys(HUES).indexOf(hue), hold, snow: +snow } : null; made(o.move);
    // the wind (engine/look.js): how strong, where to (degrees from his front), at which second. A strip: the same one, so many seconds later from cell to cell
    LOOK.uLkWindK.value = o.wind?.[0] || 0; LOOK.uLkWind.value.set(sin((o.wind?.[1] ?? 180) * RAD), cos((o.wind?.[1] ?? 180) * RAD)); LOOK.uLkT.value = (o.wind?.[2] || 0) + (o.later || 0);
    const F = figure(o.who), kits = [...(o.kits || []).filter(k => k !== U).map(k => KIT[k]), ...(U ? [KIT.umbrella, hue === 'clear' ? KIT.film : KIT.canopy] : [])], name = moved({ who: o.who, move: o.move, kits, roof }), mv = F.R.move(name), mat = paint(F.R), C = F.cut([1 + (o.cut || 0), ...kits.filter(k => !(U && k === KIT.film))]), L = C.lods[o.lod || 0], rgb = (c) => new THREE.Color(c).toArray();
    // (his own phase, so that he is at the moment asked for: at = 0..1 of one round)
    const ph = ((((o.later !== undefined ? o.later / mv.secs : o.at || 0) + 0.01 / mv.n - NOW.value / mv.secs) % 1 + 1) % 1) / 7.3, on = [1 + (o.cut || 0), ...kits].reduce((a, k) => a + (1 << (k - 1)), 0);
    const inst = { iA: [...rgb(o.a || '#6f8fb8'), o.print || 0], iB: [...rgb(o.b || '#c98a3a'), 0], iH: [...rgb(o.hair || '#241c1c'), ph], iK: [(o.face ?? 4) + (roof ? 512 * roof.hue + 8192 * roof.snow : 0), o.leather ?? (/^gym/.test(o.who) ? 3 : 0), on, o.look || 0], iM: [mv.row, mv.n, 1 / mv.secs, new THREE.Color(o.trim || '#26304a').getHex()] };
    const V = U && hue === 'clear' ? F.cut([KIT.film], false) : null;
    for (const [normal, m, [from, count], index] of [[F.at.normal, mat.skin, L.skin, C.skin], [F.line, mat.edge, L.line, C.line], ...(V ? [[F.at.normal, mat.film, V.lods[1].skin, V.skin]] : [])]) { if (!count) continue; const g = new THREE.BufferGeometry(); for (const k in F.at) g.setAttribute(k, F.at[k]); g.setAttribute('normal', normal); g.setIndex(index); g.setDrawRange(from, count); for (const k in inst) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(inst[k]), 4)); const x = new THREE.InstancedMesh(g, m, 1); x.setMatrixAt(0, new THREE.Matrix4()); x.frustumCulled = false; if (m === mat.skin) { x.castShadow = true; x.customDepthMaterial = mat.depth; } s.add(x); }
    const tall = WEAR[o.who].size === 'K' ? 0.62 : 1, cam = new THREE.PerspectiveCamera(26, w / h, 0.05, 100), a = (o.az ?? 25) * RAD, e = (o.el ?? 38) * RAD, d = o.dist || 4.2 * tall, y = o.y ?? 0.87 * tall; cam.position.set(sin(a) * cos(e) * d, y + sin(e) * d, cos(a) * cos(e) * d); cam.lookAt(0, y, 0);
    const X = i % cols * w, Y = (rows - 1 - floor(i / cols)) * h; R.setViewport(X, Y, w, h); R.setScissor(X, Y, w, h); R.render(s, cam); });
  const url = R.domElement.toDataURL('image/jpeg', 0.92); R.dispose(); return { url, errors };
};

// ---------------------------------------------------------------- to measure them
const CLOTH = new Set([SLOT.a, SLOT.b, SLOT.white, SLOT.dark, SLOT.trim]), NAME = Object.fromEntries(Object.entries(SLOT).map(([k, v]) => [v, k])), BUILT = new Map();
// an outfit as plain triangles, and for each point which piece of clothing it belongs to (T: clothes and body, H: head)
function build(who, lod) {
  if (BUILT.has(who + lod)) return BUILT.get(who + lod);
  const { size, make } = WEAR[who], b = new Figure(size, lod), at = head(b, { bald: false }), pieces = [], sheet = b.sheet;
  b.sheet = function (...a) { const from = this.P.length / 3, r = sheet.apply(this, a); pieces.push({ from, by: new Error().stack.split('\n').slice(2, 5).map(l => l.match(/at (\S+)/)?.[1]?.replace(/.*\//, '')).find(n => n && !/^(Object|Array)/.test(n)) || '' }); return r; };
  make(b, at); const n = b.P.length / 3, of = new Int32Array(n).fill(-1); pieces.forEach((p, k) => of.fill(k, p.from, pieces[k + 1]?.from ?? n));
  const all = []; for (const L of [b.I, b.J]) for (let i = 0; i < L.length; i += 3) all.push([L[i], L[i + 1], L[i + 2]]); const own = all.filter(t => !(b.A[t[0] * 4 + 1] & 31));              // (nothing he carries, and no hair)
  const f = { b, n, of, pieces, T: own.filter(t => of[t[0]] >= 0 && !t.some(i => b.A[i * 4 + 2] === 0)), H: own.filter(t => of[t[0]] < 0), slot: (t) => b.A[t[0] * 4] }; BUILT.set(who + lod, f); return f;      // (what is folded in at a hem is left out)
}
function pose({ b, n }, M) { const O = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const [x, y, z] = [b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]]; for (let k = 0; k < 4; k++) { const w = b.W[i * 4 + k] / 255; if (!w) continue; const o = b.B[i * 4 + k] * 12; for (let c = 0; c < 3; c++) O[i * 3 + c] += w * (M[o + c * 4] * x + M[o + c * 4 + 1] * y + M[o + c * 4 + 2] * z + M[o + c * 4 + 3]); } } return O; }
// the wind in it, as the card has it (folkpaint.js, fkBlow): g how strong, to: degrees from his front
function blown({ b, n }, M, O, g, to) {
  const d = [sin(to * RAD), 0, cos(to * RAD)]; for (let i = 0; i < n; i++) { let h = 0; const m = new Float32Array(12); for (let k = 0; k < 4; k++) { const w = b.W[i * 4 + k] / 255; if (!w) continue; const j = b.B[i * 4 + k], q = j - HANG0; for (let c = 0; c < 12; c++) m[c] += w * M[j * 12 + c]; if (q >= 0) h += w * (q < 36 ? (0.10 + 0.45 * (q % 3)) * (q < 24 ? AIR.hem : 1) : (0.25 + 0.55 * (q % 2)) * (q > 39 && q < 44 ? AIR.bag : 1)); } if (h < 0.02) continue;
    const x = b.P[i * 3], z = b.P[i * 3 + 2] + 0.011, l = hypot(x, z) || 1, o = [0, 1, 2].map(r => (m[r * 4] * x + m[r * 4 + 2] * z) / l), k = AIR.reach * h * g, a = d.map(v => v * k), in_ = min(0, a[0] * o[0] + a[1] * o[1] + a[2] * o[2]) * 0.9; for (let r = 0; r < 3; r++) O[i * 3 + r] += a[r] - o[r] * in_; }
  return O;
}
const flat = (P, t) => { const [A, B, C] = t.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), u = B.map((v, k) => v - A[k]), v = C.map((c, k) => c - A[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1; return { A, u, v, n: n.map(x => x / l), area: l / 2, c: A.map((a, k) => a + (u[k] + v[k]) / 3) }; };
// how far along the line o + t d it goes through the triangle
const through = ({ A, u, v }, o, d) => { const p = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], det = u[0] * p[0] + u[1] * p[1] + u[2] * p[2]; if (abs(det) < 1e-12) return null; const t = o.map((x, k) => x - A[k]), a = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det; if (a < -1e-6 || a > 1 + 1e-6) return null; const q = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], b = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; return b < -1e-6 || a + b > 1 + 1e-6 ? null : (v[0] * q[0] + v[1] * q[1] + v[2] * q[2]) / det; };
// pictures without light: every triangle in a colour that says which it is
const VW = 128, VH = 256, TALL = 1.95, CM2 = (TALL / VH) ** 2 * 1e4, PLAIN = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec3 says; varying vec3 v; void main() { v = says; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 v; void main() { gl_FragColor = vec4(v, 1.0); }' }); let RR = null;
const shown = (T, says) => { const g = new THREE.BufferGeometry(), id = new Float32Array(T.length * 9); T.forEach((t, i) => { const c = says(t, i); for (let k = 0; k < 9; k++) id[i * 9 + k] = c[k % 3] / 255; }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T.length * 9), 3)); g.setAttribute('says', new THREE.BufferAttribute(id, 3)); const m = new THREE.Mesh(g, PLAIN), s = new THREE.Scene(); m.frustumCulled = false; s.background = new THREE.Color(0, 0, 0); s.add(m); return { s, put: (P) => { let o = 0; for (const t of T) for (const i of t) for (let k = 0; k < 3; k++) g.attributes.position.array[o++] = P[i * 3 + k]; g.attributes.position.needsUpdate = true; } }; };
const PX = new Uint8Array(VW * 8 * VH * 4);
function eightSides(s, turned, up) {
  if (!RR) { RR = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); RR.setPixelRatio(1); RR.setSize(VW * 8, VH); RR.outputColorSpace = THREE.LinearSRGBColorSpace; RR.setScissorTest(true); }
  for (let v = 0; v < 8; v++) { const a = (v * 45 + turned) * RAD, e = up(v) * RAD, cam = new THREE.OrthographicCamera(-TALL / 4, TALL / 4, TALL / 2, -TALL / 2, 0.1, 10); cam.position.set(sin(a) * cos(e) * 4, 0.85 + sin(e) * 4, cos(a) * cos(e) * 4); cam.lookAt(0, 0.85, 0); RR.setViewport(v * VW, 0, VW, VH); RR.setScissor(v * VW, 0, VW, VH); RR.render(s, cam); }
  const gl = RR.getContext(); gl.readPixels(0, 0, VW * 8, VH, gl.RGBA, gl.UNSIGNED_BYTE, PX); return PX;
}
// which triangles are well covered as he stands with his arms down: cloth of another colour over them also a little to all four sides, and not to be seen from any of 24 directions
function covered(f) {
  if (f.hidden) return f.hidden; const R = f.T.map(t => flat(f.b.P, t)), by = new Map(), D = new Uint8Array(f.T.length); f.T.forEach((t, i) => { const k = f.of[t[0]]; if (!by.has(k)) by.set(k, []); by.get(k).push(i); });
  const sheets = [...by].filter(([, L]) => CLOTH.has(f.slot(f.T[L[0]])) && L.length >= 10).map(([k, L]) => ({ k, L, lo: [0, 1, 2].map(a => min(...L.flatMap(i => f.T[i].map(j => f.b.P[j * 3 + a])))), hi: [0, 1, 2].map(a => max(...L.flatMap(i => f.T[i].map(j => f.b.P[j * 3 + a])))) })), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  f.T.forEach((t, i) => { const { n, c, area } = R[i], mine = f.of[t[0]]; if (area < 2e-7) return; let best = 0.30, over = null;
    for (const s of sheets) { if (s.k === mine || n.some((v, a) => (v > 0 ? c[a] > s.hi[a] : c[a] < s.lo[a]))) continue; for (const j of s.L) { const d = through(R[j], c, n); if (d !== null && d > -0.0005 && d < best && dot(R[j].n, n) > 0.05) { best = d; over = s; } } } if (!over || f.slot(f.T[over.L[0]]) === f.slot(t)) return;
    const a = abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], x = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]], l = hypot(...x), X = x.map(v => v / l), Y = [n[1] * X[2] - n[2] * X[1], n[2] * X[0] - n[0] * X[2], n[0] * X[1] - n[1] * X[0]];
    D[i] = [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([p, q]) => { const d = n.map((v, k) => v + X[k] * p + Y[k] * q); return sheets.some(s => s.k !== mine && s.L.some(j => { const t = through(R[j], c, d); return t !== null && t > -0.0005 && t < 0.35; })); }) ? 1 : 0; });
  const v = shown([...f.T, ...f.H], (t, i) => [i + 1 & 255, i + 1 >> 8 & 255, i + 1 >> 16]); v.put(f.b.P); for (const el of [-20, 12, 45]) { const px = eightSides(v.s, el === 12 ? 0 : 22, () => el); for (let i = 0; i < px.length; i += 4) { const n = px[i] + (px[i + 1] << 8) + (px[i + 2] << 16); if (n && n <= D.length) D[n - 1] = 0; } }
  return f.hidden = D;
}
// wind: [how strong a gust, degrees, ...]: also in a wind to all these sides (one of them at each of the times)
window.seen = (who, move, lod = 0, times = 4, wind = null) => {
  const f = build(who, lod), D = covered(f), g = rig(WEAR[who].size), { n } = g.work(made(move)), out = new Map(), v = f.view ||= shown([...f.T, ...f.H], (t, i) => [f.of[t[0]] + 1, D[i] ? 255 : 0, max(0, min(255, (f.b.P[t[0] * 3 + 1] + f.b.P[t[1] * 3 + 1] + f.b.P[t[2] * 3 + 1]) / 6 * 255))]);
  for (let q = 0; q < times; q++) { const row = floor((q + 0.5) * n / times), C = new Map(); const M = g.at(move, row), P = pose(f, M); v.put(wind ? blown(f, M, P, wind[0], wind[1 + q % (wind.length - 1)]) : P); const px = eightSides(v.s, 0, (v) => v % 2 ? 38 : 12);
    for (let i = 0; i < px.length; i += 4) { if (px[i + 1] < 128 || !px[i]) continue; const k = (px[i] - 1) * 8 + floor(i / 4 % (VW * 8) / VW), c = C.get(k) || [0, 0]; c[0]++; c[1] += px[i + 2] / 255 * 2; C.set(k, c); }
    for (const [k, [m, y]] of C) { const p = f.pieces[k >> 3], key = `${p.by}:${NAME[f.b.A[p.from * 4]]}`, was = out.get(key); if (!was || m * CM2 > was.cm2) out.set(key, { piece: key, cm2: +(m * CM2).toFixed(1), row, side: (k & 7) * 45, y: +(y / m).toFixed(2) }); } }
  return [...out.values()].filter(o => o.cm2 >= 0.5).sort((a, b) => b.cm2 - a.cm2);
};
// where a simpler shape shows skin in the middle of cloth, and the finest does not: a corner of an arm that comes through its sleeve
window.bare = (who, move, lod, times = 4) => {
  const [F, f] = [0, lod].map(l => { const f = build(who, l); f.plain ||= shown([...f.T, ...f.H], (t, i) => [i >= f.T.length ? 200 : f.slot(t) === SLOT.skin ? 100 : 255, 0, max(0, min(255, (f.b.P[t[0] * 3 + 1] + f.b.P[t[1] * 3 + 1] + f.b.P[t[2] * 3 + 1]) / 6 * 255))]); return f; }), g = rig(WEAR[who].size), { n } = g.work(made(move)), out = new Map(), w = VW * 8, near = [-2, -1, 0, 1, 2];
  for (let q = 0; q < times; q++) { const row = floor((q + 0.5) * n / times), M = g.at(move, row), up = (v) => v % 2 ? 38 : 12; F.plain.put(pose(F, M)); const A = eightSides(F.plain.s, 0, up).slice(); f.plain.put(pose(f, M)); const B = eightSides(f.plain.s, 0, up);
    for (let y = 2; y < VH - 2; y++) for (let x = 2; x < w - 2; x++) { const i = (y * w + x) * 4; if (B[i] !== 100 || !near.every(a => near.every(b => A[i + (a * w + b) * 4] === 255))) continue; const k = floor(x / VW), c = out.get(k) || { cm2: 0, row, side: k * 45, y: 0, n: 0 }; if (c.row !== row) { if (c.cm2 > 2) continue; Object.assign(c, { cm2: 0, row, y: 0, n: 0 }); } c.cm2 += CM2; c.n++; c.y += B[i + 2] / 255 * 2; out.set(k, c); } }
  return [...out.values()].filter(o => o.cm2 >= 1.5).sort((a, b) => b.cm2 - a.cm2).map(o => ({ piece: 'bare', cm2: +o.cm2.toFixed(1), row: o.row, side: o.side, y: +(o.y / o.n).toFixed(2) }));
};
