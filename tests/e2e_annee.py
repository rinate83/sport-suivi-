# Ton année en relief (v36.6) : invitation du Nouvel An, case de Mes bilans, survol, années passées, fermeture, téléphone sans WebGL2.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8994; O = f'http://127.0.0.1:{PORT}'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
# le 5 janvier 2027 à midi, quelle que soit la date du test
CLOCK = "(() => { const D = Date, t0 = D.now(), d = new D(2027, 0, 5, 12).getTime() - t0; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + d); } static now() { return D.now() + d; } }; })()"
SEED = """() => { S.easy = false; S.pain = {}; S.reprise = null; S.anVu = 0; S.sessions = []; Object.assign(S.profile, { jours: 4, mat: ['salle'], start: 'regulier', poids: 78, taille: 178, sexe: 'h', age: 32 }); const mk = (mv, kg) => ({ mv, target: 8, sets: [1, 2, 3].map(() => ({ reps: 8, kg, done: true })) });
  for (let w = 0; w < 52; w++) { if (w > 18 && w < 22) continue; const d = ymdAdd('2026-01-02', w * 7), h = 30 + Math.round(40 * (1 + Math.sin(w / 4))); if (d <= '2026-12-31') S.sessions.push({ id: 'm' + w, date: d, sport: 'muscu', nom: 'Haut', dur: h, rpe: 7, items: [mk('squat', 60 + Math.floor(w / 4) * 2.5)] }); const e = ymdAdd(d, 3); if (e <= '2026-12-31') S.sessions.push({ id: 'c' + w, date: e, sport: 'course', nom: 'Footing', dur: h, dist: w === 30 ? 21.1 : 7, rpe: 5 }); }
  S.prog = { id: 'fb', start: today(), done: [], v22: 1 }; save(); closeSheet(); go('home'); }"""
NOGL = "(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, x) { return t === 'webgl2' ? null : o.call(this, t, x); }; })()"
def til(g, js, s=40):  # attend un état plutôt qu’une durée : sans puce graphique, la machine de GitHub ne dessine que 2 ou 3 images par seconde
    for _ in range(s * 5):
        if g.evaluate(js): return True
        g.wait_for_timeout(200)
    return False
