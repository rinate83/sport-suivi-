/* =====================================================================
   Bogatyr v9.4 : PROGRAMMES VÉLO (8 objectifs × 4 niveaux) et PRÉPARATION TRIATHLON
   Bases scientifiques (résumées dans l’appli) :
   - répartition polarisée / pyramidale ~80 % facile : Seiler ; Neal et al. 2013 ; Stöggl & Sperlich 2014 ;
     méta-analyse Oliveira et al. 2024 (Sports Med) ; triathlètes ~82 % en zone 1 (Cejuela et al.)
   - intervalles courts 30/15 : Rønnestad et al. 2015, 2020, 2021 ; bloc choc : Rønnestad 2014, 2024
   - musculation lourde pour cyclistes : Rønnestad et al. 2010-2011
   - affûtage : 2 semaines, volume −41 à −60 %, intensité maintenue (Bosquet et al. 2007 ; méta-analyse 2023)
   - cycles 3 semaines de charge + 1 semaine allégée, progression de charge douce (≤ 5-8 points de forme / semaine)
   ===================================================================== */
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const PLV = new Proxy([null, 'Débutant', 'Intermédiaire', 'Confirmé', 'Élite'], { get: (a, k) => typeof a[k] === 'string' ? fem(a[k]) : a[k] });
/* séries répétées sans imbrication : « 13x30s 125% r15s 50%, 3min 50%, 13x30s … » */
const setsTx = (n, inner, rest = '3min 50%') => Array.from({ length: Math.max(1, n) }, () => inner).join(`, ${rest}, `);

/* ---------------------- VÉLO ---------------------- */
const BIKE_GOAL = {
  base: ['Endurance de base (polarisé 80/20)', 'Beaucoup d’endurance facile, 1 à 2 séances dures, presque rien entre les deux', 'Neal et al. 2013 et Stöggl & Sperlich 2014 (polarisé > seuil sur 6-9 semaines) ; méta-analyse Oliveira et al. 2024 : avantage surtout sur la VO2max et pour les programmes de moins de 12 semaines'],
  ftp: ['Monter ma FTP (sweet spot → seuil)', 'Structure pyramidale : sweet spot puis seuil et over-unders', 'Modèle pyramidal (étude de 16 semaines sur cyclistes amateurs, Sports 2024) ; méthode de la puissance de Coggan & Allen'],
  vo2: ['VO2max (intervalles 30/15)', 'Intervalles courts 30 s / 15 s et intervalles de 5 min', 'Rønnestad et al. 2015 et 2020 : 3 × 13 × 30/15 > 4 × 5 min chez des cyclistes entraînés et élites'],
  block: ['Bloc choc VO2max (confirmé · élite)', 'Une semaine « choc » de 5 séances 30/15, puis une semaine de récupération', 'Rønnestad et al. 2014 (périodisation en blocs) et 2024 : 5 séances 30/15 en 6 jours puis récupération active'],
  cyclo: ['Cyclosportive / longue distance', 'Sortie longue progressive, tempo, seuil et alimentation en roulant', 'Modèle pyramidal + spécificité de l’effort long ; affûtage de 2 semaines (Bosquet et al. 2007)'],
  climb: ['Grimpeur / cols', 'Longues ascensions au seuil, force-vélocité à basse cadence, W/kg', 'Musculation lourde et force spécifique (Rønnestad et al. 2010-2011) ; intervalles longs au seuil'],
  tt: ['Contre-la-montre / partie vélo du triathlon', 'Longs blocs au seuil et à l’allure de course, en position', 'Spécificité de l’intensité de course (IF 0,85-1,0) ; affûtage de 2 semaines'],
  crit: ['Course en peloton / critérium', 'Relances répétées, 30/15, over-unders, sprints', 'Rønnestad (30/15) ; capacité à répéter des efforts au-dessus du seuil'] };
