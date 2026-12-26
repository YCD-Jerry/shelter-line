// The path along the crater's edge (rim.js), the same one at every hour: song 2 comes by at noon, song 3 in the minute after the light went. Three things
// lie beside each other, as on every road that one finds with one's feet: in the middle one row of old pale flagstones, corner for corner under the
// line; round them a band trodden dark; then the short grass of a high ridge in autumn, all of it pressed one way by the wind. At dusk the stones are
// still wet from the clouds that climb over the ridge, a thread of the sky's last cold light lies along their edge, and the grass is wine and rust;
// at noon the stones are dry and the grass is gold.
//
//   const { heath, lay, grown, surge } = crest('noon')      or 'dusk'
//   const R = yield* rim(W, b0, b1, { heath, lay, autumn: true, ... });
//   yield* grown(W, b0, b1, R, { cairns: [[beat, side, k]], rocks: [[beat, side, turned, seed, { long, high, deep }]] })
//                                   the grass, the cairns, the rocks that frost has split      side: -1 left, 1 right      k: how large
//   surge(W, R, { rise: [a, b], brim: [c, d], round, along, heads, under })
//                                   the sea of cloud rises: between beats c and d it brims over the far edge of the bowl and runs down inside, and from a to b it climbs
//                                   our own slope. For another length of way than song 3's: along: half of it, metres; round: how much further round the ring the far edge begins; heads: [how many heave
//                                   up behind that edge, how large, up to, how many metres on the first]; under: over the first so many metres what pours in does not show before the very edge;
//                                   scraps: over how much of our own slope (0..1, from where we begin) small scraps climb: one alone on a bare slope looks like a ball of smoke
import * as THREE from 'three';
import { mesh, once, rng, smooth, clamp, lerp } from 'models/core.js';
import { P, HOPS, MPB, START, posAt, paced } from 'engine/path.js';
import { CHART } from 'engine/chart.js';
import { sections, toXZ } from 'engine/road.js';
import { groundMat } from 'engine/ground.js';
import { pour, puffs } from 'engine/cloudsea.js';
import { SKY } from 'engine/skies.js';
import { LOOKCFG } from 'engine/look.js';
import { grass, wave, TAU } from 'places/land.js';
import { slab } from 'places/rim.js';
import { planesGeo, crackGeo, rockFinish } from 'models/rocks.js';

// ---------------------------------------------------------------- what grows there
// (heath: its deepest colour, the usual one, straw, what green is left; band, flags: the trodden earth, the stones; wet: how much of the sky they show; cold: the thread of light along
// their edge; tuft: how much of the green in the grass's own picture stays, how bright it stands, the colour of its plumes, how far one tuft's colour may be from the next; rock, cairn: the stones that stand beside it)
const HOURS = {
  dusk: { heath: [0x7a3038, 0xa2562c, 0xc79c58, 0x6a5c36], band: 0x5a4a4b, flags: 0xdcd6cc, wet: 1, cold: 0.5, tuft: [0.84, 1.12, [1, 0.78, 0.56], 1], rock: 0xa2949a, cairn: [0xb6a8a8, 0x9d9194, 0xc4b5ab] },
  noon: { heath: [0xb07c3c, 0xcda052, 0xe6d090, 0x98944c], band: 0x6e5a48, flags: 0xe4ddd0, wet: 0.22, cold: 0, tuft: [0.96, 1.0, [1, 0.95, 0.84], 0.30], rock: 0xcdbca4, cairn: [0xd6c4aa, 0xbfae98, 0xe2d2b8] },
};
const heathOf = (cols) => { const [DEEP, USUAL, STRAW, GREEN] = cols.map(c => new THREE.Color(c)); return (x, z, c) => { const a = wave(x, z, 0.16, 5), b = wave(x, z, 0.055, 11), g = wave(x, z, 0.41, 2); return c.copy(DEEP).lerp(USUAL, smooth(a * 2.2 - 0.6)).lerp(STRAW, 0.75 * smooth((b - 0.55) * 4)).lerp(GREEN, 0.4 * smooth((0.40 - b) * 5)).multiplyScalar(0.80 + 0.40 * g); }; };

