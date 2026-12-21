// Three props rebuilt with care (2026-12-21; the game thread named them its weakest): the nursery's plush toys, the
// hangar's tool cart, and the sections of the pod's rocket. world.js keeps its makers (same sizes, same return) and
// calls these with its own helpers: K = { mesh(g, m, x, y, z, shadow), mat(colour, { r, m, e, ei, side }), rbox(w, h, d, bevel), tween }.
import * as THREE from 'three';

const G = new Map(), geo = (k, f) => { let g = G.get(k); if (!g) G.set(k, g = f()); return g; };
const sph = (s = 20) => geo('s' + s, () => new THREE.SphereGeometry(1, s, Math.round(s * 0.7)));
const cap = (R, L, s = 10) => geo(`cap${R},${L},${s}`, () => new THREE.CapsuleGeometry(R, L, 5, s));
const lathe = (k, pts, seg = 28) => geo('l' + k, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
const tor = (R, r, a = Math.PI * 2, rs = 8, ts = 28) => geo(`t${R},${r},${a},${rs},${ts}`, () => new THREE.TorusGeometry(R, r, rs, ts, a));
const cylg = (a, b, h, s = 16, open = false) => geo(`c${a},${b},${h},${s},${open}`, () => new THREE.CylinderGeometry(a, b, h, s, 1, open));
const A = (p, o, rx = 0, ry = 0, rz = 0) => { o.rotation.set(rx, ry, rz); p.add(o); return o; };
const put = (o, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { o.scale.set(sx, sy ?? sx, sz ?? sx); o.rotation.set(rx, ry, rz); return o; };

// ------------------------------------------------------------------------------------------------ plush toys
// Sitting soft toys about 1.3 tall: a pear of a body with a seam down the front, a big head, stubby arms, legs out
// in front with paler pads, glossy eyes with a glint, a ribbon. k: 0 bunny, 1 penguin, 2 duck.
export function buildPlush(r, K) {
  const { mesh, mat, tween } = K, g = new THREE.Group(), body = new THREE.Group(); g.add(body); const k = Math.floor(r() * 3);
  const C = [[0xf6eef0, 0xf7bfd0, 0xff8fb0], [0x3b4c70, 0xf7f3ec, 0xe0483e], [0xffd76a, 0xfff0b8, 0x4aa8d8]][k];
  const fur = mat(C[0], { r: 0.97 }), pale = mat(C[1], { r: 0.97 }), acc = mat(C[2], { r: 0.7 }), eye = mat(0x1e161c, { r: 0.15 }), glint = mat(0xffffff, { r: 0.2, e: 0xffffff, ei: 0.6 }), seam = mat(new THREE.Color(C[0]).multiplyScalar(0.8).getHex(), { r: 1 }), orange = mat(0xff9a3a, { r: 0.6 });
  const pear = lathe('plushBody', [[0, 0], [0.2, 0.01], [0.36, 0.1], [0.42, 0.26], [0.4, 0.44], [0.32, 0.62], [0.23, 0.74], [0.16, 0.8], [0, 0.82]], 26);
  body.add(put(mesh(pear, fur, 0, 0.02, 0), 1, 1, 0.9));
  body.add(put(mesh(tor(0.405, 0.007, Math.PI * 0.62, 5, 20), seam, 0, 0.36, 0, false), 1, 1.05, 0.92, 0, -Math.PI / 2, -Math.PI * 0.31));      // the seam down the belly
  const belly = mesh(sph(18), pale, 0, 0.36, k === 1 ? 0.2 : 0.215, false); put(belly, k === 1 ? 0.3 : 0.22, k === 1 ? 0.36 : 0.25, k === 1 ? 0.22 : 0.18); body.add(belly);
  const hd = new THREE.Group(); hd.position.set(0, 0.98, 0.03); body.add(hd);
  hd.add(put(mesh(sph(22), fur, 0, 0, 0), 0.36, 0.33, 0.33));
  for (const s of [-1, 1]) {
    hd.add(put(mesh(sph(12), eye, s * 0.135, 0.03, 0.285, false), 0.042, 0.05, 0.03)); hd.add(put(mesh(sph(8), glint, s * 0.125, 0.048, 0.31, false), 0.012));
    if (k !== 1) hd.add(put(mesh(sph(10), mat(0xffb6c6, { r: 1 }), s * 0.21, -0.06, 0.24, false), 0.055, 0.04, 0.03));                                  // cheeks
    const arm = mesh(cap(0.085, 0.2, 10), fur, s * 0.37, 0.5, 0.1); arm.rotation.set(-0.5, 0, s * 0.75); body.add(arm);
    const leg = mesh(cap(0.105, 0.18, 10), fur, s * 0.2, 0.11, 0.33); leg.rotation.set(Math.PI / 2 - 0.12, 0, -s * 0.28); body.add(leg);
    body.add(put(mesh(sph(12), k === 2 ? orange : pale, s * 0.245, 0.12, 0.535, false), 0.085, 0.095, 0.03, -0.12, s * 0.28, 0));                   // the sole's pad
  }
  if (k === 0) {                                                                                         // bunny: long ears, one flopped; a muzzle, a pink nose, a round tail
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.14, 0.27, -0.03); e.rotation.set(s > 0 ? 0.15 : -0.05, 0, s > 0 ? -1.0 : 0.16); hd.add(e);
      e.add(put(mesh(sph(14), fur, 0, 0.27, 0), 0.085, 0.3, 0.045)); e.add(put(mesh(sph(12), pale, 0, 0.27, 0.03, false), 0.05, 0.23, 0.02)); }
    hd.add(put(mesh(sph(14), pale, 0, -0.07, 0.27, false), 0.12, 0.085, 0.09)); hd.add(put(mesh(sph(8), acc, 0, -0.03, 0.355, false), 0.03, 0.022, 0.02));
    body.add(put(mesh(sph(12), pale, 0, 0.14, -0.36), 0.11));
  } else if (k === 1) {                                                                                  // penguin: a white face, a beak, flat flippers, orange feet, a red scarf
    hd.add(put(mesh(sph(16), pale, 0, -0.03, 0.15, false), 0.29, 0.25, 0.22));
    const bk = mesh(geo('beak', () => new THREE.ConeGeometry(0.06, 0.14, 10).rotateX(Math.PI / 2)), orange, 0, -0.04, 0.39, false); bk.scale.y = 0.7; hd.add(bk);
    body.add(put(mesh(tor(0.2, 0.055, Math.PI * 2, 8, 22), acc, 0, 0.74, 0.01), 1, 1, 0.9, Math.PI / 2, 0, 0));
    body.add(put(mesh(K.rbox(0.11, 0.3, 0.04, 0.02), acc, 0.13, 0.6, 0.24, false), 1, 1, 1, 0.25, 0, -0.2));
  } else {                                                                                               // duck: a broad flat bill, a tuft, wings tucked, a tail tipped up, a blue bow
    hd.add(put(mesh(sph(14), orange, 0, -0.05, 0.33, false), 0.13, 0.035, 0.11)); hd.add(put(mesh(sph(12), mat(0xf08428, { r: 0.6 }), 0, -0.075, 0.31, false), 0.11, 0.028, 0.09));
    for (let i = 0; i < 3; i++) hd.add(put(mesh(sph(8), fur, (i - 1) * 0.04, 0.34, -0.02 - i * 0.02), 0.03, 0.07, 0.03, -0.3 - i * 0.2, 0, (i - 1) * 0.3));
    body.add(put(mesh(sph(12), fur, 0, 0.3, -0.36), 0.12, 0.1, 0.16, -0.7, 0, 0));
    for (const s of [-1, 1]) body.add(put(mesh(geo('bowL', () => new THREE.ConeGeometry(0.07, 0.14, 8).rotateZ(Math.PI / 2)), acc, s * 0.08, 0.76, 0.2, false), 1, 1, 0.5, 0, 0, s > 0 ? Math.PI : 0));
    body.add(put(mesh(sph(8), acc, 0, 0.76, 0.21, false), 0.035));
  }
  g.scale.setScalar(0.9 + r() * 0.3);
  return { g, w: 0.9, d: 0.8, h: 1.3, kind: 'plush', react() { tween(0.5, q => { body.rotation.z = Math.sin(q * Math.PI * 3) * 0.14 * (1 - q); body.position.y = Math.sin(Math.PI * q) * 0.12; hd.rotation.x = Math.sin(Math.PI * q) * 0.12; }); } };
}

