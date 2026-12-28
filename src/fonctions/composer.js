// ===================== Semaine du coach et éditeur de séance (v25.1) =====================
// Le coach touche les types de travail voulus : l’appli les place dans la semaine et pré-remplit chaque séance. Tout se déplace en glissant.
// Brouillon gardé par destinataire (`c:id` ou `g:id`) dans S.coach.wk : { nom, sem, man, D: 7 cases }. Une case = { ty, mod, nom, sport, items } ou { ty, mod, nom, sport, blocks }.

const CWT = {
  muscu: { ic: '🏋️', n: 'Musculation', sp: 'muscu', h: 2 }, renfo: { ic: '💪', n: 'Renfo', sp: 'muscu', h: 1 }, course: { ic: '🏃', n: 'Course', sp: 'course', bl: 1, h: 1 }, frac: { ic: '⚡', n: 'Fractionné', sp: 'course', bl: 1, h: 2 },
  aero: { ic: '🚴', n: 'Aérobie', sp: 'velo', bl: 1, h: 0 }, mob: { ic: '🧘', n: 'Mobilité', sp: 'mobilite', h: -1 }, jeu: { ic: '🎯', n: 'Technique', sp: 'autre', bl: 1, h: 2 },
};
const CW_J = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
// étapes d’une séance de course, d’aérobie ou de technique. m = minutes ; n × e (secondes ou mètres) avec r secondes de récupération ; i = intensité
const CW_INT = ['très facile', 'facile, en pouvant parler', 'soutenu, quelques mots à la fois', 'dur mais régulier'], CW_IS = ['Très facile', 'Facile', 'Soutenu', 'Dur'];
const CW_B = {
  ech: ['🔥', 'Échauffement', { m: 10, i: 1 }], fac: ['🙂', 'Endurance facile', { m: 30, i: 1 }], sou: ['💨', 'Allure soutenue', { m: 15, i: 2 }], int: ['⚡', 'Fractionné', { n: 8, e: 60, u: 's', r: 60, i: 3 }], cote: ['⛰️', 'Côtes', { n: 6, e: 30, u: 's', r: 90, i: 3 }],
  tec: ['🎯', 'Technique', { m: 20, i: 1 }], jeu: ['🏟️', 'Jeu, opposition', { m: 20, i: 3 }], mar: ['🥾', 'Marche', { m: 10, i: 0 }], cal: ['🧊', 'Retour au calme', { m: 5, i: 0 }],
};
// modèles : emplacements d’exercices du créateur de programme, ou listes écrites ici (du meilleur choix au plus simple)
const CW_L = {
  jam: ['fentes', 'squatchaise', 'stepup'], jam2: ['squatchaise', 'stepup', 'fentes'], pou: ['pompe', 'pompemur'], tir: ['rowinv', 'superman'], pon: ['pont', 'glutepont1'], g1: ['gainage'], g2: ['gainlat'], g3: ['deadbug'], bd: ['birddog'], sup: ['superman'], mol: ['mollets', 'molletexc'], pik: ['pikepush', 'pompedecl', 'pompe'], dip: ['dipschaise', 'dipsbanc'],
};
const CW_M = {
  muscu: [['fbA', 'Corps entier A'], ['fbB', 'Corps entier B'], ['fbC', 'Corps entier C'], ['upA', 'Haut du corps'], ['lowA', 'Bas du corps'], ['push', 'Pousser'], ['pull', 'Tirer'], ['legs', 'Jambes']],
  renfo: [['gen', 'Renfo général', ['jam', 'pou', 'pon', 'tir', 'g1', 'g2']], ['tronc', 'Gainage et dos', ['g1', 'g2', 'g3', 'bd', 'sup', 'pon']], ['bas', 'Jambes et appuis', ['jam', 'jam2', 'pon', 'mol', 'g2']], ['haut', 'Haut du corps sans charge', ['pou', 'tir', 'pik', 'dip', 'g1']]],
  course: [['fac', 'Footing facile', [['ech', { m: 5 }], ['fac', { m: 30 }], ['cal']]], ['long', 'Sortie longue', [['ech'], ['fac', { m: 60 }], ['cal']]], ['prog', 'Footing progressif', [['ech'], ['fac', { m: 20 }], ['sou', { m: 10 }], ['cal']]]],
  frac: [['min', '8 × 1 min', [['ech', { m: 15 }], ['int'], ['cal', { m: 10 }]]], ['court', '10 × 30 s', [['ech', { m: 15 }], ['int', { n: 10, e: 30, r: 30 }], ['cal', { m: 10 }]]], ['long', '5 × 3 min', [['ech', { m: 15 }], ['int', { n: 5, e: 180, r: 120, i: 2 }], ['cal', { m: 10 }]]], ['cote', 'Côtes', [['ech', { m: 15 }], ['cote'], ['cal', { m: 10 }]]]],
  aero: [['cont', 'Endurance facile', [['ech', { m: 5 }], ['fac', { m: 35 }], ['cal']]], ['var', 'Endurance variée', [['ech'], ['fac', { m: 15 }], ['sou', { m: 8 }], ['fac', { m: 10 }], ['cal']]]],
  mob: [['tout', 'Corps entier', ['chatvache', 'worlds', '9090', 'ischios', 'thoracique', 'enfant']], ['bas', 'Hanches et jambes', ['9090', 'hipcircles', 'pigeon', 'papillonmob', 'ischios', 'chevilles']], ['dos', 'Dos et épaules', ['chatvache', 'thoracique', 'epaulesmob', 'torsion', 'enfant']]],
  jeu: [['ent', 'Entraînement', [['ech', { m: 15 }], ['tec', { m: 30 }], ['jeu', { m: 30 }], ['cal', { m: 10 }]]], ['tec', 'Séance technique', [['ech'], ['tec', { m: 40 }], ['cal']]]],
};
const CW_AERO = ['velo', 'marche', 'natation', 'ergo', 'course'];

