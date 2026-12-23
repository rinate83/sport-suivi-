/* v17.0 — Budget articulaire : chaque zone (genoux, hanches, chevilles, dos, épaules, coudes, poignets, cou) a un budget
   de charge sur 7 jours glissants, consommé par les séances et rechargé chaque jour (1/7 de la charge récupérée par jour).
   Indicateur d'organisation de l'effort : pas une mesure médicale, pas un diagnostic, pas une prédiction de blessure.
   Tout est calculé sur le téléphone à partir de l'historique existant : rien n'est envoyé, rien n'est migré.
   Données propres : S.jb = { off, home: [zones], b: { zone: budget perso }, corr: { idSéance: { zone: facteur } }, log: [...] } */

const JB_Z = ['genou', 'hanche', 'cheville', 'dos', 'epaule', 'coude', 'poignet', 'cou'];
const JB_NOM = { genou: 'Genoux', hanche: 'Hanches', cheville: 'Chevilles', dos: 'Dos (lombaires)', epaule: 'Épaules', coude: 'Coudes', poignet: 'Poignets', cou: 'Cou' };
const JB_NOM_MIN = { genou: 'les genoux', hanche: 'les hanches', cheville: 'les chevilles', dos: 'le dos', epaule: 'les épaules', coude: 'les coudes', poignet: 'les poignets', cou: 'le cou', jambe: 'les jambes', ventre: 'le ventre' };
const JB_IMPACT = { aucun: 1, faible: 1.2, modere: 1.5, eleve: 2 };
const JB_PTS = 1.5; // échelle : squat 4 × 10 au poids du corps ≈ genoux +18

// ---------- fiches vérifiées : implication 0–3 par zone, impact (i), amplitude réduite (a) ----------
// priorité : exercices des programmes débutant, reprise, rééducation, séances rapides et de l'analyse vidéo
const JB_FICHE = {
  squat: { genou: 3, hanche: 2, dos: 2, cheville: 1 }, goblet: { genou: 3, hanche: 2, dos: 1, cheville: 1 }, xbodyweightsquat: { genou: 2, hanche: 2, cheville: 1 },
  squatchaise: { genou: 2, hanche: 2, a: 1 }, squatbox: { genou: 2, hanche: 2, dos: 1 }, squatfront: { genou: 3, hanche: 2, dos: 2, poignet: 1 }, squats: { genou: 2, hanche: 2, cheville: 1 },
  squatjump: { genou: 3, hanche: 2, cheville: 2, i: 'eleve' }, squatprof: { genou: 3, hanche: 2, cheville: 2 }, chaise: { genou: 2, hanche: 1 }, hacksquat: { genou: 3, hanche: 1 },
  fentes: { genou: 3, hanche: 2, cheville: 1 }, fentesarr: { genou: 2, hanche: 2, cheville: 1 }, fentesmarchees: { genou: 3, hanche: 2, cheville: 1 }, bulgare: { genou: 3, hanche: 2, cheville: 1 }, bulgareh: { genou: 3, hanche: 2, cheville: 1 },
  fentesaut: { genou: 3, hanche: 2, cheville: 2, i: 'eleve' }, fentebasse: { hanche: 1, genou: 1, a: 1 }, cossack: { genou: 2, hanche: 3, cheville: 1 },
  pont: { hanche: 2, dos: 1 }, pontbarre: { hanche: 3, dos: 1 }, hipthrust: { hanche: 3, dos: 1, genou: 1 }, glutepont1: { hanche: 2, dos: 1 },
  sdtr: { hanche: 3, dos: 2, genou: 1, poignet: 1 }, sdtrh: { hanche: 3, dos: 2, genou: 1 }, goodmorning: { hanche: 3, dos: 3 }, swing: { hanche: 3, dos: 2, epaule: 1, i: 'faible' },
  pompe: { epaule: 2, coude: 2, poignet: 2 }, pompes: { epaule: 2, coude: 2, poignet: 2 }, pompegenoux: { epaule: 1, coude: 1, poignet: 2 }, pompemur: { epaule: 1, coude: 1, poignet: 1 }, pompeincl: { epaule: 1, coude: 1, poignet: 1 },
  pompeiso: { epaule: 2, coude: 2, poignet: 2 }, pikepush: { epaule: 3, coude: 2, poignet: 2 }, dc: { epaule: 2, coude: 2, poignet: 1 }, dih: { epaule: 2, coude: 2, poignet: 1 },
  dm: { epaule: 3, coude: 2, dos: 1, poignet: 1 }, dmh: { epaule: 3, coude: 2 }, elev: { epaule: 2 }, dips: { epaule: 3, coude: 2, poignet: 1 }, dipschaise: { epaule: 2, coude: 2, poignet: 2 }, dipsbanc: { epaule: 2, coude: 2, poignet: 2 },
  tractions: { epaule: 3, coude: 2, poignet: 1 }, tracsup: { epaule: 2, coude: 3, poignet: 1 }, tracassist: { epaule: 2, coude: 1, poignet: 1 }, traciso: { epaule: 2, coude: 2 },
  curl: { coude: 2, poignet: 1 }, marteau: { coude: 2, poignet: 1 }, curlbarre: { coude: 2, poignet: 2 },
  gainage: { dos: 1, epaule: 1, coude: 1 }, gainlat: { epaule: 1, dos: 1, coude: 1 }, hollow: { dos: 1 }, deadbug: { dos: 1 }, birddog: { dos: 1, poignet: 1 }, superman: { dos: 1 },
  crunch: { dos: 1, cou: 1 }, x34situp: { dos: 2, cou: 1, hanche: 1 }, lsit: { poignet: 2, epaule: 2, hanche: 1 },
  jj: { cheville: 2, genou: 1, epaule: 1, i: 'modere' }, burpee: { genou: 2, cheville: 2, poignet: 2, epaule: 1, i: 'eleve' }, corde: { cheville: 2, genou: 1, i: 'modere' }, mc: { poignet: 2, epaule: 1, hanche: 1, genou: 1, i: 'faible' },
  farmer: { poignet: 2, epaule: 1, dos: 1 }, valise: { poignet: 2, dos: 1, epaule: 1 }, molletiso: { cheville: 2 }, commando: { epaule: 2, coude: 2, poignet: 2 }
};
// muscles principaux (pk) → articulations sollicitées (implication ; les muscles secondaires comptent pour moitié)
const JB_PK = { quadris: { genou: 3, hanche: 1 }, fessiers: { hanche: 3, genou: 1 }, ischios: { hanche: 2, genou: 1 }, lombaires: { dos: 3 }, abdos: { dos: 1 }, pecs: { epaule: 2, coude: 1, poignet: 1 },
  epaules: { epaule: 3, coude: 1 }, triceps: { coude: 2, epaule: 1, poignet: 1 }, biceps: { coude: 2, poignet: 1 }, dorsaux: { epaule: 2, coude: 1 }, milieudos: { epaule: 1, dos: 1 }, avantbras: { poignet: 2, coude: 1 },
  mollets: { cheville: 2 }, adducteurs: { hanche: 2, genou: 1 }, abducteurs: { hanche: 2 }, trapezes: { cou: 1, epaule: 1 }, cou: { cou: 3 } };
