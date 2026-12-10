/* v11.0 — Créateur de programme par questions (sportif de tout niveau)
   10 questions → programme périodisé : organisation, temps par séance, priorités, exercices gardés / évités, gênes,
   maxis connus, autre sport (placement des jours), durée et style de progression. Aperçu modifiable avant lancement.
   Repères : 10–20 séries dures par muscle et par semaine pour un pratiquant entraîné (Schoenfeld 2017, Baz-Valle 2022),
   fréquence 2×/semaine par muscle (Schoenfeld 2016), périodisation par blocs avec semaine allégée (Williams 2017). */

// ---------- emplacements d’exercices : du meilleur choix au plus simple (filtrés par le matériel) ----------
const PB_SLOTS = {
  squat: ['squat', 'squatfront', 'hacksquat', 'beltsquat', 'squath', 'goblet', 'presse', 'squatchaise', 'xfrontsquatswithtwokett'],
  squat2: ['squatfront', 'hacksquat', 'presse', 'goblet', 'squath', 'splitsquat', 'bulgareh', 'bulgare', 'fentes', 'xfrontsquatswithtwokett'],
  legs2: ['presse', 'bulgareh', 'splitsquat', 'fentesmarchees', 'fentes', 'stepup', 'bulgare', 'goblet', 'xlungepassthrough'],
  hinge: ['sdt', 'sdthex', 'sdtsumo', 'sdtr', 'sdtrh', 'hipthrust', 'swing', 'pont', 'xkettlebelldeadclean'],
  hinge2: ['sdtr', 'sdtrh', 'goodmorning', 'sdt1j', 'hipthrust', 'pont'],
  glute: ['hipthrust', 'hipthrustm', 'pontbarre', 'hipthrust1', 'glutepont1', 'pont', 'swing'],
  ham: ['legcurl', 'legcurlassis', 'nordic', 'xballlegcurl', 'sdtrh', 'pont', 'swing'],
  legext: ['legext', 'legext1'],
  calf: ['mollets', 'molletsassis', 'molletspresse', 'molletexc'],
  push: ['dc', 'dch', 'dcmachine', 'pompeleste', 'pompe', 'pompemur', 'xonearmkettlebellfloorp'],
  push2: ['dcincl', 'dih', 'xinclinecablechestpress', 'pompedecl', 'pompe', 'xalternatingfloorpress'],
  fly: ['ecarte', 'pecdeck', 'crossbas', 'ecarteh', 'pompearch', 'pompe'],
  pushv: ['dm', 'dmh', 'dmassis', 'dmmachine', 'landmine', 'xtwoarmkettlebellmilita', 'xonearmkettlebellmilita', 'pikepush'],
  pull: ['tractions', 'tracleste', 'tirage', 'tracassist', 'tracmachine', 'tirageserre', 'rowinv', 'xonearmkettlebellrow'],
  pull2: ['tirageserre', 'tirage', 'tiragesup', 'pullopoulie', 'tracsup', 'pullover', 'tracneutre', 'xalternatingkettlebellr'],
  row: ['rowb', 'pendlay', 'rowT', 'tirhoriz', 'row2h', 'rowh', 'rowinv', 'xtwoarmkettlebellrow', 'xonearmkettlebellrow', 'superman'],
  row2: ['rowh', 'tirhoriz', 'sealrow', 'rowmachine', 'rowappui', 'row2h', 'rowinv', 'xalternatingrenegaderow', 'xonearmkettlebellrow', 'superman'],
  shoulder: ['elev', 'elevpoulie', 'elev1bras', 'luraise', 'xkettlebellsumohighpull', 'pikepush'],
  rear: ['facepull', 'oiseau', 'oiseaupoulie', 'oiseaumachine', 'bandpa', 'ytw', 'xkettlebellhalo', 'superman'],
  biceps: ['curlincl', 'curl', 'curlbarre', 'curlez', 'curlpoulie', 'marteau'],
  biceps2: ['marteau', 'curlpupitre', 'curlpoulie', 'curlconc', 'curl'],
  tri: ['triceps', 'extcorde', 'barrefront', 'exth', 'dips', 'dipsbanc', 'pompediam', 'dipschaise', 'xkettlebelloverheadtric'],
  tri2: ['exth', 'extcorde', 'dcserre', 'dips', 'kickbackh', 'dipschaise', 'pompediam', 'xkettlebelloverheadtric'],
  dips: ['dips', 'dipsmachine', 'dipschaise', 'dipsbanc', 'pompediam'],
  core: ['gainage', 'roue', 'relevesusp', 'crunchpoulie', 'deadbug', 'releve', 'pallof', 'gainlat', 'kbwindmill'],
  trap: ['shrugh', 'shrugb', 'ytw', 'tracscap', 'xkettlebellsumohighpull']
};
// gênes : exercices retirés d’office (en plus du filtre santé du profil)
const PB_INJ = {
  genou: ['Genou', ['fentes', 'fentesmarchees', 'bulgare', 'bulgareh', 'splitsquat', 'stepup', 'pistol', 'legext', 'legext1', 'squatbox', 'fenteesc', 'cavalier', 'sissy']],
  epaule: ['Épaule', ['dm', 'dmassis', 'pushpress', 'dips', 'dipsbanc', 'dipstri', 'pikepush', 'hspu', 'pulldownbt', 'rowmenton', 'arnold', 'muscleup', 'traclarge', 'xbarbellguillotinebench', 'barrefront']],
  dos: ['Bas du dos', ['sdt', 'sdtsumo', 'goodmorning', 'rowb', 'pendlay', 'rowT', 'sdtjt', 'rackpull', 'squatfront', 'swing']],
  coude: ['Coude', ['barrefront', 'dips', 'dipsbanc', 'exth', 'xjmpress', 'curlbarre', 'dcserre', 'pompediam']],
  poignet: ['Poignet', ['pompe', 'pompeleste', 'pompediam', 'pompearch', 'barrefront', 'curlbarre', 'squatfront', 'dips', 'dipsbanc']],
  hanche: ['Hanche', ['sdtsumo', 'fentes', 'fentesmarchees', 'bulgare', 'bulgareh', 'goodmorning', 'adducteurs']],
  cheville: ['Cheville', ['pogo', 'molletexc', 'fentesmarchees', 'stepup', 'pistol']]
};
// séances types : [emplacement, rôle] — M principal lourd, S secondaire, A isolation, C gainage
const PB_TPL = {
  fbA: ['Corps entier A', [['squat', 'M'], ['push', 'M'], ['row', 'S'], ['hinge2', 'S'], ['shoulder', 'A'], ['biceps', 'A'], ['core', 'C']]],
  fbB: ['Corps entier B', [['hinge', 'M'], ['pushv', 'M'], ['pull', 'S'], ['legs2', 'S'], ['tri', 'A'], ['rear', 'A'], ['calf', 'A']]],
  fbC: ['Corps entier C', [['squat2', 'M'], ['push2', 'M'], ['pull2', 'S'], ['glute', 'S'], ['fly', 'A'], ['biceps2', 'A'], ['core', 'C']]],
  lowA: ['Bas du corps A', [['squat', 'M'], ['hinge2', 'S'], ['legs2', 'S'], ['ham', 'A'], ['calf', 'A'], ['core', 'C']]],
  upA: ['Haut du corps A', [['push', 'M'], ['pull', 'M'], ['row', 'S'], ['pushv', 'S'], ['shoulder', 'A'], ['biceps', 'A'], ['tri', 'A']]],
  lowB: ['Bas du corps B', [['hinge', 'M'], ['squat2', 'S'], ['glute', 'S'], ['ham', 'A'], ['calf', 'A'], ['legext', 'A'], ['core', 'C']]],
  upB: ['Haut du corps B', [['pushv', 'M'], ['row', 'M'], ['push2', 'S'], ['pull2', 'S'], ['rear', 'A'], ['tri2', 'A'], ['biceps2', 'A']]],
  push: ['Pousser (pecs, épaules, triceps)', [['push', 'M'], ['pushv', 'S'], ['push2', 'S'], ['shoulder', 'A'], ['fly', 'A'], ['tri', 'A'], ['tri2', 'A']]],
  pull: ['Tirer (dos, biceps)', [['pull', 'M'], ['row', 'S'], ['row2', 'S'], ['rear', 'A'], ['biceps', 'A'], ['biceps2', 'A'], ['trap', 'A']]],
  legs: ['Jambes', [['squat', 'M'], ['hinge2', 'S'], ['legs2', 'S'], ['ham', 'A'], ['glute', 'A'], ['calf', 'A'], ['core', 'C']]],
  chest: ['Pectoraux', [['push', 'M'], ['push2', 'S'], ['fly', 'A'], ['dips', 'A'], ['tri', 'A']]],
  back: ['Dos', [['pull', 'M'], ['row', 'M'], ['pull2', 'S'], ['row2', 'S'], ['rear', 'A'], ['trap', 'A']]],
  legsB: ['Jambes', [['squat', 'M'], ['hinge2', 'S'], ['legs2', 'S'], ['ham', 'A'], ['calf', 'A'], ['glute', 'A']]],
  delts: ['Épaules', [['pushv', 'M'], ['shoulder', 'A'], ['rear', 'A'], ['trap', 'A'], ['core', 'C']]],
  arms: ['Bras', [['biceps', 'A'], ['tri', 'A'], ['biceps2', 'A'], ['tri2', 'A'], ['dips', 'A']]]
};
const PB_SPLIT = {
  fb: ['Corps entier', n => ['fbA', 'fbB', 'fbC', 'fbA', 'fbB', 'fbC'].slice(0, n)],
  ul: ['Haut / bas du corps', n => n === 2 ? ['upA', 'lowA'] : n === 3 ? ['upA', 'lowA', 'fbC'] : ['lowA', 'upA', 'lowB', 'upB', 'lowA', 'upA'].slice(0, n)],
  ppl: ['Pousser / tirer / jambes', n => n <= 3 ? ['push', 'pull', 'legs'].slice(0, n) : n === 4 ? ['push', 'pull', 'legs', 'upA'] : n === 5 ? ['push', 'pull', 'legs', 'upA', 'lowB'] : ['push', 'pull', 'legs', 'push', 'pull', 'legs']],
  bro: ['Un groupe musculaire par séance', n => ['chest', 'back', 'legsB', 'delts', 'arms', 'legs'].slice(0, n)]
};
const pbAuto = (n, lvl) => n <= 3 ? 'fb' : n === 4 ? 'ul' : lvl <= 1 ? 'ul' : 'ppl';
// priorités : emplacements renforcés
const PB_PRIO = { dos: ['Dos', ['pull2', 'row2']], pecs: ['Pectoraux', ['push2', 'fly']], epaules: ['Épaules', ['shoulder', 'rear']], bras: ['Bras', ['biceps2', 'tri2']], quadris: ['Quadriceps', ['legs2', 'squat2']],
  fessiers: ['Fessiers', ['glute', 'hinge2']], ischios: ['Ischios', ['ham', 'hinge2']], mollets: ['Mollets', ['calf']], abdos: ['Abdos', ['core']] };
