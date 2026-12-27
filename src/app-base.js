// ===================== COMPATIBILITÉ (iPhone anciens) + ERREURS VISIBLES =====================
if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { value: function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; }, writable: true, configurable: true });
if (!Array.prototype.flat) Object.defineProperty(Array.prototype, 'flat', { value: function () { return [].concat(...this); }, writable: true, configurable: true });
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype, 'flatMap', { value: function (f) { return [].concat(...this.map(f)); }, writable: true, configurable: true });
window.addEventListener('error', e => showErr(e.message));
window.addEventListener('unhandledrejection', e => showErr(e.reason && e.reason.message || String(e.reason)));

// ===================== OUTILS =====================
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const fmtDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parseD(s).toLocaleDateString('fr-FR', o);
const mmss = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
// v20.0 : sous 2 min, on affiche les secondes (une séance de 16 s n’est pas « 1 min »)
const hmin = m => m > 0 && m < 2 ? (m < 1 ? `${Math.round(m * 60)} s` : `1 min ${pad(Math.round(m * 60 - 60))} s`) : m >= 60 ? `${Math.floor(m / 60)} h ${pad(Math.round(m % 60))}` : `${Math.round(m)} min`;
const exactDur = sec => Math.round(sec / 6) / 10;
// v20.1 : durée en secondes lisible partout (« 45 s », « 1 min 30 s », « 20 min », « 1 h 05 ») — jamais « 1200 s »
function secTxt(v) { const s = Math.round(+v); if (!isFinite(s)) return String(v) + ' s'; if (s < 60) return s + ' s'; if (s < 3600) { const m = Math.floor(s / 60), r = s % 60; return r ? `${m} min ${pad(r)} s` : `${m} min`; } return `${Math.floor(s / 3600)} h ${pad(Math.floor(s % 3600 / 60))}`; }
const mvById = id => LIB.find(m => m.id === id);
const mvName = it => it.n || (mvById(it.mv) || {}).n || it.mv;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const ICONS = {
  lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
  aid: '<path d="M13.600 4.600a4 4 0 0 1 5.800 5.800l-9 9a4 4 0 0 1-5.800-5.800zM8.800 9.400l5.800 5.800M11.200 12h.01M12.800 12h.01"/>', users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.800 2.800-5.500 6.500-5.500s6.500 1.700 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.900c2.200.7 3.500 2.300 3.500 5.100"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', mute: '<path d="M8 6.500A6 6 0 0 1 18 11v4M6 11v5l-2 2h13M10 21h4M3 3l18 18"/>', vol: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', pause: '<path d="M8 5v14M16 5v14"/>', cam: '<path d="M3 7h11v10H3zM14 11l7-4v10l-7-4"/>', swap: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
  note: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 10v3.500l2.500 1.500M9.500 3h5"/>', downs: '<path d="M4 5v5h5v5h5v5h6"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.8.400-1 .9-1 1.700M12 17h.01"/>', calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>',
  band: '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/>', clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M12 9v6M9 12h6"/>', batt: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>', loop: '<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12A8 8 0 0 1 18.3 7.1"/><path d="M18.5 3v4.3h-4.3M5.5 21v-4.3h4.3"/>', pain: '<path d="M13 2 5 13h6l-1 9 8-12h-6z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M8 12h2l1-2 2 4 1-2h2"/>', trend: '<path d="M3 20h18"/><path d="m4 15 5-5 4 4 7-7"/><path d="M15 7h5v5"/>', dumb: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  play: '<path d="M7 4v16l13-8z"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>', test: '<path d="M9 3h6M10 3v6L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1L14 9V3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
};
const ic = (n, cls = 'i') => `<svg class="${cls}" data-ic="${n}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

// ===================== DONNÉES =====================
const KEY = 'apexfit_v3';
let S = load();
try { myExoSync(); } catch (e) {}
try { bikeCatalog(); bikePlanInstall(); triPlanInstall(); tendonsInstall(); tendonize(); pbInstall(); } catch (e) { console.error(e); }
// programmes construits à partir des données (sur mesure, vélo, tri…) : à reconstruire après chaque restauration de sauvegarde
function progReinstall() { try { coachProgInstall(); bikePlanInstall(); triPlanInstall(); pbInstall(); if (S.custom || (S.prog && S.prog.id === 'custom')) customProgInstall(); } catch (e) { console.error(e); } }
try { themeApply(S.theme); lightApply(); } catch (e) {}
const sessionsOf = sp => S.sessions.filter(x => !sp || x.sport === sp);
const practiced = () => { const set = new Set([...(S.profile.sports || []), ...S.sessions.map(x => x.sport)]); return Object.keys(SPORTS).filter(k => set.has(k)); };
const distKm = x => !x.dist ? 0 : (SPORTS[x.sport] && SPORTS[x.sport].dist === 'm' ? x.dist / 1000 : x.dist);
const volKg = x => (x.items || []).reduce((a, it) => a + it.sets.filter(s => s.done && s.w !== 'E').reduce((b, s) => b + (+s.reps || 0) * (+s.kg || 0), 0), 0);
// 1RM estimé (Epley) : au-delà de 12 répétitions la formule surestime, on plafonne ; 1 répétition = la charge elle-même
const e1rm = (kg, r) => +r <= 1 ? +kg : kg * (1 + Math.min(+r, 12) / 30);

// ===================== NAVIGATION =====================
let route = { v: 'home' }, calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
// ===================== CALORIES (MET × kg × heures — Compendium 2024) =====================
// Estimation brute (repos inclus). Mesure de la montre prioritaire si l'activité est importée.
const RUN_MPH = [[4, 6.5], [5, 8.5], [5.5, 9], [6, 9.3], [6.7, 10.5], [7, 11], [7.5, 11.8], [8, 12], [9, 13], [10, 14.8], [11, 16.8], [12, 18.5]];
const usesKg = s => (s.items || []).some(it => it.sets.some(z => z.done && +z.kg));
const kc = s => (kcalOf(s) || {}).k || 0;
const kcTxt = k => '≈ ' + (k >= 1000 ? fr(k / 1000, 1) + ' k' : k) + ' kcal';

// bannière du jour sur l'accueil : change chaque jour, ou d'un geste
var mgIdx = null;

// ===================== COACH ADAPTATIF (sans clé) + IA (clé gratuite facultative) =====================
// ---- forme du jour : sommeil, énergie, courbatures, stress (1 à 5)
var READY_Q = [['sleep', '😴', 'Sommeil', ['Très mauvais', 'Mauvais', 'Moyen', 'Bon', 'Excellent']], ['energy', '⚡', 'Énergie', ['À plat', 'Faible', 'Moyenne', 'Bonne', 'Au top']],
  ['sore', '🦵', 'Courbatures', ['Très fortes', 'Fortes', 'Légères', 'Quasi rien', 'Aucune']], ['stress', '🧠', 'Stress', ['Très élevé', 'Élevé', 'Moyen', 'Faible', 'Zen']]];
var MODE = { go: ['🟢', 'En forme', 'Séance normale : tu peux viser les progressions proposées.'], light: ['🟠', 'Forme moyenne', 'Séance allégée conseillée : version express, une série de moins, sans chercher de record.'], rest: ['🔴', 'Fatigue', 'Récupération conseillée : mobilité douce ou marche, et reporte la séance intense.'] };
// ---- charge d'entraînement : effort ressenti × durée (méthode « session-RPE »)
// v18.3 : un seul effort par défaut quand l'effort ressenti n'est pas noté (6/10 = « moyen »), partout dans l'appli
const rpeOf = x => +(x && x.rpe) || 6;
const sLoad = x => (+x.dur || 0) * rpeOf(x) * intensF(x); // séries à l'échec et dégressives : charge un peu plus lourde
// ---- IA : Google Gemini (clé gratuite) ou fournisseur compatible OpenAI (Groq, OpenRouter, Mistral…)
const AIK = 'apexfit_ai';
const aiCfg = () => { try { return JSON.parse(localStorage.getItem(AIK)) || {}; } catch (e) { return {}; } };
const aiOn = () => false; // v18.1 : coach IA (Gemini et autres) retiré, les conseils restent calculés dans l'appli
try { localStorage.removeItem(AIK); } catch (e) { /* stockage indisponible */ }
let AI_USED = '';
const AI_SYS = 'Tu es le coach sportif de l’application Bogatyr. Réponds en français, de façon concrète, bienveillante et concise (moins de 220 mots), avec des listes courtes. Base-toi uniquement sur les données fournies. Tu n’es pas médecin : en cas de douleur, de malaise ou de problème de santé, conseille de consulter un professionnel. Ne propose jamais de régime extrême ni de surentraînement.';
// rendu simple : **gras**, listes, retours à la ligne
const mdLite = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4} ?(.+)$/gm, '<b>$1</b>').replace(/^\s*[-*•] (.+)$/gm, '<li>$1</li>').replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m.replace(/\n/g, '')}</ul>`).replace(/\n{2,}/g, '\n').replace(/\n/g, '<br>').replace(/<br><ul>/g, '<ul>');
/* Conversation avec mémoire : les derniers échanges sont renvoyés à l’IA pour qu’elle puisse rebondir */
const AI_LBL = { week: '📊 Analyse mes 4 dernières semaines', plan: '🗓️ Propose ma semaine idéale' };