// sports d'endurance sans exercices : estimation depuis la durée (par 10 min), le dénivelé et l'effort ressenti
const JB_SPORT = { course: { z: { genou: 2, cheville: 2, hanche: 1, dos: 1 }, i: 'modere' }, marche: { z: { genou: 1, cheville: 1, hanche: 1 }, i: 'faible' }, velo: { z: { genou: 1, hanche: 1, dos: 1 }, i: 'aucun' },
  natation: { z: { epaule: 2, cou: 1 }, i: 'aucun' }, ergo: { z: { dos: 1, genou: 1, epaule: 1 }, i: 'aucun' }, aviron: { z: { dos: 2, genou: 1, epaule: 1, poignet: 1 }, i: 'aucun' },
  trail: { z: { genou: 3, cheville: 2, hanche: 1, dos: 1 }, i: 'modere' }, sprint: { z: { genou: 2, cheville: 2, hanche: 2 }, i: 'eleve' }, triathlon: { z: { genou: 2, cheville: 1, hanche: 1, epaule: 1 }, i: 'faible' },
  hiit: { z: { genou: 2, cheville: 2, hanche: 1, epaule: 1, poignet: 1 }, i: 'modere' }, calisthenie: { z: { epaule: 2, coude: 2, poignet: 2 }, i: 'aucun' },
  // sports collectifs : appuis, changements de direction, sauts, contacts
  foot: { z: { genou: 3, cheville: 3, hanche: 2, dos: 1 }, i: 'eleve' }, rugby: { z: { genou: 3, cheville: 2, epaule: 2, cou: 2, dos: 2, hanche: 1 }, i: 'eleve' }, basket: { z: { genou: 3, cheville: 3, hanche: 1, poignet: 1 }, i: 'eleve' },
  hand: { z: { genou: 3, cheville: 2, epaule: 2, hanche: 1 }, i: 'eleve' }, volley: { z: { genou: 2, cheville: 2, epaule: 2, poignet: 1 }, i: 'eleve' },
  // raquette
  tennis: { z: { epaule: 2, coude: 2, poignet: 2, genou: 2, cheville: 2, dos: 1 }, i: 'modere' }, padel: { z: { epaule: 2, coude: 2, poignet: 2, genou: 2, cheville: 2 }, i: 'modere' }, raquette: { z: { epaule: 2, coude: 2, poignet: 2, genou: 2, cheville: 2 }, i: 'modere' },
  // combat
  combat: { z: { epaule: 2, poignet: 2, cou: 1, genou: 1, cheville: 1 }, i: 'faible' }, muaythai: { z: { genou: 2, hanche: 2, cheville: 2, epaule: 2, poignet: 1 }, i: 'faible' }, mma: { z: { cou: 2, epaule: 2, dos: 2, genou: 2, poignet: 1 }, i: 'faible' },
  judo: { z: { epaule: 2, dos: 2, cou: 2, genou: 2, poignet: 1 }, i: 'faible' }, grappling: { z: { cou: 2, epaule: 2, dos: 2, genou: 2, coude: 1 }, i: 'aucun' }, karate: { z: { genou: 2, hanche: 2, cheville: 2, epaule: 1 }, i: 'faible' }, escrime: { z: { genou: 2, cheville: 2, hanche: 1, poignet: 1 }, i: 'modere' },
  // autres
  escalade: { z: { poignet: 3, coude: 3, epaule: 2 }, i: 'aucun' }, ski: { z: { genou: 3, hanche: 1, dos: 1 }, i: 'faible' }, surf: { z: { epaule: 2, dos: 1, cou: 1 }, i: 'aucun' }, danse: { z: { genou: 2, cheville: 2, hanche: 1, dos: 1 }, i: 'faible' },
  golf: { z: { dos: 2, epaule: 1, poignet: 1, coude: 1 }, i: 'aucun' }, equitation: { z: { dos: 2, hanche: 1, genou: 1 }, i: 'aucun' }, tir: { z: {}, i: 'aucun' }, mobilite: { z: {}, i: 'aucun' } };

const JB_CACHE = {};
// fiche d'un exercice : { z: {zone: 0–3}, i, a, src: 'fiche' | 'auto' | 'mobilite' } ou null (charge non estimée)
function jbFiche(mv) {
  if (mv in JB_CACHE) return JB_CACHE[mv];
  const m = mvById(mv); let out = null;
  if (JB_FICHE[mv]) { const f = JB_FICHE[mv], z = {}; JB_Z.forEach(k => { if (f[k]) z[k] = f[k]; }); out = { z, i: f.i || 'aucun', a: !!f.a, src: 'fiche' }; }
  else if (m) {
    const txt = (m.n + ' ' + (m.mu || '')).toLowerCase();
    if (m.cat === 'etir' || m.s === 'mobilite') out = { z: {}, i: 'aucun', a: false, src: 'mobilite' };
    else {
      const z = {}, add = (k, v) => { z[k] = Math.max(z[k] || 0, v); };
      (m.pk || []).forEach(p => Object.entries(JB_PK[p] || {}).forEach(([k, v]) => add(k, v)));
      (m.sk || []).forEach(p => Object.entries(JB_PK[p] || {}).forEach(([k, v]) => { if (v >= 2) add(k, Math.floor(v / 2)); }));
      if (/soulevé de terre|good morning|squat barre|squat avant|rowing barre|zercher|arraché|épaulé|jeté/.test(txt)) add('dos', 2);
      if (/pompe|planche|burpee|appui|commando|mountain|climber|ours|crabe|équilibre sur les mains|handstand/.test(txt)) { add('poignet', 2); add('epaule', 1); }
      if (typeof mvZones === 'function') mvZones(mv).forEach(k => { if (JB_Z.includes(k)) add(k, 1); });
      const i = m.cat === 'plio' || /saut|jump|bond|box jump|pliom|sprint|burpee/.test(txt) ? 'eleve' : /corde|skipping|jumping|montée de genoux|course|jogging/.test(txt) ? 'modere' : 'aucun';
      if (Object.keys(z).length) out = { z, i, a: /partiel|demi|quart|isométri/.test(txt), src: 'auto' };
    }
  }
  return JB_CACHE[mv] = out;
}
// couverture du catalogue (rapport)
function jbCoverage() {
  const c = { fiche: 0, auto: 0, mobilite: 0, non: 0, total: LIB.length, nonL: [] };
  LIB.forEach(m => { const f = jbFiche(m.id); if (!f) { c.non++; if (c.nonL.length < 40) c.nonL.push(m.n); } else c[f.src]++; });
  return c;
}

// ---------- charge d'un exercice, d'une séance ----------
// v17.3 : l'intensité (charge lourde, proche de l'échec) pèse plus que le volume — c'est elle qui compte le plus pour les tendons
function jbSetIntensity(z, s, bw) {
  let f = 1;
  if (+z.kg > 0 && bw > 30) f = vaClamp(.8 + (+z.kg / bw) * .8, .8, 2);
  if (z.rir != null && z.rir !== '') f *= vaClamp(1.3 - .1 * +z.rir, .8, 1.3); else if (z.w === 'F') f *= 1.25;
  else if (!(+z.kg > 0) && s && +s.rpe > 0) f = vaClamp(.4 + +s.rpe * .1, .6, 1.4);
  return f;
}
// volume dégressif : 20 répétitions légères ne chargent pas deux fois plus que 10
const jbVol = x => x > 0 ? Math.pow(x, .6) : 0;
// { zones: {zone: points}, nonEst: bool, src } — plan = true : compte les séries prévues (aperçu avant séance)
function jbItemLoad(it, s, plan) {
  const F = jbFiche(it.mv); if (!F) return { zones: {}, nonEst: true };
  if (F.src === 'mobilite') return { zones: {}, src: 'mobilite' };
  const bw = +(S.profile || {}).poids || +(S.lastPoids || 0) || 0;
  const sets = Array.isArray(it.sets) ? it.sets.filter(z => plan || z.done) : Array.from({ length: +it.sets || 3 }, () => ({ reps: +it.reps || 10, sec: it.sec ? +it.sec : undefined }));
  let v = 0; sets.forEach(z => { const vol = jbVol(z.sec != null && z.sec !== '' ? (+z.sec || 0) / 40 : (+z.reps || (plan ? 10 : 0)) / 10), amp = z.va && z.va.ampl ? vaClamp(z.va.ampl / 100, .5, 1.1) : F.a ? .7 : 1; v += vol * (z.w === 'E' ? .5 : 1) * jbSetIntensity(z, s, bw) * amp; });
  const imp = JB_IMPACT[F.i] || 1, out = {};
  Object.entries(F.z).forEach(([k, n]) => { const p = n * v * (['genou', 'cheville', 'hanche', 'dos'].includes(k) ? imp : 1) * JB_PTS; if (p >= .5) out[k] = Math.round(p); });
  return { zones: out, src: F.src };
}
const JB_SL = new WeakMap();
function jbSessLoad(s, plan) {
  const k = !plan && s && typeof s === 'object' ? S._ts + '|' + JSON.stringify((((S.jb || {}).corr || {})[s.id]) || 0) : null;
  if (k) { const c = JB_SL.get(s); if (c && c.k === k) return c.r; }
  const r = jbSessLoad0(s, plan); if (k) JB_SL.set(s, { k, r }); return r;
}
function jbSessLoad0(s, plan) {
  const tot = {}, det = [], non = [], add = (k, p) => { tot[k] = (tot[k] || 0) + p; };
  if (s.items && s.items.length) s.items.forEach(it => { const r = jbItemLoad(it, s, plan); if (r.nonEst) { non.push(mvName(it)); return; } if (Object.keys(r.zones).length) { det.push({ nom: mvName(it), n: Array.isArray(it.sets) ? it.sets.filter(z => plan || z.done).length : +it.sets || 0, zones: r.zones, src: r.src }); Object.entries(r.zones).forEach(([k, p]) => add(k, p)); } });
  else if (JB_SPORT[s.sport] && +s.dur > 0) {
    const sp = JB_SPORT[s.sport], e = s.rpe ? vaClamp(.5 + s.rpe * .1, .6, 1.5) : 1, v = (+s.dur) / 10 * e, imp = JB_IMPACT[sp.i] || 1, dn = Math.min(1.5, 1 + (+s.deniv || 0) / 1000), z = {};
    Object.entries(sp.z).forEach(([k, n]) => { const p = Math.round(n * v * (['genou', 'cheville', 'hanche', 'dos'].includes(k) ? imp : 1) * (k === 'genou' ? dn : 1) * JB_PTS * .6); if (p > 0) { z[k] = p; add(k, p); } });
    det.push({ nom: (SPORTS[s.sport] || {}).nom || s.sport, n: 0, zones: z, src: 'estimation', est: true });
  }
  const c = ((S.jb || {}).corr || {})[s.id] || {}; Object.keys(tot).forEach(k => { if (c[k]) tot[k] = Math.round(tot[k] * c[k]); else { const q = jbCalib(k).k; if (q !== 1) tot[k] = Math.round(tot[k] * q); } });
  return { tot, det, non, corr: c };
}

