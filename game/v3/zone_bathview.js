// What lies outside the bath's tall windows (bars 57 to 59; Jerry 2026-12-22 13:44: make it better). It was a grey murk
// with black poles in it. Now it is a place: a drowned valley at daybreak, still water to the horizon, the ruins of a
// town standing in it, bare trees on the near bank, and behind it all the red planet, which grows and turns everything
// red while you pass. All of it lies mirrored in the water, so the low panes have a picture in them too.
// The everyday camera looks down at 40 degrees, so a real ray through the glass would only meet the ground: the panes are
// painted, like a far backdrop. Across, the picture follows the ray's true bearing (it slides as you pass, near things
// faster than far ones); up and down, the height on the pane.
import * as THREE from 'three';

const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// each picture is 1024 x 512, its foot at the waterline, and goes on round without a seam (whatever crosses its side is drawn again on the other)
const layer = (draw) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), wrap = (f) => { for (const ox of [-1024, 0, 1024]) { g.save(); g.translate(ox, 0); f(); g.restore(); } };
  draw(g, wrap); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

function mountains() {      // three ranges, split into lit and shaded faces, the light from the left
  return layer((g) => { const W = 1024, H = 512, r = rngOf(31);
    [[0.86, '#b3a5b4', '#8f8199', 9], [0.6, '#8d7d92', '#67597a', 11], [0.33, '#66566f', '#463a58', 14]].forEach(([h, lit, dark, n], q) => {
      const P = []; for (let i = 0; i < n; i++) { const x = (i + 0.25 + r() * 0.5) / n * W; P.push([x, H - H * h * (0.55 + 0.45 * r()), true], [(i + 1) / n * W, H - H * h * (0.22 + 0.2 * r()), false]); }
      const at = (i) => { const k = ((i % P.length) + P.length) % P.length, o = Math.floor(i / P.length) * W; return [P[k][0] + o, P[k][1], P[k][2]]; };
      g.fillStyle = dark; g.beginPath(); g.moveTo(-60, H); for (let i = -2; i < P.length + 2; i++) { const [x, y] = at(i); g.lineTo(x, y); } g.lineTo(W + 60, H); g.fill();
      for (let i = -2; i < P.length + 2; i++) { const [x, y, top] = at(i); if (!top) continue; const [lx, ly] = at(i - 1), q2 = rngOf(((i % P.length) + P.length) % P.length + q * 50);
        g.fillStyle = lit; g.beginPath(); g.moveTo(x, y); let yy = y, side = 1; while (yy < H) { yy += 16 + q2() * 26; side = -side; g.lineTo(x + (side * 9 - 3) * (0.5 + q2()) + (yy - y) * 0.05, yy); } g.lineTo(lx - 30, H); g.lineTo(lx, ly); g.closePath(); g.fill();
        for (let k = 0; k < 7; k++) { const t = 0.1 + q2() * 0.6, sx = x + (lx - x) * t, sy = y + (ly - y) * t; g.strokeStyle = dark; g.globalAlpha = 0.35; g.lineWidth = 1.5 + q2() * 3; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 6 + q2() * 12, sy + 26 + q2() * 60); g.stroke(); g.globalAlpha = 1; }
        if (q === 0) { g.fillStyle = 'rgba(255,240,236,.8)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k <= 6; k++) { const t = k / 6; g.lineTo(x + (lx - x) * 0.34 * (1 - t) + 14 * t, y + (ly - y) * 0.34 * (1 - t) + 26 * t + (k % 2 ? 16 : 0)); } g.fill(); } }
      const m = g.createLinearGradient(0, H - H * h * 0.5, 0, H); m.addColorStop(0, 'rgba(232,196,190,0)'); m.addColorStop(1, `rgba(236,202,194,${0.75 - q * 0.12})`); g.globalCompositeOperation = 'source-atop'; g.fillStyle = m; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }); });
}
function ruins() {          // broken towers with the sky in their windows, a church's shell, arches of a viaduct, leaning poles with slack wires
  return layer((g, wrap) => { const H = 512, D = '#3d3047', L = '#6b566b', r = rngOf(8);
    const hole = (f) => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; };
    const tower = (x, w, h, seed) => wrap(() => { const q = rngOf(seed), top = []; for (let i = 0; i <= 8; i++) top.push(H - h + (i % 2 ? 1 : 0.2) * q() * h * 0.28 * (i < 5 ? 0.5 : 1.2)); g.fillStyle = D; g.beginPath(); g.moveTo(x, H); top.forEach((y, i) => { g.lineTo(x + i / 8 * w, y); if (i < 8) g.lineTo(x + (i + 0.8) / 8 * w, y); }); g.lineTo(x + w, H); g.fill();
      g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = L; g.fillRect(x, 0, w * 0.3, H); g.fillStyle = 'rgba(30,20,40,.25)'; for (let y = H - h; y < H; y += 22) g.fillRect(x, y, w, 3); g.restore();
      const c = Math.max(2, Math.round(w / 17)); for (let y = H - h * 0.86; y < H - 24; y += 22) for (let i = 0; i < c; i++) { const t = q(); if (t < 0.45) hole(() => { g.globalAlpha = 0.75; g.fillRect(x + (i + 0.25) / c * w, y + 6, w / c * 0.5, 12); g.globalAlpha = 1; }); else if (t < 0.53) { g.fillStyle = '#ffb98a'; g.fillRect(x + (i + 0.25) / c * w, y + 6, w / c * 0.5, 12); } } });
    tower(40, 74, 250, 1); tower(122, 46, 150, 2); tower(250, 60, 330, 3); tower(318, 88, 190, 4); tower(700, 66, 280, 5); tower(774, 50, 170, 6); tower(930, 84, 220, 7);
    // the shell of a church: a gable with a round window and pointed lights, a spire without its tip
    wrap(() => { g.fillStyle = D; g.beginPath(); g.moveTo(450, H); g.lineTo(450, 350); g.lineTo(505, 270); g.lineTo(560, 350); g.lineTo(560, H); g.fill(); g.beginPath(); g.moveTo(566, H); g.lineTo(566, 250); g.lineTo(584, 120); g.lineTo(596, 140); g.lineTo(603, 118); g.lineTo(616, 250); g.lineTo(616, H); g.fill(); g.fillStyle = L; g.fillRect(450, 350, 14, 162); g.fillRect(566, 250, 12, 262);
      hole(() => { g.beginPath(); g.arc(505, 340, 17, 0, 7); g.fill(); for (const [x, y, w, h] of [[472, 385, 16, 70], [497, 380, 16, 76], [522, 385, 16, 70], [584, 270, 14, 50], [584, 350, 14, 44]]) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.quadraticCurveTo(x + w * 0.1, y - 14, x + w / 2, y - 22); g.quadraticCurveTo(x + w * 0.9, y - 14, x + w, y); g.lineTo(x + w, y + h); g.fill(); } }); g.strokeStyle = D; g.lineWidth = 2.4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(505, 340); g.lineTo(505 + Math.cos(i * 1.047) * 17, 340 + Math.sin(i * 1.047) * 17); g.stroke(); } });
    // the viaduct, one of its spans fallen
    wrap(() => { g.fillStyle = D; g.fillRect(610, 404, 130, 15); g.fillRect(830, 404, 330, 15); g.fillRect(790, 404, 26, 12); for (const x of [625, 685, 838, 898, 958, 1018, 1078, 1138]) { g.fillRect(x, 415, 14, 97); g.beginPath(); g.moveTo(x - 22, 418); g.quadraticCurveTo(x, 424, x + 2, 460); g.lineTo(x + 12, 460); g.quadraticCurveTo(x + 14, 424, x + 36, 418); g.fill(); } });
    // poles, their wires hanging
    const pole = (x, h, a) => wrap(() => { g.save(); g.translate(x, H); g.rotate(a); g.fillStyle = D; g.fillRect(-3, -h, 6, h); g.fillRect(-21, -h + 12, 42, 4); g.fillRect(-15, -h + 28, 30, 4); g.restore(); }); const PP = [[205, 210, 0.05], [410, 225, -0.07], [655, 205, 0.09], [880, 230, -0.03]]; for (const p of PP) pole(...p);
    wrap(() => { g.strokeStyle = 'rgba(61,48,71,.85)'; g.lineWidth = 1.5; PP.forEach(([x, h, a], i) => { const n = PP[(i + 1) % 4], x2 = n[0] + (i === 3 ? 1024 : 0); if (i === 1) return; for (const d of [-18, 18]) { g.beginPath(); g.moveTo(x + d + a * h, H - h + 14); g.quadraticCurveTo((x + x2) / 2, H - 120 + r() * 20, x2 + d + n[2] * n[1], H - n[1] + 14); g.stroke(); } }); });
    const m = g.createLinearGradient(0, 300, 0, H); m.addColorStop(0, 'rgba(226,186,184,0)'); m.addColorStop(1, 'rgba(210,160,162,.55)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = m; g.fillRect(0, 0, 1024, H); g.globalCompositeOperation = 'source-over'; });
}
function trees() {          // bare trees on the bank, every twig drawn; reeds at the water's edge
  return layer((g, wrap) => { const H = 512, C = '#221a2a';
    const limb = (q, x, y, a, L, w, d) => { const n = 5; let px = x, py = y; for (let i = 1; i <= n; i++) { a += (q() - 0.5) * 0.24; const nx = px + Math.cos(a) * L / n, ny = py + Math.sin(a) * L / n; g.lineWidth = w * (1 - 0.4 * i / n); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; if (d > 0 && i > 1 && q() < 0.6) limb(q, px, py, a + (q() < 0.5 ? -1 : 1) * (0.45 + q() * 0.5), L * (0.42 + q() * 0.22), w * 0.45, d - 1); }
      if (d > 0) for (const s of [-1, 1]) limb(q, px, py, a + s * (0.22 + q() * 0.4), L * (0.6 + q() * 0.18), w * 0.58, d - 1); };
    for (const [x, L, w, s] of [[95, 150, 15, 3], [250, 74, 6, 12], [700, 128, 12, 5]]) wrap(() => { g.strokeStyle = C; g.lineCap = 'round'; limb(rngOf(s), x, H + 4, -1.57 + (s % 3 - 1) * 0.08, L, w, 5); });
    const r = rngOf(4); for (let i = 0; i < 620; i++) { const x = r() * 1024, k = 0.5 + 0.5 * Math.sin(x * 0.0184) * Math.sin(x * 0.043), h = 10 + (18 + 46 * k) * r(); g.strokeStyle = r() < 0.5 ? C : '#33273a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 2, H - h * 0.6, x + (r() - 0.4) * h * 0.5, H - h); g.stroke(); if (r() < 0.1) { g.fillStyle = '#5a3a40'; g.beginPath(); g.ellipse(x + (r() - 0.4) * h * 0.4, H - h, 2.4, 8, 0.2, 0, 7); g.fill(); } } });
}

// near: the panes' own material, when this one is for the far picture all round (it shares its clock, planet and pictures)
export function bathViewMat(dir, near = null) {
  // (clipping: the front of a change cuts it with everything else; without it the view hung in the wood for a moment after the bath had gone, Jerry 2026-12-22)
  return new THREE.ShaderMaterial({ fog: false, clipping: true, side: near ? THREE.BackSide : THREE.DoubleSide, depthWrite: !near, defines: near ? { FAR: 1 } : {}, uniforms: near ? near.uniforms : { uT: { value: 0 }, uGrow: { value: 0.46 }, uAt: { value: -0.55 }, uDir: { value: new THREE.Vector2(dir.x, dir.z) }, uM: { value: mountains() }, uR: { value: ruins() }, uW: { value: trees() } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform float uT, uGrow, uAt; uniform vec2 uDir; uniform sampler2D uM, uR, uW; varying vec3 vW; varying vec2 vUv;
      float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 1.7) + 0.15 * n1(p * 4.1 - 3.1) + 0.08 * n1(p * 8.3 + 5.3); }
      // the sky at (bearing, height over the horizon), k: how near the planet is
      vec3 sky(float a, float e, float k) {
        vec3 c = mix(vec3(0.98, 0.74, 0.62), vec3(0.62, 0.46, 0.60), smoothstep(0.0, 0.26, e)); c = mix(c, vec3(0.26, 0.24, 0.42), smoothstep(0.2, 0.62, e));
        c = mix(c, mix(vec3(0.90, 0.32, 0.28), vec3(0.20, 0.04, 0.12), smoothstep(0.0, 0.5, e)), k * 0.7);
        vec2 q = vec2(a - uAt, e - 0.185); float R = 0.175 + (uGrow - 0.46) * 0.42, pr = length(q);
        c += vec3(1.0, 0.36, 0.32) * exp(-max(pr - R, 0.0) * 7.0) * (0.22 + 0.3 * k);
        if (pr < R) {                       // the planet: bands and storms, lit from the upper left, its own thin air along the edge
          vec2 u = q / R; float z = sqrt(max(0.0, 1.0 - dot(u, u))); vec3 n = vec3(u, z), t = vec3(0.92 * n.x + 0.39 * n.y, -0.39 * n.x + 0.92 * n.y, n.z);
          float lat = t.y, lon = atan(t.x, max(t.z, 0.001)) + uT * 0.006; vec2 g = vec2(lon * 1.9, lat * 5.5); float w = fb(g + vec2(uT * 0.004, 0.0)), w2 = fb(g * vec2(1.4, 2.6) + w * 2.2 + 4.0);
          float band = 0.5 + 0.5 * sin(lat * 15.0 + w * 5.0 + w2 * 1.6);
          vec3 p = mix(vec3(0.34, 0.03, 0.07), vec3(0.80, 0.17, 0.16), band); p = mix(p, vec3(1.0, 0.60, 0.44), smoothstep(0.55, 0.8, w2) * 0.65); p = mix(p, vec3(0.20, 0.01, 0.06), smoothstep(0.5, 0.28, w2) * 0.6);
          vec2 st = vec2((lon - 0.35) * 1.6, (lat + 0.22) * 3.4); float s = length(st); p = mix(p, vec3(1.0, 0.70, 0.52) * (0.75 + 0.25 * sin(s * 26.0 - w * 4.0)), smoothstep(0.42, 0.30, s) * 0.8);
          float li = clamp(dot(n, normalize(vec3(-0.45, 0.62, 0.62))), 0.0, 1.0); p *= 0.30 + 0.95 * li; p += vec3(1.0, 0.52, 0.42) * pow(max(1.0 - z, 0.0), 3.0) * (0.35 + 0.6 * li);
          c = mix(c, p, smoothstep(R, R - 0.005, pr) * smoothstep(-0.03, 0.10, e + 0.03)); }
        // long banks of cloud across it, lit from below by the planet, pale along the top
        float d1 = fb(vec2(a * 1.7 + uT * 0.006, e * 9.0)), d2 = fb(vec2(a * 4.2 - uT * 0.004, e * 17.0) + 5.0), cl = smoothstep(0.50, 0.70, d1 * 0.7 + d2 * 0.34) * smoothstep(0.03, 0.12, e) * (1.0 - 0.45 * smoothstep(0.3, 0.6, e));
        vec3 cc = mix(vec3(0.44, 0.24, 0.36), vec3(1.0, 0.80, 0.72), smoothstep(0.38, 0.66, d2)); cc = mix(cc, vec3(0.62, 0.10, 0.14) + 0.35 * d2, k * 0.55);
        return pow(max(mix(c, cc, cl * mix(0.8, 0.22, smoothstep(R + 0.03, R - 0.04, pr))), 0.0), vec3(1.6)); }
      vec4 lay(sampler2D t, float a, float per, float off, float e, float h) { vec4 c = texture2D(t, vec2(a / per + off, clamp(e / h, 0.002, 0.998))); c.a *= step(0.0, e) * step(e, h * 0.998); return c; }
      vec3 land(float a, float e, float k) {
        vec3 c = sky(a, e, k), red = mix(vec3(1.0), vec3(1.0, 0.52, 0.50), k * 0.8), hz = mix(vec3(0.90, 0.56, 0.47), vec3(0.72, 0.17, 0.15), k);
        vec4 m = lay(uM, a, 1.9, 0.12, e, 0.20); c = mix(c, mix(m.rgb * red, hz, 0.30), m.a);
        vec4 r = lay(uR, a * 1.06, 1.15, 0.38, e, 0.27); c = mix(c, mix(r.rgb * red, hz, 0.05), r.a);
        c = mix(c, hz, exp(-max(e, 0.0) * 44.0) * 0.42);                          // mist lying on the water
        return c; }
      void main() {
        #include <clipping_planes_fragment>
        vec3 d = normalize(vW - cameraPosition); vec2 dh = normalize(d.xz + vec2(1e-5)); float a = atan(dh.x * uDir.y - dh.y * uDir.x, dot(dh, uDir));   // bearing off the planet's
        
        #ifdef FAR
          float e = (asin(clamp(d.y, -1.0, 1.0)) + 0.80) * 1.4;        // (the camera looks down: the horizon is put where the picture can hold it, and meets the panes' sky at their heads)
        #else
          float e = (vUv.y - 0.36) * 0.80 + (asin(clamp(d.y, -1.0, 1.0)) + 0.6) * 0.22;
        #endif
        float k = smoothstep(0.52, 0.74, uGrow);
        vec3 c;
        if (e >= 0.0) c = land(a, e, k);
        else {                               // the water: everything again, upside down, broken by slow ripples that open toward you
          float f = -e, rp = sin(f * 330.0 / (1.0 + f * 9.0) + fb(vec2(a * 7.0, f * 40.0)) * 6.0 - uT * 1.5), w = (0.003 + 0.05 * f) * rp;
          c = land(a + w * 0.35, f * 0.92 + abs(w) * 0.2 + 0.001, k); c = mix(c, mix(vec3(0.07, 0.06, 0.13), vec3(0.12, 0.008, 0.03), k), 0.16 + 0.9 * smoothstep(0.08, 0.5, f) * 0.6);
          float gl = smoothstep(0.55, 1.0, rp) * exp(-abs(a - uAt) * 7.0) * smoothstep(0.0, 0.05, f); c += mix(vec3(1.0, 0.78, 0.66), vec3(1.0, 0.36, 0.30), k) * gl * 0.35; }
        // the near bank's trees, sliding faster than what is behind them; dim in the water at their feet
        float e2 = e + 0.10; vec4 t = lay(uW, a * 1.5, 1.7, 0.10, e2, 0.50); c = mix(c, mix(t.rgb, vec3(0.30, 0.03, 0.08), k * 0.25), t.a);
        vec4 tm = lay(uW, a * 1.5 + 0.012 * sin(e2 * 150.0 - uT * 1.3), 1.7, 0.10, -e2 * 1.15, 0.50); c = mix(c, tm.rgb, tm.a * 0.55 * smoothstep(-0.45, -0.02, e2));
        float st = smoothstep(0.08, 0.0, abs(fract((vUv.x * 0.6 + vUv.y) * 0.9 + 0.3) - 0.5) - 0.18); c = mix(c, vec3(1.0, 0.94, 0.92), 0.015 + 0.045 * st);     // a faint sheen on the glass
        gl_FragColor = vec4(c, 1.0); }` });
}
