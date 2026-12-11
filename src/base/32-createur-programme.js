/* v11.0 — Créateur de programme par questions (sportif de tout niveau)
   10 questions → programme périodisé : organisation, temps par séance, priorités, exercices gardés / évités, gênes,
   maxis connus, autre sport (placement des jours), durée et style de progression. Aperçu modifiable avant lancement.
   Repères : 10–20 séries dures par muscle et par semaine pour un pratiquant entraîné (Schoenfeld 2017, Baz-Valle 2022),
   fréquence 2×/semaine par muscle (Schoenfeld 2016), périodisation par blocs avec semaine allégée (Williams 2017). */

// ---------- emplacements d’exercices : du meilleur choix au plus simple (filtrés par le matériel) ----------
const PB_SLOTS = {
  squat: ['squat', 'squatfront', 'hacksquat', 'beltsquat', 'squath', 'goblet', 'presse', 'squatchaise', 'xfrontsquatswithtwokett'],
  squat2: ['squatfront', 'hacksquat', 'presse', 'goblet', 'squath', 'splitsquat', 'bulgareh', 'bulgare', 'fentes', 'xfrontsquatswithtwokett'],
  legs2: ['presse', 'bulgareh', 'splitsquat', 'fentesmarchees', 'fentes', 'stepup', 'bulgare', 'goblet', 'xlungepassthrough'],
  hinge: ['sdt', 'sdthex', 'sdtsumo', 'sdtr', 'sdtrh', 'hipthrust', 'swing', 'pont', 'xkettlebelldeadclean'],
  hinge2: ['sdtr', 'sdtrh', 'goodmorning', 'sdt1j', 'hipthrust', 'pont'],
  glute: ['hipthrust', 'hipthrustm', 'pontbarre', 'hipthrust1', 'glutepont1', 'pont', 'swing'],
  ham: ['legcurl', 'legcurlassis', 'nordic', 'xballlegcurl', 'sdtrh', 'pont', 'swing'],
  legext: ['legext', 'legext1'],
  calf: ['mollets', 'molletsassis', 'molletspresse', 'molletexc'],
  push: ['dc', 'dch', 'dcmachine', 'pompeleste', 'pompe', 'pompemur', 'xonearmkettlebellfloorp'],
  push2: ['dcincl', 'dih', 'xinclinecablechestpress', 'pompedecl', 'pompe', 'xalternatingfloorpress'],
  fly: ['ecarte', 'pecdeck', 'crossbas', 'ecarteh', 'pompearch', 'pompe'],
  pushv: ['dm', 'dmh', 'dmassis', 'dmmachine', 'landmine', 'xtwoarmkettlebellmilita', 'xonearmkettlebellmilita', 'pikepush'],
  pull: ['tractions', 'tracleste', 'tirage', 'tracassist', 'tracmachine', 'tirageserre', 'rowinv', 'xonearmkettlebellrow'],
  pull2: ['tirageserre', 'tirage', 'tiragesup', 'pullopoulie', 'tracsup', 'pullover', 'tracneutre', 'xalternatingkettlebellr'],
  row: ['rowb', 'pendlay', 'rowT', 'tirhoriz', 'row2h', 'rowh', 'rowinv', 'xtwoarmkettlebellrow', 'xonearmkettlebellrow', 'superman'],
  row2: ['rowh', 'tirhoriz', 'sealrow', 'rowmachine', 'rowappui', 'row2h', 'rowinv', 'xalternatingrenegaderow', 'xonearmkettlebellrow', 'superman'],
  shoulder: ['elev', 'elevpoulie', 'elev1bras', 'luraise', 'xkettlebellsumohighpull', 'pikepush'],
  rear: ['facepull', 'oiseau', 'oiseaupoulie', 'oiseaumachine', 'bandpa', 'ytw', 'xkettlebellhalo', 'superman'],
  biceps: ['curlincl', 'curl', 'curlbarre', 'curlez', 'curlpoulie', 'marteau'],
  biceps2: ['marteau', 'curlpupitre', 'curlpoulie', 'curlconc', 'curl'],
  tri: ['triceps', 'extcorde', 'barrefront', 'exth', 'dips', 'dipsbanc', 'pompediam', 'dipschaise', 'xkettlebelloverheadtric'],
  tri2: ['exth', 'extcorde', 'dcserre', 'dips', 'kickbackh', 'dipschaise', 'pompediam', 'xkettlebelloverheadtric'],
  dips: ['dips', 'dipsmachine', 'dipschaise', 'dipsbanc', 'pompediam'],
  core: ['gainage', 'roue', 'relevesusp', 'crunchpoulie', 'deadbug', 'releve', 'pallof', 'gainlat', 'kbwindmill'],
  trap: ['shrugh', 'shrugb', 'ytw', 'tracscap', 'xkettlebellsumohighpull']
};
// gênes : exercices retirés d’office (en plus du filtre santé du profil)
const PB_INJ = {
  genou: ['Genou', ['fentes', 'fentesmarchees', 'bulgare', 'bulgareh', 'splitsquat', 'stepup', 'pistol', 'legext', 'legext1', 'squatbox', 'fenteesc', 'cavalier', 'sissy']],
  epaule: ['Épaule', ['dm', 'dmassis', 'pushpress', 'dips', 'dipsbanc', 'dipstri', 'pikepush', 'hspu', 'pulldownbt', 'rowmenton', 'arnold', 'muscleup', 'traclarge', 'xbarbellguillotinebench', 'barrefront']],
  dos: ['Bas du dos', ['sdt', 'sdtsumo', 'goodmorning', 'rowb', 'pendlay', 'rowT', 'sdtjt', 'rackpull', 'squatfront', 'swing']],
  coude: ['Coude', ['barrefront', 'dips', 'dipsbanc', 'exth', 'xjmpress', 'curlbarre', 'dcserre', 'pompediam']],
  poignet: ['Poignet', ['pompe', 'pompeleste', 'pompediam', 'pompearch', 'barrefront', 'curlbarre', 'squatfront', 'dips', 'dipsbanc']],
  hanche: ['Hanche', ['sdtsumo', 'fentes', 'fentesmarchees', 'bulgare', 'bulgareh', 'goodmorning', 'adducteurs']],
  cheville: ['Cheville', ['pogo', 'molletexc', 'fentesmarchees', 'stepup', 'pistol']]
};
// séances types : [emplacement, rôle] — M principal lourd, S secondaire, A isolation, C gainage
const PB_TPL = {
  fbA: ['Corps entier A', [['squat', 'M'], ['push', 'M'], ['row', 'S'], ['hinge2', 'S'], ['shoulder', 'A'], ['biceps', 'A'], ['core', 'C']]],
  fbB: ['Corps entier B', [['hinge', 'M'], ['pushv', 'M'], ['pull', 'S'], ['legs2', 'S'], ['tri', 'A'], ['rear', 'A'], ['calf', 'A']]],
  fbC: ['Corps entier C', [['squat2', 'M'], ['push2', 'M'], ['pull2', 'S'], ['glute', 'S'], ['fly', 'A'], ['biceps2', 'A'], ['core', 'C']]],
  lowA: ['Bas du corps A', [['squat', 'M'], ['hinge2', 'S'], ['legs2', 'S'], ['ham', 'A'], ['calf', 'A'], ['core', 'C']]],
  upA: ['Haut du corps A', [['push', 'M'], ['pull', 'M'], ['row', 'S'], ['pushv', 'S'], ['shoulder', 'A'], ['biceps', 'A'], ['tri', 'A']]],
  lowB: ['Bas du corps B', [['hinge', 'M'], ['squat2', 'S'], ['glute', 'S'], ['ham', 'A'], ['calf', 'A'], ['legext', 'A'], ['core', 'C']]],
  upB: ['Haut du corps B', [['pushv', 'M'], ['row', 'M'], ['push2', 'S'], ['pull2', 'S'], ['rear', 'A'], ['tri2', 'A'], ['biceps2', 'A']]],
  push: ['Pousser (pecs, épaules, triceps)', [['push', 'M'], ['pushv', 'S'], ['push2', 'S'], ['shoulder', 'A'], ['fly', 'A'], ['tri', 'A'], ['tri2', 'A']]],
  pull: ['Tirer (dos, biceps)', [['pull', 'M'], ['row', 'S'], ['row2', 'S'], ['rear', 'A'], ['biceps', 'A'], ['biceps2', 'A'], ['trap', 'A']]],
  legs: ['Jambes', [['squat', 'M'], ['hinge2', 'S'], ['legs2', 'S'], ['ham', 'A'], ['glute', 'A'], ['calf', 'A'], ['core', 'C']]],
  chest: ['Pectoraux', [['push', 'M'], ['push2', 'S'], ['fly', 'A'], ['dips', 'A'], ['tri', 'A']]],
  back: ['Dos', [['pull', 'M'], ['row', 'M'], ['pull2', 'S'], ['row2', 'S'], ['rear', 'A'], ['trap', 'A']]],
  legsB: ['Jambes', [['squat', 'M'], ['hinge2', 'S'], ['legs2', 'S'], ['ham', 'A'], ['calf', 'A'], ['glute', 'A']]],
  delts: ['Épaules', [['pushv', 'M'], ['shoulder', 'A'], ['rear', 'A'], ['trap', 'A'], ['core', 'C']]],
  arms: ['Bras', [['biceps', 'A'], ['tri', 'A'], ['biceps2', 'A'], ['tri2', 'A'], ['dips', 'A']]]
};
const PB_SPLIT = {
  fb: ['Corps entier', n => ['fbA', 'fbB', 'fbC', 'fbA', 'fbB', 'fbC'].slice(0, n)],
  ul: ['Haut / bas du corps', n => n === 2 ? ['upA', 'lowA'] : n === 3 ? ['upA', 'lowA', 'fbC'] : ['lowA', 'upA', 'lowB', 'upB', 'lowA', 'upA'].slice(0, n)],
  ppl: ['Pousser / tirer / jambes', n => n <= 3 ? ['push', 'pull', 'legs'].slice(0, n) : n === 4 ? ['push', 'pull', 'legs', 'upA'] : n === 5 ? ['push', 'pull', 'legs', 'upA', 'lowB'] : ['push', 'pull', 'legs', 'push', 'pull', 'legs']],
  bro: ['Un groupe musculaire par séance', n => ['chest', 'back', 'legsB', 'delts', 'arms', 'legs'].slice(0, n)]
};
const pbAuto = (n, lvl) => n <= 3 ? 'fb' : n === 4 ? 'ul' : lvl <= 1 ? 'ul' : 'ppl';
// priorités : emplacements renforcés
const PB_PRIO = { dos: ['Dos', ['pull2', 'row2']], pecs: ['Pectoraux', ['push2', 'fly']], epaules: ['Épaules', ['shoulder', 'rear']], bras: ['Bras', ['biceps2', 'tri2']], quadris: ['Quadriceps', ['legs2', 'squat2']],
  fessiers: ['Fessiers', ['glute', 'hinge2']], ischios: ['Ischios', ['ham', 'hinge2']], mollets: ['Mollets', ['calf']], abdos: ['Abdos', ['core']] };
