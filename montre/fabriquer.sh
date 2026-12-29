#!/bin/bash
# Lancé dans le kit Garmin par .github/workflows/montre.yml. Clé de signature : /cle/k.der si elle existe (permanente), sinon une clé jetable.
exec > /sortie/journal.txt 2>&1
D=${1:-fenix6}
if [ -s /cle/k.der ]; then cp /cle/k.der /tmp/k.der; echo "clé permanente"; else openssl genrsa 4096 2>/dev/null | openssl pkcs8 -topk8 -inform PEM -outform DER -out /tmp/k.der -nocrypt; echo "clé jetable"; fi
echo "== fichier"; monkeyc -f monkey.jungle -d "$D" -o /sortie/Bogatyr.prg -y /tmp/k.der -r -w; echo "code $?"
echo "== fichier Pro et Sapphire"; monkeyc -f monkey.jungle -d fenix6pro -o /sortie/Bogatyr_Pro.prg -y /tmp/k.der -r -w; echo "code $?"
echo "== boutique"; monkeyc -e -f monkey.jungle -o /sortie/Bogatyr.iq -y /tmp/k.der -r -w; echo "code $?"
echo "== essais"; monkeyc -f monkey-essais.jungle -d "$D" -o /tmp/essais.prg -y /tmp/k.der -t -w; echo "code $?"
rm -f /sortie/*.xml /sortie/*.json
export DISPLAY=:1; Xvfb :1 -screen 0 1280x1024x24 & simulator >/dev/null 2>&1 & sleep 8
timeout 240 monkeydo /tmp/essais.prg "$D" -t; echo "fin $?"
pkill -f simulator; sleep 2
echo "== échange avec le vrai serveur"
sed "s/CODE_DU_TEST/$CODE/" direct/DirectApp.mc > /tmp/D.mc && mkdir -p /tmp/direct && cp /tmp/D.mc /tmp/direct/DirectApp.mc
sed "s#source;direct#/app/source;/tmp/direct#" monkey-direct.jungle > monkey-direct-tmp.jungle
monkeyc -f monkey-direct-tmp.jungle -d "$D" -o /tmp/direct.prg -y /tmp/k.der -r -w; echo "code $?"; rm -f monkey-direct-tmp.jungle
simulator >/dev/null 2>&1 & sleep 8
timeout 130 monkeydo /tmp/direct.prg "$D"
pkill -f simulator; sleep 2; rm -rf /tmp/com.garmin* /tmp/GARMIN
echo "== photos"; monkeyc -f monkey-demo.jungle -d "$D" -o /tmp/demo.prg -y /tmp/k.der -r -w; echo "code $?"
(apt-get update && apt-get install -y imagemagick) >/dev/null 2>&1
simulator >/dev/null 2>&1 & sleep 8
timeout 95 monkeydo /tmp/demo.prg "$D" & 
for i in $(seq -w 1 42); do sleep 2; import -window root /sortie/p$i.png 2>/dev/null; done; wait %3 2>/dev/null
rm -rf /sortie/external-mir /sortie/gen /sortie/internal-mir
ls -l /sortie
