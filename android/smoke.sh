#!/usr/bin/env bash
# Testa no emulador: o widget e, depois, o APK que vai ser publicado.
set -euo pipefail
cd "$(dirname "$0")"
gradle connectedDebugAndroidTest --no-daemon --console=plain || { adb logcat -d | grep -iE "appwidget|folhear" | tail -40; exit 1; }
adb install -r "$1"
adb logcat -c
adb shell am start -W -n br.folhear.app/.MainActivity
for i in $(seq 1 12); do
  sleep 8
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/ui.xml > ui.xml || true
  grep -q "Começar" ui.xml && break
done
echo "--- textos na tela"; grep -oE '(text|content-desc)="[^"]+"' ui.xml | head -25 || true
echo "--- widget registrado"; adb shell dumpsys appwidget | grep -oE "br.folhear.app/[A-Za-z.$]*Widget[A-Za-z$]*" | sort -u
if adb logcat -d | grep -E "FATAL EXCEPTION" -A20; then echo "O app quebrou"; exit 1; fi
grep -q "Começar" ui.xml || { echo "O Folhear não carregou dentro do app"; exit 1; }
echo "OK: o app abriu e carregou o Folhear"
