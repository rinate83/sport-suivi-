// ===================== v12.2 — chaque onglet plus simple =====================
// Accueil : alerte récupération dans la carte du jour · S’entraîner : démarrage en 3 questions, favoris
// Bouton + : saisie express en 2 appuis, « refaire comme la dernière fois » · Progrès : résumé du mois, comparer depuis l’historique
// Profil : 3 blocs + rappels d’infos à mettre à jour
// ---------------------------------------------------------------------------------

// ---------- Accueil : une ligne d’alerte utile, au plus ----------
function todayAlert(nx) {
  const R = muscleRecov();
  if (nx && nx.s && nx.s.items) {
    const Z = [...new Set(nx.s.items.filter(it => { const m = mvById(it.mv); return m && m.cat === 'force' && !(typeof isWarm === 'function' && isWarm(it)); }).flatMap(it => (mvById(it.mv) || {}).pk || []))].filter(k => R[k] < 50).sort((a, b) => R[a] - R[b]);
    if (Z.length) return `<div class="today-al" onclick="recovSheet()">🔋 ${Z.slice(0, 2).map(k => `${ZN[k]} ${R[k]} %`).join(' · ')} : pas encore récupéré${Z.length > 1 ? 's' : ''}, allégez ou prenez « Autre séance »</div>`;
  }
  const tired = Object.entries(R).filter(([k, v]) => v < 40 && ['quadris', 'pecs', 'dorsaux', 'ischios', 'fessiers', 'epaules'].includes(k));
  if (!nx && tired.length) return `<div class="today-al" onclick="recovSheet()">🔋 ${tired.slice(0, 2).map(([k, v]) => `${ZN[k]} ${v} %`).join(' · ')} : la séance du jour les épargnera</div>`;
  return '';
}

