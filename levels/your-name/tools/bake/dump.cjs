// One place of a chapter, as it stands in the game, written out for Blender: every shape once, every thing with the
// matrices it is drawn with, its colours, its pictures. bake.py and shot.py read it.
//
//   node tools/bake/dump.cjs --ch ch2 --at 361 --only 355,384 --place 31 --out /tmp/lane
//   HOST: where the repo is served (http://localhost:8765)
const fs = require('fs'), path = require('path'), c = require('../../../../skills/dancing-line-fan-level/scripts/common.cjs');
const A = {}; process.argv.slice(2).forEach((a, i, L) => { if (a.startsWith('--')) A[a.slice(2)] = L[i + 1]; });
const out = A.out, HOST = process.env.HOST || 'http://localhost:8765'; fs.mkdirSync(out, { recursive: true });

const collect = async ([place, at]) => {
  const V = window.__review, W = V.world; if (isNaN(+place)) place = W.places.findIndex(p => p.id === place); else place = +place; const geos = new Map(), mats = new Map(), pics = new Map(), things = [];
  const bin = async (name, a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); await window.__save(name, btoa(s)); };
  const plain = (at) => { const n = at.count, k = at.itemSize, a = new Float32Array(n * k), g = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) a[i * k + j] = at[g[j]](i); return a; };
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  // (a picture is often let go once the card has it: it is read back from the card)
  const T3 = V.THREE, R = V.renderer, quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: { t: { value: null }, s: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; uniform float s; varying vec2 u; void main() { vec4 c = textureLod(t, u, 0.0); if (s > 0.5) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c.rgb)); gl_FragColor = c; }', depthTest: false, blending: T3.NoBlending })), qs = new T3.Scene(), qc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const pic = async (t) => { if (!t) return null; if (pics.has(t)) return pics.get(t); const id = pics.size; pics.set(t, id); const im = t.image || {}, gl = R.getContext(); let w = im.width, h = im.height; w = w || 1024; h = h || 1024;
    const rt = new T3.WebGLRenderTarget(w, h, { depthBuffer: false }), px = new Uint8Array(w * h * 4); quad.material.uniforms.t.value = t; quad.material.uniforms.s.value = t.colorSpace === 'srgb' ? 1 : 0; const was = R.getRenderTarget(), ac = R.autoClear; R.setRenderTarget(rt); R.autoClear = true; R.render(qs, qc); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(was); R.autoClear = ac; rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), D = g.createImageData(w, h); for (let y = 0; y < h; y++) D.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(D, 0, 0); await window.__save(`pic${id}.png`, cv.toDataURL('image/png').split(',')[1]); return id; };
  const mat = async (m) => { if (mats.has(m)) return mats.get(m).id; const q = { id: mats.size, type: m.type, name: m.name, key: String(m.customProgramCacheKey ? m.customProgramCacheKey() : '').slice(0, 80), color: m.color ? m.color.toArray() : null, emissive: m.emissive ? m.emissive.toArray().map(v => v * m.emissiveIntensity) : null, rough: m.roughness, metal: m.metalness, vc: !!m.vertexColors, side: m.side, clear: !!m.transparent, op: m.opacity, cut: m.alphaTest }; mats.set(m, q);
    q.map = await pic(m.map); q.glow = await pic(m.emissiveMap); q.normal = await pic(m.normalMap); return q.id; };
  const list = []; W.root.traverse(o => { if (o.isMesh && seen(o)) list.push(o); });
  for (const o of list) {
    let top = o; while (top.parent && top.parent !== W.root) top = top.parent; let pl; for (let p = o; p && p !== W.root && pl === undefined; p = p.parent) { pl = p.userData.place; if (p.parent !== W.root) top = p; } if (pl !== place) continue;       // (big ones stand in a group of their own, world.js uncut())
    const g = o.geometry, m = [].concat(o.material)[0]; if (!g.attributes.position || (o.isInstancedMesh && !o.count)) continue; const key = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; if (/ink (skin|edge)/.test(key)) continue;
    if (!geos.has(g)) { const id = geos.size, q = { id, at: {} }; geos.set(g, q); for (const k in g.attributes) { q.at[k] = [g.attributes[k].itemSize, g.attributes[k].count]; await bin(`g${id}.${k}.f32`, plain(g.attributes[k])); } if (g.index) { const a = new Uint32Array(g.index.count); for (let i = 0; i < a.length; i++) a[i] = g.index.getX(i); await bin(`g${id}.index.u32`, a); q.index = a.length; } q.draw = [g.drawRange.start, Number.isFinite(g.drawRange.count) ? g.drawRange.count : -1]; }
    o.updateWorldMatrix(true, false); const t = { geo: geos.get(g).id, mat: await mat(m), name: o.name, top: top.name === 'uncut' && o.parent ? o.parent.name : top.name, world: o.matrixWorld.toArray(), cast: o.castShadow };
    if (o.isInstancedMesh) { t.count = o.count; await bin(`i${things.length}.f32`, new Float32Array(o.instanceMatrix.array.slice(0, o.count * 16))); if (o.instanceColor) { t.dyed = true; await bin(`c${things.length}.f32`, plain(o.instanceColor).slice(0, o.count * 3)); } }
    things.push(t);
  }
  const s = W.sun, h = W.hemi, cam = V.camera;
  // the lane this place's line runs along
  const way = []; for (let b = at - 12; b < at + 40; b += 0.25) { try { const p = V.pathAt(b); way.push([b, p.x, p.y, p.z]); } catch {} }
  return { place, things, geos: [...geos.values()], mats: [...mats.values()], sun: { from: s.position.toArray(), to: s.target.position.toArray(), color: s.color.toArray(), k: s.intensity }, hemi: { sky: h.color.toArray(), ground: h.groundColor.toArray(), k: h.intensity }, cam: { m: cam.matrixWorld.toArray(), fov: cam.fov, aspect: cam.aspect }, way };
};
(async () => {
  const br = await c.launch(), at = +A.at, { page, errors } = await c.openGame(br, `${HOST}/levels/your-name/${A.ch}/`, { mute: true, auto: true, fixed: true, tiles: 1, from: c.fromBar(at), at, only: A.only }, { viewport: c.size(A.size || '1280x720'), clock: true, timeout: 280000 });
  let n = 0; await page.exposeFunction('__save', (name, b64) => { const b = Buffer.from(b64, 'base64'); n += b.length; fs.writeFileSync(path.join(out, name), b); });
  await page.evaluate(v => { window.__batchOff = window.__twinsOff = window.__cullOff = true; window.__review.hold(v); }, at); await c.advance(page, at);
  const r = await page.evaluate(collect, [A.place, at]); fs.writeFileSync(path.join(out, 'scene.json'), JSON.stringify(r));
  console.log(`${r.things.length} things, ${r.geos.length} shapes, ${r.mats.length} materials, ${(n / 1048576).toFixed(1)} MB`, [...new Set(errors)].slice(0, 5)); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
