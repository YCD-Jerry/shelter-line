#!/usr/bin/env python3
"""Cut the screen's typefaces down to the characters the game really shows (i18n.js and index.html).

    python3 game/v3/ui/make_fonts.py NOTO_SC_DIR NOTO_JP_DIR SORA.woff2

NOTO_SC_DIR / NOTO_JP_DIR: the unpacked npm packages @expo-google-fonts/noto-sans-sc and noto-sans-jp;
SORA.woff2: files/sora-latin-wght-normal.woff2 of @fontsource-variable/sora. All three are under the SIL Open Font
License (OFL.txt). Run it again after adding words: a character that is missing falls back to the system's own font.
Needs: pip install fonttools brotli
"""
import os
import re
import shutil
import sys
from fontTools import subset

HERE = os.path.dirname(os.path.abspath(__file__))
V3 = os.path.dirname(HERE)


def cut(src, dst, chars):
    o = subset.Options()
    o.flavor = 'woff2'
    o.layout_features = ['kern', 'palt', 'halt', 'locl']
    o.hinting = False
    font = subset.load_font(src, o)
    s = subset.Subsetter(o)
    s.populate(text=chars)
    s.subset(font)
    subset.save_font(font, dst, o)
    print(os.path.basename(dst), len(chars), 'characters', os.path.getsize(dst) // 1024, 'KB')


def main():
    sc, jp, sora = sys.argv[1:4]
    text = open(os.path.join(V3, 'i18n.js'), encoding='utf-8').read() + open(os.path.join(V3, 'index.html'), encoding='utf-8').read()
    chars = ''.join(sorted(set(re.findall(r'[\u00b7\u2014\u2018-\u201d\u2026\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]', text))))
    for w, name in ((500, '500Medium/NotoSans{}_500Medium.ttf'), (700, '700Bold/NotoSans{}_700Bold.ttf')):
        cut(os.path.join(sc, name.format('SC')), os.path.join(HERE, f'sc-{w}.woff2'), chars)
        cut(os.path.join(jp, name.format('JP')), os.path.join(HERE, f'jp-{w}.woff2'), chars)
    shutil.copyfile(sora, os.path.join(HERE, 'sora.woff2'))


if __name__ == '__main__':
    main()
