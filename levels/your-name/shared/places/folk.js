// The others: people in the street, at the festival, on the platform, drawn the same way as the two of them (duo.js, ink.js)
// but plainer, so that they never draw the eye. Everyone of one cut is one draw, however many there are; cloth, pattern and hair
// are each person's own.
//
//   import { crowd } from 'places/folk.js';            in place of places/people.js: the same call, the same list
//   crowd(W, [[x, z, turn, walks 0..1, scale], ...], { seed, y, wear, do: [...], hurry })
//   wear    town       what one wears in spring (as it is without `wear`)     summer   light things, bare arms
//           festival   yukata, women, men, children, and some in summer things
//           office     suits, blouses with skirts      winter   long coats and scarves      school   uniforms
//   do      what those who don't walk do, any of: sky (look up), talk (two together), phone, photo (hold one up), point, turn, stand
//   hurry   true: whoever walks runs
//   What comes back is what a wet road shows of them (reflects(W, [...]), or `seen` in tokyo.js); all their meshes are in its `all`
//   A single one can be told exactly: the sixth thing in its line is { who, pose, a, b, print }.
//   person({ who: 'yukataF', pose: 'sky', a, b, print, hair })      one of them by itself, life-size like mitsuha()
//   who     yukataF yukataM summerF summerM officeF officeM coatF coatM schoolF schoolM · kidYukata kidF kidM · oldF oldM
//   print   0 plain  1 fine stripes  2 small flowers  3 lattice  4 big flowers  5 checks  6 broad bands  7 dots
// Near ones take 4 to 5 thousand triangles with their outline, far ones under a thousand.
import * as THREE from 'three';
import { once, rng, held } from 'models/core.js';
import { SKY } from '../engine/skies.js';
import { Ink, SKIN, EDGE, loft, limb, V, TAU } from './ink.js';
import { bones, loftOf, armF, legF, slices, vOf, nearFace, rest, down, HER, HIM, FACE, HAIR, POSES, S, mix } from './duo.js';

const PI = Math.PI, LIFE = 2.1, FLESH = [0xe8b6a4, 0xfde6d6], DARK = [0x2a272e, 0x5c5a62], EDGEC = 0x2b2730;
const A = 1, B = 2, H = 3;                                         // the parts that take a person's own colours: cloth, second cloth, hair
// ---------------------------------------------------------------- how they are built
const KID = { ...HER, head: 1.42, neckR: 0.036, arm: 0.034, torso: HER.torso.map(([y, a, c]) => [y, a * (y > 1.2 ? 0.95 : 1.04), c * 1.10]) };
const BODY = { yukataF: [HER], yukataM: [HIM], summerF: [HER], summerM: [HIM], officeF: [HER], officeM: [HIM], coatF: [HER], coatM: [HIM], schoolF: [HER], schoolM: [HIM], kidYukata: [KID, 0.70], kidF: [KID, 0.68], kidM: [KID, 0.68], oldF: [HER, 0.94, 0.34], oldM: [HIM, 0.93, 0.26] };
const HAIRS = { yukataF: ['bun', 'bob'], summerF: ['long', 'bob', 'tail'], officeF: ['bob', 'tail', 'long'], coatF: ['long', 'bob'], schoolF: ['tail', 'long', 'bob'], kidYukata: ['bun', 'bob'], kidF: ['bob', 'tail'], oldF: ['bun'] };

// ---------------------------------------------------------------- what they do. One drawing, or several that melt into each other
const ang = (a, x = 0) => [x, -Math.cos(a), Math.sin(a)], swing = (a, s, bend = 0.30) => ({ u: ang(a, s * 0.14), f: ang(a + bend, -s * 0.03), h: ang(a + bend + 0.1, 0), n: [-s, 0, 0], k: 'soft' });
const stride = (k, amp) => { const m = k < 2 ? 1 : -1, leg = (a, b, x, toe = 0.04) => ({ t: ang(a, x * 0.02), s: ang(a - b, -x * 0.02), toe, lift: Math.max(-0.30, (b - a) * 0.8) }), far = k % 2 === 0, front = far ? leg(0.44 * amp, 0.06, -m) : leg(0.02, 0.05, -m), back = far ? leg(-0.34 * amp, 0.24 * amp, m) : leg(0.24 * amp, 0.80 * amp, m), sw = far ? 0.46 * amp : 0.06;
  return { lean: 0.03, twist: far ? m * 0.10 * amp : 0, side: 0, head: [0.02, 0, 0], armL: swing(m * sw, 1), armR: swing(-m * sw, -1), legL: m > 0 ? back : front, legR: m > 0 ? front : back, stride: far ? amp : 0.15 }; };
const FLIP = { u: [-0.12, -0.96, 0.34], f: [0.30, 0.36, 0.88], h: [0.42, 0.30, 0.8], n: [0.7, 0.2, 0.3], k: 'fist' };
const DO = {
  sky: (g) => [{ lean: -0.07, head: [-0.50, 0.08, 0], armL: down(1), armR: down(-1), ...rest(g ? 1 : -1, g) }],
  stand: (g) => [{ lean: 0.01, head: [0.04, 0.16, 0], armL: down(1), armR: down(-1), ...rest(g ? -1 : 1, g, 0.08) }],
  turn: () => [{ lean: 0, twist: 0.42, head: [-0.02, 0.9, 0], armL: down(1, { u: [0.26, -1, -0.08] }), armR: down(-1), legL: { t: [0.03, -1, -0.10], s: [0.01, -1, -0.12], toe: 0.45 }, legR: { t: [-0.03, -1, 0.12], s: [-0.01, -1, 0.0], toe: -0.05 } }],
  talk: (g) => { const q = (a, h) => ({ lean: 0.03, head: h, armL: down(1, g ? { f: [-0.55, -0.35, 0.75], h: [-0.9, 0, 0.4] } : {}), armR: a, ...rest(g ? 1 : -1, g, 0.10) }); return [q({ u: [-0.18, -0.95, 0.30], f: [0.10, 0.05, 1], h: [0.25, 0.25, 0.9], n: [0.4, 0.8, 0.1], k: 'soft' }, [0.02, 0.05, 0.04]), q({ u: [-0.14, -0.98, 0.16], f: [0.20, -0.40, 0.9], h: [0.35, -0.2, 0.9], n: [0.4, 0.8, 0.1], k: 'soft' }, [0.10, -0.05, -0.03])]; },
  phone: (g) => [{ lean: 0.02, head: [0.38, -0.10, 0], armL: down(1), armR: FLIP, phone: 0, ...rest(g ? 1 : -1, g, 0.06) }],
  photo: (g) => [{ lean: -0.07, head: [-0.34, 0, 0], armL: { u: [0.24, -0.30, 0.72], f: [-0.34, 0.86, 0.52], h: [-0.3, 0.8, 0.3], n: [-0.5, 0, -0.6], k: 'fist' }, armR: { u: [-0.24, -0.30, 0.72], f: [0.34, 0.86, 0.52], h: [0.3, 0.8, 0.3], n: [0.5, 0, -0.6], k: 'fist' }, phone: 1, ...rest(g ? -1 : 1, g, 0.05) }],
  point: (g) => [{ lean: -0.05, twist: 0.12, head: [-0.40, -0.18, 0], armL: down(1), armR: { u: [-0.22, 0.62, 0.70], f: [-0.10, 0.74, 0.66], h: [-0.06, 0.76, 0.64], n: [0, -0.6, 0.7], k: 'reach' }, ...rest(g ? 1 : -1, g) }],
  walk: () => [0, 1, 2, 3].map(k => stride(k, 1)), stroll: () => [0, 1, 2, 3].map(k => stride(k, 0.52)),
  run: (g) => [0, 1, 2, 3].map(k => ({ ...POSES['run' + k][g ? 'her' : 'him'], stride: k % 2 ? 0.7 : 1.5 })),
};
const RATE = { walk: 4.0, stroll: 3.6, run: 5.6, talk: 0.62 }, SPEED = { walk: 1.25, stroll: 0.72, run: 2.9 };

