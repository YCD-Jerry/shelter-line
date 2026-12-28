// Somebody goes: from the head down they come apart into small lights, and nobody is there any more. Twice in this chapter: he at
// dusk, when the sun is down, and she in the pale place, when the cord lets go.
//   goes(W, figure, { from, to, colour, id })      beats; the figure is one of duo.js, standing in the world already
import * as THREE from 'three';
import { held } from 'models/core.js';
import { SKIN, EDGE } from 'places/ink.js';
import { motes } from 'places/air.js';
import { clamp } from 'places/land.js';

const EATEN = 'vec3 c_ = floor(vGo * 46.0); float g_ = vGo.y + 0.30 * pow(fract(sin(dot(c_, vec3(12.9, 78.2, 37.7))) * 43758.5), 1.6); if (g_ > gK) discard;', TOP = 2.05;
export function goes(W, o, { from, to, colour = 0xffd9a0, id = 'a', add = true }) {
  const k = held({ value: TOP }), c = { value: new THREE.Color(colour) }, x = { program: 'goes', uniforms: { gK: k, gC: c }, head: '\nvarying vec3 vGo;', vertex: ' vGo = transformed;', decl: '\nvarying vec3 vGo; uniform float gK; uniform vec3 gC;', colour: `${EATEN} { float e_ = smoothstep(gK - 0.07, gK, g_); own_ = mix(own_, gC * 2.4, e_); lit_ = mix(lit_, gC * 2.4, e_); }` };
  const skin = SKIN(' goes ' + id, x), edge = EDGE(' goes ' + id, x);
  if (!edge.userData.goes) { edge.userData.goes = true; const old = edge.onBeforeCompile; edge.onBeforeCompile = (s) => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + x.decl).replace('#include <opaque_fragment>', `{ ${EATEN} }\n#include <opaque_fragment>`); }; }
  o.children[0].material = skin; o.children[1].material = edge;
  const air = motes(W, { colour, seed: 21, size: 0.13, n: 0, op: 0.95, drift: [0.15, 0.5, 0.05], spread: 0.9, up: 1.5, add }), s = o.scale.x, n = 14;
  for (let i = 0; i < n; i++) W.at(from + (to - from) * i / n, () => air.burst(o.position.x, o.position.y + s * 1.6 * (1 - i / n), o.position.z, 13));
  W.each((b) => { const t = clamp((b - from) / (to - from)); k.value = t > 0 ? TOP - (TOP + 0.15) * t : 9; o.visible = t < 1; o.children[0].castShadow = t < 0.5; });
}
