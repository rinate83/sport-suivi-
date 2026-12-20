/* =====================================================================
   Bogatyr v10.0 : TEMPO, TEMPS SOUS TENSION, ISOMÉTRIE LOURDE ET TENDONS
   - tempo précis « 3-1-1-0 » = descente 3 s · pause en bas 1 s · montée 1 s · pause en haut 0 s (X = explosif)
   - métronome pendant la série (bips + voix), temps sous tension calculé et affiché
   - isométrie lourde ajoutée aux programmes de force et aux préparations par sport (tendons à risque de chaque sport)
   - programme « Tendons solides » de 12 semaines (isométrie → charge lente lourde → pliométrie)
   Bases : Bohm, Mersmann & Arampatzis 2015 (charge élevée, > 12 semaines) ; Rio et al. 2015 (isométrie et douleur rotulienne) ;
   Kongsgaard et al. 2009 (charge lente lourde, 3 s / 3 s) ; Schoenfeld et al. 2015 (0,5 à 8 s par répétition : même hypertrophie).
   ===================================================================== */
/* anciens repères gardés, traduits en tempo chiffré */
const TEMPO_OLD = { lent: '3-0-1-0', pause: '2-0-1-1', explosif: '2-0-X-0' };
const tempoCode = t => !t ? '' : TEMPO_OLD[t] || (/^[\dX](-[\dX]){3}$/i.test(String(t)) ? String(t).toUpperCase() : '');
const tempoCycle = t => { const p = tempoParse(t); return p ? p.reduce((a, b) => a + b, 0) : 0; };

/* ---------- dans la séance : ligne tempo + métronome ---------- */
const TEMPO_PRESETS = ['3-1-1-0', '3-0-1-0', '2-0-X-0', '3-0-3-0', '4-0-1-0', '2-2-1-0'];
/* ---------- programmes : isométrie lourde + tempo, selon les tendons à risque ---------- */
const TISO = { genou: 'squatesp', achille: 'molletisoL', ischio: 'ponthold', coude: 'isowrist', epaule: 'isorotext', adduct: 'copenhague', force: 'isomtp' };
const SPORT_TENDONS = { foot: ['genou', 'achille', 'adduct'], basket: ['genou', 'achille'], volley: ['genou', 'achille', 'epaule'], hand: ['genou', 'epaule'], rugby: ['ischio', 'genou', 'epaule'],
  trail: ['achille', 'genou'], sprint: ['ischio', 'achille'], triathlon: ['achille', 'epaule'], tennis: ['coude', 'epaule', 'achille'], padel: ['coude', 'epaule', 'achille'], escalade: ['coude', 'epaule'], golf: ['coude', 'epaule'],
  boxe: ['epaule', 'achille'], muaythai: ['epaule', 'genou'], mma: ['epaule', 'adduct'], karate: ['epaule', 'achille'], judo: ['epaule', 'adduct'], grappling: ['epaule', 'adduct'], escrime: ['achille', 'genou'],
  aviron: ['coude', 'genou'], ski: ['genou'], surf: ['epaule', 'genou'], equitation: ['adduct'], danse: ['achille', 'genou'], calisthenie: ['coude', 'epaule'], tir: ['epaule'] };
const STRENGTH_P = ['fb', 'hb', 'force', 'remise', 'perte', 'maison', 'ppl6', 'powerb', 'p531', 'calav', 'hyrox', 'pdc1', 'pdc2', 'pdc3', 'pdcx', 'premiers'];
const TEMPO_MV = new Set(['squat', 'presse', 'presse1', 'bulgare', 'bulgareh', 'dc', 'dm', 'rowb', 'rowh', 'tractions', 'pompe', 'dips', 'hipthrust', 'sdtr', 'squatchaise', 'pompemur', 'rowinv', 'mollets', 'legext', 'legcurl', 'meadows', 'sealrow', 'rowappui', 'tirhoriz', 'beltsquat', 'hipthrustm', 'hipthrust1', 'zpress', 'vikingpress']);
const LOWER = /squat|presse|bulgare|fente|sdt|hipthrust|mollet|legext|legcurl|pont|nordic|step|goblet/;
const UPPER = /^(dc|dm|row|tractions|pompe|dips|tir|meadows|seal|zpress|viking|hspu|pompearch)/;
// échauffement = 1 ou 2 séries courtes chronométrées (un circuit HIIT de 3-4 tours n’en est pas un)
const isWarm = it => it.sec && (it.rest || 0) <= 30 && (typeof it.sets === 'number' ? it.sets : (it.sets || []).length || 1) <= 2;
/* tempo selon la phase : fondations (contrôle) → développement → force (intention explosive) */
const phaseTempo = (pr, heavy) => heavy ? '2-0-X-0' : pr < .34 ? '3-1-1-0' : pr < .67 ? '3-0-1-0' : '2-0-X-0';
