// ===================== v25.6 — suivre deux programmes en même temps =====================
// S.prog = le programme dont c’est le tour ; S.prog2 = l’autre, rangé comme dans S.progs ({G, def, nom, ic, tot}).
// duoTurn() échange les deux quand le tour change : tout le reste de l’appli continue de lire S.prog, sans rien savoir du second.
// G.u = identité du programme (gardée dans s.pu de chaque séance), G.n = séances par semaine choisies à deux.
let PG_HOLD = 0, DUO_M = null; 
const REH_Z = { Genou: 'genou', Hanche: 'hanche', Cheville: 'cheville', 'Épaule': 'epaule', Dos: 'dos', Ventre: 'ventre', Coude: 'coude', Jambe: 'jambe', Tibia: 'jambe', Poignet: 'poignet' };
const duoOn = () => !!(S.prog && S.prog2 && S.prog2.G && S.prog2.G.id && Array.isArray(S.prog2.G.done));
const pgU = G => G.u || (G.u = uid()), pgMine = (s, G) => (s.pu ? s.pu === G.u : s.prog === G.id);
const pgIsReh = id => /^reh_/.test(id || '');
function pgSwap() {
  if (!duoOn()) return; const c = S.prog, e = S.prog2, p = PROGRAMS.find(x => x.id === c.id) || {}; pgU(c); pgU(e.G);
  S.prog2 = { G: c, def: pgDef(c.id), nom: p.nom || '', ic: p.ic || '' }; if (PDEF[e.G.id] && e.def) S[PDEF[e.G.id]] = e.def; S.prog = e.G; if (PDEF[e.G.id] || e.G.id === 'custom') progReinstall();
}
// lit ou modifie l’autre programme avec les fonctions habituelles, puis remet tout en place
function pgOther(fn) { if (!duoOn()) return null; pgSwap(); try { return fn(); } finally { pgSwap(); } }
// une séance (en cours, reprise après rechargement) appartient au programme qui l’a lancée, même si le tour a changé entre-temps
function pgForSrc(src) { if (src && src.type === 'prog' && src.pu && duoOn() && S.prog.u !== src.pu && S.prog2.G.u === src.pu) pgSwap(); return !!(S.prog && (!src || !src.pu || S.prog.u === src.pu)); }
// après une pause ou un rythme réduit, le programme n’est pas « en retard » : on recale sa date de début sur sa semaine réelle
function pgRebase() {
  const G = S.prog, p = G && PROGRAMS.find(x => x.id === G.id); if (!p || p.reh || p.days || !G.start || G.start > today()) return; const all = dayAll(p), s = all.find(x => !G.done.includes(x.key)); if (!s) return;
  const d = ymdAdd(today(), -7 * ppWk(s, Math.max(1, Math.round(p.freq || 3)))); if (d > G.start) G.start = d;
}
// ce que l’appli refuse de faire avancer ensemble
const duoWhyNot = id => duoWhyNot2(id, S.prog && S.prog.id);
function duoWhyNot2(id, c) {
  if (!c) return ''; if (pgIsReh(id) && pgIsReh(c)) return 'Deux rééducations en même temps : demande à ton kiné laquelle passe en premier.';
  if ((pgIsReh(id) && c === CPID) || (pgIsReh(c) && id === CPID)) return 'Le programme de ton coach et une rééducation ne se suivent pas ensemble : parles-en à ton coach, il peut l’adapter.'; return '';
}
// ---------- la semaine à deux ----------
const duoRaw = (p, s) => { const q = JSON.parse(JSON.stringify(s)); return p.reh || p.coach ? q : personalize(q); };
const duoG = s => { const G = new Set(ppGroups(s)); if (['course', 'velo', 'marche', 'ski', 'collectif', 'raquette'].some(k => G.has(k))) G.add('jambes'); return G; };
function duoHit(a, b) { let c = 0; const H = x => ['haut', 'bas'].some(k => x.has(k)); a.forEach(g => { if (b.has(g)) c = Math.max(c, 5); }); if ((a.has('corps') && (H(b) || b.has('corps'))) || (b.has('corps') && H(a))) c = 5; const L = x => x.has('bas') || x.has('corps'); if ((L(a) && b.has('jambes')) || (L(b) && a.has('jambes'))) c = Math.max(c, 2); return c; }
function duoX() {
  const X = [{ G: S.prog, p: PROGRAMS.find(x => x.id === S.prog.id) }, { G: S.prog2.G, p: pgBuild(S.prog2) }].map(x => { pgU(x.G); if (!x.p) return x; x.all = dayAll(x.p); x.q = x.all.filter(s => !x.G.done.includes(s.key)); x.f = Math.max(1, Math.round(x.p.freq || 3)); x.n0 = x.n = x.p.reh || x.p.days ? x.f : clamp(+x.G.n || x.f, 1, x.f); return x; });
  // v26.0 : reprise ou douleur : le total suit le rythme demandé (au moins une séance de chacun) ; n0 = réglage habituel, gardé pour après
  if (careSlow() && X.every(x => x.p)) { X.filter(x => x.p.days).forEach(x => { x.n = Math.min(x.f, spaced(x.p.days)); }); const N = X.filter(x => !x.p.reh && !x.p.days), T = () => X.filter(x => !x.p.reh).reduce((a, x) => a + x.n, 0); while (T() > careCap()) { const m = N.slice().sort((a, b) => b.n - a.n)[0]; if (!m || m.n <= 1) break; m.n--; } }
  return X;
}
// jours habituels, complétés en espaçant au mieux
function duoDays(n) {
  const R = (S.remind && S.remind.days || []).slice(); if (!R.length) return PP_PAT[clamp(n, 1, 7)].slice(); const gap = d => Math.min(...R.map(x => Math.min((d - x + 7) % 7, (x - d + 7) % 7)));
  while (R.length < Math.min(7, n)) R.push([0, 1, 2, 3, 4, 5, 6].filter(d => !R.includes(d)).sort((a, b) => gap(b) - gap(a) || a - b)[0]); return R.sort();
}
function duoCalc() {
  const X = duoX(); if (X.some(x => !x.p)) return null; const t = today(), H = S.sessions.filter(countable), reh = X.find(x => x.p.reh), fix = X.find(x => x.p.days), N = X.filter(x => !x.p.reh && !x.p.days), care = careGap(), W = [];
  const own = (x, s) => pgMine(s, x.G), Hn = H.filter(s => !(reh && own(reh, s))), used = new Map(X.map(x => [x, 0])); let fx = [];
  if (fix) { const f = () => daySched(fix.p, fix.all, 14).map(o => ({ date: o.d, s: o.s, x: fix })); fx = fix.G === S.prog ? f() : pgOther(f) || []; }
  const T = N.reduce((a, x) => a + x.n, 0), P = duoDays(T + (fix ? fix.f : 0)), dn = d => evDow(d);
  for (const off of [0, 1]) {
    const days = weekDates(off), doneOf = x => (off ? 0 : H.filter(s => days.includes(s.date) && own(x, s)).length), I = fx.filter(o => days.includes(o.date)), hasN = d => Hn.some(s => s.date === d);
    // rééducation : son propre rythme, le même jour qu’une autre séance si besoin
    if (reh) { const C = days.filter(d => d >= t && S.avail[d] !== 'off' && !H.some(s => s.date === d && own(reh, s))), D = H.filter(s => own(reh, s)).map(s => s.date).concat(W.flatMap(w => w.items.filter(i => i.x === reh).map(i => i.date))); let k = Math.max(0, reh.n - doneOf(reh)), first = !D.length;
      while (k-- > 0 && C.length && used.get(reh) < reh.q.length) { const gap = d => Math.min(9, ...D.map(c => Math.abs(ppDays(c, d)))), d = first ? C[0] : C.slice().sort((a, b) => gap(b) - gap(a) || (a < b ? -1 : 1))[0]; first = false; C.splice(C.indexOf(d), 1); D.push(d); I.push({ date: d, x: reh }); used.set(reh, used.get(reh) + 1); }
    }
    // les autres : un seul entraînement par jour, jamais autour d’un match, un jour d’écart en cas de douleur
    const need = N.map(x => Math.min(Math.max(0, x.n - doneOf(x)), x.q.length - used.get(x))), free = off ? 0 : Hn.filter(s => days.includes(s.date) && !X.some(x => own(x, s))).length; let want = Math.max(0, need.reduce((a, b) => a + b, 0) - free);
    const C = days.filter(d => d >= t && S.avail[d] !== 'off' && !hasN(d) && !I.some(o => o.x === fix && o.date === d) && (!isHoliday(d) || S.avail[d] === 'court')), prev = W.flatMap(w => w.items.filter(i => i.x !== reh).map(i => i.date)), D = [], busy = () => D.concat(prev, Hn.map(s => s.date), I.filter(o => o.x === fix).map(o => o.date)), near = d => evBusy(d) || (care && careNear(d, busy()));
    C.filter(d => P.includes(dn(d))).forEach(d => { if (D.length < want && !near(d)) D.push(d); });
    while (D.length < want) { const R = C.filter(d => !D.includes(d) && !near(d)); if (!R.length) break; const gap = d => Math.min(9, ...busy().filter(x => days.includes(x)).map(c => Math.abs(ppDays(c, d)))); D.push(R.sort((a, b) => gap(b) - gap(a) || (S.avail[a] === 'court') - (S.avail[b] === 'court') || (a < b ? -1 : 1))[0]); }
    D.sort();
    // qui prend quel jour : le partage qui enchaîne le moins les mêmes muscles
    if (N.length === 2) {
      const c = need.slice(); while (c[0] + c[1] > D.length) { const i = c[0] / N[0].n > c[1] / N[1].n ? 0 : 1; c[c[i] ? i : 1 - i]--; }
      const last = Hn.filter(s => s.date <= t).sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1), pI = W.flatMap(w => w.items.filter(i => i.x !== reh)).sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1), p0 = pI ? { d: pI.date, g: duoG(pI.s), x: pI.x } : last ? { d: last.date, g: duoG(last), x: N.find(x => own(x, last)) } : null;
      const Q = N.map(x => x.q.slice(used.get(x), used.get(x) + 7).map(s => ({ s, g: duoG(s) }))); let best = null;
      for (let m = 0; m < 1 << D.length; m++) { let k0 = 0, k1 = 0, cost = 0, pr = p0; const R = []; for (let i = 0; i < D.length; i++) { const w = m >> i & 1, q = Q[w][w ? k1++ : k0++]; if (!q) { cost = 1e9; break; } if (pr) { const g = ppDays(pr.d, D[i]); if (g <= 1) cost += duoHit(pr.g, q.g); if (pr.x === N[w]) cost += .6; } pr = { d: D[i], g: q.g, x: N[w] }; R.push({ date: D[i], x: N[w], s: q.s }); } if (cost < 1e9 && k0 === c[0] && k1 === c[1] && (!best || cost < best.cost - 1e-9)) best = { cost, R }; }
      if (best) { I.push(...best.R); best.R.forEach(r => used.set(r.x, used.get(r.x) + 1)); }
    } else if (N.length) D.forEach(d => { const k = used.get(N[0]), s = N[0].q[k]; if (s) { I.push({ date: d, x: N[0], s }); used.set(N[0], k + 1); } });
    let r = reh ? used.get(reh) - I.filter(o => o.x === reh).length : 0; I.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (b.x === reh) - (a.x === reh))).forEach(o => { if (o.x === reh) o.s = reh.q[r++]; });
    W.push({ days, want, miss: Math.max(0, want - D.length), care, sea: days.some(evBusy), done: off ? 0 : H.filter(s => days.includes(s.date)).length, items: I.filter(o => o.s) });
  }
  return { X, W: W.map(w => ({ ...w, items: w.items.map(o => { let s = duoRaw(o.x.p, o.s); const ex = S.avail[o.date] === 'court' && !o.x.p.reh; if (ex) s = express(s); return { date: o.date, s, key: o.s.key, express: ex, u: o.x.G.u, nom: o.x.p.nom, ic: o.x.p.ic }; }) })) };
}
function duoPlan() {
  if (!duoOn()) return null; pgU(S.prog); pgU(S.prog2.G); const g = G => [G.u, G.n, G.done.length, G.start], k = JSON.stringify([today(), S._ts, S.sessions.length, [g(S.prog), g(S.prog2.G)].sort(), S.avail, S.remind && S.remind.days, careGap(), careCap(), S.profile.min]);
  if (DUO_M && DUO_M.k === k && DUO_M.S === S) return DUO_M.v; const v = duoCalc(); DUO_M = { k, S, v }; return v;
}
const duoItems = () => { const D = duoPlan(); return D ? D.W.flatMap(w => w.items) : []; };
const duoNext = () => { const x = duoOn() && duoItems().find(i => i.u === S.prog.u); return x ? x.date : ''; };
function duoWeek(off) {
  const D = duoPlan(); if (!D) return null; const w = D.W[off], M = new Map(); w.items.forEach(i => { const o = M.get(i.date); if (o) o.more = (o.more || []).concat(i); else M.set(i.date, { ...i }); });
  return { days: w.days, items: [...M.values()], want: w.items.length + w.miss, missing: w.miss, done: w.done, care: w.care, sea: w.sea };
}
// à qui le tour ? (affichage, fin de séance) ; jamais pendant une séance
function duoTurn() {
  if (!S.prog && S.prog2 && S.prog2.G && Array.isArray(S.prog2.G.done)) { const e = S.prog2; if (PDEF[e.G.id] && e.def) S[PDEF[e.G.id]] = e.def; S.prog = e.G; duoEnd(); progReinstall(); }
  if (!duoOn() || PG_HOLD || (typeof L !== 'undefined' && L) || (typeof BKL !== 'undefined' && BKL)) return false; const X = duoX(), old = S.prog.u;
  const end = X.findIndex(x => !x.p || !x.q.length); if (end >= 0) { if (end === 0) pgSwap(); duoEnd(); save(); return S.prog.u !== old; }
  const D = duoItems(), t = today(), pk = S.duoPick && S.duoPick.d === t && !S.sessions.some(s => s.date === t && s.pu === S.duoPick.u) ? S.duoPick.u : '', u = pk || (D[0] || {}).u; if (!u || u === S.prog.u || u !== S.prog2.G.u) return false; pgSwap(); return true;
}
function duoEnd() { S.prog2 = null; delete S.duoPick; if (S.prog) delete S.prog.n; pgRebase(); }
// ---------- mise en route et réglage ----------
function duoStart(days0) {
  const [a, b] = duoX(), cap = userLvl() <= 1 ? 4 : 5, m = x => !x.p.reh && !x.p.days; [a, b].forEach(x => { delete x.G.n; }); const nw = a, cur = b; // le nouveau vient d’être posé dans S.prog
  if (m(nw) && m(cur)) { const n = [cur.f, nw.f]; while (n[0] + n[1] > cap) n[n[1] >= n[0] ? 1 : 0]--; cur.G.n = Math.max(1, n[0]); nw.G.n = Math.max(1, n[1]); }
  if (days0 && days0.length && S.remind) S.remind.days = [...new Set(days0.concat(S.remind.days || []))].sort();
  pgRebase(); pgOther(pgRebase); duoTotal(); save(); duoTurn(); go('home'); duoSet(1);
}
function duoTotal() { const X = duoX().filter(x => !x.p.reh); S.profile.jours = clamp(X.reduce((a, x) => a + x.n0, 0), 1, 7); }
function duoN(u, d) { if (careSlow()) return toast(`${careRateTxt()} : ton réglage habituel reviendra ensuite`, 4000); const X = duoX(), x = X.find(q => q.G.u === u), o = X.find(q => q !== x); if (!x || x.p.reh || x.p.days) return; const n = clamp(x.n + d, 1, x.f); if (d > 0 && !o.p.reh && n + o.n > 6) return toast('6 séances par semaine au maximum : garde au moins un jour de repos'); x.G.n = n; duoTotal(); save(); duoTurn(); duoSet(); haptic(5); }
const duoW = x => Math.ceil(x.q.length / x.n);
function duoSet(first) {
  if (!duoOn()) return; const X = duoX(), I = duoItems(), t = today(), T = X.filter(x => !x.p.reh).reduce((a, x) => a + x.n, 0), lim = userLvl() <= 1 ? 4 : 5, R = X.some(x => x.p.reh);
  const st = x => (x.p.reh || x.p.days ? `<span class="pill">${x.f} par semaine</span>` : `<div class="stepper"><button aria-label="Moins de séances pour ${esc(x.p.nom)}" onclick="duoN('${x.G.u}',-1)">−</button><span>${x.n} / sem.</span><button aria-label="Plus de séances pour ${esc(x.p.nom)}" onclick="duoN('${x.G.u}',1)">+</button></div>`);
  const h = `<h2>🗂️ ${first ? 'Tes deux programmes' : 'Régler les deux programmes'}</h2><p class="mu small" style="line-height:1.5">Choisis combien de séances de chacun par semaine. L’appli les répartit et évite, quand c’est possible, d’enchaîner les mêmes muscles.</p>
    ${X.sort((a, b) => (a.p.nom < b.p.nom ? -1 : 1)).map(x => `<div class="card" style="padding:12px 14px"><div class="row" style="gap:10px"><span class="em" style="font-size:24px">${esc(x.p.ic)}</span><div style="flex:1;min-width:0"><b>${esc(x.p.nom)}</b><div class="mu tiny">${x.p.reh ? 'Rééducation : rythme du programme, inchangé' : x.p.days ? 'Jours choisis par ton coach' : `Encore ${duoW(x)} semaine${duoW(x) > 1 ? 's' : ''} à ce rythme${x.n < x.f ? ` (prévu : ${x.f} par semaine)` : ''}`}</div></div>${st(x)}</div></div>`).join('')}
    <div class="tip" style="${T > lim ? 'border-color:rgba(245,158,11,.55)' : ''}">${T > lim ? `⚠️ <b>${T} séances par semaine</b>${R ? ', plus la rééducation' : ''} : c’est beaucoup. ${userLvl() <= 1 ? 'Pour débuter, 3 ou 4 suffisent.' : 'Baisse si tu récupères mal ou si une douleur arrive.'}` : `✅ <b>${T} séance${T > 1 ? 's' : ''} par semaine</b>${R ? ', plus la rééducation, qui peut tomber le même jour' : ` et ${7 - T} jours de repos`}.`}</div>
    <h3 class="sec">Prochaines séances</h3><div class="card">${I.slice(0, 6).map(i => `<div class="row" style="margin:7px 0;gap:10px;align-items:flex-start"><b class="small" style="min-width:92px">${(j => j[0].toUpperCase() + j.slice(1))(ppJour(i.date, t))}</b><span class="small" style="flex:1;min-width:0">${esc(i.ic)} ${esc(i.s.nom.replace(/^Sem\. \d+ · /, ''))}<br><span class="mu tiny">${esc(i.nom)}</span></span></div>`).join('') || '<div class="mu small">Aucun jour libre dans les deux prochaines semaines.</div>'}</div>
    <button class="btn pri w" style="margin-top:12px" onclick="closeSheet();render()">${first ? 'C’est parti' : 'Terminé'}</button><button class="btn ghost w" style="margin-top:8px" onclick="openPlanner(0)">📅 Mes jours disponibles</button>`;
  const y = $('#sheetBg .sheet'), sc = y ? y.scrollTop : 0; sheet(h); const z = $('#sheetBg .sheet'); if (z && !first) z.scrollTop = sc;
}
// ---------- à l’écran ----------
function duoPick(u) { if (duoOn() && S.prog.u !== u) pgSwap(); S.duoPick = { d: today(), u }; save(); render(); }
// accueil : à quel programme appartient la séance, et quand vient l’autre
function duoLine() {
  if (!duoOn()) return ''; const o = duoItems().find(i => i.u === S.prog2.G.u), j = o ? ppJour(o.date, today()) : '', q = !j || o.date === today() ? 'Ensuite' : j[0].toUpperCase() + j.slice(1);
  return `<button class="hm-nx" onclick="duoSheet()" aria-label="${q} : ${esc(S.prog2.nom)}, voir mes deux programmes"><span><b>${esc(q)}</b> ${esc(S.prog2.nom.replace(' — ', ', '))}</span>${ic('right')}</button>`;
}
// séance faite, mais l’autre programme en prévoyait une aussi aujourd’hui (rééducation)
function duoToday() { const o = duoItems().find(i => i.date === today()); return o && o.u === S.prog.u ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><b>Encore prévue aujourd’hui</b><div class="mu small" style="margin:4px 0 8px">${esc(o.s.nom)} · ${esc(o.nom)}</div><button class="btn pri w" onclick="startProgSession()">${ic('play')}Démarrer</button></div>` : ''; }
function duoSheet() {
  if (!duoOn()) return; const t = today(), D = duoItems(), R = duoX().map(x => ({ x, i: D.find(i => i.u === x.G.u) }));
  sheet(`<h2>🗂️ Tes deux programmes</h2>${R.map(({ x, i }, k) => `<div class="card"><div class="row"><span class="em" style="font-size:26px">${esc(x.p.ic)}</span><div style="flex:1;min-width:0"><b>${esc(x.p.nom)}</b><div class="mu small">${i ? `${esc(i.s.nom.replace(/^Sem\. \d+ · /, ''))}, <b>${ppJour(i.date, t)}</b>` : 'Pas de jour libre pour l’instant'}</div></div></div>${k ? `<button class="btn w" style="margin-top:10px" onclick="closeSheet();duoPick('${x.G.u}')">Faire cette séance d’abord</button>` : '<div class="mu tiny" style="margin-top:6px">C’est son tour.</div>'}</div>`).join('')}
    <button class="btn pri w" style="margin-top:12px" onclick="duoSet()">Régler le nombre de séances</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet();trT='prog';go('programmes')">Voir mes programmes</button>`);
}
// S’entraîner › Programmes : le second, sous celui dont c’est le tour
function duoCard() {
  if (!duoOn()) return ''; const v = pgOther(() => { const nx = nextProgSession(), P = progPlan(nx); return P ? { u: S.prog.u, p: P.p, nx, wk: P.wk, nWk: P.nWk, n: duoNof(), line: progPlanLine(P) } : null; }); if (!v) return '';
  return `<div class="card"><div class="row"><div class="em" style="font-size:28px">${v.p.ic}</div><div style="flex:1"><b>${esc(v.p.nom)}</b><div class="mu small">Semaine ${v.wk + 1} sur ${v.nWk} · ${v.n} séance${v.n > 1 ? 's' : ''} par semaine</div></div></div>
    <div class="pbar" style="margin:12px 0 6px"><i style="width:${Math.round(v.nx.done / v.nx.total * 100)}%"></i></div><div class="mu tiny">${v.nx.done}/${v.nx.total} séances au total</div><div class="pp-next"><div class="small">${v.line}</div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="duoPick('${v.u}');go('home')">Faire d’abord</button><button class="btn" onclick="pgOther(progPlanSheet)">📅 Son planning</button></div>
    <div style="text-align:center;margin-top:12px"><a class="mu tiny" onclick="pgSwap();progStop()">Arrêter ce programme</a></div></div>
    <button class="btn w" style="margin:10px 0 12px" onclick="duoSet()">⚖️ Régler les deux programmes</button>`;
}
const duoNof = () => { const x = duoOn() && duoX()[0]; return x && x.p ? x.n : 0; };
// partage avec le coach : toujours le même programme (le sien s’il y en a un), pour ne pas changer d’un jour à l’autre
function pgShared(fn) { if (!duoOn() || S.prog.id === CPID) return fn(); const o = S.prog2.G; return o.id === CPID || (S.prog.id !== CPID && String(o.u || '') < String(S.prog.u || '')) ? pgOther(fn) : fn(); }
