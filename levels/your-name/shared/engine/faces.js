// A see-through thing with two sides is drawn twice, its far side and then its near side, or one would not see the one
// through the other. three.js does that by calling the material new, twice for every thing and every picture, and works out
// its program from the start each time: some hundredths of a millisecond, some hundred times a picture, and strings to clear
// away. The same two draws are had by telling the card which side to leave out, with the program for both sides. (Light that is
// only added comes out the same in any order: once is enough.)
import * as THREE from 'three';

const TWICE = new WeakSet();
export function twoFaces(renderer, each) {
  each(o => { for (const m of [].concat(o.material || [])) if (m.side === THREE.DoubleSide && m.forceSinglePass === false) { m.forceSinglePass = true; TWICE.add(m); } });
  const gl = renderer.getContext(), state = renderer.state, direct = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, scene, g, m, o, group) {
    if (scene === null || m.transparent !== true || m.side !== THREE.DoubleSide || !TWICE.has(m) || m.blending === THREE.AdditiveBlending && !m.depthWrite) return direct.call(this, cam, scene, g, m, o, group);
    state.disable(gl.CULL_FACE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); direct.call(this, cam, scene, g, m, o, group);      // (three.js believes it is off, as it wants it for two sides, and leaves it alone)
    gl.cullFace(gl.BACK); direct.call(this, cam, scene, g, m, o, group); gl.disable(gl.CULL_FACE);
  };
}
