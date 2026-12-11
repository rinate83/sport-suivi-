/* =====================================================================
   Bogatyr v9.4 : VÉLO pour cyclistes confirmés
   - créateur de séances structurées (écrire « 3x12min 95% r4min » ou partir d’un modèle, puis régler aux boutons ±)
   - mode guidé (watts cibles, chrono par bloc, bips), export Zwift (.zwo)
   - puissance des sorties (saisie, fichiers .fit, Strava) : moyenne, normalisée, max, cadence, meilleures valeurs
   - TSS / IF et courbe forme (CTL) · fatigue (ATL) · fraîcheur (TSB)
   ===================================================================== */
const ftpW = () => +perf().ftp || 0;
const ftpX = () => ftpW() || 200; /* sans FTP renseignée : base 200 W, signalée à l’écran */
/* zones en % de FTP (Coggan) + sweet spot */
const BZ = [[55, 'Z1', 'Récupération', '#64748b'], [75, 'Z2', 'Endurance', '#3b82f6'], [87, 'Z3', 'Tempo', '#22c55e'], [94, 'SS', 'Sweet spot', '#eab308'], [105, 'Z4', 'Seuil', '#f97316'], [120, 'Z5', 'VO2max', '#ef4444'], [9999, 'Z6', 'Anaérobie / sprint', '#a855f7']];
const bz = p => BZ.find(z => p <= z[0]) || BZ.at(-1);
const bkW = (p, f = ftpX()) => Math.round(f * p / 100);
const bkClk = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const durTx = s => s >= 3600 ? Math.floor(s / 3600) + 'h' + (s % 3600 >= 60 ? String(Math.round(s % 3600 / 60)).padStart(2, '0') : '') : s >= 60 ? Math.floor(s / 60) + 'min' + (s % 60 ? String(s % 60).padStart(2, '0') : '') : s + 's';

/* ---------- 1. Écrire une séance en texte libre ----------
   « 15min ech, 3x12min 95% r4min, 10min calme » · « 5x4' 120% r3' 50% » · « 1h30 z2 cad 90 » · « 10min 50-75% » · « 2x20min 280w r5min » */
const BK_ZW = { z1: 50, recup: 50, z2: 68, endurance: 68, z3: 82, tempo: 82, ss: 91, sweetspot: 91, z4: 100, seuil: 100, ftp: 100, z5: 112, vo2: 115, vo2max: 115, z6: 130, anaerobie: 130, sprint: 160 };
const segP = (g, u) => g.p2 != null ? g.p + (g.p2 - g.p) * u : g.p; /* u = avancement 0..1 dans le segment */

/* ---------- 2. Créateur de séance ---------- */
const BK_PRESETS = [
  ['Endurance Z2', '15min ech, 1h30 z2 cad 90, 15min calme'], ['Sweet spot 3×15', '15min ech, 3x15min 90% r5min, 10min calme'], ['Seuil 2×20', '15min ech, 2x20min 100% r5min, 10min calme'],
  ['VO2max 5×4', '15min ech, 5x4min 115% r4min, 10min calme'], ['30/30', '15min ech, 12x30s 125% r30s 50%, 5min 50%, 12x30s 125% r30s 50%, 10min calme'],
  ['Over-under', '15min ech, 3x2min 95% r1min 105%, 5min 50%, 3x2min 95% r1min 105%, 5min 50%, 3x2min 95% r1min 105%, 10min calme'], ['Tempo 3×20', '15min ech, 3x20min 82% r5min, 10min calme'],
  ['Force-vélocité', '15min ech, 5x6min 85% cad 55 r4min, 10min calme'], ['Sprints 8×15 s', '20min ech, 8x15s 170% cad 110 r4min45 50%, 15min calme'], ['Pyramide', '15min ech, 1min 110%, 1min 50%, 2min 110%, 2min 50%, 3min 110%, 3min 50%, 2min 110%, 2min 50%, 1min 110%, 10min calme'],
  ['Récupération', '45min 50% cad 95'], ['Test FTP 20 min', '20min ech, 3x1min 110% r1min, 5min 50%, 5min 105%, 10min 55%, 20min 100%, 10min calme']];
let BK = null;

/* ---------- 4. Mode guidé ---------- */
let BKL = null;
const bkIdx = () => { const G = BKL.G; let i = G.findIndex(g => BKL.el < g.t0 + g.s); return i < 0 ? G.length - 1 : i; };

/* ---------- 5. Puissance des sorties ---------- */
/* meilleures puissances moyennes sur 5 s, 1, 5, 20 et 60 min à partir d’une série [[t (s), watts]] */
const PB_K = [[5, '5 s'], [60, '1 min'], [300, '5 min'], [1200, '20 min'], [3600, '60 min']];

/* ---------- 6. TSS et forme / fatigue / fraîcheur ---------- */
const IF_RPE = [0, .5, .55, .6, .65, .72, .8, .87, .93, 1, 1.05];
const bikeExtra = () => pmcCard() + pwCurveCard();
