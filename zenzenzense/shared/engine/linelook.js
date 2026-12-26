// The line's own body: a square bar in one clean colour, its top lit and its sides a little deeper, so it reads as a
// solid thing and not a strip of paper. No glow, no trail, no pulse, no rounded head: the plainest line is the one that
// can be read on every ground and under every light. (Light and round edges only come with a skin: skins.js, SKINU.)
import * as THREE from 'three';
import { LINE_W, MPB, START, paced } from './path.js';

// how much of the sun the line takes: 1, or less in a place whose sun is very strong because it only comes in by windows (places.js, sun.line)
export const LINESUN = { value: 1 };

// a skin's light (0: none), its round edges (0 or 1), and the light that runs back along the line: seconds since the turn, how strong
export const SKINU = { uSkG: { value: 0 }, uSkR: { value: 0 }, uSkP: { value: new THREE.Vector2(9, 0) } };

const BOX = new THREE.BoxGeometry(1, 1, 1);
// the same bar with round edges, equally wide however it is stretched: aOff is the way in from each corner, in units of their radius (the shader puts them there)
const ROUND = (() => {
  const N = 2, k = 2 * N + 1, g = new THREE.BoxGeometry(1, 1, 1, k, k, k), p = g.attributes.position, n = g.attributes.normal, off = new Float32Array(p.count * 3), d = new THREE.Vector3(), s = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    d.set(...[p.getX(i), p.getY(i), p.getZ(i)].map((v, c) => { const j = Math.round((v + 0.5) * k); s[c] = j <= N ? -1 : 1; return s[c] * Math.tan((j <= N ? N - j : j - N - 1) / N * Math.PI / 4); })).normalize();
    off.set([d.x - s[0], d.y - s[1], d.z - s[2]], i * 3); p.setXYZ(i, s[0] / 2, s[1] / 2, s[2] / 2); n.setXYZ(i, d.x, d.y, d.z);
  }
  g.setAttribute('aOff', new THREE.BufferAttribute(off, 3)); return g;
})();
// the same bar without the face at its start, for a piece that goes on from another. A hidden end face inside the piece
// before it shows through as a thin dark seam at every corner; pieces that meet edge to edge have none.
const open = (way) => { const g = new THREE.BoxGeometry(1, 1, 1), ix = [...g.index.array]; ix.splice(way === 'x' ? 6 : 30, 6); g.setIndex(ix); g.clearGroups(); return g; };   // (its faces come as +x -x +y -y +z -z)
const OPENX = open('x'), OPENZ = open('z');

