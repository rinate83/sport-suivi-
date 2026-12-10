/* v11.2 — Durées faciles à régler (±1, 5, 10, 20 min), courbes de séance (profil effort / récup en direct et dans le bilan,
   charges série par série), tempo expliqué en animation et métronome visuel + sonore pendant la série */

// ---------- sélecteur de durée ----------
let DP = null;
function durPick(title, sec, cb, opt = {}) {
  DP = { v: Math.max(0, Math.round(+sec || 0)), cb, go: opt.go, min: opt.min ?? 5, max: opt.max ?? 4 * 3600 };
  const B = (d, l) => `<button class="btn" style="padding:12px 0" onclick="dpAdd(${d})">${l}</button>`;
  sheet(`<h2>⏱ ${esc(title)}</h2>
    <div id="dpV" style="font-size:56px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums;margin:6px 0 2px">${mmss(DP.v)}</div><div class="mu tiny" id="dpT" style="text-align:center;margin-bottom:10px">${restTxt(DP.v)}</div>
    <div class="grid4" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${B(-1200, '−20 min')}${B(-600, '−10 min')}${B(-300, '−5 min')}${B(-60, '−1 min')}${B(60, '+1 min')}${B(300, '+5 min')}${B(600, '+10 min')}${B(1200, '+20 min')}</div>
    <div class="grid2" style="margin-top:6px">${B(-15, '−15 s')}${B(15, '+15 s')}</div>
    <div class="chips" style="flex-wrap:wrap;gap:6px;margin-top:10px">${(opt.presets || [5, 10, 15, 20, 30, 40, 45, 60]).map(m => `<button class="chip" onclick="dpSet(${m * 60})">${m} min</button>`).join('')}</div>
    <label class="f" style="margin-top:10px">Ou tapez la durée (ex. 25, 12:30, 90s)<input class="in" id="dpI" inputmode="text" placeholder="minutes ou mm:ss" onchange="dpTyped(this.value)"></label>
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

// ---------- courbe de séance : effort / récupération, avec la position en direct ----------
const PROF_H = { wu: .42, w: 1, r: .28, cd: .35, x: .6, gap: 0 }, PROF_C = { wu: '#60a5fa', w: '#ef4444', r: '#22c55e', cd: '#60a5fa', x: '#a78bfa' };
function profSvg(ph, cur, opt = {}) {
  const T = ph.reduce((a, p) => a + (+p[1] || 0), 0); if (!T) return '';
  const W = 320, H = opt.h || 74, top = 4, bot = 14, hh = H - top - bot; let x = 0;
  const bars = ph.map(([t, d]) => { const w = d / T * W, h = (PROF_H[t] || .5) * hh, done = cur != null && x + w <= cur / T * W + .01;
    const r = `<rect x="${x.toFixed(1)}" y="${(top + hh - h).toFixed(1)}" width="${Math.max(.8, w - .7).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${PROF_C[t] || '#94a3b8'}" opacity="${done ? .4 : .95}"/>`; x += w; return r; }).join('');
  const mins = T / 60, step = [1, 2, 5, 10, 15, 20, 30, 60].find(s => mins / s <= 6) || 60;
  let ticks = ''; for (let m = step; m < mins; m += step) { const tx = m * 60 / T * W; ticks += `<line x1="${tx}" x2="${tx}" y1="${top}" y2="${top + hh}" stroke="currentColor" stroke-opacity=".12"/><text x="${tx}" y="${H - 2}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".55">${m}′</text>`; }
  const mk = cur != null ? `<line x1="${(cur / T * W).toFixed(1)}" x2="${(cur / T * W).toFixed(1)}" y1="0" y2="${top + hh + 2}" stroke="#fff" stroke-width="2"/><circle cx="${(cur / T * W).toFixed(1)}" cy="2" r="3" fill="#fff"/>` : '';
  const used = [...new Set(ph.map(p => p[0]))].filter(t => t !== 'gap'), L0 = { wu: 'Échauffement', w: 'Effort', r: 'Récup', cd: 'Retour au calme', x: 'Travail' };
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible;color:var(--tx)" role="img" aria-label="Déroulé de la séance">${ticks}${bars}${mk}<text x="${W}" y="${H - 2}" font-size="9" text-anchor="end" fill="currentColor" opacity=".7">${restTxt(Math.round(T))}</text></svg>`
    + (opt.legend === false ? '' : `<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:4px">${used.map(t => `<span class="mu tiny"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${PROF_C[t]};margin-right:4px"></i>${L0[t] || t}</span>`).join('')}</div>`);
}
const ctPh = c => { const ph = []; for (let q = 0; q < c.k; q++) { ph.push(['w', Math.round(c.w * 60)]); if (c.r && q < c.k - 1) ph.push(['r', Math.round(c.r * 60)]); } return ph; };
function ctDur(k) {
  const c = L.ctCfg; ['ctK', 'ctS'].forEach(id => { const e = $('#' + id); if (e) c[id === 'ctK' ? 'k' : 'spm'] = +e.value || c[id === 'ctK' ? 'k' : 'spm']; });
  durPick(k === 'w' ? 'Durée de chaque répétition' : 'Récupération entre les répétitions', Math.round((c[k] || 0) * 60), v => { L.ctCfg[k] = v / 60; renderLive(); }, { go: () => { if ($('#ctK')) ctGo(); }, goLabel: 'Valider et démarrer le minuteur', min: k === 'w' ? 15 : 0, presets: k === 'w' ? [1, 2, 5, 10, 15, 20, 30, 45, 60] : [0.5, 1, 2, 3, 5] });
}

// ---------- graphiques dans le détail d’une séance ----------
const SET_COL = ['#818cf8', '#f59e0b', '#22c55e', '#ef4444', '#38bdf8', '#e879f9', '#a3e635', '#fb7185'];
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

// ---------- tempo : explication animée ----------
let DEMO = null;
const TPH = [['Descente', 'freinez la charge', '#38bdf8', '⬇️'], ['Pause en bas', 'immobile, sans rebond', '#f59e0b', '⏸'], ['Montée', 'poussez ou tirez', '#22c55e', '⬆️'], ['Pause en haut', 'bras / jambes tendus', '#f59e0b', '⏸']];
function tempoSteps(code, k) { const p = tempoParse(code) || [3, 0, 1, 0]; return `<div class="met-steps">${TPH.map((x, i) => `<span class="${k === i ? 'on' : ''}" style="--c:${x[2]}">${x[3]} ${p[i] === .6 ? 'X' : p[i]}${p[i] === .6 ? '' : ' s'}<small>${x[0]}</small></span>`).join('')}</div>`; }
function tempoHelp(code, i) {
  code = tempoCode(code || '3-1-1-0') || '3-1-1-0'; const p = tempoParse(code);
  sheet(`<h2>🎵 Comprendre le tempo ${code}</h2>
    <p class="small" style="margin:4px 0 10px">Les 4 chiffres sont des <b>secondes</b>, dans l’ordre du mouvement. Regardez la charge bouger : c’est exactement le rythme à suivre.</p>
    <div class="met-demo"><div class="met-track"><div class="met-ball" id="demoBall"></div><span class="met-lbl top">haut</span><span class="met-lbl bot">bas</span></div>
      <div style="flex:1"><div class="met-ph" id="demoPh" style="font-size:22px">—</div><div class="mu small" id="demoSub"></div><div id="demoSteps">${tempoSteps(code, -1)}</div></div></div>
    <div class="card" style="margin-top:10px;font-size:14px;line-height:1.55">
      <b>1er chiffre : ${p[0] === .6 ? 'X' : p[0] + ' s'} de descente</b> (ou de retour) : vous freinez la charge. C’est la phase qui travaille le plus les tendons.<br>
      <b>2e : ${p[1]} s de pause en bas</b>, en position étirée, sans rebondir.<br>
      <b>3e : ${p[2] === .6 ? 'X = montée explosive' : p[2] + ' s de montée'}</b> : vous poussez ou tirez${p[2] === .6 ? ' le plus vite possible, en restant propre' : ''}.<br>
      <b>4e : ${p[3]} s de pause en haut</b>${p[3] ? '' : ' : on enchaîne directement'}.<br>
      <span class="mu">Exemple au squat : ${p[0] === .6 ? 'descente rapide' : p[0] + ' s pour descendre'}, ${p[1] ? p[1] + ' s immobile en bas, ' : ''}${p[2] === .6 ? 'remontée explosive' : p[2] + ' s pour remonter'}${p[3] ? ', ' + p[3] + ' s en haut' : ''}.</span></div>
    <div class="tip" style="margin-top:8px">🔊 Pendant la série, avec ▶ Métronome : un son <b>grave</b> lance la descente, un son <b>aigu</b> la montée, un petit tic marque chaque seconde, et la voix compte les répétitions.</div>
    ${i != null ? `<button class="btn pri w" style="margin-top:12px" onclick="closeSheet();S.tempoSeen=1;save();tempoGo(${i},1)">▶ Lancer le métronome pour ma série</button>` : `<button class="btn w" style="margin-top:12px" onclick="closeSheet()">J’ai compris</button>`}`);
  clearInterval(DEMO); const t0 = performance.now(), ph = p.map((d, k) => [k, d]).filter(x => x[1] > 0), cyc = ph.reduce((a, x) => a + x[1], 0);
  DEMO = setInterval(() => { const ball = $('#demoBall'); if (!ball) { clearInterval(DEMO); return; } const t = ((performance.now() - t0) / 1000) % cyc; let r = t, k = 0; while (k < ph.length - 1 && r >= ph[k][1]) { r -= ph[k][1]; k++; }
    const [pk, d] = ph[k], f = r / d; metPos(ball, pk, f); const P = TPH[pk]; $('#demoPh').textContent = `${P[3]} ${P[0]}`; $('#demoPh').style.color = P[2]; $('#demoSub').textContent = `${P[1]} · ${d === .6 ? 'vite !' : Math.max(1, Math.ceil(d - r)) + ' s'}`; $('#demoSteps').innerHTML = tempoSteps(code, pk); }, 50);
}
function metPos(ball, pk, f) { const y = pk === 0 ? f : pk === 1 ? 1 : pk === 2 ? 1 - f : 0; ball.style.top = `calc(${(y * 100).toFixed(1)}% - ${(y * 34).toFixed(1)}px)`; ball.style.background = TPH[pk][2]; }

// ---------- métronome visuel + sonore pendant la série ----------
let MET = null;
function tempoGo(i, seen) {
  const it = L.items[i], j = it.sets.findIndex(z => !z.done); if (j < 0) return toast('Toutes les séries sont faites');
  if (!seen && !S.tempoSeen) return tempoHelp(it.tempo || '3-0-1-0', i);
  const z = it.sets[j], reps = +z.reps || it.target || 8, code = tempoCode(it.tempo || '3-0-1-0'), p = tempoParse(code), ph = p.map((d, k) => [k, d]).filter(x => x[1] > 0);
  metStop(); awakeOn(); MET = { i, j, reps, rep: 0, ph, k: -1, code, t0: performance.now() + 3000, tut: reps * p.reduce((a, b) => a + b, 0), cyc: ph.reduce((a, x) => a + x[1], 0) };
  const d = document.createElement('div'); d.id = 'metBar'; d.className = 'met-bar';
  d.innerHTML = `<div class="met-top"><b>${esc(mvName(it))}</b><span>Série ${j + 1} · ${reps} répétitions · tempo ${code}</span></div>
    <div class="met-main"><div class="met-track big"><div class="met-ball" id="metBall"></div><span class="met-lbl top">haut</span><span class="met-lbl bot">bas</span></div>
      <div class="met-info"><div class="met-ph" id="metPh">Placez-vous</div><div class="met-sec" id="metSec">3</div><div class="met-rep" id="metN">Départ dans…</div></div></div>
    <div id="metSteps">${tempoSteps(code, -1)}</div><div class="pbar" style="margin:12px 0"><i id="metP" style="width:0%"></i></div>
    <div class="grid3"><button class="btn" onclick="metMute()" id="metM">${S.metVoice === false ? '🔇 Voix coupée' : '🔊 Voix'}</button><button class="btn" onclick="const k=MET.i;metStop();tempoHelp('${code}',k)">❓ Le tempo</button><button class="btn" onclick="metStop()">✕ Arrêter</button></div>`;
  document.body.appendChild(d); if (S.metVoice !== false && S.voice !== false) say('Placez-vous. Trois, deux, un.');
  MET.iv = setInterval(metTick, 40);
}
function metMute() { S.metVoice = S.metVoice === false ? true : false; save(); const b = $('#metM'); if (b) b.textContent = S.metVoice === false ? '🔇 Voix coupée' : '🔊 Voix'; }
function metTick() {
  if (!MET) return; const now = performance.now(), voice = S.metVoice !== false && S.voice !== false;
  if (now < MET.t0) { const n = Math.ceil((MET.t0 - now) / 1000); if (MET.cd !== n) { MET.cd = n; beep(660, 80); const e = $('#metSec'); if (e) e.textContent = n; } return; }
  const el = (now - MET.t0) / 1000, rep = Math.floor(el / MET.cyc) + 1;
  if (rep > MET.reps) { const it = L.items[MET.i], z = it.sets[MET.j]; beep(990, 500); if (voice) say('Série terminée, bravo'); z.tut = Math.round(MET.tut); const { i, j } = MET; metStop(); if (!z.done) toggleSet(i, j); return; }
  let t = el % MET.cyc, k = 0; while (k < MET.ph.length - 1 && t >= MET.ph[k][1]) { t -= MET.ph[k][1]; k++; }
  const [pk, d] = MET.ph[k], P = TPH[pk];
  if (rep !== MET.rep || k !== MET.k) {
    const newRep = rep !== MET.rep; MET.rep = rep; MET.k = k; MET.lastS = -1;
    beep(pk === 0 ? 440 : pk === 2 ? 880 : 620, pk === 1 || pk === 3 ? 70 : 180); if (pk === 2 && d === .6) setTimeout(() => beep(1100, 60), 90); haptic(pk === 2 ? 25 : 12);
    if (voice) { if (newRep) say(rep === MET.reps ? 'Dernière' : String(rep)); else if (rep <= 2 && d >= 1.5) say(pk === 2 ? 'Monte' : pk === 0 ? 'Descends' : 'Pause'); }
    const bar = $('#metBar'); if (bar) bar.style.setProperty('--mc', P[2]); const st = $('#metSteps'); if (st) st.innerHTML = tempoSteps(MET.code, pk);
    const ph = $('#metPh'); if (ph) { ph.textContent = `${P[3]} ${P[0]}`; ph.style.color = P[2]; } const n = $('#metN'); if (n) n.textContent = `Répétition ${rep} / ${MET.reps}`;
  }
  const sNow = Math.floor(t); if (sNow !== MET.lastS) { MET.lastS = sNow; if (sNow > 0) beep(300, 25); }
  const ball = $('#metBall'); if (ball) metPos(ball, pk, d ? t / d : 1);
  const sec = $('#metSec'); if (sec) sec.textContent = d === .6 ? 'Vite !' : Math.max(1, Math.ceil(d - t));
  const pb = $('#metP'); if (pb) pb.style.width = Math.min(100, (el / (MET.cyc * MET.reps)) * 100).toFixed(1) + '%';
}
function metStop() { if (MET) clearInterval(MET.iv); MET = null; const d = $('#metBar'); if (d) d.remove(); }

// ---------- rappel avant de commencer : ce qu’il faut faire, en bref ----------
let BRIEF_GO = null;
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
