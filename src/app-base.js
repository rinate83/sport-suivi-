const APEX_ID = 'apexfit-rinate83-7f3c9e'; // empreinte de l’auteur original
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
const hmin = m => m >= 60 ? `${Math.floor(m / 60)} h ${pad(Math.round(m % 60))}` : `${Math.round(m)} min`;
const mvById = id => LIB.find(m => m.id === id);
const mvName = it => it.n || (mvById(it.mv) || {}).n || it.mv;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const ICONS = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trend: '<path d="M3 20h18"/><path d="m4 15 5-5 4 4 7-7"/><path d="M15 7h5v5"/>', dumb: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  play: '<path d="M7 4v16l13-8z"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>', test: '<path d="M9 3h6M10 3v6L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1L14 9V3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
};
const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;

// ===================== DONNÉES =====================
const KEY = 'apexfit_v3';
let S = load();
try { myExoSync(); } catch (e) {}
try { bikeCatalog(); bikePlanInstall(); triPlanInstall(); tendonsInstall(); tendonize(); pbInstall(); } catch (e) { console.error(e); }
try { themeApply(S.theme); lightApply(); } catch (e) {}
const sessionsOf = sp => S.sessions.filter(x => !sp || x.sport === sp);
const practiced = () => { const set = new Set([...(S.profile.sports || []), ...S.sessions.map(x => x.sport)]); return Object.keys(SPORTS).filter(k => set.has(k)); };
const distKm = x => !x.dist ? 0 : (SPORTS[x.sport] && SPORTS[x.sport].dist === 'm' ? x.dist / 1000 : x.dist);
const volKg = x => (x.items || []).reduce((a, it) => a + it.sets.filter(s => s.done).reduce((b, s) => b + (+s.reps || 0) * (+s.kg || 0), 0), 0);
const e1rm = (kg, r) => kg * (1 + r / 30);

// ===================== NAVIGATION =====================
let route = { v: 'home' }, calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
// ===================== CALORIES (MET × kg × heures — Compendium 2024) =====================
// Estimation brute (repos inclus). Mesure de la montre prioritaire si l'activité est importée.
const RUN_MPH = [[4, 6.5], [5, 8.5], [5.5, 9], [6, 9.3], [6.7, 10.5], [7, 11], [7.5, 11.8], [8, 12], [9, 13], [10, 14.8], [11, 16.8], [12, 18.5]];
const usesKg = s => (s.items || []).some(it => it.sets.some(z => z.done && +z.kg));
const kc = s => (kcalOf(s) || {}).k || 0;
const kcTxt = k => '≈ ' + (k >= 1000 ? (k / 1000).toFixed(1).replace('.', ',') + ' k' : k) + ' kcal';

