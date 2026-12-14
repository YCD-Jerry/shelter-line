// The intro set (docs/storyboard/intro.html): the glass-dome bedroom, built in real time from
// art/models/wake_*.glb plus a few code-made pieces, and every tap's response.
// Night (bars 1-4) answers taps with light; morning (bars 5-8) with things growing and popping up.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { at } from '../slice/core.js';

const MODELS = '../../art/models/';
export const FLOOR = -13.1;            // floor top; the bed's blanket top is at -0.5, the line walks at y 0 there
export const STEP_H = 2.9;
export const BED_EDGE_BEAT = 16.26;    // the line leaves the bed here (bar 5) and drops to the floor
export const DOME_C = new THREE.Vector2(55, 40);
export const DOME_R = 99;
const H = Math.SQRT1_2;
const U = new THREE.Vector3(H, 0, H);   // along the stairs (screen up in the old top view)
const W = new THREE.Vector3(-H, 0, H);  // lateral (+ = B side)

// ---------------------------------------------------------------- tiny tween engine (real time)
const tweens = [];
export function tween(dur, fn, delay = 0) { tweens.push({ t: -delay, dur, fn }); }
export function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt;
    if (tw.t < 0) continue;
    const k = Math.min(1, tw.t / tw.dur); tw.fn(k);
    if (k >= 1) tweens.splice(i, 1);
  }
}
export function clearTweens() { tweens.length = 0; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = {
  out: k => 1 - Math.pow(1 - k, 3),
  inOut: k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  back: k => { const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  // overshoot and settle: a landing with a bit of bounce
  bounce: k => 1 - Math.exp(-6 * k) * Math.cos(11 * k),
  pulse: k => Math.sin(Math.PI * k),
};
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ---------------------------------------------------------------- textures made in code (no downloads)
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}
const glowTex = canvasTex(64, 64, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
glowTex.colorSpace = THREE.NoColorSpace;
function plankTex() {
  return canvasTex(512, 512, (g, w, h) => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 200;
      while (x < w) {
        const L = 160 + rnd() * 220, v = 0.9 + rnd() * 0.1;
        g.fillStyle = `rgb(${Math.round(236 * v)},${Math.round(228 * v)},${Math.round(232 * v)})`;
        g.fillRect(x, r * rh, L - 3, rh - 3);
        x += L;
      }
    }
  }, [14, 14]);
}

