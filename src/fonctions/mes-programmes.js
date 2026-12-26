// ===================== v25.5 — plusieurs programmes : changer sans jamais perdre sa progression =====================
// Un seul programme est « en cours » (S.prog) ; les autres attendent dans S.progs avec leurs séances faites et, pour un programme construit, sa définition.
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
  const G = S.prog; if (!G || !G.id) return null; if (!pgDone(G) && !PDEF[G.id]) return null; const e = pgEntry(G, pgDef(G.id)); if (!e || pgDone(G) >= e.tot) return null; return pgPut(e);
}
function pgPut(e) { const L = pgList().filter(x => e.G.id !== 'coachp' || x.G.id !== 'coachp'), i = L.findIndex(x => pgSame(x, e) && x.G.start === e.G.start && x.G.done.every(k => e.G.done.includes(k))); if (i >= 0) L.splice(i, 1); L.unshift(e); S.progs = L.slice(0, 10); return e; }
// lancer un programme : `set` pose sa définition, `after` l’affiche. Demande seulement s’il y a quelque chose à perdre.
function progGo(id, G, o = {}) {
  const cur = S.prog, n = cur ? pgDone(cur) : 0, cp = cur && PROGRAMS.find(p => p.id === cur.id), nw = { G: { id }, def: o.def !== undefined ? o.def : pgDef(id) }, L = pgList(), i = L.findIndex(e => pgSame(e, nw) && pgDone(e.G));
  const same = cur && cur.id === id && n > 0 && pgSame({ G: cur, def: pgDef(id) }, nw), edit = !same && cur && cur.id === id && id === 'pb' && n > 0 && S.pb && o.def && S.pb.A.days.length === o.def.A.days.length;
  PGO = { G, o, i }; if (!same && !edit && i < 0 && !(n && cp)) return progDo('new');
  const old = i >= 0 ? L[i] : null, nom = o.nom || (PROGRAMS.find(p => p.id === id) || {}).nom || (old || {}).nom || 'ce programme', fait = k => `${k} séance${k > 1 ? 's' : ''} faite${k > 1 ? 's' : ''}`;
  sheet(`<h2>🗂️ ${esc(nom)}</h2><p class="small" style="line-height:1.55">${same ? `Tu suis déjà ce programme : <b>${fait(n)}</b>.` : edit ? `Ton programme en cours compte <b>${fait(n)}</b>. Est-ce le même, modifié ?` : old ? `Tu l’avais déjà commencé : <b>${fait(pgDone(old.G))}</b>.` : ''}
    ${!same && !edit && n && cp ? `« ${esc(cp.nom)} » (${fait(n)}) passe en pause : sa progression est gardée, tu y reviens quand tu veux dans S’entraîner › Programmes.` : ''}</p>
    ${same ? `<button class="btn pri w" onclick="PGO=null;closeSheet();go('home')">Continuer où j’en suis</button>` : edit ? `<button class="btn pri w" onclick="progDo('keep')">Oui : garder ma progression</button>` : old ? `<button class="btn pri w" onclick="progDo('back')">Reprendre où j’en étais</button>` : ''}
    <button class="btn ${same || edit || old ? 'ghost' : 'pri'} w" style="margin-top:8px" onclick="progDo('new')">${same ? 'Recommencer à zéro' : edit ? 'Non : nouveau programme, depuis le début' : old ? 'Recommencer à zéro' : 'Lancer ce programme'}</button>
    ${same || old || edit ? '<p class="mu tiny" style="margin:8px 2px 0">Si tu repars à zéro, ta progression actuelle reste rangée dans « En pause ».</p>' : `<button class="btn ghost w" style="margin-top:8px" onclick="PGO=null;closeSheet()">Annuler</button>`}`);
}
function progDo(k) {
  const g = PGO; if (!g) return; PGO = null; const keep = k === 'keep' && S.prog, D = keep ? { ...S.prog } : null; if (k === 'back') { closeSheet(); return progResume(g.i); }
  if (!keep) progPark(); if (g.o.set) g.o.set(); progReinstall();
  if (keep) { const p = PROGRAMS.find(x => x.id === g.G.id), K = new Set(progSessions(p).map((s, i) => s.key || String(i))); D.done = D.done.filter(x => K.has(x)); if (D.skip) D.skip = D.skip.filter(x => K.has(x)); D.adj = null; S.prog = D; } else S.prog = { ...g.G, id: g.G.id, start: g.G.start || today(), done: [] };
  save(); closeSheet(); if (g.o.after) g.o.after(keep); else go('home');
}
function progResume(i) {
  const e = pgList()[i]; if (!e) return; const p = pgBuild(e), why = p && !p.reh ? progHealthWhy(p) : ''; if (!p) return toast('Ce programme n’existe plus dans l’appli');
  const run = () => { const L = pgList(), j = L.indexOf(e); if (j < 0) return; L.splice(j, 1); progPark(); if (PDEF[e.G.id] && e.def) S[PDEF[e.G.id]] = e.def; S.prog = e.G; progReinstall(); if (e.G.id === 'pb' && S.remind && e.def && e.def.A) S.remind.days = e.def.A.days.slice(); save(); closeSheet(); go('home'); toast(`▶️ Repris : ${pgDone(e.G)} séance${pgDone(e.G) > 1 ? 's' : ''} déjà faite${pgDone(e.G) > 1 ? 's' : ''}`, 3500); };
  if (!why) return run(); careAsk(p.nom, why).then(o => { if (o) run(); });
}
async function progStop() { if (!S.prog) return; const n = pgDone(S.prog); if (!await ask(`Arrêter ce programme ?\n\n${n ? 'Il passe en pause : tu pourras le reprendre au même endroit.' : 'Il n’a pas encore de séance faite.'}`, { ok: 'Arrêter', danger: 1 })) return; progPark(); S.prog = null; save(); render(); }
async function pgDel(i) { const e = pgList()[i]; if (!e || !await ask(`Retirer « ${e.nom} » ?\n\nSa progression sera effacée. Les séances déjà faites restent dans ton historique.`, { ok: 'Retirer', danger: 1 })) return; S.progs.splice(S.progs.indexOf(e), 1); save(); closeSheet(); render(); }
function pgOpen(i) {
  const e = pgList()[i]; if (!e) return; const n = pgDone(e.G), cp = S.prog && PROGRAMS.find(p => p.id === S.prog.id);
  sheet(`<h2>${esc(e.ic || '🗂️')} ${esc(e.nom)}</h2><div class="card"><div class="pbar"><i style="width:${Math.round(e.G.done.length / Math.max(1, +e.tot) * 100)}%"></i></div><div class="mu small" style="margin-top:8px">${n} séance${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''} sur ${+e.tot || '—'}${e.est ? ' · retrouvé d’après ton historique' : e.snap ? ' · retrouvé dans une copie de secours' : ''}</div></div>
    ${cp && S.prog.done.length ? `<p class="mu small">« ${esc(cp.nom)} » passera en pause, sans rien perdre.</p>` : ''}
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
  return out.filter(e => !pgList().some(x => pgSame(x, e) && x.G.done.length >= e.G.done.length));
}
async function progRescue() {
  if (S.progScan || !S.profile.prenom && !S.sessions.length) return; const O = [];
  try { for (const k of (await svKeys()).filter(x => /^snap-|^avant-/.test(x)).sort().reverse()) { try { O.push(JSON.parse(await svGet(k))); } catch (e) { /* copie illisible */ } } } catch (e) { /* pas de copie */ }
  const F = pgFind(O.filter(o => o && o.v === 3)); S.progScan = 1; F.reverse().forEach(pgPut); save(); if (!F.length) return; if (route.v !== 'home') render();
  const lost = pgList().findIndex(e => S.prog && e.G.id === S.prog.id && pgDone(e.G) > pgDone(S.prog)), i = lost >= 0 ? lost : 0, e = pgList()[i], n = pgDone(e.G);
  const show = () => { if (L || document.querySelector('#sheetBg, #askBg, #ob, #land')) return setTimeout(show, 4000); sheet(`<h2>🛟 Progression retrouvée</h2><p class="small" style="line-height:1.55">« <b>${esc(e.nom)}</b> » : <b>${n} séance${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''}</b>. Changer de programme l’avait remise à zéro ; ce n’est plus le cas.</p>${e.est ? '<p class="mu tiny" style="line-height:1.5">Nombre compté d’après les séances de ton historique.</p>' : ''}
    <button class="btn pri w" onclick="progResume(${i})">${ic('play')}Reprendre où j’en étais</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Garder le programme actuel</button><p class="mu tiny" style="margin:8px 2px 0">Tu la retrouves aussi dans S’entraîner › Programmes, rubrique « En pause ».</p>`); };
  setTimeout(show, 1500);
}