var MG_POSE = {
  sprint: { head: [112, 46], sh: [104, 68], hip: [86, 112], e1: [128, 84], h1: [146, 66], e2: [80, 82], h2: [62, 100], k1: [116, 132], f1: [104, 166], k2: [62, 128], f2: [42, 150] },
  lift: { head: [100, 62], sh: [100, 84], hip: [100, 128], e1: [72, 58], h1: [62, 30], e2: [128, 58], h2: [138, 30], k1: [80, 150], f1: [74, 182], k2: [120, 150], f2: [126, 182] },
  punch: { head: [96, 52], sh: [100, 74], hip: [92, 120], e1: [130, 70], h1: [162, 62], e2: [78, 92], h2: [86, 72], k1: [118, 146], f1: [130, 180], k2: [70, 148], f2: [54, 178] },
  victory: { head: [100, 56], sh: [100, 78], hip: [100, 124], e1: [78, 52], h1: [70, 24], e2: [122, 52], h2: [130, 24], k1: [88, 152], f1: [84, 184], k2: [114, 152], f2: [118, 184] },
  focus: { head: [100, 66], sh: [100, 88], hip: [100, 134], e1: [80, 112], h1: [96, 120], e2: [120, 112], h2: [104, 120], k1: [66, 150], f1: [118, 158], k2: [134, 150], f2: [82, 158] },
  pull: { head: [100, 60], sh: [100, 80], hip: [100, 124], e1: [74, 52], h1: [70, 22], e2: [126, 52], h2: [130, 22], k1: [94, 154], f1: [104, 176], k2: [108, 150], f2: [116, 172] },
  rest: { head: [58, 128], sh: [76, 140], hip: [120, 146], e1: [70, 160], h1: [56, 150], e2: [94, 158], h2: [110, 154], k1: [146, 130], f1: [170, 152], k2: [148, 146], f2: [176, 164] }
};
var MG_PROPS = {
  lift: '<g stroke="#fff" stroke-width="12" stroke-linecap="round"><path d="M28 28H172"/></g><g stroke="#0b0b0f" stroke-width="6" stroke-linecap="round"><path d="M28 28H172"/></g><g fill="#0b0b0f" stroke="#fff" stroke-width="3"><rect x="20" y="10" width="14" height="36" rx="3"/><rect x="166" y="10" width="14" height="36" rx="3"/></g>',
  pull: '<path d="M40 22H160" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M40 22H160" stroke="#0b0b0f" stroke-width="6" stroke-linecap="round"/>',
  punch: '<g fill="none" stroke="#0b0b0f" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M176 50l18-8M178 64h20M176 78l18 8"/></g>',
  rest: '<text x="128" y="92" font-size="26" font-weight="900" fill="#0b0b0f" stroke="#fff" stroke-width="5" paint-order="stroke" font-family="system-ui">Z</text><text x="150" y="70" font-size="20" font-weight="900" fill="#0b0b0f" stroke="#fff" stroke-width="5" paint-order="stroke" font-family="system-ui">z</text><text x="166" y="52" font-size="15" font-weight="900" fill="#0b0b0f" stroke="#fff" stroke-width="4" paint-order="stroke" font-family="system-ui">z</text>',
  focus: '<g fill="none" stroke="#0b0b0f" stroke-width="3" opacity=".55"><path d="M100 18c-30 30-50 60-50 100M100 18c30 30 50 60 50 100"/><path d="M100 4c-40 36-64 72-64 120M100 4c40 36 64 72 64 120" opacity=".6"/></g>'
};
// sfx = onomatopées japonaises courantes en manga (son de pression, de choc, d'élan…)
var BANNERS = [
  { k: 'force1', pose: 'punch', c: '#ef4444', sfx: 'ドン!', t: 'Dépasse tes limites !', s: 'La force naît là où tu voulais abandonner.' },
  { k: 'force2', pose: 'lift', c: '#f59e0b', sfx: 'ゴゴゴ', t: 'Chaque répétition compte', s: 'Petit à petit, ton corps forge sa légende.' },
  { k: 'cardio', pose: 'sprint', c: '#22d3ee', sfx: 'シュッ', t: 'Plus vite qu’hier !', s: 'Ton seul rival, c’est le toi d’hier.' },
  { k: 'mental', pose: 'focus', c: '#a78bfa', sfx: 'ゴゴゴ', t: 'L’esprit d’abord', s: 'Respire. Concentre-toi. Le corps suivra.' },
  { k: 'grit', pose: 'pull', c: '#f43f5e', sfx: 'グッ!', t: 'Ne lâche rien !', s: 'Encore une. Puis encore une.' },
  { k: 'rise', pose: 'victory', c: '#22c55e', sfx: 'キラッ', t: 'Ton futur toi te dit merci', s: 'La discipline d’aujourd’hui, c’est la victoire de demain.' },
  { k: 'start', pose: 'sprint', c: '#f97316', sfx: 'ダッ!', t: 'Le premier pas est le plus dur', s: 'Tu es déjà en route. Continue !' }
];
var MG_SPECIAL = {
  rest: { pose: 'rest', c: '#60a5fa', sfx: 'スー…', t: 'Jour de récupération', s: 'Le muscle se construit pendant le repos. Recharge tes batteries.' },
  win: { pose: 'victory', c: '#facc15', sfx: 'ドーン!', t: 'Mission accomplie !', s: 'Séance terminée. Tu as gagné ce combat.' },
  pr: { pose: 'lift', c: '#facc15', sfx: 'ズドン!', t: 'Nouveau record !', s: 'Niveau supérieur débloqué.' },
  go: { pose: 'punch', c: '#ef4444', sfx: 'いくぞ!', t: 'C’est parti !', s: 'Donne tout.' }
};
// bannière du jour sur l'accueil : change chaque jour, ou d'un geste
var mgIdx = null;

