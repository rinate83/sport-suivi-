/* v10.1 — machines de cardio : coups, cadence par minute, bip de cadence et minuteur inversé (efforts × durée / récup) ;
   abdos en 8 minutes guidés (8 exercices × 30 répétitions, comptés au rythme, pauses de 30 s, voix + bips) */

// ---------- unités par exercice (séances avec exercices) et par sport (séances par étapes) ----------
const CARD_U = {
  rameur: { c: 'Coups', r: 'Coups/min', lo: 16, hi: 40, d: 24, m: 1, w: 'coups' },
  skierg: { c: 'Coups', r: 'Coups/min', lo: 20, hi: 55, d: 32, m: 1, w: 'coups' },
  bikeerg: { c: 'Tours', r: 'Tr/min', lo: 50, hi: 130, d: 85, m: 1, w: 'tours' },
  corde: { c: 'Sauts', r: 'Sauts/min', lo: 60, hi: 200, d: 120, w: 'sauts' }
};
const SPORT_CU = {
  ergo: CARD_U.rameur,
  velo: { c: 'Tours', r: 'Cadence (tr/min)', lo: 50, hi: 130, d: 90, w: 'tours' },
  course: { c: 'Pas', r: 'Cadence (pas/min)', lo: 140, hi: 210, d: 170, w: 'pas' },
  marche: { c: 'Pas', r: 'Cadence (pas/min)', lo: 80, hi: 150, d: 115, w: 'pas' },
  natation: { c: 'Longueurs', r: 'Mouv. de bras/min', lo: 15, hi: 80, d: 40, w: 'mouvements' }
};
function cardUnit() {
  if (!L) return null; if (L.sport !== 'ergo') return SPORT_CU[L.sport] || null;
  return /ski/i.test(L.nom || '') ? CARD_U.skierg : /bike/i.test(L.nom || '') ? CARD_U.bikeerg : CARD_U.rameur;
}

// ---------- champs coups / cadence / distance sous chaque série d’un exercice de machine ----------
function cardRow(i, j) {
  const it = L.items[i], u = CARD_U[it.mv]; if (!u || L.tplMode) return ''; const z = it.sets[j];
  const f = (k, lab, ph) => `<label class="f" style="margin:0;flex:1;font-size:11px">${lab}<input class="in" style="margin:2px 0 0;padding:6px 8px" type="text" inputmode="numeric" value="${z[k] ?? ''}" placeholder="${ph}" onchange="cardIn(${i},${j},'${k}',this)"></label>`;
  return `<div class="row" style="gap:6px;margin:-2px 0 8px 34px">${f('cnt', u.c, '—')}${f('spm', u.r, u.d)}${u.m ? f('m', 'Mètres', '—') : ''}</div>`;
}
function cardIn(i, j, k, el) {
  const z = L.items[i].sets[j], v = String(el.value).trim(); if (v === '') { delete z[k]; return liveSaved(); }
  const n = Math.round(+v.replace(',', '.')), max = { cnt: 20000, spm: 250, m: 50000 }[k];
  if (!isFinite(n) || n < 0 || n > max) { toast('Valeur invalide'); el.value = z[k] ?? ''; return; }
  z[k] = n; liveSaved();
}
function cardSpm(it, z) { const u = CARD_U[it.mv]; return u ? +z.spm || 0 : 0; }

// ---------- bip de cadence (s’arrête tout seul quand le minuteur disparaît) ----------
let CAD = null;
function cadOn(spm, sel) {
  cadOff(); if (!(spm >= 10 && spm <= 250) || S.cadBeep === false) return;
  CAD = setInterval(() => { if (!document.querySelector(sel || '#restbar')) return cadOff(); if (CT && CT.pause) return; beep(1250, 35); }, 60000 / spm);
}
function cadOff() { clearInterval(CAD); CAD = null; }
// fin d’une série chronométrée sur machine : coups estimés si non saisis
function cardAfter(it, z) { const u = CARD_U[it.mv]; if (u && z.spm && z.cnt == null && z.sec) z.cnt = Math.round(z.spm * z.sec / 60); }