// ---------------------------------------------------------------- the figure: sheets with few points. near: 1 fine, 0 far away
class Folk extends Ink {
  constructor(near) { super(); this.near = near; this.T = []; }
  n(a, b) { return this.near ? a : b; }
  // a sheet of cloth. slot: whose colour (0: col); w, h: its size in metres, for the pattern
  part(slot, f, nu, nv, o = {}, w = 0, h = 0) { const a = this.P.length / 3, { u0 = 0, u1 = 1, v0 = 0, v1 = 1 } = o; super.surf(f, nu, nv, { col: 0xffffff, edge: slot ? EDGEC : undefined, ...o }); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.T.push(slot, (u0 + (u1 - u0) * i / nu) * w, (v0 + (v1 - v0) * j / nv) * h); if (this.P.length / 3 !== a + (nu + 1) * (nv + 1)) throw new Error('folk: sheet'); return this; }
  mark(f, pts, w, col, n = 3) { if (!this.near) return; const a = this.P.length / 3; super.line(f, pts, w, { n, col, blunt: true }); for (let i = a; i < this.P.length / 3; i++) this.T.push(0, 0, 0); }
}
const rows = (T, da, dc = da, a = 0, z = T.length) => T.slice(a, z).map(([y, x, c]) => [y, x + da, c + dc]);
const flesh = (b, f, nu, nv, o) => b.part(0, f, nu, nv, { col: FLESH, ...o });