// ---------- apprentissage par tes retours ----------
// tes corrections « Moins / Plus » des 60 derniers jours ajustent l'estimation de la zone pour toutes les séances (à partir de 2 corrections)
const JB_CAL = { k: null, v: {} };
function jbCalib(z) {
  const C = (S.jb || {}).corr || {}, key = JSON.stringify(C); if (JB_CAL.k !== key) { JB_CAL.k = key; JB_CAL.v = {}; } if (JB_CAL.v[z]) return JB_CAL.v[z];
  const now = Date.now(), F = []; Object.entries(C).forEach(([id, o]) => { if (!o[z]) return; const s = (S.sessions || []).find(x => x.id === id); if (s && now - jbTs(s) < 60 * 864e5) F.push(o[z]); });
  const k = F.length >= 2 ? Math.round(vaClamp(Math.exp(F.reduce((a, f) => a + Math.log(f), 0) / F.length), .6, 1.5) * 100) / 100 : 1;
  return JB_CAL.v[z] = { k, n: F.length };
}
// séances notées douloureuses (douleur > 3/10) qui chargeaient la zone, sur 4 semaines : −5 % de budget chacune, jusqu'à −20 %
function jbPainAdj(z) {
  const now = Date.now(); let n = 0; (S.sessions || []).forEach(s => { if (now - jbTs(s) > 28 * 864e5) return; if (s.painZ) { if (s.painZ[z] > 3) n++; return; } if (!(+s.pain > 3)) return; if ((s.items || []).some(it => ((jbFiche(it.mv) || { z: {} }).z[z] || 0) >= 2)) n++; });
  return { f: Math.max(.8, 1 - .05 * n), n };
}

// ---------- budget, recharge, état ----------
function jbOn() { return !(S.jb && S.jb.off); }
// budget de départ adapté au profil : niveau d'entraînement, fréquence, âge, zone sensible,
// puis à ce que tes articulations ont l'habitude d'encaisser (4 semaines avant la semaine en cours)
const JB_NIV = { debut: [75, 'tu débutes ou reprends'], peu: [90, 'tu bouges un peu'], regulier: [115, 'tu t’entraînes régulièrement'], athlete: [140, 'ton entraînement est déjà très poussé'] };
function jbProfil(z) {
  const P = S.profile || {}, ul = typeof userLvl === 'function' ? userLvl() : 0, sk = ul >= 3 && !['athlete'].includes(P.start) ? 'athlete' : ul === 2 && ['debut', 'peu'].includes(P.start) ? 'regulier' : P.start; // le niveau mesuré au test compte s'il est plus haut que le niveau déclaré
  const niv = JB_NIV[sk] || [100, 'niveau non renseigné'], parts = [[`Niveau : ${niv[1]}${sk !== P.start && P.start ? ' (d’après ton test)' : ''}`, niv[0]]];
  let b = niv[0];
  const j = +P.jours || (Array.isArray(P.perDay) ? P.perDay.length : 0); if (j >= 4) { const f = Math.min(1.15, 1 + .05 * (j - 3)); b *= f; parts.push([`${j} entraînements prévus par semaine`, '×' + fr(f, 2)]); }
  const age = +P.age || (P.naissance ? Math.floor((Date.now() - Date.parse(P.naissance)) / 31557600000) : 0); if (age >= 50) { const f = age >= 65 ? .8 : .9; b *= f; parts.push([`${age} ans : récupération un peu plus lente`, '×' + fr(f, 2)]); }
  const lvl = Math.min(3, (typeof healthZones === 'function' ? healthZones()[z] : 0) || 0); if (lvl) { const f = [1, .85, .7, .55][lvl]; b *= f; parts.push([`Zone sensible (niveau ${lvl})`, '×' + fr(f, 2)]); }
  return { b, parts, sens: lvl ? [1, .85, .7, .55][lvl] : 1 };
}
// habitude : charge hebdomadaire moyenne des semaines 2 à 5 (au moins 3 semaines actives)
function jbHabit(z) {
  const now = Date.now(), W = [0, 0, 0, 0]; (S.sessions || []).forEach(s => { const age = (now - jbTs(s)) / 864e5; if (age < 7 || age >= 35) return; const w = Math.floor((age - 7) / 7); W[w] += jbSessLoad(s).tot[z] || 0; });
  // v18.3 : moyenne sur les semaines couvertes par l'historique (avant : toujours /4, ce qui baissait l'habitude des nouveaux)
  const age0 = ((now - Math.min(now, ...(S.sessions || []).map(jbTs).filter(Boolean))) / 864e5), cov = [0, 1, 2, 3].filter(w => age0 >= 7 * (w + 2) - 1);
  const act = W.filter(x => x > 0); return act.length >= 3 && cov.length >= 3 ? Math.round(cov.reduce((a, w) => a + W[w], 0) / cov.length) : null;
}
const JB_BM = { k: null, v: {} };
function jbDefault(z) {
  const k = S._ts + '|' + JSON.stringify(S.profile && [S.profile.start, S.profile.jours, S.profile.age]) + JSON.stringify(S.pain || 0) + (S.sessions || []).reduce((a, x) => a + (+x.pain || 0), 0) + JSON.stringify((S.jb || {}).corr || 0) + JSON.stringify(typeof healthZones === 'function' ? healthZones() : 0); if (JB_BM.k !== k) { JB_BM.k = k; JB_BM.v = {}; }
  if (JB_BM.v[z] != null) return JB_BM.v[z];
  const P = jbProfil(z), h = jbHabit(z); let b = P.b;
  // tes articulations s'adaptent à ce que tu leur demandes : jusqu'à 1,3 × ton habitude, sans dépasser le double du budget de profil
  if (h) b = Math.max(b, Math.min(h * 1.3 * P.sens, P.b * 2));
  b *= jbPainAdj(z).f;
  return JB_BM.v[z] = Math.max(30, Math.round(b / 5) * 5);
}
function jbBudget(z) { const b = ((S.jb || {}).b || {})[z]; return b > 0 ? b : jbDefault(z); }
function jbBudgetWhy(z) {
  const P = jbProfil(z), h = jbHabit(z), B = jbBudget(z), perso = ((S.jb || {}).b || {})[z];
  return `<div class="card small" style="line-height:1.6"><b>D’où vient ce budget</b>${P.parts.map(([a, v]) => `<div class="row" style="justify-content:space-between"><span>${esc(a)}</span><b>${v}</b></div>`).join('')}
    <div class="row" style="justify-content:space-between"><span>Ton habitude (4 semaines avant celle-ci)</span><b>${h ? h + ' pts/sem' : 'en apprentissage'}</b></div>
    <div class="mu tiny" style="margin-top:4px">${h ? 'Tes articulations s’adaptent à ce que tu leur demandes régulièrement : le budget suit ton habitude (jusqu’à +30 %), sans descendre sous ton budget de profil.' : 'Il faut 3 semaines d’entraînement enregistrées pour tenir compte de ton habitude. D’ici là, le budget vient de ton profil.'}</div>
    ${(() => { const pa = jbPainAdj(z), ca = jbCalib(z); return (pa.n ? `<div class="row" style="justify-content:space-between"><span>${pa.n} séance${pa.n > 1 ? 's' : ''} douloureuse${pa.n > 1 ? 's' : ''} sur 4 semaines</span><b>×${fr(pa.f, 2)}</b></div>` : '') + (ca.n >= 2 ? `<div class="row" style="justify-content:space-between"><span>Tes ${ca.n} corrections : les charges de cette zone sont comptées</span><b>×${fr(ca.k, 2)}</b></div>` : ''); })()}
    <div class="row" style="justify-content:space-between;margin-top:6px"><span><b>Budget ${perso ? '(réglé par toi)' : 'retenu'}</b></span><b>${B} points</b></div>
    <div class="mu tiny" style="margin-top:4px">Valeurs estimées, non validées par des études. <a onclick="jbSources()">Sur quoi c’est basé</a></div>${(S.profile || {}).start ? '' : `<button class="btn sm w" style="margin-top:8px" onclick="closeSheet();onboardStart()">Indiquer mon niveau</button>`}</div>`;
}
const jbTs = s => s.ts || (Date.parse(s.date + 'T18:00:00') || 0);
// charge encore « en cours » : chaque séance des 7 derniers jours compte pour (1 − âge/7) → 1/7 récupéré chaque jour
function jbUsed(z, now = Date.now()) {
  let u = 0; (S.sessions || []).forEach(s => { const age = (now - jbTs(s)) / 864e5; if (age < 0 || age >= 7) return; const L0 = jbSessLoad(s).tot[z]; if (L0) u += L0 * (1 - age / 7); });
  return Math.round(u);
}
function jbStatus(z) {
  const lvl = typeof healthZones === 'function' ? healthZones()[z] || 0 : 0, p = (S.pain || {})[z];
  return p && p.lvl > 0 ? 'a-surveiller' : lvl > 0 ? 'sensible' : 'normale';
}
const JB_ETAT = { dispo: ['✅', 'marge confortable', '#2dd4bf'], repartir: ['↔️', 'pense à répartir l’effort', '#f5c451'], presque: ['⚠️', 'presque au budget', '#fb923c'], depasse: ['⛔', 'budget dépassé cette semaine', '#f87171'], douleur: ['🩹', 'douleur signalée', '#f87171'] };
function jbState(z, extra = 0) {
  const b = jbBudget(z), u = jbUsed(z) + extra, pct = Math.round(u / b * 100), p = (S.pain || {})[z];
  const k = p && p.lvl > 0 ? 'douleur' : pct > 100 ? 'depasse' : pct >= 85 ? 'presque' : pct >= 60 ? 'repartir' : 'dispo';
  return { z, b, u, pct, k, ic: JB_ETAT[k][0], txt: JB_ETAT[k][1], col: JB_ETAT[k][2] };
}
// zones affichées : celles choisies (3 max), sinon les zones sensibles ou à surveiller, les plus chargées d'abord
function jbZonesSuivies() {
  const H = ((S.jb || {}).home || []).filter(z => JB_Z.includes(z)); if (H.length) return H.slice(0, 3);
  return JB_Z.filter(z => jbStatus(z) !== 'normale').sort((a, b) => jbState(b).pct - jbState(a).pct).slice(0, 3);
}
function jbGauge(st, big) {
  return `<div class="jb-g${big ? ' big' : ''}"><div class="row" style="justify-content:space-between"><b>${big ? 'Cette semaine' : JB_NOM[st.z]}</b><span class="small hc" style="--hc:${st.col}">${st.ic} ${st.k === 'douleur' ? st.txt : st.pct + ' %'}</span></div>
    <div class="jb-bar" role="img" aria-label="${JB_NOM[st.z]} : ${st.pct} % du budget, ${st.txt}"><i style="width:${Math.min(100, st.pct)}%;background:${st.col}"></i>${st.pct > 100 ? '<em></em>' : ''}</div><div class="mu tiny">${st.k === 'douleur' ? `${st.pct} % du budget · ` : ''}${st.txt}</div></div>`;
}

