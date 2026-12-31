#!/usr/bin/env python3
"""Put the installers onto the website, in pieces (Cloudflare Pages takes no file over 25 MiB):
    python3 pack/apps/yourname/site.py SITE_ROOT WINDOWS.exe ANDROID.apk
SITE_ROOT is the folder that is uploaded, with yourname/ in it. Writes yourname/get/ (get.json and the pieces; index.html shows its download line
only if get.json is there) and functions/yourname/download/[name].js, which joins them again. Upload with `npx wrangler pages deploy SITE_ROOT`
run from inside SITE_ROOT, or the function stays behind (dragging the folder into the dashboard leaves it behind too)."""
import hashlib, json, os, shutil, sys

root, exe, apk = sys.argv[1:4]
PIECE = 24 * 1024 * 1024
if not os.path.isfile(os.path.join(root, 'yourname', 'index.html')):
    raise SystemExit('no yourname/index.html in ' + root)
get = os.path.join(root, 'yourname', 'get')
shutil.rmtree(get, ignore_errors=True)
os.makedirs(get)
said = {}
for kind, path in (('windows', exe), ('android', apk)):
    data = open(path, 'rb').read()
    name = os.path.basename(path)
    n = 0
    for at in range(0, len(data), PIECE):
        open(os.path.join(get, f'{name}.{n}'), 'wb').write(data[at:at + PIECE])
        n += 1
    said[kind] = {'file': name, 'size': len(data), 'pieces': n, 'sha256': hashlib.sha256(data).hexdigest()}
json.dump(said, open(os.path.join(get, 'get.json'), 'w'), indent=1)
to = os.path.join(root, 'functions', 'yourname', 'download')
os.makedirs(to, exist_ok=True)
shutil.copyfile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'site', 'download.js'), os.path.join(to, '[name].js'))
print(json.dumps(said, indent=1))
