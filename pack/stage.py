#!/usr/bin/env python3
"""Copy the playable game into one folder, ready to go inside the Windows or Android app.

    python3 pack/stage.py OUT_DIR [--music SONG.mp3] [--clear CLEAR.mp3] [--android | --web]

What goes in is found by following the game from game/v3/index.html: its import map, every static and dynamic
import, new URL('...', import.meta.url) and fetch('...') with a fixed path. A new zone file or model is picked up by
itself, and nothing the game does not load (old sections, labs, notes) is copied.

The song is never in the repository. With --music, the mp3 is copied to the place the game looks for it first
(main.js: localUrl, audio/shelter_film_version.mp3), its cover picture taken out (ffmpeg, if there is one).
Without it the page is marked data-nosong: the game plays without music, on the same beat, and asks for no file.
Nor is the sound of a clear (main.js: music.cue, audio/clear.mp3): --clear puts it in. If the game
plays it and it is not given, the build stops: the game itself would only stay silent, and nobody would notice.
--android also adds app-android.js (pack/android) to the page, before the game's own scripts.
--web is for a website of one's own (pack/web.sh): the page stays as it is, and what makes it a home screen app that opens
without a network (app.webmanifest with its icons, sw.js) comes along, with a first page that leads to the game.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENTRY = 'game/v3/index.html'

STATIC = re.compile(r'''(?:^|[;\n}])\s*(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?['"]([^'"]+)['"]''', re.S)
DYNAMIC = re.compile(r'''\bimport\(\s*['"]([^'"]+)['"]\s*\)''')
MODURL = re.compile(r'''new\s+URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url\s*\)''')
FETCH = re.compile(r'''\bfetch\(\s*['"]([^'"]+)['"]''')
CUE = re.compile(r'''\bmusic\.cue\(\s*['"]([^'"]+)['"]''')
LOCALURL = re.compile(r'''localUrl:\s*['"]([^'"]+)['"]''')


def rel(path):
    return os.path.relpath(path, ROOT).replace(os.sep, '/')


def resolve(spec, base_dir, imports):
    """A module specifier or URL, as the browser would resolve it, to a file in the repo (None: not a local file)."""
    if re.match(r'^[a-z]+:', spec) or spec.startswith('//'):
        return None
    if not spec.startswith(('.', '/')):
        if spec in imports:
            spec = imports[spec]
        else:
            hit = [k for k in imports if k.endswith('/') and spec.startswith(k)]
            if not hit:
                raise SystemExit(f'cannot resolve bare import {spec!r} (not in the import map)')
            k = max(hit, key=len)
            spec = imports[k] + spec[len(k):]
        base_dir = os.path.join(ROOT, os.path.dirname(ENTRY))   # import map addresses are relative to the page
    spec = spec.split('?')[0].split('#')[0]
    path = os.path.normpath(os.path.join(ROOT, spec.lstrip('/')) if spec.startswith('/') else os.path.join(base_dir, spec))
    if not path.startswith(ROOT + os.sep):
        raise SystemExit(f'{spec!r} points outside the repository')
    return path


def collect():
    page = os.path.join(ROOT, ENTRY)
    page_dir = os.path.dirname(page)
    html = open(page, encoding='utf-8').read()
    m = re.search(r'<script type="importmap">(.*?)</script>', html, re.S)
    imports = json.loads(m.group(1))['imports'] if m else {}
    files, queue, music_at, clear_at = {page}, [], None, None
    for spec in imports.values():
        p = resolve(spec, page_dir, {})
        if p:
            queue.append(p)
    for src in re.findall(r'<script[^>]*\bsrc="([^"]+)"', html):
        p = resolve(src, page_dir, imports)
        if p:
            queue.append(p)
    for body in re.findall(r'<script type="module">(.*?)</script>', html, re.S):
        for spec in STATIC.findall(body) + DYNAMIC.findall(body):
            queue.append(resolve(spec, page_dir, imports))
    for href in re.findall(r'<link rel="(?:apple-touch-)?icon"[^>]*\bhref="([^"]+)"', html):
        files.add(resolve(href, page_dir, imports))
    seen = set()
    while queue:
        mod = queue.pop()
        if mod in seen:
            continue
        seen.add(mod)
        if not os.path.isfile(mod):
            raise SystemExit(f'missing file the game loads: {rel(mod)}')
        files.add(mod)
        if not mod.endswith(('.js', '.mjs')):
            continue
        text = open(mod, encoding='utf-8').read()
        here = os.path.dirname(mod)
        for spec in STATIC.findall(text) + DYNAMIC.findall(text):
            p = resolve(spec, here, imports)
            if p:
                queue.append(p)
        for spec in MODURL.findall(text):              # relative to the module
            p = resolve(spec, here, imports)
            if p:
                queue.append(p)
        for spec in FETCH.findall(text):               # relative to the page
            p = resolve(spec, page_dir, imports)
            if p:
                queue.append(p)
        for spec in LOCALURL.findall(text):            # where the game looks for the song
            music_at = resolve(spec, page_dir, imports)
        for spec in CUE.findall(text):                 # and for the sound of a clear
            clear_at = resolve(spec, page_dir, imports)
    for font in [f for f in files if f.endswith('.woff2')]:      # a font's licence travels with it
        licence = os.path.join(os.path.dirname(font), 'OFL.txt')
        if os.path.isfile(licence):
            files.add(licence)
    return sorted(files), music_at, clear_at


FIRST_PAGE = '''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Shelter</title>
<script>
  // (an address without its last slash would look for the game one folder too high)
  const at = location.pathname, dir = /\\/$|\\.html?$/.test(at) ? at.replace(/[^/]*$/, '') : at + '/';
  location.replace(dir + 'game/v3/' + location.search);
</script>
<noscript><meta http-equiv="refresh" content="0; url=game/v3/"></noscript></head>
<body style="background:#eed9cf"><a href="game/v3/">Shelter</a></body></html>
'''


def add_web(out):
    page_dir = os.path.join(ROOT, os.path.dirname(ENTRY))
    manifest = json.load(open(os.path.join(page_dir, 'app.webmanifest'), encoding='utf-8'))
    for name in ['app.webmanifest', 'sw.js'] + [i['src'] for i in manifest['icons']]:
        dst = os.path.join(out, os.path.dirname(ENTRY), name)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(os.path.join(page_dir, name), dst)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(FIRST_PAGE)
    print('home screen, offline copy and a first page added')


def strip_cover(src, dst):
    """Copy the mp3 without its embedded picture (the game only needs the sound)."""
    if shutil.which('ffmpeg'):
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:a', '-c', 'copy', '-id3v2_version', '3', dst])
        if r.returncode == 0:
            return
    shutil.copyfile(src, dst)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('out')
    ap.add_argument('--music', help='the Shelter mp3 (film version, 6:06); never committed')
    ap.add_argument('--clear', help='the sound of a clear (clear.mp3); never committed')
    ap.add_argument('--android', action='store_true', help='add the Android app shim to the page')
    ap.add_argument('--web', action='store_true', help='for a website: home screen, offline copy, a first page')
    a = ap.parse_args()
    out = os.path.abspath(a.out)
    if os.path.exists(out):
        shutil.rmtree(out)
    files, music_at, clear_at = collect()
    if clear_at and not a.clear:
        raise SystemExit(f'the game also plays {rel(clear_at)}: give it with --clear')
    if a.clear and not clear_at:
        raise SystemExit('the game does not play a sound at a clear (music.cue): leave --clear out')
    total = 0
    for f in files:
        dst = os.path.join(out, rel(f))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(f, dst)
        total += os.path.getsize(f)
    print(f'{len(files)} game files, {total / 1e6:.1f} MB')
    if a.android:
        shim = os.path.join(ROOT, 'pack', 'android', 'app-android.js')
        dst_page = os.path.join(out, ENTRY)
        shutil.copyfile(shim, os.path.join(os.path.dirname(dst_page), 'app-android.js'))
        html = open(dst_page, encoding='utf-8').read()
        tag = '<script src="app-android.js"></script>\n'
        html, n = re.subn(r'(<meta charset[^>]*>\n?)', lambda m: m.group(1) + tag, html, count=1)   # first thing after the charset
        if n != 1:
            raise SystemExit('no <meta charset> in the page')
        open(dst_page, 'w', encoding='utf-8').write(html)
        print('android shim added')
    if a.music:
        if not music_at:
            raise SystemExit('the game does not say where it looks for the song (localUrl)')
        dst = os.path.join(out, rel(music_at))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        strip_cover(a.music, dst)
        print(f'music: {rel(music_at)} ({os.path.getsize(dst) / 1e6:.1f} MB)')
    elif not a.web:
        dst_page = os.path.join(out, ENTRY)                      # main.js, NOSONG: play without music, ask for nothing
        html = open(dst_page, encoding='utf-8').read()
        html, n = re.subn(r'<html\b', '<html data-nosong', html, count=1)
        if n != 1:
            raise SystemExit('no <html> tag in the page')
        open(dst_page, 'w', encoding='utf-8').write(html)
        print('no song: the game plays without music and does not ask for a file')
    if a.web:
        add_web(out)
    if a.clear:
        dst = os.path.join(out, rel(clear_at))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(a.clear, dst)
        print(f'sound of a clear: {rel(clear_at)}')


if __name__ == '__main__':
    sys.exit(main())
