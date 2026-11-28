#!/usr/bin/env bash
# Reproducible build without Gradle (same sources as the Gradle project).
# Needs: aapt2, javac, dalvik-exchange (dx), zipalign, apksigner, bundletool.jar, android-36.jar
set -euo pipefail
cd "$(dirname "$0")"
SDK=${SDK:-$HOME/tools/android-34.jar}  # resources and APIs used exist since API 33
BT=${BT:-$HOME/tools/bt.jar}
VC=3; VN=2.0
M=app/src/main
O=build-local; rm -rf $O; mkdir -p $O/gen $O/obj $O/base/manifest $O/base/dex
python3 - "$M/AndroidManifest.xml" "$O/AndroidManifest.xml" <<'PY'
import sys
s=open(sys.argv[1]).read()
s=s.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android">',
 '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.fasterfollow.app">',1)
open(sys.argv[2],'w').write(s)
PY
aapt2 compile --dir $M/res -o $O/res.zip
LINK="-I $SDK --manifest $O/AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 36 --version-code $VC --version-name $VN --auto-add-overlay $O/res.zip"
aapt2 link --proto-format $LINK -o $O/proto.zip --java $O/gen
aapt2 link $LINK -o $O/binary.apk
javac -nowarn -Xlint:-options -source 8 -target 8 -encoding UTF-8 -bootclasspath $SDK -classpath $SDK -d $O/obj \
  $M/java/com/fasterfollow/app/*.java $O/gen/com/fasterfollow/app/R.java
dalvik-exchange --dex --min-sdk-version=24 --output=$O/classes.dex $O/obj
# --- AAB (Google Play) ---
(cd $O && mkdir -p p && cd p && unzip -q ../proto.zip)
mv $O/p/AndroidManifest.xml $O/base/manifest/
mv $O/p/resources.pb $O/base/
mv $O/p/res $O/base/res
cp $O/classes.dex $O/base/dex/
(cd $O/base && zip -qr ../base.zip .)
java -jar $BT build-bundle --modules=$O/base.zip --output=$O/fasterfollow-unsigned.aab
# --- APK (direct download from the site) ---
cp $O/binary.apk $O/unsigned.apk
(cd $O && zip -qj unsigned.apk classes.dex)
zipalign -f -p 4 $O/unsigned.apk $O/aligned.apk
echo BUILD_OK
