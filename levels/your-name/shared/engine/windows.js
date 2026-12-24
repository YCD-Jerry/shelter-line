// The sun, or the moon, that comes into a room by its windows and nowhere else. Never draw patches of light on the floor:
// they lie flat under everything, and the eye sees at once that no window made them. Here every window of a place is
// drawn, from straight above, the way its light falls along the sun's own slant, into one picture that travels with the
// line; every material looks up once, at the spot its own ray would reach the floor, whether glass is on that ray
// (look.js). So the bars of a window climb over books, chairs and walls as they would, and turn when the sun does.
//
//   W.window(x, z, ry, { width: 4.6, height: 8, sill: 1 });     the window stands at (x, z) and looks into the room along ry
//     cols, rows, bar: its panes, and how much of one the frame takes; curtain: how much of each side a curtain, drawn aside, takes away
//     name, paint(g, w, h): a window drawn by hand instead (white lets the sun through), under a name of its own
//     wide: how many metres round the line the light is worked out for (84). More for a room built bigger than life
//     mid: [x, z], the middle of that stretch, if it need not go along with the line: a small room gets finer edges by it (wide: 20)
//
// What is out of that light keeps a tenth of the sun, so the shade has a colour. Any number of windows costs one look-up;
// a level without one pays nothing. Walls and windows themselves should throw no shadow (castShadow = false): this is it.
import * as THREE from 'three';
import { canvasTex } from 'models/core.js';
import { WINLIGHT, LOOK } from './look.js';

const N = 1024, WIDE = 84;            // the picture's size, and how many metres it covers unless a window asks for more
export class Windows {
  constructor(W) {
    this.W = W; this.L = []; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1); this.dark = new THREE.Color(0); this.was = new THREE.Color(); this.M = new THREE.Matrix4();
    this.rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }); WINLIGHT.uLkWinT.value = this.rt.texture; WINLIGHT.on = true;
  }
  add(x, z, ry, { width = 4.6, height = 8, sill = 1, cols = 4, rows = 4, bar = 0.2, curtain = 0.16, name = '', paint = null, wide = WIDE, mid = null } = {}) { this.L.push({ x, z, c: Math.cos(ry), s: Math.sin(ry), w: width, y0: sill, h: height - sill, cols, rows, bar, curtain, paint, wide, mid, key: name || [cols, rows, bar, curtain].join(), place: this.W.places.indexOf(this.W.cur) }); }
  glass({ cols, rows, bar, curtain, paint }) {
    return canvasTex(paint ? 512 : 128, 256, (g, w, h) => { if (paint) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return paint(g, w, h); } g.filter = 'blur(1.5px)'; const a = w / cols, b = h / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = '#fff'; g.fillRect((i + bar / 2) * a, (j + bar / 2) * b, a * (1 - bar), b * (1 - bar)); }
      if (!curtain) return; g.filter = 'blur(4px)'; g.fillStyle = 'rgba(0,0,0,.72)'; for (const s of [0, 1]) g.fillRect(s ? w * (1 - curtain) : -9, -9, w * curtain + 9, h + 18); });
  }
  // once, when the whole level stands (world.js build), so that rewind.js knows it (see lamps.js)
  make() { this.kinds = new Map(); const geo = new THREE.PlaneGeometry(1, 1); for (const l of this.L) { if (!this.kinds.has(l.key)) { const n = this.L.filter(q => q.key === l.key).length, m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: this.glass(l), side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation }), n); m.count = 0; m.frustumCulled = false; this.scene.add(m); this.kinds.set(l.key, m); } l.mesh = this.kinds.get(l.key); } }
  // before each picture. (O: the picture's middle (x, z) and its width; G: how much this holds in the place the line is leaving and in the one it enters)
  draw(r, head, beat) {
    const { M } = this, e = M.elements, S = LOOK.uLkSunD.value, F = this.W.fronts.findIndex(f => beat < f.q.from + 1.0), at = F < 0 ? this.W.fronts.length : F; let any = 0, wide = 0, mid = null;
    for (const l of this.L) if (l.place === at || l.place === at + 1) { wide = Math.max(wide, l.wide); mid = l.mid || mid; } wide = wide || WIDE; const cell = wide / N, x = Math.round((mid ? mid[0] : head.x + 14) / cell) * cell, z = Math.round((mid ? mid[1] : head.z + 14) / cell) * cell; for (const m of this.kinds.values()) m.count = 0;
    const has = (p) => this.L.some(l => l.place === p) ? 1 : 0, moving = LOOK.uLkSweep.value.z > 0.5; WINLIGHT.uLkWinG.value.set(has(at), moving ? has(at + 1) : has(at));
    for (const l of this.L) { if (l.place !== at && l.place !== at + 1 || S.x * l.s + S.y * l.c > -0.05) continue;             // (the sun must stand behind it)
      const y = l.y0 + l.h / 2, X = l.x - S.x * y - x, Z = l.z - S.y * y - z; if (Math.abs(X) > wide / 2 + l.h * 3 || Math.abs(Z) > wide / 2 + l.h * 3) continue;
      M.identity(); e[0] = l.c * l.w / wide; e[1] = -l.s * l.w / wide; e[4] = -S.x * l.h / wide; e[5] = -S.y * l.h / wide; e[12] = X / wide; e[13] = Z / wide; l.mesh.setMatrixAt(l.mesh.count++, M); any++; }
    WINLIGHT.uLkWinO.value.set(x, z, wide); for (const m of this.kinds.values()) if (m.count) m.instanceMatrix.needsUpdate = true;
    const t = r.getRenderTarget(), a = r.getClearAlpha(); r.getClearColor(this.was); r.setClearColor(this.dark, 1); r.setRenderTarget(this.rt); r.clear(); if (any) r.render(this.scene, this.cam); r.setRenderTarget(t); r.setClearColor(this.was, a);
  }
}
