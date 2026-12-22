// Smaller model data (2026-12-22). A built mesh keeps its normals and colours as 32-bit floats, three times what they
// need. Once a part of the level is put together, packUnder(objects) rewrites them in place: normals in 8 bits, colours
// in 16. Positions and texture coordinates stay as they are. Left alone: points and lines, anything that says it changes
// (DynamicDrawUsage), and colours brighter than 1. Call it after everything that reads or merges the geometry has run.
import * as THREE from 'three';

export function packGeometry(g) {
  if (!g || g.userData.packed || !g.attributes || g.isInstancedBufferGeometry) return; g.userData.packed = true;
  const n = g.attributes.normal, c = g.attributes.color, plain = (a) => a && a.isBufferAttribute && !a.isInstancedBufferAttribute && a.array instanceof Float32Array && a.usage !== THREE.DynamicDrawUsage && a.itemSize === 3;
  if (plain(n)) { const A = n.array, m = n.count, o = new Int8Array(m * 4); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { const v = A[i * 3 + k]; o[i * 4 + k] = v !== v ? 0 : Math.round(Math.min(1, Math.max(-1, v)) * 127); } g.setAttribute('normal', new THREE.BufferAttribute(o, 4, true)); }
  if (plain(c)) { const A = c.array; let top = 0; for (let i = 0; i < A.length; i++) if (A[i] > top) top = A[i]; if (top <= 1) { const o = new Uint16Array(A.length); for (let i = 0; i < A.length; i++) o[i] = Math.round(Math.max(0, A[i]) * 65535); g.setAttribute('color', new THREE.BufferAttribute(o, 3, true)); } }
}
export function packUnder(objects) { for (const o of objects) o.traverse((m) => { if (m.isMesh) packGeometry(m.geometry); }); }
// a mesh's normals or colours as plain numbers, three a corner, packed or not (for whatever merges geometries: the shared
// ones are packed by the time a second world is built)
export function plain3(a) { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = a.getComponent(i, k); return o; }