// ===================== IMPORT GARMIN / STRAVA : fichiers FIT, GPX, TCX, ZIP, GZ =====================
var FIT_SPORT = { 1: 'course', 2: 'velo', 5: 'natation', 11: 'marche', 17: 'marche', 10: 'muscu', 4: 'muscu', 62: 'hiit', 43: 'marche', 15: 'ergo', 37: 'autre', 7: 'collectif', 8: 'raquette', 6: 'collectif', 12: 'ski', 13: 'ski', 14: 'ski', 31: 'escalade', 26: 'raquette', 64: 'raquette', 41: 'escalade', 38: 'ski' };
const gunzip = async buf => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const inflateRaw = async buf => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const XSPORT = s => { s = String(s || '').toLowerCase(); return /run|course|9\b/.test(s) ? 'course' : /bik|cycl|ride|vélo|velo|1\b/.test(s) ? 'velo' : /swim|nata/.test(s) ? 'natation' : /walk|hik|marche|rando/.test(s) ? 'marche' : /weight|strength|muscu/.test(s) ? 'muscu' : /yoga/.test(s) ? 'mobilite' : null; };

const toDataURL = b => new Promise(r => { if (typeof b === 'string') return r(b); const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(b); });
const daysSince = d => d ? Math.round((parseD(today()) - parseD(typeof d === 'number' ? ymd(new Date(d)) : String(d).slice(0, 10))) / 864e5) : 9999; // jours calendaires (insensible au changement d'heure)
const needBackup = () => S.sessions.length >= 5 && daysSince(S.lastBackup) > 14;

