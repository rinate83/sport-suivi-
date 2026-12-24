"""Tests de bout en bout (navigateur) : lance l'appli construite (index.html) et vérifie les parcours clés.
Usage : python3 tests/e2e_smoke.py   (nécessite : pip install playwright && playwright install chromium)"""
import http.server, threading, os, sys, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/index.html'
fails = []
def check(name, cond, extra=''):
    print(('✓ ' if cond else '✗ ') + name + (f' ({extra})' if extra and not cond else '')); cond or fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    calls = []; pg.route('**/api/**', lambda r: (calls.append((r.request.method, r.request.url.split('/api')[1])), r.fulfill(status=200, content_type='application/json', body='{"ok":true}')))
    pg.goto(URL); pg.wait_for_timeout(1200)
    check('chargement sans erreur', not errs, errs[:1])
    # premier écran : la case confidentialité est obligatoire
    pg.evaluate("document.getElementById('land')&&document.getElementById('land').remove(); onboardStart()"); pg.wait_for_timeout(300)
    pg.fill('#oP', 'Test'); pg.fill('#oA', '1995-03-03'); pg.fill('#oT', '178'); pg.fill('#oW', '74')
    check('accueil : refus sans la case', pg.evaluate('obSave()') is False)
    pg.check('#oPriv'); pg.evaluate('obSave()'); check('accueil : accord enregistré', pg.evaluate('!!(S.consent||{}).cgu'))
    pg.evaluate("onboardClose&&onboardClose(); S.onb=true; S.perf={ftp:280}; save()")
    # vélo : création, mode guidé, enregistrement
    pg.evaluate("bkBuilder()"); pg.fill('#bkTx', '10min ech, 3x5min 105% r2min, 5min calme'); pg.wait_for_timeout(200)
    check('vélo : séance lue', pg.evaluate("BK.steps.length") == 3)
    pg.evaluate("bkStartB()"); pg.wait_for_timeout(300); check('vélo : mode guidé ouvert', pg.locator('#bkL').count() == 1)
    pg.evaluate("BKL.el=BKL.T-0.5; bkTick()"); pg.wait_for_timeout(1500); pg.evaluate("bkSaveSess()"); pg.wait_for_timeout(300)
    check('vélo : séance enregistrée', pg.evaluate("S.sessions.at(-1).sport==='velo' && !!S.sessions.at(-1).pw"))
    # sauvegarde chiffrée : aller-retour
    r = pg.evaluate("(async()=>{const o={v:3,sessions:[{id:'z'}]};const f=await bkSeal(o,'motdepasse');return JSON.stringify(await bkOpen(f,'motdepasse'))===JSON.stringify(o)})()")
    check('sauvegarde chiffrée : aller-retour', r)
    # simulation de sortie : sans localisation, chiffres cohérents, aucune trace (historique, records, badges)
    pg.evaluate("window.__geo=0; if(navigator.geolocation){navigator.geolocation.watchPosition=()=>{window.__geo++;window.__geoS=new Error().stack;return 1};navigator.geolocation.getCurrentPosition=()=>{window.__geo++;window.__geoS=new Error().stack}}; 0")
    av = pg.evaluate("JSON.stringify([S.sessions.length, Object.keys(S.badges||{}).length, JSON.stringify(S.records||{})])")
    pg.evaluate("simSheet()"); pg.wait_for_timeout(200); pg.fill('#simK', '0,5'); pg.evaluate("SIMO.x=30; simGo()"); pg.wait_for_timeout(3600)
    pg.evaluate("gpsPause()"); pg.wait_for_timeout(600); pg.evaluate("gpsResume()"); pg.wait_for_timeout(7500)
    sim = pg.evaluate("(document.querySelector('#sheetBg')||{innerText:''}).innerText")
    check('simulation : bilan cohérent (0,50 km en 3:00, 1 pause)', 'Bilan de la simulation' in sim and '0,50 km' in sim and '3:00' in sim and '1 pause' in sim, sim[:200])
    ap = pg.evaluate("JSON.stringify([S.sessions.length, Object.keys(S.badges||{}).length, JSON.stringify(S.records||{})])"); geo = pg.evaluate("[window.__geo, !!G]")
    check('simulation : aucune position lue, rien enregistré', geo == [0, False] and ap == av, [geo, av, ap])
    pg.evaluate("closeSheet()")
    # v22.3 : Démarrer (4 actions + Plus), mode débutant visible tout de suite, tests en 2 touches depuis Santé, ressenti unique
    see = lambda: pg.evaluate("(()=>{plusMenu();const d=document.querySelectorAll('#sheetBg .start4').length;const n=document.querySelectorAll('#sheetBg .startp').length;closeSheet();go('programmes',{t:'tools'});const o=/L’essentiel/i.test($('#view').innerText);progT='apercu';go('sports');const s=/Tout le suivi/.test($('#view').innerText);return [d,n,o,s]})()")
    pg.evaluate("easyTog(1)"); d1 = see(); pg.evaluate("easyTog(0);S.plusOpen=false"); d0 = see()
    check('mode débutant : Démarrer, Outils et Suivi changent', d1 == [0, 0, True, True] and d0 == [1, 0, False, False], [d1, d0])
    pg.evaluate("go('home')"); lab = pg.get_attribute('#nav .plus', 'aria-label'); pg.click('#nav .plus'); pg.wait_for_timeout(200)
    check('Démarrer : 4 actions, libellé juste', pg.locator('#sheetBg .start4 button').count() == 4 and lab.startswith('Démarrer : 4 actions'), lab)
    pg.click('#sheetBg .plus-tog'); pg.wait_for_timeout(200); check('Démarrer › Plus : 10 entrées', pg.locator('#sheetBg .startp button').count() == 10)
    pg.evaluate("closeSheet()"); pg.click('#nav [data-v="sante"]'); pg.click('#view .li:has-text("Tests")'); pg.wait_for_timeout(200)
    check('test de capacités en 2 touches depuis Santé', pg.locator('#view .li:has-text("Test de capacités"), #view .li:has-text("Refaire le test")').count() >= 1)
    pg.evaluate("logForm()"); pg.click('#sheetBg .rpe-b:nth-child(8)'); check('ressenti : un seul contrôle, valeur lue', pg.evaluate("[rpeGet('lfR'),document.querySelectorAll('#sheetBg input[type=range]').length,$('#lfT').value]") == [8, 0, ''])
    pg.evaluate("closeSheet();go('home')")
    # v22.4 : un message ne cache ni Retour / Passer / Suivant ni « Ensuite » ; profil repris à la bonne étape après fermeture
    pg.evaluate("startTest()"); hid = []
    for st in (0, 2, 4):
        pg.evaluate("k=>{document.querySelectorAll('#toasts').forEach(e=>e.remove());TQ.length=0;TS.step=k;renderTest();toast('✅ Série validée : ton record du mois est battu',9000)}", st); pg.wait_for_timeout(250)
        hid += pg.evaluate("(()=>{const r=document.querySelector('#toasts .toast').getBoundingClientRect();return [...document.querySelectorAll('#live button')].filter(e=>{const b=e.getBoundingClientRect(),t=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return b.width&&t&&e.contains(t)&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>2}).map(e=>e.innerText)})()")
    check('messages : aucun bouton caché pendant un test', not hid, hid); pg.evaluate("endTest();document.querySelectorAll('#toasts').forEach(e=>e.remove())")
    # v22.5 : mode reprise : la course GPS est bloquée, même par un appel direct ; annuler ne change rien
    pg.evaluate("closeSheet();S.reprise={on:1,since:today(),z:['cheville']};save();gpsStart('course',true,true)"); pg.wait_for_selector('#askBg', timeout=3000)
    tx = pg.evaluate("document.querySelector('#askBg').innerText"); pg.click('#askBg [data-a="0"]'); pg.wait_for_timeout(200)
    check('reprise : course GPS bloquée', 'Bloqué pendant ta reprise' in tx and pg.evaluate('!G && repOn()'), tx[:80]); pg.evaluate("S.reprise=null;save()")
    # RGPD : tout effacer (téléphone + serveur simulé)
    pg.evaluate("S.syncCode='ABCDE-FGHIJ-KLMNO-PQRST';S.server=location.origin;S.social={uid:'u1234567890abcdef',key:'k'.repeat(30)};save()")
    pg.evaluate("void wipeAll()")  # deux confirmations dans l'appli (plus de fenêtre du navigateur)
    for _ in range(2): pg.wait_for_selector('#askBg', timeout=3000); pg.click('#askBg [data-a="1"]'); pg.wait_for_timeout(250)
    pg.wait_for_timeout(3500)
    check('RGPD : effacement serveur demandé', any(c[0] == 'DELETE' and c[1].startswith('/sync/') for c in calls) and any(c == ('DELETE', '/me') for c in calls), calls)
    check('RGPD : téléphone vidé', pg.evaluate("S.sessions.length===0"))
    check('aucune erreur JavaScript', not errs, errs[:2])
    b.close()
print(f"\n{'ÉCHEC : ' + ', '.join(fails) if fails else 'Tous les parcours OK'}"); sys.exit(1 if fails else 0)
