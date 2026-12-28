// Cloth that the sun shines through: awnings, sunshades, the roof of a stall. Seen against the light it glows on the side one sees.
//
//   new THREE.Mesh(kit.geo(0), canvas())      kit: a Kit of sheet()s in CLOTH (models/core.js)
//   change(material, key, (shader) => {...})  a copy of a material with something done to its shader; the key names it, one copy for all
import { craftMat, once } from 'models/core.js';

export const change = (m, key, todo) => once(key, () => { const old = m, n = m.clone(); n.onBeforeCompile = (s, r) => { old.onBeforeCompile(s, r); todo(s); }; n.customProgramCacheKey = () => key; return n; });
export const canvas = () => change(craftMat(), 'cafecanvas', (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (0.16 * max(0.0, -dot(normal, directionalLights[0].direction)));
  #endif`); });
