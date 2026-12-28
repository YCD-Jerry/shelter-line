// Her notebook, open on the desk, and the two pages the wind turns. The first lies over the page somebody else has written on; the second
// is that page itself: it goes over the whole picture, and behind it the next song begins. Drawn by tex/src/notebook.cjs.
// All in the room's own metres, scaled up with the room; the spine lies along z through the middle, the pages open to +x and -x
// (one reads it from behind the chair: toward +z is up, +x is on the left: the windows' side).
import * as THREE from 'three';
import { held } from 'models/core.js';
import { K } from './plan.js';

const PW = 0.182, PL = 0.257, PI = Math.PI, load = (n) => { const t = new THREE.TextureLoader().load(new URL(`tex/${n}.webp`, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// a sheet from the spine to the reader's right (-x). half: 0 the left half of the picture, 1 the right half
const sheet = (nx = 1) => { const g = new THREE.PlaneGeometry(PW, PL, nx, 1).rotateX(-PI / 2).rotateY(PI); g.translate(-PW / 2, 0, 0); return g; };
const TURN = `uniform float uT, uBow, uBig; uniform vec3 uGo; vec3 bent(float d, out vec3 n) { float a = uT * 3.14159, w = sin(a) * uBow, e = ${PW}; float k = w / e, s0 = a - w * 0.5; float x = abs(k) < 1e-4 ? cos(s0) * d : (sin(s0 + k * d) - sin(s0)) / k, y = abs(k) < 1e-4 ? sin(s0) * d : (cos(s0) - cos(s0 + k * d)) / k; float s = s0 + k * d; n = vec3(sin(s), cos(s), 0.0); float c = cos(a); y += c * c * (0.0046 * sin(min(1.0, d / e * 3.2) * 1.5708) - 0.0012 * d / e); return vec3(-x, y, 0.0); }`;

export function notebook() {
  const o = new THREE.Group(), A = load('notebook-a'), B = load('notebook-b'), paper = (map, half, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, side, color: 0xe6e2da });
  const uv = (g, half) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, half / 2 + u.getX(i) / 2); return g; }, flat = (map, half, y) => { const g = uv(sheet(6), half); if (!half) g.translate(PW, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.abs(p.getX(i)) / PW; p.setY(i, 0.0045 * Math.sin(Math.min(1, d * 3.2) * PI / 2) - 0.0012 * d); } g.computeVertexNormals(); const m = new THREE.Mesh(g, paper(map)); m.position.y = y; m.receiveShadow = true; m.name = 'a page'; o.add(m); return m; };
  // the blocks of paper under them, and the cover
  const block = (x, w, h, d, y, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })); m.position.set(x, y, 0); m.castShadow = m.receiveShadow = true; m.name = 'notebook'; o.add(m); };
  block(0, PW * 2 + 0.008, 0.0016, PL + 0.006, 0.0008, 0x8fb0c8); for (const s of [1, -1]) block(s * (PW / 2 + 0.001), PW - 0.004, 0.0034, PL - 0.002, 0.0032, 0xe9e4d8);
  flat(A, 0, 0.0052); flat(B, 1, 0.0050);
  // her pencil, still in her hand (the reader's right)
  { const a = new THREE.Vector3(-0.187, 0.006, -0.046), e = new THREE.Vector3(-0.206, 0.082, -0.158), L = a.distanceTo(e), pen = new THREE.Group(); pen.position.copy(a); pen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.sub(a).normalize());
    const part = (r0, r1, from, to, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, to - from, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })); m.position.y = (from + to) / 2; m.castShadow = true; m.name = 'pencil'; pen.add(m); }; part(0.0005, 0.0040, 0, 0.014, 0xb8bcc4); part(0.0043, 0.0043, 0.014, 0.045, 0x3a4660); part(0.0043, 0.0040, 0.045, L - 0.012, 0xd8505a); part(0.0032, 0.0032, L - 0.012, L, 0xf0ece4); o.add(pen); }
  const turning = (front, fh, back, y, blank) => {
    const u = { uT: { value: 0 }, uBow: { value: 1.0 }, uBig: { value: 1 }, uGo: { value: new THREE.Vector3() }, uGlow: { value: 0.1 } }; held(Object.values(u));
    const m = new THREE.MeshStandardMaterial({ map: front, roughness: 0.92, side: THREE.DoubleSide, color: 0xe6e2da }); m.customProgramCacheKey = () => 'notebook leaf' + fh + blank;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { uBack: { value: back } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TURN).replace('#include <beginnormal_vertex>', 'vec3 leafN; vec3 leafP = bent(-position.x, leafN); vec3 objectNormal = leafN;').replace('#include <begin_vertex>', 'vec3 transformed = vec3(leafP.x, leafP.y, position.z) * uBig + uGo;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBack; uniform float uGlow;').replace('#include <map_fragment>', `vec2 q = vMapUv; vec4 leafC = gl_FrontFacing ? texture2D(map, vec2((${fh}.0 + q.x) * 0.5, q.y)) : texture2D(uBack, ${blank ? 'vec2((1.0 - q.x) * 0.5, 0.10 + q.y * 0.36)' : 'vec2((1.0 - q.x) * 0.5, q.y)'}); diffuseColor *= leafC;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (!gl_FrontFacing) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.94, 0.84) * uGlow;').replace('#include <tonemapping_fragment>', 'if (!gl_FrontFacing) gl_FragColor.rgb = mix(gl_FragColor.rgb, (diffuseColor.rgb * 0.45 + vec3(0.47, 0.45, 0.42)) * vec3(1.62, 1.44, 1.18), smoothstep(0.42, 0.80, uGlow));\n#include <tonemapping_fragment>'); };
    const l = new THREE.Mesh(sheet(24), m); l.position.y = y; l.frustumCulled = false; l.receiveShadow = true; l.name = 'a turning page'; o.add(l); return u; };
  const first = turning(A, 1, B, 0.0056, false), second = turning(B, 1, B, 0.0053, true); o.children.at(-1).visible = false;
  o.userData.second = o.children.at(-1); o.scale.setScalar(K); o.userData.first = first; o.userData.over = second; return o;
}
