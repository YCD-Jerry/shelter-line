// What Tokyo's places share: the pictures on big screens, taxis, buses, signs that hang over a pavement, and a street frame
// whose kerbs follow the route, so that the road is no wider than the line's own swing asks for. All names are made up.
import * as THREE from 'three';
import { Kit, craft, mesh, box, canvasTex, once, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { groundMat } from '../engine/ground.js';
import { PAVING, wetMat as rained } from './city.js';
import { midline, posAt, K, PI, TAU, lerp } from './land.js';

// ---------------------------------------------------------------- the pictures on the screens
// Nothing is advertised: plain shapes that slide, one sort after the other. A tap cuts to the next.
export const screenMat = (uCut, uBeat, power) => new THREE.ShaderMaterial({ clipping: true, uniforms: { uCut, uBeat, uK: { value: power } }, vertexShader: `#include <common>
  #include <clipping_planes_pars_vertex>
  attribute float aN; varying vec2 vU; varying float vN;
  void main() { vU = uv; vN = aN; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
  }`, fragmentShader: `#include <common>
  #include <clipping_planes_pars_fragment>
  uniform float uCut, uBeat, uK; varying vec2 vU; varying float vN;
  vec3 pal(float i) { i = mod(i, 5.0); return i < 1.0 ? vec3(0.05, 0.42, 0.85) : i < 2.0 ? vec3(0.98, 0.42, 0.26) : i < 3.0 ? vec3(0.04, 0.62, 0.58) : i < 4.0 ? vec3(0.99, 0.74, 0.18) : vec3(0.55, 0.24, 0.72); }
  void main() {
  #include <clipping_planes_fragment>
  float cut = floor(uCut + 0.001), slide = smoothstep(0.0, 1.0, fract(uCut + 0.001)), n = cut + vN; if (vU.x < slide && slide > 0.0) n += 1.0;
  float kind = mod(n, 3.0), t = uBeat * 0.25; vec2 p = (vU - 0.5) * vec2(1.78, 1.0); vec3 a = pal(n), b = pal(n + 1.0), c;
  if (kind < 0.5) { c = mix(a, a * 0.45 + 0.5, vU.y); float d = length(p - vec2(0.42 * sin(t), 0.02)); c = mix(c, vec3(1.0, 0.97, 0.90), smoothstep(0.262, 0.25, d)); c = mix(c, b, smoothstep(0.01, 0.0, p.y + 0.24 + 0.05 * sin(p.x * 5.0 + t * 4.0))); }
  else if (kind < 1.5) { float s = fract((p.x + p.y) * 1.3 - t * 0.6); c = mix(vec3(0.96, 0.97, 0.98), a, step(0.5, s)); c = mix(c, b, step(0.9, s)); }
  else { vec2 g = p * 4.0, id = floor(g), f = fract(g) - 0.5; float w = 0.5 + 0.5 * sin(id.x * 0.9 + id.y * 1.7 - t * 6.0); c = mix(a * 0.35, mix(a, vec3(1.0), 0.55), smoothstep(0.02, 0.0, length(f) - 0.12 - 0.3 * w)); }
  vec2 e = min(vU, 1.0 - vU); c *= smoothstep(0.0, 0.012, min(e.x * 1.78, e.y));
  gl_FragColor = vec4(c * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
// a piece of a cylinder's skin, from angle a0 to a1 (0 looks toward +z), its picture upright from outside
export function curved(parts, r, seg = 20) {
  const V = [], U = [], N = [], A = [], I = [];
  for (const [a0, a1, y0, y1, k = 0] of parts) for (let i = 0; i <= seg; i++) { const a = lerp(a0, a1, i / seg), s = Math.sin(a), c = Math.cos(a), n = V.length / 3; for (const [y, v] of [[y0, 0], [y1, 1]]) { V.push(s * r, y, c * r); N.push(s, 0, c); U.push(i / seg, v); A.push(k); } if (i < seg) I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aN', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g;
}
export const sign = (text, w, h, bg, fg, power = 0) => { const t = canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.66}px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif`; g.fillText(text, w / 2, h * 0.54, w * 0.94); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: power }); };