// ---------- moteur d'adaptation : règles explicables, une phrase de raison chacune ----------
function jbLastBig(z) { let t = 0; (S.sessions || []).forEach(s => { const p = jbSessLoad(s).tot[z] || 0; if (p >= 15 && jbTs(s) > t) t = jbTs(s); }); return t; }
function jbAltsSans(z, n = 3) { // exercices utiles qui ne sollicitent pas cette zone
  const pref = { genou: ['pont', 'hipthrust', 'sdtrh', 'pompe', 'tractions', 'dmh', 'gainage'], hanche: ['pompe', 'dc', 'tractions', 'curl', 'elev', 'gainage'], cheville: ['pont', 'pompe', 'tractions', 'dmh', 'gainage', 'squatchaise'], dos: ['pompe', 'tractions', 'elev', 'curl', 'pont', 'deadbug'], epaule: ['squatchaise', 'pont', 'fentes', 'sdtrh', 'deadbug'], coude: ['squatchaise', 'pont', 'fentes', 'gainage', 'deadbug'], poignet: ['squatchaise', 'pont', 'fentes', 'deadbug', 'elev'], cou: ['squatchaise', 'pont', 'pompe', 'fentes'] }[z] || [];
  return pref.map(mvById).filter(m => m && !((jbFiche(m.id) || { z: {} }).z[z] > 0) && !(typeof mvRisk === 'function' && mvRisk(m.id))).slice(0, n);
}
function jbAdvice(z) {
  const st = jbState(z), out = [], nom = JB_NOM_MIN[z];
  if (st.k === 'douleur') out.push({ t: `Douleur signalée : ${nom} passent avant le budget. Les exercices qui les sollicitent sont retirés de tes séances tant que la douleur dépasse 3/10.`, a: ['Mettre à jour la douleur', 'painForm()'] });
  if (st.k === 'presque' || st.k === 'depasse') { const A = jbAltsSans(z); out.push({ t: `${st.k === 'depasse' ? 'Budget dépassé' : 'Presque au budget'} : pendant 1 à 2 jours, privilégie ce qui ne charge pas ${nom}${A.length ? ` (${A.map(m => m.n).join(', ')})` : ''}. Rien n’est bloqué : tu choisis.` }); }
  if (jbStatus(z) !== 'normale') { const t = jbLastBig(z), h = t ? Math.round((Date.now() - t) / 36e5) : 99; if (h < 48) out.push({ t: `Dernière grosse charge il y a ${h} h : pour une zone sensible, laisse 48 h avant de recharger fort ${nom}. Le haut ou le bas du corps (l’autre) reste possible.` }); }
  const rest = jbRestDays(z); if (rest >= 2) out.push({ t: `${rest} jours sans charge sur ${nom} cette semaine : la récupération fait partie de l’entraînement 👍` });
  const prop = jbProposal(z); if (prop) out.push({ t: prop.t, a: [prop.ok, `jbAccept('${z}',${prop.b})`], b: ['Pas maintenant', `jbDecline('${z}')`] });
  if (!out.length) out.push({ t: st.pct < 30 ? `Grosse marge sur ${nom} : tu peux progresser, d’abord en volume (une série de plus), pas en même temps que l’amplitude ou la charge.` : `Bonne répartition sur ${nom}. Continue comme ça.` });
  return out;
}
function jbRestDays(z) { const days = new Set(); (S.sessions || []).forEach(s => { const age = (Date.now() - jbTs(s)) / 864e5; if (age >= 0 && age < 7 && jbSessLoad(s).tot[z] >= 3) days.add(s.date); }); return 7 - days.size; }
// historique hebdomadaire (4 semaines glissantes) : charge, % du budget, douleurs
function jbWeeks(z, n = 4) {
  return Array.from({ length: n }, (_, w) => { const t1 = Date.now() - w * 7 * 864e5, t0 = t1 - 7 * 864e5; let L0 = 0, pain = 0;
    (S.sessions || []).forEach(s => { const t = jbTs(s); if (t >= t0 && t < t1) { L0 += jbSessLoad(s).tot[z] || 0; if (s.painZ ? s.painZ[z] > 3 : s.pain > 3 && (s.items || []).some(it => (jbFiche(it.mv) || { z: {} }).z[z] >= 2)) pain++; } });
    return { L: L0, pct: Math.round(L0 / jbBudget(z) * 100), pain }; }).reverse();
}
// adaptation progressive : proposée, jamais imposée, et journalisée
function jbProposal(z) {
  const J = S.jb || {}, last = (J.log || []).filter(x => x.z === z).slice(-1)[0]; if (last && Date.now() - last.t < 21 * 864e5) return null;
  const W = jbWeeks(z, 4); if (W.filter(w => w.L > 0).length < 3) return null;
  const b = jbBudget(z), pain = W.reduce((a, w) => a + w.pain, 0) + ((S.pain || {})[z] ? 1 : 0);
  if (pain === 0 && W.every(w => w.pct < 85) && W.some(w => w.pct >= 50)) return { b: Math.min(200, Math.round(b * 1.1 / 5) * 5), t: `4 semaines sans douleur et sans saturer ${JB_NOM_MIN[z]} : tu peux augmenter un peu le budget (${b} → ${Math.min(200, Math.round(b * 1.1 / 5) * 5)} points).`, ok: 'Augmenter de 10 %' };
  if (pain >= 2 || W.filter(w => w.pct > 100).length >= 2) return { b: Math.max(30, Math.round(b * .9 / 5) * 5), t: `${pain >= 2 ? 'Douleurs répétées' : 'Budget souvent dépassé'} sur ${JB_NOM_MIN[z]} : baisser un peu le budget aidera à mieux répartir (${b} → ${Math.max(30, Math.round(b * .9 / 5) * 5)} points).`, ok: 'Baisser de 10 %' };
  return null;
}
function jbAccept(z, b) { S.jb = S.jb || {}; S.jb.b = S.jb.b || {}; const old = jbBudget(z); S.jb.b[z] = b; (S.jb.log = S.jb.log || []).push({ t: Date.now(), z, de: old, a: b, ok: 1 }); save(); toast(`Budget ${JB_NOM_MIN[z]} : ${old} → ${b} points`); jbSheet(z); }
function jbDecline(z) { S.jb = S.jb || {}; (S.jb.log = S.jb.log || []).push({ t: Date.now(), z, ok: 0 }); save(); toast('D’accord, on garde ton budget'); jbSheet(z); }

