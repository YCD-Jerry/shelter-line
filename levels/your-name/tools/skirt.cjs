#!/usr/bin/env node
// The pleated skirt (shared/places/pleats.js) on a figure with a skeleton (rig.js): does a leg come through it, does a hand sink into it,
// do two pleats change places, does the cloth tremble? And pictures of it. Needs a server for the repository:  python3 -m http.server 8765
//
//   node skirt.cjs check [--figure places/mannequin.js:MANNEQUIN] [--only run,stairs]
//        every movement for four seconds, picture by picture, and entered from nowhere at twenty moments. One line each; ends with 1 if something is wrong
//   node skirt.cjs look out.jpg [--figure ...] [--do run] [--at 8,8.2,8.4,8.6] [--from 75,8] [--cell 420x520] [--cols 4]
//        what it does at which beats, from where: azimuth (0 the front, 90 its left side), height in degrees. Several: --from "75,8 180,8"
//   both: [--url http://localhost:8765/levels/your-name/]
//         [--figure places/duo.js:figure:her,uniform]  a figure made by a function: what it is called with, after a second colon
const fs = require('fs'), path = require('path'), { flags, launch } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const f = flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', figure: 'places/mannequin.js:MANNEQUIN', do: 'run', at: '8,8.2,8.4,8.6', from: '75,8', cell: '420x520', cols: '4' }), [job, out] = f._;

const PAGE = `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0}canvas{display:block}</style><script type="importmap">{ "imports": { "three": "../shared/vendor/three.module.min.js", "models/": "../shared/models/", "engine/": "../shared/engine/", "places/": "../shared/places/" } }</script><body>`;

