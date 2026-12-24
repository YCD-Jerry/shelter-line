// What he sees after he has drunk: the only part of the film that is painted. One line leads from the comet on the ceiling of
// the cave through water, blood and sky to one child, and through her years to the night it falls. No taps, no 3D: while it
// runs, this is the whole picture (engine/post.js, look.instead), and the world behind it is not drawn at all.
//   const V = await vision(W, { from, spb })      from: the beat it begins; spb: seconds a beat; V.beats: how long it is
import * as THREE from 'three';
import * as PAPER from './paint.js';
import { Cord, KIND } from './cord.js';
const { min, max } = Math, clamp = (v) => min(1, max(0, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lin = (a, b, x) => clamp((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;

export const PLATES = [];      // (names of painted pictures: plates.js)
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
    for (const q of this.shots) { if (T < q.from || T >= q.to) continue; const s = T - q.from, a = q.in ? sm(0, q.in, s) : 1; if (q.page) { const p = this.pages[q.page]; if (p) { p.o.visible = true; p.o.renderOrder = n++; p.u.t.value = T; p.u.s.value = s; p.u.asp.value = asp; p.u.k.value = a * (q.out ? 1 - sm(q.to - q.out, q.to, T) : 1); if (q.set) q.set(p.u, s, s / (q.to - q.from), T); } } if (q.cord) { const L = q.cord(s, s / (q.to - q.from), T); (Array.isArray(L[0]) ? L : [L]).forEach(([i, o]) => { if (o) { this.cords[i].draw(T, asp, o); this.cords[i].o.renderOrder = n + 40 + i; this.cords[i].u.k.value = a * (q.out ? 1 - sm(q.to - q.out, q.to, T) : 1); } }); } }
    return this;
  }
  render(r, target) { r.setRenderTarget(target); r.setClearColor(0x16141c, 1); r.clear(); r.render(this.scene, this.cam); }
}

const base = { wind: 1, wide: 0.9, loop: 0.35, speed: 7, back: 6, long: 1.6, half: 0.06, twist: 1, seed: 0 }, C = KIND;
const red = (more = {}) => ({ ...base, kind: C.thread, glow: 0.35, ...more });
export const SCRIPT = [
  // the painted comet comes off the stone and goes into the dark
  { from: 0, to: 3.0, page: 'dark', set: (u, s) => { u.rings.value = 0; u.green.value = 0.4 * (1 - sm(0, 2, s)); }, cord: (s) => [0, { ...base, kind: C.tail, seed: 2, half: mix(0.20, 0.035, sm(0.2, 2.4, s)), wide: 0.4, loop: 0.1, back: mix(2.6, 8, sm(0, 2.2, s)), curl: 0, x: mix(0.35, 0, s / 3), y: -0.15, twist: 0.3, exit: [-1.3, 1.5], taper: 0.25 }] },
  // it is a thread now, very thin; rings open round it; a broad one goes by, close
  { from: 2.6, to: 9.0, in: 0.5, page: 'dark', set: (u, s) => { u.rings.value = sm(2.4, 4.2, s); u.green.value = 0.8 * sm(0.8, 1.6, s) * (1 - sm(2.4, 3.6, s)); }, cord: (s) => [[0, red({ half: mix(0.012, 0.075, sm(0, 4.6, s)), glow: mix(0.1, 0.35, sm(1, 4, s)), back: mix(8, 5, sm(0, 3, s)), seed: 5.2, roll: 0.5 * Math.sin(s * 0.55), curl: 0.8, loop: mix(0.2, 0.75, sm(2, 5, s)), wind: 1.25 })], [1, s > 3.1 ? red({ half: 0.17, back: 3.4, seed: 11, wide: 1.4, loop: 0.7, x: 0.9 - 0.7 * (s - 3.1), y: 0.5, glow: 0.45, curl: 0.2, exit: [1.6, -1.2] }) : null]] },
  { from: 8.7, to: 11.9, in: 0.25, page: 'heaps' },
  // falling, on pale paper: her cord, laid in two strands, beside him; small living things rise
  { from: 11.6, to: 15.2, in: 0.35, page: 'lilac', set: (u, s) => { u.fall.value = 1 - sm(2.6, 3.4, s); u.cells.value = sm(0.4, 1.2, s) * (1 - sm(2.8, 3.5, s)); u.ink.value = u.bokeh.value = 0; }, cord: (s) => [0, { ...base, kind: C.cord, seed: 7, half: 0.05, wide: 0.35, loop: 0.10, back: 4.4, twist: 0, least: 0.006, curl: 0, x: 0.75 + 0.05 * s, y: 1.25, exit: [-0.6, -2.4], taper: 0.1 }] },
  { from: 15.2, to: 18.6, page: 'lilac', set: (u) => { u.fall.value = u.cells.value = u.ink.value = u.bokeh.value = 0; }, cord: (s) => [0, { ...base, kind: C.silk, seed: 1.4, half: mix(0.05, 0.11, sm(1.5, 3.3, s)), wide: 0.9, loop: 1.15, wind: 1.7, speed: 4.6, back: 5.4, twist: 1.5, curl: 0.8, roll: 0.25 * s, exit: [1.0, -1.9] }] },
  // the thread has scales; what it touches flies up as ink
  { from: 18.6, to: 22.6, page: 'lilac', set: (u, s) => { u.fall.value = 0.6 * (1 - sm(0, 0.8, s)); u.cells.value = 0; u.ink.value = sm(0.1, 0.8, s) * (1 - 0.6 * sm(3, 3.8, s)); u.bokeh.value = sm(2.9, 3.6, s); }, cord: (s) => [0, { ...base, kind: C.beast, seed: 9.3, half: 0.14, wide: 0.95, loop: 0.55, wind: 1.3, speed: 5.2, back: 4.8, twist: 0.35, curl: 0.5, x: 0.35, y: -0.2, least: 0.003, exit: [-1.7, -0.7], taper: 0.7 }] },
  { from: 22.4, to: 27.2, in: 0.4, page: 'bands', set: (u, s) => { u.red.value = sm(1.3, 1.9, s); }, cord: (s) => [0, s < 2.6 ? { ...base, kind: C.flame, seed: 3.1, half: 0.10, wide: 1.0, loop: 0.8, wind: 1.3, speed: 5.6, back: mix(4.4, 11, sm(0, 2.4, s)), twist: 0.5, curl: 1, dim: 1 - sm(1.9, 2.5, s), exit: [-1.4, -1.2] } : null] },
  { from: 26.9, to: 32.2, in: 0.35, page: 'breaks', set: (u, s) => { u.x.value = mix(0.35 * sm(0, 2.6, s), 1.35, lin(2.6, 5.2, s)); } },
  { from: 31.9, to: 36.2, in: 0.3, page: 'land', set: (u, s) => { u.hit.value = max(0, s - 1.5) * 0.75; } },
  // and in all that, one life
  { from: 35.6, to: 45.4, in: 0.9, page: 'egg', set: (u, s) => { u.size.value = 0.26 * sm(0.6, 3.2, s); u.n.value = sm(3.6, 4.6, s) + sm(5.4, 6.3, s) + sm(7.0, 7.9, s); u.warm.value = sm(8.2, 9.6, s) * 0.8; } },
];
