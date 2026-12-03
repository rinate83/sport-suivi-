// =====================================================================
// Bogatyr v5.8 : 70 succès en 6 familles, parcours débutant (mode simplifié, « trop dur ? », lexique),
// programmes Premiers pas, Je cours 30 min, Remise en forme au féminin, Reprise après bébé, suivi du cycle (facultatif)
// =====================================================================

// ---------- programmes doux (poids du corps, faible impact) ----------
const wkSess = (w, list) => list.map((s, i) => ({ ...s, nom: `Sem. ${w + 1} · ${s.nom}`, key: `${w}-${i}`, week: w + 1 }));
PROGRAMS.unshift(
  { id: 'premiers', nom: 'Premiers pas', obj: 'forme', niv: 1, sem: 6, freq: 3, mat: 'aucun', ic: '👟', debut: 1,
    desc: 'Pour démarrer de zéro : 3 séances de 20 à 30 minutes par semaine, sans matériel, sans sauts. Des mouvements simples pour prendre confiance, puis on augmente doucement.',
    prog: 'Semaines 1-2 : 2 tours. Semaines 3-4 : 3 tours. Semaines 5-6 : mouvements un peu plus difficiles. Si c’est trop dur, touchez « Trop dur ? » pendant la séance.',
    weeks: Array.from({ length: 6 }, (_, w) => { const t = w < 2 ? 2 : 3, adv = w >= 4; return wkSess(w, [
      { nom: 'Corps entier', sport: 'muscu', items: [I(adv ? 'goblet' : 'squatchaise', t, adv ? 10 : 8 + w, 75), I(adv ? 'pompeincl' : 'pompemur', t, 8 + w, 75), I('pont', t, 10 + w, 60), T('birddog', t, 20 + w * 4, 45), T('gainage', 2, 15 + w * 5, 45)] },
      { nom: 'Marche active', sport: 'marche', dist: 2 + w * .4, blocks: [B('Échauffement', '5 min de marche tranquille'), B('Marche active', `${15 + w * 3} min à allure soutenue : vous pouvez parler, mais pas chanter`), B('Retour au calme', '5 min lent + étirement des mollets')] },
      { nom: 'Gainage et mobilité', sport: 'muscu', items: [T('chatvache', 2, 40, 15), T('deadbug', t, 20 + w * 4, 45), I('glutepont1', t, 6 + w, 45), T('gainlat', 2, 12 + w * 3, 30), T('worlds', 2, 40, 15)] }]); }) },
  { id: 'courir30', nom: 'Je cours 30 min en 8 semaines', obj: 'endurance', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🏃‍♀️', debut: 1,
    desc: 'Du canapé à 30 minutes de course sans s’arrêter, en alternant course très lente et marche. Guidage vocal possible : le téléphone vous dit quand courir et quand marcher.',
    prog: 'Courez lentement, au point de pouvoir parler. Si une semaine est trop dure, refaites-la : il n’y a aucune course contre la montre.',
    weeks: [[1, 2, 8], [2, 2, 6], [3, 2, 5], [5, 2, 4], [8, 2, 3], [12, 2, 2], [20, 2, 1], [30, 0, 1]].map(([c, m, k], w) => wkSess(w, [0, 1, 2].map(j => ({ nom: k > 1 ? `${k} × (${c} min course + ${m} min marche)` : `${c} min de course${w === 7 && j === 2 ? ' 🎉' : ''}`, sport: 'course', gw: [c, m, k], dist: Math.round((c * k * 0.13 + m * k * .09) * 10) / 10,
      blocks: [B('Échauffement', '5 min de marche rapide'), B('Corps de séance', k > 1 ? `${k} fois : ${c} min de course très lente puis ${m} min de marche` : `${c} min de course très lente, sans vous arrêter`), B('Retour au calme', '5 min de marche + étirements des mollets et des cuisses')] })))) },
  { id: 'feminin', nom: 'Remise en forme au féminin', obj: 'forme', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🌸', debut: 1,
    desc: 'Tonifier fessiers, jambes, ventre et haut du corps, améliorer la posture et le souffle. Sans sauts (doux pour les articulations et le périnée), à la maison, 30 minutes.',
    prog: 'On ajoute 2 répétitions toutes les 2 semaines, puis une 3e série. Pour les femmes, le haut du corps progresse aussi vite que les jambes : ne le négligez pas !',
    weeks: Array.from({ length: 8 }, (_, w) => { const t = w < 3 ? 2 : 3, r = 10 + Math.floor(w / 2) * 2; return wkSess(w, [
      { nom: 'Fessiers et jambes', sport: 'muscu', items: [I(w < 4 ? 'squatchaise' : 'goblet', t, r, 60), I('pont', t, r + 4, 45), I('kickbackfess', t, r, 45), I('fentes', t, Math.round(r * .7), 60), T('chaise', 2, 20 + w * 4, 45)] },
      { nom: 'Haut du corps et posture', sport: 'muscu', items: [I(w < 4 ? 'pompemur' : 'pompeincl', t, r, 60), I('dipschaise', t, Math.round(r * .7), 60), T('superman', t, 20 + w * 3, 30), T('birddog', t, 30, 30), T('epaulesmob', 1, 60, 15)] },
      { nom: 'Ventre, souffle et marche', sport: 'muscu', items: [T('diaphragme', 1, 90, 15), T('deadbug', t, 25 + w * 3, 30), T('gainlat', t, 15 + w * 3, 30), T('gainage', t, 20 + w * 5, 30), T('active', 1, 900 + w * 120, 0)] }]); }) },
  { id: 'postpartum', nom: 'Reprise après bébé', obj: 'forme', niv: 1, sem: 8, freq: 3, mat: 'aucun', ic: '🤱', debut: 1,
    desc: 'Reprise progressive après l’accouchement : respiration, sangle abdominale profonde, fessiers, posture, marche. Sans crunchs, sans sauts, sans charges lourdes. À commencer après la visite post-natale et la rééducation du périnée.',
    prog: 'Semaines 1-4 : reconnexion (souffle, gainage doux, marche). Semaines 5-8 : renforcement léger. La course et les sauts attendent l’accord du professionnel de santé (souvent pas avant 3 à 4 mois).',
    weeks: Array.from({ length: 8 }, (_, w) => { const t = w < 4 ? 2 : 3; return wkSess(w, [
      { nom: w < 4 ? 'Souffle et reconnexion' : 'Renforcement doux', sport: 'muscu', items: (w < 4 ? [T('diaphragme', 2, 90, 20), T('chatvache', 2, 40, 15), I('pont', t, 8 + w, 45), T('birddog', t, 20, 30), T('deadbug', t, 15 + w * 3, 30)] : [T('diaphragme', 1, 60, 15), I('squatchaise', t, 10, 60), I('glutepont1', t, 8, 45), I('pompemur', t, 10, 60), T('deadbug', t, 30, 30), I('clam', t, 12, 30)]) },
      { nom: 'Marche (avec ou sans poussette)', sport: 'marche', dist: 1.5 + w * .4, blocks: [B('Marche', `${20 + w * 3} min à allure confortable ; ventre engagé doucement à l’expiration`), B('Étirements', 'Chat-vache, ouverture de poitrine (on porte bébé souvent vers l’avant)')] },
      { nom: 'Posture et dos', sport: 'muscu', items: [T('thoracique', 2, 40, 15), T('superman', t, 15 + w * 2, 30), T('epaulesmob', 1, 60, 10), T('pecsetir', 2, 30, 10), T('enfant', 1, 60, 0)] }]); }) }
);
// courir / marcher guidé à la voix (programme débutant)
function guideWalkRun(c, m, k) { const g = { id: 'wr', n: `${k} × ${c} min course${m ? ' / ' + m + ' min marche' : ''}`, ic: '🏃‍♀️', sp: 'course', w: c * 60, r: m * 60, k, wu: 300, cd: 300 }; GUIDES.push(g); guideStart('wr'); GUIDES.pop(); }

