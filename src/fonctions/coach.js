// ===================== Coach (v24.0) : envoi fiable, WhatsApp, à faire aujourd’hui, séances du coach, bilan =====================
// (la base — inscription, chiffrement, statuts — est dans amis-partage.js)

// ---------- 1. ce qui part vers le coach : automatique dès que quelque chose change ----------
// Une empreinte de ce qui est partagé est gardée (M.sig). Chaque enregistrement la compare : séance, douleur, test, poids, programme… rien n’est oublié,
// rien n’est envoyé pour rien, et ce qui n’a pas pu partir (appli fermée, pas de réseau) part à la prochaine ouverture.
function coachSig(o) { const x = { ...o }; delete x.t; delete x.week; const s = JSON.stringify(x); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return s.length + '.' + (h >>> 0).toString(36); }
function coachSoon(ms = 3000, all) { const M = S.myCoach; if (!M || !SRV() || (M.gone && !all)) return; clearTimeout(CSH_T); CSH_T = setTimeout(() => coachFlush(), ms); }
async function coachFlush(bye) {
  clearTimeout(CSH_T); CSH_T = null; const M = S.myCoach; if (!M || !SRV()) return; if (CSH_B) { CSH_A = 1; return; }
  let o; try { o = coachPayload(); } catch (e) { console.error(e); return; } const g = coachSig(o); if (g === M.sig) return;
  CSH_B = 1; try { await coachPut(o, g, bye); } catch (e) { coachPutErr(M, e); if (!M.gone) coachSoon(Math.min(6e5, 15000 * 2 ** CSH_F++)); }
  finally { CSH_B = 0; if (CSH_A) { CSH_A = 0; coachSoon(1000); } }
}
async function coachPut(o, g, bye) { const M = S.myCoach; await cPut(`/coach/${M.id}/data`, o, M.k, undefined, bye); M.sig = g || coachSig(o); M.sent = Date.now(); M.gone = 0; CSH_F = 0; save(); const e = $('#cSent'); if (e) e.textContent = coachSentTxt(); }
// refusé par le serveur : coach parti ou client retiré. Juste après l’inscription, le serveur peut mettre une minute à le savoir : on réessaie sans alarmer.
function coachPutErr(M, e) { if (/40[34]|inconnu|introuvable|membre|autoris/i.test(e.message || '') && Date.now() - (M.at || 0) > 18e4) { M.gone = 1; save(); } }
async function coachShare(now, manual) {
  const M = S.myCoach; if (!M || !SRV()) return; if (!now) return coachSoon(1000);
  try { await coachPut(coachPayload()); if (manual) { toast('✅ Partagé avec ton coach'); coachMsgCheck(1); render(); } }
  catch (e) { coachPutErr(M, e); if (!M.gone) coachSoon(20000); if (manual || M.gone) toast('⚠️ Partage avec ton coach impossible : ' + cErr(e), 4000); }
}
const coachSentTxt = () => { const M = S.myCoach || {}; return 'partagé ' + (M.sent ? new Date(M.sent).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais'); };
async function coachRejoin() {
  const M = S.myCoach; if (!M) return; try { const r = await api(`/coach/${M.id}/join`, auth()); M.n = r.n; M.gone = 0; M.at = Date.now(); save(); await coachShare(1, 1); render(); } catch (e) { toast('⚠️ ' + (/introuvable/i.test(e.message || '') ? 'Cet espace n’existe plus : demande son nouveau code à ton coach.' : cErr(e)), 5000); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (CSH_T) coachFlush(1); } else coachSoon(1500); });
window.addEventListener('online', () => coachSoon(1000));

// détail des séries d’une séance : prévu et fait. Les soins et l’échauffement ne partent pas (un soin dirait quelle zone est blessée).
const cWork = it => (Array.isArray(it.sets) ? it.sets : []).filter(z => z.w !== 'E');
const plOf = it => cWork(it).map(z => [z.sec != null ? +z.sec || 0 : +z.reps || 0, +z.kg || 0]);
function cDetail(s) {
  return (s.items || []).filter(it => Array.isArray(it.sets) && !it.soin && !isWarm(it)).slice(0, 15).map(it => { const W = cWork(it), t = W.some(z => z.sec != null) ? 1 : 0, D = W.filter(z => z.done);
    return { m: it.mv, n: mvName(it), t, k: W.length, d: D.slice(0, 12).map(z => [+(t ? z.sec : z.reps) || 0, +z.kg || 0]), ...(D.some(z => setSlow(it, z)) ? { w: 1 } : {}), ...(it.pl ? { p: it.pl.slice(0, 12), ...(it.pm && it.pm !== it.mv ? { o: mvName({ mv: it.pm }) } : {}) } : {}) }; });
}
const cPairs = L => (Array.isArray(L) ? L : []).slice(0, 12).map(z => [Math.max(0, +(z || [])[0] || 0), Math.max(0, +(z || [])[1] || 0)]);
function cDetSan(X) { return (Array.isArray(X) ? X : []).slice(0, 15).map(x => ({ m: String((x || {}).m || '').slice(0, 40), n: String((x || {}).n || 'Exercice').slice(0, 60), t: (x || {}).t ? 1 : 0, w: (x || {}).w ? 1 : 0, k: Math.min(30, +(x || {}).k || 0), d: cPairs((x || {}).d), ...((x || {}).p ? { p: cPairs(x.p) } : {}), ...((x || {}).o ? { o: String(x.o).slice(0, 60) } : {}) })); }

// ---------- 2. WhatsApp : numéro facultatif, chiffré, donné et repris par le client ----------
const WA_CC = [['33', '🇫🇷 +33'], ['32', '🇧🇪 +32'], ['41', '🇨🇭 +41'], ['352', '🇱🇺 +352'], ['1', '🇨🇦 +1'], ['262', '🇷🇪 +262'], ['590', '🇬🇵 +590'], ['594', '🇬🇫 +594'], ['596', '🇲🇶 +596'], ['212', '🇲🇦 +212'], ['213', '🇩🇿 +213'], ['216', '🇹🇳 +216'], ['221', '🇸🇳 +221'], ['225', '🇨🇮 +225'], ['237', '🇨🇲 +237'], ['34', '🇪🇸 +34'], ['39', '🇮🇹 +39'], ['44', '🇬🇧 +44'], ['49', '🇩🇪 +49'], ['351', '🇵🇹 +351'], ['7', '🇷🇺 +7']];
// « 06 12 34 56 78 », « +33 (0)6… », « 0033 6… » → « 33612345678 » ; vide si le numéro ne peut pas exister
function waNum(raw, cc = '33') {
  const c = String(raw || '').replace(/[^\d+]/g, ''); let s = c.replace(/\D/g, ''); if (/^(\+|00)/.test(c)) s = s.replace(/^00/, ''); else if (!(s.startsWith(cc) && s.length >= cc.length + 9)) s = cc + (cc === '39' ? s : s.replace(/^0/, ''));
  const k = WA_CC.map(x => x[0]).filter(x => x !== '39').find(x => s.startsWith(x + '0')); if (k) s = k + s.slice(k.length + 1);
  return /^[1-9]\d{8,14}$/.test(s) && !(s.startsWith('33') && s.length !== 11) ? s : '';
}
const waFmt = n => (/^33\d{9}$/.test(n) ? `+33 ${n[2]} ${n.slice(3).match(/../g).join(' ')}` : '+' + n);
const waUrl = (n, t) => `https://wa.me/${n}${t ? '?text=' + encodeURIComponent(t) : ''}`;
const waBtn = (n, t, lab, cls = 'btn') => `<a class="${cls}" href="${esc(waUrl(n, t))}" target="_blank" rel="noopener noreferrer">💬 ${lab}</a>`;
// réservé aux majeurs : pas de conversation privée hors de l’appli entre un adulte et un mineur
const waAge = () => { const n = S.profile && S.profile.naissance; return n ? ageFrom(n) : null; };
function coachWaHtml() {
  const M = S.myCoach, a = waAge();
  if (M.wa && a >= 18) return `<div class="row" style="gap:8px;margin-top:10px"><span class="small" style="flex:1">💬 WhatsApp : <b>${waFmt(M.wa)}</b><br><span class="mu tiny">ton coach peut t’écrire</span></span><button class="btn sm" onclick="coachWaForm()">Modifier</button><button class="btn sm ghost" onclick="coachWaDel()">Retirer</button></div>`;
  if (a != null && a < 18) return '';
  return '<button class="btn w" style="margin-top:10px" onclick="coachWaForm()">💬 Échanger sur WhatsApp avec mon coach</button>';
}
function coachWaForm() {
  const M = S.myCoach; if (!M) return; const a = waAge(); if (a == null) return toast('Indique d’abord ta date de naissance dans Moi › Profil', 4000); if (a < 18) return;
  sheet(`<h2>💬 WhatsApp avec ${esc(M.n)}</h2><p class="small" style="line-height:1.55">Donne ton numéro, et ton coach pourra t’écrire directement. C’est <b>facultatif</b>.</p>
    <div class="row" style="gap:8px"><select class="in" id="waC" aria-label="Indicatif du pays" style="width:118px;flex:none">${WA_CC.map(([c, l]) => `<option value="${c}" ${M.wa && M.wa.startsWith(c) && c === '33' ? 'selected' : ''}>${l}</option>`).join('')}</select><input class="in" id="waN" type="tel" inputmode="tel" autocomplete="tel" aria-label="Numéro WhatsApp" placeholder="06 12 34 56 78" value="${M.wa ? waFmt(M.wa) : ''}" style="flex:1;min-width:0"></div>
    <div class="mu tiny" style="margin-top:6px">Autre pays : écris le numéro avec son indicatif, par exemple +48…</div>
    <div class="card small" style="margin-top:12px;line-height:1.55">🔒 Ton numéro est <b>chiffré</b> : seul ton coach le voit. Il est effacé du serveur si tu le retires ou si tu quittes ce coach, mais pas de son téléphone s’il l’a déjà noté.<br><br>WhatsApp appartient à Meta, ce n’est pas Bogatyr. Pour tes douleurs et ta santé, utilise plutôt l’appli.</div>
    <button class="btn pri w" style="margin-top:12px" onclick="coachWaSave()">Donner mon numéro à ${esc(M.n)}</button>`);
}
async function coachWaSave() { const n = waNum(($('#waN') || {}).value, ($('#waC') || {}).value); if (!n) return toast('Ce numéro n’a pas l’air complet : vérifie-le', 3500); S.myCoach.wa = n; S.myCoach.waAt = today(); save(); closeSheet(); render(); await coachShare(1); toast(`✅ ${S.myCoach.n} peut t’écrire au ${waFmt(n)}`, 4000); }
async function coachWaDel() { delete S.myCoach.wa; delete S.myCoach.waAt; save(); render(); await coachShare(1); toast('🔒 Numéro retiré : ton coach ne le voit plus dans Bogatyr', 4000); }

// ---------- 3. côté coach : à faire aujourd’hui ----------
const cName = d => String((d && d.name) || 'Client');
const cHi = d => `Salut ${cName(d)} ! `; // jamais de donnée de santé dans un message écrit d’avance : WhatsApp est hors de l’appli
// tenue du détail : séries faites / prévues sur les dernières séances détaillées
function cHeld(d, n = 2) { const L = (d.sessions || []).filter(s => s.x && s.x.length).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, n); if (L.length < n) return null; const X = L.flatMap(s => s.x), k = X.reduce((a, x) => a + x.k, 0); return k ? { r: X.reduce((a, x) => a + x.d.length, 0) / k, last: L[0].d } : null; }
// une ligne par raison, de la plus urgente à la moins urgente ; `g` = signature : une raison marquée « vue » revient si la situation change
function cReasons(c, d) {
  const R = [], add = (k, p, ic_, t, g, act) => R.push({ k, p, ic: ic_, t, g: k + ':' + g, act });
  if (!d) return R; const P = (d.pain || []).filter(p => p.lvl >= CPAIN).sort((a, b) => b.lvl - a.lvl), ds = cLastDays(d), H = cHeld(d);
  if (P.length) add('pain', 1, '🤕', P.map(p => `${p.z} ${p.lvl}/10${p.since ? ` depuis le ${cD(p.since)}` : ''}`).join(', '), P.map(p => p.z + p.lvl).join(), 'adapt');
  if (c.mst === 'refuse') add('refus', 2, '❌', `A refusé ton envoi du ${cD(ymd(new Date(c.mt)))}`, c.mt, 'send');
  if (d.sessions && ds != null && ds > CDROP) add('drop', 3, '😴', `${ds} jours sans séance`, Math.floor(ds / 7), 'talk');
  if (d.prog && d.prog.end) add('end', 4, '🏁', `Programme terminé : ${d.prog.nom}`, d.prog.nom, 'send');
  if (!c.mt) add('new', 5, '👋', 'Nouveau client : rien envoyé pour l’instant', 1, 'send');
  if (c.mt && !c.mrc && !c.mst && Date.now() - c.mt > 3 * 864e5) add('late', 6, '📪', `N’a pas encore ouvert ton envoi du ${cD(ymd(new Date(c.mt)))}`, c.mt, 'talk');
  if (H && H.r < .75 && !(ds > CDROP)) add('hard', 7, '🥵', `${Math.round(H.r * 100)} % des séries faites sur ses 2 dernières séances`, H.last, 'adapt');
  return R.sort((a, b) => a.p - b.p);
}
function cSeen(id, g) { return ((S.coach.vu || {})[id] || []).includes(g); }
function cTodo() { return (CLIST || []).map(c => { const d = CDATA[c.id]; return { c, d, R: cReasons(c, d).filter(r => !cSeen(c.id, r.g)) }; }).filter(x => x.R.length).sort((a, b) => a.R[0].p - b.R[0].p); }
function cDone(id, quiet) { const c = (CLIST || []).find(x => x.id === id); if (!c) return; S.coach.vu = S.coach.vu || {}; S.coach.vu[id] = cReasons(c, CDATA[id]).map(r => r.g); save(); if (!quiet) { render(); toast('✓ Vu. Il revient ici si sa situation change.', 3000); } }
const cTalkTxt = (d, k) => cHi(d) + (k === 'drop' ? 'Comment ça va ? On reprend ensemble cette semaine ?' : k === 'late' ? 'Je t’ai envoyé quelque chose dans Bogatyr, tu as pu regarder ?' : 'Tu as 5 minutes pour faire le point sur tes séances ?');
function cTodoCard({ c, d, R }) {
  const r = R[0], A = { adapt: ['Adapter', `coachSendForm('${c.id}',{mode:'mine'})`], send: ['Envoyer un programme', `coachSendForm('${c.id}')`], talk: ['Écrire', `coachSendForm('${c.id}',{mode:'msg',note:cTalkTxt(CDATA['${c.id}'],'${r.k}')})`] }[r.act];
  return `<div class="card ctd p${r.p <= 1 ? 1 : r.p <= 4 ? 2 : 3}"><div class="ctd-h"><button class="ctd-n" onclick="coachClient('${c.id}')"><span aria-hidden="true">${r.ic}</span><span><b>${esc(cName(d))}</b><small>${esc(r.t)}</small>${R.slice(1, 3).map(x => `<small class="mu">${esc(x.t)}</small>`).join('')}</span></button><button class="btn sm ghost" onclick="cDone('${c.id}')" aria-label="Marquer ${esc(cName(d))} comme vu">✓ Vu</button></div>
    <div class="ctd-a"><button class="btn sm${r.act === 'talk' && d.wa ? '' : ' pri'}" onclick="${esc(A[1])}">${A[0]}</button>${d.wa ? waBtn(d.wa, cTalkTxt(d, r.k), 'WhatsApp', `btn sm${r.act === 'talk' ? ' pri' : ''}`) : r.act === 'talk' ? '' : `<button class="btn sm" onclick="${esc(`coachSendForm('${c.id}',{mode:'msg',note:cTalkTxt(CDATA['${c.id}'],'${r.k}')})`)}">Écrire</button>`}</div></div>`;
}
function cTodoHtml() {
  if (CLIST.some(c => !(c.id in CDATA))) return '<div class="mu small" style="padding:12px">Lecture des données de tes clients…</div>';
  const T = cTodo(), B = cBilanDue(), n = T.length, max = OPEN.ctd ? 200 : 4;
  return `<h3 class="sec">À faire aujourd’hui${n ? ` <span class="mu tiny">${n}</span>` : ''}</h3>${n ? T.slice(0, max).map(cTodoCard).join('') : `<div class="card small">✅ Rien à faire pour l’instant. Un client revient ici dès que sa situation change.</div>`}${n > max ? `<button class="btn ghost w" onclick="OPEN.ctd=1;render()">Voir les ${n - max} autres</button>` : ''}
    ${B.length ? `<button class="li" style="margin-top:8px" onclick="cBilans()"><span class="em">📝</span><span class="t"><b>${B.length} bilan${B.length > 1 ? 's' : ''} de la semaine à envoyer</b><small>${B.slice(0, 3).map(x => esc(cName(x.d))).join(', ')}${B.length > 3 ? '…' : ''} : déjà ${B.length > 1 ? 'rédigés' : 'rédigé'}, à relire</small></span>${ic('right')}</button>` : ''}`;
}
function vCoach() {
  const K = S.coach || {}, C = K.closed ? null : K.space;
  let h = '<h1 class="vt">🎓 Je suis coach</h1>';
  if (!SRV()) h += srvOff();
  else if (K.closed && K.space) h += `<div class="card"><b>Espace « ${esc(K.space.n)} » fermé sur ce téléphone</b><p class="mu small" style="line-height:1.5">Tes clients, ton code et tes notes sont gardés.</p><button class="btn pri w" onclick="delete S.coach.closed;CLIST=null;save();render()">Rouvrir mon espace</button><button class="btn dan w" style="margin-top:8px" onclick="coachDelete()">Supprimer définitivement</button></div>`;
  else if (!C) h += `<div class="card"><b>Suis tes clients dans Bogatyr</b><p class="mu small" style="line-height:1.5">Tu reçois un code à donner à tes clients. Chacun choisit ce qu’il partage (séances, tests, douleurs…), <b>chiffré</b> : toi seul peux le lire.</p><p class="mu small" style="line-height:1.6">✓ Chaque jour, qui a besoin de toi<br>✓ Tes propres séances, envoyées à un ou plusieurs clients<br>✓ Prévu et fait, série par série<br>✓ Le bilan de la semaine déjà rédigé</p>
    <label class="f">Nom affiché à tes clients<input class="in" id="coN" maxlength="20" value="" placeholder="ex. Coach Marc"></label><button class="btn pri w" style="margin-top:12px" onclick="coachCreate()">Créer mon espace</button></div>`;
  else {
    const code = C.id + '-' + C.k, codeCard = `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(C.n)}</b><button class="btn sm${CLIST && CLIST.length ? '' : ' pri'}" onclick="coachInvite()">📨 Inviter un client</button></div><div class="mu tiny" style="margin-top:6px">Code client : <b style="font-family:ui-monospace,monospace;user-select:all;word-break:break-all">${code}</b></div><div class="mu tiny" style="margin-top:4px">⚠️ Ce code contient la clé de lecture : ne le donne qu’à tes clients.</div><a class="tiny" style="display:inline-block;margin-top:6px" onclick="coachRegen()">Changer de code</a></div>`;
    if (CLERR && !CLIST) h += codeCard + `<div class="card row" style="gap:8px;border-color:rgba(244,63,94,.5)"><span class="small" style="flex:1">⚠️ Clients non chargés : ${esc(CLERR)}.</span><button class="btn sm" onclick="coachLoad()">Réessayer</button></div>`;
    else if (!CLIST) { h += codeCard + '<div class="mu small" style="padding:12px">Chargement des clients…</div>'; setTimeout(coachLoad, 0); }
    else if (!CLIST.length) h += codeCard + '<div class="card mu small">Aucun client pour l’instant. Donne-leur ton code : ils l’entrent dans Suivi › Amis. Un nouveau client peut mettre une minute à apparaître.</div>';
    else {
      const rows = CLIST.map(c => ({ c, d: CDATA[c.id] })).sort((a, b) => coachAlert(b.d) - coachAlert(a.d) || cName(a.d).localeCompare(cName(b.d)));
      const act = rows.filter(r => cLastDays(r.d) != null && cLastDays(r.d) <= CDROP).length, watch = rows.filter(r => coachAlert(r.d) >= 2).length, n = rows.length;
      const tile = (v, l, c) => `<div class="card" style="text-align:center;margin:0"><b style="font-size:22px${c ? ';color:' + c : ''}">${v}</b><div class="mu tiny">${l}</div></div>`;
      h += (CLERR ? `<div class="mu tiny" style="margin:0 4px 8px">⚠️ Pas de connexion : dernières données lues à ${new Date(CLT).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.</div>` : '') + cTodoHtml();
      h += `<h3 class="sec">Mes clients</h3><div class="grid3" style="margin:0 0 10px">${tile(n, n > 1 ? 'clients' : 'client')}${tile(act, act > 1 ? 'actifs' : 'actif', 'var(--acT2)')}${tile(watch, 'à surveiller', '#f59e0b')}</div>`;
      h += rows.map(({ c, d }) => coachRow(c, d)).join('');
      h += `<div class="mu tiny" style="margin:8px 4px 10px;line-height:1.5">Actif = au moins une séance ces ${CDROP} derniers jours. À surveiller = douleur ≥ ${CPAIN}/10 ou plus de ${CDROP} jours sans séance partagée. Les douleurs plus légères sont signalées en jaune sur la ligne du client.</div>${codeCard}`;
      if (Date.now() - CLT > 3e5 && !CLB) setTimeout(coachLoad, 0);
    }
    h += `<div class="mu tiny" style="text-align:center;margin:16px 0"><a onclick="coachLoad()">Actualiser</a> · <a onclick="ask('Fermer ton espace coach sur ce téléphone ?\\n\\nTes clients restent inscrits. Tu pourras le rouvrir ici, avec le même code.',{ok:'Fermer'}).then(o=>{if(o){S.coach.closed=1;save();render()}})">Fermer l’espace</a> · <a onclick="coachDelete()">Supprimer l’espace</a></div>`;
  }
  $('#view').innerHTML = h;
}
// hors ligne : la dernière liste lue reste affichée (jamais « aucun client » à tort)
async function coachLoad() {
  const C = S.coach && S.coach.space; if (!C || CLB) return; CLB = 1; const redraw = () => { if (route.v === 'coach' && !$('#sheetBg')) render(); };
  try {
    const r = await api(`/coach/${C.id}/list`, auth()); CLERR = ''; CLT = Date.now(); CLIST = r.list; redraw();
    await Promise.all(r.list.map(async c => { try { CDATA[c.id] = await cGet(`/coach/${C.id}/data`, C.k, { 'X-Member': c.id }); } catch (e) { if (!CDATA[c.id]) CDATA[c.id] = null; } }));
  } catch (e) { CLERR = cErr(e); CLT = CLT || Date.now(); }
  CLB = 0; redraw();
}

