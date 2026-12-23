#!/usr/bin/env bash
# The game as a folder for a website of one's own, in one zip:
#   pack/web.sh path/to/clear.mp3 [VERSION]
# Out: pack/out/Shelter-<VERSION>-web.zip (never committed), with shelter/ (upload it whole, it works in any folder of any
# site) and a page of instructions. Without the song, like every public build.
set -euo pipefail
PACK="$(cd "$(dirname "$0")" && pwd)"
CLEAR="${1:?usage: pack/web.sh path/to/clear.mp3 [VERSION]}"
VERSION="${2:-1.0.0}"
OUT="$PACK/out/Shelter-$VERSION-web.zip"
mkdir -p "$PACK/out"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
python3 "$PACK/stage.py" "$work/shelter" --web --clear "$CLEAR"
cp "$PACK/web-readme.txt" "$work/怎么上传.txt"
chmod -R u=rwX,go=rX "$work"
rm -f "$OUT"
(cd "$work" && python3 -I -m zipfile -c "$OUT" shelter 怎么上传.txt)
ls -la "$OUT"
