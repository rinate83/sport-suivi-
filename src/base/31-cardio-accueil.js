/* v10.1 — machines de cardio : coups, cadence par minute, bip de cadence et minuteur inversé (efforts × durée / récup) ;
   abdos en 8 minutes guidés (8 exercices × 30 répétitions, comptés au rythme, pauses de 30 s, voix + bips) */

// ---------- unités par exercice (séances avec exercices) et par sport (séances par étapes) ----------
const CARD_U = {
  rameur: { c: 'Coups', r: 'Coups/min', lo: 16, hi: 40, d: 24, m: 1, w: 'coups' },
  skierg: { c: 'Coups', r: 'Coups/min', lo: 20, hi: 55, d: 32, m: 1, w: 'coups' },
  bikeerg: { c: 'Tours', r: 'Tr/min', lo: 50, hi: 130, d: 85, m: 1, w: 'tours' },
  corde: { c: 'Sauts', r: 'Sauts/min', lo: 60, hi: 200, d: 120, w: 'sauts' }
};
const SPORT_CU = {
  ergo: CARD_U.rameur,
  velo: { c: 'Tours', r: 'Cadence (tr/min)', lo: 50, hi: 130, d: 90, w: 'tours' },
  course: { c: 'Pas', r: 'Cadence (pas/min)', lo: 140, hi: 210, d: 170, w: 'pas' },
  marche: { c: 'Pas', r: 'Cadence (pas/min)', lo: 80, hi: 150, d: 115, w: 'pas' },
  natation: { c: 'Longueurs', r: 'Mouv. de bras/min', lo: 15, hi: 80, d: 40, w: 'mouvements' }
};

// ---------- bip de cadence (s’arrête tout seul quand le minuteur disparaît) ----------
let CAD = null;

// ---------- minuteur inversé pour les séances par étapes (rameur, vélo, course, marche, natation) ----------
let CT = null;
const CT_TIP = { ergo: 'Jambes, puis dos, puis bras ; au retour : bras, dos, jambes. La force vient des jambes.', velo: 'Cadence souple, buste relâché, pédalez rond.', course: 'Foulée courte et légère, regard devant.', marche: 'Pas rapides, bras qui accompagnent.', natation: 'Expirez sous l’eau, allongez chaque mouvement.' };

// ---------- abdos en 8 minutes guidés ----------
const ABS8_URL = 'https://www.youtube.com/watch?v=5QWvzrlnyOM';
const ABS8 = [
  { mv: 'crunch', n: 'Crunch talon à talon', cad: 1.4, how: 'Sur le dos, genoux pliés, épaules décollées. Allez toucher un talon puis l’autre en glissant sur le côté.' },
  { mv: 'velocrunch', n: 'Crunch coude-genou alterné', cad: 1.6, how: 'Montez le buste en pivotant et ramenez le genou opposé vers la poitrine, puis changez de côté.', rest: 30 },
  { mv: 'crunch', n: 'Crunch en poussant les mains', cad: 1.4, how: 'Mains croisées sur le bas du ventre : enroulez le buste et poussez les mains vers l’avant le plus loin possible.' },
  { mv: 'releve', n: 'Relevé de jambes en 4 temps', cad: 2, how: 'Allongé, jambes juste au-dessus du sol. Montez une jambe à 90° en 2 temps, redescendez en 2 temps, puis l’autre jambe.', rest: 30 },
  { mv: 'crunch', n: 'Crunch mains sur les cuisses', cad: 1.4, how: 'Mains à plat sur les cuisses : montez le buste en faisant glisser les mains jusqu’aux genoux.' },
  { mv: 'crunch', n: 'Touche-chevilles jambes verticales', cad: 1.6, how: 'Jambes tendues à la verticale : montez le buste et allez toucher l’extérieur des chevilles.', rest: 30 },
  { mv: 'crunch', n: 'Crunch mains sur la poitrine', cad: 1.4, how: 'Mains sur la poitrine, tête relevée : petits enroulements du haut du buste, le reste du corps immobile.' },
  { mv: 'hollow', n: 'Battements de jambes', cad: 1.2, how: 'Épaules et jambes légèrement décollées, genoux à peine fléchis : petits battements alternés, bas du dos collé au sol.' }
];
let AB = null;

let HC_I = 0;
let HC_T = 0;
const hcRange = (y, m) => [ymd(new Date(y, m, 1)), ymd(new Date(y, m + 1, 0))];
const hcBar = (v, mx, c) => `<div style="height:8px;border-radius:4px;background:rgba(127,127,127,.15);overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:${mx ? Math.max(3, v / mx * 100) : 0}%;background:${c}"></i></div>`;
const sparkSvg = (v, up) => { if (v.length < 2) return ''; const mx = Math.max(...v), mn = Math.min(...v), W = 64, H = 22, P = v.map((x, i) => `${(i * W / (v.length - 1)).toFixed(1)},${(H - 3 - (mx > mn ? (x - mn) / (mx - mn) : .5) * (H - 6)).toFixed(1)}`);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="flex:0 0 auto"><polyline points="${P.join(' ')}" fill="none" stroke="${up ? 'var(--ac2)' : 'var(--mu)'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };

// ---------- mes progrès : chaque exercice sur 4 ou 12 semaines (avec ou sans charge) ----------
let PG_W = 28;
// Rotation / redimensionnement : on recale le carrousel sur la bonne diapo
addEventListener('resize', () => { const c = document.getElementById('hcar'); if (!c) return; c.style.scrollBehavior = 'auto'; c.scrollLeft = HC_I * c.clientWidth; c.style.scrollBehavior = ''; clearTimeout(HC_T); HC_T = setTimeout(hcarFit, 160); });
