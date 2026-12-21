// The line's own finish (2026-12-21). It was one flat tone on every face, so it read as a strip of paper. Now its top
// stays the bright colour and the sides go deeper and glow less: a solid bar with a lit top, in any scene's light.
export function lineLook(m, key = 'a') {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying float vTopL;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  vTopL = normalize(mat3(modelMatrix) * objectNormal).y;');
    sh.fragmentShader = 'varying float vTopL;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float tl = smoothstep(0.3, 0.8, vTopL); totalEmissiveRadiance *= mix(0.32, 1.0, tl); diffuseColor.rgb *= mix(vec3(0.84, 0.7, 0.8), vec3(1.0), tl); }`);
  };
  m.customProgramCacheKey = () => 'lineLook' + key; m.needsUpdate = true; return m;
}
