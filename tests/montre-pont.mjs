// Montre simulée pilotée ligne par ligne (JSON) par e2e_montre.py, reliée au serveur local
import { montre } from './montre-sim.mjs'; import readline from 'node:readline';
const O = process.argv[2]; let w = montre();
const net = async (u, b) => { const r = await fetch(u.replace(/^https:\/\/[^/]+/, O), { method: 'POST', body: b, headers: { 'Content-Type': 'application/json' } }); return [r.status, await r.json()]; };
// en direct : la montre vit à la vraie heure et ses demandes partent toutes seules
let vie = 0, dec = 0; // dec : avance prise par les sauts de temps demandés
 const pompe = () => { w.annules(); while (w.D.req.length) w.une(net).then(() => w.annules()); };
const C = { vivre: b => { clearInterval(vie); if (!b) return; w.D.t = Math.floor(Date.now() / 1000); dec = 0; vie = setInterval(() => { const d = Math.floor(Date.now() / 1000) + dec - w.D.t; if (d > 0) w.avancer(d); pompe(); }, 20); }, direct: () => { const d = w.app.direct; return [d.actif, d.ph, d.c, d.tenue]; }, ou: () => [w.M.Seance.i, w.M.Seance.j], reste: () => w.app.reste(), pause: () => w.M.Seance.pause > 0, horsligne: () => !w.D.reseau, chrono: () => [w.app.phase, w.app.finC, w.D.t], temps: () => w.M.Seance.temps(), rallumer: () => { const st = w.eteindre(), t = w.D.t; w = montre({ stock: st, t }); return w.app.phase; },
  code: () => w.M.Lien.code, textes: () => w.textes(), phase: () => w.app.phase, touche: k => { w.touche(k); return w.app.phase; }, choisir: l => w.choisir(l), avancer: n => { dec += n; w.avancer(n); }, net: () => w.reseau(net), coupe: b => { w.D.reseau = !b; }, series: () => w.M.Seance.X.map(x => [x[0], x[12].map(z => [z[1], z[2] && z[2].v, z[5], z[6]])]), noms: () => w.M.Seance.X.map(x => x[0]),
  courir: n => { let i = 0; w.D.info.speed = 3; w.avancer(n, () => { i++; w.D.info.distance += 3; w.D.gps = [48.85 + i * 2.7e-5, 2.35]; w.D.gpsQ = 4; }); }, gps: () => { w.D.gps = [48.85, 2.35]; w.D.gpsQ = 4; } };
for await (const l of readline.createInterface({ input: process.stdin })) { let r; try { const [f, ...a] = JSON.parse(l); r = { ok: (await C[f](...a)) ?? null }; } catch (e) { r = { err: String(e.message || e) }; } console.log(JSON.stringify(r)); }
