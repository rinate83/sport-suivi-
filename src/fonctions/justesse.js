// ===================== v36.5 : CHARGES ET TESTS JUSTES =====================
// Audit demandé par Nat le 31/12/2026 : tout ce qui relie une charge au passé, au poids, à la taille, à l’âge, au sexe, au tempo et à une pause est ici, avec sa source.
// Vérifiés et gardés : Epley (à 3 ou 4 points près des 952 tests de Nuzzo 2024, valable quels que soient le sexe, l’âge et le niveau), +2 à 10 % quand la séance est réussie (ACSM 2009),
// environ 80 % du 1RM en force et 10 séries par muscle et par semaine en volume (ACSM 2026), FC max = 208 − 0,7 × âge.
// homme, femme, ou moyenne des deux quand ce n’est pas précisé
const sxMix = (h, f) => { const s = (S.profile || {}).sexe; return Array.isArray(h) ? h.map((v, i) => sxMix(v, f[i])) : s === 'h' ? h : s === 'f' ? f : (h + f) / 2; };
const ageAn = () => +(S.profile || {}).age || 30;
// Âge : médianes du Cooper Institute au développé couché (0,93 × le poids à 30-39 ans, 0,84 à 40-49, 0,75 à 50-59, 0,68 ensuite), soit −1 % par an après 35 ans
const ageF = () => Math.max(.5, 1 - .01 * Math.max(0, ageAn() - 35));
// Poids et taille : la force suit la masse maigre, pas le poids total (Folland 2008). Masse maigre de Janmahasatian 2005, ramenée au poids pour un IMC ordinaire ; sans la taille : exposant 0,67. Jamais plus que le poids réel.
function bwForce(w = bodyKg()) {
  const t = +(S.profile || {}).taille || 0; if (!w) return 0;
  if (t >= 130 && t <= 220) { const a = sxMix(6680, 8780), b = sxMix(216, 244), r = sxMix(23.5, 22); return Math.min(w, w * (a + b * r) / (a + b * w / (t / 100) ** 2)); }
  const r = sxMix(80, 66); return w <= r ? w : r * (w / r) ** .67;
}
const hautCorps = m => ((m || {}).pk || []).some(k => ['pecs', 'epaules', 'biceps', 'triceps', 'dorsaux', 'milieudos'].includes(k));
// 1RM attendu en kg pour cette personne : [débutant, intermédiaire, confirmé]. Seule échelle de force de l’appli (charge de départ, test de force, octogone)
function strTh(mv, w) { const b = bwForce(w), s = RM_BW[mv]; if (!b || !s) return null; const k = b * ageF() * sxMix(1, hautCorps(mvById(mv)) ? .6 : .75); return s.map(v => v * k); }
// Pause : force gardée 3 à 4 semaines (Mujika 2001, McMaster 2013), −6 à −9 % à 4 semaines (Izquierdo 2007), −14,5 % en moyenne à 7 semaines (McMaster 2013), davantage après 65 ans (Bosquet 2013).
// Au-delà de 3 mois on reste plus prudent que la force seule : les tendons se réhabituent moins vite. Même muscle entraîné autrement entre-temps : perte divisée par deux.
function pauseF(mv, gap) {
  if (gap < 21) return 1; const f = (gap < 28 ? .95 : gap < 42 ? .9 : gap < 90 ? .85 : gap < 180 ? .75 : .7) - (ageAn() >= 65 ? .05 : 0), k = ((mvById(mv) || {}).pk || [])[0];
  const n = k ? S.sessions.filter(s => { const j = daysSince(s.date); return j >= 0 && j <= 21 && (s.items || []).some(it => it.mv !== mv && !it.soin && ((mvById(it.mv) || {}).pk || [])[0] === k && it.sets.some(tpW)); }).length : 0; return n >= 2 ? (1 + f) / 2 : f;
}
const pausePc = f => Math.round((1 - f) * 100);
// Répétitions gardées en réserve : une série de 10 « facile » vaut plus qu’une série de 10 à fond. Notation chiffrée d’abord, sinon le ressenti, compté prudemment ; rien de noté = 0
const rirVu = z => z.w === 'F' ? 0 : z.rir != null && z.rir !== '' ? clamp(+z.rir || 0, 0, 4) : z.feel === 'f' ? 3 : z.feel === 'j' ? 1 : 0;
const serE1 = z => e1rm(+z.kg || 0, (+z.reps || 0) + rirVu(z));
// 1RM de travail : sert seulement à calculer une charge (les records et les courbes restent sur bestE1, sans le ressenti). Les 8 dernières semaines d’abord, sinon les plus récentes corrigées de la pause
function workE1(mv, slow) {
  const P = []; S.sessions.forEach(s => { const j = daysSince(s.date); if (j < 0 || j > 365) return; (s.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (tpW(z) && +z.kg && +z.reps && setSlow(it, z) === slow) P.push([j, serE1(z)]); }); }); });
  if (!slow) tmList('force').forEach(m => { const j = daysSince(m.date); if (m.res[mv] && j >= 0 && j <= 365) P.push([j, m.res[mv].e1]); });
  if (!P.length) return 0; const gap = Math.min(...P.map(p => p[0])), L = P.filter(p => p[0] <= Math.max(56, gap + 28)); return Math.max(...L.map(p => p[1])) * pauseF(mv, gap);
}
// 1RM de travail dans le mode du jour (tempo ou non) pour r répétitions
function workE1m(it, r) { const s = planSlow(it), a = workE1(it.mv, s); if (a) return a; const b = workE1(it.mv, !s); return b ? s ? b * tpFac(it.tempo, r) : b / .9 : 0; }
// une barre olympique pèse déjà 20 kg : une charge plus basse se fait autrement
const barNote = (mv, kg) => kg && kg < 20 && loadEq(mv, 20) === 'bar' ? ' C’est moins que la barre olympique (20 kg) : prends une barre plus légère ou des haltères.' : '';

