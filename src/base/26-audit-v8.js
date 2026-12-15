// ---------- un programme convient-il au profil santé ? ----------
const IMPACT_RE = /cour|trottin|footing|sprint|fractionn|saut|burpee|corde|jump|bond/i;
const progHealthOk = p => !progHealthWhy(p);

// ---------- Modifier une séance enregistrée ----------
let ED = null;
const edNum = v => { const n = +String(v).trim().replace(',', '.'); return String(v).trim() === '' ? '' : isFinite(n) ? n : NaN; };

const deload = it => { it.sets = Math.max(2, Math.ceil(it.sets / 2)); if (it.rm) it.rm = +(it.rm * .8).toFixed(3); delete it.amrap; if (it.rir != null) it.rir = Math.max(it.rir, 3); };
cyclesInstall();

// ---------- Pénalités : choisir, faire, valider ----------
const PEN = [
  { t: '1 séance bonus', ic: '➕' },
  { t: '50 burpees', ic: '🔥', items: [['burpee', 5, 10]] },
  { t: '100 pompes', ic: '💪', items: [['pompe', 10, 10]] },
  { t: '5 min de gainage', ic: '🧱', items: [['gainage', 5, 0, 60]] },
  { t: '100 squats sautés', ic: '🦘', items: [['squatjump', 5, 20]] },
  { t: '3 km de course', ic: '🏃', run: 3 }
];
const penKey = g => g.id + '|' + ymd(weekStats(-1).a);
// une séance faite « pour la pénalité » ne compte pas dans l’objectif de la semaine en cours
var PEN_GO = null, PEN_GO_T = 0;

// ---------- Logo Bogatyr (logotype vectoriel : le casque remplace le O) ----------
const WORDMARK = `<svg class="wm" viewBox="-2 0 526 106" role="img" aria-label="Bogatyr"><path d="M6.0 34.0H46.0Q55.800000000000004 34.0 60.400000000000006 38.45Q65.0 42.9 65.0 52.0Q65.0 58.0 62.400000000000006 61.75Q59.800000000000004 65.5 56.0 67.0Q64.10000000000001 69.19999999999999 67.0 77.8Q68.0 80.9 68.0 85.0Q68.0 94.8 63.400000000000006 99.4Q58.800000000000004 104.0 49.0 104.0H6.0ZM50.0 82.0Q50.0 76.0 44.0 76.0H24.0V90.0H44.0Q50.0 90.0 50.0 84.0ZM47.0 54.0Q47.0 48.0 41.0 48.0H24.0V62.0H41.0Q47.0 62.0 47.0 56.0Z" style="fill:var(--tx)"></path><g transform="translate(78.50 34.00) scale(70.000 70.000)">
<path d="M0.5 -0.30 L0.565 0.03 L0.435 0.03 Z" style="fill:var(--ac)"></path><circle cx="0.5" cy="-0.32" r="0.05" style="fill:var(--ac)"></circle>
<path d="M0.07 0.5 C0.07 0.2 0.28 0.05 0.5 0.01 C0.72 0.05 0.93 0.2 0.93 0.5 Z" style="fill:var(--ac)"></path>
<path d="M0.5 0.06 L0.5 0.47" stroke="#070b14" stroke-width="0.03"></path>
<rect x="0" y="0.47" width="1" height="0.13" rx="0.03" style="fill:var(--ac)"></rect>
<path d="M0.04 0.63 L0.96 0.63 L0.96 0.86 Q0.5 1.1 0.04 0.86 Z" style="fill:var(--ac)"></path>
<path d="M0.11 0.69 Q0.27 0.64 0.43 0.72 L0.43 0.8 Q0.27 0.75 0.11 0.81 Z M0.89 0.69 Q0.73 0.64 0.57 0.72 L0.57 0.8 Q0.73 0.75 0.89 0.81 Z" fill="#070b14"></path>
<path d="M0.465 0.63 L0.465 0.99 M0.535 0.63 L0.535 0.99" stroke="#070b14" stroke-width="0.022"></path></g><path d="M222.0 102.5Q198.6 105.0 179.0 105.0Q169.2 105.0 164.6 100.4Q160.0 95.8 160.0 86.0V54.0Q160.0 43.5 164.75 38.75Q169.5 34.0 180.0 34.0H216.0V48.0H184.0Q178.0 48.0 178.0 54.0V86.0Q178.0 88.3 179.35 89.65Q180.7 91.0 183.0 91.0Q194.5 91.0 204.0 90.5V76.0H191.0V64.0H222.0ZM250.5 104.0H231.0L257.5 34.0H277.5L304.0 104.0H284.5L280.0 91.5H255.0ZM259.5 78.5H275.5L267.5 55.0ZM349.0 104.0H331.0V48.0H310.0V34.0H370.0V48.0H349.0ZM375.0 34.0H394.0L410.5 68.0L427.0 34.0H446.0L419.5 85.5V104.0H401.5V85.5ZM456.0 34.0H498.0Q508.5 34.0 513.25 38.75Q518.0 43.5 518.0 54.0V63.0Q518.0 71.3 515.25 75.9Q512.5 80.5 506.5 82.0L519.0 104.0H499.5L488.0 83.0H474.0V104.0H456.0ZM500.0 54.0Q500.0 48.0 494.0 48.0H474.0V69.0H494.0Q500.0 69.0 500.0 63.0Z" style="fill:var(--tx)"></path></svg>`;

