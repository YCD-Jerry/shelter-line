// The comet, and what it does.
//
//   comet(W, { come, split, hit, gone, head: [0.50, 0.30], drift: [-0.06, -0.03], dir: [0.62, 0.78], size: 1 })
//     come   the beat it is first seen     split  it comes apart, and the red piece starts down (leave out: it stays whole)
//     hit    the piece strikes             gone   what is left of it fades (leave out: it stays to the end of the place)
//     head   where its head stands: radians round from +x toward +z (0.79 is the middle of the picture, more is further right),
//            and up. drift: how far it goes in that time, to the right and up (it goes the way its head points)
//     dir    which way the tail goes from the head, right and up; it bows over to the right (or left, if it goes left)
//     size   1 fills the sky, 0.25 is the thin small one beside the moon
//     to     where the red piece comes down: (beat) => [x, y, z] in the world, or null where nobody sees the ground it goes to. It is
//            always F.rigid(MAP.second.s, MAP.second.r) of the one Itomori: the town. The piece then goes from the comet to over that place,
//            seen from wherever the camera is, bigger the nearer; never behind a hill. Left out: it hangs beside the comet
//     over   how high over that place it still stands at the hit, in radians (0.06; give the place the height of the hills behind it as seen from the way)
//   falling(W, { from, hit, to, over, start, curve })   the same for a comet of your own (SKY.cHead and SKY.comet.y are yours)
//   moon(W, { come, gone, head: [az, el], size })    a moon a few days old
//   Any sky with a film in its light shows it (all in lights.js do), and water, glass and clouds take its light.
//
//   yield* drown(W, b0, b1, { hit, town })        what the piece does to the town: it comes down into the lake, the water gets
//     up and takes the shore, the lights go out house by house, and in three beats there is only water with lanterns on it.
//     town: what `yield* town(...)` gave back. b0, b1: the same stretch. Give it at least three beats after the hit, and
//     no tap in the first two: nobody can read a way then
import * as THREE from 'three';
import { tween, ease, held, mesh, glow, clamp } from 'models/core.js';
import { own, midline, ring, rng, smooth, K, PI, TAU } from './land.js';
import { SKY, SKY_GLSL, skyUniforms } from '../engine/skies.js';
import { LOOK, useWipe } from '../engine/look.js';
import { motes } from './air.js';
import { HOMES } from './town.js';

