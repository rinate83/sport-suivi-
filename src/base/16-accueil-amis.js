// =====================================================================
// Bogatyr v7.0
//  • Positionnement : « Le coach qui s’adapte à ton corps, blessures comprises. » + page de présentation
//  • Classements : groupes d’amis (code d’invitation) et classement général facultatif, fondés sur la régularité
//  • Mode coach : un coach invite ses clients ; le client choisit ce qu’il partage, chiffré de bout en bout
// =====================================================================
const SLOGAN = 'Le coach qui s’adapte à ton corps, blessures comprises.';

const nExFmt = n => Math.floor(n / 50) * 50 + '+';

// ---------- identité sociale (sans compte) ----------
const AVATARS = ['💪', '🏃', '🚴', '🏊', '🧘', '🥊', '🏋️', '⚡', '🔥', '🦁', '🐺', '🦅', '🐉', '🌟', '🎯', '🏔️'];
const SO = () => S.social || {};
const auth = () => ({ uid: SO().uid, key: SO().key });
// mise à jour des chiffres après une séance (regroupée)
let SOC_T = null;

// ---------- écran Amis (dans Progrès) ----------
let SOCT = 'fil', GVIEW = {}, TOP = null;

// ---------- chiffrement du mode coach (clé contenue dans le code d’invitation, jamais envoyée au serveur) ----------
const CK = {};
const CODE_RE = /^([A-Z2-9]{8})-([A-Z2-9]{20})$/;
const normCoach = c => { const s = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 28 ? s.slice(0, 8) + '-' + s.slice(8) : s; };

// ---------- côté client : rejoindre son coach ----------
const SHARE = [['sessions', '🏋️ Mes séances (date, durée, effort ressenti)', 1], ['prog', '📋 Mon programme et ma progression', 1], ['tests', '🧪 Mes tests de capacités', 1], ['pain', '🤕 Mes douleurs déclarées', 1], ['body', '⚖️ Mon poids et mes mensurations', 0], ['health', '🩺 Mes antécédents de santé', 0]];
let CSH_T = null, CSH_B = 0, CSH_A = 0, CSH_F = 0; // envoi vers le coach : minuteur, envoi en cours, à refaire, échecs
let CLERR = '', CLT = 0, CLB = 0, CSH_E = '', CDERR = {}; // clients : erreur, heure et lecture en cours ; dernier partage en échec ; fiches non lues
// message / programme envoyé par le coach
let CMSG = null;

// ---------- côté coach : tableau de bord ----------
let CDATA = {}, CLIST = null;