if (typeof window !== 'undefined' && window.visualViewport) {
  let raf = 0; const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(navFix); };
  visualViewport.addEventListener('resize', go); visualViewport.addEventListener('scroll', go); window.addEventListener('scroll', go, { passive: true });
  document.addEventListener('focusout', () => setTimeout(() => { window.scrollTo(window.scrollX, window.scrollY); navFix(); }, 250));
  window.addEventListener('orientationchange', () => setTimeout(navFix, 400));
}

// ---------- Bannières Bogatyr (remplacent le manga) : proverbes, mots, légendes ----------
const BOG_PROV = [
  ['Qui va doucement va loin.', 'Régularité avant intensité.'],
  ['Patience et travail viennent à bout de tout.', 'Une séance de plus, c’est une marche de plus.'],
  ['Les yeux ont peur, les mains font.', 'Commencez la première série, le reste suit.'],
  ['Mesure sept fois, coupe une fois.', 'La technique d’abord, la charge ensuite.'],
  ['Le matin est plus sage que le soir.', 'Dormez bien : c’est là que vous progressez.'],
  ['Sans effort, pas de poisson hors de l’étang.', 'Rien ne vient sans travail.']
];
const BOG_MOTS = [
  ['FORCE', 'Aujourd’hui, poussez un peu plus loin.'], ['VOLONTÉ', 'Votre corps suit votre tête.'], ['PATIENCE', 'Les vrais progrès prennent des mois.'],
  ['COURAGE', 'La série difficile est celle qui compte.'], ['CONSTANCE', 'Mieux vaut 3 séances par semaine qu’une seule énorme.'], ['ENDURANCE', 'Tenez le rythme jusqu’au bout.'], ['DISCIPLINE', 'Pas besoin d’envie, juste de commencer.']
];
const BOG_LEG = [
  ['ILYA MOUROMETS', 'Il est resté assis 33 ans, puis il s’est levé.', 'Il n’est jamais trop tard pour reprendre. Même après une blessure.'],
  ['DOBRYNIA', 'Il a vaincu le dragon à trois têtes.', 'Une tête à la fois : une série après l’autre.'],
  ['ALIOCHA POPOVITCH', 'Le plus jeune des trois héros gagnait par la ruse.', 'La bonne technique bat la force brute.'],
  ['SVIATOGOR', 'Si fort que la terre peinait à le porter.', 'La force sans contrôle ne mène nulle part.'],
  ['MIKOULA LE LABOUREUR', 'Sa besace était trop lourde pour tous les héros.', 'La vraie force se construit au quotidien.']
];
const BG = { k: '#0a0f1a', c: '#eef2f9', r: '#16a34a', g: '#4ade80' }; /* vert Bogatyr : fond nuit, blanc, vert */
const RUSSO = `font-family="'Russo One',Impact,sans-serif"`, INTER = `font-family="Inter,-apple-system,sans-serif"`;
// une bannière par jour, qui tourne entre les 3 styles ; un toucher passe à la suivante
const BOG_ALL = [...BOG_PROV.map(p => o => bogA(p, o)), ...BOG_MOTS.map(m => o => bogB(m, o)), ...BOG_LEG.map(g => o => bogC(g, o))];
const BOG_ORDER = (() => { const a = [], n = Math.max(BOG_PROV.length, BOG_MOTS.length, BOG_LEG.length); for (let i = 0; i < n; i++) { if (BOG_PROV[i]) a.push(i); if (BOG_MOTS[i]) a.push(BOG_PROV.length + i); if (BOG_LEG[i]) a.push(BOG_PROV.length + BOG_MOTS.length + i); } return a; })();

