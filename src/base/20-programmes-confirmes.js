// ===================== v7.3 — Confirmés (5/3/1, PPL, powerbuilding…), RIR/RPE, fractionné GPS guidé =====================

// ---------- Programmes confirmés ----------
PROGRAMS.push(
  { id: 'p531', nom: 'Force 5/3/1 (Wendler)', obj: 'force', niv: 3, sem: 12, freq: 4, mat: 'salle', ic: '🧱',
    desc: 'La méthode de Jim Wendler : un grand mouvement par séance, une série finale au maximum, puis du volume léger (« Boring But Big »). Progression lente mais continue, idéale après 1 à 2 ans de salle.',
    prog: 'Cycles de 4 semaines : S1 3 × 5 (65-75-85 %), S2 3 × 3 (70-80-90 %), S3 5/3/1 (75-85-95 %), S4 décharge (40-50-60 %). Les % s’appliquent à ton max d’entraînement (90 % du 1RM). Dernière série lourde : maximum de répétitions propres. Fin de cycle : +2,5 kg haut du corps, +5 kg bas du corps.',
    seances: [
      { nom: 'Squat', sport: 'muscu', items: [I('squat', 3, 5, 180, { rm: .77, amrap: 1 }), I('squat', 5, 10, 90, { rm: .45, again: AGAIN_V }), I('legcurl', 3, 12, 60, { rir: 2 }), I('relevesusp', 3, 10, 60, { rir: 2 })] },
      { nom: 'Développé couché', sport: 'muscu', items: [I('dc', 3, 5, 180, { rm: .77, amrap: 1 }), I('dc', 5, 10, 90, { rm: .45, again: AGAIN_V }), I('rowh', 5, 10, 75, { rir: 2 }), I('facepull', 3, 15, 60, { rir: 2 })] },
      { nom: 'Soulevé de terre', sport: 'muscu', items: [I('sdt', 3, 5, 180, { rm: .77, amrap: 1 }), I('sdt', 5, 8, 120, { rm: .4 }), I('fentesmarchees', 3, 10, 75, { rir: 2 }), I('roue', 3, 10, 60, { rir: 2 })] },
      { nom: 'Développé militaire', sport: 'muscu', items: [I('dm', 3, 5, 150, { rm: .77, amrap: 1 }), I('dm', 5, 10, 90, { rm: .45, again: AGAIN_V }), I('tractions', 5, 8, 90, { rir: 2 }), I('dips', 3, 10, 75, { rir: 2 })] }
    ] },
  { id: 'ppl6', nom: 'Hypertrophie PPL — 6 jours', obj: 'muscle', niv: 3, sem: 8, freq: 6, mat: 'salle', ic: '🔁',
    desc: 'Pousser / Tirer / Jambes deux fois par semaine : beaucoup de volume, chaque muscle travaillé 2 fois. Pour pratiquants réguliers qui récupèrent bien.',
    prog: 'Double progression : quand toutes les séries atteignent le nombre de répétitions au RIR visé, +2,5 kg. Semaine 4 et 8 : décharge (moitié des séries).',
    seances: [
      { nom: 'Pousser A', sport: 'muscu', items: [I('dc', 4, 6, 150, { rir: 2 }), I('dmh', 3, 10, 90, { rir: 2 }), I('dcincl', 3, 10, 90, { rir: 2 }), I('ecarte', 3, 12, 60, { rir: 1 }), I('elev', 4, 15, 45, { rir: 1 }), I('extcorde', 3, 12, 60, { rir: 1 })] },
      { nom: 'Tirer A', sport: 'muscu', items: [I('tractions', 4, 8, 120, { rir: 2 }), I('rowb', 4, 8, 120, { rir: 2 }), I('tirage', 3, 10, 75, { rir: 2 }), I('facepull', 3, 15, 60, { rir: 1 }), I('curlbarre', 3, 10, 60, { rir: 1 }), I('marteau', 3, 12, 60, { rir: 1 })] },
      { nom: 'Jambes A', sport: 'muscu', items: [I('squat', 4, 6, 180, { rir: 2 }), I('sdtr', 3, 8, 120, { rir: 2 }), I('presse', 3, 12, 90, { rir: 1 }), I('legcurl', 3, 12, 60, { rir: 1 }), I('mollets', 4, 12, 45, { rir: 1 })] },
      { nom: 'Pousser B', sport: 'muscu', items: [I('dm', 4, 6, 150, { rir: 2 }), I('dch', 3, 10, 90, { rir: 2 }), I('dipstri', 3, 10, 75, { rir: 2 }), I('elev', 4, 15, 45, { rir: 1 }), I('pushdownbarre', 3, 12, 60, { rir: 1 })] },
      { nom: 'Tirer B', sport: 'muscu', items: [I('sdt', 3, 5, 180, { rir: 2 }), I('rowh', 4, 10, 75, { rir: 2 }), I('tirage', 3, 12, 75, { rir: 1 }), I('oiseau', 3, 15, 45, { rir: 1 }), I('curlincl', 3, 12, 60, { rir: 1 })] },
      { nom: 'Jambes B', sport: 'muscu', items: [I('squatfront', 4, 8, 150, { rir: 2 }), I('hipthrust', 4, 10, 90, { rir: 2 }), I('bulgare', 3, 10, 75, { rir: 2 }), I('legext', 3, 15, 60, { rir: 1 }), I('mollets', 4, 15, 45, { rir: 1 })] }
    ] },
  { id: 'powerb', nom: 'Powerbuilding — 4 jours', obj: 'force', niv: 3, sem: 10, freq: 4, mat: 'salle', ic: '⚡',
    desc: 'Le meilleur des deux mondes : une série lourde en début de séance pour la force, puis du travail d’hypertrophie pour le volume musculaire.',
    prog: 'Mouvements lourds : +2,5 kg quand les 4 × 3 passent avec au moins 1 répétition en réserve. Accessoires : double progression au RIR indiqué.',
    seances: [
      { nom: 'Haut du corps · force', sport: 'muscu', items: [I('dc', 4, 3, 210, { rm: .85, rir: 1 }), I('rowb', 4, 6, 120, { rir: 2 }), I('dmh', 3, 10, 90, { rir: 2 }), I('tirage', 3, 10, 75, { rir: 1 }), I('extcorde', 3, 12, 60, { rir: 1 })] },
      { nom: 'Bas du corps · force', sport: 'muscu', items: [I('squat', 4, 3, 210, { rm: .85, rir: 1 }), I('sdtr', 3, 8, 120, { rir: 2 }), I('bulgare', 3, 10, 75, { rir: 2 }), I('legcurl', 3, 12, 60, { rir: 1 }), T('gainage', 3, 45, 45)] },
      { nom: 'Haut du corps · hypertrophie', sport: 'muscu', items: [I('dm', 4, 6, 150, { rm: .75, rir: 2 }), I('dcincl', 4, 8, 90, { rir: 2 }), I('rowh', 4, 10, 75, { rir: 2 }), I('elev', 4, 15, 45, { rir: 1 }), I('curlbarre', 3, 10, 60, { rir: 1 }), I('dipstri', 3, 10, 60, { rir: 1 })] },
      { nom: 'Bas du corps · hypertrophie', sport: 'muscu', items: [I('sdt', 4, 3, 210, { rm: .85, rir: 1 }), I('squatfront', 3, 8, 120, { rir: 2 }), I('hipthrust', 3, 10, 90, { rir: 2 }), I('legext', 3, 15, 60, { rir: 1 }), I('mollets', 4, 12, 45, { rir: 1 })] }
    ] },
  { id: 'calav', nom: 'Calisthénie avancée', obj: 'force', niv: 3, sem: 10, freq: 4, mat: 'aucun', bar: 1, ic: '🤸',
    desc: 'Muscle-up, pompes en équilibre, tractions lestées, pistol, L-sit : pour ceux qui font déjà 12 tractions et 20 dips propres. Il faut une barre fixe et des barres parallèles (ou un parc de street workout).',
    prog: '+1 répétition par série chaque semaine ; quand 3 × 8 sont propres, passe à la variante plus dure ou ajoute 2,5 kg de lest.',
    seances: [
      { nom: 'Tirage & muscle-up', sport: 'muscu', items: [I('muscleup', 5, 3, 180, { rir: 1 }), I('tracleste', 4, 5, 150, { rir: 2 }), I('negtraction', 3, 4, 120), I('relevesusp', 3, 10, 75, { rir: 2 }), T('lsit', 4, 15, 60)] },
      { nom: 'Poussée & équilibre', sport: 'muscu', items: [T('atr', 5, 30, 90), I('hspu', 4, 5, 150, { rir: 2 }), I('dips', 4, 8, 120, { rir: 2 }), I('pompearch', 3, 6, 90, { rir: 2 }), I('pompediam', 3, 12, 60, { rir: 1 })] },
      { nom: 'Jambes explosives', sport: 'muscu', items: [I('pistol', 4, 5, 120, { rir: 2 }), I('nordic', 3, 5, 120, { rir: 1 }), I('bulgare', 3, 10, 75, { rir: 2 }), I('broadjump', 4, 4, 90), T('gainage', 3, 60, 45)] },
      { nom: 'Volume & gainage', sport: 'muscu', items: [I('tractions', 5, 8, 90, { rir: 2 }), I('dips', 5, 10, 75, { rir: 2 }), I('pompe', 3, 20, 60, { rir: 2 }), T('lsit', 3, 20, 60), I('roue', 3, 10, 60, { rir: 2 })] }
    ] },
  { id: 'hyrox', nom: 'Préparation HYROX', obj: 'sport', niv: 3, sem: 10, freq: 4, mat: 'salle', ic: '🏁',
    desc: '8 × 1 km de course entrecoupés de 8 ateliers (SkiErg, traîneau, burpees, rameur, fermier, fentes, wall balls). On travaille la course, la force et surtout la course « jambes lourdes ».',
    prog: 'Chaque semaine : +1 répétition de 1 km au fractionné (jusqu’à 8), ateliers +10 % de charge ou de distance. Semaine 9 : simulation complète. Semaine 10 : affûtage (moitié du volume).',
    seances: [
      { nom: 'Fractionné 1 km', sport: 'course', iv: 'k1000', blocks: [B('Échauffement', '15 min de footing + 4 accélérations'), B('Corps', '5 × 1 km à ton allure 10 km, 90 s de récupération en trottinant. Utilise « Fractionné GPS guidé » : l’appli t’annonce l’allure.'), B('Retour au calme', '10 min de footing lent')] },
      { nom: 'Ateliers — force', sport: 'hiit', items: [I('traineau', 4, 20, 120), I('farmer', 4, 40, 90), I('fentesmarchees', 4, 12, 90, { rir: 2 }), I('wallball', 4, 20, 75), T('rameur', 3, 120, 90)] },
      { nom: 'Course jambes lourdes', sport: 'hiit', blocks: [B('Échauffement', '10 min de footing + 10 wall balls légers'), B('Corps', '4 tours : 1 km de course · 20 wall balls · 1 km de course · 20 fentes marchées · 15 burpees en sautant en avant. 2 min de récupération entre les tours.'), B('Retour au calme', '5 min de marche + étirements des quadriceps et mollets')] },
      { nom: 'Endurance longue', sport: 'course', blocks: [B('Corps', '60 à 75 min en endurance fondamentale (tu peux parler), terrain vallonné si possible'), B('Fin', '6 lignes droites de 80 m en accélérant')] }
    ] },
  { id: 'runav', nom: 'Course — 10 km / semi confirmé', obj: 'endurance', niv: 3, sem: 10, freq: 5, mat: 'aucun', ic: '🏃‍♂️',
    desc: 'Pour coureurs qui tiennent déjà 1 h 15 et veulent battre leur record. Deux séances de qualité par semaine, guidées au GPS.',
    prog: 'Allures calculées sur ta VMA (S’entraîner › Sports › Course). +1 répétition de fractionné toutes les 2 semaines, sortie longue +10 min par semaine jusqu’à 1 h 45. Semaine 5 et 10 : allégement.',
    seances: [
      { nom: 'VMA courte', sport: 'course', iv: 'r400', blocks: [B('Échauffement', '20 min de footing + gammes + 3 accélérations'), B('Corps', '10 × 400 m à 100 % VMA, 1 min 15 de récupération en trottinant — « Fractionné GPS guidé »'), B('Retour au calme', '10 min de footing lent')] },
      { nom: 'Seuil', sport: 'course', iv: 'k2000', blocks: [B('Échauffement', '20 min de footing'), B('Corps', '3 × 2 km à allure seuil (85-88 % VMA), 2 min de récupération'), B('Retour au calme', '10 min de footing')] },
      { nom: 'Footing récupération', sport: 'course', blocks: [B('Corps', '40 à 50 min très facile + 6 lignes droites')] },
      { nom: 'Allure spécifique', sport: 'course', iv: 'k1000', blocks: [B('Échauffement', '20 min de footing'), B('Corps', '5 × 1 km à allure 10 km, 90 s de récupération'), B('Retour au calme', '10 min de footing')] },
      { nom: 'Sortie longue', sport: 'course', blocks: [B('Corps', '1 h 15 à 1 h 45 en endurance fondamentale, les 20 dernières minutes à allure semi-marathon')] }
    ] }
);
try { PFAM.push(['avance', '🏆 Confirmés : force, volume, performance', ['p531', 'ppl6', 'powerb', 'calav', 'hyrox', 'runav']]); } catch (e) {}