// ===================== OBJECTIF COMPÉTITION : PÉRIODISATION =====================
var PH = { fondation: ['🧱', 'Fondation', 'Construire la base : technique et volume modéré.'], construction: ['📈', 'Construction', 'Le volume et les charges progressent.'],
  allegee: ['🌙', 'Semaine allégée', 'Une série de moins pour assimiler le travail (récupération planifiée toutes les 4 semaines).'],
  intensif: ['🔥', 'Intensification', 'Moins de répétitions, charges plus lourdes : qualité maximale.'], affutage: ['🎯', 'Affûtage', 'Volume réduit d’environ 40 % en gardant l’intensité, pour arriver frais le jour J.'],
  recup: ['🛌', 'Récupération', 'Semaine légère après l’objectif : bouge sans forcer.'] };

// ===================== DOULEURS : retrait automatique des exercices =====================
var ZONES = { cou: 'Cou', epaule: 'Épaule', coude: 'Coude', poignet: 'Poignet / main', dos: 'Bas du dos', hanche: 'Hanche / aine', genou: 'Genou', jambe: 'Tibia / mollet / Achille', cheville: 'Cheville / pied' };
var ZRE = { cou: /\bcou\b|nuque|pont de lutte/, epaule: /épaule|deltoïde|coiffe|pector|dips|développé|pompe|traction|y-t-w|équilibre sur les mains|élévation|face pull|oiseau|rowing|tirage|lancer|slam|cordes|serviette|pull-apart|uchi/,
  coude: /triceps|biceps|curl|dips|traction|coude|pompe/, poignet: /poignet|avant-bras|pompe|planche|ours|équilibre sur les mains|l-sit|burpee|grip|doigts|sac de frappe|mountain/,
  dos: /lombaire|soulevé|swing|good morning|superman|pont de lutte|rowing barre|kettlebell|get-up|turkish|russian/, hanche: /hanche|adduct|copenhague|kick|écart|pigeon|cosaque|fessier|fente/,
  genou: /squat|fente|genou|quadri|saut|jump|pistol|thruster|wall ?ball|pop-up|descente de marche|chaise|cavalier|départ|burpee|bond|presse|leg|box|sprint|skipping/, cheville: /mollet|cheville|saut|corde|bond|départ|skipping|jump|sprint|tuck|fente/,
  jambe: /mollet|tibia|achille|saut|jump|corde|bond|skipping|sprint|pogo|box|burpee|course|footing|step|montée de genoux|fente|climber|grimpeur/ };
