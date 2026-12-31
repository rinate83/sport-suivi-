# Reprise de blessure (v26.0) : cheville 5/10, périostite et Achille en antécédents, mode reprise. Portes course, programmes déconseillés, compteurs, séances, icônes.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8971; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.sub(r'(window\.)?ask = async[^;]*;', '', re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1))
PROFIL = """() => { const m = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return ymd(d).slice(0, 7); }; Object.assign(S, { sessions: [], prog: null, prog2: null, easy: false, goalLog: undefined, pain: { cheville: { lvl: 5, since: today() } }, health: { done: ymdAdd(today(), -16), asked: 1, conds: {}, items: [{ id: 'a', zone: 'jambe', type: 'surmenage', inj: 'periostite', status: 'gene', date: m(4) }, { id: 'b', zone: 'cheville', type: 'tendinite', inj: 'achille', status: 'gene', date: m(6) }] } }); Object.assign(S.profile, { prenom: 'Test', sexe: 'f', mat: ['aucun'], start: 'debut', jours: 3, obj: 'forme', since: ymdAdd(today(), -60) }); S.reprise = { on: 1, since: today(), z: [] }; save(); closeSheet(); go('home'); }"""
EMO = r"""() => { const w = document.createTreeWalker(document.body, 4), R = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FF\u231A\u231B]/u, o = []; let t; while (t = w.nextNode()) if (R.test(t.nodeValue) && !t.parentElement.closest('script,style,option,textarea,.bdg,.emb,[data-av],.lb-a') && t.parentElement.getClientRects().length) o.push(t.nodeValue.trim().slice(0, 40)); return o; }"""
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block', geolocation={'latitude': 45, 'longitude': 3}, permissions=['geolocation']); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300]))
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(1500); J = g.evaluate; J(PROFIL); W = lambda t=450: g.wait_for_timeout(t); W(700)
        txt = lambda s='#sheetBg': J("s => (document.querySelector(s) || {}).innerText || ''", s); view = lambda: txt('#view'); sel = lambda: J('IVP[IVSEL].sp')
        def rep(k): g.click(f"#askBg [data-a='{k}']"); W()
        def shot(n):
            if OUT: W(300); g.screenshot(path=f'{OUT}/{n}.png')
        # 1. fractionné guidé
        J('gpsSheet()'); W(); check('GPS : marche choisie d’office, course et ski signalés', J("document.querySelector('[data-gs].pri').dataset.gs") == 'marche' and J("document.querySelectorAll('.gs-no').length") == 2)
        J('ivSheet()'); W(); check('fractionné : vélo sélectionné, bandeau conforme', sel() == 'velo' and 'vélo sélectionné' in txt()); run = lambda: (g.locator('#sheetBg .chip', has_text='10 × 400 m').click(), W())
        run(); a = txt('#askBg'); check('choisir la course : question avec motif et alternative, rien n’est sélectionné avant', 'cheville' in a and 'à vélo, sans choc' in a and 'Choisir un autre sport' in a and sel() == 'velo', a); shot('fractionne-question')
        rep(0); check('refus : vélo gardé', sel() == 'velo' and 'vélo sélectionné' in txt()); run(); rep(1); check('mode reprise arrêté : la douleur demande encore « Continuer quand même »', 'Continuer quand même' in txt('#askBg') and sel() == 'velo'); rep(1)
        check('confirmé : course sélectionnée, bandeau conforme', sel() == 'course' and 'Tu as choisi la course' in txt() and 'vélo sélectionné' not in txt()); J('repSet(1, 1); closeSheet()'); W(); J('ivSheet()'); W(); check('rouvert : la confirmation ne reste pas acquise', sel() == 'velo' and J('GPS_OK') == '')
        J("closeSheet(); gpsStart('course', false, false, ivBuild(Object.keys(IVP).find(k => IVP[k].sp === 'course'), 0))"); W(); check('démarrage direct : bloqué aussi', 'course en fractionné' in txt('#askBg') and not J("!!document.querySelector('#gps')")); rep(0)
        J("void guideStart(GUIDES.find(x => x.sp === 'course').id)"); W(); check('cardio guidé en course : même question', 'Bloqué pendant ta reprise' in txt('#askBg')); rep(0)
        # 2. programme déconseillé
        J("closeSheet(); openProg('5k')"); W(); t = txt(); check('Premier 5 km : déconseillé, alternatives touchables', 'Déconseillé pour toi' in t and 'À la place' in t and 'Suivre malgré l’alerte' in t and J("document.querySelectorAll('#sheetBg .li[onclick^=openProg]').length") == 2); shot('programme')
        g.locator('#sheetBg button', has_text='Suivre malgré').click(); W(); a = txt('#askBg'); check('suivre : question avec substitution', 'À la place' in a and 'vélo' in a and 'Vélo — foncier' in a, a); shot('programme-question'); rep(0); check('refus : programme non lancé', J('S.prog') is None)
        J("closeSheet(); void specFollow('triathlon')"); W(); check('préparation d’un sport déconseillé : même question', 'préparation Triathlon' in txt('#askBg')); rep(0)
        # 4. compteurs
        late = lambda t: re.search(r'\d+ séances? de retard|semaines? de retard', t)
        for pid in ['', 'premiers', 'maison']:
            J("id => { S.prog = id ? { id, start: ymdAdd(today(), -40), done: [], v22: 1 } : null; save(); closeSheet(); go('home'); }", pid); W(600); t = view(); check(f'Aujourd’hui {pid or "sans programme"} : 0/2, aucun retard', '0/2' in t and '0/3' not in t and '2 séances par semaine pendant ta reprise' in t and not late(t), t[:600])
            J("go('sports', { t: 'histo' })"); W(600); t = view(); h = J("document.querySelector('#hcar').textContent"); wk = J("(() => { const d = monday(new Date()); return 'Sem. du ' + d.getDate() + ' ' + d.toLocaleDateString('fr-FR', { month: 'short' }); })()"); check(f'Historique {pid or "sans programme"} : même objectif cette semaine (les semaines d’avant la reprise gardent le leur)', (wk + '0/2') in h and 'Rythme demandé : 2 séances' in h and not late(h), h[:400])
            J('openPlanner(1)'); W(); t = txt(); check(f'Planifier {pid or "sans programme"} : 2 annoncées, 2 proposées', '2 séances par semaine pendant ta reprise' in t and '2 séances prévues' in t and '3 séances' not in t, t[:500])
            if pid: J("closeSheet(); go('programmes',{s:'mien'})"); W(600); t = view(); check(f'Programme {pid} : même rythme, aucun retard', 'cette semaine 0/2' in t and not late(t))
        J('closeSheet(); repSet(0, 1); S.pain = {}; save(); go("home")'); W(500); check('reprise terminée : l’objectif habituel revient', '0/3' in view()); J(PROFIL); W(600)
        # 5. séance de 45 min
        J('DAY.alt = 0; dayPlanSheet(45)'); W(); t = txt(); check('45 min : contenu nommé, aucun doublon', 'mobilité' in t and 'installation' not in t and J('new Set(__day.s.items.map(i => i.mv)).size === __day.s.items.length')); shot('seance45')
        # 6. icônes
        for lk in ['sombre', 'clair', 'verre']:
            J('k => { closeSheet(); lookSet(k); }', lk); W(300)
            for n, js in {'accueil': "go('home')", 'programmes': "trT='prog';go('programmes')", 'exercices': "trT='ex';go('programmes')", 'sport': "go('programmes',{t:'sports'})", 'endurance': "go('programmes',{s:'endu'})", 'séances': "go('programmes',{t:'tools'})", 'santé': "go('sante')", 'suivi': "go('sports',{t:'apercu'})", 'moi': "go('profil')", 'démarrer': 'plusMenu()', 'gps': 'closeSheet();gpsSheet()', 'planifier': 'closeSheet();openPlanner(1)', 'coach': "closeSheet();go('moncoach')"}.items():
                J(js); W(260); L = J(EMO); check(f'{lk}, {n} : aucun emoji, rien ne dépasse', not L and J('document.documentElement.scrollWidth <= innerWidth + 1'), str(L))
        J("closeSheet(); lookSet('clair'); go('sante')"); W(900); C = J("(() => { const l = c => { const v = c.match(/[\\d.]+/g).slice(0, 3).map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; return [...document.querySelectorAll('#view .sc-warn b, #view .sc-big, #view .mn-v')].map(e => 1.05 * .8 / (l(getComputedStyle(e).color) + .05)); })()"); check('thème clair, Santé : messages lisibles', C and min(C) >= 4.5, str(C)); J("lookSet('sombre'); go('home')"); W(400)
        check('une seule épaisseur, deux tailles', J("(() => { const L = [...document.querySelectorAll('#view svg.ei, #nav svg.i')].filter(s => s.getClientRects().length); return L.length > 3 && L.every(s => getComputedStyle(s).strokeWidth === '1.7px' && [18, 24].includes(Math.round(s.getBoundingClientRect().width))); })()"))
        check('aucune erreur', not E, str(E)); b.close(); print(f'\n{ok} vérifications réussies')
finally: srv.kill()
