// The two trains of the last chapter (places/cars.js), and the minute they run window to window. While `look` lasts the walls and the
// benches of our own car are down in the floor, so that nothing stands between the camera, the line and the train beside us; that train
// comes up from behind, close and big (models/railcar.js), stays level with the line, and falls back again.
//   T = yield* carriage(W, trains(W, …), { look: [160, 167.4], swap: 164 })
//   T.near(o, { from, until })    somebody behind the pane of its door, as long as those beats last; as tall as everybody else in there
//   T.front(o, { from, until })   somebody of ours seen from behind, at the right edge of the picture; rides along with the camera. (Not on a
//                                 phone held upright: there the line needs that place)
// swap: the beat a post flies past the lens. What changes at that beat (who is in front, who is behind the glass) changes behind it.
// How it lies in the picture is said in SHOT, as shares of the picture, 0 0 the upper left corner; place and size follow from the camera.
import * as THREE from 'three';
import { held } from 'models/core.js';
import { flank, CAR } from 'models/railcar.js';
import { person } from 'places/folk.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { light } from 'places/lights.js';

// the light for it: a clear morning with haze in it, the sun high behind our left shoulder, so that it falls on the side of the train across from us and on whoever stands behind its glass
const [M, MF] = light.morning;
export const RIDE = [{ ...M, con: 1.26, exposure: 1.03, sat: 1.04, bloom: 0.36, sun: { colour: 0xfff0d2, k: 4.6, x: 26, z: -15, y: 31 }, sky: 0xb9c4ea, ground: 0x9a8c80, hemi: 0.86, air: 0xe6e2cc, top: 0x9db8dc, fog: [70, 420], film: { ...M.film, zen: 0x5f8cc4, mid: 0xa9c4d8, hor: 0xf2ecd8, lit: 0xfffaf0, sh: 0xb4bcd8, sunC: 0xffeccc, sunE: 0.5, cum: 0.5, high: 0.5, flare: 0.3 } }, { ...MF, shade: [0.94, 0.90, 1.08], shadeK: 0.8, lift: 0.16, cloud: 0, leak: 0.1, leakC: 0xfff2cc, rim: [1, 0.95, 0.88], rimK: 0.5 }];

// before that, seen from above: the sun still low, it comes through the panes and lies in long warm squares on both floors
export const YARD = [{ ...RIDE[0], exposure: 1.06, con: 1.30, sun: { colour: 0xffe6b8, k: 4.9, x: 26, z: -15, y: 15 }, sky: 0xaebbe6, ground: 0xa08a70, hemi: 0.80, air: 0xf0e4c4 }, { ...RIDE[1], leak: 0.14, leakC: 0xffe9b0 }];
// the same morning before it has any warmth: the crowded train at the beginning of the chapter. Grey, and only the way and the line have a colour
export const CROWD = [{ ...RIDE[0], exposure: 1.02, con: 1.24, sat: 0.92, sun: { colour: 0xf4efe6, k: 3.9, x: 26, z: -15, y: 21 }, sky: 0xb6c2d6, ground: 0x8c8a88, hemi: 0.92, air: 0xd2dae2, top: 0x8fa6c0, fog: [60, 360], film: { ...RIDE[0].film, zen: 0x6f8db0, mid: 0xa6bacd, hor: 0xdfe4e6, lit: 0xf2f3f2, sh: 0xa3aec0, sunC: 0xfff4e2, sunE: 0.3, cum: 0.3, high: 0.6, flare: 0 } }, { ...RIDE[1], shade: [0.93, 0.95, 1.05], shadeK: 0.7, leak: 0 }];

