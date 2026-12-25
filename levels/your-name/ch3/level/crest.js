// The path along the crater's edge in the minute after the light went (song 3, beats -4 to 80). Three things lie beside each other, as on every road
// that one finds with one's feet: in the middle one row of old pale flagstones, corner for corner under the line, still wet from the clouds that climb
// over the ridge, a thread of the sky's last cold light along their edge; round them a band trodden dark; then the short grass of a high ridge in
// autumn, red and gold, all of it pressed one way by the wind.
//
//   heath(x, z, c)                  the colour of what grows up there: the ground asks it (rim's `heath`), and the grass that stands on it
//   ledge(W, b0, b1)                the path (rim's `lay`)
//   yield* grown(W, b0, b1, R)      the grass, the cairns, the rocks that frost has split      R: what rim() gave back
import * as THREE from 'three';
import { mesh, once, rng, smooth, clamp, lerp } from 'models/core.js';
import { P, HOPS, MPB, START, posAt, paced } from 'engine/path.js';
import { CHART } from 'engine/chart.js';
import { sections, toXZ } from 'engine/road.js';
import { groundMat } from 'engine/ground.js';
import { SKY } from 'engine/skies.js';
import { grass, wave, TAU } from 'places/land.js';
import { slab } from 'places/rim.js';
import { planesGeo, crackGeo, rockFinish } from 'models/rocks.js';

// ---------------------------------------------------------------- what grows there
const WINE = new THREE.Color(0x7a3038), RUST = new THREE.Color(0xa2562c), STRAW = new THREE.Color(0xc79c58), OLIVE = new THREE.Color(0x6a5c36);
export const heath = (x, z, c) => { const a = wave(x, z, 0.16, 5), b = wave(x, z, 0.055, 11), g = wave(x, z, 0.41, 2); return c.copy(WINE).lerp(RUST, smooth(a * 2.2 - 0.6)).lerp(STRAW, 0.75 * smooth((b - 0.55) * 4)).lerp(OLIVE, 0.4 * smooth((0.40 - b) * 5)).multiplyScalar(0.80 + 0.40 * g); };

// ---------------------------------------------------------------- the path
const HALF = 0.98, SKIRT = 0.42, OUT = 1.3, BACK = 24, head = { value: -1e9 };
const TOOLS = `vec3 crE = vec3(0.0); uniform float wHead; uniform vec3 crMid, crHor, crZen;
  float crMin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
  // what a wet stone shows of the sky: over it the blue, far along the way the light that is left on the horizon
  vec3 crWet(vec2 slope, float k) { vec3 v = normalize(vGp - cameraPosition), r = reflect(v, normalize(vec3(-slope.x, 1.0, -slope.y))); float up = abs(r.y), f = pow(1.0 - clamp(-v.y, 0.0, 1.0), 3.0); return mix(mix(crHor, crMid, smoothstep(0.03, 0.34, up)), crZen, smoothstep(0.3, 0.9, up)) * (0.05 + 0.95 * f) * k; }`;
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
// the band: earth trodden hard, small stones in it that lie closer together toward the flags; e: metres to its edge, which the grass eats into
const TRODDEN = `{ float e = vBand.z - 0.95 * (0.62 * gN(p * 0.8) + 0.38 * gN(p * 3.3)), g1 = gN(p * 0.9 + 3.0), g2 = gN(p * 5.0), g3 = gN(p * 17.0); c *= 0.74 + 0.34 * g1 + 0.16 * g2 + 0.12 * (g3 - 0.5) * fine; rough = 0.92;
  { vec2 g = p * 1.55 + 0.35 * vec2(gN(p * 1.3 + 2.0), gN(p * 1.3 + 19.0)), i = floor(g), f = g - i; float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0), dir = vec2(0.0); for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) { vec2 k = vec2(float(a), float(b)), o = k + 0.18 + 0.64 * vec2(gH(i + k + 3.0), gH(i + k + 11.0)) - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; id = i + k; dir = o; } else if (d < d2) d2 = d; }
    float gap_ = sqrt(d2) - sqrt(d1), q = gH(id + 51.0), has = step(q, 0.30 + 0.45 * smoothstep(0.40, 0.66, gN(p * 0.33 + 60.0))), on = has * smoothstep(0.10, 0.16, gap_) * fine; vec3 st = c * mix(vec3(1.02, 1.0, 1.06), vec3(1.42, 1.36, 1.34), gH(id + 71.0)) * (0.88 + 0.24 * g2);
    c = mix(c * (1.0 - 0.34 * has * fine * (1.0 - smoothstep(0.0, 0.16, gap_))), st, on); bump += dir * 0.34 * on * smoothstep(0.22, 0.12, gap_); bump += (vec2(g2, gN(p * 5.0 + 23.0)) - 0.5) * 0.35 * fine * (1.0 - on); }
  crE = crWet(bump, 0.16 * smoothstep(0.52, 0.70, g1)); diffuseColor.a = smoothstep(0.0, 0.16, e - 1.6 * (1.0 - vBand.w)); crE *= vBand.w; }`;