// ---------- minuteur inversé pour les séances par étapes (rameur, vélo, course, marche, natation) ----------
let CT = null;
function ctCard() {
  const u = cardUnit(); if (!u || L.tplMode) return '';
  const c = L.ctCfg || (L.ctCfg = { k: 1, w: 20, r: 0, spm: u.d }), done = L.cardio || [];
  if (CT) return `<div class="card" id="ctBox" style="margin-bottom:12px;border-color:rgba(45,212,191,.5)">${ctInner()}</div>`;
  const num = (id, lab, v, st) => `<label class="f" style="margin:0">${lab}<input class="in" id="${id}" type="number" inputmode="decimal" step="${st || 1}" value="${v}"></label>`;
  return `<div class="card" style="margin-bottom:12px"><b>⏳ Minuteur inversé</b><div class="mu tiny" style="margin:2px 0 8px">Réglez la durée, le nombre de répétitions et votre rythme par minute : la voix et un bip vous guident.</div>
    <div class="grid2">${num('ctK', 'Répétitions (×)', c.k)}${num('ctW', 'Durée de chaque (min)', c.w, 0.25)}${num('ctR', 'Récup entre (min)', c.r, 0.25)}${num('ctS', u.r + ' visé', c.spm)}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${[[1, 20, 0], [1, 30, 0], [4, 5, 1], [5, 4, 1], [8, 1, 1], [6, 0.5, 0.5]].map(([k, w, r]) => `<button class="btn sm ghost" onclick="$('#ctK').value=${k};$('#ctW').value=${w};$('#ctR').value=${r}">${k > 1 ? k + ' × ' : ''}${w < 1 ? w * 60 + ' s' : w + ' min'}${r ? ' / ' + (r < 1 ? r * 60 + ' s' : r + ' min') : ''}</button>`).join('')}</div>
    <label class="row" style="gap:8px;margin-top:10px;font-size:13px"><input type="checkbox" id="ctB" ${S.cadBeep === false ? '' : 'checked'} style="width:20px;height:20px;accent-color:var(--ac)"> Bip au rythme visé (${esc(u.r.toLowerCase())})</label>
    <button class="btn pri w" style="margin-top:10px" onclick="ctGo()">${ic('play')}Lancer le compte à rebours</button>
    ${done.length ? `<div style="margin-top:10px">${done.map((x, q) => `<div class="row" style="gap:6px;align-items:flex-end;margin-top:6px"><span class="mu tiny" style="flex:1.4">✅ ${x.k > 1 ? x.k + ' × ' : ''}${restTxt(x.w)}${x.r ? ' / ' + restTxt(x.r) : ''}</span>
      <label class="f" style="margin:0;flex:1;font-size:11px">${u.c}<input class="in" style="margin:2px 0 0;padding:6px 8px" type="number" value="${x.cnt ?? ''}" onchange="L.cardio[${q}].cnt=+this.value||null;livePersist()"></label>
      <label class="f" style="margin:0;flex:1;font-size:11px">${u.r.replace(/ \(.*/, '')}<input class="in" style="margin:2px 0 0;padding:6px 8px" type="number" value="${x.spm ?? ''}" onchange="L.cardio[${q}].spm=+this.value||null;livePersist()"></label></div>`).join('')}</div>` : ''}</div>`;
}
function ctGo() {
  const u = cardUnit(), k = Math.min(50, Math.max(1, Math.round(+$('#ctK').value || 1))), w = Math.round(Math.min(240, Math.max(0.25, +$('#ctW').value || 1)) * 60), r = Math.round(Math.min(30, Math.max(0, +$('#ctR').value || 0)) * 60), spm = Math.round(+$('#ctS').value || 0);
  if (spm && (spm < u.lo || spm > u.hi) && !confirm(`${spm} ${u.r.toLowerCase()}, c’est inhabituel (souvent entre ${u.lo} et ${u.hi}). Continuer ?`)) return;
  S.cadBeep = $('#ctB').checked; save(); L.ctCfg = { k, w: w / 60, r: r / 60, spm };
  const ph = []; for (let q = 0; q < k; q++) { ph.push(['w', w, q]); if (r && q < k - 1) ph.push(['r', r, q]); }
  CT = { u, k, w, r, spm, ph, i: -1, pause: false, t0: Date.now() }; awakeOn(); ctNext(); CT.iv = setInterval(ctTick, 250);
}
function ctNext() {
  CT.i++; if (CT.i >= CT.ph.length) return ctStop(true); const [t, d, q] = CT.ph[CT.i]; CT.end = Date.now() + d * 1000; CT.c3 = 4; CT.half = false;
  if (t === 'w') { say(`${CT.k > 1 ? `Répétition ${q + 1} sur ${CT.k}. ` : ''}C’est parti, ${sayDur(d)}${CT.spm ? `, rythme ${CT.spm}` : ''}.`); beep(990, 300); haptic([30, 40, 30]); if (CT.spm) cadOn(CT.spm, '#ctBox'); }
  else { cadOff(); say(`Récupère, ${sayDur(d)}.`); beep(660, 300); haptic(20); }
  renderLive();
}
function ctTick() {
  if (!CT || CT.pause) return; const r = (CT.end - Date.now()) / 1000, [t, d] = CT.ph[CT.i];
  if (t === 'w' && !CT.half && d >= 60 && r <= d / 2) { CT.half = true; say('Moitié'); }
  if (t === 'w' && d >= 60 && Math.ceil(r) === 60 && !CT.m1) { CT.m1 = 1; say('Dernière minute'); } if (Math.ceil(r) > 60) CT.m1 = 0;
  if (r <= 3 && r > 0 && Math.ceil(r) < CT.c3) { CT.c3 = Math.ceil(r); beep(700, 90); }
  if (r <= 0) return ctNext();
  const el = $('#ctT'); if (el) { el.textContent = mmss(Math.ceil(r)); const b = $('#ctP'); if (b) b.style.width = (100 - r / d * 100) + '%'; } else if (!$('#live')) ctStop();
}
function ctInner() {
  const [t, d, q] = CT.ph[CT.i] || ['w', 1, 0], r = Math.max(0, CT.pause ? CT.left / 1000 : (CT.end - Date.now()) / 1000);
  return `<div class="row" style="justify-content:space-between"><b>${t === 'w' ? '🔥 Effort' : '😮‍💨 Récup'}${CT.k > 1 ? ` · ${q + 1}/${CT.k}` : ''}</b>${CT.spm ? `<span class="pill ok">🎵 ${CT.spm} ${esc(CT.u.r.replace(/.*\(|\)/g, '').replace('Coups/min', 'coups/min'))}</span>` : ''}</div>
    <div class="bigclock" id="ctT" style="color:${t === 'w' ? '#2dd4bf' : '#a3e635'}">${mmss(Math.ceil(r))}</div><div class="pbar"><i id="ctP" style="width:${100 - r / d * 100}%"></i></div>
    <div class="grid3" style="margin-top:10px"><button class="btn" onclick="ctPause()">${CT.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="ctNext()">⏭ Passer</button><button class="btn ghost" onclick="if(confirm('Arrêter le minuteur ?'))ctStop()">⏹ Stop</button></div>`;
}
function ctPause() { if (!CT) return; if (CT.pause) { CT.end = Date.now() + CT.left; CT.pause = false; } else { CT.left = CT.end - Date.now(); CT.pause = true; } renderLive(); }
function ctStop(done) {
  if (!CT) return; clearInterval(CT.iv); cadOff(); const c = CT, workDone = c.ph.slice(0, done ? c.ph.length : c.i).filter(p => p[0] === 'w').reduce((a, p) => a + p[1], 0) + (!done && c.ph[c.i] && c.ph[c.i][0] === 'w' ? c.ph[c.i][1] - Math.max(0, (c.end - Date.now()) / 1000) : 0);
  CT = null; if (L && workDone >= 20) { L.cardio = L.cardio || []; L.cardio.push({ k: c.k, w: c.w, r: c.r, spm: c.spm || null, cnt: c.spm ? Math.round(c.spm * workDone / 60) : null, sec: Math.round(workDone), full: !!done }); }
  if (done) { say('Terminé, bravo !'); beep(990, 450); confetti(60); toast(`⏳ Terminé${c.spm ? ` · ≈ ${Math.round(c.spm * workDone / 60)} ${c.u.w} : corrigez si votre écran affiche autre chose` : ''}`, 4000); }
  if (L) renderLive();
}

