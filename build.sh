#!/bin/sh
# Assemble src/ en un seul index.html + génère sw.js (liste des images, version = empreinte du contenu)
cd "$(dirname "$0")" && python3 - <<'PY'
import os, json, hashlib
s=open('src/head.html').read()
s=s.replace('/*CSS*/',open('src/style.css').read()).replace('/*DATA*/',open('src/data.js').read()+'\n'+open('src/libx.js').read()+'\n'+open('src/v5.js').read()+'\n'+open('src/v51.js').read()+'\n'+open('src/v53.js').read()+'\n'+open('src/v54.js').read()+'\n'+open('src/v56.js').read()+'\n'+open('src/v57.js').read()+'\n'+open('src/v58.js').read()+'\n'+open('src/v59.js').read()+'\n'+open('src/v60.js').read()+'\n'+open('src/v62.js').read()+'\n'+open('src/v65.js').read()+'\n'+open('src/v66.js').read()+'\n'+open('src/v67.js').read()+'\n'+open('src/v68.js').read()+'\n'+open('src/v70.js').read()+'\n'+open('src/v72.js').read()+'\n'+open('src/v73.js').read()+'\n'+open('src/v74.js').read()+'\n'+open('src/v75.js').read()+'\n'+open('src/v76.js').read()+'\n'+open('src/v77.js').read()+'\n'+open('src/v78.js').read()+'\n'+open('src/v79.js').read()).replace('/*APP*/',open('src/app.js').read())
open('index.html','w').write(s)
imgs=sorted('img/'+f for f in os.listdir('img') if not f.startswith('.') and os.path.isfile('img/'+f))
h=hashlib.sha1((s+''.join(imgs)).encode()).hexdigest()[:10]
open('sw.js','w').write(open('src/sw.js').read().replace('/*HASH*/',h).replace('/*IMGS*/',json.dumps(imgs)))
PY
python3 -c "import re;s=open('index.html').read();open('/tmp/apexfit-bundle.js','w').write('\\n'.join(re.findall(r'<script>(.*?)</script>',s,re.S)))" && node --check /tmp/apexfit-bundle.js && node --check src/data.js && node --check src/libx.js && node --check src/v5.js && node --check src/v51.js && node --check src/v53.js && node --check src/v54.js && node --check src/v56.js && node --check src/v57.js && node --check src/v58.js && node --check src/v59.js && node --check src/v60.js && node --check src/v62.js && node --check src/v65.js && node --check src/v66.js && node --check src/v67.js && node --check src/v68.js && node --check src/v70.js && node --check src/v72.js && node --check src/v73.js && node --check src/v74.js && node --check src/v75.js && node --check src/v76.js && node --check src/v77.js && node --check src/v78.js && node --check src/v79.js && node --check serveur/worker.js && node --check src/app.js && node --check sw.js && echo "BUILD OK"