// ---------- pour qui : sport, matériel, douleurs, jours de match ----------
function cwCtx(t) {
  const g = /^g:/.test(t) ? cGrp(t.slice(2)) : null, id = g ? '' : t.slice(2), D = (g ? cGM(g).map(c => CDATA[c.id]) : [CDATA[id]]).filter(Boolean), G = g ? [g] : cGrps().filter(x => x.m.includes(id)), mats = D.map(d => d.prof && d.prof.mat).filter(m => m && m.length);
  // groupe : la douleur ou le matériel d’une personne ne change pas la séance de tous (l’appli l’adapte chez elle, et l’envoi le signale)
  const pain = g ? [] : [...new Set(D.flatMap(d => (d.pain || []).filter(p => p.lvl >= CPAIN).map(p => p.z)))], lv = D.map(d => (d.prof || {}).lvl).filter(Boolean);
  return { g, id, nm: g ? g.n : cName(CDATA[id]), sp: (G.find(x => SPEC[x.sp]) || {}).sp || '', mat: mats.length ? (mats.filter(m => m.includes('salle')).length * 2 >= mats.length && mats.find(m => m.includes('salle'))) || mats.find(m => !m.includes('salle')) : null, Z: Object.keys(ZONES).filter(z => pain.includes(ZONES[z])), lvl: lv.length ? Math.min(...lv) : 2, wd: [...new Set(G.flatMap(x => (x.cal && x.cal.phase !== 'treve' && x.cal.wd) || []))], ev: G.find(x => x.cal && x.cal.wd.length) };
}
function cwMat(C, f) { if (!C.mat) return f(true); const own = S.profile.mat; S.profile.mat = C.mat; try { return f(false); } finally { S.profile.mat = own; } }
const cwOk = (m, C) => cwMat(C, any => any || matOk(m)), cwPain = (mv, C) => C.Z.length > 0 && zoneHit(mv, C.Z);
const cwTimed = m => !!(m && m.id !== 'pont' && (m.t || m.s === 'mobilite' || /gainage|gainlat|deadbug|planche|^chaise$/.test(m.id)));
function cwItem(mv, role) {
  const m = mvById(mv), mob = m && m.s === 'mobilite' && mv !== 'pont'; if (mob) return { mv, rest: 15, sets: [{ sec: 45 }, { sec: 45 }] }; const n = 3, r = role || (isPoly(m) && !noKgOf(m) ? 'S' : 'A');
  return { mv, rest: cwTimed(m) ? 45 : { M: 150, S: 90, A: 60, C: 45 }[r], sets: Array.from({ length: n }, () => (cwTimed(m) ? { sec: 30 } : { reps: { M: 6, S: 10, A: 12, C: 12 }[r], kg: '' })) };
}
function cwBlk(k, o) { return { k, t: CW_B[k][1], ...CW_B[k][2], ...(o || {}) }; }
const cwMods = (ty, C) => [...(ty === 'renfo' && C.sp ? SPEC[C.sp].seances.map((s, i) => ['sp' + i, `${SPEC[C.sp].nom} : ${s.nom}`]) : []), ...CW_M[ty].map(m => [m[0], m[1]]), ['vide', 'Séance vide']];
// séance pré-remplie : matériel du client respecté, zones douloureuses évitées, jamais deux fois le même exercice
function cwMake(ty, mod, C) {
  const T = CWT[ty], L = cwMods(ty, C), M = L.find(m => m[0] === mod) || L[0], o = { ty, mod: M[0], nom: M[0] === 'vide' ? T.n : M[1].replace(/^.* : /, ''), sport: ty === 'jeu' && C.sp ? { collectif: 'collectif', raquette: 'raquette', combat: 'combat' }[SPEC[C.sp].cat] || (SPORTS[C.sp] ? C.sp : 'autre') : T.sp };
  if (T.bl) { const d = CW_M[ty].find(m => m[0] === M[0]); o.blocks = d ? d[2].map(([k, x]) => cwBlk(k, x)) : []; if (ty === 'jeu' && C.sp && M[0] === 'ent') o.nom = 'Entraînement ' + SPEC[C.sp].nom; return o; }
  const used = new Set(), pick = l => l.find(id => { const m = mvById(id); return m && !used.has(id) && cwOk(m, C) && !cwPain(id, C) && (m.niv || 1) <= Math.max(1, C.lvl); }) || l.find(id => mvById(id) && !used.has(id) && cwOk(mvById(id), C) && !cwPain(id, C)), put = (l, r) => { const id = pick(l); if (id) { used.add(id); return cwItem(id, r); } return null; };
  if (M[0] === 'vide') o.items = [];
  else if (/^sp\d/.test(M[0])) o.items = SPEC[C.sp].seances[+M[0].slice(2)].slots.map(sl => { const v = sl.v[Math.min(sl.v.length, C.lvl) - 1], m = mvById(v.mv); if (!m || used.has(v.mv) || !cwOk(m, C) || cwPain(v.mv, C)) return null; used.add(v.mv); return { mv: v.mv, rest: v.rest || 60, sets: Array.from({ length: +v.sets || 3 }, () => (v.sec ? { sec: v.sec } : { reps: +v.reps || 10, kg: '' })) }; }).filter(Boolean);
  else if (ty === 'muscu') o.items = PB_TPL[M[0]][1].map(([k, r]) => put(PB_SLOTS[k] || [], r)).filter(Boolean).slice(0, 7);
  else o.items = CW_M[ty].find(m => m[0] === M[0])[2].map(k => put(CW_L[k] || [k], 'A')).filter(Boolean);
  if (M[0] !== 'vide' && ty !== 'mob' && o.items.length < 4) for (const k of M[0] === 'pull' ? ['tir', 'sup', 'bd', 'g2', 'g1'] : M[0] === 'push' ? ['pou', 'pik', 'dip', 'g1', 'g2'] : ['jam', 'pou', 'pon', 'g1', 'tir', 'g2', 'bd']) { if (o.items.length >= 5) break; const it = put(CW_L[k], 'A'); if (it) o.items.push(it); } // il manque du matériel ou une zone est douloureuse : complétée par du renfo simple
  if (C.lvl >= 3 && ty === 'muscu') o.items.slice(0, 2).forEach(it => it.sets.push({ ...it.sets[0] })); return o;
}

// ---------- textes et durées ----------
const cwE = b => (b.u === 'm' ? `${b.e} m` : b.e >= 60 ? restTxt(b.e) : `${b.e} s`);
function cwBTxt(b) { if (b.k === 'txt') return b.d || ''; return `${b.n ? `${b.n} × ${cwE(b)}, récupération ${restTxt(b.r)}` : `${b.m} min`}, ${CW_INT[b.i]}${b.x ? `. ${b.x}` : ''}`; }
const cwBMin = b => (b.k === 'txt' ? +(/(\d+)\s*min/.exec(b.d || '') || [])[1] || 0 : b.n ? b.n * ((b.u === 'm' ? b.e / 4 : b.e) + b.r) / 60 : b.m);
const cwMin = s => Math.round(s.blocks ? s.blocks.reduce((a, b) => a + cwBMin(b), 0) : sessMin({ sport: s.sport, items: s.items }) || 0), cwN = s => (s.blocks || s.items || []).length;
const cwIc = s => (s.blocks && s.ty === 'aero' ? SPORTS[s.sport].ic : (CWT[s.ty] || SPORTS[s.sport] || CWT.muscu).ic);
const cwSub = s => (!cwN(s) ? 'Vide : touche pour la remplir' : `≈ ${cwMin(s)} min · ${s.blocks ? `${cwN(s)} étape${cwN(s) > 1 ? 's' : ''}` : `${cwN(s)} exercice${cwN(s) > 1 ? 's' : ''}`}`);

