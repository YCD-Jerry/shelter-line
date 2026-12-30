// Lighter twins. The head of a flower is a few hundred triangles, a bush in bloom some thousands; ninety metres off the one
// is six dots high and the other sixty, and nothing of all that can be seen. So a shape that is drawn often gets twins once
// the level stands: the same shape, with everything smaller than so many centimetres drawn together. Which one is drawn
// is a matter of dots, not of metres: a twin is taken from where what it leaves out is smaller than one dot (batch.js and
// cull.js ask level() for every thing in every picture). A phone, whose dots are half as large to the eye, goes over nearer.
// The makers need not know. How a twin is made (twinmath.js):
//  - large triangles first. Each corner falls into a cell of a grid; the first corner in a cell is where the cell's corner
//    stays, so walls and edges keep their place and small things go to them. A triangle with two corners in one cell is gone;
//  - what is thinner than a cell (a blade of grass, a stem, a twig, a petal) would vanish that way. Such a piece is drawn as
//    a plain ribbon along its own length instead, as broad as before; a crumb becomes a crumb of eight corners. Of many
//    blades much thinner than a cell one in two or four is drawn, and broader. No piece may lose more than a quarter of its
//    faces: rather it stays as it is;
//  - a crown of leaves (plants.js) keeps its heaps, drawn together, and one flower or sprig in two, four or eight, larger.
// A twin that does not save much is not kept. userData.whole = true on a thing: it is always drawn in full.
// A shape may bring its own, lighter and lighter: geometry.userData.twins = [{ g, e: metres of what it leaves out }, ...].
// To see the level without twins: window.__twinsOff = true.
import * as THREE from 'three';
import { LOOKCFG } from './look.js';
import { family } from './twinmath.js';
import { beside, settled, dismiss } from './beside.js';

const FAMILY = new WeakMap(), NONE = [];
const LINES = 1440, HAND = 1000;                      // the picture is taken to be so many dots high (at least), on a computer and in the hand
const LEAST = 60, MUCH = 5000;          // triangles a shape has; of all its places together

// the twins of a shape, lighter and lighter: [{ g, e: metres of what it leaves out, tri }]
export const twins = (g) => FAMILY.get(g) || NONE;
// how many dots a metre is, one metre off
export const dots = (cam, lines = 0) => (LOOKCFG.phone || LOOKCFG.low ? HAND : Math.max(LINES, lines)) / 2 * cam.projectionMatrix.elements[5];
// which twin (0: the shape itself) is right at d metres, for a thing drawn k times its size. was: the one drawn now; it goes back a little later than it came, so nothing flickers at the border
export function level(L, d, k, dot, was = 0) { if (window.__twinsOff) return 0; let i = 0; while (i < L.length && L[i].e * k * dot * (i < was ? 0.94 : 1) < d) i++; return i; }

// ---------------------------------------------------------------- they are made beside the page (beside.js)
const data = (a) => a.isInterleavedBufferAttribute ? a.data : a, wide = (a) => a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, own = (a) => Object.keys(a).filter(k => k !== 'position' && !a[k].isInstancedBufferAttribute);
// a shape as bare numbers (twinmath.js), and a twin's bare numbers as a shape
const bare = (g) => { const a = g.attributes, at = {}; for (const k of own(a)) at[k] = { A: data(a[k]).array, s: wide(a[k]), o: a[k].offset || 0, size: a[k].itemSize, whole: a[k].normalized }; return { P: a.position.array, n: a.position.count, I: g.index ? g.index.array : null, R: g.boundingSphere.radius, crown: g.userData.crown ? { ...g.userData.crown } : null, at }; };
function shape(g, t) {
  const h = new THREE.BufferGeometry(); h.name = g.name; h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox;
  for (const k in g.attributes) { if (k === 'position') { h.setAttribute(k, new THREE.BufferAttribute(t.P, 3)); continue; } const a = g.attributes[k], B = t.at[k]; if (!B) continue;
    if (a.isInterleavedBufferAttribute) { const N = new THREE.InterleavedBuffer(B, a.data.stride); if (a.data.isFloat16BufferAttribute) N.isFloat16BufferAttribute = true; h.setAttribute(k, new THREE.InterleavedBufferAttribute(N, a.itemSize, a.offset, a.normalized)); } else h.setAttribute(k, new THREE.BufferAttribute(B, a.itemSize, a.normalized)); }
  h.setIndex(new THREE.BufferAttribute(t.I, 1)); return h;
}
// a list that lies in a larger one would take all of that along
const alone = (A) => A && A.byteLength < A.buffer.byteLength ? A.slice() : A, light = ({ P, I, at, ...g }) => { const own = {}; for (const n in at) own[n] = { ...at[n], A: alone(at[n].A) }; return { ...g, P: alone(P), I: alone(I), at: own }; };

const alike = (g, h) => { const a = g.attributes, b = h.attributes, K = Object.keys(a); return g.index === h.index && K.length === Object.keys(b).length && K.every(k => a[k] === b[k]); };
// The twins of everything under root that is drawn often enough:
//   const T = new Twins(root)      before the shapes are made lighter (pack.js): how often is each drawn?
//   T.of(g, h)                     shape g has become h: its twins may be made
//   await T.end(walk)              all are there
export class Twins {
  // much: only what comes to more triangles than that gets twins (the song's very beginning, which has to stand at once: main.js)
  constructor(root, much = MUCH) {
    this.much = much; this.t0 = performance.now(); this.kept = new Map(); this.jobs = 0; this.made = 0; const use = this.use = new Map();
    root.traverse(o => { const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || !g || !g.attributes.position || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length || Array.isArray(o.material) || !o.material.isMeshStandardMaterial && !o.material.isMeshBasicMaterial) return; if (g.attributes.position.isInterleavedBufferAttribute || !(g.attributes.position.array instanceof Float32Array)) return; if (o.material.transparent || o.material.alphaTest > 0 && !g.userData.crown || o.userData.whole || !o.onBeforeRender.crown && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
      const T = (g.index ? g.index.count : g.attributes.position.count) / 3; if (T < LEAST || g.drawRange.count !== Infinity) return; let u = use.get(g); if (!u) use.set(g, u = { T, n: 0 }); u.n += o.isInstancedMesh ? o.instanceMatrix.count : 1; });
  }
  of(was, g) {
    const u = this.use.get(was); if (!u) return; this.use.delete(was); if (g.userData.twins) FAMILY.set(g, g.userData.twins); if (u.n * u.T < this.much || FAMILY.has(g)) return; if (g.boundingSphere === null) g.computeBoundingSphere(); if (!(g.boundingSphere.radius < (u.n < 4 ? 15 : 40))) return;
    const P = g.attributes.position, L = this.kept.get(P) || [], like = g.userData.crown ? null : L.find(q => alike(q.g, g)); if (like) { like.too.push(g); return; }      // (the same numbers as another shape's, pack.js: the same twins)
    const me = { g, too: [] }; if (!g.userData.crown) this.kept.set(P, [...L, me]);
    const b = bare(g); this.jobs++; beside('twins', () => ({ data: light(b) }), () => family(b)).then(F => { if (!F.length) return; const fam = F.map(t => ({ g: shape(g, t), e: t.e, tri: t.tri })); this.made += fam.length; for (const h of [g, ...me.too]) FAMILY.set(h, fam); });
  }
  async end(walk) { const n = await settled(walk); await 0; if (window.__twinLog) console.log(`twins: ${this.made} of ${this.jobs} shapes; ${n.done} jobs beside the page, ${n.here} in it, after ${Math.round(performance.now() - this.t0)} ms`); dismiss(); }
}
