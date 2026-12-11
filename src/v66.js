// =====================================================================
// Bogatyr v6.6 : réorganisation de l’interface
//  Accueil = aujourd’hui (quoi faire maintenant)   ·   S’entraîner = programmes, séances, outils
//  Progrès = statistiques, calendrier, corps, tests, succès   ·   Profil = moi, santé, réglages
// Pour un nouveau venu : une seule carte « Vos premiers pas » qui guide étape par étape.
// =====================================================================
// ---------- premiers pas ----------
function firstSteps() {
  const H = S.health || {};
  return [
    { k: 'profil', l: 'Créer mon profil (santé, antécédents)', ok: !!H.done, go: "onboardStart('sante')", b: 'Remplir' },
    { k: 'test', l: 'Faire le test de capacités (25 min)', ok: !!S.tests.length || !!S.skipTest, go: 'startTest()', b: 'Commencer', skip: "S.skipTest=true;save();render()" },
    { k: 'prog', l: 'Choisir un programme', ok: !!S.prog, go: "go('programmes')", b: 'Voir les programmes' },
    { k: 'seance', l: 'Faire ma première séance', ok: S.sessions.length > 0, go: S.prog ? 'startProgSession()' : 'dayPlanSheet()', b: 'C’est parti' },
    { k: 'install', l: 'Installer l’appli sur l’écran d’accueil', ok: STANDALONE() || !!S.installHide, go: 'installApp()', b: 'Installer', skip: 'S.installHide=1;save();render()', opt: 1 },
  ];
}
const isNewbie = () => !S.stepsHide && firstSteps().some(s => !s.ok && !s.opt) && S.sessions.length < 5;
function firstStepsCard() {
  if (!isNewbie()) return '';
  const L = firstSteps(), n = L.find(s => !s.ok), d = L.filter(s => s.ok).length;
  return `<div class="card" style="border-color:rgba(var(--acR),.5)"><div class="row" style="justify-content:space-between"><b>🚀 Vos premiers pas</b><span class="mu tiny">${d}/${L.length}</span></div>
    <div class="pbar" style="margin:8px 0 10px"><i style="width:${d / L.length * 100}%"></i></div>
    ${L.map(s => `<div class="row small" style="padding:5px 0;gap:8px;${s.ok ? 'color:var(--ac2)' : s === n ? 'font-weight:800' : 'color:var(--mu)'}"><span>${s.ok ? '✅' : s === n ? '👉' : '⬜'}</span><span style="flex:1">${s.l}${s.opt ? ' <span class="mu tiny">(conseillé)</span>' : ''}</span></div>`).join('')}
    ${n ? `<div class="grid2" style="margin-top:10px"><button class="btn pri" style="${n.skip ? '' : 'grid-column:1/-1'}" onclick="${n.go}">${n.b}</button>${n.skip ? `<button class="btn ghost" onclick="${n.skip}">Plus tard</button>` : ''}</div>` : ''}
    <div class="mu tiny" style="text-align:right;margin-top:8px"><a onclick="S.stepsHide=1;save();render()">Masquer ce guide</a></div></div>`;
}
// ---------- accès rapides (une ligne, accueil) ----------
function quickRow() {
  const Q = [['🛰️', 'Sortie GPS', 'gpsSheet()'], ['⏱', 'Chrono', 'quickTimer()'], ['🎧', 'Cardio guidé', 'guideSheet()'], ['📚', 'Exercices', "go('lib')"]];
  return `<div class="tools q4" style="margin-top:14px">${Q.map(([e, n, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b></button>`).join('')}</div>`;
}
// ---------- découpage des sections du profil (réutilisées dans Progrès) ----------
function profilSegs() { const parts = profilRaw().split(/<!--§(\w+)-->/), o = { head: parts[0] }; for (let i = 1; i < parts.length; i += 2) o[parts[i]] = parts[i + 1]; return o; }
let OPEN = {};
const fold = (k, title, sub, body) => `<details class="fold" ${OPEN[k] ? 'open' : ''} ontoggle="OPEN['${k}']=this.open"><summary><span style="flex:1"><b>${title}</b><small class="mu">${sub}</small></span>${ic('right')}</summary><div class="fold-b">${body}</div></details>`;
function vProfil() {
  const P = profilSegs();
  $('#view').innerHTML = P.head + staleCard()
    + profBlock('👤 Moi', 'Santé, blessures, corps et sports pratiqués') + P.sante + P.moi
    + profBlock('🏋️ Mon entraînement', 'Objectif, matériel, jours et rappels') + matLine() + P.entr + fold('rap', '🔔 Rappels et partenaire', 'Jours et heure de séance, s’entraîner à deux', P.rappels + P.duo)
    + profBlock('⚙️ Réglages et données', '')
    + `<button class="li" onclick="whereSheet()"><span class="em">🧭</span><span class="t"><b>Où trouver quoi ?</b><small>Le plan de l’appli, en un écran</small></span>${ic('right')}</button>`
    + fold('reg', '⚙️ Affichage et séance', 'Couleur de l’appli, voix, grand affichage, RIR, séances par jour', (P.theme || '') + P.affich + ffSetting() + P.motiv + perDaySetting() + `<div class="grid2" style="margin-top:8px"><button class="btn" onclick="shortcutsSheet()">📲 Raccourcis iPhone</button><button class="btn" onclick="offlineSheet()">📶 Photos hors ligne</button></div>`)
    + fold('con', '⌚ Montre, Strava et zones cardio', 'Garmin, Strava, import de fichiers, assistant', P.connex)
    + fold('srv', '☁️ Notifications et sauvegarde en ligne', 'Facultatif · rappels sur le téléphone, données chiffrées', serverSection())
    + fold('dat', '💾 Sauvegarde et données', 'Exporter, transférer, restaurer', P.data)
    + shareAppCard();
  loadThumbs(); foldScroll();
}
// ouvre un menu replié du profil et y descend (utilisé par la recherche)
function goFold(k) { OPEN[k] = true; FOLDGO = k; go('profil'); }
let FOLDGO = null;
function foldScroll() { if (!FOLDGO) return; const k = FOLDGO; FOLDGO = null; setTimeout(() => { const d = document.querySelector(`details[ontoggle*="'${k}'"]`); if (d) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); }
// ---------- Progrès ----------
let progT = 'apercu', trT = 'go';
function vProgres() {
  if (route.t) { progT = route.t; delete route.t; } if (progT === 'succes') { progT = 'apercu'; OPEN.succes = true; } if (progT === 'sports') progT = 'histo';
  const T = [['apercu', 'Aperçu'], ['histo', 'Historique'], ['corps', 'Corps & tests'], ['amis', 'Amis']];
  let h = `<h1 class="vt">Progrès</h1><div class="seg">${T.map(([k, l]) => `<button class="${progT === k ? 'on' : ''}" onclick="progT='${k}';render()">${l}</button>`).join('')}</div>`;
  const P = progT === 'histo' || progT === 'amis' ? null : profilSegs();
  if (progT === 'apercu') h += monthLine() + rankCard() + `<div class="grid2" style="margin:12px 0"><button class="btn" onclick="go('charges')">📈 Mes charges</button><button class="btn" onclick="bilansSheet()">📊 Bilans & PDF</button></div>`
    + goalsCard() + P.goals + recovCard() + muscleMapCard() + `<div class="grid2" style="margin-top:10px"><button class="btn ghost" onclick="heatSheet()">🔥 Carte de chaleur</button><button class="btn ghost" onclick="go('sports',{t:'histo'})">⚖️ Comparer des séances</button></div>` + `<h3 class="sec">💪 Mes progrès</h3><div class="card">${progHtml()}</div>` + fold('succes', '🏅 Succès, badges et rangs', 'Ce que vous avez débloqué', P.succes);
  else if (progT === 'histo') h += histHtml();
  else if (progT === 'corps') h += `<div class="grid2" style="margin:12px 0"><button class="btn" onclick="startTest()">🧪 Test de capacités</button><button class="btn" onclick="tmodHub()">🔬 Tests complémentaires</button></div>` + P.tests + P.corps;
  else h += amisHtml() + `<h3 class="sec">Mon profil, mon coach</h3>` + socialSection() + `<button class="li" style="margin-top:8px" onclick="go('defis')"><span class="em">🔗</span><span class="t"><b>Défis par lien</b><small>Sans compte : un lien qui circule entre amis</small></span>${ic('right')}</button>`;
  $('#view').innerHTML = h;
  if (progT === 'corps') { bodyChart(); drawTestEvo(); } loadThumbs();
}
function bilansSheet() {
  sheet(`<h2>📊 Bilans</h2>
    <button class="li" onclick="closeSheet();bilanSheet()"><span class="em">🗓️</span><span class="t"><b>Bilan de la semaine</b><small>Séances, régularité, conseils pour la suivante</small></span>${ic('right')}</button>
    <button class="li" onclick="closeSheet();monthReport()"><span class="em">📆</span><span class="t"><b>Rapport du mois</b><small>À lire dans l’appli</small></span>${ic('right')}</button>
    <button class="li" onclick="pdfSheet()"><span class="em">📄</span><span class="t"><b>Bilan mensuel en PDF</b><small>À garder ou à envoyer à un coach, kiné, médecin</small></span>${ic('right')}</button>`);
}
// ---------- S’entraîner : programmes rangés par familles ----------
const PFAM = [['debut', '🌱 Débuter ou reprendre', ['premiers', 'feminin', 'postpartum', 'remise', 'courir30', 'pdc1']], ['maison', '🏠 À la maison, sans matériel', ['maison', 'pdcx', 'pdc2', 'pdc3', 'gainel']], ['kb', '🔔 Kettlebell seule', ['kb1', 'kb2', 'kb3']],
  ['muscle', '💪 Muscle et force (salle)', ['fb', 'hb', 'force']], ['poids', '🔥 Perte de poids', ['perte']], ['endu', '🏃 Course, vélo, natation', ['5k', '10k', 'objcourse', 'nage', 'veloP']], ['velo', '🚴 Vélo : 8 objectifs, du débutant à l’élite', ['v_base', 'v_ftp', 'v_vo2', 'v_block', 'v_cyclo', 'v_climb', 'v_tt', 'v_crit']], ['tri', '🏊🚴🏃 Triathlon : du Sprint à l’Ironman', ['tri_S', 'tri_M', 'tri_H', 'tri_IM']],
  ['tendon', '🦴 Tendons solides (prévention)', ['tendons']], ['mob', '🧘 Mobilité, souplesse, dos', ['mob', 'mobfull', 'souple', 'dos']], ['obj', '🎯 Objectifs précis', ['objpompes', 'objtractions']]];
function progFamilies() {
  const seen = new Set(), rows = PFAM.map(([k, t, ids]) => { const L = ids.map(id => PROGRAMS.find(p => p.id === id)).filter(Boolean); L.forEach(p => seen.add(p.id)); return [k, t, L]; });
  const rest = PROGRAMS.filter(p => !seen.has(p.id) && !p.reh && !p.spec && (p.seances || p.weeks)); if (rest.length) rows.push(['autres', '📦 Autres', rest]);
  return rows.filter(r => r[2].length).map(([k, t, L]) => fold('pf_' + k, t, `${L.length} programme${L.length > 1 ? 's' : ''} · ${[...new Set(L.map(p => NIV[p.niv]))].join(', ')}`, L.map(p => progRow(p)).join(''))).join('')
    + `<button class="li" style="border-color:rgba(56,189,248,.45);margin-top:8px" onclick="rehSheet()"><span class="em" style="font-size:24px">🩹</span><span class="t"><b>Rééducation : se reconstruire</b><small>Après blessure ou opération, avec l’accord de votre kiné</small></span>${ic('right')}</button>`;
}
function startGrid() {
  const nx = nextProgSession(), A = [nx ? ['📋', 'Séance du programme', esc(nx.s.nom), 'startProgSession()'] : ['⚡', 'Séance du jour', '20, 40 ou 60 min', 'dayPlanSheet()'],
    ['🛰️', 'Sortie GPS', 'course, vélo, marche', 'gpsSheet()'], ['▶️', 'Séance libre', 'chrono, séries, repos', 'startPicker()'], ['🔥', 'WOD', WODS.length + ' classiques', "go('wods')"]];
  return `<div class="start4">${A.map(([e, n, d, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
}
function trainTools() {
  const T = [['📚', 'Exercices', LIB.length + ' mouvements', "go('lib')"], ['✍️', 'Créer', 'ma séance', 'createSession()'], ['🎧', 'Cardio guidé', 'à la voix', 'guideSheet()'], ['⚡', 'Fractionné', 'guidé au GPS', 'ivSheet()'],
    ['⏱', 'Chrono', 'de repos', 'quickTimer()'], ['🧮', 'Disques', 'calculateur', 'plateCalc()']];
  return `<div class="tools">${T.filter(t => typeof window[t[3].replace(/\(.*$/, '')] === 'function' || /^go\(/.test(t[3])).map(([e, n, s, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${esc(s)}</small></button>`).join('')}</div>`;
}
function vProgrammes() {
  const parts = progRaw().split(/<!--§(\w+)-->/), P = {}; for (let i = 1; i < parts.length; i += 2) P[parts[i]] = parts[i + 1];
  if (route.t) { trT = route.t; delete route.t; }
  const T = [['go', '▶️ Démarrer'], ['prog', '📋 Programmes'], ['tools', '🧰 Outils']];
  let h = `<h1 class="vt">S’entraîner</h1>${trainSearch()}<div class="seg">${T.map(([k, l]) => `<button class="${trT === k ? 'on' : ''}" onclick="trT='${k}';render();window.scrollTo(0,0)">${l}</button>`).join('')}</div>`;
  if (trT === 'go') {
    h += `<button class="btn pri w qs-go" style="margin:12px 0 4px" onclick="qsSheet()">▶️ Je m’entraîne maintenant <small>3 questions, 10 secondes</small></button>` + favHtml() + redoLine() + startGrid() + (S.prog ? P.encours : (S.tests.length ? '' : P.test) + P.rec);
    h += S.prog ? '' : `<button class="li" style="margin-top:10px" onclick="trT='prog';render()"><span class="em">📋</span><span class="t"><b>Choisir ou créer un programme</b><small>Plus de 60 programmes, ou le vôtre en 10 questions</small></span>${ic('right')}</button>`;
    const tp = (S.templates || []).slice(-4).reverse();
    if (tp.length) h += `<h3 class="sec">Mes séances types</h3>` + tp.map(t => `<button class="li" onclick="startLive(JSON.parse(JSON.stringify(S.templates.find(x=>x.id==='${t.id}'))))"><span class="em">${(SPORTS[t.sport] || SPORTS.autre).ic}</span><span class="t"><b>${esc(t.nom)}</b><small>${(t.items || []).length} exercices</small></span>${ic('play')}</button>`).join('');
  } else if (trT === 'prog') h += P.custom + `<h3 class="sec">Programmes tout prêts</h3>` + progFamilies() + P.sports;
  else h += trainTools() + `<h3 class="sec">Séances guidées</h3><div class="tools">${[['🔥', 'Abdos 8 min', 'guidé à la voix', 'abdosSheet()'], ['🚣', 'Rameur', 'coups / min, minuteur', "startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})"], ['🧘', 'Mobilité', 'programmes', "trT='prog';OPEN.pf_mob=true;render()"]].map(([e, n, s, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${s}</small></button>`).join('')}</div>`;
  $('#view').innerHTML = h;
}
