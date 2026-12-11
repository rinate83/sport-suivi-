// =====================================================================
// Bogatyr v5.8 : 70 succès en 6 familles, parcours débutant (mode simplifié, « trop dur ? », lexique),
// programmes Premiers pas, Je cours 30 min, Remise en forme au féminin, Reprise après bébé, suivi du cycle (facultatif)
// =====================================================================

// ---------- programmes doux (poids du corps, faible impact) ----------
const wkSess = (w, list) => list.map((s, i) => ({ ...s, nom: `Sem. ${w + 1} · ${s.nom}`, key: `${w}-${i}`, week: w + 1 }));
PROGRAMS.unshift(
  { id: 'premiers', nom: 'Premiers pas', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '👟', debut: 1,
    desc: 'Pour démarrer de zéro : 3 séances de 20 à 30 minutes par semaine, sans matériel, sans sauts. Des mouvements simples pour prendre confiance, puis on augmente doucement.',
    prog: 'Semaines 1-2 : 2 tours. Semaines 3-4 : 3 tours. Semaines 5-6 : mouvements un peu plus difficiles. Si c’est trop dur, touchez « Trop dur ? » pendant la séance.',
    weeks: Array.from({ length: 6 }, (_, w) => { const t = w < 2 ? 2 : 3, adv = w >= 4; return wkSess(w, [
      { nom: 'Corps entier', sport: 'muscu', items: [I(adv ? 'goblet' : 'squatchaise', t, adv ? 10 : 8 + w, 75), I(adv ? 'pompeincl' : 'pompemur', t, 8 + w, 75), I('pont', t, 10 + w, 60), T('birddog', t, 20 + w * 4, 45), T('gainage', 2, 15 + w * 5, 45)] },
      { nom: 'Marche active', sport: 'marche', dist: 2 + w * .4, blocks: [B('Échauffement', '5 min de marche tranquille'), B('Marche active', `${15 + w * 3} min à allure soutenue : vous pouvez parler, mais pas chanter`), B('Retour au calme', '5 min lent + étirement des mollets')] },
      { nom: 'Gainage et mobilité', sport: 'muscu', items: [T('chatvache', 2, 40, 15), T('deadbug', t, 20 + w * 4, 45), I('glutepont1', t, 6 + w, 45), T('gainlat', 2, 12 + w * 3, 30), T('worlds', 2, 40, 15)] }]); }) },
  { id: 'courir30', nom: 'Je cours 30 min en 8 semaines', obj: 'endurance', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🏃‍♀️', debut: 1,
    desc: 'Du canapé à 30 minutes de course sans s’arrêter, en alternant course très lente et marche. Guidage vocal possible : le téléphone vous dit quand courir et quand marcher.',
    prog: 'Courez lentement, au point de pouvoir parler. Si une semaine est trop dure, refaites-la : il n’y a aucune course contre la montre.',
    weeks: [[1, 2, 8], [2, 2, 6], [3, 2, 5], [5, 2, 4], [8, 2, 3], [12, 2, 2], [20, 2, 1], [30, 0, 1]].map(([c, m, k], w) => wkSess(w, [0, 1, 2].map(j => ({ nom: k > 1 ? `${k} × (${c} min course + ${m} min marche)` : `${c} min de course${w === 7 && j === 2 ? ' 🎉' : ''}`, sport: 'course', gw: [c, m, k], dist: Math.round((c * k * 0.13 + m * k * .09) * 10) / 10,
      blocks: [B('Échauffement', '5 min de marche rapide'), B('Corps de séance', k > 1 ? `${k} fois : ${c} min de course très lente puis ${m} min de marche` : `${c} min de course très lente, sans vous arrêter`), B('Retour au calme', '5 min de marche + étirements des mollets et des cuisses')] })))) },
  { id: 'feminin', nom: 'Remise en forme au féminin', obj: 'forme', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🌸', debut: 1,
    desc: 'Tonifier fessiers, jambes, ventre et haut du corps, améliorer la posture et le souffle. Sans sauts (doux pour les articulations et le périnée), à la maison, 30 minutes.',
    prog: 'On ajoute 2 répétitions toutes les 2 semaines, puis une 3e série. Pour les femmes, le haut du corps progresse aussi vite que les jambes : ne le négligez pas !',
    weeks: Array.from({ length: 8 }, (_, w) => { const t = w < 3 ? 2 : 3, r = 10 + Math.floor(w / 2) * 2; return wkSess(w, [
      { nom: 'Fessiers et jambes', sport: 'muscu', items: [I(w < 4 ? 'squatchaise' : 'goblet', t, r, 60), I('pont', t, r + 4, 45), I('kickbackfess', t, r, 45), I('fentes', t, Math.round(r * .7), 60), T('chaise', 2, 20 + w * 4, 45)] },
      { nom: 'Haut du corps et posture', sport: 'muscu', items: [I(w < 4 ? 'pompemur' : 'pompeincl', t, r, 60), I('dipschaise', t, Math.round(r * .7), 60), T('superman', t, 20 + w * 3, 30), T('birddog', t, 30, 30), T('epaulesmob', 1, 60, 15)] },
      { nom: 'Ventre, souffle et marche', sport: 'muscu', items: [T('diaphragme', 1, 90, 15), T('deadbug', t, 25 + w * 3, 30), T('gainlat', t, 15 + w * 3, 30), T('gainage', t, 20 + w * 5, 30), T('active', 1, 900 + w * 120, 0)] }]); }) },
  { id: 'postpartum', nom: 'Reprise après bébé', obj: 'forme', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🤱', debut: 1,
    desc: 'Reprise progressive après l’accouchement : respiration, sangle abdominale profonde, fessiers, posture, marche. Sans crunchs, sans sauts, sans charges lourdes. À commencer après la visite post-natale et la rééducation du périnée.',
    prog: 'Semaines 1-4 : reconnexion (souffle, gainage doux, marche). Semaines 5-8 : renforcement léger. La course et les sauts attendent l’accord du professionnel de santé (souvent pas avant 3 à 4 mois).',
    weeks: Array.from({ length: 8 }, (_, w) => { const t = w < 4 ? 2 : 3; return wkSess(w, [
      { nom: w < 4 ? 'Souffle et reconnexion' : 'Renforcement doux', sport: 'muscu', items: (w < 4 ? [T('diaphragme', 2, 90, 20), T('chatvache', 2, 40, 15), I('pont', t, 8 + w, 45), T('birddog', t, 20, 30), T('deadbug', t, 15 + w * 3, 30)] : [T('diaphragme', 1, 60, 15), I('squatchaise', t, 10, 60), I('glutepont1', t, 8, 45), I('pompemur', t, 10, 60), T('deadbug', t, 30, 30), I('clam', t, 12, 30)]) },
      { nom: 'Marche (avec ou sans poussette)', sport: 'marche', dist: 1.5 + w * .4, blocks: [B('Marche', `${20 + w * 3} min à allure confortable ; ventre engagé doucement à l’expiration`), B('Étirements', 'Chat-vache, ouverture de poitrine (on porte bébé souvent vers l’avant)')] },
      { nom: 'Posture et dos', sport: 'muscu', items: [T('thoracique', 2, 40, 15), T('superman', t, 15 + w * 2, 30), T('epaulesmob', 1, 60, 10), T('pecsetir', 2, 30, 10), T('enfant', 1, 60, 0)] }]); }) }
);

