// The picture of the icon: the pink line takes its two turns and goes in at a lit door (a shelter to come home to).
// A tiny path tracer (axis-aligned boxes, one soft sun, the door's light, sky), nothing to install.
//
//   node pack/icon/render.mjs <wide|tiny|mono> <pixels> <samples per pixel> <out.f32>
//
// Writes linear RGB floats; make_icon.py calls this and cuts every size. To change the look, change SCENES below.
//   wide   the picture with a third more around it (Android cuts its own shape out of the middle two thirds)
//   tiny   the same idea with one turn, for 16-24 px, where two turns run together
//   mono   flat greys for Android's one-colour themed icon: the line's top, its sides, the door
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';

const hex = h => [16, 8, 0].map(s => (((parseInt(h, 16) >> s) & 255) / 255) ** 2.2);
const norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function part(S, N, spp, y0, y1, seed) {
  let s = seed | 0; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const B = S.boxes.map(b => ({ a: b.min, b: b.max, c: typeof b.c === 'string' ? hex(b.c) : null, flat: b.flat, e: b.e ? hex(b.e).map(v => v * (b.k || 1)) : null }));
  const n = B.length, lo = new Float64Array(n * 3), hi = new Float64Array(n * 3);
  B.forEach((b, i) => { for (let k = 0; k < 3; k++) { lo[i*3+k] = b.a[k]; hi[i*3+k] = b.b[k]; } });
  const cam = S.cam, f = norm(cam.to.map((v, i) => v - cam.at[i])), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), tn = Math.tan(cam.fov * Math.PI / 360);
  const sunD = S.sun ? norm(S.sun.dir) : null, sunC = S.sun ? hex(S.sun.c).map(v => v * S.sun.k) : null, sr = norm(cross(sunD || [0,1,0.1], [0.3, 0.1, 1])), su = cross(sr, sunD || [0,1,0.1]);
  const skyA = hex(S.sky.top).map(v => v * S.sky.k), skyB = hex(S.sky.low).map(v => v * S.sky.k), sg = norm(S.sky.dir || [0, 1, 0]);
  const L = S.light, Lc = L ? hex(L.c).map(v => v * L.k) : null;
  let hn = 0, ha = 0, hs = 0;
  const hit = (ox, oy, oz, dx, dy, dz, tm, any) => {
    let t = tm, id = -1; const ix = 1/dx, iy = 1/dy, iz = 1/dz;
    for (let i = 0; i < n; i++) { const j = i * 3;
      let a = (lo[j]-ox)*ix, b = (hi[j]-ox)*ix, q, ax = 0; if (a > b) { q = a; a = b; b = q; }
      let c = (lo[j+1]-oy)*iy, d = (hi[j+1]-oy)*iy; if (c > d) { q = c; c = d; d = q; } if (c > a) { a = c; ax = 1; } if (d < b) b = d;
      c = (lo[j+2]-oz)*iz; d = (hi[j+2]-oz)*iz; if (c > d) { q = c; c = d; d = q; } if (c > a) { a = c; ax = 2; } if (d < b) b = d;
      if (a < b && a > 1e-6 && a < t) { t = a; id = i; ha = ax; if (any) return 1; } }
    hn = t; return any ? 0 : id; };
  const out = new Float32Array((y1 - y0) * N * 3), sq = Math.ceil(Math.sqrt(spp));
  for (let y = y0; y < y1; y++) for (let x = 0; x < N; x++) { let R = 0, G = 0, Bl = 0;
    for (let q = 0; q < sq * sq; q++) {
      const px = ((x + ((q % sq) + rnd()) / sq) / N * 2 - 1) * tn, py = (1 - (y + (((q / sq) | 0) + rnd()) / sq) / N * 2) * tn;
      let dx = f[0]+r[0]*px+u[0]*py, dy = f[1]+r[1]*px+u[1]*py, dz = f[2]+r[2]*px+u[2]*py, l = Math.hypot(dx,dy,dz); dx/=l; dy/=l; dz/=l;
      let ox = cam.at[0], oy = cam.at[1], oz = cam.at[2], tr = 1, tg = 1, tb = 1;
      for (let d = 0; d < 4; d++) {
        const i = hit(ox, oy, oz, dx, dy, dz, 1e6, false);
        if (i < 0) { const k = Math.max(0, Math.min(1, 0.5 + 0.5 * (dx*sg[0]+dy*sg[1]+dz*sg[2]))); R += tr*(skyB[0]+(skyA[0]-skyB[0])*k); G += tg*(skyB[1]+(skyA[1]-skyB[1])*k); Bl += tb*(skyB[2]+(skyA[2]-skyB[2])*k); break; }
        const b = B[i], ax = ha, t = hn; if (b.flat) { const v = b.flat[ax]; R += v; G += v; Bl += v; break; } if (b.e) { if (d === 0 || !L) { R += tr*b.e[0]; G += tg*b.e[1]; Bl += tb*b.e[2]; } break; }
        ox += dx*t; oy += dy*t; oz += dz*t; const sgn = [dx, dy, dz][ax] > 0 ? -1 : 1, N3 = [0,0,0]; N3[ax] = sgn; ox += N3[0]*1e-4; oy += N3[1]*1e-4; oz += N3[2]*1e-4;
        tr *= b.c[0]; tg *= b.c[1]; tb *= b.c[2];
        if (sunD) { const a = rnd()*6.2832, m = Math.sqrt(rnd())*S.sun.soft, ca = Math.cos(a)*m, sa = Math.sin(a)*m; const lx = sunD[0]+sr[0]*ca+su[0]*sa, ly = sunD[1]+sr[1]*ca+su[1]*sa, lz = sunD[2]+sr[2]*ca+su[2]*sa; const c = N3[0]*lx+N3[1]*ly+N3[2]*lz;
          if (c > 0) { if (!hit(ox, oy, oz, lx, ly, lz, 1e6, true)) { R += tr*c*sunC[0]; G += tg*c*sunC[1]; Bl += tb*c*sunC[2]; } } }
        if (L) { const a = rnd(), bb = rnd(); let lx = L.o[0]+L.u[0]*a+L.v[0]*bb-ox, ly = L.o[1]+L.u[1]*a+L.v[1]*bb-oy, lz = L.o[2]+L.u[2]*a+L.v[2]*bb-oz; const d2 = lx*lx+ly*ly+lz*lz, dl = Math.sqrt(d2); lx/=dl; ly/=dl; lz/=dl; const c = N3[0]*lx+N3[1]*ly+N3[2]*lz, c2 = -(lx*L.n[0]+ly*L.n[1]+lz*L.n[2]);
          if (c > 0 && c2 > 0 && !hit(ox, oy, oz, lx, ly, lz, dl - 1e-2, true)) { const w = Math.min(c*c2*L.area/(3.1416*Math.max(d2, 0.05)), 4); R += tr*w*Lc[0]; G += tg*w*Lc[1]; Bl += tb*w*Lc[2]; } }
        const a = rnd()*6.2832, m = Math.sqrt(rnd()), h = Math.sqrt(1 - m*m), T = [0,0,0], U = [0,0,0]; T[(ax+1)%3] = 1; U[(ax+2)%3] = 1; const ca = Math.cos(a)*m, sa = Math.sin(a)*m;
        dx = T[0]*ca+U[0]*sa+N3[0]*h || 1e-9; dy = T[1]*ca+U[1]*sa+N3[1]*h || 1e-9; dz = T[2]*ca+U[2]*sa+N3[2]*h || 1e-9;
      } }
    const o = ((y - y0) * N + x) * 3, k = 1 / (sq * sq); out[o] = R*k; out[o+1] = G*k; out[o+2] = Bl*k; }
  return out; }
