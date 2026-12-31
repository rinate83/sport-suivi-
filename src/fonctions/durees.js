// ===================== v22.2 : UN SEUL CALCUL DE DURÉE =====================
// durée réelle = échauffement + séries (tempo et deux côtés compris) + repos + installation + soins. Le même chiffre partout : liste, résumé, fiche, lancement.
const ALPHA_S = 45, SETUP_S = 20; // un alphabet par pied, installation d’un exercice
function setWork(it, z) {
  const side = repSide(it.mv) ? 2 : 1; if (it.mv === 'alphabet') return ALPHA_S * 2;
  if (z.sec != null) return (+z.sec || 0) * side + (+z.sec <= 90 ? 5 : 0);
  return (+z.reps || 10) * ((it.tempo && it.tpo !== 0 && tempoCycle(it.tempo)) || 3.2) * side;
}
const setsOf = it => Array.isArray(it.sets) ? it.sets : Array.from({ length: +it.sets || 0 }, (_, k) => it.sec ? { sec: it.sec } : { reps: it.pyrReps ? it.pyrReps[k] : it.reps });
// échauffement : 0 en mobilité, 3 min si la séance est courte (20 min en tout), 5 sinon. v22.5 : déduit du contenu, donc le même chiffre pour la séance du jour, la même séance enregistrée, la vérification et le lancement
// v27.1 : la personne choisit (S.warmDur), sinon 8 min. Jamais plus du tiers de la séance (5 min au moins) ; calculé sur le contenu seul, pour donner le même chiffre partout.
function warmMin(s) {
  if (!s || s.sport === 'mobilite') return 0; if (s.warm != null) return s.warm;
  const ex = itemsSec(s.items) / 60 + approachMin(s.items);
  return Math.min(S.warmDur || 8, Math.max(5, Math.round(ex / 2)));
}
const approachMin = items => (items || []).some(it => !it.soin && RM_BW[it.mv] && !it.sec && !noKgOf(mvById(it.mv))) ? 2 : 0; // séries d’approche du 1er gros exercice
function itemsSec(items) {
  const A = (items || []).filter(it => it && setsOf(it).length); let t = 0;
  for (let a = 0; a < A.length;) {
    let b = a; while (b < A.length - 1 && A[b].ss) b++; const G = A.slice(a, b + 1), n = Math.max(...G.map(it => setsOf(it).length)), end = b === A.length - 1;
    for (let j = 0; j < n; j++) {
      G.forEach((it, k) => { const z = setsOf(it)[j]; if (z) t += setWork(it, z) + (k ? 10 : 0); });
      const r = Math.max(...G.map(it => setRest(it, j))); if (j < n - 1) t += r; else if (!end) t += Math.max(r, SETUP_S);
    }
    t += SETUP_S / 2; a = b + 1;
  }
  return t;
}
const onlySoin = I => !(I || []).some(it => it && !it.soin); // séance libre vide : seulement les soins, aucune durée à annoncer
function sessMin(s) { return s && s.items && s.items.length && !onlySoin(s.items) ? warmMin(s) + approachMin(s.items) + itemsSec(s.items) / 60 : 0; }
// durée de la séance telle qu’elle sera lancée (charges, allègement et saison appliqués) ; 0 = séance vide, rien à annoncer
function asLive(s, opt = {}) { const o = JSON.parse(JSON.stringify(s)); let I = null; try { I = liveItems(o, opt); } catch (e) { I = o.items; } return { ...o, items: I }; }
function durOf(s, opt = {}) { return !s || !s.items || !s.items.length ? 0 : Math.round(sessMin(asLive(s, opt))); }
// de quoi la durée est faite, pour pouvoir la vérifier : la somme est toujours le chiffre affiché
function durParts(s, opt = {}) {
  const tot = durOf(s, opt); if (!tot) return ''; const o = asLive(s, opt), mob = it => s.sport !== 'mobilite' && (it.cool || (mvById(it.mv) || {}).s === 'mobilite'), W = warmMin(o) + approachMin(o.items), so = Math.round(itemsSec(o.items.filter(it => it.soin)) / 60), wk = f => Math.round(o.items.filter(it => !it.soin && f(it)).reduce((a, it) => a + setsOf(it).reduce((b, z) => b + setWork(it, z), 0), 0) / 60), mo = wk(mob), ex = Math.max(1, wk(it => !mob(it))), re = tot - W - so - ex - mo;
  return [W ? `échauffement ${W}` : '', so ? `soins ${so}` : '', `exercices ${ex}`, mo ? `mobilité ${mo}` : '', re > 0 ? `pauses entre les séries ${re}` : ''].filter(Boolean).join(' + ') + ' min';
}
const durLab = (s, opt) => { const m = durOf(s, opt); return m ? `≈ ${m} min` : ''; };
function realDur(items, s) { return Math.round(sessMin({ ...(s || {}), items: (items || []).filter(Boolean) })); }
function estDur(items) { return Math.round(itemsSec(items) / 60); }
// ---------- durée choisie = durée tenue (± 2 min, échauffement, repos et soins compris) ----------
const FIT_MOB = ['chatvache', 'worlds', 'hanches', 'ischios', 'papillonmob', 'pigeon', 'thoracique', 'enfant', 'epaulemob', 'poignetmob'];
const FIT_CORE = ['gainage', 'deadbug', 'birddog', 'pontfessier', 'pont', 'gainlat', 'superman', 'chatvache', 'worlds', 'ischios', 'hanches'];
function fitOk(id, s) { const m = mvById(id), zs = activePain(); return m && matOk(m) && !(s.items || []).some(it => it.mv === id) && !mvRisk(id) && !dayHot().some(x => ((jbFiche(id) || { z: {} }).z[x.z] || 0) >= 2) && !(zs.length && zoneHit(id, zs)) && (userLvl() > 1 || (m.niv || 1) <= 1); }
function fitNext(s, prog) {
  if (s.sport === 'mobilite') { const id = FIT_MOB.concat(LIB.filter(m => !m.ext && !m.reh && m.s === 'mobilite').map(m => m.id)).find(x => fitOk(x, s)); return id && { mv: id, rest: 15, sets: [{ sec: 45 }, { sec: 45 }] }; }
  if (!prog) {
    const W = {}; s.items.forEach(it => ((mvById(it.mv) || {}).pk || []).forEach(k => { W[k] = (W[k] || 0) + 1; }));
    const c = ESSENTIELS.concat(LIB.filter(m => !m.ext).map(m => m.id)).filter(id => { const m = mvById(id); return m && m.cat === 'force' && !m.reh && !isRehab(m.id) && m.s !== 'mobilite' && (m.pk || []).length && fitOk(id, s); }).sort((a, b) => (W[mvById(a).pk[0]] || 0) - (W[mvById(b).pk[0]] || 0))[0];
    if (c) { const it = newItem0(c); it.sets = it.sets.slice(0, 2); return it; }
  }
  const id = FIT_CORE.find(x => fitOk(x, s)); if (!id) return null; const m = mvById(id), t = m.t || /gainage|planche|chat-vache|étire/i.test(m.n || '') || m.s === 'mobilite', arr = s.items.some(it => Array.isArray(it.sets));
  const it = t ? { mv: id, sets: 2, sec: 30, rest: 30 } : { mv: id, sets: 2, reps: 10, rest: 45 }; return { ...(arr ? soinFit(s, it) : it), comp: 1 };
}
// v22.5 : une séance longue se remplit d’exercices et de mobilité, pas de repos. Sans charge, 1 min de repos suffit ; retour au calme en mobilité selon le temps choisi
function coolNext(s) { const id = FIT_MOB.find(x => fitOk(x, s)); return id ? { mv: id, rest: 15, sets: [{ sec: 40 }, { sec: 40 }], cool: 1 } : null; }
const lightOf = it => !it.soin && !it.cool && !isWarm(it) && !setsOf(it).some(z => +z.kg) && !setsOf(it).some(z => +z.sec > 60);
const putIn = (s, it) => { const k = s.items.findIndex(x => x.cool); if (k < 0 || it.cool) s.items.push(it); else s.items.splice(k, 0, it); };
const setAdd = (it, d) => { if (Array.isArray(it.sets)) { if (d > 0) it.sets.push({ ...it.sets.at(-1), done: false }); else it.sets.pop(); } else it.sets += d; if (it.pyrReps) it.pyrReps.length = nS(it); };
// v26.0 : les soins gardent leur place sans remplir la séance : un cinquième du temps au plus, jamais moins de 2 séries
function soinTrim(s, T) {
  const A = (s.items || []).filter(it => it.soin), m = () => itemsSec(A) / 60, max = Math.max(4, T * .2); if (!A.length) return s;
  while (m() > max) { const x = A.filter(it => nS(it) > 2).sort((a, b) => nS(b) - nS(a))[0]; if (x) { setAdd(x, -1); continue; } const r = A.filter(it => (it.rest || 0) > 30).sort((a, b) => b.rest - a.rest)[0]; if (!r) break; r.rest = Math.max(30, r.rest - 15); } return s;
}
function fitDur(s, T, opt = {}) {
  if (!s || !Array.isArray(s.items) || !s.items.length || !T) return s; delete s.warm; s.fitT = T;
  const main = () => s.items.filter(it => !it.soin && !it.cool), free = !opt.prog && s.sport !== 'mobilite', easy = free && (noWeights() || userLvl() <= 1), poly = it => isPoly(mvById(it.mv)); let bias = 0;
  if (T > 20) soinTrim(s, T);
  // v26.0 : sans charge, 45 s de pause suffisent (20 s après une tenue courte) ; le temps gagné devient des exercices
  const calm = it => { if (!lightOf(it)) return; if (T >= 45) setsOf(it).forEach(z => { if (+z.sec && +z.sec < 20 && Array.isArray(it.sets)) z.sec = 20; }); it.rest = Math.min(it.rest || 0, setsOf(it).every(z => +z.sec && +z.sec <= 30) ? 20 : T >= 30 ? 45 : 60); };
  if (easy) { s.items.forEach(calm); if (!opt.nofill) for (let k = 0; k < (T >= 60 ? 4 : T >= 45 ? 3 : T >= 30 ? 2 : 0); k++) { const c = coolNext(s); if (c) s.items.push(c); } }
  // v26.0 : deux exercices légers de muscles différents s’enchaînent (« enchaîné avec le suivant ») : l’un récupère pendant que l’autre travaille
  const pk0 = it => ((mvById(it.mv) || {}).pk || [])[0], pair = () => { if (!easy || T < 30) return; const M = s.items; M.forEach(it => { if (lightOf(it)) delete it.ss; }); for (let i = 0; i < M.length - 1; i++) if (lightOf(M[i]) && lightOf(M[i + 1]) && pk0(M[i]) !== pk0(M[i + 1])) { M[i].ss = true; M[i].rest = Math.min(M[i].rest || 0, T >= 60 ? 40 : 30); M[i + 1].rest = Math.min(M[i + 1].rest || 0, T >= 60 ? 40 : 30); i++; } };
  const pass = goal => {
    const m = () => { pair(); return sessMin(s); };
    if (T <= 20) s.items.forEach(it => { if (!it.soin) return; it.rest = Math.min(it.rest ?? 30, it.mv === 'alphabet' ? 15 : 30); while (nS(it) > 2) setAdd(it, -1); if (Array.isArray(it.sets)) it.sets.forEach(z => { if (z.sec > 30) z.sec = 30; }); else if (it.sec > 30) it.sec = 30; });
    for (let g = 0; g < 80 && m() > goal + .8; g++) {
      const M = main(), R = [...M].reverse().filter(it => !it.ed), cut = R.find(it => nS(it) > 2 && !poly(it) && !it.pyrReps) || R.find(it => nS(it) > 2 && !it.pyrReps), out = M.slice(1).filter(it => !poly(it) && !it.ed).at(-1) || M.slice(1).filter(it => !it.ed).at(-1); // v36.0 : ce que la personne a réglé elle-même n’est jamais raccourci
      if (cut) setAdd(cut, -1); else if (M.length > 2 && out) s.items.splice(s.items.lastIndexOf(out), 1); // les gros exercices restent en dernier
      else { const r = s.items.filter(it => (it.rest || 0) > 30).sort((a, b) => b.rest - a.rest)[0]; if (r) r.rest = Math.max(30, r.rest - 15); else break; }
    }
    for (let g = 0; g < 90 && !opt.nofill && m() < goal - .8; g++) {
      const room = goal + 1.2 - m(), more = cap => { const up = main().filter(it => nS(it) < (it.comp ? 3 : cap) && !isWarm(it) && !it.pyrReps).sort((a, b) => nS(a) - nS(b))[0]; if (!up || room <= (setWork(up, setsOf(up)[0]) + (up.rest || 0)) / 60) return false; setAdd(up, 1); return true; };
      const add = nx => { if (!nx) return false; if (easy) calm(nx); putIn(s, nx); if (m() <= goal + 1.2) return true; while (nS(nx) > 2 && m() > goal + 1.2) setAdd(nx, -1); if (m() <= goal + 1.2) return true; s.items.splice(s.items.indexOf(nx), 1); return false; };
      // dans l’ordre : une 3e série, un exercice de plus, une 4e série, de la mobilité ; le repos ne s’allonge que sur les exercices chargés
      if (more(opt.prog ? 0 : 3) || (s.items.length < (easy ? 16 : 14) && add(fitNext(s, opt.prog))) || (T >= 45 && more(opt.prog ? 0 : 4)) || (free && s.items.length < (easy ? 19 : 16) && add(coolNext(s)))) continue;
      const r = opt.prog ? null : main().filter(it => (it.rest || 0) < 120 && !isWarm(it) && !(easy && lightOf(it))).sort((a, b) => a.rest - b.rest)[0]; if (!r || room < .3) break; r.rest += 15; if (m() > goal + 1.6) { r.rest -= 15; break; }
    }
  };
  pass(T); const d = durOf(s, opt.live || {}); if (Math.abs(d - T) > 1) { bias = d - sessMin(s); pass(T - bias); } pair(); return s;
}
