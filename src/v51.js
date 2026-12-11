// =====================================================================
// Bogatyr v5.1 : test plus juste (préparation 5 s, récupération entre tests, Ruffier guidé, barèmes revus),
// charges / répétitions / repos personnalisés, analyse du repos, choix d’exercices simplifié
// =====================================================================

// ---------- test : récupération avant chaque épreuve ----------
// secondes de récupération conseillées AVANT chaque test (après le précédent) et pourquoi
const TEST_REST = { squats: [120, 'Les pompes ont fait monter le cardio : 2 min pour repartir à froid sur les jambes.'], gainage: [120, 'Les cuisses et le souffle doivent redescendre, sinon le gainage sera écourté.'],
  tractions: [180, 'Les bras et le dos ont travaillé pendant les pompes et le gainage : 3 min pour un vrai maximum.'], souplesse: [60, 'Pas d’effort maximal ici : 1 min suffit, faites-le calmement.'],
  cardio: [180, 'Le cardio doit être reposé : 3 min au moins. Pour le Ruffier, le protocole commence de toute façon par 5 min allongé.'] };
function testRestHTML(t, ti) {
  const r = TEST_REST[t.id]; if (!ti || !r) return '';
  return `<div class="card" style="border-color:rgba(56,189,248,.45);margin-bottom:12px"><b>⏸ Ne pas enchaîner : ${restTxt(r[0])} de récupération</b><div class="mu small" style="margin:4px 0 8px;line-height:1.45">${r[1]} Chaque test est un effort maximal : sans repos, les résultats suivants seraient faussés.</div>
    <div class="row" style="gap:10px"><span class="bigclock" id="tR" style="font-size:30px;margin:0">${mmss(r[0])}</span><button class="btn sm" onclick="testTimer(${r[0]},'tR',1)">${ic('play')}Lancer la récupération</button></div></div>`;
}
// ---------- test : 5 s de préparation avant tout chrono ----------
function testPrep(id, go) {
  const e = $('#' + id); let r = 5; beep(660, 100); say('Préparez-vous');
  if (e) { e.classList.add('prep'); e.textContent = 'Prêt… 5'; }
  TS.t = setInterval(() => { r--; const x = $('#' + id); if (!x) return clearInterval(TS.t);
    if (r > 0) { x.textContent = 'Prêt… ' + r; beep(660, 90); } else { clearInterval(TS.t); x.classList.remove('prep'); say('Partez'); go(); } }, 1000);
}
// ---------- test : Ruffier-Dickson guidé (pouls de repos, 30 squats en 45 s au bip, pouls juste après, pouls à 1 min) ----------
function ruffierGuide() {
  clearInterval(TS.t); const steps = [
    ['Allongez-vous, au calme', 300, 'Respirez normalement. (Touchez « Passer » si vous êtes déjà au repos depuis 5 min.)'],
    ['Comptez votre pouls : P0', 15, 'Deux doigts sur le poignet ou le cou. Comptez les battements jusqu’au bip, puis × 4.', 'r0'],
    ['Debout : 30 squats en 45 s', 45, 'Descendez à chaque bip (1 squat toutes les 1,5 s), cuisses parallèles au sol, bras tendus devant.', 'sq'],
    ['Tout de suite : P1', 15, 'Debout, sans attendre. Comptez jusqu’au bip, puis × 4.', 'r1'],
    ['Allongez-vous', 45, 'Récupérez allongé, le pouls sera repris 1 minute après la fin des squats.'],
    ['Comptez : P2', 15, 'Toujours allongé. Comptez jusqu’au bip, puis × 4.', 'r2']];
  let k = 0;
  const run = () => {
    const [ti, sec, how, tag] = steps[k], box = $('#rgBox'); if (!box) return;
    box.innerHTML = `<div class="mu tiny">Étape ${k + 1} / ${steps.length}</div><b style="font-size:17px">${ti}</b><div class="mu small" style="margin:4px 0">${how}</div><div class="bigclock" id="rgC" style="margin:6px 0">${mmss(sec)}</div>
      <div class="grid2"><button class="btn sm" onclick="clearInterval(TS.t);TS.rgNext()">Passer</button><button class="btn sm ghost" onclick="clearInterval(TS.t);clearInterval(TS.sq);$('#rgBox').innerHTML='';">Arrêter</button></div>`;
    let r = sec; say(ti); beep(880, 160); clearInterval(TS.sq);
    if (tag === 'sq') { let n = 1; TS.sq = setInterval(() => { if (n++ >= 30 || !$('#rgC')) return clearInterval(TS.sq); beep(740, 70); }, 1500); } // 1 squat au bip, toutes les 1,5 s
    TS.t = setInterval(() => {
      r--; const c = $('#rgC'); if (!c) return clearInterval(TS.t); c.textContent = mmss(Math.max(0, r));
      if (r <= 0) { clearInterval(TS.t); beep(990, 400); if (tag && tag[0] === 'r') { const f = $('#' + tag); if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); } toast('Notez les battements comptés × 4 dans ' + tag.toUpperCase().replace('R', 'P'), 3500); } TS.rgNext(); }
    }, 1000);
  };
  TS.rgNext = () => { k++; if (k < steps.length) setTimeout(run, k === 3 ? 0 : 400); else { const b = $('#rgBox'); if (b) b.innerHTML = '<b>✅ Terminé.</b> <span class="mu small">Vérifiez P0, P1 et P2 puis touchez « Suivant ».</span>'; } };
  testPrep('rgStart', run);
}
const RUFFIER_WATCH = `<details class="card" style="margin-top:10px"><summary><b>⌚ Puis-je utiliser ma montre connectée ?</b></summary><div class="mu small" style="line-height:1.55;margin-top:6px">
  <b>Pour P0 (au repos) : oui</b>, la valeur est stable et fiable.<br><b>Pour P1 et P2 : plutôt non.</b> Le capteur optique au poignet a 10 à 20 s de retard et décroche pendant les squats (bras qui bougent). Il affiche souvent un pouls <b>trop bas juste après l’effort</b>, ce qui donne un indice <b>trop bon</b> (« excellent » alors que ce n’est pas le cas).<br>
  Le plus fiable : compter vous-même 15 s (deux doigts sur le poignet ou sur le cou, sous la mâchoire) puis × 4, ou une ceinture cardio pectorale. Si vous gardez la montre, cochez la case ci-dessous : le résultat sera marqué comme moins sûr.</div></details>`;