// ---------------------------------------------------------------- the path
const HALF = 0.98, SKIRT = 0.42, OUT = 1.3, BACK = 24, head = { value: -1e9 };
const TOOLS = `vec3 crE = vec3(0.0); uniform float wHead, uCold, uWet; uniform vec3 crMid, crHor, crZen;
  float crMin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
  // what a wet stone shows of the sky: over it the blue, far along the way the light that is left on the horizon
  vec3 crWet(vec2 slope, float k) { vec3 v = normalize(vGp - cameraPosition), r = reflect(v, normalize(vec3(-slope.x, 1.0, -slope.y))); float up = abs(r.y), f = pow(1.0 - clamp(-v.y, 0.0, 1.0), 3.0); return mix(mix(crHor, crMid, smoothstep(0.03, 0.34, up)), crZen, smoothstep(0.3, 0.9, up)) * (0.05 + 0.95 * f) * k * uWet; }`;
// The stones. vLeg: metres along this leg of the way, metres across it, how long it is, 1 where it runs along x; vLid: which leg.
// A leg ends in a mitre at both ends, where a + d is 0 and where it is l: there the stones of two legs meet; the outer corner of the bend is worn round
const STONES = `{ float a = vLeg.x, d = vLeg.y, l = vLeg.z, id0 = floor(vLid.x + 0.5), n = max(1.0, floor(l / 1.42 + 0.5)), L = l / n, k = clamp(floor(a / L), 0.0, n - 1.0); vec2 al = vLeg.w > 0.5 ? vec2(1.0, 0.0) : vec2(0.0, 1.0), ac = al.yx;
  #define CR_AT(k) ((k) < 0.5 ? -d : (k) > n - 0.5 ? l - d : ((k) + 0.36 * (gH(vec2((k), id0 * 3.7 + 1.0)) - 0.5)) * L + ((gH(vec2((k), id0 * 5.1 + 2.0)) - 0.5) * 0.24 - ((k) < 1.5 || (k) > n - 1.5 ? 0.42 : 0.0)) * d)
  if (a < CR_AT(k) && k > 0.5) k -= 1.0; else if (a > CR_AT(k + 1.0) && k < n - 1.5) k += 1.0; float id = gH(vec2(k + 11.0, id0 * 2.3 + 5.0)), i2 = gH(vec2(k + 3.0, id0 * 7.9 + 8.0)), wob = 0.07 * (gN(p * 2.4) - 0.5) + 0.03 * (gN(p * 9.0) - 0.5);
  float q0 = (a - CR_AT(k)) * (k < 0.5 ? 0.7071 : 1.0), q1 = (CR_AT(k + 1.0) - a) * (k > n - 1.5 ? 0.7071 : 1.0), s1 = d + ${HALF} * (0.94 + 0.10 * id), s2 = ${HALF} * (0.94 + 0.10 * i2) - d, left = smoothstep(-0.25, 0.25, vLeg.w > 0.5 ? -d : d), rim_ = crMin(min(s1, s2), min(a, l - a) + 0.97 * ${HALF}, 0.62) + wob;
  float cut = ${HALF} * (i2 - 0.5) * 0.8; if (id > 0.52 && L > 1.0) { if (d < cut) { s2 = cut - d; id = fract(id * 7.3); } else { s1 = d - cut; id = fract(id * 3.1 + 0.4); } }
  float m = crMin(crMin(s1, s2, 0.30), crMin(q0, q1, 0.30), 0.34) + wob * 0.8 - 0.035; m = min(m, rim_); float px = max(length(fwidth(p)), 0.004), far = smoothstep(0.03, 0.12, px), all = smoothstep(-px, px, rim_), on = mix(smoothstep(-px, px, m), 1.0, far * 0.85) * all;
  // each one of its own grey, paler where feet have worn it; spots of lichen
  float g1 = gN(p * 1.3), g2 = gN(p * 8.0); vec3 st = c * mix(vec3(0.84, 0.86, 0.92), vec3(1.10, 1.06, 1.0), id) * (0.86 + 0.16 * g1 + 0.10 * g2 * fine) * (0.90 + 0.13 * smoothstep(0.0, 0.5, m)); st = mix(st, st * vec3(0.80, 0.86, 0.66), 0.7 * smoothstep(0.66, 0.74, gN(p * 2.9 + 31.0) * 0.7 + g2 * 0.3) * fine);
  // the edges are rounded off
  float e = 1.0 - smoothstep(0.0, 0.13, m); vec2 o = s1 < s2 && s1 < min(q0, q1) ? -ac : s2 < min(q0, q1) ? ac : q0 < q1 ? -al : al; bump -= o * 0.62 * e * fine * on; bump += (vec2(gN(p * 3.1), gN(p * 3.1 + 17.0)) - 0.5) * 0.20 * fine;
  // wet: a sheen that thins out in patches; and along the outer edge the last cold light
  float wet = 0.35 + 0.65 * smoothstep(0.36, 0.62, gN(p * 0.55 + 7.0) * 0.7 + g1 * 0.3), line_ = (1.0 - smoothstep(0.03, 0.085 + px, rim_)) * smoothstep(-px, px, rim_) * left * mix(1.0, 0.45, smoothstep(0.02, 0.09, px));
  crE = crWet(bump, 0.55 * wet) * on + vec3(0.36, 0.62, 1.0) * uCold * line_; float to = (vGp.x + vGp.z - wHead) / ${MPB.toFixed(3)}; st *= 1.0 + 0.16 * smoothstep(-0.1, 0.5, to) * (1.0 - smoothstep(2.5, 6.0, to));
  float sh = 0.62 * exp(-max(-rim_, 0.0) / 0.14) * (1.0 - smoothstep(0.26, 0.38, -rim_)); on = max(on, line_); diffuseColor.a = on + (1.0 - on) * max(sh, 0.8 * all); c = st * on / max(diffuseColor.a, 0.001); diffuseColor.a *= vLid.y; crE *= vLid.y; rough = mix(0.9, 0.55, wet); }`;
