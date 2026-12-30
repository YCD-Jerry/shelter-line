// The card's programs, before there is anything to draw with them. A level has some two hundred, and a graphics card takes many
// seconds to translate them; three.js can only ask for one once the thing that wears it stands. So the card had nothing to do
// while the level was built, and then everything waited for the card. Now the texts of all programs lie in a file beside the
// chapter (programs.json, written by tools/programs.cjs: the lines they are made of, each once), and are handed over from the first moment on,
// a few at a time, while the level is built. When three.js asks for a program with exactly that text, it is given the one that is ready.
// A text that has changed since the file was written costs nothing but its own translation: that program is made as before.
// To check it: ?late leaves this out; __early says how many were ready, made anew, never asked for.
const COUNT = window.__early = { listed: 0, given: 0, made: 0, left: 0, ready: 0 };
const hash = (t) => { let a = 2166136261, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) + c | 0; } return `${t.length}.${a}.${b}`; }, key = (v, f, b) => `${hash(v)}|${hash(f)}|${b}`;

// url: the file (none: nothing is handed over, and every text three.js asks for is written down in __early.texts); kind(): which of its lists this device draws with; how.first: only the first stretch is built; how.start: only its very beginning; how.none: a later stretch, of which nobody has written down what it needs: nothing is made ahead
// how.turn(), how.kind(): another part is being built, or played, by the same card (two/shell.js): when it is this one's turn, and whether it must go gently, one program at a time; how.done(): all are made; how.many: so many are on their way at once
export function early(gl, url, kind, how = {}) {
  const P = Object.getPrototypeOf(gl), KHR = gl.getExtension('KHR_parallel_shader_compile'), ready = new Map(), wanted = new Set(); let queue = [], over = false;
  // three.js holds a program and its two texts before anybody knows which text it will be: only when it asks for the two to be linked is
  // it known, and from then on its program stands for ours (p.early)
  const own = {}, wrap = (n, f) => { const o = own[n] = P[n]; P[n] = function (...a) { return this === gl ? f.apply(this, a) : o.apply(this, a); }; };
  const make = (v, f, b, p) => { for (const [t, type] of [[v, gl.VERTEX_SHADER], [f, gl.FRAGMENT_SHADER]]) { const s = own.createShader.call(gl, type); own.shaderSource.call(gl, s, t); own.compileShader.call(gl, s); own.attachShader.call(gl, p, s); gl.deleteShader(s); }
    if (b) for (const x of b.split(';')) { const [i, n] = x.split(' '); own.bindAttribLocation.call(gl, p, +i, n); } own.linkProgram.call(gl, p); };
  wrap('createShader', (type) => { const s = own.createShader.call(gl, type); if (s) s.type = type; return s; });
  wrap('shaderSource', (s, t) => { s.text = t; }); wrap('compileShader', () => {});
  wrap('attachShader', (p, s) => { p[s.type === gl.VERTEX_SHADER ? 'v' : 'f'] = s.text; s.text = null; });
  wrap('bindAttribLocation', (p, i, n) => { p.b = (p.b ? p.b + ';' : '') + i + ' ' + n; });
  wrap('linkProgram', (p) => { const v = p.v, f = p.f, b = p.b || '', k = key(v, f, b), r = ready.get(k); p.v = p.f = null; if (COUNT.texts) COUNT.texts.push([v, f, b]);
    if (r) { ready.delete(k); p.early = r; COUNT.given++; } else { wanted.add(k); make(v, f, b, p); COUNT.made++; } });
  for (const n of ['useProgram', 'getProgramParameter', 'getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getUniformBlockIndex', 'uniformBlockBinding', 'getAttachedShaders', 'validateProgram', 'getUniform', 'isProgram'])
    wrap(n, function (p, ...a) { return own[n].call(gl, p && p.early || p, ...a); });
  wrap('deleteProgram', (p) => { if (p && p.early) { own.deleteProgram.call(gl, p.early); p.early = null; } own.deleteProgram.call(gl, p); });

  const done = (p) => { if (KHR) return own.getProgramParameter.call(gl, p, KHR.COMPLETION_STATUS_KHR); return gl.getSyncParameter(p.sync, gl.SYNC_STATUS) === gl.SIGNALED; };
  // (few at a time: the card also draws the waiting screen)
  const feed = async (D) => {
    const { lines } = D, texts = new Array(D.texts.length), text = (i) => { if (texts[i]) return texts[i]; const L = [], R = D.texts[i]; let at = 0; for (let k = 0; k < R.length; k += 2) { at += R[k]; for (let j = 0; j < R[k + 1]; j++) L.push(lines[at++]); } return texts[i] = L.join('\n'); };
    const flight = new Set(), many = KHR ? how.many || 6 : 2, size = (i) => D.texts[D.programs[i][1]].reduce((a, n, k) => k % 2 ? a + n : a, 0); queue = how.none ? [] : (how.start && (D.start || {})[kind()] || how.first && (D.first || {})[kind()] || D.sets[kind()] || []).slice().sort((a, b) => size(b) - size(a)); COUNT.listed = queue.length;      // (the longest first: they take most)
    if (how.turn) await how.turn();
    while ((queue.length || flight.size) && !over && !gl.isContextLost()) {
      const most = how.kind ? await how.kind(many) : many;
      for (const p of flight) if (done(p)) { flight.delete(p); COUNT.ready++; if (p.sync) gl.deleteSync(p.sync); }
      while (queue.length && flight.size < most) { const [v, f, b] = D.programs[queue.shift()], V = text(v), F = text(f), B = b || '', k = key(V, F, B); if (wanted.has(k) || ready.has(k)) continue; const p = own.createProgram.call(gl); make(V, F, B, p); if (!KHR) p.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); ready.set(k, p); flight.add(p); gl.flush(); }
      await new Promise(r => setTimeout(r, 4));
    }
    if (how.done) how.done();
  };
  own.createProgram = P.createProgram; own.isContextLost = P.isContextLost;
  gl.canvas.addEventListener('webglcontextlost', () => { over = true; ready.clear(); });
  // news: the strides of the rehearsal that bring something new (engine/rehearse.js); heard: they are written down
  // sure: nothing at all has been changed since (files.json says what the part is made of now), so the list is complete
  let code = null; const me = { news: null, heard(L) { if (!url) COUNT.news = L; }, sure: () => !!code && !!window.__bring && window.__bring.code === code,
    // the start: what nobody asked for is thrown away
    end() { over = true; COUNT.left = ready.size; for (const p of ready.values()) own.deleteProgram.call(gl, p); ready.clear(); } };
  if (!url) COUNT.texts = []; else fetch(url).then(r => r.ok ? r.json() : null).then(D => { if (!D) return; me.news = (D.news || {})[kind() === 'pc' ? 'pc' : 'phone'] || null; code = D.code; return feed(D); }).catch(e => console.warn('programs.json', e));
  return me;
}
