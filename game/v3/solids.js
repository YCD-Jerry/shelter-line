// What the line can run into: the things as they are drawn, not boxes laid round them. (Jerry 2026-12-22 17:56: "there is
// an invisible wall. I tap a little early, nothing on the screen is touched, and it counts as a fall; and sometimes one
// can go straight through a thing and still pass.") What is seen decides, on a phone and on a computer alike.
//
// While the level is built, everything solid that stands near the way is noted here (world.js solid, round, piles). At the
// end each thing is cut through at the height of the line, from the model itself: `cut`. A thing that stands too close is
// moved aside by the little it takes (`aside`), so that a tap that is accepted does not end in it. What is left of the
// cuts goes into a fine grid, and a fall is the line's block reaching into it.
//
// What is strewn about by the hundred is soft and never solid: grass, small flowers, petals, leaves on the water; and so is
// a rug or a mat that lies flat.
import * as THREE from 'three';
import { distToPath, beatNear, yAt } from './path.js';

export const ROOM = 1.92;                      // from the middle of the way to the nearest solid thing (metres)
const LOW = 0.22, HIGH = 0.78, CELL = 0.12;    // the line's block is 0.8 high; what is lower than LOW lies under it, a sheet of paper, a rug
const REACH = 6.5;                             // further from the way than this the line never comes
export const SOFT = new Set(['pendant', 'rail']);

const key = (i, j) => (i + 20000) * 65536 + (j + 20000);
const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], sph = new THREE.Sphere(), mm = new THREE.Matrix4();

export class Solids {
  constructor(P, { also = null } = {}) { this.P = P; this.also = also; this.list = []; this.grid = null; this.bodies = []; }
  // how far (x, z) is from where it may stand; `also`: a second line beside this one (bars 73-88), which needs less room
  gap(x, z, room = ROOM) { let d = distToPath(this.P, x, z) - room; if (this.also) d = Math.min(d, this.also(x, z)); return d; }

  // a group or mesh that stands in the world. pose/unpose: how it stands when the line is there; fix: not to be moved; along: only this way or back;
  // during: [from, to] in beats, for what reaches past its own scene (there it is swept away while the line runs)
  add(g, o = {}) { this.list.push({ g, ...o }); }
  // a round thing known by its size alone (one of many in one mesh): gives back where it may stand
  round(x, z, rad, o = {}) {
    let d = this.gap(x, z) - rad;
    if (d < 0 && !o.fix) {
      let best = null;
      for (let k = 0; k < 24; k++) for (let s = 0.1; s < 1.7; s += 0.1) { const X = x + Math.cos(k * 0.2618) * s, Z = z + Math.sin(k * 0.2618) * s, e = Math.min(0, this.gap(X, Z) - rad), c = s - e * 4; if (!best || c < best.c) best = { c, X, Z }; if (e === 0) break; }
      if (best) { x = best.X; z = best.Z; }
    }
    const pts = [], n = Math.max(8, Math.ceil(rad * 6.283 / CELL)); for (let i = 0; i < n; i++) pts.push(x + Math.cos(i / n * 6.2832) * rad, z + Math.sin(i / n * 6.2832) * rad);
    const at = beatNear(this.P, x, z); if (o.y === undefined) o.y = yAt(this.P, at); if (o.during && (at < o.during[0] || at > o.during[1])) return { x, z };
    if (o.note !== false) this.bodies.push({ pts, y: o.y, g: o.g || null, name: o.name || 'round' });
    return { x, z };
  }
  // a straight-sided block
  rect(x0, x1, z0, z1, o = {}) {
    const pts = []; for (let x = x0; x <= x1 + 0.01; x += CELL) pts.push(x, z0, x, z1); for (let z = z0; z <= z1 + 0.01; z += CELL) pts.push(x0, z, x1, z);
    this.bodies.push({ pts, y: o.y ?? yAt(this.P, beatNear(this.P, (x0 + x1) / 2, (z0 + z1) / 2)), g: o.g || null, name: o.name || 'rect' });
  }

