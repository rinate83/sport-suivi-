// ===================== Onglet Progrès (historique, comparateur, récupération) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// ---------- 4. bilan de la semaine / du mois ----------
function bilan(period) {
  const days = period === 'mois' ? 30 : 7, d0 = new Date(); d0.setDate(d0.getDate() - days + 1); const from = ymd(d0), p0 = new Date(d0); p0.setDate(p0.getDate() - days); const pfrom = ymd(p0);
  const cur = S.sessions.filter(s => s.date >= from), prev = S.sessions.filter(s => s.date >= pfrom && s.date < from), goal = [...Array(days)].reduce((a, _, i) => a + goalOn(ymdAdd(from, i)), 0) / 7;
  const T0 = sessTot(cur), mins = T0.min, pmins = sessTot(prev).min, dset = T0.days;
  const prs = cur.flatMap(s => (s.items || []).flatMap(it => it.sets.filter(z => z.pr).map(z => `${mvName(it)} : ${z.kg} kg × ${z.reps}`)));
  const prog = []; new Set(cur.flatMap(s => (s.items || []).map(i => i.mv))).forEach(mv => {
    const slow = mvSlow(mv), best = arr => Math.max(0, ...arr.flatMap(s => (s.items || []).filter(i => i.mv === mv).flatMap(i => tpKeep(i, slow).filter(z => z.done && +z.kg && +z.reps).map(z => e1rm(+z.kg, +z.reps)))));
    const a = best(S.sessions.filter(s => s.date < from)), b = best(cur); if (a && b) prog.push([mvName({ mv }), Math.round((b - a) / a * 100)]);
  });
  prog.sort((x, y) => y[1] - x[1]);
  const Z = weekZones(Math.min(days, 14)), low = ['pecs', 'dorsaux', 'quadris', 'ischios', 'fessiers', 'epaules', 'abdos'].filter(k => (Z[k] || 0) < (days === 7 ? 4 : 8)), stg = stagnantList();
  const reg = Math.round(Math.min(1, T0.n / goal) * 100); // même compteur que l’accueil (séances éclair exclues) : des séances, pas des jours
  let tip = reg < 60 ? `Régularité d’abord : vise ${Math.ceil(goal)} séances, même courtes (20 min comptent).` : stg.length ? `Change quelque chose sur ${mvName({ mv: stg[0] })} : il stagne (voir solutions).` : low.length ? `Ajoute du travail pour : ${low.slice(0, 2).map(k => ZN[k]).join(' et ')}.` : prs.length ? 'Belle période : garde le cap et dors bien pour consolider ces records.' : 'Pense à augmenter légèrement les charges : la progression vient de là.';
  return { days, n: T0.n, mins, pmins, dset, goal, reg, prs, prog, low, stg, tip };
}
function bilanSheet(period = 'semaine') {
  const B = bilan(period), d = B.mins - B.pmins;
  sheet(`<h2>📊 Bilan des ${period === 'mois' ? '30' : '7'} derniers jours</h2><div class="seg" style="margin:6px 0 12px"><button class="${period === 'semaine' ? 'on' : ''}" onclick="bilanSheet('semaine')">7 jours</button><button class="${period === 'mois' ? 'on' : ''}" onclick="bilanSheet('mois')">30 jours</button></div>
    <div class="grid3"><div class="kpi"><div class="l">Séances</div><div class="v">${B.n}</div></div><div class="kpi"><div class="l">Temps</div><div class="v" style="font-size:18px">${hmin(B.mins)}</div><div class="mu tiny">${d >= 0 ? '▲' : '▼'} ${hmin(Math.abs(d))}</div></div><div class="kpi"><div class="l">Régularité</div><div class="v">${B.reg}<small>%</small></div><div class="mu tiny">${B.dset}/${Math.round(B.goal)} jours</div></div></div>
    <div class="tip" style="margin-top:12px">🎯 <b>${period === 'mois' ? 'À changer le mois prochain' : 'Pour la semaine prochaine'} :</b> ${esc(weekAdvice(B))}</div>
    ${bilanExtras(B)}
    ${B.prs.length ? `<h3 class="sec">🏅 Records</h3><div class="card">${B.prs.slice(0, 6).map(x => `<div class="small">${esc(x)}</div>`).join('')}</div>` : ''}
    ${B.prog.length ? `<h3 class="sec">📈 Progrès (1RM estimé vs avant)</h3><div class="card">${B.prog.slice(0, 6).map(([n, p]) => `<div class="row" style="justify-content:space-between"><span class="small">${esc(n)}</span><b style="color:${p > 0 ? 'var(--acT2)' : p < 0 ? '#fb7185' : 'var(--mu)'}">${p > 0 ? '+' : ''}${p} %</b></div>`).join('')}</div>` : ''}
    ${B.stg.length ? `<h3 class="sec">📉 Stagnations</h3>${B.stg.slice(0, 4).map(mv => `<button class="li" onclick="stagnationSheet('${mv}')"><span class="em">📉</span><span class="t"><b>${esc(mvName({ mv }))}</b><small>Pas de progrès sur 3 séances · voir les solutions</small></span>${ic('right')}</button>`).join('')}` : ''}
    ${B.low.length ? `<h3 class="sec">💤 Peu travaillés</h3><div class="chips">${B.low.map(k => `<button class="chip" onclick="closeSheet();libFromZone('${k}')">${ZN[k]}</button>`).join('')}</div>` : ''}`);
  S.bilanSeen = today(); save();
}
// v17.9 bilan hebdo : articulations + mouvements filmés, et un conseil qui tient compte de tout
function bilanVa(days) {
  if (typeof vaHist !== 'function') return null; const d0 = new Date(); d0.setDate(d0.getDate() - days + 1); const from = ymd(d0), p0 = new Date(d0); p0.setDate(p0.getDate() - days); const pf = ymd(p0);
  const all = Object.entries(vaHist()).flatMap(([k, L0]) => L0.map(x => ({ ...x, k }))), cur = all.filter(x => x.date >= from), prev = all.filter(x => x.date >= pf && x.date < from);
  if (!cur.length) return null; const avg = A => A.length ? Math.round(A.reduce((a, x) => a + (+x.score || 0), 0) / A.length) : null;
  const byK = {}; cur.forEach(x => (byK[x.k] = byK[x.k] || []).push(x)); const worst = Object.entries(byK).map(([k, A]) => [k, avg(A)]).sort((a, b) => a[1] - b[1])[0];
  return { n: cur.length, avg: avg(cur), prev: avg(prev), worst };
}
function bilanJb() { return typeof jbOn === 'function' && jbOn() ? JB_Z.map(z => jbState(z)).filter(x => x.pct >= 60 || x.k === 'douleur').sort((a, b) => b.pct - a.pct) : []; }
function weekAdvice(B) {
  const J = bilanJb(), pain = J.find(x => x.k === 'douleur'), over = J.find(x => x.k === 'depasse' || x.k === 'presque'), V = B.days === 7 ? bilanVa(7) : null;
  if (pain) { const lv = Math.max(0, ...Object.entries(S.pain || {}).filter(([k]) => k === pain.z || k.startsWith(pain.z)).map(([, p]) => +p.lvl || 0)); return `Douleur signalée sur ${JB_NOM_MIN[pain.z]} : ménage-les et consulte si ça dure.${lv >= 4 ? ' Tes séances du jour éviteront cette zone automatiquement.' : ' Allège les exercices qui la sollicitent et arrête si la douleur monte.'}`; }
  if (over) return `${JB_NOM[over.z]} à ${over.pct} % de ton budget : répartis l’effort, tes séances du jour proposeront des exercices qui les épargnent.`;
  if (V && V.avg != null && V.avg < 70 && V.worst) return `Technique d’abord sur ${VA_FICHES[V.worst[0]].nom} (score moyen ${V.worst[1]}) : baisse un peu la charge et refilme une série.`;
  const t = S.tests.at(-1); if (t && daysSince(t.date) >= 90) return 'Ton test de capacités a plus de 3 mois : refais-le pour remettre tes charges à jour.';
  return B.tip;
}
function bilanExtras(B) {
  let h = '';
  const J = bilanJb(); if (J.length) h += `<h3 class="sec">🦴 Articulations</h3><div class="card">${J.slice(0, 4).map(x => `<div class="row" style="justify-content:space-between;margin:3px 0"><span class="small">${x.ic} ${JB_NOM[x.z]}</span><b style="color:${x.col}">${x.pct} %</b></div>`).join('')}<div class="mu tiny">Budget de la semaine glissante (repère, pas une mesure médicale).</div></div>`;
  const V = bilanVa(B.days); if (V) h += `<h3 class="sec">📹 Mouvements filmés</h3><div class="card"><div class="small">${V.n} série${V.n > 1 ? 's' : ''} analysée${V.n > 1 ? 's' : ''} · score moyen <b>${V.avg}</b>${V.prev != null ? ` (${V.avg - V.prev >= 0 ? '+' : ''}${V.avg - V.prev} vs avant)` : ''}</div>${V.worst && V.worst[1] < 80 ? `<div class="mu small" style="margin-top:4px">À travailler : ${esc(VA_FICHES[V.worst[0]].nom)} (${V.worst[1]})</div>` : ''}</div>`;
  return h;
}
function bilanBanner() {
  const d = new Date(), wk = d.getDay() === 0 || d.getDay() === 1, first = d.getDate() === 1; if ((!wk && !first) || S.bilanSeen === today() || (d.getDay() === 1 && S.bilanSeen === ymd(new Date(d - 864e5))) || S.sessions.length < 2) return '';
  return `<div class="card" style="border-color:rgba(129,140,248,.5);cursor:pointer" onclick="bilanSheet('${first ? 'mois' : 'semaine'}')"><b>📊 Ton bilan ${first ? 'du mois' : 'de la semaine'} est prêt</b><div class="mu small">Séances, records, charges, articulations, mouvements filmés et un conseil pour la suite.</div></div>`;
}
function vCharges() {
  const M = liftedMvs(); if (!CH.sel) CH.sel = M.slice(0, 3);
  CH.sel = CH.sel.filter(m => M.includes(m));
  let h = `<h1 class="vt">Progression des charges</h1>`;
  if (!M.length) { $('#view').innerHTML = h + `<div class="card empty"><div class="e">📈</div>Valide des séries avec une charge (kg) : tes courbes apparaîtront ici.</div>`; return; }
  h += `<div class="seg" style="margin:4px 0 8px">${[['max', 'Charge max'], ['rm', '1RM estimé'], ['vol', 'Volume']].map(([k, l]) => `<button class="${CH.mode === k ? 'on' : ''}" onclick="CH.mode='${k}';render()">${l}</button>`).join('')}</div>
    <div class="chips hs">${[[90, '3 mois'], [180, '6 mois'], [365, '1 an'], [9999, 'Tout']].map(([k, l]) => `<button class="chip ${CH.per === k ? 'on' : ''}" onclick="CH.per=${k};render()">${l}</button>`).join('')}</div>
    <div class="card" style="margin-top:10px"><canvas class="ch" id="liftChart" height="440"></canvas><div id="liftLeg"></div><p class="mu tiny" style="margin:6px 0 0">${{ max: 'Charge la plus lourde de chaque séance (kg)', rm: '1RM estimé (Epley) : comparable même si les répétitions changent', vol: 'Volume de la séance : répétitions × kg' }[CH.mode]}</p></div>
    <h3 class="sec">Exercices affichés (jusqu’à 5)</h3><div class="chips" style="flex-wrap:wrap">${M.map(m => `<button class="chip ${CH.sel.includes(m) ? 'on' : ''}" onclick="chTog('${m}')">${esc(mvName({ mv: m }))}</button>`).join('')}</div>`;
  if (CH.sel.some(mvMixed)) h += `<p class="mu tiny" style="margin:6px 2px 0">🎵 ${CH.sel.filter(mvMixed).map(m => `${esc(mvName({ mv: m }))} : séries ${mvSlow(m) ? 'en tempo' : 'sans tempo'}`).join(' · ')} (comme ta dernière séance). Les deux se suivent à part.</p>`;
  h += `<h3 class="sec">Résumé</h3>${CH.sel.map((m, i) => { const S0 = liftSeries(m, CH.mode).filter(p => p[0] >= Date.now() - CH.per * 864e5); if (!S0.length) return ''; const a = S0[0][1], b = S0.at(-1)[1], p = a ? Math.round((b - a) / a * 100) : 0;
    return `<button class="li" onclick="openMv('${m}')"><span class="em" style="color:${PAL[i]}">●</span><span class="t"><b>${esc(mvName({ mv: m }))}</b><small>${String(a).replace('.', ',')} → ${String(b).replace('.', ',')} ${CH.mode === 'vol' ? 'kg de volume' : 'kg'} · ${S0.length} séances</small></span><b style="color:${p >= 0 ? 'var(--acT2)' : '#fb7185'}">${p >= 0 ? '+' : ''}${p} %</b></button>`; }).join('')}`;
  $('#view').innerHTML = h;
  const lim = Date.now() - CH.per * 864e5, ser = CH.sel.map((m, i) => ({ n: mvName({ mv: m }), pts: liftSeries(m, CH.mode).filter(p => p[0] >= lim), col: PAL[i] }));
  setTimeout(() => { multiLine($('#liftChart'), ser); const l = $('#liftLeg'); if (l) l.innerHTML = legend(ser); }, 30);
}
function rankOf(xp = xpTotal()) { let i = 0; RANKS.forEach((r, k) => { if (xp >= r.xp) i = k; }); const nx = RANKS[i + 1]; return { i, r: RANKS[i], nx, xp, pct: nx ? (xp - RANKS[i].xp) / (nx.xp - RANKS[i].xp) : 1 }; }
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
function rankUp(i) {
  const r = RANKS[i], el = document.createElement('div'); el.className = 'rankup'; el.style.setProperty('--a', r.c[0]); el.style.setProperty('--b', r.c[1]);
  el.innerHTML = `<div class="rays"></div><div class="ru-in"><div class="ru-t">NOUVEAU RANG</div>${emblem(i, 170, 1)}<div class="ru-n">${r.n}</div><div class="ru-q">${r.q}</div><button class="btn pri" onclick="this.closest('.rankup').remove()">Continuer</button></div>`;
  document.body.appendChild(el); confetti(160); haptic([40, 60, 40, 60, 80]); beep(660, 120); setTimeout(() => beep(880, 120), 140); setTimeout(() => beep(1175, 260), 280); say(`Nouveau rang : ${r.n} !`);
}
function vProgres() {
  if (route.t) { progT = route.t; delete route.t; } if (progT === 'succes') { progT = 'apercu'; OPEN.succes = true; } if (progT === 'sports') progT = 'histo';
  const soc = !socHid(); // mode débutant, première semaine : amis, défis et badges attendent la première séance
  const T = [['apercu', 'Aperçu'], ['histo', 'Historique'], ['corps', 'Corps et tests'], ...(soc || progT === 'amis' ? [['amis', 'Amis']] : [])]; const V = (t, b) => `<h3 class="sec">${t}</h3>${b}`; // v21.0 : sections visibles, plus d’accordéon fermé
  let h = `${objSpot('disque', 'os-t')}<h1 class="vt">Suivi</h1><div class="seg">${T.map(([k, l]) => `<button class="${progT === k ? 'on' : ''}" aria-pressed="${progT === k}" onclick="progT='${k}';render()">${l}</button>`).join('')}</div>`;
  let P0; const P = new Proxy({}, { get: (_, k) => (P0 = P0 || profilSegs())[k] }); // v25.3 : calculé seulement par la page qui s’en sert
  // badges hors séance (tests, mensurations…) : vérifiés une fois après l’affichage, seulement si les données ont changé
  if (window.__bdgT !== S._ts) { window.__bdgT = S._ts; setTimeout(() => checkBadges(1), 600); }
  // Aperçu : l’essentiel visible (carrousel du mois, phrase du mois, forme, objectifs), le détail replié
  if (progT === 'apercu') { // v21.1 : un résumé, puis une ligne par rubrique (chaque ligne ouvre sa page)
    const SB = { coup: ['👀', 'En un coup d’œil', () => homeKpis() + homeGlance() || '<div class="card empty">Pas encore de séance.</div>'], charge: ['⚖️', 'Charge de la semaine', () => (typeof chargeCard === 'function' ? chargeCard() : overloadCard())],
      prog: ['💪', 'Mes progrès et records', () => progHtml() + (typeof projCard === 'function' ? projCard() : '') + (typeof vaProgressCard === 'function' ? vaProgressCard() : '')], recup: ['🔋', 'Récupération et muscles', () => recovHtml() + V('🫀 Muscles travaillés cette semaine', muscleMapCard())],
      badges: ['🏅', 'Badges, rangs et série', () => rankCard() + P.succes], obj: ['🎯', 'Objectifs', () => goalsCard() + P.goals + (S.event && S.event.type && S.event.type !== 'compet' && phase() ? objCard() : '')],
      outils: ['📊', 'Charges, bilans et partage', () => `<div class="grid2 tools2" style="margin:14px 0 4px"><button class="btn" onclick="go('charges')">📈 Mes charges</button><button class="btn" onclick="bilansSheet()">📊 Bilans & PDF</button><button class="btn" onclick="heatSheet()">🔥 Carte de chaleur</button><button class="btn" onclick="go('sports',{t:'histo'})">⚖️ Comparer</button><button class="btn" onclick="bilanSheet()">🗓️ Bilan de la semaine</button><button class="btn" onclick="monthReport()">📆 Rapport du mois</button></div>` + `<button class="btn ghost w" style="margin-top:12px" onclick="weekRecapImage(0)">📤 Partager ma semaine</button>`] };
    const k = route.s && SB[route.s] ? route.s : null;
    const sub = Object.fromEntries([['coup', 'Ma semaine, derniers records, projections, articulations, souvenir'], ['charge', 'Par articulation, comparée à d’habitude'], ['prog', 'Ce qui monte, stagne ou baisse'], ['recup', 'Qui est prêt, qui doit souffler'], ['badges', 'Ce que tu as débloqué'], ['obj', 'Semaine, date à viser'], ['outils', 'Courbes, PDF, carte de chaleur, comparer']].map(([x, d]) => [x, subRow('sports', x, SB[x][0], SB[x][1], d)]));
    const amis = `<button class="li" onclick="progT='amis';render();window.scrollTo(0,0)"><span class="em">🏆</span><span class="t"><b>Défis et classement</b><small>Avec tes amis, si tu actives ton profil (facultatif)</small></span>${ic('right')}</button>`;
    if (k) h = subHead('sports', 'Suivi', SB[k][0] + ' ' + SB[k][1]) + SB[k][2]();
    else h += monthLine() + (isNewbie() ? '' : `<div class="card" style="cursor:pointer" onclick="readinessSheet()">${readinessHtml()}</div>`) + stuckCard()
      + (S.easy ? sub.prog + sub.recup + sub.obj + (soc ? sub.badges : '') + `<div style="height:8px"></div>` + fold('suivi_all', '📈 Tout le suivi', 'Touche pour déplier : charge, bilans, partage' + (soc ? ', amis' : ''), sub.coup + sub.charge + sub.outils + (soc ? amis : ''))
        + (soc ? '' : '<p class="mu small" style="margin:14px 2px 0;line-height:1.5">🏅 Badges, amis et défis arrivent après ta première séance. <button class="lnk" onclick="S.socShow=1;save();render()">Les afficher maintenant</button></p>')
        : sub.coup + sub.charge + sub.prog + sub.recup + sub.badges + sub.obj + sub.outils + amis);
  }
  else if (progT === 'histo') h += homeCal() + histHtml(); /* calendrier actuel, inchangé */
  else if (progT === 'corps') h += `<div class="grid2" style="margin:12px 0"><button class="btn" onclick="startTest()">🧪 Test de capacités</button><button class="btn" onclick="tmodHub()">🔬 Tests complémentaires</button><button class="btn" onclick="mesStart()">⚖️ Mensurations</button><button class="btn" onclick="photoMonthSheet()">📸 Photo du mois</button><button class="btn" onclick="fcRestSheet()">💓 Pouls au repos</button><button class="btn" onclick="openCoach()">❤️ Zones cardio</button></div>` + P.tests + P.corps;
  else h += amisHtml() + `<div style="height:8px"></div>` + liRow('🎓', 'Coach', '« Mon coach » et « Espace coach » sont dans Moi', "go('profil')") + `<button class="li" style="margin-top:8px" onclick="go('defis')"><span class="em">🔗</span><span class="t"><b>Défis par lien</b><small>Sans compte : un lien qui circule entre amis</small></span>${ic('right')}</button>`;
  $('#view').innerHTML = h;
  if (progT === 'corps') { bodyChart(); drawTestEvo(); } if (progT === 'histo') hcarInit(); if (route.s === 'coup' && typeof hhInit === 'function') hhInit(); loadThumbs();
}
function bilansSheet() {
  sheet(`<h2>📊 Bilans</h2>
    <button class="li" onclick="closeSheet();bilanSheet()"><span class="em">🗓️</span><span class="t"><b>Bilan de la semaine</b><small>Séances, régularité, conseils pour la suivante</small></span>${ic('right')}</button>
    <button class="li" onclick="closeSheet();monthReport()"><span class="em">📆</span><span class="t"><b>Rapport du mois</b><small>À lire dans l’appli</small></span>${ic('right')}</button>
    <button class="li" onclick="pdfSheet()"><span class="em">📄</span><span class="t"><b>Bilan mensuel en PDF</b><small>À garder ou à envoyer à un coach, kiné, médecin</small></span>${ic('right')}</button>`);
}
// v20.1 : UNE seule façon de totaliser (accueil, progrès, profil, historique) : séances comptées = hors séances éclair ; temps = durée réelle de toutes
function sessTot(L) { const C = L.filter(countable); return { n: C.length, nMini: L.length - C.length, min: L.reduce((a, s) => a + (+s.dur || 0), 0), km: L.reduce((a, s) => a + distKm(s), 0), kcal: L.reduce((a, s) => a + kc(s), 0), days: new Set(C.map(s => s.date)).size }; }
function monthStats(mo = moKey()) {
  const L = S.sessions.filter(s => (s.date || '').startsWith(mo) && !(s.ext && s.ext.src === 'strava'));
  return { mo, ms: L.filter(countable).length, mm: Math.round(L.reduce((a, s) => a + Math.min(+s.dur || 0, 180), 0)), mk: Math.round(L.reduce((a, s) => a + distKm(s), 0)), md: Math.round(L.reduce((a, s) => a + (+s.deniv || 0), 0)), mj: new Set(L.map(s => s.date)).size };
}
// ---------- accueil : calendrier du mois + suivi (séances, jours actifs, temps, km, objectif) ----------
// date de départ du suivi : création du profil (ou, pour un ancien profil, la 1re séance / le 1er questionnaire)
function sinceDay() { const P = S.profile || {}; if (P.since) return P.since; const c = [...(S.sessions || []).map(s => s.date), S.health && S.health.done].filter(Boolean).sort()[0]; return c && c < today() ? c : today(); }
function monthTrack(y, m) {
  const k0 = ymd(new Date(y, m, 1)), k1 = ymd(new Date(y, m + 1, 0)), L = S.sessions.filter(s => s.date >= k0 && s.date <= k1);
  const TT = sessTot(L), days = TT.days, min = TT.min, km = TT.km;
  const nd0 = new Date(y, m + 1, 0).getDate(), cur = y === new Date().getFullYear() && m === new Date().getMonth(), past0 = cur ? new Date().getDate() : nd0;
  // l'objectif ne compte qu'à partir de la création du profil : les jours d'avant ne sont ni actifs ni manqués
  const sd = sinceDay(), d1 = sd > k0 && sd <= k1 ? +sd.slice(8, 10) : sd > k1 ? nd0 + 1 : 1, nd = Math.max(0, nd0 - d1 + 1), past = Math.max(0, past0 - d1 + 1);
  // v26.0 : mois en cours pendant une reprise = rythme de la reprise ; mois passé = rythme demandé jour par jour
  const slow = cur && careSlow(), gAt = i => slow ? wantPerWeek() : goalOn(ymd(new Date(y, m, d1 + i))), sumG = n => [...Array(n)].reduce((a, _, i) => a + gAt(i), 0), goal = Math.round(sumG(nd) / 7), soFar = Math.floor(sumG(past) / 7);
  const pk = ymd(new Date(y, m - 1, 1)), pk1 = ymd(new Date(y, m, 0)), pv = S.sessions.filter(s => s.date >= pk && s.date <= pk1), pvDays = new Set(pv.filter(s => +parseD(s.date).getDate() <= past).map(s => s.date)).size;
  return { n: TT.n, days, min, km, goal, soFar, slow, cur, pvDays, before: d1 > nd0, nd, d1, nd0, y, m };
}
// ---------- même charge depuis des semaines alors que tout est réussi : il faut augmenter ----------
function stuckOf(mv) {
  const H0 = mvHistory(mv, 8).filter(h => daysSince(h.s.date) <= 56); if (H0.length < 3) return null;
  const top = h => { const d = h.it.sets.filter(z => z.done && z.w !== 'E'); return { kg: Math.max(0, ...d.map(z => +z.kg || 0)), r: Math.min(...d.map(z => z.sec != null ? +z.sec || 0 : +z.reps || 0)) }; };
  const T0 = H0.map(top); let n = 1; while (n < H0.length && itSlow(H0[n].it) === itSlow(H0[0].it) && T0[n].kg === T0[0].kg && T0[n].r === T0[0].r) n++; // séances d’affilée identiques, en partant de la plus récente
  const H = H0.slice(0, n), T = T0.slice(0, n), span = daysSince(H.at(-1).s.date) - daysSince(H[0].s.date);
  if (n < 3 || span < 13 || daysSince(H[0].s.date) > 21 || !H.every(success)) return null;
  return { mv, kg: T[0].kg, r: T[0].r, n, weeks: Math.round(span / 7) + 1, timed: H[0].it.sets.some(z => z.sec != null) };
}
function stuckLifts() { const seen = new Set(); return S.sessions.filter(s => daysSince(s.date) <= 21).flatMap(s => (s.items || []).map(i => i.mv)).filter(mv => !seen.has(mv) && seen.add(mv)).map(stuckOf).filter(Boolean); }
function stuckCard() {
  const L0 = stuckLifts().slice(0, 2); if (!L0.length) return '';
  return `<div class="card" style="border-color:rgba(34,197,94,.55)"><b>🚀 Tu peux augmenter</b>${L0.map(x => { const H = mvHistory(x.mv, 1), tg = +H[0].it.target || x.r, sg = suggest(x.mv, tg, x.timed) || {};
    const nxt = sg.kg != null && sg.kg > x.kg ? `passe à <b>${kgTxt(sg.kg)} kg</b>${sg.reps ? ' × ' + sg.reps : ''}` : sg.reps ? `vise <b>${sg.reps} répétitions</b>${x.kg ? ' à ' + kgTxt(x.kg) + ' kg' : ''}` : sg.sec ? `tiens <b>${secTxt(sg.sec)}</b>` : 'ajoute un peu de charge ou une répétition';
    return `<div class="mu small" style="margin-top:6px;line-height:1.5"><b>${esc(mvName({ mv: x.mv }))}</b> : ${x.n} séances d’affilée (${x.weeks} semaines) ${x.kg ? 'à ' + kgTxt(x.kg) + ' kg × ' + x.r : x.timed ? 'à ' + x.r + ' s' : 'à ' + x.r + ' répétitions'}, toutes les séries réussies → ${nxt}.</div>`; }).join('')}
    <div class="mu tiny" style="margin-top:6px">Sans hausse régulière, le corps arrête de progresser. La séance du programme te proposera déjà ces charges.</div></div>`;
}
function progOf(mv, days) {
  const slow = mvSlow(mv), pts = []; [...S.sessions].filter(s => daysSince(s.date) <= days).sort((a, b) => a.date.localeCompare(b.date)).forEach(s => (s.items || []).filter(i => i.mv === mv).forEach(it => {
    const d = tpKeep(it, slow).filter(tpW); if (!d.length) return; const kg = d.filter(z => +z.kg && +z.reps);
    if (kg.length) { const b = kg.reduce((p, z) => e1rm(+z.kg, +z.reps) > e1rm(+p.kg, +p.reps) ? z : p); pts.push({ v: e1rm(+b.kg, +b.reps), t: `${kgTxt(+b.kg)} kg × ${b.reps}`, kg: 1 }); }
    else { const tm = d.some(z => z.sec != null), v = Math.max(...d.map(z => tm ? +z.sec || 0 : +z.reps || 0)); if (v) pts.push({ v, t: tm ? v + ' s' : v + ' rép.', kg: 0 }); }
  }));
  if (pts.length < 2) return null; const a = pts[0], b = pts.slice(-2).reduce((p, q) => q.v >= p.v ? q : p);
  return { mv, n: pts.length, a, b, pts: pts.map(p => p.v), pc: Math.round((b.v / a.v - 1) * 100) };
}
function progList(days) { const c = {}; S.sessions.filter(s => daysSince(s.date) <= days).forEach(s => (s.items || []).forEach(it => { if (it.sets.some(z => z.done)) c[it.mv] = (c[it.mv] || 0) + 1; })); return Object.keys(c).filter(m => c[m] >= 2).sort((x, y) => c[y] - c[x]).slice(0, 10).map(m => progOf(m, days)).filter(Boolean); }
function progHtml(mini) {
  const L0 = progList(PG_W), sw = `<div class="seg" style="margin:4px 0 8px">${[[28, '4 semaines'], [84, '12 semaines']].map(([k, l]) => `<button class="${PG_W === k ? 'on' : ''}" onclick="PG_W=${k};render()">${l}</button>`).join('')}</div>`;
  if (!L0.length) return sw + '<div class="mu small" style="padding:24px 8px;text-align:center">Fais au moins 2 séances avec le même exercice : tu verras ici ce qui progresse, ce qui stagne et ce qui baisse.</div>';
  const row = x => `<button class="li" style="padding:8px 4px" onclick="openMv('${x.mv}')"><span class="t"><b>${esc(mvName({ mv: x.mv }))}</b><small>${esc(x.a.t)} → ${esc(x.b.t)} · ${x.n} séances</small></span>${sparkSvg(x.pts, x.pc >= 2)}<b style="color:${x.pc >= 2 ? 'var(--acT2)' : x.pc <= -3 ? '#fb7185' : 'var(--mu)'}">${x.pc > 0 ? '+' : ''}${x.pc} %</b></button>`;
  const up = L0.filter(x => x.pc >= 2), flat = L0.filter(x => x.pc > -3 && x.pc < 2), down = L0.filter(x => x.pc <= -3), g = (t, A) => A.length ? `<div class="mu tiny" style="margin:8px 0 2px;font-weight:700">${t}</div>${A.map(row).join('')}` : '';
  if (mini) { const top = [...up.sort((p, q) => q.pc - p.pc).slice(0, 2), ...flat.slice(0, 1), ...down.slice(0, 1)].slice(0, 3);
    return sw + `<div class="row" style="gap:6px;margin-bottom:4px"><span class="pill ok">📈 ${up.length}</span><span class="pill">➖ ${flat.length}</span><span class="pill dan">📉 ${down.length}</span></div>` + top.map(row).join('') + `<a class="mu small" style="display:block;text-align:center;margin-top:4px;cursor:pointer" onclick="go('sports',{t:'apercu'})">Voir tout (${L0.length}) ›</a>`; }
  return sw + `<div class="mu tiny">Comparaison de la première séance de la période avec tes 2 dernières. Avec charge : la force estimée (1RM), donc comparable même si les répétitions changent.</div>`
    + g(`📈 Progresse (${up.length})`, up) + g(`➖ Stable (${flat.length}) : pense à augmenter`, flat) + g(`📉 En baisse (${down.length}) : fatigue, pause ou technique ?`, down)
    + `<button class="btn sm ghost w" style="margin-top:8px" onclick="go('charges')">📈 Voir les courbes de charges</button>`;
}
function histList() {
  const q = srchNorm(HIST_Q || ''), w = q.split(/\s+/).filter(Boolean);
  return [...S.sessions].filter(s => (!HIST_SP || s.sport === HIST_SP) && (!w.length || (n => w.every(x => n.includes(x)))(srchNorm([s.nom, (SPORTS[s.sport] || {}).nom, s.notes, ...(s.items || []).map(it => mvName(it))].join(' ')))))
    .sort((a, b) => b.date.localeCompare(a.date) || (+b.ts || 0) - (+a.ts || 0));
}
function histRows() {
  const L = histList(); if (!L.length) return `<div class="card empty"><div class="e">${objArt('rouleau', 'empty-obj')}</div>${S.sessions.length ? 'Aucune séance ne correspond.' : 'Aucune séance pour l’instant.'}<br><button class="btn pri" style="margin-top:10px" onclick="logForm()">✍️ Ajouter une séance déjà faite</button></div>`;
  let h = '', cur = '';
  L.slice(0, HIST_N).forEach(s => { const m = s.date.slice(0, 7); if (m !== cur) { cur = m; const MT = sessTot(L.filter(x => x.date.startsWith(m))), min = MT.min;
      h += `<h3 class="sec cap1" style="margin-top:14px">${parseD(m + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })} <span class="mu tiny" style="font-weight:400;text-transform:none">${MT.n} séance${MT.n > 1 ? 's' : ''}${MT.nMini ? ` + ${MT.nMini} éclair` : ''}${min ? ' · ' + hmin(min) : ''}</span></h3>`; }
    h += CMPSEL ? sessRow(s).replace(`onclick="openSession('${s.id}')"`, `onclick="cmpTap('${s.id}')"`).replace('<button class="li"', `<button class="li ${CMPSEL.includes(s.id) ? 'sel' : ''}"`) : sessRow(s); });
  if (CMPSEL) h = `<div class="card cmp-hint">⚖️ Touche ${CMPSEL.length ? '1 autre séance' : '2 séances'} du même sport à comparer <button class="btn sm ghost" onclick="cmpMode()">Annuler</button></div>` + h;
  if (L.length > HIST_N) h += `<button class="btn ghost w" style="margin-top:10px" onclick="HIST_N+=60;histRun()">Voir les séances plus anciennes (${L.length - HIST_N})</button>`;
  return h;
}
function histRun() { const e = $('#histL'); if (e) e.innerHTML = histRows(); const c = $('#histC'); if (c) c.textContent = histCount(); }
function histCount() { const T = sessTot(histList()); return `${T.n} séance${T.n > 1 ? 's' : ''}${T.nMini ? ` + ${T.nMini} éclair (non comptée${T.nMini > 1 ? 's' : ''})` : ''}${T.min ? ' · ' + hmin(T.min) : ''}`; }
function histHtml() {
  const cnt = {}; S.sessions.forEach(s => cnt[s.sport] = (cnt[s.sport] || 0) + 1); const sps = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
  return `<input class="in" type="search" placeholder="🔍 Rechercher : nom, sport, exercice…" value="${esc(HIST_Q)}" oninput="HIST_Q=this.value;HIST_N=40;histRun()" style="margin:12px 0 8px">
    ${sps.length > 1 ? `<div class="chips" style="flex-wrap:wrap;gap:6px"><button class="chip ${HIST_SP ? '' : 'on'}" onclick="HIST_SP='';HIST_N=40;render()">Tous (${S.sessions.length})</button>${sps.map(k => `<button class="chip ${HIST_SP === k ? 'on' : ''}" onclick="HIST_SP='${k}';HIST_N=40;render()">${(SPORTS[k] || SPORTS.autre).ic} ${esc((SPORTS[k] || SPORTS.autre).nom)} (${cnt[k]})</button>`).join('')}</div>` : ''}
    <div class="row" style="justify-content:space-between;margin-top:8px"><span class="mu small" id="histC">${histCount()}</span><div class="row" style="gap:6px"><button class="btn sm ${CMPSEL ? 'on' : ''}" id="cmpMB" onclick="cmpMode()">⚖️ Comparer</button><button class="btn sm" onclick="expressLog()">✍️ Ajouter</button></div></div>
    ${HIST_SP ? `<button class="li" style="margin-top:8px" onclick="go('sport',{sp:'${HIST_SP}'})"><span class="em">${(SPORTS[HIST_SP] || SPORTS.autre).ic}</span><span class="t"><b>Page ${esc((SPORTS[HIST_SP] || SPORTS.autre).nom)}</b><small>Records, courbes, séances types de ce sport</small></span>${ic('right')}</button>` : ''}
    <div id="histL">${histRows()}</div>
    <h3 class="sec" style="margin-top:18px">Par sport : records et suivi détaillé</h3>${vSports()}`;
}
function sessTime(s) { const t = +(s.start || s.ts || s.t0 || (s.ext && s.ext.start) || 0); if (t > 1e12) return t; if (t > 1e9) return t * 1000; const d = parseD(s.date); d.setHours(18, 0, 0, 0); return Math.min(d.getTime(), Date.now() - (+s.dur || 30) * 6e4); } // heure inconnue : 18 h, ou juste fini si c’est aujourd’hui
function muscleRecov(now = Date.now()) {
  const F = {}; Object.keys(ZN).forEach(k => F[k] = 0);
  const from = now - 5 * 864e5, rf = s => clamp(rpeOf(s) / 7, .6, 1.4);
  S.sessions.forEach(s => {
    const t = sessTime(s); if (t < from || t > now + 36e5) return; const h = Math.max(0, (now - t) / 36e5), add = {};
    (s.items || []).forEach(it => { const m = mvById(it.mv); if (!m) return; const n = (it.sets || []).reduce((t, z) => t + setFatigue(z), 0); if (!n) return;
      (m.pk || []).forEach(k => add[k] = (add[k] || 0) + n); (m.sk || []).forEach(k => add[k] = (add[k] || 0) + n / 2); });
    const C = !s.items && RECOV_CARDIO[s.sport]; if (C) Object.entries(C).forEach(([k, w]) => add[k] = (add[k] || 0) + w * Math.min(8, (+s.dur || 30) / 10));
    Object.entries(add).forEach(([k, n]) => { if (!(k in F)) return; const T = (RECOV_H[k] || 48) * clamp(.55 + n / 12, .55, 1.35), f = Math.min(100, n * 14 * rf(s)); F[k] += f * Math.max(0, 1 - h / T); });
  });
  const R = {}; Object.keys(F).forEach(k => R[k] = clamp(Math.round(100 - F[k]), 0, 100)); return R;
}
function recovZone(k) { const v = muscleRecov()[k]; toast(`${ZN[k]} : ${v} % récupéré${v < 50 ? ' — à laisser souffler' : v < 75 ? ' — travail léger possible' : v < 95 ? ' — presque prêt' : ' — prêt'}`); }
function recovHtml(mini) {
  const R = muscleRecov(), main = ['pecs', 'dorsaux', 'epaules', 'quadris', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'];
  const tired = main.filter(k => R[k] < 75).sort((a, b) => R[a] - R[b]), ready = main.filter(k => R[k] >= 95);
  const leg = `<div class="legend" style="justify-content:center"><span><i style="background:rgba(244,63,94,.85)"></i>&lt; 50 %</span><span><i style="background:rgba(245,158,11,.85)"></i>50–75 %</span><span><i style="background:rgba(34,197,94,.8)"></i>75–95 %</span><span><i class="recov-sw" style="background:#2b3447"></i>prêt</span></div>`;
  const txt = careOn() ? `🩹 ${esc(careWhy()[0].toUpperCase() + careWhy().slice(1))}. Muscles ${tired.length ? 'encore fatigués : ' + tired.slice(0, 3).map(k => ZN[k]).join(', ') : 'reposés'}, mais <b>pas de feu vert</b> pour une grosse séance.` : tired.length ? `À ménager : ${tired.slice(0, mini ? 3 : 6).map(k => `<b>${ZN[k]}</b> ${R[k]} %`).join(' · ')}` : '✅ Tous tes muscles sont récupérés : feu vert pour une grosse séance.';
  return `${mini ? '' : leg}<div class="${mini ? 'bodyp recov-mini' : 'bodyp'}">${bodySvg('f', k => recovCol(R[k]), 'recovZone')}${bodySvg('b', k => recovCol(R[k]), 'recovZone')}</div>
    <div class="mu small ${mini && !careOn() ? 'hc-1l' : ''}" style="margin-top:6px;text-align:center">${txt}</div>
    ${mini ? '' : `<div class="mu tiny" style="margin-top:8px;line-height:1.5">Estimation à partir de tes séances des 5 derniers jours (séries, ressenti, sports d’endurance). Prêts : ${ready.length ? ready.map(k => ZN[k]).join(', ') : '—'}. Touche un muscle pour le détail.</div>`}`;
}
// ---------- 3. Comparateur de séances ----------
function cmpCands(a) {
  const sim = b => (b.nom && a.nom && b.nom === a.nom ? 4 : 0) + (a.items && b.items ? (a.items.filter(i => b.items.some(j => j.mv === i.mv)).length) : 0)
    + (a.dist && b.dist ? 3 - Math.min(3, Math.abs(a.dist - b.dist) / Math.max(1, a.dist) * 10) : 0);
  return S.sessions.filter(b => b.id !== a.id && b.sport === a.sport).sort((p, q) => sim(q) - sim(p) || q.date.localeCompare(p.date)).slice(0, 25);
}
function cmpPick(id) {
  const a = S.sessions.find(x => x.id === id); if (!a) return; const C = cmpCands(a);
  if (!C.length) return toast('Aucune autre séance de ce sport à comparer');
  sheet(`<h2>⚖️ Comparer avec…</h2><p class="mu small">${esc(a.nom || SPORTS[a.sport].nom)} du ${fmtDate(a.date)}. Les séances les plus proches sont en tête.</p>
    ${C.map(b => `<button class="li" onclick="cmpSheet('${a.id}','${b.id}')"><span class="em">${SPORTS[b.sport].ic}</span><span class="t"><b>${esc(b.nom || SPORTS[b.sport].nom)}</b><small class="cap1">${fmtDate(b.date)} · ${hmin(+b.dur || 0) || '—'}${b.dist ? ' · ' + fr(+b.dist, 1) + ' ' + (SPORTS[b.sport].dist || 'km') : ''}</small></span>${ic('right')}</button>`).join('')}
    <button class="btn ghost w" style="margin-top:8px" onclick="openSession('${a.id}')">← Retour à la séance</button>`);
}
// meilleure série (force estimée) d’un exercice dans une séance
function cmpBest(s, mv) {
  const it = (s.items || []).find(i => i.mv === mv); if (!it) return null; const D = it.sets.filter(z => z.done && z.w !== 'E'); if (!D.length) return null;
  const kgS = D.filter(z => +z.kg > 0), b = kgS.length ? kgS.reduce((x, z) => e1rm(+z.kg, +z.reps || 1) > e1rm(+x.kg, +x.reps || 1) ? z : x) : D.reduce((x, z) => (+z.reps || +z.sec || 0) > (+x.reps || +x.sec || 0) ? z : x);
  return { slow: itSlow(it), t: b.kg ? `${String(b.kg).replace('.', ',')} kg × ${b.reps}` : b.sec ? `${secTxt(b.sec)}` : `${b.reps} rép.`, v: b.kg ? e1rm(+b.kg, +b.reps || 1) : (+b.reps || +b.sec || 0), n: D.length, vol: D.reduce((x, z) => x + (+z.kg || 0) * (+z.reps || 0), 0) };
}
function cmpSheet(ida, idb) {
  let a = S.sessions.find(x => x.id === ida), b = S.sessions.find(x => x.id === idb); if (!a || !b) return; if (a.date < b.date) [a, b] = [b, a]; // a = la plus récente
  const sp = SPORTS[a.sport], row = (l, va, vb, better) => { const d = better == null ? '' : better > 0 ? '<b style="color:var(--acT2)">▲</b>' : better < 0 ? '<b style="color:#fb7185">▼</b>' : '<span class="mu">=</span>';
    return `<tr><td class="mu small">${l}</td><td><b>${va}</b></td><td>${vb}</td><td style="text-align:center">${d}</td></tr>`; };
  const sg = (x, y, up = 1) => x == null || y == null || !isFinite(x) || !isFinite(y) || Math.abs(x - y) < 1e-9 ? (x == null || y == null ? null : 0) : (x > y ? 1 : -1) * up;
  const pc = s => s.dist && s.dur ? (s.sec ? s.sec / 60 : s.dur) / s.dist : null, K = s => (kcalOf(s) || {}).k || null, hr = s => s.hrd && s.hrd.avg || null;
  let rows = row('Date', `<span class="cap1">${fmtDate(a.date)}</span>`, `<span class="cap1">${fmtDate(b.date)}</span>`, null)
    + row('Durée', hmin(+a.dur || 0) || '—', hmin(+b.dur || 0) || '—', null);
  if (a.dist || b.dist) rows += row('Distance', a.dist ? fr(+a.dist, 2) + ' ' + (sp.dist || 'km') : '—', b.dist ? fr(+b.dist, 2) + ' ' + (sp.dist || 'km') : '—', sg(+a.dist, +b.dist));
  if (pc(a) && pc(b) && (sp.dist || 'km') === 'km') rows += a.sport === 'velo' ? row('Vitesse moy.', fr(60 / pc(a), 1) + ' km/h', fr(60 / pc(b), 1) + ' km/h', sg(pc(b), pc(a))) : row('Allure moy.', pace(pc(a)) + '/km', pace(pc(b)) + '/km', sg(pc(b), pc(a)));
  if (a.deniv || b.deniv) rows += row('Dénivelé +', (a.deniv || 0) + ' m', (b.deniv || 0) + ' m', null);
  if (hr(a) || hr(b)) rows += row('FC moyenne', hr(a) ? hr(a) + ' bpm' : '—', hr(b) ? hr(b) + ' bpm' : '—', pc(a) && pc(b) && hr(a) && hr(b) ? sg(hr(b) / pc(a), hr(a) / pc(b)) : null);
  if (a.items || b.items) rows += row('Volume', Math.round(volKg(a)).toLocaleString('fr-FR') + ' kg', Math.round(volKg(b)).toLocaleString('fr-FR') + ' kg', sg(volKg(a), volKg(b)));
  if (a.rpe || b.rpe) rows += row('Ressenti', a.rpe ? a.rpe + '/10' : '—', b.rpe ? b.rpe + '/10' : '—', a.rpe && b.rpe ? sg(+b.rpe, +a.rpe) : null);
  if (K(a) || K(b)) rows += row('Dépense', K(a) ? kcTxt(K(a)) : '—', K(b) ? kcTxt(K(b)) : '—', null);
  // exercices en commun
  let ex = ''; if (a.items && b.items) {
    const com = a.items.map(i => i.mv).filter((mv, i, A) => A.indexOf(mv) === i && b.items.some(j => j.mv === mv));
    ex = com.map(mv => { const x = cmpBest(a, mv), y = cmpBest(b, mv); if (!x || !y) return ''; const mix = x.slow !== y.slow, tm = q => mix ? (q.slow ? ' en tempo' : ' sans tempo') : '', dp = y.v ? Math.round((x.v / y.v - 1) * 100) : 0;
      if (mix) return `<div class="li" style="cursor:default;padding:8px 4px"><span class="t"><b>${esc(mvName({ mv }))}</b><small>${x.t}${tm(x)} ← ${y.t}${tm(y)}</small></span><span class="mu tiny">non comparable</span></div>`;
      return `<div class="li" style="cursor:default;padding:8px 4px"><span class="t"><b>${esc(mvName({ mv }))}</b><small>${x.t} (${x.n} séries) ← ${y.t} (${y.n} séries)</small></span><b style="color:${dp > 0 ? 'var(--acT2)' : dp < 0 ? '#fb7185' : 'var(--mu)'}">${dp > 0 ? '+' : ''}${dp} %</b></div>`; }).join('');
    const only = a.items.filter(i => !b.items.some(j => j.mv === i.mv)).map(i => mvName(i)), gone = b.items.filter(i => !a.items.some(j => j.mv === i.mv)).map(i => mvName(i));
    ex = (ex ? `<h3 class="sec">💪 Exercices en commun (meilleure série)</h3>${ex}` : '') + (only.length || gone.length ? `<p class="mu tiny" style="margin-top:8px">${only.length ? 'Nouveaux : ' + only.map(esc).join(', ') + '. ' : ''}${gone.length ? 'Absents cette fois : ' + gone.map(esc).join(', ') + '.' : ''}</p>` : '');
  }
  sheet(`<h2>⚖️ Comparaison</h2><p class="mu small">${sp.ic} ${esc(a.nom || sp.nom)} : la plus récente à gauche, ▲ = mieux.</p>
    <div class="card" style="padding:8px 10px;overflow-x:auto"><table class="cmp-t"><thead><tr><th></th><th>Récente</th><th>Avant</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    ${ex}<div id="cmpSplits"></div>
    <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="cmpPick('${a.id}')">🔁 Autre séance</button><button class="btn ghost" onclick="openSession('${a.id}')">← Retour</button></div>`);
  if (a.trk && b.trk) cmpSplits(a, b);
}
// temps au km côte à côte quand les deux séances ont un tracé
async function cmpSplits(a, b) {
  const [P, Q] = await Promise.all([trkGet(a.id), trkGet(b.id)]); const el = $('#cmpSplits'); if (!el || !P || !Q || P.length < 2 || Q.length < 2) return;
  const A = trkStats(P).splits.filter(x => !x.part), B = trkStats(Q).splits.filter(x => !x.part), n = Math.min(A.length, B.length); if (!n) return;
  let ca = 0, cb = 0;
  el.innerHTML = `<h3 class="sec">⏱️ Kilomètre par kilomètre</h3><div class="card" style="padding:8px 10px"><table class="cmp-t"><thead><tr><th>km</th><th>Récente</th><th>Avant</th><th>Écart cumulé</th></tr></thead><tbody>${[...Array(n)].map((_, i) => {
    ca += A[i].sec; cb += B[i].sec; const d = Math.round(ca - cb);
    return `<tr><td class="mu">${i + 1}</td><td><b>${pace(A[i].sec / 60)}</b></td><td>${pace(B[i].sec / 60)}</td><td style="color:${d < 0 ? 'var(--acT2)' : d > 0 ? '#fb7185' : 'var(--mu)'}">${d < 0 ? '−' : d > 0 ? '+' : ''}${fmtClock(Math.abs(d))}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function recovSheet() { sheet(`<h2>🔋 Récupération par muscle</h2>${recovHtml()}<button class="btn pri w" style="margin-top:12px" onclick="dayPlanSheet()">⚡ Séance du jour adaptée</button>`); }
// ---------- Progrès : le mois en une phrase ----------
function monthLine() {
  const t = today(), m0 = t.slice(0, 8) + '01', dn = +t.slice(8), pd = new Date(parseD(m0)); pd.setMonth(pd.getMonth() - 1);
  const pm0 = ymd(pd), pmEnd = ymd(new Date(pd.getFullYear(), pd.getMonth(), Math.min(dn, new Date(pd.getFullYear(), pd.getMonth() + 1, 0).getDate())));
  const A = S.sessions.filter(s => s.date >= m0 && s.date <= t), B = S.sessions.filter(s => s.date >= pm0 && s.date <= pmEnd);
  if (!A.length && !B.length) return '';
  const min = L => L.reduce((a, s) => a + (+s.dur || 0), 0), dm = min(B) ? Math.round((min(A) / min(B) - 1) * 100) : null;
  let force = null; try { const P = progList(84).filter(Boolean); if (P.length >= 2) force = Math.round(P.reduce((a, p) => a + p.pc, 0) / P.length); } catch (e) {}
  const prs = A.reduce((a, s) => a + ((sessStats(s) || {}).prs || []).length, 0);
  const bits = [`<b>${A.length} séance${A.length > 1 ? 's' : ''}</b>${dm != null ? ` (${dm >= 0 ? '+' : ''}${dm} % de temps vs ${pd.toLocaleDateString('fr-FR', { month: 'long' })} à la même date)` : ''}`];
  if (force != null) bits.push(`force ${force >= 0 ? '+' : ''}${force} % en 12 semaines sur tes exercices réguliers`);
  if (prs) bits.push(`${prs} record${prs > 1 ? 's' : ''} battu${prs > 1 ? 's' : ''}`);
  return `<div class="card month-l">📅 <b class="cap1">${new Date().toLocaleDateString('fr-FR', { month: 'long' })}</b> : ${bits.join(' · ')}.</div>`;
}
function cmpMode() { CMPSEL = CMPSEL ? null : []; toast(CMPSEL ? 'Touche 2 séances du même sport' : 'Comparaison annulée'); histRun(); const b = $('#cmpMB'); if (b) b.classList.toggle('on', !!CMPSEL); }
function cmpTap(id) {
  if (!CMPSEL) return openSession(id); const i = CMPSEL.indexOf(id); if (i >= 0) CMPSEL.splice(i, 1); else CMPSEL.push(id);
  if (CMPSEL.length === 2) { const [a, b] = CMPSEL; CMPSEL = null; const sa = S.sessions.find(x => x.id === a), sb = S.sessions.find(x => x.id === b); histRun(); const mb = $('#cmpMB'); if (mb) mb.classList.remove('on');
    if (sa.sport !== sb.sport) return toast('Choisis deux séances du même sport'); return cmpSheet(a, b); }
  histRun();
}
/* Temps de travail minimal d'une séance de force : ~3,2 s par répétition (ou durée de la série) + repos après chaque série */
function workMin(s) {
  if (!s.items || !s.items.length) return 0;
  let t = 0;
  s.items.forEach(it => { const ss = (it.sets || []).filter(z => z.done !== false); ss.forEach((z, j) => { t += (+z.sec || (+z.reps || 10) * 3.2) + (j < ss.length - 1 || it !== s.items.at(-1) ? setRest(it, j) : 0); }); });
  return Math.round(t / 60);
}
function kcalOf(s) {
  if (s.pw && +s.pw.avg && +s.dur) return { k: Math.round(s.pw.avg * s.dur * 60 / 1000), src: 'puissance' }; /* vélo : 1 kJ de travail ≈ 1 kcal dépensée (rendement ~24 %) */
  if (s.hrd && +s.hrd.kcal) return { k: Math.round(+s.hrd.kcal), src: 'montre' };
  if (s.ext && +s.ext.kcal) return { k: Math.round(+s.ext.kcal), src: 'montre' };
  const kg = bodyKg() || 70, age = +S.profile.age || 30, f = age >= 60 ? 2.7 / 3.5 : 1; // ≥ 60 ans : métabolisme de repos plus bas (Compendium seniors)
  let h = Math.max((+s.sec > 0 ? +s.sec / 60 : +s.dur || 0) / 60, workMin(s) / 60); // durée exacte en secondes quand on l'a (chrono) /* séance notée après coup ou chrono trop court : on se base sur le travail réel (séries + repos) */
  if (!h && s.sport === 'course' && distKm(s)) return { k: Math.round(distKm(s) * kg * f), met: 0, kg, est: !bodyKg() }; // ≈ 1 kcal/kg/km
  if (!h) return null; const met = metOf(s);
  return { k: Math.round(met * kg * h * f), met: +met.toFixed(1), kg, est: !bodyKg() };
}
function kcalInfo() {
  sheet(`<h2>🔥 Calories : comment c’est calculé</h2><p class="small">Estimation <b>MET × poids (kg) × durée (h)</b>, avec les valeurs du <b>Compendium des activités physiques 2024</b> (référence scientifique).</p>
    <div class="card"><p class="small" style="margin:0">• <b>Course / vélo / marche</b> : selon la vitesse (distance ÷ durée).<br>• <b>Muscu, HIIT, poids du corps, yoga</b> : selon le ressenti (RPE) et la présence de charges.<br>• <b>Activités importées</b> : la valeur mesurée par la montre est utilisée en priorité.<br>• <b>60 ans et plus</b> : valeur corrigée (métabolisme de repos plus bas).</p></div>
    <p class="mu small">Poids utilisé : <b>${bodyKg() || 70} kg</b>${bodyKg() ? '' : ' (par défaut — indique ton poids dans « Corps » pour être plus juste)'}.</p>
    <p class="mu small">⚠️ C’est une estimation brute (elle inclut ce que tu aurais dépensé au repos) : compte ±20–30 % selon la personne. Utile pour comparer tes semaines, pas pour compter au gramme près.</p>`);
}
function weekStats0(off = 0) {
  const a = monday(new Date()); a.setDate(a.getDate() + 7 * off); const b = new Date(a); b.setDate(b.getDate() + 7);
  const L = S.sessions.filter(x => { const d = parseD(x.date); return d >= a && d < b; });
  return { L, ...sessTot(L), a };
}
function weeksOk() { let n = 0; for (let w = 1; w <= 52; w++) { if (weekStats(-w).n >= weekGoal(-w)) n++; else break; } return n + (weekStats(0).n >= weekGoal() ? 1 : 0); }
function monthChallenge() {
  const d = new Date(), k = d.getMonth() % 3, g = weekGoal(), pre = ymd(d).slice(0, 7), L = S.sessions.filter(x => x.date.startsWith(pre));
  const C = [['séances', g * 4, L.length, '💥'], ['minutes d’entraînement', g * 4 * 40, L.reduce((a, x) => a + (+x.dur || 0), 0), '⏱️'], ['jours actifs', g * 4, new Set(L.map(x => x.date)).size, '📅']][k];
  return { lab: C[0], target: C[1], cur: C[2], ic: C[3], month: d.toLocaleDateString('fr-FR', { month: 'long' }) };
}
// ===================== BILAN DU MOIS EN IMAGE =====================
async function monthReport(off) {
  if (off == null) off = new Date().getDate() <= 3 ? -1 : 0;
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + off);
  const pre = ymd(d).slice(0, 7), L = S.sessions.filter(x => x.date.startsWith(pre)), mois = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const TT = sessTot(L), min = TT.min, km = TT.km, days = TT.days, pr = L.reduce((a, s) => a + (s.items || []).reduce((b, it) => b + it.sets.filter(z => z.pr).length, 0), 0);
  const bySp = {}; L.forEach(x => bySp[x.sport] = (bySp[x.sport] || 0) + 1); const fav = Object.entries(bySp).sort((a, b) => b[1] - a[1])[0];
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b1220'); bg.addColorStop(1, '#111b2e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W * .78, 260); for (let i = 0; i < 72; i++) { g.rotate(Math.PI / 36); g.fillStyle = i % 2 ? 'rgba(34,197,94,.10)' : 'rgba(56,189,248,.06)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -24); g.lineTo(1400, 24); g.fill(); } g.restore();
  const F = (w, s) => `${w} ${s}px -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.fillStyle = '#22c55e'; g.font = F(900, 40); g.fillText('BOGATYR', 80, 120);
  g.fillStyle = '#fff'; g.font = F(900, 92); g.fillText('BILAN', 80, 240); g.fillStyle = '#86efac'; g.fillText(mois.toUpperCase(), 80, 340);
  if (S.profile.prenom) { g.fillStyle = '#94a3b8'; g.font = F(700, 40); g.fillText(S.profile.prenom, 80, 400); }
  const kcal = TT.kcal, stats = [[TT.n, `séances · ${days} jours`], [hmin(min), 'd’entraînement'], [kcal ? '≈ ' + kcal.toLocaleString('fr-FR') : '—', 'kcal dépensées (est.)'], [km ? km.toFixed(km < 100 ? 1 : 0) + ' km' : '—', 'parcourus'], [pr, 'records battus'], [fav ? SPORTS[fav[0]].ic + ' ' + SPORTS[fav[0]].nom : '—', 'sport favori']];
  stats.forEach(([v, l], i) => { const x = 80 + (i % 2) * 470, y = 450 + Math.floor(i / 2) * 200; g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, 440, 176, 28) : g.rect(x, y, 440, 176); g.fill();
    g.fillStyle = '#fff'; g.font = F(900, String(v).length > 10 ? 44 : 68); g.fillText(String(v), x + 32, y + 96); g.fillStyle = '#94a3b8'; g.font = F(700, 32); g.fillText(l, x + 32, y + 146); });
  const wk = [0, 0, 0, 0, 0]; L.forEach(x => { const i = Math.min(4, Math.floor((+x.date.slice(8) - 1) / 7)); wk[i] += +x.dur || 0; }); const mx = Math.max(60, ...wk);
  wk.forEach((v, i) => { const h = v / mx * 110, x = 100 + i * 190; g.fillStyle = v ? '#22c55e' : 'rgba(255,255,255,.1)'; g.fillRect(x, 1220 - h, 120, Math.max(6, h)); g.fillStyle = '#64748b'; g.font = F(700, 26); g.fillText('S' + (i + 1), x + 40, 1250); });
  g.fillStyle = '#64748b'; g.font = F(600, 26); g.fillText(`${(S.badges || []).length} trophées · ${appUrl().replace(/^https?:\/\//, '')}`, 80, 1310);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], `bogatyr-bilan-${pre}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Mon bilan Bogatyr' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  sheet(`<h2>📸 Bilan de ${mois}</h2><img src="${URL.createObjectURL(blob)}" style="width:100%;border-radius:16px;margin-top:10px" alt="Bilan du mois"><a class="btn pri w" style="margin-top:12px" href="${URL.createObjectURL(blob)}" download="bogatyr-bilan-${pre}.png">⬇️ Enregistrer l’image</a>`);
}
function drawTestEvo() {
  const c = $('#testEvo'); if (!c) return; const T = S.tests.filter(t => t.scores), w = c.clientWidth || 320, h = 170, r = devicePixelRatio || 1;
  c.width = w * r; c.height = h * r; const g = c.getContext('2d'); g.scale(r, r);
  const x = i => 24 + i * (w - 40) / Math.max(1, T.length - 1), y = v => h - 20 - (v - 1) / 4 * (h - 36);
  g.strokeStyle = 'rgba(255,255,255,.08)'; for (let v = 1; v <= 5; v++) { g.beginPath(); g.moveTo(20, y(v)); g.lineTo(w - 10, y(v)); g.stroke(); g.fillStyle = '#64748b'; g.font = '10px sans-serif'; g.fillText(v, 6, y(v) + 3); }
  Object.keys(QUAL).forEach((k, qi) => { const pts = T.map((t, i) => (t.scores || {})[k] != null ? [x(i), y((t.scores || {})[k])] : null).filter(Boolean); if (pts.length < 1) return;
    g.strokeStyle = QCOL[qi]; g.lineWidth = 2.5; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b + qi * .8) : g.moveTo(a, b + qi * .8)); g.stroke(); g.fillStyle = QCOL[qi]; pts.forEach(([a, b]) => { g.beginPath(); g.arc(a, b + qi * .8, 3.5, 0, 7); g.fill(); }); });
  g.fillStyle = '#64748b'; g.font = '10px sans-serif'; T.forEach((t, i) => g.fillText(fmtDate(t.date, { day: 'numeric', month: 'short' }), Math.min(w - 44, Math.max(0, x(i) - 18)), h - 4));
}
function spCard(k) {
  const L = sessionsOf(k), m = new Date().getMonth(), y = new Date().getFullYear(), mo = L.filter(x => { const d = parseD(x.date); return d.getMonth() === m && d.getFullYear() === y; });
  const sp = SPORTS[k], extra = sp.dist ? `${fr(mo.reduce((a, x) => a + distKm(x), 0), 1)} km` : hmin(mo.reduce((a, x) => a + (+x.dur || 0), 0));
  return `<button class="sp" style="--c:${sp.c}" onclick="go('sport',{sp:'${k}'})"><span class="e">${sp.ic}</span><span><b>${sp.nom}</b><br><small>${mo.length} ce mois · ${extra}</small></span></button>`;
}
// durée affichée : exacte (secondes) quand la séance est courte et chronométrée
function durTxt(s) { const sc = +s.secR || +s.sec; return sc > 0 && sc < 600 ? (sc < 60 ? secTxt(sc) : fmtClock(sc)) : hmin(s.dur); } // v20.2 : durée réelle à la seconde (secR) avant la durée arrondie
// exercices réellement faits (au moins une série validée) : c'est eux qu'on affiche, pas le programme prévu
// (une séance prévue — programme, modèle — a « sets » en nombre, pas en liste : on montre alors tout le programme)
const setsArr = it => Array.isArray(it && it.sets) ? it.sets : [];
function doneItems(s) { const d = (s.items || []).filter(it => setsArr(it).some(z => z && z.done)); return d.length ? d : (s.items || []); }
function sessDesc(s) { const D = s.items ? doneItems(s) : null; return D ? D.slice(0, 4).map(mvName).join(' · ') + (D.length > 4 ? ' …' : '') : (s.blocks || []).map(b => b.d).join(' · ').slice(0, 90); }
function sessRow(s) {
  const sp = SPORTS[s.sport], info = [s.dur ? durTxt(s) : '', s.dist ? (sp.dist === 'm' ? s.dist + ' m' : fr(+s.dist, 2) + ' km') : '', s.items ? s.items.length + ' exos' : '', s.rpe ? 'RPE ' + s.rpe : '', kc(s) ? '🔥 ' + kc(s) : '', s.mini ? '⚡ éclair, non comptée' : ''].filter(Boolean).join(' · ');
  return `<button class="li" onclick="openSession('${s.id}')"><span class="em" style="background:${sp.c}22">${sp.ic}</span><span class="t"><b>${esc(s.nom || sp.nom)}</b><small>${fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${info}</small></span><span class="chev">${ic('right')}</span></button>`;
}
function openSession(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const sp = SPORTS[s.sport];
  let h = `<h2>${sp.ic} ${esc(s.nom || sp.nom)}</h2><p class="mu small cap1">${fmtDate(s.date)}</p><div class="grid3" style="margin-top:10px">
    <div class="kpi"><div class="l">Durée</div><div class="v">${s.dur ? durTxt(s) : '—'}</div></div>
    <div class="kpi"><div class="l">${s.items ? 'Volume' : 'Distance'}</div><div class="v">${s.items ? Math.round(volKg(s)) + '<small> kg</small>' : s.dist ? (sp.dist === 'm' ? s.dist + '<small> m</small>' : fr(+s.dist, 2) + '<small> km</small>') : '—'}</div></div>
    <div class="kpi"><div class="l">Ressenti</div><div class="v">${s.rpe ? s.rpe + '<small>/10</small>' : '—'}</div></div></div>`;
  h += chartBox(s) + tutBox(s) + cardBox(s) + pwBox(s) + aiSessBox(s);
  { const K = kcalOf(s); if (K) h += `<p class="mu small" style="margin-top:8px" onclick="kcalInfo()">🔥 Dépense : <b style="color:var(--tx)">${kcTxt(K.k)}</b> ${K.src === 'puissance' ? '(calculée avec la puissance)' : K.src ? '(mesurée par la montre)' : `(estimation · MET ${String(K.met).replace('.', ',')} · ${K.kg} kg${K.est ? ' par défaut' : ''})`} <span style="color:var(--acT2)">ⓘ</span></p>`; }
  if (s.sport === 'course' && s.dist && s.dur) h += `<p class="mu small">Allure moyenne : <b style="color:var(--tx)">${pace((s.sec ? s.sec / 60 : s.dur) / s.dist)}/km</b>${s.deniv ? ' · D+ ' + s.deniv + ' m' : ''}</p>`;
  if (s.items) { const sx = statsHtml(s); if (sx) h += `<h3 class="sec">Analyse de la séance</h3>` + sx + `<h3 class="sec">Détail des séries</h3>`; }
  if (s.items && s.items.every(it => Array.isArray(it.sets))) { const skip = s.items.filter(it => !it.sets.some(z => z.done)); if (skip.length && skip.length < s.items.length) h += `<p class="mu small" style="margin:6px 0 0">Non faits : ${skip.map(it => esc(mvName(it))).join(', ')}</p>`; }
  if (s.items) h += doneItems(s).map(it => `<div class="kpi" style="margin-top:8px"><b>${esc(mvName(it))}</b><div class="mu small" style="margin-top:4px">${it.sets.filter(z => z.done).map(z => z.sec ? secTxt(z.sec) : (z.w === 'E' ? 'éch. ' : '') + (z.reps || 0) + (z.kg ? ' × ' + z.kg + ' kg' : ' reps')).join(' · ') || 'Aucune série validée'}</div></div>`).join('');
  if (s.blocks) h += s.blocks.map(b => `<div class="kpi" style="margin-top:8px"><b>${esc(b.t)}</b><div class="mu small">${esc(b.d)}</div></div>`).join('');
  h += trkHtml(s) + (s.kmt && !s.trk ? `<h3 class="sec">⏱️ Temps au kilomètre</h3>${kmtHtml(s.kmt)}` : '') + hrHtml(s);
  if (typeof jbSessHtml === 'function') h += jbSessHtml(s);
  if (s.notes) h += `<p class="small" style="margin-top:10px">📝 ${esc(s.notes)}</p>`;
  h += `<button class="btn pri w" style="margin-top:14px" onclick="editSession('${s.id}')">✏️ Modifier (séries, charges, date, durée)</button><div class="grid2" style="margin-top:8px"><button class="btn" onclick="saveAsTemplate('${s.id}')">${ic('save')}Séance type</button><button class="btn" onclick="replay('${s.id}')">${ic('play')}Refaire</button></div>
    <button class="btn dan w" style="margin-top:8px" onclick="ask('Supprimer cette séance ?').then(o=>{if(o){S.sessions=S.sessions.filter(x=>x.id!=='${s.id}');save();closeSheet();render();toast('Séance supprimée')}})">${ic('trash')}Supprimer</button>`;
  h += `${(s.items && s.items.length) || (s.blocks && s.blocks.length) ? `<button class="btn pri w" style="margin-top:8px" onclick="redoSess('${s.id}')">🔁 Refaire cette séance</button>` : ''}<div class="grid3" style="margin-top:8px"><button class="btn sm" onclick="cmpPick('${s.id}')">⚖️ Comparer</button><button class="btn sm" onclick="favToggle('sess','${s.id}');openSession('${s.id}')">${favIs('sess', s.id) ? '★ Favori' : '☆ Favori'}</button><button class="btn sm" onclick="shareSheet('${s.id}')">📤 Partager</button></div>`;
  sheet(h); setTimeout(() => { hrDraw(s); if (s.trk) trkDraw(s); }, 60);
}
function swipeClose(sh) {
  let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { if (sh.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.style.transition = 'transform .25s ease';
    if (dy > 110) { sh.style.transform = 'translateY(100%)'; haptic(10); setTimeout(closeSheet, 200); } else sh.style.transform = ''; });
}
// ===================== PAGE SPORTS =====================
function vSports() {
  const P = practiced(), others = Object.keys(SPORTS).filter(k => !P.includes(k));
  return `${careTip('Course, sauts et sports à chocs sont déconseillés pour l’instant.')}${P.length ? `<div class="sports">${P.map(spCard).join('')}</div>` : '<div class="card empty"><div class="e">🏁</div>Aucun sport encore. Choisis-en un ci-dessous.</div>'}
    <h3 class="sec">${P.length ? 'Autres sports' : 'Tous les sports'}</h3><div class="sports">${others.map(k => `<button class="sp off" style="--c:${SPORTS[k].c}" onclick="addSport('${k}')"><span class="e">${SPORTS[k].ic}</span><span><b>${SPORTS[k].nom}</b><br><small>${sportRisk(k) ? '⚠️ déconseillé' : '+ Ajouter'}</small></span></button>`).join('')}</div>`;
}
function addSport(k) { if (!S.profile.sports.includes(k)) S.profile.sports.push(k); save(); go('sport', { sp: k }); }
function vSport() {
  const k = route.sp, sp = SPORTS[k], L = sessionsOf(k).sort((a, b) => b.date.localeCompare(a.date)), tpl = S.templates.filter(t => t.sport === k);
  const nLib = LIB.length;
  let h = (sportRisk(k) ? careTip(`${esc(sp.nom)} : déconseillé pour l’instant. Tes chiffres restent ici, et la reprise se fait par étapes.`, carePlanBtn()) : '') + `<div class="grid2"><button class="btn pri" onclick="startPicker('${k}')">${ic('play')}Démarrer</button><button class="btn" onclick="logForm('${k}')">${ic('plus')}Enregistrer</button></div>
    <div class="seg">${[['suivi', 'Suivi'], ...(['course', 'velo'].includes(k) ? [['perf', '⚡ Entraînement']] : []), ['lib', `Mouvements (${nFr(nLib)})`], ['tpl', `Séances types (${tpl.length})`]].map(([t, l]) => `<button class="${spTab === t ? 'on' : ''}" onclick="spTab='${t}';render()">${l}</button>`).join('')}</div>`;
  if (spTab === 'suivi') {
    const tot = L.reduce((a, x) => a + (+x.dur || 0), 0), km = L.reduce((a, x) => a + distKm(x), 0);
    h += `<div class="grid3"><div class="kpi"><div class="l">Séances</div><div class="v">${L.length}</div></div><div class="kpi"><div class="l">Temps</div><div class="v" style="font-size:20px">${hmin(tot)}</div></div>
      <div class="kpi"><div class="l">${sp.dist ? 'Distance' : sp.kind === 'force' ? 'Volume' : 'Ressenti moy.'}</div><div class="v" style="font-size:20px">${sp.dist ? km.toFixed(1) + '<small> km</small>' : sp.kind === 'force' ? Math.round(L.reduce((a, x) => a + volKg(x), 0) / 1000 * 10) / 10 + '<small> t</small>' : avgRpe(L)}</div></div></div>`;
    h += records(k, L);
    h += `<h3 class="sec">Évolution</h3><div class="card">${k === 'muscu' ? exoPicker(L) : ''}<canvas class="ch" id="spChart" height="200"></canvas><div class="mu tiny" id="spChartL"></div></div>`;
    h += `<h3 class="sec">Historique</h3>${L.length ? L.slice(0, 40).map(sessRow).join('') : `<div class="card empty"><div class="e">${sp.ic}</div>Pas encore de séance de ${sp.nom.toLowerCase()}.</div>`}`;
  } else if (spTab === 'perf' && k === 'course') h += runPerfHtml();
  else if (spTab === 'perf' && k === 'velo') h += bikePerfHtml();
  else if (spTab === 'lib') h += libView(k);
  else h += tplView(k, tpl);
  $('#view').innerHTML = h;
  if (spTab === 'suivi') spChart(k, L);
  if (spTab === 'perf') setTimeout(drawRunKm, 30);
}
function records(k, L) {
  const sp = SPORTS[k]; if (!L.length) return '';
  const R = [];
  if (sp.dist) {
    const lg = L.reduce((a, x) => distKm(x) > distKm(a) ? x : a, L[0]); if (lg && +lg.dist) R.push(['Plus longue', sp.dist === 'm' ? lg.dist + ' m' : fr(distKm(lg), 2) + ' km', lg.date]);
    if (k === 'course') { const r = L.filter(x => x.dist >= 3 && x.dur); if (r.length) { const b = r.reduce((a, x) => x.dur / x.dist < a.dur / a.dist ? x : a); R.push(['Meilleure allure (≥ 3 km)', pace(b.dur / b.dist) + '/km', b.date]); } }
    const dp = L.reduce((a, x) => (+x.deniv || 0) > (+a.deniv || 0) ? x : a, L[0]); if (dp.deniv) R.push(['Plus gros D+', dp.deniv + ' m', dp.date]);
    if (k === 'ergo') ergoRecords(L).forEach(r => R.push(r));
  } else if (sp.kind === 'force') {
    const best = {}; L.forEach(x => (x.items || []).forEach(it => it.sets.filter(z => z.done && z.kg && z.reps).forEach(z => { const v = e1rm(+z.kg, +z.reps); if (!best[it.mv] || v > best[it.mv].v) best[it.mv] = { v, z, d: x.date, n: mvName(it) }; })));
    Object.values(best).sort((a, b) => b.v - a.v).slice(0, 4).forEach(b => R.push([b.n, `${b.z.reps} × ${frDec(b.z.kg)} kg <small class="mu">(1RM ≈ ${Math.round(b.v)} kg)</small>`, b.d]));
    const lg = L.reduce((a, x) => (+x.dur || 0) > (+a.dur || 0) ? x : a, L[0]); if (!R.length && lg.dur) R.push(['Plus longue séance', hmin(lg.dur), lg.date]);
  } else {
    const lg = L.reduce((a, x) => (+x.dur || 0) > (+a.dur || 0) ? x : a, L[0]); if (lg.dur) R.push(['Plus longue séance', hmin(lg.dur), lg.date]);
    const hd = L.filter(x => +x.rpe >= 8); if (hd.length) R.push(['Séances intenses (RPE ≥ 8)', String(hd.length), hd[0].date]);
    if (sp.sub) { const c = {}; L.forEach(x => sp.sub.forEach(n => { if ((x.nom || '').toLowerCase().includes(n.toLowerCase())) c[n] = (c[n] || 0) + 1; })); const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (top) R.push(['Discipline n° 1', `${top[0]} (${top[1]})`, L[0].date]); }
  }
  return R.length ? `<h3 class="sec">Records</h3><div class="card">${R.map(([a, b, d]) => `<div class="row" style="justify-content:space-between;padding:6px 0"><span class="mu small">🏅 ${esc(a)}</span><span style="text-align:right"><b>${b}</b><br><small class="mu tiny">${fmtDate(d, { day: 'numeric', month: 'short' })}</small></span></div>`).join('')}</div>` : '';
}
function spChart(k, L) {
  const c = $('#spChart'); if (!c) return; const sp = SPORTS[k]; let pts = [], lab = '';
  if (k === 'muscu' && chartExo) {
    pts = [...L].reverse().map(x => { const it = (x.items || []).find(i => i.mv === chartExo); if (!it) return null; const v = Math.max(0, ...tpKeep(it, mvSlow(chartExo)).filter(z => z.done && z.kg).map(z => e1rm(+z.kg, +z.reps || 1))); return v ? [x.date, v] : null; }).filter(Boolean);
    lab = '1RM estimé (kg) — formule d’Epley, par séance';
  } else { // par semaine sur 12 semaines
    const a = monday(new Date()); a.setDate(a.getDate() - 77);
    for (let w = 0; w < 12; w++) { const s0 = new Date(a); s0.setDate(s0.getDate() + w * 7); const s1 = new Date(s0); s1.setDate(s1.getDate() + 7); const W = L.filter(x => { const d = parseD(x.date); return d >= s0 && d < s1; }); pts.push([ymd(s0), sp.dist ? W.reduce((s, x) => s + distKm(x), 0) : W.reduce((s, x) => s + (+x.dur || 0), 0)]); }
    lab = sp.dist ? 'Kilomètres par semaine (12 dernières semaines)' : 'Minutes par semaine (12 dernières semaines)';
  }
  $('#spChartL').textContent = lab; drawLine(c, pts, sp.c, !(k === 'muscu' && chartExo));
}
function drawLine(c, pts, col, bars, zoom) {
  const W = c.width = c.clientWidth * 2, H = c.height = 400, x = c.getContext('2d'), P = 60; x.clearRect(0, 0, W, H);
  if (!pts.length) { x.fillStyle = '#64708a'; x.font = '26px system-ui'; x.textAlign = 'center'; x.fillText('Pas encore assez de données', W / 2, H / 2); return; }
  const lo = zoom ? Math.min(...pts.map(p => p[1])) - 1 : 0, mx0 = Math.max(1, ...pts.map(p => p[1])), mx = zoom ? mx0 + 1 - lo : mx0 * 1.15, n = pts.length, X = i => P + (n === 1 ? (W - P - 20) / 2 : i * (W - P - 20) / (n - 1)), Y = v => H - 40 - (v - lo) / mx * (H - 70);
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.fillStyle = '#64708a'; x.font = '20px system-ui'; x.textAlign = 'right';
  for (let k = 0; k <= 3; k++) { const v = lo + mx * k / 3; x.beginPath(); x.moveTo(P, Y(v)); x.lineTo(W - 10, Y(v)); x.stroke(); x.fillText(v >= 100 ? Math.round(v) : v.toFixed(1), P - 8, Y(v) + 7); }
  x.textAlign = 'center'; pts.forEach((p, i) => { if (n <= 8 || i % Math.ceil(n / 6) === 0) x.fillText(parseD(p[0]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), X(i), H - 10); });
  if (bars) { const bw = Math.min(46, (W - P) / n * .6); pts.forEach((p, i) => { x.fillStyle = col; x.globalAlpha = p[0] >= ymd(monday(new Date())) ? 1 : .55; roundRect(x, X(i) - bw / 2, Y(p[1]), bw, Math.max(4, H - 40 - Y(p[1])), 8); x.fill(); }); x.globalAlpha = 1; return; }
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00');
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p[1])) : x.moveTo(X(i), Y(p[1]))); x.lineTo(X(n - 1), H - 40); x.lineTo(X(0), H - 40); x.fillStyle = g; x.fill();
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p[1])) : x.moveTo(X(i), Y(p[1]))); x.strokeStyle = col; x.lineWidth = 5; x.stroke();
  pts.forEach((p, i) => { x.beginPath(); x.arc(X(i), Y(p[1]), 7, 0, 7); x.fillStyle = col; x.fill(); });
}
function musclesOf(mv) {
  const m = mvById(mv); if (!m || !m.mu) return [];
  const hits = MUSC.map(([g, re]) => { const x = m.mu.search(re); return x >= 0 ? [g, x] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1]);
  return hits.map(([g], k) => [g, k === 0 ? 1 : .5]);
}
function sessStats0(s) {
  const items = (s.items || []).filter(it => it.sets.some(z => z.done)), W = [], st = { items: [], prs: [], musc: {}, effect: { Force: 0, Hypertrophie: 0, Endurance: 0, Isométrie: 0 } };
  let planned = 0, done = 0;
  (s.items || []).forEach(it => it.sets.forEach(z => { if (z.w !== 'E') { planned++; if (z.done) done++; } }));
  items.forEach(it => {
    const sets = it.sets.filter(z => z.done && z.w !== 'E'), kgs = sets.some(z => +z.kg), timed = sets.some(z => z.sec != null);
    const vol = sets.reduce((a, z) => a + (+z.reps || 0) * (+z.kg || 0), 0), reps = sets.reduce((a, z) => a + (timed ? 0 : +z.reps || 0), 0), secs = sets.reduce((a, z) => a + (+z.sec || 0), 0);
    const best = kgs ? sets.reduce((b, z) => Math.max(b, e1rm(+z.kg || 0, +z.reps || 0)), 0) : sets.reduce((b, z) => Math.max(b, timed ? +z.sec || 0 : +z.reps || 0), 0);
    const slow = itSlow(it), cmp = sets.filter(z => setSlow(it, z) === slow), prev = prevItems(it.mv, s, slow), pv = prev ? (kgs ? prev.reduce((a, z) => a + (+z.reps || 0) * (+z.kg || 0), 0) : prev.reduce((a, z) => a + (timed ? +z.sec || 0 : +z.reps || 0), 0)) : null;
    const cur = cmp.length === sets.length ? (kgs ? vol : timed ? secs : reps) : cmp.reduce((x, z) => x + (kgs ? (+z.reps || 0) * (+z.kg || 0) : timed ? +z.sec || 0 : +z.reps || 0), 0), bestC = cmp.reduce((b, z) => Math.max(b, kgs ? e1rm(+z.kg || 0, +z.reps || 0) : timed ? +z.sec || 0 : +z.reps || 0), 0), tpx = slow ? ' en tempo' : '';
    // records (comparés à tout l’historique précédent)
    const hist = allBefore(it.mv, s, slow);
    if (hist.length) {
      if (kgs) { const hb = hist.reduce((b, z) => Math.max(b, +z.kg ? e1rm(+z.kg, +z.reps || 0) : 0), 0); if (bestC > hb + .01 && hb) st.prs.push(`${mvName(it)}${tpx} : 1RM estimé ${Math.round(bestC)} kg (+${Math.round(bestC - hb)} kg)`); }
      else { const hb = hist.reduce((b, z) => Math.max(b, timed ? +z.sec || 0 : (!+z.kg ? +z.reps || 0 : 0)), 0); if (bestC > hb && hb) st.prs.push(`${mvName(it)}${tpx} : ${bestC}${timed ? ' s' : ' répétitions'} en une série (avant : ${hb})`); }
      if (pv && cur > pv * 1.0001 && sets.length) { const hv = Math.max(...S.sessions.filter(x => x.id !== s.id && x !== s).map(x => { const i2 = (x.items || []).find(i => i.mv === it.mv); return i2 ? tpKeep(i2, slow).filter(tpW).reduce((a, z) => a + (kgs ? (+z.reps || 0) * (+z.kg || 0) : timed ? +z.sec || 0 : +z.reps || 0), 0) : 0; })); if (cur > hv && hv) st.prs.push(`${mvName(it)}${tpx} : ${kgs ? 'volume' : timed ? 'temps total' : 'total de répétitions'} record (${kgs ? Math.round(cur) + ' kg' : cur + (timed ? ' s' : '')})`); }
    }
    st.items.push({ n: mvName(it) + (it.tempo ? (cmp.length < sets.length ? ' · tempo en partie' : slow || sets.every(z => z.tp !== 0) ? ' · 🎵 en tempo' : ' · sans tempo') : ''), mv: it.mv, sets: sets.length, vol, reps, secs, best, kgs, timed, delta: pv ? Math.round((cur - pv) / pv * 100) : null });
    sets.forEach(z => {
      musclesOf(it.mv).forEach(([g, w]) => st.musc[g] = (st.musc[g] || 0) + w);
      if (timed) st.effect.Isométrie++; else { const r = +z.reps || 0; if (r <= 5 && +z.kg) st.effect.Force++; else if (r <= 15) st.effect.Hypertrophie++; else st.effect.Endurance++; }
      W.push({ z, it, t: z.t || 0 });
    });
  });
  const ws = W.filter(x => x.t).sort((a, b) => a.t - b.t);
  st.sets = W.length; st.reps = st.items.reduce((a, x) => a + x.reps, 0); st.vol = st.items.reduce((a, x) => a + x.vol, 0); st.secs = st.items.reduce((a, x) => a + x.secs, 0);
  st.dur = (+s.dur || 0) * 60 || (ws.length > 1 ? (ws.at(-1).t - ws[0].t) / 1000 + workSec(ws[0].z) : 0);
  st.active = W.reduce((a, x) => a + workSec(x.z), 0); if (st.dur) st.active = Math.min(st.active, st.dur); st.restT = Math.max(0, st.dur - st.active); st.density = st.dur ? Math.round(st.active / st.dur * 100) : null;
  const ratios = []; for (let k = 1; k < ws.length; k++) { const gap = (ws[k].t - ws[k - 1].t) / 1000 - workSec(ws[k].z), pl = ws[k - 1].it.rest || 0; if (pl >= 15 && gap > 0 && gap < 900) ratios.push(gap / pl); }
  st.restRatio = ratios.length >= 2 ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
  st.restPlanned = ratios.length ? Math.round(ws.slice(0, -1).reduce((a, x) => a + (x.it.rest || 0), 0) / (ws.length - 1)) : null;
  st.completion = planned ? done / planned : 1; st.fail = W.filter(x => x.z.w === 'F').length;
  st.load = Math.round((+s.dur || st.dur / 60) * rpeOf(s));
  st.recovery = clamp(Math.round(8 + st.load / 12 + st.fail * 1.5 + (st.effect.Force ? 4 : 0)), 8, 72);
  const deltas = st.items.filter(x => x.delta != null).map(x => x.delta), prog = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null; st.prog = prog;
  const rpe = rpeOf(s);
  st.score = Math.round(35 * Math.min(1, st.completion) + (prog == null ? 15 : prog >= 0 ? Math.min(25, 18 + prog) : Math.max(5, 18 + prog)) + (st.restRatio == null ? 14 : Math.max(4, 20 - Math.abs(st.restRatio - 1) * 25)) + (rpe >= 6 && rpe <= 9 ? 20 : rpe === 10 ? 14 : 10));
  // pondéré par le volume réellement fait : une série isolée ne peut pas faire une « séance solide »
  const tgt = Math.min(8, Math.max(4, Math.round((planned || st.sets) * .75))), vf = Math.min(1, st.sets / tgt); st.volF = vf;
  st.score = Math.round(st.score * (.25 + .75 * vf));
  st.score = clamp(st.score, 0, 100); if (st.completion < .5) st.score = Math.min(st.score, 54);
  st.label = st.score >= 85 ? 'Excellente séance' : st.score >= 70 ? 'Très bonne séance' : st.score >= 55 ? 'Séance solide' : 'Séance partielle';
  st.timeline = W.map(x => ({ v: x.z.sec != null ? +x.z.sec || 0 : +x.z.kg ? (+x.z.reps || 0) * (+x.z.kg || 0) : +x.z.reps || 0, k: x.z.sec != null ? 's' : +x.z.kg ? 'kg' : 'r', n: mvName(x.it), w: x.z.w || '' }));
  st.tips = sessTips(s, st);
  return st;
}
function weekMuscles0(s) {
  const a = monday(parseD(s.date || today())), out = {};
  S.sessions.concat(S.sessions.includes(s) ? [] : [s]).forEach(x => { if (!x.items || parseD(x.date || today()) < a) return; x.items.forEach(it => it.sets.forEach(z => { const k = setCount(z); if (k) musclesOf(it.mv).forEach(([g, w]) => out[g] = (out[g] || 0) + w * k); })); });
  return out;
}
// v22.0 : autant de séances par semaine que le programme en annonce ; les séances types tournent (A B A, puis B A B…)
function progSessions(p) {
  if (p.weeks) return p.weeks.flat();
  const T = p.seances, n = Math.max(T.length, Math.round(+p.freq) || T.length);
  return Array.from({ length: p.sem }, (_, w) => Array.from({ length: n }, (_, i) => { const s = T[(n === T.length ? i : w * n + i) % T.length], r = Math.floor(i / T.length) + 1; return { ...s, nom: `Sem. ${w + 1} · ${s.nom}${r > 1 ? ` (${r})` : ''}`, key: `${w}-${i}`, week: w + 1 }; })).flat();
}
// programmes commencés avant la v22 : la progression est remise au bon endroit, une seule fois
function progFix() {
  const G = S.prog; if (!G || G.v22) return; const p = PROGRAMS.find(x => x.id === G.id); if (!p) return; G.done = G.done || [];
  const old = p.reh ? null : p.seances, all = progSessions(p).map((s, i) => ({ ...s, key: s.key || String(i) })); G.v22 = 1;
  if (p.reh && G.done.length) { // rééducation : on compte les séances vraiment faites (l’ancienne version avançait trop vite)
    const n = G.done.length, was = Math.max(...G.done.map(k => +String(k).split('-')[0] || 0)) + 1; G.done = all.slice(0, n).map(s => s.key);
    const now = (all[n] || all.at(-1)).week; if (now < was) { G.note22 = { was, now }; G.gates = []; }
  } else if (old && G.done.length && Math.round(+p.freq) > old.length) { // les semaines déjà passées sont closes, pas à refaire
    const wk = Math.max(...G.done.map(k => +String(k).split('-')[0] || 0)), miss = all.filter(s => s.week - 1 < wk && !G.done.includes(s.key)).map(s => s.key);
    G.done.push(...miss); G.skip = (G.skip || []).concat(miss);
  }
  save();
}
function bodyChart() { const c = $('#bodyChart'); if (!c) return; const B = [...S.body].filter(b => b[bodyM] != null && b[bodyM] !== '').sort((a, b) => a.date.localeCompare(b.date)); drawLine(c, B.map(b => [b.date, +b[bodyM]]), '#22c55e', false, true); }

// ---- calculs mémorisés : recalculés seulement quand les données changent (nouvel enregistrement, autre jour) ----
// (sur un historique de 600 séances, l’accueil et Progrès refaisaient ces calculs des centaines de fois à chaque affichage)
function memoFresh() { const k = (S._ts || 0) + '|' + S.sessions.length + '|' + today(); if (MEMO.k !== k || MEMO.S !== S) Object.assign(MEMO, { k, S, ss: new WeakMap(), wm: new WeakMap(), ws: new Map() }); return MEMO; }
function sessStats(s) { if (!s || !S.sessions.includes(s)) return sessStats0(s); const M = memoFresh(); let v = M.ss.get(s); if (!v) M.ss.set(s, v = sessStats0(s)); return v; }
function weekMuscles(s) { if (!s || !S.sessions.includes(s)) return weekMuscles0(s); const M = memoFresh(); let v = M.wm.get(s); if (!v) M.wm.set(s, v = weekMuscles0(s)); return v; }
function weekStats(off = 0) { const M = memoFresh(); let v = M.ws.get(off); if (!v) M.ws.set(off, v = weekStats0(off)); return v; }
