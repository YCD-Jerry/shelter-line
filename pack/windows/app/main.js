// Shelter for Windows: the game (game/v3, staged by pack/stage.py into www/) in its own window.
// The page is served from app://shelter/, one fixed address that never touches the internet, so the records and
// settings the game keeps in localStorage stay from one run to the next (in %APPDATA%\Shelter).
// F11 or Alt+Enter: full screen (the same switch as the game's own setting). Links (the author's page) open in the
// computer's browser.
const { app, BrowserWindow, Menu, protocol, screen, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const ROOT = path.join(__dirname, 'www');
const START = 'app://shelter/game/v3/index.html';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.wasm': 'application/wasm',
};

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } },
]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');   // a computer whose graphics card cannot draw WebGL still gets the game (slowly), drawn by the CPU
// Making the level's shaders is one long piece of work for the graphics process. On a slow card Chromium's watchdog takes
// that for a hang and stops the process, and the picture stays empty; Windows itself still resets a card that truly hangs.
app.commandLine.appendSwitch('disable-gpu-watchdog');

async function serve(req) {
  const url = new URL(req.url);
  const file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (url.host !== 'shelter' || !file.startsWith(ROOT + path.sep)) return new Response('', { status: 404 });
  try {
    const body = await fs.readFile(file);
    return new Response(body, { headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
  } catch {
    return new Response('', { status: 404 });
  }
}

function windowSize() {
  // 16:9, about four fifths of the screen
  const area = screen.getPrimaryDisplay().workAreaSize;
  let w = Math.round(area.width * 0.82), h = Math.round(w * 9 / 16);
  if (h > area.height * 0.86) { h = Math.round(area.height * 0.86); w = Math.round(h * 16 / 9); }
  return { width: w, height: h };
}

let win = null;

// The graphics process stopped all the same (a driver update, a card that failed): the page has lost its picture for good,
// so it is loaded again. Not over and over: a second time within a minute it is left as it is.
let reloadedAt = -Infinity;
app.on('child-process-gone', (e, d) => {
  if (d.type !== 'GPU' || d.reason === 'clean-exit' || !win || Date.now() - reloadedAt < 60000) return;
  reloadedAt = Date.now();
  setTimeout(() => { if (win) win.webContents.reload(); }, 500);      // (once the new graphics process is up)
});

function open() {
  win = new BrowserWindow({
    ...windowSize(), minWidth: 480, minHeight: 300, show: false, title: 'Shelter',
    backgroundColor: '#eed9cf', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  const wc = win.webContents;
  const outside = url => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); };
  wc.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('app://shelter/')) { e.preventDefault(); outside(url); } });
  wc.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      e.preventDefault();
      wc.executeJavaScript('document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()', true).catch(() => {});
    }
  });
  wc.setVisualZoomLevelLimits(1, 1).catch(() => {});
  win.on('closed', () => { win = null; });
  win.loadURL(START);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', serve);
    Menu.setApplicationMenu(null);
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