// hair: short crop grey · bob long tail bun, and cord: the tail tied with a red cord
function headOf(b, K, hair) {
  const style = hair === 'cord' ? 'tail' : hair;
  const f = slices(FACE, K.skull), D = K.D, mid = V(0, 0.085, -0.03).applyMatrix4(K.skull); flesh(b, f, b.n(14, 8), b.n(11, 6), { mid, soft: 0.6 });
  { const nb = V(0, D.neck - 0.03, -0.012).applyMatrix4(K.chest), nt = V(0, 0.045, -0.026).applyMatrix4(K.skull); flesh(b, limb([nb, nb.clone().lerp(nt, 0.5), nt], [[0, D.neckR * 1.1], [1, D.neckR]], V(0, 0, 1), 2), b.n(8, 6), b.n(2, 1), { col: [FLESH[0], FLESH[0]] }); }
  // a face one doesn't remember: two lashes, a brow, a touch of a nose
  const on = (x, y) => [0.25 - Math.asin(x / 0.076) / TAU, vOf(FACE, y)]; for (const s of [1, -1]) { b.mark(f, [on(s * 0.020, 0.0915), on(s * 0.034, 0.0955), on(s * 0.049, 0.0915)], 0.0052, 0x3c2e32); b.mark(f, [on(s * 0.0335, 0.0945), on(s * 0.0335, 0.0815)], 0.0100, 0x5a4240, 2); b.mark(f, [on(s * 0.018, 0.114), on(s * 0.046, 0.116)], 0.0034, 0x7a5a52, 2); } b.mark(f, [on(0.004, 0.066), on(0.010, 0.060)], 0.0034, 0xb98878, 1); b.mark(f, [on(-0.009, 0.0385), on(0.009, 0.0385)], 0.0026, 0xb0766a, 1);
  if (b.near && !['long', 'bob'].includes(style)) for (const s of [1, -1]) flesh(b, (u, v) => { const t = u * TAU, r = Math.sin(PI * v * 0.5); return V(s * (0.070 + 0.014 * Math.cos(v * PI / 2)), 0.084 + Math.sin(t) * 0.025 * r, -0.008 + Math.cos(t) * 0.015 * r).applyMatrix4(K.skull); }, 6, 2, { out: V(s, 0, 0).transformDirection(K.skull) });
  // the hair: one sheet over the skull whose lower edge is cut in points; what hangs or is tied comes on top
  const girl = !['short', 'crop', 'grey'].includes(style), nu = b.n(26, 12), tip = (u) => (Math.round(u * nu) % 2 ? 1 : -1), nape = { short: 0.022, crop: 0.040, grey: 0.030, bun: 0.040, tail: 0.030, bob: -0.012, long: 0.0 }[style], side = { short: 0.080, crop: 0.10, grey: 0.095, bun: 0.080, tail: 0.075, bob: 0.012, long: 0.02 }[style], brow = { crop: 0.142, grey: 0.152 }[style] ?? 0.116;
  const low = (u) => { const w = ((u % 1) + 1) % 1; return (nearFace(w, 0.155) ? brow + tip(w) * (style === 'grey' ? 0.004 : 0.012) : nearFace(w, 0.235) ? side + tip(w) * 0.010 : nape + tip(w) * (girl ? 0.006 : 0.009)); };
  const m = V(0, 0.09, -0.012).applyMatrix4(K.skull), hs = slices(HAIR, K.skull, style === 'crop' ? 0.975 : 1.01), lit = { mid: m, soft: 0.45 }; b.part(H, (u, v) => { const y = vOf(HAIR, low(u)); return hs(u, mix(y, 1, v)).addScaledVector(V(0, 0, 0), 0); }, nu, b.n(6, 4), lit);
  const to = (x, y, z) => V(x, y, z).applyMatrix4(K.skull), lock = (P, w, d, o = {}) => b.part(H, limb(P, [[0, w * 0.55, d * 0.6], [0.45, w, d], [0.8, w * 0.72, d * 0.7], [1, w * 0.06, d * 0.06]], V(0, 0, -1).transformDirection(K.skull), 5), b.n(6, 4), b.n(5, 3), { ...lit, sway: (u, v) => 0.012 * v * v, ...o }), ball = (c, r, q = [1, 1, 1]) => b.part(H, (u, v) => { const t = u * TAU, p = v * PI; return c.clone().add(V(Math.sin(p) * Math.cos(t) * r * q[0], Math.cos(p) * r * q[1], Math.sin(p) * Math.sin(t) * r * q[2]).transformDirection(K.skull).multiplyScalar(r * Math.hypot(Math.sin(p) * Math.cos(t) * q[0], Math.cos(p) * q[1], Math.sin(p) * Math.sin(t) * q[2]))); }, b.n(8, 5), b.n(6, 3), lit);
  if (style === 'bun') { ball(to(0, 0.140, -0.125), 0.044, [1.05, 1, 0.85]); if (b.near) b.part(B, (u, v) => { const t = u * TAU; return to(0.050 + Math.cos(t) * 0.020 * v, 0.150 + Math.sin(t) * 0.020 * v, -0.100 - 0.010 * v); }, 6, 1, { out: V(1, 0, -0.6).transformDirection(K.skull) }); }
  if (style === 'tail') { const e = K.wind.clone(); lock([to(0, 0.120, -0.110), to(0, 0.130, -0.165), to(0, 0.050, -0.190).add(e.clone().multiplyScalar(0.5)), to(0, -0.075, -0.165).add(e)], 0.034, 0.028); if (hair === 'cord') { const cord = (P) => b.part(0, limb(P.map(q => to(...q)), [[0, 0.0085], [1, 0.0085]], V(0, 0, -1), 5), 4, 5, { col: [0xc02c1e, 0xf2622e], sway: (u, v) => 0.006 * v }); for (const s of [1, -1]) { cord([[0, 0.126, -0.128], [s * 0.050, 0.158, -0.136], [s * 0.066, 0.122, -0.132], [0, 0.120, -0.136]]); cord([[0, 0.122, -0.136], [s * 0.030, 0.085, -0.150], [s * 0.044, 0.020, -0.150]]); } } }
  if (style === 'long') { const hang = K.chest.clone().multiply(new THREE.Matrix4().makeTranslation(0, K.D.chin, 0)), fall = (x, y, z) => to(x, y, z).lerp(V(x, y, z).applyMatrix4(hang), S(0, -0.14, y)).addScaledVector(K.wind, S(0, -0.3, y)); b.part(H, loft([[0.09, 0.088, -0.050, 0.060], [-0.02, 0.086, -0.072, 0.044], [-0.13, 0.082, -0.096, 0.032], [-0.235, 0.066, -0.104, 0.022], [-0.275, 0.034, -0.102, 0.008]].map(([y, w, z, d]) => { const c = fall(0, y, z); return { c, x: fall(w, y, z).sub(c), z: fall(0, y, z + d).sub(c), e: 2.6 }; })), b.n(12, 7), b.n(6, 3), { ...lit, sway: (u, v) => 0.014 * v * v }); if (b.near) for (const s of [1, -1]) lock([to(s * 0.080, 0.11, 0.020), to(s * 0.090, 0.0, 0.026), fall(s * 0.092, -0.10, 0.052), fall(s * 0.082, -0.20, 0.070)], 0.017, 0.010); }
  return f;
}
function handOf(b, K, a) {
  const q = K.D.hand, d = a.h.clone().normalize(), n = a.n.clone().addScaledVector(d, -a.n.dot(d)).normalize(), side = V().crossVectors(d, n).normalize().multiplyScalar(a.s), at = (f, s, u) => a.wr.clone().addScaledVector(d, f * q).addScaledVector(side, s * q).addScaledVector(n, u * q), c = { fist: 0.055, reach: 0.0, open: -0.01 }[a.k] ?? 0.022, L = a.k === 'fist' ? 0.095 : 0.148;
  flesh(b, loft([[-0.01, 0.022, 0.016, 0], [0.045, 0.034, 0.017, 0], [0.088, 0.032, 0.013, 0.25], [L, 0.018, 0.008, 1]].map(([f, w, h, k]) => ({ c: at(f, 0, c * k), x: side.clone().multiplyScalar(w * q), z: n.clone().multiplyScalar(h * q), e: 2.5 }))), b.n(6, 4), b.n(4, 2)); if (b.near) flesh(b, limb([at(0.02, 0.026, 0.004), at(0.055, 0.046, 0.014), at(0.092, 0.046, 0.024 + c)], [[0, 0.011 * q], [0.7, 0.0095 * q], [1, 0.003]], n, 2), 4, 2);
}
function shoesOf(b, K, col, { high = 0, bare = false } = {}) {
  for (const l of [K.legL, K.legR]) { const L = K.D.foot, f = V(Math.sin(l.s * l.toe), 0, Math.cos(l.toe)), x = V(Math.cos(l.toe), 0, -Math.sin(l.s * l.toe)), g = f.clone().multiplyScalar(Math.cos(l.lift)).addScaledVector(V(0, 1, 0), -Math.sin(l.lift)), v = V().crossVectors(g, x).normalize(), o = l.an.clone().addScaledVector(v, -K.D.ank), P = (t, h) => o.clone().addScaledVector(g, (t - 0.27) * L).addScaledVector(v, h);
    b.part(0, loft([[0, 0.040, 0.6], [0.12, 0.078, 0.95], [0.38, 0.076, 0.95], [0.72, 0.046, 1.1], [1, 0.016, 0.4]].map(([t, h, a]) => ({ c: P(t, h * 0.5 + 0.004), x: x.clone().multiplyScalar(0.040 * a), z: v.clone().multiplyScalar(h * 0.5), e: 2.7 }))), b.n(8, 5), b.n(4, 2), { col }); if (bare && b.near) b.part(0, loft([[-0.02, 1], [1.03, 0.8]].map(([t, a]) => ({ c: P(t, 0.006), x: x.clone().multiplyScalar(0.046 * a), z: v.clone().multiplyScalar(0.012), e: 4 }))), 6, 1, { col: DARK });
    if (high) b.part(0, limb([l.kn.clone().lerp(l.an, 0.35), l.an.clone().addScaledVector(l.z, 0.02)], [[0, 0.052, 0.056], [1, 0.040, 0.046]], l.front, 2), b.n(8, 5), 2, { col }); }
}
const calves = (b, K, from, col = FLESH, k = 1) => { const q = K.D.leg * k; for (const l of [K.legL, K.legR]) { const f = legF(K, l, [[0, q * 1.06, q * 1.1], [0.4, q * 0.66, q * 0.68], [0.6, q * 0.60, q * 0.62], [0.74, q * 0.66, q * 0.74], [0.9, q * 0.44, q * 0.48], [1, q * 0.42, q * 0.46]], 10); b.part(0, (u, v) => f(u, mix(from, 1, v)), b.n(8, 5), b.n(7, 3), { col }); } };
// a sleeve down to `to` of the arm (1: the wrist), and the bare arm below it
function sleeves(b, K, slot, to, r, col, skin = true) {
  const D = K.D, q = D.arm; for (const a of [K.armL, K.armR]) { const top = V(a.s * D.sh * 0.42, D.shY + 0.010, -0.006).applyMatrix4(K.chest), P = [top, a.sh, a.sh.clone().lerp(a.el, 0.55), a.sh.clone().lerp(a.el, 0.93), a.el.clone().lerp(a.wr, 0.08), a.el.clone().lerp(a.wr, 0.55), a.wr], C = limb(P, [[0, q * 0.9, q * 1.2], [0.18, q * r[0], q * r[0] * 1.1], [0.55, q * r[1]], [1, q * r[2]]], V(0, 0, 1).transformDirection(K.chest), 10, true), end = (1 + to * 5) / 6;
    b.part(slot, (u, v) => C(u, v * end), b.n(8, 5), b.n(Math.round(3 + to * 5), 2 + Math.round(to * 2)), { col }, 0.26, 0.62 * end); if (skin && to < 0.95) { const f = armF(K, a, [[0, q * 1.2], [0.5, q * 0.9], [0.62, q * 0.92], [1, q * 0.64, q * 0.56]], 8), z = Math.max(0, to - 0.10); flesh(b, (u, v) => f(u, mix(z, 1, v)), b.n(7, 4), b.n(5, 2)); } handOf(b, K, a); }
}
// something round the hips that lets the legs swing: rows [how far down, half width, half depth], pleats
function skirtOf(b, K, slot, len, wide, { pleats = 0, col, sway = 0.010 } = {}) {
  const D = K.D, y0 = D.waist + 0.012, kx = D.torso[1][1] / 0.103, inv = K.pel.clone().invert(), legs = [K.legL, K.legR].map(l => { const h = l.hip.clone().applyMatrix4(inv), k = l.kn.clone().applyMatrix4(inv); return { x: h.x, y: h.y, slope: (k.z - h.z) / Math.max(0.12, h.y - k.y), most: Math.abs(k.z - h.z) }; }), nu = b.n(pleats || 16, 9);
  b.part(slot, (u, v) => { const t = u * TAU, h = S(0, 0.45, v), y = y0 - v * len, saw = pleats && b.near ? (Math.round(u * nu) % 2 - 0.5) * 0.016 * v : 0, a = (mix(0.106, 0.148, h) + wide * v * v) * kx + saw, c = (mix(0.085, 0.124, h) + wide * v * v) * kx + saw, q = V(Math.cos(t) * a, y, Math.sin(t) * c); for (const l of legs) { const dy = Math.max(0, l.y + 0.02 - q.y), z = Math.max(-l.most, Math.min(l.most, l.slope * dy)); if (Math.abs(z) < 0.03) continue; const r = Math.hypot(q.x, q.z), need = l.x * Math.cos(t) + z * Math.sin(t) + 0.092; if (need > r) { q.x *= need / r; q.z *= need / r; } } q.x += K.wind.x * v * v; q.z += K.wind.z * v * v; return q.applyMatrix4(K.pel); }, nu, b.n(6, 3), { col, sway: (u, v) => sway * v * v }, 0.8, len);
}
function trousersOf(b, K, slot, { to = 1, wide = 0.062, col, over = 0 } = {}) {
  const D = K.D, y = D.waist, q = D.leg, kx = D.torso[1][1] / 0.136, kz = D.torso[1][2] / 0.098; b.part(slot, loftOf(K, [[y + 0.010, 0.139 + over, 0.101 + over], [y - 0.09, 0.150 + over * 0.5, 0.112 + over * 0.5], [y - 0.17, 0.144, 0.110], [y - 0.235, 0.06, 0.06]].map(([h, a, c]) => [h, a * kx, c * kz]), { e: 2.4 }), b.n(14, 8), b.n(4, 2), { col }, 0.8, 0.24);
  for (const l of [K.legL, K.legR]) { const foot = l.an.clone().addScaledVector(l.z, D.ank - 0.045), f = limb([l.hip.clone(), l.hip.clone().lerp(l.kn, 0.5), l.hip.clone().lerp(l.kn, 0.92), l.kn.clone().lerp(foot, 0.08), l.kn.clone().lerp(foot, 0.5), foot], [[0, q * 1.12, q * 1.28], [0.42, q * (to < 1 ? 1.12 : 0.84), q * (to < 1 ? 1.16 : 0.92)], [1, wide, wide * 1.14]], l.front, 10); b.part(slot, (u, v) => f(u, v * to), b.n(9, 5), b.n(to < 1 ? 4 : 8, 3), { col }, 0.42, 0.85 * to); }
}
const top = (b, K, slot, d = 0.006, o = {}, from = 0) => { const T = K.D.torso, R = rows(T, d, d, 0, 10); if (from) { R[0][1] += 0.010; R[0][2] += 0.010; R.unshift([T[0][0] - from, T[0][1] + d + 0.014 + from * 0.22, T[0][2] + d + 0.014 + from * 0.22]); }; b.part(slot, loftOf(K, b.near ? R : R.filter((_, i) => i % 2 === 0 || i === R.length - 1), { e: 2.3 }), b.n(16, 8), b.n(R.length + 1, 5), o, 0.8, 0.40 + from); };
// a strip of cloth lying on the chest or round the neck: the collar of a yukata, a tie, a lapel
const strip = (b, K, slot, P, r, col, nv = 6) => b.near && b.part(slot, limb(P.map(p => V(...p).applyMatrix4(K.chest)), [[0, ...r], [1, ...r]], V(0, 1, 0.4), nv), 5, nv, { col });
const lie = (K, z = 0) => (x, y) => { const T = K.D.torso, i = Math.max(0, Math.min(T.length - 2, T.findIndex((q, j) => j + 1 < T.length && T[j + 1][0] >= y))), f = (y - T[i][0]) / (T[i + 1][0] - T[i][0]), a = mix(T[i][1], T[i + 1][1], f), c = mix(T[i][2], T[i + 1][2], f); return [x, y, c * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) + z]; };

