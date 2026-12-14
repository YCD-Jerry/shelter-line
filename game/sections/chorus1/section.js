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

// ---------- the aurora sky (a dome that follows the camera) ----------
const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
uniform float uTime, uInt, uSweep, uSweepAmp, uShake, uHue, uSeen;
uniform vec3 uF, uR, uZen, uHor;
varying vec3 vDir;
float h1(float n){ return fract(sin(n) * 43758.5453); }
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
vec3 aurora(vec3 d){
  if (d.y < 0.015) return vec3(0.0);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 20; i++) {
    float a = (float(i) + 0.5) / 20.0;
    float H = mix(95.0, 430.0, a);
    float t = H / d.y;
    vec2 q = vec2(dot(d.xz, uR.xz), dot(d.xz, uF.xz)) * t;
    float f = 0.0;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float c = 170.0 + fk * 165.0
        + (34.0 + uShake * 22.0) * sin(q.x * (0.006 + fk * 0.002) + uTime * (0.17 + fk * 0.05) + fk * 2.1)
        + 16.0 * sin(q.x * 0.017 - uTime * 0.31 + fk)
        + 26.0 * n1(q.x * 0.004 + uTime * 0.05 + fk * 7.0);
      float w = 10.0 + fk * 5.0 + a * 26.0;
      float dist = q.y - c;
      float band = exp(-dist * dist / (w * w));
      float rays = 0.5 + 0.5 * sin(q.x * 0.22 + 5.0 * n1(q.x * 0.03 + fk * 3.0 + uTime * 0.4));
      f += band * mix(0.45, 1.0, rays) * (1.0 - fk * 0.22);
    }
    float prof = smoothstep(0.0, 0.07, a) * exp(-a * 2.4);
    vec3 col = mix(vec3(0.22, 1.0, 0.58), vec3(0.4, 0.92, 1.0), smoothstep(0.12, 0.55, a) * (0.5 + 0.5 * uHue));
    col = mix(col, vec3(0.72, 0.5, 1.0), smoothstep(0.55, 1.0, a) * 0.55);
    col = mix(col, vec3(0.85, 1.0, 0.95), uHue * 0.25 * (1.0 - a));
    float sw = 1.0 + uSweepAmp * exp(-pow((a - (1.05 - 1.15 * uSweep)) * 4.5, 2.0));
    acc += col * f * prof * sw;
  }
  return acc * uInt * 0.16;
}
void main(){
  vec3 d = normalize(vDir);
  float e = max(d.y, 0.0);
  vec3 col = mix(uHor, uZen, pow(e, 0.45));
  vec3 g = floor(d * 380.0);
  float s = step(0.9975, h3(g)) * (0.6 + 0.4 * sin(uTime * 2.0 + h3(g + 1.0) * 40.0)) * smoothstep(0.02, 0.2, e);
  col += vec3(0.8, 0.9, 1.0) * s * 0.9 * uSeen;
  col += aurora(d) * uSeen;
  col += vec3(0.05, 0.25, 0.18) * exp(-e * 9.0) * uInt * 0.35 * uSeen;
  if (d.y < 0.0) col = mix(uHor, uHor * 0.4, clamp(-d.y * 6.0, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}`;

// ---------- section ----------
export default {
  id: 'chorus1', bars: [25, 32], scene: 'aurora',
  assets: {
    icicles: 'art/models/icecave_icicles.glb',
    crystal: 'art/models/icecave_crystal.glb',
    vault: 'art/models/icecave_vault.glb',
    mouth: 'art/models/icecave_mouth.glb',
    spire: 'art/models/aurora_spire.glb',
    land: 'art/models/aurora_land.glb',
  },
  road: 'steps',
  palette: { sky: '#04070d', fog: '#04070d', key: '#7fd8f0', road: '#a9dcee', roadGlow: '#5fd8f0' },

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
      rock: glowMat(T, { color: 0x1a2436, rough: 0.9, side: T.DoubleSide }),
      frost: glowMat(T, { color: 0x34486a, rough: 0.7, side: T.DoubleSide }),
      ice: glowMat(T, { color: 0x3d7f9c, emissive: 0x06202c, glow: 0x6fe6ff, h0: -9.3, h1: 0.6, rough: 0.25 }),
      icecap: glowMat(T, { color: 0x121a28, rough: 0.9 }),
      crystal: glowMat(T, { color: 0x3a86a8, emissive: 0x0a3446, glow: 0x5ff0ff, h0: -0.3, h1: 5.0, rough: 0.2 }),
      spire: glowMat(T, { color: 0x8fc8da, emissive: 0x0a1c26, glow: 0x9fffd8, h0: 0, h1: 7.0, rough: 0.3 }),
      spireSnow: glowMat(T, { color: 0x8aa2c4, rough: 1 }),
      snow: glowMat(T, { color: 0x6f86aa, rough: 1 }),
      snowShade: glowMat(T, { color: 0x4f6488, rough: 1 }),
      mountain: glowMat(T, { color: 0x283a5c, rough: 1 }),
    };
    M.mouthRock = M.rock; M.mouthIce = glowMat(T, { color: 0x4a8aa8, emissive: 0x0b2a38, glow: 0x7fffd0, h0: -9, h1: 1, rough: 0.3, side: T.DoubleSide });

    // --- cave shell: one vault segment stretched over the cave part, a wall with an opening at each end ---
    const len = uOut - uIn + 4;
    const vault = new Kit(T, group, ctx.assets.vault, { pal_cave_rock: M.rock, pal_cave_frost: M.frost, default: M.rock }, 1);
    vault.add(at((uIn + uOut) / 2, wC), -Math.PI / 4, new T.Vector3(len / 100, 0.6, 1.05), 0, 0);
    const mouth = new Kit(T, group, ctx.assets.mouth, { pal_cave_rock: M.rock, pal_ice: M.mouthIce, default: M.rock }, 2);
    mouth.add(at(uIn - 1, wC), -Math.PI / 4, new T.Vector3(1, 0.6, 1.05), 0.0, 1.2);
    const mouthOut = mouth.add(at(uOut + 1, wC), -Math.PI / 4 + Math.PI, new T.Vector3(1, 0.6, 1.05), 0.25, 1.2);

    // --- the snowfield (also the cave floor), 3 m under the steps ---
    const pmid = P(120);
    const land = new Kit(T, group, ctx.assets.land, { pal_snow: M.snow, pal_snow_shade: M.snowShade, pal_mountain: M.mountain, default: M.snow }, 1);
    land.add(new T.Vector3(pmid.x, -3.2, pmid.z), 0.3, new T.Vector3(1, 0.5, 1), 0, 0);

    // --- icicles: background clusters over the whole vault, plus dedicated ones above every cave corner ---
    const roofY = w => { const y = (w - wC) / 1.05; const c = clamp(-y / 60, -1, 1); return (-42 + 74 * Math.pow(Math.sqrt(1 - c * c), 0.55)) * 0.6; };
    const ice = new Kit(T, group, ctx.assets.icicles, { pal_ice: M.ice, pal_cave_rock: M.icecap, default: M.ice }, 260);
    for (let k = 0, tries = 0; k < 170 && tries < 4000; tries++) {
      const u = lerp(uIn + 2, uOut - 2, R()), w = wC + (R() * 2 - 1) * 52;
      const p = at(u, w); const d = distPath(p.x, p.z);
      const s = lerp(0.9, 1.7, R()), top = roofY(w) + 0.5, tip = top - 9.3 * s;
      if (d < 4.5 && tip < 4.5) continue;
      if (d < 1.6) continue;
      if (tip < -1.5) continue;
      p.y = top; ice.add(p, R() * 6.28, new T.Vector3(s, s, s), lerp(0.05, 0.22, R()), 1.2); k++;
    }
    const tapIce = new Map();   // corner beat -> [instance]
    const crystals = new Kit(T, group, ctx.assets.crystal, { pal_crystal: M.crystal, default: M.crystal }, 140);
    const growC = new Map();     // corner beat -> crystal instance (big taps)
    const isBig = (b, prev) => b === B0 || Math.abs(b % 4) < 1e-3 || b - prev >= 1 - 1e-3;
    let prev = prevBeat;
    S = { T, ctx, group, P, corners, M, vault, mouth, mouthOut, land, ice, crystals, tapIce, growC, U, Wv, F, wC, uIn, uOut, at,
          big: new Map(), used: new Set(), anims: [], time: 0, beat: B0 - 4, lit: 0 };
    for (const c of corners) {
      const big = isBig(c.beat, prev); prev = c.beat; S.big.set(c.beat, big);
      if (c.beat >= EXIT) continue;
      const list = [];
      const n = big ? 4 : 1;
      for (let j = 0; j < n; j++) {
        const side = (j % 2 ? 1 : -1) * (j === 0 && !big ? (c.beat * 7 % 2 > 1 ? 1 : -1) : 1);
        const w = wOf(c.x, c.z) + side * lerp(2.6, 5.5, R()) + (j > 1 ? side * 3 : 0);
        const u = uOf(c.x, c.z) + lerp(-1.5, 3.5, R());
        const p = at(u, w); const s = lerp(1.0, 1.35, R()); const top = roofY(w) + 0.5;
        const sc = Math.min(s, (top - 4.2) / 9.3);
        p.y = top; list.push(ice.add(p, R() * 6.28, new T.Vector3(sc, sc, sc), 0.02, 0));
      }
      tapIce.set(c.beat, list);
      if (big) {
        const side = R() < 0.5 ? -1 : 1;
        const p = at(uOf(c.x, c.z) + 3, wOf(c.x, c.z) + side * 6.5, -3.6);
        if (distPath(p.x, p.z) > 4.5) growC.set(c.beat, crystals.add(p, R() * 6.28, new T.Vector3(0.001, 0.001, 0.001), 0.6, 1.2));
        S.crystalScale = 2.3;
      }
    }
    // background crystals growing from the cave floor
    for (let k = 0, tries = 0; k < 90 && tries < 3000; tries++) {
      const u = lerp(uIn + 1, uOut + 6, R()), w = wC + (R() * 2 - 1) * 50;
      const p = at(u, w, -3.6); const s = lerp(1.1, 3.2, R()); const d = distPath(p.x, p.z);
      if (d < 3 + s * 1.2) continue;
      crystals.add(p, R() * 6.28, new T.Vector3(s, s * lerp(0.8, 1.3, R()), s), lerp(0.2, 0.55, R()), 1.2); k++;
    }

    // --- spires: a runway lit by the snare roll, plus one that rises at every aurora corner ---
    const spires = new Kit(T, group, ctx.assets.spire, { pal_spire_ice: M.spire, pal_snow: M.spireSnow, default: M.spire }, 180);
    const runway = [];
    for (let b = EXIT + 0.25; b < B1 - 1e-6; b += (b >= 125 - 1e-6 && b < 127.5 - 1e-6) ? 0.125 : 0.25) {
      const p = P(b);
      const off = (b >= 125 && b < 127.5) ? 2.5 : 2.9;
      const q = p.clone().addScaledVector(F, off * 1.25);
      // keep the spire on the far side of its own segment, clear of the road
      const dir = path.dirAt ? path.dirAt(b) : null;
      if (dir === 'A') q.set(p.x, 0, p.z - off); else if (dir === 'B') q.set(p.x + off, 0, p.z);
      if (distPath(q.x, q.z) < 1.95) continue;
      const s = lerp(1.15, 1.45, R()) * (b >= 124 ? 1.15 : 1);
      q.y = -3.2;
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
        const s = big ? lerp(1.7, 2.1, R()) * (j === 1 ? 1.25 : 1) : lerp(1.45, 1.7, R());
        q.y = -12;
        const i = spires.add(q, R() * 6.28, new T.Vector3(s, s, s), 0.02, 0);
        list.push({ i, y: -3.2, q: q.clone(), s, rot: spires.base[i].rotY });
      }
      tapSpire.set(c.beat, list);
    }
    // a far ring of big dark spires and crystals on the snowfield, to give the sky a foreground
    for (let k = 0; k < 26; k++) {
      const u = lerp(uOut - 10, uOf(pmid.x, pmid.z) + 120, R()), w = wOf(pmid.x, pmid.z) - lerp(30, 140, R());
      const p = at(u, w, -3.4); if (distPath(p.x, p.z) < 12) continue;
      const s = lerp(2.2, 5.0, R());
      if (k % 3) crystals.add(p, R() * 6.28, new T.Vector3(s, s, s), 0.25, 1.2);
      else spires.add(p, R() * 6.28, new T.Vector3(s, s, s), 0.18, 1.2);
    }
    Object.assign(S, { spires, runway, tapSpire });

    // --- sky dome ---
    const skyU = {
      uTime: { value: 0 }, uInt: { value: 0.45 }, uSweep: { value: 1 }, uSweepAmp: { value: 0 }, uShake: { value: 0 },
      uHue: { value: 0 }, uSeen: { value: 1 }, uF: { value: F.clone() }, uR: { value: U.clone() },
      uZen: { value: new T.Color('#040a1c') }, uHor: { value: new T.Color('#0d2048') },
    };
    const sky = new T.Mesh(new T.SphereGeometry(1500, 32, 16),
      new T.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false }));
    sky.renderOrder = -10; sky.frustumCulled = false; sky.visible = false;
    group.add(sky);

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
    const headL = new T.PointLight(0x6fe6ff, 0, 34, 1.4);
    const flashL = new T.PointLight(0x9ff6ff, 0, 26, 1.6);
    const mouthL = new T.PointLight(0x6fffc0, 0, 70, 1.2); mouthL.position.copy(at(uOut + 4, wC, 8));
    const moon = new T.HemisphereLight(0x3f9f88, 0x0a1430, 0);
    group.add(warm, warm.target, headL, flashL, mouthL, moon);

    const fog = new T.FogExp2(new T.Color('#03060c'), 0.02);
    Object.assign(S, { sky, skyU, motes, snow, warm, headL, flashL, mouthL, moon, fog, prevFog: ctx.scene.fog, prevBg: ctx.scene.background });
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
      S.fog.color.set('#03060c').lerp(new T.Color('#0c1d44'), k);
      S.fog.density = Math.exp(lerp(Math.log(0.02), Math.log(0.0019), k));
      scene.background = S.fog.color;
    }
    S.sky.visible = beat > B0 + 1;
    S.warm.intensity = 2.2 * warmK * (beat > B0 - 2 ? 1 : 0);
    S.headL.position.set(head.x, 5, head.z);
    S.headL.intensity = (1 - k) * Math.min(26, 6 + S.lit * 1.1);
    S.mouthL.intensity = 40 * sstep(B0 + 6, EXIT, beat) * (1 - sstep(EXIT + 2, EXIT + 6, beat));
    S.moon.intensity = 1.3 * k;
    if (ctx.lights) {
      if (ctx.lights.hemi) { ctx.lights.hemi.color.set('#1b3048').lerp(new T.Color('#3a9a86'), k); ctx.lights.hemi.groundColor.set('#05070c').lerp(new T.Color('#0b1838'), k); ctx.lights.hemi.intensity = lerp(0.35, 0.7, k); }
      if (ctx.lights.key) { ctx.lights.key.color.set('#7fd8f0').lerp(new T.Color('#9fffe0'), k); ctx.lights.key.intensity = lerp(0.15, 0.9, k); }
    }
    S.mouth.glow(S.mouthOut, 0.25 + 1.6 * sstep(B0 + 8, EXIT, beat), 1.2);

    // sky: aurora wakes at the exit (memory point), then shakes on taps
    const u = S.skyU;
    u.uTime.value = t;
    const reveal = sstep(EXIT - 0.5, EXIT + 1.2, beat);
    u.uInt.value = lerp(0.55, 1.5, reveal) * (beat >= B1 ? 1 + 0.8 * Math.exp(-(beat - B1) * 3) : 1);
    u.uHue.value = lerp(u.uHue.value, beat >= 120 ? 1 : 0, Math.min(1, dt * 2));
    u.uZen.value.set('#020408').lerp(new T.Color('#040a1c'), k);
    u.uHor.value.set('#03060c').lerp(new T.Color('#0d2048'), k);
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
        S.spires.glow(sp.i, 0.8 + (a.peak - 0.8) * Math.exp(-e * 2.5), Math.min(1.2, e / 0.25));
        if (e < 3) keep.push(a);
      } else if (a.kind === 'sky') {
        const p = clamp(e / 0.55, 0, 1);
        if (p < 1) { sweep = Math.min(sweep, p); amp = Math.max(amp, a.amp * (1 - p * 0.6)); }
        shake = Math.max(shake, a.shake * Math.exp(-e * 3));
        if (e < 1.5) keep.push(a);
      }
    }
    S.anims = keep;
    u.uSweep.value = sweep; u.uSweepAmp.value = amp; u.uShake.value = shake;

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

    // the sky follows the camera
    if (ctx.camera) S.sky.position.copy(ctx.camera.position); else S.sky.position.set(head.x, 0, head.z);
  },

  camera(ctx, beat) {
    // yaw: horizontal look direction in degrees from +X toward +Z (45 = along the staircase,
    // -45 = side view towards the aurora); pitch: degrees the view centre sits above the line head.
    const chase = { height: 1.7, pitch: 9, yaw: 45, distance: 11, fov: 62 };
    if (beat < 100) return { ...chase, height: lerp(2.4, 1.7, sstep(B0 - 1, 100, beat)) };
    if (beat < 104) return { ...chase, height: 1.4, pitch: 11, distance: 10 };
    if (beat < 108) { const s = sstep(104, 105.5, beat) * (1 - sstep(107, 108.5, beat)); return { ...chase, height: 1.6, pitch: 10, yaw: 45 + 25 * s, distance: 10.5 }; }
    if (beat < EXIT) return { ...chase, height: 1.5, pitch: 8, distance: lerp(10.5, 9, sstep(108, EXIT, beat)) };
    const side = { height: 0.6, pitch: 8.5, yaw: -45, distance: 16, fov: 58 };
    if (beat < EXIT + 2) {
      const p = easeInOut(clamp((beat - EXIT) / 1.6, 0, 1));
      return { height: lerp(1.5, side.height, p), pitch: lerp(8, side.pitch + 3, p), yaw: lerp(45, -45, p), distance: lerp(9, side.distance, p), fov: lerp(62, side.fov, p) };
    }
    if (beat < 116) return { ...side, pitch: lerp(side.pitch + 3, side.pitch, sstep(EXIT + 2, 116, beat)) };
    if (beat < 124) return side;
    const p = sstep(123.5, 128, beat);
    return { ...side, distance: lerp(16, 21, p), pitch: lerp(8.5, 11, p), height: lerp(0.6, 1.1, p) };
  },

  dispose(ctx) {
    if (!S) return;
    ctx.scene.remove(S.group);
    S.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
    if (ctx.scene.fog === S.fog) ctx.scene.fog = S.prevFog || null;
    S = null;
  },
};
