// =====================================================================
// ApexFit v5.0 : bibliothèque complète (dossiers + silhouette), supersets / circuits, coach vocal,
// courbes par exercice, carte des muscles, score de forme, défis entre amis, hors ligne, disques, nutrition
// =====================================================================

// ---------- silhouette musculaire (face / dos), zones cliquables ----------
// chaque zone : liste de tracés pour le côté gauche (le côté droit est dessiné en miroir)
// silhouette dessinée sur une grille anatomique commune (centre x = 100) : demi-corps gauche, l’autre moitié en miroir
const BODY_F = {
  cou: ['M93 48h7v13h-7z'], trapezes: ['M93 60 74 63l19 4z'], epaules: ['M57 66c-9 3-14 11-14 26 6-3 12-4 19-4 3-9 1-17-5-22z'],
  pecs: ['M98 67c-12-3-23-1-30 6-6 10-3 21 4 26 9 5 18 4 26 1z'], biceps: ['M47 97c-4 13-3 28 1 38 4 4 9 3 11-1 3-12 3-25-1-37-4-4-8-4-11 0z'],
  avantbras: ['M45 150c-5 18-4 36 0 54h7c5-17 6-36 5-52-3-4-9-5-12-2z'], abdos: ['M90 104h8v56l-8-2z', 'M73 102l13 4v50l-9-5c-6-15-7-32-4-49z'],
  abducteurs: ['M69 195c-3 8-3 16-1 23l7-7 1-15z'], quadris: ['M75 200c-9 26-8 54-1 80h16c5-26 5-52 2-76z'], adducteurs: ['M93 206l6 2v42l-5 6c1-17 1-33-1-50z'],
  mollets: ['M72 300c-4 15-3 30 2 45h7c4-15 4-30 1-45z']
};
const BODY_B = {
  cou: ['M93 46h7v14h-7z'], trapezes: ['M100 56 80 63l-16 7 21 4 15 26z'], epaules: ['M57 66c-9 3-14 11-14 26 6-3 12-4 19-4 3-9 1-17-5-22z'],
  triceps: ['M46 96c-4 14-3 28 1 40 5 5 10 4 12-1 3-13 3-26-1-38-4-4-9-4-12-1z'], avantbras: ['M45 150c-5 18-4 36 0 54h7c5-17 6-36 5-52-3-4-9-5-12-2z'],
  milieudos: ['M100 78l-14 4 2 30 12 4z'], dorsaux: ['M84 84c-11 5-17 15-18 28 3 20 11 34 22 44h10v-38l-12-6z'], lombaires: ['M89 158l11 1v26l-14-1z'],
  fessiers: ['M99 191c-12-5-23-4-29 3-7 12-6 26 2 35 9 6 19 5 27 1z'], ischios: ['M72 236c-6 16-5 32 0 46h18c5-15 5-31 3-45z'], mollets: ['M72 296c-7 15-6 31 0 46h14c6-15 6-31 2-46z']
};
const BODY_BASE = `<circle cx="100" cy="30" r="18"/><rect x="92" y="44" width="16" height="20" rx="4"/><g id="bhalf"><path d="M100 58 72 61c-10 2-17 8-18 19l3 30c3 22 8 40 13 55l-4 30 34 5z"/>
  <path d="M54 68c-9 3-12 12-12 30l2 42c2 6 9 9 16 5l4-37c0-18-3-32-10-40z"/><path d="M44 144c-6 22-6 44-2 66h11c6-22 8-44 7-62-4-6-11-7-16-4z"/><ellipse cx="47" cy="222" rx="7" ry="11"/>
  <path d="M66 192c-6 30-4 64 4 96h22c5-30 7-60 7-88z"/><path d="M70 292c-5 25-4 50 4 76h14c6-26 7-51 4-76z"/><path d="M72 368h17l3 14H64z"/></g><use href="#bhalf" transform="translate(200 0) scale(-1 1)"/>`;
function bodySvg(side, col, click) {
  const Z = side === 'f' ? BODY_F : BODY_B;
  return `<svg viewBox="28 6 144 396" class="body" role="img" aria-label="Silhouette ${side === 'f' ? 'de face' : 'de dos'}"><g class="bb">${BODY_BASE.replace('id="bhalf"', `id="bh${side}${++bodySvg.n}"`).replace('href="#bhalf"', `href="#bh${side}${bodySvg.n}"`)}</g>${Object.entries(Z).map(([k, ps]) => {
    const c = col(k) || 'rgba(255,255,255,.07)', p = ps.map(d => `<path d="${d}"/>`).join('');
    return `<g class="mz${click ? ' ck' : ''}" data-z="${k}" fill="${c}" ${click ? `onclick="${click}('${k}')"` : ''}><title>${ZN[k]}</title>${p}<g transform="translate(200 0) scale(-1 1)">${p}</g></g>`;
  }).join('')}<text x="100" y="398" text-anchor="middle" class="bt">${side === 'f' ? 'FACE' : 'DOS'}</text></svg>`;
}
bodySvg.n = 0;
const bodyPair = (col, click) => `<div class="bodyp">${bodySvg('f', col, click)}${bodySvg('b', col, click)}</div>`;

