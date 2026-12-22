// Warm-up before play (2026-12-21, Jerry: some changes of scene came late). renderer.compile builds each material's
// program without its clipping planes, so every material that a change of scene clips (nearly all of them) was built
// again the first time it was really drawn: about 120 programs compiled in the middle of play, in bursts at ten of the
// scene changes, each a freeze. Geometry and textures were sent to the GPU at those moments too.
// (2026-12-22, for quicker loading: that first set of programs, built without the planes, was never used at all, and
// the second set was then built one after another in the drawing below. Now compileAll asks for each program the way it
// will be used, all at once, so the graphics driver can build them side by side; and warmUp draws each different thing
// once, not each copy of it.)
import * as THREE from 'three';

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
export function compileAll(renderer, scene, cam, culler = null, onStep = null) {
  const by = new Map(), all = kinds(scene, culler), one = new Set();
  for (const o of all) for (const m of [].concat(o.material)) {
    const n = m.clippingPlanes && (!m.isShaderMaterial || m.clipping) ? m.clippingPlanes.length : 0, k = m.id + '|' + (o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0);
    if (one.has(k)) continue; one.add(k);
    if (!by.has(n)) by.set(n, []); by.get(n).push(o);
  }
  const none = new THREE.Scene(), was = renderer.clippingPlanes, rt = new THREE.WebGLRenderTarget(4, 4), prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt);
  for (const [n, list] of by) {
    // (three.js counts a program's planes from the last picture drawn: draw an empty one with that many)
    renderer.clippingPlanes = Array.from({ length: n }, () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)); renderer.render(none, cam);
    renderer.compile({ traverse: f => list.forEach(f), traverseVisible() {} }, cam, scene);
  }
  renderer.clippingPlanes = was; renderer.render(none, cam); renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto; rt.dispose();
  return new Promise(done => {
    if (!renderer.extensions.get('KHR_parallel_shader_compile')) return done();
    const t0 = performance.now(), P = renderer.info.programs.slice(), wait = () => {
      const left = P.filter(p => !p.isReady()).length; if (onStep) onStep(1 - left / Math.max(1, P.length));
      if (left && performance.now() - t0 < 60000) setTimeout(wait, 30); else done();
    };
    wait();
  });
}

// every kind of thing is really drawn once, a few hundred a frame, into a tiny target of the same kind the game draws
// into, hidden things included; what was hidden is hidden again at once. After it no program is left to build.
// (2026-12-22, later: one thing for each program is enough, the one with the least to send; the shapes and pictures of
// all the others go to the card a little at a time, the near ones first: stream.js)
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
export function warmUp(renderer, scene, culler = null, per = 260, onStep = null) {   // (onStep(k): how far it is, 0-1, for the loading bar)
  return new Promise((done) => {
    const L = 31, all = samples(renderer, scene, culler), lights = [], root = culler ? culler.root : null;
    scene.traverse(o => { if (o.isLight) lights.push(o); });
    const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 5000); cam.layers.set(L); cam.position.set(0, 50, 0); cam.lookAt(0, 0, 0);
    let i = 0;
    const step = () => {
      const kids = root ? root.children : null;
      try {
        const part = all.slice(i, i + per), saved = [], seen = new Set(), tops = new Set();
        for (const o of lights) { o.layers.enable(L); if (o.parent === root) tops.add(o); }
        for (const o of part) { o.layers.enable(L); if (root && !o.parent) tops.add(o);
          for (let q = o; q; q = q.parent) { if (root && q.parent === root) tops.add(q); if (seen.has(q)) break; seen.add(q); saved.push([q, q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; } }
        if (root) root.children = [...tops];                        // (only what is being drawn is walked over)
        const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate;
        renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = true;
        if (root) root.children = kids;
        for (const [q, v, f] of saved) { q.visible = v; q.frustumCulled = f; }
        for (const o of part) o.layers.disable(L);
        for (const o of lights) o.layers.disable(L);
      } catch (e) { if (root) root.children = kids; console.warn('warm-up step failed', e); }
      i += per; if (onStep) onStep(Math.min(1, i / Math.max(1, all.length)));
      if (i < all.length) requestAnimationFrame(step); else { rt.dispose(); done(); }
    };
    step();
  });
}
