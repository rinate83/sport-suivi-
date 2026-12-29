# Séance suivie en direct : le même entraînement sur le téléphone et la montre simulée, à la vraie heure. Usage : python3 tests/e2e_direct.py (SHOTS=dossier pour les images)
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P=8993; O=f'http://127.0.0.1:{P}'; SH=os.environ.get('SHOTS'); N=[0,0]; DEL=[]
def ck(n,c,d=''):
    N[0 if c else 1]+=1; print(('✓ ' if c else '✗ ')+n+('' if c else f'  → {d}'),flush=True)
class W:
    def __init__(s): s.p=subprocess.Popen(['node',ROOT+'/tests/montre-pont.mjs',O],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
    def __call__(s,*a):
        s.p.stdin.write(json.dumps(a)+'\n'); s.p.stdin.flush(); r=json.loads(s.p.stdout.readline())
        if 'err' in r: raise Exception('montre : '+r['err'])
        return r['ok']
srv=subprocess.Popen(['node',ROOT+'/tests/dev-server.mjs',str(P)],stdout=subprocess.PIPE); srv.stdout.readline()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},service_workers='block',device_scale_factor=2); g=cx.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(O+'/index.html'); g.wait_for_timeout(1500); J=g.evaluate
    PREP="""O=>{S.onb=1;S.server=O;S.profile={...S.profile,prenom:'Test',age:33,sexe:'h',poids:82,taille:182,naissance:'1993-05-05',niveau:2,niv:2,jours:3,obj:'muscle',mat:['salle','barre','halteres','kb','banc','poulie'],start:today(),sports:['muscu'],ok:1};S.health={done:1,asked:1,conds:{},items:[]};S.consent={cgu:PRIV_V,cguAt:today()};S.pain={};S.obDone={};window.ask=async t=>{(window.__ask=window.__ask||[]).push(t);return true};document.querySelectorAll('#land,#onb,#ob,#igate').forEach(e=>e.remove());save();closeSheet();render()}"""
    J(PREP,O); g.wait_for_timeout(500)
    shot=lambda n: SH and g.screenshot(path=f'{SH}/direct_{n}.png')
    def vite(quoi,f,ms=9000):
        t=time.time(); v=None
        while (time.time()-t)*1000<ms:
            v=f()
            if v is True: d=(time.time()-t)*1000; DEL.append(d); ck(f'{quoi} ({d:.0f} ms)',True); return
            time.sleep(.03)
        ck(quoi,False,v)
    w=W(); w('net'); J("c=>{S.consent.montre=today();document.body.insertAdjacentHTML('beforeend','<input id=\"wtC\" value=\"'+c+'\"><button id=\"wtB\"></button><div id=\"wtE\"></div>');return wtPair()}",w('code')); g.wait_for_timeout(500); J("()=>{document.querySelectorAll('body>#wtC,body>#wtB,body>#wtE').forEach(e=>e.remove());closeSheet()}")
    J("()=>{window.__fait=()=>L.items.flatMap(i=>i.sets.map(z=>z.done?1:0)).join('');S.prepSec=5}")
    fm=lambda: ''.join('1' if z[2] else '0' for x in w('series') for z in x[1])
    J("()=>{startLive({sport:'muscu',nom:'Tenues',items:[]},{skipPrep:true});L.items.push(newItem('gainage'),newItem('squat'));L.items[0].sets=[8,8,8,8,8].map(s=>({sec:s}));L.items[0].rest=30;L.items[1].sets=[{reps:5,kg:60}];renderLive()}"); g.wait_for_timeout(300)
    ck('échauffement affiché au départ',J("()=>!!document.querySelector('.card.warm')")); J("()=>wdJoin()"); g.wait_for_timeout(600); w('vivre',True)
    for _ in range(40):
        if any('Tenues' in x for x in w('textes')): break
        g.wait_for_timeout(500)
    w('touche','start'); ck('la montre propose aussi l’échauffement',w('phase')==1,w('phase')); vite('en direct',lambda: J("()=>/En direct/.test($('#wdP').textContent)"))
    w('touche','start'); vite('échauffement passé sur la montre → fermé au téléphone',lambda: J("()=>!document.querySelector('.card.warm')"))
    ec=lambda: abs(J("()=>rest&&rest.h?rest.h[3]/1000:0")-w('chrono')[1])
    # 1. lancé sur la montre
    w('touche','start'); vite('chrono lancé sur la montre → mise en place au téléphone',lambda: J("()=>!!rest&&!!rest.h&&/Mets-toi/.test($('#restbar').textContent)")); ck('même heure de fin (écart ≤ 1 s)',ec()<=1,ec()); shot('chrono1')
    g.wait_for_timeout(6500); ck('la tenue défile des deux côtés',w('phase')==4 and J("()=>/Gainage|Planche/i.test($('#restbar').textContent)"),[w('phase'),J("()=>($('#restbar')||{}).textContent")]); a=J("()=>$('#restT').textContent"); ck('même chiffre à 1 s près',abs(int(a.split(':')[1])-w('reste'))<=1,[a,w('reste')]); shot('chrono2')
    g.wait_for_timeout(8000); vite('fin : validée une seule fois, des deux côtés',lambda: fm()==J("()=>__fait()")=='100000' or [fm(),J("()=>__fait()")]); ck('le repos suit',w('phase')==5 and J("()=>!!rest&&!rest.hold"),[w('phase')])
    passe=lambda: (w('touche','start'),w('touche','start') if w('phase')==5 else 0,g.wait_for_timeout(500))
    # 2. lancé au téléphone
    passe(); J("()=>toggleSet(0,1)"); vite('chrono lancé au téléphone → montre',lambda: w('phase')==3 or w('phase')); ck('même heure de fin (écart ≤ 1 s)',ec()<=1,ec()); g.wait_for_timeout(14500); vite('validée des deux côtés',lambda: fm()==J("()=>__fait()")=='110000' or [fm(),J("()=>__fait()")])
    # 3. annulé sur la montre
    passe(); w('touche','start'); g.wait_for_timeout(700); w('touche','retour'); vite('annulé sur la montre → arrêté au téléphone',lambda: J("()=>!rest")); g.wait_for_timeout(5000); ck('rien de validé',fm()==J("()=>__fait()")=='110000',[fm(),J("()=>__fait()")])
    # 4. mise en place passée au téléphone, tenue arrêtée au téléphone
    w('touche','start'); g.wait_for_timeout(800); J("()=>restDone()"); vite('mise en place passée au téléphone → montre',lambda: w('phase')==4 or w('phase')); ck('même fin',ec()<=1,ec()); g.wait_for_timeout(700); w('touche','menu'); w('choisir','Pause'); vite('pause montre → chrono arrêté au téléphone',lambda: J("()=>!rest&&!!L.pause")); g.wait_for_timeout(1500); w('touche','start'); vite('reprise → le chrono repart au téléphone',lambda: J("()=>!!rest&&!!rest.h")); ck('même fin après la pause',ec()<=1.5,ec())
    g.wait_for_timeout(9500); vite('validée des deux côtés',lambda: fm()==J("()=>__fait()")=='111000' or [fm(),J("()=>__fait()")])
    # 5. montre sans réseau à la fin : le téléphone valide, tout se retrouve
    passe(); w('touche','start'); g.wait_for_timeout(1500); w('coupe',True); g.wait_for_timeout(13000); w('coupe',False); g.wait_for_timeout(9000); vite('réseau coupé pendant la tenue : une seule série, des deux côtés',lambda: fm()==J("()=>__fait()")=='111100' or [fm(),J("()=>__fait()")])
    # 6. arrêtée avant la fin sur la montre
    passe(); w('touche','start'); g.wait_for_timeout(9500); w('touche','start'); vite('arrêtée avant la fin : temps réel des deux côtés',lambda: fm()==J("()=>__fait()")=='111110' and w('series')[0][1][4][0]==J("()=>L.items[0].sets[4].sec")<8 or [fm(),J("()=>L.items[0].sets[4].sec"),w('series')[0][1]])
    ck('aucune erreur dans la page',not er,er[:3]); w('vivre',False); b.close()
finally: srv.kill()
print(f'\nDélais (serveur local) : médiane {sorted(DEL)[len(DEL)//2]:.0f} ms, maximum {max(DEL):.0f} ms\n{N[0]} réussis, {N[1]} ratés'); sys.exit(1 if N[1] else 0)
