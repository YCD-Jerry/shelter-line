// Warm-up before play (2026-12-21, Jerry: some changes of scene came late). renderer.compile builds each material's
// program without its clipping planes, so every material that a change of scene clips (nearly all of them) was built
// again the first time it was really drawn: about 120 programs compiled in the middle of play, in bursts at ten of the
// scene changes, each a freeze. Geometry and textures were sent to the GPU at those moments too.
// Here everything is really drawn once, a few hundred things a frame, into a tiny target of the same kind the game
// draws into, hidden things included; what was hidden is hidden again at once. After it nothing is left to build.
import * as THREE from 'three';

export function warmUp(renderer, scene, per = 260, onStep = null) {   // (onStep(k): how far it is, 0-1, for the loading bar)
  return new Promise((done) => {
    const L = 31, all = [], lights = [];
    scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) all.push(o); else if (o.isLight) lights.push(o); });
    const rt = new THREE.WebGLRenderTarget(8, 8), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 5000); cam.layers.set(L); cam.position.set(0, 50, 0); cam.lookAt(0, 0, 0);
    let i = 0;
    const step = () => {
      try {
        const part = all.slice(i, i + per), saved = [], seen = new Set();
        for (const o of lights) o.layers.enable(L);
        for (const o of part) { o.layers.enable(L); for (let q = o; q; q = q.parent) { if (seen.has(q)) break; seen.add(q); saved.push([q, q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; } }
        const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate;
        renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(prev); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = true;
        for (const [q, v, f] of saved) { q.visible = v; q.frustumCulled = f; }
        for (const o of part) o.layers.disable(L);
        for (const o of lights) o.layers.disable(L);
      } catch (e) { console.warn('warm-up step failed', e); }
      i += per; if (onStep) onStep(Math.min(1, i / Math.max(1, all.length)));
      if (i < all.length) requestAnimationFrame(step); else { rt.dispose(); done(); }
    };
    step();
  });
}