// x: the middle of their pane, top and foot: its upper and lower edge     back: whoever is seen from behind: x, the top of the head, where 1.7 m further down lies, how far from the lens, turned by
const SHOT = { wide: { x: 0.415, top: -0.012, foot: 0.562, back: { x: 0.905, head: 0.17, foot: 1.95, far: 7.5, turn: 0.50 } }, tall: { x: 0.37, top: 0.065, foot: 0.525, back: { x: 1.07, head: 0.41, foot: 1.42, far: 12, turn: 0.45 } } };
const RIGHT = 9.4, DOOR = 2, LEAF = 1, PANE = [0.64, 1.79], DOWN = 4.4, YELLOW = 0xe9bd16, ORANGE = 0xec7a1c, sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export function* carriage(W, build, { look = null, swap = null } = {}) {
  const T = yield* build; if (!look) return T; const [a, b] = look;
  // ours: down into the floor, and up again. (They go out of sight when they are down, and what cannot be seen nobody runs into: solids.js)
  const low = (t) => sm((t - a + 1.6) / 1.7) * (1 - sm((t - b) / 1.5)), walls = T.ours.map((o) => [o, o.position.y]), gone = (o) => { o.userData.off = true; o.visible = false; };      // (cars.js says before this what is there at all)
  W.each((t) => { const k = low(t); for (const [o, y] of walls) { o.position.y = y - DOWN * k - (o.userData.off ? 60 : 0); if (k > 0.985) gone(o); } if (t > a + 0.7) T.hers.forEach(gone); });
  // the small train we have seen so far ends where the big side begins: what lies behind its front edge, as the camera sees it, is cut off
  const EDGE = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e9); for (const o of T.hers) { let p = o; while (p && !W.clips.has(p)) p = p.parent; p ||= o; if (!(p.userData.clip ||= []).includes(EDGE)) p.userData.clip = [...p.userData.clip, EDGE]; W.clips.add(p); }
  // the camera of a beat: a ray through a point of the picture, and where it meets the side of the other train
  const ray = (t, tall) => { const c = poseAt(focusAt(t, tall), 0, t, tall), d = [0, 1, 2].map((i) => c.t[i] - c.p[i]), l = Math.hypot(...d), f = d.map((v) => v / l), h = Math.hypot(f[0], f[2]), r = [-f[2] / h, 0, f[0] / h], u = [-f[1] * f[0] / h, h, -f[1] * f[2] / h], k = Math.tan(c.fov * Math.PI / 360), A = tall ? 0.462 : 16 / 9; return { p: c.p, f, yaw: Math.atan2(f[0], f[2]), to: (x, y) => [0, 1, 2].map((i) => f[i] + r[i] * (2 * x - 1) * k * A + u[i] * (1 - 2 * y) * k) }; };
  const meet = (R, x, y, q, dx, dz) => { const v = R.to(x, y), nx = -dz, nz = dx, k = ((q.x - R.p[0]) * nx + (q.z - R.p[2]) * nz) / (v[0] * nx + v[2] * nz); return { u: (R.p[0] + v[0] * k - q.x) * dx + (R.p[2] + v[2] * k - q.z) * dz, y: R.p[1] + v[1] * k }; };
  // how big: once for a wide picture and once for a tall one, from the middle of the look
  const size = [false, true].map((tall) => { const S = SHOT[tall ? 'tall' : 'wide'], t = (a + b) / 2, R = ray(t, tall), q = T.at(T.sOf(t), RIGHT), dx = Math.sin(q.ry), dz = Math.cos(q.ry), hi = meet(R, S.x, S.top, q, dx, dz).y, lo = meet(R, S.x, S.foot, q, dx, dz).y, s = (hi - lo) / (PANE[1] - PANE[0]); return { s, y: lo - PANE[0] * s }; });
  const g = flank({ band: YELLOW }), z0 = [-7.35, -2.45, 2.45, 7.35][DOOR] + LEAF * (CAR.door / 4 + 0.010), cast = [], ours = []; W.add(g, 0, 0); g.traverse((o) => { o.frustumCulled = false; }); const st = held({ s: 0 });
  W.each((t, dt, _, h) => { const on = t > a - 1.8 && t < b + 1.4; g.visible = on; if (!on) EDGE.constant = 1e9; if (swap !== null) g.userData.band(t < swap ? YELLOW : ORANGE); const tall = innerHeight > innerWidth; for (const c of ours) c.o.visible = on && !tall && t > c.from && t < c.until; if (!on) return; const S = SHOT[tall ? 'tall' : 'wide'], z = size[+tall], R = ray(t, tall), s0 = T.sOf(t), q = T.at(s0, RIGHT), dx = Math.sin(q.ry), dz = Math.cos(q.ry);
    const out = Math.max(0, t - b + 1.3), u = meet(R, S.x + 0.012 * (164 - Math.min(t, b - 1.3)), (S.top + S.foot) / 2, q, dx, dz).u - z.s * z0 - 120 * (1 - sm((t - a + 1.8) / 2.6)) - 30 * out * out, w = 3 * out * out;
    g.position.set(q.x + dx * u - dz * w, z.y, q.z + dz * u + dx * w);
    { const f = u + CAR.long / 2 * z.s, ex = q.x + dx * f - R.p[0], ez = q.z + dz * f - R.p[2], k = (dx * ex + dz * ez) / (ex * ex + ez * ez); EDGE.normal.set(dx - k * ex, 0, dz - k * ez).normalize(); EDGE.constant = -(EDGE.normal.x * R.p[0] + EDGE.normal.z * R.p[2]); } g.rotation.y = q.ry; g.scale.setScalar(z.s); g.userData.run.value = t * 3.1; for (const c of cast) c.o.visible = t > c.from && t < c.until;
    for (const c of ours) { if (!c.o.visible) continue; const B = S.back, x = B.x + 0.42 * (1 - sm((t - a - 0.2) / 1.5)) + 0.42 * sm((t - b + 1.5) / 1.3), v = R.to(x, B.head), w2 = R.to(x, B.foot), k = B.far / Math.hypot(v[0], v[2]), k2 = B.far / Math.hypot(w2[0], w2[2]), y1 = R.p[1] + v[1] * k, y0 = R.p[1] + w2[1] * k2, e = (y1 - y0) / c.tall; c.o.scale.setScalar(e); c.o.position.set(R.p[0] + v[0] * k, y0 + 0.006 * Math.sin(t * 2.2) * e, R.p[2] + v[2] * k); c.o.rotation.y = R.yaw + B.turn; } });
  // who else rides in it: [who, pose, door, leaf, how deep in, along, turn]
  [['officeM', 'stand', 2, 1, 0.98, 0.34, 0.4], ['officeM', 'phone', 2, -1, 0.90, 0.02, 3.5], ['officeF', 'stand', 1, 1, 0.92, 0.1, 2.6], ['officeM', 'stand', 1, -1, 1.1, -0.1, 3.0], ['officeF', 'phone', 2, -1, 1.25, -1.4, 0.3], ['officeM', 'stand', 2, -1, 1.0, -2.1, 3.3], ['officeM', 'phone', 3, 1, 0.95, 0.0, 0.2], ['officeF', 'stand', 2, 1, 1.15, 1.5, 2.9]].forEach(([who, pose, d, l, deep, al, turn], i) => { const p = person({ who, pose, seed: i + 3 }); p.userData.big = true; g.userData.behind(p, d, l, deep, 0, al); p.rotation.y += turn; p.traverse((m) => { m.frustumCulled = false; m.castShadow = false; }); });
  T.near = (o, { from = -1e9, until = 1e9, deep = 0.26, size = 1.0, along = 0 } = {}) => { o.scale.setScalar(size); o.userData.big = true; g.userData.behind(o, DOOR, LEAF, deep, 0, along); o.traverse((m) => { m.frustumCulled = false; }); cast.push({ o, from, until }); return o; };
  T.front = (o, { from = -1e9, until = 1e9, tall = 1.68 } = {}) => { o.userData.big = true; W.add(o, 0, 0); o.traverse((m) => { m.frustumCulled = false; m.castShadow = false; }); ours.push({ o, from, until, tall }); return o; };
  // the post that goes past the lens, a dark column of riveted steel, its edges soft with speed. It ends where our floor begins, so that the way is never hidden. (Alone at its own depth: the picture's outlines and hazes, post.js, must not draw what is behind it on it)
  if (swap !== null) { const u = held({ x: { value: 9 }, cut: { value: 9 } }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, depthTest: true, depthFunc: THREE.AlwaysDepth, uniforms: { x: u.x, cut: u.cut }, vertexShader: 'varying vec2 p; uniform float x; void main() { p = position.xy; gl_Position = vec4(position.x * 1.25 + x, position.y, 0.0, 1.0); }', fragmentShader: `varying vec2 p; uniform float x, cut; void main() { float a = smoothstep(1.0, 0.86, abs(p.x)) * max(smoothstep(-0.470, -0.450, p.y), step(cut, p.x * 1.25 + x)); if (a < 0.02) discard; float s = abs(p.x), web = smoothstep(0.44, 0.40, s), edge = smoothstep(0.05, 0.0, abs(s - 0.42)); vec3 c = mix(vec3(0.235, 0.225, 0.255), vec3(0.085, 0.082, 0.110), smoothstep(-1.0, 0.9, p.x)); c *= mix(1.0, 0.62, web) * (1.0 - 0.5 * edge); c += vec3(0.30, 0.27, 0.22) * smoothstep(0.10, 0.0, abs(p.x + 0.80)); gl_FragColor = vec4(c, a); }` });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = 900; o.name = 'a post past the lens'; W.add(o, 0, 0); W.each((t) => { const d = (t - swap) / 0.30; o.visible = Math.abs(d) < 1; u.x.value = d * 2.4; u.cut.value = innerHeight > innerWidth ? 9 : 0.53; }); }
  return T;
}
