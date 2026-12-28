// One material on two kinds of thing (a post that stands alone and the same post by the dozen) has two programs, and three.js
// keeps only the last one at hand: each time the kinds take turns it works out from the start which program is meant, a long
// string for each, thirty and more times in a picture. Here every kind's answer is kept and laid back when that kind comes again.
const PARTS = ['outputColorSpace', 'batching', 'batchingColor', 'instancing', 'instancingColor', 'instancingMorph', 'skinning', 'morphTargets', 'morphNormals', 'morphColors', 'morphTargetsCount', 'numClippingPlanes', 'numIntersection', 'vertexAlphas', 'vertexTangents', 'toneMapping', 'currentProgram', 'uniformsList'];
export function kinds(renderer) {
  const of = renderer.properties, direct = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, scene, g, m, o, group) {
    const p = of.get(m), c = m.vertexColors === true && g.attributes.color, k = (o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0) + (o.isSkinnedMesh ? 4 : 0) + (c && c.itemSize === 4 ? 8 : 0), all = p.kinds || (p.kinds = []); let s = all[k];
    if (p.kind !== k && s && s.version === m.version && s.lights === p.lightsStateVersion && s.uniforms === p.uniforms && p.__version === m.version) for (let i = 0; i < PARTS.length; i++) p[PARTS[i]] = s[PARTS[i]];
    direct.call(this, cam, scene, g, m, o, group); p.kind = k;
    if (!s || s.currentProgram !== p.currentProgram || s.uniformsList !== p.uniformsList || s.lights !== p.lightsStateVersion || s.version !== m.version || s.uniforms !== p.uniforms) { if (!s) s = all[k] = {}; for (let i = 0; i < PARTS.length; i++) s[PARTS[i]] = p[PARTS[i]]; s.version = m.version; s.lights = p.lightsStateVersion; s.uniforms = p.uniforms; }
  };
}
