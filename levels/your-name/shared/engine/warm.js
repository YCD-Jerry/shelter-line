// Warm-up before play. A program that is built, or a shape that is sent to the graphics card, the first time it is
// drawn is a freeze in the middle of play, and they come in bursts, at every change of scene. renderer.compile alone
// does not help: it builds each material without the clipping planes a change of scene gives it, and three.js then
// builds it again. So compileAll asks for every program the way it will be used, all at once (the driver builds them
// side by side), and warmUp draws one thing of each kind once.
import * as THREE from 'three';
import { rest } from './steps.js';

// everything the picture is made of, one of each kind: the same shape in the same material needs doing only once
function kinds(scene, culler) {
  const seen = new Set(), all = [];
  scene.traverse(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
    for (const d of (culler && culler.drawn(o)) || [o]) {          // (a field cut into strips is drawn by its strips: cull.js)
      const k = `${d.geometry.id}|${[].concat(d.material).map(m => m.id).join()}|${d.isInstancedMesh ? (d.instanceColor ? 2 : 1) : 0}|${d.castShadow}|${d.customDepthMaterial ? d.customDepthMaterial.id : ''}|${d.isInstancedMesh ? d.id : ''}`;
      if (!seen.has(k)) { seen.add(k); all.push(d); }
    }
  });
  return all;
}

// build every program, with the number of clipping planes it is going to be drawn with
// (gently: another part is being played meanwhile: so few at a time, and what to wait for in between. asked(): all have been asked for; stop(): the rest is not waited for; late(p): is this one not ready? early.js)
export async function compileAll(renderer, scene, cam, culler = null, onStep = null, gently = null, asked = null, stop = null, late = null, aside = []) {
  const by = new Map(), all = kinds(scene, culler), one = new Set();
  for (const o of all) for (const m of [].concat(o.material)) {
    const n = m.clippingPlanes && (!m.isShaderMaterial || m.clipping) ? m.clippingPlanes.length : 0, k = m.id + '|' + (o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0);
    if (one.has(k)) continue; one.add(k);
    if (!by.has(n)) by.set(n, []); by.get(n).push(o);
  }
  const lamps = []; scene.traverseVisible(o => { if (o.isLight) lamps.push(o); }); scene.traverseVisible = (f) => lamps.forEach(f);      // (three.js looks for the lamps in all of it at every call)
  const none = new THREE.Scene(), was = renderer.clippingPlanes, rt = new THREE.WebGLRenderTarget(4, 4), prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt);
  for (const [n, list] of by) {
    // (three.js counts a program's planes from the last picture drawn: draw an empty one with that many)
    renderer.clippingPlanes = Array.from({ length: n }, () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)); renderer.render(none, cam);
    if (!gently) { renderer.compile({ traverse: f => list.forEach(f), traverseVisible() {} }, cam, scene); continue; }
    for (let i = 0; i < list.length; i += gently.few) { const part = list.slice(i, i + gently.few); renderer.compile({ traverse: f => part.forEach(f), traverseVisible() {} }, cam, scene); await gently.rest(); }
  }
  delete scene.traverseVisible; renderer.clippingPlanes = []; renderer.render(none, cam); for (const a of aside) renderer.compile(a.scene, a.cam, a.scene);      // (the small pictures beside it: lamps.js, windows.js. Nobody asked for theirs until the first lamp burned: half a second of standstill each)
  renderer.clippingPlanes = was; renderer.render(none, cam); renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto; rt.dispose(); if (asked) asked();
  return new Promise(done => {
    if (!late && !renderer.extensions.get('KHR_parallel_shader_compile')) return done();
    const t0 = performance.now(), P = renderer.info.programs.slice(), wait = () => {
      const left = P.filter(late || (p => !p.isReady())).length; if (onStep) onStep(1 - left / Math.max(1, P.length));
      if (left && performance.now() - t0 < 60000 && !(stop && stop())) setTimeout(wait, 30); else done();
    };
    wait();
  });
}

