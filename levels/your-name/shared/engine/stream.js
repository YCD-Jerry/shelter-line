// How the level gets to the graphics card. All of it before the start, where there is room (room, in bytes: main.js): then
// nothing is sent and nothing given back while the line runs, and no picture is ever late for it. A phone that runs out of
// memory closes the page; there, and in a level larger than the room, it goes a little at a time:
//  - what the rehearsal never drew is left out (only): forms of a thing that are too fine for how far it stays, things behind others;
//  - before the start all pictures go, and as many of the shapes as there is room for, what comes first first (prime): a
//    picture can be felt as it goes over, a few corners cannot;
//  - as the line runs, what lies ahead goes over in small helpings, about 40 beats before the line gets there (tick);
//  - a large picture goes in bands of rows, one band a frame (Bands), so none has to be sent before it is needed;
//  - what is well behind the line, out of the picture, and not used again further on gives its memory back, but not what
//    a fall would bring back (floor: the beat of the place to go back to).
// It works from the balls cull.js keeps round each top-level thing, so a scene needs to do nothing for it. If a thing is
// shown that was not foreseen, three.js sends it when it is drawn, as always: at worst a hitch, never a hole.
import * as THREE from 'three';
import { posAt } from './path.js';
import { rest } from './steps.js';

const REACH = 60, AHEAD = 40, BEHIND = 10;      // metres round the line; beats ahead that are sent; beats behind before a thing is given back
const BAND = 4e5;                                // a picture of more dots than this could be felt as it goes over: so many dots a frame
const HEAVY = 1.2e6;                             // bytes of one shape that would be felt too
const HELP = 320e3, MUCH = 1.5e6;               // bytes a frame: usually, and when something is needed soon

const geoBytes = (g) => { let n = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) { const a = g.attributes[k]; n += (a.isInterleavedBufferAttribute ? a.data.array : a.array).byteLength; } return n; };
export const onCard = (g) => { const l = g._listeners && g._listeners.dispose; return !!(l && l.length); };        // (three.js listens for the end of every shape it has sent)
const texBytes = (t) => { const i = t.image; return i && i.width ? Math.max(i.width * i.height * 4, i.data ? i.data.byteLength : 0) : 0; };
function pictures(o, out, prop) {
  for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) {
    for (const k in m) if (m[k] && m[k].isTexture) out.add(m[k]);
    // (once its program is there, the uniforms a material was given by its own hook are known too)
    const p = prop.has(m) ? prop.get(m).uniforms : null;
    for (const U of [m.uniforms, p]) if (U) for (const k in U) { const u = U[k] && U[k].value; for (const v of Array.isArray(u) ? u : [u]) if (v && v.isTexture && !v.isRenderTargetTexture && !v.isDepthTexture) out.add(v); }
  }
}

