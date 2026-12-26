// The whole chapter, looked at by the machine it runs on: without a sound, without a hand, one picture for every beat. It
// says where the picture is one white or one black sheet, where a number in it is broken, and where it looks different
// once the player has fallen. All of that has happened: a graphics card drew black what the cloud drew well, and a first run
// was right while every run after a fall was white.
//
//   ?check in the address (?check=4: every fourth beat, ?check=0.5&span=150,165: only these beats, closely), or the word
//   "check" typed on the title screen. The page of the whole film goes on through all its chapters. Always on a page that was
//   opened for it: the first run must be a first run
//   window.__check: what was found; tools/check.cjs runs it in the cloud, before every new version of a page
//
// It plays twice, once straight through and once like a player: falls at the start, before anything was lit, and again
// behind every save point. The clock is in its hands, so a run takes as long as its pictures take to draw.
// White on purpose is written down in the chapter's level.js: pale: [[from, to], ...] in beats, [from, to, 1] for a flash that
// covers the whole picture.
import { START, OPEN, END, SPB, secAt, pctAt } from './path.js';
import { CHART } from './chart.js';
import { at } from './ui.js';
import { load, save } from './store.js';
import { LEVEL } from 'level/level.js';

const WHITE = 0.9, BLACK = 0.03, SHEET = { white: 0.35, black: 0.85 }, OTHER = 0.05;      // a dot at least so light, at most so dark (0..1); how much of the picture they may cover; how far it may differ after a fall
const SAY = { white: '发白', black: '发黑', broken: '画面里有坏点', changed: '摔过以后变了样' };
const quiet = new MessageChannel(), breath = () => new Promise(r => { quiet.port1.onmessage = r; quiet.port2.postMessage(0); }), rest = (ms) => new Promise(r => setTimeout(r, ms));      // (breath: a hidden page is let go on too, its timers would sleep)

