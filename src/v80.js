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
const MUSC_N = { quadris: 'cuisses', ischios: 'ischios', fessiers: 'fessiers', mollets: 'mollets', pecs: 'pectoraux', dorsaux: 'dos', milieudos: 'dos', lombaires: 'lombaires', epaules: 'épaules', biceps: 'biceps', triceps: 'triceps', abdos: 'abdos' };
function dayMuscles(items) { const M = new Set(); (items || []).forEach(it => { const m = mvById(it.mv); (m && m.pk || []).forEach(k => M.add(k)); }); return M; }
function dayLoad(L) { return L.reduce((a, s) => a + (+s.dur || 0) * (+s.rpe || 6), 0); } // charge = durée × effort ressenti
function secondSession(done, nx) {
  const per = +S.profile.perDay || 1, load = dayLoad(done), worked = dayMuscles(done.flatMap(s => s.items || [])), heavy = load >= 480 || done.length >= 2;
  const nxM = nx ? dayMuscles(nx.s.items) : new Set(), same = [...nxM].filter(k => worked.has(k)), overlap = nxM.size ? same.length / nxM.size : 0;
  const cardioDone = done.some(s => SPORTS[s.sport] && SPORTS[s.sport].kind === 'cardio');
  if (per < 2 && !heavy) return `<button class="btn ghost w" style="margin-top:10px" onclick="S.profile.perDay=2;save();render()">➕ Je fais parfois 2 séances par jour</button>`;
  if (done.length >= 2) return `<div class="tip" style="margin-top:10px">💤 ${done.length} séances aujourd’hui : place à la récupération (repas, hydratation, sommeil).</div>`;
  const warn = heavy ? '⚠️ Journée déjà chargée : choisissez une séance <b>légère</b>.' : same.length ? `⚠️ Ce matin : ${[...new Set(same.map(k => MUSC_N[k] || k))].slice(0, 3).join(', ')}. Évitez de les retravailler lourdement.` : '✅ Les muscles du programme sont différents de ceux de ce matin.';
  const opts = [];
  if (nx && !heavy && overlap < .5) opts.push(`<button class="btn pri" style="grid-column:1/-1" onclick="startProgSession()">📋 ${esc(nx.s.nom)}</button>`);
  opts.push(cardioDone ? `<button class="btn" onclick="secondMob()">🧘 Mobilité 15 min</button>` : `<button class="btn" onclick="gpsSheet()">🛰️ Cardio facile 20-30 min</button>`);
  opts.push(cardioDone ? `<button class="btn" onclick="startPicker()">▶️ Séance libre</button>` : `<button class="btn" onclick="secondMob()">🧘 Mobilité 15 min</button>`);
  return `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><b>2e séance du jour ?</b><div class="mu small" style="margin:4px 0 8px;line-height:1.45">${warn}</div><div class="grid2">${opts.join('')}</div></div>`;
}
function secondMob() { const p = PROGRAMS.find(x => x.id === 'mob') || PROGRAMS.find(x => x.obj === 'mobilite'); if (!p) return startPicker('mobilite'); startLive(JSON.parse(JSON.stringify(p.seances[0])), {}); }