// ===================== COACH ADAPTATIF (sans clé) + IA (clé gratuite facultative) =====================
// ---- forme du jour : sommeil, énergie, courbatures, stress (1 à 5)
var READY_Q = [['sleep', '😴', 'Sommeil', ['Très mauvais', 'Mauvais', 'Moyen', 'Bon', 'Excellent']], ['energy', '⚡', 'Énergie', ['À plat', 'Faible', 'Moyenne', 'Bonne', 'Au top']],
  ['sore', '🦵', 'Courbatures', ['Très fortes', 'Fortes', 'Légères', 'Quasi rien', 'Aucune']], ['stress', '🧠', 'Stress', ['Très élevé', 'Élevé', 'Moyen', 'Faible', 'Zen']]];
var MODE = { go: ['🟢', 'En forme', 'Séance normale : vous pouvez viser les progressions proposées.'], light: ['🟠', 'Forme moyenne', 'Séance allégée conseillée : version express, une série de moins, sans chercher de record.'], rest: ['🔴', 'Fatigue', 'Récupération conseillée : mobilité douce ou marche, et reportez la séance intense.'] };
// ---- charge d'entraînement : effort ressenti × durée (méthode « session-RPE »)
const sLoad = x => (+x.dur || 0) * (+x.rpe || 5);
// ---- IA : Google Gemini (clé gratuite) ou fournisseur compatible OpenAI (Groq, OpenRouter, Mistral…)
const AIK = 'apexfit_ai';
const aiCfg = () => { try { return JSON.parse(localStorage.getItem(AIK)) || {}; } catch (e) { return {}; } };
const aiOn = () => !!aiCfg().key;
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
const daysSince = d => d ? Math.floor((Date.now() - parseD(d)) / 864e5) : 9999;
const needBackup = () => S.sessions.length >= 5 && daysSince(S.lastBackup) > 14;

// ===================== OBJECTIF COMPÉTITION : PÉRIODISATION =====================
var PH = { fondation: ['🧱', 'Fondation', 'Construire la base : technique et volume modéré.'], construction: ['📈', 'Construction', 'Le volume et les charges progressent.'],
  allegee: ['🌙', 'Semaine allégée', 'Une série de moins pour assimiler le travail (récupération planifiée toutes les 4 semaines).'],
  intensif: ['🔥', 'Intensification', 'Moins de répétitions, charges plus lourdes : qualité maximale.'], affutage: ['🎯', 'Affûtage', 'Volume réduit d’environ 40 % en gardant l’intensité, pour arriver frais le jour J.'],
  recup: ['🛌', 'Récupération', 'Semaine légère après l’objectif : bougez sans forcer.'] };

