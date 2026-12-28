// Small things that only this chapter tells.
import * as THREE from 'three';
import { canvasTex, once, held, clamp } from 'models/core.js';
import { smooth } from 'places/land.js';
import { NAME } from './m_name.js';

// the film's name in the clear sky under the comet's tail, to the right of its two heads, while nobody taps: white, a thin old-style print, a small line beneath
const print = () => once('the name', () => canvasTex(2048, 640, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  NAME.forEach((d, i) => { g.save(); g.translate(140 + i * 430, 380); g.scale(0.38, -0.38); g.fill(new Path2D(d)); g.restore(); }); g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.arc(1846, 372, 30, 0, 7); g.stroke();
  g.font = '700 64px Helvetica, Arial, sans-serif'; [...'your name.'].forEach((c, i) => g.fillText(c, 700 + i * 72, 540)); }));
// It stands still upon the screen (Jerry, 12-28), whatever the camera does: its place among the things (o.position) only tells what is drawn that it is in the picture.
export function title(W, from, to) {
  const at = { value: new THREE.Vector4() }, m = new THREE.MeshBasicMaterial({ map: print(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'the name';
  m.onBeforeCompile = (s) => { s.uniforms.uAt = at; s.vertexShader = 'uniform vec4 uAt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position = vec4(uAt.xy + position.xy * uAt.zw, 0.0, 1.0);'); };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), st = held({ a: 0 }); o.name = 'the name'; o.renderOrder = 8; o.visible = false; W.add(o);
  W.each((b, dt, t, h) => { const a = smooth((b - from) / 1.1) * (1 - smooth((b - to + 1) / 1)); st.a = a; o.visible = a > 0.01; if (!o.visible) return; m.opacity = clamp(a);
    const wide = innerWidth / innerHeight, tall = wide < 1, x = tall ? 0 : 0.35, w = tall ? 0.86 : Math.min(0.22 * 3.2 / wide, 0.98 - x); at.value.set(x, tall ? -0.07 : 0.17, w, w * wide / 3.2);
    const y = tall ? 0.985 : 1.22; o.position.set(h.x + Math.cos(y) * 60, tall ? 26.5 : 29, h.z + Math.sin(y) * 60); o.scale.setScalar(20); });
}