const RUFFIER_WHAT = `<div class="tip" style="margin-top:10px">💡 <b>Ce que mesure ce test :</b> la vitesse à laquelle votre cœur monte puis redescend après un petit effort. Plus il reste calme et récupère vite, meilleure est votre forme cardio. Il ne remplace pas un test de course (il ne donne ni VMA ni allures), mais il permet de suivre vos progrès à la maison, sans courir. Refaites-le toujours dans les mêmes conditions (même heure, sans café juste avant).</div>`;
// ---------- barèmes : recalcul des tests enregistrés avec les nouveaux repères ----------
function rescoreTests() {
  (S.tests || []).forEach(t => { if (t.v57 || !t.res) return; const r = scoreTest(t.res); Object.assign(t, { scores: r.scores, avg: r.avg, level: r.level, levelTxt: r.levelTxt, info: r.info, warn: r.warn, elite: r.elite, v51: 1, v57: 1 }); });
}
const PCTL = ['', 'moins bien que 8 personnes sur 10 de votre âge', 'dans le tiers inférieur de votre âge', 'dans la moyenne de votre âge', 'mieux que 2 personnes sur 3 de votre âge', 'parmi les 15 % meilleurs de votre âge'];

// ---------- prescription : séries, répétitions, charge et repos adaptés ----------
const RX_OBJ = { force: { r: [4, 6], s: [4, 5], rest: 180, rir: 2, n: 'force' }, muscle: { r: [8, 12], s: [3, 4], rest: 105, rir: 2, n: 'prise de muscle' }, forme: { r: [10, 12], s: [3, 3], rest: 75, rir: 3, n: 'remise en forme' },
  poids: { r: [12, 15], s: [3, 3], rest: 50, rir: 3, n: 'perte de poids' }, endurance: { r: [15, 20], s: [2, 3], rest: 45, rir: 3, n: 'endurance' }, mobilite: { r: [10, 12], s: [2, 3], rest: 60, rir: 3, n: 'mobilité' } };
