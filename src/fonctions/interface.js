// ===================== Navigation, fenêtres, recherche, menus =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// ---------- accès rapides (une ligne, accueil) ----------
function quickRow() {
  const Q = [['🛰️', 'Sortie GPS', 'gpsSheet()'], ['⏱', 'Chrono', 'quickTimer()'], ['🎧', 'Cardio guidé', 'guideSheet()'], ['📚', 'Exercices', "go('lib')"]];
  return `<div class="tools q4" style="margin-top:14px">${Q.map(([e, n, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b></button>`).join('')}</div>`;
}
// ===================== v7.9 — Navigation claire, recherche, 2 séances par jour, haltères =====================

// ---------- Haltères : on note le poids d’UN haltère ----------
function kgLab(m) {
  const t = m ? (m.mat || '') + ' ' + (m.n || '') : '';
  if (/kettlebell/i.test(t) && !/barre/i.test(m.mat || '')) return 'Kg / kettlebell 🧮';
  if (/haltère/i.test(t)) return /barre/i.test(m.mat || '') ? 'Kg (1 haltère) 🧮' : 'Kg / haltère 🧮';
  return 'Kg 🧮';
}
// ---------- Deux séances par jour ----------
function perDaySetting() {
  const v = +S.profile.perDay || 1;
  return `<div class="card" style="margin-top:8px"><b>Séances par jour</b><p class="mu tiny" style="margin:4px 0 8px">À 2, l’accueil propose la séance suivante après la première (par exemple muscu le matin, cardio le soir) et vérifie que vous ne retravaillez pas les mêmes muscles.</p>
    <div class="seg">${[1, 2].map(n => `<button class="${v === n ? 'on' : ''}" onclick="S.profile.perDay=${n};save();render()">${n} par jour</button>`).join('')}</div></div>`;
}
function dayMuscles(items) { const M = new Set(); (items || []).forEach(it => { const m = mvById(it.mv); (m && m.pk || []).forEach(k => M.add(k)); }); return M; }
function dayLoad(L) { return L.reduce((a, s) => a + (+s.dur || 0) * (+s.rpe || 6), 0); } // charge = durée × effort ressenti
function searchSheet() {
  sheet(`<h2>🔍 Rechercher</h2><input class="in" id="srchI" type="search" placeholder="Fonction, exercice…" value="${esc(SRCH)}" oninput="SRCH=this.value;searchRun()" autocomplete="off" style="font-size:17px">
    <div id="srchR" style="margin-top:10px"></div>`);
  searchRun(); setTimeout(() => { const i = $('#srchI'); if (i) i.focus(); }, 120);
}
function searchHits(q) {
  const w = srchNorm(q).split(/\s+/).filter(Boolean); if (!w.length) return null; const ok = t => { const n = srchNorm(t); return w.every(x => n.includes(x)); }, R = [];
  FEAT.forEach(([e, n, k, a]) => { if (ok(n + ' ' + k)) R.push({ e, n, d: 'Fonction', a }); });
  Object.entries(SPORTS).forEach(([k, sp]) => { if (ok(sp.nom + ' ' + (sp.sub || []).join(' '))) R.push({ e: sp.ic, n: sp.nom, d: 'Mes séances de ce sport', a: `go('sport',{sp:'${k}'})` }); });
  PROGRAMS.filter(p => ok(p.nom + ' ' + (p.desc || ''))).slice(0, 6).forEach(p => R.push({ e: p.ic || '📋', n: p.nom, d: 'Programme · ' + (NIV[p.niv] || ''), a: `openProg('${p.id}')` }));
  (typeof WODS !== 'undefined' ? WODS : []).filter(x => ok(x.n)).slice(0, 4).forEach(x => R.push({ e: '🔥', n: x.n, d: 'WOD', a: `wodSheet('${x.id}')` }));
  libSearch(q, LIB.filter(m => !m.dup)).slice(0, 6).forEach(m => R.push({ e: '💪', n: m.n, d: 'Exercice · ' + (m.g || ''), a: `openMv('${m.id}',1)` }));
  return R;
}
function searchRun() {
  const el = $('#srchR'); if (!el) return; const R = searchHits(SRCH);
  if (!R) { el.innerHTML = `<div class="mu tiny" style="margin:4px 2px 8px">Raccourcis</div><div class="chips" style="flex-wrap:wrap">${['GPS', 'Pesée', 'Bilan PDF', 'Test', 'Strava', 'Amis', 'Programmes', 'WOD', 'Rappels', 'Sauvegarde'].map(t => `<button class="chip" onclick="SRCH='${t}';$('#srchI').value='${t}';searchRun()">${t}</button>`).join('')}</div>`; return; }
  el.innerHTML = R.length ? R.slice(0, 24).map(r => `<button class="li" onclick="closeSheet();setTimeout(()=>{${r.a.replace(/"/g, '&quot;')}},180)"><span class="em">${r.e}</span><span class="t"><b>${esc(r.n)}</b><small>${esc(r.d)}</small></span>${ic('right')}</button>`).join('') : `<p class="mu small">Rien trouvé pour « ${esc(SRCH)} ». Essayez un autre mot.</p>`;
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
function toast(t, ms = 2200) { try { toast0(t, ms); } catch (e) {} }
function toastAction(t, label, fn, ms = 6000) { try { toast0(t, ms); const box = document.querySelector('#toasts'), d = box && box.lastChild; if (!d) return; d.classList.add('act'); const b = document.createElement('button'); b.className = 'btn sm'; b.textContent = label; b.onclick = () => { d.remove(); fn(); }; d.appendChild(b); } catch (e) {} }
function toast0(t, ms) { /* toasts en haut, empilés (2 max), sans doublon */
  let box = document.querySelector('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  [...box.children].forEach(c => { if (c.textContent === t) c.remove(); }); while (box.children.length >= 2) box.firstChild.remove();
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; box.appendChild(d); setTimeout(() => d.remove(), Math.min(ms, 4000) + Math.min(1500, t.length * 15)); }
function go(v, p = {}) { if (v === 'sport' && p.sp !== route.sp) { spTab = 'suivi'; libQ = ''; libG = 'Tous'; } route = Object.assign({ v }, p); render(); window.scrollTo(0, 0); navPage(); }
function render() {
  const v = route.v; document.body.classList.toggle('calm', !!S.calm); document.body.classList.toggle('orig', !!S.imgOrig); ageSync();
  $$('.nav button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v || ((v === 'sport' || v === 'charges') && b.dataset.v === 'sports') || ((v === 'lib' || v === 'wods') && b.dataset.v === 'programmes') || ((v === 'defis' || v === 'coach') && b.dataset.v === 'sports')));
  const back = ['sport', 'lib', 'defis', 'charges'].includes(v), bT = v === 'lib' ? '📚 Exercices' : v === 'defis' ? '🏆 Défis' : v === 'charges' ? '📈 Charges' : '';
  $('#top').innerHTML = `${back ? `<button class="back" onclick="route.v === 'defis' || route.v === 'coach' ? go('sports', { t: 'amis' }) : go(route.v === 'sport' || route.v === 'charges' ? 'sports' : route.v === 'lib' || route.v === 'wods' ? 'programmes' : 'home')">${ic('left')}</button>` : helmIcon(40)}
    <div><b>${back ? esc(bT || SPORTS[route.sp].ic + ' ' + SPORTS[route.sp].nom) : WORDMARK}</b><small>${back ? (bT ? 'Bogatyr' : 'Suivi, mouvements, séances types') : greeting()}</small></div>
    <button class="srch" onclick="searchSheet()" aria-label="Rechercher">🔍</button><div class="streak ${streak() ? 'hot' : ''}">${ic('flame')}<span>${streak()} j</span></div>`;
  try { ({ home: vHome, sports: vProgres, sport: vSport, programmes: vProgrammes, profil: vProfil, coach: vCoach, wods: vWods, lib: vLib, defis: vDefis, charges: vCharges })[v](); if (v !== 'charges') $('#view').insertAdjacentHTML('beforeend', versionFooter());
  enhance(); if ($('#svSt')) saveStatusHtml().then(h => { const e = $('#svSt'); if (e) e.innerHTML = h; });
  }
  catch (e) { console.error(e); $('#view').innerHTML = `<div class="card empty"><div class="e">⚠️</div>Un problème d’affichage est survenu.<br><small class="mu">${esc(e.message)}</small></div>`; }
}
// ===================== FEUILLES =====================
function sheet(html) { closeSheet(); const b = document.createElement('div'); b.className = 'sheet-bg'; b.id = 'sheetBg'; b.innerHTML = `<div class="sheet"><div class="grab"></div>${html}</div>`; b.addEventListener('click', e => { if (e.target === b) closeSheet(); }); document.body.appendChild(b); swipeClose(b.firstChild); }
function closeSheet() { const b = $('#sheetBg'); if (b) b.remove(); }
