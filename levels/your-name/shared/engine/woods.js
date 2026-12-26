// A wood of forty thousand trees (places/grove.js) is laid out in four hundred tiles, and a chapter has ten such woods, for the
// hills round the lake stand in every place anew. Each tile was a thing of its own in the scene: four thousand of them were walked
// over in every picture, and those in view, up to a hundred and eighty, were as many calls to the card. Here, once the level
// stands, the tiles go. All trees of all woods lie in one picture that is read as a list, those that stand in several woods once
// (tT: eight numbers each, two dots of the picture). What a camera sees of a wood is only a list of numbers in it (aI), tile
// after tile, near before far, and is drawn by one call; a wood goes in three parts by distance (BANDS), or its far trees would be
// painted before the houses that hide them.
// The scenes need not know: a tile that is hidden or taken out while the level is built, or hidden as it runs, stays away; how many
// of a far tile's trees are drawn is as in grove.js. A wood whose tiles have been moved or turned one by one is left as it is.
// To check it: ?tiles in the address keeps the tiles; the picture must be the same.
import * as THREE from 'three';

const ROW = 1024, BANDS = [90, 260, Infinity], HIDDEN = 0, SHOWN = 1, F = new THREE.Frustum(), M = new THREE.Matrix4(), INV = new THREE.Matrix4(), E = new THREE.Vector3(), C = new THREE.Vector3(), SET = [], POOL = new Map(), COUNT = {};
const still = (o) => o.matrixAutoUpdate && o.position.lengthSq() === 0 && o.scale.x === 1 && o.scale.y === 1 && o.scale.z === 1 && Math.abs(o.quaternion.w) === 1;

