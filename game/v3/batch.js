// One call for many (2026-12-22). Every separate thing in the picture is a call to the graphics card, and in a browser each
// of them is a good deal of work for the processor: a phone has time for a few hundred in one turn of its screen, and her
// room took a thousand. Most of them are the same few shapes in the same few materials: the books' covers, the drawers of
// six chests, the bars of a bed. Here such a group is drawn by one call, as instances.
// The scenes need not know. Each thing stays where it is in its scene, is moved, turned, hidden and shown there as before;
// only its own drawing is switched off (its layer), and before each picture the places of all that are in view are
// written into the group's list, which is sent to the card only when it has changed. A thing whose material or shape is
// changed as the level runs is drawn by itself again, for as long as it does not match its group.
// Left alone: what is see-through (it must be drawn in its own order), what has a hook of its own round its drawing, the
// ground that comes up in a wave (world.js waveMat), and materials whose own shader works with a thing's place without
// knowing of instances (unaware).
// Self-check: window.__batchOff = true draws everything one by one, as before: the picture must be the same.
import * as THREE from 'three';

const NOHOOK = THREE.Object3D.prototype.onBeforeRender, NOHOOK2 = THREE.Object3D.prototype.onAfterRender, HIDDEN = 0, SHOWN = 1;
const V = new THREE.Vector3();

// does the material's own shader change take a thing's place from modelMatrix alone?
function unaware(m) {
  if (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) return false;
  if (/buildWave/.test(m.customProgramCacheKey())) return true;
  const L = THREE.ShaderLib.physical, sh = { uniforms: THREE.UniformsUtils.clone(L.uniforms), vertexShader: L.vertexShader, fragmentShader: L.fragmentShader, defines: {} };
  try { m.onBeforeCompile(sh, null); } catch { return true; }
  const own = sh.vertexShader.replace(/#ifdef USE_INSTANCING\s[\s\S]*?#endif/g, '');
  return /modelMatrix \* vec4\(|mat3\(modelMatrix\)/.test(own);
}

export class Batches {
  constructor(culler) {
    this.culler = culler; this.on = true; this.groups = []; this.of = new Map(); this.stats = { calls: 0, things: 0, strays: 0 };
    const mats = new Map(), root = culler.root;
    const fits = (m) => { let k = mats.get(m); if (k === undefined) mats.set(m, k = !Array.isArray(m) && m.isMeshStandardMaterial && !m.transparent && !unaware(m)); return k; };
    root.updateMatrixWorld();
    const by = new Map();
    for (const top of root.children) top.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences && o.morphTargetInfluences.length) return;
      if (o.onBeforeRender !== NOHOOK || o.onAfterRender !== NOHOOK2 || o.layers.mask !== 1 || o.renderOrder !== 0 || o.customDepthMaterial || !o.frustumCulled || !fits(o.material)) return;
      const g = o.geometry; if (Object.values(g.attributes).some(a => a.isInstancedBufferAttribute)) return;
      const cw = o.matrixWorld.determinant() < 0, k = `${g.id}|${o.material.id}|${o.castShadow}|${o.receiveShadow}|${cw}`;
      let G = by.get(k); if (!G) by.set(k, G = { g, m: o.material, cast: o.castShadow, recv: o.receiveShadow, cw, all: [] }); G.all.push([o, top]);
    });
    // a material goes over as a whole: drawn both ways it would need two programs
    const worth = new Set(); for (const G of by.values()) if (G.all.length > 1) worth.add(G.m);
    this.tops = new Map();
    for (const G of by.values()) {
      if (!worth.has(G.m)) continue;
      if (G.g.boundingSphere === null) G.g.computeBoundingSphere();
      const n = G.all.length, im = G.im = new THREE.InstancedMesh(G.g, G.m, 1); im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setMatrixAt(0, new THREE.Matrix4()); im.count = 1; im.castShadow = G.cast; im.receiveShadow = G.recv; im.frustumCulled = false; im.matrixAutoUpdate = false; im.boundingSphere = new THREE.Sphere(); im.name = G.all[0][0].name;
      if (G.cw) { im.matrix.elements[0] = -1; im.matrixWorld.copy(im.matrix); }                  // (mirrored things: the whole group is mirrored, and each place back again)
      // in view first, then those of which only the shadow is: the shadows' picture takes them all
      G.seen = G.n = 1; im.onBeforeShadow = () => { im.count = G.n; }; im.onBeforeRender = () => { im.count = G.seen; };
      G.a = []; G.b = [];
      this.groups.push(G); G.all.forEach(([o, top], i) => { this.of.set(o, i ? NONE : [im]); o.layers.mask = HIDDEN; let L = this.tops.get(top); if (!L) this.tops.set(top, L = []); L.push({ o, G, top }); });
      G.all = n;
    }
  }
  drawn(o) { return this.on ? this.of.get(o) || null : null; }
  show() { for (const L of this.tops.values()) for (const e of L) e.o.layers.mask = SHOWN; }
  each(f) { for (const G of this.groups) f(G.im); }
  fill(tops) {
    const off = !!window.__batchOff, C = this.culler, view = C.view.planes, shade = C.shade.planes, shadeOn = C.shadeOn; let strays = 0, things = 0;
    for (const G of this.groups) { G.a.length = 0; G.b.length = 0; }
    const out = (P, r) => { for (let i = 0; i < 6; i++) { const n = P[i].normal; if (n.x * V.x + n.y * V.y + n.z * V.z + P[i].constant < -r) return true; } return false; };
    for (let t = tops.length - 1; t >= 0; t--) {
      const L = this.tops.get(tops[t]); if (!L) continue;
      for (let i = 0; i < L.length; i++) {
        const e = L[i], o = e.o, G = e.G, own = off || o.material !== G.m || o.geometry !== G.g || o.castShadow !== G.cast || o.receiveShadow !== G.recv;
        if (own) { if (!off) strays++; o.layers.mask = SHOWN; continue; }
        o.layers.mask = HIDDEN;
        let q = o; while (q && q.visible && q !== e.top) q = q.parent; if (!q || !q.visible) continue;      // (hidden, or taken out)
        const M = o.matrixWorld, B = G.g.boundingSphere, r = B.radius * M.getMaxScaleOnAxis(); V.copy(B.center).applyMatrix4(M);
        if (!out(view, r)) G.a.push(M.elements); else if (shadeOn && G.cast && !out(shade, r)) G.b.push(M.elements);
      }
    }
    let calls = 0;
    for (const G of this.groups) {
      const n = G.a.length + G.b.length; G.seen = G.a.length; G.n = n; if (!n) continue;
      const A = G.im.instanceMatrix.array; let k = 0, moved = false;
      for (const L of [G.a, G.b]) for (let i = 0; i < L.length; i++) { const e = L[i]; for (let j = 0; j < 16; j++, k++) { const v = Math.fround(G.cw && !(j & 3) ? -e[j] : e[j]); if (A[k] !== v) { A[k] = v; moved = true; } } }
      if (moved) { const at = G.im.instanceMatrix; at.clearUpdateRanges(); at.addUpdateRange(0, n * 16); at.needsUpdate = true; }
      G.im.count = n; tops.push(G.im); calls++; things += n;
    }
    this.stats.calls = calls; this.stats.things = things; this.stats.strays = strays;
  }
}
const NONE = [];
