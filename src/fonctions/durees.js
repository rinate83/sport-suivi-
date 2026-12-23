// ===================== v22.2 : UN SEUL CALCUL DE DURÉE =====================
// durée réelle = échauffement + séries (tempo et deux côtés compris) + repos + installation + soins. Le même chiffre partout : liste, résumé, fiche, lancement.
const ALPHA_S = 45, SETUP_S = 20; // un alphabet par pied, installation d’un exercice
function setWork(it, z) {
  const side = repSide(it.mv) ? 2 : 1; if (it.mv === 'alphabet') return ALPHA_S * 2;
  if (z.sec != null) return (+z.sec || 0) * side + (+z.sec <= 90 ? 5 : 0);
  return (+z.reps || 10) * ((it.tempo && it.tpo !== 0 && tempoCycle(it.tempo)) || 3.2) * side;
}
const setsOf = it => Array.isArray(it.sets) ? it.sets : Array.from({ length: +it.sets || 0 }, (_, k) => it.sec ? { sec: it.sec } : { reps: it.pyrReps ? it.pyrReps[k] : it.reps });
// échauffement affiché dans la séance : 5 min, 3 si la séance est courte, 0 en mobilité
function warmMin(s) { return !s || s.sport === 'mobilite' ? 0 : s.warm != null ? s.warm : 5; }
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
function sessMin(s) { return s && s.items && s.items.length ? warmMin(s) + approachMin(s.items) + itemsSec(s.items) / 60 : 0; }
// durée de la séance telle qu’elle sera lancée (charges, allègement et saison appliqués) ; 0 = séance vide, rien à annoncer
function durOf(s, opt = {}) { if (!s || !s.items || !s.items.length) return 0; const o = JSON.parse(JSON.stringify(s)); let I = null; try { I = liveItems(o, opt); } catch (e) { I = o.items; } return Math.round(sessMin({ ...o, items: I })); }
const durLab = (s, opt) => { const m = durOf(s, opt); return m ? `≈ ${m} min` : ''; };
function realDur(items, s) { return Math.round(sessMin({ ...(s || {}), items: (items || []).filter(Boolean) })); }
function estDur(items) { return Math.round(itemsSec(items) / 60); }
// ---------- durée choisie = durée tenue (± 2 min, échauffement, repos et soins compris) ----------
const FIT_MOB = ['chatvache', 'worlds', 'hanches', 'ischios', 'papillonmob', 'pigeon', 'thoracique', 'enfant', 'epaulemob', 'poignetmob'];
const FIT_CORE = ['gainage', 'deadbug', 'birddog', 'pontfessier', 'pont', 'gainlat', 'superman', 'chatvache', 'worlds', 'ischios', 'hanches'];
function fitOk(id, s) { const m = mvById(id), zs = activePain(); return m && matOk(m) && !(s.items || []).some(it => it.mv === id) && !mvRisk(id) && !(zs.length && zoneHit(id, zs)) && (userLvl() > 1 || (m.niv || 1) <= 1); }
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
const setAdd = (it, d) => { if (Array.isArray(it.sets)) { if (d > 0) it.sets.push({ ...it.sets.at(-1), done: false }); else it.sets.pop(); } else it.sets += d; if (it.pyrReps) it.pyrReps.length = nS(it); };
function fitDur(s, T, opt = {}) {
  if (!s || !Array.isArray(s.items) || !s.items.length || !T) return s; if (s.sport !== 'mobilite') s.warm = T <= 20 ? 3 : 5;
  const main = () => s.items.filter(it => !it.soin), poly = it => isPoly(mvById(it.mv)); let bias = 0;
  const pass = goal => {
    const m = () => sessMin(s);
    if (T <= 20) s.items.forEach(it => { if (!it.soin) return; it.rest = Math.min(it.rest ?? 30, it.mv === 'alphabet' ? 15 : 30); while (nS(it) > 2) setAdd(it, -1); if (Array.isArray(it.sets)) it.sets.forEach(z => { if (z.sec > 30) z.sec = 30; }); else if (it.sec > 30) it.sec = 30; });
    for (let g = 0; g < 80 && m() > goal + .8; g++) {
      const M = main(), cut = [...M].reverse().find(it => nS(it) > 2 && !poly(it) && !it.pyrReps) || [...M].reverse().find(it => nS(it) > 2 && !it.pyrReps);
      if (cut) setAdd(cut, -1); else if (M.length > 2) s.items.splice(s.items.lastIndexOf(M.slice(1).filter(it => !poly(it)).at(-1) || M.at(-1)), 1); // les gros exercices restent en dernier
      else { const r = s.items.filter(it => (it.rest || 0) > 30).sort((a, b) => b.rest - a.rest)[0]; if (r) r.rest = Math.max(30, r.rest - 15); else break; }
    }
    for (let g = 0; g < 60 && !opt.nofill && m() < goal - .8; g++) {
      const cap = opt.prog ? 0 : T >= 45 ? 4 : 3, up = main().filter(it => nS(it) < (it.comp ? 3 : cap) && !isWarm(it) && !it.pyrReps).sort((a, b) => nS(a) - nS(b))[0], room = goal + 1.2 - m();
      if (up && room > (setWork(up, setsOf(up)[0]) + (up.rest || 0)) / 60) { setAdd(up, 1); continue; }
      const nx = s.items.length < 12 ? fitNext(s, opt.prog) : null; if (nx) { s.items.push(nx); if (m() <= goal + 1.2) continue; while (nS(nx) > 1 && m() > goal + 1.2) setAdd(nx, -1); if (m() <= goal + 1.2) continue; s.items.pop(); }
      const r = opt.prog ? null : main().filter(it => (it.rest || 0) < 120 && !isWarm(it)).sort((a, b) => a.rest - b.rest)[0]; if (!r || room < .3) break; r.rest += 15; if (m() > goal + 1.6) { r.rest -= 15; break; }
    }
  };
  pass(T); const d = durOf(s, opt.live || {}); if (Math.abs(d - T) > 1) { bias = d - sessMin(s); pass(T - bias); } return s;
}
