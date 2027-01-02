// ===================== Séance en cours (séries, charges, progression automatique, remplacements) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function dayGo() { const D = window.__day; if (!D) return; closeSheet(); if (D.prog) { if (typeof rehPhaseInfo === 'function' && (rehPhaseInfo() || {}).need) return rehGateSheet(); const nx = nextProgSession(); if (nx) startLive(JSON.parse(JSON.stringify(D.s)), { src: { type: 'prog', key: nx.s.key }, guarded: 1 }); } else startLive(JSON.parse(JSON.stringify(D.s)), { skipPrep: false, guarded: 1 }); }
// ---------- 2. remplacer un exercice ----------
function altsFor(mv, n = 3) {
  const m = mvById(mv); if (!m) return []; const pk = m.pk || [], poly = isPoly(m), inSess = L ? L.items.map(x => x.mv) : [];
  // v19.4 : même sport et même type d’exercice (plus de gamme de course ou de battement de natation pour remplacer une presse), même famille de muscles en priorité
  const same = x => x.s === m.s || (['muscu', 'hiit'].includes(x.s) && ['muscu', 'hiit'].includes(m.s) && x.cat === m.cat);
  return LIB.filter(x => x.id !== mv && !x.dup && !x.reh && !inSess.includes(x.id) && same(x) && ((x.cat || 'force') === (m.cat || 'force') || ((m.cat || 'force') === 'force' && x.cat === 'machine')) && !(!/etir|mob/.test(m.cat || '') && /étirement|mobilit|massage|respiration/i.test(x.n)) && (x.pk || []).some(k => pk.includes(k)) && matOk(x) && x.cat !== 'etir' && (['cardio', 'plio'].includes(x.cat) === ['cardio', 'plio'].includes(m.cat)))
    .map(x => [(x.pk[0] === pk[0] ? 4 : 0) + (x.g === m.g ? 3 : 0) + ((x.sk || []).some(k => (m.sk || []).includes(k)) ? 2 : 0) + (isPoly(x) === poly ? 3 : 0) + (ESSENTIELS.includes(x.id) ? 2 : 0) + (x.ext ? 0 : 2) - Math.abs((x.niv || 1) - (m.niv || 1)) + (lastPerf(x.id) ? 1 : 0), x])
    .sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
function swapSheet(i) {
  const it = L.items[i], A = altsFor(it.mv, 12);
  sheet(`<h2>⇄ Remplacer ${esc(mvName(it))}</h2><p class="mu small">Mêmes muscles, avec ton matériel. Machine prise ou douleur : choisis une alternative.</p>
    ${A.map((m, k) => `${k === 3 ? '<details><summary class="mu small" style="margin:8px 2px">Plus d’alternatives</summary>' : ''}<button class="li" onclick="swapDo(${i},'${m.id}')">${mvImg(m.id, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(m.n)}</b><small>${esc(m.mat)} · ${(m.pk || []).map(z => ZN[z]).join(', ')}</small></span>${lvl(m.niv)}</button>`).join('')}${A.length > 3 ? '</details>' : ''}
    ${A.length ? '' : '<div class="empty">Aucune alternative avec ton matériel. Ajoute du matériel dans ton profil.</div>'}
    <div class="sec-t" style="margin-top:14px">Pas dans la liste ?</div><input class="in" type="search" placeholder="🔍 Cherche un exercice (ex. squat smith)" oninput="swapFind(${i}, this.value)" autocomplete="off"><div id="swapRes"></div>`);
}
// v19.4 : recherche dans toute la bibliothèque pour remplacer un exercice (ex. presse à cuisses → squat Smith machine)
function swapFind(i, q) {
  const n = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), W = n(q).split(/\s+/).filter(Boolean), el = $('#swapRes'); if (!el) return;
  if (!W.length) { el.innerHTML = ''; return; }
  const cur = L.items[i].mv, R = LIB.filter(x => !x.dup && x.id !== cur && W.every(w => n(x.n + ' ' + (x.al || '') + ' ' + x.mat).includes(w))).sort((a, b) => (matOk(b) - matOk(a)) || a.n.length - b.n.length).slice(0, 12);
  el.innerHTML = R.length ? R.map(m => `<button class="li" onclick="swapDo(${i},'${m.id}')">${mvImg(m.id, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(m.n)}</b><small>${esc(m.mat)}${matOk(m) ? '' : ' · pas dans ton matériel'}</small></span></button>`).join('') : '<div class="mu small" style="padding:8px 2px">Aucun exercice trouvé.</div>';
}
function swapDo(i, id) { const old = L.items[i], it = newItem(id); it.sets = it.sets.slice(0, Math.max(1, old.sets.length)); while (it.sets.length < old.sets.length) it.sets.push({ ...it.sets.at(-1) }); if (old.ss) it.ss = true; L.items[i] = it; closeSheet(); renderLive();
  if (L.src && L.src.type === 'prog' && S.prog) toastAction('⇄ ' + mvName(it) + ' : le garder pour tout le programme ?', 'Oui, toujours', () => { const m = S.swaps = S.swaps || {}, k = S.prog.id; (m[k] = m[k] || {})[old.mv] = id; save(); toast('✓ Remplacé dans toutes les prochaines séances'); });
  else toast('⇄ Remplacé par ' + mvName(it)); }
function feelRow(i, j) {
  if (!L || L.tplMode) return ''; const it = L.items[i], z = it.sets[j];
  if (!z.done || z.feel || z.sec != null || z.w === 'E' || it.sets.slice(j + 1).every(q => q.done)) return '';
  if (S.rirMode || it.rir != null) return rirRow(i, j);
  return `<div class="feel" role="group" aria-label="Comment c’était ?">${Object.entries(FEEL).map(([k, [, l]]) => `<button onclick="feelSet(${i},${j},'${k}')">${l}</button>`).join('')}${z.w === 'F' ? '' : `<button class="fail" onclick="L.items[${i}].sets[${j}].w='F';feelSet(${i},${j},'d')">Échec</button>`}</div>`;
}
// v23.0 : à droite de la série faite : la question tant qu’elle est posée, puis la réponse
function feelTag(i, j) {
  const z = L.items[i].sets[j]; if (L.tplMode || !z.done) return ''; if (feelRow(i, j)) return S.rirMode || L.items[i].rir != null ? '' : '<em class="fl">Ressenti ?</em>';
  return z.w === 'F' ? '<em class="fl">échec</em>' : FEEL[z.feel] ? `<em class="fl">${FEEL[z.feel][1].toLowerCase()}</em>` : '';
}
// une série : en ligne simple, et en grand (style.css, .set.now) quand c’est la série à faire. --n = nombre de caractères, pour ajuster la largeur et la taille
const nLen = v => { const t = String(v ?? ''); return Math.max(1, t.length - (/[.,]/.test(t) ? .5 : 0)); };
function nFit(el) { if (el) el.style.setProperty('--n', nLen(el.value)); }
function setLine(i, j, timed, hasKg, m) {
  const it = L.items[i], z = it.sets[j], side = repSide(it.mv), nW = it.sets.filter(q => !q.w || q.w === 'F').length, kgv = z.kg === '' || z.kg == null ? '' : String(z.kg).replace('.', ',');
  const sv = (k, inp, u) => `<label class="sv sv-${k}">${inp}${u ? `<i class="su">${u}</i>` : ''}</label>`, st = v => `style="--n:${nLen(v)}" oninput="nFit(this)"`, ty = SET_TYPES[z.w || ''][1].replace(/ \(.*/, '');
  const sub = [it.mv === 'alphabet' ? 'alphabet de A à Z par pied' : side ? (timed ? 'durée' : 'répétitions') + ' par ' + side : '', ].filter(Boolean).join(', ');
  return `<div class="set ${timed || !hasKg ? 't3' : ''} ${z.done ? 'done' : ''} ${z.w ? 'sw' + z.w : ''}"><button class="n tp ${z.w ? 'w' + z.w : ''}" onclick="setTypeSheet(${i},${j})" aria-label="Série ${j + 1} : ${esc(SET_TYPES[z.w || ''][1])}. Changer le type"><span class="tp-n">${setNum(it, j)}</span><span class="tp-f">${z.w === 'E' || z.w === 'D' ? `Série ${j + 1}` : `Série ${setNum(it, j)} sur ${nW}`}</span><span class="tp-t">${ty}</span><i aria-hidden="true">▾</i></button>
    ${timed ? (durBig(it, z) ? sv('s', `<button class="dur-b" onclick="durSet(${i},${j})" aria-label="Régler la durée">${mmss(+z.sec || 0)}</button>`, '') : sv('s', `<input type="text" inputmode="numeric" ${st(z.sec)} value="${z.sec ?? ''}" onchange="setIn(${i},${j},'sec',this)" aria-label="Série ${j + 1} : durée en secondes">`, 's'))
      : sv('r', `<input type="text" inputmode="numeric" ${st(z.reps)} value="${z.reps ?? ''}" onchange="setIn(${i},${j},'reps',this)" aria-label="Série ${j + 1} : répétitions${side ? ' par ' + side : ''}">`, it.mv === 'alphabet' ? 'A à Z' : 'reps')
        + (hasKg ? sv('k', `<input type="text" inputmode="decimal" data-kg="${i},${j}" class="kgi" ${st(kgv)} value="${kgv}" placeholder="—" onchange="setIn(${i},${j},'kg',this)" aria-label="Charge en kg : glisse à gauche ou à droite pour régler, appui long pour la molette">`, kgUnit(m)) : '')}
    ${feelTag(i, j)}${hasKg && !timed && !L.tplMode ? `<button class="pc" onclick="plateCalc(+L.items[${i}].sets[${j}].kg||60)" aria-label="Calculer les disques à mettre">${ic('calc')}</button>` : ''}${sub ? `<small class="sd">${sub}</small>` : ''}
    ${L.tplMode ? `<button class="ok" onclick="L.items[${i}].sets.splice(${j},1);renderLive()" aria-label="Retirer la série ${j + 1}">${ic('x')}</button>` : `<button class="ok" onclick="toggleSet(${i},${j})" aria-label="${z.done ? 'Annuler la validation de la série' : 'Valider la série'} ${j + 1}" aria-pressed="${z.done ? 'true' : 'false'}">${timed && !z.done ? ic('play') : ic('check')}<span class="ok-t">${timed ? 'Lancer le chrono' : 'Valider la série'}</span></button>`}</div>`;
}
// Unité affichée sous le chiffre de la charge : un haltère, une kettlebell, ou le total d’une poulie (poids des deux côtés)
function kgUnit(m) {
  const t = (m && m.mat) || '';
  if (/kettlebell/i.test(t) && !/barre/i.test(t)) return 'kg / kettlebell';
  if (/haltère/i.test(t)) return /barre/i.test(t) ? 'kg (1 haltère)' : 'kg / haltère';
  if (/poulie/i.test(t)) return 'kg au total';
  return 'kg';
}
function feelSet(i, j, k) {
  const it = L.items[i], z = it.sets[j], rest = it.sets.filter((q, n) => n > j && !q.done && q.w !== 'E'); z.feel = k; haptic(8);
  const kg = +z.kg || 0, big = BIG.includes(it.mv) || isPoly(mvById(it.mv)), tg = +z.reps || 0; let msg = '';
  if (k === 'f') { if (kg) { const inc = +(roundStep(it.mv, kg + Math.max(loadStep(it.mv, kg), big && kg >= 60 ? 5 : 0)) - kg).toFixed(2); rest.forEach(q => q.kg = kg + inc); msg = `😌 Facile : +${String(inc).replace('.', ',')} kg pour les séries suivantes (${kg + inc} kg).`; } else { rest.forEach(q => q.reps = tg + 2); msg = `😌 Facile : +2 répétitions (${tg + 2}).`; } }
  else if (k === 'd') { const miss = it.target && tg < it.target; if (kg && (miss || rest.length > 1)) { const nk = Math.min(kg - loadStep(it.mv, kg) / 2, roundStep(it.mv, kg * .92)) > 0 ? roundStep(it.mv, Math.min(kg * .92, kg - loadStep(it.mv, kg))) : 0; rest.forEach(q => q.kg = nk); msg = `🥵 À fond : charge baissée à ${nk} kg (-8 %) pour finir les séries proprement.`; } else if (!kg) { rest.forEach(q => q.reps = Math.max(1, tg - 2)); msg = `🥵 À fond : ${Math.max(1, tg - 2)} répétitions pour les séries suivantes.`; } else msg = '🥵 Dernière série : on garde la charge, donne tout !'; it.rest = Math.min(600, (it.rest || 90) + 30); }
  else msg = '💪 Parfait : on garde la même charge.';
  renderLive(); const c = liveCur(); if (c) liveGo(c[0], c[1]); toast(msg, 3500);
}
// ---------- 5. stagnation ----------
function stagnation(mv) {
  const slow = mvSlow(mv), H = []; [...S.sessions].sort((a, b) => a.date.localeCompare(b.date)).forEach(s => { const it = (s.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (!it) return;
    const d = tpKeep(it, slow).filter(tpW), v = Math.max(0, ...d.map(z => +z.kg && +z.reps ? e1rm(+z.kg, +z.reps) : (+z.reps || 0) + (+z.sec || 0))); if (v) H.push([s.date, v]); });
  if (H.length < 5) return null;
  if (stuckOf(mv)) return null; // tout réussi à la même charge : ce n’est pas un plateau, il faut juste augmenter
  const before = Math.max(...H.slice(0, -3).map(x => x[1])), last3 = Math.max(...H.slice(-3).map(x => x[1]));
  return last3 <= before * 1.005 ? { since: H.at(-3)[0], best: Math.round(before * 10) / 10, n: 3 } : null;
}
function stagnationSheet(mv) {
  const m = mvById(mv), st = stagnation(mv), A = altsFor(mv, 2);
  sheet(`<h2>📉 ${esc(m ? m.n : mv)} stagne</h2><p class="mu small">Pas de progrès sur tes 3 dernières séances (meilleur : ${st ? String(st.best).replace('.', ',') : '—'}${st && st.best > 30 ? ' kg de 1RM estimé' : ''}). C’est normal : le corps s’adapte. Trois solutions éprouvées :</p>
    <div class="card"><b>1. Semaine allégée (décharge)</b><div class="mu small" style="margin-top:4px">-10 % de charge et une série de moins pendant 1 semaine, puis reprends : la fatigue accumulée disparaît et la force remonte souvent.</div><button class="btn sm" style="margin-top:8px" onclick="S.deload=S.deload||{};S.deload['${mv}']=today();save();closeSheet();toast('Décharge notée : -10 % sur cet exercice pendant 7 jours')">Appliquer 7 jours</button></div>
    <div class="card"><b>2. Changer de nombre de répétitions</b><div class="mu small" style="margin-top:4px">Si tu fais 8 à 12 répétitions, passe 3 semaines à 5-6 répétitions plus lourdes (ou l’inverse). Un nouveau stimulus relance la progression.</div><button class="btn sm" style="margin-top:8px" onclick="stagFix('${mv}','reps')">Appliquer 3 semaines</button></div>
    <div class="card"><b>3. Une variante pendant 4 semaines</b><div class="mu small" style="margin-top:4px">${A.length ? A.map(x => esc(x.n)).join(' ou ') : 'Une variante proche'} : mêmes muscles, angle différent.</div>${A.length ? `<button class="btn sm" style="margin-top:8px" onclick="stagFix('${mv}','alt')">Remplacer par ${esc(A[0].n)} (4 semaines)</button>` : ''}</div>
    <p class="mu tiny">Vérifie aussi le sommeil, l’alimentation (protéines) et la régularité : ce sont les causes les plus fréquentes.</p>`);
}
function stagnantList() { const seen = new Set(); return S.sessions.filter(s => daysSince(s.date) <= 42).flatMap(s => (s.items || []).map(i => i.mv)).filter(mv => !seen.has(mv) && seen.add(mv)).filter(mv => stagnation(mv)); }
// ---------- 6. raccourcis iPhone (Siri, écran d’accueil) ----------
function shortcutsSheet() {
  const u = a => appUrl() + '?a=' + a, L0 = [['jour', '⚡ Séance du jour'], ['chrono', '⏱️ Chrono de repos'], ['seance', '✍️ Nouvelle séance'], ['bilan', '📊 Mon bilan']];
  sheet(`<h2>📲 Raccourcis iPhone</h2><p class="mu small" style="line-height:1.5">Une appli web ne peut pas créer de vrai widget iPhone : c’est réservé aux applis de l’App Store. Mais ces raccourcis s’en approchent beaucoup.</p>
    <h3 class="sec">Une icône par action sur l’écran d’accueil</h3><ol class="how"><li>Touche un lien ci-dessous : il s’ouvre dans Safari.</li><li>Bouton Partager ⬆️ › « Sur l’écran d’accueil ».</li><li>L’icône lance directement l’action.</li></ol>
    ${L0.map(([a, n]) => `<a class="li" href="${u(a)}" target="_blank" rel="noopener" style="text-decoration:none;color:var(--tx)"><span class="t"><b>${n}</b><small>${esc(u(a))}</small></span>${ic('right')}</a>`).join('')}
    <h3 class="sec">Avec Siri</h3><ol class="how"><li>Ouvre l’appli <b>Raccourcis</b> › « + ».</li><li>Ajoute l’action <b>« Ouvrir les URL »</b> et colle un lien ci-dessus (bouton copier).</li><li>Nomme le raccourci, par ex. « Séance du jour » : dis « Dis Siri, séance du jour ».</li></ol>
    <div class="grid2">${L0.map(([a, n]) => `<button class="btn sm" onclick="navigator.clipboard.writeText('${u(a)}').then(()=>toast('Lien copié'))">📋 ${n.split(' ').slice(1).join(' ')}</button>`).join('')}</div>`);
}
function urlAction() {
  const q = new URLSearchParams(location.search), a = q.get('a'), mn = +q.get('min') || 0; if (!a) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  setTimeout(() => ({ jour: () => dayPlanSheet(mn && [15, 20, 40, 60].includes(mn) ? mn : 0), chrono: () => quickTimer(90), seance: () => createSession(), bilan: () => bilanSheet(), pesee: () => mesStart(), test: () => startTest() })[a]?.(), 300);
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
  if (Math.abs(a.start - t0) > 36 * 36e5 && !await ask('L’activité du fichier ne correspond pas à la date de cette séance. L’associer quand même ?')) return;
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
    <label class="btn sm w" style="margin-top:6px;cursor:pointer">📸 Ou depuis une capture d’écran${capInput(s.id)}</label>
    <p class="mu tiny" style="margin:4px 2px 0;line-height:1.45">Garmin Connect : activité › ⚙️ › Exporter le fichier d’origine. Apple Watch : exporte la séance en .fit avec une appli comme HealthFit ou RunGap (l’export Santé complet est trop lourd). Les calories et l’analyse du repos deviennent plus justes.</p>` : '';
  const H = s.hrd, mx = 220 - (+S.profile.age || 30);
  return `<div class="card" style="margin-top:10px"><b>⌚ Pouls de la montre</b><div class="grid3" style="margin-top:8px"><div class="kpi"><div class="l">Moyen</div><div class="v">${H.avg || '—'}</div></div><div class="kpi"><div class="l">Max</div><div class="v">${H.max || '—'}</div></div><div class="kpi"><div class="l">Kcal</div><div class="v">${H.kcal || '—'}</div></div></div>
    ${H.pts ? `<canvas class="ch" id="hrChart" height="150" style="margin-top:8px"></canvas>` : ''}
    <div class="mu small" style="margin-top:6px;line-height:1.5">Zone moyenne : ${Math.round(H.avg / mx * 100)} % de ta FC max théorique (${mx}).${H.rec != null ? ` Récupération pendant les repos : <b>-${H.rec} bpm en 60 s</b> ${H.rec >= 25 ? '(très bonne : tu pourrais raccourcir un peu les repos si l’objectif est l’endurance ou la perte de poids)' : H.rec >= 15 ? '(correcte)' : '(lente : garde des repos complets, le cardio est à travailler)'}.` : ''}
    ${H.src === 'pouls' ? ' Calories calculées à partir du pouls (formule de Keytel), plus justes qu’une estimation au ressenti.' : ''}</div></div>`;
}
function hrDraw(s) { const c = $('#hrChart'); if (c && s.hrd && s.hrd.pts) multiLine(c, [{ n: 'Pouls', pts: s.hrd.pts.map(([t, v]) => [t * 1000, v]), col: '#f43f5e', nodots: 1, w: 4 }], { h: 380, u: 'bpm', tlab: t => mmss(t / 1000), head: hrHead }); }
const hrHead = ([t, v], on) => [chNum(v, 'bpm'), on ? 'à ' + mmss(t / 1000) : 'en fin de séance', '', ''];
// ---------- 8. photo du mois (face / profil) et superposition ----------
function photoDue() { const ph = (S.body || []).filter(b => b.photo); if (!ph.length) return false; const last = ph.map(b => b.date).sort().at(-1); return daysSince(last) >= 28; }
function photoMonthSheet() {
  S.__pose = S.__pose || {};
  sheet(`<h2>📸 Photo du mois</h2><p class="mu small" style="line-height:1.5">Deux photos, toujours dans les mêmes conditions : même endroit, même lumière, même heure (le matin), même tenue, téléphone à hauteur de poitrine. Elles restent uniquement sur ton téléphone.</p>
    ${['face', 'profil'].map(p => `<label class="btn w" style="margin-top:10px;cursor:pointer">${p === 'face' ? '🧍 Photo de face' : '🚶 Photo de profil'}<input type="file" accept="image/*" capture="user" hidden onchange="photoPose('${p}',this.files[0])"></label><div id="pp_${p}" class="mu small" style="text-align:center"></div>`).join('')}
    <label class="f" style="margin-top:10px">Poids du jour (facultatif)<input class="in" type="number" step="0.1" inputmode="decimal" id="ppW"></label>
    <button class="btn pri w" style="margin-top:12px" onclick="photoMonthSave()">${ic('check')}Enregistrer</button>`);
}
async function photoPose(p, f) { await pickPhoto(f); S.__pose[p] = pendingPhoto; pendingPhoto = null; const e = $('#pp_' + p); if (e && S.__pose[p]) e.innerHTML = `<img src="${URL.createObjectURL(S.__pose[p])}" style="max-height:120px;border-radius:10px;margin-top:6px">`; }
async function photoMonthSave() {
  const P = S.__pose || {}, w = +String(($('#ppW') || {}).value || '').replace(',', '.'); if (!P.face && !P.profil) return toast('Ajoute au moins une photo');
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
    <p class="mu tiny" style="text-align:center">${mode === 'sup' ? 'Glisse : la photo récente apparaît par-dessus l’ancienne. Les changements de silhouette sautent aux yeux.' : 'Glisse le rideau entre avant et après.'}</p>`);
}
// ---------- 9. mode partenaire (à deux sur le même téléphone) ----------
async function duoToggle() {
  if (L.duo) { if (!await ask('Arrêter le mode partenaire ?')) return; L.duo = null; return renderLive(); }
  const known = Object.keys(S.partners || {}), n = prompt(`Prénom du partenaire${known.length ? ' (déjà venus : ' + known.join(', ') + ')' : ''} :`, known[0] || ''); if (!n || !n.trim()) return;
  const name = n.trim().slice(0, 20); L.duo = { name };
  L.items.forEach(it => duoInit(it)); renderLive(); toast(`👥 ${name} s’entraîne avec toi : ses séries s’affichent sous les tiens, pendant ton repos.`, 4000);
}
function duoLast(name, mv) { const P = (S.partners || {})[name]; if (!P) return null; for (const s of [...P.sessions].reverse()) { const it = s.items.find(i => i.mv === mv); if (it) return it.sets; } return null; }
function duoInit(it) { if (!L.duo || it.sets2) return; const last = duoLast(L.duo.name, it.mv); it.sets2 = it.sets.map((z, k) => { const q = last ? (last[k] || last.at(-1)) : z; return z.sec != null ? { sec: q.sec || z.sec } : { reps: q.reps || z.reps, kg: q.kg ?? '' }; }); }
function duoRow(i, j, timed, hasKg) {
  if (!L || !L.duo) return ''; const it = L.items[i]; duoInit(it); const q = it.sets2[j] || (it.sets2[j] = { ...(it.sets2.at(-1) || {}) });
  return `<div class="set duo ${timed || !hasKg ? 't3' : ''} ${q.done ? 'done' : ''}"><span class="n" title="${esc(L.duo.name)}">${esc(L.duo.name[0].toUpperCase())}</span>
    ${timed ? `<input type="number" inputmode="numeric" value="${q.sec ?? ''}" onchange="L.items[${i}].sets2[${j}].sec=+this.value">` : `<input type="number" inputmode="numeric" value="${q.reps ?? ''}" onchange="L.items[${i}].sets2[${j}].reps=+this.value">${hasKg ? `<input type="number" inputmode="decimal" step="0.5" value="${q.kg ?? ''}" placeholder="—" onchange="L.items[${i}].sets2[${j}].kg=this.value===''?'':+this.value">` : ''}`}
    <button class="ok" onclick="duoOk(${i},${j})" aria-label="Valider la série de ${esc(L.duo.name)}">${ic('check')}</button></div>`;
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
async function partDel(i) { const n = Object.keys(S.partners || {})[i]; if (n != null && await ask(`Effacer l’historique de ${n} ?`)) { delete S.partners[n]; save(); render(); } }
// à chaque série validée, chaque saisie (reps, kg, durée) et chaque changement : la séance est enregistrée deux fois
function livePersist() {
  if (!L) return; const txt = JSON.stringify({ ...L, t2: undefined, at: Date.now(), restEnd: rest && rest.end ? rest.end : 0 });
  try { localStorage.setItem(LIVEKEY, txt); } catch (e) {}
  clearTimeout(SV.lt); SV.lt = setTimeout(() => svPut('live', txt).catch(() => {}), 400);
}
function liveSaved() { livePersist(); const b = $('#svPill'); if (!b) return; b.classList.add('on'); clearTimeout(SV.pt); SV.pt = setTimeout(() => b.classList.remove('on'), 1600); }
function liveClear() { try { localStorage.removeItem(LIVEKEY); } catch (e) {} svDel('live').catch(() => {}); }
async function liveResumeCheck() {
  let o = null; try { o = JSON.parse(localStorage.getItem(LIVEKEY)); } catch (e) {}
  if (!o) try { const t = await svGet('live'); if (t) { o = JSON.parse(t); localStorage.setItem(LIVEKEY, t); } } catch (e) {}
  if (o && o.wk && !L && wtOn() && Date.now() - (o.at || 0) < 18 * 36e5) return liveResume(); // suivie avec la montre : on rouvre sans question
  if (o && !L && Date.now() - (o.at || 0) < 18 * 36e5) {
    const n = o.items ? o.items.reduce((a, it) => a + it.sets.filter(z => z.done).length, 0) : (o.blocks || []).filter(b => b.done).length;
    sheet(`<h2>⏯️ Séance en cours retrouvée</h2><p class="mu small">« ${esc(o.nom || SPORTS[o.sport].nom)} » commencée à ${new Date(o.start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${n} ${o.items ? 'série(s) validée(s)' : 'étape(s) faite(s)'}. L’appli a été fermée avant la fin : rien n’est perdu.</p>
      <button class="btn pri w" style="margin-top:10px" onclick="liveResume()">${ic('play')}Reprendre la séance</button>
      ${n ? `<button class="btn w" style="margin-top:8px" onclick="liveResume(1)">${ic('check')}La terminer et l’enregistrer</button>` : ''}
      <button class="btn ghost w" style="margin-top:8px" onclick="ask('Abandonner cette séance ?\\n\\n'+(${n}?'Les ${n} '+(${n}>1?'séries validées seront perdues.':'série validée sera perdue.'):'Rien n’avait été validé.'),{ok:'Abandonner'}).then(o=>{if(o){liveClear();closeSheet();toast('Séance abandonnée')}})">Abandonner</button>`);
    return;
  }
  if (o) liveClear();
  let t = null; try { t = JSON.parse(localStorage.getItem(TESTKEY)); } catch (e) {}
  if (t && !TS && Date.now() - (t.at || 0) < 18 * 36e5 && t.step > 1) {
    sheet(`<h2>🧪 Test en cours retrouvé</h2><p class="mu small">Tu étais à l’étape ${t.step + 1}. Tes résultats déjà notés sont gardés.</p><button class="btn pri w" onclick="testResume()">${ic('play')}Reprendre le test</button><button class="btn ghost w" style="margin-top:8px" onclick="testClear();closeSheet()">Recommencer plus tard</button>`);
  } else if (t) testClear();
  else if (!o) setTimeout(timerCheck, 400);
}
function liveResume(finish) {
  let o = null; try { o = JSON.parse(localStorage.getItem(LIVEKEY)); } catch (e) {} if (!o) return closeSheet();
  closeSheet(); const restEnd = o.restEnd; delete o.at; delete o.restEnd; L = o; pgForSrc(L.src);
  document.body.style.overflow = 'hidden'; renderLive(); clearInterval(liveTick); liveTick = setInterval(() => { const c = $('#liveClock'); if (c) c.textContent = mmss(liveMs() / 1000); }, 1000); awakeOn();
  if (L.wk && !finish) wdRun();
  if (finish) return finishLive();
  if (restEnd > Date.now() + 3000) { const ns = (() => { for (let i = 0; i < L.items.length; i++) for (let j = L.items[i].sets.length - 1; j >= 0; j--) if (L.items[i].sets[j].done) return [i, j]; return null; })(); if (ns) { restStart(Math.round((restEnd - Date.now()) / 1000), ns[0], ns[1]); } }
  toast('⏯️ Séance reprise'); setTimeout(timerCheck, 600);
}
function rmApply(items) {
  (items || []).forEach(it => {
    if (!it.rm) { // séries au RIR sans historique : charge calculée sur le 1RM connu
      if (it.rir == null || it.sug || it.sets.some(z => z.sec != null)) return; const reps = it.target || +it.sets[0].reps || 0, b = workE1m(it, reps); if (!b || !reps) return;
      const kg = Math.max(1, roundStep(it.mv, b / (1 + (reps + it.rir) / 30))); it.sets.forEach(z => { if (z.w !== 'E') z.kg = kg; }); it.sug = { kg, why: `🎯 ${reps} répétitions en gardant ${it.rir} en réserve ≈ ${String(kg).replace('.', ',')} kg (1RM estimé ${Math.round(b)} kg).${barNote(it.mv, kg)}` }; return; }
    const b = workE1m(it, it.target || +it.sets[0].reps || 5);
    if (!b) { const E = estE1(it.mv); if (E.e1) { const kg = Math.max(1, roundStep(it.mv, E.e1 * it.rm)); it.sets.forEach(z => { if (z.w !== 'E') z.kg = kg; }); it.sug = { kg, why: `📊 ${Math.round(it.rm * 100)} % d’un 1RM estimé (${Math.round(E.e1)} kg, d’après ton poids et ton niveau) = ${kgTxt(kg)} kg. Pas encore de record : sois prudent, le test de force affinera.` }; return; }
      it.sug = { why: `📊 ${Math.round(it.rm * 100)} % du 1RM : pas encore de record : fais le test de force (Suivi › Corps) ou choisis une charge où il te reste 2 répétitions` }; return; }
    const kg = Math.max(loadEq(it.mv, 20) === 'bar' ? 20 : 1, roundStep(it.mv, b * it.rm)); it.sets.forEach(z => { if (z.w !== 'E') z.kg = kg; });
    it.sug = { kg, why: `📊 ${Math.round(it.rm * 100)} % de ton 1RM estimé (${Math.round(b)} kg) = ${String(kg).replace('.', ',')} kg` };
  });
  return items;
}
// ===================== v8.0 — Corrections de l’audit : santé partout, saisies fiables, sécurité =====================

// ---------- remplaçant sûr d’un exercice (santé + douleurs du jour) ----------
function safeAlt(mv, zs, same) { // same : seulement un exercice qui travaille les mêmes muscles (sinon rien, plutôt qu’un exercice sans rapport)
  const src = mvById(mv) || {}, bad = m => !m || m.id === mv || m.reh || (same && (m.s !== src.s || (src.cat && m.cat !== src.cat))) || mvRisk(m.id) || (zs && zs.length && (typeof zoneHit === 'function' ? zoneHit(m.id, zs) : mvZones(m.id).some(z => zs.includes(z))));
  const A = (typeof altsFor === 'function' ? altsFor(mv, 60) : []).filter(x => !bad(x)); let c = A.find(x => (x.niv || 1) <= (src.niv || 1)) || A[0]; if (c) return c;
  const pk = src.pk || [];
  c = LIB.filter(m => m.s === src.s && !bad(m) && (m.pk || []).some(k => pk.includes(k))).sort((a, b) => (a.niv || 1) - (b.niv || 1))[0]; if (c) return c;
  if (same) return null;
  return ['shadow', 'climber', 'gainage', 'pontfessier', 'pompe', 'chatvache'].map(mvById).find(m => !bad(m)) || null;
}
const PHW = { k: '', m: new Map() };
/* Résultat gardé tant que la santé, la douleur, la reprise ou le profil ne changent pas (la liste des programmes l’appelle des centaines de fois) */
function progHealthWhy(p) {
  const k = JSON.stringify([S.health, S.pain, S.reprise, S.profile, today()]); if (PHW.k !== k) { PHW.k = k; PHW.m = new Map(); }
  if (!PHW.m.has(p)) PHW.m.set(p, progHealthCalc(p));
  return PHW.m.get(p);
}
function progHealthCalc(p) {
  if (p.reh || ((!S.health || !S.health.done) && !careOn())) return null;
  const low = careLow(), S0 = p.seances && p.seances.length ? p.seances : p.weeks ? p.weeks[0] || [] : [];
  const impact = S0.filter(s => ['course', 'hiit'].includes(s.sport) && !s.items && (!s.blocks || IMPACT_RE.test(JSON.stringify(s.blocks))) || (s.sport === 'course')).length;
  if (impactWhy() && impact / Math.max(1, S0.length) >= .3) return `course et sauts déconseillés pour l’instant (${low.length ? low.map(z => H_ZONES()[z].toLowerCase().replace('achille', 'Achille')).join(', ') : 'mode reprise'})`;
  const items = S0.flatMap(s => s.items || []); if (items.length) { const lost = items.filter(it => mvRisk(it.mv) && !safeAlt(it.mv)).length; if (lost / items.length > .25) return 'trop d’exercices à retirer pour te protéger'; }
  if (((S.health || {}).conds || {}).enceinte && (p.niv >= 2 || ['force', 'poids'].includes(p.obj))) return 'grossesse : demande d’abord l’accord de ta sage-femme ou de ton médecin';
  if (typeof medHigh === 'function' && medHigh() && p.niv >= 3) return 'programme très intense : demande d’abord l’avis de ton médecin';
  return null;
}
function editSession(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; ED = JSON.parse(JSON.stringify(s)); edRender();
}
function edRender() {
  const s = ED, sp = SPORTS[s.sport] || SPORTS.autre, sc = $('#sheetBg .sheet') ? $('#sheetBg .sheet').scrollTop : 0;
  sheet(`<h2>✏️ Modifier la séance</h2>
    <div class="grid2"><label class="f">Date<input class="in" type="date" max="${today()}" value="${s.date}" onchange="ED.date=this.value"></label><label class="f">Sport<select class="in" onchange="ED.sport=this.value;edRender()">${Object.entries(SPORTS).map(([k, v]) => `<option value="${k}" ${k === s.sport ? 'selected' : ''}>${v.ic} ${v.nom}</option>`).join('')}</select></label></div>
    <label class="f">Nom<input class="in" value="${esc(s.nom || '')}" maxlength="80" onchange="ED.nom=this.value"></label>
    <div class="grid3"><label class="f">Durée (min)<input class="in" inputmode="numeric" value="${s.dur || ''}" onchange="ED.dur=edNum(this.value)"></label><label class="f">Effort /10<input class="in" inputmode="numeric" value="${s.rpe || ''}" onchange="ED.rpe=edNum(this.value)"></label>${sp.dist ? `<label class="f">Distance (${sp.dist})<input class="in" inputmode="decimal" value="${s.dist != null ? String(s.dist).replace('.', ',') : ''}" onchange="ED.dist=edNum(this.value)"></label>` : '<span></span>'}</div>
    ${sp.deniv ? `<label class="f">Dénivelé + (m)<input class="in" inputmode="numeric" value="${s.deniv || ''}" onchange="ED.deniv=edNum(this.value)"></label>` : ''}
    ${(s.items || []).map((it, i) => { const timed = it.sets.some(z => z.sec != null); return `<div class="card" style="padding:10px 12px;margin-top:10px"><div class="row" style="justify-content:space-between"><b>${esc(it.n || mvName(it))}</b><button class="btn sm ghost" onclick="ED.items.splice(${i},1);edRender()" aria-label="Retirer l’exercice">🗑️</button></div>
      ${it.sets.map((z, j) => `<div class="row ed-set"><span class="mu small" style="width:22px">${j + 1}</span>${timed ? `<input class="in" inputmode="numeric" value="${z.sec ?? ''}" onchange="ED.items[${i}].sets[${j}].sec=edNum(this.value)" aria-label="Secondes"><span class="mu small">s</span>` : `<input class="in" inputmode="numeric" value="${z.reps ?? ''}" onchange="ED.items[${i}].sets[${j}].reps=edNum(this.value)" aria-label="Répétitions"><span class="mu small">rép.</span><input class="in" inputmode="decimal" value="${z.kg === '' || z.kg == null ? '' : String(z.kg).replace('.', ',')}" onchange="ED.items[${i}].sets[${j}].kg=edNum(this.value)" aria-label="Kilos"><span class="mu small">kg</span>`}<button class="btn sm ghost" onclick="ED.items[${i}].sets.splice(${j},1);edRender()" aria-label="Supprimer la série">✕</button></div>${edCardRow(it, i, j)}`).join('')}
      <button class="btn sm ghost" onclick="const L2=ED.items[${i}].sets,l=L2.at(-1)||{reps:10};L2.push({...l,done:true,pr:false});edRender()">＋ Série</button></div>`; }).join('')}
    <div class="row" style="gap:8px;margin-top:10px"><input class="in" id="edAdd" list="edMv" placeholder="Ajouter un exercice…" style="margin:0"><datalist id="edMv">${LIB.slice(0, 1200).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist><button class="btn" onclick="edAddMv()">Ajouter</button></div>
    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn sm ghost" onclick="edAddAbs()">＋ 🔥 Abdos en 8 min (niveau 1)</button>${(S.templates || []).filter(t => t.items && t.items.length).length ? `<select class="in" style="margin:0;flex:1;min-width:150px" onchange="edAddTpl(this.value);this.value=''"><option value="">＋ Ajouter une séance type…</option>${S.templates.filter(t => t.items && t.items.length).map(t => `<option value="${t.id}">${esc(t.nom)}</option>`).join('')}</select>` : ''}</div>
    ${edCardioHtml(s)}
    <label class="f">Notes<textarea class="in" rows="2" onchange="ED.notes=this.value">${esc(s.notes || '')}</textarea></label>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="ED=null;closeSheet()">Annuler</button><button class="btn pri" onclick="edSave()">${ic('check')}Enregistrer</button></div>`);
  const sh = $('#sheetBg .sheet'); if (sh) sh.scrollTop = sc;
}
async function edAddAbs() {
  ED.items = ED.items || []; if (ED.items.some(it => it.n === ABS8[0].n) && !await ask('Les abdos en 8 minutes sont déjà dans cette séance. Les ajouter encore ?')) return;
  ABS8.forEach(x => ED.items.push({ mv: x.mv, n: x.n, rest: x.rest || 0, sets: [{ reps: 30, done: true }] }));
  if (!ED.dur || ED.dur < 8) ED.dur = (+ED.dur || 0) + 8; toast('🔥 8 exercices ajoutés (30 reps) : ajuste si besoin'); edRender();
}
function edAddTpl(id) { const t = S.templates.find(x => x.id === id); if (!t) return; ED.items = ED.items || []; t.items.forEach(it => ED.items.push({ mv: it.mv, n: it.n, rest: it.rest || 90, sets: (it.sets || []).map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, done: true })) })); toast('Séance type ajoutée'); edRender(); }
function edCardRow(it, i, j) {
  const u = CARD_U[it.mv]; if (!u) return ''; const z = it.sets[j], f = (k, lab) => `<label class="f" style="margin:0;flex:1;font-size:11px">${lab}<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${z[k] ?? ''}" onchange="ED.items[${i}].sets[${j}].${k}=edNum(this.value)"></label>`;
  return `<div class="row" style="gap:6px;margin:0 0 6px 30px">${f('cnt', u.c)}${f('spm', u.r)}${u.m ? f('m', 'Mètres') : ''}</div>`;
}
function edCardioHtml(s) {
  const u = SPORT_CU[s.sport]; if (!u) return ''; const c = s.cardio || [];
  return `<div class="card" style="padding:10px 12px;margin-top:10px"><b>⏳ Rythme et ${esc(u.w)}</b>${c.map((x, q) => `<div class="row" style="gap:6px;margin-top:6px;align-items:flex-end">
    <label class="f" style="margin:0;flex:1;font-size:11px">Répét.<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${x.k ?? 1}" onchange="ED.cardio[${q}].k=edNum(this.value)"></label>
    <label class="f" style="margin:0;flex:1;font-size:11px">Durée (min)<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="decimal" value="${x.w ? String(+(x.w / 60).toFixed(2)).replace('.', ',') : ''}" onchange="ED.cardio[${q}].w=Math.round(edNum(this.value)*60)||0"></label>
    <label class="f" style="margin:0;flex:1;font-size:11px">${esc(u.c)}<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${x.cnt ?? ''}" onchange="ED.cardio[${q}].cnt=edNum(this.value)"></label>
    <label class="f" style="margin:0;flex:1;font-size:11px">Rythme/min<input class="in" style="margin:2px 0 0;padding:6px 8px" inputmode="numeric" value="${x.spm ?? ''}" onchange="ED.cardio[${q}].spm=edNum(this.value)"></label>
    <button class="btn sm ghost" onclick="ED.cardio.splice(${q},1);edRender()">✕</button></div>`).join('')}
    <button class="btn sm ghost" style="margin-top:6px" onclick="ED.cardio=ED.cardio||[];ED.cardio.push({k:1,w:(+ED.dur||20)*60,r:0,spm:null,cnt:null});edRender()">＋ Ajouter rythme / ${esc(u.w)}</button></div>`;
}
function edAddMv() { const v = ($('#edAdd').value || '').trim(); if (!v) return; const m = LIB.find(x => x.n === v) || mvById(matchMv(v)); if (!m) return toast('Exercice introuvable'); ED.items = ED.items || []; ED.items.push({ mv: m.id, rest: 90, sets: [{ reps: 10, kg: '', done: true }] }); edRender(); }
function edSave() {
  const s = ED, bad = m => { toast(m); return false; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date || '') || s.date > today()) return bad('Date invalide');
  if (s.dur !== '' && s.dur != null && !(s.dur >= 1 && s.dur <= 900)) return bad('Durée entre 1 et 900 min');
  if (s.rpe !== '' && s.rpe != null && !(s.rpe >= 1 && s.rpe <= 10)) return bad('Effort entre 1 et 10');
  if (s.dist !== '' && s.dist != null && !(s.dist >= 0 && s.dist <= (SPORTS[s.sport].dist === 'm' ? 100000 : 1000))) return bad('Distance invalide');
  for (const it of s.items || []) { const timed = it.sets.some(z => z.sec != null); for (const z of it.sets) {
    if (timed && z.sec !== '' && z.sec != null && !(z.sec >= 1 && z.sec <= 3600)) return bad('Durée de série entre 1 s et 1 h');
    if (!timed && !(z.reps === '' || z.reps == null || (z.reps >= 0 && z.reps <= 500))) return bad('Répétitions entre 0 et 500');
    if (z.kg !== '' && z.kg != null && !(z.kg >= 0 && z.kg <= 500)) return bad('Charge entre 0 et 500 kg');
    if (!timed && typeof z.reps === 'number') z.reps = Math.round(z.reps); z.done = true; z.pr = false;
  } }
  if (s.items) s.items = s.items.filter(it => it.sets.length);
  for (const it of s.items || []) for (const z of it.sets) ['cnt', 'spm', 'm'].forEach(k => { if (z[k] === '' || z[k] == null || !(z[k] >= 0 && z[k] <= 50000)) delete z[k]; else z[k] = Math.round(z[k]); });
  if (s.cardio) s.cardio = s.cardio.filter(x => x.w > 0).map(x => ({ ...x, k: Math.max(1, Math.round(+x.k || 1)), cnt: x.cnt >= 0 && x.cnt <= 50000 && x.cnt !== '' ? Math.round(x.cnt) : null, spm: x.spm > 0 && x.spm <= 250 ? Math.round(x.spm) : null }));
  s.nom = String(s.nom || '').slice(0, 80); s.edited = today();
  const i = S.sessions.findIndex(x => x.id === s.id); if (i < 0) return; S.sessions[i] = s; S.sessions.sort((a, b) => a.date.localeCompare(b.date)); ED = null; save();
  try { syncSoon(); closeSheet(); render(); toast('✅ Séance modifiée'); setTimeout(() => openSession(s.id), 250); } catch (e) {} return true;
}
// ---------- Vrais cycles semaine par semaine (5/3/1, powerbuilding, PPL) ----------
// Chaque semaine a ses propres % et volumes ; les clés `semaine-séance` restent celles d’avant (progression conservée).
function cycleBuild(p, wk) {
  if (!p || p.weeks || !p.seances) return;
  p.weeks = Array.from({ length: p.sem }, (_, w) => p.seances.map((s0, i) => {
    const s = JSON.parse(JSON.stringify(s0)), lab = wk(w, s); return { ...s, nom: `Sem. ${w + 1} · ${s0.nom}${lab ? ' · ' + lab : ''}`, key: `${w}-${i}`, week: w + 1 };
  }));
}
function cyclesInstall() {
  const P = id => PROGRAMS.find(p => p.id === id);
  // 5/3/1 : vague de 4 semaines (5s, 3s, 5/3/1, décharge) ; max d’entraînement +2,5 % par cycle
  cycleBuild(P('p531'), (w, s) => {
    const ph = w % 4, cyc = Math.floor(w / 4), up = 1 + .025 * cyc, main = s.items[0], bbb = s.items[1];
    if (ph === 3) { main.sets = 3; main.reps = 5; main.rm = +(.54 * up).toFixed(3); delete main.amrap; bbb.sets = 3; bbb.reps = 5; bbb.rm = .4; s.items.slice(2).forEach(deload); return 'décharge'; }
    main.reps = [5, 3, 3][ph]; main.rm = +([.765, .81, .855][ph] * up).toFixed(3); main.amrap = 1; bbb.rm = +(.45 * up).toFixed(3);
    return ['3 × 5+', '3 × 3+', '5/3/1+'][ph];
  });
  // Powerbuilding : lourd ondulé 3 semaines puis décharge ; le lourd monte de 2,5 % par bloc
  cycleBuild(P('powerb'), (w, s) => {
    const ph = w % 4, blk = Math.floor(w / 4), up = 1 + .025 * blk;
    if (ph === 3) { s.items.forEach(deload); return 'décharge'; }
    s.items.forEach(it => { if (it.rm) { it.rm = +(it.rm * [.96, 1, 1.03][ph] * up).toFixed(3); it.reps = Math.max(2, it.reps + [1, 0, -1][ph]); } });
    return ['accumulation', 'intensification', 'pic'][ph];
  });
  // PPL : double progression, +1 série sur le premier exercice en semaines 2-3 et 6-7, décharge en 4 et 8
  cycleBuild(P('ppl6'), (w, s) => {
    if (w % 4 === 3) { s.items.forEach(deload); return 'décharge'; }
    if (w % 4 >= 1) s.items[0].sets += 1; return '';
  });
}
function penDone(g) { return !!(S.penDone || {})[penKey(g)]; }
function penMark(gid) { const g = S.goals.find(x => x.id === gid); if (!g) return; S.penDone = S.penDone || {}; S.penDone[penKey(g)] = today(); Object.keys(S.penDone).forEach(k => { if (k.split('|')[1] < ymd(weekStats(-8).a)) delete S.penDone[k]; }); }
function penTag(s) { if (PEN_GO && PEN_GO_T && Date.now() - PEN_GO_T > 6 * 3600e3) PEN_GO = null; /* valable 6 h */ if (!PEN_GO || !s || s.pen) return; s.pen = PEN_GO; penMark(PEN_GO); PEN_GO = null; setTimeout(() => toast('✅ Pénalité faite, bravo !'), 900); }
function penItems(g) {
  const p = PEN.find(x => x.t.toLowerCase() === String(g.penalite || '').trim().toLowerCase());
  if (p && p.items) return p.items.filter(([id]) => mvById(id)).map(([mv, sets, reps, sec]) => ({ mv, rest: 60, sets: Array.from({ length: sets }, () => sec ? { sec } : { reps, kg: '' }) }));
  if (p) return null;
  try { const s = parseLog(g.penalite || ''); if (s && s.items && s.items.length) return s.items.map(it => ({ ...it, rest: 60, sets: it.sets.map(z => z.sec ? { sec: z.sec } : { reps: z.reps, kg: z.kg || '' }) })); } catch (e) {}
  return null;
}
function penSheet(gid) {
  const g = S.goals.find(x => x.id === gid); if (!g) return; const items = penItems(g), p = PEN.find(x => x.t.toLowerCase() === String(g.penalite || '').toLowerCase());
  sheet(`<h2>💪 Ma pénalité</h2><p class="small">Objectif manqué la semaine dernière : <b>${esc(g.titre)}</b><br>Pénalité : <b style="color:#fda4af">${esc(g.penalite || '—')}</b></p>
    <p class="mu small">Elle ne compte pas dans l’objectif de cette semaine : c’est en plus.</p>
    ${items ? `<button class="btn pri w" onclick="penLive('${g.id}')">▶️ Lancer la pénalité</button>`
      : p && p.run ? `<button class="btn pri w" onclick="PEN_GO='${g.id}';PEN_GO_T=Date.now();closeSheet();try{gpsStart('course')}catch(e){logForm('course')}">▶️ Lancer la course (GPS)</button><button class="btn w" style="margin-top:8px" onclick="PEN_GO='${g.id}';PEN_GO_T=Date.now();closeSheet();logForm('course')">✍️ Je l’ai faite, je la note</button>`
      : `<button class="btn pri w" onclick="PEN_GO='${g.id}';PEN_GO_T=Date.now();closeSheet();plusMenu()">▶️ Faire ma séance bonus</button><p class="mu tiny" style="margin:6px 2px 0">La prochaine séance que tu lances ou enregistre comptera comme pénalité.</p>`}
    <button class="btn w" style="margin-top:8px" onclick="penMark('${g.id}');save();closeSheet();render();toast('✅ Pénalité validée')">✓ Déjà faite autrement</button>
    <button class="btn ghost w" style="margin-top:6px" onclick="PEN_GO=null;closeSheet()">Plus tard</button>`);
}
function penLive(gid) { const g = S.goals.find(x => x.id === gid); if (!g) return; PEN_GO = gid; PEN_GO_T = Date.now(); closeSheet(); startLive({ sport: 'muscu', nom: 'Pénalité : ' + String(g.penalite).slice(0, 60), items: penItems(g) }); }
function penMissed() { if (careSlow() || goalOn(ymdAdd(ymd(monday(new Date())), -1)) < (+S.profile.jours || 3)) return []; /* v26.0 : ni pénalité ni reproche pendant une reprise ou une douleur */ const a = weekStats(-1).a; return S.sessions.some(x => parseD(x.date) < a) ? S.goals.filter(g => goalProgress(g, -1).p < 1) : []; }
function penCard(missed) {
  if (!missed.length) return '';
  return `<div class="card" style="border-color:rgba(244,63,94,.4)"><b>⚠️ Semaine dernière : objectif manqué</b>${missed.map(g => `<div class="row" style="justify-content:space-between;gap:8px;margin-top:8px"><span class="small" style="flex:1">${esc(g.titre)} → <b style="color:#fda4af">${esc(g.penalite || '—')}</b></span>${penDone(g) ? '<span class="pill ok">✅ Faite</span>' : `<button class="btn sm pri" onclick="penSheet('${g.id}')">💪 Faire ma pénalité</button>`}</div>`).join('')}</div>`;
}
function penChips(cur) { return `<div class="chips" style="margin-top:6px">${PEN.map(p => `<button type="button" class="chip ${cur === p.t ? 'on' : ''}" onclick="$('#gP').value='${p.t}';[...this.parentNode.children].forEach(c=>c.classList.remove('on'));this.classList.add('on')">${p.ic} ${p.t}</button>`).join('')}</div>`; }
// ---------- iOS 26 : la barre du bas « remonte » au milieu de l’écran en défilant ----------
// Bug connu de WebKit (iOS 26) : après le clavier ou quand la barre de Safari se replie, les éléments
// « position: fixed; bottom » sont placés par rapport à un mauvais repère. On recale la barre sur la
// zone réellement visible (visualViewport) et on la cache pendant que le clavier est ouvert.
function navFix() {
  const v = window.visualViewport, n = document.getElementById('nav'); if (!v || !n) return;
  if (wideNav()) { n.style.transform = ''; n.classList.remove('kb'); return; } const kb = window.innerHeight - v.height > 150;
  n.classList.toggle('kb', kb);
  const d = kb ? 0 : Math.round(v.offsetTop + v.height - window.innerHeight);
  n.style.transform = d ? `translateY(${d}px)` : '';
}
// couleur du grand bloc : celle du thème, à peine éclaircie (encre foncée) ou foncée (encre blanche) si elle n’atteint pas 4,5:1 (rouge, violet)
function heroBg(ac, blk) { return ['#dc3b32', '#8b5cf6'].includes(ac) ? '#' + [1, 3, 5].map(i => Math.round(parseInt(ac.slice(i, i + 2), 16) * .95 + (blk ? 255 * .05 : 0)).toString(16).padStart(2, '0')).join('') : ac; }
function themeApply(k) {
  const t = THEMES[k] || THEMES.vert, r = document.documentElement && document.documentElement.style;
  BG.r = t.bg; BG.g = t.ac2; /* bannières et écran « Au combat ! » suivent la couleur */ if (!r || !r.setProperty) return;
  [['--ac', t.ac], ['--ac2', t.ac2], ['--ac3', t.ac3], ['--onac', t.on], ['--acR', rgbOf(t.ac)], ['--ac2R', rgbOf(t.ac2)], ['--grad', `linear-gradient(135deg,${t.ac},${t.g2})`]].forEach(([n, v]) => r.setProperty(n, v));
  // v20.2 : sur fond sombre, une couleur trop foncée (rouge, orange) passe à sa variante claire pour les textes (contraste ≥ 4,5:1)
  // v23.0 : --ink = encre la plus lisible sur un grand bloc plein de la couleur choisie ; --inkB = texte d’un bouton rempli de cette encre
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, okD = h => (lum(h) + .05) / (lum('#183e3b') + .05) >= 4.5, blk = (lum(t.ac) + .05) / .056 >= 1.05 / (lum(t.ac) + .05);
  const hb = heroBg(t.ac, blk); r.setProperty('--hb', hb); r.setProperty('--ink', blk ? '#03140a' : '#ffffff'); r.setProperty('--inkB', blk ? '#ffffff' : hb);
  // v25.7 : bouton du bloc en verre = la couleur choisie, foncée juste assez pour un texte blanc (4,6:1)
  const mul = f => '#' + [1, 3, 5].map(i => Math.round(parseInt(t.ac.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join(''); let f = 1; while (f > .2 && 1.05 / (lum(mul(f)) + .05) < 4.6) f -= .02; r.setProperty('--go1', mul(f)); r.setProperty('--go2', mul(f * .8));
  // v36.7 : carte du jour, pleine et profonde (texte blanc ≥ 6,5:1), bouton clair à encre foncée
  const mx = [1, 3, 5].map(i => parseInt(t.ac.slice(i, i + 2), 16) * .7 + parseInt(t.g2.slice(i, i + 2), 16) * .3), dk = f => '#' + mx.map(v => Math.round(v * f).toString(16).padStart(2, '0')).join(''); let u = 1; while (u > .1 && 1.05 / (lum(dk(u)) + .05) < 6.5) u -= .02;
  [['--jr1', dk(u)], ['--jr2', dk(u * .6)], ['--jrG', dk(Math.min(1, u * 1.5))], ['--jrB', t.ac3], ['--jrK', dk(.16)]].forEach(([n, v]) => r.setProperty(n, v));
  r.setProperty('--acTd', okD(t.ac) ? t.ac : t.ac2);
}
function themeSet(k) { S.theme = k; save(); themeApply(k); haptic(10); render(); toast('🎨 Couleur : ' + THEMES[k].nom); }
function themeCard() {
  const cur = S.theme || 'vert', lk = lookOf();
  const looks = [['verre', '🫧 Verre'], ['clair', '☀️ Clair'], ['sombre', '🌙 Sombre']];
  return `<div class="card"><b>🎨 Apparence</b><span class="mu small" style="display:block;margin:2px 0 10px">${lk === 'verre' ? 'Dégradé menthe et pêche, cartes en verre' : 'Boutons, logo, graphiques et bannières'}</span>
    <div class="seg" style="margin:0 0 12px">${looks.map(([k, l]) => `<button class="${lk === k ? 'on' : ''}" onclick="lookSet('${k}')" aria-pressed="${lk === k}">${l}</button>`).join('')}</div>
    ${lk === 'verre' ? `<label class="row" style="justify-content:space-between;gap:12px"><span><b>Effet de flou</b><small class="mu" style="display:block">À couper si l’appli rame sur un vieux téléphone</small></span><input type="checkbox" ${S.noBlur ? '' : 'checked'} onchange="S.noBlur=!this.checked;save();lightApply()" style="width:22px;height:22px"></label>` :
    `<div class="theme-grid">${Object.entries(THEMES).map(([k, t]) => `<button class="theme-sw ${k === cur ? 'on' : ''}" onclick="themeSet('${k}')" aria-label="Couleur ${t.nom}" aria-pressed="${k === cur}"><i style="background:linear-gradient(135deg,${t.ac},${t.g2})"></i><span>${t.nom}</span></button>`).join('')}</div>`}</div>`;
}
// petit casque (en-tête, accueil) qui suit la couleur choisie
function helmIcon(sz) { return `<svg class="helm-ic" width="${sz}" height="${sz}" viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" rx="44" fill="#F5F2EC"/><g transform="translate(100 103) scale(.8) translate(-100 -100)"><path d="M100 4 L106.5 11.5 L100 19 L93.5 11.5 Z" fill="#0D0F10"/><path d="M100 20 L104 34 L96 34 Z" fill="#0D0F10"/><path d="M100 30 C108 44 158 56 149 98 L51 98 C42 56 92 44 100 30 Z" fill="#0D0F10"/><path d="M100 36 C106 58 124 72 126 98 L118 98 C116 76 103 62 99 40 Z" fill="#F5F2EC"/><rect x="44" y="102" width="112" height="15" rx="2" fill="#0D0F10"/><path d="M62 105.5 L66 109.5 L62 113.5 L58 109.5 Z" fill="#F5F2EC"/><path d="M81 105.5 L85 109.5 L81 113.5 L77 109.5 Z" fill="#F5F2EC"/><path d="M100 105.5 L104 109.5 L100 113.5 L96 109.5 Z" fill="#F5F2EC"/><path d="M119 105.5 L123 109.5 L119 113.5 L115 109.5 Z" fill="#F5F2EC"/><path d="M138 105.5 L142 109.5 L138 113.5 L134 109.5 Z" fill="#F5F2EC"/><path d="M43 121 L157 121 L168 166 L148 189 L100 194 L52 189 L32 166 Z" fill="#0D0F10"/><path d="M60 124 L96 134 L104 134 L140 124 L134 143 L111 145 L110 197 L90 197 L89 145 L66 143 Z" fill="#F5F2EC"/><path d="M95.5 119 L104.5 119 L104.5 160 L100 168 L95.5 160 Z" fill="#0D0F10"/><path d="M49 150 L36 166 M151 150 L164 166" stroke="#F5F2EC" stroke-width="3.2" stroke-linecap="square"/></g></svg>`; } // logo noir et blanc, style spartiate (v14.9)
// ---------- Mode clair (soleil, extérieur) ----------
// apparence : « sombre » (par défaut depuis v15.5), « verre », « clair » (soleil) ou « sombre ». S.light est gardé pour les anciennes sauvegardes.
// v15.5 : retour au thème sombre par défaut (une seule fois : un choix fait ensuite dans le profil est respecté)
function lookOf() { if (!S.lk155) { if (!S.look || S.look === 'verre') { S.look = 'sombre'; S.light = false; } S.lk155 = 1; } return S.look; }
function lightApply() {
  try {
    const lk = lookOf(), b = document.body; b.classList.toggle('light', lk !== 'sombre'); b.classList.toggle('verre', lk === 'verre'); b.classList.toggle('noblur', !!S.noBlur); if (FD.ok) fdSync(true);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', lk === 'verre' ? '#E2E6DA' : lk === 'clair' ? '#f4f6fa' : '#070b14');
  } catch (e) {}
}
function lookSet(k) { S.look = k; S.light = k !== 'sombre'; save(); lightApply(); haptic(10); render(); toast(k === 'verre' ? '🫧 Style verre' : k === 'clair' ? '☀️ Mode clair' : '🌙 Mode sombre'); }
function lightSet(v) { lookSet(v ? 'clair' : 'sombre'); }
// ---------- Effort de fin de séance : 10 boutons au lieu du curseur ----------
// v19.2 : effort jamais pré-rempli — tant que rien n'est touché, il n'est pas enregistré (la charge utilise alors la valeur neutre de rpeOf)
// v22.3 : un seul contrôle (les 10 boutons) ; la valeur est gardée dans un champ caché, « à noter » tant que rien n’est touché
function rpeField(id, label = 'Ressenti de l’effort', v = 0, hint = 'Facultatif : laisse vide si tu ne sais pas.') { return `<div class="rpe-l">${label} : <b id="${id}v">${v ? v + '/10' : 'à noter'}</b></div><input type="hidden" id="${id}" value="${v || 5}"${v ? ' data-set="1"' : ''}>${rpeBtns(id, v)}<div class="mu tiny">${hint}</div>`; }
function rpeGet(id) { const r = $('#' + id); return r && r.dataset.set ? +r.value : undefined; }
function rpeSet(id, n, b) { const r = $('#' + id), t = $('#' + id + 'v'); if (r) { r.value = n; r.dataset.set = 1; } if (t) t.textContent = n + '/10'; [...b.parentNode.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (id === 'fiR') fiKcal(); }
function rpeBtns(id, v = 7) {
  return `<div class="rpe-row" role="group" aria-label="Effort de 1 à 10">${Array.from({ length: 10 }, (_, i) => `<button type="button" class="rpe-b ${i + 1 === v ? 'on' : ''}" aria-pressed="${i + 1 === v}" onclick="rpeSet('${id}',${i + 1},this)">${i + 1}</button>`).join('')}</div><div class="row mu tiny" style="justify-content:space-between;margin-top:4px"><span>très facile</span><span>maximum</span></div>`;
}
function bodyNum(k, raw) { // → { v } ou { err }
  const s = String(raw == null ? '' : raw).trim().replace(',', '.'); if (s === '') return { v: '' };
  const v = +s, L = BODY_LIM[k]; if (!isFinite(v)) return { err: `${L ? L[3] : 'Valeur'} n’est pas un nombre` };
  if (L && (v < L[0] || v > L[1])) return { err: `${L[3]} doit être entre ${L[0]} et ${L[1]} ${L[2]}` };
  return { v: Math.round(v * 10) / 10 };
}
function bodyCheck(taille, poids) { // cohérence taille / poids (IMC entre 12 et 70)
  if (!taille || !poids) return ''; const imc = poids / Math.pow(taille / 100, 2);
  return imc < 12 || imc > 70 ? `Taille ${taille} cm et poids ${poids} kg ne vont pas ensemble : vérifie les deux valeurs.` : '';
}
async function bodyJump(poids, date) { // variation énorme par rapport à la dernière pesée → confirmation
  const prev = (S.body || []).filter(b => b.poids && b.date <= (date || today())).sort((a, b) => a.date.localeCompare(b.date)).at(-1); if (!prev || !poids) return true;
  const days = Math.max(1, (parseD(date || today()) - parseD(prev.date)) / 864e5), d = Math.abs(poids - prev.poids) / prev.poids;
  return d < .08 + days * .004 || await ask(`${poids} kg alors que tu pesais ${frDec(prev.poids)} kg le ${fmtDate(prev.date, { day: 'numeric', month: 'long' })}. C’est bien ça ?`);
}
// ---------- Installer l’appli sur l’écran d’accueil, au bon moment ----------
function installNeeded() { try { return !STANDALONE() && /^https?:$/.test(location.protocol); } catch (e) { return false; } }
// iPhone : l’appli installée a sa propre mémoire (séparée de Safari) → on propose d’installer AVANT de remplir le profil
function installHintOnb() {
  if (!IOS || !installNeeded() || S.instSkip || S.installAsked) return '';
  return `<div class="card inst-hint"><div class="row" style="gap:12px;align-items:flex-start"><span style="font-size:26px">📲</span><div style="flex:1"><b>Installe d’abord Bogatyr sur ton écran d’accueil</b>
    <div class="small" style="margin-top:4px">Sur iPhone, l’appli installée garde ses propres données : installe-la maintenant, puis remplis ton profil depuis l’icône.</div>
    <ol class="how small" style="margin:8px 0 0"><li>Bouton Partager ⬆️ de Safari</li><li>« Sur l’écran d’accueil » › Ajouter</li><li>Ouvre Bogatyr depuis la nouvelle icône</li></ol></div></div>
    <button class="btn sm ghost w" style="margin-top:8px" onclick="S.instSkip=1;save();onboardRender()">Continuer dans Safari</button></div>`;
}
// Android / ordinateur : la mémoire est partagée → on propose juste après le profil
function installNudge() {
  if (!installNeeded() || S.instAsked || S.installAsked) return; S.instAsked = today(); S.installAsked = 1; save();
  sheet(`<h2>📲 Mets Bogatyr sur ton écran d’accueil</h2><p class="small">Ton profil est prêt. Installée, l’appli s’ouvre en plein écran, marche hors connexion et protège mieux tes données.</p>
    ${IOS ? `<ol class="how"><li>Touche le bouton Partager ⬆️ de Safari.</li><li>Choisis « Sur l’écran d’accueil » puis « Ajouter ».</li></ol><p class="mu small">⚠️ Sur iPhone, l’icône repart avec une mémoire vide : refais le profil dedans (2 min), ou fais d’abord « Tout sauvegarder » puis « Restaurer » dans l’icône.</p>`
      : INSTALL_EVT ? `<button class="btn pri w" onclick="closeSheet();installApp()">📲 Installer maintenant</button>` : `<ol class="how"><li>Menu ⋮ du navigateur.</li><li>« Installer l’application » ou « Ajouter à l’écran d’accueil ».</li></ol>`}
    <button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Plus tard</button>`);
}
async function bkKey(pw, salt, it) {
  const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function bkSeal(obj, pw) { const salt = crypto.getRandomValues(new Uint8Array(16)), it = 310000; return { _enc: 'bogatyr-1', app: 'Bogatyr', it, s: b64e(salt), d: b64e(await seal(obj, await bkKey(pw, salt, it))) }; }
async function bkOpen(f, pw) { return unseal(b64d(f.d), await bkKey(pw, b64d(f.s), +f.it || 310000)); }
// liens qui ont une clé secrète sur ce téléphone (absents d’un fichier sans mot de passe)
const bkLinks = () => [S.social && S.social.key && 'ton profil d’amis', S.myCoach && S.myCoach.k && 'le lien avec ton coach', S.coach && S.coach.space && 'ton espace coach', S.strava && S.strava.k && 'Strava'].filter(Boolean);
function bkChoose() {
  sheet(`<h2>💾 Tout sauvegarder</h2><p class="mu small">Un seul fichier avec tout : séances, programmes, tests, pesées, photos, tracés GPS, réglages.</p>
    <label class="f">Mot de passe (facultatif, conseillé)<input class="in" id="bkP" type="password" autocomplete="new-password" placeholder="8 caractères minimum"></label>
    <label class="f">Confirmer le mot de passe<input class="in" id="bkP2" type="password" autocomplete="new-password"></label>
    <p class="mu tiny" style="margin:0 0 10px">🔐 Avec un mot de passe, le fichier est <b>chiffré</b> : tu peux le ranger dans iCloud Drive, Google Drive ou l’envoyer par mail, il reste illisible sans lui. ⚠️ Mot de passe perdu = sauvegarde perdue : personne ne peut le retrouver.</p>
    ${bkLinks().length ? `<p class="mu tiny" style="margin:0 0 10px">Sans mot de passe, tes séances et réglages sont tous là, mais pas ${bkLinks().join(', ')} : sur un nouveau téléphone, ${S.coach && S.coach.space ? 'il faudra créer un nouvel espace coach et renvoyer ton code à tes clients' : 'il faudra les reconnecter'}.</p>` : ''}
    <div class="grid2"><button class="btn pri" onclick="bkupGo(true)">🔐 Chiffrer et sauvegarder</button><button class="btn" onclick="bkupGo(false)">Sans mot de passe</button></div>`);
}
function bkupGo(enc) {
  const p = ($('#bkP') || {}).value || '', p2 = ($('#bkP2') || {}).value || '';
  if (enc) { if (p.length < 8) return toast('Mot de passe : 8 caractères minimum'); if (p !== p2) return toast('Les deux mots de passe ne correspondent pas'); }
  closeSheet(); toast(enc ? '🔐 Chiffrement en cours…' : '💾 Préparation…'); exportGo(enc ? p : null).catch(e => toast('⚠️ ' + e.message, 5000));
}
function bkAskPw(f) {
  window.__bkF = f;
  sheet(`<h2>🔐 Sauvegarde chiffrée</h2><p class="mu small">Ce fichier est protégé. Entre le mot de passe choisi lors de la sauvegarde.</p>
    <label class="f">Mot de passe<input class="in" id="bkI" type="password" autocomplete="current-password" onkeydown="if(event.key==='Enter')bkDec()"></label>
    <button class="btn pri w" onclick="bkDec()">Déchiffrer et restaurer</button>`);
}
async function bkDec() {
  const pw = ($('#bkI') || {}).value || '', f = window.__bkF; if (!f || !pw) return;
  let d; try { d = await bkOpen(f, pw); } catch (e) { return toast('Mot de passe incorrect'); }
  window.__bkF = null; closeSheet(); importObj(d);
}
// démarre la prochaine séance adaptée à la forme du jour
function startAdapted() {
  const t = readyToday(), nx = nextProgSession();
  if (!t) { if (nx) return startProgSession(0); return plusMenu(); }
  if (t.mode === 'rest') { const m = PROGRAMS.find(p => p.id === 'mobfull'); if (m) startLive(JSON.parse(JSON.stringify(m.seances[0])), {}); toast('🧘 Récupération active : la séance du programme est gardée pour un autre jour', 4000); return; }
  if (nx) startProgSession(t.mode === 'light' ? 1 : 0); else plusMenu();
}
function segSets(f) { // chiffres d’un exercice : séries × répétitions, charge, durée
  f = f.replace(/(\d+)\s*(?:min|minutes?)\s+(\d{1,2})\b(?!\s*(?:km|kg|kilos?|series?|sets?|x|fois|m\b|metres?|h\b|rep))/g, (m, a, b) => `${+a * 60 + +b} s`).replace(/(\d+)\s*(?:min|minutes?)\s*(\d{1,2})\s*(?:s\b|sec|secondes?)/g, (m, a, b) => `${+a * 60 + +b} s`);
  const num = x => +String(x).replace(',', '.'), sr = f.match(SER), tm = f.match(/(\d+)\s*(?:s\b|sec|secondes?)/), mi = f.match(/(\d+)\s*(?:min|minutes?)\b/);
  const kg = f.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?|kilogrammes?)\b/) || f.match(/\b(?:a|avec)\s+(\d+(?:[.,]\d+)?)\b(?!\s*(?:series?|sets?|x|fois|rep|min|s\b|sec|m\b|metres?))/);
  const timed = (sr && new RegExp(sr[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?:s\\b|sec|secondes?|min|minutes?)').test(f)) || (!sr && (tm || mi));
  if (timed) { const secs = tm ? +tm[1] + (mi && !sr ? +mi[1] * 60 : 0) : mi ? +mi[1] * 60 : sr ? num(sr[2]) : 30, n = sr ? clamp(+sr[1], 1, 20) : 1; return Array.from({ length: n }, () => ({ sec: sr && !tm && !mi ? num(sr[2]) : secs, done: true })); }
  const f2 = (kg ? f.replace(kg[0], ' ') : f).replace(/\d+\s*(?:series?|sets?)\s*(?:de\s*)?(?=\d)/, ' '), rl = f2.match(/\d+(?:\s*(?:reps?|repetitions?))?(?:\s*[,;\/-]?\s*\d+(?:\s*(?:reps?|repetitions?))?)+/);
  const list = rl && !/\d\s*(?:x|×)\s*\d/.test(rl[0]) ? (rl[0].match(/\d+/g) || []).map(Number).filter(v => v >= 1 && v <= 100) : [];
  if (list.length >= 2) { /* « 10, 8, 8, 6 » ou « 5 reps, 5 reps, 4 reps » : une valeur par série */ return list.slice(0, 20).map(r => ({ reps: r, kg: kg ? num(kg[1]) : '', done: true })); }
  const nums = (f.match(/\d+(?:[.,]\d+)?/g) || []).map(num).filter(v => !kg || v !== num(kg[1]));
  const n = sr ? clamp(+sr[1], 1, 20) : 1, reps = sr ? clamp(num(sr[2]), 1, 300) : nums.length ? clamp(nums[0], 1, 300) : 10;
  return Array.from({ length: sr || nums.length ? n : 3 }, () => ({ reps, kg: kg ? num(kg[1]) : '', done: true }));
}
function exoPicker(L) {
  const ids = [...new Set(L.flatMap(x => (x.items || []).filter(it => it.sets.some(z => z.done && z.kg)).map(it => it.mv)))];
  if (!ids.length) return ''; if (!ids.includes(chartExo)) chartExo = ids[0];
  return `<div class="chips" style="margin-bottom:10px">${ids.map(id => `<button class="chip ${id === chartExo ? 'on' : ''}" onclick="chartExo='${id}';render()">${esc(mvName({ mv: id }))}</button>`).join('')}</div>`;
}
// ---- Séances types
function tplView(k, tpl) {
  return `<button class="btn w" onclick="startLive({sport:'${k}',nom:'Nouvelle séance type',items:${SPORTS[k].kind === 'cardio' ? 'null' : '[]'},blocks:${SPORTS[k].kind === 'cardio' ? "[{t:'Échauffement',d:'10 min'},{t:'Corps de séance',d:''},{t:'Retour au calme',d:'5 min'}]" : 'null'}},{tplMode:true})">${ic('plus')}Créer une séance type</button>
    <p class="mu small" style="margin:10px 4px">Astuce : après chaque séance, coche « Enregistrer comme séance type » pour la refaire en un geste.</p>
    ${tpl.length ? tpl.map(t => `<div class="li" style="cursor:default"><span class="em">${SPORTS[t.sport].ic}</span><span class="t"><b>${esc(t.nom)}</b><small>${esc(sessDesc(t))}</small></span>
      ${(t.items || []).length ? `<button class="btn sm ghost" onclick="anaSheet('${t.id}')" aria-label="Vérifier la séance">🔍</button>` : ''}<button class="btn sm ghost" onclick="tplEdit('${t.id}')" aria-label="Modifier">✏️</button><button class="btn sm" onclick="shareTpl('${t.id}')" aria-label="Partager">🔗</button><button class="btn sm pri" onclick="startTpl('${t.id}')">${ic('play')}</button><button class="btn sm" onclick="ask('Supprimer la séance type ?').then(o=>{if(o){S.templates=S.templates.filter(x=>x.id!=='${t.id}');save();render()}})">${ic('trash')}</button></div>`).join('') : '<div class="card empty"><div class="e">💾</div>Aucune séance type pour l’instant.</div>'}`;
}
function startTpl(id) { const t = S.templates.find(x => x.id === id); if (t) startLive(JSON.parse(JSON.stringify(t)), { src: { type: 'tpl', id } }); }
function toTemplate(s, nom) {
  return { id: uid(), sport: s.sport, nom, items: s.items ? s.items.map(it => ({ mv: it.mv, n: it.n, rest: it.rest || 90, ...(it.ss ? { ss: true } : {}), ...(it.rv ? { rv: 1 } : {}), ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.rir != null ? { rir: it.rir } : {}), ...(it.soin ? { soin: it.soin } : {}), ...(it.matNote ? { matNote: it.matNote } : {}), ...(it.again ? { again: it.again } : {}), ...(it.iso ? { iso: 1 } : {}), sets: it.sets.map(z => ({ reps: z.reps, kg: z.kg, sec: z.sec, ...(it.rv && z.r != null ? { r: z.r } : {}) })) })) : null, blocks: s.blocks ? s.blocks.map(b => ({ t: b.t, d: b.d })) : s.items ? null : [{ t: s.nom || SPORTS[s.sport].nom, d: [s.dist ? `${fr(+s.dist, 2)} ${(SPORTS[s.sport] || {}).dist || 'km'}` : '', s.dur ? hmin(s.dur) : ''].filter(Boolean).join(' · ') || 'à ton rythme' }], dist: s.dist || null };
}
function tplEdit(id) { const t = S.templates.find(x => x.id === id); if (!t) return; if (t.bike) return bkBuilder(id); startLive(t, { tplMode: true }); if (L) { L.editId = id; livePersist(); } }
function replay(id) { const s = S.sessions.find(x => x.id === id); closeSheet(); startLive(toTemplate(s, s.nom || SPORTS[s.sport].nom)); }
// ===================== + : DÉMARRER / ENREGISTRER =====================
function startPicker(k) {
  if (!k) return sheet(`<h2>Quel sport ?</h2><div style="margin-top:12px">${careTip('Les sports marqués ⚠️ sont déconseillés pour l’instant. Préfère le vélo, la natation, le renforcement ou la mobilité.')}</div><div class="sports">${Object.keys(SPORTS).map(s => { const r = sportRisk(s); return `<button class="sp${r ? ' risk' : ''}" style="--c:${SPORTS[s].c}" onclick="startPicker('${s}')"><span class="e">${SPORTS[s].ic}</span><span><b>${SPORTS[s].nom}</b>${r ? '<br><small>⚠️ déconseillé</small>' : ''}</span></button>`; }).join('')}</div><p class="mu small" style="margin:14px 2px 6px;line-height:1.5">Ces ${Object.keys(SPORTS).length} familles servent à chronométrer et à noter ta séance. Pour te préparer à un sport précis (trail, foot, tennis…), il y a ${catCount().sp} préparations.</p>${liRow('🏅', 'Préparations par sport', 'S’entraîner › Mon sport', "closeSheet();go('programmes',{t:'sports'})")}`);
  const tpl = S.templates.filter(t => t.sport === k), sp = SPORTS[k];
  sheet(`<h2>${sp.ic} ${sp.nom}</h2>${sportRisk(k) ? careTip(k === 'course' ? 'Course déconseillée : marche, vélo ou natation gardent le cardio sans choc.' : 'Ce sport est déconseillé pour l’instant.', carePlanBtn()) : ''}
    <button class="li" onclick="libreGo('${k}')"><span class="em">✨</span><span class="t"><b>Séance libre</b><small>${sp.kind === 'cardio' ? 'Chrono puis distance' : 'Ajoute tes exercices au fur et à mesure'}</small></span>${ic('right')}</button>${libreSoins(k)}
    ${sp.sub ? `<h3 class="sec">Discipline</h3><div class="chips">${sp.sub.map(n => `<button class="chip" onclick="libreGo('${k}',this.textContent)">${esc(n)}</button>`).join('')}</div>` : ''}
    ${tpl.length ? `<h3 class="sec">Mes séances types</h3>${tpl.map(t => `<button class="li" onclick="closeSheet();startTpl('${t.id}')"><span class="em">💾</span><span class="t"><b>${esc(t.nom)}</b><small>${esc(sessDesc(t))}</small></span>${ic('play')}</button>`).join('')}` : ''}`);
}
function startReady(i) { const r = READY[i]; if (r) startLive(JSON.parse(JSON.stringify(r.s))); } // déjà personnalisée dans READY (sinon phase et allègements appliqués deux fois)
function quickStart(sport, mv) { startLive({ sport, nom: mvById(mv).n, items: SPORTS[sport].kind === 'cardio' ? null : [newItem(mv)], blocks: SPORTS[sport].kind === 'cardio' ? [{ t: mvById(mv).n, d: mvById(mv).dose || '' }] : null }); }
function newItem(mv) { const it = newItem0(mv); if (L && !L.tplMode) applySuggestions([it]); return it; }
function newItem0(mv) {
  const m = mvById(mv), rx = prescribe(mv), last = lastPerf(mv);
  if (last) {
    const L0 = last.sets.filter(z => z.w !== 'E' && z.w !== 'D'), ref = L0.at(-1) || last.sets.at(-1), n = rx ? Math.max(rx.sets, 1) : L0.length || 3;
    const it = { mv, rest: rx ? rx.rest : 90, sets: [...Array(n)].map((_, k) => { const z = L0[k] || ref; return { reps: z.reps, kg: z.kg, sec: z.sec }; }) };
    last.sets.filter(z => z.w === 'D').forEach(z => it.sets.push({ reps: z.reps, kg: z.kg, sec: z.sec, w: 'D' })); // les dégressives reviennent à leur place
    if (rx) { it.rx = `🎯 Conseillé : ${rx.sets} séries${rx.sec != null ? '' : ', charge de ta dernière séance (l’appli la fait progresser)'}, repos ${restTxt(rx.rest)} pour ton objectif.`; it.rx0 = rx.rest; } return it;
  }
  if (!rx) return { mv, rest: 90, sets: [1, 2, 3].map(() => ({ reps: 10, kg: '' })) };
  return { mv, rest: rx.rest, rx: '🎯 Conseillé pour toi : ' + rx.why, rx0: rx.rest, sets: [...Array(rx.sets)].map(() => rx.sec != null ? { sec: rx.sec } : { reps: rx.reps, kg: rx.kg === '' ? '' : rx.kg }) };
}
function lastPerf(mv) { for (const s of [...S.sessions].sort((a, b) => b.date.localeCompare(a.date))) { const it = (s.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (it) return { date: s.date, sets: it.sets.filter(z => z.done) }; } return null; }
// Échelle de progression : au plafond sur toutes les séries -> proposer la variante plus dure
function ladderOf(mv) { const c = LADDERS.find(c => c.includes(mv)); if (!c) return null; const i = c.indexOf(mv); return { next: c[i + 1] || null, prev: c[i - 1] || null, cap: LADDER_CAP[mv] || 15 }; }
function ladderUp(mv, done) {
  const l = ladderOf(mv); if (!l || !l.next || !done.length) return null;
  const v = done.map(z => z.sec != null ? +z.sec || 0 : +z.reps || 0);
  if (done.length < 2 || Math.min(...v) < l.cap) return null;
  return { next: l.next, why: `⤴ ${done.length} séries à ${l.cap}${done[0].sec != null ? ' s' : ''} ou plus : passe à « ${mvById(l.next).n} »`, up: 1 };
}
function switchMv(i, to) {
  const it = L.items[i], m = mvById(to), l = ladderOf(to), timed = it.sets.some(z => z.sec != null);
  const start = timed ? 20 : Math.max(4, Math.round((l ? l.cap : 12) * .5));
  it.mv = to; delete it.n; it.sug = { why: `Nouvelle variante : ${m.n}. Repars à ${start}${timed ? ' s' : ' répétitions'} et remonte.`, up: 1 };
  it.sets.forEach(z => { if (timed) z.sec = start; else z.reps = start; }); it.target = timed ? 0 : start; renderLive(); toast('⤴ ' + m.n);
}
// total de répétitions (ou secondes) validées, comparé à la dernière fois
function itTotal(sets) { return sets.filter(z => z.done !== false).reduce((a, z) => a + (z.sec != null ? +z.sec || 0 : +z.reps || 0), 0); }
function roundStep(mv, v) {
  const e = loadEq(mv, v); v = Math.max(0, +v || 0);
  if (e === 'kb') return Math.max(4, Math.round(v / 2) * 2);
  if (e === 'db') return v < 10 ? Math.max(1, Math.round(v)) : Math.round(v / 2) * 2;
  return r25(v);
}
// meilleure charge tenue sur au moins tg répétitions ces 6 derniers mois (sert à remonter vite après une baisse ou une pause)
function bestKgAt(mv, tg, slow) {
  let b = 0; S.sessions.forEach(s => { if (daysSince(s.date) > 180) return; (s.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (z.done && z.w !== 'E' && +z.kg && (+z.reps || 0) >= tg && (slow == null || setSlow(it, z) === slow)) b = Math.max(b, +z.kg); }); }); });
  return b;
}
function suggest(mv, targetReps, isTimed, tempo) {
  let H = mvHistory(mv, 40); if (!H.length) return null;
  // v22.1 : en tempo et sans tempo ne se comparent pas ; on progresse dans le mode du jour (absent : celui de la dernière séance)
  const slow = !isTimed && (tempo == null ? itSlow(H[0].it) : tempoCycle(tempo) >= TP_SLOW);
  if (!isTimed) { const A = H.map(h => tpHist(h, slow)).filter(Boolean); if (!A.length || (A[0].s !== H[0].s && daysSince(A[0].s.date) - daysSince(H[0].s.date) > 28)) return tpSwitch(mv, H[0], +targetReps || 0, slow, tempo); H = A; }
  // v36.5 : programme qui alterne séries longues et courtes (12 puis 8, 5 puis 10…) → on compare à la dernière séance du même genre, sinon la charge ne montait jamais
  const gap = daysSince(H[0].s.date), tgOf = h => +h.it.target || Math.max(0, ...workSets(h.it.sets).map(z => +z.reps || 0)), G = !isTimed && +targetReps && Math.abs(tgOf(H[0]) - targetReps) >= 3 ? H.filter(h => Math.abs(tgOf(h) - targetReps) <= 2 && daysSince(h.s.date) <= 28) : [];
  if (G.length) H = G;
  const rate = Math.min(1e9, ...H.filter(h => daysSince(h.s.date) <= 28 && !success(h)).map(h => Math.max(0, ...workSets(h.it.sets).map(z => +z.kg || 0)) || 1e9)); H = H.slice(0, 3); // rate = charge ratée ces 4 dernières semaines
  const last = H[0].it, done = workSets(last.sets), kg = Math.max(0, ...done.map(z => +z.kg || 0));
  // reprise après une pause : on repart plus bas pour les muscles et les tendons, puis on remonte vite
  if (gap >= 21 && done.length) {
    const f = pauseF(mv, gap), why = `🔄 Reprise après ${Math.round(gap / 7)} semaines sans cet exercice : −${pausePc(f)} % pour réhabituer muscles et tendons. On remonte vers ton niveau dès les prochaines séances.`;
    if (isTimed) return { sec: Math.max(10, Math.round(Math.max(...done.map(z => +z.sec || 0)) * f / 5) * 5), why, down: 1 };
    if (!kg) return { reps: Math.max(1, Math.round(Math.max(...done.map(z => +z.reps || 0)) * f)), why, down: 1 };
    return { kg: roundStep(mv, kg * f), why, down: 1 };
  }
  if (isTimed) { const up = ladderUp(mv, done); if (up) return up; const s = Math.max(...done.map(z => +z.sec || 0)); return success(H[0]) ? { sec: s + 5, why: '↑ +5 s : tenu la dernière fois', up: 1 } : { sec: s, why: '= même durée que la dernière fois' }; }
  if (!kg) { const up = ladderUp(mv, done); if (up) return up; const r = Math.max(...done.map(z => +z.reps || 0)); return success(H[0]) ? { reps: r + 1, why: '↑ +1 répétition : séance précédente réussie', up: 1 } : { reps: r, why: '= mêmes répétitions : consolide' }; }
  const tg = +targetReps || 0, ok = success(H[0]), reps = done.map(z => +z.reps || 0), minR = Math.min(...reps), med = reps.slice().sort((a, b) => a - b)[reps.length >> 1];
  // le nombre de répétitions demandé change (nouvelle phase) : charge recalculée sur le 1RM estimé
  const prevTg = +last.target || med;
  if (tg && Math.abs(prevTg - tg) >= 3) {
    const e1 = Math.max(...done.map(serE1)), rirO = (RX_OBJ[S.profile.obj] || RX_OBJ.forme).rir, n0 = roundStep(mv, e1 / (1 + (tg + (ok ? rirO : rirO + 1)) / 30)), nk = tg > prevTg ? Math.min(kg, n0) : ok ? Math.max(kg, n0) : n0; // moins de répétitions après une réussite : jamais plus léger
    return { kg: nk, reps: tg, why: `↻ ${tg} répétitions au lieu de ${prevTg} : charge recalculée sur ton 1RM estimé (${Math.round(e1)} kg) = ${kgTxt(nk)} kg`, up: nk > kg ? 1 : 0, down: nk < kg ? 1 : 0 };
  }
  const step = loadStep(mv, kg);
  // v17.8 : ton ressenti sur les séries faites à la charge la plus lourde (facile / dur, ou répétitions en réserve) règle la vitesse de progression
  const atTop = done.filter(z => +z.kg === kg), rated = atTop.filter(z => z.feel || z.rir != null), easyN = rated.filter(z => z.feel === 'f' || +z.rir >= 4).length, hardN = rated.filter(z => z.feel === 'd' || z.w === 'F' || (z.rir != null && +z.rir <= 0)).length;
  const easy = rated.length && easyN / rated.length >= .5 && !hardN, hard = rated.length && hardN / rated.length >= .5;
  if (ok && easy) {
    const n1 = roundStep(mv, kg + step), n2 = roundStep(mv, kg + 2 * step), nk = n2 <= kg * 1.1 + .01 && !(rate > kg && n2 >= rate) ? n2 : n1, big = nk > n1; // deux crans seulement si cela reste sous +10 % et sous une charge ratée récemment
    return { kg: Math.max(nk, roundStep(mv, kg + step)), reps: tg || undefined, why: `↑↑ +${kgTxt(+(Math.max(nk, roundStep(mv, kg + step)) - kg).toFixed(2))} kg : séance réussie et notée facile${big ? ', on monte d’un cran de plus' : ''}`, up: 1 };
  }
  if (ok && hard) {
    const top = repTop(tg), dbl = tg >= 6 && (step / kg > .05 || tg >= 12);
    if (dbl && minR < top) return { kg, reps: Math.min(top, minR + 1), why: `↑ +1 répétition seulement : réussi, mais noté dur, on consolide avant d’ajouter du poids`, up: 1 };
    return { kg, reps: tg || undefined, why: '= même charge : réussi mais noté dur, encore une séance à ce poids pour qu’il devienne facile' };
  }
  if (ok) {
    // retour vers le niveau d’avant (après une pause, une baisse ou une semaine allégée) : on remonte plus vite
    const ref = tg ? bestKgAt(mv, tg, slow) : 0;
    if (ref && kg < ref * .97) { const nk = Math.min(ref, Math.max(roundStep(mv, kg + step), roundStep(mv, kg * 1.05))); return { kg: nk, reps: tg || undefined, why: `↗ Retour vers ton niveau d’avant (${kgTxt(ref)} kg) : +${kgTxt(+(nk - kg).toFixed(2))} kg`, up: 1 }; }
    // double progression quand le saut de charge est gros (petits exercices) ou en séries longues
    const dbl = tg >= 6 && (step / kg > .05 || tg >= 12), top = repTop(tg);
    if (dbl && minR < top) { const r = Math.min(top, minR + 1); return { kg, reps: r, why: `↑ +1 répétition (${r}, objectif ${top}) : à ${top} sur toutes les séries, on ajoutera ${kgTxt(step)} kg`, up: 1 }; }
    const nk = roundStep(mv, kg + step);
    return { kg: nk, reps: dbl ? tg : undefined, why: dbl ? `↑ +${kgTxt(+(nk - kg).toFixed(2))} kg : ${top} répétitions réussies partout, on repart à ${tg}` : `↑ +${kgTxt(+(nk - kg).toFixed(2))} kg : toutes les séries réussies la dernière fois`, up: 1 };
  }
  if (H.length >= 2 && !success(H[1])) return { kg: roundStep(mv, kg * .9), why: `↓ −10 % : 2 séances difficiles d’affilée, on repart plus léger pour regagner ${kgTxt(kg)} kg en 2 à 3 séances`, down: 1 };
  return { kg, why: '= même charge : termine toutes les séries avant d’augmenter' };
}
// séries d'échauffement pour les exercices lourds
function warmup(mv, kg) {
  if (!kg || kg < 30 || !['dc', 'squat', 'sdt', 'dm', 'rowb', 'presse', 'hipthrust', 'sdtr', 'dih'].includes(mv)) return '';
  const bar = 20, w = [[.4, 8], [.6, 5], [.8, 3]].map(([p, r]) => `${r} × ${String(Math.max(bar, r25(kg * p))).replace('.', ',')} kg`).filter((v, i, A) => A.indexOf(v) === i);
  return `Échauffement conseillé : ${['10 × barre (20 kg)', ...w].join(' · ')}`;
}
function applySuggestions(items) {
  if (L && L.tplMode) return items;
  items.forEach(it => {
    if (it.pyr || it.test || it.cp) return;
    const timed = it.sets.some(z => z.sec != null), tg = it.target || (timed ? 0 : Math.max(...it.sets.map(z => +z.reps || 0)));
    it.target = tg || it.target; let sg = suggest(it.mv, tg, timed, tpOn(it) ? it.tempo : '');
    // v17.7 : jamais fait cet exercice → charge de départ estimée (1RM de l'historique ou d'après ton test, ton poids et ton niveau)
    if (!sg && !timed && tg && !it.soin && !noKgOf(mvById(it.mv)) && it.rir == null && !it.rm && it.sets.every(z => z.kg === '' || z.kg == null)) {
      const E = estE1(it.mv), rir = (RX_OBJ[S.profile.obj] || RX_OBJ.forme).rir, kg = kgFor(it.mv, E.e1 * (planSlow(it) ? tpFac(it.tempo, tg) : 1), tg, rir);
      if (kg) sg = { kg, why: E.src === 'hist' ? `🎯 ${tg} répétitions en gardant ${rir} en réserve, d’après ton 1RM estimé (${Math.round(E.e1)} kg) : ${kgTxt(kg)} kg` : `🎯 1re fois : ${kgTxt(kg)} kg estimés d’après ton poids, ta taille, ton âge, ton niveau (${NIV[userLvl()].toLowerCase()}) et ton objectif. Fais la 1re série prudemment et ajuste : la suite progressera toute seule.${barNote(it.mv, kg)}`, first: 1 };
    }
    if (!sg) return; it.sug = sg;
    it.sets.forEach(z => { if (z.w === 'E') return; if (sg.kg != null) z.kg = sg.kg; if (sg.sec != null && z.sec != null) z.sec = sg.sec; if (sg.reps != null && !timed && !it.co) z.reps = sg.kg != null ? sg.reps : Math.max(+z.reps || 0, sg.reps); });
  });
  return items;
}
// ===================== OBJECTIFS : maximum actuel et adaptation =====================
function maxFor(mv) {
  const T0 = S.tests.at(-1), R = T0 ? T0.res : {}, lim = new Date(Date.now() - 60 * 864e5);
  let best = mv === 'pompe' ? (R.pompes || 0) : mv === 'tractions' ? (R.tractions || 0) : 0;
  const fam = mv === 'tractions' ? ['tractions', 'tracsup', 'tracneutre', 'traclarge'] : [mv];
  S.sessions.forEach(s => { if (parseD(s.date) < lim) return; (s.items || []).forEach(it => { if (fam.includes(it.mv)) it.sets.forEach(z => { if (z.done && !+z.kg && z.w !== 'E') best = Math.max(best, +z.reps || 0); }); }); });
  return best || (mv === 'pompe' ? 10 : mv === 'tractions' ? 0 : 10);
}
function objAdjust(s) {
  if (!s.items || !s.items.some(it => it.of)) return s;
  s.items = s.items.filter(it => { if (!it.ifMax) return true; const m = maxFor(it.of); return m >= it.ifMax[0] && m <= it.ifMax[1]; });
  s.items.forEach(it => {
    if (!it.of) return; const m = Math.max(1, maxFor(it.of));
    if (it.pyr) { it.pyrReps = it.pyr.map(p => Math.max(1, Math.round(m * p))); it.sets = it.pyrReps.length; it.reps = Math.max(...it.pyrReps); }
    else if (it.pct) it.reps = Math.max(1, Math.round(m * it.pct));
    else if (it.test) it.reps = m + 1;
  });
  return s;
}
function itPlan(it) { if (it.mv === 'alphabet') return `${nS(it)} × A à Z par pied`; return (sS(it) ? `${nS(it)} × ${sS(it)} s` : it.pyrReps ? `Pyramide ${it.pyrReps.join('-')}` : it.test ? 'Maximum' : `${nS(it)} × ${rS(it)}${it.amrap ? '+' : ''}`) + (typeof repHint === 'function' && repHint(it.mv) ? ' ' + repHint(it.mv) : '') + (it.rm ? ` · ${Math.round(it.rm * 100)} %` : '') + (it.rir != null ? ` · RIR ${it.rir}` : ''); }
// ce qui a été adapté, avec la raison (même texte dans l’aperçu, le lancement et la séance du jour)
function careNotes(s) { const N = [careOn() ? '🛡️ ' + careWhy()[0].toUpperCase() + careWhy().slice(1) : '', soinTxt(s), (s.painRemoved || []).concat(s.healthSwap || []).slice(0, 3).join(' · ')].filter(Boolean); return N.length ? `<div class="mu small care-n" style="line-height:1.5;margin:6px 0 0">${N.map(x => esc(fem(x))).join('<br>')}</div>` : ''; }
function prepSheet(sess, opt) {
  PREP = { sess, opt, T: typeof PREP === 'object' && PREP && PREP.sess === sess && PREP.T ? PREP.T : durOf(sess, opt), orig: typeof PREP === 'object' && PREP && PREP.sess === sess && PREP.orig ? PREP.orig : JSON.stringify(sess) };
  const its = sess.items;
  const go = `<button class="btn pri w big-cta" onclick="startLive(PREP.sess,Object.assign({},PREP.opt,{skipPrep:true}))">${ic('play')}C’est parti</button>`;
  sheet(`<h2>⏱️ Avant de commencer</h2><p class="mu small">${its.length} exercice${its.length > 1 ? 's' : ''} · durée réelle estimée : <b id="prepDur" style="color:var(--tx)">${durOf(sess, opt)} min</b>${warmMin(sess) ? `, dont ${warmMin(sess) + approachMin(its)} min d’échauffement` : ''}. Repos${soinTxt(sess) ? ' et soins' : ''} compris.<br><span class="tiny">${durParts(sess, opt)}</span></p>${careNotes(sess)}
    ${typeof jbPrepHtml === 'function' ? jbPrepHtml(sess) : ''}${sess.jbSwap && sess.jbSwap.length ? `<div class="mu tiny" style="margin-top:6px">✓ Remplacés pour décharger : ${esc(sess.jbSwap.join(' · '))}</div>` : ''}
    ${warmMin(sess) ? `<h3 class="sec">Échauffement</h3>${warmChips('warmPick', warmMin(sess))}<p class="mu tiny" style="margin-top:4px">${S.warmDur && warmMin(sess) < S.warmDur ? `Limité à ${warmMin(sess)} min sur une séance courte. ` : ''}Compris dans la durée de la séance.</p>` : ''}
    <div style="margin-top:12px">${go}${wtBtn(sess)}</div>
    <details class="fin-more" style="margin-top:12px"><summary>⏱️ Régler les repos</summary>
    <h3 class="sec">Repos pour tous les exercices</h3><div class="chips" style="flex-wrap:wrap">${[30, 45, 60, 90, 120, 180].map(v => `<button class="chip" onclick="PREP.sess.items.forEach(i=>{if(i.rest)i.rest=${v}});prepSheet(PREP.sess,PREP.opt)">${restTxt(v)}</button>`).join('')}</div>
    <h3 class="sec">Exercice par exercice</h3>
    ${its.map((it, i) => `<div class="prow"><div style="flex:1;min-width:0"><b>${esc(mvName(it))}</b><div class="mu tiny">${esc(itPlan(it))}${it.tempo ? ' · ' + tempoLabel(it.tempo) : ''}${it.soin ? ' · 🩹 soin' : ''}${it.iso ? ' · 🧱 isométrie lourde' : ''}</div></div>
      ${it.rv ? '<span class="mu small">réglé par série</span>' : `<div class="stepper"><button onclick="prepRest(${i},-15)">−</button><span id="pr${i}">${restTxt(it.rest || 0)}</span><button onclick="prepRest(${i},15)">+</button></div>`}</div>`).join('')}
    <h3 class="sec">Exercices chronométrés (gainage, tenues…)</h3>
    <div class="chips">${[0, 5, 10].map(v => `<button class="chip ${(S.prepSec ?? 5) === v ? 'on' : ''}" onclick="S.prepSec=${v};save();prepSheet(PREP.sess,PREP.opt)">${v ? v + ' s pour se placer' : 'Départ immédiat'}</button>`).join('')}</div>
    </details>
    ${wtCan(sess) ? '' : `<label class="row" style="margin-top:14px;gap:10px"><input type="checkbox" style="width:20px;height:20px;accent-color:var(--ac)" ${S.prepSheet === false ? '' : 'checked'} onchange="S.prepSheet=this.checked;save()"> <span class="small">Afficher cet écran avant chaque séance</span></label>`}`);
}
function prepRest(i, d) { const it = PREP.sess.items[i]; it.rest = clamp((it.rest || 0) + d, 0, 600); $('#pr' + i).textContent = restTxt(it.rest); $('#prepDur').textContent = durOf(PREP.sess, PREP.opt) + ' min'; }
function rvToggle(i) { const it = L.items[i]; it.rv = it.rv ? 0 : 1; if (it.rv) it.sets.forEach(z => { if (z.r == null) z.r = +it.rest || 0; }); else { const v = it.sets.map(z => +z.r).filter(x => x >= 0); if (v.length) it.rest = v[0]; } renderLive(); }
function liveRest(i, d) { const it = L.items[i]; it.rest = clamp((it.rest || 0) + d, 0, 600); const e = $('#lr' + i); if (e) e.textContent = restTxt(it.rest); }
function cycleSetType(i, j) { setTypeSheet(i, j); }
function workSec(z) { return z.sec != null ? +z.sec || 0 : 6 + (+z.reps || 0) * (+z.kg ? 3.5 : 2.8); }
function prevItems(mv, s, slow) { const before = S.sessions.filter(x => x !== s && x.id !== s.id && (x.date < s.date || (x.date === s.date && (x.ts || 0) < (s.ts || Date.now())))).sort((a, b) => b.date.localeCompare(a.date)); for (const x of before) { const it = (x.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (it) { const k = it.sets.filter(z => tpW(z) && (slow == null || setSlow(it, z) === slow)); if (k.length) return k; } } return null; }
function allBefore(mv, s, slow) { const out = []; S.sessions.forEach(x => { if (x === s || x.id === s.id || !(x.date < s.date || (x.date === s.date && (x.ts || 0) < (s.ts || Date.now())))) return; (x.items || []).forEach(it => { if (it.mv === mv) it.sets.forEach(z => { if (tpW(z) && (slow == null || setSlow(it, z) === slow)) out.push(z); }); }); }); return out; }
function sessTips(s, st) {
  const T = [], obj = S.profile.obj, wm = weekMuscles(s);
  if (st.restRatio != null && st.restRatio > 1.4) T.push(`⏱️ Tes repos réels ont duré ${Math.round((st.restRatio - 1) * 100)} % de plus que prévu. Le minuteur sonne à la fin : reprendre à l’heure garde la séance dense et plus courte.`);
  else if (st.restRatio != null && st.restRatio < .7 && obj === 'force') T.push('⏱️ Tes repos ont été plus courts que prévu. En force, 2 à 3 minutes entre les grosses séries permettent de soulever plus lourd.');
  const push = PUSH.reduce((a, g) => a + (wm[g] || 0), 0), pull = PULL.reduce((a, g) => a + (wm[g] || 0), 0);
  if (push >= 6 && pull < push * .6) T.push(`⚖️ Cette semaine : ${Math.round(push)} séries de poussée pour ${Math.round(pull)} de tirage. Ajoute du tirage (tractions, rowing, tirage horizontal) pour équilibrer et protéger tes épaules.`);
  const low = Object.entries(st.musc).filter(([g, n]) => n >= 2 && (wm[g] || 0) < 8).map(([g]) => g);
  if (obj === 'muscle' && low.length) T.push(`📈 Pour la prise de muscle, vise environ 10 à 20 séries par muscle et par semaine. Encore peu cette semaine : ${low.slice(0, 3).join(', ')}.`);
  const high = Object.entries(wm).filter(([, n]) => n > 22).map(([g]) => g);
  if (high.length) T.push(`🛑 Gros volume cette semaine sur : ${high.join(', ')}. Au-delà d’environ 20 séries, le gain supplémentaire est faible et la fatigue grimpe.`);
  const up = (s.items || []).filter(it => { const d = it.sets.filter(z => z.done && z.w !== 'E'); return d.length && d.length === it.sets.filter(z => z.w !== 'E').length && it.target && d.every(z => (+z.reps || 0) >= it.target) && d.some(z => +z.kg); });
  if (up.length) T.push(`🎯 La prochaine fois, monte la charge sur ${up.slice(0, 2).map(it => mvName(it)).join(' et ')} (+2,5 kg) : toutes les séries ont atteint l’objectif.`);
  if (st.fail > 3) T.push('⚠️ Beaucoup de séries jusqu’à l’échec : s’arrêter 1 à 2 répétitions avant donne presque les mêmes gains avec moins de fatigue.');
  T.push({ muscle: '🍗 Vise environ 1,6 g de protéines par kg de poids par jour, réparties sur 3 à 4 repas, pour construire du muscle.', force: '🏋️ En force : séries de 3 à 6 répétitions, repos 2 à 5 min, et une progression régulière de la charge.', poids: '🥗 Pour perdre du poids, la musculation préserve tes muscles ; le déficit calorique fait le reste. Ajoute de la marche les jours sans séance.', endurance: '🫀 Le renforcement musculaire améliore l’économie de course et réduit le risque de blessure : garde 1 à 2 séances par semaine.', forme: '🌱 La régularité compte plus que l’intensité : 2 à 3 séances par semaine suffisent pour progresser durablement.', mobilite: '🧘 Ajoute quelques minutes d’étirements doux après la séance, quand les muscles sont chauds.' }[obj] || '💧 Pense à bien t’hydrater et à dormir 7 à 9 h : c’est là que les progrès se construisent.');
  T.push(`😴 Récupération estimée : environ ${st.recovery} h avant de retravailler lourdement les mêmes muscles${st.recovery >= 36 ? ' — une activité légère (marche, mobilité) est idéale demain' : ''}.`);
  return T.slice(0, 5);
}
function ring(score) { const r = 34, c = 2 * Math.PI * r, col = score >= 85 ? '#22c55e' : score >= 70 ? '#4ade80' : score >= 55 ? '#f59e0b' : '#f43f5e'; return `<svg viewBox="0 0 84 84" width="84" height="84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="#1f2a3d" stroke-width="8"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c * score / 100} ${c}" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle" font-size="22" font-weight="800" fill="#eef2f9">${score}</text></svg>`; }
function statsHtml(s, st) {
  st = st || sessStats(s); if (!st.sets) return '';
  const K = kcalOf(s), names = [...new Set(st.timeline.map(x => x.n))], mxk = {}; st.timeline.forEach(x => mxk[x.n] = Math.max(mxk[x.n] || 1, x.v));
  const bars = st.timeline.map((x, k) => `<span title="${esc(x.n)}" style="height:${Math.max(8, x.v / mxk[x.n] * 100)}%;background:${COLS[names.indexOf(x.n) % COLS.length]};opacity:${x.w === 'E' ? .35 : 1}"></span>`).join('');
  const eff = Object.entries(st.effect).filter(([, v]) => v), effT = eff.reduce((a, [, v]) => a + v, 0);
  const mus = Object.entries(st.musc).sort((a, b) => b[1] - a[1]), mm = mus.length ? mus[0][1] : 1;
  return `<div class="stx">
    <div class="row" style="gap:14px">${ring(st.score)}<div style="flex:1"><b style="font-size:17px">${st.label}</b><div class="mu small">Score de séance /100 · séries faites ${Math.round(st.completion * 100)}\u202f%${st.prog != null ? ` · ${st.prog >= 0 ? '+' : ''}${Math.round(st.prog)} % vs dernière fois` : ''}</div></div></div>
    <div class="grid3" style="margin-top:12px">
      <div class="kpi"><div class="l">Durée</div><div class="v">${st.dur ? hmin(Math.round(st.dur / 60)) : '—'}</div></div>
      <div class="kpi"><div class="l">Temps actif${st.density != null ? ' · ' + st.density + '\u202f%' : ''}</div><div class="v">${hmin(Math.max(1, Math.round(st.active / 60)))}</div></div>
      <div class="kpi"><div class="l">Séries</div><div class="v">${st.sets}</div></div>
      <div class="kpi"><div class="l">${st.vol ? 'Volume' : 'Répétitions'}</div><div class="v">${st.vol ? nf(st.vol) + '<small> kg</small>' : st.reps}</div></div>
      <div class="kpi"><div class="l">${st.vol ? 'Répétitions' : 'Gainage'}</div><div class="v">${st.vol ? st.reps : st.secs ? mmss(st.secs) : '—'}</div></div>
      <div class="kpi"><div class="l">Calories</div><div class="v">${K ? '≈' + K.k : '—'}</div></div></div>
    ${st.prs.length ? `<h3 class="sec">🏅 Records</h3>${st.prs.map(p => `<div class="pr">${esc(p)}</div>`).join('')}` : ''}
    <h3 class="sec">Déroulé des séries <span class="mu tiny" style="text-transform:none;letter-spacing:0">hauteur = effort de la série</span></h3><div class="tl">${bars}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px 12px;margin-top:6px">${names.map((n, k) => `<span class="mu tiny"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${COLS[k % COLS.length]};margin-right:4px"></i>${esc(n)}</span>`).join('')}</div>
    ${eff.length ? `<h3 class="sec">Effet de la séance</h3><div class="effbar">${eff.map(([k, v], i) => `<span style="flex:${v};background:${['#f43f5e', 'var(--ac)', '#38bdf8', '#818cf8'][Object.keys(st.effect).indexOf(k)]}"></span>`).join('')}</div>
      <div class="row" style="flex-wrap:wrap;gap:4px 12px;margin-top:6px">${eff.map(([k, v]) => `<span class="small"><b>${k}</b> <span class="mu">${Math.round(v / effT * 100)} %</span></span>`).join('')}</div>
      <p class="mu tiny" style="margin:4px 0 0">Force : 1–5 reps lourdes · Hypertrophie : 6–15 · Endurance musculaire : 16 et plus.</p>` : ''}
    ${mus.length ? `<h3 class="sec">Muscles travaillés <span class="mu tiny" style="text-transform:none;letter-spacing:0">séries</span></h3>${mus.map(([g, n]) => `<div class="mrow"><span>${g}</span><div class="pbar" style="flex:1"><i style="width:${n / mm * 100}%"></i></div><b>${Math.round(n * 10) / 10}</b></div>`).join('')}` : ''}
    <h3 class="sec">Par exercice</h3>${st.items.map(x => `<div class="mrow" style="align-items:flex-start"><span style="flex:1;min-width:0"><b>${esc(x.n)}</b><div class="mu tiny">${x.sets} séries · ${x.kgs ? nf(x.vol) + ' kg · 1RM ≈ ' + Math.round(x.best) + ' kg' : x.timed ? x.secs + ' s · meilleure ' + x.best + ' s' : x.reps + ' reps · meilleure série ' + x.best}</div></span>${x.delta != null ? `<span class="pill ${x.delta >= 0 ? 'ok' : 'dan'}">${x.delta >= 0 ? '▲' : '▼'} ${Math.abs(x.delta)} %</span>` : '<span class="pill">1re fois</span>'}</div>`).join('')}
    <div class="grid2" style="margin-top:12px">
      <div class="kpi"><div class="l">Repos moyen</div><div class="v" style="font-size:19px">${st.restRatio != null ? restTxt(Math.round(st.restRatio * st.restPlanned / 5) * 5) : '—'}${st.restPlanned ? `<small> prévu ${restTxt(st.restPlanned)}</small>` : ''}</div></div>
      <div class="kpi"><div class="l">Récupération</div><div class="v" style="font-size:19px">≈ ${st.recovery} h<small> charge ${st.load}</small></div></div></div>
    <h3 class="sec">💡 Conseils</h3>${st.tips.map(t => `<div class="tipx">${esc(t)}</div>`).join('')}
  </div>`;
}
// v19.0 : exercices de la séance tels qu’ils seront proposés (charges, séries, allègements) — sert au lancement ET à l’aperçu
function liveItems(sess, opt = {}) {
  const progItems = sess.items && sess.items.some(it => typeof it.sets === 'number');
  let items = sess.items && !progItems ? sess.items.map(it => ({ mv: it.mv, n: it.n, rest: it.rest ?? 90, ...(it.ss ? { ss: true } : {}), ...(it.rv ? { rv: 1 } : {}), ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.rir != null ? { rir: it.rir } : {}), ...(it.soin ? { soin: it.soin } : {}), ...(it.matNote ? { matNote: it.matNote } : {}), ...(it.again ? { again: it.again } : {}), ...(it.iso ? { iso: 1 } : {}), sets: (it.sets || []).map(z => { const q = { ...z, done: false }; delete q.tp; return q; }) })) : null;
  if (progItems) items = sess.items.map(it => ({ mv: it.mv, ...(coachSets(it) ? { co: 1, ...(it.ss ? { ss: true } : {}), ...(it.cs.some(c => c.kg) ? { cp: 1, sug: { why: '🎓 Charge choisie par ton coach' } } : {}) } : {}), rest: it.rest ?? 90, target: it.test ? 0 : it.reps || 0, ...(it.tempo ? { tempo: it.tempo } : {}), ...(it.iso ? { iso: 1 } : {}), ...(it.soin ? { soin: it.soin } : {}), ...(it.matNote ? { matNote: it.matNote } : {}), ...(it.again ? { again: it.again } : {}), ...(it.pyrReps ? { pyr: 1 } : {}), ...(it.test ? { test: 1 } : {}), ...(it.rir != null ? { rir: it.rir } : {}), ...(it.rm ? { rm: it.rm } : {}), ...(it.rx ? { rx: it.rx } : {}), ...(it.amrap ? { amrap: 1 } : {}), ...(it.eo ? { eo: it.eo } : {}), ...(it.ed ? { ed: it.ed } : {}), sets: coachSets(it) || Array.from({ length: it.sets }, (_, k) => it.sec ? { sec: it.sec, done: false } : { reps: it.pyrReps ? it.pyrReps[k] ?? it.reps : it.reps, kg: '', done: false }) }));
  if (items && !opt.tplMode) edKeep(items, () => liveTune(items, opt.src));
  return items;
}
function liveTune(items, src) { applySuggestions(items); rmApply(items); applyDeload(items); if (typeof applyRepShift === 'function') { applyRepShift(items); if (src && src.type === 'prog') applyWeekAdj(items); applySeason(items); } return repKg(items); }
// la séance prête à être faite, ici ou sur la montre
function liveObj(sess, opt = {}) {
  const o = { sport: sess.sport, nom: sess.nom, items: liveItems(sess, opt),
    blocks: sess.blocks ? sess.blocks.map(b => ({ ...b, done: false })) : null, start: Date.now(), src: opt.src && opt.src.type === 'prog' && S.prog ? { ...opt.src, pu: pgU(S.prog) } : opt.src || null, warm: sess.items ? warmMin(sess.items.length ? asLive(sess, opt) : { ...sess, items: [] }) : null, tplMode: !!opt.tplMode, dist: sess.dist || '', gw: sess.gw || null };
  if (o.items && o.src && o.src.type === 'prog') o.items.forEach(it => { it.pl = it.ed ? it.ed.pl : plOf(it); it.pm = it.ed ? it.ed.f : it.mv; }); // prévu, gardé pour comparer avec ce qui est fait
  return o;
}
function startLive(sess, opt = {}) {
  if (sess && sess.bike && !(opt || {}).tplMode) return bkGo({ ...sess, src: opt.src && opt.src.type === 'prog' && S.prog ? { ...opt.src, pu: pgU(S.prog) } : opt.src || null });
  if (!opt.guarded && !opt.tplMode && typeof guardSession === 'function') { sess = guardSession(sess, opt); opt = { ...opt, guarded: 1 }; }
  if (sess.careWarn && !opt.careOk && !opt.tplMode) { const w = sess.careWarn; careAsk(sess.nom || 'Cette séance', w).then(o => { if (o) startLive(sess, { ...opt, careOk: 1 }); }); return; }
  if (!opt.skipPrep && !opt.tplMode && sess.items && sess.items.length && (S.prepSheet !== false || WT_FORCE || wtCan(sess))) return prepSheet(sess, opt);
  closeSheet();
  L = liveObj(sess, opt);
  document.body.style.overflow = 'hidden'; renderLive(); if (!L.tplMode) { haptic([20, 30, 40]); mvAnim($('#live'), [{ transform: 'translateY(34px)' }, { transform: 'none' }], 220); if (S.voice) { vxLoad('base'); vxLoad('noms'); } say('C’est parti : ' + (L.nom || SPORTS[L.sport].nom)); } if (sess.painRemoved && sess.painRemoved.length) setTimeout(() => toast(`🛡️ Adapté pour protéger : ${(sess.painZones || []).map(z => (typeof H_ZONES === 'function' && H_ZONES()[z] || z).toLowerCase()).join(', ')} — ` + sess.painRemoved.slice(0, 3).join(' · '), 5000), 1500); if (sess.healthSwap && sess.healthSwap.length) setTimeout(() => toast(`🛡️ ${sess.healthSwap.length} adaptation${sess.healthSwap.length > 1 ? 's' : ''} pour toi : ${fem(sess.healthSwap[0])}${sess.healthSwap.length > 1 ? '…' : ''}`, 4500), 2300); if (sess.healthWarn && sess.healthWarn.length) setTimeout(() => toast(`⚠️ Déconseillé avec ta blessure ou ta douleur : ${sess.healthWarn.slice(0, 3).join(', ')}. Touche ⇄ pour remplacer.`, 6000), 1500); if (sess.phase && PH[sess.phase]) setTimeout(() => toast(PH[sess.phase][0] + ' Phase ' + PH[sess.phase][1] + ' : séance ajustée', 3000), 3200); clearInterval(liveTick); liveTick = setInterval(() => { const c = $('#liveClock'); if (c) c.textContent = mmss(liveMs() / 1000); }, 1000);
  awakeOn(); // l’écran ne se verrouille pas pendant la séance
}
// v19.3 : pause en séance guidée — chrono figé, repos arrêté ; la durée enregistrée exclut la pause
function liveMs() { return L ? (L.pause || Date.now()) - L.start : 0; }
function livePause() { if (!L) return; if (L.pause) { L.start += Date.now() - L.pause; L.pause = 0; toast('▶️ C’est reparti'); } else { L.pause = Date.now(); restStop(); toast('⏸ Séance en pause : le chrono est arrêté'); } renderLive(); }
function renderLive() {
  setTimeout(kgTip, 1800);
  let el = $('#live'); if (!el) { el = document.createElement('div'); el.id = 'live'; el.className = 'live'; document.body.appendChild(el); } el.classList.toggle('bigmode', !!S.big); el.classList.add('v2');
  const sp = SPORTS[L.sport], force = !!L.items, hasKg0 = L.sport === 'muscu';
  let h = `<div class="lh lh2"><div class="lh-row"><button class="back btn sm ghost" onclick="quitLive()" aria-label="Quitter">${ic('x')}</button><span class="lh-sp">${sp.ic} ${sp.nom}${L.tplMode ? ' · séance type' : ''}</span><span style="flex:1"></span>
    ${S.easy && !L.tplMode ? `<button class="icob" onclick="lexiqueSheet()" aria-label="Lexique">${ic('help')}</button>` : ''}${L.tplMode || !L.items || S.easy ? '' : `<button class="icob" onclick="duoToggle()" aria-label="Mode partenaire" aria-pressed="${!!L.duo}" style="${L.duo ? 'background:rgba(167,139,250,.25)' : ''}">${ic('users')}</button>`}${L.tplMode ? '' : `<button class="icob" id="vBtn" onclick="sndSheet()" aria-label="Son de la séance">${sndIc()}</button>${L.tplMode ? '' : `<button class="icob" onclick="painForm()" aria-label="Signaler une douleur" title="Signaler une douleur">${ic('aid')}</button>`}`}${L.tplMode ? '' : `<span class="svpill" id="svPill" title="Chaque série est sauvegardée automatiquement">💾 ✓</span><button class="icob" onclick="livePause()" aria-label="${L.pause ? 'Reprendre' : 'Mettre en pause'}">${ic(L.pause ? 'play' : 'pause')}</button>`}<button class="btn sm ${L.tplMode || !force || L.items.every(it => it.sets.every(z => z.done)) ? 'pri' : ''} lh-fin" onclick="finishLive()" aria-label="${L.tplMode ? 'Enregistrer' : 'Terminer la séance'}"><span class="lh-fin-i">${ic('check')}</span><span class="lh-fin-t">${L.tplMode ? 'Enregistrer' : 'Terminer'}</span></button></div>
    <div class="lh-nm"><input class="in lh-name" value="${esc(L.nom)}" onchange="L.nom=this.value" aria-label="Nom de la séance" placeholder="Nom de la séance">${L.tplMode ? '' : `<span class="clock" id="liveClock">${mmss(liveMs() / 1000)}</span>`}</div>${liveProg()}${wdPill()}</div>`;
  if (L.pause) h += `<div class="card" style="margin:10px 16px;border-color:rgba(34,197,94,.6);text-align:center"><b>⏸ Séance en pause</b><div class="mu small">Le chrono est arrêté. Reprends quand tu veux.</div><button class="btn pri w" style="margin-top:8px" onclick="livePause()">▶️ Reprendre</button></div>`;
  if (force) {
    h += L.items.map((it, i) => {
      const last = lastPerf(it.mv), m = mvById(it.mv), timed = it.sets.some(z => z.sec != null);
      const tag = ssTag(i), bw = hasKg0 && m && (m.mat === 'Aucun' || (/^aucun/i.test(m.mat || '') && noWeights())) && !it.lest && !it.sets.some(z => +z.kg > 0), hasKg = hasKg0 && !bw; /* poids du corps : pas de colonne kg, sauf lest */
      const own = `${rirPill(it)}${L.tplMode || typeof jbLivePill !== 'function' ? '' : jbLivePill(it)}${it.pyr ? '<span class="pill ok">🔺 Pyramide : monte puis redescends</span>' : it.test ? '<span class="pill warn">🏁 Test : le maximum de répétitions propres</span>' : ''}`, wu = !L.tplMode && hasKg && it.sets[0] ? warmup(it.mv, +it.sets[0].kg) : '';
      return `${i === 0 ? warmCard() : ''}<div class="ex ${tag ? 'ss' : ''} ${tag && !it.ss ? 'ssend' : ''}">${tag ? `<span class="sstag">🔗 ${tag}</span>` : ''}<div class="eh">${m ? `<span onclick="openMv('${it.mv}',1)" style="cursor:pointer">${mvImg(it.mv, 'thumb')}</span>` : ''}<div class="eh-t"><b onclick="openMv('${it.mv}',1)" style="cursor:pointer">${esc(mvName(it))}</b>${last && !L.tplMode ? `<div class="last">${esc(lastTxt(it).replace(' : ', '\u00a0: '))}</div>` : ''}</div>${m ? `<button class="eh-i" onclick="openMv('${it.mv}',1)" aria-label="Comment faire : ${esc(mvName(it))}">${ic('info')}</button>` : ''}</div>
        <div class="ex-c"><span class="ex-a">${S.easy && !(typeof vaFkOf === 'function' && vaFkOf(it.mv)) ? '' : `<button class="cb sq" onclick="camPick(${i})" aria-label="Caméra : analyser ou filmer la série">${ic('cam')}</button>`}<button class="cb sq" onclick="swapSheet(${i})" aria-label="Remplacer">${ic('swap')}</button><button class="cb sq" onclick="L.items.splice(${i},1);renderLive()" aria-label="Supprimer">${ic('trash')}</button></span>${it.rv ? '' : `<span class="stepper rs"><button onclick="liveRest(${i},-15)" aria-label="Moins de repos">−</button><span class="rs-v"><b id="lr${i}">${restTxt(it.rest || 0)}</b><small>repos</small></span><button onclick="liveRest(${i},15)" aria-label="Plus de repos">+</button></span>`}</div>
        <div class="ex-m">${tempoAdd(i)}<button class="cb rv-tg" onclick="rvToggle(${i})" title="Repos identique entre chaque série, ou réglé série par série">${ic('timer')}${it.rv ? 'Repos par série' : 'Repos identique'}</button></div>
        ${own.trim() ? `<div class="ex-p">${own}</div>` : ''}${tempoRow(i)}${it.again && !L.tplMode ? `<div class="mu tiny" style="margin:0 0 5px">🔁 ${esc(it.again)}</div>` : ''}${it.matNote && !L.tplMode ? `<div class="mu tiny" style="margin:0 0 5px;color:#fbbf24">🧰 ${esc(it.matNote)}</div>` : ''}${it.soin && !L.tplMode ? `<div class="mu tiny" style="margin:0 0 5px;color:#38bdf8">🩹 Soin (${esc(String(it.soin).toLowerCase())}) : ${it.mv === 'alphabet' ? 'dessine les lettres de A à Z avec chaque pied, sans douleur (≤ 3/10).' : 'charge légère, sans douleur (≤ 3/10).'}</div>` : ''}${it.iso && !L.tplMode ? '<div class="mu tiny" style="margin:0 0 5px">🧱 Isométrie lourde : pousse fort (7-8/10) et tiens immobile ; douleur au tendon ≤ 3/10.</div>' : ''}${it.rx && !it.sug ? `<div class="last" style="color:#a5b4fc">${esc(it.rx)}</div>` : ''}${!L.tplMode && stagnation(it.mv) ? `<div class="sug down" onclick="stagnationSheet('${it.mv}')" style="cursor:pointer">📉 Stagne depuis 3 séances : touche pour les solutions</div>` : ''}${it.sug && !L.tplMode ? `<div class="sug ${it.sug.up ? 'up' : it.sug.down ? 'down' : ''}">${esc(it.sug.why.replace('toutes les séries réussies la dernière fois', 'tout réussi la dernière fois'))}${it.sug.next ? ` <button class="btn sm pri" style="margin-left:6px;padding:4px 10px" onclick="switchMv(${i},'${it.sug.next}')">Passer</button>` : ''}</div>` : ''}${wu ? `<div class="last">${esc(wu.replace(' conseillé', '').replace(' (20 kg)', '').replace(/ kg(?= ·)/g, '').replace(/ kg$/, '').replace(/ · /g, ', '))}</div>` : ''}
        ${repHint(it.mv) ? `<div class="mu tiny" style="margin:0 0 5px">Répétitions ${esc(repHint(it.mv))}</div>` : ''}
        ${it.sets.map((z, j) => `${setLine(i, j, timed, hasKg, m)}${tempoTag(i, j)}${feelRow(i, j)}${cardRow(i, j)}${L.tplMode ? '' : duoRow(i, j, timed, hasKg)}${it.rv ? `<div class="srest"><span class="mu tiny">⏱️ Repos après la série ${j + 1}</span><span class="stepper sm"><button onclick="setRestAdj(${i},${j},-15)">−</button><span id="sr${i}_${j}">${restTxt(setRest(it, j))}</span><button onclick="setRestAdj(${i},${j},15)">+</button></span></div>` : ''}`).join('')}
        <div class="ex-m ex-s"><button class="cb" onclick="addSet(${i})" aria-label="Ajouter une série">+ Série</button>${it.sets.length > 1 ? `<button class="cb" onclick="setDelLast(${i})" aria-label="Retirer une série">− Série</button>` : ''}${bw ? `<button class="cb" onclick="L.items[${i}].lest=1;renderLive()">+ Lest</button>` : ''}${!hasKg || !it.sets.some(z => +z.kg) ? (() => { const d = it.sets.filter(z => z.done); return d.length ? `<span class="mu tiny">Total ${itTotal(d)}${timed ? ' s' : ''}${last ? ' / ' + itTotal(last.sets) : ''}</span>` : ''; })() : ''}
        ${S.easy ? `<button class="cb" onclick="tooHard(${i})">Trop dur ?</button>` : ''}</div>${L.tplMode || S.easy ? '' : typeQuick(i, timed, hasKg)}</div>${i < L.items.length - 1 ? `<div class="between"><button class="sslink addhere" onclick="pickExo(${i + 1})">${ic('plus')}Ajouter ici</button>${S.easy ? '' : `<button class="sslink ${it.ss ? 'on' : ''}" onclick="toggleSS(${i})">${ic('link')}${it.ss ? 'Enchaîné (superset) : délier' : 'Enchaîner avec le suivant'}</button>`}</div>` : ''}`;
    }).join('');
    h += `<div style="padding:12px 16px"><button class="btn w" onclick="pickExo()">${ic('plus')}Ajouter un exercice</button>${L.items.length ? `<button class="btn w ${L.tplMode ? 'pri' : 'ghost'}" style="margin-top:8px" onclick="anaSheet('live')">🔍 Vérifier ma séance</button>` : ''}</div>`;
  } else {
    h += `<div style="padding:14px 16px">${L.tplMode ? '' : `<div class="bigclock" id="liveClock2">${mmss(liveMs() / 1000)}</div><p class="mu small" style="text-align:center;margin-top:-6px">Lance ton activité, l’écran reste allumé. Coche chaque étape.</p>${ctCard()}`}
      ${L.gw && !L.tplMode ? `<button class="btn pri w" style="margin-bottom:10px" onclick="guideWalkRun(${L.gw.join(',')})">🎧 Me guider à la voix (course / marche)</button>` : ''}${L.blocks.map((b, i) => `<div class="block ${b.done ? 'done' : ''}" ${L.tplMode ? '' : `onclick="L.blocks[${i}].done=!L.blocks[${i}].done;renderLive()"`}><span class="ck">${b.done ? ic('check') : ''}</span><div style="flex:1">
        ${L.tplMode ? `<input class="in" style="margin:0 0 6px" value="${esc(b.t)}" onchange="L.blocks[${i}].t=this.value"><textarea class="in" style="margin:0;min-height:50px" onchange="L.blocks[${i}].d=this.value">${esc(b.d)}</textarea>` : `<b>${esc(b.t)}</b><div class="mu small">${esc(b.d)}</div>`}</div>
        ${L.tplMode ? `<button class="btn sm ghost" onclick="L.blocks.splice(${i},1);renderLive()">${ic('trash')}</button>` : ''}</div>`).join('')}
      <button class="btn w" style="margin-top:10px" onclick="L.blocks.push({t:'Étape',d:''});${L.tplMode ? '' : 'L.blocks.at(-1).t=prompt(\'Étape (ex. 6 × 400 m)\')||\'Étape\';'}renderLive()">${ic('plus')}Ajouter une étape</button></div>`;
  }
  $('#live').innerHTML = h; plFixIn($('#live')); a11yFix($('#live')); if (force) liveMark(); livePersist();
  if (!force && !L.tplMode) { clearInterval(L.t2); L.t2 = setInterval(() => { const c = $('#liveClock2'); if (c) c.textContent = mmss(liveMs() / 1000); else clearInterval(L.t2); }, 1000); }
}
function addSet(i) { const s = L.items[i].sets, p = s.at(-1) || { reps: 10, kg: '' }; s.push(p.sec != null ? { sec: p.sec } : { reps: p.reps, kg: p.kg }); if (L.items[i].rv) s.at(-1).r = p.r ?? L.items[i].rest ?? 90; renderLive(); }
// saisie d'une série : virgule acceptée, valeurs bornées, confirmation si la charge est très au-dessus de l'habitude
async function setIn(i, j, f, el) {
  const it = L.items[i], z = it.sets[j], raw = String(el.value).trim().replace(',', '.'), back = () => { el.value = z[f] === '' || z[f] == null ? '' : String(z[f]).replace('.', ','); };
  if (raw === '') { z[f] = f === 'kg' ? '' : z[f]; if (f === 'kg') liveSaved(); return back(); }
  let n = +raw; if (!isFinite(n) || n < 0) { toast('Valeur invalide'); return back(); }
  if (f === 'reps') { n = Math.round(n); if (n > 500) { toast('500 répétitions maximum par série'); return back(); } }
  if (f === 'sec') { n = Math.round(n); if (n < 1 || n > 3600) { toast('Entre 1 s et 1 h'); return back(); } }
  if (f === 'kg') {
    n = Math.round(n * 4) / 4; if (n > 500) { toast('500 kg maximum : vérifie la charge'); return back(); }
    const prev = Math.max(0, ...S.sessions.flatMap(s => (s.items || []).filter(x => x.mv === it.mv).flatMap(x => x.sets.filter(q => q.done && +q.kg).map(q => +q.kg))));
    if (prev && n > prev * 1.6 + 10 && !await ask(`${String(n).replace('.', ',')} kg, c’est bien plus que ton maximum sur cet exercice (${String(prev).replace('.', ',')} kg). Confirmer ?`)) return back();
  }
  const old = z[f]; z[f] = n; back(); if (el.style) nFit(el);
  // charge modifiée : on la reporte sur les séries suivantes pas encore faites qui suivaient l'ancienne valeur (ou vides)
  if (f === 'kg' && +old !== n && z.w !== 'E') { let c = 0; it.sets.forEach((q, k) => { if (k > j && !q.done && q.w !== 'E' && q.w !== 'D' && (q.kg === '' || q.kg == null || +q.kg === +old)) { q.kg = n; c++; const e = document.querySelector(`[data-kg="${i},${k}"]`); if (e) { e.value = String(n).replace('.', ','); nFit(e); } } }); if (c) toast(`${String(n).replace('.', ',')} kg reporté sur ${c > 1 ? 'les ' + c + ' séries suivantes' : 'la série suivante'}`, 1600); }
  liveSaved();
}
// série au temps : mise en place jusqu’à p, puis tenue jusqu’à e (heures en ms) ; fol = lancée par la montre, qui la validera
function holdGo(i, j, p, e, fol) {
  const M = L, it = L.items[i], z = it.sets[j];
  const fini = () => { if (L !== M || z.done) return; cadOff(); cardAfter(it, z); z.done = true; z.t = Date.now(); i = L.items.indexOf(it); if (i < 0) return; renderLive(); setDoneFx(i, j); restCheckLong(i, j); afterSet(i, j); };
  const go = () => { const n = Date.now(); if (n < p - 700) { p = n; e = n + z.sec * 1000; fol = 0; } countdown(Math.max(1, Math.ceil((e - n) / 1000)), mvName(it), () => { const t = Date.now(); if (fol && t >= e - 700) return void setTimeout(fini, WLK && WLK.ph ? 4000 : 0); if (fol) z.sec = Math.max(1, Math.round((t - p) / 1000)); fini(); }); rest.end = e; rest.h = [it, j, p, e]; cadOn(cardSpm(it, z)); };
  const pr = Math.ceil((p - Date.now()) / 1000); if (pr <= 0) return go(); countdown(pr, 'Mets-toi en place', go); rest.end = p; rest.h = [it, j, p, e];
}
function toggleSet(i, j) {
  const ae = document.activeElement; if (ae && ae.tagName === 'INPUT' && ae.blur) ae.blur(); // une saisie en cours est prise en compte et le clavier se ferme
  if (L && L.pause) livePause(); // valider une série relance la séance
  const it = L.items[i], z = it.sets[j];
  if (z.sec != null && !z.done) { const p = Date.now() + (S.prepSec ?? 5) * 1000; return holdGo(i, j, p, p + z.sec * 1000); }
  if (!z.done && z.sec == null && !(+z.reps >= 1)) { toast('Indique d’abord le nombre de répétitions'); return; }
  z.done = !z.done; if (z.done) { z.t = Date.now(); if (it.tempo) z.tp = tpOn(it) ? 1 : 0; } else { delete z.t; delete z.tp; L.cur = [i, j]; } renderLive(); if (z.done) { setDoneFx(i, j); restCheckLong(i, j); afterSet(i, j); toast(`✓ ${mvName(it)} · série ${j + 1}${+z.reps ? ' · ' + z.reps + ' rép.' : ''}`, 1500); }
}
// marque la série si c’est un record (1 = nouveau, 2 = encore amélioré, 0 = non). v18.7 : les séries déjà validées de la séance comptent aussi
function prMark(it, z, items) {
  if (!z.kg || !z.reps) return 0; const v = e1rm(+z.kg, +z.reps), slow = setSlow(it, z); let best = 0, cur = 0, celebrated = false;
  S.sessions.forEach(s => (s.items || []).forEach(x => { if (x.mv === it.mv) x.sets.forEach(q => { if (q.done && q.kg && q.reps && setSlow(x, q) === slow) best = Math.max(best, e1rm(+q.kg, +q.reps)); }); }));
  items.forEach(x => { if (x.mv === it.mv) x.sets.forEach(q => { if (q !== z && q.done && q.kg && q.reps && setSlow(x, q) === slow) { cur = Math.max(cur, e1rm(+q.kg, +q.reps)); if (q.pr) celebrated = true; } }); });
  if (!(best && v > Math.max(best, cur) + 0.01 && v <= best * 1.6 + 20 && !z.pr)) return 0;
  z.pr = true; items.forEach(x => { if (x.mv === it.mv) x.sets.forEach(q => { if (q !== z) q.pr = false; }); }); // un seul record par exercice et par séance : le meilleur
  return celebrated ? 2 : 1;
}
function setDoneFx(i, j) {
  haptic(15); liveSaved();
  const rows = $$('#live .ex')[i] ? $$('#live .ex')[i].querySelectorAll('.set:not(:first-of-type)') : [], row = [...$$('#live .ex')[i].querySelectorAll('.set')].filter(r => r.querySelector('.n'))[j];
  if (row) row.classList.add('pop');
  const it = L.items[i], z = it.sets[j];
  if (it.sets.every(s => s.done)) { const card = $$('#live .ex')[i]; card && card.classList.add('allDone'); }
  // record : meilleur 1RM estimé jamais fait sur ce mouvement
  const r = prMark(it, z, L.items);
  if (r === 2) toast(`🏅 Record encore amélioré : 1RM ≈ ${Math.round(e1rm(+z.kg, +z.reps))} kg`, 2500);
  else if (r) { confetti(70); toast(`🏅 Nouveau record${setSlow(it, z) ? ' en tempo' : ''} sur ${mvName(it)} ! 1RM ≈ ${Math.round(e1rm(+z.kg, +z.reps))} kg`, 3500); haptic([30, 40, 30]); }
  liveNext(i, j); // l’écran passe tout seul à la suite
}
const setTx1 = z => z.sec != null ? `, ${secTxt(+z.sec || 0)}` : +z.reps ? `, ${z.reps}${+z.kg ? ` × ${kgTxt(+z.kg)} kg` : ' répétitions'}` : '';
function nextLabel(i, j) { const ns = nextSet(i, j); return ns ? `${ns[0] === i ? '' : mvName(L.items[ns[0]]) + ', '}série ${ns[1] + 1}${setTx1(L.items[ns[0]].sets[ns[1]])}${ssTag(ns[0]) ? ' (' + ssTag(ns[0]) + ')' : ''}${tpOn(L.items[ns[0]]) ? ' · 🎵 en tempo' : ''}` : 'Dernière série faite 💪'; }
// at : position où insérer (bouton « Ajouter ici » entre deux exercices) ; sinon à la fin
// v19.5 : insère à la position choisie ; au milieu d’un superset, le nouvel exercice rejoint l’enchaînement
function liveInsert(it) {
  const at = LX.at; if (at == null || at >= L.items.length) { L.items.push(it); return; }
  if (at > 0 && L.items[at - 1].ss) it.ss = true; L.items.splice(at, 0, it); LX.at = at + 1; livePersist();
}
function pickExo(at) {
  LX.at = Number.isInteger(at) ? at : null; LX.added = 0; LX.ids = []; LX.q = ''; LX.mode = 'quick'; LX.path = []; LX.qz = 'all'; LX.more = false;
  sheet(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Ajouter des exercices</h2><button class="btn sm pri" id="pkDone" onclick="closeSheet()">Terminé</button></div>
    <p class="mu tiny" style="margin:4px 2px 0">Touche autant d’exercices que tu veux : ils s’ajoutent à la séance.</p>${libExplorer('pick')}
    <button class="li" style="margin-top:10px" onclick="myExoForm(null, LX.q, 1)"><span class="em">✍️</span><span class="t"><b>Créer mon exercice</b><small>Introuvable dans la bibliothèque ? Ajoute-le, il sera gardé pour les prochaines fois</small></span>${ic('plus')}</button>`);
}
async function quitLive() {
  if (!L) return; if (L.tplMode) { PEN_GO = null; endLive(); return; }
  if (L.wk && wtOn()) { if (await ask('Arrêter de suivre sur le téléphone ?\n\nLa séance continue sur ta montre et arrivera ici à la fin. Pour l’enregistrer maintenant, touche plutôt « Terminer ».', { ok: 'Arrêter de suivre', no: 'Continuer', danger: false }) && L) wdLeave(); return; }
  const n = L.items ? L.items.reduce((a, it) => a + it.sets.filter(z => z.done).length, 0) : (L.blocks || []).filter(b => b.done).length;
  const ok = await ask(n ? `Quitter sans enregistrer ?

${n} ${n > 1 ? 'séries validées seront perdues' : 'série validée sera perdue'}. Pour les garder, touche plutôt « Terminer ».` : 'Quitter la séance ?\n\nRien n’a encore été validé : rien ne sera enregistré.', { ok: 'Quitter', no: 'Continuer la séance' });
  if (ok && L) { PEN_GO = null; endLive(); toast('Séance abandonnée'); }
}
function endLive() { if (L && L.wt) wtDone(L.wt.k); wdStop(); liveClear(); clearInterval(liveTick); clearInterval(L && L.t2); restStop(); awakeOff(); L = null; const el = $('#live'); if (el) el.remove(); document.body.style.overflow = ''; }
// v18.5 (lois UX) — gradient d'objectif : la barre avance à chaque série validée, et « plus que N » quand la fin approche
function liveProg() {
  if (!L || !L.items || L.tplMode) return ''; const W = L.items.filter(it => !(typeof isWarm === 'function' && isWarm(it))).flatMap(it => it.sets.filter(z => z.w !== 'E')), n = W.length, d = W.filter(z => z.done).length; if (!n) return '';
  const left = n - d, pct = Math.round(d / n * 100);
  return `<div class="lprog" id="lprog"><div class="lprog-bar"><i style="width:${pct}%"></i></div><span>${left === 0 ? '✅ Tout est fait : touche Terminer' : left <= 3 && d ? `🔥 Plus que ${left} série${left > 1 ? 's' : ''} !` : `${d}/${n} séries`}</span></div>`;
}
// pic-fin : ce qu'on retient d'une séance, c'est son meilleur moment et sa fin → on montre d'abord les victoires
function finHighlights() {
  const H = [];
  if (L.items) {
    const P = []; L.items.forEach(it => it.sets.forEach(z => { if (z.pr && z.done) P.push(`${esc(mvName(it))} · ${z.kg ? fr(+z.kg, 1) + ' kg × ' + z.reps : z.reps + ' reps'}`); }));
    if (P.length) H.push(`<div class="fin-hl gold"><span>🏆</span><div><b>${P.length > 1 ? P.length + ' records battus' : 'Nouveau record'}</b><div class="small">${P.slice(0, 3).join('<br>')}</div></div></div>`);
    const vol = items => items.reduce((a, it) => a + (it.sets || []).filter(z => z.done && z.w !== 'E').reduce((b, z) => b + (+z.kg || 0) * (+z.reps || 0), 0), 0), v = vol(L.items);
    const prev = S.sessions.filter(s => s.items && s.nom && s.nom === L.nom).at(-1), pv = prev ? vol(prev.items) : 0;
    if (v && pv) { const dv = Math.round((v / pv - 1) * 100); if (dv >= 2) H.push(`<div class="fin-hl"><span>📈</span><div><b>+${dv} % de volume</b><div class="small">par rapport à la dernière fois (${Math.round(v).toLocaleString('fr-FR')} kg soulevés)</div></div></div>`); }
    else if (v) H.push(`<div class="fin-hl"><span>💪</span><div><b>${Math.round(v).toLocaleString('fr-FR')} kg soulevés</b><div class="small">au total sur la séance</div></div></div>`);
  }
  // ce qui reste pour atteindre l'objectif suivant (semaine, programme)
  if (L.src && L.src.type === 'prog' && typeof progPlan === 'function') { const P = progPlan(); if (P) { const left = careSlow() ? weekGoal() - weekStats().n - 1 : (P.inWk.length || P.perWk) - P.doneWk - 1; H.push(`<div class="fin-hl"><span>🎯</span><div><b>${left > 0 ? `Plus que ${left} séance${left > 1 ? 's' : ''} ${duoOn() ? `pour finir la semaine ${P.wk + 1}` : 'cette semaine'}` : careSlow() ? 'Rythme de la semaine tenu : place au repos' : `Semaine ${P.wk + 1} du programme bouclée !`}</b><div class="small">${esc(P.p.nom)}</div></div></div>`); } }
  const n = S.sessions.filter(s => s.date.slice(0, 7) === today().slice(0, 7)).length + 1; if (H.length < 3) H.push(`<div class="fin-hl"><span>📅</span><div><b>${n}${n === 1 ? 're' : 'e'} séance du mois</b><div class="small">${(() => { const k = streak() + (S.sessions.some(s => s.date === today()) ? 0 : 1); return k > 1 ? `${k} jours d’affilée` : 'Chaque séance compte'; })()}</div></div></div>`);
  return `<div class="fin-hls">${H.join('')}</div>`;
}
// v19.3 : une « séance » de quelques secondes ne doit ni gonfler les totaux, ni débloquer de badge sans que tu le décides
async function shortOk(sec) { if (!(sec < 120)) return true; return ask(`Séance très courte (${fmtClock(Math.round(sec))})\n\nSi tu l’enregistres, elle reste dans ton historique avec sa vraie durée, mais ne compte ni dans ta série de jours, ni dans tes objectifs, ni dans tes badges.`, { ok: 'Enregistrer', no: 'Ne pas enregistrer', danger: false }); }
async function finishLive() {
  if (CT) ctStop();
  const sp = SPORTS[L.sport], dur = exactDur(liveMs() / 1000); L.secR = Math.round(liveMs() / 1000);
  if (L.tplMode) { const nom = L.nom.trim() || sp.nom, t = toTemplate({ sport: L.sport, items: L.items, blocks: L.blocks, dist: +L.dist || null }, nom), k = L.editId ? S.templates.findIndex(x => x.id === L.editId) : -1; if (k >= 0 && S.templates[k].co) t.co = 1; if (k >= 0) { t.id = L.editId; S.templates[k] = t; } else S.templates.push(t); save(); endLive(); render(); toast(k >= 0 ? 'Séance type modifiée ✏️' : 'Séance type enregistrée 💾'); if ((t.items || []).length) setTimeout(() => anaSheet(t.id), 500); return; } // analyse automatique de la séance créée
  const doneSets = L.items ? L.items.reduce((a, it) => a + it.sets.filter(z => z.done).length, 0) : 1;
  if (!L.items && !L.tplMode && !(L.blocks || []).some(b => b.done) && !(await shortOk(liveMs() / 1000))) { PEN_GO = null; endLive(); return toast('Séance non enregistrée'); }
  if (L.items && !doneSets) {
    // rien de coché : on ne peut pas enregistrer une séance vide → on le dit clairement et on propose de sortir
    if (await ask('Aucune série validée\n\ncoche au moins une série (✓) pour enregistrer la séance, ou abandonne-la.', { ok: 'Abandonner la séance', no: 'Continuer' })) { PEN_GO = null; endLive(); toast('Séance abandonnée'); }
    return;
  }
  sheet(`${S.manga === false ? objArt('casque', 'fin-obj', 'pop') : ''}${S.manga === false ? '<h2>Bravo ! 🎉</h2>' : bogB(['VICTOIRE', 'Séance terminée. Tu as gagné ce combat.'], { cls: 'slam', tag: 'SÉANCE TERMINÉE' })}<p class="mu small">${L.items ? doneSets + ' séries validées · ' : ''}${hmin(dur)}</p>
    ${finHighlights()}${L.items ? '<div id="fiStats"></div>' : ''}
    <div class="grid2"><label class="f">Durée réalisée (min)<input class="in" type="number" step="0.1" inputmode="decimal" id="fiT" value="${dur}" data-v0="${dur}" oninput="fiKcal()">${L.secR < 120 ? `<small class="mu">${L.secR} s réelles</small>` : ''}</label>${sp.dist ? `<label class="f">Distance (${sp.dist})<input class="in" type="number" step="0.01" inputmode="decimal" id="fiD" value="${L.dist || ''}" oninput="fiKcal()"></label>` : '<span></span>'}</div>
    ${sp.deniv ? '<label class="f">Dénivelé + (m)<input class="in" type="number" id="fiE"></label>' : ''}
    ${rpeField('fiR', undefined, 0, 'Facultatif, mais utile : il sert à estimer ta charge et ta forme.')}
    <p class="mu small" id="fiK" onclick="kcalInfo()" style="margin:6px 0 0"></p>${painHtml()}${typeof jbFinishPainHtml === 'function' ? jbFinishPainHtml() : ''}
    <details class="fin-more"><summary>Plus : articulations, retour au calme, notes, séance type</summary>
    ${typeof jbFinishHtml === 'function' ? jbFinishHtml() : ''}${L.items ? coolHtml(L.items) : ''}
    <label class="f">Notes<textarea class="in" id="fiN" placeholder="Sensations, douleurs…"></textarea></label>
    <label class="row" style="margin-top:14px;gap:10px;font-weight:650"><input type="checkbox" id="fiTpl" style="width:22px;height:22px;accent-color:var(--ac)"> Enregistrer comme séance type</label></details>
    <button class="btn ghost w" style="margin-top:10px" onclick="saveLive();setTimeout(()=>zenGo('calme',3),700)">🌿 Enregistrer + 3 min de retour au calme guidé</button>
    <div class="cta-dock"><button class="btn pri w big-cta" onclick="saveLive()">${ic('check')}Enregistrer la séance</button></div>`);
  fiKcal();
}
function fiKcal() { const el = $('#fiK'); if (!el || !L) return; const tmp = { id: 'live', date: today(), ts: Date.now(), sport: L.sport, dur: +$('#fiT').value || 0, rpe: $('#fiR').dataset.set ? +$('#fiR').value : 6, dist: $('#fiD') ? +$('#fiD').value : 0, items: L.items }, K = kcalOf(tmp); el.innerHTML = K ? `🔥 Dépense estimée : <b style="color:var(--tx)">${kcTxt(K.k)}</b> <span style="color:var(--acT2)">ⓘ</span>` : ''; const fs = $('#fiStats'); if (fs && L.items) { clearTimeout(fiKcal.t); fiKcal.t = setTimeout(() => { fs.innerHTML = statsHtml(tmp); }, fs.innerHTML ? 250 : 0); } }
// v17.4 : un seul bouton caméra par exercice — analyse du mouvement (si possible) ou simple vidéo
function camPick(i) {
  const it = L.items[i], fk = !L.tplMode && typeof vaFkOf === 'function' ? vaFkOf(it.mv) : null;
  if (!fk) return vidPick(it.mv);
  sheet(`<h2>🎥 ${esc(mvName(it))}</h2>
    <button class="li" onclick="closeSheet();vaFromLive(${i})"><span class="em">📹</span><span class="t"><b>Analyser mon mouvement</b><small>Compte tes répétitions, mesure ton amplitude et remplit la série</small></span>${ic('right')}</button>
    <button class="li" style="margin-top:8px" onclick="closeSheet();vidPick('${it.mv}')"><span class="em">🎬</span><span class="t"><b>Juste filmer</b><small>Garder une vidéo de la série pour la revoir</small></span>${ic('right')}</button>`);
}
// v19.0 : aperçu de la séance du jour avant de la lancer (exercices, séries, charges, repos) — touche la carte « Prochaine séance »
function apSets(it) {
  if (it.mv === 'alphabet') return itPlan(it);
  const W = it.sets.filter(z => z.w !== 'E'), E = it.sets.length - W.length, grp = [];
  W.forEach(z => { const k = z.sec != null ? `${secTxt(z.sec)}` : `${z.reps ?? '?'}${it.amrap ? '+' : ''}${+z.kg ? ' · ' + kgTxt(z.kg) + ' kg' : ''}`, g = grp.at(-1); if (g && g.k === k) g.n++; else grp.push({ k, n: 1 }); });
  return (E ? `${E} échauff. + ` : '') + (it.pyr ? 'Pyramide ' + W.map(z => z.reps).join('-') : it.test ? 'Maximum de répétitions' : grp.map(g => `${g.n} × ${g.k}`).join(' puis ')) + (typeof repHint === 'function' && repHint(it.mv) ? ' · ' + repHint(it.mv) : '');
}
function seanceApercu() {
  const nx = nextProgSession(); if (!nx) return dayPlanSheet();
  const r = readyToday(), light = r && r.mode === 'light', sess = JSON.parse(JSON.stringify(light ? express(nx.s) : nx.s));
  const its = sess.items ? liveItems(sess, { src: { type: 'prog', key: nx.s.key } }) : null, P = typeof progPlan === 'function' ? progPlan(nx) : null;
  const nSets = its ? its.reduce((a, it) => a + it.sets.filter(z => z.w !== 'E').length, 0) : 0;
  const body = its ? its.map((it, i) => `<div class="ap-it"><span class="ap-n">${i + 1}</span><div style="flex:1;min-width:0"><b onclick="openMv('${it.mv}',1)" style="cursor:pointer">${esc(mvName(it))}</b>
      <div class="ap-s">${esc(apSets(it))}</div>
      <div class="mu tiny">${it.rest ? '⏱️ repos ' + restTxt(it.rest) : ''}${it.tempo ? ' · ' + esc(tempoLabel(it.tempo)) : ''}${it.rir != null ? ' · garde ' + it.rir + ' rép. en réserve' : ''}${it.ss ? ' · 🔗 enchaîné avec le suivant' : ''}</div>
      ${it.again ? `<div class="mu tiny" style="margin-top:2px">🔁 ${esc(it.again)}</div>` : ''}${it.matNote ? `<div class="mu tiny" style="color:#fbbf24;margin-top:2px">🧰 ${esc(it.matNote)}</div>` : ''}${it.soin ? `<div class="mu tiny" style="color:#38bdf8;margin-top:2px">🩹 Soin (${esc(String(it.soin).toLowerCase())}) : léger, douleur ≤ 3/10 pendant. Un tendon guérit en travaillant.</div>` : ''}${it.sug && it.sug.why ? `<div class="mu tiny" style="color:#a5b4fc;margin-top:2px">${esc(it.sug.why)}</div>` : ''}${edNote(it)}</div>${it.eo ? `<button class="ed-b" onclick="edSheet('${it.eo[0]}',${it.eo[1]})" aria-label="Modifier ${esc(mvName(it))}">${ic('edit')}</button>` : ''}</div>`).join('')
    : (sess.blocks || []).map((b, i) => `<div class="ap-it"><span class="ap-n">${i + 1}</span><div style="flex:1"><b>${esc(b.t)}</b><div class="ap-s">${esc(b.d)}</div></div></div>`).join('');
  sheet(`<h2>${SPORTS[sess.sport].ic} ${esc(sess.nom)}</h2>
    <p class="mu small">${esc(nx.p.nom)}${P ? ` · semaine ${P.wk + 1}/${P.nWk}` : ''}${its ? ` · ${its.length} exercice${its.length > 1 ? 's' : ''} · ${nSets} séries · ${durLab(sess, { src: { type: 'prog' } })}` : ''}</p>${careNotes(sess)}
    ${r && r.mode === 'rest' ? '<div class="sug down">😴 Ta forme du jour conseille du repos : « Démarrer » proposera plutôt de la mobilité.</div>' : light ? '<div class="sug down">🟠 Version courte, adaptée à ta forme du jour.</div>' : ''}
    <div class="ap-list">${body || '<p class="mu small">Pas de détail pour cette séance.</p>'}</div>${edFoot(nx)}
    <p class="mu tiny" style="margin-top:8px">${nx.p.reh && its ? 'Rééducation : les exercices sont choisis pour ta zone, ils ne se remplacent pas ici. ' : its ? 'Le crayon change un exercice, ses séries ou sa charge pour cette séance. ' : ''}Touche un nom pour voir comment le faire.</p>
    <button class="btn pri w big-cta" style="margin-top:12px" onclick="closeSheet();startAdapted()">${ic('play')}Démarrer</button>${its && wtCan(sess) ? '<button class="btn w" style="margin-top:8px" onclick="wtApercu()">⌚ Faire sur ma montre</button>' : ''}`);
}