const BL = { 1: { h: [3, 5], L: [75, 150] }, 2: { h: [5, 8], L: [120, 210] }, 3: { h: [8, 12], L: [180, 270] }, 4: { h: [12, 18], L: [240, 330] } };
/* affûtage : on garde l’intensité, on réduit le volume des séances clés (Bosquet et al. 2007) */
const bkTrim = (steps, f) => steps.map(x => x.k === 'rep' ? { ...x, n: Math.max(1, Math.round(x.n * f)) } : x.k === 'st' && x.p >= 80 ? { ...x, s: Math.max(60, Math.round(x.s * f / 60) * 60) } : x);
const bikeLvl = () => { const p = perf(), w = bodyKg(), x = p.ftp && w ? p.ftp / w : 0; return !x ? 2 : x >= 4 ? 4 : x >= 3.2 ? 3 : x >= 2.5 ? 2 : 1; };
const BK_DEFI = { base: ['Défi · 3 × 30 min tempo', '20min ech, 3x30min 82% r5min, 15min calme'], ftp: ['Défi · 1 h au seuil', '20min ech, 60min 97%, 15min calme'],
  vo2: ['Défi · 6 séries de 30/15', `20min ech, ${setsTx(6, '13x30s 130% r15s 50%')}, 15min calme`], block: ['Défi · 6 séries de 30/15', `20min ech, ${setsTx(6, '13x30s 130% r15s 50%')}, 15min calme`],
  cyclo: ['Défi · gran fondo 5 h', '20min ech, 60min 68%, 3x30min 85% r10min 65%, 75min 70%, 20min calme'], climb: ['Défi · 4 cols', '20min ech, 4x20min 95% cad 72 r8min, 15min calme'],
  tt: ['Défi · 2 × 40 min CLM', '20min ech, 2x40min 92% cad 92 r10min, 15min calme'], crit: ['Défi · course simulée', `20min ech, ${setsTx(3, '10x40s 145% r20s 70%', '5min 55%')}, 5min 60%, 10x12s 190% r1min 60%, 10min calme`] };
const BK_PLAN = { base: ['v4', 'v30', 'spr'], ftp: ['ss', 'ou', 'tempo'], vo2: ['v30', 'v4', 'spr'], block: ['th', 'v4', 'spr'], cyclo: ['ss', 'v4', 'tempo'], climb: ['climb', 'v4', 'force'], tt: ['th', 'ou', 'ttp'], crit: ['v30', 'race', 'spr'] };
const BK_EVENT = ['cyclo', 'climb', 'tt', 'crit'];
const endTx = m => `10min 55-68% ech, ${Math.max(10, m - 15)}min 68% cad 90, 5min 60-45% calme`;
const MUSCU_VELO = { nom: 'Musculation cycliste', sport: 'muscu', items: [I('squat', 4, 5, 180), I('bulgareh', 3, 6, 120), I('hipthrust', 3, 8, 120), I('mollets', 3, 12, 60)] };
const DAYS_PAT = { 3: ['Q1', 'Q2', 'L'], 4: ['Q1', 'E', 'Q2', 'L'], 5: ['Q1', 'E', 'Q2', 'R', 'L'], 6: ['Q1', 'E', 'Q2', 'T', 'R', 'L'], 7: ['Q1', 'E', 'Q2', 'T', 'R', 'E', 'L'] };

/* ---------------------- TRIATHLON ---------------------- */
const TRI = { S: ['Sprint', 750, 20, 5, 10], M: ['Olympique (M)', 1500, 40, 10, 12], H: ['Half Ironman (70.3)', 1900, 90, 21.1, 16], IM: ['Ironman', 3800, 180, 42.2, 20] };
const TRI_H = { S: [[4, 6], [5, 8], [7, 10], [9, 13]], M: [[5, 8], [7, 10], [9, 12], [11, 15]], H: [[6, 10], [8, 12], [10, 14], [12, 17]], IM: [[8, 13], [10, 15], [12, 18], [15, 22]] };
const TRI_IF = { S: [.9, .95], M: [.85, .9], H: [.76, .82], IM: [.68, .75] };
const TRI_RUNF = { S: 1.0, M: 1.03, H: 1.1, IM: 1.2 }; /* allure course du triathlon / allure 10 km (fatigue du vélo comprise) */
const TRI_LR = { S: 60, M: 75, H: 105, IM: 150 }; /* plafond de la sortie longue à pied (min, niveau élite) */
const triSec = t => { const m = String(t || '').trim().match(/^(?:(\d+)[:h])?(\d{1,2})[:'m](\d{1,2})"?s?$/) || String(t || '').trim().match(/^(\d+)$/); if (!m) return 0; return m.length === 4 ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60; };
const tPace = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

const TC_OPTS = [['marche', '🚶 Marche rapide 1,6 km'], ['cooper', '🏃 Cooper 12 min'], ['vma6', '🏃 Course 6 min'], ['ftp20', '🚴 Vélo 20 min'], ['nage400', '🏊 400 m nage'], ['row2k', '🚣 2 000 m rameur'], ['ruffier', '❤️ Ruffier (maison)']];

/* ---------------------- « Je connais déjà mes chiffres » : saisie directe pour les sportifs ----------------------
   FTP, VMA ou chronos de course, natation, rameur, VO2max de la montre, FC max / repos, 1RM et tractions / pompes max.
   Tout est rangé comme un vrai test : zones, allures, charges de départ et programmes s’adaptent sans refaire d’effort. */
const KN_RUN = [[5, '5 km', .93], [10, '10 km', .89], [21.1, 'Semi-marathon', .84], [42.2, 'Marathon', .78]];