// ---------- cardio : une seule échelle, la distance de Cooper en 12 minutes, par âge ----------
// barème d’origine (mètres) : [jusqu’à cet âge, faible, moyen, bon, très bon]. Avant la v36.5, tout le monde était noté sur les 20-29 ans, à peine corrigés. Après 60 ans : même pente que la VO₂max.
const COOP_H = [[30, 1600, 2200, 2400, 2800], [40, 1500, 1900, 2300, 2700], [50, 1400, 1700, 2100, 2500], [60, 1300, 1600, 2000, 2400], [70, 1150, 1450, 1850, 2250], [999, 1000, 1300, 1700, 2100]];
const COOP_F = [[30, 1500, 1800, 2200, 2700], [40, 1400, 1700, 2000, 2500], [50, 1200, 1500, 1900, 2300], [60, 1100, 1400, 1700, 2200], [70, 950, 1250, 1550, 2050], [999, 800, 1100, 1400, 1900]];
// pompes : barème canadien (CSEP) repris par l’ACSM, par âge
const POMP_H = [[30, 17, 22, 29, 36], [40, 12, 17, 22, 30], [50, 10, 13, 17, 25], [60, 7, 10, 13, 21], [999, 5, 8, 11, 18]], POMP_F = [[30, 10, 15, 21, 30], [40, 8, 13, 20, 27], [50, 5, 11, 15, 24], [60, 2, 7, 11, 21], [999, 2, 5, 12, 17]];
const ageTh = (H, F) => { const l = T => T.find(r => ageAn() < r[0]).slice(1); return sxMix(l(H), l(F)); };
const coopScore = m => band(m, ageTh(COOP_H, COOP_F)), vo2ToCoop = v => v * 44.73 + 504.9, vmaToCoop = v => v * 200 / 1.05;
// Marche rapide de 1,6 km (Rockport, Kline 1987, 343 adultes de 30 à 69 ans) : temps et pouls à l’arrivée → VO₂max, à 4 ou 5 points près
const rockport = (sec, fc) => clamp(132.853 - .0769 * 2.2046 * (bodyKg() || sxMix(78, 65)) - .3877 * ageAn() + 6.315 * sxMix(1, 0) - 3.2649 * sec / 60 - .1565 * fc, 10, 80);
const TC_DOUX = ['marche', 'ruffier']; // sans effort maximal
