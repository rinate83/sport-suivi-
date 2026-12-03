// ===================== v7.5 — Tests complémentaires (force, cardio, mobilité, explosivité) + profil par qualité =====================
// Le test de base (25 min) ne change pas. Ces modules sont facultatifs, courts, et se font quand on veut.
// Résultats : S.tmods = [{ id, date, k: 'force'|'cardio'|'mob'|'saut', t?, res, sc }]
const TM_AGE = () => Math.max(0, ((+S.profile.age || 30) - 30) / 10);
const bandHi = (v, th) => th.reduce((s, t) => v >= t ? s + 1 : s, 1), bandLo = (v, th) => th.reduce((s, t) => v <= t ? s + 1 : s, 1);
const tmList = k => (S.tmods || []).filter(m => m.k === k);
const tmLast = (k, t) => (S.tmods || []).filter(m => m.k === k && (!t || m.t === t)).at(-1);
const TMOD = {
  force: { ic: '🏋️', n: 'Force en salle', d: '≈ 20 min', why: 'Estime votre record (1RM) sans aller au maximum : les charges de vos programmes sont justes dès la 1re séance.' },
  cardio: { ic: '❤️', n: 'Cardio au choix', d: '10 à 25 min', why: 'Course, rameur, vélo ou natation : calcule vos allures (et votre VMA) pour le fractionné guidé.' },
  mob: { ic: '🧘', n: 'Mobilité & équilibre', d: '≈ 5 min', why: 'Squat profond, épaules, chevilles, équilibre : repère les zones qui exposent aux blessures.' },
  saut: { ic: '🦘', n: 'Explosivité', d: '≈ 5 min', why: 'Saut en longueur sans élan : mesure la puissance des jambes.' }
};
const TMQ = { force: 'Force', cardio: 'Cardio', mobilite: 'Mobilité', explo: 'Explosivité', gainage: 'Gainage' };
const SC_WORD = ['', 'Insuffisant', 'Faible', 'Moyen', 'Bon', 'Très bon'];

// ---------- profil par qualité ----------
function qualProfile(t) {
  t = t || S.tests.at(-1); const sc = t ? t.scores || {} : {}, Q = {}, td = t ? t.date : '';
  const put = (q, s, src, date) => { if (s && (!Q[q] || (date || '') >= (Q[q].date || ''))) Q[q] = { s: Math.max(1, Math.min(5, Math.round(s))), src, date }; };
  const fb = [sc.force_haut, sc.force_bas].filter(Boolean); if (fb.length) put('force', fb.reduce((a, b) => a + b, 0) / fb.length, 'test de base', td);
  put('cardio', sc.cardio, 'test de base', td); put('mobilite', sc.souplesse, 'test de base', td); put('gainage', sc.gainage, 'test de base', td);
  const f = tmLast('force'); if (f) put('force', f.sc, 'test de force', f.date);
  const c = tmLast('cardio'); if (c) put('cardio', c.sc, CARDIO_T[c.t].n, c.date);
  const m = tmLast('mob'); if (m) put('mobilite', m.sc, 'test de mobilité', m.date);
  const s = tmLast('saut'); if (s) put('explo', s.sc, 'saut en longueur', s.date);
  return Q;
}
const qLevelOf = s => s <= 2 ? 1 : s === 3 ? 2 : 3;
function progQLvl(p, lvl, t) {
  const Q = qualProfile(t), pick = q => Q[q] ? qLevelOf(Q[q].s) : null;
  const v = ['force', 'muscle'].includes(p.obj) ? pick('force') : p.obj === 'endurance' ? pick('cardio') : p.obj === 'mobilite' ? pick('mobilite') : null;
  return v || lvl;
}
function qualCard(t) {
  const Q = qualProfile(t), K = Object.keys(TMQ).filter(k => Q[k]); if (!K.length) return '';
  return `<div class="card"><b>📊 Mon profil par qualité</b><p class="mu tiny" style="margin:4px 0 8px">Un niveau pour chaque qualité : vos programmes s’adaptent à celle qu’ils travaillent.</p>${K.map(k => `<div class="score"><span>${TMQ[k]}</span><div class="pbar"><i style="width:${Q[k].s * 20}%"></i></div><b style="width:104px;text-align:right;font-size:12px">${NIV[qLevelOf(Q[k].s)]}</b></div><div class="mu tiny" style="margin:2px 0 10px">${SC_WORD[Q[k].s]} · ${esc(Q[k].src)}${Q[k].date ? ' · ' + fmtDate(Q[k].date, { day: 'numeric', month: 'short' }) : ''}</div>`).join('')}</div>`;
}