// ===================== DOULEURS : retrait automatique des exercices =====================
var ZONES = { cou: 'Cou', epaule: 'Épaule', coude: 'Coude', poignet: 'Poignet / main', dos: 'Bas du dos', hanche: 'Hanche / aine', genou: 'Genou', cheville: 'Cheville / pied' };
var ZRE = { cou: /\bcou\b|nuque|pont de lutte/, epaule: /épaule|deltoïde|coiffe|pector|dips|développé|pompe|traction|y-t-w|équilibre sur les mains|élévation|face pull|oiseau|rowing|tirage|lancer|slam|cordes|serviette|pull-apart|uchi/,
  coude: /triceps|biceps|curl|dips|traction|coude|pompe/, poignet: /poignet|avant-bras|pompe|planche|ours|équilibre sur les mains|l-sit|burpee|grip|doigts|sac de frappe|mountain/,
  dos: /lombaire|soulevé|swing|good morning|superman|pont de lutte|rowing barre|kettlebell|get-up|turkish|russian/, hanche: /hanche|adduct|copenhague|kick|écart|pigeon|cosaque|fessier|fente/,
  genou: /squat|fente|genou|quadri|saut|jump|pistol|thruster|wall ?ball|pop-up|descente de marche|chaise|cavalier|départ|burpee|bond|presse|leg|box|sprint|skipping/, cheville: /mollet|cheville|saut|corde|bond|départ|skipping|jump|sprint|tuck/ };
const mvZoneCache = {};
const activePain = () => [...new Set([...Object.entries(S.pain || {}).filter(([, p]) => p.lvl >= 4).map(([z]) => z), ...(S.health && S.health.done ? strictZones() : [])])]; // douleurs du jour + antécédents récents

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
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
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
const pref = () => S.remind && S.remind.days.length ? S.remind.days : defaultDays();
const wantPerWeek = () => { const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id); return p ? p.freq : (+S.profile.jours || 3); };
const AV = { ok: ['✅', 'Disponible'], court: ['⏱', 'Peu de temps'], off: ['❌', 'Indisponible'] };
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
const SET_TYPES = { '': ['', 'Série de travail'], E: ['É', 'Échauffement (non comptée dans les stats)'], D: ['D', 'Dégressive (drop set)'], F: ['É!', 'Jusqu’à l’échec'] };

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
const NIV = ['', 'Débutant', 'Intermédiaire', 'Confirmé', 'Élite'];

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

$('#nav').innerHTML = `<button data-v="home" onclick="go('home')">${ic('home')}Accueil</button><button data-v="programmes" onclick="go('programmes')">${ic('dumb')}S’entraîner</button>
  <button class="plus" onclick="plusMenu()" aria-label="Nouvelle séance">${ic('plus')}</button><button data-v="sports" onclick="go('sports')">${ic('trend')}Progrès</button><button data-v="profil" onclick="go('profil')">${ic('user')}Profil</button>`;
save(); ageSync(true); render(); checkBadges(true); addBadges(); ZRE.ventre = /crunch|sit-up|relevé|roue abdo|v-up|jackknife|portefeuille|dragon|hollow/; mvZoneCacheReset(); rescoreTests(); if (S.awakeAll) awakeOn(); if (!S.health && !S.sessions.length && !S.profile.start) { if (!SHARED_IN) setTimeout(() => (!STANDALONE() && !S.landSeen ? landingShow() : onboardStart()), 600); } inviteLinks(); setTimeout(() => { coachMsgCheck(); socSoon(); if (S.myCoach && Date.now() - (S.myCoach.sent || 0) > 6 * 36e5) coachShare(1); }, 3000); urlAction(); storageBoot(); setTimeout(friendHash, 900); window.addEventListener('hashchange', friendHash); gpsResumeCheck(); setTimeout(stravaBoot, 2000); setTimeout(() => { syncCheck(); pushRefresh(); }, 2500); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncCheck(); coachMsgCheck(); if (STV().on && Date.now() - (STV().at || 0) > 9e5) stravaSync(); } else if (S.syncCode && S.syncT !== S._ts) syncUp(); }); setTimeout(() => checkUpdate(0), 4000); if (/[?&]maj=/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} setTimeout(() => toast(`✅ Bogatyr mise à jour : version ${APP_VERSION}`, 3500), 800); } if (S.customProg || (S.prog && S.prog.id === 'custom')) customProgInstall(); runPlanInstall(); bikePlanInstall(); triPlanInstall(); render(); checkDefi().then(d => d || checkShared()); window.addEventListener('hashchange', () => checkDefi().then(d => d || checkShared()));
window.addEventListener('resize', () => { if (route.v === 'home') weekChart(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
