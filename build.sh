#!/bin/sh
# Assemble src/ en un seul index.html + génère sw.js (liste des images, version = empreinte du contenu)
cd "$(dirname "$0")" && python3 - <<'PY'
import os, json, hashlib
s=open('src/head.html').read()
# ordre de chargement : src/ORDRE.txt ([donnees] = 1er <script>, [app] = 2e <script>)
grp={}; cur=None
for ln in open('src/ORDRE.txt').read().splitlines():
    ln=ln.strip()
    if not ln or ln.startswith('#'): continue
    if ln.startswith('['): cur=ln.strip('[]'); grp[cur]=[]; continue
    grp[cur].append('src/'+ln)
open('/tmp/bog-files.txt','w').write('\n'.join(grp['donnees']+grp['app']))
s=s.replace('/*CSS*/',open('src/style.css').read()).replace('/*DATA*/','\n'.join(open(f).read() for f in grp['donnees'])).replace('/*APP*/','\n'.join(open(f).read() for f in grp['app']))
open('index.html','w').write(s)
import shutil; shutil.copy('src/donnees/libx-consignes.json','libx-consignes.json')  # consignes de la grande bibliothèque, chargées à la demande
imgs=sorted('img/'+f for f in os.listdir('img') if not f.startswith('.') and os.path.isfile('img/'+f))
h=hashlib.sha1((s+''.join(imgs)).encode()).hexdigest()[:10]  # provisoire : l’empreinte définitive est posée à la fin
open('sw.js','w').write(open('src/sw.js').read().replace('/*HASH*/',h).replace('/*IMGS*/',json.dumps(imgs)))
PY
python3 -c "import re;s=open('index.html').read();open('/tmp/apexfit-bundle.js','w').write('\\n'.join(re.findall(r'<script>(.*?)</script>',s,re.S)))" && node --check /tmp/apexfit-bundle.js && python3 -c "import re,collections,sys;s=open('/tmp/apexfit-bundle.js').read();d=[k for k,v in collections.Counter(re.findall(r'^\\s*(?:async\\s+)?function\\s+([A-Za-z_\$][\\w\$]*)\\s*\\(',s,re.M)).items() if v>1];d and sys.exit('Fonctions déclarées deux fois : '+', '.join(d))" && for f in $(cat /tmp/bog-files.txt); do node --check "$f" || exit 1; done && node --check serveur/worker.js && node --check sw.js && echo "BUILD OK"
# Vérificateur de code (facultatif, si ESLint est installé) : fonctions inexistantes, clés en double… → le build échoue.
ESL="${ESLINT:-$(command -v eslint || ls /tmp/esl/node_modules/.bin/eslint 2>/dev/null)}"
if [ -n "$ESL" ] && [ -z "$NOLINT" ]; then mkdir -p .lint && cp /tmp/apexfit-bundle.js .lint/bundle.js && "$ESL" -c eslint.config.mjs --quiet .lint/bundle.js && echo "LINT OK" || { echo "LINT : erreurs ci-dessus"; exit 1; }; fi
# Allègement : minification (espaces + syntaxe, noms conservés car utilisés dans les onclick) du JS et du CSS de index.html.
# Facultatif : si esbuild n’est pas disponible, index.html reste non minifié (fonctionne pareil).
ESB="${ESBUILD:-$(command -v esbuild || ls /tmp/esb/node_modules/.bin/esbuild 2>/dev/null)}"
if [ -n "$ESB" ] && [ -z "$NOMIN" ]; then python3 - "$ESB" <<'PY'
import re, subprocess, sys, hashlib, json, os
esb = sys.argv[1]; s = open('index.html').read(); n0 = len(s)
def mini(code, loader):
    r = subprocess.run([esb, '--loader=' + loader, '--charset=utf8', '--target=es2020', '--minify-whitespace', '--minify-syntax'], input=code.encode(), capture_output=True)
    if r.returncode: sys.exit('minification impossible : ' + r.stderr.decode()[:400])
    return r.stdout.decode().strip()
s = re.sub(r'<script>(.*?)</script>', lambda m: '<script>' + mini(m.group(1), 'js') + '</script>', s, flags=re.S)
s = re.sub(r'<style>(.*?)</style>', lambda m: '<style>' + mini(m.group(1), 'css') + '</style>', s, count=1, flags=re.S)
open('index.html', 'w').write(s)
imgs = sorted('img/' + f for f in os.listdir('img') if not f.startswith('.') and os.path.isfile('img/' + f))
h = hashlib.sha1((s + ''.join(imgs)).encode()).hexdigest()[:10]
open('sw.js', 'w').write(open('src/sw.js').read().replace('/*HASH*/', h).replace('/*IMGS*/', json.dumps(imgs)))
print(f'MINIFIÉ {n0 // 1024} Ko → {len(s) // 1024} Ko')
PY
node -e "const s=require('fs').readFileSync('index.html','utf8');for(const m of s.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);" && echo "MINIFIÉ OK"
fi
# Empreintes des scripts de la page (sécurité) : calculées en dernier, sur le contenu exact d’index.html. Un script ajouté par un texte piégé n’a pas d’empreinte : le navigateur le refuse.
python3 - <<'PY'
import re, hashlib, base64
s = open('index.html', encoding='utf8', newline='').read(); L = re.findall(r'<script>(.*?)</script>', s, re.S); assert len(L) == 2 and s.count('/*CSP*/') == 1
open('index.html', 'w', encoding='utf8', newline='').write(s.replace('/*CSP*/', ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() + "'" for x in L)))
# version du cache du téléphone = empreinte de TOUS les fichiers servis depuis ce cache : un seul fichier changé → nouvelle version préparée en arrière-plan
v = re.search(r'APP_VERSION ?= ?["\']([\d.]+)', s).group(1); open('version.json', 'w').write('{"v":"%s"}\n' % v)
import os
F = sorted(f for f in os.listdir('.') if f.endswith(('.html', '.json', '.webmanifest'))) + sorted(os.path.join(d, f) for r in ('vendor', 'legal', 'fonts', 'icons', 'vitrine', 'rangs', 'objets') for d, _, L in os.walk(r) for f in L if not f.startswith('.'))
H = hashlib.sha1(open('src/sw.js', 'rb').read()); [H.update(f.encode() + open(f, 'rb').read()) for f in F]
w = open('sw.js', encoding='utf8').read(); open('sw.js', 'w', encoding='utf8').write(re.sub(r"const CACHE = 'apexfit-[^']*'", "const CACHE = 'apexfit-" + H.hexdigest()[:10] + "'", w, count=1))
print('EMPREINTES OK')
PY
