// ===================== Tous les chronos (repos, rameur, abdos, cardio guidé, tempo, fin de chrono) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// ---------- analyse du repos pris ----------
function restAdvice(i, j, taken, planned) {
  if (!L || !L.items[i]) return; const it = L.items[i], m = mvById(it.mv), O = RX_OBJ[S.profile.obj] || RX_OBJ.forme, rx = it.rx0 || planned || O.rest;
  const left = it.sets.filter(z => !z.done).length, exLeft = L.items.slice(i + 1).filter(x => x.sets.some(z => !z.done)).length, total = L.items.reduce((a, x) => a + x.sets.filter(z => !z.done).length, 0);
  if (!total || taken >= rx * .75) return;
  const d = it.sets.filter(z => z.done && z.w !== 'E' && +z.reps), drop = d.length >= 2 && +d[0].reps ? (d[0].reps - d.at(-1).reps) / d[0].reps : 0, trend = d.length >= 2 ? ` (${d[0].reps} → ${d.at(-1).reps} rép.)` : '';
  const ns = nextSet(i, j), nx = ns ? L.items[ns[0]] : null, nm = nx ? mvById(nx.mv) : null, other = nx && ns[0] !== i && nm && m && !(nm.pk || []).some(k => (m.pk || []).includes(k));
  const reste = `Il reste ${left ? left + ' série' + (left > 1 ? 's' : '') + ' de cet exercice' : 'aucune série de cet exercice'}${exLeft ? ` et ${exLeft} exercice${exLeft > 1 ? 's' : ''}` : ''}.`;
  let msg;
  if (other && !left) msg = `✅ Repos court (${taken} s) mais sans souci : le prochain exercice (${mvName(nx)}) fait travailler d’autres muscles. ${reste}`;
  else if (['poids', 'endurance', 'forme'].includes(S.profile.obj) && !(isPoly(m) && +((it.sets[0] || {}).kg) > 0 && drop > .15))
    msg = drop > .2 ? `⚠️ Repos court (${taken} s) : bien pour la dépense, mais tes répétitions chutent${trend}. Prends 15 à 30 s de plus pour garder des séries de qualité. ${reste}`
      : `✅ Repos court (${taken} s) : c’est bon pour ton objectif ${O.n} (cœur plus sollicité, plus de calories), tant que tes répétitions tiennent${trend}. ${reste}`;
  else msg = `⚠️ Repos court : ${taken} s au lieu d’environ ${restTxt(rx)}. En ${O.n}${isPoly(m) ? ' sur un gros exercice' : ''}, le muscle a besoin de ce temps pour refaire autant de répétitions à la même charge${drop > .1 ? ` : elles baissent déjà${trend}` : ''}. ${reste} Reprends au moins ${restTxt(Math.round(rx * .8 / 15) * 15)} pour ne pas perdre en qualité.`;
  toast(msg, 7000);
}
function restSkip() { const r = rest; if (!r) return; const taken = Math.max(0, Math.round((Date.now() - r.start) / 1000)); restStop(); if (r.i != null) restAdvice(r.i, r.j, taken, r.tot); }
// repos beaucoup trop long : une remarque, une fois par séance
function restCheckLong(i, j) {
  if (!L || L.longWarn) return; const it = L.items[i], z = it.sets[j], prev = Math.max(0, ...L.items.flatMap(x => x.sets.filter(q => q.done && q.t && q !== z).map(q => q.t))); if (!prev) return;
  const rx = it.rx0 || it.rest || 90, taken = Math.round((Date.now() - prev) / 1000 - workSec(z));
  if (taken > Math.max(240, rx * 2.5)) { L.longWarn = 1; toast(`⏳ Repos long (${restTxt(Math.round(taken / 15) * 15)}) : les muscles refroidissent et la séance s’allonge. Pour ton objectif, ${restTxt(rx)} suffisent ; garde ton téléphone pour le chrono 😉`, 6000); }
}
function quickTimer(sec) {
  sheet(`<h2>⏱ Chrono de repos</h2><div class="bigclock" id="qtC">${mmss(sec || 90)}</div><div class="grid3">${[60, 90, 120, 180, 240, 300].map(s => `<button class="btn" onclick="quickTimerGo(${s})">${restTxt(s)}</button>`).join('')}</div><p class="mu tiny" style="text-align:center;margin-top:10px">Bip à 3 s de la fin, l’écran reste allumé.</p>`);
}
function quickTimerGo(sec) { clearInterval(window.__qt); awakeOn(); let r = sec; window.__qtEnd = Date.now() + sec * 1000; beep(880, 120); window.__qt = setInterval(() => { r--; const c = $('#qtC'); if (!c) { clearInterval(window.__qt); return awakeOff(); } c.textContent = mmss(Math.max(0, r)); if (r <= 3 && r > 0) beep(660, 100); if (r <= 0) { clearInterval(window.__qt); beep(990, 500); haptic([40, 60, 40]); say('Repos terminé'); awakeOff(); } }, 1000); }
function guideSheet() {
  const V = perf().vma || null; // même VMA que la page Entraînement (test, saisie ou profil coureur)
  sheet(`<h2>🎧 Cardio guidé à la voix</h2><p class="mu small">Téléphone dans la poche : la voix annonce chaque changement (« Accélère ! », « Récupère », tours restants). L’écran reste allumé.</p>
    <button class="li" onclick="closeSheet();abdosSheet()"><span class="em">🔥</span><span class="t"><b>Abdos en 8 minutes</b><small>8 exercices × 30 reps comptés au rythme · ≈ 8 min</small></span>${ic('play')}</button>
    <button class="li" onclick="closeSheet();startLive({sport:'ergo',nom:'Rameur',items:null,blocks:[]})"><span class="em">⏳</span><span class="t"><b>Rameur, vélo… : je choisis ma durée</b><small>Compte à rebours de 1 à 240 min, répétitions, récup, cadence</small></span>${ic('right')}</button>
    ${GUIDES.map(g => `<button class="li" onclick="guideStart('${g.id}')"><span class="em">${g.ic}</span><span class="t"><b>${g.n}</b><small>${g.d}${g.run && V ? ` · rapide à ${pace(60 / (V * g.run))}/km` : ''} · ${Math.round((g.wu + g.cd + g.k * (g.w + g.r)) / 60)} min</small></span>${ic('play')}</button>`).join('')}
    <details class="card"><summary><b>✍️ Personnalisé</b></summary><div class="grid3" style="margin-top:8px"><label class="f">Effort (s)<input class="in" type="number" id="gw" value="40"></label><label class="f">Repos (s)<input class="in" type="number" id="gr" value="20"></label><label class="f">Tours<input class="in" type="number" id="gk" value="8"></label></div><button class="btn pri w" onclick="guideStart('perso')">${ic('play')}Lancer</button></details>`);
}
async function guideStart(id) {
  let g = GUIDES.find(x => x.id === id); if (id === 'perso') g = { id, n: 'Intervalles perso', ic: '✍️', sp: 'hiit', w: +$('#gw').value || 40, r: +$('#gr').value || 20, k: +$('#gk').value || 8, wu: 120, cd: 60 };
  const gr = guideRisk(g); if (gr && !await ask('⚠️ ' + gr + '\n\nLancer quand même ?')) return;
  const V = perf().vma || null, pc = g.run && V ? ` · allure <b>${pace(60 / (V * g.run))}</b> au km` : '', cd = (v) => g.cad ? ` · cadence <b>${v}</b> ${g.cad[2]}` : '';
  const tot = g.wu + g.k * g.w + (g.k - 1) * (g.r || 0) + g.cd, phs = [['wu', g.wu], ...Array.from({ length: g.k }, (_, i) => [['w', g.w], ...(g.r && i < g.k - 1 ? [['r', g.r]] : [])]).flat(), ['cd', g.cd]];
  briefSheet(`${g.ic} ${g.n} · ≈ ${Math.round(tot / 60)} min`, [['🚶', `<b>Échauffement : ${restTxt(g.wu)}</b> tranquille`], ['🔥', `<b>Effort : ${restTxt(g.w)}</b>${g.sp === 'hiit' ? ' à fond' : ' soutenu'}${pc}${cd(g.cad && g.cad[0])}`], ...(g.r ? [['😮‍💨', `<b>Récup : ${restTxt(g.r)}</b> facile${cd(g.cad && g.cad[1])}`]] : []), ['🔁', `<b>${g.k} fois</b>, puis ${restTxt(g.cd)} de retour au calme`]], profSvg(phs), () => guideRun(g));
}
function guideRun(g) {
  const ph = [['Échauffement', g.wu, 'wu']]; for (let i = 0; i < g.k; i++) { ph.push([`Effort ${i + 1}/${g.k}`, g.w, 'w', i]); if (g.r && i < g.k - 1) ph.push(['Récupération', g.r, 'r', i]); } ph.push(['Retour au calme', g.cd, 'cd']);
  GD = { g, ph, i: -1, t0: Date.now(), pause: false }; awakeOn();
  const el = document.createElement('div'); el.id = 'guide'; el.className = 'guide'; document.body.appendChild(el); guideNext();
  GD.iv = setInterval(guideTick, 250);
}
function guideNext() {
  GD.i++; if (GD.i >= GD.ph.length) return guideEnd(true); const [n, d, t, k] = GD.ph[GD.i]; GD.end = Date.now() + d * 1000; GD.half = false; GD.c3 = 4;
  const g = GD.g, V = perf().vma || null, pc = t === 'w' && g.run && V ? ` à ${pace(60 / (V * g.run))} au kilo` : '';
  const left = g.k - (k || 0), cz = g.cad ? (t === 'w' ? `, cadence ${g.cad[0]}` : t === 'r' ? `, cadence ${g.cad[1]}` : '') : ''; cadOff(); if (g.cad && (t === 'w' || t === 'r')) cadOn(t === 'w' ? g.cad[0] : g.cad[1], '#guide');
  say(t === 'w' ? `${k === 0 ? 'C’est parti' : 'Accélère'} ! ${sayDur(d)}${pc}${cz}.${left === 1 ? ' Dernier effort, donne tout !' : left <= 3 ? ` Plus que ${left}.` : ''}` : t === 'r' ? `Récupère. ${sayDur(d)}${cz}.` : t === 'wu' ? `Échauffement, ${sayDur(d)}, tranquille.` : 'Retour au calme. Bravo !');
  beep(t === 'w' ? 990 : 660, 300); haptic(t === 'w' ? [30, 40, 30] : 20); guideDraw();
}
function guideTick() {
  if (!GD || GD.pause) return; const r = (GD.end - Date.now()) / 1000, d = GD.ph[GD.i][1];
  if (!GD.half && d >= 40 && r <= d / 2) { GD.half = true; say('Moitié'); }
  if (r <= 3 && r > 0 && Math.ceil(r) < GD.c3) { GD.c3 = Math.ceil(r); beep(700, 90); if (GD.c3 === 3) say('3, 2, 1'); }
  if (r <= 0) return guideNext(); guideDraw();
}
function guideDraw() {
  const el = $('#guide'); if (!el || !GD) return; const [n, d, t] = GD.ph[GD.i], r = Math.max(0, (GD.end - Date.now()) / 1000), nx = GD.ph[GD.i + 1];
  el.className = 'guide ' + t; el.innerHTML = `<div class="gtop"><button class="btn sm ghost" onclick="ask('Arrêter la séance ?').then(o=>{if(o){guideEnd()}})">${ic('x')}</button><b>${GD.g.ic} ${esc(GD.g.n)}</b><span class="mu tiny">${mmss((Date.now() - GD.t0) / 1000)}</span></div>
    <div class="gph">${esc(n)}${GD.g.cad && (t === 'w' || t === 'r') ? `<div style="font-size:16px;opacity:.85;margin-top:4px">🎵 ${t === 'w' ? GD.g.cad[0] : GD.g.cad[1]} ${GD.g.cad[2]}</div>` : ''}</div><div class="gclock">${mmss(Math.ceil(r))}</div><div class="pbar" style="margin:0 24px"><i style="width:${100 - r / d * 100}%"></i></div>
    <div style="padding:0 24px">${profSvg(GD.ph.map(p => [p[2], p[1]]), GD.ph.slice(0, GD.i).reduce((a, p) => a + p[1], 0) + (d - r), { legend: false, h: 56 })}</div>
    <div class="gnext">${nx ? 'Ensuite : ' + esc(nx[0]) + ' · ' + restTxt(nx[1]) : 'Dernière étape'}</div>
    <div class="grid2" style="padding:0 24px"><button class="btn" onclick="guidePause()">${GD.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="guideNext()">⏭ Passer</button></div>`;
}
// pause / reprise commune à tous les chronos à étapes (rameur, abdos 8 min, cardio guidé) : on garde le temps restant
function tmToggle(o) { if (o.pause) { o.end = Date.now() + o.left; o.pause = false; } else { o.left = o.end - Date.now(); o.pause = true; } }
function guidePause() { if (!GD) return; tmToggle(GD); guideDraw(); }
function guideEnd(done) {
  if (!GD) return; clearInterval(GD.iv); const g = GD.g, prof = GD.ph.map(p => [p[2], p[1]]), min = Math.max(1, Math.round((Date.now() - GD.t0) / 60000)); GD = null; awakeOff(); const el = $('#guide'); if (el) el.remove();
  if (min >= 3) { addSession({ id: uid(), date: today(), ts: Date.now(), sport: SPORTS[g.sp] ? g.sp : 'hiit', nom: `${g.n} (guidé)`, dur: min, rpe: done ? 8 : 6, notes: done ? '' : 'Arrêtée avant la fin', prof, blocks: [{ t: g.n, d: `${g.k} × ${g.w} s / ${g.r} s`, done: !!done }] }); if (done) confetti(120); }
}
// courir / marcher guidé à la voix (programme débutant)
function guideWalkRun(c, m, k) { const g = { id: 'wr', n: `${k} × ${c} min course${m ? ' / ' + m + ' min marche' : ''}`, ic: '🏃‍♀️', sp: 'course', w: c * 60, r: m * 60, k, wu: 300, cd: 300 }; GUIDES.push(g); guideStart('wr'); GUIDES.pop(); }
// cardio guidé : prévenir si les genoux / chevilles sont à ménager
function guideRisk(g) { const pz = lowerRisk(); if (!pz.length && (!S.health || !S.health.done)) return ''; return (g.sp === 'course' || g.sp === 'hiit') && pz.length ? `${pz.map(z => ZONES[z]).join(', ')} à ménager : préfère le vélo ou le rameur, sans sauts.` : medHigh() ? 'Effort intense : uniquement avec l’accord de ton médecin.' : ''; }
function tempoParse(t) { const c = tempoCode(t); if (!c) return null; return c.split('-').map(x => x === 'X' ? .6 : +x); }
function tempoLabel(t, long) {
  const p = tempoParse(t), c = tempoCode(t); if (!p) return '';
  const d = v => v === .6 ? 'explosive' : v + ' s';
  return long ? `Tempo ${c} : descente ${d(p[0])}${p[1] ? ` · pause en bas ${p[1]} s` : ''} · montée ${d(p[2])}${p[3] ? ` · pause en haut ${p[3]} s` : ''}` : `🎵 ${c}`;
}
function tempoRow(i) {
  const it = L.items[i]; if (!it || !it.sets || it.sets.every(z => z.sec != null)) return '';
  if (!it.tempo) return `<div class="tempo-row"><button class="btn sm ghost" onclick="tempoSet(${i})">🎵 Ajouter un tempo</button></div>`;
  const c = tempoCycle(it.tempo), r = +(it.sets.find(z => !z.done) || it.sets[0] || {}).reps || it.target || 0;
  return `<div class="tempo-row"><span class="pill ok" onclick="tempoSet(${i})" style="cursor:pointer" title="Changer le tempo">${tempoLabel(it.tempo)}</span><span class="mu tiny">${tempoLabel(it.tempo, 1).replace(/^Tempo [^:]+: /, '')}${r ? ` · ⏱ ${Math.round(r * c)} s sous tension` : ''}</span><button class="btn sm ghost" onclick="tempoHelp('${it.tempo}')" aria-label="Comprendre le tempo">❓</button><button class="btn sm" onclick="tempoGo(${i})">▶ Métronome</button></div>`;
}
function tempoSet(i) {
  const it = L.items[i];
  sheet(`<h2>🎵 Tempo · ${esc(mvName(it))}</h2><p class="mu small">4 chiffres : <b>descente</b> · <b>pause en bas</b> · <b>montée</b> · <b>pause en haut</b> (X = explosive). Ex. 3-1-1-0 : 3 s pour descendre, 1 s arrêté en bas, 1 s pour remonter.</p>
    <div class="chips" style="flex-wrap:wrap;margin:8px 0">${TEMPO_PRESETS.map(t => `<button class="chip ${tempoCode(it.tempo) === t ? 'on' : ''}" onclick="tempoPick(${i},'${t}')">${t}</button>`).join('')}<button class="chip" onclick="tempoPick(${i},'')">Aucun</button></div>
    <button class="btn sm ghost" onclick="tempoHelp(tempoCode($('#tpC').value)||'${tempoCode(it.tempo) || '3-1-1-0'}')">▶ Voir l’animation du tempo</button>
    <label class="f">Ou le tien<input class="in" id="tpC" placeholder="3-1-2-0" value="${esc(tempoCode(it.tempo))}"></label><button class="btn pri w" onclick="tempoPick(${i},$('#tpC').value.trim())">Valider</button>
    <p class="mu tiny" style="margin-top:8px">💡 Descente lente (3-4 s) et pauses : contrôle, tendons, technique. Montée explosive (X) : force et vitesse. Au-delà de 10 s par répétition, le muscle progresse moins.</p>`);
}
function tempoPick(i, t) { const it = L.items[i]; if (t && !tempoCode(t)) return toast('Format : 4 chiffres séparés par des tirets, ex. 3-1-1-0'); if (t) it.tempo = tempoCode(t); else delete it.tempo; closeSheet(); renderLive(); livePersist(); }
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
function cadOn(spm, sel) {
  cadOff(); if (!(spm >= 10 && spm <= 250) || S.cadBeep === false) return;
  CAD = setInterval(() => { if (!document.querySelector(sel || '#restbar')) return cadOff(); if ((CT && CT.pause) || (typeof GD !== 'undefined' && GD && GD.pause)) return; beep(1250, 35); }, 60000 / spm);
}
function cadOff() { clearInterval(CAD); CAD = null; }
// fin d’une série chronométrée sur machine : coups estimés si non saisis
function cardAfter(it, z) { const u = CARD_U[it.mv]; if (u && z.spm && z.cnt == null && z.sec) z.cnt = Math.round(z.spm * z.sec / 60); }
function ctCard() {
  const u = cardUnit(); if (!u || L.tplMode) return '';
  const c = L.ctCfg || (L.ctCfg = { k: 1, w: 20, r: 0, spm: u.d }), done = L.cardio || [];
  if (CT) return `<div class="card" id="ctBox" style="margin-bottom:12px;border-color:rgba(45,212,191,.5)">${ctInner()}</div>`;
  const num = (id, lab, v, st) => `<label class="f" style="margin:0">${lab}<input class="in" id="${id}" type="number" inputmode="decimal" step="${st || 1}" value="${v}"></label>`;
  return `<div class="card" style="margin-bottom:12px"><b>⏳ Minuteur inversé</b><div class="mu tiny" style="margin:2px 0 8px">Règle la durée, le nombre de répétitions et ton rythme par minute : la voix et un bip te guident.</div>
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
async function ctGo() {
  const u = cardUnit(), k = Math.min(50, Math.max(1, Math.round(+$('#ctK').value || 1))), w = Math.round(Math.min(240, Math.max(0.25, +$('#ctW').value || 1)) * 60), r = Math.round(Math.min(30, Math.max(0, +$('#ctR').value || 0)) * 60), spm = Math.round(+$('#ctS').value || 0);
  if (spm && (spm < u.lo || spm > u.hi) && !await ask(`${spm} ${u.r.toLowerCase()}, c’est inhabituel (souvent entre ${u.lo} et ${u.hi}). Continuer ?`)) return;
  const spmR = r && k > 1 ? Math.round(+(($('#ctS2') || {}).value) || 0) : 0;
  if (spm && spmR && spmR >= spm && !await ask(`Cadence de récup (${spmR}) ≥ cadence d’effort (${spm}) : la récup doit être plus facile. Continuer quand même ?`)) return;
  S.cadBeep = $('#ctB').checked; save(); L.ctCfg = { k, w: w / 60, r: r / 60, spm, spmR };
  const ph = []; for (let q = 0; q < k; q++) { ph.push(['w', w, q]); if (r && q < k - 1) ph.push(['r', r, q]); }
  const cad = v => v ? ` · cadence <b>${v}</b> ${esc(u.r.replace(/.*\(|\)/g, '').toLowerCase())}` : '';
  briefSheet(`${k > 1 ? k + ' × ' : ''}${restTxt(w)}${r && k > 1 ? ' / ' + restTxt(r) : ''}`, [
    ['🔥', `<b>Effort : ${restTxt(w)}</b>${k > 1 ? ' soutenu' : ' régulier'}${cad(spm)}`], ...(r && k > 1 ? [['😮‍💨', `<b>Récup : ${restTxt(r)}</b> facile, on souffle${cad(spmR)}`], ['🔁', `<b>${k} fois</b> · ${restTxt(ph.reduce((a, p) => a + p[1], 0))} au total`]] : []),
    ['💡', CT_TIP[L.sport] || 'Régulier du début à la fin.']], profSvg(ph.map(p => [p[0], p[1]])), () => ctRun({ u, k, w, r, spm, spmR, ph }));
}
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
    <div class="grid3" style="margin-top:10px"><button class="btn" onclick="ctPause()">${CT.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="ctNext()">⏭ Passer</button><button class="btn ghost" onclick="ask('Arrêter le minuteur ?').then(o=>{if(o){ctStop()}})">⏹ Stop</button></div>`;
}
function ctPause() { if (!CT) return; tmToggle(CT); renderLive(); }
function ctStop(done) {
  if (!CT) return; clearInterval(CT.iv); cadOff(); const c = CT, workDone = c.ph.slice(0, done ? c.ph.length : c.i).filter(p => p[0] === 'w').reduce((a, p) => a + p[1], 0) + (!done && c.ph[c.i] && c.ph[c.i][0] === 'w' ? c.ph[c.i][1] - Math.max(0, (c.end - Date.now()) / 1000) : 0);
  CT = null; if (L && workDone >= 20) { L.cardio = L.cardio || []; L.cardio.push({ k: c.k, w: c.w, r: c.r, spm: c.spm || null, spmR: c.spmR || null, cnt: c.spm ? Math.round(c.spm * workDone / 60) : null, sec: Math.round(workDone), full: !!done }); }
  if (done) { say('Terminé, bravo !'); beep(990, 450); confetti(60); toast(`⏳ Terminé${c.spm ? ` · ≈ ${Math.round(c.spm * workDone / 60)} ${c.u.w} : corrige si ton écran affiche autre chose` : ''}`, 4000); }
  if (L) renderLive();
}
// ---------- affichage dans le détail d’une séance ----------
function cardBox(s) {
  const rows = [];
  (s.items || []).forEach(it => { const u = CARD_U[it.mv]; if (!u) return; it.sets.filter(z => z.done && (z.cnt || z.spm || z.m)).forEach((z, j) => rows.push(`${esc(it.n || mvName(it))} · série ${j + 1} : ${[z.sec ? restTxt(z.sec) : '', z.cnt ? z.cnt + ' ' + u.w : '', z.spm ? z.spm + ' ' + u.r.toLowerCase() : '', z.m ? z.m + ' m' : ''].filter(Boolean).join(' · ')}`)); });
  const u = SPORT_CU[s.sport]; if (u) (s.cardio || []).forEach(x => rows.push(`⏳ ${x.k > 1 ? x.k + ' × ' : ''}${restTxt(x.w)}${x.r ? ' / ' + restTxt(x.r) : ''}${x.cnt ? ' · ' + x.cnt + ' ' + u.w : ''}${x.spm ? ' · ' + x.spm + ' ' + u.r.replace(/.*\(|\)/g, '').toLowerCase() : ''}`));
  return rows.length ? `<div class="card" style="margin-top:10px"><b>🚣 Rythme et coups</b>${rows.map(r => `<div class="mu small" style="margin-top:4px">${r}</div>`).join('')}</div>` : '';
}
function abs8Plan(sp) {
  const ph = []; ABS8.forEach((x, q) => { ph.push(['p', 5, q]); ph.push(['w', Math.round(30 * x.cad * sp), q]); if (x.rest && q < ABS8.length - 1) ph.push(['r', x.rest, q]); }); return ph;
}
function abdosSheet() {
  const sp = S.abs8Sp || 1, tot = abs8Plan(sp).reduce((a, p) => a + p[1], 0);
  sheet(`<h2>🔥 Abdos en 8 minutes — guidé</h2><p class="mu small">Les 8 exercices de la vidéo « Abdos en 8 minutes, niveau 1 » (P4P), 30 répétitions chacun, avec 30 s de pause tous les 2 exercices. L’appli compte les répétitions au bon rythme, à la voix et au bip.</p>
    <div class="card">${ABS8.map((x, q) => `<div class="row" style="gap:10px;margin:6px 0">${mvImg(x.mv, 'thumb')}<div style="flex:1"><b>${q + 1}. ${esc(x.n)}</b><div class="mu tiny">30 répétitions${x.rest ? ' · puis 30 s de pause' : ''}</div></div></div>`).join('')}</div>
    <label class="f">Rythme</label><div class="row" style="gap:6px">${[[1.25, '🐢 Plus lent'], [1, '🎬 Comme la vidéo'], [0.85, '⚡ Plus rapide']].map(([v, l]) => `<button class="btn sm ${sp === v ? 'pri' : 'ghost'}" onclick="S.abs8Sp=${v};save();abdosSheet()">${l}</button>`).join('')}</div>
    <p class="mu tiny" style="margin-top:6px">Durée ≈ ${Math.round(tot / 60)} min. Si une série est trop dure, fais une courte pause sans arrêter le minuteur : le compte continue.</p>
    <button class="btn pri w" style="margin-top:10px" onclick="abs8Go()">${ic('play')}C’est parti</button>
    <button class="btn w" style="margin-top:8px" onclick="abs8Log()">✓ Déjà faite sans l’appli : l’enregistrer</button>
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
  el.innerHTML = `<div class="gtop"><button class="btn sm ghost" onclick="ask('Arrêter la séance ?').then(o=>{if(o){abs8End()}})">${ic('x')}</button><b>🔥 Abdos 8 min · ${q + 1}/8</b><span class="mu tiny">${mmss((Date.now() - AB.t0) / 1000)}</span></div>
    <div class="gph">${t === 'r' ? 'Pause' : esc(x.n)}</div>
    ${t === 'r' ? `<div class="gclock">${Math.ceil(r)}</div><div class="gnext">Ensuite : ${esc(nx.n)}</div><div style="display:flex;justify-content:center;transform:scale(1.8);margin:18px 0">${mvImg(nx.mv, 'thumb')}</div>`
      : `<div style="display:flex;justify-content:center;transform:scale(1.8);margin:18px 0">${mvImg(x.mv, 'thumb')}</div>${t === 'w' ? `<div class="gclock">${AB.rep}<span style="font-size:.4em;opacity:.6"> / 30</span></div>` : `<div class="gclock">${Math.ceil(r)}</div><div class="gnext">Mets-toi en place</div>`}<p class="mu small" style="padding:0 24px;text-align:center;margin:0">${esc(x.how)}</p>`}
    <div class="pbar" style="margin:0 24px"><i style="width:${100 - r / d * 100}%"></i></div>
    <div class="row" style="justify-content:center;gap:6px">${ABS8.map((_, k) => `<span style="width:22px;height:6px;border-radius:3px;background:${k < q || (k === q && AB.done[k] != null) ? '#22c55e' : k === q ? '#f59e0b' : 'rgba(255,255,255,.18)'}"></span>`).join('')}</div>
    <div class="grid2" style="padding:0 24px"><button class="btn" onclick="abs8Pause()">${AB.pause ? ic('play') + 'Reprendre' : '⏸ Pause'}</button><button class="btn" onclick="abs8Next()">⏭ Passer</button></div>`;
}
function abs8Pause() { if (!AB) return; tmToggle(AB); abs8Draw(); }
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
// v17.9.1 : séance d'abdos faite sans lancer le guide (avec la vidéo, par exemple) → on l'enregistre telle quelle
function abs8Log(d) {
  sheet(`<h2>✓ Abdos en 8 minutes déjà faits</h2><p class="mu small">Les 8 exercices, 30 répétitions chacun, seront ajoutés à ton historique, en plus de tes autres séances du jour.</p>
    <div class="row" style="gap:8px;margin:10px 0"><button class="chip ${d ? '' : 'on'}" onclick="abs8Log(0)">Aujourd’hui</button><button class="chip ${d ? 'on' : ''}" onclick="abs8Log(1)">Hier</button></div>
    <button class="btn pri w" onclick="abs8LogSave(${d ? 1 : 0}, 1)">Tout fait</button><button class="btn ghost w" style="margin-top:8px" onclick="abs8LogSave(${d ? 1 : 0}, 0)">Pas jusqu’au bout (je complète après)</button>`);
}
function abs8LogSave(d, full) {
  const date = d ? ymd(new Date(Date.now() - 864e5)) : today();
  const items = ABS8.map(x => ({ mv: x.mv, n: x.n, rest: x.rest || 0, sets: [{ reps: 30, done: true }] }));
  closeSheet(); addSession({ id: uid(), date, ts: d ? Date.now() - 864e5 : Date.now(), sport: 'muscu', nom: 'Abdos en 8 minutes', dur: 8, rpe: full ? 7 : 5, notes: full ? 'Faite sans le guide de l’appli' : 'Pas jusqu’au bout : touche la séance dans l’historique pour corriger', items });
  setTimeout(() => toast(`🔥 Abdos en 8 minutes enregistrés (${d ? 'hier' : 'aujourd’hui'})`, 3500), 400);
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
function durPick(title, sec, cb, opt = {}) {
  DP = { v: Math.max(0, Math.round(+sec || 0)), cb, go: opt.go, min: opt.min ?? 5, max: opt.max ?? 4 * 3600 };
  const B = (d, l) => `<button class="btn" style="padding:12px 0" onclick="dpAdd(${d})">${l}</button>`;
  sheet(`<h2>⏱ ${esc(title)}</h2>
    <div id="dpV" style="font-size:56px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums;margin:6px 0 2px">${mmss(DP.v)}</div><div class="mu tiny" id="dpT" style="text-align:center;margin-bottom:10px">${restTxt(DP.v)}</div>
    <div class="grid4" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${B(-1200, '−20 min')}${B(-600, '−10 min')}${B(-300, '−5 min')}${B(-60, '−1 min')}${B(60, '+1 min')}${B(300, '+5 min')}${B(600, '+10 min')}${B(1200, '+20 min')}</div>
    <div class="grid2" style="margin-top:6px">${B(-15, '−15 s')}${B(15, '+15 s')}</div>
    <div class="chips" style="flex-wrap:wrap;gap:6px;margin-top:10px">${(opt.presets || [5, 10, 15, 20, 30, 40, 45, 60]).map(m => `<button class="chip" onclick="dpSet(${m * 60})">${m} min</button>`).join('')}</div>
    <label class="f" style="margin-top:10px">Ou tape la durée (ex. 25, 12:30, 90s)<input class="in" id="dpI" inputmode="text" placeholder="minutes ou mm:ss" onchange="dpTyped(this.value)"></label>
    <div class="grid2" style="margin-top:12px"><button class="btn" onclick="closeSheet()">Annuler</button><button class="btn ${opt.go ? '' : 'pri'}" onclick="dpOk()">Valider</button></div>
    ${opt.go ? `<button class="btn pri w" style="margin-top:8px;min-height:54px;font-size:17px" onclick="dpOk(1)">${ic('play')}${esc(opt.goLabel || 'Valider et démarrer')}</button>` : ''}`);
}
function dpSet(v) { if (!DP) return; DP.v = clamp(Math.round(v), DP.min, DP.max); const a = $('#dpV'), b = $('#dpT'); if (a) a.textContent = mmss(DP.v); if (b) b.textContent = restTxt(DP.v); haptic(5); }
function dpAdd(d) { if (DP) dpSet(DP.v + d); }
function dpParse(t) {
  t = String(t || '').trim().toLowerCase().replace(',', '.'); if (!t) return null; let m;
  if ((m = t.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*s(ec)?$/))) return Math.round(+m[1]);
  if ((m = t.match(/^(\d+)\s*h\s*(\d+)?$/))) return +m[1] * 3600 + (+m[2] || 0) * 60;
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*(min|mn|m)?$/))) return Math.round(+m[1] * 60);
  return null;
}
function dpTyped(t) { const v = dpParse(t); if (v == null) return toast('Format : 25, 12:30 ou 90s'); dpSet(v); }
function dpOk(start) { if (!DP) return; const { v, cb, go } = DP; DP = null; closeSheet(); cb(v); if (start && go) setTimeout(go, 150); }
// séries chronométrées longues (cardio, machines) : bouton « 20:00 » au lieu d’un champ en secondes
function durBig(it, z) { return !!(CARD_U[it.mv] || +z.sec >= 120 || ['ergo', 'velo', 'course', 'natation', 'marche'].includes(L && L.sport)); }
function durSet(i, j) {
  const it = L.items[i], z = it.sets[j], old = z.sec;
  durPick(`Durée · ${mvName(it)} · série ${j + 1}`, z.sec || 600, v => {
    it.sets.forEach((x, k) => { if (k === j || (k > j && !x.done && x.sec === old)) x.sec = v; }); livePersist(); renderLive(); toast(`⏱ ${restTxt(v)}`);
  }, z.done ? {} : { go: () => toggleSet(i, j), goLabel: 'Valider et lancer la série' });
}
function ctDur(k) {
  const c = L.ctCfg; ['ctK', 'ctS'].forEach(id => { const e = $('#' + id); if (e) c[id === 'ctK' ? 'k' : 'spm'] = +e.value || c[id === 'ctK' ? 'k' : 'spm']; });
  durPick(k === 'w' ? 'Durée de chaque répétition' : 'Récupération entre les répétitions', Math.round((c[k] || 0) * 60), v => { L.ctCfg[k] = v / 60; renderLive(); }, { go: () => { if ($('#ctK')) ctGo(); }, goLabel: 'Valider et démarrer le minuteur', min: k === 'w' ? 15 : 0, presets: k === 'w' ? [1, 2, 5, 10, 15, 20, 30, 45, 60] : [0.5, 1, 2, 3, 5] });
}
function setsSvg(s) {
  const its = (s.items || []).filter(it => it.sets.some(z => z.done && +z.kg && z.w !== 'E')); if (!its.length) return '';
  const pts = []; its.forEach((it, k) => it.sets.forEach(z => { if (z.done && +z.kg && z.w !== 'E') pts.push({ k, kg: +z.kg, r: +z.reps || 0 }); }));
  if (pts.length < 2) return '';
  const W = 320, H = 110, mx = Math.max(...pts.map(p => p.kg)), bw = Math.min(26, W / pts.length), gap = Math.min(4, bw * .2);
  const bars = pts.map((p, i) => { const h = Math.max(3, p.kg / mx * (H - 26)), x = i * bw; return `<rect x="${(x + gap / 2).toFixed(1)}" y="${(H - 14 - h).toFixed(1)}" width="${(bw - gap).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${SET_COL[p.k % SET_COL.length]}"/>${bw >= 14 && p.r ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - 16 - h).toFixed(1)}" font-size="8.5" text-anchor="middle" fill="currentColor" opacity=".75">${p.r}</text>` : ''}`; }).join('');
  return `<div class="mu tiny" style="margin:10px 0 4px">Charge de chaque série (le chiffre = répétitions)</div><svg viewBox="0 0 ${Math.max(W, pts.length * bw)} ${H}" width="100%" style="display:block;color:var(--tx)">${bars}<text x="0" y="10" font-size="9" fill="currentColor" opacity=".6">${String(mx).replace('.', ',')} kg</text></svg>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:4px">${its.map((it, k) => `<span class="mu tiny"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${SET_COL[k % SET_COL.length]};margin-right:4px"></i>${esc(mvName(it))} · ${it.sets.filter(z => z.done && +z.kg && z.w !== 'E').reduce((a, z) => a + z.kg * (+z.reps || 0), 0).toLocaleString('fr-FR')} kg soulevés</span>`).join('')}</div>`;
}
function spmSvg(vals, unit) {
  if (vals.length < 2) return ''; const W = 320, H = 80, mx = Math.max(...vals), mn = Math.min(...vals), bw = W / vals.length;
  return `<div class="mu tiny" style="margin:10px 0 4px">Rythme à chaque répétition (${esc(unit)})</div><svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;color:var(--tx)">${vals.map((v, i) => { const h = Math.max(6, v / mx * (H - 26)); return `<rect x="${(i * bw + 2).toFixed(1)}" y="${(H - 12 - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="#2dd4bf"/><text x="${(i * bw + bw / 2).toFixed(1)}" y="${(H - 14 - h).toFixed(1)}" font-size="9" text-anchor="middle" fill="currentColor">${v}</text>`; }).join('')}</svg>`;
}
function chartBox(s) {
  let h = '';
  if (s.prof && s.prof.length) h += `<div class="mu tiny" style="margin:6px 0 4px">Déroulé de la séance</div>` + profSvg(s.prof);
  if (s.cardio && s.cardio.length) { const ph = s.cardio.flatMap((c, q) => [...(q ? [['gap', 40]] : []), ...ctPh({ k: c.k, w: c.w / 60, r: (c.r || 0) / 60 })]); if (!s.prof) h += `<div class="mu tiny" style="margin:6px 0 4px">Déroulé du minuteur</div>` + profSvg(ph);
    const sp = s.cardio.filter(c => c.spm).map(c => c.spm); if (sp.length >= 2) h += spmSvg(sp, (SPORT_CU[s.sport] || {}).r || '/min'); }
  const mach = (s.items || []).flatMap(it => CARD_U[it.mv] ? it.sets.filter(z => z.done && z.spm).map(z => z.spm) : []); if (mach.length >= 2) h += spmSvg(mach, 'coups/min');
  h += setsSvg(s);
  return h ? `<div class="card" style="margin-top:10px"><b>📈 Courbes de la séance</b>${h}</div>` : '';
}
// v19.6 : mots du métronome adaptés au mouvement. Le tempo se lit toujours « retour freiné - pause - effort - pause »,
// mais un leg curl, un tirage ou une élévation COMMENCE par l’effort : on démarre donc par la 3e phase et on dit « plie / tire / monte » puis « retiens ».
const TKS = {
  push: { v: ['DESCENDS', 'TIENS', 'POUSSE', 'EN HAUT'], say: ['Descends', 'Pause', 'Pousse'], l: ['Descente', 'Pause en bas', 'Montée', 'Pause en haut'], sub: ['freine la charge', 'immobile, sans rebond', 'pousse fort', 'bras / jambes tendus'], lines: ['HAUT', 'BAS'], first: 0 },
  hinge: { v: ['DESCENDS', 'TIENS', 'REMONTE', 'EN HAUT'], say: ['Descends', 'Pause', 'Remonte'], l: ['Descente', 'Pause en bas', 'Remontée', 'Pause en haut'], sub: ['hanches en arrière, freine', 'étiré, dos gainé', 'pousse les hanches', 'debout, serre les fessiers'], lines: ['HAUT', 'BAS'], first: 0 },
  flex: { v: ['RETIENS', 'TENDU', 'PLIE', 'SERRE'], say: ['Retiens', 'Pause', 'Plie'], l: ['Retour freiné', 'Pause tendu', 'Flexion', 'Pause serrée'], sub: ['freine le retour, ne lâche pas', 'sans relâcher', 'force pour plier', 'contracte fort'], lines: ['CONTRACTÉ', 'TENDU'], first: 2 },
  pull: { v: ['RETIENS', 'ÉTIRÉ', 'TIRE', 'SERRE'], say: ['Retiens', 'Pause', 'Tire'], l: ['Retour freiné', 'Pause étiré', 'Tirage', 'Pause serrée'], sub: ['laisse revenir lentement', 'bras tendus, sans relâcher', 'tire avec le dos', 'omoplates serrées'], lines: ['CONTRACTÉ', 'ÉTIRÉ'], first: 2 },
  tend: { v: ['RETIENS', 'PLIÉ', 'TENDS', 'SERRE'], say: ['Retiens', 'Pause', 'Tends'], l: ['Retour freiné', 'Pause plié', 'Extension', 'Pause tendu'], sub: ['freine le retour', 'sans relâcher', 'tends complètement', 'contracte fort'], lines: ['TENDU', 'PLIÉ'], first: 2 },
  raise: { v: ['DESCENDS', 'EN BAS', 'MONTE', 'SERRE'], say: ['Descends', 'Pause', 'Monte'], l: ['Descente freinée', 'Pause en bas', 'Montée', 'Pause en haut'], sub: ['freine la descente', 'sans relâcher', 'monte avec contrôle', 'contracte en haut'], lines: ['HAUT', 'BAS'], first: 2 },
};
let TK = TKS.push;
function tempoKind(mv) {
  const n = String((mvById(mv) || {}).n || mv || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/nordic/.test(n)) return TKS.push;
  if (/curl/.test(n)) return TKS.flex;
  if (/roumain|jambes tendues|good morning/.test(n)) return TKS.hinge;
  if (/traction|tirage|rowing|\brow\b|face pull|pull.?down|chin|pull.?up|oiseau|reverse fly/.test(n)) return TKS.pull;
  if (/extension|pushdown|barre au front|kickback|leg ext/.test(n)) return TKS.tend;
  if (/elevation|hip thrust|pont|mollet|shrug|haussement|souleve de terre|deadlift|releve de|crunch/.test(n)) return TKS.raise;
  return TKS.push;
}
const tph = k => [TK.l[k], TK.sub[k], TPH[k][2], TPH[k][3]];
const tkOrder = ph => TK.first === 2 ? [...ph.filter(x => x[0] >= 2), ...ph.filter(x => x[0] < 2)] : ph;
// courbe du tempo façon écran de salle : la boule suit le mouvement (descente, pause en bas, montée, pause en haut)
const MC = { W: 400, top: 34, bot: 176, pad: 18 };
function metGeo(ph) { const tot = ph.reduce((a, x) => a + Math.max(x[1], .35), 0), w = MC.W - MC.pad * 2; let x = MC.pad; return ph.map(([k, d]) => { const dx = Math.max(d, .35) / tot * w, g = { k, d, x0: x, x1: x + dx }; x += dx; return g; }); }
function metY(k, f) { const e = (1 - Math.cos(Math.PI * f)) / 2; return k === 0 ? MC.top + (MC.bot - MC.top) * e : k === 1 ? MC.bot : k === 2 ? MC.bot - (MC.bot - MC.top) * e : MC.top; }
function metCurveSvg(ph, id) {
  const G = metGeo(ph), seg = g => { let d = ''; for (let i = 0; i <= 24; i++) { const f = i / 24; d += (i ? 'L' : 'M') + (g.x0 + (g.x1 - g.x0) * f).toFixed(1) + ' ' + metY(g.k, f).toFixed(1); } return d; };
  return `<svg class="m2-curve" viewBox="0 0 ${MC.W} 220" aria-hidden="true"><line x1="0" x2="${MC.W}" y1="${MC.top}" y2="${MC.top}" class="m2-gd"/><line x1="0" x2="${MC.W}" y1="${MC.bot}" y2="${MC.bot}" class="m2-gd"/>
    <text x="4" y="${MC.top - 8}" class="m2-gl">${TK.lines[0]}</text><text x="4" y="${MC.bot + 18}" class="m2-gl">${TK.lines[1]}</text>
    ${G.map(g => `<path d="${seg(g)}" stroke="${TPH[g.k][2]}" class="m2-path"/><text x="${((g.x0 + g.x1) / 2).toFixed(1)}" y="208" class="m2-lab" fill="${TPH[g.k][2]}">${TPH[g.k][3]} ${g.d === .6 ? 'X' : fr(g.d, g.d % 1 ? 1 : 0) + ' s'}</text>`).join('')}
    <circle id="${id}" r="15" cx="${MC.pad}" cy="${MC.top}" class="m2-ball"/></svg>`;
}
function metBallAt(el, ph, k, t) { if (!el) return; const G = metGeo(ph), g = G[k]; if (!g) return; const f = g.d ? Math.min(1, t / g.d) : 1; el.setAttribute('cx', (g.x0 + (g.x1 - g.x0) * f).toFixed(1)); el.setAttribute('cy', metY(g.k, f).toFixed(1)); el.style.fill = TPH[g.k][2]; }
function tempoSteps(code, k) { const p = tempoParse(code) || [3, 0, 1, 0], o = TK.first === 2 ? [2, 3, 0, 1] : [0, 1, 2, 3]; return `<div class="met-steps">${o.map(i => { const x = tph(i); return `<span class="${k === i ? 'on' : ''}" style="--c:${x[2]}">${x[3]} ${p[i] === .6 ? 'X' : p[i]}${p[i] === .6 ? '' : ' s'}<small>${x[0]}</small></span>`; }).join('')}</div>`; }
function tempoHelp(code, i) {
  code = tempoCode(code || '3-1-1-0') || '3-1-1-0'; const p = tempoParse(code); TK = i != null && L && L.items[i] ? tempoKind(L.items[i].mv) : TKS.push;
  sheet(`<h2>🎵 Comprendre le tempo ${code}</h2>
    <p class="small" style="margin:4px 0 10px">Les 4 chiffres sont des <b>secondes</b>, dans l’ordre du mouvement. Regarde la charge bouger : c’est exactement le rythme à suivre.</p>
    <div class="met-demo2">${metCurveSvg(tkOrder(p.map((d, k) => [k, d]).filter(x => x[1] > 0)), 'demoBall')}<div class="row" style="justify-content:space-between;align-items:baseline"><div class="met-ph" id="demoPh" style="font-size:22px">—</div><div class="mu small" id="demoSub"></div></div><div id="demoSteps">${tempoSteps(code, -1)}</div></div>
    <div class="card" style="margin-top:10px;font-size:14px;line-height:1.55">
      <b>1er chiffre : ${p[0] === .6 ? 'X' : p[0] + ' s'} de descente</b> (ou de retour) : tu freines la charge. C’est la phase qui travaille le plus les tendons.<br>
      <b>2e : ${p[1]} s de pause en bas</b>, en position étirée, sans rebondir.<br>
      <b>3e : ${p[2] === .6 ? 'X = montée explosive' : p[2] + ' s de montée'}</b> : tu pousses ou tire${p[2] === .6 ? ' le plus vite possible, en restant propre' : ''}.<br>
      <b>4e : ${p[3]} s de pause en haut</b>${p[3] ? '' : ' : on enchaîne directement'}.<br>
      <span class="mu">Exemple au squat : ${p[0] === .6 ? 'descente rapide' : p[0] + ' s pour descendre'}, ${p[1] ? p[1] + ' s immobile en bas, ' : ''}${p[2] === .6 ? 'remontée explosive' : p[2] + ' s pour remonter'}${p[3] ? ', ' + p[3] + ' s en haut' : ''}.</span></div>
    ${TK.first === 2 && i != null ? `<div class="tip" style="margin-top:8px">👉 <b>${esc(mvName(L.items[i]))}</b> commence par l’effort : <b>${TK.v[2].toLowerCase()}</b> (${p[2] === .6 ? 'vite' : p[2] + ' s'}), puis <b>${TK.v[0].toLowerCase()}</b> le retour (${p[0] === .6 ? 'vite' : p[0] + ' s'}). Le 1er chiffre reste toujours la phase freinée.</div>` : ''}
    <div class="tip" style="margin-top:8px">🔊 Pendant la série, avec ▶ Métronome : un son <b>grave</b> lance la descente, un son <b>aigu</b> la montée, un petit tic marque chaque seconde, et la voix compte les répétitions.</div>
    ${i != null ? `<button class="btn pri w" style="margin-top:12px" onclick="closeSheet();S.tempoSeen=1;save();tempoGo(${i},1)">▶ Lancer le métronome pour ma série</button>` : `<button class="btn w" style="margin-top:12px" onclick="closeSheet()">J’ai compris</button>`}`);
  clearInterval(DEMO); const t0 = performance.now(), ph = tkOrder(p.map((d, k) => [k, d]).filter(x => x[1] > 0)), cyc = ph.reduce((a, x) => a + x[1], 0);
  DEMO = setInterval(() => { const ball = $('#demoBall'); if (!ball) { clearInterval(DEMO); return; } const t = ((performance.now() - t0) / 1000) % cyc; let r = t, k = 0; while (k < ph.length - 1 && r >= ph[k][1]) { r -= ph[k][1]; k++; }
    const [pk, d] = ph[k]; metBallAt(ball, ph, k, r); const P = tph(pk); $('#demoPh').textContent = `${P[3]} ${P[0]}`; $('#demoPh').style.color = P[2]; $('#demoSub').textContent = `${P[1]} · ${d === .6 ? 'vite !' : Math.max(1, Math.ceil(d - r)) + ' s'}`; $('#demoSteps').innerHTML = tempoSteps(code, pk); }, 50);
}
function metPos(ball, pk, f) { const y = pk === 0 ? f : pk === 1 ? 1 : pk === 2 ? 1 - f : 0; ball.style.top = `calc(${(y * 100).toFixed(1)}% - ${(y * 34).toFixed(1)}px)`; ball.style.background = TPH[pk][2]; }
function tempoGo(i, seen) {
  const it = L.items[i], j = it.sets.findIndex(z => !z.done); if (j < 0) return toast('Toutes les séries sont faites');
  if (!seen && !S.tempoSeen) return tempoHelp(it.tempo || '3-0-1-0', i);
  const z = it.sets[j], reps = +z.reps || it.target || 8, code = tempoCode(it.tempo || '3-0-1-0'), p = tempoParse(code), ph0 = p.map((d, k) => [k, d]).filter(x => x[1] > 0);
  TK = tempoKind(it.mv); const ph = tkOrder(ph0);
  metStop(); awakeOn(); MET = { i, j, reps, rep: 0, ph, k: -1, code, t0: performance.now() + 3000, tut: reps * p.reduce((a, b) => a + b, 0), cyc: ph.reduce((a, x) => a + x[1], 0) };
  const d = document.createElement('div'); d.id = 'metBar'; d.className = 'met-bar met2'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Métronome de tempo');
  d.innerHTML = `<div class="m2-top"><div><b>${esc(mvName(it))}</b><small>Série ${j + 1} / ${it.sets.length} · tempo ${code}</small></div><button class="m2-x" onclick="metStop()" aria-label="Arrêter le métronome">✕</button></div>
    <div class="m2-rep"><small>RÉP.</small><b id="metRep">–</b><span>/ ${reps}</span></div>
    <div class="m2-cv">${metCurveSvg(ph, 'metBall')}</div>
    <div class="m2-now"><div class="m2-ph" id="metPh">PRÊT</div><div class="m2-sec" id="metSec">3</div></div><div class="m2-sub" id="metN">Mets-toi en place</div>
    <div class="m2-tot"><div class="pbar"><i id="metP" style="width:0%"></i></div><span id="metTut">0:00 / ${mmss(MET.tut)}</span></div>
    <div class="m2-btns"><button class="btn" onclick="metPause()" id="metPz">⏸ Pause</button><button class="btn" onclick="metMute()" id="metM">${S.metVoice === false ? '🔇 Voix' : '🔊 Voix'}</button><button class="btn" onclick="const k=MET.i;metStop();tempoHelp('${code}',k)" aria-label="Comprendre le tempo">❓</button></div>`;
  document.body.appendChild(d); if (S.metVoice !== false && S.voice !== false) say('Place-toi. Trois, deux, un.');
  MET.iv = setInterval(metTick, 40);
}
// mots d'ordre lisibles de loin, comme sur les écrans de salle
const MET_VERB = ['DESCENDS', 'TIENS', 'POUSSE', 'EN HAUT'];
function metPause() {
  if (!MET) return; const b = $('#metPz');
  if (MET.pz) { MET.t0 += performance.now() - MET.pz; MET.pz = 0; if (b) b.textContent = '⏸ Pause'; MET.k = -1; }
  else { MET.pz = performance.now(); if (b) b.textContent = '▶ Reprendre'; const ph = $('#metPh'); if (ph) ph.textContent = 'PAUSE'; const bar = $('#metBar'); if (bar) bar.style.setProperty('--mc', '#64748b'); }
}
function metMute() { S.metVoice = S.metVoice === false ? true : false; save(); const b = $('#metM'); if (b) b.textContent = S.metVoice === false ? '🔇 Voix' : '🔊 Voix'; }
function metTick() {
  if (!MET || MET.pz) return; const now = performance.now(), voice = S.metVoice !== false && S.voice !== false;
  if (now < MET.t0) { const n = Math.ceil((MET.t0 - now) / 1000); if (MET.cd !== n) { MET.cd = n; beep(660, 80); const e = $('#metSec'); if (e) e.textContent = n; } return; }
  const el = (now - MET.t0) / 1000, rep = Math.floor(el / MET.cyc) + 1;
  if (rep > MET.reps) { const it = L.items[MET.i], z = it.sets[MET.j]; beep(990, 500); if (voice) say('Série terminée, bravo'); z.tut = Math.round(MET.tut); const { i, j } = MET; metStop(); if (!z.done) toggleSet(i, j); return; }
  let t = el % MET.cyc, k = 0; while (k < MET.ph.length - 1 && t >= MET.ph[k][1]) { t -= MET.ph[k][1]; k++; }
  const [pk, d] = MET.ph[k], P = tph(pk);
  if (rep !== MET.rep || k !== MET.k) {
    const newRep = rep !== MET.rep; MET.rep = rep; MET.k = k; MET.lastS = -1;
    beep(pk === 0 ? 440 : pk === 2 ? 880 : 620, pk === 1 || pk === 3 ? 70 : 180); if (pk === 2 && d === .6) setTimeout(() => beep(1100, 60), 90); haptic(pk === 2 ? 25 : 12);
    if (voice) { if (newRep) say(rep === MET.reps ? 'Dernière' : String(rep)); else if (rep <= 2 && d >= 1.5) say(pk === 2 ? TK.say[2] : pk === 0 ? TK.say[0] : TK.say[1]); }
    const bar = $('#metBar'); if (bar) bar.style.setProperty('--mc', P[2]);
    const ph = $('#metPh'); if (ph) ph.textContent = pk === 2 && d === .6 ? 'EXPLOSE !' : TK.v[pk];
    const n = $('#metN'); if (n) n.textContent = P[1]; const r = $('#metRep'); if (r) r.textContent = String(rep).padStart(2, '0');
  }
  const sNow = Math.floor(t); if (sNow !== MET.lastS) { MET.lastS = sNow; if (sNow > 0) beep(300, 25); }
  const sec = $('#metSec'); if (sec) sec.textContent = d === .6 ? '!' : Math.max(1, Math.ceil(d - t));
  metBallAt($('#metBall'), MET.ph, k, t);
  const pb = $('#metP'); if (pb) pb.style.width = Math.min(100, (el / (MET.cyc * MET.reps)) * 100).toFixed(1) + '%';
  const tu = $('#metTut'); if (tu) tu.textContent = `${mmss(el)} / ${mmss(MET.tut)}`;
}
function metStop() { if (MET) clearInterval(MET.iv); MET = null; const d = $('#metBar'); if (d) d.remove(); }
function briefSheet(title, lines, extra, go) {
  BRIEF_GO = go;
  sheet(`<h2>📋 Avant de commencer</h2><div class="mu small" style="margin:-4px 0 10px">${esc(title)}</div>
    ${lines.map(([e, t]) => `<div class="row" style="gap:12px;align-items:flex-start;margin:8px 0;font-size:15.5px;line-height:1.45"><span style="font-size:22px;width:28px;text-align:center">${e}</span><div style="flex:1">${t}</div></div>`).join('')}
    ${extra ? `<div style="margin-top:10px">${extra}</div>` : ''}
    <div class="mu tiny" style="margin-top:10px">🔊 La voix annonce chaque changement. Pause et Passer restent disponibles pendant la séance.</div>
    <button class="btn pri w" style="margin-top:14px;min-height:58px;font-size:18px" onclick="briefGo()">${ic('play')}C’est parti</button>
    <button class="btn ghost w" style="margin-top:8px" onclick="BRIEF_GO=null;closeSheet()">Modifier</button>`);
}
function briefGo() { const g = BRIEF_GO; BRIEF_GO = null; closeSheet(); if (g) setTimeout(g, 120); }
function timerCheck() {
  let t = null; try { t = JSON.parse(localStorage.getItem(TMKEY)); } catch (e) {} if (!t || TM_LIVE) return;
  if (Date.now() - t.at > 3 * 36e5 || (t.k === 'ct' && !L)) { try { localStorage.removeItem(TMKEY); } catch (e) {} return; }
  const ph = t.o.ph[t.o.i] || [], nm = t.k === 'gd' ? ph[0] : t.k === 'ab' ? (ph[0] === 'w' ? ABS8[ph[2]].n : 'Pause') : (ph[0] === 'w' ? 'Effort' : 'Récupération');
  const lab = { ct: '⏳ Minuteur du rameur', ab: '💪 Abdos 8 min', gd: '🎧 Cardio guidé' }[t.k];
  sheet(`<h2>⏯ Chrono interrompu retrouvé</h2><p class="mu small">${lab} · étape ${t.o.i + 1}/${t.o.ph.length} : <b>${esc(nm || '')}</b>, ${mmss(t.rem / 1000)} restantes.</p>
    <button class="btn pri w" style="margin-top:10px" onclick="timerResume()">${ic('play')}Reprendre là où j’en étais</button>
    <button class="btn ghost w" style="margin-top:8px" onclick="localStorage.removeItem('${TMKEY}');closeSheet()">Non merci</button>`);
}
function timerResume() {
  let t = null; try { t = JSON.parse(localStorage.getItem(TMKEY)); } catch (e) {} closeSheet(); if (!t) return;
  const o = t.o; o.i--; o.pause = false; awakeOn();
  if (t.k !== 'ct' && !$('#guide')) { const el = document.createElement('div'); el.id = 'guide'; el.className = 'guide'; document.body.appendChild(el); }
  if (t.k === 'ct') { CT = o; ctNext(); CT.iv = setInterval(ctTick, 250); }
  else if (t.k === 'ab') { AB = o; abs8Next(); AB.iv = setInterval(abs8Tick, 100); }
  else { GD = o; guideNext(); GD.iv = setInterval(guideTick, 250); }
  o.end = Date.now() + t.rem; o.left = t.rem; o.pause = true; TM_LIVE = true; // repris en pause : appuie sur lecture quand tu es prêt
  if (t.k === 'ct') renderLive(); else if (t.k === 'ab') abs8Draw(); else guideDraw();
  toast('⏯ Repris en pause : appuie sur ▶ quand tu es prêt', 3500);
}
function ffNow() {
  const now = Date.now(), r = (end, k) => ({ rem: (end - now) / 1000, k });
  try {
    if (typeof CT !== 'undefined' && CT && !CT.pause && CT.ph[CT.i]) return r(CT.end, CT.ph[CT.i][0] === 'w' ? 'eff' : 'rec');
    if (typeof AB !== 'undefined' && AB && !AB.pause && AB.ph[AB.i]) return r(AB.end, AB.ph[AB.i][0] === 'w' ? 'eff' : 'rec');
    if (typeof GD !== 'undefined' && GD && !GD.pause && GD.ph[GD.i]) { const t = GD.ph[GD.i][2]; if (t === 'w' || t === 'r') return r(GD.end, t === 'w' ? 'eff' : 'rec'); }
    if (typeof WT !== 'undefined' && WT && !WT.done && document.getElementById('wCl')) {
      if (WT.cd > 0) return { rem: WT.cd, k: 'rec' };
      if (WT.t0) { const el = (now - WT.t0) / 1000, w = WT.w;
        if (w.type === 'emom') return { rem: 60 - el % 60, k: 'eff' };
        if (w.type === 'tabata') { const p = el % 30; return p < 20 ? { rem: 20 - p, k: 'eff' } : { rem: 30 - p, k: 'rec' }; }
        if (WT.tot && w.type !== 'time') return { rem: WT.tot - el, k: 'eff' }; } }
    if (rest && rest.end && document.getElementById('restbar')) return r(rest.end, rest.hold ? 'eff' : 'rec');
    if (typeof G !== 'undefined' && G && G.iv && !G.iv.done && G.go && G.iv.i >= 0) { const p = G.iv.ph[G.iv.i]; if (p && p.s && !p.m && (p.k === 'on' || p.k === 'off')) return { rem: p.s - (gpsElapsed() - G.iv.t), k: p.k === 'on' ? 'eff' : 'rec' }; }
    if (window.__qtEnd && document.getElementById('qtC')) return r(window.__qtEnd, 'rec');
  } catch (e) {}
  return null;
}
function ffPoll() {
  if (S.ffx === false) return ffHide();
  const x = ffNow(); if (!x || !(x.rem > 0.05) || x.rem > 5) return ffHide();
  const n = Math.ceil(x.rem); let el = document.getElementById('ffx');
  if (!el) { el = document.createElement('div'); el.id = 'ffx'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<b></b>'; document.body.appendChild(el); }
  if (n !== FFX.n || x.k !== FFX.k) { FFX = { n, k: x.k }; el.className = 'on ' + x.k; el.firstChild.textContent = n; void el.offsetWidth; el.classList.add('pulse'); haptic(x.k === 'eff' ? 35 : 20); }
}
function ffHide() { if (!FFX.n) return; FFX = { n: 0, k: '' }; const el = document.getElementById('ffx'); if (el) el.className = ''; }
function ffSetting() {
  return `<div class="row" style="justify-content:space-between;gap:10px;margin-top:10px"><div><b>🔴 Fin de chrono visible</b><div class="mu tiny">5 dernières secondes : bords rouges qui pulsent en fin d’effort, verts en fin de récup, gros compte à rebours.</div></div>
    <button class="chip ${S.ffx === false ? '' : 'on'}" onclick="S.ffx=S.ffx===false?true:false;save();render()">${S.ffx === false ? 'Non' : 'Oui'}</button></div>`;
}
// v19.4 : bips et voix joués PAR-DESSUS la musique d’une autre appli au lieu de la couper (session audio « ambient », iPhone iOS 16.4+)
function audioMix() { try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) { /* navigateur sans cette fonction */ } }
audioMix();
function beep(f = 880, ms = 180) { audioMix(); try { const a = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)()), o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.25, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + ms / 1000); o.start(); o.stop(a.currentTime + ms / 1000); } catch (e) {} try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} }
function metOf(s) {
  const r = rpeOf(s), h = (+s.dur || 0) / 60, km = distKm(s), kmh = h ? km / h : 0, mph = kmh / 1.609;
  switch (s.sport) {
    case 'course': return kmh > 4 ? interp(RUN_MPH, mph) : r >= 8 ? 11 : r >= 6 ? 9.3 : 8.5;
    case 'velo': return kmh > 3 ? (mph < 10 ? 4 : mph < 12 ? 6.8 : mph < 14 ? 8 : mph < 16 ? 10 : mph < 20 ? 12 : 16.8) : r >= 8 ? 10 : r >= 6 ? 8 : 6.8;
    case 'natation': return r >= 7 ? 9.8 : 5.8;
    case 'ergo': return r >= 8 ? 9.5 : r >= 6 ? 7 : 4.8;
    case 'marche': return (s.deniv && km && s.deniv / km > 30) ? 6 : kmh >= 5.6 ? 4.3 : kmh >= 4.5 ? 3.5 : kmh > 0 ? 3 : r >= 7 ? 6 : 4.3;
    case 'mobilite': return r >= 6 ? 4 : 2.3;
    case 'hiit': return r >= 8 ? 7.5 : r >= 6 ? 7 : 6;
    case 'muscu': return usesKg(s) ? (r >= 8 ? 6 : r >= 5 ? 5 : 3.5) : (r >= 8 ? 8 : r >= 6 ? 5 : r >= 4 ? 3.8 : 2.8);
    default: return r >= 8 ? 7.5 : r >= 5 ? 5.5 : 3.5;
  }
}
function setRest(it, j) { const z = (it.sets || [])[j] || {}; return it.rv && z.r != null ? +z.r || 0 : it.rest != null ? +it.rest || 0 : 60; }
// ===================== MODE SALLE : VOIX ET GRAND AFFICHAGE =====================
function say(t) {
  if (!S.voice || !window.speechSynthesis) return; audioMix();
  try { if (speechSynthesis.speaking) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 1.05; const v = speechSynthesis.getVoices().find(x => /^fr/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
}
function toggleVoice() { S.voice = !S.voice; save(); if (S.voice) say('Voix activée'); toast(S.voice ? '🔊 Annonces vocales activées' : '🔇 Annonces vocales coupées'); const b = $('#vBtn'); if (b) b.textContent = S.voice ? '🔊' : '🔇'; }
function setRestAdj(i, j, d) { const it = L.items[i], z = it.sets[j]; z.r = clamp(setRest(it, j) + d, 0, 600); const e = $('#sr' + i + '_' + j); if (e) e.textContent = restTxt(z.r); livePersist(); }
function restStart(sec, i, j) {
  if (!sec) return; restStop(); const end = Date.now() + sec * 1000, tot = sec;
  const b = document.createElement('div'); b.className = 'restbar'; b.id = 'restbar';
  b.innerHTML = `<span class="big" id="restT">${mmss(sec)}</span><div style="flex:1;min-width:0"><b>Repos</b><div class="mu tiny" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Ensuite : ${esc(nextLabel(i, j))}</div></div>
    <button class="btn sm" onclick="rest.end+=15000">+15</button><button class="btn sm pri" onclick="restSkip()">Passer</button><span class="prog" id="restP"></span>`;
  document.body.appendChild(b); rest = { end, t: null, s10: false, start: Date.now(), i, j, tot: sec }; say('Repos ' + sayDur(sec));
  rest.t = setInterval(() => { const r = Math.max(0, (rest.end - Date.now()) / 1000); $('#restT').textContent = mmss(Math.ceil(r)); $('#restP').style.width = (100 - r / tot * 100) + '%'; const rb = $('#restbar'); rb && rb.classList.toggle('last', r <= 3); if (r <= 3 && r > 2.8) beep(660, 120); if (r <= 10 && !rest.s10 && tot > 15) { rest.s10 = true; say('Dix secondes'); } if (r <= 0) { beep(990, 400); const ns = nextSet(i, j); restStop(); if (ns) { announce(ns[0], ns[1], 'C’est reparti. '); focusSet(ns[0], ns[1]); } else say('Toutes les séries sont faites, bravo !'); } }, 200);
}
function restDone() { const d = rest && rest.done; restStop(); if (d) d(); }
function restStop() { if (rest) clearInterval(rest.t); rest = null; const b = $('#restbar'); if (b) b.remove(); }
function countdown(sec, label, done) {
  restStop(); let r = sec; const b = document.createElement('div'); b.className = 'restbar'; b.id = 'restbar'; b.style.background = '#1a1530'; b.style.borderColor = 'rgba(129,140,248,.6)';
  b.innerHTML = `<span class="big" id="restT" style="color:#a5b4fc">${mmss(r)}</span><div style="flex:1"><b>${esc(label)}</b><div class="mu tiny">C’est parti, tiens bon !</div></div><button class="btn sm" onclick="restDone()">Fini</button>`;
  document.body.appendChild(b); beep(880, 150); say(label + ', ' + sayDur(sec)); rest = { done, end: Date.now() + sec * 1000, hold: 1, t: setInterval(() => { r--; if (r === 10 && sec > 20) say('Dix secondes'); const t = $('#restT'); if (t) t.textContent = mmss(Math.max(0, r)); if (r === 3 || r === 2 || r === 1) beep(660, 100); if (r <= 0) { beep(990, 450); say('Terminé'); restDone(); } }, 1000) };
}
