/* v11.2 — Durées faciles à régler (±1, 5, 10, 20 min), courbes de séance (profil effort / récup en direct et dans le bilan,
   charges série par série), tempo expliqué en animation et métronome visuel + sonore pendant la série */

// ---------- sélecteur de durée ----------
let DP = null;

// ---------- courbe de séance : effort / récupération, avec la position en direct ----------
const PROF_H = { wu: .42, w: 1, r: .28, cd: .35, x: .6, gap: 0 }, PROF_C = { wu: '#60a5fa', w: '#ef4444', r: '#22c55e', cd: '#60a5fa', x: '#a78bfa' };
const ctPh = c => { const ph = []; for (let q = 0; q < c.k; q++) { ph.push(['w', Math.round(c.w * 60)]); if (c.r && q < c.k - 1) ph.push(['r', Math.round(c.r * 60)]); } return ph; };

// ---------- graphiques dans le détail d’une séance ----------
const SET_COL = ['#818cf8', '#f59e0b', '#22c55e', '#ef4444', '#38bdf8', '#e879f9', '#a3e635', '#fb7185'];

// ---------- tempo : explication animée ----------
let DEMO = null;
const TPH = [['Descente', 'freinez la charge', '#38bdf8', '⬇️'], ['Pause en bas', 'immobile, sans rebond', '#f59e0b', '⏸'], ['Montée', 'poussez ou tirez', '#22c55e', '⬆️'], ['Pause en haut', 'bras / jambes tendus', '#f59e0b', '⏸']];

// ---------- métronome visuel + sonore pendant la série ----------
let MET = null;

// ---------- rappel avant de commencer : ce qu’il faut faire, en bref ----------
let BRIEF_GO = null;
