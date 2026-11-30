// =====================================================================
// ApexFit v6.6 : réorganisation de l’interface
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
  return `<div class="card" style="border-color:rgba(34,197,94,.5)"><div class="row" style="justify-content:space-between"><b>🚀 Vos premiers pas</b><span class="mu tiny">${d}/${L.length}</span></div>
    <div class="pbar" style="margin:8px 0 10px"><i style="width:${d / L.length * 100}%"></i></div>
    ${L.map(s => `<div class="row small" style="padding:5px 0;gap:8px;${s.ok ? 'color:#4ade80' : s === n ? 'font-weight:800' : 'color:var(--mu)'}"><span>${s.ok ? '✅' : s === n ? '👉' : '⬜'}</span><span style="flex:1">${s.l}${s.opt ? ' <span class="mu tiny">(conseillé)</span>' : ''}</span></div>`).join('')}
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
  $('#view').innerHTML = P.head + shareAppCard() + P.sante + P.moi + P.entr
    + `<h3 class="sec">Paramètres</h3>`
    + fold('reg', '⚙️ Réglages de l’appli', 'Voix, affichage, écran allumé, mode débutant, cycle', P.affich + P.motiv)
    + fold('rap', '🔔 Rappels et partenaire', 'Jours et heure de séance, s’entraîner à deux', P.rappels + P.duo)
    + fold('con', '⌚ Montre, Strava et coach IA', 'Garmin, Strava, zones cardio, assistant', P.connex)
    + fold('soc', '🏆 Amis, classements et coach', 'Groupes, classement général, mon coach, espace coach', socialSection())
    + fold('srv', '☁️ Serveur : notifications et sauvegarde en ligne', 'Facultatif · rappels sur le téléphone, données chiffrées', serverSection())
    + fold('dat', '💾 Sauvegarde et données', 'Exporter, transférer, restaurer', P.data);
  loadThumbs();
}
// ---------- Progrès ----------
let progT = 'apercu';
function vProgres() {
  if (route.t) { progT = route.t; delete route.t; }
  const T = [['apercu', 'Aperçu'], ['sports', 'Sports'], ['corps', 'Corps'], ['succes', 'Succès'], ['amis', 'Amis']];
  let h = `<h1 class="vt">Progrès</h1><div class="seg">${T.map(([k, l]) => `<button class="${progT === k ? 'on' : ''}" onclick="progT='${k}';render()">${l}</button>`).join('')}</div>`;
  const P = progT === 'sports' || progT === 'amis' ? null : profilSegs();
  if (progT === 'apercu') h += rankCard() + `<div class="grid3" style="margin:12px 0"><button class="btn" onclick="go('charges')">📈 Charges</button><button class="btn" onclick="bilanSheet()">📊 Bilan</button><button class="btn" onclick="monthReport()">📸 Mois</button></div>`
    + goalsCard() + P.goals + muscleMapCard() + `<h3 class="sec">Calendrier</h3><div class="card">${calendar()}</div>`;
  else if (progT === 'sports') h += vSports();
  else if (progT === 'corps') h += P.tests + P.corps;
  else if (progT === 'amis') h += amisHtml();
  else h += P.succes;
  $('#view').innerHTML = h;
  if (progT === 'corps') { bodyChart(); drawTestEvo(); } loadThumbs();
}
// ---------- S’entraîner : programmes rangés par familles ----------
const PFAM = [['debut', '🌱 Débuter ou reprendre', ['premiers', 'feminin', 'postpartum', 'remise', 'courir30', 'pdc1']], ['maison', '🏠 À la maison, sans matériel', ['maison', 'pdcx', 'pdc2', 'pdc3', 'gainel']],
  ['muscle', '💪 Muscle et force (salle)', ['fb', 'hb', 'force']], ['poids', '🔥 Perte de poids', ['perte']], ['endu', '🏃 Course, vélo, natation', ['5k', '10k', 'objcourse', 'nage', 'veloP']],
  ['mob', '🧘 Mobilité, souplesse, dos', ['mob', 'mobfull', 'souple', 'dos']], ['obj', '🎯 Objectifs précis', ['objpompes', 'objtractions']]];
function progFamilies() {
  const seen = new Set(), rows = PFAM.map(([k, t, ids]) => { const L = ids.map(id => PROGRAMS.find(p => p.id === id)).filter(Boolean); L.forEach(p => seen.add(p.id)); return [k, t, L]; });
  const rest = PROGRAMS.filter(p => !seen.has(p.id) && !p.reh && !p.spec && (p.seances || p.weeks)); if (rest.length) rows.push(['autres', '📦 Autres', rest]);
  return rows.filter(r => r[2].length).map(([k, t, L]) => fold('pf_' + k, t, `${L.length} programme${L.length > 1 ? 's' : ''} · ${[...new Set(L.map(p => NIV[p.niv]))].join(', ')}`, L.map(p => progRow(p)).join(''))).join('')
    + `<button class="li" style="border-color:rgba(56,189,248,.45);margin-top:8px" onclick="rehSheet()"><span class="em" style="font-size:24px">🩹</span><span class="t"><b>Rééducation : se reconstruire</b><small>Après blessure ou opération, avec l’accord de votre kiné</small></span>${ic('right')}</button>`;
}
function trainTools() {
  const T = [['🔥', 'WOD', WODS.length + ' classiques', "go('wods')"], ['🛰️', 'Sortie GPS', 'tracé en direct', 'gpsSheet()'], ['📚', 'Exercices', LIB.length + ' mouvements', "go('lib')"], ['✍️', 'Créer', 'ma séance', 'createSession()'], ['🎧', 'Cardio guidé', 'à la voix', 'guideSheet()'], ['⏱', 'Chrono', 'de repos', 'quickTimer()'],
    ['🧮', 'Disques', 'calculateur', 'plateCalc()'], ['🏆', 'Défis', 'entre amis', "go('defis')"], ['🍽️', 'Nutrition', 'mon plan', 'nutritionSheet()'], ['📲', 'Raccourcis', 'iPhone, Siri', 'shortcutsSheet()'], ['📶', 'Hors ligne', 'photos', 'offlineSheet()']];
  return `<div class="tools">${T.filter(t => typeof window[t[3].replace(/\(.*$/, '')] === 'function' || /^go\(/.test(t[3])).map(([e, n, s, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${esc(s)}</small></button>`).join('')}</div>`;
}
function vProgrammes() {
  const parts = progRaw().split(/<!--§(\w+)-->/), P = {}; for (let i = 1; i < parts.length; i += 2) P[parts[i]] = parts[i + 1];
  let h = `<h1 class="vt">S’entraîner</h1>`;
  if (S.prog) h += P.encours;
  else h += (S.tests.length ? '' : P.test) + P.rec;
  h += `<h3 class="sec">Boîte à outils</h3>` + trainTools() + P.sports
    + `<h3 class="sec">Tous les programmes</h3>` + P.custom + progFamilies();
  if (S.prog) h += (S.tests.length ? P.test : '') + P.rec;
  else if (S.tests.length) h += P.test;
  $('#view').innerHTML = h;
}