// ---------- Accueil : « Tes articulations cette semaine » ----------
function jbHomeCard(next) {
  if (!jbOn()) return ''; const Z = jbZonesSuivies(); if (!Z.length) return '';
  let warn = '';
  if (next && next.items && next.items.length) { const P = jbSessLoad({ ...next, id: 'prev' }, true).tot, hot = Z.map(z => ({ z, st: jbState(z, P[z] || 0), add: P[z] || 0 })).filter(x => x.add > 0 && x.st.pct >= 85).sort((a, b) => b.st.pct - a.st.pct)[0];
    if (hot) warn = `<div class="tip" style="margin-top:8px">${hot.st.ic} La séance du jour charge ${JB_NOM_MIN[hot.z]} (+${hot.add}) : tu serais à ${hot.st.pct} % du budget. Une version qui les décharge te sera proposée avant de commencer.</div>`; }
  return `<div class="card jb-home" onclick="jbOverview()" role="button" aria-label="Tes articulations cette semaine : détail"><div class="row" style="justify-content:space-between"><b>🦴 Tes articulations cette semaine</b>${ic('right')}</div>${Z.map(z => jbGauge(jbState(z))).join('')}${warn}</div>`;
}

// ---------- avant la séance : impact estimé + version qui décharge ----------
function jbPrepHtml(sess) {
  if (!jbOn() || !sess || !sess.items || !sess.items.length) return '';
  const P = jbSessLoad({ ...sess, id: 'prev' }, true), top = Object.entries(P.tot).sort((a, b) => b[1] - a[1]).slice(0, 3); if (!top.length) return '';
  const R = top.map(([z, p]) => ({ z, p, st: jbState(z, p) })), main = R[0], marge = main.st.pct < 60 ? 'Il te restera une bonne marge.' : main.st.pct < 85 ? 'Il te restera une petite marge.' : main.st.pct <= 100 ? 'Tu seras presque au budget.' : 'Tu dépasseras le budget de la semaine.';
  const hot = R.filter(r => r.st.pct >= 85 || r.st.k === 'douleur' || (jbStatus(r.z) !== 'normale' && r.st.pct >= 60)).map(r => r.z);
  const sw = hot.length && !(sess.jbDone || []).includes(hot[0]) ? jbUnload(sess, hot[0]) : null;
  return `<h3 class="sec">🦴 Tes articulations</h3><div class="card"><div class="small" style="line-height:1.5">Cette séance chargera surtout ${JB_NOM_MIN[main.z]} (+${main.p} points). ${marge}</div>
    ${R.map(r => `<div class="row small" style="justify-content:space-between;margin-top:6px"><span>${JB_NOM[r.z]}</span><span style="color:${r.st.col}">+${r.p} → ${r.st.pct} % ${r.st.ic}</span></div>`).join('')}
    ${P.non.length ? `<div class="mu tiny" style="margin-top:6px">Charge non estimée : ${esc(P.non.join(', '))}.</div>` : ''}
    ${sw && sw.ch.length ? `<button class="btn w" style="margin-top:10px" onclick="jbUseUnload('${hot[0]}')">Version qui décharge ${JB_NOM_MIN[hot[0]]}</button><div class="mu tiny" style="margin-top:6px">Ce qui change : ${esc(sw.ch.join(' · '))}. ${sw.gain}</div>` : ''}
    <div class="mu tiny" style="margin-top:6px">Indicateur pour répartir l’effort, pas un avis médical. Tu peux démarrer la séance telle quelle.</div></div>`;
}
// remplace les exercices qui chargent beaucoup la zone par une variante qui la décharge
function jbUnload(sess, z) {
  const ch = [], s2 = JSON.parse(JSON.stringify(sess)), before = jbSessLoad({ ...sess, id: 'p0' }, true).tot[z] || 0, used = new Set(s2.items.map(it => it.mv));
  s2.items = s2.items.map(it => { const f = jbFiche(it.mv); if (it.soin || !f || (f.z[z] || 0) < 2) return it;
    const alt = jbAltFor(it.mv, z, used); if (!alt) return it; used.add(alt.id); ch.push(`${mvName(it)} → ${alt.n}`); return { ...it, mv: alt.id, n: undefined }; });
  const after = jbSessLoad({ ...s2, id: 'p1' }, true).tot[z] || 0;
  return { s: s2, ch, gain: ch.length ? `${JB_NOM[z]} : ${before} → ${after} points, même durée environ.` : '' };
}
function jbAltFor(mv, z, used) {
  const cur = (jbFiche(mv) || { z: {} }).z[z] || 0, src = mvById(mv) || {};
  const ok = m => m && m.id !== mv && !(used && used.has(m.id)) && !m.reh && matOk(m) && !(typeof mvRisk === 'function' && mvRisk(m.id)) && ((jbFiche(m.id) || { z: { [z]: 9 } }).z[z] || 0) < cur;
  const A = (typeof altsFor === 'function' ? altsFor(mv, 60) : []).filter(ok); if (A.length) return A.find(x => (x.niv || 1) <= (src.niv || 1)) || A[0];
  const same = LIB.filter(m => m.s === src.s && ok(m) && (m.pk || []).some(k => (src.pk || []).includes(k))).sort((a, b) => (a.niv || 1) - (b.niv || 1))[0]; if (same) return same;
  return jbAltsSans(z, 4).find(ok) || null;
}
function jbUseUnload(z) { if (typeof PREP === 'undefined' || !PREP) return; const r = jbUnload(PREP.sess, z); PREP.sess = r.s; (PREP.sess.jbSwap = PREP.sess.jbSwap || []).push(...r.ch); (PREP.sess.jbDone = PREP.sess.jbDone || []).push(z); prepSheet(PREP.sess, PREP.opt); toast(`✓ Version qui décharge ${JB_NOM_MIN[z]}`); }

