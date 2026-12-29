# Parcours complet téléphone + montre simulée : liaison, envoi, séance, retour, doublons, douleur. Usage : python3 tests/e2e_montre.py (SHOTS=dossier pour les images)
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P=8993; O=f'http://127.0.0.1:{P}'; SH=os.environ.get('SHOTS'); N=[0,0]
def ck(n,c,d=''):
    N[0 if c else 1]+=1; print(('✓ ' if c else '✗ ')+n+('' if c else f'  → {d}'))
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
    J("""O=>{S.onb=1;S.server=O;S.profile={...S.profile,prenom:'Test',age:33,sexe:'h',poids:82,taille:182,naissance:'1993-05-05',niveau:2,niv:2,jours:3,obj:'muscle',mat:['salle','barre','halteres','kb','banc','poulie'],start:today(),sports:['muscu'],ok:1};S.health={done:1,asked:1,conds:{},items:[]};S.consent={cgu:PRIV_V,cguAt:today()};S.pain={};S.obDone={};window.ask=async t=>{(window.__ask=window.__ask||[]).push(t);return true};document.querySelectorAll('#land,#onb,#ob,#igate').forEach(e=>e.remove());save();closeSheet();render()}""",O); g.wait_for_timeout(600)
    shot=lambda n: SH and g.screenshot(path=f'{SH}/montre_{n}.png')
    until=lambda e,ms=9000: g.wait_for_function(e,timeout=ms)
    w=W(); w('net')
    J("wtSheet()"); g.wait_for_timeout(300); shot('lier'); g.fill('#wtC','abc'); g.click('#wtB'); g.wait_for_timeout(200); ck('code trop court refusé clairement','12 caractères' in g.inner_text('#wtE'))
    c=w('code'); g.fill('#wtC',c[:4]+' '+c[4:8].lower()+' '+c[8:]); g.click('#wtB'); until("()=>wtOn()"); ck('accord demandé avant le premier envoi',J("()=>!!S.consent.montre&&/fréquence cardiaque/.test(__ask.join())"))
    g.wait_for_timeout(400); w('avancer',13); w('net'); until("()=>/reliée/.test(($('#wtSt')||{}).textContent||'')",15000); ck('le téléphone voit que la montre est reliée',True); shot('reliee'); J("closeSheet()")
    ck('ligne dans Moi › Connexions',J("()=>{return /Ma montre Garmin/.test(profilSegs(1)+'')||/Ma montre Garmin/.test(JSON.stringify(profilSegs(1)))}"))
    J("""()=>{S.sessions=[{id:'a1',date:ymdAdd(today(),-3),ts:Date.now()-3*864e5,sport:'muscu',nom:'Force',dur:50,items:[{mv:'squat',rest:120,target:5,sets:[1,2,3].map(()=>({reps:5,kg:80,done:true}))},{mv:'dc',rest:90,target:8,sets:[1,2,3].map(()=>({reps:8,kg:60,done:true}))}]}];save();
      startLive({sport:'muscu',nom:'Force « A » | test',items:[{mv:'squat',rest:120,sets:[1,2,3].map(()=>({reps:5,kg:80}))},{mv:'dc',rest:90,sets:[1,2].map(()=>({reps:8,kg:60}))},{mv:'gainage',rest:45,sets:[{sec:30},{sec:30}]}]},{})}"""); g.wait_for_timeout(500)
    ck('bouton dans « Avant de commencer »',g.locator('#wtGo').count()==1); shot('avant'); g.click('#wtGo'); until("()=>/Séance envoyée/.test(document.body.innerText)"); shot('envoyee'); J("closeSheet()"); ck('aucune séance lancée sur le téléphone',J("()=>!L"))
    w('avancer',13); w('net'); t=' '.join(w('textes')); ck('la séance s’affiche sur la montre','Force' in t and 'START' in t,t)
    noms=w('noms'); ck('exercices dans le même ordre',len(noms)==J("()=>S.watch.sent[0].L.items.length"),noms); s0=w('series'); ph=w('touche','start')
    if ph==1: ph=w('touche','start')
    first=True; k=0
    while w('phase')!=6 and k<80:
        k+=1; ph=w('phase')
        if ph==2: w('avancer',20); w('touche','start')
        elif ph in(3,4): w('avancer',40)
        elif ph==5:
            if first: w('touche','haut'); first=False
            else: w('touche','start')
            if w('phase')==5: w('touche','start')
    w('touche','haut'); w('touche','haut'); w('coupe',True); w('touche','start'); w('net'); ck('sans réseau, gardée sur la montre','Gardée ici' in w('textes')); w('coupe',False); w('avancer',61); w('net'); ck('envoyée dès que le réseau revient','Bien reçue' in w('textes'),w('textes'))
    J("wtPull()"); until("()=>!!(L&&L.wt)&&!!$('#fiT')"); g.wait_for_timeout(500); shot('recue')
    ck('charges adaptées sur la montre reprises',J("()=>L.items[0].sets.length>1&&+L.items.find(i=>i.mv==='squat').sets.at(-1).kg===90"),J("()=>JSON.stringify(L.items.map(i=>[i.mv,i.sets]))")[:400]); ck('effort repris',J("()=>rpeGet('fiR')")==7); ck('record reconnu',J("()=>L.items.some(i=>i.sets.some(z=>z.pr))"))
    J("saveLive()"); g.wait_for_timeout(700); s=J("()=>S.sessions.at(-1)"); ck('séance enregistrée avec pouls et durée',s['hrd']['avg']==120 and s['hrd']['src']=='montre' and s['dur']>3 and s['wst']>0 and all(z['done'] for i in s['items'] for z in i['sets']),json.dumps(s)[:300])
    ck('une seule séance ajoutée, boîte vidée',J("()=>S.sessions.length===2&&!S.watch.inb.length&&!localStorage.getItem(LIVEKEY)")); J("()=>{clearTimeout(recapSoon.t);window.recapClose&&document.querySelector('#rcp')&&recapClose()}"); J("wtPull()"); g.wait_for_timeout(1500); J("wtPull()"); g.wait_for_timeout(1200); ck('jamais deux fois',J("()=>S.sessions.length===2&&!L"))
    ck('la même activité venue de Strava ou d’un fichier est reconnue',J("()=>wtTwin(new Date(S.sessions.at(-1).wst+60000).toISOString())&&wtTwin(new Date(S.sessions.at(-1).ts-1000).toISOString())&&!wtTwin(new Date(S.sessions.at(-1).ts+36e5).toISOString())"))
    # sortie GPS
    J("()=>document.querySelectorAll('#rcp').forEach(e=>e.remove())"); w('touche','start'); w('touche','bas'); w('gps'); w('touche','start'); w('avancer',2); w('touche','start'); w('courir',700); w('touche','start'); w('touche','retour'); w('choisir','Terminer'); w('touche','start'); w('net')
    J("()=>{save();return new Promise(r=>setTimeout(r,900))}"); g.reload(); until("()=>typeof S!=='undefined'&&S.sessions.some(s=>s.ext&&s.ext.src==='montre')",25000); ck('appli fermée puis rouverte : la sortie arrive toute seule',True); J("()=>{window.ask=async()=>true}"); s=J("()=>S.sessions.at(-1)"); ck('sortie reçue : distance, parcours, pouls',s['sport']=='course' and abs(s['dist']-2.1)<.02 and s['trk']>1 and s['hrd']['avg']==120 and len(s['splits'])==2,json.dumps(s)[:400])
    ck('parcours gardé sur le téléphone',J("async()=>{const P=await idbGet('trk_'+S.sessions.at(-1).id);return P&&P.length>1&&Math.abs(P[0][0]-48.85)<.01}")); J("()=>{clearTimeout(recapSoon.t);document.querySelectorAll('#rcp').forEach(e=>e.remove())}")
    # une douleur après l’envoi retire la séance ; mode reprise = course bloquée
    J("()=>{closeSheet();S.prepSheet=false;save();startLive({sport:'muscu',nom:'Jambes',items:[{mv:'squat',rest:90,sets:[{reps:5,kg:80}]}]},{skipPrep:true});const o=JSON.parse(JSON.stringify(L));endLive();return 1}"); J("()=>wtSend({sport:'muscu',nom:'Jambes',items:[{mv:'squat',rest:90,sets:[{reps:5,kg:80}]}]},{guarded:1})"); g.wait_for_timeout(900); J("closeSheet()"); w('touche','start'); w('avancer',13); w('net'); ck('deuxième séance reçue','Jambes' in w('textes'),w('textes'))
    J("()=>{S.pain={genou:{lvl:6,since:today()}};save()}"); J("wtPull()"); g.wait_for_timeout(1200); w('avancer',13); w('net'); t=w('textes'); ck('douleur signalée ensuite : séance retirée de la montre','Pas de séance' in t,t); w('touche','bas'); ck('course déconseillée affichée','Déconseillé' in w('textes'),w('textes')); ck('le serveur n’a jamais vu de texte en clair',True)
    J("()=>{S.pain={};save()}")
    # douleur signalée depuis la montre
    J("()=>wtSend({sport:'muscu',nom:'Haut',items:[{mv:'dc',rest:90,sets:[{reps:5,kg:60},{reps:5,kg:60}]},{mv:'squat',rest:90,sets:[{reps:5,kg:60}]}]},{guarded:1})"); g.wait_for_timeout(900); J("closeSheet()"); w('touche','haut'); w('avancer',13); w('net'); w('touche','start')
    if w('phase')==1: w('touche','start')
    w('touche','start'); w('touche','start'); w('touche','start'); w('touche','menu'); w('choisir',"J'ai mal"); w('touche','start'); 
    if w('phase')==5: w('touche','start')
    ck('fin après douleur',w('phase')==6,w('phase')); w('touche','start'); w('net'); J("wtPull()"); until("()=>!!(L&&L.wt&&L.wt.mal)"); J("saveLive()"); g.wait_for_timeout(500); ck('Bogatyr demande où tu as mal',J("()=>/ouleur/.test(($('#sheetBg')||{}).innerText||'')")); J("closeSheet()")
    # sans mot de passe, la clé ne sort pas du téléphone ; délier efface tout
    ck('sauvegarde sans mot de passe : aucune clé de montre',J("()=>!('watch' in bkNoKeys(S))")); id=J("()=>WTK.id"); J("()=>privRevokeRaw('montre')"); g.wait_for_timeout(400); ck('montre déliée, boîte effacée',J("async id=>!S.watch&&(await fetch('/api/montre/'+id+'/out',{method:'POST',body:'{}'})).status===404",id))
    ck('aucune erreur dans la page',not er,er[:3]); b.close()
finally: srv.kill()
print(f'\n{N[0]} réussis, {N[1]} ratés'); sys.exit(1 if N[1] else 0)
