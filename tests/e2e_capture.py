# Import par capture d’écran : captures fabriquées (jamais de vraies captures d’utilisateur ici), lecture, regroupement, vérification, enregistrement, hors ligne.
import json, math, os, re, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8967; U = f'http://127.0.0.1:{PORT}/index.html'; ok = 0; OUT = os.environ.get('SHOTS')
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1)
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
HR = [min(171, 100 + 45 * (1 - math.exp(-i / 25)) + 14 * math.sin(i / 11) + 6 * math.sin(i / 3.7)) for i in range(300)]; AV = round(sum(HR) / 300); MX = round(max(HR))
def chart(mu, col, ticks, top=None):
    X = lambda i: 44 + i * 306 / 299; Y = lambda v: 170 - (v - 80) * 1.5; pts = ' '.join(f'{X(i):.1f},{Y(v):.1f}' for i, v in enumerate(HR))
    g = ''.join(f'<line x1=44 x2=350 y1={Y(v)} y2={Y(v)} stroke="{mu}" stroke-opacity=.3 /><text x=36 y={Y(v)+4} text-anchor=end font-size=12 fill="{mu}">{v}</text><rect x=14 y={Y(v)} width=1.5 height=3 fill="#ff5a5a"/>' for v in (80, 100, 120, 140, 160, 180)) + ''.join(f'<text x={44+306*f} y=188 text-anchor=middle font-size=12 fill="{mu}">{t}</text><rect x={62+306*f} y=180 width=2 height=8 fill="#ff5a5a"/>' for f, t in ticks)
    return f'<svg width=350 height=195 style="display:block">{g}<polygon points="44,170 {pts} 350,170" fill="{col}"/></svg>'