// ---------- 4. prévu / fait ----------
const cUn = t => (t ? ' s' : '');
function cPlanTxt(p, t) { const G = []; p.forEach(([r, kg]) => { const g = G.at(-1); if (g && g.r === r && g.kg === kg) g.n++; else G.push({ n: 1, r, kg }); }); return G.map(g => `${g.n} × ${g.r}${cUn(t)}${g.kg ? ` à ${kgTxt(g.kg)} kg` : ''}`).join(', '); }
function cDidTxt(d, t) { if (!d.length) return 'pas fait'; const K = [...new Set(d.map(z => z[1]))]; return K.length === 1 ? `${d.map(z => z[0]).join(', ')}${cUn(t)}${K[0] ? ` à ${kgTxt(K[0])} kg` : ''}` : d.map(z => `${z[0]}${cUn(t)}${z[1] ? ` à ${kgTxt(z[1])} kg` : ''}`).join(', '); }
// 1 = tenu ou mieux, 0 = en dessous, null = rien de prévu
function cKept(x) { if (!x.p || !x.p.length) return x.d.length < x.k ? 0 : null; return x.d.length >= x.p.length && x.p.every(([r, kg], i) => x.d[i][0] >= r && x.d[i][1] >= kg) ? 1 : 0; }
function cSessRow(s) {
  const head = `<span style="width:58px;flex:none" class="mu">${cD(s.d)}</span><span style="flex:1">${esc(s.n || s.sp || 'Séance')}</span><span class="mu">${s.dur ? s.dur + ' min' : 'durée ?'} · ${s.rpe ? 'effort ' + s.rpe + '/10' : 'effort non noté'}${s.kg ? ' · ' + nFr(s.kg) + ' kg' : ''}</span>`;
  if (!s.x || !s.x.length) return `<div class="row small csr">${head}</div>`;
  const P = s.x.filter(x => x.p), ok = P.filter(x => cKept(x) === 1).length;
  return `<details class="csr"><summary class="row small">${head}<i aria-hidden="true">›</i></summary>${P.length ? `<div class="mu tiny" style="margin:4px 0">${ok}/${P.length} exercice${P.length > 1 ? 's' : ''} comme prévu</div>` : ''}
    ${s.x.map(x => { const k = cKept(x); return `<div class="cpf"><b>${k === 1 ? '<span class="hc" style="--hc:#4ade80">✓</span> ' : k === 0 ? '<span class="hc" style="--hc:#f59e0b">▾</span> ' : ''}${esc(x.n)}</b>${x.o ? `<small class="mu">à la place de ${esc(x.o)}</small>` : ''}${x.p ? `<small><span class="mu">Prévu</span> ${cPlanTxt(x.p, x.t)}</small>` : ''}<small><span class="mu">Fait</span> ${cDidTxt(x.d, x.t)}${!x.p && x.d.length < x.k ? ` <span class="mu">(${x.d.length} série${x.d.length > 1 ? 's' : ''} sur ${x.k})</span>` : ''}</small></div>`; }).join('')}</details>`;
}

