// Chorus 1 (bars 25-32): the ice-pillar cave, then the aurora snowfield.
// Storyboard: docs/storyboard/chorus1.html. Engine interface: docs/handoff.md ("引擎接口").
//
// Response language: in the cave every tap lights the icicles above the corner (tip first, then a
// lasting after-glow, so the cave behind the line fills with light); in the aurora every tap shakes
// the aurora curtains and raises an ice spire at the corner. The snare roll (bars 29-32) lights a
// runway of spires one by one as the line passes; half a beat of darkness, then everything flashes
// on bar 33 beat 1 (crown 1, Drop 2 takes over).
//
// Needs from ctx: THREE, scene, path.pointAt(beat) -> {x, z}, path.corners [{beat, x, z}],
// assets.<key> (a loaded glTF or its scene). Optional: ctx.lights {key, hemi}. The section owns
// the fog and the sky while it runs (it switches from a black cave to a deep blue night).

const B0 = 96, B1 = 128, EXIT = 112;
const SQ = Math.SQRT1_2;
let S = null;

// ---------- small helpers ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOutBack = t => { const c = 1.9; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const uOf = (x, z) => SQ * (x + z);
const wOf = (x, z) => SQ * (z - x);

function parts(THREE, asset) {
  const root = asset && (asset.scene || asset);
  const out = [];
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    out.push({ geo: g, key: (o.material && o.material.name) || '' });
  });
  return out;
}

// Flat-shaded standard material with a per-instance glow: aG = (level, fill). Fill runs from the
// end of the model where uH.x is (vT = 0) to the other end (vT = 1). Base emissive stays as given.
function glowMat(THREE, o) {
  const m = new THREE.MeshStandardMaterial({
    color: o.color, emissive: o.emissive || 0x000000, roughness: o.rough ?? 0.55, metalness: 0,
    flatShading: true, side: o.side ?? THREE.FrontSide, transparent: !!o.opacity, opacity: o.opacity ?? 1,
  });
  const u = { uGlow: { value: new THREE.Color(o.glow || 0x000000) }, uH: { value: new THREE.Vector2(o.h0 ?? 0, o.h1 ?? 1) }, uMul: { value: 1 } };
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aG; varying vec2 vG; varying float vT; uniform vec2 uH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aG; vT = clamp((position.y - uH.x) / (uH.y - uH.x), 0.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vG; varying float vT; uniform vec3 uGlow; uniform float uMul;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float lit = 1.0 - smoothstep(vG.y - 0.14, vG.y + 0.02, vT);
          totalEmissiveRadiance += uGlow * vG.x * uMul * lit * (0.45 + 0.55 * (1.0 - vT)); }`);
  };
  m.customProgramCacheKey = () => 'c1glow';
  return m;
}

// One InstancedMesh per material part of a glTF, sharing instance matrices and the aG attribute.
class Kit {
  constructor(THREE, group, asset, mats, count) {
    this.T = THREE; this.n = 0; this.count = count;
    this.g = new Float32Array(count * 2);
    this.attr = new THREE.InstancedBufferAttribute(this.g, 2); this.attr.setUsage(THREE.DynamicDrawUsage);
    this.meshes = parts(THREE, asset).map(p => {
      p.geo.setAttribute('aG', this.attr);
      const m = new THREE.InstancedMesh(p.geo, mats[p.key] || mats.default, count);
      m.count = 0; m.frustumCulled = false; group.add(m); return m;
    });
    this.base = []; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
  }
  add(pos, rotY, scale, level, fill) {
    const i = this.n++;
    this.base.push({ pos: pos.clone(), rotY, scale: scale.clone() });
    this.set(i, pos, rotY, scale);
    this.g[i * 2] = level; this.g[i * 2 + 1] = fill;
    for (const m of this.meshes) m.count = this.n;
    return i;
  }
  set(i, pos, rotY, scale) {
    this.q.setFromEuler(this.e.set(0, rotY, 0));
    this.m4.compose(pos, this.q, scale);
    for (const m of this.meshes) { m.setMatrixAt(i, this.m4); m.instanceMatrix.needsUpdate = true; }
  }
  glow(i, level, fill) { this.g[i * 2] = level; this.g[i * 2 + 1] = fill; this.attr.needsUpdate = true; }
}

function dotTexture(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- aurora: cheap light curtains in the fog at the top of the frame ----------
// (docs/handoff.md "建模范围": no far landscape; the aurora is a few camera-facing planes in the fog,
// and its light falls on the corridor's snow.)
const CURTAIN_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CURTAIN_FS = `
uniform float uTime, uAur, uSweep, uSweepAmp, uShake, uHue, uSeed;
varying vec2 vUv;
float h1(float n){ return fract(sin(n) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main(){
  float x = vUv.x * 6.0 + uSeed * 10.0, v = vUv.y;
  float yb = 0.14 + 0.08 * sin(x * 1.3 + uTime * 0.4 + uSeed) + 0.05 * sin(x * 3.1 - uTime * 0.7) + uShake * 0.05 * sin(x * 5.0 + uTime * 3.0);
  float prof = smoothstep(yb - 0.02, yb + 0.03, v) * exp(-(v - yb) * 2.4);
  float rays = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(x * 9.0 + 4.0 * n1(x * 1.7 + uTime * 0.5)), 2.0);
  float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
  vec3 col = mix(vec3(0.37, 0.94, 0.6), vec3(0.4, 0.92, 1.0), smoothstep(0.2, 0.6, v) * (0.5 + 0.5 * uHue));
  col = mix(col, vec3(0.72, 0.5, 1.0), smoothstep(0.55, 1.0, v) * 0.5);
  float sw = 1.0 + uSweepAmp * exp(-pow((v - (1.05 - 1.1 * uSweep)) * 5.0, 2.0));
  gl_FragColor = vec4(col * prof * rays * edge * sw * uAur * 0.9, 1.0);
}`;

// Snow that catches the aurora: slow green bands of light drift across the corridor (top faces most).
function auroraSnow(THREE, color, u) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying float vUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 mw = modelMatrix;
        #ifdef USE_INSTANCING
          mw = modelMatrix * instanceMatrix;
        #endif
        vWp = (mw * vec4(transformed, 1.0)).xyz; vUp = normalize((mw * vec4(objectNormal, 0.0)).xyz).y;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying float vUp; uniform float uTime, uAur, uHue;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float b = 0.5 + 0.5 * sin(dot(vWp.xz, vec2(0.05, -0.035)) + uTime * 0.35 + 1.6 * sin(vWp.x * 0.013 + uTime * 0.1));
          b = pow(b, 3.0) * (0.65 + 0.35 * sin(vWp.z * 0.08 - uTime * 0.5));
          vec3 c = mix(vec3(0.3, 0.95, 0.55), vec3(0.4, 0.9, 1.0), 0.5 * uHue);
          totalEmissiveRadiance += c * b * uAur * (0.2 + 0.8 * max(vUp, 0.0)) * 0.3; }`);
  };
  m.customProgramCacheKey = () => 'c1snow';
  return m;
}

