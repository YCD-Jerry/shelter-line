// The deep (beats 396.2 to 438.1): an original look for the dark of the sim. No slab, no grid: the line runs over
// black still water, and the dark has depth. Under the surface, lights drift at three depths (they slide past each
// other as the camera moves), slow veils of violet and teal far down; a faint sheen of the night sky on top; rings go
// out from the line, and each tap sends one bright ring across the water. It is the night of the same water that
// the mist lifts from in the next place (zone_isle.js).
// world.js calls: deepBuild(ctx) inside finaleSet, deepUpdate(F, ...) every frame, deepTap(F, x, z, t) on taps.
import * as THREE from 'three';

export function deepMat() {
  return new THREE.ShaderMaterial({ fog: false, clipping: true,
    uniforms: { uTop: { value: new THREE.Color(0x03050e) }, uHor: { value: new THREE.Color(0x0a1430) }, uT: { value: 0 }, uHead: { value: new THREE.Vector3() }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) }, uWarm: { value: new THREE.Vector4(0, 0, 0, 0) } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 uTop, uHor, uHead; uniform vec4 uTap, uWarm; uniform float uT; varying vec3 vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n1(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      // lights in one sheet of the depth: one to a cell, each its own size, colour and slow pulse
      vec3 lights(vec2 p, float cell, float rad, float seed) {
        vec2 q = p / cell, i = floor(q), f = fract(q); vec3 acc = vec3(0.0);
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 o = vec2(float(a), float(b)), id = i + o + seed; vec2 c = h2(id); float k = h1(id + 3.7);
          if (k < 0.45) continue;
          vec2 dr = vec2(sin(uT * 0.21 + k * 40.0), cos(uT * 0.17 + k * 23.0)) * 0.16;
          float d = length(o + c + dr - f) * cell, s = rad * (0.5 + k);
          float g = exp(-d * d / (s * s)) + 0.25 * exp(-d / (s * 3.5));
          vec3 col = mix(vec3(0.95, 0.55, 0.85), mix(vec3(0.72, 0.55, 1.0), vec3(1.0, 0.8, 0.55), step(0.8, k)), smoothstep(0.55, 0.95, k));   // (round 16, game thread: the twilight's rose, lavender and gold)
          acc += col * g * (0.6 + 0.4 * sin(uT * (0.7 + k) + k * 60.0)); }
        return acc; }
      void main() {
        #include <clipping_planes_fragment>
        vec3 V = normalize(vW - cameraPosition); float dist = length(vW - cameraPosition);
        vec2 dh = vW.xz - uHead.xz; float d = length(dh);
        float ring = sin(d * 2.4 - uT * 3.2) * exp(-d * 0.2) * smoothstep(0.3, 1.2, d);
        vec2 dt2 = vW.xz - uTap.xy; float td = length(dt2), ta = uT - uTap.z;
        float tr = exp(-(td - ta * 6.5) * (td - ta * 6.5) * 2.4) * exp(-ta * 1.1) * step(0.0, ta);
        vec2 nrm = (d > 0.001 ? dh / d : vec2(0.0)) * ring * 0.05 + (td > 0.001 ? dt2 / td : vec2(0.0)) * tr * 0.14;
        vec2 sl = V.xz / max(-V.y, 0.12) + nrm * 2.5;                       // the ray goes on under the surface, bent a little by the rings
        vec3 col = vec3(0.022, 0.010, 0.05);
        float veil = fb((vW.xz + sl * 22.0) * 0.022 + vec2(uT * 0.006, -uT * 0.004));
        col += mix(vec3(0.26, 0.08, 0.36), vec3(0.07, 0.13, 0.40), smoothstep(0.35, 0.7, fb((vW.xz + sl * 22.0) * 0.013 + 9.0))) * smoothstep(0.42, 0.78, veil) * 0.38;
        col += lights(vW.xz + sl * 14.0, 5.2, 0.16, 31.0) * 0.4;
        col += lights(vW.xz + sl * 6.0, 7.5, 0.24, 17.0) * 0.42;
        col += lights(vW.xz + sl * 1.8, 11.0, 0.3, 5.0) * 0.5;
        float nearK = exp(-d * 0.085); col *= 0.5 + 0.7 * nearK;                                   // the line's own light reaches a little way into the water
        col += vec3(1.0, 0.62, 0.8) * exp(-d * d * 0.12) * 0.05;
        vec3 R = reflect(V, normalize(vec3(nrm.x, 1.0, nrm.y))); float fr = pow(clamp(1.0 + min(V.y, 0.0), 0.0, 1.0), 4.0);
        col += mix(vec3(0.42, 0.15, 0.32), vec3(0.03, 0.015, 0.11), smoothstep(0.0, 0.6, R.y)) * (0.12 + 0.9 * fr);                        // the night sky lying on the surface
        col += vec3(1.0, 0.7, 0.9) * (ring * 0.012 + tr * 0.16);
        float wd = length(vW.xz - uWarm.xy); col += vec3(1.0, 0.72, 0.42) * exp(-wd * wd / 60.0) * 0.28 * uWarm.w;   // the memory's lamp on the water
        col = mix(col, vec3(0.07, 0.03, 0.15), smoothstep(120.0, 420.0, dist));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });
}
// ctx: { world, Y, add, F, VOID, ISLE }
export function deepBuild(ctx) {
  const { world, Y, add, F, VOID, ISLE } = ctx, c = world.posAt((VOID + ISLE) / 2);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), deepMat()); sea.position.set(c.x, Y - 0.012, c.z); sea.frustumCulled = false;
  add('void', sea, VOID, 6, false); F.deep = sea;
  if (F.memory) { F.memory.y = Y + 0.45; F.memory.g.position.y = F.memory.y; sea.material.uniforms.uWarm.value.set(F.memory.g.position.x, F.memory.g.position.z, 0, 1); }   // the memory hovers over the water, its lamp on it
}
export function deepUpdate(F, t, head, skyU) {
  if (!F.deep || !F.deep.visible) return;
  const u = F.deep.material.uniforms; u.uT.value = t; if (head) u.uHead.value.set(head.x, 0, head.z);
}
export function deepTap(F, x, z, t) { if (F.deep) F.deep.material.uniforms.uTap.value.set(x, z, t, 0); }