// V: window.__review. every: beats between two pictures. from, to: pictures only between these beats
export async function check(V, every = 1, [from = OPEN, to = END] = []) {
  const { renderer, post } = V, gl = renderer.getContext(), H = 72, W = Math.round(H * innerWidth / innerHeight), t0 = performance.now(), real = performance.now.bind(performance), rows = [], first = new Map();
  let vt = t0; performance.now = () => vt; addEventListener('visibilitychange', (e) => e.stopImmediatePropagation(), true);
  const step = (ms, blind = true) => { vt += ms; V.frame(vt, blind); }, go = async () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); while (V.state() !== 'play') await breath(); };
  const small = document.createElement('canvas'), g = small.getContext('2d', { willReadFrequently: true }); small.width = W; small.height = H; g.imageSmoothingQuality = 'high';
  const note = document.body.appendChild(document.createElement('p')); note.style.cssText = 'position:fixed;left:24px;top:16px;z-index:9;margin:0;text-shadow:0 0 8px #000';
  let raw = null; const stood = load('stopped', 0);      // (how far the player came last time: the check's own falls must not touch it)
  function look(run, b) {
    // (clouds and wind go by the time played, not by the beat: the second run is looked at at the first one's time)
    const T = V.world.st, q = first.get(b), t = T.t; if (q) T.t = q.t; step(0, false); T.t = t; g.drawImage(renderer.domElement, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, n = W * H, r = { run, b, white: 0, black: 0, broken: 0, most: 0, changed: 0 };
    for (let i = 0; i < p.length; i += 4) { if (Math.min(p[i], p[i + 1], p[i + 2]) >= WHITE * 255) r.white++; if (Math.max(p[i], p[i + 1], p[i + 2]) <= BLACK * 255) r.black++; }
    if (q) { for (let i = 0; i < p.length; i++) r.changed += Math.abs(p[i] - q.p[i]); r.changed /= n * 3 * 255; } else if (!run) first.set(b, { p, t });
    // what the scene gave before bloom and tone: a number that is none hides there, the picture only shows what it does
    const S = post.scene; if (!raw || raw.length !== S.width * S.height * 4) raw = new Uint16Array(S.width * S.height * 4); renderer.readRenderTargetPixels(S, 0, 0, S.width, S.height, raw);
    for (let i = 0; i < raw.length; i++) { if (i % 4 === 3) continue; const v = raw[i]; if ((v & 0x7c00) === 0x7c00) r.broken++; else if (v < 0x8000 && v > r.most) r.most = v; }
    r.most = +V.THREE.DataUtils.fromHalfFloat(r.most).toFixed(2); r.white /= n; r.black /= n; r.pic = small.toDataURL('image/jpeg', 0.75); rows.push(r);
  }
  async function run(n) {
    const falls = n ? [START + 2, ...(CHART.saves || CHART.checkpoints || CHART.crowns || []).map(s => s.beat + 1)].filter(b => b < END - 2).sort((a, b) => a - b) : []; await go();
    for (let b = OPEN + 1; b <= Math.min(END - 0.5, to); b += every) {
      for (let k = 1; V.beat() < b - 1e-3 && V.state() === 'play'; k++) { step(Math.min(50, Math.max(1, (b - V.beat()) * SPB * 1000))); if (k % 8 === 0) await breath(); }
      if (b >= from && b <= to) look(n, b); note.textContent = `检查 ${n + 1} / 2 · ${Math.round(pctAt(b))}%`; await breath();
      if (!(falls[0] <= b)) continue; while (falls[0] <= b) falls.shift();
      V.fall(); while (at() !== 'card') { step(50); await rest(50); } step(300); await go(); while (b - every > V.beat()) b -= every;
    }
  }
  step(0, false); await run(0); V.home(); await run(1); performance.now = real; note.remove(); save('stopped', stood);      // (one picture first: the streaming of models asks where the last one looked)
  const bad = renderer.info.programs.filter(p => !gl.getProgramParameter(p.program, gl.LINK_STATUS)).map(p => p.name || p.type), x = gl.getExtension('WEBGL_debug_renderer_info'), faults = [];
  const meant = (r) => (LEVEL.pale || []).some(([a, b, most = 0.8]) => r.b >= a && r.b <= b && r.white <= most), is = { white: (r) => r.white > SHEET.white && !meant(r), black: (r) => r.black > SHEET.black, broken: (r) => r.broken > 0, changed: (r) => r.changed > OTHER * (r.b < START + 4 ? 2 : 1) };      // (at the very start the camera still sways as it did on the title, a hand's breadth)
  for (const what in is) { const had = new Set(); for (const n of [0, 1]) {      // (had: wrong in the first run already, said once)
    let q = null; for (const r of rows.filter(r => r.run === n).sort((a, c) => a.b - c.b)) {
      if (!is[what](r)) { if (q && r.b > q.to) q = null; continue; } (r.faults ||= []).push(what); if (!n) had.add(r.b); else if (had.has(r.b)) continue;
      if (!q) faults.push(q = { what, after: !!n, from: r.b, to: r.b, most: 0 }); q.to = r.b; q.most = Math.max(q.most, r[what]); }
  } }
  for (const f of faults) { f.say = `${SAY[f.what]}：${f.after && f.what !== 'changed' ? '摔过以后，' : ''}第 ${f.from} 到 ${f.to} 拍，${Math.floor(pctAt(f.from))}% 到 ${Math.ceil(pctAt(f.to))}%，${clock(secAt(f.from))} 到 ${clock(secAt(f.to))}`; }
  if (bad.length) faults.push({ what: 'program', say: `有 ${bad.length} 种材质在这块显卡上没编译成功：${bad.join('、')}` }); const lost = gl.isContextLost() || gl.getError(); if (lost) faults.push({ what: 'lost', say: `显卡报错：${lost}` });
  return window.__check = { name: document.title, gpu: gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER), dots: `${post.W}×${post.H}`, seconds: Math.round((real() - t0) / 1000), faults, rows };
}
const clock = (s) => { s = Math.max(0, s); return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };

// the findings on the screen, and under them every picture of the second run; what was found has a red frame
export function report(L) {
  const e = document.createElement('div'), put = (tag, text, css = '') => { const q = e.appendChild(document.createElement(tag)); q.textContent = text; q.style.cssText = 'margin:0 0 4px;' + css; return q; };
  e.id = 'check'; e.style.cssText = 'position:absolute;left:0;top:0;width:100%;min-height:100%;box-sizing:border-box;padding:20px;z-index:9;background:#10141f;font-size:15px;line-height:1.5;user-select:text;-webkit-user-select:text'; document.documentElement.style.overflow = document.body.style.overflow = 'auto';
  put('p', `检查完了 · ${L[0].gpu} · ${L[0].dots}`, 'opacity:.7'); for (const r of L) { put('p', `${r.name}：${r.faults.length ? '' : '没有发现问题'}（${r.seconds} 秒）`, 'font-weight:500'); for (const f of r.faults) put('p', f.say, 'color:#ff8a7a;padding-left:1em'); }
  for (const r of L) { put('p', r.name, 'margin-top:16px'); const box = e.appendChild(document.createElement('div')); box.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px';
    for (const q of r.rows) { if (!q.run && !q.faults) continue; const f = box.appendChild(document.createElement('div')), m = f.appendChild(new Image()); f.style.cssText = 'font-size:11px;line-height:1.3'; f.append(`${q.b}${q.run ? '' : ' 第一遍'}`); m.src = q.pic; m.style.cssText = `display:block;outline:${q.faults ? '2px solid #ff4a3a' : '0'};outline-offset:-2px`; } }
  document.body.append(e);
}