const mvZoneCache = {};
const activePain = () => strictZones(); // v22.2 : douleurs du jour + zones protégées, lues dans careZones() (blessure.js)

var HRZ = [['Z1', 'Récupération', .5, .6, '#60a5fa'], ['Z2', 'Endurance fondamentale', .6, .7, '#22c55e'], ['Z3', 'Tempo', .7, .8, '#eab308'], ['Z4', 'Seuil', .8, .9, '#f97316'], ['Z5', 'VO2max', .9, 1, '#ef4444']];

const sayDur = s => s >= 60 ? `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}${s % 60 ? ' ' + (s % 60) : ''}` : `${s} secondes`;

// ===================== PARTAGE DE SÉANCES PAR LIEN (sans serveur) =====================
const b64u = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const appUrl = () => location.href.split('#')[0].split('?')[0];
const shareTpl = id => { const t = S.templates.find(x => x.id === id); if (t) shareSession(t); };

// ===================== BADGES & DÉFI DU MOIS =====================
const totalKm = () => S.sessions.reduce((a, x) => a + distKm(x), 0), totalMin = () => S.sessions.reduce((a, x) => a + (+x.dur || 0), 0);
const prCount = () => S.sessions.reduce((a, s) => a + (s.items || []).reduce((b, it) => b + it.sets.filter(z => z.pr).length, 0), 0);
var BADGES = [
  ['first', '🥇', 'Premier pas', '1 séance', () => [S.sessions.length, 1]], ['s10', '🔟', 'Régulier', '10 séances', () => [S.sessions.length, 10]], ['s50', '💪', 'Acharné', '50 séances', () => [S.sessions.length, 50]],
  ['s100', '🏛️', 'Légende', '100 séances', () => [S.sessions.length, 100]], ['st3', '🔥', 'En feu', '3 jours d’affilée', () => [streak(), 3]], ['st7', '☄️', 'Inarrêtable', '7 jours d’affilée', () => [streak(), 7]],
  ['w4', '📆', 'Discipline', '4 semaines d’objectif tenues', () => [weeksOk(), 4]], ['w12', '🗓️', 'Mental d’acier', '12 semaines d’objectif tenues', () => [weeksOk(), 12]],
  ['km50', '🛣️', 'Baroudeur', '50 km au total', () => [Math.floor(totalKm()), 50]], ['km500', '🌍', 'Globe-trotteur', '500 km au total', () => [Math.floor(totalKm()), 500]],
  ['h10', '⏳', 'Endurant', '10 h d’entraînement', () => [Math.floor(totalMin() / 60), 10]], ['h100', '⌛', 'Infatigable', '100 h d’entraînement', () => [Math.floor(totalMin() / 60), 100]],
  ['pr1', '🏅', 'Record !', '1 record battu', () => [prCount(), 1]], ['pr10', '🏆', 'Briseur de records', '10 records battus', () => [prCount(), 10]],
  ['test2', '🧪', 'Progrès mesurés', '2 tests de capacités', () => [S.tests.length, 2]], ['multi', '🎽', 'Polyvalent', '3 sports différents', () => [new Set(S.sessions.map(x => x.sport)).size, 3]],
  ['prog', '📋', 'Programme bouclé', '1 programme terminé', () => [S.progFinished || 0, 1]], ['ready', '🧘', 'À l’écoute', '7 bilans de forme', () => [Object.keys(S.ready || {}).length, 7]]];

// ===================== ÉVOLUTION DU TEST =====================
var QCOL = ['#818cf8', '#22c55e', '#f59e0b', '#c084fc', '#38bdf8'];
const retestDue = () => { const t = S.tests.at(-1); return t && daysSince(t.date) >= 42; };

