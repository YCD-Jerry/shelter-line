// A meadow that comes in like a wave. A change of scene runs out over the old place along a straight line, and where grass comes over asphalt that line is a cut, as if two pictures had been glued
// together. So a roller of high grass goes along with it: flowers in it, seeds torn off its crest, its shade before it, and small tufts that run ahead as if they came out of every joint. It lies open
// where the way goes through. Behind it the meadow reaches as far as the foot of the last houses, until these are gone too.
//
//   surge(W, { season: 'summer', flowers: { himejoon: 0.5, nadeshiko: 0.2 }, seed })       called while the green place is built; its row in places.js has `early: 1` (so many beats the wave is on its way)
//     colours   the greens of its ground
import * as THREE from 'three';
import { canvasTex } from 'models/core.js';
import { sow } from 'models/meadow.js';
import { FX, FZ } from '../engine/world.js';
import { clamp, posAt, rng, smooth, wave, PI, TAU } from './land.js';

const WIDE = 150, GONE = 120;      // (metres: from side to side; how far ahead it has sunk into the meadow behind it)
export function surge(W, { season = 'summer', flowers = { himejoon: 0.5, nadeshiko: 0.2 }, colours = [0x6faa3c, 0x3f8a4c, 0xa6c24e], seed = 9 } = {}) {
  const at = W.places.indexOf(W.cur), F = W.fronts[at - 1], r = rng(seed * 37), C = colours.map(c => new THREE.Color(c)), s0 = posAt(F.q.from);
  const put = (o, name) => { o.name = name; o.visible = false; o.position.set(s0.x, 0, s0.z); o.rotation.y = Math.atan2(FX, FZ); o.userData.place = at; W.root.add(o); return o; };       // (no thing of one place or the other: no front cuts it. It stands where it will be needed, so that it is sent to the card in time)
  // in its own metres: x along the front from where the way goes through, z ahead of it
  const G = put(new THREE.Group(), 'the wave of grass'), own = { low: W.low, gap: () => 99, clear: () => true, late: [], onTap() {}, add: (o) => (G.add(o), o) }, lip = (x) => 5.0 * (wave(x, 3, 0.31, seed) - 0.5) + 2.6 * (wave(x, 9, 0.83, seed + 2) - 0.5);
  sow(own, { x0: -WIDE / 2, z0: -8, w: WIDE, d: 24, S: 1.45, reach: 170, season, flowers, seed, name: 'the wave', kinds: ['turf', ['low', 1.1], ['tall', 1.15]], tone: (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.21, 4) - 0.5) * 4) * 0.8).lerp(C[2], smooth((wave(x, z, 0.17, 0.6) - 0.5) * 4)),
    keep: (x, z) => { const d = z - lip(x), a = Math.abs(x) - 3 - Math.min(2.6, Math.abs(z) * 0.5), ahead = r() < 0.42 * Math.exp(-(d - 1.8) / 4.5) ? 1.5 : 0; return a < 0 ? 0 : d >= 1.8 ? ahead : a < 1.8 ? 1.5 : a < 5 ? 2.5 : d < 0 ? 3 : 2; } });       // (the way zigzags through it; a half: no flowers there, which would lie on it)
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, 9).rotateX(-PI / 2).translate(0, 0.05, 2.6), new THREE.MeshBasicMaterial({ map: canvasTex(512, 64, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(24,40,52,.75)'); l.addColorStop(0.45, 'rgba(24,40,52,.55)'); l.addColorStop(1, 'rgba(24,40,52,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.clearRect(w / 2 - 14, 0, 28, h); }), transparent: true, depthWrite: false, fog: false })); dark.name = 'its shade'; dark.renderOrder = 3; G.add(dark);
  const n = W.low ? 90 : 170, fly = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 7).scale(1, 0.62, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) { const q = r(); fly.setMatrixAt(i, M.compose(p.set((r() - 0.5) * WIDE * 0.6, 1.4 + 4.4 * q * q, -4 + 11 * r()), Q.setFromEuler(E.set(r() * TAU, r() * TAU, 0)), one)); } fly.name = 'seeds'; fly.computeBoundingSphere(); G.add(fly);
  // where the way goes through, earth is strewn on the road: its end is no straight line either
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(10, 5).rotateX(-PI / 2).translate(0, 0.045, 2.3), new THREE.MeshStandardMaterial({ map: canvasTex(320, 160, (g, w, h) => {
    const lump = (u, v, q) => { g.fillStyle = `hsl(${30 + 5 * r()},${32 + 8 * r()}%,${41 + 10 * r()}%)`; g.beginPath(); g.ellipse(u, v, q, q * (0.45 + 0.4 * r()), r() * 0.6 - 0.3, 0, TAU); g.fill(); };
    for (let u = 0; u < w; u += 2) { const k = Math.max(0, 1 - ((u / w - 0.5) * 2.3) ** 2), e = k * (24 + 52 * wave(u, 5, 0.055, seed) + 20 * r()); for (let v = 0; v < e; v += 4) lump(u + 3 * r(), v, 2 + 3 * r()); for (let n = 0; n < 5; n++) if (r() < k) lump(u, e + 80 * r() ** 2, 0.8 + 2.4 * r() ** 2); } }), transparent: true, depthWrite: false, roughness: 1 })); soil.name = 'earth on the road'; soil.renderOrder = 2; soil.receiveShadow = true; G.add(soil);
  // the ground that it leaves behind, as far as one looks down on it over the edge of the hill: it goes on to the foot of the last houses
  const field = put(new THREE.Mesh(new THREE.PlaneGeometry(1400, 1).rotateX(-PI / 2).translate(0, 0, -0.5), new THREE.MeshStandardMaterial({ color: C[0].clone().lerp(C[2], 0.35), roughness: 1, fog: false, transparent: true })), 'the meadow behind it'); field.receiveShadow = true; field.renderOrder = -1; field.rotation.order = 'YXZ';
  // where the way crosses the front: somewhere between here and 24 beats on
  const on = (b) => { const s = posAt(b); return FX * s.x + FZ * s.z; };
  W.each((beat) => {
    const [t, f] = W.reach(F, beat), d = f - on(beat); G.visible = t > 0 && t < 1 && d > -30 && d < GONE; field.visible = t < 1 && d > 20; if (!G.visible && !field.visible) return;
    let a = beat - 8, b = beat + 24; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (on(m) < f) a = m; else b = m; } const { x, z } = posAt(a);
    G.position.set(x, 0, z); G.scale.set(1 + clamp((d - 20) / 60) * 0.7, (1 + clamp((d - 12) / 40) * 0.9) * smooth((GONE - d) / 40), 1); fly.visible = d > 2;       // (further off it is higher and wider, or one would not see it)
    const past = 5 + 330 * smooth((d - 55) / 60), low = 0.87 / (d + 5); field.rotation.x = -low; field.position.set(x + FX * past, -0.03 + low * past, z + FZ * past); field.scale.z = d + 5 + past; field.material.opacity = 1 - smooth((t - 0.88) / 0.12); });       // (lower than the hill here, level with the road out there)
  return G;
}