// ---------- Couleur de l’appli (thèmes prédéfinis, Profil › Réglages) ----------
const THEMES = {
  vert:   { nom: 'Vert', ac: '#22c55e', ac2: '#4ade80', ac3: '#86efac', g2: '#14b8a6', on: '#04220f', bg: '#16a34a' },
  rouge:  { nom: 'Rouge', ac: '#dc3b32', ac2: '#f26b61', ac3: '#fca5a0', g2: '#b3201f', on: '#ffffff', bg: '#b3201f' },
  bleu:   { nom: 'Bleu', ac: '#3b82f6', ac2: '#60a5fa', ac3: '#93c5fd', g2: '#06b6d4', on: '#ffffff', bg: '#2563eb' },
  violet: { nom: 'Violet', ac: '#8b5cf6', ac2: '#a78bfa', ac3: '#c4b5fd', g2: '#d946ef', on: '#ffffff', bg: '#7c3aed' },
  orange: { nom: 'Orange', ac: '#f97316', ac2: '#fb923c', ac3: '#fdba74', g2: '#f59e0b', on: '#1f0d02', bg: '#ea580c' },
  or:     { nom: 'Or', ac: '#d4a64a', ac2: '#e6c27a', ac3: '#f1dcaa', g2: '#b7862f', on: '#1c1406', bg: '#b7862f' },
  rose:   { nom: 'Rose', ac: '#ec4899', ac2: '#f472b6', ac3: '#f9a8d4', g2: '#a855f7', on: '#ffffff', bg: '#db2777' },
  cyan:   { nom: 'Turquoise', ac: '#14b8a6', ac2: '#2dd4bf', ac3: '#99f6e4', g2: '#0ea5e9', on: '#022622', bg: '#0d9488' }
};
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');

const HERO_IDS = ['h_ilya', 'h_dobr', 'h_alio', 'h_svia', 'h_miko'];
BADGE_CAT.heros = '🛡️ Bogatyrs';
BADGES2.push(
  ['h_ilya', '🛡️', 'Ilya Mouromets', 'Reprendre après 30 jours de pause', () => [heroGap(), 1], 'heros'],
  ['h_dobr', '🐉', 'Dobrynia', '3 records battus la même semaine', () => [heroPrWeek(), 3], 'heros'],
  ['h_alio', '🎯', 'Aliocha Popovitch', 'Pratiquer 5 sports différents', () => [new Set(S.sessions.map(x => x.sport)).size, 5], 'heros'],
  ['h_svia', '⛰️', 'Sviatogor', '250 tonnes soulevées au total', () => [Math.floor(tonnage() / 1000), 250], 'heros'],
  ['h_miko', '🌾', 'Mikoula le laboureur', '12 semaines d’affilée à 2 séances ou plus', () => [heroWeeks2(), 12], 'heros'],
  ['h_bog', '👑', 'Vrai bogatyr', 'Débloquer les 5 héros', () => [HERO_IDS.filter(id => (S.badges || []).includes(id)).length, 5], 'heros']
);