// ---------- affichage dans le détail d’une séance ----------
function cardBox(s) {
  const rows = [];
  (s.items || []).forEach(it => { const u = CARD_U[it.mv]; if (!u) return; it.sets.filter(z => z.done && (z.cnt || z.spm || z.m)).forEach((z, j) => rows.push(`${esc(it.n || mvName(it))} · série ${j + 1} : ${[z.sec ? restTxt(z.sec) : '', z.cnt ? z.cnt + ' ' + u.w : '', z.spm ? z.spm + ' ' + u.r.toLowerCase() : '', z.m ? z.m + ' m' : ''].filter(Boolean).join(' · ')}`)); });
  const u = SPORT_CU[s.sport]; if (u) (s.cardio || []).forEach(x => rows.push(`⏳ ${x.k > 1 ? x.k + ' × ' : ''}${restTxt(x.w)}${x.r ? ' / ' + restTxt(x.r) : ''}${x.cnt ? ' · ' + x.cnt + ' ' + u.w : ''}${x.spm ? ' · ' + x.spm + ' ' + u.r.replace(/.*\(|\)/g, '').toLowerCase() : ''}`));
  return rows.length ? `<div class="card" style="margin-top:10px"><b>🚣 Rythme et coups</b>${rows.map(r => `<div class="mu small" style="margin-top:4px">${r}</div>`).join('')}</div>` : '';
}