// ---------- bibliothèque : état et arbre de dossiers ----------
var LX = { mode: 'body', path: [], q: '', eq: 'all', niv: 0, sec: false, ctx: 'view', added: 0 };
const EQG = [['all', 'Tout'], ['aucun', '🏠 Sans matériel', /^aucun|tapis|sol\b/i], ['halt', 'Haltères', /haltère/i], ['barre', 'Barre', /barre(?! fixe)|barre ez/i], ['fixe', 'Barre fixe', /barre fixe|anneaux|sangles/i],
  ['kb', 'Kettlebell', /kettlebell/i], ['poulie', 'Poulie / machine', /poulie|machine|smith|presse/i], ['elas', 'Élastique', /élastique/i], ['autre', 'Autre']];
function eqOk(m) {
  if (LX.eq === 'all') return true; const g = EQG.find(x => x[0] === LX.eq);
  if (g[2]) return g[2].test(m.mat || ''); return !EQG.some(x => x[2] && x[2].test(m.mat || ''));
}
const libBase = () => LIB.filter(m => (!LX.niv || m.niv === LX.niv) && eqOk(m));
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
const ZPATH = { pecs: ['haut'], dorsaux: ['haut', 'dos'], milieudos: ['haut', 'dos'], trapezes: ['haut', 'dos'], lombaires: ['haut', 'dos'], epaules: ['haut'], biceps: ['haut', 'bras'], triceps: ['haut', 'bras'], avantbras: ['haut', 'bras'],
  cou: ['haut'], quadris: ['bas'], ischios: ['bas'], fessiers: ['bas'], adducteurs: ['bas'], abducteurs: ['bas'], mollets: ['bas'], abdos: ['tronc'] };