// ---------- Contrôle des données du corps (valeurs impossibles refusées) ----------
const BODY_LIM = { taille: [100, 230, 'cm', 'La taille'], poids: [25, 300, 'kg', 'Le poids'], taille_t: [40, 200, 'cm', 'Le tour de taille'], hanches: [50, 200, 'cm', 'Le tour de hanches'], poitrine: [50, 200, 'cm', 'Le tour de poitrine'], bras: [15, 70, 'cm', 'Le tour de bras'], cuisse: [25, 110, 'cm', 'Le tour de cuisse'], mg: [3, 60, '%', 'La masse grasse'] };

/* ===================== SAUVEGARDE FICHIER CHIFFRÉE (mot de passe) =====================
   AES-256-GCM, clé tirée du mot de passe (PBKDF2-SHA256, 310 000 tours, sel aléatoire). Le fichier peut aller dans iCloud Drive / Google Drive : illisible sans le mot de passe. */
const b64e = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ===================== MES EXERCICES (créés par l’utilisateur, gardés dans S.myExo) ===================== */
const MYG = [['Pectoraux', 'pecs'], ['Dos', 'dorsaux'], ['Épaules', 'epaules'], ['Biceps', 'biceps'], ['Triceps', 'triceps'], ['Avant-bras', 'avantbras'], ['Cuisses (quadriceps)', 'quadris'], ['Ischios', 'ischios'], ['Fessiers', 'fessiers'],
  ['Adducteurs', 'adducteurs'], ['Mollets', 'mollets'], ['Abdos / gainage', 'abdos'], ['Lombaires', 'lombaires'], ['Trapèzes', 'trapezes'], ['Corps entier', ''], ['Cardio', ''], ['Étirement / mobilité', '']];
const MYMAT = ['Aucun', 'Haltères', 'Barre', 'Poulie', 'Machine', 'Kettlebell', 'Élastique', 'Smith machine', 'Barre fixe', 'Autre'];

Object.entries({ squatesp: 'squatchaise', molletisoL: 'mollets', isomtp: 'sdt', ponthold: 'pont', isowrist: 'poignetpro', isorotext: 'rotext', pogo: 'corde' }).forEach(([id, src]) => { if (IMG[src] && !IMG[id]) IMG[id] = [IMG[src][0], IMG[src][1], IMG[src][2] || '', src]; });
/* images : on réutilise la photo de l’exercice le plus proche (même mouvement, même plan) */
Object.entries({"pullopoulie":"pulldownbt","pullopouliebanc":"pullover","marteaupoulie1":"marteaucorde","curlpoulie1":"curlpoulie","curlbayes":"curlpoulie","tricroise":"triceps","kickpoulie":"kickbackh","devpoulie1":"xcablechestpress","visavis":"ecarte","pendlay":"rowb","sealrow":"rowTcouche","rowappui":"rowTcouche","krocrow":"rowh","meadows":"xbentoveronearmlongbarr","tirage1genou":"tirage1bras","tracmachine":"tracassist","dipsmachine2":"dipsmachine","yraise":"xdumbbelllyingrearlater","luraise":"elev","zpress":"dm","vikingpress":"landmine","elevpouliedos":"elevpoulie","oiseaupoulie1":"oiseaupoulie","beltsquat":"machinesquat","presse1":"presse","hipthrustm":"hipthrust","hipthrust1":"glutepont1","abdpoulie":"xcablehipadduction","revnordic":"nordic","bulgareh":"bulgare","hyperext":"xweightedballhyperexten","valise":"farmer","rotlandmine":"woodchop"}).forEach(([id, src]) => { if (IMG[src] && !IMG[id]) IMG[id] = [IMG[src][0], IMG[src][1], IMG[src][2] || '', src]; });

const aiAutoOn = () => aiOn() && S.aiAuto !== false && navigator.onLine !== false;
/* récap de la semaine : le dimanche à partir de 18 h (ou en début de semaine suivante), une fois par semaine */
let AI_WK_BUSY = false;