// ---------- le brouillon ----------
function cwGet(t) { const K = S.coach.wk = S.coach.wk || {}; if (!K[t]) { const k = Object.keys(K); if (k.length > 60) delete K[k[0]]; K[t] = { nom: '', sem: 4, D: Array(7).fill(null) }; } return K[t]; }
const cwHas = t => !!(t && S.coach && S.coach.wk && S.coach.wk[t] && S.coach.wk[t].D.some(Boolean)), cwList = W => W.D.map((s, d) => s && { s, d }).filter(Boolean);
// placement : les séances dures s’écartent, rien le jour du match, léger la veille et le lendemain. Toutes les répartitions sont comparées (5 040 au plus).
function cwCost(P, C) { // P : [[séance, jour]…]
  let c = 0; P.forEach(([s, d], i) => { const h = (CWT[s.ty] || CWT.muscu).h; c += d === 6 ? 1.5 : d === 5 ? .4 : 0; C.wd.forEach(m => { const n = (m - d + 7) % 7; if (!n) c += 100; else if (n === 1) c += h < 0 ? 0 : h > 1 ? 40 : 15; else if (n === 6) c += h <= 0 ? 0 : h > 1 ? 12 : 5; else if (n === 2 && h > 1) c += 3; });
    for (let j = i + 1; j < P.length; j++) { const [s2, d2] = P[j], g = Math.min((d - d2 + 7) % 7, (d2 - d + 7) % 7), h2 = (CWT[s2.ty] || CWT.muscu).h; if (g === 1) c += 3 + (h > 1 && h2 > 1 ? 8 : 0) + (s.ty === s2.ty ? 5 : 0) - (h < 0 || h2 < 0 ? 2 : 0); else if (g === 2) c += s.ty === s2.ty ? 1 : .2; } }); return c;
}
function cwLay(L, C) {
  let best = null, bc = 1e9; const go1 = (i, P) => { const c = cwCost(P, C); if (c >= bc) return; if (i === L.length) { bc = c; best = P.slice(); return; } for (let d = 0; d < 7; d++) if (!P.some(x => x[1] === d)) { P.push([L[i], d]); go1(i + 1, P); P.pop(); } };
  go1(0, []); const D = Array(7).fill(null); (best || []).forEach(([s, d]) => { D[d] = s; }); return D;
}
function cwAdd(t, ty, day) {
  const W = cwGet(t), C = cwCtx(t), L = cwList(W); if (day == null && L.length >= 7) return toast('La semaine est pleine : 7 séances au plus'); if (day != null && W.D[day]) return cwEdit(t, day);
  const mods = cwMods(ty, C).filter(m => m[0] !== 'vide'), n = L.filter(x => x.s.ty === ty).length, s = cwMake(ty, mods[n % mods.length][0], C);
  if (day != null) { W.D[day] = s; W.man = 1; } else if (W.man) W.D[cwSpot(W, s, C)] = s; else W.D = cwLay(L.map(x => x.s).concat(s), C);
  save(); haptic(8); render(); const d = W.D.indexOf(s), bx = $('#toasts'); TQ.length = 0; if (bx) bx.innerHTML = ''; toast(`${CWT[ty].ic} ${CWT[ty].n} : ${CW_J[d].toLowerCase()}`, 1800);
}
function cwMove(t, a, b) { const W = cwGet(t); if (a === b) return; [W.D[a], W.D[b]] = [W.D[b], W.D[a]]; W.man = 1; save(); render(); }
function cwDel(t, d) { const W = cwGet(t), s = W.D[d]; W.D[d] = null; save(); render(); toastAction('Séance retirée', 'Annuler', () => { if (!W.D[d]) { W.D[d] = s; save(); render(); } }); }
function cwAuto(t) { const W = cwGet(t); W.D = cwLay(cwList(W).map(x => x.s), cwCtx(t)); delete W.man; save(); render(); toast('Semaine répartie'); }
async function cwClear(t) { if (!(await ask('Vider cette semaine ?\n\nCe que tu as déjà envoyé ne change pas.', { ok: 'Vider', danger: true }))) return; const W = cwGet(t); W.D = Array(7).fill(null); W.nom = ''; delete W.man; save(); render(); }
function cwCopy(t, from) { const W = cwGet(t), F = cwGet(from); Object.assign(W, JSON.parse(JSON.stringify({ sem: F.sem, D: F.D, man: 1 }))); save(); render(); toast('Semaine copiée : modifie ce que tu veux'); }
const cwNm = t => (/^g:/.test(t) ? (cGrp(t.slice(2)) || {}).n : CDATA[t.slice(2)] && cName(CDATA[t.slice(2)]));
function cwOpen(t) { closeSheet(); go('coach', { s: 'w', w: t }); }
// séance type du coach → case de la semaine (ses charges personnelles ne suivent pas)
function cwFromTpl(t) { const it = (t.items || []).length; return { ty: it ? (t.sport === 'mobilite' ? 'mob' : 'muscu') : t.sport === 'course' ? 'course' : CW_AERO.includes(t.sport) ? 'aero' : 'jeu', mod: '', nom: t.nom, sport: t.sport, ...(it ? { items: t.items.map(x => { const W = cWork(x), tm = W.some(z => z.sec != null); return { mv: x.mv, rest: +x.rest || 0, ...(x.ss ? { ss: true } : {}), ...(x.tempo ? { tempo: x.tempo } : {}), ...(x.rir != null ? { rir: x.rir } : {}), sets: W.map(z => ({ ...(tm ? { sec: +z.sec || 30 } : { reps: +z.reps || 10 }), kg: (t.co && +z.kg) || '' })) }; }) } : { blocks: (t.blocks || []).map(b => ({ k: 'txt', t: b.t, d: b.d })) }) }; }
// programme déjà envoyé → brouillon (les anciens envois n’ont pas de jour)
function cwFromPlan(t, pl) { const W = cwGet(t), L = pl.seances.map(s => ({ ...cwFromTpl({ ...s, co: 1 }), day: s.day })); W.nom = pl.nom; W.sem = pl.sem; if (L.every(s => s.day != null) && new Set(L.map(s => s.day)).size === L.length) { W.D = Array(7).fill(null); L.forEach(s => { W.D[s.day] = s; }); W.man = 1; } else W.D = cwLay(L, cwCtx(t)); L.forEach(s => delete s.day); save(); }
function cwPlan(t) {
  const W = cwGet(t), L = cwList(W).filter(x => cwN(x.s)), exo = new Set(); if (!L.length) return null;
  const seances = L.map(({ s, d }) => ({ nom: s.nom, sport: s.sport, day: d, ...(s.blocks ? { blocks: s.blocks.map(b => ({ t: b.t, d: cwBTxt(b) })) } : { items: s.items.map((it, i) => { if (/^u_/.test(it.mv)) exo.add(it.mv); return { ...it, ss: !!it.ss && i < s.items.length - 1, sets: it.sets.map(z => ({ ...(z.sec != null ? { sec: z.sec } : { reps: z.reps }), ...(+z.kg ? { kg: +z.kg } : {}) })) }; }) }) }));
  return coachPlanClean({ nom: W.nom || `Programme de ${S.coach.space.n}`, sem: W.sem, freq: L.length, seances, exo: (S.myExo || []).filter(x => exo.has(x.id)) });
}

