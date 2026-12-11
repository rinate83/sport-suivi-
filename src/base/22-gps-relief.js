// ===================== v7.6 — Relief sur la carte, altitude précise, indicateurs GPS personnalisables =====================

// ---------- Relief : ombrage + courbes de niveau (données d’altitude libres, sans clé) ----------
const DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', DEM_ATTR = 'Relief © Mapzen / AWS Terrain Tiles';
const reliefOn = () => S.mapRelief !== false;
const reliefBtn = () => `<button class="relief-btn ${reliefOn() ? 'on' : ''}" onclick="event.stopPropagation();reliefToggle()" title="Relief">⛰️</button>`;

// ---------- Altitude précise : lue sur le modèle de terrain plutôt que sur le GPS du téléphone (±10-20 m) ----------
const DEM_Z = 13, DEMT = new Map();

const kmh = ms => (ms * 3.6).toFixed(1).replace('.', ',');

// ---------- Indicateurs en direct (choisis par l’utilisateur) ----------
const GM = {
  dist: { n: 'Distance', u: 'km', v: () => (G.dist / 1000).toFixed(2).replace('.', ',') },
  spd: { n: 'Vitesse', u: 'km/h', v: () => { const s = gpsSpeed(); return s > .3 ? kmh(s) : '—'; } },
  pace: { n: 'Allure', u: '/km', v: () => { const cp = G.paused ? 0 : gpsCurPace(); return cp ? pace(cp / 60) : '—'; } },
  avgspd: { n: 'Vitesse moy.', u: 'km/h', v: () => { const t = gpsElapsed(); return G.dist > 50 && t ? kmh(G.dist / t) : '—'; } },
  avgpace: { n: 'Allure moy.', u: '/km', v: () => G.dist > 50 ? fmtPace(gpsElapsed(), G.dist) : '—' },
  vmax: { n: 'Vitesse max', u: 'km/h', v: () => G.vmax ? kmh(G.vmax) : '—' },
  lastkm: { n: 'Dernier km', u: 'temps', v: () => G.splits.length ? fmtClock(G.splits.at(-1).sec) : '—' },
  curkm: { n: 'Km en cours', u: 'temps', v: () => fmtClock(Math.round(gpsElapsed() - (G.splits.length ? G.splits.at(-1).t : 0))) },
  grade: { n: 'Pente', u: '%', v: () => { const g = gpsGrade(); return g == null ? '—' : (g > 0 ? '+' : '') + Math.round(g); } },
  dplus: { n: 'D+', u: 'm', v: () => Math.round(G.dplus) },
  dminus: { n: 'D−', u: 'm', v: () => Math.round(G.dminus || 0) },
  alt: { n: 'Altitude', u: 'm', v: () => G.altNow != null ? Math.round(G.altNow) : '—' },
  vam: { n: 'Montée', u: 'm/h', v: () => { const P = G.pts, t = P.length ? P.at(-1)[3] : 0; let j = P.length - 1; while (j > 0 && t - P[j][3] < 300) j--; if (j < 0 || t - (P[j] || [])[3] < 60 || P[j][2] == null || P.at(-1)[2] == null) return '—'; const v = (P.at(-1)[2] - P[j][2]) / (t - P[j][3]) * 3600; return v > 0 ? Math.round(v) : 0; } },
  cal: { n: 'Calories', u: 'kcal ≈', v: () => Math.round(G.dist / 1000 * ((bodyKg && bodyKg()) || 70) * ({ course: 1, marche: .7, velo: .3, ski: .55 }[G.sp] || .8) * (1 + (G.dplus / Math.max(1, G.dist)) * 6)) },
  clock: { n: 'Heure', u: '', v: () => new Date().toTimeString().slice(0, 5) },
  moving: { n: 'Temps total', u: 'pauses incl.', v: () => fmtClock(Math.round((Date.now() - (G.start || Date.now())) / 1000)) }
};
const GM_DEF = { course: ['dist', 'pace', 'spd', 'avgpace', 'lastkm', 'grade', 'dplus', 'alt', 'cal'], marche: ['dist', 'spd', 'pace', 'avgspd', 'grade', 'dplus', 'alt', 'cal', 'clock'], velo: ['dist', 'spd', 'avgspd', 'vmax', 'grade', 'dplus', 'alt', 'vam', 'cal'], ski: ['dist', 'spd', 'vmax', 'avgspd', 'alt', 'dminus', 'dplus', 'grade', 'clock'] };
const gmList = sp => ((S.gpsMet || {})[sp] || GM_DEF[sp] || GM_DEF.course).filter(k => GM[k]);
const gmActive = () => { const L = gmList(G.sp).slice(); if (G.route) { [G.route.gh ? 'ghost' : null, 'rest'].filter(Boolean).forEach(k => { if (!L.includes(k)) L.splice(1, 0, k); }); L.length = Math.min(L.length, 9); } return L; };
const gmGrid = () => gmActive().map(k => `<div><b id="gm_${k}">—</b><small>${GM[k].n}${GM[k].u ? ' · ' + GM[k].u : ''}</small></div>`).join('');
let GMSEL = null;