def doc(b, dark=1): return f'<body style="margin:0;background:{"#111" if dark else "#fff"};color:{"#fff" if dark else "#111"};font-family:Arial;width:390px"><div style="padding:20px">{b}</div></body>'
def grid(L, mu, up=0): return '<div style="display:flex;flex-wrap:wrap">' + ''.join('<div style="width:50%;padding:12px 0">' + ''.join((f'<div style="font-size:13px;color:{mu}">{a}</div>', f'<div style="font-size:23px;font-weight:600">{b}</div>')[::-1 if up else 1]) + '</div>' for a, b in L) + '</div>'
def line(a, b): return f'<div style="display:flex;justify-content:space-between;font-size:15px;padding:12px 0"><span>{a}</span><b>{b}</b></div>'
KM = [(1, '5:30', '12', '141'), (2, '5:41', '-8', '149'), (3, '5:36', '20', '152'), (4, '5:52', '31', '158'), (5, '5:20', '-25', '155'), ('0,2', '5:10', '-4', '160')]
W = [30, 26, 28, 24, 32, 36]
rows = ''.join(f'<div style="display:flex;font-size:15px;padding:7px 0;align-items:center"><span style="width:40px">{a}</span><span style="width:60px">{b}</span><span style="flex:1"><i style="display:block;height:18px;width:{w*4}px;background:#2f7df6"></i></span><span style="width:54px;text-align:right">{c}</span><span style="width:54px;text-align:right">{d}</span></div>' for (a, b, c, d), w in zip(KM, W))
CAPS = {
    'resume': doc('<div style="font-size:13px;color:#aaa">17 novembre 2026 à 07:42</div><div style="font-size:24px;font-weight:700;margin:10px 0">Sortie au bord du lac</div>' + grid([('Distance', '5,20 km'), ('Dénivelé positif', '63 m'), ('Durée de déplacement', '29:01'), ('Allure moyenne', '5:35 /km'), ('Calories', '431 Cal'), ('Fréquence cardiaque moyenne', '152 bpm')], '#aaa')),
    'kilometres': doc('<div style="font-size:18px;font-weight:700">Temps intermédiaires</div><div style="display:flex;font-size:13px;padding:10px 0;color:#aaa"><span style="width:40px">Km</span><span style="width:60px">Allure</span><span style="flex:1"></span><span style="width:54px;text-align:right">Élév.</span><span style="width:54px;text-align:right">FC</span></div>' + rows),
    'pouls': doc('<div style="font-size:18px;font-weight:700;margin-bottom:14px">Fréquence cardiaque</div>' + chart('#aaa', '#f26d6d', [(k * 10 / 55, f'0:{k}0') for k in range(1, 6)]) + line('Fréquence cardiaque moyenne', f'{AV} bpm') + line('Fréquence cardiaque maximum', f'{MX} bpm')),
    'coupe': doc('<div style="height:75px;overflow:hidden;position:relative;margin-top:-20px"><div style="position:absolute;bottom:0">' + chart('#aaa', '#f26d6d', [(k * 10 / 55, f'0:{k}0') for k in range(1, 6)]) + '</div></div>' + line('Fréquence cardiaque moyenne', f'{AV} bpm') + line('Fréquence cardiaque maximum', f'{MX} bpm')),
    'garmin': doc('<div style="font-size:20px;font-weight:700">Course à pied</div><div style="font-size:13px;color:#666;margin:6px 0">3 décembre 2026 à 18:05</div>' + grid([('Distance', '10,03 km'), ('Temps', '52:48'), ('Allure moyenne', '5:16 /km'), ('Calories', '702'), ('FC moyenne', '148 bpm'), ('FC maximale', '171 bpm'), ('Ascension totale', '84 m'), ('Effet aérobie', '3,4')], '#666', 1), 0),
    'anglais': doc('<div style="font-size:13px;color:#666">November 28, 2026 at 6:30 PM</div><div style="font-size:24px;font-weight:700;margin:10px 0">Evening Ride</div>' + grid([('Distance', '18.6 mi'), ('Elevation Gain', '820 ft'), ('Moving Time', '1:12:30'), ('Avg Heart Rate', '139 bpm')], '#666'), 0),
    'rien': doc('<div style="font-size:22px">Une photo de vacances sans aucun chiffre</div>', 0)
}
T = tempfile.mkdtemp(); srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); m = b.new_page(viewport={'width': 390, 'height': 560}, device_scale_factor=3)
        for n, h in CAPS.items(): m.set_content(h); m.screenshot(path=f'{T}/{n}.png')
        m.close(); cx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); g = cx.new_page(); E = []; REQ = []
        g.on('pageerror', lambda e: E.append(str(e)[:300])); g.on('console', lambda x: E.append(x.text[:250]) if x.type == 'error' and 'Failed to load' not in x.text else None); g.on('request', lambda r: REQ.append(r) if r.method != 'GET' else None)
        g.goto(U); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', f'http://127.0.0.1:{PORT}']); g.wait_for_timeout(800); REQ.clear()
        def read(*L, sid=None):
            g.evaluate("sid => { document.querySelectorAll('.capt').forEach(x => x.remove()); const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.className = 'capt'; i.addEventListener('change', () => capFiles([...i.files], sid)); document.body.append(i); }", sid); g.set_input_files('.capt', [f'{T}/{n}.png' for n in L])
            for _ in range(600):
                if g.evaluate("!!document.querySelector('#cpTo') || /Rien de lisible|Lecture impossible/.test(document.querySelector('#sheetBg')?.innerText || '')"): break
                time.sleep(.2)
            g.wait_for_timeout(350); return g.evaluate("CAP ? CAP.G.map(x => ({ n: x.X.length, ...x.F })) : null")
        def J2(n): import base64; return g.evaluate("async b => { const x = await capRead(await (await fetch('data:image/png;base64,' + b)).blob()); return x.W.map(m => m.t + '@' + [m.x0, m.y0, m.x1, m.y1].map(Math.round)); }", base64.b64encode(open(f'{T}/{n}.png', 'rb').read()).decode())
        def shot(n):
            if OUT: g.wait_for_timeout(300); g.screenshot(path=f'{OUT}/{n}.png')
        save = lambda: (g.click("#sheetBg button:has-text('Enregistrer')"), g.wait_for_timeout(900))
        g.evaluate('openConnect()'); g.wait_for_timeout(400); check('Entrée « captures » dans Garmin & Strava', g.locator("#sheetBg input[accept='image/*'][multiple]").count() == 1); shot('entree')
        # 1. trois captures d’une course + une courbe d’une autre séance
        G = read('resume', 'kilometres', 'pouls'); x = G[0]; J = json.dumps(G, ensure_ascii=False)[:1200]
        check('Résumé et kilomètres réunis, courbe d’une autre séance à part', [q['n'] for q in G] == [2, 1], J)
        check('Distance, durée, dénivelé, calories, pouls', (x['dist'], x['sec'], x['asc'], x['kcal'], x['hr']) == (5.2, 1741, 63, 431, 152), J)
        check('Date, heure et nom', x['date'] == {'d': '2026-11-17', 'h': '07:42', 'sure': 1} and x['nom'] == 'Sortie au bord du lac', J)
        check('Six kilomètres lus sans faute', [(r['sec'], r['dz'], r['hr']) for r in x['kmt']] == [(int(b[0]) * 60 + int(b[2:]), int(c), int(d)) for _, b, c, d in KM] and x['kmt'][-1]['km'] == .2, J)
        shot('verif'); n0 = g.evaluate('S.sessions.length'); save(); s = g.evaluate('S.sessions.at(-1)')
        check('Séance enregistrée avec ses chiffres', g.evaluate('S.sessions.length') == n0 + 1 and (s['date'], s['sport'], s['sec'], s['dist'], s['deniv'], s['hrd']['avg'], len(s['kmt'])) == ('2026-11-17', 'course', 1741, 5.2, 63, 152, 6), s)
        check('Effort ressenti jamais inventé', not s['rpe'], s['rpe']); check('Marquée Strava', s['ext']['src'] == 'strava')
        # 2. la courbe seule : pas de date → refus clair, puis ajout à une séance existante
        c = G[1]; check('Courbe reprise', c.get('pts'), [c, J2('pouls') if not c.get('pts') else '']); P = c['pts']; er = sum(abs(v - HR[min(299, round(t / P[-1][0] * 299))]) for t, v in P) / len(P)
        check('Courbe du pouls relue (écart moyen < 2 bpm)', er < 2, er); check('Durée lue sur l’axe (55 min ± 1)', abs(c['sec'] - 3300) < 60, c['sec'])
        save(); check('Sans date : demandée, rien d’enregistré', 'date' in g.inner_text('#cpE') and g.evaluate('S.sessions.length') == n0 + 1)
        sid = g.evaluate("(() => { const s = { id: 'muscu-1', date: today(), sport: 'muscu', nom: 'Haut du corps', dur: 55, sec: 3300, rpe: 7, items: [], notes: '' }; S.sessions.push(s); save(); return s.id; })()")
        g.evaluate('capShow()'); g.wait_for_timeout(200); g.select_option('#cpTo', sid); check('Compléter une séance : champs inutiles masqués', not g.is_visible('#cpD')); shot('courbe'); save()
        q = g.evaluate("S.sessions.find(s => s.id === 'muscu-1')"); check('Pouls ajouté à la séance, sans la changer ni la doubler', g.evaluate('S.sessions.length') == n0 + 2 and q['hrd']['avg'] == AV and q['hrd']['max'] == MX and len(q['hrd']['pts']) > 200 and q['rpe'] == 7 and q['nom'] == 'Haut du corps')
        # 3. autres présentations
        G = read('coupe', 'garmin', 'anglais'); J = json.dumps(G, ensure_ascii=False)[:1500]; f = lambda k: next(q for q in G if q.get('dist') and abs(q['dist'] - k) < .1)
        cc = next(q for q in G if q.get('hr') == AV); check('Courbe coupée : refusée et expliquée, chiffres gardés', not cc.get('pts') and cc.get('cwhy'), J)
        q = f(10.03); check('Garmin clair, valeurs au-dessus des noms', (q['sec'], q['hr'], q['hrmax'], q['kcal'], q['asc'], q['src'], q['date']['d']) == (3168, 148, 171, 702, 84, 'garmin', '2026-12-03'), J)
        q = f(29.93); check('Anglais, miles et pieds convertis', (q['sec'], q['sport'], q['hr'], round(q['asc']), q['date']) == (4350, 'velo', 139, 250, {'d': '2026-11-28', 'h': '18:30', 'sure': 1}), J)
        g.evaluate('closeSheet()'); g.wait_for_timeout(400)
        # 4. doublon, séparation, image sans chiffre
        read('resume'); check('Doublon repéré : propose de compléter la séance déjà là', g.input_value('#cpTo') == s['id'])
        G = read('resume', 'kilometres'); g.evaluate('capSplit(1)'); g.wait_for_timeout(200); check('Une capture peut être mise à part', g.evaluate('CAP.G.length') == 2 and 'Activité 1 sur 2' in g.inner_text('#sheetBg'))
        read('rien'); check('Image sans chiffre : message clair', 'Rien de lisible' in g.inner_text('#sheetBg')); g.evaluate('closeSheet()')
        # 5. rien ne sort, puis hors ligne
        check('Aucune image envoyée', not [r for r in REQ if r.post_data_buffer and len(r.post_data_buffer) > 20000], [r.url for r in REQ])
        for _ in range(60):
            if g.evaluate('!!navigator.serviceWorker.controller'): break
            time.sleep(.25)
        else: g.reload(); g.wait_for_timeout(2500)
        g.evaluate('capStop()'); read('resume'); g.evaluate('closeSheet();capStop()'); cx.set_offline(True); G = read('resume'); check('Marche hors ligne après la première fois', G and G[0]['dist'] == 5.2, G); cx.set_offline(False)
        check('Aucune erreur', not E, E[:3]); b.close()
    print(f'CAPTURES OK · {ok} vérifications')
finally: srv.kill()
