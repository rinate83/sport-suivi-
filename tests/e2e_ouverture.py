# Ouverture depuis le téléphone et mises à jour, avec un hébergeur imité (redirige index.html vers /, comme Cloudflare) et un réseau ralenti.
import os, re, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8959; O = f'http://127.0.0.1:{PORT}'; ok = 0
SRV = r"""import http from'node:http';import fs from'node:fs';import path from'node:path';import zlib from'node:zlib';let KB=1e9,LAT=0,LOG=[];
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://x'),p=decodeURIComponent(u.pathname);if(p==='/__n'){KB=+u.searchParams.get('kb');LAT=+u.searchParams.get('lat');const o=JSON.stringify(LOG);LOG=[];s.end(o);return}
LOG.push(p);await new Promise(r=>setTimeout(r,LAT));if(p.endsWith('.html')){s.writeHead(307,{Location:(p==='/index.html'?'/':p.slice(0,-5))+u.search});s.end();return}
let f=path.join(process.argv[2],p==='/'?'index.html':p);if(!fs.existsSync(f)&&fs.existsSync(f+'.html'))f+='.html';if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);s.end();return}
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'}[path.extname(f)]||'application/octet-stream',z=zlib.gzipSync(fs.readFileSync(f),{level:6});
s.writeHead(200,{'Content-Type':T,'Content-Encoding':'gzip','Cache-Control':'public, max-age=0, must-revalidate'});for(let i=0;i<z.length;i+=8192){s.write(z.subarray(i,i+8192));if(KB<1e6)await new Promise(r=>setTimeout(r,8/KB*1000))}s.end()}).listen(+process.argv[3],()=>console.log('ok'))"""
def check(n, c):
    global ok
    if not c: print('✗', n); raise SystemExit(1)
    ok += 1; print('✓', n)
