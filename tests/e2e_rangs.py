# Rangs et grades (v35.0) : insigne et barre dans Moi, liste des rangs, message de grade, passage de rang, tout disponible hors ligne.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8979; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block'); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300])); g.on('requestfailed', lambda r: E.append(r.url) if '/rangs/' in r.url else None)
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); J = g.evaluate; W = g.wait_for_timeout; J(INIT, ['Test', O]); W(1200)
        shot = lambda n: OUT and g.screenshot(path=f'{OUT}/{n}.png')
        J("S.easy = false; S.sessions = []; S.badges = BADGES.map(b => b[0]); S.tests = []; window.__xp = xp => { const o = xpTotal; S.sessions = [{ id: 'x', date: today(), sport: 'muscu', nom: 'Base', dur: 60, rpe: 6 }]; xpTotal = () => xp; }; closeSheet(); 0")
        good = "[...document.querySelectorAll('.emb img')].every(i => i.complete && i.naturalWidth === 384)"
        for xp, n in ((130, 'Recrue I'), (4000, 'Guerrier II'), (23000, 'Maître I'), (50000, 'Légende')):
            J('xp => { __xp(xp); go("profil"); }', xp); W(500); t = g.inner_text('#view'); check(f'Moi : {n}', n in t and J(good)); shot('moi-' + n.replace(' ', '-'))
        J('__xp(4000); ranksSheet()'); W(700); t = g.inner_text('#sheetBg'); check('liste : 10 rangs, grades du rang actuel', J("document.querySelectorAll('.rrow').length === 10 && document.querySelectorAll('.rgr .got').length === 3") and J(good) and 'Guerrier II' in t); J("document.querySelector('.rrow.cur').scrollIntoView({ block: 'center' })"); W(200); shot('rangs'); check('pas de débordement', J('document.documentElement.scrollWidth <= innerWidth'))
        J("closeSheet(); S.rank = 3; S.rankK = 13; checkRank()"); W(1500); check('nouveau grade : message court', 'Guerrier II' in g.inner_text('.gup') and J("!document.querySelector('.rankup') && S.rankK === 14")); shot('grade'); J('checkRank()'); W(1200); check('annoncé une seule fois', J("document.querySelectorAll('.gup').length <= 1"))
        J("document.querySelector('.gup')?.remove(); __xp(5100); checkRank()"); W(3200); check('nouveau rang : plein écran', 'Vétéran' in g.inner_text('.rankup') and J("S.rank === 4 && S.rankK === 16")); shot('rang'); J("document.querySelector('.rankup').remove()")
        J("S.rank = 4; delete S.rankK; checkRank()"); W(1300); check('mise à jour : rien d’annoncé à tort', J("S.rankK === 16 && !document.querySelector('.gup,.rankup')"))
        J("S.theme2 = 0; document.body.classList.add('light'); __xp(4000); sheet(rankCard())"); W(600); shot('carte-clair'); check('carte du rang : prochain grade', 'Guerrier III' in g.inner_text('.rankc')); J('closeSheet(); ranksSheet()'); W(500); shot('rangs-clair'); J("document.body.classList.remove('light'); closeSheet()")
        check('insignes gardés sur le téléphone', 'rangs/' in open(os.path.join(ROOT, 'sw.js'), encoding='utf8').read() and len(os.listdir(os.path.join(ROOT, 'rangs'))) == 37); check('aucune erreur', not E, E)
        print(ok, 'vérifications des rangs réussies')
finally: srv.kill()
