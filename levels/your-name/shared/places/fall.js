// The piece comes down: three pictures, cut on the beat. They are the pictures the whole story began with (ch1/level/fall.js):
// the last sun on a sea of cloud; the dark between two layers of it; and the one round lake, with the comet lying in it as a
// stroke of light. The first time one did not see it arrive. This time one does: it comes down on the lamps beside the water, and
// everything turns white.
//
//   yield* fall(W, { from, pierce, lake, hit, to })     beats. `from`, `pierce`, `lake`: where each of the three begins; at `hit` it is
//     there and the white starts, at `to` all is white and the picture is gone: the place itself takes over from the white. Keep
//     `hit` to `to` under half a second (PLAN.md 二, 0). No tap in it: the line is not in the picture. One to four seconds for each
//   ...fallKeys(from, pierce, lake, end)                its light, for the row of the place it is in; before and after it the
//     place's own light, a hundredth of a beat away
//
// All of it stands far over the place (OVER metres), so nothing of the place is in it, and it is there only from `from` to `to`.
// The camera goes there and comes back by itself (engine/camera.js TAKES).
import * as THREE from 'three';
import { glow, held, once, canvasTex, clamp, lerp, smooth } from 'models/core.js';
import { cloudSea, puffs, towers, cloudLamp, cloudLand, cloudRush } from '../engine/cloudsea.js';
import { nightLand } from '../engine/nightland.js';
import { SKY } from '../engine/skies.js';
import { TAKES } from '../engine/camera.js';
import { posAt } from '../engine/path.js';
import { spot, vale } from './vale.js';
import { MAP, homes, ground } from './itomori.js';
import { light } from './lights.js';
import { rng, wave, TAU } from './land.js';

const OVER = 6000, UP = 860, DAY = 560, NIGHT = -300, S2 = Math.SQRT1_2, RAD = Math.PI / 180;       // (UP, DAY, NIGHT as in the opening: how high over the land, the tops of the two seas)

// ---- the light of the three
const F0 = light.festival[0].film, HIGHUP = { ...light.cityNight[0], sun: { colour: 0x9fc4ff, k: 1.0, line: 3, x: 15.5, z: 29, y: 8 }, sky: 0x8ea0dc, ground: 0x5a5c86, hemi: 0.5, air: 0x4a4a78, exposure: 1.06, sat: 0.92, bloom: 0.6, fog: [1500, 5200] };
const SUNSEA = { ...HIGHUP, exposure: 0.98, film: { ...F0, zen: 0x183a7c, mid: 0x3f69ae, hor: 0xff9c5c, lit: 0xffbc88, sh: 0x5c4e7c, sunC: 0xffc888, sunE: 0.035, squeeze: 3.2, star: 0.25, cum: 0, high: 0.6, deck: 0, disc: 1, flare: 1, column: 0.7 } };
const BETWEEN = { ...HIGHUP, exposure: 1.0, air: 0xa87860, top: 0x1c2a44, film: { ...F0, zen: 0x16233a, mid: 0x4a4a5c, hor: 0xd8683c, lit: 0xf0a078, sh: 0x2a3246, sunC: 0xffac58, sunE: -0.014, squeeze: 5, star: 0.1, cum: 0, high: 0.15, deck: 0, disc: 1.2, flare: 0.3, column: 0 } };
const OVERLAKE = { ...HIGHUP, exposure: 1.0, air: 0x24405e, sun: { ...HIGHUP.sun, x: -10, z: 26, y: 24, k: 1.1 }, film: { ...F0, zen: 0x122438, mid: 0x1c3a58, hor: 0x35587a, lit: 0x86aace, sh: 0x263c58, squeeze: 1.4, sunE: 0.3, star: 0.9, cum: 0, high: 0.35, deck: 0 } };
export const fallKeys = (from, pierce, lake, end) => [[from, SUNSEA], [pierce - 0.01, SUNSEA], [pierce, BETWEEN], [lake - 0.01, BETWEEN], [lake, OVERLAKE], [end, OVERLAKE]].map(([b, L]) => [b, L, light.cityNight[1]]);

