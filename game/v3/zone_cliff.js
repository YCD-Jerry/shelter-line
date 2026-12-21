// The crystal ridge at night (beats 208 to 223.45): the look of the zone, kept apart from world.js so two threads
// can work without treading on each other. An original night landscape, designed for this level:
//   - the picture's light comes from inside the crystals (dark roots, a lit heart, pale points, a rim against the dark),
//     not from a lamp in the sky; each druse has one hue, most violet-blue, some magenta, a few cyan;
//   - the ice the line runs on is dark and glassy with veins of light in it, so the line and the crystals stand out;
//   - every druse throws a pool of its own colour on the ice;
//   - far below, a slow sea of cloud with light in its crests, so the drop has depth and moves.
// world.js calls: crystalNight(mat), CRYC, cliffTopTex(canvasTex, rng), cloudSeaMat(), poolMat(), CLIFF_PAL, cliffPulse().
import * as THREE from 'three';

// hues of the druses (the instance colour): weighted toward violet-blue; magenta and cyan are the accents
export const CRYC = [0x8b7bff, 0x8b7bff, 0x7f93ff, 0x7f93ff, 0xa884ff, 0xa884ff, 0x9a7cf6, 0xff78d2, 0xf08cff, 0x74e2ff];

const PULSE = { value: 0 }, TIME = { value: 0 }, WARM = { value: 0 };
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

// the top of the ridge: dark glassy ice, lighter where frost lies, veins of light running through it. Tiles.
// Used as the colour map and (the veins are the brightest thing in it) as the emissive map too.
export function cliffTopTex(canvasTex, rng) {
  return canvasTex(1024, 1024, (g, W) => {
    const r = rng(7272), wrap = (x, y, R, fn) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) if (x + dx > -R && x + dx < W + R && y + dy > -R && y + dy < W + R) fn(x + dx, y + dy); };
    g.fillStyle = '#1d163c'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 90; i++) {                         // depths and frost: big soft patches, darker and lighter
      const x = r() * W, y = r() * W, R = 60 + r() * 200, k = r(), c = k < 0.45 ? '15,10,34' : k < 0.85 ? '52,40,96' : '88,70,140';
      wrap(x, y, R, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, `rgba(${c},.5)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(X - R, Y - R, 2 * R, 2 * R); });
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const vein = (x, y, a, n, w, depth) => {               // a crack with light in it; it forks, the forks are thinner
      for (let k = 0; k < n; k++) {
        const L = 14 + r() * 26, x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L;
        for (const [c, lw] of [[`rgba(120,110,255,${0.07 * w})`, 9 * w], [`rgba(140,150,250,${0.2 * w})`, 3.0 * w], [`rgba(200,214,255,${0.6 * Math.min(1, w)})`, 1.0 * w]]) {
          g.strokeStyle = c; g.lineWidth = lw; wrap(x, y, 60, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + x2 - x, Y + y2 - y); g.stroke(); });
        }
        if (depth < 2 && r() < 0.16) vein(x2, y2, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), 3 + Math.floor(r() * 6), w * 0.6, depth + 1);
        x = x2; y = y2; a += (r() - 0.5) * 0.7;
      }
    };
    for (let i = 0; i < 6; i++) vein(r() * W, r() * W, r() * 6.28, 14 + Math.floor(r() * 18), 0.8 + r() * 0.5, 0);
    for (let i = 0; i < 2600; i++) { const a = r(); g.fillStyle = `rgba(${a < 0.7 ? '190,200,255' : '255,255,255'},${0.12 + r() * r() * 0.75})`; const s = r() < 0.92 ? 1.3 : 2.4; g.fillRect(r() * W, r() * W, s, s); }   // frost glitter
  });
}

// the sea of cloud far below the ridge: dark, slow, light in its crests (magenta toward the far side, blue near),
// fading into the night at the horizon. A big flat sheet; world position drives it, so it does not swim with the camera.
export function cloudSeaMat() {
  return new THREE.ShaderMaterial({ fog: false, transparent: false, uniforms: { uT: TIME, uK: { value: 0 }, uFar: { value: new THREE.Color(0x1c0d48) } },
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uK; uniform vec3 uFar; varying vec3 vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n1(p); p = p * 2.03 + 11.3; a *= 0.5; } return s; }
      void main() {
        vec2 p = vW.xz * 0.011; float t = uT * 0.012;
        float w = fb(p + vec2(t, -t * 0.6) + 1.6 * vec2(fb(p * 0.7 - t), fb(p * 0.7 + 4.0 + t)));
        float crest = smoothstep(0.42, 0.74, w), hollow = smoothstep(0.5, 0.2, w);
        float side = 0.5 + 0.5 * sin((vW.x - vW.z) * 0.006 + 1.0);                                  // the light changes across the valley
        vec3 lit = mix(vec3(0.34, 0.36, 1.0), vec3(0.95, 0.36, 0.86), side);
        vec3 c = mix(vec3(0.045, 0.02, 0.15), vec3(0.14, 0.09, 0.40), w);
        c += lit * crest * crest * 0.55; c *= 1.0 - 0.45 * hollow;
        float st = step(0.9982, h1(floor(vW.xz * 0.9))) * hollow;                                    // a few stars in the gaps: still water under the cloud
        c += vec3(0.8, 0.85, 1.0) * st * 0.9;
        float d = length(vW.xz - cameraPosition.xz);
        c = mix(c, uFar, smoothstep(160.0, 620.0, d));
        c *= 1.0 - 0.6 * uK;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
}

// the zone's light: dim and blue from above, so what shines is the crystals. Keys the palette entries at 208..219.5 take.
export const CLIFF_PAL = {
  a: { sun: [0xc4ccff, 1.25, 30, -12], hs: 0x6a5ee0, hg: 0x140a34, hi: 0.52, bg: 0x1c0d48, bloom: 1.0, aces: 0.3, sat: 1.12, fog: [60, 260] },
  b: { sun: [0xd2c8ff, 1.2, 30, -12], hs: 0x7458d8, hg: 0x180a34, hi: 0.5, bg: 0x241046, bloom: 1.02, aces: 0.3, sat: 1.14, fog: [60, 260] },
  c: { sun: [0xffc4dc, 1.35, 30, -12], hs: 0xc0508e, hg: 0x2a0a30, hi: 0.56, bg: 0x4c0f40, bloom: 1.05, aces: 0.3, sat: 1.16, fog: [60, 260] },   // the afterglow: rose light, a wine-dark sky
};

// Motes of crystal light: they rise slowly out of the valley on either side, past the ridge and on up into the night,
// in the crystals' own colours (rose in the afterglow). A tap makes those near it flare and leap.
let MOTE = null;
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