// ---------------------------------------------------------------- glb loading and material tuning
const loader = new GLTFLoader();
const cache = new Map();
async function glb(name) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(MODELS + name + '.glb').then(g => g.scene));
  return (await cache.get(name)).clone(true);
}
function tune(root, { shadow = true, own = false } = {}) {
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = shadow; o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map(m0 => {
      const m = own ? m0.clone() : m0;
      const n = m.name || '';
      m.flatShading = false;
      if (n.includes('brass')) { m.metalness = 1; m.roughness = 0.28; }
      else if (n.includes('iron')) { m.metalness = 0.5; m.roughness = 0.45; }
      else if (n.includes('glass')) { m.transparent = true; m.opacity = 0.45; m.roughness = 0.08; m.depthWrite = false; }
      else { m.metalness = 0; m.roughness = Math.max(m.roughness ?? 0.8, 0.7); }
      return m;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  return root;
}
function findMat(root, key) {
  let found = null;
  root.traverse(o => { if (o.isMesh && !found) { const ms = Array.isArray(o.material) ? o.material : [o.material]; found = ms.find(m => (m.name || '').includes(key)) || null; } });
  return found;
}

// ---------------------------------------------------------------- the world
export class World {
  constructor(scene, road, chart) {
    this.scene = scene; this.road = road; this.chart = chart;
    this.dawn = 0; this.time = 0;
    this.corners = road.pts;          // chart corners: [{beat,x,z}]
    this.root = new THREE.Group(); scene.add(this.root);
    this.reactive = [];               // per tap index: response function
  }
  cornerAt(beat) { const [x, z] = at(this.road.pts, beat); return new THREE.Vector3(x, 0, z); }
  // Point beside the road near a corner: `along` metres along the stairs, `side` metres laterally,
  // pushed further out until it is at least `clear` metres from every road segment.
  beside(beat, along, side, clear = 4) {
    const p = this.cornerAt(beat).addScaledVector(U, along).addScaledVector(W, side);
    for (let i = 0; i < 30 && this.roadDist(p.x, p.z) < clear; i++) p.addScaledVector(W, Math.sign(side || 1) * 1.5);
    return p;
  }
  roadDist(x, z) {
    let best = 1e9;
    for (const r of this.road.rects) {
      const dx = Math.max(r.x0 - x, 0, x - r.x1), dz = Math.max(r.z0 - z, 0, z - r.z1);
      best = Math.min(best, Math.hypot(dx, dz));
    }
    return best;
  }

  async build(progress) {
    const jobs = ['wake_bed', 'wake_dome', 'wake_pendant', 'wake_pillow_heart', 'wake_tablet', 'wake_glowstar', 'wake_flowerpot',
      'wake_sofa', 'wake_drawers', 'wake_step', 'wake_rug', 'wake_bookcase', 'wake_nightstand', 'wake_plant', 'wake_box'];
    let done = 0;
    await Promise.all(jobs.map(n => glb(n).then(() => progress(++done / jobs.length))));
    this.buildSky(); this.buildIsland(); this.buildFloor(); this.buildDome();
    await this.buildBed(); await this.buildDomeStuff(); await this.buildLamps();
    await this.buildMorning(); this.buildParticles(); this.buildLights();
  }

  // ---------- sky, clouds, island
  buildSky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uDawn: { value: 0 }, uSun: { value: new THREE.Vector3(0.3, 0.1, -1).normalize() }, uTime: { value: 0 } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform float uDawn, uTime; uniform vec3 uSun; varying vec3 vDir;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
        void main(){
          float y = vDir.y;
          vec3 nTop = vec3(0.02, 0.02, 0.07), nHor = vec3(0.12, 0.08, 0.22);
          vec3 dTop = vec3(0.45, 0.72, 0.95), dHor = vec3(1.25, 1.05, 1.0);
          float g = pow(clamp(1.0 - max(y, 0.0), 0.0, 1.0), 3.0);
          vec3 night = mix(nTop, nHor, g); vec3 day = mix(dTop, dHor, g);
          // stars
          vec3 q = floor(vDir * 380.0); float s = step(0.9965, h(q)) * smoothstep(0.0, 0.25, y);
          night += vec3(s) * (0.6 + 0.4 * sin(uTime * 2.0 + h(q + 3.0) * 30.0)) * 1.4;
          // the sweep of dawn comes from the sun side
          float sweep = clamp(uDawn * 2.2 - (1.0 - dot(vDir, uSun)) * 0.6, 0.0, 1.0);
          vec3 c = mix(night, day, sweep);
          float sd = max(dot(vDir, uSun), 0.0);
          c += vec3(1.0, 0.75, 0.55) * (pow(sd, 900.0) * 30.0 + pow(sd, 12.0) * 0.5) * uDawn;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 16), m);
    this.sky.frustumCulled = false; this.sky.renderOrder = -100;
    this.scene.add(this.sky);
    const cm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uDawn: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vP; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; vD = length(w.xz - vec2(55.0,40.0));
        gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uDawn, uTime; varying vec2 vP; varying float vD;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
        void main(){
          vec2 p = vP * 0.006 + vec2(uTime * 0.004, uTime * 0.002);
          float c = smoothstep(0.38, 0.75, fbm(p) * 0.8 + fbm(p * 2.7 + 4.0) * 0.35);
          vec3 night = mix(vec3(0.05, 0.05, 0.13), vec3(0.22, 0.2, 0.38), c);
          vec3 day = mix(vec3(0.75, 0.82, 0.95), vec3(1.25, 1.18, 1.22), c);
          float fade = 1.0 - smoothstep(900.0, 2200.0, vD);
          gl_FragColor = vec4(mix(night, day, uDawn), (0.55 + 0.45 * c) * fade);
        }`,
    });
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), cm);
    this.clouds.position.y = FLOOR - 230;
    this.scene.add(this.clouds);
  }
  buildIsland() {
    const g = new THREE.ConeGeometry(DOME_R + 6, 190, 40, 8);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i); const a = Math.atan2(pos.getZ(i), pos.getX(i));
      const k = 1 + 0.07 * Math.sin(a * 5 + y * 0.05) + 0.04 * Math.sin(a * 13 - y * 0.1);
      if (y < 94) { pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
    }
    g.computeVertexNormals();
    const isl = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xb7aab4, roughness: 0.95, flatShading: true }));
    isl.rotation.x = Math.PI; isl.position.set(DOME_C.x, FLOOR - 4 - 95, DOME_C.y);
    this.scene.add(isl);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(DOME_R + 2.5, DOME_R + 2.5, 4, 96),
      new THREE.MeshStandardMaterial({ color: 0xf7f1f3, roughness: 0.35 }));
    drum.position.set(DOME_C.x, FLOOR - 2.05, DOME_C.y); drum.receiveShadow = true;
    this.scene.add(drum);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(DOME_R + 1.6, 0.6, 8, 160),
      new THREE.MeshStandardMaterial({ color: 0xe8c27e, metalness: 1, roughness: 0.3 }));
    rail.rotation.x = Math.PI / 2; rail.position.set(DOME_C.x, FLOOR + 0.4, DOME_C.y);
    this.scene.add(rail);
  }
  buildFloor() {
    const m = new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.55, color: 0xffffff });
    const f = new THREE.Mesh(new THREE.CircleGeometry(DOME_R + 0.5, 96).rotateX(-Math.PI / 2), m);
    f.position.set(DOME_C.x, FLOOR, DOME_C.y); f.receiveShadow = true;
    this.scene.add(f); this.floorMat = m;
  }
  buildDome() {
    const gm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.BackSide,
      uniforms: { uDawn: { value: 0 }, uSun: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() } },
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uDawn; uniform vec3 uSun, uCam; varying vec3 vW; varying vec3 vN;
        void main(){ vec3 v = normalize(vW - uCam); float f = pow(1.0 - abs(dot(v, vN)), 3.0);
          vec3 dir = normalize(vW - vec3(55.0, -13.1, 40.0));
          float sweep = clamp(uDawn * 2.4 - (1.0 - dot(dir, uSun)) * 0.7, 0.0, 1.0);
          vec3 night = vec3(0.12, 0.1, 0.3), day = vec3(0.85, 0.97, 1.05);
          gl_FragColor = vec4(mix(night, day, sweep), 0.05 + 0.4 * f); }`,
    });
    this.glass = new THREE.Mesh(new THREE.SphereGeometry(DOME_R - 0.6, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), gm);
    this.glass.position.set(DOME_C.x, FLOOR, DOME_C.y); this.glass.renderOrder = 5;
    this.scene.add(this.glass);
  }

  // ---------- bed, pillows, tablet (bars 1-4 are walked on the blanket)
  async buildBed() {
    const bed = tune(await glb('wake_bed'));
    bed.rotation.y = Math.PI / 2;             // the foot of the bed toward +x, where the line goes
    bed.scale.set(3.1, 2.0, 4.1);
    bed.position.set(25, FLOOR, 18);
    this.scene.add(bed);
    const sheet = findMat(bed, 'bed_pink'); if (sheet) sheet.color.set(0xf4b6c8);
    const heart = await glb('wake_pillow_heart');
    this.pillows = [];
    [[-19, 4, 0.35], [-18, 9, -0.25], [-16, 20, 0.15], [-8, 14, 1.2]].forEach(([x, z, r], i) => {
      const p = tune(heart.clone(true)); p.scale.setScalar(i === 3 ? 2.6 : 3.4);
      p.position.set(x, FLOOR + 5.7 * 2.0, z); p.rotation.set(i === 3 ? 0 : -1.05, Math.PI / 2 + r, 0);
      this.scene.add(p); this.pillows.push(p);
    });
    const tab = tune(await glb('wake_tablet'), { own: true });
    tab.scale.setScalar(3.2); tab.rotation.y = 0.12;
    tab.position.set(-14.4, FLOOR + 5.7 * 2.0 + 0.1, 0.6);
    this.scene.add(tab);
    this.screenMat = findMat(tab, 'screen');
    if (this.screenMat) { this.screenMat.emissive = new THREE.Color(0x8fd8ff); this.screenMat.emissiveIntensity = 0.2; }
    this.tabletLight = new THREE.PointLight(0x9fdcff, 0, 40, 2);
    this.tabletLight.position.set(-14.4, 1.5, 0.6); this.scene.add(this.tabletLight);
  }

  // ---------- dome frame, glow stars, ribs
  async buildDomeStuff() {
    const dome = tune(await glb('wake_dome'), { shadow: true, own: true });
    const k = DOME_R / 60.6;
    dome.scale.setScalar(k); dome.position.set(DOME_C.x, FLOOR, DOME_C.y);
    this.scene.add(dome);
    this.frameMat = findMat(dome, 'frame');
    if (this.frameMat) this.frameMat.emissive = new THREE.Color(0x9fb8ff);
    // Glow-in-the-dark stars on the glass, mostly on the half the line walks toward.
    const starProto = await glb('wake_glowstar');
    this.stars = [];
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const fwd = Math.atan2(U.z, U.x);
    for (let i = 0; i < 44; i++) {
      const az = fwd + (rnd() - 0.5) * 2.4, el = 0.35 + rnd() * 0.95;
      const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      const st = starProto.clone(true);
      st.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshStandardMaterial({ color: 0xd8f0a0, emissive: 0xeaffb0, emissiveIntensity: 0.15, roughness: 0.6 }); } });
      st.position.set(DOME_C.x, FLOOR, DOME_C.y).addScaledVector(dir, DOME_R - 1.2);
      st.lookAt(DOME_C.x, FLOOR, DOME_C.y); st.rotateZ(rnd() * 6.28);
      const sc = 4 + rnd() * 3; st.scale.setScalar(sc);
      const mesh = st.getObjectByProperty('isMesh', true) || st.children[0];
      this.scene.add(st);
      this.stars.push({ obj: st, mat: mesh.material, base: sc, lit: 0, boost: 0, dir, phase: rnd() * 6.28 });
    }
    // Order: the stars the camera sees first get lit first (closest to the view ahead and up).
    const view = new THREE.Vector3().copy(U).multiplyScalar(0.8).add(new THREE.Vector3(0, 0.6, 0)).normalize();
    this.starOrder = [...this.stars].sort((a, b) => b.dir.dot(view) - a.dir.dot(view));
    this.nextStar = 0;
    // Four ribs (meridians) over the part of the dome ahead; each lights from the floor up.
    this.ribs = [];
    for (let i = 0; i < 4; i++) {
      const az = fwd + (i - 1.5) * 0.42;
      const pts = [];
      for (let j = 0; j <= 40; j++) {
        const el = j / 40 * Math.PI / 2 * 0.98;
        pts.push(new THREE.Vector3(DOME_C.x, FLOOR, DOME_C.y).add(new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(DOME_R - 1.6)));
      }
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uP: { value: 0 }, uI: { value: 0 } },
        vertexShader: `varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uP, uI; varying float vU;
          void main(){ float a = smoothstep(uP, uP - 0.08, vU) * uI; float head = exp(-pow((vU - uP) * 18.0, 2.0)) * uI * step(0.01, uP);
            gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * (a * 2.5 + head * 6.0), 1.0); }`,
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.9, 6), m);
      this.scene.add(tube);
      this.ribs.push({ tube, m, pts });
    }
    // Constellation lines between the stars the taps lit (shown in bar 4).
    this.constMat = new THREE.LineBasicMaterial({ color: new THREE.Color(2.2, 2.6, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.constLines = null;
  }

  // ---------- pendant lamps (bars 2 and 3)
  async buildLamps() {
    const proto = await glb('wake_pendant');
    this.lamps = [];
    for (const [beat, along, side] of [[4, 9, -11], [8, 9, 11]]) {
      const p = this.cornerAt(beat).addScaledVector(U, along).addScaledVector(W, side);
      const l = tune(proto.clone(true), { own: true });
      l.scale.setScalar(2.0); l.position.set(p.x, 5.5, p.z);
      this.scene.add(l);
      const glow = findMat(l, 'lamp_glow'), glass = findMat(l, 'pendant_glass');
      if (glow) { glow.emissive = new THREE.Color(0xffb060); glow.emissiveIntensity = 0.05; }
      if (glass) { glass.emissive = new THREE.Color(0xff9a40); glass.emissiveIntensity = 0.0; glass.opacity = 0.7; }
      const light = new THREE.PointLight(0xffb066, 0, 70, 1.6);
      light.position.set(p.x, 8.5, p.z); this.scene.add(light);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(3, 1.7, 0.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.position.set(p.x, 8.5, p.z); halo.scale.setScalar(10); this.scene.add(halo);
      // The warm light spreading on the blanket in rings.
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 64).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.position.set(p.x, -0.4, p.z); this.scene.add(ring);
      this.lamps.push({ l, glow, glass, light, halo, ring, on: 0 });
    }
  }

  // ---------- morning: flowerpots, sofa, drawers, steps, door, books
  async buildMorning() {
    const potProto = await glb('wake_flowerpot');
    this.pots = [];
    // One pot per bar for the pair taps (flower a, flower b) and the small tap (new leaf).
    for (const [beat, along, side] of [[17, 3, -8], [21, 3, -8], [25, 3, -8]]) {   // far side from the camera (+W)
      const p = this.beside(beat, along, side, 5);
      const pot = tune(potProto.clone(true), { own: true });
      pot.scale.setScalar(2.6); pot.position.set(p.x, FLOOR, p.z); pot.rotation.y = Math.random() * 6;
      this.scene.add(pot);
      const parts = {};
      for (const n of ['flower_a', 'flower_b', 'leaf_new']) { const o = pot.getObjectByName(n); if (o) { parts[n] = o; o.userData.s0 = o.scale.clone(); o.scale.setScalar(0.001); } }
      this.pots.push({ pot, parts });
    }
    // Pots, books and boxes lining the morning road ("the road is a pale plank between things").
    this.line = [];
    const extra = [];
    for (let b = 16.6; b < 27.8; b += 1.35) {
      for (const side of [-1, 1]) {
        const p = this.beside(b, 0, side * 7.5, 5.5);
        extra.push([p, side > 0 ? 0 : (b * 7 + 3) % 3]);   // camera side (+W): only low book stacks
      }
    }
    const books = new THREE.Group(); this.scene.add(books);
    const bookCols = [0xa9cdeb, 0xf7d58c, 0xc7b6e8, 0xf2a9a0, 0xbfe3c8, 0xfff1f5];
    let bi = 0;
    for (const [p, kind] of extra) {
      if (kind < 1.2) {            // a short stack of books
        let y = FLOOR;
        const n = 2 + (bi % 3);
        for (let k = 0; k < n; k++) {
          const t = 0.55 + ((bi + k) % 3) * 0.2;
          const m = new THREE.Mesh(new THREE.BoxGeometry(3 + (k % 2) * 0.6, t, 2.2), new THREE.MeshStandardMaterial({ color: bookCols[(bi + k) % 6], roughness: 0.7 }));
          m.position.set(p.x, y + t / 2, p.z); m.rotation.y = (bi * 1.3 + k * 0.4) % 6.28; m.castShadow = m.receiveShadow = true;
          books.add(m); y += t;
        }
        this.line.push({ obj: books.children[books.children.length - 1], wob: bi });
      } else {
        const pot = tune(potProto.clone(true)); pot.scale.setScalar(0.75 + (bi % 2) * 0.2);
        pot.position.set(p.x, FLOOR, p.z); pot.rotation.y = bi; this.scene.add(pot);
        this.line.push({ obj: pot, wob: bi });
      }
      bi++;
    }
    // Big furniture that pops up on the bar downbeats (bars 6 and 7).
    const sofa = tune(await glb('wake_sofa'), { own: true });
    const sp = this.beside(20, 6, -30, 16);
    sofa.scale.setScalar(2.4); sofa.position.set(sp.x, FLOOR - 30, sp.z);
    sofa.lookAt(this.cornerAt(20).x, FLOOR - 30, this.cornerAt(20).z);
    this.scene.add(sofa);
    const drawers = tune(await glb('wake_drawers'), { own: true });
    const dp = this.beside(24, 8, -26, 14);
    drawers.scale.setScalar(2.6); drawers.position.set(dp.x, FLOOR - 34, dp.z);
    drawers.lookAt(this.cornerAt(24).x, FLOOR - 34, this.cornerAt(24).z);
    this.scene.add(drawers);
    this.poppers = { 20: { obj: sofa, y: FLOOR }, 24: { obj: drawers, y: FLOOR } };
    // Static furniture around the morning half, all on the far sides.
    const add = async (name, beat, along, side, s, ry = 0) => {
      const o = tune(await glb(name)); const p = this.beside(beat, along, side, 10);
      o.scale.setScalar(s); o.position.set(p.x, FLOOR, p.z); o.rotation.y = ry; this.scene.add(o); return o;
    };
    await add('wake_bookcase', 19, 14, -34, 2.6, 0.8);
    await add('wake_plant', 23, 12, -30, 2.4);
    await add('wake_nightstand', 27, 4, -22, 2.6, -0.6);
    await add('wake_box', 22, 2, -18, 2.2, 0.3);
    await add('wake_box', 18, -4, -16, 1.8, 1.1);
    const rug = tune(await glb('wake_rug'), { shadow: false });
    const rp = this.cornerAt(18.5); rug.scale.set(3.4, 0.4, 3.4); rug.position.set(rp.x, FLOOR + 0.01, rp.z); this.scene.add(rug);
    // Bar 8: four steps up to the door, one per tap.
    const stepProto = await glb('wake_step');
    this.steps = [];
    const segs = this.road.rects;
    for (let k = 1; k <= 4; k++) {
      const b0 = 27 + k;           // the step under the segment that starts at beat 28 + (k - 1)
      const i = this.road.pts.findIndex(p => Math.abs(p.beat - b0) < 1e-6);
      const r = segs[i];
      const st = tune(stepProto.clone(true));
      const w = r.x1 - r.x0 + 1.2, d = r.z1 - r.z0 + 1.2, h = STEP_H * k;
      st.scale.set(w / 3.2, h / 0.9, d / 3.2);
      st.position.set((r.x0 + r.x1) / 2, FLOOR - h - 0.5, (r.z0 + r.z1) / 2);
      this.scene.add(st);
      this.steps.push({ st, h, up: 0 });
    }
    // The door: four glass panels in the dome wall where the road leaves.
    const exit = this.cornerAt(32.3);
    const dir = new THREE.Vector3(exit.x - DOME_C.x, 0, exit.z - DOME_C.y).normalize();
    const door = new THREE.Group();
    door.position.set(DOME_C.x, FLOOR, DOME_C.y).addScaledVector(dir, DOME_R - 0.8);
    door.lookAt(DOME_C.x, FLOOR, DOME_C.y); this.scene.add(door);
    this.doorPanels = [];
    const pm = new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.55 });
    const fm = new THREE.MeshStandardMaterial({ color: 0xfbf7f8, roughness: 0.4 });
    for (let k = 0; k < 4; k++) {
      const pivot = new THREE.Group(); const left = k % 2 === 0;
      pivot.position.set(left ? -7 : 7, (k < 2 ? 0 : 9.5), 0);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(7, 9.5, 0.3), pm); pane.position.set(left ? 3.5 : -3.5, 4.75, 0);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(7.4, 9.9, 0.25), fm); frame.position.copy(pane.position); frame.scale.set(1, 1, 0.5);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(pane.geometry), new THREE.LineBasicMaterial({ color: 0xffffff }));
      edge.position.copy(pane.position);
      pivot.add(pane, edge); door.add(pivot);
      this.doorPanels.push({ pivot, left });
    }
  }

  // ---------- particles: drifting dust everywhere, motes and dust puffs from taps
  buildParticles() {
    const n = 420, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (DOME_R - 4);
      pos[i * 3] = DOME_C.x + Math.cos(a) * r; pos[i * 3 + 1] = FLOOR + rnd() * 70; pos[i * 3 + 2] = DOME_C.y + Math.sin(a) * r; seed[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uDawn: { value: 0 }, uScale: { value: 400 } },
      vertexShader: `attribute float seed; uniform float uTime, uScale; varying float vA;
        void main(){ vec3 p = position; float t = uTime * 0.12 + seed * 50.0;
          p.x += sin(t) * 3.0; p.z += cos(t * 0.8) * 3.0;
          p.y = -13.1 + mod(position.y + 13.1 + uTime * (0.4 + seed * 0.6), 70.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          // motes right in front of the lens would be big blooming blobs: fade them out
          vA = (0.5 + 0.5 * sin(uTime * 1.7 + seed * 40.0)) * smoothstep(0.0, 4.0, p.y + 13.1) * smoothstep(8.0, 24.0, -mv.z);
          gl_PointSize = clamp(uScale * (0.12 + seed * 0.14) / -mv.z, 1.0, 7.0); }`,
      fragmentShader: `uniform float uDawn; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = exp(-d * d * 4.0) * vA; vec3 c = mix(vec3(1.0, 0.9, 0.7), vec3(1.0, 0.98, 0.94), uDawn);
        gl_FragColor = vec4(c * a * mix(1.6, 0.6, uDawn), 1.0); }`,   // under the day bloom threshold: 420 blooming motes read as haze
    }));
    this.dust.frustumCulled = false; this.scene.add(this.dust);
    this.sprites = [];
    for (let i = 0; i < 40; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.visible = false; this.scene.add(sp); this.sprites.push(sp);
    }
    this.spriteNext = 0;
    // Morning light shafts through the dome: soft-edged, and gone when the camera is near one or
    // sees it face-on, so overlapping shafts never add up to a white wall.
    this.shafts = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.ShaderMaterial({
        uniforms: { uOp: { value: 0 }, uCol: { value: new THREE.Color(1.0, 0.92, 0.78) } },
        vertexShader: 'varying vec2 vUv; varying float vD; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uOp; uniform vec3 uCol; varying vec2 vUv; varying float vD; varying float vF; void main(){ float a = pow(sin(3.14159 * vUv.x), 2.0) * smoothstep(0.0, 0.45, vUv.y) * smoothstep(18.0, 55.0, vD) * pow(1.0 - vF, 2.0); gl_FragColor = vec4(uCol * uOp * a, 1.0); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(9 + i * 3, 160), m);
      this.scene.add(pl); this.shafts.push({ pl, m, off: i });
    }
  }
  sprite() { const s = this.sprites[this.spriteNext++ % this.sprites.length]; s.visible = true; return s; }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0x3a3570, 0x1a1530, 0.6);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xb4c8ff, 0.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 400 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);
    this.moonDir = new THREE.Vector3(0.45, -0.75, 0.5).normalize();
    this.sunDir = new THREE.Vector3(-0.55, -0.32, 0.77).normalize();   // low morning sun from the side
  }

  // ---------------------------------------------------------------- responses to taps
  // i = index of the chart tap (0..32), beat = its chart beat.
  respond(i, beat) {
    const bar = Math.floor(beat / 4) + 1, pos = +(beat - (bar - 1) * 4).toFixed(3);
    const c = this.cornerAt(beat);
    if (beat === 0) return this.screenPulse();
    if (beat === 16) return this.sunrise();
    if (beat === 32) return this.doorBurst();
    if (bar === 4) return this.rib(Math.round(pos));
    if (bar === 8) return this.step(Math.round(pos));
    if (beat < 16) {
      if (pos === 0) return this.lightLamp(beat === 4 ? 0 : 1, c);
      if (pos === 1 || pos === 1.25) return this.lightStar(c);
      if (pos === 1.75) return this.mote(c);
    } else {
      if (pos === 0) return this.pop(beat, c);
      const pot = this.pots[bar - 5];
      if (pos === 1) return this.bloom(pot, 'flower_a', c);
      if (pos === 1.25) return this.bloom(pot, 'flower_b', c);
      if (pos === 1.75) return this.bloom(pot, 'leaf_new', c, true);
    }
  }
  flashAt(p, color, size, dur = 0.7, y = 0.6) {
    const s = this.sprite(); s.position.set(p.x, y, p.z); s.material.color.set(color);
    tween(dur, k => { s.scale.setScalar(size * (0.4 + 0.8 * ease.out(k))); s.material.opacity = (1 - k) * 0.9; if (k >= 1) s.visible = false; });
  }
  screenPulse() {
    if (this.screenMat) tween(0.9, k => { this.screenMat.emissiveIntensity = 1.2 + 3.5 * ease.pulse(Math.min(1, k * 2)) ; });
    this.tabletLight.intensity = 0;
    tween(1.2, k => { this.tabletLight.intensity = 60 + 260 * (1 - k); });
    this.flashAt(new THREE.Vector3(-14.4, 0, 0.6), new THREE.Color(1.2, 2.0, 2.6), 22, 1.0, -0.6);
  }
  lightStar(c) {
    const st = this.starOrder[this.nextStar++ % this.starOrder.length];
    st.lit = 1;
    tween(0.7, k => { st.obj.scale.setScalar(st.base * (1 + 0.6 * ease.pulse(k))); st.boost = 6 * (1 - k); });
    const s = this.sprite(); s.position.copy(st.obj.position); s.material.color.set(new THREE.Color(1.6, 2.0, 1.0));
    tween(0.8, k => { s.scale.setScalar(26 * ease.out(k)); s.material.opacity = 1 - k; if (k >= 1) s.visible = false; });
    this.flashAt(c, new THREE.Color(1.0, 1.3, 0.8), 3.5, 0.5, 0.5);
  }
  mote(c) {
    const s = this.sprite(); const start = c.clone(); start.y = 0.8;
    s.material.color.set(new THREE.Color(2.2, 1.8, 1.2));
    const top = new THREE.Vector3(c.x, 0, c.z).addScaledVector(U, 24); top.y = 55;
    tween(5.5, k => {
      const e = ease.inOut(k);
      s.position.lerpVectors(start, top, e); s.position.x += Math.sin(k * 9) * 2; s.position.z += Math.cos(k * 7) * 2;
      s.scale.setScalar(2.2 + 1.5 * Math.sin(k * 20) * 0.3); s.material.opacity = Math.min(1, k * 6) * (1 - Math.pow(k, 4));
      if (k >= 1) s.visible = false;
    });
  }
  lightLamp(n, c) {
    const L = this.lamps[n]; L.on = 1;
    tween(1.1, k => {
      const e = ease.bounce(k);
      L.light.intensity = 380 * e;
      if (L.glow) L.glow.emissiveIntensity = 0.05 + 9 * e;
      if (L.glass) L.glass.emissiveIntensity = 0.9 * e;
      L.halo.material.opacity = 0.55 * e; L.halo.scale.setScalar(9 + 5 * ease.pulse(k));
    });
    // light spreading on the blanket, ring after ring
    for (let r = 0; r < 3; r++) {
      const ring = r === 0 ? L.ring : L.ring.clone(); if (r) { ring.material = L.ring.material.clone(); this.scene.add(ring); }
      tween(1.6, k => { const e = ease.out(k); ring.scale.setScalar(2 + 26 * e); ring.material.opacity = 0.75 * (1 - k); }, r * 0.22);
    }
  }
  rib(n) {                         // n = 0..3: the bar-4 taps
    const R = this.ribs[n];
    tween(0.55, k => { R.m.uniforms.uP.value = ease.out(k) * 1.02; R.m.uniforms.uI.value = 0.6 + n * 0.3; });
    // the rib lights the stars near it
    const lit = this.stars.filter(s => !s.lit && R.pts.some(p => p.distanceTo(s.obj.position) < 22)).slice(0, 4);
    lit.forEach((st, j) => tween(0.6, k => { st.lit = 1; st.boost = 4 * (1 - k); }, 0.1 + j * 0.08));
    if (this.frameMat) tween(0.7, k => { this.frameMat.emissiveIntensity = (0.05 + n * 0.08) * (1 + ease.pulse(k)); });
    if (n === 3) this.constellation();
  }
  constellation() {
    const pts = this.stars.filter(s => s.lit).map(s => s.obj.position);
    const seg = [];
    const used = new Set();
    for (const a of pts) {          // join each lit star to its nearest lit neighbour
      let best = null, bd = 1e9;
      for (const b of pts) { if (a === b) continue; const d = a.distanceTo(b); if (d < bd) { bd = d; best = b; } }
      const key = [a.x, best?.x].sort().join();
      if (best && bd < 45 && !used.has(key)) { used.add(key); seg.push(a.x, a.y, a.z, best.x, best.y, best.z); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    this.constLines = new THREE.LineSegments(g, this.constMat); this.scene.add(this.constLines);
    tween(0.8, k => { this.constMat.opacity = 0.9 * ease.out(k); });
  }
  sunrise() {
    this.sunriseAt = this.time;
    tween(1.8, k => { this.dawnTarget = ease.inOut(k); });
    this.flashAt(this.cornerAt(16), new THREE.Color(2.4, 2.0, 1.4), 40, 1.4, 1);
    this.pillows.forEach((p, i) => { const s0 = p.scale.x; tween(0.9, k => p.scale.setScalar(s0 * (1 + 0.12 * ease.pulse(k))), 0.2 + i * 0.1); });
    if (this.constMat) tween(1.5, k => { this.constMat.opacity = 0.9 * (1 - k); });
  }
  pop(beat, c) {
    const P = this.poppers[beat]; if (!P) return;
    const o = P.obj, y0 = o.position.y, y1 = P.y;
    tween(0.9, k => { o.position.y = y0 + (y1 - y0) * ease.bounce(k); });
    // dust when it lands
    setTimeout(() => {
      for (let j = 0; j < 8; j++) {
        const s = this.sprite(); const a = j / 8 * 6.283;
        const p0 = o.position.clone(); p0.y = FLOOR + 1;
        s.material.color.set(new THREE.Color(0.9, 0.85, 0.8));
        tween(1.2, k => { s.position.set(p0.x + Math.cos(a) * (8 + 18 * ease.out(k)), FLOOR + 1 + 4 * k, p0.z + Math.sin(a) * (8 + 18 * ease.out(k)));
          s.scale.setScalar(6 + 10 * k); s.material.opacity = 0.45 * (1 - k); if (k >= 1) s.visible = false; });
      }
    }, 160);
    this.flashAt(c, new THREE.Color(1.6, 1.3, 1.0), 6, 0.5, FLOOR + 0.6);
  }
  bloom(pot, part, c, leaf = false) {
    const o = pot && pot.parts[part]; if (!o) return;
    const s0 = o.userData.s0;
    tween(leaf ? 1.0 : 0.65, k => { const e = leaf ? ease.out(k) : ease.back(k); o.scale.set(s0.x * e + 0.001, s0.y * e + 0.001, s0.z * e + 0.001); if (leaf) o.rotation.z = (1 - e) * 1.2; });
    const p = pot.pot.position.clone(); p.y = FLOOR + 10;
    this.flashAt(p, leaf ? new THREE.Color(0.8, 1.4, 0.8) : new THREE.Color(1.8, 1.3, 1.1), leaf ? 6 : 10, 0.7, FLOOR + 11);
    this.flashAt(c, new THREE.Color(1.4, 1.2, 1.0), 3, 0.4, FLOOR + 0.6);
  }
  step(n) {
    const S = this.steps[n]; if (!S) return;
    const y0 = S.st.position.y, y1 = FLOOR + 0.02 - 0.0;          // pillar bottom sits on the floor
    tween(0.42, k => { S.st.position.y = y0 + (y1 - y0) * ease.bounce(k); });
    S.up = 1;
    const P = this.doorPanels[n];
    if (P) tween(0.8, k => { P.pivot.rotation.y = (P.left ? -1 : 1) * 1.5 * ease.back(k); });
  }
  doorBurst() {
    const e = this.cornerAt(32.3); e.y = FLOOR + STEP_H * 4;
    this.flashAt(e, new THREE.Color(2.6, 2.4, 2.0), 50, 1.6, e.y + 4);
  }
  resetResponses() {
    clearTweens();
    this.dawnTarget = 0; this.sunriseAt = null;
    for (const s of this.stars) { s.lit = 0; s.boost = 0; s.obj.scale.setScalar(s.base); }
    this.nextStar = 0;
    for (const L of this.lamps) { L.on = 0; L.light.intensity = 0; if (L.glow) L.glow.emissiveIntensity = 0.05; if (L.glass) L.glass.emissiveIntensity = 0; L.halo.material.opacity = 0; L.ring.material.opacity = 0; }
    for (const R of this.ribs) { R.m.uniforms.uP.value = 0; R.m.uniforms.uI.value = 0; }
    if (this.constLines) { this.scene.remove(this.constLines); this.constLines = null; }
    this.constMat.opacity = 0;
    if (this.frameMat) this.frameMat.emissiveIntensity = 0;
    for (const P of this.pots) for (const o of Object.values(P.parts)) o.scale.setScalar(0.001);
    for (const [b, P] of Object.entries(this.poppers)) P.obj.position.y = FLOOR - (b === '20' ? 30 : 34);
    for (const S of this.steps) { S.st.position.y = FLOOR - S.h - 0.5; S.up = 0; }
    for (const P of this.doorPanels) P.pivot.rotation.y = 0;
    for (const s of this.sprites) { s.visible = false; s.material.opacity = 0; }
    if (this.screenMat) this.screenMat.emissiveIntensity = 0.2;
    this.tabletLight.intensity = 0;
  }

  // ---------------------------------------------------------------- per frame
  update(dt, beat, head, cam) {
    this.time += dt;
    // dawn: driven by the sunrise tap, but never behind the music (if it was missed it still comes)
    const byBeat = smooth((beat - 16) / 2.2);
    this.dawn = Math.max(this.dawnTarget || 0, beat > 16.3 ? byBeat : 0);
    const d = this.dawn;
    this.sky.material.uniforms.uDawn.value = d; this.sky.material.uniforms.uTime.value = this.time;
    this.sky.material.uniforms.uSun.value.copy(this.sunDir).multiplyScalar(-1);
    this.clouds.material.uniforms.uDawn.value = d; this.clouds.material.uniforms.uTime.value = this.time;
    const gu = this.glass.material.uniforms; gu.uDawn.value = d; gu.uSun.value.copy(this.sunDir).multiplyScalar(-1); gu.uCam.value.copy(cam.position);
    this.sky.position.copy(cam.position);
    // lights: moon -> sun
    const dir = new THREE.Vector3().lerpVectors(this.moonDir, this.sunDir, d).normalize();
    this.sun.position.copy(head).addScaledVector(dir, -180); this.sun.target.position.copy(head);
    this.sun.color.lerpColors(new THREE.Color(0x9fb4ff), new THREE.Color(0xfff0dc), d);
    this.sun.intensity = 0.7 + 3.1 * d;
    this.hemi.color.lerpColors(new THREE.Color(0x3a3570), new THREE.Color(0xdcf0fa), d);
    this.hemi.groundColor.lerpColors(new THREE.Color(0x1a1530), new THREE.Color(0xd6c8cc), d);
    this.hemi.intensity = 0.55 + 1.2 * d;
    for (const L of this.lamps) L.light.intensity *= 1;                 // set by taps
    // stars twinkle at night, fade to paper stickers by day
    for (const s of this.stars) {
      const base = s.lit ? 2.4 * (0.8 + 0.2 * Math.sin(this.time * 3 + s.phase)) : 0.15 + 0.05 * Math.sin(this.time + s.phase);
      s.mat.emissiveIntensity = base * (1 - 0.92 * d) + s.boost;
    }
    for (const R of this.ribs) R.m.uniforms.uI.value *= 1 - 0.6 * d * dt;
    for (const L of this.lamps) if (L.on) L.light.intensity = 380 * (1 - 0.6 * d) * (0.97 + 0.03 * Math.sin(this.time * 5));
    // living things: books and pots wobble gently, dust drifts, shafts sway
    this.dust.material.uniforms.uTime.value = this.time; this.dust.material.uniforms.uDawn.value = d;
    this.line.forEach(({ obj, wob }) => { obj.rotation.z = Math.sin(this.time * 1.3 + wob) * 0.025; });
    this.shafts.forEach(({ pl, m, off }) => {
      const p = new THREE.Vector3(DOME_C.x, 0, DOME_C.y).addScaledVector(U, -20 + off * 22).addScaledVector(W, -30 + off * 13);
      pl.position.set(p.x, FLOOR + 50, p.z);
      pl.lookAt(pl.position.clone().add(this.sunDir.clone().multiplyScalar(-1)));
      pl.rotateX(Math.PI / 2); pl.rotation.z += Math.sin(this.time * 0.2 + off) * 0.05;
      m.uniforms.uOp.value = d * (0.09 + 0.03 * Math.sin(this.time * 0.6 + off * 1.7));
    });
    if (this.screenMat && beat > 0.5) this.screenMat.emissiveIntensity = Math.max(1.2 * (1 - d), this.screenMat.emissiveIntensity * 0.995);
  }
}
