# Test cardio (v36.5) : marche rapide proposée d'office, saisie du temps et du pouls, résultat, test complémentaire, barème.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8981; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block'); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300]))
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); J = g.evaluate; W = g.wait_for_timeout; J(INIT, ['Test', O]); W(1200)
        shot = lambda n: OUT and g.screenshot(path=f'{OUT}/{n}.png'); toast = lambda: J("[...document.querySelectorAll('#toasts .toast')].map(e => e.innerText).join(' ')")
        J("S.easy = false; S.tests = []; S.sessions = []; S.pain = {}; Object.assign(S.profile, { sexe: 'h', age: 45, poids: 80, taille: 178, start: 'peu', sports: [], pratique: [], mat: ['aucun'] }); closeSheet(); startTest(); TS.step = TESTS.findIndex(t => t.cardio) + 2; renderTest()"); W(600)
        t = g.inner_text('#live'); check('proposé d’office : la marche, pas la course', J("TS.cardio") == 'marche' and 'Marche rapide conseillée' in t and 'sans jamais courir' in t, t[:300]); shot('cardio-1')
        g.locator('#tF').scroll_into_view_if_needed(); W(300); shot('cardio-2'); over = J("[document.documentElement.scrollWidth, ...[...document.querySelectorAll('#live button, #live label')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > 391 || r.left < 0); }).map(e => e.innerText)]"); check('rien ne dépasse', over[0] <= 391 and len(over) == 1, over)
        J("testWatch('tC', 1)"); W(1300); J("clearInterval(TS.t); TS.t0 -= 899000"); g.click('#live button:has-text("Arrivée")'); W(300); check('chrono juste même écran éteint', J("$('#tV').value") in ('15:00', '15:01'), J("$('#tV').value"))
        nxt = lambda: J("saveTestValue(TESTS.findIndex(t => t.cardio))")
        J("$('#tV').value = '15:00'; $('#tF').value = ''"); nxt(); W(200); check('pouls oublié : demandé', 'pouls' in toast().lower() and J("!TS.res.ct"), toast())
        J("$('#tF').value = '130'"); nxt(); W(900); t = J("document.body.innerText"); check('résultat en clair', 'Marche rapide' in t and 'à 4 ou 5 points près' in t and 'au-dessus de la moyenne' in t and 'NaN' not in t and 'undefined' not in t, t[:400]); shot('cardio-3'); J("saveTest(true)"); W(600); r = J("S.tests.at(-1)") or {}; check('résultat : 15 min, pouls 130, 45 ans', r.get('res', {}).get('ct') == {'t': 'marche', 'v': 900, 'fc': 130} and r['scores']['cardio'] == 4 and round(r['info']['vo2'], 1) == 38.8, r)
        J("closeSheet(); tmCardio('marche')"); W(500); t = g.inner_text('#sheetBg'); check('test complémentaire', 'Marche rapide 1,6 km' in t and g.locator('#tmF').count() == 1, t[:200]); shot('cardio-4')
        J("closeSheet(); S.profile.start = 'regulier'; S.tests = []; S.profile.sports = ['course']; startTest(); TS.step = TESTS.findIndex(t => t.cardio) + 2; renderTest()"); W(500); t = g.inner_text('#live'); check('coureur : Cooper, un autre jour, marche au choix', J("TS.cardio") == 'cooper' and 'un autre jour' in t and 'Marche rapide 1,6 km' in t, t[:300]); shot('cardio-5')
        g.click('#live .chip:has-text("Marche rapide")'); W(300); check('changer pour la marche', J("TS.cardio") == 'marche' and g.locator('#tF').count() == 1); check('aucune erreur', not E, E)
        print(ok, 'vérifications du test cardio réussies')
finally: srv.kill()