// 1RM estimé en multiple du poids de corps, débutant / intermédiaire / confirmé (homme ; femme × 0,6 haut du corps, × 0,75 bas)
const RM_BW = { squat: [.8, 1.25, 1.6], squatfront: [.65, 1, 1.3], sdt: [1, 1.5, 1.9], sdtr: [.7, 1.1, 1.4], dc: [.6, .95, 1.25], dcincl: [.5, .8, 1.05], dm: [.4, .6, .8], dmassis: [.4, .6, .8], rowb: [.5, .8, 1.05], hipthrust: [.9, 1.4, 1.9], pontbarre: [.9, 1.4, 1.9],
  goblet: [.25, .4, .55], dih: [.2, .32, .42], dch: [.24, .38, .5], rowh: [.25, .4, .55], curl: [.12, .18, .24], elev: [.05, .08, .11], dmh: [.16, .25, .33], fentes: [.15, .25, .35], presse: [1.5, 2.3, 3], squath: [.2, .32, .45] };
const ISO = /curl|extension|élévation|ecart|écarté|oiseau|mollet|crunch|kickback|pec deck|leg curl|leg extension|shrug|face pull|flexion des poignets|adducteur|abducteur/i;
function isPoly(m) { if (!m || ISO.test(m.n)) return false; return (m.pk || []).some(k => ['quadris', 'ischios', 'fessiers', 'dorsaux', 'milieudos', 'pecs', 'lombaires'].includes(k)) || /développé|squat|soulevé|rowing|traction|dips|fente|presse|tirage|pompe|hip thrust|épaulé|arraché/i.test(m.n); }
const rnd = (v, s) => Math.max(s, Math.round(v / s) * s);
function bwMax(mv) {
  const t = S.tests.at(-1), R = t ? t.res : {}, m = mvById(mv) || {};
  if (/pompe/.test(mv) || /^Pompes/.test(m.n || '')) return maxFor('pompe') * (mv === 'pompe' ? 1 : mv === 'pompemur' ? 2 : /archer|pike|piqu/.test(mv + m.n) ? .4 : .8);
  if (/^trac/.test(mv) || /Tractions/.test(m.n || '')) return maxFor('tractions');
  if (/squat|fente|bulgare/i.test(m.n || '') && !/barre|haltère/i.test(m.mat || '') && R.squats) return R.squats / 2.2;
  if (/dips/i.test(m.n || '')) return Math.max(3, maxFor('pompe') * .5);
  return 0;
}
function prescribe(mv) {
  const m = mvById(mv); if (!m) return null;
  const P = S.profile, t = S.tests.at(-1), lvl = t ? t.level : 1, O = RX_OBJ[P.obj] || RX_OBJ.forme, poly = isPoly(m), fem = P.sexe === 'f';
  const timed = m.t || (/(\d+)\s*s\b/.test(m.dose || '') && !/rép|rep/.test(m.dose || '')), noKg = /^aucun|tapis|mur|chaise|barre fixe|barres parallèles|élastique|mini-bande|sol\b/i.test(m.mat || '');
  let sets = lvl >= 3 ? O.s[1] : lvl === 2 ? Math.round((O.s[0] + O.s[1]) / 2) : O.s[0], reps = poly ? O.r[0] + (lvl === 1 ? 2 : 0) : O.r[1] + 2, rest = poly ? O.rest : Math.max(45, Math.round(O.rest * .6 / 15) * 15), kg = '', src = '', sec = null;
  if (m.cat === 'etir') return { sets: 2, sec: 30, rest: 20, why: `2 × 30 s, sans forcer, repos 20 s : étirement en fin de séance.` };
  if (m.t === 600 || m.cat === 'cardio') return { sets: 1, sec: 600, rest: 0, why: `10 min à allure facile (vous pouvez parler).` };
  if (timed) {
    const g = t && t.res.gainage ? t.res.gainage : 30; sec = Math.max(15, Math.min(90, Math.round(g * (lvl === 1 ? .45 : .55) / 5) * 5)); sets = Math.min(sets, 3); rest = Math.max(30, Math.round(sec * .8 / 15) * 15);
    return { sets, sec, rest, why: `${sets} × ${sec} s (≈ la moitié de votre gainage au test${t && t.res.gainage ? ' : ' + t.res.gainage + ' s' : ''}), repos ${restTxt(rest)}.` };
  }
  if (noKg) {
    const mx = bwMax(mv);
    if (mx) { const f = { force: .8, muscle: .7, forme: .6, poids: .6, endurance: .65, mobilite: .5 }[P.obj] || .6; reps = Math.max(1, Math.round(mx * f)); src = ` (${Math.round(f * 100)} % de votre maximum estimé : ${Math.round(mx)})`; }
    if (mx && mx < 3 && /trac/i.test(mv)) return { sets: 4, reps: 1, rest: 120, why: 'Maximum inférieur à 3 tractions : 4 × 1 traction (ou négatives de 5 s), repos 2 min. Le programme « Objectif tractions » est fait pour vous.' };
  } else {
    // charge : d’abord votre historique, sinon une estimation selon le poids de corps et le niveau
    let best = 0; S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (z.done && +z.kg && +z.reps && z.w !== 'E') best = Math.max(best, e1rm(+z.kg, +z.reps)); }); })); if (typeof tmodE1 === 'function') best = Math.max(best, tmodE1(mv));
    const bw = bodyKg(), up = (m.pk || []).some(k => ['pecs', 'epaules', 'biceps', 'triceps', 'dorsaux', 'milieudos'].includes(k));
    if (!best && RM_BW[mv] && bw) { best = bw * RM_BW[mv][Math.min(lvl, 3) - 1] * (lvl >= 4 ? 1.2 : 1) * (fem ? (up ? .6 : .75) : 1); src = ' (charge estimée d’après votre poids et votre niveau : faites une 1re série prudente et ajustez)'; }
    else if (best) src = ` (d’après votre meilleure série : 1RM ≈ ${Math.round(best)} kg)`;
    if (best) { const step = /haltère|kettlebell/i.test(m.mat) ? 1 : 2.5; kg = rnd(best / (1 + (reps + O.rir) / 30), step); }
  }
  const pz = S.health && S.health.done ? prudZones().filter(z => mvZones(mv).includes(z)) : []; if (pz.length) { if (kg) kg = rnd(kg * .85, /haltère|kettlebell/i.test(m.mat) ? 1 : 2.5); reps = Math.max(reps, poly ? 8 : 12); src += ` (charge réduite : ${pz.map(z => ZONES[z].toLowerCase()).join(', ')} à ménager)`; }
  if (S.easy) { sets = Math.min(sets, S.sessions.length < 9 ? 2 : 3); rest = Math.max(rest, 75); if (kg) kg = rnd(kg * .9, /haltère|kettlebell/i.test(m.mat) ? 1 : 2.5); }
  const why = `${sets} × ${reps}${kg ? ` à ${String(kg).replace('.', ',')} kg` : ''}, repos ${restTxt(rest)} · ${O.n}, niveau ${NIV[lvl].toLowerCase()}${poly ? ', exercice poly-articulaire' : ', exercice d’isolation'}${src}.${!kg && !noKg ? ` Charge : un poids qui permet ${reps} répétitions en en gardant ${O.rir} « en réserve ».` : ''}`;
  return { sets, reps, kg, rest, why };
}

