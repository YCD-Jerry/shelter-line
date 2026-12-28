// The two places of this passage: the edge of the crater in the morning, and the footbridge years later. (plan.js: what is seen when)
import * as THREE from 'three';
import { light } from 'places/lights.js';
import { rim } from 'places/rim.js';
import { footbridge } from 'places/footbridge.js';
import { alive } from 'places/rig.js';
import { palm } from 'places/palm.js';
import { glow, held } from 'models/core.js';
import { K, T, HE, U, RY, on } from './plan.js';
import { HIM_AT_DAWN, HIM_LATER, COLLEAGUE } from './cast.js';

const { min, max, sin, PI } = Math, clamp = (t) => min(1, max(0, t)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const [B, BF] = light.brink, MORNING = [{ ...B, exposure: 1.10, sun: { colour: 0xffd2a0, k: 5.4, x: 23, z: 32, y: 9 }, sky: 0xa4b4dc, film: { ...B.film, zen: 0x3c74ac, mid: 0xa8c0d4, hor: 0xffdcae, lit: 0xffeed8, sunC: 0xffd8a0, disc: 1, flare: 0.35 } }, BF];
const [D, DF] = light.bridgeDusk, EVENING = [{ ...D, exposure: 1.2, hemi: (D.hemi ?? 0.8) * 1.2 }, DF];
const bright = ([a, b], k) => [{ ...a, exposure: a.exposure * k, bloom: (a.bloom ?? 0.5) * (1 + (k - 1) * 0.4) }, b];

export const PLACES = [
  { id: 'dawn', from: 0, keys: [[0, ...bright(MORNING, 2.2)], [1.1, ...MORNING], [12.4, ...MORNING], [13.9, ...bright(MORNING, 2.2)]], *build(W) {
    const R = yield* rim(W, -6, 13, { tree: 5 }); yield;
    // the song before ended in white: out of it comes the morning, first where the sun stands
    { const k = { value: 1 }, m = new THREE.ShaderMaterial({ uniforms: { k }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform float k; void main() { gl_FragColor = vec4(vec3(1.7, 1.68, 1.62), clamp(k * 1.7 - 0.7 * smoothstep(0.2, 1.5, length(v - vec2(-0.3, 0.6))), 0.0, 1.0)); }' }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      o.frustumCulled = false; o.renderOrder = 50; o.name = 'the white of the song before'; W.add(o); W.each((b) => { k.value = 1 - smooth((b - 0.05) / 1.0); o.visible = k.value > 0.001; }); }
    const o = alive(HIM_AT_DAWN, { bind: 'rest', beat: 1, live: [[-1, 'lie'], [T.up, 'sit', { over: 2.6 }], [T.hand, 'palm', { over: 1.6 }]] }), g = R.H(HE.x, HE.z);
    o.userData.more = (s) => { s.P.y = 0.115; }; o.scale.setScalar(K); W.add(o, HE.x, HE.z, { y: g, ry: HE.ry }); W.each((b) => { o.visible = b < T.city + 0.3; o.userData.play(b); }); yield;
    // his right hand is the big one of chapter 3 (places/palm.js), at its true size, before his chest: his back hides it until the camera comes over his shoulder. Nothing is written in it
    const h = palm({ whose: 'his', signs: false, look: { skin: [0xb8846a, 0xf4cba8], red: [0xbc8468, 0xf6c2a2], nail: [0xc09084, 0xf0ccbc], deep: 0x8a5a4c, sleeve: [0x262a3c, 0x3a405a], fold: 0x141828 } }), up = (b) => smooth((b - T.hand) / 1.7), [hx, hz] = [HE.x + K * (-0.05 + 0.52) * Math.SQRT1_2, HE.z + K * (0.05 + 0.52) * Math.SQRT1_2]; h.scale.setScalar(K * h.scale.x); h.rotation.order = 'YXZ'; W.add(h, hx, hz, { y: g, ry: -PI / 4 });
    W.each((b) => { h.visible = b > T.up + 1.2 && b < T.city + 0.3; h.position.y = g + K * (0.30 + 0.12 * up(b)); h.rotation.set(0.06, -PI / 4 - 0.38, -0.42); h.userData.open(clamp((b - T.open) / 1.7)); });
  } },
  { id: 'bridge', from: T.city, early: 0.4, frontColour: 0xffc098, keys: [[T.city, ...bright(EVENING, 1.7)], [T.city + 0.9, ...EVENING], [38.4, ...EVENING], [39, ...bright(EVENING, 6)]], *build(W) {
    yield* footbridge(W, T.city, 20.2, { time: 'dusk', path: false }); yield;
    const pace = 0.80, him = alive(HIM_LATER, { bind: 'gait', beat: 1, live: [[12, 'stroll', { turns: pace }], [T.stop, 'stand', { over: 1.0 }], [T.go + 1, 'after', { over: 3 }], [T.look, 'look', { over: 2.0 }]] });
    const her = alive(COLLEAGUE, { bind: 'gait', beat: 1, face: 'calm', live: [[12, 'stroll', { turns: pace * 0.90 / 0.835 }], [T.stop + 0.2, 'stand', { over: 1.0 }], [T.bye, 'bye', { over: 1.1 }], [T.down, 'stand', { over: 1.0 }], [T.go + 0.5, 'stroll', { over: 1.4, turns: pace * 0.96 }]] });
    for (const [o, s, ahead] of [[him, 2.6, 0], [her, 1.5, 1.5]]) { o.scale.setScalar(K); const g0 = o.userData.gone(T.stop + 1.2), q = on(U, s); W.add(o, q.x, q.z, { ry: RY });
      W.each((b) => { if (!(o.visible = b > T.city - 1)) return; const p = on(U + ahead + (o.userData.gone(b) - g0) * K, s); o.position.set(p.x, 0.03, p.z); if (o === her) o.userData.face(b > T.bye - 0.4 && b < T.go + 0.6 ? 'smile' : 'calm'); if (o === her) o.rotation.y = RY + 2.75 * (smooth((b - T.turn) / 1.5) - smooth((b - T.go) / 1.4)); o.userData.play(b); }); }
    // the ring catches the last of the sun, once
    { const f = glow(0xfff0c8, 1, 0), st = held({ k: 0 }); f.material.fog = false; f.name = 'the ring'; W.add(f, 0, 0); const p = new THREE.Vector3(); W.each((b) => { st.k = b > T.bye && b < T.down + 0.6 ? max(0, 1 - Math.abs(b - T.ring) / 0.55) : 0; f.visible = st.k > 0.001; if (!f.visible) return; her.updateMatrixWorld(); her.userData.at('fingerL20', p); f.position.copy(p); f.scale.setScalar(0.08 + 0.26 * st.k); f.material.opacity = st.k; }); }
  } },
];