// groupes affichés pour le volume hebdomadaire (muscle principal = 1 série, secondaire = ½)
const VOLG = [['Dos', ['dorsaux', 'milieudos'], 1], ['Pectoraux', ['pecs'], 1], ['Épaules', ['epaules'], 1], ['Quadriceps', ['quadris'], 1], ['Ischios / fessiers', ['ischios', 'fessiers'], 1],
  ['Biceps', ['biceps'], 0], ['Triceps', ['triceps'], 0], ['Mollets', ['mollets'], 0], ['Abdos', ['abdos'], 0]];
const volRange = (lvl, big) => big ? (lvl <= 1 ? [6, 12] : lvl === 2 ? [8, 16] : [10, 20]) : (lvl <= 1 ? [3, 9] : [6, 14]);
const PB_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

// ---------- durée réaliste : séries + repos + échauffement (≈ 8 min) + changement d’exercice (≈ 1 min) ----------
function realDur(items) { const it = (items || []).filter(Boolean); return it.length ? estDur(it) + 8 + it.length : 0; }

// ---------- choix d’un exercice pour un emplacement ----------
function pbPick(slotK, A, used, alt) {
  const avoid = new Set([...(A.avoid || []), ...(A.inj || []).flatMap(z => (PB_INJ[z] || [0, []])[1])]);
  const ok = id => { const m = mvById(id); return m && matOk(m) && !avoid.has(id) && !used.has(id) && !(S.health && S.health.done && mvRisk(id)); };
  const list = (PB_SLOTS[slotK] || []).filter(ok);
  // exercice favori : s’il fait partie de l’emplacement, ou s’il travaille le même muscle principal de la même façon
  const ref = mvById((PB_SLOTS[slotK] || [])[0]) || {};
  const fav = (A.fav || []).find(id => ok(id) && (list.includes(id) || ((mvById(id).pk || [])[0] === (ref.pk || [])[0] && isPoly(mvById(id)) === isPoly(ref))));
  if (fav) return fav;
  return list[alt && list.length > 1 ? 1 : 0] || null;
}
function slotTime(it) { const set = (it.sec || (it.reps || 10) * 3.2) + (it.rest || 0); return it.sets * set / 60; }
const PB_REST = { M: 150, S: 105, A: 70, C: 40 };