// ===================== SAISIE RAPIDE : DICTÉE OU TEXTE =====================
var ALIAS = { 'pompe': 'pompe', 'pompes diamant': 'pompediam', 'traction': 'tractions', 'traction lestee': 'tracleste', 'muscle up': 'muscleup', 'squat': 'squat', 'squat goblet': 'goblet', 'goblet': 'goblet', 'squat avant': 'squatfront', 'front squat': 'squatfront', 'squat bulgare': 'bulgare', 'fente bulgare': 'bulgare',
  'gainage': 'gainage', 'planche': 'gainage', 'gainage lateral': 'gainlat', 'dips': 'dips', 'developpe couche': 'dc', 'developpe couche haltere': 'dch', 'developpe incline': 'dcincl', 'developpe militaire': 'dm', 'developpe epaules': 'dmh', 'souleve de terre': 'sdt', 'souleve de terre roumain': 'sdtr', 'terre roumain': 'sdtr',
  'fente': 'fentes', 'fentes marchees': 'fentesmarchees', 'abdo': 'releve', 'crunch': 'releve', 'releve de jambes': 'relevesusp', 'burpee': 'burpee', 'corde a sauter': 'corde', 'corde': 'corde', 'curl': 'curl', 'curl marteau': 'marteau', 'hip thrust': 'hipthrust', 'rowing': 'rowh', 'rowing barre': 'rowb', 'rowing haltere': 'rowh', 'tirage vertical': 'tirage', 'tirage poulie': 'tirage',
  'presse': 'presse', 'presse a cuisses': 'presse', 'leg curl': 'legcurl', 'leg extension': 'legext', 'extension triceps': 'extcorde', 'elevation laterale': 'elev', 'oiseau': 'oiseau', 'face pull': 'facepull', 'shrug': 'shrugb', 'mollet': 'mollets', 'jumping jack': 'jj', 'mountain climber': 'climber', 'mountain': 'climber',
  'kettlebell': 'swing', 'swing': 'swing', 'wall ball': 'wallball', 'thruster': 'thruster', 'box jump': 'boxjump', 'rameur': 'rameur', 'skierg': 'skierg', 'ski erg': 'skierg', 'chaise': 'chaise', 'shadow': 'shadow', 'sac de frappe': 'sac', 'sac': 'sac', 'bench': 'dc', 'bench press': 'dc', 'deadlift': 'sdt', 'military press': 'dm', 'pull up': 'tractions', 'push up': 'pompe', 'lunge': 'fentes' };
const MV_STOP = /^(series?|sets?|reps?|repetitions?|minutes?|secondes?|kilos?|seances?|fois|avec|puis|apres)$/; // mots qui ne désignent jamais un exercice
// nombres dictés en toutes lettres → chiffres (« quatre séries de huit », « quarante-cinq minutes », « une heure et demie »)
const NUMW = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, cents: 100, mille: 1000 };
const SER = /(\d+)\s*(?:series?|sets?|x|×|fois)\s*(?:de\s*)?(\d+(?:[.,]\d+)?)/;
const FREE_SP = [[/\b(yoga|pilates|stretching|etirements?)\b/, 'mobilite'], [/\b(tennis|padel|badminton|squash|ping[\s-]?pong|tennis de table)\b/, 'raquette'], [/\b(foot|football|futsal|basket|basketball|handball|hand|volley|volleyball|rugby)\b/, 'collectif'], [/\b(boxe|judo|karate|mma|jjb|jiu[\s-]?jitsu|lutte|kick[\s-]?boxing|muay thai|taekwondo)\b/, 'combat'], [/\b(escalade|bloc|grimpe)\b/, 'escalade'], [/\b(ski|snowboard|ski de fond)\b/, 'ski'], [/\b(crossfit|hiit|tabata)\b/, 'hiit'], [/\b(danse|zumba|golf|equitation|surf|paddle|kayak|aviron)\b/, 'autre']];
let QLR = null;