async function render(S, N, spp, file, W = Math.max(1, Math.min(8, os.cpus().length))) {
  const img = new Float32Array(N * N * 3), H = Math.ceil(N / 32); let next = 0;
  await Promise.all(Array.from({ length: W }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { S, N, spp } });
    const go = () => { if (next >= N) { w.terminate(); ok(); return; } const y0 = next; next = Math.min(N, next + H); w.postMessage([y0, next]); };
    w.on('message', ([y0, a]) => { img.set(a, y0 * N * 3); go(); }); w.on('error', no); go(); })));
  fs.writeFileSync(file, Buffer.from(img.buffer)); }

// the scene: +x goes up and to the right on the picture, -z up and to the left, as in the game
const line = (x, z, runs, w, h, c) => { const o = []; for (const [ax, n] of runs) { const x1 = ax === 'x' ? x + n : x, z1 = ax === 'z' ? z + n : z;
  o.push({ min: [Math.min(x, x1) - w/2, 0, Math.min(z, z1) - w/2], max: [Math.max(x, x1) + w/2, h, Math.max(z, z1) + w/2], c }); x = x1; z = z1; } return o; };
const camera = (to, d, fov, el) => { const e = el * Math.PI / 180; return { to, at: [to[0] - d*Math.cos(e)*Math.SQRT1_2, to[1] + d*Math.sin(e), to[2] + d*Math.cos(e)*Math.SQRT1_2], fov }; };
const X = 2, DW = 1.75, DH = 4.5;                          // the wall, half the door's width, the door's height
const scene = ({ floor, wall, path, fov, to }) => ({
  cam: camera(to, 27, fov, 38),
  boxes: [{ min: [-60, -1, -60], max: [60, 0, 60], c: floor },
    { min: [X, 0, -40], max: [X + .9, 30, -DW], c: wall }, { min: [X, 0, DW], max: [X + .9, 30, 40], c: wall }, { min: [X, DH, -DW], max: [X + .9, 30, DW], c: wall },
    { min: [X + .9, 0, -DW], max: [X + 1, DH, DW], e: 'fff1de', k: 1.1 }, ...line(...path, 1.7, 1.25, 'ff86b8')],
  light: { o: [X + .89, 0, -DW], u: [0, DH, 0], v: [0, 0, 2*DW], n: [-1, 0, 0], area: 2*DW*DH, c: 'ffd9b0', k: 8 },
  sky: { top: 'd8ccff', low: '9a8af4', k: 0.88 }, sun: { dir: [-0.55, 1, 0.5], c: 'ffd9e6', k: 0.56, soft: 0.12 } });
const TWO = [-14, 3.4, [['x', 12.6], ['z', -3.4], ['x', 4.4]]], ONE = [-2.6, 14, [['z', -14], ['x', 5.4]]];
const wide = scene({ floor: '8172dc', wall: '6a5ac8', path: TWO, fov: 29.6, to: [0.1, 1.0, 0.1] });
const SCENES = { wide,
  tiny: scene({ floor: '7566d4', wall: '5444b4', path: ONE, fov: 18.5, to: [-0.3, 1.2, 0.3] }),
  mono: { ...wide, boxes: wide.boxes.map((b, i) => ({ ...b, flat: i < 4 ? [0, 0, 0] : i === 4 ? [.55, .55, .55] : [.4, 1, .4] })) } };

if (isMainThread) { const [name, N, spp, file] = process.argv.slice(2); await render(SCENES[name], +N, +spp, file); }
else parentPort.on('message', ([y0, y1]) => parentPort.postMessage([y0, part(workerData.S, workerData.N, workerData.spp, y0, y1, y0 * 7919 + 1)]));