// groupes affichés pour le volume hebdomadaire (muscle principal = 1 série, secondaire = ½)
const VOLG = [['Dos', ['dorsaux', 'milieudos'], 1], ['Pectoraux', ['pecs'], 1], ['Épaules', ['epaules'], 1], ['Quadriceps', ['quadris'], 1], ['Ischios / fessiers', ['ischios', 'fessiers'], 1],
  ['Biceps', ['biceps'], 0], ['Triceps', ['triceps'], 0], ['Mollets', ['mollets'], 0], ['Abdos', ['abdos'], 0]];
const volRange = (lvl, big) => big ? (lvl <= 1 ? [6, 12] : lvl === 2 ? [8, 16] : [10, 20]) : (lvl <= 1 ? [3, 9] : [6, 14]);
const PB_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const PB_REST = { M: 150, S: 105, A: 70, C: 40 };

// ---------- séances types : exercices + séries de base, ajustés au temps disponible, puis équilibrage du volume ----------
const PB_UP = new Set(['push', 'push2', 'fly', 'pushv', 'pull', 'pull2', 'row', 'row2', 'shoulder', 'rear', 'biceps', 'biceps2', 'tri', 'tri2', 'dips', 'trap']);
const PB_LOW = new Set(['squat', 'squat2', 'legs2', 'hinge', 'hinge2', 'glute', 'ham', 'legext', 'calf']);
const PB_FOCUS = { dos: ['back'], pecs: ['chest'], epaules: ['delts'], bras: ['arms'], quadris: ['legsB', 'legs'], fessiers: ['legsB', 'legs'], ischios: ['legsB', 'legs'], mollets: ['legsB', 'legs'], abdos: null };
const PB_PG = { dos: 'Dos', pecs: 'Pectoraux', epaules: 'Épaules', bras: 'Biceps', quadris: 'Quadriceps', fessiers: 'Ischios / fessiers', ischios: 'Ischios / fessiers', mollets: 'Mollets', abdos: 'Abdos' };
const volLim = (lvl, g) => { const e = VOLG.find(x => x[0] === g), r = volRange(lvl, e ? e[2] : 0); return e && e[1].length > 1 ? [r[0] * 1.4, r[1] * 1.5] : r; };
const hitsG = (mv, g) => { const m = mvById(mv), e = VOLG.find(x => x[0] === g); return m && e && (m.pk || []).some(k => e[1].includes(k)); };
const PB_PH = { V: ['Volume', '#818cf8'], F: ['Force', '#f59e0b'], I: ['Intensification', '#ef4444'], D: ['Allégée', '#64748b'], T: ['Test', '#22c55e'], L: ['Progression', '#818cf8'], P5: ['5 rép.', '#818cf8'], P3: ['3 rép.', '#f59e0b'], P1: ['5/3/1 +', '#ef4444'] };

// ---------- questionnaire ----------
let PBQ = null, PB_I = 0, PB_WK = 0, PB_DRAFT = null;
const PB_STEPS = ['obj', 'lvl', 'days', 'min', 'split', 'prio', 'ex', 'inj', 'sport', 'len'];
