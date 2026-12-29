// ---------- v27.1 : échauffement au choix (guidé ou libre), compris dans la durée de la séance ----------
// Durée choisie par la personne (S.warmDur). Les mouvements tournent d’une séance à l’autre ; avec une jambe à ménager, on garde les versions prudentes de warmTxt.
const WU_DURS = [5, 8, 12, 15];
const WU_MOB = ['Cercles d’épaules, vers l’avant puis vers l’arrière', 'Cercles de hanches, dans les deux sens', 'Rotations douces du buste', 'Cercles de chevilles, un pied après l’autre', 'Rotations des coudes et des poignets', 'Chat-vache à quatre pattes'];
const WU_ALT = {
  quadris: ['12 squats à demi-amplitude'], fessiers: ['10 ouvertures de hanche à quatre pattes, par côté'], ischios: ['8 charnières de hanche à vide, dos droit'],
  pecs: ['10 pompes contre un mur et ouvertures de bras'], epaules: ['10 glissés de bras contre un mur'], abdos: ['20 secondes de gainage doux sur les genoux'], lombaires: ['8 bird dog par côté'],
};
const WU_SAY = ['Cardio léger', 'Cardio léger sans sauter', 'Échauffement terminé', ...WU_MOB, ...Object.values(WU_ALT).flat(), ...Object.values(WARM),
  '10 squats lents, amplitude confortable, sans douleur', 'cercles de chevilles assis : 20 s par pied', '20 s de suspension à la barre', '10 « superman » au sol + cercles de bras', '10 Y-T-W allongé sur le ventre, sans charge'];
