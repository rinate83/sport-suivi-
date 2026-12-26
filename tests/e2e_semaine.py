# Semaine du coach : glisser au doigt (téléphone) et à la souris (ordinateur), envoi, réception aux bons jours. Vrai serveur en local.
import os, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8954; U = f'http://127.0.0.1:{PORT}/index.html'
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests', 'dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
src = open(os.path.join(ROOT, 'tests', 'e2e_equipe.py'), encoding='utf8').read(); i = src.index('INIT = """'); INIT = eval(src[i + 7:src.index('\n', i)])
ok = 0
def check(n, c):
    global ok
    if not c: print('✗', n); raise SystemExit(1)
    ok += 1; print('✓', n)
view = lambda pg: pg.evaluate("document.getElementById('view').innerText").replace('\u202f', ' ').replace('\xa0', ' ')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); E = []
        def mk(n, vp, touch):
            cx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=touch, is_mobile=touch); cx.route(lambda u: '127.0.0.1' not in u, lambda r: r.abort()); pg = cx.new_page(); pg.on('pageerror', lambda e: E.append((n, str(e)))); pg.goto(U); pg.wait_for_timeout(1200); pg.evaluate(INIT, [n, f'http://127.0.0.1:{PORT}']); return pg
        c = mk('Coach', (390, 844), True); k = mk('Léa', (390, 844), True); cdp = c.context.new_cdp_session(c)
        SH = lambda pg, n: (pg.wait_for_timeout(500), pg.screenshot(path=os.path.join(os.environ['SHOTS'], n + '.png'))) if os.environ.get('SHOTS') else None
        def box(pg, sel, n=0): e = pg.locator(sel).nth(n).bounding_box(); return (e['x'] + e['width'] / 2, e['y'] + e['height'] / 2)
        def swipe(a, z, shot=None):
            T = lambda t, x, y: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y}]})
            T('touchStart', *a); c.wait_for_timeout(40)
            for s in range(1, 13): T('touchMove', a[0] + (z[0] - a[0]) * s / 12, a[1] + (z[1] - a[1]) * s / 12); c.wait_for_timeout(20)
            if shot: SH(c, shot)
            T('touchEnd', 0, 0); c.wait_for_timeout(350)
        check('pas de raccourci Coach sans espace coach', c.locator('#nav [data-v=coach]').count() == 0)
        c.evaluate("go('coach')"); c.fill('#coN', 'Coach Marc'); c.click('#coGo'); c.wait_for_timeout(1200); c.evaluate('closeSheet()'); code = c.evaluate('cCode()'); check('raccourci Coach dans la barre, Démarrer au centre', c.locator('#nav [data-v=coach]').count() == 1 and abs(box(c, '#nav .plus')[0] - 195) < 3)
        k.evaluate('c => coachJoinForm(c)', code); k.wait_for_timeout(500); k.evaluate('c => coachJoin(c)', code); k.wait_for_timeout(900); c.evaluate("go('home'); CLIST = null"); c.click('#nav [data-v=coach]'); c.wait_for_timeout(1800); check('un appui ouvre Mes clients', 'Mes clients' in view(c) and 'Léa' in view(c))
        c.click('text=Composer un programme >> nth=0'); c.wait_for_timeout(400); c.click("#sheetBg .li:has-text('Léa')"); c.wait_for_timeout(500); check('semaine vide, types proposés', 'Que veux-tu travailler' in view(c).replace('QUE VEUX-TU TRAVAILLER', 'Que veux-tu travailler')); D = "cwGet(route.w).D.map(s => s ? s.ty : '-').join()"
        for t in ('Musculation', 'Course', 'Renfo'): c.click(f".cwt button:has-text('{t}')"); c.wait_for_timeout(150)
        d0 = c.evaluate(D); check('trois séances placées et remplies ' + d0, sorted(d0.split(',')) == ['-'] * 4 + ['course', 'muscu', 'renfo'] and c.evaluate("cwList(cwGet(route.w)).every(x => cwN(x.s) >= 3)"))
        # glisser une séance vers un autre jour
        A = d0.split(','); fr = A.index('muscu'); to = next(i for i in range(6, -1, -1) if A[i] == '-'); c.evaluate("document.querySelector('#cww').scrollIntoView({ block: 'start' }); window.scrollBy(0, -90)"); c.wait_for_timeout(300); swipe(box(c, f'.cwd[data-day="{fr}"] .dgh'), box(c, f'.cwd[data-day="{to}"]'), 'sem-glisser'); A[to], A[fr] = 'muscu', '-'; check('séance glissée sur un autre jour', c.evaluate(D) == ','.join(A))
        # glisser un type sur un jour libre
        c.evaluate('window.scrollTo(0, 0)'); c.wait_for_timeout(200); fj = next(i for i in range(7) if A[i] == '-'); swipe(box(c, '.cwt button[data-dg="ty:mob"]'), box(c, f'.cwd[data-day="{fj}"]')); A[fj] = 'mob'; check('type glissé sur un jour', c.evaluate(D) == ','.join(A)); SH(c, 'sem-semaine')
        # l’éditeur
        c.click(f'.cwd[data-day="{to}"] .cwc-b'); c.wait_for_timeout(500); I = "cwGet(CE.t).D[CE.d].items.map(i => i.mv)"; L0 = c.evaluate(I); n0 = len(L0); check('éditeur ouvert', n0 >= 4); SH(c, 'sem-editeur')
        x = box(c, '.cex', 1); mv = c.locator('.cex').nth(1).get_attribute('data-dg')[3:]; y1 = c.locator('.cei').nth(1).bounding_box(); swipe(x, (x[0], y1['y'] + 6), 'sem-glisser2'); L1 = c.evaluate(I); check('exercice glissé à la 2e place', len(L1) == n0 + 1 and L1[1] == mv)
        sl = c.evaluate("document.getElementById('ceX').scrollLeft"); x = box(c, '.cex', 2); swipe(x, (x[0] - 220, x[1] + 4)); check('geste horizontal : la réserve défile, rien ne s’ajoute', c.evaluate("document.getElementById('ceX').scrollLeft") > sl and len(c.evaluate(I)) == n0 + 1)
        swipe(box(c, '.cei .dgh', 0), (30, c.locator('.cei').nth(2).bounding_box()['y'] + 50)); L2 = c.evaluate(I); check('1er exercice descendu à la 3e place', L2[2] == L1[0] and L2[0] == L1[1])
        c.locator('.cex').nth(0).tap(); c.wait_for_timeout(300); check('un simple appui ajoute à la fin', len(c.evaluate(I)) == n0 + 2)
        c.locator('.cei-b').nth(0).tap(); c.wait_for_timeout(300); c.click('.cei.op button[aria-label="Séries : plus"]'); c.click('.cei.op button[aria-label^="Charge"][aria-label$="plus"]'); c.wait_for_timeout(200); check('réglages : 4 séries, une charge', c.evaluate("(s => s.length === 4 && s.every(z => z.kg > 0))(ceL()[0].sets)")); c.click('.cei.op button:has-text("Retirer")'); c.wait_for_timeout(200); check('retirer', len(c.evaluate(I)) == n0 + 1); c.click('#toasts button'); c.wait_for_timeout(200); check('… et annuler', len(c.evaluate(I)) == n0 + 2)
        c.fill('#ceQ', 'traction'); c.wait_for_timeout(300); check('recherche', 'raction' in c.locator('.cex').nth(0).inner_text()); c.fill('#ceN', 'Force du lundi'); c.click('text=Terminé'); c.wait_for_timeout(400); check('nom gardé, retour à la semaine', 'Force du lundi' in view(c))
        # course : une étape glissée, une étape réglée
        dc = A.index('course'); c.evaluate(f"cwEdit(route.w, {dc})"); c.wait_for_timeout(400); x = box(c, '.cex[data-dg="bk:int"]'); y2 = c.locator('.cei').nth(2).bounding_box(); swipe(x, (x[0], y2['y'] + 5)); check('fractionné glissé avant le retour au calme', c.evaluate("ceL().map(b => b.k).join()") == 'ech,fac,int,cal'); c.locator('.cei-b').nth(2).tap(); c.wait_for_timeout(200); c.click('text=En mètres'); c.wait_for_timeout(200); SH(c, 'sem-course'); check('étape en clair', '8 × 200 m, récupération 1 min' in c.inner_text('.cei.op')); c.click('text=Terminé')
        # une séance vide est refusée, puis envoi
        e = next(i for i in range(7) if A[i] == '-'); c.evaluate(f"cwAdd(route.w, 'muscu', {e}); cwGet(route.w).D[{e}].items = []; render()"); c.click('text=Continuer'); c.wait_for_timeout(300); check('séance vide : pas d’envoi', c.locator('#sheetBg').count() == 0); c.evaluate(f"cwDel(route.w, {e})"); c.click('text=Continuer'); c.wait_for_timeout(500); t = c.inner_text('#sheetBg'); check('récapitulatif par jour', 'Force du lundi' in t and ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][to] in t); SH(c, 'sem-envoi'); c.click('#csGo'); c.wait_for_timeout(1800); check('envoyé', c.locator('#sheetBg').count() == 0 and c.evaluate('!route.s'))
        k.evaluate("go('home'); coachMsgCheck()"); k.wait_for_timeout(1000); k.evaluate("document.querySelector('.cplan').open = true"); SH(k, 'sem-recu'); k.evaluate('coachApply()'); k.wait_for_timeout(1500); P = k.evaluate("({ d: PROGRAMS.find(p => p.id === 'coachp').days, w: [0, 1].flatMap(o => weekPlan(o).items).map(i => [i.s.day, evDow(i.date), i.s.nom]), n: nextProgSession().s.nom })"); days = [i for i in range(7) if A[i] != '-']; check('client : mêmes jours ' + str(P['d']), P['d'] == days and len(P['w']) >= 4 and all(a == z for a, z, _ in P['w']) and any(a == to and 'Force du lundi' in nm for a, _, nm in P['w'])); SH(k, 'sem-client')
        c.evaluate("cwOpen('c:' + CLIST[0].id)"); c.wait_for_timeout(400); check('la semaine est gardée pour la suite', 'Force du lundi' in view(c)); c.evaluate("go('coach')"); 
        for w in (320, 375):
            c.set_viewport_size({'width': w, 'height': 700}); c.evaluate("cwOpen('c:' + CLIST[0].id)"); c.wait_for_timeout(300); a = c.evaluate("document.documentElement.scrollWidth <= innerWidth"); c.evaluate(f"cwEdit(route.w, {to}); ceOpen(0)"); c.wait_for_timeout(300); z = c.evaluate("[...document.querySelectorAll('#ced .ce-h,#ceS')].every(e => e.scrollWidth <= e.clientWidth + 1)"); c.evaluate("ceClose(); go('home')"); n = c.evaluate("[...document.querySelectorAll('#nav button')].every(e => e.scrollWidth <= e.clientWidth + 1)"); check(f'{w} px sans débordement {a} {z} {n}', a and z and n)
        # ordinateur : barre à gauche, deux panneaux, souris
        o = mk('Marc', (1366, 800), False); o.evaluate("window.coachLoad = () => {}; S.coach = { space: { id: 'ABCDEFGH', k: 'K'.repeat(20), n: 'M', v: 1 }, grp: [] }; CLIST = [{ id: 'u0', mt: 0 }]; CDATA = { u0: { name: 'Léa' } }; CLT = Date.now(); save(); cwOpen('c:u0'); cwAdd('c:u0', 'muscu', 0)"); o.wait_for_timeout(500)
        nb = o.locator('#nav').bounding_box(); check('barre à gauche', nb['x'] == 0 and nb['height'] == 800 and nb['width'] < 120); check('semaine en 7 colonnes', o.evaluate("new Set([...document.querySelectorAll('.cwd')].map(e => Math.round(e.getBoundingClientRect().top))).size") == 1)
        def mouse(a, z): o.mouse.move(*a); o.mouse.down(); o.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, steps=6); o.mouse.move(*z, steps=8); o.mouse.up(); o.wait_for_timeout(300)
        mouse(box(o, '.cwd[data-day="0"] .dgh'), box(o, '.cwd[data-day="3"]')); check('séance déplacée à la souris', o.evaluate(D) == '-,-,-,muscu,-,-,-'); o.click('.cwd[data-day="3"] .cwc-b'); o.wait_for_timeout(400); n1 = o.evaluate(I); mv = o.locator('.cex').nth(3).get_attribute('data-dg')[3:]; yb = o.locator('.cei').nth(2).bounding_box(); mouse(box(o, '.cex', 3), (yb['x'] + 200, yb['y'] + 5)); n2 = o.evaluate(I); check('exercice glissé depuis la bibliothèque à droite', len(n2) == len(n1) + 1 and n2[2] == mv); o.keyboard.press('Escape'); o.wait_for_timeout(300); check('Échap ferme l’éditeur', o.locator('#ced').count() == 0)
        check('aucune erreur JavaScript ' + str(E[:3]), not E); b.close()
    print(f'\n{ok} vérifications semaine réussies')
finally: srv.kill()