// ---- planning de la semaine : jours préférés, indisponibilités, séances « express » les jours chargés
const pref = () => duoOn() ? duoDays(wantPerWeek()) : dayProg() ? dayProg().days : S.remind && S.remind.days.length ? S.remind.days : defaultDays();
const wantPerWeek = () => { if (duoOn()) return Math.min(7, duoX().reduce((a, x) => a + (x.n || 0), 0)); const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id); return p ? p.freq : (+S.profile.jours || 3); };
const AV = { ok: ['✅', 'Disponible'], court: ['⏱️', 'Peu de temps'], off: ['❌', 'Indisponible'] };
let planOff = 0;
const pace = minPerKm => { const s = Math.round(minPerKm * 60); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

// Verrou de défilement : tant qu’une fenêtre (feuille, séance, test, animation) est ouverte,
// la page derrière ne bouge plus (Safari iOS ignore overflow:hidden sur body).
const SCROLL_LOCK = { on: false, y: 0 };
if (typeof MutationObserver !== 'undefined' && document.body) new MutationObserver(syncScrollLock).observe(document.body, { childList: true });
// Empêche le « rebond » de Safari de faire glisser la page quand on touche le fond grisé
document.addEventListener('touchmove', e => { const bg = e.target.closest && e.target.closest('.sheet-bg, .mg-splash'); if (bg && !e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });

// ===================== PAGE D'UN SPORT =====================
let spTab = 'suivi', libQ = '', libG = 'Tous';
const avgRpe = L => { const r = L.filter(x => x.rpe); return r.length ? (r.reduce((a, x) => a + +x.rpe, 0) / r.length).toFixed(1) + '<small>/10</small>' : '—'; };
let chartExo = null;

const lvl = n => `<span class="lvl" title="Niveau ${n}/3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

let READY = [];

// ===================== PROGRESSION AUTOMATIQUE =====================
// Double progression : toutes les séries réussies la dernière fois -> on augmente ; 2 échecs de suite -> on allège de 10 %.
const BIG = ['squat', 'sdt', 'sdtr', 'presse', 'hipthrust', 'fentes'];
const r25 = v => Math.round(v / 2.5) * 2.5;
// haut de la fourchette pour la double progression (on ajoute des répétitions, puis des kilos)
const repTop = tg => tg + (tg < 8 ? 2 : tg < 12 ? 3 : 4);
const kgTxt = v => String(v).replace('.', ',');

// ===================== PRÉPARATION DE LA SÉANCE (repos avant de commencer) =====================
let PREP = null;
const restTxt = s => s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ' ' + pad(s % 60) : ''}` : s + ' s';
const nS = it => typeof it.sets === 'number' ? it.sets : (it.sets || []).length, rS = it => typeof it.sets === 'number' ? it.reps : ((it.sets || [])[0] || {}).reps || 10, sS = it => typeof it.sets === 'number' ? it.sec : ((it.sets || [])[0] || {}).sec;
const SET_TYPES = { '': ['', 'Série de travail'], E: ['É', 'Échauffement (non comptée dans les stats)'], D: ['D', 'Dégressive (drop set)'], F: ['✕', 'Jusqu’à l’échec'] };

// ===================== STATISTIQUES DE FIN DE SÉANCE =====================
const MUSC = [['Pectoraux', /pector/i], ['Dos', /dorsal|dos\b|du dos|rhombo|grand rond|épaisseur|milieu du dos/i], ['Trapèzes', /trapèze/i], ['Épaules', /épaule|deltoï/i], ['Biceps', /biceps|brachial/i], ['Triceps', /triceps/i], ['Avant-bras', /avant-bras|fléchisseurs|extenseurs|prise/i],
  ['Quadriceps', /quadriceps|cuisses/i], ['Ischios', /ischio/i], ['Fessiers', /fessier/i], ['Mollets', /mollet|soléaire/i], ['Abdos', /abdo|grand droit|oblique|gainage|transverse/i], ['Lombaires', /lombaire/i], ['Adducteurs', /adducteur/i]];
const PUSH = ['Pectoraux', 'Épaules', 'Triceps'], PULL = ['Dos', 'Biceps', 'Trapèzes'];
const nf = n => Math.round(n).toLocaleString('fr-FR');
const COLS = ['#22c55e', '#818cf8', '#f59e0b', '#38bdf8', '#f472b6', '#a3e635', '#fb7185', '#2dd4bf', '#c084fc', '#facc15'];

// ===================== SÉANCE EN DIRECT =====================
let L = null, liveTick = null, rest = null;

// ===================== PROGRAMMES =====================
let progF = 'tous';
// v19.3 : libellés accordés au féminin si le profil est « Femme » (Débutante, Confirmée, Avancée) — v20.1 : « é » final reconnu (\b ne marche pas après un accent)
function fem(t) { let f = false; try { f = S && S.profile && S.profile.sexe === 'f'; } catch (e) { /* profil pas encore chargé */ } return f ? String(t).replace(/\b(D|d)ébutant\b/g, '$1ébutante').replace(/\b(C|c)onfirmé(?![\wÀ-ÿ])/g, '$1onfirmée').replace(/\b(A|a)vancé(?![\wÀ-ÿ])/g, '$1vancée').replace(/\bentraîné\(e\)/g, 'entraînée') : t; }
const NIV = new Proxy(['', 'Débutant', 'Intermédiaire', 'Confirmé', 'Élite'], { get: (a, k) => typeof a[k] === 'string' ? fem(a[k]) : a[k] });

// ===================== TEST DE CAPACITÉS =====================
let TS = null;
const pickedSports = id => $$(`[id^="${id}_"] .chip.on`).map(b => b.dataset.sp);
// ---- niveau : choisi par l'utilisateur, sinon celui du test ; chaque exercice suit le score de la qualité qu'il travaille
const recLevel = () => { const t = S.tests.at(-1); return t ? t.level : 1; };
const specLevel = k => (S.specLvl && S.specLvl[k]) || recLevel();

// ===================== CORPS : POIDS, MENSURATIONS, PHOTOS =====================
const MES = { poids: ['Poids', 'kg'], taille_t: ['Tour de taille', 'cm'], hanches: ['Hanches', 'cm'], poitrine: ['Poitrine', 'cm'], bras: ['Bras', 'cm'], cuisse: ['Cuisse', 'cm'], mg: ['Masse grasse', '%'] };
let bodyM = 'poids';
let pendingPhoto = null;
const urlCache = {};

// ===================== RAPPELS =====================
const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], ICSD = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

// ===================== INTERACTIONS DYNAMIQUES =====================
const haptic = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const reduced = () => !!S.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastKey = '';
// petite vibration à chaque bouton (Android ; ignoré sur iPhone)
document.addEventListener('pointerdown', e => { if (e.target.closest('button, .li, .sp, .d, .block')) haptic(6); }, { passive: true });

// ===================== DÉMARRAGE =====================
if (!window.__TEST__) {

navDraw();
try { const r = JSON.parse(sessionStorage.getItem('bgRt') || 'null'); if (r && r.route && /^[a-z]+$/.test(r.route.v || '') && r.route.v !== 'live') { route = r.route; progT = r.progT || progT; trT = r.trT || trT; SOCT = r.SOCT || SOCT; } } catch (e) {}
coachProgInstall(); save(); ageSync(true); render(); checkBadges(true); addBadges(); ZRE.ventre = /crunch|sit-up|relevé|roue abdo|v-up|jackknife|portefeuille|dragon|hollow/; mvZoneCacheReset(); rescoreTests(); if (S.awakeAll) awakeOn(); if (!SHARED_IN && !S.sessions.length && !(S.health || {}).done && (S.obStep > 0 || S.obDraft)) setTimeout(() => onboardStart(), 600); else if (!S.health && !S.sessions.length && !S.profile.start) { if (!SHARED_IN) setTimeout(() => (!STANDALONE() && !S.landSeen ? landingShow() : onboardStart()), 600); } inviteLinks(); setTimeout(() => { coachMsgCheck(); socSoon(); if (S.myCoach) { if (S.myCoach.gone || Date.now() - (S.myCoach.sent || 0) > 20 * 36e5) S.myCoach.sig = ''; coachSoon(0, 1); } }, 3000); urlAction(); storageBoot(); setTimeout(friendHash, 900); window.addEventListener('hashchange', friendHash); gpsResumeCheck(); setTimeout(stravaBoot, 2000); setTimeout(() => { syncCheck(); pushRefresh(); }, 2500); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncCheck(); coachMsgCheck(); if (STV().on && Date.now() - (STV().at || 0) > 9e5) stravaSync(); } else if (S.syncCode && S.syncT !== S._ts) syncUp(); }); setTimeout(() => checkUpdate(0), 4000); if (/[?&]maj=/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} setTimeout(() => toast(`✅ Bogatyr mise à jour : version ${APP_VERSION}`, 3500), 800); } if (S.customProg || (S.prog && S.prog.id === 'custom')) customProgInstall(); runPlanInstall(); bikePlanInstall(); triPlanInstall(); render(); checkDefi().then(d => d || checkShared()); window.addEventListener('hashchange', () => checkDefi().then(d => d || checkShared()));
window.addEventListener('resize', () => { if (route.v === 'home') weekChart(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {}); let swT = Date.now();
  // appli restée ouverte en arrière-plan : préparer la version suivante au retour, une fois par heure au plus
  document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - swT < 36e5) return; swT = Date.now(); navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
}
}