const AWAY = 1.06;                                              // so many steps before the hit the sky lets go of the piece
const HEAD = [0.50, 0.30], DRIFT = [-0.06, -0.03];
// where the piece stands when the sky lets go of it: the same sum as in skies.js (skComet)
const pieceAt = (head, drift, y = 1, z = 1) => [head[0] + drift[0] + (0.085 * y + 0.10 * z) / Math.cos(head[1]), head[1] + drift[1] - 0.012 * y - 0.13 * z - 0.12 * z * z];
// The piece on its way: at `from` where it broke off, at `hit` over the place it goes to. `to`: (beat) => [x, y, z] or null, or a list
// [[beat, [x, y, z]], ...] if the ground is laid down anew from place to place (each counts from its beat on; it may be filled later).
// Right under it, where it comes at us from above, a direction instead of a place: [radians round, radians up]
export function falling(W, { from, hit, to, over = 0.06, start = [0.085, -0.012], curve = 1.6, grow = 2.6 }) {
  const st = held({ on: false, b: 0 }), v = new THREE.Vector3(), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const list = (b) => { let i = -1; to.forEach((q, j) => { if (q[0] <= b && (i < 0 || q[0] >= to[i][0])) i = j; }); return i < 0 ? null : to[i][1]; }, goal = typeof to === 'function' ? to : list;
  const look = (b, cam) => { const q = goal(b); if (!q) return null; if (q.length === 2) return [...q]; v.set(...q).sub(cam.position); return [Math.atan2(v.z, v.x), Math.max(0, Math.atan2(v.y, Math.hypot(v.x, v.z))) + over]; };
  W.each((b) => { st.b = b; });
  W.before((_, cam) => { const b = st.b, P = SKY.cPiece.value, C = SKY.comet.value; if (C.x < 0.001 || C.y < 0.001 || b < from || b > hit + 2) { if (st.on) { st.on = false; P.w = 0; } return; }
    // (from one laying-out to the next it is carried over in two beats)
    const c = look(b, cam); if (!c) { P.w = 0; return; } const e = look(b - 2, cam); if (e) { let k = 0; for (let i = 0; i < 4; i++) { const q = look(b - 2 + (i + 0.5) / 2, cam); k += Math.abs(turn(q[0] - c[0])) < 1e-4 ? 0.25 : 0; } k = k * k * (3 - 2 * k); c[0] = e[0] + turn(c[0] - e[0]) * k; c[1] = e[1] + (c[1] - e[1]) * k; }
    st.on = true; const h = SKY.cHead.value, l = SKY.cDir.value.length(), u = clamp((b - from) / (hit - from)), k = u ** curve, a0 = h.x + start[0] * l * C.y / Math.cos(h.y), e0 = h.y + start[1] * l * C.y;
    P.set(a0 + turn(c[0] - a0) * k, e0 + (c[1] - e0) * u ** (curve * 2), 1 + grow * k, 1);
    // (a phone held upright sees only a narrow strip of sky: if the piece would stand a little outside, it stands at the edge of the picture)
    if (cam.aspect < 1) { cam.getWorldDirection(v); const w = 0.74 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), d = turn(P.x - Math.atan2(v.z, v.x)), o = Math.abs(d) - w; if (o > 0) P.x -= Math.sign(d) * o * (1 - smooth((o - 0.8) / 0.4)); } });
}
export function comet(W, { come, split = 1e9, hit = 1e9, gone = 1e9, head = HEAD, drift = DRIFT, dir = [0.62, 0.78], size = 1, to = null, over = 0.06 } = {}) {
  if (typeof drift === 'number') drift = [drift, 0];
  const off = hit - AWAY * K, span = (Math.min(hit, gone, come + 20 * K) - AWAY * K) - come, end = gone + 1.1 * K, l = size / Math.hypot(...dir); const own1 = held({ on: false }); if (to) falling(W, { from: split, hit: off, to, over });
  W.each((b) => { const c = SKY.comet.value; if (b < come - 0.2 * K || b > end) { if (own1.on) { own1.on = false; c.set(0, 0, 0, 1); } return; } own1.on = true;
    const S = smooth((b - split) / (3 * K)), F = clamp((b - split - 1.5 * K) / Math.max(0.1, off - split - 1.5 * K)), go = clamp((b - come) / span, 0, 1.3);
    c.set(smooth((b - come) / (1.5 * K)) * (1 - smooth((b - gone) / (1.1 * K))), S * (1 - smooth((b - off) / 0.04)), F * (0.35 + 0.65 * F), 1.7 + 0.9 * smooth((b - come) / (10 * K))); SKY.cHead.value.set(head[0] + drift[0] * go, head[1] + drift[1] * go); SKY.cDir.value.set(dir[0] * l, dir[1] * l); });
}
export function moon(W, { come = -1e9, gone = 1e9, head = [1.15, 0.24], size = 0.022 } = {}) {
  const st = held({ on: false });
  W.each((b) => { const m = SKY.moon.value; if (b < come || b > gone + 1.5 * K) { if (st.on) { st.on = false; m.w = 0; } return; } st.on = true; m.set(head[0], head[1], size, smooth((b - come) / (1.5 * K)) * (1 - smooth((b - gone) / (1.5 * K)))); });
}

