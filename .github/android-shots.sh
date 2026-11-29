#!/usr/bin/env bash
set -u
mkdir -p out/android
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
echo "WebView: $(adb shell dumpsys webviewupdate | grep -m1 'Current WebView package')"
adb shell settings put system screen_off_timeout 1800000
adb shell svc power stayon true
adb shell cmd uimode night yes || true
# let the emulator settle so System UI is responsive
sleep 60
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
shot() {
  adb shell am force-stop com.fasterfollow.app
  adb shell am start -W -a android.intent.action.VIEW -d "$2" -n com.fasterfollow.app/.MainActivity >/dev/null
  sleep "$3"
  adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
  adb exec-out screencap -p > "out/android/$1.png"
}
shot 1-home "https://fasterfollow.com/?currency=SAR" 45
shot 2-instagram "https://fasterfollow.com/-/c1248447987?currency=SAR" 30
shot 3-tiktok "https://fasterfollow.com/-/c1832009303?currency=SAR" 30
shot 4-snapchat "https://fasterfollow.com/-/c754093200?currency=SAR" 30
shot 5-youtube "https://fasterfollow.com/-/c1990276475?currency=SAR" 30
adb logcat -d > out/android/logcat.txt
grep -c 'FATAL EXCEPTION' out/android/logcat.txt || true
