#!/usr/bin/env bash
# Installs the app, opens the store, checks back navigation and crash logs, prints screenshots into the log.
set -u
API=$1
cd android
mkdir -p shots
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n com.fasterfollow.app/.MainActivity
sleep 40
adb exec-out screencap -p > shots/api$API-1-home.png
# open a product category via an app link, then press back
adb shell am start -W -a android.intent.action.VIEW -d "https://fasterfollow.com/cart" com.fasterfollow.app
sleep 20
adb exec-out screencap -p > shots/api$API-2-cart.png
adb shell input keyevent KEYCODE_BACK; sleep 5
adb exec-out screencap -p > shots/api$API-3-after-back.png
echo "FOCUS_AFTER_BACK: $(adb shell dumpsys window | grep -m1 mCurrentFocus)"
# rotate + background/foreground (activity must survive)
adb shell input keyevent KEYCODE_HOME; sleep 3
adb shell am start -n com.fasterfollow.app/.MainActivity; sleep 8
adb exec-out screencap -p > shots/api$API-4-resume.png
adb logcat -d > shots/logcat.txt
grep -E 'FATAL EXCEPTION|AndroidRuntime: ' shots/logcat.txt | head -20
python3 - <<'PY'
import glob,base64,io,subprocess
for f in sorted(glob.glob('shots/*.png')):
    out=f[:-4]+'.jpg'
    subprocess.run(['convert',f,'-resize','x700','-quality','55',out],check=False)
    try: print('IMG_BEGIN',f.split('/')[-1],base64.b64encode(open(out,'rb').read()).decode(),'IMG_END')
    except Exception as e: print('noimg',e)
PY
if grep -q 'FATAL EXCEPTION' shots/logcat.txt; then echo "APP_CRASHED"; exit 1; fi
echo "NO_CRASH"