// ---------- pendant la séance : zone la plus chargée par l'exercice en cours ----------
function jbLivePill(it) {
  if (!jbOn()) return ''; const r = jbItemLoad(it, null, true); const Z = jbZonesSuivies(), top = Object.entries(r.zones).filter(([z]) => Z.includes(z) || jbStatus(z) !== 'normale').sort((a, b) => b[1] - a[1])[0];
  if (!top) return ''; const st = jbState(top[0]);
  return `<span class="pill" style="border-color:${st.col}" title="Zone la plus chargée par cet exercice">🦴 ${JB_NOM[top[0]]} +${top[1]} · ${st.ic}</span>`;
}

// ---------- fin de séance et détail d'une séance : charges consommées, correction ----------
function jbFinishHtml() {
  if (!jbOn() || typeof L === 'undefined' || !L || !L.items) return '';
  const P = jbSessLoad({ sport: L.sport, items: L.items, id: 'live' }), top = Object.entries(P.tot).sort((a, b) => b[1] - a[1]); if (!top.length) return '';
  return `<div class="card" style="margin-top:10px"><b>🦴 Tes articulations sur cette séance</b>${top.slice(0, 4).map(([z, p]) => { const st = jbState(z, p); return `<div class="row small" style="justify-content:space-between;margin-top:6px"><span>${JB_NOM[z]} +${p}</span><span style="color:${st.col}">${st.pct} % du budget ${st.ic}</span></div>`; }).join('')}
    <div class="mu tiny" style="margin-top:6px">Calculé sur ce que tu as vraiment fait. Tu pourras corriger depuis l’historique si ça ne correspond pas à ton ressenti.</div></div>`;
}
function jbSessHtml(s) {
  if (!jbOn()) return ''; const P = jbSessLoad(s), Z = Object.entries(P.tot).sort((a, b) => b[1] - a[1]); if (!Z.length && !P.non.length) return '';
  return `<h3 class="sec">🦴 Charge sur tes articulations</h3><div class="card">${P.det.map(d => `<div class="small" style="margin-top:4px"><b>${esc(d.nom)}</b>${d.n ? `, ${d.n} série${d.n > 1 ? 's' : ''}` : ''} : ${Object.entries(d.zones).sort((a, b) => b[1] - a[1]).map(([z, p]) => `${JB_NOM_MIN[z].replace(/^les |^le /, '')} +${p}`).join(', ')}${d.src === 'auto' ? ' <span class="mu">(estimé d’après les muscles)</span>' : d.est ? ' <span class="mu">(estimé : durée et effort)</span>' : ''}</div>`).join('')}
    ${P.non.length ? `<div class="mu tiny" style="margin-top:6px">Charge non estimée : ${esc(P.non.join(', '))}.</div>` : ''}
    ${Z.length ? `<div class="mu small" style="margin-top:10px">Ça ne correspond pas à ton ressenti ? Corrige :</div>${Z.map(([z, p]) => { const f = P.corr[z]; return `<div class="row" style="justify-content:space-between;margin-top:6px;gap:6px"><span class="small" style="flex:1">${JB_NOM[z]} : <b>${p}</b>${f ? ` <span class="mu tiny">(corrigé ×${String(f).replace('.', ',')})</span>` : ''}</span><button class="btn sm ghost" onclick="jbCorr('${s.id}','${z}',.7)">Moins</button><button class="btn sm ghost" onclick="jbCorr('${s.id}','${z}',1.3)">Plus</button>${f ? `<button class="btn sm ghost" onclick="jbCorr('${s.id}','${z}',1)" aria-label="Annuler la correction">↺</button>` : ''}</div>`; }).join('')}` : ''}</div>`;
}
function jbCorr(id, z, f) {
  S.jb = S.jb || {}; S.jb.corr = S.jb.corr || {}; const c = S.jb.corr[id] = S.jb.corr[id] || {};
  if (f === 1) delete c[z]; else c[z] = Math.round((c[z] || 1) * f * 100) / 100; if (!Object.keys(c).length) delete S.jb.corr[id];
  (S.jb.log = S.jb.log || []).push({ t: Date.now(), z, corr: id, f }); save(); toast(f === 1 ? 'Correction annulée' : `✓ ${JB_NOM[z]} : charge ${f < 1 ? 'baissée' : 'augmentée'} pour cette séance`); openSession(id);
}

// ---------- Progrès : 4 semaines par zone, tendances ----------
function jbProgressCard() {
  if (!jbOn()) return ''; const Z = jbZonesSuivies();
  if (!Z.length) return (S.sessions || []).length >= 3 ? `<button class="li" style="margin-top:8px" onclick="jbOverview()"><span class="em">🦴</span><span class="t"><b>Budget articulaire</b><small>Vois comment tes articulations encaissent ta semaine</small></span>${ic('right')}</button>` : '';
  return `<div class="card" onclick="jbOverview()" role="button"><div class="row" style="justify-content:space-between"><b>🦴 Budget articulaire · 4 semaines</b>${ic('right')}</div>${Z.map(z => { const W = jbWeeks(z), tr = jbTrend(z, W);
    return `<div style="margin-top:10px"><div class="row small" style="justify-content:space-between"><b>${JB_NOM[z]}</b><span class="mu tiny">${W.map(w => w.pct + ' %').join(' · ')}</span></div><div class="jb-wk">${W.map((w, i) => `<span title="Semaine ${i - 3 || 'en cours'}"><i style="height:${Math.min(100, w.pct)}%;background:${w.pct > 100 ? '#f87171' : w.pct >= 85 ? '#fb923c' : '#2dd4bf'}"></i>${w.pain ? '<em>🩹</em>' : ''}</span>`).join('')}</div>${tr ? `<div class="mu tiny">${tr}</div>` : ''}</div>`; }).join('')}</div>`;
}
function jbTrend(z, W) {
  const a = (W[0].pct + W[1].pct) / 2, b = (W[2].pct + W[3].pct) / 2, pa = W[0].pain + W[1].pain, pb = W[2].pain + W[3].pain, nom = JB_NOM_MIN[z];
  if (!W.some(w => w.L)) return '';
  if (pb < pa) return `Moins de douleurs sur ${nom} ces deux dernières semaines.`;
  if (b < 85 && a > 100) return `${nom[0].toUpperCase() + nom.slice(1)} récupèrent mieux depuis deux semaines : la charge est mieux répartie.`;
  if (b > 100 && a <= 100) return `Charge en hausse sur ${nom} : pense à intercaler des jours plus légers.`;
  return '';
}