// ---------------------------------------------------------------- what they wear
const robe = (b, K, man) => {
  const D = K.D, k = D.shY / 1.255, w = man ? 1.18 : 1, s = (K.p.stride || 0), R = [[0.10, 0.146, 0.118 + 0.075 * s], [0.35, 0.140, 0.113 + 0.04 * s], [0.62, 0.142, 0.116], [0.82, 0.146, 0.118], [0.92, 0.134, 0.108], [1.02, 0.124, 0.100], [1.17, 0.139, 0.107], [1.225, 0.141, 0.098], [1.262, 0.128, 0.080], [1.290, 0.092, 0.066], [1.312, 0.064, 0.058]].map(([y, x, c]) => [y * k, x * w, c * w]);
  b.part(A, loftOf(K, b.near ? R : R.filter((_, i) => i !== 2 && i !== 5 && i !== 9), { e: 2.3 }), b.n(16, 8), b.n(12, 6), { sway: (u, v) => 0.006 * Math.max(0, 1 - v * 2.2) }, 0.84, 1.2);
  const Y = (y) => y * k, Z = w; for (const q of [1, -1]) strip(b, K, q > 0 ? 0 : A, [[0, Y(1.302), -0.080 * Z], [q * 0.054 * Z, Y(1.318), -0.040], [q * 0.060 * Z, Y(1.292), 0.034], [q * 0.028, Y(1.225), 0.102 * Z], [-q * 0.030, Y(1.140), 0.112 * Z]], [0.006, 0.018], [0xd8d4d8, 0xffffff]);
  if (man) { b.part(B, loftOf(K, [[Y(0.885), 0.150, 0.118], [Y(0.890), 0.158, 0.126], [Y(0.952), 0.153, 0.121], [Y(0.957), 0.144, 0.113]].map(([y, x, c]) => [y, x * 1.07, c * 1.07])), b.n(14, 7), 3); }
  else { b.part(B, loftOf(K, [[0.945, 0.128, 0.104], [0.950, 0.140, 0.116], [1.110, 0.143, 0.116], [1.118, 0.132, 0.104]].map(([y, x, c]) => [Y(y), x, c])), b.n(14, 7), 3); const c = V(0, Y(1.045), -0.128).applyMatrix4(K.chest), rot = new THREE.Matrix4().extractRotation(K.chest), P = (x, y, z) => V(x, y, z).applyMatrix4(rot).add(c); for (const q of [1, -1]) { b.part(B, loft([[0, 0.022, 0.014, 0.010], [0.060, 0.056, 0.036, 0.010], [0.118, 0.064, 0.026, -0.010], [0.136, 0.040, 0.006, -0.018]].map(([x, h, d, y]) => ({ c: P(q * x, y + 0.012, -0.018), x: P(0, h, 0).sub(c), z: P(0, 0, d).sub(c), e: 2.6 }))), b.n(8, 5), b.n(4, 2)); if (b.near) b.part(B, limb([P(q * 0.012, 0, -0.012), P(q * 0.040, -0.08, -0.030), P(q * 0.050, -0.155, -0.022)], [[0, 0.016, 0.006], [0.9, 0.034, 0.006], [1, 0.030, 0.003]], V(0, 0, -1), 3), 5, 3); } }
  // sleeves like bags
  for (const a of [K.armL, K.armR]) { const C = new THREE.CatmullRomCurve3([V(a.s * D.sh * 0.72, D.shY + 0.008, 0).applyMatrix4(K.chest), a.sh, a.el, a.wr.clone().addScaledVector(a.f, -0.035)], false, 'centripetal'), dn = V(0, -1, -0.30), Q = [], n = 6, big = man ? 0.115 : 0.140; for (let i = 0; i <= n; i++) { const t = i / n, p = C.getPoint(t), d = C.getTangent(t), q = dn.clone().addScaledVector(d, -dn.dot(d)).normalize(), x = V().crossVectors(d, q).normalize(), g = mix(0.066, big, S(0.12, 0.75, t)); Q.push({ c: p.addScaledVector(q, g - 0.056), x: x.multiplyScalar(mix(0.058, 0.040, t)), z: q.clone().multiplyScalar(g), e: 2.5 }); } b.part(A, loft(Q), b.n(10, 6), b.n(7, 3), { sway: (u, v) => 0.008 * v * v }, 0.55, 0.5); handOf(b, K, a); }
  calves(b, K, 0.80); shoesOf(b, K, FLESH, { bare: true });
};
const phoneOf = (b, K) => { const p = K.p.phone; if (p === undefined) return; const m = p ? K.armL.wr.clone().lerp(K.armR.wr, 0.5) : K.armR.wr.clone(), up = V(...(p ? [0, 1, 0.12] : [0, 0.75, 0.65])).transformDirection(K.chest), x = V(1, 0, 0).transformDirection(K.chest), z = V().crossVectors(x, up); m.addScaledVector(up, p ? 0.10 : 0.10).addScaledVector(z, p ? 0.02 : -0.01); const [w, h] = p ? [0.072, 0.036] : [0.036, 0.072]; b.part(0, loft([[-1, 0.9], [-0.96, 1], [0.96, 1], [1, 0.9]].map(([t, k]) => ({ c: m.clone().addScaledVector(up, t * h), x: x.clone().multiplyScalar(w * k), z: z.clone().multiplyScalar(0.006), e: 5 }))), 8, 3, { col: [0x23242c, 0x7f8aa0] }); };
const bagOf = (b, K, at, w, h, d, col) => { const c = K.at(V(...at)); b.part(0, loft([[0, 0.92, 0.4], [0.06, 1, 1], [0.92, 0.96, 0.9], [1, 0.9, 0.3]].map(([t, a, e]) => ({ c: c.clone().add(V(0, (t - 0.5) * h, 0)), x: V(d / 2 * e, 0, 0), z: V(0, 0, w / 2 * a), e: 3.6 }))), b.n(10, 6), 3, { col }); };
// from a hand that hangs down
const carry = (b, K, w, h, d, col) => { const a = [K.armR, K.armL].find(a => a.wr.y < a.el.y - 0.12); if (!a) return; const c = a.wr.clone().add(V(0, -0.10 - h / 2, 0)); b.part(0, loft([[0, 0.92, 0.4], [0.06, 1, 1], [0.92, 0.96, 0.9], [1, 0.9, 0.3]].map(([t, x, e]) => ({ c: c.clone().add(V(0, (t - 0.5) * h, 0)), x: V(d / 2 * e, 0, 0), z: V(0, 0, w / 2 * x), e: 3.6 }))), b.n(10, 6), 3, { col }); };
const LEATHER = [0x4a3230, 0x94685a], SNEAK = [0xb8b6b4, 0xf4f2ee], LOAF = [0x33272a, 0x7a6058], WHITEC = [0xc3cdd8, 0xffffff];
const WEAR = {
  yukataF: (b, K) => robe(b, K, false), yukataM: (b, K) => robe(b, K, true), kidYukata: (b, K) => robe(b, K, false),
  summerF: (b, K) => { calves(b, K, 0.28); shoesOf(b, K, SNEAK); skirtOf(b, K, B, 0.52, 0.055); top(b, K, A, 0.006); sleeves(b, K, A, 0.26, [1.35, 1.6, 1.6]); bagOf(b, K, [0.20, 0.80, -0.03], 0.24, 0.22, 0.08, LEATHER); },
  summerM: (b, K) => { shoesOf(b, K, SNEAK); trousersOf(b, K, B); top(b, K, A, 0.012, {}, 0.09); sleeves(b, K, A, 0.32, [1.5, 1.75, 1.75]); },
  officeF: (b, K) => { calves(b, K, 0.24, [0xc99c8c, 0xe8c9b8]); shoesOf(b, K, LOAF); skirtOf(b, K, A, 0.44, 0.0, { sway: 0 }); top(b, K, A, 0.014, {}, 0.07); sleeves(b, K, A, 0.96, [1.35, 1.35, 1.0]); const at = lie(K, 0.020); strip(b, K, 0, [at(0.034, 1.285), at(0.020, 1.21), at(0.0, 1.12)], [0.004, 0.018], WHITEC, 4); strip(b, K, 0, [at(-0.034, 1.285), at(-0.020, 1.21), at(0.0, 1.12)], [0.004, 0.018], WHITEC, 4); bagOf(b, K, [0.205, 0.86, -0.02], 0.26, 0.20, 0.09, LEATHER); },
  officeM: (b, K) => { shoesOf(b, K, LOAF); trousersOf(b, K, A); top(b, K, A, 0.020, {}, 0.13); sleeves(b, K, A, 0.96, [1.45, 1.35, 1.05]); const at = lie(K, 0.022); for (const s of [1, -1]) strip(b, K, 0, [at(s * 0.040, 1.40), at(s * 0.030, 1.32), at(s * 0.004, 1.19)], [0.004, 0.024], WHITEC, 4); const t = lie(K, 0.030); strip(b, K, B, [t(0, 1.392), t(0, 1.31), t(0, 1.19)], [0.004, 0.016], undefined, 4); carry(b, K, 0.34, 0.25, 0.08, LEATHER); },
  coatF: (b, K) => { calves(b, K, 0.30, DARK, 1.05); shoesOf(b, K, DARK, { high: 1 }); skirtOf(b, K, A, 0.50, 0.030, { sway: 0.006 }); top(b, K, A, 0.022, {}, 0.04); sleeves(b, K, A, 0.95, [1.6, 1.55, 1.35]); scarf(b, K); },
  coatM: (b, K) => { shoesOf(b, K, LOAF); trousersOf(b, K, 0, { col: DARK }); skirtOf(b, K, A, 0.42, 0.014, { sway: 0.004 }); top(b, K, A, 0.026, {}, 0.04); sleeves(b, K, A, 0.95, [1.6, 1.5, 1.3]); scarf(b, K); },
  schoolF: (b, K) => { calves(b, K, 0.14); calves(b, K, 0.66, DARK, 1.06); shoesOf(b, K, LOAF); skirtOf(b, K, A, 0.37, 0.035, { pleats: 24 }); top(b, K, 0, 0.006, { col: WHITEC }); sleeves(b, K, 0, 0.26, [1.35, 1.7, 1.75], WHITEC); const at = lie(K, 0.016); for (const s of [1, -1]) strip(b, K, B, [at(0, 1.232), at(s * 0.036, 1.246), at(s * 0.056, 1.212)], [0.008, 0.018], undefined, 3); bagOf(b, K, [0.195, 0.84, -0.03], 0.32, 0.23, 0.10, LEATHER); },
  schoolM: (b, K) => { shoesOf(b, K, LOAF); trousersOf(b, K, A, { over: 0.013 }); top(b, K, 0, 0.008, { col: WHITEC }); sleeves(b, K, 0, 0.32, [1.4, 1.75, 1.75], WHITEC); bagOf(b, K, [0.215, 0.86, -0.04], 0.34, 0.24, 0.10, DARK); },
  kidF: (b, K) => { calves(b, K, 0.18); shoesOf(b, K, SNEAK); skirtOf(b, K, A, 0.40, 0.070); top(b, K, A, 0.006); sleeves(b, K, A, 0.24, [1.4, 1.7, 1.7]); },
  kidM: (b, K) => { calves(b, K, 0.40); shoesOf(b, K, SNEAK); trousersOf(b, K, B, { to: 0.5, wide: 0.075 }); top(b, K, A, 0.010, {}, 0.08); sleeves(b, K, A, 0.32, [1.5, 1.8, 1.8]); },
  oldF: (b, K) => { calves(b, K, 0.42); shoesOf(b, K, LOAF); skirtOf(b, K, B, 0.60, 0.030, { sway: 0.004 }); top(b, K, A, 0.018, {}, 0.09); sleeves(b, K, A, 0.95, [1.5, 1.45, 1.1]); },
  oldM: (b, K) => { shoesOf(b, K, LOAF); trousersOf(b, K, B); top(b, K, A, 0.018, {}, 0.10); sleeves(b, K, A, 0.95, [1.5, 1.45, 1.1]); if (b.near) b.part(B, slices([[0.140, 0.092, -0.108, 0.090], [0.175, 0.098, -0.108, 0.092], [0.215, 0.068, -0.080, 0.066], [0.232, 0.0, -0.012, 0.004]], K.skull, 1.02), 12, 4); },
};
function scarf(b, K) { const D = K.D, c = V(0, D.neck + 0.006, 0.002).applyMatrix4(K.chest), x = V(1, 0, 0).transformDirection(K.chest), y = V(0, 1, 0).transformDirection(K.chest), z = V(0, 0, 1).transformDirection(K.chest), R = D.neckR * 1.55; b.part(B, (u, v) => { const t = u * TAU, p = v * TAU, r = R + Math.cos(p) * 0.026; return c.clone().addScaledVector(x, Math.cos(t) * r).addScaledVector(z, Math.sin(t) * r + 0.006).addScaledVector(y, Math.sin(p) * 0.036 + 0.006 * Math.sin(t)); }, b.n(12, 7), b.n(6, 4), { mid: c, soft: 0.5 }); if (b.near) b.part(B, limb([[0.03, -0.01, R + 0.02], [0.045, -0.10, 0.135], [0.050, -0.23, 0.135]].map(([a, h, d]) => c.clone().addScaledVector(x, a).addScaledVector(y, h).addScaledVector(z, d)), [[0, 0.030, 0.010], [1, 0.036, 0.006]], z, 3), 6, 3, { sway: (u, v) => 0.010 * v }); }

