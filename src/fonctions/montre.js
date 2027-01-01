// ===================== Montre Garmin : envoyer une séance, recevoir le résultat =====================
// L’appli de la montre est dans montre/. Le code affiché par la montre donne l’adresse de la boîte et les clés (wtKeys) : le serveur ne voit que du texte chiffré.
// S.watch = { c: code, sent: [séances envoyées], inb: [résultats reçus, à ouvrir], ack: [clés à effacer du serveur], got: [déjà vus], at, vu, pris, v }
const WT_ABC = /^[A-HJ-NP-Z2-9]{12}$/, WTK = {}; let WT_T = 0, WT_BUSY = 0, WT_FORCE = 0;
const wtOn = () => !!(S.watch && S.watch.c);
const wtHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function wtKeys(c) {
  if (WTK.c === c) return WTK; const e = new TextEncoder(), sha = async (a, b) => { const x = new Uint8Array(a.length + b.length); x.set(a); x.set(b, a.length); return new Uint8Array(await crypto.subtle.digest('SHA-256', x)); };
  const cb = e.encode(c); let h = await sha(e.encode('bogatyr-montre'), cb); for (let i = 0; i < 400; i++) h = await sha(h, cb);
  const id = wtHex(await sha(h, e.encode('id'))).slice(0, 32), kc = await crypto.subtle.importKey('raw', await sha(h, e.encode('enc')), 'AES-CBC', false, ['encrypt', 'decrypt']), km = await crypto.subtle.importKey('raw', await sha(h, e.encode('mac')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return Object.assign(WTK, { c, id, kc, km });
}
async function wtSeal(txt, K) {
  const iv = crypto.getRandomValues(new Uint8Array(16)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, K.kc, new TextEncoder().encode(txt))), b = new Uint8Array(16 + d.length); b.set(iv); b.set(d, 16);
  const m = new Uint8Array(await crypto.subtle.sign('HMAC', K.km, b)), r = new Uint8Array(b.length + 32); r.set(b); r.set(m, b.length); return b64e(r);
}
async function wtOpen(s, K) {
  const r = b64d(s), n = r.length - 32; if (n < 32 || !await crypto.subtle.verify('HMAC', K.km, r.slice(n), r.slice(0, n))) throw new Error('Message de la montre illisible');
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: r.slice(0, 16) }, K.kc, r.slice(16, n)));
}
// la montre n’a ni emoji ni guillemets typographiques, et « | » sépare les champs
const wtTxt = (t, n) => String(t || '').replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/×/g, 'x').replace(/[^ -{}àâäçéèêëîïôöùûüœÀÂÇÉÈÊËÎÏÔÙÛŒ°²]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const wtRisks = () => ['course', 'velo', 'marche'].map(k => sportRisk(k) ? (repOn() ? 2 : 1) : 0);
const wtCare = () => JSON.stringify([careZones(), wtRisks()]);
const wtHead = k => { const r = wtRisks(); return ['B', 1, k, Math.floor(Date.now() / 1000), hrMax(), r[0], '', r[1], r[2], ''].join('|'); };
function wtNote(it) { return wtTxt(it.test ? 'Maximum de reps' : it.amrap ? 'Dernière : maximum' : it.tempo && tpOn(it) ? 'Tempo ' + (tempoCode(it.tempo) || '') : it.iso ? 'Isométrie' : '', 22); }
const wtPlan = (O, k) => [wtHead(k), ['S', wtTxt(O.nom, 40) || 'Séance', wtMin(O), O.warm || 0, S.prepSec ?? 5].join('|'), ...wtItems(O)].join('\n');
function wtItems(O) {
  const L0 = [];
  O.items.forEach(it => {
    const m = mvById(it.mv) || {}, bw = O.sport === 'muscu' && (m.mat === 'Aucun' || (/^aucun/i.test(m.mat || '') && noWeights())) && !it.lest && !it.sets.some(z => +z.kg > 0), hasKg = O.sport === 'muscu' && !bw, kg0 = Math.max(0, ...it.sets.map(z => +z.kg || 0)), e = loadEq(it.mv, kg0);
    L0.push(['E', wtTxt(mvName(it), 44) || 'Exercice', clamp(Math.round(+it.rest || 0), 0, 600), it.ss ? 1 : 0, hasKg ? 1 : 0, e === 'kb' ? 2 : e === 'db' ? 1 : 0, BIG.includes(it.mv) || isPoly(m) ? 1 : 0, wtTxt(repSide(it.mv), 8), it.rir ?? '', +it.target || 0, wtNote(it), it.soin ? 1 : 0, hasKg && /haltère/i.test(kgUnit(m)) ? 'kg/halt.' : 'kg'].join('|'));
    it.sets.forEach(z => L0.push(['s', z.sec != null ? 1 : 0, z.sec != null ? clamp(+z.sec || 30, 5, 3600) : clamp(+z.reps || 10, 1, 500), hasKg && +z.kg ? +z.kg : '', z.w || '', it.rv && z.r != null ? +z.r : ''].join('|')));
  });
  return L0;
}
const wtMin = O => Math.round(sessMin(O));
async function wtApi(q, body, c = S.watch && S.watch.c) { const K = await wtKeys(c); return api(`/montre/${K.id}/${q}`, body); }

// ---------- lier la montre ----------
function wtSheet() {
  const W = S.watch || {};
  if (!wtOn()) return sheet(`<h2>⌚ Ma montre Garmin</h2><p class="small" style="line-height:1.5">Fais ta séance depuis ta montre : exercices, charges, repos, pouls. Tout revient ici à la fin.</p>
    <ol class="how small"><li>Installe l’appli Bogatyr sur ta montre et ouvre-la.</li><li>Recopie ici le code de 12 caractères qu’elle affiche.</li></ol>
    <label class="f">Code de la montre<input class="in" id="wtC" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16" placeholder="ABCD EFGH JKLM" style="text-transform:uppercase;letter-spacing:.08em;font-size:20px"></label><div id="wtE"></div>
    <button class="btn pri w" style="margin-top:10px" id="wtB" onclick="wtPair()">Relier ma montre</button>
    <p class="mu tiny" style="margin-top:8px;line-height:1.5">Fenix 6 pour l’instant. Garmin Connect doit être installé sur ce téléphone : c’est lui qui transmet.</p>`);
  sheet(`<h2>⌚ Ma montre Garmin</h2><div class="card"><b id="wtSt">${W.vu ? '✅ Montre reliée' : '⏳ J’attends la montre'}</b><div class="mu small" id="wtSd" style="margin-top:4px;line-height:1.5">${wtState()}</div></div>
    <p class="small" style="line-height:1.5">Pour l’utiliser : lance une séance, puis touche <b>« Faire sur ma montre »</b>.</p>
    <button class="btn w" onclick="wtPull(1)">Chercher un résultat</button><button class="btn ghost w" style="margin-top:8px" onclick="wtOff()">Délier la montre</button>`);
  wtWait();
}
const wtState = () => { const W = S.watch || {}; return W.vu ? `Dernier contact : ${new Date(W.vu).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Laisse l’appli ouverte sur la montre, près du téléphone : elle se relie toute seule en quelques secondes.'; };
function wtWait(n = 0) { clearTimeout(wtWait.t); if (!$('#wtSt') || n > 60) return; wtWait.t = setTimeout(async () => { await wtPull(); if (!$('#wtSt')) return; const W = S.watch || {}; $('#wtSd').textContent = wtState(); if (W.vu) { $('#wtSt').textContent = '✅ Montre reliée'; return; } wtWait(n + 1); }, 3000); }
async function wtPair() {
  const c = ($('#wtC').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), er = t => { $('#wtE').innerHTML = `<div class="tip" role="alert" style="border-color:rgba(244,63,94,.6);margin:8px 0 0">⚠️ ${esc(t)}</div>`; };
  if (c.length !== 12) return er('Le code fait 12 caractères.'); if (!WT_ABC.test(c)) return er('Le code ne contient jamais 0, 1, I ni O : vérifie ces caractères.');
  if (!SRV()) return er('Services en ligne coupés : réactive-les dans Moi › Données.'); if (!await consentOk('montre')) return;
  const b = $('#wtB'); if (b) { b.disabled = true; b.textContent = 'Liaison…'; }
  try { const K = await wtKeys(c), r = await api(`/montre/${K.id}/plan`, { d: await wtSeal(wtHead(''), K) }); S.watch = { c, sent: [], inb: [], ack: [], got: [], v: r.v, care: wtCare() }; save(); haptic(15); wtSheet(); render(); }
  catch (e) { if (b) { b.disabled = false; b.textContent = 'Relier ma montre'; } if ($('#wtE')) er(e instanceof TypeError ? 'Pas de réseau : réessaie quand tu es connecté.' : e.message); else toast('⚠️ ' + e.message, 4000); }
}
async function wtOff() { if (!await ask('Délier la montre ? Ce qu’elle n’a pas encore envoyé ne pourra plus arriver ici.', { ok: 'Délier' })) return; const ok = await privRevokeRaw('montre'); save(); closeSheet(); render(); toast(ok ? 'Montre déliée' : '⚠️ Serveur injoignable : la montre reste reliée. Réessaie avec du réseau.', 4500); }

// ---------- envoyer ----------
const wtCan = s => wtOn() && s && s.items && s.items.length && s.items.length <= 20;
const wtBtn = s => wtCan(s) ? `<button class="btn w" style="margin-top:8px" id="wtGo" onclick="wtSend(PREP.sess,PREP.opt)">⌚ Faire sur ma montre</button>` : '';
function wtApercu() { closeSheet(); WT_FORCE = 1; startAdapted(); WT_FORCE = 0; }
// un seul échange à la fois : sinon le contrôle de la douleur pourrait effacer la séance qui part
async function wtLock() { for (let i = 0; WT_BUSY && i < 200; i++) await new Promise(r => setTimeout(r, 100)); WT_BUSY = 1; }
async function wtSend(sess, opt) {
  if (!wtOn()) return wtSheet(); const O = liveObj(sess, opt), k = String(Date.now()), txt = wtPlan(O, k), b = $('#wtGo'), n = O.items.reduce((a, it) => a + it.sets.length, 0);
  if (n > 90 || txt.length > 7000) return toast('Séance trop longue pour la montre : retire quelques exercices.', 4000);
  if (b) { b.disabled = true; b.textContent = 'Envoi…'; }
  await wtLock();
  try {
    const K = await wtKeys(S.watch.c), r = await wtApi('plan', { d: await wtSeal(txt, K) }), W = S.watch; W.v = r.v; W.care = wtCare(); W.cur = k; W.sentAt = Date.now(); W.sent = (W.sent || []).concat({ k, L: O }).slice(-6); save(); haptic([15, 40, 15]);
    sheet(`<h2>⌚ Séance envoyée</h2><p class="small" style="line-height:1.55"><b>${esc(O.nom || 'Ta séance')}</b> t’attend. Ouvre Bogatyr sur ta montre et appuie sur <b>START</b>. </p><button class="btn pri w" onclick="wdOpen('${k}')">Suivre aussi sur le téléphone</button><p class="mu small" style="line-height:1.5;margin:6px 2px 12px">Même séance des deux côtés : tu valides où tu veux. Fiches d’exercices, métronome et analyse vidéo restent sur le téléphone.</p><button class="btn w" onclick="closeSheet()">Ranger mon téléphone</button>`); wtTick(1);
  } catch (e) { if (b) { b.disabled = false; b.textContent = '⌚ Faire sur ma montre'; } toast('⚠️ ' + (e instanceof TypeError ? 'Pas de réseau : la séance n’est pas partie.' : e.message), 4500); }
  finally { WT_BUSY = 0; }
}
// une douleur ou une blessure a changé depuis l’envoi : la séance préparée n’est plus sûre, on la retire de la montre
async function wtCareCheck() {
  const W = S.watch; if (!W || !W.care || W.care === wtCare() || (L && L.wk && L.wk === W.cur)) return; const had = W.cur && !(W.got || []).includes(W.cur);
  try { const K = await wtKeys(W.c), c = wtCare(), r = await wtApi('plan', { d: await wtSeal(wtHead(''), K) }); W.v = r.v; W.care = c; W.cur = ''; save(); if (had) toast('⌚ Ta douleur a changé : la séance préparée est retirée de ta montre. Renvoie-la, elle sera adaptée.', 5500); } catch (e) { /* réessayé au prochain passage */ }
}

// ---------- recevoir ----------
async function wtPull(manual) {
  if (!wtOn() || !SRV() || WT_BUSY) return; WT_BUSY = 1; const W = S.watch;
  try {
    await wtCareCheck(); const K = await wtKeys(W.c), ack = (W.ack || []).slice(0, 20), r = await wtApi('out', { ack }); if (S.watch !== W) return; let neuf = 0, ch = 0;
    if (ack.length) { W.ack = W.ack.filter(x => !ack.includes(x)); ch = 1; } if (r.vu && r.vu !== W.vu) { W.vu = r.vu; ch = 1; } W.pris = r.pris;
    for (const x of r.r || []) {
      if ((W.ack || []).includes(x.k)) continue; if ((W.got || []).includes('r' + x.k)) { W.ack = (W.ack || []).concat(x.k); ch = 1; continue; }
      let t = ''; try { for (const p of x.p) t += (t ? '\n' : '') + await wtOpen(p, K); } catch (e) { errLog('montre : ' + e.message, 'wtPull'); t = ''; }
      if (t) { W.inb = (W.inb || []).concat({ k: x.k, t }); neuf++; } W.got = (W.got || []).concat('r' + x.k).slice(-60); W.ack = (W.ack || []).concat(x.k); ch = 1;
    }
    if (ch) save(); if (neuf) { haptic([20, 40, 20]); setTimeout(wtPull, 1500); } else if (manual) toast('⌚ Rien de nouveau. Sur la montre, la fin de séance doit afficher « Bien reçue ».', 4500);
    if ($('#wtSt') && (W.inb || []).length) closeSheet(); wtShow(); if (r.dn && !(W.got || []).includes(r.dk)) wdOffer(r.dk);
  } catch (e) { if (/inconnu/.test(e.message || '') && S.watch === W) { try { const K = await wtKeys(W.c), r = await api(`/montre/${K.id}/plan`, { d: await wtSeal(wtHead(''), K) }); W.v = r.v; W.cur = ''; save(); } catch (x) { /* réseau */ } } else if (manual) toast('⚠️ ' + (e instanceof TypeError ? 'Pas de réseau' : e.message), 4000); }
  finally { WT_BUSY = 0; }
}
function wtTick(now) { clearTimeout(WT_T); if (!wtOn()) return; WT_T = setTimeout(() => { if (document.visibilityState === 'visible') wtPull().finally(() => wtTick()); }, now ? 800 : Date.now() - (S.watch.sentAt || 0) < 4 * 36e5 ? 15000 : 60000); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wtTick(1); });
window.addEventListener('online', () => wtTick(1));
const wtFree = () => !L && !(typeof G !== 'undefined' && G) && !document.querySelector('#sheetBg,#askBg,#zen,#live,#guide,#gps,#wodT,#rcp,#anp,.rankup') && !localStorage.getItem(LIVEKEY);
function wtShow(n = 0) {
  clearTimeout(wtShow.t); const Q = (S.watch || {}).inb || []; if (!Q.length) return; const ici = L && L.wk && !L.wx && !document.querySelector('#askBg') && Q.find(x => { const R = wtParse(x.t); return R && R.type === 'S' && R.plan === L.wk; }); if (ici) return wtSeance(ici.k, wtParse(ici.t)); if (!wtFree()) { if (n < 900) wtShow.t = setTimeout(() => wtShow(n + 1), 1000); return; }
  const x = Q[0], R = wtParse(x.t); if (!R) { wtDone(x.k); errLog('montre : résultat incomplet', 'wtShow'); return; }
  if (R.type === 'G') wtSortie(x.k, R); else wtSeance(x.k, R);
}
function wtDone(k) { const W = S.watch; if (!W || !W.inb) return; W.inb = W.inb.filter(x => x.k !== k); save(); }
function wtParse(t) {
  const R = { sets: [], hr: null, trk: [] }; let ok = 0;
  String(t).split('\n').forEach(l => { const f = l.split('|'), n = i => { const v = +f[i]; return Number.isFinite(v) ? v : 0; };
    if (f[0] === 'R' && f[1] === '1') { ok = 1; Object.assign(R, { type: f[3] === 'G' ? 'G' : 'S', t0: n(4), sec: clamp(n(5), 0, 864e2), eff: clamp(n(6), 0, 10), kcal: clamp(n(7), 0, 20000), avg: clamp(n(8), 0, 240), max: clamp(n(9), 0, 240), mal: n(10), plan: /^\d*$/.test(f[11] || '') ? f[11] : '', v: n(12), sp: ['course', 'velo', 'marche'].includes(f[12]) ? f[12] : 'course', m: clamp(n(13), 0, 1e6), dp: clamp(n(14), 0, 2e4) }); }
    else if (f[0] === 's') R.sets.push([n(1), n(2), n(3), clamp(n(4), 0, 3600), f[5] === '' ? null : clamp(n(5), 0, 600), /^[fjd]$/.test(f[6]) ? f[6] : '', n(7)]);
    else if (f[0] === 'H') { const [p, L0] = String(f[1] || '').split(';'), v = (L0 || '').split(',').map(Number); if (+p > 0) R.hr = v.map((x, i) => [i * p, x]).filter(x => x[1] >= 25 && x[1] <= 240); }
    else if (f[0] === 'P') { let a = 0, b = 0, c = 0; String(f[1] || '').split(';').forEach(q => { const [w, x, y, z] = q.split(','); a += +w; b += +x; c += +y; if ([a, b, c].every(Number.isFinite) && Math.abs(b) <= 9e6 && Math.abs(c) <= 18e6) R.trk.push([b / 1e5, c / 1e5, z === '' || z == null ? null : +z, a]); }); } });
  return ok && R.t0 > 1.5e9 && R.t0 < Date.now() / 1000 + 864e2 ? R : null;
}
// pouls, date réelle et heure de départ (sert à ne pas compter deux fois la même activité quand elle arrive aussi par Strava)
function wtStamp(s, R) {
  const end = new Date((R.t0 + R.sec) * 1000); s.date = ymd(new Date(R.t0 * 1000)); s.ts = end.getTime(); s.wst = R.t0 * 1000;
  if (R.avg) s.hrd = { avg: R.avg, max: R.max || R.avg, kcal: R.kcal || hrKcal(R.avg, R.sec / 60), rec: null, src: 'montre', pts: R.hr && R.hr.length > 2 ? R.hr : null };
  const T = S.sessions.filter(x => x !== s && x.ext && x.ext.src === 'strava' && x.ext.start && wtNear(x, s)); if (T.length) { s.stv = T.map(x => x.ext.strava); S.sessions = S.sessions.filter(x => !T.includes(x)); }
}
// Strava donne l’heure locale : on compare les deux lectures possibles
// une activité qui commence pendant la séance de la montre est la même (montre éteinte puis rallumée = deux fichiers Garmin)
const wtIn = (v, s) => v > s.wst - 6e5 && v < Math.max(s.wst, s.ts || 0) + 6e5;
const wtNear = (x, s) => [Date.parse(x.ext.start + ':00Z'), new Date(x.ext.start).getTime()].some(v => wtIn(v, s));
const wtTwin = start => { const t = start instanceof Date ? start.getTime() : Date.parse(start); return S.sessions.some(x => x.wst && wtIn(t, x)); };
function wtSeance(k, R) {
  const q = (S.watch.sent || []).find(x => x.k === R.plan); S.watch.got = (S.watch.got || []).concat(R.plan).slice(-60); if (S.watch.cur === R.plan) S.watch.cur = '';
  // déjà enregistrée depuis le téléphone : on n’ajoute que ce que la montre a mesuré
  const deja = S.sessions.find(x => x.wk && x.wk === R.plan); if (deja) { const ts = deja.ts, date = deja.date; wtStamp(deja, R); deja.ts = ts; deja.date = date; wtDone(k); render(); toast(deja.hrd ? '⌚ Pouls de la montre ajouté à ta séance' : '⌚ Montre synchronisée', 3000); return; }
  if (!q) { const s = { id: uid(), sport: 'muscu', nom: 'Séance sur la montre', dur: exactDur(R.sec), secR: R.sec, rpe: R.eff || undefined, notes: 'Détail des séries indisponible : la séance a été préparée sur un autre téléphone.', items: null }; wtStamp(s, R); addSession(s); wtDone(k); return; }
  const O = L && L.wk === R.plan ? JSON.parse(JSON.stringify(L)) : JSON.parse(JSON.stringify(q.L)), suivi = L && L.wk === R.plan; if (suivi) { wdStop(); L.wt = 0; restStop(); if (typeof MET !== 'undefined' && MET) metStop(); closeSheet(); } delete O.wk; delete O.wom; delete O.wo; O.start = R.t0 * 1000; O.pause = (R.t0 + R.sec) * 1000; O.wt = { k, t0: R.t0, sec: R.sec, avg: R.avg, max: R.max, kcal: R.kcal, hr: R.hr, mal: R.mal };
  const de = (O.wh || [])[R.v], vers = i => !de ? i : O.items.findIndex(it => it.wu === de[i]);
  R.sets.forEach(([i, j, d, v, kg, f, t]) => { const it = O.items[vers(i)], z = it && it.sets[j]; if (!z || (suivi && !d && z.done)) return; z.done = !!d; if (z.sec != null) z.sec = v; else z.reps = v; if (kg != null) z.kg = kg; if (!d) return; if (f) z.feel = f; z.t = (R.t0 + t) * 1000; if (it.tempo) z.tp = tpOn(it) ? 1 : 0; });
  const D = O.items.flatMap(it => it.sets.filter(z => z.done).map(z => [it, z])).sort((a, b) => a[1].t - b[1].t); D.forEach(([, z]) => { z.done = false; if (suivi) z.pr = false; }); D.forEach(([it, z]) => { z.done = true; prMark(it, z, O.items); }); // dans l’ordre où les séries ont été faites
  O.at = Date.now(); localStorage.setItem(LIVEKEY, JSON.stringify(O)); liveResume(true);
  if (R.eff) { const b = $$('#sheetBg .rpe-b')[R.eff - 1]; if (b) b.click(); }
  toast('⌚ Séance reçue de ta montre : vérifie et enregistre', 3500);
}
async function wtSortie(k, R) {
  const P = R.trk.length > 1 ? trkSimplify(R.trk) : null, st = P ? trkStats(R.trk) : null, sp = SPORTS[R.sp], h = new Date(R.t0 * 1000).getHours();
  const s = { id: uid(), sport: R.sp, nom: sp.nom + ' ' + (h < 12 ? 'du matin' : h < 18 ? 'de l’après-midi' : 'du soir'), dur: exactDur(R.sec), secR: R.sec, sec: R.sec, dist: +(R.m / 1000).toFixed(2), rpe: R.eff || undefined, notes: '', ext: { src: 'montre', start: new Date(R.t0 * 1000).toISOString().slice(0, 16), hr: R.avg || null, hrmax: R.max || null, kcal: R.kcal || null }, ...(sp.deniv ? { deniv: R.dp } : {}), ...(P ? { trk: P.length, splits: st.splits.filter(x => !x.part).map(x => x.sec) } : {}) };
  if (P) await trkPut(s.id, P); wtStamp(s, R); wtDone(k); addSession(s); recapSoon(s.id); toast(`⌚ ${s.nom} : ${fr(s.dist, 2)} km reçus de ta montre`, 3500);
}
