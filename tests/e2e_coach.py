# Parcours complet de l'espace coach avec deux navigateurs (coach et client) et le vrai serveur en local.
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8951; U = f'http://127.0.0.1:{PORT}/index.html'
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests', 'dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
INIT = """([n, srv]) => { document.querySelectorAll('#land,#igate,#onb,.bog-splash').forEach(e => e.remove()); S.onb = true; S.privSeen = 1; S.landSeen = 1; Object.assign(S.profile, { prenom: n, sexe: 'h', naissance: '1990-01-01', mat: ['aucun'], start: 'debut', jours: 3, obj: 'forme' }); S.health = { done: true, asked: 1, items: [], conds: {} }; S.consent = { cgu: PRIV_V, cguAt: today() }; S.server = srv; save(); window.consentOk = async () => true; window.ask = async () => true; 0 }"""
ok = 0
def check(n, c):
    global ok
    if not c: print('✗', n); raise SystemExit(1)
    ok += 1; print('✓', n)
view = lambda pg: pg.evaluate("document.getElementById('view').innerText")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); E = []; P = {}; CX = {}
        for n in ('coach', 'client'):
            cx = CX[n] = b.new_context(viewport={'width': 390, 'height': 844}); cx.route(lambda u: '127.0.0.1' not in u, lambda r: r.abort()); pg = P[n] = cx.new_page()
            pg.on('pageerror', lambda e, n=n: E.append((n, str(e)))); pg.goto(U); pg.wait_for_timeout(1500); pg.evaluate(INIT, [n.title() + 'x', f'http://127.0.0.1:{PORT}'])
        c, k = P['coach'], P['client']
        c.evaluate("go('coach')"); c.wait_for_timeout(300); c.fill('#coN', 'Coach Marc'); c.evaluate('coachCreate()'); c.wait_for_timeout(1500); c.evaluate('closeSheet()')
        code = c.evaluate("S.coach.space.id + '-' + S.coach.space.k")
        k.evaluate('c => coachJoinForm(c)', code); k.wait_for_timeout(700); check('nom du coach affiché avant l’accord', 'Coach Marc' in k.inner_text('#cjN'))
        k.evaluate('c => coachJoin(c)', code); k.wait_for_timeout(1500)
        c.evaluate("CLIST = null; CDATA = {}; go('coach')"); c.wait_for_timeout(1500); cid = c.evaluate('CLIST[0].id')
        # programme à date différée
        c.evaluate('i => coachSendForm(i)', cid); c.wait_for_timeout(300); c.evaluate("cPick('premiers')"); d = c.evaluate("ymd(new Date(Date.now() + 5 * 864e5))"); c.fill('#csS', d); c.fill('#csM', 'On démarre bientôt')
        c.evaluate('i => coachSend(i)', cid); c.wait_for_timeout(1200); check('envoi confirmé', c.evaluate("!document.getElementById('sheetBg')"))
        k.evaluate("go('home')"); k.evaluate('coachMsgCheck()'); k.wait_for_timeout(1000); check('carte du coach en haut d’Aujourd’hui', 'Programme de ton coach' in view(k))
        k.evaluate('coachApply()'); k.wait_for_timeout(1200); check('programme appliqué à la date du coach', k.evaluate('S.prog.start') == d)
        t = view(k).upper(); check('début différé respecté', 'DÉBUT DU PROGRAMME' in t and 'PRÉVUE AUJOURD’HUI' not in t)
        c.evaluate('i => coachClient(i)', cid); c.evaluate('i => coachHist(i)', cid); c.wait_for_timeout(1200); check('le coach voit « appliqué »', 'appliqué le' in c.inner_text('#cHist'))
        # message simple : « Bien reçu » range la carte et éteint le point
        c.evaluate('i => { closeSheet(); coachSendForm(i) }', cid); c.wait_for_timeout(300); c.fill('#csM', 'Bravo pour ta semaine'); c.evaluate('i => coachSend(i)', cid); c.wait_for_timeout(1200)
        k.evaluate("go('home')"); k.evaluate('coachMsgCheck()'); k.wait_for_timeout(1000); check('message reçu, point sur Suivi', 'Message de ton coach' in view(k) and k.evaluate("document.querySelector('#nav [data-v=sports]').classList.contains('dot')"))
        k.click('text=Bien reçu'); k.wait_for_timeout(800); check('« Bien reçu » range la carte et éteint le point', 'Message de ton coach' not in view(k) and not k.evaluate("document.querySelector('#nav [data-v=sports]').classList.contains('dot')"))
        # vérification automatique : ni saisie effacée, ni enregistrement inutile
        k.evaluate("progT = 'amis'; go('sports')"); k.wait_for_timeout(1200); r = k.evaluate("""async () => { const i = document.createElement('input'); i.id = 'essai'; document.getElementById('view').appendChild(i); i.focus(); i.value = 'texte en cours'; const t0 = S._ts; await coachMsgCheck(); await new Promise(r => setTimeout(r, 300)); return [(document.getElementById('essai') || {}).value, S._ts === t0]; }""")
        check('vérification sans effacer la saisie ni réenregistrer', r == ['texte en cours', True])
        c.evaluate('i => coachSendForm(i)', cid); c.wait_for_timeout(300); c.fill('#csM', 'Encore un'); c.evaluate('i => coachSend(i)', cid); c.wait_for_timeout(1000)
        r = k.evaluate("""async () => { const i = document.getElementById('essai') || document.getElementById('view').appendChild(Object.assign(document.createElement('input'), { id: 'essai' })); i.focus(); i.value = 'texte en cours'; await coachMsgCheck(); await new Promise(r => setTimeout(r, 300)); const a = (document.getElementById('essai') || {}).value; i.blur(); await new Promise(r => setTimeout(r, 900)); return [a, document.getElementById('view').innerText.includes('Encore un')]; }""")
        check('nouvel envoi affiché dès que le champ est quitté', r == ['texte en cours', True])
        # ---- v24.0 : envoi automatique, à faire aujourd’hui, WhatsApp, séances du coach, prévu et fait, bilan ----
        shot = lambda pg, n: pg.screenshot(path=os.path.join(os.environ['SHOTS'], n + '.png')) if os.environ.get('SHOTS') else None
        reload = lambda: (c.evaluate("closeSheet(); go('coach'); coachLoad()"), c.wait_for_timeout(1500))
        for pg in (c, k): pg.evaluate("window.VX = 1; S.prepSheet = false; S.manga = false; save(); closeSheet(); 0")
        k.evaluate("go('home'); painForm()"); k.wait_for_timeout(300)
        k.evaluate("(() => { const i = document.querySelector('.painrow input[data-z=genou]'); i.value = 6; i.dispatchEvent(new Event('input', { bubbles: true })); })()"); k.click("#sheetBg button:has-text('Enregistrer')"); k.wait_for_timeout(5000)
        reload(); t = view(c); check('douleur notée → chez le coach sans rien toucher', 'Genou 6/10' in t and 'À FAIRE AUJOURD’HUI' in t.upper()); shot(c, 'coach-afaire')
        k.evaluate("closeSheet(); S.pain = {}; ['2', '9', '16'].forEach((n, i) => S.sessions.push({ id: 'v' + n, date: ymd(new Date(Date.now() - n * 864e5)), sport: 'muscu', nom: 'Jambes', dur: 40, rpe: 7, items: [{ mv: 'squat', n: 'Squat', rest: 90, sets: Array.from({ length: 4 }, () => ({ reps: 8, kg: 60 - i * 2.5, done: true })) }] })); save(); 0")
        k.wait_for_timeout(200); k.close(); reload(); before = c.evaluate("(CDATA[CLIST[0].id].sessions || []).length")
        k = P['client'] = CX['client'].new_page(); k.on('pageerror', lambda e: E.append(('client', str(e)))); k.goto(U); k.wait_for_timeout(6500); k.evaluate("window.consentOk = async () => true; window.ask = async () => true; 0")
        reload(); check('séance faite puis appli fermée aussitôt : transmise à la réouverture', c.evaluate("CDATA[CLIST[0].id].sessions.length") == 3 and before in (0, 3))
        k.evaluate("coachWaForm()"); k.wait_for_timeout(300); shot(k, 'client-whatsapp'); k.fill('#waN', '06 12 34'); k.evaluate("coachWaSave()"); check('numéro incomplet refusé', k.evaluate("!S.myCoach.wa"))
        k.fill('#waN', '06 12 34 56 78'); k.click("#sheetBg button:has-text('Donner mon numéro')"); k.wait_for_timeout(1200); k.evaluate("progT = 'amis'; go('sports')"); k.wait_for_timeout(600); check('numéro affiché chez le client', '+33 6 12 34 56 78' in view(k))
        reload(); c.evaluate("coachClient(CLIST[0].id)"); c.wait_for_timeout(900); shot(c, 'coach-fiche'); h = c.get_attribute("#sheetBg a:has-text('WhatsApp')", 'href'); check('bouton WhatsApp du coach : bon numéro', h.startswith('https://wa.me/33612345678?text=Salut'))
        k.evaluate("S.profile.naissance = ymd(new Date(Date.now() - 15 * 365 * 864e5)); 0"); check('mineur : pas de WhatsApp, numéro jamais envoyé', k.evaluate("coachWaHtml() === '' && !coachPayload().wa")); k.evaluate("S.profile.naissance = '1990-01-01'; save(); 0")
        # le coach écrit deux séances avec l’éditeur, et revient à son envoi
        c.click("#sheetBg button:has-text('Envoyer une séance')"); c.wait_for_timeout(300); c.fill('#csM', 'Voici ta semaine')
        def build(nom, items):
            c.click("#sheetBg button:has-text('Créer une séance')"); c.wait_for_timeout(400); c.fill('.lh-name', nom); c.evaluate("n => { L.nom = n[0]; n[1].forEach(([mv, reps, kg, n]) => L.items.push({ mv, rest: 120, sets: Array.from({ length: n }, () => ({ reps, kg })) })); renderLive(); }", [nom, items])
            shot(c, 'coach-editeur'); c.evaluate("finishLive()"); c.wait_for_timeout(500)
        build('Bas du corps', [['squat', 8, 62.5, 4], ['sdtr', 10, '', 3]]); check('retour à l’envoi, message gardé, séance cochée', c.evaluate("CSF.sel.length === 1 && document.getElementById('csM').value === 'Voici ta semaine'"))
        build('Haut du corps', [['pompe', 12, '', 4], ['rowh', 10, 18, 4]]); shot(c, 'coach-seances'); c.evaluate("document.querySelector('.sheet').scrollTop = 420"); c.wait_for_timeout(200); shot(c, 'coach-seances2')
        check('programme de 2 séances par semaine', c.input_value('#csF') == '2' and c.evaluate("cKgOn()")); c.click('#csGo'); c.wait_for_timeout(1800); check('séances envoyées', c.evaluate("!document.getElementById('sheetBg') && !CSF"))
        # un message ensuite n’efface pas le programme en attente
        c.evaluate("coachSendForm(CLIST[0].id, { mode: 'msg' })"); c.wait_for_timeout(300); c.fill('#csM', 'Des questions ?'); c.click('#csGo'); c.wait_for_timeout(1500)
        k.evaluate("go('home')"); k.evaluate('coachMsgCheck()'); k.wait_for_timeout(1000); t = view(k); check('message reçu avec le programme en attente', 'Des questions' in t and 'Bas du corps' in k.evaluate("document.querySelector('.coach-in').textContent")); k.evaluate("document.querySelector('.cplan').open = true"); k.wait_for_timeout(200); shot(k, 'client-recu')
        k.evaluate("document.querySelector('.coach-in .btn.pri').click()"); k.wait_for_timeout(1500); N = k.evaluate("(() => { const n = nextProgSession(), I = liveItems(n.s, { src: { type: 'prog' } }); return [n.p.id, n.total, n.s.nom, I.map(i => [i.mv, i.sets.length, i.sets[0].reps, i.sets[0].kg])]; })()")
        check('séances du coach = programme en cours, charges respectées ' + str(N), N[0] == 'coachp' and N[1] == 8 and N[3][0] == ['squat', 4, 8, 62.5] and N[3][1][:3] == ['sdtr', 3, 10]); shot(k, 'client-accueil')
        k.evaluate("startProgSession(0)"); k.wait_for_timeout(1800); shot(k, 'client-seance'); k.evaluate("(() => { const R = [8, 8, 6]; L.start -= 30 * 6e4; L.items[0].sets.forEach((z, i) => { if (i < 3) { z.reps = R[i]; z.done = true; } }); L.items[1].sets.forEach(z => { z.done = true; z.kg = 50; }); renderLive(); finishLive(); })()"); k.wait_for_timeout(700); k.evaluate("saveLive()"); k.wait_for_timeout(5500)
        reload(); c.evaluate("coachClient(CLIST[0].id)"); c.wait_for_timeout(900); c.evaluate("document.querySelector('details.csr').open = true; document.querySelector('details.csr').scrollIntoView()"); c.wait_for_timeout(300); shot(c, 'coach-prevu'); t = c.inner_text('details.csr'); check('prévu et fait chez le coach', '4 × 8 à 62,5 kg' in t and '8, 8, 6 à 62,5 kg' in t and '✓' in t)
        check('après rechargement, le programme du coach est toujours là', k.evaluate("(() => { PROGRAMS.splice(PROGRAMS.findIndex(p => p.id === 'coachp'), 1); progReinstall(); return nextProgSession().done; })()") == 1)
        # bilan rédigé, relu, envoyé
        reload(); check('bilan proposé', '1 bilan de la semaine à envoyer' in view(c)); c.evaluate("cBilan(CLIST[0].id)"); c.wait_for_timeout(300); t = c.input_value('#csM'); check('bilan : séances et progrès', '2 séances sur 3 visées' in t and 'Squat barre : 8 à 62,5 kg' in t and '7/10' in t); shot(c, 'coach-bilan')
        c.fill('#csM', t + 'garde ce rythme.'); c.click('#csGo'); c.wait_for_timeout(2000); check('bilan envoyé, plus proposé', 'bilan de la semaine' not in view(c)); k.evaluate("go('home')"); k.evaluate('coachMsgCheck()'); k.wait_for_timeout(900); check('bilan reçu', 'Bilan de ta semaine' in view(k) and 'garde ce rythme' in view(k)); shot(k, 'client-bilan'); k.click('text=Bien reçu'); k.wait_for_timeout(700)
        k.evaluate("coachWaDel()"); k.wait_for_timeout(1200); reload(); check('numéro retiré : plus de bouton WhatsApp', c.evaluate("!CDATA[CLIST[0].id].wa"))
        # hors ligne, côté coach : la liste reste affichée
        sv = c.evaluate('S.server'); c.evaluate("S.server = 'http://127.0.0.1:1'; coachLoad()"); c.wait_for_timeout(1500); check('coach hors ligne : clients gardés à l’écran', 'Pas de connexion' in view(c) and 'Clientx' in view(c)); c.evaluate("s => { S.server = s; }", sv); reload()
        # hors ligne : rien n'est annoncé comme effacé
        srv0 = k.evaluate('S.server'); k.evaluate("S.server = 'http://127.0.0.1:1'; coachQuit()"); k.wait_for_function("[...document.querySelectorAll('.toast')].some(e => e.innerText.includes('Rien n’a été effacé'))", timeout=9000); check('quitter hors ligne : refusé et expliqué', k.evaluate('!!S.myCoach'))
        k.evaluate("s => { S.server = s; coachQuit() }", srv0); k.wait_for_timeout(1000); check('quitter en ligne : effacé', k.evaluate('!S.myCoach'))
        # espace fermé puis rouvert
        c.evaluate("closeSheet(); go('coach')"); c.wait_for_timeout(1500); c.click('text=Fermer l’espace'); c.wait_for_timeout(500); c.click('text=Rouvrir mon espace'); c.wait_for_timeout(800); check('espace coach rouvert avec le même code', c.evaluate("S.coach.space.id + '-' + S.coach.space.k") == code)
        check('aucune erreur JavaScript ' + str(E[:3]), not E); b.close()
    print(f'\n{ok} vérifications coach réussies')
finally: srv.kill()
