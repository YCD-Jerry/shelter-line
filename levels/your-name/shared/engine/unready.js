// Ready or not, after ten seconds the opening picture stands (Jerry, 12-30). On a slow card some programs are still being translated then: to draw a thing with one of them would hold
// up the picture until it is done, seconds perhaps. So such a thing is left out of the picture until its program is there, and what is needed first is translated first
// (early.js, order). As soon as all are there this steps aside: it costs nothing where nobody is late.
//   const U = new Unready(renderer, scene, () => ahead)      before anything else is laid round renderer.renderBufferDirect (kinds.js, faces.js, rehearse.js). scene: only what stands in it, and its shadows (ahead: early.js)
//   U.on = true                          from now on nobody waits for a program
//   U.need(m)                            this material is always waited for (the line)
import { SOON } from './early.js';

export class Unready {
  constructor(renderer, scene, ahead) {
    const direct = renderer.renderBufferDirect, of = renderer.properties, me = this; this.on = false; this.left = 0; this.fine = new WeakSet(); this.musts = new WeakSet();
    const late = (m) => { const P = of.get(m).programs, A = ahead(); if (P) for (const q of P.values()) if (A ? A.late(q) : !q.isReady()) return true; if (P) me.fine.add(m); return false; };
    renderer.renderBufferDirect = function (cam, s, g, m, o, group) {
      if (!me.on || s && s !== scene || me.musts.has(m)) return direct.call(this, cam, s, g, m, o, group);
      // (a shadow, s = null: not without the thing that throws it)
      if (!me.fine.has(m) && late(m) || !s && [].concat(o.material).some(q => q && !me.fine.has(q) && late(q))) { me.left++; return; }
      // (nobody has asked for its program yet, a shadow's for instance, or it needs another one than it had: it is asked for now, and used when it is there)
      const A = ahead(); if (!A) return direct.call(this, cam, s, g, m, o, group); A.soft = true; try { direct.call(this, cam, s, g, m, o, group); } catch (e) { if (e !== SOON) throw e; me.fine.delete(m); me.left++; } finally { A.soft = false; }
    };
  }
  need(m) { this.musts.add(m); }
}