// ---------- point de départ (accueil des nouveaux) ----------
const STARTS = { debut: ['🌱', 'Je débute ou je reprends après longtemps'], peu: ['🙂', 'Je bouge un peu (1 fois par semaine environ)'], regulier: ['💪', 'Je m’entraîne régulièrement'], athlete: ['🏆', 'Je suis très entraîné(e) / athlète'] };
const LEXIQUE = [['Série', 'Un groupe de répétitions faites d’affilée, par exemple 10 squats. Puis on se repose.'], ['Répétition (rép.)', 'Un mouvement complet : descendre puis remonter = 1 répétition.'], ['Repos', 'La pause entre deux séries. L’appli la chronomètre et vous prévient.'],
  ['Gainage', 'Tenir une position (planche) en serrant le ventre, sans bouger.'], ['Échauffement', '5 minutes pour préparer le cœur et les articulations : moins de blessures, plus de force.'], ['Ressenti (RPE)', 'Note de 1 à 10 de la difficulté : 5 = moyen, 8 = dur, 10 = impossible de faire plus.'],
  ['Superset', 'Deux exercices enchaînés sans repos, puis repos. Pour gagner du temps (plus tard !).'], ['Charge / kg', 'Le poids soulevé. Au poids du corps, on laisse vide.'], ['Endurance fondamentale', 'Courir ou pédaler assez lentement pour pouvoir parler : c’est la base de tout progrès en cardio.'], ['Courbatures', 'Petites douleurs musculaires 1 à 3 jours après l’effort : normales au début, elles diminuent vite.']];