// ---------- séances types : exercices + séries de base, ajustés au temps disponible, puis équilibrage du volume ----------
const PB_UP = new Set(['push', 'push2', 'fly', 'pushv', 'pull', 'pull2', 'row', 'row2', 'shoulder', 'rear', 'biceps', 'biceps2', 'tri', 'tri2', 'dips', 'trap']);
const PB_LOW = new Set(['squat', 'squat2', 'legs2', 'hinge', 'hinge2', 'glute', 'ham', 'legext', 'calf']);
const PB_FOCUS = { dos: ['back'], pecs: ['chest'], epaules: ['delts'], bras: ['arms'], quadris: ['legsB', 'legs'], fessiers: ['legsB', 'legs'], ischios: ['legsB', 'legs'], mollets: ['legsB', 'legs'], abdos: null };
const PB_PG = { dos: 'Dos', pecs: 'Pectoraux', epaules: 'Épaules', bras: 'Biceps', quadris: 'Quadriceps', fessiers: 'Ischios / fessiers', ischios: 'Ischios / fessiers', mollets: 'Mollets', abdos: 'Abdos' };
const volLim = (lvl, g) => { const e = VOLG.find(x => x[0] === g), r = volRange(lvl, e ? e[2] : 0); return e && e[1].length > 1 ? [r[0] * 1.4, r[1] * 1.5] : r; };
const hitsG = (mv, g) => { const m = mvById(mv), e = VOLG.find(x => x[0] === g); return m && e && (m.pk || []).some(k => e[1].includes(k)); };
function pbTemplates(A) {
  const n = A.days.length, split = A.split === 'auto' || !A.split ? pbAuto(n, A.lvl) : A.split, keys = PB_SPLIT[split][1](n);
  const seen = {}, prio = A.prio || [], prioSlots = new Set(prio.flatMap(p => (PB_PRIO[p] || [0, []])[1]));
  const budget = Math.max(20, (+A.min || 60) - 8), short = (+A.min || 60) <= 45, REST = short ? { M: 150, S: 90, A: 45, C: 30 } : PB_REST;
  const capOf = it => it.role === 'A' || it.role === 'C' ? 4 : 5;
  const T = keys.map(k => {
    const [nom, slots] = PB_TPL[k], alt = !!seen[k]; seen[k] = 1; const used = new Set(), items = [];
    slots.forEach(([sk, role]) => { const mv = pbPick(sk, A, used, alt && role !== 'M'); if (!mv) return; used.add(mv);
      const m = mvById(mv), timed = !!m.t || /gainage|deadbug|gainlat|pallof/.test(mv);
      const sets = role === 'M' ? (A.lvl >= 3 ? 4 : 3) : role === 'C' ? 3 : (A.lvl <= 1 ? 2 : 3);
      items.push({ slot: sk, role, mv, sets, ...(timed ? { sec: 40 } : { reps: role === 'M' ? 6 : role === 'S' ? 10 : 12 }), rest: timed ? REST.C : REST[role] }); });
    let t = 0; const keep = [];
    for (const it of items) { const d = slotTime(it) + 1; if (keep.length >= 3 && t + d > budget) continue; keep.push(it); t += d; }
    const region = /^low|^legs/.test(k) ? 'L' : /^fb/.test(k) ? 'F' : 'U';
    return { k, nom, region, items: keep, t };
  });
  const week = () => volWeek(T.map(t => ({ items: t.items })));
  const room = (t, d) => t.t + d <= budget;
  // +1 série sur un exercice qui touche le muscle, sinon un exercice en plus dans une séance compatible
  const boost = (g, slotsForG, allowAdd) => {
    for (const t of T) for (const it of t.items) { if (!hitsG(it.mv, g) || it.sets >= capOf(it)) continue; const d = slotTime({ ...it, sets: 1 }); if (!room(t, d)) continue; it.sets++; t.t += d; return true; }
    if (!allowAdd) return false;
    for (const sk of slotsForG) {
      const reg = PB_UP.has(sk) ? 'U' : PB_LOW.has(sk) ? 'L' : '*';
      for (const t of T) { if (reg !== '*' && t.region !== 'F' && t.region !== reg) continue; if (split === 'bro' && allowAdd !== 'any' && !(allowAdd || []).includes(t.k)) continue;
        if (t.items.some(x => x.slot === sk) || t.items.length >= 9) continue; const mv = pbPick(sk, A, new Set(t.items.map(x => x.mv)), false); if (!mv) continue;
        const it = { slot: sk, role: 'A', mv, sets: 3, reps: 12, rest: REST.A }, d = slotTime(it) + 1; if (!room(t, d)) continue; t.items.push(it); t.t += d; return true; }
    }
    return false;
  };
  // 2) minimum utile pour les grands groupes (et un peu de bras / mollets si le temps le permet)
  const fill = { Dos: ['row2', 'pull2'], Pectoraux: ['push2', 'fly'], Épaules: ['shoulder', 'rear'], Quadriceps: ['legs2', 'squat2'], 'Ischios / fessiers': ['ham', 'glute'], Biceps: ['biceps'], Triceps: ['tri'], Mollets: ['calf'] };
  // si les séances sont pleines : on prend une série à un muscle déjà bien servi pour la donner au muscle en manque
  const steal = g => { const v = week();
    for (const t of T) { const tgt = t.items.find(x => hitsG(x.mv, g) && x.sets < capOf(x)); if (!tgt) continue;
      const it = [...t.items].reverse().find(x => x !== tgt && (x.role === 'A' || x.role === 'S') && x.sets > 2 && !hitsG(x.mv, g) && VOLG.every(([h]) => !hitsG(x.mv, h) || v[h] - 1 >= volLim(A.lvl, h)[0] + 1));
      if (!it) continue; it.sets--; t.t -= slotTime({ ...it, sets: 1 }); const d = slotTime({ ...tgt, sets: 1 }); if (t.t + d <= budget) { tgt.sets++; t.t += d; return true; } it.sets++; t.t += slotTime({ ...it, sets: 1 }); }
    return false; };
  // 1) minimum utile pour chaque groupe, 2) priorités jusqu’au haut de la fourchette conseillée
  VOLG.forEach(([g]) => { if (!fill[g]) return; const [lo] = volLim(A.lvl, g); for (let k = 0; k < 12 && week()[g] < lo; k++) if (!boost(g, fill[g], split === 'bro' ? 'any' : true) && !steal(g)) break; });
  prio.forEach(p => { const g = PB_PG[p], [, hi] = volLim(A.lvl, g); for (let k = 0; k < 12 && week()[g] < hi * 0.9; k++) if (!boost(g, (PB_PRIO[p] || [0, []])[1], split === 'bro' ? (PB_FOCUS[p] || 'any') : true) && !steal(g)) break; });
  // 3) temps restant : +1 série sur les exercices secondaires, sans dépasser la fourchette des muscles touchés
  T.forEach(t => t.items.forEach(it => { if (it.role !== 'S' || it.sets >= 5) return; const v = week(), over = VOLG.some(([g]) => hitsG(it.mv, g) && v[g] >= volLim(A.lvl, g)[1]); const d = slotTime({ ...it, sets: 1 }); if (!over && room(t, d)) { it.sets++; t.t += d; } }));
  return pbOrder(T.map(t => ({ k: t.k, nom: t.nom, lower: t.region === 'L' || t.items.some(it => it.role === 'M' && /squat|hinge/.test(it.slot)), items: t.items })), A);
}
// ---------- placement dans la semaine : jambes lourdes loin de l’autre sport et pas deux jours de suite ----------
function pbOrder(T, A) {
  const days = A.days.slice().sort((a, b) => a - b), sp = new Set((A.sport && A.sport.days) || []);
  const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const cand = T.length <= 6 ? perms(T.map((_, i) => i)) : [T.map((_, i) => i)];
  let best = null;
  cand.forEach(pm => { let pen = 0; pm.forEach((ti, j) => { const t = T[ti], d = days[j], next = (d + 1) % 7, prevT = j ? T[pm[j - 1]] : null;
      if (t.lower && (sp.has(d) || sp.has(next))) pen += 3;
      if (prevT && days[j - 1] === d - 1 && prevT.lower && t.lower) pen += 2;
      if (prevT && prevT.k.replace(/[AB]$/, '') === t.k.replace(/[AB]$/, '') && days[j - 1] === d - 1) pen += 1; });
    pen += pm.reduce((a, ti, j) => a + (ti !== j ? 0.01 : 0), 0); // à égalité : l’ordre logique
    if (!best || pen < best.pen) best = { pen, pm }; });
  return best.pm.map((ti, j) => ({ ...T[ti], day: days[j] }));
}
// ---------- périodisation ----------
function pbPhase(A, w) {
  const W = +A.weeks || 12;
  if (W >= 8 && w === W - 1) return 'T';                   // dernière semaine : test des nouveaux maxis
  if (w % 4 === 3) return 'D';                             // semaine allégée toutes les 4 semaines
  if (A.style === 'lin') return 'L';
  if (A.style === 'pct') return ['P5', 'P3', 'P1'][w % 4];
  const blocks = W <= 8 ? ['V', 'F'] : ['V', 'F', 'I']; return blocks[Math.min(blocks.length - 1, Math.floor(w / 4) % blocks.length)];
}
const PB_PH = { V: ['Volume', '#818cf8'], F: ['Force', '#f59e0b'], I: ['Intensification', '#ef4444'], D: ['Allégée', '#64748b'], T: ['Test', '#22c55e'], L: ['Progression', '#818cf8'], P5: ['5 rép.', '#818cf8'], P3: ['3 rép.', '#f59e0b'], P1: ['5/3/1 +', '#ef4444'] };
function pbItem(it, ph, wb, A) {
  const o = { mv: it.mv, sets: it.sets, rest: it.rest }; if (it.sec) { o.sec = it.sec + (ph === 'D' ? 0 : Math.min(20, wb * 5)); o.sets = ph === 'D' ? 2 : it.sets; o.rest = 40; return o; }
  const obj = A.obj, R = { V: { M: 8, S: 10, A: 12 }, F: { M: 5, S: 6, A: 10 }, I: { M: 3, S: 5, A: 8 }, L: { M: 5, S: 8, A: 12 }, D: { M: 5, S: 8, A: 12 }, T: { M: 2, S: 8, A: 12 } }[ph.startsWith('P') ? 'V' : ph];
  let reps = R[it.role] || R.A; if (obj === 'muscle' && it.role === 'M' && ph !== 'T') reps += 2; if ((obj === 'seche' || obj === 'forme') && it.role !== 'M') reps += 2;
  o.reps = reps;
  if (it.role === 'M') {
    if (ph.startsWith('P')) { o.reps = { P5: 5, P3: 3, P1: 1 }[ph]; o.sets = 3; o.rm = { P5: .75, P3: .8, P1: .85 }[ph]; o.rx = '🎯 Dernière série : le maximum de répétitions propres'; o.rest = 180; }
    else if (ph === 'T') { o.sets = 1; o.reps = 2; o.rm = .93; o.rx = '🏁 Test : 1 à 2 répétitions lourdes, bien contrôlées. Votre nouveau 1RM est calculé.'; o.rest = 240; }
    else if (ph === 'D') { o.sets = 2; o.rir = 4; }
    else if (ph !== 'L') { o.rir = Math.max(1, 3 - wb); o.rest = ph === 'V' ? 150 : 180; }
  } else if (ph === 'D' || ph === 'T') o.sets = Math.max(2, Math.round(it.sets * .6));
  return o;
}
function pbWeeks(A, T) {
  const W = +A.weeks || 12;
  return Array.from({ length: W }, (_, w) => { const ph = pbPhase(A, w), wb = w % 4;
    return T.map((t, i) => ({ nom: `Sem. ${w + 1} · ${PB_DAYS[t.day]} · ${t.nom}${ph === 'D' ? ' · allégée' : ph === 'T' ? ' · test' : ''}`, sport: 'muscu', key: `pb${w}-${i}`, week: w + 1, ph, items: t.items.map(it => pbItem(it, ph, wb, A)) })); });
}
function pbBuild(A) { const T = pbTemplates(A); return { A: JSON.parse(JSON.stringify(A)), T }; }
function pbProg(P) {
  const A = P.A, n = A.days.length, split = A.split === 'auto' || !A.split ? pbAuto(n, A.lvl) : A.split;
  return { id: 'pb', nom: A.nom || `Mon programme · ${PB_SPLIT[split][0]} ${n} j`, obj: A.obj === 'seche' ? 'poids' : A.obj === 'mixte' ? 'force' : A.obj, niv: Math.min(4, A.lvl), sem: +A.weeks || 12, freq: n, mat: 'perso', ic: '🛠️',
    desc: `${+A.weeks || 12} semaines · ${n} séances (${A.days.map(d => PB_DAYS[d]).join(', ')}) · ${A.min} min · ${PB_SPLIT[split][0].toLowerCase()}. Créé à partir de vos réponses.`,
    prog: 'Charges calculées sur vos maxis puis ajustées à chaque séance ; semaine allégée toutes les 4 semaines' + ((+A.weeks || 12) >= 8 ? ' ; test de vos nouveaux maxis la dernière semaine.' : '.'), weeks: pbWeeks(A, P.T) };
}
function pbInstall() { if (!S.pb || !S.pb.T) return; const p = pbProg(S.pb), i = PROGRAMS.findIndex(x => x.id === 'pb'); if (i >= 0) PROGRAMS[i] = p; else PROGRAMS.unshift(p); }