// ---------------------------------------------------------------- one cut of one person: the fine one and, behind it in the same lists, the plain one
function shape(who, pose, hair) {
  return once(`folk ${who} ${pose} ${hair}`, () => {
    const [D, k = 1, bow = 0] = BODY[who], girl = D !== HIM, slow = /^yukata|^old/.test(who) && pose === 'walk', list = DO[slow ? 'stroll' : pose](girl);
    const draw = (p, near) => { const q = { ...p, lean: (p.lean || 0) + bow }; if (bow) q.head = [(p.head?.[0] || 0) - bow * 0.8, p.head?.[1] || 0, 0]; const b = new Folk(near), K = bones(D, q); WEAR[who](b, K); headOf(b, K, hair); phoneOf(b, K); let lo = 1e9; for (let i = 1; i < b.P.length; i += 3) lo = Math.min(lo, b.P[i]); for (let i = 0; i < b.P.length; i += 3) { b.P[i] *= k; b.P[i + 1] = (b.P[i + 1] - lo + (p.air || 0)) * k; b.P[i + 2] *= k; } return b; };
    const G = list.map(p => { const b = draw(p, 1), c = draw(p, 0), n = b.P.length / 3, m = b.I.length + b.J.length; for (const e of 'PNOECLWT') b[e] = b[e].concat(c[e]); b.far = [...c.I, ...c.J].map(i => i + n); b.fine = m; return b; });
    const b = G[0], g = b.geometry(), n = b.P.length / 3; g.setAttribute('aPart', new THREE.Float32BufferAttribute(b.T, 3)); g.setIndex([...g.index.array, ...b.far]); const out = { g, F: G.length, fine: { start: 0, count: b.fine }, plain: { start: b.fine, count: b.far.length }, rate: (RATE[slow ? 'stroll' : pose] || 1) * (/^kid/.test(who) ? 1.25 : 1) };
    const h = out.line = new THREE.BufferGeometry(); for (const [k, v] of [['position', 'position'], ['normal', 'aOut'], ['color', 'aEdge'], ['aSway', 'aSway'], ['aPart', 'aPart']]) h.setAttribute(k, g.attributes[v]); h.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, g.userData.skin), 1)); h.boundingSphere = g.boundingSphere; if (G.length === 1) return out;
    for (const q of G) if (q.P.length !== b.P.length || q.I.some((v, i) => v !== b.I[i])) throw new Error(`folk: the drawings of ${who} ${pose} differ`);
    // the drawings lie in a texture: place, light and outline of every point, one row after another
    const w = 768, rows = Math.ceil(n * 3 / w), X = new Float32Array(w * rows * G.length * 4); G.forEach((q, f) => { for (let i = 0; i < n; i++) [q.P, q.N, q.O].forEach((s, j) => { const o = (f * rows * w + i * 3 + j) * 4; for (let e = 0; e < 3; e++) X[o + e] = s[i * 3 + e]; }); });
    out.tex = new THREE.DataTexture(X, w, rows * G.length, THREE.RGBAFormat, THREE.FloatType); out.tex.needsUpdate = true; out.w = w; out.rows = rows; const id = new THREE.Float32BufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1); g.setAttribute('aId', id); h.setAttribute('aId', id); return out;
  });
}
// ---------------------------------------------------------------- the paint: whose colour, which pattern; and how they come along
const HEAD = (F) => `attribute vec3 aPart; attribute vec4 iA, iB, iH; varying vec3 vPart; varying vec4 vA; varying vec3 vB, vH;
  ${F > 1 ? `attribute float aId; uniform highp sampler2D fkT; uniform vec2 fkS; uniform float fkR; vec3 fkAt(float f, float j) { int i = int(aId) * 3 + int(j), w = int(fkS.x); return texelFetch(fkT, ivec2(i % w, i / w + int(f) * int(fkS.y)), 0).xyz; }` : ''}
  // up and down a stretch of its own, turning round at the ends
  void walk_(inout vec3 p) { if (iB.w <= 0.0) return; float L = 10.4, d = mod(skT * iB.w + iH.w * 97.0, 2.0 * L), k = smoothstep(L - 0.45, L, d) - smoothstep(2.0 * L - 0.45, 2.0 * L, d), a = k * 3.14159, z = d < L ? d : 2.0 * L - d; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p.z += z - L * 0.5; }
  void veer_(inout vec3 n) { if (iB.w <= 0.0) return; float L = 10.4, d = mod(skT * iB.w + iH.w * 97.0, 2.0 * L), k = smoothstep(L - 0.45, L, d) - smoothstep(2.0 * L - 0.45, 2.0 * L, d), a = k * 3.14159; n.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * n.xz; }`;
