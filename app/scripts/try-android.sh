#!/bin/bash
# Opens the app on the Android emulator and fails if it closes, or if its page reports an error.
set -e
P=com.salarcyber.gps
adb install -r SalarsGPS.apk
for x in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION RECORD_AUDIO POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$x; done
adb logcat -c
adb shell am start -W -n $P/.MainActivity
adb emu geo fix -77.42 39.04
sleep 40
adb logcat -b main,system,crash,events -d > log.txt
grep -E "Capacitor|chromium" log.txt | grep -Ei "console|error|uncaught" | cut -c1-400 | head -20 > said.txt || true
echo "::notice title=App said::$(paste -sd'|' said.txt)"
# the page can also take the app down without a Java error: out of memory, or a crash in the graphics part
adb shell pidof $P || { echo "::error::The app closed: $(grep -A6 'FATAL EXCEPTION' log.txt | paste -sd'|' | cut -c1-900)"
  grep -Ei "lowmemorykiller|lmkd|am_proc_died|am_kill|am_low_memory|render.*(gone|crash|kill)|exited due to signal|has died|OutOfMemory|F DEBUG|Fatal signal|SwiftShader|GL_OUT|shader" log.txt | cut -c1-400 | tail -60; adb shell cat /proc/meminfo | head -4; exit 1; }
# read the page itself through the debug build's inspector
adb forward tcp:9333 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
node app/scripts/look.mjs
