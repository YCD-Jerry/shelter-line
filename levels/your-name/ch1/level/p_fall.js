// The first picture of the whole story (fall.js says when and from where): over a sea of cloud, at night, a piece of the comet
// comes down out of the upper right, goes through the cloud and lights it from within, and below lies the one Itomori with its
// lamps round the lake. It is on its way to the shrine. One does not see it arrive: the eyes go up, and it is another evening.
import * as THREE from 'three';
import { mesh, glow, held, once, canvasTex, clamp, lerp, smooth } from 'models/core.js';
import { cloudSea } from 'engine/skies.js';
import { START, posAt } from 'engine/path.js';
import { spot, vale } from 'places/vale.js';
import { MAP, homes, ground } from 'places/itomori.js';
import { rng, PI, TAU } from 'places/land.js';
import { UP, CLOUD, SPB, SECS, TURN, HIT, FROM, pieceAt } from './fall.js';

const S2 = Math.SQRT1_2;
const puffTex = () => once('fallpuff', () => canvasTex(256, 256, (g, w, h) => { const r = rng(23); for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.pow(r(), 0.7) * 74, x = 128 + Math.cos(a) * d * 1.1, y = 134 + Math.sin(a) * d * 0.72, R = 12 + r() * 30, l = g.createRadialGradient(x, y, 0, x, y, R), v = Math.round(150 + 105 * clamp((150 - y) / 110)); l.addColorStop(0, `rgba(${v},${v},${v},.20)`); l.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R); } }));

