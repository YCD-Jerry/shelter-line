// The line's own body: a square bar in one clean colour, its top lit and its sides a little deeper, so it reads as a
// solid thing and not a strip of paper. No glow, no trail, no pulse, no rounded head: the plainest line is the one that
// can be read on every ground and under every light.
import * as THREE from 'three';
import { LINE_W } from './path.js';

// how much of the sun the line takes: 1, or less in a place whose sun is very strong because it only comes in by windows (places.js, sun.line)
export const LINESUN = { value: 1 };

const BOX = new THREE.BoxGeometry(1, 1, 1);
// the same bar without the face at its start, for a piece that goes on from another. A hidden end face inside the piece
// before it shows through as a thin dark seam at every corner; pieces that meet edge to edge have none.
const open = (way) => { const g = new THREE.BoxGeometry(1, 1, 1), ix = [...g.index.array]; ix.splice(way === 'x' ? 6 : 30, 6); g.setIndex(ix); g.clearGroups(); return g; };   // (its faces come as +x -x +y -y +z -z)
const OPENX = open('x'), OPENZ = open('z');

export function lineMat(colour, side = 0.32) {
  const m = new THREE.MeshStandardMaterial({ color: colour, emissive: new THREE.Color(colour).multiplyScalar(0.8), emissiveIntensity: 0.45, roughness: 0.4 });
  m.userData.own = true;                                  // (look.js leaves it alone: the line keeps its colour in every place)
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying float vLnY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLnY = normalize(mat3(modelMatrix) * objectNormal).y;');
    sh.uniforms.uLnSun = LINESUN;
    sh.fragmentShader = 'varying float vLnY; uniform float uLnSun;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float tl = smoothstep(0.3, 0.8, vLnY); totalEmissiveRadiance *= mix(${side.toFixed(2)}, 1.0, tl); diffuseColor.rgb *= mix(vec3(0.84, 0.7, 0.8), vec3(1.0), tl);`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directDiffuse *= uLnSun; reflectedLight.directSpecular *= uLnSun;');
  };
  m.customProgramCacheKey = () => 'line' + side; return m;
}
export const piece = (m) => { const o = new THREE.Mesh(BOX, m); o.castShadow = true; return o; };
// one straight piece from (ax, az) to (bx, bz), its underside at y; on: it goes on from a piece that fills the corner already
export function place(m, ax, az, bx, bz, y, on = false) {
  const dx = bx - ax, dz = bz - az, k = dx >= dz ? 'x' : 'z', L = Math.max(dx, dz);
  m.scale.set(LINE_W, LINE_W, LINE_W); m.scale[k] = L + LINE_W; m.position.set((ax + bx) / 2, y + LINE_W / 2, (az + bz) / 2); m.geometry = BOX;
  if (on && L > 0) { const cut = LINE_W - 0.002; m.geometry = k === 'x' ? OPENX : OPENZ; m.scale[k] -= cut; m.position[k] += cut / 2; }
}
