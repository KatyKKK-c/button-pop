#!/usr/bin/env bash
# Builds ButtonPop.apk from the web-mobile build without Gradle.
#
# Prerequisites:
#   - Cocos Creator 2.4.15 build at ../build/web-mobile
#   - Android SDK with build-tools 34.0.0 and platform android-34
#   - JDK 17 on PATH
#   - A keystore (create once):
#       keytool -genkeypair -keystore release.keystore -alias buttonpop \
#         -keyalg RSA -keysize 2048 -validity 10000 \
#         -dname "CN=Button Pop, O=KatyKKK-c, C=CN"
#
# Usage:
#   ANDROID_HOME=/path/to/sdk KEYSTORE_PASS=yourpass ./build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"

: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}"
BT="$ANDROID_HOME/build-tools/34.0.0"
AJAR="$ANDROID_HOME/platforms/android-34/android.jar"
KS="${KEYSTORE:-release.keystore}"
: "${KEYSTORE_PASS:?Set KEYSTORE_PASS}"
ALIAS="${KEY_ALIAS:-buttonpop}"

case "$(uname -s)" in
  MINGW*|MSYS*|CYGWIN*) EXE=".exe" ;;
  *) EXE="" ;;
esac

if [ ! -d ../build/web-mobile ]; then
  echo "Build the game first (Cocos Creator 2.4.15 -> build -> web-mobile)." >&2
  exit 1
fi
if [ ! -f "$KS" ]; then
  echo "Keystore not found: $KS" >&2
  exit 1
fi

rm -rf build gen assets/www
mkdir -p build/dex gen assets
cp -r ../build/web-mobile assets/www

"$BT/aapt2$EXE" compile --dir res -o build/res.zip
"$BT/aapt2$EXE" link -o build/base.apk -I "$AJAR" --manifest AndroidManifest.xml \
  -A assets --java gen build/res.zip
javac -source 8 -target 8 -classpath "$AJAR" -d build/classes \
  gen/com/katykkk/buttonpop/R.java $(find src -name '*.java')
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 23 \
  --lib "$AJAR" --output build/dex $(find build/classes -name '*.class')
python add-dex.py build/base.apk build/dex/classes.dex build/unsigned.apk
"$BT/zipalign$EXE" -f 4 build/unsigned.apk build/aligned.apk
java -jar "$BT/lib/apksigner.jar" sign --ks "$KS" --ks-pass "pass:$KEYSTORE_PASS" \
  --key-pass "pass:$KEYSTORE_PASS" --ks-key-alias "$ALIAS" --min-sdk-version 23 \
  --out ButtonPop.apk build/aligned.apk
java -jar "$BT/lib/apksigner.jar" verify --print-certs ButtonPop.apk

echo "Built android/ButtonPop.apk"
