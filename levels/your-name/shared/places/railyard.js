// A yard of many tracks beside a street, for one who looks over it: what the tracks lie in, the rails, the trains.
//
//   bed(lay, { at, tracks, night, name })      the paint of its ground: lay from streetside.js ground(); tracks: how far to the right each lies (at: the place's frame)
//   rails(at, tracks, u0, u1)                  two rails to every track, worn bright on top
//   trainsOn(W, { at, RY, y, size, B0, u0, u1, glow }, [{ s, dir, band, from, v, cars }])
//       y: the top of the rails; size: how much larger than life; dir 1 away along u, -1 back; from: where it is at B0, v metres a beat; it comes round again
//       glow: { value } 0 by day .. 1 by night: its rooms and its lamps
import * as THREE from 'three';
import { rowCar, rowMat } from 'models/railcar.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';
import { Glows } from './rails.js';

const PI = Math.PI;
// ballast heaped to the ends of the sleepers, brown under the rails where the brakes have rained iron on it for sixty years; sleepers of concrete, some still of wood; a duct for the cables between every other pair, a trodden path beside it, weeds
export function bed(lay, { at, tracks, night = false, name }) {
  const o = at(0, 0), a = at(1, 0), f = (v) => v.toFixed(4), step = tracks[1] - tracks[0], n = tracks.length;
  return lay(`{ vec2 d = p - vec2(${f(o.x)}, ${f(o.z)}), f = vec2(${f(a.x - o.x)}, ${f(a.z - o.z)}), q = vec2(dot(d, f), dot(d, vec2(-f.y, f.x))); float t = (q.y - ${f(tracks[0])}) / ${f(step)}, i = clamp(floor(t + 0.5), 0.0, ${f(n - 1)}), r = (t - i) * ${f(step)}, m = abs(r), e = max(fwidth(q.x), fwidth(q.y)), near = 1.0 - smoothstep(0.12, 0.5, e), mid = 1.0 - smoothstep(0.45, 1.4, e);
    float g1 = gN(p * 3.1), g2 = gN(p * 7.3), g3 = gN(p * 15.0), big = gN(p * 0.11) * 0.6 + gN(p * 0.37 + 4.0) * 0.4; c *= (0.80 + 0.40 * big) * (1.0 + near * (0.55 * (g2 - 0.5) + 0.75 * (g3 - 0.5)) + mid * 0.5 * (g1 - 0.5)); c *= mix(vec3(1.0), vec3(0.90, 0.95, 1.08), step(0.5, gH(vec2(i, 4.0))) * 0.8);
    float rust = smoothstep(3.0, 0.9, m) * (0.55 + 0.45 * gN(vec2(q.x * 0.05, i * 7.0))); c = mix(c, c * vec3(0.78, 0.55, 0.42), rust * 0.75); c *= 1.0 - 0.32 * smoothstep(0.75, 0.0, m) * (0.5 + 0.8 * gN(vec2(q.x * 0.16, i * 3.0)));
    float k = q.x / 1.25, id = floor(k), x = fract(k), h = gH(vec2(id, i + 2.0)), wood = step(0.62, gH(vec2(floor(q.x / 70.0), i + 9.0))); float tie = smoothstep(0.16, 0.16 + e, x) * smoothstep(0.64 + e, 0.64, x) * smoothstep(2.15 + e, 2.12, m); tie = mix(0.45 * step(m, 2.14), tie, mid); vec3 sl = mix(vec3(0.52, 0.50, 0.47), vec3(0.17, 0.125, 0.10), wood) * (0.78 + 0.4 * h) * (0.86 + 0.28 * g1) * ${night ? '0.62' : '1.0'}; sl = mix(sl, sl * vec3(0.72, 0.55, 0.45), smoothstep(0.5, 0.0, abs(m - 1.05)) * 0.7); c = mix(c, sl, tie * (0.86 - 0.35 * smoothstep(0.55, 0.8, g2) * near));
    c *= 1.0 - 0.42 * smoothstep(0.42, 0.12, abs(m - 1.05)); c *= 1.0 - 0.20 * mid * (1.0 - tie) * smoothstep(2.4, 1.9, m);                                                // between the sleepers, and beside the rails, it lies deeper
    float w = m - ${f(step / 2)}, side = step(0.5, fract(i * 0.5 + (r > 0.0 ? 0.0 : 0.5) + 0.25)); float duct = side * smoothstep(0.42 + e, 0.42, abs(w + 0.45)); c = mix(c, vec3(0.50, 0.49, 0.47) * (0.85 + 0.25 * gN(vec2(q.x * 0.8, 3.0))) * (1.0 - 0.45 * mid * gLine(fract(q.x / 2.0) * 2.0 - 0.03, 0.06)) * ${night ? '0.62' : '1.0'}, duct * 0.9);
    c = mix(c, c * 1.16 + 0.015, (1.0 - side) * smoothstep(0.9, 0.3, abs(w)) * 0.7); float weed = smoothstep(0.62, 0.78, gN(p * 0.42 + 30.0)) * smoothstep(0.35, 0.7, gN(p * 2.7)) * smoothstep(1.9, 2.8, m); c = mix(c, vec3(0.17, 0.22, 0.09) * (0.7 + 0.7 * g2), weed * 0.8); rough = 0.95; }`, { colour: night ? 0x6a6470 : 0x94887e, name });
}