// the band: earth trodden hard, small stones in it that lie closer together toward the flags; e: metres to its edge, which the grass eats into, and over which single blades lie (the strands are
// those of the grass itself: rim.js, rHeath)
const TRODDEN = `{ float e = vBand.z - 0.95 * (0.62 * gN(p * 0.8) + 0.38 * gN(p * 3.3)); if (abs(e) < 0.6) { vec2 wp = p + 1.3 * vec2(gN(p * 0.21), gN(p * 0.21 + 23.0)), wq = vec2(dot(wp, vec2(-0.23, 0.97)), dot(wp, vec2(0.97, 0.23))); e -= (0.75 * (gN(wq * vec2(0.9, 8.5)) - 0.5) + 0.55 * (gN(wq * vec2(2.3, 21.0)) - 0.5)) * (0.25 + 0.75 * fine); }
  float g1 = gN(p * 0.9 + 3.0), g2 = gN(p * 5.0), g3 = gN(p * 17.0); c *= 0.74 + 0.34 * g1 + 0.16 * g2 + 0.12 * (g3 - 0.5) * fine; rough = 0.92;
  { vec2 g = p * 1.55 + 0.35 * vec2(gN(p * 1.3 + 2.0), gN(p * 1.3 + 19.0)), i = floor(g), f = g - i; float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0), dir = vec2(0.0); for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) { vec2 k = vec2(float(a), float(b)), o = k + 0.18 + 0.64 * vec2(gH(i + k + 3.0), gH(i + k + 11.0)) - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; id = i + k; dir = o; } else if (d < d2) d2 = d; }
    float gap_ = sqrt(d2) - sqrt(d1), q = gH(id + 51.0), has = step(q, 0.30 + 0.45 * smoothstep(0.40, 0.66, gN(p * 0.33 + 60.0))), on = has * smoothstep(0.10, 0.16, gap_) * fine; vec3 st = c * mix(vec3(1.02, 1.0, 1.06), vec3(1.42, 1.36, 1.34), gH(id + 71.0)) * (0.88 + 0.24 * g2);
    c = mix(c * (1.0 - 0.34 * has * fine * (1.0 - smoothstep(0.0, 0.16, gap_))), st, on); bump += dir * 0.34 * on * smoothstep(0.22, 0.12, gap_); bump += (vec2(g2, gN(p * 5.0 + 23.0)) - 0.5) * 0.35 * fine * (1.0 - on); }
  crE = crWet(bump, 0.16 * smoothstep(0.52, 0.70, g1)); diffuseColor.a = smoothstep(0.0, 0.16, e - 1.6 * (1.0 - vBand.w)); crE *= vBand.w; }`;
