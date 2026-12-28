// ===================== v25.5 — plusieurs programmes : changer sans jamais perdre sa progression =====================
// Un seul programme est « en cours » (S.prog) ; les autres attendent dans S.progs avec leurs séances faites et, pour un programme construit, sa définition.
// v25.6 : S.prog2 = un second programme suivi en même temps (deux-programmes.js).
// Tout lancement passe par progGo(), tout arrêt par progPark() : ne jamais écrire S.prog = {…} ailleurs.
const PDEF = { pb: 'pb', bikeplan: 'bikePlan', triplan: 'triPlan', coachp: 'coachProg' }; let PGO = null;
const pgDone = G => (G && Array.isArray(G.done) ? G.done : []).filter(k => !((G.skip || []).includes(k))).length;
const pgDef = id => (PDEF[id] && S[PDEF[id]] ? JSON.parse(JSON.stringify(S[PDEF[id]])) : null);
const pgSame = (a, b) => a.G.id === b.G.id && JSON.stringify(a.def || null) === JSON.stringify(b.def || null);
const pgList = () => (S.progs = Array.isArray(S.progs) ? S.progs.filter(e => e && e.G && e.G.id && Array.isArray(e.G.done)) : []);
// construit un programme rangé sans toucher à celui en cours
function pgBuild(e) { try { const d = e.def; return e.G.id === 'pb' && d ? pbProg(d) : e.G.id === 'bikeplan' && d ? buildBikePlan(d) : e.G.id === 'triplan' && d ? buildTriPlan(d) : e.G.id === 'coachp' && d ? coachProgBuild(d, d.from || 'ton coach') : PROGRAMS.find(p => p.id === e.G.id) || (e.G.id === 'custom' ? buildCustomProg() : null); } catch (x) { return null; } }
function pgEntry(G, def, x) { const e = { G: JSON.parse(JSON.stringify(G)), def, t: Date.now(), ...(x || {}) }, p = pgBuild(e); if (!p) return null; e.nom = p.nom; e.ic = p.ic; e.tot = progSessions(p).length; return e; }
// range le programme en cours (rien à garder s’il n’a aucune séance faite et vient du catalogue)
function progPark() {
  const G = S.prog; if (!G || !G.id) return null; if (!pgDone(G) && !PDEF[G.id] && !duoOn()) return null; const e = pgEntry(G, pgDef(G.id)); if (!e || pgDone(G) >= e.tot) return null; return pgPut(e);
}
function pgPut(e) { const L = pgList().filter(x => e.G.id !== 'coachp' || x.G.id !== 'coachp'), i = L.findIndex(x => pgSame(x, e) && x.G.start === e.G.start && x.G.done.every(k => e.G.done.includes(k))); if (i >= 0) L.splice(i, 1); L.unshift(e); S.progs = L.slice(0, 10); return e; }
// lancer un programme : `set` pose sa définition, `after` l’affiche. Demande dès qu’un autre est en cours : le remplacer, ou suivre les deux (v25.6).
const pgFait = k => `${k} séance${k > 1 ? 's' : ''} faite${k > 1 ? 's' : ''}`;
const pgOver = () => { const p = S.prog && PROGRAMS.find(x => x.id === S.prog.id); return !p || dayAll(p).every(s => S.prog.done.includes(s.key)); };
function progGo(id, G, o = {}) {
  if (duoOn() && S.prog2.G.id === id && S.prog.id !== id) pgSwap();
  const cur = S.prog, n = cur ? pgDone(cur) : 0, nw = { G: { id }, def: o.def !== undefined ? o.def : pgDef(id) }, L = pgList(), i = L.findIndex(e => pgSame(e, nw) && pgDone(e.G));
  const same = cur && cur.id === id && n > 0 && pgSame({ G: cur, def: pgDef(id) }, nw), edit = !same && cur && cur.id === id && id === 'pb' && n > 0 && S.pb && o.def && S.pb.A.days.length === o.def.A.days.length;
  const nom = o.nom || (PROGRAMS.find(p => p.id === id) || {}).nom || (L[i] || {}).nom || 'ce programme', again = cur && cur.id === id && !n && pgSame({ G: cur, def: pgDef(id) }, nw);
  PGO = { G, o, i, id, nom, old: i >= 0, def: nw.def }; if (!same && !edit) return (pgOver() || again) && i < 0 ? progDo('new') : pgAsk();
  sheet(`<h2>🗂️ ${esc(nom)}</h2><p class="small" style="line-height:1.55">${same ? `Tu suis déjà ce programme : <b>${pgFait(n)}</b>.` : `Ton programme en cours compte <b>${pgFait(n)}</b>. Est-ce le même, modifié ?`}</p>
    ${same ? `<button class="btn pri w" onclick="PGO=null;closeSheet();go('home')">Continuer où j’en suis</button>` : `<button class="btn pri w" onclick="progDo('keep')">Oui : garder ma progression</button>`}
    ${edit && !duoOn() ? `<button class="btn w" style="margin-top:8px" onclick="PGO.old=0;pgAsk()">Non : c’est un autre programme</button>` : `<button class="btn ghost w" style="margin-top:8px" onclick="PGO.old=0;progDo('new')">${same ? 'Recommencer à zéro' : 'Non : nouveau programme, depuis le début'}</button>`}
    <p class="mu tiny" style="margin:8px 2px 0">Si tu repars à zéro, ta progression actuelle reste rangée dans « En pause ».</p>`);
}
function pgAsk() {
  const g = PGO; if (!g) return; const cur = S.prog, on = !pgOver(), cp = on && PROGRAMS.find(p => p.id === cur.id), e = g.i >= 0 ? pgList()[g.i] : null, q = t => '« ' + esc(t) + ' »', B = (k, t, pri) => `<button class="btn ${pri === 2 ? '' : pri ? 'pri' : 'ghost'} w" style="margin-top:8px" onclick="progDo('${k}')">${t}</button>`;
  let h = `<h2>🗂️ ${esc(g.nom)}</h2>`;
  if (e && !g.lock) h += `<p class="small" style="line-height:1.55">Tu l’avais déjà commencé : <b>${pgFait(pgDone(e.G))}</b>.</p><div class="seg"><button class="${g.old ? 'on' : ''}" aria-pressed="${!!g.old}" onclick="PGO.old=1;pgAsk()">Reprendre où j’en étais</button><button class="${g.old ? '' : 'on'}" aria-pressed="${!g.old}" onclick="PGO.old=0;pgAsk()">Depuis le début</button></div>`;
  if (!on) h += B('new', g.old ? 'Reprendre où j’en étais' : 'Lancer ce programme', 1);
  else if (duoOn()) {
    const o = S.prog2, w1 = duoWhyNot2(g.id, o.G.id), w2 = duoWhyNot2(g.id, cur.id); h += `<p class="small" style="line-height:1.55">Tu suis déjà deux programmes. Lequel passe en pause ?</p>${w1 ? '' : B('rep', q(cp.nom), 2)}${w2 ? '' : B('rep2', q(o.nom), 2)}${w1 && w2 ? `<div class="tip">${w1}</div>` : ''}${B('all', 'Les deux')}`;
  } else {
    const twin = cur.id === g.id && pgSame({ G: cur, def: pgDef(cur.id) }, { G: { id: g.id }, def: g.def }), why = duoWhyNot(g.id);
    h += `<p class="small" style="line-height:1.55">${q(cp.nom)} est en cours (${pgFait(pgDone(cur))}).</p>${why ? `<div class="tip">${why}</div>` : twin ? '' : B('two', 'Suivre les deux en même temps', 1)}${B('rep', `À la place de ${q(cp.nom)}`, why || twin)}`;
  }
  sheet(h + (on ? '<p class="mu tiny" style="margin:10px 2px 0">Un programme mis en pause garde ses séances faites : tu le reprends dans S’entraîner › Programmes.</p>' : ''));
}
function progDo(k) {
  const g = PGO; if (!g) return; PGO = null; const keep = k === 'keep' && S.prog, D = keep ? { ...S.prog } : null, e = !keep && g.old && g.i >= 0 ? pgList()[g.i] : null, two = k === 'two' && S.prog, days0 = two && S.remind ? (S.remind.days || []).slice() : null;
  if (e) S.progs.splice(S.progs.indexOf(e), 1);
  if (two) { const p = PROGRAMS.find(x => x.id === S.prog.id) || {}; pgU(S.prog); S.prog2 = { G: S.prog, def: pgDef(S.prog.id), nom: p.nom || '', ic: p.ic || '' }; S.prog = null; }
  if (k === 'rep2') pgSwap(); if (k === 'all') { progPark(); pgSwap(); progPark(); S.prog2 = null; S.prog = null; delete S.duoPick; }
  const n0 = duoOn() ? S.prog.n : 0; if (!keep) progPark();
  if (e) { if (PDEF[e.G.id] && e.def) S[PDEF[e.G.id]] = e.def; S.prog = e.G; if (e.G.id === 'pb' && S.remind && e.def && e.def.A) S.remind.days = e.def.A.days.slice(); } else { if (g.o.set) g.o.set(); progReinstall(); }
  if (keep) { const p = PROGRAMS.find(x => x.id === g.G.id), K = new Set(progSessions(p).map((s, i) => s.key || String(i))); D.done = D.done.filter(x => K.has(x)); if (D.skip) D.skip = D.skip.filter(x => K.has(x)); D.adj = null; S.prog = D; } else if (!e) S.prog = { ...g.G, id: g.G.id, start: g.G.start || today(), done: [] };
  progReinstall(); if (e) { delete S.prog.n; pgRebase(); } if (two) { closeSheet(); return duoStart(days0); } if (n0) { S.prog.n = n0; duoTotal(); }
  save(); closeSheet(); if (e) { go('home'); toast(`▶️ Repris : ${pgDone(e.G)} séance${pgDone(e.G) > 1 ? 's' : ''} déjà faite${pgDone(e.G) > 1 ? 's' : ''}`, 3500); } else if (g.o.after) g.o.after(keep); else go('home');
}
// reprendre un programme en pause ; `now` = sans demander (réparation : remplace celui remis à zéro)
function progResume(i, now) {
  const e = pgList()[i]; if (!e) return; const p = pgBuild(e), why = p && !p.reh ? progHealthWhy(p) : ''; if (!p) return toast('Ce programme n’existe plus dans l’appli');
  const run = () => { const j = pgList().indexOf(e); if (j < 0) return; PGO = { G: e.G, o: {}, i: j, id: e.G.id, nom: e.nom, old: 1, lock: 1, def: e.def }; if (now || pgOver()) progDo('new'); else pgAsk(); };
  if (!why) return run(); careAsk(p.nom, why, 'Choisir autre chose', progAltTxt(p)).then(o => { if (o) run(); });
}
async function progStop() {
  if (!S.prog) return; const u = pgU(S.prog), n = pgDone(S.prog), p = PROGRAMS.find(x => x.id === S.prog.id) || {}, two = duoOn(); if (!await ask(`Arrêter « ${p.nom || 'ce programme'} » ?\n\n${n ? 'Il passe en pause : tu pourras le reprendre au même endroit.' : 'Il n’a pas encore de séance faite.'}${two ? ` « ${S.prog.u === u ? S.prog2.nom : ''} » continue seul.` : ''}`, { ok: 'Arrêter', danger: 1 })) return;
  if (two) { if (S.prog.u !== u) pgSwap(); progPark(); pgSwap(); duoEnd(); } else { progPark(); S.prog = null; } save(); render();
}
async function pgDel(i) { const e = pgList()[i]; if (!e || !await ask(`Retirer « ${e.nom} » ?\n\nSa progression sera effacée. Les séances déjà faites restent dans ton historique.`, { ok: 'Retirer', danger: 1 })) return; S.progs.splice(S.progs.indexOf(e), 1); save(); closeSheet(); render(); }
function pgOpen(i) {
  const e = pgList()[i]; if (!e) return; const n = pgDone(e.G);
  sheet(`<h2>${esc(e.ic || '🗂️')} ${esc(e.nom)}</h2><div class="card"><div class="pbar"><i style="width:${Math.round(e.G.done.length / Math.max(1, +e.tot) * 100)}%"></i></div><div class="mu small" style="margin-top:8px">${n} séance${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''} sur ${+e.tot || '—'}${e.est ? ' · retrouvé d’après ton historique' : e.snap ? ' · retrouvé dans une copie de secours' : ''}</div></div>
    <button class="btn pri w" onclick="progResume(${i})">${ic('play')}Reprendre où j’en étais</button><button class="btn dan w" style="margin-top:8px" onclick="pgDel(${i})">${ic('trash')}Retirer</button>`);
}
function progPaused() {
  const L = pgList(); if (!L.length) return '';
  return `<h3 class="sec">En pause</h3>${L.map((e, i) => { const n = pgDone(e.G); return `<button class="li" onclick="pgOpen(${i})"><span class="em" style="font-size:24px">${esc(e.ic || '🗂️')}</span><span class="t"><b>${esc(e.nom)}</b><small>${n} séance${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''} sur ${+e.tot || '—'}</small></span>${ic('right')}</button>`; }).join('')}<h3 class="sec">Créer un programme</h3>`;
}
// ---------- réparation : une progression remise à zéro avant la v25.5 ----------
// 1. copies datées du téléphone (10 derniers jours d’utilisation) ; 2. à défaut, séances de l’historique marquées avec le programme.
function pgFind(snaps) {
  const out = [], cur = S.prog, add = e => { if (!e || e.G.done.length >= e.tot || !pgDone(e.G)) return; const x = out.find(o => pgSame(o, e)); if (!x) out.push(e); else if (e.G.done.length > x.G.done.length) out[out.indexOf(x)] = e; };
  const curN = id => (cur && cur.id === id ? pgDone(cur) : 0);
  snaps.forEach(o => { const G = o && o.prog; if (!G || !pgDone(G)) return; const def = PDEF[G.id] ? o[PDEF[G.id]] || null : null, e = pgEntry({ ...G, done: G.done.slice() }, def, { snap: 1 }); if (!e) return;
    if (cur && cur.id === G.id && JSON.stringify(pgDef(G.id)) === JSON.stringify(def) && cur.start === G.start && (cur.done.length || G.done.every(k => cur.done.includes(k)))) return; // toujours en cours : rien de perdu (un retour volontaire en arrière n’est pas une perte)
    // séances du même programme faites après la copie, avant la remise à zéro
    const had = new Set((o.sessions || []).map(s => s.id)), more = Math.max(0, S.sessions.filter(s => s.prog === G.id && !had.has(s.id)).length - curN(G.id)); const K = progSessions(pgBuild(e)).map((s, i) => s.key || String(i)).filter(k => !e.G.done.includes(k)); e.G.done.push(...K.slice(0, more)); add(e); });
  const cnt = {}; S.sessions.forEach(s => { if (s.prog && daysSince(s.date) <= 120) (cnt[s.prog] = cnt[s.prog] || []).push(s.date); });
  Object.entries(cnt).forEach(([id, D]) => { const n = D.length - curN(id); D.sort(); if (n < 1 || daysSince(D.at(-1)) > 60 || out.some(e => e.G.id === id) || pgList().some(e => e.G.id === id) || (S.progDone || []).includes(id) || (PDEF[id] && id !== (cur || {}).id && !S[PDEF[id]])) return;
    if (cur && cur.id === id && daysSince(cur.start) > 10) return; const p0 = PROGRAMS.find(p => p.id === id); if (!p0 || p0.reh) return; // rééducation : jamais avancée sur une estimation
    const e = pgEntry({ id, start: D[0], done: [], v22: 1 }, pgDef(id), { est: 1 }); if (!e) return; const K = progSessions(pgBuild(e)).map((s, i) => s.key || String(i)); e.G.done = K.slice(0, n); add(e); });
  // v31.0 : le second programme suivi en même temps n’est pas perdu non plus (il était aussi rangé dans « En pause »)
  const two = S.prog2 && S.prog2.G; return out.filter(e => !(two && two.id === e.G.id && (two.start === e.G.start || (two.done || []).length >= e.G.done.length)) && !pgList().some(x => pgSame(x, e) && x.G.done.length >= e.G.done.length));
}
async function progRescue() {
  if (S.progScan || !S.profile.prenom && !S.sessions.length) return; const O = [];
  try { for (const k of (await svKeys()).filter(x => /^snap-|^avant-/.test(x)).sort().reverse()) { try { O.push(JSON.parse(await svGet(k))); } catch (e) { /* copie illisible */ } } } catch (e) { /* pas de copie */ }
  const F = pgFind(O.filter(o => o && o.v === 3)); S.progScan = 1; F.reverse().forEach(pgPut); save(); if (!F.length) return; if (route.v !== 'home') render();
  const lost = pgList().findIndex(e => S.prog && e.G.id === S.prog.id && pgDone(e.G) > pgDone(S.prog)), i = lost >= 0 ? lost : 0, e = pgList()[i], n = pgDone(e.G);
  const show = () => { if (L || document.querySelector('#sheetBg, #askBg, #ob, #land')) return setTimeout(show, 4000); sheet(`<h2>🛟 Progression retrouvée</h2><p class="small" style="line-height:1.55">« <b>${esc(e.nom)}</b> » : <b>${n} séance${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''}</b>. Changer de programme l’avait remise à zéro ; ce n’est plus le cas.</p>${e.est ? '<p class="mu tiny" style="line-height:1.5">Nombre compté d’après les séances de ton historique.</p>' : ''}
    <button class="btn pri w" onclick="progResume(${i},1)">${ic('play')}Reprendre où j’en étais</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Garder le programme actuel</button><p class="mu tiny" style="margin:8px 2px 0">Tu la retrouves aussi dans S’entraîner › Programmes, rubrique « En pause ».</p>`); };
  setTimeout(show, 1500);
}
