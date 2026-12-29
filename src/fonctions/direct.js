// ===================== Séance suivie en direct : la même séance sur le téléphone et sur la montre =====================
// Chaque côté garde une « ombre » (ce que l’autre connaît) et n’envoie que les lignes changées ; même format que montre/source/Direct.mc.
//   i.j = faite|reps ou secondes|kg|ressenti|seconde depuis le début · x{i} = repos|laissé de côté · c = série en cours · r = fin du repos|durée · p = pause · z = début · T = exercices · f = terminé
// Le serveur garde la demande ouverte jusqu’à la prochaine nouveauté (/montre/{id}/dir) : pas d’attente, et presque aucune demande inutile.
let WLK = null;
const wdKg = v => v === '' || v == null || !(+v > 0) ? '' : (+v).toFixed(2);
const wdNow = () => Math.round(Date.now() / 1000) + (WLK ? WLK.off : 0);
function wdLines() {
  const O = {}, off = WLK ? WLK.off : 0, t0 = Math.round(L.start / 1000);
  L.items.forEach((it, i) => { it.sets.forEach((z, j) => { O[i + '.' + j] = [z.done ? 1 : 0, z.sec != null ? Math.max(1, Math.round(+z.sec) || 1) : Math.max(1, Math.round(+z.reps) || 10), wdKg(z.kg), z.feel || '', z.done && z.t ? Math.max(0, Math.round(z.t / 1000) - t0) : 0].join('|'); }); O['x' + i] = `${clamp(Math.round(+it.rest || 0), 0, 600)}|${it.wl ? 1 : 0}`; });
  const c = liveCur(); if (c) O.c = c.join('|'); O.r = rest && !rest.hold && rest.i != null && !L.pause ? `${Math.round(rest.end / 1000) + off}|${Math.round(rest.tot)}` : '0'; O.p = L.pause ? String(Math.round(L.pause / 1000) + off) : '0'; O.z = String(t0 + off); O.e = warmOff() ? '1' : '0'; O.k = wdHold(off); return O;
}
// chrono d’une série : « exercice|série|fin de la mise en place|fin » ; « - » = arrêté avant la fin ; « 0 » = rien
function wdHold(off) {
  if (rest && rest.h && !L.pause) { const [it, j, p, e] = rest.h, i = L.items.indexOf(it), s = Math.round(e / 1000) + off; if (i >= 0) return `${i}|${j}|${Math.round(p / 1000) + off}|${s}`; }
  const f = String((L.wom || {}).k || '').split('|').map(Number), z = f.length === 4 && L.items[f[0]] && L.items[f[0]].sets[f[1]]; return z && !z.done && f[3] > wdNow() ? '-' : '0';
}
const wdSig = () => (wdTag(), JSON.stringify(L.items.map(it => [it.wu, it.mv, it.ss ? 1 : 0, it.sets.map(z => (z.sec != null ? 't' : 'r') + (z.w || ''))])));
const wdSame = (k, a, b) => a === b || (k === 'k' && b === '0') || (k === 'r' && b === '0' && a != null && parseInt(a, 10) <= wdNow() + 1) || (k === 'z' && a != null && Math.abs(a - b) <= 2);
// chaque exercice garde une étiquette `wu` : si l’ordre change ici pendant que la montre valide, la série arrive quand même au bon exercice
// L.wo = ordre décrit par l’ombre · L.wh[v] = ordre connu de la montre à la version v
function wdTag() { const vu = new Set(); L.items.forEach(it => { if (!it.wu || vu.has(it.wu)) it.wu = (L.wn = (L.wn || 0) + 1); vu.add(it.wu); }); return L.items.map(it => it.wu); }
const wdKey = (k, from, to) => { const m = k.match(/^(x?)(\d+)(\..+)?$/); if (!m) return k; const i = to.indexOf((from || [])[m[2]]); return i < 0 ? '' : m[1] + i + (m[3] || ''); };
const wdCur = (v, from, to) => { const [i, ...q] = v.split('|'), n = to.indexOf((from || [])[i]); return n < 0 ? '' : [n, ...q].join('|'); };
function wdAlign() { const O = wdTag(), P = L.wo || O; if (O.join() !== P.join()) { const N = {}; for (const k in L.wom) { const q = wdKey(k, P, O); if (q) N[q] = L.wom[k]; } if (N.c) N.c = wdCur(N.c, P, O); if (/\|/.test(N.k || '')) N.k = wdCur(N.k, P, O) || '0'; L.wom = N; } L.wo = O; return O; }
function wdDiff() { wdAlign(); const N = wdLines(), D = {}; for (const k in N) if (!wdSame(k, L.wom[k], N[k])) D[k] = N[k]; return D; }
// ouvre la séance envoyée, vide ou déjà commencée sur la montre : les messages déjà passés la remettent à jour
function wdOpen(k) {
  const q = ((S.watch || {}).sent || []).find(x => x.k === k); if (!q) return toast('Séance introuvable sur ce téléphone'); if (L) return;
  closeSheet(); const O = JSON.parse(JSON.stringify(q.live || q.L)); delete q.live; if (!O.wom) { O.start = Date.now(); O.pause = 0; O.wc = 0; } O.wk = k; O.at = Date.now(); localStorage.setItem(LIVEKEY, JSON.stringify(O)); liveResume();
}
// copie gardée avec la séance envoyée : sert à relire le résultat si le téléphone ne suit plus, et à reprendre le suivi
function wdKeep(q, ord) { const c = JSON.parse(JSON.stringify(L)); c.items.forEach(it => it.sets.forEach(z => { z.done = false; delete z.t; delete z.feel; delete z.pr; delete z.tp; })); ['wom', 'wo', 'wc', 'wk', 'rec'].forEach(k => delete c[k]); if (ord) { c.wv = L.wv + 1; c.wh = L.wh.concat([ord]); } q.L = c; save(); }
function wdLeave() { const q = ((S.watch || {}).sent || []).find(x => x.k === L.wk); if (q) { q.live = JSON.parse(JSON.stringify(L)); save(); } wdOffer.k = L.wk; endLive(); render(); }
function wdRun() {
  wdStop(); if (!L || !L.wk || L.wx || !wtOn() || !L.items) return; const W = WLK = { k: L.wk, at: Date.now(), off: 0, ph: 0, seen: 0, fail: 0, h: 0, busy: 0, on: 1, sig: wdSig() };
  const o = wdTag(); if (!L.wom) { L.wom = wdLines(); L.wo = o; L.wv = 0; L.wh = [o]; } W.iv = setInterval(wdWatch, 250); wdLoop(W); wdUi();
}
function wdStop() { const W = WLK; if (!W) return; W.on = 0; clearInterval(W.iv); if (W.ab) W.ab.abort(); WLK = null; }
// une nouveauté locale : on coupe l’attente en cours pour l’envoyer tout de suite
function wdWatch() { const W = WLK; if (!W || !L || L.wk !== W.k) return wdStop(); wdUi(); if (W.poll && document.visibilityState === 'visible' && (wdSig() !== W.sig || Object.keys(wdDiff()).length)) { W.poll = 0; if (W.ab) W.ab.abort(); } }
async function wdLoop(W) {
  const nap = ms => new Promise(r => { W.wake = r; setTimeout(r, ms); });
  while (WLK === W && W.on) {
    if (document.visibilityState !== 'visible') { await nap(1000); continue; }
    let txt = null, V = null, ord = null; const sig = wdSig();
    if (sig !== W.sig) { const N = wdLines(), T = wtItems(L).join('~'); V = N; ord = wdAlign(); txt = `v=${L.wv + 1}\nm=${ord.map(u => L.wh[L.wv].indexOf(u)).join()}\nT=` + T + Object.entries(N).filter(([k]) => k !== 'z').map(([k, v]) => `\n${k}=${v}`).join(''); if (txt.length > 5800) { L.wx = 1; livePersist(); wdStop(); wdUi(); return wtW('Séance devenue trop longue pour la montre : termine-la sur le téléphone.'); } const q = (S.watch.sent || []).find(x => x.k === W.k); if (q) { wdKeep(q, ord); } }
    else { V = wdDiff(); const K = Object.keys(V); if (K.length) txt = K.map(k => `${k}=${V[k]}`).join('\n'); }
    const ord0 = L.wo; W.ab = new AbortController(); W.poll = txt ? 0 : 1; const lim = setTimeout(() => W.ab.abort(), 30000);
    try {
      const K = await wtKeys(S.watch.c), r = await (await srv(`/montre/${K.id}/dir`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: W.ab.signal, body: JSON.stringify({ k: W.k, w: 't', c: L.wc || 0, h: txt ? 0 : 20, ...(txt ? { d: await wtSeal(txt, K) } : {}) }) })).json();
      if (WLK !== W) return; if (!r.ok) throw new Error(r.err || 'serveur'); if (r.vieux) { wdStop(); wdUi(); return; }
      W.fail = 0; W.ph = r.ph; const o = r.t - Math.round(Date.now() / 1000); W.off = Math.abs(o) >= 2 ? o : 0;
      if (txt) { if (ord) { W.sig = sig; L.wv++; L.wh[L.wv] = ord; L.wom = { ...V }; L.wo = ord; } else Object.assign(L.wom, V); }
      const D = {}, VV = {}; if (V) for (const k in V) { const q = wdKey(k, ord0, wdAlign()); if (q) VV[q] = 1; } for (const [n, d] of r.e || []) { let t = ''; try { t = await wtOpen(d, K); } catch (e) { continue; } const mine = wdDiff(), now = L.wo; let from = L.wh[0]; t.split('\n').forEach(l => { const p = l.indexOf('='); if (p < 1) return; let k = l.slice(0, p), v = l.slice(p + 1); if (k === 'v') { from = L.wh[+v] || (ord && +v === L.wv + 1 ? ord : now); return; } k = wdKey(k, from, now); if (!k) return; if ((k === 'c' || (k === 'k' && v.includes('|'))) && !(v = wdCur(v, from, now))) return; if (k === 'h') { W.h = +v || 0; W.hT = Date.now(); return; } if (txt && n < r.me && k in VV) return; if (k in mine) { L.wom[k] = v; return; } if (k === 'z' && L.wz && !/^p=/m.test(t)) { L.wom.z = v; return; } D[k] = v; }); W.seen = 1; }
      if (WLK !== W) return; L.wc = r.c; if (Object.keys(D).length) wdApply(D); if ((r.e || []).length || txt) livePersist(); if (r.res) wtTick(1);
    } catch (e) { if (WLK !== W) return; if (e.name !== 'AbortError' || W.poll) { W.fail++; W.ph = 0; wdUi(); await nap(Math.min(15000, 1000 * W.fail)); } }
    finally { clearTimeout(lim); }
    wdUi();
  }
}
const wtW = t => toast('⌚ ' + t, 4500);
function wdApply(D) {
  const N = [], n = v => { const x = Math.round(+v); return Number.isFinite(x) ? x : 0; }; let touch = 0;
  if (D.z) { const t = (n(D.z) - WLK.off) * 1000; if (t > 1.5e12 && Math.abs(t - L.start) > 2000) { L.start = t; if (L.pause && D.p === undefined) L.pause = Math.max(L.pause, t); } }
  for (const k in D) {
    const f = String(D[k]).split('|'), m = k.match(/^(\d+)\.(\d+)$/), x = k.match(/^x(\d+)$/);
    if (m) { const it = L.items[m[1]], z = it && it.sets[m[2]]; if (!z) continue; const was = z.done, v = clamp(n(f[1]), 1, 3600); if (z.sec != null) z.sec = v; else z.reps = v; if (f[2] === '') { if (+z.kg) z.kg = ''; } else z.kg = clamp(+f[2] || 0, 0, 600); if (/^[fjd]$/.test(f[3])) z.feel = f[3]; else delete z.feel;
      z.done = f[0] === '1'; if (z.done) { z.t = L.start + n(f[4]) * 1000; if (it.tempo) z.tp = tpOn(it) ? 1 : 0; if (!was) N.push([+m[1], +m[2], z]); } else { delete z.t; delete z.tp; } touch = 1; }
    else if (x && L.items[x[1]]) { L.items[x[1]].rest = clamp(n(f[0]), 0, 600); if (f[1] === '1') L.items[x[1]].wl = 1; else delete L.items[x[1]].wl; touch = 1; }
  }
  if (D.p !== undefined) { const p = n(D.p); if (p > 0 && !L.pause) { L.pause = (p - WLK.off) * 1000; restStop(); touch = 1; } else if (!p && L.pause) { if (D.z === undefined) L.start += Date.now() - L.pause; L.pause = 0; touch = 1; } }
  N.sort((a, b) => a[2].t - b[2].t).forEach(([i, , z]) => prMark(L.items[i], z, L.items));
  if (D.c) { const [i, j] = D.c.split('|').map(Number); if (L.items[i] && L.items[i].sets[j]) { L.cur = [i, j]; touch = 1; } } else if (N.length) L.cur = null;
  const last = N.at(-1); if (last && typeof MET !== 'undefined' && MET) metStop(); if (last && rest && rest.hold) restStop();
  const ae = document.activeElement, typing = ae && ae.tagName === 'INPUT' && ae.closest('#live'); if (touch && !typing) renderLive();
  if (D.r !== undefined || N.length) { const [e, tot] = String(D.r || '0').split('|').map(Number), left = Math.round(e - wdNow()); if (left > 1 && !L.pause) { const q = last || wdLast(); if (q) { restStart(Math.max(left, tot || left), q[0], q[1]); if (rest) { rest.end = (e - WLK.off) * 1000; } } } else if (rest && !rest.hold) restStop(); }
  if (N.length) haptic(15); const c = liveCur(); if (c && touch && !typing) liveGo(c[0], c[1]);
  if (D.e === '1' && !L.warmDone) { L.warmDone = 1; wuStop(); if (rest && rest.hold && !rest.h) restStop(); if (!typing) renderLive(); }
  if (D.k !== undefined) wdChrono(D.k);
  const M = wdLines(); for (const k in D) if (k in M) L.wom[k] = k === 'k' ? D.k : M[k]; if (M.c) L.wom.c = M.c; L.wom.r = M.r; if (D.z !== undefined) L.wom.z = M.z;
}
// la montre lance ou arrête un chrono : le même, à la même heure de fin, sur le téléphone
function wdChrono(v) {
  if (v === '-') { if (rest && rest.h) { cadOff(); restStop(); } return; } const f = v.split('|').map(Number); if (f.length !== 4 || f.some(x => !Number.isFinite(x)) || L.pause) return;
  const [i, j] = f, p = (f[2] - WLK.off) * 1000, e = (f[3] - WLK.off) * 1000, it = L.items[i], z = it && it.sets[j]; if (!z || z.done || z.sec == null || e <= Date.now() || e - Date.now() > 36e5) return;
  if (rest && rest.h && rest.h[0] === it && rest.h[1] === j && Math.abs(rest.h[3] - e) < 900) return; if (typeof MET !== 'undefined' && MET) metStop(); L.cur = [i, j]; holdGo(i, j, p, e, 1);
}
function wdLast() { let b = null; L.items.forEach((it, i) => it.sets.forEach((z, j) => { if (z.done && z.t && (!b || z.t >= b[2])) b = [i, j, z.t]; })); return b; }
// séance déjà en cours (séance libre, ou commencée au téléphone) : la montre la rejoint, avec ce qui est déjà fait
async function wdJoin() {
  if (!L || L.wk || !wtCan(L)) return; const k = String(Date.now()), M = L, b = $('#wdB'), O = JSON.parse(JSON.stringify(L)); O.warm = warmOff() || L.sport === 'mobilite' ? 0 : warmPlan().min || 0; O.items.forEach(it => it.sets.forEach(z => { z.done = false; delete z.t; delete z.feel; }));
  const txt = wtPlan(O, k), n = O.items.reduce((a, it) => a + it.sets.length, 0); if (n > 90 || txt.length > 5800) return toast('Séance trop longue pour la montre : retire quelques exercices.', 4000);
  if (b) { b.disabled = true; b.textContent = 'Envoi…'; } await wtLock();
  try {
    const K = await wtKeys(S.watch.c), r = await wtApi('plan', { d: await wtSeal(txt, K) }), W = S.watch; W.v = r.v; W.care = wtCare(); W.cur = k; W.sentAt = Date.now(); if (L !== M) { save(); return; }
    const o = wdTag(), cle = M.items.map(it => it.wu); O.items.forEach((it, i) => { it.wu = cle[i]; }); let om; L = O; try { om = wdLines(); } finally { L = M; } Object.assign(M, { wk: k, wc: 0, wo: o, wv: 0, wh: [o], wom: om, wz: 1 }); Object.assign(O, { wv: 0, wh: [o] });
    W.sent = (W.sent || []).concat({ k, L: O }).slice(-6); save(); livePersist(); renderLive(); wdRun(); wtTick(1); haptic([15, 40, 15]); toast('⌚ Ouvre Bogatyr sur ta montre et appuie sur START', 4500);
  } catch (e) { if (b) { b.disabled = false; b.textContent = '⌚ Continuer sur ma montre'; } toast('⚠️ ' + (e instanceof TypeError ? 'Pas de réseau : la séance n’est pas partie.' : e.message), 4500); }
  finally { WT_BUSY = 0; }
}
// état de la liaison, sous le nom de la séance
const wdTxt = () => { const W = WLK; return !W ? ['off', 'Suivi en direct arrêté'] : W.fail > 1 ? ['off', 'Pas de réseau : la montre continue seule'] : !W.seen && !L.wc ? ['wait', Date.now() - W.at < 12e4 ? 'Appuie sur START sur ta montre' : 'Rien reçu : la montre a-t-elle la dernière version ?'] : W.ph ? ['on', `En direct avec ta montre${W.h && Date.now() - W.hT < 15000 ? ` · ${W.h} bpm` : ''}`] : ['wait', 'Montre silencieuse : elle continue seule']; };
const wdPill = () => { if (!L || L.tplMode) return ''; if (!L.wk) return wtCan(L) && L.items.every(it => it.sets.length) ? `<button class="btn sm w" style="margin-top:8px" id="wdB" onclick="wdJoin()">⌚ Continuer sur ma montre</button>` : ''; const [k, t] = wdTxt(); return `<div class="wd-p ${k}" id="wdP" role="status"><i></i><span>${esc(t)}</span></div>`; };
function wdUi() { const e = $('#wdP'); if (!e || !L) return; const [k, t] = wdTxt(); e.className = 'wd-p ' + k; const s = e.querySelector('span'); if (s.textContent !== t) s.textContent = t; }
// « Terminer » sur le téléphone : la montre s’arrête et envoie son pouls, ajouté à la séance déjà enregistrée
async function wdFin(k, started) {
  const W = S.watch; if (!W) return; if (W.cur === k) W.cur = ''; save();
  for (let i = 0; i < 4; i++) { try { const K = await wtKeys(W.c); if (started) await wtApi('dir', { k, w: 't', c: 0, h: 0, d: await wtSeal('f=1', K) }); await wtLock(); try { if (W.cur) return; const r = await wtApi('plan', { d: await wtSeal(wtHead(''), K) }); /* une nouvelle séance déjà envoyée n’est pas effacée */ W.v = r.v; W.care = wtCare(); } finally { WT_BUSY = 0; } save(); W.sentAt = Date.now(); wtTick(1); return; } catch (e) { await new Promise(r => setTimeout(r, 3000 * (i + 1))); } }
}
// la montre a commencé et le téléphone ne suit pas encore : on le propose une fois
function wdOffer(k) { if (!k || L || (S.watch || {}).cur !== k || wdOffer.k === k || !wtFree()) return; wdOffer.k = k; toastAction('⌚ Séance en cours sur ta montre', 'Suivre', () => wdOpen(k), 9000); }