const pathMat = (paint, K, colour, name, attr, lift, own) => { const m = groundMat(paint, { colour, name, uniforms: { wHead: head, crMid: SKY.mid, crHor: SKY.hor, crZen: SKY.zen, uCold: { value: K.cold }, uWet: { value: K.wet } }, tools: `varying ${attr[0]} ${attr[1]}; ${own ? 'varying vec2 vLid;' : ''} ` + TOOLS }), was = m.onBeforeCompile; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -lift;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = `attribute ${attr[0]} a${attr[1]}; varying ${attr[0]} ${attr[1]}; ${own ? 'attribute vec2 aLid; varying vec2 vLid;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n ${attr[1]} = a${attr[1]}; ${own ? 'vLid = aLid;' : ''}`); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += crE;'); }; return m; };
const flat = (pos, at, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); for (const [n, a, k] of at) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(ix); return g; };

function ledge(W, b0, b1, K) {
  const B0 = Math.max(START, b0), put = (g, m, y, name, order) => { const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; o.renderOrder = order; W.add(o, 0, 0, { y }); return o; }; if (!W.wayHead2) { W.wayHead2 = true; W.each((b, dt, t, h) => { head.value = h.x + h.z; }); }
  // (before the song begins the path comes out of the grass: nobody has walked further back for years)
  const first = b0 <= START; { const S = sections(first ? START - BACK / MPB : b0, b1), pos = [], at = [], ix = [], n = 7; S.forEach(({ u, lo, hi }, k) => { const c = (lo + hi) / 2, a = lo - OUT, z = hi + OUT; for (const v of [a, a + 0.9, lo, c, hi, z - 0.9, z]) { const [x, y] = toXZ(u, v); pos.push(x, 0, y); at.push(u + 500, v + 500, Math.min(v - a, z - v), first ? smooth((k * 0.5 - 1) / 7) : 1); } if (k) for (let i = 0; i < n - 1; i++) { const q = (k - 1) * n + i, r = q + n; ix.push(q, q + 1, r, r, q + 1, r + 1); } });
    put(flat(pos, [['avBand', at, 4]], ix), once('crest band' + K.band, () => pathMat(TRODDEN, K, K.band, 'crest band', ['vec4', 'vBand'], 2)), 0.014, 'the way road', 1); }
  // (the edges of a leg are the route itself moved by (G, -G) and by (-G, G): so the row never folds over itself, however close the corners are)
  const cut = [B0, ...P.map(q => q.beat).filter(b => b > B0 && b < b1), ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > B0 && b < b1), b1].sort((a, b) => a - b), pos = [], leg = [], lid = [], ix = [], G = HALF + SKIRT; let no = 0;
  const lay = (x, z, A, l, from = 1) => { const k = pos.length / 3; for (const s of [0, l]) for (const e of [-1, 1]) { pos.push(x + (A ? s : 0) - e * G, 0, z + (A ? 0 : s) + e * G); leg.push(s + (A ? -1 : 1) * e * G, (A ? 1 : -1) * e * G, l, A ? 1 : 0); lid.push(no, s ? 1 : from); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); no++; };
  { const p = posAt(B0 + 1e-3); if (first) { const A = p.dir === 'A', h = BACK / 2; for (const [o, from] of [[BACK, 0], [h, 1]]) lay(p.x - (A ? o : 0), p.z - (A ? 0 : o), A, h, from); } }
  for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], b = cut[i], m = (a + b) / 2; if (b - a < 1e-6 || HOPS.some(h => m > h.a && m < h.b)) continue; const p = posAt(a), l = (paced(b) - paced(a)) * MPB; if (l > 1e-6) lay(p.x, p.z, posAt(m).dir === 'A', l); }
  put(flat(pos, [['avLeg', leg, 4], ['aLid', lid, 2]], ix), once('crest flags' + K.flags, () => pathMat(STONES, K, K.flags, 'crest flags', ['vec4', 'vLeg'], 4, true)), 0.026, 'the way', 2);
}