const dotTex = () => once('falldot', () => canvasTex(32, 32, (g) => { const l = g.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, '#fff'); l.addColorStop(0.18, 'rgba(255,255,255,.75)'); l.addColorStop(0.45, 'rgba(255,255,255,.16)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 32, 32); }));

export function* falling(W) {
  const s = posAt(START), at = (f, r) => [s.x + S2 * (f - r), s.z + S2 * (f + r)], all = [], add = W.add; W.add = function (o, ...a) { all.push(o); return add.call(this, o, ...a); };
  // ---- the land far below: the town as it stands on that evening, every window lit
  const F = yield* spot(s.x, s.z, { s: -260, r: -760, up: UP }); yield* vale(W, F, { night: true, warm: true, span: [-22, -5.7], air: { clear: 500, reach: 2400, most: 0.55, deep: 10, mist: 0.2, shade: 0.1 }, wat: { deep: 0x16365e, clear: 0.34, haze: [900, 2600, 0.4] } }); yield;
  // the lamps of the town: from up here every house is one warm point, and the lane a string of them
  { const P = [], C = [], q = rng(31), c = new THREE.Color(), put = (a, b, y, k) => { const o = F.rigid(a, b); P.push(o.x, y - F.y0, o.z); c.setHex([0xffb060, 0xffc27a, 0xffd9a0, 0xff9a4c][Math.floor(q() * 4)]).multiplyScalar(k); C.push(c.r, c.g, c.b); };
    for (const h of homes(false)) for (let i = 0; i < 3; i++) put(h.s + (q() - 0.5) * 16, h.r + (q() - 0.5) * 14, h.y + 6, 0.7 + 1.1 * q()); for (let a = MAP.lane.from; a < MAP.lane.to; a += 26) put(a, 8, ground(a, 8) + 9, 1.1); for (let i = 0; i < 90; i++) put(MAP.shrine.s + (q() - 0.5) * 70, -20 - q() * 46, ground(MAP.shrine.s, -40) + 8, 1.9);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), vertexColors: true, size: 15, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.name = 'lamps from above'; W.add(o); } yield;
  // ---- the clouds: a sea of them, with a hole where it has gone through; loose heaps the camera falls past
  const [cx, cz] = at(330, 40), sea = cloudSea(2600, { step: 15, high: 62, y0: 0, big: 1.7, haze: [260, 1250] }); sea.material.clipping = false; W.add(sea, cx, cz, { y: CLOUD });
  const red = held({ value: 0 }), dark = new THREE.Color(0x24385a), lit = new THREE.Color(0xe88a9c), PUFFS = [], r = rng(8);
  for (let i = 0; i < 44; i++) { const f = 40 + r() * 330, q = (r() - 0.5) * 420, y = CLOUD - 78 * r() + 12, k = 90 + 130 * r(), m = new THREE.SpriteMaterial({ map: puffTex(), color: dark.clone(), transparent: true, opacity: 0, depthWrite: false, fog: false }), o = new THREE.Sprite(m), [x, z] = at(f, q); o.scale.set(k, k * 0.7, 1); o.renderOrder = 5; o.name = 'a loose cloud'; W.add(o, x, z, { y }); PUFFS.push({ o, m, x, y, z, a: 0.7 + 0.3 * r() }); } yield;
  // ---- the piece: a white heart in red light, and the straight white way it has come
  const G = new THREE.Group(), heart = glow(0xffffff, 9, 1), halo = glow(0xff6a5a, 46, 0.85), wide = glow(0xff4a58, 170, 0.32); for (const o of [heart, halo, wide]) { o.material.fog = false; o.renderOrder = 8; G.add(o); } G.name = 'the piece'; W.add(G);
  const [ax, az] = at(FROM.f, FROM.r), [bx, bz] = at(HIT.f, HIT.r), back = new THREE.Vector3(ax - bx, FROM.y - HIT.y, az - bz).normalize(), u = held({ t: { value: 0 }, dir: { value: back }, k: { value: 1 } });
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 60).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
    vertexShader: 'uniform vec3 dir; varying vec2 v; void main() { v = vec2(position.x * 2.0, position.y); vec4 w = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float l = position.y * 520.0; w.xyz += dir * l; vec3 side = normalize(cross(dir, w.xyz - cameraPosition)); float far = length(w.xyz - cameraPosition); w.xyz += side * position.x * (3.0 + 0.030 * l + far * 0.012); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float t, k; varying vec2 v; float h(float x) { return fract(sin(x * 91.7) * 4375.5); } void main() { float a = abs(v.x), core = exp(-a * a * 22.0), skirt = exp(-a * a * 4.5), q = 1.0 - v.y, beads = 0.75 + 0.25 * h(floor(v.y * 160.0 + t * 26.0)); vec3 c = vec3(2.6, 2.3, 2.4) * core * beads * pow(q, 1.6) + vec3(1.9, 0.52, 0.55) * skirt * pow(q, 3.4) * 0.75 + vec3(0.35, 0.55, 1.1) * skirt * q * q * 0.35; gl_FragColor = vec4(c * smoothstep(1.0, 0.8, a) * k, 1.0); }' })); tail.frustumCulled = false; tail.renderOrder = 7; tail.name = 'its way'; W.add(tail);
  // small pieces that come off it and stay behind, each with its own spark
  const N = 70, P = new Float32Array(N * 3), D = Array.from({ length: N }, () => ({ at: 0.6 + r() * 9, a: r() * TAU, v: 2 + r() * 7, k: r() })), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const chips = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color(2.4, 1.2, 0.95), size: 3.2, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); chips.frustumCulled = false; chips.name = 'chips'; chips.renderOrder = 7; W.add(chips);
  delete W.add; const cam = held(new THREE.Vector3()), p = {}, q = {};
  W.before((_, c) => { if (!sea.visible) return; cam.copy(c.position); W.sky.position.copy(cam); });
  W.each((b) => {
    const t = SECS + (b - START) * SPB, on = t < TURN; for (const o of all) if (o.visible !== on) o.visible = on; if (!on) return;
    pieceAt(t, p); const [x, z] = at(p.f, p.r); G.position.set(x, p.y, z); tail.position.copy(G.position); u.t.value = t; const in_ = Math.exp(-(((p.y - CLOUD + 20) / 60) ** 2)); red.value = in_;
    const near = Math.max(1, Math.hypot(x - cam.x, p.y - cam.y, z - cam.z) / 420); heart.scale.setScalar(9 * near); halo.scale.setScalar(46 * near + 60 * in_); wide.scale.setScalar(170 * near + 260 * in_); wide.material.opacity = 0.32 + 0.3 * in_;
    const e = cam.y, under = smooth((CLOUD - 30 - e) / 30); sea.visible = on && e > CLOUD - 18;
    for (const f of PUFFS) { const d = Math.hypot(f.x - x, f.y - p.y, f.z - z), n = Math.hypot(f.x - cam.x, f.y - cam.y, f.z - cam.z); f.m.opacity = f.a * smooth((n - 18) / 50) * smooth((t - 2.4) / 1.6) * (1 - 0.75 * under); f.m.color.copy(dark).lerp(lit, 0.62 * Math.exp(-d * d / 30000)); }
    D.forEach((c, i) => { const w = t - c.at; if (w < 0 || w > 3.5) { P[i * 3 + 1] = -9e3; return; } pieceAt(c.at, q); const [X, Z] = at(q.f, q.r), g = w * c.v; P[i * 3] = X + Math.cos(c.a) * g; P[i * 3 + 1] = q.y - 46 * w - 6 * w * w; P[i * 3 + 2] = Z + Math.sin(c.a) * g; }); pg.attributes.position.needsUpdate = true;
  });
}