// ---------- écrans : vue d'ensemble, détail d'une zone, réglages ----------
function jbOverview() {
  const Z = JB_Z.map(z => jbState(z)).sort((a, b) => b.pct - a.pct), Hs = jbZonesSuivies();
  sheet(`<h2>🦴 Tes articulations</h2><p class="mu small" style="line-height:1.5">Chaque zone a un budget de charge sur 7 jours glissants. Les séances le consomment, et chaque jour 1/7 se recharge. Touche une zone pour le détail.</p>
    ${Z.map(st => `<div class="li jb-li" onclick="jbSheet('${st.z}')" role="button">${jbGauge(st)}${Hs.includes(st.z) ? '<span class="pill" style="margin-left:8px">Accueil</span>' : ''}</div>`).join('')}
    <button class="btn w" style="margin-top:10px" onclick="jbSettings()">⚙️ Réglages du budget articulaire</button>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">${JB_INFO}</p>`);
}
const JB_INFO = 'Indicateur pour organiser ton effort : ce n’est pas une mesure médicale, ni un diagnostic, ni une prédiction de blessure. Les points, budgets et recharges sont des estimations construites à partir de principes connus, pas des valeurs validées par des études ; ils s’ajustent avec tes corrections et tes douleurs signalées. Douleur aiguë ou qui s’aggrave, engourdissement, faiblesse inhabituelle : arrête et consulte un professionnel de santé. Douleur dans la poitrine ou essoufflement anormal : appelle le 15 ou le 112. Les données restent sur ton téléphone.';
function jbSheet(z) {
  const st = jbState(z), now = Date.now(), L0 = (S.sessions || []).map(s => ({ s, age: (now - jbTs(s)) / 864e5, p: jbSessLoad(s).tot[z] || 0 })).filter(x => x.p && x.age >= 0 && x.age < 7).sort((a, b) => a.age - b.age);
  const W = jbWeeks(z), J = S.jb || {}, H = (J.home || []);
  sheet(`<h2>${JB_NOM[z]}</h2>${jbGauge(st, true)}
    <div class="mu small" style="margin-top:6px">Budget : <b>${st.b} points</b> sur 7 jours${J.b && J.b[z] ? ' (réglé par toi)' : ` (${jbStatus(z) === 'sensible' ? 'zone sensible : budget réduit' : 'valeur de départ'})`} · encore en cours : <b>${st.u}</b> · recharge : environ ${Math.round(st.u / 7)} points demain.</div>
    ${jbBudgetWhy(z)}
    <h3 class="sec">Conseils</h3>${jbAdvice(z).map(a => `<div class="card small" style="line-height:1.5">${esc(a.t)}${a.a ? `<div class="grid2" style="margin-top:8px"><button class="btn sm pri" onclick="${a.a[1]}">${a.a[0]}</button>${a.b ? `<button class="btn sm ghost" onclick="${a.b[1]}">${a.b[0]}</button>` : '<span></span>'}</div>` : ''}</div>`).join('')}
    <h3 class="sec">Ce qui a consommé ce budget</h3>${L0.length ? L0.map(x => `<div class="li" onclick="closeSheet();openSession('${x.s.id}')" role="button"><span class="t"><b>${esc(x.s.nom || (SPORTS[x.s.sport] || {}).nom || 'Séance')}</b><small>${fmtDate(x.s.date, { weekday: 'short', day: 'numeric' })} · +${x.p} points, il en reste ${Math.round(x.p * (1 - x.age / 7))} aujourd’hui</small></span>${ic('right')}</div>`).join('') : '<div class="mu small">Aucune charge ces 7 derniers jours.</div>'}
    <h3 class="sec">4 semaines</h3><div class="jb-wk big">${W.map(w => `<span><i style="height:${Math.min(100, w.pct)}%;background:${w.pct > 100 ? '#f87171' : w.pct >= 85 ? '#fb923c' : '#2dd4bf'}"></i><b>${w.pct} %</b>${w.pain ? '<em>🩹</em>' : ''}</span>`).join('')}</div><div class="mu tiny">De la plus ancienne à la semaine en cours. 🩹 = séance notée douloureuse.</div>
    <label class="row tgl" style="margin-top:12px"><span style="flex:1">Afficher sur l’Accueil</span><input type="checkbox" ${H.includes(z) ? 'checked' : ''} onchange="jbHome('${z}',this.checked)"></label>
    <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="painForm()">🩹 Signaler une douleur</button><button class="btn sm" onclick="jbSettings()">⚙️ Réglages</button></div>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">${JB_INFO}</p>`);
}
function jbHome(z, on) {
  S.jb = S.jb || {}; let H = (S.jb.home || []).filter(x => x !== z); if (on) { if (H.length >= 3) { toast('3 zones maximum sur l’Accueil : retire-en une d’abord'); jbSheet(z); return; } H.push(z); } S.jb.home = H; save(); toast(on ? `${JB_NOM[z]} sur l’Accueil` : `${JB_NOM[z]} retiré de l’Accueil`);
}
function jbSettings() {
  const J = S.jb || {}, C = jbCoverage();
  sheet(`<h2>⚙️ Budget articulaire</h2>
    <label class="row tgl"><span style="flex:1">Activer le budget articulaire <small class="mu">(l’historique est gardé si tu le coupes)</small></span><input type="checkbox" ${jbOn() ? 'checked' : ''} onchange="S.jb=S.jb||{};S.jb.off=!this.checked;save();render()"></label>
    <h3 class="sec">Zones sur l’Accueil (3 maximum)</h3><div class="chips" style="flex-wrap:wrap">${JB_Z.map(z => `<button class="chip ${(J.home || []).includes(z) ? 'on' : ''}" onclick="jbHome('${z}',!${(J.home || []).includes(z)});jbSettings()">${JB_NOM[z]}</button>`).join('')}</div>
    <div class="mu tiny" style="margin-top:4px">Sans choix, l’Accueil montre tes zones sensibles ou à surveiller.</div>
    <h3 class="sec">Budgets</h3><div class="mu small" style="line-height:1.5;margin-bottom:6px">Un budget plus haut accepte plus de charge avant les alertes ; plus bas, les variantes qui déchargent arrivent plus tôt. Valeur de départ selon ton profil : 75 points si tu débutes, 90 si tu bouges un peu, 115 si tu t’entraînes régulièrement, 140 si ton entraînement est déjà très poussé ; un peu plus si tu t’entraînes 4 fois ou plus par semaine, un peu moins à partir de 50 ans, réduite pour une zone sensible (−15 à −45 %). Ensuite, le budget suit ce que tes articulations ont l’habitude d’encaisser.</div>
    ${JB_Z.map(z => `<div class="row" style="justify-content:space-between;margin-top:6px;gap:8px"><span class="small" style="flex:1">${JB_NOM[z]}${J.b && J.b[z] ? '' : ' <span class="mu tiny">(départ)</span>'}</span><div class="stepper"><button onclick="jbSetB('${z}',-10)" aria-label="Baisser le budget ${JB_NOM[z]}">−</button><span>${jbBudget(z)}</span><button onclick="jbSetB('${z}',10)" aria-label="Augmenter le budget ${JB_NOM[z]}">+</button></div></div>`).join('')}
    <div class="grid2" style="margin-top:12px"><button class="btn sm ghost" onclick="jbReset()">Revenir aux valeurs de départ</button><button class="btn sm ghost" onclick="jbCovSheet()">Couverture des exercices</button></div><button class="btn sm ghost w" style="margin-top:8px" onclick="jbSources()">Sur quoi c’est basé</button>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">${JB_INFO} Le budget est supprimé avec les données de l’appli.</p>`);
}
function jbSetB(z, d) { S.jb = S.jb || {}; S.jb.b = S.jb.b || {}; const o = jbBudget(z), n = Math.max(30, Math.min(200, o + d)); S.jb.b[z] = n; (S.jb.log = S.jb.log || []).push({ t: Date.now(), z, de: o, a: n, manuel: 1 }); save(); jbSettings(); }
async function jbReset() { if (!(await ask('Revenir aux budgets de départ ?\n\nTes corrections de séances sont gardées.', { ok: 'Réinitialiser' }))) return; S.jb = S.jb || {}; S.jb.b = {}; save(); jbSettings(); toast('Budgets de départ rétablis'); }
function jbCovSheet() {
  const C = jbCoverage(), p = n => Math.round(n / C.total * 100);
  sheet(`<h2>Couverture des exercices</h2><div class="card small" style="line-height:1.7">${C.total} exercices au catalogue<br>✅ Fiche vérifiée : <b>${C.fiche}</b> (${p(C.fiche)} %)<br>🔎 Estimé d’après les muscles travaillés : <b>${C.auto}</b> (${p(C.auto)} %)<br>🧘 Mobilité, étirements (charge négligeable) : <b>${C.mobilite}</b> (${p(C.mobilite)} %)<br>❔ Non estimé : <b>${C.non}</b> (${p(C.non)} %)</div>
    ${C.non ? `<div class="mu small">Un exercice non estimé ne consomme aucun budget (rien n’est inventé)${C.nonL.length ? ' : ' + esc(C.nonL.slice(0, 25).join(', ')) + (C.non > 25 ? '…' : '') : ''}.</div>` : ''}`);
}
function jbSettingsRow() { return `<button class="li" style="margin-top:8px" onclick="jbOverview()"><span class="em">🦴</span><span class="t"><b>Budget articulaire</b><small>${jbOn() ? 'Activé · zones, budgets, réglages' : 'Désactivé'}</small></span>${ic('right')}</button>`; }
function jbSources() {
  sheet(`<h2>Sur quoi c’est basé</h2><div class="small" style="line-height:1.6">
    <p><b>Ce qui s’appuie sur la recherche</b></p>
    <ul style="margin:0 0 10px 18px;padding:0"><li>Les tendons et articulations s’adaptent aux contraintes mécaniques qu’on leur donne, et se fragilisent quand la charge se répète sans récupération suffisante.</li>
    <li>Pour les tendons, l’intensité de la charge compte davantage que le nombre de répétitions, et l’adaptation prend plusieurs mois (plus de 12 semaines).</li></ul>
    <p><b>Ce qui est discuté</b></p>
    <ul style="margin:0 0 10px 18px;padding:0"><li>Comparer ta semaine à tes 4 semaines précédentes vient du « ratio charge aiguë / chronique », très utilisé dans le sport mais contesté par plusieurs chercheurs. Bogatyr s’en sert seulement pour <b>augmenter</b> ton budget si ton corps a l’habitude de plus, jamais pour prédire une blessure.</li></ul>
    <p><b>Ce qui est estimé par Bogatyr</b></p>
    <ul style="margin:0 0 10px 18px;padding:0"><li>Le rôle de chaque articulation dans un exercice (0 à 3), les points, les budgets de départ (75 à 140), la recharge de 1/7 par jour et les ajustements d’âge et de fréquence.</li>
    <li>Ils sont corrigés par tes retours : 2 corrections « Moins » ou « Plus » sur une zone ajustent toutes ses charges, et chaque séance notée douloureuse baisse le budget de 5 % (jusqu’à −20 %).</li></ul>
    <p class="mu tiny">Références : Bohm et coll., méta-analyse sur l’adaptation des tendons humains à la charge (Sports Medicine – Open, 2015) ; Docking et Cook, revue sur l’adaptation des tendons (2019) ; Impellizzeri et coll., critique du ratio charge aiguë / chronique (Sports Medicine, 2021).</p></div>`);
}