// ---------- volume hebdomadaire par muscle ----------
function volWeek(sessions) {
  const v = {}; VOLG.forEach(g => v[g[0]] = 0);
  sessions.forEach(s => (s.items || []).forEach(it => { const m = mvById(it.mv); if (!m || it.sec) return; const n = +it.sets || 0;
    VOLG.forEach(([g, ks]) => { if ((m.pk || []).some(k => ks.includes(k))) v[g] += n; else if ((m.sk || []).some(k => ks.includes(k))) v[g] += n / 2; }); }));
  Object.keys(v).forEach(k => v[k] = Math.round(v[k] * 2) / 2); return v;
}
function volHtml(sessions, lvl) {
  const v = volWeek(sessions);
  return `<div class="card" style="margin-top:10px"><b>📊 Séries par muscle et par semaine</b><div class="mu tiny" style="margin:2px 0 6px">Repère des études pour votre niveau (bande verte). Muscle principal = 1 série, secondaire = ½.</div>
    ${VOLG.map(([g, , big]) => { const [lo, hi] = volRange(lvl, big), x = v[g], mx = Math.max(hi * 1.25, x), c = x < lo ? '#f59e0b' : x > hi * 1.15 ? '#ef4444' : '#22c55e';
      return `<div class="row" style="gap:8px;margin:5px 0;align-items:center"><span style="width:118px;font-size:13px">${g}</span><div style="flex:1;position:relative;height:10px;border-radius:5px;background:rgba(127,127,127,.15)">
        <i style="position:absolute;left:${lo / mx * 100}%;width:${(hi - lo) / mx * 100}%;top:0;bottom:0;background:rgba(34,197,94,.18);border-radius:5px"></i><i style="position:absolute;left:0;width:${Math.min(100, x / mx * 100)}%;top:2px;height:6px;border-radius:3px;background:${c}"></i></div>
        <b style="width:34px;text-align:right;font-size:13px;color:${c}">${String(x).replace('.', ',')}</b></div>`; }).join('')}</div>`;
}