// ---------- 5. les séances du coach ----------
// Écrites avec l’éditeur de séances types. Chez le client, elles deviennent un vrai programme (id « coachp ») : calendrier, rappels, prochaine séance.
// Le coach décide des séries, des répétitions et des charges écrites ; seules la santé et le matériel du client peuvent changer un exercice.
const CPID = 'coachp', cR = (v, a, b, d) => clamp(Math.round(+v) || d, a, b);
function coachPlanClean(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.seances)) return null; let miss = 0; const T = (x, n) => String(x == null ? '' : x).slice(0, n);
  const exo = (Array.isArray(p.exo) ? p.exo : []).slice(0, 40).filter(x => x && /^u_[\w-]{1,30}$/.test(x.id) && T(x.n, 60).trim()).map(x => ({ id: x.id, n: T(x.n, 60).trim(), g: MYG.some(g => g[0] === x.g) ? x.g : 'Pectoraux', g2: MYG.some(g => g[0] === x.g2) ? x.g2 : '', mat: MYMAT.includes(x.mat) ? x.mat : 'Autre', timed: x.timed ? 1 : 0, notes: T(x.notes, 600) }));
  const seances = p.seances.slice(0, 7).map((s, i) => { s = s || {}; const o = { nom: T(s.nom, 60).trim() || `Séance ${i + 1}`, sport: Object.prototype.hasOwnProperty.call(SPORTS, s.sport) ? s.sport : 'muscu' };
    if (Array.isArray(s.items)) { o.items = s.items.slice(0, 20).map(it => { it = it || {}; const mv = T(it.mv, 40), sets = (Array.isArray(it.sets) ? it.sets : []).slice(0, 12).map(z => { z = z || {}; const kg = clamp(Math.round((+z.kg || 0) * 100) / 100, 0, 600); return { ...(z.sec ? { sec: cR(z.sec, 1, 3600, 30) } : { reps: cR(z.reps, 1, 200, 10) }), ...(kg ? { kg } : {}) }; });
      if (!/^[\w-]{1,40}$/.test(mv) || !(mvById(mv) || exo.some(x => x.id === mv)) || !sets.length) { miss++; return null; }
      return { mv, rest: clamp(+it.rest || 0, 0, 900), sets, ...(it.ss ? { ss: true } : {}), ...(/^[\dXx](-[\dXx]){2,3}$/.test(it.tempo || '') ? { tempo: it.tempo } : {}), ...(it.rir != null && it.rir !== '' ? { rir: clamp(+it.rir || 0, 0, 10) } : {}) }; }).filter(Boolean); return o.items.length ? o : null; }
    o.blocks = (Array.isArray(s.blocks) ? s.blocks : []).slice(0, 12).map(b => ({ t: T((b || {}).t, 60), d: T((b || {}).d, 300) })).filter(b => b.t || b.d); return o.blocks.length ? o : null; }).filter(Boolean);
  return seances.length ? { nom: T(p.nom, 60).trim() || 'Programme de ton coach', sem: cR(p.sem, 1, 26, 4), freq: cR(p.freq, 1, 7, seances.length), seances, exo, miss } : null;
}
function coachProgBuild(pl, from) {
  const lvl = typeof userLvl === 'function' ? userLvl() : 1;
  return { id: CPID, coach: 1, nom: pl.nom, ic: '🎓', niv: lvl, obj: (S.profile || {}).obj || 'forme', sem: pl.sem, freq: pl.freq, mat: 'perso', desc: `Séances écrites pour toi par ${from}.`,
    prog: 'les charges écrites par ton coach sont affichées telles quelles ; quand il n’en a pas mis, l’appli les propose et les fait monter quand tu réussis.',
    seances: pl.seances.map(s => ({ nom: s.nom, sport: s.sport, coach: 1, ...(s.items ? { items: s.items.map(it => { const t = it.sets[0].sec != null; return { mv: it.mv, sets: it.sets.length, ...(t ? { sec: Math.max(...it.sets.map(z => z.sec || 0)) } : { reps: Math.max(...it.sets.map(z => z.reps || 0)) }), rest: it.rest, ...(it.ss ? { ss: true } : {}), ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.rir != null ? { rir: it.rir } : {}), cs: it.sets, cm: it.mv }; }) } : { blocks: s.blocks }) })) };
}
function coachProgInstall() { const G = S.coachProg; if (!G || !G.seances) return; const p = coachProgBuild(G, G.from || 'ton coach'), i = PROGRAMS.findIndex(x => x.id === CPID); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
// programme d’un envoi : du catalogue, ou écrit par le coach
function cMsgProg(m) { if (!m || !m.pid) return null; if (m.pid !== CPID) return PROGRAMS.find(x => x.id === m.pid) || null; const pl = coachPlanClean(m.plan); return pl ? Object.assign(coachProgBuild(pl, (S.myCoach || {}).n || (S.coach && S.coach.space && S.coach.space.n) || 'ton coach'), { pl }) : null; }
// séries d’un exercice écrit par le coach, au lancement (cs = prescription, cm = exercice prévu : si l’exercice a été remplacé pour ta santé, sa charge ne suit pas)
function coachSets(it) { if (!it.cs || it.mv !== it.cm) return null; return Array.from({ length: it.sets }, (_, k) => { const c = it.cs[Math.min(k, it.cs.length - 1)]; return c.sec != null ? { sec: c.sec, ...(c.kg ? { kg: c.kg } : {}), done: false } : { reps: c.reps, kg: c.kg || '', done: false }; }); }
const cItTxt = it => cPlanTxt(it.sets.map(z => [z.sec != null ? z.sec : z.reps || 0, +z.kg || 0]), it.sets[0].sec != null), cNm = (mv, pl) => ((pl && (pl.exo || []).find(x => x.id === mv)) || {}).n || mvName({ mv });
function cSeanceHtml(s, pl) { return `<div class="cpf"><b>${(SPORTS[s.sport] || SPORTS.muscu).ic} ${esc(s.nom)}</b>${s.items ? s.items.map(it => `<small>${it.ss ? '🔗 ' : ''}${esc(cNm(it.mv, pl))} <span class="mu">${cItTxt(it)}${it.rest ? ` · repos ${restTxt(it.rest)}` : ''}</span></small>`).join('') : (s.blocks || []).map(b => `<small>${esc(b.t)} <span class="mu">${esc(b.d)}</span></small>`).join('')}</div>`; }

const cTpls = () => (S.templates || []).filter(t => !t.bike && ((t.items || []).length || (!t.items && (t.blocks || []).some(b => b.d))));
function cPlanOf() { // séances cochées → contenu envoyé
  if (!CSF.sel.length) return CSF.plan; const T = CSF.sel.map(i => cTpls().find(t => t.id === i)).filter(Boolean), exo = new Set(), kg = cKgOn();
  const seances = T.map(t => ({ nom: t.nom, sport: t.sport, ...((t.items || []).length ? { items: t.items.map(it => { if (/^u_/.test(it.mv)) exo.add(it.mv); const W = cWork(it), tm = W.some(z => z.sec != null); return { mv: it.mv, rest: +it.rest || 0, ...(it.ss ? { ss: true } : {}), ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.rir != null ? { rir: it.rir } : {}), sets: W.map(z => ({ ...(tm ? { sec: +z.sec || 30 } : { reps: +z.reps || 10 }), ...(kg && +z.kg ? { kg: +z.kg } : {}) })) }; }) } : { blocks: t.blocks }) }));
  return coachPlanClean({ nom: CSF.nom || (T.length === 1 ? T[0].nom : `Programme de ${S.coach.space.n}`), sem: CSF.sem, freq: CSF.freq || T.length, seances, exo: (S.myExo || []).filter(x => exo.has(x.id)) });
}
// charges : envoyées d’office pour une séance écrite pour un client ; pour une séance type personnelle, ce sont TES charges → à toi de le demander
const cKgAny = () => CSF.sel.some(i => ((cTpls().find(t => t.id === i) || {}).items || []).some(it => it.sets.some(z => +z.kg))), cKgOn = () => (CSF.kg != null ? CSF.kg : CSF.sel.every(i => (cTpls().find(t => t.id === i) || {}).co));
// exercices qui toucheraient une zone douloureuse du client : prévenir le coach avant l’envoi (l’appli les remplacera de toute façon chez lui)
function cPainHit(d, pl) { const P = ((d && d.pain) || []).filter(p => p.lvl >= CPAIN), Z = Object.keys(ZONES).filter(z => P.some(p => p.z === ZONES[z])); if (!Z.length || !pl) return ''; const N = [...new Set(pl.seances.flatMap(s => s.items || []).filter(it => mvById(it.mv) && !isSoin(it) && zoneHit(it.mv, Z)).map(it => mvName(it)))]; return N.length ? `<div class="tip" style="border-color:rgba(244,63,94,.55)">🤕 ${esc(P.map(p => `${p.z} ${p.lvl}/10`).join(', '))} : ${esc(N.slice(0, 5).join(', '))}${N.length > 5 ? '…' : ''} ${N.length > 1 ? 'seront remplacés ou retirés' : 'sera remplacé ou retiré'} chez ${esc(cName(d))} tant que la douleur dure.</div>` : ''; }