// ---------- point de départ (accueil des nouveaux) ----------
const STARTS = { debut: ['🌱', 'Je débute ou je reprends après longtemps'], peu: ['🙂', 'Je bouge un peu (1 fois par semaine environ)'], regulier: ['💪', 'Je m’entraîne régulièrement'], athlete: ['🏆', 'Je suis très entraîné(e) / athlète'] };
function startCard() {
  if (S.profile.start || S.sessions.length >= 3) return '';
  return `<div class="card" style="border-color:rgba(var(--acR),.45)"><b>👋 Bienvenue ! D’où partez-vous ?</b><div class="mu small" style="margin:4px 0 8px">Pour vous proposer le bon point de départ, sans vous brusquer.</div>${Object.entries(STARTS).map(([k, [e, l]]) => `<button class="li" onclick="startChoose('${k}')"><span class="em">${e}</span><span class="t"><b>${l}</b></span>${ic('right')}</button>`).join('')}</div>`;
}
function startChoose(k) {
  S.profile.start = k; S.easy = k === 'debut' || k === 'peu'; save();
  if (k === 'athlete' || k === 'regulier') { render(); return toast(k === 'athlete' ? '🏆 Faites le test de capacités : les barèmes vont jusqu’au niveau Élite.' : '💪 Faites le test de capacités pour des charges et un programme adaptés.', 4500); }
  const f = S.profile.sexe === 'f';
  sheet(`<h2>🌱 On démarre en douceur</h2><p class="small" style="line-height:1.5">Le <b>mode débutant</b> est activé : écrans simplifiés, explications des mots du sport, bouton « Trop dur ? » pour une version plus facile, repos plus longs. Vous pourrez le couper dans le Profil.</p>
    <div class="tip">💡 Le plus important au début : la régularité. 3 petites séances par semaine valent mieux qu’une grosse séance qui vous dégoûte. Les courbatures des premiers jours sont normales et passent vite.</div>
    <h3 class="sec">Choisissez votre programme</h3>${['premiers', f ? 'feminin' : null, 'courir30', f ? 'postpartum' : null].filter(Boolean).map(id => { const p = PROGRAMS.find(x => x.id === id); return `<button class="li" onclick="closeSheet();openProg('${id}')"><span class="em" style="font-size:24px">${p.ic}</span><span class="t"><b>${esc(p.nom)}</b><small>${p.sem} semaines · ${p.freq} séances / sem.</small></span>${ic('right')}</button>`; }).join('')}
    ${f ? '' : `<button class="li" onclick="closeSheet();openProg('feminin')"><span class="em" style="font-size:24px">🌸</span><span class="t"><b>Remise en forme au féminin</b><small>8 semaines · 3 séances / sem.</small></span>${ic('right')}</button>`}
    <p class="mu tiny" style="margin-top:10px">Reprise après une grossesse, une blessure ou avec un problème de santé : demandez d’abord l’avis de votre médecin.</p>`);
}
// parcours des premières semaines (mode débutant)
function beginnerCard() {
  if (!S.easy) return ''; const n = S.sessions.length; if (n >= 12) return '';
  const steps = [['Choisir un programme', !!S.prog], ['Faire sa 1re séance', n >= 1], ['3 séances dans la même semaine', weekStats(0).n >= 3 || weeksOk() >= 1], ['Remplir sa forme du jour', Object.keys(S.ready || {}).length > 0], ['Noter son poids ou une photo', (S.body || []).length > 0], ['10 séances', n >= 10]];
  const d = steps.filter(s => s[1]).length;
  return `<div class="card"><div class="row" style="justify-content:space-between"><b>🌱 Mon parcours débutant</b><span class="mu tiny">${d}/${steps.length}</span></div><div class="pbar" style="margin:8px 0"><i style="width:${Math.round(d / steps.length * 100)}%"></i></div>
    ${steps.map(([l, ok]) => `<div class="small" style="padding:3px 0;${ok ? 'color:var(--ac2)' : ''}">${ok ? '✅' : '⬜'} ${l}</div>`).join('')}<p class="mu tiny" style="margin:6px 0 0">${['Chaque champion a commencé par une première séance.', 'Bravo pour ce premier pas ! Le plus dur est fait.', 'Vous êtes lancé(e) : visez 3 séances cette semaine.', 'La régularité paie : vos progrès arrivent vite au début.'][Math.min(3, Math.floor(n / 3))]}</p></div>`;
}
// plus facile : échelon précédent de la progression, sinon une alternative de niveau plus bas
function easierOf(mv) {
  for (const L0 of LADDERS) { const i = L0.indexOf(mv); if (i > 0) return L0[i - 1]; }
  const m = mvById(mv), harder = x => LADDERS.some(L0 => L0.includes(mv) && L0.indexOf(x.id) > L0.indexOf(mv));
  return (altsFor(mv, 12).find(x => !harder(x) && (x.niv || 1) < (m.niv || 1)) || {}).id || null;
}
function tooHard(i) {
  const it = L.items[i], e = easierOf(it.mv);
  if (it.sets.some(z => +z.kg)) { it.sets.forEach(z => { if (!z.done && +z.kg) z.kg = Math.max(0, Math.round(z.kg * .85 / 2.5) * 2.5); }); renderLive(); return toast('😮‍💨 Charge baissée de 15 % : c’est très bien d’ajuster.'); }
  if (e) { const n = newItem(e); n.sets = it.sets.map((z, k) => z.done ? z : { ...(n.sets[k] || n.sets[0]) }); L.items[i] = n; renderLive(); return toast(`😮‍💨 Version plus facile : ${mvName(n)}. Aucune honte, c’est comme ça qu’on progresse.`, 4000); }
  it.sets.forEach(z => { if (!z.done) { if (z.reps) z.reps = Math.max(3, Math.round(z.reps * .7)); if (z.sec) z.sec = Math.max(10, Math.round(z.sec * .7)); } }); renderLive(); toast('😮‍💨 Moins de répétitions pour les séries suivantes.');
}
const LEXIQUE = [['Série', 'Un groupe de répétitions faites d’affilée, par exemple 10 squats. Puis on se repose.'], ['Répétition (rép.)', 'Un mouvement complet : descendre puis remonter = 1 répétition.'], ['Repos', 'La pause entre deux séries. L’appli la chronomètre et vous prévient.'],
  ['Gainage', 'Tenir une position (planche) en serrant le ventre, sans bouger.'], ['Échauffement', '5 minutes pour préparer le cœur et les articulations : moins de blessures, plus de force.'], ['Ressenti (RPE)', 'Note de 1 à 10 de la difficulté : 5 = moyen, 8 = dur, 10 = impossible de faire plus.'],
  ['Superset', 'Deux exercices enchaînés sans repos, puis repos. Pour gagner du temps (plus tard !).'], ['Charge / kg', 'Le poids soulevé. Au poids du corps, on laisse vide.'], ['Endurance fondamentale', 'Courir ou pédaler assez lentement pour pouvoir parler : c’est la base de tout progrès en cardio.'], ['Courbatures', 'Petites douleurs musculaires 1 à 3 jours après l’effort : normales au début, elles diminuent vite.']];