// ---------------------------------------------------------------- in the page
const inPage = async (figure) => {
  const THREE = window.THREE = await import('three'), { alive } = await import('places/rig.js'), [file, name, given] = figure.split(':'), made = (await import(file))[name], who = given === undefined ? made : made?.(...given.split(',')), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, abs, hypot, max, min, PI } = Math, FPS = 30, BEAT = 0.6;
  if (!who) throw new Error(`no ${name} in ${file}`); if (!who.skirt) throw new Error(`${name} wears no pleated skirt (FIGURE.skirt)`);
  const D = who.D, base = who.poses.stand, up = (s, a, b) => ({ t: [s * 0.03, -cos(a), sin(a)], s: [s * 0.01, -cos(a - b), sin(a - b)], toe: 0.1 });
  const her = { ...who, id: who.id + ' in the skirt check', poses: { ...who.poses, stepL: { ...base, lean: 0.16, legL: up(1, 1.15, 1.25), legR: up(-1, -0.05, 0.05) }, stepR: { ...base, lean: 0.16, legR: up(-1, 1.15, 1.25), legL: up(1, -0.05, 0.05) }, wide: { ...base, legL: { t: [0.62, -1, 0.1], s: [0.5, -1, 0], toe: 0.4 }, legR: { t: [-0.62, -1, 0.1], s: [-0.5, -1, 0], toe: 0.4 } }, bow: { ...base, tip: 0.5, lean: 0.7 } } };
  const part = (b, a, l) => min(1, max(0, (b - a) / l)), stairs = (n) => Array.from({ length: 18 }, (_, i) => [i * n, i % 2 ? 'stepL' : 'stepR', { over: n * 0.9 }]);
  // [what it does, how it is turned at a beat, the wind]
  const DO = window.DO = {
    stand: [[[0, 'stand']]], walk: [[[0, 'walk']]], stroll: [[[0, 'stroll']]], jog: [[[0, 'jog']]], sprint: [[[0, 'sprint']]], run: [[[0, 'run']]], fastrun: [[[0, 'run', { turns: 1, wind: [0, 0, -0.08] }]]], runstop: [[[0, 'run'], [9, 'stand', { over: 0.8 }]]], fastjog: [[[0, 'jog', { turns: 1, wind: [0, 0, -0.08] }]]], fastsprint: [[[0, 'sprint', { turns: 1, wind: [0, 0, -0.1] }]]],
    start: [[[0, 'stand'], [9, 'sprint', { over: 0.6 }]]], stop: [[[0, 'sprint'], [9, 'stand', { over: 0.8 }]]], stairs: [stairs(1)], quickstairs: [stairs(0.5)], wide: [[[0, 'stand'], [9, 'wide']]], bow: [[[0, 'stand'], [9, 'bow']]],
    turn: [[[0, 'stand']], (b) => PI * part(b, 9, 0.7)], runturn: [[[0, 'sprint']], (b) => PI / 2 * part(b, 9, 0.4)], spin: [[[0, 'stand']], (b) => max(0, b - 8.5) * 5.4], gale: [[[0, 'stand']], null, [7, 0, 5]], tailwind: [[[0, 'walk']], null, [0, 2.5, 9]] };
  const make = window.make = (what) => { const [live, turn, wind] = DO[what] || (() => { throw new Error(`it can't ${what}. There are: ${Object.keys(DO).join(' ')}`); })(), o = alive(her, { live, wind }); return { o, play: (b) => { if (turn) o.rotation.y = turn(b); o.userData.play(b); } }; };

  // the corners of the drawn legs and of what is worn under the skirt, where the bones have carried them
  const M = new THREE.Matrix4(), t = V(), corners = (o) => { const m = o.children[0], g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, E = m.skeleton.boneMatrices, names = g.userData.rig.names;
    const mine = o.userData.under ||= (() => { const L = []; for (let i = 0; i < P.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; const n = names[I.getComponent(i, k)]; if (/^(thigh|shin)/.test(n) || (n === 'pel' && P.getY(i) < D.waist - 0.05)) L.push([i, n]); } return L; })();
    return mine.map(([i, n]) => { const r = V(), v = V().fromBufferAttribute(P, i); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) r.addScaledVector(t.copy(v).applyMatrix4(M.fromArray(E, I.getComponent(i, k) * 16)), w); } return [r, n]; }); };
  // where a way from A along d meets a triangle (a share of d), or -1
  const meets = (A, d, P, a, b, c) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], px = d.y * wz - d.z * wy, py = d.z * wx - d.x * wz, pz = d.x * wy - d.y * wx, det = ux * px + uy * py + uz * pz; if (abs(det) < 1e-14) return -1; const x = A.x - P[a], y = A.y - P[a + 1], z = A.z - P[a + 2], u = (x * px + y * py + z * pz) / det; if (u < 0 || u > 1) return -1; const qx = y * uz - z * uy, qy = z * ux - x * uz, qz = x * uy - y * ux, v = (d.x * qx + d.y * qy + d.z * qz) / det; return v < 0 || u + v > 1 ? -1 : (wx * qx + wy * qy + wz * qz) / det; };
  const cloth = (o) => o.getObjectByName('skirt').children[0].geometry, SEEN = (g) => g.index.count - 40 * 4 * 6;        // (without the waistband, which comes last)
  // how far a corner stands out through the cloth, seen from the middle of its limb; and whether that middle itself goes through
  const through = (o) => { const g = cloth(o), P = g.attributes.position.array, T = g.index.array, n = SEEN(g), at = (n, ...l) => o.userData.at(n, V(), ...l), keep = o.rotation.y; o.rotation.y = 0; o.updateMatrixWorld(true);
    const J = Object.fromEntries(['L', 'R'].map(k => [k, ['thigh', 'shin', 'foot'].map(n => at(n + k))])), pel = at('pel'), axis = at('pel', 0, 1, 0).sub(pel), box = []; for (let i = 0; i < n; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3; box.push([min(P[a + 1], P[b + 1], P[c + 1]), max(P[a + 1], P[b + 1], P[c + 1]), a, b, c]); }
    let worst = 0, where = null, middle = false; for (const [p, n] of corners(o)) { let A; if (n === 'pel') A = pel.clone().addScaledVector(axis, t.copy(p).sub(pel).dot(axis)); else { const j = J[n.at(-1)], i = n.startsWith('thigh') ? 0 : 1, d = j[i + 1].clone().sub(j[i]); A = j[i].clone().addScaledVector(d, min(1, max(0, t.copy(p).sub(j[i]).dot(d) / d.lengthSq()))); } const d = p.clone().sub(A), lo = min(A.y, p.y), hi = max(A.y, p.y); let first = 1; for (const [y0, y1, a, b, c] of box) { if (y0 > hi || y1 < lo) continue; const s = meets(A, d, P, a, b, c); if (s > 0.05 && s < first) first = s; } const l = d.length() * (1 - first); if (l > worst) { worst = l; where = `${n} at ${p.toArray().map(v => v.toFixed(2))}`; } }
    for (const j of Object.values(J)) for (const i of [0, 1]) { const d = j[i + 1].clone().sub(j[i]); for (const [, , a, b, c] of box) { const s = meets(j[i], d, P, a, b, c); if (s > 0.02 && s < 1) middle = true; } } o.rotation.y = keep; return [worst, where, middle]; };
  // how deep the deepest joint of a hand is inside the cloth, seen from the axis of the hips
  const FINGERS = ['L', 'R'].flatMap(k => ['hand' + k, ...[0, 1, 2, 3].flatMap(i => [0, 1, 2].map(j => `finger${k}${i}${j}`))]);
  const sunk = (o) => { const g = cloth(o), P = g.attributes.position.array, T = g.index.array, n = SEEN(g), keep = o.rotation.y; o.rotation.y = 0; o.updateMatrixWorld(true); const pel = o.userData.at('pel', V()), axis = o.userData.at('pel', V(), 0, 1, 0).sub(pel).normalize(); let deep = 0;
    for (const f of FINGERS) { const p = o.userData.at(f, V()), A = pel.clone().addScaledVector(axis, t.copy(p).sub(pel).dot(axis)), l = p.distanceTo(A), d = p.sub(A).multiplyScalar(0.7 / l), lo = min(A.y, A.y + d.y), hi = max(A.y, A.y + d.y); for (let i = 0; i < n; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3; if (min(P[a + 1], P[b + 1], P[c + 1]) > hi || max(P[a + 1], P[b + 1], P[c + 1]) < lo) continue; const s = meets(A, d, P, a, b, c) * 0.7; if (s - l > deep) deep = s - l; } } o.rotation.y = keep; return deep; };
  // the outer edges of the pleats, as they are drawn: 24 of them, 15 places from the waist to the hem
  const N = her.skirt.n || 24, R = 15, edge = (P, k, r) => { const c = (((k + N) % N * R + r) * 7 + 4) * 3; return V(P[c], P[c + 1], P[c + 2]); };

  window.check = (what) => { const { o, play } = make(what), P = cloth(o).attributes.position.array, r = { pictures: 0, out: 0, worst: 0, where: '', middle: 0, order: 0, tremble: 0, high: 0, entered: 0, hand: 0, deep: 0 }, legs = () => { const [w, at, m] = through(o); if (w > 0.0005) r.out++; if (w > r.worst) { r.worst = w; r.where = at; } if (m) r.middle++; return w > 0.0005 || m; }, H = [];
    for (let i = 0; i <= 4 * 60; i++) { play(8 + i / 60 / BEAT); const E = []; for (const j of [4, 8, 14]) for (let k = 0; k < N; k++) { E.push(edge(P, k, j)); if (edge(P, k + 1, j).sub(edge(P, k, j)).dot(edge(P, k + 2, j).sub(edge(P, k - 1, j))) <= 0) r.order++; r.high = max(r.high, j === 14 ? E.at(-1).y : 0); } H.push(E); if (H.length > 4) H.shift();
      // trembling: turned back twice within three pictures, by more than half a millimetre each time
      if (H.length === 4) for (let k = 0; k < E.length; k++) { const v = [0, 1, 2].map(q => H[q + 1][k].clone().sub(H[q][k])); if (v[0].dot(v[1]) < 0 && v[1].dot(v[2]) < 0 && min(...v.map(q => q.length())) > 0.0005) r.tremble++; }
      if (i % (60 / FPS) === 0) { r.pictures++; legs(); const d = sunk(o); if (d > 0) r.hand++; r.deep = max(r.deep, d); } }
    for (let i = 0; i < 20; i++) { play(-9); play(8 + i * 0.317); if (legs()) r.entered++; } return r; };

  window.look = ({ what, at, from, w, h, cols }) => { const G = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), rows = Math.ceil(at.length * from.length / cols); G.setSize(w * cols, h * rows); G.setScissorTest(true); G.shadowMap.enabled = true; G.toneMapping = THREE.ACESFilmicToneMapping;
    from.forEach(([az, el, dist = 5.4], i) => { const { o, play } = make(what), s = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff2d8, 3.6), cam = new THREE.PerspectiveCamera(22, w / h, 0.05, 60), a = az * PI / 180, e = el * PI / 180, floor = new THREE.Mesh(new THREE.CircleGeometry(9, 40).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa884, roughness: 1 })); s.background = new THREE.Color(0xb4d2e8); floor.receiveShadow = true; sun.position.set(3, 5, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 }); sun.shadow.normalBias = 0.02; s.add(o, sun, floor, new THREE.HemisphereLight(0x9cc4fa, 0x6f8a54, 1.3)); cam.position.set(sin(a) * cos(e) * dist, 0.8 + sin(e) * dist, cos(a) * cos(e) * dist); cam.lookAt(0, 0.8, 0);
      for (let b = at[0] - 3; b < at[0]; b += 1 / 36) play(b); at.forEach((b, k) => { play(b); const n = i * at.length + k; G.setViewport(n % cols * w, (rows - 1 - Math.floor(n / cols)) * h, w, h); G.setScissor(n % cols * w, (rows - 1 - Math.floor(n / cols)) * h, w, h); G.render(s, cam); }); }); return G.domElement.toDataURL('image/jpeg', 0.92); };
  return Object.keys(DO);
};