// dry ground by day, wet by night
export const wetMat = (paint, o) => o.wet > 0.05 ? rained(paint, o) : groundMat(paint, { colour: o.colour, name: o.name });

// a taxi: a boxy saloon with a lamp on its roof, looking toward +z, 9.2 m long (the street's things are twice life size)
export const taxi = (c, c2) => once('taxi' + c, () => {
  const k = new Kit(5), side = new THREE.Shape(); [[-4.5, 0.75], [-4.55, 1.7], [-4.2, 2.0], [-2.9, 2.1], [-1.9, 3.15], [1.2, 3.15], [2.3, 2.1], [4.2, 1.85], [4.55, 1.5], [4.5, 0.75]].forEach(([z, y], i) => i ? side.lineTo(z, y) : side.moveTo(z, y));
  const body = new THREE.ExtrudeGeometry(side, { depth: 3.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -1.65).rotateY(-PI / 2); k.add(body, c, METAL, 0, 0, 0);
  const glass = 0x48637e; for (const e of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(-2.5, 2.15); w.lineTo(-1.75, 2.98); w.lineTo(1.05, 2.98); w.lineTo(1.9, 2.15); k.add(new THREE.ExtrudeGeometry(w, { depth: 0.04, bevelEnabled: false }).rotateY(-PI / 2), glass, GLAZE, e > 0 ? 1.82 : -1.78, 0, 0); k.add(box(0.05, 0.95, 0.14, 0.01), c, METAL, e * 1.81, 2.55, -0.3); k.add(box(0.05, 0.3, 8.6, 0.01), c2, FLAT, e * 1.78, 1.42, 0); for (const z of [-2.8, 2.8]) { k.add(new THREE.CylinderGeometry(0.72, 0.72, 0.42, 18).rotateZ(PI / 2), 0x20242a, FLAT, e * 1.62, 0.72, z); k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.45, 14).rotateZ(PI / 2), 0xc9d0d6, METAL, e * 1.63, 0.72, z); } k.add(box(0.62, 0.34, 0.1, 0.03), 0xfff4d0, GLAZE, e * 1.25, 1.42, 4.62); k.add(box(0.62, 0.34, 0.1, 0.03), 0xd8342a, GLAZE, e * 1.25, 1.62, -4.62); }
  k.add(box(2.9, 1.42, 0.04, 0.01), glass, GLAZE, 0, 2.66, 1.86, { rx: -0.81 }); k.add(box(2.9, 1.32, 0.04, 0.01), glass, GLAZE, 0, 2.68, -2.5, { rx: 0.76 }); k.add(box(1.1, 0.42, 0.5, 0.08), 0xffe9a8, GLAZE, 0, 3.46, 0); k.add(box(3.4, 0.36, 0.3, 0.05), 0x2c3138, FLAT, 0, 0.85, 4.55); k.add(box(3.4, 0.36, 0.3, 0.05), 0x2c3138, FLAT, 0, 0.85, -4.55);
  const o = craft(k.geo(0)); o.name = 'taxi'; return o; });

// a city bus, 19 m long, looking toward +z
export const bus = (c, c2) => once('bus' + c, () => {
  const k = new Kit(6), L = 19, w = 4.5; k.add(box(w, 4.6, L, 0.18), c, METAL, 0, 3.2, 0); k.add(box(w + 0.03, 0.7, L - 0.6, 0.02), c2, FLAT, 0, 1.75, 0); k.add(box(w + 0.05, 1.5, L - 2.6, 0.02), 0x48637e, GLAZE, 0, 3.75, -0.4); k.add(box(w - 0.5, 2.0, 0.06, 0.02), 0x48637e, GLAZE, 0, 3.55, L / 2); k.add(box(w - 1.4, 0.55, 0.08, 0.02), 0xffb648, GLAZE, 0, 5.0, L / 2 + 0.02); k.add(box(2.4, 0.4, 5, 0.1), 0xd5dade, METAL, 0, 5.65, -2);
  for (const e of [-1, 1]) { for (let i = 0; i < 7; i++) k.add(box(0.05, 1.6, 0.14, 0.01), c, METAL, e * (w / 2 + 0.03), 3.75, -7.6 + i * 2.4); for (const z of [-5.6, 5.8]) k.add(new THREE.CylinderGeometry(0.95, 0.95, 0.5, 18).rotateZ(PI / 2), 0x20242a, FLAT, e * (w / 2 - 0.2), 0.95, z); k.add(box(0.7, 0.36, 0.08, 0.02), 0xfff4d0, GLAZE, e * 1.6, 1.5, L / 2 + 0.02); }
  const o = craft(k.geo(0)); o.name = 'bus'; return o; });