// ---------- analyse du repos pris ----------
function restAdvice(i, j, taken, planned) {
  if (!L || !L.items[i]) return; const it = L.items[i], m = mvById(it.mv), O = RX_OBJ[S.profile.obj] || RX_OBJ.forme, rx = it.rx0 || planned || O.rest;
  const left = it.sets.filter(z => !z.done).length, exLeft = L.items.slice(i + 1).filter(x => x.sets.some(z => !z.done)).length, total = L.items.reduce((a, x) => a + x.sets.filter(z => !z.done).length, 0);
  if (!total || taken >= rx * .75) return;
  const d = it.sets.filter(z => z.done && z.w !== 'E' && +z.reps), drop = d.length >= 2 && +d[0].reps ? (d[0].reps - d.at(-1).reps) / d[0].reps : 0, trend = d.length >= 2 ? ` (${d[0].reps} → ${d.at(-1).reps} rép.)` : '';
  const ns = nextSet(i, j), nx = ns ? L.items[ns[0]] : null, nm = nx ? mvById(nx.mv) : null, other = nx && ns[0] !== i && nm && m && !(nm.pk || []).some(k => (m.pk || []).includes(k));
  const reste = `Il reste ${left ? left + ' série' + (left > 1 ? 's' : '') + ' de cet exercice' : 'aucune série de cet exercice'}${exLeft ? ` et ${exLeft} exercice${exLeft > 1 ? 's' : ''}` : ''}.`;
  let msg;
  if (other && !left) msg = `✅ Repos court (${taken} s) mais sans souci : le prochain exercice (${mvName(nx)}) fait travailler d’autres muscles. ${reste}`;
  else if (['poids', 'endurance', 'forme'].includes(S.profile.obj) && !(isPoly(m) && +((it.sets[0] || {}).kg) > 0 && drop > .15))
    msg = drop > .2 ? `⚠️ Repos court (${taken} s) : bien pour la dépense, mais vos répétitions chutent${trend}. Prenez 15 à 30 s de plus pour garder des séries de qualité. ${reste}`
      : `✅ Repos court (${taken} s) : c’est bon pour votre objectif ${O.n} (cœur plus sollicité, plus de calories), tant que vos répétitions tiennent${trend}. ${reste}`;
  else msg = `⚠️ Repos court : ${taken} s au lieu d’environ ${restTxt(rx)}. En ${O.n}${isPoly(m) ? ' sur un gros exercice' : ''}, le muscle a besoin de ce temps pour refaire autant de répétitions à la même charge${drop > .1 ? ` : elles baissent déjà${trend}` : ''}. ${reste} Reprenez au moins ${restTxt(Math.round(rx * .8 / 15) * 15)} pour ne pas perdre en qualité.`;
  toast(msg, 7000);
}
function restSkip() { const r = rest; if (!r) return; const taken = Math.max(0, Math.round((Date.now() - r.start) / 1000)); restStop(); if (r.i != null) restAdvice(r.i, r.j, taken, r.tot); }
// repos beaucoup trop long : une remarque, une fois par séance
function restCheckLong(i, j) {
  if (!L || L.longWarn) return; const it = L.items[i], z = it.sets[j], prev = Math.max(0, ...L.items.flatMap(x => x.sets.filter(q => q.done && q.t && q !== z).map(q => q.t))); if (!prev) return;
  const rx = it.rx0 || it.rest || 90, taken = Math.round((Date.now() - prev) / 1000 - workSec(z));
  if (taken > Math.max(240, rx * 2.5)) { L.longWarn = 1; toast(`⏳ Repos long (${restTxt(Math.round(taken / 15) * 15)}) : les muscles refroidissent et la séance s’allonge. Pour votre objectif, ${restTxt(rx)} suffisent ; gardez votre téléphone pour le chrono 😉`, 6000); }
}

