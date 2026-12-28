#!/usr/bin/env node
// Does every program fit every graphics card? A card under Windows (Direct3D 11) and most phones give one program sixteen pictures; one that wants more is not drawn at all, and nothing says so
// but a line in the console. The computer this is written on allows thirty-two: there all is well, and at Jerry's the houses of Shibuya were missing (2026-12-26).
//   python3 -m http.server 8765                                   in the repository's root, first
//   node levels/your-name/tools/samplers.cjs [--ch 1,2,3,4] [--url http://localhost:8765/levels/your-name/] [--most 16]
// Reads chN/programs.json (made by programs.cjs) and lets the browser's card translate each program: counts the pictures it really uses. Ends with 1 if one wants too many. About a minute a chapter.
const { launch, flags } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const o = flags(process.argv.slice(2), { ch: '1,2,3,4', url: 'http://localhost:8765/levels/your-name/', most: '16' });
(async () => {
  const b = await launch(); let bad = 0;
  await Promise.all(String(o.ch).split(',').map(async (c) => {
    const p = await b.newPage(); await p.goto(o.url + 'files.json');
    const r = await p.evaluate(async ([url, most]) => {
      const D = await (await fetch(url)).json(), T = D.texts.map((R) => { const L = []; let at = 0; for (let k = 0; k < R.length; k += 2) { at += R[k]; for (let j = 0; j < R[k + 1]; j++) L.push(D.lines[at++]); } return L.join('\n'); });
      const g = document.createElement('canvas').getContext('webgl2'), sh = (type, t) => { const s = g.createShader(type); g.shaderSource(s, t); g.compileShader(s); return s; }, KIND = new Set([g.SAMPLER_2D, g.SAMPLER_CUBE, g.SAMPLER_3D, g.SAMPLER_2D_SHADOW, g.SAMPLER_2D_ARRAY, g.SAMPLER_2D_ARRAY_SHADOW, g.SAMPLER_CUBE_SHADOW]), out = [], seen = new Set(); let max = 0, n = 0;
      for (const f of ['EXT_clip_cull_distance', 'WEBGL_clip_cull_distance', 'EXT_color_buffer_float']) g.getExtension(f);
      for (const [v, f] of D.programs) {
        // (few enough named in its text, whether used or not: no need to ask)
        const named = (t) => (t.match(/uniform[^;(]*sampler[^;]*;/g) || []).reduce((a, d) => a + d.split(',').reduce((x, w) => x + (+(/\[\s*(\d+)\s*\]/.exec(w) || [0, 1])[1]), 0), 0); n++; if (seen.has(f) || named(T[f]) + named(T[v]) <= most) continue; seen.add(f);
        const q = g.createProgram(), a = sh(g.VERTEX_SHADER, T[v]), e = sh(g.FRAGMENT_SHADER, T[f]); g.attachShader(q, a); g.attachShader(q, e); g.linkProgram(q); const S = []; if (g.getProgramParameter(q, g.LINK_STATUS)) for (let i = 0, m = g.getProgramParameter(q, g.ACTIVE_UNIFORMS); i < m; i++) { const u = g.getActiveUniform(q, i); if (KIND.has(u.type)) for (let k = 0; k < u.size; k++) S.push(u.name); }
        max = Math.max(max, S.length); if (S.length > most) out.push([(/#define SHADER_NAME (.*)/.exec(T[f]) || [])[1] || '(no name)', S.join(' ')]); g.deleteShader(a); g.deleteShader(e); g.deleteProgram(q); await 0;
      }
      return { n, max, out, asked: seen.size };
    }, [`${o.url}ch${c}/programs.json`, +o.most]);
    console.log(`ch${c}: ${r.n} programs, asked the card about ${r.asked}, of these the fullest has ${r.max} pictures; too many in ${r.out.length}`); for (const [n, S] of r.out) console.log(`   ${n}: ${S}`); if (r.out.length) bad = 1; await p.close();
  }));
  await b.close(); process.exit(bad);
})();