const rirTxt = r => `RIR ${r} · RPE ${10 - r}`;

// ---------- Fractionné GPS guidé ----------
// on : distance (m) ou durée (s) ; pct : % de VMA (course) ; off : récupération (s)
const IVP = {
  r400: { n: '10 × 400 m — VMA', sp: 'course', wu: 900, reps: 10, on: { m: 400 }, pct: 1, off: 75, cd: 600 },
  r30: { n: '2 × 10 × 30/30 — VMA', sp: 'course', wu: 900, reps: 20, on: { s: 30 }, pct: 1, off: 30, cd: 600 },
  k1000: { n: '5 × 1 000 m — allure 10 km', sp: 'course', wu: 900, reps: 5, on: { m: 1000 }, pct: .9, off: 90, cd: 600 },
  k2000: { n: '3 × 2 000 m — seuil', sp: 'course', wu: 1200, reps: 3, on: { m: 2000 }, pct: .86, off: 120, cd: 600 },
  pyr: { n: 'Pyramide 200 → 800 → 200', sp: 'course', wu: 900, list: [200, 400, 600, 800, 600, 400, 200], pct: .95, off: 90, cd: 600 },
  v1: { n: '8 × 1 min — vélo intense', sp: 'velo', wu: 900, reps: 8, on: { s: 60 }, off: 60, cd: 600 },
  v8: { n: '3 × 8 min — vélo seuil', sp: 'velo', wu: 900, reps: 3, on: { s: 480 }, off: 180, cd: 600 }
};
let IVSEL = 'r400';
const ivPaceTxt = (sec, sp) => !sec ? 'libre' : sp === 'velo' ? fr(3600 / sec, 1) + ' km/h' : pace(sec / 60) + '/km';
const IVLAB = { wu: 'Échauffement', on: 'Effort', off: 'Récupération', cd: 'Retour au calme' };

