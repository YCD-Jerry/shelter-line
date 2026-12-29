// The server's part of the leaderboard (shared/board.js): a Cloudflare Pages Function with one D1 database, bound as BOARD. How it is put up: server/README.md.
//   GET  ?order=first|last&from=0&me=name     { total, rows: [{ n, name, at }], me }        n: the place by time, the first one through is 1
//   POST { do: 'start' }                      { run }                                       a run from the first song begins
//   POST { do: 'done', run }                  { ok, at }                                    all four are through
//   POST { do: 'name', run, name }            { ok, n } or { error }
// It keeps the time a run began and ended, and the name that was entered. No address, no device, nothing else. That a run was perfect only the player's own page knows; what can be
// seen from here is that the four songs cannot have been played in less time than they last.
import { wrong, same, clean } from '../shared/board.js';

export const LEAST = 13 * 60e3, KEEP = 14 * 864e5, PAGE = 20;                // (the four songs last 14 minutes; how long a run without a name is kept)
const say = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const TABLES = ['CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, t0 INTEGER NOT NULL, done INTEGER)', 'CREATE TABLE IF NOT EXISTS names (same TEXT PRIMARY KEY, name TEXT NOT NULL, at INTEGER NOT NULL, run TEXT NOT NULL UNIQUE)', 'CREATE INDEX IF NOT EXISTS names_at ON names (at)'];
let ready = null; const tables = (db) => ready ||= db.batch(TABLES.map(q => db.prepare(q))).catch((e) => { ready = null; throw e; });

export async function onRequest({ request, env }) {
  const db = env.BOARD, now = Date.now(); if (!db) return say({ error: 'off' }, 503);
  try {
    await tables(db); const place = async (at, key) => (await db.prepare('SELECT COUNT(*) AS n FROM names WHERE at < ?1 OR (at = ?1 AND same <= ?2)').bind(at, key).first()).n;
    if (request.method === 'GET') {
      const q = new URL(request.url).searchParams, last = q.get('order') === 'last', from = Math.max(0, Math.min(1e6, parseInt(q.get('from'), 10) || 0)), total = (await db.prepare('SELECT COUNT(*) AS n FROM names').first()).n;
      const { results } = await db.prepare(`SELECT name, at FROM names ORDER BY at ${last ? 'DESC' : 'ASC'}, same ${last ? 'DESC' : 'ASC'} LIMIT ?1 OFFSET ?2`).bind(PAGE, from).all(), v = { total, rows: results.map((r, i) => ({ n: last ? total - from - i : from + i + 1, name: r.name, at: r.at })) };
      const key = same((q.get('me') || '').slice(0, 80)); if (key) { const m = await db.prepare('SELECT at, same FROM names WHERE same = ?1').bind(key).first(); if (m) v.me = await place(m.at, m.same); } return say(v);
    }
    if (request.method !== 'POST') return say({ error: 'no' }, 405);
    const text = await request.text(); if (text.length > 1000) return say({ error: 'no' }, 413); let b; try { b = JSON.parse(text); } catch { return say({ error: 'no' }, 400); } if (!b || typeof b !== 'object') return say({ error: 'no' }, 400);
    if (b.do === 'start') { const id = crypto.randomUUID(); await db.batch([db.prepare('INSERT INTO runs (id, t0) VALUES (?1, ?2)').bind(id, now), db.prepare('DELETE FROM runs WHERE t0 < ?1').bind(now - KEEP)]); return say({ run: id }); }
    if (typeof b.run !== 'string' || b.run.length > 60) return say({ error: 'gone' }); if (await db.prepare('SELECT same FROM names WHERE run = ?1').bind(b.run).first()) return say({ error: 'used' });
    const r = await db.prepare('SELECT t0, done FROM runs WHERE id = ?1').bind(b.run).first(); if (!r) return say({ error: 'gone' });
    if (b.do === 'done' || b.do === 'name' && !r.done) { if (!r.done) { if (now - r.t0 < LEAST) return say({ error: 'early' }); r.done = now; await db.prepare('UPDATE runs SET done = ?2 WHERE id = ?1 AND done IS NULL').bind(b.run, now).run(); } if (b.do === 'done') return say({ ok: true, at: r.done }); }
    if (b.do !== 'name') return say({ error: 'no' }, 400); if (typeof b.name !== 'string') return say({ error: 'empty' }); const bad = wrong(b.name), key = same(b.name); if (bad) return say({ error: bad });
    // (two who ask for one name in the same moment: the database lets only one of them in)
    try { await db.prepare('INSERT INTO names (same, name, at, run) VALUES (?1, ?2, ?3, ?4)').bind(key, clean(b.name), r.done, b.run).run(); } catch (e) { if (!/UNIQUE|constraint/i.test(String(e && e.message || e))) throw e; return say({ error: await db.prepare('SELECT same FROM names WHERE run = ?1').bind(b.run).first() ? 'used' : 'taken' }); }
    await db.prepare('DELETE FROM runs WHERE id = ?1').bind(b.run).run(); return say({ ok: true, n: await place(r.done, key) });
  } catch (e) { console.error(e); return say({ error: 'off' }, 500); }
}
