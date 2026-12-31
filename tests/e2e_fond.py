# v36.1 : fond en courbes de niveau : discret, dans la couleur de la page, dérive régulière sans lien avec le doigt, arrêté dès qu’il ne se voit pas ; image fixe sans puce graphique ou avec les animations réduites.
import os, re, subprocess
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8976; O = f'http://127.0.0.1:{PORT}'; ok = 0
INIT = re.search(r'INIT = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_coach.py'), encoding='utf8').read(), re.S).group(1); SEED = re.search(r'SEED = """(.*?)"""', open(os.path.join(ROOT, 'tests/e2e_pages.py'), encoding='utf8').read(), re.S).group(1)
# ce banc n’a pas de puce graphique : on accepte le calcul logiciel, comme si c’en était une
GPU = "(() => { const g = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return n === 'WEBGL_debug_renderer_info' ? null : g.call(this, n); }; })()"
PX = "(() => { const w = FD.cv.width, h = FD.cv.height, b = new Uint8Array(w * h * 4); fdDraw(); FD.gl.readPixels(0, 0, w, h, FD.gl.RGBA, FD.gl.UNSIGNED_BYTE, b); let mx = 0, n = 0, r = 0, g = 0, v = 0; for (let i = 0; i < b.length; i += 4) if (b[i + 3] > 8) { n++; mx = Math.max(mx, b[i + 3]); r += b[i]; g += b[i + 1]; v += b[i + 2]; } return { mx: mx / 255, part: n / (w * h), c: [r / n, g / n, v / n] }; })()"
def check(n, c, x=''):
    global ok
    if not c: print('✗', n, x); raise SystemExit(1)
    ok += 1; print('✓', n)
srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests/dev-server.mjs'), str(PORT)], stdout=subprocess.PIPE); srv.stdout.readline()
def ouvre(b, gpu, **k):
    c = b.new_context(viewport={'width': 320, 'height': 480}, device_scale_factor=1, service_workers='block', **k); g = c.new_page(); g.E = []; g.on('pageerror', lambda e: g.E.append(str(e)[:300]))
    if gpu: g.add_init_script(GPU)
    g.goto(O + '/index.html'); g.wait_for_timeout(1500); g.evaluate(INIT, ['Test', O]); g.wait_for_timeout(1500); g.evaluate(SEED); g.wait_for_timeout(1200); return g
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); g = ouvre(b, True); J = g.evaluate; W = g.wait_for_timeout; J("FD.dpr = 1; FD.slow = -99"); n = lambda: J('FD.n')
        a = n(); W(900); check('il bouge', J('!FD.fix && !!FD.raf') and n() > a, n() - a); t0 = J('[FD.t, performance.now()]'); W(1500); t1 = J('[FD.t, performance.now()]'); v = (t1[0] - t0[0]) / (t1[1] - t0[1]) * 1000; check(f'dérive très lente ({v:.2f})', .2 < v < .7)
        x = J(PX); check(f'discret : {x["mx"]:.2f} au plus, {x["part"]*100:.0f} % de l’écran', 0 < x['mx'] <= .23 and .01 < x['part'] < .25, x)
        # ni le doigt ni le défilement ne le font sauter
        t0 = J('[FD.t, performance.now()]'); [J('i => window.scrollTo(0, i * 60)', i) for i in range(12)]; W(500); t1 = J('[FD.t, performance.now()]'); check('le défilement ne le fait pas accélérer', (t1[0] - t0[0]) / (t1[1] - t0[1]) * 1000 < .75)
        C = {}
        for k, js in {'jour': "go('home')", 'train': "go('programmes')", 'sante': "go('sante')", 'suivi': "go('sports')", 'moi': "go('profil')"}.items(): J(js); W(1600); C[k] = J(PX)['c']
        check('chaque page a sa couleur', C['jour'][1] > C['jour'][0] and C['train'][0] > C['train'][2] and C['sante'][0] > C['sante'][1] and C['suivi'][2] > C['suivi'][0] and C['moi'][0] > C['moi'][2], C)
        def arrete(nom, js, fin):
            J(js); W(1500); a = n(); W(700); check(f'{nom} : rien n’est calculé', n() == a and not J('FD.raf'), n() - a); J(fin); W(1500); a = n(); W(700); check(f'{nom} : il repart ensuite', n() > a)
        arrete('fenêtre ouverte', "sheet('<h2>Essai</h2>')", 'closeSheet()')
        arrete('séance en cours', "startLive({sport:'muscu',nom:'Essai',items:[{mv:'pompe',rest:60,sets:[{reps:8}]}]},{skipPrep:true})", 'L = null; document.querySelector("#live").remove(); document.body.style.overflow = ""; localStorage.removeItem(LIVEKEY); go("home")')
        J('FD.touch = performance.now() - 1e6'); W(200); v1 = J('FD.v'); W(6500); a = n(); W(700); check('sans toucher : il ralentit puis s’arrête, l’image reste', v1 > .1 and n() == a and J(PX)['part'] > .01, v1); J("FD.touch = performance.now()"); W(1200); check('un appui le relance', J('!!FD.raf'))
        J("lookSet('clair')"); W(900); check('thème clair : pas de fond animé, dégradé d’origine', not J("document.body.classList.contains('fd')") and not J('FD.raf') and J("getComputedStyle(document.querySelector('#fond')).display") == 'none'); J("lookSet('sombre')"); W(900); check('thème sombre : il revient', J("document.body.classList.contains('fd') && !!FD.raf"))
        check('derrière tout, jamais touchable', J("(() => { const s = getComputedStyle(document.querySelector('#fond')); return s.zIndex === '-1' && s.pointerEvents === 'none' && document.querySelector('#fond').getAttribute('aria-hidden') === 'true'; })()"))
        J("FD.gl.getExtension('WEBGL_lose_context').loseContext()"); W(900); check('puce graphique reprise par le téléphone : aucun plantage', J('FD.lost && !FD.raf')); J("FD.lost = false; S.calm = true; save(); render()"); W(300); check('« animations réduites » : image fixe', not J('FD.raf')); check('aucune erreur', not g.E, str(g.E)); g.context.close()
        g = ouvre(b, True); g.evaluate('FD.dpr = 1; FD.slow = 0; FD.t0 = performance.now() - 5e3; FD.n0 = FD.n'); g.evaluate("(() => { const d = fdDraw; fdDraw = () => { const t = performance.now(); while (performance.now() - t < 60); d(); }; })()"); g.wait_for_timeout(6500); check('téléphone trop lent : image fixe', g.evaluate('FD.fix && !FD.raf'), g.evaluate('[FD.fps, FD.dpr, FD.slow]')); g.context.close()
        for nom, gpu, k in [('sans puce graphique', False, {}), ('réglage « réduire les animations » du téléphone', True, {'reduced_motion': 'reduce'})]:
            g = ouvre(b, gpu, **k); a = g.evaluate('FD.n'); g.wait_for_timeout(1500); check(f'{nom} : une seule image, fixe', g.evaluate('FD.n') == a and a > 0 and g.evaluate(PX)['part'] > .01 and not g.evaluate('FD.raf'), a); check(f'{nom} : aucune erreur', not g.E, str(g.E)); g.context.close()
        b.close(); print(f'\n{ok} vérifications du fond réussies')
finally: srv.kill()
