// ===================== v21.0 : rangement des onglets (Aujourd’hui · S’entraîner · Démarrer · Santé · Suivi · Moi) =====================
// Rien de nouveau ici : chaque écran assemble des fonctions qui existaient déjà, pour qu’elles soient visibles en deux gestes au plus.

// v21.1 : sous-pages : une ligne par rubrique, chaque ligne ouvre sa page (rien de replié, rien d’entassé)
const subRow = (v, k, e, t, d) => `<button class="li" onclick="go('${v}',{s:'${k}'})"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
const subHead = (v, back, t) => `<button class="sub-back" onclick="go('${v}')" aria-label="Retour : ${back}">${ic('left')} ${back}</button><h1 class="vt">${t}</h1>`;
// ---------- Santé : le domicile unique des blessures, antécédents, douleurs, tests, récupération et rééducation ----------
const GARDE = 'ce n’est pas un diagnostic et ça ne remplace pas ton médecin ni ton kiné. Douleur 7/10 ou plus, qui dure plus d’une semaine, gonflement, fourmillements ou douleur la nuit : arrête et consulte.';
const liRow = (e, t, d, a, st) => `<button class="li"${st ? ` style="${st}"` : ''} onclick="${a}"><span class="em">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${ic('right')}</button>`;
// v22.5 : icônes dessinées (mêmes traits que la barre du bas) : elles s’affichent pareil sur tous les téléphones
function vSante() {
  const R = PROGRAMS.filter(p => p.reh), IR = typeof injRecs === 'function' ? injRecs() : [], row = liRow;
  const named = ['reh_tibia', 'reh_achille'].map(id => R.find(p => p.id === id)).filter(Boolean), rest = R.filter(p => !named.includes(p)), H = S.health || {}, nA = (H.items || []).length;
  // v22.3 : un programme conseillé n’est pas répété dans la liste
  const more = named.concat(rest).filter(p => !IR.some(x => x.p.id === p.id)), t = S.tests.at(-1);
  const SB = { ant: [ic('clip'), 'Blessures et antécédents', () => healthSection() + '<h3 class="sec">🦴 Zones sensibles et articulations</h3>' + (typeof jbHomeCard === 'function' ? jbHomeCard() : '') + (typeof jbSettingsRow === 'function' ? jbSettingsRow() : '')],
    reh: [ic('band'), 'Rééducation', () => (IR.length ? `<h3 class="sec">⭐ Conseillé pour tes antécédents</h3>` + IR.map(x => row(x.p.ic, esc(x.p.nom), esc(x.why), `openProg('${x.p.id}')`, 'border-color:rgba(56,189,248,.55)')).join('') : '')
      + `<h3 class="sec">${IR.length ? `Les ${more.length} autres programmes` : `${R.length} programmes`}</h3><p class="mu small" style="margin:-4px 2px 8px">Par phases, avec l’accord de ton kiné. ${esc(REH_INFO.feux)}</p>` + more.map(p => row(p.ic, esc(p.nom), `${esc(p.reh)} · ${p.sem} semaines · ${p.phases.length} phases`, `openProg('${p.id}')`)).join('')],
    test: [ic('test'), 'Tests', () => `${careTip('Les tests s’adaptent : tu peux passer chaque étape, sans saut ni course.')}` + row('🧪', S.tests.length ? 'Refaire le test de capacités' : 'Test de capacités', 'Force, gainage, souplesse et cardio (Cooper, Ruffier…), 25 min', 'startTest()', 'border-color:rgba(34,197,94,.55)') + row('🔬', 'Tests complémentaires', 'Force, VMA, mobilité, équilibre', 'tmodHub()') + row('✍️', 'Mes chiffres connus', 'FTP, VMA, 1RM, chronos', 'knownStats()')
      + (t ? row('📈', `Mes résultats : ${lvTxt(t)}`, `Dernier test le ${fmtDate(t.date, { day: 'numeric', month: 'long' })} · évolution dans Suivi`, "go('sports',{t:'corps'})") : '')],
    recup: [ic('batt'), 'Récupération', () => recovHtml() + `<h3 class="sec">Repères du jour</h3>` + row('📝', 'Forme du jour', 'Sommeil, énergie, courbatures', 'readyForm()') + row('💓', 'Pouls au repos', 'Au réveil, sur 1 minute', 'fcRestSheet()') + (typeof cycleSheet === 'function' && S.profile.sexe === 'f' ? row('🌸', 'Suivi du cycle', S.cycle ? 'Activé' : 'Facultatif, désactivé', 'cycleSheet()') : '')] };
  const k0 = { zones: 'ant', rep: 'recup' }[route.s] || route.s, k = k0 && SB[k0] ? k0 : null;
  if (k) { $('#view').innerHTML = subHead('sante', 'Santé', SB[k][0] + ' ' + SB[k][1]) + SB[k][2](); return; }
  let h = `<h1 class="vt">Santé</h1>`;
  // garde-fou médical écrit, en tête
  h += `<div class="tip" style="border-color:rgba(244,63,94,.45);margin-bottom:12px">🛡️ <b>Garde-fou médical</b> : ${GARDE}</div>`;
  h += row(ic('pain'), 'Douleur du jour', 'De 0 à 10 par zone : la séance s’adapte tout de suite', 'painForm()', 'border-color:rgba(244,63,94,.45)') + painNote() + repCard();
  h += '<div style="height:10px"></div>' + subRow('sante', 'ant', ic('clip'), 'Blessures et antécédents', H.done ? (nA ? nA + ' antécédent' + (nA > 1 ? 's' : '') + ' pris en compte · zones sensibles' : 'Aucun antécédent déclaré · zones sensibles') : 'À remplir pour des séances adaptées')
    + subRow('sante', 'reh', ic('band'), 'Rééducation', IR[0] ? 'Conseillé pour toi : ' + esc(IR[0].p.nom) : R.length + ' programmes : périostite, tendinite d’Achille, genou, dos, épaule…')
    + subRow('sante', 'test', ic('test'), 'Tests', t ? `Niveau ${lvTxt(t).toLowerCase()} · test du ${fmtDate(t.date, { day: 'numeric', month: 'short' })}` : 'Test de capacités, tests complémentaires')
    + subRow('sante', 'recup', ic('batt'), 'Récupération', 'Muscles prêts, forme du jour, pouls au repos' + (S.profile.sexe === 'f' ? ', cycle' : ''));
  $('#view').innerHTML = h;
}
// cadre médical et légal : le même texte que dans Santé, et les trois documents (Moi › Aide)
function legalSheet() {
  sheet(`<h2>🛡️ Cadre médical et légal</h2><div class="card small" style="line-height:1.6"><b>Cadre médical</b> : ${GARDE}<br><br>Les programmes de rééducation demandent l’accord de ton kiné ou de ton médecin avant de commencer et avant chaque phase.</div>
    <h3 class="sec">Documents</h3>${LEGAL_DOCS.map(([f, n, v]) => `<a class="li" href="${f}" target="_blank" style="text-decoration:none;color:inherit"><span class="em">📄</span><span class="t"><b>${n}</b><small>Version du ${fmtDate(v, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span>${ic('right')}</a>`).join('')}
    ${liRow('🔒', 'Confidentialité et accords', 'Ce qui reste sur ton téléphone, ce que tu as accepté', 'privacySheet()')}`);
}

// ---------- Mode débutant (v22.3) : ce qui change à l’écran ----------
// Amis, défis et badges attendent la première séance terminée ou la fin de la première semaine (jamais si un profil d’amis ou un coach existe)
const socHid = () => !!S.easy && !S.socShow && !SO().uid && !S.myCoach && !(S.coach || {}).space && !S.sessions.some(countable) && daysSince(sinceDay()) < 7;
function easyTog(on) {
  S.easy = !!on; save(); render();
  toast(on ? '🌱 Mode débutant : Démarrer, Outils et Suivi montrent l’essentiel' : 'Mode complet : tous les outils et tout le suivi sont affichés', 3500);
}

// ---------- Démarrer : 4 actions, et « Plus » pour le reste (v22.3) ----------
const START4 = [['⚡', 'Séance du jour', 'Prête, adaptée à ta forme, ton temps et ton matériel', 'dayPlanSheet()'], ['▶️', 'Séance libre', 'Tu choisis le sport : chrono, séries, repos', 'startPicker()'],
  ['🛰️', 'GPS', 'Course, vélo, marche, ski', 'gpsSheet()'], ['✍️', 'Noter', 'Une séance déjà faite, une pesée', 'expressLog()']];
const STARTP = [['🔥', 'WOD', "go('wods')"], ['🧪', 'Test', "go('sante',{s:'test'})"], ['⏱️', 'Chrono', 'quickTimer()'], ['📅', 'Planifier', 'openPlanner(0)'], ['📋', 'Programme', "go('programmes',{t:'prog'})"], ['📚', 'Exercice', "go('programmes',{t:'ex'})"],
  ['🏅', 'Sport', "go('programmes',{t:'sports'})"], ['🩹', 'Rééducation', "go('sante',{s:'reh'})"], ['🧰', 'Outils', "go('programmes',{t:'tools'})"], ['🏆', 'Défi', "SOCT='defis';CHL=null;go('sports',{t:'amis'})"]];
const startLab = () => `Démarrer : ${START4.length} actions, et le reste dans Plus`;
let START_O = false;
function plusMenu(open, keep) {
  // mode débutant : « Plus » toujours fermé à l’ouverture ; sinon l’appli retient ton choix
  if (!keep) START_O = open === 1 || (!S.easy && !!S.plusOpen);
  const nx = nextProgSession(), W = a => `closeSheet();setTimeout(()=>{${a}},120)`, tp = (S.templates || []).slice(-4).reverse();
  const L = (e, n, d, a) => `<button class="li" onclick="${W(a)}"><span class="em">${e}</span><span class="t"><b>${n}</b><small>${d}</small></span>${ic('right')}</button>`;
  const A = START4.map(([e, n, d, a], i) => [e, n, !i && nx ? 'Ton programme : ' + esc(nx.s.nom) : n === 'GPS' && doorRisk('gps') ? 'Marche ou vélo · ⚠️ course déconseillée' : d, a]), P = STARTP.filter(x => x[1] !== 'Défi' || !socHid()).map(x => x[1] === 'WOD' && doorRisk('wod') ? [x[0], 'WOD' + DOOR_BAD, x[2]] : x);
  sheet(`<h2 style="margin-bottom:8px">▶ Démarrer</h2>
    ${S.easy ? A.map((x, i) => L(...x).replace('class="li"', `class="li s4-row${i ? '' : ' s4-top'}"`)).join('') : `<div class="tools start4">${A.map(([e, n, d, a]) => `<button onclick="${W(a)}"><span>${e}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`}
    <button class="btn w plus-tog" aria-expanded="${START_O}" onclick="plusTog()">${START_O ? '− Moins' : '＋ Plus'} <span class="mu small" style="font-weight:500">${START_O ? '' : S.easy ? 'WOD, test, chrono, planifier…' : `WOD, test, chrono, planifier… (${P.length})`}</span></button>
    ${START_O ? `<div class="tools startp">${P.map(([e, n, a]) => `<button onclick="${W(a)}"><span>${e}</span><b>${n}</b></button>`).join('')}</div>
    ${typeof redoLine === 'function' ? redoLine() : ''}${L('🎯', 'Séance en 3 questions', 'Temps, matériel, envie', 'qsSheet()')}${tp.map(t => `<button class="li" onclick="closeSheet();startLive(JSON.parse(JSON.stringify(S.templates.find(x=>x.id==='${t.id}'))))"><span class="em">${(SPORTS[t.sport] || SPORTS.autre).ic}</span><span class="t"><b>${esc(t.nom)}</b><small>Ma séance type · ${(t.items || []).length} exercices</small></span>${ic('play')}</button>`).join('')}${typeof favHtml === 'function' ? favHtml() : ''}` : ''}`);
}
function plusTog() { START_O = !START_O; if (!S.easy) { S.plusOpen = START_O; save(); } plusMenu(0, 1); haptic(5); }