// ----------------------------------------------------------------
(async () => {
  if (!['check', 'look'].includes(job) || (job === 'look' && !out)) { const L = fs.readFileSync(__filename, 'utf8').split('\n').slice(1); console.error(L.slice(0, L.findIndex(l => !l.startsWith('//'))).join('\n')); process.exit(2); }
  const b = await launch(), at = new URL('tools/skirt.html', f.url).href, open = async () => { const p = await b.newPage(); await p.route(at, r => r.fulfill({ contentType: 'text/html', body: PAGE })); await p.goto(at); return [p, await p.evaluate(inPage, f.figure)]; };
  if (job === 'look') { const [p] = await open(), [w, h] = f.cell.split('x').map(Number), url = await p.evaluate(o => window.look(o), { what: f.do, at: f.at.split(',').map(Number), from: f.from.trim().split(/\s+/).map(s => s.split(',').map(Number)), w, h, cols: +f.cols }); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); return; }
  const [first, all] = await open(), list = f.only ? f.only.split(',') : all, jobs = [...list], R = {}; let wrong = 0;
  await Promise.all([first, null, null].slice(0, jobs.length).map(async (p) => { p ||= (await open())[0]; for (let w; (w = jobs.shift());) R[w] = await p.evaluate(w => window.check(w), w); })); await b.close();
  for (const w of list) { const r = R[w], bad = r.out || r.middle || r.order; if (bad) wrong++; console.log(`${bad ? 'WRONG' : 'ok   '} ${w.padEnd(11)} a leg stands out in ${r.out} of ${r.pictures + 20} pictures, at most ${(r.worst * 1000).toFixed(1)} mm${r.worst > 0.0005 ? ' (' + r.where + ')' : ''}; pleats out of order ${r.order}; trembling ${r.tremble}; hem at most ${r.high.toFixed(2)} m high; a hand in the cloth in ${r.hand}${r.hand ? `, at most ${(r.deep * 1000).toFixed(0)} mm` : ''}`); }
  process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(String(e.message).slice(0, 900)); process.exit(1); });
