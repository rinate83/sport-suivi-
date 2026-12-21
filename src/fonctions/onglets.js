// ===================== v21.0 : rangement des onglets (Aujourd’hui · S’entraîner · Démarrer · Santé · Suivi · Moi) =====================
// Rien de nouveau ici : chaque écran assemble des fonctions qui existaient déjà, pour qu’elles soient visibles en deux gestes au plus.

// ---------- Santé : le domicile unique des blessures, antécédents, zones, douleurs et rééducation ----------
function vSante() {
  const R = PROGRAMS.filter(p => p.reh), IR = typeof injRecs === 'function' ? injRecs() : [], row = (e, t, d, a, st) => `<button class="li"${st ? ` style="${st}"` : ''} onclick="${a}"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
  const named = ['reh_tibia', 'reh_achille'].map(id => R.find(p => p.id === id)).filter(Boolean), rest = R.filter(p => !named.includes(p));
  let h = `<h1 class="vt">Santé</h1>`;
  // garde-fou médical écrit (textes déjà présents dans l’appli, réunis ici)
  h += `<div class="tip" style="border-color:rgba(244,63,94,.45);margin-bottom:12px">🛡️ <b>Garde-fou médical</b> : Bogatyr ne remplace pas ton médecin ni ton kinésithérapeute, et ses conseils ne sont pas un diagnostic. Douleur forte (7/10 ou plus), qui dure plus d’une semaine, gonflement, fourmillements ou douleur la nuit : arrête et consulte. Les séances tiennent compte de tes antécédents et de ta douleur du jour.</div>`;
  // 1. douleur du jour
  h += `<h3 class="sec">🩹 Douleur du jour</h3>${row('🩹', 'Signaler une douleur', 'De 0 à 10 par zone : les exercices qui chargent la zone sont remplacés tout de suite', 'painForm()', 'border-color:rgba(244,63,94,.45)')}${painNote()}`;
  // 2. blessures et antécédents (écran existant de la santé)
  h += healthSection();
  // 3. zones sensibles et articulations
  h += `<h3 class="sec">🦴 Zones sensibles et articulations</h3>${typeof jbHomeCard === 'function' ? jbHomeCard() : ''}${typeof jbSettingsRow === 'function' ? jbSettingsRow() : ''}`;
  // 4. programmes conseillés pour tes antécédents
  if (IR.length) h += `<h3 class="sec">⭐ Conseillé pour tes antécédents</h3>` + IR.map(x => row(x.p.ic, esc(x.p.nom), esc(x.why), `openProg('${x.p.id}')`, 'border-color:rgba(56,189,248,.55)')).join('');
  // 5. rééducation : périostite et Achille nommées, puis toutes les autres
  h += `<h3 class="sec">🩹 Rééducation <span class="mu tiny">· ${R.length} programmes</span></h3><p class="mu small" style="margin:-4px 2px 8px">Par phases, avec l’accord de ton kiné. ${esc(REH_INFO.feux)}</p>`
    + named.concat(rest).map(p => row(p.ic, esc(p.nom), `${esc(p.reh)} · ${p.sem} semaines · ${p.phases.length} phases`, `openProg('${p.id}')`)).join('');
  h += `<h3 class="sec">📏 Repères santé</h3>${row('💓', 'Pouls au repos', 'Au réveil, sur 1 minute', 'fcRestSheet()')}${row('📝', 'Forme du jour', 'Sommeil, énergie, courbatures', 'readyForm()')}${typeof cycleSheet === 'function' && S.profile.sexe === 'f' ? row('🌸', 'Suivi du cycle', S.cycle ? 'Activé' : 'Facultatif, désactivé', 'cycleSheet()') : ''}`;
  $('#view').innerHTML = h;
}

// ---------- Démarrer : le menu central, huit actions nommées ----------
const START8 = [['⚡', 'Séance du jour', 'adaptée à ta forme, ton temps, ton matériel', 'dayPlanSheet()'], ['▶️', 'Séance libre', 'chrono, séries, repos', 'startPicker()'],
  ['🛰️', 'Course GPS', 'course, vélo, marche, ski', 'gpsSheet()'], ['🔥', 'WOD / chrono', 'classiques et minuteurs', "go('wods')"],
  ['✍️', 'Saisie manuelle', 'une séance déjà faite', 'logForm()'], ['🧪', 'Test de capacités', 'ton niveau réel', 'startTest()'],
  ['📅', 'Planifier', 'répartir ta semaine', 'openPlanner(0)'], ['🛠️', 'Créer un programme', '10 questions', 'pbOpen()']];
function plusMenu() {
  const nx = nextProgSession(), G = (e, n, d, a) => `<button onclick="closeSheet();setTimeout(()=>{${a}},120)"><span>${e}</span><b>${n}</b><small>${d}</small></button>`, L = (e, n, d, a) => `<button class="li" onclick="closeSheet();setTimeout(()=>{${a}},120)"><span class="em">${e}</span><span class="t"><b>${n}</b><small>${d}</small></span>${ic('right')}</button>`;
  const tp = (S.templates || []).slice(-4).reverse();
  sheet(`<h2 style="margin-bottom:8px">▶ Démarrer</h2>
    ${nx ? `<button class="li" style="margin-top:4px;border-color:rgba(34,197,94,.55)" onclick="closeSheet();startProgSession()"><span class="em">📋</span><span class="t"><b>Séance du programme</b><small>${esc(nx.s.nom)}</small></span>${ic('play')}</button>` : ''}
    <div class="tools start8">${START8.map(([e, n, d, a]) => G(e, n, d, a)).join('')}</div>
    <h3 class="sec">Autres façons de commencer</h3>${typeof redoLine === 'function' ? redoLine() : ''}${typeof favHtml === 'function' ? favHtml() : ''}
    ${L('🎯', 'Séance en 3 questions', '10 secondes', 'qsSheet()')}${tp.map(t => `<button class="li" onclick="closeSheet();startLive(JSON.parse(JSON.stringify(S.templates.find(x=>x.id==='${t.id}'))))"><span class="em">${(SPORTS[t.sport] || SPORTS.autre).ic}</span><span class="t"><b>${esc(t.nom)}</b><small>Ma séance type · ${(t.items || []).length} exercices</small></span>${ic('play')}</button>`).join('')}
    <div class="tools">${G('🎧', 'Cardio guidé', 'à la voix', 'guideSheet()')}${G('💪', 'Abdos 8 min', 'guidé', 'abdosSheet()')}${G('🧘', 'Détente', 'respiration', 'zenSheet()')}${G('🚣', 'Rameur', 'cadence', "startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})")}</div>
    <h3 class="sec">Noter</h3>${L('⚡', 'Séance déjà faite, en 2 appuis', 'Le sport, la durée : c’est noté', 'expressLog()')}${L('🎙️', 'En la racontant', 'Dictée ou texte : « squat 3 séries de 10 »', 'quickLog()')}${L('⚖️', 'Pesée et mensurations', 'Poids, tour de taille, photo', 'mesStart()')}`);
}

// ---------- S’entraîner › Sports : les préparations, toutes nommées ----------
function sportsTab() {
  const pr = S.profile.pratique || [], K = Object.keys(SPEC).sort((a, b) => pr.includes(b) - pr.includes(a));
  return `<p class="mu small" style="margin:2px 2px 10px">${catCount().sp} préparations physiques, en 3 niveaux, avec les risques de blessure et la prévention de chaque sport.</p>
    <button class="btn w" style="margin-bottom:10px" onclick="sportsPicker()">🏅 Mes sports pratiqués${pr.length ? ` (${pr.length})` : ''}</button>`
    + K.map(k => `<button class="li" onclick="openSpec('${k}')"><span class="em" style="font-size:24px">${SPEC[k].ic}</span><span class="t"><b>Préparation ${esc(SPEC[k].nom)}${pr.includes(k) ? ' <span class="mu tiny">· mon sport</span>' : ''}</b><small>${pr.includes(k) ? `Niveau ${LV[specLevel(k)]} · ` : ''}${esc(SPEC[k].qual)}</small></span>${ic('right')}</button>`).join('');
}
// ---------- S’entraîner › Outils : séance libre, outils et calculateurs regroupés et nommés ----------
function toolsTab() {
  const T = (e, n, s, a) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${esc(s)}</small></button>`;
  return `<h3 class="sec">Séance</h3><div class="tools">${T('▶️', 'Séance libre', 'chrono, séries, repos', 'startPicker()')}${T('✍️', 'Créer', 'ma séance type', 'createSession()')}${T('🔥', 'WOD', catCount().wod + ' classiques', "go('wods')")}${T('📹', 'Analyse vidéo', 'compte tes rép. · bêta', 'vaOpen()')}</div>
    <h3 class="sec">Vélo, triathlon et GPS</h3><div class="tools">${T('🚴', 'Séance vélo', 'intervalles, Zwift', 'bkBuilder()')}${T('🏊', 'Triathlon', 'préparer une course', 'triPlanForm()')}${T('🧭', 'Parcours', 'suivre, fantôme', 'rtPick()')}${T('📥', 'Cartes', 'hors ligne', 'offSheet()')}${T('🔊', 'Annonces', 'vocales GPS', "vocSheet('course')")}${T('📊', 'Indicateurs', 'écran GPS', "gmSheet('course')")}</div>
    <h3 class="sec">Calculateurs</h3><div class="tools">${T('🧮', 'Disques', 'charge sur la barre', 'plateCalc()')}${T('🏋️', '1RM', 'estimé par exercice, % de charge', "go('charges')")}${T('❤️', 'Zones cardio', 'FC max, allures', 'openCoach()')}${T('✍️', 'Mes chiffres', 'FTP, VMA, 1RM connus', 'knownStats()')}</div>
    <h3 class="sec">Chronos et séances guidées</h3><div class="tools">${T('⏱', 'Chrono', 'de repos', 'quickTimer()')}${T('⚡', 'Fractionné', 'guidé au GPS', 'ivSheet()')}${T('🎧', 'Cardio guidé', 'à la voix', 'guideSheet()')}${T('🧘', 'Détente', 'respiration, méditation', 'zenSheet()')}${T('🔥', 'Abdos 8 min', 'guidé à la voix', 'abdosSheet()')}${T('🚣', 'Rameur', 'coups / min, minuteur', "startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})")}${T('🤸', 'Mobilité', 'programmes', "trT='prog';OPEN.pf_mob=true;FOLDGO='pf_mob';render();foldScroll()")}</div>`;
}

// ---------- Moi : sections toujours visibles (plus d’accordéon fermé) ----------
const moiSec = (k, t, body) => `<section class="moi-sec" id="m_${k}"><h3 class="sec">${t}</h3>${body}</section>`;
const MOI_IDX = [['prem', '⭐ Premium'], ['profil', '👤 Profil'], ['con', '⌚ Strava'], ['inst', '📲 Installer'], ['notif', '🔔 Notifications'], ['reg', '🎨 Affichage'], ['seance', '⚙️ Séance'], ['dat', '💾 Données'], ['aide', '🧭 Aide']];
function moiGo(k) { const e = document.getElementById('m_' + k); if (e) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
