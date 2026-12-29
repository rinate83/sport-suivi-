# Séance suivie en direct : le même entraînement sur le téléphone et la montre simulée, à la vraie heure. Usage : python3 tests/e2e_direct.py (SHOTS=dossier pour les images)
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P=8994; O=f'http://127.0.0.1:{P}'; SH=os.environ.get('SHOTS'); N=[0,0]; DEL=[]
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
    envoyer=lambda: J("""()=>wtSend({sport:'muscu',nom:'Force A',items:[{mv:'squat',rest:120,sets:[1,2,3].map(()=>({reps:5,kg:80}))},{mv:'dc',rest:90,sets:[1,2].map(()=>({reps:8,kg:60}))},{mv:'gainage',rest:45,sets:[{sec:30},{sec:30}]}]},{guarded:1})""")
    envoyer(); g.wait_for_timeout(700); shot('envoyee'); w('avancer',13); w('net'); n0=len(w('noms')); w('vivre',True)
    g.click('text=Suivre aussi sur le téléphone'); g.wait_for_timeout(700); ck('la séance s’ouvre sur le téléphone',J("()=>!!L&&!!L.wk&&!!WLK")); ck('le téléphone attend le départ',"START" in g.inner_text('#wdP'),g.inner_text('#wdP')); shot('attente')
    i0=J("()=>L.items.findIndex(i=>i.mv==='squat')")
    if w('touche','start')==1: w('touche','start')
    vite('départ de la montre vu sur le téléphone',lambda: J("()=>/En direct/.test($('#wdP').textContent)"))
    J("()=>{window.__fait=()=>L.items.flatMap(i=>i.sets.map(z=>z.done?1:0)).join('')}")
    fm=lambda: ''.join('1' if z[2] else '0' for x in w('series') for z in x[1])
    # montre → téléphone
    a=J("()=>__fait()"); w('touche','start'); m=fm(); vite('série validée sur la montre → cochée sur le téléphone',lambda: J("()=>__fait()")==m); ck('le repos tourne aussi sur le téléphone, même durée',J("()=>!!rest&&!rest.hold") and abs(J("()=>Math.round((rest.end-Date.now())/1000)")-w('reste'))<=2,[J("()=>rest&&(rest.end-Date.now())/1000"),w('reste')]); g.wait_for_timeout(500); shot('serie_montre')
    ph0=w('phase')
    if '1' in m and w('phase')==5: w('touche','haut') # facile
    kg=lambda: [[z[1] or 0 for z in x[1]] for x in w('series')]; kt=lambda: J("()=>L.items.map(i=>i.sets.map(z=>z.sec!=null?0:+z.kg||0))")
    vite('ressenti et charge adaptée → téléphone',lambda: kt()==kg() or [kt(),kg()])
    # téléphone → montre
    g.wait_for_timeout(600); J("()=>{restStop();renderLive()}"); vite('repos passé sur le téléphone → montre',lambda: w('phase')==2 or w('phase'))
    c=J("()=>liveCur()"); J("([i,j])=>{const z=L.items[i].sets[j];z.kg=82.5;toggleSet(i,j)}",c)
    t=J("()=>__fait()"); ck('série validée au téléphone',t.count('1')>=2,t); vite('série validée sur le téléphone → cochée sur la montre',lambda: fm()==t or [fm(),t]); vite('la montre passe au repos',lambda: w('phase')==5 or w('phase')); ck('même série en cours des deux côtés',w('ou')==J("()=>liveCur()"),[w('ou'),J("()=>liveCur()")])
    if w('phase')==5: w('touche','start')
    J("()=>{const d=L.items.flatMap((it,i)=>it.sets.map((z,j)=>[i,j,z])).filter(x=>x[2].done&&!x[2].feel);d.forEach(x=>x[2].feel='j');restStop();renderLive()}"); g.wait_for_timeout(700)
    # réglage sur la montre pendant que le téléphone attend
    if w('phase')==5: w('touche','start')
    if w('phase')==5: w('touche','start')
    w('touche','haut'); vite('répétitions réglées sur la montre → téléphone',lambda: [[z[0] for z in x[1]] for x in w('series')]==J("()=>L.items.map(i=>i.sets.map(z=>z.sec!=null?z.sec:+z.reps))"))
    # pause
    w('touche','menu'); w('choisir','Pause'); vite('pause sur la montre → téléphone',lambda: J("()=>!!L.pause")); g.wait_for_timeout(1500); w('touche','start'); vite('reprise → téléphone',lambda: J("()=>!L.pause")); g.wait_for_timeout(600); a=J("()=>Math.round(liveMs()/1000)"); ck('même chrono des deux côtés',abs(a-w('temps'))<=2,[a,w('temps')])
    # exercice remplacé sur le téléphone
    J("()=>{const i=L.items.findIndex(x=>x.mv==='dc');L.items[i].mv='pompes';renderLive();livePersist()}"); nom=J("()=>wtTxt(mvName(L.items[L.items.findIndex(x=>x.mv==='pompes')]),44)"); vite('exercice remplacé sur le téléphone → montre',lambda: nom in w('noms') or w('noms')); ck('rien de perdu après le remplacement',fm()==J("()=>__fait()"),[fm(),J("()=>__fait()")])
    # réseau coupé des deux côtés, chacun avance, puis tout se retrouve
    w('coupe',True); g.wait_for_timeout(300); w('touche','start'); ma=fm(); g.wait_for_timeout(1500); w('coupe',False); vite('réseau de la montre coupé puis revenu : la série arrive',lambda: J("()=>__fait()")==fm(),25000)
    # montre éteinte puis rallumée
    w('vivre',False); ph=w('rallumer'); w('vivre',True); g.wait_for_timeout(300); w('touche','start'); vite('montre rallumée : le direct reprend',lambda: (w('direct')[0] and w('direct')[1]) is True or w('direct'),30000)
    # téléphone rechargé
    J("()=>{livePersist();save()}"); g.wait_for_timeout(600); g.reload(); g.wait_for_timeout(2500); J("()=>{window.ask=async()=>true;window.__fait=()=>L.items.flatMap(i=>i.sets.map(z=>z.done?1:0)).join('')}"); ck('appli rouverte : la séance suivie revient sans question',J("()=>!!L&&!!L.wk&&!!WLK")); vite('et reste identique à la montre',lambda: J("()=>__fait()")==fm()); 
    # fin sur la montre
    k=0
    while w('phase')!=6 and k<60:
        k+=1; p=w('phase'); w('touche','start') if p in (2,5,1) else w('avancer',35); g.wait_for_timeout(120)
    ck('séance finie sur la montre',w('phase')==6); vite('toutes les séries cochées sur le téléphone',lambda: J("()=>__fait()")==fm() or [J("()=>__fait()"),fm()]); w('touche','haut'); w('touche','start'); t=time.time(); g.wait_for_function("()=>!!$('#fiT')",timeout=20000); ck(f'fin de séance ouverte sur le téléphone ({(time.time()-t)*1000:.0f} ms)',True); g.wait_for_timeout(500); shot('fin')
    J("saveLive()"); g.wait_for_timeout(900); s=J("()=>S.sessions.at(-1)"); ck('une seule séance, avec pouls',J("()=>S.sessions.length")==1 and s['hrd']['avg']>0 and all(z['done'] for i in s['items'] for z in i['sets']),json.dumps(s)[:300])
    # deuxième séance : commencée sur la montre seule, rejointe en route, finie sur le téléphone
    J("()=>{clearTimeout(recapSoon.t);document.querySelectorAll('#rcp').forEach(e=>e.remove());closeSheet()}"); w('touche','start'); envoyer(); g.wait_for_timeout(600); k=J("()=>S.watch.cur"); J("closeSheet()")
    for _ in range(40):
        if any('Force' in x for x in w('textes')): break
        g.wait_for_timeout(500)
    if w('touche','start')==1: w('touche','start')
    w('touche','start'); w('touche','start') if w('phase')==5 else 0
    g.wait_for_timeout(700); J("()=>{wtPull()}"); g.wait_for_timeout(1500); ck('« Suivre » proposé quand la montre a commencé seule',J("()=>/Séance en cours sur ta montre/.test(document.body.innerText)"),J("()=>JSON.stringify([S.watch.cur,wdOffer.k,WT_BUSY,!!L,wtFree(),[...document.querySelectorAll('.toast,#toast')].map(e=>e.textContent),S.watch.got])")); J("k=>wdOpen(k)",k); J("()=>{window.__fait=()=>L.items.flatMap(i=>i.sets.map(z=>z.done?1:0)).join('')}"); vite('rejointe en route : séries déjà faites retrouvées',lambda: (J("()=>__fait()")==fm() and '1' in fm()) or [J("()=>__fait()"),fm()]); g.wait_for_timeout(500)
    J("()=>finishLive()"); g.wait_for_timeout(500); J("saveLive()"); vite('terminée sur le téléphone → la montre s’arrête',lambda: w('phase')==7 or w('phase'),12000); g.wait_for_timeout(500)
    try: g.wait_for_function("()=>S.sessions.length===2&&!!S.sessions.at(-1).hrd",timeout=20000); ok=True
    except Exception: ok=False
    ck('pouls de la montre ajouté ensuite, sans deuxième séance',ok and J("()=>S.sessions.length===2&&!L&&!S.watch.inb.length"),J("()=>JSON.stringify([S.sessions.length,!!L,S.watch.inb&&S.watch.inb.length,(S.sessions.at(-1)||{}).hrd])"))
    # séance libre : commencée au téléphone, rejointe par la montre, puis un exercice ajouté en route
    J("()=>{clearTimeout(recapSoon.t);document.querySelectorAll('#rcp').forEach(e=>e.remove());closeSheet();startLive({sport:'muscu',nom:'Séance libre',items:[]},{skipPrep:true})}"); g.wait_for_timeout(500); ck('séance libre vide : pas encore de bouton',not J("()=>!!$('#wdB')")); J("()=>{L.items.push(newItem('squat'));L.items[0].sets=[{reps:5,kg:60},{reps:5,kg:60},{reps:5,kg:60}];renderLive()}"); g.wait_for_timeout(400); ck('bouton dès le premier exercice',J("()=>!!$('#wdB')")); shot('libre')
    J("()=>{L.start-=300000;toggleSet(0,0);L.items[0].sets[0].feel='j';restStop();closeSheet();renderLive()}"); g.wait_for_timeout(300); w('touche','start'); J("()=>wdJoin()"); g.wait_for_timeout(500)
    for _ in range(60):
        if any('Séance libre' in x for x in w('textes')): break
        g.wait_for_timeout(500)
    if w('touche','start')==1: w('touche','start')
    vite('la montre rejoint : la série déjà faite y est',lambda: fm()=='100' or fm()); vite('le chrono du téléphone est gardé',lambda: abs(w('temps')-J("()=>Math.round(liveMs()/1000)"))<=2 and w('temps')>290 or w('temps'))
    if w('phase')==5: w('touche','start')
    if w('phase')==5: w('touche','start')
    w('touche','start'); vite('série suivante validée sur la montre → téléphone',lambda: J("()=>__fait()")==fm() and fm()=='110' or [fm(),J("()=>__fait()")]); J("()=>{L.items.push(newItem('dc'));renderLive()}"); vite('exercice ajouté au téléphone → montre',lambda: len(w('noms'))==2 or w('noms')); ck('rien de perdu',fm().startswith('110'),fm())
    n=J("()=>S.sessions.length"); J("()=>finishLive()"); g.wait_for_timeout(500); J("saveLive()"); vite('séance libre terminée au téléphone → la montre s’arrête',lambda: w('phase')==7 or w('phase'),12000); g.wait_for_timeout(4000); ck('une seule séance enregistrée',J("()=>S.sessions.length")==n+1 and not J("()=>!!L"))
    ck('aucune erreur dans la page',not er,er[:3]); w('vivre',False); b.close()
finally: srv.kill()
print(f'\nDélais (serveur local) : médiane {sorted(DEL)[len(DEL)//2]:.0f} ms, maximum {max(DEL):.0f} ms\n{N[0]} réussis, {N[1]} ratés'); sys.exit(1 if N[1] else 0)