def ready(g): # sans wait_for_function : la règle de sécurité de la page l’interdit
    for _ in range(100):
        if g.evaluate('!!AN && AN.etat().pret') : return
        g.wait_for_timeout(200)
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        def page(extra=''):
            g = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1 if OUT else .4, service_workers='block').new_page(); E = []; g.on('pageerror', lambda e: E.append(str(e)[:300])); g.add_init_script(CLOCK + ';' + extra); g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(1200); g.evaluate(SEED); g.wait_for_timeout(600); return g, E
        g, E = page(); J = g.evaluate; W = g.wait_for_timeout; shot = lambda n: OUT and g.screenshot(path=f'{OUT}/annee-{n}.png'); st = lambda: J('AN && AN.etat()')
        FIT = "[...document.querySelectorAll('.an-in b, .an-in small, .an-c b, .an-c small, #anp h1, #anp .an-to div, #anp button, #anp .an-ba p')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth + .5 || e.scrollWidth > e.clientWidth + 1); }).map(e => e.innerText)"
        # texte de l’invitation jamais sur la montagne
        check('invitation sur Aujourd’hui, sous la séance', J("document.querySelectorAll('.an-in').length") == 1 and '2026 est prête' in g.inner_text('.an-in') and J("document.querySelector('.an-in').getBoundingClientRect().top > document.querySelector('.hbl').getBoundingClientRect().bottom")); shot('invitation')
        for w in (320, 390): g.set_viewport_size({'width': w, 'height': 844}); W(200); check(f'{w} px : le texte reste au-dessus des sommets, rien ne dépasse', J("document.querySelector('.an-go small').getBoundingClientRect().bottom <= document.querySelector('.an-go .an-rg').getBoundingClientRect().top + 14") and not J(FIT) and J('document.documentElement.scrollWidth') <= w + 1, J(FIT))
        g.click('.an-no'); W(300); check('croix : elle ne revient plus', J("!document.querySelector('.an-in') && S.anVu === 2026")); J("go('profil'); go('home')"); W(300); check('toujours absente', J("!document.querySelector('.an-in')"))
        J("S.anVu = 0; save(); render()"); W(200); g.click('.an-go'); W(300); check('toucher l’invitation ouvre l’année', J("!!AN && AN.D.y === 2026 && S.anVu === 2026") and g.inner_text('#anT') == 'Ton année 2026'); tot = g.inner_text('#anN'); check('totaux exacts', J("JSON.stringify(anTot(AN.D.tot, AN.D.tot))").count('<b>') == 4 and J("String(sessTot(S.sessions.filter(s => s.date.startsWith('2026'))).n)") in tot, tot)
        ready(g); W(900); check('le fond et le reste de l’appli sont en pause', J('mvHid() && !FD.raf')); check('mois affichés en vue d’ensemble', til(g, 'AN.etat().lab.length > 0'), st()); shot('ensemble')
        px = J("(() => { const c = document.querySelector('#anGl'), k = document.createElement('canvas'); k.width = 60; k.height = 120; return new Promise(r => requestAnimationFrame(() => { const x = k.getContext('2d'); x.drawImage(c, 0, 0, 60, 120); const d = x.getImageData(0, 0, 60, 120).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); r(s.size); })); })()"); check('le relief est vraiment dessiné', px > 12 or px <= 1, px)  # 1 = lecture de l’image refusée par le navigateur
        g.click('#anJ'); til(g, "AN.etat().T > .002 && $('#anT').textContent !== 'Ton année 2026'"); a = st(); check('survol : il avance, le titre suit les mois', a['lit'] == 1 and 0 < a['T'] < 1 and J("$('#anT').textContent") != 'Ton année 2026' and J("$('#anJ').getAttribute('aria-label')") == 'Pause', a); g.click('#anJ'); W(300); t = st()['T']; W(700); check('pause', st()['T'] == t and not st()['lit'])
        g.evaluate("S.calm = 1; anOpen(2026)"); ready(g); W(300); n, seen = J("async () => { const im = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))), V = []; for (const f of AN.D.F) for (let k = 0; k < 14; k++) { AN.va(Math.max(0, Math.min(1, f.x / AN.D.N + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .012))); await im(); if (AN.etat().lab.some(x => x.startsWith(f.t))) { V.push(f.t); break; } } return [AN.D.F.length, V]; }")
        check('chaque moment fort se voit au passage', n >= 4 and len(seen) == n, (n, seen)); J("S.calm = 0; anOpen(2026)"); ready(g); J("AN.va(1); AN.pose()"); til(g, "$('#anT').textContent === 'Ton année 2026'"); check('à la fin : l’année entière', g.inner_text('#anT') == 'Ton année 2026' and g.inner_text('#anN') == tot)
        for w, h in ((320, 568), (844, 390), (1280, 800)): g.set_viewport_size({'width': w, 'height': h}); W(900); check(f'{w} × {h} : rien ne dépasse', not J(FIT), J(FIT))
        g.set_viewport_size({'width': 390, 'height': 844}); g.keyboard.press('Escape'); W(400); check('Échap ferme et libère la mémoire', J("!AN && !document.querySelector('#anp') && document.body.style.overflow === ''"))
        J("go('sports', { s: 'bilans' })"); W(400); check('case en tête de Mes bilans', J("document.querySelector('#view .cs').classList.contains('an-c')") and 'Ton année 2026' in g.inner_text('.an-c') and not J(FIT), J(FIT)); shot('case')
        J("S.sessions.push(...S.sessions.filter(s => s.sport === 'course').slice(0, 9).map(s => ({ ...s, id: 'v' + s.id, date: ymdAdd(s.date, -200) }))); save(); render()"); g.click('.an-c'); W(500); check('deux années : on choisit', J("[...document.querySelectorAll('.an-ys .chip')].map(x => x.innerText).join()") == '2025,2026'); g.click('.an-ys .chip:has-text("2025")'); W(700); check('2025 s’ouvre', J("AN.D.y") == 2025 and J("document.querySelectorAll('#anp').length") == 1); W(500); shot('annees')
        J("history.back()"); W(600); check('bouton retour : ferme seulement l’année', J("!document.querySelector('#anp') && route.v === 'sports'"))
        J("S.sessions = S.sessions.filter(s => s.date > '2026-12-15'); save(); render()"); W(300); g.click('.an-c'); W(300); check('pas assez de semaines : on dit combien', 'encore 8 semaines' in g.inner_text('.an-c') and J("!document.querySelector('#anp')") and 'encore 8 semaines' in J("document.body.innerText"))
        # bilan PDF : polices chargées, pages, mois vide (v36.8)
        J(SEED); r = J("async () => { const o = []; for (const m of ['2026-12', '2020-02']) { const [b] = await pdfBlob(m, { corps: true, sante: true }); const t = await b.text(); o.push([t.slice(0, 5), (t.match(/\\/Type \\/Page\\b/g) || []).length, /Barlow/.test(t)]); } return o; }"); check('bilan PDF : se crée avec ses polices, mois vide compris', all(x[0] == '%PDF-' and x[1] >= 1 and x[2] for x in r) and r[0][1] >= 2, r)
        # animations réduites : il saute d’un moment fort au suivant
        J(SEED); J("S.calm = 1; anOpen(2026)"); ready(g); W(500); g.click('#anJ'); til(g, 'AN.etat().T > 0 && AN.etat().T < 1'); a = st()['T']; W(300); check('animations réduites : pas de survol continu', a > 0 and st()['T'] == a, (a, st())); J("anClose(); S.calm = 0"); check('aucune erreur', not E, E)
        g, E = page(NOGL); g.evaluate("anOpen(2026)"); g.wait_for_timeout(900); t = g.inner_text('#anp'); check('sans WebGL2 : silhouette, totaux et moments forts en clair', 'Ton plus haut sommet' in t and 'séances' in t and g.evaluate("!!document.querySelector('#anp .an-rg') && !document.querySelector('#anJ')"), t); OUT and g.screenshot(path=f'{OUT}/annee-plat.png'); g.click('.an-x'); g.wait_for_timeout(300); check('se ferme, aucune erreur', g.evaluate("!document.querySelector('#anp')") and not E, E)
        print(ok, 'vérifications de l’année en relief réussies')
finally: srv.kill()
