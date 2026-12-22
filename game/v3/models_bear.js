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
  g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(raw(d.c, Uint8Array), v => (v / 255) ** 2), 3)); g.setIndex(new THREE.BufferAttribute(raw(d.i, Uint16Array), 1)); return g; });

// short velour: light creeps into the shade, the edge turns pale, and close by the nap shows as a fine soft mottling (it
// is gone before it could shimmer; no strands standing out, those were what made the last one look wild)
const cloth = () => once('cloth', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vB = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB;
      float bH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float bN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(bH(i), bH(i + vec3(1, 0, 0)), f.x), mix(bH(i + vec3(0, 1, 0)), bH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bH(i + vec3(0, 0, 1)), bH(i + vec3(1, 0, 1)), f.x), mix(bH(i + vec3(0, 1, 1)), bH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float bV = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), bW = fwidth(vB.x) + fwidth(vB.y) + fwidth(vB.z), bK = 1.0 - smoothstep(0.012, 0.035, bW);
        if (bK > 0.0) diffuseColor.rgb *= 1.0 + bK * (0.13 * (bN(vec3(vB.x + vB.y * 0.6, vB.y - vB.x * 0.6, vB.z + vB.y * 0.4) * 58.0 + 9.0) - 0.5) + 0.08 * (bN(vec3(vB.x - vB.z * 0.7, vB.y, vB.z + vB.x * 0.7) * 21.0 + 40.0) - 0.5));
        totalEmissiveRadiance += diffuseColor.rgb * 0.09; diffuseColor.rgb *= 1.0 + 0.22 * bV * bV; }`); };
  m.customProgramCacheKey = () => 'bear3'; return m; });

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
    const c = new THREE.Vector3(e[0], e[1], e[2]).addScaledVector(n, 0.018), S = glint ? [0.023, 0.025, 0.012] : [0.094, 0.098, 0.066]; if (glint) c.add(new THREE.Vector3(-0.030, 0.037, 0).applyQuaternion(q)).addScaledVector(n, 0.058);
    s.scale(...S).applyQuaternion(q).translate(c.x, c.y, c.z); P.push(...s.attributes.position.array); N.push(...s.attributes.normal.array); for (const i of s.index.array) I.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; });

// K: what world.js lends: { canvasTex, tween }
export function buildBear(K) {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body); body.add(head); head.position.set(...DATA.head.at);
  const add = (to, geo, m, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  const hang = (to, k, from = [0, 0, 0]) => { const p = new THREE.Group(); p.position.set(...DATA[k].at.map((v, i) => v - from[i])); to.add(p); add(p, shape(k), cloth()); return p; };
  add(body, shape('body'), cloth()); add(head, shape('head'), cloth());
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
