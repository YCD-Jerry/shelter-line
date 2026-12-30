#!/usr/bin/env bash
# Build the Windows installer of Shelter, on Linux (no Windows, no Wine needed):
#   pack/windows/build.sh STAGED_GAME_DIR OUT_SETUP_EXE [VERSION]
# STAGED_GAME_DIR comes from pack/stage.py. Needs curl, unzip, node/npm and makensis (NSIS 3; Debian/Ubuntu: nsis).
# The game runs in Electron (ELECTRON_VERSION, downloaded once into pack/.cache and checked against its SHA-256).
# Another game in the same shell: PACK_APP=pack/apps/<name> (app.env, app.json, icon/).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PACK="$(dirname "$HERE")"
WWW="$(realpath "$1")"
OUT="$(realpath -m "$2")"
VERSION="${3:-1.0.0}"
ELECTRON="${ELECTRON_VERSION:-45.8.2}"
CACHE="${PACK_CACHE:-$PACK/.cache}"
MAKENSIS="${MAKENSIS:-makensis}"
APP="${PACK_APP:+$(realpath "$PACK_APP")}"; APP_KEY=Shelter; APP_NAME=Shelter; APP_ICO="$PACK/icon/shelter.ico"; APP_PNG="$PACK/icon/icon-256.png"
if [ -n "$APP" ]; then . "$APP/app.env"; APP_ICO="$APP/icon/app.ico"; APP_PNG="$APP/icon/icon-256.png"; fi

mkdir -p "$CACHE"
zip="$CACHE/electron-v$ELECTRON-win32-x64.zip"
if [ ! -f "$zip" ]; then
  base="https://github.com/electron/electron/releases/download/v$ELECTRON"
  curl -fsSL -o "$CACHE/SHASUMS256-$ELECTRON.txt" "$base/SHASUMS256.txt"
  curl -fL --retry 3 -o "$zip.part" "$base/electron-v$ELECTRON-win32-x64.zip"
  want="$(grep " \*electron-v$ELECTRON-win32-x64.zip" "$CACHE/SHASUMS256-$ELECTRON.txt" | cut -d' ' -f1)"
  got="$(sha256sum "$zip.part" | cut -d' ' -f1)"
  if [ "$want" != "$got" ]; then echo "Electron $ELECTRON: checksum does not match" >&2; rm -f "$zip.part"; exit 1; fi
  mv "$zip.part" "$zip"
fi
[ -d "$HERE/node_modules/resedit" ] || (cd "$HERE" && npm ci --no-audit --no-fund)

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
app="$work/$APP_KEY"
unzip -q "$zip" -d "$app"
mv "$app/electron.exe" "$app/$APP_KEY.exe"
rm -f "$app/resources/default_app.asar"
# Chromium's own words (right-click menu, dialogs) only in the game's languages
find "$app/locales" -name '*.pak' ! -name 'en-US.pak' ! -name 'zh-CN.pak' ! -name 'zh-TW.pak' ! -name 'ja.pak' -delete
mkdir -p "$app/resources/app"
cp "$HERE/app/main.js" "$HERE/app/package.json" "$app/resources/app/"
cp "$APP_PNG" "$app/resources/app/icon.png"
[ -z "$APP" ] || cp "$APP/app.json" "$app/resources/app/"
cp -r "$WWW" "$app/resources/app/www"
node "$HERE/exe-meta.js" "$app/$APP_KEY.exe" "$APP_ICO" "$VERSION" "$APP_NAME"

# every top-level file and folder of the game: the only things the installer and the uninstaller ever remove
{
  echo '!macro RemoveGameFiles'
  for f in "$app"/*; do
    n="$(basename "$f")"
    if [ -d "$f" ]; then echo "  RMDir /r \"\$INSTDIR\\$n\""; else echo "  Delete \"\$INSTDIR\\$n\""; fi
  done
  echo '!macroend'
} > "$work/files.nsh"

size_kb="$(du -sk "$app" | cut -f1)"
mkdir -p "$(dirname "$OUT")"
LC_ALL=C.UTF-8 "$MAKENSIS" -V2 -WX -DSRC="$app" -DOUT="$OUT" -DVERSION="$VERSION" -DICON="$APP_ICO" -DKEY="$APP_KEY" -DNAME="$APP_NAME" \
  -DSIZE_KB="$size_kb" -DFILES="$work/files.nsh" "$HERE/installer.nsi"
echo "Windows installer: $OUT ($(du -h "$OUT" | cut -f1)), game folder $((size_kb / 1024)) MB"
