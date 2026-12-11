# Mesures de vitesse (profil lourd : 600 séances) : chargement, affichage des onglets, enregistrement.
import asyncio, http.server, threading, functools, os, json
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8960), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
HEAVY = """S.landSeen=1;S.sessions=[];const D=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
for(let i=0;i<600;i++){const sp=['muscu','course','muscu','velo','muscu','natation'][i%6];S.sessions.push({id:'p'+i,date:D(Math.floor(i/1.6)),sport:sp,nom:'S'+i,dur:45,rpe:7,dist:sp==='course'?8:sp==='velo'?30:sp==='natation'?1500:undefined,
items:sp==='muscu'?['dc','squat','sdt','tractions','rowb','dm'].map((mv,k)=>({mv,sets:[1,2,3,4].map(()=>({kg:40+k*10+i%10,reps:8,done:true}))})):undefined})} save();"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 390, 'height': 800}, reduced_motion='reduce')
    await pg.add_init_script("localStorage.setItem('mouche_intro','1')")
    await pg.goto('http://127.0.0.1:8960/index.html'); await pg.wait_for_timeout(2000)
    await pg.evaluate("document.querySelectorAll('#land,#igate,#onb,.bog-splash').forEach(e=>e.remove());" + HEAVY)
    res = {}
    for k in range(3):  # rechargement avec les 600 séances
      await pg.reload(); await pg.wait_for_function("typeof S!=='undefined' && document.querySelector('#view') && document.querySelector('#view').children.length>0", timeout=20000)
      t = await pg.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd|0"); res.setdefault('chargement (ms)', []).append(t)
    await pg.evaluate("document.querySelectorAll('#land,#igate,#onb,.bog-splash,.sheet,.sheet-bg').forEach(e=>e.remove())")
    for v, pr in [('home', {}), ('programmes', {'t': 'go'}), ('sports', {'t': 'apercu'}), ('sports', {'t': 'histo'}), ('profil', {}), ('sport', {'sp': 'muscu'})]:
      ms = await pg.evaluate(f"(()=>{{const R=[];for(let i=0;i<5;i++){{const t=performance.now();go('{v}',{json.dumps(pr)});R.push(performance.now()-t)}}R.sort((a,b)=>a-b);return Math.round(R[2])}})()")
      res[f'affichage {v} {pr.get("t", pr.get("sp", ""))}'.strip() + ' (ms)'] = ms
    res["données sauvegardées (Ko)"] = await pg.evaluate("Math.round(JSON.stringify(S).length/1024)")
    res["enregistrement (ms)"] = await pg.evaluate("(()=>{const R=[];for(let i=0;i<5;i++){const t=performance.now();saveNow();R.push(performance.now()-t)}R.sort((a,b)=>a-b);return Math.round(R[2]*10)/10})()")
    res['taille index.html (Ko)'] = os.path.getsize(os.path.join(ROOT, 'index.html')) // 1024
    for k, v in res.items(): print(f'{k:32} {v}')
    await b.close()
asyncio.run(main())