// ---------- S’entraîner › Sports : les préparations, toutes nommées ----------
function sportsTab() {
  const pr = S.profile.pratique || [], K = Object.keys(SPEC).sort((a, b) => pr.includes(b) - pr.includes(a));
  return `<p class="mu small" style="margin:2px 2px 10px">${catCount().sp} préparations physiques, en 3 niveaux, avec les risques de blessure et la prévention de chaque sport.</p>${careTip('Les sports marqués ⚠️ sollicitent ta zone : la pratique est déconseillée pour l’instant, la préparation est adaptée.', carePlanBtn())}
    <button class="btn w" style="margin-bottom:10px" onclick="sportsPicker()">🏅 Mes sports pratiqués${pr.length ? ` (${pr.length})` : ''}</button>`
    + K.map(k => `<button class="li" onclick="openSpec('${k}')"><span class="em" style="font-size:24px">${SPEC[k].ic}</span><span class="t"><b>Préparation ${esc(SPEC[k].nom)}${pr.includes(k) ? ' <span class="mu tiny">· mon sport</span>' : ''}${specRisk(k) ? ' ⚠️' : ''}</b><small>${specRisk(k) ? 'Déconseillé pour l’instant · ' : ''}${pr.includes(k) ? `Niveau ${LV[specLevel(k)]} · ` : ''}${esc(SPEC[k].qual)}</small></span>${ic('right')}</button>`).join('');
}
// ---------- S’entraîner › Outils : l’essentiel d’abord en mode débutant, sinon tout ----------
function toolsTab() {
  const T = (e, n, s, a, r) => r && doorRisk(r) ? [e, n, r === 'wod' ? 'sauts à éviter' : repOn() ? 'course bloquée' : 'course déconseillée', a, 1] : [e, n, s, a], G = L => `<div class="tools">${L.map(([e, n, s, a, r]) => `<button onclick="${a}"${r ? ' class="gs-no"' : ''}><span>${e}</span><b>${n}${r ? DOOR_BAD : ''}</b><small>${esc(s)}</small></button>`).join('')}</div>`;
  const mob = "trT='prog';OPEN.pf_mob=true;FOLDGO='pf_mob';render();foldScroll()";
  const B = [['Séance', [T('▶️', 'Séance libre', 'chrono, séries, repos', 'startPicker()'), T('✍️', 'Créer', 'ma séance type', 'createSession()'), T('🔥', 'WOD', catCount().wod + ' classiques', "go('wods')", 'wod'), T('📹', 'Analyse vidéo', 'compte tes rép. · bêta', 'vaOpen()')]],
    ['Vélo, triathlon et GPS', [T('🚴', 'Séance vélo', 'intervalles, Zwift', 'bkBuilder()'), T('🏊', 'Triathlon', 'préparer une course', 'triPlanForm()', 'tri'), T('🧭', 'Parcours', 'suivre, fantôme', 'rtPick()'), T('📥', 'Cartes', 'hors ligne', 'offSheet()'), T('🔊', 'Annonces', 'vocales GPS', "vocSheet('course')"), T('📊', 'Indicateurs', 'écran GPS', "gmSheet('course')")]],
    ['Calculateurs', [T('🧮', 'Disques', 'charge sur la barre', 'plateCalc()'), T('🏋️', '1RM', 'estimé par exercice, % de charge', "go('charges')"), T('❤️', 'Zones cardio', 'FC max, allures', 'openCoach()'), T('✍️', 'Mes chiffres', 'FTP, VMA, 1RM connus', 'knownStats()')]],
    ['Séances guidées', [T('⚡', 'Fractionné', 'guidé au GPS', 'ivSheet()', 'iv'), T('🎧', 'Cardio guidé', 'à la voix', 'guideSheet()'), T('🧘', 'Détente', 'respiration, méditation', 'zenSheet()'), T('🔥', 'Abdos 8 min', 'guidé à la voix', 'abdosSheet()'), T('🚣', 'Rameur', 'coups / min, minuteur', "startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})"), T('🤸', 'Mobilité', 'programmes', mob)]]];
  // le chrono a une seule porte (Démarrer › Plus) : ici on dit seulement où il est
  const all = B.map(([t, L]) => `<h3 class="sec">${t}</h3>${G(L)}`).join('') + `<p class="mu small" style="margin:14px 2px 0">⏱️ Le chrono de repos est dans Démarrer › Plus.</p>`, F = B.flatMap(x => x[1]);
  const tip = careTip('Les outils marqués ⚠️ passent par la course ou les sauts. Le vélo, la mobilité et le renforcement restent possibles.');
  if (!S.easy) return tip + all;
  const ess = ['Séance libre', 'Cardio guidé', 'Abdos 8 min', 'Détente', 'Mobilité', 'Créer'].map(n => F.find(x => x[1] === n));
  return tip + `<h3 class="sec">L’essentiel</h3>${G(ess)}<div style="height:10px"></div>${fold('tools_all', '🧰 Tous les outils', `Touche pour déplier les ${F.length} outils`, all)}
    <p class="mu small" style="margin:14px 2px 0">🌱 Mode débutant activé. <button class="lnk" onclick="easyTog(0)">Passer au mode complet</button></p>`;
}

