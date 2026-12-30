#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:?Set ANDROID_HOME}"
tools="$sdk/build-tools/35.0.0"
jar="$sdk/platforms/android-35/android.jar"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{assets,res/drawable-nodpi,classes,dex}
python3 android/prepare.py "$work/assets"
cp web/icon-192.png "$work/res/drawable-nodpi/icon.png"
"$tools/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$tools/aapt2" link -o "$work/base.apk" -I "$jar" --manifest android/AndroidManifest.xml -A "$work/assets" "$work/res.zip"
javac --release 8 -encoding UTF-8 -cp "$jar" -d "$work/classes" android/MainActivity.java
"$tools/d8" --lib "$jar" --min-api 26 --output "$work/dex" "$work"/classes/io/github/tkwebse/reps/trial/*.class
(cd "$work/dex"; zip -q "$work/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
export TEMP_PASS=$(openssl rand -hex 24)
keytool -genkeypair -keystore "$work/trial.p12" -storepass:env TEMP_PASS -alias trial \
  -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 3650
apk=Reps-0.1.0-trial.apk
"$tools/apksigner" sign --ks "$work/trial.p12" --ks-pass env:TEMP_PASS --out "$apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$apk"
"$tools/aapt2" dump badging "$apk" > "$work/info"
grep "^package: name='io.github.tkwebse.reps.trial' versionCode='1' versionName='0.1.0-trial'" "$work/info"
grep '^application-debuggable' "$work/info"
if grep '^uses-permission' "$work/info"; then exit 1; fi
unzip -p "$apk" assets/index.html | cmp - "$work/assets/index.html"
sha256sum "$apk"