// ---------------------------------------------------------------- signs: sixteen shops that do not exist, all on one picture
const NAMES = ['喫茶あおぞら', '麺処みなと', 'カラオケ星声', '居酒屋ひので', '眼鏡まつば', '古書七色堂', '純喫茶ルリ', '薬局さくら坂', '寿司なぎさ', 'ゲーム銀河館', '旅館月見荘', '中華福来軒', '焼鳥とまり木', '楽器の音羽', '写真館ひかり', '占い三日月'], INK = [['#d8372e', '#fff'], ['#fff', '#c22a26'], ['#1f5fa8', '#fff'], ['#f3c321', '#3a2416'], ['#1d7a52', '#fff'], ['#fff', '#1f4c86'], ['#7a2d6d', '#ffe9b8'], ['#f07a26', '#fff']];
const atlas = () => once('tokyosigns', () => canvasTex(1024, 1024, (g) => { NAMES.forEach((n, i) => { const x = i % 8 * 128, y = Math.floor(i / 8) * 512, [bg, fg] = INK[(i * 3 + (i > 7 ? 1 : 0)) % 8]; g.fillStyle = bg; g.fillRect(x, y, 128, 512); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 110, 494); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const h = Math.min(82, 470 / n.length); g.font = `700 ${h * 0.94}px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif`; [...n].forEach((c, j) => { g.save(); g.translate(x + 64, y + 256 + (j - (n.length - 1) / 2) * h); if (c === 'ー') g.rotate(PI / 2); g.fillText(c, 0, 0); g.restore(); }); }); }));
// boards that hang out over the pavement, all in one mesh. list: [x, y (its middle), z, turn (the way it faces), width, height, which]
export function hangingSigns(list, glow = 0) {
  const V = [], N = [], U = [], I = []; for (const [x, y, z, ry, w, h, n] of list) { const c = Math.cos(ry), s = Math.sin(ry), u0 = n % 8 / 8, v1 = 1 - Math.floor(n % 16 / 8) / 2; for (const f of [1, -1]) { const b = V.length / 3; for (const [a, e, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const px = a * f * w / 2, pz = f * 0.14; V.push(x + c * px + s * pz, y + e * h / 2, z - s * px + c * pz); N.push(s * f, 0, c * f); U.push(u0 + u / 8, v1 - 0.5 + v / 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const o = mesh(g, new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.6, emissive: 0xffffff, emissiveMap: atlas(), emissiveIntensity: glow }), 0, 0, 0, false); o.name = 'signs'; o.userData.hangs = 'on the houses'; return o;
}

// ---------------------------------------------------------------- the frame of a straight street
// at(u, s): u metres along from b0, s to the right. left(u), right(u): where its kerbs are, `room` metres off the route's widest swing thereabouts
export function frame(W, B0, B1, { room = 3, least = 6.5, reach = 12, after = 7 } = {}) {
  const L = midline(B0, B1, { w: 5 }), p0 = L.mid(B0), p1 = L.mid(B1), len = Math.hypot(p1.x - p0.x, p1.z - p0.z), dx = (p1.x - p0.x) / len, dz = (p1.z - p0.z) / len, RY = Math.atan2(dx, dz), Q = [];
  for (let b = B0 - 2 * K; b < B1 + after * K; b += 0.25 * K) { const p = posAt(b); Q.push([(p.x - p0.x) * dx + (p.z - p0.z) * dz, -(p.x - p0.x) * dz + (p.z - p0.z) * dx]); }
  const side = (e) => { const raw = (u) => { let m = least; for (const [a, s] of Q) if (Math.abs(a - u) < reach) m = Math.max(m, s * e + room); return Math.min(24, m); }, C = []; for (let i = 0; i <= 260; i++) { const u = -120 + i * 3; let t = 0; for (let j = -4; j <= 4; j++) t += raw(u + j * 2.5); C.push(t / 9); } return (u) => { const q = Math.max(0, Math.min(259.99, (u + 120) / 3)), i = Math.floor(q); return lerp(C[i], C[i + 1], q - i); }; };
  const at = (u, s) => ({ x: p0.x + dx * u - dz * s, z: p0.z + dz * u + dx * s }), put = (o, u, s, y = 0, ry = 0, opt = {}) => { const q = at(u, s); W.add(o, q.x, q.z, { y, ry: RY + ry, ...opt }); return o; };
  const left = side(-1), right = side(1);
  // a pavement from u0 to u1: from the kerb (e: -1 left, 1 right) out to `to` metres from the middle; the kerb is a lighter stone
  const pavement = (u0, u1, e, to, mat, y = 0.24) => { const V = [], C = [], I = [], n = Math.ceil((u1 - u0) / 3); for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), k = e < 0 ? left(u) : right(u); [[k, 0, 1.3], [k, y, 1.3], [k + 0.4, y, 1.3], [k + 0.41, y, 1], [to, y, 1]].forEach(([s, h, t]) => { const q = at(u, e * s); V.push(q.x, h, q.z); C.push(t, t, t); }); if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j; e < 0 ? I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6) : I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } }
    for (const i of [0, n]) { const u = i ? u1 : u0, b = V.length / 3, k = e < 0 ? left(u) : right(u); for (const [s, h] of [[k, 0], [k, y], [to, y], [to, 0]]) { const q = at(u, e * s); V.push(q.x, h, q.z); C.push(1.2, 1.2, 1.2); } (e < 0) === !i ? I.push(b, b + 1, b + 2, b, b + 2, b + 3) : I.push(b, b + 2, b + 1, b, b + 3, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = 'pavement'; W.add(o); return o; };
  return { at, put, len, RY, left, right, pavement };
}

// an arrow painted on the road, 7 m long, pushed as bars onto a list for stripes(); ahead: along the street, else back
export const arrow = (S, at, RY, u, s, ahead) => { const e = ahead ? 1 : -1, bar = (du, ds, w, d) => { const q = at(u + e * du, s + ds); S.push([q.x, q.z, w, d, RY]); }; bar(-1.2, 0, 0.3, 4.6); for (let i = 0; i < 24; i++) bar(1.05 + i * 0.1, 0, 1.7 * (1 - i / 24), 0.11); };
// iron covers in the road, all in one mesh, set down where chance puts them
export function manholes(at, RY, r, u0, u1, wide) { const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.85, 20).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: once('cover', () => canvasTex(128, 128, (g) => { g.fillStyle = '#565a60'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#84898f'; g.lineWidth = 5; for (const q of [56, 40, 24]) { g.beginPath(); g.arc(64, 64, q, 0, 7); g.stroke(); } g.fillStyle = '#84898f'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillRect(64 + Math.cos(a) * 48 - 3, 64 + Math.sin(a) * 48 - 3, 6, 6); } })), roughness: 0.6, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -1 }), 12), m = new THREE.Matrix4(); for (let i = 0; i < 12; i++) { const u = lerp(u0, u1, (i + r() * 0.8) / 12), q = at(u, (r() - 0.5) * 2 * wide(u)); im.setMatrixAt(i, m.makeRotationY(RY + r()).setPosition(q.x, 0, q.z)); } im.receiveShadow = true; im.name = 'manholes'; im.computeBoundingSphere(); return im; }
// street trees, three sorts among each other, in the dull green of a city summer. places as for World.many
export const grove = (W, P) => { for (const n of [2, 4, 5]) { const L = P.filter((_, i) => i % 3 === [2, 4, 5].indexOf(n)); if (L.length) W.many(M.makeTree({ seed: n, height: 6.4, leaf: [0x4f7a3c, 0x456f3e, 0x5d8044][n % 3], far: true }), L); } };
