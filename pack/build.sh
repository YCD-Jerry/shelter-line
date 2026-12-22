#!/usr/bin/env bash
# Build the two downloads of Shelter from this repository:
#   pack/build.sh path/to/Shelter.mp3 path/to/clear.mp3 [VERSION]
# Out (pack/out/, never committed):
#   Shelter-<VERSION>-windows-setup.exe   Windows 10/11 installer (Electron)
#   Shelter-<VERSION>-android.apk         Android 7+ (WebView)
# Shelter.mp3 is the film version (6:06) of the song, clear.mp3 the sound of a clear: both go inside both builds and never
# into the repository. "-" instead of Shelter.mp3 builds without the song: the game asks the player for the file once.
# See pack/README.md for the tools each step needs and for signing the APK.
set -euo pipefail
PACK="$(cd "$(dirname "$0")" && pwd)"
MUSIC="${1:?usage: pack/build.sh path/to/Shelter.mp3 path/to/clear.mp3 [VERSION]}"
CLEAR="${2:?usage: pack/build.sh path/to/Shelter.mp3 path/to/clear.mp3 [VERSION]}"
VERSION="${3:-1.0.0}"
SHORT="${VERSION%.0}"
OUT="$PACK/out"
mkdir -p "$OUT"
song=()
[ "$MUSIC" = "-" ] || song=(--music "$MUSIC")
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

python3 "$PACK/stage.py" "$work/www-windows" "${song[@]}" --clear "$CLEAR"
python3 "$PACK/stage.py" "$work/www-android" "${song[@]}" --clear "$CLEAR" --android
"$PACK/android/build.sh" "$work/www-android" "$OUT/Shelter-$SHORT-android.apk" "$VERSION"
"$PACK/windows/build.sh" "$work/www-windows" "$OUT/Shelter-$SHORT-windows-setup.exe" "$VERSION"
ls -la "$OUT"
