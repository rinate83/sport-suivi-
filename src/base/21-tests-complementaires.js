// ===================== v7.5 — Tests complémentaires (force, cardio, mobilité, explosivité) + profil par qualité =====================
// Le test de base (25 min) ne change pas. Ces modules sont facultatifs, courts, et se font quand on veut.
// Résultats : S.tmods = [{ id, date, k: 'force'|'cardio'|'mob'|'saut', t?, res, sc }]
const TM_AGE = () => Math.max(0, ((+S.profile.age || 30) - 30) / 10);
const bandHi = (v, th) => th.reduce((s, t) => v >= t ? s + 1 : s, 1), bandLo = (v, th) => th.reduce((s, t) => v <= t ? s + 1 : s, 1);
const tmList = k => (S.tmods || []).filter(m => m.k === k);
const tmLast = (k, t) => (S.tmods || []).filter(m => m.k === k && (!t || m.t === t)).at(-1);
const TMOD = {
  force: { ic: '🏋️', n: 'Force en salle', d: '≈ 20 min', why: 'Estime ton record (1RM) sans aller au maximum : les charges de tes programmes sont justes dès la 1re séance.' },
  cardio: { ic: '❤️', n: 'Cardio au choix', d: '10 à 25 min', why: 'Course, rameur, vélo ou natation : calcule tes allures (et ta VMA) pour le fractionné guidé.' },
  mob: { ic: '🧘', n: 'Mobilité & équilibre', d: '≈ 5 min', why: 'Squat profond, épaules, chevilles, équilibre : repère les zones qui exposent aux blessures.' },
  saut: { ic: '🦘', n: 'Explosivité', d: '≈ 5 min', why: 'Saut en longueur sans élan : mesure la puissance des jambes.' }
};
const TMQ = { force: 'Force', cardio: 'Cardio', mobilite: 'Mobilité', explo: 'Explosivité', gainage: 'Gainage' };
const SC_WORD = ['', 'Insuffisant', 'Faible', 'Moyen', 'Bon', 'Très bon'];

const qLevelOf = s => s <= 2 ? 1 : s === 3 ? 2 : 3;

// petit minuteur / chrono partagé par les modules
let TMT = null;

// ---------- 1. Force ----------
const TM_LIFTS = { salle: [['squat', 'Squat barre'], ['dc', 'Développé couché'], ['sdt', 'Soulevé de terre'], ['dm', 'Développé militaire']], halteres: [['goblet', 'Squat goblet'], ['dch', 'Développé couché haltères'], ['rowh', 'Rowing haltère']] };
const TM_LIFT_N = { squat: 'Squat', dc: 'Couché', sdt: 'Terre', dm: 'Militaire', goblet: 'Goblet', dch: 'Couché halt.', rowh: 'Rowing' };
let TMF = 'salle';

// ---------- 2. Cardio ----------
const fmtMS = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const CARDIO_T = {
  marche: { n: 'Marche rapide 1,6 km', ic: '🚶', sp: 'marche', hi: 0, fc: 1, lab: 'Temps (min:s)', ph: '15:30', time: 1, fmt: fmtMS,
    how: 'Sur du plat, marche 1,6 km le plus vite possible sans jamais courir (4 tours de piste, ou 1,61 km au GPS). Prends ton pouls dès l’arrivée. C’est validé pour estimer la forme cardio sans aller au maximum.' },
  vma6: { n: 'Course 6 min (VMA)', ic: '🏃', sp: 'course', hi: 1, lab: 'Distance parcourue (m)', ph: '1350', timer: 360, fmt: v => `${v} m`,
    how: 'Sur une piste ou avec une montre GPS : après 10 min de footing, cours le plus loin possible en 6 min, à allure la plus régulière possible. Ta VMA = distance ÷ 100 (km/h).' },
  row2k: { n: '2 000 m rameur', ic: '🚣', sp: 'ergo', hi: 0, h: [570, 510, 465, 425], f: [660, 590, 535, 490], lab: 'Temps (min:s)', ph: '7:45', time: 1, fmt: fmtMS,
    how: '10 min d’échauffement progressif, puis 2 000 m le plus vite possible. Pars régulier, sprint sur les 250 derniers mètres. Résistance (damper) entre 4 et 6.' },
  ftp20: { n: 'Vélo 20 min (watts)', ic: '🚴', sp: 'velo', hi: 1, h: [1.8, 2.5, 3.2, 4], f: [1.5, 2.1, 2.7, 3.4], lab: 'Puissance moyenne sur 20 min (W)', ph: '210', timer: 1200, w: 1, fmt: v => `${v} W`,
    how: 'Sur home-trainer ou vélo de salle qui affiche les watts : 15 min d’échauffement, puis 20 min à l’effort le plus élevé que tu peux tenir. Ta FTP = 95 % de la moyenne.' },
  nage400: { n: '400 m nage libre', ic: '🏊', sp: 'natation', hi: 0, h: [720, 570, 465, 380], f: [780, 630, 510, 420], lab: 'Temps (min:s)', ph: '8:30', time: 1, fmt: fmtMS,
    how: 'Après 10 min d’échauffement, nage 400 m le plus vite possible à allure régulière (crawl, ou ta nage habituelle).' }
};
let TMC = null;

// ---------- 3. Mobilité & équilibre ----------
const MOB_Q = [
  { id: 'sq', n: 'Squat profond', how: 'Pieds largeur d’épaules, descends le plus bas possible, bras devant toi, sans forcer.', c: ['Je ne descends pas aux cuisses parallèles (ou les talons décollent)', 'Cuisses parallèles au sol, talons au sol', 'Sous la parallèle, talons au sol, dos droit'] },
  { id: 'ep', n: 'Épaules au mur', how: 'Dos, fesses et tête contre un mur, pieds à 15 cm. Lève les bras tendus devant puis au-dessus de la tête vers le mur.', c: ['Les mains restent loin du mur', 'Les mains touchent mais le bas du dos se creuse', 'Mains au mur, bas du dos reste plaqué'] }
];
const MOB_ST = {};