function lexiqueSheet() { sheet(`<h2>❓ Les mots du sport</h2>${LEXIQUE.map(([m, d]) => `<div class="kpi" style="margin-top:8px"><b>${m}</b><div class="mu small" style="margin-top:3px">${d}</div></div>`).join('')}`); }

// ---------- suivi du cycle (facultatif, reste sur le téléphone) ----------
function cyclePhase() {
  const C = S.cycle; if (!C || !C.start) return null; const len = clamp(+C.len || 28, 21, 40), d = ((Math.floor((Date.now() - parseD(C.start).getTime()) / 864e5) % len) + len) % len + 1;
  const ph = d <= 5 ? ['🩸', 'Règles', 'Écoutez-vous : séance plus douce si douleurs ou fatigue. Bouger soulage souvent les crampes ; hydratez-vous.'] : d <= 13 ? ['🌱', 'Phase folliculaire', 'Énergie en hausse : bon moment pour les séances intenses et les records.']
    : d <= 16 ? ['✨', 'Ovulation', 'Force au plus haut, mais ligaments plus souples : échauffement soigné, attention aux changements de direction.'] : ['🌙', 'Phase lutéale', 'Fatigue et chaleur possibles en fin de cycle : privilégiez endurance modérée et techniques, buvez davantage.'];
  return { d, len, e: ph[0], n: ph[1], tip: ph[2] };
}
function cycleHtml() { const c = cyclePhase(); return c ? `<div class="tip" style="margin-top:10px">${c.e} <b>${c.n}</b> (jour ${c.d}/${c.len}) : ${c.tip}</div>` : ''; }
function cycleSheet() {
  const C = S.cycle || {};
  sheet(`<h2>🌸 Suivi du cycle</h2><p class="mu small" style="line-height:1.5">Facultatif. Indiquez le 1er jour de vos dernières règles : l’appli affiche la phase du cycle et un conseil d’entraînement dans « Forme du jour ». Ces informations restent uniquement sur votre téléphone.</p>
    <div class="grid2"><label class="f">1er jour des dernières règles<input class="in" type="date" id="cyS" value="${C.start || ''}"></label><label class="f">Durée du cycle (jours)<input class="in" type="number" id="cyL" value="${C.len || 28}"></label></div>
    <button class="btn pri w" onclick="S.cycle={start:$('#cyS').value,len:+$('#cyL').value||28};save();closeSheet();render();toast('🌸 Enregistré')">${ic('check')}Enregistrer</button>${S.cycle ? `<button class="btn ghost w" style="margin-top:8px" onclick="delete S.cycle;save();closeSheet();render()">Désactiver et effacer</button>` : ''}`);
}

