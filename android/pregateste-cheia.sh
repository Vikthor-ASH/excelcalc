#!/usr/bin/env bash
# Scrie cheia din secretele GitHub in fisierul dat si verifica daca e cea a aplicatiei. Primeste CHEIE si ANDROID_PAROLA din mediu.
set -euo pipefail
AMPRENTA="6D:59:58:BB:88:E7:20:47:37:36:02:48:4B:94:56:87:B3:71:CD:6D:87:E7:59:F9:F3:72:50:50:6E:75:52:45"  # certificatul public
opreste() { echo "::error::$1"; exit 1; }
[ -n "${CHEIE:-}" ] || opreste "Lipsește secretul ANDROID_KEYSTORE_B64."
[ -n "${ANDROID_PAROLA:-}" ] || opreste "Lipsește secretul ANDROID_PAROLA."
printf '%s' "$CHEIE" | base64 -di > "$1" 2>/dev/null || opreste "ANDROID_KEYSTORE_B64 nu e conținutul din cheie-incarcare.b64.txt."
D=$(keytool -list -v -keystore "$1" -alias excelcalc -storepass:env ANDROID_PAROLA 2>/dev/null) || opreste "Cheia nu se deschide: ANDROID_PAROLA sau ANDROID_KEYSTORE_B64 e greșit."
case "$D" in *"$AMPRENTA"*) echo "Cheia e cea a aplicației." ;; *) opreste "Cheia nu e cea a aplicației." ;; esac