// ------------------------------------------------------------------------------------------------ the tool cart
// A mechanic's roll cabinet: five drawers of different depths, each proud of the carcass with a bright pull along its
// top edge; corner bumpers; a push handle on one end; swivel casters in forks; a rubber mat in a lipped top tray, and
// on it an open tool box, a spanner, a hammer and a coil of orange cable.
export function buildToolCart(r, K) {
  const { mesh, mat, rbox, tween } = K, g = new THREE.Group();
  const red = mat(0xc4332c, { r: 0.38, m: 0.35 }), redD = mat(0x9c2620, { r: 0.45, m: 0.35 }), st = mat(0xb4bac2, { r: 0.28, m: 0.85 }), blk = mat(0x1e2024, { r: 0.8 }), rub = mat(0x2c2e33, { r: 0.95 });
  g.add(mesh(rbox(1.3, 0.96, 0.7, 0.03), redD, 0, 0.66, 0));
  const hs = [0.1, 0.1, 0.14, 0.2, 0.28]; let y = 1.11;
  for (const h of hs) { y -= h / 2 + 0.012; g.add(mesh(rbox(1.2, h, 0.04, 0.012), red, 0, y, 0.345, false)); g.add(mesh(rbox(1.12, 0.022, 0.03, 0.008), st, 0, y + h / 2 - 0.02, 0.372, false)); y -= h / 2; }
  A(g, mesh(cylg(0.012, 0.012, 0.03, 8), st, 0.56, 1.06, 0.37, false), Math.PI / 2);                                   // the lock
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.07, 0.99, 0.07, 0.02), blk, sx * 0.635, 0.66, sz * 0.335, false));   // corner bumpers
  g.add(mesh(rbox(1.38, 0.05, 0.78, 0.02), red, 0, 1.165, 0)); g.add(mesh(rbox(1.26, 0.012, 0.66, 0.004), rub, 0, 1.196, 0, false));
  for (const [w, d, x, z] of [[1.38, 0.03, 0, 0.375], [1.38, 0.03, 0, -0.375], [0.03, 0.72, 0.675, 0], [0.03, 0.72, -0.675, 0]]) g.add(mesh(rbox(w, 0.05, d, 0.01), red, x, 1.205, z, false));   // the tray's lip
  { const hb = new THREE.Group(); hb.position.set(-0.69, 0.95, 0); g.add(hb);                                                      // push handle
    A(hb, mesh(cylg(0.02, 0.02, 0.5, 10), st, -0.1, 0, 0, false), Math.PI / 2);
    for (const sz of [-1, 1]) { const a = mesh(cylg(0.016, 0.016, 0.1, 8), st, -0.05, 0, sz * 0.25, false); a.rotation.z = Math.PI / 2; hb.add(a); } }
  for (const sx of [-0.52, 0.52]) for (const sz of [-0.25, 0.25]) { const c = new THREE.Group(); c.position.set(sx, 0, sz); c.rotation.y = (r() - 0.5) * 1.2; g.add(c);   // casters
    c.add(mesh(cylg(0.045, 0.045, 0.02, 12), st, 0, 0.17, 0, false)); for (const s of [-1, 1]) c.add(mesh(rbox(0.012, 0.12, 0.07, 0.004), st, s * 0.035, 0.11, 0.01, false));
    const w = mesh(cylg(0.075, 0.075, 0.045, 16), blk, 0, 0.075, 0.02, false); w.rotation.z = Math.PI / 2; c.add(w); const hub = mesh(cylg(0.03, 0.03, 0.05, 10), st, 0, 0.075, 0.02, false); hub.rotation.z = Math.PI / 2; c.add(hub); }
  // on top
  const tb = new THREE.Group(); tb.position.set(-0.3, 1.2, -0.05); tb.rotation.y = 0.12; g.add(tb);                               // an open tool box
  const blue = mat(0x2a5aa8, { r: 0.4, m: 0.3 });
  tb.add(mesh(rbox(0.52, 0.16, 0.26, 0.02), blue, 0, 0.08, 0)); tb.add(mesh(rbox(0.47, 0.01, 0.21, 0.003), blk, 0, 0.163, 0, false));
  const lid = new THREE.Group(); lid.position.set(0, 0.16, -0.13); lid.rotation.x = -1.05; tb.add(lid); lid.add(mesh(rbox(0.52, 0.03, 0.26, 0.012), blue, 0, 0.015, 0.13)); lid.add(mesh(tor(0.06, 0.008, Math.PI, 6, 10), st, 0, 0.03, 0.13, false));
  for (let i = 0; i < 4; i++) { const t = mesh(cylg(0.012, 0.012, 0.2 + r() * 0.14, 6), i % 2 ? st : mat(0xf0b030, { r: 0.5 }), -0.16 + i * 0.1, 0.19, (r() - 0.5) * 0.08, false); t.rotation.set(0.5 + r() * 0.5, 0, (r() - 0.5) * 0.6); tb.add(t); }
  { const sp = new THREE.Group(); sp.position.set(0.32, 1.21, 0.14); sp.rotation.y = 0.5; g.add(sp);                                 // a spanner: a ring one end, open jaws the other
    sp.add(mesh(rbox(0.3, 0.014, 0.035, 0.005), st, 0, 0, 0, false)); A(sp, mesh(tor(0.036, 0.013, Math.PI * 2, 6, 14), st, 0.18, 0, 0, false), Math.PI / 2);
    A(sp, mesh(tor(0.036, 0.014, Math.PI * 1.35, 6, 12), st, -0.18, 0, 0, false), Math.PI / 2, 0, Math.PI * 0.33); }
  { const hm = new THREE.Group(); hm.position.set(0.2, 1.215, -0.18); hm.rotation.y = -0.7; g.add(hm);                               // a hammer
    const hd = mesh(cylg(0.016, 0.019, 0.3, 8), mat(0xb8843c, { r: 0.6 }), 0, 0, 0, false); hd.rotation.z = Math.PI / 2; hm.add(hd); hm.add(mesh(rbox(0.05, 0.05, 0.13, 0.012), blk, 0.15, 0.005, 0, false)); }
  for (let i = 0; i < 3; i++) A(g, mesh(tor(0.085 - i * 0.004, 0.014, Math.PI * 2, 6, 18), mat(0xf07a20, { r: 0.6 }), 0.5, 1.21 + i * 0.024, -0.18, false), Math.PI / 2);   // a coil of cable
  return { g, w: 1.5, d: 0.9, h: 1.4, kind: 'cart', react() { tween(0.3, k => { lid.rotation.x = -1.05 + Math.sin(Math.PI * k) * 0.5; tb.position.y = 1.2 + Math.sin(Math.PI * k) * 0.05; }); } };
}

