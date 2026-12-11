const kmh2pace = v => pace(60 / v), fmtT = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} h ${pad(m)}` : `${m}:${pad(x)}`; };
const RACES = [[5, '5 km', .93], [10, '10 km', .89], [21.0975, 'Semi', .84], [42.195, 'Marathon', .78]];
const inpP = (k, l, v, ph) => `<label class="f">${l}<input class="in" type="number" inputmode="decimal" step="any" value="${v || ''}" placeholder="${ph || ''}" onchange="perfSet('${k}',this.value)"></label>`;

// plan course : base → développement → spécifique → affûtage, semaine allégée toutes les 4 semaines
const RUN_GOAL = { 5: ['5 km', .95, 12, 'fsb'], 10: ['10 km', .9, 16, 'fsb'], 21.1: ['Semi-marathon', .85, 21, 'sb'], 42.2: ['Marathon', .8, 32, 'b'] };
const planRunName = c => `${RUN_GOAL[c.dist][0]}${c.goal ? ' en ' + c.goal : ''}`;
const parseT = t => { const a = String(t || '').split(':').map(Number); if (a.some(isNaN) || !a[0]) return 0; return a.length === 3 ? a[0] * 3600 + a[1] * 60 + a[2] : a.length === 2 ? (a[0] >= 10 && a[0] < 60 && t.length <= 5 ? a[0] * 60 + a[1] : a[0] * 60 + a[1]) : a[0] * 60; };

// ---------- VÉLO : page « Entraînement » ----------
const WKG = [[0, 'Débutant'], [2, 'Loisir'], [2.8, 'Bon niveau'], [3.5, 'Très bon (compétiteur)'], [4.2, 'Élite amateur'], [5, 'Professionnel'], [6, 'Classe mondiale']];
const PZ = [['Z1 Récupération active', 0, .55], ['Z2 Endurance', .56, .75], ['Z3 Tempo', .76, .9], ['Sweet spot', .88, .93], ['Z4 Seuil', .91, 1.05], ['Z5 VO2max', 1.06, 1.2], ['Z6 Anaérobie', 1.21, 1.5], ['Z7 Sprint', 1.5, 3]];
