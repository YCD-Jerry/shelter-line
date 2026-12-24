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
// To check it: window.__batchOff = true draws everything one by one; the picture must be the same.
import * as THREE from 'three';

const NOHOOK = THREE.Object3D.prototype.onBeforeRender, NOHOOK2 = THREE.Object3D.prototype.onAfterRender, HIDDEN = 0, SHOWN = 1, FEW = 200;      // (FEW: a field of more instances than this is one call well spent)
const V = new THREE.Vector3(), NONE = [];

// does the material's own shader change take a thing's place from modelMatrix alone?
function unaware(m) {
  if (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) return false;
  const L = THREE.ShaderLib[m.isMeshBasicMaterial ? 'basic' : 'physical'], sh = { uniforms: THREE.UniformsUtils.clone(L.uniforms), vertexShader: L.vertexShader, fragmentShader: L.fragmentShader, defines: {} };
  try { m.onBeforeCompile(sh, null); } catch { return true; }
  return /modelMatrix\s*\*\s*vec4\(|mat3\(\s*modelMatrix\s*\)|modelMatrix\s*\[/.test(sh.vertexShader.replace(/#ifdef USE_INSTANCING\s[\s\S]*?#endif/g, ''));
}

export class Batches {
  constructor(culler) {
    this.culler = culler; this.groups = []; this.of = new Map(); this.tops = new Map(); this.off = []; this.stats = { calls: 0, things: 0, strays: 0 };
    const mats = new Map(), root = culler.root, by = new Map(), fits = (m) => { let k = mats.get(m); if (k === undefined) mats.set(m, k = !Array.isArray(m) && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && !m.transparent && !unaware(m)); return k; };
    root.updateMatrixWorld();
    for (const top of root.children) top.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || (o.morphTargetInfluences && o.morphTargetInfluences.length) || (o.isInstancedMesh && (o.instanceMatrix.count > FEW || o.morphTexture || (o === top && culler.rec.get(o)?.strips)))) return;
      if (o.onBeforeRender !== NOHOOK || o.onAfterRender !== NOHOOK2 || Object.hasOwn(o, 'onBeforeShadow') || Object.hasOwn(o, 'onAfterShadow') || o.layers.mask !== SHOWN || o.renderOrder !== 0 || o.customDepthMaterial || (!o.isInstancedMesh && !o.frustumCulled) || !fits(o.material)) return;
      const g = o.geometry; if (Object.values(g.attributes).some(a => a.isInstancedBufferAttribute)) return;
      const cw = o.matrixWorld.determinant() < 0, tint = !!(o.isInstancedMesh && o.instanceColor), k = `${g.id}|${o.material.id}|${o.castShadow}|${o.receiveShadow}|${cw}|${tint}`;
      let G = by.get(k); if (!G) by.set(k, G = { g, m: o.material, cast: o.castShadow, recv: o.receiveShadow, cw, tint, all: [] }); G.all.push([o, top]);
    });
    // a material goes over as a whole: drawn both ways it would need two programs
    const worth = new Set(); for (const G of by.values()) if (G.all.length > 1) worth.add(G.m);
    for (const G of by.values()) {
      if (G.all.length < 2 && (!worth.has(G.m) || G.all[0][0].isInstancedMesh)) continue;
      if (G.g.boundingSphere === null) G.g.computeBoundingSphere();
      const n = G.all.reduce((s, [o]) => s + (o.isInstancedMesh ? o.instanceMatrix.count : 1), 0), im = G.im = new THREE.InstancedMesh(G.g, G.m, 1);
      im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setMatrixAt(0, new THREE.Matrix4());
      if (G.tint) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      im.count = 1; im.castShadow = G.cast; im.receiveShadow = G.recv; im.frustumCulled = false; im.matrixAutoUpdate = false; im.boundingSphere = new THREE.Sphere(); im.name = G.all[0][0].name || G.all[0][1].name; im.userData.batch = true;
      if (G.cw) { im.matrix.elements[0] = -1; im.matrixWorld.copy(im.matrix); }                  // (mirrored things: the whole group is mirrored, and each place back again)
      // a: in the view and throwing a shadow; b: in the view only; c: a shadow only (fill)
      G.seen = G.shade = 1; im.onBeforeShadow = () => { im.count = G.shade; }; im.onBeforeRender = () => { im.count = G.seen; };
      G.a = []; G.b = []; G.c = []; G.was = []; G.stamps = []; this.groups.push(G);
      G.all.forEach(([o, top], i) => { this.of.set(o, i ? NONE : [im]); let L = this.tops.get(top); if (!L) this.tops.set(top, L = []); const c = o.isInstancedMesh ? o.instanceMatrix.count : 1; L.push({ o, G, top, M: new Float64Array(16), W: new Float32Array(c * 16), C: G.tint ? new Float32Array(c * 3) : null, n: 0, ver: -1, tver: -1, stamp: 0 }); });
      G.all = null;
    }
  }
  // the group's own mesh for the first of its things, nothing for the others; null: this one is drawn by itself (warm.js, stream.js)
  drawn(o) { return this.of.get(o) || null; }
  each(f) { for (const G of this.groups) f(G.im); }
  // where a thing's instances stand in the world, worked out again only if it or they have moved
  sync(e) {
    const o = e.o, A = o.matrixWorld.elements, M = e.M, many = o.isInstancedMesh; let moved = many && (o.instanceMatrix.version !== e.ver || o.count !== e.n || (e.C && o.instanceColor.version !== e.tver));
    for (let j = 0; j < 16; j++) if (M[j] !== A[j]) { M[j] = A[j]; moved = true; }
    if (!moved && e.stamp) return; e.stamp++; const W = e.W;
    if (!many) { W.set(A); e.n = 1; }
    else {
      const I = o.instanceMatrix.array; e.ver = o.instanceMatrix.version; e.n = o.count; if (e.C) { e.C.set(o.instanceColor.array.subarray(0, e.n * 3)); e.tver = o.instanceColor.version; }
      for (let k = 0; k < e.n * 16; k += 4) { const x = I[k], y = I[k + 1], z = I[k + 2], w = I[k + 3]; for (let j = 0; j < 4; j++) W[k + j] = A[j] * x + A[4 + j] * y + A[8 + j] * z + A[12 + j] * w; }
    }
    if (e.G.cw) for (let k = 0; k < e.n * 16; k += 4) W[k] = -W[k];
  }
  // before a picture: tops, the things cull.js found in view (every place in the world worked out). Adds the groups to it
  fill(tops) {
    const off = !!window.__batchOff, C = this.culler, view = C.view.planes, shade = C.shade.planes, shadeOn = C.shadeOn; let strays = 0, things = 0, calls = 0;
    const out = (P, r) => { for (let i = 0; i < 6; i++) { const n = P[i].normal; if (n.x * V.x + n.y * V.y + n.z * V.z + P[i].constant < -r) return true; } return false; };
    for (let t = tops.length - 1; t >= 0; t--) {
      const L = this.tops.get(tops[t]); if (!L) continue;
      for (let i = 0; i < L.length; i++) {
        const e = L[i], o = e.o, G = e.G;
        if (off || o.material !== G.m || o.geometry !== G.g || o.castShadow !== G.cast || o.receiveShadow !== G.recv) { if (!off) strays++; continue; }
        o.layers.mask = HIDDEN; this.off.push(o);
        let q = o; while (q && q.visible && q !== e.top) q = q.parent; if (!q || !q.visible) continue;      // (hidden, or taken out)
        const many = o.isInstancedMesh, B = many ? o.boundingSphere : G.g.boundingSphere, r = many && !o.frustumCulled ? Infinity : B ? B.radius * o.matrixWorld.getMaxScaleOnAxis() : Infinity; if (B) V.copy(B.center).applyMatrix4(o.matrixWorld);
        const seen = r === Infinity || !out(view, r), dark = shadeOn && G.cast && (r === Infinity || !out(shade, r)); if (seen) (dark ? G.a : G.b).push(e); else if (dark) G.c.push(e); else continue;
        this.sync(e);
      }
    }
    for (const G of this.groups) {
      // Both pictures draw the list from its start: the view a, b (c), the shadows a, c (b). So the shorter one of b and c is what one of them draws in vain
      const na = G.a.length, nb = G.b.length, nc = G.c.length, all = na + nb + nc; if (!all) continue; const turn = nc > nb, L = turn ? G.c.concat(G.a, G.b) : nb + nc ? G.a.concat(G.b, G.c) : G.a, toView = turn ? all : na + nb, toShade = turn ? nc + na : nc ? all : na;
      // from the first thing on that is another one than last time, or has moved, the list is written again
      const D = G.im.instanceMatrix, T = G.im.instanceColor; let k = 0, from = -1; G.seen = G.shade = 0;
      for (let i = 0; i < all; i++) {
        const e = L[i]; if (from < 0 && (G.was[i] !== e || G.stamps[i] !== e.stamp)) from = k;
        if (from >= 0) { G.was[i] = e; G.stamps[i] = e.stamp; D.array.set(e.n * 16 === e.W.length ? e.W : e.W.subarray(0, e.n * 16), k * 16); if (T) T.array.set(e.n * 3 === e.C.length ? e.C : e.C.subarray(0, e.n * 3), k * 3); }
        k += e.n; if (i < toView) G.seen = k; if (i < toShade) G.shade = k;
      }
      if (from >= 0 && k > from) for (const [a, w] of [[D, 16], [T, 3]]) if (a) { const q = a.updateRanges[0]; let i = from * w, z = k * w; if (q) { i = Math.min(i, q.start); z = Math.max(z, q.start + q.count); } a.clearUpdateRanges(); a.addUpdateRange(i, z - i); a.needsUpdate = true; }      // (q: written before, but no picture was drawn since)
      G.im.count = k; if (k) { tops.push(G.im); calls++; } things += all; G.a.length = G.b.length = G.c.length = 0;
    }
    this.stats.calls = calls; this.stats.things = things; this.stats.strays = strays;
  }
  // after it: everything is its own again (a mirror, a tool that looks through the scene)
  end() { for (const o of this.off) o.layers.mask = SHOWN; this.off.length = 0; }
}
