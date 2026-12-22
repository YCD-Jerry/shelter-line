// The headphones of the skin that has to be earned, and the notes that spring up at a turn (Jerry 2026-12-21; made again
// 2026-12-22 15:05: "look what these headphones have become"). As in the official game: a dark pair on the head of the
// line. A padded band well over the top, slim sliders, round cups with soft cushions. Built round a head of size 1; it
// faces along z. The game and the pictures of the skins' page (ui/make_skins.cjs) use this same pair.
import * as THREE from 'three';

const ring = (pts, n = 40) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), n).rotateZ(-Math.PI / 2);      // turned round x, the way a cup faces
// a flat strap with rounded edges bent into half an ellipse: rx, ry to its middle, w wide, t thick, from angle a to pi - a
function strap(rx, ry, w, t, a = 0, n = 36) {
  const pos = [], idx = [], sec = [], C = 4, e = t / 2;
  for (let q = 0; q < 4; q++) for (let i = 0; i <= C; i++) { const b = (q + i / C) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1; sec.push([sx * (w / 2 - e) + Math.cos(b) * e, sy * 0.0001 + Math.sin(b) * e]); }
  const m = sec.length;
  for (let i = 0; i <= n; i++) { const u = a + (Math.PI - 2 * a) * i / n, c = Math.cos(u), s = Math.sin(u), L = Math.hypot(c / rx, s / ry), nx = c / rx / L, ny = s / ry / L;
    for (const [z, h] of sec) pos.push(c * rx + nx * h, s * ry + ny * h, z);
    if (i < n) for (let j = 0; j < m; j++) { const p = i * m + j, q = i * m + (j + 1) % m; idx.push(p, q, p + m, q, q + m, p + m); } }
  for (const [o, f] of [[0, 1], [n * m, 0]]) for (let j = 1; j < m - 1; j++) f ? idx.push(o, o + j + 1, o + j) : idx.push(o, o + j, o + j + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function makePhones() {
  const g = new THREE.Group(), std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
  const shell = std(0x747986, 0.45), soft = std(0x3b3e47, 0.92), steel = std(0xe6e8ed, 0.35), add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const Y = 0.06, X = 0.66;
  add(strap(X + 0.03, 0.8, 0.22, 0.07, 0.42), shell, 0, Y); add(strap(X - 0.035, 0.735, 0.17, 0.075, 0.62), soft, 0, Y);          // the band and the pad under it
  add(strap(X + 0.03, 0.8, 0.075, 0.035, 0.1), steel, 0, Y);                                                                     // the sliders, coming out of its ends
  const cup = ring([[0, 0.17], [0.2, 0.17], [0.3, 0.15], [0.345, 0.1], [0.36, 0.03], [0.35, -0.03], [0.3, -0.05]]), pad = ring([[0.16, -0.04], [0.29, -0.03], [0.335, -0.065], [0.335, -0.11], [0.29, -0.15], [0.21, -0.15], [0.17, -0.11], [0.16, -0.04]]), cap = ring([[0, 0.186], [0.17, 0.186], [0.185, 0.178], [0.185, 0.16]]);
  for (const s of [-1, 1]) for (const [geo, m] of [[cup, shell], [pad, soft], [cap, steel]]) add(geo, m, s * (X + 0.02), -0.02).rotation.y = s > 0 ? 0 : Math.PI;
  for (const m of [shell, soft, steel]) marked(m);
  return g;
}
// The picture's own effects (the line drawing, the black, ../engine/post.js) leave the line as it is, by its pink; the
// headphones are grey, so they say it in the alpha they write, which nothing else ever makes negative: -4 means 'leave me'
function marked(m) {
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = -4.0;'); };
  m.customProgramCacheKey = () => 'phones'; return m;
}
// The notes, modelled (Jerry 2026-12-22 15:15: more substance to them): thick, with rounded edges and a gloss, one mould
// each, about 1 high and standing on 0. An eighth, a pair of eighths, a sixteenth, a pair of sixteenths, a quarter, a clef
export const NOTES = 6;
const T = 0.17, solid = (sh, z = 0, t = T, b = 0.045) => new THREE.ExtrudeGeometry(sh, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, z - t / 2 + b);
const poly = (...q) => new THREE.Shape(q.map(p => new THREE.Vector2(...p)));
const headAt = (x, y) => { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(0.185, 0.135, 0.125).rotateZ(0.42).translate(x, y, 0); return g.toNonIndexed(); };
const stem = (x, y, top) => { const g = new THREE.CapsuleGeometry(0.036, top - y - 0.072, 4, 10); g.translate(x + 0.145, (y + top) / 2, 0); return g.toNonIndexed(); };
const flag = (x, y) => { const s = new THREE.Shape(); s.moveTo(x, y); s.bezierCurveTo(x + 0.04, y - 0.17, x + 0.32, y - 0.2, x + 0.24, y - 0.5); s.bezierCurveTo(x + 0.22, y - 0.35, x + 0.12, y - 0.3, x, y - 0.29); s.closePath(); return solid(s, 0, 0.1, 0.03); };
const beam = (x0, x1, y0, y1, h) => solid(poly([x0, y0 - h], [x1, y1 - h], [x1, y1], [x0, y0]), 0, 0.15, 0.035);
export function noteGeo(kind) {
  const L = [
    () => [headAt(-0.1, 0.14), stem(-0.1, 0.16, 1), flag(0.045, 1)],
    () => [headAt(-0.24, 0.13), stem(-0.24, 0.15, 0.9), headAt(0.26, 0.22), stem(0.26, 0.24, 1), beam(-0.131, 0.441, 0.9, 1, 0.17)],
    () => [headAt(-0.1, 0.14), stem(-0.1, 0.16, 1.05), flag(0.045, 1.05), flag(0.045, 0.83)],
    () => [headAt(-0.24, 0.13), stem(-0.24, 0.15, 0.94), headAt(0.26, 0.22), stem(0.26, 0.24, 1.04), beam(-0.131, 0.441, 0.94, 1.04, 0.125), beam(-0.131, 0.441, 0.74, 0.84, 0.115)],
    () => [headAt(-0.07, 0.14), stem(-0.07, 0.16, 1)],
    () => { const S = new THREE.Path(), at = (x, y) => [(x - 62) / 95, (122 - y) / 95], go = (...q) => { const v = []; for (let i = 0; i < 6; i += 2) v.push(...at(q[i], q[i + 1])); S.bezierCurveTo(...v); };
      S.moveTo(...at(60, 78)); go(52, 76, 50, 65, 59, 62); go(70, 58, 80, 67, 77, 78); go(74, 91, 54, 93, 46, 82); go(36, 67, 50, 53, 60, 43); go(72, 31, 73, 10, 65, 10); go(56, 10, 54, 28, 57, 44); S.lineTo(...at(67, 104)); go(69, 118, 50, 120, 50, 108);
      const c = new THREE.CatmullRomCurve3(S.getSpacedPoints(60).map((q, i) => new THREE.Vector3(q.x, q.y, 0.05 * Math.sin(i * 0.21)))), end = (q, r) => new THREE.SphereGeometry(r, 14, 10).translate(...at(...q), 0).toNonIndexed();
      return [new THREE.TubeGeometry(c, 90, 0.042, 8).toNonIndexed(), end([52, 107], 0.075), end([60, 78], 0.045)]; },
  ][kind]().map(g => g.index ? g.toNonIndexed() : g);
  const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3]]) { const all = L.map(q => q.attributes[k].array), out = new Float32Array(all.reduce((a, q) => a + q.length, 0)); let o = 0; for (const q of all) { out.set(q, o); o += q.length; } g.setAttribute(k, new THREE.BufferAttribute(out, n)); }
  return g;
}
// lacquer in the line's colour: a light of its own at the edges, and the small bright window every glossy thing carries
export function noteMat(color, light) {
  const m = new THREE.MeshStandardMaterial({ color, emissive: light, emissiveIntensity: 0.22, roughness: 0.28 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 nn = normalize(normal), vv = normalize(vViewPosition); float ed = 1.0 - clamp(dot(nn, vv), 0.0, 1.0), up = smoothstep(-0.6, 0.9, nn.y);
        diffuseColor.rgb *= mix(vec3(0.62, 0.46, 0.62), vec3(1.0), up); totalEmissiveRadiance *= mix(0.5, 1.3, up);
        totalEmissiveRadiance += vec3(0.95, 0.85, 0.9) * (0.75 * smoothstep(0.9, 0.97, dot(nn, normalize(vec3(-0.35, 0.55, 0.76)))) + 0.35 * ed * ed * ed * up); }`)
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = -4.0;'); };
  m.customProgramCacheKey = () => 'note'; return m;
}