const cold = { value: 0.5 };
const pathMat = (paint, colour, name, attr, lift, own) => { const m = groundMat(paint, { colour, name, uniforms: { wHead: head, crMid: SKY.mid, crHor: SKY.hor, crZen: SKY.zen, uCold: cold }, tools: `varying ${attr[0]} ${attr[1]}; ${own ? 'varying vec2 vLid;' : ''} uniform float uCold; ` + TOOLS }), was = m.onBeforeCompile; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -lift;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = `attribute ${attr[0]} a${attr[1]}; varying ${attr[0]} ${attr[1]}; ${own ? 'attribute vec2 aLid; varying vec2 vLid;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n ${attr[1]} = a${attr[1]}; ${own ? 'vLid = aLid;' : ''}`); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += crE;'); }; return m; };
const flat = (pos, at, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); for (const [n, a, k] of at) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(ix); return g; };

export function ledge(W, b0, b1) {
  const B0 = Math.max(START, b0), put = (g, m, y, name, order) => { const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; o.renderOrder = order; W.add(o, 0, 0, { y }); return o; }; if (!W.wayHead2) { W.wayHead2 = true; W.each((b, dt, t, h) => { head.value = h.x + h.z; }); }
  // (before the song begins the path comes out of the grass: nobody has walked further back for years)
  const first = b0 <= START; { const S = sections(first ? START - BACK / MPB : b0, b1), pos = [], at = [], ix = [], n = 7; S.forEach(({ u, lo, hi }, k) => { const c = (lo + hi) / 2, a = lo - OUT, z = hi + OUT; for (const v of [a, a + 0.9, lo, c, hi, z - 0.9, z]) { const [x, y] = toXZ(u, v); pos.push(x, 0, y); at.push(u + 500, v + 500, Math.min(v - a, z - v), first ? smooth((k * 0.5 - 1) / 7) : 1); } if (k) for (let i = 0; i < n - 1; i++) { const q = (k - 1) * n + i, r = q + n; ix.push(q, q + 1, r, r, q + 1, r + 1); } });
    put(flat(pos, [['avBand', at, 4]], ix), once('crest band', () => pathMat(TRODDEN, 0x5a4a4b, 'crest band', ['vec4', 'vBand'], 2)), 0.014, 'the way road', 1); }
  // (the edges of a leg are the route itself moved by (G, -G) and by (-G, G): so the row never folds over itself, however close the corners are)
  const cut = [B0, ...P.map(q => q.beat).filter(b => b > B0 && b < b1), ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > B0 && b < b1), b1].sort((a, b) => a - b), pos = [], leg = [], lid = [], ix = [], G = HALF + SKIRT; let no = 0;
  const lay = (x, z, A, l, from = 1) => { const k = pos.length / 3; for (const s of [0, l]) for (const e of [-1, 1]) { pos.push(x + (A ? s : 0) - e * G, 0, z + (A ? 0 : s) + e * G); leg.push(s + (A ? -1 : 1) * e * G, (A ? 1 : -1) * e * G, l, A ? 1 : 0); lid.push(no, s ? 1 : from); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); no++; };
  { const p = posAt(B0 + 1e-3); if (first) { const A = p.dir === 'A', h = BACK / 2; for (const [o, from] of [[BACK, 0], [h, 1]]) lay(p.x - (A ? o : 0), p.z - (A ? 0 : o), A, h, from); } }
  for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], b = cut[i], m = (a + b) / 2; if (b - a < 1e-6 || HOPS.some(h => m > h.a && m < h.b)) continue; const p = posAt(a), l = (paced(b) - paced(a)) * MPB; if (l > 1e-6) lay(p.x, p.z, posAt(m).dir === 'A', l); }
  put(flat(pos, [['avLeg', leg, 4], ['aLid', lid, 2]], ix), once('crest flags', () => pathMat(STONES, 0xdcd6cc, 'crest flags', ['vec4', 'vLeg'], 4, true)), 0.026, 'the way', 2);
}