// ---------------------------------------------------------------- what stands beside it
// A boulder that lay there whole once: water went into it, froze, and opened it a little more every winter. The one half has sunk away from the other; the faces of
// the crack are flat and paler, and at the foot lies what broke off
const STONE = (color, size) => once(['crest stone', color, size].join(), () => rockFinish(new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.95 }), { dust: 0x8d8a6c, dustK: 0.45, crack: 0x2e2630, size, bump: 1.0, low: 1.7, joints: 0.45 }));
function frost(seed, colour, { long = 5.6, high = 2.5, deep = 4.0, open = 0.07 } = {}) {
  const g = new THREE.Group(), r = rng(seed * 53 + 7), pl = [[0, -1, 0, 0.5]], add = (a, up, q) => { const l = Math.hypot(1, up); pl.push([Math.cos(a) / l, up / l, Math.sin(a) / l, q]); };
  for (let i = 0; i < 3; i++) add(i * 2.1 + r(), 5 + 3 * r(), 0.62 + 0.05 * r()); for (let i = 0; i < 6; i++) add((i + 0.8 * r()) / 6 * TAU, 0.85 + 0.9 * r(), 0.76 + 0.09 * r()); for (let i = 0; i < 9; i++) add((i + 0.8 * r()) / 9 * TAU, 0.05 + 0.35 * r(), 0.84 + 0.15 * r());
  const turn = 0.5 * (r() - 0.5), N = [Math.cos(turn) * 0.985, 0.17, Math.sin(turn) * 0.985], at = 0.16 * (r() - 0.5);
  // (the net of each half has its pole in the middle of the crack, so that the crack's edge runs along the net and not across it)
  for (const s of [-1, 1]) { const c = [s * 0.40 + at, 0, 0], F = N.map(v => -s * v), geo = once(['frost', seed, s].join(), () => { const Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...F), new THREE.Vector3(0, 1, 0)), v = new THREE.Vector3(); const own = [...pl, [...F, 0.004 + F[0] * at]].map(([x, y, z, q]) => { q = Math.max(0.02, q - x * c[0]); v.set(x, y, z).applyQuaternion(Q); return [v.x, v.y, v.z, q]; });
      const q = planesGeo(own, 40, 28, 30), P = q.attributes.position, C = q.attributes.color, U = q.attributes.normal; for (let i = 0; i < P.count; i++) { const in_ = U.getY(i) > 0.9; v.fromBufferAttribute(P, i).applyQuaternion(Q.clone().invert()); const t = in_ ? 1.12 : 0.66 + 0.40 * clamp(v.y * 0.7 + 0.4); C.setXYZ(i, t, t * 0.98, t * 0.97); } return q.applyQuaternion(Q.invert()).translate(...c); });
    const m = mesh(geo, STONE(colour, 5.5)), h = new THREE.Group(), k = s > 0 ? 1 : 0.35; m.scale.set(long / 2, high / 0.9, deep / 2); m.position.y = high * 0.26; m.name = 'frost rock'; h.add(m); h.rotation.set(0.05 * k * (r() - 0.3), 0, -s * open * k * (0.8 + 0.5 * r())); h.position.set(s * long * 0.012, -0.16 * k, 0.03 * long * k * (r() - 0.5)); g.add(h); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, s = 0.16 + 0.42 * r() ** 2, m = mesh(once('frost bit' + i % 3, () => crackGeo(60 + (i % 3) * 7, 14)), STONE(colour, 5.5)), R = 1 + 0.35 * r(); m.scale.set(s * 1.3, s * 0.8, s); m.position.set(Math.cos(a) * long * 0.50 * R, 0.2 * s, Math.sin(a) * deep * 0.50 * R); m.rotation.set(0.5 * (r() - 0.5), r() * TAU, 0.5 * (r() - 0.5)); m.name = 'frost bit'; g.add(m); }
  g.name = 'frost rock'; return g;
}
// The stones of a cairn, flat ones and blocks; the last one is stood upright on top by whoever came by. How a cairn is built of them: rubble in rings, each a little further
// in than the one it lies on and never quite over its middle, big ones below, no two alike
const BITS = [[1.30, 0.58, 0.90, 0.10], [1.05, 0.74, 0.92, -0.16], [1.40, 0.44, 0.85, 0.07], [0.92, 0.84, 0.88, 0.22], [1.18, 0.62, 1.05, -0.09], [0.66, 1.25, 0.46, 0.13]];
const bit = (i, C) => { const [w, h, d, lean] = BITS[i], o = mesh(once('cairn stone' + i, () => crackGeo(83 + i * 9, LOOKCFG.phone || LOOKCFG.low ? 8 : 11, 15).scale(w, h, d).rotateZ(lean).rotateX(lean * (i % 2 ? 0.7 : -0.6))), once('cairn stones' + C[i % 3], () => rockFinish(new THREE.MeshStandardMaterial({ color: C[i % 3], vertexColors: true, roughness: 0.95 }), { dust: 0x9a9678, dustK: 0.4, crack: 0x2e2630, size: 1.7, bump: 0.9, joints: 0.25 }))); o.name = 'cairn'; return o; };
function cairnOf(k, r) { const out = []; let h = 0, ox = 0, oz = 0; for (let j = 0; j < 6; j++) { const t = j / 6, R = k * (0.70 * (1 - t) ** 0.72 + 0.04), s0 = k * (0.31 - 0.11 * t); let a = r() * TAU; const end = a + TAU; out.push([3, ox, h + 0.10 * k, oz, r() * TAU, R * 0.95]);
    while (a < end - 0.4 * s0 / R) { const s = s0 * (0.58 + 0.78 * r() ** 1.2), w = 1.62 * s / R, q = R * (0.88 + 0.26 * r()); out.push([Math.floor(r() * 5), ox + Math.cos(a + w / 2) * q, h + 0.30 * s + 0.26 * s0 * (r() - 0.4), oz + Math.sin(a + w / 2) * q, -(a + w / 2) + Math.PI / 2 + 1.3 * (r() - 0.5), s]); a += w; }
    h += 0.70 * s0; ox += 0.09 * k * (r() - 0.5); oz += 0.09 * k * (r() - 0.5); }
  out.push([2, ox, h + 0.02 * k, oz, r() * TAU, 0.21 * k], [5, ox + 0.02 * k, h + 0.21 * k, oz, r() * TAU, 0.19 * k]); return out; }