// ---------- Saisie express : le sport, puis la durée = enregistré ----------
let EXL = { sp: '', d: 0 };
function expressLog() {
  const P = [...new Set([...(typeof practiced === 'function' ? practiced() : []), ...S.sessions.slice(-30).map(s => s.sport), 'course', 'muscu', 'velo', 'marche'])].filter(k => SPORTS[k]).slice(0, 8);
  if (!EXL.sp || !P.includes(EXL.sp)) EXL.sp = P[0];
  const dl = EXL.d ? 'hier' : 'aujourd’hui';
  sheet(`<h2>✍️ Séance déjà faite</h2><p class="mu small">1. Le sport · 2. La durée : c’est enregistré (${dl}). Le détail reste facultatif.</p>
    <div class="exl-g">${P.map(k => `<button class="${EXL.sp === k ? 'on' : ''}" onclick="EXL.sp='${k}';expressLog()"><span>${SPORTS[k].ic}</span>${esc(SPORTS[k].nom)}</button>`).join('')}</div>
    <h3 class="sec">Durée</h3><div class="exl-d">${[15, 20, 30, 45, 60, 75, 90, 120].map(m => `<button onclick="exlSave(${m})">${hmin(m)}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="chip ${EXL.d ? '' : 'on'}" onclick="EXL.d=0;expressLog()">Aujourd’hui</button><button class="chip ${EXL.d ? 'on' : ''}" onclick="EXL.d=1;expressLog()">Hier</button>
    <button class="btn ghost sm" style="margin-left:auto" onclick="logForm(EXL.sp${EXL.d ? ",ymd(new Date(Date.now()-864e5))" : ''})">Plus de détails…</button></div>`);
}
function exlSave(min) {
  const sp = EXL.sp, d = EXL.d ? ymd(new Date(Date.now() - 864e5)) : today();
  closeSheet(); addSession({ id: uid(), date: d, sport: sp, nom: SPORTS[sp].nom, dur: min, quick: 1 });
  setTimeout(() => toast(`✅ ${SPORTS[sp].nom} · ${hmin(min)} enregistré — touchez la séance dans l’historique pour ajouter des détails`, 4000), 400);
}

// ---------- Refaire comme la dernière fois ----------
function lastOf(pred) { return [...S.sessions].filter(pred).sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)))[0]; }
function redoSess(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return toast('Séance introuvable');
  closeSheet();
  if (s.items && s.items.length) return startLive({ sport: s.sport, nom: s.nom, items: JSON.parse(JSON.stringify(s.items)).map(it => ({ ...it, sets: (it.sets || []).filter(z => z.w !== 'E').map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec })) })) });
  if (s.blocks && s.blocks.length) return startLive({ sport: s.sport, nom: s.nom, items: null, blocks: JSON.parse(JSON.stringify(s.blocks)) });
  if (s.trk && typeof gpsSheet === 'function') return gpsSheet();
  logForm(s.sport);
}
function redoLast() {
  const s = lastOf(x => (x.items && x.items.length) || (x.blocks && x.blocks.length)); if (!s) return toast('Aucune séance à refaire pour l’instant');
  redoSess(s.id);
}
const redoLine = () => { const s = lastOf(x => (x.items && x.items.length) || (x.blocks && x.blocks.length)); return s ? `<button class="li" onclick="redoSess('${s.id}')"><span class="em">🔁</span><span class="t"><b>Refaire comme la dernière fois</b><small>${esc(s.nom || SPORTS[s.sport].nom)} · ${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}${s.items ? ' · charges reprises' : ''}</small></span>${ic('play')}</button>` : ''; };

// ---------- Favoris ----------
const favList = () => (S.favs = S.favs || []);
const favIs = (k, id) => favList().some(f => f.k === k && f.id === id);
function favToggle(k, id, ev) {
  if (ev) ev.stopPropagation(); const L = favList(), i = L.findIndex(f => f.k === k && f.id === id);
  if (i >= 0) { L.splice(i, 1); toast('Retiré des favoris'); } else { if (L.length >= 8) return toast('8 favoris au maximum : retirez-en un d’abord'); L.push({ k, id }); toast('⭐ Ajouté aux favoris (S’entraîner › Démarrer)'); }
  save(); haptic(8); const b = $('#favB'); if (b) b.outerHTML = favBtn(k, id);
}
const favBtn = (k, id) => `<button id="favB" class="fav-b ${favIs(k, id) ? 'on' : ''}" aria-label="${favIs(k, id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}" onclick="favToggle('${k}','${id}',event)">${favIs(k, id) ? '★' : '☆'}</button>`;
function favInfo(f) {
  if (f.k === 'wod') { const w = (typeof WODS !== 'undefined' ? WODS : []).find(x => x.id === f.id); return w && { e: '🔥', n: w.n, d: 'WOD', a: `wodSheet('${w.id}')` }; }
  if (f.k === 'prog') { const p = PROGRAMS.find(x => x.id === f.id); return p && { e: p.ic || '📋', n: p.nom, d: 'Programme', a: `openProg('${p.id}')` }; }
  if (f.k === 'sess') { const s = S.sessions.find(x => x.id === f.id); return s && { e: (SPORTS[s.sport] || SPORTS.autre).ic, n: s.nom || SPORTS[s.sport].nom, d: 'Séance à refaire', a: `redoSess('${s.id}')` }; }
  if (f.k === 'tpl') { const t = (S.templates || []).find(x => x.id === f.id); return t && { e: (SPORTS[t.sport] || SPORTS.autre).ic, n: t.nom, d: 'Séance type', a: `startLive(JSON.parse(JSON.stringify(S.templates.find(x=>x.id==='${t.id}'))))` }; }
  return null;
}
function favHtml() {
  const F = favList().map(f => [f, favInfo(f)]).filter(x => x[1]);
  if (!F.length) return `<div class="mu tiny" style="margin:10px 4px 0">⭐ Astuce : touchez l’étoile d’un WOD, d’un programme ou d’une séance passée pour l’épingler ici.</div>`;
  return `<h3 class="sec">⭐ Mes favoris</h3><div class="fav-g">${F.map(([f, x]) => `<button onclick="${x.a}"><span>${x.e}</span><b>${esc(x.n)}</b><small>${x.d}</small></button>`).join('')}</div>`;
}

// ---------- Démarrage en 3 questions ----------
let QS = { min: 30, mat: 'mine', obj: 'renfo' };
const QS_MAT = [['mine', '🎒 Mon matériel'], ['aucun', '🏠 Rien'], ['halteres', '🏋️ Haltères'], ['kb', '🔔 Kettlebell'], ['salle', '🏟️ Salle']];
const QS_OBJ = [['renfo', '💪 Renfo'], ['cardio', '🔥 Cardio'], ['mobi', '🧘 Mobilité'], ['mix', '⚡ Un peu de tout']];
function qsSheet() {
  const C = (A, key) => A.map(([k, l]) => `<button class="chip ${QS[key] === k ? 'on' : ''}" onclick="QS.${key}=${typeof k === 'number' ? k : `'${k}'`};qsSheet()">${l}</button>`).join('');
  sheet(`<h2>▶️ Je m’entraîne maintenant</h2>
    <h3 class="sec">1. Combien de temps ?</h3><div class="chips" style="flex-wrap:wrap">${C([[15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 h']], 'min')}</div>
    <h3 class="sec">2. Avec quoi ?</h3><div class="chips" style="flex-wrap:wrap">${C(QS_MAT, 'mat')}</div>
    <h3 class="sec">3. Pour quoi ?</h3><div class="chips" style="flex-wrap:wrap">${C(QS_OBJ, 'obj')}</div>
    <div id="qsOut" style="margin-top:14px">${qsPlan()}</div>`);
}
// matériel choisi le temps du calcul seulement
function qsWithMat(fn) { const M0 = S.profile.mat; if (QS.mat !== 'mine') S.profile.mat = QS.mat === 'salle' ? ['salle'] : [QS.mat]; try { return fn(); } finally { S.profile.mat = M0; } }
let QS_S = null;
function qsPlan() {
  const lvl = isNewbie() ? 1 : ((S.tests.at(-1) || {}).level || 2);
  if (QS.obj === 'renfo') {
    const D = qsWithMat(() => { const a = DAY.alt, pg = S.prog; DAY.alt = 0; delete S.prog; try { return dayPlan(QS.min); } finally { DAY.alt = a; if (pg) S.prog = pg; } }); QS_S = D.s;
    return `<div class="card"><b>${esc(D.s.nom)}</b><div class="mu small" style="margin:4px 0 8px">${D.s.items.length} exercices · ~${QS.min} min</div>${D.s.items.map(it => `<div class="small" style="padding:3px 0">• ${esc(mvName(it))} <span class="mu">${it.sets}×${it.sec ? it.sec + ' s' : it.reps}</span></div>`).join('')}</div>
      <button class="btn pri w" style="margin-top:10px" onclick="qsGo()">${ic('play')}C’est parti</button>`;
  }
  if (QS.obj === 'mobi') {
    const P = PROGRAMS.filter(p => p.obj === 'mobilite' || /mobil|souplesse|étir/i.test(p.nom)).flatMap(p => (p.weeks ? p.weeks.flat() : p.seances).map(s => ({ p, s }))).filter(x => x.s.items && x.s.items.length);
    const pick = P.sort((a, b) => Math.abs(estDur(a.s.items) - QS.min) - Math.abs(estDur(b.s.items) - QS.min))[0];
    if (!pick) return '<div class="mu small">Aucune séance de mobilité trouvée.</div>';
    QS_S = JSON.parse(JSON.stringify(pick.s));
    return `<div class="card"><b>${esc(pick.s.nom)}</b><div class="mu small" style="margin:4px 0 8px">${esc(pick.p.nom)} · ~${estDur(pick.s.items)} min</div>${pick.s.items.slice(0, 8).map(it => `<div class="small" style="padding:3px 0">• ${esc(mvName(it))}</div>`).join('')}</div>
      <button class="btn pri w" style="margin-top:10px" onclick="qsGo()">${ic('play')}C’est parti</button>`;
  }
  // cardio / mixte : WOD adaptés au temps, au matériel et au niveau
  const M = QS.mat === 'mine' ? S.profile.mat || [] : QS.mat === 'salle' ? ['salle'] : [QS.mat];
  const okMat = w => w.mat.every(m => m === 'aucun' || m === 'gilet' || m === 'sac' || (m === 'kb' && (M.includes('kb') || M.includes('halteres'))) || (m === 'halteres' && M.includes('halteres')) || M.includes('salle'));
  const len = w => w.dur || w.cap || 20, L = WODS.filter(w => okMat(w) && len(w) <= QS.min + 5 && w.niv <= Math.max(2, lvl + 1) && (QS.obj === 'mix' ? ['amrap', 'emom', 'time'].includes(w.type) : true))
    .sort((a, b) => Math.abs(len(a) - QS.min) - Math.abs(len(b) - QS.min) || a.niv - b.niv).slice(0, 4);
  QS_S = null;
  return (L.length ? L.map(w => `<button class="li" onclick="wodSheet('${w.id}')"><span class="em">${WOD_CAT[w.cat][0]}</span><span class="t"><b>${esc(w.n)}</b><small>${WOD_TYPE[w.type][1]} · ${len(w)} min · ${'●'.repeat(w.niv)}</small></span>${ic('right')}</button>`).join('') : '<div class="mu small">Aucun WOD ne correspond : essayez plus de temps ou un autre matériel.</div>')
    + `<button class="btn ghost w" style="margin-top:8px" onclick="closeSheet();guideSheet()">🎧 Ou un cardio guidé à la voix (course, vélo, rameur)</button>`;
}
function qsGo() { if (!QS_S) return; const s = JSON.parse(JSON.stringify(QS_S)); closeSheet(); startLive(s); }

// ---------- Progrès : le mois en une phrase ----------
function monthLine() {
  const t = today(), m0 = t.slice(0, 8) + '01', dn = +t.slice(8), pd = new Date(parseD(m0)); pd.setMonth(pd.getMonth() - 1);
  const pm0 = ymd(pd), pmEnd = ymd(new Date(pd.getFullYear(), pd.getMonth(), Math.min(dn, new Date(pd.getFullYear(), pd.getMonth() + 1, 0).getDate())));
  const A = S.sessions.filter(s => s.date >= m0 && s.date <= t), B = S.sessions.filter(s => s.date >= pm0 && s.date <= pmEnd);
  if (!A.length && !B.length) return '';
  const min = L => L.reduce((a, s) => a + (+s.dur || 0), 0), dm = min(B) ? Math.round((min(A) / min(B) - 1) * 100) : null;
  let force = null; try { const P = progList(84).filter(Boolean); if (P.length >= 2) force = Math.round(P.reduce((a, p) => a + p.pc, 0) / P.length); } catch (e) {}
  const prs = A.reduce((a, s) => a + ((sessStats(s) || {}).prs || []).length, 0);
  const bits = [`<b>${A.length} séance${A.length > 1 ? 's' : ''}</b>${dm != null ? ` (${dm >= 0 ? '+' : ''}${dm} % de temps vs ${pd.toLocaleDateString('fr-FR', { month: 'long' })} à la même date)` : ''}`];
  if (force != null) bits.push(`force ${force >= 0 ? '+' : ''}${force} % en 12 semaines sur vos exercices réguliers`);
  if (prs) bits.push(`${prs} record${prs > 1 ? 's' : ''} battu${prs > 1 ? 's' : ''}`);
  return `<div class="card month-l">📅 <b class="cap1">${new Date().toLocaleDateString('fr-FR', { month: 'long' })}</b> : ${bits.join(' · ')}.</div>`;
}

// ---------- Historique : cocher 2 séances pour les comparer ----------
let CMPSEL = null;
function cmpMode() { CMPSEL = CMPSEL ? null : []; toast(CMPSEL ? 'Touchez 2 séances du même sport' : 'Comparaison annulée'); histRun(); const b = $('#cmpMB'); if (b) b.classList.toggle('on', !!CMPSEL); }
function cmpTap(id) {
  if (!CMPSEL) return openSession(id); const i = CMPSEL.indexOf(id); if (i >= 0) CMPSEL.splice(i, 1); else CMPSEL.push(id);
  if (CMPSEL.length === 2) { const [a, b] = CMPSEL; CMPSEL = null; const sa = S.sessions.find(x => x.id === a), sb = S.sessions.find(x => x.id === b); histRun(); const mb = $('#cmpMB'); if (mb) mb.classList.remove('on');
    if (sa.sport !== sb.sport) return toast('Choisissez deux séances du même sport'); return cmpSheet(a, b); }
  histRun();
}

// ---------- Profil : infos à mettre à jour ----------
function staleCard() {
  const out = [], lastW = (S.body || []).filter(b => +b.poids).map(b => b.date).sort().at(-1);
  if (S.sessions.length >= 5 && (!lastW || daysSince(lastW) > 60) && !S.profile.poidsLock) out.push([`⚖️ Poids ${lastW ? 'pas mis à jour depuis ' + Math.round(daysSince(lastW) / 30) + ' mois' : 'jamais pesé dans l’appli'}`, 'Il sert aux calories et aux charges au poids du corps.', 'mesStart()']);
  const t = S.tests.at(-1); if (t && daysSince(t.date) > 56) out.push([`🧪 Dernier test il y a ${Math.round(daysSince(t.date) / 7)} semaines`, 'Il recale vos programmes sur votre niveau actuel.', 'startTest()']);
  const pr = S.profile; if (!(pr.mat || []).length) out.push(['🎒 Matériel non renseigné', 'Pour ne recevoir que des exercices faisables chez vous.', 'matSheet()']);
  if (!out.length) return '';
  return `<div class="card stale"><b>🔄 À mettre à jour</b>${out.map(([b, d, a]) => `<button class="li" style="margin-top:6px" onclick="${a}"><span class="t"><b>${b}</b><small>${d}</small></span>${ic('right')}</button>`).join('')}</div>`;
}
const profBlock = (t, d) => `<div class="prof-bl"><h2>${t}</h2>${d ? `<div class="mu small">${d}</div>` : ''}</div>`;
// ---------- Mon matériel : réglable à tout moment (avant : seulement via le test ou le créateur) ----------
const MAT_ALL = [['aucun', '🏠 Rien (maison)'], ['halteres', '🏋️ Haltères'], ['kb', '🔔 Kettlebell'], ['barre', '🪜 Barre de traction'], ['elastique', '🟢 Élastiques'], ['salle', '🏟️ Salle de sport'], ['piscine', '🏊 Piscine'], ['velo', '🚴 Vélo']];
function matSheet() {
  const M = S.profile.mat || [];
  sheet(`<h2>🎒 Mon matériel</h2><p class="mu small">Les séances du jour, programmes, WOD et le créateur ne proposent que ce que vous pouvez faire.</p>
    <div class="chips" style="flex-wrap:wrap;margin-top:8px">${MAT_ALL.map(([k, l]) => `<button class="chip ${M.includes(k) ? 'on' : ''}" onclick="matTog('${k}')">${l}</button>`).join('')}</div>
    <button class="btn pri w" style="margin-top:14px" onclick="closeSheet();render()">${ic('check')}C’est bon</button>`);
}
function matTog(k) { const M = S.profile.mat = (S.profile.mat || []).slice(), i = M.indexOf(k); if (i >= 0) M.splice(i, 1); else M.push(k); if (!M.length) M.push('aucun'); save(); matSheet(); }
const matLine = () => { const M = S.profile.mat || []; return `<button class="li" onclick="matSheet()"><span class="em">🎒</span><span class="t"><b>Mon matériel</b><small>${M.length ? MAT_ALL.filter(([k]) => M.includes(k)).map(([, l]) => l.replace(/^\S+ /, '')).join(', ') : 'Non renseigné'}</small></span>${ic('right')}</button>`; };

// ---------- Chrono des séances guidées sauvegardé (rameur par blocs, abdos 8 min, cardio guidé) ----------
const TMKEY = 'bog_timer'; let TM_LIVE = false;
const TM_IV = setInterval(() => {
  const k = typeof CT !== 'undefined' && CT ? 'ct' : typeof AB !== 'undefined' && AB ? 'ab' : typeof GD !== 'undefined' && GD ? 'gd' : '';
  if (!k) { if (TM_LIVE) { TM_LIVE = false; try { localStorage.removeItem(TMKEY); } catch (e) {} } return; }
  const o = { ct: CT, ab: AB, gd: GD }[k], c = {}; Object.keys(o).forEach(x => { if (x !== 'iv') c[x] = o[x]; });
  try { localStorage.setItem(TMKEY, JSON.stringify({ k, o: c, rem: Math.max(0, o.pause ? o.left : o.end - Date.now()), at: Date.now() })); TM_LIVE = true; } catch (e) {}
}, 2000); if (TM_IV && TM_IV.unref) TM_IV.unref(); // (tests Node : ne bloque pas la fin)
function timerCheck() {
  let t = null; try { t = JSON.parse(localStorage.getItem(TMKEY)); } catch (e) {} if (!t || TM_LIVE) return;
  if (Date.now() - t.at > 3 * 36e5 || (t.k === 'ct' && !L)) { try { localStorage.removeItem(TMKEY); } catch (e) {} return; }
  const ph = t.o.ph[t.o.i] || [], nm = t.k === 'gd' ? ph[0] : t.k === 'ab' ? (ph[0] === 'w' ? ABS8[ph[2]].n : 'Pause') : (ph[0] === 'w' ? 'Effort' : 'Récupération');
  const lab = { ct: '⏳ Minuteur du rameur', ab: '💪 Abdos 8 min', gd: '🎧 Cardio guidé' }[t.k];
  sheet(`<h2>⏯ Chrono interrompu retrouvé</h2><p class="mu small">${lab} · étape ${t.o.i + 1}/${t.o.ph.length} : <b>${esc(nm || '')}</b>, ${mmss(t.rem / 1000)} restantes.</p>
    <button class="btn pri w" style="margin-top:10px" onclick="timerResume()">${ic('play')}Reprendre là où j’en étais</button>
    <button class="btn ghost w" style="margin-top:8px" onclick="localStorage.removeItem('${TMKEY}');closeSheet()">Non merci</button>`);
}
function timerResume() {
  let t = null; try { t = JSON.parse(localStorage.getItem(TMKEY)); } catch (e) {} closeSheet(); if (!t) return;
  const o = t.o; o.i--; o.pause = false; awakeOn();
  if (t.k !== 'ct' && !$('#guide')) { const el = document.createElement('div'); el.id = 'guide'; el.className = 'guide'; document.body.appendChild(el); }
  if (t.k === 'ct') { CT = o; ctNext(); CT.iv = setInterval(ctTick, 250); }
  else if (t.k === 'ab') { AB = o; abs8Next(); AB.iv = setInterval(abs8Tick, 100); }
  else { GD = o; guideNext(); GD.iv = setInterval(guideTick, 250); }
  o.end = Date.now() + t.rem; o.left = t.rem; o.pause = true; TM_LIVE = true; // repris en pause : appuyez sur lecture quand vous êtes prêt
  if (t.k === 'ct') renderLive(); else if (t.k === 'ab') abs8Draw(); else guideDraw();
  toast('⏯ Repris en pause : appuyez sur ▶ quand vous êtes prêt', 3500);
}
