// The first place: a long room at night. Every tap wakes something: a lamp, a stack of books, a flower in its pot. How it
// is laid out:
//   straight ahead of every corner stands the thing that answers it. Miss the tap and you run into it: nobody has to be
//   told where the way goes;
//   round it, sets that belong together (a chair to read in, a desk, a bed, toys), each one asked for at a beat and
//   settled by world.js group(); between the sets the floor stays open, and that is the way;
//   far out, walls, windows and tall cases that close the picture at its edges.
import * as THREE from 'three';
import { rng, held, tween, ease, canvasTex, tileTex, mat, mesh } from 'models/core.js';
import * as M from 'models/room.js';
import { P, posAt } from '../engine/path.js';

const PI = Math.PI;
// planks, eight metres to the tile
const planks = () => tileTex(1024, 1024, (g, w, h) => { const r = rng(4), n = 9, H = h / n; for (let i = 0; i < n; i++) { let x = -r() * 400; while (x < w) { const L = 330 + r() * 330, k = r(); for (const X of [x, x + w]) { g.fillStyle = `hsl(${20 + k * 8}, ${30 + k * 8}%, ${40 + k * 9}%)`; g.fillRect(X, i * H, L, H); g.fillStyle = 'rgba(40,18,22,.5)'; g.fillRect(X, i * H, 2.5, H); }
  for (let q = 0; q < 26; q++) { const y = i * H + r() * H, a = 0.03 + r() * 0.07; g.fillStyle = r() < 0.6 ? `rgba(50,22,18,${a})` : `rgba(255,220,180,${a * 0.7})`; g.fillRect(x + r() * L * 0.6, y, 60 + r() * L * 0.5, 1 + r() * 2.5); } x += L; } g.fillStyle = 'rgba(40,18,22,.55)'; g.fillRect(0, i * H, w, 3); } });
// light drawn on the floor goes out with the distance sooner than the floor itself: else it is left hanging in the dark
const onFloor = (o) => { const m = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.a *= 1.0 - smoothstep(fogNear, mix(fogNear, fogFar, 0.62), vFogDepth);'); }; m.customProgramCacheKey = () => 'on floor'; return m; };
// the light a lamp throws on the floor: drawn, not a light of its own (thirty real ones would cost more than the room)
let POOL = null;
function pool(W, x, z, R, k0 = 0) {
  POOL = POOL || canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.4, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const m = onFloor({ map: POOL, color: 0xffa65c, opacity: 0.62 * k0 }), o = mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m, 0, 0, 0, false); o.name = 'lamp light'; o.scale.set(R * 2, 1, R * 2); W.add(o, x, z, { y: 0.09 }); o.renderOrder = 2;
  return (d = 0.6) => tween(d, k => { m.opacity = 0.62 * Math.max(k0, ease.out(k)); });
}

