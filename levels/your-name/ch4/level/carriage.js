// The two trains of the last chapter (places/cars.js), and the minute they run window to window. While `look` lasts nothing is left of
// either small train but our floor and its near edge, so that nothing stands between the camera, the line and the train beside us; that one is
// close and big then (models/railcar.js): it comes up from behind, stays level with the line, and falls back again. A post flies past
// the lens when that begins and at `swap`: the picture changes behind it. It ends with the front of the other train, which goes through the
// picture from the left to the right: behind it our own car stands there again, and the city and the cherries beyond its windows.
//   T = yield* carriage(W, trains(W, …), { look: [159.5, 167.5], swap: 164 })
//   T.near(o, { from, until })    somebody behind the pane of its door, as long as those beats last; as tall as everybody else in there
//   T.front(o, { from, until })   somebody of ours seen from behind, at the right edge of the picture; rides along with the camera. (Not on a
//                                 phone held upright: there the line needs that place)
// swap: from this beat on we stand in her train and look at his: who is in front, who is behind the glass, the colour of the band.
// How it lies in the picture is said in SHOT, as shares of the picture, 0 0 the upper left corner; place and size follow from the camera.
import * as THREE from 'three';
import { held } from 'models/core.js';
import { flank, CAR } from 'models/railcar.js';
import { person } from 'places/folk.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { light } from 'places/lights.js';

// the light for it: a clear morning with haze in it, the sun high behind our left shoulder, so that it falls on the side of the train across from us and on whoever stands behind its glass
const [M, MF] = light.morning;
export const RIDE = [{ ...M, con: 1.30, exposure: 0.94, sat: 0.98, bloom: 0.36, sun: { colour: 0xffe6d6, k: 2.0, x: 26, z: -15, y: 17 }, sky: 0xaca6cc, ground: 0x8c8494, hemi: 0.80, air: 0xe6e2cc, top: 0x9db8dc, fog: [70, 420], film: { ...M.film, zen: 0x5f8cc4, mid: 0xa9c4d8, hor: 0xf2ecd8, lit: 0xfffaf0, sh: 0xb4bcd8, sunC: 0xffeccc, sunE: 0.5, cum: 0.5, high: 0.5, flare: 0.3 } }, { ...MF, shade: [0.90, 0.88, 1.10], shadeK: 0.85, lift: 0.16, cloud: 0, leak: 0.1, leakC: 0xfff2cc, rim: [1, 0.95, 0.88], rimK: 0.5 }];
// what an open car asks of a light that was made for the fields beside it: less sky in the shade, so that its floor goes blue under the patches of sun; under the whole sky it was all one pale grey
export const aboard = ([L, F]) => [{ ...L, con: 1.30, sat: 1.15, sun: { ...L.sun, colour: 0xffe8c0, k: 6.2 }, sky: 0x94b2f2, hemi: 0.62 }, { ...F, shade: [0.84, 0.90, 1.14], shadeK: 0.8, lift: 0.10 }];
// the last stretch, into her station: the same, and the sky of the avenue that comes next, already deep blue over the cherries
const [A, AF] = aboard(RIDE);
export const ARRIVE = [{ ...A, exposure: 1.05, air: 0xd3e4f6, top: 0x6aa4e0, fog: [90, 620], film: { ...A.film, zen: 0x2468c4, mid: 0x6cace8, hor: 0xe0ecf5, lit: 0xffffff, litK: 1.1, sh: 0x9db2dc, cum: 0.8, high: 0.3 } }, { ...AF, leak: 0.05 }];

// the same morning at half past seven: the crowded train at the beginning of the chapter. Deep blue in the shade, the far end of the car goes over into white, and from one side the first warm light lies on it
export const CROWD = [{ ...RIDE[0], exposure: 1.16, con: 1.34, sat: 1.14, bloom: 0.46, sun: { colour: 0xffdfae, k: 12, x: 26, z: -15, y: 10 }, sky: 0x7fb8e6, ground: 0x909090, hemi: 0.55, air: 0xcfeaf6, top: 0x8fb0c4, fog: [40, 320], film: { ...RIDE[0].film, zen: 0x5a93d2, mid: 0xa6cde8, hor: 0xfbeeda, lit: 0xfff8ec, sh: 0xaebfdc, sunC: 0xffeccb, sunE: 0.4, cum: 0.4, high: 0.6, flare: 0 } }, { ...RIDE[1], shade: [0.82, 0.99, 1.09], shadeK: 0.8, lift: 0.06, rim: [0.8, 1.0, 1.15], rimK: 1.6, leak: 0.38, leakC: 0xffc08a }];

