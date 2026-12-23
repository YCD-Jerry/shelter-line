// Shelter, bars 1-64 (past the second crown), third try: invisible road, close camera, every tap answered.
// Bars 1-4 her room in the morning, 5-8 the same evening under a glass dome, 9-12 night and the room coming apart
// into pixels, 13-16 the world being built (blocks of earth that grow taller and taller), 17-24 the red rock canyon,
// 25-26 the golden tree in the snow, 27-30 the icicle cave, 31-32 the aurora; bar 33 the first crown, 33-48 the meadow
// (grass slope, standing stones, flowers, the swing tree); 49-52 the bamboo shallows, 53-56 the ice cliff under a
// purple night; bar 57 the second crown, and reality breaks in: the bath (the red planet in a cut), a black-and-white
// wood, her room at dusk (bars 57-64). Every change of scene is a gradual one that lands where a bar of the music
// ends (Jerry, 2026-12-16), but for the film's cuts (snow, cave, aurora, and every change in bars 57-64). After a
// crown, a fall goes back to it: the bar before it runs by itself.
// URL: ?mute (no audio at all)  ?auto (the line turns by itself)  ?from=<bar 1-121>  ?low (lighter, for weak phones)
//      ?at=<beat> (self-check: runs by itself from just before that beat, then holds the picture there)
// Keys: F / Space / tap = turn.  P = pause or go on, at any time; in auto mode Space pauses too.
import * as THREE from 'three';
import { Music } from '../engine/audio.js';
import { Post } from '../engine/post.js';
import { lineLook, barGeo, openBar, LINEU } from './linelook.js';   // the line's body and finish
import { updateTweens, clearTweens, clamp, lerp, ease, tween } from '../engine/tween.js';
import { MPB, SPB, LINE_W, buildPath, posAt, distToPath, yAt, BENDS, HOPS, hopAt } from './path.js';
import { Steer, Judge, flip } from './steer.js';        // (the line under the player's hand: it turns on the moment of the tap)
import { Feel } from './feel.js';                 // (the flow skin's light and rings)
import { makePhones, noteGeo, noteMat, NOTES } from './models_phones.js';   // the headphones skin
import { warmUp, compileAll } from './warm.js';
import { pack, strip } from './pack.js';            // the finished shapes, made lighter
import { Culler } from './cull.js';       // (only what can be seen is worked on)
import { Rewind } from './rewind.js';
import { Stream } from './stream.js';              // (what lies ahead goes to the graphics card a little at a time)
import { World, MEADOW, BATH, BW, DUSK, COLOUR, SNOW, CAVE, AURORA, AMBER0, PINKSTOP, AMBEREND, COMP, glow } from './world.js';
import { GRADE, LOOK } from './look.js';
import { viewAt } from './camview.js';
import { t, LANG, LANGS, setLang, applyDom, stageName } from './i18n.js';
import { countTo, loadTo, paint, openPage, drawPlaces, gemCount, standCrowns, showBars } from './ui.js';      // (the look of the screens)
import { keepOffline, canPin } from './offline.js';      // (the page as an app on a home screen)

const Q = new URLSearchParams(location.search);
const PERFECT_KEY = 'shelter.perfect';                       // one perfect clear by hand: opens two skins and auto play
let openNow = false;                                             // (earned in this visit: holds even where the browser keeps nothing)
const cleared = () => { try { return openNow || localStorage.getItem(PERFECT_KEY) === '1'; } catch { return openNow; } };
// once, for whoever played before 2026-12-22 15:00 (Jerry: "I have had many perfect clears, but nothing opened"): the record
// of a perfect clear is younger than the game. A whole run with every diamond saved from before opens the same things
function oldClears(allGems) {
  try { if (localStorage.getItem('shelter.moved')) return; localStorage.setItem('shelter.moved', '1');
    if (+localStorage.getItem('shelter.best') >= 100 && +localStorage.getItem('shelter.gems') >= allGems) localStorage.setItem(PERFECT_KEY, '1'); } catch {}
}
const MUTE = Q.has('mute');
let AT = Q.has('at') ? Number(Q.get('at')) : null;   // self-check freeze (see the header)
let AUTO = (Q.has('auto') && (MUTE || cleared())) || AT !== null;      // (auto play is earned; the silent self-checks always have it)
// the player's settings (Jerry 2026-12-21 13:11: a settings page, picture quality and the like), kept between visits
const SET_KEY = 'shelter.settings';
const SET = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(SET_KEY) || '{}') || {}; } catch {} return Object.assign({ q: 'auto', calm: false, buzz: false, fps: false, skin: 'glow', bars: 'hover' }, s); })();   // (buzz: Jerry 2026-12-22, off until it is turned on. It has a new name: the old one, vib, was on by itself and was kept along with every other setting, so it says nothing about what the player wants)
const saveSet = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch {} };
const COARSE = matchMedia('(pointer: coarse)').matches;
const LOW = Q.has('low') || SET.q === 'low' || (SET.q === 'auto' && COARSE && Math.min(innerWidth, innerHeight) < 500);
const LOW0 = LOW, SHADOW0 = SET.q !== 'low';                 // (what this page was built with: 'low' changes need a reload)
const RUN_IN = 2;                  // the line runs 2 beats before bar 1
const END = 484;                   // bar 122 (round 14, Jerry 2026-12-20: the whole of the music but the epilogue): the stars, the pod; (round 13: bar 73, the third crown)
const WIN = 0.16 / SPB;            // a tap counts if it is within 0.16 s of the corner (0.13 until Jerry 2026-12-22 17:56: a little looser)
const GRACE = 0.035 / SPB;         // and a corner is only given up this much later: the tap may still be on its way to us
const BOUNCE = 0.05 / SPB;         // a second tap this soon after another, with no corner for it, is a slip of the finger
const CHATTER = 0.03 / SPB;        // (and this soon it is the key itself shaking)
// What ends a run is what is seen: the line touches something that is drawn (solids.js). Being off the way is not a fall by
// itself (Jerry 2026-12-22 17:56: "an invisible wall": it used to be one at 1.6 m, which is a tap 0.13 s off). Only a line
// that has clearly left, with nothing there to stop it, is out at STRAY; and up to BACK a right turn puts it on the way again
const STRAY = 5, BACK = 2.4;       // (metres)
const BODY = LINE_W / 2 - 0.14;    // (a graze of a hand's width does not count)
let FROM = Q.has('from') ? clamp(parseInt(Q.get('from')) || 1, 1, 121) : AT !== null ? clamp(Math.floor(Math.max(0, AT - 2) / 4) + 1, 1, 121) : 1;
let START = (FROM - 1) * 4 - RUN_IN;          // (both change when another place is chosen, or on the way back to the title: goTo)
const $ = id => document.getElementById(id);
let statusKey = 'loading';
const setStatus = k => { statusKey = k; const quiet = k === 'loading' || k === 'credit' || k === 'mute' || k === 'noMusic';   // (nothing the player has to do: it says "loading" until the level is ready, then goes)
  $('status').textContent = quiet ? '' : t(k); };

const chart = await fetch('../../chart/shelter.chart.json', { cache: 'no-cache' }).then(r => r.json());
const taps = chart.taps.map(t => +t.beat).filter(b => b >= 0 && b < END);
const P = buildPath(taps, -RUN_IN, END + 10);
const LASTC = P.length - 2;                                  // P[1..LASTC] are the corners
const GEMS = (chart.gems || []).filter(g => g.beat < END); oldClears(GEMS.length);
const CROWNS = (chart.checkpoints || []).filter(c => c.beat <= END).map(c => ({ beat: +c.beat, respawn: +c.respawn_beat }));
// revive points between the crowns (Jerry, 2026-12-17: more of them): nothing to pick up, passing one on the way is
// enough; a fall after it goes back to the bar before it, which runs by itself, like a crown. One at each scene's start.
const SAVES = [32, 64, 96, 160, 192, 240, 256, 272, 280, 304, 320, 336, 352, 368, 392, 412, 440, 460].filter(b => b < END && !CROWNS.some(c => Math.abs(c.beat - b) < 8)).map(b => ({ beat: b, respawn: b - 4 }));

// ---------------------------------------------------------------- renderer
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });   // (the scene has its own target: post.js)
const PHONE = COARSE && Math.min(innerWidth, innerHeight) < 500;
// how sharp the picture is worked out, in dots for each unit of the page. (Jerry 2026-12-22: not sharp on his phone. It
// was 1.5 on a phone, for a screen that has 3 to 3.5, and fell below 1 when frames came late.) A phone now works out 2.5,
// 2.4 million dots at most, and what is on the screen is always as fine as the screen itself: post.js enlarges and sharpens
const QPR = (q) => (PHONE ? { high: 3.5, mid: 1.75, low: 1.25 } : { high: 2, mid: 1.25, low: 1 })[q] ?? (PHONE ? 2.5 : 2);
// on 'auto' a very large screen starts at 5 million dots (a sharp picture still: more than 1440p), not the 8 of 4K
const most = (n) => Math.sqrt(n / Math.max(1, innerWidth * innerHeight));
const prFor = () => { const p = Math.min(devicePixelRatio, QPR(SET.q)); return SET.q === 'auto' ? Math.min(p, most(PHONE ? 2.4e6 : 5e6)) : p; };
const outFor = () => PHONE ? Math.min(devicePixelRatio, most(4.8e6)) : prFor();          // (the screen's side of it)
renderer.setPixelRatio(outFor());
renderer.localClippingEnabled = true;     // (changes of scene: world.js sweepUpdate)
renderer.shadowMap.enabled = SHADOW0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
if (!Q.has('debug')) renderer.debug.checkShaderErrors = false;      // (asking about each program makes the browser wait for it: only while working on shaders)
const post = new Post(renderer);
const aoFor = (q) => q === 'high' || (q === 'auto' && !LOW) ? 0.7 : 0;   // (the contact shade costs a pass: off on low and middle, and on phones by default)
post.useAO = aoFor(SET.q) > 0;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xeed9cf, 30, 95);
const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 500);
let GOV = null, still = 0; const STEPS = [1, 0.85, 0.72, 0.6, 0.5];     // (the frame rate's keeper, below; still: how many times the held picture of a pause has been drawn)
function resize() {
  const w = innerWidth, h = innerHeight, op = outFor(), pr = Math.min(op, prFor() * (GOV ? STEPS[GOV.i] : 1)); still = 0;
  if (op !== renderer.getPixelRatio()) renderer.setPixelRatio(op);
  if (canvas.width !== Math.floor(w * op) || canvas.height !== Math.floor(h * op)) renderer.setSize(w, h, false);       // (setting it empties the screen: only when it changes)
  post.resize(Math.round(w * pr), Math.round(h * pr), canvas.width, canvas.height);
  post.ink = PHONE ? Math.max(0.5, 0.3 * pr) : 1.25;      // the line drawing's pen (bars 65-66), in dots: on a phone it follows the sharpness, about one unit of the page wide (Jerry 2026-12-22: far too thick there)
  cam.aspect = w / h; cam.fov = w >= h ? 44 : 64; cam.updateProjectionMatrix();   // (a special shot may change fov for a while)
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- the line
const lineMat = lineLook(new THREE.MeshStandardMaterial({ color: 0xff9fc2, emissive: 0xff6fa8, emissiveIntensity: 0.45, roughness: 0.4 }), 'm', true);
// the head is the line's own colour and finish (Jerry 2026-12-21 14:07: the head was paler than the body); it is exactly the body's size too
const headMat = lineLook(new THREE.MeshStandardMaterial({ color: 0xff9fc2, emissive: 0xff6fa8, emissiveIntensity: 0.45, roughness: 0.4 }), 'h', true);
const UNIT = barGeo(), OPENX = openBar('x'), OPENZ = openBar('z');
const lineGroup = new THREE.Group(); scene.add(lineGroup);
const feel = new Feel(scene);
const live = new THREE.Mesh(UNIT, lineMat); live.castShadow = true;
// `live` runs to the very front, so the head block is drawn only while it flies alone (path.js HOPS); it still carries the headphones
const UNSEEN = new THREE.MeshBasicMaterial({ visible: false });
const head = new THREE.Mesh(UNIT, headMat); head.castShadow = true; head.scale.setScalar(LINE_W);
// the flow skin only: the air round the head glows a little, wide and faint, with no edge to it
const HALO = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const u = (i % 128 - 63.5) / 63.5, v = (Math.floor(i / 128) - 63.5) / 63.5, r = Math.min(1, Math.hypot(u, v)), a = Math.pow(1 - r * r, 3) * (0.35 + 0.65 * Math.exp(-r * 4)); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = Math.round(255 * a + Math.random() * 0.9 * Math.min(1, a * 40)); }
  x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
const halo = (col, size, op) => { const s = glow(col, size, op); s.material.map = HALO; return s; };
const HALOP = 0.34, headGlow = halo(0xff9cc6, 5.2, HALOP);