// ---------- v17.4 : une seule carte « Charge de la semaine » (globale, muscles, articulations), messages alignés ----------
function chargeData() {
  const L7 = typeof loadStats === 'function' ? loadStats() : {}, O = typeof overload === 'function' ? overload() : [];
  const Zs = jbOn() ? (jbZonesSuivies().length ? jbZonesSuivies() : JB_Z.map(z => jbState(z)).filter(st => st.u > 0).sort((a, b) => b.pct - a.pct).slice(0, 3).map(st => st.z)) : [];
  const J = Zs.map(z => jbState(z)), r = L7.ratio != null && L7.hist ? L7.ratio : null;
  const g = r == null ? { t: 'Pas encore assez d’historique pour comparer ta semaine (3 semaines nécessaires).', k: 0 } : r > 1.5 ? { t: `Ta semaine est nettement plus chargée que ton habitude (+${Math.round((r - 1) * 100)} %).`, k: 2 } : r > 1.3 ? { t: `Ta semaine est plus chargée que ton habitude (+${Math.round((r - 1) * 100)} %).`, k: 1 } : r < .8 ? { t: 'Semaine plus calme que d’habitude.', k: 0 } : { t: 'Ta semaine est dans tes habitudes.', k: 0 };
  const lvl = Math.max(g.k, O.length ? 2 : 0, ...J.map(st => st.k === 'depasse' || st.k === 'douleur' ? 2 : st.k === 'presque' ? 1 : 0));
  const why = [O.length ? `${O.map(o => ZN[o.k]).join(', ')} : beaucoup plus de séries que d’habitude` : '', ...J.filter(st => st.k !== 'dispo' && st.k !== 'repartir').map(st => `${JB_NOM[st.z]} : ${st.txt}`), g.k ? 'semaine plus chargée que ton habitude' : ''].filter(Boolean);
  return { L7, O, J, g, lvl, why, verdict: [['✅', 'Charge équilibrée', '#2dd4bf'], ['↔️', 'Pense à répartir', '#f5c451'], ['⚠️', 'Semaine chargée : allège', '#fb923c']][lvl] };
}
function chargeCard() {
  const D = chargeData(); if (!D.J.length && !D.O.length && D.g.k === 0 && D.L7.ratio == null) return '';
  return `<div class="card" onclick="chargeSheet()" role="button" aria-label="Charge de la semaine : détail"><div class="row" style="justify-content:space-between"><b>⚖️ Charge de la semaine</b><span class="small hc" style="--hc:${D.verdict[2]}">${D.verdict[0]} ${D.verdict[1]}</span></div>
    <div class="mu small" style="margin-top:4px;line-height:1.45">${D.why.length ? esc(D.why.slice(0, 2).join(' · ')) : esc(D.g.t)}</div>${D.J.map(st => jbGauge(st)).join('')}<div class="mu tiny" style="margin-top:6px">Touche pour le détail : global, muscles, articulations.</div></div>`;
}
function chargeSheet() {
  const D = chargeData();
  sheet(`<h2>⚖️ Charge de la semaine</h2><div class="card"><b style="color:${D.verdict[2]}">${D.verdict[0]} ${D.verdict[1]}</b>${D.why.length ? `<ul class="va-ul">${D.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
    <h3 class="sec">Global</h3><div class="card small" style="line-height:1.5">${esc(D.g.t)}<div class="mu tiny" style="margin-top:4px">Repère de variation (ta semaine comparée à tes 4 précédentes), pas une prédiction de blessure : cette méthode est discutée par les chercheurs.</div></div>
    <h3 class="sec">Muscles</h3><div class="card small" style="line-height:1.5">${D.O.length ? D.O.map(o => `<div><b>${ZN[o.k]}</b> : ${o.v} séries cette semaine contre ${o.a} en moyenne (+${o.pc} %)</div>`).join('') + '<div class="mu tiny" style="margin-top:4px">Augmenter de plus de 30 % d’un coup expose aux tendinites et aux douleurs : garde ce volume ou allège la prochaine séance pour ce muscle.</div>' : 'Nombre de séries par muscle dans tes habitudes.'}</div>
    <h3 class="sec">Articulations</h3>${jbOn() ? (typeof jbProgressCard === 'function' ? jbProgressCard() : '') || D.J.map(st => jbGauge(st)).join('') || '<div class="mu small">Pas de charge ces 7 derniers jours.</div>' : '<div class="mu small">Budget articulaire désactivé.</div>'}
    <div class="grid2" style="margin-top:10px"><button class="btn sm" onclick="jbOverview()">🦴 Toutes les articulations</button><button class="btn sm" onclick="readinessSheet()">Ma forme du jour</button></div>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Les trois repères sont des estimations pour t’aider à répartir l’effort. <a onclick="jbSources()">Sur quoi c’est basé</a></p>`);
}
// ---------- v17.4 : douleurs reliées — fin de séance → mode douleur → budget ----------
function jbFinishPainHtml() {
  if (typeof L === 'undefined' || !L || !L.items) return '';
  const P = S.pain || {}, tot = jbSessLoad({ sport: L.sport, items: L.items, id: 'live' }).tot, Z = [...new Set([...Object.keys(P).filter(z => P[z].lvl > 0), ...Object.entries(tot).sort((a, b) => b[1] - a[1]).map(x => x[0])])].filter(z => JB_Z.includes(z)).slice(0, 5);
  if (!Z.length) return '';
  return `<div class="card" style="margin-top:10px"><b>🩹 Une douleur pendant la séance ?</b><div class="mu tiny" style="margin:2px 0 6px">Facultatif. Une douleur notée ici met à jour ton mode douleur et ton budget articulaire.</div>
    ${Z.map(z => `<label class="row" style="justify-content:space-between;margin-top:6px"><span class="small">${JB_NOM[z]}</span><select class="in fiPz" data-z="${z}" style="width:auto;margin:0;padding:6px 10px">${Array.from({ length: 11 }, (_, v) => `<option value="${v}" ${(P[z] ? P[z].lvl : 0) === v ? 'selected' : ''}>${v ? v + '/10' : 'aucune'}</option>`).join('')}</select></label>`).join('')}</div>`;
}
function jbFinishPainSave(s) {
  const sel = $$('.fiPz'); if (!sel.length) return; const P = S.pain || {}, pz = {};
  sel.forEach(e => { const z = e.dataset.z, v = +e.value; if (v > 0) { pz[z] = v; P[z] = { lvl: v, since: P[z] && P[z].lvl > 0 ? P[z].since : today() }; } else if (P[z] && P[z].lvl > 0 && P[z].since === today()) delete P[z]; });
  S.pain = P; if (Object.keys(pz).length) { s.painZ = pz; if (s.pain == null) s.pain = Math.max(...Object.values(pz)); }
}
