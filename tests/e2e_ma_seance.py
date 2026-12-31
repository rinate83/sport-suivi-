# v36.0 : modifier un exercice depuis « Détail » avant de commencer : séries, répétitions, charge, repos, remplacement, retrait, retour, garde-fou de blessure ; accueil, lancement et montre lisent la même séance.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8974; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1); SEED = re.search(r'SEED = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_pages.py'), encoding='utf8').read(), re.S).group(1)
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block', reduced_motion='reduce').new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300]))
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(1500); J = g.evaluate; W = g.wait_for_timeout; J(SEED); W(600)
        shot = lambda n: OUT and g.screenshot(path=f'{OUT}/seance-{n}.png')
        S0 = "nextProgSession().s.items.map(i => [i.mv, i.sets, i.reps || i.sec, i.rest])"; base = J(S0); row = lambda mv: g.locator(f".ap-it:has(.ed-b[onclick*=\"'{mv}'\"])"); pen = lambda mv: (row(mv).locator('.ed-b').click(), W(300)); step = lambda l, s: (g.locator(f'.sheet .stepper button[aria-label="{l} : {s}"]').click(), W(120)); val = lambda l: g.locator(f'.sheet .ce-st:has(span:text-is("{l}")) .stepper span').inner_text(); back = lambda: (g.locator('.sheet button:has-text("Revenir à ma séance")').click(), W(300))
        g.click('.hero-d'); W(300); n = g.locator('.ap-it').count(); check('« Détail » : un crayon par exercice', g.locator('.ap-it .ed-b').count() == n == len(base), n); shot('detail')
        pen('dc'); shot('reglage'); check('réglages lus dans la séance', (val('Séries'), val('Répétitions'), val('Charge'), val('Repos')) == ('4', '8', J("kgTxt(suggest('dc', 8, false, nextProgSession().s.items.find(i => i.mv === 'dc').tempo).kg)") + ' kg', '2 min'), (val('Séries'), val('Répétitions'), val('Charge')))
        step('Séries', 'moins'); step('Répétitions', 'plus'); step('Répétitions', 'plus'); step('Repos', 'plus'); step('Charge', 'plus'); check('chaque appui se voit tout de suite', (val('Séries'), val('Répétitions'), val('Repos')) == ('3', '10', '2 min 15') and val('Charge').endswith('kg')); kg = val('Charge'); back()
        t = row('dc').inner_text(); check('la séance montre le réglage', f'3 × 10 · {kg}' in t and 'Réglé par toi' in t, t); check('le nom de la séance ne change pas pour un simple réglage', 'modifiée' not in g.inner_text('.sheet h2'))
        pen('squat'); nm = g.locator('#edRes .li b').first.inner_text(); check('remplaçants : aucun déjà dans la séance', not J("(() => { const s = nextProgSession().s.items.map(i => i.mv); return edAlts(edItem('squat', 0), new Set(s)).some(q => s.includes(q.id)); })()")); g.locator('#edRes .li').first.click(); W(400)
        t = row('squat').inner_text(); new = J("nextProgSession().s.items.find(i => i.ed && i.ed.f === 'squat').mv"); check('un appui remplace l’exercice', nm in t and 'Remplace Squat barre' in t and 'modifiée par toi' in g.inner_text('.sheet h2'), t); shot('remplace')
        pen('rowb'); g.fill('.sheet input[type=search]', 'tirage'); W(200); R = g.locator('#edRes .li').count(); check('recherche par nom', R > 0); g.fill('.sheet input[type=search]', ''); W(200); g.click('.sheet button:has-text("Retirer de cette séance")'); W(300); check('retiré, avec un retour possible', g.locator('.ap-it').count() == n - 1 and 'Retiré : Rowing barre' in g.inner_text('.sheet'))
        g.click('.ed-x .btn'); W(300); check('« Remettre » le ramène', g.locator('.ap-it').count() == n); J('closeSheet()'); W(200); check('accueil : la même séance', 'modifiée par toi' in g.inner_text('.hbl').lower())
        # lancement : mêmes exercices, mêmes chiffres, et ce qui était prévu reste connu (coach)
        g.click('.hero-go'); W(400); J('startLive(PREP.sess, Object.assign({}, PREP.opt, { skipPrep: true }))'); W(500); L = J("L.items.map(i => [i.mv, i.pm, i.sets.length, i.sets[0].reps || i.sets[0].sec, i.sets[0].kg, i.rest])"); d = next(x for x in L if x[1] == 'dc'); s = next(x for x in L if x[1] == 'squat')
        check('lancée telle que réglée', d[0] == 'dc' and d[2:4] == [3, 10] and f"{d[4]:g}".replace('.', ',') + ' kg' == kg and d[5] == 135 and s[0] == new and len(L) == n, L)
        J('L = null; document.querySelector("#live").remove(); document.body.style.overflow = ""; localStorage.removeItem(LIVEKEY); go("home")'); W(300)
        # douleur notée après coup : le remplaçant déconseillé est abandonné, le programme adapté reprend sa place
        J("S.pain = { genou: { lvl: 6, since: today() } }; save(); render()"); W(300); check('genou à 6/10 ensuite : aucun exercice déconseillé', not J("nextProgSession().s.items.some(i => !isSoin(i) && edBad(i.mv))"), J(S0)); J("seanceApercu()"); W(300)
        J("edSheet(...nextProgSession().s.items.find(i => i.eo && !i.soin).eo)"); W(300); g.fill('.sheet input[type=search]', 'squat barre'); W(300); check('recherche : un exercice déconseillé ne se choisit pas', g.locator('#edRes .li[disabled]').count() > 0 and 'Déconseillé' in g.inner_text('#edRes')); J("S.pain = {}; save(); render(); seanceApercu()"); W(300)
        # tout remettre
        g.click('.sheet button:has-text("Remettre toute la séance")'); W(300); check('« Remettre comme prévu » : séance d’origine', J(S0) == base and not J('!!S.prog.ed'), J(S0))
        # garder dans tout le programme
        pen('dc'); g.locator('#edRes .li').first.click(); W(300); new = J("nextProgSession().s.items.find(i => i.ed).mv"); g.click('.ed-al'); W(400); check('« Garder dans tout le programme »', J("S.swaps[S.prog.id].dc") == new and any(x[0] == new for x in J(S0)) and not J('!!S.prog.ed'), J(S0)); J("S.swaps = {}; save()")
        # la modification ne suit pas dans la séance suivante
        J("edGet('dc', 0).n = 2; edDone(); S.prog.done.push(nextProgSession().s.key); save(); closeSheet()"); check('séance suivante : rien ne reste', not J("nextProgSession().s.items.some(i => i.ed)")); J("S.prog.done = []; delete S.prog.ed; save()")
        # reprise : 3 séries au maximum ; rééducation : pas de crayon
        J("S.reprise = { on: 1, since: today(), z: ['epaule'] }; save(); seanceApercu()"); W(300); J("(() => { const i = nextProgSession().s.items.find(x => x.eo); edSheet(...i.eo); })()"); W(200); [step('Séries', 'plus') for _ in range(3)]; check('mode reprise : 3 séries au maximum', val('Séries') == '3' and '3 séries au maximum' in g.inner_text('.sheet')); J("S.reprise = null; closeSheet()")
        J("(() => { const id = PROGRAMS.find(p => p.reh).id; S.prog = { id, start: today(), done: [], v22: 1, ph: 0 }; save(); seanceApercu(); })()"); W(300); check('rééducation : aucun crayon, la raison est écrite', g.locator('.ap-it').count() > 0 and g.locator('.ed-b').count() == 0 and 'ne se remplacent pas ici' in g.inner_text('.sheet'))
        # version courte (forme moyenne) : le réglage tient
        J("S.prog = { id: 'fb', start: today(), done: [], v22: 1 }; S.ready = { [today()]: Object.fromEntries(READY_Q.map(([k]) => [k, 3])) }; save(); edGet('dc', 0).n = 4; edDone(); closeSheet(); seanceApercu()"); W(300); check('version courte : tes 4 séries restent 4', '4 × 8' in row('dc').inner_text(), row('dc').inner_text())
        check('rien ne déborde', J('document.documentElement.scrollWidth') <= 391); check('aucune erreur', not E, str(E)); b.close(); print(f'\n{ok} vérifications de la séance modifiée réussies')
finally: srv.kill()