// ---- the camera in each of the three, at its beginning and at its end: metres into the picture, to the right, up; degrees up, to the
// right. The same places as in the opening; only over the lake it looks further to the right, to where the piece comes down
const EYES = { wide: [[[28, 0, 703, 3.6, 18.5], [38, 0, 622, -5, 16]], [[82, -6, 279, 5, 13], [106, -10, 190, 5, 13]], [[372, -83, -467, -26, 6], [400, -91, -490, -26, 5]]],
  tall: [[[28, 0, 703, 3.6, 30.5], [38, 0, 622, -5, 28]], [[82, -6, 279, 5, 25], [106, -10, 190, 5, 25]], [[-95, -80, -190, -28, 0.5], [-65, -84, -215, -28.5, 0.5]]] };
// and the piece: how high it is at the beginning and at the end; from that where, on its slanting way (as in the opening)
const FALLS = [[775, 540], [235, 40], [-490, -UP + 14]], along = (y, o = {}) => { const k = (1500 - y) / 2360; o.y = y; o.f = 640 + 220 * k; o.r = 560 - 358 * k; return o; };

const dotTex = () => once('falldot', () => canvasTex(32, 32, (g) => { const l = g.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, '#fff'); l.addColorStop(0.18, 'rgba(255,255,255,.75)'); l.addColorStop(0.45, 'rgba(255,255,255,.16)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 32, 32); }));
const points = (P, C, size, name) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), vertexColors: true, size, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.name = name; return o; };

export function* fall(W, { from, pierce, lake, hit, to }) {
  const s = posAt(from), at = (f, r) => [s.x + S2 * (f - r), s.z + S2 * (f + r)], y = (h) => OVER + h, sets = [[], [], []], any = [], add = W.add, cuts = [from, pierce, lake, to], part = (b) => b < pierce ? 0 : b < lake ? 1 : 2; let into = any;
  W.add = function (o, ...a) { into.push(o); return add.call(this, o, ...a); };
  TAKES.push({ from, to, pose(b, tall, o) {
    const i = part(b), u = (b - cuts[i]) / (cuts[i + 1] - cuts[i]), [A, B] = EYES[tall ? 'tall' : 'wide'][i], [f, r, h, p0, w0] = A.map((v, j) => lerp(v, B[j], u)), p = p0 * RAD, w = w0 * RAD, X = (f, h, r) => { const [x, z] = at(f, r); return [x, y(h), z]; };
    o.p = X(f, h, r); o.t = X(f + 20 * Math.cos(p) * Math.cos(w), h + 20 * Math.sin(p), r + 20 * Math.cos(p) * Math.sin(w)); o.fov = tall ? 72 : 52; o.far = 4600; } });

  // ---- one: the upper sea with the last sun on it
  into = sets[0]; const sun = cloudLamp(), day = cloudSea({ high: 44, big: 1.2, aloft: 1, haze: [500, 3600] }); W.add(day, 0, 0, { y: y(DAY) });
  const scraps = (n, seed, f0, f1, wide, y0, y1, s0, s1) => { const r = rng(seed), L = []; for (let i = 0; i < n; i++) { const f = lerp(f0, f1, r()), [x, z] = at(f, (r() - 0.5) * wide * (0.4 + f / f1)); L.push({ x, z, y: lerp(y(y0), y(y1), r()), size: lerp(s0, s1, r()), kind: Math.floor(r() * 8), turn: (r() - 0.5) * 0.5, flip: r() < 0.5 }); } return L; };
  yield;
  // ---- two: its underside, that the piece has drawn down into a point; under it the second sea, night already, open here and there over the lights of towns
  into = sets[1]; const under = cloudSea({ under: true, aloft: 1, high: 44, big: 1.2, thick: 8, haze: [500, 3600], lamp: sun }), thru = along(500), [tx, tz] = at(thru.f, thru.r), [ox, oz] = at(thru.f + 12, thru.r - 20); W.add(under, 0, 0, { y: y(DAY - 58) }); under.userData.lean.set(ox - tx, oz - tz);
  const wake = (() => { const r = rng(13); return puffs(Array.from({ length: 11 }, (_, i) => { const a = r() * TAU, d = 16 + 40 * Math.sqrt(r()), k = 1 - d / 60; return { x: tx + Math.cos(a) * d, y: y(DAY - 66 - 46 * k * r()), z: tz + Math.sin(a) * d, size: lerp(34, 78, r()), kind: 4 + (i % 4), turn: (r() - 0.5) * 1.4, flip: r() < 0.5, a: 0.8 }; }), { near: [22, 90], haze: [1800, 9000], lamp: sun, name: 'cloud drawn after it' }); })(); wake.userData.comet = 0; W.add(wake); yield;
  const towns = [[420, -320, 300, 0.9], [900, 60, 340, 1], [1250, 420, 320, 0.9], [1740, 870, 480, 1], [1750, 240, 400, 1], [1900, -480, 360, 0.9], [2500, 700, 460, 1], [3300, -200, 520, 0.9]].map(([f, r, R, k]) => [...at(f, r), R, k]);
  const night = cloudSea({ high: 30, big: 1.2, aloft: 1, gaps: 0.5, wide: 1.4, fill: [...at(320, -80), 130, 1.4], towns: towns.map(([a, b, R, k]) => [a, b, R, 0.8 * k]), haze: [700, 4000] }), lower = puffs(scraps(26, 5, 300, 760, 800, NIGHT - 95, NIGHT - 36, 60, 150).map((o) => ({ ...o, y: o.y - 0.4 * o.size })), { near: [22, 90], haze: [1800, 9000], glow: 0.1 }); lower.renderOrder = -5.5; night.userData.comet = lower.userData.comet = 0; W.add(night, 0, 0, { y: y(NIGHT) }); W.add(lower); W.add(nightLand(towns), 0, 0, { y: y(-UP + 60) });
  W.add(towers([[7200, 1500, 560, 0, 1], [6200, 3300, 620, 3, 0], [2350, -330, 760, 0, 1], [1900, 1950, 700, 3, 0], [4300, 1050, 380, 2, 1]].map(([f, r, tall, kind, flip]) => { const [x, z] = at(f, r); return { x, z, y: y(NIGHT - 40), tall, kind, flip }; }), { eye: at(80, 0), roof: y(DAY - 60) })); yield;      // (great towers between the two, as in the opening)
  // ---- three: the town as it stands on that evening round its lake, every window lit, thin cloud in the valleys round it
  into = sets[2]; const F = yield* spot(s.x, s.z, { s: -260, r: -760, up: UP - OVER }); yield* vale(W, F, { night: true, warm: true, span: [lake - 0.2, to], air: { clear: 780, reach: 460, most: 0.93, deep: 10, mist: 0.2, shade: 0.1 }, wat: { deep: 0x1d4a66, clear: 0.3, haze: [900, 2600, 0.35] } }); yield;
  { const P = [], C = [], q = rng(31), c = new THREE.Color(), put = (a, b, h, k) => { const o = F.rigid(a, b); P.push(o.x, h - F.y0, o.z); c.setHex([0xffb060, 0xffc27a, 0xffd9a0, 0xff9a4c][Math.floor(q() * 4)]).multiplyScalar(k); C.push(c.r, c.g, c.b); };
    for (const h of homes(false)) for (let i = 0; i < 3; i++) put(h.s + (q() - 0.5) * 16, h.r + (q() - 0.5) * 14, h.y + 6, 0.7 + 1.1 * q()); for (let a = MAP.lane.from; a < MAP.lane.to; a += 26) put(a, 8, ground(a, 8) + 9, 1.1); for (let i = 0; i < 90; i++) put(MAP.shrine.s + (q() - 0.5) * 70, -20 - q() * 46, ground(MAP.shrine.s, -40) + 8, 1.9);
    W.add(points(new Float32Array(P), new Float32Array(C), 24, 'lamps from above')); }
  const L = F.rigid(MAP.lake.s, MAP.lake.r), ringY = MAP.lake.y - F.y0 + 66, sinks = (x, z) => { const d = Math.hypot(x - L.x, z - L.z) + 190 * (wave(x, z, 0.006, 4) - 0.5) + 60 * (wave(x, z, 0.02, 9) - 0.5); return F.h(x, z) - 260 * smooth((d - 700) / 260); };
  const hem = cloudSea({ high: 15, big: 1.8, thin: 1, gaps: 0.5, thick: 16, hole: [L.x - 60, L.z - 130, 640, 1], haze: [170, 900], land: cloudLand(L.x, L.z, 2400, sinks, ringY) }); W.add(hem, L.x, L.z, { y: ringY });
  for (const o of sets[2]) o.traverse(q => { if (q.name === 'lamps from above' || q.name === 'far windows') q.renderOrder = -6; else if (q.name === 'the bluff') { q.material.color.set(0x4c4648); q.material.emissiveIntensity = 0; } }); yield;

  // ---- the piece: a white heart in red light, and the straight white way it has come; sparks come off it and stay behind
  into = any; const G = new THREE.Group(), heart = glow(0xffffff, 9, 1), halo = glow(0xff6a5a, 46, 0.85), wide = glow(0xff4a58, 170, 0.32); for (const o of [heart, halo, wide]) { o.material.fog = false; o.renderOrder = 8; G.add(o); } wide.material.depthTest = false; G.name = 'the piece'; W.add(G);
  const a = along(1500), z = along(-UP), [ax, az] = at(a.f, a.r), [bx, bz] = at(z.f, z.r), back = new THREE.Vector3(ax - bx, 1500 + UP, az - bz).normalize(), u = held({ t: { value: 0 }, dir: { value: back }, k: { value: 1 } });
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 60).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
    vertexShader: 'uniform vec3 dir; varying vec2 v; void main() { v = vec2(position.x * 2.0, position.y); vec4 w = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float l = position.y * 1500.0; w.xyz += dir * l; vec3 side = normalize(cross(dir, w.xyz - cameraPosition)); float far = length(w.xyz - cameraPosition); w.xyz += side * position.x * (3.0 + 0.012 * l + far * 0.010); vec3 v3 = w.xyz - cameraPosition; float d = length(v3); if (d > 400.0) w.xyz = cameraPosition + v3 * ((600.0 - 200.0 * exp((400.0 - d) / 200.0)) / d); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float t, k; varying vec2 v; float h(float x) { return fract(sin(x * 91.7) * 4375.5); } void main() { float a = abs(v.x), core = exp(-a * a * 22.0), skirt = exp(-a * a * 4.5), q = 1.0 - v.y, beads = 0.75 + 0.25 * h(floor(v.y * 160.0 + t * 26.0)); vec3 c = vec3(2.6, 2.3, 2.4) * core * beads * pow(q, 1.6) + vec3(1.9, 0.52, 0.55) * skirt * pow(q, 3.4) * 0.75 + vec3(0.35, 0.55, 1.1) * skirt * q * q * 0.35; gl_FragColor = vec4(c * smoothstep(1.0, 0.8, a) * k, 1.0); }' })); tail.frustumCulled = false; tail.renderOrder = 7; tail.name = 'its way'; W.add(tail);
  const N = 60, r = rng(8), SP = new Float32Array(N * 3), SK = new Float32Array(N * 3), D = Array.from({ length: N }, () => ({ at: r(), a: r() * TAU, v: 6 + r() * 14, k: r() })), chips = points(SP, SK, 4.4, 'chips'); chips.renderOrder = 7; W.add(chips);
  // the cloud it goes through on the first cut; and the white, that spreads from where it came down
  const inside = cloudRush(); W.add(inside);
  const white = held({ h: { value: 0 }, P: { value: new THREE.Vector2(0.5, 0.5) }, wide: { value: 1 } }), over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: white, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, -0.999, 1.0); }', fragmentShader: 'varying vec2 v; uniform float h, wide; uniform vec2 P; void main() { gl_FragColor = vec4(vec3(3.0), clamp(h * 1.6 - length((v - P) * vec2(max(wide, 1.0), 1.0 / min(wide, 1.0))) * (1.0 - h), 0.0, 1.0)); }' })); over.name = 'the light over everything'; over.frustumCulled = false; over.renderOrder = 61; over.userData.keep = true; W.add(over, 0, 0);
  delete W.add;

  const cam = held(new THREE.Vector3()), here = held(new THREE.Vector3()), dir = new THREE.Vector3(), v = new THREE.Vector3(), p = {}, show = (o, k) => { if (o.visible !== k) o.visible = k; };
  // (the seas draw what is more than 400 metres off less than 600 off, in its place in the picture: cloudsea.js. So must whatever goes in and out of them)
  const nearer = (d) => d > 400 ? (600 - 200 * Math.exp((400 - d) / 200)) / d : 1, high = (i, b) => { const [c, e] = FALLS[i]; return lerp(c, e, clamp((b - cuts[i]) / ((i > 1 ? hit : cuts[i + 1]) - cuts[i]))); };
  const st = held({ on: false }), c1 = held({ aspect: 1.78 });
  W.before((_, c) => { if (!st.on) return; c1.aspect = c.aspect; cam.copy(c.position); const k = nearer(here.distanceTo(cam)); G.position.copy(cam).addScaledVector(dir.copy(here).sub(cam), k); G.scale.setScalar(k); G.updateMatrixWorld(); W.sky.position.copy(cam); W.sky.updateMatrixWorld(); if (over.visible) { v.copy(here).project(c); white.P.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); white.wide.value = c.aspect; } });
  W.each((b, dt, t) => {
    const on = st.on = b >= from && b < to, i = part(b); sets.forEach((l, j) => { for (const o of l) show(o, on && i === j); }); for (const o of any) show(o, on); if (!on) return;
    // (the comet hangs whole over the lake, as it did in the opening: its red piece is the one that falls here)
    SKY.comet.value.set(1, 0, 0, 2.6); SKY.cHead.value.set(0.595, 0.195); { const l = 1.35 / Math.hypot(0.55, 0.83); SKY.cDir.value.set(0.55 * l, 0.83 * l); }
    const h = high(i, b), q = (b - cuts[i]) / (cuts[i + 1] - cuts[i]); along(h, p); const [x, zz] = at(p.f, p.r); here.set(x, y(h), zz); tail.position.copy(here); u.t.value = t;
    // where it goes into the upper sea the cloud is lit from within
    { const a = c1.aspect < 1 ? 80 : 0; hem.userData.hole.set(a ? L.x + S2 * a : L.x - 60, a ? L.z + S2 * a : L.z - 130, 640, 1); }      // (upright one stands further back: the cloud then lies over the woods in front of the town)
    sun.at.set(x, y(Math.min(h, DAY - 30)), zz); sun.reach = 120; sun.colour.setRGB(2.2, 1.0, 0.9).multiplyScalar(Math.exp(-(((h - DAY) / 70) ** 2)) + 0.35 * Math.exp(-(((h - DAY + 90) / 80) ** 2)));
    if (i === 1) SKY.roof.next = 0.1; under.userData.pull.set(tx, tz, 150, 70 - 8 * q); under.userData.light = 1; wake.userData.on = 1 - 0.5 * q; wake.position.y = -10 - 6 * q; night.userData.light = 0.2; lower.userData.light = 0.08;
    const near = Math.max(1, here.distanceTo(cam) / 420), end = i > 1 ? smooth((b - hit + 0.35) / 0.35) : 0; heart.scale.setScalar(7 * near * (1 + 3 * end)); halo.scale.setScalar(34 * near * (1 + 4 * end)); wide.scale.setScalar(110 * near * (1 + 3 * end)); wide.material.opacity = 0.22 + 0.55 * end;
    const g = 1 - smooth(Math.abs(b - pierce) / 0.34); inside.userData.on = g; show(inside, g > 0.003);
    const w = i > 1 ? smooth((b - hit) / (0.55 * (to - hit))) ** 1.6 : 0; white.h.value = w; show(over, w > 0.001);
    D.forEach((c, j) => { const age = q - lerp(-0.7, 1, c.at), life = 0.5 + 0.6 * c.k; if (age < 0 || age > life) { SP[j * 3 + 1] = -9e3; return; } const e = (1 - age / life) ** 1.5; SK[j * 3] = 2.6 * e; SK[j * 3 + 1] = 1.5 * e * e; SK[j * 3 + 2] = 1.1 * e ** 3; const [c0, c1] = FALLS[i], hh = lerp(c0, c1, q - age); along(hh, p); const [X, Z] = at(p.f, p.r); dir.set(X + Math.cos(c.a) * age * c.v, y(hh - 46 * age), Z + Math.sin(c.a) * age * c.v).sub(cam); dir.multiplyScalar(nearer(dir.length())).add(cam).toArray(SP, j * 3); }); chips.geometry.attributes.position.needsUpdate = chips.geometry.attributes.color.needsUpdate = true;
  });
}
