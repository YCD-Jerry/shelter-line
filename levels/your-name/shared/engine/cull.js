// Only what can be seen is worked on. The whole level stands in the scene at once; three.js walks all of it every frame
// (matrices, then what is in view, then the same again for the shadows) before it finds that nearly all is far behind or
// far ahead: most of a frame's work on the processor. And a field of instances (grass, flowers) is drawn whole for the
// few metres in the picture. So, just before a picture is drawn:
//  - each top-level thing has a ball round it (kept up to date); one that touches neither the camera's view nor the
//    light's box is left out of the list three.js walks, for that picture only: `visible` flags are untouched, and the
//    list is put back right after;
//  - what is wholly beyond the fog is left out too, and so is what is further off than its own userData.reach (metres:
//    for blades of grass and the like, which are smaller than a dot out there);
//  - a big field of still instances is cut into strips along the way, and only the strips in view are drawn;
//  - things of the same shape and material are drawn by one call for all of them that are in view (batch.js);
//  - what is far off is drawn as a lighter twin of itself (twins.js).
// The balls are generous, and a thing that cannot be judged (a sky, points moved by their own shader, a field that is
// written anew as it goes) is always kept. To check it: window.__cullOff = true draws everything.
import * as THREE from 'three';
import { LOOKCFG } from './look.js';
import { Batches, swarm, groves, step } from './batch.js';
import { twins, level, dots } from './twins.js';

const V = new THREE.Vector3(), S = new THREE.Sphere(), M = new THREE.Matrix4(), PV = new THREE.Matrix4();
const ALWAYS = Infinity;

const still = (im) => im.instanceMatrix.usage === THREE.StaticDrawUsage && !im.morphTexture;

