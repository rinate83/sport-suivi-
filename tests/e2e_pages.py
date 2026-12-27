# Une scène par page, le reste en menus (v27.0) : hauteur, un seul menu ouvert, chaque ligne mène quelque part, rien de perdu, contrastes.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8973; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
SEED = """() => { S.easy = false; S.pain = {}; S.reprise = null; Object.assign(S.profile, { jours: 4, mat: ['salle'], start: 'regulier', pratique: ['foot', 'trail'] }); const mk = (mv, kg) => ({ mv, rest: 90, sets: [1, 2, 3].map(() => ({ reps: 8, kg, ok: 1, done: 1 })) }); S.sessions = []; for (let i = 1; i < 40; i += 2) S.sessions.push(i % 3 ? { id: 's' + i, date: ymdAdd(today(), -i), sport: 'muscu', nom: 'Haut', dur: 55, rpe: 7, items: [mk('dc', 60), mk('squat', 80)] } : { id: 's' + i, date: ymdAdd(today(), -i), sport: 'course', nom: 'Footing', dur: 40, km: 7, rpe: 5 }); S.prog = { id: 'fb', start: today(), done: [], v22: 1 }; save(); closeSheet(); go('home'); }"""
PAGES = {'jour': "go('home')", 'programmes': "trT='prog';go('programmes')", 'exercices': "trT='ex';go('programmes')", 'sports': "trT='sports';go('programmes')", 'outils': "trT='tools';go('programmes')", 'sante': "go('sante')", 'suivi': "go('sports',{t:'apercu'})", 'historique': "go('sports',{t:'histo'})", 'corps': "go('sports',{t:'corps'})", 'moi': "go('profil')"}
MAX = {'jour': 2, 'exercices': 1.6, 'historique': 2.6}
LUM = "(() => { const l = c => { const v = c.match(/[\\d.]+/g).slice(0, 3).map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, bg = l(document.body.classList.contains('verre') ? 'rgb(241, 180, 149)' : getComputedStyle(document.body).backgroundColor), q = c => { const a = l(c); return (Math.max(a, bg) + .05) / (Math.min(a, bg) + .05); }; return Math.min(99, ...[...document.querySelectorAll('#view .mn-h b, #view .mn-v, #view .mnr span, #view .mnr small, #view .sc:not(.sc-tr) .sc-big, #view .sc:not(.sc-tr) p, #view .sc-leg, #view .hc')].filter(e => e.getClientRects().length).map(e => q(getComputedStyle(e).color))); })()"
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block', reduced_motion='reduce'); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300]))
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(1500); J = g.evaluate; W = g.wait_for_timeout; J(SEED); W(600); seen = set()
        for n, js in PAGES.items():
            J(js); W(500); h = J("document.querySelector('#view').scrollHeight") / 690; check(f'{n} : {h:.1f} écran(s), un titre, au plus 6 menus fermés', h <= MAX.get(n, 1.3) and (n == 'jour' or J("document.querySelectorAll('#view h1').length") == 1) and J("document.querySelectorAll('#view .mnu>.mn').length") <= 6 and not J("document.querySelectorAll('#view .mn.on').length"), h)
            K = J("[...document.querySelectorAll('#view .mnu>.mn')].map(x => x.dataset.mn)")
            for k in K:
                g.locator(f'#view .mn[data-mn="{k}"]>.mn-h').click(); W(60); on = J("[...document.querySelectorAll('#view .mn.on')].map(x => x.dataset.mn + x.querySelector('.mn-h').getAttribute('aria-expanded') + x.querySelector('.mn-b').inert)")
                if on != [k + 'truefalse'] or not J(f"document.querySelector('#view .mn[data-mn=\"{k}\"] .mn-b').getBoundingClientRect().height") > 40 or J('document.documentElement.scrollWidth') > 391: check(f'{n} › {k} : seul ouvert, avec un contenu', False, str(on))
                if OUT and k in ('suivi', 'prog', 'todo', 'rep', 'r', 'tests'): g.screenshot(path=f'{OUT}/menu-{n}-{k}.png')
                for a in J(f"[...document.querySelectorAll('#view .mn[data-mn=\"{k}\"] .mnr')].map(x => x.getAttribute('onclick'))"): seen.add((n, a))
            check(f'{n} : {len(K)} menu(s), un seul ouvert à la fois', True)
            if K: g.locator(f'#view .mn[data-mn="{K[-1]}"]>.mn-h').click(); W(40); check(f'{n} : retoucher referme', not J("document.querySelectorAll('#view .mn.on').length"))
        # chaque ligne de menu ouvre bien quelque chose
        skip = re.compile(r'weekRecapImage|photoSheet|startLive|libZone|startTest'); bad = []
        for n, a in sorted(seen, key=str):
            if skip.search(a): continue
            J("closeSheet(); document.querySelectorAll('#onb,#ced,#vid').forEach(x => x.remove())"); J(PAGES[n]); W(60); v0 = J("document.querySelector('#view').innerHTML.length + '|' + JSON.stringify(route) + !!document.querySelector('#sheetBg,#vid')"); J('a => { new Function(a)(); }', a); W(260)
            if J("document.querySelector('#view').innerHTML.length + '|' + JSON.stringify(route) + !!document.querySelector('#sheetBg,#vid')") == v0 or 'Un problème d’affichage' in J("document.body.innerText"): bad.append((n, a))
        check(f'{len(seen)} lignes de menu : chacune mène quelque part', not bad, str(bad)); J("closeSheet()"); check('aucune erreur', not E, str(E))
        # anciennes portes toujours valables
        for js, t in {"go('sante',{s:'ant'})": 'antécédents', "go('sante',{s:'reh'})": 'Rééducation', "go('sante',{s:'recup'})": 'Récupération', "go('sports',{s:'badges'})": 'Badges', "go('sports',{s:'obj'})": 'Objectifs', "goFold('con')": 'Connexions', "goFold('dat')": 'Données', "goFold('seance')": 'Réglages de séance'}.items():
            J(f"closeSheet();{js}"); W(250); check(f'ancienne adresse {js}', t.lower() in g.inner_text('#view').lower())
        J("S.prog = null; S.pain = { genou: { lvl: 6, since: today() } }; save(); go('sante')"); W(300); t = g.inner_text('#view'); check('Santé avec douleur : zone nommée, consigne visible, point sur la silhouette', 'Genou' in t and 'arrête et consulte' in t and J("document.querySelectorAll('#view .pz.hi').length") >= 1)
        J("S.pain = {}; S.sessions = []; save(); go('sports',{t:'apercu'})"); W(300); check('Suivi sans séance : pas de zéro géant', 'première séance' in g.inner_text('#view')); J("trT='prog';go('programmes')"); W(300); check('S’entraîner sans programme : un conseil', 'Conseillé pour toi' in g.inner_text('#view'))
        J(SEED)
        for lk in ['sombre', 'clair', 'verre']:
            J('k => lookSet(k)', lk); W(300); m = 99
            for n, js in PAGES.items(): J(js); W(180); m = min(m, J(LUM))
            check(f'{lk} : textes lisibles ({m:.1f}:1)', m >= 4.5, str(m))
        check('aucune erreur', not E, str(E)); b.close(); print(f'\n{ok} vérifications de pages réussies')
finally: srv.kill()
