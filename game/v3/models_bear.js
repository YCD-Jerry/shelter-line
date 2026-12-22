// Her bear (the third one, 2026-12-22). Jerry on the second: "你这熊太诡异了". What had made it creepy: a nap that stood
// out ragged all round, a head narrowing upward over a big hard snout, dead eyes, a wide black mouth, a grey tee. This
// one is what the film draws: plain smooth cloth, a big round head, pillow ears, small shining eyes resting on a soft
// muzzle, a small crooked frown, a pale blue tee. The shapes come out of Blender (art/blender/bear.py, bear_data.js)
// with the shade of the creases in their colours; here they are put together and get their cloth.
import * as THREE from 'three';
import DATA from './bear_data.js';

const KEEP = new Map(), once = (k, f) => { if (!KEEP.has(k)) KEEP.set(k, f()); return KEEP.get(k); };
const raw = (b, T) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
const places = (b) => Float32Array.from(raw(b, Int16Array), v => v / 8000);
const shape = (k) => once(k, () => { const d = DATA[k], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(places(d.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(raw(d.n, Int8Array), v => v / 127), 3));
  g.setAttribute('aN', new THREE.BufferAttribute(Float32Array.from(raw(d.l, Uint8Array), v => v / 255), 1));
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(raw(d.c, Uint8Array), v => (v / 255) ** 2), 3)); g.setIndex(new THREE.BufferAttribute(raw(d.i, Uint16Array), 1)); return g; });

