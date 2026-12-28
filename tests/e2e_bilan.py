# Fin de séance en images (v28.0) et courbes : bons modèles selon la séance, partage, « Suivant » vers le détail, départ caché, lecture au doigt.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8976; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
SEED = """async () => { S.easy = false; S.pain = {}; S.reprise = null; Object.assign(S.profile, { jours: 4, mat: ['salle'], start: 'regulier', poids: 80, taille: 180, pratique: ['trail'] });
  const st = (n, r, k) => Array.from({ length: n }, (_, i) => ({ reps: r, kg: k + (i > 1 ? 2.5 : 0), done: true })), I = (mv, n, r, k, o) => ({ mv, rest: 90, ...o, sets: st(n, r, k) });
  S.sessions = []; for (let i = 26; i > 0; i--) { const u = 26 - i; S.sessions.push({ id: 'h' + i, date: ymdAdd(today(), -i * 5), sport: 'muscu', nom: 'Haut du corps', dur: 50 + i % 4 * 5, rpe: 7, items: [I('dc', 4, 8, 55 + Math.round(u * .7 + (u % 5 === 2 ? -4 : 0))), I('squat', 4, 6, 70 + Math.round(u * 1.1 + (u % 6 === 3 ? -6 : 0))), I('rowb', 3, 10, 50 + Math.round(u * .4))] }); if (i % 2) S.sessions.push({ id: 'c' + i, date: ymdAdd(today(), -i * 5 + 2), sport: 'course', nom: 'Footing', dur: 40 + i, dist: 6 + (i * 7 % 5), rpe: 5 }); }
  S.sessions.push({ id: 'F', date: today(), sport: 'muscu', nom: 'Full body circuit', dur: 58, rpe: 8, items: [I('squat', 4, 6, 105), I('dc', 4, 8, 77.5, { ss: true }), I('rowb', 4, 10, 65), I('fentes', 3, 10, 20, { ss: true }), I('dips', 3, 10, 0, { ss: true }), I('curl', 3, 12, 14), { mv: 'gainage', rest: 45, sets: [{ sec: 45, done: true }, { sec: 45, done: true }] }] });
  const P = []; let t = 0; for (let i = 0; i <= 420; i++) { const a = i / 420 * Math.PI * 2, r = .011 * (1 + .28 * Math.sin(3 * a + 1) + .12 * Math.cos(5 * a)); P.push([45.76 + r * Math.sin(a), 4.85 + r * 1.35 * Math.cos(a), 180 + 55 * Math.sin(a * 2 + 4) + 22 * Math.sin(a * 5), t]); t += 6.4 + 1.2 * Math.sin(a * 4); }
  const T = trkStats(P); await trkPut('R', P); S.sessions.push({ id: 'R', date: today(), sport: 'course', nom: 'Course du matin', dur: Math.round(T.sec / 60), secR: Math.round(T.sec), sec: Math.round(T.sec), dist: +(T.dist / 1000).toFixed(2), deniv: T.dplus, rpe: 6, trk: P.length, ext: { src: 'gps' }, splits: T.splits.filter(x => !x.part).map(x => x.sec) });
  S.sessions.push({ id: 'Y', date: today(), sport: 'mobilite', nom: 'Mobilité du soir', dur: 24 }); S.sessions.push({ id: 'N', date: today(), sport: 'natation', nom: 'Longueurs', dur: 42, dist: 1500 });
  const ph = [['wu', 300]]; for (let i = 0; i < 10; i++) ph.push(['w', 60], ['r', 45]); ph.push(['cd', 180]); S.sessions.push({ id: 'G', date: today(), sport: 'hiit', nom: '10 × 1 min (guidé)', dur: 26, rpe: 8, prof: ph });
  const w = WODS.find(x => x.type === 'time'); S.wods = { [w.id]: [{ date: today(), lv: 'rx', sec: 412 }] }; S.sessions.push({ id: 'W', date: today(), sport: 'hiit', nom: 'WOD ' + w.n + ' · Rx', dur: 7, sec: 412, rpe: 9, wod: w.id });
  S.body = [84, 83.4, 83.6, 82.7, 82.1, 82.3, 81.4, 80.6, 80.9, 80].map((p, i) => ({ date: ymdAdd(today(), -90 + i * 10), poids: p, bras: 35 + i * .2 })); S.tests = [];
  save(); closeSheet(); go('home'); }"""
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block', reduced_motion='reduce', has_touch=True); g = cx.new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300])); g.on('console', lambda m: E.append(m.text[:300]) if 'bilan' in m.text else None)
        g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(1500); J = g.evaluate; W = g.wait_for_timeout; J(SEED); W(700)
        shot = lambda n: OUT and g.screenshot(path=f'{OUT}/{n}.png')
        WANT = {'F': ['tonnes', 'record', 'circuit', 'sommets', 'corps', 'ticket'], 'R': ['trace', 'allure', 'relief'], 'W': ['circuit', 'temps'], 'G': ['rythme', 'temps'], 'N': ['distance', 'temps'], 'Y': ['temps']}
        for sid, want in WANT.items():
            J('id => recapOpen(id)', sid); g.wait_for_selector('#rcp canvas'); W(300); got = J("RC.K.map(k => k[0])"); check(f'{sid} : images {", ".join(got)}', got == want, got)
            for fmt in ['story', 'post']:
                if J('RC.fmt') != fmt: J('rcFmt()'); W(200)
                for i, k in enumerate(got):
                    J('i => { const C = document.querySelector("#rcC"); C.scrollLeft = C.clientWidth * i; }', i); W(160); check(f'{sid} {k} {fmt} : dessinée', J("i => RC.i === i && document.querySelectorAll('#rcC canvas')[i].width > 100", i))
                    if OUT:
                        d = J("k => { const c = document.createElement('canvas'); rcDraw(c, k, .5); return c.toDataURL('image/jpeg', .9); }", k); import base64; open(f'{OUT}/{sid}-{k}-{fmt}.jpg', 'wb').write(base64.b64decode(d.split(',')[1]))
            if J('RC.fmt') != 'story': J('rcFmt()')
            W(200); shot('ecran-' + sid); J('recapClose()')
        # départ caché par défaut, partage prêt, suivant
        J("recapOpen('R')"); g.wait_for_selector('#rcp canvas'); W(800); check('départ et arrivée cachés par défaut', J("RC.hide === 1 && rcTrim(RC.P).length < RC.P.length") and 'cachés' in g.inner_text('#rcHide')); [W(200) for _ in range(45) if not J("!!RC.file")]; check('image prête avant de toucher Partager', J("RC.file && RC.file.type === 'image/jpeg' && RC.file.size > 20000"))
        J("window.__sh = null; sendShare = o => { window.__sh = o.file.name; }; 0"); g.click('#rcp .btn.pri'); W(200); check('Partager envoie l’image', (J('window.__sh') or '').startswith('bogatyr-')); g.click('#rcp .rc-b .btn:not(.pri)'); W(500); check('Suivant ouvre le détail', not J("!!document.querySelector('#rcp')") and 'Course du matin' in g.inner_text('#sheetBg')); shot('detail-R'); J('closeSheet()')
        J("openSession('F')"); W(400); shot('detail-F'); J('closeSheet()')
        # photo
        J("recapOpen('F')"); g.wait_for_selector('#rcp canvas'); J("async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#7a5a3a'; x.fillRect(0, 0, 600, 900); const b = await new Promise(r => c.toBlob(r)); rcPhoto({ files: [b] }); }"); W(600); check('photo ajoutée', J('!!RC.photo') and 'Sans photo' in g.inner_text('.rc-o')); J('recapClose()')
        # après une vraie séance
        J("startLive({ sport: 'muscu', nom: 'Essai', items: [{ mv: 'dc', sets: 3, reps: 8, kg: 60, rest: 60 }, { mv: 'squat', sets: 3, reps: 8, kg: 80, rest: 60 }] }, {})"); W(1200)
        if J("!!document.querySelector('#sheetBg .btn.pri')") and not J('!!L'): g.locator('#sheetBg .btn.pri').first.click(); W(1500)
        J("L.items.forEach(it => it.sets.forEach(z => { z.done = true; z.kg = z.kg || 60; })); L.start -= 30 * 6e4; void finishLive()"); W(900); J('saveLive()'); g.wait_for_selector('#rcp canvas', timeout=8000); check('fin de séance : l’écran s’ouvre tout seul', J("RC.s.nom === 'Essai'")); J('recapClose()')
        # courbes
        for js, sel, n in [("CH.sel=['dc'];CH.mode='max';CH.per=365;go('charges')", '#liftChart', 'charges-1'), ("CH.sel=['dc','squat','rowb'];render()", '#liftChart', 'charges-3'), ("closeSheet();progT='corps';go('sports',{t:'corps'})", '#bodyChart', 'corps')]:
            J(js); W(500)
            if not J("s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 }", sel): J("[...document.querySelectorAll('#view .mn-h')].find(x => x.closest('.mn').querySelector('#bodyChart'))?.click()"); W(500); J('bodyChart()'); W(100)
            c = g.locator(sel); c.scroll_into_view_if_needed(); check(f'{n} : décrite pour un lecteur d’écran', 'points' in (c.get_attribute('aria-label') or '')); shot('courbe-' + n); bb = c.bounding_box(); g.mouse.move(bb['x'] + bb['width'] * .4, bb['y'] + 100); g.mouse.down(); W(200); check(f'{n} : lecture d’un point', J("s => CHQ.get(document.querySelector(s)).cur != null", sel)); shot('courbe-' + n + '-doigt'); g.mouse.up(); g.mouse.move(5, 5); W(1000)
        J("openMv('squat')"); W(600); shot('courbe-exercice'); J('closeSheet()')
        check('aucune erreur', not E, str(E)); b.close(); print(f'\n{ok} vérifications de fin de séance réussies')
finally: srv.kill()