export function* room(W) {
  const r = rng(11), t = planks(); t.repeat.set(1, 1);
  const g = new THREE.PlaneGeometry(260, 240).rotateX(-PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 32.5, uv.getY(i) * 30);
  const fm = mat(0xffffff, { map: t, r: 0.55, unique: true }); fm.defines = { ...fm.defines, LOOK_GROUND: '' }; const floor = mesh(g, fm, 0, 0, 0, false); floor.name = 'floor'; W.add(floor, 80, 70); yield;

  // ---- what answers each tap: straight ahead of its corner, near enough to be hit
  const lamp = (o, R = 5.5, on = false) => ({ o, lit: R, on }), kinds = {
    floor: (i) => lamp(M.makeFloorLamp({ seed: i }), 6.5), table: (i) => { const s = new THREE.Group(), c = M.makeChest({ seed: i, scale: 0.72 }), l = M.makeLamp({ seed: i }); l.position.y = 2.06; s.add(c, l); s.userData.react = (...a) => l.userData.react(...a); s.name = 'lamp on a chest'; return lamp(s, 6); },
    books: (i) => { const o = M.makeBooks({ seed: i + 3, count: 5, scale: 1.25 }); return { o, tap: () => o.userData.react('topple', i % 2 ? 1 : -1) }; },
    flower: (i) => ({ o: M.makePotFlower({ seed: i, scale: 1.25 }) }), box: (i) => ({ o: M.makeBox({ seed: i, scale: 1.3 }) }), ball: (i) => ({ o: M.makeBall({ seed: i, scale: 1.2 }) }),
  };
  const ORDER = ['floor', 'books', 'table', 'flower', 'floor', 'box', 'table', 'books', 'flower', 'floor', 'table', 'flower', 'books', 'floor', 'ball', 'flower', 'table'];
  ORDER.forEach((k, n) => {
    const c = P[n + 1], d = P[n].dir, q = kinds[k](n), a = k === 'table' || k === 'books' ? 2.9 : 2.4, x = c.x + (d === 'A' ? a : 0), z = c.z + (d === 'B' ? a : 0), ry = d === 'A' ? -PI / 2 : PI;
    W.group([[q.o, 0, 0, ry]], 0, 0, 0, { room: 0.45, reach: 0, spot: { x, z } }); const light = q.lit ? pool(W, x, z, q.lit) : null; W.onTap(c.beat, q.tap || q.o); if (light) W.onTap(c.beat, () => light());
  }); yield;

  // ---- the sets. (b, ahead, to the right; negative: to the left)
  const lit = (o) => { o.userData.lit = true; return o; }, toward = (s) => s < 0 ? -PI / 2 : PI;      // (each side's things look at the way)
  const read = (s, i) => [[lit(M.makeFloorLamp({ light: true })), -2.4, -0.7], [M.makeArmchair({ seed: i }), 0, 0, 0.25], [M.makeTeaTable({}), 2.3, 0.9], [M.makeBooks({ seed: i, count: 3 }), 2.6, -1.1, 0.4], [M.makeRug({ kind: i % 3 }), 0.2, 1.6, 0, false]];
  const study = (s, i) => [[M.makeDesk({ seed: i, light: true }), 0, 0], [M.makeChair({ seed: i }), -0.5, 2.6, PI + 0.3], [M.makeBooks({ seed: i + 4, count: 4 }), 3.4, 0.5, 0.2], [M.makeBox({ seed: i }), 3.5, 2.2, -0.2]];
  const sleep = (s, i) => [[M.makeBed({ seed: i }), 0, 0], [M.makeRug({ kind: 1 }), 0, 4.2, 0, false], [M.makeCushion({ seed: i }), 3.4, 4.4, 0.5]];
  const play = (s, i) => [[M.makeToyCastle({ seed: i }), 0, 0], [M.makeBall({ seed: i }), 2.9, 0.8], [M.makeBox({ seed: i }), -3, -0.4, 0.3], [M.makeCushion({ seed: i }), -2.6, 1.8, 0.4], [M.makeRug({ kind: 2 }), 0, 1, 0, false]];
  const pile = (s, i) => [[M.makeBooks({ seed: i, count: 5 }), 0, 0], [M.makeBooks({ seed: i + 1, count: 3 }), 1.7, 0.6, 0.7], [M.makeBooks({ seed: i + 2, count: 2 }), 0.5, 1.6, -0.4]];
  const green = (s, i) => [[M.makeBasketPlant({ seed: i }), 0, 0], [M.makePotFlower({ seed: i, open: true }), 2.3, 0.9], [M.makePotFlower({ seed: i + 1 }), 1.4, 1.9]];
  const SETS = [[read, -2.6, 3, 5.4], [play, 0.2, 3, -5], [study, 0.6, 4, 7], [pile, 1.6, 1, -4.4], [green, 2.7, 4, 5], [sleep, 4.4, 6, -9], [read, 6.6, 6, 9], [pile, 7, 2, -5], [play, 9, 3, 8], [study, 10.4, 4, -9], [green, 11.6, 3, 7], [sleep, 13, 6, 10], [read, 14.6, 5, -9], [pile, 15.6, 2, 5], [study, 18, 5, 9], [green, 18.6, 3, -7], [play, 20.6, 3, -8], [read, 22, 6, 9], [pile, 24, 2, -5], [sleep, 25.4, 6, -10], [green, 26, 2, 7], [study, 27.6, 6, 9], [read, 29.4, 5, -8], [play, 31, 4, 8], [pile, 32, 2, -5], [green, 33.4, 3, 7]];
  let i = 0; for (const [make, b, f, s] of SETS) { const L = make(Math.sign(s), ++i), at = W.group(L, b, f, s, { ry: toward(s) + (r() - 0.5) * 0.3 }); if (at) for (const [o] of L) if (o.userData.lit) pool(W, o.position.x, o.position.z, 5, 1); yield; }
  // small things by themselves, where the floor would lie bare; thrown down, not in rows
  for (let n = 0; n < 46; n++) { const b = -4 + n * 0.86 + r() * 0.5, s = r() < 0.5 ? -1 : 1, k = r(), o = k < 0.4 ? M.makeBooks({ seed: 30 + n, count: 1 + Math.floor(r() * 3) }) : k < 0.6 ? M.makeCushion({ seed: n }) : k < 0.78 ? M.makePotFlower({ seed: n, open: r() < 0.4 }) : M.makeBox({ seed: n }); W.group([[o, 0, 0, r() * 6.3]], b, r() * 5, s * (2.4 + r() * 7), { reach: 1.5, room: 0.6 }); if (n % 8 === 7) yield; }

  // ---- the walls: tall things far out on both sides, facing us. Behind the windows it is night, and slowly gets light: the
  // next place is told before it comes
  const panes = [], dark = new THREE.Color(0x4a58c8), dawn = new THREE.Color(0xffcfb4), night = (o) => { o.traverse(m => { if (m.material && m.material.emissiveMap) panes.push(m.material); }); return o; };
  // and each window lays its panes on the floor
  const beam = onFloor({ map: canvasTex(128, 256, (g) => { g.filter = 'blur(5px)'; g.fillStyle = '#fff'; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { g.globalAlpha = 0.95 - j * 0.2; g.fillRect(16 + i * 50, 14 + j * 58, 44, 50); } }) }), rug = new THREE.PlaneGeometry(4.6, 9).rotateX(-PI / 2).rotateY(PI);
  const moon = new THREE.Color(0x6f8cff), sun = new THREE.Color(0xffa878), shine = (p, ry) => { const o = mesh(rug, beam, 0, 0, 0, false); o.name = 'window light'; o.renderOrder = 2; W.add(o, p.x + Math.sin(ry) * 5.4, p.z + Math.cos(ry) * 5.4, { y: 0.08, ry: ry }); };
  W.each((b) => { const k = Math.min(1, Math.max(0, (b - 14) / 17)); for (const m of panes) { m.emissive.copy(dark).lerp(dawn, k); m.emissiveIntensity = 0.5 + 0.6 * k; } beam.color.copy(moon).lerp(sun, k); beam.opacity = 0.42 + 0.1 * k; });
  let n = 0; for (let b = -5; b < 35; b += 0.95) for (const s of [-1, 1]) {
    const k = (n++ * 7) % 5, o = k === 0 || k === 3 ? night(M.makeWindow({ seed: n })) : k === 1 ? M.makeBookcase({ seed: n }) : k === 2 ? M.makeWall({ height: 9 }) : M.makeWardrobe({ seed: n });
    const p = W.group([[o, 0, 0]], b, 7, s * 13, { ry: toward(s), reach: 5, room: 3 }); if (p && (k === 0 || k === 3)) shine(p, toward(s)); if (n % 4 === 0) yield;
  }
}
