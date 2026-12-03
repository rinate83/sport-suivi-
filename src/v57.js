// =====================================================================
// Bogatyr v5.7 : course à pied et vélo construits comme un coach (zones, prédictions, plans sur mesure,
// volume hebdo), et barèmes / programmes prévus aussi pour les athlètes très forts (niveau Élite)
// =====================================================================
// ---------- profil d’endurance ----------
function perf() { S.perf = S.perf || {}; const t = (S.tests || []).filter(x => x.info && x.info.vma).at(-1); return { vma: +S.perf.vma || (t ? +t.info.vma.toFixed(1) : 0), fcmax: +S.perf.fcmax || (220 - (+S.profile.age || 30)), fcrep: +S.perf.fcrep || 0, ftp: +S.perf.ftp || 0, src: S.perf.vma ? 'saisie' : t ? 'test' : '' }; }
function perfSet(k, v) { S.perf = S.perf || {}; S.perf[k] = +String(v).replace(',', '.') || ''; save(); render(); }
const kmh2pace = v => pace(60 / v), fmtT = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} h ${pad(m)}` : `${m}:${pad(x)}`; };
// meilleure performance récente (course ≥ 3 km) → VMA estimée (Léger : vitesse soutenue selon la durée)
function vmaFromRuns() {
  const R = S.sessions.filter(s => s.sport === 'course' && distKm(s) >= 3 && s.dur && daysSince(s.date) <= 120); if (!R.length) return 0;
  return Math.max(...R.map(s => { const v = distKm(s) / (s.dur / 60), m = s.dur; const pct = m <= 8 ? 1 : m <= 20 ? .94 : m <= 45 ? .89 : m <= 75 ? .84 : m <= 130 ? .8 : .76; return v / pct; }));
}
const RACES = [[5, '5 km', .93], [10, '10 km', .89], [21.0975, 'Semi', .84], [42.195, 'Marathon', .78]];
function racePred(vma) { const el = vma >= 20 ? .015 : vma >= 17 ? .008 : 0; return RACES.map(([d, n, p]) => [n, d, d / (vma * (p + el)) * 3600]); }
function runZones(p) {
  const Z = [['Z1 Récupération', .6, .65, .6, .7], ['Z2 Endurance fondamentale', .65, .75, .7, .8], ['Z3 Allure marathon / tempo', .75, .85, .8, .87], ['Z4 Seuil', .85, .92, .87, .93], ['Z5 VMA', .95, 1.05, .93, 1]];
  const fc = (a) => p.fcrep ? Math.round(p.fcrep + a * (p.fcmax - p.fcrep)) : Math.round(a * p.fcmax);
  return Z.map(([n, a, b, f1, f2]) => [n, p.vma ? `${kmh2pace(p.vma * b)} – ${kmh2pace(p.vma * a)}/km` : '—', `${fc(f1)}–${fc(f2)} bpm`]);
}
function weeklyKm(sport, weeks = 12) { const out = []; for (let w = weeks - 1; w >= 0; w--) { const m = monday(new Date()); m.setDate(m.getDate() - 7 * w); const a = ymd(m), e = new Date(m); e.setDate(e.getDate() + 7); const b = ymd(e);
  const L = S.sessions.filter(s => s.sport === sport && s.date >= a && s.date < b); out.push([m.getTime(), Math.round(L.reduce((x, s) => x + distKm(s), 0) * 10) / 10, L.reduce((x, s) => x + (+s.dur || 0), 0)]); } return out; }
function rampAlert(sport) { const W = weeklyKm(sport, 5), cur = W.at(-1)[1], prev = W.slice(0, 4).reduce((a, w) => a + w[1], 0) / 4; return prev >= 5 && cur > prev * 1.15 ? `⚠️ ${String(cur).replace('.', ',')} km cette semaine contre ${String(Math.round(prev * 10) / 10).replace('.', ',')} km en moyenne (+${Math.round((cur / prev - 1) * 100)} %). Au-delà de +10 à 15 % par semaine, le risque de blessure (périostite, tendinite) augmente.` : ''; }
const inpP = (k, l, v, ph) => `<label class="f">${l}<input class="in" type="number" inputmode="decimal" step="any" value="${v || ''}" placeholder="${ph || ''}" onchange="perfSet('${k}',this.value)"></label>`;

// ---------- COURSE : page « Entraînement » ----------
function runPerfHtml() {
  const p = perf(), est = vmaFromRuns(), vma = p.vma || Math.round(est * 10) / 10, P = { ...p, vma }, al = rampAlert('course');
  let h = `${al ? `<div class="card" style="border-color:rgba(255,107,122,.5)">${al}</div>` : ''}
    <div class="card"><b>🏃 Mon profil de coureur</b><div class="grid3" style="margin-top:8px">${inpP('vma', 'VMA (km/h)', p.vma, est ? est.toFixed(1) : '15')}${inpP('fcmax', 'FC max', S.perf && S.perf.fcmax, 220 - (+S.profile.age || 30))}${inpP('fcrep', 'FC repos', p.fcrep, '55')}</div>
    <p class="mu tiny" style="margin:2px 0 0;line-height:1.5">${p.vma ? 'VMA saisie.' : p.src === 'test' ? 'VMA de votre test Cooper.' : est ? `VMA estimée d’après votre meilleure course récente : ${est.toFixed(1)} km/h.` : 'Pas de VMA : faites le test Cooper ou un 6 min à fond, ou indiquez-la.'} La FC de repos (au réveil) rend les zones cardio plus justes (méthode de Karvonen).</p></div>`;
  if (vma) {
    h += `<h3 class="sec">Vos zones d’entraînement</h3><div class="card"><table class="ztab"><tr><th>Zone</th><th>Allure</th><th>Pouls</th></tr>${runZones(P).map(([n, a, f], i) => `<tr><td><i class="zd z${i + 1}"></i>${n}</td><td>${a}</td><td>${f}</td></tr>`).join('')}</table>
      <p class="mu tiny" style="margin:6px 0 0">80 % de vos sorties en Z1-Z2 (vous pouvez parler), 20 % en Z4-Z5 : c’est ce que font les meilleurs coureurs.</p></div>`;
    h += `<h3 class="sec">Vos temps possibles aujourd’hui</h3><div class="card"><div class="grid2">${racePred(vma).map(([n, d, t]) => `<div class="kpi"><div class="l">${n}</div><div class="v" style="font-size:20px">${fmtT(t)}</div><div class="mu tiny">${pace(t / 60 / d)}/km</div></div>`).join('')}</div>
      <p class="mu tiny" style="margin:6px 0 0">Prédiction d’après la VMA ${String(vma).replace('.', ',')} km/h${vma >= 20 ? ' (profil élite : endurance de vitesse supérieure prise en compte)' : ''}. Pour le semi et le marathon, il faut l’entraînement spécifique (sorties longues) pour les atteindre.</p></div>`;
  }
  const W = weeklyKm('course');
  h += `<h3 class="sec">Kilomètres par semaine</h3><div class="card"><canvas class="ch" id="runKm" height="300"></canvas><div class="mu tiny">12 dernières semaines · moyenne ${String(Math.round(W.slice(-4).reduce((a, w) => a + w[1], 0) / 4 * 10) / 10).replace('.', ',')} km sur 4 semaines</div></div>`;
  h += `<h3 class="sec">Plan d’entraînement sur mesure</h3>${S.runPlan ? `<div class="card"><b>📅 ${esc(planRunName(S.runPlan))}</b><div class="mu small">${S.prog && S.prog.id === 'runplan' ? 'En cours' : 'Prêt'} · ${S.runPlan.weeks} semaines · ${S.runPlan.days} sorties/semaine</div><div class="grid2" style="margin-top:8px"><button class="btn" onclick="openProg('runplan')">Voir le plan</button><button class="btn" onclick="runPlanForm()">Modifier</button></div></div>` : `<button class="btn pri w" onclick="runPlanForm()">📅 Créer mon plan (5 km → marathon)</button>`}`;
  return h;
}
function drawRunKm() { const c = $('#runKm'); if (c) { const W = weeklyKm('course'); drawLine(c, W.map(w => [ymd(new Date(w[0])), w[1]]), '#d4a64a', true); } const b = $('#bikeKm'); if (b) { const W = weeklyKm('velo'); drawLine(b, W.map(w => [ymd(new Date(w[0])), Math.round(w[2] / 6) / 10]), '#e0443a', true); } }

// plan course : base → développement → spécifique → affûtage, semaine allégée toutes les 4 semaines
const RUN_GOAL = { 5: ['5 km', .95, 12, 'fsb'], 10: ['10 km', .9, 16, 'fsb'], 21.1: ['Semi-marathon', .85, 21, 'sb'], 42.2: ['Marathon', .8, 32, 'b'] };
const planRunName = c => `${RUN_GOAL[c.dist][0]}${c.goal ? ' en ' + c.goal : ''}`;
function runPlanForm() {
  const c = S.runPlan || { dist: 10, weeks: 10, days: 4, goal: '' }, wk = Math.round(weeklyKm('course', 4).reduce((a, w) => a + w[1], 0) / 4);
  sheet(`<h2>📅 Mon plan course</h2><label class="f">Objectif</label><div class="seg">${Object.entries(RUN_GOAL).map(([d, g]) => `<button class="${+c.dist === +d ? 'on' : ''}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on');window.__rd=${d}">${g[0]}</button>`).join('')}</div>
    <div class="grid2"><label class="f">Semaines<select class="in" id="rpW">${[6, 8, 10, 12, 14, 16, 18, 20].map(n => `<option ${+c.weeks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Sorties par semaine<select class="in" id="rpD">${[3, 4, 5, 6, 7].map(n => `<option ${+c.days === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="f">Temps visé (facultatif, ex. 45:00 ou 1:39:00)<input class="in" id="rpG" value="${esc(c.goal || '')}" placeholder="laisser vide = d’après votre VMA"></label>
    <p class="mu tiny" style="line-height:1.5">Vous courez actuellement ≈ ${wk} km par semaine : le plan part de là et augmente de 10 % maximum par semaine. Coureurs confirmés et élites : 6 à 7 sorties, volume et séances adaptés (jusqu’à 16 × 400 m, sorties longues de 2 h 30).</p>
    <button class="btn pri w" onclick="runPlanSave()">${ic('check')}Construire mon plan</button>`); window.__rd = c.dist;
}
function runPlanSave() { S.runPlan = { dist: +window.__rd || 10, weeks: +$('#rpW').value, days: +$('#rpD').value, goal: $('#rpG').value.trim() }; runPlanInstall(); save(); closeSheet(); openProg('runplan'); }
const parseT = t => { const a = String(t || '').split(':').map(Number); if (a.some(isNaN) || !a[0]) return 0; return a.length === 3 ? a[0] * 3600 + a[1] * 60 + a[2] : a.length === 2 ? (a[0] >= 10 && a[0] < 60 && t.length <= 5 ? a[0] * 60 + a[1] : a[0] * 60 + a[1]) : a[0] * 60; };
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
    const E = (km, t) => ({ t: t || 'Endurance fondamentale', d: `${km} km en Z2 (${P(.7)} – ${P(.65)}/km), vous pouvez parler`, km });
    const Q1 = ph === 'B' ? { t: 'Fartlek', d: `20 min Z2, puis ${rep(8, 12)} × (1 min vite à ${P(.95)}/km + 1 min trot), 10 min retour au calme`, km: 9 }
      : ph === 'D' ? { t: 'VMA courte', d: `20 min Z2 + gammes, ${rep(8 + Math.floor(w / 2), 12)} × 400 m à ${P(1)}/km (${fmtT(400 / (vma / 3.6))}), récup 1 min 30 trot, 10 min calme`, km: 10 }
      : ph === 'S' ? { t: 'Allure course', d: c.dist <= 5 ? `20 min Z2, 5 × 1000 m à ${RP}/km, récup 2 min, 10 min calme` : c.dist <= 10 ? `20 min Z2, 3 × 3 km à ${RP}/km, récup 3 min, 10 min calme` : c.dist <= 22 ? `20 min Z2, 3 × 5 km à ${RP}/km, récup 3 min` : `15 min Z2, 2 × 8 km à ${RP}/km, récup 5 min trot`, km: c.dist <= 10 ? 11 : 18 }
      : { t: 'Rappel d’allure', d: `15 min Z2, 4 × 1 km à ${RP}/km, récup 2 min : rester frais`, km: 8 };
    const Q2 = ph === 'B' ? { t: 'Côtes', d: `20 min Z2, ${rep(8, 12)} × 30 s en côte à fond, retour en trottinant, 10 min calme`, km: 8 }
      : { t: 'Seuil', d: `20 min Z2, ${ph === 'D' ? rep(3, 4) + ' × 8 min' : rep(2, 3) + ' × 15 min'} à ${P(.87)}/km (Z4), récup 2 min, 10 min calme`, km: 11 };
    const LG = { t: 'Sortie longue', d: `${longKm} km en Z2${ph === 'S' && c.dist >= 20 ? `, dont les ${Math.round(longKm * .4)} derniers km à ${RP}/km` : ''}. Testez boisson et ravitaillement.`, km: longKm };
    let S0 = [Q1, E(Math.max(5, Math.round(vol * .15))), LG]; if (c.days >= 4) S0.splice(1, 0, E(Math.max(5, Math.round(vol * .14)), 'Footing')); if (c.days >= 5) S0.splice(2, 0, Q2);
    if (c.days >= 6) S0.push(E(Math.max(5, Math.round(vol * .1)), 'Footing récupération')); if (c.days >= 7) S0.push(E(Math.max(6, Math.round(vol * .1)), 'Footing + 6 lignes droites'));
    if (ph === 'T' && w === N - 1) S0 = [E(5, 'Footing'), { t: 'Activation', d: `15 min Z2 + 3 × 1 min à ${RP}/km`, km: 6 }, { t: `🏁 ${gn}`, d: `Course ! Allure cible ${RP}/km${gT ? ' (' + c.goal + ')' : ''}. Partez prudemment le premier km.`, km: c.dist }];
    weeks.push(S0.slice(0, c.days).map((s, i) => ({ nom: `Sem. ${w + 1} · ${s.t}${dl ? ' (allégée)' : ''}`, sport: 'course', dist: s.km, key: `${w}-${i}`, week: w + 1, ph: dl ? 'D' : ph === 'S' ? 'F' : 'V',
      blocks: [{ t: s.t, d: s.d }, { t: 'Après', d: 'Étirements doux 5 min, hydratation.' }] })));
  }
  return { id: 'runplan', nom: `Plan ${planRunName(c)}`, obj: 'endurance', niv: elite ? 4 : 2, sem: N, freq: c.days, mat: 'aucun', ic: '🏃',
    desc: `${N} semaines vers ${gn}${gT ? ' en ' + c.goal : ''} : base aérobie, développement (VMA, seuil), travail spécifique à ${RP}/km puis affûtage. Volume de ≈ ${Math.round(wk0)} à ${Math.round(peak)} km/semaine, semaine allégée toutes les 4 semaines.`,
    prog: 'Respectez les allures : la plupart des sorties sont lentes. Une douleur qui dure plus de 2 jours = repos et avis médical.', weeks };
}
function runPlanInstall() { if (!S.runPlan) return; const i = PROGRAMS.findIndex(p => p.id === 'runplan'), p = buildRunPlan(S.runPlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }

// ---------- VÉLO : page « Entraînement » ----------
const WKG = [[0, 'Débutant'], [2, 'Loisir'], [2.8, 'Bon niveau'], [3.5, 'Très bon (compétiteur)'], [4.2, 'Élite amateur'], [5, 'Professionnel'], [6, 'Classe mondiale']];
const PZ = [['Z1 Récupération active', 0, .55], ['Z2 Endurance', .56, .75], ['Z3 Tempo', .76, .9], ['Sweet spot', .88, .93], ['Z4 Seuil', .91, 1.05], ['Z5 VO2max', 1.06, 1.2], ['Z6 Anaérobie', 1.21, 1.5], ['Z7 Sprint', 1.5, 3]];
function bikePerfHtml() {
  const p = perf(), w = bodyKg(), wkg = p.ftp && w ? p.ftp / w : 0, cat = wkg ? WKG.filter(x => wkg >= x[0]).at(-1)[1] : '', al = rampAlert('velo');
  let h = `${al ? `<div class="card" style="border-color:rgba(255,107,122,.5)">${al}</div>` : ''}<div class="card"><b>🚴 Mon profil de cycliste</b><div class="grid3" style="margin-top:8px">${inpP('ftp', 'FTP (watts)', p.ftp, '220')}${inpP('fcmax', 'FC max', S.perf && S.perf.fcmax, 220 - (+S.profile.age || 30))}${inpP('fcrep', 'FC repos', p.fcrep, '55')}</div>
    ${wkg ? `<div class="kpi" style="margin-top:8px;text-align:center"><div class="l">Rapport poids / puissance</div><div class="v">${wkg.toFixed(2).replace('.', ',')} <small>W/kg</small></div><div class="mu small">${cat}</div></div>` : ''}
    <p class="mu tiny" style="margin:6px 0 0;line-height:1.5">FTP = puissance tenue environ 1 h. Pas de capteur de puissance ? Utilisez les zones de pouls ci-dessous, ou faites le test FTP sur home-trainer.</p>
    <button class="btn w" style="margin-top:8px" onclick="ftpTest()">⏱ Test FTP guidé (20 min)</button></div>`;
  h += `<h3 class="sec">Vos zones</h3><div class="card"><table class="ztab"><tr><th>Zone</th><th>Puissance</th><th>Pouls</th></tr>${PZ.map(([n, a, b], i) => { const fc = x => p.fcrep ? Math.round(p.fcrep + x * (p.fcmax - p.fcrep)) : Math.round(x * p.fcmax), F = [[.5, .6], [.6, .75], [.75, .84], [.83, .88], [.85, .92], [.92, 1], [1, 1], [1, 1]][i];
    return `<tr><td><i class="zd z${Math.min(5, i + 1)}"></i>${n}</td><td>${p.ftp ? `${Math.round(p.ftp * a)}–${b > 2 ? 'max' : Math.round(p.ftp * b)} W` : `${Math.round(a * 100)}–${b > 2 ? '' : Math.round(b * 100)} % FTP`}</td><td>${i >= 6 ? '—' : fc(F[0]) + '–' + fc(F[1])}</td></tr>`; }).join('')}</table></div>`;
  const W = weeklyKm('velo');
  h += `<h3 class="sec">Heures de vélo par semaine</h3><div class="card"><canvas class="ch" id="bikeKm" height="300"></canvas><div class="mu tiny">${String(Math.round(W.slice(-4).reduce((a, x) => a + x[1], 0) / 4)).replace('.', ',')} km/semaine en moyenne sur 4 semaines</div></div>`;
  h += `<h3 class="sec">Plan d’entraînement sur mesure</h3>${S.bikePlan ? `<div class="card"><b>📅 Plan ${esc(BIKE_GOAL[S.bikePlan.goal][0])}</b><div class="mu small">${S.bikePlan.weeks} semaines · ${S.bikePlan.days} sorties/semaine</div><div class="grid2" style="margin-top:8px"><button class="btn" onclick="openProg('bikeplan')">Voir le plan</button><button class="btn" onclick="bikePlanForm()">Modifier</button></div></div>` : `<button class="btn pri w" onclick="bikePlanForm()">📅 Créer mon plan vélo</button>`}`;
  return h;
}
function ftpTest() { const g = { id: 'ftp', n: 'Test FTP 20 min', ic: '🚴', sp: 'velo', w: 1200, r: 0, k: 1, wu: 900, cd: 600, d: '' }; GUIDES.push(g); guideStart('ftp'); GUIDES.pop(); toast('Après le test : FTP = puissance moyenne des 20 min × 0,95. Notez-la dans votre profil cycliste.', 6000); }
const BIKE_GOAL = { ftp: ['Monter ma FTP', 'Sweet spot et seuil'], cyclo: ['Cyclosportive / longue distance', 'Endurance longue et tempo'], vo2: ['Explosivité (VO2max)', 'Intervalles courts et durs'] };
function bikePlanForm() {
  const c = S.bikePlan || { goal: 'ftp', weeks: 8, days: 4 };
  sheet(`<h2>📅 Mon plan vélo</h2><label class="f">Objectif<select class="in" id="bpG">${Object.entries(BIKE_GOAL).map(([k, [n, d]]) => `<option value="${k}" ${c.goal === k ? 'selected' : ''}>${n} · ${d}</option>`).join('')}</select></label>
    <div class="grid2"><label class="f">Semaines<select class="in" id="bpW">${[6, 8, 10, 12, 16].map(n => `<option ${+c.weeks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Sorties par semaine<select class="in" id="bpD">${[3, 4, 5, 6].map(n => `<option ${+c.days === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <p class="mu tiny">Les intensités sont données en watts si votre FTP est renseignée, sinon en % de FTP et en zones de pouls. Au-delà de 4 W/kg, le plan augmente durée et répétitions (profil élite).</p><button class="btn pri w" onclick="bikePlanSave()">${ic('check')}Construire mon plan</button>`);
}
function bikePlanSave() { S.bikePlan = { goal: $('#bpG').value, weeks: +$('#bpW').value, days: +$('#bpD').value }; bikePlanInstall(); save(); closeSheet(); openProg('bikeplan'); }
function buildBikePlan(c) {
  const p = perf(), w = bodyKg(), elite = p.ftp && w && p.ftp / w >= 4, W = f => p.ftp ? `${Math.round(p.ftp * f)} W` : `${Math.round(f * 100)} % FTP`, N = c.weeks, weeks = [], x = elite ? 1.4 : 1;
  for (let k = 0; k < N; k++) {
    const dl = (k + 1) % 4 === 0, last = k === N - 1, pr = k / Math.max(1, N - 1), h = (a, b) => (a + (b - a) * pr) * x * (dl ? .7 : 1);
    const Q = { ftp: [{ t: 'Sweet spot', d: `15 min Z2, ${Math.round(2 + pr * 2)} × ${Math.round(10 + pr * 10)} min à ${W(.9)}, récup 5 min, 10 min calme` }, { t: 'Seuil', d: `15 min Z2, ${Math.round(2 + pr)} × ${Math.round(8 + pr * 7)} min à ${W(1)}, récup 5 min` }],
      cyclo: [{ t: 'Tempo', d: `20 min Z2, ${Math.round(2 + pr * 2)} × 20 min à ${W(.82)}, récup 5 min` }, { t: 'Côtes / force', d: `20 min Z2, ${Math.round(5 + pr * 3)} × 4 min en côte à ${W(.95)}, cadence basse (60-70 tr/min)` }],
      vo2: [{ t: 'VO2max', d: `20 min Z2, ${Math.round(4 + pr * 2)} × 4 min à ${W(1.15)}, récup 4 min` }, { t: '30/30', d: `20 min Z2, ${Math.round(2 + pr)} séries de 10 × 30 s à ${W(1.3)} / 30 s facile, 5 min entre les séries` }] }[c.goal];
    let S0 = [Q[0], { t: 'Endurance', d: `${Math.round(h(60, 90))} min en Z2 (${W(.65)}), cadence 85-95 tr/min` }, { t: 'Sortie longue', d: `${Math.round(h(c.goal === 'cyclo' ? 120 : 90, c.goal === 'cyclo' ? 240 : 150))} min en Z2${c.goal === 'cyclo' ? ', avec 3 × 15 min en tempo' : ''}. Mangez toutes les 45 min.` }];
    if (c.days >= 4) S0.splice(2, 0, Q[1]); if (c.days >= 5) S0.push({ t: 'Récupération', d: `45 min en Z1 (${W(.5)}), jambes légères` }); if (c.days >= 6) S0.push({ t: 'Endurance + sprints', d: `${Math.round(h(60, 90))} min Z2 avec 6 × 10 s de sprint` });
    if (last) S0 = [{ t: 'Activation', d: `40 min Z2 avec 3 × 2 min à ${W(1)}` }, { t: 'Retest FTP', d: 'Test FTP 20 min : mesurez votre progression !' }];
    weeks.push(S0.slice(0, c.days).map((s, i) => ({ nom: `Sem. ${k + 1} · ${s.t}${dl ? ' (allégée)' : ''}`, sport: 'velo', key: `${k}-${i}`, week: k + 1, ph: dl ? 'D' : 'V', blocks: [{ t: s.t, d: s.d }] })));
  }
  return { id: 'bikeplan', nom: `Plan vélo · ${BIKE_GOAL[c.goal][0]}`, obj: 'endurance', niv: elite ? 4 : 2, sem: N, freq: c.days, mat: 'velo', ic: '🚴', desc: `${N} semaines, ${c.days} sorties : ${BIKE_GOAL[c.goal][1].toLowerCase()}, volume progressif, semaine allégée toutes les 4 semaines, retest FTP à la fin.`, prog: 'Si une séance est ratée, ne la rattrapez pas : passez à la suivante.', weeks };
}
function bikePlanInstall() { if (!S.bikePlan) return; const i = PROGRAMS.findIndex(p => p.id === 'bikeplan'), p = buildBikePlan(S.bikePlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }

// ---------- athlètes très forts : niveau Élite ----------
// seuils « élite » (environ 1,35 × le seuil « très bon ») : au-delà, le score est marqué Élite et le niveau global peut être Élite
function eliteOf(res) {
  const P = S.profile, sx = P.sexe === 'f' ? 'f' : 'h', T = id => TESTS.find(t => t.id === id), E = {};
  [['pompes', 'force_haut'], ['squats', 'force_bas'], ['gainage', 'gainage'], ['tractions', 'force_haut']].forEach(([k, q]) => { if (res[k] != null && res[k] >= T(k)[sx][3] * 1.35) E[q] = 1; });
  if (res.cooper && res.cooper >= COOPER[sx][3] * 1.14) E.cardio = 1; return E;
}
