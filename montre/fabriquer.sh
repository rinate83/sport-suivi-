#!/bin/bash
# Lancé dans le kit Garmin par .github/workflows/montre.yml. La clé de signature est créée à chaque fois et jamais gardée.
exec > /sortie/journal.txt 2>&1
D=${1:-fenix6}
openssl genrsa 4096 2>/dev/null | openssl pkcs8 -topk8 -inform PEM -outform DER -out /tmp/k.der -nocrypt
echo "== fichier"; monkeyc -f monkey.jungle -d "$D" -o /sortie/Bogatyr.prg -y /tmp/k.der -r -w; echo "code $?"
echo "== essais"; monkeyc -f monkey-essais.jungle -d "$D" -o /tmp/essais.prg -y /tmp/k.der -t -w; echo "code $?"
rm -f /sortie/*.xml /sortie/*.json
export DISPLAY=:1; Xvfb :1 -screen 0 1280x1024x24 & simulator >/dev/null 2>&1 & sleep 8
timeout 240 monkeydo /tmp/essais.prg "$D" -t; echo "fin $?"
ls -l /sortie