// ---------- accueil des modules ----------
function tmodDueK() { return Object.keys(TMOD).filter(k => { const l = tmLast(k); return l && daysSince(l.date) >= 56; }); }
function tmodSuggest() {
  const P = S.profile, mat = P.mat || [], o = [];
  if (mat.includes('salle') || mat.includes('halteres') || ['force', 'muscle'].includes(P.obj)) o.push('force');
  o.push('cardio', 'mob'); if (P.obj === 'sport' || (+P.age || 30) < 50) o.push('saut'); return o;
}
function tmodHub() {
  const sug = tmodSuggest(), due = tmodDueK();
  sheet(`<h2>🔬 Tests complémentaires</h2><p class="mu small" style="line-height:1.5">Facultatifs et courts, à faire quand vous voulez (pas le même jour qu’une grosse séance). À refaire toutes les 8 semaines pour mesurer vos progrès.</p>
    ${Object.entries(TMOD).map(([k, m]) => { const l = tmLast(k); return `<button class="li" onclick="tmodStart('${k}')"><span class="em" style="font-size:26px">${m.ic}</span><span class="t"><b>${m.n}${sug.includes(k) && !l ? ' <span class="pill ok" style="font-size:10px">conseillé</span>' : ''}${due.includes(k) ? ' <span class="pill warn" style="font-size:10px">à refaire</span>' : ''}</b><small>${m.d} · ${l ? 'dernier : ' + esc(tmSummary(l)) : esc(m.why)}</small></span>${ic('right')}</button>`; }).join('')}
    ${qualCard()}`);
}
function tmodInvite() {
  return `<div class="card" style="border-color:rgba(129,140,248,.45)"><b>🔬 Aller plus loin (facultatif)</b><p class="mu small" style="line-height:1.5;margin:6px 0 10px">Le test de base suffit pour démarrer. Si vous êtes déjà sportif, des tests courts affinent votre niveau <b>qualité par qualité</b> : charges de départ en salle, allures cardio, mobilité.</p><button class="btn w" onclick="saveTest(true);tmodHub()">Voir les tests complémentaires</button></div>`;
}
function tmodSection() {
  const L = (S.tmods || []).slice().reverse();
  return `${qualCard()}<button class="btn w" style="margin:4px 0 10px" onclick="tmodHub()">🔬 Tests complémentaires (force, cardio, mobilité, saut)</button>${L.length ? L.slice(0, 8).map(m => `<button class="li" onclick="tmodShow('${m.id}')"><span class="em">${TMOD[m.k].ic}</span><span class="t"><b>${esc(tmSummary(m))}</b><small>${TMOD[m.k].n} · ${fmtDate(m.date, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span>${ic('right')}</button>`).join('') : ''}`;
}
function tmodStart(k) { ({ force: tmForce, cardio: tmCardio, mob: tmMob, saut: tmSaut })[k](); }
function tmSave(o) {
  S.tmods = S.tmods || []; o.id = uid(); o.date = today(); S.tmods.push(o); save(); try { syncSoon(true); } catch (e) {}
  confetti(70); tmodShow(o.id, true);
}
function tmSummary(m) {
  if (m.k === 'force') return Object.entries(m.res).map(([mv, x]) => `${(TM_LIFT_N[mv] || mvName({ mv }))} ${Math.round(x.e1)} kg`).join(' · ');
  if (m.k === 'cardio') { const T = CARDIO_T[m.t]; return `${T.n} : ${T.fmt(m.res.v)}`; }
  if (m.k === 'mob') return `Mobilité ${m.res.pts}/8`;
  return `Saut ${m.res.cm} cm`;
}
// petit minuteur / chrono partagé par les modules
let TMT = null;
function tmTimer(sec, id) {
  clearInterval(TMT); let r = sec; beep(880, 150); const el = () => $('#' + id); haptic(20);
  TMT = setInterval(() => { r--; const e = el(); if (!e) return clearInterval(TMT); e.textContent = mmss(Math.max(0, r)); if (r <= 3 && r > 0) beep(660, 100); if (r <= 0) { clearInterval(TMT); beep(990, 600); haptic([80, 60, 80]); } }, 1000);
}
function tmWatch(id, out) {
  if (TMT && TMT.w) { clearInterval(TMT); const s = Math.round((Date.now() - TMT.t0) / 1000); TMT = null; beep(990, 300); const o = $('#' + out); if (o) o.value = s; return; }
  clearInterval(TMT); beep(880, 150); const t0 = Date.now(); TMT = setInterval(() => { const e = $('#' + id); if (!e) return clearInterval(TMT); e.textContent = mmss((Date.now() - t0) / 1000); }, 250); TMT.w = 1; TMT.t0 = t0;
}

// ---------- 1. Force ----------
const TM_LIFTS = { salle: [['squat', 'Squat barre'], ['dc', 'Développé couché'], ['sdt', 'Soulevé de terre'], ['dm', 'Développé militaire']], halteres: [['goblet', 'Squat goblet'], ['dch', 'Développé couché haltères'], ['rowh', 'Rowing haltère']] };
const TM_LIFT_N = { squat: 'Squat', dc: 'Couché', sdt: 'Terre', dm: 'Militaire', goblet: 'Goblet', dch: 'Couché halt.', rowh: 'Rowing' };
let TMF = 'salle';
function tmForce(eq) {
  const mat = S.profile.mat || []; if (eq) TMF = eq; else TMF = mat.includes('salle') || !mat.includes('halteres') ? 'salle' : 'halteres';
  const bw = bodyKg ? bodyKg() : +S.profile.poids;
  sheet(`<h2>🏋️ Test de force</h2>
    <div class="seg" style="margin:8px 0"><button class="${TMF === 'salle' ? 'on' : ''}" onclick="tmForce('salle')">Barre (salle)</button><button class="${TMF === 'halteres' ? 'on' : ''}" onclick="tmForce('halteres')">Haltères</button></div>
    <div class="tip" style="line-height:1.55">📋 <b>Pour chaque mouvement :</b> échauffez-vous en montant (l’appli calcule les paliers), puis faites <b>une seule série lourde de 3 à 6 répétitions propres</b>, en vous arrêtant quand il vous reste 1 répétition. <b>On ne cherche pas le maximum réel</b> : l’appli l’estime. 3 min de repos entre les mouvements. ${TMF === 'salle' ? 'Squat dans une cage avec sécurités, pareur conseillé au développé couché.' : ''}</div>
    ${!bw ? `<label class="f">Votre poids (kg)<input class="in" id="tmBw" type="number" inputmode="decimal" placeholder="75"></label>` : ''}
    ${TM_LIFTS[TMF].map(([mv, n]) => { const r = mvRisk(mv); return `<div class="card" style="padding:12px;margin-top:10px"><div class="row" style="justify-content:space-between"><b>${esc(n)}</b><button class="btn sm ghost" onclick="openMv('${mv}',1)">${ic('info')}Technique</button></div>
      ${r && r.lvl >= 2 ? `<div class="mu small" style="color:#fbbf24;margin:4px 0">🛡️ ${esc(r.why)} : laissez vide.</div>` : ''}
      <div class="grid2"><label class="f">Charge (kg)<input class="in" type="number" inputmode="decimal" id="tmK_${mv}" oninput="tmFLive('${mv}')"></label><label class="f">Répétitions<input class="in" type="number" inputmode="numeric" id="tmR_${mv}" placeholder="3 à 6" oninput="tmFLive('${mv}')"></label></div>
      <div class="mu small" id="tmO_${mv}" style="line-height:1.5">Entrez la charge visée pour voir l’échauffement.</div></div>`; }).join('')}
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn" style="flex:1" onclick="tmTimer(180,'tmRest')">⏱ Repos 3 min</button><div class="bigclock" id="tmRest" style="font-size:24px;margin:0;flex:1;text-align:center">3:00</div></div>
    <button class="btn pri w" style="margin-top:12px" onclick="tmForceSave()">${ic('check')}Enregistrer mes résultats</button>`);
}
function tmFLive(mv) {
  const kg = +String($('#tmK_' + mv).value).replace(',', '.'), r = +$('#tmR_' + mv).value, o = $('#tmO_' + mv); if (!o) return;
  if (!kg) { o.textContent = 'Entrez la charge visée pour voir l’échauffement.'; return; }
  const db = TMF === 'halteres', bar = db ? 0 : 20, st = db ? 1 : 2.5, w = [[.5, 5], [.7, 3], [.85, 1]].map(([p, n]) => `${n} × ${String(Math.max(bar, Math.round(kg * p / st) * st)).replace('.', ',')} kg`);
  o.innerHTML = `Échauffement : ${db ? '' : '10 × barre (20 kg) · '}${w.join(' · ')} · puis la série test.${r ? `<br>➡️ 1RM estimé : <b>${Math.round(e1rm(kg, Math.min(r, 12)))} kg</b>${r > 8 ? ' <span style="color:#fbbf24">(au-delà de 8 répétitions, l’estimation est moins précise)</span>' : ''}` : ''}`;
}
function strScore(mv, e1, bw) {
  const std = RM_BW[mv]; if (!std || !bw) return 3; const up = ['dc', 'dm', 'dch', 'rowh'].includes(mv), k = (S.profile.sexe === 'f' ? (up ? .6 : .75) : 1) * (1 - .06 * TM_AGE()), r = e1 / bw, [d, i, c] = std.map(v => v * k);
  return r >= c ? 5 : r >= i ? 4 : r >= d ? 3 : r >= d * .7 ? 2 : 1;
}
function tmForceSave() {
  if ($('#tmBw') && +$('#tmBw').value) { S.profile.poids = +$('#tmBw').value; }
  const bw = bodyKg ? bodyKg() : +S.profile.poids, res = {};
  for (const [mv] of TM_LIFTS[TMF]) { const kg = +String($('#tmK_' + mv).value).replace(',', '.'), r = +$('#tmR_' + mv).value; if (!kg && !r) continue; if (!kg || !r) return toast('Indiquez la charge ET les répétitions'); if (r > 12) return toast('12 répétitions maximum : prenez plus lourd'); if (kg > 500 || kg < 1) return toast('Charge invalide (1 à 500 kg)'); const e1 = e1rm(kg, r); res[mv] = { kg, reps: r, e1: Math.round(e1 * 10) / 10, s: strScore(mv, e1, bw) }; }
  const v = Object.values(res); if (!v.length) return toast('Renseignez au moins un mouvement');
  tmSave({ k: 'force', eq: TMF, bw, res, sc: Math.round(v.reduce((a, x) => a + x.s, 0) / v.length) });
}
// 1RM issu du test (valable 6 mois) : utilisé pour les % du 1RM et les charges au RIR
function tmodE1(mv) { const f = tmList('force').filter(m => daysSince(m.date) <= 180 && m.res[mv]).at(-1); return f ? f.res[mv].e1 : 0; }

// ---------- 2. Cardio ----------
const fmtMS = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const CARDIO_T = {
  vma6: { n: 'Course 6 min (VMA)', ic: '🏃', sp: 'course', hi: 1, h: [1000, 1200, 1400, 1600], f: [900, 1050, 1250, 1450], lab: 'Distance parcourue (m)', ph: '1350', timer: 360, fmt: v => `${v} m`,
    how: 'Sur une piste ou avec une montre GPS : après 10 min de footing, courez le plus loin possible en 6 min, à allure la plus régulière possible. Votre VMA = distance ÷ 100 (km/h).' },
  row2k: { n: '2 000 m rameur', ic: '🚣', sp: 'ergo', hi: 0, h: [570, 510, 465, 425], f: [660, 590, 535, 490], lab: 'Temps (min:s)', ph: '7:45', time: 1, fmt: fmtMS,
    how: '10 min d’échauffement progressif, puis 2 000 m le plus vite possible. Partez régulier, sprint sur les 250 derniers mètres. Résistance (damper) entre 4 et 6.' },
  ftp20: { n: 'Vélo 20 min (watts)', ic: '🚴', sp: 'velo', hi: 1, h: [1.8, 2.5, 3.2, 4], f: [1.5, 2.1, 2.7, 3.4], lab: 'Puissance moyenne sur 20 min (W)', ph: '210', timer: 1200, w: 1, fmt: v => `${v} W`,
    how: 'Sur home-trainer ou vélo de salle qui affiche les watts : 15 min d’échauffement, puis 20 min à l’effort le plus élevé que vous pouvez tenir. Votre FTP = 95 % de la moyenne.' },
  nage400: { n: '400 m nage libre', ic: '🏊', sp: 'natation', hi: 0, h: [720, 570, 465, 380], f: [780, 630, 510, 420], lab: 'Temps (min:s)', ph: '8:30', time: 1, fmt: fmtMS,
    how: 'Après 10 min d’échauffement, nagez 400 m le plus vite possible à allure régulière (crawl, ou votre nage habituelle).' }
};
let TMC = null;
function tmCardio(t) {
  if (!t) { const pr = practiced(); t = TMC || (pr.includes('ergo') ? 'row2k' : pr.includes('velo') && !pr.includes('course') ? 'ftp20' : pr.includes('natation') && !pr.includes('course') ? 'nage400' : 'vma6'); }
  TMC = t; const T = CARDIO_T[t], g = typeof guideRisk === 'function' && t === 'vma6' ? guideRisk({ sp: 'course' }) : '';
  sheet(`<h2>❤️ Test cardio</h2><div class="chips" style="margin:8px 0;flex-wrap:wrap">${Object.entries(CARDIO_T).map(([k, x]) => `<button class="chip ${k === t ? 'on' : ''}" onclick="tmCardio('${k}')">${x.ic} ${x.n}</button>`).join('')}</div>
    ${g ? `<div class="tip" style="border-color:rgba(244,63,94,.5)">⚠️ ${esc(g)}</div>` : ''}${medHigh && medHigh() ? '<div class="tip" style="border-color:rgba(244,63,94,.5)">⚠️ Effort maximal : demandez d’abord l’avis de votre médecin.</div>' : ''}
    <p class="small" style="line-height:1.55">${esc(T.how)}</p>
    ${T.timer ? `<div class="bigclock" id="tmC">${mmss(T.timer)}</div><button class="btn w" onclick="tmTimer(${T.timer},'tmC')">${ic('play')}Lancer ${T.timer / 60} min</button>` : ''}
    <label class="f">${T.lab}<input class="in" id="tmV" inputmode="decimal" placeholder="ex. ${T.ph}"></label>
    ${T.w && !(bodyKg && bodyKg()) ? '<label class="f">Votre poids (kg)<input class="in" id="tmBw" type="number" inputmode="decimal"></label>' : ''}
    <button class="btn pri w" style="margin-top:12px" onclick="tmCardioSave()">${ic('check')}Enregistrer</button>`);
}
function tmCardioSave() {
  const t = TMC, T = CARDIO_T[t], raw = $('#tmV').value; let v = T.time ? ivParse(raw, 'course') : +String(raw).replace(',', '.');
  if (!v) return toast(T.time ? 'Indiquez le temps, par ex. 7:45' : 'Indiquez votre résultat');
  if ($('#tmBw') && +$('#tmBw').value) S.profile.poids = +$('#tmBw').value;
  const a = TM_AGE(), sx = S.profile.sexe === 'f' ? 'f' : 'h', info = {}; let sc;
  if (t === 'ftp20') { const bw = bodyKg ? bodyKg() : +S.profile.poids; if (!bw) return toast('Indiquez votre poids'); info.ftp = Math.round(v * .95); info.wkg = Math.round(info.ftp / bw * 100) / 100; sc = bandHi(info.wkg, T[sx].map(x => x * (1 - .07 * a))); S.perf = S.perf || {}; S.perf.ftp = info.ftp; }
  else if (T.hi) { sc = bandHi(v, T[sx].map(x => x * (1 - .07 * a))); info.vma = Math.round(v / 10) / 10; S.perf = S.perf || {}; S.perf.vma = info.vma; }
  else { sc = bandLo(v, T[sx].map(x => x * (1 + .07 * a))); const d = t === 'row2k' ? 2000 : 400; info.p = t === 'row2k' ? `${fmtMS(v / 4)} /500 m` : `${fmtMS(v / 4)} /100 m`;
    S.sessions.push({ id: uid(), date: today(), sport: T.sp, nom: t === 'row2k' ? 'Rameur — test 2 000 m' : 'Natation — test 400 m', dur: Math.max(1, Math.round(v / 60)), sec: v, dist: d, rpe: 10, notes: 'Test cardio' }); if (!S.profile.sports.includes(T.sp)) S.profile.sports.push(T.sp); }
  tmSave({ k: 'cardio', t, res: { v, ...info }, sc });
}

// ---------- 3. Mobilité & équilibre ----------
const MOB_Q = [
  { id: 'sq', n: 'Squat profond', how: 'Pieds largeur d’épaules, descendez le plus bas possible, bras devant vous, sans forcer.', c: ['Je ne descends pas aux cuisses parallèles (ou les talons décollent)', 'Cuisses parallèles au sol, talons au sol', 'Sous la parallèle, talons au sol, dos droit'] },
  { id: 'ep', n: 'Épaules au mur', how: 'Dos, fesses et tête contre un mur, pieds à 15 cm. Levez les bras tendus devant puis au-dessus de la tête vers le mur.', c: ['Les mains restent loin du mur', 'Les mains touchent mais le bas du dos se creuse', 'Mains au mur, bas du dos reste plaqué'] }
];
const MOB_ST = {};
function tmMob() {
  const age = +S.profile.age || 30;
  sheet(`<h2>🧘 Mobilité & équilibre</h2><p class="mu small">4 vérifications simples, sans échauffement intense. Ne forcez jamais dans la douleur.</p>
    ${MOB_Q.map(q => `<div class="card" style="padding:12px;margin-top:10px"><b>${q.n}</b><p class="mu small" style="margin:4px 0 8px">${esc(q.how)}</p><div class="choice">${q.c.map((c, i) => `<button class="btn ${MOB_ST[q.id] === i ? 'on' : ''}" onclick="MOB_ST.${q.id}=${i};this.parentNode.querySelectorAll('.btn').forEach((b,j)=>b.classList.toggle('on',j===${i}))">${esc(c)}</button>`).join('')}</div></div>`).join('')}
    <div class="card" style="padding:12px;margin-top:10px"><b>Cheville (genou au mur)</b><p class="mu small" style="margin:4px 0 8px">Face au mur, en fente : le genou avant doit toucher le mur, talon au sol. Reculez le pied jusqu’à la limite et mesurez la distance orteil–mur. Notez le côté le plus raide.</p><label class="f">Distance (cm)<input class="in" id="tmAnk" type="number" inputmode="decimal" placeholder="10"></label></div>
    <div class="card" style="padding:12px;margin-top:10px"><b>Équilibre sur une jambe</b><p class="mu small" style="margin:4px 0 8px">Yeux ouverts, bras croisés sur la poitrine, pied levé contre le mollet. Arrêtez quand le pied touche le sol ou que les bras se décroisent (maximum 45 s). Notez la jambe la plus faible.${age >= 60 ? ' Restez près d’un mur ou d’une chaise.' : ''}</p>
      <div class="row" style="gap:8px"><button class="btn" onclick="tmWatch('tmBc','tmBal')">⏱ Départ / Stop</button><div class="bigclock" id="tmBc" style="font-size:22px;margin:0">00:00</div></div><label class="f">Secondes<input class="in" id="tmBal" type="number" inputmode="numeric" placeholder="30"></label></div>
    <button class="btn pri w" style="margin-top:12px" onclick="tmMobSave()">${ic('check')}Enregistrer</button>`);
}
function tmMobSave() {
  if (MOB_ST.sq == null || MOB_ST.ep == null) return toast('Répondez au squat et aux épaules');
  const ank = +String($('#tmAnk').value).replace(',', '.'), bal = Math.min(45, +$('#tmBal').value || 0), age = +S.profile.age || 30;
  if (!$('#tmAnk').value || !$('#tmBal').value) return toast('Indiquez la cheville et l’équilibre');
  const pa = ank >= 10 ? 2 : ank >= 6 ? 1 : 0, [g2, g1] = age < 40 ? [40, 25] : age < 60 ? [30, 15] : [20, 10], pb = bal >= g2 ? 2 : bal >= g1 ? 1 : 0;
  const pts = MOB_ST.sq + MOB_ST.ep + pa + pb, sc = pts <= 1 ? 1 : pts <= 3 ? 2 : pts <= 5 ? 3 : pts <= 7 ? 4 : 5;
  tmSave({ k: 'mob', res: { sq: MOB_ST.sq, ep: MOB_ST.ep, ank, bal, pa, pb, pts }, sc });
}
function mobAdvice(r) {
  const a = [];
  if (r.sq === 0) a.push('Squat limité : en attendant, squattez avec les talons surélevés (disque de 2 cm) et ajoutez 5 min de mobilité hanches/chevilles avant les jambes.');
  if (r.ep === 0) a.push('Épaules raides : évitez le développé militaire lourd et les mouvements bras tendus au-dessus de la tête ; travaillez les ouvertures d’épaules (programme Mobilité).');
  else if (r.ep === 1) a.push('Épaules : gardez les abdos serrés sur les mouvements au-dessus de la tête pour ne pas creuser le dos.');
  if (r.pa === 0) a.push('Chevilles raides (moins de 6 cm) : étirez les mollets chaque jour ; c’est une cause fréquente de douleurs aux genoux en course et en squat.');
  if (r.pb === 0) a.push((+S.profile.age || 30) >= 60 ? 'Équilibre à travailler : 2 × 30 s par jambe chaque jour en vous tenant près d’un appui. C’est le meilleur moyen de prévenir les chutes.' : 'Équilibre à travailler : ajoutez des exercices sur une jambe (fentes, soulevé de terre une jambe).');
  if (!a.length) a.push('Très bonne mobilité : continuez à vous étirer après les séances pour la garder.');
  return a;
}

// ---------- 4. Explosivité ----------
function tmSaut() {
  const st = typeof strictZones === 'function' ? strictZones().filter(z => ['genou', 'cheville', 'hanche', 'dos'].includes(z)) : [];
  if (st.length) return sheet(`<h2>🦘 Explosivité</h2><div class="card" style="text-align:center"><div style="font-size:40px">🛡️</div><b>Test non conseillé pour l’instant</b><p class="mu small">Votre profil santé indique une zone à protéger (${st.map(z => H_ZONES()[z].toLowerCase()).join(', ')}). Les sauts seront proposés plus tard.</p></div>`);
  sheet(`<h2>🦘 Saut en longueur sans élan</h2><p class="small" style="line-height:1.55">Après 5 min d’échauffement (montées de genoux, 5 squats sautés légers) : pieds joints derrière une ligne, balancez les bras et sautez le plus loin possible. <b>Réception stable sur les deux pieds</b>. Mesurez de la ligne au talon le plus proche. 3 essais, 1 min de repos entre chaque : gardez le meilleur.</p>
    <label class="f">Meilleur saut (cm)<input class="in" id="tmJ" type="number" inputmode="numeric" placeholder="190"></label>
    <button class="btn pri w" style="margin-top:12px" onclick="tmSautSave()">${ic('check')}Enregistrer</button>`);
}
function tmSautSave() {
  const cm = +$('#tmJ').value; if (!cm || cm < 30 || cm > 400) return toast('Indiquez la distance en cm');
  const a = TM_AGE(), th = (S.profile.sexe === 'f' ? [110, 140, 165, 190] : [150, 180, 210, 240]).map(x => x * (1 - .07 * a));
  tmSave({ k: 'saut', res: { cm }, sc: bandHi(cm, th) });
}

// ---------- résultats d’un module ----------
function tmodShow(id, fresh) {
  const m = (S.tmods || []).find(x => x.id === id); if (!m) return; const all = S.tmods || [], prev = all.slice(0, all.indexOf(m)).filter(x => x.k === m.k && x.t === m.t).at(-1);
  let h = `<h2>${TMOD[m.k].ic} ${TMOD[m.k].n}</h2><div class="mu small">${fmtDate(m.date, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    <div class="card hero" style="text-align:center;margin-top:10px"><div class="mu small">Résultat</div><div style="font-size:26px;font-weight:800;margin:4px 0">${SC_WORD[m.sc]}</div><div class="mu small">Niveau ${NIV[qLevelOf(m.sc)].toLowerCase()} pour cette qualité</div></div>`;
  if (m.k === 'force') {
    h += `<div class="card">${Object.entries(m.res).map(([mv, x]) => { const p = prev && prev.res[mv]; return `<div class="row" style="justify-content:space-between;padding:6px 0"><span><b>${esc(mvName({ mv }))}</b><br><small class="mu">${x.reps} × ${String(x.kg).replace('.', ',')} kg${m.bw ? ` · ${(x.e1 / m.bw).toFixed(2).replace('.', ',')} × poids du corps` : ''}</small></span><span style="text-align:right"><b>1RM ≈ ${Math.round(x.e1)} kg</b>${p ? `<br><small style="color:${x.e1 >= p.e1 ? 'var(--ac2)' : '#fbbf24'}">${x.e1 >= p.e1 ? '+' : ''}${Math.round(x.e1 - p.e1)} kg</small>` : ''}<br><small class="mu">${SC_WORD[x.s]}</small></span></div>`; }).join('')}</div>
      <div class="tip">✅ Les charges de vos programmes sont maintenant calculées sur ces valeurs (séries en % du 1RM et au RIR). Max d’entraînement pour le 5/3/1 (90 %) : ${Object.entries(m.res).map(([mv, x]) => `${TM_LIFT_N[mv] || mv} ${String(r25(x.e1 * .9)).replace('.', ',')} kg`).join(' · ')}.</div>`;
  } else if (m.k === 'cardio') {
    const T = CARDIO_T[m.t], r = m.res, p = prev && prev.res.v;
    h += `<div class="card"><b>${T.ic} ${T.n} : ${T.fmt(r.v)}</b>${p ? ` <small style="color:${(T.hi ? r.v >= p : r.v <= p) ? 'var(--ac2)' : '#fbbf24'}">(avant : ${T.fmt(p)})</small>` : ''}<div class="mu small" style="margin-top:6px;line-height:1.8">
      ${r.vma ? `VMA ≈ <b>${String(r.vma).replace('.', ',')} km/h</b><br>Endurance (70 %) : <b>${pace(60 / (r.vma * .7))}/km</b> · Seuil (85 %) : <b>${pace(60 / (r.vma * .85))}/km</b> · VMA : <b>${pace(60 / r.vma)}/km</b>` : ''}
      ${r.ftp ? `FTP ≈ <b>${r.ftp} W</b> (${String(r.wkg).replace('.', ',')} W/kg)<br>Endurance : <b>${Math.round(r.ftp * .6)}–${Math.round(r.ftp * .75)} W</b> · Seuil : <b>${Math.round(r.ftp * .9)}–${Math.round(r.ftp * 1.05)} W</b>` : ''}
      ${r.p ? `Allure : <b>${r.p}</b> — enregistrée dans vos séances et vos records.` : ''}</div></div>
      ${r.vma ? '<div class="tip">✅ VMA enregistrée : le fractionné GPS guidé et vos programmes de course utilisent ces allures.</div>' : ''}`;
  } else if (m.k === 'mob') {
    const r = m.res; h += `<div class="card"><div class="mu small" style="line-height:1.8">Squat : <b>${['limité', 'correct', 'complet'][r.sq]}</b> · Épaules : <b>${['raides', 'correctes', 'libres'][r.ep]}</b><br>Cheville : <b>${r.ank} cm</b> · Équilibre : <b>${r.bal} s</b> · Total <b>${r.pts}/8</b></div></div><h3 class="sec">💡 Conseils</h3>${mobAdvice(r).map(t => `<div class="tipx">${esc(t)}</div>`).join('')}`;
  } else {
    const p = prev && prev.res.cm; h += `<div class="card"><b>Saut : ${m.res.cm} cm</b>${p ? ` <small style="color:${m.res.cm >= p ? 'var(--ac2)' : '#fbbf24'}">(avant : ${p} cm)</small>` : ''}<p class="mu small" style="margin:6px 0 0">Pour progresser : squats sautés, fentes sautées et soulevé de terre, 2 fois par semaine, sur des séries courtes et rapides.</p></div>`;
  }
  h += qualCard() + `<div class="grid2" style="margin-top:12px"><button class="btn" onclick="tmodHub()">Autres tests</button><button class="btn pri" onclick="closeSheet();go('programmes')">Mes programmes</button></div>`;
  if (!fresh) h += `<button class="btn ghost w" style="margin-top:8px;color:#f87171" onclick="if(confirm('Supprimer ce résultat ?')){S.tmods=S.tmods.filter(x=>x.id!=='${m.id}');save();closeSheet();render()}">Supprimer ce résultat</button>`;
  sheet(h); if (fresh) render();
}

// rappel à l’accueil : un module de plus de 8 semaines
function tmodDueCard() {
  const d = tmodDueK(); if (!d.length || retestDue()) return '';
  return `<div class="card row" onclick="tmodHub()" style="cursor:pointer"><div class="em" style="font-size:26px">🔬</div><div style="flex:1"><b>8 semaines depuis votre test ${d.map(k => TMOD[k].n.toLowerCase()).join(', ')}</b><div class="mu small">Refaites-le pour mesurer vos progrès.</div></div>${ic('right')}</div>`;
}