// x: the middle of their pane, top and foot: its upper and lower edge     back: whoever is seen from behind: x, the top of the head, where 1.7 m further down lies, how far from the lens, turned by
const SHOT = { wide: { x: 0.415, top: -0.012, foot: 0.562, back: { x: 0.905, head: 0.17, foot: 1.95, far: 7.5, turn: 0.50 } }, tall: { x: 0.37, top: 0.065, foot: 0.525, back: { x: 1.07, head: 0.41, foot: 1.42, far: 12, turn: 0.45 } } };
// RIGHT: how far to the right of the middle of our car the big train's side stands: beyond the way (that reaches 4.6). NEARER: by so much it has come closer when our own car is back: before whoever holds on to a strap there
// FALL: how fast it falls back in the end, in metres of its own a beat
const RIGHT = 5.1, NEARER = 0.7, FALL = 13, DOOR = 2, LEAF = 1, FLY = 0.17, PANE = [0.64, 1.79], YELLOW = 0xe9bd16, ORANGE = 0xec7a1c, sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

export function* carriage(W, build, { look = null, swap = null } = {}) {
  const T = yield* build; if (!look) return T; const [a, b] = look;
  const gone = (o) => { o.userData.off = true; o.visible = false; };      // (cars.js says before this what is there at all; what cannot be seen nobody runs into: solids.js)
  // hidden once more right before the picture: every few pictures folk.js settles anew who is drawn how finely, and shows its people again (they flashed up, twelve times a second, in rows before the big train)
  // (our car comes back a little before the end, while the big train still hides all of it; the small one beside us does not come back: it has just gone)
  const away = (t) => { if (t < a) return; T.hers.forEach(gone); if (t < b - 0.75) T.ours.forEach(gone); }; W.each(away); W.before(() => away(W.st.beat));
  // the camera of a beat: a ray through a point of the picture, and where it meets the side of the other train
  const ray = (t, tall) => { const c = poseAt(focusAt(t, tall), 0, t, tall), d = [0, 1, 2].map((i) => c.t[i] - c.p[i]), l = Math.hypot(...d), f = d.map((v) => v / l), h = Math.hypot(f[0], f[2]), r = [-f[2] / h, 0, f[0] / h], u = [-f[1] * f[0] / h, h, -f[1] * f[2] / h], k = Math.tan(c.fov * Math.PI / 360), A = tall ? 0.462 : 16 / 9; return { p: c.p, f, yaw: Math.atan2(f[0], f[2]), to: (x, y) => [0, 1, 2].map((i) => f[i] + r[i] * (2 * x - 1) * k * A + u[i] * (1 - 2 * y) * k) }; };
  const meet = (R, x, y, q, dx, dz) => { const v = R.to(x, y), nx = -dz, nz = dx, k = ((q.x - R.p[0]) * nx + (q.z - R.p[2]) * nz) / (v[0] * nx + v[2] * nz); return { u: (R.p[0] + v[0] * k - q.x) * dx + (R.p[2] + v[2] * k - q.z) * dz, y: R.p[1] + v[1] * k }; };
  // how big: once for a wide picture and once for a tall one, from the middle of the look
  const size = [false, true].map((tall) => { const S = SHOT[tall ? 'tall' : 'wide'], t = (a + b) / 2, R = ray(t, tall), q = T.at(T.sOf(t), RIGHT), dx = Math.sin(q.ry), dz = Math.cos(q.ry), hi = meet(R, S.x, S.top, q, dx, dz).y, lo = meet(R, S.x, S.foot, q, dx, dz).y, s = (hi - lo) / (PANE[1] - PANE[0]); return { s, y: lo - PANE[0] * s }; });
  const g = flank({ band: YELLOW }), ahead = flank({ band: YELLOW }), pair = [g, ahead], z0 = [-7.35, -2.45, 2.45, 7.35][DOOR] + LEAF * (CAR.door / 4 + 0.010), cast = [], ours = []; ahead.position.z = CAR.long + 0.34; g.add(ahead); W.add(g, 0, 0); g.traverse((o) => { o.frustumCulled = false; }); 
  W.each((t) => { const on = t >= a && t < b, tall = innerHeight > innerWidth; g.visible = on; g.userData.off = !on; for (const c of ours) c.o.visible = on && !tall && t > c.from && t < c.until; if (!on) return; const S = SHOT[tall ? 'tall' : 'wide'], z = size[+tall], R = ray(t, tall), s0 = T.sOf(t), out = Math.max(0, t - b + 1.3), q = T.at(s0, RIGHT - NEARER * sm(out / 0.5)), dx = Math.sin(q.ry), dz = Math.cos(q.ry);
    // (first it still comes up, slower and slower; at the end it falls back, faster and faster, then at that speed)
    const come = Math.max(0, 1 - (t - a) / 1.5), u = meet(R, S.x + 0.012 * (164 - Math.min(t, b - 1.3)), (S.top + S.foot) / 2, q, dx, dz).u - z.s * (z0 + 21 * come * come + FALL * (Math.sqrt(out * out + 0.25) - 0.5));
    g.position.set(q.x + dx * u, z.y, q.z + dz * u); g.rotation.y = q.ry; g.scale.setScalar(z.s); const first = t > (swap ?? a + 2); ahead.userData.off = first; ahead.visible = !first; g.userData.first(first);      // (when it comes up one sees the car before this one; when it goes this one is the first)
    for (const f of pair) { if (swap !== null) f.userData.band(t < swap ? YELLOW : ORANGE); f.userData.run.value = t * 3.1; } for (const c of cast) c.o.visible = t > c.from && t < c.until;
    for (const c of ours) { if (!c.o.visible) continue; const B = S.back, x = B.x + 0.42 * (1 - sm((t - a - 0.2) / 1.5)) + 0.42 * sm((t - b + 1.5) / 1.3), v = R.to(x, B.head), w2 = R.to(x, B.foot), k = B.far / Math.hypot(v[0], v[2]), k2 = B.far / Math.hypot(w2[0], w2[2]), y1 = R.p[1] + v[1] * k, y0 = R.p[1] + w2[1] * k2, e = (y1 - y0) / c.tall; c.o.scale.setScalar(e); c.o.position.set(R.p[0] + v[0] * k, y0 + 0.006 * Math.sin(t * 2.2) * e, R.p[2] + v[2] * k); c.o.rotation.y = R.yaw + B.turn; } });
  // who else rides in it: [who, pose, door, leaf, how deep in, along, turn]. Only behind the doors: behind the windows people stand already, in the picture of the inside (railcar.js), and one would stand inside another
  [['officeM', 'phone', 2, -1, 0.90, 0.02, 3.5], ['officeF', 'stand', 1, 1, 0.92, 0.1, 2.6], ['officeM', 'stand', 1, -1, 1.1, -0.1, 3.0], ['officeM', 'phone', 3, 1, 0.95, 0.0, 0.2]].forEach(([who, pose, d, l, deep, al, turn], i) => { const p = person({ who, pose, seed: [3, 4, 5, 8][i] }); p.userData.big = true; g.userData.behind(p, d, l, deep, 0, al); p.rotation.y += turn; p.traverse((m) => { m.frustumCulled = false; m.castShadow = false; }); });
  T.near = (o, { from = -1e9, until = 1e9, deep = 0.26, size = 1.0, along = 0 } = {}) => { o.scale.setScalar(size); o.userData.big = true; g.userData.behind(o, DOOR, LEAF, deep, 0, along); o.traverse((m) => { m.frustumCulled = false; }); cast.push({ o, from, until }); return o; };
  T.front = (o, { from = -1e9, until = 1e9, tall = 1.68 } = {}) => { o.userData.big = true; W.add(o, 0, 0); o.traverse((m) => { m.frustumCulled = false; m.castShadow = false; }); ours.push({ o, from, until, tall }); return o; };
  // the posts that go past the lens, dark columns of riveted steel, their edges soft with speed. They end where our floor begins, so that the way is never hidden: `foot`, a height in the picture (1 its upper
  // edge, -1 its lower one). At the swap one reaches lower at the right, where somebody stands before us, along that one's outline and just as soft. (Alone at its own depth: the picture's outlines and hazes, post.js, must not draw what is behind it on it)
  { const POST = [[a, -0.58, 9], ...(swap === null ? [] : [[swap, -0.46, 0.50]])], u = held({ x: { value: 9 }, cut: { value: 9 }, foot: { value: -0.46 } }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, depthTest: true, depthFunc: THREE.AlwaysDepth, uniforms: { x: u.x, cut: u.cut, foot: u.foot }, vertexShader: 'varying vec2 p; uniform float x; void main() { p = position.xy; gl_Position = vec4(position.x * 1.25 + x, position.y, 0.0, 1.0); }', fragmentShader: `varying vec2 p; uniform float x, cut, foot; void main() { float a = smoothstep(1.0, 0.86, abs(p.x)) * max(smoothstep(foot - 0.01, foot + 0.01, p.y), smoothstep(-0.035, 0.035, p.x * 1.25 + x - cut + 0.13 * max(0.0, foot - p.y))); if (a < 0.02) discard; float s = abs(p.x), web = smoothstep(0.44, 0.40, s), edge = smoothstep(0.05, 0.0, abs(s - 0.42)); vec3 c = mix(vec3(0.165, 0.152, 0.170), vec3(0.052, 0.050, 0.070), smoothstep(-1.0, 0.9, p.x)); c *= mix(1.0, 0.62, web) * (1.0 - 0.5 * edge); c += vec3(0.30, 0.27, 0.22) * smoothstep(0.10, 0.0, abs(p.x + 0.80)); gl_FragColor = vec4(c, a); }` });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = 900; o.name = 'a post past the lens'; W.add(o, 0, 0); W.each((t) => { const p = POST.find(([at]) => Math.abs(t - at) < FLY); o.userData.off = !p; o.visible = !!p; u.x.value = p ? (t - p[0]) / FLY * 2.4 : 9; if (!p) return; u.foot.value = p[1]; u.cut.value = innerHeight > innerWidth ? 9 : p[2]; }); }
  return T;
}