// One large picture on its way to the card, a band of rows at a time. three.js makes the room for it and is told that what
// it has is an old version: should the picture be drawn before it is whole, three.js sends all of it then, as it always would.
const FILE = (i) => typeof HTMLImageElement !== 'undefined' && i instanceof HTMLImageElement;
const KIND = (gl, t) => { const f = t.format === THREE.RGBAFormat ? [gl.RGBA, 4] : t.format === THREE.RedFormat ? [gl.RED, 1] : null, y = t.type === THREE.UnsignedByteType ? [gl.UNSIGNED_BYTE, 1] : t.type === THREE.HalfFloatType ? [gl.HALF_FLOAT, 2] : null; return f && y ? { f: f[0], n: f[1], y: y[0], b: y[1] } : null; };
class Bands {
  // which pictures can go this way: plain ones, whose rows lie in memory as they lie on the card
  static can(renderer, t) {
    const i = t.image, k = KIND(renderer.getContext(), t), max = renderer.capabilities.maxTextureSize; if (!k || !i || i.width > max || i.height > max || t.isCubeTexture || t.isCompressedTexture || t.isVideoTexture || t.isDataArrayTexture || t.isData3DTexture || t.isRenderTargetTexture) return false;
    return !i.data || !t.flipY && !t.premultiplyAlpha && i.width * k.n * k.b % t.unpackAlignment === 0;
  }
  constructor(renderer, t, from = null) {
    this.r = renderer; this.t = t; this.gl = renderer.getContext(); this.from = from; this.L = t.mipmaps.length ? t.mipmaps : [t.image]; this.k = 0; this.y = 0; this.slow = 1;       // (from: the same picture, unpacked beforehand)
    const S = t.source; S.dataReady = false; try { renderer.initTexture(t); } finally { S.dataReady = true; } this.mark(-1, -1);
  }
  mark(a, b) { const P = this.r.properties; P.get(this.t).__version = a; P.get(this.t.source).__version = b; }
  // sends so many dots; true when nothing is left to do
  step(max) {
    const { t, gl, L, from } = this, prop = this.r.properties, P = prop.has(t) ? prop.get(t) : null, k = KIND(gl, t); if (!P || P.__version === t.version) { this.end(); return true; }       // (given back, or drawn, meanwhile)
    this.r.state.bindTexture(gl.TEXTURE_2D, P.__webglTexture, gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !from && t.flipY); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !from && t.premultiplyAlpha); gl.pixelStorei(gl.UNPACK_ALIGNMENT, t.unpackAlignment); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const t0 = performance.now(); max *= this.slow;
    for (let n = 0; this.k < L.length && n < max;) {
      const i = L[this.k], w = i.width, rows = Math.min(i.height - this.y, Math.max(1, Math.ceil((max - n) / w))), y = this.y;
      if (i.data) gl.texSubImage2D(gl.TEXTURE_2D, this.k, 0, y, w, rows, k.f, k.y, i.data.subarray(y * w * k.n, (y + rows) * w * k.n));
      else { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, this.k, 0, y, w, rows, k.f, k.y, from || i); }
      n += w * rows; this.y += rows; if (this.y >= i.height) { this.k++; this.y = 0; }
    }
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); if (performance.now() - t0 > 5) this.slow *= 2;       // (a browser that has to fetch the whole picture for every band: fewer, larger ones)
    if (this.k < L.length) return false;
    if (t.generateMipmaps) gl.generateMipmap(gl.TEXTURE_2D); this.mark(t.version, t.source.version); this.end(); return true;
  }
  end() { if (this.from) this.from.close(); this.from = null; }
}
// Does this browser cut the bands from the right rows? Tried once, on a picture of four rows; if not, pictures go whole
function cuts(renderer) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), gl = renderer.getContext(), out = new Uint8Array(16); c.width = 1; c.height = 4; [40, 100, 160, 220].forEach((v, y) => { g.fillStyle = `rgb(${v},0,0)`; g.fillRect(0, y, 1, 1); });
  const t = new THREE.CanvasTexture(c), fb = gl.createFramebuffer(), S = renderer.state; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; let ok = false;
  try { const B = new Bands(renderer, t); while (!B.step(1)) { /* one row at a time */ }
    S.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture, 0); gl.readPixels(0, 0, 1, 4, gl.RGBA, gl.UNSIGNED_BYTE, out); ok = [220, 160, 100, 40].every((v, y) => Math.abs(out[y * 4] - v) < 3);
  } catch (e) { console.warn('pictures go to the card whole', e); }
  S.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); t.dispose(); return ok;
}

// a picture whose numbers are given up (release): what its owner sees of it stays the same. Asked for again, it is as it was, if its numbers are still to be found
function given(S, L, drawn, own, stub) {
  for (const t of L) {
    const M = t.mipmaps.length > 1 ? t.mipmaps.map(m => ({ width: m.width, height: m.height, own: new WeakRef(m.data) })) : null; if (M) t.mipmaps = M.map(({ width, height }) => ({ width, height, data: null }));
    Object.defineProperty(t, 'needsUpdate', { configurable: true, set(v) {
      if (v !== true) return; if (S.data === stub) { const had = own.deref(); if (!had) { console.warn('a picture that was given up is asked for again:', t.name || t.uuid); return; } S.data = drawn ? had : { ...stub, data: had }; }
      if (M && t.mipmaps[0] && !t.mipmaps[0].data) t.mipmaps = M.map(({ width, height, own }) => ({ width, height, data: own.deref() })); delete t.needsUpdate; t.needsUpdate = true; } });
  }
}

