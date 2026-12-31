// The card's programs, before there is anything to draw with them. A level has some two hundred, and a graphics card takes many
// seconds to translate them; three.js can only ask for one once the thing that wears it stands. So the card had nothing to do
// while the level was built, and then everything waited for the card. Now the texts of all programs lie in a file beside the
// chapter (programs.json, written by tools/programs.cjs: the lines they are made of, each once), and are handed over from the first moment on,
// a few at a time, while the level is built. When three.js asks for a program with exactly that text, it is given the one that is ready.
// A text that has changed since the file was written costs nothing but its own translation: that program is made as before.
// What three.js asks for and is not there yet is not handed to the card at once either, or a slow one would have a hundred to do before the first picture: it stands in the same line,
// in the order it is needed (order), and whoever really needs one (it is to be drawn) gets it there and then. pending: how many that were asked for are not ready.
// To check it: ?late leaves this out; __early says how many were ready, made anew, never asked for, needed before they were there (forced).
export const SOON = { soon: true };
const COUNT = window.__early = { listed: 0, given: 0, made: 0, left: 0, ready: 0, forced: 0 };
const hash = (t) => { let a = 2166136261, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) + c | 0; } return `${t.length}.${a}.${b}`; }, key = (v, f, b) => `${hash(v)}|${hash(f)}|${b}`;

