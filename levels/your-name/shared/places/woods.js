// Woods for the hills, painted: each tree is one picture that turns to face us, two triangles, so that a hillside can be
// closed with them by the thousand. For whatever stands more than about forty metres away; nearer, use a real one.
// The picture holds only the tree's own colours and its hollows. Sun, shade and air come from the light, by a normal that
// is made up as if the crown were round.
import * as THREE from 'three';
import { mesh, once, canvasTex } from 'models/core.js';
import { rng, TAU } from './land.js';

const G = ['#1d3a26', '#28502c', '#386a34', '#4e8440', '#6b9f4c', '#8cba5c'], F = ['#142e28', '#1d4032', '#2a553c', '#386a46', '#4b8052', '#659660'];
// a clump of leaves: dabs, dark ones first and low, light ones last and high
function clump(c, r, x, y, R, pal, flat = 0.8) { const n = Math.round(26 + R * 2.6); for (let i = 0; i < n; i++) { const t = i / n, a = r() * TAU, d = Math.sqrt(r()) * R * (1 - 0.35 * t), px = x + Math.cos(a) * d - R * 0.12 * t, py = y + Math.sin(a) * d * flat - R * 0.34 * t, k = Math.min(pal.length - 1, Math.floor(t * pal.length * 0.9 + (r() - 0.5) * 1.6)); c.fillStyle = pal[Math.max(0, k)]; c.beginPath(); c.ellipse(px, py, 2.0 + r() * 3.4, 1.4 + r() * 2.0, r() * 3.14, 0, TAU); c.fill(); } }
const RED = ['#4a1f1c', '#7a2a1e', '#a83c22', '#cf5a28', '#e58a34', '#f2b84c'], GOLD = ['#4a3418', '#7a5520', '#a87826', '#cf9c30', '#e6bc44', '#f4d868'];
const broad = (seed, G0 = G) => canvasTex(256, 256, (c) => { const r = rng(seed * 131); c.strokeStyle = '#4a3a30'; c.lineCap = 'round'; const top = 60 + r() * 14, wide = 82 + r() * 26; c.lineWidth = 11; c.beginPath(); c.moveTo(128, 256); c.quadraticCurveTo(124, 206, 130, 150); c.stroke(); for (const s of [-1, 1]) { c.lineWidth = 6; c.beginPath(); c.moveTo(128, 205); c.quadraticCurveTo(128 + s * 24, 180, 128 + s * 48, 140); c.stroke(); }
  const L = []; for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = 128 + Math.cos(a) * d * wide, y = 122 + Math.sin(a) * d * (122 - top) * (Math.sin(a) > 0 ? 0.95 : 1); L.push([x, y, 15 + 15 * (1 - d) + r() * 9]); } L.sort((p, q) => q[1] - p[1]); const back = L.slice(0, 16), front = L.slice(8); for (const [x, y, R] of back) clump(c, r, x, y + 4, R, G0.slice(0, 3)); for (const [x, y, R] of front.sort((p, q) => p[1] - q[1] + (r() - 0.5) * 30)) clump(c, r, x, y, R, G0.slice(1)); });
// the straight dark cedars that people plant
const cedar = (seed) => canvasTex(128, 256, (c) => { const r = rng(seed * 57); c.fillStyle = '#43342b'; c.fillRect(60, 200, 8, 56); const L = []; for (let i = 0; i < 40; i++) { const t = Math.pow(r(), 0.8), w = 8 + 40 * Math.sin(Math.min(1, t * 1.25 + 0.05) * 1.75) * (0.75 + 0.35 * r()); L.push([64 + (r() - 0.5) * 2 * w * 0.8, 14 + t * 204, 8 + t * 11 + r() * 4]); } L.sort((p, q) => q[1] - p[1]); clump(c, r, 64, 120, 26, F.slice(0, 2), 3.2); for (const [x, y, R] of L) clump(c, r, x, y, R, F.slice(y > 170 ? 0 : 1), 0.9); c.fillStyle = F[3]; c.beginPath(); c.moveTo(64, 0); c.lineTo(57, 26); c.lineTo(71, 26); c.fill(); });
const VERT = { n: `vec3 objectNormal = vec3(0.0, 1.0, 0.0);
    #ifdef USE_INSTANCING
      mat3 tIm = mat3(instanceMatrix); vec3 tR = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), tC = normalize(cross(tR, vec3(0.0, 1.0, 0.0)) + vec3(0.0, 0.25, 0.0)); objectNormal = normalize(transpose(tIm) * normalize(tR * (uv.x - 0.5) * 2.2 + vec3(0.0, 1.0, 0.0) * (uv.y - 0.32) * 1.7 + tC * 0.42));
    #endif`, p: `vec3 transformed = position;
    #ifdef USE_INSTANCING
      transformed = transpose(tIm) * (tR * position.x + vec3(0.0, position.y, 0.0)) / dot(tIm[0], tIm[0]) * length(tIm[0]);
    #endif` };
// kind 'broad', 'cedar' or 'maple' (autumn: odd seeds red, even ones yellow); height in metres. Give it to W.many
export function paintedTree(kind = 'broad', seed = 1, height = 9) {
  const key = `painted ${kind}${seed}`, m = once(key, () => { const t = kind === 'cedar' ? cedar(seed) : kind === 'maple' ? broad(seed, seed % 2 ? RED : GOLD) : broad(seed); t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.36, roughness: 1, side: THREE.DoubleSide }); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', VERT.n).replace('#include <begin_vertex>', VERT.p); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\n vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; m.customProgramCacheKey = () => 'painted tree'; return m; });
  const w = kind === 'cedar' ? height * 0.5 : height, o = mesh(new THREE.PlaneGeometry(w, height).translate(0, height / 2, 0), m, 0, 0, 0, false), g = new THREE.Group(); o.geometry.computeBoundingSphere(); g.add(o); g.name = 'far wood'; return g;
}
