# Mouvement (v30.0) : rien ne masque une séance, écrans jamais vides, sens de navigation, casque, douleur en direct, une seule animation, mouvement réduit.
import datetime, os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8976; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
rd = lambda f, k: re.search(k + r' = """(.*?)"""', open(os.path.join(ROOT, 'tests', f), encoding='utf8').read(), re.S).group(1)
INIT, SEED = rd('e2e_coach.py', 'INIT'), rd('e2e_pages.py', 'SEED')
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
AN = "document.getAnimations().filter(a => a.effect && a.effect.target && !(a.effect.getTiming().iterations === Infinity))"
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
def page(b, reduce=False):
    cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block', timezone_id='Europe/Paris', reduced_motion='reduce' if reduce else 'no-preference'); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300]))
    g.clock.install(time=datetime.datetime(2026, 12, 17, 9, 0)); g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate('window.ASK0 = ask; 0'); g.evaluate(INIT, ['Test', O]); g.evaluate('ask = ASK0; 0'); g.wait_for_timeout(1200); g.evaluate(SEED); g.wait_for_timeout(300)
    g.evaluate("closeSheet(); MV.seen.clear(); MV.done.clear(); S.sessions = S.sessions.filter(s => s.date < ymdAdd(today(), -3)).concat([['w1', -3], ['w2', -1]].map(([id, d]) => ({ id, date: ymdAdd(today(), d), sport: 'muscu', nom: 'Haut', dur: 50, rpe: 7, items: [{ mv: 'dc', rest: 90, sets: [1, 2, 3].map(() => ({ reps: 8, kg: 60, done: 1 })) }] }))); save(); lastKey = ''")
    return g, E
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); g, E = page(b); J = g.evaluate; W = g.wait_for_timeout; shot = lambda n: OUT and g.screenshot(path=f'{OUT}/{n}.png')
        # le casque : vraie donnée, synchronisé, une seule fois
        W(400); J("render()"); a = J("+document.querySelector('.hg-p').getAttribute('stroke-dasharray').split(' ')[0]"); W(250); m = J("+document.querySelector('.hg-p').getAttribute('stroke-dasharray').split(' ')[0]"); shot('casque-milieu'); W(1100); z = J("+document.querySelector('.hg-p').getAttribute('stroke-dasharray').split(' ')[0]")
        check('casque : se remplit de 0 à la vraie valeur', a < 20 and a < m <= 50 and z == 50 and J("weekStats().n + '/' + weekGoal()") == '2/4' and J("document.querySelector('.hg-n').textContent") == '2/4', [a, m, z]); shot('casque')
        J("render()"); check('casque : une seule fois', J("+document.querySelector('.hg-p').getAttribute('stroke-dasharray').split(' ')[0]") == 50)
        J("go('sante'); go('home')"); check('casque : pas au retour', J("+document.querySelector('.hg-p').getAttribute('stroke-dasharray').split(' ')[0]") == 50)
        J("S.sessions.push({ ...S.sessions.at(-1), id: 'w3', date: today() }); save(); render()"); v = J("document.querySelector('.hg-n').textContent"); W(1200); check('casque : repart de l’ancienne valeur si une séance s’ajoute', v == '2/4' and J("document.querySelector('.hg-n').textContent") == '3/4', v)
        # la semaine : seuls les jours faits s’allument
        J("MV.done.clear(); document.querySelector('.d.cw').scrollIntoView({ block: 'center' })"); J("mvWeek('#view .cal .d.cw.act', '.n', 'cal')"); L = J(AN + ".filter(a => a.effect.target.matches('.cal .n')).map(a => [a.effect.target.parentElement.dataset.k, a.effect.getTiming().delay + a.effect.getTiming().duration])")
        check('semaine : trois jours faits, 300 ms au plus au total', len(L) == 3 and max(x[1] for x in L) <= 300 and all(J("d => S.sessions.some(s => s.date === d)", x[0]) for x in L), L); W(400)
        J("mvWeek('#view .cal .d.cw.act', '.n', 'cal')"); check('semaine : une seule fois', not J(AN + ".some(a => a.effect.target.matches('.cal .n'))"))
        # changement d’écran : contenu présent à la première image, sens cohérent, 240 ms au plus
        J("window.scrollTo(0, 0)"); bad = []
        for js, d in [("go('programmes')", 't'), ("go('sante')", 't'), ("go('sante',{s:'recup'})", 'f'), ("go('sante')", 'b'), ("go('profil')", 't'), ("go('coach')", 'f'), ("history.back()", 'b'), ("go('sports',{t:'apercu'})", 't'), ("go('charges')", 'f'), ("go('sports',{t:'apercu'})", 'b'), ("go('home')", 't')]:
            J(js); 'back' in js and W(60); r = J("(() => { const v = document.querySelector('#view'), A = v.getAnimations(); return { d: v.dataset.mv, n: A.length, ms: Math.max(0, ...A.map(a => a.effect.getTiming().duration)), o: +getComputedStyle(v).opacity, kids: Math.min(...[...v.querySelectorAll('*')].slice(0, 60).map(e => e.getAnimations().length ? +getComputedStyle(e).opacity : 1)), t: v.innerText.length, w: document.documentElement.scrollWidth }; })()")
            if r['d'] != d or r['n'] != 1 or not 180 <= r['ms'] <= 240 or r['o'] < .69 or r['kids'] < .99 and 'home' not in js or r['t'] < 40 or r['w'] > 391: bad.append((js, d, r))
            W(300)
        check('11 changements d’écran : sens juste, jamais vide', not bad, bad)
        # feuilles
        J("remSheet()"); W(300); J("closeSheet()"); check('feuille : fermée tout de suite pour l’appli, sort en 200 ms', not J("!!document.querySelector('#sheetBg')") and J("document.querySelector('.sheet-bg.out').inert")); W(350); check('feuille : retirée', not J("!!document.querySelector('.sheet-bg')"))
        J("dayPlanSheet()"); W(300); J("dayPlanSheet(30)"); check('feuille remplacée : l’ouverture n’est pas rejouée', J("document.querySelectorAll('.sheet-bg').length === 1 && !document.querySelector('.sheet').getAnimations().length")); J("closeSheet()"); W(300); check('bouton retour : historique cohérent', not J("NAVB.open"))
        J("void ask('Test ?')"); W(200); assert J("!!document.querySelector('#askBg')"); g.keyboard.press('Escape'); check('question : refermée tout de suite', not J("!!document.querySelector('#askBg')")); W(250)
        # boutons
        J("S.sessions = S.sessions.filter(s => s.id !== 'w3'); save(); render()"); bt = g.locator('.hero-go'); bx = bt.bounding_box(); g.mouse.move(bx['x'] + 60, bx['y'] + 20); g.mouse.down(); W(200); sc = J("getComputedStyle(document.querySelector('.hero-go')).scale"); g.mouse.move(5, 5); g.mouse.up(); W(300); check('bouton : s’enfonce et revient', .96 <= float(sc) <= .98 and J("getComputedStyle(document.querySelector('.hero-go')).scale") in ('none', '1'), sc)
        J("document.querySelector('.hero-go').disabled = true"); g.mouse.move(bx['x'] + 60, bx['y'] + 20); g.mouse.down(); W(150); check('bouton désactivé : immobile', J("getComputedStyle(document.querySelector('.hero-go')).scale") in ('none', '1')); g.mouse.up(); J("closeSheet(); render()")
        # douleur en direct : l’aperçu est exactement la séance que l’appli donnera, sans rien enregistrer
        put = "([z, v]) => { const i = document.querySelector(`.painrow input[data-z=${z}]`); i.value = v; i.dispatchEvent(new Event('input')); }"; T = "document.querySelector('#pnRec').innerText"; H = "document.querySelector('.pn-dock').getBoundingClientRect().height"
        J("painForm()"); W(350); h0 = J(H); check('douleur : séance inchangée au départ', 'Inchangée' in J(T)); s0 = J("JSON.stringify(S)"); hs = []
        for z, v, w in [('genou', 3, 'Inchangée'), ('genou', 5, 'Adaptée'), ('genou', 8, 'Avis médical'), ('genou', 5, 'Adaptée')]:
            J(put, [z, v]); t = J(T); hs.append(J(H)); W(320); shot(f'douleur-{v}'); check(f'douleur {z} {v}/10 : {w}, tout de suite', w in t and (v < 4 or f'genou {v}/10' in t), t)
        check('douleur : la mise en page ne saute pas', set(hs) == {h0}, [h0, hs]); check('douleur : rien d’enregistré avant « Enregistrer »', J("JSON.stringify(S)") == s0)
        D = J("(() => { const d = painDiff(painRead()); return { s: d.s1, m: d.m1, r: d.R }; })()"); J("savePain()"); W(300); R = J("(() => { const n = nextProgSession(), o = { src: { type: 'prog', key: n.s.key } }; return { s: liveItems(JSON.parse(JSON.stringify(n.s)), o).reduce((a, i) => a + i.sets.filter(z => z.w !== 'E').length, 0), m: durOf(n.s, o), p: n.s.painRemoved }; })()")
        check('douleur : aperçu = séance réelle', D['s'] == R['s'] and D['m'] == R['m'] and any(x.startswith(R['p'][0]) for x in D['r']), [D, R]); check('douleur : le mode reprise est toujours proposé', 'mode reprise' in g.inner_text('#sheetBg')); J("closeSheet()"); W(250); check('Aujourd’hui : l’adaptation est dite', R['p'][0] in g.inner_text('#view .hm-a')); shot('accueil-adapte')
        J("S.pain = {}; S.reprise = { on: 1, since: ymdAdd(today(), -9), z: ['genou'] }; save(); render()"); J("void careAsk('Course', careWhy())"); W(200); check('reprise : confirmation explicite toujours là', 'Bloqué pendant ta reprise' in g.inner_text('#askBg')); g.keyboard.press('Escape'); W(250)
        # reprise : capacité calculée sur de vraies séries, ou rien
        c = J("repCapa()"); W(900); t = g.inner_text('.hg-l'); check('reprise : capacité et sa source', c['n'] >= 1 and 'Capacité retrouvée' in t and str(c['pc']) in t and '/2 séances cette semaine' in t, [c, t]); shot('casque-reprise')
        J("S.__o = S.sessions; S.sessions = S.sessions.filter(s => s.date < S.reprise.since); save(); render()"); t = g.inner_text('.hg-l'); check('reprise sans comparaison : aucun pourcentage', 'à mesurer' in t and '%' not in t and not J("!!document.querySelector('.hg-n')"), t)
        J("S.sessions = []; S.reprise = null; save(); render()"); t = g.inner_text('.hg-l'); check('aucune séance : état vide honnête', 'première séance' in t and not J("!!document.querySelector('.hg-n')"), t); shot('casque-vide'); J("S.sessions = S.__o; delete S.__o; save(); render()")
        # courbes : tracées une fois, puis fixes
        J("const c = document.createElement('canvas'); c.id = 'tC'; c.style.cssText = 'width:300px;display:block'; document.querySelector('#view').prepend(c); window.PT = [1, 2, 3, 4].map(i => [i * 864e5, 50 + i]); chDraw(c, [{ pts: PT }], {})"); W(120); k = J("CHQ.get(document.querySelector('#tC')).k"); W(1000); k2 = J("CHQ.get(document.querySelector('#tC')).k"); J("chDraw(document.querySelector('#tC'), [{ pts: PT }], {})"); W(80); check('courbe : tracée une fois', k < 1 and k2 == 1 and J("CHQ.get(document.querySelector('#tC')).k") == 1, [k, k2])
        # lancement : le chrono est visible et rien ne le recouvre
        J("startLive(JSON.parse(JSON.stringify(nextProgSession().s)), { skipPrep: true })"); q = "(() => { const c = document.querySelector('#liveClock'), r = c.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === c || c.contains(e); })()"; v0 = J(q); W(900); check('séance : chrono visible dès la première seconde', v0 and J(q)); shot('seance')
        J("painForm()"); W(300); J(put, ['genou', 6]); check('douleur pendant la séance : même aperçu', 'Ta séance en cours' in J(T) and '→' in J(T), J(T)); J("closeSheet()"); check('aucune erreur', not E, E)
        # mouvement réduit : tout est là, rien ne bouge
        g, E = page(b, True); J = g.evaluate; J("render()"); check('mouvement réduit : valeur finale immédiate', J("document.querySelector('.hg-n').textContent") == '2/4' and J("document.querySelector('.hg-p').getAttribute('stroke-dasharray')").startswith('50'))
        J("go('sante',{s:'recup'})"); n = J("document.getAnimations().length"); J("remSheet(); closeSheet()"); check('mouvement réduit : aucune animation, feuille retirée aussitôt', n == 0 and not J("!!document.querySelector('.sheet-bg')"), n); check('aucune erreur (réduit)', not E, E)
        b.close()
    print(f'{ok} vérifications mouvement : tout est bon')
finally: srv.kill()
