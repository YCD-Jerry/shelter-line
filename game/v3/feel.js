// The effects of the 'flow' skin alone (2026-12-22): on a tap a pulse of light runs back along the line (linelook.js), and
// a thin ring of light opens on the floor where it turned or landed. Every other skin has none of this (Jerry 2026-12-22
// 02:47: the plainest line, no animation), and in no skin does anything here move the line or change its size.
import * as THREE from 'three';
import { LINEU } from './linelook.js';

const N = 10;
const PINK = new THREE.Color(0xff7fb2), AMBER = new THREE.Color(0xffb04a);

export class Feel {
  constructor(scene) {
    this.on = false; this.i = 0;
    // the rings, all of them one mesh: each is four corners moved by the shader to where it lies
    const c = [], q = [], id = [];
    for (let i = 0; i < N; i++) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.push(x, 0, z); q.push(i); } const k = i * 4; id.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('n', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(id);
    this.P = Array.from({ length: N }, () => new THREE.Vector4(0, -999, 0, 0));      // where, and how wide
    this.Q = Array.from({ length: N }, () => new THREE.Vector4(1, 1, 1, 0));         // colour, and how clear
    this.live = Array.from({ length: N }, () => null);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      uniforms: { uP: { value: this.P }, uQ: { value: this.Q } },
      vertexShader: `attribute float n; uniform vec4 uP[${N}], uQ[${N}]; varying vec2 vC; varying vec4 vQ; varying float vR;
        void main() { int i = int(n + 0.5); vec4 p = uP[i]; vQ = uQ[i]; vC = position.xz; vR = p.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz + vec3(position.x, 0.0, position.z) * p.w, 1.0); }`,
      // a white core in a coloured rim, so it shows on the white floors and on the dark ones
      fragmentShader: `varying vec2 vC; varying vec4 vQ; varying float vR;
        void main() { float d = (1.0 - length(vC)) * vR - 0.12, a = smoothstep(-0.12, -0.03, d) * (1.0 - smoothstep(0.05, 0.3, d));
          a *= vQ.a; if (a < 0.01) discard;
          gl_FragColor = vec4(mix(vQ.rgb, vec3(1.0), 0.65 * (1.0 - smoothstep(0.0, 0.07, abs(d - 0.02)))), a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  reset() { this.live.fill(null); for (const q of this.Q) q.w = 0; LINEU.uLnP.value.set(9, 0); }
  // strong: how near the beat the tap was (1: on it)
  tap(x, y, z, strong, amber) { if (!this.on) return; LINEU.uLnP.value.set(0, 0.6 + 0.4 * strong); this.ring(x, y, z, 0.7, 1.5 + 0.7 * strong, 0.42, 0.45 + 0.5 * strong, amber); }
  land(x, y, z, amber) { if (!this.on) return; LINEU.uLnP.value.set(0, 1); this.ring(x, y, z, 0.6, 2.6, 0.5, 0.9, amber); }
  ring(x, y, z, r0, r1, dur, a, amber) { this.live[this.i] = { x, y: y + 0.05, z, r0, r1, dur, a, t: 0, c: amber ? AMBER : PINK }; this.i = (this.i + 1) % N; }
  update(dt) {
    LINEU.uLnP.value.x += dt;
    for (let i = 0; i < N; i++) { const L = this.live[i]; if (!L) continue;
      L.t += dt; const k = L.t / L.dur; if (k >= 1 || !this.on) { this.live[i] = null; this.Q[i].w = 0; continue; }
      const e = 1 - (1 - k) * (1 - k); this.P[i].set(L.x, L.y, L.z, L.r0 + (L.r1 - L.r0) * e); this.Q[i].set(L.c.r, L.c.g, L.c.b, L.a * (1 - k) * (1 - k)); }
    this.mesh.visible = this.Q.some(v => v.w > 0);
  }
}