export class Culler {
  constructor(scene, root, sun) {
    this.scene = scene; this.root = root; this.sun = sun; this.shadowNow = true; this.rec = new Map(); this.list = []; this.at = 0; this.view = new THREE.Frustum();
    this.stats = { tops: 0, kept: 0 }; this.lines = 0; this.eye = new THREE.Vector3(); this.count = 0;      // (lines: how many dots high the picture is: main.js)
    for (const o of root.children) this.record(o);
    this.batches = new Batches(this);
  }
  record(o) {
    const q = { o, x: 0, y: 0, z: 0, r: 0, pad: 0, px: 0, py: 0, pz: 0, kids: -1, moving: 0, strips: null, count: -1, ver: -1, clip: clipOf(o), foggy: foggy(o), reach: (o.userData.reach || Infinity) * (LOOKCFG.phone ? 0.75 : 1) };
    this.rec.set(o, q); this.measure(q);
    if (o.isInstancedMesh) this.cut(q);
    return q;
  }
  // the ball round a thing and everything in it, hidden parts too (they may be shown at any moment)
  measure(q) {
    const top = q.o, ox = q.x - q.px, oy = q.y - q.py, oz = q.z - q.pz, or = q.r, old = q.kids >= 0;
    top.updateMatrixWorld();
    let n = 0, always = false, pad = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    top.traverse(o => {
      n++; if (always) return;
      if (o.isLight) { always = true; return; }
      let r = 0;
      if (o.isSprite) { const e = o.matrixWorld.elements; V.set(e[12], e[13], e[14]); r = 0.75 * o.matrixWorld.getMaxScaleOnAxis(); }
      else if (o.isInstancedMesh) {
        const c = o.count, v = o.instanceMatrix.version, u = o.userData;
        if (o.frustumCulled === false && u.cullV !== undefined) { if (u.cullV !== v || u.cullC !== c) u.cullLive = 12; else if (u.cullLive > 0 && --u.cullLive === 0) o.boundingSphere = null; }   // (written as it goes: its ball would be yesterday's; judged again once it has been left alone for a dozen looks)
        u.cullV = v; u.cullC = c;
        if (o.frustumCulled === false && (u.cullLive > 0 || !still(o) || !c)) { always = true; return; }
        if (o.boundingSphere === null) o.computeBoundingSphere();
        if (!(o.boundingSphere.radius >= 0)) return;
        S.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); V.copy(S.center); r = S.radius; if (o.frustumCulled === false) pad = 2;
      } else if (o.isMesh || o.isLine || o.isPoints) {
        const g = o.geometry;
        if (o.frustumCulled === false) { if (!o.isMesh || ![].concat(o.material).every(m => m.isMeshStandardMaterial)) { always = true; return; } pad = 2; }
        if (o.boundingSphere === undefined && g.boundingSphere === null) g.computeBoundingSphere();
        const bs = o.boundingSphere || g.boundingSphere; if (!(bs.radius >= 0)) { if (o.frustumCulled === false) always = true; return; }
        S.copy(bs).applyMatrix4(o.matrixWorld); V.copy(S.center); r = S.radius;
      } else return;
      if (V.x - r < x0) x0 = V.x - r; if (V.y - r < y0) y0 = V.y - r; if (V.z - r < z0) z0 = V.z - r;
      if (V.x + r > x1) x1 = V.x + r; if (V.y + r > y1) y1 = V.y + r; if (V.z + r > z1) z1 = V.z + r;
    });
    q.n = n; q.kids = top.children.length; q.px = top.position.x; q.py = top.position.y; q.pz = top.position.z; q.sx = top.scale.x; q.sy = top.scale.y; q.sz = top.scale.z; q.rx = top.quaternion.x; q.ry = top.quaternion.y; q.rz = top.quaternion.z;
    if (always) q.r = ALWAYS;
    else if (x1 < x0) { q.x = q.px; q.y = q.py; q.z = q.pz; q.r = 1; }
    else { q.x = (x0 + x1) / 2; q.y = (y0 + y1) / 2; q.z = (z0 + z1) / 2; q.r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 1.5 + pad; }
    // something in it is moving on its own: look at it every frame until it has been still for a while
    const d = Math.abs(q.x - q.px - ox) + Math.abs(q.y - q.py - oy) + Math.abs(q.z - q.pz - oz) + (q.r === or ? 0 : Math.abs(q.r - or));
    if (old && d > 0.02) q.moving = 40; else if (q.moving > 0) q.moving--;
  }
  // a long field of still instances: strips of about 16 m along the way (x + z). A few trees that come in a fine and a coarse version (levels, models/leaves.js): each by itself, or one of them beside the camera would make all of them fine
  cut(q) {
    const im = q.o, g = im.geometry, n = im.count, tri = (g.index ? g.index.count : g.attributes.position.count) / 3, few = g.userData.levels && n > 1 && n <= 24, long = few ? 4 : 16, wide = few ? 5 : 22;
    q.count = n; q.ver = im.instanceMatrix.version;
    if (!still(im) || n < 6 && !few || n * tri < 5000 || Array.isArray(im.material) || im.material.transparent || !im.material.isMeshStandardMaterial || swarm(im)) return;
    im.updateMatrix(); if (!im.matrix.equals(ID)) return;
    if (im.boundingSphere === null) im.computeBoundingSphere(); if (!(im.boundingSphere.radius > (few ? 12 : 26))) return;
    const A = im.instanceMatrix.array, u = new Float32Array(n), idx = Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) u[i] = (A[i * 16 + 12] + A[i * 16 + 14]) * Math.SQRT1_2;
    idx.sort((a, b) => u[a] - u[b] || a - b);
    const cuts = [0], extra = Object.entries(g.attributes).filter(([, a]) => a.isInstancedBufferAttribute);
    for (let i = 1; i < n; i++) if (u[idx[i]] - u[idx[cuts[cuts.length - 1]]] > long && (i - cuts[cuts.length - 1]) * tri > 1200) cuts.push(i);
    if (cuts.length < 3 && !few) return;
    cuts.push(n); q.strips = [];
    // a heavy strip is cut across as well, into pieces about as wide as they are long
    const w = (i) => A[i * 16 + 12] - A[i * 16 + 14];
    for (let c = cuts.length - 2; c >= 0; c--) {
      const i0 = cuts[c], i1 = cuts[c + 1]; if ((i1 - i0) * tri < 14000) continue;
      const part = idx.slice(i0, i1).sort((a, b) => w(a) - w(b) || a - b), more = []; let k = 0;
      for (let i = 1; i < part.length; i++) if (w(part[i]) - w(part[k]) > wide && (i - k) * tri > 4000 && (part.length - i) * tri > 4000) { more.push(i0 + i); k = i; }
      for (let i = 0; i < part.length; i++) idx[i0 + i] = part[i];
      cuts.splice(c + 1, 0, ...more);
    }
    // trees that batch.js draws, each by itself: only how far off each counts as being is taken from here, from the ball round its strip
    if (groves(im)) { q.strips = null; q.balls = []; if (g.boundingSphere === null) g.computeBoundingSphere(); for (let c = 0; c < cuts.length - 1; c++) { const b = new THREE.Sphere().makeEmpty(); for (let i = cuts[c]; i < cuts[c + 1]; i++) { b.union(S.copy(g.boundingSphere).applyMatrix4(M.fromArray(A, idx[i] * 16))); q.balls[idx[i]] = b; } b.radius += 2; } return; }
    const take = (a, i0, i1) => { const k = a.itemSize, B = new a.array.constructor((i1 - i0) * k); for (let i = i0; i < i1; i++) for (let j = 0, s = idx[i] * k, d = (i - i0) * k; j < k; j++) B[d + j] = a.array[s + j]; return new THREE.InstancedBufferAttribute(B, k, a.normalized, a.meshPerAttribute); };
    if (g.boundingSphere === null) g.computeBoundingSphere(); const T = twins(g);
    for (let c = 0; c < cuts.length - 1; c++) {
      const i0 = cuts[c], i1 = cuts[c + 1], own = (g) => { const h = new THREE.BufferGeometry();          // (its own geometry, sharing the field's buffers: one set-up on the GPU for each strip)
        for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
        for (const [k, a] of extra) h.setAttribute(k, take(a, i0, i1));
        h.setIndex(g.index); h.groups = g.groups; h.drawRange = g.drawRange; h.boundingSphere = g.boundingSphere; return h; }, h = own(g);
      const s = new THREE.InstancedMesh(h, im.material, 0);
      s.instanceMatrix = take(im.instanceMatrix, i0, i1); if (im.instanceColor) s.instanceColor = take(im.instanceColor, i0, i1);
      s.count = i1 - i0; s.computeBoundingSphere(); s.boundingSphere.radius += 2; s.frustumCulled = true; s.matrixAutoUpdate = false; s.name = im.name; s.userData.forms = [h, ...T.map(t => own(t.g))]; s.userData.at = 0;
      if (T.length) { let k = 0; for (let i = i0; i < i1; i++) k = Math.max(k, M.fromArray(A, idx[i] * 16).getMaxScaleOnAxis()); s.userData.k = k; }
      for (const k of ['onBeforeShadow', 'onAfterShadow', 'onBeforeRender', 'onAfterRender']) if (Object.hasOwn(im, k)) s[k] = im[k];
      q.strips.push(s);
    }
  }
  // the level goes back to how it stood (rewind.js): so does what is known of it
  mark() { this.was = [...this.rec.values()].map(q => ({ ...q })); }
  back() {
    const now = this.rec; this.rec = new Map(); this.at = 0;
    for (const w of this.was) { const q = now.get(w.o) || w; Object.assign(q, w, { item: q.item }); if (q.strips && w.o.instanceMatrix.version !== q.ver) q.strips = null; this.rec.set(w.o, q); }
  }
  // look at every ball anew (main.js: the line starts further on, and all that happens before it has just been done at once)
  // (what was written while jumping there is settled now: without this every flower that opens is drawn for the next dozen seconds, wherever it stands)
  again() { for (const q of this.rec.values()) q.o.traverse(o => { const u = o.userData; if (o.isInstancedMesh && u.cullV !== undefined) { u.cullV = o.instanceMatrix.version; u.cullC = o.count; u.cullLive = 0; if (o.frustumCulled === false) o.boundingSphere = null; } });
    for (const q of this.rec.values()) if (q.r !== ALWAYS || q.o.isInstancedMesh || q.o.children.length) { this.measure(q); q.moving = 0; } }
  // the thing itself, or the strips it is drawn by (warm.js: what has to be sent to the GPU)
  drawn(o) { const q = this.rec.get(o); return q && q.strips ? this.dress(q) : this.batches.drawn(o); }
  // everything that draws, with the strips a field is cut into (pack.js)
  shapes(f) { this.root.traverse(f); this.batches.each(f); for (const q of this.rec.values()) if (q.strips) for (const s of this.dress(q)) for (const g of s.userData.forms) f(g === s.geometry ? s : { isMesh: true, isInstancedMesh: true, geometry: g, material: s.material, customDepthMaterial: s.customDepthMaterial }); }
  // every shape a thing may be drawn by, from the full one to the lightest (stream.js)
  forms(o) { return this.batches.forms(o); }
  dress(q) { const im = q.o; for (const s of q.strips) { s.material = im.material; s.castShadow = im.castShadow; s.receiveShadow = im.receiveShadow; s.renderOrder = im.renderOrder; s.customDepthMaterial = im.customDepthMaterial; s.layers.mask = im.layers.mask; } return q.strips; }
  sees(x, y, z, r) {
    const a = this.view.planes, b = this.shade.planes; let i = 0;
    for (; i < 6; i++) { const p = a[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) break; }
    if (i === 6) return true; if (!this.shadeOn) return false;
    for (i = 0; i < 6; i++) { const p = b[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; }
    return true;
  }
  // a change of scene cuts things off at its front (world.js clipTo): what lies wholly on the cut side shows nothing
  gone(clip, x, y, z, r) { for (const p of clip) { const n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return true; } return false; }
  begin(cam) {
    const root = this.root, all = root.children; this.all = all;
    if (window.__cullOff) return;
    if (cam.parent === null) cam.updateMatrixWorld();
    this.view.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const sun = this.sun; sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); if (this.shadowNow) sun.shadow.updateMatrices(sun);   // (a picture that keeps the last one's shadows keeps their matrix too: main.js draw)
    this.shade = sun.shadow.getFrustum(); this.shadeOn = sun.castShadow && this.shadowNow;
    const out = this.list, dot = dots(cam, this.lines), eye = cam.matrixWorld.elements, fog = this.scene.fog ? this.scene.fog.far + 2 : Infinity, far = (q, x, y, z, r) => { const m = Math.min(q.reach, q.foggy ? fog : Infinity) + r; return m < Infinity && (x - eye[12]) ** 2 + (y - eye[13]) ** 2 + (z - eye[14]) ** 2 > m * m; }; out.length = 0; this.eye.set(eye[12], eye[13], eye[14]); this.count++;
    for (let i = 0; i < all.length; i++) {
      const o = all[i]; if (o.visible === false) continue;
      const q = this.rec.get(o) || this.record(o); if (q.clip && shut(q.clip)) continue;
      if (o.isInstancedMesh && !q.strips && q.r !== ALWAYS && o.frustumCulled === false && (o.userData.cullV !== o.instanceMatrix.version || o.userData.cullC !== o.count)) this.measure(q);
      // (a big figure stands in a group of his own, world.js uncut(): the group stays where it is, and he is put somewhere else in it. Without this he is gone until his ball's turn comes round, up to a dozen pictures)
      const h = o.userData.holds; if (h && (h.visible !== q.hv || h.position.x !== q.hx || h.position.y !== q.hy || h.position.z !== q.hz)) { q.hv = h.visible; q.hx = h.position.x; q.hy = h.position.y; q.hz = h.position.z; this.measure(q); }
      if (q.r !== ALWAYS || q.strips) {
        const p = o.position, s = o.scale, k = o.quaternion;
        if (q.moving > 0 || q.kids !== o.children.length || q.sx !== s.x || q.sy !== s.y || q.sz !== s.z || q.rx !== k.x || q.ry !== k.y || q.rz !== k.z) this.measure(q);
        else if (p.x !== q.px || p.y !== q.py || p.z !== q.pz) { q.x += p.x - q.px; q.y += p.y - q.py; q.z += p.z - q.pz; q.px = p.x; q.py = p.y; q.pz = p.z; }
        if (q.strips) {
          if (o.count !== q.count || o.instanceMatrix.version !== q.ver || p.x || p.y || p.z || s.x !== 1 || s.y !== 1 || s.z !== 1 || k.w !== 1) { q.strips = null; if (window.__cullLog) window.__cullLog('strips dropped', o); }
          else { for (const t of this.dress(q)) { const b = t.boundingSphere, c = b.center; if (!(q.clip && this.gone(q.clip, c.x, c.y, c.z, b.radius)) && !far(q, c.x, c.y, c.z, b.radius) && this.sees(c.x, c.y, c.z, b.radius)) { const u = t.userData; if (u.forms.length > 1) { u.at = level(twins(o.geometry), Math.hypot(c.x - eye[12], c.y - eye[13], c.z - eye[14]) - b.radius, u.k, dot, u.at); t.geometry = u.forms[u.at]; } out.push(t); } } continue; }
        }
        if (q.clip && this.gone(q.clip, q.x, q.y, q.z, q.r)) continue;
        if (far(q, q.x, q.y, q.z, q.r) || !this.sees(q.x, q.y, q.z, q.r)) continue;
      }
      out.push(o);
    }
    // the balls are looked at again in turn, all of them about once a second
    for (let work = 0, i = 0; work < 420 && i < 120 && all.length; i++) {
      const o = all[this.at = (this.at + 1) % all.length], q = this.rec.get(o); if (!q) continue;
      if (q.r === ALWAYS && !o.isInstancedMesh && !q.o.children.length) continue;
      this.measure(q); work += q.n;
    }
    this.stats.tops = all.length; this.stats.kept = out.length; root.children = out;
    // (everything's place is worked out here, not in three.js's own round: the batches need it)
    const sc = this.scene; sc.updateMatrixWorld(); sc.matrixWorldAutoUpdate = false; this.batches.fill(out, cam);
  }
  // In which order things are drawn: near before far, so that what is hidden is not painted first and covered after (for
  // renderer.setOpaqueSort). By rough steps, a fifth further each; within a step like after like, as three.js does it.
  // A thing counts as at least half its own size away: the ground and the hills come after what stands on them,
  // and what is spread out over a ground (userData.over: a carpet of leaves) comes before the ground it hides
  place(i) {
    const o = i.object, g = o.geometry, E = this.eye; let B = o.isInstancedMesh && o.boundingSphere || g.boundingSphere, d;
    if (o.userData.near !== undefined) d = o.userData.near; else { if (!B) { if (g.boundingSphere === null) g.computeBoundingSphere(); B = g.boundingSphere; } const r = B.radius * o.matrixWorld.getMaxScaleOnAxis(); V.copy(B.center).applyMatrix4(o.matrixWorld); d = Math.max(Math.hypot(V.x - E.x, V.y - E.y, V.z - E.z) - r, 0.5 * r); }
    i.of = o; i.when = this.count; return i.step = (d < 1e9 ? step(d) : 999) - (o.userData.over ? 0.5 : 0);
  }
  order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.when === this.count && a.of === a.object ? a.step : this.place(a)) - (b.when === this.count && b.of === b.object ? b.step : this.place(b)) || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
  end() { this.root.children = this.all; this.scene.matrixWorldAutoUpdate = true; this.batches.end(); }
}
const ID = new THREE.Matrix4();
// is its place not there yet, or gone altogether? (world.js sweep puts the plane of such a front out of the world.) Then
// nothing of it can be seen, however large it is and however it moves
const shut = (clip) => { for (const p of clip) if (p.constant < -1e8) return true; return false; };
// does the fog hide all of it?
function foggy(top) { let all = true; top.traverse(o => { if (o.isLight) all = false; if (o.material) for (const m of [].concat(o.material)) if (m.fog === false || m.isShaderMaterial) all = false; }); return all; }
// the planes that cut a thing, if they cut all of it (a part whose material takes no planes is drawn whole)
function clipOf(top) {
  const c = top.userData.clip; if (!c || !c.length) return null; let all = true;
  top.traverse(o => { if (o.isLight) all = false; if (o.material) for (const m of [].concat(o.material)) if (!m.clippingPlanes || !c.every(p => m.clippingPlanes.includes(p)) || (m.isShaderMaterial && !m.clipping)) all = false; });
  return all ? c : null;
}
