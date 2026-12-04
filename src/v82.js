/* =====================================================================
   Bogatyr v9.4 : VÉLO pour cyclistes confirmés
   - créateur de séances structurées (écrire « 3x12min 95% r4min » ou partir d’un modèle, puis régler aux boutons ±)
   - mode guidé (watts cibles, chrono par bloc, bips), export Zwift (.zwo)
   - puissance des sorties (saisie, fichiers .fit, Strava) : moyenne, normalisée, max, cadence, meilleures valeurs
   - TSS / IF et courbe forme (CTL) · fatigue (ATL) · fraîcheur (TSB)
   ===================================================================== */
const ftpW = () => +perf().ftp || 0;
const ftpX = () => ftpW() || 200; /* sans FTP renseignée : base 200 W, signalée à l’écran */
/* zones en % de FTP (Coggan) + sweet spot */
const BZ = [[55, 'Z1', 'Récupération', '#64748b'], [75, 'Z2', 'Endurance', '#3b82f6'], [87, 'Z3', 'Tempo', '#22c55e'], [94, 'SS', 'Sweet spot', '#eab308'], [105, 'Z4', 'Seuil', '#f97316'], [120, 'Z5', 'VO2max', '#ef4444'], [9999, 'Z6', 'Anaérobie / sprint', '#a855f7']];
const bz = p => BZ.find(z => p <= z[0]) || BZ.at(-1);
const bkW = (p, f = ftpX()) => Math.round(f * p / 100);
const bkClk = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const durTx = s => s >= 3600 ? Math.floor(s / 3600) + 'h' + (s % 3600 >= 60 ? String(Math.round(s % 3600 / 60)).padStart(2, '0') : '') : s >= 60 ? Math.floor(s / 60) + 'min' + (s % 60 ? String(s % 60).padStart(2, '0') : '') : s + 's';

/* ---------- 1. Écrire une séance en texte libre ----------
   « 15min ech, 3x12min 95% r4min, 10min calme » · « 5x4' 120% r3' 50% » · « 1h30 z2 cad 90 » · « 10min 50-75% » · « 2x20min 280w r5min » */
