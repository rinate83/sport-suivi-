/* =====================================================================
   Bogatyr v9.4 : PROGRAMMES VÉLO (8 objectifs × 4 niveaux) et PRÉPARATION TRIATHLON
   Bases scientifiques (résumées dans l’appli) :
   - répartition polarisée / pyramidale ~80 % facile : Seiler ; Neal et al. 2013 ; Stöggl & Sperlich 2014 ;
     méta-analyse Oliveira et al. 2024 (Sports Med) ; triathlètes ~82 % en zone 1 (Cejuela et al.)
   - intervalles courts 30/15 : Rønnestad et al. 2015, 2020, 2021 ; bloc choc : Rønnestad 2014, 2024
   - musculation lourde pour cyclistes : Rønnestad et al. 2010-2011
   - affûtage : 2 semaines, volume −41 à −60 %, intensité maintenue (Bosquet et al. 2007 ; méta-analyse 2023)
   - cycles 3 semaines de charge + 1 semaine allégée, progression de charge douce (≤ 5-8 points de forme / semaine)
   ===================================================================== */
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
const PLV = [null, 'Débutant', 'Intermédiaire', 'Confirmé', 'Élite'];
/* séries répétées sans imbrication : « 13x30s 125% r15s 50%, 3min 50%, 13x30s … » */
const setsTx = (n, inner, rest = '3min 50%') => Array.from({ length: Math.max(1, n) }, () => inner).join(`, ${rest}, `);
/* description lisible (watts si FTP connue) pour la liste du programme */
function bkHuman(steps) {
  const f = ftpW(), P = p => f ? `${bkW(p)} W` : `${p} % FTP`, d = s => s >= 3600 ? hmin(Math.round(s / 60)) : s >= 60 ? Math.round(s / 60) + ' min' + (s % 60 ? ' ' + s % 60 : '') : s + ' s';
  return steps.map(x => x.k === 'rep' ? `${x.n} × ${d(x.on.s)} à ${P(x.on.p)}${x.on.c ? ' (' + x.on.c + ' tr/min)' : ''}${x.off ? `, récup ${d(x.off.s)}` : ''}` : x.k === 'wu' ? `échauffement ${d(x.s)}` : x.k === 'cd' ? `retour au calme ${d(x.s)}` : `${d(x.s)} ${bz(x.p)[2].toLowerCase()} (${P(x.p)})${x.c ? ' à ' + x.c + ' tr/min' : ''}`).join(' · ');
}

/* ---------------------- VÉLO ---------------------- */
const BIKE_GOAL = {
  base: ['Endurance de base (polarisé 80/20)', 'Beaucoup d’endurance facile, 1 à 2 séances dures, presque rien entre les deux', 'Neal et al. 2013 et Stöggl & Sperlich 2014 (polarisé > seuil sur 6-9 semaines) ; méta-analyse Oliveira et al. 2024 : avantage surtout sur la VO2max et pour les programmes de moins de 12 semaines'],
  ftp: ['Monter ma FTP (sweet spot → seuil)', 'Structure pyramidale : sweet spot puis seuil et over-unders', 'Modèle pyramidal (étude de 16 semaines sur cyclistes amateurs, Sports 2024) ; méthode de la puissance de Coggan & Allen'],
  vo2: ['VO2max (intervalles 30/15)', 'Intervalles courts 30 s / 15 s et intervalles de 5 min', 'Rønnestad et al. 2015 et 2020 : 3 × 13 × 30/15 > 4 × 5 min chez des cyclistes entraînés et élites'],
  block: ['Bloc choc VO2max (confirmé · élite)', 'Une semaine « choc » de 5 séances 30/15, puis une semaine de récupération', 'Rønnestad et al. 2014 (périodisation en blocs) et 2024 : 5 séances 30/15 en 6 jours puis récupération active'],
  cyclo: ['Cyclosportive / longue distance', 'Sortie longue progressive, tempo, seuil et alimentation en roulant', 'Modèle pyramidal + spécificité de l’effort long ; affûtage de 2 semaines (Bosquet et al. 2007)'],
  climb: ['Grimpeur / cols', 'Longues ascensions au seuil, force-vélocité à basse cadence, W/kg', 'Musculation lourde et force spécifique (Rønnestad et al. 2010-2011) ; intervalles longs au seuil'],
  tt: ['Contre-la-montre / partie vélo du triathlon', 'Longs blocs au seuil et à l’allure de course, en position', 'Spécificité de l’intensité de course (IF 0,85-1,0) ; affûtage de 2 semaines'],
  crit: ['Course en peloton / critérium', 'Relances répétées, 30/15, over-unders, sprints', 'Rønnestad (30/15) ; capacité à répéter des efforts au-dessus du seuil'] };