// ------------------------------------------------------------------------------------------------ a rocket section
// A stage of the pod's rocket lying on a wheeled cradle: a white shell with ring frames and stringers showing as
// panel lines, a red roll band and a checker band, a hatch, a cable raceway along the top, straps; one end a tank
// dome, the other the thrust structure: a dark bulkhead, a bell nozzle, pipes round its throat, small verniers.
export function buildRocketPart(r, K) {
  const { mesh, mat, rbox, tween } = K, g = new THREE.Group(), L = 4 + r() * 2.5, R = 1.05 + r() * 0.35;
  const wh = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }), sh = mat(0xd8dade, { r: 0.4, m: 0.55 }), dk = mat(0x33373d, { r: 0.5, m: 0.6 }), line = mat(0xa9aeb6, { r: 0.5, m: 0.5 });
  const redM = mat(0xd8452e, { r: 0.5, side: THREE.DoubleSide }), yel = mat(0xf0b030, { r: 0.6 }), blk = mat(0x202226, { r: 0.8 }), cu = mat(0xb87a48, { r: 0.35, m: 0.8 });
  const body = new THREE.Group(); body.position.y = R + 0.42; body.rotation.z = Math.PI / 2; g.add(body);       // local y = along the rocket
  const shell = (rad, len, y, m, t0 = 0, tl = Math.PI * 2) => mesh(new THREE.CylinderGeometry(rad, rad, len, 40, 1, true, t0, tl), m, 0, y, 0);
  body.add(shell(R, L, 0, wh));
  for (let i = 0; i <= 6; i++) body.add(mesh(new THREE.TorusGeometry(R + 0.004, 0.018, 5, 44).rotateX(Math.PI / 2), line, 0, -L / 2 + i * L / 6, 0, false));        // ring frames
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, s = mesh(rbox(0.016, L * 0.99, 0.012, 0.003), line, Math.cos(a) * (R + 0.004), 0, Math.sin(a) * (R + 0.004), false); s.rotation.y = -a + Math.PI / 2; body.add(s); }   // stringers
  body.add(shell(R + 0.008, 0.46, L * 0.24, redM)); body.add(shell(R + 0.008, 0.07, L * 0.24 + 0.3, redM));
  { const n = 20, y0 = -L * 0.3; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) body.add(shell(R + 0.008, 0.16, y0 + j * 0.16, blk, i / n * 6.283, 6.283 / n)); }      // the checker roll band
  body.add(shell(R + 0.014, 0.62, -L * 0.02, mat(0xc9ccd2, { r: 0.45, m: 0.5, side: THREE.DoubleSide }), Math.PI * 0.18, 0.5));                                         // a hatch, with its frame and handle
  { const a = Math.PI * 0.18 + 0.25, hx = Math.sin(a) * (R + 0.03), hz = Math.cos(a) * (R + 0.03), hdl = mesh(rbox(0.03, 0.2, 0.03, 0.01), dk, hx, -L * 0.02, hz, false); body.add(hdl); }
  { const rw = mesh(rbox(0.07, L * 0.9, 0.16, 0.02), sh, R + 0.03, 0, 0, false); body.add(rw); }                                                                           // the raceway (on top as it lies)
  for (const y of [-L * 0.36, L * 0.36]) { const o = mesh(new THREE.TorusGeometry(R + 0.012, 0.03, 4, 44).rotateX(Math.PI / 2), mat(0xf07a20, { r: 0.8 }), 0, y, 0, false); o.scale.set(1, 2.2, 1); body.add(o); }   // straps
  // the tank dome
  body.add(mesh(new THREE.SphereGeometry(R, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1), sh, 0, L / 2, 0));
  body.add(mesh(cylg(0.16, 0.2, 0.12, 14), dk, 0, L / 2 + R * 0.42 + 0.03, 0, false));
  // the thrust structure
  body.add(mesh(new THREE.CircleGeometry(R * 0.985, 36).rotateX(Math.PI / 2), mat(0x24282e, { r: 0.6, m: 0.5 }), 0, -L / 2 + 0.01, 0, false));
  body.add(mesh(new THREE.CylinderGeometry(R * 0.985, R * 0.9, 0.18, 36, 1, true), dk, 0, -L / 2 - 0.09, 0));
  const bell = lathe('bell', [[0.22, 0], [0.2, -0.1], [0.19, -0.2], [0.26, -0.36], [0.4, -0.6], [0.52, -0.86], [0.58, -1.05], [0.6, -1.12]], 30);
  const bm = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.42, metalness: 0.8, side: THREE.DoubleSide });
  const nz = mesh(bell, bm, 0, -L / 2, 0); nz.scale.setScalar(R * 0.95); body.add(nz);
  body.add(mesh(new THREE.TorusGeometry(R * 0.57, 0.035, 6, 30).rotateX(Math.PI / 2), cu, 0, -L / 2 - R * 1.05, 0, false));
  body.add(mesh(new THREE.TorusGeometry(R * 0.3, 0.03, 6, 22).rotateX(Math.PI / 2), cu, 0, -L / 2 - R * 0.42, 0, false));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, p = mesh(new THREE.TorusGeometry(R * 0.2, 0.028, 6, 12, Math.PI * 0.9), cu, Math.cos(a) * R * 0.34, -L / 2 - R * 0.22, Math.sin(a) * R * 0.34, false); p.rotation.y = -a; body.add(p); }   // pipes
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, v = mesh(lathe('vern', [[0.05, 0], [0.045, -0.06], [0.07, -0.16], [0.09, -0.22]], 12), bm, Math.cos(a) * R * 0.76, -L / 2, Math.sin(a) * R * 0.76, false); body.add(v); }   // verniers
  // the cradle: two saddles on a yellow frame with wheels and hazard stripes
  for (const x of [-L * 0.3, L * 0.3]) { const c = new THREE.Group(); c.position.set(x, 0, 0); g.add(c);
    const sad = mesh(new THREE.TorusGeometry(R + 0.1, 0.1, 6, 24, Math.PI * 0.8), yel, 0, R + 0.42, 0); sad.rotation.set(0, Math.PI / 2, Math.PI * 1.1); sad.scale.z = 1.6; c.add(sad);
    for (const s of [-1, 1]) { const leg = mesh(rbox(0.14, R * 0.75, 0.14, 0.02), yel, 0, 0.22 + R * 0.375, s * R * 0.72); leg.rotation.x = -s * 0.22; c.add(leg);
      const w = mesh(cylg(0.13, 0.13, 0.1, 16), blk, 0, 0.13, s * R * 0.9, false); w.rotation.z = Math.PI / 2; c.add(w); }
    c.add(mesh(rbox(0.2, 0.12, R * 2.0, 0.02), yel, 0, 0.26, 0));
    for (let i = -2; i <= 2; i++) { const st = mesh(rbox(0.205, 0.125, 0.09, 0.005), blk, 0, 0.26, i * R * 0.36, false); c.add(st); } }
  for (const s of [-1, 1]) g.add(mesh(rbox(L * 0.6, 0.08, 0.1, 0.02), yel, 0, 0.26, s * R * 0.62, false));
  return { g, w: L + 0.4, d: R * 2 + 0.3, h: R * 2 + 0.4, kind: 'rocketpart', react() { tween(0.4, k => { body.rotation.x = Math.sin(Math.PI * k) * 0.05; }); } };
}

