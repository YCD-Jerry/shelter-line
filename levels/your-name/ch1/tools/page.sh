#!/bin/bash
# Puts the chapter and the shared files together into one folder that opens by itself:  page.sh SONG.mp3 OUT
# A folder with the song in it is for the private page only: never into the repository, never shared.
set -e
here=$(cd "$(dirname "$0")/.." && pwd); song=$1; out=$2; [ -n "$out" ] || { sed -n 2,3p "$0"; exit 1; }
case "$(realpath -m "$out")" in "$(git -C "$here" rev-parse --show-toplevel)"/*) echo "not inside the repository"; exit 1;; esac
mkdir -p "$out/audio"; cp -r "$here/../shared" "$here/level" "$out/"; rm -f "$out/shared/README.md" "$out/shared/chapter.html"
cp "$song" "$out/audio/song.mp3"; sed 's#\.\./shared/#./shared/#g' "$here/index.html" > "$out/index.html"
sed -i 's#"file": null#"file": "audio/song.mp3"#' "$out/level/chart.json"; grep -q '"file": "audio/song.mp3"' "$out/level/chart.json"
