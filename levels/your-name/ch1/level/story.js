// Small things that only this chapter tells.
import * as THREE from 'three';
import { canvasTex, once, held, clamp } from 'models/core.js';
import { smooth } from 'places/land.js';
import { NAME } from './m_name.js';

// the film's name in the clear sky under the comet's tail, to the right of its two heads, while nobody taps: white, a thin old-style print, a small line beneath
const print = () => once('the name', () => canvasTex(2048, 640, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  NAME.forEach((d, i) => { g.save(); g.translate(140 + i * 430, 380); g.scale(0.38, -0.38); g.fill(new Path2D(d)); g.restore(); }); g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.arc(1846, 372, 30, 0, 7); g.stroke();
  g.font = '700 64px Helvetica, Arial, sans-serif'; [...'your name.'].forEach((c, i) => g.fillText(c, 700 + i * 72, 540)); }));
export function title(W, from, to) {
  const m = new THREE.SpriteMaterial({ map: print(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }), o = new THREE.Sprite(m), st = held({ a: 0 }); o.name = 'the name'; o.renderOrder = 8; o.visible = false; W.add(o);
  W.each((b, dt, t, h) => { const a = smooth((b - from) / 1.1) * (1 - smooth((b - to + 1) / 1)); st.a = a; o.visible = a > 0.01; if (!o.visible) return; m.opacity = clamp(a); const d = 60, tall = innerHeight > innerWidth, w = tall ? 27 : 62, y = tall ? 0.985 : 1.22; o.position.set(h.x + Math.cos(y) * d, tall ? 26.5 : 29, h.z + Math.sin(y) * d); o.scale.set(w, w * 640 / 2048, 1); });
}