// The grass. A tuft is one upright picture whose lower edge is level: on a slope that edge would hang in the air on the side where the ground goes down, so here it lies
// along the slope (what the tuft's own matrix says of it)
const rooted = (m, own) => { if (m.userData.rooted) return; m.userData.rooted = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = function () { return key.call(this) + ' rooted' + own; };
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = s.vertexShader.replace('vec3 mpS = vec3(mpF.z, 0.0, -mpF.x)', 'vec2 crS = vec2(mpF.z, -mpF.x); vec3 mpS = vec3(crS.x, clamp(mpM[0].y * dot(mpM[0].xz, crS) + mpM[2].y * dot(mpM[2].xz, crS), -0.85, 0.85), crS.y)');
    if (own < 1) s.fragmentShader = s.fragmentShader.replace('(mix(vMp.y, 0.52, 0.7 * mpDown) - 0.5) * 0.46', '(mix(vMp.y, 0.52, 0.7 * mpDown) - 0.5) * ' + (0.46 * own).toFixed(3)); }; };
function* grown(W, b0, b1, R, K, { cairns = [], rocks = [] } = {}) {
  const { L, H } = R, A = L.mid(b0), Z = L.mid(b1), x0 = Math.min(A.x, Z.x) - 14, z0 = Math.min(A.z, Z.z) - 14, w = Math.abs(Z.x - A.x) + 28, d = Math.abs(Z.z - A.z) + 28;
  const marks = (CHART.crowns || []).filter(c => c.beat > b0 && c.beat < b1).map(c => { const q = W.side(c.beat, ...(c.mark || [4.5, 3.2])); return [q.x, q.z, 2]; }), off = (x, z) => marks.every(([a, b, R]) => Math.hypot(a - x, b - z) > R);
  // cairns: whoever came over the ridge in cloud put a stone on them
  const r = rng(97), S = BITS.map(() => []), cairn = (x, z, k) => { const y = H(x, z) - 0.10 * k; for (const [i, dx, dy, dz, turn, s] of cairnOf(k, r)) S[i].push([x + dx, y + dy, z + dz, turn, s]); (W.taken ||= []).push({ x, z, c: 1, s: 0, hw: 1.15 * k, hd: 1.15 * k, H: 1.6 * k, low: 0, place: W.cur }); };
  for (const [b, side, k] of cairns) { let at = null; for (let e = 0; e < 5 && !at; e += 0.4) { const q = L.bank(b + 0.03 * e, side * (4.2 + e)); if (W.gap(q.x, q.z) > 1.4 + 1.3 * k && H(q.x, q.z) > -1.2 && off(q.x, q.z) && W.clear(q.x, q.z, { hw: 1.1 * k, H: 1.7 * k, y: H(q.x, q.z) })) at = q; } if (at) cairn(at.x, at.z, k); else console.info('no room for a cairn at beat ' + b); }
  S.forEach((l, i) => { if (l.length) for (const m of W.many(bit(i, K.cairn), l)) { m.name = 'cairn'; m.userData.hard = { name: 'cairn' }; m.userData.joins = true; } }); yield;
  // the split rocks: out on the shoulder, where the level ground ends, so that they stand against the clouds
  for (const [b, side, ry, seed, o] of rocks) { let q = null; for (let r = 12; r > 3.5 && !q; r -= 0.4) { const p = L.bank(b, side * r); if (H(p.x, p.z) > -0.28 * o.high && W.gap(p.x, p.z) > o.deep / 2 + 1.9) q = p; } W.group([[frost(seed, K.rock, o), 0, 0, 0]], b, 0, side * 6, { ...(q && { spot: q, ry: q.ry + ry }), room: 1.5, reach: 2.5, y: (x, z) => H(x, z) - 0.2 }); } yield;
  // low beside the path, higher further out, and in some places the tall one with its plumes; none where the edge breaks off
  // (a phone draws the turf only near the path: further off the ground's own paint is grass enough)
  const near = LOOKCFG.phone || LOOKCFG.low ? 4.6 : 99, [green, bright, silk, own] = K.tuft, heath = heathOf(K.heath), tint = (x, z, c) => { heath(x, z, c); c.g *= green; return c; };
  for (const m of grass(W, { x0, z0, w, d, S: 1.3, reach: near < 9 ? 33 : 52, season: 'autumn', kinds: ['turf', ['low', 0.62], ['tall', 0.62]], tone: tint, h: (x, z) => H(x, z) - 0.07, bright, silk, flowers: null, name: 'grass on the crest',
    keep: (x, z) => { const g = W.gap(x, z); if (g < 2.7 || g > 15) return 0; const y = H(x, z), n = wave(x, z, 0.19, 7), m = wave(x, z, 0.43, 3); if (y < -3.2 - 4 * n || !off(x, z) || m < 0.16) return 0; const k = Math.hypot(H(x + 0.5, z) - H(x - 0.5, z), H(x, z + 0.5) - H(x, z - 0.5)); if (k > 1.15) return 0; return g < 3.6 || y < -2.6 || k > 0.7 || n < 0.36 ? (g < near ? 1 : 0) : n > 0.62 && g > 4.4 ? 3 : 2; } })) rooted(m.material, own); yield;
}