export function* joinWoods(scene, root) {
  const by = new Map(), not = new Set(); let all = 0;
  root.traverse(o => { const t = o.isMesh && o.geometry.userData.tile; if (!t) return; if (!still(o) || o.children.length || o.renderOrder !== 0) not.add(o.material); let L = by.get(o.parent); if (!L) by.set(o.parent, L = new Map()); let T = L.get(o.material); if (!T) L.set(o.material, T = []); T.push(o); all += o.geometry.attributes.aK.count; });
  if (!all) return; let size = 1; while (size < all * 1.6) size *= 2; const table = new Int32Array(size).fill(-1), R = new Uint32Array(all * 8), row = new Uint32Array(8); let n = 0, work = 0, top = 0;
  for (const [parent, L] of by) for (const [m, T] of L) { if (not.has(m)) continue; const tiles = [], box = new THREE.Box3(); let trees = 0;
    for (const o of T) { const g = o.geometry, { aP, aK, aG, aC } = g.attributes, c = aK.count, ids = new Uint32Array(c), P = new Uint32Array(aP.array.buffer, aP.array.byteOffset, c * 3), W = (a) => new Uint32Array(a.array.buffer, a.array.byteOffset, c), K = W(aK), G = W(aG), Q = W(aC);
      for (let i = 0; i < c; i++) { row[0] = P[i * 3]; row[1] = P[i * 3 + 1]; row[2] = P[i * 3 + 2]; row[3] = K[i]; row[4] = G[i]; row[5] = Q[i]; let h = 2166136261; for (let k = 0; k < 6; k++) { h = Math.imul(h ^ row[k], 16777619); h ^= h >>> 15; } h = (h ^ h >>> 13) & size - 1; let j;
        while ((j = table[h]) >= 0) { let k = 0; while (k < 6 && R[j * 8 + k] === row[k]) k++; if (k === 6) break; h = h + 1 & size - 1; } if (j < 0) { table[h] = j = n++; R.set(row, j * 8); } ids[i] = j; }
      const s = g.boundingSphere; box.union(g.boundingBox); tiles.push({ o, ids, x: s.center.x, y: s.center.y, z: s.center.z, r: s.radius, thin: g.userData.tile.thin, far: 0, n: 0 }); trees += c; g.dispose(); o.removeFromParent(); if ((work += c) > 3e4) { work = 0; yield; } }
    const ball = box.getBoundingSphere(new THREE.Sphere()), name = T[0].name, wood = { parent, m, ball, parts: BANDS.map((b, k) => { const o = new THREE.Mesh(blank(T[0].geometry, ball), m); o.name = name; o.castShadow = o.receiveShadow = false; o.userData.near = k ? BANDS[k - 1] : 0; parent.add(o); return o; }), tiles, seen: [] };
    SET.push(wood); top = Math.max(top, trees * Math.max(...tiles.map(t => t.thin))); m.defines = { ...m.defines, LISTED: '' }; m.needsUpdate = true; }
  const high = Math.max(1, Math.ceil(n / ROW)), D = new Uint32Array(ROW * 2 * high * 4); D.set(R.subarray(0, n * 8)); const t = new THREE.DataTexture(D, ROW * 2, high, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.name = 'all trees';
  for (const w of SET) w.m.uniforms.tT = { value: t }; COUNT.trees = n; COUNT.most = Math.ceil(top);
  // (before every picture that is drawn of this scene, the mirror's too: three.js asks here before it looks through the scene, and sends what has changed)
  scene.onBeforeRender = (r, s, cam) => { for (let i = 0; i < SET.length; i++) fill(SET[i], cam, root); }; scene.onAfterRender = () => { for (const w of SET) for (const o of w.parts) { o.geometry = o.userData.blank; o.layers.mask = SHOWN; } for (const L of POOL.values()) L.busy = 0; };
}
// a stand-in with one tree, for what only wants to know what kind of thing this is (warm.js, stream.js)
function shape(g, n, usage) { const h = new THREE.InstancedBufferGeometry(); h.index = g.index; h.setAttribute('position', g.attributes.position); const a = new THREE.InstancedBufferAttribute(new Uint32Array(n), 1); a.setUsage(usage); h.setAttribute('aI', a); h.instanceCount = 1; return h; }
function blank(g, ball) { const h = shape(g, 1, THREE.StaticDrawUsage); h.boundingSphere = ball; return h; }
// a list for this camera that no other wood uses in this picture: hardly ever more than two woods are in view at once
function list(cam, k, g) { const key = (cam.userData.thin === undefined ? 0 : 4) + k; let L = POOL.get(key); if (!L) POOL.set(key, L = { busy: 0, free: [] }); if (L.busy === L.free.length) { const h = shape(g, COUNT.most, THREE.DynamicDrawUsage); h.userData.runs = []; L.free.push(h); } return L.free[L.busy++]; }
const nearer = (a, b) => a.far - b.far, beyond = (p, x, y, z, r) => p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r;
function fill(w, cam, root) {
  const P = w.parts; for (const o of P) { o.userData.blank ||= o.geometry; } if (cam.layers.mask !== SHOWN) return;      // (warm.js draws its samples on a layer of its own)
  for (let q = w.parent; ; q = q.parent) { if (!q || q === root || !q.visible) return; if (root.children.includes(q)) break; }      // (a mirror lays what it shows straight into the root's list, from however deep down it comes)
  const A = P[0].matrixWorld, k = A.getMaxScaleOnAxis(), S = w.seen; S.length = 0; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(A), cam.coordinateSystem); E.copy(cam.position).applyMatrix4(INV.copy(A).invert()); const planes = F.planes, cut = w.m.clippingPlanes, thin = cam.userData.thin ?? 1;
  for (const t of w.tiles) { if (!t.o.visible) continue; let out = false; for (let i = 0; i < 6 && !out; i++) out = beyond(planes[i], t.x, t.y, t.z, t.r); if (out) continue;
    if (cut && cut.length) { C.set(t.x, t.y, t.z).applyMatrix4(A); for (let i = 0; i < cut.length && !out; i++) out = beyond(cut[i], C.x, C.y, C.z, t.r * k); if (out) continue; }
    const d = Math.sqrt((t.x - E.x) ** 2 + (t.y - E.y) ** 2 + (t.z - E.z) ** 2) * k, f = Math.min(1, Math.max(0, (d - 260) / 360)); t.far = d - t.r * k; t.n = Math.ceil(t.ids.length * t.thin * thin * (1 - 0.5 * f * f * (3 - 2 * f))); S.push(t); }
  S.sort(nearer); let i = 0;
  for (let b = 0; b < P.length; b++) {
    const o = P[b], from = i; while (i < S.length && S[i].far < BANDS[b]) i++; if (i === from) { o.layers.mask = HIDDEN; continue; }
    // from the first tile on that is another one than last time, or another number of trees, the list is written again
    const g = o.geometry = list(cam, b, o.userData.blank), a = g.attributes.aI, L = a.array, R = g.userData.runs; g.boundingSphere = w.ball; let n = 0, j = 0, s = from; while (s < i && R[j] === S[s].ids && R[j + 1] === S[s].n) { n += S[s].n; j += 2; s++; }
    const at = n; for (; s < i; s++, j += 2) { const t = S[s]; L.set(t.n === t.ids.length ? t.ids : t.ids.subarray(0, t.n), n); n += t.n; R[j] = t.ids; R[j + 1] = t.n; } R.length = j; if (n > at) { a.clearUpdateRanges(); a.addUpdateRange(at, n - at); a.needsUpdate = true; } g.instanceCount = n;
  }
}