// ---------- succès : 70, en familles ----------
const sessHour = s => s.ts ? new Date(s.ts).getHours() : null;
const tonnage = () => S.sessions.reduce((a, s) => a + volKg(s), 0);
const bestKg = mv => Math.max(0, ...S.sessions.flatMap(s => (s.items || []).filter(i => i.mv === mv).flatMap(i => i.sets.filter(z => z.done).map(z => +z.kg || 0))));
const bestReps = (re, w) => Math.max(0, ...S.sessions.flatMap(s => (s.items || []).filter(i => re.test(i.mv)).flatMap(i => i.sets.filter(z => z.done).map(z => w === 's' ? +z.sec || 0 : +z.reps || 0))));
const maxDist = sp => Math.max(0, ...S.sessions.filter(s => s.sport === sp).map(distKm));
const nbSport = (...k) => S.sessions.filter(s => k.includes(s.sport)).length;
const nbProgDebut = () => (S.progDone || []).filter(id => ['premiers', 'courir30', 'feminin', 'postpartum'].includes(id)).length;
function comeback() { const D = [...new Set(S.sessions.map(s => s.date))].sort(); for (let i = 1; i < D.length; i++) if ((parseD(D[i]) - parseD(D[i - 1])) / 864e5 >= 14) return 1; return 0; }
const BADGE_CAT = { premiers: '🌱 Premiers pas', regul: '📆 Régularité', force: '🏋️ Force', endu: '🏃 Endurance', decouv: '🧭 Découverte', bien: '🧘 Bien-être' };
const BADGE_OF = { first: 'premiers', s10: 'regul', s50: 'regul', s100: 'regul', st3: 'regul', st7: 'regul', w4: 'regul', w12: 'regul', km50: 'endu', km500: 'endu', h10: 'regul', h100: 'regul', pr1: 'force', pr10: 'force', test2: 'decouv', multi: 'decouv', prog: 'decouv', ready: 'bien' };
const BADGES2 = [
  // premiers pas
  ['b_3', '🌟', 'Bon début', '3 séances', () => [S.sessions.length, 3], 'premiers'], ['b_week', '📅', 'Première semaine', '3 séances en une semaine', () => [Math.max(weekStats(0).n, ...[1, 2, 3, 4].map(k => weekStats(-k).n)), 3], 'premiers'],
  ['b_20min', '⏱', '20 minutes', 'Une séance de 20 min ou plus', () => [Math.max(0, ...S.sessions.map(s => +s.dur || 0)), 20], 'premiers'], ['b_month', '🗓️', 'Premier mois', '4 semaines avec au moins une séance', () => [[0, 1, 2, 3].filter(k => weekStats(-k).n).length, 4], 'premiers'],
  ['b_test', '🧪', 'Je me connais', 'Faire le test de capacités', () => [S.tests.length, 1], 'premiers'], ['b_body', '⚖️', 'Point de départ', 'Noter son poids ou une photo', () => [(S.body || []).length, 1], 'premiers'],
  ['b_run5', '👟', 'Je cours !', 'Courir 5 min d’affilée (programme ou séance)', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'course').map(s => +s.dur || 0)) >= 5 ? 1 : 0, 1], 'premiers'],
  ['b_run30', '🏃‍♀️', '30 minutes de course', 'Une course de 30 min', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'course').map(s => +s.dur || 0)), 30], 'premiers'],
  ['b_debprog', '🎓', 'Diplômé(e)', 'Terminer un programme débutant', () => [nbProgDebut(), 1], 'premiers'], ['b_comeback', '🔁', 'Retour gagnant', 'Reprendre après 2 semaines de pause', () => [comeback(), 1], 'premiers'],
  // régularité
  ['b_25', '🎯', 'Habitué(e)', '25 séances', () => [S.sessions.length, 25], 'regul'], ['b_250', '🦾', 'Machine', '250 séances', () => [S.sessions.length, 250], 'regul'], ['b_500', '👑', 'Monument', '500 séances', () => [S.sessions.length, 500], 'regul'],
  ['b_st14', '🌋', 'Deux semaines non-stop', '14 jours d’affilée', () => [streak(), 14], 'regul'], ['b_st30', '💎', 'Un mois non-stop', '30 jours d’affilée', () => [streak(), 30], 'regul'],
  ['b_w26', '🏔️', 'Six mois solides', '26 semaines d’objectif tenues', () => [weeksOk(), 26], 'regul'], ['b_w52', '🌞', 'Une année entière', '52 semaines d’objectif tenues', () => [weeksOk(), 52], 'regul'],
  ['b_morning', '🌅', 'Lève-tôt', '5 séances avant 8 h', () => [S.sessions.filter(s => sessHour(s) != null && sessHour(s) < 8).length, 5], 'regul'], ['b_night', '🌙', 'Oiseau de nuit', '5 séances après 21 h', () => [S.sessions.filter(s => sessHour(s) >= 21).length, 5], 'regul'],
  ['b_weekend', '🛋️', 'Pas de week-end', '10 séances le samedi ou le dimanche', () => [S.sessions.filter(s => [0, 6].includes(parseD(s.date).getDay())).length, 10], 'regul'], ['b_h500', '⏰', 'Cinq cents heures', '500 h d’entraînement', () => [Math.floor(totalMin() / 60), 500], 'regul'],
  ['b_chal', '🏁', 'Défi du mois', 'Réussir un défi du mois', () => { const c = monthChallenge(); return [c.cur >= c.target ? 1 : (S.chalDone || 0), 1]; }, 'regul'],
  // force
  ['b_t1', '🧱', 'Une tonne', '1 000 kg soulevés au total', () => [Math.floor(tonnage()), 1000], 'force'], ['b_t10', '🚚', 'Dix tonnes', '10 000 kg au total', () => [Math.floor(tonnage()), 10000], 'force'], ['b_t100', '🏗️', 'Cent tonnes', '100 000 kg au total', () => [Math.floor(tonnage()), 100000], 'force'],
  ['b_pr50', '🎖️', 'Collectionneur', '50 records battus', () => [prCount(), 50], 'force'], ['b_bwsq', '🦵', 'Squat au poids du corps', 'Squat barre à votre poids', () => [Math.floor(bestKg('squat')), Math.max(40, Math.round(bodyKg() || 70))], 'force'],
  ['b_bwdc', '🛡️', 'Développé au poids du corps', 'Développé couché à votre poids', () => [Math.floor(bestKg('dc')), Math.max(30, Math.round(bodyKg() || 70))], 'force'], ['b_2bw', '🐂', 'Deux fois mon poids', 'Soulevé de terre à 2 × votre poids', () => [Math.floor(bestKg('sdt')), Math.round(2 * (bodyKg() || 70))], 'force'],
  ['b_trac1', '🧗', 'Première traction', '1 traction complète', () => [bestReps(/^trac(?!assist|scap)/), 1], 'force'], ['b_trac10', '🦍', 'Dix tractions', '10 tractions d’affilée', () => [bestReps(/^trac(?!assist|scap)/), 10], 'force'], ['b_trac20', '🦅', 'Vingt tractions', '20 tractions d’affilée', () => [bestReps(/^trac(?!assist|scap)/), 20], 'force'],
  ['b_pomp1', '✋', 'Première pompe', 'Une pompe au sol', () => [bestReps(/^pompe$/), 1], 'force'], ['b_pomp20', '🤜', 'Vingt pompes', '20 pompes d’affilée', () => [bestReps(/^pompe$/), 20], 'force'], ['b_pomp50', '💥', 'Cinquante pompes', '50 pompes d’affilée', () => [bestReps(/^pompe$/), 50], 'force'],
  ['b_plank2', '🪵', 'Planche de bois', 'Gainage 2 min', () => [bestReps(/^gainage$/, 's'), 120], 'force'], ['b_plank5', '🗿', 'Statue', 'Gainage 5 min', () => [bestReps(/^gainage$/, 's'), 300], 'force'], ['b_elite', '🏆', 'Élite', 'Niveau Élite au test', () => [S.tests.some(t => t.level === 4) ? 1 : 0, 1], 'force'],
  // endurance
  ['b_5k', '🥉', '5 km', 'Courir 5 km', () => [maxDist('course') >= 5 ? 1 : 0, 1], 'endu'], ['b_10k', '🥈', '10 km', 'Courir 10 km', () => [maxDist('course') >= 10 ? 1 : 0, 1], 'endu'], ['b_semi', '🥇', 'Semi-marathon', 'Courir 21,1 km', () => [maxDist('course') >= 21 ? 1 : 0, 1], 'endu'],
  ['b_mara', '🏅', 'Marathonien(ne)', 'Courir 42,2 km', () => [maxDist('course') >= 42 ? 1 : 0, 1], 'endu'], ['b_v50', '🚲', 'Cinquante bornes', 'Sortie vélo de 50 km', () => [maxDist('velo') >= 50 ? 1 : 0, 1], 'endu'], ['b_v100', '🚴', 'Centurion', 'Sortie vélo de 100 km', () => [maxDist('velo') >= 100 ? 1 : 0, 1], 'endu'],
  ['b_km1000', '🌎', 'Mille kilomètres', '1 000 km au total', () => [Math.floor(totalKm()), 1000], 'endu'], ['b_swim1', '🏊', 'Poisson', 'Nager 1 km', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'natation').map(s => +s.dist || 0)) >= 1000 ? 1 : 0, 1], 'endu'],
  ['b_hike', '🥾', 'Randonneur', 'Marche ou rando de 2 h', () => [Math.max(0, ...S.sessions.filter(s => s.sport === 'marche').map(s => +s.dur || 0)), 120], 'endu'], ['b_dplus', '⛰️', 'Grimpeur', '1 000 m de D+ en une sortie', () => [Math.max(0, ...S.sessions.map(s => +s.deniv || 0)), 1000], 'endu'],
  ['b_vma15', '⚡', 'Fusée', 'VMA de 15 km/h', () => [Math.floor(perf().vma || vmaFromRuns()), 15], 'endu'], ['b_guide', '🎧', 'Coaché(e) à la voix', '5 séances de cardio guidé', () => [S.sessions.filter(s => /\(guidé\)/.test(s.nom || '')).length, 5], 'endu'],
  // découverte
  ['b_5sp', '🎪', 'Touche-à-tout', '5 sports différents', () => [new Set(S.sessions.map(x => x.sport)).size, 5], 'decouv'], ['b_ex25', '🧩', 'Curieux(se)', '25 exercices différents', () => [new Set(S.sessions.flatMap(s => (s.items || []).map(i => i.mv))).size, 25], 'decouv'],
  ['b_ex100', '📚', 'Encyclopédie', '100 exercices différents', () => [new Set(S.sessions.flatMap(s => (s.items || []).map(i => i.mv))).size, 100], 'decouv'], ['b_ss', '🔗', 'Supersets', 'Faire un superset', () => [S.sessions.some(s => (s.items || []).some(i => i.ss)) ? 1 : 0, 1], 'decouv'],
  ['b_tpl', '✍️', 'Architecte', 'Créer 3 séances types', () => [S.templates.length, 3], 'decouv'], ['b_goal', '🎯', 'Objectif atteint', 'Atteindre un objectif daté', () => [(S.objectifs || []).filter(g => goalForecast(g).done).length, 1], 'decouv'],
  ['b_defi', '🤝', 'Compétiteur', 'Participer à un défi entre amis', () => [(S.defis || []).length, 1], 'decouv'], ['b_duo', '👥', 'Binôme', 'S’entraîner avec un partenaire', () => [Object.keys(S.partners || {}).length, 1], 'decouv'],
  ['b_video', '🎥', 'Réalisateur', 'Filmer une série', () => [(S.videos || []).length, 1], 'decouv'], ['b_custom', '🧬', 'Sur mesure', 'Lancer son programme sur mesure', () => [S.customProg || (S.prog && S.prog.id === 'custom') ? 1 : 0, 1], 'decouv'], ['b_prog3', '📋', 'Trois programmes', 'Terminer 3 programmes', () => [S.progFinished || 0, 3], 'decouv'],
  // bien-être
  ['b_yoga10', '🧘‍♀️', 'Zen', '10 séances de mobilité ou yoga', () => [nbSport('mobilite'), 10], 'bien'], ['b_sleep', '😴', 'Bien dormi', '7 nuits de 7 h ou plus', () => [Object.values(S.sleep || {}).filter(h => h >= 7).length, 7], 'bien'],
  ['b_ready30', '📝', 'À l’écoute de soi', '30 bilans de forme', () => [Object.keys(S.ready || {}).length, 30], 'bien'], ['b_photo3', '📸', 'Transformation', '3 photos de progression', () => [(S.body || []).filter(b => b.photo).length, 3], 'bien'],
  ['b_body10', '📉', 'Suivi régulier', '10 mesures du corps', () => [(S.body || []).length, 10], 'bien'], ['b_walk10', '🚶', 'Marcheur(se)', '10 marches', () => [nbSport('marche'), 10], 'bien'], ['b_backup', '💾', 'Prévoyant(e)', 'Faire une sauvegarde', () => [S.lastBackup ? 1 : 0, 1], 'bien']
];
function addBadges() { if (BADGES.some(b => b[0] === 'b_3')) return; BADGES2.forEach(b => { BADGES.push(b.slice(0, 5)); BADGE_OF[b[0]] = b[5]; }); }
function badgesSectionV2() {
  S.badges = S.badges || []; const open = window.__bcat || 'premiers';
  const counts = Object.keys(BADGE_CAT).map(k => [k, BADGES.filter(b => BADGE_OF[b[0]] === k)]);
  return `<h3 class="sec">Succès <span class="mu tiny" style="font-weight:600">${S.badges.length}/${BADGES.length}</span></h3><div class="card">${challengeLine()}
    <div class="chips hs" style="margin-top:10px">${counts.map(([k, L0]) => `<button class="chip ${open === k ? 'on' : ''}" onclick="window.__bcat='${k}';render()">${BADGE_CAT[k]} ${L0.filter(b => S.badges.includes(b[0])).length}/${L0.length}</button>`).join('')}</div>
    <div class="badges">${(counts.find(c => c[0] === open) || counts[0])[1].map(([id, e, n, d, f]) => { const ok = S.badges.includes(id); let c = 0, t = 1; try { [c, t] = f(); } catch (x) {} return `<div class="bdg ${ok ? 'on' : ''}" title="${esc(d)}"><span>${e}</span><b>${n}</b><small>${ok ? d : esc(d) + ' · ' + Math.min(c, t) + '/' + t}</small>${ok ? '' : `<i class="bp" style="width:${Math.round(Math.min(1, c / t) * 100)}%"></i>`}</div>`; }).join('')}</div></div>`;
}