function libNodes() { const out = [], T = libTree(); let n = T; out.push(n); for (const id of LX.path) { n = (n.kids || []).find(k => k.id === id); if (!n) break; out.push(n); } return out; }
function nodeItems(n, base) { if (n.f) return base.filter(n.f); const s = new Set(); (n.kids || []).forEach(k => nodeItems(k, base).forEach(m => s.add(m))); return [...s]; }
const libSort = L => L.sort((a, b) => (a.ext || 0) - (b.ext || 0) || a.niv - b.niv || a.n.localeCompare(b.n, 'fr'));
function libRow(m) {
  const act = LX.ctx === 'pick' ? `libPick('${m.id}')` : `openMv('${m.id}')`;
  return `<button class="li" onclick="${act}">${mvImg(m.id, 'thumb') || `<span class="em">${SPORTS[m.s].ic}</span>`}<span class="t"><b>${esc(m.n)}</b><small>${esc(m.mu || SPORTS[m.s].nom)} · ${esc(m.mat)}</small></span>${lvl(m.niv)}${LX.ctx === 'pick' ? ic('plus') : ''}</button>`;
}
function libZone(k) { LX.path = [...ZPATH[k], 'z_' + k]; LX.mode = 'tree'; libRefresh(); haptic(8); }
function libGo(n) { LX.path = LX.path.slice(0, n); libRefresh(); }
function libOpen(id) { LX.path.push(id); libRefresh(); const b = $('#libip') || $('#libi'); if (b) b.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
function libInner() {
  const base = libBase(), q = norm(LX.q.trim());
  const qk = LX.ctx === 'pick' && LX.mode === 'quick' && !LX.path.length;
  let h = `<div class="seg" style="margin:10px 0">${LX.ctx === 'pick' ? `<button class="${qk ? 'on' : ''}" onclick="LX.mode='quick';LX.path=[];libRefresh()">⚡ Rapide</button>` : ''}<button class="${LX.mode === 'body' && !LX.path.length ? 'on' : ''}" onclick="LX.mode='body';LX.path=[];libRefresh()">🧍 Silhouette</button><button class="${LX.mode === 'tree' || LX.path.length ? 'on' : ''}" onclick="LX.mode='tree';libRefresh()">📁 Dossiers</button></div>
    <div class="chips hs">${EQG.map(([k, l]) => `<button class="chip ${LX.eq === k ? 'on' : ''}" onclick="LX.eq='${k}';libRefresh()">${l}</button>`).join('')}</div>
    <div class="chips hs" style="margin-top:6px">${[[0, 'Tous niveaux'], [1, 'Débutant'], [2, 'Intermédiaire'], [3, 'Avancé']].map(([k, l]) => `<button class="chip ${LX.niv === k ? 'on' : ''}" onclick="LX.niv=${k};libRefresh()">${l}</button>`).join('')}
    <button class="chip ${LX.sec ? 'on' : ''}" onclick="LX.sec=!LX.sec;libRefresh()" title="Inclure les exercices où ce muscle travaille en second">+ muscles secondaires</button></div>`;
  if (q) {
    const R = libSearch(LX.q, base);
    return h + `<div class="mu small" style="margin:12px 4px 8px">${R.length} résultat${R.length > 1 ? 's' : ''} pour « ${esc(LX.q)} »</div>${R.slice(0, 150).map(libRow).join('') || '<div class="empty">Aucun résultat</div>'}${R.length > 150 ? '<div class="mu tiny" style="text-align:center">Affinez la recherche pour voir la suite</div>' : ''}`;
  }
  if (qk) return h + quickInner();
  if (LX.mode === 'body' && !LX.path.length) {
    const cnt = {}; Object.keys(ZN).forEach(k => cnt[k] = base.filter(m => (m.pk || []).includes(k) || (LX.sec && (m.sk || []).includes(k))).length);
    const mx = Math.max(1, ...Object.values(cnt));
    h += `<p class="mu small" style="margin:12px 4px 4px">Touchez un muscle pour voir ses exercices.</p>${bodyPair(k => `rgba(129,140,248,${(.25 + .65 * cnt[k] / mx).toFixed(2)})`, 'libZone')}
      <div class="zgrid">${Object.keys(ZN).map(k => `<button onclick="libZone('${k}')"><b>${ZN[k]}</b><small>${cnt[k]}</small></button>`).join('')}</div>`;
    return h;
  }
  const N = libNodes(), cur = N.at(-1);
  h += `<div class="crumb">${N.map((n, i) => i < N.length - 1 ? `<a onclick="libGo(${i})">${esc(n.n)}</a><span>›</span>` : `<b>${esc(n.n)}</b>`).join('')}</div>`;
  if (cur.kids) return h + cur.kids.map(k => { const c = nodeItems(k, base).length; return `<button class="li fold" onclick="libOpen('${k.id}')"><span class="em">${k.ic || (k.kids ? '📁' : '📂')}</span><span class="t"><b>${esc(k.n)}</b><small>${c} exercice${c > 1 ? 's' : ''}${k.kids ? ' · ' + k.kids.length + ' sous-dossiers' : ''}</small></span>${ic('right')}</button>`; }).join('');
  const R = libSort(nodeItems(cur, base));
  if (cur.z) h += `<div class="mini">${bodySvg(BODY_F[cur.z] ? 'f' : 'b', k => k === cur.z ? '#818cf8' : null)}<div class="mu small">${R.length} exercice${R.length > 1 ? 's' : ''} pour <b>${esc(cur.n)}</b>${LX.sec ? ' (principal ou secondaire)' : ''}. Classés du plus simple au plus avancé.</div></div>`;
  return h + (R.map(libRow).join('') || '<div class="empty">Aucun exercice avec ces filtres</div>');
}
function libExplorer(ctx) {
  LX.ctx = ctx || 'view';
  const p = LX.ctx === 'pick' ? 'p' : '';
  return `<div class="libx"><input class="in" id="libq${p}" type="search" placeholder="🔎 Rechercher parmi ${LIB.length} exercices (FR ou EN)…" value="${esc(LX.q)}" oninput="LX.q=this.value;libRefresh()"><div id="libi${p}" class="libi">${libInner()}</div></div>`;
}
// la fenêtre de choix (séance en cours) passe avant la page Exercices affichée derrière
function libRefresh() { const pk = $('#libip'); LX.ctx = pk ? 'pick' : 'view'; const b = pk || $('#libi'); if (b) b.innerHTML = libInner(); }
function vLib() { $('#view').innerHTML = `<h1 class="vt">Exercices</h1><p class="mu small" style="margin:-6px 4px 10px">${LIB.length} mouvements classés par muscle et par type. Photos et consignes pour chacun.</p>${libExplorer('view')}`; }
// choix d’un exercice pendant une séance (la fenêtre reste ouverte pour en ajouter plusieurs)
function libPick(id) {
  if (!L) return; L.items.push(newItem(id)); LX.added++; LX.ids.push(id); libRefresh(); renderLive(); haptic(10); toast('✅ ' + mvName({ mv: id }) + ' ajouté');
  const b = $('#pkDone'); if (b) b.textContent = `Terminé (${LX.added})`;
}

// ---------- fiche d’un exercice : muscles + courbe de progression ----------
function mvHist(mv) {
  return S.sessions.filter(s => (s.items || []).some(it => it.mv === mv && it.sets.some(z => z.done))).sort((a, b) => a.date.localeCompare(b.date)).map(s => {
    const it = s.items.find(i => i.mv === mv), d = it.sets.filter(z => z.done && z.w !== 'E');
    const kg = d.filter(z => +z.kg && +z.reps), rm = kg.length ? Math.max(...kg.map(z => e1rm(+z.kg, +z.reps))) : 0;
    return { date: s.date, rm, reps: Math.max(0, ...d.map(z => +z.reps || 0)), sec: Math.max(0, ...d.map(z => +z.sec || 0)), vol: d.reduce((a, z) => a + (+z.reps || 0) * (+z.kg || 0), 0), sets: d };
  });
}
function mvProgressHtml(mv) {
  const H = mvHist(mv); if (!H.length) return `<div class="tip">📈 Faites cet exercice une première fois : sa courbe de progression apparaîtra ici.</div>`;
  const k = H.some(x => x.rm) ? 'rm' : H.some(x => x.sec) ? 'sec' : 'reps', lab = { rm: '1RM estimé (kg)', sec: 'Meilleure tenue (s)', reps: 'Meilleure série (rép.)' }[k];
  const first = H.find(x => x[k]), last = H.at(-1), best = Math.max(...H.map(x => x[k])), gain = first && first[k] ? Math.round((last[k] - first[k]) / first[k] * 100) : 0;
  window.__mvc = { pts: H.filter(x => x[k]).map(x => [x.date, Math.round(x[k] * 10) / 10]), lab };
  return `<h3 class="sec">📈 Ma progression</h3><div class="card"><div class="grid3"><div class="kpi"><div class="l">Séances</div><div class="v" style="font-size:20px">${H.length}</div></div><div class="kpi"><div class="l">Record</div><div class="v" style="font-size:20px">${Math.round(best * 10) / 10}</div></div><div class="kpi"><div class="l">Évolution</div><div class="v" style="font-size:20px;color:${gain >= 0 ? 'var(--ac2)' : 'var(--dan)'}">${gain >= 0 ? '+' : ''}${gain} %</div></div></div>
    <canvas class="ch" id="mvChart" height="180" style="margin-top:10px"></canvas><div class="mu tiny">${lab}, par séance${k === 'rm' ? ` · <a onclick="closeSheet();CH.sel=['${mv}'];go('charges')">courbes détaillées ›</a>` : ''}</div>
    <div class="mu tiny" style="margin-top:8px">Dernière fois (${fmtDate(last.date, { day: 'numeric', month: 'short' })}) : ${last.sets.map(z => z.sec ? z.sec + ' s' : z.reps + (z.kg ? '×' + z.kg : '')).join(' · ')}</div></div>`;
}
function mvExtraHtml(mv) { return recordsHtml(mv) + videosHtml(mv); }
function mvChartDraw() { const c = $('#mvChart'); if (c && window.__mvc) drawLine(c, window.__mvc.pts, '#818cf8', false, true); }
const trUrl = t => 'https://translate.google.com/?sl=en&tl=fr&op=translate&text=' + encodeURIComponent(t);

// ---------- supersets / circuits ----------
// it.ss = true : l’exercice est enchaîné avec le suivant, sans repos ; le repos vient après le dernier du groupe
function grpOf(i) { let a = i, b = i; while (a > 0 && L.items[a - 1].ss) a--; while (L.items[b].ss && b + 1 < L.items.length) b++; return [a, b]; }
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
  for (let k = b + 1; k < L.items.length; k++) { const jj = L.items[k].sets.findIndex(z => !z.done); if (jj >= 0) return [k, jj]; }
  for (let k = 0; k < a; k++) { const jj = L.items[k].sets.findIndex(z => !z.done); if (jj >= 0) return [k, jj]; }
  return null;
}
// après une série : on enchaîne dans le superset, ou on lance le repos
function afterSet(i, j) {
  const [a, b] = grpOf(i), ns = nextSet(i, j);
  if (a !== b && ns && ns[0] > i && ns[0] <= b && ns[1] === j) {
    toast(`🔗 Enchaînez sans repos : ${mvName(L.items[ns[0]])}`); announce(ns[0], ns[1], 'Enchaînez : ');
    setTimeout(() => focusSet(ns[0], ns[1]), 300); return;
  }
  const r = a !== b ? Math.max(...L.items.slice(a, b + 1).map(x => +x.rest || 0)) : +L.items[i].rest || 0;
  if (r) restStart(r, i, j); else if (ns) announce(ns[0], ns[1]);
}
function focusSet(i, j) { const ex = $$('#live .ex')[i]; if (!ex) return; const row = [...ex.querySelectorAll('.set')].filter(r => r.querySelector('.n'))[j]; if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
function toggleSS(i) { L.items[i].ss = !L.items[i].ss; renderLive(); haptic(8); if (L.items[i].ss) toast('🔗 Superset : enchaînez les deux exercices, repos après le dernier'); }

// ---------- coach vocal ----------
function announce(i, j, pre = '') {
  if (!S.voice || !L || !L.items || !L.items[i]) return; const it = L.items[i], z = it.sets[j]; if (!z) return;
  const n = it.sets.length, last = j === n - 1;
  say(`${pre}${mvName(it)}. Série ${j + 1} sur ${n}. ${z.sec ? sayDur(z.sec) : (z.reps ? z.reps + ' répétitions' : 'Maximum de répétitions')}${+z.kg ? ' à ' + String(z.kg).replace('.', ' virgule ') + ' kilos' : ''}.${last ? ' Dernière série, donnez tout !' : ''}`);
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
const heatCol = v => !v ? null : v < 5 ? 'rgba(56,189,248,.55)' : v < 10 ? 'rgba(245,158,11,.75)' : v <= 20 ? 'rgba(34,197,94,.85)' : 'rgba(244,63,94,.85)';
function muscleMapCard() {
  const Z = weekZones(), any = Object.values(Z).some(v => v), main = ['pecs', 'dorsaux', 'epaules', 'quadris', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'];
  const low = main.filter(k => Z[k] < 4);
  return `<h3 class="sec">Muscles des 7 derniers jours</h3><div class="card">${bodyPair(k => heatCol(Z[k]), 'heatZone')}
    <div class="legend"><span><i style="background:rgba(56,189,248,.55)"></i>1–4</span><span><i style="background:rgba(245,158,11,.75)"></i>5–9</span><span><i style="background:rgba(34,197,94,.85)"></i>10–20</span><span><i style="background:rgba(244,63,94,.85)"></i>20+</span><span class="mu">séries</span></div>
    <p class="mu tiny" style="margin:8px 0 0;line-height:1.5">Repère : 10 à 20 séries par muscle et par semaine pour progresser (séries d’échauffement exclues, muscles secondaires comptés pour moitié).</p>
    ${any && low.length ? `<div class="mu small" style="margin-top:10px">À travailler : ${low.slice(0, 5).map(k => `<button class="chip" onclick="libFromZone('${k}')">${ZN[k]}</button>`).join(' ')}</div>` : any ? '' : '<div class="mu small" style="margin-top:8px">Pas encore de séance de renforcement cette semaine.</div>'}</div>`;
}
function heatZone(k) { const v = Math.round(weekZones()[k] * 10) / 10; toast(`${ZN[k]} : ${v} série${v > 1 ? 's' : ''} cette semaine`); }
function libFromZone(k) { LX.q = ''; LX.path = [...ZPATH[k], 'z_' + k]; LX.mode = 'tree'; go('lib'); }

// ---------- score de forme du jour (0–100) ----------
function readiness() {
  const r = readyToday(), L7 = loadStats(), parts = [];
  let q = null; if (r) { q = Math.round((r.avg - 1) / 4 * 100); parts.push(['Ressenti (sommeil, énergie, courbatures, stress)', q]); }
  let ld = 80; if (L7.ratio != null && L7.hist) ld = L7.ratio > 1.5 ? 35 : L7.ratio > 1.3 ? 60 : L7.ratio < .6 ? 85 : 100; parts.push(['Charge des 7 derniers jours vs 4 semaines', ld]);
  const last = [...S.sessions].sort((a, b) => b.date.localeCompare(a.date))[0], ds = last ? daysSince(last.date) : 9;
  const hard = last && (+last.rpe || 6) >= 8, rec = ds === 0 ? (hard ? 45 : 70) : ds === 1 ? (hard ? 65 : 85) : 100; parts.push(['Récupération depuis la dernière séance', rec]);
  const sl = sleepToday(); if (sl) parts.push([`Sommeil (${String(sl).replace('.', ',')} h)`, sleepScore(sl)]);
  let score = Math.round(q != null ? q * .55 + ld * .25 + rec * .2 : ld * .55 + rec * .45); if (sl) score = Math.round(score * .8 + sleepScore(sl) * .2);
  const adv = score >= 80 ? 'Feu vert : bonne journée pour viser un record ou une séance intense.' : score >= 60 ? 'Séance normale, sans forcer les records.' : score >= 45 ? 'Séance allégée conseillée : moins de séries, effort modéré.' : 'Priorité à la récupération : mobilité, marche, sommeil.';
  return { score, parts, adv, known: !!r };
}
function readinessHtml() {
  const R = readiness();
  return `<div class="row" style="gap:12px;align-items:center"><div style="flex:none">${ring(R.score)}</div><div style="flex:1"><b>Forme du jour : ${R.score}/100</b><div class="mu small" style="margin-top:3px">${R.adv}</div>${R.known ? '' : '<div class="mu tiny" style="margin-top:4px">Estimation sans ressenti : touchez « Forme du jour » pour l’affiner.</div>'}</div></div>`;
}
function readinessSheet() {
  const R = readiness();
  sheet(`<h2>Forme du jour</h2><div style="display:grid;place-items:center;margin:8px 0">${ring(R.score)}</div><p class="small" style="text-align:center">${R.adv}</p>
    ${R.parts.map(([l, v]) => `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><span class="small">${l}</span><b>${v}</b></div><div class="pbar"><i style="width:${v}%"></i></div></div>`).join('')}
    ${sleepRow()}${cycleHtml()}<p class="mu tiny" style="line-height:1.5;margin-top:10px">Inspiré des scores de récupération des montres : ressenti du jour (55 %), rapport charge aiguë / chronique (25 %), délai depuis la dernière séance (20 %), puis le sommeil compte pour 20 % du total s’il est renseigné. C’est un repère, pas un avis médical.</p>
    <button class="btn pri w" onclick="readyForm()">📝 Mettre à jour mon ressenti</button>`);
}

// ---------- calculateur de disques ----------
var PLATES = [25, 20, 15, 10, 5, 2.5, 1.25], PLATE_C = { 25: '#ef4444', 20: '#3b82f6', 15: '#eab308', 10: '#22c55e', 5: '#e5e7eb', 2.5: '#f43f5e', 1.25: '#94a3b8', 0.5: '#64748b' };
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

// ---------- défis entre amis (tout passe par le lien, aucun serveur) ----------
const DEFI_T = {
  reps: ['💪', 'Max de répétitions en une série', 'rép.', 'max'], tenue: ['⏱', 'Tenue la plus longue', 's', 'max'], chrono: ['🏁', 'Le plus rapide pour finir', 's', 'min'],
  km: ['🏃', 'Le plus de kilomètres', 'km', 'max'], seances: ['📅', 'Le plus de séances', 'séances', 'max'], rm: ['🏋️', 'Meilleur 1RM estimé', 'kg', 'max']
};
const DEFI_P = [['reps', 'pompe', 'Max de pompes'], ['reps', 'tractions', 'Max de tractions'], ['tenue', 'gainage', 'Gainage le plus long'], ['chrono', 'burpee', '100 burpees chrono'], ['km', '', 'Le plus de km en 7 jours'], ['seances', '', 'Le plus de séances en 14 jours'], ['rm', 'dc', 'Meilleur développé couché']];
const me = () => (S.profile.prenom || '').trim() || 'Moi';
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
const fmtV = (d, v) => d.kind === 'chrono' ? mmss(v) : String(v).replace('.', ',') + ' ' + DEFI_T[d.kind][2];
function vDefis() {
  const D = (S.defis || []).slice().sort((a, b) => b.fin.localeCompare(a.fin));
  let h = `<h1 class="vt">Défis entre amis</h1><p class="mu small" style="margin:-6px 4px 12px">Lancez un défi, envoyez le lien. Chacun ajoute son score et renvoie le lien : le classement voyage avec, sans compte ni serveur.</p>
    <button class="btn pri w" onclick="defiNew()">${ic('plus')}Lancer un défi</button>`;
  h += D.length ? D.map(d => { const R = defiRank(d), pos = R.findIndex(([n]) => n === me()), fini = d.fin < today(); return `<button class="li" onclick="defiOpen('${d.id}')"><span class="em">${DEFI_T[d.kind][0]}</span><span class="t"><b>${esc(d.nom)}</b><small>${R.length} participant${R.length > 1 ? 's' : ''} · ${fini ? 'terminé' : 'jusqu’au ' + fmtDate(d.fin, { day: 'numeric', month: 'short' })}${pos >= 0 ? ' · vous êtes ' + (pos + 1) + (pos ? 'e' : 'er') : ''}</small></span>${ic('right')}</button>`; }).join('')
    : `<div class="card empty" style="margin-top:12px"><div class="e">🏆</div>Aucun défi pour l’instant. Lancez-en un et envoyez-le à vos amis !</div>`;
  $('#view').innerHTML = h;
}
function defiNew() {
  sheet(`<h2>Nouveau défi</h2><p class="mu small">Choisissez un modèle :</p>${DEFI_P.map(([k, mv, n], i) => `<button class="li" onclick="defiCreate(${i})"><span class="em">${DEFI_T[k][0]}</span><span class="t"><b>${n}</b><small>${DEFI_T[k][1]}${['km', 'seances', 'rm'].includes(k) ? ' · score calculé depuis vos séances' : ''}</small></span>${ic('plus')}</button>`).join('')}
    <button class="li" onclick="defiCustom()"><span class="em">✍️</span><span class="t"><b>Défi personnalisé</b><small>Votre mouvement, votre règle</small></span>${ic('plus')}</button>`);
}
function defiCreate(i, o) {
  const [kind, mv, nom] = o || DEFI_P[i], dur = kind === 'seances' ? 14 : 7, f = new Date(); f.setDate(f.getDate() + dur - 1);
  if (!S.profile.prenom) { const p = prompt('Votre prénom (affiché dans le classement) :'); if (!p) return; S.profile.prenom = p.trim().slice(0, 20); }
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
    <div class="card" style="margin-top:10px">${R.length ? R.map(([n, v], i) => `<div class="row podium ${n === me() ? 'me' : ''}"><span class="rk">${['🥇', '🥈', '🥉'][i] || i + 1}</span><b style="flex:1">${esc(n)}</b><span>${fmtV(d, v.v)}</span></div>`).join('') : '<div class="mu small">Pas encore de score : soyez le premier !</div>'}</div>
    <label class="f" style="margin-top:12px">Mon score (${d.kind === 'chrono' ? 'minutes:secondes' : T[2]})<input class="in" id="dfV" inputmode="decimal" value="${mine ? (d.kind === 'chrono' ? mmss(mine) : mine) : auto || ''}"></label>
    ${auto ? `<div class="mu tiny" style="margin:-4px 2px 8px">Calculé depuis vos séances de la période : ${fmtV(d, auto)}</div>` : ''}
    <div class="grid2"><button class="btn" onclick="defiSave('${d.id}')">💾 Enregistrer</button><button class="btn pri" onclick="defiSave('${d.id}',1)">📤 Envoyer le lien</button></div>
    ${d.mv && mvById(d.mv) && !['km', 'seances'].includes(d.kind) ? `<button class="btn w" style="margin-top:8px" onclick="closeSheet();quickStart('${mvById(d.mv).s}','${d.mv}')">${ic('play')}Faire l’épreuve maintenant</button>` : ''}
    <button class="btn ghost w" style="margin-top:8px" onclick="if(confirm('Supprimer ce défi de votre téléphone ?')){S.defis=S.defis.filter(x=>x.id!=='${d.id}');save();closeSheet();render()}">${ic('trash')}Supprimer</button>`);
}
async function defiSave(id, share) {
  const d = S.defis.find(x => x.id === id), raw = ($('#dfV').value || '').trim().replace(',', '.');
  const v = d.kind === 'chrono' ? (raw.includes(':') ? raw.split(':').reduce((a, x) => a * 60 + (+x || 0), 0) : +raw) : +raw;
  if (v > 0) { const old = d.scores[me()], better = !old || (DEFI_T[d.kind][3] === 'min' ? v < old.v : v > old.v) || ['km', 'seances'].includes(d.kind); if (better) d.scores[me()] = { v, d: today() }; save(); }
  if (!share) { toast('💾 Score enregistré'); return defiOpen(id); }
  const url = appUrl() + '#d=' + await pack({ i: d.id, n: d.nom, k: d.kind, m: d.mv, a: d.debut, f: d.fin, b: d.by, s: d.scores }), R = defiRank(d);
  const text = `🏆 Défi ApexFit « ${d.nom} » : ${R.length ? R.slice(0, 3).map(([n, x], i) => `${i + 1}. ${n} (${fmtV(d, x.v)})`).join(', ') : 'à toi de commencer'}. Relève le défi !`;
  if (navigator.share) { try { await navigator.share({ title: 'Défi ApexFit', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('🔗 Lien du défi copié'); } catch (e) { prompt('Copiez ce lien :', url); }
}
async function checkDefi() {
  const m = location.hash.match(/^#d=([\w-]+)/); if (!m) return false;
  try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  try {
    const o = await unpack(m[1]); if (!o || !DEFI_T[o.k] || !/^[\w]{4,20}$/.test(o.i)) throw 0;
    S.defis = S.defis || []; let d = S.defis.find(x => x.id === o.i), cl = s => String(s || '').slice(0, 60);
    if (!d) { d = { id: o.i, nom: cl(o.n), kind: o.k, mv: cl(o.m), debut: /^\d{4}-\d\d-\d\d$/.test(o.a) ? o.a : today(), fin: /^\d{4}-\d\d-\d\d$/.test(o.f) ? o.f : today(), by: cl(o.b).slice(0, 20), scores: {} }; S.defis.push(d); }
    Object.entries(o.s || {}).slice(0, 50).forEach(([n, v]) => { n = cl(n).slice(0, 20); if (!v || !(+v.v > 0)) return; const old = d.scores[n]; if (!old || (v.d || '') >= (old.d || '')) d.scores[n] = { v: +v.v, d: cl(v.d).slice(0, 10) }; });
    save(); go('defis'); defiOpen(d.id); toast('🏆 Défi reçu : ajoutez votre score et renvoyez le lien !', 3500);
  } catch (e) { toast('Lien de défi invalide'); }
  return true;
}

// ---------- hors ligne : toutes les photos ----------
const IMGCACHE = 'apexfit-img-v1';
const allImgUrls = () => Object.entries(IMG).flatMap(([id, [e, n, d]]) => [...Array(n)].map((_, k) => `img/${d || ''}${id}-${k}.${e}`));
async function offlineCount() {
  if (!('caches' in window)) return null; const c = await caches.open(IMGCACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  const all = allImgUrls(); return { have: all.filter(u => have.has(new URL(u, location.href).pathname)).length, tot: all.length };
}
async function offlineSheet() {
  sheet(`<h2>📶 Mode hors ligne</h2><p class="mu small" style="line-height:1.5">L’appli fonctionne sans réseau. Les photos des ${LIB.length} exercices se téléchargent au fur et à mesure que vous les consultez ; vous pouvez aussi tout enregistrer d’un coup (≈ 15 Mo) pour la salle sans réseau.</p>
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
  toast(fail ? `⚠️ ${fail} photos non téléchargées (réseau ?) : réessayez` : '✅ Toutes les photos sont disponibles hors ligne', 3500); if ($('#offSt')) offlineSheet();
}

// ---------- plan nutrition selon l’objectif ----------
const NUT_OBJ = { forme: [0, 1.6, 'Équilibre : assiette ½ légumes, ¼ protéines, ¼ féculents.'], muscle: [.1, 1.8, 'Léger surplus (+10 %) : visez +0,25 à 0,5 % de poids par semaine, pas plus.'],
  force: [.05, 1.8, 'Glucides autour des séances lourdes pour garder l’énergie.'], poids: [-.18, 2, 'Déficit modéré (-15 à -20 %) : protéines hautes pour garder le muscle, ~0,5 à 1 % de poids perdu par semaine.'],
  endurance: [.05, 1.5, 'Glucides en priorité les jours de sorties longues ; collation 1–2 h avant.'], mobilite: [0, 1.4, 'Alimentation variée, hydratation, fruits et légumes à chaque repas.'] };
function nutPlan() {
  const P = S.profile, w = bodyKg(), h = +P.taille, a = +P.age; if (!w || !h || !a) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (P.sexe === 'f' ? -161 : 5);
  const d0 = new Date(); d0.setDate(d0.getDate() - 28); const per = S.sessions.filter(s => s.date >= ymd(d0)).length / 4, eff = Math.max(per, +P.jours || 0);
  const pal = eff >= 6 ? 1.725 : eff >= 4 ? 1.6 : eff >= 2.5 ? 1.5 : eff >= 1 ? 1.4 : 1.3, [adj, pk, tip] = NUT_OBJ[P.obj] || NUT_OBJ.forme;
  const tdee = bmr * pal, kcal = Math.round(tdee * (1 + adj) / 10) * 10, prot = Math.round(w * pk), fat = Math.round(Math.max(w * .8, kcal * .25 / 9)), carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, prot, fat, carb, pal, per, eff, tip, eau: Math.round(w * 35 / 100) / 10 };
}
function nutritionSheet() {
  const N = nutPlan(); if (!N) return sheet(`<h2>🍽️ Plan nutrition</h2><p class="mu small">Renseignez votre âge, taille et poids dans le Profil pour calculer votre plan.</p><button class="btn pri w" onclick="closeSheet();go('profil')">Aller au profil</button>`);
  const pc = (g, k) => Math.round(g * k / N.kcal * 100), meals = [['Petit-déjeuner', .25], ['Déjeuner', .35], ['Collation', .1], ['Dîner', .3]];
  sheet(`<h2>🍽️ Mon plan nutrition</h2><p class="mu small">Objectif : <b>${OBJ[S.profile.obj] || 'Remise en forme'}</b> · activité retenue : ${String(Math.round(N.eff * 10) / 10).replace('.', ',')} séance(s) par semaine (la plus haute entre votre objectif et vos 4 dernières semaines)</p>
    <div class="kpi" style="text-align:center;margin:10px 0"><div class="l">Calories par jour</div><div class="v">${N.kcal} <small>kcal</small></div><div class="mu tiny">Métabolisme de base ${N.bmr} · dépense estimée ${N.tdee} kcal</div></div>
    <div class="macros"><div style="--c:#f472b6"><b>${N.prot} g</b><small>Protéines · ${pc(N.prot, 4)} %</small></div><div style="--c:#f59e0b"><b>${N.carb} g</b><small>Glucides · ${pc(N.carb, 4)} %</small></div><div style="--c:#38bdf8"><b>${N.fat} g</b><small>Lipides · ${pc(N.fat, 9)} %</small></div></div>
    <div class="tip" style="margin-top:12px">🎯 ${N.tip}</div>
    <h3 class="sec">Répartition sur la journée</h3>${meals.map(([n, k]) => `<div class="li" style="cursor:default"><span class="t"><b>${n}</b><small>${Math.round(N.kcal * k / 10) * 10} kcal · ${Math.round(N.prot * k)} g de protéines</small></span></div>`).join('')}
    <h3 class="sec">Repères protéines</h3><div class="mu small" style="line-height:1.7">100 g de poulet ≈ 30 g · 100 g de thon ≈ 25 g · 150 g de skyr ≈ 15 g · 2 œufs ≈ 12 g · 100 g de lentilles cuites ≈ 9 g · 30 g d’amandes ≈ 6 g</div>
    <h3 class="sec">Hydratation</h3><div class="mu small">Environ ${String(N.eau).replace('.', ',')} L par jour, + 0,5 L par heure de sport.</div>
    <a class="btn w" style="margin-top:14px;text-decoration:none" href="${gardeMangerUrl()}" target="_blank" rel="noopener">🛒 Envoyer mes objectifs à Mon Garde-Manger</a>
    <p class="mu tiny" style="margin-top:10px;line-height:1.5">Calcul : formule de Mifflin-St Jeor × niveau d’activité, protéines selon l’ISSN (1,4 à 2 g/kg). Ce sont des repères : ajustez de ±150 kcal selon l’évolution de votre poids sur 2 à 3 semaines. Grossesse, maladie ou trouble alimentaire : parlez-en à un professionnel de santé.</p>`);
}

// ---------- boîte à outils (accueil) ----------
function toolsCard() {
  const T = [['📚', 'Exercices', LIB.length + ' mouvements', "go('lib')"], ['🏆', 'Défis', (S.defis || []).length ? (S.defis || []).length + ' en cours' : 'entre amis', "go('defis')"], ['🧮', 'Disques', 'calculateur', 'plateCalc()'],
    ['🍽️', 'Nutrition', nutPlan() ? nutPlan().kcal + ' kcal/j' : 'mon plan', 'nutritionSheet()'], ['📈', 'Charges', 'courbes', "go('charges')"], ['🎧', 'Cardio guidé', 'à la voix', 'guideSheet()'], ['🧬', 'Sur mesure', 'programme', 'customProgSheet()'], ['✍️', 'Créer', 'ma séance', 'createSession()'], ['📊', 'Bilan', 'semaine · mois', "bilanSheet()"], ['📲', 'Raccourcis', 'iPhone, Siri', 'shortcutsSheet()'], ['⏱', 'Chrono', 'de repos', 'quickTimer()'], ['📶', 'Hors ligne', 'photos', 'offlineSheet()']];
  return `<h3 class="sec">Outils</h3><div class="tools">${T.map(([e, n, s, a]) => `<button onclick="${a}"><span>${e}</span><b>${n}</b><small>${esc(s)}</small></button>`).join('')}</div>`;
}
function createSession() {
  sheet(`<h2>Créer ma séance</h2><p class="mu small">Choisissez le sport, puis ajoutez vos exercices depuis la bibliothèque. Liez-les avec 🔗 pour faire des supersets ou des circuits.</p>
    <div class="sports" style="margin-top:12px">${['muscu', 'hiit', 'mobilite'].map(s => `<button class="sp" style="--c:${SPORTS[s].c}" onclick="closeSheet();startLive({sport:'${s}',nom:'Ma séance',items:[]},{tplMode:true});setTimeout(pickExo,200)"><span class="e">${SPORTS[s].ic}</span><b>${SPORTS[s].nom}</b></button>`).join('')}</div>`);
}
