// ===================== Course, vélo, natation (zones, plans, constructeur vélo) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// =====================================================================
// Bogatyr v5.7 : course à pied et vélo construits comme un coach (zones, prédictions, plans sur mesure,
// volume hebdo), et barèmes / programmes prévus aussi pour les athlètes très forts (niveau Élite)
// =====================================================================
// ---------- profil d’endurance ----------
function perf() { S.perf = S.perf || {}; const t = (S.tests || []).filter(x => x.info && x.info.vma).at(-1); return { vma: +S.perf.vma || (t ? +t.info.vma.toFixed(1) : 0), fcmax: +S.perf.fcmax || (220 - (+S.profile.age || 30)), fcrep: +S.perf.fcrep || 0, ftp: +S.perf.ftp || 0, src: S.perf.vma ? 'saisie' : t ? 'test' : '' }; }
function perfSet(k, v) { S.perf = S.perf || {}; S.perf[k] = +String(v).replace(',', '.') || ''; save(); render(); }
// meilleure performance récente (course ≥ 3 km) → VMA estimée (Léger : vitesse soutenue selon la durée)
function vmaFromRuns() {
  const R = S.sessions.filter(s => s.sport === 'course' && distKm(s) >= 3 && s.dur && daysSince(s.date) <= 120); if (!R.length) return 0;
  return Math.max(...R.map(s => { const v = distKm(s) / (s.dur / 60), m = s.dur; const pct = m <= 8 ? 1 : m <= 20 ? .94 : m <= 45 ? .89 : m <= 75 ? .84 : m <= 130 ? .8 : .76; return v / pct; }));
}
function racePred(vma) { const el = vma >= 20 ? .015 : vma >= 17 ? .008 : 0; return RACES.map(([d, n, p]) => [n, d, d / (vma * (p + el)) * 3600]); }
function runZones(p) {
  const Z = [['Z1 Récupération', .6, .65, .6, .7], ['Z2 Endurance fondamentale', .65, .75, .7, .8], ['Z3 Allure marathon / tempo', .75, .85, .8, .87], ['Z4 Seuil', .85, .92, .87, .93], ['Z5 VMA', .95, 1.05, .93, 1]];
  const fc = (a) => p.fcrep ? Math.round(p.fcrep + a * (p.fcmax - p.fcrep)) : Math.round(a * p.fcmax);
  return Z.map(([n, a, b, f1, f2]) => [n, p.vma ? `${kmh2pace(p.vma * b)} – ${kmh2pace(p.vma * a)}/km` : '—', `${fc(f1)}–${fc(f2)} bpm`]);
}
function weeklyKm(sport, weeks = 12) { const out = []; for (let w = weeks - 1; w >= 0; w--) { const m = monday(new Date()); m.setDate(m.getDate() - 7 * w); const a = ymd(m), e = new Date(m); e.setDate(e.getDate() + 7); const b = ymd(e);
  const L = S.sessions.filter(s => s.sport === sport && s.date >= a && s.date < b); out.push([m.getTime(), Math.round(L.reduce((x, s) => x + distKm(s), 0) * 10) / 10, L.reduce((x, s) => x + (+s.dur || 0), 0)]); } return out; }