// ===================== v7.4 — Rameur & SkiErg =====================
const ERGO_M = ['Rameur', 'SkiErg', 'BikeErg'];
const ergoMach = s => { const n = s.nom || ''; if (n === SPORTS.ergo.nom) return 'Rameur'; return /bike/i.test(n) ? 'BikeErg' : /ski/i.test(n) ? 'SkiErg' : 'Rameur'; };
const ergoSec = s => +s.sec || (+s.dur || 0) * 60;
const p500 = (sec, m) => `${fmtClock(Math.round(sec / m * 500))} /500 m`;
const EB = (c, d) => B(c, d);
PROGRAMS.push(
  { id: 'rame1', nom: 'Rameur — débuter', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'salle', ic: '🚣',
    desc: 'Apprendre le bon geste (jambes, buste, bras) et tenir 20 minutes sans s’épuiser. Le rameur fait travailler 85 % des muscles sans choc pour les articulations.',
    prog: '+2 min par semaine sur la séance continue. Semaine 6 : test 1 000 m (note le temps exact pour tes records).',
    seances: [
      { nom: 'Rameur — technique', sport: 'ergo', blocks: [EB('Échauffement', '5 min très facile, cadence 20 coups/min'), EB('Technique', '5 × 1 min : 20 coups « jambes seules », puis « jambes + buste », puis coup complet. Ordre au retour : bras, buste, jambes.'), EB('Corps', '3 × 5 min à allure confortable (tu peux parler), 2 min très facile entre'), EB('Retour au calme', '3 min très facile + étirements ischios et dos')] },
      { nom: 'Rameur — intervalles doux', sport: 'ergo', blocks: [EB('Échauffement', '5 min facile'), EB('Corps', '8 × 1 min soutenu (cadence 24–26) / 1 min très facile'), EB('Retour au calme', '4 min très facile')] },
      { nom: 'Rameur — continu', sport: 'ergo', blocks: [EB('Échauffement', '3 min facile'), EB('Corps', '15 à 25 min continu à cadence 22–24, allure stable'), EB('Retour au calme', '3 min très facile')] }
    ] },
  { id: 'rame2', nom: 'Rameur — progresser', obj: 'endurance', niv: 2, sem: 8, freq: 3, mat: 'salle', ic: '🚣',
    desc: 'Pour ceux qui tiennent 20 min de rameur. On construit l’endurance et la vitesse, avec un test 2 000 m au début et à la fin.',
    prog: 'Semaine 1 : test 2 000 m. Toutes les allures se calculent dessus (« allure 2k »). +1 répétition toutes les 2 semaines. Semaine 8 : nouveau test.',
    seances: [
      { nom: 'Rameur — seuil', sport: 'ergo', blocks: [EB('Échauffement', '8 min progressif + 3 × 10 coups forts'), EB('Corps', '4 × 1 000 m à allure 2k + 6 s/500 m, récupération 2 min'), EB('Retour au calme', '5 min facile')] },
      { nom: 'Rameur — fractionné', sport: 'ergo', blocks: [EB('Échauffement', '8 min progressif'), EB('Corps', '8 × 500 m à allure 2k, récupération 1 min 30 très facile'), EB('Retour au calme', '5 min facile')] },
      { nom: 'Rameur — endurance', sport: 'ergo', blocks: [EB('Corps', '30 à 40 min à allure 2k + 15 à 20 s/500 m, cadence 20–22. Tu dois pouvoir parler.')] }
    ] },
  { id: 'rame3', nom: 'Rameur — performer (2 000 m)', obj: 'endurance', niv: 3, sem: 8, freq: 4, mat: 'salle', ic: '🏆',
    desc: 'Le plan pour battre ton record du 2 000 m : séances VO2max, seuil, puissance et volume. Pour rameurs réguliers.',
    prog: 'Semaine 4 : test 5 000 m. Semaine 7 : allégement (moitié du volume). Semaine 8 : test 2 000 m en partant 2 s/500 m plus vite que l’allure visée les 300 premiers mètres, puis stable, sprint final sur 250 m.',
    seances: [
      { nom: 'Rameur — VO2max', sport: 'ergo', blocks: [EB('Échauffement', '10 min progressif + 3 × 15 coups forts'), EB('Corps', '5 × 750 m à allure 2k − 2 s/500 m, récupération 2 min 30'), EB('Retour au calme', '8 min facile')] },
      { nom: 'Rameur — seuil long', sport: 'ergo', blocks: [EB('Échauffement', '10 min progressif'), EB('Corps', '3 × 10 min à cadence 24, allure 2k + 8 à 10 s/500 m, récupération 3 min'), EB('Retour au calme', '5 min facile')] },
      { nom: 'Rameur — puissance', sport: 'ergo', blocks: [EB('Échauffement', '10 min progressif'), EB('Départs', '6 × 10 coups départ arrêté à fond, 1 min 30 de récupération'), EB('Corps', '10 × 30 s très fort / 30 s facile'), EB('Retour au calme', '6 min facile')] },
      { nom: 'Rameur — volume', sport: 'ergo', blocks: [EB('Corps', '45 à 60 min à cadence 18–20, allure 2k + 20 s/500 m')] }
    ] },
  { id: 'ski1', nom: 'SkiErg — débuter', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'salle', ic: '⛷️',
    desc: 'Le SkiErg imite la poussée des bâtons en ski de fond : dos, bras, abdos et cardio. On apprend à tirer avec le poids du corps, pas avec les bras.',
    prog: '+1 répétition ou +2 min par semaine. Semaine 6 : test 500 m.',
    seances: [
      { nom: 'SkiErg — technique', sport: 'ergo', blocks: [EB('Échauffement', '4 min très facile'), EB('Technique', '4 × 1 min : bras tendus en haut, plie les hanches en tirant, mains finissent aux cuisses, remonte en te grandissant'), EB('Corps', '6 × 1 min soutenu / 1 min facile'), EB('Retour au calme', '3 min facile + étirements dorsaux et triceps')] },
      { nom: 'SkiErg — continu', sport: 'ergo', blocks: [EB('Échauffement', '3 min facile'), EB('Corps', '10 à 20 min continu à allure confortable'), EB('Retour au calme', '3 min facile')] },
      { nom: 'SkiErg + squats', sport: 'ergo', blocks: [EB('Échauffement', '4 min facile'), EB('Corps', '5 tours : 2 min de SkiErg soutenu + 10 squats au poids du corps + 1 min de repos'), EB('Retour au calme', '3 min facile')] }
    ] },
  { id: 'ski2', nom: 'SkiErg — progresser', obj: 'endurance', niv: 2, sem: 8, freq: 3, mat: 'salle', ic: '⛷️',
    desc: 'Pour tenir un rythme fort plus longtemps. Test 1 000 m au début et à la fin.',
    prog: 'Semaine 1 et 8 : test 1 000 m (« allure 1k »). +1 répétition toutes les 2 semaines.',
    seances: [
      { nom: 'SkiErg — intervalles', sport: 'ergo', blocks: [EB('Échauffement', '6 min progressif'), EB('Corps', '6 × 500 m à allure 1k + 3 s/500 m, récupération 1 min 30'), EB('Retour au calme', '4 min facile')] },
      { nom: 'SkiErg — pyramide', sport: 'ergo', blocks: [EB('Échauffement', '6 min progressif'), EB('Corps', '1-2-3-4-3-2-1 min fort, autant de récupération facile que d’effort'), EB('Retour au calme', '4 min facile')] },
      { nom: 'SkiErg — endurance', sport: 'ergo', blocks: [EB('Corps', '20 à 30 min à allure 1k + 15 s/500 m, cadence régulière')] }
    ] },
  { id: 'ski3', nom: 'SkiErg — performer / HYROX', obj: 'sport', niv: 3, sem: 8, freq: 3, mat: 'salle', ic: '🏆',
    desc: 'Puissance et capacité à enchaîner : le SkiErg tel qu’on le vit en HYROX (1 000 m puis course à pied).',
    prog: 'Test 1 000 m en semaines 1 et 8. Semaine 7 : allégement. Vise un 1 000 m régulier, sans partir trop vite.',
    seances: [
      { nom: 'SkiErg — 1 000 m répétés', sport: 'ergo', blocks: [EB('Échauffement', '8 min progressif + 3 × 10 coups forts'), EB('Corps', '4 × 1 000 m à allure 1k + 2 s/500 m, récupération 2 min'), EB('Retour au calme', '5 min facile')] },
      { nom: 'SkiErg — sprints', sport: 'ergo', blocks: [EB('Échauffement', '8 min progressif'), EB('Corps', '2 séries de 8 × 20 s à fond / 40 s facile, 3 min entre les séries'), EB('Retour au calme', '5 min facile')] },
      { nom: 'SkiErg + course', sport: 'hiit', blocks: [EB('Échauffement', '10 min footing + 3 min SkiErg facile'), EB('Corps', '4 tours : 1 000 m de SkiErg + 1 km de course, 2 min de repos entre les tours'), EB('Retour au calme', '5 min de marche')] }
    ] }
);
try { PFAM.push(['ergo', '🚣 Rameur & SkiErg', ['rame1', 'rame2', 'rame3', 'ski1', 'ski2', 'ski3']]); } catch (e) {}
WODS.push(
  WD('row2k', '2 000 m rameur', 'classic', 'time', { cap: 15, mat: ['rameur'], niv: 1, rx: ['Rameur 2 000 m le plus vite possible', 'Pars régulier, sprint sur les 250 derniers mètres'], sc: ['Rameur 1 500 m'], deb: ['Rameur 1 000 m à allure soutenue'], bench: ['< 7:00', '< 8:00', '< 9:30'] }),
  WD('ski1k', '1 000 m SkiErg', 'classic', 'time', { cap: 10, mat: ['skierg'], niv: 1, rx: ['SkiErg 1 000 m le plus vite possible'], sc: ['SkiErg 750 m'], deb: ['SkiErg 500 m'], bench: ['< 3:45', '< 4:30', '< 5:30'] }),
  WD('rowburp', 'Rame & burpees', 'classic', 'amrap', { dur: 15, mat: ['rameur'], niv: 2, score: 'tours', rx: ['AMRAP 15 min :', 'Rameur 250 m', '10 burpees', '15 squats'], sc: ['AMRAP 15 min :', 'Rameur 200 m', '8 burpees', '12 squats'], deb: ['AMRAP 12 min :', 'Rameur 150 m', '5 burpees sans saut', '10 squats sur chaise'], bench: ['7 tours et +', '5–6 tours', '3–4 tours'] }),
  WD('skiwb', 'SkiErg & wall balls', 'classic', 'emom', { dur: 16, mat: ['skierg', 'wallball'], niv: 2, rx: ['EMOM 16 min :', 'Minutes impaires : SkiErg 15 / 12 calories', 'Minutes paires : 15 wall balls 9 / 6 kg'], sc: ['EMOM 16 min :', 'Impaires : SkiErg 12 / 9 calories', 'Paires : 12 wall balls 6 / 4 kg'], deb: ['EMOM 12 min :', 'Impaires : SkiErg 8 / 6 calories', 'Paires : 10 squats'], bench: ['16 min tenues', '12 min tenues', '8 min tenues'] }),
  WD('ergoduo', 'Ergo combo', 'classic', 'time', { cap: 30, mat: ['rameur', 'skierg'], niv: 3, rx: ['3 tours :', 'Rameur 1 000 m', 'SkiErg 1 000 m', '20 burpees'], sc: ['3 tours :', 'Rameur 750 m', 'SkiErg 750 m', '12 burpees'], deb: ['2 tours :', 'Rameur 500 m', 'SkiErg 500 m', '8 burpees sans saut'], bench: ['< 22 min', '< 26 min', '< 30 min'] })
);
