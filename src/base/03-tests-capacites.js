// =====================================================================
// Bogatyr v5.1 : test plus juste (préparation 5 s, récupération entre tests, Ruffier guidé, barèmes revus),
// charges / répétitions / repos personnalisés, analyse du repos, choix d’exercices simplifié
// =====================================================================

// ---------- test : récupération avant chaque épreuve ----------
// secondes de récupération conseillées AVANT chaque test (après le précédent) et pourquoi
const TEST_REST = { squats: [120, 'Les pompes ont fait monter le cardio : 2 min pour repartir à froid sur les jambes.'], gainage: [120, 'Les cuisses et le souffle doivent redescendre, sinon le gainage sera écourté.'],
  tractions: [180, 'Les bras et le dos ont travaillé pendant les pompes et le gainage : 3 min pour un vrai maximum.'], souplesse: [60, 'Pas d’effort maximal ici : 1 min suffit, faites-le calmement.'],
  cardio: [180, 'Le cardio doit être reposé : 3 min au moins. Pour le Ruffier, le protocole commence de toute façon par 5 min allongé.'] };
const RUFFIER_WATCH = `<details class="card" style="margin-top:10px"><summary><b>⌚ Puis-je utiliser ma montre connectée ?</b></summary><div class="mu small" style="line-height:1.55;margin-top:6px">
  <b>Pour P0 (au repos) : oui</b>, la valeur est stable et fiable.<br><b>Pour P1 et P2 : plutôt non.</b> Le capteur optique au poignet a 10 à 20 s de retard et décroche pendant les squats (bras qui bougent). Il affiche souvent un pouls <b>trop bas juste après l’effort</b>, ce qui donne un indice <b>trop bon</b> (« excellent » alors que ce n’est pas le cas).<br>
  Le plus fiable : compter vous-même 15 s (deux doigts sur le poignet ou sur le cou, sous la mâchoire) puis × 4, ou une ceinture cardio pectorale. Si vous gardez la montre, cochez la case ci-dessous : le résultat sera marqué comme moins sûr.</div></details>`;
const RUFFIER_WHAT = `<div class="tip" style="margin-top:10px">💡 <b>Ce que mesure ce test :</b> la vitesse à laquelle votre cœur monte puis redescend après un petit effort. Plus il reste calme et récupère vite, meilleure est votre forme cardio. Il ne remplace pas un test de course (il ne donne ni VMA ni allures), mais il permet de suivre vos progrès à la maison, sans courir. Refaites-le toujours dans les mêmes conditions (même heure, sans café juste avant).</div>`;
const PCTL = ['', 'moins bien que 8 personnes sur 10 de votre âge', 'dans le tiers inférieur de votre âge', 'dans la moyenne de votre âge', 'mieux que 2 personnes sur 3 de votre âge', 'parmi les 15 % meilleurs de votre âge'];

// ---------- prescription : séries, répétitions, charge et repos adaptés ----------
const RX_OBJ = { force: { r: [4, 6], s: [4, 5], rest: 180, rir: 2, n: 'force' }, muscle: { r: [8, 12], s: [3, 4], rest: 105, rir: 2, n: 'prise de muscle' }, forme: { r: [10, 12], s: [3, 3], rest: 75, rir: 3, n: 'remise en forme' },
  poids: { r: [12, 15], s: [3, 3], rest: 50, rir: 3, n: 'perte de poids' }, endurance: { r: [15, 20], s: [2, 3], rest: 45, rir: 3, n: 'endurance' }, mobilite: { r: [10, 12], s: [2, 3], rest: 60, rir: 3, n: 'mobilité' } };
// 1RM estimé en multiple du poids de corps, débutant / intermédiaire / confirmé (homme ; femme × 0,6 haut du corps, × 0,75 bas)
const RM_BW = { squat: [.8, 1.25, 1.6], squatfront: [.65, 1, 1.3], sdt: [1, 1.5, 1.9], sdtr: [.7, 1.1, 1.4], dc: [.6, .95, 1.25], dcincl: [.5, .8, 1.05], dm: [.4, .6, .8], dmassis: [.4, .6, .8], rowb: [.5, .8, 1.05], hipthrust: [.9, 1.4, 1.9], pontbarre: [.9, 1.4, 1.9],
  goblet: [.25, .4, .55], dih: [.2, .32, .42], dch: [.24, .38, .5], rowh: [.25, .4, .55], curl: [.12, .18, .24], elev: [.05, .08, .11], dmh: [.16, .25, .33], fentes: [.15, .25, .35], presse: [1.5, 2.3, 3], squath: [.2, .32, .45] };