// a small scene of stand-ins: drawing it, none of their triangles, sends their buffers to the card
// (NONE: a program of two lines, one and the same for every kind of shape: nothing is to be waited for here)
const STAND = new THREE.Scene(), EYE = new THREE.PerspectiveCamera(), NONE = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position, 1.); }', fragmentShader: 'precision mediump float; out vec4 c; void main() { c = vec4(0.); }', colorWrite: false, depthWrite: false }), DOT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), NOTHING = { start: 0, count: 0 };

export class Stream {
  constructor(renderer, culler, start, end, room = 0) {
    this.room = room; this.whole = false; this.fit = 0;      // (whole: all of it is over there before the start; fit: how many of the items are)
    this.renderer = renderer; this.culler = culler; this.at = 0; this.look = 0; this.hot = []; this.queue = []; this.sent = 0; this.given = 0; this.start = start;
    const way = []; for (let b = start; b <= end; b += 1) { const p = posAt(b); way.push([b, p.x, p.z]); }
    const items = this.items = [], geos = new Map(), kin = new Map(); this.up = new Set();   /* fields of instances that were sent */ this.floor = start;        // (geos: the last beat each is needed at, and by whom)
    const use = this.use = (map, k, it) => { let u = map.get(k); if (!u) map.set(k, u = { b: -1e9, its: [] }); if (it.b1 > u.b) u.b = it.b1; u.its.push(it); };
    for (const q of culler.rec.values()) {
      const it = { q, b0: start, b1: Infinity, done: false, geos: [], fams: [], inst: [], texs: [] };      // (fams: the same geos, those of one thing together, the finest first)
      if (q.r !== Infinity) {
        const R = (q.r + REACH) ** 2; let a = -1, z = -1;
        for (const [b, x, y] of way) if ((x - q.x) ** 2 + (y - q.z) ** 2 < R) { if (a < 0) a = b; z = b; }
        it.b0 = a < 0 ? Infinity : a; it.b1 = a < 0 ? -Infinity : z;     // (never near the line, in this run: only if the camera comes to look its way)
      }
      q.o.traverse(o => {
        if (!o.geometry) return;
        const strips = o === q.o && q.strips && culler.drawn(o), one = !strips && culler.drawn(o);      // (one: drawn with others like it, by a list that batch.js sends)
        if (strips) { for (const s of strips) { it.geos.push(...s.userData.forms); it.fams.push(s.userData.forms); } it.inst.push(...strips); use(geos, o.geometry, it); (this.cuts || (this.cuts = new Map())).set(o.geometry, [...(this.cuts.get(o.geometry) || []), ...strips]); }
        else { const F = culler.forms(o); it.geos.push(...F); it.fams.push(F); if (F.length > 1) kin.set(o.geometry, new Set([...(kin.get(o.geometry) || []), ...F])); if (o.isInstancedMesh && !one) it.inst.push(o); use(geos, o.geometry, it); }      // (its lighter twins come and go with it: twins.js)
      });
      q.item = it; items.push(it);
    }
    items.sort((a, b) => a.b0 - b.b0);
    // numbers that several shapes share (pack.js): who has them
    const has = new Map(), hold = (f) => { for (const a of [f.index, ...Object.values(f.attributes)]) if (a) { const L = has.get(a); if (!L) has.set(a, new Set([f])); else L.add(f); } }; for (const it of items) for (const g of it.geos) hold(g); for (const g of geos.keys()) hold(g);
    this.common = new Map(); for (const [a, L] of has) if (L.size > 1) this.common.set(a, L);
    // what can be given back, in the order it will be
    this.done = [];
    for (const [g, u] of geos) if (u.b < 1e8) this.done.push({ b: u.b, its: u.its, g, kin: kin.get(g), strips: this.cuts && this.cuts.get(g) });
  }
  // the pictures of everything, once the programs are built
  learn() {
    const texs = this.pics = new Map(), prop = this.renderer.properties;
    for (const it of this.items) { const T = new Set(); it.q.o.traverse(o => { if (o.material) pictures(o, T, prop); }); it.texs = [...T]; for (const t of T) this.use(texs, t, it); }
    const shared = new Map(); for (const t of texs.keys()) shared.set(t.source, (shared.get(t.source) || 0) + 1);
    this.part = new Map(); this.away = 0; this.run = 0;      // (the large pictures that are half over; how many are being unpacked, and for which try)
    const ok = cuts(this.renderer); this.inBands = (t) => ok && shared.get(t.source) === 1 && (t.image.width * t.image.height > BAND || FILE(t.image)) && Bands.can(this.renderer, t);
    for (const [t, u] of texs) if (u.b < 1e8) this.done.push({ b: u.b, its: u.its, t });
    this.measure(); this.all = this.done.filter(d => d.b > -1e8).sort((a, b) => a.b - b.b); for (const d of this.all) { d.end = d.b; d.from = Math.min(...d.its.map(it => it.b0)); } this.done = this.all.slice();
  }
  // the pictures of these things, each once, and what they take
  views(items) { const seen = new Set(), L = []; let n = 0; for (const it of items) for (const t of it.texs) if (!seen.has(t.source)) { seen.add(t.source); L.push(t); n += texBytes(t) * (t.generateMipmaps || t.mipmaps.length > 1 ? 4 / 3 : 1); } return { L, n }; }
  // how many of the things, in the order they come, go into the room there is (what several share counts once). The pictures first, all of them, if they leave room for more
  measure() {
    const seen = new Set(), add = (a) => { const d = a.isInterleavedBufferAttribute ? a.data : a; if (seen.has(d.array)) return 0; seen.add(d.array); return d.array.byteLength; }, V = this.views(this.items); this.album = V.n < this.room * 0.85; let n = this.album ? V.n : 0; this.fit = 0;
    if (this.album) for (const t of V.L) seen.add(t.source);
    // (and the few things with a very large shape in them, which cannot go over in small helpings)
    const take = (it) => { let m = 0; for (const g of it.geos) { if (g.index) m += add(g.index); for (const k in g.attributes) m += add(g.attributes[k]); } for (const s of it.inst) m += add(s.instanceMatrix) + (s.instanceColor ? add(s.instanceColor) : 0); return m; };
    this.heavy = this.album ? this.items.filter(it => it.geos.some(g => geoBytes(g) > HEAVY)) : []; const was = new Set(seen), h = this.heavy.reduce((m, it) => m + take(it), 0); if (h < (this.room - n) / 2) n += h; else { this.heavy = []; seen.clear(); for (const q of was) seen.add(q); } for (const it of this.items) it.keep = false; for (const it of this.heavy) it.keep = true;
    for (const it of this.items) {
      n += take(it);
      for (const t of it.texs) if (!seen.has(t.source)) { seen.add(t.source); n += texBytes(t) * (t.generateMipmaps || t.mipmaps.length > 1 ? 4 / 3 : 1); }
      if (n > this.room) break; this.fit++; }
    this.bytes = n; this.whole = this.fit === this.items.length;
  }
  worn(L) { const T = new Set(), S = new Set(); for (const m of L) pictures({ material: m }, T, this.renderer.properties); for (const t of T) S.add(t.source); return S; }
  // What the rehearsal drew, as a list that can be written down (programs.json): all shapes and all pictures in the order they come, so many
  // left out, so many drawn, so many left out ... told: read back, for the same level; null if it has other shapes or pictures
  order() { const G = new Set(), S = new Set(); for (const it of this.items) { for (const g of it.geos) G.add(g); for (const t of it.texs) S.add(t.source); } return [[...G], [...S]]; }
  tell(used, worn) { const L = this.order(), had = [used, this.worn(worn)]; return L.map((A, i) => { const R = [0]; let on = false; for (const g of A) { if (had[i].has(g) !== on) { on = !on; R.push(0); } R[R.length - 1]++; } return R; }); }
  told(list) { const L = this.order(); return list && L.every((A, i) => A.length === list[i].reduce((a, n) => a + n, 0)) ? L.map((A, i) => { const S = new Set(); let at = 0; list[i].forEach((n, k) => { if (k % 2) for (let j = 0; j < n; j++) S.add(A[at + j]); at += n; }); return S; }) : null; }
  // Where there is no room for all: from now on only what the rehearsal drew (used: shapes, worn: materials), and of each thing also the
  // forms one finer and one lighter, for a view that is a little off or a tree that shoots by between two strides. The rest would lie
  // there from the start to the end and never be seen
  // (list: the same as it was written down beforehand, told())
  only(used, worn, list = null) {
    const [had, src] = list || [used, this.worn(worn)]; used = had; this.every = this.items;
    for (const it of this.items) { it.had = [it.geos, it.texs]; const G = new Set(); for (const F of it.fams) { const a = F.findIndex(g => used.has(g)), z = F.findLastIndex(g => used.has(g)); if (a >= 0) for (const g of F.slice(Math.max(0, a - 1), z + 2)) G.add(g); } it.geos = [...G]; it.texs = it.texs.filter(t => src.has(t.source)); }
    this.items = this.every.filter(it => it.geos.length || it.texs.length); this.at = this.look = 0; this.measure();
  }
  // What the card has it has: the page's own copy of a picture that stays there to the end is given up (a phone's memory: a third of all that is kept). It
  // is only let go, not wiped out: if whoever painted it still holds it and paints on, it is found again and sent as ever
  release() {
    if (!this.album || this.hot.length || this.queue.length || this.away || this.part.size) return 0; const prop = this.renderer.properties, by = new Map(); let won = 0; for (const t of this.pics.keys()) { const L = by.get(t.source); if (L) L.push(t); else by.set(t.source, [t]); }
    for (const [S, L] of by) {
      const i = S.data, p = prop.has(S) ? prop.get(S) : null, drawn = !!i && typeof i.getContext === 'function'; if (!i || !(i.data || drawn) || !p || p.__version !== S.version || L.some(t => t.isRenderTargetTexture || !prop.has(t) || prop.get(t).__version !== t.version || texBytes(t) < 6e4)) continue;
      won += texBytes(L[0]); given(S, L, drawn, new WeakRef(drawn ? i : i.data), S.data = { width: i.width, height: i.height, depth: i.depth, data: null });
    }
    return won;
  }
  // the screen was turned: another view, in which other things may show. Everything counts again, and goes over as the line gets near it
  wider() {
    if (!this.every) return; for (const it of this.every) { [it.geos, it.texs] = it.had; it.had = null; it.done = false; } this.items = this.every; this.every = null; this.whole = false; this.at = this.look = 0;
  }
  // the line starts again at b, in the same level (rewind.js). What is on the card stays there, but for what lies far
  // ahead of the new place: on a long way back that would be held twice over.
  back(b) {
    if (!this.part) return;      // (nothing has been learned yet)
    if (this.whole) { this.start = b; return; }
    for (const [t, B] of this.part) { B.end(); const p = this.renderer.properties; if (p.has(t) && p.get(t).__version !== t.version) t.dispose(); } this.part.clear(); this.run++;
    this.hot = []; this.queue = []; this.at = 0; this.look = 0; for (const it of this.items) it.done = false;
    for (const d of this.all) { d.b = d.end; if (d.from > b + AHEAD + 20 && !this.stays(d) && this.has(d)) this.give(d); }
    this.done = this.all.slice(); this.start = b; this.advance(b, 14);
  }
  stays(d) { return d.t ? this.album : d.its.some(it => it.keep); }         // (sent before the start, and there to the end)
  has(d) { return d.g ? onCard(d.g) || !!(d.kin && [...d.kin].some(onCard)) || !!(d.strips && d.strips.some(s => s.userData.forms.some(onCard))) : this.renderer.properties.has(d.t); }
  // a shape leaves the card, but not the numbers that another one there draws with
  off(g) {
    const at = g.attributes, I = g.index, C = this.common, need = (a) => { const L = C.get(a); if (L) for (const h of L) if (h !== g && onCard(h)) return true; return false; }, keep = {}; let less = false;
    for (const k in at) if (need(at[k])) less = true; else keep[k] = at[k]; if (less) g.attributes = keep; if (I && need(I)) g.index = null; try { g.dispose(); } finally { g.attributes = at; g.index = I; }
  }
  give(d) {
    if (d.t) { d.t.dispose(); return; }
    this.given += geoBytes(d.g); if (d.strips) for (const s of d.strips) { this.up.delete(s); for (const g of s.userData.forms) this.off(g); s.dispose(); } this.off(d.g); if (d.kin) for (const g of d.kin) this.off(g); for (const it of d.its) for (const s of it.inst) if (s.geometry === d.g) { this.up.delete(s); s.dispose(); }
  }
  want(it, soon) { if (it.done) return; it.done = true; const add = (e) => { (soon ? this.hot : this.queue).push(e); };        // (first asked, first sent)
    const by = new Map(); for (const s of it.inst) { const g = s.userData.forms ? s.userData.forms[0] : s.geometry; by.set(g, [...(by.get(g) || []), s]); }
    for (const g of new Set(it.geos)) add({ g, inst: by.get(g) || null });
    for (const t of it.texs) add({ t }); }
  // a picture as it came over the net is unpacked first, beside the game: a browser would do it while the frame waits
  unpack(e, L) {
    const t = e.t, run = this.run; this.away++;
    createImageBitmap(t.image, { imageOrientation: t.flipY ? 'flipY' : 'none', premultiplyAlpha: t.premultiplyAlpha ? 'premultiply' : 'none', colorSpaceConversion: 'none' })
      .then((b) => { e.from = b; }, () => { e.whole = true; }).then(() => { this.away--; if (run === this.run) L.unshift(e); else if (e.from) e.from.close(); });
  }
  // send up to so many bytes; true while there is more
  send(max) {
    let n = 0, pics = 0; const kids = [];
    while (this.hot.length || this.queue.length) {
      const L = this.hot.length ? this.hot : this.queue, e = L[0];
      if (e.t && (this.part.has(e.t) || !this.renderer.properties.has(e.t) && e.t.version > 0 && !e.whole && this.inBands(e.t))) {
        if (n) break; if (!this.part.has(e.t)) { if (FILE(e.t.image) && !e.from) { L.shift(); this.unpack(e, L); continue; } this.part.set(e.t, new Bands(this.renderer, e.t, e.from)); }
        const B = this.part.get(e.t), all = max > MUCH, dots = all ? Infinity : BAND; n += Math.min(texBytes(e.t), dots * 4); if (B.step(dots)) { this.part.delete(e.t); L.shift(); } if (all) continue; break;
      }
      if (e.t) {
        if (!this.renderer.properties.has(e.t) && e.t.version > 0 && !e.t.isRenderTargetTexture) {
          const by = texBytes(e.t); if (n && n + by > max * 4) break;
          this.renderer.initTexture(e.t); n += by; pics++; }
        L.shift(); if (pics) break; continue;                    // (a picture costs more than its bytes: one a frame)
      }
      if (onCard(e.g) && !(e.inst && e.inst.some(s => !this.up.has(s)))) { L.shift(); continue; }          // (there already: it was not given back since)
      const by = geoBytes(e.g) + (e.inst ? e.inst.reduce((a, s) => a + s.instanceMatrix.array.byteLength, 0) : 0);
      if (n && n + by > max) break;
      if (e.inst) for (const s of e.inst) { const d = new THREE.InstancedMesh(e.g, NONE, 0); d.instanceMatrix = s.instanceMatrix; d.instanceColor = s.instanceColor; d.count = 1; kids.push(d); }
      else kids.push(new THREE.Mesh(e.g, NONE));
      n += by; if (e.inst) for (const s of e.inst) this.up.add(s); L.shift(); if (n >= max || kids.length > 60) break;
    }
    if (kids.length) {
      const r = this.renderer, prev = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate, S = STAND;
      const was = kids.map(k => k.geometry.drawRange); for (const k of kids) { k.frustumCulled = false; k.matrixAutoUpdate = false; k.geometry.drawRange = NOTHING; }
      S.children = kids; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(DOT); r.render(S, EYE); r.setRenderTarget(prev); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; S.children = [];
      for (let i = kids.length - 1; i >= 0; i--) kids[i].geometry.drawRange = was[i];
    }
    this.sent += n; return this.hot.length + this.queue.length + this.away > 0;
  }
  // The drawing of samples (warm.js) would send their pictures too, from all over the level: before it, those the first bars
  // do not show are emptied (three.js makes room for them, and sends nothing); after it, the room is given back
  hollow(scene, b) {
    const need = new Set(), R = this.culler.root, other = new Set(); for (const c of [...scene.children.filter(c => c !== R), ...R.children.filter(c => !this.culler.rec.has(c))]) c.traverse(o => { if (o.material) pictures(o, other, this.renderer.properties); });
    for (const t of other) need.add(t.source); for (const [t, u] of this.pics) if (u.its.some(it => it.b0 <= b + 14)) need.add(t.source);
    this.empty = [...this.pics.keys()].filter(t => !need.has(t.source)); for (const t of this.empty) t.source.dataReady = false;
  }
  trim() { for (const t of this.empty || []) { t.source.dataReady = true; t.dispose(); } this.empty = null; }
  // everything the first bars show, before the start; the title or the card is up, so the helpings are larger. What is seen first goes first; stop(): when that is over there, the rest goes while the line runs (tick)
  prime(b, onStep = null, stop = null) {
    this.trim(); this.advance(b, 14); const near = this.queue.length; if (this.album) for (const t of this.views(this.items).L) this.queue.push({ t }); for (const it of this.heavy) this.want(it, false); while (this.at < this.fit) { const it = this.items[this.at++]; if (this.whole || it.b1 >= this.start - BEHIND) this.want(it, false); } return this.flush(onStep, stop && ((left, all) => stop() && left <= all - near)); }
  // (rehearse.js goes through all of it: where there is no room, what it has passed is given back at once; from: the place the line will start at)
  shed(b, from) { for (const d of this.all) { if (d.end + BEHIND > b) break; if (d.g && d.from > from + 14 && this.has(d)) this.give(d); } }
  flush(onStep = null, stop = null) {
    const all = Math.max(1, this.queue.length + this.hot.length);
    return new Promise(done => { const step = () => { const t = performance.now(); let more; do more = this.send(this.gentle ? 1.5e6 : 4e6); while (more && !this.gentle && this.hot.length + this.queue.length && performance.now() - t < 14);
      if (onStep) onStep(1 - (this.queue.length + this.hot.length) / all); if (more && stop && stop(this.hot.length + this.queue.length, all)) { this.owes = true; done(); } else if (more) (this.hot.length + this.queue.length ? rest().then(step) : setTimeout(step, 4)); else done(); }; step(); });
  }
  advance(b, ahead) { while (this.at < this.items.length && this.items[this.at].b0 <= b + ahead) { const it = this.items[this.at++]; if (it.b1 >= this.start - BEHIND) this.want(it, false); } }      // (long behind the place this try starts from: only if the camera comes to look its way)
  // once a frame, just after a picture is drawn (the culler's view is this picture's)
  tick(b) {
    if (this.owes && !this.hot.length && !this.queue.length && !this.away && !this.part.size) { this.owes = false; this.release(); }
    if (!this.pics || this.whole && !this.hot.length && !this.queue.length && this.at >= this.items.length) return;          // (its programs are still being built; or all of it is there)
    this.advance(b, AHEAD);
    // the camera may look further than that (the sky shots, the high views): whatever is nearly in the picture is wanted at once
    const I = this.items, C = this.culler, on = C.shadeOn; C.shadeOn = false;
    for (let n = Math.min(I.length, 1 + (I.length >> 4)); n > 0; n--) { const it = I[this.look = (this.look + 1) % I.length], q = it.q; if (!it.done && q.o.visible && C.sees(q.x, q.y, q.z, q.r + 40)) this.want(it, !(q.clip && C.gone(q.clip, q.x, q.y, q.z, q.r))); }
    if (this.hot.length || this.queue.length) this.send(this.hot.length ? MUCH : HELP);
    else if (this.at < this.items.length) for (let n = 0; n < 6 && this.done.length && this.done[0].b + BEHIND < Math.min(b, this.floor); n++) {
      const d = this.done.shift();
      if (this.stays(d) || !this.has(d)) continue;
      if (d.its.some(it => C.sees(it.q.x, it.q.y, it.q.z, it.q.r + 20))) { d.b = b - BEHIND + 4; const i = this.done.findIndex(e => e.b > d.b); this.done.splice(i < 0 ? this.done.length : i, 0, d); continue; }   // (still in the picture: asked again in a while)
      this.give(d);
    }
    C.shadeOn = on;
  }
}
