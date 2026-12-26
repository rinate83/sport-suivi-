# Plusieurs programmes : en lancer un autre garde la progression, reprise au même endroit, réparation d’une progression remise à zéro avant la v25.5.
import os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8969; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block'); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300]))
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(2500)
        J = g.evaluate; W = lambda t=500: g.wait_for_timeout(t); txt = lambda: J("document.querySelector('#sheetBg')?.innerText || ''"); btn = lambda t: (g.click(f"#sheetBg button:has-text('{t}')"), W())
        def shot(n):
            if OUT: W(300); g.screenshot(path=f'{OUT}/{n}.png')
        IDS = J("PROGRAMS.filter(p => !p.reh && !p.coach && !progHealthWhy(p) && progSessions(p).length > 12 && !['pb','custom','bikeplan','triplan'].includes(p.id)).slice(0, 2).map(p => [p.id, p.nom])"); A, B = IDS
        FILL = "n => { const p = PROGRAMS.find(x => x.id === S.prog.id), K = progSessions(p).slice(0, n); S.prog.done = K.map((s, i) => s.key || String(i)); K.forEach((s, i) => S.sessions.push({ id: 'h' + S.prog.id + i, date: ymd(new Date(Date.now() - (n - i) * 2 * 864e5)), sport: 'muscu', nom: s.nom, dur: 40, sec: 2400, prog: S.prog.id, items: [] })); save(); return S.prog.done.length; }"
        J('id => progFollow(id)', A[0]); W(); check('Premier programme : lancé sans question', J('S.prog.id') == A[0] and not txt()); J(FILL, 7)
        J('id => progFollow(id)', B[0]); W(); check('Second programme : prévient que le premier passe en pause', '7 séances faites' in txt() and 'en pause' in txt() and J('S.prog.id') == A[0], txt()); shot('pause')
        btn('Lancer ce programme'); check('Second lancé, premier gardé avec ses 7 séances', J('S.prog.id') == B[0] and J('S.progs.length') == 1 and J('S.progs[0].G.done.length') == 7); J(FILL, 3)
        J("go('programmes')"); W(800); check('Rubrique « En pause » visible', 'en pause' in g.inner_text('body').lower() and A[1] in g.inner_text('body')); J("[...document.querySelectorAll('h3.sec')].find(x => /En pause/.test(x.textContent)).scrollIntoView({ block: 'center' })"); shot('liste')
        J('id => progFollow(id)', A[0]); W(); check('Remettre l’ancien depuis le catalogue : proposé de reprendre', 'Reprendre' in txt() and '7 séances faites' in txt(), txt()); shot('reprendre'); btn('Reprendre où'); check('Repris à 7 séances, le second gardé à 3', J('S.prog.id') == A[0] and J('S.prog.done.length') == 7 and J('S.progs.length') == 1 and J('S.progs[0].G.done.length') == 3)
        J('id => progFollow(id)', A[0]); W(); check('Même programme : continuer d’abord', 'Continuer où' in txt()); btn('Recommencer à zéro'); check('Recommencer : l’ancienne progression reste rangée', J('S.prog.done.length') == 0 and J("S.progs.filter(e => e.G.id === S.prog.id && e.G.done.length === 7).length") == 1)
        J('progStop()'); W(); check('Arrêter', J('S.prog') is None and J('S.progs.length') == 2)
        # programme construit : sa définition revient avec lui
        MK = "([nom, d]) => { const A = { ...(typeof PB_DEF === 'object' ? PB_DEF : {}), nom, obj: 'muscle', lvl: 2, days: d, min: 45, weeks: 8, split: 'auto', mat: ['aucun'], pri: [], avoid: [], fav: [] }; PB_DRAFT = pbBuild(A); pbLaunch(); }"
        J(MK, ['Mon plan A', [0, 2, 4]]); W(); J('closeSheet()'); J(FILL, 5); T0 = J('JSON.stringify(S.pb)'); J(MK, ['Mon plan B', [0, 1, 3, 4]]); W(); check('Nouveau programme construit : demande', '5 séances faites' in txt(), txt()); btn('Lancer ce programme'); J('closeSheet()')
        check('Plan B en cours, plan A gardé', J('S.pb.A.nom') == 'Mon plan B' and J("S.progs.find(e => e.nom === 'Mon plan A').G.done.length") == 5); J("progResume(S.progs.findIndex(e => e.nom === 'Mon plan A'))"); W()
        check('Plan A repris avec ses exercices et ses 5 séances', J('JSON.stringify(S.pb)') == T0 and J('S.prog.done.length') == 5 and J("PROGRAMS.find(p => p.id === 'pb').nom") == 'Mon plan A')
        J("PB_DRAFT = JSON.parse(JSON.stringify(S.pb)); PB_DRAFT.T[0].items.pop(); pbLaunch()"); W(); check('Programme modifié : garder la progression proposé', 'garder ma progression' in txt(), txt()); btn('Oui'); J('closeSheet()'); check('Modifié, toujours 5 séances', J('S.prog.done.length') == 5 and J('JSON.stringify(S.pb)') != T0)
        # réparation : ancienne version, A (9 séances) → B → A à zéro, avec une copie de la veille à 8 séances
        SEED = "async ([a, b, snap]) => { S.sessions = []; S.progs = []; S.progDone = []; delete S.progScan; delete S.pb; const old = ymd(new Date(Date.now() - 20 * 864e5)); S.prog = { id: a, start: old, done: [], v22: 1 }; const K = progSessions(PROGRAMS.find(p => p.id === a)).map((s, i) => [s.key || String(i), s.nom]); for (let i = 0; i < 9; i++) { S.prog.done.push(K[i][0]); S.sessions.push({ id: 'z' + i, date: ymd(new Date(Date.now() - (18 - 2 * i) * 864e5)), sport: 'muscu', nom: K[i][1], dur: 40, sec: 2400, prog: a, items: [] }); if (i === 7) { for (const k of await svKeys()) if (/^snap|^avant/.test(k)) await svDel(k); if (snap) await svPut('snap-' + ymd(new Date(Date.now() - 864e5)), JSON.stringify(S)); } } S.prog = { id: a, start: today(), done: [], v22: 1 }; saveNow(); await new Promise(r => setTimeout(r, 1300)); }"
        for snap in (1, 0):
            J(SEED, [A[0], B[0], snap]); g.reload()
            for _ in range(40):
                W(250)
                if 'Progression retrouvée' in txt(): break
            check(f'Réparation {"par la copie datée" if snap else "par l’historique"} : 9 séances retrouvées', '9 séances faites' in txt(), txt()); shot('retrouve') if snap else None
            btn('Reprendre où'); check('Programme rendu à 9 séances', J('S.prog.done.length') == 9 and J('nextProgSession().done') == 9 and J('S.sessions.length') == 9)
            g.reload(); W(4500); check('Proposé une seule fois', 'retrouvée' not in txt() and J('S.prog.done.length') == 9)
        check('Aucune erreur', not E, E[:3]); b.close()
    print(f'PROGRAMMES OK · {ok} vérifications')
finally: srv.kill()