// every kind of thing is really drawn once, a few hundred a frame, into a tiny target of the same kind the game draws
// into, hidden things included; what was hidden is hidden again at once. After it no program is left to build.
// (one thing for each program is enough, the one with the least to send; the shapes and pictures of all the others go to
// the card a little at a time, the near ones first: stream.js)
function samples(renderer, scene, culler) {
  const by = new Map(), prop = renderer.properties, planes = (m) => m.clippingPlanes ? m.clippingPlanes.length : 0;
  for (const o of kinds(scene, culler)) {
    const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) + (o.isInstancedMesh ? o.count * 16 : 0);
    let k = `${o.type}|${o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0}|${o.castShadow}|${Object.keys(g.attributes).sort()}|${o.customDepthMaterial ? o.customDepthMaterial.id : ''}`;
    for (const m of [].concat(o.material)) { const P = prop.get(m).programs; k += `|${P ? [...P.values()].map(p => p.id).join() : m.id}|${m.side}|${m.alphaTest > 0}|${!!m.map}|${!!m.alphaMap}|${planes(m)}|${m.transparent}|${m.blending}|${m.depthWrite}`; }
    const was = by.get(k); if (!was || n < was[1]) by.set(k, [o, n]);
  }
  return [...by.values()].map(e => e[0]);
}
// rank(o): when it is needed, the smallest first. late(p): this program is not translated yet
//   W.run(per, { upto, onStep, stop })   per at a time, those that are needed before `upto`; stop(): the rest is left for later
//   W.one()                              one more, while the song plays: the next that is ready. false: there is none
// (T: a rehearsal that follows, rehearse.js: its target, and one triangle of each)
export class Warmer {
  constructor(renderer, scene, culler = null, { T = null, rank = null, late = null, aside = [] } = {}) {
    this.aside = aside.slice();
    Object.assign(this, { renderer, scene, culler, T, late }); this.L = 31; const of = rank ? new Map() : null; this.left = samples(renderer, scene, culler); this.all = this.left.length; if (of) { for (const o of this.left) of.set(o, rank(o)); this.left.sort((a, b) => of.get(a) - of.get(b)); } this.of = of;
    this.lights = []; scene.traverse(o => { if (o.isLight) this.lights.push(o); }); this.rt = T ? T.rt : new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
    const cam = this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 5000); cam.layers.set(this.L); cam.position.set(0, 50, 0); cam.lookAt(0, 0, 0);
  }
  draw(part) {
    const { renderer, scene, culler, T, L, lights } = this, root = culler ? culler.root : null, kids = root ? root.children : null, direct = renderer.renderBufferDirect;
    try {
      const saved = [], seen = new Set(), tops = new Set();
      for (const o of lights) { o.layers.enable(L); if (o.parent === root) tops.add(o); }
      for (const o of part) { o.layers.enable(L); if (root && !o.parent) tops.add(o);
        for (let q = o; q; q = q.parent) { if (root && q.parent === root) tops.add(q); if (seen.has(q)) break; seen.add(q); saved.push([q, q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; } }
      if (root) root.children = [...tops];                        // (only what is being drawn is walked over)
      const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(this.rt); if (T) renderer.renderBufferDirect = T.draw; try { renderer.render(scene, this.cam); } finally { renderer.renderBufferDirect = direct; } renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = true;
      if (root) root.children = kids;
      for (const [q, v, f] of saved) { q.visible = v; q.frustumCulled = f; }
      for (const o of part) o.layers.disable(L);
      for (const o of lights) o.layers.disable(L);
    } catch (e) { if (root) root.children = kids; console.warn('warm-up step failed', e); }
  }
  async run(per = 260, { upto = Infinity, onStep = null, stop = null } = {}) {
    while (!(stop && stop()) && this.side());
    while (this.left.length && !(stop && stop())) { const most = typeof per === 'function' ? per() : per; let n = 0; while (n < most && n < this.left.length && (upto === Infinity || this.of.get(this.left[n]) < upto)) n++; if (!n) break; this.draw(this.left.splice(0, n)); if (onStep) onStep(1 - this.left.length / Math.max(1, this.all)); await rest(); }
  }
  ripe(o) { const P = this.renderer.properties; for (const m of [].concat(o.material, o.customDepthMaterial || [])) { const L = P.has(m) && P.get(m).programs; if (L) for (const p of L.values()) if (this.late && this.late(p)) return false; } return true; }
  next() { return this.left.length && this.of ? this.of.get(this.left[0]) : -Infinity; }
  // the small pictures beside it, once each: one of each thing, with no size
  side() { const i = this.aside.findIndex(a => { let all = true; a.scene.traverse(o => { if (o.material && !this.ripe(o)) all = false; }); return all; }); if (i < 0) return false; const a = this.aside.splice(i, 1)[0], r = this.renderer, was = r.getRenderTarget(), n = []; a.scene.traverse(o => { if (o.isInstancedMesh && !o.count) { n.push(o); o.count = 1; } }); r.setRenderTarget(a.rt); r.render(a.scene, a.cam); r.setRenderTarget(was); for (const o of n) o.count = 0; return true; }
  one() { if (this.side()) return true; const i = this.left.findIndex(o => this.ripe(o)); if (i < 0) return false; this.draw(this.left.splice(i, 1)); return true; }
  order(rank) { const of = this.of = new Map(); for (const o of this.left) of.set(o, rank(o)); this.left.sort((a, b) => of.get(a) - of.get(b)); }
  // those that are needed before `upto` and are ready, per() at a time
  async near(upto, per, pause, stop) { while (!stop() && this.side()); while (!stop()) { const part = [], most = per(); for (const o of this.left) { if (!(this.of.get(o) < upto)) break; if (this.ripe(o) && part.push(o) >= most) break; } if (!part.length) break; const now = new Set(part); this.left = this.left.filter(o => !now.has(o)); this.draw(part); await pause(); } }
  end() { this.left = []; if (!this.T) this.rt.dispose(); }
}