// ------------------------------------------------------------------------------------------------ a block of cliff
// One layer of the canyon's stacked cliffs, a unit block (1 x 1 x 1, centred). It was a jittered box in flat facets,
// beside smooth boulders and soft trees; now it is weathered sandstone in the same smooth hand: rounded corners,
// strata that step in and out, a few vertical clefts, a lumpy top; the bands and the hollows are painted in.
export function strataGeo(seed) {
  let sd = seed * 7919 + 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const W = 40, H = 22, g = new THREE.SphereGeometry(1, W, H), P = g.attributes.position, C = new Float32Array(P.count * 3);
  const nb = 5 + Math.floor(r() * 3), bands = []; { let y = -0.5; for (let i = 0; i < nb; i++) { const h = (0.6 + r() * 0.8) / nb; bands.push({ y0: y, inset: r() * 0.07, tone: 0.84 + r() * 0.24 }); y += h; } const k = 1 / (y + 0.5); for (const b of bands) b.y0 = (b.y0 + 0.5) * k - 0.5; }
  const clefts = []; for (let i = 0, n = 3 + Math.floor(r() * 3); i < n; i++) clefts.push({ a: r() * 6.283, w: 0.08 + r() * 0.12, d: 0.03 + r() * 0.05 });
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28], n = 5;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const k = 0.5 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n); x *= k; y *= k; z *= k;      // a rounded box
    let b = bands[0]; for (const q of bands) if (y >= q.y0) b = q;
    const a = Math.atan2(z, x), side = Math.min(1, Math.hypot(x, z) * 2.4);                                              // (side: 0 at the top's middle, 1 on the walls)
    let cut = 0; for (const c of clefts) { let da = Math.abs(a - c.a); da = Math.min(da, 6.283 - da); cut = Math.max(cut, c.d * Math.max(0, 1 - da / c.w)); }
    const wob = 0.018 * Math.sin(a * 5 + ph[0] + y * 9) + 0.012 * Math.sin(a * 11 + ph[1]) + 0.01 * Math.sin(y * 31 + a * 3 + ph[2]);
    const s = 1 - (b.inset + cut - wob) * side;
    x *= s; z *= s; if (y > 0.3) y += (0.03 * Math.sin(x * 9 + ph[1]) * Math.sin(z * 8 + ph[2])) * (1 - side * 0.5);
    P.setXYZ(i, x, y, z);
    const t = b.tone * (1 - cut * 4.5) * (0.82 + 0.18 * (y + 0.5)) * (1 + 0.5 * wob / 0.04 * 0.12);
    C[i * 3] = t; C[i * 3 + 1] = t * (0.97 + 0.03 * b.tone); C[i * 3 + 2] = t * (0.94 + 0.06 * b.tone);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
  const N = g.attributes.normal;                                                                                          // close the seam, settle the poles
  for (let j = 0; j <= H; j++) { const i0 = j * (W + 1), i1 = i0 + W, nx = N.getX(i0) + N.getX(i1), ny = N.getY(i0) + N.getY(i1), nz = N.getZ(i0) + N.getZ(i1), l = Math.hypot(nx, ny, nz) || 1;
    N.setXYZ(i0, nx / l, ny / l, nz / l); N.setXYZ(i1, nx / l, ny / l, nz / l); }
  for (let i = 0; i <= W; i++) { N.setXYZ(i, 0, 1, 0); N.setXYZ(H * (W + 1) + i, 0, -1, 0); }
  return g;
}