// ---------- section ----------
export default {
  id: 'chorus1', bars: [25, 32], scene: 'aurora',
  assets: {
    icicles: 'art/models/icecave_icicles.glb',
    crystal: 'art/models/icecave_crystal.glb',
    vault: 'art/models/icecave_vault.glb',
    mouth: 'art/models/icecave_mouth.glb',
    spire: 'art/models/aurora_spire.glb',
    block: 'art/models/aurora_block.glb',
  },
  road: 'steps',
  palette: { sky: '#08121f', fog: '#08121f', key: '#7fd8f0', road: '#a9dcee', roadGlow: '#4fd8f0' },

  build(ctx) {
    const T = ctx.THREE, path = ctx.path, R = rng(2532);
    const group = new T.Group(); group.name = 'chorus1'; ctx.scene.add(group);
    const P = b => { const p = path.pointAt(b); return new T.Vector3(p.x, 0, p.z); };
    const corners = path.corners.filter(c => c.beat >= B0 - 1e-6 && c.beat < B1 - 1e-6);
    const prevBeat = (path.corners.filter(c => c.beat < B0 - 1e-6).pop() || { beat: B0 - 4 }).beat;
    const segs = [];   // path polyline 94..130 for distance checks
    { let last = P(B0 - 2); const bs = path.corners.filter(c => c.beat > B0 - 2 && c.beat < B1 + 2).map(c => c.beat).concat([B1 + 2]);
      for (const b of bs) { const p = P(b); segs.push([last, p]); last = p; } }
    const distPath = (x, z) => { let d = 1e9; for (const [a, b] of segs) {
      const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1; const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1);
      d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return d; };

    // frames: u along the staircase diagonal, w across it; F = the side camera's view (towards -w)
    const U = new T.Vector3(SQ, 0, SQ), Wv = new T.Vector3(-SQ, 0, SQ), F = new T.Vector3(SQ, 0, -SQ);
    const pin = P(B0), pout = P(EXIT);
    const uIn = uOf(pin.x, pin.z) - 3, uOut = uOf(pout.x, pout.z);
    let wSum = 0, wn = 0; for (let b = B0; b <= EXIT; b += 0.5) { const p = P(b); wSum += wOf(p.x, p.z); wn++; }
    const wC = wSum / wn;
    const at = (u, w, y = 0) => new T.Vector3(SQ * (u - w), y, SQ * (u + w));

    // --- materials ---
    const M = {
      rock: glowMat(T, { color: 0x16243a, rough: 0.9, side: T.DoubleSide }),
      frost: glowMat(T, { color: 0x34486a, rough: 0.7, side: T.DoubleSide }),
      ice: glowMat(T, { color: 0x3d7f9c, emissive: 0x06202c, glow: 0x4fd8f0, h0: -9.3, h1: 0.6, rough: 0.25 }),
      icecap: glowMat(T, { color: 0x121a28, rough: 0.9 }),
      crystal: glowMat(T, { color: 0x3a86a8, emissive: 0x0a3446, glow: 0x4fd8f0, h0: 0, h1: 5.4, rough: 0.2 }),
      spire: glowMat(T, { color: 0x8fc8da, emissive: 0x0a1c26, glow: 0x8fffc4, h0: 0, h1: 7.3, rough: 0.3 }),
      spireSnow: glowMat(T, { color: 0xdfe8f4, rough: 1 }),
    };
    const aurU = { uTime: { value: 0 }, uAur: { value: 0 }, uHue: { value: 0 } };
    M.snow = auroraSnow(T, 0x4a5c86, aurU); M.snowShade = auroraSnow(T, 0x26335a, aurU);   // night snow; the road stays the brightest
    M.caveTop = glowMat(T, { color: 0x24344e, rough: 0.8 }); M.caveSide = glowMat(T, { color: 0x111b2c, rough: 0.9 });
    M.iceTop = glowMat(T, { color: 0x3f7f9a, emissive: 0x08202c, glow: 0x7fffc4, h0: 0, h1: 1, rough: 0.2 });
    M.mouthRock = M.rock; M.mouthIce = glowMat(T, { color: 0x4a8aa8, emissive: 0x0b2a38, glow: 0x7fffd0, h0: -9, h1: 1, rough: 0.3, side: T.DoubleSide });

    // --- cave shell: one vault segment stretched over the cave part, a wall with an opening at each end ---
    const len = uOut - uIn + 4;
    const vault = new Kit(T, group, ctx.assets.vault, { pal_rock_dark: M.rock, pal_rock_frost: M.frost, default: M.rock }, 4);
    const nSeg = Math.ceil(len / 50), segL = len / nSeg;   // the 50 m segment, repeated along the cave
    for (let k = 0; k < nSeg; k++) vault.add(at(uIn - 2 + segL * (k + 0.5), wC), -Math.PI / 4 + (k % 2) * Math.PI, new T.Vector3(segL / 50, 1, 1.05), 0, 0);
    const mouth = new Kit(T, group, ctx.assets.mouth, { pal_rock_dark: M.rock, pal_ice_glow: M.mouthIce, default: M.rock }, 2);
    mouth.add(at(uIn - 1, wC), -Math.PI / 4, new T.Vector3(1, 1, 1.05), 0.0, 1.2);
    const mouthOut = mouth.add(at(uOut + 1, wC), -Math.PI / 4 + Math.PI, new T.Vector3(1, 1, 1.05), 0.25, 1.2);

    // --- terrain: the corridor along the road (about one screen wide) is lined with blocks of snow
    // (dark rock in the cave), stepped in 0.6 m terraces and rising away from the road; the road is a
    // trench cut through it. Nothing is built outside the corridor: the fog eats it.
    const C = 2.4, CORR = 24, BOT = -8;
    const tops = new Map(), kk = (i, j) => i + ',' + j;
    const hn = (x, z) => Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09 - 0.7) + 0.6 * Math.sin((x + z) * 0.05 + 2.1) + 0.4 * Math.sin(x * 0.31 - z * 0.27);
    const snowK = new Kit(T, group, ctx.assets.block, { pal_snow: M.snow, pal_snow_shade: M.snowShade, default: M.snow }, 1800);
    const rockK = new Kit(T, group, ctx.assets.block, { pal_snow: M.caveTop, pal_snow_shade: M.caveSide, default: M.caveTop }, 1200);
    const iceK = new Kit(T, group, ctx.assets.block, { pal_snow: M.iceTop, pal_snow_shade: M.snowShade, default: M.iceTop }, 200);
    for (let b = B0 - 3; b <= B1 + 3; b += 0.15) {
      const p = P(b);
      for (let i = Math.floor((p.x - CORR) / C); i <= Math.floor((p.x + CORR) / C); i++)
        for (let j = Math.floor((p.z - CORR) / C); j <= Math.floor((p.z + CORR) / C); j++) {
          if (tops.has(kk(i, j))) continue;
          const cx = (i + 0.5) * C, cz = (j + 0.5) * C;
          if (Math.hypot(cx - p.x, cz - p.z) > CORR) continue;
          const d = distPath(cx, cz), t = clamp((d - 2.6) / 14, 0, 1);
          let top = d < 2.6 ? -0.95 : Math.round((-0.6 + t * t * 4.2 + hn(cx, cz) * (0.4 + 1.4 * t)) / 0.6) * 0.6 - 0.35;
          if (d < 4.4) top = Math.min(top, -0.35);   // never above the road surface next to it
          top = Math.max(top, -0.95);
          tops.set(kk(i, j), top);
          const inCave = uOf(cx, cz) < uOut + 1.5;
          const kit = inCave ? rockK : (d > 5 && R() < 0.07 ? iceK : snowK);
          kit.add(new T.Vector3(cx, BOT, cz), 0, new T.Vector3(C, top - BOT, C), kit === iceK ? 0.5 : 0, 1.2);
        }
    }
    const topAt = (x, z) => tops.get(kk(Math.floor(x / C), Math.floor(z / C))) ?? -0.95;

    // --- icicles: background clusters over the whole vault, plus dedicated ones above every cave corner ---
    const roofY = w => { const y = (w - wC) / 1.05; const c = clamp(-y / 27, -1, 1); return -12 + 32 * Math.pow(Math.sqrt(1 - c * c), 0.55); };
    const ice = new Kit(T, group, ctx.assets.icicles, { pal_ice_glow: M.ice, pal_rock_dark: M.icecap, default: M.ice }, 260);
    for (let k = 0, tries = 0; k < 170 && tries < 4000; tries++) {
      const u = lerp(uIn + 2, uOut - 2, R()), w = wC + (R() * 2 - 1) * 25;
      const p = at(u, w); const d = distPath(p.x, p.z);
      const s = lerp(0.9, 1.7, R()), top = roofY(w) + 0.5, tip = top - 9.3 * s;
      if (d < 7 && tip < 10.5) continue;   // the top-down camera (8.5 m up, 10 m back) flies through here
      if (d < 1.6) continue;
      if (tip < -1.5) continue;
      p.y = top; ice.add(p, R() * 6.28, new T.Vector3(s, s, s), lerp(0.05, 0.22, R()), 1.2); k++;
    }
    const tapIce = new Map();   // corner beat -> [instance]
    const crystals = new Kit(T, group, ctx.assets.crystal, { pal_crystal_glow: M.crystal, default: M.crystal }, 140);
    const growC = new Map();     // corner beat -> crystal instance (big taps)
    const isBig = (b, prev) => b === B0 || Math.abs(b % 4) < 1e-3 || b - prev >= 1 - 1e-3;
    let prev = prevBeat;
    S = { T, ctx, group, P, corners, M, vault, mouth, mouthOut, ice, crystals, tapIce, growC, U, Wv, F, wC, uIn, uOut, at,
          big: new Map(), used: new Set(), anims: [], time: 0, beat: B0 - 4, lit: 0 };
    for (const c of corners) {
      const big = isBig(c.beat, prev); prev = c.beat; S.big.set(c.beat, big);
      if (c.beat >= EXIT) continue;
      const list = [];
      const n = big ? 4 : 1;
      for (let j = 0; j < n; j++) {
        const side = (j % 2 ? 1 : -1) * (j === 0 && !big ? (c.beat * 7 % 2 > 1 ? 1 : -1) : 1);
        const w = wOf(c.x, c.z) + side * lerp(4.5, 7.5, R()) + (j > 1 ? side * 3.5 : 0);
        const u = uOf(c.x, c.z) + lerp(-1.5, 3.5, R());
        const p = at(u, w); const s = lerp(1.0, 1.35, R()); const top = roofY(w) + 0.5;
        const sc = Math.min(s, (top - 7.5) / 9.3);
        p.y = top; list.push(ice.add(p, R() * 6.28, new T.Vector3(sc, sc, sc), 0.02, 0));
      }
      tapIce.set(c.beat, list);
      if (big) {
        const side = R() < 0.5 ? -1 : 1;
        const p = at(uOf(c.x, c.z) + 3, wOf(c.x, c.z) + side * 6.5); p.y = topAt(p.x, p.z) - 0.2;
        if (distPath(p.x, p.z) > 4.5) growC.set(c.beat, crystals.add(p, R() * 6.28, new T.Vector3(0.001, 0.001, 0.001), 0.6, 1.2));
        S.crystalScale = 1.6;
      }
    }
    // background crystals growing from the cave floor
    for (let k = 0, tries = 0; k < 90 && tries < 3000; tries++) {
      const u = lerp(uIn + 1, uOut + 6, R()), w = wC + (R() * 2 - 1) * 22;   // inside the corridor
      const p = at(u, w); p.y = topAt(p.x, p.z) - 0.2; const d = distPath(p.x, p.z);
      const s = d < 16 ? lerp(0.7, 1.3, R()) : lerp(1.4, 3.0, R());   // low beside the road so the top-down view stays open
      if (d < 3 + s * 1.2) continue;
      crystals.add(p, R() * 6.28, new T.Vector3(s, s * lerp(0.8, 1.3, R()), s), lerp(0.2, 0.55, R()), 1.2); k++;
    }

    // --- spires: a runway lit by the snare roll, plus one that rises at every aurora corner ---
    const spires = new Kit(T, group, ctx.assets.spire, { pal_spire_glow: M.spire, pal_snow: M.spireSnow, default: M.spire }, 180);
    const runway = [];
    for (let b = EXIT + 0.25; b < B1 - 1e-6; b += (b >= 125 - 1e-6 && b < 127.5 - 1e-6) ? 0.25 : 0.5) {
      const p = P(b);
      const off = (b >= 125 && b < 127.5) ? 2.5 : 2.9;
      const q = p.clone().addScaledVector(F, off * 1.25);
      // keep the spire on the far side of its own segment, clear of the road
      const dir = path.dirAt ? path.dirAt(b) : null;
      if (dir === 'A') q.set(p.x, 0, p.z - off); else if (dir === 'B') q.set(p.x + off, 0, p.z);
      if (distPath(q.x, q.z) < 1.95) continue;
      const s = lerp(0.75, 1.0, R()) * (b >= 124 ? 1.1 : 1);
      q.y = topAt(q.x, q.z);
      runway.push({ beat: b, i: spires.add(q, R() * 6.28, new T.Vector3(s, s * lerp(0.9, 1.15, R()), s), 0.03, 0) });
    }
    const tapSpire = new Map();
    for (const c of corners) {
      if (c.beat < EXIT) continue;
      const big = S.big.get(c.beat);
      const list = [];
      const n = big ? 3 : 1;
      for (let j = 0; j < n; j++) {
        let off = 3.4 + j * 2.6; let q;
        for (let tries = 0; tries < 6; tries++, off += 1.5) {
          q = new T.Vector3(c.x, 0, c.z).addScaledVector(F, off).addScaledVector(U, (j - (n - 1) / 2) * 3.2);
          if (distPath(q.x, q.z) > 2.2) break;
        }
        const s = big ? lerp(0.95, 1.15, R()) * (j === 1 ? 1.2 : 1) : lerp(0.85, 1.0, R());
        q.y = -12;
        const i = spires.add(q, R() * 6.28, new T.Vector3(s, s, s), 0.02, 0);
        list.push({ i, y: topAt(q.x, q.z), q: q.clone(), s, rot: spires.base[i].rotY });
      }
      tapSpire.set(c.beat, list);
    }
    Object.assign(S, { spires, runway, tapSpire });

    // --- aurora curtains in the fog at the top of the frame (camera-facing planes) ---
    const curtains = [70, 95, 125].map((dist, k) => {
      const u = { ...aurU, uSweep: { value: 1 }, uSweepAmp: { value: 0 }, uShake: { value: 0 }, uSeed: { value: k * 0.37 + 0.1 } };
      const m = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0),
        new T.ShaderMaterial({ vertexShader: CURTAIN_VS, fragmentShader: CURTAIN_FS, uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide }));
      m.scale.set(150 + k * 40, 55 + k * 12, 1); m.frustumCulled = false; m.visible = false;
      group.add(m); return { m, u, dist, side: [-18, 26, -4][k] };
    });

    // --- particles: ice motes in the cave, snow outside ---
    const dot = dotTexture(T);
    const mkPts = (n, color, size, op) => {
      const g = new T.BufferGeometry(); const a = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) a[i] = (R() * 2 - 1);
      g.setAttribute('position', new T.BufferAttribute(a, 3));
      const m = new T.PointsMaterial({ map: dot, color, size, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true });
      const p = new T.Points(g, m); p.frustumCulled = false; group.add(p); return p;
    };
    const motes = mkPts(420, 0x8fefff, 0.32, 0.9);
    const snow = mkPts(700, 0xdfeaff, 0.22, 0.0);
    motes.userData.seed = Array.from({ length: 420 }, () => R());
    snow.userData.seed = Array.from({ length: 700 }, () => R());

    // --- lights owned by the section ---
    const warm = new T.DirectionalLight(0xffb066, 0); warm.position.copy(at(uIn - 60, wC + 10, 25)); warm.target.position.copy(at(uIn + 40, wC, 0));
        const flashL = new T.PointLight(0x9ff6ff, 0, 26, 1.6);
    const mouthL = new T.PointLight(0x6fffc0, 0, 70, 1.2); mouthL.position.copy(at(uOut + 4, wC, 8));
    const moon = new T.HemisphereLight(0x3f9f88, 0x0a1430, 0);
    group.add(warm, warm.target, flashL, mouthL, moon);

    const fog = new T.Fog(new T.Color('#08121f'), 30, 120);
    Object.assign(S, { aurU, curtains, motes, snow, warm, flashL, mouthL, moon, fog, prevFog: ctx.scene.fog, prevBg: ctx.scene.background,
      cFogA: new T.Color('#08121f'), cFogB: new T.Color('#14215a') });
  },

  onTap(ctx, tap) {
    if (!S) return;
    // match the player's tap to the nearest chart corner of this section
    let best = null, bd = 0.35;
    for (const c of S.corners) { const d = Math.abs(c.beat - tap.beat); if (d < bd && !S.used.has(c.beat)) { bd = d; best = c; } }
    const cb = best ? best.beat : null; if (cb !== null) S.used.add(cb);
    const big = cb !== null && S.big.get(cb);
    const t0 = S.time;
    const T = S.T;
    if (tap.beat < EXIT) {
      for (const i of (cb !== null && S.tapIce.get(cb)) || []) S.anims.push({ t0, kind: 'ice', i, peak: big ? 3.2 : 2.4, rest: 0.55 });
      S.lit += big ? 4 : 1;
      if (cb !== null && S.growC.has(cb)) S.anims.push({ t0, kind: 'grow', i: S.growC.get(cb), s: S.crystalScale });
      S.flashL.position.set(tap.x, 4, tap.z); S.anims.push({ t0, kind: 'flash', peak: big ? 60 : 30 });
    } else {
      for (const sp of (cb !== null && S.tapSpire.get(cb)) || []) S.anims.push({ t0, kind: 'rise', sp, peak: big ? 2.6 : 1.8 });
      S.anims.push({ t0, kind: 'sky', amp: big ? 2.2 : 1.0, shake: big ? 1 : 0.5 });
    }
  },

  update(ctx, beat, dt) {
    if (!S) return;
    S.time += dt; S.beat = beat;
    const T = S.T, t = S.time, scene = ctx.scene;
    const head = S.P(clamp(beat, B0 - 4, B1 + 4));

    // mood: warm spill fades in bars 25-26, cave -> night around the exit
    const k = sstep(EXIT - 2.5, EXIT + 1, beat);
    const warmK = 1 - sstep(B0, B0 + 8, beat);
    const inSec = beat >= B0 - 0.5 && beat < B1 + 3;
    if (inSec) {
      if (scene.fog !== S.fog) scene.fog = S.fog;
      S.fog.color.copy(S.cFogA).lerp(S.cFogB, k);
      // linear fog: the corridor ends in it (cave 30-120 m, outside 35-115 m)
      S.fog.near = lerp(30, 35, k); S.fog.far = lerp(120, 115, k);
      scene.background = S.fog.color;
    }
    S.warm.intensity = 2.2 * warmK * (beat > B0 - 2 ? 1 : 0);
    S.mouthL.intensity = 40 * sstep(B0 + 6, EXIT, beat) * (1 - sstep(EXIT + 2, EXIT + 6, beat));
    S.moon.intensity = 1.3 * k;
    if (ctx.lights) {
      if (ctx.lights.hemi) { ctx.lights.hemi.color.set('#0b2036').lerp(new T.Color('#1a2c66'), k); ctx.lights.hemi.groundColor.set('#080c14').lerp(new T.Color('#0a1030'), k); ctx.lights.hemi.intensity = lerp(0.3, 0.6, k); }
      if (ctx.lights.key) { ctx.lights.key.color.set('#7fd8f0').lerp(new T.Color('#9ff0c8'), k); ctx.lights.key.intensity = lerp(0.5, 0.8, k); }
    }
    S.mouth.glow(S.mouthOut, 0.25 + 1.6 * sstep(B0 + 8, EXIT, beat), 1.2);

    // aurora: wakes at the exit (memory point), then shakes on taps; its light falls on the snow
    const u = S.aurU;
    u.uTime.value = t;
    const reveal = sstep(EXIT - 0.5, EXIT + 1.2, beat);
    let aur = lerp(0, 1.5, reveal) * (beat >= B1 ? 1 + 0.8 * Math.exp(-(beat - B1) * 3) : 1);
    u.uHue.value = lerp(u.uHue.value, beat >= 120 ? 1 : 0, Math.min(1, dt * 2));
    let sweep = 1, amp = 0, shake = 0;
    if (beat >= EXIT && beat < EXIT + 2.5) { const p = (beat - EXIT) / 2.5; sweep = p; amp = 2.6 * (1 - p * 0.5); }

    // instance animations
    const keep = [];
    for (const a of S.anims) {
      const e = t - a.t0;
      if (a.kind === 'ice') {
        const fill = Math.min(1.2, e / 0.22 * 1.2);
        const lvl = a.rest + (a.peak - a.rest) * Math.exp(-e * 2.6);
        S.ice.glow(a.i, lvl * (0.9 + 0.1 * Math.sin(t * 3 + a.i)), fill);
        if (e < 6) keep.push(a); else S.ice.glow(a.i, a.rest, 1.2);
      } else if (a.kind === 'grow') {
        const p = clamp(e / 0.3, 0, 1), s = a.s * Math.max(0.001, easeOutBack(p));
        const b = S.crystals.base[a.i];
        S.crystals.set(a.i, b.pos, b.rotY, new T.Vector3(s, s, s));
        S.crystals.glow(a.i, 0.6 + 2.0 * Math.exp(-e * 3), 1.2);
        if (e < 2) keep.push(a);
      } else if (a.kind === 'flash') {
        S.flashL.intensity = a.peak * Math.exp(-e * 5);
        if (e < 1.2) keep.push(a); else S.flashL.intensity = 0;
      } else if (a.kind === 'rise') {
        const sp = a.sp, p = clamp(e / 0.3, 0, 1);
        const y = lerp(-12, sp.y, easeOutBack(p));
        S.spires.set(sp.i, new T.Vector3(sp.q.x, y, sp.q.z), sp.rot, new T.Vector3(sp.s, sp.s, sp.s));
        S.spires.glow(sp.i, 0.5 + (a.peak - 0.5) * Math.exp(-e * 2.5), Math.min(1.2, e / 0.25));
        if (e < 3) keep.push(a);
      } else if (a.kind === 'sky') {
        const p = clamp(e / 0.55, 0, 1);
        if (p < 1) { sweep = Math.min(sweep, p); amp = Math.max(amp, a.amp * (1 - p * 0.6)); }
        shake = Math.max(shake, a.shake * Math.exp(-e * 3));
        if (e < 1.5) keep.push(a);
      }
    }
    S.anims = keep;
    u.uAur.value = aur * (1 + 0.35 * amp);    // taps brighten the light on the snow too
    // curtains: camera-facing planes 70-125 m ahead of where the camera looks, in the fog
    const cam = ctx.camera;
    const fx = cam ? cam.getWorldDirection(S.v3 || (S.v3 = new T.Vector3())) : S.U;
    const fl = Math.hypot(fx.x, fx.z) || 1, dx = fx.x / fl, dz = fx.z / fl;
    for (const c of S.curtains) {
      c.m.visible = aur > 0.01;
      c.m.position.set(head.x + dx * c.dist - dz * c.side, -6, head.z + dz * c.dist + dx * c.side);
      if (cam) c.m.rotation.y = Math.atan2(cam.position.x - c.m.position.x, cam.position.z - c.m.position.z);
      c.u.uSweep.value = sweep; c.u.uSweepAmp.value = amp; c.u.uShake.value = shake;
    }

    // snare roll: the runway lights as the line passes; dark on the last half beat, flash on bar 33
    const dark = beat >= 127.5 && beat < B1 ? 0.12 : 1;
    const flash = beat >= B1 ? 1 + 2.2 * Math.exp(-(beat - B1) * 2.5) : 1;
    S.spires.meshes.forEach(m => { m.material.userData.u && (m.material.userData.u.uMul.value = dark * flash); });
    for (const r of S.runway) {
      if (beat < r.beat) continue;
      const e = (beat - r.beat) * 0.6;
      if (e > 2.5 && !r.done) { S.spires.glow(r.i, 0.75, 1.2); r.done = true; }
      if (!r.done) S.spires.glow(r.i, 0.75 + 2.4 * Math.exp(-e * 3), Math.min(1.2, e / 0.12));
    }

    // particles follow the head
    const mv = S.motes, sn = S.snow;
    mv.material.opacity = 0.85 * (1 - k); sn.material.opacity = 0.8 * k;
    const pa = mv.geometry.attributes.position.array, sd = mv.userData.seed;
    for (let i = 0; i < sd.length; i++) {
      const s = sd[i];
      const x = ((s * 97.3 + t * (0.2 + s * 0.3)) % 2) - 1, y = ((s * 13.7 + t * 0.08 * (s - 0.5)) % 1);
      pa[i * 3] = head.x + x * 26 + Math.sin(t * 0.3 + s * 50) * 2;
      pa[i * 3 + 1] = -1 + y * 16;
      pa[i * 3 + 2] = head.z + (((s * 51.1) % 2) - 1) * 26;
    }
    mv.geometry.attributes.position.needsUpdate = true;
    const pb = sn.geometry.attributes.position.array, sd2 = sn.userData.seed;
    for (let i = 0; i < sd2.length; i++) {
      const s = sd2[i];
      pb[i * 3] = head.x + (((s * 77.7 + t * 0.03) % 2) - 1) * 40 + Math.sin(t * 0.7 + s * 30) * 1.5;
      pb[i * 3 + 1] = 22 - ((s * 40 + t * (1.2 + s)) % 26);
      pb[i * 3 + 2] = head.z + (((s * 33.3) % 2) - 1) * 40;
    }
    sn.geometry.attributes.position.needsUpdate = true;
  },

  camera(ctx, beat) {
    // Camera rule (docs/handoff.md "镜头角度规则"): top-down from behind the line head, looking
    // down 40-42 degrees at the head, for everything except the 4.5-beat straight before crown 1.
    // yaw: horizontal look direction in degrees from +X toward +Z (45 = along the staircase);
    // pitch: degrees the view centre sits above the line head; height/distance from the head.
    const cave = { height: 8.5, pitch: 8, yaw: 45, distance: 10, fov: 62 };    // 40.4 deg at the head
    const field = { height: 12, pitch: 9, yaw: 45, distance: 14.3, fov: 60 };  // 40.0 deg; the aurora curtains sit in the fog at the top
    const side = { height: 7.5, pitch: 15, yaw: -45, distance: 15, fov: 58 };  // special: side view above the terrain, tilted up at the curtains
    const mix = (a, b, t) => ({ height: lerp(a.height, b.height, t), pitch: lerp(a.pitch, b.pitch, t), yaw: lerp(a.yaw, b.yaw, t), distance: lerp(a.distance, b.distance, t), fov: lerp(a.fov, b.fov, t) });
    if (beat < 111.5) return cave;
    if (beat < 123.5) return mix(cave, field, easeInOut(clamp((beat - 111.5) / 1.5, 0, 1)));   // exit: pull up and back, still top-down
    // runway: no tap from 123.5 to 128 -> side view, back to top-down by beat 127 (1 beat before the next tap)
    if (beat < 125.5) return mix(field, side, easeInOut(clamp((beat - 123.6) / 1.2, 0, 1)));
    return mix(side, field, easeInOut(clamp((beat - 125.6) / 1.3, 0, 1)));
  },

  dispose(ctx) {
    if (!S) return;
    ctx.scene.remove(S.group);
    S.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
    if (ctx.scene.fog === S.fog) ctx.scene.fog = S.prevFog || null;
    S = null;
  },
};