// ---------- succès : 70, en familles ----------
const sessHour = s => s.ts ? new Date(s.ts).getHours() : null;
const tonnage = () => S.sessions.reduce((a, s) => a + volKg(s), 0);
const bestKg = mv => Math.max(0, ...S.sessions.flatMap(s => (s.items || []).filter(i => i.mv === mv).flatMap(i => i.sets.filter(z => z.done).map(z => +z.kg || 0))));
const bestReps = (re, w) => Math.max(0, ...S.sessions.flatMap(s => (s.items || []).filter(i => re.test(i.mv)).flatMap(i => i.sets.filter(z => z.done).map(z => w === 's' ? +z.sec || 0 : +z.reps || 0))));
const maxDist = sp => Math.max(0, ...S.sessions.filter(s => s.sport === sp).map(distKm));
const nbSport = (...k) => S.sessions.filter(s => k.includes(s.sport)).length;
const nbProgDebut = () => (S.progDone || []).filter(id => ['premiers', 'courir30', 'feminin', 'postpartum'].includes(id)).length;
const BADGE_CAT = { premiers: '🌱 Premiers pas', regul: '📆 Régularité', force: '🏋️ Force', endu: '🏃 Endurance', decouv: '🧭 Découverte', bien: '🧘 Bien-être' };
const BADGE_OF = { first: 'premiers', s10: 'regul', s50: 'regul', s100: 'regul', st3: 'regul', st7: 'regul', w4: 'regul', w12: 'regul', km50: 'endu', km500: 'endu', h10: 'regul', h100: 'regul', pr1: 'force', pr10: 'force', test2: 'decouv', multi: 'decouv', prog: 'decouv', ready: 'bien' };
const BADGES2 = [
  // premiers pas
  ['b_3', '🌟', 'Bon début', '3 séances', () => [S.sessions.length, 3], 'premiers'], ['b_week', '📅', 'Première semaine', '3 séances en une semaine', () => [Math.max(weekStats(0).n, ...[1, 2, 3, 4].map(k => weekStats(-k).n)), 3], 'premiers'],
  ['b_20min', '⏱', '20 minutes', 'Une séance de 20 min ou plus', () => [Math.max(0, ...S.sessions.map(s => +s.dur || 0)), 20], 'premiers'], ['b_month', '🗓️', 'Premier mois', '4 semaines avec au moins une séance', () => [[0, 1, 2, 3].filter(k => weekStats(-k).n).length, 4], 'premiers'],
  ['b_test', '🧪', 'Je me connais', 'Faire le test de capacités', () => [S.tests.length, 1], 'premiers'], ['b_body', '⚖️', 'Point de départ', 'Noter son poids ou une photo', () => [(S.body || []).length, 1], 'premiers'],
  ['b_run5', '👟', 'Je cours !', 'Courir 5 min d’affilée (programme ou séance)', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'course').map(s => +s.dur || 0)) >= 5 ? 1 : 0, 1], 'premiers'],
  ['b_run30', '🏃‍♀️', '30 minutes de course', 'Une course de 30 min', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'course').map(s => +s.dur || 0)), 30], 'premiers'],
  ['b_debprog', '🎓', 'Diplômé(e)', 'Terminer un programme débutant', () => [nbProgDebut(), 1], 'premiers'], ['b_comeback', '🔁', 'Retour gagnant', 'Reprendre après 2 semaines de pause', () => [comeback(), 1], 'premiers'],
  // régularité
  ['b_25', '🎯', 'Habitué(e)', '25 séances', () => [S.sessions.length, 25], 'regul'], ['b_250', '🦾', 'Machine', '250 séances', () => [S.sessions.length, 250], 'regul'], ['b_500', '👑', 'Monument', '500 séances', () => [S.sessions.length, 500], 'regul'],
  ['b_st14', '🌋', 'Deux semaines non-stop', '14 jours d’affilée', () => [streak(), 14], 'regul'], ['b_st30', '💎', 'Un mois non-stop', '30 jours d’affilée', () => [streak(), 30], 'regul'],
  ['b_w26', '🏔️', 'Six mois solides', '26 semaines d’objectif tenues', () => [weeksOk(), 26], 'regul'], ['b_w52', '🌞', 'Une année entière', '52 semaines d’objectif tenues', () => [weeksOk(), 52], 'regul'],
  ['b_morning', '🌅', 'Lève-tôt', '5 séances avant 8 h', () => [S.sessions.filter(s => sessHour(s) != null && sessHour(s) < 8).length, 5], 'regul'], ['b_night', '🌙', 'Oiseau de nuit', '5 séances après 21 h', () => [S.sessions.filter(s => sessHour(s) >= 21).length, 5], 'regul'],
  ['b_weekend', '🛋️', 'Pas de week-end', '10 séances le samedi ou le dimanche', () => [S.sessions.filter(s => [0, 6].includes(parseD(s.date).getDay())).length, 10], 'regul'], ['b_h500', '⏰', 'Cinq cents heures', '500 h d’entraînement', () => [Math.floor(totalMin() / 60), 500], 'regul'],
  ['b_chal', '🏁', 'Défi du mois', 'Réussir un défi du mois', () => { const c = monthChallenge(); return [c.cur >= c.target ? 1 : (S.chalDone || 0), 1]; }, 'regul'],
  // force
  ['b_t1', '🧱', 'Une tonne', '1 000 kg soulevés au total', () => [Math.floor(tonnage()), 1000], 'force'], ['b_t10', '🚚', 'Dix tonnes', '10 000 kg au total', () => [Math.floor(tonnage()), 10000], 'force'], ['b_t100', '🏗️', 'Cent tonnes', '100 000 kg au total', () => [Math.floor(tonnage()), 100000], 'force'],
  ['b_pr50', '🎖️', 'Collectionneur', '50 records battus', () => [prCount(), 50], 'force'], ['b_bwsq', '🦵', 'Squat au poids du corps', 'Squat barre à votre poids', () => [Math.floor(bestKg('squat')), Math.max(40, Math.round(bodyKg() || 70))], 'force'],
  ['b_bwdc', '🛡️', 'Développé au poids du corps', 'Développé couché à votre poids', () => [Math.floor(bestKg('dc')), Math.max(30, Math.round(bodyKg() || 70))], 'force'], ['b_2bw', '🐂', 'Deux fois mon poids', 'Soulevé de terre à 2 × votre poids', () => [Math.floor(bestKg('sdt')), Math.round(2 * (bodyKg() || 70))], 'force'],
  ['b_trac1', '🧗', 'Première traction', '1 traction complète', () => [bestReps(/^trac(?!assist|scap)/), 1], 'force'], ['b_trac10', '🦍', 'Dix tractions', '10 tractions d’affilée', () => [bestReps(/^trac(?!assist|scap)/), 10], 'force'], ['b_trac20', '🦅', 'Vingt tractions', '20 tractions d’affilée', () => [bestReps(/^trac(?!assist|scap)/), 20], 'force'],
  ['b_pomp1', '✋', 'Première pompe', 'Une pompe au sol', () => [bestReps(/^pompe$/), 1], 'force'], ['b_pomp20', '🤜', 'Vingt pompes', '20 pompes d’affilée', () => [bestReps(/^pompe$/), 20], 'force'], ['b_pomp50', '💥', 'Cinquante pompes', '50 pompes d’affilée', () => [bestReps(/^pompe$/), 50], 'force'],
  ['b_plank2', '🪵', 'Planche de bois', 'Gainage 2 min', () => [bestReps(/^gainage$/, 's'), 120], 'force'], ['b_plank5', '🗿', 'Statue', 'Gainage 5 min', () => [bestReps(/^gainage$/, 's'), 300], 'force'], ['b_elite', '🏆', 'Élite', 'Niveau Élite au test', () => [S.tests.some(t => t.level === 4) ? 1 : 0, 1], 'force'],
  // endurance
  ['b_5k', '🥉', '5 km', 'Courir 5 km', () => [maxDist('course') >= 5 ? 1 : 0, 1], 'endu'], ['b_10k', '🥈', '10 km', 'Courir 10 km', () => [maxDist('course') >= 10 ? 1 : 0, 1], 'endu'], ['b_semi', '🥇', 'Semi-marathon', 'Courir 21,1 km', () => [maxDist('course') >= 21 ? 1 : 0, 1], 'endu'],
  ['b_mara', '🏅', 'Marathonien(ne)', 'Courir 42,2 km', () => [maxDist('course') >= 42 ? 1 : 0, 1], 'endu'], ['b_v50', '🚲', 'Cinquante bornes', 'Sortie vélo de 50 km', () => [maxDist('velo') >= 50 ? 1 : 0, 1], 'endu'], ['b_v100', '🚴', 'Centurion', 'Sortie vélo de 100 km', () => [maxDist('velo') >= 100 ? 1 : 0, 1], 'endu'],
  ['b_km1000', '🌎', 'Mille kilomètres', '1 000 km au total', () => [Math.floor(totalKm()), 1000], 'endu'], ['b_swim1', '🏊', 'Poisson', 'Nager 1 km', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'natation').map(s => +s.dist || 0)) >= 1000 ? 1 : 0, 1], 'endu'],
  ['b_hike', '🥾', 'Randonneur', 'Marche ou rando de 2 h', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'marche').map(s => +s.dur || 0)), 120], 'endu'], ['b_dplus', '⛰️', 'Grimpeur', '1 000 m de D+ en une sortie', () => [Math.max(0, ...S.sessions.map(s => +s.deniv || 0)), 1000], 'endu'],
  ['b_vma15', '⚡', 'Fusée', 'VMA de 15 km/h', () => [Math.floor(perf().vma || vmaFromRuns()), 15], 'endu'], ['b_guide', '🎧', 'Coaché(e) à la voix', '5 séances de cardio guidé', () => [S.sessions.filter(s => /\(guidé\)/.test(s.nom || '')).length, 5], 'endu'],
  // découverte
  ['b_5sp', '🎪', 'Touche-à-tout', '5 sports différents', () => [new Set(S.sessions.map(x => x.sport)).size, 5], 'decouv'], ['b_ex25', '🧩', 'Curieux(se)', '25 exercices différents', () => [new Set(S.sessions.flatMap(s => (s.items || []).map(i => i.mv))).size, 25], 'decouv'],
  ['b_ex100', '📚', 'Encyclopédie', '100 exercices différents', () => [new Set(S.sessions.flatMap(s => (s.items || []).map(i => i.mv))).size, 100], 'decouv'], ['b_ss', '🔗', 'Supersets', 'Faire un superset', () => [S.sessions.some(s => (s.items || []).some(i => i.ss)) ? 1 : 0, 1], 'decouv'],
  ['b_tpl', '✍️', 'Architecte', 'Créer 3 séances types', () => [S.templates.length, 3], 'decouv'], ['b_goal', '🎯', 'Objectif atteint', 'Atteindre un objectif daté', () => [(S.objectifs || []).filter(g => goalForecast(g).done).length, 1], 'decouv'],
  ['b_defi', '🤝', 'Compétiteur', 'Participer à un défi entre amis', () => [(S.defis || []).length, 1], 'decouv'], ['b_duo', '👥', 'Binôme', 'S’entraîner avec un partenaire', () => [Object.keys(S.partners || {}).length, 1], 'decouv'],
  ['b_video', '🎥', 'Réalisateur', 'Filmer une série', () => [(S.videos || []).length, 1], 'decouv'], ['b_custom', '🧬', 'Sur mesure', 'Lancer son programme sur mesure', () => [S.customProg || (S.prog && S.prog.id === 'custom') ? 1 : 0, 1], 'decouv'], ['b_prog3', '📋', 'Trois programmes', 'Terminer 3 programmes', () => [S.progFinished || 0, 3], 'decouv'],
  // bien-être
  ['b_yoga10', '🧘‍♀️', 'Zen', '10 séances de mobilité ou yoga', () => [nbSport('mobilite'), 10], 'bien'], ['b_sleep', '😴', 'Bien dormi', '7 nuits de 7 h ou plus', () => [Object.values(S.sleep || {}).filter(h => h >= 7).length, 7], 'bien'],
  ['b_ready30', '📝', 'À l’écoute de soi', '30 bilans de forme', () => [Object.keys(S.ready || {}).length, 30], 'bien'], ['b_photo3', '📸', 'Transformation', '3 photos de progression', () => [(S.body || []).filter(b => b.photo).length, 3], 'bien'],
  ['b_body10', '📉', 'Suivi régulier', '10 mesures du corps', () => [(S.body || []).length, 10], 'bien'], ['b_walk10', '🚶', 'Marcheur(se)', '10 marches', () => [nbSport('marche'), 10], 'bien'], ['b_backup', '💾', 'Prévoyant(e)', 'Faire une sauvegarde', () => [S.lastBackup ? 1 : 0, 1], 'bien']
];

