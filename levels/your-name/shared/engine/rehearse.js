// The whole part once behind the curtain, before it is played. Building every program (warm.js) is not all a driver does: it
// finishes each one the first time something is drawn with it, for that kind of corner data, that kind of target, those blends,
// and on Windows that takes longest of all. And what a scene makes as it goes (a light that comes on, a cut, the same thing in a
// mirror) no list of materials knows. Windows, too, only brings a shape's corners to the card when they are first drawn, however
// long ago they were handed over. So the line runs through the level in long strides (main.js through()), everything
// happens as in play, and each draw that is the first of its kind, or of its shape, is made, with one triangle of it and into a tiny
// target like the real one. All others are left out: a stride costs a few thousandths of a second, whatever stands in it.
// Few strides bring anything new. Which ones do is written down once (news: a new kind of draw, or only another shape; tools/programs.cjs puts
// it into programs.json), and the player's device lays out only those; and one at every whole beat besides, if anything at all in the part has been
// changed since (files.json, code). A phone needs the new kinds alone: its shapes are on the card already, or, where there is no room for all of them, which ones will be drawn is written down as well (stream.js, tell).
import * as THREE from 'three';
import { breath } from './steps.js';

// what a shape's numbers look like to the card
const SIGN = new WeakMap(), ids = new Map(), sign = (g) => { let s = SIGN.get(g); if (s === undefined) {
  let k = g.index ? g.index.array.BYTES_PER_ELEMENT + '' : '0'; for (const n of Object.keys(g.attributes).sort()) { const a = g.attributes[n], d = a.isInterleavedBufferAttribute ? a.data : a; k += `|${n}${a.itemSize}${d.array.constructor.name}${+a.normalized}.${d.stride || 0}.${a.offset || 0}.${d.isInstancedInterleavedBuffer || a.isInstancedBufferAttribute ? d.meshPerAttribute : 0}`; }
  if (!ids.has(k)) ids.set(k, ids.size + 1); SIGN.set(g, s = ids.get(k)); } return s; };
const ONE = { start: 0, count: 3 };
// down: it is being rehearsed. What moves by itself from picture to picture and is drawn alike however it hangs (cloth) may stand still meanwhile
export const CURTAIN = { down: false };

export class Rehearsal {
  constructor(renderer, post) {
    this.r = renderer; this.post = post; this.seen = new Map(); this.shapes = new WeakSet(); this.used = new Set(); this.worn = new Set(); this.on = false; this.made = 0; this.calls = 0; this.tris = 0; this.most = 0; this.kinds = 0; this.had = 0; this.news = { kinds: [], shapes: [] };
    const S = post.scene; this.rt = new THREE.WebGLRenderTarget(16, 16, { type: S.texture.type, depthBuffer: true, samples: S.samples, resolveDepthBuffer: S.resolveDepthBuffer }); if (S.depthTexture) this.rt.depthTexture = new THREE.DepthTexture(16, 16);
    const direct = this.direct = renderer.renderBufferDirect, me = this;
    this.draw = function (cam, scene, g, m, o, group) {
      if (me.on) { me.used.add(g); me.worn.add(m); }
      const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0; me.calls++; me.tris += n / 3 * (o.isInstancedMesh ? o.count : 1);
      const k = ((((sign(g) * 4 + (scene === null ? 1 : this.getRenderTarget() === me.rt ? 0 : 2)) * 8 + (o.isInstancedMesh ? 1 : 0) + (o.instanceColor ? 2 : 0) + (o.isSkinnedMesh ? 4 : 0)) * 4 + (m.clippingPlanes ? m.clippingPlanes.length : 0)) * 8 + (m.transparent ? 1 : 0) + (m.depthWrite ? 2 : 0) + (m.depthTest ? 4 : 0)) * 32 + m.side * 8 + m.blending;
      let S = me.seen.get(m); if (!S) me.seen.set(m, S = new Set()); const own = scene === null ? false : o.isInstancedMesh && !me.shapes.has(o) || !me.shapes.has(g); if (S.has(k)) { if (!own) return; } else { S.add(k); me.kinds++; } if (own) { me.shapes.add(g); if (o.isInstancedMesh) me.shapes.add(o); } me.made++;
      const was = g.drawRange; ONE.start = group ? group.start : 0; g.drawRange = ONE; try { direct.call(this, cam, scene, g, m, o, group); } finally { g.drawRange = was; }
    };
  }
  // stride i has been laid out; made, kinds: what there was before it. (used: a shape that only throws a shadow is not made, but it is needed as well: stream.js, only)
  note(i, made, kinds) { const n = this.used.size + this.worn.size; if (this.kinds > kinds) this.news.kinds.push(i); else if (this.made > made || n > this.had) this.news.shapes.push(i); this.had = n; }
  // one stride's picture: before: what is drawn ahead of it (mirrors, lamps)
  picture(scene, cam, culler, before) {
    const r = this.r; this.calls = this.tris = 0; this.on = true; r.renderBufferDirect = this.draw; r.shadowMap.needsUpdate = culler.shadowNow = true;
    try { for (const f of before) f(r, cam, scene); culler.begin(cam); try { r.setRenderTarget(this.rt); r.render(scene, cam); } finally { culler.end(); } } finally { this.on = false; r.renderBufferDirect = this.direct; r.setRenderTarget(null); }
  }
  end() { this.rt.dispose(); this.seen.clear(); }
}

// until the card has done all it was asked to, without holding up the page (stop(): or until it is time to go on all the same)
export async function caughtUp(gl, stop = null) {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!s) return;
  for (let i = 0; i < (stop ? 4000 : 1500) && !(stop && stop()); i++) { await (i < 4 ? breath() : new Promise(r => setTimeout(r, 4))); if (gl.isContextLost() || gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED) break; } gl.deleteSync(s);
}