function rampAlert(sport) { const W = weeklyKm(sport, 5), cur = W.at(-1)[1], prev = W.slice(0, 4).reduce((a, w) => a + w[1], 0) / 4; return prev >= 5 && cur > prev * 1.15 ? `⚠️ ${String(cur).replace('.', ',')} km cette semaine contre ${String(Math.round(prev * 10) / 10).replace('.', ',')} km en moyenne (+${Math.round((cur / prev - 1) * 100)} %). Au-delà de +10 à 15 % par semaine, le risque de blessure (périostite, tendinite) augmente.` : ''; }
// ---------- COURSE : page « Entraînement » ----------
function runPerfHtml() {
  const p = perf(), est = vmaFromRuns(), vma = p.vma || Math.round(est * 10) / 10, P = { ...p, vma }, al = rampAlert('course');
  let h = `${al ? `<div class="card" style="border-color:rgba(244,63,94,.5)">${al}</div>` : ''}
    <div class="card"><b>🏃 Mon profil de coureur</b><div class="grid3" style="margin-top:8px">${inpP('vma', 'VMA (km/h)', p.vma, est ? est.toFixed(1) : '15')}${inpP('fcmax', 'FC max', S.perf && S.perf.fcmax, 220 - (+S.profile.age || 30))}${inpP('fcrep', 'FC repos', p.fcrep, '55')}</div>
    <p class="mu tiny" style="margin:2px 0 0;line-height:1.5">${p.vma ? 'VMA saisie.' : p.src === 'test' ? 'VMA de ton test Cooper.' : est ? `VMA estimée d’après ta meilleure course récente : ${est.toFixed(1)} km/h.` : 'Pas de VMA : fais le test Cooper ou un 6 min à fond, ou indique-la.'} La FC de repos (au réveil) rend les zones cardio plus justes (méthode de Karvonen).</p></div>`;
  if (vma) {
    h += `<h3 class="sec">Tes zones d’entraînement</h3><div class="card"><table class="ztab"><tr><th>Zone</th><th>Allure</th><th>Pouls</th></tr>${runZones(P).map(([n, a, f], i) => `<tr><td><i class="zd z${i + 1}"></i>${n}</td><td>${a}</td><td>${f}</td></tr>`).join('')}</table>
      <p class="mu tiny" style="margin:6px 0 0">80 % de tes sorties en Z1-Z2 (tu peux parler), 20 % en Z4-Z5 : c’est ce que font les meilleurs coureurs.</p></div>`;
    h += `<h3 class="sec">Tes temps possibles aujourd’hui</h3><div class="card"><div class="grid2">${racePred(vma).map(([n, d, t]) => `<div class="kpi"><div class="l">${n}</div><div class="v" style="font-size:20px">${fmtT(t)}</div><div class="mu tiny">${pace(t / 60 / d)}/km</div></div>`).join('')}</div>
      <p class="mu tiny" style="margin:6px 0 0">Prédiction d’après la VMA ${String(vma).replace('.', ',')} km/h${vma >= 20 ? ' (profil élite : endurance de vitesse supérieure prise en compte)' : ''}. Pour le semi et le marathon, il faut l’entraînement spécifique (sorties longues) pour les atteindre.</p></div>`;
  }
  const W = weeklyKm('course');
  h += `<h3 class="sec">Kilomètres par semaine</h3><div class="card"><canvas class="ch" id="runKm" height="300"></canvas><div class="mu tiny">12 dernières semaines · moyenne ${String(Math.round(W.slice(-4).reduce((a, w) => a + w[1], 0) / 4 * 10) / 10).replace('.', ',')} km sur 4 semaines</div></div>`;
  h += `<h3 class="sec">Plan d’entraînement sur mesure</h3>${S.runPlan ? `<div class="card"><b>📅 ${esc(planRunName(S.runPlan))}</b><div class="mu small">${S.prog && S.prog.id === 'runplan' ? 'En cours' : 'Prêt'} · ${S.runPlan.weeks} semaines · ${S.runPlan.days} sorties/semaine</div><div class="grid2" style="margin-top:8px"><button class="btn" onclick="openProg('runplan')">Voir le plan</button><button class="btn" onclick="runPlanForm()">Modifier</button></div></div>` : `<button class="btn pri w" onclick="runPlanForm()">📅 Créer mon plan (5 km → marathon)</button>`}`;
  return h;
}
function drawRunKm() { const c = $('#runKm'); if (c) { const W = weeklyKm('course'); drawLine(c, W.map(w => [ymd(new Date(w[0])), w[1]]), '#f97316', true); } const b = $('#bikeKm'); if (b) { const W = weeklyKm('velo'); drawLine(b, W.map(w => [ymd(new Date(w[0])), Math.round(w[2] / 6) / 10]), '#22c55e', true); } }
function runPlanForm() {
  const c = S.runPlan || { dist: 10, weeks: 10, days: 4, goal: '' }, wk = Math.round(weeklyKm('course', 4).reduce((a, w) => a + w[1], 0) / 4);
  sheet(`<h2>📅 Mon plan course</h2><label class="f">Objectif</label><div class="seg">${Object.entries(RUN_GOAL).map(([d, g]) => `<button class="${+c.dist === +d ? 'on' : ''}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on');window.__rd=${d}">${g[0]}</button>`).join('')}</div>
    <div class="grid2"><label class="f">Semaines<select class="in" id="rpW">${[6, 8, 10, 12, 14, 16, 18, 20].map(n => `<option ${+c.weeks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Sorties par semaine<select class="in" id="rpD">${[3, 4, 5, 6, 7].map(n => `<option ${+c.days === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="f">Temps visé (facultatif, ex. 45:00 ou 1:39:00)<input class="in" id="rpG" value="${esc(c.goal || '')}" placeholder="laisser vide = d’après ta VMA"></label>
    <p class="mu tiny" style="line-height:1.5">Tu cours actuellement ≈ ${wk} km par semaine : le plan part de là et augmente de 10 % maximum par semaine. Coureurs confirmés et élites : 6 à 7 sorties, volume et séances adaptés (jusqu’à 16 × 400 m, sorties longues de 2 h 30).</p>
    <button class="btn pri w" onclick="runPlanSave()">${ic('check')}Construire mon plan</button>`); window.__rd = c.dist;
}
function runPlanSave() { S.runPlan = { dist: +window.__rd || 10, weeks: +$('#rpW').value, days: +$('#rpD').value, goal: $('#rpG').value.trim() }; runPlanInstall(); save(); closeSheet(); openProg('runplan'); }
function buildRunPlan(c) {
  const p = perf(), vma = p.vma || vmaFromRuns() || 13, [gn, pct, longMax] = RUN_GOAL[c.dist], gT = parseT(c.goal), raceV = gT ? c.dist / (gT / 3600) : vma * pct, elite = vma >= 19 || (S.tests.at(-1) || {}).level === 4;
  const P = f => kmh2pace(vma * f), RP = kmh2pace(raceV), wk0 = Math.max(c.days * 5, weeklyKm('course', 4).reduce((a, w) => a + w[1], 0) / 4 || c.days * 6);
  const peak = Math.min(elite ? 160 : 90, Math.max(wk0 * 1.6, { 5: 30, 10: 40, 21.1: 50, 42.2: 65 }[c.dist] * (c.days / 4))), N = c.weeks, taper = c.dist >= 40 ? 3 : c.dist >= 20 ? 2 : 1;
  const rep = (a, b) => elite ? Math.round(Math.max(a, b) * 1.3) : Math.min(Math.round(a), b); // a = normal (plafonné à b), élite = +30 % au-delà
  const weeks = [];
  for (let w = 0; w < N; w++) {
    const ph = w >= N - taper ? 'T' : w < N * .3 ? 'B' : w < N * .7 ? 'D' : 'S', dl = (w + 1) % 4 === 0 && ph !== 'T', prog = Math.min(1, w / Math.max(1, N - taper - 1));
    let vol = ph === 'T' ? peak * (w === N - 1 ? .45 : .7) : wk0 + (peak - wk0) * prog; if (dl) vol *= .8; vol = Math.round(vol);
    const longKm = Math.round(Math.min(longMax * (elite ? 1.15 : 1), Math.max(8, vol * (c.dist >= 40 ? .32 : .28))) * (ph === 'T' ? .6 : 1));
    const E = (km, t) => ({ t: t || 'Endurance fondamentale', d: `${km} km en Z2 (${P(.7)} – ${P(.65)}/km), tu peux parler`, km });
    const Q1 = ph === 'B' ? { t: 'Fartlek', d: `20 min Z2, puis ${rep(8, 12)} × (1 min vite à ${P(.95)}/km + 1 min trot), 10 min retour au calme`, km: 9 }
      : ph === 'D' ? { t: 'VMA courte', d: `20 min Z2 + gammes, ${rep(8 + Math.floor(w / 2), 12)} × 400 m à ${P(1)}/km (${fmtT(400 / (vma / 3.6))}), récup 1 min 30 trot, 10 min calme`, km: 10 }
      : ph === 'S' ? { t: 'Allure course', d: c.dist <= 5 ? `20 min Z2, 5 × 1000 m à ${RP}/km, récup 2 min, 10 min calme` : c.dist <= 10 ? `20 min Z2, 3 × 3 km à ${RP}/km, récup 3 min, 10 min calme` : c.dist <= 22 ? `20 min Z2, 3 × 5 km à ${RP}/km, récup 3 min` : `15 min Z2, 2 × 8 km à ${RP}/km, récup 5 min trot`, km: c.dist <= 10 ? 11 : 18 }
      : { t: 'Rappel d’allure', d: `15 min Z2, 4 × 1 km à ${RP}/km, récup 2 min : rester frais`, km: 8 };
    const Q2 = ph === 'B' ? { t: 'Côtes', d: `20 min Z2, ${rep(8, 12)} × 30 s en côte à fond, retour en trottinant, 10 min calme`, km: 8 }
      : { t: 'Seuil', d: `20 min Z2, ${ph === 'D' ? rep(3, 4) + ' × 8 min' : rep(2, 3) + ' × 15 min'} à ${P(.87)}/km (Z4), récup 2 min, 10 min calme`, km: 11 };
    const LG = { t: 'Sortie longue', d: `${longKm} km en Z2${ph === 'S' && c.dist >= 20 ? `, dont les ${Math.round(longKm * .4)} derniers km à ${RP}/km` : ''}. Teste boisson et ravitaillement.`, km: longKm };
    let S0 = [Q1, E(Math.max(5, Math.round(vol * .15))), LG]; if (c.days >= 4) S0.splice(1, 0, E(Math.max(5, Math.round(vol * .14)), 'Footing')); if (c.days >= 5) S0.splice(2, 0, Q2);
    if (c.days >= 6) S0.push(E(Math.max(5, Math.round(vol * .1)), 'Footing récupération')); if (c.days >= 7) S0.push(E(Math.max(6, Math.round(vol * .1)), 'Footing + 6 lignes droites'));
    if (ph === 'T' && w === N - 1) S0 = [E(5, 'Footing'), { t: 'Activation', d: `15 min Z2 + 3 × 1 min à ${RP}/km`, km: 6 }, { t: `🏁 ${gn}`, d: `Course ! Allure cible ${RP}/km${gT ? ' (' + c.goal + ')' : ''}. Pars prudemment le premier km.`, km: c.dist }];
    weeks.push(S0.slice(0, c.days).map((s, i) => ({ nom: `Sem. ${w + 1} · ${s.t}${dl ? ' (allégée)' : ''}`, sport: 'course', dist: s.km, key: `${w}-${i}`, week: w + 1, ph: dl ? 'D' : ph === 'S' ? 'F' : 'V',
      blocks: [{ t: s.t, d: s.d }, { t: 'Après', d: 'Étirements doux 5 min, hydratation.' }] })));
  }
  return { id: 'runplan', nom: `Plan ${planRunName(c)}`, obj: 'endurance', niv: elite ? 4 : 2, sem: N, freq: c.days, mat: 'aucun', ic: '🏃',
    desc: `${N} semaines vers ${gn}${gT ? ' en ' + c.goal : ''} : base aérobie, développement (VMA, seuil), travail spécifique à ${RP}/km puis affûtage. Volume de ≈ ${Math.round(wk0)} à ${Math.round(peak)} km/semaine, semaine allégée toutes les 4 semaines.`,
    prog: 'Respecte les allures : la plupart des sorties sont lentes. Une douleur qui dure plus de 2 jours = repos et avis médical.', weeks };
}
function runPlanInstall() { if (!S.runPlan) return; const i = PROGRAMS.findIndex(p => p.id === 'runplan'), p = buildRunPlan(S.runPlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
function ftpTest() { const g = { id: 'ftp', n: 'Test FTP 20 min', ic: '🚴', sp: 'velo', w: 1200, r: 0, k: 1, wu: 900, cd: 600, d: '' }; GUIDES.push(g); guideStart('ftp'); GUIDES.pop(); toast('Après le test : FTP = puissance moyenne des 20 min × 0,95. Note-la dans ton profil cycliste.', 6000); }
/* objectifs, formulaire et construction du plan vélo : voir v83.js */

// ---------- athlètes très forts : niveau Élite ----------
// seuils « élite » (environ 1,35 × le seuil « très bon ») : au-delà, le score est marqué Élite et le niveau global peut être Élite
function eliteOf(res) {
  const P = S.profile, sx = P.sexe === 'f' ? 'f' : 'h', T = id => TESTS.find(t => t.id === id), E = {};
  [['pompes', 'force_haut'], ['squats', 'force_bas'], ['gainage', 'gainage'], ['tractions', 'force_haut']].forEach(([k, q]) => { if (res[k] != null && res[k] >= T(k)[sx][3] * 1.35) E[q] = 1; });
  if (res.cooper && res.cooper >= COOPER[sx][3] * 1.14) E.cardio = 1; return E;
}
function bkDur(t) {
  let s = 0, hit = false; t = t.replace(/(\d+)\s*h\s*(\d{1,2})(?![\d%w])/g, (_, h, m) => { s += h * 3600 + m * 60; hit = true; return ' '; })
    .replace(/(\d+(?:[.,]\d+)?)\s*h\b/g, (_, h) => { s += parseFloat(h.replace(',', '.')) * 3600; hit = true; return ' '; })
    .replace(/(\d+)\s*(?:min|mn|m|')\s*(\d{1,2})(?:\s*(?:s|sec|"))?(?![\d%w])/g, (_, m, x) => { s += m * 60 + +x; hit = true; return ' '; })
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:min|mn|m|')(?![a-z])/g, (_, m) => { s += parseFloat(m.replace(',', '.')) * 60; hit = true; return ' '; })
    .replace(/(\d+)\s*(?:s|sec|secondes?|")(?![a-z])/g, (_, x) => { s += +x; hit = true; return ' '; });
  return { s: hit ? Math.round(s) : 0, rest: t };
}
function bkPart(t, def) {
  t = ' ' + t + ' '; const o = {}, f = ftpX();
  t = t.replace(/(?:cad(?:ence)?\s*(\d{2,3}))|(?:(\d{2,3})\s*(?:rpm|tr\/?min|tpm))/, (_, a, b) => { o.c = +(a || b); return ' '; });
  t = t.replace(/(\d{2,3})\s*-\s*(\d{2,3})\s*%/, (_, a, b) => { o.p = +a; o.p2 = +b; return ' '; });
  t = t.replace(/(\d{2,4})\s*-\s*(\d{2,4})\s*w\b/, (_, a, b) => { o.p = Math.round(a / f * 100); o.p2 = Math.round(b / f * 100); return ' '; });
  if (o.p == null) t = t.replace(/(\d{2,3})\s*%/, (_, a) => { o.p = +a; return ' '; });
  if (o.p == null) t = t.replace(/(\d{2,4})\s*w(?:atts?)?\b/, (_, a) => { o.p = Math.round(a / f * 100); return ' '; });
  if (o.p == null) { const z = Object.keys(BK_ZW).find(k => new RegExp('\\b' + k + '\\b').test(t)); if (z) o.p = BK_ZW[z]; }
  const d = bkDur(t); o.s = d.s;
  if (o.p == null) Object.assign(o, def);
  return o;
}
function bkParse(txt) {
  const out = [];
  norm(txt).replace(/×/g, 'x').replace(/’/g, "'").split(/[,;\n+]|\bpuis\b/).map(x => x.trim()).filter(Boolean).forEach(seg => {
    const m = seg.match(/^(\d{1,2})\s*x\s*\(?(.+?)\)?$/);
    if (m) {
      const [on, off] = m[2].split(/\s(?:r|rec|recup|recuperation)\s*(?=\d)|\s*\/\s*|\brecup(?:eration)?\b|\br(?=\d)/);
      const A = bkPart(on || '', { p: 100 }), B = off ? bkPart(off, { p: 50 }) : null;
      if (!A.s) return; out.push({ k: 'rep', n: clamp(+m[1], 1, 50), on: { s: A.s, p: A.p, ...(A.c ? { c: A.c } : {}) }, off: B && B.s ? { s: B.s, p: B.p, ...(B.c ? { c: B.c } : {}) } : null });
      return;
    }
    const wu = /\b(ech|echauf\w*|warm\s*up|wu|activation)\b/.test(seg), cd = /\b(calme|retour|cool\s*down|cd|decrassage)\b/.test(seg);
    const P = bkPart(seg, wu ? { p: 50, p2: 75 } : cd ? { p: 65, p2: 45 } : { p: 65 }); if (!P.s) return;
    out.push({ k: wu ? 'wu' : cd ? 'cd' : 'st', s: P.s, p: P.p, ...(P.p2 != null ? { p2: P.p2 } : {}), ...(P.c ? { c: P.c } : {}) });
  });
  return out.map(x => x.k === 'rep' ? { ...x, on: { ...x.on, p: clamp(x.on.p, 30, 250) }, off: x.off && { ...x.off, p: clamp(x.off.p, 30, 250) } } : { ...x, p: clamp(x.p, 30, 250), ...(x.p2 != null ? { p2: clamp(x.p2, 30, 250) } : {}) });
}
/* et le chemin inverse : les réglages aux boutons réécrivent le texte */
function bkText(steps) {
  const one = (o, kw) => `${durTx(o.s)}${kw ? ' ' + kw : ''} ${o.p2 != null ? o.p + '-' + o.p2 : o.p}%${o.c ? ' cad ' + o.c : ''}`;
  return steps.map(x => x.k === 'rep' ? `${x.n}x${durTx(x.on.s)} ${x.on.p}%${x.on.c ? ' cad ' + x.on.c : ''}${x.off ? ' r' + durTx(x.off.s) + ' ' + x.off.p + '%' + (x.off.c ? ' cad ' + x.off.c : '') : ''}` : one(x, x.k === 'wu' ? 'ech' : x.k === 'cd' ? 'calme' : '')).join(', ');
}
/* segments à plat, dans l’ordre où on les roule */
function bkSegs(steps) {
  const S2 = []; steps.forEach((x, i) => {
    if (x.k === 'rep') for (let r = 0; r < x.n; r++) { S2.push({ ...x.on, lab: `Intervalle ${r + 1}/${x.n}`, kind: 'on', i, r }); if (x.off && (r < x.n - 1 || i < steps.length - 1)) S2.push({ ...x.off, lab: `Récupération ${r + 1}/${x.n}`, kind: 'off', i, r }); }
    else S2.push({ ...x, lab: x.k === 'wu' ? 'Échauffement' : x.k === 'cd' ? 'Retour au calme' : bz(x.p)[2], kind: x.k, i });
  });
  let t = 0; S2.forEach(s => { s.t0 = t; t += s.s; }); return S2;
}
function bkStats(steps, f = ftpX()) {
  const G = bkSegs(steps); let T = 0, e = 0, q = 0; const zt = {};
  G.forEach(g => { for (let k = 0; k < g.s; k += 5) { const dt = Math.min(5, g.s - k), p = segP(g, (k + dt / 2) / g.s), w = f * p / 100; T += dt; e += w * dt; q += Math.pow(w, 4) * dt; const z = bz(p)[1]; zt[z] = (zt[z] || 0) + dt; } });
  const np = T ? Math.pow(q / T, .25) : 0, IF = f ? np / f : 0;
  return { sec: T, avg: T ? Math.round(e / T) : 0, np: Math.round(np), IF: +IF.toFixed(2), tss: Math.round(T / 3600 * IF * IF * 100), kj: Math.round(e / 1000), zt };
}
/* profil de la séance (SVG) : largeur = durée, hauteur = intensité, couleur = zone */
function bkSvg(steps, cur, h = 90) {
  const G = bkSegs(steps), T = G.reduce((a, g) => a + g.s, 0) || 1, W = 340, top = Math.max(130, ...G.map(g => Math.max(g.p, g.p2 || 0))), y = p => h - (p / top) * (h - 6);
  const bars = G.map(g => { const x0 = g.t0 / T * W, x1 = (g.t0 + g.s) / T * W, a = g.p, b = g.p2 != null ? g.p2 : g.p; return `<path d="M${x0.toFixed(1)},${h} L${x0.toFixed(1)},${y(a).toFixed(1)} L${x1.toFixed(1)},${y(b).toFixed(1)} L${x1.toFixed(1)},${h} Z" fill="${bz((a + b) / 2)[3]}" opacity=".9"/>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" class="bk-svg" style="height:${h}px"><line x1="0" x2="${W}" y1="${y(100)}" y2="${y(100)}" stroke="currentColor" stroke-dasharray="3 3" opacity=".35"/>${bars}${cur != null ? `<line x1="${cur / T * W}" x2="${cur / T * W}" y1="0" y2="${h}" stroke="var(--tx)" stroke-width="2"/>` : ''}</svg>`;
}
function bkBuilder(id, nom) {
  const t = id ? (S.templates || []).find(x => x.id === id) : null;
  BK = { id: t ? t.id : null, nom: t ? t.nom : (nom || ''), steps: t ? JSON.parse(JSON.stringify(t.bike)) : bkParse(BK_PRESETS[1][1]) };
  if (!t && !nom) BK.nom = BK_PRESETS[1][0];
  sheet(`<h2>🚴 ${t ? 'Modifier ma séance vélo' : 'Créer ma séance vélo'}</h2>
    <label class="f">Nom<input class="in" id="bkN" maxlength="50" value="${esc(BK.nom)}" oninput="BK.nom=this.value"></label>
    <div class="mu tiny" style="margin:2px 0 6px;font-weight:700">PARTIR D’UN MODÈLE</div>
    <div class="bk-chips">${BK_PRESETS.map((p, i) => `<button class="chip" onclick="bkPreset(${i})">${esc(p[0])}</button>`).join('')}</div>
    <label class="f" style="margin-top:10px">Ou écris-la comme sur un carnet<textarea class="in bk-tx" id="bkTx" rows="2" oninput="bkFromText()">${esc(bkText(BK.steps))}</textarea></label>
    <details class="bk-help"><summary>Comment écrire ? (exemples)</summary><div class="small">
      <code>15min ech</code> échauffement progressif · <code>10min calme</code> retour au calme<br><code>3x12min 95% r4min</code> 3 intervalles, récup 4 min<br>
      <code>5x4' 300w r3' 150w</code> en watts · <code>2x20min seuil</code> par zone : z1, z2, tempo, ss, seuil, vo2, sprint<br>
      <code>1h30 z2 cad 90</code> cadence · <code>10min 50-80%</code> rampe · sépare les blocs par des virgules</div></details>
    <div id="bkPv"></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="bkStartB()">▶️ Lancer</button><button class="btn" onclick="bkSaveTpl()">💾 Enregistrer</button></div>
    <button class="btn ghost w" style="margin-top:8px" onclick="bkZwo(BK)">⬇️ Exporter pour Zwift (.zwo)</button>`);
  bkPv();
}
function bkPreset(i) { BK.steps = bkParse(BK_PRESETS[i][1]); if (!BK.id) { BK.nom = BK_PRESETS[i][0]; $('#bkN').value = BK.nom; } $('#bkTx').value = bkText(BK.steps); bkPv(); haptic(6); }
function bkFromText() { const s = bkParse($('#bkTx').value); if (s.length) { BK.steps = s; bkPv(true); } else $('#bkPv').innerHTML = '<div class="tip">Écris au moins un bloc avec une durée, ex. « 20min z2 ».</div>'; }
function bkSync() { const e = $('#bkTx'); if (e) e.value = bkText(BK.steps); bkPv(); }
function bkPv(fromText) {
  const el = $('#bkPv'); if (!el || !BK) return; const f = ftpW(), st = bkStats(BK.steps);
  const pw = o => `<b>${o.p2 != null ? o.p + '→' + o.p2 : o.p} %</b> <span class="mu">${o.p2 != null ? bkW(o.p) + '→' + bkW(o.p2) : bkW(o.p)} W</span>`;
  const stp = (lab, fn, a) => `<span class="stepper sm"><button onclick="${fn}(${a},-1)">−</button><span>${lab}</span><button onclick="${fn}(${a},1)">+</button></span>`;
  const row = (x, i) => { const z = bz(x.k === 'rep' ? x.on.p : x.p2 != null ? (x.p + x.p2) / 2 : x.p);
    return `<div class="bk-step" style="--zc:${z[3]}"><div class="row" style="justify-content:space-between;align-items:center"><b>${x.k === 'rep' ? '🔁 Intervalles' : x.k === 'wu' ? '🔥 Échauffement' : x.k === 'cd' ? '🧊 Retour au calme' : '➖ Bloc ' + z[1]}</b><span class="row" style="gap:4px"><button class="btn sm ghost" onclick="bkMove(${i},-1)" aria-label="Monter">↑</button><button class="btn sm ghost" onclick="bkDup(${i})" aria-label="Dupliquer">⧉</button><button class="btn sm ghost" onclick="bkDel(${i})" aria-label="Supprimer">✕</button></span></div>
      ${x.k === 'rep' ? `<div class="bk-ctl"><span class="mu tiny">Répétitions</span>${stp(x.n + ' ×', 'bkAdj', `${i},'n'`)}</div>
        <div class="bk-ctl"><span class="mu tiny">Effort</span>${stp(durTx(x.on.s), 'bkAdj', `${i},'os'`)}${stp(pw(x.on), 'bkAdj', `${i},'op'`)}</div>
        ${x.off ? `<div class="bk-ctl"><span class="mu tiny">Récup</span>${stp(durTx(x.off.s), 'bkAdj', `${i},'fs'`)}${stp(pw(x.off), 'bkAdj', `${i},'fp'`)}</div>` : ''}`
      : `<div class="bk-ctl">${stp(durTx(x.s), 'bkAdj', `${i},'s'`)}${stp(pw(x), 'bkAdj', `${i},'p'`)}</div>`}
      ${(x.k === 'rep' ? x.on.c : x.c) ? `<div class="mu tiny">Cadence ${x.k === 'rep' ? x.on.c : x.c} rpm</div>` : ''}</div>`; };
  el.innerHTML = `${f ? '' : `<div class="tip" style="margin-top:10px">⚠️ FTP non renseignée : les watts sont calculés sur 200 W. <a onclick="bkFtpAsk()" style="text-decoration:underline">Indiquer ma FTP</a></div>`}
    <div class="card" style="margin-top:10px;padding:12px">${bkSvg(BK.steps)}
      <div class="bk-kpis"><div><small>Durée</small><b>${hmin(Math.round(st.sec / 60))}</b></div><div><small>TSS</small><b>${st.tss}</b></div><div><small>IF</small><b>${String(st.IF).replace('.', ',')}</b></div><div><small>NP</small><b>${st.np} W</b></div><div><small>Travail</small><b>${st.kj} kJ</b></div></div>
      <div class="bk-zt">${BZ.filter(z => st.zt[z[1]]).map(z => `<span style="--zc:${z[3]}"><i></i>${z[1]} ${Math.round(st.zt[z[1]] / 60)}′</span>`).join('')}</div></div>
    ${BK.steps.map(row).join('')}
    <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="bkAdd('20min z2')">＋ Bloc</button><button class="btn sm" onclick="bkAdd('4x4min 110% r4min')">＋ Intervalles</button></div>`;
  if (!fromText) { const e = $('#bkTx'); if (e && document.activeElement !== e) e.value = bkText(BK.steps); }
}
function bkAdj(i, k, d) {
  const x = BK.steps[i]; if (!x) return; const ds = s => s < 60 ? 5 : s < 300 ? 15 : s < 1200 ? 60 : 300, P = (o, f) => { o[f] = clamp((o[f] || 0) + d * 5, 30, 250); if (o.p2 != null && f === 'p') o.p2 = clamp(o.p2 + d * 5, 30, 250); };
  if (k === 'n') x.n = clamp(x.n + d, 1, 50); else if (k === 's') x.s = clamp(x.s + d * ds(x.s + (d < 0 ? -1 : 0)), 5, 6 * 3600); else if (k === 'p') P(x, 'p');
  else if (k === 'os') x.on.s = clamp(x.on.s + d * ds(x.on.s + (d < 0 ? -1 : 0)), 5, 3600); else if (k === 'op') P(x.on, 'p');
  else if (k === 'fs') x.off.s = clamp(x.off.s + d * ds(x.off.s + (d < 0 ? -1 : 0)), 5, 3600); else if (k === 'fp') P(x.off, 'p');
  bkSync(); haptic(4);
}
function bkMove(i, d) { const j = i + d; if (j < 0 || j >= BK.steps.length) return; [BK.steps[i], BK.steps[j]] = [BK.steps[j], BK.steps[i]]; bkSync(); }
function bkDup(i) { BK.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(BK.steps[i]))); bkSync(); }
function bkDel(i) { if (BK.steps.length < 2) return toast('Il faut au moins un bloc'); BK.steps.splice(i, 1); bkSync(); }
function bkAdd(t) { const cd = BK.steps.findIndex(x => x.k === 'cd'), n = bkParse(t); BK.steps.splice(cd >= 0 ? cd : BK.steps.length, 0, ...n); bkSync(); }
function bkFtpAsk() { const v = prompt('Ta FTP en watts (puissance tenue environ 1 h) :', ftpW() || ''); if (v && +v >= 50 && +v <= 600) { S.perf = S.perf || {}; S.perf.ftp = Math.round(+v); save(); bkPv(); toast('FTP enregistrée : ' + Math.round(+v) + ' W'); } }
function bkSaveTpl() {
  if (!BK.steps.length) return toast('La séance est vide'); const nom = (BK.nom || '').trim() || 'Séance vélo', st = bkStats(BK.steps);
  const t = { id: BK.id || uid(), nom, sport: 'velo', bike: JSON.parse(JSON.stringify(BK.steps)), dur: Math.round(st.sec / 60), created: today() };
  S.templates = S.templates || []; const k = S.templates.findIndex(x => x.id === t.id); if (k >= 0) S.templates[k] = { ...S.templates[k], ...t }; else S.templates.push(t);
  BK.id = t.id; save(); toast(k >= 0 ? '💾 Séance modifiée' : '💾 Séance enregistrée : retrouve-la dans Vélo › Séances types');
}
function bkStartB() { if (!BK.steps.length) return; const nom = (BK.nom || '').trim() || 'Séance vélo'; closeSheet(); bkGo({ nom, sport: 'velo', bike: BK.steps, tplId: BK.id }); }
/* ---------- 3. Export Zwift (.zwo) ---------- */
function zwoXml(nom, steps) {
  const r = x => (x / 100).toFixed(2), c = o => o.c ? ` Cadence="${o.c}"` : '', E = t => String(t).replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));
  const body = steps.map((x, i) => {
    if (x.k === 'rep') return x.off ? `    <IntervalsT Repeat="${x.n}" OnDuration="${x.on.s}" OffDuration="${x.off.s}" OnPower="${r(x.on.p)}" OffPower="${r(x.off.p)}"${x.on.c ? ` Cadence="${x.on.c}"` : ''}${x.off.c ? ` CadenceResting="${x.off.c}"` : ''}/>` : Array.from({ length: x.n }, () => `    <SteadyState Duration="${x.on.s}" Power="${r(x.on.p)}"${c(x.on)}/>`).join('\n');
    if (x.p2 != null) return `    <${x.k === 'wu' && i === 0 ? 'Warmup' : x.k === 'cd' && i === steps.length - 1 ? 'Cooldown' : 'Ramp'} Duration="${x.s}" PowerLow="${r(x.p)}" PowerHigh="${r(x.p2)}"${c(x)}/>`;
    return `    <SteadyState Duration="${x.s}" Power="${r(x.p)}"${c(x)}/>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<workout_file>\n  <author>Bogatyr</author>\n  <name>${E(nom)}</name>\n  <description>${E(bkText(steps))}</description>\n  <sportType>bike</sportType>\n  <tags/>\n  <workout>\n${body}\n  </workout>\n</workout_file>\n`;
}
async function bkZwo(b) {
  const nom = ((b && b.nom) || 'Seance velo').trim(), file = new File([zwoXml(nom, b.steps || b.bike)], nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '_') + '.zwo', { type: 'application/xml' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nom }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast('⬇️ Fichier .zwo prêt : à copier dans Zwift › Workouts (ou à importer dans une appli de home-trainer compatible)', 5000);
}
function bkGo(sess) {
  const steps = sess.bike || []; if (!steps.length) return;
  BKL = { nom: sess.nom || 'Séance vélo', steps, G: bkSegs(steps), el: 0, run: false, adj: 0, last: 0, beeped: -1, tplId: sess.tplId || sess.id || null, f: ftpX(), src: sess.src || null };
  BKL.T = BKL.G.reduce((a, g) => a + g.s, 0);
  let d = $('#bkL'); if (!d) { d = document.createElement('div'); d.id = 'bkL'; document.body.appendChild(d); }
  d.className = 'bk-live'; awakeOn(); bkLRender(); bkPlay(true);
}
function bkPlay(on) { BKL.run = on != null ? on : !BKL.run; BKL.last = performance.now(); clearInterval(BKL.iv); if (BKL.run) BKL.iv = setInterval(bkTick, 250); bkLRender(); }
function bkTick() {
  if (!BKL) return; const now = performance.now(), dt = (now - BKL.last) / 1000; BKL.last = now; if (!BKL.run) return;
  const i0 = bkIdx(); BKL.el = Math.min(BKL.T, BKL.el + dt); const i = bkIdx(), g = BKL.G[i], left = g.t0 + g.s - BKL.el;
  if (left <= 3.05 && left > 0 && BKL.beeped !== i * 10 + Math.ceil(left)) { BKL.beeped = i * 10 + Math.ceil(left); beep(660, 90); }
  if (i !== i0) { beep(990, 350); haptic([60, 40, 60]); bkSay(BKL.G[i]); }
  if (BKL.el >= BKL.T) { beep(990, 600); return bkEnd(true); }
  bkLUpd();
}
function bkSay(g) { if (!S.bkVoice || !window.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(`${g.lab}, ${bkW(segP(g, 0) + BKL.adj, BKL.f)} watts, ${Math.round(g.s / 60) || g.s + ' secondes'}${g.s >= 60 ? ' minutes' : ''}`); u.lang = 'fr-FR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
function bkSkip(d) { const i = bkIdx(), g = BKL.G[clamp(i + d, 0, BKL.G.length - 1)]; BKL.el = d < 0 && BKL.el - BKL.G[i].t0 > 5 ? BKL.G[i].t0 : g.t0 + (d > 0 && i === BKL.G.length - 1 ? g.s : 0); bkLRender(); }
function bkAdjI(d) { BKL.adj = clamp(BKL.adj + d, -30, 30); bkLUpd(); haptic(4); }
function bkLRender() {
  const d = $('#bkL'); if (!d || !BKL) return;
  d.innerHTML = `<div class="bk-top"><button class="btn sm ghost" onclick="bkEnd(false)">✕ Terminer</button><b class="bk-nm">${esc(BKL.nom)}</b><button class="btn sm ghost" onclick="S.bkVoice=!S.bkVoice;save();bkLRender()">${S.bkVoice ? '🔊' : '🔈'}</button></div>
    <div class="bk-zone" id="bkZ"><div class="bk-lab" id="bkLab"></div><div class="bk-w"><span id="bkWt"></span><small>W</small></div><div class="bk-rg" id="bkRg"></div><div class="bk-left" id="bkLf"></div><div class="bk-bar"><i id="bkBr"></i></div></div>
    <div class="bk-next" id="bkNx"></div>
    <div class="card" style="padding:10px;margin:10px 0" id="bkPf"></div>
    <div class="bk-tot"><div><small>Écoulé</small><b id="bkEl"></b></div><div><small>Restant</small><b id="bkRm"></b></div><div><small>Intensité</small><b id="bkAj"></b></div></div>
    <div class="bk-ctrl"><button class="btn" onclick="bkAdjI(-5)">−5 %</button><button class="btn" onclick="bkSkip(-1)">⏮</button><button class="btn pri bk-pp" onclick="bkPlay()">${BKL.run ? '⏸' : '▶️'}</button><button class="btn" onclick="bkSkip(1)">⏭</button><button class="btn" onclick="bkAdjI(5)">+5 %</button></div>
    <p class="mu tiny" style="text-align:center;margin-top:8px">FTP ${BKL.f} W${ftpW() ? '' : ' (par défaut)'} · bips 3 s avant chaque changement · « −5 % / +5 % » ajuste toute la suite</p>`;
  bkLUpd();
}
function bkLUpd() {
  if (!BKL || !$('#bkWt')) return; const i = bkIdx(), g = BKL.G[i], u = (BKL.el - g.t0) / g.s, p = segP(g, u) + BKL.adj, z = bz(p), w = bkW(p, BKL.f), nx = BKL.G[i + 1];
  $('#bkZ').style.setProperty('--zc', z[3]); $('#bkLab').textContent = `${g.lab} · ${z[1]} ${z[2]}`; $('#bkWt').textContent = w;
  $('#bkRg').textContent = `${Math.round(w * .97)}–${Math.round(w * 1.03)} W · ${Math.round(p)} % FTP${g.c ? ' · cadence ' + g.c + ' rpm' : ''}`;
  $('#bkLf').textContent = bkClk(g.t0 + g.s - BKL.el); $('#bkBr').style.width = Math.min(100, u * 100) + '%';
  $('#bkNx').innerHTML = nx ? `Ensuite : <b>${esc(nx.lab)}</b> · ${durTx(nx.s)} à <b>${bkW(segP(nx, 0) + BKL.adj, BKL.f)} W</b>${nx.c ? ' · ' + nx.c + ' rpm' : ''}` : 'Dernier bloc 💪';
  $('#bkEl').textContent = bkClk(BKL.el); $('#bkRm').textContent = bkClk(BKL.T - BKL.el); $('#bkAj').textContent = (BKL.adj > 0 ? '+' : '') + BKL.adj + ' %';
  if (!BKL.pfT || performance.now() - BKL.pfT > 2000) { BKL.pfT = performance.now(); $('#bkPf').innerHTML = bkSvg(BKL.steps, BKL.el, 60); }
}
async function bkEnd(done) {
  if (!BKL) return; if (!done && BKL.el < 60 && !await ask('Quitter sans enregistrer ?')) return;
  if (!done && BKL.el >= 60 && !await ask('Terminer la séance maintenant ?')) return;
  clearInterval(BKL.iv); BKL.run = false; awakeOff(); try { speechSynthesis.cancel(); } catch (e) {}
  const d = $('#bkL'); if (d) d.remove(); if (BKL.el < 60) { BKL = null; return; }
  /* puissance prévue sur la partie réellement roulée = valeur proposée, modifiable */
  let e = 0, q = 0, T = 0; for (const g of BKL.G) { for (let k = 0; k < g.s && g.t0 + k < BKL.el; k += 5) { const dt = Math.min(5, g.s - k, BKL.el - g.t0 - k), w = BKL.f * (segP(g, k / g.s) + BKL.adj) / 100; e += w * dt; q += w ** 4 * dt; T += dt; } }
  BKL.pAvg = Math.round(e / T); BKL.pNp = Math.round(Math.pow(q / T, .25));
  sheet(`<h2>🏁 Séance terminée</h2><p class="mu small">${esc(BKL.nom)} · ${hmin(Math.round(BKL.el / 60))}${done ? ' · complète ✅' : ` · ${Math.round(BKL.el / BKL.T * 100)} % réalisée`}</p>
    <p class="mu tiny">Valeurs proposées d’après les cibles : corrige-les avec celles de ton compteur ou home-trainer si tu les as.</p>
    <div class="grid2"><label class="f">Puissance moyenne (W)<input class="in" id="beA" inputmode="numeric" value="${BKL.pAvg}"></label><label class="f">Puissance normalisée (W)<input class="in" id="beN" inputmode="numeric" value="${BKL.pNp}"></label>
    <label class="f">Fréquence cardiaque moy.<input class="in" id="beH" inputmode="numeric" placeholder="facultatif"></label><label class="f">Cadence moyenne<input class="in" id="beC" inputmode="numeric" placeholder="facultatif"></label></div>
    <label class="f">Ressenti (effort)</label>${rpeBtns('beR', done ? 7 : 6)}
    <label class="f">Note<input class="in" id="beT" placeholder="sensations, matériel…"></label>
    <button class="btn pri w" style="margin-top:10px" onclick="bkSaveSess()">Enregistrer la séance</button>`);
}
function bkSaveSess() {
  if (!BKL) return; const n = id => { const v = +String(($(id) || {}).value || '').replace(',', '.'); return v > 0 ? Math.round(v) : 0; };
  const s = { id: uid(), date: today(), ts: Date.now(), sport: 'velo', nom: BKL.nom, dur: Math.max(1, Math.round(BKL.el / 60)), rpe: +(($('#beR') || {}).value) || 6, notes: (($('#beT') || {}).value || '').slice(0, 300),
    bike: BKL.steps, pw: { avg: n('#beA'), np: n('#beN'), hr: n('#beH') || undefined, cad: n('#beC') || undefined, ftp: ftpW() || undefined, src: 'seance' } };
  if (!s.pw.avg) delete s.pw; if (s.pw && !s.pw.np) s.pw.np = s.pw.avg;
  if (BKL.src && BKL.src.type === 'prog' && S.prog) { s.prog = S.prog.id; if (!S.prog.done.includes(BKL.src.key)) S.prog.done.push(BKL.src.key); }
  BKL = null; closeSheet(); addSession(s);
}
function pwSeries(pts) {
  if (!pts || pts.length < 10) return null; const t0 = pts[0][0], n = Math.min(6 * 3600, Math.round(pts.at(-1)[0] - t0) + 1); if (n < 10) return null;
  const a = new Float32Array(n); let j = 0; for (let s = 0; s < n; s++) { while (j + 1 < pts.length && pts[j + 1][0] - t0 <= s) j++; const gap = s - (pts[j][0] - t0); a[s] = gap > 5 ? 0 : pts[j][1]; } return a;
}
function pwStats(pts) {
  const a = pwSeries(pts); if (!a) return null; const n = a.length, best = {};
  let sum = 0, mx = 0; for (let i = 0; i < n; i++) { sum += a[i]; if (a[i] > mx) mx = a[i]; }
  for (const [d] of PB_K) { if (d > n) break; let s = 0, b = 0; for (let i = 0; i < n; i++) { s += a[i]; if (i >= d) s -= a[i - d]; if (i >= d - 1 && s > b) b = s; } best[d] = Math.round(b / d); }
  let q = 0, c = 0, s30 = 0; for (let i = 0; i < n; i++) { s30 += a[i]; if (i >= 30) s30 -= a[i - 30]; if (i >= 29) { q += Math.pow(s30 / 30, 4); c++; } }
  return { avg: Math.round(sum / n), np: c ? Math.round(Math.pow(q / c, .25)) : Math.round(sum / n), max: Math.round(mx), best };
}
/* appliqué aux activités importées (fichier .fit ou Strava) */
function pwApply(s, a) {
  if (!s || !a) return s; let P = null;
  if (a.pws && a.pws.length > 30) P = pwStats(a.pws);
  if (P || a.pw || a.np) s.pw = { avg: Math.round(a.pw || (P && P.avg) || 0), np: Math.round(a.np || (P && P.np) || a.pw || 0), max: Math.round(a.pmax || (P && P.max) || 0) || undefined, cad: a.cad ? Math.round(a.cad) : a.cads && a.cads.length ? Math.round(a.cads.filter(x => x > 0).reduce((x, y) => x + y, 0) / Math.max(1, a.cads.filter(x => x > 0).length)) : undefined, best: (P && P.best) || a.best || undefined, ftp: ftpW() || undefined, src: s.ext ? s.ext.src : 'fichier' };
  if (s.pw && !s.pw.avg) delete s.pw;
  return s;
}
/* saisie à la main (compteur, home-trainer) */
function pwForm(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const p = s.pw || {}, b = p.best || {};
  sheet(`<h2>⚡ Puissance de la sortie</h2><p class="mu small">${esc(s.nom || 'Vélo')} · ${fmtDate(s.date)} · ${hmin(s.dur || 0)}</p>
    <div class="grid2"><label class="f">Puissance moyenne (W)<input class="in" id="pfA" inputmode="numeric" value="${p.avg || ''}"></label><label class="f">Normalisée NP (W)<input class="in" id="pfN" inputmode="numeric" value="${p.np || ''}"></label>
    <label class="f">Puissance max (W)<input class="in" id="pfM" inputmode="numeric" value="${p.max || ''}"></label><label class="f">Cadence moy. (rpm)<input class="in" id="pfC" inputmode="numeric" value="${p.cad || ''}"></label>
    <label class="f">FC moyenne<input class="in" id="pfH" inputmode="numeric" value="${p.hr || (s.ext && s.ext.hr) || ''}"></label><label class="f">Dénivelé D+ (m)<input class="in" id="pfD" inputmode="numeric" value="${s.deniv || ''}"></label></div>
    <details class="card" style="margin-top:8px"><summary><b>Meilleures valeurs (facultatif)</b></summary><div class="grid3" style="margin-top:8px">${PB_K.map(([k, l]) => `<label class="f">${l}<input class="in" id="pfB${k}" inputmode="numeric" value="${b[k] || ''}"></label>`).join('')}</div></details>
    <button class="btn pri w" style="margin-top:10px" onclick="pwFormSave('${s.id}')">Enregistrer</button>`);
}
function pwFormSave(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const n = (k, mx = 3000) => { const v = Math.round(+String(($('#' + k) || {}).value || '').replace(',', '.')); return v > 0 && v <= mx ? v : 0; };
  const avg = n('pfA'), best = {}; PB_K.forEach(([k]) => { const v = n('pfB' + k); if (v) best[k] = v; });
  if (avg && avg > 1500) return toast('Puissance moyenne improbable');
  s.pw = avg ? { ...(s.pw || {}), avg, np: n('pfN') || avg, max: n('pfM') || undefined, cad: n('pfC', 250) || undefined, hr: n('pfH', 230) || undefined, best: Object.keys(best).length ? best : (s.pw || {}).best, ftp: (s.pw || {}).ftp || ftpW() || undefined, src: (s.pw || {}).src || 'saisie' } : undefined;
  if (!s.pw) delete s.pw; const dp = n('pfD', 15000); if (dp) s.deniv = dp;
  save(); closeSheet(); openSession(id); toast('⚡ Puissance enregistrée');
}
/* bloc affiché dans la fiche d’une séance */
function pwBox(s) {
  if (s.sport !== 'velo' && !s.pw && !s.bike) return '';
  const p = s.pw, T = tssOf(s), f = (p && p.ftp) || ftpW(), w = bodyKg(); let h = '';
  if (s.bike) h += `<div class="card" style="margin-top:10px;padding:12px"><div class="mu tiny" style="margin-bottom:6px">Séance structurée</div>${bkSvg(s.bike, null, 60)}<div class="mu tiny" style="margin-top:6px">${esc(bkText(s.bike))}</div><div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="closeSheet();bkGo(S.sessions.find(x=>x.id==='${s.id}'))">▶️ Refaire</button><button class="btn sm ghost" onclick="bkZwo({nom:'${esc(String(s.nom || 'Seance').replace(/'/g, ''))}',steps:S.sessions.find(x=>x.id==='${s.id}').bike})">⬇️ Zwift</button></div></div>`;
  if (p && p.avg) {
    const IF = f ? (p.np || p.avg) / f : 0;
    h += `<div class="grid3" style="margin-top:10px"><div class="kpi"><div class="l">Puiss. moy.</div><div class="v">${p.avg}<small> W</small></div></div><div class="kpi"><div class="l">Normalisée</div><div class="v">${p.np || p.avg}<small> W</small></div></div><div class="kpi"><div class="l">TSS${T.est ? ' (estimé)' : ''}</div><div class="v">${T.tss}</div></div>
      ${IF ? `<div class="kpi"><div class="l">IF</div><div class="v">${fr(IF, 2)}</div></div>` : ''}${w ? `<div class="kpi"><div class="l">W/kg (NP)</div><div class="v">${fr((p.np || p.avg) / w, 2)}</div></div>` : ''}<div class="kpi"><div class="l">Travail</div><div class="v">${Math.round(p.avg * (s.dur || 0) * 60 / 1000)}<small> kJ</small></div></div>
      ${p.max ? `<div class="kpi"><div class="l">Max</div><div class="v">${p.max}<small> W</small></div></div>` : ''}${p.cad ? `<div class="kpi"><div class="l">Cadence</div><div class="v">${p.cad}<small> rpm</small></div></div>` : ''}${p.hr ? `<div class="kpi"><div class="l">FC moy.</div><div class="v">${p.hr}</div></div>` : ''}</div>
      ${p.best && Object.keys(p.best).length ? `<div class="bk-zt" style="margin-top:8px">${PB_K.filter(([k]) => p.best[k]).map(([k, l]) => `<span><b>${l}</b> ${p.best[k]} W</span>`).join('')}</div>` : ''}`;
  } else if (s.sport === 'velo') h += `<div class="mu small" style="margin-top:10px">Charge estimée : <b>${T.tss} TSS</b> (d’après la durée et le ressenti)</div>`;
  if (s.sport === 'velo') h += `<button class="btn sm${p ? ' ghost' : ''} w" style="margin-top:8px" onclick="pwForm('${s.id}')">⚡ ${p ? 'Modifier' : 'Ajouter'} la puissance</button>`;
  return h;
}
function tssOf(s) {
  const h = (+s.dur || 0) / 60; if (!h) return { tss: 0, est: true };
  const p = s.pw, f = (p && p.ftp) || ftpW();
  if (p && (p.np || p.avg) && f) { const IF = (p.np || p.avg) / f; return { tss: Math.round(h * IF * IF * 100), IF, est: false }; }
  if (s.bike && f) { const st = bkStats(s.bike, f), k = Math.min(1, (s.dur * 60) / st.sec); return { tss: Math.round(st.tss * k), IF: st.IF, est: true }; }
  const IF = IF_RPE[clamp(Math.round(rpeOf(s)), 0, 10)] || .7, fac = s.sport === 'muscu' ? .6 : ['mobilite', 'yoga', 'marche'].includes(s.sport) ? .4 : 1;
  return { tss: Math.round(h * IF * IF * 100 * fac), IF, est: true };
}
/* CTL (forme, 42 j), ATL (fatigue, 7 j), TSB (fraîcheur = forme − fatigue de la veille) */
function pmc(days = 90, sport) {
  const N = days + 120, d0 = new Date(); d0.setHours(12, 0, 0, 0); d0.setDate(d0.getDate() - N + 1);
  const by = {}; S.sessions.forEach(s => { if (!sport || s.sport === sport) by[s.date] = (by[s.date] || 0) + tssOf(s).tss; });
  let ctl = 0, atl = 0; const out = [];
  for (let i = 0; i < N; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); const k = ymd(d), t = by[k] || 0, tsb = ctl - atl; ctl += (t - ctl) / 42; atl += (t - atl) / 7; if (i >= N - days) out.push({ d: k, tss: t, ctl, atl, tsb }); }
  return out;
}
function tsbTxt(v) { return v > 25 ? ['Très frais', 'Repos prolongé : la forme commence à baisser.', '#3b82f6'] : v > 5 ? ['Frais', 'Idéal pour une course ou un test.', '#22c55e'] : v > -10 ? ['Équilibré', 'Bonne zone pour s’entraîner normalement.', '#94a3b8'] : v > -30 ? ['Fatigue productive', 'Tu construis de la forme : récupère bien.', '#f59e0b'] : ['Surcharge', 'Risque de blessure ou de maladie : lève le pied quelques jours.', '#ef4444']; }
function pmcSvg(P) {
  const W = 340, H = 150, n = P.length, mx = Math.max(30, ...P.map(p => Math.max(p.ctl, p.atl))), mn = Math.min(-30, ...P.map(p => p.tsb)), y = v => 8 + (mx - v) / (mx - mn) * (H - 16), x = i => i / (n - 1) * W;
  const line = (k, c, w) => `<polyline fill="none" stroke="${c}" stroke-width="${w}" points="${P.map((p, i) => x(i).toFixed(1) + ',' + y(p[k]).toFixed(1)).join(' ')}"/>`;
  const bars = P.map((p, i) => p.tss ? `<rect x="${(x(i) - 1).toFixed(1)}" y="${y(Math.min(mx, p.tss / 3)).toFixed(1)}" width="2" height="${(y(0) - y(Math.min(mx, p.tss / 3))).toFixed(1)}" fill="currentColor" opacity=".18"/>` : '').join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="bk-svg" style="height:${H}px"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" opacity=".3"/>${bars}<polygon fill="#eab308" opacity=".22" points="0,${y(0)} ${P.map((p, i) => x(i).toFixed(1) + ',' + y(p.tsb).toFixed(1)).join(' ')} ${W},${y(0)}"/>${line('atl', '#ec4899', 1.6)}${line('ctl', '#3b82f6', 2.6)}</svg>
    <div class="bk-zt"><span style="--zc:#3b82f6"><i></i>Forme (CTL)</span><span style="--zc:#ec4899"><i></i>Fatigue (ATL)</span><span style="--zc:#eab308"><i></i>Fraîcheur (TSB)</span><span><i style="background:currentColor;opacity:.3"></i>TSS du jour</span></div>`;
}
function pmcCard() {
  const P = pmc(90), L2 = P.at(-1), wk = P.at(-8), first = S.sessions.reduce((a, x) => x.date < a ? x.date : a, today()), nd = daysSince(first) + 1, cal = nd < 42;
  // v18.3 : la forme part de zéro, donc les 6 premières semaines la fatigue paraît énorme et la « hausse trop rapide » est fausse → calibrage
  const ramp = cal ? 0 : L2.ctl - wk.ctl, T = cal ? ['En calibrage', `il faut 6 semaines d’historique pour un verdict fiable (${nd}/42 jours). Les courbes sont déjà justes, le verdict arrive ensuite.`, '#94a3b8'] : tsbTxt(L2.tsb);
  if (!S.sessions.some(s => daysSince(s.date) <= 90)) return '';
  return `<h3 class="sec">Forme · fatigue · fraîcheur</h3><div class="card"><div class="bk-kpis" style="margin-bottom:8px"><div><small>Forme</small><b style="color:#3b82f6">${Math.round(L2.ctl)}</b></div><div><small>Fatigue</small><b style="color:#ec4899">${Math.round(L2.atl)}</b></div><div><small>Fraîcheur</small><b style="color:${T[2]}">${L2.tsb > 0 ? '+' : ''}${Math.round(L2.tsb)}</b></div></div>
    <div class="small" style="margin-bottom:8px"><b style="color:${T[2]}">${T[0]}</b> · ${T[1]}${ramp > 8 ? `<br>⚠️ Forme en hausse de ${Math.round(ramp)} points en 7 jours : progression trop rapide (repère : 5 à 8 max).` : ''}</div>${pmcSvg(P)}
    <details class="bk-help"><summary>Comment ça se calcule ?</summary><div class="small">Chaque séance vaut un <b>TSS</b> (charge) : avec la puissance quand tu l’as (100 = 1 h à la FTP), sinon estimé avec la durée et le ressenti. <b>Forme</b> = moyenne sur 42 jours, <b>Fatigue</b> = moyenne sur 7 jours, <b>Fraîcheur</b> = forme − fatigue. Toutes tes activités comptent (la musculation un peu moins).</div></details></div>`;
}
/* courbe de puissance : records sur 5 s → 60 min, sur 90 jours et depuis toujours */
function pwCurve(days) {
  const R = {}; S.sessions.forEach(s => { if (!s.pw || (days && daysSince(s.date) > days)) return; const b = { ...(s.pw.best || {}) }; if (s.pw.np && s.dur >= 60 && !b[3600]) b[3600] = Math.min(s.pw.avg, s.pw.np); if (s.pw.max && !b[5]) b[5] = s.pw.max;
    Object.entries(b).forEach(([k, v]) => { if (v && (!R[k] || v > R[k].w)) R[k] = { w: v, d: s.date, id: s.id }; }); });
  return R;
}
function pwCurveCard() {
  const A = pwCurve(), R = pwCurve(90), w = bodyKg(); if (!Object.keys(A).length) return `<h3 class="sec">Courbe de puissance</h3><div class="card small mu">Importe des sorties avec capteur de puissance (fichier .fit ou Strava) ou saisis la puissance d’une sortie (⚡ dans la séance) pour voir tes records sur 5 s, 1, 5, 20 et 60 min.</div>`;
  const mx = Math.max(...Object.values(A).map(x => x.w)), r20 = R[1200] ? Math.round(R[1200].w * .95) : 0, f = ftpW();
  return `<h3 class="sec">Courbe de puissance</h3><div class="card"><div class="pwc">${PB_K.map(([k, l]) => { const a = A[k], r = R[k]; return `<div class="pwc-c"><div class="pwc-b"><i style="height:${a ? a.w / mx * 100 : 0}%" class="all"></i><i style="height:${r ? r.w / mx * 100 : 0}%"></i></div><b>${r ? r.w : '—'}</b><small>${l}${w && r ? '<br>' + fr(r.w / w, 1) + ' W/kg' : ''}</small></div>`; }).join('')}</div>
    <div class="mu tiny" style="margin-top:6px">Barre pleine : 90 derniers jours · barre claire : record absolu</div>
    ${r20 && (!f || r20 > f * 1.03) ? `<div class="tip" style="margin-top:8px">📈 Ton meilleur 20 min récent suggère une FTP d’environ <b>${r20} W</b>${f ? ` (actuelle : ${f} W)` : ''}. <a style="text-decoration:underline" onclick="S.perf=S.perf||{};S.perf.ftp=${r20};save();render();toast('FTP mise à jour : ${r20} W')">Mettre à jour</a></div>` : ''}</div>`;
}
/* description lisible (watts si FTP connue) pour la liste du programme */
function bkHuman(steps) {
  const f = ftpW(), P = p => f ? `${bkW(p)} W` : `${p} % FTP`, d = s => s >= 3600 ? hmin(Math.round(s / 60)) : s >= 60 ? Math.round(s / 60) + ' min' + (s % 60 ? ' ' + s % 60 : '') : s + ' s';
  return steps.map(x => x.k === 'rep' ? `${x.n} × ${d(x.on.s)} à ${P(x.on.p)}${x.on.c ? ' (' + x.on.c + ' tr/min)' : ''}${x.off ? `, récup ${d(x.off.s)}` : ''}` : x.k === 'wu' ? `échauffement ${d(x.s)}` : x.k === 'cd' ? `retour au calme ${d(x.s)}` : `${d(x.s)} ${bz(x.p)[2].toLowerCase()} (${P(x.p)})${x.c ? ' à ' + x.c + ' tr/min' : ''}`).join(' · ');
}
/* séances clés : [titre, texte de séance] selon le niveau l (1-4) et l’avancement pr (0-1) */
function bkQ(kind, l, pr) {
  const n = (a, b) => Math.max(1, Math.round(lerp(a, b, pr))), L4 = (...v) => v[l - 1];
  switch (kind) {
    case 'ss': { const d = L4(10, 12, 15, 20), tot = n(...L4([20, 36], [36, 50], [45, 60], [60, 90])); return ['Sweet spot', `15min ech, ${Math.max(2, Math.round(tot / d))}x${d}min ${L4(88, 89, 90, 92)}% r${L4(5, 5, 5, 4)}min, 10min calme`]; }
    case 'th': { const d = n(...L4([8, 10], [8, 12], [10, 15], [15, 20])), tot = n(...L4([16, 24], [20, 30], [30, 45], [40, 60])); return ['Seuil', `15min ech, ${Math.max(2, Math.round(tot / d))}x${d}min ${L4(97, 98, 100, 102)}% r${L4(5, 5, 4, 4)}min, 10min calme`]; }
    case 'ou': { const k = L4(3, 3, 4, 5), on = L4(2, 2, 2, 3); return ['Over-unders', `15min ech, ${setsTx(n(...L4([2, 2], [2, 3], [3, 4], [4, 5])), `${k}x${on}min 95% r1min ${L4(105, 106, 108, 112)}%`, '5min 50%')}, 10min calme`]; }
    case 'v30': return ['30/15', `20min ech, ${setsTx(n(...L4([1, 2], [2, 3], [3, 3], [3, 5])), `13x30s ${L4(115, 120, 125, 130)}% r15s 50%`)}, 10min calme`];
    case 'v4': { const d = L4(3, 4, 5, 5), r = n(...L4([4, 5], [4, 6], [5, 6], [6, 7])); return ['VO2max', `20min ech, ${r}x${d}min ${L4(110, 112, 115, 118)}% r${L4(3, 3, 2.5, 2.5)}min, 10min calme`.replace('r2.5min', 'r2min30')]; }
    case 'spr': return ['Endurance + sprints', `15min ech, 20min 68%, ${n(...L4([4, 6], [5, 8], [6, 8], [8, 12]))}x12s ${L4(160, 170, 180, 190)}% cad 110 r4min45 55%, 15min 68%, 10min calme`];
    case 'force': { const d = n(...L4([4, 5], [5, 6], [6, 8], [8, 10])); return ['Force-vélocité', `15min ech, ${n(...L4([3, 4], [4, 5], [4, 6], [5, 6]))}x${d}min ${L4(80, 82, 85, 88)}% cad ${L4(65, 60, 55, 50)} r4min, 10min calme`]; }
    case 'climb': { const d = n(...L4([8, 10], [10, 12], [12, 15], [15, 20])), tot = n(...L4([20, 30], [30, 40], [40, 60], [60, 80])); return ['Ascensions au seuil', `15min ech, ${Math.max(2, Math.round(tot / d))}x${d}min ${L4(93, 95, 97, 100)}% cad 72 r5min, 10min calme`]; }
    case 'tempo': { const d = L4(15, 20, 20, 30), tot = n(...L4([30, 45], [40, 60], [60, 80], [80, 120])); return ['Tempo', `15min ech, ${Math.max(2, Math.round(tot / d))}x${d}min ${L4(80, 82, 83, 85)}% r5min, 10min calme`]; }
    case 'ttp': { const d = n(...L4([10, 15], [15, 20], [20, 25], [20, 30])), tot = n(...L4([30, 40], [40, 50], [50, 70], [70, 100])); return ['Allure CLM en position', `15min ech, ${Math.max(2, Math.round(tot / d))}x${d}min ${L4(88, 90, 92, 94)}% cad 92 r3min, 10min calme`]; }
    case 'race': return ['Relances de course', `20min ech, ${setsTx(n(...L4([2, 2], [2, 3], [3, 3], [3, 4])), `${L4(6, 8, 10, 12)}x40s ${L4(130, 135, 140, 150)}% r20s 70%`, '4min 55%')}, 5min 60%, ${L4(4, 5, 6, 8)}x12s 180% r1min 60%, 10min calme`];
    case 'test': return ['Retest FTP', BK_PRESETS.find(p => /Test FTP/.test(p[0]))[1]];
    case 'open': return ['Ouverture (veille d’objectif)', '15min ech, 15min 65%, 3x1min 110% r2min, 10min calme'];
  }
}
function longTx(m, g, l) {
  const ex = { cyclo: `${l >= 3 ? 3 : 2}x15min 82% r5min 65%`, climb: `${l >= 3 ? 3 : 2}x12min 92% cad 75 r6min 65%`, tt: `2x15min 88% cad 92 r5min 65%` }[g];
  const used = ex ? bkStats(bkParse(ex)).sec / 60 : 0;
  if (!ex || m < used + 70) return ['Sortie longue', `15min 55-68% ech, ${Math.max(20, m - 25)}min 68%, 10min calme`];
  const a = Math.max(15, Math.round((m - 25 - used) / 2));
  return ['Sortie longue', `15min 55-68% ech, ${a}min 68%, ${ex}, ${a}min 68%, 10min calme`];
}
function buildBikePlan(c) {
  const g = BIKE_GOAL[c.goal] ? c.goal : 'ftp', l = clamp(+c.lvl || bikeLvl(), 1, 4), N = clamp(+c.weeks || 8, 4, 24), D0 = clamp(+c.days || 4, 3, 7), D = Math.min(D0, [0, 4, 5, 6, 7][l]), ev = BK_EVENT.includes(g), tap = ev && N >= 8 ? 2 : ev ? 1 : 0;
  const goal = g === 'block' && l < 3 ? 'vo2' : g, weeks = [], curve = [];
  for (let k = 0; k < N; k++) {
    const bw = N - tap - (ev ? 0 : 1), pr = k / Math.max(1, bw - 1), taper = k >= N - tap, last = !ev && k === N - 1, cyc = k % 4;
    const blockWk = goal === 'block' && cyc === 1 && !taper && !last, recWk = !last && !taper && (goal === 'block' ? cyc === 2 : cyc === 3);
    const lf = taper ? (k === N - 1 ? .45 : .6) : recWk && !last ? .6 : .92 + .06 * cyc;
    const Hw = lerp(...BL[l].h, pr) * lf;
    let pat = DAYS_PAT[D].slice(); if (l === 1) pat = pat.map(x => x === 'Q2' ? 'E' : x);
    const strength = l >= 2 && D >= 5 && pr < .5 && !taper && !blockWk;
    const out = [];
    if (last) { out.push(['E', ...['Endurance', endTx(60)]], ['K', ...bkQ('test', l, 1)]); }
    else if (blockWk) { for (let i = 0; i < Math.min(D, 6); i++) out.push(i < 5 ? ['K', `Bloc choc ${i + 1}/5 · 30/15`, `20min ech, ${setsTx(l >= 4 ? 5 : 4, `13x30s ${l >= 4 ? 130 : 125}% r15s 50%`)}, 10min calme`] : ['R', 'Récupération', '45min 50% cad 95']); }
    else pat.forEach((x, i) => {
      if (x === 'Q1' || x === 'Q2' || x === 'T') { let kd = BK_PLAN[goal][x === 'Q1' ? 0 : x === 'Q2' ? 1 : 2]; if (goal === 'ftp' && x === 'Q1' && pr >= .5) kd = 'th'; if (goal === 'cyclo' && x === 'Q1' && pr >= .5) kd = 'th'; if (goal === 'cyclo' && x === 'Q2' && l < 3) kd = 'tempo';
        if (recWk && x !== 'Q1') return out.push(['E', 'Endurance', '']); let K = bkQ(kd, l, taper ? .3 : pr);
        if (l === 4 && cyc === 2 && x === 'Q2' && !taper) K = BK_DEFI[goal];
        if (taper && k === N - 1 && x === 'Q2') K = bkQ('open', l, 1);
        out.push(['K', ...K]); }
      else if (x === 'R') out.push(strength ? ['M'] : ['R', 'Récupération', `${l <= 2 || taper ? 30 : 45}min 50% cad 95`]);
      else out.push([x, x === 'L' ? 'Sortie longue' : 'Endurance', '']);
    });
    /* durées : les séances clés ont leur durée propre, le reste du temps de la semaine va aux sorties d’endurance (45 % à la sortie longue) */
    const fixed = out.reduce((a, o) => a + (o[0] === 'K' || o[0] === 'R' ? bkStats(bkParse(o[2])).sec / 60 : o[0] === 'M' ? 60 : 0), 0), rest = Math.max(0, Hw * 60 - fixed);
    const nE = out.filter(o => o[0] === 'E').length, hasL = out.some(o => o[0] === 'L');
    const eMin = l <= 2 || taper ? 30 : 45; let Lm = Math.round(clamp(hasL ? rest * (nE ? .45 : 1) : 0, l === 1 || taper ? 45 : 60, lerp(...BL[l].L, pr) * Math.max(lf, .6)) / 5) * 5; const Em = Math.round(clamp(nE ? (rest - (hasL ? Lm : 0)) / nE : 0, eMin, l >= 3 ? 150 : 105) / 5) * 5;
    Lm = Math.max(Lm, Math.min(Em + 20, Math.round(lerp(...BL[l].L, pr) * Math.max(lf, .6) / 5) * 5)); let tot = 0; const used = {};
    const wk = out.map((o, i) => {
      let t, tx, sport = 'velo';
      if (o[0] === 'M') { tot += 60; return { ...JSON.parse(JSON.stringify(MUSCU_VELO)), nom: `Sem. ${k + 1} · Musculation cycliste`, key: `${k}-${i}`, week: k + 1, ph: 'V' }; }
      if (o[0] === 'L') [t, tx] = longTx(Lm, goal, l); else if (o[0] === 'E') { used.E = (used.E || 0) + 1; t = used.E > 1 ? `Endurance ${used.E}` : 'Endurance'; tx = endTx(Em); } else [t, tx] = [o[1], o[2]];
      let steps = bkParse(tx); if (taper && o[0] === 'K' && !/Ouverture/.test(t)) steps = bkTrim(steps, k === N - 1 ? .5 : .6); const st = bkStats(steps); tot += st.sec / 60;
      let nm = `Sem. ${k + 1} · ${t}${taper ? ' (affûtage)' : recWk ? ' (allégée)' : ''}`; while (used[nm]) nm += ' ·'; used[nm] = 1;
      return { nom: nm, sport, key: `${k}-${i}`, week: k + 1, ph: taper || recWk ? 'D' : 'V', bike: steps, blocks: [{ t, d: bkHuman(steps) + ` · ${hmin(Math.round(st.sec / 60))}, TSS ≈ ${st.tss}` }] };
    });
    curve.push({ h: +(tot / 60).toFixed(1), ph: taper ? 'T' : recWk ? 'D' : blockWk ? 'B' : pr < .4 ? 'base' : pr < .75 ? 'dev' : 'spe' });
    weeks.push(wk);
  }
  const G = BIKE_GOAL[g];
  return { id: c.id || 'bikeplan', nom: `${c.id ? '' : 'Mon plan · '}${G[0]} · ${PLV[l]}`, obj: 'endurance', niv: l, sem: N, freq: D, mat: 'velo', ic: '🚴', curve, cfg: { kind: 'bike', goal: g, lvl: l },
    desc: `${N} semaines, ${D} séances par semaine${D < D0 ? ` (${D0} demandées : ${D} au maximum conseillées à ce niveau pour bien récupérer)` : ''}, niveau ${PLV[l].toLowerCase()} : ${G[1].charAt(0).toLowerCase() + G[1].slice(1)}. ${tap ? `Affûtage de ${tap} semaine${tap > 1 ? 's' : ''} avant l’objectif.` : 'Retest FTP à la fin.'}${goal !== g ? ' (Bloc choc réservé aux niveaux confirmé et élite : remplacé ici par le programme VO2max.)' : ''}`,
    prog: `Cycles de 3 semaines de charge croissante puis 1 semaine allégée (−40 %). Toutes les séances sont guidées en watts et exportables vers Zwift. ${l === 4 ? 'Niveau élite : une séance « Défi » toutes les 4 semaines pour pousser tes limites.' : ''} Si une séance est ratée, ne la rattrape pas : passe à la suivante.`,
    sci: G[2], weeks };
}
function bpSci() { const g = $('#bpG').value, e = $('#bpSci'); if (e) e.innerHTML = `<b>${esc(BIKE_GOAL[g][1])}</b><br><span class="mu tiny">🔬 ${esc(BIKE_GOAL[g][2])}</span>`; }
/* courbe de charge du plan (heures par semaine, couleur = phase) */
function planCurveSvg(C) {
  if (!C || !C.length) return ''; const W = 340, H = 80, mx = Math.max(...C.map(c => c.h)), bw = W / C.length, col = { base: '#3b82f6', dev: '#22c55e', spe: '#f97316', D: '#64748b', T: '#a855f7', B: '#ef4444', race: '#eab308' };
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="bk-svg" style="height:${H + 14}px">${C.map((c, i) => `<rect x="${(i * bw + 1).toFixed(1)}" y="${(H - c.h / mx * H).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${(c.h / mx * H).toFixed(1)}" rx="2" fill="${col[c.ph] || 'var(--ac)'}"/>`).join('')}<text x="0" y="${H + 12}" font-size="10" fill="currentColor">S1</text><text x="${W}" y="${H + 12}" font-size="10" fill="currentColor" text-anchor="end">S${C.length} · max ${String(mx).replace('.', ',')} h</text></svg>
    <div class="bk-zt">${[['base', 'Fondations'], ['dev', 'Développement'], ['spe', 'Spécifique'], ['B', 'Bloc choc'], ['D', 'Allégée'], ['T', 'Affûtage'], ['race', 'Course']].filter(([k]) => C.some(c => c.ph === k)).map(([k, l]) => `<span style="--zc:${col[k]}"><i></i>${l}</span>`).join('')}</div>`;
}
/* encart « science + courbe + adapter » dans la fiche d’un programme */
function planCfgHtml(p) {
  if (!p.cfg) return ''; const t = p.cfg.kind === 'tri', adj = p.cfg.kind === 'tri' || p.cfg.kind === 'bike';
  return `<div class="card" style="margin-top:10px;padding:12px"><div class="mu tiny" style="margin-bottom:6px;font-weight:700">COURBE DE CHARGE (heures / semaine)</div>${planCurveSvg(p.curve)}</div>
    ${p.sci ? `<div class="tip" style="margin-top:8px">🔬 <b>Fondé sur</b> : ${esc(p.sci)}</div>` : ''}${p.race ? `<div class="tip" style="margin-top:8px">🏁 <b>Plan de course</b> : ${p.race}</div>` : ''}
    ${adj ? '' : '<!--'}<button class="btn w" style="margin-top:8px" onclick="closeSheet();setTimeout(()=>${t ? `triPlanForm('${p.cfg.dist || ''}')` : `bikePlanForm('${p.cfg.goal}')`},250)">⚙️ ${t ? 'Modifier mes temps / ma course' : 'Adapter à mon niveau, mes semaines, mes séances'}</button>${adj ? '' : '-->'}`;
}
function buildTriPlan(c) {
  const d = TRI[c.dist] ? c.dist : 'M', T = TRI[d], N = clamp(+c.weeks || T[4], 6, 30), n = clamp(+c.sess || 7, 4, 12), lv = triLevels(c), l = clamp(+c.lvl || lv.lvl, 1, 4);
  const f = +c.ftp || ftpW() || 0, Wb = p => f ? `${Math.round(f * p / 100)} W` : `${p} % FTP`;
  const css = c.s400 ? c.s400 / 4 + 2 : [0, 125, 108, 95, 82][l], P10 = (lv.r10 || [0, 3300, 2880, 2460, 2100][l]) / 10;
  const rp = { E: P10 * 1.27, M: P10 * TRI_RUNF[d], T: P10 * 1.02, V: P10 * .97 }, sp = x => tPace(x) + '/km';
  const tap = d === 'H' || d === 'IM' ? 2 : 1, bwk = N - tap, long = d === 'H' || d === 'IM', share = long ? { swim: .17, bike: .53, run: .3 } : { swim: .22, bike: .45, run: .33 };
  if (lv.lim) { share[lv.lim] += .05; const top = Object.entries(lv.L).sort((a, b) => b[1] - a[1])[0][0]; if (top !== lv.lim) share[top] -= .05; }
  const swimSess = (kind, min0) => { const min = clamp(min0, 30, [0, 45, 60, 75, 90][l] * (kind === 'speed' ? .8 : 1)), m = Math.round(min * 60 / (css + 12) * 100 / 50) * 50, main = Math.max(400, m - 500);
    const cs = Math.min(main, [0, 1000, 1500, 2000, 3000][l]), sv = Math.min(Math.round(main / 2 / 50), [0, 8, 12, 16, 20][l]), more = x => x >= 200 ? ` + ${Math.round(x / 100) * 100} m souple avec pull-buoy` : '';
    const Bk = kind === 'css' ? [`${Math.round(cs / 100)} × 100 m à ${tPace(css)}/100 m (allure CSS), récup 15 s${more(main - cs)}`, 'Natation · seuil (CSS)'] : kind === 'speed' ? [`${sv} × 50 m vite (${tPace(css - 6)}/100 m), récup 20 s${more(main - sv * 50)}`, 'Natation · vitesse et technique']
      : kind === 'open' ? [`${main} m continus à ${tPace(css + 6)}/100 m, en eau libre si possible (orientation toutes les 6-8 coups de bras)`, 'Natation · endurance longue'] : [`${Math.round(main / 200)} × 200 m à ${tPace(css + 8)}/100 m, récup 20 s, respiration tous les 3 temps`, 'Natation · endurance'];
    return { nom: Bk[1], sport: 'natation', dist: m, blocks: [{ t: 'Échauffement', d: '300 m souple + 4 × 50 m éducatifs (rattrapé, poings fermés)' }, { t: 'Corps de séance', d: Bk[0] }, { t: 'Retour au calme', d: '200 m souple, dos ou brasse' }] }; };
  const runSess = (kind, min, pr) => { const r = (a, b) => Math.max(1, Math.round(lerp(a, b, pr)));
    const B = kind === 'T' ? [`${r(3, l >= 3 ? 5 : 4)} × ${l >= 3 ? 8 : 6} min à ${sp(rp.T)} (seuil), récup 2 min trot`, 'Course · seuil'] : kind === 'V' ? [`${r(4, l >= 3 ? 6 : 5)} × ${l >= 3 ? 1000 : 800} m à ${sp(rp.V)} (allure 5 km), récup 2 min trot`, 'Course · VMA']
      : kind === 'M' ? [`${r(2, 3)} × ${Math.round(lerp(10, d === 'IM' || d === 'H' ? 25 : 15, pr))} min à ${sp(rp.M)} (allure triathlon), récup 3 min`, 'Course · allure de course'] : kind === 'L' ? [`${min} min à ${sp(rp.E)} (facile, aisance respiratoire)${pr > .5 && l >= 3 ? `, les 15 dernières à ${sp(rp.M)}` : ''}`, 'Course · sortie longue']
      : kind === 'H' ? [`10 × 45 s en côte vive, récup en descendant`, 'Course · côtes'] : [`${min} min à ${sp(rp.E)}${l >= 2 ? ' + 6 lignes droites de 20 s' : ''}`, 'Course · footing'];
    return { nom: B[1], sport: 'course', blocks: kind === 'L' || kind === 'E' ? [{ t: B[1].replace('Course · ', ''), d: B[0] }] : [{ t: 'Échauffement', d: `15 min à ${sp(rp.E)} + gammes` }, { t: 'Corps de séance', d: B[0] }, { t: 'Retour au calme', d: '10 min trot' }] }; };
  const bikeSess = (tx, nom, extra) => { const steps = bkParse(tx), st = bkStats(steps, f || 200); return { nom, sport: 'velo', bike: steps, blocks: [{ t: nom.replace('Vélo · ', ''), d: bkHuman(steps) + ` · TSS ≈ ${st.tss}` }, ...(extra ? [extra] : [])] }; };
  const weeks = [], curve = [];
  for (let k = 0; k < N; k++) {
    const pr = k / Math.max(1, bwk - 1), taper = k >= bwk, race = k === N - 1, cyc = k % 4, rec = !taper && cyc === 3, cph = taper ? 'spe' : pr < .4 ? 'base' : pr < .75 ? 'dev' : 'spe', ph = taper ? 'T' : rec ? 'D' : cph;
    const prK = taper ? .5 : pr, lf = race ? .45 : taper ? .6 : rec ? .6 : .92 + .06 * cyc, Hm = lerp(...TRI_H[d][l - 1], Math.min(1, pr)) * lf * 60;
    const B = Hm * share.bike, R = Hm * share.run, Sw = Hm * share.swim, IFr = lerp(...TRI_IF[d], pr), raceP = Math.round(IFr * 100);
    const bKey = cph === 'base' ? bkQ(l >= 3 ? 'ss' : 'tempo', l, pr * 2.5) : cph === 'dev' ? bkQ('th', l, (pr - .4) * 2.8) : [`Allure course vélo`, `15min ech, ${Math.round(lerp(2, 3, prK))}x${Math.round(lerp(d === 'IM' ? 30 : d === 'H' ? 20 : 10, d === 'IM' ? 60 : d === 'H' ? 40 : 20, prK) * (taper ? .6 : 1))}min ${raceP}% cad 88 r5min, 10min calme`];
    const lb = clamp(Math.round(B * .4 / 5) * 5, 60, [0, 150, 210, 270, 330][l] * (d === 'S' ? .6 : d === 'M' ? .75 : 1));
    const lr = clamp(Math.round(R * .38 / 5) * 5, 30, TRI_LR[d] * [0, .7, .8, .9, 1][l]);
    const list = [
      ['bk', () => bikeSess(bKey[1], `Vélo · ${bKey[0]}`)],
      ['rk', () => runSess(cph === 'base' ? (l >= 2 ? 'H' : 'E') : cph === 'dev' ? 'T' : 'M', 40, pr)],
      ['sk', () => swimSess('css', Math.max(35, Sw * .4))],
      ['lb', () => bikeSess(cph === 'spe' && d !== 'S' ? `15min ech, ${Math.max(20, Math.round((lb - 25) * .45))}min 68%, ${Math.max(15, Math.round((lb - 25) * .4))}min ${raceP}%, ${Math.max(5, Math.round((lb - 25) * .15))}min 65%, 10min calme` : endTx(lb), 'Vélo · sortie longue')],
      [cph === 'base' ? 're' : 'br', () => cph === 'base' ? runSess('E', clamp(Math.round(R * .2 / 5) * 5, 30, 60), pr) : bikeSess(`15min ech, ${Math.round(lerp(30, d === 'IM' ? 120 : d === 'H' ? 75 : 40, prK) * (taper ? .6 : 1))}min ${raceP}% cad 88, 5min 65%`, 'Enchaînement vélo → course', { t: '🏃 Juste après le vélo', d: `${Math.round(lerp(10, d === 'IM' ? 45 : d === 'H' ? 30 : 20, prK) * (taper ? .6 : 1))} min à ${sp(rp.M)} (allure triathlon) : change-toi en moins de 2 min` })],
      ['lr', () => runSess('L', lr, pr)],
      ['se', () => swimSess(cph === 'spe' ? 'open' : 'end', Math.max(35, Sw * .35))],
      ['be', () => bikeSess(endTx(Math.max(45, Math.round(B * .2 / 5) * 5)), 'Vélo · endurance')],
      ['r2', () => runSess(cph === 'base' ? 'E' : 'V', Math.max(30, Math.round(R * .2 / 5) * 5), pr)],
      ['sv', () => swimSess('speed', Math.max(30, Sw * .25))],
      [cph === 'base' && l >= 2 ? 'mu' : 'br2', () => cph === 'base' && l >= 2 ? { ...JSON.parse(JSON.stringify(MUSCU_VELO)), nom: 'Renforcement triathlète' } : bikeSess('45min 50% cad 95', 'Vélo · récupération')],
      ['r3', () => runSess('E', 30, pr)]];
    let pick = list.slice(0, n);
    if (lv.lim && n >= 6) { const extra = { swim: list[9], bike: list[7], run: list[8] }[lv.lim]; /* la séance en plus dans le point faible remplace la dernière de la liste */ if (!pick.includes(extra)) pick = [...pick.slice(0, n - 1), extra]; }
    if (race) pick = [['sv', () => swimSess('speed', 30)], ['op', () => { const o = bkQ('open', l, 1); return bikeSess(o[1], 'Vélo · ' + o[0]); }], ['rr', () => runSess('E', 20, 0)]];
    let tot = 0; const used = {};
    const wk = pick.map(([key, fn], i) => { const s = fn(); let nm = `Sem. ${k + 1} · ${s.nom}${taper && !race ? ' (affûtage)' : rec ? ' (allégée)' : ''}`; while (used[nm]) nm += ' ·'; used[nm] = 1;
      tot += s.bike ? bkStats(s.bike).sec / 60 : s.sport === 'natation' ? s.dist / 100 * (css + 12) / 60 + 10 : s.sport === 'muscu' ? 50 : (key === 'lr' ? lr : key === 'rk' ? 55 : 40);
      return { ...s, nom: nm, key: `${k}-${i}`, week: k + 1, ph: taper || rec ? 'D' : 'V' }; });
    if (race) wk.push({ nom: `Sem. ${k + 1} · 🏁 Jour de course : ${T[0]}`, sport: 'course', key: `${k}-race`, week: k + 1, ph: 'D', blocks: [{ t: 'Natation', d: `${T[1]} m vers ${tPace(css + (d === 'S' || d === 'M' ? 0 : 5))}/100 m` }, { t: 'Vélo', d: `${T[2]} km à ${Wb(Math.round(lerp(...TRI_IF[d], .6) * 100))} (IF ${fr(lerp(...TRI_IF[d], .6), 2)})` }, { t: 'Course', d: `${String(T[3]).replace('.', ',')} km vers ${sp(rp.M)}` }] });
    curve.push({ h: +(tot / 60).toFixed(1), ph: race ? 'race' : ph }); weeks.push(wk);
  }
  const IFm = lerp(...TRI_IF[d], .6), lim = { swim: 'natation', bike: 'vélo', run: 'course à pied' }[lv.lim];
  return { id: c.id || 'triplan', nom: `${c.id ? '' : 'Ma préparation · '}Triathlon ${T[0]} · ${PLV[l]}`, obj: 'endurance', niv: l, sem: N, freq: n, mat: 'velo', ic: '🏊', curve, cfg: { kind: 'tri', dist: d },
    desc: `${c.id ? 'Version type : touche « Modifier mes temps » pour l’adapter à tes chronos. ' : ''}${N} semaines, ${n} séances par semaine (natation, vélo, course, enchaînements). Niveau ${PLV[l].toLowerCase()}${c.id ? '' : ' d’après tes temps'}${lim ? `, avec une séance de plus en ${lim} (ton point faible)` : ''}. Volume de ${TRI_H[d][l - 1][0]} à ${TRI_H[d][l - 1][1]} h par semaine.`,
    prog: `Fondations (endurance, technique, force) → développement (seuil, VMA) → spécifique (allures de course, enchaînements) → affûtage de ${tap} semaine${tap > 1 ? 's' : ''}. 3 semaines de charge croissante puis 1 semaine allégée.`,
    sci: 'Environ 80 % du temps en endurance facile (Cejuela et al. : ~82 % en zone 1 chez des triathlètes ; Seiler ; méta-analyse Oliveira et al. 2024) ; enchaînements vélo-course en phase spécifique ; affûtage avec volume −41 à −60 % et intensité maintenue (Bosquet et al. 2007 ; méta-analyse sur l’endurance 2023)',
    race: `natation vers ${tPace(css + (d === 'S' || d === 'M' ? 0 : 5))}/100 m · vélo à ${Wb(Math.round(IFm * 100))} (IF ${fr(IFm, 2)}) · course vers ${sp(rp.M)}`, weeks };
}
function tpCfg() { return { dist: window.__td || 'M', s400: triSec($('#tpS').value), r10: triSec($('#tpR').value), ftp: +$('#tpF').value || 0, v40: +String($('#tpV').value).replace(',', '.') || 0, weeks: clamp(+$('#tpW').value || 12, 6, 30), sess: +$('#tpN').value, lvl: +$('#tpL').value || 0 }; }
function tpPv() {
  const e = $('#tpPv'); if (!e) return; const c = tpCfg(), v = triLevels(c), p = buildTriPlan(c), nm = { swim: '🏊 Natation', bike: '🚴 Vélo', run: '🏃 Course' };
  e.innerHTML = `<div class="card" style="margin-top:10px;padding:12px"><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(v.L).map(([k, x]) => `<span class="pill">${nm[k]} : ${PLV[x]}</span>`).join('') || '<span class="mu small">Entre au moins un temps pour estimer ton niveau.</span>'}</div>
    <div class="small" style="margin-top:8px">Niveau du plan : <b>${PLV[p.niv]}</b>${v.lim ? ` · point faible : <b>${nm[v.lim]}</b> (une séance de plus)` : ''}<br>🏁 ${p.race}</div><div style="margin-top:8px">${planCurveSvg(p.curve)}</div></div>`;
}
/* le sport d’endurance choisi apparaît tout de suite dans « Mes sports » */
function enduAddSport() { const e = S.profile.endu, L = e === 'tri' ? ['natation', 'velo', 'course'] : e ? [e] : []; S.profile.sports = S.profile.sports || []; L.forEach(k => { if (SPORTS[k] && !S.profile.sports.includes(k)) S.profile.sports.push(k); }); }
