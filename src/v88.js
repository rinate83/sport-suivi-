/* v11.1 — Navigation plus simple : historique complet, « S’entraîner » en 3 onglets, menu ＋ avec recherche,
   carte « Où trouver quoi ? », recherche visible et à jour */

// ---------- recherche visible en haut de « S’entraîner » ----------
function trainSearch() {
  return `<button class="in" style="display:flex;align-items:center;gap:8px;text-align:left;color:var(--mu);margin:0 0 10px;cursor:pointer" onclick="SRCH='';searchSheet()">🔍 <span>Exercice, programme, fonction…</span></button>`;
}

// ---------- Progrès › Historique : toutes les séances, par mois, filtrables ----------
let HIST_SP = '', HIST_Q = '', HIST_N = 40;
function histList() {
  const q = srchNorm(HIST_Q || ''), w = q.split(/\s+/).filter(Boolean);
  return [...S.sessions].filter(s => (!HIST_SP || s.sport === HIST_SP) && (!w.length || (n => w.every(x => n.includes(x)))(srchNorm([s.nom, (SPORTS[s.sport] || {}).nom, s.notes, ...(s.items || []).map(it => mvName(it))].join(' ')))))
    .sort((a, b) => b.date.localeCompare(a.date) || (+b.ts || 0) - (+a.ts || 0));
}
function histRows() {
  const L = histList(); if (!L.length) return `<div class="card empty"><div class="e">📜</div>${S.sessions.length ? 'Aucune séance ne correspond.' : 'Aucune séance pour l’instant.'}<br><button class="btn pri" style="margin-top:10px" onclick="logForm()">✍️ Ajouter une séance déjà faite</button></div>`;
  let h = '', cur = '';
  L.slice(0, HIST_N).forEach(s => { const m = s.date.slice(0, 7); if (m !== cur) { cur = m; const ML = L.filter(x => x.date.startsWith(m)), min = ML.reduce((a, x) => a + (+x.dur || 0), 0);
      h += `<h3 class="sec cap1" style="margin-top:14px">${parseD(m + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })} <span class="mu tiny" style="font-weight:400;text-transform:none">${ML.length} séance${ML.length > 1 ? 's' : ''}${min ? ' · ' + hmin(min) : ''}</span></h3>`; }
    h += CMPSEL ? sessRow(s).replace(`onclick="openSession('${s.id}')"`, `onclick="cmpTap('${s.id}')"`).replace('<button class="li"', `<button class="li ${CMPSEL.includes(s.id) ? 'sel' : ''}"`) : sessRow(s); });
  if (CMPSEL) h = `<div class="card cmp-hint">⚖️ Touchez ${CMPSEL.length ? '1 autre séance' : '2 séances'} du même sport à comparer <button class="btn sm ghost" onclick="cmpMode()">Annuler</button></div>` + h;
  if (L.length > HIST_N) h += `<button class="btn ghost w" style="margin-top:10px" onclick="HIST_N+=60;histRun()">Voir les séances plus anciennes (${L.length - HIST_N})</button>`;
  return h;
}
function histRun() { const e = $('#histL'); if (e) e.innerHTML = histRows(); const c = $('#histC'); if (c) c.textContent = histCount(); }
function histCount() { const L = histList(), min = L.reduce((a, x) => a + (+x.dur || 0), 0); return `${L.length} séance${L.length > 1 ? 's' : ''}${min ? ' · ' + hmin(min) : ''}`; }
function histHtml() {
  const cnt = {}; S.sessions.forEach(s => cnt[s.sport] = (cnt[s.sport] || 0) + 1); const sps = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
  return `<input class="in" type="search" placeholder="🔍 Rechercher : nom, sport, exercice…" value="${esc(HIST_Q)}" oninput="HIST_Q=this.value;HIST_N=40;histRun()" style="margin:12px 0 8px">
    ${sps.length > 1 ? `<div class="chips" style="flex-wrap:wrap;gap:6px"><button class="chip ${HIST_SP ? '' : 'on'}" onclick="HIST_SP='';HIST_N=40;render()">Tous (${S.sessions.length})</button>${sps.map(k => `<button class="chip ${HIST_SP === k ? 'on' : ''}" onclick="HIST_SP='${k}';HIST_N=40;render()">${(SPORTS[k] || SPORTS.autre).ic} ${esc((SPORTS[k] || SPORTS.autre).nom)} (${cnt[k]})</button>`).join('')}</div>` : ''}
    <div class="row" style="justify-content:space-between;margin-top:8px"><span class="mu small" id="histC">${histCount()}</span><div class="row" style="gap:6px"><button class="btn sm ${CMPSEL ? 'on' : ''}" id="cmpMB" onclick="cmpMode()">⚖️ Comparer</button><button class="btn sm" onclick="expressLog()">✍️ Ajouter</button></div></div>
    ${HIST_SP ? `<button class="li" style="margin-top:8px" onclick="go('sport',{sp:'${HIST_SP}'})"><span class="em">${(SPORTS[HIST_SP] || SPORTS.autre).ic}</span><span class="t"><b>Page ${esc((SPORTS[HIST_SP] || SPORTS.autre).nom)}</b><small>Records, courbes, séances types de ce sport</small></span>${ic('right')}</button>` : ''}
    <div id="histL">${histRows()}</div>
    <h3 class="sec" style="margin-top:18px">Par sport : records et suivi détaillé</h3>${vSports()}`;
}