// matériel que le client n’a pas (seulement s’il partage son profil)
function cMatHit(d, pl) {
  const M = d && d.prof && d.prof.mat; if (!M || !M.length || !pl) return ''; const own = S.profile.mat, N = []; S.profile.mat = M;
  try { pl.seances.flatMap(s => s.items || []).forEach(it => { const m = mvById(it.mv); if (m && !matOk(m) && !OPT_NOTE[it.mv] && !N.includes(m.n)) N.push(m.n); }); } finally { S.profile.mat = own; }
  return N.length ? `<div class="tip" style="border-color:rgba(245,158,11,.55)">🧰 ${esc(cName(d))} n’a pas le matériel pour : ${esc(N.slice(0, 5).join(', '))}${N.length > 5 ? '…' : ''}. L’appli proposera une version sans matériel quand elle existe.</div>` : '';
}

let CSF = null;
function coachSendForm(id, pre) {
  pre = pre || {}; const plan = pre.pid === CPID ? coachPlanClean(pre.plan) : null; Object.assign(CPK, { q: '', niv: '', mat: '', dur: '', obj: '', sel: pre.pid && pre.pid !== CPID ? pre.pid : '' });
  CSF = { id, to: [], mode: pre.mode || (plan ? 'mine' : pre.edit && !pre.pid ? 'msg' : 'cat'), sel: [], plan, nom: plan ? plan.nom : '', sem: plan ? plan.sem : 4, freq: plan ? plan.freq : 0, kg: null, note: pre.note || '', start: pre.start && pre.start > today() ? pre.start : today(), diff: pre.diff || '', edit: pre.edit ? 1 : 0, bil: pre.bil ? 1 : 0 };
  cForm();
}
function cCap() { if (!CSF) return; const v = i => { const e = $('#' + i); return e ? e.value : null; }; [['note', 'csM'], ['start', 'csS'], ['diff', 'csD'], ['nom', 'csNm'], ['sem', 'csW'], ['freq', 'csF']].forEach(([k, i]) => { const x = v(i); if (x != null) CSF[k] = k === 'sem' || k === 'freq' ? +x : x; }); }
function cForm() {
  const F = CSF, d = CDATA[F.id] || {}, nm = cName(d), keep = $('.sheet') && $('#csGo') ? $('.sheet').scrollTop : 0, O = (CLIST || []).filter(c => c.id !== F.id && CDATA[c.id]);
  const sel = (k, l, o) => `<select class="in" style="padding:8px" aria-label="${l}" onchange="cFilt('${k}',this.value)"><option value="">${l}</option>${o.map(([v, t]) => `<option value="${v}" ${String(CPK[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const cat = () => `<input class="in" type="search" value="${esc(CPK.q)}" placeholder="🔍 Chercher un programme (ex. débutant, course, dos)" aria-label="Chercher un programme" oninput="cFilt('q',this.value)">
    <div class="grid2" style="gap:6px;margin-top:6px">${sel('niv', 'Niveau', [[1, NIV[1]], [2, NIV[2]], [3, NIV[3]]])}${sel('mat', 'Matériel', Object.entries(CMATP))}${sel('dur', 'Durée', [['c', '30 min ou moins'], ['m', '30 à 45 min'], ['l', 'plus de 45 min']])}${sel('obj', 'Objectif', Object.entries({ forme: OBJ.forme, muscle: OBJ.muscle, force: OBJ.force, poids: OBJ.poids, endurance: OBJ.endurance, mobilite: OBJ.mobilite, sport: 'Sport' }))}</div>
    <div class="mu tiny" style="margin-top:6px;line-height:1.5">Le catalogue compte ${catCount().prog} programmes, plus les préparations à un sport et la rééducation : les trois sont rangés à part ci-dessous.</div>
    <div id="csList" style="max-height:42vh;overflow:auto;margin-top:4px">${cPickList()}</div><h3 class="sec">Aperçu</h3><div id="csPrev">${cPreview()}</div>`;
  const when = `<label class="f" style="margin-top:10px">Début du programme<input class="in" type="date" id="csS" value="${F.start}" min="${today()}"></label>`;
  sheet(`<h2>${F.bil ? '📝 Bilan de ' : F.edit ? 'Modifier l’envoi à ' : 'Envoyer à '}${esc(nm)}</h2>
    ${F.bil ? '' : `<div class="seg" role="tablist">${[['msg', 'Message'], ['cat', 'Catalogue'], ['mine', 'Mes séances']].map(([k, t]) => `<button role="tab" aria-selected="${F.mode === k}" class="${F.mode === k ? 'on' : ''}" onclick="cMode('${k}')">${t}</button>`).join('')}</div>`}
    ${F.mode === 'cat' ? cat() + when + `<label class="f">Difficulté<select class="in" id="csD"><option value="">Inchangée</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${+F.diff === n ? 'selected' : ''}>${n} ${['', '(très facile)', '(facile)', '(normale)', '(difficile)', '(très difficile)'][n]}</option>`).join('')}</select></label>` : F.mode === 'mine' ? cMineHtml(d) + when : ''}
    <label class="f">${F.bil ? 'Relis, corrige, ajoute ton conseil' : 'Message'}<textarea class="in" id="csM" rows="${F.bil ? 12 : 4}" maxlength="1000" placeholder="Ex. Super semaine ! Préviens-moi si quelque chose tire.">${esc(F.note)}</textarea></label>
    ${!F.edit && !F.bil && O.length ? `<details class="fin-more" ${F.to.length ? 'open' : ''}><summary>👥 Envoyer aussi à d’autres clients${F.to.length ? ` (${F.to.length})` : ''}</summary>${O.map(c => `<label class="row tgl"><span style="flex:1" class="small">${esc(cName(CDATA[c.id]))}</span><input type="checkbox" ${F.to.includes(c.id) ? 'checked' : ''} onchange="cTo('${c.id}',this.checked)"></label>`).join('')}</details>` : ''}
    <div id="csErr"></div><button class="btn pri w" id="csGo" onclick="coachSend('${F.id}'${F.edit ? ',1' : ''})">${cGoTxt()}</button>
    <p class="mu tiny" style="margin-top:8px;line-height:1.5">${F.edit ? 'Ton client verra la nouvelle version à la place de l’ancienne, marquée « modifié par ton coach ».' : 'Chiffré : seul ton client peut le lire. Un nouvel envoi remplace le précédent ; un programme qu’il n’a pas encore appliqué reste joint à ton message.'}</p>`);
  if (keep) { const el = $('.sheet'); if (el) el.scrollTop = keep; }
}
const cGoTxt = () => (CSF.edit ? 'Envoyer la version modifiée' : CSF.bil ? 'Envoyer le bilan' : CSF.to.length ? `Envoyer à ${CSF.to.length + 1} clients` : 'Envoyer');
function cMode(m) { cCap(); CSF.mode = m; cForm(); }
function cTo(id, on) { CSF.to = CSF.to.filter(x => x !== id); if (on) CSF.to.push(id); const b = $('#csGo'); if (b) b.textContent = cGoTxt(); }
function cSel(id) { cCap(); const was = CSF.sel.length, i = CSF.sel.indexOf(id); if (i >= 0) CSF.sel.splice(i, 1); else if (CSF.sel.length >= 7) return toast('7 séances au plus par programme'); else CSF.sel.push(id); if (!CSF.freq || CSF.freq === was) CSF.freq = CSF.sel.length; CSF.kg = null; haptic(8); cForm(); }
function cMineHtml(d) {
  const T = cTpls(), F = CSF, pl = cPlanOf(), n = F.sel.length;
  return `<div class="grid2"><button class="btn" onclick="cBuild()">${ic('plus')}Créer une séance</button><button class="btn ghost" onclick="cBuild(null,'course')">${ic('plus')}Séance cardio</button></div>
    ${F.plan && !n ? '<div class="mu small" style="margin:10px 2px 0">Séances déjà envoyées. Coche des séances ci-dessous pour les remplacer.</div>' : T.length ? `<div class="mu small" style="margin:12px 2px 6px">Coche une séance, ou plusieurs dans l’ordre de la semaine.</div>` : '<div class="card mu small" style="margin-top:10px;line-height:1.5">Tu n’as pas encore de séance. Crée-la une fois, tu pourras l’envoyer à tous tes clients.</div>'}
    ${T.slice().reverse().map(t => { const i = F.sel.indexOf(t.id); return `<div class="li cms${i >= 0 ? ' sel' : ''}"><button class="cms-b" role="checkbox" aria-checked="${i >= 0}" onclick="cSel('${t.id}')"><span class="cms-n">${i >= 0 ? i + 1 : ''}</span><span class="t"><b>${esc(t.nom)}</b><small>${esc((t.items || []).length ? t.items.map(mvName).slice(0, 4).join(', ') + (t.items.length > 4 ? '…' : '') : sessDesc(t))}</small></span></button><button class="btn sm ghost" onclick="cBuild('${t.id}')" aria-label="Modifier ${esc(t.nom)}">✏️</button></div>`; }).join('')}
    ${pl ? `<h3 class="sec">Le programme</h3><label class="f">Nom<input class="in" id="csNm" maxlength="60" value="${esc(F.nom)}" placeholder="${esc(pl.nom)}"></label>
    <div class="grid2"><label class="f">Séances par semaine<select class="in" id="csF" onchange="cCap()">${[1, 2, 3, 4, 5, 6, 7].map(k => `<option ${k === pl.freq ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label class="f">Pendant<select class="in" id="csW" onchange="cCap()">${[1, 2, 3, 4, 6, 8, 10, 12].concat([1, 2, 3, 4, 6, 8, 10, 12].includes(pl.sem) ? [] : [pl.sem]).map(k => `<option value="${k}" ${k === pl.sem ? 'selected' : ''}>${k} semaine${k > 1 ? 's' : ''}</option>`).join('')}</select></label></div>
    ${cKgAny() ? `<label class="row tgl"><span style="flex:1" class="small">Envoyer les charges écrites<br><span class="mu tiny">${cKgOn() ? 'ton client verra exactement ces kilos' : 'l’appli proposera des charges à son niveau'}</span></span><input type="checkbox" ${cKgOn() ? 'checked' : ''} onchange="cCap();CSF.kg=this.checked;cForm()"></label>` : '<div class="mu tiny" style="line-height:1.5">Charge vide : l’appli propose un poids à son niveau et le fait monter quand il réussit.</div>'}
    <div class="card" style="margin-top:8px">${pl.seances.map(s => cSeanceHtml(s, pl)).join('')}</div>${cPainHit(d, pl)}${cMatHit(d, pl)}` : ''}`;
}
// créer ou modifier une séance sans perdre l’envoi en cours : l’éditeur s’ouvre, puis on revient au formulaire
function cBuild(tid, sport) {
  cCap(); const t = tid && S.templates.find(x => x.id === tid), cardio = !t && sport; closeSheet();
  startLive(t ? t : { sport: cardio ? 'course' : 'muscu', nom: '', items: cardio ? null : [], blocks: cardio ? [{ t: 'Échauffement', d: '10 min' }, { t: 'Corps de séance', d: '' }, { t: 'Retour au calme', d: '5 min' }] : null }, { tplMode: true });
  if (L) { if (t) L.editId = tid; L.coachBack = 1; livePersist(); }
}
function cBuilt(tid) {
  if (!CSF || !S.coach || !S.coach.space) { if (tid) toast('Séance enregistrée 💾 : retrouve-la dans « Mes séances »', 3500); return; }
  const t = tid && cTpls().find(x => x.id === tid); if (t && !CSF.sel.includes(tid) && CSF.sel.length < 7) { CSF.sel.push(tid); CSF.freq = Math.max(+CSF.freq || 0, CSF.sel.length); } if (tid && !t) toast('Séance vide : ajoute au moins un exercice', 3000);
  CSF.mode = 'mine'; cForm();
}
// envoi vérifié : « Envoyé » seulement si le serveur renvoie bien ce dépôt, lisible avec la clé
async function coachSend(id, edit) {
  cCap(); const C = S.coach.space, F = CSF, plan = F.mode === 'mine' ? cPlanOf() : null, pid = plan ? CPID : F.mode === 'cat' ? CPK.sel || null : null;
  const o = { v: 2, edit: edit ? 1 : 0, pid, diff: F.mode === 'cat' ? +F.diff || null : null, start: F.start || today(), note: F.note.trim().slice(0, 1000), from: C.n, ...(plan ? { plan: { nom: plan.nom, sem: plan.sem, freq: plan.freq, seances: plan.seances, ...(plan.exo.length ? { exo: plan.exo } : {}) } } : {}), ...(F.bil ? { bil: 1 } : {}) };
  if (F.mode === 'mine' && !plan) return toast('Coche ou crée au moins une séance'); if (!o.pid && !o.note) return toast('Choisis un programme ou écris un message');
  const b = $('#csGo'), T = [id, ...(edit ? [] : F.to)], bad = []; let kept = 0, err = ''; if (b) { b.disabled = true; b.textContent = 'Envoi…'; }
  for (const w of T) {
    try {
      let q = o; if (!o.pid && !edit) { const cur = await cGet(`/coach/${C.id}/msg`, C.k, { 'X-Member': w }); if (cur && cur.pid && !['applique', 'refuse'].includes(cur._st)) { q = { ...o, pid: cur.pid, start: cur.start, diff: cur.diff, ...(cur.plan ? { plan: cur.plan } : {}) }; kept++; } }
      const r = await cPut(`/coach/${C.id}/msg`, q, C.k, { 'X-Member': w }), back = await cGet(`/coach/${C.id}/msg`, C.k, { 'X-Member': w }).catch(() => null);
      if (!r.t || (back && back._t === r.t && (back.note !== q.note || back.pid !== q.pid || JSON.stringify(back.plan || 0) !== JSON.stringify(q.plan || 0)))) throw new Error('dépôt non vérifié'); // relecture plus ancienne = cache du serveur (60 s), le dépôt est bien fait
      CHIST[w] = null; const c = (CLIST || []).find(x => x.id === w); if (c) Object.assign(c, { mt: r.t, mr: 0, mrc: 0, mst: '', msa: 0 }); if (F.bil) (S.coach.bil = S.coach.bil || {})[w] = today(); cDone(w, 1);
    } catch (e) { bad.push(w); err = cErr(e); }
  }
  if (bad.length) { // le texte est gardé ; seuls les clients qui n’ont rien reçu restent dans l’envoi
    F.id = bad[0]; F.to = bad.slice(1); if (T.length > 1) cForm(); const z = $('#csErr'), b2 = $('#csGo'); if (z) z.innerHTML = `<div class="tip" style="border-color:rgba(244,63,94,.6);margin-bottom:8px">⚠️ ${T.length > 1 ? `Envoyé à ${T.length - bad.length} sur ${T.length}. Pas envoyé à ${bad.map(w => esc(cName(CDATA[w]))).join(', ')}` : 'Pas envoyé'} : ${esc(err)}. Ton texte est gardé, réessaie.</div>`; if (b2) { b2.disabled = false; b2.textContent = 'Réessayer l’envoi'; } return;
  }
  CSF = null; closeSheet(); render(); toast(`✅ ${T.length > 1 ? `Envoyé à ${T.length} clients` : 'Envoyé'} : visible à la prochaine ouverture de l’appli${kept ? `. ${kept > 1 ? 'Leur' : 'Son'} programme en attente est resté joint` : ''}`, 4500); setTimeout(coachLoad, 1500);
}
function cPick(id) { CPK.sel = id; if (CSF && CSF.mode !== 'cat' && id) return cMode('cat'); const a = $('#csList'), b = $('#csPrev'); if (a) a.innerHTML = cPickList(); if (b) b.innerHTML = cPreview(); }

// ---------- 6. le bilan de la semaine : calculé par l’appli (règles, pas d’IA), relu par le coach ----------
const cIn = (d, a, b) => (d.sessions || []).filter(s => { const n = daysSince(s.d); return n >= a && n < b; });
// progrès : même exercice, même façon de faire (tempo lent ou non), meilleure série des 7 derniers jours contre les semaines d’avant
function cGains(d) {
  const best = L => { const B = {}; L.forEach(s => (s.x || []).forEach(x => { const k = x.m + '|' + x.w + '|' + x.t; x.d.forEach(([r, kg]) => { const v = kg && !x.t ? kg * (1 + r / 30) : r + kg / 1000; if (r && (!B[k] || v > B[k].v)) B[k] = { v, r, kg, n: x.n, t: x.t }; }); })); return B; };
  const N = best(cIn(d, 0, 7)), O = best(cIn(d, 7, 90)), T = z => (z.kg ? `${z.r}${cUn(z.t)} à ${kgTxt(z.kg)} kg` : `${z.r}${z.t ? ' s' : ' répétitions'}`);
  return Object.keys(N).filter(k => O[k] && !!O[k].kg === !!N[k].kg && N[k].v > O[k].v * 1.005).sort((a, b) => N[b].v / O[b].v - N[a].v / O[a].v).slice(0, 3).map(k => `${N[k].n} : ${T(N[k])} (avant ${T(O[k])})`);
}
function cBilanTxt(d) {
  const A = cIn(d, 0, 7), B = cIn(d, 7, 14), n = A.length, min = A.reduce((a, s) => a + (s.dur || 0), 0), R = A.filter(s => s.rpe), J = d.prof && d.prof.jours, X = A.flatMap(s => s.x || []), k = X.reduce((a, x) => a + x.k, 0), f = X.reduce((a, x) => a + x.d.length, 0), G = cGains(d), P = (d.pain || []).filter(p => p.lvl > 0), L = [`Salut ${cName(d)} ! Voici ta semaine.`, ''];
  L.push(`✅ ${n} séance${n > 1 ? 's' : ''}${J ? ` sur ${J} visée${J > 1 ? 's' : ''}` : ''}${min ? `, ${hmin(min)} au total` : ''}${B.length ? ` (contre ${B.length} la semaine d’avant)` : ''}`);
  if (R.length) L.push(`💪 Effort moyen : ${fr(R.reduce((a, s) => a + s.rpe, 0) / R.length, 1).replace(/,0$/, '')}/10`); if (k) L.push(`🎯 ${f} série${f > 1 ? 's' : ''} faite${f > 1 ? 's' : ''} sur ${k}`);
  if (G.length) L.push('', '📈 Tes progrès', ...G.map(g => '• ' + g)); if (P.length) L.push('', `🩹 À surveiller : ${P.map(p => `${p.z.toLowerCase()} ${p.lvl}/10`).join(', ')}`);
  L.push('', 'Mon conseil pour la suite : '); return L.join('\n').slice(0, 1000);
}
// proposé une fois par semaine : au moins une séance cette semaine, et 5 jours de recul
function cBilanDue() { return (CLIST || []).map(c => ({ c, d: CDATA[c.id] })).filter(({ c, d }) => d && cIn(d, 0, 7).length && Math.max(...d.sessions.map(s => daysSince(s.d))) >= 5 && !(((S.coach || {}).bil || {})[c.id] && daysSince(S.coach.bil[c.id]) < 7)); }
function cBilan(id) { const d = CDATA[id]; if (d) coachSendForm(id, { mode: 'msg', bil: 1, note: cBilanTxt(d) }); }
function cBilans() { const B = cBilanDue(); sheet(`<h2>📝 Bilans de la semaine</h2><p class="mu small" style="line-height:1.5">Chaque bilan est rédigé à partir de ce que ton client partage. Relis-le, ajoute ton conseil, envoie.</p>${B.map(({ c, d }) => `<button class="li" onclick="cBilan('${c.id}')"><span class="em">📝</span><span class="t"><b>${esc(cName(d))}</b><small>${cIn(d, 0, 7).length} séance${cIn(d, 0, 7).length > 1 ? 's' : ''} cette semaine${cGains(d).length ? ` · ${cGains(d).length} progrès` : ''}</small></span>${ic('right')}</button>`).join('') || '<div class="mu small">Tout est envoyé ✅</div>'}`); }