// ---------- abdos en 8 minutes guidés ----------
const ABS8_URL = 'https://www.youtube.com/watch?v=5QWvzrlnyOM';
const ABS8 = [
  { mv: 'crunch', n: 'Crunch talon à talon', cad: 1.4, how: 'Sur le dos, genoux pliés, épaules décollées. Allez toucher un talon puis l’autre en glissant sur le côté.' },
  { mv: 'velocrunch', n: 'Crunch coude-genou alterné', cad: 1.6, how: 'Montez le buste en pivotant et ramenez le genou opposé vers la poitrine, puis changez de côté.', rest: 30 },
  { mv: 'crunch', n: 'Crunch en poussant les mains', cad: 1.4, how: 'Mains croisées sur le bas du ventre : enroulez le buste et poussez les mains vers l’avant le plus loin possible.' },
  { mv: 'releve', n: 'Relevé de jambes en 4 temps', cad: 2, how: 'Allongé, jambes juste au-dessus du sol. Montez une jambe à 90° en 2 temps, redescendez en 2 temps, puis l’autre jambe.', rest: 30 },
  { mv: 'crunch', n: 'Crunch mains sur les cuisses', cad: 1.4, how: 'Mains à plat sur les cuisses : montez le buste en faisant glisser les mains jusqu’aux genoux.' },
  { mv: 'crunch', n: 'Touche-chevilles jambes verticales', cad: 1.6, how: 'Jambes tendues à la verticale : montez le buste et allez toucher l’extérieur des chevilles.', rest: 30 },
  { mv: 'crunch', n: 'Crunch mains sur la poitrine', cad: 1.4, how: 'Mains sur la poitrine, tête relevée : petits enroulements du haut du buste, le reste du corps immobile.' },
  { mv: 'hollow', n: 'Battements de jambes', cad: 1.2, how: 'Épaules et jambes légèrement décollées, genoux à peine fléchis : petits battements alternés, bas du dos collé au sol.' }
];
let AB = null;
function abs8Plan(sp) {
  const ph = []; ABS8.forEach((x, q) => { ph.push(['p', 5, q]); ph.push(['w', Math.round(30 * x.cad * sp), q]); if (x.rest && q < ABS8.length - 1) ph.push(['r', x.rest, q]); }); return ph;
}
function abdosSheet() {
  const sp = S.abs8Sp || 1, tot = abs8Plan(sp).reduce((a, p) => a + p[1], 0);
  sheet(`<h2>🔥 Abdos en 8 minutes — guidé</h2><p class="mu small">Les 8 exercices de la vidéo « Abdos en 8 minutes, niveau 1 » (P4P), 30 répétitions chacun, avec 30 s de pause tous les 2 exercices. L’appli compte les répétitions au bon rythme, à la voix et au bip.</p>
    <div class="card">${ABS8.map((x, q) => `<div class="row" style="gap:10px;margin:6px 0">${mvImg(x.mv, 'thumb')}<div style="flex:1"><b>${q + 1}. ${esc(x.n)}</b><div class="mu tiny">30 répétitions${x.rest ? ' · puis 30 s de pause' : ''}</div></div></div>`).join('')}</div>
    <label class="f">Rythme</label><div class="row" style="gap:6px">${[[1.25, '🐢 Plus lent'], [1, '🎬 Comme la vidéo'], [0.85, '⚡ Plus rapide']].map(([v, l]) => `<button class="btn sm ${sp === v ? 'pri' : 'ghost'}" onclick="S.abs8Sp=${v};save();abdosSheet()">${l}</button>`).join('')}</div>
    <p class="mu tiny" style="margin-top:6px">Durée ≈ ${Math.round(tot / 60)} min. Si une série est trop dure, faites une courte pause sans arrêter le minuteur : le compte continue.</p>
    <button class="btn pri w" style="margin-top:10px" onclick="abs8Go()">${ic('play')}C’est parti</button>
    <a class="btn ghost w" style="margin-top:8px" href="${ABS8_URL}" target="_blank" rel="noopener">▶️ Voir la vidéo d’origine (YouTube)</a>`);
}
function abs8Go() {
  closeSheet(); const sp = S.abs8Sp || 1; AB = { ph: abs8Plan(sp), i: -1, t0: Date.now(), pause: false, sp, done: [] }; awakeOn();
  const el = document.createElement('div'); el.id = 'guide'; el.className = 'guide'; document.body.appendChild(el); abs8Next(); AB.iv = setInterval(abs8Tick, 100);
}
function abs8Next() {
  if (!AB) return; const prev = AB.ph[AB.i]; if (prev && prev[0] === 'w') AB.done[prev[2]] = Math.min(30, AB.rep || 0);
  AB.i++; if (AB.i >= AB.ph.length) return abs8End(true); const [t, d, q] = AB.ph[AB.i], x = ABS8[q]; AB.end = Date.now() + d * 1000; AB.rep = 0; AB.c3 = 4;
  if (t === 'p') { say(`${q === 0 ? 'Abdos en 8 minutes. ' : ''}Exercice ${q + 1} : ${x.n}. Trente répétitions.`); beep(660, 200); }
  else if (t === 'w') { say('Go !'); beep(990, 300); haptic([30, 40, 30]); }
  else { say(`Pause, 30 secondes. Ensuite : ${ABS8[q + 1].n}.`); beep(660, 300); haptic(20); }
  abs8Draw();
}
function abs8Tick() {
  if (!AB || AB.pause) return; const [t, d, q] = AB.ph[AB.i], r = (AB.end - Date.now()) / 1000;
  if (t === 'w') { const cad = ABS8[q].cad * AB.sp, rep = Math.min(30, Math.floor((d - r) / cad) + 1); if (rep > AB.rep) { AB.rep = rep; beep(rep % 10 === 0 ? 1200 : 900, 40); if (rep === 10 || rep === 20) say(rep === 10 ? 'Dix' : 'Vingt'); if (rep === 25) say('Plus que cinq'); } }
  else if (r <= 3 && r > 0 && Math.ceil(r) < AB.c3) { AB.c3 = Math.ceil(r); beep(700, 90); }
  if (r <= 0) return abs8Next(); abs8Draw();
}
function abs8Draw() {
  const el = $('#guide'); if (!el || !AB) return; const [t, d, q] = AB.ph[AB.i], x = ABS8[q], r = Math.max(0, AB.pause ? AB.left / 1000 : (AB.end - Date.now()) / 1000), nx = ABS8[q + 1];
  el.className = 'guide ' + (t === 'w' ? 'w' : t === 'r' ? 'r' : '');
  el.innerHTML = `<div class="gtop"><button class="btn sm ghost" onclick="if(confirm('Arrêter la séance ?'))abs8End()">${ic('x')}</button><b>🔥 Abdos 8 min · ${q + 1}/8</b><span class="mu tiny">${mmss((Date.now() - AB.t0) / 1000)}</span></div>
    <div class="gph">${t === 'r' ? 'Pause' : esc(x.n)}</div>
    ${t === 'r' ? `<div class="gclock">${Math.ceil(r)}</div><div class="gnext">Ensuite : ${esc(nx.n)}</div><div style="display:flex;justify-content:center;transform:scale(1.8);margin:18px 0">${mvImg(nx.mv, 'thumb')}</div>`
      : `<div style="display:flex;justify-content:center;transform:scale(1.8);margin:18px 0">${mvImg(x.mv, 'thumb')}</div>${t === 'w' ? `<div class="gclock">${AB.rep}<span style="font-size:.4em;opacity:.6"> / 30</span></div>` : `<div class="gclock">${Math.ceil(r)}</div><div class="gnext">Mettez-vous en place</div>`}<p class="mu small" style="padding:0 24px;text-align:center;margin:0">${esc(x.how)}</p>`}
    <div class="pbar" style="margin:0 24px"><i style="width:${100 - r / d * 100}%"></i></div>
    <div class="row" style="justify-content:center;gap:6px">${ABS8.map((_, k) => `<span style="width:22px;height:6px;border-radius:3px;background:${k < q || (k === q && AB.done[k] != null) ? '#22c55e' : k === q ? '#f59e0b' : 'rgba(255,255,255,.18)'}"></span>`).join('')}</div>
    <div class="grid2" style="padding:0 24px"><button class="btn" onclick="abs8Pause()">${AB.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="abs8Next()">⏭ Passer</button></div>`;
}
function abs8Pause() { if (!AB) return; if (AB.pause) { AB.end = Date.now() + AB.left; AB.pause = false; } else { AB.left = AB.end - Date.now(); AB.pause = true; } abs8Draw(); }
function abs8End(full) {
  if (!AB) return; clearInterval(AB.iv); const a = AB, min = Math.max(1, Math.round((Date.now() - a.t0) / 60000)), cur = a.ph[a.i];
  if (cur && cur[0] === 'w' && a.done[cur[2]] == null) a.done[cur[2]] = Math.min(30, a.rep || 0);
  AB = null; awakeOff(); const el = $('#guide'); if (el) el.remove();
  const items = ABS8.map((x, q) => ({ mv: x.mv, n: x.n, rest: x.rest || 0, sets: [{ reps: a.done[q] || 30, done: a.done[q] != null && a.done[q] > 0 }] })).filter(it => it.sets[0].done);
  if (items.length >= 2) {
    addSession({ id: uid(), date: today(), ts: Date.now(), sport: 'muscu', nom: 'Abdos en 8 minutes (guidé)', dur: min, rpe: full ? 7 : 5, notes: full ? '' : 'Arrêtée avant la fin', items });
    if (full) { confetti(120); say('Bravo, c’est terminé !'); toast('🔥 Abdos en 8 minutes : séance enregistrée', 3500); } else toast('Séance enregistrée (' + items.length + ' exercices)');
  }
}

