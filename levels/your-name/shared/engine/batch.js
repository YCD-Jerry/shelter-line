// One call for many. Every separate thing in the picture is a call to the graphics card, and in a browser each of them is
// a good deal of work for the processor: a phone has time for a few hundred in one turn of its screen, and a hillside of
// flowers took nine hundred. Most of them are the same few shapes in the same few materials: the heads of the flowers, the
// doors of a house, the parts of the poles along a street. Here such a group is drawn by one call, as instances.
// The scenes need not know. Each thing stays where it is in its scene, is moved, turned, hidden, shown and answers as
// before; only its own drawing is switched off (its layer) while a picture is drawn, and the places of all that are in view
// are written into the group's list. The list is sent to the card only from the first place on that has changed.
// Left alone: what is see-through (it must be drawn in its own order), what has a hook of its own round its drawing, large
// fields (cull.js cuts them into strips), and materials whose shader works with a thing's place without knowing of
// instances (unaware). A thing whose material or shape is changed as the level runs is drawn by itself for that time.
// Far off a thing is drawn as its lighter twin (twins.js), each by itself: a field of flowers, a wood, an avenue is taken
// apart into its single plants, those out of the picture are left out, and each plant goes into the list of the twin that
// is right for it. What is drawn alone changes its shape for the length of the picture.
// Things that are alike but for one number of their own (a lantern: how many of its lamps burn) are drawn together too: their
// material says so by a name (material.userData.like, the same for all that look the same), each thing holds its number
// (mesh.userData.own = { value }), and the shader takes it from `attribute float aOwn` where it is drawn by a list
// (#ifdef USE_INSTANCING), from its own uniform where it is drawn alone.
// A glow whose opacity is 0 (a lamp that waits for its tap) is not drawn at all.
// To check it: window.__batchOff = true draws everything one by one; the picture must be the same.
import * as THREE from 'three';
import { twins, level, dots } from './twins.js';

const PLAIN = THREE.Object3D.prototype, HIDDEN = 0, SHOWN = 1, FEW = 200, SWARM = 1500;      // (FEW: a field of more instances than this is one call well spent; SWARM: with lighter twins it is worth taking apart up to here)
const V = new THREE.Vector3(), NONE = [];
// near before far, in rough steps, a fifth further each (cull.js order): what is hidden need not be painted first
export const step = (d) => d > 0 ? Math.floor(3.8 * Math.log2(1 + d)) : 0;
const note = (q, s, d, r) => { s.far = step(d); if (d < q.near) q.near = d; if (r > q.big) q.big = r; }, nearest = (a, b) => a.far - b.far, BROAD = 0.6;      // (BROAD: metres; a list of smaller things is not put in order, they hide little)

