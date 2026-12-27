// ---------- v18.0 : défis du mois (officiels) et défis entre amis ----------
// Le score est calculé sur le téléphone à partir des séances (Strava exclu) ; le serveur ne reçoit qu'un total par jour,
// plafonné par jour (pas de rattrapage démesuré le dernier jour), et seulement pour les défis rejoints.
const CH_K = {
  pompes: { ic: '💪', n: 'Pompes', u: 'pompes', cap: 500, jb: ['epaule', 'coude', 'poignet'] },
  tractions: { ic: '🧗', n: 'Tractions', u: 'tractions', cap: 150, jb: ['coude', 'epaule'] },
  squats: { ic: '🦵', n: 'Squats', u: 'squats', cap: 600, jb: ['genou', 'hanche'] },
  dips: { ic: '🤸', n: 'Dips', u: 'dips', cap: 300, jb: ['epaule', 'coude'] },
  gainage: { ic: '🧱', n: 'Gainage', u: 'min', cap: 3600, jb: ['dos'] },
  dplus: { ic: '⛰️', n: 'Dénivelé positif', u: 'm D+', cap: 3000, jb: ['genou', 'cheville'] },
  km: { ic: '🏃', n: 'Kilomètres', u: 'km', cap: 200, jb: ['genou', 'cheville'] },
  jours: { ic: '📅', n: 'Jours actifs', u: 'jours', cap: 1, jb: [] }
};
const CH_FAM = {
  pompes: (id, n) => /pompe|push-?up/i.test(n) && !/isom|tenue/i.test(n),
  tractions: (id, n) => /traction|chin-?up|pull-?up/i.test(n) && !/scapul|partiel|crunch|machine/i.test(n),
  squats: (id, n) => /squat/i.test(n) && !/isom|tenu|mollet/i.test(n),
  dips: (id, n) => /\bdips?\b/i.test(n),
  gainage: (id, n, m) => /gainage|planche|plank|hollow/i.test(n) && !(m && m.s === 'natation') && !/équilibre|battement|rowing|body-up/i.test(n)
};
var CHL = null, CHB = {};
const chFmt = (k, v) => k === 'gainage' ? `${fr(v / 60, v < 600 ? 1 : 0)} min` : k === 'km' ? `${fr(v, 1)} km` : `${Math.round(v).toLocaleString('fr-FR')} ${CH_K[k].u}`;
const chOk = s => !(s.ext && s.ext.src === 'strava'); // règles Strava : ses données ne sont jamais montrées aux autres
// total par jour pour un exercice de défi, entre deux dates (incluses)
function chDays(k, from, to) {
  const D = {}, add = (d, v) => { if (v > 0) D[d] = Math.min(CH_K[k].cap, (D[d] || 0) + v); };
  (S.sessions || []).filter(s => chOk(s) && s.date >= from && s.date <= to).forEach(s => {
    if (k === 'jours') return add(s.date, 1);
    if (k === 'km') return add(s.date, Math.round(distKm(s) * 10) / 10);
    if (k === 'dplus') return add(s.date, Math.round(+s.deniv || 0));
    const f = CH_FAM[k]; (s.items || []).forEach(it => { const m = mvById(it.mv), n = (m && m.n) || it.n || ''; if (!f(it.mv, n, m)) return;
      (it.sets || []).forEach(z => { if (!z.done) return; add(s.date, k === 'gainage' ? +z.sec || 0 : z.sec != null && !+z.reps ? 0 : +z.reps || 0); }); });
  });
  return D;
}
const chTotal = D => Object.values(D).reduce((a, v) => a + v, 0);
// envoie les scores des défis rejoints (seulement s'ils ont changé)
async function chSync(force) {
  const O = SO(); if (!O.uid || !SRV() || !CHL || !CHL.rows) return; O.chSent = O.chSent || {};
  for (const c of CHL.rows.filter(c => c.joined && c.to >= ymd(new Date(Date.now() - 2 * 864e5)))) {
    const days = chDays(c.k, c.from, c.to), key = JSON.stringify(days); if (!force && O.chSent[c.id] === key) continue;
    try { const r = await api('/ch/score', { ...auth(), c: c.id, days }); O.chSent[c.id] = key; c.t = r.t; c.d = r.d; } catch (e) { /* réessaiera plus tard */ }
  }
  Object.keys(O.chSent).forEach(id => { if (!CHL.rows.some(c => c.id === id)) delete O.chSent[id]; }); save();
}
async function chLoad(quiet) {
  try { CHL = await api('/ch/list', auth()); SO().chCache = CHL.rows.map(c => ({ id: c.id, k: c.k, n: c.n, off: c.off, joined: c.joined, inv: c.inv, to: c.to })); await chSync(); } catch (e) { CHL = { err: e.message, rows: [] }; }
  if (!quiet && SOCT === 'defis') render();
}
function chSoon() { clearTimeout(window.__chT); if (SO().uid && SRV() && SO().chCache && SO().chCache.some(c => c.joined)) window.__chT = setTimeout(() => chLoad(true), 4000); }
function chLeft(c) { const n = Math.round((Date.parse(c.to) - Date.parse(today())) / 864e5); return n < 0 ? 'terminé' : n === 0 ? 'dernier jour' : `encore ${n + 1} jour${n ? 's' : ''}`; }
function chCard(c) {
  const K = CH_K[c.k], mine = c.joined ? chTotal(chDays(c.k, c.from, c.to)) : 0, fini = c.to < today(), pct = c.goal ? Math.min(100, Math.round(mine / c.goal * 100)) : 0;
  const sub = c.off ? `Défi officiel · ${chLeft(c)}` : `Lancé par ${esc(c.by || 'un ami')} · ${chLeft(c)}`;
  return `<div class="card" style="${c.off ? 'border-color:rgba(245,196,81,.55)' : c.inv ? 'border-color:var(--ac)' : ''}"><div class="row" style="gap:10px;cursor:pointer" onclick="chBoardSheet('${c.id}')"><span style="font-size:30px">${K.ic}</span><div style="flex:1"><b>${esc(c.n)}</b><div class="mu tiny">${sub}</div></div>${ic('right')}</div>
    ${c.joined ? `<div class="row" style="justify-content:space-between;margin-top:10px"><span class="small">Toi : <b>${chFmt(c.k, mine)}</b>${c.goal ? ` / ${chFmt(c.k, c.goal)}` : ''}</span><span class="small">${c.rank ? `${['🥇', '🥈', '🥉'][c.rank - 1] || c.rank + 'e'} sur ${c.n0}` : ''}</span></div>
      ${c.goal ? `<div class="pbar" style="margin-top:6px"><i style="width:${pct}%"></i></div>` : ''}${c.lead && c.rank !== 1 ? `<div class="mu tiny" style="margin-top:6px">En tête : ${emo(c.lead.a || '💪')} ${esc(c.lead.p)} · ${chFmt(c.k, c.lead.t)}</div>` : ''}${fini ? '' : chJbWarn(c.k)}`
    : fini ? '' : `<div class="grid2" style="margin-top:10px"><button class="btn pri sm" onclick="chJoin('${c.id}')">${c.inv ? 'Accepter' : 'Rejoindre'}</button>${c.inv ? `<button class="btn ghost sm" onclick="chLeave('${c.id}',1)">Refuser</button>` : `<span class="mu tiny" style="align-self:center">${c.n0 ? `${c.n0} ami${c.n0 > 1 ? 's' : ''} dedans` : 'Aucun ami dedans pour l’instant'}</span>`}</div>`}</div>`;
}
// lien avec le budget articulaire : un défi ne doit pas pousser à se blesser
function chJbWarn(k) {
  if (typeof jbOn !== 'function' || !jbOn()) return ''; const H = (CH_K[k].jb || []).map(z => jbState(z)).filter(x => ['presque', 'depasse', 'douleur'].includes(x.k));
  return H.length ? `<div class="tip" style="margin-top:8px">${H[0].ic} ${JB_NOM[H[0].z]} ${H[0].txt} : étale tes répétitions sur plusieurs jours, la régularité compte aussi.</div>` : '';
}
function chHtml() {
  let h = `<button class="btn pri w" style="margin-top:8px" onclick="chNew()">${ic('plus')}Lancer un défi à mes amis</button>`;
  if (!CHL) { setTimeout(() => chLoad(), 0); return h + '<div class="mu small" style="padding:14px 4px">Chargement des défis…</div>'; }
  if (CHL.err) return h + `<div class="card small">⚠️ ${esc(CHL.err)} <a onclick="CHL=null;render()">Réessayer</a></div>`;
  const R = CHL.rows, off = R.filter(c => c.off), inv = R.filter(c => !c.off && c.inv), cur = R.filter(c => !c.off && c.joined && c.to >= today()), done = R.filter(c => !c.off && c.joined && c.to < today());
  h += `<h3 class="sec">🏆 Défis du mois</h3>${off.map(chCard).join('')}`;
  if (inv.length) h += `<h3 class="sec">📨 Invitations</h3>${inv.map(chCard).join('')}`;
  h += `<h3 class="sec">🤝 Entre amis</h3>${cur.length ? cur.map(chCard).join('') : '<div class="mu small" style="padding:4px 4px 8px">Aucun défi en cours : lance le premier !</div>'}`;
  if (done.length) h += `<h3 class="sec">Terminés</h3>${done.map(chCard).join('')}`;
  return h + `<p class="mu tiny" style="line-height:1.5;margin:10px 2px">Ton score se calcule tout seul avec tes séances enregistrées (Strava non compté). Tes amis ne voient que ton pseudo, ton total et tes jours actifs, jamais le détail de tes séances ni ta santé. Plafond par jour pour éviter les excès (ex. ${CH_K.pompes.cap} pompes).</p>
    ${(S.defis || []).length ? `<button class="btn ghost w sm" onclick="go('defis')">Mes anciens défis par lien</button>` : ''}`;
}
async function chJoin(id) {
  try { await api('/ch/join', { ...auth(), c: id }); const c = CHL.rows.find(x => x.id === id); if (c) { c.joined = true; c.inv = false; } toast('🏆 Défi rejoint : tes séances comptent dès maintenant'); await chSync(true); await chLoad(); } catch (e) { toast('⚠️ ' + e.message); }
}
async function chLeave(id, refuse) {
  if (!refuse && !(await ask('Quitter ce défi ? Ton score sera effacé.', { ok: 'Quitter', danger: 1 }))) return;
  try { await api('/ch/leave', { ...auth(), c: id }); closeSheet(); toast(refuse ? 'Invitation refusée' : 'Tu as quitté le défi'); await chLoad(); } catch (e) { toast('⚠️ ' + e.message); }
}
async function chBoardSheet(id) {
  const c0 = (CHL && CHL.rows || []).find(x => x.id === id); if (!c0) return; const K = CH_K[c0.k];
  sheet(`<div style="font-size:38px">${K.ic}</div><h2>${esc(c0.n)}</h2><div class="mu small">Chargement du classement…</div>`);
  let B; try { B = await api('/ch/board', { ...auth(), c: id }); } catch (e) { return sheet(`<h2>${esc(c0.n)}</h2><div class="card small">⚠️ ${esc(e.message)}</div>`); }
  const c = { ...c0, ...B.c }, mine = c0.joined ? chDays(c.k, c.from, c.to) : {}, days = Object.keys(mine).length;
  sheet(`<div style="font-size:38px">${K.ic}</div><h2>${esc(c.n)}</h2><p class="mu small">${c.off ? 'Défi officiel du mois' : 'Défi entre amis'} · du ${fmtDate(c.from, { day: 'numeric', month: 'short' })} au ${fmtDate(c.to, { day: 'numeric', month: 'short' })} · ${chLeft(c)}${c.goal ? ` · objectif ${chFmt(c.k, c.goal)}` : ''}</p>
    <div class="card" style="margin-top:10px">${B.rows.length ? B.rows.map((r, i) => `<div class="lb ${r.me ? 'me' : ''}"><span class="lb-n">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="lb-a">${emo(r.a || '💪')}</span><span class="lb-p"><b>${esc(r.p)}</b><small class="mu tiny"> · ${r.d} j actif${r.d > 1 ? 's' : ''}</small></span><span class="lb-v"><b>${chFmt(c.k, r.t)}</b></span></div>`).join('') : '<div class="mu small">Personne n’a encore rejoint.</div>'}</div>
    ${c.off ? '<div class="mu tiny" style="margin:-2px 2px 8px">Classement entre toi et tes amis qui participent.</div>' : ''}
    ${c0.joined ? `<div class="card small">Toi : <b>${chFmt(c.k, chTotal(mine))}</b> en ${days} jour${days > 1 ? 's' : ''}. Compté à partir de tes séances (max ${chFmt(c.k, K.cap)} par jour).${chJbWarn(c.k)}</div>
      ${c.to >= today() && CH_FAM[c.k] ? `<button class="btn w" style="margin-top:8px" onclick="closeSheet();chQuick('${c.k}')">${ic('play')}Ajouter une série maintenant</button>` : ''}
      <button class="btn ghost w sm" style="margin-top:8px" onclick="chLeave('${c.id}')">Quitter le défi</button>`
    : c.to >= today() ? `<button class="btn pri w" onclick="chJoin('${c.id}')">${c0.inv ? 'Accepter le défi' : 'Rejoindre'}</button>` : ''}`);
}
// série rapide de l'exercice du défi (pompes, tractions…) : s'enregistre comme une séance normale
function chQuick(k) { const id = { pompes: 'pompe', tractions: 'tractions', squats: 'xbodyweightsquat', dips: 'dips', gainage: 'gainage' }[k]; const m = mvById(id); if (m && typeof quickStart === 'function') quickStart(m.s, id); else startPicker(); }
// ---- lancer un défi ----
var CHN = { k: 'pompes', days: 0, goal: '', all: 1, inv: [] };
async function chNew() {
  if (!FRL) { sheet('<h2>Nouveau défi</h2><div class="mu small">Chargement de tes amis…</div>'); try { FRL = await api('/fr/list', auth()); } catch (e) { return sheet(`<h2>Nouveau défi</h2><div class="card small">⚠️ ${esc(e.message)}</div>`); } }
  const F = FRL.fr || [], eom = Math.round((new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0) - new Date(today())) / 864e5) + 1;
  const durs = [[7, '1 semaine'], [14, '2 semaines'], [30, '30 jours'], [0, `Fin du mois (${eom} j)`]];
  sheet(`<h2>🏆 Nouveau défi entre amis</h2>
    <label class="f">Exercice</label><div class="exl-g">${Object.entries(CH_K).map(([k, K]) => `<button class="${CHN.k === k ? 'on' : ''}" onclick="CHN.k='${k}';chNew()"><span>${K.ic}</span>${K.n}</button>`).join('')}</div>
    <label class="f">Durée</label><div class="chips" style="flex-wrap:wrap">${durs.map(([d, l]) => `<button class="chip ${CHN.days === d ? 'on' : ''}" onclick="CHN.days=${d};chNew()">${l}</button>`).join('')}</div>
    <label class="f">Objectif par personne (facultatif, en ${CHN.k === 'gainage' ? 'minutes' : CH_K[CHN.k].u})<input class="in" id="chG" inputmode="numeric" value="${CHN.goal}" placeholder="${{ pompes: 1000, tractions: 300, squats: 1500, dips: 500, gainage: 60, dplus: 5000, km: 100, jours: 20 }[CHN.k]}" oninput="CHN.goal=this.value"></label>
    <label class="f">Nom (facultatif)<input class="in" id="chN" maxlength="40" placeholder="${CH_K[CHN.k].n} entre potes"></label>
    <label class="f">Inviter</label>${F.length ? `<label class="row tgl"><span style="flex:1">Tous mes amis (${F.length})</span><input type="checkbox" ${CHN.all ? 'checked' : ''} onchange="CHN.all=this.checked?1:0;chNew()"></label>
      ${CHN.all ? '' : F.map(x => `<label class="row tgl"><span style="flex:1">${emo(x.a || '💪')} ${esc(x.p)}</span><input type="checkbox" ${CHN.inv.includes(x.id) ? 'checked' : ''} onchange="CHN.inv=this.checked?[...CHN.inv,'${x.id}']:CHN.inv.filter(i=>i!=='${x.id}')"></label>`).join('')}`
    : '<div class="mu small">Tu n’as pas encore d’ami : tu peux lancer le défi seul et inviter ensuite… ou d’abord <a onclick="amiSearch()">chercher des amis</a>.</div>'}
    <button class="btn pri w" style="margin-top:12px" onclick="chCreate(${eom})">Lancer le défi</button>`);
}
async function chCreate(eom) {
  const k = CHN.k, g = +String(CHN.goal || '').replace(',', '.') || 0, goal = k === 'gainage' ? g * 60 : g, n = ($('#chN') && $('#chN').value.trim()) || '';
  try { await api('/ch/new', { ...auth(), k, days: CHN.days || eom, goal, n, all: !!CHN.all, inv: CHN.inv }); CHN = { k: 'pompes', days: 0, goal: '', all: 1, inv: [] }; closeSheet(); toast('🏆 Défi lancé : tes amis le voient dans leurs défis', 3500); CHL = null; SOCT = 'defis'; render(); } catch (e) { toast('⚠️ ' + e.message); }
}
// accueil : invitation reçue, ou nouveau défi officiel du mois pas encore rejoint (une seule fois)
function chNotice() {
  const C = SO().chCache; if (!C || !SO().uid) return ''; const inv = C.filter(c => c.inv && c.to >= today()), off = C.find(c => c.off && !c.joined && c.to >= today() && (SO().chSeen || '') !== c.id.slice(0, 9));
  if (inv.length) return `<div class="card row notice" onclick="progT='amis';SOCT='defis';CHL=null;go('sports')" style="cursor:pointer"><span class="em">📨</span><div style="flex:1"><b>${inv.length > 1 ? inv.length + ' invitations à des défis' : 'Invitation : ' + esc(inv[0].n)}</b><div class="mu small">Un ami te lance un défi. Accepte ou refuse.</div></div>${ic('right')}</div>`;
  if (off) return `<div class="card row notice"><span class="em">${CH_K[off.k].ic}</span><div style="flex:1;cursor:pointer" onclick="progT='amis';SOCT='defis';CHL=null;go('sports')"><b>Défi du mois : ${esc(off.n)}</b><div class="mu small">Rejoins-le et compare-toi à tes amis.</div></div><button class="btn ghost sm" onclick="SO().chSeen='${off.id.slice(0, 9)}';save();render()" aria-label="Plus tard">✕</button></div>`;
  return '';
}