const NOW = (F, j) => F > 1 ? ` float fkK = skT * fkR * (iB.w > 0.0 ? 1.0 : 0.8 + 0.5 * iH.w) + iH.w * 41.0, fkF = fract(fkK), fkA = mod(floor(fkK), ${F}.0), fkB = mod(fkA + 1.0, ${F}.0); ${F === 2 ? 'fkF = smoothstep(0.55, 1.0, fkF);' : ''} vec3 fkP = mix(fkAt(fkA, 0.0), fkAt(fkB, 0.0), fkF); ${j ? `objectNormal = normalize(mix(fkAt(fkA, ${j}.0), fkAt(fkB, ${j}.0), fkF) + 1e-5);` : ''} ` : '';
const PAINT = `if (vPart.x > 0.5) { vec3 c = vPart.x < 1.5 ? vA.rgb : vPart.x < 2.5 ? vB : vH; float lum = dot(c, vec3(0.3, 0.55, 0.15));
    if (vPart.x < 1.5 && vA.w > 0.5) { vec2 p = vPart.yz; float id = floor(vA.w + 0.5), k = 0.0, y = 0.0, e = length(fwidth(p)); vec3 c2 = lum > 0.42 ? c * 0.45 + vB * 0.12 : mix(c, vec3(0.92, 0.90, 0.94), 0.62);
      #define EDG(d, w) (1.0 - smoothstep((w) - e, (w) + e, d))
      if (id < 1.5) k = 0.8 * EDG(abs(fract(p.x / 0.030) - 0.5) * 0.030, 0.0050);
      else if (id < 2.5 || (id > 3.5 && id < 4.5)) { float s = id < 2.5 ? 0.105 : 0.21; vec2 g = p / s; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 q = floor(g), h = fract(sin(vec2(dot(q, vec2(12.7, 31.1)), dot(q, vec2(26.9, 18.3)))) * 437.5); vec2 d = (fract(g) - 0.5 - (h - 0.5) * 0.30) * s; float r = length(d), a = atan(d.y, d.x) + h.x * 6.0, R = s * (0.26 + 0.12 * h.y) * (0.66 + 0.34 * abs(cos(a * 2.5))); k = EDG(r, R) * (0.80 + 0.2 * h.x); y = EDG(r, R * 0.24); if (id > 3.0) k *= 1.0 - 0.35 * EDG(abs(r - R * 0.62), 0.004); }
      else if (id < 3.5) { vec2 g = vec2(p.x + p.y, p.x - p.y) / 0.085; vec2 d = abs(fract(g) - 0.5) * 0.085; k = 0.75 * max(EDG(0.0425 - max(d.x, d.y), 0.0045), EDG(length(d), 0.0085)); }
      else if (id < 5.5) { vec2 d = abs(fract(p / 0.075) - 0.5) * 2.0; k = 0.45 * step(0.5, d.x) + 0.45 * step(0.5, d.y); }
      else if (id < 6.5) k = 0.85 * EDG(abs(fract(p.y / 0.085) - 0.5) * 0.085, 0.020);
      else { vec2 g = p / 0.055; g.x += 0.5 * mod(floor(g.y), 2.0); k = 0.85 * EDG(length(fract(g) - 0.5) * 0.055, 0.0105); }
      k *= 1.0 - smoothstep(0.02, 0.06, e) * 0.5; c = mix(c, c2, k); c = mix(c, vec3(0.95, 0.70, 0.28), y); lum = dot(c, vec3(0.3, 0.55, 0.15)); }
    lit_ = c; own_ = c * mix(vec3(0.42, 0.40, 0.46), vec3(0.70, 0.72, 0.78), smoothstep(0.02, 0.75, lum)); }`;
