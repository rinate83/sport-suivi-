// ===================== v7.7 — Suivre un parcours, fantôme, annonces vocales, cartes hors ligne, bilan PDF, défi du mois =====================

// ---------- 1. Style de carte servi depuis le cache (cartes hors ligne) ----------
const MAPC = 'apexfit-map';
let STYLE_P = null; const STYLE_META = new WeakMap(); // infos hors style (MapLibre refuse les propriétés inconnues)

// ---------- 2. Suivre un parcours + fantôme ----------
let RSEL = null; // parcours choisi pour la prochaine sortie
const FAM = sp => ['course', 'marche'].includes(sp) ? 'pied' : sp;
const gapTxt = g => g == null ? '—' : (g <= 0 ? '▲ ' : '▼ ') + fmtClock(Math.abs(Math.round(g)));
GM.rest = { n: 'Reste (parcours)', u: 'km', v: () => G.route ? (Math.max(0, G.route.tot - G.route.prog) / 1000).toFixed(2).replace('.', ',') : '—' };
GM.ghost = { n: 'Fantôme', u: '▲ avance', v: () => gapTxt(rtGhostGap()) };

// ---------- 3. Annonces vocales au choix ----------
const VOC_F = { km: { m: 1000, n: 'Chaque km' }, m500: { m: 500, n: '500 m' }, km2: { m: 2000, n: '2 km' }, km5: { m: 5000, n: '5 km' }, s120: { s: 120, n: '2 min' }, s300: { s: 300, n: '5 min' }, s600: { s: 600, n: '10 min' }, off: { n: 'Jamais' } };
const VOC_IT = { dist: 'Distance', time: 'Temps total', split: 'Dernière portion', pace: 'Allure moyenne', cur: 'Allure actuelle', spd: 'Vitesse moyenne', vit: 'Vitesse actuelle', dplus: 'Dénivelé', rest: 'Distance restante (parcours)', ghost: 'Écart avec le fantôme' };
const VOC_DEF = { course: { f: 'km', it: ['dist', 'time', 'split', 'pace', 'ghost'] }, marche: { f: 'km', it: ['dist', 'time', 'spd', 'rest'] }, velo: { f: 'km5', it: ['dist', 'time', 'spd', 'dplus', 'ghost'] }, ski: { f: 's600', it: ['dist', 'time', 'vit', 'dplus'] } };
const vocCfg = sp => Object.assign({}, VOC_DEF[sp] || VOC_DEF.course, (S.voc || {})[sp] || {});
const vDur = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} heure${h > 1 ? 's' : ''} ${m} minute${m > 1 ? 's' : ''}` : m ? `${m} minute${m > 1 ? 's' : ''}${x ? ' ' + x : ''}` : `${x} secondes`; };
const sayPace = sk => `${Math.floor(sk / 60)} minutes ${Math.round(sk % 60) || ''} au kilomètre`.replace('  ', ' ');
const sayKm = m => m % 1000 === 0 ? `${m / 1000} kilomètre${m >= 2000 ? 's' : ''}` : `${(m / 1000).toFixed(1).replace('.', ',')} kilomètres`;
let VOCSEL = null;

// ---------- 4. Cartes hors ligne ----------
const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
let OFFDL = null;
const offEst = km => Math.max(1, Math.round(km * km * .9));

// ---------- 5. Défi du mois entre amis ----------
const DEFI_M = [['ms', 'Le plus de séances', 'séances', '📅'], ['mk', 'Le plus de kilomètres', 'km', '🛣️'], ['mj', 'Le plus de jours actifs', 'jours', '🔥'], ['md', 'Le plus de dénivelé positif', 'm D+', '⛰️'], ['mm', 'Le plus d’heures d’entraînement', 'h', '⏱️']];
const moKey = (d = new Date()) => ymd(d).slice(0, 7);
const defiCur = (mo = moKey()) => DEFI_M[(+mo.slice(0, 4) * 12 + +mo.slice(5, 7) - 1) % DEFI_M.length];
const defiVal = (r, k) => k === 'mm' ? `${Math.round((r.mm || 0) / 6) / 10}`.replace('.', ',') : (r[k] || 0).toLocaleString('fr-FR');
let GTAB = {};

// ---------- 6. Bilan mensuel PDF ----------
const pdfTxt = s => String(s == null ? '' : s).replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/[−]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '').replace(/\s+$/, '');