// ---------- accueil : calendrier du mois + suivi (séances, jours actifs, temps, km, objectif) ----------
function monthTrack(y, m) {
  const k0 = ymd(new Date(y, m, 1)), k1 = ymd(new Date(y, m + 1, 0)), L = S.sessions.filter(s => s.date >= k0 && s.date <= k1);
  const days = new Set(L.map(s => s.date)).size, min = L.reduce((a, s) => a + (+s.dur || 0), 0), km = L.reduce((a, s) => a + distKm(s), 0);
  const nd = new Date(y, m + 1, 0).getDate(), cur = y === new Date().getFullYear() && m === new Date().getMonth(), past = cur ? new Date().getDate() : nd;
  const goal = Math.round((+S.profile.jours || 3) * nd / 7), soFar = Math.round((+S.profile.jours || 3) * past / 7);
  const pk = ymd(new Date(y, m - 1, 1)), pk1 = ymd(new Date(y, m, 0)), pv = S.sessions.filter(s => s.date >= pk && s.date <= pk1), pvDays = new Set(pv.filter(s => +parseD(s.date).getDate() <= past).map(s => s.date)).size;
  return { n: L.length, days, min, km, goal, soFar, cur, pvDays };
}
function homeCal() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), t = monthTrack(y, m), pc = clamp(Math.round(t.days / Math.max(1, t.goal) * 100), 0, 100);
  const late = t.cur && t.days < t.soFar, st = (v, l) => `<div style="flex:1;text-align:center"><b style="font-size:18px">${v}</b><div class="mu tiny">${l}</div></div>`;
  return `<div class="card" style="padding:12px 12px 10px">${calendar()}
    <div class="row" style="margin-top:10px;gap:4px">${st(t.days + '/' + t.goal, 'jours actifs')}${st(t.n, 'séance' + (t.n > 1 ? 's' : ''))}${st(hmin(t.min) || '0 min', 'au total')}${t.km ? st(t.km.toFixed(t.km < 100 ? 1 : 0), 'km') : ''}</div>
    <div class="pbar" style="margin:10px 2px 4px"><i style="width:${pc}%"></i></div>
    <div class="mu tiny" style="text-align:center">${t.cur ? (t.days >= t.goal ? '🏆 Objectif du mois atteint !' : late ? `Un peu en retard : ${t.soFar - t.days} jour${t.soFar - t.days > 1 ? 's' : ''} à rattraper pour rester dans l’objectif` : '✅ Dans les temps pour l’objectif du mois') + (t.pvDays || t.days ? ` · ${t.days >= t.pvDays ? '▲' : '▼'} ${Math.abs(t.days - t.pvDays)} jour${Math.abs(t.days - t.pvDays) > 1 ? 's' : ''} vs le mois dernier à la même date` : '') : `Objectif : ${+S.profile.jours || 3} jours par semaine · ${pc} % atteint`} · touchez un jour pour le détail</div></div>`;
}
