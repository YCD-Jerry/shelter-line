// The line's own body and finish.
// (2026-12-21: its top lit, its sides deeper, so it reads as a solid bar and not a strip of paper.)
// Round 23 (Jerry, 2026-12-22: the head had a seam and looked stuck on; he likes a soft glow): the line is one smooth
// piece now. Every part of it, the head too, is the same bar with softly rounded edges and exactly the same size, so
// where two parts meet nothing shows; and the glow is not a separate thing at the front: the whole line is brightest at
// its head and lets the light go gently toward its tail, and a tap sends a soft pulse of it back along the line.
// Later that day Jerry asked for the first line back (square edges, one clean colour) and for this one to stay as a skin
// to be earned ('flow', main.js): uLnS says which of the two is drawn. The first line keeps the one repair: its head is
// the same size and colour as its body, so it is one piece. Nothing on it ever changes (Jerry 02:47: the plainest line).
// With uLnG the first line's head shines, steadily: the skin 'shine' (Jerry 2026-12-26: it looked no different from the plain one).
import * as THREE from 'three';

const R = 0.13, N = 2;                    // the rounding of the edges in metres, and its steps
// a 1 x 1 x 1 box whose rounded edges stay R wide however the box is stretched (the shader puts them there): 'position'
// is the plain box, aOff the way in from its corner in units of R, 'normal' the round one
export function barGeo() {
  const k = 2 * N + 1, g = new THREE.BoxGeometry(1, 1, 1, k, k, k), p = g.attributes.position, n = g.attributes.normal, off = new Float32Array(p.count * 3);
  const d = new THREE.Vector3(), s = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], a = q.map((v, c) => { const j = Math.round((v + 0.5) * k); s[c] = j <= N ? -1 : 1; return j <= N ? -Math.tan((N - j) / N * Math.PI / 4) : Math.tan((j - N - 1) / N * Math.PI / 4); });
    d.set(...a).normalize();
    off[i * 3] = d.x - s[0]; off[i * 3 + 1] = d.y - s[1]; off[i * 3 + 2] = d.z - s[2];
    p.setXYZ(i, s[0] * 0.5, s[1] * 0.5, s[2] * 0.5); n.setXYZ(i, d.x, d.y, d.z);
  }
  g.setAttribute('aOff', new THREE.BufferAttribute(off, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
// the same bar with square edges and no face at its start ('x' or 'z': the way it runs), for a piece that goes on from another
export function openBar(way) {
  const g = new THREE.BoxGeometry(1, 1, 1), ix = [...g.index.array]; ix.splice(way === 'x' ? 6 : 30, 6);   // (its faces come as +x -x +y -y +z -z)
  g.setIndex(ix); g.clearGroups(); g.setAttribute('aOff', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
// where the light is: the head (and the other line's head where two run), how much the skin glows (0: the plain skins),
// and the pulse a tap sends back along the line (seconds since the tap, how strong)
export const LINEU = { uLnH: { value: new THREE.Vector3() }, uLnH2: { value: new THREE.Vector3(0, -999, 0) }, uLnG: { value: 1 }, uLnP: { value: new THREE.Vector2(9, 0) }, uLnS: { value: 0 },
  // the amber stretch: x + z where it begins and where it ends, and the metres each change takes; its colour and its light
  uLnA: { value: new THREE.Vector3(1e9, 1e9, 1) }, uLnAC: { value: new THREE.Color(0xffc26a) }, uLnAE: { value: new THREE.Color(0xff9a2a).multiplyScalar(0.5) } };
export function lineLook(m, key = 'a', turns = false) {        // turns: it takes the amber colour over the stretch uLnA
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LINEU);
    sh.vertexShader = 'attribute vec3 aOff; uniform float uLnS; varying vec3 vLnN, vLnW;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 lnS = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vec3 objectNormal = normal * lnS;
        vLnN = normalize(mat3(modelMatrix) * (normal / lnS));`)
      .replace('#include <begin_vertex>', `float lnR = min(${R.toFixed(3)}, 0.3 * min(lnS.x, min(lnS.y, lnS.z))) * uLnS;
        vec3 transformed = position + aOff * lnR / lnS; vLnW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = 'varying vec3 vLnN, vLnW; uniform vec3 uLnH, uLnH2; uniform float uLnG, uLnS; uniform vec2 uLnP; uniform vec3 uLnA, uLnAC, uLnAE;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 lnE = emissive;
      ${turns ? 'float lnK = smoothstep(0.0, 1.0, (vLnW.x + vLnW.z - uLnA.x) / uLnA.z) * (1.0 - smoothstep(0.0, 1.0, (vLnW.x + vLnW.z - uLnA.y) / uLnA.z)); diffuseColor.rgb = mix(diffuseColor.rgb, uLnAC, lnK); lnE = mix(lnE, uLnAE, lnK); totalEmissiveRadiance = lnE;' : ''}
      if (uLnS < 0.5) { float tl = smoothstep(0.3, 0.8, normalize(vLnN).y);
        totalEmissiveRadiance *= mix(0.32, 1.0, tl); diffuseColor.rgb *= mix(vec3(0.84, 0.7, 0.8), vec3(1.0), tl);
        totalEmissiveRadiance += uLnG * exp(-min(length(vLnW - uLnH), length(vLnW - uLnH2)) * 0.7) * (lnE * 4.0 + 1.0); }
      else { float tl = smoothstep(-0.1, 0.85, normalize(vLnN).y);
        float dh = min(length(vLnW - uLnH), length(vLnW - uLnH2));
        float gl = exp(-dh * 0.42), pw = (dh - uLnP.x * 26.0) / (1.0 + uLnP.x * 4.0), pu = exp(-pw * pw) * exp(-uLnP.x * 3.2) * uLnP.y;
        vec3 lv = normalize(vViewPosition); float ed = 1.0 - clamp(dot(normalize(normal), lv), 0.0, 1.0);
        totalEmissiveRadiance *= mix(0.34, 1.0, tl) * (1.0 + uLnG * (1.45 * gl + 1.3 * pu));
        totalEmissiveRadiance += (lnE * 0.4 + vec3(0.5)) * lnE * uLnG * (0.24 * gl + 0.24 * pu) + lnE * ed * ed * (0.10 + 0.16 * uLnG * gl);
        diffuseColor.rgb *= mix(vec3(0.84, 0.7, 0.8), vec3(1.0), tl); }`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = -4.0;');      // the picture's own effects leave it alone (models_phones.js, marked)
  };
  m.customProgramCacheKey = () => 'lineLook7' + key; m.needsUpdate = true; return m;
}