const BL = { 1: { h: [3, 5], L: [75, 150] }, 2: { h: [5, 8], L: [120, 210] }, 3: { h: [8, 12], L: [180, 270] }, 4: { h: [12, 18], L: [240, 330] } };
/* affûtage : on garde l’intensité, on réduit le volume des séances clés (Bosquet et al. 2007) */
const bkTrim = (steps, f) => steps.map(x => x.k === 'rep' ? { ...x, n: Math.max(1, Math.round(x.n * f)) } : x.k === 'st' && x.p >= 80 ? { ...x, s: Math.max(60, Math.round(x.s * f / 60) * 60) } : x);
const bikeLvl = () => { const p = perf(), w = bodyKg(), x = p.ftp && w ? p.ftp / w : 0; return !x ? 2 : x >= 4 ? 4 : x >= 3.2 ? 3 : x >= 2.5 ? 2 : 1; };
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
const BK_DEFI = { base: ['Défi · 3 × 30 min tempo', '20min ech, 3x30min 82% r5min, 15min calme'], ftp: ['Défi · 1 h au seuil', '20min ech, 60min 97%, 15min calme'],
  vo2: ['Défi · 6 séries de 30/15', `20min ech, ${setsTx(6, '13x30s 130% r15s 50%')}, 15min calme`], block: ['Défi · 6 séries de 30/15', `20min ech, ${setsTx(6, '13x30s 130% r15s 50%')}, 15min calme`],
  cyclo: ['Défi · gran fondo 5 h', '20min ech, 60min 68%, 3x30min 85% r10min 65%, 75min 70%, 20min calme'], climb: ['Défi · 4 cols', '20min ech, 4x20min 95% cad 72 r8min, 15min calme'],
  tt: ['Défi · 2 × 40 min CLM', '20min ech, 2x40min 92% cad 92 r10min, 15min calme'], crit: ['Défi · course simulée', `20min ech, ${setsTx(3, '10x40s 145% r20s 70%', '5min 55%')}, 5min 60%, 10x12s 190% r1min 60%, 10min calme`] };
