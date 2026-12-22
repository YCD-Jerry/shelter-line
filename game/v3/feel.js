// What the line itself answers with (2026-12-22, the hand feel): the head's flash on a tap, its stretch in a jump and
// its squash on landing, a thin ring of light on the floor at the very spot it turned, and the ring that closes on the
// head when the line is about to be yours (the first tap, after a revive, after a pause). The world's own answers (the
// flowers, the bear, the doors) stay in world.js; nothing here is a word on the screen.
import * as THREE from 'three';
import { SPB, LINE_W, HOPS, yAt } from './path.js';
import { LINEU } from './linelook.js';

const N = 10, H0 = LINE_W;           // (exactly the body's size: where the head meets it nothing may show)
const PINK = new THREE.Color(0xff7fb2), AMBER = new THREE.Color(0xffb04a);

export class Feel {
  constructor(scene) {
    this.pulse = 0; this.squash = 0; this.stretch = 0; this.dip = 0; this.dipK = 0; this.dipT = 9; this.i = 0; this.cue = -1e9;
    // the rings, all of them one mesh: each is four corners moved by the shader to where it lies
    const c = [], q = [], id = [];
    for (let i = 0; i <= N; i++) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.push(x, 0, z); q.push(i); } const k = i * 4; id.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('n', new THREE.Float32BufferAttribute(q, 1)); g.setIndex(id);
    this.P = Array.from({ length: N + 1 }, () => new THREE.Vector4(0, -999, 0, 0));      // where, and how wide
    this.Q = Array.from({ length: N + 1 }, () => new THREE.Vector4(1, 1, 1, 0));         // colour, and how clear
    this.live = Array.from({ length: N }, () => null);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      uniforms: { uP: { value: this.P }, uQ: { value: this.Q } },
      vertexShader: `attribute float n; uniform vec4 uP[${N + 1}], uQ[${N + 1}]; varying vec2 vC; varying vec4 vQ; varying float vR;
        void main() { int i = int(n + 0.5); vec4 p = uP[i]; vQ = uQ[i]; vC = position.xz; vR = p.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(p.xyz + vec3(position.x, 0.0, position.z) * p.w, 1.0); }`,
      // a white core in a coloured rim, so it shows on the white floors and on the dark ones
      fragmentShader: `varying vec2 vC; varying vec4 vQ; varying float vR;
        void main() { float d = (1.0 - length(vC)) * vR - 0.12, a = smoothstep(-0.12, -0.03, d) * (1.0 - smoothstep(0.05, 0.3, d));
          a *= vQ.a; if (a < 0.01) discard;
          gl_FragColor = vec4(mix(vQ.rgb, vec3(1.0), 0.65 * (1.0 - smoothstep(0.0, 0.07, abs(d - 0.02)))), a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  reset() { this.pulse = this.squash = this.stretch = this.dip = this.dipK = 0; this.dipT = 9; this.cue = -1e9; this.live.fill(null); for (const q of this.Q) q.w = 0; }
  // strong: how near the beat the tap was (1: on it)
  tap(x, y, z, strong, amber) { this.pulse = 1; LINEU.uLnP.value.set(0, 0.6 + 0.4 * strong); this.ring(x, y, z, 0.7, 1.5 + 0.7 * strong, 0.42, 0.45 + 0.5 * strong, amber); }
  land(x, y, z, drop, amber) { LINEU.uLnP.value.set(0, 1); const k = Math.min(1, 0.45 + drop / 8); this.squash = k; this.dipK = k; this.dipT = 0; this.ring(x, y, z, 0.6, 1.9 + 1.2 * k, 0.5, 0.9, amber); }
  ring(x, y, z, r0, r1, dur, a, amber) { this.live[this.i] = { x, y: y + 0.05, z, r0, r1, dur, a, t: 0, c: amber ? AMBER : PINK }; this.i = (this.i + 1) % N; }
  // b: the beat the head is drawn at; clock: the beat the music is at (they differ while a pause is being left)
  update(dt, o) {
    const { P, b, clock, head, heads, base, skin, alive, amber, h } = o;
    this.pulse *= Math.exp(-dt * 13); this.squash *= Math.exp(-dt * 9); this.dipT += dt; { const u = this.dipT / 0.1; this.dip = u < 8 ? this.dipK * (u * Math.exp(1 - u)) ** 2 : 0; }      // (down and up again softly, 0.3 s)
    if (this.pulse < 0.002) this.pulse = 0;
    let vy = 0; for (const p of HOPS) if (b > p[0] && b < p[1]) vy = (yAt(P, Math.min(b + 0.02, p[1])) - yAt(P, Math.max(b - 0.02, p[0]))) / 0.04;
    this.stretch += (Math.min(0.24, Math.abs(vy) / 55) - this.stretch) * (1 - Math.exp(-dt * 30));
    const plain = skin === 'plain', a = skin === 'glow' ? this.pulse : 0, up = plain ? 1 : 1 + this.stretch - 0.34 * this.squash * Math.cos(this.squash * 2.2 - 2.2), side = 1 / Math.sqrt(up);
    heads.forEach((m, i) => { m.emissiveIntensity = base[i].emissiveIntensity; });      // (the flash of a tap is light running back along the whole line: linelook.js)
    const s = H0; head.scale.set(s * side, s * up, s * side); head.position.set(h.x, h.y + s * up / 2 - (s - LINE_W) / 2, h.z);
    for (let i = 0; i < N; i++) { const L = this.live[i]; if (!L) continue;
      L.t += dt; const k = L.t / L.dur; if (k >= 1 || plain) { this.live[i] = null; this.Q[i].w = 0; continue; }
      const e = 1 - (1 - k) * (1 - k); this.P[i].set(L.x, L.y, L.z, L.r0 + (L.r1 - L.r0) * e); this.Q[i].set(L.c.r, L.c.g, L.c.b, L.a * (1 - k) * (1 - k)); }
    // the closing ring: two beats long, shut on beat `cue`
    const t = (clock - (this.cue - 2)) / 2, Z = this.Q[N];
    if (alive && t > 0 && t < 1.15) { const c = amber ? AMBER : PINK, q = Math.min(1, t); this.P[N].set(h.x, h.y + 0.07, h.z, 3.6 - 2.75 * q); Z.set(c.r, c.g, c.b, Math.min(1, t * 4) * (t > 1 ? 1 - (t - 1) / 0.15 : 1)); } else Z.w = 0;
    this.mesh.visible = this.Q.some(v => v.w > 0);
  }
}
