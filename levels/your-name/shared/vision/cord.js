// The one line that runs through the whole painted passage: the comet's tail, her thread, a cord, a creature, the comet again.
// It is a band in space, left behind by a head that flies on; the eye flies after the head, so what is old comes past the lens
// and grows wide. Drawn anew twelve times a second. Colours by kind, with a painted edge and a light that slides along it.
import * as THREE from 'three';
import { COMMON } from './paint.js';
const { sin, cos, min, max, hypot, PI, exp } = Math, N = 420;
export const KIND = { tail: 0, thread: 1, silk: 2, cord: 3, beast: 4, flame: 5 };

const VERT = 'attribute vec4 aB; varying vec4 vB; void main() { vB = aB; gl_Position = vec4(position, 1.0); }';
const FRAG = COMMON.replace('varying vec2 vUv;', 'varying vec4 vB;') + `uniform float kind, glow, dim;
void main() { float e = vB.x, l = vB.y, w = vB.z, f = vB.w, px = 1.6 / max(w * 540.0, 0.8);      // (e: -1..1 across, l: along, w: half as wide as it looks, f: which side is seen)
  float torn = 0.10 * (vn(vec2(l * 9.0, floor(t * 12.0) + (e > 0.0 ? 5.0 : 0.0))) - 0.5) * ss(0.002, 0.03, w), a = ss(1.0, 1.0 - max(px, 0.10), abs(e) * (1.0 + glow) + torn); vec3 c = vec3(1.0); float g = vn(vec2(e * 5.0, l * 2.2)), st = vn(vec2(e * 13.0, l * 0.7)), hot = ss(0.62, 0.82, vn(vec2(l * 1.7 - t * 1.6, 3.0)));
  float E = abs(e) * (1.0 + glow);
  if (kind < 0.5) { c = mix(hex(0x5fb58c), hex(0xd9ead8), ss(0.35, 0.65, st)); c = mix(c, hex(0xd98f86), 0.6 * ss(0.62, 0.8, vn(vec2(e * 9.0 + 4.0, l * 0.9)))); c = mix(c, hex(0xf7fbf4), ss(0.35, 0.0, E)); }
  else if (kind < 1.5) { c = mix(mix(hex(0x8a5fb0), hex(0xb46aa8), g), mix(hex(0xc85a78), hex(0xe38a86), g), ss(-0.62, -0.50, f)); c = mix(c, hex(0xf0a58c), 0.8 * ss(0.55, 0.8, E) * step(0.0, e)); c = mix(c, hex(0xfff0e0), 0.9 * hot * ss(0.75, 0.2, E)); if (glow > 0.0 && E > 0.86) { c = mix(hex(0x6a4fd0), hex(0xb0508c), g); a = 0.75 * ss(1.0 + glow, 0.86, E); } }
  else if (kind < 2.5) { c = mix(mix(hex(0xa98fd6), hex(0xb77fd0), g), mix(hex(0xc85f8c), hex(0xe088a6), g), ss(-0.62, -0.50, f)); c = mix(c, hex(0xe9b9cc), 0.8 * hot); c = mix(c, c * vec3(0.80, 0.66, 0.86), 0.7 * ss(0.72, 0.95, E)); c = mix(c, hex(0xbcb0e0), 0.7 * ss(0.62, 0.75, vn(vec2(l * 3.1, 9.0)))); }
  else if (kind < 3.5) { float r = fract(l * 26.0 + e * 0.42); c = mix(hex(0xc8486a), hex(0xe07a8c), ss(0.15, 0.5, r) * ss(0.95, 0.6, r)); c = mix(c, hex(0x6a4a9c), 0.85 * ss(0.10, 0.03, min(r, 1.0 - r))); c = mix(c, hex(0xf4d0d6), 0.7 * ss(0.35, 0.45, r) * ss(0.6, 0.5, r) * ss(0.5, 0.0, abs(e + 0.2))); c = mix(c, hex(0x7a3f7c), 0.6 * ss(0.6, 1.0, E)); }
  else if (kind < 4.5) { float y = l * 24.0 + 0.55 * e * e, r = fract(y), id = floor(y); vec3 pl = mix(hex(0x74cfd6), hex(0xdff0e6), ss(0.25, 0.75, vn(vec2(e * 2.0 + id * 3.0, l * 5.0)))); pl = mix(pl, hex(0xe9b0b8), 0.75 * ss(0.45, 0.7, vn(vec2(e * 3.0 + 7.0, l * 3.0 + id)))); pl = mix(pl, hex(0x4f9fd0), ss(0.35, 0.75, e)); c = mix(pl, hex(0x3d5fa0), 0.85 * ss(0.10, 0.03, min(r, 1.0 - r)) * step(-0.55, e)); c = mix(c, hex(0x4f6fb4), 0.9 * ss(0.05, 0.02, abs(e + 0.45 + 0.1 * sin(l * 20.0)))); c = mix(c, hex(0x35427e), ss(0.80, 0.93, E)); c = mix(c, hex(0x3c3f78), ss(0.05, 0.012, w)); }
  else { c = mix(hex(0xe9f3ee), hex(0x8fd0dc), ss(0.35, 0.8, st)); c = mix(c, hex(0xe8a9a8), 0.6 * ss(0.55, 0.75, g)); c = mix(c, hex(0x5f6fd8), 0.8 * ss(0.72, 0.95, E)); }
  float n = h2(floor(gl_FragCoord.xy * 0.5) + floor(t * 8.0)); c *= 0.965 + 0.07 * n; gl_FragColor = vec4(c, a * k * dim); }`;