// does the material's own shader change take a thing's place from modelMatrix alone?
function unaware(m) {
  if (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) return false;
  const L = THREE.ShaderLib[m.isMeshDepthMaterial ? 'depth' : m.isMeshBasicMaterial ? 'basic' : 'physical'], sh = { uniforms: THREE.UniformsUtils.clone(L.uniforms), vertexShader: L.vertexShader, fragmentShader: L.fragmentShader, defines: {} };
  try { m.onBeforeCompile(sh, null); } catch { return true; }
  return /modelMatrix\s*\*\s*vec4\(|mat3\(\s*modelMatrix\s*\)|modelMatrix\s*\[/.test(sh.vertexShader.replace(/#ifdef USE_INSTANCING\s[\s\S]*?#endif/g, ''));
}

const KNOWN = new WeakMap(), fits = (m) => { let k = KNOWN.get(m); if (k === undefined) KNOWN.set(m, k = !Array.isArray(m) && (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshDepthMaterial) && !m.transparent && !unaware(m)); return k; };
// The hooks round a thing's drawing that are known here. crown (plants.js lightShade); tiers (models/leaves.js levels, places/conifers.js): several versions
// in one shape, [first corner, how many, up to how many metres], a single thing takes the one for how far it stands, its shadow the one
// the shape is set to; shade (leaves.js lighter): a part of it throws its shadow, if the hook still knows the shape (once pack.js has
// given the thing another one it does not, and all of it throws one: `whole`). What has any other is drawn by itself
// (grove: a few trees in one field, each with its versions. Taken apart, all trees of a kind are one call for each version, and not one for each tree)
const grove = (o) => { const L = o.isInstancedMesh && o.onBeforeRender.levels; return !!L && L[0][1] >= 600 && o.instanceMatrix.count <= FEW && o.instanceMatrix.usage === THREE.StaticDrawUsage; };
const crownOf = (o) => o.onBeforeRender.crown || null, tiersOf = (o) => (!o.isInstancedMesh || grove(o)) && o.onBeforeRender.levels || null, shadeOf = (o) => o.onBeforeShadow.shade || null, own = (o, ...K) => K.some(k => o[k] !== PLAIN[k]);
const hooked = (o) => !crownOf(o) && (!tiersOf(o) && own(o, 'onBeforeRender', 'onAfterRender') || !shadeOf(o) && own(o, 'onBeforeShadow', 'onAfterShadow'));
// may it be drawn with others like it, as instances of a list?
function joins(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || (o.morphTargetInfluences && o.morphTargetInfluences.length) || o.isInstancedMesh && o.morphTexture) return false;
  if (hooked(o) || o.layers.mask !== SHOWN || o.renderOrder !== 0 || (!o.isInstancedMesh && !o.frustumCulled) || !fits(o.material) || o.customDepthMaterial && !fits(o.customDepthMaterial)) return false;
  return !Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute);
}
// a field that is taken apart, each of its things by itself (cull.js asks: then it need not cut it into strips)
export const swarm = (o) => o.isInstancedMesh && o.instanceMatrix.count <= SWARM && o.instanceMatrix.count > 1 && o.instanceMatrix.usage === THREE.StaticDrawUsage && twins(o.geometry).length > 0 && !shadeOf(o) && joins(o);
export const groves = (o) => grove(o) && joins(o), apart = (o) => swarm(o) || groves(o);      // (cull.js does not cut them)
// what makes two things one kind: the material, or its name where only a number of their own sets them apart (and what cuts them off at a change of scene)
const PLANES = new Map(), kindOf = (o) => { const m = o.material, l = !o.isInstancedMesh && o.userData.own && m.userData.like; return l ? `${l} ${(m.clippingPlanes || []).map(p => { if (!PLANES.has(p)) PLANES.set(p, PLANES.size); return PLANES.get(p); })}` : m.id; };
// light that is only added, with nothing of its own in its shader: at opacity 0 there is nothing to see
const faint = (o) => (o.isSprite || o.isMesh && o.material.isMeshBasicMaterial) && o.material.transparent && !o.material.depthWrite && o.material.blending === THREE.AdditiveBlending && o.material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
// the same shape, but only a part of it
const part = (g, range) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.groups = g.groups; h.userData = g.userData; h.name = g.name; h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; if (range) h.setDrawRange(range.start, range.count); return h; };
// a conifer brings two versions of itself in one shape, for near and for far (places/conifers.js). Its own hook chooses between them, but a
// clone of it has no hook, and was drawn in full however far it stood
const partsOf = (g) => { const P = g.userData.parts; return P && P.near && P.far && P.far.count < g.drawRange.count ? P : null; };
// the shapes a thing is drawn by, from the full one to the lightest, with what each leaves out (metres)
function ladder(g, crown, tiers, shade) {
  if (tiers) return tiers.map(([start, count, upto], i) => ({ g: part(g, { start, count }), e: 0, upto: i < tiers.length - 1 ? upto : Infinity })); if (shade) return [{ g, e: 0 }];
  const L = twins(g).map(t => ({ g: t.g, e: t.e })), P = partsOf(g); if (P) return [{ g, e: 0 }, { g: part(g, P.far), e: 0.018 }]; if (!crown) return [{ g, e: 0 }, ...L];
  const full = { g: crown.part.count < g.index.count ? part(g, crown.part) : g, e: 0 }; return L.length && L[0].e < 0.04 ? [full, ...L] : [full, { g: part(g, crown.half), e: 0.026 }, ...L];
}

export class Batches {
  constructor(culler) {
    this.culler = culler; this.groups = []; this.of = new Map(); this.tops = new Map(); this.alone = new Map(); this.faint = new Map(); this.off = []; this.swapped = []; this.stats = { calls: 0, things: 0, strays: 0 };
    const root = culler.root, by = new Map(), solo = (o, top) => { if (!o.isMesh || Array.isArray(o.material) || !twins(o.geometry).length || hooked(o) || tiersOf(o) || shadeOf(o) || o.material.transparent) return; let L = this.alone.get(top); if (!L) this.alone.set(top, L = []); L.push({ o, at: 0 }); };
    root.updateMatrixWorld();
    for (const top of root.children) top.traverse(o => {
      if (faint(o)) { let L = this.faint.get(top); if (!L) this.faint.set(top, L = []); L.push(o); return; }
      if (!o.isMesh || o === top && culler.rec.get(o)?.strips) return; if (!joins(o) || o.isInstancedMesh && o.instanceMatrix.count > FEW && !swarm(o)) { solo(o, top); return; }
      const g = o.geometry, cw = o.matrixWorld.determinant() < 0, tint = !!(o.isInstancedMesh && o.instanceColor), crown = crownOf(o), tiers = tiersOf(o), shade = shadeOf(o), own = kindOf(o) !== o.material.id, k = `${g.id}|${kindOf(o)}|${o.castShadow}|${o.receiveShadow}|${cw}|${tint}|${o.customDepthMaterial ? o.customDepthMaterial.id : ''}|${crown ? crown.part.count : ''}|${tiers ? 'T' : ''}|${shade ? shade.start : ''}`;
      let G = by.get(k); if (!G) by.set(k, G = { g, m: o.material, d: o.customDepthMaterial, cast: o.castShadow, recv: o.receiveShadow, cw, tint, own, crown, tiers, shade, whole: !!shade && !!o.onBeforeShadow.of && o.onBeforeShadow.of !== g, all: [] }); G.all.push([o, top]);
    });
    // a material goes over as a whole: drawn both ways it would need two programs
    const worth = new Set(); for (const G of by.values()) if (G.all.length > 1 || apart(G.all[0][0])) worth.add(G.m);
    for (const G of by.values()) {
      if (G.all.length < 2 && !apart(G.all[0][0]) && (!worth.has(G.m) || G.all[0][0].isInstancedMesh)) { solo(...G.all[0]); continue; }
      if (G.g.boundingSphere === null) G.g.computeBoundingSphere();
      const n = G.all.reduce((s, [o]) => s + (o.isInstancedMesh ? o.instanceMatrix.count : 1), 0), name = G.all[0][0].name || G.all[0][1].name, each = !G.shade && twins(G.g).length > 0 || !!G.crown || !!G.tiers || !!partsOf(G.g);
      G.lv = ladder(G.g, G.crown, G.tiers, G.shade); G.lv.forEach((q, i) => {
        if (G.own) { q.g = part(q.g, q.g.drawRange); q.g.setAttribute('aOwn', q.own = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); q.own.setUsage(THREE.DynamicDrawUsage); }
        const im = q.im = new THREE.InstancedMesh(q.g, G.m, 1); im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setMatrixAt(0, new THREE.Matrix4());
        if (G.tint) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
        im.count = 1; im.castShadow = G.cast; im.receiveShadow = G.recv; if (G.d) im.customDepthMaterial = G.d; im.frustumCulled = false; im.matrixAutoUpdate = false; im.boundingSphere = new THREE.Sphere(); im.name = name; im.userData.batch = true;
        if (G.cw) { im.matrix.elements[0] = -1; im.matrixWorld.copy(im.matrix); }                  // (mirrored things: the whole group is mirrored, and each place back again)
        // a: in the view and throwing a shadow; b: in the view only; c: a shadow only (fill). (A crown throws a lighter shadow than itself: plants.js)
        q.seen = q.shade = 1; const less = G.shade ? G.whole ? null : G.shade : G.tiers ? G.g.drawRange : G.crown && q.g.index === G.g.index ? G.crown.shade : partsOf(G.g) ? G.g.userData.parts.few || G.g.userData.parts.far : null; let was = null;
        im.onBeforeShadow = () => { im.count = q.shade; if (less && q.g.drawRange.count !== 0) { was = q.g.drawRange; q.g.drawRange = less; } }; im.onAfterShadow = () => { if (was) { q.g.drawRange = was; was = null; } }; im.onBeforeRender = () => { im.count = q.seen; };
        q.a = []; q.b = []; q.c = []; q.was = []; q.stamps = []; q.near = Infinity; q.big = 0;
      });
      this.groups.push(G);
      G.all.forEach(([o, top], i) => {
        this.of.set(o, i ? NONE : [G.lv[0].im]); const balls = o === top && culler.rec.has(o) && culler.rec.get(o).balls; let L = this.tops.get(top); if (!L) this.tops.set(top, L = []); const c = o.isInstancedMesh ? o.instanceMatrix.count : 1, e = { o, G, top, m: o.material, own: G.own ? o.userData.own : null, val: NaN, M: new Float64Array(16), W: new Float32Array(c * 16), C: G.tint ? new Float32Array(c * 3) : null, n: 0, ver: -1, tver: -1, stamp: 0, far: 0, one: null }; L.push(e);
        if (each) e.one = Array.from({ length: c }, (_, j) => ({ own: G.own ? o.userData.own : null, W: c > 1 ? e.W.subarray(j * 16, j * 16 + 16) : e.W, C: e.C ? e.C.subarray(j * 3, j * 3 + 3) : null, n: 1, stamp: 0, x: 0, y: 0, z: 0, r: 0, k: 1, at: 0, far: 0, ball: balls && balls[j] }));
      });
      G.all = null;
    }
  }
  // the group's own mesh for the first of its things, nothing for the others; null: this one is drawn by itself (warm.js, stream.js)
  drawn(o) { return this.of.get(o) || null; }
  each(f) { for (const G of this.groups) for (const q of G.lv) f(q.im); for (const L of this.alone.values()) for (const { o } of L) for (const t of twins(o.geometry)) f({ isMesh: true, isInstancedMesh: true, geometry: t.g, material: o.material, customDepthMaterial: o.customDepthMaterial }); }
  // every shape a thing may be drawn by (stream.js)
  forms(o) { const L = this.tops.get(topOf(o, this.culler.root)), e = L && L.find(e => e.o === o); return e ? e.G.lv.map(q => q.g) : [o.geometry, ...twins(o.geometry).map(t => t.g)]; }
  // where a thing's instances stand in the world, worked out again only if it or they have moved
  sync(e) {
    const o = e.o, A = o.matrixWorld.elements, M = e.M, many = o.isInstancedMesh; let moved = many && (o.instanceMatrix.version !== e.ver || o.count !== e.n || (e.C && o.instanceColor.version !== e.tver));
    for (let j = 0; j < 16; j++) if (M[j] !== A[j]) { M[j] = A[j]; moved = true; }
    if (e.own && e.val !== e.own.value) { e.val = e.own.value; moved = true; }
    if (!moved && e.stamp) return; e.stamp++; const W = e.W;
    if (!many) { W.set(A); e.n = 1; }
    else {
      const I = o.instanceMatrix.array; e.ver = o.instanceMatrix.version; e.n = o.count; if (e.C) { e.C.set(o.instanceColor.array.subarray(0, e.n * 3)); e.tver = o.instanceColor.version; }
      for (let k = 0; k < e.n * 16; k += 4) { const x = I[k], y = I[k + 1], z = I[k + 2], w = I[k + 3]; for (let j = 0; j < 4; j++) W[k + j] = A[j] * x + A[4 + j] * y + A[8 + j] * z + A[12 + j] * w; }
    }
    if (e.G.cw) for (let k = 0; k < e.n * 16; k += 4) W[k] = -W[k];
    if (e.one) { const B = e.G.g.boundingSphere, { x, y, z } = B.center, s = e.G.cw ? -1 : 1; for (let i = 0; i < e.n; i++) { const q = e.one[i], w = q.W; q.stamp = e.stamp; q.x = s * (w[0] * x + w[4] * y + w[8] * z + w[12]); q.y = w[1] * x + w[5] * y + w[9] * z + w[13]; q.z = w[2] * x + w[6] * y + w[10] * z + w[14]; q.k = Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10])); q.r = B.radius * q.k; } }
  }
  // before a picture: tops, the things cull.js found in view (every place in the world worked out). Adds the groups to it
  fill(tops, cam) {
    const off = !!window.__batchOff, C = this.culler, view = C.view.planes, shade = C.shade.planes, shadeOn = C.shadeOn, eye = cam.matrixWorld.elements, ex = eye[12], ey = eye[13], ez = eye[14], dot = dots(cam, C.lines), thin = cam.userData.thin !== undefined; let strays = 0, things = 0, calls = 0;
    const out = (P, x, y, z, r) => { for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return true; } return false; };
    for (let t = tops.length - 1; t >= 0; t--) {
      const A = this.alone.get(tops[t]); if (A && !off) for (const s of A) { const o = s.o, T = twins(o.geometry); if (!T.length || !o.visible) continue; const many = o.isInstancedMesh, B = many ? o.boundingSphere : o.geometry.boundingSphere; if (!B) continue; const k = o.matrixWorld.getMaxScaleOnAxis(); V.copy(B.center).applyMatrix4(o.matrixWorld);
        s.at = level(T, Math.hypot(V.x - ex, V.y - ey, V.z - ez) - B.radius * k, many ? B.radius / o.geometry.boundingSphere.radius * k : k, dot, s.at); if (s.at) { this.swapped.push(o, o.geometry); o.geometry = T[s.at - 1].g; } }
      const N = this.faint.get(tops[t]); if (N && !off) for (const o of N) if (o.material.opacity === 0 && o.layers.mask === SHOWN) { o.layers.mask = HIDDEN; this.off.push(o); }
      const L = this.tops.get(tops[t]), rec = C.rec.get(tops[t]), clip = rec && rec.clip; if (!L) continue;      // (clip: at a change of scene, what lies wholly beyond the front is left out)
      for (let i = 0; i < L.length; i++) {
        const e = L[i], o = e.o, G = e.G;
        if (off || o.material !== e.m || o.geometry !== G.g || o.castShadow !== G.cast || o.receiveShadow !== G.recv) { if (!off) strays++; continue; }
        o.layers.mask = HIDDEN; this.off.push(o);
        let q = o; while (q && q.visible && q !== e.top) q = q.parent; if (!q || !q.visible) continue;      // (hidden, or taken out)
        const many = o.isInstancedMesh, B = many ? o.boundingSphere : G.g.boundingSphere, r = many && !o.frustumCulled ? Infinity : B ? B.radius * o.matrixWorld.getMaxScaleOnAxis() : Infinity; if (B) V.copy(B.center).applyMatrix4(o.matrixWorld);
        const seen = r === Infinity || !out(view, V.x, V.y, V.z, r), dark = shadeOn && G.cast && (r === Infinity || !out(shade, V.x, V.y, V.z, r)); if (!seen && !dark || clip && r < Infinity && C.gone(clip, V.x, V.y, V.z, r)) continue;
        this.sync(e); if (!e.one) { const q = G.lv[0]; if (seen) note(q, e, r === Infinity ? 0 : Math.hypot(V.x - ex, V.y - ey, V.z - ez) - r, r); (seen ? dark ? q.a : q.b : q.c).push(e); continue; }
        // each by itself: is it in the picture, and which of its twins is right for it?
        const whole = r === Infinity ? 0 : Math.hypot(V.x - ex, V.y - ey, V.z - ez) - r;
        // (a tree that comes in versions: 2 m round it for the wind. One of a field takes the version its strip would take, or in a small mirror the coarsest)
        for (let k = 0; k < e.n; k++) { const s = e.one[k], R = G.tiers ? s.r + 2 : s.r, S = seen && (!many || !out(view, s.x, s.y, s.z, R)), D = dark && (!many || !out(shade, s.x, s.y, s.z, R)); if (!S && !D || clip && many && C.gone(clip, s.x, s.y, s.z, R)) continue; const d = Math.sqrt((s.x - ex) ** 2 + (s.y - ey) ** 2 + (s.z - ez) ** 2) - s.r; if (G.tiers) { s.at = S ? 0 : G.lv.length - 1; const B = s.ball, D = many ? thin && !G.tiers.plain ? 1e9 : B ? Math.hypot(B.center.x - ex, B.center.y - ey, B.center.z - ez) - B.radius : whole : G.tiers.plain ? d : d / s.k; while (D >= G.lv[s.at].upto) s.at++; } else s.at = level(G.up || (G.up = G.lv.slice(1)), d, s.k, dot, s.at); const q = G.lv[s.at]; if (S) note(q, s, d, s.r); (S ? D ? q.a : q.b : q.c).push(s); }
      }
    }
    for (const g of this.groups) for (const G of g.lv) {
      // Both pictures draw the list from its start: the view a, b (c), the shadows a, c (b). So the shorter one of b and c is what one of them draws in vain
      const na = G.a.length, nb = G.b.length, nc = G.c.length, all = na + nb + nc; if (!all) continue; if (G.big > BROAD) { if (na > 1) G.a.sort(nearest); if (nb > 1) G.b.sort(nearest); } G.im.userData.near = Math.max(G.near, 0.5 * G.big); G.near = Infinity; G.big = 0; const turn = nc > nb, L = turn ? G.c.concat(G.a, G.b) : nb + nc ? G.a.concat(G.b, G.c) : G.a, toView = turn ? all : na + nb, toShade = turn ? nc + na : nc ? all : na;
      // from the first thing on that is another one than last time, or has moved, the list is written again
      const D = G.im.instanceMatrix, T = G.im.instanceColor, F = G.own; let k = 0, from = -1; G.seen = G.shade = 0;
      for (let i = 0; i < all; i++) {
        const e = L[i]; if (from < 0 && (G.was[i] !== e || G.stamps[i] !== e.stamp)) from = k;
        if (from >= 0) { G.was[i] = e; G.stamps[i] = e.stamp; D.array.set(e.n * 16 === e.W.length ? e.W : e.W.subarray(0, e.n * 16), k * 16); if (T) T.array.set(e.n * 3 === e.C.length ? e.C : e.C.subarray(0, e.n * 3), k * 3); if (F) F.array[k] = e.own.value; }
        k += e.n; if (i < toView) G.seen = k; if (i < toShade) G.shade = k;
      }
      if (from >= 0 && k > from) for (const [a, w] of [[D, 16], [T, 3], [F, 1]]) if (a) { const q = a.updateRanges[0]; let i = from * w, z = k * w; if (q) { i = Math.min(i, q.start); z = Math.max(z, q.start + q.count); } a.clearUpdateRanges(); a.addUpdateRange(i, z - i); a.needsUpdate = true; }      // (q: written before, but no picture was drawn since)
      G.im.count = k; if (k) { tops.push(G.im); calls++; } things += all; G.a.length = G.b.length = G.c.length = 0;
    }
    this.stats.calls = calls; this.stats.things = things; this.stats.strays = strays;
  }
  // after it: everything is its own again (a mirror, a tool that looks through the scene)
  end() { for (const o of this.off) o.layers.mask = SHOWN; this.off.length = 0; const S = this.swapped; for (let i = 0; i < S.length; i += 2) S[i].geometry = S[i + 1]; S.length = 0; }
}
const topOf = (o, root) => { while (o.parent && o.parent !== root) o = o.parent; return o; };