const parts = (q) => { const u = q.F > 1 ? { fkT: { value: q.tex }, fkS: { value: new THREE.Vector2(q.w, q.rows) }, fkR: { value: q.rate } } : {}, key = q.F > 1 ? ' folk' + q.g.id : ' folk', program = 'folk' + q.F, h = HEAD(q.F), pass = ' vPart = aPart; vA = iA; vB = iB.rgb; vH = iH.rgb;', begin = q.F > 1 ? ' transformed = fkP;' : '';
  return q.paint ||= [SKIN(key, { program, uniforms: u, head: h, normal: NOW(q.F, 1) + ' veer_(objectNormal);', begin, vertex: ' walk_(transformed);' + pass, decl: '\nvarying vec3 vPart; varying vec4 vA; varying vec3 vB, vH;', colour: PAINT }),
    EDGE(key, { program, uniforms: u, head: h, normal: NOW(q.F, 2), begin, vertex: ' walk_(transformed);' + pass, line: 0.0042 }),
    once('folk depth' + key, () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { s.uniforms.skT = SKY.t; Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float skT;' + h).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + NOW(q.F, 0) + begin + ' walk_(transformed);' + pass); }; m.customProgramCacheKey = () => 'folk depth' + q.F; return m; })]; };

// ---------------------------------------------------------------- what they own: [cloth, second cloth, pattern]
const SCHEMES = {
  yukataF: [[0xf6ebe6, 0x9a3a62, 4], [0x3f63b4, 0xe4505e, 2], [0xf0a8bc, 0x7a4a9a, 2], [0xc4e2ea, 0x3f6fae, 3], [0x4a4488, 0xf2c860, 4], [0xf3e2a8, 0xc84a4a, 7], [0xc8404e, 0xf2e2c0, 2]], kidYukata: [[0xf7b0c0, 0xf5d25c, 4], [0xfaf0e6, 0xe2574c, 7], [0x6a9fe0, 0xf5c84c, 2], [0xf6d060, 0xd84a6a, 2]], yukataM: [[0x55648a, 0xd8cfbc, 1], [0x8fa2ae, 0x34384a, 0], [0x4a4e62, 0xa84040, 3], [0xcfc4ac, 0x4a4658, 1]],
  summerF: [[0xffffff, 0x6f9ed0, 0], [0xf6d873, 0xf4efe6, 0], [0xbcd8ee, 0xe9e2d6, 1], [0xf2b6b0, 0x4a5878, 7], [0x8fc7b4, 0xfaf4ea, 0], [0xfaf6ee, 0xd8707a, 6], [0xc9b4dc, 0x6c6488, 2]], summerM: [[0xf4f4f2, 0x54688c, 0], [0x6fa3c8, 0xd8c8a4, 6], [0xc9574a, 0x4c5468, 5], [0x5b8f7a, 0xe0d8c8, 0], [0x4c5c84, 0xb8a888, 0], [0xf0c870, 0x5a5650, 0], [0xdfe6ea, 0x8a7a68, 1]],
  officeF: [[0x5c6688, 0, 0], [0x9d98a8, 0, 0], [0xcbb79c, 0, 0], [0x3f465c, 0, 0]], officeM: [[0x56607c, 0xa8383c, 0], [0x8a8e98, 0x3a5a94, 0], [0x484b58, 0xc9a24c, 1], [0x9a8a76, 0x44607c, 0]],
  coatF: [[0xe8d8c0, 0xb84a4a, 0], [0x9c5058, 0xe8dcc8, 0], [0x6c7f9c, 0xf0ead8, 0], [0xc99a5c, 0x54607c, 0], [0xf0eae6, 0x8a9cc0, 0], [0x6c5c74, 0xe0b8b8, 0]], coatM: [[0x4a5264, 0x9cacbc, 0], [0x94805f, 0x3c4660, 0], [0x66785f, 0xc8a870, 0], [0x6c6c78, 0xb04a40, 5], [0x3c3c48, 0xd8d0c0, 0]],
  schoolF: [[0x3c4668, 0xd84a50, 0], [0x767a84, 0x3f62a8, 5], [0x6c4a48, 0xd8b050, 5]], schoolM: [[0x4a4e5c, 0, 0], [0x6c7080, 0, 0]],
  kidF: [[0xf7c948, 0, 0], [0xf08a9c, 0, 7], [0x9ad0e8, 0, 2]], kidM: [[0xe2574c, 0x3f5a8c, 6], [0x5fb0d8, 0xc8b490, 0], [0xf4f2ea, 0x4a7a5c, 6]], oldF: [[0xb8a0b4, 0x6c6478, 2], [0xc8bca4, 0x7c6c64, 0], [0x94a89c, 0x5c5a6a, 0]], oldM: [[0xb8ac94, 0x8c8478, 5], [0x8c9c8c, 0x6c6860, 0], [0xa49088, 0x54586a, 0]],
};
const HAIRC = [0x4a4348, 0x4a4348, 0x5a4238, 0x3c3a46, 0x7a5844], GREY = [0xd4d2d6, 0xb4b0b4];
const CAST = { town: ['summerF', 'summerM', 'officeM', 'officeF', 'summerM', 'summerF', 'schoolF', 'kidM', 'oldF', 'schoolM', 'oldM'], summer: ['summerF', 'summerM', 'kidF', 'summerF', 'kidM', 'summerM', 'oldF', 'schoolF', 'oldM', 'schoolM'], festival: ['yukataF', 'yukataM', 'yukataF', 'kidYukata', 'yukataF', 'summerM', 'yukataM', 'summerF', 'kidM', 'oldM'], office: ['officeM', 'officeF', 'officeM', 'officeM', 'officeF', 'summerF'], winter: ['coatF', 'coatM', 'coatF', 'coatM', 'coatM', 'coatF'], school: ['schoolF', 'schoolM', 'schoolF', 'schoolM'] };
const C3 = new THREE.Color(), rgb = (c) => { C3.set(c); return [C3.r, C3.g, C3.b]; };

// L: [{ x, y, z, ry, s, wide, who, pose, hair, a, b, print, tone, go, ph }]. Every cut is one draw and one for its outline: those near the
// line are the fine kind, those further on the plain kind, and who is which is settled anew as the line comes along (W). The wet
// ground shows the plain kind only: that is what comes back
function meshes(L, W, fine = 40) {
  const M = new Map(), all = [], wet = [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = V(0, 1, 0), DYN = THREE.DynamicDrawUsage; for (const p of L) { const k = [p.who, p.pose, p.hair].join(); if (!M.has(k)) M.set(k, []); M.get(k).push(p); }
  for (const P of M.values()) { const { who, pose, hair } = P[0], q = shape(who, pose, hair), [skin, edge, depth] = parts(q), n = P.length, D = [16, 4, 4, 4].map(k => new Float32Array(n * k));
    P.forEach((p, i) => { m4.compose(V(p.x, p.y, p.z), q4.setFromAxisAngle(up, p.ry), V(p.s * p.wide, p.s, p.s * p.wide)).toArray(D[0], i * 16); D[1].set([...rgb(p.a), p.print || 0], i * 4); D[2].set([...rgb(p.b), p.go || 0], i * 4); D[3].set([...rgb(p.tone), p.ph], i * 4); });
    const set = (still) => D.map((a, i) => new THREE.InstancedBufferAttribute(a.slice(), i ? 4 : 16).setUsage(still ? THREE.StaticDrawUsage : DYN)), ball = new THREE.Sphere(); { const g = new THREE.InstancedMesh(q.g, undefined, n); g.instanceMatrix.array.set(D[0]); g.computeBoundingSphere(); ball.copy(g.boundingSphere); ball.radius += P.some(p => p.go) ? 12 : 0.5; }
    const make = (g0, mat, name, A, range) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g0.attributes)) if (k !== 'aOut' && k !== 'aEdge') g.setAttribute(k, a); g.setIndex(g0.index); g.boundingSphere = g0.boundingSphere; if (range) g.drawRange = { ...range }; ['iA', 'iB', 'iH'].forEach((k, i) => g.setAttribute(k, A[i + 1])); const im = new THREE.InstancedMesh(g, mat, 0); im.instanceMatrix = A[0]; im.count = n; im.boundingSphere = ball.clone(); im.name = name; im.customDepthMaterial = depth; im.castShadow = false; all.push(im); return im; };
    const A = set(!W), a = make(q.g, skin, 'people', A, q.fine), o = make(q.line, edge, 'people outline', A); a.castShadow = a.receiveShadow = true;
    // (their shadow is the plain kind's)
    let was = null; a.onBeforeShadow = (r, s, c, d, g) => { if (g.drawRange.count === 0) return; was = g.drawRange; g.drawRange = q.plain; }; a.onAfterShadow = (r, s, c, d, g) => { if (was) { g.drawRange = was; was = null; } }; if (!W) continue;
    const B = set(false), f = make(q.g, skin, 'people far', B, q.plain), w = make(q.g, skin, 'people in the water', set(true), q.plain); w.userData.double = true; w.visible = false; wet.push(w); f.receiveShadow = true;
    const st = held({ near: '', far: '' }), put = (T, im, I) => { I.forEach((i, j) => T.forEach((t, e) => { const k = e ? 4 : 16; t.array.set(D[e].subarray(i * k, i * k + k), j * k); })); for (const t of T) t.needsUpdate = true; };
    W.each((b, dt, t, h) => { const N = [], R = []; P.forEach((p, i) => { const d = Math.hypot(p.x - h.x - 6, p.z - h.z - 6); if (d < (W.low ? fine * 0.6 : fine)) N.push(i); else if (d < 190) R.push(i); }); const kn = N.join(), kr = R.join(); if (st.near !== kn || a.count !== N.length) { st.near = kn; put(A, a, N); a.count = o.count = N.length; } if (st.far !== kr || f.count !== R.length) { st.far = kr; put(B, f, R); f.count = R.length; } });
  }
  return { all, wet };
}
const pick = (r, L) => L[Math.floor(r() * L.length) % L.length];
// (in turn, not by chance: two alike never stand side by side)
function dress(p, r, seen = {}) { const k = seen[p.who] = (seen[p.who] ?? Math.floor(r() * 8)) + 1, s = SCHEMES[p.who][k % SCHEMES[p.who].length], old = /^old/.test(p.who); p.hair ??= old ? (p.who === 'oldF' ? 'bun' : 'grey') : pick(r, HAIRS[p.who] || ['short', 'crop', 'short']); p.tone ??= pick(r, old ? GREY : HAIRC); p.a ??= s[0]; p.b ??= s[1]; p.print ??= s[2]; p.ph ??= r(); p.wide ??= 0.94 + 0.16 * r(); return p; }

export function person({ who = 'summerF', pose = 'stand', seed = 1, go = 0, ...o } = {}) { const g = new THREE.Group(), p = dress({ x: 0, y: 0, z: 0, ry: 0, s: 1, wide: 1, who, pose, go, ...o }, rng(seed * 37 + 5)); g.add(...meshes([p]).all); g.name = 'person'; return g; }

export function crowd(W, list, { seed = 1, y = 0, wear = 'town', do: does = null, hurry = false, fine = 40, cuts = 9 } = {}) {
  const r = rng(seed * 71 + 9), worn = {}, all = CAST[wear] || CAST.town, L = [], gap = (x, z) => W.gap ? W.gap(x, z) : 99, over = (x, z, t, s) => { for (let d = -11; d <= 11; d++) if (gap(x + Math.sin(t) * d * s, z + Math.cos(t) * d * s) < 2.6) return true; return false; };
  // so few cuts to a crowd: each is a draw of its own. The same cut comes in other cloth, other hair colour, taller and broader
  const cut = (who, pose) => { const { hair } = dress({ who, pose }, r); return { who, pose, hair }; }, n = Math.max(2, Math.min(cuts, Math.ceil(list.length / 3))), idle = does || (wear === 'festival' ? ['sky', 'talk', 'photo', 'point', 'sky', 'turn'] : ['talk', 'stand', 'phone', 'talk', 'turn']), off = Math.floor(r() * 3), still = Array.from({ length: n }, (_, i) => cut(all[(i + off) % all.length], idle[i % idle.length])), moving = Array.from({ length: Math.min(4, n) }, (_, i) => cut(all[(i * 2 + off) % all.length], hurry ? 'run' : 'walk'));
  for (const [x, z, t, w = 1, s = 1, own] of list) { const go = w > 0 && !over(x, z, t, s), K = pick(r, go ? moving : still), k = s * LIFE * (0.95 + 0.10 * r()), p = dress({ who: K.who, pose: K.pose, hair: K.hair, ...own, x, y, z, ry: t, s: k }, r, worn); p.go = go && SPEED[p.pose] ? SPEED[/^yukata|^old/.test(p.who) && p.pose === 'walk' ? 'stroll' : p.pose] * (0.85 + 0.3 * r()) : 0; L.push(p);
    // whoever talks has someone to talk to, if there is room
    if (p.pose === 'talk' && !own) { const d = 0.86 * k, X = x + Math.sin(t) * d, Z = z + Math.cos(t) * d; if (gap(X, Z) > 2.4 && !list.some(q => Math.hypot(q[0] - X, q[1] - Z) < 1.3)) { const o = still.find(q => q.pose === 'talk' && q.who !== p.who) || K; L.push(dress({ who: o.who, pose: 'talk', hair: o.hair, x: X, y, z: Z, ry: t + PI + (r() - 0.5) * 0.3, s: s * LIFE * (0.95 + 0.10 * r()) }, r, worn)); } } }
  const { all: M, wet } = meshes(L, W, fine); for (const m of M) W.add(m); wet.all = M; return wet;
}
