// A phone's pictures. A card in a phone has the page's memory to itself with everything else, and closes the page when
// there is no more; its screen has fewer dots than most of our pictures were made for. So before anything is sent, every
// large picture is made half as wide and half as high there: a quarter of the memory, and small enough to be sent when it is
// needed and given back after (stream.js keeps what is larger from the start to the end). The scenes need to do nothing.
// Left as they are: pictures that are tables (read dot by dot, or without smaller copies), those a shader reads at a size it
// names itself (textureLod, textureSize), and texture.userData.whole = true: something that must be read, close to the lens.
// To see the level without this: ?whole
import * as THREE from 'three';

const LARGE = 3e5;                    // dots: 512 x 512 stays
const NAMED = /\b(?:textureLod|textureSize|texelFetch|textureLodOffset)\s*\(\s*(\w+)/g;

// the pictures a shader reads in such a way, by the names it has for them
function named(gl, p, seen) {
  if (!p) return new Set(); let S = seen.get(p.id); if (S) return S; seen.set(p.id, S = new Set());
  const text = p.program.todo ? p.program.todo.slice(0, 2) : (gl.getAttachedShaders(p.program) || []).map(s => gl.getShaderSource(s) || ''); for (const t of text) for (const m of t.matchAll(NAMED)) S.add(m[1]);      // (todo: it stands in line still, early.js)
  return S;
}
function half(i) {
  if (i.data) { const w = i.width >> 1, h = i.height >> 1, n = i.data.length / (i.width * i.height), row = i.width * n, A = i.data, B = new A.constructor(w * h * n); for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0, f = y * 2 * row + x * 2 * n; k < n; k++, f++) B[o++] = (A[f] + A[f + n] + A[f + row] + A[f + row + n] + 2) >> 2; return { data: B, width: w, height: h }; }
  const c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c;
}

export function smaller(renderer, scene) {
  const gl = renderer.getContext(), prop = renderer.properties, done = new Set(), keep = new Set(), all = new Set(), seen = new Map(); let won = 0;
  scene.traverse(o => { for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) { if (done.has(m)) continue; done.add(m);
    const q = prop.has(m) ? prop.get(m) : null, own = named(gl, q && q.currentProgram, seen), see = (t, k) => { if (t && t.isTexture) { all.add(t); if (own.has(k)) keep.add(t.source); } };
    for (const k in m) see(m[k], k); for (const U of [m.uniforms, q && q.uniforms]) if (U) for (const k in U) { const v = U[k] && U[k].value; if (Array.isArray(v)) for (const t of v) { if (t && t.isTexture) keep.add(t.source); } else see(v, k); } } });
  const halved = new Set();
  for (const t of all) {
    const i = t.image; if (!i || !i.width || t.isRenderTargetTexture || t.isCompressedTexture || t.isVideoTexture || t.isCubeTexture || t.userData.whole || t.type !== THREE.UnsignedByteType || t.minFilter < THREE.NearestMipmapNearestFilter || keep.has(t.source)) continue;
    const S = t.source, was = halved.has(S); if (!was && !(i.width * i.height > LARGE) || i.width % 2 || i.height % 2) { if (!was) continue; }
    if (t.mipmaps.length > 1) { t.mipmaps = t.mipmaps.slice(1); if (!was) { won += i.width * i.height * 4; t.image = t.mipmaps[0]; } }      // (it brought its own smaller copies along: the first is left out)
    else if (!was) { won += i.width * i.height * 4; t.image = half(i); }
    halved.add(S); if (prop.has(t)) t.dispose(); t.needsUpdate = true;
  }
  return won;                         // (bytes of memory, without the smaller copies)
}