// ---------------------------------------------------------------- what stands beside it
// A boulder that lay there whole once: water went into it, froze, and opened it a little more every winter. Two halves that lean away from each other, their inner
// faces flat and paler, and at their foot what broke off
const ROCK = () => once('frost rock', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0x9a8c90, vertexColors: true, roughness: 0.95 }), { dust: 0x8d8a6c, dustK: 0.5, crack: 0x2e2630, size: 5.5, bump: 1.2, low: 1.3 }));
function frost(seed, { long = 5.6, high = 4.4, deep = 3.8, open = 0.13 } = {}) {
  const g = new THREE.Group(), r = rng(seed * 53 + 7), pl = [[0, 1, 0, 0.80], [0, -1, 0, 0.55]]; for (let i = 0, n = 8; i < n; i++) { const a = (i + 0.7 * (r() - 0.5)) / n * TAU, y = 0.10 + 0.50 * r() * (i % 2), k = Math.hypot(1, y); pl.push([Math.cos(a) / k, y / k, Math.sin(a) / k, 0.74 + 0.20 * r()]); }
  const tilt = 0.34 * (r() - 0.5), n0 = [Math.cos(tilt), 0.10, Math.sin(tilt)], l0 = Math.hypot(...n0), N = n0.map(v => v / l0);
  for (const s of [-1, 1]) { const c = N.map(v => s * 0.42 * v), own = [...pl, [-s * N[0], -s * N[1], -s * N[2], 0]].map(([x, y, z, q]) => [x, y, z, q - x * c[0] - y * c[1] - z * c[2]]), geo = once(['frost', seed, s].join(), () => { const q = planesGeo(own, 34, 22, 22), C = q.attributes.color, U = q.attributes.normal; for (let i = 0; i < C.count; i++) if (U.getX(i) * -s * N[0] + U.getZ(i) * -s * N[2] > 0.86) C.setXYZ(i, 1.12, 1.06, 1.04); return q.translate(...c); });
    const m = mesh(geo, ROCK()), h = new THREE.Group(); m.scale.set(long / 2, high / 1.35, deep / 2); m.position.y = high * 0.30; m.name = 'frost rock'; h.add(m); h.rotation.z = -s * open * (0.7 + 0.6 * r()); h.position.set(s * long * 0.04, -0.1, 0); g.add(h); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, s = 0.22 + 0.55 * r() ** 2, m = mesh(once('frost bit' + i % 3, () => crackGeo(60 + (i % 3) * 7, 16)), ROCK()), R = 1 + 0.35 * r(); m.scale.set(s * 1.3, s * 0.8, s); m.position.set(Math.cos(a) * long * 0.52 * R, 0.24 * s, Math.sin(a) * deep * 0.56 * R); m.rotation.set(0.5 * (r() - 0.5), r() * TAU, 0.5 * (r() - 0.5)); m.name = 'frost bit'; g.add(m); }
  g.name = 'frost rock'; return g;
}
// [beat, side: -1 left, 1 right, how large]          [beat, metres to the right (left: less than 0), turned, which one]
const CAIRNS = [[-6.6, 1, 1.7], [12.5, -1], [15.5, 1, 1.35], [19, -1, 1.7], [22.5, 1, 1.5], [25.5, -1, 1.4], [28.5, 1, 1.6], [48.5, -1, 1.5], [52, 1, 1.6], [55, -1, 1.5], [71, -1, 1.6], [75, 1, 1.4], [79, -1, 1.7]], ROCKS = [[31.5, -9.5, 1.2, 1], [45, -9.5, 0.9, 2], [57, -9.5, 1.1, 3], [69, -9.5, 1.0, 4]];
export function* grown(W, b0, b1, R) {
  const { L, H } = R, A = L.mid(b0), Z = L.mid(b1), x0 = Math.min(A.x, Z.x) - 14, z0 = Math.min(A.z, Z.z) - 14, w = Math.abs(Z.x - A.x) + 28, d = Math.abs(Z.z - A.z) + 28;
  const marks = (CHART.crowns || []).filter(c => c.beat > b0 && c.beat < b1).map(c => { const q = W.side(c.beat, ...(c.mark || [4.5, 3.2])); return [q.x, q.z, 2]; }), off = (x, z) => marks.every(([a, b, R]) => Math.hypot(a - x, b - z) > R);
  // cairns: whoever came over the ridge in cloud put a stone on them. They stand along the path as far as one sees, now on this side, now on that
  const r = rng(97), S = [0, 1, 2, 3, 4, 5].map(() => []), cairn = (x, z, k) => { let h = H(x, z) - 0.06 * k; const n = 9; for (let j = 0; j < n; j++) { const t = j / (n - 1), R = 0.80 * (1 - t) ** 0.85 * k, s = k * (0.52 - 0.24 * t), m = Math.max(1, Math.round(TAU * R / (1.45 * s))); for (let i = 0; i < m; i++) { const a = (i + 0.5 * (j % 2) + 0.4 * (r() - 0.5)) / m * TAU, q = m > 1 ? R * (0.94 + 0.12 * r()) : 0; S[Math.floor(r() * 6)].push([x + Math.cos(a) * q, h + 0.17 * s, z + Math.sin(a) * q, r() * TAU, s * (0.86 + 0.28 * r())]); } h += 0.47 * s; }
    (W.taken ||= []).push({ x, z, c: 1, s: 0, hw: 1.25 * k, hd: 1.25 * k, H: 1.75 * k, low: 0, place: W.cur }); };
  for (const [b, side, k = 1.5] of CAIRNS) { let at = null; for (let e = 0; e < 5 && !at; e += 0.4) { const q = L.bank(b + 0.03 * e, side * (4.4 + e)); if (W.gap(q.x, q.z) > 1.4 + 1.3 * k && H(q.x, q.z) > -1.2 && off(q.x, q.z) && W.clear(q.x, q.z, { hw: 1.1 * k, H: 1.9 * k, y: H(q.x, q.z) })) at = q; } if (at) cairn(at.x, at.z, k); else console.info('no room for a cairn at beat ' + b); }
  for (let i = 0; i < 6; i++) if (S[i].length) for (const m of W.many(slab(i, 14, true), S[i])) { m.name = 'cairn'; m.userData.hard = { name: 'cairn' }; } yield;
  for (const [b, side, ry, seed, o] of ROCKS) { const q = L.bank(b, side); W.group([[frost(seed, o), 0, 0, 0]], b, 0, side, { spot: q, ry: q.ry + ry, room: 1.6, reach: 3.5, y: (x, z) => H(x, z) - 0.25 }); } yield;
  // the grass: low beside the path, higher further out, and in some places the tall one with its plumes; none where the edge breaks off
  grass(W, { x0, z0, w, d, S: 1.35, reach: 52, season: 'autumn', kinds: ['turf', ['low', 0.62], ['tall', 0.62]], tone: heath, h: H, bright: 1.35, silk: [1, 0.78, 0.56], flowers: null, name: 'grass on the crest',
    keep: (x, z) => { const g = W.gap(x, z); if (g < 2.7 || g > 15) return 0; const y = H(x, z); if (y < -2.6 || !off(x, z)) return 0; const n = wave(x, z, 0.19, 7), m = wave(x, z, 0.43, 3); if (m < 0.16) return 0; return g < 3.6 || n < 0.36 ? 1 : n > 0.62 && g > 4.4 ? 3 : 2; } }); yield;
}