// ---------- Recherche dans toute l’appli ----------
const srchNorm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ');
const FEAT = [
  ['✍️', 'Entrer mes chiffres connus', 'ftp vma vo2max 1rm fc max repos chrono statistiques saisir test sportif', 'knownStats()'], ['🚴', 'Créer une séance vélo', 'velo intervalles zwift watts ftp seance structuree', 'bkBuilder()'], ['🏊', 'Préparer un triathlon', 'triathlon ironman 70.3 olympique sprint preparation plan', 'triPlanForm()'],
  ['🎨', 'Couleur de l’appli', 'theme couleur rouge bleu vert violet orange rose personnaliser apparence', "go('profil');setTimeout(()=>{try{goFold('reg')}catch(e){}},50)"], ['🛰️', 'Sortie GPS', 'course velo marche ski trace carte vitesse allure', 'gpsSheet()'], ['🧭', 'Suivre un parcours', 'gpx itineraire trace fantome refaire', 'rtPick()'], ['👻', 'Courir contre mon fantôme', 'record parcours ghost', 'rtPick()'],
  ['⚡', 'Fractionné guidé', 'intervalles vma 400 1000 fractionne', 'ivSheet()'], ['📥', 'Cartes hors ligne', 'telecharger carte sans reseau montagne', 'offSheet()'], ['🔊', 'Annonces vocales', 'voix kilometre audio', "vocSheet('course')"],
  ['📊', 'Indicateurs GPS', 'ecran donnees vitesse personnaliser', "gmSheet('course')"], ['▶️', 'Séance libre', 'demarrer commencer muscu chrono series', 'startPicker()'], ['⚡', 'Séance du jour', '20 40 60 minutes rapide', 'dayPlanSheet()'],
  ['✍️', 'Enregistrer une séance faite', 'ajouter saisir oubli', 'logForm()'], ['🎙️', 'Raconter une séance', 'dictee vocal texte', 'quickLog()'], ['🔥', 'WOD', 'crossfit murph fran cindy crossops militaire operationnel commando hero', "go('wods')"],
  ['📚', 'Exercices', 'mouvements bibliotheque technique', "go('lib')"], ['📋', 'Programmes', 'plan entrainement', "go('programmes',{t:'prog'})"], ['🛠️', 'Créer mon programme', 'programme sur mesure personnalise custom creer questions mon propre', 'pbOpen()'], ['📝', 'Modifier mon programme', 'changer exercice programme cree remplacer', "go('programmes',{t:'prog'})"], ['📜', 'Historique des séances', 'historique toutes mes seances passees anciennes liste journal', "go('sports',{t:'histo'})"], ['💪', 'Mes progrès', 'progression evolution stagne progresse augmenter', "go('sports',{t:'apercu'})"], ['⏱', 'Temps par séance', 'duree minutes seance courte longue temps disponible', "go('profil')"], ['🧭', 'Où trouver quoi ?', 'aide perdu navigation menu plan carte', 'whereSheet()'], ['🦴', 'Tendons solides', 'tendon isometrie achille rotulien tendinite', "openProg('tendons')"],
  ['🩹', 'Rééducation', 'blessure operation genou dos epaule kine', 'rehSheet()'], ['🧪', 'Test de capacités', 'niveau evaluation retest', 'startTest()'], ['🔬', 'Tests complémentaires', 'force 1rm vma mobilite saut', 'tmodHub()'],
  ['⚖️', 'Pesée et mensurations', 'poids taille corps mesures', 'mesStart()'], ['📸', 'Photo du mois', 'avant apres photo', 'photoMonthSheet()'], ['💓', 'Pouls au repos', 'frequence cardiaque coeur bpm', 'fcRestSheet()'],
  ['🔋', 'Récupération par muscle', 'recup fatigue courbatures muscles prets repos', 'recovSheet()'], ['🔥', 'Carte de chaleur', 'heatmap parcours gps carte toutes sorties', 'heatSheet()'], ['⚖️', 'Comparer deux séances', 'comparateur comparaison avant apres progres seance', "go('sports',{t:'histo'});toast('Ouvrez une séance puis « Comparer »')"],
  ['📄', 'Bilan PDF', 'rapport mensuel imprimer envoyer medecin coach', 'pdfSheet()'], ['🗓️', 'Bilan de la semaine', 'resume semaine', 'bilanSheet()'], ['📆', 'Rapport du mois', 'mois resume', 'monthReport()'],
  ['📈', 'Mes charges', 'poids souleves 1rm progression muscu', "go('charges')"], ['🏅', 'Records', 'meilleur pr temps', "go('sports',{t:'histo'})"], ['📅', 'Calendrier', 'mois jours suivi', "go('home')"],
  ['🏅', 'Badges et succès', 'trophees rangs niveau xp', "go('sports',{t:'succes'})"], ['👥', 'Amis et classements', 'groupe classement social pseudo', "go('sports',{t:'amis'})"], ['🏆', 'Défi du mois', 'challenge amis mois', "go('sports',{t:'amis'})"],
  ['🔗', 'Défis par lien', 'defi partager lien', "go('defis')"], ['🧑‍🏫', 'Mon coach', 'coach client suivi', "go('sports',{t:'amis'})"], ['📋', 'Espace coach', 'coach eleves clients', "go('coach')"],
  ['🟧', 'Strava', 'connexion import synchro', "goFold('con')"], ['⌚', 'Montre et import', 'garmin apple watch fichier fit gpx tcx', "goFold('con')"], ['❤️', 'Zones cardio', 'frequence cardiaque fc max', 'openCoach()'],
  ['📝', 'Forme du jour', 'sommeil energie fatigue courbatures', 'readyForm()'], ['🩹', 'Douleurs', 'mal blessure', 'painForm()'], ['🎯', 'Objectif ou événement', 'course competition date marathon', 'eventForm()'],
  ['🍽️', 'Nutrition', 'manger proteines repas calories', 'nutritionSheet()'], ['🧮', 'Calculateur de disques', 'barre charge plaques', 'plateCalc()'], ['⏱', 'Chrono de repos', 'minuteur timer', 'quickTimer()'],
  ['🎧', 'Cardio guidé', 'audio seance guidee rameur velo', 'guideSheet()'], ['🔥', 'Abdos 8 min guidé', 'abdos ventre video youtube 8 minutes crunch', 'abdosSheet()'], ['⏳', 'Minuteur rameur / cadence', 'rameur coups par minute cadence compte a rebours timer inverse', "startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})"], ['🔔', 'Rappels', 'notification heure jours', "goFold('rap')"], ['☁️', 'Sauvegarde en ligne', 'serveur synchro notifications', "goFold('srv')"],
  ['💾', 'Exporter mes données', 'sauvegarde transfert restaurer', "goFold('dat')"], ['⚙️', 'Réglages', 'affichage voix grand ecran rir', "goFold('reg')"], ['2️⃣', 'Deux séances par jour', 'matin soir double', "goFold('reg')"],
  ['📤', 'Partager l’appli', 'inviter whatsapp qr code', 'shareAppNow()'], ['📲', 'Raccourcis iPhone', 'siri widget', 'shortcutsSheet()'], ['👤', 'Mon profil', 'age sante taille sexe', "go('profil')"]
];
let SRCH = '';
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
  LIB.filter(m => !m.dup && ok(m.n + ' ' + (m.g || ''))).slice(0, 6).forEach(m => R.push({ e: '💪', n: m.n, d: 'Exercice · ' + (m.g || ''), a: `openMv('${m.id}',1)` }));
  return R;
}
function searchRun() {
  const el = $('#srchR'); if (!el) return; const R = searchHits(SRCH);
  if (!R) { el.innerHTML = `<div class="mu tiny" style="margin:4px 2px 8px">Raccourcis</div><div class="chips" style="flex-wrap:wrap">${['GPS', 'Pesée', 'Bilan PDF', 'Test', 'Strava', 'Amis', 'Programmes', 'WOD', 'Rappels', 'Sauvegarde'].map(t => `<button class="chip" onclick="SRCH='${t}';$('#srchI').value='${t}';searchRun()">${t}</button>`).join('')}</div>`; return; }
  el.innerHTML = R.length ? R.slice(0, 24).map(r => `<button class="li" onclick="closeSheet();setTimeout(()=>{${r.a.replace(/"/g, '&quot;')}},180)"><span class="em">${r.e}</span><span class="t"><b>${esc(r.n)}</b><small>${esc(r.d)}</small></span>${ic('right')}</button>`).join('') : `<p class="mu small">Rien trouvé pour « ${esc(SRCH)} ». Essayez un autre mot.</p>`;
}