// ---------- questionnaire ----------
let PBQ = null, PB_I = 0, PB_WK = 0, PB_DRAFT = null;
const PB_STEPS = ['obj', 'lvl', 'days', 'min', 'split', 'prio', 'ex', 'inj', 'sport', 'len'];
function pbOpen() {
  const P = S.profile, t = S.tests.at(-1), kn = ['squat', 'dc', 'sdt', 'dm'].reduce((o, mv) => { const b = bestE1(mv); if (b) o[mv] = Math.round(b); return o; }, {});
  PBQ = (S.pb && S.pb.A) ? JSON.parse(JSON.stringify(S.pb.A)) : { obj: ['muscle', 'force'].includes(P.obj) ? P.obj : P.obj === 'poids' ? 'seche' : 'muscle', lvl: t ? Math.min(4, t.level) : 2, rm: kn,
    days: [0, 1, 3, 4].slice(0, clamp(+P.jours || 4, 2, 6)).concat([2, 5].slice(0, Math.max(0, (+P.jours || 4) - 4))), sportk: '', min: +P.min || 60, split: 'auto', prio: [], fav: [], avoid: [], inj: [], sport: { k: '', days: [] }, weeks: 12, style: 'wave', mat: (P.mat || ['aucun']).slice(), inj: Object.entries(healthZones()).filter(([z, l]) => l >= 2 && PB_INJ[z]).map(([z]) => z) };
  PBQ.sportk = (PBQ.sport && PBQ.sport.k) || ''; PB_I = 0; pbDraw();
}
function pbSet(k, v) { PBQ[k] = v; pbDraw(); }
function pbToggle(k, v, max) { const a = PBQ[k] = PBQ[k] || []; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else { if (max && a.length >= max) a.shift(); a.push(v); } pbDraw(); }
function pbBack() { if (PB_I > 0) { PB_I--; pbDraw(); } else closeSheet(); }
function pbNext() {
  const k = PB_STEPS[PB_I];
  if (k === 'lvl') { for (const mv of ['squat', 'dc', 'sdt', 'dm']) { const e = $('#pbrm_' + mv); if (!e) continue; const v = +String(e.value).replace(',', '.'); if (e.value && !(v >= 10 && v <= 500)) return toast('Valeur improbable pour ' + mvName({ mv })); if (v) PBQ.rm[mv] = v; else delete PBQ.rm[mv]; } }
  if (k === 'days' && (PBQ.days.length < 2 || PBQ.days.length > 6)) return toast('Choisissez entre 2 et 6 jours');
  if (k === 'ex') PBQ.nom = ($('#pbNom') || {}).value || PBQ.nom;
  if (PB_I < PB_STEPS.length - 1) { PB_I++; return pbDraw(); }
  pbCreate();
}
function pbChips(k, opts, multi, max) {
  return `<div class="chips" style="flex-wrap:wrap;gap:8px;margin-top:8px">${opts.map(([v, l, sub]) => { const on = multi ? (PBQ[k] || []).includes(v) : PBQ[k] === v;
    return `<button class="chip ${on ? 'on' : ''}" style="padding:10px 14px;text-align:left" onclick="${multi ? `pbToggle('${k}','${v}',${max || 0})` : `pbSet('${k}',${typeof v === 'number' ? v : `'${v}'`})`}">${l}${sub ? `<small style="display:block;opacity:.7;font-weight:400">${sub}</small>` : ''}</button>`; }).join('')}</div>`;
}
function pbExList(k) { return `<div class="chips" style="flex-wrap:wrap;gap:6px;margin-top:6px">${(PBQ[k] || []).map(id => `<button class="chip on" onclick="pbToggle('${k}','${id}')">${esc(mvName({ mv: id }))} ✕</button>`).join('') || '<span class="mu tiny">Aucun</span>'}</div>`; }
function pbAddEx(k, el) { const v = String(el.value || '').trim().toLowerCase(); const m = LIB.find(x => x.n.toLowerCase() === v) || LIB.find(x => x.n.toLowerCase().startsWith(v)); el.value = ''; if (!m) return toast('Exercice introuvable'); if (!(PBQ[k] || []).includes(m.id)) pbToggle(k, m.id); }
function pbDraw() {
  const k = PB_STEPS[PB_I], n = PB_STEPS.length, A = PBQ, autoS = pbAuto(A.days.length, A.lvl);
  const H = (t, s) => `<h2 style="margin:6px 0 2px">${t}</h2>${s ? `<p class="mu small" style="margin:0">${s}</p>` : ''}`;
  let b = '';
  if (k === 'obj') b = H('Quel est votre objectif principal ?') + pbChips('obj', [['muscle', '💪 Prise de muscle', 'Volume, 6 à 12 répétitions'], ['force', '🏋️ Force', 'Charges lourdes, 3 à 6 répétitions'], ['mixte', '⚡ Muscle + force', 'Les deux, en alternant les blocs'], ['seche', '🔥 Sèche / définition', 'Garder le muscle, plus de répétitions'], ['forme', '🙂 Remise en forme', 'Tout le corps, sans excès']])
    + `<label class="f" style="margin-top:14px">Matériel</label>` + `<div class="chips" style="flex-wrap:wrap;gap:8px">${[['salle', '🏢 Salle complète'], ['halteres', '🏋️ Haltères'], ['kb', '🔔 Kettlebell'], ['barre', '🪜 Barre de traction'], ['aucun', '🏠 Rien (poids du corps)']].map(([v, l]) => `<button class="chip ${A.mat.includes(v) ? 'on' : ''}" onclick="pbToggle('mat','${v}')">${l}</button>`).join('')}</div>`;
  else if (k === 'lvl') b = H('Votre niveau', 'Années d’entraînement régulier en musculation.') + pbChips('lvl', [[1, 'Débutant', 'moins d’1 an'], [2, 'Intermédiaire', '1 à 3 ans'], [3, 'Confirmé', '3 à 5 ans'], [4, 'Avancé', 'plus de 5 ans']])
    + `<label class="f" style="margin-top:14px">Vos maxis connus (1 répétition, kg) — facultatif</label><p class="mu tiny" style="margin:0 0 6px">Sert à calculer vos charges dès la 1re séance. Laissez vide si vous ne savez pas : l’appli les déduira de vos séances.</p>
      <div class="grid2">${['squat', 'dc', 'sdt', 'dm'].map(mv => `<label class="f" style="margin:0">${esc(mvName({ mv }))}<input class="in" id="pbrm_${mv}" inputmode="decimal" value="${A.rm[mv] || ''}" placeholder="kg"></label>`).join('')}</div>`;
  else if (k === 'days') b = H('Quels jours pouvez-vous vous entraîner ?', `${A.days.length} jour${A.days.length > 1 ? 's' : ''} choisi${A.days.length > 1 ? 's' : ''} (2 à 6).`) + `<div class="row" style="gap:6px;margin-top:10px">${PB_DAYS.map((d, i) => `<button class="chip ${A.days.includes(i) ? 'on' : ''}" style="flex:1;padding:12px 0" onclick="pbToggle('days',${i})">${d}</button>`).join('')}</div>`;
  else if (k === 'min') b = H('Combien de temps par séance ?', 'Échauffement compris. Le programme remplit la séance en fonction.') + pbChips('min', [[30, '30 min'], [45, '45 min'], [60, '1 h'], [75, '1 h 15'], [90, '1 h 30']]);
  else if (k === 'split') b = H('Comment organiser vos séances ?', `Pour ${A.days.length} jours et votre niveau, on conseille : <b>${PB_SPLIT[autoS][0].toLowerCase()}</b>.`) + pbChips('split', [['auto', '✨ Choisissez pour moi', PB_SPLIT[autoS][0]], ['fb', 'Corps entier', 'Tout le corps à chaque séance'], ['ul', 'Haut / bas du corps', 'Alterne haut et jambes'], ['ppl', 'Pousser / tirer / jambes', 'Idéal à partir de 5 jours'], ['bro', 'Un muscle par séance', 'Pecs, dos, jambes, épaules, bras']]);
  else if (k === 'prio') b = H('Des muscles à prioriser ?', 'Jusqu’à 2 : plus de séries et un exercice en plus si le temps le permet.') + pbChips('prio', Object.entries(PB_PRIO).map(([v, [l]]) => [v, l]), true, 2);
  else if (k === 'ex') b = H('Vos exercices', 'Ceux que vous voulez garder seront placés en priorité ; ceux à éviter ne seront jamais proposés.')
    + `<label class="f" style="margin-top:10px">⭐ À garder</label><input class="in" list="pbMv" placeholder="Rechercher un exercice…" onchange="pbAddEx('fav',this)">${pbExList('fav')}
      <label class="f" style="margin-top:12px">🚫 À éviter (douleur, machine absente…)</label><input class="in" list="pbMv" placeholder="Rechercher un exercice…" onchange="pbAddEx('avoid',this)">${pbExList('avoid')}
      <datalist id="pbMv">${LIB.filter(m => m.cat === 'force' && !m.dup).slice(0, 900).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist>
      <label class="f" style="margin-top:12px">Nom du programme (facultatif)</label><input class="in" id="pbNom" value="${esc(A.nom || '')}" placeholder="Mon programme">`;
  else if (k === 'inj') b = H('Une gêne ou une blessure ?', 'Les exercices à risque pour la zone sont remplacés.') + pbChips('inj', Object.entries(PB_INJ).map(([v, [l]]) => [v, l]), true);
  else if (k === 'sport') b = H('Un autre sport à côté ?', 'Les séances de jambes lourdes seront placées loin de ces jours.') + pbChips('sportk', [['', 'Non'], ['course', '🏃 Course'], ['velo', '🚴 Vélo'], ['natation', '🏊 Natation'], ['collectif', '⚽ Sport collectif'], ['combat', '🥊 Sport de combat'], ['autre', 'Autre']].map(x => x), false).replace(/pbSet\('sportk',/g, "pbSport(")
    + (A.sport.k ? `<label class="f" style="margin-top:12px">Quels jours ?</label><div class="row" style="gap:6px">${PB_DAYS.map((d, i) => `<button class="chip ${A.sport.days.includes(i) ? 'on' : ''}" style="flex:1;padding:12px 0" onclick="pbSportDay(${i})">${d}</button>`).join('')}</div>` : '');
  else if (k === 'len') b = H('Durée et façon de progresser') + pbChips('weeks', [[4, '4 sem.'], [6, '6 sem.'], [8, '8 sem.'], [12, '12 sem.'], [16, '16 sem.']])
    + `<label class="f" style="margin-top:14px">Progression</label>` + pbChips('style', [['wave', '🌊 Par blocs (conseillé)', 'Volume → force → intensification, semaine allégée toutes les 4 sem.'], ['lin', '📈 Linéaire', 'Mêmes répétitions, la charge monte à chaque réussite'], ['pct', '🎯 5/3/1 (en % du max)', 'Pour les mouvements principaux']]);
  sheet(`<div class="wiz-p" style="display:flex;gap:4px;margin-bottom:6px">${PB_STEPS.map((_, i) => `<i style="flex:1;height:5px;border-radius:3px;background:${i < PB_I ? '#22c55e' : i === PB_I ? 'var(--ac)' : 'rgba(127,127,127,.25)'}"></i>`).join('')}</div>
    <div class="mu tiny">🛠️ Créer mon programme · question ${PB_I + 1}/${n}</div>${b}
    <div class="grid2" style="margin-top:16px;grid-template-columns:1fr 1.5fr"><button class="btn" onclick="pbBack()">${PB_I ? '← Précédent' : 'Annuler'}</button><button class="btn pri" onclick="pbNext()">${PB_I === n - 1 ? '✨ Créer mon programme' : 'Suivant →'}</button></div>`);
}
function pbSport(v) { PBQ.sport = { k: v, days: v ? PBQ.sport.days : [] }; PBQ.sportk = v; pbDraw(); }
function pbSportDay(i) { const a = PBQ.sport.days, j = a.indexOf(i); if (j >= 0) a.splice(j, 1); else a.push(i); pbDraw(); }

// ---------- création, aperçu modifiable, lancement ----------
function pbCreate() {
  const A = PBQ; S.profile.mat = A.mat.length ? A.mat.slice() : ['aucun']; S.profile.min = A.min;
  // maxis connus : enregistrés comme un test (servent au calcul des charges partout dans l’appli)
  const res = {}, bw = bodyKg() || +S.profile.poids || 0;
  Object.entries(A.rm || {}).forEach(([mv, kg]) => { if (kg && Math.abs(bestE1(mv) - kg) > 1) res[mv] = { kg, reps: 1, e1: kg, s: strScore(mv, kg, bw) }; });
  if (Object.keys(res).length) { S.tmods = S.tmods || []; S.tmods.push({ id: uid(), date: today(), src: 'saisie', k: 'force', eq: 'salle', bw, res, sc: Math.round(Object.values(res).reduce((a, x) => a + x.s, 0) / Object.keys(res).length) }); }
  PB_DRAFT = pbBuild(A); PB_WK = 0; save(); pbPreview();
}
function pbPreview() {
  const P = PB_DRAFT, prog = pbProg(P), W = prog.weeks, wk = W[PB_WK] || W[0], A = P.A;
  const dur = s => realDur(s.items);
  sheet(`<h2 style="margin:4px 0">🛠️ ${esc(prog.nom)}</h2><p class="mu small" style="margin:0 0 8px">${esc(prog.desc)}</p>
    <div class="phases">${W.map((w, i) => `<span class="ph" style="background:${PB_PH[w[0].ph][1]};${i === PB_WK ? 'outline:2px solid var(--tx);' : ''}cursor:pointer" onclick="PB_WK=${i};pbPreview()" title="Semaine ${i + 1}">${i + 1}</span>`).join('')}</div>
    <div class="legend" style="justify-content:flex-start;flex-wrap:wrap">${[...new Set(W.map(w => w[0].ph))].map(p => `<span><i style="background:${PB_PH[p][1]}"></i>${PB_PH[p][0]}</span>`).join('')}</div>
    <div class="row" style="justify-content:space-between;margin:10px 0 4px"><button class="btn sm ghost" ${PB_WK ? '' : 'disabled'} onclick="PB_WK--;pbPreview()">‹</button><b>Semaine ${PB_WK + 1} · ${PB_PH[wk[0].ph][0]}</b><button class="btn sm ghost" ${PB_WK < W.length - 1 ? '' : 'disabled'} onclick="PB_WK++;pbPreview()">›</button></div>
    ${wk.map((s, ti) => `<div class="kpi" style="margin-top:8px;text-align:left"><div class="row" style="justify-content:space-between"><b>${esc(s.nom.replace(/^Sem\. \d+ · /, ''))}</b><span class="pill">≈ ${dur(s)} min</span></div>
      ${s.items.map((it, j) => `<div class="row" style="gap:6px;margin-top:6px;align-items:center"><span style="flex:1;font-size:13.5px">${esc(mvName(it))} <span class="mu">${esc(itPlan(it))}${it.rm ? ` · ${Math.round(it.rm * 100)} %` : ''}</span></span>
        <button class="btn sm ghost" onclick="pbSwapSheet(${ti},${j})" aria-label="Remplacer">⇄</button><button class="btn sm ghost" onclick="pbRemove(${ti},${j})" aria-label="Retirer">✕</button></div>`).join('')}
      <button class="btn sm ghost w" style="margin-top:6px" onclick="pbAddSheet(${ti})">＋ Ajouter un exercice</button></div>`).join('')}
    ${volHtml(wk, A.lvl)}${(() => { const v = volWeek(wk), low = VOLG.filter(([g, , big]) => big && v[g] < volLim(A.lvl, g)[0]).map(x => x[0]), mx = Math.max(...wk.map(dur));
      return wk[0].ph === 'D' || wk[0].ph === 'T' ? '' : low.length ? `<div class="tip" style="margin-top:8px">⏱ Avec ${A.min} min et ${A.days.length} jours, ${low.join(', ').toLowerCase()} ${low.length > 1 ? 'sont' : 'est'} sous le repère conseillé. Ajouter 15 min ou un jour permettrait de les compléter.</div>`
        : mx < A.min - 15 ? `<div class="tip" style="margin-top:8px">✅ Le volume conseillé est atteint en ≈ ${mx} min : inutile d’en faire plus, la récupération compte aussi.</div>` : ''; })()}
    <p class="mu tiny" style="margin-top:8px">Les changements (⇄ ✕ ＋) s’appliquent à toutes les semaines. Les séances par semaine et les charges se recalculent automatiquement.</p>
    <div class="grid2" style="margin-top:10px;grid-template-columns:1fr 1.5fr"><button class="btn" onclick="PB_I=${PB_STEPS.length - 1};pbDraw()">← Réponses</button><button class="btn pri" onclick="pbLaunch()">${ic('play')}Lancer ce programme</button></div>`);
}
function pbSwapSheet(ti, j) {
  const t = PB_DRAFT.T[ti], it = t.items[j], used = new Set(t.items.map(x => x.mv)), m0 = mvById(it.mv) || {};
  const alts = [...new Set([...(PB_SLOTS[it.slot] || []), ...LIB.filter(m => m.cat === 'force' && !m.dup && (m.pk || [])[0] === (m0.pk || [])[0]).map(m => m.id)])].filter(id => id !== it.mv && !used.has(id)).map(mvById).filter(m => m && matOk(m)).slice(0, 14);
  sheet(`<h2>⇄ Remplacer ${esc(mvName(it))}</h2><p class="mu small">Même muscle, avec votre matériel. Le changement vaut pour toutes les semaines.</p>
    ${alts.map(m => `<button class="li" onclick="pbSwap(${ti},${j},'${m.id}')">${mvImg(m.id, 'thumb')}<span class="t"><b>${esc(m.n)}</b><small>${esc(m.mat || '')}</small></span></button>`).join('')}
    <button class="btn ghost w" style="margin-top:8px" onclick="pbPreview()">Annuler</button>`);
}
function pbSwap(ti, j, id) { PB_DRAFT.T[ti].items[j].mv = id; pbPreview(); }
function pbRemove(ti, j) { const t = PB_DRAFT.T[ti]; if (t.items.length <= 2) return toast('Gardez au moins 2 exercices'); t.items.splice(j, 1); pbPreview(); }
function pbAddSheet(ti) {
  sheet(`<h2>＋ Ajouter un exercice</h2><input class="in" id="pbAddIn" list="pbMv2" placeholder="Rechercher un exercice…"><datalist id="pbMv2">${LIB.filter(m => m.cat === 'force' && !m.dup && matOk(m)).slice(0, 900).map(m => `<option value="${esc(m.n)}">`).join('')}</datalist>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="pbPreview()">Annuler</button><button class="btn pri" onclick="pbAdd(${ti})">Ajouter</button></div>`);
}
function pbAdd(ti) {
  const v = String($('#pbAddIn').value || '').trim().toLowerCase(), m = LIB.find(x => x.n.toLowerCase() === v) || LIB.find(x => x.n.toLowerCase().startsWith(v)); if (!m) return toast('Exercice introuvable');
  const poly = isPoly(m), timed = !!m.t; PB_DRAFT.T[ti].items.push({ slot: 'x', role: poly ? 'S' : 'A', mv: m.id, sets: 3, ...(timed ? { sec: 40 } : { reps: poly ? 8 : 12 }), rest: timed ? 40 : poly ? 120 : 75 }); pbPreview();
}
function pbLaunch() {
  if (S.prog && S.prog.id !== 'pb' && S.prog.done.length && !confirm('Remplacer le programme en cours ? Vos séances déjà faites restent dans l’historique.')) return;
  S.pb = PB_DRAFT; S.profile.jours = S.pb.A.days.length; S.remind = { time: '18:30', alert: 0, ...(S.remind || {}), days: S.pb.A.days.slice() }; pbInstall(); S.prog = { id: 'pb', start: today(), done: [] }; save(); go('home'); confetti(80);
  const nx = nextProgSession(); sheet(`<h2>🛠️ Programme prêt !</h2><p class="mu small">Première séance : <b>${esc(nx ? nx.s.nom : '')}</b>${nx ? ` · ≈ ${realDur(nx.s.items)} min` : ''}. Elle vous attend aussi sur l’accueil.</p><button class="btn pri w" style="min-height:54px;font-size:17px;margin-top:10px" onclick="closeSheet();startProgSession()">${ic('play')}Démarrer la séance maintenant</button><button class="btn ghost w" style="margin-top:8px" onclick="closeSheet()">Plus tard</button>`);
}

// ---------- programmes existants : remplacements permanents, temps par séance et volume selon le niveau ----------
function progAdapt(s, p) {
  if (!s || !s.items || !p) return s;
  const sw = (S.swaps || {})[p.id]; if (sw) s.items = s.items.map(it => sw[it.mv] && mvById(sw[it.mv]) ? { ...it, mv: sw[it.mv], n: undefined } : it);
  if (p.id === 'pb' || p.reh || s.sport !== 'muscu' || !Array.isArray(s.items) || s.items.some(it => Array.isArray(it.sets))) return s;
  const lvl = (S.pb && S.pb.A && S.pb.A.lvl) || ((S.tests.at(-1) || {}).level) || 2, target = +S.profile.min || 0, its = s.items, notes = [];
  const poly = it => { const m = mvById(it.mv); return m && isPoly(m); };
  // confirmé / avancé : une série de plus sur les mouvements de base (sans dépasser 5)
  if (lvl >= 3) its.forEach(it => { if (typeof it.sets === 'number' && !it.sec && poly(it) && it.sets < 5) { it.sets++; notes.push('+1 série (niveau)'); } });
  if (target) {
    let d = realDur(its);
    // trop long : on enlève des séries d’isolation, puis les derniers exercices d’isolation
    for (let g = 0; d > target + 5 && g < 30; g++) { const a = [...its].reverse().find(it => typeof it.sets === 'number' && it.sets > 2 && !poly(it)) || [...its].reverse().find(it => typeof it.sets === 'number' && it.sets > 2);
      if (a) a.sets--; else if (its.length > 3) its.splice(its.findLastIndex(it => !poly(it)) >= 0 ? its.findLastIndex(it => !poly(it)) : its.length - 1, 1); else break; d = realDur(its); }
    // trop court : +1 série sur les exercices de base puis les autres (jusqu’à 5 / 4)
    for (let g = 0; d < target - 10 && g < 30; g++) { const a = its.find(it => typeof it.sets === 'number' && !it.sec && it.sets < (poly(it) ? 5 : 4) && (poly(it) || its.every(x => !poly(x) || x.sets >= 5))); if (!a) break; a.sets++; d = realDur(its); }
    s.fit = `⏱ Ajustée à vos ${target} min : ≈ ${realDur(its)} min`;
  }
  return s;
}
