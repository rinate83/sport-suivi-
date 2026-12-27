// ===================== WOD (Girls, Heroes, préparation opérationnelle) =====================
// (fonctions rangées par thème — voir src/ORDRE.txt)

// alerte santé : on cherche dans le texte de la version choisie les mouvements à risque pour les zones protégées
function wodRisk(w, lv) {
  if (!careOn() && !medHigh()) return null; const txt = wodLines0(w, lv).join(' ').toLowerCase(), Z = careZones();
  const ij = S.health && S.health.done ? injActive().find(x => x.l >= 2 && x.i.av.test(txt)) : null; if (ij) return { lvl: ij.l, z: [ij.i.z] };
  const rx = { jambe: /saut|jump|box|course|run|burpee|corde|double|step|pogo|skipping/, genou: /saut|jump|box|course|burpee|pistol|fente|squat|thruster|wall ball|double/, cheville: /saut|jump|box|course|burpee|corde|double/, dos: /soulevé|deadlift|épaulé|clean|arraché|snatch|swing|extension|abdos|sit-up|thruster/, epaule: /équilibre|hspu|jeté|jerk|push press|arraché|snatch|ohs|dips|muscle|traction|développé|wall ball|thruster/, coude: /dips|traction|muscle|pompe/, poignet: /pompe|burpee|épaulé|clean|front|hspu/, hanche: /squat|fente|pistol|saut|swing/, ventre: /abdos|sit-up|crunch|genoux aux coudes|burpee/ };
  const hit = Object.keys(rx).filter(z => (Z[z] || 0) >= 2 && rx[z].test(txt)); if (hit.length) return { lvl: Math.max(...hit.map(z => Z[z])), z: hit };
  if (repOn() && IMPACT_RE.test(txt)) return { lvl: 2, z: repZones().length ? repZones() : ['jambe'] };
  if (medHigh() && w.niv >= 2 && lv !== 'deb') return { lvl: 2, z: ['coeur'] }; return null;
}
const wodLvl = id => WLVL[id] || (S.easy ? 'deb' : 'sc'); // version ouverte par défaut : la carte et la fiche montrent la même
// mention de la blessure, identique sur la carte et dans la fiche
const wodFlex = (w, lv) => careLow().length && /squat|fente|pistol|thruster|wall ball/i.test(wodLines0(w, lv).join(' '));
// douleur à la jambe aujourd’hui et WOD à risque ou tout en flexions : on propose la séance adaptée à la place
const wodNo = w => !!wodRisk(w, wodLvl(w.id)) || (painZs(4).some(z => LOWB.includes(z)) && wodFlex(w, wodLvl(w.id)));
function wodCare(w, lv) {
  const r = wodRisk(w, lv); if (!r && !careOn()) return ''; const why = careWhy(), W = why ? why[0].toUpperCase() + why.slice(1) + '. ' : '';
  return `<div class="tip" style="margin-top:8px;border-color:${r ? 'rgba(244,63,94,.55)' : 'rgba(56,189,248,.45)'}">🛡️ ${r ? (r.z.includes('coeur') ? 'Effort très intense : uniquement avec l’accord de ton médecin.' : `${esc(W)}${r.lvl >= 3 ? 'Cette version sollicite la zone : déconseillée. Prends un autre WOD ou une séance adaptée.' : 'Sans saut ni course, amplitude confortable, et arrête à la moindre douleur.'}`) : `${esc(W)}${wodFlex(w, lv) ? 'Ni saut ni course ici, mais des flexions : amplitude confortable, talons au sol. ' : 'Aucun mouvement à risque pour cette zone. '}Reste à 3/10 de douleur au maximum.`}</div>`;
}
// un seul libellé de durée : carte du jour, liste et fiche
function wodTime(w, lv) { return [w.dur ? wodDurOf(w, lv) + ' min' : '', w.cap ? 'limite ' + w.cap + ' min' : ''].filter(Boolean).join(' · '); }
function vWods() {
  const F = [['all', 'Tous'], ['ok', '✅ Mon matériel'], ...Object.entries(WOD_CAT).map(([k, v]) => [k, v[0] + ' ' + v[1]])];
  const L = WODS.filter(w => (!WN || w.niv === WN) && (WF === 'all' || (WF === 'ok' ? wodMatOk(w) : w.cat === WF)) && (!WQ || (w.n + ' ' + w.rx.join(' ')).toLowerCase().includes(WQ.toLowerCase())));
  const done = Object.keys(S.wods || {}).length;
  let h = `<h1 class="vt">🔥 WOD · Cross-training</h1><p class="mu small" style="margin:-4px 0 10px">${WODS.length} entraînements célèbres (${Object.entries(WOD_CAT).map(([k, v]) => `${v[1]} ${WODS.filter(w => w.cat === k).length}`).join(' · ')}), chacun en 3 versions : officielle, allégée, ${fem('débutant')}. ${done ? `${done} déjà réalisé${done > 1 ? 's' : ''}.` : ''}</p>
    <input class="in" placeholder="Rechercher (Fran, Murph, tractions…)" value="${esc(WQ)}" oninput="WQ=this.value;clearTimeout(window.__wq);window.__wq=setTimeout(()=>{render();const i=$('#view input');i&&(i.focus({preventScroll:true}),i.setSelectionRange(99,99));const n=$('#wodN');n&&n.scrollIntoView({block:'center'})},250)">
    <div class="chips" style="flex-wrap:nowrap;overflow-x:auto;margin:10px 0">${F.map(([k, l]) => `<button class="chip ${WF === k ? 'on' : ''}" onclick="WF='${k}';render()">${l}</button>`).join('')}</div>
    <div class="chips" style="flex-wrap:nowrap;overflow-x:auto;margin:-2px 0 10px">${[[0, 'Tous niveaux'], [1, '● ' + fem('Débutant')], [2, '●● Intermédiaire'], [3, '●●● ' + fem('Confirmé')], [4, '●●●● Élite']].map(([k, l]) => `<button class="chip ${WN === k ? 'on' : ''}" onclick="WN=${k};render()">${l}</button>`).join('')}</div>`;
  const today_ = typeof wodOfDay === 'function' ? wodOfDay() : WODS[Math.floor(Date.now() / 864e5) % WODS.length];
  if (WQ || WF !== 'all' || WN) h += `<div class="mu small" id="wodN" style="margin:4px 2px 8px" aria-live="polite">${L.length} résultat${L.length > 1 ? 's' : ''}${WQ ? ` pour « ${esc(WQ)} »` : ''}</div>`;
  if (WF === 'all' && !WQ) h += `<div class="card" style="border-color:rgba(249,115,22,.55);cursor:pointer" onclick="wodSheet('${today_.id}')"><div class="mu tiny">WOD DU JOUR${wodNo(today_) ? ' · déconseillé aujourd’hui' : ''}</div><b style="font-size:20px">${WOD_TYPE[today_.type][0]} ${today_.n}</b><div class="small" style="margin:2px 0 4px">⏱️ <b>${wodTime(today_, wodLvl(today_.id))}</b></div><div class="mu small" style="line-height:1.5"><b>Version ${esc(WLV[wodLvl(today_.id)])}</b><br>${wodLines(today_, wodLvl(today_.id)).map(x => esc(x)).join('<br>')}</div>${wodCare(today_, wodLvl(today_.id))}${wodNo(today_) ? `<button class="btn pri w" style="margin-top:10px" onclick="event.stopPropagation();dayPlanSheet()">⚡ Plutôt ma séance adaptée</button>` : ''}</div>`;
  if (careOn()) h += '<p class="mu small" style="margin:10px 2px 0">⚠️ = sollicite ta zone à ménager. L’appli te demande confirmation avant de le lancer.</p>';
  const cats = WF === 'all' || WF === 'ok' ? Object.keys(WOD_CAT) : [WF];
  cats.forEach(c => { const G = L.filter(w => w.cat === c); if (!G.length) return; h += `<h3 class="sec">${WOD_CAT[c][0]} ${WOD_CAT[c][1]} <span class="mu tiny">· ${G.length}</span></h3>` + G.map(w => { const b = wodBest(w.id), r = wodRisk(w, wodLvl(w.id));
    return `<button class="li" onclick="wodSheet('${w.id}')"><span class="em" style="font-size:22px">${WOD_TYPE[w.type][0]}</span><span class="t"><b>${w.n}${r ? ' ⚠️' : ''}</b><small>${WOD_TYPE[w.type][1]}${wodTime(w, wodLvl(w.id)) ? ' · ' + wodTime(w, wodLvl(w.id)) : ''} · ${'●'.repeat(w.niv)}${'○'.repeat(4 - w.niv)} · ${w.mat.map(m => WMAT[m]).join(', ')}${b ? ` · 🏅 ${wodRes(w, b)}` : ''}</small></span>${ic('right')}</button>`; }).join(''); });
  if (!L.length) h += '<div class="mu small" style="padding:20px;text-align:center">Aucun WOD ne correspond.</div>';
  h += `<p class="mu tiny" style="margin-top:14px;line-height:1.5">« Rx » = version officielle avec les charges de référence (homme / femme). Choisis la version qui te permet de garder une technique propre du début à la fin.</p>`;
  $('#view').innerHTML = h;
}
function wodSheet(id, lv) {
  const w = WODS.find(x => x.id === id); if (!w) return; lv = lv || wodLvl(id); WLVL[id] = lv;
  const H = ((S.wods || {})[id] || []).slice().reverse(), b = wodBest(id);
  sheet(`<div class="mu tiny">${WOD_CAT[w.cat][0]} ${WOD_CAT[w.cat][1].toUpperCase()}</div><h2 style="margin-top:2px" class="fav-h">${w.n}${favBtn('wod', w.id)}</h2>
    <div class="mu small">${WOD_TYPE[w.type][0]} ${WOD_TYPE[w.type][1]}${wodTime(w, lv) ? ' · ' + wodTime(w, lv) : ''} · difficulté ${'●'.repeat(w.niv)}${'○'.repeat(4 - w.niv)}</div>
    <div class="seg" style="margin:12px 0">${Object.entries(WLV).map(([k, l]) => `<button class="${lv === k ? 'on' : ''}" onclick="wodSheet('${id}','${k}')">${l}</button>`).join('')}</div>
    <div class="card" style="font-size:16px;line-height:1.7">${wodLines(w, lv).map((x, i) => /:$/.test(x) || /^✏️/.test(x) ? `<b style="display:block">${esc(x)}</b>` : `<div>• ${esc(x)}</div>`).join('')}</div>
    ${wodCare(w, lv)}
    ${(S.wodDefis || {})[id] ? `<div class="card" style="border-color:rgba(249,115,22,.6)"><b>🔥 Défi de ${esc(S.wodDefis[id].f)}</b><div class="small">Son score : <b>${wodRes(w, S.wodDefis[id].r)}</b>. À toi de le battre !</div></div>` : ''}
    ${w.tip ? `<p class="small mu" style="line-height:1.5">💡 ${esc(w.tip)}</p>` : ''}
    <div class="card small"><b>Repères (version Rx)</b><div class="grid3" style="margin-top:6px;text-align:center"><div>🥇<br>${w.bench[0]}</div><div>🥈<br>${w.bench[1]}</div><div>🥉<br>${w.bench[2]}</div></div></div>
    <div class="mu tiny" style="margin:4px 0 10px">Matériel : ${w.mat.map(m => WMAT[m]).join(', ')}. Échauffe-toi 10 min avant (cardio léger + mouvements du WOD à vide).</div>
    <button class="btn pri w" style="font-size:17px;padding:15px" onclick="wodStart('${id}','${lv}')">▶ Lancer le chrono</button>
    <div class="grid2" style="margin-top:8px"><button class="btn" onclick="wodLog('${id}','${lv}')">✍️ Noter un score</button><button class="btn" onclick="wodChallenge(null,'${id}')">🔥 Défier un ami</button></div>
    ${H.length ? `<h3 class="sec">Mes résultats</h3>${H.slice(0, 8).map(x => `<div class="row small" style="justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--line)"><span>${fmtDate(x.date, { day: 'numeric', month: 'short', year: '2-digit' })}</span><b>${wodRes(w, x)}${x === b ? ' 🏅' : ''}</b></div>`).join('')}` : ''}`);
}
async function wodStart(id, lv, go) {
  const w = WODS.find(x => x.id === id), rk = !go && wodRisk(w, lv); if (rk && !(await careAsk(w.n, careWhy() || 'effort très intense'))) return; closeSheet();
  if (!go && !(S.wodSkip || {})[w.ladder ? 'ladder' : w.type]) return wodRules(w, lv);
  awakeOn();
  const tot = w.type === 'amrap' ? wodDurOf(w, lv) * 60 : w.type === 'emom' ? wodDurOf(w, lv) * 60 : w.type === 'tabata' ? wodRoundsOf(w, lv) * 30 : w.type === 'time' ? (w.cap || 30) * 60 : 0;
  WT = { w, lv, tot, t0: 0, cd: 10, rounds: 0, run: true, okM: {}, reps: 0, repI: {} };
  let el = $('#wodT'); if (!el) { el = document.createElement('div'); el.id = 'wodT'; document.body.appendChild(el); } document.body.style.overflow = 'hidden';
  el.innerHTML = `<div class="wod-top"><b>${w.n}</b><span>${WLV[lv]}</span><button class="btn sm ghost" onclick="wodQuit()">${ic('x')}</button></div>
    <div class="wod-phase" id="wPh">Prêt ?</div><div class="wod-clock" id="wCl">10</div><div class="wod-sub" id="wSub"></div>
    <div class="wod-moves">${wodLines(w, lv).map(x => `<div>${esc(x)}</div>`).join('')}</div>
    <div class="wod-btns">${w.type === 'emom' ? (w.ladder ? `<button class="btn pri" id="wOk" onclick="wodMin(1)">✅ Minute réussie</button><button class="btn dan" onclick="wodMin(0)">❌ Pas fini : j’arrête</button>` : `<button class="btn pri" id="wOk" onclick="wodMin(1)">✅ Minute réussie</button><button class="btn" id="wKo" onclick="wodMin(0)">❌ Ratée</button>`)
      : w.type === 'tabata' || w.type === 'max' ? `<button class="btn pri wod-plus" onclick="wodRep(1)">+1 répétition</button><button class="btn" onclick="wodRep(-1)">−1</button>`
      : `<button class="btn" onclick="WT.rounds++;haptic(15);wodUi()">+1 tour</button>`}</div>
    <div class="wod-btns" style="margin-top:8px"><button class="btn" id="wPause" onclick="wodPause()" aria-label="Mettre en pause">⏸ Pause</button><button class="btn ${w.type === 'time' ? 'pri' : 'ghost'}" id="wEnd" onclick="wodFinish()">${w.type === 'time' ? '🏁 Terminé' : '■ Arrêter'}</button></div>`;
  if (S.voice !== false) say(`${w.n}. Départ dans 10 secondes.`);
  WT.iv = setInterval(wodTick, 250); wodUi();
}
// pause : le chrono s'arrête (et le compte à rebours aussi), on repart exactement où on en était
function wodPause() {
  if (!WT) return; const b = $('#wPause');
  if (!WT.paused) { WT.paused = Date.now(); if (b) b.textContent = '▶ Reprendre'; $('#wPh') && ($('#wPh').textContent = '⏸ En pause'); $('#wodT').classList.add('paused'); }
  else { const d = Date.now() - WT.paused; if (WT.t0) WT.t0 += d; if (WT.cdT) WT.cdT += d; WT.paused = 0; if (b) b.textContent = '⏸ Pause'; $('#wodT').classList.remove('paused'); wodUi(); }
}
function wodTick() {
  if (!WT || WT.paused) return; const now = Date.now();
  if (WT.cd > 0) { if (!WT.cdT) WT.cdT = now; const left = 10 - Math.floor((now - WT.cdT) / 1000); if (left !== WT.cd) { WT.cd = left; if (left <= 3 && left > 0) beep(660, 120); if (left <= 0) { WT.t0 = now; beep(990, 400); if (S.voice !== false) say('Go !'); } } return wodUi(); }
  const el = (now - WT.t0) / 1000, w = WT.w, s = Math.floor(el);
  if (s !== WT.last) { WT.last = s;
    if (w.type === 'emom' && s % 60 === 0 && s > 0 && s < WT.tot) { beep(880, 250); if (S.voice !== false) say(`Minute ${s / 60 + 1}`); }
    if (w.type === 'emom' && s % 60 >= 57) beep(660, 80);
    if (w.type === 'tabata') { const ph = s % 30; if (ph === 0) beep(990, 300); if (ph === 20) beep(500, 300); }
    if ((w.type === 'amrap' || w.type === 'emom' || w.type === 'tabata') && WT.tot - s === 60 && S.voice !== false) say('Dernière minute');
    if (WT.tot && s >= WT.tot) { beep(990, 700); if (S.voice !== false) say(w.type === 'time' ? 'Temps limite atteint' : 'Terminé !'); WT.done = true; return wodFinish(); } }
  wodUi();
}
function wodUi() {
  if (!WT || !$('#wodT')) return; const w = WT.w, set = (id, v) => { const e = $('#' + id); if (e) e.innerHTML = v; };
  if (WT.cd > 0) { set('wCl', WT.cd); set('wPh', 'Départ dans'); return; }
  const el = (Date.now() - WT.t0) / 1000;
  if (w.type === 'time') { set('wPh', 'Pour le temps'); set('wCl', fmtClock(el)); set('wSub', `Limite ${w.cap} min${WT.rounds ? ' · ' + WT.rounds + ' tour(s)' : ''}`); }
  else if (w.type === 'amrap') { set('wPh', 'AMRAP · temps restant'); set('wCl', fmtClock(WT.tot - el)); set('wSub', `${WT.rounds} tour(s) terminés`); }
  else if (w.type === 'emom') { const m = Math.floor(el / 60) + 1, st = WT.okM[m], nOk = Object.values(WT.okM).filter(x => x === 1).length; set('wPh', `Minute ${m} / ${wodDurOf(w, WT.lv)}${w.ladder ? ` · ${w.id === 'hsquat' && WT.lv === 'rx' ? 2 * m : m} répétitions` : ''}`); set('wCl', fmtClock(60 - el % 60));
    set('wSub', `${st === 1 ? '✅ Réussie : repos jusqu’au top' : st === 0 ? '❌ Ratée : repars au prochain top' : 'Fais tes répétitions puis touche ✅'} · ${nOk} réussie${nOk > 1 ? 's' : ''}`);
    const ok = $('#wOk'), ko = $('#wKo'); if (ok) ok.disabled = st !== undefined; if (ko) ko.disabled = st !== undefined; $('#wodT').classList.toggle('rest', st === 1); }
  else if (w.type === 'tabata') { const i = Math.floor(el / 30), ph = el % 30, work = ph < 20; WT.curI = i; set('wPh', `${work ? '💥 EFFORT' : '😮‍💨 REPOS'} · intervalle ${i + 1} / ${wodRoundsOf(w, WT.lv)} · ${WT.repI[i] || 0} rép. · total ${WT.reps}`); set('wCl', Math.ceil(work ? 20 - ph : 30 - ph)); const mv = (w[WT.lv] || []).filter(x => /^\d+ ×|^8 ×/.test(x)); set('wSub', mv.length ? esc(mv[Math.floor(i / 8) % mv.length]) : ''); $('#wodT').classList.toggle('rest', !work); }
  else { set('wPh', 'Chrono'); set('wCl', fmtClock(el)); set('wSub', `${WT.reps} répétition${WT.reps > 1 ? 's' : ''} comptée${WT.reps > 1 ? 's' : ''}`); }
}
async function wodQuit() { if (WT && WT.t0 && !await ask('Quitter sans enregistrer ?')) return; wodClose(); }
function wodClose() { if (WT) clearInterval(WT.iv); const e = $('#wodT'); if (e) e.remove(); document.body.style.overflow = ''; if (!S.awakeAll) awakeOff(); WT = null; }
function wodFinish() {
  if (!WT) return; if (WT.paused) { const d = Date.now() - WT.paused; if (WT.t0) WT.t0 += d; WT.paused = 0; } const w = WT.w, lv = WT.lv, sec = WT.t0 ? Math.round((Date.now() - WT.t0) / 1000) : 0, capHit = w.type === 'time' && WT.done, rounds = WT.rounds, okM = WT.okM, reps = WT.reps, fail = WT.fail, done = !!WT.done; wodClose(); wodLog(w.id, lv, { sec, capHit, rounds, okM, reps, fail, done, timed: true });
}
function wodLog(id, lv, o = {}) {
  const w = WODS.find(x => x.id === id), sec = o.sec || 0;
  const inp = w.type === 'time' ? (o.capHit ? `<p class="small">Temps limite atteint : combien de répétitions as-tu faites au total ?</p><input class="in" type="number" inputmode="numeric" id="wV" placeholder="Répétitions">` : `<label class="f">Temps (min : s)<div class="row" style="gap:6px"><input class="in" type="number" inputmode="numeric" id="wM" value="${sec ? Math.floor(sec / 60) : ''}" placeholder="min"><b>:</b><input class="in" type="number" inputmode="numeric" id="wS" value="${sec ? sec % 60 : ''}" placeholder="s"></div></label>`)
    : w.type === 'amrap' ? `<div class="grid2"><label class="f">Tours complets<input class="in" type="number" inputmode="numeric" id="wR" value="${o.rounds || ''}"></label><label class="f">+ répétitions<input class="in" type="number" inputmode="numeric" id="wP" placeholder="0"></label></div>`
    : w.type === 'emom' && o.timed ? wodEmomRes(w, o)
    : `<label class="f">${w.type === 'emom' ? 'Minutes réussies' : 'Total (' + (w.score || 'répétitions') + ')'}<input class="in" type="number" inputmode="numeric" id="wV" value="${o.reps || ''}"></label>${o.reps ? '<p class="mu tiny">Compté pendant le chrono, corrige si besoin.</p>' : ''}`;
  sheet(`<h2>📝 ${w.n} · ${WLV[lv]}</h2>${inp}
    ${rpeField('wE')}${o.timed ? '' : `<label class="f">Durée réelle (min)<input class="in" type="number" inputmode="numeric" id="wD" value="${wodDurOf(w, lv) || w.cap || ''}"></label>`}
    <label class="f">Note (charges, adaptations…)<input class="in" id="wNo" maxlength="120"></label>
    <button class="btn pri w" style="margin-top:10px" onclick="wodSave('${id}','${lv}',${o.timed ? Math.max(1, sec) : 0},${o.capHit ? 1 : 0})">Enregistrer</button>`);
}
// durée enregistrée = temps réellement passé (chrono), sinon le temps noté, sinon la durée prévue du WOD (score saisi à la main)
// v19.2 : jamais la durée prévue en cachette — chrono réel, sinon temps noté, sinon durée saisie (pré-remplie et visible)
function wodDur(w, r, sec) { const m = +(($('#wD') || {}).value || 0), t = sec || (w.type === 'time' && r.sec) || m * 60 || (wodDurOf(w, r.lv) || w.cap || 15) * 60; return exactDur(t); }
async function wodSave(id, lv, sec, cap) {
  const w = WODS.find(x => x.id === id), g = s => +(($('#' + s) || {}).value || 0), r = { date: today(), lv };
  if (sec && !(await shortOk(sec))) { closeSheet(); return toast('WOD non enregistré'); }
  if (w.type === 'time') { if (cap) { r.cap = 1; r.v = g('wV'); r.sec = w.cap * 60; } else { r.sec = g('wM') * 60 + g('wS'); if (!r.sec) return toast('Indique ton temps'); } }
  else if (w.type === 'amrap') { r.rounds = g('wR'); r.reps = g('wP'); r.v = r.rounds * 1000 + r.reps; }
  else { r.v = g('wV'); if (!r.v) return toast('Indique ton score'); }
  const prev = wodBest(id); S.wods = S.wods || {}; (S.wods[id] = S.wods[id] || []).push(r);
  const pr = !prev || wodBest(id) === r; const note = ($('#wNo') || {}).value || '';
  const sid = uid(); closeSheet(); addSession({ id: sid, date: today(), sport: 'hiit', nom: `WOD ${w.n} · ${lv === 'rx' ? 'Rx' : lv === 'sc' ? 'allégé' : fem('débutant')}`, dur: wodDur(w, r, sec), ...(sec ? { secR: sec } : {}), ...(sec ? { sec } : w.type === 'time' && r.sec ? { sec: r.sec } : {}), rpe: rpeGet('wE'), notes: `${wodRes(w, r)}${note ? ' · ' + note : ''}`, wod: id }); recapSoon(sid);
  if (pr && prev) setTimeout(() => toast(`🏅 Nouveau record sur ${w.n} !`, 4000), 800);
  const dF = (S.wodDefis || {})[id]; if (dF) { const won = w.type === 'time' ? (!r.cap && (dF.r.cap || r.sec < dF.r.sec)) : (r.v || 0) > (dF.r.v || 0); setTimeout(() => toast(won ? `🏆 Tu as battu ${dF.f} sur ${w.n} !` : `${dF.f} garde l’avantage… la revanche ?`, 4500), 1600); }
}
function wodRules(w, lv) {
  const k = w.ladder ? 'ladder' : w.type, R0 = WOD_RULES[k] || WOD_RULES.time;
  sheet(`<h2>${R0[0]}</h2><p class="mu small" style="margin-top:-4px">${esc(w.n)} · ${WLV[lv]}</p>
    <ol class="wod-rules">${R0[1].map(x => `<li>${x}</li>`).join('')}</ol>
    <div class="card small"><b>Au programme</b>${wodLines(w, lv).map(x => `<div>${esc(x)}</div>`).join('')}</div>
    <label class="row" style="gap:10px;margin:10px 0"><input type="checkbox" id="wRs"><span class="small">Je connais ce format, ne plus afficher</span></label>
    <button class="btn pri w" style="font-size:17px;padding:15px" onclick="if($('#wRs').checked){S.wodSkip=S.wodSkip||{};S.wodSkip['${k}']=1;save()}wodStart('${w.id}','${lv}',1)">▶ C’est parti (départ dans 10 s)</button>`);
}
/* EMOM : valider ou rater la minute en cours */
function wodMin(ok) {
  if (!WT || WT.cd > 0 || !WT.t0) return; const m = Math.floor((Date.now() - WT.t0) / 60000) + 1; if (WT.okM[m] !== undefined) return;
  WT.okM[m] = ok ? 1 : 0; haptic(ok ? 20 : [40, 30, 40]);
  if (!ok && WT.w.ladder) { WT.fail = m; if (S.voice !== false) say(`Terminé. ${m - 1} minutes réussies.`); return wodFinish(); }
  wodUi();
}
function wodRep(d) { if (!WT || WT.cd > 0) return; const i = WT.curI || 0; WT.repI[i] = Math.max(0, (WT.repI[i] || 0) + d); WT.reps = Math.max(0, WT.reps + d); haptic(8); wodUi(); }
/* fin d’EMOM : grille des minutes déjà remplie (✅ / ❌), modifiable d’un toucher, pas de question inutile */
function wodEmomRes(w, o) {
  const played = Math.min(w.dur, Math.max(1, Math.round(o.sec / 60))), used = Object.keys(o.okM || {}).length > 0;
  if (w.ladder) { const v = o.fail ? o.fail - 1 : Object.values(o.okM).filter(x => x === 1).length || played; return `<div class="card" style="text-align:center"><div class="mu small">Dernière minute réussie</div><div style="font-size:42px;font-weight:900">${v}</div></div><label class="f">Corriger si besoin<input class="in" type="number" inputmode="numeric" id="wV" value="${v}"></label>`; }
  window.__wm = Array.from({ length: played }, (_, i) => { const x = (o.okM || {})[i + 1]; return x === 0 ? 0 : x === 1 || !used || o.done ? 1 : 1; });
  const n = window.__wm.filter(Boolean).length;
  return `<div class="card" style="text-align:center"><div class="mu small">Minutes réussies</div><div style="font-size:42px;font-weight:900"><span id="wmN">${n}</span><small style="font-size:20px"> / ${w.dur}</small></div>${n === w.dur ? '<div>Toutes réussies 💪</div>' : ''}</div>
    <p class="mu tiny">Touche une minute pour la corriger (✅ réussie / ❌ ratée).</p>
    <div class="wod-grid">${window.__wm.map((x, i) => `<button class="wm ${x ? 'ok' : 'ko'}" onclick="wodWm(${i},this)">${i + 1}<br>${x ? '✅' : '❌'}</button>`).join('')}</div>
    <input type="hidden" id="wV" value="${n}">`;
}
function wodWm(i, b) { window.__wm[i] = window.__wm[i] ? 0 : 1; b.className = 'wm ' + (window.__wm[i] ? 'ok' : 'ko'); b.innerHTML = `${i + 1}<br>${window.__wm[i] ? '✅' : '❌'}`; const n = window.__wm.filter(Boolean).length; $('#wV').value = n; $('#wmN').textContent = n; haptic(6); }
// ---------- défi WOD ----------
async function wodChallenge(sid, wid) {
  const s = sid && S.sessions.find(x => x.id === sid), id = wid || (s && s.wod), w = WODS.find(x => x.id === id); if (!w) return;
  const r = ((S.wods || {})[id] || []).slice(-1)[0], b = wodBest(id), best = b || r;
  const url = appUrl() + '#w=' + await pack({ i: id, f: S.profile.prenom || SO().pseudo || '', r: best ? { lv: best.lv, sec: best.sec, rounds: best.rounds, reps: best.reps, v: best.v, cap: best.cap } : null });
  closeSheet(); sendShare({ url, text: `🔥 Défi Bogatyr : ${w.n} ! ${best ? `Mon score : ${wodRes(w, best)}. ` : ''}À toi de battre ça 💪` });
}
// ---------- lignes d'un niveau : toujours la fiche complète ----------
// Quand un niveau n'est décrit que par ses adaptations (« Pompes genoux »), on affiche l'adaptation puis la liste complète à faire.
function wodLines(w, lv) { return wodLines0(w, lv).map(perLegTxt); }
// v21.4 : dans les WOD, les fentes et step-ups sont comptées au total (alterné) : on précise le nombre par jambe
function perLegTxt(t) { return String(t).replace(/(\b(\d{1,3}(?:[  ]\d{3})*|\d+) ((?:pas de )?(?:fentes|step-ups?|montées sur box|pistols?)[^·,;()]*?))(?=\s*(?:$|[·,;(]))/gi, (m, all, n) => { const k = +n.replace(/\D/g, ''); return /par jambe/.test(m) || k < 2 ? m : `${all.trimEnd()} (${Math.ceil(k / 2).toLocaleString('fr-FR')} par jambe)`; }).replace(/\)\(/g, ') ('); }
function wodLines0(w, lv) {
  const L = w[lv] || w.rx; if (lv === 'rx' || L.length > 1 || w.rx.length < 2 || /·/.test(L[0])) return L;
  return [`✏️ Version ${lv === 'sc' ? 'allégée' : fem('débutant')} : ${L[0]}`, 'À faire (en appliquant cette adaptation) :', ...w.rx];
}
const wodDurOf = (w, lv) => (w.dl && w.dl[lv]) || w.dur, wodRoundsOf = (w, lv) => (w.rl && w.rl[lv]) || w.rounds || 32;
// ---------- WOD du jour compatible avec le profil ----------
function wodOfDay() {
  // v19.2 : sûr pour ta santé et ton matériel d’abord, puis à ton niveau (débutant : difficulté 1) si possible
  const d = Math.floor(Date.now() / 864e5), lv = userLvl(), safe = WODS.filter(w => !wodRisk(w, 'deb') && !wodRisk(w, 'sc') && !(careOn() && wodRisk(w, wodLvl(w.id))) && wodMatOk(w)), L = safe.filter(w => (w.niv || 1) <= Math.max(1, lv));
  const calm = L.filter(w => !wodFlex(w, wodLvl(w.id))), deb = WODS.filter(w => !wodRisk(w, 'deb')); // v22.3 : si rien n’est sûr en version allégée, au moins une version débutante sans risque (jamais un WOD au hasard)
  const pool = [calm, L, safe, deb.filter(wodMatOk), deb].find(x => x.length) || WODS; return pool[d % pool.length];
}
// ---------- Badges des héros (bogatyrs) ----------
function heroGap() { const D = [...new Set(S.sessions.map(s => s.date))].sort(); for (let i = 1; i < D.length; i++) if ((parseD(D[i]) - parseD(D[i - 1])) / 864e5 >= 30) return 1; return 0; }
function heroPrWeek() { const m = {}; S.sessions.forEach(s => (s.items || []).forEach(it => (Array.isArray(it.sets) ? it.sets : []).forEach(z => { if (z.pr) { const k = ymd(monday(parseD(s.date))); m[k] = (m[k] || 0) + 1; } }))); return Math.max(0, ...Object.values(m)); }
function heroWeeks2() { let best = 0, cur = 0; for (let k = 52; k >= 0; k--) { if (weekStats(-k).n >= 2) { cur++; best = Math.max(best, cur); } else cur = 0; } return best; }
