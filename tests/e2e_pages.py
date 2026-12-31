# Une scène par page, le reste en menus (v27.0) : hauteur, un seul menu ouvert, chaque ligne mène quelque part, rien de perdu, contrastes.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8973; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
SEED = """() => { S.easy = false; S.pain = {}; S.reprise = null; Object.assign(S.profile, { jours: 4, mat: ['salle'], start: 'regulier', pratique: ['foot', 'trail'] }); const mk = (mv, kg) => ({ mv, rest: 90, sets: [1, 2, 3].map(() => ({ reps: 8, kg, ok: 1, done: 1 })) }); S.sessions = []; for (let i = 1; i < 40; i += 2) S.sessions.push(i % 3 ? { id: 's' + i, date: ymdAdd(today(), -i), sport: 'muscu', nom: 'Haut', dur: 55, rpe: 7, items: [mk('dc', 60), mk('squat', 80)] } : { id: 's' + i, date: ymdAdd(today(), -i), sport: 'course', nom: 'Footing', dur: 40, km: 7, rpe: 5 }); S.prog = { id: 'fb', start: today(), done: [], v22: 1 }; save(); closeSheet(); go('home'); }"""
PAGES = {'jour': "go('home')", 'programmes': "trT='prog';go('programmes')", 'exercices': "trT='ex';go('programmes')", 'seances': "trT='sea';go('programmes')", 'sport': "go('programmes',{t:'sports'})", 'endurance': "go('programmes',{s:'endu'})", 'muscle': "go('programmes',{s:'muscle'})", 'sante': "go('sante')", 'suivi': "go('sports',{t:'apercu'})", 'historique': "go('sports',{t:'histo'})", 'corps': "go('sports',{t:'corps'})", 'amis': "go('sports',{t:'amis'})", 'bilans': "go('sports',{s:'bilans'})", 'moi': "go('profil')"}
MAX = {'jour': 2, 'exercices': 1.6, 'historique': 2.6, 'programmes': 2.1, 'seances': 2.4, 'sport': 2.8, 'endurance': 6, 'muscle': 2.2, 'suivi': 2.1, 'corps': 1.6}
LUM = "(() => { const l = c => { const v = c.match(/[\\d.]+/g).slice(0, 3).map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, bg = l(document.body.classList.contains('verre') ? 'rgb(241, 180, 149)' : getComputedStyle(document.body.classList.contains('fd') ? document.documentElement : document.body).backgroundColor), q = c => { const a = l(c); return (Math.max(a, bg) + .05) / (Math.min(a, bg) + .05); }; return Math.min(99, ...[...document.querySelectorAll('#view .mn-h b, #view .mn-v, #view .mnr span, #view .mnr small, #view .sc:not(.sc-tr) .sc-big, #view .sc:not(.sc-tr) p, #view .sc-leg, #view .hc')].filter(e => e.getClientRects().length).map(e => q(getComputedStyle(e).color))); })()"
# part des pixels clairs de l’objet en métal juste derrière un texte : au-delà de 12 %, le texte se lit mal
OVER = """(() => { const out = []; document.querySelectorAll('#view .cs, #view .cs-h').forEach(c => { const im = c.querySelector('img.cs-o'); if (!im || !im.complete || !im.naturalWidth) return; const r = im.getBoundingClientRect(), k = im.naturalWidth / r.width, cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
  c.querySelectorAll('b, small, h1, p, .cs-du, .cs-lv').forEach(t => { const g = document.createRange(); g.selectNodeContents(t); [...g.getClientRects()].forEach(q => { const a = Math.max(q.left, r.left), b = Math.min(q.right, r.right), u = Math.max(q.top + 3, r.top), d = Math.min(q.bottom - 3, r.bottom); if (b - a < 2 || d - u < 2) return; const D = x.getImageData(Math.floor((a - r.left) * k), Math.floor((u - r.top) * k), Math.max(1, Math.floor((b - a) * k)), Math.max(1, Math.floor((d - u) * k))).data; let n = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 130 && (.2126 * D[i] + .7152 * D[i + 1] + .0722 * D[i + 2]) > 120) n++; const pc = n / (D.length / 4) * (b - a) / q.width; if (pc > .12) out.push([t.innerText.slice(0, 30), Math.round(pc * 100)]); }); }); }); return out; })()"""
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
            for a in J("[...document.querySelectorAll('#view .cs, #view .cs-act button, #view .cs-sp button')].map(x => x.getAttribute('onclick'))"): seen.add((n, a))
            o = J(OVER); check(f'{n} : aucun titre de case caché par son image', not o, str(o))
            check(f'{n} : {len(K)} menu(s), un seul ouvert à la fois', True)
            if K: g.locator(f'#view .mn[data-mn="{K[-1]}"]>.mn-h').click(); W(40); check(f'{n} : retoucher referme', not J("document.querySelectorAll('#view .mn.on').length"))
        # chaque ligne de menu ouvre bien quelque chose
        skip = re.compile(r'weekRecapImage|photoSheet|startLive|libZone|startTest'); bad = []
        for n, a in sorted(seen, key=str):
            if skip.search(a): continue
            J("closeSheet(); document.querySelectorAll('#onb,#ced,#vid').forEach(x => x.remove())"); J(PAGES[n]); W(60); v0 = J("document.querySelector('#view').innerHTML.length + '|' + JSON.stringify(route) + !!document.querySelector('#sheetBg,#vid')"); J('a => { new Function(a)(); }', a); W(260)
            if J("document.querySelector('#view').innerHTML.length + '|' + JSON.stringify(route) + !!document.querySelector('#sheetBg,#vid')") == v0 or 'Un problème d’affichage' in J("document.body.innerText"): bad.append((n, a))
        check(f'{len(seen)} lignes de menu : chacune mène quelque part', not bad, str(bad)); J("closeSheet()"); check('aucune erreur', not E, str(E))
        # v36.3 : le bonhomme fait le sport du programme, à l’endroit exact de l’avancement, et s’arrête sous une fenêtre
        g.emulate_media(reduced_motion='no-preference'); J("S.prog = { id: 'fb', start: today(), done: ['0-0', '0-1', '0-2', '1-0'], v22: 1 }; save(); " + PAGES['programmes']); W(500); D = "document.querySelector('.bh .bh-ln').getAttribute('d')"; a = J(D); W(260); check('bonhomme : il soulève sa barre', J("document.querySelector('.bh').dataset.bh") == 'barre' and J(D) != a)
        x = J("(() => { const w = document.querySelector('.bh-w').getBoundingClientRect(), m = document.querySelector('.bh-m').getBoundingClientRect(); return [(m.left + m.width / 2 - w.left) / w.width, +document.querySelector('.bh-w').dataset.x / 100, w.top - m.bottom]; })()"); check('bonhomme : debout à l’endroit exact', abs(x[0] - x[1]) < .01 and abs(x[1] - 4 / 24) < .01 and 0 <= x[2] < 3, str(x))
        J("sheet('<h2>Essai</h2>')"); W(700); a = J(D); W(300); check('bonhomme : rien sous une fenêtre', J(D) == a); J('closeSheet()'); W(800); a = J(D); W(300); check('bonhomme : il repart', J(D) != a)
        for pid, k in [('5k', 'course'), ('nage', 'nage'), ('rame1', 'rame'), ('pdc1', 'pompes')]: J(f"S.prog = {{ id: '{pid}', start: today(), done: [], v22: 1 }}; save(); render()"); W(200); check(f'bonhomme : {pid} = {k}', J("document.querySelector('.bh').dataset.bh") == k)
        J("S.prog = { id: 'fb', start: today(), done: [], v22: 1 }; S.calm = true; save(); render()"); W(300); a = J(D); W(300); check('bonhomme : fixe si animations réduites', J(D) == a); g.emulate_media(reduced_motion='reduce'); J('S.calm = false; save(); render()')
        # petits et grands téléphones, tablette : rien de coupé, aucun titre caché
        CUT = "[...document.querySelectorAll('#view .cs, #view .cs-h')].filter(c => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('b:not(.cs-nb b), small, h1:not(.cs-nb), p, .cs-du, .btn')].some(t => { const g = document.createRange(); g.selectNodeContents(t); return [...g.getClientRects()].some(q => q.width > 1 && (q.top < r.top + 2 || q.bottom > r.bottom - 1 || q.right > r.right - 2 || q.left < r.left + 2)); }); }).map(c => c.innerText.slice(0, 40))"
        MOT = "[...document.querySelectorAll('#view .cs b, #view .cs-h h1')].flatMap(b => { const w = document.createTreeWalker(b, 4), out = []; while (w.nextNode()) { const t = w.currentNode; for (const m of t.data.matchAll(/[^ -]+/g)) { const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); if (new Set([...g.getClientRects()].map(r => Math.round(r.top))).size > 1) out.push('mot coupé : ' + m[0]); } } return out; })"
        for w, hh in [(320, 640), (390, 844), (360, 740), (430, 932), (1024, 768)]:
            g.set_viewport_size({'width': w, 'height': hh}); bad = []
            for n in ['programmes', 'seances', 'exercices', 'sport', 'endurance', 'muscle', 'suivi', 'historique', 'corps', 'amis', 'bilans']:
                J('closeSheet();' + PAGES[n]); W(320); bad += [(n, x) for x in J(OVER) + J(CUT) + J(MOT)] + ([(n, 'déborde')] if J('document.documentElement.scrollWidth') > w + 1 else [])
                if OUT and w in (320, 1024): g.screenshot(path=f'{OUT}/{w}-{n}.png', full_page=True)
            check(f'{w} px : aucune case coupée ni titre caché', not bad, str(bad))
        g.set_viewport_size({'width': 390, 'height': 844})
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
