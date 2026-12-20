const isNewbie = () => !S.stepsHide && firstSteps().some(s => !s.ok && !s.opt) && S.sessions.length < 5;
let OPEN = {};
const fold = (k, title, sub, body) => `<details class="fold" ${OPEN[k] ? 'open' : ''} ontoggle="OPEN['${k}']=this.open"><summary><span style="flex:1"><b>${title}</b><small class="mu">${sub}</small></span>${ic('right')}</summary><div class="fold-b">${body}</div></details>`;
let FOLDGO = null;
// ---------- Progrès ----------
let progT = 'apercu', trT = 'go';
// ---------- S’entraîner : programmes rangés par familles ----------
const PFAM = [['debut', '🌱 Débuter ou reprendre', ['premiers', 'feminin', 'postpartum', 'remise', 'courir30', 'pdc1']], ['maison', '🏠 À la maison, sans matériel', ['maison', 'pdcx', 'pdc2', 'pdc3', 'gainel']], ['kb', '🔔 Kettlebell seule', ['kb1', 'kb2', 'kb3']],
  ['muscle', '💪 Muscle et force (salle)', ['fb', 'hb', 'force']], ['poids', '🔥 Perte de poids', ['perte']], ['endu', '🏃 Course, vélo, natation', ['5k', '10k', 'objcourse', 'nage', 'veloP']], ['velo', '🚴 Vélo : 8 objectifs, tous niveaux jusqu’à l’élite', ['v_base', 'v_ftp', 'v_vo2', 'v_block', 'v_cyclo', 'v_climb', 'v_tt', 'v_crit']], ['tri', '🏊🚴🏃 Triathlon : du Sprint à l’Ironman', ['tri_S', 'tri_M', 'tri_H', 'tri_IM']],
  ['tendon', '🦴 Tendons solides (prévention)', ['tendons']], ['mob', '🧘 Mobilité, souplesse, dos', ['mob', 'mobfull', 'souple', 'dos']], ['obj', '🎯 Objectifs précis', ['objpompes', 'objtractions']]];