// ---------- la page « semaine » ----------
const cwTabs = (t, on) => { const [k, id] = [t[0], t.slice(2)], f = m => (k === 'g' ? `coachSendForm('',{g:'${id}',mode:'${m}'})` : `coachSendForm('${id}',{mode:'${m}'})`); return `<div class="seg" role="tablist">${[['mine', 'Ma semaine', `cwOpen('${t}')`], ['cat', 'Catalogue', f('cat')], ['msg', 'Message', f('msg')]].map(([m, l, a]) => `<button role="tab" aria-selected="${on === m}" class="${on === m ? 'on' : ''}" onclick="${on === m ? '' : esc(a)}">${l}</button>`).join('')}</div>`; };
function vWeek(CS, t) {
  const W = cwGet(t), C = cwCtx(t), L = cwList(W), cnt = k => L.filter(x => x.s.ty === k).length, ev = C.ev ? evWk(C.ev.sp) : null; if (!CLIST) setTimeout(coachLoad, 0);
  let h = `<button class="sub-back" onclick="${C.g ? `go('coach',{s:'g',g:'${C.g.id}'})` : `go('coach')`}">${ic('left')} ${C.g ? esc(C.g.n) : 'Mes clients'}</button><h1 class="vt">Programme pour ${esc(C.nm)}</h1>${cwTabs(t, 'mine')}`;
  h += `<h3 class="sec">Que veux-tu travailler ?</h3><div class="cwt">${Object.keys(CWT).map(k => `<button data-dg="ty:${k}" onclick="cwAdd('${t}','${k}')"><span aria-hidden="true">${CWT[k].ic}</span>${CWT[k].n}${cnt(k) ? `<b>${cnt(k)}</b>` : ''}</button>`).join('')}<button onclick="cwDay('${t}',-1)"><span aria-hidden="true">💾</span>Mes séances</button></div>
    <div class="mu small" style="margin:8px 2px 0;line-height:1.5">${L.length ? 'Touche pour ajouter, ou glisse sur un jour.' : 'Touche un type : la séance se place au meilleur jour, déjà remplie. Tu ajustes ensuite.'}</div>`;
  h += `<h3 class="sec">La semaine${L.length ? ` <span class="mu tiny">${L.length} séance${L.length > 1 ? 's' : ''}, ${hmin(L.reduce((a, x) => a + cwMin(x.s), 0))}</span>` : ''}</h3><div class="cww" id="cww">${W.D.map((s, d) => `<div class="cwd${s ? '' : ' free'}" data-day="${d}"><span class="cwd-j">${CW_J[d].slice(0, 3)}${C.wd.includes(d) ? `<small>${ev[3]}</small>` : ''}</span>${s ? `<div class="cwc" data-dc><button class="cwc-b" onclick="cwEdit('${t}',${d})"><span class="em" aria-hidden="true">${cwIc(s)}</span><span class="t"><b>${esc(s.nom)}</b><small>${cwSub(s)}</small></span></button><button class="cwx" onclick="cwDel('${t}',${d})" aria-label="Retirer la séance de ${CW_J[d].toLowerCase()}">${ic('x')}</button><span class="dgh" data-dg="wk:${d}" aria-hidden="true">${CW_GRIP}</span></div>` : `<button class="cwe" onclick="cwDay('${t}',${d})" aria-label="Ajouter une séance le ${CW_J[d].toLowerCase()}">${C.wd.includes(d) ? ev[2] : 'Repos'}<span>${ic('plus')}</span></button>`}</div>`).join('')}</div>`;
  const hard = L.filter(x => (CWT[x.s.ty] || {}).h > 1).map(x => x.d), eve = C.wd.filter(m => hard.includes((m + 6) % 7)), run = hard.filter(d => hard.includes(d + 1));
  if (eve.length) h += `<div class="tip" style="margin-top:8px">${ev[3]} Séance dure la veille ${evThe(ev)} : ${eve.map(m => CW_J[(m + 6) % 7].toLowerCase()).join(', ')}.</div>`; else if (run.length) h += `<div class="mu small" style="margin:8px 2px 0">Deux séances dures de suite : ${CW_J[run[0]].toLowerCase()} et ${CW_J[run[0] + 1].toLowerCase()}.</div>`;
  if (L.length) h += `<div class="cw-end"><div class="row" style="gap:8px;margin-top:13px"><label class="f" style="flex:1;margin:0">Répéter pendant<select class="in" onchange="cwGet('${t}').sem=+this.value;save()">${[...new Set([1, 2, 3, 4, 6, 8, 10, 12, W.sem])].sort((a, b) => a - b).map(k => `<option value="${k}" ${k === W.sem ? 'selected' : ''}>${k} semaine${k > 1 ? 's' : ''}</option>`).join('')}</select></label></div>
    <button class="btn pri w" style="margin-top:13px" onclick="cwNext('${t}')">Continuer</button><div class="row" style="justify-content:center;gap:21px;margin:13px 0">${W.man && L.length > 1 ? `<button class="lnk" onclick="cwAuto('${t}')">Répartir toute seule</button>` : ''}<button class="lnk" onclick="cwClear('${t}')">Vider</button></div></div>`;
  else { const O = Object.keys(S.coach.wk).filter(k => k !== t && cwHas(k) && cwNm(k)).slice(-4).reverse(); if (O.length) h += `<h3 class="sec">Repartir d’une semaine déjà faite</h3>${O.map(k => `<button class="li" onclick="cwCopy('${t}','${k}')"><span class="em">📋</span><span class="t"><b>${esc(cwNm(k))}</b><small>${esc(cwList(S.coach.wk[k]).map(x => x.s.nom).join(', '))}</small></span>${ic('plus')}</button>`).join('')}`; }
  $('#view').innerHTML = h;
}
const CW_GRIP = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><circle cx="7" cy="4" r="1.7"/><circle cx="13" cy="4" r="1.7"/><circle cx="7" cy="10" r="1.7"/><circle cx="13" cy="10" r="1.7"/><circle cx="7" cy="16" r="1.7"/><circle cx="13" cy="16" r="1.7"/></svg>';
function cwDay(t, d) {
  const T = cTpls().slice().reverse(); sheet(`<h2>${d < 0 ? 'Mes séances' : CW_J[d]}</h2>${d < 0 ? '' : `<div class="cwt" style="margin-top:21px">${Object.keys(CWT).map(k => `<button onclick="closeSheet();cwAdd('${t}','${k}',${d})"><span aria-hidden="true">${CWT[k].ic}</span>${CWT[k].n}</button>`).join('')}</div>`}
    ${!T.length && d < 0 ? '<p class="mu small" style="line-height:1.5">Rien pour l’instant. Dans une séance, touche « Garder dans mes séances » : tu pourras la reprendre pour n’importe quel client.</p>' : ''}${T.length ? `${d < 0 ? '' : '<h3 class="sec">Mes séances</h3>'}${T.map(x => `<button class="li" onclick="cwTpl('${t}',${d},'${x.id}')"><span class="em">${(SPORTS[x.sport] || SPORTS.muscu).ic}</span><span class="t"><b>${esc(x.nom)}</b><small>${esc((x.items || []).length ? x.items.map(mvName).slice(0, 4).join(', ') + (x.items.length > 4 ? '…' : '') : sessDesc(x))}</small></span>${ic('plus')}</button>`).join('')}` : ''}`);
}
function cwTpl(t, d, id) { const x = cTpls().find(y => y.id === id); if (!x) return; const W = cwGet(t), s = cwFromTpl(x), L = cwList(W); if (d < 0) { if (L.length > 6) return toast('La semaine est pleine : 7 séances au plus'); W.D[cwSpot(W, s, cwCtx(t))] = s; } else { W.D[d] = s; W.man = 1; } save(); closeSheet(); render(); }
// meilleur jour libre, sans déplacer le reste
function cwSpot(W, s, C) { const L = cwList(W).map(x => [x.s, x.d]); let b = 0, bc = 1e9; for (let d = 0; d < 7; d++) if (!W.D[d]) { const c = cwCost(L.concat([[s, d]]), C); if (c < bc) { bc = c; b = d; } } return b; }
// depuis « Mes clients » : pour qui ?
function cwWho() { const G = cGrps(), L = (CLIST || []).filter(c => CDATA[c.id]), R = (t, i, n, m) => `<button class="li" onclick="cwOpen('${t}')"><span class="em">${i}</span><span class="t"><b>${esc(n)}</b><small>${m}${cwHas(t) ? ' · semaine commencée' : ''}</small></span>${ic('right')}</button>`; sheet(`<h2>Pour qui ?</h2>${G.map(g => R('g:' + g.id, cGIc(g), g.n, nMb(cGM(g).length))).join('')}${L.map(c => R('c:' + c.id, '👤', cName(CDATA[c.id]), cState(c, CDATA[c.id]).t)).join('')}`); }
function cwNext(t) {
  const E = cwList(cwGet(t)).filter(x => !cwN(x.s)); if (E.length) { toast(`La séance de ${CW_J[E[0].d].toLowerCase()} est vide : remplis-la ou retire-la`, 3500); return; }
  if (/^g:/.test(t)) coachSendForm('', { g: t.slice(2), mode: 'mine' }); else coachSendForm(t.slice(2), { mode: 'mine' });
}
// dans la fenêtre d’envoi : le résumé de la semaine
function cwRecap(t, pl) {
  return `<div class="card">${pl.seances.map(s => cSeanceHtml(s, pl)).join('')}</div><button class="btn w" onclick="cCap();cwOpen('${t}')">Modifier la semaine</button><label class="f">Nom du programme<input class="in" id="csNm" maxlength="60" value="${esc(cwGet(t).nom)}" placeholder="${esc(pl.nom)}"></label>
    <div class="mu small" style="line-height:1.5">Sur ${pl.sem} semaine${pl.sem > 1 ? 's' : ''}. ${pl.seances.some(s => (s.items || []).some(it => it.sets.some(z => z.kg))) ? 'Les charges écrites sont affichées telles quelles ; ailleurs, l’appli en propose une.' : 'Sans charge écrite, l’appli en propose une à son niveau et la fait monter.'}</div><div id="csHit">${cHits(pl)}</div>`;
}

