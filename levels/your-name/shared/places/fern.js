// Ferns, the floor of a cedar wood: seven or eight fronds that rise from one root, bow over and hang at the tip, each with leaflets
// down both its sides, longest a third of the way up.
//   ferns(W, [[x, y, z, turn, size], ...], { dim: 0xb0b8b0 })          size 1: about 0.8 m high, 1.7 m across
import * as THREE from 'three';
import { once } from '../models/core.js';
import { rng, TAU, lerp } from './land.js';
const DEEP = new THREE.Color(0x3a6e3c), YOUNG = new THREE.Color(0x74b04a);
const fernGeo = (seed) => once('fern' + seed, () => {
  const r = rng(700 + seed), P = [], C = [], N = [], I = [], c = new THREE.Color(), n = 7 + seed % 2, up = new THREE.Vector3();
  const put = (p, k, m) => { P.push(p.x, p.y, p.z); C.push(k.r, k.g, k.b); N.push(m.x, m.y, m.z); return P.length / 3 - 1; };
  for (let f = 0; f < n; f++) {
    const a = (f + 0.5 * (r() - 0.5)) / n * TAU, long = 0.82 + 0.3 * r(), high = 0.72 + 0.2 * r(), age = r(), ca = Math.cos(a), sa = Math.sin(a), STEPS = 11;
    const at = (t) => { const o = long * (0.12 + 0.95 * t ** 1.15), y = high * Math.sin(Math.PI * (0.06 + 0.74 * t)) - 0.06; return new THREE.Vector3(ca * o, y, sa * o); };
    for (let i = 1; i <= STEPS; i++) {
      const t = i / (STEPS + 0.4), p = at(t), q = at(Math.min(1, t + 0.07)), wide = 0.30 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.86 * t)) ** 0.8 * long, d = q.clone().sub(p).normalize(), s = new THREE.Vector3(-sa, 0, ca); up.crossVectors(s, d).normalize(); if (up.y < 0) up.negate();
      c.copy(DEEP).lerp(YOUNG, Math.min(1, 0.05 + 0.6 * t + 0.3 * age)); const dark = c.clone().multiplyScalar(0.5);
      for (const k of [-1, 1]) { const w = 0.075 * long, tip = p.clone().addScaledVector(s, k * wide).addScaledVector(d, 0.09 + 0.05 * r()); tip.y -= 0.05 + 0.12 * wide; const m = up.clone().addScaledVector(s, k * 0.35).add(new THREE.Vector3(ca * 0.25, 0, sa * 0.25)).normalize(), l = put(p.clone().addScaledVector(d, -w * 0.4), dark, m), h = put(p.clone().addScaledVector(d, w), dark, m), g = put(p.clone().lerp(tip, 0.55).addScaledVector(d, w * 0.55), c, m), e = put(tip, c, m); I.push(l, e, g, l, g, h); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
});
const stuff = () => once('fern stuff', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, defines: { LOOK_GROUND: '' } }));      // (no light along the edges: every leaflet is one)
export function ferns(W, list, { dim = 0xffffff, name = 'ferns', shadow = false } = {}) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), D = new THREE.Color(dim).multiplyScalar(1.45);
  for (const s of [0, 1]) { const L = list.filter((_, i) => i % 2 === s); if (!L.length) continue; const im = new THREE.InstancedMesh(fernGeo(s), stuff(), L.length); L.forEach(([x, h, z, a, k], i) => { im.setMatrixAt(i, m.compose(new THREE.Vector3(x, h, z), q.setFromAxisAngle(y, a), new THREE.Vector3(k, k * (0.85 + 0.3 * ((i * 7) % 10) / 10), k))); im.setColorAt(i, c.copy(D).multiplyScalar(lerp(0.75, 1.15, ((i * 13) % 17) / 17))); }); im.name = name; im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); W.add(im); }
}
// the floor between the trunks of forest.js: in drifts, thickest at the edge of the light, none on the way; free(x, z, r): false where somebody walks
export function fernFloor(W, { L, H }, b0, b1, { n = 14, seed = 3, from = 3.4, to = 17, sides = [-1, 1], free = () => true, dim } = {}) {
  const r = rng(seed * 31), list = []; for (let i = 0; i < n * (b1 - b0); i++) { const b = b0 + r() * (b1 - b0), s = sides[Math.floor(r() * sides.length)] * (from + (to - from) * r() ** 1.3), q = L.bank(b, s), k = 0.7 + 0.75 * r(); if (W.gap(q.x, q.z) < 1.7 + 0.9 * k || !free(q.x, q.z, 0.9 * k) || Math.sin(q.x * 0.31 + 1.7 * Math.sin(q.z * 0.23)) + 0.6 * Math.sin(q.z * 0.52) < -0.35 + 0.4 * r()) continue; list.push([q.x, H(q.x, q.z) - 0.03, q.z, r() * TAU, k]); }
  ferns(W, list, { dim }); return list.length;
}
