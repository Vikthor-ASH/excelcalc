#!/bin/bash
# Ruleaza APK-ul pe un telefon emulat, fara internet: pornire, deschiderea unui Excel si salvarea lui.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p rezultate
PACHET=ro.excelcalc.app
ecran() { adb exec-out screencap -p > "rezultate/$1.png"; }
esec() { # starea telefonului, in jurnal, ca sa se vada cauza
  ecran esec; echo "--- pe ecran"; adb shell cat /sdcard/e.xml | grep -oP 'text="\K[^"]+' | head -40 || true
  echo "--- jurnal"; adb logcat -d | grep -iE "excelcalc|chromium|AndroidRuntime|SecurityException|FileNotFound|ANR" | tail -50 || true; exit 1
}
asteapta() { # text, secunde
  for _ in $(seq "$2"); do
    adb shell uiautomator dump /sdcard/e.xml >/dev/null 2>&1 || true
    if adb shell cat /sdcard/e.xml 2>/dev/null | grep -qF "$1"; then echo "OK   $1"; return; fi
    sleep 1
  done
  echo "PICA nu apare: $1"; esec
}
apasa() { # text (expresie regulata); deruleaza pana se vede
  local x a b c d h; h=$(adb shell wm size | grep -oP 'x\K\d+' | tail -1)
  for _ in $(seq 15); do
    adb shell uiautomator dump /sdcard/e.xml >/dev/null 2>&1 || true
    x=$(adb shell cat /sdcard/e.xml | grep -oP "text=\"($1)\"[^>]*bounds=\"\K[^\"]+" | head -1 | tr '[],' '   ' || true)
    if [ -n "$x" ]; then read -r a b c d <<< "$x"
      if [ $((d - b)) -gt 20 ] && [ "$d" -lt $((h * 9 / 10)) ]; then adb shell input tap $(((a + c) / 2)) $(((b + d) / 2)); return; fi
    fi
    adb shell input swipe 160 $((h * 7 / 10)) 160 $((h * 4 / 10)) 400; sleep 1
  done
  echo "PICA nu gasesc butonul: $1"; esec
}
adb install -r app/build/outputs/apk/release/app-release.apk
adb push ../src/exemple/ro/factura-exemplu.xlsx /sdcard/Download/factura-exemplu.xlsx
adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null 2>&1 || true
ID=""
for _ in $(seq 20); do
  ID=$(adb shell content query --uri content://media/external/file --projection _id:_display_name | grep factura-exemplu.xlsx | grep -oP '_id=\K\d+' | head -1 || true)
  [ -n "$ID" ] && break; sleep 1
done
: "${ID:?fisierul de proba nu e in MediaStore}"

# internetul se opreste cu intarziere; pornita prea devreme, aplicatia ar incarca site-ul publicat, nu pagina din APK
adb shell svc wifi disable; adb shell svc data disable
for n in $(seq 0 60); do
  adb shell dumpsys connectivity | grep -q "Active default network: none" && { echo "Fara internet dupa $n s"; break; }
  [ "$n" = 60 ] && { echo "PICA internetul nu s-a oprit"; exit 1; }; sleep 1
done

for tura in 1 2 3 4 5; do
  echo "--- tura $tura"
  adb shell pm clear ro.excelcalc.app >/dev/null; adb shell rm -rf /sdcard/Download/ExcelCalc
  adb shell am start -W -n $PACHET/.MainActivity >/dev/null
  asteapta "Upload Excel" 60; ecran 1-pornire
  adb shell am start -a android.intent.action.VIEW -d "content://media/external/file/$ID" -t application/vnd.openxmlformats-officedocument.spreadsheetml.sheet --grant-read-uri-permission -n $PACHET/.MainActivity >/dev/null 2>&1
  asteapta "factura-exemplu.xlsx" 40; ecran 2-fisier-deschis
  apasa "Download recalculated Excel"
  asteapta "Salvat în Descărcări/ExcelCalc" 20; ecran 3-salvat
  adb shell ls /sdcard/Download/ExcelCalc/ | grep recalculat
done
