#!/usr/bin/env python3
"""chN/tiny.bin: the pictures the beginning of a song waits for, very small, all in one file.   python3 tools/tiny.py [--check]   (Pillow; after tools/files.cjs, then files.cjs once more)

On a slow line the ten megabytes of pictures a beginning is made of take a minute. Whoever waits gets these first (shared/bring.js, tiny): a fifth as wide and as high, unpacked at the
large one's own size, so that no scene needs to know. The song goes over to the large ones with the next stretch that is built.
In the file: four bytes (how long the list is), the list [[path, width, height, bytes, type], ...], the pictures one after the other. Run it again when a picture is painted anew."""
import hashlib, io, json, os, struct, sys
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = json.load(open(os.path.join(root, 'files.json'))); bad = []
def tiny(f):
    im = Image.open(os.path.join(root, f)); W, H = im.size; im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB'); k = min(1, max(.2, 96 / min(W, H)))
    n = os.path.basename(f).rsplit('.', 1)[0]; words = k * 2 if n in WORDS and k <= .5 else k; s = im.resize((max(1, round(W * words)), max(1, round(H * words))), Image.LANCZOS); b = io.BytesIO(); s.save(b, 'webp', quality=52 if n.endswith('_n') else 45, method=6, alpha_quality=60); return W, H, b.getvalue()
WORDS = {'over-a', 'over-b', 'ads1', 'ads2', 'signs', 'aboard', 'board', 'text'}      # (letters, and thin clouds: twice as large as the others, or it is seen)
seen = {}
for p in D['made']:
    spare = set(D['made'][p].get('spare') or []); L = [D['files'][i] for i in D['parts'][p] if D['files'][i].endswith(('.webp', '.jpg', '.png'))]; e = D['early'][p]; L = [f for i, f in enumerate(L) if (i >= e or os.path.basename(f).rsplit('.', 1)[0] not in spare) and not f.endswith('bake.webp')]      # (the baked light is numbers, not a picture: the beginning goes without it)
    say, body = [], []
    for f in L:
        if f not in seen: seen[f] = tiny(f)
        W, H, b = seen[f]; say.append([f, W, H, len(b), 'image/webp']); body.append(b)
    j = json.dumps(say, separators=(',', ':')).encode(); out = struct.pack('<I', len(j)) + j + b''.join(body); to = os.path.join(root, p, 'tiny.bin')
    if '--check' in sys.argv:
        if not os.path.exists(to) or open(to, 'rb').read() != out: bad.append(p)
    else: open(to, 'wb').write(out); print(p, len(L), 'pictures', len(out) // 1000, 'KB'); print('  ', sorted(((s[3] // 1000, os.path.basename(s[0])) for s in say), reverse=True)[:8])
if '--check' in sys.argv: print('out of date: ' + ', '.join(bad) if bad else 'tiny.bin is right'); sys.exit(bool(bad))
