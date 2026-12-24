// What he sees after he has drunk: the only part of the film that is painted. One line leads from the comet on the ceiling of
// the cave through water, blood and sky to one child, and through her years to the night it falls. No taps, no 3D: while it
// runs, this is the whole picture (engine/post.js, look.instead), and the world behind it is not drawn at all.
//   const V = await vision(W, { from, spb })      from: the beat it begins; spb: seconds a beat; V.beats: how long it is
import * as THREE from 'three';
import * as PAPER from './paint.js';
import { Cord, KIND } from './cord.js';
const { min, max } = Math, clamp = (v) => min(1, max(0, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lin = (a, b, x) => clamp((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;

export const PLATES = ['birth', 'cut', 'three', 'bed', 'room', 'phone', 'bridge', 'train', 'hair'];      // the painted pictures: src/plates.html puts the scenes together, src/paint.py lays the colour on
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }';

export class Vision {
  constructor(plates = {}, script = null) {
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.pages = {}; this.G = new THREE.PlaneGeometry(1, 1); this.t = -1; this.asp = 16 / 9;
    const page = (id, fs, more = {}) => { const u = { t: { value: 0 }, s: { value: 0 }, asp: { value: 1.7 }, k: { value: 1 }, ...more }, o = new THREE.Mesh(this.G, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: fs, transparent: true, depthTest: false, depthWrite: false })); o.frustumCulled = false; o.visible = false; this.scene.add(o); return this.pages[id] = { o, u }; }, v = (x = 0) => ({ value: x });
    page('dark', PAPER.DARK, { rings: v(), green: v() }); page('heaps', PAPER.HEAPS); page('lilac', PAPER.LILAC, { fall: v(), ink: v(), bokeh: v(), cells: v() }); page('bands', PAPER.BANDS, { red: v() }); page('breaks', PAPER.BREAKS, { x: v() }); page('land', PAPER.LAND, { hit: v() }); page('egg', PAPER.EGG, { n: v(), size: v(), warm: v() }); page('torn', PAPER.TORN, { x: v() }); page('light', PAPER.LIGHT, { x: v() });
    for (const [id, [map, soft]] of Object.entries(plates)) page(id, PAPER.PLATE, { map: v(map), soft: v(soft), far: v(1), from: v(1), to: v(1), zoom: v(1), at: v(new THREE.Vector2()) });
    this.cords = [new Cord(), new Cord()]; this.cords.forEach((c, i) => { this.scene.add(c.o); c.o.renderOrder = 50 + i; });
    this.shots = script || SCRIPT; this.long = max(...this.shots.map(q => q.to));
  }
  // the picture at second t; asp: width / height
  at(t, asp) {
    const T = Math.floor(t * 12 + 1e-4) / 12; if (T === this.t && asp === this.asp) return this; this.t = T; this.asp = asp; for (const p of Object.values(this.pages)) p.o.visible = false; for (const c of this.cords) c.o.visible = false; let n = 0;
    for (const q of this.shots) { if (T < q.from || T >= q.to) continue; const s = T - q.from, a = q.in ? sm(0, q.in, s) : 1; if (q.page) { const p = this.pages[q.page]; if (p) { p.o.visible = true; p.o.renderOrder = n++; p.u.t.value = T; p.u.s.value = s; p.u.asp.value = asp; p.u.k.value = a * (q.out ? 1 - sm(q.to - q.out, q.to, T) : 1); if (q.set) q.set(p.u, s, s / (q.to - q.from), T); if (q.on) this.look(p.u, q, s / (q.to - q.from), asp); } } if (q.cord) { const L = q.cord(s, s / (q.to - q.from), T); (Array.isArray(L[0]) ? L : [L]).forEach(([i, o]) => { if (o) { if (o.pts) this.cords[i].lay(T, asp, { ...o, to: this.to }); else this.cords[i].draw(T, asp, o); this.cords[i].o.renderOrder = n + 40 + i; this.cords[i].u.k.value = a * (q.out ? 1 - sm(q.to - q.out, q.to, T) : 1); } }); } }
    return this;
  }
  // one goes slowly closer to a point of a painted picture (q.on: x, y, 0..1; q.near: how much of the picture is seen at the end); a tall screen sees a tall piece of it (q.tall), or goes along it (q.tall: two points, q.pan: from second, to second)
  look(u, q, k, asp) {
    const z = mix(q.wide ?? 1, q.near ?? 0.9, k * k * (3 - 2 * k)), fx = (asp > 1.7778 ? 1 : asp / 1.7778) * z, fy = (asp > 1.7778 ? 1.7778 / asp : 1) * z, P = asp < 1 && q.tall || q.on, w = q.pan ? sm(q.pan[0], q.pan[1], k * (q.to - q.from)) : 1, [cx, cy] = P[0].length ? [mix(P[0][0], P[1][0], w), mix(P[0][1], P[1][1], w)] : P, c = (x, f) => f >= 1 ? 0 : min(1, max(-1, (x - 0.5) * 2 / (1 - f))), ax = c(cx, fx), ay = c(cy, fy);
    u.zoom.value = z; u.from.value = u.to.value = 1; u.at.value.set(ax, ay); u.far.value = q.blur ? 1 - sm(0, q.blur, k * (q.to - q.from)) : 0;
    this.to = (x, y) => [((x - 0.5 - ax * (1 - fx) * 0.5) / fx) * 2, ((y - 0.5 - ay * (1 - fy) * 0.5) / fy) * 2];
  }
  // everything it will need, given to the graphics card before it begins
  warm(r) { for (const p of Object.values(this.pages)) { p.o.visible = true; if (p.u.map) for (const q of [p.u.map, p.u.soft]) if (q.value) r.initTexture(q.value); } for (const c of this.cords) c.o.visible = true; r.compile(this.scene, this.cam); this.t = -1; }
  render(r, target) { r.setRenderTarget(target); r.setClearColor(0x16141c, 1); r.clear(); r.render(this.scene, this.cam); }
}

const base = { wind: 1, wide: 0.9, loop: 0.35, speed: 7, back: 6, long: 1.6, half: 0.06, twist: 1, seed: 0 }, C = KIND;
const red = (more = {}) => ({ ...base, kind: C.thread, glow: 0.35, ...more });
const on = (page, from, to, more) => ({ page, from, to, in: 0.5, near: 0.88, blur: 0.9, ...more }), run = (a, b, s) => 1 - (1 - lin(a, b, s)) ** 2;
export const SCRIPT = [
  // the painted comet comes off the stone and goes into the dark
  { from: 0, to: 2.6, page: 'dark', set: (u, s) => { u.rings.value = 0; u.green.value = 0.4 * (1 - sm(0, 2, s)); }, cord: (s) => [0, { ...base, kind: C.tail, seed: 2, half: mix(0.20, 0.035, sm(0.2, 2.2, s)), wide: 0.4, loop: 0.1, back: mix(2.6, 8, sm(0, 2.0, s)), curl: 0, x: mix(0.35, 0, s / 2.6), y: -0.15, twist: 0.3, exit: [-1.3, 1.5], taper: 0.25 }] },
  // it is a thread now, and red; rings open round it
  { from: 2.2, to: 6.4, in: 0.5, page: 'dark', set: (u, s) => { u.rings.value = sm(1.0, 2.6, s); u.green.value = 0.8 * sm(0.3, 0.9, s) * (1 - sm(1.4, 2.4, s)); }, cord: (s) => [[0, red({ half: mix(0.014, 0.080, sm(0, 3.2, s)), glow: mix(0.1, 0.35, sm(0.6, 2.6, s)), back: mix(8, 5, sm(0, 2.2, s)), seed: 5.2, roll: 0.5 * Math.sin(s * 0.55), curl: 0.8, loop: mix(0.2, 0.75, sm(1.2, 3.4, s)), wind: 1.25 })], [1, s > 2.4 ? red({ half: 0.17, back: 3.4, seed: 11, wide: 1.4, loop: 0.7, x: 0.9 - 0.7 * (s - 2.4), y: 0.5, glow: 0.45, curl: 0.2, exit: [1.6, -1.2] }) : null]] },
  // long ago: it broke in two, and came down
  { from: 6.0, to: 10.2, in: 0.4, page: 'breaks', set: (u, s) => { u.x.value = mix(0.35 * sm(0, 2.0, s), 1.35, lin(2.0, 4.2, s)); } },
  { from: 9.9, to: 13.0, in: 0.3, page: 'land', set: (u, s) => { u.hit.value = max(0, s - 1.1) * 0.8; } },
  // and in all that, one life
  { from: 12.4, to: 17.6, in: 0.7, page: 'egg', set: (u, s) => { u.size.value = 0.26 * sm(0.3, 1.8, s); u.n.value = sm(1.9, 2.5, s) + sm(2.9, 3.4, s) + sm(3.7, 4.2, s); u.warm.value = sm(4.2, 5.2, s) * 0.8; }, cord: (s) => [0, red({ half: 0.022, glow: 0.2, back: 7, seed: 3.3, wide: 1.1, loop: 0.5, wind: 0.8, curl: 0.4, dim: 0.9 })] },
  on('birth', 16.9, 21.2, { in: 0.8, on: [0.52, 0.60], tall: [[0.45, 0.62], [0.55, 0.58]], pan: [1.4, 3.8], cord: (s) => [0, { pts: [[-0.06, 0.18], [0.10, 0.34], [0.22, 0.30], [0.33, 0.42], [0.40, 0.55], [0.445, 0.66]], half: 0.013, till: run(0, 2.4, s) }] }),
  // cut loose
  on('cut', 20.8, 24.0, { on: [0.55, 0.52], tall: [0.60, 0.50], near: 0.84, blur: 0.5, cord: (s) => [0, { pts: [[-0.04, 0.97], [0.12, 0.88], [0.24, 0.80], [0.33, 0.66], [0.42, 0.57], [0.50, 0.47]], half: 0.010, till: run(0.2, 1.8, s), dim: 0.85 }] }),
  // three; then two, and a back that does not turn round; then a grandmother, and the cords
  on('three', 23.6, 27.2, { on: [0.42, 0.50], tall: [0.385, 0.48], cord: (s) => [0, { pts: [[0.62, -0.05], [0.58, 0.10], [0.52, 0.18], [0.45, 0.24], [0.415, 0.33], [0.40, 0.43]], half: 0.010, till: run(0, 2.2, s) }] }),
  on('bed', 26.8, 30.8, { on: [0.56, 0.46], tall: [0.555, 0.46], cord: (s) => [0, { pts: [[0.40, -0.05], [0.44, 0.08], [0.485, 0.16], [0.515, 0.30], [0.527, 0.40], [0.565, 0.33], [0.62, 0.40]], half: 0.010, till: s < 2.4 ? run(0, 2.0, s) : mix(1, 0.66, sm(2.4, 3.0, s)) }] }),
  on('room', 30.4, 34.0, { on: [0.55, 0.58], tall: [0.56, 0.58], cord: (s) => [0, { pts: [[0.62, -0.05], [0.66, 0.16], [0.62, 0.30], [0.535, 0.44], [0.50, 0.52], [0.505, 0.60]], half: 0.009, till: run(0, 2.4, s) }] }),
  // she has been there too: the bridge on which he will ring her up, the same two looks at it, by day. She has a telephone in her hand
  on('phone', 33.6, 35.6, { on: [0.36, 0.42], tall: [0.42, 0.42], wide: 1, near: 0.93, blur: 0.6 }),
  on('bridge', 35.2, 37.2, { on: [0.50, 0.46], tall: [0.46, 0.45], wide: 1, near: 0.92, blur: 0.4, cord: (s) => [0, { pts: [[-0.05, 0.00], [0.14, 0.09], [0.29, 0.115], [0.42, 0.165], [0.53, 0.205]], half: 0.007, till: run(0, 1.5, s), dim: 0.9 }] }),
  // the train, three years before: she holds the cord out to somebody who does not know her
  on('train', 36.8, 42.2, { on: [0.51, 0.50], tall: [[0.33, 0.48], [0.655, 0.52]], pan: [1.0, 3.6], near: 0.80, cord: (s) => [0, { pts: [[0.305, 0.60], [0.34, 0.47], [0.425, 0.395], [0.47, 0.33], [0.53, 0.36], [0.585, 0.495], [0.625, 0.50]], half: 0.012, glow: 0.35, till: mix(0.36, 1, run(1.0, 3.4, s)), from: mix(0, 0.30, sm(3.6, 5.0, s)) }] }),
  // and the hair with it: the same picture as the other cut
  on('hair', 41.8, 44.8, { on: [0.55, 0.52], tall: [0.60, 0.50], near: 0.84, blur: 0.5, cord: (s) => [0, { pts: [[0.30, 1.05], [0.34, 0.86], [0.30, 0.74], [0.24, 0.62], [0.27, 0.40], [0.20, 0.18], [0.24, -0.06]], half: 0.010, from: sm(1.4, 2.8, s) * 0.98 }] }),
  // the night it falls; she looks up; the light
  { from: 44.4, to: 48.0, in: 0.4, page: 'torn', set: (u, s) => { u.x.value = 0.12 + 1.25 * sm(0, 1.8, s); } },
  { from: 47.6, to: 49.8, in: 0.35, page: 'light', set: (u, s) => { u.x.value = lin(0.1, 1.9, s); } },
];
export const SECS = 49.8;
// for a passage: const V = vision(W, B0) once while it is built (one beat of it must be one second long); from B0 to B0 + SECS this is the picture
const texts = (done) => { const L = new THREE.TextureLoader(), get = (n) => { const t = L.load(new URL(`./plates/${n}.webp`, import.meta.url).href, done); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }; return Object.fromEntries(PLATES.map(n => [n, [get(n), get(n + '_soft')]])); };
export const load = () => new Promise((yes) => { let n = 0; const V = new Vision(texts(() => { if (++n === PLATES.length * 2) yes(V); })); });
export function vision(W, B0) {
  const V = new Vision(texts()); let warm = false; const show = {};
  W.before((r) => { if (!warm && PLATES.every(n => V.pages[n].u.map.value.image && V.pages[n].u.soft.value.image)) { warm = true; V.warm(r); } });
  W.each((b) => { const s = b - B0; if (s < SECS && (s >= 0 || B0 <= 0)) { V.s = Math.max(0, s); W.instead = show; } }); show.draw = (r, target, asp) => V.at(V.s, asp).render(r, target); return V;
}