// a rail: rust on its sides, and on top a band no wider than a hand that every wheel has polished: it holds the sky
const railMat = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); m.customProgramCacheKey = () => 'rail';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTop; varying float vTop; varying vec3 vRw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTop = aTop; vRw = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTop; varying vec3 vRw;\n' + SKY_GLSL).replace('#include <opaque_fragment>', `{ vec3 r = reflect(normalize(vRw - cameraPosition), vec3(0.0, 1.0, 0.0)); outgoingLight = mix(outgoingLight, skyCol(normalize(r), 0.0) * 0.92 + 0.04 * outgoingLight, vTop * 0.88); }\n#include <opaque_fragment>`); }; return m; };
export function rails(at, tracks, u0, u1, { gauge = 1.05 } = {}) {
  const P = [], N = [], C = [], T = [], I = [], n = Math.ceil((u1 - u0) / 40), H = 0.26, quad = (pts, no, c, top) => { const b = P.length / 3; for (const p of pts) { P.push(...p); N.push(...no); C.push(c[0], c[1], c[2]); T.push(top); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }, o = at(0, 0), r1 = at(0, 1), R = [r1.x - o.x, 0, r1.z - o.z];
  for (const s of tracks) for (const e of [-gauge, gauge]) for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, p = (u, d, y) => { const q = at(u, s + e + d); return [q.x, y, q.z]; }, RUST = [0.13, 0.066, 0.036]; quad([p(a, 0.09, H), p(b, 0.09, H), p(b, -0.09, H), p(a, -0.09, H)], [0, 1, 0], [0.55, 0.55, 0.57], 1); quad([p(a, 0.09, 0), p(b, 0.09, 0), p(b, 0.09, H), p(a, 0.09, H)], R, RUST, 0); quad([p(b, -0.09, 0), p(a, -0.09, 0), p(a, -0.09, H), p(b, -0.09, H)], R.map((v) => -v), RUST, 0); }
  // (whichever way the frame turns, the top must look up)
  { const [a, b, c] = [I[0], I[1], I[2]].map((i) => [P[i * 3], P[i * 3 + 2]]); if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
  const g = new THREE.BufferGeometry(), F = (k, a, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); F('position', P, 3); F('normal', N, 3); F('color', C, 3); F('aTop', T, 1); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, railMat()); m.name = 'rails'; m.receiveShadow = true; return m;
}

export function trainsOn(W, { at, RY, y, size, B0, u0, u1, glow }, list) {
  const LONG = 19.7 * size, all = [[], [], []], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(size, size, size), OUT = new THREE.Matrix4().makeScale(0, 0, 0), y1 = y + 1.13 * size, col = new THREE.Color(), pane = { value: new THREE.Vector3() }, tone = { value: new THREE.Vector3(1, 1, 1) }, lights = new Glows(W, list.length * 4);
  list.forEach((t, n) => { const N = t.cars || 6; t.span = u1 - u0 + N * LONG; for (let i = 0; i < N; i++) { const end = i === 0 || i === N - 1; all[end ? 2 : i % 2 ? 1 : 0].push({ t, i, N, id: (n * 13 + i * 7) % 97 / 97, back: i === N - 1, lamp: end ? [lights.next(), lights.next()] : null }); } });
  const mat = rowMat({ pane, tone }), ims = all.map((A, kind) => { const g = rowCar(kind).clone(), B = new Float32Array(A.length * 3), id = new Float32Array(A.length); A.forEach((q, i) => { col.set(q.t.band).toArray(B, i * 3); id[i] = q.id; }); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(id, 1)); const im = new THREE.InstancedMesh(g, mat, A.length); im.name = 'trains'; im.userData.hangs = 'on its rails'; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; W.add(im); return im; });
  W.each((b) => { const k = glow.value; pane.value.set(0.95 + 1.45 * k, 0.95 + 1.10 * k, 0.95 + 0.45 * k); tone.value.set(1 - 0.60 * k, 1 - 0.57 * k, 1 - 0.46 * k);
    all.forEach((A, kind) => { A.forEach(({ t, i, N, back, lamp }, j) => { const run = (((t.from + (b - B0) * t.v) % t.span) + t.span) % t.span, head = t.dir > 0 ? u0 + run : u1 - run, u = head - t.dir * (i + 0.5) * LONG, on = u > u0 + LONG / 2 && u < u1 - LONG / 2; if (!on) { ims[kind].setMatrixAt(j, OUT); if (lamp) for (const f of lamp) f(0, -99, 0, 0.01, 0, 0); return; }
      const p = at(u, t.s), turn = (t.dir > 0) === back ? PI : 0; ims[kind].setMatrixAt(j, M.compose(V.set(p.x, y1, p.z), Q.setFromAxisAngle(UP, RY + turn), S)); if (lamp) lamp.forEach((f, e) => { const w = at(u - 10.0 * size, t.s + (e ? 1 : -1) * 0.88 * size), us = (t.dir < 0) !== back; us ? f(w.x, y1 + 0.78 * size, w.z, 1.6 + 1.6 * k, back ? 0xff2a1c : 0xfff0cc, (0.35 + 1.5 * k) * (back ? 0.8 : 1)) : f(0, -99, 0, 0.01, 0, 0); }); }); ims[kind].instanceMatrix.needsUpdate = true; }); });
  return ims;
}
