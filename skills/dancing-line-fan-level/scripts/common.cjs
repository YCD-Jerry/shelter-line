// Shared bits for the review scripts: a tiny flag parser, a headless browser that can draw WebGL
// without a GPU, opening the game with the review URL flags, and waiting for a beat.
const path = require('path');
const fs = require('fs');

function flags(argv, defaults = {}) {
  const out = { ...defaults, _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const k = a.slice(2), n = argv[i + 1];
    if (n === undefined || n.startsWith('--')) out[k] = true; else { out[k] = n; i++; }
  }
  return out;
}

// "12,40.5,96" or "12-20:2" (from 12 to 20 every 2)
function beatList(s) {
  const out = [];
  for (const part of String(s).split(',')) {
    const m = part.match(/^(-?[\d.]+)-(-?[\d.]+)(?::([\d.]+))?$/);
    if (m) { const a = +m[1], b = +m[2], st = +(m[3] || 1); for (let x = a; x <= b + 1e-9; x += st) out.push(+x.toFixed(4)); }
    else if (part.trim()) out.push(+part);
  }
  return out;
}

function size(s, fallback) { const m = String(s || fallback).match(/^(\d+)x(\d+)$/); return { width: +m[1], height: +m[2] }; }

async function launch() {
  const { chromium } = require('playwright');
  // SwiftShader: WebGL on a machine with no GPU (slow, a few frames a second, so we hold beats instead of filming)
  return chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
}

function withFlags(url, q) {
  const parts = Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => v === true ? k : `${k}=${v}`);
  return url + (url.includes('?') ? '&' : '?') + parts.join('&');
}

// opens the game; resolves once window.__review is there (an adapter script, if given, builds it)
async function openGame(browser, url, q, o = {}) {
  const page = await browser.newPage({ viewport: o.viewport || { width: 1280, height: 720 }, deviceScaleFactor: o.scale || 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  if (o.adapter) await page.addInitScript({ path: path.resolve(o.adapter) });
  await page.goto(withFlags(url, q));
  await page.waitForFunction(() => window.__review && window.__review.scene && window.__review.camera, null, { timeout: o.timeout || 180000 });
  return { page, errors };
}

const PLAYING = ['play', 'starting', 'title', 'loading'];
// waits until the game reaches the beat (or stops playing); returns the last beat and state seen
async function waitBeat(page, target, timeoutMs = 240000) {
  const t0 = Date.now(); let g = null;
  while (Date.now() - t0 < timeoutMs) {
    g = await page.evaluate(() => ({ beat: window.__review.beat(), state: window.__review.state ? window.__review.state() : 'play' }));
    if (g.beat >= target - 0.01 || !PLAYING.includes(g.state)) return g;
    await page.waitForTimeout(200);
  }
  return g;
}

const fromBar = (beat, bpb = 4, lead = 2.5) => Math.max(1, Math.floor((beat - lead) / bpb) + 1);

function ensureDir(prefix) { const d = prefix.endsWith('/') ? prefix : path.dirname(prefix); fs.mkdirSync(d, { recursive: true }); }

module.exports = { flags, beatList, size, launch, withFlags, openGame, waitBeat, fromBar, ensureDir };
