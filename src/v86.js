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
  CAD = setInterval(() => { if (!document.querySelector(sel || '#restbar')) return cadOff(); if ((CT && CT.pause) || (typeof GD !== 'undefined' && GD && GD.pause)) return; beep(1250, 35); }, 60000 / spm);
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
    <div class="grid2">${num('ctK', 'Répétitions (×)', c.k)}${num('ctS', (c.r && c.k > 1 ? 'Effort · ' : '') + u.r.replace(/ \(.*/, '') + ' visé', c.spm)}${c.r && c.k > 1 ? num('ctS2', 'Récup · ' + u.r.replace(/ \(.*/, '') + ' visé', c.spmR ?? Math.max(u.lo, Math.round((c.spm || u.d) * .78))) : ''}
      <label class="f" style="margin:0">Durée de chaque<button class="in dur-b" style="width:100%" onclick="ctDur('w')">${mmss(Math.round(c.w * 60))}</button><input type="hidden" id="ctW" value="${c.w}"></label>
      <label class="f" style="margin:0">Récup entre<button class="in dur-b" style="width:100%" onclick="ctDur('r')">${c.r ? mmss(Math.round(c.r * 60)) : 'aucune'}</button><input type="hidden" id="ctR" value="${c.r}"></label></div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${[[1, 10, 0], [1, 20, 0], [1, 30, 0], [4, 5, 1], [3, 10, 2], [8, 1, 1], [6, 0.5, 0.5]].map(([k, w, r]) => `<button class="btn sm ghost" onclick="L.ctCfg={...L.ctCfg,k:${k},w:${w},r:${r},spm:+$('#ctS').value||L.ctCfg.spm};renderLive()">${k > 1 ? k + ' × ' : ''}${w < 1 ? w * 60 + ' s' : w + ' min'}${r ? ' / ' + (r < 1 ? r * 60 + ' s' : r + ' min') : ''}</button>`).join('')}</div>
    <div style="margin-top:10px">${profSvg(ctPh(c))}</div>
    <label class="row" style="gap:8px;margin-top:10px;font-size:13px"><input type="checkbox" id="ctB" ${S.cadBeep === false ? '' : 'checked'} style="width:20px;height:20px;accent-color:var(--ac)"> Bip au rythme visé (${esc(u.r.toLowerCase())})</label>
    <button class="btn pri w" style="margin-top:10px;min-height:54px;font-size:17px" onclick="ctGo()">${ic('play')}Démarrer : ${c.k > 1 ? c.k + ' × ' : ''}${restTxt(Math.round(c.w * 60))}${c.r && c.k > 1 ? ' / ' + restTxt(Math.round(c.r * 60)) : ''}</button>
    ${done.length ? `<div style="margin-top:10px">${done.map((x, q) => `<div class="row" style="gap:6px;align-items:flex-end;margin-top:6px"><span class="mu tiny" style="flex:1.4">✅ ${x.k > 1 ? x.k + ' × ' : ''}${restTxt(x.w)}${x.r ? ' / ' + restTxt(x.r) : ''}</span>
      <label class="f" style="margin:0;flex:1;font-size:11px">${u.c}<input class="in" style="margin:2px 0 0;padding:6px 8px" type="number" value="${x.cnt ?? ''}" onchange="L.cardio[${q}].cnt=+this.value||null;livePersist()"></label>
      <label class="f" style="margin:0;flex:1;font-size:11px">${u.r.replace(/ \(.*/, '')}<input class="in" style="margin:2px 0 0;padding:6px 8px" type="number" value="${x.spm ?? ''}" onchange="L.cardio[${q}].spm=+this.value||null;livePersist()"></label></div>`).join('')}</div>` : ''}</div>`;
}
function ctGo() {
  const u = cardUnit(), k = Math.min(50, Math.max(1, Math.round(+$('#ctK').value || 1))), w = Math.round(Math.min(240, Math.max(0.25, +$('#ctW').value || 1)) * 60), r = Math.round(Math.min(30, Math.max(0, +$('#ctR').value || 0)) * 60), spm = Math.round(+$('#ctS').value || 0);
  if (spm && (spm < u.lo || spm > u.hi) && !confirm(`${spm} ${u.r.toLowerCase()}, c’est inhabituel (souvent entre ${u.lo} et ${u.hi}). Continuer ?`)) return;
  const spmR = r && k > 1 ? Math.round(+(($('#ctS2') || {}).value) || 0) : 0;
  if (spm && spmR && spmR >= spm && !confirm(`Cadence de récup (${spmR}) ≥ cadence d’effort (${spm}) : la récup doit être plus facile. Continuer quand même ?`)) return;
  S.cadBeep = $('#ctB').checked; save(); L.ctCfg = { k, w: w / 60, r: r / 60, spm, spmR };
  const ph = []; for (let q = 0; q < k; q++) { ph.push(['w', w, q]); if (r && q < k - 1) ph.push(['r', r, q]); }
  const cad = v => v ? ` · cadence <b>${v}</b> ${esc(u.r.replace(/.*\(|\)/g, '').toLowerCase())}` : '';
  briefSheet(`${k > 1 ? k + ' × ' : ''}${restTxt(w)}${r && k > 1 ? ' / ' + restTxt(r) : ''}`, [
    ['🔥', `<b>Effort : ${restTxt(w)}</b>${k > 1 ? ' soutenu' : ' régulier'}${cad(spm)}`], ...(r && k > 1 ? [['😮‍💨', `<b>Récup : ${restTxt(r)}</b> facile, on souffle${cad(spmR)}`], ['🔁', `<b>${k} fois</b> · ${restTxt(ph.reduce((a, p) => a + p[1], 0))} au total`]] : []),
    ['💡', CT_TIP[L.sport] || 'Régulier du début à la fin.']], profSvg(ph.map(p => [p[0], p[1]])), () => ctRun({ u, k, w, r, spm, spmR, ph }));
}
const CT_TIP = { ergo: 'Jambes, puis dos, puis bras ; au retour : bras, dos, jambes. La force vient des jambes.', velo: 'Cadence souple, buste relâché, pédalez rond.', course: 'Foulée courte et légère, regard devant.', marche: 'Pas rapides, bras qui accompagnent.', natation: 'Expirez sous l’eau, allongez chaque mouvement.' };
function ctRun(c) { CT = { ...c, i: -1, pause: false, t0: Date.now() }; awakeOn(); ctNext(); CT.iv = setInterval(ctTick, 250); }
function ctNext() {
  CT.i++; if (CT.i >= CT.ph.length) return ctStop(true); const [t, d, q] = CT.ph[CT.i]; CT.end = Date.now() + d * 1000; CT.c3 = 4; CT.half = false;
  if (t === 'w') { say(`${CT.k > 1 ? `Répétition ${q + 1} sur ${CT.k}. ` : ''}C’est parti, ${sayDur(d)}${CT.spm ? `, rythme ${CT.spm}` : ''}.`); beep(990, 300); haptic([30, 40, 30]); if (CT.spm) cadOn(CT.spm, '#ctBox'); }
  else { cadOff(); say(`Récupère, ${sayDur(d)}${CT.spmR ? `, rythme ${CT.spmR}` : ''}.`); beep(660, 300); haptic(20); if (CT.spmR) cadOn(CT.spmR, '#ctBox'); }
  renderLive();
}
function ctTick() {
  if (!CT || CT.pause) return; const r = (CT.end - Date.now()) / 1000, [t, d] = CT.ph[CT.i];
  if (t === 'w' && !CT.half && d >= 60 && r <= d / 2) { CT.half = true; say('Moitié'); }
  if (t === 'w' && d >= 60 && Math.ceil(r) === 60 && !CT.m1) { CT.m1 = 1; say('Dernière minute'); } if (Math.ceil(r) > 60) CT.m1 = 0;
  if (r <= 3 && r > 0 && Math.ceil(r) < CT.c3) { CT.c3 = Math.ceil(r); beep(700, 90); }
  if (r <= 0) return ctNext();
  const pf = $('#ctProf'); if (pf && Math.floor(r) !== CT.lastPf) { CT.lastPf = Math.floor(r); pf.innerHTML = profSvg(CT.ph.map(p => [p[0], p[1]]), CT.ph.slice(0, CT.i).reduce((a, p) => a + p[1], 0) + (d - r), { legend: false }); }
  const el = $('#ctT'); if (el) { el.textContent = mmss(Math.ceil(r)); const b = $('#ctP'); if (b) b.style.width = (100 - r / d * 100) + '%'; } else if (!$('#live')) ctStop();
}
function ctInner() {
  const [t, d, q] = CT.ph[CT.i] || ['w', 1, 0], r = Math.max(0, CT.pause ? CT.left / 1000 : (CT.end - Date.now()) / 1000);
  return `<div class="row" style="justify-content:space-between"><b>${t === 'w' ? '🔥 Effort' : '😮‍💨 Récup'}${CT.k > 1 ? ` · ${q + 1}/${CT.k}` : ''}</b>${(t === 'w' ? CT.spm : CT.spmR) ? `<span class="pill ${t === 'w' ? 'ok' : ''}">🎵 ${t === 'w' ? CT.spm : CT.spmR} ${esc(CT.u.r.replace(/.*\(|\)/g, '').replace('Coups/min', 'coups/min').toLowerCase())}</span>` : ''}</div>
    <div class="bigclock" id="ctT" style="color:${t === 'w' ? '#2dd4bf' : '#a3e635'}">${mmss(Math.ceil(r))}</div><div class="pbar"><i id="ctP" style="width:${100 - r / d * 100}%"></i></div><div style="margin-top:8px" id="ctProf">${profSvg(CT.ph.map(p => [p[0], p[1]]), CT.ph.slice(0, CT.i).reduce((a, p) => a + p[1], 0) + (d - r), { legend: false })}</div>
    <div class="grid3" style="margin-top:10px"><button class="btn" onclick="ctPause()">${CT.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="ctNext()">⏭ Passer</button><button class="btn ghost" onclick="if(confirm('Arrêter le minuteur ?'))ctStop()">⏹ Stop</button></div>`;
}
function ctPause() { if (!CT) return; if (CT.pause) { CT.end = Date.now() + CT.left; CT.pause = false; } else { CT.left = CT.end - Date.now(); CT.pause = true; } renderLive(); }
function ctStop(done) {
  if (!CT) return; clearInterval(CT.iv); cadOff(); const c = CT, workDone = c.ph.slice(0, done ? c.ph.length : c.i).filter(p => p[0] === 'w').reduce((a, p) => a + p[1], 0) + (!done && c.ph[c.i] && c.ph[c.i][0] === 'w' ? c.ph[c.i][1] - Math.max(0, (c.end - Date.now()) / 1000) : 0);
  CT = null; if (L && workDone >= 20) { L.cardio = L.cardio || []; L.cardio.push({ k: c.k, w: c.w, r: c.r, spm: c.spm || null, spmR: c.spmR || null, cnt: c.spm ? Math.round(c.spm * workDone / 60) : null, sec: Math.round(workDone), full: !!done }); }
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
let HC_I = 0;
function homeCal() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), t = monthTrack(y, m), pc = clamp(Math.round(t.days / Math.max(1, t.goal) * 100), 0, 100);
  const late = t.cur && t.days < t.soFar, st = (v, l) => `<div style="flex:1;text-align:center"><b style="font-size:18px">${v}</b><div class="mu tiny">${l}</div></div>`;
  const s1 = `${calendar()}
    <div class="row" style="margin-top:10px;gap:4px">${st(t.days + '/' + t.goal, 'jours actifs')}${st(t.n, 'séance' + (t.n > 1 ? 's' : ''))}${st(hmin(t.min) || '0 min', 'au total')}${t.km ? st(t.km.toFixed(t.km < 100 ? 1 : 0), 'km') : ''}</div>
    <div class="pbar" style="margin:10px 2px 4px"><i style="width:${pc}%"></i></div>
    <div class="mu tiny" style="text-align:center">${t.cur ? (t.days >= t.goal ? '🏆 Objectif du mois atteint !' : late ? `Un peu en retard : ${t.soFar - t.days} jour${t.soFar - t.days > 1 ? 's' : ''} à rattraper pour rester dans l’objectif` : '✅ Dans les temps pour l’objectif du mois') + (t.pvDays || t.days ? ` · ${t.days >= t.pvDays ? '▲' : '▼'} ${Math.abs(t.days - t.pvDays)} jour${Math.abs(t.days - t.pvDays) > 1 ? 's' : ''} vs le mois dernier à la même date` : '') : `Objectif : ${+S.profile.jours || 3} jours par semaine · ${pc} % atteint`}</div>`;
  const slides = [['📅 Calendrier', s1], ['🏅 Par sport', hcSports(y, m)], ['📆 Semaine par semaine', hcWeeks(y, m)], ['📈 Tendances', hcTrends(y, m)], ['💪 Mes progrès', progHtml()]];
  return `<div class="hcar-w"><div class="hcar" id="hcar" onscroll="hcarDot(this)">${slides.map(([n, b], i) => `<div class="card hcs">${i ? `<div class="hc-t"><b>${n}</b><span class="mu tiny cap1">${i === 4 ? (PG_W === 28 ? '4' : '12') + ' dernières semaines' : new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span></div>` : ''}${b}</div>`).join('')}</div>
    <div class="hcdots">${slides.map(([n], i) => `<button aria-label="${esc(n)}" class="${i === HC_I ? 'on' : ''}" onclick="hcarGo(${i})"></button>`).join('')}</div>
    <div class="row" style="justify-content:center;gap:18px;margin-top:8px"><a class="mu small" style="cursor:pointer" onclick="go('sports',{t:'histo'})">📜 Toutes mes séances</a><a class="mu small" style="cursor:pointer" onclick="go('sports',{t:'apercu'})">💪 Mes progrès</a></div></div>`;
}
function hcarInit() { const c = $('#hcar'); if (!c) return; if (HC_I) { c.style.scrollBehavior = 'auto'; c.scrollLeft = HC_I * c.clientWidth; c.style.scrollBehavior = ''; } hcarFit(); }
function hcarFit() { const c = $('#hcar'); if (!c) return; const s = c.children[HC_I]; if (!s) return; const h = s.offsetHeight; if (Math.abs((parseFloat(c.style.height) || 0) - h) > 1) c.style.height = h + 'px'; }
let HC_T = 0;
// Le changement de hauteur n'a lieu qu'une fois le glissement terminé : le modifier en plein geste faisait sauter la page sur iPhone.
function hcarDot(c) { const i = Math.round(c.scrollLeft / Math.max(1, c.clientWidth)); if (i !== HC_I) { HC_I = i; haptic(5); $$('.hcdots button').forEach((b, k) => b.classList.toggle('on', k === i)); } clearTimeout(HC_T); HC_T = setTimeout(hcarFit, 160); }
function hcarGo(i) { const c = $('#hcar'); if (c) c.scrollTo({ left: i * c.clientWidth, behavior: 'smooth' }); }
const hcRange = (y, m) => [ymd(new Date(y, m, 1)), ymd(new Date(y, m + 1, 0))];
const hcBar = (v, mx, c) => `<div style="height:8px;border-radius:4px;background:rgba(127,127,127,.15);overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:${mx ? Math.max(3, v / mx * 100) : 0}%;background:${c}"></i></div>`;
function hcSports(y, m) {
  const [a, b] = hcRange(y, m), L = S.sessions.filter(s => s.date >= a && s.date <= b), by = {};
  L.forEach(s => { const o = by[s.sport] = by[s.sport] || { n: 0, min: 0, km: 0 }; o.n++; o.min += +s.dur || 0; o.km += distKm(s); });
  const E = Object.entries(by).sort((p, q) => q[1].min - p[1].min), mx = Math.max(1, ...E.map(e => e[1].min));
  if (!E.length) return '<div class="mu small" style="padding:30px 0;text-align:center">Aucune séance ce mois-ci.</div>';
  return E.map(([k, o]) => { const sp = SPORTS[k] || SPORTS.autre; return `<div style="margin:10px 0"><div class="row" style="justify-content:space-between"><b>${sp.ic} ${esc(sp.nom)}</b><span class="mu small">${o.n} séance${o.n > 1 ? 's' : ''} · ${hmin(o.min)}${o.km ? ' · ' + o.km.toFixed(1).replace('.', ',') + ' km' : ''}</span></div>${hcBar(o.min, mx, sp.c)}</div>`; }).join('')
    + `<div class="mu tiny" style="margin-top:8px">Part du temps : ${E.map(([k, o]) => `${(SPORTS[k] || SPORTS.autre).ic} ${Math.round(o.min / Math.max(1, E.reduce((x, e) => x + e[1].min, 0)) * 100)} %`).join(' · ')}</div>`;
}
function hcWeeks(y, m) {
  const goal = +S.profile.jours || 3, d0 = monday(new Date(y, m, 1)), out = [];
  for (let w = 0; w < 6; w++) { const a = new Date(d0); a.setDate(a.getDate() + 7 * w); if (a.getMonth() !== m && a > new Date(y, m, 1)) break; const days = [...Array(7)].map((_, i) => { const d = new Date(a); d.setDate(d.getDate() + i); return ymd(d); });
    const L = S.sessions.filter(s => days.includes(s.date)), act = new Set(L.map(s => s.date)).size, min = L.reduce((x, s) => x + (+s.dur || 0), 0), fut = days[0] > today();
    out.push(`<div style="margin:9px 0"><div class="row" style="justify-content:space-between"><b>Sem. du ${parseD(days[0]).getDate()} ${parseD(days[0]).toLocaleDateString('fr-FR', { month: 'short' })}</b><span class="mu small">${fut ? 'à venir' : `${act}/${goal} jours · ${hmin(min) || '0 min'}`}${!fut && act >= goal ? ' ✅' : ''}</span></div>
      <div class="row" style="gap:3px;margin-top:4px">${days.map(d => { const n = S.sessions.filter(s => s.date === d), c = n.length ? (SPORTS[n[0].sport] || SPORTS.autre).c : d === today() ? 'rgba(34,197,94,.35)' : 'rgba(127,127,127,.15)'; return `<i style="flex:1;height:10px;border-radius:3px;background:${c};opacity:${parseD(d).getMonth() === m ? 1 : .35}"></i>`; }).join('')}</div></div>`); }
  return out.join('') + `<div class="mu tiny" style="margin-top:6px">Objectif : ${goal} jours actifs par semaine (modifiable dans le profil).</div>`;
}
// courbe lissée (aire) : valeurs + étiquettes, ligne de moyenne en pointillés
function lineSvg(vals, labs, opt = {}) {
  const W = 320, H = opt.h || 110, top = 16, bot = 16, n = vals.length; if (n < 2) return '';
  const mx = Math.max(1, ...vals) * 1.1, X = i => 8 + i * (W - 16) / (n - 1), Y = v => top + (H - top - bot) * (1 - v / mx);
  const P = vals.map((v, i) => [X(i), Y(v)]);
  let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${Math.min(H - bot, p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${Math.min(H - bot, p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`; }
  const avg = vals.reduce((a, v) => a + v, 0) / n, c = opt.c || 'var(--ac)', id = 'g' + Math.random().toString(36).slice(2, 7), last = P[n - 1];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;color:var(--tx);overflow:visible"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${last[0].toFixed(1)},${H - bot} L${P[0][0].toFixed(1)},${H - bot} Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="8" x2="${W - 8}" y1="${Y(avg).toFixed(1)}" y2="${Y(avg).toFixed(1)}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 4"/><text x="10" y="${(Y(avg) + 12).toFixed(1)}" font-size="9" text-anchor="start" fill="currentColor" opacity=".6">moyenne ${opt.fmt ? opt.fmt(avg) : Math.round(avg)}</text>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4" fill="${c}"/><text x="${last[0].toFixed(1)}" y="${(last[1] - 8).toFixed(1)}" font-size="10" font-weight="700" text-anchor="end" fill="currentColor">${opt.fmt ? opt.fmt(vals[n - 1]) : vals[n - 1]}${opt.live ? ' (en cours)' : ''}</text>
    ${labs.map((l, i) => l ? `<text x="${X(i).toFixed(1)}" y="${H - 3}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".55">${l}</text>` : '').join('')}</svg>`;
}
const sparkSvg = (v, up) => { if (v.length < 2) return ''; const mx = Math.max(...v), mn = Math.min(...v), W = 64, H = 22, P = v.map((x, i) => `${(i * W / (v.length - 1)).toFixed(1)},${(H - 3 - (mx > mn ? (x - mn) / (mx - mn) : .5) * (H - 6)).toFixed(1)}`);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="flex:0 0 auto"><polyline points="${P.join(' ')}" fill="none" stroke="${up ? 'var(--ac2)' : 'var(--mu)'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };
function hcTrends(y, m) {
  // 12 semaines jusqu’à la fin du mois affiché (ou aujourd’hui)
  const end = new Date(Math.min(Date.now(), new Date(y, m + 1, 0).getTime())), mon = monday(end), W = [];
  for (let k = 11; k >= 0; k--) { const a = new Date(mon); a.setDate(a.getDate() - 7 * k); const b = new Date(a); b.setDate(b.getDate() + 6); const A = ymd(a), B = ymd(b), L = S.sessions.filter(s => s.date >= A && s.date <= B); W.push({ a, min: L.reduce((x, s) => x + (+s.dur || 0), 0), days: new Set(L.map(s => s.date)).size }); }
  const [a0, b0] = hcRange(y, m), L = S.sessions.filter(s => s.date >= a0 && s.date <= b0), rpe = L.filter(s => s.rpe), long = [...L].sort((p, q) => (+q.dur || 0) - (+p.dur || 0))[0], far = [...L].sort((p, q) => distKm(q) - distKm(p))[0];
  let prs = 0; L.forEach(s => { try { prs += sessStats(s).prs.length; } catch (e) {} });
  const avg = a => a.length ? a.reduce((x, v) => x + v, 0) / a.length : 0, l4 = avg(W.slice(8).map(w => w.min)), p8 = avg(W.slice(0, 8).map(w => w.min));
  return `<div class="mu tiny" style="margin:2px 0 4px">Temps d’entraînement par semaine (12 semaines)</div>
    ${lineSvg(W.map(w => w.min), W.map((w, i) => i % 3 === 0 || i === 11 ? `${w.a.getDate()}/${w.a.getMonth() + 1}` : ''), { fmt: v => hmin(Math.round(v)) || '0', live: ymd(end) === today() && new Date().getDay() !== 0 })}
    <div class="grid2" style="margin-top:10px;gap:8px">
      <div class="kpi"><b>${p8 ? (l4 >= p8 ? '▲ ' : '▼ ') + Math.abs(Math.round((l4 / p8 - 1) * 100)) + ' %' : '—'}</b><div class="mu tiny">4 dernières semaines vs les 8 d’avant</div></div>
      <div class="kpi"><b>${rpe.length ? avg(rpe.map(s => +s.rpe)).toFixed(1) + '/10' : '—'}</b><div class="mu tiny">effort moyen ressenti</div></div>
      <div class="kpi"><b>${prs || '—'}</b><div class="mu tiny">record${prs > 1 ? 's' : ''} battu${prs > 1 ? 's' : ''} ce mois</div></div>
      <div class="kpi"><b>${long ? hmin(+long.dur || 0) : '—'}</b><div class="mu tiny">plus longue séance${long ? ' · ' + (SPORTS[long.sport] || SPORTS.autre).ic : ''}</div></div>
      ${far && distKm(far) ? `<div class="kpi" style="grid-column:1/-1"><b>${distKm(far).toFixed(1).replace('.', ',')} km</b><div class="mu tiny">plus longue distance · ${(SPORTS[far.sport] || SPORTS.autre).ic} ${esc(far.nom || '')}</div></div>` : ''}</div>`;
}

// ---------- même charge depuis des semaines alors que tout est réussi : il faut augmenter ----------
function stuckOf(mv) {
  const H0 = mvHistory(mv, 8).filter(h => daysSince(h.s.date) <= 56); if (H0.length < 3) return null;
  const top = h => { const d = h.it.sets.filter(z => z.done && z.w !== 'E'); return { kg: Math.max(0, ...d.map(z => +z.kg || 0)), r: Math.min(...d.map(z => z.sec != null ? +z.sec || 0 : +z.reps || 0)) }; };
  const T0 = H0.map(top); let n = 1; while (n < H0.length && T0[n].kg === T0[0].kg && T0[n].r === T0[0].r) n++; // séances d’affilée identiques, en partant de la plus récente
  const H = H0.slice(0, n), T = T0.slice(0, n), span = daysSince(H.at(-1).s.date) - daysSince(H[0].s.date);
  if (n < 3 || span < 13 || daysSince(H[0].s.date) > 21 || !H.every(success)) return null;
  return { mv, kg: T[0].kg, r: T[0].r, n, weeks: Math.round(span / 7) + 1, timed: H[0].it.sets.some(z => z.sec != null) };
}
function stuckLifts() { const seen = new Set(); return S.sessions.filter(s => daysSince(s.date) <= 21).flatMap(s => (s.items || []).map(i => i.mv)).filter(mv => !seen.has(mv) && seen.add(mv)).map(stuckOf).filter(Boolean); }
function stuckCard() {
  const L0 = stuckLifts().slice(0, 2); if (!L0.length) return '';
  return `<div class="card" style="border-color:rgba(34,197,94,.55)"><b>🚀 Vous pouvez augmenter</b>${L0.map(x => { const H = mvHistory(x.mv, 1), tg = +H[0].it.target || x.r, sg = suggest(x.mv, tg, x.timed) || {};
    const nxt = sg.kg != null && sg.kg > x.kg ? `passez à <b>${kgTxt(sg.kg)} kg</b>${sg.reps ? ' × ' + sg.reps : ''}` : sg.reps ? `visez <b>${sg.reps} répétitions</b>${x.kg ? ' à ' + kgTxt(x.kg) + ' kg' : ''}` : sg.sec ? `tenez <b>${sg.sec} s</b>` : 'ajoutez un peu de charge ou une répétition';
    return `<div class="mu small" style="margin-top:6px;line-height:1.5"><b>${esc(mvName({ mv: x.mv }))}</b> : ${x.n} séances d’affilée (${x.weeks} semaines) ${x.kg ? 'à ' + kgTxt(x.kg) + ' kg × ' + x.r : x.timed ? 'à ' + x.r + ' s' : 'à ' + x.r + ' répétitions'}, toutes les séries réussies → ${nxt}.</div>`; }).join('')}
    <div class="mu tiny" style="margin-top:6px">Sans hausse régulière, le corps arrête de progresser. La séance du programme vous proposera déjà ces charges.</div></div>`;
}

// ---------- mes progrès : chaque exercice sur 4 ou 12 semaines (avec ou sans charge) ----------
let PG_W = 28;
function progOf(mv, days) {
  const pts = []; [...S.sessions].filter(s => daysSince(s.date) <= days).sort((a, b) => a.date.localeCompare(b.date)).forEach(s => (s.items || []).filter(i => i.mv === mv).forEach(it => {
    const d = it.sets.filter(z => z.done && z.w !== 'E'); if (!d.length) return; const kg = d.filter(z => +z.kg && +z.reps);
    if (kg.length) { const b = kg.reduce((p, z) => e1rm(+z.kg, +z.reps) > e1rm(+p.kg, +p.reps) ? z : p); pts.push({ v: e1rm(+b.kg, +b.reps), t: `${kgTxt(+b.kg)} kg × ${b.reps}`, kg: 1 }); }
    else { const tm = d.some(z => z.sec != null), v = Math.max(...d.map(z => tm ? +z.sec || 0 : +z.reps || 0)); if (v) pts.push({ v, t: tm ? v + ' s' : v + ' rép.', kg: 0 }); }
  }));
  if (pts.length < 2) return null; const a = pts[0], b = pts.slice(-2).reduce((p, q) => q.v >= p.v ? q : p);
  return { mv, n: pts.length, a, b, pts: pts.map(p => p.v), pc: Math.round((b.v / a.v - 1) * 100) };
}
function progList(days) { const c = {}; S.sessions.filter(s => daysSince(s.date) <= days).forEach(s => (s.items || []).forEach(it => { if (it.sets.some(z => z.done)) c[it.mv] = (c[it.mv] || 0) + 1; })); return Object.keys(c).filter(m => c[m] >= 2).sort((x, y) => c[y] - c[x]).slice(0, 10).map(m => progOf(m, days)).filter(Boolean); }
function progHtml() {
  const L0 = progList(PG_W), sw = `<div class="seg" style="margin:4px 0 8px">${[[28, '4 semaines'], [84, '12 semaines']].map(([k, l]) => `<button class="${PG_W === k ? 'on' : ''}" onclick="PG_W=${k};render()">${l}</button>`).join('')}</div>`;
  if (!L0.length) return sw + '<div class="mu small" style="padding:24px 8px;text-align:center">Faites au moins 2 séances avec le même exercice : vous verrez ici ce qui progresse, ce qui stagne et ce qui baisse.</div>';
  const row = x => `<button class="li" style="padding:8px 4px" onclick="openMv('${x.mv}')"><span class="t"><b>${esc(mvName({ mv: x.mv }))}</b><small>${esc(x.a.t)} → ${esc(x.b.t)} · ${x.n} séances</small></span>${sparkSvg(x.pts, x.pc >= 2)}<b style="color:${x.pc >= 2 ? 'var(--ac2)' : x.pc <= -3 ? '#fb7185' : 'var(--mu)'}">${x.pc > 0 ? '+' : ''}${x.pc} %</b></button>`;
  const up = L0.filter(x => x.pc >= 2), flat = L0.filter(x => x.pc > -3 && x.pc < 2), down = L0.filter(x => x.pc <= -3), g = (t, A) => A.length ? `<div class="mu tiny" style="margin:8px 0 2px;font-weight:700">${t}</div>${A.map(row).join('')}` : '';
  return sw + `<div class="mu tiny">Comparaison de la première séance de la période avec vos 2 dernières. Avec charge : la force estimée (1RM), donc comparable même si les répétitions changent.</div>`
    + g(`📈 Progresse (${up.length})`, up) + g(`➖ Stable (${flat.length}) : pensez à augmenter`, flat) + g(`📉 En baisse (${down.length}) : fatigue, pause ou technique ?`, down)
    + `<button class="btn sm ghost w" style="margin-top:8px" onclick="go('charges')">📈 Voir les courbes de charges</button>`;
}
// Rotation / redimensionnement : on recale le carrousel sur la bonne diapo
addEventListener('resize', () => { const c = $('#hcar'); if (!c) return; c.style.scrollBehavior = 'auto'; c.scrollLeft = HC_I * c.clientWidth; c.style.scrollBehavior = ''; clearTimeout(HC_T); HC_T = setTimeout(hcarFit, 160); });