const BK_PLAN = { base: ['v4', 'v30', 'spr'], ftp: ['ss', 'ou', 'tempo'], vo2: ['v30', 'v4', 'spr'], block: ['th', 'v4', 'spr'], cyclo: ['ss', 'v4', 'tempo'], climb: ['climb', 'v4', 'force'], tt: ['th', 'ou', 'ttp'], crit: ['v30', 'race', 'spr'] };
const BK_EVENT = ['cyclo', 'climb', 'tt', 'crit'];
const endTx = m => `10min 55-68% ech, ${Math.max(10, m - 15)}min 68% cad 90, 5min 60-45% calme`;
function longTx(m, g, l) {
  const ex = { cyclo: `${l >= 3 ? 3 : 2}x15min 82% r5min 65%`, climb: `${l >= 3 ? 3 : 2}x12min 92% cad 75 r6min 65%`, tt: `2x15min 88% cad 92 r5min 65%` }[g];
  const used = ex ? bkStats(bkParse(ex)).sec / 60 : 0;
  if (!ex || m < used + 70) return ['Sortie longue', `15min 55-68% ech, ${Math.max(20, m - 25)}min 68%, 10min calme`];
  const a = Math.max(15, Math.round((m - 25 - used) / 2));
  return ['Sortie longue', `15min 55-68% ech, ${a}min 68%, ${ex}, ${a}min 68%, 10min calme`];
}
const MUSCU_VELO = { nom: 'Musculation cycliste', sport: 'muscu', items: [I('squat', 4, 5, 180), I('bulgareh', 3, 6, 120), I('hipthrust', 3, 8, 120), I('mollets', 3, 12, 60)] };
const DAYS_PAT = { 3: ['Q1', 'Q2', 'L'], 4: ['Q1', 'E', 'Q2', 'L'], 5: ['Q1', 'E', 'Q2', 'R', 'L'], 6: ['Q1', 'E', 'Q2', 'T', 'R', 'L'], 7: ['Q1', 'E', 'Q2', 'T', 'R', 'E', 'L'] };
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
    prog: `Cycles de 3 semaines de charge croissante puis 1 semaine allégée (−40 %). Toutes les séances sont guidées en watts et exportables vers Zwift. ${l === 4 ? 'Niveau élite : une séance « Défi » toutes les 4 semaines pour pousser vos limites.' : ''} Si une séance est ratée, ne la rattrapez pas : passez à la suivante.`,
    sci: G[2], weeks };
}
function bikePlanInstall() { if (!S.bikePlan) return; const i = PROGRAMS.findIndex(p => p.id === 'bikeplan'), p = buildBikePlan(S.bikePlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
function bikePlanForm(goal) {
  const c = { goal: goal || 'ftp', weeks: 8, days: 4, lvl: bikeLvl(), ...(goal ? {} : S.bikePlan || {}) }, w = bodyKg(), f = ftpW();
  sheet(`<h2>📅 Mon plan vélo</h2><p class="mu small">8 objectifs × 4 niveaux. Chaque séance est structurée en watts, guidée et exportable vers Zwift.</p>
    <label class="f">Objectif<select class="in" id="bpG" onchange="bpSci()">${Object.entries(BIKE_GOAL).map(([k, [n]]) => `<option value="${k}" ${c.goal === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div id="bpSci" class="tip" style="margin-top:6px"></div>
    <label class="f">Niveau<select class="in" id="bpL">${[1, 2, 3, 4].map(n => `<option value="${n}" ${+c.lvl === n ? 'selected' : ''}>${PLV[n]} · ${BL[n].h[0]}-${BL[n].h[1]} h/semaine</option>`).join('')}</select></label>
    <p class="mu tiny" style="margin:2px 0 8px">${f && w ? `Votre FTP : ${f} W soit ${(f / w).toFixed(2).replace('.', ',')} W/kg → niveau conseillé : <b>${PLV[bikeLvl()]}</b>.` : 'Renseignez votre FTP (profil cycliste) pour un niveau conseillé et des watts exacts.'} Élite : volume 12-18 h, séances plus longues et plus dures, une séance « Défi » par cycle.</p>
    <div class="grid2"><label class="f">Semaines<select class="in" id="bpW">${[6, 8, 10, 12, 16, 20].map(n => `<option ${+c.weeks === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Séances par semaine<select class="in" id="bpD">${[3, 4, 5, 6, 7].map(n => `<option ${+c.days === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div id="bpPv"></div><button class="btn pri w" onclick="bikePlanSave()">${ic('check')}Construire mon plan</button>`);
  bpSci();
}
function bpSci() { const g = $('#bpG').value, e = $('#bpSci'); if (e) e.innerHTML = `<b>${esc(BIKE_GOAL[g][1])}</b><br><span class="mu tiny">🔬 ${esc(BIKE_GOAL[g][2])}</span>`; }
function bikePlanSave() { S.bikePlan = { goal: $('#bpG').value, weeks: +$('#bpW').value, days: +$('#bpD').value, lvl: +$('#bpL').value }; bikePlanInstall(); save(); closeSheet(); openProg('bikeplan'); }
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

/* ---------------------- TRIATHLON ---------------------- */
const TRI = { S: ['Sprint', 750, 20, 5, 10], M: ['Olympique (M)', 1500, 40, 10, 12], H: ['Half Ironman (70.3)', 1900, 90, 21.1, 16], IM: ['Ironman', 3800, 180, 42.2, 20] };
const TRI_H = { S: [[4, 6], [5, 8], [7, 10], [9, 13]], M: [[5, 8], [7, 10], [9, 12], [11, 15]], H: [[6, 10], [8, 12], [10, 14], [12, 17]], IM: [[8, 13], [10, 15], [12, 18], [15, 22]] };
const TRI_IF = { S: [.9, .95], M: [.85, .9], H: [.76, .82], IM: [.68, .75] };
const TRI_RUNF = { S: 1.0, M: 1.03, H: 1.1, IM: 1.2 }; /* allure course du triathlon / allure 10 km (fatigue du vélo comprise) */
const TRI_LR = { S: 60, M: 75, H: 105, IM: 150 }; /* plafond de la sortie longue à pied (min, niveau élite) */
const triSec = t => { const m = String(t || '').trim().match(/^(?:(\d+)[:h])?(\d{1,2})[:'m](\d{1,2})"?s?$/) || String(t || '').trim().match(/^(\d+)$/); if (!m) return 0; return m.length === 4 ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60; };
const tPace = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/* niveau par discipline d’après les temps, puis niveau global et point faible */
function triLevels(t) {
  const L = {}, w = bodyKg();
  if (t.s400) { const css = t.s400 / 4 + 2; L.swim = css <= 85 ? 4 : css <= 100 ? 3 : css <= 120 ? 2 : 1; }
  const r10 = t.r10 || (t.r5 ? t.r5 * 2.085 : 0); if (r10) L.run = r10 <= 2160 ? 4 : r10 <= 2580 ? 3 : r10 <= 3120 ? 2 : 1;
  if ((t.ftp || ftpW()) && w) { const x = (t.ftp || ftpW()) / w; L.bike = x >= 4 ? 4 : x >= 3.2 ? 3 : x >= 2.5 ? 2 : 1; } else if (t.v40) L.bike = t.v40 >= 38 ? 4 : t.v40 >= 34 ? 3 : t.v40 >= 30 ? 2 : 1;
  const v = Object.values(L), lvl = v.length ? clamp(Math.round(v.reduce((a, b) => a + b, 0) / v.length), 1, 4) : 2;
  const lim = v.length >= 2 ? Object.entries(L).sort((a, b) => a[1] - b[1] || (a[0] === 'swim' ? -1 : 1))[0][0] : null;
  return { L, lvl, lim, r10 };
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
      [cph === 'base' ? 're' : 'br', () => cph === 'base' ? runSess('E', clamp(Math.round(R * .2 / 5) * 5, 30, 60), pr) : bikeSess(`15min ech, ${Math.round(lerp(30, d === 'IM' ? 120 : d === 'H' ? 75 : 40, prK) * (taper ? .6 : 1))}min ${raceP}% cad 88, 5min 65%`, 'Enchaînement vélo → course', { t: '🏃 Juste après le vélo', d: `${Math.round(lerp(10, d === 'IM' ? 45 : d === 'H' ? 30 : 20, prK) * (taper ? .6 : 1))} min à ${sp(rp.M)} (allure triathlon) : changez-vous en moins de 2 min` })],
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
    if (race) wk.push({ nom: `Sem. ${k + 1} · 🏁 Jour de course : ${T[0]}`, sport: 'course', key: `${k}-race`, week: k + 1, ph: 'D', blocks: [{ t: 'Natation', d: `${T[1]} m vers ${tPace(css + (d === 'S' || d === 'M' ? 0 : 5))}/100 m` }, { t: 'Vélo', d: `${T[2]} km à ${Wb(Math.round(lerp(...TRI_IF[d], .6) * 100))} (IF ${lerp(...TRI_IF[d], .6).toFixed(2).replace('.', ',')})` }, { t: 'Course', d: `${String(T[3]).replace('.', ',')} km vers ${sp(rp.M)}` }] });
    curve.push({ h: +(tot / 60).toFixed(1), ph: race ? 'race' : ph }); weeks.push(wk);
  }
  const IFm = lerp(...TRI_IF[d], .6), lim = { swim: 'natation', bike: 'vélo', run: 'course à pied' }[lv.lim];
  return { id: c.id || 'triplan', nom: `${c.id ? '' : 'Ma préparation · '}Triathlon ${T[0]} · ${PLV[l]}`, obj: 'endurance', niv: l, sem: N, freq: n, mat: 'velo', ic: '🏊', curve, cfg: { kind: 'tri', dist: d },
    desc: `${c.id ? 'Version type : touchez « Modifier mes temps » pour l’adapter à vos chronos. ' : ''}${N} semaines, ${n} séances par semaine (natation, vélo, course, enchaînements). Niveau ${PLV[l].toLowerCase()}${c.id ? '' : ' d’après vos temps'}${lim ? `, avec une séance de plus en ${lim} (votre point faible)` : ''}. Volume de ${TRI_H[d][l - 1][0]} à ${TRI_H[d][l - 1][1]} h par semaine.`,
    prog: `Fondations (endurance, technique, force) → développement (seuil, VMA) → spécifique (allures de course, enchaînements) → affûtage de ${tap} semaine${tap > 1 ? 's' : ''}. 3 semaines de charge croissante puis 1 semaine allégée.`,
    sci: 'Environ 80 % du temps en endurance facile (Cejuela et al. : ~82 % en zone 1 chez des triathlètes ; Seiler ; méta-analyse Oliveira et al. 2024) ; enchaînements vélo-course en phase spécifique ; affûtage avec volume −41 à −60 % et intensité maintenue (Bosquet et al. 2007 ; méta-analyse sur l’endurance 2023)',
    race: `natation vers ${tPace(css + (d === 'S' || d === 'M' ? 0 : 5))}/100 m · vélo à ${Wb(Math.round(IFm * 100))} (IF ${IFm.toFixed(2).replace('.', ',')}) · course vers ${sp(rp.M)}`, weeks };
}
function triPlanInstall() { if (!S.triPlan) return; const i = PROGRAMS.findIndex(p => p.id === 'triplan'), p = buildTriPlan(S.triPlan); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }
function triPlanForm(dist) {
  const c = { dist: dist || 'M', weeks: TRI[dist || 'M'][4], sess: 7, ...(S.triPlan && (!dist || S.triPlan.dist === dist) ? S.triPlan : {}) }, f = ftpW(), tx = s => s ? tPace(s) : '';
  sheet(`<h2>🏊🚴🏃 Préparer un triathlon</h2><p class="mu small">Indiquez vos temps récents : le plan calcule votre niveau, vos allures (natation, vélo, course), repère votre point faible et construit une vraie progression de charge semaine après semaine.</p>
    <label class="f">Distance</label><div class="seg" id="tpD">${Object.entries(TRI).map(([k, v]) => `<button class="${c.dist === k ? 'on' : ''}" onclick="document.querySelectorAll('#tpD button').forEach(b=>b.classList.remove('on'));this.classList.add('on');window.__td='${k}';$('#tpW').value=${v[4]};tpPv()">${v[0].split(' (')[0]}</button>`).join('')}</div>
    <div class="grid2"><label class="f">400 m nage libre<input class="in" id="tpS" placeholder="7:20" value="${tx(c.s400)}" oninput="tpPv()"></label><label class="f">10 km course<input class="in" id="tpR" placeholder="45:00" value="${tx(c.r10)}" oninput="tpPv()"></label>
    <label class="f">FTP vélo (W)<input class="in" id="tpF" inputmode="numeric" placeholder="ou laissez vide" value="${c.ftp || f || ''}" oninput="tpPv()"></label><label class="f">ou vitesse sur 40 km (km/h)<input class="in" id="tpV" inputmode="decimal" placeholder="32" value="${c.v40 || ''}" oninput="tpPv()"></label>
    <label class="f">Semaines de préparation<input class="in" id="tpW" inputmode="numeric" value="${c.weeks}" oninput="tpPv()"></label><label class="f">Séances par semaine<select class="in" id="tpN" onchange="tpPv()">${[4, 5, 6, 7, 8, 9, 10, 12].map(n => `<option ${+c.sess === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="f">Niveau<select class="in" id="tpL" onchange="tpPv()"><option value="0">Automatique (d’après mes temps)</option>${[1, 2, 3, 4].map(n => `<option value="${n}" ${+c.lvl === n ? 'selected' : ''}>${PLV[n]}</option>`).join('')}</select></label>
    <div id="tpPv"></div><button class="btn pri w" style="margin-top:10px" onclick="triPlanSave()">${ic('check')}Construire ma préparation</button>`);
  window.__td = c.dist; tpPv();
}
function tpCfg() { return { dist: window.__td || 'M', s400: triSec($('#tpS').value), r10: triSec($('#tpR').value), ftp: +$('#tpF').value || 0, v40: +String($('#tpV').value).replace(',', '.') || 0, weeks: clamp(+$('#tpW').value || 12, 6, 30), sess: +$('#tpN').value, lvl: +$('#tpL').value || 0 }; }
function tpPv() {
  const e = $('#tpPv'); if (!e) return; const c = tpCfg(), v = triLevels(c), p = buildTriPlan(c), nm = { swim: '🏊 Natation', bike: '🚴 Vélo', run: '🏃 Course' };
  e.innerHTML = `<div class="card" style="margin-top:10px;padding:12px"><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(v.L).map(([k, x]) => `<span class="pill">${nm[k]} : ${PLV[x]}</span>`).join('') || '<span class="mu small">Entrez au moins un temps pour estimer votre niveau.</span>'}</div>
    <div class="small" style="margin-top:8px">Niveau du plan : <b>${PLV[p.niv]}</b>${v.lim ? ` · point faible : <b>${nm[v.lim]}</b> (une séance de plus)` : ''}<br>🏁 ${p.race}</div><div style="margin-top:8px">${planCurveSvg(p.curve)}</div></div>`;
}
function triPlanSave() { S.triPlan = tpCfg(); if (S.triPlan.ftp && !ftpW()) { S.perf = S.perf || {}; S.perf.ftp = S.triPlan.ftp; } triPlanInstall(); save(); closeSheet(); openProg('triplan'); }

/* catalogue : les 8 programmes vélo (niveau intermédiaire par défaut, adaptables) */
function bikeCatalog() {
  Object.keys(TRI).forEach(d => { const p = buildTriPlan({ id: 'tri_' + d, dist: d, lvl: 2, sess: d === 'IM' || d === 'H' ? 8 : 7 }), i = PROGRAMS.findIndex(x => x.id === p.id); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }); Object.keys(BIKE_GOAL).forEach(g => { const p = buildBikePlan({ id: 'v_' + g, goal: g, lvl: g === 'block' ? 3 : 2, weeks: 8, days: 4 }), i = PROGRAMS.findIndex(x => x.id === p.id); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.push(p); }); }

/* ---------------------- TEST INITIAL : cardio adapté au sport pratiqué ---------------------- */
/* cycliste → 20 min en watts, nageur → 400 m, rameur → 2 000 m, coureur → Cooper ; les autres gardent Cooper ou Ruffier (maison) */
function testCardioFor() {
  const e = S.profile.endu; if (e) return { course: 'cooper', velo: 'ftp20', natation: 'nage400', ergo: 'row2k', tri: 'cooper' }[e] || 'cooper';
  const pr = (S.profile.pratique || []).concat(S.profile.sports || []), has = k => pr.includes(k);
  if (has('ergo') || has('aviron')) return 'row2k'; if (has('velo') && !has('course')) return 'ftp20'; if (has('natation') && !has('course') && !has('velo')) return 'nage400';
  return 'cooper';
}
/* le sport d’endurance choisi apparaît tout de suite dans « Mes sports » */
function enduAddSport() { const e = S.profile.endu, L = e === 'tri' ? ['natation', 'velo', 'course'] : e ? [e] : []; S.profile.sports = S.profile.sports || []; L.forEach(k => { if (SPORTS[k] && !S.profile.sports.includes(k)) S.profile.sports.push(k); }); }
const TC_OPTS = [['cooper', '🏃 Cooper 12 min'], ['vma6', '🏃 Course 6 min'], ['ftp20', '🚴 Vélo 20 min'], ['nage400', '🏊 400 m nage'], ['row2k', '🚣 2 000 m rameur'], ['ruffier', '❤️ Ruffier (maison)']];
function testCardioChips() {
  const rec = testCardioFor(), sp = { cooper: 'course', vma6: 'course', ftp20: 'vélo', nage400: 'natation', row2k: 'rameur' }[rec];
  return `${S.profile.endu || (S.profile.pratique || []).length || (S.profile.sports || []).length ? `<div class="tip" style="margin-top:12px">🎯 Test choisi pour votre sport${sp ? ` (${sp})` : ''} : il mesure votre forme là où vous vous entraînez. Vous pouvez en prendre un autre.</div>` : ''}
    <div class="chips" style="margin-top:10px;flex-wrap:wrap">${TC_OPTS.map(([k, l]) => `<button class="chip ${TS.cardio === k ? 'on' : ''}" onclick="TS.cardio='${k}';renderTest()">${l}${k === rec ? ' ⭐' : ''}</button>`).join('')}</div>`;
}
function testSportCardio(t) {
  const T = CARDIO_T[t], v = TS.res.ct && TS.res.ct.t === t ? TS.res.ct.v : '';
  return `<p class="mu small" style="margin-top:10px">${esc(T.how)}</p>${t === 'ftp20' ? '<p class="mu tiny">Pas de capteur de puissance ni de vélo qui affiche les watts ? Choisissez plutôt Cooper ou Ruffier.</p>' : ''}
    ${T.timer ? `<div class="bigclock" id="tC">${bkClk(T.timer)}</div><button class="btn w" onclick="testTimer(${T.timer},'tC')">${ic('play')}Lancer ${T.timer / 60} min</button>` : ''}
    <label class="f">${T.lab}<input class="in" id="tV" inputmode="${T.time ? 'text' : 'decimal'}" placeholder="ex. ${T.ph}" value="${v ? (T.time ? fmtMS(v) : v) : ''}"></label>`;
}
/* note de 1 à 5 avec les mêmes repères (selon le sexe et l’âge) que les tests cardio du suivi */
function testSportScore(ct, sc, sx) {
  const T = CARDIO_T[ct.t], a = TM_AGE(), info = {};
  if (ct.t === 'ftp20') { const bw = bodyKg() || +S.profile.poids || 70; info.ftp = Math.round(ct.v * .95); info.wkg = Math.round(info.ftp / bw * 100) / 100; sc.cardio = bandHi(info.wkg, T[sx].map(x => x * (1 - .07 * a))); S.perf = S.perf || {}; S.perf.ftp = info.ftp; }
  else if (T.hi) { sc.cardio = bandHi(ct.v, T[sx].map(x => x * (1 - .07 * a))); info.vma = ct.v / 100; S.perf = S.perf || {}; S.perf.vma = Math.round(info.vma * 10) / 10; }
  else { sc.cardio = bandLo(ct.v, T[sx].map(x => x * (1 + .07 * a))); info.p = ct.t === 'row2k' ? `${fmtMS(ct.v / 4)} /500 m` : `${fmtMS(ct.v / 4)} /100 m`; }
  return info;
}

/* ---------------------- « Je connais déjà mes chiffres » : saisie directe pour les sportifs ----------------------
   FTP, VMA ou chronos de course, natation, rameur, VO2max de la montre, FC max / repos, 1RM et tractions / pompes max.
   Tout est rangé comme un vrai test : zones, allures, charges de départ et programmes s’adaptent sans refaire d’effort. */
const KN_RUN = [[5, '5 km', .93], [10, '10 km', .89], [21.1, 'Semi-marathon', .84], [42.2, 'Marathon', .78]];
function knownStats() {
  const p = perf(), f = (id, lab, ph, v, mode = 'decimal') => `<label class="f">${lab}<input class="in" id="kn_${id}" inputmode="${mode}" placeholder="${ph}" value="${v || ''}"></label>`;
  const e1 = mv => { const m = tmList('force').filter(x => x.res[mv]).at(-1); return m ? Math.round(m.res[mv].e1) : ''; };
  sheet(`<h2>✍️ J’ai déjà mes chiffres</h2><p class="mu small">Vous êtes sportif et connaissez vos valeurs ? Entrez celles que vous avez (toutes sont facultatives) : l’appli s’en sert comme d’un test pour vos zones, allures, charges et programmes. Mettez des valeurs <b>récentes</b> (moins de 3 mois).</p>
    <h3 class="sec">❤️ Cœur</h3><div class="grid2">${f('fcmax', 'FC max', '190', S.perf && S.perf.fcmax, 'numeric')}${f('fcrep', 'FC au repos', '52', p.fcrep, 'numeric')}</div>${f('vo2', 'VO₂max (montre ou labo, ml/kg/min)', '52', S.perf && S.perf.vo2)}
    <h3 class="sec">🏃 Course</h3><div class="grid2">${f('vma', 'VMA (km/h)', '16,5', S.perf && S.perf.vma)}<div></div>
      <label class="f">ou un chrono récent<select class="in" id="kn_rd">${KN_RUN.map(([d, n]) => `<option value="${d}" ${d === 10 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${f('rt', 'Temps (h:mm:ss)', '45:00', '', 'text')}</div>
    <h3 class="sec">🚴 Vélo</h3><div class="grid2">${f('ftp', 'FTP (watts)', '250', p.ftp, 'numeric')}<div></div></div>
    <h3 class="sec">🏊 Natation · 🚣 Rameur</h3><div class="grid2">${f('n400', '400 m nage libre', '7:30', '', 'text')}${f('r2k', '2 000 m rameur', '7:40', '', 'text')}</div>
    <h3 class="sec">🏋️ Force (1RM = charge max sur 1 répétition)</h3><div class="grid2">${f('squat', 'Squat 1RM (kg)', '100', e1('squat'))}${f('dc', 'Développé couché 1RM', '80', e1('dc'))}${f('sdt', 'Soulevé de terre 1RM', '130', e1('sdt'))}${f('dm', 'Développé militaire 1RM', '50', e1('dm'))}
      ${f('trac', 'Tractions max (rép.)', '12', '', 'numeric')}${f('pomp', 'Pompes max (rép.)', '40', '', 'numeric')}</div>
    <p class="mu tiny">Vous connaissez plutôt une série (ex. 90 kg × 5) ? Faites le test de force guidé : l’appli estime le 1RM.</p>
    <button class="btn pri w" style="margin-top:10px" onclick="knownSave()">${ic('check')}Enregistrer mes chiffres</button>`);
}
function knownSave() {
  const num = (id, a, b) => { const e = $('#kn_' + id); if (!e || !String(e.value).trim()) return null; const v = +String(e.value).replace(',', '.'); if (!(v >= a && v <= b)) throw new Error(e.closest('label').firstChild.textContent.trim()); return v; };
  const tim = (id, a, b) => { const e = $('#kn_' + id); if (!e || !String(e.value).trim()) return null; const v = triSec(e.value); if (!(v >= a && v <= b)) throw new Error(e.closest('label').firstChild.textContent.trim()); return v; };
  let V; try { V = { fcmax: num('fcmax', 120, 230), fcrep: num('fcrep', 30, 110), vo2: num('vo2', 20, 95), vma: num('vma', 8, 26), rt: tim('rt', 600, 8 * 3600), ftp: num('ftp', 60, 600), n400: tim('n400', 200, 1800), r2k: tim('r2k', 330, 1200),
    squat: num('squat', 10, 450), dc: num('dc', 10, 350), sdt: num('sdt', 10, 500), dm: num('dm', 5, 250), trac: num('trac', 0, 80), pomp: num('pomp', 0, 200) }; }
  catch (e) { return toast('Valeur improbable : ' + e.message, 4000); }
  if (V.rt && !V.vma) { const d = +$('#kn_rd').value, k = KN_RUN.find(x => x[0] === d)[2]; V.vma = Math.round(d / (V.rt / 3600) / k * 10) / 10; }
  if (!Object.values(V).some(v => v != null)) return toast('Entrez au moins une valeur');
  const P = S.perf = S.perf || {}, bw = bodyKg() || +S.profile.poids || 0, sx = S.profile.sexe === 'f' ? 'f' : 'h', push = o => { S.tmods = S.tmods || []; S.tmods.push({ id: uid(), date: today(), src: 'saisie', ...o }); };
  ['fcmax', 'fcrep', 'vo2', 'vma', 'ftp'].forEach(k => { if (V[k] != null) P[k] = V[k]; });
  /* chaque valeur cardio devient un résultat de test (mêmes repères que les tests guidés) */
  const card = []; if (V.vma) card.push({ t: 'vma6', v: Math.round(V.vma * 100) }); if (V.ftp) card.push({ t: 'ftp20', v: Math.round(V.ftp / .95) }); if (V.n400) card.push({ t: 'nage400', v: V.n400 }); if (V.r2k) card.push({ t: 'row2k', v: V.r2k });
  card.forEach(c => { const sc = {}, info = testSportScore(c, sc, sx); push({ k: 'cardio', t: c.t, res: { v: c.v, ...info }, sc: sc.cardio }); });
  const res = {}; ['squat', 'dc', 'sdt', 'dm'].forEach(mv => { if (V[mv]) res[mv] = { kg: V[mv], reps: 1, e1: V[mv], s: strScore(mv, V[mv], bw) }; });
  if (Object.keys(res).length) push({ k: 'force', eq: 'salle', bw, res, sc: Math.round(Object.values(res).reduce((a, x) => a + x.s, 0) / Object.keys(res).length) });
  /* niveau global : comme le test de départ, avec ce qui a été saisi */
  const tr = {}; if (V.pomp != null) tr.pompes = V.pomp; if (V.trac != null) tr.tractions = V.trac;
  const best = card.map(c => { const sc = {}; testSportScore(c, sc, sx); return [sc.cardio, c]; }).sort((a, b) => b[0] - a[0])[0]; if (best) tr.ct = best[1]; else if (V.vo2) tr.cooper = Math.round(V.vo2 * 44.73 + 504.9);
  const r = scoreTest(tr), sc = r.scores;
  if (res.squat || res.sdt) sc.force_bas = Math.max(...[res.squat, res.sdt].filter(Boolean).map(x => x.s));
  const up = [res.dc, res.dm].filter(Boolean).map(x => x.s); if (up.length) sc.force_haut = sc.force_haut ? Math.round((sc.force_haut + Math.max(...up)) / 2) : Math.max(...up);
  const vals = Object.values(sc);
  if (vals.length) { r.avg = vals.reduce((a, b) => a + b, 0) / vals.length; const mn = Math.min(...vals); r.level = r.avg >= 3.9 && mn >= 3 && vals.length >= 3 ? 3 : r.avg >= 2.8 ? 2 : 1; if (r.level === 3 && r.avg >= 4.6 && Object.keys(r.elite || {}).length >= 1) r.level = 4; r.levelTxt = NIV[r.level];
    S.tests.push({ date: today(), age: +S.profile.age || null, ...r, src: 'saisie' }); }
  S.skipTest = true; save(); closeSheet(); render(); try { syncSoon(true); } catch (e) {}
  toast(`✅ Chiffres enregistrés${vals.length ? ' · niveau ' + r.levelTxt : ''} : zones, allures et charges mises à jour`, 4500);
}