// ---- the plush: short, dense and even (Jerry 2026-12-22 06:46: "表面太光滑了，不够毛茸茸"; the one before had failed with a
// long ragged nap). A few skins over the fur, each a little further out; a picture of the tips of the fibres says where a
// skin is there. Far off the picture blurs of itself, so the pile turns into a soft edge and never shimmers.
export const PILE = { value: 0.075 };                                   // how long the longest fibres are
const ORDER = [1, 0.5, 0.75, 0.25, 0.875, 0.625, 0.375, 0.125, 0.94, 0.69, 0.44, 0.81, 0.56, 0.31];     // the first few skins alone are spread evenly too
const fibres = () => once('fibres', () => { const S = 256, C = 64, k = S / C, d = new Uint8Array(S * S * 4); let q = 4711; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  const cells = Array.from({ length: C * C }, () => [r(), r(), 0.62 + 0.38 * r(), r()]), W = [0, 1, 2, 3].map(() => [Math.round(r() * 6 - 3), Math.round(r() * 6 - 3), r() * 6.28]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x + 0.5) / k, v = (y + 0.5) / k, i = Math.floor(u), j = Math.floor(v); let top = 0, own = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const c = cells[(j + b + C) % C * C + (i + a + C) % C], dx = i + a + c[0] - u, dy = j + b + c[1] - v, h = c[2] * (1 - (dx * dx + dy * dy) * 1.5); if (h > top) { top = h; own = c[3]; } }
    let w = 0; for (const [a, b, f] of W) w += Math.sin((x * a + y * b) / S * 6.2832 * 3 + f); const o = (y * S + x) * 4;       // (tufts: broad, only a little higher and lower)
    d[o] = 255 * Math.min(1, top * (0.93 + 0.05 * w)); d[o + 1] = 255 * own; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
const VERT = (sh, more) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aN; varying vec3 vB, vBn; varying vec2 vF;' + (more ? '\nattribute float aL; uniform float uPile;' : '')).replace('#include <begin_vertex>', `#include <begin_vertex>
  vB = position; vBn = normal; vF = vec2(aN, ${more ? 'aL' : '0.0'});` + (more ? `
  { float o = aN * uPile * aL; vec3 lie = sin(position.yzx * vec3(5.1, 4.3, 4.7) + position.zxy * 2.3 + 1.0) * 0.32 + vec3(0.0, -0.38, 0.0); lie -= normal * dot(lie, normal);
    transformed += (normal + lie * aL) * o; }                                     // the pile lies down a little, here this way, there that way` : '')); };
const LOOKUP = `
  vec4 fibre(vec3 p, vec3 n) { vec3 a = abs(n), gx = dFdx(p), gy = dFdy(p); p *= 1.15; gx *= 1.15; gy *= 1.15;      // (from the side it faces most)
    return a.x > a.y && a.x > a.z ? textureGrad(uFib, p.yz, gx.yz, gy.yz) : a.y > a.z ? textureGrad(uFib, p.xz + 0.37, gx.xz, gy.xz) : textureGrad(uFib, p.xy + 0.71, gx.xy, gy.xy); }`;
// the cloth itself, and the roots under the pile
const cloth = () => once('cloth', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uFib = { value: fibres() }; VERT(sh, false);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB, vBn; varying vec2 vF; uniform sampler2D uFib;' + LOOKUP)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float bV = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb *= mix(1.0 + 0.10 * (fibre(vB * 1.3, vBn).g - 0.5), 0.80, smoothstep(0.0, 0.3, vF.x));
        totalEmissiveRadiance += diffuseColor.rgb * 0.09; diffuseColor.rgb *= 1.0 + 0.22 * bV * bV; }`); };
  m.customProgramCacheKey = () => 'bear4'; return m; });
const plush = () => once('plush', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uFib = { value: fibres() }; sh.uniforms.uPile = PILE; VERT(sh, true);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB, vBn; varying vec2 vF; uniform sampler2D uFib;' + LOOKUP)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 bF = fibre(vB, vBn); if (vF.x < 0.02 || bF.r < vF.y * 0.93) discard;`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float bV = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb *= mix(0.86, 1.12, vF.y) * (0.94 + 0.12 * bF.g);      // darker between the fibres, paler at the tips
        totalEmissiveRadiance += diffuseColor.rgb * 0.09; diffuseColor.rgb *= 1.0 + 0.45 * bV * bV * vF.y; }`); };
  m.customProgramCacheKey = () => 'bear4p'; return m; });
const skins = (k) => once('skins' + k, () => { const a = shape(k), g = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'color', 'aN']) g.setAttribute(n, a.attributes[n]);
  g.setIndex(new THREE.BufferAttribute(raw(DATA[k].h, Uint16Array), 1)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(ORDER), 1)); g.instanceCount = 8; a.computeBoundingSphere(); g.boundingSphere = a.boundingSphere.clone(); g.boundingSphere.radius += 0.1; return g; });
const V = new THREE.Vector3(), Q = new THREE.Vector3();
function nearer(r, s, cam) {          // close by every skin, further off a few (asked just before each is drawn)
  const d = V.setFromMatrixPosition(this.matrixWorld).distanceTo(Q.setFromMatrixPosition(cam.matrixWorld)) / Math.max(1e-3, this.matrixWorld.getMaxScaleOnAxis()), n = d < 11 ? 14 : d < 18 ? 8 : 4; this.geometry.instanceCount = this.userData.low ? Math.min(6, n) : n;
}

const kumaTex = (canvasTex) => once('kuma', () => canvasTex(256, 176, (g, W, H) => {       // a cream patch, くま sewn on it by hand in brown thread
  g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#f3ecdf'; g.strokeStyle = '#7d5f55'; g.lineWidth = 5; g.beginPath(); g.roundRect(7, 7, W - 14, H - 14, 58); g.fill(); g.stroke();
  g.strokeStyle = '#6b4a42'; g.lineWidth = 12; const s = (f) => { g.beginPath(); f(); g.stroke(); };
  s(() => { g.moveTo(94, 46); g.quadraticCurveTo(70, 72, 57, 87); g.quadraticCurveTo(74, 106, 97, 130); });
  s(() => { g.moveTo(140, 63); g.lineTo(204, 60); }); s(() => { g.moveTo(144, 87); g.lineTo(200, 85); });
  s(() => { g.moveTo(173, 40); g.bezierCurveTo(175, 70, 175, 96, 174, 116); g.bezierCurveTo(170, 140, 138, 140, 139, 123); g.bezierCurveTo(142, 108, 178, 112, 204, 134); });
}));
const labelGeo = () => once('label', () => { const d = DATA.label, U = [], I = []; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { U.push(i / (d.w - 1), 1 - j / (d.h - 1)); if (i < d.w - 1 && j < d.h - 1) { const a = j * d.w + i; I.push(a, a + d.w, a + 1, a + 1, a + d.w, a + d.w + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(places(d.p), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; });
// both eyes in one: brown buttons set into the plush
const eyesGeo = (k) => once('eyes' + k, () => { const P = [], N = [], I = [];
  for (const e of DATA.eyes) { const n = new THREE.Vector3(e[3], e[4], e[5]), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), glint = k === 'g', s = new THREE.SphereGeometry(1, glint ? 14 : 20, glint ? 10 : 14), b = P.length / 3;
    const c = new THREE.Vector3(e[0], e[1], e[2]).addScaledVector(n, 0.030), S = glint ? [0.023, 0.025, 0.012] : [0.094, 0.098, 0.066]; if (glint) c.add(new THREE.Vector3(-0.030, 0.037, 0).applyQuaternion(q)).addScaledVector(n, 0.058);
    s.scale(...S).applyQuaternion(q).translate(c.x, c.y, c.z); P.push(...s.attributes.position.array); N.push(...s.attributes.normal.array); for (const i of s.index.array) I.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; });

// K: what world.js lends: { canvasTex, tween }; o.low: a small phone, fewer skins
export function buildBear(K, o = {}) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body); body.add(head); head.position.set(...DATA.head.at);
  const add = (to, geo, m, cast = true) => { const q = new THREE.Mesh(geo, m); q.castShadow = cast; q.receiveShadow = true; to.add(q); return q; };
  const fur = (to, k) => { add(to, shape(k), cloth()); const p = add(to, skins(k), plush(), false); p.userData.low = !!o.low; p.onBeforeRender = nearer; };
  const hang = (to, k, from = [0, 0, 0]) => { const p = new THREE.Group(); p.position.set(...DATA[k].at.map((v, i) => v - from[i])); to.add(p); fur(p, k); return p; };
  fur(body, 'body'); fur(head, 'head');
  add(body, labelGeo(), once('labelM', () => new THREE.MeshStandardMaterial({ map: kumaTex(K.canvasTex), transparent: true, alphaTest: 0.4, roughness: 1 })), false);
  const arms = ['armL', 'armR'].map(k => hang(body, k)), ears = ['earL', 'earR'].map(k => hang(head, k, DATA.head.at));
  add(head, eyesGeo('b'), once('bead', () => new THREE.MeshStandardMaterial({ color: 0x6a4d5c, emissive: 0x24161f, roughness: 0.28 })), false);
  add(head, eyesGeo('g'), once('glint', () => new THREE.MeshBasicMaterial({ color: 0xfff6ee })), false);
  g.scale.setScalar(1.35);
  return { g, w: 3.8, d: 3.6, h: 5.2, kind: 'bear', head, react() {
    K.tween(0.45, k => { const u = Math.sin(Math.PI * k); body.position.y = u * 0.45; body.rotation.z = Math.sin(Math.PI * 2 * k) * 0.07;
      for (const e of ears) e.rotation.x = -u * 0.3;                                          // the ears flop
      arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * u * 0.25; }); });                // the arms fly up a little
  } };
}