  // the outline of a thing at the height of the line: where its triangles pass through two level planes, and their corners between
  cut(g, y) {
    const seen = new Set(), out = [], lo = y + LOW, hi = y + HIGH, planes = [y + 0.3, y + 0.62];
    const put = (x, z) => { const k = key(Math.round(x / 0.08), Math.round(z / 0.08)); if (!seen.has(k)) { seen.add(k); out.push(x, z); } };
    const mesh = (m, mw) => {
      const geo = m.geometry, pa = geo.attributes.position; if (!pa) return; if (!geo.boundingSphere) geo.computeBoundingSphere();
      sph.copy(geo.boundingSphere).applyMatrix4(mw); if (sph.center.y + sph.radius < lo || sph.center.y - sph.radius > hi || distToPath(this.P, sph.center.x, sph.center.z) - sph.radius > REACH) return;
      const ix = geo.index, n = ix ? ix.count : pa.count;
      for (let i = 0; i + 2 < n; i += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pa, ix ? ix.getX(i + k) : i + k).applyMatrix4(mw);
        const a = v[0], b = v[1], c = v[2], y0 = Math.min(a.y, b.y, c.y), y1 = Math.max(a.y, b.y, c.y); if (y1 < lo || y0 > hi) continue;
        for (const p of v) if (p.y > lo && p.y < hi) put(p.x, p.z);
        for (const h of planes) { if (y0 > h || y1 < h) continue;
          let q = null; for (let k = 0; k < 3; k++) { const s = v[k], e = v[(k + 1) % 3]; if ((s.y > h) === (e.y > h)) continue; const t = (h - s.y) / (e.y - s.y), x = s.x + (e.x - s.x) * t, z = s.z + (e.z - s.z) * t;
            if (!q) q = [x, z]; else { const L = Math.max(1, Math.ceil(Math.hypot(x - q[0], z - q[1]) / 0.1)); if (L < 400) for (let j = 0; j <= L; j++) put(q[0] + (x - q[0]) * j / L, q[1] + (z - q[1]) * j / L); } } }
      }
    };
    g.updateWorldMatrix(true, true);
    g.traverse(o => { if (!o.isMesh || o.userData.soft || (o.material && o.material.visible === false)) return;
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mm); mm.premultiply(o.matrixWorld); mesh(o, mm.clone()); } else mesh(o, o.matrixWorld); });
    return out;
  }
  worst(pts, dx = 0, dz = 0) { let d = 1e9; for (let i = 0; i < pts.length; i += 2) { const e = this.gap(pts[i] + dx, pts[i + 1] + dz); if (e < d) d = e; } return d; }
  // the smallest step that takes a thing clear of the way; where there is no such place, the one that leaves the most room
  aside(pts, most = 1.6, along = null) {
    const near = []; let d0 = 0;
    for (let i = 0; i < pts.length; i += 2) { const e = this.gap(pts[i], pts[i + 1]); if (e < d0) d0 = e; if (e < most + 0.1) near.push([e, pts[i], pts[i + 1]]); }
    if (d0 >= 0) return null;
    near.sort((a, b) => a[0] - b[0]);                       // (the closest first: a bad step is then given up after a point or two)
    const thin = Math.max(1, Math.ceil(near.length / 200)), N = near.filter((_, i) => i < 40 || i % thin === 0);
    let best = { c: -d0 * 4, dx: 0, dz: 0 };
    for (let k = 0; k < (along ? 2 : 24); k++) { const cx = along ? along[0] * (k ? 1 : -1) : Math.cos(k * 0.2618), cz = along ? along[1] * (k ? 1 : -1) : Math.sin(k * 0.2618);
      for (let s = 0.1; s <= most && s < best.c; s += 0.1) { const stop = (s - best.c) / 4; let e = 0;       // (worse than this: no better than what is found already)
        for (const q of N) { const d = this.gap(q[1] + cx * s, q[2] + cz * s); if (d < e) { e = d; if (e < stop) break; } }
        const c = s - e * 4; if (c < best.c - 1e-6) best = { c, dx: cx * s, dz: cz * s }; if (e === 0) break; } }
    return best.dx || best.dz ? best : null;
  }
  // everything noted since the last time: moved aside where it has to be, and its cut kept
  *settle() {
    const L = this.list; this.list = []; let n = 0;
    for (const s of L) {
      const g = s.g; if (s.pose) s.pose(); g.updateWorldMatrix(true, true);
      const c = v[0].setFromMatrixPosition(g.matrixWorld), y = s.y ?? yAt(this.P, beatNear(this.P, c.x, c.z)), pts = this.cut(g, y);
      if (pts.length) {
        if (s.during) for (let i = pts.length - 2; i >= 0; i -= 2) { const b = beatNear(this.P, pts[i], pts[i + 1]); if (b < s.during[0] || b > s.during[1]) pts.splice(i, 2); }
        const m = s.fix ? null : this.aside(pts, s.most, s.along);
        if (m) { g.position.x += m.dx; g.position.z += m.dz; for (let i = 0; i < pts.length; i += 2) { pts[i] += m.dx; pts[i + 1] += m.dz; } if (s.moved) s.moved(m); g.updateWorldMatrix(true, true); }
        this.bodies.push({ pts, y, g, name: s.name || 'thing', step: m ? Math.hypot(m.dx, m.dz) : 0 });
      }
      if (s.unpose) s.unpose();
      if (++n % 12 === 0) yield;
    }
  }
  // the grid the running line is held against
  close() {
    const G = this.grid = new Map();
    this.bodies.forEach((b, n) => { for (let i = 0; i < b.pts.length; i += 2) { if (distToPath(this.P, b.pts[i], b.pts[i + 1]) > REACH) continue;
      const k = key(Math.floor(b.pts[i] / CELL), Math.floor(b.pts[i + 1] / CELL)), a = G.get(k); if (!a) G.set(k, [n]); else if (a[a.length - 1] !== n) a.push(n); } });
    for (const b of this.bodies) { b.near = +(this.worst(b.pts) + ROOM).toFixed(2); if (!window.__dbgSolids) b.pts = null; }
  }
  // does a block reaching `h` to each side of its middle touch anything on its way from (x0, z0) to (x1, z1)?
  hit(x0, z0, x1, z1, y, h) {
    const L = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (h * 1.5)));
    for (let s = 1; s <= L; s++) { const x = x0 + (x1 - x0) * s / L, z = z0 + (z1 - z0) * s / L;
      for (let i = Math.floor((x - h) / CELL + 0.5); i < Math.floor((x + h) / CELL + 0.5); i++) for (let j = Math.floor((z - h) / CELL + 0.5); j < Math.floor((z + h) / CELL + 0.5); j++) {
        const a = this.grid.get(key(i, j)); if (!a) continue;
        for (const n of a) { const b = this.bodies[n]; if (Math.abs(b.y - y) > 0.7) continue; let o = b.g; while (o && o.visible) o = o.parent; if (!o) return b; } } }
    return null;
  }
}
