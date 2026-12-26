# Parcours d’une équipe : un coach, trois joueurs, le vrai serveur en local. Groupe, calendrier, envoi à tous, tableau, absences.
import os, subprocess, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8953; U = f'http://127.0.0.1:{PORT}/index.html'
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests', 'dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
INIT = """([n, srv]) => { document.querySelectorAll('#land,#igate,#onb,.bog-splash').forEach(e => e.remove()); S.onb = true; S.privSeen = 1; S.landSeen = 1; Object.assign(S.profile, { prenom: n, sexe: 'h', naissance: '1990-01-01', mat: ['aucun'], start: 'debut', jours: 3, obj: 'forme' }); S.health = { done: true, asked: 1, items: [], conds: {} }; S.consent = { cgu: PRIV_V, cguAt: today() }; S.server = srv; S.prepSheet = false; S.manga = false; delete S.social; save(); window.ask = async () => true; window.VX = 1; 0 }"""
ok = 0
def check(n, c):
    global ok
    if not c: print('✗', n); raise SystemExit(1)
    ok += 1; print('✓', n)
view = lambda pg: pg.evaluate("document.getElementById('view').innerText").replace('\u202f', ' ').replace('\xa0', ' ')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); E = []; P = {}
        for n in ('Coach', 'Léa', 'Tom', 'Inès'):
            cx = b.new_context(viewport={'width': 390, 'height': 844}); cx.route(lambda u: '127.0.0.1' not in u, lambda r: r.abort()); pg = P[n] = cx.new_page()
            pg.on('pageerror', lambda e, n=n: E.append((n, str(e)))); pg.goto(U); pg.wait_for_timeout(1200); pg.evaluate(INIT, [n, f'http://127.0.0.1:{PORT}'])
        c = P['Coach']; shot = lambda pg, n: (pg.wait_for_timeout(1200), pg.screenshot(path=os.path.join(os.environ['SHOTS'], n + '.png'))) if os.environ.get('SHOTS') else None
        c.evaluate("go('coach')"); c.fill('#coN', 'Coach Marc'); c.click('#coGo'); c.wait_for_timeout(1200); c.evaluate('closeSheet()'); code = c.evaluate('cCode()')
        for n in ('Léa', 'Tom', 'Inès'):
            k = P[n]; k.evaluate('c => coachJoinForm(c)', code); k.wait_for_timeout(500); k.evaluate('c => coachJoin(c)', code); k.wait_for_timeout(900)
        # activités : Léa a mal au genou et une charge qui monte, Tom va bien, Inès ne partage pas ses douleurs
        P['Léa'].evaluate("[1, 3, 5, 9, 14, 20, 27].forEach((n, i) => S.sessions.push({ id: 'l' + n, date: ymdAdd(today(), -n), sport: 'collectif', nom: 'Handball', dur: 90, rpe: i < 3 ? 8 : 6 })); S.pain = { genou: { lvl: 5, since: today() } }; save(); coachShare(1); 0")
        P['Tom'].evaluate("[2, 4].forEach(n => S.sessions.push({ id: 't' + n, date: ymdAdd(today(), -n), sport: 'collectif', nom: 'Handball', dur: 90, rpe: 7 })); save(); coachShare(1); 0"); P['Inès'].evaluate("S.sessions.push({ id: 'i1', date: ymdAdd(today(), -1), sport: 'muscu', nom: 'Haut du corps', dur: 45, rpe: 6 }); coachToggle('pain', false); 0")
        for n in ('Léa', 'Tom', 'Inès'): P[n].wait_for_timeout(700)
        reload = lambda: (c.evaluate("closeSheet(); coachLoad()"), c.wait_for_timeout(1500))
        c.evaluate("CLIST = null; go('coach')"); c.wait_for_timeout(1800); check('trois clients, groupes proposés', 'Mes groupes' in view(c).replace('MES GROUPES', 'Mes groupes') and c.evaluate('CLIST.length') == 3)
        # créer le groupe
        c.click("text=Créer un groupe"); c.wait_for_timeout(400); c.click("#sheetBg button:has-text('Créer le groupe')"); check('nom manquant : cause écrite', 'Donne un nom' in c.inner_text('#cgErr')); c.fill('#cgN', 'Seniors'); c.select_option('#cgS', 'hand'); c.wait_for_timeout(200)
        t = c.inner_text('#sheetBg'); check('le sport affiche ses contraintes, le nom saisi reste', 'les jambes et les épaules à garder frais' in t and 'épaule du lanceur' in t and c.input_value('#cgN') == 'Seniors'); [x.check() for x in c.query_selector_all('#sheetBg .tgl input')]; shot(c, 'eq-groupe'); c.click("#sheetBg button:has-text('Créer le groupe')"); c.wait_for_timeout(500)
        t = view(c); check('page du groupe : trois membres, pas de calendrier', '3 membres' in t and 'Pas de calendrier' in t)
        check('tableau : Tom disponible, Léa à adapter, Inès à demander', '1 disponible · 1 à adapter · 1 à demander' in t and 'Genou 5/10' in t and 'Douleurs non partagées' in t); check('charge de Léa comparée à son habitude', c.evaluate("cLoad(CDATA[CLIST.find(c => CDATA[c.id].name === 'Léa').id]).v") == 2160 and '(+' in t); order = c.evaluate("[...document.querySelectorAll('.ccl b')].map(e => e.textContent).join()"); check('le plus urgent en premier : ' + order, order == 'Léa,Inès,Tom')
        # calendrier
        d3 = c.evaluate("ymdAdd(today(), 3)"); d2 = c.evaluate("ymdAdd(today(), 2)"); c.click(".gcal button"); c.wait_for_timeout(400); c.click('#ccGo'); check('calendrier vide refusé', 'Choisis un jour habituel' in c.inner_text('#ccErr')); c.fill('#ccD', d3); c.fill('#ccX', 'à Brest'); c.click('text=Ajouter cette date'); c.wait_for_timeout(300); wd = c.evaluate("(evDow(today()) + 5) % 7"); c.evaluate(f"cCalWd({wd})"); c.wait_for_timeout(200); shot(c, 'eq-calendrier')
        check('dates à venir listées', 'à Brest' in c.inner_text('#sheetBg') and 'jour habituel' in c.inner_text('#sheetBg')); c.click('#ccGo'); c.wait_for_timeout(2500); check('envoyé aux trois', c.evaluate("!document.getElementById('sheetBg') && cSeaTodo().length") == 0 and 'à Brest' in view(c)); shot(c, 'eq-page')
        for n in ('Léa', 'Tom', 'Inès'): P[n].evaluate("go('home'); coachMsgCheck()")
        k = P['Tom']; k.wait_for_timeout(1000); t = view(k); check('joueur : calendrier proposé, sans carte de message vide', 't’envoie un calendrier' in t and 'à Brest' in t and 'Message de ton coach' not in t); shot(k, 'eq-joueur'); check('rien ne change avant son accord', not k.evaluate('seasonOn()'))
        k.click("#view button:has-text('Suivre')"); k.wait_for_timeout(1200); check('suivi : le match compte, la carte disparaît, le point s’éteint', k.evaluate("isMatch(ymdAdd(today(), 3)) && !S.season && !coachPending()") and 't’envoie un calendrier' not in view(k)); P['Léa'].click("#view button:has-text('Suivre')"); P['Inès'].click("#view button:has-text('Non merci')"); P['Inès'].wait_for_timeout(900); check('refusé : aucun effet, et reproposé dans Mon coach', P['Inès'].evaluate("!seasonOn() && !coachPending()")); P['Inès'].evaluate("go('moncoach')"); P['Inès'].wait_for_timeout(400); check('… « Suivre le calendrier » disponible', 'Suivre le calendrier de Coach Marc' in view(P['Inès']))
        # envoi au groupe : préparation du sport, une personne retirée
        c.wait_for_timeout(3200); reload(); check('suivi par 2 sur 3', 'Suivi par 2 sur 3' in view(c)); c.click('text=Composer un programme'); c.wait_for_timeout(500); c.click("#view .seg button:has-text('Catalogue')"); c.wait_for_timeout(500); t = c.inner_text('#sheetBg'); check('envoi : tout le groupe coché, préparation du sport en tête', 'Envoyer à 3 membres' in t and 'Préparation Handball' in t); shot(c, 'eq-envoi'); c.click("#sheetBg .li:has-text('Faite pour ce sport')"); c.wait_for_timeout(400); c.click("#sheetBg summary:has-text('retirer quelqu’un')"); c.wait_for_timeout(300); check('état affiché à côté du nom', 'À adapter' in c.inner_text('#sheetBg')); c.locator("#sheetBg label.tgl:has-text('Inès') input").uncheck(); check('une personne retirée', 'Envoyer à 2 membres' in c.inner_text('#csGo')); shot(c, 'eq-envoi2'); c.fill('#csM', 'On attaque la préparation'); c.click('#csGo'); c.wait_for_timeout(2500); check('programme envoyé aux deux', c.evaluate("!document.getElementById('sheetBg')"))
        for n in ('Léa', 'Tom', 'Inès'): P[n].evaluate("go('home'); coachMsgCheck()")
        k.wait_for_timeout(1000); t = view(k); check('Tom reçoit le programme, son calendrier reste suivi', 'Préparation Handball' in t and k.evaluate("isMatch(ymdAdd(today(), 3)) && CMSG.sea.L.length === 1")); check('Inès n’a rien reçu de plus', 'Préparation Handball' not in view(P['Inès']))
        k.evaluate('coachApply()'); k.wait_for_timeout(1200); check('planning : aucune séance la veille, le jour, le lendemain', k.evaluate("[0, 1].flatMap(o => weekPlan(o).items).every(i => !evBusy(i.date)) && ppSchedule(progPlan()).every(([d]) => !evBusy(d))")); shot(k, 'eq-joueur-prog')
        # le coach décale le match : mis à jour tout seul, le programme pas encore appliqué par Léa reste joint
        c.evaluate("cCalForm(cGrps()[0].id)"); c.wait_for_timeout(300); c.evaluate("d => cCalDel(d)", d3); c.fill('#ccD', d2); c.fill('#ccX', 'reporté'); c.click('text=Ajouter cette date'); c.wait_for_timeout(200); c.click('#ccGo'); c.wait_for_timeout(2500)
        for n in ('Léa', 'Tom'): P[n].evaluate("go('home'); coachMsgCheck()")
        k.wait_for_timeout(1000); check('match déplacé chez Tom sans rien toucher', k.evaluate("isMatch(ymdAdd(today(), 2)) && !isMatch(ymdAdd(today(), 3)) && matchCtx() === 'j2'")); t = view(k); check('Aujourd’hui : consigne du sport, programme en cours inchangé', 'Match dans 2 jours' in t and 'ni épaules fatiguées' in t and k.evaluate("S.prog.id === 'sp_hand' && !coachPending()")); shot(k, 'eq-j2'); check('Léa : programme et message toujours là', 'Préparation Handball' in view(P['Léa']) and 'On attaque la préparation' in view(P['Léa']))
        # absence signalée par le joueur, puis notée par le coach
        k.evaluate("go('moncoach')"); k.wait_for_timeout(500); shot(k, 'eq-moncoach'); k.evaluate("document.querySelector('.tgl input[aria-label^=\"Présence\"]').click()"); k.wait_for_timeout(4500); check('absent : le match ne compte plus pour lui', k.evaluate("!isMatch(ymdAdd(today(), 2))") and 'absence signalée' in view(k)); reload(); check('le coach voit l’absence prévue', 'Absence prévue' in view(c)); shot(c, 'eq-page2')
        c.click('text=Absences du jour'); c.wait_for_timeout(300); c.locator("#sheetBg label.tgl:has-text('Tom') input").check(); c.click("#sheetBg button:has-text('Terminé')"); c.wait_for_timeout(500); check('absence du jour notée', '1 absence' in view(c) and 'Noté par toi' in view(c))
        # nouveau membre, puis sortie du groupe : le calendrier est retiré
        c.click('text=Modifier le groupe'); c.wait_for_timeout(300); c.locator("#sheetBg label.tgl:has-text('Tom') input").uncheck(); c.click("#sheetBg button:has-text('Enregistrer')"); c.wait_for_timeout(500); check('sortie du groupe : calendrier à mettre à jour', 'Calendrier à envoyer' in view(c) and 'Tom n’a pas encore' in view(c)); c.click("#view .tip button"); c.wait_for_timeout(1500); check('… et envoyé', 'Calendrier à envoyer' not in view(c)); k.evaluate('coachMsgCheck()'); k.wait_for_timeout(1000); check('Tom n’a plus ce calendrier, garde son programme', k.evaluate("!seasonOn() && S.prog.id === 'sp_hand'"))
        c.evaluate("go('coach')"); c.wait_for_timeout(600); t = view(c); check('accueil : groupe résumé', 'Seniors' in t and 'Match dans 2 jours' in t); shot(c, 'eq-accueil')
        # espace étroit : rien ne déborde
        for w in (320, 375):
            c.set_viewport_size({'width': w, 'height': 700}); k.set_viewport_size({'width': w, 'height': 700}); G = c.evaluate('cGrps()[0].id')
            for js in ("go('coach')", f"go('coach',{{s:'g',g:'{G}'}})", f"cGrpForm('{G}')", f"cCalForm('{G}')", f"coachSendForm('',{{g:'{G}'}})", f"cAbsForm('{G}')"):
                c.evaluate("closeSheet(); " + js); c.wait_for_timeout(350); check(f'{w} px sans débordement : {js[:14]}', c.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.sheet')].every(e => e.scrollWidth <= e.clientWidth + 1)"))
        c.set_viewport_size({'width': 390, 'height': 844}); c.evaluate("closeSheet(); go('coach')")
        # hors ligne : l’échec est dit, et le calendrier reste à envoyer
        G = c.evaluate('cGrps()[0].id'); sv = c.evaluate('S.server'); c.evaluate("g => { cCalForm(g); }", G); c.wait_for_timeout(300); c.evaluate("S.server = 'http://127.0.0.1:1'; cCalWd(evDow(today())); 0"); c.click('#ccGo'); c.wait_for_timeout(1500); check('hors ligne : calendrier gardé, envoi à refaire', c.evaluate("cSeaTodo().length") == 2 and any('0 sur 2' in x for x in c.evaluate("[...document.querySelectorAll('.toast')].map(e => e.innerText)"))); c.evaluate("s => { S.server = s; 0 }", sv); c.evaluate('cGrpDel(cGrps()[0].id)'); c.wait_for_timeout(1800); check('groupe supprimé : clients gardés, calendrier retiré', c.evaluate("cGrps().length === 0 && CLIST.length === 3 && cSeaTodo().length === 0"))
        check('aucune erreur JavaScript ' + str(E[:3]), not E); b.close()
    print(f'\n{ok} vérifications équipe réussies')
finally: srv.kill()
