// =====================================================================
// Bogatyr v5.3 : séance du jour, remplacement d’exercice, charge ajustée en direct, bilans, stagnations,
// raccourcis iPhone, pouls de la montre, photo du mois (face / profil, superposition), mode partenaire
// =====================================================================

// ---------- matériel disponible (profil) ----------
function matOk(m) {
  const M = S.profile.mat || ['aucun'], t = (m.mat || '').toLowerCase();
  if (M.includes('salle')) return true;
  const free = /^(aucun|tapis|mur|chaise|sol|marche|poids léger|mains|banc)\b/.test(t) && !/barre(?! fixe)|machine|poulie|rack/.test(t);
  if (free) return true;
  if (M.includes('halteres') && /haltère|bouteille/.test(t) && !/poulie|machine|barre \+|rack/.test(t)) return true;
  if (M.includes('kb') && /kettlebell/.test(t) && !/poulie|machine|barre \+|rack/.test(t)) return true;
  if (M.includes('barre') && /barre fixe|barres parallèles/.test(t)) return true;
  if (/élastique|mini-bande/.test(t) && (M.includes('halteres') || M.includes('kb') || M.includes('elastique')) && (!/barre fixe/.test(t) || M.includes('barre'))) return true;
  return false;
}

// ---------- 1. séance du jour ----------
var DAY = { min: 40, alt: 0 };
function dayPlan(min) {
  const P = S.profile, R = readiness(), nx = nextProgSession(), Z = weekZones(), O = RX_OBJ[P.obj] || RX_OBJ.forme;
  const T = min || DAY.min, out = { why: [] };
  const A = DAY.alt || 0;
  if (R.score < 45 && !A) {
    out.s = { sport: 'mobilite', nom: 'Récupération active', items: ['chatvache', 'worlds', 'papillonmob', 'ischios'].filter(mvById).slice(0, T >= 40 ? 4 : 3).map(id => ({ mv: id, rest: 15, sets: [{ sec: 45 }, { sec: 45 }] })) };
    out.why.push(`Forme du jour ${R.score}/100 : on récupère aujourd’hui (mobilité douce) pour revenir plus fort demain.`); return out;
  }
  if (nx && !A) {
    const s = JSON.parse(JSON.stringify(nx.s)); out.s = T <= 25 ? express(s) : s; out.prog = 1;
    out.why.push(`Suite de votre programme « ${nx.p.nom} » (${nx.done + 1}/${nx.total})${T <= 25 ? ', en version express' : ''}.`);
    if (R.score < 60) out.why.push(`Forme ${R.score}/100 : faites une série de moins par exercice si c’est dur.`);
    return out;
  }
  // séance générée : muscles les moins travaillés cette semaine, avec votre matériel
  const groups = [['quadris', 'fessiers'], ['pecs', 'triceps'], ['dorsaux', 'milieudos', 'biceps'], ['ischios', 'fessiers'], ['epaules'], ['abdos']];
  const need0 = groups.map(g => [g, g.reduce((a, k) => a + (Z[k] || 0), 0) / g.length]).sort((a, b) => a[1] - b[1]), need = need0.slice(A % need0.length).concat(need0.slice(0, A % need0.length));
  const nEx = T <= 20 ? 3 : T <= 40 ? 5 : 7, used = new Set(), items = [];
  const cand = k => ESSENTIELS.concat(LIB.filter(m => !m.ext).map(m => m.id)).map(mvById).filter(m => m && m.cat === 'force' && !m.reh && m.s !== 'mobilite' && (m.pk || []).includes(k) && matOk(m) && !used.has(m.id) && !(typeof mvZones === 'function' && mvZones(m.id).some(z => activePain().includes(z))) && !(S.health && S.health.done && mvRisk(m.id)));
  for (const [g] of need.concat(need)) { if (items.length >= nEx) break; const pk = L => L.length ? L[(A * 2 + (A ? items.length : 0)) % Math.min(L.length, 6)] : null, m = pk(cand(g[0])) || pk(cand(g[1] || g[0])); if (!m) continue; used.add(m.id); items.push(m.id); }
  // gros exercices d’abord
  items.sort((a, b) => isPoly(mvById(b)) - isPoly(mvById(a)));
  out.s = { sport: 'muscu', nom: `Séance du jour · ${T} min`, items: items.map(id => { const it = newItem0(id); if (T <= 20) it.sets = it.sets.slice(0, 2); if (R.score < 60) it.sets = it.sets.slice(0, Math.max(2, it.sets.length - 1)); return it; }) };
  if (A) out.why.push(`Proposition n° ${A + 1}${nx ? ` (hors programme « ${nx.p.nom} »)` : ''} : autres exercices, accent sur ${need.slice(0, 3).map(([g]) => ZN[g[0]]).join(', ')}.`);
  else out.why.push(`Muscles les moins travaillés cette semaine : ${need.slice(0, 3).map(([g]) => ZN[g[0]]).join(', ')}.`);
  out.why.push(`Objectif ${O.n} · ${T} min · matériel : ${(P.mat || ['aucun']).join(', ').replace('aucun', 'sans matériel').replace('halteres', 'haltères').replace(/\bkb\b/, 'kettlebell').replace('barre', 'barre de traction')}.`);
  if (R.score < 60) out.why.push(`Forme ${R.score}/100 : une série de moins par exercice.`);
  return out;
}
function dayPlanSheet(min, alt) {
  if (alt === undefined && !min) DAY.alt = 0; if (alt) DAY.alt = (DAY.alt || 0) + 1; if (min) DAY.min = min; const D = dayPlan(), s = D.s;
  window.__day = D;
  sheet(`<h2>⚡ Séance du jour</h2><p class="mu small">Combien de temps avez-vous ?</p><div class="seg" style="margin:8px 0 12px">${[20, 40, 60].map(m => `<button class="${DAY.min === m ? 'on' : ''}" onclick="dayPlanSheet(${m})">${m} min</button>`).join('')}</div>
    <div class="card"><b>${SPORTS[s.sport].ic} ${esc(s.nom)}</b><div class="mu small" style="margin-top:6px;line-height:1.5">${D.why.map(esc).join('<br>')}</div></div>
    ${(s.items || []).map(it => { const m = mvById(it.mv); return `<div class="li" style="cursor:default">${mvImg(it.mv, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(m ? m.n : mvName(it))}</b><small>${esc(itPlan(it))}${it.rest ? ' · repos ' + restTxt(it.rest) : ''}</small></span></div>`; }).join('')}
    <button class="btn pri w" style="margin-top:12px" onclick="dayGo()">${ic('play')}C’est parti</button>
    <button class="btn ghost w" style="margin-top:6px" onclick="dayPlanSheet(0, 1)">🔄 Proposer autre chose</button>${DAY.alt ? `<button class="btn ghost w sm" style="margin-top:6px" onclick="DAY.alt=0;dayPlanSheet(0, 0)">↩︎ Revenir à la première proposition</button>` : ''}`);
}
function dayGo() { const D = window.__day; if (!D) return; closeSheet(); if (D.prog) startProgSession(DAY.min <= 25 ? 1 : 0); else startLive(JSON.parse(JSON.stringify(D.s)), { skipPrep: false }); }

// ---------- 2. remplacer un exercice ----------
function altsFor(mv, n = 3) {
  const m = mvById(mv); if (!m) return []; const pk = m.pk || [], poly = isPoly(m), inSess = L ? L.items.map(x => x.mv) : [];
  return LIB.filter(x => x.id !== mv && !x.dup && !inSess.includes(x.id) && (x.pk || []).some(k => pk.includes(k)) && matOk(x) && x.cat !== 'etir' && (['cardio', 'plio'].includes(x.cat) === ['cardio', 'plio'].includes(m.cat)))
    .map(x => [(x.pk[0] === pk[0] ? 4 : 0) + (isPoly(x) === poly ? 3 : 0) + (ESSENTIELS.includes(x.id) ? 2 : 0) + (x.ext ? 0 : 2) - Math.abs((x.niv || 1) - (m.niv || 1)) + (lastPerf(x.id) ? 1 : 0), x])
    .sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
function swapSheet(i) {
  const it = L.items[i], A = altsFor(it.mv, 8);
  sheet(`<h2>⇄ Remplacer ${esc(mvName(it))}</h2><p class="mu small">Mêmes muscles, avec votre matériel. Machine prise ou douleur : choisissez une alternative.</p>
    ${A.map((m, k) => `${k === 3 ? '<details><summary class="mu small" style="margin:8px 2px">Plus d’alternatives</summary>' : ''}<button class="li" onclick="swapDo(${i},'${m.id}')">${mvImg(m.id, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(m.n)}</b><small>${esc(m.mat)} · ${(m.pk || []).map(z => ZN[z]).join(', ')}</small></span>${lvl(m.niv)}</button>`).join('')}${A.length > 3 ? '</details>' : ''}
    ${A.length ? '' : '<div class="empty">Aucune alternative avec votre matériel. Ajoutez du matériel dans votre profil.</div>'}`);
}
function swapDo(i, id) { const old = L.items[i], it = newItem(id); it.sets = it.sets.slice(0, Math.max(1, old.sets.length)); while (it.sets.length < old.sets.length) it.sets.push({ ...it.sets.at(-1) }); if (old.ss) it.ss = true; L.items[i] = it; closeSheet(); renderLive();
  if (L.src && L.src.type === 'prog' && S.prog) toastAction('⇄ ' + mvName(it) + ' : le garder pour tout le programme ?', 'Oui, toujours', () => { const m = S.swaps = S.swaps || {}, k = S.prog.id; (m[k] = m[k] || {})[old.mv] = id; save(); toast('✓ Remplacé dans toutes les prochaines séances'); });
  else toast('⇄ Remplacé par ' + mvName(it)); }

// ---------- 3. charge ajustée en direct (ressenti après chaque série) ----------
const FEEL = { f: ['😌', 'Facile'], j: ['💪', 'Juste'], d: ['🥵', 'À fond'] };
function feelRow(i, j) {
  if (!L || L.tplMode) return ''; const it = L.items[i], z = it.sets[j];
  if (!z.done || z.feel || z.sec != null || z.w === 'E' || it.sets.slice(j + 1).every(q => q.done)) return '';
  if (S.rirMode || it.rir != null) return rirRow(i, j);
  return `<div class="feel"><span class="mu tiny">Comment c’était ?</span>${Object.entries(FEEL).map(([k, [e, l]]) => `<button onclick="feelSet(${i},${j},'${k}')">${e} ${l}</button>`).join('')}</div>`;
}
function feelSet(i, j, k) {
  const it = L.items[i], z = it.sets[j], rest = it.sets.filter((q, n) => n > j && !q.done && q.w !== 'E'); z.feel = k; haptic(8);
  const kg = +z.kg || 0, big = BIG.includes(it.mv) || isPoly(mvById(it.mv)), tg = +z.reps || 0; let msg = '';
  if (k === 'f') { if (kg) { const inc = +(roundStep(it.mv, kg + Math.max(loadStep(it.mv, kg), big && kg >= 60 ? 5 : 0)) - kg).toFixed(2); rest.forEach(q => q.kg = kg + inc); msg = `😌 Facile : +${String(inc).replace('.', ',')} kg pour les séries suivantes (${kg + inc} kg).`; } else { rest.forEach(q => q.reps = tg + 2); msg = `😌 Facile : +2 répétitions (${tg + 2}).`; } }
  else if (k === 'd') { const miss = it.target && tg < it.target; if (kg && (miss || rest.length > 1)) { const nk = Math.min(kg - loadStep(it.mv, kg) / 2, roundStep(it.mv, kg * .92)) > 0 ? roundStep(it.mv, Math.min(kg * .92, kg - loadStep(it.mv, kg))) : 0; rest.forEach(q => q.kg = nk); msg = `🥵 À fond : charge baissée à ${nk} kg (-8 %) pour finir les séries proprement.`; } else if (!kg) { rest.forEach(q => q.reps = Math.max(1, tg - 2)); msg = `🥵 À fond : ${Math.max(1, tg - 2)} répétitions pour les séries suivantes.`; } else msg = '🥵 Dernière série : on garde la charge, donnez tout !'; it.rest = Math.min(600, (it.rest || 90) + 30); }
  else msg = '💪 Parfait : on garde la même charge.';
  renderLive(); toast(msg, 3500);
}

// ---------- 5. stagnation ----------
function stagnation(mv) {
  const H = []; [...S.sessions].sort((a, b) => a.date.localeCompare(b.date)).forEach(s => { const it = (s.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (!it) return;
    const d = it.sets.filter(z => z.done && z.w !== 'E'), v = Math.max(0, ...d.map(z => +z.kg && +z.reps ? e1rm(+z.kg, +z.reps) : (+z.reps || 0) + (+z.sec || 0))); if (v) H.push([s.date, v]); });
  if (H.length < 5) return null;
  if (stuckOf(mv)) return null; // tout réussi à la même charge : ce n’est pas un plateau, il faut juste augmenter
  const before = Math.max(...H.slice(0, -3).map(x => x[1])), last3 = Math.max(...H.slice(-3).map(x => x[1]));
  return last3 <= before * 1.005 ? { since: H.at(-3)[0], best: Math.round(before * 10) / 10, n: 3 } : null;
}
function stagnationSheet(mv) {
  const m = mvById(mv), st = stagnation(mv), A = altsFor(mv, 2);
  sheet(`<h2>📉 ${esc(m ? m.n : mv)} stagne</h2><p class="mu small">Pas de progrès sur vos 3 dernières séances (meilleur : ${st ? String(st.best).replace('.', ',') : '—'}${st && st.best > 30 ? ' kg de 1RM estimé' : ''}). C’est normal : le corps s’adapte. Trois solutions éprouvées :</p>
    <div class="card"><b>1. Semaine allégée (décharge)</b><div class="mu small" style="margin-top:4px">-10 % de charge et une série de moins pendant 1 semaine, puis reprenez : la fatigue accumulée disparaît et la force remonte souvent.</div><button class="btn sm" style="margin-top:8px" onclick="S.deload=S.deload||{};S.deload['${mv}']=today();save();closeSheet();toast('Décharge notée : -10 % sur cet exercice pendant 7 jours')">Appliquer 7 jours</button></div>
    <div class="card"><b>2. Changer de nombre de répétitions</b><div class="mu small" style="margin-top:4px">Si vous faites 8 à 12 répétitions, passez 3 semaines à 5-6 répétitions plus lourdes (ou l’inverse). Un nouveau stimulus relance la progression.</div></div>
    <div class="card"><b>3. Une variante pendant 4 semaines</b><div class="mu small" style="margin-top:4px">${A.length ? A.map(x => esc(x.n)).join(' ou ') : 'Une variante proche'} : mêmes muscles, angle différent.</div></div>
    <p class="mu tiny">Vérifiez aussi le sommeil, l’alimentation (protéines) et la régularité : ce sont les causes les plus fréquentes.</p>`);
}
function stagnantList() { const seen = new Set(); return S.sessions.filter(s => daysSince(s.date) <= 42).flatMap(s => (s.items || []).map(i => i.mv)).filter(mv => !seen.has(mv) && seen.add(mv)).filter(mv => stagnation(mv)); }

// ---------- 4. bilan de la semaine / du mois ----------
function bilan(period) {
  const days = period === 'mois' ? 30 : 7, d0 = new Date(); d0.setDate(d0.getDate() - days + 1); const from = ymd(d0), p0 = new Date(d0); p0.setDate(p0.getDate() - days); const pfrom = ymd(p0);
  const cur = S.sessions.filter(s => s.date >= from), prev = S.sessions.filter(s => s.date >= pfrom && s.date < from), goal = (+S.profile.jours || 3) * days / 7;
  const mins = cur.reduce((a, s) => a + (+s.dur || 0), 0), pmins = prev.reduce((a, s) => a + (+s.dur || 0), 0), dset = new Set(cur.map(s => s.date)).size;
  const prs = cur.flatMap(s => (s.items || []).flatMap(it => it.sets.filter(z => z.pr).map(z => `${mvName(it)} : ${z.kg} kg × ${z.reps}`)));
  const prog = []; new Set(cur.flatMap(s => (s.items || []).map(i => i.mv))).forEach(mv => {
    const best = arr => Math.max(0, ...arr.flatMap(s => (s.items || []).filter(i => i.mv === mv).flatMap(i => i.sets.filter(z => z.done && +z.kg && +z.reps).map(z => e1rm(+z.kg, +z.reps)))));
    const a = best(S.sessions.filter(s => s.date < from)), b = best(cur); if (a && b) prog.push([mvName({ mv }), Math.round((b - a) / a * 100)]);
  });
  prog.sort((x, y) => y[1] - x[1]);
  const Z = weekZones(Math.min(days, 14)), low = ['pecs', 'dorsaux', 'quadris', 'ischios', 'fessiers', 'epaules', 'abdos'].filter(k => (Z[k] || 0) < (days === 7 ? 4 : 8)), stg = stagnantList();
  const reg = Math.round(Math.min(1, dset / goal) * 100);
  let tip = reg < 60 ? `Régularité d’abord : visez ${Math.ceil(goal)} séances, même courtes (20 min comptent).` : stg.length ? `Changez quelque chose sur ${mvName({ mv: stg[0] })} : il stagne (voir solutions).` : low.length ? `Ajoutez du travail pour : ${low.slice(0, 2).map(k => ZN[k]).join(' et ')}.` : prs.length ? 'Belle période : gardez le cap et dormez bien pour consolider ces records.' : 'Pensez à augmenter légèrement les charges : la progression vient de là.';
  return { days, n: cur.length, mins, pmins, dset, goal, reg, prs, prog, low, stg, tip };
}
function bilanSheet(period = 'semaine') {
  const B = bilan(period), d = B.mins - B.pmins;
  sheet(`<h2>📊 Bilan ${period === 'mois' ? 'du mois' : 'de la semaine'}</h2><div class="seg" style="margin:6px 0 12px"><button class="${period === 'semaine' ? 'on' : ''}" onclick="bilanSheet('semaine')">7 jours</button><button class="${period === 'mois' ? 'on' : ''}" onclick="bilanSheet('mois')">30 jours</button></div>
    <div class="grid3"><div class="kpi"><div class="l">Séances</div><div class="v">${B.n}</div></div><div class="kpi"><div class="l">Temps</div><div class="v" style="font-size:18px">${hmin(B.mins)}</div><div class="mu tiny">${d >= 0 ? '▲' : '▼'} ${hmin(Math.abs(d))}</div></div><div class="kpi"><div class="l">Régularité</div><div class="v">${B.reg}<small>%</small></div><div class="mu tiny">${B.dset}/${Math.round(B.goal)} jours</div></div></div>
    <div class="tip" style="margin-top:12px">🎯 <b>À changer ${period === 'mois' ? 'ce mois-ci' : 'cette semaine'} :</b> ${esc(B.tip)}</div>
    ${B.prs.length ? `<h3 class="sec">🏅 Records</h3><div class="card">${B.prs.slice(0, 6).map(x => `<div class="small">${esc(x)}</div>`).join('')}</div>` : ''}
    ${B.prog.length ? `<h3 class="sec">📈 Progrès (1RM estimé vs avant)</h3><div class="card">${B.prog.slice(0, 6).map(([n, p]) => `<div class="row" style="justify-content:space-between"><span class="small">${esc(n)}</span><b style="color:${p > 0 ? 'var(--ac2)' : p < 0 ? '#fb7185' : 'var(--mu)'}">${p > 0 ? '+' : ''}${p} %</b></div>`).join('')}</div>` : ''}
    ${B.stg.length ? `<h3 class="sec">📉 Stagnations</h3>${B.stg.slice(0, 4).map(mv => `<button class="li" onclick="stagnationSheet('${mv}')"><span class="em">📉</span><span class="t"><b>${esc(mvName({ mv }))}</b><small>Pas de progrès sur 3 séances · voir les solutions</small></span>${ic('right')}</button>`).join('')}` : ''}
    ${B.low.length ? `<h3 class="sec">💤 Peu travaillés</h3><div class="chips">${B.low.map(k => `<button class="chip" onclick="closeSheet();libFromZone('${k}')">${ZN[k]}</button>`).join('')}</div>` : ''}`);
  S.bilanSeen = today(); save();
}
function bilanBanner() {
  const d = new Date(), mon = d.getDay() === 1, first = d.getDate() === 1; if ((!mon && !first) || S.bilanSeen === today() || S.sessions.length < 2) return '';
  return `<div class="card" style="border-color:rgba(129,140,248,.5);cursor:pointer" onclick="bilanSheet('${first ? 'mois' : 'semaine'}')"><b>📊 Votre bilan ${first ? 'du mois' : 'de la semaine'} est prêt</b><div class="mu small">Progrès, records, régularité et une seule chose à changer.</div></div>`;
}

// ---------- 6. raccourcis iPhone (Siri, écran d’accueil) ----------
function shortcutsSheet() {
  const u = a => appUrl() + '?a=' + a, L0 = [['jour', '⚡ Séance du jour'], ['chrono', '⏱ Chrono de repos'], ['seance', '✍️ Nouvelle séance'], ['bilan', '📊 Mon bilan']];
  sheet(`<h2>📲 Raccourcis iPhone</h2><p class="mu small" style="line-height:1.5">Une appli web ne peut pas créer de vrai widget iPhone : c’est réservé aux applis de l’App Store. Mais ces raccourcis s’en approchent beaucoup.</p>
    <h3 class="sec">Une icône par action sur l’écran d’accueil</h3><ol class="how"><li>Touchez un lien ci-dessous : il s’ouvre dans Safari.</li><li>Bouton Partager ⬆️ › « Sur l’écran d’accueil ».</li><li>L’icône lance directement l’action.</li></ol>
    ${L0.map(([a, n]) => `<a class="li" href="${u(a)}" target="_blank" rel="noopener" style="text-decoration:none;color:var(--tx)"><span class="t"><b>${n}</b><small>${esc(u(a))}</small></span>${ic('right')}</a>`).join('')}
    <h3 class="sec">Avec Siri</h3><ol class="how"><li>Ouvrez l’appli <b>Raccourcis</b> › « + ».</li><li>Ajoutez l’action <b>« Ouvrir les URL »</b> et collez un lien ci-dessus (bouton copier).</li><li>Nommez le raccourci, par ex. « Séance du jour » : dites « Dis Siri, séance du jour ».</li></ol>
    <div class="grid2">${L0.map(([a, n]) => `<button class="btn sm" onclick="navigator.clipboard.writeText('${u(a)}').then(()=>toast('Lien copié'))">📋 ${n.split(' ').slice(1).join(' ')}</button>`).join('')}</div>`);
}
function quickTimer(sec) {
  sheet(`<h2>⏱ Chrono de repos</h2><div class="bigclock" id="qtC">${mmss(sec || 90)}</div><div class="grid3">${[60, 90, 120, 180, 240, 300].map(s => `<button class="btn" onclick="quickTimerGo(${s})">${restTxt(s)}</button>`).join('')}</div><p class="mu tiny" style="text-align:center;margin-top:10px">Bip à 3 s de la fin, l’écran reste allumé.</p>`);
}
function quickTimerGo(sec) { clearInterval(window.__qt); awakeOn(); let r = sec; window.__qtEnd = Date.now() + sec * 1000; beep(880, 120); window.__qt = setInterval(() => { r--; const c = $('#qtC'); if (!c) { clearInterval(window.__qt); return awakeOff(); } c.textContent = mmss(Math.max(0, r)); if (r <= 3 && r > 0) beep(660, 100); if (r <= 0) { clearInterval(window.__qt); beep(990, 500); haptic([40, 60, 40]); say('Repos terminé'); awakeOff(); } }, 1000); }
function urlAction() {
  const a = new URLSearchParams(location.search).get('a'); if (!a) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  setTimeout(() => ({ jour: () => dayPlanSheet(), chrono: () => quickTimer(90), seance: () => createSession(), bilan: () => bilanSheet(), pesee: () => mesStart() })[a]?.(), 300);
}

// ---------- 7. pouls de la montre sur une séance ----------
function hrKcal(hr, min) { // formule de Keytel (2005), kcal pour une durée en minutes
  const P = S.profile, w = bodyKg() || 75, a = +P.age || 30;
  const k = P.sexe === 'f' ? (-20.4022 + .4472 * hr - .1263 * w + .074 * a) : (-55.0969 + .6309 * hr + .1988 * w + .2017 * a);
  return Math.max(0, Math.round(k / 4.184 * min));
}
async function hrAttach(id, files) {
  const s = S.sessions.find(x => x.id === id); if (!s || !files || !files.length) return; let acts = [];
  try {
    for (const f of files) {
      if (/\.zip$/i.test(f.name)) { for await (const { name: n, data: d0 } of zipEntries(f)) { let d = d0, nn = n; if (/\.gz$/i.test(n)) { d = await gunzip(d0); } if (/\.fit(\.gz)?$/i.test(nn)) acts.push(...parseFIT(d)); else acts.push(...parseXML(new TextDecoder().decode(d))); } }
      else { const u8 = new Uint8Array(await f.arrayBuffer()); acts.push(...(/\.fit$/i.test(f.name) ? parseFIT(u8) : parseXML(new TextDecoder().decode(u8)))); }
    }
  } catch (e) { return toast('Fichier illisible (formats : .fit, .tcx, .gpx, .zip)'); }
  acts = acts.filter(a => a.hrs && a.hrs.length || a.hr); if (!acts.length) return toast('Aucune donnée de pouls dans ce fichier');
  const t1 = s.ts || parseD(s.date).getTime() + 12 * 36e5, t0 = t1 - (+s.dur || 60) * 6e4;
  const a = acts.sort((x, y) => Math.abs(x.start - t0) - Math.abs(y.start - t0))[0];
  if (Math.abs(a.start - t0) > 36 * 36e5 && !confirm('L’activité du fichier ne correspond pas à la date de cette séance. L’associer quand même ?')) return;
  const H = a.hrs && a.hrs.length ? a.hrs : null, avg = H ? Math.round(H.reduce((x, y) => x + y[1], 0) / H.length) : a.hr, max = H ? Math.max(...H.map(x => x[1])) : (a.hrmax || null);
  const min = a.sec ? a.sec / 60 : (+s.dur || 60), kcal = a.kcal || hrKcal(avg, min);
  // récupération pendant les repos : pouls à la fin d’une série vs 60 s plus tard
  let rec = null; if (H) { const dts = (s.items || []).flatMap(it => it.sets.filter(z => z.done && z.t).map(z => z.t)).sort((x, y) => x - y);
    const at = t => { let b = null; for (const p of H) { if (p[0] <= t) b = p[1]; else break; } return b; }, drops = dts.map(t => [at(t), at(t + 60000)]).filter(([x, y]) => x && y).map(([x, y]) => x - y);
    if (drops.length >= 3) rec = Math.round(drops.reduce((x, y) => x + y, 0) / drops.length); }
  s.hrd = { avg, max, kcal, rec, src: a.kcal ? 'montre' : 'pouls', pts: H ? H.filter((_, k) => k % Math.ceil(H.length / 300) === 0).map(p => [Math.round((p[0] - H[0][0]) / 1000), p[1]]) : null };
  save(); toast('⌚ Pouls ajouté à la séance'); openSession(id);
}
function hrHtml(s) {
  if (!s.hrd) return s.items ? `<label class="btn sm w" style="margin-top:10px;cursor:pointer">⌚ Ajouter le pouls de ma montre (.fit, .tcx, .gpx)<input type="file" hidden multiple accept=".fit,.tcx,.gpx,.zip,application/octet-stream" onchange="hrAttach('${s.id}',this.files)"></label>
    <p class="mu tiny" style="margin:4px 2px 0;line-height:1.45">Garmin Connect : activité › ⚙️ › Exporter le fichier d’origine. Apple Watch : exportez la séance en .fit avec une appli comme HealthFit ou RunGap (l’export Santé complet est trop lourd). Les calories et l’analyse du repos deviennent plus justes.</p>` : '';
  const H = s.hrd, mx = 220 - (+S.profile.age || 30);
  return `<div class="card" style="margin-top:10px"><b>⌚ Pouls de la montre</b><div class="grid3" style="margin-top:8px"><div class="kpi"><div class="l">Moyen</div><div class="v">${H.avg || '—'}</div></div><div class="kpi"><div class="l">Max</div><div class="v">${H.max || '—'}</div></div><div class="kpi"><div class="l">Kcal</div><div class="v">${H.kcal}</div></div></div>
    ${H.pts ? `<canvas class="ch" id="hrChart" height="150" style="margin-top:8px"></canvas>` : ''}
    <div class="mu small" style="margin-top:6px;line-height:1.5">Zone moyenne : ${Math.round(H.avg / mx * 100)} % de votre FC max théorique (${mx}).${H.rec != null ? ` Récupération pendant les repos : <b>-${H.rec} bpm en 60 s</b> ${H.rec >= 25 ? '(très bonne : vous pourriez raccourcir un peu les repos si l’objectif est l’endurance ou la perte de poids)' : H.rec >= 15 ? '(correcte)' : '(lente : gardez des repos complets, le cardio est à travailler)'}.` : ''}
    ${H.src === 'pouls' ? ' Calories calculées à partir du pouls (formule de Keytel), plus justes qu’une estimation au ressenti.' : ''}</div></div>`;
}
function hrDraw(s) { const c = $('#hrChart'); if (c && s.hrd && s.hrd.pts) multiLine(c, [{ n: 'Pouls', pts: s.hrd.pts.map(([t, v]) => [t * 1000, v]), col: '#f43f5e', nodots: 1, w: 4 }], { h: 300, tlab: t => mmss(t / 1000) }); }

// ---------- 8. photo du mois (face / profil) et superposition ----------
function photoDue() { const ph = (S.body || []).filter(b => b.photo); if (!ph.length) return false; const last = ph.map(b => b.date).sort().at(-1); return daysSince(last) >= 28; }
function photoMonthSheet() {
  S.__pose = S.__pose || {};
  sheet(`<h2>📸 Photo du mois</h2><p class="mu small" style="line-height:1.5">Deux photos, toujours dans les mêmes conditions : même endroit, même lumière, même heure (le matin), même tenue, téléphone à hauteur de poitrine. Elles restent uniquement sur votre téléphone.</p>
    ${['face', 'profil'].map(p => `<label class="btn w" style="margin-top:10px;cursor:pointer">${p === 'face' ? '🧍 Photo de face' : '🚶 Photo de profil'}<input type="file" accept="image/*" capture="user" hidden onchange="photoPose('${p}',this.files[0])"></label><div id="pp_${p}" class="mu small" style="text-align:center"></div>`).join('')}
    <label class="f" style="margin-top:10px">Poids du jour (facultatif)<input class="in" type="number" step="0.1" inputmode="decimal" id="ppW"></label>
    <button class="btn pri w" style="margin-top:12px" onclick="photoMonthSave()">${ic('check')}Enregistrer</button>`);
}
async function photoPose(p, f) { await pickPhoto(f); S.__pose[p] = pendingPhoto; pendingPhoto = null; const e = $('#pp_' + p); if (e && S.__pose[p]) e.innerHTML = `<img src="${URL.createObjectURL(S.__pose[p])}" style="max-height:120px;border-radius:10px;margin-top:6px">`; }
async function photoMonthSave() {
  const P = S.__pose || {}, w = +String(($('#ppW') || {}).value || '').replace(',', '.'); if (!P.face && !P.profil) return toast('Ajoutez au moins une photo');
  for (const pose of ['face', 'profil']) { if (!P[pose]) continue; const b = { id: uid(), date: today(), pose }; b.photo = 'ph_' + b.id; await idbPut(b.photo, P[pose]); if (w && pose === 'face') { b.poids = w; S.profile.poids = w; } S.body.push(b); }
  S.__pose = {}; delete S.__pose; save(); closeSheet(); render(); toast('📸 Photos du mois enregistrées'); haptic(15);
}
async function overlayForm(pose = 'face', i0, i1, mode = 'sup') {
  const ph = [...S.body].filter(b => b.photo && (b.pose || 'face') === pose).sort((a, b) => a.date.localeCompare(b.date));
  if (ph.length < 2) return toast(`Il faut au moins 2 photos de ${pose} pour comparer`);
  const A = ph[i0 ?? 0], B = ph[i1 ?? ph.length - 1], opt = sel => ph.map((b, i) => `<option value="${i}" ${b === sel ? 'selected' : ''}>${fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' })}</option>`).join('');
  const go = `overlayForm('${pose}',+$('#oA').value,+$('#oB').value,'${mode}')`;
  sheet(`<h2>Avant / après</h2><div class="seg" style="margin:6px 0">${['face', 'profil'].map(p => `<button class="${pose === p ? 'on' : ''}" onclick="overlayForm('${p}',undefined,undefined,'${mode}')">${p === 'face' ? 'Face' : 'Profil'}</button>`).join('')}</div>
    <div class="seg" style="margin:6px 0 10px"><button class="${mode === 'sup' ? 'on' : ''}" onclick="overlayForm('${pose}',${ph.indexOf(A)},${ph.indexOf(B)},'sup')">🫥 Superposer</button><button class="${mode === 'rid' ? 'on' : ''}" onclick="overlayForm('${pose}',${ph.indexOf(A)},${ph.indexOf(B)},'rid')">↔️ Rideau</button></div>
    <div class="grid2"><select class="in" id="oA" onchange="${go}">${opt(A)}</select><select class="in" id="oB" onchange="${go}">${opt(B)}</select></div>
    <div class="cmp"><img src="${await photoURL(A.photo)}"><img id="oTop" src="${await photoURL(B.photo)}" style="${mode === 'sup' ? 'opacity:.5' : 'clip-path:inset(0 0 0 50%)'}">${mode === 'rid' ? '<div class="cmpBar" id="oBar"></div>' : ''}<span class="cmpL">${fmtDate(A.date, { day: 'numeric', month: 'short' })}</span><span class="cmpR">${fmtDate(B.date, { day: 'numeric', month: 'short' })}</span></div>
    <input type="range" min="0" max="100" value="50" oninput="${mode === 'sup' ? "$('#oTop').style.opacity=this.value/100" : "$('#oTop').style.clipPath='inset(0 0 0 '+this.value+'%)';$('#oBar').style.left=this.value+'%'"}">
    <p class="mu tiny" style="text-align:center">${mode === 'sup' ? 'Glissez : la photo récente apparaît par-dessus l’ancienne. Les changements de silhouette sautent aux yeux.' : 'Glissez le rideau entre avant et après.'}</p>`);
}

// ---------- 9. mode partenaire (à deux sur le même téléphone) ----------
function duoToggle() {
  if (L.duo) { if (!confirm('Arrêter le mode partenaire ?')) return; L.duo = null; return renderLive(); }
  const known = Object.keys(S.partners || {}), n = prompt(`Prénom du partenaire${known.length ? ' (déjà venus : ' + known.join(', ') + ')' : ''} :`, known[0] || ''); if (!n || !n.trim()) return;
  const name = n.trim().slice(0, 20); L.duo = { name };
  L.items.forEach(it => duoInit(it)); renderLive(); toast(`👥 ${name} s’entraîne avec vous : ses séries s’affichent sous les vôtres, pendant votre repos.`, 4000);
}
function duoLast(name, mv) { const P = (S.partners || {})[name]; if (!P) return null; for (const s of [...P.sessions].reverse()) { const it = s.items.find(i => i.mv === mv); if (it) return it.sets; } return null; }
function duoInit(it) { if (!L.duo || it.sets2) return; const last = duoLast(L.duo.name, it.mv); it.sets2 = it.sets.map((z, k) => { const q = last ? (last[k] || last.at(-1)) : z; return z.sec != null ? { sec: q.sec || z.sec } : { reps: q.reps || z.reps, kg: q.kg ?? '' }; }); }
function duoRow(i, j, timed, hasKg) {
  if (!L || !L.duo) return ''; const it = L.items[i]; duoInit(it); const q = it.sets2[j] || (it.sets2[j] = { ...(it.sets2.at(-1) || {}) });
  return `<div class="set duo ${timed || !hasKg ? 't3' : ''} ${q.done ? 'done' : ''}"><span class="n" title="${esc(L.duo.name)}">${esc(L.duo.name[0].toUpperCase())}</span>
    ${timed ? `<input type="number" inputmode="numeric" value="${q.sec ?? ''}" onchange="L.items[${i}].sets2[${j}].sec=+this.value">` : `<input type="number" inputmode="numeric" value="${q.reps ?? ''}" onchange="L.items[${i}].sets2[${j}].reps=+this.value">${hasKg ? `<input type="number" inputmode="decimal" step="0.5" value="${q.kg ?? ''}" placeholder="—" onchange="L.items[${i}].sets2[${j}].kg=this.value===''?'':+this.value">` : ''}`}
    <button class="ok" onclick="L.items[${i}].sets2[${j}].done=!L.items[${i}].sets2[${j}].done;renderLive();haptic(10)">${ic('check')}</button></div>`;
}
function duoSave() {
  if (!L || !L.duo || !L.items) return; const name = L.duo.name, items = L.items.filter(it => it.sets2 && it.sets2.some(z => z.done)).map(it => ({ mv: it.mv, n: it.n || mvName(it), sets: it.sets2.filter(z => z.done).map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, done: true })) }));
  if (!items.length) return; S.partners = S.partners || {}; const P = S.partners[name] = S.partners[name] || { sessions: [] };
  P.sessions.push({ date: today(), nom: L.nom, items }); if (P.sessions.length > 60) P.sessions.shift();
}
function partnersHtml() {
  const P = S.partners || {}, N = Object.keys(P); if (!N.length) return '';
  return `<h3 class="sec">👥 Partenaires d’entraînement</h3>${N.map(n => { const s = P[n].sessions.at(-1); return `<div class="li" style="cursor:default"><span class="em">👤</span><span class="t"><b>${esc(n)}</b><small>${P[n].sessions.length} séance(s) à deux · dernière le ${fmtDate(s.date, { day: 'numeric', month: 'short' })}</small></span><button class="btn sm ghost" onclick="partDel(${N.indexOf(n)})">${ic('trash')}</button></div>`; }).join('')}`;
}

// décharge demandée sur un exercice qui stagne : -10 % et une série de moins pendant 7 jours
function applyDeload(items) {
  const D = S.deload || {}; (items || []).forEach(it => { const d = D[it.mv]; if (!d || daysSince(d) > 7) return; it.sets.forEach(z => { if (+z.kg) z.kg = roundStep(it.mv, +z.kg * .9); }); if (it.sets.length > 2) it.sets.pop(); it.sug = { why: '🔻 Semaine allégée (stagnation) : -10 % et une série de moins', down: 1 }; });
}

function partDel(i) { const n = Object.keys(S.partners || {})[i]; if (n != null && confirm(`Effacer l’historique de ${n} ?`)) { delete S.partners[n]; save(); render(); } }
