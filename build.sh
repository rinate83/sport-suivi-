#!/bin/sh
# Assemble src/ en un seul index.html + génère sw.js (liste des images, version = empreinte du contenu)
cd "$(dirname "$0")" && python3 - <<'PY'
import os, json, hashlib
s=open('src/head.html').read()
s=s.replace('/*CSS*/',open('src/style.css').read()).replace('/*DATA*/',open('src/data.js').read()+'\n'+open('src/libx.js').read()+'\n'+open('src/v5.js').read()+'\n'+open('src/v51.js').read()+'\n'+open('src/v53.js').read()+'\n'+open('src/v54.js').read()+'\n'+open('src/v56.js').read()+'\n'+open('src/v57.js').read()+'\n'+open('src/v58.js').read()+'\n'+open('src/v59.js').read()+'\n'+open('src/v60.js').read()+'\n'+open('src/v62.js').read()+'\n'+open('src/v65.js').read()+'\n'+open('src/v66.js').read()+'\n'+open('src/v67.js').read()+'\n'+open('src/v68.js').read()+'\n'+open('src/v70.js').read()+'\n'+open('src/v72.js').read()+'\n'+open('src/v73.js').read()+'\n'+open('src/v74.js').read()+'\n'+open('src/v75.js').read()+'\n'+open('src/v76.js').read()+'\n'+open('src/v77.js').read()+'\n'+open('src/v78.js').read()+'\n'+open('src/v79.js').read()+'\n'+open('src/v80.js').read()+'\n'+open('src/v81.js').read()+'\n'+open('src/v82.js').read()+'\n'+open('src/v83.js').read()+'\n'+open('src/v84.js').read()+'\n'+open('src/v85.js').read()+'\n'+open('src/v86.js').read()+'\n'+open('src/v87.js').read()+'\n'+open('src/v88.js').read()+'\n'+open('src/v89.js').read()+'\n'+open('src/v90.js').read()+'\n'+open('src/v91.js').read()+'\n'+open('src/v92.js').read()+'\n'+open('src/v93.js').read()+'\n'+open('src/v94.js').read()+'\n'+open('src/v95.js').read()).replace('/*APP*/',open('src/app.js').read())
open('index.html','w').write(s)
imgs=sorted('img/'+f for f in os.listdir('img') if not f.startswith('.') and os.path.isfile('img/'+f))
h=hashlib.sha1((s+''.join(imgs)).encode()).hexdigest()[:10]
open('sw.js','w').write(open('src/sw.js').read().replace('/*HASH*/',h).replace('/*IMGS*/',json.dumps(imgs)))
PY
python3 -c "import re;s=open('index.html').read();open('/tmp/apexfit-bundle.js','w').write('\\n'.join(re.findall(r'<script>(.*?)</script>',s,re.S)))" && node --check /tmp/apexfit-bundle.js && python3 -c "import re,collections,sys;s=open('/tmp/apexfit-bundle.js').read();d=[k for k,v in collections.Counter(re.findall(r'^\\s*(?:async\\s+)?function\\s+([A-Za-z_\$][\\w\$]*)\\s*\\(',s,re.M)).items() if v>1];d and sys.exit('Fonctions déclarées deux fois : '+', '.join(d))" && node --check src/data.js && node --check src/libx.js && node --check src/v5.js && node --check src/v51.js && node --check src/v53.js && node --check src/v54.js && node --check src/v56.js && node --check src/v57.js && node --check src/v58.js && node --check src/v59.js && node --check src/v60.js && node --check src/v62.js && node --check src/v65.js && node --check src/v66.js && node --check src/v67.js && node --check src/v68.js && node --check src/v70.js && node --check src/v72.js && node --check src/v73.js && node --check src/v74.js && node --check src/v75.js && node --check src/v76.js && node --check src/v77.js && node --check src/v78.js && node --check src/v79.js && node --check src/v80.js && node --check src/v81.js && node --check serveur/worker.js && node --check src/app.js && node --check sw.js && echo "BUILD OK"
# Allègement : minification (espaces + syntaxe, noms conservés car utilisés dans les onclick) du JS et du CSS de index.html.
# Facultatif : si esbuild n’est pas disponible, index.html reste non minifié (fonctionne pareil).
ESB="${ESBUILD:-$(command -v esbuild || ls /tmp/esb/node_modules/.bin/esbuild 2>/dev/null)}"
if [ -n "$ESB" ] && [ -z "$NOMIN" ]; then python3 - "$ESB" <<'PY'
import re, subprocess, sys, hashlib, json, os
esb = sys.argv[1]; s = open('index.html').read(); n0 = len(s)
def mini(code, loader):
    r = subprocess.run([esb, '--loader=' + loader, '--charset=utf8', '--target=es2020,safari14', '--minify-whitespace', '--minify-syntax'], input=code.encode(), capture_output=True)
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