const placeOf = (o) => { while (o && o.userData.place === undefined) o = o.parent; return o ? o.userData.place : -1; };
// (laid out on a clock whose hit is at 156)
export function* drown(world, b0, b1, { hit, town, head = HEAD, drift = DRIFT }) {
  if (typeof drift === 'number') drift = [drift, 0];
  const O = own(world, b0, b1, 156 - (hit - b0) / K), { W } = O, L0 = midline(b0, b1, { w: 4 }), L = { bank: (b, r) => L0.bank(O.t(b), r) }, { K: C0, wat: lake, RL } = town, OUT = town.OUT.map(([b, ...q]) => [O.u(b), ...q]), [AZ, EL] = pieceAt(head, drift);
  // its last stretch is not in the sky any more: a streak that comes down over the hills into the water
  const c1 = L.bank(154, -4), top = new THREE.Vector3(c1.x + Math.cos(AZ) * 230, 14 + 230 * Math.tan(EL), c1.z + Math.sin(AZ) * 230)       // (where the sky let go of it: sky.js, at 154.94)
    , low = new THREE.Vector3(C0.x, -10, C0.z), D = low.clone().sub(top), sg = new THREE.CylinderGeometry(4.2, 0.6, 1, 14, 1, true).translate(0, 0.5, 0), streak = mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h; void main() { h = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float h; void main() { float k = pow(1.0 - h, 1.8); gl_FragColor = vec4(mix(vec3(2.4, 0.42, 0.16), vec3(3.2, 2.1, 1.3), k * k) * k, k); }' }), 0, 0, 0, false); streak.name = 'the piece that falls'; streak.frustumCulled = false; streak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().negate().normalize()); W.add(streak, 0, 0); streak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().negate().normalize());
  const core = glow(0xffa070, 46, 1); core.name = 'the piece that falls'; core.material.fog = false; W.add(core, 0, 0); W.each((b) => { const t = (b - 154.94) / 1.06, on = t > 0 && t < 1.02; streak.visible = core.visible = on; if (!on) return; const e = t * t * 0.55 + t * 0.45; core.position.copy(top).addScaledVector(D, e); streak.position.copy(core.position); streak.scale.set(1, D.length() * Math.min(0.75, e + 0.36), 1); });
  // ---- 156: it falls. Light over the water, a ring that runs across the lake, a pillar; no tap, no drum
  const flash = glow(0x4f86ff, 150, 1), white = glow(0xffffff, 60, 1); for (const g of [flash, white]) { g.name = 'the fall'; g.material.opacity = 0; g.material.fog = false; W.add(g, C0.x, C0.z, { y: 2 }); } const o = ring(W, C0.x, C0.z, { R: RL * 1.6, colour: 0xbfe0ff, power: 1.6, y: -10.4, secs: 3.4 }), o2 = ring(W, C0.x, C0.z, { R: RL * 2.6, colour: 0xff9a7c, power: 0.9, y: -9, secs: 4 }); W.at(156, () => { o.go(); tween(0.4, () => {}); tween(0.01, () => o2.go(), 0.5); tween(2.6, t => { const k = Math.min(1, t * 14) * (1 - t) ** 2; flash.material.opacity = 0.9 * k; white.material.opacity = k * k; flash.scale.setScalar(120 + 260 * ease.out(t)); white.scale.setScalar(40 + 90 * ease.out(t)); });});
  // the water gets up: a wall of it runs out over the lake and breaks on the shore under the houses, and where it came
  // from a pillar of light stands on a glow that does not go out
  { const V = 'varying vec3 vP; varying vec2 vU; uniform sampler2D skN; uniform float skT; void main() { vec3 p = position; float a = uv.x * 5.0, n = texture2D(skN, vec2(a, skT * 0.02)).r, m = texture2D(skN, vec2(a * 3.0, 0.3 + skT * 0.05)).g; p.y *= 0.55 + 0.55 * n + 0.22 * m; p.xz *= 1.0 + 0.07 * (n - 0.5) + 0.03 * p.y * (m - 0.4); vP = (modelMatrix * vec4(p, 1.0)).xyz; vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }', prof = [[0.80, 0], [0.90, 0.18], [0.955, 0.5], [0.985, 0.86], [1.0, 1.0], [1.012, 0.93], [1.006, 0.72], [1.012, 0.36], [1.03, 0]].map(p => new THREE.Vector2(...p)), k = held(new THREE.Vector2(0, 0));
    const wall = mesh(new THREE.LatheGeometry(prof, 260), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...skyUniforms(), k: { value: k } }, vertexShader: V, fragmentShader: 'varying vec3 vP; varying vec2 vU; uniform vec2 k;' + SKY_GLSL + 'void main() { float a = vU.x * 40.0, n = texture2D(skN, vec2(a * 0.11, vU.y * 0.7 - skT * 0.1)).r * 0.6 + texture2D(skN, vec2(a * 0.5, vU.y * 1.6 - skT * 0.2)).b * 0.4, crest = 1.0 - abs(vU.y - 0.5) * 2.0, run = texture2D(skN, vec2(a * 1.6, vU.y * 0.35 + skT * 0.25)).g, spray = texture2D(skN, vec2(a * 2.6, vU.y * 5.0 - skT * 0.6)).b, foam = smoothstep(0.50, 0.95, crest * 0.95 + 0.55 * (run - 0.5) + 0.3 * (n - 0.5)); vec3 c = mix(vec3(0.02, 0.07, 0.22), vec3(0.05, 0.34, 0.62), smoothstep(0.1, 0.9, crest)) * (0.75 + 0.5 * run); c = mix(c, vec3(0.62, 0.80, 1.05), foam * 0.85) + vec3(0.30, 0.20, 0.18) * k.y; float torn = smoothstep(0.80, 0.98, crest) * smoothstep(0.62, 0.40, spray); gl_FragColor = vec4(c, k.x * (0.72 + 0.28 * foam) * (1.0 - 0.85 * torn) * smoothstep(0.0, 0.40, vU.y + 0.5 * (run - 0.55)) * smoothstep(1.0, 0.62, vU.y + 0.6 * (run - 0.45))); }' }), 0, 0, 0, false); wall.name = 'the water gets up'; wall.frustumCulled = false; wall.renderOrder = 4; W.add(wall, C0.x, C0.z, { y: -10.6 });
    const beam = mesh(new THREE.CylinderGeometry(1, 1.5, 1, 24, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: k } }, vertexShader: 'varying vec3 vN, vE; varying float h; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * vec3(normal.x, 0.0, normal.z); vE = -p.xyz; h = position.y; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vE; varying float h; uniform vec2 k; void main() { float f = abs(dot(normalize(vN + 1e-4), normalize(vE))); gl_FragColor = vec4(mix(vec3(0.35, 0.7, 1.6), vec3(1.3, 1.4, 1.6), f * f) * pow(max(0.0, 1.0 - h), 1.5) * f * f * k.y, 1.0); }' }), 0, 0, 0, false); beam.name = 'the water gets up'; beam.frustumCulled = false; W.add(beam, C0.x, C0.z, { y: -10.6 });
    const wash = [150, 152.5, 155, 157.5].flatMap(b => [-4, 9].map(s => { const q = L.bank(b, s); return W.lamp(q.x, q.z, { colour: 0x9cc8ff, reach: 17, k: 2.2 }); })); W.at(156, () => { for (const l of wash) if (l.st) { l.light(0.12); tween(2.2, t => { l.st.k = (1 - t) ** 1.6; }, 0.15); } });
    for (const [b, c, p] of [[157.2, 0xaad4ff, 1.0], [158.4, 0x86b8ff, 0.7]]) { const rr = ring(W, C0.x, C0.z, { R: RL * 1.4, colour: c, power: p, y: -10.4, secs: 2.6 }); W.at(b, () => rr.go()); }
    const ember = glow(0xff7a48, 40, 1); ember.name = 'the fall'; ember.material.fog = false; ember.material.opacity = 0; W.add(ember, C0.x, C0.z, { y: -7 });
    W.each((b, dt, t) => { const u = (b - 156.05) / 2.3, on = u > 0 && b < 161.5; wall.visible = beam.visible = ember.visible = on; if (!on) return; const q = clamp(u), R = 5 + (RL * 0.98 - 5) * (1 - (1 - q) ** 1.7); wall.scale.set(R, 1.5 + 7.5 * Math.sin(PI * Math.min(1, 0.12 + 0.8 * q)) ** 0.8, R); k.x = smooth(u / 0.08) * (1 - smooth((u - 0.94) / 0.22)); k.y = smooth(u / 0.05) * (1 - smooth((u - 0.06) / 0.55)); beam.scale.set(2 + 3.5 * ease.out(q), 110, 2 + 3.5 * ease.out(q)); ember.material.opacity = 0.75 * smooth(u / 0.2) * (0.9 + 0.1 * Math.sin(t * 7)) * (1 - 0.35 * q); }); }
  // and then the town goes dark: from the water's far end toward us, lantern by lantern, windows last. The sky does not change
  W.each((b) => { if (b < 156.4 || b > 163) { if (b > 139 && b < 163) for (const m of HOMES) m.emissiveIntensity = 1.5; return; }
    for (const [at, o, n] of OUT) { const k = 1 - clamp((b - 156.9 - 1.9 * clamp((158 - at) / 20)) / 0.5); if (n) o.value = Math.min(o.value, n * k); else if (o.st) o.st.k = Math.min(o.st.k, k); else o.opacity = Math.min(o.opacity, 0.75 * k); }
    const k = 1 - smooth((b - 158.3) / 0.25); for (const m of HOMES) m.emissiveIntensity = 1.5 * k; });
  // the water comes over the shore and takes everything that stood there. What the morning finds is a slope and a lake
  // and does not stop at the shore: the land goes under it, road and slopes and woods, until there is only water, and the sky in it
  { let all = null; const st = held({ down: 0 }); W.each((b) => { const e = b > 158.2 && b < 163 ? smooth((b - 158.25) / 1.3) : 0; if (e === st.down) return; st.down = e; if (!all) { const i = lake.userData.place; all = W.root.children.filter(o => o.userData.place === i && o !== lake && !/comet|sky|fall/.test(o.name)).map(o => [o, o.position.y]); } for (const [o, y] of all) o.position.y = y - 24 * e * e; lake.position.y = -10.6 + 10.55 * Math.min(1, e * 1.5); }); }
  // what is left of the town: its lanterns, still lit, adrift on the water
  { const q = rng(77), box = new THREE.BoxGeometry(0.62, 0.8, 0.62), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.92, 0.36) }), wood = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.9 }), g = held(new THREE.Vector3(0, 0, 0)), A = []; const drift = new THREE.Group(); drift.name = 'lanterns left after the fall';
    for (let i = 0; i < 30; i++) { const b = 157.6 + q() * 7, s = (q() < 0.5 ? -1 : 1) * (3.4 + 26 * q() ** 1.4), p = L.bank(Math.min(b, 159.9), s), x = p.x + Math.max(0, b - 159.9) * 5.09, z = p.z + Math.max(0, b - 159.9) * 5.09, k = 0.8 + 0.5 * q(); A.push([x, z, k, q() * TAU]); }
    const im = (geo, m, y) => { const o = new THREE.InstancedMesh(geo, m, A.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); A.forEach(([x, z, k, a], i) => o.setMatrixAt(i, M.compose(new THREE.Vector3(x, y * k, z), Q.setFromEuler(new THREE.Euler(0, a, 0)), new THREE.Vector3(k, k, k)))); o.frustumCulled = false; o.name = drift.name; drift.add(o); };
    im(box, lit, 0.5); im(new THREE.BoxGeometry(0.9, 0.12, 0.9), wood, 0.06); im(new THREE.BoxGeometry(0.72, 0.06, 0.72), wood, 0.92);
    A.forEach(([x, z, k], i) => { if (i % 2) return; const h = glow(0xff9a4c, 4.6 * k, 0.5); h.position.set(x, 0.6, z); drift.add(h); }); W.add(drift, 0, 0);
    W.each((b, dt, t) => { drift.visible = b > 158.7 && b < 161; if (drift.visible) drift.position.y = lake.position.y + 0.05 * Math.sin(t * 1.7); }); }
  useWipe(); { const mine = []; W.each((b) => { const w = LOOK.uLkWipe.value, sw = LOOK.uLkSweep.value, on = b > 157.1 && b < 163 && !(b > 159.7 && (sw.z < 0.5 || sw.x > 0.9));        // (only until the front has gone by: what comes after it stands)
      if (!on) { if (w.z) w.z = 0; } else { const u = clamp((b - 157.1) / 2); w.set(C0.x, C0.z, RL * 0.9 + (RL * 0.4 + 118) * u ** 1.8); }
      const cast = !(b > 158.5 && b < 170); if (!mine.length) { const i = W.root.children.find(o => o.name === 'the piece that falls').userData.place; W.root.traverse(o => { if (o.castShadow && placeOf(o) === i) mine.push(o); }); } if (mine.length && mine[0].castShadow !== cast) for (const o of mine) o.castShadow = cast; });
    const dust = motes(W, { colour: 0xa8d4ff, seed: 9, size: 0.13, n: 260, drift: [0.3, 0.9, 0.2] }); for (const [b, s, at] of [[159.6, 7, 157.9], [157.4, 7, 158.1], [160.2, 3, 158.4], [158.6, -7, 158.8], [160.8, -7, 159.0], [156.6, -8, 159.2]]) { const q = L.bank(b, s); W.at(at, () => dust.burst(q.x, 2.4, q.z, 40)); } }
  yield;
}