// ---------- carte de l’appli ----------
function whereSheet() {
  const R = (e, t, d, a) => `<button class="li" onclick="closeSheet();setTimeout(()=>{${a}},150)"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
  sheet(`<h2>🧭 Où trouver quoi ?</h2><p class="mu small">Les 5 boutons du bas, et la loupe 🔍 en haut pour tout retrouver en tapant un mot.</p>
    <h3 class="sec">🏠 Accueil</h3>${R('📅', 'Le mois en un coup d’œil', 'Calendrier, puis glissez : par sport, semaines, tendances, mes progrès', "go('home')")}
    <h3 class="sec">＋ Le bouton du milieu</h3>${R('▶️', 'Démarrer ou enregistrer une séance', 'Programme, séance libre, GPS, WOD, séance déjà faite, pesée', 'plusMenu()')}
    <h3 class="sec">🏋️ S’entraîner</h3>${R('▶️', 'Démarrer', 'Séance du programme, séance du jour, mes séances types', "go('programmes',{t:'go'})")}${R('📋', 'Programmes', 'Créer le mien, programmes tout prêts, préparation par sport, rééducation', "go('programmes',{t:'prog'})")}${R('🧰', 'Outils', 'Exercices, chrono, disques, fractionné, cardio guidé, abdos 8 min', "go('programmes',{t:'tools'})")}
    <h3 class="sec">📈 Progrès</h3>${R('📊', 'Aperçu', 'Objectifs, muscles travaillés, mes progrès, charges, bilans PDF', "go('sports',{t:'apercu'})")}${R('📜', 'Historique', 'Toutes mes séances, par mois et par sport, records', "go('sports',{t:'histo'})")}${R('🧪', 'Corps & tests', 'Poids, mensurations, tests de niveau', "go('sports',{t:'corps'})")}${R('👥', 'Amis', 'Classements, défis, coach', "go('sports',{t:'amis'})")}
    <h3 class="sec">👤 Profil</h3>${R('⚙️', 'Moi et mes réglages', 'Santé, sports, temps par séance, rappels, montre et Strava, sauvegarde', "go('profil')")}`);
}

// ---------- menu ＋ : recherche + démarrer + enregistrer ----------
function plusRun() { const q = SRCH.trim(), b = $('#plusBody'), r = $('#srchR'); if (!b || !r) return; b.hidden = !!q; if (q) searchRun(); else r.innerHTML = ''; }
function plusMenu() {
  const nx = nextProgSession(), G = (e, n, d, a) => `<button onclick="closeSheet();setTimeout(()=>{${a}},120)"><span>${e}</span><b>${n}</b><small>${d}</small></button>`;
  SRCH = '';
  sheet(`<h2 style="margin-bottom:8px">Que voulez-vous faire ?</h2>
    <input class="in" id="srchI" type="search" placeholder="🔍 Chercher une fonction, un exercice…" oninput="SRCH=this.value;plusRun()" autocomplete="off"><div id="srchR" style="margin-top:6px"></div>
    <div id="plusBody">
    ${nx ? `<button class="li" style="margin-top:8px;border-color:rgba(34,197,94,.55)" onclick="closeSheet();startProgSession()"><span class="em">📋</span><span class="t"><b>Séance du programme</b><small>${esc(nx.s.nom)}</small></span>${ic('play')}</button>` : ''}
    <h3 class="sec" style="margin-top:10px">Commencer maintenant</h3>
    <div class="tools">${G('⚡', 'Séance du jour', '20, 40, 60 min', 'dayPlanSheet()')}${G('▶️', 'Séance libre', 'chrono, séries', 'startPicker()')}${G('🛰️', 'Sortie GPS', 'course, vélo', 'gpsSheet()')}${G('🔥', 'WOD', 'classiques', "go('wods')")}${G('🎧', 'Cardio guidé', 'à la voix', 'guideSheet()')}${G('💪', 'Abdos 8 min', 'guidé', 'abdosSheet()')}${G('🔋', 'Récupération', 'par muscle', 'recovSheet()')}${G('🔥', 'Carte de chaleur', 'mes parcours', 'heatSheet()')}</div>
    ${redoLine()}
    <h3 class="sec">Enregistrer</h3>
    <button class="li" onclick="expressLog()"><span class="em">⚡</span><span class="t"><b>Séance déjà faite, en 2 appuis</b><small>Le sport, la durée : c’est noté</small></span>${ic('right')}</button>
    <button class="li" onclick="closeSheet();logForm()"><span class="em">✍️</span><span class="t"><b>Avec tous les détails</b><small>Distance, dénivelé, ressenti, notes…</small></span>${ic('right')}</button>
    <button class="li" onclick="quickLog()"><span class="em">🎙️</span><span class="t"><b>En la racontant</b><small>Dictée ou texte : « squat 3 séries de 10 »</small></span>${ic('right')}</button>
    <button class="li" onclick="closeSheet();mesStart()"><span class="em">⚖️</span><span class="t"><b>Pesée et mensurations</b><small>Poids, tour de taille, photo</small></span>${ic('right')}</button>
    <button class="li" onclick="fcRestSheet()"><span class="em">💓</span><span class="t"><b>Pouls au repos</b><small>Au réveil, sur 1 minute</small></span>${ic('right')}</button>
    <button class="btn ghost w" style="margin-top:10px" onclick="closeSheet();whereSheet()">🧭 Où trouver quoi dans l’appli ?</button></div>`);
}
