// The crystal ridge at night (beats 208 to 223.45): the look of the zone, kept apart from world.js so two threads
// can work without treading on each other. An original night landscape, designed for this level:
//   - the picture's light comes from inside the crystals (dark roots, a lit heart, pale points, a rim against the dark),
//     not from a lamp in the sky; each druse has one hue, most violet-blue, some magenta, a few cyan;
//   - the ice the line runs on is dark and glassy with veins of light in it, so the line and the crystals stand out;
//   - every druse throws a pool of its own colour on the ice;
//   - far below, a slow sea of cloud with light in its crests, so the drop has depth and moves.
// world.js calls: crystalNight(mat), CRYC, cliffTopTex(canvasTex, rng), cloudSeaMat(), poolMat(), CLIFF_PAL, cliffPulse().
import * as THREE from 'three';
import { rockFinish } from './zone_canyon.js';
import { held, known } from './rewind.js';

const PULSE = held({ value: 0 }), TIME = held({ value: 0 }), WARM = held({ value: 0 });
// the ridge has two moods (Jerry 2026-12-21: the colour and feel change on purpose in its second half, and the change
// should show): a cool blue-violet night first, then from beat 214 to 217.5 an afterglow comes up, rose and magenta,
// and the crystals' own light warms with it. cliffWarm(beat): 0 cool .. 1 warm
export function cliffWarm(beat) { const k = Math.min(1, Math.max(0, (beat - 214) / 3.5)); return k * k * (3 - 2 * k); }
export function cliffPulse(beat, t) { PULSE.value = Math.exp(-(beat - Math.floor(beat)) * 3.2); TIME.value = t; WARM.value = cliffWarm(beat); }