// ---------- l’éditeur de séance : la liste en haut, les exercices à glisser en bas ----------
let CE = null;
const CE_F = [['sug', 'Suggérés'], ['jam', 'Jambes', ['quadris', 'mollets', 'adducteurs', 'abducteurs']], ['fes', 'Fessiers, ischios', ['fessiers', 'ischios']], ['dos', 'Dos', ['dorsaux', 'milieudos', 'trapezes', 'lombaires']], ['pec', 'Pectoraux', ['pecs']], ['epa', 'Épaules', ['epaules']], ['bra', 'Bras', ['biceps', 'triceps', 'avantbras']], ['abd', 'Abdos', ['abdos', 'obliques']], ['mob', 'Mobilité'], ['moi', 'Créés par moi']];
const ceS = () => cwGet(CE.t).D[CE.d], ceL = () => { const s = ceS(); return s.blocks || s.items; };
let ceT = 0; const ceSave = () => { clearTimeout(ceT); ceT = setTimeout(save, 500); };
function cwEdit(t, d) { if (!cwGet(t).D[d]) return; CE = { t, d, op: -1, q: '', f: ceF0(cwGet(t).D[d]), C: cwCtx(t) }; let e = $('#ced'); if (!e) { e = document.createElement('div'); e.id = 'ced'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Composer la séance'); document.body.appendChild(e); } document.body.style.overflow = 'hidden'; ceDraw(); ceView(); }
const ceF0 = s => (s.ty === 'mob' ? 'mob' : 'sug');
function ceClose() { const e = $('#ced'); if (e) e.remove(); if (CE) { clearTimeout(ceT); save(); } CE = null; document.body.style.overflow = ''; render(); }
// clavier ouvert : l’éditeur garde la hauteur visible, les exercices restent au-dessus des touches
function ceView() { if (!CE) return; const e = $('#ced'), v = window.visualViewport; if (e && v) { e.style.height = v.height + 'px'; e.style.top = v.offsetTop + 'px'; e.classList.toggle('kb', window.innerHeight - v.height > 120); } }
if (typeof window !== 'undefined' && window.visualViewport) { visualViewport.addEventListener('resize', ceView); visualViewport.addEventListener('scroll', ceView); }
function ceDraw() {
  const s = ceS(), C = CE.C, M = cwMods(s.ty, C), W = cwGet(CE.t);
  $('#ced').innerHTML = `<div class="ce-m"><div class="ce-h"><div class="row" style="gap:8px"><input class="in" id="ceN" maxlength="60" value="${esc(s.nom)}" aria-label="Nom de la séance" oninput="ceS().nom=this.value;ceSave()"><button class="btn pri" onclick="ceClose()">Terminé</button></div>
    <div class="ce-o"><select class="in" aria-label="Jour" onchange="ceDay(+this.value)">${CW_J.map((j, i) => `<option value="${i}" ${i === CE.d ? 'selected' : ''}>${j}${W.D[i] && i !== CE.d ? ' (échanger)' : ''}</option>`).join('')}</select><select class="in" aria-label="Modèle de séance" onchange="ceMod(this)"><option value="">Modèle…</option>${M.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select>${s.ty === 'aero' ? `<select class="in" aria-label="Activité" onchange="ceS().sport=this.value;ceSave()">${[...new Set([...CW_AERO, s.sport])].map(k => `<option value="${k}" ${k === s.sport ? 'selected' : ''}>${esc(SPORTS[k].nom)}</option>`).join('')}</select>` : ''}<span class="mu small" id="ceD"></span></div></div>
    <div class="ce-s" id="ceS"><div id="ceL"></div><div class="row ce-e"><button class="lnk" onclick="ceTpl()">Garder dans mes séances</button></div></div></div>
    <div class="ce-d" id="ceK">${s.blocks ? '' : `<div class="row" style="gap:8px"><input class="in" type="search" id="ceQ" placeholder="Chercher un exercice" aria-label="Chercher un exercice" oninput="CE.q=this.value;ceStrip()"></div><div class="ce-f" id="ceF" role="group" aria-label="Filtrer par muscle"></div>`}<div class="ce-x" id="ceX"></div></div>`;
  ceList(); ceStrip();
}
function ceDay(d) { cwMove(CE.t, CE.d, d); CE.d = d; ceDraw(); }
async function ceMod(e) { const s = ceS(), k = e.value; e.value = ''; if (!k) return; if (cwN(s) && s.dirty && !(await ask('Remplacer le contenu par ce modèle ?', { ok: 'Remplacer' }))) return; const n = cwMake(s.ty, k, CE.C); if (s.ty === 'aero') n.sport = s.sport; cwGet(CE.t).D[CE.d] = n; CE.op = -1; ceSave(); ceDraw(); }
function ceTpl() { const s = ceS(); if (!cwN(s)) return toast('Séance vide'); S.templates.push({ id: uid(), sport: s.sport, nom: s.nom || 'Séance', co: 1, ...(s.blocks ? { items: null, blocks: s.blocks.map(b => ({ t: b.t, d: cwBTxt(b) })) } : { items: s.items.map(it => ({ ...JSON.parse(JSON.stringify(it)), n: mvName(it) })) }) }); save(); toast('💾 Gardée dans « Mes séances »'); }
const ceStep = (lab, v, a, w) => `<div class="ce-st"><span>${lab}</span><div class="stepper"><button onclick="${a}-1)" aria-label="${lab} : moins">−</button><span${w ? ` class="mu"` : ''}>${v}</span><button onclick="${a}1)" aria-label="${lab} : plus">+</button></div></div>`;
const ceSame = (it, k) => { const V = it.sets.map(z => z[k] ?? ''); return V.every(x => x === V[0]) ? V[0] : null; };
function ceTxt(it) { const tm = it.sets[0].sec != null, k = tm ? 'sec' : 'reps', v = ceSame(it, k), kg = ceSame(it, 'kg'); return `${v != null ? `${it.sets.length} × ${v}` : it.sets.map(z => z[k]).join('-')}${tm ? ' s' : ''}${+kg ? ` à ${nFr(+kg)} kg` : kg == null ? ' · ' + it.sets.map(z => (+z.kg ? nFr(+z.kg) : '–')).join('-') + ' kg' : ''} · repos ${it.rest ? restTxt(it.rest) : 'aucun'}`; }
const ceMove = (i, n) => `<div class="ce-a"><button class="btn sm" ${i ? '' : 'disabled'} onclick="ceMv(${i},${i - 1})">Monter</button><button class="btn sm" ${i < n - 1 ? '' : 'disabled'} onclick="ceMv(${i},${i + 1})">Descendre</button><button class="btn sm dan" onclick="ceRm(${i})">Retirer</button></div>`;
function ceItem(it, i, L) {
  const m = mvById(it.mv), tm = it.sets[0].sec != null, k = tm ? 'sec' : 'reps', v = ceSame(it, k), kg = ceSame(it, 'kg'), op = CE.op === i, no = m && !cwOk(m, CE.C);
  return `<div class="cei${it.ss && i < L.length - 1 ? ' lk' : ''}${op ? ' op' : ''}" data-dc><div class="cei-h"><span class="dgh" data-dg="it:${i}" aria-hidden="true">${CW_GRIP}</span><button class="cei-b" aria-expanded="${op}" onclick="ceOpen(${i})">${mvImg(it.mv, 'thumb')}<span class="t"><b>${esc(mvName(it))}</b><small>${ceTxt(it)}</small>${cwPain(it.mv, CE.C) ? '<small class="hc" style="--hc:#fb7185">🤕 Zone douloureuse</small>' : ''}${no ? '<small class="hc" style="--hc:#f59e0b">🧰 Matériel manquant</small>' : ''}</span></button></div>${op ? `<div class="cei-o">
    <div class="ce-sts">${ceStep('Séries', it.sets.length, `ceSet(${i},'n',`)}${ceStep(tm ? 'Durée' : repSide(it.mv) ? 'Rép. par côté' : 'Répétitions', v != null ? v + (tm ? ' s' : '') : 'variées', `ceSet(${i},'${k}',`)}${ceStep('Charge', +kg ? nFr(+kg) + ' kg' : kg == null ? 'variée' : 'au choix', `ceSet(${i},'kg',`, !+kg)}${ceStep('Repos', it.rest ? restTxt(it.rest) : 'aucun', `ceSet(${i},'rest',`)}</div>
    ${i < L.length - 1 ? `<label class="row tgl"><span style="flex:1" class="small">Enchaîner avec le suivant, sans repos</span><input type="checkbox" ${it.ss ? 'checked' : ''} onchange="ceL()[${i}].ss=this.checked;ceTch();ceList()"></label>` : ''}
    <details class="fin-more" ${OPEN.cef ? 'open' : ''} ontoggle="OPEN.cef=this.open"><summary>Réglages fins</summary><label class="row tgl"><span style="flex:1" class="small">Compter en secondes</span><input type="checkbox" ${tm ? 'checked' : ''} onchange="ceUnit(${i},this.checked)"></label><div class="grid2"><label class="f">Marge en fin de série<select class="in" onchange="ceFin(${i},'rir',this.value)"><option value="">Libre</option>${[0, 1, 2, 3, 4].map(n => `<option value="${n}" ${it.rir === n ? 'selected' : ''}>${n ? `${n} répétition${n > 1 ? 's' : ''}` : 'Aucune'}</option>`).join('')}</select></label><label class="f">Tempo<select class="in" onchange="ceFin(${i},'tempo',this.value)"><option value="">Libre</option>${[...new Set(['3-1-1-0', '4-0-1-0', '2-0-2-0', '5-0-1-0', it.tempo].filter(Boolean))].map(x => `<option ${it.tempo === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><button class="btn sm w" onclick="openMv('${it.mv}',1)">Voir l’exercice</button></details>
    ${ceMove(i, L.length)}</div>` : ''}</div>`;
}
function ceBlock(b, i, L) {
  const op = CE.op === i; return `<div class="cei${op ? ' op' : ''}" data-dc><div class="cei-h"><span class="dgh" data-dg="it:${i}" aria-hidden="true">${CW_GRIP}</span><button class="cei-b" aria-expanded="${op}" onclick="ceOpen(${i})"><span class="em" aria-hidden="true">${(CW_B[b.k] || ['📝'])[0]}</span><span class="t"><b>${esc(b.t)}</b><small>${esc(cwBTxt(b).replace(/^./, x => x.toUpperCase()))}</small></span></button></div>${op ? `<div class="cei-o">
    ${b.k === 'txt' ? `<label class="f">Étape<input class="in" maxlength="60" value="${esc(b.t)}" oninput="ceL()[${i}].t=this.value;ceTch()"></label><label class="f">Consigne<textarea class="in" rows="3" maxlength="300" oninput="ceL()[${i}].d=this.value;ceTch()">${esc(b.d)}</textarea></label>`
    : `${b.n ? ceStep('Répétitions', b.n, `ceSet(${i},'bn',`) + ceStep('Effort', cwE(b), `ceSet(${i},'e',`) + ceStep('Récupération', restTxt(b.r), `ceSet(${i},'r',`) + `<div class="chips" style="margin:8px 0">${[['s', 'En temps'], ['m', 'En mètres']].map(([u, l]) => `<button class="chip ${b.u === u ? 'on' : ''}" aria-pressed="${b.u === u}" onclick="ceU(${i},'${u}')">${l}</button>`).join('')}</div>` : ceStep('Durée', b.m + ' min', `ceSet(${i},'m',`)}
      <div class="chips" role="group" aria-label="Intensité" style="flex-wrap:wrap;margin:8px 0">${CW_IS.map((l, k) => `<button class="chip ${b.i === k ? 'on' : ''}" aria-pressed="${b.i === k}" onclick="ceL()[${i}].i=${k};ceTch();ceList()">${l}</button>`).join('')}</div><input class="in" maxlength="150" value="${esc(b.x || '')}" placeholder="Consigne en plus (facultatif)" aria-label="Consigne en plus" oninput="ceL()[${i}].x=this.value;ceTch()">`}
    ${ceMove(i, L.length)}</div>` : ''}</div>`;
}
function ceTch() { ceS().dirty = 1; ceSave(); }
function ceList() {
  const s = ceS(), L = ceL(), m = cwMin(s); $('#ceL').innerHTML = L.length ? L.map(s.blocks ? ceBlock : ceItem).join('') : `<div class="ce-0">${s.blocks ? 'Glisse une étape ici, ou touche-la.' : 'Glisse un exercice ici, ou touche-le.'}</div>`; $('#ceD').textContent = L.length ? `≈ ${m} min` : '';
}
function ceOpen(i) { CE.op = CE.op === i ? -1 : i; ceList(); if (CE.op >= 0) { const e = $$('#ceL .cei')[i]; if (e) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
function ceSet(i, k, d) {
  const x = ceL()[i], st = (v, s, a, b) => clamp(d > 0 ? Math.floor(v / s + 1e-9) * s + s : Math.ceil(v / s - 1e-9) * s - s, a, b);
  if (k === 'n') { if (d > 0 && x.sets.length < 12) x.sets.push({ ...x.sets.at(-1) }); else if (d < 0 && x.sets.length > 1) x.sets.pop(); }
  else if (k === 'reps') x.sets.forEach(z => { z.reps = clamp((+z.reps || 0) + d, 1, 100); }); else if (k === 'sec') x.sets.forEach(z => { z.sec = st(+z.sec || 0, 5, 5, 600); });
  else if (k === 'kg') x.sets.forEach(z => { const v = +z.kg || 0, s = loadStep(x.mv, v) || 2.5; z.kg = Math.round(clamp(v ? v + d * s : d > 0 ? loadStep(x.mv, 0) * (loadStep(x.mv, 0) >= 2.5 ? 4 : 2) : 0, 0, 500) * 100) / 100 || ''; });
  else if (k === 'rest') x.rest = st(x.rest, 15, 0, 600); else if (k === 'm') x.m = st(x.m, x.m + (d > 0 ? 1 : 0) > 20 ? 5 : 1, 1, 300); else if (k === 'bn') x.n = clamp(x.n + d, 2, 40); else if (k === 'r') x.r = st(x.r, x.r + (d > 0 ? 1 : 0) > 120 ? 30 : 15, 15, 900);
  else if (k === 'e') x.e = x.u === 'm' ? st(x.e, x.e + (d > 0 ? 1 : 0) > 400 ? 200 : 50, 50, 5000) : st(x.e, x.e + (d > 0 ? 1 : 0) > 120 ? 30 : x.e + (d > 0 ? 1 : 0) > 60 ? 15 : 5, 5, 1800);
  haptic(4); ceTch(); ceList();
}
function ceU(i, u) { const b = ceL()[i]; if (b.u !== u) { b.u = u; b.e = u === 'm' ? 200 : 60; ceTch(); ceList(); } }
function ceUnit(i, on) { const it = ceL()[i]; it.sets = it.sets.map(z => ({ ...(on ? { sec: 30 } : { reps: 10 }), kg: z.kg || '' })); ceTch(); ceList(); }
function ceFin(i, k, v) { const it = ceL()[i]; if (v === '') delete it[k]; else it[k] = k === 'rir' ? +v : v; ceTch(); }
// déplacer, retirer : un enchaînement ne se casse pas en silence
function ceCut(L, i) { const it = L[i], p = L[i - 1]; if (p && p.ss && !it.ss) delete p.ss; delete it.ss; L.splice(i, 1); return it; }
function ceMv(i, to) { const L = ceL(); if (to < 0 || to >= L.length || to === i) return; const it = ceCut(L, i); L.splice(to, 0, it); if (L[to - 1] && L[to - 1].ss && L[to + 1]) it.ss = true; CE.op = CE.op === i ? to : -1; haptic(8); ceTch(); ceList(); }
function ceRm(i) { const L = ceL(), bak = JSON.stringify(L), k = ceS().blocks ? 'blocks' : 'items', c = CE; ceCut(L, i); CE.op = -1; ceTch(); ceList(); toastAction('Retiré', 'Annuler', () => { if (CE === c) { ceS()[k] = JSON.parse(bak); ceTch(); ceList(); } }); }
function cePut(kind, v, at) {
  const L = ceL(); if (L.length >= (kind === 'bk' ? 12 : 20)) return toast(kind === 'bk' ? '12 étapes au plus' : '20 exercices au plus'); const x = kind === 'bk' ? (v === 'txt' ? { k: 'txt', t: 'Étape', d: '' } : cwBlk(v)) : cwItem(v, ceS().ty === 'renfo' ? 'A' : ''), end = kind === 'bk' && v !== 'cal' && L.length && L.at(-1).k === 'cal' ? L.length - 1 : L.length, i = at == null ? end : at;
  if (L[i - 1] && L[i - 1].ss && L[i] && x.sets) x.ss = true; L.splice(i, 0, x); CE.op = v === 'txt' ? i : -1; haptic(10); ceTch(); ceList(); const e = $$('#ceL .cei')[i]; if (e) { e.classList.add('new'); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
// ---------- la réserve d’exercices ----------
function cePool() {
  const s = ceS(), C = CE.C, rk = m => (/^u_/.test(m.id) ? 0 : ESSENTIELS.includes(m.id) ? 1 : m.ext ? 3 : 2), base = LIB.filter(m => !m.reh && (SPORTS[m.s] || {}).kind !== 'cardio' && (m.pk || m.s === 'mobilite'));
  if (CE.q.trim()) return libSearch(CE.q.trim(), base).slice(0, 60); let P;
  if (CE.f === 'moi') P = LIB.filter(m => /^u_/.test(m.id)); else if (CE.f === 'mob') P = base.filter(m => m.s === 'mobilite');
  else if (CE.f === 'sug') { const ids = s.ty === 'renfo' ? [...(C.sp ? SPEC[C.sp].seances.flatMap(x => x.slots.map(sl => sl.v[Math.min(sl.v.length, C.lvl) - 1].mv)) : []), ...Object.values(CW_L).flat(), ...ESSENTIELS] : [...ESSENTIELS, ...Object.values(PB_SLOTS).map(l => l[0])]; return [...new Set(ids)].map(mvById).filter(m => m && cwOk(m, C) && !cwPain(m.id, C)).slice(0, 60); }
  else { const K = CE_F.find(f => f[0] === CE.f)[2]; P = base.filter(m => m.s !== 'mobilite' && K.includes((m.pk || [])[0])); }
  return P.filter(m => cwOk(m, C)).sort((a, b) => rk(a) - rk(b)).slice(0, 60);
}
function ceStrip() {
  const s = ceS(), X = $('#ceX'), F = $('#ceF'); if (F) F.innerHTML = CE.q.trim() ? '' : CE_F.filter(f => f[0] !== 'moi' || LIB.some(m => /^u_/.test(m.id))).map(([k, l]) => `<button class="chip ${CE.f === k ? 'on' : ''}" aria-pressed="${CE.f === k}" onclick="CE.f='${k}';ceStrip()">${l}</button>`).join('');
  X.innerHTML = s.blocks ? [...Object.keys(CW_B).filter(k => s.ty === 'jeu' ? !['cote', 'mar'].includes(k) : !['tec', 'jeu'].includes(k)), 'txt'].map(k => { const [i, n] = CW_B[k] || ['📝', 'Étape libre']; return `<button class="cex bk" data-dg="bk:${k}" onclick="cePut('bk','${k}')"><span class="em" aria-hidden="true">${i}</span><b>${n}</b></button>`; }).join('')
    : cePool().map(m => `<button class="cex" data-dg="mv:${m.id}" onclick="cePut('mv','${m.id}')">${mvImg(m.id, 'thumb') || '<span class="mvimg thumb em" aria-hidden="true">🏋️</span>'}<b>${esc(m.n)}</b></button>`).join('') + `<button class="cex" onclick="myExoForm(null,CE.q,0)"><span class="em" aria-hidden="true">✍️</span><b>Créer un exercice</b></button>`; X.scrollLeft = 0; X.scrollTop = 0;
}

// ---------- glisser-déposer : le même geste pour la semaine et la séance (doigt ou souris) ----------
// data-dg = « wk:jour » (séance), « ty:type », « it:rang » (dans la liste), « mv:exercice », « bk:étape ». Depuis la réserve, le geste vers le haut déplace, le geste horizontal fait défiler.
let DG = null, DG_END = 0; const ceSide = () => { const e = $('#ced'); return !!e && getComputedStyle(e).flexDirection === 'row'; }; // grand écran : la réserve est à droite, le geste vers la gauche déplace
function dgDown(e) {
  const h = e.target.closest && e.target.closest('[data-dg]'); if (!h || e.button > 0 || DG || document.getElementById('sheetBg') && !h.closest('#sheetBg')) return; const [k, v] = h.dataset.dg.split(':');
  DG = { k, v, id: e.pointerId, src: h.closest('[data-dc]') || h, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, touch: e.pointerType !== 'mouse', grip: k === 'wk' || k === 'it', on: 0 };
}
function dgMove(e) {
  const D = DG; if (!D || e.pointerId !== D.id) return; D.cx = e.clientX; D.cy = e.clientY; const dx = D.cx - D.x, dy = D.cy - D.y;
  if (!D.on) { if (Math.hypot(dx, dy) < (D.grip ? 4 : 8)) return; const side = ceSide(); if (D.touch && !D.grip && (side && D.k !== 'ty' ? Math.abs(dy) > Math.abs(dx) : Math.abs(dx) > Math.abs(dy))) { DG = null; return; } dgStart(); }
  e.preventDefault(); dgPos();
}
function dgStart() {
  const D = DG, r = D.src.getBoundingClientRect(), g = D.src.cloneNode(true); D.on = 1; D.ox = D.x - r.left; D.oy = D.y - r.top; g.className += ' dg-g'; g.removeAttribute('data-dg'); g.setAttribute('aria-hidden', 'true'); g.style.width = r.width + 'px'; g.style.height = Math.min(r.height, 84) + 'px'; D.oy = Math.min(D.oy, 60); document.body.appendChild(g); D.g = g; D.src.classList.add('dg-src'); document.body.classList.add('dg-on'); haptic(15); D.raf = requestAnimationFrame(dgScroll);
}
function dgPos() {
  const D = DG; D.g.style.transform = `translate(${D.cx - D.ox}px,${D.cy - D.oy}px) scale(1.03)`;
  if (D.k === 'wk' || D.k === 'ty') { const el = document.elementFromPoint(D.cx, D.cy), day = el && el.closest && el.closest('[data-day]'), d = day ? +day.dataset.day : null; if (d !== D.to) { $$('.dg-over').forEach(x => x.classList.remove('dg-over')); if (day) { day.classList.add('dg-over'); haptic(4); } D.to = d; } return; }
  const box = $('#ceL'), dk = $('#ceK').getBoundingClientRect(), R = [...box.querySelectorAll('.cei')].filter(x => x !== D.src); let to = R.findIndex(x => { const r = x.getBoundingClientRect(); return D.cy < r.top + r.height / 2; }); if (to < 0) to = R.length; if (ceSide() ? D.cx > dk.left : D.cy > dk.top) to = null;
  if (to === D.to) return; D.to = to; let p = $('.ce-ins'); if (to == null) { if (p) p.remove(); return; } if (!p) { p = document.createElement('div'); p.className = 'ce-ins'; } const z = box.querySelector('.ce-0'); if (z) z.hidden = true; box.insertBefore(p, R[to] || null); haptic(4);
}
// près d’un bord, la page défile toute seule
function dgScroll() {
  const D = DG; if (!D || !D.on) return; const c = $('#ced') ? $('#ceS') : null, top = c ? c.getBoundingClientRect().top : 80, bot = c ? c.getBoundingClientRect().bottom : window.innerHeight - 110, v = D.cy < top + 50 ? -9 : D.cy > bot - 40 && D.cy < bot + 20 ? 9 : 0; if (v) { if (c) c.scrollTop += v; else window.scrollBy(0, v); dgPos(); } D.raf = requestAnimationFrame(dgScroll);
}
function dgStop() { const D = DG; DG = null; if (!D || !D.on) return D; cancelAnimationFrame(D.raf); if (D.to == null && D.src.isConnected && !reduced()) { const r = D.src.getBoundingClientRect(), a = mvAnim(D.g, [{ transform: D.g.style.transform }, { transform: `translate(${r.left}px,${r.top}px)` }], 200, { easing: MV_S, fill: 'forwards' }); if (a) setTimeout(() => D.g.remove(), 200); else D.g.remove(); } else D.g.remove(); D.src.classList.remove('dg-src'); document.body.classList.remove('dg-on'); $$('.dg-over').forEach(x => x.classList.remove('dg-over')); const p = $('.ce-ins'), z = $('.ce-0'); if (p) p.remove(); if (z) z.hidden = false; DG_END = Date.now(); return D; }
function dgUp(e) {
  if (!DG || e.pointerId !== DG.id) return; const D = dgStop(); if (!D.on || D.to == null) return;
  if (D.k === 'wk') cwMove(route.w, +D.v, D.to); else if (D.k === 'ty') { if (cwGet(route.w).D[D.to]) toast('Ce jour a déjà une séance : glisse sur un jour libre', 3000); else cwAdd(route.w, D.v, D.to); } else if (D.k === 'it') ceMv(+D.v, D.to); else cePut(D.k, D.v, D.to);
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('pointerdown', dgDown, { passive: true }); document.addEventListener('pointermove', dgMove, { passive: false }); document.addEventListener('pointerup', dgUp); document.addEventListener('pointercancel', e => { if (DG && e.pointerId === DG.id) dgStop(); });
  document.addEventListener('touchmove', e => { if (DG && DG.on) e.preventDefault(); }, { passive: false }); document.addEventListener('click', e => { if (Date.now() - DG_END < 250) { e.preventDefault(); e.stopPropagation(); } }, true); document.addEventListener('contextmenu', e => { if (DG) e.preventDefault(); });
}