// ---------- choix d’exercice rapide (pendant une séance ou à la création) ----------
const QZ = [['all', 'Tout'], ['pecs', 'Pectoraux'], ['dos', 'Dos', ['dorsaux', 'milieudos', 'trapezes']], ['epaules', 'Épaules'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['cuisses', 'Cuisses', ['quadris', 'adducteurs', 'abducteurs']],
  ['post', 'Fessiers & ischios', ['fessiers', 'ischios', 'lombaires']], ['abdos', 'Abdos'], ['mollets', 'Mollets'], ['cardio', 'Cardio', null, m => m.cat === 'cardio' || m.cat === 'plio'], ['etir', 'Étirements', null, m => m.cat === 'etir' || m.s === 'mobilite']];
const ESSENTIELS = ['squat', 'goblet', 'fentes', 'bulgare', 'presse', 'sdt', 'sdtr', 'hipthrust', 'legcurl', 'mollets', 'dc', 'dih', 'pompe', 'dips', 'ecarte', 'tractions', 'tracassist', 'tirage', 'rowb', 'rowh', 'tirhoriz', 'dm', 'dmh', 'elev', 'facepull', 'oiseau',
  'curl', 'marteau', 'triceps', 'barrefront', 'gainage', 'gainlat', 'releve', 'crunch', 'deadbug', 'swing'];
LX.qz = 'all'; LX.more = false; LX.ids = [];
const SYN = { bench: 'developpe couche', dc: 'developpe couche', dev: 'developpe', sdt: 'souleve de terre', deadlift: 'souleve de terre', 'pull up': 'tractions', pullup: 'tractions', traction: 'tractions', row: 'rowing', abdo: 'abdos', abs: 'abdos', biceps: 'curl', press: 'developpe', planche: 'gainage', plank: 'gainage', squats: 'squat', fessier: 'fessiers', jambe: 'jambes', epaule: 'epaules', pec: 'pectoraux', pecs: 'pectoraux' };
Object.assign(SYN, { cable: 'poulie', cables: 'poulie', pullover: 'pull over', unilateral: 'un bras', unilat: 'un bras', haltere: 'haltere', db: 'haltere', kb: 'kettlebell', rdl: 'souleve de terre roumain', ohp: 'developpe militaire', hammer: 'marteau', lat: 'tirage', pulldown: 'pull down' });
const lxN = t => norm(t || '').replace(/[-‐–’'().,/«»]/g, ' ').replace(/\s+/g, ' ');
// Recherche en anglais : la requête est aussi traduite en français (expressions puis mots), et l’exercice est trouvé si l’une des deux versions correspond.
const EN_PHR = [['bench press', 'developpe couche'], ['incline press', 'developpe incline'], ['overhead press', 'developpe militaire'], ['military press', 'developpe militaire'], ['shoulder press', 'developpe epaules'],
  ['leg press', 'presse'], ['leg extension', 'leg extension'], ['leg curl', 'leg curl'], ['hip thrust', 'hip thrust'], ['glute bridge', 'pont fessier'], ['wall sit', 'chaise au mur'], ['farmer walk', 'fermier'], ['farmers walk', 'fermier'], ['farmer carry', 'fermier'],
  ['jump rope', 'corde a sauter'], ['skipping rope', 'corde a sauter'], ['battle rope', 'cordes ondulatoires'], ['rope climb', 'montee de corde'], ['calf raise', 'mollets'], ['lateral raise', 'elevations laterales'], ['side raise', 'elevations laterales'], ['front raise', 'elevations frontales'],
  ['rear delt', 'oiseau'], ['reverse fly', 'oiseau'], ['chest fly', 'ecarte'], ['lat pulldown', 'tirage vertical'], ['pull down', 'tirage vertical'], ['pulldown', 'tirage vertical'], ['seated row', 'tirage horizontal'], ['cable row', 'tirage horizontal'],
  ['chin up', 'tractions supination'], ['chinup', 'tractions supination'], ['pull up', 'tractions'], ['pullup', 'tractions'], ['push up', 'pompes'], ['pushup', 'pompes'], ['press up', 'pompes'], ['sit up', 'abdos'], ['situp', 'abdos'],
  ['mountain climber', 'mountain climbers'], ['jumping jack', 'jumping jacks'], ['side plank', 'gainage lateral'], ['good morning', 'good morning'], ['split squat', 'fente'], ['bulgarian', 'bulgare'], ['step up', 'step up'], ['box jump', 'box jump'],
  ['skull crusher', 'barre au front'], ['tricep extension', 'extension triceps'], ['triceps extension', 'extension triceps'], ['hammer curl', 'curl marteau'], ['romanian deadlift', 'souleve de terre roumain'], ['stiff leg', 'jambes tendues'], ['deadlift', 'souleve de terre'], ['rdl', 'souleve de terre roumain'],
  ['half push', 'demi pompes'], ['knee push', 'pompes genoux'], ['world greatest stretch', 'meilleur etirement'], ['dead bug', 'dead bug'], ['bird dog', 'bird dog']];
const EN_W = { push: 'pompes', pushups: 'pompes', lunge: 'fente', lunges: 'fentes', plank: 'gainage', row: 'rowing', rows: 'rowing', squat: 'squat', curl: 'curl', dip: 'dips', dips: 'dips', crunch: 'crunch', burpee: 'burpees', swing: 'swing', shrug: 'shrug', shrugs: 'shrug',
  stretch: 'etirement', stretching: 'etirement', hamstring: 'ischios', hamstrings: 'ischios', quad: 'quadriceps', quads: 'quadriceps', glute: 'fessier', glutes: 'fessiers', calf: 'mollets', calves: 'mollets', chest: 'pectoraux', back: 'dos', shoulder: 'epaules', shoulders: 'epaules',
  arm: 'bras', arms: 'bras', leg: 'jambe', legs: 'jambes', abs: 'abdos', core: 'gainage', neck: 'cou', wrist: 'poignet', hip: 'hanche', knee: 'genoux', knees: 'genoux', ankle: 'cheville', half: 'demi', partial: 'partielles', single: 'un', one: 'un', side: 'lateral', lateral: 'lateral',
  front: 'avant', reverse: 'inverse', incline: 'incline', decline: 'decline', close: 'serree', wide: 'large', narrow: 'serree', grip: 'prise', seated: 'assis', standing: 'debout', lying: 'allonge', weighted: 'leste', assisted: 'assistees', negative: 'negatives',
  dumbbell: 'haltere', dumbbells: 'halteres', barbell: 'barre', cable: 'poulie', machine: 'machine', band: 'elastique', kettlebell: 'kettlebell', bodyweight: 'poids du corps', bench: 'banc', box: 'box', rope: 'corde', wall: 'mur', floor: 'sol',
  jump: 'saut', jumps: 'sauts', walk: 'marche', walking: 'marchees', run: 'course', sprint: 'sprint', hold: 'isometrique', isometric: 'isometrique', raise: 'elevation', raises: 'elevations', extension: 'extension', press: 'developpe', fly: 'ecarte', flyes: 'ecarte', pull: 'tirage', carry: 'portage', climb: 'montee', bridge: 'pont', thrust: 'thrust', clean: 'epaule', snatch: 'arrache', jerk: 'jete' };
function libQueries(q) {
  const STOP = ['a', 'au', 'aux', 'la', 'le', 'les', 'de', 'du', 'des', 'l', 'd', 'avec', 'en', 'sur', 'the', 'with', 'on', 'of', 'and', 'to'];
  const base = lxN(q).split(' ').filter(Boolean).map(x => SYN[x] || x).join(' ').split(' ').filter(x => x && !STOP.includes(x));
  let t = ' ' + lxN(q).replace(/-/g, ' ') + ' ';
  EN_PHR.forEach(([en, fr]) => { t = t.replace(new RegExp(' ' + en.replace(/ /g, ' ?') + 's? ', 'g'), ' ' + fr + ' '); });
  const fr = t.trim().split(' ').filter(Boolean).map(x => EN_W[x] || SYN[x] || x).join(' ').split(' ').filter(x => x && !STOP.includes(x));
  return fr.join(' ') !== base.join(' ') ? [base, fr] : [base];
}
function libSearch(q, base) {
  const QS = libQueries(q), all = QS[0];
  const has = (t, x) => t.includes(x) || (x.length > 4 && /[sx]$/.test(x) && t.includes(x.slice(0, -1)));
  return base.map(m => { const n = lxN(m.n), o = lxN((m.en || '') + ' ' + (m.al || '') + ' ' + m.mu + ' ' + m.mat + ' ' + m.g); const W = QS.find(L => L.every(x => has(n, x) || has(o, x))); if (!W) return null;
    const sc = (n.startsWith(W[0]) ? 4 : 0) + (W.every(x => n.includes(x)) ? 3 : 0) + (m.ext ? 0 : 2) + (ESSENTIELS.includes(m.id) ? 2 : 0) + (lastPerf(m.id) ? 2 : 0); return [sc, m]; })
    .filter(Boolean).sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).map(x => x[1]);
}
function recentMv() { const seen = []; [...S.sessions].sort((a, b) => b.date.localeCompare(a.date)).forEach(s => (s.items || []).forEach(it => { if (!seen.includes(it.mv) && mvById(it.mv)) seen.push(it.mv); })); return seen.slice(0, 10); }
function quickInner() {
  const base = libBase(), z = QZ.find(x => x[0] === LX.qz) || QZ[0];
  let h = `<div class="chips hs" style="margin-top:8px">${QZ.map(([k, l]) => `<button class="chip ${LX.qz === k ? 'on' : ''}" onclick="LX.qz='${k}';LX.more=false;libRefresh()">${l}</button>`).join('')}</div>`;
  const row = m => libRow(m).replace('</button>', LX.ids.includes(m.id) ? '<span class="pill ok" style="margin-left:4px">✓</span></button>' : '</button>');
  if (z[0] === 'all') {
    const R = recentMv().map(mvById).filter(m => m && base.includes(m)), E = ESSENTIELS.map(mvById).filter(m => m && base.includes(m) && !R.includes(m));
    if (R.length) h += `<h3 class="sec">🕘 Vos exercices habituels</h3>${R.map(row).join('')}`;
    h += `<h3 class="sec">⭐ Les essentiels</h3>${E.map(row).join('')}<p class="mu tiny" style="text-align:center;margin-top:10px">Choisissez un muscle ci-dessus ou cherchez par nom (ex. « dev couché », « traction », « fessiers ») parmi ${LIB.length} exercices.</p>`;
    return h;
  }
  const keys = z[2] || [z[0]], f = z[3] || (m => (m.pk || []).some(k => keys.includes(k))), R = base.filter(f).sort((a, b) => (ESSENTIELS.includes(b.id) - ESSENTIELS.includes(a.id)) || (a.ext || 0) - (b.ext || 0) || a.niv - b.niv || a.n.localeCompare(b.n, 'fr'));
  const shown = LX.more ? R : R.slice(0, 20);
  return h + `<div class="mu small" style="margin:10px 4px 6px">${R.length} exercices · les plus courants d’abord</div>${shown.map(row).join('')}${R.length > shown.length ? `<button class="btn w" style="margin-top:8px" onclick="LX.more=true;libRefresh()">Voir les ${R.length - shown.length} autres</button>` : ''}`;
}

// ---------- écran toujours allumé (séance, test, ou toute l’appli) ----------
// 1) API Wake Lock (Safari 16.4+, Chrome) ; 2) sur iPhone, en plus, une mini-vidéo muette en boucle :
// l’API est inopérante dans les applis ajoutées à l’écran d’accueil avant iOS 18.4.
const AW = { lock: null, vid: null, want: false }, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function awakeOn() { if (S.noAwake) return; AW.want = true; awakeApply(); }
function awakeOff() { AW.want = !!S.awakeAll && !S.noAwake; if (AW.want) return; try { AW.lock && AW.lock.release(); } catch (e) {} AW.lock = null; if (AW.vid) AW.vid.pause(); }
async function awakeApply() {
  if (!AW.want || document.visibilityState !== 'visible') return;
  if ('wakeLock' in navigator && !AW.lock) { try { AW.lock = await navigator.wakeLock.request('screen'); AW.lock.addEventListener('release', () => { AW.lock = null; }); } catch (e) { AW.lock = null; } }
  if (IOS || !('wakeLock' in navigator)) {
    if (!AW.vid) { const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.muted = true; v.loop = true; v.src = 'data:video/mp4;base64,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YV9tZT0xIHRyZWxsaXM9MCA4eDhkY3Q9MCBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0wIHRocmVhZHM9MSBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0yNTAga2V5aW50X21pbj0xIHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9MTAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4yMACAAAAAD2WIhAXzn///D0UAAVefgAEYIAcBGCAHARggBwEYIAcBGCAHARggBwEYIAcBGCAHAAAABkGaIBfOdQEYIAcBGCAHARggBwEYIAcBGCAHARggBwEYIAcBGCAH'; v.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;pointer-events:none;z-index:-1'; document.body.appendChild(v); AW.vid = v; }
    if (AW.vid.paused) AW.vid.play().catch(() => {});
  }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { AW.lock = null; awakeApply(); } });
// la vidéo ne peut démarrer qu’après un toucher : on réessaie au prochain geste si besoin
['touchend', 'click'].forEach(ev => document.addEventListener(ev, () => { if (AW.want && ((!AW.lock && 'wakeLock' in navigator) || (AW.vid && AW.vid.paused))) awakeApply(); }, { passive: true, capture: true }));