const BK_ZW = { z1: 50, recup: 50, z2: 68, endurance: 68, z3: 82, tempo: 82, ss: 91, sweetspot: 91, z4: 100, seuil: 100, ftp: 100, z5: 112, vo2: 115, vo2max: 115, z6: 130, anaerobie: 130, sprint: 160 };
function bkDur(t) {
  let s = 0, hit = false; t = t.replace(/(\d+)\s*h\s*(\d{1,2})(?![\d%w])/g, (_, h, m) => { s += h * 3600 + m * 60; hit = true; return ' '; })
    .replace(/(\d+(?:[.,]\d+)?)\s*h\b/g, (_, h) => { s += parseFloat(h.replace(',', '.')) * 3600; hit = true; return ' '; })
    .replace(/(\d+)\s*(?:min|mn|m|')\s*(\d{1,2})(?:\s*(?:s|sec|"))?(?![\d%w])/g, (_, m, x) => { s += m * 60 + +x; hit = true; return ' '; })
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:min|mn|m|')(?![a-z])/g, (_, m) => { s += parseFloat(m.replace(',', '.')) * 60; hit = true; return ' '; })
    .replace(/(\d+)\s*(?:s|sec|secondes?|")(?![a-z])/g, (_, x) => { s += +x; hit = true; return ' '; });
  return { s: hit ? Math.round(s) : 0, rest: t };
}
function bkPart(t, def) {
  t = ' ' + t + ' '; const o = {}, f = ftpX();
  t = t.replace(/(?:cad(?:ence)?\s*(\d{2,3}))|(?:(\d{2,3})\s*(?:rpm|tr\/?min|tpm))/, (_, a, b) => { o.c = +(a || b); return ' '; });
  t = t.replace(/(\d{2,3})\s*-\s*(\d{2,3})\s*%/, (_, a, b) => { o.p = +a; o.p2 = +b; return ' '; });
  t = t.replace(/(\d{2,4})\s*-\s*(\d{2,4})\s*w\b/, (_, a, b) => { o.p = Math.round(a / f * 100); o.p2 = Math.round(b / f * 100); return ' '; });
  if (o.p == null) t = t.replace(/(\d{2,3})\s*%/, (_, a) => { o.p = +a; return ' '; });
  if (o.p == null) t = t.replace(/(\d{2,4})\s*w(?:atts?)?\b/, (_, a) => { o.p = Math.round(a / f * 100); return ' '; });
  if (o.p == null) { const z = Object.keys(BK_ZW).find(k => new RegExp('\\b' + k + '\\b').test(t)); if (z) o.p = BK_ZW[z]; }
  const d = bkDur(t); o.s = d.s;
  if (o.p == null) Object.assign(o, def);
  return o;
}
function bkParse(txt) {
  const out = [];
  String(txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/×/g, 'x').replace(/’/g, "'").split(/[,;\n+]|\bpuis\b/).map(x => x.trim()).filter(Boolean).forEach(seg => {
    const m = seg.match(/^(\d{1,2})\s*x\s*\(?(.+?)\)?$/);
    if (m) {
      const [on, off] = m[2].split(/\s(?:r|rec|recup|recuperation)\s*(?=\d)|\s*\/\s*|\brecup(?:eration)?\b|\br(?=\d)/);
      const A = bkPart(on || '', { p: 100 }), B = off ? bkPart(off, { p: 50 }) : null;
      if (!A.s) return; out.push({ k: 'rep', n: clamp(+m[1], 1, 50), on: { s: A.s, p: A.p, ...(A.c ? { c: A.c } : {}) }, off: B && B.s ? { s: B.s, p: B.p, ...(B.c ? { c: B.c } : {}) } : null });
      return;
    }
    const wu = /\b(ech|echauf\w*|warm\s*up|wu|activation)\b/.test(seg), cd = /\b(calme|retour|cool\s*down|cd|decrassage)\b/.test(seg);
    const P = bkPart(seg, wu ? { p: 50, p2: 75 } : cd ? { p: 65, p2: 45 } : { p: 65 }); if (!P.s) return;
    out.push({ k: wu ? 'wu' : cd ? 'cd' : 'st', s: P.s, p: P.p, ...(P.p2 != null ? { p2: P.p2 } : {}), ...(P.c ? { c: P.c } : {}) });
  });
  return out.map(x => x.k === 'rep' ? { ...x, on: { ...x.on, p: clamp(x.on.p, 30, 250) }, off: x.off && { ...x.off, p: clamp(x.off.p, 30, 250) } } : { ...x, p: clamp(x.p, 30, 250), ...(x.p2 != null ? { p2: clamp(x.p2, 30, 250) } : {}) });
}
/* et le chemin inverse : les réglages aux boutons réécrivent le texte */
function bkText(steps) {
  const one = (o, kw) => `${durTx(o.s)}${kw ? ' ' + kw : ''} ${o.p2 != null ? o.p + '-' + o.p2 : o.p}%${o.c ? ' cad ' + o.c : ''}`;
  return steps.map(x => x.k === 'rep' ? `${x.n}x${durTx(x.on.s)} ${x.on.p}%${x.on.c ? ' cad ' + x.on.c : ''}${x.off ? ' r' + durTx(x.off.s) + ' ' + x.off.p + '%' + (x.off.c ? ' cad ' + x.off.c : '') : ''}` : one(x, x.k === 'wu' ? 'ech' : x.k === 'cd' ? 'calme' : '')).join(', ');
}
/* segments à plat, dans l’ordre où on les roule */
function bkSegs(steps) {
  const S2 = []; steps.forEach((x, i) => {
    if (x.k === 'rep') for (let r = 0; r < x.n; r++) { S2.push({ ...x.on, lab: `Intervalle ${r + 1}/${x.n}`, kind: 'on', i, r }); if (x.off && (r < x.n - 1 || i < steps.length - 1)) S2.push({ ...x.off, lab: `Récupération ${r + 1}/${x.n}`, kind: 'off', i, r }); }
    else S2.push({ ...x, lab: x.k === 'wu' ? 'Échauffement' : x.k === 'cd' ? 'Retour au calme' : bz(x.p)[2], kind: x.k, i });
  });
  let t = 0; S2.forEach(s => { s.t0 = t; t += s.s; }); return S2;
}
const segP = (g, u) => g.p2 != null ? g.p + (g.p2 - g.p) * u : g.p; /* u = avancement 0..1 dans le segment */
function bkStats(steps, f = ftpX()) {
  const G = bkSegs(steps); let T = 0, e = 0, q = 0; const zt = {};
  G.forEach(g => { for (let k = 0; k < g.s; k += 5) { const dt = Math.min(5, g.s - k), p = segP(g, (k + dt / 2) / g.s), w = f * p / 100; T += dt; e += w * dt; q += Math.pow(w, 4) * dt; const z = bz(p)[1]; zt[z] = (zt[z] || 0) + dt; } });
  const np = T ? Math.pow(q / T, .25) : 0, IF = f ? np / f : 0;
  return { sec: T, avg: T ? Math.round(e / T) : 0, np: Math.round(np), IF: +IF.toFixed(2), tss: Math.round(T / 3600 * IF * IF * 100), kj: Math.round(e / 1000), zt };
}
/* profil de la séance (SVG) : largeur = durée, hauteur = intensité, couleur = zone */
function bkSvg(steps, cur, h = 90) {
  const G = bkSegs(steps), T = G.reduce((a, g) => a + g.s, 0) || 1, W = 340, top = Math.max(130, ...G.map(g => Math.max(g.p, g.p2 || 0))), y = p => h - (p / top) * (h - 6);
  const bars = G.map(g => { const x0 = g.t0 / T * W, x1 = (g.t0 + g.s) / T * W, a = g.p, b = g.p2 != null ? g.p2 : g.p; return `<path d="M${x0.toFixed(1)},${h} L${x0.toFixed(1)},${y(a).toFixed(1)} L${x1.toFixed(1)},${y(b).toFixed(1)} L${x1.toFixed(1)},${h} Z" fill="${bz((a + b) / 2)[3]}" opacity=".9"/>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" class="bk-svg" style="height:${h}px"><line x1="0" x2="${W}" y1="${y(100)}" y2="${y(100)}" stroke="currentColor" stroke-dasharray="3 3" opacity=".35"/>${bars}${cur != null ? `<line x1="${cur / T * W}" x2="${cur / T * W}" y1="0" y2="${h}" stroke="var(--tx)" stroke-width="2"/>` : ''}</svg>`;
}

/* ---------- 2. Créateur de séance ---------- */
const BK_PRESETS = [
  ['Endurance Z2', '15min ech, 1h30 z2 cad 90, 15min calme'], ['Sweet spot 3×15', '15min ech, 3x15min 90% r5min, 10min calme'], ['Seuil 2×20', '15min ech, 2x20min 100% r5min, 10min calme'],
  ['VO2max 5×4', '15min ech, 5x4min 115% r4min, 10min calme'], ['30/30', '15min ech, 12x30s 125% r30s 50%, 5min 50%, 12x30s 125% r30s 50%, 10min calme'],
  ['Over-under', '15min ech, 3x2min 95% r1min 105%, 5min 50%, 3x2min 95% r1min 105%, 5min 50%, 3x2min 95% r1min 105%, 10min calme'], ['Tempo 3×20', '15min ech, 3x20min 82% r5min, 10min calme'],
  ['Force-vélocité', '15min ech, 5x6min 85% cad 55 r4min, 10min calme'], ['Sprints 8×15 s', '20min ech, 8x15s 170% cad 110 r4min45 50%, 15min calme'], ['Pyramide', '15min ech, 1min 110%, 1min 50%, 2min 110%, 2min 50%, 3min 110%, 3min 50%, 2min 110%, 2min 50%, 1min 110%, 10min calme'],
  ['Récupération', '45min 50% cad 95'], ['Test FTP 20 min', '20min ech, 3x1min 110% r1min, 5min 50%, 5min 105%, 10min 55%, 20min 100%, 10min calme']];
let BK = null;
function bkBuilder(id, nom) {
  const t = id ? (S.templates || []).find(x => x.id === id) : null;
  BK = { id: t ? t.id : null, nom: t ? t.nom : (nom || ''), steps: t ? JSON.parse(JSON.stringify(t.bike)) : bkParse(BK_PRESETS[1][1]) };
  if (!t && !nom) BK.nom = BK_PRESETS[1][0];
  sheet(`<h2>🚴 ${t ? 'Modifier ma séance vélo' : 'Créer ma séance vélo'}</h2>
    <label class="f">Nom<input class="in" id="bkN" maxlength="50" value="${esc(BK.nom)}" oninput="BK.nom=this.value"></label>
    <div class="mu tiny" style="margin:2px 0 6px;font-weight:700">PARTIR D’UN MODÈLE</div>
    <div class="bk-chips">${BK_PRESETS.map((p, i) => `<button class="chip" onclick="bkPreset(${i})">${esc(p[0])}</button>`).join('')}</div>
    <label class="f" style="margin-top:10px">Ou écrivez-la comme sur un carnet<textarea class="in bk-tx" id="bkTx" rows="2" oninput="bkFromText()">${esc(bkText(BK.steps))}</textarea></label>
    <details class="bk-help"><summary>Comment écrire ? (exemples)</summary><div class="small">
      <code>15min ech</code> échauffement progressif · <code>10min calme</code> retour au calme<br><code>3x12min 95% r4min</code> 3 intervalles, récup 4 min<br>
      <code>5x4' 300w r3' 150w</code> en watts · <code>2x20min seuil</code> par zone : z1, z2, tempo, ss, seuil, vo2, sprint<br>
      <code>1h30 z2 cad 90</code> cadence · <code>10min 50-80%</code> rampe · séparez les blocs par des virgules</div></details>
    <div id="bkPv"></div>
    <div class="grid2" style="margin-top:12px"><button class="btn pri" onclick="bkStartB()">▶️ Lancer</button><button class="btn" onclick="bkSaveTpl()">💾 Enregistrer</button></div>
    <button class="btn ghost w" style="margin-top:8px" onclick="bkZwo(BK)">⬇️ Exporter pour Zwift (.zwo)</button>`);
  bkPv();
}
function bkPreset(i) { BK.steps = bkParse(BK_PRESETS[i][1]); if (!BK.id) { BK.nom = BK_PRESETS[i][0]; $('#bkN').value = BK.nom; } $('#bkTx').value = bkText(BK.steps); bkPv(); haptic(6); }
function bkFromText() { const s = bkParse($('#bkTx').value); if (s.length) { BK.steps = s; bkPv(true); } else $('#bkPv').innerHTML = '<div class="tip">Écrivez au moins un bloc avec une durée, ex. « 20min z2 ».</div>'; }
function bkSync() { const e = $('#bkTx'); if (e) e.value = bkText(BK.steps); bkPv(); }
function bkPv(fromText) {
  const el = $('#bkPv'); if (!el || !BK) return; const f = ftpW(), st = bkStats(BK.steps);
  const pw = o => `<b>${o.p2 != null ? o.p + '→' + o.p2 : o.p} %</b> <span class="mu">${o.p2 != null ? bkW(o.p) + '→' + bkW(o.p2) : bkW(o.p)} W</span>`;
  const stp = (lab, fn, a) => `<span class="stepper sm"><button onclick="${fn}(${a},-1)">−</button><span>${lab}</span><button onclick="${fn}(${a},1)">+</button></span>`;
  const row = (x, i) => { const z = bz(x.k === 'rep' ? x.on.p : x.p2 != null ? (x.p + x.p2) / 2 : x.p);
    return `<div class="bk-step" style="--zc:${z[3]}"><div class="row" style="justify-content:space-between;align-items:center"><b>${x.k === 'rep' ? '🔁 Intervalles' : x.k === 'wu' ? '🔥 Échauffement' : x.k === 'cd' ? '🧊 Retour au calme' : '➖ Bloc ' + z[1]}</b><span class="row" style="gap:4px"><button class="btn sm ghost" onclick="bkMove(${i},-1)" aria-label="Monter">↑</button><button class="btn sm ghost" onclick="bkDup(${i})" aria-label="Dupliquer">⧉</button><button class="btn sm ghost" onclick="bkDel(${i})" aria-label="Supprimer">✕</button></span></div>
      ${x.k === 'rep' ? `<div class="bk-ctl"><span class="mu tiny">Répétitions</span>${stp(x.n + ' ×', 'bkAdj', `${i},'n'`)}</div>
        <div class="bk-ctl"><span class="mu tiny">Effort</span>${stp(durTx(x.on.s), 'bkAdj', `${i},'os'`)}${stp(pw(x.on), 'bkAdj', `${i},'op'`)}</div>
        ${x.off ? `<div class="bk-ctl"><span class="mu tiny">Récup</span>${stp(durTx(x.off.s), 'bkAdj', `${i},'fs'`)}${stp(pw(x.off), 'bkAdj', `${i},'fp'`)}</div>` : ''}`
      : `<div class="bk-ctl">${stp(durTx(x.s), 'bkAdj', `${i},'s'`)}${stp(pw(x), 'bkAdj', `${i},'p'`)}</div>`}
      ${(x.k === 'rep' ? x.on.c : x.c) ? `<div class="mu tiny">Cadence ${x.k === 'rep' ? x.on.c : x.c} rpm</div>` : ''}</div>`; };
  el.innerHTML = `${f ? '' : `<div class="tip" style="margin-top:10px">⚠️ FTP non renseignée : les watts sont calculés sur 200 W. <a onclick="bkFtpAsk()" style="text-decoration:underline">Indiquer ma FTP</a></div>`}
    <div class="card" style="margin-top:10px;padding:12px">${bkSvg(BK.steps)}
      <div class="bk-kpis"><div><small>Durée</small><b>${hmin(Math.round(st.sec / 60))}</b></div><div><small>TSS</small><b>${st.tss}</b></div><div><small>IF</small><b>${String(st.IF).replace('.', ',')}</b></div><div><small>NP</small><b>${st.np} W</b></div><div><small>Travail</small><b>${st.kj} kJ</b></div></div>
      <div class="bk-zt">${BZ.filter(z => st.zt[z[1]]).map(z => `<span style="--zc:${z[3]}"><i></i>${z[1]} ${Math.round(st.zt[z[1]] / 60)}′</span>`).join('')}</div></div>
    ${BK.steps.map(row).join('')}
    <div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="bkAdd('20min z2')">＋ Bloc</button><button class="btn sm" onclick="bkAdd('4x4min 110% r4min')">＋ Intervalles</button></div>`;
  if (!fromText) { const e = $('#bkTx'); if (e && document.activeElement !== e) e.value = bkText(BK.steps); }
}
function bkAdj(i, k, d) {
  const x = BK.steps[i]; if (!x) return; const ds = s => s < 60 ? 5 : s < 300 ? 15 : s < 1200 ? 60 : 300, P = (o, f) => { o[f] = clamp((o[f] || 0) + d * 5, 30, 250); if (o.p2 != null && f === 'p') o.p2 = clamp(o.p2 + d * 5, 30, 250); };
  if (k === 'n') x.n = clamp(x.n + d, 1, 50); else if (k === 's') x.s = clamp(x.s + d * ds(x.s + (d < 0 ? -1 : 0)), 5, 6 * 3600); else if (k === 'p') P(x, 'p');
  else if (k === 'os') x.on.s = clamp(x.on.s + d * ds(x.on.s + (d < 0 ? -1 : 0)), 5, 3600); else if (k === 'op') P(x.on, 'p');
  else if (k === 'fs') x.off.s = clamp(x.off.s + d * ds(x.off.s + (d < 0 ? -1 : 0)), 5, 3600); else if (k === 'fp') P(x.off, 'p');
  bkSync(); haptic(4);
}
function bkMove(i, d) { const j = i + d; if (j < 0 || j >= BK.steps.length) return; [BK.steps[i], BK.steps[j]] = [BK.steps[j], BK.steps[i]]; bkSync(); }
function bkDup(i) { BK.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(BK.steps[i]))); bkSync(); }
function bkDel(i) { if (BK.steps.length < 2) return toast('Il faut au moins un bloc'); BK.steps.splice(i, 1); bkSync(); }
function bkAdd(t) { const cd = BK.steps.findIndex(x => x.k === 'cd'), n = bkParse(t); BK.steps.splice(cd >= 0 ? cd : BK.steps.length, 0, ...n); bkSync(); }
function bkFtpAsk() { const v = prompt('Votre FTP en watts (puissance tenue environ 1 h) :', ftpW() || ''); if (v && +v >= 50 && +v <= 600) { S.perf = S.perf || {}; S.perf.ftp = Math.round(+v); save(); bkPv(); toast('FTP enregistrée : ' + Math.round(+v) + ' W'); } }
function bkSaveTpl() {
  if (!BK.steps.length) return toast('La séance est vide'); const nom = (BK.nom || '').trim() || 'Séance vélo', st = bkStats(BK.steps);
  const t = { id: BK.id || uid(), nom, sport: 'velo', bike: JSON.parse(JSON.stringify(BK.steps)), dur: Math.round(st.sec / 60), created: today() };
  S.templates = S.templates || []; const k = S.templates.findIndex(x => x.id === t.id); if (k >= 0) S.templates[k] = { ...S.templates[k], ...t }; else S.templates.push(t);
  BK.id = t.id; save(); toast(k >= 0 ? '💾 Séance modifiée' : '💾 Séance enregistrée : retrouvez-la dans Vélo › Séances types');
}
function bkStartB() { if (!BK.steps.length) return; const nom = (BK.nom || '').trim() || 'Séance vélo'; closeSheet(); bkGo({ nom, sport: 'velo', bike: BK.steps, tplId: BK.id }); }

/* ---------- 3. Export Zwift (.zwo) ---------- */
function zwoXml(nom, steps) {
  const r = x => (x / 100).toFixed(2), c = o => o.c ? ` Cadence="${o.c}"` : '', E = t => String(t).replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));
  const body = steps.map((x, i) => {
    if (x.k === 'rep') return x.off ? `    <IntervalsT Repeat="${x.n}" OnDuration="${x.on.s}" OffDuration="${x.off.s}" OnPower="${r(x.on.p)}" OffPower="${r(x.off.p)}"${x.on.c ? ` Cadence="${x.on.c}"` : ''}${x.off.c ? ` CadenceResting="${x.off.c}"` : ''}/>` : Array.from({ length: x.n }, () => `    <SteadyState Duration="${x.on.s}" Power="${r(x.on.p)}"${c(x.on)}/>`).join('\n');
    if (x.p2 != null) return `    <${x.k === 'wu' && i === 0 ? 'Warmup' : x.k === 'cd' && i === steps.length - 1 ? 'Cooldown' : 'Ramp'} Duration="${x.s}" PowerLow="${r(x.p)}" PowerHigh="${r(x.p2)}"${c(x)}/>`;
    return `    <SteadyState Duration="${x.s}" Power="${r(x.p)}"${c(x)}/>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<workout_file>\n  <author>Bogatyr</author>\n  <name>${E(nom)}</name>\n  <description>${E(bkText(steps))}</description>\n  <sportType>bike</sportType>\n  <tags/>\n  <workout>\n${body}\n  </workout>\n</workout_file>\n`;
}
async function bkZwo(b) {
  const nom = ((b && b.nom) || 'Seance velo').trim(), file = new File([zwoXml(nom, b.steps || b.bike)], nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '_') + '.zwo', { type: 'application/xml' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nom }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast('⬇️ Fichier .zwo prêt : à copier dans Zwift › Workouts (ou à importer dans une appli de home-trainer compatible)', 5000);
}

/* ---------- 4. Mode guidé ---------- */
let BKL = null;
function bkGo(sess) {
  const steps = sess.bike || []; if (!steps.length) return;
  BKL = { nom: sess.nom || 'Séance vélo', steps, G: bkSegs(steps), el: 0, run: false, adj: 0, last: 0, beeped: -1, tplId: sess.tplId || sess.id || null, f: ftpX(), src: sess.src || null };
  BKL.T = BKL.G.reduce((a, g) => a + g.s, 0);
  let d = $('#bkL'); if (!d) { d = document.createElement('div'); d.id = 'bkL'; document.body.appendChild(d); }
  d.className = 'bk-live'; awakeOn(); bkLRender(); bkPlay(true);
}
const bkIdx = () => { const G = BKL.G; let i = G.findIndex(g => BKL.el < g.t0 + g.s); return i < 0 ? G.length - 1 : i; };
function bkPlay(on) { BKL.run = on != null ? on : !BKL.run; BKL.last = performance.now(); clearInterval(BKL.iv); if (BKL.run) BKL.iv = setInterval(bkTick, 250); bkLRender(); }
function bkTick() {
  if (!BKL) return; const now = performance.now(), dt = (now - BKL.last) / 1000; BKL.last = now; if (!BKL.run) return;
  const i0 = bkIdx(); BKL.el = Math.min(BKL.T, BKL.el + dt); const i = bkIdx(), g = BKL.G[i], left = g.t0 + g.s - BKL.el;
  if (left <= 3.05 && left > 0 && BKL.beeped !== i * 10 + Math.ceil(left)) { BKL.beeped = i * 10 + Math.ceil(left); beep(660, 90); }
  if (i !== i0) { beep(990, 350); haptic([60, 40, 60]); bkSay(BKL.G[i]); }
  if (BKL.el >= BKL.T) { beep(990, 600); return bkEnd(true); }
  bkLUpd();
}
function bkSay(g) { if (!S.bkVoice || !window.speechSynthesis) return; try { const u = new SpeechSynthesisUtterance(`${g.lab}, ${bkW(segP(g, 0) + BKL.adj, BKL.f)} watts, ${Math.round(g.s / 60) || g.s + ' secondes'}${g.s >= 60 ? ' minutes' : ''}`); u.lang = 'fr-FR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
function bkSkip(d) { const i = bkIdx(), g = BKL.G[clamp(i + d, 0, BKL.G.length - 1)]; BKL.el = d < 0 && BKL.el - BKL.G[i].t0 > 5 ? BKL.G[i].t0 : g.t0 + (d > 0 && i === BKL.G.length - 1 ? g.s : 0); bkLRender(); }
function bkAdjI(d) { BKL.adj = clamp(BKL.adj + d, -30, 30); bkLUpd(); haptic(4); }
function bkLRender() {
  const d = $('#bkL'); if (!d || !BKL) return;
  d.innerHTML = `<div class="bk-top"><button class="btn sm ghost" onclick="bkEnd(false)">✕ Terminer</button><b class="bk-nm">${esc(BKL.nom)}</b><button class="btn sm ghost" onclick="S.bkVoice=!S.bkVoice;save();bkLRender()">${S.bkVoice ? '🔊' : '🔈'}</button></div>
    <div class="bk-zone" id="bkZ"><div class="bk-lab" id="bkLab"></div><div class="bk-w"><span id="bkWt"></span><small>W</small></div><div class="bk-rg" id="bkRg"></div><div class="bk-left" id="bkLf"></div><div class="bk-bar"><i id="bkBr"></i></div></div>
    <div class="bk-next" id="bkNx"></div>
    <div class="card" style="padding:10px;margin:10px 0" id="bkPf"></div>
    <div class="bk-tot"><div><small>Écoulé</small><b id="bkEl"></b></div><div><small>Restant</small><b id="bkRm"></b></div><div><small>Intensité</small><b id="bkAj"></b></div></div>
    <div class="bk-ctrl"><button class="btn" onclick="bkAdjI(-5)">−5 %</button><button class="btn" onclick="bkSkip(-1)">⏮</button><button class="btn pri bk-pp" onclick="bkPlay()">${BKL.run ? '⏸' : '▶️'}</button><button class="btn" onclick="bkSkip(1)">⏭</button><button class="btn" onclick="bkAdjI(5)">+5 %</button></div>
    <p class="mu tiny" style="text-align:center;margin-top:8px">FTP ${BKL.f} W${ftpW() ? '' : ' (par défaut)'} · bips 3 s avant chaque changement · « −5 % / +5 % » ajuste toute la suite</p>`;
  bkLUpd();
}
function bkLUpd() {
  if (!BKL || !$('#bkWt')) return; const i = bkIdx(), g = BKL.G[i], u = (BKL.el - g.t0) / g.s, p = segP(g, u) + BKL.adj, z = bz(p), w = bkW(p, BKL.f), nx = BKL.G[i + 1];
  $('#bkZ').style.setProperty('--zc', z[3]); $('#bkLab').textContent = `${g.lab} · ${z[1]} ${z[2]}`; $('#bkWt').textContent = w;
  $('#bkRg').textContent = `${Math.round(w * .97)}–${Math.round(w * 1.03)} W · ${Math.round(p)} % FTP${g.c ? ' · cadence ' + g.c + ' rpm' : ''}`;
  $('#bkLf').textContent = bkClk(g.t0 + g.s - BKL.el); $('#bkBr').style.width = Math.min(100, u * 100) + '%';
  $('#bkNx').innerHTML = nx ? `Ensuite : <b>${esc(nx.lab)}</b> · ${durTx(nx.s)} à <b>${bkW(segP(nx, 0) + BKL.adj, BKL.f)} W</b>${nx.c ? ' · ' + nx.c + ' rpm' : ''}` : 'Dernier bloc 💪';
  $('#bkEl').textContent = bkClk(BKL.el); $('#bkRm').textContent = bkClk(BKL.T - BKL.el); $('#bkAj').textContent = (BKL.adj > 0 ? '+' : '') + BKL.adj + ' %';
  if (!BKL.pfT || performance.now() - BKL.pfT > 2000) { BKL.pfT = performance.now(); $('#bkPf').innerHTML = bkSvg(BKL.steps, BKL.el, 60); }
}
function bkEnd(done) {
  if (!BKL) return; if (!done && BKL.el < 60 && !confirm('Quitter sans enregistrer ?')) return;
  if (!done && BKL.el >= 60 && !confirm('Terminer la séance maintenant ?')) return;
  clearInterval(BKL.iv); BKL.run = false; awakeOff(); try { speechSynthesis.cancel(); } catch (e) {}
  const d = $('#bkL'); if (d) d.remove(); if (BKL.el < 60) { BKL = null; return; }
  /* puissance prévue sur la partie réellement roulée = valeur proposée, modifiable */
  let e = 0, q = 0, T = 0; for (const g of BKL.G) { for (let k = 0; k < g.s && g.t0 + k < BKL.el; k += 5) { const dt = Math.min(5, g.s - k, BKL.el - g.t0 - k), w = BKL.f * (segP(g, k / g.s) + BKL.adj) / 100; e += w * dt; q += w ** 4 * dt; T += dt; } }
  BKL.pAvg = Math.round(e / T); BKL.pNp = Math.round(Math.pow(q / T, .25));
  sheet(`<h2>🏁 Séance terminée</h2><p class="mu small">${esc(BKL.nom)} · ${hmin(Math.round(BKL.el / 60))}${done ? ' · complète ✅' : ` · ${Math.round(BKL.el / BKL.T * 100)} % réalisée`}</p>
    <p class="mu tiny">Valeurs proposées d’après les cibles : corrigez-les avec celles de votre compteur ou home-trainer si vous les avez.</p>
    <div class="grid2"><label class="f">Puissance moyenne (W)<input class="in" id="beA" inputmode="numeric" value="${BKL.pAvg}"></label><label class="f">Puissance normalisée (W)<input class="in" id="beN" inputmode="numeric" value="${BKL.pNp}"></label>
    <label class="f">Fréquence cardiaque moy.<input class="in" id="beH" inputmode="numeric" placeholder="facultatif"></label><label class="f">Cadence moyenne<input class="in" id="beC" inputmode="numeric" placeholder="facultatif"></label></div>
    <label class="f">Ressenti (effort)</label>${rpeBtns('beR', done ? 7 : 6)}
    <label class="f">Note<input class="in" id="beT" placeholder="sensations, matériel…"></label>
    <button class="btn pri w" style="margin-top:10px" onclick="bkSaveSess()">Enregistrer la séance</button>`);
}
function bkSaveSess() {
  if (!BKL) return; const n = id => { const v = +String(($(id) || {}).value || '').replace(',', '.'); return v > 0 ? Math.round(v) : 0; };
  const s = { id: uid(), date: today(), ts: Date.now(), sport: 'velo', nom: BKL.nom, dur: Math.max(1, Math.round(BKL.el / 60)), rpe: +(($('#beR') || {}).value) || 6, notes: (($('#beT') || {}).value || '').slice(0, 300),
    bike: BKL.steps, pw: { avg: n('#beA'), np: n('#beN'), hr: n('#beH') || undefined, cad: n('#beC') || undefined, ftp: ftpW() || undefined, src: 'seance' } };
  if (!s.pw.avg) delete s.pw; if (s.pw && !s.pw.np) s.pw.np = s.pw.avg;
  if (BKL.src && BKL.src.type === 'prog' && S.prog) { s.prog = S.prog.id; if (!S.prog.done.includes(BKL.src.key)) S.prog.done.push(BKL.src.key); }
  BKL = null; closeSheet(); addSession(s);
}

/* ---------- 5. Puissance des sorties ---------- */
/* meilleures puissances moyennes sur 5 s, 1, 5, 20 et 60 min à partir d’une série [[t (s), watts]] */
const PB_K = [[5, '5 s'], [60, '1 min'], [300, '5 min'], [1200, '20 min'], [3600, '60 min']];
function pwSeries(pts) {
  if (!pts || pts.length < 10) return null; const t0 = pts[0][0], n = Math.min(6 * 3600, Math.round(pts.at(-1)[0] - t0) + 1); if (n < 10) return null;
  const a = new Float32Array(n); let j = 0; for (let s = 0; s < n; s++) { while (j + 1 < pts.length && pts[j + 1][0] - t0 <= s) j++; const gap = s - (pts[j][0] - t0); a[s] = gap > 5 ? 0 : pts[j][1]; } return a;
}
function pwStats(pts) {
  const a = pwSeries(pts); if (!a) return null; const n = a.length, best = {};
  let sum = 0, mx = 0; for (let i = 0; i < n; i++) { sum += a[i]; if (a[i] > mx) mx = a[i]; }
  for (const [d] of PB_K) { if (d > n) break; let s = 0, b = 0; for (let i = 0; i < n; i++) { s += a[i]; if (i >= d) s -= a[i - d]; if (i >= d - 1 && s > b) b = s; } best[d] = Math.round(b / d); }
  let q = 0, c = 0, s30 = 0; for (let i = 0; i < n; i++) { s30 += a[i]; if (i >= 30) s30 -= a[i - 30]; if (i >= 29) { q += Math.pow(s30 / 30, 4); c++; } }
  return { avg: Math.round(sum / n), np: c ? Math.round(Math.pow(q / c, .25)) : Math.round(sum / n), max: Math.round(mx), best };
}
/* appliqué aux activités importées (fichier .fit ou Strava) */
function pwApply(s, a) {
  if (!s || !a) return s; let P = null;
  if (a.pws && a.pws.length > 30) P = pwStats(a.pws);
  if (P || a.pw || a.np) s.pw = { avg: Math.round(a.pw || (P && P.avg) || 0), np: Math.round(a.np || (P && P.np) || a.pw || 0), max: Math.round(a.pmax || (P && P.max) || 0) || undefined, cad: a.cad ? Math.round(a.cad) : a.cads && a.cads.length ? Math.round(a.cads.filter(x => x > 0).reduce((x, y) => x + y, 0) / Math.max(1, a.cads.filter(x => x > 0).length)) : undefined, best: (P && P.best) || a.best || undefined, ftp: ftpW() || undefined, src: s.ext ? s.ext.src : 'fichier' };
  if (s.pw && !s.pw.avg) delete s.pw;
  return s;
}
/* saisie à la main (compteur, home-trainer) */
function pwForm(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const p = s.pw || {}, b = p.best || {};
  sheet(`<h2>⚡ Puissance de la sortie</h2><p class="mu small">${esc(s.nom || 'Vélo')} · ${fmtDate(s.date)} · ${hmin(s.dur || 0)}</p>
    <div class="grid2"><label class="f">Puissance moyenne (W)<input class="in" id="pfA" inputmode="numeric" value="${p.avg || ''}"></label><label class="f">Normalisée NP (W)<input class="in" id="pfN" inputmode="numeric" value="${p.np || ''}"></label>
    <label class="f">Puissance max (W)<input class="in" id="pfM" inputmode="numeric" value="${p.max || ''}"></label><label class="f">Cadence moy. (rpm)<input class="in" id="pfC" inputmode="numeric" value="${p.cad || ''}"></label>
    <label class="f">FC moyenne<input class="in" id="pfH" inputmode="numeric" value="${p.hr || (s.ext && s.ext.hr) || ''}"></label><label class="f">Dénivelé D+ (m)<input class="in" id="pfD" inputmode="numeric" value="${s.deniv || ''}"></label></div>
    <details class="card" style="margin-top:8px"><summary><b>Meilleures valeurs (facultatif)</b></summary><div class="grid3" style="margin-top:8px">${PB_K.map(([k, l]) => `<label class="f">${l}<input class="in" id="pfB${k}" inputmode="numeric" value="${b[k] || ''}"></label>`).join('')}</div></details>
    <button class="btn pri w" style="margin-top:10px" onclick="pwFormSave('${s.id}')">Enregistrer</button>`);
}
function pwFormSave(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return; const n = (k, mx = 3000) => { const v = Math.round(+String(($('#' + k) || {}).value || '').replace(',', '.')); return v > 0 && v <= mx ? v : 0; };
  const avg = n('pfA'), best = {}; PB_K.forEach(([k]) => { const v = n('pfB' + k); if (v) best[k] = v; });
  if (avg && avg > 1500) return toast('Puissance moyenne improbable');
  s.pw = avg ? { ...(s.pw || {}), avg, np: n('pfN') || avg, max: n('pfM') || undefined, cad: n('pfC', 250) || undefined, hr: n('pfH', 230) || undefined, best: Object.keys(best).length ? best : (s.pw || {}).best, ftp: (s.pw || {}).ftp || ftpW() || undefined, src: (s.pw || {}).src || 'saisie' } : undefined;
  if (!s.pw) delete s.pw; const dp = n('pfD', 15000); if (dp) s.deniv = dp;
  save(); closeSheet(); openSession(id); toast('⚡ Puissance enregistrée');
}
/* bloc affiché dans la fiche d’une séance */
function pwBox(s) {
  if (s.sport !== 'velo' && !s.pw && !s.bike) return '';
  const p = s.pw, T = tssOf(s), f = (p && p.ftp) || ftpW(), w = bodyKg(); let h = '';
  if (s.bike) h += `<div class="card" style="margin-top:10px;padding:12px"><div class="mu tiny" style="margin-bottom:6px">Séance structurée</div>${bkSvg(s.bike, null, 60)}<div class="mu tiny" style="margin-top:6px">${esc(bkText(s.bike))}</div><div class="grid2" style="margin-top:8px"><button class="btn sm" onclick="closeSheet();bkGo(S.sessions.find(x=>x.id==='${s.id}'))">▶️ Refaire</button><button class="btn sm ghost" onclick="bkZwo({nom:'${esc(String(s.nom || 'Seance').replace(/'/g, ''))}',steps:S.sessions.find(x=>x.id==='${s.id}').bike})">⬇️ Zwift</button></div></div>`;
  if (p && p.avg) {
    const IF = f ? (p.np || p.avg) / f : 0;
    h += `<div class="grid3" style="margin-top:10px"><div class="kpi"><div class="l">Puiss. moy.</div><div class="v">${p.avg}<small> W</small></div></div><div class="kpi"><div class="l">Normalisée</div><div class="v">${p.np || p.avg}<small> W</small></div></div><div class="kpi"><div class="l">TSS${T.est ? ' (estimé)' : ''}</div><div class="v">${T.tss}</div></div>
      ${IF ? `<div class="kpi"><div class="l">IF</div><div class="v">${IF.toFixed(2).replace('.', ',')}</div></div>` : ''}${w ? `<div class="kpi"><div class="l">W/kg (NP)</div><div class="v">${((p.np || p.avg) / w).toFixed(2).replace('.', ',')}</div></div>` : ''}<div class="kpi"><div class="l">Travail</div><div class="v">${Math.round(p.avg * (s.dur || 0) * 60 / 1000)}<small> kJ</small></div></div>
      ${p.max ? `<div class="kpi"><div class="l">Max</div><div class="v">${p.max}<small> W</small></div></div>` : ''}${p.cad ? `<div class="kpi"><div class="l">Cadence</div><div class="v">${p.cad}<small> rpm</small></div></div>` : ''}${p.hr ? `<div class="kpi"><div class="l">FC moy.</div><div class="v">${p.hr}</div></div>` : ''}</div>
      ${p.best && Object.keys(p.best).length ? `<div class="bk-zt" style="margin-top:8px">${PB_K.filter(([k]) => p.best[k]).map(([k, l]) => `<span><b>${l}</b> ${p.best[k]} W</span>`).join('')}</div>` : ''}`;
  } else if (s.sport === 'velo') h += `<div class="mu small" style="margin-top:10px">Charge estimée : <b>${T.tss} TSS</b> (d’après la durée et le ressenti)</div>`;
  if (s.sport === 'velo') h += `<button class="btn sm${p ? ' ghost' : ''} w" style="margin-top:8px" onclick="pwForm('${s.id}')">⚡ ${p ? 'Modifier' : 'Ajouter'} la puissance</button>`;
  return h;
}

/* ---------- 6. TSS et forme / fatigue / fraîcheur ---------- */
const IF_RPE = [0, .5, .55, .6, .65, .72, .8, .87, .93, 1, 1.05];
function tssOf(s) {
  const h = (+s.dur || 0) / 60; if (!h) return { tss: 0, est: true };
  const p = s.pw, f = (p && p.ftp) || ftpW();
  if (p && (p.np || p.avg) && f) { const IF = (p.np || p.avg) / f; return { tss: Math.round(h * IF * IF * 100), IF, est: false }; }
  if (s.bike && f) { const st = bkStats(s.bike, f), k = Math.min(1, (s.dur * 60) / st.sec); return { tss: Math.round(st.tss * k), IF: st.IF, est: true }; }
  const IF = IF_RPE[clamp(Math.round(+s.rpe || 5), 0, 10)] || .7, fac = s.sport === 'muscu' ? .6 : ['mobilite', 'yoga', 'marche'].includes(s.sport) ? .4 : 1;
  return { tss: Math.round(h * IF * IF * 100 * fac), IF, est: true };
}
/* CTL (forme, 42 j), ATL (fatigue, 7 j), TSB (fraîcheur = forme − fatigue de la veille) */
function pmc(days = 90, sport) {
  const N = days + 120, d0 = new Date(); d0.setHours(12, 0, 0, 0); d0.setDate(d0.getDate() - N + 1);
  const by = {}; S.sessions.forEach(s => { if (!sport || s.sport === sport) by[s.date] = (by[s.date] || 0) + tssOf(s).tss; });
  let ctl = 0, atl = 0; const out = [];
  for (let i = 0; i < N; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); const k = ymd(d), t = by[k] || 0, tsb = ctl - atl; ctl += (t - ctl) / 42; atl += (t - atl) / 7; if (i >= N - days) out.push({ d: k, tss: t, ctl, atl, tsb }); }
  return out;
}
function tsbTxt(v) { return v > 25 ? ['Très frais', 'Repos prolongé : la forme commence à baisser.', '#3b82f6'] : v > 5 ? ['Frais', 'Idéal pour une course ou un test.', '#22c55e'] : v > -10 ? ['Équilibré', 'Bonne zone pour s’entraîner normalement.', '#94a3b8'] : v > -30 ? ['Fatigue productive', 'Vous construisez de la forme : récupérez bien.', '#f59e0b'] : ['Surcharge', 'Risque de blessure ou de maladie : levez le pied quelques jours.', '#ef4444']; }
function pmcSvg(P) {
  const W = 340, H = 150, n = P.length, mx = Math.max(30, ...P.map(p => Math.max(p.ctl, p.atl))), mn = Math.min(-30, ...P.map(p => p.tsb)), y = v => 8 + (mx - v) / (mx - mn) * (H - 16), x = i => i / (n - 1) * W;
  const line = (k, c, w) => `<polyline fill="none" stroke="${c}" stroke-width="${w}" points="${P.map((p, i) => x(i).toFixed(1) + ',' + y(p[k]).toFixed(1)).join(' ')}"/>`;
  const bars = P.map((p, i) => p.tss ? `<rect x="${(x(i) - 1).toFixed(1)}" y="${y(Math.min(mx, p.tss / 3)).toFixed(1)}" width="2" height="${(y(0) - y(Math.min(mx, p.tss / 3))).toFixed(1)}" fill="currentColor" opacity=".18"/>` : '').join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="bk-svg" style="height:${H}px"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" opacity=".3"/>${bars}<polygon fill="#eab308" opacity=".22" points="0,${y(0)} ${P.map((p, i) => x(i).toFixed(1) + ',' + y(p.tsb).toFixed(1)).join(' ')} ${W},${y(0)}"/>${line('atl', '#ec4899', 1.6)}${line('ctl', '#3b82f6', 2.6)}</svg>
    <div class="bk-zt"><span style="--zc:#3b82f6"><i></i>Forme (CTL)</span><span style="--zc:#ec4899"><i></i>Fatigue (ATL)</span><span style="--zc:#eab308"><i></i>Fraîcheur (TSB)</span><span><i style="background:currentColor;opacity:.3"></i>TSS du jour</span></div>`;
}
function pmcCard() {
  const P = pmc(90), L2 = P.at(-1), wk = P.at(-8), ramp = L2.ctl - wk.ctl, T = tsbTxt(L2.tsb);
  if (!S.sessions.some(s => daysSince(s.date) <= 90)) return '';
  return `<h3 class="sec">Forme · fatigue · fraîcheur</h3><div class="card"><div class="bk-kpis" style="margin-bottom:8px"><div><small>Forme</small><b style="color:#3b82f6">${Math.round(L2.ctl)}</b></div><div><small>Fatigue</small><b style="color:#ec4899">${Math.round(L2.atl)}</b></div><div><small>Fraîcheur</small><b style="color:${T[2]}">${L2.tsb > 0 ? '+' : ''}${Math.round(L2.tsb)}</b></div></div>
    <div class="small" style="margin-bottom:8px"><b style="color:${T[2]}">${T[0]}</b> · ${T[1]}${ramp > 8 ? `<br>⚠️ Forme en hausse de ${Math.round(ramp)} points en 7 jours : progression trop rapide (repère : 5 à 8 max).` : ''}</div>${pmcSvg(P)}
    <details class="bk-help"><summary>Comment ça se calcule ?</summary><div class="small">Chaque séance vaut un <b>TSS</b> (charge) : avec la puissance quand vous l’avez (100 = 1 h à la FTP), sinon estimé avec la durée et le ressenti. <b>Forme</b> = moyenne sur 42 jours, <b>Fatigue</b> = moyenne sur 7 jours, <b>Fraîcheur</b> = forme − fatigue. Toutes vos activités comptent (la musculation un peu moins).</div></details></div>`;
}
/* courbe de puissance : records sur 5 s → 60 min, sur 90 jours et depuis toujours */
function pwCurve(days) {
  const R = {}; S.sessions.forEach(s => { if (!s.pw || (days && daysSince(s.date) > days)) return; const b = { ...(s.pw.best || {}) }; if (s.pw.np && s.dur >= 60 && !b[3600]) b[3600] = Math.min(s.pw.avg, s.pw.np); if (s.pw.max && !b[5]) b[5] = s.pw.max;
    Object.entries(b).forEach(([k, v]) => { if (v && (!R[k] || v > R[k].w)) R[k] = { w: v, d: s.date, id: s.id }; }); });
  return R;
}
function pwCurveCard() {
  const A = pwCurve(), R = pwCurve(90), w = bodyKg(); if (!Object.keys(A).length) return `<h3 class="sec">Courbe de puissance</h3><div class="card small mu">Importez des sorties avec capteur de puissance (fichier .fit ou Strava) ou saisissez la puissance d’une sortie (⚡ dans la séance) pour voir vos records sur 5 s, 1, 5, 20 et 60 min.</div>`;
  const mx = Math.max(...Object.values(A).map(x => x.w)), r20 = R[1200] ? Math.round(R[1200].w * .95) : 0, f = ftpW();
  return `<h3 class="sec">Courbe de puissance</h3><div class="card"><div class="pwc">${PB_K.map(([k, l]) => { const a = A[k], r = R[k]; return `<div class="pwc-c"><div class="pwc-b"><i style="height:${a ? a.w / mx * 100 : 0}%" class="all"></i><i style="height:${r ? r.w / mx * 100 : 0}%"></i></div><b>${r ? r.w : '—'}</b><small>${l}${w && r ? '<br>' + (r.w / w).toFixed(1).replace('.', ',') + ' W/kg' : ''}</small></div>`; }).join('')}</div>
    <div class="mu tiny" style="margin-top:6px">Barre pleine : 90 derniers jours · barre claire : record absolu</div>
    ${r20 && (!f || r20 > f * 1.03) ? `<div class="tip" style="margin-top:8px">📈 Votre meilleur 20 min récent suggère une FTP d’environ <b>${r20} W</b>${f ? ` (actuelle : ${f} W)` : ''}. <a style="text-decoration:underline" onclick="S.perf=S.perf||{};S.perf.ftp=${r20};save();render();toast('FTP mise à jour : ${r20} W')">Mettre à jour</a></div>` : ''}</div>`;
}
/* haut de la page vélo : créer / lancer ses séances */
function bikeTop() {
  const T = (S.templates || []).filter(t => t.bike);
  return `<div class="card"><b>🛠 Mes séances vélo</b><p class="mu small" style="margin:4px 0 10px">Créez une séance en 10 secondes : un modèle, ou écrivez « 3x12min 95% r4min ». Puis lancez-la en mode guidé ou exportez-la vers Zwift.</p>
    <button class="btn pri w" onclick="bkBuilder()">＋ Créer une séance vélo</button>
    ${T.map(t => { const st = bkStats(t.bike); return `<div class="bk-tpl"><div class="bk-tpl-h" onclick="bkBuilder('${t.id}')"><b>${esc(t.nom)}</b><small>${hmin(Math.round(st.sec / 60))} · TSS ${st.tss} · IF ${String(st.IF).replace('.', ',')}</small></div>${bkSvg(t.bike, null, 34)}<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm pri" onclick="bkGo(S.templates.find(x=>x.id==='${t.id}'))">▶️ Lancer</button><button class="btn sm" onclick="bkBuilder('${t.id}')">✏️ Modifier</button><button class="btn sm ghost" onclick="bkZwo({nom:S.templates.find(x=>x.id==='${t.id}').nom,steps:S.templates.find(x=>x.id==='${t.id}').bike})">⬇️ Zwift</button></div></div>`; }).join('')}</div>`;
}
const bikeExtra = () => pmcCard() + pwCurveCard();
