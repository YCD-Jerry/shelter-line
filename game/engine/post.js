// Real-time post: HDR scene -> bloom from bright parts -> tone map -> grade -> screen.
// Tone map: AgX (Blender's view transform) or ACES, blended by look.aces (0..1) so sections tuned on
// either keep their look and the switch between them is a smooth crossfade. Also meadow's extras:
// contrast, desat (to black and white), split (RGB split, in uv), tear (horizontal band displacement).
import * as THREE from 'three';

const FS_VS = `varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const AGX = /* glsl */`
vec3 agxC(vec3 x){ vec3 x2=x*x; vec3 x4=x2*x2;
  return 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + 0.4298*x2 + 0.1191*x - 0.00232; }
vec3 agx(vec3 c){
  const mat3 toRec2020 = mat3(vec3(0.6274,0.0691,0.0164), vec3(0.3293,0.9195,0.0880), vec3(0.0433,0.0113,0.8956));
  const mat3 toSRGB = mat3(vec3(1.6605,-0.1246,-0.0182), vec3(-0.5876,1.1329,-0.1006), vec3(-0.0728,-0.0083,1.1187));
  const mat3 inset = mat3(vec3(0.856627153315983,0.137318972929847,0.11189821299995),
    vec3(0.0951212405381588,0.761241990602591,0.0767994186031903), vec3(0.0482516061458583,0.101439036467562,0.811302368396859));
  const mat3 outset = mat3(vec3(1.1271005818144368,-0.1413297634984383,-0.14132976349843826),
    vec3(-0.11060664309660323,1.157823702216272,-0.11060664309660294), vec3(-0.016493938717834573,-0.016493938717834257,1.2519364065950405));
  c = inset * (toRec2020 * c);
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.49999, 0.0, 1.0);
  c = outset * agxC(c);
  c = pow(max(c, 0.0), vec3(2.2));
  c = clamp(toSRGB * c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.geo = g; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.bright = this.pass(`uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv;
      void main(){ vec3 c = 0.25 * (texture2D(t, vUv + px * vec2(-0.5,-0.5)).rgb + texture2D(t, vUv + px * vec2(0.5,-0.5)).rgb
        + texture2D(t, vUv + px * vec2(-0.5,0.5)).rgb + texture2D(t, vUv + px * vec2(0.5,0.5)).rgb);
        float l = max(c.r, max(c.g, c.b)); float k = max(l - thr, 0.0); k = k * k / (k + 0.5);
        gl_FragColor = vec4(c * k / max(l, 1e-4), 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 1.0 } });
    this.down = this.pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ gl_FragColor = 0.25 * (texture2D(t, vUv + px * vec2(-1.0,-1.0)) + texture2D(t, vUv + px * vec2(1.0,-1.0))
        + texture2D(t, vUv + px * vec2(-1.0,1.0)) + texture2D(t, vUv + px * vec2(1.0,1.0))); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blurP = this.pass(`uniform sampler2D t; uniform vec2 dir; uniform float sigma; varying vec2 vUv;
      void main(){ vec3 acc = vec3(0.0); float ws = 0.0; float r = ceil(sigma * 2.5);
        for (int i = -14; i <= 14; i++) { float x = float(i); if (abs(x) > r) continue;
          float w = exp(-0.5 * x * x / (sigma * sigma)); acc += texture2D(t, vUv + dir * x).rgb * w; ws += w; }
        gl_FragColor = vec4(acc / ws, 1.0); }`, { t: { value: null }, dir: { value: new THREE.Vector2() }, sigma: { value: 2 } });
    this.final = this.pass(AGX + `
      uniform sampler2D tS, tB1, tB2, tB3; uniform float exposure, bloom, vig, sat, lift, flash, fade, fail;
      uniform float aces, con, desat, split, tear, seed, topHaze; uniform vec3 hazeCol;
      uniform vec3 tint, fadeCol; varying vec2 vUv;
      float h1(float n){ return fract(sin(n * 127.1 + seed * 13.7) * 43758.5453); }
      vec3 acesT(vec3 x){ vec3 c = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
        return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main(){
        vec2 uv = vUv;
        if (tear > 0.001) {
          float band = floor(uv.y * mix(9.0, 26.0, h1(1.0)) + h1(2.0) * 3.0);
          if (h1(band) < tear * 0.75) uv.x += (h1(band + 7.0) - 0.5) * 0.22 * tear;
          float fine = floor(uv.y * 120.0);
          if (h1(fine + 3.0) < tear * 0.12) uv.x += (h1(fine) - 0.5) * 0.05;
        }
        vec3 c = split > 0.0001 ? vec3(texture2D(tS, uv + vec2(split, 0.0)).r, texture2D(tS, uv).g, texture2D(tS, uv - vec2(split, 0.0)).b)
                                : texture2D(tS, uv).rgb;
        vec3 b = texture2D(tB1, uv).rgb * 0.55 + texture2D(tB2, uv).rgb * 0.4 + texture2D(tB3, uv).rgb * 0.35;
        c = (c + b * bloom) * exposure * tint;
        c += flash;
        vec3 d = aces > 0.999 ? acesT(c) : aces < 0.001 ? agx(c) : mix(agx(c), acesT(c), aces);
        float l = dot(d, vec3(0.2126, 0.7152, 0.0722));
        d = l + (d - l) * sat * (1.0 - 0.65 * fail);
        d = (d - 0.45) * con + 0.45;
        if (desat > 0.001) { float bw = smoothstep(0.38, 0.52, l); d = mix(d, vec3(bw), desat); }
        // soft fade into the fog colour toward the top of the picture (the corridor ends in haze, not a horizon)
        if (topHaze > 0.001) { vec3 hz = acesT(hazeCol * exposure); d = mix(d, hz, topHaze * smoothstep(0.55, 1.0, vUv.y)); }
        d = d * (1.0 - lift) + lift * vec3(0.93, 0.95, 1.0);
        float r = length((vUv - 0.5) * 2.0) / 1.41421;
        d *= 1.0 - (vig + 0.25 * fail) * pow(clamp(r - 0.25, 0.0, 1.0), 1.6);
        d = mix(d, fadeCol, fade);
        gl_FragColor = vec4(clamp(d, 0.0, 1.0), 1.0);
      }`, {
      tS: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null },
      exposure: { value: 1 }, bloom: { value: 0.6 }, vig: { value: 0.25 }, sat: { value: 1.05 }, lift: { value: 0 },
      flash: { value: 0 }, fade: { value: 0 }, fail: { value: 0 },
      aces: { value: 0 }, con: { value: 1 }, topHaze: { value: 0 }, hazeCol: { value: new THREE.Color(1, 1, 1) }, desat: { value: 0 }, split: { value: 0 }, tear: { value: 0 }, seed: { value: 0 },
      tint: { value: new THREE.Vector3(1, 1, 1) }, fadeCol: { value: new THREE.Vector3(1, 1, 1) },
    });
    this.rts = [];
  }
  pass(fs, uniforms) {
    const m = new THREE.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
    const s = new THREE.Scene(); const mesh = new THREE.Mesh(this.geo, m); mesh.frustumCulled = false; s.add(mesh);
    return { s, u: uniforms };
  }
  resize(w, h) {
    for (const r of this.rts) r.dispose();
    const mk = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a), Math.max(1, b), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.W = w; this.H = h;
    this.scene = mk(w, h, { depthBuffer: true, samples: 4 });
    this.b2 = mk(w >> 1, h >> 1); this.b2t = mk(w >> 1, h >> 1); this.b4 = mk(w >> 2, h >> 2);
    this.b8 = mk(w >> 3, h >> 3); this.b8t = mk(w >> 3, h >> 3); this.b16 = mk(w >> 4, h >> 4); this.b16t = mk(w >> 4, h >> 4);
    this.rts = [this.scene, this.b2, this.b2t, this.b4, this.b8, this.b8t, this.b16, this.b16t];
  }
  run(p, target) { this.r.setRenderTarget(target); this.r.render(p.s, this.cam); }
  blur(src, tmp, sigma) {
    const u = this.blurP.u; u.sigma.value = Math.max(0.6, Math.min(sigma, 5.5));
    u.t.value = src.texture; u.dir.value.set(1 / src.width, 0); this.run(this.blurP, tmp);
    u.t.value = tmp.texture; u.dir.value.set(0, 1 / src.height); this.run(this.blurP, src);
  }
  render(scene, camera, look) {
    const r = this.r;
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, camera);
    const s = Math.max(this.W, this.H) / 1920;
    this.bright.u.t.value = this.scene.texture; this.bright.u.px.value.set(1 / this.W, 1 / this.H); this.bright.u.thr.value = look.thr ?? 1.0;
    this.run(this.bright, this.b2);
    for (const [a, b] of [[this.b2, this.b4], [this.b4, this.b8], [this.b8, this.b16]]) {
      this.down.u.t.value = a.texture; this.down.u.px.value.set(1 / a.width, 1 / a.height); this.run(this.down, b);
    }
    this.blur(this.b2, this.b2t, 5 * s / 2); this.blur(this.b8, this.b8t, 20 * s / 8); this.blur(this.b16, this.b16t, 56 * s / 16);
    const u = this.final.u;
    u.tS.value = this.scene.texture; u.tB1.value = this.b2.texture; u.tB2.value = this.b8.texture; u.tB3.value = this.b16.texture;
    for (const k of ['exposure', 'bloom', 'vig', 'sat', 'lift', 'flash', 'fade', 'fail', 'aces', 'con', 'desat', 'split', 'tear', 'seed'])
      if (look[k] !== undefined) u[k].value = look[k];
    u.topHaze.value = look.topHaze ?? 0;
    if (look.hazeCol) u.hazeCol.value.copy(look.hazeCol);
    if (look.tint) u.tint.value.set(...look.tint);
    this.run(this.final, null);
  }
}
