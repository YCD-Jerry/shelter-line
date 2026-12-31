#!/usr/bin/env bash
# Build the Android APK of Shelter, without Gradle (Android SDK build-tools + platform, and a JDK, are all it needs):
#   pack/android/build.sh STAGED_GAME_DIR OUT_APK [VERSION]
# STAGED_GAME_DIR comes from pack/stage.py --android. VERSION is x.y.z (versionCode = x*10000 + y*100 + z).
# Signing: SHELTER_KEYSTORE (a PKCS12 keystore with the key "shelter") and SHELTER_KS_PASS (its password). Every
# version must be signed with the same key, or phones refuse to install it over the last one. Without SHELTER_KEYSTORE
# a throwaway key is made in pack/.cache (fine for a test, not for builds that people install).
# Another game in the same shell: PACK_APP=pack/apps/<name> (app.env, res/ laid over this folder's res, icon/android).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PACK="$(dirname "$HERE")"
WWW="$(realpath "$1")"
OUT="$(realpath -m "$2")"
VERSION="${3:-1.0.0}"
SDK="${ANDROID_SDK:-${ANDROID_HOME:-$HOME/sdk}}"
BT="$SDK/build-tools/${BUILD_TOOLS:-35.0.1}"
JAR="$SDK/platforms/android-${PLATFORM:-35}/android.jar"
for t in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$JAR"; do
  [ -e "$t" ] || { echo "missing $t (needs the Android SDK build-tools and platform; set ANDROID_SDK)" >&2; exit 1; }
done
APP="${PACK_APP:+$(realpath "$PACK_APP")}"; APP_ID=com.ycdjry.shelter; APP_ICON="$PACK/icon"; APP_PAGE=game/v3
if [ -n "$APP" ]; then . "$APP/app.env"; APP_ICON="$APP/icon"; fi
[ -f "$WWW/$APP_PAGE/app-android.js" ] || { echo "$WWW was not staged with --android" >&2; exit 1; }
IFS=. read -r MA MI PA <<< "$VERSION"
CODE=$((MA * 10000 + MI * 100 + PA))

KS="${SHELTER_KEYSTORE:-}"
if [ -z "$KS" ]; then
  KS="$PACK/.cache/throwaway.p12"; export SHELTER_KS_PASS="throwaway"
  [ -f "$KS" ] || { mkdir -p "$PACK/.cache"; keytool -genkeypair -keystore "$KS" -storetype PKCS12 -storepass "$SHELTER_KS_PASS" \
      -alias shelter -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Shelter test" >/dev/null 2>&1; }
  echo "note: signed with a throwaway key ($KS)" >&2
fi
: "${SHELTER_KS_PASS:?set SHELTER_KS_PASS to the keystore password}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
# resources: this folder's res + the launcher icons drawn by pack/icon/make_icon.py
"$BT/aapt2" compile --dir "$HERE/res" -o "$work/res-app.zip"
"$BT/aapt2" compile --dir "$APP_ICON/android" -o "$work/res-icon.zip"
over=()
if [ -n "$APP" ]; then "$BT/aapt2" compile --dir "$APP/res" -o "$work/res-over.zip"; over=(-R "$work/res-over.zip" --auto-add-overlay); fi
mkdir -p "$work/assets" "$work/gen"
cp -r "$WWW" "$work/assets/www"
"$BT/aapt2" link -o "$work/unsigned.apk" -I "$JAR" --manifest "$HERE/AndroidManifest.xml" \
  --version-code "$CODE" --version-name "$VERSION" -A "$work/assets" -0 mp3 -0 mp4 -0 webp -0 jpg -0 woff2 \
  --java "$work/gen" --rename-manifest-package "$APP_ID" "${over[@]}" "$work/res-app.zip" "$work/res-icon.zip"

# the activity
mkdir -p "$work/classes"
javac -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -Xlint:-options -encoding UTF-8 -d "$work/classes" $(find "$HERE/java" "$work/gen" -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$work" $(find "$work/classes" -name '*.class')
(cd "$work" && zip -q -X unsigned.apk classes.dex)

"$BT/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
mkdir -p "$(dirname "$OUT")"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias shelter --ks-pass env:SHELTER_KS_PASS --key-pass env:SHELTER_KS_PASS \
  --out "$OUT" "$work/aligned.apk"
"$BT/apksigner" verify "$OUT"
rm -f "$OUT.idsig"
echo "Android APK: $OUT ($(du -h "$OUT" | cut -f1)), version $VERSION ($CODE)"
