// ===================== v36.0 : modifier un exercice de la séance du programme AVANT de commencer (bouton « Détail ») =====================
// Demande de Nat (31/12/2026). S.prog.ed = { k: clé de la séance, L: [{ f: exercice prévu, o: son rang s’il revient plusieurs fois, t: remplaçant, x: retiré, n: séries, r: répétitions, s: secondes, kg, p: repos }] }
// Appliqué dans nextProgSession APRÈS guardSession : accueil, détail, lancement et montre lisent la même séance. Un remplaçant devenu déconseillé (douleur notée ensuite) est ignoré : le programme adapté reprend sa place.
// Jamais sur un soin ni sur un programme de rééducation.
const edBad = mv => { const z = activePain(); return !!mvRisk(mv) || (z.length > 0 && zoneHit(mv, z)); };
const edMax = () => repOn() ? 3 : 10; // reprise : 3 séries au maximum, comme repCap()
const edList = k => { const E = S.prog && S.prog.ed; return E && E.k === k ? E.L : []; };
const edPl = it => Array.from({ length: +it.sets || 1 }, (_, i) => { const c = it.cs && it.cm === it.mv ? it.cs[Math.min(i, it.cs.length - 1)] : null; return c ? [+(c.sec ?? c.reps) || 0, +c.kg || 0] : [+(it.sec || it.reps) || 0, 0]; }); // prévu au départ, lu par le coach
function edApply(s) {
  if (!s || !Array.isArray(s.items)) return s; const E = edList(s.key), N = {}; let ch = 0;
  const out = s.items.flatMap(it => {
    if (it.soin || Array.isArray(it.sets)) return [it];
    const f = it.mv, o = N[f] = (N[f] ?? -1) + 1, e = E.find(x => x.f === f && x.o === o); if (!e) return [{ ...it, eo: [f, o] }];
    if (e.x) { ch++; return []; }
    const q = { ...it, eo: [f, o], ed: { f, pl: edPl(it), n: e.n, r: e.r, kg: e.kg } }, to = e.t && mvById(e.t) && !edBad(e.t) ? e.t : '';
    if (to) {
      ch++; q.mv = to; q.n = undefined; ['matNote', 'note', 'again', 'iso', 'test', 'amrap', 'pyrReps', 'ss'].forEach(k => delete q[k]);
      const z = newItem0(to).sets[0] || {}, t = z.sec != null; if (t && !q.sec) { q.sec = +z.sec || 30; delete q.reps; delete q.rm; delete q.tempo; } else if (!t && q.sec) { delete q.sec; q.reps = +z.reps || 10; }
    } else if (e.t) { delete q.ed; return [q]; }
    if (e.n) q.sets = Math.min(e.n, edMax()); if (e.r && !q.sec) q.reps = e.r; if (e.s && q.sec) q.sec = e.s; if (e.p != null) q.rest = e.p;
    if (q.cs && (e.r || e.s || e.kg != null)) q.cs = q.cs.map(c => ({ ...c, ...(e.r && c.sec == null ? { reps: e.r } : {}), ...(e.s && c.sec != null ? { sec: e.s } : {}), ...(e.kg != null ? { kg: e.kg } : {}) }));
    return [q];
  });
  if (!out.some(it => !it.soin)) return s;
  return { ...s, items: out, ...(ch ? { nom: String(s.nom).replace(/^((?:Sem\. \d+ · )?[^·]+?)(?: · .*)?$/, '$1 · modifiée par toi') } : {}) };
}
// les réglages automatiques (semaine allégée, match, charge conseillée) ne reviennent pas sur ce que la personne a réglé elle-même
function edKeep(items, tune) {
  const K = items.map(it => it.ed ? it.sets.length : 0); tune();
  items.forEach((it, i) => { const e = it.ed; if (!e) return;
    if (e.n) { while (it.sets.length > K[i]) it.sets.pop(); while (it.sets.length < K[i]) it.sets.push({ ...it.sets.at(-1) }); }
    if (e.r) it.sets.forEach(z => { if (z.sec == null && z.w !== 'E') z.reps = e.r; });
    if (e.kg != null) { it.sets.forEach(z => { if (z.w !== 'E') z.kg = e.kg || ''; }); it.sug = null; } });
  return items;
}
// ---------- écran ----------
const edNow = () => { const nx = nextProgSession(), r = readyToday(); return nx ? { nx, s: r && r.mode === 'light' ? express(nx.s) : nx.s } : null; };
function edGet(f, o) { const n = nextProgSession(), k = n && n.s.key; if (!n) return null; if (!S.prog.ed || S.prog.ed.k !== k) S.prog.ed = { k, L: [] }; let e = S.prog.ed.L.find(x => x.f === f && x.o === o); if (!e) S.prog.ed.L.push(e = { f, o }); return e; }
function edDone() { const E = S.prog && S.prog.ed; if (E) { E.L = E.L.filter(e => Object.keys(e).some(k => k !== 'f' && k !== 'o' && e[k] != null)); if (!E.L.length) delete S.prog.ed; } save(); render(); }
function edItem(f, o) { const x = edNow(); return x && (liveItems(JSON.parse(JSON.stringify(x.s)), { src: { type: 'prog', key: x.nx.s.key } }) || []).find(it => it.eo && it.eo[0] === f && it.eo[1] === o); }
const edArgs = (f, o) => `'${f}',${o}`;
function edSheet(f, o) {
  const it = edItem(f, o); if (!it) return seanceApercu(); const x = edNow(), A = edArgs(f, o), W = it.sets.filter(z => z.w !== 'E'), z = W.at(-1) || {}, m = mvById(it.mv) || {}, t = z.sec != null, ch = !!it.ed, fix = it.pyr || it.test || it.mv === 'alphabet', kgOn = !t && x.s.sport === 'muscu' && !(/^aucun/i.test(m.mat || '') && !+z.kg);
  const row = (l, v, k, d) => `<div class="ce-st"><span>${l}</span><div class="stepper"><button onclick="edStep(${A},'${k}',${-d})" aria-label="${l} : moins">−</button><span>${v}</span><button onclick="edStep(${A},'${k}',${d})" aria-label="${l} : plus">+</button></div></div>`;
  const inS = new Set((x.s.items || []).map(i => i.mv)), alt = edAlts(it, inS), main = (x.s.items || []).filter(i => !i.soin).length;
  const li = q => `<button class="li" onclick="edSwap(${A},'${q.id}')">${mvImg(q.id, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(q.n)}</b><small>${esc(q.mat)}${(q.pk || []).length ? ' · ' + q.pk.map(k => ZN[k]).join(', ') : ''}</small></span></button>`;
  sheet(`<button class="sub-back" onclick="seanceApercu()">${ic('left')} Ma séance</button><h2>${esc(mvName(it))}</h2><p class="mu small">Pour cette séance seulement.${it.ed && it.mv !== f ? ` Prévu : ${esc(mvName({ mv: f }))}.` : ''}</p>
    ${fix ? `<p class="small">${esc(apSets(it))}</p>` : row('Séries', W.length, 'n', 1) + (t ? row('Durée', secTxt(+z.sec || 0), 's', 5) : row('Répétitions', z.reps ?? '?', 'r', 1)) + (kgOn ? row('Charge', +z.kg ? kgTxt(z.kg) + ' kg' : 'À choisir', 'kg', 1) : '')}
    ${row('Repos', restTxt(it.rest || 0), 'p', 15)}
    ${edMax() < 10 ? '<p class="mu tiny" style="margin:5px 0 0">Mode reprise : 3 séries au maximum.</p>' : ''}
    <h3 class="sec">Remplacer par</h3><input class="in" type="search" placeholder="Chercher un exercice" aria-label="Chercher un exercice" oninput="edFind(${A},this.value)" autocomplete="off"><div id="edRes" style="margin-top:8px">${alt.slice(0, 4).map(li).join('') || '<p class="mu small">Rien d’équivalent avec ton matériel : cherche par nom.</p>'}${alt.length > 4 ? `<details><summary class="mu small" style="margin:8px 2px;min-height:44px;display:flex;align-items:center">Plus de choix</summary>${alt.slice(4).map(li).join('')}</details>` : ''}</div>
    <button class="btn pri w" style="margin-top:14px" onclick="seanceApercu()">Revenir à ma séance</button>
    ${ch ? `<button class="btn ghost w" style="margin-top:8px" onclick="edReset(${A})">Remettre comme prévu</button>` : ''}${main > 1 ? `<button class="btn ghost w" style="margin-top:8px" onclick="edRemove(${A})">Retirer de cette séance</button>` : ''}`); loadThumbs();
}
// même muscle, puis même genre d’effort : une tenue se remplace d’abord par une tenue, et un saut n’est proposé qu’en dernier
function edAlts(it, inS) {
  const t = it.sets.some(z => z.sec != null), J = /saut|jump|pogo|pliom/i, j0 = J.test(mvName(it)), pts = q => (((prescribe(q.id) || {}).sec != null) === t ? 0 : 1) + (!j0 && J.test(q.n + ' ' + (q.en || '')) ? 2 : 0);
  return altsFor(it.mv, 60).filter(q => !inS.has(q.id) && !edBad(q.id)).map((q, i) => [pts(q) * 100 + i, q]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(x => x[1]);
}
// ligne d’un exercice modifié, dans « Détail » : ce qu’il remplace, et le garder partout (dans la ligne : un message passager serait coupé par la fenêtre)
const edNote = it => !it.ed ? '' : it.mv === it.ed.f ? '<div class="tiny ed-ok">Réglé par toi</div>' : `<div class="tiny ed-ok">Remplace ${esc(mvName({ mv: it.ed.f }))}</div><button class="ed-al" onclick="edAlways(${edArgs(...it.eo)},'${it.mv}')">Garder dans tout le programme</button>`;
function edStep(f, o, k, d) {
  const it = edItem(f, o); if (!it) return; const W = it.sets.filter(z => z.w !== 'E'), z = W.at(-1) || {}, e = edGet(f, o), sc = $('.sheet'), y = sc ? sc.scrollTop : 0;
  if (k === 'n') e.n = clamp(W.length + d, 1, edMax()); else if (k === 'r') e.r = clamp((+z.reps || 0) + d, 1, 100); else if (k === 's') e.s = clamp((+z.sec || 0) + d, 5, 3600); else if (k === 'p') e.p = clamp((it.rest || 0) + d, 0, 600);
  else { const c = +z.kg || 0; e.kg = Math.max(0, roundStep(it.mv, c + d * loadStep(it.mv, d < 0 ? c - .1 : c))); if (d < 0 && e.kg >= c) e.kg = 0; }
  haptic(5); edDone(); edSheet(f, o); if ($('.sheet')) $('.sheet').scrollTop = y;
}
function edFind(f, o, q) {
  const n = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), W = n(q).split(/\s+/).filter(Boolean), el = $('#edRes'); if (!el) return; if (!W.length) return edSheet(f, o);
  const x = edNow(), inS = new Set(((x && x.s.items) || []).map(i => i.mv)), R = LIB.filter(m => !m.dup && !m.reh && !inS.has(m.id) && W.every(w => n(m.n + ' ' + (m.al || '') + ' ' + m.mat).includes(w))).sort((a, b) => (matOk(b) - matOk(a)) || a.n.length - b.n.length).slice(0, 12);
  el.innerHTML = R.map(m => { const no = edBad(m.id); return `<button class="li" ${no ? 'disabled style="opacity:.55"' : `onclick="edSwap(${edArgs(f, o)},'${m.id}')"`}>${mvImg(m.id, 'thumb') || '<span class="em">🏋️</span>'}<span class="t"><b>${esc(m.n)}</b><small>${no ? 'Déconseillé pour l’instant : ta zone à protéger' : esc(m.mat) + (matOk(m) ? '' : ' · pas dans ton matériel')}</small></span></button>`; }).join('') || '<p class="mu small" style="padding:8px 2px">Aucun exercice trouvé.</p>'; loadThumbs();
}
function edSwap(f, o, to) {
  if (!mvById(to) || edBad(to)) return; const e = edGet(f, o); if (!e) return; delete e.r; delete e.s; delete e.kg; delete e.x; if (to === f) delete e.t; else e.t = to;
  edDone(); seanceApercu(); haptic(8);
}
// remplacement gardé dans tout le programme (même mémoire que pendant la séance : S.swaps) ; vérifié avant d’être annoncé
function edAlways(f, o, to) {
  if (!S.prog) return; const k = S.prog.id, had = JSON.stringify([(S.swaps || {})[k] || null, S.prog.ed || null]), M = (S.swaps = S.swaps || {})[k] = S.swaps[k] || {}; Object.keys(M).forEach(a => { if (M[a] === f) M[a] = to; }); if (to !== f) M[f] = to;
  const e = edGet(f, o); delete e.t; e.f = to; const nx = nextProgSession();
  if (!nx || !(nx.s.items || []).some(it => it.mv === to)) { const [a, b] = JSON.parse(had); if (a) S.swaps[k] = a; else delete S.swaps[k]; if (b) S.prog.ed = b; edDone(); if ($('.sheet .ap-list')) seanceApercu(); return toast('Gardé pour cette séance seulement : la suite du programme choisit cet exercice d’après ton matériel et ta santé.', 5000); }
  edDone(); if ($('.sheet .ap-list')) seanceApercu(); toast('✓ Remplacé dans toutes les prochaines séances');
}
function edRemove(f, o) { const e = edGet(f, o); if (!e) return; Object.keys(e).forEach(k => { if (k !== 'f' && k !== 'o') delete e[k]; }); e.x = 1; edDone(); seanceApercu(); }
function edReset(f, o) { const E = S.prog && S.prog.ed; if (E) E.L = E.L.filter(e => !(e.f === f && e.o === o)); edDone(); seanceApercu(); }
function edResetAll() { if (S.prog) delete S.prog.ed; edDone(); seanceApercu(); toast('Séance remise comme prévu'); }
// bas de la liste : ce qui a été retiré, et le retour à la séance prévue
function edFoot(nx) {
  const E = nx.p.reh ? [] : edList(nx.s.key), X = E.filter(e => e.x); if (!E.length) return '';
  return `${X.map(e => `<div class="ed-x"><span>Retiré : ${esc(mvName({ mv: e.f }))}</span><button class="btn sm" onclick="edReset(${edArgs(e.f, e.o)})">Remettre</button></div>`).join('')}<button class="btn ghost w" style="margin-top:8px" onclick="edResetAll()">Remettre toute la séance comme prévu</button>`;
}
