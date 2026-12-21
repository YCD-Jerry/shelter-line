#!/usr/bin/env bash
# Build the two downloads of Shelter from this repository:
#   pack/build.sh path/to/Shelter.mp3 [VERSION]
# Out (pack/out/, never committed):
#   Shelter-<VERSION>-windows-setup.exe   Windows 10/11 installer (Electron)
#   Shelter-<VERSION>-android.apk         Android 7+ (WebView)
# The mp3 is the film version (6:06) of the song; it is put inside both builds and never into the repository.
# See pack/README.md for the tools each step needs and for signing the APK.
set -euo pipefail
PACK="$(cd "$(dirname "$0")" && pwd)"
MUSIC="${1:?usage: pack/build.sh path/to/Shelter.mp3 [VERSION]}"
VERSION="${2:-1.0.0}"
SHORT="${VERSION%.0}"
OUT="$PACK/out"
mkdir -p "$OUT"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

python3 "$PACK/stage.py" "$work/www-windows" --music "$MUSIC"
python3 "$PACK/stage.py" "$work/www-android" --music "$MUSIC" --android
"$PACK/android/build.sh" "$work/www-android" "$OUT/Shelter-$SHORT-android.apk" "$VERSION"
"$PACK/windows/build.sh" "$work/www-windows" "$OUT/Shelter-$SHORT-windows-setup.exe" "$VERSION"
ls -la "$OUT"