// ---------------------------------------------------------------- the guide (Jerry 2026-12-21: a guide line you can turn on)
// A soft ribbon on the floor along the way ahead (about 8 beats of it), and a ring on the floor at each corner that
// brightens as you come to it. Off by default; the 引导 button (or ?guide) turns it on, and the choice is kept.
const guide = (() => {
  // (Jerry 2026-12-21 07:03: on the white floors the pale guide was lost; there it is dark grey.) The stretches whose
  // floor is light (beats): the glass room and the cream earth, the snow, the bath, the sky room and the drawn street,
  // the tatami, the white space and the petals, the home and the shrine, the mirror
  const LIGHT = [[22, 64], [103, 107], [223.45, 232.5], [256.4, 264], [272, 278.75], [282.75, 290.5], [322.6, 348.5], [438.1, 456.5]];
  const dark = b => LIGHT.some(([a, c]) => b >= a && b < c) ? 1 : 0;
  const pos = [], vb = [], kd = [], dk = [], uv = [], idx = [], HW = 0.17, push = (x, y, z, b, k, u, v) => { pos.push(x, y, z); vb.push(b); kd.push(k); dk.push(dark(b)); uv.push(u, v); return pos.length / 3 - 1; };
  const b0 = P[0].beat, b1 = END + 6, ST = 0.125;
  for (let i = 0; i < P.length - 1; i++) {     // one strip per straight piece, each run on by half its width so the corners close
    const q = P[i], e0 = Math.max(b0, q.beat), e1 = Math.min(b1, P[i + 1].beat); if (e1 <= e0) continue;
    const dx = q.dir === 'A' ? 1 : 0, dz = 1 - dx, nx = dz, nz = dx, n = Math.max(1, Math.ceil((e1 - e0) / ST));
    let pa = -1, pc = -1;
    for (let j = 0; j <= n; j++) {
      const b = e0 + (e1 - e0) * j / n, s = (b - q.beat) * MPB + (j === 0 ? -HW : j === n ? HW : 0), x = q.x + dx * s, z = q.z + dz * s, y = yAt(P, Math.min(b, e1 - 1e-4)) + 0.1;
      const a = push(x - nx * HW, y, z - nz * HW, b, 0, 0, 0), c = push(x + nx * HW, y, z + nz * HW, b, 0, 1, 0);
      if (pa >= 0) idx.push(pa, a, pc, pc, a, c);
      pa = a; pc = c;
    }
  }
  for (let k = 1; k <= LASTC; k++) {           // the rings at the corners
    const q = P[k], y = yAt(P, q.beat) + 0.11, R0 = 0.95;
    const i0 = push(q.x - R0, y, q.z - R0, q.beat, 1, 0, 0), i1 = push(q.x + R0, y, q.z - R0, q.beat, 1, 1, 0), i2 = push(q.x + R0, y, q.z + R0, q.beat, 1, 1, 1), i3 = push(q.x - R0, y, q.z + R0, q.beat, 1, 0, 1);
    idx.push(i0, i2, i1, i0, i3, i2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('vb', new THREE.Float32BufferAttribute(vb, 1));
  g.setAttribute('kd', new THREE.Float32BufferAttribute(kd, 1)); g.setAttribute('dk', new THREE.Float32BufferAttribute(dk, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uB: { value: -99 } },
    vertexShader: `attribute float vb, kd, dk; varying float vB, vK, vD; varying vec2 vUv;
      void main() { vB = vb; vK = kd; vD = dk; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uB; varying float vB, vK, vD; varying vec2 vUv;
      void main() {
        float ah = vB - uB, w = smoothstep(-0.05, 0.5, ah) * (1.0 - smoothstep(5.5, 8.5, ah));
        vec3 core = mix(vec3(1.0, 0.93, 0.97), vec3(0.2, 0.19, 0.23), vD), rim = mix(vec3(1.0, 0.45, 0.7), vec3(0.33, 0.29, 0.36), vD);
        float a; vec3 col;
        if (vK < 0.5) {
          float x = abs(vUv.x - 0.5) * 2.0, beam = fract(vB * 0.5 - uB * 0.5);
          a = (1.0 - smoothstep(0.55, 1.0, x)) * mix(0.5 + 0.25 * smoothstep(0.8, 1.0, beam), 0.8 + 0.2 * smoothstep(0.8, 1.0, beam), vD);
          col = mix(core, rim, smoothstep(0.2, 0.9, x));
        } else {
          float r = length(vUv - 0.5) * 2.0, near = 1.0 - clamp(ah / 2.5, 0.0, 1.0);
          float ring = smoothstep(0.62, 0.72, r) * (1.0 - smoothstep(0.86, 0.98, r)), dot = 1.0 - smoothstep(0.18, 0.3, r);
          a = ring * (0.45 + 0.5 * near) + dot * 0.6 * near;
          w *= smoothstep(-0.15, 0.05, ah);
          col = mix(rim, core, 0.35 + 0.6 * near);
        }
        a *= w; if (a < 0.01) discard;
        gl_FragColor = vec4(col, min(1.0, a * mix(0.85, 1.1, vD)));
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; scene.add(o);
  return { o, m, on: false };
})();
const GUIDE_KEY = 'shelter.guide';
guide.on = Q.has('guide') || (() => { try { return localStorage.getItem(GUIDE_KEY) === '1'; } catch { return false; } })();
// (round 14, AGENTS.md 6) bar 73: an amber line, her father, comes in beside the pink one, and it is the amber one you
// steer: from the crown the pink one runs on a little to the side, turning with it; at bar 88 the pink one stops; at bar
// 96 the amber one stops under the light pillar, and the pink one goes on from there (the line you steer is pink again)
// (Jerry 2026-12-22: the line's colour changes in a quick gradient, not at one stroke.) The way only ever runs toward +x and
// +z, so x + z is how far along it a point lies: over TURN beats from each change the colour runs from one to the other
// (linelook.js), on the line that is drawn as well as at its head. The line at the side stays pink
const TURN = 0.6, sideMat = lineLook(new THREE.MeshStandardMaterial({ color: 0xff9fc2, emissive: 0xff6fa8, emissiveIntensity: 0.45, roughness: 0.4 }));
{ const p = posAt(P, AMBER0), q = posAt(P, AMBEREND); LINEU.uLnA.value.set(p.x + p.z, q.x + q.z, TURN * MPB); }
const amberK = (b) => { const e = (c) => { const k = clamp((b - c) / TURN, 0, 1); return k * k * (3 - 2 * k); }; return e(AMBER0) * (1 - e(AMBEREND)); };
const HALOC = [new THREE.Color(0xff9cc6), new THREE.Color(0xffc06a)], LAMPC = [new THREE.Color(0xff7fb8), new THREE.Color(0xffa844)];
const amberAt = (b) => b >= AMBER0 - 0.001 && b < AMBEREND - 0.001;
const COMPL = { g: new THREE.Group(), segs: [], head: new THREE.Mesh(UNIT, UNSEEN), glow: halo(0xff9cc6, 5.0, HALOP), pts: null, left: null };
scene.add(COMPL.g);
function compUpdate(b) {             // the pink line beside the amber one (bars 73-88): the route shifted (-COMP, +COMP) runs beside it, corner for corner
  const C = COMPL, on = R && b >= AMBER0 && R.start < PINKSTOP;
  C.g.visible = on; if (!on) return;
  if (!C.pts) { C.pts = [{ b: AMBER0, ...posAt(P, AMBER0) }]; for (let k = 1; k <= LASTC; k++) if (P[k].beat > AMBER0 && P[k].beat < PINKSTOP) C.pts.push({ b: P[k].beat, x: P[k].x, z: P[k].z }); C.pts.push({ b: PINKSTOP, ...posAt(P, PINKSTOP) }); }
  const b0 = Math.max(AMBER0, R.start), b1 = Math.min(b, PINKSTOP), Y = yAt(P, b1), sx = -COMP, sz = COMP;
  if (C.from !== b0) { for (const m of C.segs) C.g.remove(m); C.segs.length = 0; C.from = b0; C.g.add(C.head, C.glow); }
  const pts = [{ b: b0, ...posAt(P, b0) }, ...C.pts.filter(p => p.b > b0 && p.b <= b1)], cur = posAt(P, b1);
  while (C.segs.length < pts.length) { const m = new THREE.Mesh(UNIT, sideMat); m.castShadow = true; C.segs.push(m); C.g.add(m); }
  for (let i = 0; i < pts.length; i++) { const a = pts[i], q = pts[i + 1] || cur; placeSeg(C.segs[i], a.x + sx, a.z + sz, q.x + sx, q.z + sz, Y, Y, i > 0); C.segs[i].visible = true; }
  for (let i = pts.length; i < C.segs.length; i++) C.segs[i].visible = false;
  C.head.scale.setScalar(LINE_W); C.head.position.set(cur.x + sx, Y + LINE_W / 2, cur.z + sz);
  PHONES2.rotation.y = cur.dir === 'A' ? Math.PI / 2 : 0;
  C.glow.position.set(cur.x + sx, Y + LINE_W + 0.3, cur.z + sz); C.glow.material.opacity = b >= PINKSTOP ? HALOP * (0.8 * Math.exp(-(b - PINKSTOP) * 0.25) + 0.2) : HALOP;
}
// does the line touch the pink one at its side? Then it is a fall, as with anything it runs into (Jerry 2026-12-22 17:53:
// on his phone it ran half over it, and nothing happened). Looked at by whole pieces, not only where the head is just now:
// what has been drawn stays, so a touch is found however few pictures there are, and whichever of the two ran into the other
const TOUCH_BY = LINE_W - 0.03;
function touchesPink(b) {
  const C = COMPL; if (!C.pts || b < AMBER0 || R.start >= PINKSTOP || b > PINKSTOP + 4) return false;
  const b0 = Math.max(AMBER0, R.start), b1 = Math.min(b, PINKSTOP), L = R.st.pts;
  const near = (p, q, u, v) => Math.min(p.x, q.x) - TOUCH_BY < Math.max(u.x, v.x) - COMP && Math.max(p.x, q.x) + TOUCH_BY > Math.min(u.x, v.x) - COMP
    && Math.min(p.z, q.z) - TOUCH_BY < Math.max(u.z, v.z) + COMP && Math.max(p.z, q.z) + TOUCH_BY > Math.min(u.z, v.z) + COMP;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i], q = L[i + 1] || R.head; if (p.b < AMBER0 - 0.3 || (L[i + 1] && L[i + 1].b < b - 4)) break;     // (not the piece it came on: the pink line starts beside it)
    let u = { b: b0, ...posAt(P, b0) };
    for (const c of C.pts) { if (c.b <= b0) continue; const v = c.b < b1 ? c : posAt(P, b1); if (near(p, q, u, v)) return true; if (c.b >= b1) break; u = c; }
  }
  return false;
}
// the head came here from (x, z) since the last picture: did it run into anything on its way, round its last corner? Or is it lost?
function strikes(x, z, b) {
  const h = R.head, L = R.st.pts, c = L[L.length - 1]; if (hopAt(b) && R.mode === 'path') return false;       // (in the air)
  const hit = c.b > R.lastB && c.b < b ? world.hit(x, z, c.x, c.z, h.y, BODY) || world.hit(c.x, c.z, h.x, h.z, h.y, BODY) : world.hit(x, z, h.x, h.z, h.y, BODY);
  if (hit) { stats.struck = hit.name; return true; }
  if (R.mode === 'free' && distToPath(P, h.x, h.z, b - 8, b + 8) > STRAY) { stats.struck = 'lost'; return true; }
  return false;
}
const AMBERHEAD = new THREE.Mesh(UNIT, UNSEEN); AMBERHEAD.scale.setScalar(LINE_W); AMBERHEAD.visible = false; scene.add(AMBERHEAD);
const AMBERGLOW = halo(0xffc06a, 5.2, HALOP); AMBERGLOW.visible = false; scene.add(AMBERGLOW);
// one straight piece of the line from (ax, ay, az) to (bx, by, bz): flat on the ground, or tilted where the stones of
// bars 37-40 carry it up (ay, by: the height of its underside)
// on: it goes on from a piece that is already there, which fills the corner. It then starts at that corner's edge and has no
// face there: a piece that began inside the other one let its hidden end show through as a thin dark seam
function placeSeg(m, ax, az, bx, bz, ay = 0, by = 0, on = false) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = Math.atan2(by - ay, L), L3 = Math.hypot(L, by - ay);
  m.rotation.set(0, 0, 0);
  if (Math.abs(dx) >= Math.abs(dz)) { m.scale.set(L3 + LINE_W, LINE_W, LINE_W); m.rotation.z = dx >= 0 ? t : -t; }
  else { m.scale.set(LINE_W, LINE_W, L3 + LINE_W); m.rotation.x = dz >= 0 ? -t : t; }
  m.position.set((ax + bx) / 2, (ay + by) / 2 + LINE_W / 2, (az + bz) / 2);
  m.userData.lay = [ax, az, bx, bz, ay, by, on]; m.geometry = UNIT;
  if (!on || LINEU.uLnS.value || ay !== by || dx < 0 || dz < 0) return;                              // (the round skin's pieces do overlap)
  const k = dx >= dz ? 'x' : 'z', cut = LINE_W - 0.002; m.geometry = k === 'x' ? OPENX : OPENZ; m.scale[k] -= cut; m.position[k] += cut / 2;
}

// ---------------------------------------------------------------- one run
// origin: the first beat of this try (the chosen place, or further back once the top bar was dragged there); dragged: the
// top bar was used in it, so it sets no record; skipped: crowns dragged past, not taken
let origin = START, dragged = false; const skipped = new Set(), gotCrown = c => c.taken && !skipped.has(c.beat);
let world = null, R = null, culler = null, stream = null, asBuilt = null, making = false;    // (making: the world is being put together, or put back)
// the flow skin's line lights what it passes, a little more on a tap; and the sun's haze comes in from the side the sun is on (look.js, post.js)
const sunV = new THREE.Vector3();
function lineLight(b, L) {
  const A = LOOK.uLkHead.value, B = LOOK.uLkHead2.value, k = R.alive && SET.skin === 'flow' ? GRADE.head : 0;
  const pt = LINEU.uLnP.value, pulse = pt.y * Math.exp(-pt.x * 7);
  headGlow.material.opacity = HALOP * (1 + 0.9 * pulse); LINEU.uLnH.value.copy(head.position);
  if (COMPL.g.visible) LINEU.uLnH2.value.copy(COMPL.head.position); else if (AMBERHEAD.visible) LINEU.uLnH2.value.copy(AMBERHEAD.position); else LINEU.uLnH2.value.set(0, -999, 0);
  A.set(R.head.x, (R.head.y || 0) + LINE_W + 0.5, R.head.z, k * (1 + 1.3 * pulse)); LOOK.uLkHeadC.value.lerpColors(LAMPC[0], LAMPC[1], amberK(b));
  if (COMPL.g.visible) { const q = COMPL.head.position; B.set(q.x, q.y + 0.9, q.z, k); LOOK.uLkHeadC2.value.setHex(0xff7fb8); } else B.w = 0;
  sunV.set(L.sunX, 34, L.sunZ).normalize().transformDirection(cam.matrixWorldInverse);
  const n = Math.hypot(sunV.x, sunV.y) || 1; look.leakD.set(sunV.x / n, sunV.y / n, (b * 0.6) % 600);
  look.leak = GRADE.leak * (0.45 + 0.55 * clamp(0.6 - sunV.z, 0, 1));
}
// (2026-12-22: every picture draws its shadows. Leaving them out of every other one made one light and one heavy frame by
// turns, and that is what an uneven step looks like)
renderer.shadowMap.autoUpdate = false;
const draw = () => { culler.shadowNow = renderer.shadowMap.needsUpdate = true; culler.risen = world.risen; culler.begin(cam); try { post.render(scene, cam, look); } finally { culler.end(); } };
let pausedAt = 0, holdB = -Infinity;            // pause (see below)
const cs = { x: 0, z: 0, y: null, shake: 0 };   // camera state
// the title's own view of the bedroom: low, along the room, with the light of the haze where the name stands. When the run
// starts the camera rises from it to the play camera in one sweep (hero: 1 = the title's view)
const HERO = { wide: { p: [-11, 7, 1.6], l: [6, 2.4, 3.8], fov: 34 }, tall: { p: [-11, 7.4, 0.6], l: [6, 3.4, 4.4], fov: 56 } }, heroP = new THREE.Vector3(), heroT = new THREE.Vector3(); let hero = START === -RUN_IN && AT === null ? 1 : 0;
// a run from the start, or (cp) from a crown taken in the last run: it starts on the bar before the crown, which runs
// by itself (AGENTS.md: the bar before a crown is a run-up), and you take over on the crown's beat
async function newRun(cp = null, onStep = null) {
  clearTweens(); making = true;
  if (!cp) { origin = START; dragged = false; skipped.clear(); } else if (cp.seek) { origin = Math.min(origin, cp.respawn); dragged = true; }
  const s0 = cp ? Math.max(origin, cp.respawn) : START;
  // in steps, a breath between them, so that the page can move its loading bar and take a tap (it froze for seconds on a
  // phone). While this goes on nothing is drawn: the last picture stays on the screen (frame, below)
  const inSteps = async (...jobs) => { let t = performance.now(), k = 0; for (const L of jobs) for (const s of L) { k = Math.max(k, s ?? k + (0.94 - k) * 0.02); if (performance.now() - t > 24) { if (onStep) onStep(k); await new Promise(r => setTimeout(r, 0)); t = performance.now(); } } };
  // the level is built once. Every other run is in the same one, put back to how it stood at first (rewind.js)
  const opening = !world;
  if (opening) {
    world = window.__world = new World(scene, P, { startBeat: null, endBeat: END + 10, gems: GEMS, crowns: CROWNS, low: LOW, occ: /[?&]occ/.test(location.search), slow: true });
    await inSteps(world.steps, pack(world.root));
    culler = new Culler(scene, world.root, world.sun); stream = new Stream(renderer, culler, P, -RUN_IN, END + 8); stream.start = s0;
    updateTweens(1e3);                                          // (what the building itself set going, her bedside lamp coming on, is done)
    asBuilt = new Rewind([world], [scene, P, culler, stream]); await inSteps(asBuilt.take()); culler.mark();
  } else { await inSteps(asBuilt.back()); culler.back(); stream.back(s0); }
  world.skipTo(s0); culler.again(); stream.floor = s0;
  lineGroup.clear(); lineGroup.add(live, head, headGlow);
  const st = new Steer(P, s0), h = st.head(s0), turnOver = cp ? cp.beat : s0;       // (turnOver: from here on the taps are the player's)
  let mine = st.next; while (mine <= LASTC && P[mine].beat < turnOver - 0.001) mine++;
  const first = mine <= LASTC ? P[mine].beat : turnOver;
  const got = cp ? cp.got.filter(g => g < s0) : [];                                   // (the gems this try has: the ones on the run-up are there to be taken again)
  R = { mode: 'path', st, autoK: st.next, buf: null, tapB: -Infinity,
    head: { x: h.x, z: h.z, y: h.y }, dir: h.dir, alive: true, good: cp ? cp.good : 0, got, gems: got.length, lastB: s0, start: s0,
    crown: cp, revived: !!cp, usedAuto: false, assist: first, bend: BENDS.findIndex(k => k > s0) };      // (assist: before the first corner that is the player's, taps do nothing: a second press of the start button used to end the run)
  if (R.bend < 0) R.bend = BENDS.length;
  feel.reset();
  for (const gm of world.gems) if (gm.beat < s0) { gm.taken = true; gm.g.visible = false; }
  for (const cr of world.crowns) if (cr.beat < origin || (cp && cr.beat <= cp.beat)) { cr.taken = true; cr.g.visible = false; }
  head.visible = true; headGlow.visible = true; live.visible = true;
  placeSeg(live, h.x, h.z, h.x, h.z, h.y, h.y); head.position.set(h.x, h.y + LINE_W / 2, h.z);
  // what eases into its colour or place over a second or so (the last places' sky came up out of black) is there already
  // (the first time the title is up meanwhile)
  if (!opening && s0 > -RUN_IN) { updateCam(s0, 1); for (let i = 0; i < 2; i++) world.update(s0, 1, R.head, cam.position); }
  cs.y = null; look.fail = 0; look.fade = 0; look.flash = 0; holdB = -Infinity; making = false;
}
// the shaders, one draw of each kind of thing, then what the first bars show; the rest follows as the line runs (stream.js)
const prepare = (onStep) => compileAll(renderer, scene, cam, culler, k => onStep(0.4 * k)).catch(() => {}).then(() => { strip(renderer, f => culler.shapes(f)); stream.learn(); return warmUp(renderer, scene, culler, 160, k => { stream.trim(R.start); onStep(0.4 + 0.35 * k); }); }).then(() => stream.prime(R.start, k => onStep(0.75 + 0.25 * k)));
// the drawn line: one straight piece between each two points of R.st (steer.js), the last one (`live`) out to the head.
// A piece is put down once, when the line turns, and never touched again
const goesOn = (i) => i > 0 && !R.st.pts[i].gap;       // (is there a piece before point i?)
function newPiece() {                // the point just added closes the piece before it
  const n = R.st.pts.length - 1, a = R.st.pts[n - 1], c = R.st.pts[n]; if (c.gap) return;             // (it flew over that, path.js HOPS)
  const m = new THREE.Mesh(UNIT, lineMat); m.castShadow = true; placeSeg(m, a.x, a.z, c.x, c.z, a.y, c.y, goesOn(n - 1)); lineGroup.add(m);
}
const isAmber = amberAt;
// bring the line to beat b: the jumps and their landings, a tap held over from the air, a corner missed
function stepLine(b) {
  const st = R.st;
  if (R.mode === 'path') {
    while (R.bend < BENDS.length && BENDS[R.bend] <= b && (st.next > LASTC || BENDS[R.bend] < P[st.next].beat)) {   // a bend in a long run (path.js): the line goes on as a new piece
      const k = BENDS[R.bend++], hop = HOPS.find(h => h[1] === k); st.bend(k, !!hop); newPiece();
      if (hop) {                     // it lands
        const h = st.head(k); world.liftBurst(h.x, h.y, h.z); noteBurst(); buzz(12); feel.land(h.x, h.y, h.z, isAmber(k));
      }
    }
    if (R.buf !== null && b >= R.buf) { const at = R.buf; R.buf = null; turnAt(at, 1); }
    if (st.next <= LASTC && judge.over(b, P[st.next].beat, GRACE)) { st.leave(b, false); R.mode = 'free'; }          // missed it: straight on
  }
  const h = st.head(b); R.head.x = h.x; R.head.z = h.z; R.head.y = h.y || 0; R.dir = h.dir;
}
const judge = new Judge(WIN, SPB); let judgeLat = null;
// a line that ran off after a wrong tap (a finger that bounced, two hasty taps) and is turned the right way again while it
// is still beside the way: the corner that comes next, or 0. It is on the route again from there: its taps, jumps and
// answers count (2026-12-22: it used to run on beside the way to the end, and picked up nothing any more)
function wayBack(b) {
  const h = R.st.head(b), dir = flip(h.dir); let j = 0; while (j < LASTC && P[j + 1].beat <= b) j++;
  if (P[j].dir !== dir) { if (j >= LASTC || P[j + 1].beat - b > WIN) return 0; j++; }          // (turned a little before the corner)
  return !hopAt(b) && Math.abs((h.y || 0) - yAt(P, b)) < 0.3 && distToPath(P, h.x, h.z, b - 6, b + 6) <= BACK ? j + 1 : 0;
}
function turnAt(b, strong) {
  const h = R.st.head(b), k = R.st.turn(b); newPiece();
  R.good++; world.react(k); noteBurst(); feel.tap(h.x, h.y, h.z, strong, isAmber(P[k].beat));
}
// a tap at beat bt (hand: by the player, not by the auto line). It turns the line at once; true if it did something
function tapAt(bt, hand = false) {
  if (!R.alive || (hand && bt - R.tapB < CHATTER)) return false;
  if (R.buf !== null && bt >= R.buf) stepLine(Math.max(bt, R.lastB));
  const st = R.st, k = st.next, c = k <= LASTC ? P[k].beat : Infinity, now = Math.max(bt, R.lastB);     // (now: never behind what is already on the screen)
  if (R.mode === 'path') {
    if (hand ? judge.hit(bt, c) : Math.abs(bt - c) <= WIN) {
      const hop = hopAt(now);
      if (hop) { R.buf = hop[1]; R.tapB = bt; return true; }          // still in the air, but the corner is close behind the landing: it turns as it lands
      if (hand) judge.learn(bt, c);
      R.tapB = bt; stepLine(now); turnAt(now, 1 - Math.min(1, Math.abs(bt - c) / WIN)); return true;
    }
    if (hopAt(now)) return false;                    // in the air a tap does nothing (as in the official levels)
    if (bt < holdB || bt - R.tapB < BOUNCE) return false;      // (while a pause is being left; a slip of the finger)
  }
  // a tap with no corner to go with it: the line turns right here, off the route
  R.tapB = bt; stepLine(now);
  const back = R.mode === 'free' ? wayBack(now) : 0;
  if (back) { st.join(now, back); newPiece(); R.mode = 'path'; while (R.bend < BENDS.length && BENDS[R.bend] <= now) R.bend++; }
  else { st.leave(now, true); newPiece(); R.mode = 'free'; }
  noteBurst(); return true;
}

// ---------------------------------------------------------------- music and flow
const music = new Music(chart, { mute: MUTE, localUrl: '../../audio/shelter_film_version.mp3' });
let state = 'title', since = performance.now(), silent = MUTE;
const NOSONG = 'nosong' in document.documentElement.dataset;      // (a packed app without the song, pack/stage.py: its settings do not speak of a file)
const look = { exposure: 1, bloom: 0.55, thr: 1.0, vig: 0.3, sat: 1.0, aces: 0.35, con: 1.03, lift: 0, flash: 0, fade: 0, fail: 0, tint: [1, 1, 1], leak: 0, leakD: new THREE.Vector3(1, 0, 0), leakC: GRADE.leakC, grain: 0.022 };
look.ao = aoFor(SET.q);
// choosing where to start (Jerry 2026-12-21 07:11: once he has passed the whole level once, he may start anywhere).
// Each place starts two beats before its first beat (?from= a bar), as the crowns' run-ups do.
// words for the player (Jerry 2026-12-21 10:59: everything on the screen is said to the player, on a phone or a computer)
const TOUCH = matchMedia('(pointer: coarse)').matches, TAPS = () => t(TOUCH ? 'T_touch' : 'T_key');
const hintT = k => k === 'h_start' ? t(k, { T: TAPS() }) : TOUCH ? '' : t(k, { T: t('T_card') });      // (on the cards the buttons do it, or a key; never a tap anywhere)
$('hint').textContent = hintT('h_start');
const CLEAR_KEY = 'shelter.cleared';
const STAGES = [1, 7, 13, 17, 27, 28, 30, 33, 49, 53, 57, 59, 62, 66, 69, 71, 72, 74, 78, 80, 82, 84, 88, 92, 96, 100, 111, 115];   // first bars; names in i18n.js
const placeAt = b => { let i = 0; while (i + 1 < STAGES.length && (STAGES[i + 1] - 1) * 4 <= b) i++; return i; };      // the place a beat belongs to
function showStages() {
  let ok = Q.has('stages'); try { ok = ok || localStorage.getItem(CLEAR_KEY) === '1'; } catch {}
  $('placesNote').hidden = ok;
  drawPlaces($('stages'), STAGES.length, { cur: ok ? STAGES.indexOf(FROM) : -1, locked: !ok, name: stageName,
    go: i => { closeSettings(); goTo(STAGES[i], true); } });
}
function showBest() {                                  // the title's own line of the record
  const v = getBest(), row = $('bestRow'); row.textContent = ''; if (!v) return;
  let g = null; try { g = localStorage.getItem(GEMS_KEY); } catch {}
  row.innerHTML = `<div class="run"><div class="fill" style="width:${v}%"></div></div><div class="facts"><span>${t('best', { p: v })}</span>${g === null ? '' : `<span class="gems">${gemCount(+g, GEMS.length)}</span>`}</div>`;
  { const at = CROWNS.map(c => atPct(c.beat)); standCrowns(row.firstChild, at, at.map(p => p <= v)); }
}
function ready() {
  $('pickMenu').classList.remove('live');
  compiled.then(() => { $('hint').style.display = ''; $('mainMenu').classList.add('live'); showBest(); });
}
// the music is fetched and unpacked while the world is being built (it is done off the page's own thread)
const finding = MUTE ? null : music.find().catch(() => null);
if (finding) finding.then(() => music.cue('../../audio/clear.mp3'));       // (Jerry 2026-12-22 15:15: every clear has its sound; a real harp in the song's own key, public domain)
if (finding) await Promise.race([music.busy, finding, new Promise(r => setTimeout(r, 400))]);     // (until it is under way: building the world holds the page up)
// the loading line on the title (ui.js loadTo): the world is built, in steps; then the shaders, then one draw of everything
const setLoad = loadTo;
await newRun(null, k => setLoad(0.08 + 0.47 * k)); setLoad(0.55);
// every place's shaders are built before the start (The Starry Flight does the same): nothing stutters when a scene
// comes in for the first time (where the browser can, in the background: the title stays smooth)
let loaded = false; const compiled = prepare(k => setLoad(0.55 + 0.45 * k)).then(() => { loaded = true; setLoad(1); keepOffline(); });
const CREDIT = 'credit';   // (Jerry 2026-12-21: only the credit, never the file's name)
if (MUTE) { setStatus('mute'); ready(); }
else {
  const found = await finding;
  if (found) { setStatus(CREDIT); ready(); }
  else { silent = true; setStatus('noMusic'); ready(); }       // no song: play without it, on the page's own clock; nobody is stopped to choose a file (Jerry 2026-12-22 19:26)
  $('songRow').hidden = $('songNote').hidden = NOSONG || !!music.own;      // (who has the song may add it in the settings: it stays on the device)
}
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const say = k => { const n = $('songNote').firstElementChild; n.dataset.i18n = k; n.textContent = t(k); };
  try { const bytes = await f.arrayBuffer(); await music.useBytes(bytes); music.save(f.name, bytes); silent = false; say('songOk'); }
  catch (err) { say('badFile'); }
});
// the result card, as in the official levels (Jerry 2026-12-21): the percentage, a bar with the three crowns on it (lit
// when taken), the memory shards, and two round buttons: revive from the crown (or the last revive point), and start over
for (const id of ['retryBtn', 'reviveBtn', 'cardPlaces', 'cardHome']) $(id).addEventListener('pointerdown', e => e.stopPropagation());
$('retryBtn').addEventListener('click', e => { e.stopPropagation(); retry(); });
$('reviveBtn').addEventListener('click', e => { e.stopPropagation();
  if (state === 'end' && R.endCp && !building) { build(R.endCp, true); return; }   // after the end: back to the last revive point (the second choice)
  if (state === 'fail' || state === 'ready') onTap(performance.now() + 1e4); });
// the last revive point before the end (Jerry 2026-12-21 14:06: even after a perfect clear you may go back to it and play
// on, as a second choice): the one this run took by hand, else the last crown or save point it passed (auto takes none)
function lastCp() {
  if (R.crown) return R.crown;
  const all = [...CROWNS, ...SAVES].filter(c => c.beat > R.start + 4 && c.beat < END).sort((a, b) => a.beat - b.beat), c = all[all.length - 1];
  return c ? { beat: c.beat, respawn: c.respawn, got: GEMS.map(g => g.beat).filter(g => g >= START && g < c.beat), good: 0, save: SAVES.includes(c) } : null;
}
const CROWN_SVG = '<svg viewBox="0 0 24 24"><path d="M3 18 4.6 7.5l4.6 4.3L12 4.5l2.8 7.3 4.6-4.3L21 18Z" fill="currentColor"/></svg>';
const BEST_KEY = 'shelter.best';
const GEMS_KEY = 'shelter.gems';                       // (the most diamonds in one try from the start, for the title)
const getBest = () => { try { return +localStorage.getItem(BEST_KEY) || 0; } catch { return 0; } };
const setBest = v => { try { localStorage.setItem(BEST_KEY, String(v)); } catch {} };
// confetti and a meteor shower over the result card, on a canvas of their own (index.html #fxc)
const celebrate = (() => {
  const cv = $('fxc'), g = cv.getContext('2d'), bits = [], stars = []; let run = false, last = 0, mEnd = 0;
  const COLS = ['#ffd9e8', '#ff9ec4', '#ffffff', '#9fd8ff', '#c7a8ff', '#ffb48a'];
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const tick = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; const W = innerWidth, H = innerHeight;
    g.clearRect(0, 0, W, H);
    if (t < mEnd && Math.random() < dt * 14) spawn();
    g.globalCompositeOperation = 'lighter';
    for (let i = stars.length - 1; i >= 0; i--) { const s = stars[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || s.y > H + 60 || s.x < -200) { stars.splice(i, 1); continue; }
      const k = Math.hypot(s.vx, s.vy), tx = s.x - s.vx / k * s.L, ty = s.y - s.vy / k * s.L, gr = g.createLinearGradient(s.x, s.y, tx, ty), al = Math.min(1, s.life * 1.5);
      gr.addColorStop(0, `rgba(255,255,255,${al})`); gr.addColorStop(0.25, `rgba(200,225,255,${al * 0.6})`); gr.addColorStop(1, 'rgba(160,190,255,0)');
      g.strokeStyle = gr; g.lineWidth = s.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(tx, ty); g.stroke();
      g.fillStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.arc(s.x, s.y, s.w * 1.4, 0, 6.3); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.vy += 520 * dt; p.vx *= 1 - dt * 1.2; p.vy *= 1 - dt * 1.6; p.x += (p.vx + Math.sin(t / 300 + p.ph) * 30) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.y > H + 30) { bits.splice(i, 1); continue; }
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(t / 160 + p.ph)); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6); g.restore(); }
    if (bits.length || stars.length || t < mEnd) requestAnimationFrame(tick); else { run = false; g.clearRect(0, 0, W, H); }
  };
  const spawn = () => { const W = innerWidth, H = innerHeight, sp = 800 + Math.random() * 700, a = 0.5 + Math.random() * 0.35;
    stars.push({ x: W * (0.1 + Math.random() * 1.1), y: -20 - Math.random() * H * 0.3, vx: -Math.cos(a) * sp, vy: Math.sin(a) * sp, L: 140 + Math.random() * 200, w: 1.4 + Math.random() * 2, life: 1.6 }); };
  const go = () => { if (run) return; run = true; size(); last = performance.now(); requestAnimationFrame(tick); };
  addEventListener('resize', () => { if (run) size(); });
  return {
    confetti(n = 1) { const W = innerWidth, H = innerHeight, N = Math.round((TOUCH ? 90 : 150) * n);
      for (let i = 0; i < N; i++) { const side = i % 2 ? 1 : -1, a = -Math.PI / 2 - side * (0.2 + Math.random() * 0.45), sp = 500 + Math.random() * 650;
        bits.push({ x: side < 0 ? W * 0.04 : W * 0.96, y: H * 0.95, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * (H / 800 + 0.4), r: Math.random() * 6, vr: (Math.random() - 0.5) * 10, s: 6 + Math.random() * 6, c: COLS[i % COLS.length], ph: Math.random() * 6 }); }
      go(); },
    meteors(sec = 9) { mEnd = performance.now() + sec * 1000; for (let i = 0; i < 6; i++) spawn(); go(); },
    clear() { bits.length = 0; stars.length = 0; mEnd = 0; },
  };
})();
window.__celebrate = (k) => { if (k === 'meteors') celebrate.meteors(); else celebrate.confetti(k === 'perfect' ? 2 : 1); };
const atPct = b => clamp((b + RUN_IN) / (END + RUN_IN), 0, 1) * 100;
let cardKey = 'h_retry', cardAt = -1;
const nameCard = () => { $('cardWhere').textContent = cardAt < 0 ? t('clearedRun') : t('stoppedAt', { n: stageName(cardAt) }); };
function showCard(kind, b, pct) {
  const got = CROWNS.map(cr => { const w = world.crowns.find(c => c.beat === cr.beat); return !!(w && gotCrown(w)); });
  const fill = $('progFill'); fill.style.transition = 'none'; fill.style.width = '0%';
  cardAt = kind === 'end' ? -1 : placeAt(b); nameCard();
  { const all = GEMS.filter(g => g.beat >= origin).length; $('cardSub').innerHTML = gemCount(R.gems, all); }
  const rev = kind === 'fail' && !!R.crown;
  R.endCp = kind === 'end' ? lastCp() : null;
  $('reviveBtn').style.display = rev || R.endCp ? '' : 'none';
  $('reviveBtn').classList.toggle('main', rev); $('retryBtn').classList.toggle('main', !rev);       // at the end it is the second choice: playing again stays the big one, and comes first
  $('retryBtn').parentNode.insertBefore(rev ? $('reviveBtn') : $('retryBtn'), rev ? $('retryBtn') : $('reviveBtn'));
  if (rev) $('reviveTxt').textContent = t('revive');
  if (R.endCp) $('reviveTxt').textContent = t('reviveLast');
  $('reviveBtn').classList.toggle('last', !rev); $('retryBtn').classList.toggle('last', rev); $('cardPlaces').hidden = rev || !!R.endCp;      // (three at most: with nothing to go back to, the places take the third seat)
  cardKey = rev ? 'h_revive' : kind === 'end' ? 'h_again' : 'h_retry'; $('cardHint').textContent = hintT(cardKey);
  // (Jerry 2026-12-21 11:11) a new best: confetti and a word; a perfect clear (all three crowns, every diamond, from the
  // first bar by hand and never revived: a revive rules it out) brings a meteor shower. Only runs from the start, played
  // by hand, count.
  const counts = !AUTO && !R.usedAuto && !dragged && FROM === 1, best = getBest(), rec = counts && pct > best && pct >= 1;
  const perfect = counts && kind === 'end' && !R.revived && R.gems >= GEMS.length && world.crowns.every(c => c.taken);
  const demo = !counts && kind === 'end' && (AUTO || R.usedAuto);   // (Jerry 13:15) an auto run that reaches the end shows the perfect clear too, as a show: nothing is recorded
  const mark = counts && !rec && best > pct && best < 100 ? best : 0; if (mark) $('cardWhere').textContent += ` · ${t('bestMark')} ${best}%`;      // how far the best run came, on the same bar
  if (rec) setBest(pct);
  if (counts) try { if (R.gems > (+localStorage.getItem(GEMS_KEY) || 0) || localStorage.getItem(GEMS_KEY) === null) localStorage.setItem(GEMS_KEY, String(R.gems)); } catch {}
  if (perfect) { openNow = true; try { localStorage.setItem(PERFECT_KEY, '1'); } catch {} }   // (unlocks the headphones and the flowing line)
  const badge = $('cardBadge');
  badge.textContent = perfect || demo ? t('perfect') : rec ? (best > 0 ? t('newRecPrev', { p: best }) : t('newRec')) : '';
  $('cardNote').textContent = perfect ? t('perfectNote') : demo ? t('autoDemo') : counts && kind === 'end' && R.revived ? t('notPerfect') : '';
  $('cardWhere').hidden = perfect || demo;
  setTimeout(() => { if (state === kind || state === 'ready') { $('card').classList.remove('hidden'); countTo($('cardBig'), pct); requestAnimationFrame(() => { fill.style.transition = ''; fill.style.width = pct + '%'; });
    standCrowns($('cardProg'), CROWNS.map(c => atPct(c.beat)), got, mark);        // the crowns light up as the line reaches them
    if (perfect || demo) celebrate.meteors(); if (perfect || demo || rec) celebrate.confetti(perfect || demo ? 2 : 1); } }, kind === 'fail' ? 700 : 1300);
}

async function startRun() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();   // (Space must not press the button last clicked)
  state = 'starting'; release(); GOV.fresh(); if (!AUTO) music.rate = 1; seeking = false; grabOn();
  $('title').classList.add('hidden'); $('card').classList.add('hidden'); celebrate.clear();
  if (silent) { music.clock.mode = 'perf'; music.clock.startBeat = R.start; music.clock.p0 = performance.now() + 150;
    if (!MUTE) music.ensureCtx().resume().catch(() => {}); }          // (for the sound of a clear)
  else await music.start(R.start);
  state = 'play'; since = performance.now(); wake(true);
}
// small things a game should do: a short buzz on a tap (phones that can), and the screen kept awake while playing
const buzz = (ms) => { if (SET.buzz && COARSE && navigator.vibrate) try { navigator.vibrate(ms); } catch {} };
let wakeL = null;
async function wake(on) {
  try { if (on && !wakeL && navigator.wakeLock && !document.hidden) { wakeL = await navigator.wakeLock.request('screen'); wakeL.addEventListener('release', () => { wakeL = null; }); }
    else if (!on && wakeL) { const w = wakeL; wakeL = null; await w.release(); } } catch { wakeL = null; }
}
function fail(b) {
  R.alive = false; state = 'fail'; since = performance.now();
  if (!silent) music.stop(0.7, true);                    // (the music runs down like a tape)
  head.visible = false; headGlow.visible = false;
  burst(R.head.x, R.head.z, R.head.y || 0);
  cs.shake = SET.calm ? 0.2 : 0.6; buzz(70); wake(false);
  tween(0.5, k => { look.fail = ease.out(k); });
  const pct = clamp(Math.floor((b + RUN_IN) / (END + RUN_IN) * 100), 0, 99);
  showCard('fail', b, pct);
  setTimeout(() => { if (state === 'fail') prepRun(); }, 900);
}
// Jerry 2026-12-19: once the line has fallen, the way back is built at once, whether or not you go on.
// (Jerry 2026-12-22 06:23: the wait after a fall was far too long, and never the same.) Nothing is built again: the level
// is put back to how it stood (newRun, rewind.js), and what the first bars show is still on the graphics card, or goes
// there now (stream.js). A tap in the meantime starts the run as soon as that is done. The bar on the card is only
// for a device that needs longer than a moment.
// (Jerry 2026-12-22 17:41) None of it is seen: the picture stays where the line fell until you press a button. The level
// behind it is another place already, so the last picture is kept (post.js keep) and no other is drawn meanwhile; on the
// press it gives way to the new place in a third of a second
let held = false, fresh = false, veil = 0;
const hold = () => { if (!held && world) { post.keep(); held = true; still = 0; } };
const release = () => { if (held) { held = false; fresh = true; veil = 1; } };
let building = false, pendingGo = false, retryAfter = false;
function cardLoad(k) {
  const box = $('cardLoad'), f = box.firstElementChild;
  if (k <= 0.05) { box.classList.remove('done'); f.style.transition = 'none'; f.style.transform = `scaleX(${k})`; void f.offsetWidth; f.style.transition = ''; box.style.display = ''; return; }
  f.style.transform = `scaleX(${k})`; if (k >= 1) setTimeout(() => { if (!building) box.classList.add('done'); }, 450);
}
function build(cp, go) {
  hold(); building = true; pendingGo = go; let shown = false; const t0 = performance.now(), bar = (k) => { if (!shown && performance.now() - t0 > 500) { shown = true; cardLoad(0.04); } if (shown) cardLoad(k); };
  setTimeout(async () => {
    await newRun(cp, k => bar(0.06 + 0.4 * k)); state = 'ready'; since = performance.now();
    stream.flush(k => bar(0.5 + 0.49 * k))
      .then(() => { building = false; if (shown) cardLoad(1);
        if (retryAfter) { retryAfter = false; build(null, true); return; }
        if (pendingGo && state === 'ready') { pendingGo = false; startRun(); } });
  }, 0);
}
function prepRun() { if (state !== 'fail' || building) return; build(R.crown || null, false); }
function retry() { if (building) { retryAfter = true; pendingGo = true; return; } if (state === 'fail' || state === 'end' || state === 'ready') build(null, true); }
// another place, or back to the title, in the page as it is: the level stands already, so nothing is loaded again
// (Jerry 2026-12-22 15:51: these used to load the page anew)
const titleSub = () => { $('subT').textContent = START > -RUN_IN ? stageName(placeAt(START + RUN_IN)) : t('sub'); document.body.classList.toggle('atplace', START > -RUN_IN); };
let going = false;
async function goTo(from, play) {
  if (going) return; going = true; pendingGo = retryAfter = false; const wasHeld = held;
  while (building) await new Promise(r => setTimeout(r, 20));      // (the way back that is made ready behind the card)
  if (!silent && (state === 'play' || state === 'starting')) music.stop(0.3); wake(false);
  FROM = from; START = (FROM - 1) * 4 - RUN_IN; titleSub(); celebrate.clear();
  $('pause').classList.add('hidden'); $('pause').style.pointerEvents = 'none'; $('pauseBtn').textContent = t('pause'); $('card').classList.add('hidden');
  if (play) { $('title').classList.add('hidden'); state = 'fail'; build(null, true); }
  else { building = true; state = 'title'; hero = 1; showBest(); $('title').classList.remove('hidden'); await newRun(null); await stream.flush(() => {}); building = false; if (wasHeld) release(); }
  going = false;
}
function finish() {
  state = 'end'; since = performance.now();
  if (!AUTO && !dragged && FROM === 1) { try { localStorage.setItem(CLEAR_KEY, '1'); } catch {} }   // a whole run played by hand: from now on any place can be the start
  if (!silent) music.stop(2.6); music.ring(1.0); wake(false);
  tween(1.8, k => { look.fade = ease.inOut(k) * 0.55; });     // her room stays faintly behind the card
  showCard('end', END, 100);
}
function burst(x, z, y = 0) {
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(UNIT, headMat); const s = 0.2 + Math.random() * 0.25; m.scale.setScalar(s);
    m.position.set(x, y + LINE_W / 2, z); lineGroup.add(m);
    const vx = (Math.random() - 0.5) * 9, vz = (Math.random() - 0.5) * 9, vy = 3 + Math.random() * 6;
    tween(1.1, k => { const t = k * 1.1; m.position.set(x + vx * t, Math.max(s / 2, y + LINE_W / 2 + vy * t - 9.8 * t * t), z + vz * t); m.rotation.x = t * 6; if (k >= 1) lineGroup.remove(m); });
  }
}
function onTap(perf) {
  if (state === 'title') { if ($('hint').style.display !== 'none' && !building) startRun(); return; }
  if (state === 'play' && AUTO) { pause(); return; }   // (Jerry 2026-12-20: in auto mode a tap on the screen pauses too)
  if (state === 'play') { const bt = music.beatAt(perf) - music.latency / SPB;
    if (judgeLat !== music.latency) { judgeLat = music.latency; judge.lean = 0; }      // (the delay was set anew: what was learnt no longer holds)
    if (!AUTO && bt >= R.assist - WIN + judge.lean && tapAt(bt, true)) buzz(8); return; }   // (the run-up to a crown runs by itself)
  if (state === 'starting') return;
  if (building) { if (state === 'ready' || performance.now() - since >= 700) pendingGo = true; return; }   // (it starts when it is built)
  if (state === 'ready') { if (performance.now() - since > 150) startRun(); return; }   // (built while the card was up)
  if (performance.now() - since < 700) return;
  if (state === 'fail') { build(R.crown || null, true); return; }
  if (state === 'end') build(null, true);
}
// ---------------------------------------------------------------- pause (Jerry, 2026-12-16): P at any time, Space too in auto mode
// The music stops where it is; going on starts it again from that beat, and the line waits for it.
const whereNow = () => t('nowAt', { n: stageName(placeAt(R.lastB)), p: Math.floor(atPct(R.lastB)) });
function pause() {
  if (state !== 'play' || AT !== null) return;
  pausedAt = R.lastB; state = 'pause';
  if (!silent) music.stop(0.25); wake(false);
  $('pauseSub').textContent = TOUCH ? '' : t('p_key'); $('pauseWhere').textContent = whereNow();
  $('pause').classList.remove('hidden'); $('pause').style.pointerEvents = 'auto'; $('pauseBtn').textContent = t('resume');
}
async function resume() {
  if (state !== 'pause') return;
  $('pause').classList.add('hidden'); $('pause').style.pointerEvents = 'none'; $('pauseBtn').textContent = t('pause');
  state = 'starting';
  // so the beat the line sees picks up exactly where it stopped. By hand, the music comes in two beats earlier and the
  // picture holds until it is there: time to find the beat again
  const lead = AUTO ? 0 : 2, from = pausedAt - lead + music.latency / SPB;
  if (silent) { music.clock.mode = 'perf'; music.clock.startBeat = from; music.clock.p0 = performance.now() + 150; }
  else await music.start(from);
  holdB = pausedAt; state = 'play'; since = performance.now(); wake(true);
}
const togglePause = () => { if (state === 'play') pause(); else if (state === 'pause') resume(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });   // leaving the tab or the app pauses too
// (Jerry 2026-12-20 16:09: after he left mid-way the line went on by itself, and later he could revive at a part he had
// never reached. Leaving the page in any way pauses now: another window or app (blur), the page going away (pagehide), or
// the page not being drawn for a while (a hidden frame in another page: no visibilitychange comes, see frame())
addEventListener('blur', () => pause());
addEventListener('pagehide', () => pause());
for (const el of [canvas, $('title'), $('card'), $('pause')]) el.addEventListener('contextmenu', e => e.preventDefault());   // (a long press or a right click must not open a menu in the middle of play)
// (Jerry 2026-12-22 15:44: after a pause, a fall or the end only the buttons go on, not a tap just anywhere)
const onScreen = at => { if (state === 'title' || state === 'play') onTap(at); };
canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (e.button) return; onScreen(e.timeStamp); });      // (only the left button counts, Jerry 2026-12-22)
for (const id of ['title', 'card', 'pause']) $(id).addEventListener('pointerdown', e => { if (e.target.closest('label,button,a,input,.seg,#stages')) return; e.preventDefault(); if (e.button) return; onScreen(e.timeStamp); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.key === 'Escape') { e.preventDefault(); if (setOpen) closeSettings(); else if (state === 'play' || state === 'pause') togglePause(); else openSettings(); return; }
  if (setOpen) { if (cal.on && (e.key === 'f' || e.key === 'F' || e.key === ' ')) { e.preventDefault(); calTap(e.timeStamp); } return; }
  if (e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePause(); return; }
  if (e.key === ' ' && AUTO && (state === 'play' || state === 'pause')) { e.preventDefault(); togglePause(); return; }
  if (state === 'pause') return;                       // F does not go on by itself: P or the button does
  if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F' || e.key === ' ') { e.preventDefault(); onTap(e.timeStamp); }   // (code: with a Chinese or Japanese input method on, key says 'Process')
});
const pauseBtn = $('pauseBtn');
pauseBtn.addEventListener('pointerdown', e => e.stopPropagation());
pauseBtn.addEventListener('click', e => { e.stopPropagation(); togglePause(); pauseBtn.blur(); });
// ---------------------------------------------------------------- settings (Jerry 2026-12-21 13:11)
const setL = $('settings');
let setOpen = false;
function openSettings(page) { if (state === 'play') pause(); setOpen = true; if (page || $('sheet').dataset.page === 'places') openPage(page || 'play'); sheetWords(); setL.classList.remove('hidden'); setL.style.pointerEvents = 'auto'; showSettings(); }
function closeSettings() { if (cal.on) calStop(); setOpen = false; setL.classList.add('hidden'); setL.style.pointerEvents = 'none'; }
setL.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === setL) closeSettings(); });
$('startBtn').addEventListener('click', e => { e.stopPropagation(); if (state === 'title' && $('hint').style.display !== 'none' && !building) startRun(); });
for (const [id, page] of [['titleSet', 'play'], ['skinsBtn', 'skins'], ['placesBtn', 'places'], ['cardPlaces', 'places'], ['authorLink', 'about']]) $(id).addEventListener('click', e => { e.stopPropagation(); if (page === 'places') showStages(); openSettings(page); sheetWords(); });
$('cardHome').addEventListener('click', e => { e.stopPropagation(); goTo(1, false); });
const sheetWords = () => applyDom($('sheet'));      // (the sheet's own title changes with its page)
$('setDone').addEventListener('click', e => { e.stopPropagation(); closeSettings(); });
$('setBtn').addEventListener('pointerdown', e => e.stopPropagation());
$('setBtn').addEventListener('click', e => { e.stopPropagation(); $('setBtn').blur(); setOpen ? closeSettings() : openSettings(); });
const tog = (id, on) => { const b = $(id); b.classList.toggle('on', !!on); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!on); b.setAttribute('aria-label', b.previousElementSibling.textContent); };
const seg = (id, v) => { for (const b of $(id).querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === v); };
// the headphones and the flowing line are earned (Jerry 2026-12-21 14:07-14:08, 2026-12-22 02:27): locked until one perfect clear by hand (from bar 1, every
// crown, every diamond, never revived, never auto: the same test as the meteor shower)
const EARNED = ['flow', 'phones'];
function lockSkins() {
  const ok = cleared();
  // auto play too (Jerry 2026-12-22 12:38)
  $('autoBtn').classList.toggle('locked', !ok && !MUTE); $('autoNote').textContent = t(ok || MUTE ? 'autoNote' : 'au_locked');
  for (const k of EARNED) { const b = $('skinSeg').querySelector(`[data-v="${k}"]`); if (!b) continue; b.classList.toggle('locked', !ok); b.title = ok ? '' : t('sk_locked'); }
  if (!ok && EARNED.includes(SET.skin)) { SET.skin = 'glow'; saveSet(); applySkin(); }
}
function showSettings() {
  lockSkins(); seg('qSeg', SET.q); seg('skinSeg', SET.skin);
  tog('guideBtn', guide.on); tog('autoBtn', AUTO); tog('calmBtn', SET.calm); tog('vibBtn', SET.buzz); tog('fpsBtn', SET.fps); tog('fsBtn', !!document.fullscreenElement);
  vol.value = Math.round(music.vol * 100); lat.value = Math.round(music.latency * 1000); $('latV').textContent = `${lat.value} ms`; $('volV').textContent = vol.value + '%'; paint(vol); paint(lat);
  seg('barSeg', SET.bars); showBars(SET.bars); $('barNote').textContent = SET.bars === 'hover' ? t(TOUCH ? 'bn_touch' : 'bn_mouse') : SET.bars === 'never' ? t('bn_never') : ''; if (SET.bars !== 'never') $('barNote').textContent += t('bn_drag'); grabOn();
  $('skinNote').textContent = cleared() ? '' : t('sk_locked');
  const needLoad = (SET.q === 'low') !== (LOW0 && !(SET.q === 'auto' && COARSE)) && ((SET.q === 'low') !== !SHADOW0);
  $('qNote').textContent = t('qn_' + SET.q) + (needLoad ? t('qn_reload') : '');
}
// quality: sharpness and the contact shade change at once; 'low' (fewer things, no shadows) on the next load
for (const b of $('qSeg').querySelectorAll('button')) b.addEventListener('click', e => { e.stopPropagation();
  SET.q = b.dataset.v; saveSet(); GOV.on = AT === null && !Q.has('fixed') && SET.q === 'auto'; GOV.i = 0; GOV.cap = 0; GOV.ts.length = 0; GOV.trial = null;
  look.ao = aoFor(SET.q); post.useAO = look.ao > 0; resize(); showSettings(); });
// the song's line and auto play's bar (Jerry 2026-12-22 02:31): out of sight until the mouse goes to them (on a phone: in the pause), always there, or never
showBars(SET.bars);
for (const b of $('barSeg').querySelectorAll('button')) b.addEventListener('click', e => { e.stopPropagation(); SET.bars = b.dataset.v; saveSet(); showSettings(); });
for (const b of $('skinSeg').querySelectorAll('button')) b.addEventListener('click', e => { e.stopPropagation();
  if (EARNED.includes(b.dataset.v) && !cleared()) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
  SET.skin = b.dataset.v; saveSet(); applySkin(); showSettings(); });
const vol = $('vol'), lat = $('lat');
for (const el of [vol, lat]) for (const ev of ['pointerdown', 'click', 'keydown']) el.addEventListener(ev, e => e.stopPropagation());
vol.addEventListener('input', () => { music.setVolume(vol.value / 100); $('volV').textContent = vol.value + '%'; paint(vol); });
lat.addEventListener('input', () => { music.latency = lat.value / 1000; try { localStorage.setItem('shelter-lat', String(lat.value)); } catch {} $('latV').textContent = `${lat.value} ms`; paint(lat); });
const autoBtn = $('autoBtn'), guideBtn = $('guideBtn');
autoBtn.addEventListener('click', e => { e.stopPropagation();
  if (!AUTO && !cleared() && !MUTE) { autoBtn.classList.remove('shake'); void autoBtn.offsetWidth; autoBtn.classList.add('shake'); return; }
  AUTO = !AUTO; if (R) R.autoK = R.st.next; if (!AUTO) setRate(1); showSettings(); });
guideBtn.addEventListener('click', e => { e.stopPropagation(); guide.on = !guide.on; try { localStorage.setItem(GUIDE_KEY, guide.on ? '1' : '0'); } catch {} showSettings(); });
$('calmBtn').addEventListener('click', e => { e.stopPropagation(); SET.calm = !SET.calm; saveSet(); showSettings(); });
$('vibBtn').addEventListener('click', e => { e.stopPropagation(); SET.buzz = !SET.buzz; saveSet(); buzz(20); showSettings(); });
$('fpsBtn').addEventListener('click', e => { e.stopPropagation(); SET.fps = !SET.fps; saveSet(); $('fpsTag').style.display = SET.fps ? '' : 'none'; showSettings(); });
const fullBtn = $('fullBtn');
function updateFullscreen() {
  const active = !!document.fullscreenElement;
  const key = active ? 'exitFull' : 'full';
  fullBtn.dataset.i18nTitle = key;
  fullBtn.title = t(key);
  fullBtn.setAttribute('aria-label', fullBtn.title);
  fullBtn.querySelector('path').setAttribute('d', active ? 'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
  tog('fsBtn', active);
}
async function toggleFullscreen(e) {
  e.stopPropagation();
  e.currentTarget.blur();
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {}
  updateFullscreen();
}
$('fsBtn').addEventListener('click', toggleFullscreen);
fullBtn.addEventListener('pointerdown', e => e.stopPropagation());
fullBtn.addEventListener('click', toggleFullscreen);
fullBtn.hidden = !document.fullscreenEnabled || !matchMedia('(any-pointer: fine)').matches;
document.addEventListener('fullscreenchange', updateFullscreen);
updateFullscreen();
if (!(COARSE && navigator.vibrate)) $('vibRow').style.display = 'none';      // (only where the phone can buzz)
if (!document.fullscreenEnabled) $('fsRow').style.display = 'none';           // (iPhone Safari has no full screen for pages)
$('pinRow').hidden = !canPin;                                               // (but a page on the home screen is full screen)
$('fpsTag').style.display = SET.fps ? '' : 'none';
{ let armed = 0; $('clearBtn').addEventListener('click', e => { e.stopPropagation(); const b = $('clearBtn');
  if (Date.now() - armed > 3000) { armed = Date.now(); b.textContent = t('clearSure'); return; }
  for (const k of [BEST_KEY, GEMS_KEY, CLEAR_KEY, PERFECT_KEY]) try { localStorage.removeItem(k); } catch {}
  if (AUTO && !MUTE) { AUTO = false; setRate(1); }
  openNow = false; lockSkins(); showSettings(); showBest();   // (what a perfect clear opened locks again)
  armed = 0; b.textContent = t('clearDone'); setTimeout(() => { b.textContent = t('clear'); }, 1800); }); }
// the sound's delay, measured: 12 soft clicks on the beat, tap along with the last 8; the median of how late the taps
// came (against what the speakers or headphones were playing at that moment) is the delay
const cal = { on: false, clicks: [], offs: [] };
function calStart() {
  const c = music.ensureCtx(); c.resume().catch(() => {});
  cal.on = true; cal.offs.length = 0; cal.clicks.length = 0;
  const t0 = c.currentTime + 0.6;
  for (let i = 0; i < 12; i++) { const t = t0 + i * SPB, o = c.createOscillator(), g = c.createGain(); o.frequency.value = i % 4 ? 880 : 1320; o.connect(g).connect(c.destination);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 * Math.max(0.2, music.vol), t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.start(t); o.stop(t + 0.1); cal.clicks.push(t); }
  $('calBtn').textContent = t('calLive'); $('calBtn').classList.add('live');
  cal.end = setTimeout(calDone, (0.6 + 12 * SPB + 0.6) * 1000);
}
function calTap(perf) {
  if (!cal.on) return; const h = music.heard(perf);
  let best = null; for (let i = 4; i < cal.clicks.length; i++) { const d = h - cal.clicks[i]; if (Math.abs(d) < SPB / 2 && (best === null || Math.abs(d) < Math.abs(best))) best = d; }
  if (best !== null) cal.offs.push(best); buzz(6);
}
function calDone() {
  cal.on = false; $('calBtn').classList.remove('live');
  if (cal.offs.length < 5) { $('calBtn').textContent = t('calFew'); return; }
  const q = cal.offs.slice().sort((a, b) => a - b), med = q[Math.floor(q.length / 2)], ms = clamp(Math.round(med * 1000 / 5) * 5, -100, 300);
  lat.value = ms; lat.dispatchEvent(new Event('input')); $('calBtn').textContent = t('calDone', { v: ms });
}
function calStop() { clearTimeout(cal.end); cal.on = false; $('calBtn').classList.remove('live'); $('calBtn').textContent = t('cal'); }
$('calBtn').addEventListener('pointerdown', e => { e.stopPropagation(); if (cal.on) { calTap(e.timeStamp); e.preventDefault(); } });
$('calBtn').addEventListener('click', e => { e.stopPropagation(); if (!cal.on) calStart(); });
// the pause menu: go on, start over, settings, back to the title
for (const id of ['pmGo', 'pmRetry', 'pmSet', 'pmHome']) $(id).addEventListener('pointerdown', e => e.stopPropagation());
$('pmGo').addEventListener('click', e => { e.stopPropagation(); resume(); });
$('pmSet').addEventListener('click', e => { e.stopPropagation(); openSettings(); });
$('pmHome').addEventListener('click', e => { e.stopPropagation(); goTo(1, false); });
$('pmRetry').addEventListener('click', e => { e.stopPropagation(); if (state !== 'pause') return;
  $('pause').classList.add('hidden'); $('pause').style.pointerEvents = 'none'; $('pauseBtn').textContent = t('pause'); state = 'fail'; build(null, true); });
// ---------------------------------------------------------------- languages (Jerry 2026-12-21 13:15: Chinese, English, Japanese, on the title and in the settings)
function langSegs() {
  for (const id of ['langSeg', 'langSeg2']) { const box = $(id); if (!box) continue;
    if (!box.childElementCount) for (const [k, n] of LANGS) { const b = document.createElement('button'); b.dataset.v = k; b.textContent = n;
      b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); setLang(k); relang(); b.blur(); }); box.appendChild(b); }
    seg(id, LANG); }
}
function relang() {
  applyDom(); langSegs(); titleSub(); setStatus(statusKey);
  $('hint').textContent = hintT('h_start'); $('cardHint').textContent = hintT(cardKey); $('reviveTxt').textContent = t(R && R.endCp ? 'reviveLast' : 'revive');
  $('pauseSub').textContent = TOUCH ? '' : t('p_key'); $('pauseBtn').textContent = t(state === 'pause' ? 'resume' : 'pause');
  showStages(); showBest(); nameCard(); if (state === 'pause') $('pauseWhere').textContent = whereNow();
  $('clearBtn').textContent = t('clear'); if (!cal.on) $('calBtn').textContent = t('cal');
  if (setOpen) showSettings();
}
// ---------------------------------------------------------------- auto play: drag the bar to jump anywhere, and a speed (Jerry 13:15)
// Jumping builds the world again from that beat, as a revive does (the loading bar shows it); the speed runs the music
// and the beat clock faster or slower together. Playing by hand is always at 1x.
const abar = $('autoBar'), seek = $('seek');
let seeking = false, dragging = false, abShown = false;
const mmss = b => { const s = Math.max(0, Math.round((b + RUN_IN) * SPB)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const seekBeat = () => START + (END - START) * seek.value / 1000;
$('autoLen').textContent = mmss(END);
for (const ev of ['pointerdown', 'click', 'keydown', 'touchstart']) abar.addEventListener(ev, e => e.stopPropagation(), { passive: true });
seek.addEventListener('pointerdown', () => { dragging = true; });
seek.addEventListener('input', () => { dragging = true; $('autoT').textContent = mmss(seekBeat()); paint(seek); });
seek.addEventListener('change', () => { dragging = false; seekTo(seekBeat()); seek.blur(); });
function seekTo(b) {
  if (!AUTO || building || !['play', 'pause', 'starting', 'ready'].includes(state)) return;
  b = clamp(Math.round(b), clearedOnce() ? -RUN_IN : START, END - 6);
  if (!silent) music.stop(0.15);
  $('pause').classList.add('hidden'); $('pause').style.pointerEvents = 'none'; $('pauseBtn').textContent = t('pause');
  seeking = true; state = 'fail';
  const got = GEMS.map(g => g.beat).filter(g => g >= START && g < b), good = taps.filter(x => x >= START && x < b).length;
  build(Math.abs(b - START) > 0.5 ? { beat: b, respawn: b, got, good, seek: true } : null, true);
}
// the line along the top (Jerry 2026-12-22 04:20): once the level has been cleared by hand it can be dragged, and the game
// goes on from there. By hand it comes in a bar before, as after a fall, and you take over where you let go. With a mouse
// at any time (it pauses while you hold it); by touch in the pause, since in play a finger up there is a tap like any other
const track = $('track'), grab = $('grab'), knob = $('knob');
const clearedOnce = () => { if (Q.has('stages')) return true; try { return localStorage.getItem(CLEAR_KEY) === '1'; } catch { return false; } };
const grabOn = () => document.body.classList.toggle('candrag', AT === null && clearedOnce());
const topBar = b => { $('bar').style.width = atPct(b) + '%'; knob.style.left = atPct(b) + '%'; };
let grabbed = null;                                            // the beat under the pointer while the bar is held
function grabTo(e) {
  const r = track.getBoundingClientRect(); grabbed = clamp((e.clientX - r.left) / r.width * (END + RUN_IN) - RUN_IN, -RUN_IN, END - 6); topBar(grabbed);
  const tip = $('grabTip'), w = (tip.textContent = t('nowAt', { n: stageName(placeAt(grabbed)), p: Math.floor(atPct(grabbed)) }), tip.offsetWidth / 2 + 10);
  tip.style.left = clamp(e.clientX, w, innerWidth - w) + 'px';
}
grab.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (e.button) return;
  if (state === 'play' && !AUTO && e.pointerType !== 'mouse') { onTap(e.timeStamp); return; }
  if (state === 'play') pause(); if (state !== 'pause' || building) return;
  dragging = true; track.classList.add('held'); grab.setPointerCapture(e.pointerId); grabTo(e);
});
grab.addEventListener('pointermove', e => { if (grabbed !== null) grabTo(e); });
for (const ev of ['pointerup', 'pointercancel']) grab.addEventListener(ev, e => { if (grabbed === null) return;
  const b = grabbed; grabbed = null; dragging = false; track.classList.remove('held');
  if (ev === 'pointerup' && state === 'pause') dragTo(b); else topBar(R.lastB); });
function dragTo(b) {
  if (AUTO) { seekTo(b); return; }
  b = Math.round(b); let from = Math.max(-RUN_IN, b - 4); for (const h of HOPS) if (from >= h[0] && from <= h[1]) from = h[0] - 0.5;      // (never in the middle of a jump)
  for (const c of world.crowns) if (c.beat > b) skipped.delete(c.beat); else if (!c.taken) skipped.add(c.beat);
  if (!silent) music.stop(0.15);
  $('pause').classList.add('hidden'); $('pause').style.pointerEvents = 'none'; $('pauseBtn').textContent = t('pause');
  seeking = true; state = 'fail';
  const was = (list, n) => Math.min(n, list.filter(x => x < from).length);       // what this run has really gathered before that point
  build(from <= START + 0.5 && START === -RUN_IN ? null : { beat: b, respawn: from, got: R.got, good: was(taps, R.good), seek: true }, true);
}
function setRate(v) {
  if (!AUTO) v = 1; v = +v;
  if (music.rate !== v) { if (state === 'play') { pause(); music.rate = v; resume(); } else music.rate = v; }
  seg('spdSeg', String(music.rate));
}
for (const b of $('spdSeg').querySelectorAll('button')) b.addEventListener('click', e => { e.stopPropagation(); setRate(b.dataset.v); b.blur(); });
seg('spdSeg', '1');
// the three crowns stand on the line along the top, and light up when they are taken
const crownMarks = CROWNS.map(c => { $('track').insertAdjacentHTML('beforeend', CROWN_SVG); const el = $('track').lastElementChild; el.style.left = atPct(c.beat) + '%'; return { beat: c.beat, el, got: false }; });
function autoBarUpdate(b) {
  const on = AUTO && AT === null && (seeking || state === 'play' || state === 'pause' || state === 'starting');
  if (on !== abShown) { abShown = on; abar.style.display = on ? '' : 'none'; document.body.classList.toggle('auto', on); }
  for (const c of crownMarks) { const got = world.crowns.some(w => w.beat === c.beat && gotCrown(w)); if (got !== c.got) { c.got = got; c.el.classList.toggle('got', got); } }
  if (!on || dragging || seeking) return;
  seek.value = String(Math.round(clamp((b - START) / (END - START), 0, 1) * 1000)); $('autoT').textContent = mmss(b); paint(seek);
}
langSegs(); relang();
// ---------------------------------------------------------------- skins (Jerry 2026-12-21 13:12): the glowing head (as it
// was), a plain one with no effects at all, and a cube wearing headphones (as in the official game: grey headphones on the
// cube, notes of six kinds springing up at every turn and every landing)
const PHONES = makePhones(), PHONES2 = makePhones(), PHONES3 = makePhones(), EARS = [PHONES, PHONES2, PHONES3];     // (Jerry 15:15: the other line wears the same skin; the third pair is for the amber line at rest)
for (const [o, h] of [[PHONES, head], [PHONES2, COMPL.head], [PHONES3, AMBERHEAD]]) { o.visible = false; h.add(o); }
const NOTEG = Array.from({ length: NOTES }, (_, i) => noteGeo(i)), NOTEM = [noteMat(0xff9fc2, 0xff6fa8), noteMat(0xffc26a, 0xff9a2a)]; let noteN = 0;
// In the line drawing the line and its headphones throw no shadow: its edge would be drawn on the paper as one more line
// (Jerry 2026-12-22 15:06)
function lineShade(on) {
  const set = o => { if (o.isMesh && !o.userData.note) o.castShadow = on; };
  live.castShadow = on; head.traverse(set); for (const o of lineGroup.children) set(o); for (const o of COMPL.segs) set(o);
}
const noteQ = new THREE.Quaternion(), noteY = new THREE.Vector3(0, 1, 0);
function noteBurst() {
  if (SET.skin !== 'phones' || !R) return;
  tween(0.28, k => { for (const o of EARS) o.position.y = 0.12 * Math.sin(Math.PI * k) * (1 - k * 0.3); });   // the headphones hop on the head
  notesAt(R.head.x, R.head.y, R.head.z, amberAt(R.lastB) ? 1 : 0, 2);
  if (COMPL.g.visible && R.lastB < PINKSTOP) { const q = COMPL.head.position; notesAt(q.x, q.y - LINE_W / 2, q.z, 0, 1); }
}
// notes spring up out of a head, turn a little as they rise, and shrink away
function notesAt(x, y0, z, col, n) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(NOTEG[noteN = (noteN + 1 + Math.floor(Math.random() * (NOTES - 1))) % NOTES], NOTEM[col]); m.userData.note = true; lineGroup.add(m);
    const y = y0 + LINE_W + 0.1, side = i ? -1 : 1, vx = side * (0.5 + Math.random() * 0.5), vz = -vx + (Math.random() - 0.5) * 0.5, s = 0.72 + Math.random() * 0.2, w = (0.5 + Math.random() * 0.4) * side, lean = (Math.random() - 0.5) * 0.4;
    m.scale.setScalar(0.001); m.position.set(x, y, z);
    tween(1.0 + i * 0.15, k => { const r = Math.min(1, k / 0.22), pop = r * (1 + 0.35 * Math.sin(Math.PI * r)); m.scale.setScalar(Math.max(0.001, s * pop * (1 - ease.inOut(clamp((k - 0.62) / 0.38, 0, 1)))));
      m.position.set(x + vx * k, y + 1.5 * ease.out(k), z + vz * k); m.quaternion.copy(cam.quaternion).multiply(noteQ.setFromAxisAngle(noteY, w * (1.4 - 2.4 * k))); m.rotateZ(lean + Math.sin(k * 6 + i) * 0.12);
      if (k >= 1) lineGroup.remove(m); });
  }
}
function applySkin() {
  const sk = SET.skin, flow = sk === 'flow', glowy = flow || sk === 'glow';       // (flow: the round line with the light running back along it, linelook.js)
  LINEU.uLnG.value = glowy ? 1 : 0; LINEU.uLnS.value = flow ? 1 : 0;
  lineMat.emissiveIntensity = glowy ? 0.45 : 0.14; sideMat.emissiveIntensity = lineMat.emissiveIntensity; LINEU.uLnAE.value.setHex(0xff9a2a).multiplyScalar(glowy ? 0.5 : 0.14);
  headMat.emissiveIntensity = lineMat.emissiveIntensity;   // the head always matches the body
  for (const s of [headGlow, COMPL.glow, AMBERGLOW]) s.material.visible = flow;
  for (const m of lineGroup.children) if (m.userData.lay) placeSeg(m, ...m.userData.lay);             // (the pieces already there, in the new skin's way)
  feel.on = flow; feel.reset(); for (const o of EARS) o.visible = sk === 'phones';
}
applySkin();
if ((Q.has('auto') || AT !== null) && MUTE) compiled.then(startRun);

// ---------------------------------------------------------------- camera: close, mostly top-down, follows the route's middle
const FWD = Math.SQRT1_2;
// where the camera looks: the way round now, averaged with a smooth bell (2026-12-22). It was the mean of seven points,
// then followed by a filter run on the frame times: every uneven frame moved the camera a little against the line, which
// is seen as a tremble. Now it depends on the beat alone, so the line and the camera always move together. (The same
// place and the same softness as before, to within a hand's breadth.)
function bell(b, mid, w, o) {        // (worked out piece by piece along the way, exactly: a sum of samples would step)
  const b0 = b + mid - w, p = posAt(P, b0), G = u => u / 2 - u * u / 4 + Math.cos(Math.PI * u) / (2 * Math.PI * Math.PI);
  o.x = p.x; o.z = p.z;
  for (let i = p.i, u = -1; u < 1 && i < P.length - 1; i++) {
    const v = i === P.length - 2 ? 1 : Math.min(1, (P[i + 1].beat - b - mid) / w), s = MPB * w * (G(v) - G(u)); if (v <= u) continue;
    if (P[i].dir === 'A') o.x += s; else o.z += s; u = v;
  }
  return o;
}
const MID = {}, AHEAD = {}, routeMid = b => bell(b, -0.155, 1.7, MID);
// special shots. Jerry (2026-12-16): the high view is the everyday one, but there can be plenty of unusual moments.
// A shot only takes over in a long rest with no taps, and the high view is back before the next tap comes.
const SHOTS = [
  // (bar 20's low shot among the canyon's rocks was taken out 2026-12-18: Jerry, the camera jumping about in the canyon
  // was the most annoying thing; the official levels keep one view while you play)
  { a: 121.2, ramp: 3.0, pre: [122.6, 0.2], b: 128.5, out: 2.6, pose: skyPose },   // (round 11, Jerry: longer on the aurora; round 13, Jerry 2026-12-20: begin the move earlier: from 121.2 it leans a fifth of the way while the last taps come (123.5), then on up, full by 125.5)
    // bar 32: down on the snow, looking up at the aurora while morning comes; back up for the crown's tap
  // (round 11, Jerry 2026-12-20: the crystals and the ice cliff switched the camera far too often; their shots are gone, the view turns slowly instead: camview.js)
  // (round 11, Jerry 2026-12-20: the crystals and the ice cliff switched the camera far too often; their shots are gone, the view turns slowly instead: camview.js)
  // (round 11: the planet's tip-up shot is gone: it is seen through the bath's window from the everyday view, camview.js)
  // (round 14, Jerry 2026-12-20 11:03: the bear's second appearance came with a hard cut, left over from before: the shot down beside her bed is gone; the everyday view leans slowly toward the bed instead, camview.js)
];
// the planet (the film, bar 58.1: huge, crimson, banded, over dark clouds and black trunks): from just behind the line,
// low, looking on along it and up into the sky
function planetPose(b, o, portrait) {
  // (no cut: Jerry 2026-12-17, the camera only ever moves like a camera on a crane; here it stays where it is, draws
  // back a little and tips up until the planet fills the top of the picture)
  const h = R.head, Pp = world.planetAt || { x: h.x + 400, y: 130, z: h.z }, Y = h.y || 0;
  const dx = Pp.x - h.x, dz = Pp.z - h.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  o.pos.set(camP0.x - ux * 3, camP0.y - 2, camP0.z - uz * 3);
  o.look.set(h.x + ux * 60, Y + 60 * Math.tan(portrait ? 0.32 : 0.3), h.z + uz * 60);
  o.fov = portrait ? 70 : 46;
}
// her room at dusk (the film, bar 63.4: the bed by the tall window, blue light): from the near side of the way, down at
// the height of the bed, the line running across in front of it
function duskPose(b, o, portrait) {
  const h = R.head, B = world.duskBed; if (!B) { o.pos.set(h.x - 10, (h.y || 0) + 9, h.z - 10); o.look.set(h.x, h.y || 0, h.z); o.fov = 50; return; }
  const Y = h.y || 0, back = portrait ? 25 : 19, aim = { x: B.x + B.fx * 1.5 + B.ux * 1.5, z: B.z + B.fz * 1.5 + B.uz * 1.5 };
  const go = ((h.x - aim.x) * B.ux + (h.z - aim.z) * B.uz) * (portrait ? 0.7 : 0.35);      // it turns a little after the line as it goes by (a tall picture: more)
  o.pos.set(aim.x - B.fx * back + B.ux * (go * 0.5 - (portrait ? 3 : 4)), Y + (portrait ? 5.0 : 4.2), aim.z - B.fz * back + B.uz * (go * 0.5 - (portrait ? 3 : 4)));
  o.look.set(aim.x + B.ux * go, Y + 3.4, aim.z + B.uz * go);
  o.fov = portrait ? 66 : 48;
}
// the crystals (the film, bar 49: she stands tiny on the top of a crystal, bamboo all round, light high above): from
// down at the water beside them, the picture tipped up; it pans after the line
function crystalPose(b, o, portrait) {
  const h = R.head, c = posAt(P, 206.4);
  o.pos.set(c.x - (portrait ? 8.5 : 9.5), portrait ? 0.55 : 0.5, c.z - (portrait ? 9 : 7.5));
  const f = portrait ? 0.9 : 0.5;                    // a tall picture is narrow: follow the line more
  o.look.set(lerp(c.x, h.x, f), (h.y || 0) + (portrait ? 3.6 : 2.6), lerp(c.z, h.z, portrait ? 0.9 : 0.6) + 1);
  o.fov = portrait ? 74 : 62;
}
// the ice cliff (the film, bar 55: a great face of ice under a magenta sky, her tiny on its top): from out in the air
// beside the cliff, a little above its edge, the camera going along with the line and slowly drawing back
function cliffPose(b, o, portrait) {
  const h = R.head, F = world.icefall ? world.icefall.position : { x: h.x - 1.5, z: h.z + 10 }, k = clamp((b - 219.8) / 4, 0, 1);
  const back = (portrait ? 44 : 40) + 8 * k, Y = F.y || 0;                    // (Y: the cliff's top, as high as the crystals left the line)
  o.pos.set(F.x - back * 0.8, Y + 1.6 - 1.2 * k, F.z + (portrait ? 16 : 24) + 4 * k);     // out over the valley, a little ahead: the cliff top runs away from it, the falls in front
  o.look.set(F.x, Y + (portrait ? -4 : -6), F.z - (portrait ? 2 : 5));
  o.fov = portrait ? 70 : 52;
}
const shot = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 };
function skyPose(b, o, portrait) {
  // (2026-12-21, Jerry: the camera jerked twice here. The pose took its heading from the stretch the line was on, so
  // it swung 90 degrees at each of the taps at 123 and 123.5, and again at 128, while the view was leaning into the
  // shot. Its heading is now one: that of the long stretch under the aurora, 123.5 to 128.)
  const h = R.head, p = posAt(P, 125), d = p.dir === 'A' ? [1, 0] : [0, 1], s = [-d[1], d[0]];
  const back = portrait ? 9 : 7.5, off = portrait ? 0.3 : 1.3;        // a tall picture is narrow: keep the line near the middle
  // (as the dawn comes, 126.2 on, the view itself rises and looks down toward the line again, so the way back to the
  // everyday camera never loses the line or looks at empty sky)
  const dn = state === 'end' ? 0 : smoother(clamp((b - 125.9) / 2.0, 0, 1)), bk = back + 5 * dn, ld = 40 - 33 * dn;
  o.pos.set(h.x - d[0] * bk + s[0] * off, (portrait ? 2.2 : 1.8) + 8.5 * dn, h.z - d[1] * bk + s[1] * off);
  const up = state === 'end' ? 20 * ease.inOut(clamp((performance.now() - since) / 4500, 0, 1)) : 0;   // after the crown: tip up into the sky
  o.look.set(h.x + d[0] * ld, 9.2 * (1 - dn) + 0.6 * dn + up, h.z + d[1] * ld);
  o.fov = portrait ? 64 : 52;
}

function shotWeight(b) {
  for (const S of SHOTS) if (b > S.a && b < S.b) {
    const win = S.pre ? (b < S.pre[0] ? S.pre[1] * smoother(clamp((b - S.a) / (S.pre[0] - S.a), 0, 1)) : S.pre[1] + (1 - S.pre[1]) * smoother(smoothIn(b - S.pre[0], S.ramp))) : smoothIn(b - S.a, S.ramp);
    return { S, w: Math.min(win, 1 - smoothIn(b - (S.b - (S.out || S.ramp)), S.out || S.ramp)) };
  }
  return null;
}
const smoother = k => k * k * k * (k * (k * 6 - 15) + 10);
const camP = new THREE.Vector3(), camT = new THREE.Vector3(), camP0 = new THREE.Vector3();
const routeAhead = b => bell(b, 1.345, 2.6, AHEAD);   // the next three beats of the route
function updateCam(b, dt) {
  const portrait = innerHeight > innerWidth;
  const m = R.alive ? routeMid(b) : { x: R.head.x, z: R.head.z };
  if (portrait && R.alive) {        // a tall picture is narrow: lean the view toward where the way is going, so a long run doesn't leave the screen
    const f = routeAhead(b); m.x = lerp(m.x, f.x, 0.45); m.z = lerp(m.z, f.z, 0.45);
  }
  const F = R.alive && world.camFocus ? world.camFocus(b) : null;   // the big tree's move (bar 23.4): the aim leans toward it (world.js camGuess does the same)
  if (F) { m.x = lerp(m.x, F.x, F.w); m.z = lerp(m.z, F.z, F.w); }                                 // (round 8 check: was 0.35 over two beats with a field of view of 64; in a tall picture fewer
                                    // than 3 beats of the way were in sight 9 % of the time, now 1.4 %, as in a wide one)
  const lead = portrait ? 3 : 3.5;              // the line sits a little below the middle; most of the picture is the way ahead
                                                // (self-check 2026-12-16: was 8.5/5.5, the head sat at ~73 % of the height; R2 wants 55-65 %)
  const tx = m.x + FWD * lead, tz = m.z + FWD * lead;
  const k = R.alive ? 1 : 1 - Math.exp(-dt * 2); cs.x += (tx - cs.x) * k; cs.z += (tz - cs.z) * k;      // (after a fall it drifts over to where the line went down)
  const V = viewAt(b, portrait);               // this section's view (camview.js: round 10, after the official 情人节)
  const D = (portrait ? 26 : 19.5) * V.far, pitch = THREE.MathUtils.degToRad((portrait ? 46 : 40) + V.tilt);   // self-check 2026-12-16: was 29/24; a little closer so the line is ~5 % of the short side (R1)
  cs.shake *= Math.exp(-dt * 6);
  const sx = (Math.random() - 0.5) * cs.shake, sz = (Math.random() - 0.5) * cs.shake;
  const yaw = Math.PI / 4 + 0.1 + Math.sin(b * 0.06) * 0.05 + V.turn;     // a little off the diagonal, drifting slowly: never a flat plan view
  const ly = (R.alive ? R.head.y : cs.y) || 0; if (cs.y === null) { cs.y = R.head.y || 0; cs.ly = ly; }               // (a new run starts at its own height, not sinking down from where the last one ended)
  // (worked out as if the line had risen evenly since the last picture: the same height whether the pictures come evenly or not)
  const up = dt > 1e-4 ? (ly - cs.ly) / dt / 6 : 0, hy = cs.y = ly - up + (cs.y - cs.ly + up) * Math.exp(-dt * 6); cs.ly = ly;   // up with the line on the stones (bars 37-40)
  camP.set(cs.x - Math.cos(pitch) * D * Math.cos(yaw) + sx, Math.sin(pitch) * D + hy, cs.z - Math.cos(pitch) * D * Math.sin(yaw) + sz);
  camT.set(cs.x + sx, hy, cs.z + sz);
  let fov = (portrait ? 70 : 44) + (V.fov || 0);          // portrait: wider (was 58, then 64), the picture is narrow
  camP0.copy(camP);
  const sw = shotWeight(b);
  if (sw && sw.w > 0) {
    sw.S.pose(b, shot, portrait);
    // into and out of a shot the camera swings round like a camera on a crane (Jerry 2026-12-17: no jumps): the point
    // it looks at slides over, and round it the direction, the tilt and the distance turn smoothly, never a straight
    // line through the scene
    const e = smoother(clamp(sw.w, 0, 1));
    const sph = (P0, T0) => { const x = P0.x - T0.x, y = P0.y - T0.y, z = P0.z - T0.z, r = Math.hypot(x, y, z) || 1e-3; return { yaw: Math.atan2(z, x), pit: Math.asin(clamp(y / r, -1, 1)), r }; };
    const A = sph(camP, camT), B2 = sph(shot.pos, shot.look);
    let dy = B2.yaw - A.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    const yaw = A.yaw + dy * e, pit = lerp(A.pit, B2.pit, e), r = Math.exp(lerp(Math.log(A.r), Math.log(B2.r), e));
    camT.lerp(shot.look, e);
    camP.set(camT.x + Math.cos(pit) * Math.cos(yaw) * r, camT.y + Math.sin(pit) * r, camT.z + Math.cos(pit) * Math.sin(yaw) * r);
    fov = lerp(fov, shot.fov, e);
  }
  if (hero > 0) {
    if (state !== 'title') hero = clamp(1 - (b + RUN_IN) / 1.7, 0, hero);   // done before the first corner
    const H = portrait ? HERO.tall : HERO.wide, e = smoother(hero), q = performance.now() / 1000, sw = SET.calm ? 0 : 1, h0 = posAt(P, -RUN_IN);
    heroP.set(h0.x + H.p[0] + Math.sin(q * 0.23) * 0.22 * sw, H.p[1] + Math.sin(q * 0.17) * 0.12 * sw, h0.z + H.p[2] + Math.cos(q * 0.2) * 0.3 * sw); heroT.set(h0.x + H.l[0], H.l[1], h0.z + H.l[2]);
    camP.lerp(heroP, e); camT.lerp(heroT, e); fov = lerp(fov, H.fov, e); camP.y += 5 * Math.sin(Math.PI * e);   // (over the bed, not through it)
  }
  if (state === 'play' || state === 'end') fov += breath(b) * (1 - (sw ? clamp(sw.w, 0, 1) : 0));   // (a special shot has its own motion)
  const o = window.__camOverride;                         // self-check: look at one thing up close ({ pos, look, fov } arrays)
  if (o) { camP.fromArray(o.pos); camT.fromArray(o.look); fov = o.fov || fov; }
  cam.position.copy(camP); cam.lookAt(camT);
  if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
const smoothIn = (v, w) => clamp(v / w, 0, 1);
// the camera breathes with the music (round 8, after The Starry Flight, where the view pulls with each wing beat): on
// every beat it leans in a hair, a little more on the first of the bar, softly, and drifts in and out over four bars;
// more where the chart is busy (the taps around now stand in for how loud the music is). Felt more than seen.
const DENS = (() => {
  const n = END + 12, d = new Float32Array(n);
  for (const t of taps) for (let i = Math.max(0, Math.floor(t) - 4); i < Math.min(n, Math.floor(t) + 4); i++) d[i]++;
  let mx = 0; for (const v of d) mx = Math.max(mx, v); for (let i = 0; i < n; i++) d[i] /= mx || 1; return d;
})();
function breath(b) {
  if (b < 0) return 0;
  const x = b - Math.floor(b), down = Math.floor(b) % 4 === 0;
  const c = clamp(x / 0.18, 0, 1), push = c * c * (3 - 2 * c) * Math.exp(-x * 4);   // (a soft push: 0.1 s in, half a beat out)
  const e = 0.35 + 0.65 * DENS[clamp(Math.floor(b), 0, DENS.length - 1)];
  return -(down ? 0.7 : 0.4) * push * e + Math.sin(b * Math.PI / 8) * 0.25;     // degrees of the field of view (within 1 in all)
}

// ---------------------------------------------------------------- the frame rate
// (2026-12-22, Jerry on a 120 Hz phone: "not silky".) An even step looks smoother than a high average: a picture that is
// shown for one turn of the screen, then two, then one again is felt as a stutter, at 90 a second as much as at 45. So:
//  - turn(): pictures are drawn at every turn of the screen, or at every second, third ... one, and at no mixture. `cap` is
//    the longest step wanted, in ms: 0 (every turn), 1000/60, 1000/30.
//  - govern(): over a second or so it counts the pictures that came late. Too many on a fast screen: down to an even 60,
//    which costs no sharpness. Too many still: fewer dots (STEPS; the screen itself stays as fine as it is, post.js). If
//    that did not help it was not the dots: they come back. If more than half are late even so: an even 30.
//  - it never steps back up while the line runs (making the picture's memory anew is a hitch, and it would go up and down);
//    it tries one step up at the start of a run, if the last one had time to spare, and once only if that was too much.
const GOV_KEY = 'shelter.gov2', E60 = 1000 / 60, E30 = 1000 / 30;
const beatOf = { gaps: [], T: E60, last: 0 };                 // the screen's own turn, from how often the page is called
GOV = { on: AT === null && !Q.has('fixed') && SET.q === 'auto', i: 0, cap: 0, ts: [], good: 0, skip: 40, trial: null, shut: false, top: 0,
  fresh() { GOV.shut = false; if (GOV.on && GOV.good >= 5 && GOV.i > GOV.top) { govStep(GOV.i - 1); GOV.trial = { up: true }; } GOV.good = 0; GOV.ts.length = 0; GOV.skip = 40; } };
if (GOV.on) { try { GOV.i = clamp((parseInt(localStorage.getItem(GOV_KEY)) || 0) - 1, 0, STEPS.length - 1); } catch {} if (GOV.i) resize(); }        // (each visit starts one step better than the last one ended)
const turns = () => Math.max(1, Math.round(GOV.cap / beatOf.T - 0.2));             // (144 Hz: every second one, 72; 90 Hz: every one)
function turn(now) {
  const g = now - beatOf.last; beatOf.last = now;
  if (g > 3 && g < 60) { beatOf.gaps.push(g); if (beatOf.gaps.length >= 48) { const q = beatOf.gaps.sort((a, b) => a - b); beatOf.T = clamp(q[10], 4, 34); beatOf.gaps = []; } }
  return GOV.cap === 0 || now - last >= beatOf.T * (turns() - 0.5);
}
function govStep(to) { GOV.i = to; GOV.skip = 24; GOV.ts.length = 0; resize(); try { localStorage.setItem(GOV_KEY, String(to)); } catch {} }
function govern(ms) {
  if (!GOV.on || !(state === 'play' || (state === 'title' && !building && loaded))) { GOV.ts.length = 0; GOV.skip = 40; return; }
  if (GOV.skip > 0) { GOV.skip--; return; }                   // (not just after a start or a change)
  if (ms < 250) GOV.ts.push(ms); if (GOV.ts.length < (ms > 24 ? 45 : 80)) return;
  const n = GOV.ts.length, want = clamp(beatOf.T * turns(), 8, GOV.cap === E30 ? 36 : 18), late = GOV.ts.filter(x => x > want * 1.3).length / n, T = GOV.trial;
  GOV.ts.length = 0; GOV.trial = null; GOV.late = late;
  if (late < 0.04) GOV.good++; else if (late > 0.12) GOV.good = 0;
  if (late <= 0.12) return;
  if (want < 13) { GOV.cap = E60; GOV.skip = 12; return; }                    // a fast screen: an even 60
  if (T && T.up) GOV.top = GOV.i + 1;                                         // (the step up was too much: not again in this visit)
  if (T && T.down && late > T.late * 0.7) {                                   // fewer dots, no better: once more with the fewest, then it was not the dots
    if (GOV.i < STEPS.length - 1) { govStep(STEPS.length - 1); GOV.trial = T; } else { GOV.shut = true; govStep(T.from); }
    return;
  }
  if (GOV.i < STEPS.length - 1 && !GOV.shut) { const from = GOV.i; govStep(Math.min(STEPS.length - 1, from + (late > 0.6 ? 2 : 1))); GOV.trial = { down: true, late, from }; }
  else if (late > 0.5 && GOV.cap < E30) { GOV.cap = E30; GOV.skip = 12; }
}

// ---------------------------------------------------------------- loop
// the kept picture of the fall gives way to the new place
function lift(dt) { if (veil <= 0) return; veil = Math.max(0, veil - dt / 0.35); if (veil > 0) post.show(post.kept, ease.inOut(veil)); else post.drop(); }
let last = performance.now(), fpsT = 0, fpsN = 0;
const stats = { frames: 0, fails: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  if (!turn(now)) return;
  const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now;
  if (held) { if (still < 4 || still % 30 === 0) { post.show(post.kept); } still++; if (window.__g) window.__g.state = state; return; }   // (fallen: the picture stays where it was)
  if (making) return;                                                               // (the world is being put together: the last picture stays)
  govern(ms);
  let b = R.lastB; if (state !== 'pause' && state !== 'starting') still = 0;
  if (state === 'pause' || (state === 'starting' && R.alive && R.lastB > origin && !fresh)) {   // paused (or about to go on): the picture holds
    if (still < 4 || still % 30 === 0 || veil > 0) { draw(); lift(dt); } still++;         // (nothing moves: the picture stays on the screen by itself, and the device rests)
    if (window.__g) window.__g.state = state; return;
  }
  if (state === 'play' && !MUTE && ms > 700 && now - since > 1500) {   // not drawn for most of a second: nobody was watching; hold where the picture stopped
    pause(); draw(); return;
  }
  music.sync(now); let clock = b;
  if (state === 'play') {
    b = clock = music.beatAt(now) - music.latency / SPB;
    if (b < holdB) b = holdB; else holdB = -Infinity;  // just after a pause: wait for the music to come back to where we were
    if (b < R.lastB) b = R.lastB;                      // it never runs back (the first frame after building a run can carry an older time stamp)
    if (AT !== null && b > AT) b = AT;                 // ?at: hold the picture on that beat
    while (R.autoK <= LASTC && P[R.autoK].beat <= b && (AUTO || P[R.autoK].beat < R.assist)) { tapAt(P[R.autoK].beat); R.autoK = Math.max(R.autoK + 1, R.st.next); }
    const hx = R.head.x, hz = R.head.z; stepLine(b);
    if (!AUTO && (touchesPink(b) || strikes(hx, hz, b))) { stats.fails++; fail(b); }
    for (const gm of world.gems) if (!gm.taken && R.alive && b >= gm.beat) { world.takeGem(gm); R.got.push(gm.beat); R.gems = R.got.length; }   // no words on screen (Jerry, 2026-12-16)
    // passing the point is enough for all three, wherever the line is beside the way (Jerry 2026-12-22: a crown need not be touched)
    // a crown or a save point is a place to come back to only when it was played by hand (Jerry 2026-12-20: the auto line,
    // left running, must not give revive points further on than he has played)
    for (const cr of world.crowns) if (!cr.taken && R.alive && b >= cr.beat) {      // a crown: a fall after this goes back to it
      world.takeCrown(cr); R.crownTaken = true;
      if (!AUTO || MUTE) R.crown = { beat: cr.beat, respawn: cr.respawn, got: [...R.got], good: R.good };
    }
    if (!AUTO || MUTE) for (const sv of SAVES) if (R.alive && b >= sv.beat && sv.beat > R.start + 4 && (!R.crown || R.crown.beat < sv.beat))
      R.crown = { beat: sv.beat, respawn: sv.respawn, got: [...R.got], good: R.good, save: true };
    if (AUTO) R.usedAuto = true;                                // (a run the auto line helped never counts for a record)
    if (R.alive && b >= END) finish();
    R.lastB = b;
  }
  if (state === 'end') b = R.lastB = Math.min(END + 1.5, music.beatAt(now) - music.latency / SPB);   // the line comes to rest beside her bed
  // line meshes
  if (R.alive) {
    const c = R.st.pts[R.st.pts.length - 1]; placeSeg(live, c.x, c.z, R.head.x, R.head.z, c.y, R.head.y, goesOn(R.st.pts.length - 1)); live.visible = !(R.mode === 'path' && hopAt(b));   // in a hop the head flies alone
    headGlow.position.set(R.head.x, R.head.y + LINE_W + 0.3, R.head.z); head.position.set(R.head.x, R.head.y + LINE_W / 2, R.head.z);
    PHONES.rotation.y = R.dir === 'A' ? Math.PI / 2 : 0;
    head.material = live.visible ? UNSEEN : headMat; headGlow.material.color.lerpColors(HALOC[0], HALOC[1], amberK(b));
  }
  feel.update(dt);
  compUpdate(b);
  { const on = b >= AMBEREND && R.start < AMBEREND; AMBERHEAD.visible = AMBERGLOW.visible = on;          // the amber line has stopped, under the pillar
    if (on) { const q = posAt(P, AMBEREND), y = yAt(P, AMBEREND); AMBERHEAD.position.set(q.x, y + LINE_W / 2, q.z); PHONES3.rotation.y = q.dir === 'A' ? Math.PI / 2 : 0; AMBERGLOW.position.set(q.x, y + LINE_W + 0.3, q.z); } }
  guide.o.visible = guide.on && R.alive && state !== 'title'; guide.m.uniforms.uB.value = b;
  const L = world.update(b, dt, R.head, cam.position);
  scene.fog.color.copy(L.bg); scene.background = scene.fog.color; scene.fog.near = L.fogN; scene.fog.far = L.fogF;
  look.exposure = L.ex; look.bloom = L.bloom; look.aces = L.aces; look.sat = L.sat;     // these blend from scene to scene too
  lineLight(b, L);
  look.grade = GRADE.k; look.gradeS = GRADE.shade; look.gradeL = GRADE.light;          // one light over the whole picture (look.js)
  const fl = world.flicker(b);
  if (SET.calm) { fl.ex = 1 + (fl.ex - 1) * 0.25; fl.sat = 1 + (fl.sat - 1) * 0.3; fl.tear *= 0.2; fl.split *= 0.2; fl.desat *= 0.3; }   // (settings: fewer flashes)                                                         // the swing tree (bar 45): the picture flickers
  look.exposure *= fl.ex; look.sat *= fl.sat; look.tear = fl.tear; look.split = fl.split; look.desat = fl.desat; look.seed = fl.seed;
  const fx = world.fx(b); look.sketch = fx.sketch; look.wipe = fx.wipe; look.wipeA = fx.wipeA; look.pix = fx.pix; look.black = fx.black; look.gray = fx.gray; lineShade(fx.sketch < 0.35);   // the film's line drawing, white sweep, white squares, black, black and white
  look.flash *= Math.exp(-dt * 6);
  updateTweens(dt);
  updateCam(b, dt);
  stream.floor = AUTO && !MUTE ? Infinity : R.crown ? R.crown.respawn : R.start;          // (what a fall would bring back stays on the card)
  draw(); lift(dt); fresh = false; if (!building) stream.tick(b);
  if (state === 'play' && R.alive) topBar(b);   // (round 19 pass 3: only while the line runs; it jumped back to the revive point behind the result card)
  autoBarUpdate(b);
  stats.frames++;
  fpsN++; fpsT += dt; if (fpsT > 1) { window.__fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; if (SET.fps) $('fpsTag').textContent = `${window.__fps} ${t('fpsUnit')} · ${post.W}×${post.H}`; }
  window.__g = { state, beat: +b.toFixed(2), head: [+R.head.x.toFixed(1), +R.head.z.toFixed(1)], cam: [+cam.position.x.toFixed(1), +cam.position.y.toFixed(1), +cam.position.z.toFixed(1)], mode: R.mode, alive: R.alive, good: R.good, gems: R.gems, fails: stats.fails, struck: stats.struck, props: world.props.length, fps: window.__fps, res: STEPS[GOV.i] };
}
window.__holdAt = (v) => { AT = v; };   // (self-check: move the ?at hold on, for a run of stills in one page)
window.__dbg = { GOV, beatOf, THREE, P, scene, cam, renderer, look, post, draw, get culler() { return culler; }, get stream() { return stream; }, yAt: (b) => yAt(P, b), get world() { return world; }, get R() { return R; }, judge, feel, music, seekTo };
requestAnimationFrame(frame);
