import sys, os, hashlib
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import asyncio, http.server, threading, functools, json
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8950),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
SETUP = {
 'nouveau': "S.landSeen=1;",
 'confirme': """S.landSeen=1;S.health={done:today(),conds:{},items:[]};S.profile.prenom='Alex';S.tests=[{level:3,date:today()}];const D=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
   for(let i=0;i<120;i++){const sp=['course','muscu','velo','muscu','ergo','natation'][i%6];S.sessions.push({id:'a'+i,date:D(i),ts:Date.now()-i*864e5,sport:sp,nom:'S'+i,dur:40+i%30,rpe:6+i%4,dist:sp==='course'?8:sp==='velo'?35:sp==='natation'?1500:undefined,items:sp==='muscu'?[{mv:'dc',target:8,sets:[1,2,3].map(()=>({kg:70,reps:8,done:true}))},{mv:'squat',target:5,sets:[1,2,3].map(()=>({kg:110,reps:5,done:true}))}]:undefined})}
   S.prog={id:'force',start:D(20),done:[]};""",
 'blesse': """S.landSeen=1;S.health={done:today(),conds:{hypertension:true},items:[{id:'x',zone:'genou',type:'ligament',inj:'lca',date:today().slice(0,7),status:'reeduc'},{id:'y',zone:'dos',type:'hernie',inj:'hernie',date:'2026-06',status:'gene'}]};S.prog={id:'10k',start:today(),done:[]};""",
}
VIEWS = [("home",{}),("programmes",{'t':'go'}),("programmes",{'t':'prog'}),("programmes",{'t':'tools'}),("sports",{'t':'apercu'}),("sports",{'t':'histo'}),("sports",{'t':'corps'}),("sports",{'t':'amis'}),("profil",{}),("lib",{}),("wods",{}),("charges",{}),("sport",{'sp':'course'}),("sport",{'sp':'muscu'})]
SHEETS = ["plusMenu()","searchSheet()","whereSheet()","pbOpen()","guideSheet()","abdosSheet()","bilansSheet()","logForm()","dayPlanSheet()","startPicker()","customProgSheet()","rehSheet()","nutritionSheet()","readyForm()","painForm()","mesStart()","knownStats()","tmodHub()","openProg('force')","openProg('pb')||0","openMv('squat')","privacySheet()","installApp()","gpsSheet()","ivSheet()","plateCalc()","quickTimer()"]

# Instantané de chaque écran et fenêtre (texte + structure), heure et hasard figés : sert à vérifier qu’un ménage du code ne change rien à l’écran.
# Usage : python3 tests/snapshot.py save  |  python3 tests/snapshot.py check
FIX = "Math.random=(()=>{let x=42;return()=>(x=(x*16807)%2147483647)/2147483647})();"
async def main():
  mode = sys.argv[1] if len(sys.argv) > 1 else 'check'; out = {}
  async with async_playwright() as p:
    b = await p.chromium.launch()
    for who, js in SETUP.items():
      pg = await b.new_page(viewport={'width': 390, 'height': 800}, reduced_motion='reduce'); errs = []
      pg.on('pageerror', lambda e, errs=errs: errs.append(str(e)[:160])); pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
      await pg.clock.set_fixed_time(1765450800)  # Date figée au 11/12/2025 12:00 (les minuteurs tournent normalement)
      await pg.add_init_script("localStorage.setItem('mouche_intro','1');" + FIX)
      await pg.goto(f'http://127.0.0.1:8950/index.html'); await pg.wait_for_timeout(2500)
      await pg.evaluate("document.querySelectorAll('#land,#igate,#onb,.bog-splash').forEach(e=>e.remove());" + js + "save();")
      for v, pr in VIEWS:
        await pg.evaluate(f"try{{closeSheet()}}catch(e){{}};go('{v}',{json.dumps(pr)})"); await pg.wait_for_timeout(400)
        out[f"{who}|{v}|{json.dumps(pr)}"] = await pg.evaluate(SNAP.replace('@SEL@', '#view'))
      for sh in SHEETS:
        try:
          await pg.evaluate(f"try{{closeSheet()}}catch(e){{}};{sh}"); await pg.wait_for_timeout(350)
          out[f"{who}|{sh}"] = await pg.evaluate(SNAP.replace('@SEL@', '.sheet,#guide'))
        except Exception as e: out[f"{who}|{sh}"] = 'EXC ' + str(e)[:80]
      out[f"{who}|errors"] = errs
      await pg.close()
    await b.close()
  f = os.path.join(ROOT, 'tests', 'snapshot.json')
  if mode == 'save': json.dump(out, open(f, 'w'), ensure_ascii=False, indent=0); print('instantané enregistré :', len(out), 'écrans')
  else:
    ref = json.load(open(f)); diff = [k for k in ref if ref.get(k) != out.get(k)] + [k for k in out if k not in ref]
    for k in diff[:15]:
      a, c = ref.get(k), out.get(k); print('≠', k)
      if isinstance(a, dict) and isinstance(c, dict):
        for kk in a:
          if a[kk] != c.get(kk):
            x, y = str(a[kk]), str(c.get(kk)); i = next((j for j in range(min(len(x), len(y))) if x[j] != y[j]), min(len(x), len(y)))
            print('    ', kk, ': …' + x[max(0, i - 60):i + 120], '\n   → …' + y[max(0, i - 60):i + 120])
    print('IDENTIQUE' if not diff else f'{len(diff)} écran(s) différent(s) sur {len(ref)}')
SNAP = """(()=>{const s=document.querySelector('@SEL@');if(!s)return null;
  const cls=[...s.querySelectorAll('*')].map(e=>e.tagName+'.'+(typeof e.className==='string'?e.className:'')).join('|');
  return {txt:s.innerText.replace(/\\s+/g,' ').trim(), n:s.querySelectorAll('*').length, btn:s.querySelectorAll('button,[onclick]').length, cls:cls.length+':'+[...cls].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,0)}})()"""
asyncio.run(main())
