// Tiny real-time tween engine, the shared easing curves, and ctx.fx: the action vocabulary every
// section shares (docs/handoff.md "动作词汇"), so a tap feels the same everywhere.
// Every action starts the moment it is called and lands in 0.15-0.3 s by default.
import * as THREE from 'three';

const tweens = [];
export function tween(dur, fn, delay = 0) { const tw = { t: -delay, dur, fn }; tweens.push(tw); return tw; }
export function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt;
    if (tw.t < 0) continue;
    const k = Math.min(1, tw.t / tw.dur);
    try { tw.fn(k); } catch (e) { tweens.splice(i, 1); console.error(e); continue; }
    if (k >= 1) tweens.splice(i, 1);
  }
}
export function clearTweens() { tweens.length = 0; }

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const ease = {
  out: k => 1 - Math.pow(1 - k, 3),
  inOut: k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  back: k => { const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  bounce: k => 1 - Math.exp(-6 * k) * Math.cos(11 * k),      // overshoot and settle: a landing
  pulse: k => Math.sin(Math.PI * k),
};

// ---------------------------------------------------------------- ctx.fx
// obj: any Object3D. Options are all optional. Each returns the tween (rarely needed).
export const fx = {
  // pop: scale up past full size and settle back (an object appearing, or a thump on one that is there)
  pop(obj, { dur = 0.3, from = 0, to = null } = {}) {
    const s = to ?? obj.userData.fxScale ?? (obj.userData.fxScale = obj.scale.clone());
    const S = s.isVector3 ? s : new THREE.Vector3(s, s, s);
    return tween(dur, k => {
      const f = from + (1 - from) * ease.back(k);
      obj.scale.copy(S).multiplyScalar(Math.max(0.001, f));
      obj.visible = true;
    });
  },
  // rise: come up from below and land with a small bounce
  rise(obj, { from = 4, dur = 0.3 } = {}) {
    const y = obj.userData.fxY ?? (obj.userData.fxY = obj.position.y);
    obj.visible = true;
    return tween(dur, k => { obj.position.y = y - from * (1 - ease.bounce(k)); });
  },
  // fall: drop from above and thump on landing
  fall(obj, { from = 8, dur = 0.25 } = {}) {
    const y = obj.userData.fxY ?? (obj.userData.fxY = obj.position.y);
    obj.visible = true;
    return tween(dur, k => { obj.position.y = y + from * (1 - ease.bounce(k)); });
  },
  // grow: from the root (the object's origin) up to full size, a little overshoot
  grow(obj, { dur = 0.3, axis = 'y' } = {}) {
    const s = obj.userData.fxScale ?? (obj.userData.fxScale = obj.scale.clone());
    obj.visible = true;
    return tween(dur, k => {
      const f = Math.max(0.001, ease.back(k));
      obj.scale.copy(s); obj.scale[axis] = s[axis] * f;
      if (axis === 'y') { obj.scale.x = s.x * Math.min(1, 0.4 + f); obj.scale.z = s.z * Math.min(1, 0.4 + f); }
    });
  },
  // glow: a material (or an object whose materials) flashes and fades back
  glow(target, { peak = 3, dur = 0.6, color = null } = {}) {
    const mats = [];
    if (target.isMaterial) mats.push(target);
    else target.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.push(m)); });
    const base = mats.map(m => {
      if (m.emissive && !m.userData.fxEm) m.userData.fxEm = { c: m.emissive.clone(), i: m.emissiveIntensity ?? 1 };
      return m.userData.fxEm;
    });
    return tween(dur, k => {
      const a = k < 0.12 ? k / 0.12 : Math.exp(-(k - 0.12) * 5);
      mats.forEach((m, i) => {
        if (!m.emissive || !base[i]) return;
        if (color) m.emissive.copy(base[i].c).lerp(color, a); else if (base[i].c.getHex() === 0) m.emissive.setRGB(1, 1, 1);
        m.emissiveIntensity = base[i].i + peak * a;
        if (k >= 1) { m.emissive.copy(base[i].c); m.emissiveIntensity = base[i].i; }
      });
    });
  },
  // sweep: a light (or any object) travels from one point to another; or call with fn for a custom sweep
  sweep(obj, { from, to, dur = 0.5, fn = null } = {}) {
    if (fn) return tween(dur, k => fn(ease.inOut(k)));
    const a = from ? from.clone() : obj.position.clone(), b = to ? to.clone() : obj.position.clone();
    obj.visible = true;
    return tween(dur, k => obj.position.lerpVectors(a, b, ease.inOut(k)));
  },
};