// ---------- RANGS (comme dans un jeu) : l’expérience (XP) vient de chaque séance, série, record et succès ----------
const RANKS = [
  { n: 'Recrue', xp: 0, ic: '🥾', c: ['#6b7280', '#9ca3af'], q: 'Tout commence ici.' },
  { n: 'Apprenti', xp: 400, ic: '🔨', c: ['#92400e', '#d97706'], q: 'Les bases sont posées.' },
  { n: 'Combattant', xp: 1200, ic: '🗡️', c: ['#64748b', '#e2e8f0'], q: 'La régularité devient une arme.' },
  { n: 'Guerrier', xp: 2600, ic: '🛡️', c: ['#a16207', '#fde047'], q: 'Rien ne vous arrête.' },
  { n: 'Vétéran', xp: 5000, ic: '⚔️', c: ['#047857', '#34d399'], q: 'L’expérience parle pour vous.' },
  { n: 'Champion', xp: 8500, ic: '🏆', c: ['#1d4ed8', '#60a5fa'], q: 'Une référence à la salle.' },
  { n: 'Élite', xp: 13500, ic: '💠', c: ['#6d28d9', '#c084fc'], q: 'Le haut du panier.' },
  { n: 'Maître', xp: 20000, ic: '🔥', c: ['#b91c1c', '#fb7185'], q: 'Discipline de fer.' },
  { n: 'Grand Maître', xp: 29000, ic: '🐉', c: ['#111827', '#f97316'], q: 'Une force rare.' },
  { n: 'Légende', xp: 42000, ic: '👑', c: ['#db2777', '#22d3ee'], q: 'On parlera de vous.' }
];
function xpTotal() {
  let x = 0; S.sessions.forEach(s => { const sets = (s.items || []).reduce((a, it) => a + it.sets.filter(z => z.done).length, 0), pr = (s.items || []).reduce((a, it) => a + it.sets.filter(z => z.pr).length, 0);
    x += 40 + Math.min(120, +s.dur || 0) + sets * 3 + pr * 30 + Math.round(distKm(s) * 4); });
  return x + (S.badges || []).length * 60 + (S.tests || []).length * 80 + (S.progFinished || 0) * 400;
}
function rankOf(xp = xpTotal()) { let i = 0; RANKS.forEach((r, k) => { if (xp >= r.xp) i = k; }); const nx = RANKS[i + 1]; return { i, r: RANKS[i], nx, xp, pct: nx ? (xp - RANKS[i].xp) / (nx.xp - RANKS[i].xp) : 1 }; }
// emblème : bouclier hexagonal dégradé, étoiles selon le rang, reflet animé
function emblem(i, size = 84, anim) {
  const r = RANKS[i], id = 'rg' + i + Math.random().toString(36).slice(2, 6), stars = Math.min(5, Math.ceil((i + 1) / 2));
  return `<svg class="emb ${anim ? 'anim' : ''}" width="${size}" height="${size * 1.12}" viewBox="0 0 100 112" aria-label="Rang ${r.n}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${r.c[1]}"/><stop offset="1" stop-color="${r.c[0]}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><path d="M50 4 92 26v42c0 20-18 34-42 40C26 102 8 88 8 68V26z"/></clipPath></defs>
    ${i >= 7 ? `<path d="M50 0 98 24v44c0 24-22 38-48 44C24 106 2 92 2 68V24z" fill="${r.c[1]}" opacity=".35" class="aura"/>` : ''}
    <path d="M50 4 92 26v42c0 20-18 34-42 40C26 102 8 88 8 68V26z" fill="url(#${id})" stroke="rgba(255,255,255,.7)" stroke-width="2.5"/>
    <path d="M50 14 82 31v35c0 15-13 26-32 31C31 92 18 81 18 66V31z" fill="rgba(0,0,0,.22)" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/>
    <text x="50" y="66" text-anchor="middle" font-size="34">${r.ic}</text>
    <g fill="#fde68a" stroke="#92400e" stroke-width=".6">${Array.from({ length: stars }, (_, k) => { const x = 50 + (k - (stars - 1) / 2) * 11; return `<path transform="translate(${x} 88) scale(.42)" d="M0-10 3 -3 10-3 4 2 6 10 0 5-6 10-4 2-10-3-3-3z"/>`; }).join('')}</g>
    <g clip-path="url(#${id}c)"><rect class="shine" x="-60" y="0" width="40" height="112" fill="url(#${id}s)" transform="skewX(-20)"/></g></svg>`;
}
function rankCard() {
  const R = rankOf();
  return `<div class="card rankc" style="--a:${R.r.c[0]};--b:${R.r.c[1]}" onclick="ranksSheet()">${emblem(R.i, 70)}<div style="flex:1;min-width:0"><div class="mu tiny" style="text-transform:uppercase;letter-spacing:.1em;font-weight:800">Rang ${R.i + 1} / ${RANKS.length}</div><div class="rname">${R.r.n}</div>
    <div class="xpbar"><i style="width:${Math.round(R.pct * 100)}%"></i></div><div class="mu tiny">${R.nx ? `${R.xp.toLocaleString('fr-FR')} XP · encore ${(R.nx.xp - R.xp).toLocaleString('fr-FR')} XP pour ${R.nx.ic} ${R.nx.n}` : `${R.xp.toLocaleString('fr-FR')} XP · rang maximum atteint 👑`}</div></div></div>`;
}
function ranksSheet() {
  const R = rankOf();
  sheet(`<h2>🎖️ Les rangs</h2><p class="mu small">Chaque séance rapporte de l’XP : 40 XP + 1 par minute (jusqu’à 120), 3 par série, 30 par record, 4 par km, 60 par succès, 80 par test, 400 par programme terminé.</p>
    ${RANKS.map((r, k) => `<div class="rrow ${k <= R.i ? 'got' : ''} ${k === R.i ? 'cur' : ''}">${emblem(k, 46)}<div style="flex:1"><b>${r.n}</b><div class="mu tiny">${r.xp.toLocaleString('fr-FR')} XP · ${r.q}</div></div>${k < R.i ? '✅' : k === R.i ? '<span class="pill ok">Actuel</span>' : '🔒'}</div>`).join('')}`);
}
// passage de rang : animation plein écran
function checkRank() {
  const R = rankOf(); if (S.rank == null) { S.rank = R.i; save(); return; }
  if (R.i > S.rank) { S.rank = R.i; save(); setTimeout(() => rankUp(R.i), 1400); }
}
function rankUp(i) {
  const r = RANKS[i], el = document.createElement('div'); el.className = 'rankup'; el.style.setProperty('--a', r.c[0]); el.style.setProperty('--b', r.c[1]);
  el.innerHTML = `<div class="rays"></div><div class="ru-in"><div class="ru-t">NOUVEAU RANG</div>${emblem(i, 170, 1)}<div class="ru-n">${r.n}</div><div class="ru-q">${r.q}</div><button class="btn pri" onclick="this.closest('.rankup').remove()">Continuer</button></div>`;
  document.body.appendChild(el); confetti(160); haptic([40, 60, 40, 60, 80]); beep(660, 120); setTimeout(() => beep(880, 120), 140); setTimeout(() => beep(1175, 260), 280); say(`Nouveau rang : ${r.n} !`);
}