// The colour: a number; or, where the line stands for more than one person (level.js who): { a, b, swaps: [beats] }. At each
// of those beats it turns into the other colour within half a beat; a swap written [from, to] takes that long. How far along the way a spot lies is x + z (the way only
// ever goes toward +x and +z), so each spot knows its own beat, and what is drawn keeps the colour it had.
// other: the line that is always the one this is not
export const LINESHADE = { value: new THREE.Vector4() }, SHADEK = { value: 0 };
export const SIDESHADE = `vec3 sideShade(vec2 uv, vec2 to, float k) { vec2 sp = (uv - vec2(0.5, 0.56)) * vec2(1.0, 1.15); float sd = smoothstep(0.17, 0.68, length(sp) - 0.28 * dot(sp / sqrt(dot(sp, sp) + 0.02), normalize(to + vec2(0.0, 0.6)))); return mix(vec3(1.0), vec3(0.50, 0.57, 0.75), sd * k * 0.8 * (1.0 - 0.75 * smoothstep(0.42, 0.70, uv.y))); }`;
// who.turns: [beats]: there the whole of both lines, however long they lie already, goes over into the other colour in half a second or so ([beat, 0]: at once)
export const LINETURN = { value: 0 }, lineTurn = (who, b) => (who && who.turns || []).reduce((k, t) => { const [at, over] = Array.isArray(t) ? t : [t, 0.7], f = Math.max(0, Math.min(1, (b - at) / Math.max(over, 1e-3))), s = f * f * (3 - 2 * f); return k + (1 - 2 * k) * s; }, 0);
export const GHOST = { value: 1 };                          // how much of the other line is there: 0 a breath, 1 all of it
export function lineMat(who, other = false, side = 0.32) {
  const two = typeof who === 'object', swaps = two && who.swaps && who.swaps.length ? who.swaps.map(s => (Array.isArray(s) ? s : [s - 0.05, s + 0.45]).map(paced)) : [[1e9, 2e9]], N = swaps.length, c1 = new THREE.Color(two ? (other ? who.b : who.a) : who), c2 = new THREE.Color(two ? (other ? who.a : who.b) : who);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.36, roughness: 0.4, transparent: other });
  const head = m.userData.head = { value: new THREE.Vector3(0, -999, 0) };      // (where this line's head is: skins.js)
  m.userData.own = true;                                  // (look.js leaves it alone: the line keeps its colour in every place)
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 aOff; uniform float uSkR; varying vec3 vLnW; varying float vLnY, vLnB;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `vec3 lnS = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)), objectNormal = normal * lnS;`).replace('#include <begin_vertex>', `vec3 transformed = position + aOff * uSkR * 0.12 / lnS;\n vec4 lnW = modelMatrix * vec4(transformed, 1.0); vLnW = lnW.xyz; vLnB = (lnW.x + lnW.z) / ${MPB.toFixed(4)} + ${START.toFixed(4)}; vLnY = normalize(mat3(modelMatrix) * (normal / lnS)).y;`);
    Object.assign(sh.uniforms, SKINU, { uSkH: head, uLnSun: LINESUN, uLnA: { value: c1 }, uLnC: { value: c2 }, uLnS: { value: swaps.map(s => new THREE.Vector2(...s)) }, uLnT: LINETURN, uLnG: GHOST, uLnP: LINESHADE, uLnQ: SHADEK });
    sh.fragmentShader = `varying vec3 vLnW; uniform vec3 uSkH; uniform vec2 uSkP; uniform float uSkG; varying float vLnY, vLnB; uniform float uLnSun, uLnG, uLnT; uniform vec4 uLnP; uniform float uLnQ; ${SIDESHADE}\n uniform vec3 uLnA, uLnC; uniform vec2 uLnS[${N}];\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float lnK = 0.0; for (int i = 0; i < ${N}; i++) { float f = smoothstep(uLnS[i].x, uLnS[i].y, vLnB); lnK = mix(lnK, 1.0 - lnK, f); } lnK = mix(lnK, 1.0 - lnK, uLnT);
      vec3 lnC = mix(uLnA, uLnC, lnK); diffuseColor.rgb = lnC; ${other ? 'diffuseColor.a = mix(0.3, 1.0, uLnG);' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float tl = smoothstep(0.3, 0.8, vLnY); totalEmissiveRadiance *= lnC * mix(${side.toFixed(2)}, 1.0, tl); diffuseColor.rgb *= mix(vec3(0.84, 0.7, 0.8), vec3(1.0), tl);
      float skD = length(vLnW - uSkH), skP = (skD - uSkP.x * 26.0) / (1.0 + uSkP.x * 4.0);
      totalEmissiveRadiance += (lnC * 3.0 + 0.35) * (uSkG * exp(-skD * 0.7) + 0.5 * uSkP.y * exp(-skP * skP - uSkP.x * 3.2));`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directDiffuse *= uLnSun; reflectedLight.directSpecular *= uLnSun;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (uLnQ > 0.0) { vec3 q = sideShade(gl_FragCoord.xy * uLnP.zw, uLnP.xy, uLnQ); gl_FragColor.rgb = min(gl_FragColor.rgb / pow(q, vec3(1.25)), max(gl_FragColor.rgb, vec3(0.94))); }');
  };
  m.customProgramCacheKey = () => 'line2' + side + other + N; return m;
}
export const piece = (m) => { const o = new THREE.Mesh(BOX, m); o.castShadow = true; return o; };
// one straight piece from (ax, az) to (bx, bz), its underside at y; on: it goes on from a piece that fills the corner already
// (drawn a little thinner than the LINE_W that everything beside the way is laid out by: the picture belongs to the place, not to the line)
export const THICK = LINE_W * 0.76;
export function place(m, ax, az, bx, bz, y, on = false) {
  const dx = Math.abs(bx - ax), dz = Math.abs(bz - az), k = dx >= dz ? 'x' : 'z', L = Math.max(dx, dz); if (bx < ax || bz < az) on = false;      // (the other line may come toward us)
  m.scale.set(THICK, THICK, THICK); m.scale[k] = L + THICK; m.position.set((ax + bx) / 2, y + THICK / 2, (az + bz) / 2); m.geometry = SKINU.uSkR.value ? ROUND : BOX;
  if (on && L > 0 && !SKINU.uSkR.value) { const cut = THICK - 0.002; m.geometry = k === 'x' ? OPENX : OPENZ; m.scale[k] -= cut; m.position[k] += cut / 2; }
}
