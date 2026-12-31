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
        J('id => progFollow(id)', B[0]); W(); check('Second programme : prévient que le premier passe en pause', '7 séances faites' in txt() and 'en pause' in txt() and 'Suivre les deux' in txt() and J('S.prog.id') == A[0], txt()); shot('choix')
        btn('À la place de'); check('Second lancé, premier gardé avec ses 7 séances', J('S.prog.id') == B[0] and J('S.progs.length') == 1 and J('S.progs[0].G.done.length') == 7); J(FILL, 3)
        J("go('programmes',{s:'mien'})"); W(800); check('Rubrique « En pause » visible', 'en pause' in g.inner_text('body').lower() and A[1] in g.inner_text('body')); J("[...document.querySelectorAll('h3.sec')].find(x => /En pause/.test(x.textContent)).scrollIntoView({ block: 'center' })"); shot('liste')
        J('id => progFollow(id)', A[0]); W(); check('Remettre l’ancien depuis le catalogue : proposé de reprendre', 'Reprendre' in txt() and '7 séances faites' in txt(), txt()); shot('reprendre'); btn('À la place de'); check('Repris à 7 séances, le second gardé à 3', J('S.prog.id') == A[0] and J('S.prog.done.length') == 7 and J('S.progs.length') == 1 and J('S.progs[0].G.done.length') == 3)
        J('id => progFollow(id)', A[0]); W(); check('Même programme : continuer d’abord', 'Continuer où' in txt()); btn('Recommencer à zéro'); check('Recommencer : l’ancienne progression reste rangée', J('S.prog.done.length') == 0 and J("S.progs.filter(e => e.G.id === S.prog.id && e.G.done.length === 7).length") == 1)
        J('progStop()'); W(); check('Arrêter', J('S.prog') is None and J('S.progs.length') == 2)
        # programme construit : sa définition revient avec lui
        MK = "([nom, d]) => { const A = { ...(typeof PB_DEF === 'object' ? PB_DEF : {}), nom, obj: 'muscle', lvl: 2, days: d, min: 45, weeks: 8, split: 'auto', mat: ['aucun'], pri: [], avoid: [], fav: [] }; PB_DRAFT = pbBuild(A); pbLaunch(); }"
        J(MK, ['Mon plan A', [0, 2, 4]]); W(); J('closeSheet()'); J(FILL, 5); T0 = J('JSON.stringify(S.pb)'); J(MK, ['Mon plan B', [0, 1, 3, 4]]); W(); check('Nouveau programme construit : demande', '5 séances faites' in txt(), txt()); btn('À la place de'); J('closeSheet()')
        check('Plan B en cours, plan A gardé', J('S.pb.A.nom') == 'Mon plan B' and J("S.progs.find(e => e.nom === 'Mon plan A').G.done.length") == 5); J("progResume(S.progs.findIndex(e => e.nom === 'Mon plan A'))"); W(); btn('À la place de')
        check('Plan A repris avec ses exercices et ses 5 séances', J('JSON.stringify(S.pb)') == T0 and J('S.prog.done.length') == 5 and J("PROGRAMS.find(p => p.id === 'pb').nom") == 'Mon plan A')
        J("PB_DRAFT = JSON.parse(JSON.stringify(S.pb)); PB_DRAFT.T[0].items.pop(); pbLaunch()"); W(); check('Programme modifié : garder la progression proposé', 'garder ma progression' in txt(), txt()); btn('Oui'); J('closeSheet()'); check('Modifié, toujours 5 séances', J('S.prog.done.length') == 5 and J('JSON.stringify(S.pb)') != T0)
        # deux programmes en même temps
        CL = "() => { S.sessions = []; S.progs = []; S.progDone = []; S.prog = null; S.prog2 = null; delete S.pb; delete S.duoPick; S.avail = {}; S.remind = null; S.profile.jours = 3; S.profile.perDay = 1; S.pain = {}; S.health = null; save(); closeSheet(); }"
        J(CL); J('id => progFollow(id)', A[0]); W(); J(FILL, 4); J('id => progFollow(id)', B[0]); W(); btn('Suivre les deux'); W(300)
        check('Les deux suivis, réglage affiché', J('S.prog && S.prog2 && [S.prog.id, S.prog2.G.id].sort().join()') == ','.join(sorted([A[0], B[0]])) and 'Tes deux programmes' in txt() and 'prochaines séances' in txt().lower() and J('S.progs.length') == 0, txt()); shot('deux')
        check('La progression du premier est intacte', J("[S.prog, S.prog2.G].find(G => G.id === '%s').done.length" % A[0]) == 4)
        n0 = J('duoX().reduce((a, x) => a + x.n, 0)'); g.click("#sheetBg .stepper button:has-text('−')"); W(300); check('Une séance de moins par semaine', J('duoX().reduce((a, x) => a + x.n, 0)') == n0 - 1 and J('S.profile.jours') == n0 - 1)
        for _ in range(9): J("(() => { const x = duoX().find(x => x.n < x.f); if (x) duoN(x.G.u, 1); })()")
        W(300); check('Jamais plus de 6 par semaine', J('duoX().reduce((a, x) => a + x.n, 0)') <= 6); btn('Terminé')
        J("go('home')"); W(700); b1 = g.inner_text('#view'); check('Aujourd’hui dit à quel programme est la séance, et l’autre ensuite', A[1] in b1 and B[1] in b1 and 'ensuite' in b1, b1[:400]); shot('accueil')
        g.click('.today-al.plan >> text=ensuite'); W(400); check('Détail des deux, avec le choix de l’ordre', 'Faire cette séance d’abord' in txt()); shot('detail'); o0 = J('S.prog.id'); btn('Faire cette séance'); W(300); check('L’autre passe d’abord', J('S.prog.id') != o0 and J('nextProgSession().p.id') == J('S.prog.id'))
        # vraie séance, enregistrée dans le bon programme, puis le tour change
        G0 = J('({ id: S.prog.id, u: S.prog.u, n: S.prog.done.length, o: S.prog2.G.done.length })'); J("S.prepSheet = false; startLive(nextProgSession().s, { src: { type: 'prog', key: nextProgSession().s.key } })"); W(900)
        J("render()"); check('Le tour ne change pas pendant la séance', J('!!L && S.prog.u') == G0['u']); J("pgSwap()"); g.reload(); W(2600); J("void (window.ask = async () => true)"); J("liveResume()"); W(700); check('Reprise après rechargement : le bon programme', J('S.prog.u') == G0['u'])
        J("L.items && L.items.forEach(it => it.sets.forEach(z => { z.done = true; }))"); J("L.blocks && L.blocks.forEach(b => { b.done = true; })"); J("L.start -= 30 * 6e4"); J("void finishLive()"); W(900); J("saveLive()"); W(1500); J('recapClose()')
        R = J("((u) => { const M = [S.prog, S.prog2.G], a = M.find(G => G.u === u), b = M.find(G => G.u !== u), s = S.sessions.at(-1); return { a: a.done.length, b: b.done.length, pu: s.pu, prog: s.prog, next: S.prog.u }; })('%s')" % G0['u'])
        check('Séance comptée dans son programme seulement', R['a'] == G0['n'] + 1 and R['b'] == G0['o'] and R['pu'] == G0['u'] and R['prog'] == G0['id'], [G0, R]); J('closeSheet()')
        J("go('programmes',{s:'mien'})"); W(800); t1 = g.inner_text('#view'); check('S’entraîner : les deux programmes et le réglage', A[1] in t1 and B[1] in t1 and 'Régler les deux programmes' in t1); J("document.querySelector('[onclick^=\"duoSet\"]').scrollIntoView({ block: 'end' })"); shot('programmes')
        J('openPlanner(1)'); W(400); check('Planning de la semaine : les deux mélangés', J('new Set(duoPlan().W[1].items.map(i => i.u)).size') == 2); shot('semaine'); J('closeSheet()')
        # un troisième : choisir lequel passe en pause ; puis en arrêter un
        C3 = J("PROGRAMS.find(p => !p.reh && !p.coach && !progHealthWhy(p) && !['pb','custom','bikeplan','triplan', S.prog.id, S.prog2.G.id].includes(p.id)).id"); J('id => progFollow(id)', C3); W(); check('Troisième programme : lequel passe en pause ?', 'Lequel passe en pause' in txt()); shot('trois'); ot = J('S.prog.id'); g.click("#sheetBg button[onclick*=\"'rep2'\"]"); W(600); check('Le bon est mis en pause', J('duoOn()') and C3 in J('[S.prog.id, S.prog2.G.id]') and ot in J('[S.prog.id, S.prog2.G.id]') and J('S.progs.length') == 1); J('closeSheet()')
        J('progStop()'); W(600); check('En arrêter un : l’autre continue seul', J('!!S.prog && !S.prog2 && !S.prog.n')); J('progStop()'); W(600); J("trT='prog';go('programmes')"); W(600); g.click('.cs-2'); W(400); check('Aucun en cours : « En pause » reste visible', 'en pause' in g.inner_text('#view').lower())
        # deux programmes construits soi-même
        J(CL); J(MK, ['Mon plan A', [0, 2, 4]]); W(); J('closeSheet()'); J(FILL, 3); J(MK, ['Mon plan B', [1, 5]]); W(); btn('Suivre les deux'); W(300); check('Deux programmes construits ensemble', sorted(J('duoX().map(x => x.p.nom)')) == ['Mon plan A', 'Mon plan B'] and J("duoX().find(x => x.p.nom === 'Mon plan A').G.done.length") == 3, txt()); J('closeSheet()')
        N1 = J("(() => { const a = S.prog.u; duoPick(S.prog2.G.u); const b = PROGRAMS.find(p => p.id === 'pb').nom; duoPick(a); return [b, PROGRAMS.find(p => p.id === 'pb').nom, S.pb.A.nom]; })()"); check('Chaque plan garde ses exercices', N1[0] != N1[1] and N1[1] == N1[2], N1)
        # rééducation + programme : même jour possible, zone protégée
        J(CL); J("(() => { S.prog = { id: 'reh_genou', start: today(), done: [], v22: 1 }; save(); })()"); J("id => progGo(id, { id })", A[0]); W(); btn('Suivre les deux'); W(300); shot('reeducation'); check('Rééducation et programme ensemble', 'plus la rééducation' in txt() and J("careZones().genou >= 2"), txt()); J('closeSheet()')
        J("id => progGo(id, { id })", 'reh_dos'); W(); check('Deux rééducations : pas ensemble', J("document.querySelectorAll('#sheetBg button[onclick*=progDo]').length") == 2, txt()); J('PGO=null;closeSheet()'); J(CL)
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