function wuMove(k, n) {
  const base = warmTxt(k), legs = lowerRisk().some(z => ['cheville', 'jambe', 'genou'].includes(z)) && ['quadris', 'fessiers', 'ischios', 'mollets'].includes(k);
  const L2 = legs || base !== WARM[k] ? [base] : [base, ...(WU_ALT[k] || [])]; return L2[n % L2.length];
}
// les étapes : cardio (40 %), mobilité des articulations, puis activation des muscles du jour ; leur somme fait exactement la durée choisie
function warmPlan() {
  const min = warmMin(L), tot = Math.round(min * 60), n = S.sessions.length, Z = sessZones().filter(k => WARM[k] && k !== 'biceps').slice(0, min <= 5 ? 3 : 4);
  const low = lowerRisk().length > 0, nm = min <= 5 ? 1 : min <= 8 ? 2 : min <= 12 ? 3 : 4, mob = WU_MOB.map((x, i) => WU_MOB[(n + i) % WU_MOB.length]).slice(0, nm);
  const nb = mob.length + Z.length, each = Math.floor(tot * .6 / nb / 5) * 5, card = tot - each * nb;
  const steps = [{ ph: 'Cardio', t: low ? 'Cardio léger sans sauter' : 'Cardio léger', d: low ? 'marche sur place, vélo ou rameur' : 'jumping jacks, corde ou rameur', sec: card },
    ...mob.map(t => ({ ph: 'Mobilité', t, sec: each })), ...Z.map(k => ({ ph: 'Activation', t: wuMove(k, n), d: ZN[k], sec: each }))];
  return { min, Z, card, steps, ap: approachMin(L.items) };
}
// une série validée (ici ou sur la montre) = l’échauffement est derrière
const warmOff = () => !!L.warmDone || (L.items || []).some(it => it.sets.some(z => z.done));
function warmCard() {
  if (L && !L.tplMode && !L.warmDone && warmOff()) { L.warmDone = 1; wuStop(); }
  if (!L || L.tplMode || !L.items || !L.items.length || L.warmDone || L.sport === 'mobilite') return '';
  const W = warmPlan(); if (!W.min) return '';
  const free = S.warmMode === 'l';
  return `<div class="card warm"><div class="row" style="justify-content:space-between"><b>🔥 Échauffement · ${W.min} min</b><button class="btn sm ghost" onclick="L.warmDone=1;renderLive()">Passer</button></div>
    <div class="chips" style="margin:8px 0"><button class="chip ${free ? '' : 'on'}" onclick="S.warmMode='g';save();renderLive()">Guidé</button><button class="chip ${free ? 'on' : ''}" onclick="S.warmMode='l';save();renderLive()">Libre</button></div>
    ${free ? '<p class="mu small" style="margin:0 0 8px">À ta façon : cardio léger, puis les articulations que tu vas utiliser.</p>' : `<ol class="how" style="margin:6px 0">${W.steps.map(s => `<li>${esc(s.t[0].toUpperCase() + s.t.slice(1))} <span class="mu tiny">(${secTxt(s.sec)})</span></li>`).join('')}</ol>`}
    ${W.ap ? `<p class="mu tiny" style="margin:0 0 8px">Puis les séries d’approche du 1er gros exercice (≈ ${W.ap} min)</p>` : ''}
    <div class="grid2"><button class="btn sm" onclick="${free ? `countdown(${W.min * 60},'Échauffement',()=>{L.warmDone=1;renderLive()})` : 'wuStart()'}">${ic('play')}${free ? `Minuteur ${W.min} min` : 'Me guider'}</button><button class="btn sm pri" onclick="L.warmDone=1;renderLive();toast('🔥 Échauffé, c’est parti !')">${ic('check')}C’est fait</button></div></div>`;
}
let WU = null;
function wuSay(t) { if (S.wuVoice !== false) voix(t, { now: 1 }); }
function wuStart() {
  wuStop(); const W = warmPlan();
  WU = { steps: W.steps, i: -1, end: 0, pz: 0 };
  const d = document.createElement('div'); d.id = 'wu'; d.className = 'guide zen'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Échauffement guidé');
  d.innerHTML = `<div class="gtop"><button class="btn sm ghost" onclick="wuStop()" aria-label="Fermer l’échauffement">${ic('x')}</button><b>🔥 Échauffement</b><span class="mu tiny" id="wuN"></span></div>
    <div class="zen-stage"><div class="zen-sub" id="wuP"></div><div class="zen-ph" id="wuS" style="font-size:64px"></div><div class="zen-txt on" id="wuT"></div><div class="zen-sub" id="wuD"></div></div>
    <p class="mu tiny" style="text-align:center">Amplitude confortable : arrête si ça fait mal. <span id="wuX"></span></p>
    <div class="row" style="gap:10px;justify-content:center"><button class="btn" id="wuPz" onclick="wuPause()">⏸ Pause</button><button class="btn pri" onclick="wuNext()">Suivant</button><button class="btn" onclick="S.wuVoice=S.wuVoice===false;save();this.textContent=S.wuVoice===false?'🔇 Voix':'🔊 Voix'">${S.wuVoice === false ? '🔇 Voix' : '🔊 Voix'}</button></div>`;
  document.body.appendChild(d); wuNext(); if (WU) WU.iv = setInterval(wuTick, 200);
}
function wuNext() {
  if (!WU) return; const s = WU.steps[++WU.i];
  if (!s) { wuStop(); if (L) { L.warmDone = 1; renderLive(); } wuSay('Échauffement terminé'); toast('🔥 Échauffé, c’est parti !'); return; }
  WU.end = Date.now() + s.sec * 1000; if (WU.pz) WU.pz = Date.now();
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; }, nx = WU.steps[WU.i + 1];
  set('#wuN', `${WU.i + 1} / ${WU.steps.length}`); set('#wuP', s.ph); set('#wuT', s.t[0].toUpperCase() + s.t.slice(1)); set('#wuD', s.d || ''); set('#wuX', nx ? `Ensuite : ${nx.t}` : ''); set('#wuS', mmss(s.sec));
  haptic(90); wuSay(s.t);
}
function wuTick() {
  if (!WU || WU.pz) return; if (!L) return wuStop();
  const left = Math.ceil((WU.end - Date.now()) / 1000); if (left <= 0) return wuNext();
  const e = $('#wuS'); if (e) e.textContent = mmss(left);
}
function wuPause() { if (!WU) return; const b = $('#wuPz'); if (WU.pz) { WU.end += Date.now() - WU.pz; WU.pz = 0; if (b) b.textContent = '⏸ Pause'; } else { WU.pz = Date.now(); voixStop(); if (b) b.textContent = '▶ Reprendre'; } }
function wuStop() { if (WU) clearInterval(WU.iv); WU = null; const e = $('#wu'); if (e) e.remove(); }
function warmChips(fn, cur) { return `<div class="chips">${WU_DURS.map(v => `<button class="chip ${cur === v ? 'on' : ''}" onclick="${fn}(${v})">${v} min</button>`).join('')}</div>`; }
// réglage depuis « Avant de commencer » : la durée totale prévue est gardée, les exercices s’ajustent
function warmPick(v) {
  S.warmDur = v; save(); const T = PREP.T, keep = { T: PREP.T, orig: PREP.orig }, src = (PREP.opt || {}).src, prog = !!(src && src.type === 'prog');
  // tes séances types, celles du coach et la rééducation ne sont pas réécrites
  const id = (prog && S.prog && S.prog.id) || '', fit = id !== 'coachp' && !/^reh_/.test(id) && (prog || PREP.sess.tgt || PREP.sess.fitT);
  if (fit) PREP.sess = fitDur(JSON.parse(PREP.orig), T, { prog: prog || !!PREP.sess.tgt, live: PREP.opt });
  Object.assign(PREP, { sess: PREP.sess }, keep); prepSheet(PREP.sess, PREP.opt);
}
function warmDefault(v) { S.warmDur = v; save(); render(); }