// ---------- Moi : une liste courte façon Réglages, chaque ligne ouvre sa page (v21.1) ----------
const MOI_IDX = [['profil', '👤', 'Profil, niveau et matériel', 'Âge, objectif, sports, semaine, matériel, nutrition'], ['con', '⌚', 'Connexions et installation', 'Strava, Garmin, import de fichiers, écran d’accueil'],
  ['notif', '🔔', 'Notifications et rappels', 'Séances, suivi, pesée, notifications du téléphone'], ['reg', '🎨', 'Thème et couleur', 'Sombre, clair, verre, couleur, bannières'], ['seance', '⚙️', 'Réglages de séance', 'Mode débutant, voix, grand affichage, écran allumé, 2 séances par jour'], ['dat', '💾', 'Données', 'Sauvegarder, sauvegarde en ligne, restaurer, transférer, effacer'], ['aide', '🧭', 'Aide', 'Où trouver quoi, cadre médical, nouveautés, mise à jour, signaler un problème']];
function moiGo(k) { go('profil', { s: k }); }

// ---------- v21.4 : répétitions par jambe / par bras / par côté, et haltères en même temps ou un bras après l’autre ----------
// Les chiffres des programmes sont déjà par côté (ex. fentes « 3 × 10 par jambe ») : on l’écrit partout, sans changer les chiffres.
function repSide(mv) {
  const m = mvById(mv) || {}, t = norm(`${m.n || ''} ${m.id || mv || ''} ${m.dose || ''}`);
  if (/par jambe|fente|lunge|bulgare|split squat|step.?up|montee sur (un )?(banc|marche|box|chaise)|pistol|une jambe|1 jambe|unipodal|single.?leg|cossack|patineur|skater/.test(t)) return 'jambe';
  if (/par bras|1 bras|un bras|one.?arm|single.?arm|concentration|kickback|alterne/.test(t) && !/jambe|fente/.test(t)) return 'bras';
  if (/par cote|gainage lateral|planche laterale|side plank|windmill|pallof|copenhag/.test(t)) return 'côté';
  return null;
}
function dbMode(mv) {
  const m = mvById(mv) || {}, t = norm(`${m.n || ''} ${m.mat || ''}`);
  const sd = repSide(mv); if (!/haltere|dumbbell/.test(t) || !/pectoraux|dos|epaules|bras/.test(norm(m.g || '')) || sd === 'jambe' || sd === 'côté') return null;
  if (/altern/.test(t)) return 'alt'; if (sd === 'bras') return 'uni'; if (/sur un haltere|pull.?over|un haltere|1 haltere/.test(t)) return null; return 'both';
}
function repHint(mv) {
  const sd = repSide(mv), d = dbMode(mv), a = [];
  if (sd) a.push('par ' + sd);
  if (d === 'alt') a.push('un bras après l’autre'); else if (d === 'uni') a.push('un bras, puis l’autre'); else if (d === 'both') a.push('avec haltères : les 2 bras en même temps');
  return a.join(', ');
}