// ---------- RANGS (comme dans un jeu) : l’expérience (XP) vient de chaque séance, série, record et succès ----------
const RANKS = [
  { n: 'Recrue', xp: 0, ic: '🥾', c: ['#6b7280', '#9ca3af'], q: 'Tout commence ici.' },
  { n: 'Apprenti', xp: 400, ic: '🔨', c: ['#92400e', '#d97706'], q: 'Les bases sont posées.' },
  { n: 'Combattant', xp: 1200, ic: '🗡️', c: ['#64748b', '#e2e8f0'], q: 'La régularité devient une arme.' },
  { n: 'Guerrier', xp: 2600, ic: '🛡️', c: ['#a16207', '#fde047'], q: 'Rien ne vous arrête.' },
  { n: 'Vétéran', xp: 5000, ic: '⚔️', c: ['#047857', '#34d399'], q: 'L’expérience parle pour vous.' },
  { n: 'Champion', xp: 8500, ic: '🏆', c: ['#1d4ed8', '#60a5fa'], q: 'Une référence à la salle.' },
  { n: 'Élite', xp: 13500, ic: '💠', c: ['#6d28d9', '#c084fc'], q: 'Le haut du panier.' },
  { n: 'Maître', xp: 20000, ic: '🔥', c: ['#b91c1c', '#fb7185'], q: 'Discipline de fer.' },
  { n: 'Grand Maître', xp: 29000, ic: '🐉', c: ['#111827', '#f97316'], q: 'Une force rare.' },
  { n: 'Légende', xp: 42000, ic: '👑', c: ['#db2777', '#22d3ee'], q: 'On parlera de vous.' }
];