// ---------------------------------------------------------------- the clouds that come over the edge
// tongues: [where along the edge (metres), half as wide as, how far each comes, 0..1]
const tongues = (T) => (u) => T.reduce((m, [c, w, r]) => Math.max(m, r * Math.sqrt(clamp(1 - ((u - c) / w) ** 2))), 0);
function surge(W, { crest, H, sea, skyline }, { rise = [4, 56], brim = [30, 73], round = 0, along = 250, heads: [many, small, large, skip] = [17, 20, 37, 0], under = 0, scraps = 1 } = {}) {
  // (over the land as it is on the whole, not over every rib of it, but over its highest places)
  const over = (s, w) => { let y = 0, m = -1e9; for (const a of [-6, 0, 6]) for (const b of [-4, 0, 4]) { const [x, z] = crest(s + a, w + b), h = H(x, z); y += h / 9; m = Math.max(m, h); } return lerp(y, m, 0.5); };
  const reach = tongues([[288, 17, 0.92], [322, 13, 0.74], [357, 25, 1.0], [398, 15, 0.80], [432, 22, 0.97], [470, 14, 0.72], [505, 26, 0.95], [540, 14, 0.7]].map(([c, w, k]) => [c + round, w, k]));
  // the far edge, where the ridge we walk on comes round: out of the sea (52 metres outside of it), over the edge and down
  const far = pour((s, v) => { const w = 52 - 98 * v, [x, z] = crest(s, w), up = lerp(-14, 3.6, smooth(v / 0.46)), y = over(s, w), hid = under ? 18 * (1 - smooth((s - 270 - round) / under)) * (1 - smooth((v - 0.42) / 0.08)) : 0; return [x, Math.max(y + lerp(3.6, 2.4, v), v < 0.5 ? up : -1e9) - hid, z]; },
    { u: [262 + round, 560 + round, 3.6], rows: 32, high: 3.6, wide: 95, name: 'cloud over the far edge', reach });
  // behind the edge its heads heave up
  const r = rng(61), heads = (from, to, n, w0, w1, s0, s1, low) => Array.from({ length: n }, (_, i) => { const [x, z] = crest(lerp(from, to, (i + 0.8 * r()) / n), lerp(w0, w1, r())), size = lerp(s0, s1, r() ** 2); return { x, z, y: low(x, z) + 0.10 * size, size, kind: Math.floor(r() * 4), flip: r() < 0.5, a: 1 }; });
  const few = LOOKCFG.phone || LOOKCFG.low, land = sea.userData.opts.land, heave = puffs(heads(270 + round + skip, 555 + round, many, 15, 27, small, large, () => -1), { near: [40, 70], name: 'heads behind the far edge' });
  // and they press against our own slope, and scraps of them climb the gullies towards the path; none comes nearer than a stone's throw
  const n = Math.round(34 * along / 250), press = puffs(heads(-along, along, n, 27, 44, 13, 27, (x, z) => Math.max(H(x, z), -19) + 1), { near: [16, 34], land, dim: 0.86, name: 'heads against the slope' });
  const climb = puffs(Array.from({ length: n }, (_, i) => { const u = (along - 4) * (2 * (i + r()) / n - 1), w = 30 + 8 * r(), A = crest(u, w), Z = crest(u + 5 * (r() - 0.5), w - 10 - 9 * r()), size = 9 + 9 * r(), y = Math.max(H(...A), -20) + 0.2 * size; return { x: A[0], y, z: A[1], size, kind: 4 + Math.floor(r() * 4), turn: 0.7 * (r() - 0.5), flip: r() < 0.5, a: 0.7 + 0.3 * r(), go: [Z[0] - A[0], Math.max(H(...Z), -20) + 0.24 * size - y, Z[1] - A[1]], since: r() }; }).filter((_, i) => i < scraps * n && (!few || i % 2)), { near: [15, 32], dim: 0.68, land, name: 'cloud that climbs the slope' });
  // (skyline: the place tells all that lies out there how much of the comet's light it gets)
  for (const o of [heave, far, press, climb]) { W.add(o); o.renderOrder = 3; skyline.push(o); } W.each((b) => { const k = clamp((b - brim[0]) / (brim[1] - brim[0])), l = smooth((b - rise[0]) / (rise[1] - rise[0])); far.visible = heave.visible = k > 0.02; heave.position.y = -17 * (1 - smooth(k / 0.8)); far.userData.on = 0.46 * smooth(k / 0.35) + 0.54 * smooth((k - 0.2) / 0.8); far.userData.flow = 1.5 * (b - brim[0]); press.position.y = -7 * (1 - l); climb.userData.on = 0.5 + 0.5 * l; climb.userData.flow = b / 34; });
}

export const crest = (hour) => { const K = HOURS[hour]; return { heath: heathOf(K.heath), lay: (W, b0, b1) => ledge(W, b0, b1, K), grown: (W, b0, b1, R, o) => grown(W, b0, b1, R, K, o), surge }; };