const ISO = /curl|extension|élévation|ecart|écarté|oiseau|mollet|crunch|kickback|pec deck|leg curl|leg extension|shrug|face pull|flexion des poignets|adducteur|abducteur/i;
const rnd = (v, s) => Math.max(s, Math.round(v / s) * s);

// ---------- choix d’exercice rapide (pendant une séance ou à la création) ----------
const QZ = [['all', 'Tout'], ['pecs', 'Pectoraux'], ['dos', 'Dos', ['dorsaux', 'milieudos', 'trapezes']], ['epaules', 'Épaules'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['cuisses', 'Cuisses', ['quadris', 'adducteurs', 'abducteurs']],
  ['post', 'Fessiers & ischios', ['fessiers', 'ischios', 'lombaires']], ['abdos', 'Abdos'], ['mollets', 'Mollets'], ['cardio', 'Cardio', null, m => m.cat === 'cardio' || m.cat === 'plio'], ['etir', 'Étirements', null, m => m.cat === 'etir' || m.s === 'mobilite']];
const ESSENTIELS = ['squat', 'goblet', 'fentes', 'bulgare', 'presse', 'sdt', 'sdtr', 'hipthrust', 'legcurl', 'mollets', 'dc', 'dih', 'pompe', 'dips', 'ecarte', 'tractions', 'tracassist', 'tirage', 'rowb', 'rowh', 'tirhoriz', 'dm', 'dmh', 'elev', 'facepull', 'oiseau',
  'curl', 'marteau', 'triceps', 'barrefront', 'gainage', 'gainlat', 'releve', 'crunch', 'deadbug', 'swing'];
LX.qz = 'all'; LX.more = false; LX.ids = [];
const SYN = { bench: 'developpe couche', dc: 'developpe couche', dev: 'developpe', sdt: 'souleve de terre', deadlift: 'souleve de terre', 'pull up': 'tractions', pullup: 'tractions', traction: 'tractions', row: 'rowing', abdo: 'abdos', abs: 'abdos', biceps: 'curl', press: 'developpe', planche: 'gainage', plank: 'gainage', squats: 'squat', fessier: 'fessiers', jambe: 'jambes', epaule: 'epaules', pec: 'pectoraux', pecs: 'pectoraux' };
Object.assign(SYN, { cable: 'poulie', cables: 'poulie', pullover: 'pull over', unilateral: 'un bras', unilat: 'un bras', haltere: 'haltere', db: 'haltere', kb: 'kettlebell', rdl: 'souleve de terre roumain', ohp: 'developpe militaire', hammer: 'marteau', lat: 'tirage', pulldown: 'pull down' });
const lxN = t => norm(t || '').replace(/[-‐–’'().,/«»]/g, ' ').replace(/\s+/g, ' ');
// Recherche en anglais : la requête est aussi traduite en français (expressions puis mots), et l’exercice est trouvé si l’une des deux versions correspond.
const EN_PHR = [['bench press', 'developpe couche'], ['incline press', 'developpe incline'], ['overhead press', 'developpe militaire'], ['military press', 'developpe militaire'], ['shoulder press', 'developpe epaules'],
  ['leg press', 'presse'], ['leg extension', 'leg extension'], ['leg curl', 'leg curl'], ['hip thrust', 'hip thrust'], ['glute bridge', 'pont fessier'], ['wall sit', 'chaise au mur'], ['farmer walk', 'fermier'], ['farmers walk', 'fermier'], ['farmer carry', 'fermier'],
  ['jump rope', 'corde a sauter'], ['skipping rope', 'corde a sauter'], ['battle rope', 'cordes ondulatoires'], ['rope climb', 'montee de corde'], ['calf raise', 'mollets'], ['lateral raise', 'elevations laterales'], ['side raise', 'elevations laterales'], ['front raise', 'elevations frontales'],
  ['rear delt', 'oiseau'], ['reverse fly', 'oiseau'], ['chest fly', 'ecarte'], ['lat pulldown', 'tirage vertical'], ['pull down', 'tirage vertical'], ['pulldown', 'tirage vertical'], ['seated row', 'tirage horizontal'], ['cable row', 'tirage horizontal'],
  ['chin up', 'tractions supination'], ['chinup', 'tractions supination'], ['pull up', 'tractions'], ['pullup', 'tractions'], ['push up', 'pompes'], ['pushup', 'pompes'], ['press up', 'pompes'], ['sit up', 'abdos'], ['situp', 'abdos'],
  ['mountain climber', 'mountain climbers'], ['jumping jack', 'jumping jacks'], ['side plank', 'gainage lateral'], ['good morning', 'good morning'], ['split squat', 'fente'], ['bulgarian', 'bulgare'], ['step up', 'step up'], ['box jump', 'box jump'],
  ['skull crusher', 'barre au front'], ['tricep extension', 'extension triceps'], ['triceps extension', 'extension triceps'], ['hammer curl', 'curl marteau'], ['romanian deadlift', 'souleve de terre roumain'], ['stiff leg', 'jambes tendues'], ['deadlift', 'souleve de terre'], ['rdl', 'souleve de terre roumain'],
  ['half push', 'demi pompes'], ['knee push', 'pompes genoux'], ['world greatest stretch', 'meilleur etirement'], ['dead bug', 'dead bug'], ['bird dog', 'bird dog']];
const EN_W = { push: 'pompes', pushups: 'pompes', lunge: 'fente', lunges: 'fentes', plank: 'gainage', row: 'rowing', rows: 'rowing', squat: 'squat', curl: 'curl', dip: 'dips', dips: 'dips', crunch: 'crunch', burpee: 'burpees', swing: 'swing', shrug: 'shrug', shrugs: 'shrug',
  stretch: 'etirement', stretching: 'etirement', hamstring: 'ischios', hamstrings: 'ischios', quad: 'quadriceps', quads: 'quadriceps', glute: 'fessier', glutes: 'fessiers', calf: 'mollets', calves: 'mollets', chest: 'pectoraux', back: 'dos', shoulder: 'epaules', shoulders: 'epaules',
  arm: 'bras', arms: 'bras', leg: 'jambe', legs: 'jambes', abs: 'abdos', core: 'gainage', neck: 'cou', wrist: 'poignet', hip: 'hanche', knee: 'genoux', knees: 'genoux', ankle: 'cheville', half: 'demi', partial: 'partielles', single: 'un', one: 'un', side: 'lateral', lateral: 'lateral',
  front: 'avant', reverse: 'inverse', incline: 'incline', decline: 'decline', close: 'serree', wide: 'large', narrow: 'serree', grip: 'prise', seated: 'assis', standing: 'debout', lying: 'allonge', weighted: 'leste', assisted: 'assistees', negative: 'negatives',
  dumbbell: 'haltere', dumbbells: 'halteres', barbell: 'barre', cable: 'poulie', machine: 'machine', band: 'elastique', kettlebell: 'kettlebell', bodyweight: 'poids du corps', bench: 'banc', box: 'box', rope: 'corde', wall: 'mur', floor: 'sol',
  jump: 'saut', jumps: 'sauts', walk: 'marche', walking: 'marchees', run: 'course', sprint: 'sprint', hold: 'isometrique', isometric: 'isometrique', raise: 'elevation', raises: 'elevations', extension: 'extension', press: 'developpe', fly: 'ecarte', flyes: 'ecarte', pull: 'tirage', carry: 'portage', climb: 'montee', bridge: 'pont', thrust: 'thrust', clean: 'epaule', snatch: 'arrache', jerk: 'jete' };

// ---------- écran toujours allumé (séance, test, ou toute l’appli) ----------
// 1) API Wake Lock (Safari 16.4+, Chrome) ; 2) sur iPhone, en plus, une mini-vidéo muette en boucle :
// l’API est inopérante dans les applis ajoutées à l’écran d’accueil avant iOS 18.4.
const AW = { lock: null, vid: null, want: false }, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { AW.lock = null; awakeApply(); } });
// la vidéo ne peut démarrer qu’après un toucher : on réessaie au prochain geste si besoin
['touchend', 'click'].forEach(ev => document.addEventListener(ev, () => { if (AW.want && ((!AW.lock && 'wakeLock' in navigator) || (AW.vid && AW.vid.paused))) awakeApply(); }, { passive: true, capture: true }));
