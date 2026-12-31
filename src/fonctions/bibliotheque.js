// ===================== Bibliothèque d’exercices, recherche FR/EN =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

function bodySvg(side, col, click) {
  const D = BODY_DATA[side];
  return `<svg viewBox="-2 -2 104 234" class="body anat" role="img" aria-label="Planche anatomique ${side === 'f' ? 'de face' : 'de dos'}">${D.map(([z, P]) => {
    if (!z) return `<g class="bb">${P.map(pt => `<path d="${smoothPath(pt)}"/>`).join('')}</g>`;
    const ks = z.split('|'), cs = ks.map(k => col(k)).filter(Boolean), c = cs[0] || null, k0 = ks.find(k => col(k)) || ks[0];
    return `<g class="mz${click ? ' ck' : ''}${c ? ' on' : ''}" data-z="${k0}" fill="${c || 'var(--mz0)'}" ${click ? `onclick="${click}('${k0}')"` : ''}><title>${ks.map(k => ZN[k]).join(' / ')}</title>${P.map(pt => `<path d="${smoothPath(pt)}"/>`).join('')}</g>`;
  }).join('')}<text x="50" y="230" text-anchor="middle" class="bt">${side === 'f' ? 'FACE' : 'DOS'}</text></svg>`;
}
function eqOk(m) {
  if (LX.eq === 'all') return true; const g = EQG.find(x => x[0] === LX.eq);
  if (g[2]) return g[2].test(m.mat || ''); return !EQG.some(x => x[2] && x[2].test(m.mat || ''));
}
function libTree() {
  const Z = k => ({ id: 'z_' + k, n: ZN[k], z: k, f: m => (m.pk || []).includes(k) || (LX.sec && (m.sk || []).includes(k)) });
  const C = (k, ic) => ({ id: 'c_' + k, n: CATN[k], ic, f: m => m.cat === k });
  return { id: 'root', n: 'Bibliothèque', kids: [
    { id: 'haut', ic: '💪', n: 'Haut du corps', kids: [Z('pecs'), { id: 'dos', n: 'Dos', kids: ['dorsaux', 'milieudos', 'trapezes', 'lombaires'].map(Z) }, Z('epaules'), { id: 'bras', n: 'Bras', kids: ['biceps', 'triceps', 'avantbras'].map(Z) }, Z('cou')] },
    { id: 'bas', ic: '🦵', n: 'Bas du corps', kids: ['quadris', 'ischios', 'fessiers', 'adducteurs', 'abducteurs', 'mollets'].map(Z) },
    { id: 'tronc', ic: '🧱', n: 'Tronc & gainage', kids: [Z('abdos'), { ...Z('lombaires'), id: 'z_lombaires2' }] },
    { id: 'type', ic: '🗂️', n: 'Par type d’entraînement', kids: [C('force', '🏋️'), { id: 'pdc', n: 'Sans matériel', ic: '🏠', f: m => /^aucun/i.test(m.mat || '') }, C('plio', '⚡'), C('cardio', '❤️'), C('etir', '🧘'),
      C('halte', '🥇'), C('powerlift', '🏆'), C('strongman', '🪨'), C('sport', '🏃'), { id: 'corps', n: 'Corps entier', ic: '🔥', f: m => !(m.pk || []).length && m.cat !== 'sport' }] }
  ] };
}
function libNodes() { const out = [], T = libTree(); let n = T; out.push(n); for (const id of LX.path) { n = (n.kids || []).find(k => k.id === id); if (!n) break; out.push(n); } return out; }
function nodeItems(n, base) { if (n.f) return base.filter(n.f); const s = new Set(); (n.kids || []).forEach(k => nodeItems(k, base).forEach(m => s.add(m))); return [...s]; }
function libRow(m) {
  const act = LX.ctx === 'pick' ? `libPick('${m.id}')` : `openMv('${m.id}')`;
  const rk = S.health && S.health.done && mvRisk(m.id);
  return `<button class="li" onclick="${act}">${mvImg(m.id, 'thumb') || `<span class="em">${SPORTS[m.s].ic}</span>`}<span class="t"><b>${rk ? (rk.lvl >= 3 ? '⛔ ' : '⚠️ ') : ''}${esc(m.n)}</b><small>${esc(m.mu || SPORTS[m.s].nom)} · ${esc(m.mat)}</small></span>${lvl(m.niv)}${LX.ctx === 'pick' ? ic('plus') : ''}</button>`;
}
function libZone(k) { LX.path = [...ZPATH[k], 'z_' + k]; LX.mode = 'tree'; libRefresh(); haptic(8); }
function libGo(n) { LX.path = LX.path.slice(0, n); libRefresh(); }
function libOpen(id) { LX.path.push(id); libRefresh(); const b = $('#libip') || $('#libi'); if (b) b.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
function libInner() {
  const base = libBase(), q = norm(LX.q.trim());
  const qk = LX.ctx === 'pick' && LX.mode === 'quick' && !LX.path.length;
  // v36.0 : sur la page Exercices, la recherche, la silhouette, puis quatre cases (cases.js) ; ailleurs, un retour à la silhouette et le filtre. Le choix pendant une séance ne change pas.
  const view = LX.ctx !== 'pick', nF = (LX.eq !== 'all') + !!LX.niv + !!LX.sec, face = LX.mode === 'body' && !LX.path.length, FL = view ? '' : `<div class="chips hs">${EQG.map(([k, l]) => `<button class="chip ${LX.eq === k ? 'on' : ''}" onclick="LX.eq='${k}';libRefresh()">${l}</button>`).join('')}</div>
    <div class="chips hs" style="margin-top:6px">${[[0, 'Tous niveaux'], [1, fem('Débutant')], [2, 'Intermédiaire'], [3, fem('Avancé')]].map(([k, l]) => `<button class="chip ${LX.niv === k ? 'on' : ''}" onclick="LX.niv=${k};libRefresh()">${l}</button>`).join('')}
    <button class="chip ${LX.sec ? 'on' : ''}" onclick="LX.sec=!LX.sec;libRefresh()" title="Inclure les exercices où ce muscle travaille en second">+ muscles secondaires</button></div>`;
  let h = view ? '' : `<div class="seg" style="margin:10px 0"><button class="${qk ? 'on' : ''}" onclick="LX.mode='quick';LX.path=[];libRefresh()">⚡ Rapide</button><button class="${face ? 'on' : ''}" onclick="LX.mode='body';LX.path=[];libRefresh()">🧍 Silhouette</button><button class="${LX.mode === 'tree' || LX.path.length ? 'on' : ''}" onclick="LX.mode='tree';libRefresh()">📁 Dossiers</button></div>
`; const fb = nF ? `<button class="chip on" onclick="libFiltSheet()">${nF} filtre${nF > 1 ? 's' : ''}</button>` : '', top = view ? `<div class="lib-bar">${face ? '<span></span>' : `<button class="sub-back" onclick="LX.mode='body';LX.path=[];libRefresh();window.scrollTo(0,0)">${ic('left')} Silhouette</button>`}${fb || '<button class="chip" onclick="libFiltSheet()">Filtrer</button>'}</div>` : FL;
  if (q) {
    const R = libSearch(LX.q, base);
    return h + top + `<div class="mu small" style="margin:12px 4px 8px">${R.length} résultat${R.length > 1 ? 's' : ''} pour « ${esc(LX.q)} »</div>${R.slice(0, 150).map(libRow).join('') || '<div class="empty">Aucun résultat</div>'}<button class="li" style="margin-top:8px" onclick="myExoForm(null, LX.q, LX.ctx === 'pick' ? 1 : 0)"><span class="em">✍️</span><span class="t"><b>${R.length ? 'Pas le bon ? ' : ''}Créer « ${esc(LX.q.trim())} »</b><small>Ajoute ton propre exercice, il sera gardé pour les prochaines fois</small></span>${ic('plus')}</button>${R.length > 150 ? '<div class="mu tiny" style="text-align:center">Affine la recherche pour voir la suite</div>' : ''}`;
  }
  if (qk) return h + FL + quickInner();
  if (LX.mode === 'body' && !LX.path.length) {
    const cnt = {}; Object.keys(ZN).forEach(k => cnt[k] = base.filter(m => (m.pk || []).includes(k) || (LX.sec && (m.sk || []).includes(k))).length);
    const mx = Math.max(1, ...Object.values(cnt));
    const pair = c => bodyPair(k => `rgba(${c},${(.25 + .65 * cnt[k] / mx).toFixed(2)})`, 'libZone');
    if (view) return (nF ? `<div class="lib-bar"><span></span>${fb}</div>` : '') + `<div class="sc sc-ex"><p>Touche un muscle pour voir ses exercices.</p>${pair('255,165,85')}</div>` + csLib();
    h += FL + `<p class="mu small" style="margin:12px 4px 4px">Touche un muscle pour voir ses exercices.</p>${pair('129,140,248')}
      <div class="zgrid">${Object.keys(ZN).map(k => `<button onclick="libZone('${k}')"><b>${ZN[k]}</b><small>${cnt[k]}</small></button>`).join('')}</div>`;
    return h;
  }
  const N = libNodes(), cur = N.at(-1);
  h += top + `<div class="crumb">${N.map((n, i) => i < N.length - 1 ? `<a onclick="libGo(${i})">${esc(n.n)}</a><span>›</span>` : `<b>${esc(n.n)}</b>`).join('')}</div>`;
  if (cur.kids) return h + cur.kids.map(k => { const c = nodeItems(k, base).length; return `<button class="li fold" onclick="libOpen('${k.id}')"><span class="em">${k.ic || (k.kids ? '📁' : '📂')}</span><span class="t"><b>${esc(k.n)}</b><small>${c} exercice${c > 1 ? 's' : ''}${k.kids ? ' · ' + k.kids.length + ' sous-dossiers' : ''}</small></span>${ic('right')}</button>`; }).join('');
  const R = libSort(nodeItems(cur, base));
  if (cur.z) h += `<div class="mini">${bodySvg(BODY_F[cur.z] ? 'f' : 'b', k => k === cur.z ? '#818cf8' : null)}<div class="mu small">${R.length} exercice${R.length > 1 ? 's' : ''} pour <b>${esc(cur.n)}</b>${LX.sec ? ' (principal ou secondaire)' : ''}. Classés du plus simple au plus avancé.</div></div>`;
  return h + (R.map(libRow).join('') || '<div class="empty">Aucun exercice avec ces filtres</div>');
}
function libExplorer(ctx) {
  LX.ctx = ctx || 'view';
  const p = LX.ctx === 'pick' ? 'p' : '';
  return `<div class="libx"><input class="in" id="libq${p}" type="search" placeholder="🔎 Chercher parmi ${nFr(catCount().ex)} exercices" value="${esc(LX.q)}" oninput="LX.q=this.value;libRefresh()"><div id="libi${p}" class="libi">${libInner()}</div>${p ? '' : `<button class="mnr lib-new" ${LX.q.trim() ? 'hidden' : ''} onclick="myExoForm(null, LX.q, 0)"><span>Créer mon exercice</span>${ic('plus')}</button>`}<div id="myexo${p}">${myExoList()}</div></div>`;
}
// la fenêtre de choix (séance en cours) passe avant la page Exercices affichée derrière
function libRefresh() { const pk = $('#libip'); LX.ctx = pk ? 'pick' : 'view'; const b = pk || $('#libi'); if (b) b.innerHTML = libInner(); const n = $('.lib-new'); if (n) n.hidden = !!LX.q.trim(); }
function vLib() { $('#view').innerHTML = `<h1 class="vt">Exercices</h1><p class="mu small" style="margin:-6px 4px 10px">${nFr(catCount().ex)} exercices différents, classés par muscle et par type. Photos et consignes pour chacun.</p><p class="mu tiny" style="margin:-4px 4px 10px;line-height:1.45">ℹ️ Un exercice qui travaille plusieurs muscles est rangé dans chacun (ex. pompes : pectoraux et triceps), et les séances de course, vélo ou natation ne sont dans aucun muscle : additionner les dossiers ne donne donc pas le total.</p>${libExplorer('view')}`; }
// choix d’un exercice pendant une séance (la fenêtre reste ouverte pour en ajouter plusieurs)
function libPick(id) {
  if (!L) return; liveInsert(newItem(id)); LX.added++; LX.ids.push(id); libRefresh(); renderLive(); haptic(10); toast('✅ ' + mvName({ mv: id }) + ' ajouté');
  const b = $('#pkDone'); if (b) b.textContent = `Terminé (${LX.added})`;
}
// ---------- fiche d’un exercice : muscles + courbe de progression ----------
// slow : séries en tempo (true) ou sans (false) ; absent = toutes
function mvHist(mv, slow) {
  return S.sessions.filter(s => (s.items || []).some(it => it.mv === mv && it.sets.some(z => z.done))).sort((a, b) => a.date.localeCompare(b.date)).map(s => {
    const it = s.items.find(i => i.mv === mv), d = it.sets.filter(z => tpW(z) && (slow == null || setSlow(it, z) === slow)); if (!d.length) return null;
    const kg = d.filter(z => +z.kg && +z.reps), rm = kg.length ? Math.max(...kg.map(z => e1rm(+z.kg, +z.reps))) : 0;
    return { date: s.date, rm, reps: Math.max(0, ...d.map(z => +z.reps || 0)), sec: Math.max(0, ...d.map(z => +z.sec || 0)), vol: d.reduce((a, z) => a + (+z.reps || 0) * (+z.kg || 0), 0), sets: d };
  }).filter(Boolean);
}
function mvProgressHtml(mv) {
  const mix = mvMixed(mv), slow = mix ? mvModeOf(mv) : null, H = mvHist(mv, slow); if (!H.length) return `<div class="tip">📈 Fais cet exercice une première fois : sa courbe de progression apparaîtra ici.</div>`;
  const k = H.some(x => x.rm) ? 'rm' : H.some(x => x.sec) ? 'sec' : 'reps', lab = { rm: '1RM estimé (kg)', sec: 'Meilleure tenue (s)', reps: 'Meilleure série (rép.)' }[k];
  const first = H.find(x => x[k]), last = H.filter(x => x[k]).at(-1) || H.at(-1), best = Math.max(...H.map(x => x[k])), gain = first && first[k] ? Math.round((last[k] - first[k]) / first[k] * 100) : 0;
  window.__mvc = { pts: H.filter(x => x[k]).map(x => [x.date, Math.round(x[k] * 10) / 10]), lab, u: { rm: 'kg', sec: 's', reps: 'rép.' }[k] };
  return `<div id="mvPg"><h3 class="sec">📈 Ma progression</h3><div class="card">${mix ? `<div class="seg" style="margin:0 0 10px">${[[true, '🎵 En tempo'], [false, 'Sans tempo']].map(([v, l]) => `<button class="${slow === v ? 'on' : ''}" aria-pressed="${slow === v}" onclick="mvMode('${mv}',${v})">${l}</button>`).join('')}</div>` : ''}<div class="grid3"><div class="kpi"><div class="l">Séances</div><div class="v" style="font-size:20px">${H.length}</div></div><div class="kpi"><div class="l">Record</div><div class="v" style="font-size:20px">${Math.round(best * 10) / 10}</div></div><div class="kpi"><div class="l">Évolution</div><div class="v" style="font-size:20px;color:${gain >= 0 ? 'var(--acT2)' : 'var(--dan)'}">${gain >= 0 ? '+' : ''}${gain} %</div></div></div>
    <canvas class="ch" id="mvChart" height="180" style="margin-top:10px"></canvas><div class="mu tiny">${lab}, par séance${k === 'rm' ? ` · <a onclick="closeSheet();CH.sel=['${mv}'];go('charges')">courbes détaillées ›</a>` : ''}</div>
    <div class="mu tiny" style="margin-top:8px">Dernière fois (${fmtDate(last.date, { day: 'numeric', month: 'short' })}) : ${last.sets.map(z => z.sec ? secTxt(z.sec) : z.reps + (z.kg ? '×' + z.kg : '')).join(' · ')}</div></div></div>`;
}
const MVM = { mv: '', s: null };
function mvModeOf(mv) { return MVM.mv === mv && MVM.s != null ? MVM.s : mvSlow(mv); }
function mvMode(mv, s) { MVM.mv = mv; MVM.s = s; const e = $('#mvPg'); if (e) { e.outerHTML = mvProgressHtml(mv); mvChartDraw(); } const r = $('#mvRec'); if (r) r.outerHTML = recordsHtml(mv); }
function mvExtraHtml(mv) { return recordsHtml(mv) + videosHtml(mv); }
function mvChartDraw() { const c = $('#mvChart'); if (c && window.__mvc) drawLine(c, window.__mvc.pts, 'ac', false, true, { u: window.__mvc.u, rec: 1, sens: 1, lab: window.__mvc.lab.replace(/ \(.*/, '') }); }
function ssTag(i) {
  const [a, b] = grpOf(i); if (a === b) return '';
  let g = 0; for (let k = 0; k < a; k++) { const [x, y] = grpOf(k); if (x === k && y > x) g++; }
  return String.fromCharCode(65 + g) + (i - a + 1);
}
function nextSet(i, j) {
  const [a, b] = grpOf(i), it = L.items[i], free = (k, jj) => L.items[k] && L.items[k].sets[jj] && !L.items[k].sets[jj].done;
  if (a !== b) {
    for (let k = i + 1; k <= b; k++) if (free(k, j)) return [k, j];
    const mx = Math.max(...L.items.slice(a, b + 1).map(x => x.sets.length));
    for (let jj = j + 1; jj < mx; jj++) for (let k = a; k <= b; k++) if (free(k, jj)) return [k, jj];
    for (let jj = 0; jj <= j; jj++) for (let k = a; k <= b; k++) if (free(k, jj)) return [k, jj];
  } else for (let jj = j + 1; jj < it.sets.length; jj++) if (free(i, jj)) return [i, jj];
  if (a === b) for (let jj = 0; jj < j; jj++) if (free(i, jj)) return [i, jj]; // série sautée plus haut : on y revient
  for (let k = b + 1; k < L.items.length; k++) { const jj = L.items[k].sets.findIndex(z => !z.done); if (jj >= 0) return [k, jj]; }
  for (let k = 0; k < a; k++) { const jj = L.items[k].sets.findIndex(z => !z.done); if (jj >= 0) return [k, jj]; }
  return null;
}
// après une série : on enchaîne dans le superset, ou on lance le repos
function afterSet(i, j) {
  const [a, b] = grpOf(i), ns = nextSet(i, j);
  if (a !== b && ns && ns[0] > i && ns[0] <= b && ns[1] === j) {
    toast(`🔗 Enchaîne sans repos : ${mvName(L.items[ns[0]])}`); announce(ns[0], ns[1], 'Enchaîne : ');
    return;
  }
  if (!ns) { restStop(); say('Toutes les séries sont faites, bravo'); return toast('💪 Toutes les séries sont faites : touche ✓ en haut pour terminer', 3500); }
  const r = a !== b ? Math.max(...L.items.slice(a, b + 1).map(x => setRest(x, j))) : setRest(L.items[i], j);
  if (r) restStart(r, i, j); else if (ns) announce(ns[0], ns[1]);
}
function toggleSS(i) { L.items[i].ss = !L.items[i].ss; renderLive(); haptic(8); if (L.items[i].ss) toast('🔗 Superset : enchaîne les deux exercices, repos après le dernier'); }
// ---------- coach vocal ----------
function announce(i, j, pre = '') {
  if (!S.voice || !L || !L.items || !L.items[i]) return; const it = L.items[i], z = it.sets[j]; if (!z) return;
  const n = it.sets.length, last = j === n - 1, nm = L.said === i ? '' : (S.voxTel || vxHas(mvName(it)) ? mvName(it) : 'Exercice suivant') + '. '; L.said = i;
  say(`${pre}${nm}Série ${j + 1} sur ${n}. ${z.sec ? sayDur(z.sec) : (z.reps ? z.reps + ' répétitions' : 'Maximum de répétitions')}${+z.kg ? ' à ' + String(z.kg).replace('.', ' virgule ') + ' kilos' : ''}.${tpOn(it) ? ' En tempo.' : ''}${last ? ' Dernière série, donne tout !' : ''}`);
}
// ---------- carte des muscles de la semaine ----------
function weekZones(days = 7) {
  const d0 = new Date(); d0.setDate(d0.getDate() - days + 1); const from = ymd(d0), Z = {}; Object.keys(ZN).forEach(k => Z[k] = 0);
  S.sessions.filter(s => s.date >= from).forEach(s => (s.items || []).forEach(it => {
    const m = mvById(it.mv); if (!m) return; const n = it.sets.filter(z => z.done && z.w !== 'E').length; if (!n) return;
    (m.pk || []).forEach(k => Z[k] += n); (m.sk || []).forEach(k => Z[k] += n / 2);
  }));
  return Z;
}
function muscleMapCard() {
  const Z = weekZones(), any = Object.values(Z).some(v => v), main = ['pecs', 'dorsaux', 'epaules', 'quadris', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'];
  const low = main.filter(k => Z[k] < 4);
  return `<h3 class="sec">Muscles des 7 derniers jours</h3><div class="card">${bodyPair(k => heatCol(Z[k]), 'heatZone')}
    <div class="legend"><span><i style="background:rgba(56,189,248,.55)"></i>1–4</span><span><i style="background:rgba(245,158,11,.75)"></i>5–9</span><span><i style="background:rgba(var(--acR),.85)"></i>10–20</span><span><i style="background:rgba(244,63,94,.85)"></i>20+</span><span class="mu">séries</span></div>
    <p class="mu tiny" style="margin:8px 0 0;line-height:1.5">Repère : 10 à 20 séries par muscle et par semaine pour progresser (séries d’échauffement exclues, muscles secondaires comptés pour moitié).</p>
    ${any && low.length ? `<div class="mu small" style="margin-top:10px">À travailler : ${low.slice(0, 5).map(k => `<button class="chip" onclick="libFromZone('${k}')">${ZN[k]}</button>`).join(' ')}</div>` : any ? '' : '<div class="mu small" style="margin-top:8px">Pas encore de séance de renforcement cette semaine.</div>'}</div>`;
}
function libFromZone(k) { LX.q = ''; LX.path = [...ZPATH[k], 'z_' + k]; LX.mode = 'tree'; go('lib'); }
// ---------- score de forme du jour (0–100) ----------
function readiness() {
  const r = readyToday(), L7 = loadStats(), parts = [];
  let q = null; if (r) { q = Math.round((r.avg - 1) / 4 * 100); parts.push(['Ressenti (sommeil, énergie, courbatures, stress)', q]); }
  let ld = 80; if (L7.ratio != null && L7.hist) ld = L7.ratio > 1.5 ? 35 : L7.ratio > 1.3 ? 60 : L7.ratio < .8 ? 85 : 100; parts.push(['Ta semaine comparée à ton habitude (repère)', ld]); // mêmes seuils que la jauge : 0,8–1,3 = équilibré
  const last = [...S.sessions].sort((a, b) => b.date.localeCompare(a.date))[0], ds = last ? daysSince(last.date) : 9;
  const hard = last && rpeOf(last) >= 8, rec = ds === 0 ? (hard ? 45 : 70) : ds === 1 ? (hard ? 65 : 85) : 100; parts.push(['Récupération depuis la dernière séance', rec]);
  const sl = sleepToday(); if (sl) parts.push([`Sommeil (${String(sl).replace('.', ',')} h)`, sleepScore(sl)]);
  let score = Math.round(q != null ? q * .55 + ld * .25 + rec * .2 : ld * .55 + rec * .45); if (sl) score = Math.round(score * .8 + sleepScore(sl) * .2);
  // v22.2 : une douleur ou une reprise empêche tout « feu vert » ; même valeur sur tous les écrans
  const mx = Math.max(0, ...painZs(4).map(painLvl)), cap = mx >= 7 ? 40 : mx ? 59 : repOn() ? 79 : 100; if (cap < 100) { parts.push([mx ? `Douleur du jour (${zNom(painZs(4)[0]).toLowerCase()} ${mx}/10) : forme limitée à` : 'Mode reprise : forme limitée à', cap]); score = Math.min(score, cap); }
  const adv = mx >= 7 ? 'Douleur forte : repos relatif et avis médical avant de reprendre.' : mx ? 'Pas de feu vert aujourd’hui : séance adaptée, sans choc ni charge sur la zone douloureuse.' : repOn() && score >= 60 ? 'Reprise en cours : séance modérée, sans choc ni record.' : score >= 80 ? 'Feu vert : bonne journée pour viser un record ou une séance intense.' : score >= 60 ? 'Séance normale, sans forcer les records.' : score >= 45 ? 'Séance allégée conseillée : moins de séries, effort modéré.' : 'Priorité à la récupération : mobilité, marche, sommeil.';
  let adv2 = adv; if (typeof jbOn === 'function' && jbOn()) { const hot = JB_Z.map(z => jbState(z)).filter(st => st.k === 'depasse' || (st.k === 'douleur' && !mx) || st.k === 'presque').sort((a, b) => b.pct - a.pct)[0]; if (hot) adv2 += ` ${JB_NOM[hot.z]} : ${hot.txt}, privilégie ce qui ne les charge pas.`; }
  return { score, parts, adv: adv2, known: !!r };
}
function readinessHtml() {
  const R = readiness();
  return `<div class="row" style="gap:12px;align-items:center"><div style="flex:none">${ring(R.score)}</div><div style="flex:1"><b>Forme du jour : ${R.score}/100</b><div class="mu small" style="margin-top:3px">${R.adv}</div>${R.known ? '' : '<div class="mu tiny" style="margin-top:4px">Estimation sans ressenti : touche « Forme du jour » pour l’affiner.</div>'}</div></div>`;
}
function readinessSheet() {
  const R = readiness();
  sheet(`<h2>Forme du jour</h2><div style="display:grid;place-items:center;margin:8px 0">${ring(R.score)}</div><p class="small" style="text-align:center">${R.adv}</p>
    ${R.parts.map(([l, v]) => `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span class="small">${l}</span><b>${v}</b></div><div class="pbar"><i style="width:${v}%"></i></div></div>`).join('')}
    ${sleepRow()}${cycleHtml()}<p class="mu tiny" style="line-height:1.5;margin-top:10px">Inspiré des scores de récupération des montres : ressenti du jour (55 %), ta semaine comparée à tes 4 précédentes (25 %, simple repère de variation : la méthode est discutée par les chercheurs, ce n’est pas une prédiction de blessure), délai depuis la dernière séance (20 %), puis le sommeil compte pour 20 % du total s’il est renseigné. Avec une douleur de 4/10 ou plus, le score est plafonné à 59 (40 à partir de 7/10), et à 79 en mode reprise. C’est un repère, pas un avis médical.</p>
    <button class="btn pri w" onclick="readyForm()">📝 Mettre à jour mon ressenti</button>`);
}
function platesFor(total, bar, avail) {
  let side = (total - bar) / 2; const out = []; if (side < 0) return { out, rest: side * 2 };
  [...avail].sort((a, b) => b - a).forEach(p => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
  return { out, rest: Math.round(side * 2 * 100) / 100 };
}
function plateCalc(kg) {
  const P = S.plateCfg || (S.plateCfg = { bar: 20, avail: [...PLATES] }); window.__pc = kg || window.__pc || 60;
  sheet(`<h2>🧮 Calculateur de disques</h2><div class="grid2"><label class="f">Charge totale (kg)<input class="in" type="number" inputmode="decimal" step="0.5" id="pcT" value="${window.__pc}" oninput="window.__pc=+this.value;plateDraw()"></label>
    <label class="f">Barre<select class="in" id="pcB" onchange="S.plateCfg.bar=+this.value;save();plateDraw()">${[[20, 'Olympique 20 kg'], [15, 'Femme 15 kg'], [10, 'Barre EZ / légère 10 kg'], [7, 'Courte 7 kg'], [0, 'Sans barre (haltère vide)']].map(([v, l]) => `<option value="${v}" ${P.bar === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="mu small" style="margin:10px 2px 6px">Disques disponibles (par paire) :</div><div class="chips">${[25, 20, 15, 10, 5, 2.5, 1.25, 0.5].map(p => `<button class="chip ${P.avail.includes(p) ? 'on' : ''}" onclick="plateTog(${p},this)">${String(p).replace('.', ',')}</button>`).join('')}</div>
    <div id="pcOut" style="margin-top:14px"></div>`);
  plateDraw();
}
function plateTog(p, b) { const A = S.plateCfg.avail, i = A.indexOf(p); i >= 0 ? A.splice(i, 1) : A.push(p); b.classList.toggle('on'); save(); plateDraw(); }
function plateBar(out) { return `<div class="pbarv"><span class="sl"></span>${out.map(p => `<i style="background:${PLATE_C[p]};height:${36 + p * 2.4}px" title="${p} kg"></i>`).join('')}<span class="end"></span></div>`; }
function plateDraw() {
  const o = $('#pcOut'); if (!o) return; const T = +window.__pc || 0, { bar, avail } = S.plateCfg, R = platesFor(T, bar, avail);
  if (T < bar) { o.innerHTML = `<div class="tip">La charge est inférieure au poids de la barre (${bar} kg).</div>`; return; }
  const ramp = T >= bar + 20 ? [[.4, 8], [.6, 5], [.8, 3], [.9, 1]].map(([p, r]) => { const k = Math.max(bar, Math.round(T * p / 2.5) * 2.5); return [k, r, platesFor(k, bar, avail).out]; }) : [];
  o.innerHTML = `<div class="card"><div class="mu tiny">De chaque côté de la barre</div><div style="font-size:20px;font-weight:800;margin:4px 0 10px">${R.out.length ? R.out.map(p => String(p).replace('.', ',')).join(' + ') : 'Barre seule'}</div>${plateBar(R.out)}
    ${R.rest ? `<div class="pill warn" style="margin-top:10px">Impossible exactement : ${String(T - R.rest).replace('.', ',')} kg (il manque ${String(R.rest).replace('.', ',')} kg)</div>` : '<div class="pill ok" style="margin-top:10px">Charge exacte ✓</div>'}</div>
    ${ramp.length ? `<h3 class="sec">Échauffement conseillé</h3>${ramp.map(([k, r, out]) => `<div class="li" style="cursor:default"><span class="t"><b>${String(k).replace('.', ',')} kg × ${r}</b><small>Par côté : ${out.length ? out.join(' + ') : 'barre seule'}</small></span></div>`).join('')}` : ''}`;
}
function defiAuto(d) {
  const from = d.debut, to = d.fin, ok = s => s.date >= from && s.date <= to;
  if (d.kind === 'km') return Math.round(S.sessions.filter(s => ok(s) && (!d.sport || s.sport === d.sport)).reduce((a, s) => a + distKm(s), 0) * 10) / 10;
  if (d.kind === 'seances') return S.sessions.filter(ok).length;
  if (d.kind === 'rm' && d.mv) return Math.round(Math.max(0, ...S.sessions.filter(ok).flatMap(s => (s.items || []).filter(i => i.mv === d.mv).flatMap(i => i.sets.filter(z => z.done && +z.kg && +z.reps).map(z => e1rm(+z.kg, +z.reps))))));
  if (d.kind === 'reps' && d.mv) return Math.max(0, ...S.sessions.filter(ok).flatMap(s => (s.items || []).filter(i => i.mv === d.mv).flatMap(i => i.sets.filter(z => z.done).map(z => +z.reps || 0))));
  if (d.kind === 'tenue' && d.mv) return Math.max(0, ...S.sessions.filter(ok).flatMap(s => (s.items || []).filter(i => i.mv === d.mv).flatMap(i => i.sets.filter(z => z.done).map(z => +z.sec || 0))));
  return 0;
}
function defiRank(d) { const T = DEFI_T[d.kind]; return Object.entries(d.scores || {}).filter(([, v]) => v && v.v > 0).sort((a, b) => T[3] === 'min' ? a[1].v - b[1].v : b[1].v - a[1].v); }
function vDefis() {
  const D = (S.defis || []).slice().sort((a, b) => b.fin.localeCompare(a.fin));
  let h = `<h1 class="vt">Défis entre amis</h1><p class="mu small" style="margin:-6px 4px 12px">Lance un défi, envoie le lien. Chacun ajoute son score et renvoie le lien : le classement voyage avec, sans compte ni serveur.</p>
    <button class="btn pri w" onclick="defiNew()">${ic('plus')}Lancer un défi</button>`;
  h += D.length ? D.map(d => { const R = defiRank(d), pos = R.findIndex(([n]) => n === me()), fini = d.fin < today(); return `<button class="li" onclick="defiOpen('${d.id}')"><span class="em">${DEFI_T[d.kind][0]}</span><span class="t"><b>${esc(d.nom)}</b><small>${R.length} participant${R.length > 1 ? 's' : ''} · ${fini ? 'terminé' : 'jusqu’au ' + fmtDate(d.fin, { day: 'numeric', month: 'short' })}${pos >= 0 ? ' · tu es ' + (pos + 1) + (pos ? 'e' : 'er') : ''}</small></span>${ic('right')}</button>`; }).join('')
    : `<div class="card empty" style="margin-top:12px"><div class="e">🏆</div>Aucun défi pour l’instant. Lance le premier et envoie-le à tes amis !</div>`;
  $('#view').innerHTML = h;
}
function defiNew() {
  sheet(`<h2>Nouveau défi</h2><p class="mu small">Choisis un modèle :</p>${DEFI_P.map(([k, mv, n], i) => `<button class="li" onclick="defiCreate(${i})"><span class="em">${DEFI_T[k][0]}</span><span class="t"><b>${n}</b><small>${DEFI_T[k][1]}${['km', 'seances', 'rm'].includes(k) ? ' · score calculé depuis tes séances' : ''}</small></span>${ic('plus')}</button>`).join('')}
    <button class="li" onclick="defiCustom()"><span class="em">✍️</span><span class="t"><b>Défi personnalisé</b><small>Ton mouvement, ta règle</small></span>${ic('plus')}</button>`);
}
function defiCreate(i, o) {
  const [kind, mv, nom] = o || DEFI_P[i], dur = kind === 'seances' ? 14 : 7, f = new Date(); f.setDate(f.getDate() + dur - 1);
  if (!S.profile.prenom) { const p = prompt('Ton prénom (affiché dans le classement) :'); if (!p) return; S.profile.prenom = p.trim().slice(0, 20); }
  const d = { id: uid(), nom, kind, mv: mv || '', debut: today(), fin: ymd(f), by: me(), scores: {} }; S.defis = S.defis || []; S.defis.push(d); save(); closeSheet(); go('defis'); defiOpen(d.id);
}
function defiCustom() {
  const nom = prompt('Nom du défi (ex. « Max de dips ») :'); if (!nom) return;
  const k = prompt('Type : 1 = max de répétitions, 2 = tenue la plus longue (s), 3 = le plus rapide (s)', '1'); const kind = { 1: 'reps', 2: 'tenue', 3: 'chrono' }[k] || 'reps';
  const m = LIB.find(x => norm(nom).includes(norm(x.n)) || norm(x.n).includes(norm(nom.replace(/max de |de /gi, '')))); defiCreate(0, [kind, m ? m.id : '', nom.slice(0, 60)]);
}
function defiOpen(id) {
  const d = (S.defis || []).find(x => x.id === id); if (!d) return; const R = defiRank(d), T = DEFI_T[d.kind], auto = ['km', 'seances', 'rm'].includes(d.kind) || ((d.kind === 'reps' || d.kind === 'tenue') && d.mv) ? defiAuto(d) : 0, mine = (d.scores[me()] || {}).v || 0;
  sheet(`<div style="font-size:38px">${T[0]}</div><h2>${esc(d.nom)}</h2><p class="mu small">${T[1]} · lancé par ${esc(d.by)} · du ${fmtDate(d.debut, { day: 'numeric', month: 'short' })} au ${fmtDate(d.fin, { day: 'numeric', month: 'short' })}${d.mv && mvById(d.mv) ? ' · ' + esc(mvById(d.mv).n) : ''}</p>
    <div class="card" style="margin-top:10px">${R.length ? R.map(([n, v], i) => `<div class="row podium ${n === me() ? 'me' : ''}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span><b style="flex:1">${esc(n)}</b><span>${fmtV(d, v.v)}</span></div>`).join('') : '<div class="mu small">Pas encore de score : lance-toi en premier !</div>'}</div>
    <label class="f" style="margin-top:12px">Mon score (${d.kind === 'chrono' ? 'minutes:secondes' : T[2]})<input class="in" id="dfV" inputmode="decimal" value="${mine ? (d.kind === 'chrono' ? mmss(mine) : mine) : auto || ''}"></label>
    ${auto ? `<div class="mu tiny" style="margin:-4px 2px 8px">Calculé depuis tes séances de la période : ${fmtV(d, auto)}</div>` : ''}
    <div class="grid2"><button class="btn" onclick="defiSave('${d.id}')">💾 Enregistrer</button><button class="btn pri" onclick="defiSave('${d.id}',1)">📤 Envoyer le lien</button></div>
    ${d.mv && mvById(d.mv) && !['km', 'seances'].includes(d.kind) ? `<button class="btn w" style="margin-top:8px" onclick="closeSheet();quickStart('${mvById(d.mv).s}','${d.mv}')">${ic('play')}Faire l’épreuve maintenant</button>` : ''}
    <button class="btn ghost w" style="margin-top:8px" onclick="ask('Supprimer ce défi de ton téléphone ?').then(o=>{if(o){S.defis=S.defis.filter(x=>x.id!=='${d.id}');save();closeSheet();render()}})">${ic('trash')}Supprimer</button>`);
}
async function defiSave(id, share) {
  const d = S.defis.find(x => x.id === id), raw = ($('#dfV').value || '').trim().replace(',', '.');
  const v = d.kind === 'chrono' ? (raw.includes(':') ? raw.split(':').reduce((a, x) => a * 60 + (+x || 0), 0) : +raw) : +raw;
  if (v > 0) { const old = d.scores[me()], better = !old || (DEFI_T[d.kind][3] === 'min' ? v < old.v : v > old.v) || ['km', 'seances'].includes(d.kind); if (better) d.scores[me()] = { v, d: today() }; save(); }
  if (!share) { toast('💾 Score enregistré'); return defiOpen(id); }
  const url = appUrl() + '#d=' + await pack({ i: d.id, n: d.nom, k: d.kind, m: d.mv, a: d.debut, f: d.fin, b: d.by, s: d.scores }), R = defiRank(d);
  const text = `🏆 Défi Bogatyr « ${d.nom} » : ${R.length ? R.slice(0, 3).map(([n, x], i) => `${i + 1}. ${n} (${fmtV(d, x.v)})`).join(', ') : 'à toi de commencer'}. Relève le défi !`;
  if (navigator.share) { try { await navigator.share({ title: 'Défi Bogatyr', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('🔗 Lien du défi copié'); } catch (e) { prompt('Copie ce lien :', url); }
}
async function checkDefi() {
  const m = location.hash.match(/^#d=([\w-]+)/); if (!m) return false;
  try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  try {
    const o = await unpack(m[1]); if (!o || !DEFI_T[o.k] || !/^[\w]{4,20}$/.test(o.i)) throw 0;
    S.defis = S.defis || []; let d = S.defis.find(x => x.id === o.i), cl = s => String(s || '').slice(0, 60);
    if (!d) { d = { id: o.i, nom: cl(o.n), kind: o.k, mv: cl(o.m), debut: /^\d{4}-\d\d-\d\d$/.test(o.a) ? o.a : today(), fin: /^\d{4}-\d\d-\d\d$/.test(o.f) ? o.f : today(), by: cl(o.b).slice(0, 20), scores: {} }; S.defis.push(d); }
    Object.entries(o.s || {}).slice(0, 50).forEach(([n, v]) => { n = cl(n).slice(0, 20); if (!v || !(+v.v > 0)) return; const old = d.scores[n]; if (!old || (v.d || '') >= (old.d || '')) d.scores[n] = { v: +v.v, d: cl(v.d).slice(0, 10) }; });
    save(); go('defis'); defiOpen(d.id); toast('🏆 Défi reçu : ajoute ton score et renvoie le lien !', 3500);
  } catch (e) { toast('Lien de défi invalide'); }
  return true;
}
async function offlineCount() {
  if (!('caches' in window)) return null; const c = await caches.open(IMGCACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  const all = allImgUrls(); return { have: all.filter(u => have.has(new URL(u, location.href).pathname)).length, tot: all.length };
}
async function offlineSheet() {
  sheet(`<h2>📶 Mode hors ligne</h2><p class="mu small" style="line-height:1.5">L’appli fonctionne sans réseau. Les photos des ${nFr(LIB.length)} exercices se téléchargent au fur et à mesure que tu les consultes ; tu peux aussi tout enregistrer d’un coup (≈ 15 Mo) pour la salle sans réseau.</p>
    <div class="card" id="offSt"><div class="mu small">Vérification…</div></div><button class="btn pri w" style="margin-top:12px" id="offBtn" onclick="offlineAll()">⬇️ Télécharger toutes les photos</button>`);
  const st = await offlineCount(), b = $('#offSt'); if (!b) return;
  b.innerHTML = st ? `<b>${st.have} / ${st.tot} photos enregistrées</b><div class="pbar" style="margin-top:8px"><i style="width:${Math.round(st.have / st.tot * 100)}%"></i></div>` : '<div class="mu small">Ce navigateur ne permet pas le stockage hors ligne.</div>';
}
async function offlineAll() {
  if (!('caches' in window)) return toast('Stockage hors ligne indisponible');
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  const c = await caches.open(IMGCACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname)), todo = allImgUrls().filter(u => !have.has(new URL(u, location.href).pathname)), tot = todo.length;
  const btn = $('#offBtn'); let done = 0, fail = 0; if (btn) btn.disabled = true;
  for (let i = 0; i < todo.length; i += 8) {
    await Promise.all(todo.slice(i, i + 8).map(u => fetch(u).then(r => { if (!r.ok) throw 0; return c.put(u, r); }).catch(() => fail++)));
    done = Math.min(tot, i + 8); const b = $('#offSt'); if (b) b.innerHTML = `<b>Téléchargement… ${done} / ${tot}</b><div class="pbar" style="margin-top:8px"><i style="width:${Math.round(done / Math.max(1, tot) * 100)}%"></i></div>`;
  }
  toast(fail ? `⚠️ ${fail} photos non téléchargées (réseau ?) : réessaie` : '✅ Toutes les photos sont disponibles hors ligne', 3500); if ($('#offSt')) offlineSheet();
}
// v22.0 : garde-fous. Grossesse et moins de 18 ans : aucun chiffre de calories. IMC sous 18,5 : jamais de déficit.
const NUT_STOP = {
  enceinte: 'Pendant la grossesse, les besoins changent chaque trimestre : l’appli ne calcule ni calories ni régime. Parles-en à ta sage-femme, à ton médecin ou à une personne diététicienne.',
  mineur: 'Avant 18 ans, le corps grandit : l’appli ne calcule ni calories ni régime. Pour toute question sur ton poids ou ton alimentation, parles-en à un parent et à ton médecin.',
  maigre: 'Ton poids est bas pour ta taille : l’appli ne propose pas de perte de poids. Les repères ci-dessous servent à maintenir ton poids. Parles-en à ton médecin ou à une personne diététicienne.' };
function nutGuard() {
  const P = S.profile || {}, C = (S.health || {}).conds || {}, a = P.naissance ? ageFrom(P.naissance) : +P.age, w = bodyKg(), h = +P.taille / 100;
  if (C.enceinte) return 'enceinte'; if (a && a < 18) return 'mineur'; if (w && h && w / (h * h) < 18.5) return 'maigre'; return '';
}
function nutPlan() {
  const stop = nutGuard(); if (stop === 'enceinte' || stop === 'mineur') return null;
  const P = S.profile, w = bodyKg(), h = +P.taille, a = +P.age; if (!w || !h || !a) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (P.sexe === 'f' ? -161 : 5);
  const d0 = new Date(); d0.setDate(d0.getDate() - 28); const per = S.sessions.filter(s => s.date >= ymd(d0)).length / 4, eff = Math.max(per, +P.jours || 0);
  const pal = eff >= 6 ? 1.725 : eff >= 4 ? 1.6 : eff >= 2.5 ? 1.5 : eff >= 1 ? 1.4 : 1.3, [adj, pk, tip] = NUT_OBJ[stop && P.obj === 'poids' ? 'forme' : P.obj] || NUT_OBJ.forme;
  const tdee = bmr * pal, kcal = Math.round(tdee * (1 + adj) / 10) * 10, prot = Math.round(w * pk), fat = Math.round(Math.max(w * .8, kcal * .25 / 9)), carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, prot, fat, carb, pal, per, eff, tip, eau: Math.round(w * 35 / 100) / 10 };
}
function nutritionSheet() {
  const stop = nutGuard(); if (stop === 'enceinte' || stop === 'mineur') return sheet(`<h2>🍽️ Bien manger</h2><div class="tip" style="border-color:rgba(245,158,11,.55);line-height:1.5">🩺 ${NUT_STOP[stop]}</div>
    <h3 class="sec">Conseils généraux</h3><div class="mu small" style="line-height:1.7">• Des repas réguliers, sans en sauter.<br>• À chaque repas : légumes ou fruits, un féculent, une source de protéines.<br>• De l’eau tout au long de la journée, davantage quand tu bouges ou qu’il fait chaud.<br>• Mange à ta faim avant et après le sport.</div>
    <button class="btn pri w" style="margin-top:14px" onclick="closeSheet()">Fermer</button>`);
  const N = nutPlan(); if (!N) return sheet(`<h2>🍽️ Plan nutrition</h2><p class="mu small">Renseigne ton âge, taille et poids dans le Profil pour calculer ton plan.</p><button class="btn pri w" onclick="closeSheet();go('profil')">Aller au profil</button>`);
  const pc = (g, k) => Math.round(g * k / N.kcal * 100), meals = [['Petit-déjeuner', .25], ['Déjeuner', .35], ['Collation', .1], ['Dîner', .3]];
  sheet(`<h2>🍽️ Mon plan nutrition</h2>${stop ? `<div class="tip" style="border-color:rgba(245,158,11,.55);line-height:1.5;margin-bottom:10px">🩺 ${NUT_STOP[stop]}</div>` : ''}<p class="mu small">Objectif : <b>${stop && S.profile.obj === 'poids' ? 'maintien du poids' : OBJ[S.profile.obj] || 'Remise en forme'}</b> · activité retenue : ${String(Math.round(N.eff * 10) / 10).replace('.', ',')} séance(s) par semaine (la plus haute entre ton objectif et tes 4 dernières semaines)</p>
    <div class="kpi" style="text-align:center;margin:10px 0"><div class="l">Calories par jour</div><div class="v">${N.kcal} <small>kcal</small></div><div class="mu tiny">Métabolisme de base ${N.bmr} · dépense estimée ${N.tdee} kcal</div></div>
    <div class="macros"><div style="--c:#f472b6"><b>${N.prot} g</b><small>Protéines · ${pc(N.prot, 4)} %</small></div><div style="--c:#f59e0b"><b>${N.carb} g</b><small>Glucides · ${pc(N.carb, 4)} %</small></div><div style="--c:#38bdf8"><b>${N.fat} g</b><small>Lipides · ${pc(N.fat, 9)} %</small></div></div>
    <div class="tip" style="margin-top:12px">🎯 ${N.tip}</div>
    <h3 class="sec">Répartition sur la journée</h3>${meals.map(([n, k]) => `<div class="li" style="cursor:default"><span class="t"><b>${n}</b><small>${Math.round(N.kcal * k / 10) * 10} kcal · ${Math.round(N.prot * k)} g de protéines</small></span></div>`).join('')}
    <h3 class="sec">Repères protéines</h3><div class="mu small" style="line-height:1.7">100 g de poulet ≈ 30 g · 100 g de thon ≈ 25 g · 150 g de skyr ≈ 15 g · 2 œufs ≈ 12 g · 100 g de lentilles cuites ≈ 9 g · 30 g d’amandes ≈ 6 g</div>
    <h3 class="sec">Hydratation</h3><div class="mu small">Environ ${String(N.eau).replace('.', ',')} L par jour, + 0,5 L par heure de sport.</div>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Calcul : formule de Mifflin-St Jeor × niveau d’activité, protéines selon l’ISSN (1,4 à 2 g/kg). Ce sont des repères : ajuste de ±150 kcal selon l’évolution de ton poids sur 2 à 3 semaines. Grossesse, maladie ou trouble alimentaire : parles-en à un professionnel de santé.</p>`);
}
function createSession() {
  sheet(`<h2>Créer ma séance</h2><label class="f">Nom de la séance<input class="in cs-nom" id="csNom" maxlength="40" placeholder="ex. Haut du corps · Force"></label>
    <p class="mu small">Choisis le type, puis ajoute tes exercices. Pour chaque exercice tu règles tout : nombre de séries, répétitions (ou durée), charge, et le repos — identique entre chaque série ou différent série par série (bouton « ⏱️ Identique / Par série »). Lie-les avec 🔗 pour faire des supersets ou des circuits.</p>
    <div class="sports" style="margin-top:12px">${['muscu', 'hiit', 'mobilite', 'velo'].map(s => `<button class="sp" style="--c:${SPORTS[s].c}" onclick="csGo('${s}')"><span class="e">${SPORTS[s].ic}</span><b>${SPORTS[s].nom}</b></button>`).join('')}</div>`);
}
function csGo(sp) { const raw = (($('#csNom') || {}).value || '').trim().slice(0, 40), nom = raw || SESS_DEF[sp] || 'Ma séance'; closeSheet(); if (sp === 'velo') return setTimeout(() => bkBuilder(null, raw), 250);  startLive({ sport: sp, nom, items: [] }, { tplMode: true }); setTimeout(pickExo, 200); }
function libQueries(q) {
  const STOP = ['a', 'au', 'aux', 'la', 'le', 'les', 'de', 'du', 'des', 'l', 'd', 'avec', 'en', 'sur', 'the', 'with', 'on', 'of', 'and', 'to'];
  const base = lxN(q).split(' ').filter(Boolean).map(x => SYN[x] || x).join(' ').split(' ').filter(x => x && !STOP.includes(x));
  let t = ' ' + lxN(q).replace(/-/g, ' ') + ' ';
  EN_PHR.forEach(([en, fr]) => { t = t.replace(new RegExp(' ' + en.replace(/ /g, ' ?') + 's? ', 'g'), ' ' + fr + ' '); });
  const frQ = t.trim().split(' ').filter(Boolean).map(x => EN_W[x] || SYN[x] || x).join(' ').split(' ').filter(x => x && !STOP.includes(x));
  return frQ.join(' ') !== base.join(' ') ? [base, frQ] : [base];
}
function libSearch(q, base) {
  const QS = libQueries(q), all = QS[0];
  const has = (t, x) => t.includes(x) || (x.length > 4 && /[sx]$/.test(x) && t.includes(x.slice(0, -1)));
  return base.map(m => { const n = lxN(m.n), o = lxN((m.en || '') + ' ' + (m.al || '') + ' ' + m.mu + ' ' + m.mat + ' ' + m.g); const W = QS.find(L => L.every(x => has(n, x) || has(o, x))); if (!W) return null;
    const sc = (n.startsWith(W[0]) ? 4 : 0) + (W.every(x => n.includes(x)) ? 3 : 0) + (m.ext ? 0 : 2) + (ESSENTIELS.includes(m.id) ? 2 : 0) + (lastPerf(m.id) ? 2 : 0); return [sc, m]; })
    .filter(Boolean).sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).map(x => x[1]);
}
function recentMv() { const seen = []; [...S.sessions].sort((a, b) => b.date.localeCompare(a.date)).forEach(s => (s.items || []).forEach(it => { if (!seen.includes(it.mv) && mvById(it.mv)) seen.push(it.mv); })); return seen.slice(0, 10); }
function mvZoneCacheReset() { for (const k in mvZoneCache) delete mvZoneCache[k]; }
function myExoSync() {
  for (let i = LIB.length - 1; i >= 0; i--) if (LIB[i].own) LIB.splice(i, 1);
  (S.myExo || []).forEach(x => { const z = (MYG.find(g => g[0] === x.g) || [])[1], cat = x.g === 'Cardio' ? 'cardio' : /^Étirement/.test(x.g) ? 'etir' : 'force';
    LIB.push({ s: cat === 'etir' ? 'mobilite' : 'muscu', id: x.id, n: x.n, en: '', g: x.g, mat: x.mat || 'Aucun', niv: 1, mu: x.g + (x.g2 ? ', ' + x.g2 : ''), how: (x.notes || '').split('\n').map(t => t.trim()).filter(Boolean), err: [], tip: '', dose: '',
      pk: z ? [z] : [], sk: (MYG.find(g => g[0] === x.g2) || [])[1] ? [(MYG.find(g => g[0] === x.g2) || [])[1]] : [], cat, t: x.timed ? (cat === 'cardio' ? 600 : 30) : 0, own: 1 }); });
  try { mvZoneCacheReset(); } catch (e) {}
}
function myExoForm(id, name, pick) {
  const x = (S.myExo || []).find(e => e.id === id) || { n: (name || '').trim().replace(/^./, c => c.toUpperCase()), g: 'Pectoraux', g2: '', mat: 'Haltères', timed: 0, notes: '' };
  const opt = (L, v) => L.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('');
  sheet(`<h2>${id ? '✏️ Modifier mon exercice' : '✍️ Créer mon exercice'}</h2><p class="mu small">Il rejoint la bibliothèque : tu le retrouveras en recherche, dans tes séances types et tes statistiques.</p>
    <label class="f">Nom<input class="in" id="meN" maxlength="60" value="${esc(x.n)}" placeholder="ex. Pull-over à la poulie prise corde"></label>
    <div class="grid2"><label class="f">Muscle principal<select class="in" id="meG">${opt(MYG.map(g => g[0]), x.g)}</select></label><label class="f">Muscle secondaire<select class="in" id="meG2"><option value="">—</option>${opt(MYG.map(g => g[0]), x.g2)}</select></label></div>
    <div class="grid2"><label class="f">Matériel<select class="in" id="meM">${opt(MYMAT, x.mat)}</select></label><label class="f">Se mesure en<select class="in" id="meT"><option value="0" ${x.timed ? '' : 'selected'}>Répétitions</option><option value="1" ${x.timed ? 'selected' : ''}>Durée (secondes)</option></select></label></div>
    <label class="f">Comment le faire (facultatif, une étape par ligne)<textarea class="in" id="meH" rows="3" placeholder="Position de départ…&#10;Mouvement…">${esc(x.notes || '')}</textarea></label>
    <p class="mu tiny" style="margin:0 0 10px">Matériel « Aucun » = au poids du corps (bouton « ＋ Lest » disponible pendant la séance).</p>
    <button class="btn pri w" onclick="myExoSave('${id || ''}', ${pick ? 1 : 0})">${id ? 'Enregistrer' : pick && L ? 'Créer et ajouter à la séance' : 'Créer l’exercice'}</button>`);
}
function myExoSave(id, pick) {
  const n = (($('#meN') || {}).value || '').trim().slice(0, 60); if (n.length < 2) return toast('Donne un nom à l’exercice');
  if (!id && LIB.some(m => norm(m.n) === norm(n))) return toast('Cet exercice existe déjà dans la bibliothèque : cherche « ' + n + ' »', 4000);
  S.myExo = S.myExo || []; const g = $('#meG').value, g2 = $('#meG2').value, o = { n, g, g2: g2 !== g ? g2 : '', mat: $('#meM').value, timed: +$('#meT').value, notes: ($('#meH').value || '').slice(0, 600) };
  let x = S.myExo.find(e => e.id === id); if (x) Object.assign(x, o); else { x = { id: 'u_' + uid(), ...o }; S.myExo.push(x); }
  myExoSync(); save(); closeSheet();
  /* le nom affiché dans les séances passées suit la modification */
  if (id) S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv === id) it.n = n; }));
  if (pick && L && !id) { liveInsert(newItem(x.id)); renderLive(); toast('✅ ' + n + ' créé et ajouté'); }
  else { toast(id ? '✏️ Exercice modifié' : '✍️ Exercice créé : retrouve-le dans la bibliothèque'); if (typeof libRefresh === 'function') try { libRefresh(); } catch (e) {} if (route.v === 'lib') render(); }
}
async function myExoDel(id) {
  const x = (S.myExo || []).find(e => e.id === id); if (!x) return;
  const used = S.sessions.filter(s => (s.items || []).some(it => it.mv === id)).length;
  if (!await ask(`Supprimer « ${x.n} » de tes exercices ?${used ? `\nIl reste visible dans tes ${used} séance${used > 1 ? 's' : ''} passée${used > 1 ? 's' : ''}.` : ''}`)) return;
  S.sessions.forEach(s => (s.items || []).forEach(it => { if (it.mv === id && !it.n) it.n = x.n; }));
  S.myExo = S.myExo.filter(e => e.id !== id); myExoSync(); save(); closeSheet(); render(); toast('Exercice supprimé');
}
function myExoList() {
  const A = S.myExo || []; if (!A.length) return '';
  return `<h3 class="sec">✍️ Mes exercices (${A.length})</h3>${A.map(x => libRow(mvById(x.id))).join('')}`;
}
// image d'un mouvement : 2 images = animation départ ↔ arrivée
function mvImg(id, cls = '') {
  const m = IMG[id]; if (!m) return '';
  const src = i => `img/${m[2] || ''}${m[3] || id}-${i}.${m[0]}`;
  const ctl = cls === 'big' && m[1] > 1 ? `<span class="mvctl"><button onclick="event.stopPropagation();this.closest('.mvimg').classList.toggle('slow');this.textContent=this.closest('.mvimg').classList.contains('slow')?'🐢 Ralenti':'⏩ Normal'">⏩ Normal</button><button onclick="event.stopPropagation();const e=this.closest('.mvimg');e.classList.toggle('paused');this.textContent=e.classList.contains('paused')?'▶':'⏸'">⏸</button></span>` : '';
  const br = typeof IMG_BR === 'object' && m[0] === 'webp' ? IMG_BR[(m[2] || '') + (m[3] || id)] : 0; // v20.2 : photo sombre éclaircie
  return `<span class="mvimg ${cls} ${m[1] > 1 ? 'anim' : ''}"${br ? ` style="--br:${br}"` : ''}><img src="${src(0)}" alt="" loading="lazy">${m[1] > 1 ? `<img src="${src(1)}" alt="" loading="lazy">` : ''}${ctl}</span>`;
}
function mvZones(mv) {
  if (mvZoneCache[mv]) return mvZoneCache[mv];
  const m = LIB.find(x => x.id === mv); const txt = m ? (m.n + ' ' + m.mu).toLowerCase() : '';
  return mvZoneCache[mv] = Object.keys(ZRE).filter(z => ZRE[z].test(txt));
}
// repère chaque exercice cité dans le texte (même sans virgule : la dictée n’en met pas)
function mvMentions(t) {
  const H = [], add = (re, id) => { let m; while ((m = re.exec(t))) H.push({ i: m.index, e: m.index + m[0].length, id }); };
  Object.entries(ALIAS).forEach(([a, id]) => { if (mvById(id)) add(new RegExp(`\\b${a.split(' ').map(w => w + 's?').join('\\s+')}\\b`, 'g'), id); });
  LIB.forEach(m => { const n = norm(m.n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); if (n.length >= 5 && n.split(' ').length <= 5) add(new RegExp(`\\b${n.split(' ').map(w => w + 's?').join('\\s+')}\\b`, 'g'), m.id); });
  H.sort((a, b) => a.i - b.i || (b.e - b.i) - (a.e - a.i)); const out = []; H.forEach(h => { const l = out.at(-1); if (l && h.i < l.e) return; out.push(h); }); return out;
}
// ---- Bibliothèque de mouvements
function libView(k) {
  if (SPORTS[k].kind === 'cardio' && !LX.q) { LX.mode = 'tree'; LX.path = ['type', 'c_sport']; }
  return libExplorer('view');
}
// consignes de la grande bibliothèque : fichier séparé (440 Ko), chargé une fois puis gardé (hors ligne via le cache)
let LXHOW = null;
function libxHow() { return LXHOW || (LXHOW = fetch('libx-consignes.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(H => { LIB.forEach(m => { if (m.ext && H[m.id]) m.how = H[m.id]; }); return H; }).catch(e => { LXHOW = null; throw e; })); }
function openMv(id, fromLive) {
  const m = mvById(id); if (!m) return;
  if (m.ext && !m.how.length) { libxHow().then(() => { if (document.querySelector(`.sheet [data-mvid="${id}"]`)) openMv(id, fromLive); }).catch(() => { const o = document.getElementById('howL'); if (o) o.textContent = 'Consignes indisponibles hors connexion pour l’instant.'; }); }
  const zc = k => (m.pk || []).includes(k) ? '#818cf8' : (m.sk || []).includes(k) ? 'rgba(129,140,248,.4)' : null, hasZ = (m.pk || []).length;
  sheet(`<i hidden data-mvid="${m.id}"></i>${mvImg(m.id, 'big')}${IMG[m.id] && IMG[m.id][1] > 1 ? '<div class="mu tiny" style="text-align:center;margin:-4px 0 8px">Position de départ ↔ position d’arrivée</div>' : ''}
    <div class="mu tiny" style="text-transform:uppercase;letter-spacing:.08em;font-weight:800">${m.cat ? CATN[m.cat] : SPORTS[m.s].nom} · ${esc(m.g)}</div><h2>${esc(m.n)}</h2>${m.en ? `<div class="mu tiny" style="margin-top:-6px">En anglais : ${esc(m.en)}</div>` : ''}${m.own ? `<div class="row" style="gap:8px;margin:6px 0"><span class="pill ok">✍️ Mon exercice</span><button class="btn sm" onclick="myExoForm('${m.id}')">✏️ Modifier</button><button class="btn sm ghost" onclick="myExoDel('${m.id}')">🗑️ Supprimer</button></div>` : ''}
    <div class="row" style="flex-wrap:wrap;gap:6px;margin:8px 0"><span class="pill">🧰 ${esc(m.mat)}</span><span class="pill">Niveau ${lvl(m.niv)}</span>${m.dose ? `<span class="pill ok">⏱️ ${esc(m.dose)}</span>` : ''}</div>
    ${hasZ ? `<div class="mzbox">${bodyPair(zc)}</div><div class="mu small" style="text-align:center;margin-top:-4px"><b style="color:#a5b4fc">■</b> ${(m.pk || []).map(k => ZN[k]).join(', ')}${(m.sk || []).length ? ` &nbsp;<b style="color:rgba(129,140,248,.5)">■</b> ${m.sk.map(k => ZN[k]).join(', ')}` : ''}</div>` : `<div class="pill" style="margin-bottom:6px">💪 ${esc(m.mu)}</div>`}
    <h3 class="sec" style="margin-top:14px">Exécution${m.ext ? ' <span class="mu tiny" style="text-transform:none;letter-spacing:0">(consignes d’origine en anglais)</span>' : ''}</h3>${m.how.length ? `<ol class="how">${m.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : `<p class="mu small" id="howL">Chargement des consignes…</p>`}
    ${m.ext && m.how.length ? `<a class="btn sm w" style="text-decoration:none" target="_blank" rel="noopener" href="${trUrl(m.how.join(' '))}">🌐 Traduire les consignes en français</a>` : ''}
    ${(() => { const r = S.health && S.health.done && mvRisk(m.id); return r ? `<div class="tip" style="border-color:rgba(244,63,94,.5);margin-top:10px">🛡️ ${r.lvl >= 3 ? 'À éviter' : 'Prudence'} : ${esc(r.why)}.</div>` : ''; })()}
    ${m.err && m.err.length ? `<h3 class="sec">Erreurs fréquentes</h3><ul class="err">${m.err.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${m.tip ? `<div class="tip">💡 ${esc(m.tip)}</div>` : ''}
    ${mvProgressHtml(m.id)}${mvExtraHtml(m.id)}
    <a class="btn w" style="margin-top:14px;text-decoration:none" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((m.en || m.n) + (m.en ? ' exercise form' : ' technique exécution'))}">${ic('play')}Voir des vidéos de démonstration</a>
    ${fromLive ? '' : `<button class="btn pri w" style="margin-top:8px" onclick="closeSheet();quickStart('${m.s}','${m.id}')">${ic('plus')}Faire une séance avec ce mouvement</button>`}`);
  setTimeout(mvChartDraw, 60);
}
function mvHistory(mv, n = 3) {
  const out = [];
  for (const s of [...S.sessions].sort((a, b) => b.date.localeCompare(a.date))) { const it = (s.items || []).find(i => i.mv === mv && i.sets.some(z => z.done)); if (it) { out.push({ s, it }); if (out.length >= n) break; } }
  return out;
}
