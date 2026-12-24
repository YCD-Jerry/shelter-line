// What a tap does to the way itself: the stretch from this corner to the next grows bright and fades again. No ring, no dot, no
// drifting specks over it, no mark of any kind (Jerry, 2026-12-24); it is told by its bends and by light alone. A place that still
// asks for a ring on a corner (land.js) gets this instead.
//   const lit = stretch(W, b0, b1, { colour, power, half });  W.onTap(q.beat, () => lit.go(q))
import * as THREE from 'three';
import { tween, held } from 'models/core.js';
import { P } from 'engine/path.js';

const SLOTS = 4;      // (quick taps: the last few stretches fade side by side)
export function stretch(W, b0, b1, { colour = 0xffffff, power = 0.6, half = 0.62, secs = 0.9, y = 0.045 } = {}) {
  const pos = [], loc = [], ix = [], no = new Map();
  for (let i = 1; i < P.length - 1; i++) { const q = P[i], n = P[i + 1]; if (q.beat < b0 || q.beat >= b1) continue;
    const k = pos.length / 3, l = Math.abs(n.x - q.x) + Math.abs(n.z - q.z), A = Math.abs(n.x - q.x) > Math.abs(n.z - q.z); no.set(q.beat, i);      // (cut slantwise at both corners, as the way is: places/way.js)
    for (const [p, s] of [[q, 0], [n, l]]) for (const e of [-1, 1]) { pos.push(p.x - e * half, 0, p.z + e * half); loc.push(i, s, e); } if (A) ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); else ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const on = held(Array.from({ length: SLOTS }, () => new THREE.Vector2(-1, 0))), st = held({ next: 0 }), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aStretch', new THREE.Float32BufferAttribute(loc, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, uniforms: { col: { value: new THREE.Color(colour) }, on: { value: on } },
    vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec3 aStretch; varying vec3 vS; void main() { vS = aStretch; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: `#include <common>\n#include <clipping_planes_pars_fragment>\nuniform vec3 col; uniform vec2 on[${SLOTS}]; varying vec3 vS; void main() {\n#include <clipping_planes_fragment>\n float a = 0.0; for (int i = 0; i < ${SLOTS}; i++) if (abs(on[i].x - vS.x) < 0.5) a = max(a, on[i].y); a *= 1.0 - smoothstep(0.72, 1.0, abs(vS.z)); if (a < 0.004) discard; gl_FragColor = vec4(col, a); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; o.name = 'the stretch ahead'; W.add(o, 0, 0, { y }); o.visible = false; const dark = () => on.every(v => v.y <= 0);
  return { go(q) { const v = on[st.next]; st.next = (st.next + 1) % SLOTS; v.set(no.get(q.beat) ?? -1, power); o.visible = true; tween(secs, (t) => { v.y = power * (1 - t) * (1 - t); if (t >= 1 && dark()) o.visible = false; }); } };
}