// head: where the front is at second t. Older points drift: loops open and wander off the way
const flight = (o) => (t, u, out) => { const w = o.wind, a = t * w + o.seed, big = o.wide, g = min(1, u * 1.6 + 0.25), lag = t - u; void lag;
  out[0] = big * (sin(a * 0.9) + 0.55 * sin(a * 2.1 + 1.0)) * g + o.loop * cos(a * 3.3 + 0.6 * sin(a)) * g; out[1] = big * 0.62 * (cos(a * 1.1 + 0.7) + 0.5 * sin(a * 2.7)) * g + o.loop * sin(a * 3.3 + 0.6 * sin(a)) * g; out[2] = t * o.speed; };

export class Cord {
  constructor() {
    const g = this.g = new THREE.BufferGeometry(), I = []; this.P = new Float32Array(N * 2 * 3); this.B = new Float32Array(N * 2 * 4); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('aB', new THREE.BufferAttribute(this.B, 4)); for (let i = 0; i < N - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I);
    this.u = { t: { value: 0 }, s: { value: 0 }, asp: { value: 1.7 }, k: { value: 1 }, kind: { value: 1 }, glow: { value: 0 }, dim: { value: 1 } }; this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); this.o.frustumCulled = false; this.o.visible = false;
  }
  // laid down on a painted picture instead of flying: Q: points in the picture, 0..1 from its lower left corner; to(x, y) -> where that is on the screen; half: half its width
  // on the screen (a screen is 2 high); from, till: 0..1, which piece of it is there already
  lay(t, asp, { pts: Q, to, kind = KIND.thread, half = 0.008, from = 0, till = 1, glow = 0.25, dim = 1, sway = 0.004 }) {
    const u = this.u, T = Math.floor(t * 12) / 12, C = new THREE.CatmullRomCurve3(Q.map(q => new THREE.Vector3(q[0] * 1.7778, q[1], 0)), false, 'centripetal'), P = this.P, B = this.B, p = [], v = new THREE.Vector3(); this.o.visible = till > from; u.t.value = T; u.asp.value = asp; u.kind.value = kind; u.glow.value = glow; u.dim.value = dim;
    for (let i = 0; i < N; i++) { const k = from + (till - from) * i / (N - 1); C.getPoint(k, v); const w = sway * sin(k * 21 + T * 1.3) + sway * 0.6 * sin(k * 47 - T * 0.9), [x, y] = to(v.x / 1.7778 + w * 0.4, v.y + w); p.push([x * asp, y]); }
    let along = 0; for (let i = 0; i < N; i++) { const a = p[max(0, i - 1)], b = p[min(N - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty) || 1; if (i) along += hypot(p[i][0] - a[0], p[i][1] - a[1]) * 0.22; const k = i / (N - 1), h = half * (0.80 + 0.35 * sin(k * 17 + 2 * sin(k * 5))) * min(1, 0.25 + k * 40, 0.25 + (1 - k) * 40), f = sin(k * 19 + 1); for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, j = i * 2 + e, m = g * h * (1 + glow); P[j * 3] = (p[i][0] - ty / l * m) / asp; P[j * 3 + 1] = p[i][1] + tx / l * m; P[j * 3 + 2] = 0; B[j * 4] = g; B[j * 4 + 1] = along; B[j * 4 + 2] = h * (1 + glow); B[j * 4 + 3] = f; } }
    this.g.setDrawRange(0, (N - 1) * 6); this.g.attributes.position.needsUpdate = this.g.attributes.aB.needsUpdate = true;
  }
  // o: { kind, seed, wind, wide, loop, speed, back: metres the eye is behind the head, long: seconds of tail, half: width, twist, curl, x, y: where in the picture the head is, roll, glow, dim }
  draw(t, asp, o) {
    const u = this.u, f = flight(o), T = Math.floor(t * 12) / 12, H = [0, 0, 0], q = [0, 0, 0], foc = 1.35, pts = []; f(T, 0, H); this.o.visible = true; u.t.value = T; u.asp.value = asp; u.kind.value = o.kind; u.glow.value = o.glow || 0; u.dim.value = o.dim ?? 1;
    const cr = cos(o.roll || 0), sr = sin(o.roll || 0), eye = -o.back, curl = o.curl ?? 0.5, [ox, oy] = o.exit || [-1.5, -1.1];
    for (let i = 0; i < N; i++) { const v = i / (N - 1), lag = o.long * v * v * 0.6 + o.long * v * 0.4; f(T - lag, lag, q); let x = q[0] - H[0], y = q[1] - H[1]; const z = q[2] - H[2], tip = exp(-lag * 7) * curl, ta = lag * 34 + T * 3; x += tip * 0.62 * (sin(ta) - sin(T * 3)) ; y += tip * 0.62 * (cos(ta) - cos(T * 3)); x += 0.10 * sin(lag * 9 + T * 2) * min(1, lag * 2); y += 0.08 * cos(lag * 7 - T * 1.4) * min(1, lag * 2); { const w = -z / o.back, v2 = w * w * (0.4 + 0.6 * w); x += ox * v2; y += oy * v2; } pts.push([x, y, z, lag]); }
    const P = this.P, B = this.B; let along = T * 1.1;
    for (let i = 0; i < N; i++) { const p = pts[i], a = pts[max(0, i - 1)], b = pts[min(N - 1, i + 1)], dz = p[2] - eye, cut = dz < 0.35; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl; if (i) along += hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) * 0.10;
      // across the band: turned round its own way as it goes, so that now its face is seen and now only its edge
      let ax = -ty, ay = tx, az = 0; const al = hypot(ax, ay) || 1e-3; ax /= al; ay /= al; const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax, tw = o.twist * (p[3] * 2.2 + 0.5 * sin(p[3] * 5 + T)) + (o.turn || 0), c = cos(tw), s = sin(tw), hw = o.half * (0.10 + 0.90 * min(1, p[3] / (o.taper ?? 0.8)) ** 1.5), nx = (ax * c + bx * s) * hw, ny = (ay * c + by * s) * hw, nz = (az * c + bz * s) * hw, D = max(0.35, dz);
      const sx = p[0] * foc / D, sy = p[1] * foc / D; let ex = (p[0] + nx) * foc / max(0.35, D + nz) - sx, ey = (p[1] + ny) * foc / max(0.35, D + nz) - sy; const el = hypot(ex, ey) || 1e-6, face = c, least = max(0.0011, o.least || 0) * (1 + (o.thick || 0) * 0), m = min(0.42, max(el, least * (1 + 2 * min(1, p[3])))); ex *= m / el; ey *= m / el; const w = m * (1 + (o.glow || 0)); ex *= 1 + (o.glow || 0); ey *= 1 + (o.glow || 0);
      for (let e = 0; e < 2; e++) { const g = e ? 1 : -1, X = sx + g * ex, Y = sy + g * ey, j = i * 2 + e, rx = X * cr - Y * sr, ry = X * sr + Y * cr; P[j * 3] = (rx * 2 + (o.x || 0)) / asp; P[j * 3 + 1] = ry * 2 + (o.y || 0); P[j * 3 + 2] = 0; if (cut) { P[j * 3] = P[j * 3 + 1] = NaN; } B[j * 4] = g; B[j * 4 + 1] = along; B[j * 4 + 2] = w; B[j * 4 + 3] = face; } }
    // (behind the eye: the rest of the band is folded into its last point that can be seen)
    let last = -1; for (let i = 0; i < N; i++) if (!Number.isNaN(P[i * 6])) last = i; else break; if (last < 0) last = 0; this.g.setDrawRange(0, Math.max(0, last) * 6); for (let i = 0; i < P.length; i++) if (Number.isNaN(P[i])) P[i] = 9;
    this.g.attributes.position.needsUpdate = this.g.attributes.aB.needsUpdate = true;
  }
}
void PI;
