// ===================== v12.0 — fonctions « premium », gratuites =====================
//  • Récupération par muscle (silhouette colorée, % en temps réel)
//  • Carte de chaleur de toutes les sorties GPS
//  • Comparateur de deux séances
// ---------------------------------------------------------------------------------

// ---------- 1. Récupération par muscle ----------
// Modèle simple et prudent : chaque séance laisse une « fatigue » par muscle (séries × intensité), qui disparaît
// linéairement en 36 à 96 h selon la taille du muscle et le volume. Les sports d’endurance fatiguent aussi les jambes / le dos.
const RECOV_H = { quadris: 72, ischios: 72, fessiers: 72, dorsaux: 60, pecs: 60, lombaires: 72, milieudos: 54, trapezes: 48, epaules: 48, adducteurs: 54, abducteurs: 48,
  biceps: 42, triceps: 42, avantbras: 36, mollets: 42, abdos: 36, cou: 36 };
const RECOV_CARDIO = { course: { quadris: 1, ischios: .8, mollets: 1, fessiers: .6 }, marche: { mollets: .4, quadris: .3 }, velo: { quadris: 1, fessiers: .6, mollets: .4 },
  natation: { dorsaux: .8, epaules: .9, triceps: .4 }, ergo: { dorsaux: .7, quadris: .7, ischios: .5, lombaires: .4 }, ski: { quadris: .9, fessiers: .5 }, escalade: { avantbras: 1, dorsaux: .7, biceps: .6 },
  combat: { epaules: .6, abdos: .4 }, collectif: { quadris: .7, ischios: .6, mollets: .7 }, raquette: { epaules: .5, avantbras: .5, mollets: .5 } };
const recovCol = v => v >= 95 ? null : v >= 75 ? 'rgba(34,197,94,.8)' : v >= 50 ? 'rgba(245,158,11,.85)' : 'rgba(244,63,94,.85)';
const recovCard = () => `<h3 class="sec">🔋 Récupération par muscle</h3><div class="card">${recovHtml()}</div>`;

// ---------- 2. Carte de chaleur GPS ----------
let HEAT = { sp: 'all', per: 365 };
