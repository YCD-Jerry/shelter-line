// The picture chapter 2 ends on and this one begins on: the way over the rim, clear from the first beat, and far off a cloud
import * as THREE from 'three';
import { glow, ease, held } from 'models/core.js';
import { skyUniforms } from 'engine/skies.js';

// Where she is, one cannot see at first: a bank of cloud lies across the road, sixty metres off, and a red light is in it. The
// cloud goes to both sides, and there she comes. Never nearer to the line than forty metres while it covers anything
//
//   apart(W, { o, red, open: [b0, b1], gone })     o: where the bank lies, red: where the light is ({ x, z }, metres); from b0 to b1
//     the cloud goes aside (leave out: it stays), at `gone` the light goes out, for there her line begins
// Chapter 2 ends on the same picture: the same o and red, counted from where the line stands
export function apart(W, { o, red, open: [b0, b1] = [1e9, 1e9 + 1], gone = 1e9 }) {
  const geo = new THREE.PlaneGeometry(1, 1), k = held({ value: 0 }), S = Math.SQRT1_2, turn = Math.atan2(-S, -S);
  const rr = S * (red.z - o.z - red.x + o.x);
  // [right, further, width, height, which piece of the sky's own heaped clouds: from, to, how high]
  [[-12, 0, 46, 13, 0.155, 0.285, 0.26], [rr + 9, 1.5, 46, 15, 0.265, 0.395, 0.42], [-30, -5, 46, 14, 0.035, 0.165, 0.32], [33, -6, 46, 13, 0.565, 0.625, 0.34], [rr + 1, 4, 44, 17, 0.285, 0.405, 0.44]].forEach(([r, f, w, h, u0, u1, top]) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { ...skyUniforms(), k, s: { value: new THREE.Vector3(u0, u1, top) } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 v; uniform sampler2D skP; uniform float k; uniform vec3 s, skLit, skSh, skSunC;
        void main() { vec4 q = texture2D(skP, vec2(mix(s.x, s.y, v.x), v.y * s.z)); vec2 n = (q.rg - 0.5) / 0.45; float e = abs(v.x - 0.5) * 2.0, l = smoothstep(-0.35, 0.75, n.y * 0.9 + 0.35 * v.y), a = q.a * smoothstep(1.0, 0.62, e + 0.3 * (1.0 - v.y) * e) * smoothstep(0.02, 0.62, v.y + 0.5 * (texture2D(skP, vec2(mix(s.x, s.y, v.x) * 3.0, 0.25)).b - 0.3));
          gl_FragColor = vec4(mix(mix(skSh, skLit, 0.25), skLit * 1.05 + skSunC * 0.12, l), a * (1.0 - smoothstep(0.6, 1.0, k))); }` });
    const c = new THREE.Mesh(geo, m), x = o.x + S * (f - r), z = o.z + S * (f + r); c.name = 'the cloud before her'; c.userData.hangs = 'over the edge of the rim'; c.scale.set(w, h, 1); c.rotation.y = turn; c.renderOrder = 3; c.castShadow = c.receiveShadow = false; W.add(c, x, z, { y: h * 0.5 - 3 }); c.rotation.y = turn; const x0 = c.position.x, z0 = c.position.z, to = Math.sign(r) * 34;
    W.each(() => { c.visible = k.value < 1; c.position.x = x0 - S * to * k.value; c.position.z = z0 + S * to * k.value; }); });
  // (laid on, not added: on a bright cloud added light is not to be seen)
  const lamp = [[glow(0xff2a18, 1), 15, 0.75], [glow(0xff1810, 1), 6, 1], [glow(0xffd0b8, 1), 2.2, 1]]; lamp.forEach(([q], i) => { q.name = 'a red light in the cloud'; q.userData.hangs = 'in the cloud'; Object.assign(q.material, { blending: THREE.NormalBlending, fog: false, depthTest: false }); q.renderOrder = 6 + i; W.add(q, red.x, red.z, { y: 5.5 }); });
  W.each((b, dt, t) => { k.value = ease.inOut(Math.max(0, Math.min(1, (b - b0) / (b1 - b0)))); const on = 1 - Math.max(0, Math.min(1, (b - gone) / 1.5)); for (const [q, size, o] of lamp) { q.visible = on > 0; q.material.opacity = on * o * (0.95 + 0.05 * Math.sin(t * 2.4)); q.position.y = 5.5 - 4.5 * k.value; q.scale.setScalar(size * (1 - 0.6 * k.value)); } });
}
