#!/usr/bin/env bash
# The downloads of 《你的名字》, from the very folder that goes onto the website (levels/your-name/tools/single.cjs, folder.py):
#   pack/apps/yourname/build.sh WEB_FOLDER VERSION
# Out (pack/out/, never committed): YourName-<VERSION>-windows-setup.exe and YourName-<VERSION>-android.apk, all songs inside.
# Tools and signing (SHELTER_KEYSTORE, SHELTER_KS_PASS: the same key as Shelter's) as in pack/README.md.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; PACK="$(dirname "$(dirname "$HERE")")"
WEB="$(realpath "${1:?usage: build.sh WEB_FOLDER VERSION}")"; VERSION="${2:?usage: build.sh WEB_FOLDER VERSION}"
export PACK_APP="$HERE"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
cp -r "$WEB" "$work/windows"; rm -rf "$work/windows/get"      # (the downloads themselves, if they lie in there)
cp -r "$work/windows" "$work/android"; cp "$HERE/app-android.js" "$work/android/"
python3 - "$work/android/index.html" <<'P'
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read(); a = '<meta charset="utf-8">'
if s.count(a) != 1: raise SystemExit('no <meta charset> in the page')
open(p, 'w', encoding='utf-8').write(s.replace(a, a + '\n<script src="app-android.js"></script>'))
P
"$PACK/android/build.sh" "$work/android" "$PACK/out/YourName-$VERSION-android.apk" "$VERSION"
"$PACK/windows/build.sh" "$work/windows" "$PACK/out/YourName-$VERSION-windows-setup.exe" "$VERSION"
