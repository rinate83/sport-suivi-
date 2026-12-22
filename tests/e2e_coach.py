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
        b = p.chromium.launch(); E = []; P = {}
        for n in ('coach', 'client'):
            cx = b.new_context(viewport={'width': 390, 'height': 844}); cx.route(lambda u: '127.0.0.1' not in u, lambda r: r.abort()); pg = P[n] = cx.new_page()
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
        # hors ligne : rien n'est annoncé comme effacé
        srv0 = k.evaluate('S.server'); k.evaluate("S.server = 'http://127.0.0.1:1'; coachQuit()"); k.wait_for_function("[...document.querySelectorAll('.toast')].some(e => e.innerText.includes('Rien n’a été effacé'))", timeout=9000); check('quitter hors ligne : refusé et expliqué', k.evaluate('!!S.myCoach'))
        k.evaluate("s => { S.server = s; coachQuit() }", srv0); k.wait_for_timeout(1000); check('quitter en ligne : effacé', k.evaluate('!S.myCoach'))
        # espace fermé puis rouvert
        c.evaluate("closeSheet(); go('coach')"); c.wait_for_timeout(800); c.click('text=Fermer l’espace'); c.wait_for_timeout(500); c.click('text=Rouvrir mon espace'); c.wait_for_timeout(800); check('espace coach rouvert avec le même code', c.evaluate("S.coach.space.id + '-' + S.coach.space.k") == code)
        check('aucune erreur JavaScript ' + str(E[:3]), not E); b.close()
    print(f'\n{ok} vérifications coach réussies')
finally: srv.kill()