// m: a MeshStandardMaterial with vertexColors (druseGeo's colour runs ~0.5 at the root to ~1 at the points), maybe
// already through growMat. Returns it with the crystal's own light added. hue: used when the mesh is not instanced.
export function crystalNight(m, hue = 0x8b7bff, gain = 1) {
  const prev = m.onBeforeCompile, own = prev !== THREE.Material.prototype.onBeforeCompile, pk = m.customProgramCacheKey;
  const key = (pk === THREE.Material.prototype.customProgramCacheKey ? '' : pk.call(m)) + '|cryN' + hue + '|' + gain;
  m.color.set(0xffffff); m.emissive.set(0x000000); m.roughness = 0.16; m.metalness = 0.0; m.flatShading = true;
  m.onBeforeCompile = function (sh, r) {
    if (own) prev.call(this, sh, r);
    sh.uniforms.uCnP = PULSE; sh.uniforms.uCnT = TIME; sh.uniforms.uCnW = WARM; sh.uniforms.uCnHue = { value: new THREE.Color(hue) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying float vCnT; varying vec3 vCnHue; varying float vCnSeed; uniform vec3 uCnHue;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vCnT = clamp((color.g - 0.5) / 0.5, 0.0, 1.0);
      #ifdef USE_INSTANCING_COLOR
        vCnHue = instanceColor; vCnSeed = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.291);
      #else
        vCnHue = uCnHue; vCnSeed = 0.3;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vCnT; varying vec3 vCnHue; varying float vCnSeed; uniform float uCnP, uCnT, uCnW;
      vec3 cnHue() { return mix(vCnHue, vCnHue * vec3(1.32, 0.66, 0.9) + vec3(0.14, 0.0, 0.03), uCnW); }`)
      .replace('#include <color_fragment>', `
      { float t = vCnT; vec3 hue = cnHue(), deep = hue * mix(vec3(0.16, 0.13, 0.34), vec3(0.3, 0.1, 0.24), uCnW), body = hue * 0.5, pale = mix(hue, vec3(1.0), 0.32) * 0.9;
        diffuseColor.rgb = mix(mix(deep, body, smoothstep(0.0, 0.55, t)), pale, smoothstep(0.5, 1.0, t)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float t = vCnT; vec3 nn = normalize(normal), vv = normalize(vViewPosition);
        float fr = pow(clamp(1.0 - abs(dot(nn, vv)), 0.0, 1.0), 2.6);
        float heart = smoothstep(0.05, 0.42, t) * (1.0 - smoothstep(0.5, 0.95, t));              // the light sits low in the crystal
        float breathe = 0.86 + 0.14 * sin(uCnT * 0.9 + vCnSeed * 6.28);
        float tip = smoothstep(0.86, 1.0, t);
        vec3 hue = cnHue(); vec3 glow = hue * heart * 0.55 + mix(hue, vec3(1.0), 0.35) * (fr * 0.42 + tip * 0.3);
        totalEmissiveRadiance += glow * breathe * (1.0 + 0.3 * uCnP) * ${gain.toFixed(2)}; }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

// the pool of light a druse throws on the ice: a soft disc lying on the ground (instanced, coloured per instance)
export function poolGeo() { return new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); }
export function poolMat() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.22, 'rgba(255,255,255,.5)'); gr.addColorStop(0.55, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

// the zone's light: dim and blue from above, so what shines is the crystals. Keys the palette entries at 208..219.5 take.
export const CLIFF_PAL = {
  a: { sun: [0xc4ccff, 1.25, 30, -12], hs: 0x6a5ee0, hg: 0x140a34, hi: 0.52, bg: 0x1c0d48, bloom: 1.0, aces: 0.3, sat: 1.12, fog: [60, 260] },
  b: { sun: [0xd2c8ff, 1.2, 30, -12], hs: 0x7458d8, hg: 0x180a34, hi: 0.5, bg: 0x241046, bloom: 1.02, aces: 0.3, sat: 1.14, fog: [60, 260] },
  c: { sun: [0xffc4dc, 1.35, 30, -12], hs: 0x9a5cc4, hg: 0x220a34, hi: 0.54, bg: 0x4c0f40, bloom: 1.05, aces: 0.3, sat: 1.16, fog: [60, 260] },   // the afterglow: rose light, a wine-dark sky
};

// Motes of crystal light: they rise slowly out of the valley on either side, past the ridge and on up into the night,
// in the crystals' own colours (rose in the afterglow). A tap makes those near it flare and leap.
let MOTE = null; known(() => MOTE);
// ctx: { root, mids, y, PX, PZ, r, low, b0, b1 }
export function ridgeMotesBuild(ctx) {
  const { root, mids, y, PX, PZ, r, low } = ctx; if (!mids.length) return null;
  const N = low ? 200 : 460, pos = new Float32Array(N * 3), sd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const m = mids[Math.floor(r() * mids.length)], s = r() < 0.5 ? 1 : -1, lat = 1.5 + r() * 15;
    pos[i * 3] = m.x + PX * s * lat + (r() - 0.5) * 5; pos[i * 3 + 1] = y; pos[i * 3 + 2] = m.z + PZ * s * lat + (r() - 0.5) * 5;
    sd[i * 4] = r() * 6.28; sd[i * 4 + 1] = 0.5 + r(); sd[i * 4 + 2] = r(); sd[i * 4 + 3] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sd, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: TIME, uW: WARM, uK: { value: 0 }, uPx: { value: 1 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) } },
    vertexShader: `attribute vec4 aS; uniform float uT, uK, uPx, uW; uniform vec4 uTap; varying float vA; varying vec3 vC;
      void main() { vec3 p = position; float ph = aS.x, sp = aS.y, cyc = fract(uT * 0.035 * sp + aS.w);
        p.y += -7.0 + cyc * 12.5; p.x += sin(uT * 0.4 * sp + ph) * 0.5 + sin(cyc * 9.0 + ph) * 0.4; p.z += cos(uT * 0.33 * sp + ph * 1.7) * 0.5;
        float ta = uT - uTap.z, d = length(p.xz - uTap.xy), near = exp(-d * d / 50.0) * exp(-ta * 1.1) * step(0.0, ta);
        p.y += near * (0.8 + aS.z) * (1.0 - exp(-ta * 4.0));
        float tw = 0.55 + 0.45 * sin(uT * (1.3 + sp) + ph * 5.0);
        vA = uK * sin(cyc * 3.1416) * (0.8 * tw + 1.4 * near);
        vec3 c = aS.z < 0.5 ? vec3(0.6, 0.55, 1.0) : aS.z < 0.8 ? vec3(0.5, 0.8, 1.0) : vec3(1.0, 0.55, 0.85);
        vC = mix(c, vec3(1.0, 0.6, 0.72), uW * 0.6);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * (0.16 + 0.14 * aS.z + 0.16 * near) / -mv.z, uPx * 0.016); }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = (exp(-d * d * 7.0) + 0.3 * exp(-d * 2.6)) * vA; if (a < 0.015) discard;
        gl_FragColor = vec4(mix(vC, vec3(1.0), exp(-d * d * 20.0) * 0.7) * a, 1.0); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 4; root.add(pts);
  return MOTE = { pts, m, b0: ctx.b0, b1: ctx.b1 };
}
export function ridgeTap(x, z) { if (MOTE && MOTE.pts.visible) MOTE.m.uniforms.uTap.value.set(x, z, TIME.value, 0); }
export function ridgeMotes(beat, pxH) {
  if (!MOTE) return; const on = beat > MOTE.b0 + 0.2 && beat < MOTE.b1 - 0.1; MOTE.pts.visible = on; if (!on) return;
  MOTE.m.uniforms.uK.value = Math.min(1, (beat - MOTE.b0 - 0.2) / 1.2) * Math.min(1, (MOTE.b1 - 0.1 - beat) / 0.9); MOTE.m.uniforms.uPx.value = pxH;
}

// ===============================================================================================================
// 2026-12-22 (Jerry: the purple crystal part is a clutter). Three clear layers, after the film's own night:
//   1. the ridge the line runs on is ONE shining thing: broken blue-white ice, its walls run down in frozen flutes into
//      the dark (iceSkin, on the ground, the walls, the blocks and the falls alike);
//   2. round it, dark: a valley of indigo crags over a still lake that holds the magenta of the sky, and one great
//      frozen fall across it at a time, shining like the ridge;
//   3. amethyst, one colour, in a few big clusters at the rim, and at each turn, where the tap lights it.
const DRAIN = held({ value: 0 }), ITAP = held({ value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -99)), n: 0 });
export const AMETHYST = [0x9a5cf0, 0x8a4ee6, 0xb070ff, 0x7c4be0];
const rnd = (seed) => { let s = (seed * 7919 + 17) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// the broken ice, 20 m across, repeating. RG: how each block leans; B: its own tone; A: distance to the crack round it
let ICET = null;
function iceTex() {
  if (ICET) return ICET; const W = 512, d = new Uint8Array(W * W * 4), N = 13, r = rnd(61), T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = r();
  const w = (x, y, k) => Math.sin(x / W * 6.2832 * k + 1.3 * k) * Math.cos(y / W * 6.2832 * (k + 1) + k);
  for (let y = 0, o = 0; y < W; y++) for (let x = 0; x < W; x++, o += 4) {
    const px = (x + 7 * w(y, x, 3) + 3 * w(x, y, 9)) * N / W, py = (y + 7 * w(x, y, 4) + 3 * w(y, x, 11)) * N / W, i = Math.floor(px), j = Math.floor(py); let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const h = ((i + a + N * 2) % N) * 31 + ((j + b + N * 2) % N) * 577 & 4095, dx = i + a + 0.5 + (T[h] - 0.5) * 0.95 - px, dy = j + b + 0.5 + (T[h + 1 & 4095] - 0.5) * 0.95 - py, D = Math.hypot(dx, dy) * (0.8 + 0.5 * T[h + 2 & 4095]);
      if (D < d1) { d2 = d1; d1 = D; id = h; cx = dx; cy = dy; } else if (D < d2) d2 = D; }
    d[o] = 255 * Math.max(0, Math.min(1, 0.5 + 0.55 * (T[id + 5 & 4095] - 0.5) - 0.22 * cx)); d[o + 1] = 255 * Math.max(0, Math.min(1, 0.5 + 0.55 * (T[id + 6 & 4095] - 0.5) - 0.22 * cy));
    d[o + 2] = 255 * T[id + 7 & 4095]; d[o + 3] = 255 * Math.min(1, (d2 - d1) / 0.42); }
  const t = new THREE.DataTexture(d, W, W, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return ICET = t;
}
// m: any standard material (already through waveMat or growMat if it needs to be); top: the height of the ridge's top
export function iceSkin(m, { top = 3.4, depth = 34, glow = 1, block = 1, lump = 0, tall = 1 } = {}) {
  const prev = m.onBeforeCompile, own = prev !== THREE.Material.prototype.onBeforeCompile, pk = m.customProgramCacheKey, base = own ? pk.call(m) : '';
  m.color.set(0xffffff); m.roughness = 0.34; m.metalness = 0; m.defines = { ...m.defines, LOOK_GROUND: 1 };
  m.onBeforeCompile = function (sh, rr) {
    if (own) prev.call(this, sh, rr);
    sh.uniforms.uIcT = { value: iceTex() }; sh.uniforms.uIcW = WARM; sh.uniforms.uIcD = DRAIN; sh.uniforms.uIcTap = ITAP; sh.uniforms.uIcTm = TIME;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIp, vIn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat4 iM = modelMatrix;
          #ifdef USE_INSTANCING
            iM = modelMatrix * instanceMatrix;
          #endif
          vIp = (iM * vec4(transformed, 1.0)).xyz; vIn = normalize(mat3(iM) * objectNormal); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vIp, vIn; uniform sampler2D uIcT; uniform float uIcW, uIcD, uIcTm; uniform vec3 uIcTap[3];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 icD = vec3(0.0), icE = vec3(0.0);
        { vec3 n = normalize(vIn), w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; vec3 p = vIp;
          vec2 wp = p.xz + 1.1 * vec2(sin(p.z * 0.31) + 0.5 * sin(p.x * 0.83), sin(p.x * 0.27 + 2.0) + 0.5 * sin(p.z * 0.71));
          vec4 big = texture2D(uIcT, p.zx / 118.0 + 0.13), a = texture2D(uIcT, wp / 47.0), b = texture2D(uIcT, vec2(wp.y, -wp.x) / 13.0 + 0.31), e = texture2D(uIcT, vec2(p.x + p.z, p.z - p.x) / 31.0 + 0.6);
          // (Jerry 2026-12-22 15:18: the pattern was drawn out too long down the walls. Blocks there are now about one and a
          // half times as high as wide, broken small like the top's; which way a wall faces picks its picture, never a mix of two)
          float sd = step(w.x, w.z), wy = p.y + 0.9 * sin((p.x + p.z) * 0.37) + 0.5 * sin((p.x - p.z) * 0.9); vec2 wq = vec2(mix(p.z, p.x + 17.0, sd) + 0.8 * sin(p.y * 0.42) + 0.35 * sin(p.y * 1.1 + 2.0), wy);
          vec4 s = texture2D(uIcT, wq / vec2(36.0, ${(54 * tall).toFixed(1)})), f = texture2D(uIcT, wq / vec2(13.0, ${(18 * tall).toFixed(1)}) + 0.37); vec3 wa = vec3(sd, 0.0, 1.0 - sd);
          // the top: a few long fractures with blue light down in them; between them ice broken small in some places, in
          // others blown over smooth with frost
          float rough = smoothstep(0.38, 0.66, 0.6 * big.b + 0.4 * e.b), drift = smoothstep(0.45, 0.8, 0.5 * e.b + 0.5 * big.r) * (1.0 - 0.7 * rough);
          float cr = smoothstep(0.0, 0.17, a.a), cr2 = mix(1.0, smoothstep(0.0, 0.26, b.a), rough * smoothstep(0.1, 0.5, b.b + 0.2));
          float tone = 0.30 + 0.30 * a.b + 0.34 * (b.b - 0.45) * (0.35 + 0.65 * rough) + 0.2 * smoothstep(0.1, 0.9, a.a) + 0.3 * (b.r - 0.5);
          vec3 deep = vec3(0.03, 0.045, 0.42), body = vec3(0.10, 0.20, 0.82), pale = vec3(0.56, 0.72, 1.0);
          vec3 ct = mix(body, pale, clamp(tone * 1.2 - 0.2, 0.0, 1.0)); ct = mix(ct, vec3(0.70, 0.82, 1.0), drift * 0.65); ct = mix(deep, ct, (0.10 + 0.90 * cr) * (0.55 + 0.45 * cr2)); ct = mix(ct, vec3(0.10, 0.22, 0.95), (1.0 - smoothstep(0.0, 0.5, a.a)) * 0.45 * (1.0 - drift));
          // the walls: broken ice, pale at the lip, sinking into deep blue
          float fl = 0.5 + 0.38 * (s.b - 0.5) + 0.34 * (f.b - 0.5) + 0.2 * smoothstep(0.0, 0.5, s.a) - 0.05, dn = clamp((${top.toFixed(2)} - p.y) / ${depth.toFixed(1)}, 0.0, 1.0);
          vec3 cs = mix(mix(body, pale, clamp(fl * 1.5 - 0.35, 0.0, 1.0)), deep, (1.0 - smoothstep(0.0, 0.2, s.a)) * 0.62 + (1.0 - smoothstep(0.0, 0.24, f.a)) * 0.26 * smoothstep(0.25, 0.6, s.r + 0.3 * f.b));
          cs = mix(cs, pale, exp(-dn * 16.0) * 0.45); cs *= mix(1.0, 0.16, smoothstep(0.05, 1.0, dn));
          float up = ${block ? 'smoothstep(0.45, 0.8, n.y)' : '0.0'}; vec3 c = mix(cs, ct, up);${lump ? ' c = mix(vec3(0.05, 0.09, 0.62), mix(c, vec3(0.74, 0.85, 1.0), 0.35), smoothstep(-0.25, 0.85, n.y) * 0.85 + 0.15 * a.b);' : ''}
          c = mix(c, c * vec3(1.02, 0.90, 1.0) + vec3(0.02, 0.0, 0.02), uIcW * (1.0 - uIcD) * 0.15);                          // the afterglow lies on it
          c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(0.62, 1.12, 1.08), uIcD * 0.75);                            // then the colour drains to a cold sea green (the film)
          icD = (vec3(a.r - 0.5, 0.0, a.g - 0.5) * 0.7 + vec3(b.r - 0.5, 0.0, b.g - 0.5) * (0.35 + 0.75 * rough)) * (1.0 - 0.75 * drift) * up + (wa * ((s.r - 0.5) * 1.0 + (f.r - 0.5) * 0.6) + vec3(0.0, (s.g - 0.5) * 0.5 + (f.g - 0.5) * 0.4, 0.0)) * (1.0 - up);
          // light held in the ice; a tap sends a ring of it out along the cracks
          float cracks = 1.0 - smoothstep(0.0, 0.16, min(a.a, b.a * 1.2)), ring = 0.0;
          for (int i = 0; i < 3; i++) { float t = uIcTm - uIcTap[i].z; if (t > 0.0 && t < 1.6) { float d = distance(p.xz, uIcTap[i].xy) - 1.0 - t * 9.0; ring += exp(-d * d * 0.55) * (1.0 - t / 1.6); } }
          icE = c * (0.30 + 0.30 * (1.0 - up)) * ${glow.toFixed(2)} + vec3(0.35, 0.55, 1.0) * ring * (0.22 + 1.1 * cracks) * up;
          diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + (viewMatrix * vec4(icD, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += icE;');
  };
  m.customProgramCacheKey = () => base + '|ice2' + [top, depth, glow, block, lump, tall]; return m;
}
export function iceTap(x, z) { ITAP.value[ITAP.n++ % 3].set(x, z, TIME.value); }

// the lake far down in the valley: dark, still, holding the sky's magenta in long level streaks, a few stars
export function lakeMat() {
  return new THREE.ShaderMaterial({ fog: false, clipping: true, transparent: true, uniforms: { uT: TIME, uA: { value: 1 }, uK: { value: 0 }, uN: { value: 1 }, uFar: { value: new THREE.Color(0x1c0d48) }, uW: WARM },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,                                                                                                          // (the front into the bath cuts it, or it lay over the new sky)
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform float uT, uK, uN, uW, uA; uniform vec3 uFar; varying vec3 vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n1(p); p = p * 2.03 + 11.3; a *= 0.5; } return s; }
      void main() {
        #include <clipping_planes_fragment>
        vec2 q = vec2(dot(vW.xz, vec2(0.7071)), dot(vW.xz, vec2(-0.7071, 0.7071)));                 // along the way; across it
        q.x += 1.6 * (n1(vec2(q.y * 0.35, q.x * 0.9 + uT * 0.3)) - 0.5);                                          // ripples break the reflections
        float c1 = fb(vec2(q.x * 0.045, q.y * 0.016) + uT * 0.004), c2 = fb(vec2(q.x * 0.1 + 3.0, q.y * 0.03)), cl = smoothstep(0.42, 0.7, c1), hot = smoothstep(0.55, 0.78, c1 * 0.7 + c2 * 0.35);
        vec3 deep = mix(vec3(0.018, 0.010, 0.085), vec3(0.05, 0.008, 0.05), uW), mag = mix(vec3(0.24, 0.035, 0.36), vec3(0.42, 0.03, 0.17), uW), lit = mix(vec3(0.75, 0.13, 0.62), vec3(0.95, 0.20, 0.30), uW);
        vec3 c = mix(deep, mag, cl * 0.75); c = mix(c, lit, hot * 0.4);
        float st = step(0.9975, h1(floor(vW.xz * 0.8))) * (1.0 - cl); c += vec3(0.6, 0.65, 1.0) * st * 0.7;
        c = mix(c, uFar * 0.7, smoothstep(140.0, 520.0, length(vW.xz - cameraPosition.xz))); c *= 1.0 - 0.6 * uK; c = mix(uFar, c, uN);                                        // (uN: while it is still day over the bamboo, only mist down there)
        gl_FragColor = vec4(c, uA);                                                                                 // (uA: it goes as the bath's front runs out; beyond the front's reach it lay over the bath's sky)
        #include <colorspace_fragment>
      }` });
}
// the dark crags of the valley: the canyon's split rock in indigo, the sky's magenta lying on their tops
export function cragMat() {
  const m = rockFinish(new THREE.MeshStandardMaterial({ color: 0x130f3c, vertexColors: true, roughness: 1, emissive: 0x040214, emissiveIntensity: 1 }), { dust: 0x35145c, dustK: 0.75, bump: 1.6, size: 9, crack: 0x080420, gain: 0.8 });
  return m;
}
// ctx: { keep, mids, PX, PZ, TOP, geo: { cliff(W, H, D, seed, step), crack(seed, segs), druse(k), bare(r, H) }, grow: { mat, mesh }, rim: [{x, z, nx, nz}],
//        groundAt, distTo(x, z, b), beatNear(x, z), clearView(x, z, R, y, beat), fits, box, posAt, b0, b1, LEAD, low }
export function ridgeBuild(ctx) {
  const { keep, mids, PX, PZ, TOP, geo, grow, rim, groundAt, distTo, beatNear, clearView, posAt, b0, b1, LEAD, low } = ctx, r = rnd(5151);
  const V = THREE.Vector3, v = new V(), s = new V(), ax = new V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new V(0, 1, 0), at = (x, y, z, Q, sx, sy, sz) => new THREE.Matrix4().compose(v.set(x, y, z), Q, s.set(sx, sy, sz));
  const lean = (dx, dz, tilt) => q.setFromAxisAngle(ax.set(dz, 0, -dx).normalize(), tilt).multiply(q2.setFromAxisAngle(UP, r() * 6.283)).clone();
  // blocks of the same ice, broken off along the rim, in heaps with open ice between
  const blocks = [[], [], []], ame = [[], [], [], []], pools = []; let run = 0, open = 2 + r() * 3, last = null, big = 0;
  const heap = (e, withGem) => {
      const spot = (inn, along) => { const x = e.x - e.nx * inn + e.nz * along, z = e.z - e.nz * inn + e.nx * along; return { x, z, y: groundAt(x, z) }; };
      const n = 3 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) { const S = i === 0 ? 0.8 + r() * 0.7 : 0.22 + r() * r() * 0.6, p = spot(0.7 + r() * 1.3, (r() - 0.5) * 3.4); if (p.y < TOP - 0.7 || distTo(p.x, p.z, e.b) < 1.6 + S) continue; if (S > 0.7 && !clearView(p.x, p.z, S * 0.8, TOP + S, e.b)) continue;
        blocks[Math.floor(r() * 3)].push({ M: at(p.x, p.y + S * 0.22, p.z, lean(r() - 0.5, r() - 0.5, r() * 0.35), S * (1 + r() * 0.5), S * (0.7 + r() * 0.4), S), gb: e.b - LEAD - 0.6 - r() * 0.4 }); }
      if (withGem) for (let i = 0, m = 2 + Math.floor(r() * 2); i < m; i++) { let S = i === 0 ? 2.0 + r() * 1.2 : 0.8 + r() * 0.7; const p = spot(0.9 + r() * 0.8, i ? (r() - 0.5) * 3.2 : 0); if (p.y < TOP - 0.7 || distTo(p.x, p.z, e.b) < 2.0 + S * 0.35) continue;
          if (!clearView(p.x, p.z, S * 0.4, TOP + S, e.b)) { S = 0.8; if (!clearView(p.x, p.z, S * 0.4, TOP + S, e.b)) continue; }
          ame[Math.floor(r() * 4)].push({ M: at(p.x, p.y - 0.1 - S * 0.05, p.z, lean(e.nx + 0.01, e.nz, 0.12 + r() * 0.3), S * 1.05, S, S * 1.05), col: AMETHYST[Math.floor(r() * 4)], gb: e.b - LEAD - 0.5 - r() * 0.4 });
          pools.push({ M: at(p.x, TOP + 0.03, p.z, new THREE.Quaternion(), S * 3, 1, S * 3), col: 0x8a4cff, gb: e.b - LEAD }); }
  };
  const E = rim.map(e => ({ ...e, b: beatNear(e.x, e.z) })).filter(e => e.b > b0 + 0.5 && e.b < b1 - 1.4).sort((a, b) => (a.x * PX + a.z * PZ > 0 ? 0 : 0) || a.b - b.b);
  for (const sd of [1, -1]) { run = 0; open = 1 + r() * 3; big = 0;
    for (const e of E) { const o = posAt(e.b), side = Math.sign((e.x - o.x) * PX + (e.z - o.z) * PZ) || 1; if (side !== sd) continue;
      if (last && last.sd === sd) run += Math.min(4, Math.hypot(e.x - last.x, e.z - last.z)); last = { x: e.x, z: e.z, sd };
      if (run < open) continue; run = 0; open = 5 + r() * 6;                                                                     // (a heap, then five to eleven metres of bare rim)
      heap(e, big++ % 2 === 0); } }
  for (let b = Math.max(b0 + 9.2, b1 - 6.2), k = 0; b < b1 - 1.6; b += 0.75 + r() * 0.5, k++) { const o = posAt(b), sd = k % 2 ? 1 : -1, lat = 4.5 + r() * 7; heap({ x: o.x + PX * sd * lat, z: o.z + PZ * sd * lat, nx: PX * sd, nz: PZ * sd, b }, k % 3 !== 1); }     // (toward the end the ice is wide)
  const im = iceSkin(grow.mat(new THREE.MeshStandardMaterial({ vertexColors: true }), 'y', 0.45), { top: TOP + 0.6, lump: 1 });
  blocks.forEach((L, k) => { if (L.length) keep(grow.mesh(geo.crack(720 + k, 16), im, L)).userData.hard = { name: 'ice block', y: TOP }; });        // (hard: the line can run into them, solids.js)
  const am = crystalNight(grow.mat(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true }), 'y', 0.45), 0x9a5cf0, 1.05);
  ame.forEach((L, k) => { if (L.length) keep(grow.mesh(geo.druse(k), am, L)).userData.hard = { name: 'amethyst', y: TOP }; });
  if (pools.length) { const o = keep(grow.mesh(poolGeo(), grow.mat(poolMat(), 'all', 0.6), pools)); o.receiveShadow = false; o.renderOrder = 2; }
  // the valley: crags standing in the lake on both sides, near ones low, far ones higher; none under the ridge itself
  const cg = [0, 1, 2].map(k => geo.cliff(1.0 * 22, 30, 15, 880 + k, low ? 3.2 : 2.7).clone()), crags = [[], [], []];
  for (const g of cg) { const C = g.attributes.color, N = g.attributes.normal; for (let i = 0; i < C.count; i += 3) if ((C.getX(i) > 0.99) + (C.getX(i + 1) > 0.99) + (C.getX(i + 2) > 0.99) > 1) for (let k = 0; k < 3; k++) N.setXYZ(i + k, 0, 1, 0); }   // (level tops: no fan of facets)
  for (let i = 0; i < mids.length; i += 5) for (const sd of [1, -1]) { if (r() < 0.2) continue; const m = mids[i], lat = 26 + r() * 46, S = 0.6 + r() * 0.8, top = -31 + (lat - 26) * 0.42 + r() * 7, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat; if (distTo(x, z, m.beat, 40) < 20) continue;
    crags[i % 3].push({ M: at(x, -50, z, new THREE.Quaternion().setFromAxisAngle(UP, r() * 6.28), S, (top + 50) / 30, S * (0.7 + r() * 0.5)), gb: -1e6 }); }
  const cm = cragMat(); crags.forEach((L, k) => { if (!L.length) return; const o = new THREE.InstancedMesh(cg[k], cm, L.length); L.forEach((c, i) => o.setMatrixAt(i, c.M)); o.castShadow = o.receiveShadow = false; keep(o); });
  // the great frozen falls: a wedge of the same ice standing over the lake, frost branching up from its crown, its light in the water
  const fg = geo.cliff(26, 34, 11, 903, low ? 1.8 : 1.15).clone(), P = fg.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / 34, k = 0.22 + 0.78 * Math.pow(Math.max(0, t), 0.55); P.setX(i, P.getX(i) * k + (1 - t) * 3); P.setZ(i, P.getZ(i) * k); }
  const fm = iceSkin(new THREE.MeshStandardMaterial({ vertexColors: true }), { top: -11, depth: 46, glow: 1.5, tall: 3 }), bm = iceSkin(new THREE.MeshStandardMaterial({ vertexColors: true }), { top: 3, depth: 60, glow: 1.5, block: 0 });
  for (const [b, lat, ahead, ry] of [[211.6, 25, 36, 0.5], [218.2, -27, 33, -0.7]]) { const o = posAt(b), D = Math.SQRT1_2, x = o.x + D * ahead + PX * lat, z = o.z + D * ahead + PZ * lat, G = new THREE.Group(); G.position.set(x, -46, z); G.rotation.y = Math.PI * 0.25 + ry;
    const f = new THREE.Mesh(fg, fm); G.add(f); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(geo.bare(rnd(50 + i), 7 + r() * 4), bm); t.position.set(-9 + i * 4.4 + r() * 2, 33.2, (r() - 0.5) * 5); t.rotation.set((r() - 0.5) * 0.5, r() * 6, -0.25 - r() * 0.5); G.add(t); }
    G.traverse(q => { q.castShadow = q.receiveShadow = false; }); keep(G);
    const w = new THREE.Mesh(poolGeo(), poolMat()); w.material.color.set(0x7fa0ff); w.material.opacity = 0.55; w.position.set(x, -47.7, z); w.scale.set(70, 1, 70); keep(w); }
}
// every frame (0..1: how far the colour has drained at the end, beats 220-223.4)
export function ridgeUpdate(beat) { const k = Math.min(1, Math.max(0, (beat - 220) / 3)); DRAIN.value = k * k * (3 - 2 * k); }