// url: the file (none: nothing is handed over, and every text three.js asks for is written down in __early.texts); kind(): which of its lists this device draws with; how.first: only the first stretch is built; how.start: only its very beginning; how.none: a later stretch, of which nobody has written down what it needs: nothing is made ahead
// how.turn(), how.kind(): another part is being built, or played, by the same card (two/shell.js): when it is this one's turn, and whether it must go gently, one program at a time; how.done(): all are made; how.many: so many are on their way at once
export function early(gl, url, kind, how = {}) {
  const P = Object.getPrototypeOf(gl), KHR = gl.getExtension('KHR_parallel_shader_compile'), ready = new Map(), wanted = new Set(); let me, queue = [], over = false, asked = [], sorted = true, wake = null, lazy = true, list = () => false, most = KHR ? how.many || 6 : 2; const waits = new Set();      // (queue: from the list; asked: what three.js has asked for since; waits: asked for and not ready)
  // three.js holds a program and its two texts before anybody knows which text it will be: only when it asks for the two to be linked is
  // it known, and from then on its program stands for ours (p.early)
  const own = {}, wrap = (n, f) => { const o = own[n] = P[n]; P[n] = function (...a) { return this === gl ? f.apply(this, a) : o.apply(this, a); }; };
  const make = (v, f, b, p) => { for (const [t, type] of [[v, gl.VERTEX_SHADER], [f, gl.FRAGMENT_SHADER]]) { const s = own.createShader.call(gl, type); own.shaderSource.call(gl, s, t); own.compileShader.call(gl, s); own.attachShader.call(gl, p, s); gl.deleteShader(s); }
    if (b) for (const x of b.split(';')) { const [i, n] = x.split(' '); own.bindAttribLocation.call(gl, p, +i, n); } own.linkProgram.call(gl, p); };
  wrap('createShader', (type) => { const s = own.createShader.call(gl, type); if (s) s.type = type; return s; });
  wrap('shaderSource', (s, t) => { s.text = t; }); wrap('compileShader', () => {});
  wrap('attachShader', (p, s) => { p[s.type === gl.VERTEX_SHADER ? 'v' : 'f'] = s.text; s.text = null; });
  wrap('bindAttribLocation', (p, i, n) => { p.b = (p.b ? p.b + ';' : '') + i + ' ' + n; });
  wrap('linkProgram', (p) => { const v = p.v, f = p.f, b = p.b || '', k = key(v, f, b), r = ready.get(k); p.v = p.f = null; if (COUNT.texts) COUNT.texts.push(Object.assign([v, f, b], { p }));
    if (r) { ready.delete(k); p.early = r; COUNT.given++; if (!ripe(r)) waits.add(p); } else { wanted.add(k); COUNT.made++; if (lazy && !over) { p.todo = [v, f, b]; p.rank = me.soft ? -1e5 : undefined; asked.push(p); sorted = false; waits.add(p); if (wake) wake(); } else make(v, f, b, p); } });
  // (there and then: the card is asked for it now, in front of all others. soft: whoever asks can do without it for now, unready.js: it is not waited for, and comes next in line)
  const real = (p) => { if (me.soft && p && waits.has(p) && (p.todo || !ripe(p.early || p))) throw SOON; if (p && p.todo) { const [v, f, b] = p.todo; p.todo = null; COUNT.forced++; make(v, f, b, p); } return p && p.early || p; };
  // is it translated? A browser that cannot say (no KHR) has done what stood before a flag in the line when it has come to the flag
  const flag = (p) => { if (!KHR) p.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); }, ripe = (p) => { if (KHR) return own.getProgramParameter.call(gl, p, KHR.COMPLETION_STATUS_KHR); if (p.sync && gl.getSyncParameter(p.sync, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(p.sync); p.sync = null; } return !p.sync; };
  for (const n of ['useProgram', 'getProgramParameter', 'getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getUniformBlockIndex', 'uniformBlockBinding', 'getAttachedShaders', 'validateProgram', 'getUniform', 'isProgram'])
    wrap(n, function (p, ...a) { if (p && p.todo && KHR && a[0] === KHR.COMPLETION_STATUS_KHR && n === 'getProgramParameter') return false; return own[n].call(gl, real(p), ...a); });
  wrap('deleteProgram', (p) => { if (p) { p.todo = null; p.gone = true; waits.delete(p); } if (p && p.early) { own.deleteProgram.call(gl, p.early); p.early = null; } own.deleteProgram.call(gl, p); });

  // (few at a time: the card also draws the waiting screen. First what three.js has asked for already, in the order it is needed; then the list: the small ones first, those of the picture's last touches, which every picture needs, then as they were written down)
  const flight = new Set(), first = () => { if (!sorted) { asked.sort((a, b) => (b.rank ?? 1e9) - (a.rank ?? 1e9)); sorted = true; } return asked[asked.length - 1]; }, next = () => { while (asked.length) { first(); const p = asked.pop(); if (p.todo) return p; } return null; };
  const pump = async () => {
    while (!over && !gl.isContextLost()) {
      // (calm: a song is being played already. What it needs only later goes singly, with a pause: the card is busy with the picture)
      const calm = me.calm !== null && !!asked.length && (first().rank ?? 1e9) > me.calm(), n = calm ? 1 : how.kind ? await how.kind(most) : most; if (over) break; if (calm && !flight.size) await new Promise(r => setTimeout(r, 80));
      for (const p of flight) if (p.gone || ripe(p)) { flight.delete(p); COUNT.ready++; }
      // (each: at most so many handed over in one round)
      for (let k = me.each; flight.size < n && k > 0; k--) { const p = next(); if (p) { const [v, f, b] = p.todo; p.todo = null; make(v, f, b, p); flag(p); flight.add(p); gl.flush(); } else if (!list()) break; }
      if (!flight.size && !queue.length) { if (how.done) how.done(); if (!asked.length) await new Promise(r => { wake = r; }); wake = null; continue; }
      await new Promise(r => setTimeout(r, 4));
    }
  };
  const feed = (D) => {
    const { lines } = D, texts = new Array(D.texts.length), text = (i) => { if (texts[i]) return texts[i]; const L = [], R = D.texts[i]; let at = 0; for (let k = 0; k < R.length; k += 2) { at += R[k]; for (let j = 0; j < R[k + 1]; j++) L.push(lines[at++]); } return texts[i] = L.join('\n'); };
    const size = (i) => D.texts[D.programs[i][1]].reduce((a, n, k) => k % 2 ? a + n : a, 0), L = how.none ? [] : (how.start && (D.start || {})[kind()] || how.first && (D.first || {})[kind()] || D.sets[kind()] || []); queue = [...L.filter(i => size(i) < 400), ...L.filter(i => size(i) >= 400)]; COUNT.listed = queue.length;
    list = () => { while (queue.length) { const [v, f, b] = D.programs[queue.shift()], V = text(v), F = text(f), B = b || '', k = key(V, F, B); if (wanted.has(k) || ready.has(k)) continue; const p = own.createProgram.call(gl); make(V, F, B, p); flag(p); ready.set(k, p); flight.add(p); gl.flush(); return true; } return false; }; if (wake) wake();
  };
  own.createProgram = P.createProgram; own.isContextLost = P.isContextLost;
  gl.canvas.addEventListener('webglcontextlost', () => { over = true; if (wake) wake(); ready.clear(); });
  // news: the strides of the rehearsal that bring something new (engine/rehearse.js); heard: they are written down
  // sure: nothing at all has been changed since (files.json says what the part is made of now), so the list is complete
  let code = null; me = { soft: false, calm: null, each: Infinity, news: null, heard(L) { if (!url) COUNT.news = L; }, sure: () => !!code && !!window.__bring && window.__bring.code === code,
    // which of them is needed first: rank(program), the smallest first (main.js: the beat)
    order(rank) { if (COUNT.texts) for (const t of COUNT.texts) t.rank = rank(t.p); for (const p of asked) p.rank = Math.min(p.rank ?? 1e9, rank(p)); sorted = false; },
    pending() { for (const p of waits) if (!p.todo && ripe(p.early || p)) waits.delete(p); return waits; },
    // is this one (three.js's) asked for and not ready?
    late: (q) => waits.has(q.program) && (!!q.program.todo || !ripe(q.program.early || q.program)),
    // so many at once from now on
    pace(n) { most = Math.max(1, n); },
    // the list is not gone on with: what is needed is known by now
    drop() { queue = []; },
    // the start: what nobody asked for is thrown away. What was asked for and is not ready goes on
    end() { queue = []; COUNT.left = ready.size; for (const p of ready.values()) own.deleteProgram.call(gl, p); ready.clear(); },
    // all is there: what is asked for from now on is wanted at once
    settle(v = true) { lazy = !v; } };
  if (how.turn) { let on = false; const { kind } = how; how.turn().then(() => { on = true; if (wake) wake(); }); how.kind = async (n) => { while (!on && !asked.length && !over) await new Promise(r => { wake = r; }); wake = null; return kind ? kind(n) : n; }; }      // (what three.js has asked for already need not wait for its turn)
  if (!url) COUNT.texts = []; else fetch(url).then(r => r.ok ? r.json() : null).then(D => { if (!D) return; me.news = (D.news || {})[kind() === 'pc' ? 'pc' : 'phone'] || null; code = D.code; feed(D); }).catch(e => console.warn('programs.json', e));
  pump(); return me;
}