W = tempfile.mkdtemp(); A = os.path.join(W, 'site'); shutil.copytree(ROOT, A, ignore=shutil.ignore_patterns('.git', 'node_modules', 'mp', 'voix', 'img', '.lint', 'src'))
open(os.path.join(W, 's.mjs'), 'w').write(SRV); srv = subprocess.Popen(['node', os.path.join(W, 's.mjs'), A, str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
CUR = re.search(r'APP_VERSION ?= ?["\']([\d.]+)', open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()).group(1)
def publish(v): # publie une fausse nouvelle version (mêmes fichiers, numéro et empreinte changés)
    for f, a, b in (('index.html', r'(APP_VERSION ?= ?["\'])[\d.]+', r'\g<1>' + v), ('sw.js', r"apexfit-[0-9a-z]{10}'", 'apexfit-' + (v.replace('.', '') + 'zzzzzzzzzz')[:10] + "'"), ('version.json', r'[\d.]+', v)):
        p = os.path.join(A, f); s = open(p, encoding='utf8').read(); s = re.sub(a, b, s, count=1); open(p, 'w', encoding='utf8').write(s)
    p = os.path.join(A, 'index.html'); s = open(p, encoding='utf8').read(); s = re.sub(r'<meta http-equiv="Content-Security[^>]*>', '', s); open(p, 'w', encoding='utf8').write(s) # l'empreinte des scripts ne correspond plus : règle retirée pour l'essai
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)))
        net = lambda kb, lat: cx.request.get(f'{O}/__n?kb={kb}&lat={lat}').json()
        ver = lambda: g.evaluate("typeof APP_VERSION === 'undefined' ? '' : APP_VERSION")
        def opened(url, t=60):
            t0 = time.time(); g.goto(url, wait_until='commit', timeout=t * 1000)
            while time.time() - t0 < t:
                try:
                    if g.evaluate("typeof S !== 'undefined' && typeof go === 'function' && !!document.querySelector('#view').children.length"): return time.time() - t0
                except Exception: pass
                time.sleep(.03)
            return 999
        ready = lambda: g.evaluate("(async () => { for (let i = 0; i < 200; i++) { const r = await navigator.serviceWorker.getRegistration(); if (r && r.active && r.active.state === 'activated' && !r.installing && !r.waiting) return 1; await new Promise(x => setTimeout(x, 100)); } return 0; })()")
        old = os.environ.get('ANCIEN') # facultatif : dossier de la version précédente, pour tester le vrai passage de l'une à l'autre
        if old:
            [shutil.copy(os.path.join(old, f), os.path.join(A, f)) for f in ('index.html', 'sw.js')]; opened(O + '/'); ready(); g.wait_for_timeout(800); v0 = ver()
            [shutil.copy(os.path.join(ROOT, f), os.path.join(A, f)) for f in ('index.html', 'sw.js')]; opened(O + '/'); g.wait_for_timeout(2500); ready(); check(f'passage de la v{v0} à la v{CUR}', ver() == CUR and v0 != CUR)
        opened(O + '/'); check('première installation prête', ready() == 1); g.wait_for_timeout(500)
        for n, kb, lat in (('4G faible', 190, 200), ('salle en sous-sol', 50, 500)):
            net(kb, lat); t = opened(O + '/'); print(f'   {n} : {t:.2f} s'); check(f'{n} : ouverture sans attendre le réseau', t < 1.5)
        for u in ('/index.html', '/?a=jour', '/?strava=ok', '/#coach=x'): check('adresse ' + u + ' : ouverte depuis le téléphone', opened(O + u) < 1.5)
        net(1e9, 0); cx.set_offline(True); check('hors ligne : ouverture', opened(O + '/') < 1.5 and opened(O + '/index.html') < 1.5)
        for f in ('confidentialite', 'mentions-legales', 'cgu'): g.goto(O + '/' + f + '.html'); check(f'hors ligne : page {f}', len(g.inner_text('body')) > 800)
        cx.set_offline(False)
        # nouvelle version : préparée pendant l'utilisation, affichée à l'ouverture suivante
        g.goto(O + '/'); g.wait_for_timeout(500); net(1e9, 0); publish('98.1'); opened(O + '/'); check('nouvelle version publiée : l’ouverture reste immédiate', ver() == CUR)
        g.wait_for_timeout(2500); ready(); check('elle s’affiche à l’ouverture suivante', opened(O + '/') < 1.5 and ver() == '98.1')
        check('une seule version gardée sur le téléphone', g.evaluate("caches.keys().then(k => k.filter(x => /^apexfit-[0-9a-z]{10}$/.test(x)).length)") == 1)
        # « Vérifier la mise à jour » puis « Installer maintenant », sans rien perdre d'autre
        g.evaluate("(async () => { for (const n of ['apexfit-map', 'apexfit-voix', 'apexfit-img-v1']) await (await caches.open(n)).put('/essai', new Response('x')); })()")
        net(1e9, 0); publish('98.2'); g.evaluate("document.querySelectorAll('#land,#igate,#onb,.bog-splash').forEach(e => e.remove()); checkUpdate(1)"); g.wait_for_timeout(700)
        check('« Vérifier la mise à jour » voit la nouvelle version', '98.2' in g.inner_text('#sheetBg')); L = net(1e9, 0); check('sans retélécharger toute l’appli pour vérifier', '/version.json' in L)
        g.evaluate('applyUpdate()'); g.wait_for_timeout(4000); check('« Installer maintenant » ouvre la nouvelle version', ver() == '98.2')
        check('cartes, voix et photos hors ligne gardées', g.evaluate("Promise.all(['apexfit-map', 'apexfit-voix', 'apexfit-img-v1'].map(async n => !!(await (await caches.open(n)).match('/essai')))).then(L => L.every(Boolean))"))
        # publication incomplète (un fichier manque) : l'ancienne version continue de marcher
        publish('98.3'); os.rename(os.path.join(A, 'cgu.html'), os.path.join(W, 'cgu.html')); opened(O + '/'); g.wait_for_timeout(2500); check('téléchargement incomplet : la version en place continue', opened(O + '/') < 1.5 and ver() == '98.2')
        os.rename(os.path.join(W, 'cgu.html'), os.path.join(A, 'cgu.html')); opened(O + '/'); g.wait_for_timeout(2500); opened(O + '/'); check('puis elle s’installe dès que tout est là', ver() == '98.3')
        check('aucune erreur', not E or print(E[:3])); b.close(); print(f'\n{ok} vérifications d’ouverture réussies')
finally: srv.kill(); shutil.rmtree(W, ignore_errors=True)
